import json
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient
from langchain_core.language_models import BaseChatModel
from langchain_core.messages import AIMessage, ToolMessage
from langchain_core.outputs import ChatGeneration, ChatResult
from pydantic import Field

from lumora_agent import main
from lumora_agent.graph import MAX_TURNS, build_graph, opening_messages
from lumora_agent.models import build_model, explain_error
from lumora_agent.report import Evidence, problems_with
from lumora_agent.tools import LumoraTools

SECRET = "test-secret-0123456789"
TRAFFIC = {"current": {"pageviews": 1240}, "previous": {"pageviews": 310}}
RESULTS = {
    "check_site": {"ok": False, "status": None, "error": "ENOTFOUND"},
    "get_history": {"recentChecks": []},
    "get_traffic": TRAFFIC,
    "get_breakdown": {"rows": [{"key": "reddit.com", "pageviews": 900}]},
}


def lumora(request: httpx.Request) -> httpx.Response:
    if request.headers["authorization"] != "Bearer run-token":
        return httpx.Response(401, json={"message": "Unauthorized"})
    return httpx.Response(200, json={"result": RESULTS[json.loads(request.content)["tool"]]})


class Scripted(BaseChatModel):
    """Plays back replies and records what it was sent."""

    replies: list[Any]
    seen: list[Any] = Field(default_factory=list)

    @property
    def _llm_type(self) -> str:
        return "scripted"

    def bind_tools(self, tools: Any, **kwargs: Any) -> "Scripted":
        return self

    def _generate(self, messages, stop=None, run_manager=None, **kwargs) -> ChatResult:
        self.seen.append(list(messages))
        reply = self.replies[min(len(self.seen), len(self.replies)) - 1]
        reply = reply.model_copy(update={"id": None})
        return ChatResult(generations=[ChatGeneration(message=reply)])


def ask(name: str, args: dict[str, Any], tokens: int = 100) -> AIMessage:
    return AIMessage(
        "",
        tool_calls=[{"name": name, "args": args, "id": f"c-{name}"}],
        usage_metadata={"input_tokens": tokens, "output_tokens": 10, "total_tokens": tokens + 10},
    )


def submit(claim: str, source: str = "T1") -> AIMessage:
    return ask(
        "submit_report",
        {
            "summary": "Traffic rose.",
            "likelyCause": "A post on Reddit.",
            "confidence": "high",
            "evidence": [{"claim": claim, "source": source}],
            "suggestedActions": ["Say thanks."],
        },
    )


async def play(*replies: AIMessage, max_cost: float = 1.0):
    model = Scripted(replies=list(replies), seen=[])
    async with httpx.AsyncClient(
        base_url="http://lumora", transport=httpx.MockTransport(lumora)
    ) as client:
        graph = build_graph(
            model,
            LumoraTools(client, "run-token"),
            max_cost_usd=max_cost,
            input_price=1000,
            output_price=0,
        )
        state = await graph.ainvoke({"messages": opening_messages({"kind": "traffic_spike"})})
    return state, model


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


LOOK = ask("get_traffic", {"hours": 24})


@pytest.mark.anyio
async def test_a_backed_up_report_is_accepted():
    state, model = await play(LOOK, submit("1,240 pageviews in 24 hours, up from 310"))
    assert state["report"]["confidence"] == "high"
    assert len(model.seen) == 2


@pytest.mark.anyio
async def test_an_invented_number_is_sent_back_and_can_be_fixed():
    state, model = await play(LOOK, submit("9,999 pageviews"), submit("1240 pageviews"))
    assert state["report"]["evidence"][0]["claim"] == "1240 pageviews"
    reply = model.seen[-1][-1]
    assert isinstance(reply, ToolMessage) and "9999 does not appear in T1" in reply.text


@pytest.mark.anyio
async def test_claims_that_stay_wrong_are_removed_and_confidence_drops():
    state, _ = await play(LOOK, submit("9,999 pageviews"))
    assert state["report"]["evidence"] == []
    assert state["report"]["confidence"] == "low"


