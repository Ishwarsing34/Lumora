"""Five read-only tools. They run inside Lumora, which owns the data and the rules."""

from typing import Any

import httpx
from langchain_core.utils.function_calling import convert_to_openai_tool

from .report import Report

_HOURS = {
    "type": "integer",
    "minimum": 1,
    "maximum": 720,
    "description": "How many hours to look back",
}


def _tool(name: str, description: str, properties: dict[str, Any]) -> dict[str, Any]:
    return {
        "type": "function",
        "function": {
            "name": name,
            "description": description,
            "parameters": {
                "type": "object",
                "properties": properties,
                "required": list(properties),
                "additionalProperties": False,
            },
        },
    }


DATA_TOOLS = [
    _tool(
        "check_site",
        "Load a page of the site right now. Returns the HTTP status, time taken and any "
        "network error. ENOTFOUND means the domain name does not resolve.",
        {"path": {"type": "string", "description": 'Page to load, like "/" or "/pricing"'}},
    ),
    _tool(
        "get_traffic",
        "Visitors, pageviews and sessions for the last N hours, compared with the same hours "
        "in an earlier week, plus a series over time.",
        {"hours": _HOURS},
    ),
    _tool(
        "get_breakdown",
        "The top 10 pages, traffic sources, campaigns, countries, devices or browsers for the "
        "last N hours, each with its earlier pageviews. Shows where a change comes from.",
        {
            "dimension": {
                "type": "string",
                "enum": ["page", "source", "campaign", "country", "device", "browser"],
            },
            "hours": _HOURS,
        },
    ),
    _tool(
        "get_page_health",
        "Real visitors' page load times in milliseconds, the slowest pages, and views of "
        "missing (404) pages for the last N hours.",
        {"hours": _HOURS},
    ),
    _tool(
        "get_history",
        "The latest uptime checks, past incidents, and when the last visit was recorded.",
        {},
    ),
]

SUBMIT = "submit_report"
_submit_tool = convert_to_openai_tool(Report)
_submit_tool["function"]["name"] = SUBMIT
ALL_TOOLS = [*DATA_TOOLS, _submit_tool]
DATA_TOOL_NAMES = {t["function"]["name"] for t in DATA_TOOLS}


class LumoraTools:
    """Runs tools through Lumora's API with a pass that covers one site and one run."""

    def __init__(self, client: httpx.AsyncClient, run_token: str):
        self._client = client
        self._headers = {"Authorization": f"Bearer {run_token}"}

    async def call(self, name: str, args: dict[str, Any]) -> dict[str, Any]:
        if name not in DATA_TOOL_NAMES:
            return {"error": f"There is no tool called {name}."}
        try:
            res = await self._client.post(
                "/api/agent/tools", json={"tool": name, "args": args}, headers=self._headers
            )
            body = res.json()
        except (httpx.HTTPError, ValueError):
            return {"error": "The tool could not be reached."}
        if res.status_code != 200:
            return {"error": str(body.get("message", "The tool failed."))}
        return body["result"]
