"""Runs the agent on simulated incidents and writes the scores to evals/results/.

    uv run python -m evals.run                                    # scripted, free
    EVAL_API_KEY=... uv run python -m evals.run --provider anthropic \\
        --model claude-opus-5-6 --input-price 4 --output-price 20  # spends real money

The graph, prompt, tools and checks are the ones Lumora runs. Only the data is simulated.
"""

import argparse
import asyncio
import json
import os
import re
import sys
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from lumora_agent.graph import build_graph, opening_messages
from lumora_agent.models import build_model, explain_error

from .scenarios import SCENARIOS, Scenario
from .score import Score, mark, summarise

RESULTS = Path(__file__).resolve().parents[2] / "evals" / "results"


class SimulatedTools:
    """Stands in for Lumora's API, with the same call signature."""

    def __init__(self, scenario: Scenario):
        self._scenario = scenario

    async def call(self, name: str, args: dict[str, Any]) -> dict[str, Any]:
        return self._scenario.tool(name, args)


async def investigate(
    model: Any, scenario: Scenario, memory: bool, prices: tuple[float, float], limit: float
) -> Score:
    steps: list[dict[str, Any]] = []
    state: dict[str, Any] = {}
    tokens = (0, 0)
    started = time.monotonic()
    graph = build_graph(
        model,
        SimulatedTools(scenario),  # type: ignore[arg-type]
        max_cost_usd=limit,
        input_price=prices[0],
        output_price=prices[1],
        memory=memory,
    )
    try:
        async for mode, chunk in graph.astream(
            {"messages": opening_messages(scenario.incident(), memory=memory)},
            {"recursion_limit": 60},
            stream_mode=["custom", "values"],
        ):
            if mode == "values":
                state = chunk
            elif chunk["type"] == "usage":
                tokens = (chunk["inputTokens"], chunk["outputTokens"])
            else:
                steps.append(chunk)
    except Exception as e:  # noqa: BLE001 - one failed incident shouldn't end the run
        state = {**state, "report": None, "error": explain_error(e)}
    return mark(
        scenario,
        state,
        steps,
        memory=memory,
        cost_usd=(tokens[0] * prices[0] + tokens[1] * prices[1]) / 1_000_000,
        seconds=time.monotonic() - started,
    )


async def main() -> int:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--provider", default="practice")
    p.add_argument("--model", default="scripted")
    p.add_argument("--base-url")
    p.add_argument("--input-price", type=float, default=0, help="USD per million tokens")
    p.add_argument("--output-price", type=float, default=0, help="USD per million tokens")
    p.add_argument("--memory", choices=["both", "on", "off"], default="both")
    p.add_argument("--only", help="Comma-separated scenario ids")
    p.add_argument("--budget", type=float, default=2.0, help="Stop starting new ones at this USD")
    p.add_argument("--parallel", type=int, default=2)
    a = p.parse_args()

    practice = a.provider == "practice"
    key = os.environ.get("EVAL_API_KEY", "")
    if not practice and not key:
        p.error("Set EVAL_API_KEY to the provider's API key")
    if not practice and a.input_price <= 0:
        p.error("Pass --input-price and --output-price, so the budget can work")
    chosen = [s for s in SCENARIOS if not a.only or s.id in a.only.split(",")]
    if not chosen:
        p.error("No such scenario")

    model = build_model(a.provider, a.model, key, allow_practice=practice, base_url=a.base_url)
    prices = (a.input_price, a.output_price)
    modes = {"both": [False, True], "on": [True], "off": [False]}[a.memory]
    jobs = [(s, m) for m in modes for s in chosen]
    scores: list[Score] = []
    slots = asyncio.Semaphore(a.parallel)

    async def one(s: Scenario, memory: bool) -> None:
        async with slots:
            left = a.budget - sum(x.cost_usd for x in scores)
            if left <= 0:
                return
            score = await investigate(model, s, memory, prices, left)
            scores.append(score)
            verdict = "right" if score.right_cause else f"wrong ({score.said or score.error})"
            print(f"{'memory' if memory else 'none  '}  {s.id:22} {verdict}", flush=True)

    await asyncio.gather(*(one(s, m) for s, m in jobs))
    order = {(s.id, m): i for i, (s, m) in enumerate(jobs)}
    scores.sort(key=lambda s: order[s.id, s.memory])
    complete = len(scores) == len(jobs)
    result = {
        "provider": a.provider,
        "model": a.model,
        "ranAt": datetime.now(UTC).isoformat(timespec="seconds"),
        "complete": complete and len(chosen) == len(SCENARIOS),
        "withoutMemory": summarise(rows) if (rows := [s for s in scores if not s.memory]) else None,
        "withMemory": summarise(rows) if (rows := [s for s in scores if s.memory]) else None,
        "incidents": [s.row() for s in scores],
    }
    print(json.dumps({k: v for k, v in result.items() if k != "incidents"}, indent=2))
    if not complete:
        print("Budget reached before every incident ran.", file=sys.stderr)
    if not a.only:
        RESULTS.mkdir(parents=True, exist_ok=True)
        name = re.sub(r"[^a-z0-9.]+", "-", f"{a.provider}-{a.model}".lower())
        path = RESULTS / f"agent-{name}.json"
        path.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8", newline="\n")
        print(f"Saved {path.name}")
    return 0 if complete else 1


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