@pytest.mark.anyio
async def test_it_stops_at_the_spending_limit():
    # 100 tokens at $1000 per million is $0.10 a turn
    state, model = await play(LOOK, max_cost=0.15)
    assert "spending limit" in state["error"]
    assert len(model.seen) == 2


@pytest.mark.anyio
async def test_it_cannot_loop_forever():
    state, model = await play(LOOK, max_cost=100)
    assert "could not reach a conclusion" in state["error"]
    assert len(model.seen) == MAX_TURNS


@pytest.mark.anyio
async def test_an_unknown_tool_gets_an_error_not_a_crash():
    state, model = await play(ask("delete_site", {}), LOOK, submit("310 pageviews", "T2"))
    assert "no tool called delete_site" in model.seen[1][-1].text
    assert state["report"]


@pytest.mark.parametrize(
    ("claim", "source", "ok"),
    [
        ("1,240 pageviews", "T1", True),
        ("about 1240 pageviews at 14:02 on 2026-12-28", "T1", True),
        ("the /blog/v3-release page", "T1", True),
        ("5,000 pageviews", "T1", False),
        ("1,240 pageviews", "T9", False),
    ],
)
def test_claim_checks(claim: str, source: str, ok: bool):
    problem = problems_with(Evidence(claim=claim, source=source), {"T1": TRAFFIC})
    assert (problem is None) is ok


def job(**changes: Any) -> dict[str, Any]:
    return {
        "run_token": "run-token",
        "provider": "practice",
        "model": "scripted",
        "max_cost_usd": 1,
        "input_price": 0,
        "output_price": 0,
        "incident": {"kind": "site_down"},
        **changes,
    }


@pytest.fixture
def api(monkeypatch: pytest.MonkeyPatch) -> TestClient:
    monkeypatch.setenv("AGENT_SECRET", SECRET)
    monkeypatch.setenv("AGENT_PRACTICE_MODEL", "true")
    real = httpx.AsyncClient
    monkeypatch.setattr(
        main.httpx,
        "AsyncClient",
        lambda **kw: real(**kw, transport=httpx.MockTransport(lumora)),
    )
    return TestClient(main.app)


def test_a_full_run_streams_steps_then_a_report(api: TestClient):
    res = api.post("/investigate", json=job(), headers={"Authorization": f"Bearer {SECRET}"})
    events = [json.loads(line) for line in res.text.splitlines()]
    tools = [e["title"] for e in events if e.get("kind") == "tool"]
    assert sorted(tools) == ["check_site", "get_breakdown", "get_history", "get_traffic"]
    assert events[-1]["type"] == "report"
    assert [e["title"] for e in events if e.get("kind") == "check"] == [
        "Every claim matches its source"
    ]
    assert "does not resolve" in events[-1]["report"]["likelyCause"]


def test_it_needs_the_shared_secret(api: TestClient):
    assert api.post("/investigate", json=job()).status_code == 401
    wrong = {"Authorization": "Bearer nope"}
    assert api.post("/investigate", json=job(), headers=wrong).status_code == 401


def test_an_invalid_request_never_echoes_the_key(api: TestClient):
    res = api.post("/investigate", json=job(api_key="sk-very-secret", max_cost_usd="x"))
    assert res.status_code == 422 and "sk-very-secret" not in res.text


def test_provider_errors_never_leak_details():
    class Rejected(Exception):
        status_code = 401

    assert "sk-123" not in explain_error(Rejected("bad key sk-123"))
    assert "sk-123" not in explain_error(RuntimeError("sk-123"))


def test_practice_mode_must_be_switched_on():
    with pytest.raises(ValueError):
        build_model("practice", "scripted", "", allow_practice=False)


@pytest.mark.parametrize(
    ("provider", "model"),
    [
        ("anthropic", "claude-opus-5-6"),
        ("anthropic", "claude-haiku-5-5"),
        ("openai", "gpt-6.2-sol"),
        ("openai", "gpt-6-luna"),
    ],
)
def test_every_offered_model_can_be_built(provider: str, model: str):
    assert build_model(provider, model, "sk-test", allow_practice=False)
