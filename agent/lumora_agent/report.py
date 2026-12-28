"""The agent's final answer, and the check that keeps it honest."""

import json
import re
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class Evidence(BaseModel):
    claim: str = Field(max_length=600, description="One fact, quoting numbers exactly as shown")
    source: str = Field(max_length=64, description='The "source" id of the tool result, like "T2"')


CauseType = Literal[
    "domain_not_found",
    "certificate",
    "connection_failed",
    "timeout",
    "server_error",
    "page_missing",
    "recovered",
    "campaign",
    "referral",
    "bots",
    "tracking_broken",
    "unknown",
]


class Report(BaseModel):
    """Submit the finished investigation. Call this once you can explain the incident."""

    model_config = ConfigDict(extra="ignore")

    summary: str = Field(
        min_length=1,
        max_length=1200,
        description="What happened, in two or three plain sentences for a non-technical owner",
    )
    likelyCause: str = Field(min_length=1, max_length=1200)
    causeType: CauseType = Field(
        description="The closest match. domain_not_found: the name does not resolve. "
        "certificate: HTTPS certificate problem. connection_failed: the server refuses or drops "
        "connections. timeout: too slow to answer. server_error: answers with a 5xx error. "
        "page_missing: answers 404 or 410. recovered: it works again and nothing explains the "
        "failure. campaign: the owner's own marketing. referral: another site or search sent "
        "people. bots: automated traffic. tracking_broken: the site works but visits stopped "
        "being recorded. unknown: the data fits several causes or none"
    )
    confidence: Literal["low", "medium", "high"]
    evidence: list[Evidence] = Field(max_length=12)
    suggestedActions: list[str] = Field(
        max_length=6, description="Concrete next steps, most useful first"
    )
    usedMemory: list[str] = Field(
        default_factory=list,
        max_length=4,
        description='The "ref" of each search_memory result that helped, or an empty list',
    )


# Clock times and dates get reformatted freely, so they aren't treated as figures
_TIMES = re.compile(r"\d{4}-\d{2}-\d{2}(?:T[\d:.]+Z?)?|\d{1,2}:\d{2}(?::\d{2})?")
_NUMBER = re.compile(r"(?<![\w.,/#-])\d[\d,]*+(?:\.\d+)?+(?!\w)")


def _numbers(text: str) -> list[float]:
    found = _NUMBER.findall(_TIMES.sub(" ", text))
    return [float(n.replace(",", "")) for n in found]


def _figures(value: Any) -> set[float]:
    """Every number in a tool result, including ones inside strings."""
    if isinstance(value, bool) or value is None:
        return set()
    if isinstance(value, (int, float)):
        return {abs(float(value))}
    if isinstance(value, str):
        return set(_numbers(value))
    items = value.values() if isinstance(value, dict) else value
    return set().union(*(_figures(v) for v in items)) if items else set()


def problems_with(evidence: Evidence, results: dict[str, Any]) -> str | None:
    """Why this evidence can't be trusted, or None if it holds up."""
    if evidence.source not in results:
        return f'"{evidence.source}" is not a tool result you have.'
    known = _figures(results[evidence.source])
    for n in _numbers(evidence.claim):
        # Tiny counts ("2 checks") and sensible rounding are fine
        if n > 3 and not any(abs(n - k) <= max(0.5, k * 0.01) for k in known):
            return f"{n:g} does not appear in {evidence.source}."
    return None


def known_refs(results: dict[str, Any]) -> set[str]:
    """The memories the agent was actually shown."""
    return {
        m["ref"]
        for r in results.values()
        for m in (r.get("result") or {}).get("memories", [])
        if isinstance(m, dict) and "ref" in m
    }


def as_tool_message(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))
