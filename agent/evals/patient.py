"""Waits out a provider's short limits, and says when a longer one needs another day."""

import asyncio
import time
from typing import Any

from lumora_agent.models import status_of

LONGEST_WAIT = 120
TRIES = 6
# The account's fault or the provider's, never the model's, so these don't count as answers
NOT_AN_ANSWER = {401, 402, 403, 404, 408, 413, 429}


def is_outage(error: BaseException) -> bool:
    status = status_of(error)
    if status:
        return status in NOT_AN_ANSWER or status >= 500
    return type(error).__name__.endswith(("ConnectionError", "TimeoutError"))


def is_too_big(error: BaseException) -> bool:
    """One request over a per-minute limit. Waiting never helps, but other incidents may fit."""
    status = status_of(error)
    # Groq answers 429 for this too, and only its message tells the two apart
    return status == 413 or (status == 429 and "too large" in str(error).lower())


def wait_for(error: BaseException, attempt: int) -> float | None:
    """Seconds until it's worth trying again, or None to give up."""
    status = status_of(error)
    if (
        is_too_big(error)
        or not is_outage(error)
        or status in NOT_AN_ANSWER - {408, 429}
        or attempt >= TRIES
    ):
        return None
    headers = getattr(getattr(error, "response", None), "headers", None) or {}
    try:
        wait = float(headers.get("retry-after", ""))
    except ValueError:
        # Per-minute limits often come without a time to wait
        wait = 61.0 if status == 429 else 5.0 * 2**attempt
    return wait + 1 if wait <= LONGEST_WAIT else None


class Patient:
    """Stands in for the chat model. `waited` is time the model wasn't to blame for."""

    def __init__(self, model: Any):
        self._model = model
        self.waited = 0.0

    def bind_tools(self, tools: Any) -> "Patient":
        self._model = self._model.bind_tools(tools)
        return self

    async def ainvoke(self, messages: Any) -> Any:
        attempt = 0
        while True:
            started = time.monotonic()
            try:
                return await self._model.ainvoke(messages)
            except Exception as e:
                wait = wait_for(e, attempt)
                if wait is None:
                    raise
                await asyncio.sleep(wait)
                self.waited += time.monotonic() - started
                attempt += 1
