"""HTTP front door. Lumora posts an incident and reads the investigation as a stream."""

import hmac
import json
import logging
import os
from collections.abc import AsyncIterator
from typing import Annotated, Any

import httpx
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field, SecretStr

from .embed import embed
from .graph import build_graph, opening_messages
from .models import build_model, explain_error
from .tools import LumoraTools

log = logging.getLogger("lumora.agent")
app = FastAPI(title="Lumora agent", docs_url=None, redoc_url=None, openapi_url=None)


class Investigation(BaseModel):
    run_token: SecretStr
    provider: str = Field(max_length=32)
    model: str = Field(max_length=200)
    base_url: str | None = Field(default=None, max_length=300)
    api_key: SecretStr = SecretStr("")
    max_cost_usd: float = Field(gt=0, le=1000)
    input_price: float = Field(ge=0)
    output_price: float = Field(ge=0)
    incident: dict[str, Any]


@app.exception_handler(RequestValidationError)
async def invalid(_: Request, __: RequestValidationError) -> JSONResponse:
    # The default answer repeats the input, which can include the user's API key
    return JSONResponse({"detail": "Invalid request"}, status_code=422)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


def _authorize(header: str | None) -> None:
    secret = os.environ.get("AGENT_SECRET", "")
    if len(secret) < 16:
        raise HTTPException(503, "AGENT_SECRET is not set")
    if not hmac.compare_digest((header or "").encode(), f"Bearer {secret}".encode()):
        raise HTTPException(401, "Unauthorized")


async def run(job: Investigation) -> AsyncIterator[dict[str, Any]]:
    try:
        model = build_model(
            job.provider,
            job.model,
            job.api_key.get_secret_value(),
            allow_practice=os.environ.get("AGENT_PRACTICE_MODEL") == "true",
            base_url=job.base_url,
        )
        lumora_url = os.environ.get("LUMORA_URL", "http://localhost:3000")
        async with httpx.AsyncClient(base_url=lumora_url, timeout=60) as client:
            graph = build_graph(
                model,
                LumoraTools(client, job.run_token.get_secret_value()),
                max_cost_usd=job.max_cost_usd,
                input_price=job.input_price,
                output_price=job.output_price,
            )
            final: dict[str, Any] = {}
            async for mode, chunk in graph.astream(
                {"messages": opening_messages(job.incident)},
                {"recursion_limit": 60},
                stream_mode=["custom", "values"],
            ):
                if mode == "custom":
                    yield chunk
                else:
                    final = chunk
        if final.get("report"):
            yield {"type": "report", "report": final["report"]}
        else:
            yield {"type": "error", "message": final.get("error") or "No report was produced."}
    except Exception as e:  # noqa: BLE001 - the stream has started, so report inside it
        # Type only: messages and tracebacks from providers can contain key fragments
        log.error("investigation failed: %s", type(e).__name__)
        yield {"type": "error", "message": explain_error(e)}


class Texts(BaseModel):
    texts: list[Annotated[str, Field(max_length=4000)]] = Field(min_length=1, max_length=32)
    query: bool = False


@app.post("/embed")
async def embeddings(
    job: Texts, authorization: str | None = Header(default=None)
) -> dict[str, list[list[float]]]:
    _authorize(authorization)
    return {"vectors": await embed(job.texts, query=job.query)}


@app.post("/investigate")
async def investigate(
    job: Investigation, authorization: str | None = Header(default=None)
) -> StreamingResponse:
    _authorize(authorization)

    async def lines() -> AsyncIterator[str]:
        async for event in run(job):
            yield json.dumps(event, ensure_ascii=False) + "\n"

    return StreamingResponse(lines(), media_type="application/x-ndjson")
