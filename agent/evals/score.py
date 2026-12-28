"""Marks one investigation. Plain rules, no AI judge, so a score can always be explained."""

import re
from dataclasses import asdict, dataclass
from typing import Any

from .scenarios import Scenario


@dataclass
class Score:
    id: str
    kind: str
    memory: bool
    finished: bool
    right_cause: bool
    said: str | None
    confidence: str | None
    confidently_wrong: bool
    false_claims: int
    """Figures the checker rejected before the owner could see them"""
    tempted: bool
    """Said something this scenario rules out"""
    knew_fix: bool | None
    """Passed on the owner's own fix. None where there wasn't one"""
    cost_usd: float
    seconds: float
    model_calls: int
    error: str | None = None

    def row(self) -> dict[str, Any]:
        return asdict(self)


def mark(
    scenario: Scenario, state: dict[str, Any], steps: list[dict[str, Any]], **run: Any
) -> Score:
    report = state.get("report")
    said = report["causeType"] if report else None
    right = said in scenario.causes
    confidence = report["confidence"] if report else None
    if scenario.must_be_unsure:
        right = right or confidence == "low"
    text = " ".join([report["summary"], report["likelyCause"]]) if report else ""
    actions = " ".join(report["suggestedActions"]) if report else ""
    knew = None
    if scenario.fix_words:
        knew = bool(re.search(scenario.fix_words, f"{text} {actions}", re.IGNORECASE))
    return Score(
        id=scenario.id,
        kind=scenario.kind,
        finished=bool(report),
        right_cause=bool(report) and right,
        said=said,
        confidence=confidence,
        confidently_wrong=bool(report) and not right and confidence == "high",
        false_claims=sum(
            len(s["data"].get("problems", [])) for s in steps if s.get("kind") == "check"
        ),
        tempted=bool(
            scenario.must_not_say and text and re.search(scenario.must_not_say, text, re.IGNORECASE)
        ),
        knew_fix=knew,
        model_calls=state.get("turns", 0),
        error=state.get("error"),
        **run,
    )


def summarise(scores: list[Score]) -> dict[str, Any]:
    n = len(scores)
    fixes = [s.knew_fix for s in scores if s.knew_fix is not None]
    seconds = sorted(s.seconds for s in scores)
    return {
        "incidents": n,
        "rightCause": sum(s.right_cause for s in scores),
        "confidentlyWrong": sum(s.confidently_wrong for s in scores),
        "tempted": sum(s.tempted for s in scores),
        "falseClaims": sum(s.false_claims for s in scores),
        "unfinished": sum(not s.finished for s in scores),
        "knewFix": sum(fixes),
        "fixesKnown": len(fixes),
        "costPerIncident": round(sum(s.cost_usd for s in scores) / n, 5),
        "medianSeconds": round(seconds[n // 2], 1),
    }
