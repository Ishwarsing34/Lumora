"""Keeps a half-finished run, so a free key with a daily limit can continue tomorrow."""

import hashlib
import json
from pathlib import Path

from .score import Score

AGENT = Path(__file__).resolve().parents[1]
# Answers from two versions of the agent, or marked by two sets of rules, can't share a score
MEASURED = [
    *(AGENT / "lumora_agent" / f for f in ("graph.py", "models.py", "report.py", "tools.py")),
    *(AGENT / "evals" / f for f in ("scenarios.py", "score.py")),
]


class OldProgress(Exception):
    """The saved answers came from a different version of the agent."""


def version() -> str:
    digest = hashlib.sha256()
    for file in MEASURED:
        digest.update(file.read_text(encoding="utf-8").encode())
    return digest.hexdigest()[:16]


def load(path: Path) -> list[Score]:
    if not path.exists():
        return []
    saved = json.loads(path.read_text(encoding="utf-8"))
    if saved["version"] != version():
        raise OldProgress
    return [Score(**row) for row in saved["incidents"]]


def save(path: Path, scores: list[Score]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    data = {"version": version(), "incidents": [s.row() for s in scores]}
    # Swapped in whole, so stopping halfway through a write can't lose earlier days
    fresh = path.with_suffix(".tmp")
    fresh.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8", newline="\n")
    fresh.replace(path)
