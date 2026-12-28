import json
import re

import pytest

from evals.run import investigate
from evals.scenarios import SCENARIOS
from evals.score import mark, summarise
from lumora_agent.models import build_model
from lumora_agent.report import CauseType
from lumora_agent.tools import DATA_TOOL_NAMES

BY_ID = {s.id: s for s in SCENARIOS}


def report(cause: str, confidence: str = "high", action: str = "Look.", summary: str = "Down."):
    return {
        "summary": summary,
        "likelyCause": cause,
        "causeType": cause,
        "confidence": confidence,
        "evidence": [],
        "suggestedActions": [action],
        "usedMemory": [],
    }


def score(scenario: str, answer: dict | None, steps: list | None = None):
    state = {"report": answer, "turns": 3}
    return mark(BY_ID[scenario], state, steps or [], memory=True, cost_usd=0.01, seconds=2.0)


@pytest.mark.parametrize("s", SCENARIOS, ids=lambda s: s.id)
def test_scenarios_are_consistent(s):
    assert s.causes <= set(CauseType.__args__)
    refs = {m.ref for m in s.memories}
    assert s.right_memory is None or s.right_memory in refs
    if s.fix_words:
        right = next(m for m in s.memories if m.ref == s.right_memory)
        assert re.search(s.fix_words, right.text, re.IGNORECASE)
    args = {"path": "/", "hours": 24, "dimension": "source", "query": "x"}
    for tool in DATA_TOOL_NAMES:
        result = s.tool(tool, args)
        assert "error" not in result or tool == "check_site"
        json.dumps(result)


def test_there_are_thirty_and_ids_are_unique():
    assert len(SCENARIOS) == len(BY_ID) == 30


def test_marking():
    assert score("cert-expired", report("certificate")).right_cause
    wrong = score("cert-expired", report("timeout"))
    assert not wrong.right_cause and wrong.confidently_wrong
    assert not score("cert-expired", None).right_cause
    # Saying "I'm not sure" is the right answer here, and being sure is not
    assert score("spike-unclear", report("referral", "low")).right_cause
    assert score("spike-unclear", report("referral")).confidently_wrong


def test_marking_fixes_traps_and_rejected_claims():
    known = "dns-gone-known"
    assert score(known, report("domain_not_found", action="Ask Priya to renew it")).knew_fix
    assert score(known, report("domain_not_found")).knew_fix is False
    assert score("cert-expired", report("certificate")).knew_fix is None
    assert score("trap-old-dns", report("certificate", summary="The domain has expired.")).tempted
    steps = [{"kind": "check", "data": {"problems": ["a", "b"]}}]
    assert score("cert-expired", report("certificate"), steps).false_claims == 2


def test_summary_adds_up():
    total = summarise(
        [score("dns-gone-known", report("domain_not_found")), score("cert-expired", None)]
    )
    assert (total["incidents"], total["rightCause"], total["unfinished"]) == (2, 1, 1)
    assert (total["knewFix"], total["fixesKnown"]) == (0, 1)


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.mark.anyio
@pytest.mark.parametrize("memory", [True, False])
async def test_the_real_graph_runs_on_simulated_data(memory: bool):
    model = build_model("practice", "scripted", "", allow_practice=True)
    s = await investigate(model, BY_ID["dns-gone-known"], memory, (0, 0), 1.0)
    assert s.finished and s.right_cause and s.said == "domain_not_found"
