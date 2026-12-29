import json
import sys

import pytest

from evals import patient, progress, run
from lumora_agent.models import build_model

pytestmark = pytest.mark.anyio
ARGS = [
    "--provider",
    "groq",
    "--model",
    "tiny",
    "--input-price",
    "1",
    "--output-price",
    "1",
    "--parallel",
    "1",
]


class Refused(Exception):
    def __init__(self, status: int, retry_after: str | None = None, message: str = ""):
        super().__init__(message)
        self.status_code = status
        headers = {"retry-after": retry_after} if retry_after else {}
        self.response = type("Response", (), {"headers": headers})()


class Limited:
    """The scripted model behind an account that allows only so many calls."""

    def __init__(self, calls: int, error: Exception):
        self.model = build_model("practice", "scripted", "", allow_practice=True)
        self.calls, self.error = calls, error

    def bind_tools(self, tools):
        bound = Limited(0, self.error)
        bound.model, bound.account = self.model.bind_tools(tools), self
        return bound

    async def ainvoke(self, messages):
        self.account.calls -= 1
        if self.account.calls < 0:
            raise self.account.error
        return await self.model.ainvoke(messages)


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture
def day(tmp_path, monkeypatch):
    monkeypatch.setattr(run, "RESULTS", tmp_path / "results")
    monkeypatch.setattr(run, "PROGRESS", tmp_path / "progress")
    monkeypatch.setenv("EVAL_API_KEY", "test")

    async def go(calls: int, *extra: str, error: Exception | None = None) -> int:
        model = Limited(calls, error or Refused(429, "864"))
        monkeypatch.setattr(run, "build_model", lambda *a, **k: model)
        monkeypatch.setattr(sys, "argv", ["run", *ARGS, *extra])
        return await run.main()

    go.result = tmp_path / "results" / "agent-groq-tiny.json"
    go.saved = tmp_path / "progress" / "groq-tiny.json"
    return go


def answers(path):
    rows = json.loads(path.read_text(encoding="utf-8"))["incidents"]
    return [{k: v for k, v in r.items() if k != "seconds"} for r in rows]


async def test_a_run_over_several_days_scores_the_same_as_one_run(day, capsys):
    assert await day(10_000) == 0
    in_one_go = answers(day.result)
    day.result.unlink()
    day.saved.unlink()

    days = 1
    while await day(70) == 1:
        assert not day.result.exists()
        # The limit is never held against the model
        assert all("limit" not in (r["error"] or "") for r in answers(day.saved))
        days += 1
        assert days < 20
    assert days > 2
    assert answers(day.result) == in_one_go
    assert len(in_one_go) == 60
    assert "Run the same command tomorrow" in capsys.readouterr().out


async def test_a_changed_agent_must_start_over(day, monkeypatch):
    await day(20)
    monkeypatch.setattr(progress, "version", lambda: "changed")
    with pytest.raises(SystemExit):
        await day(20)
    before = len(answers(day.saved))
    assert await day(5, "--restart") == 1
    assert 0 < len(answers(day.saved)) < before


async def test_a_wrong_key_is_not_a_wrong_answer(day):
    assert await day(0, error=Refused(401)) == 1
    assert not day.saved.exists()


async def test_the_budget_counts_earlier_days(day):
    await day(20)
    spent = sum(r["cost_usd"] for r in answers(day.saved))
    count = len(answers(day.saved))
    assert spent > 0
    assert await day(10_000, "--budget", str(spent)) == 1
    assert len(answers(day.saved)) == count


async def test_an_oversized_request_is_skipped_without_waiting(day, monkeypatch, capsys):
    big = Refused(429, message="Request too large for model: Limit 1000, Requested 1347")
    assert patient.wait_for(big, 0) is None
    real = run.investigate

    async def investigate(model, scenario, *args):
        if scenario.id == "error-500":
            raise run.NotAnswered(big)
        return await real(model, scenario, *args)

    monkeypatch.setattr(run, "investigate", investigate)
    assert await day(10_000) == 1
    assert len(answers(day.saved)) == 58
    assert "higher limits" in capsys.readouterr().out


async def test_short_limits_are_waited_out_and_not_timed(monkeypatch):
    waits = []

    async def sleep(seconds):
        waits.append(seconds)

    monkeypatch.setattr(patient.asyncio, "sleep", sleep)

    class Busy:
        tries = 0

        async def ainvoke(self, _):
            self.tries += 1
            if self.tries < 3:
                raise Refused(429, "7")
            return "answer"

    assert await patient.Patient(Busy()).ainvoke([]) == "answer"
    assert waits == [8, 8]


@pytest.mark.parametrize(
    ("status", "retry_after", "waits"),
    [
        (429, "30", True),
        (429, "864", False),
        (503, None, True),
        (401, None, False),
        (400, None, False),
    ],
)
def test_when_to_wait(status, retry_after, waits):
    assert (patient.wait_for(Refused(status, retry_after), 0) is not None) is waits
    # 400 is the model writing a broken tool call, which is its own mistake
    assert patient.is_outage(Refused(status)) is (status != 400)
