"""A scripted stand-in for an AI model: real tools and real data, no key, no intelligence.

It exists so the whole pipeline can be tried and tested without paying for tokens.
"""

import json
from typing import Any
from uuid import uuid4

from langchain_core.language_models import BaseChatModel
from langchain_core.messages import AIMessage, BaseMessage, ToolMessage
from langchain_core.outputs import ChatGeneration, ChatResult


def _call(name: str, **args: Any) -> dict[str, Any]:
    return {"name": name, "args": args, "id": f"call_{uuid4().hex[:12]}", "type": "tool_call"}


class PracticeModel(BaseChatModel):
    @property
    def _llm_type(self) -> str:
        return "practice"

    def bind_tools(self, tools: Any, **kwargs: Any) -> "PracticeModel":
        return self

    def _generate(
        self, messages: list[BaseMessage], stop: Any = None, run_manager: Any = None, **kwargs: Any
    ) -> ChatResult:
        turn = sum(isinstance(m, AIMessage) for m in messages)
        if turn == 0:
            reply = AIMessage(
                "First I'll load the site and look at its recent checks.",
                tool_calls=[_call("check_site", path="/"), _call("get_history")],
            )
        elif turn == 1:
            reply = AIMessage(
                "Next, is this affecting visitors, and where do they come from?",
                tool_calls=[
                    _call("get_traffic", hours=24),
                    _call("get_breakdown", dimension="source", hours=24),
                    _call("search_memory", query=self._symptoms(messages)),
                ],
            )
        else:
            reply = AIMessage("", tool_calls=[_call("submit_report", **self._report(messages))])
        return ChatResult(generations=[ChatGeneration(message=reply)])

    @staticmethod
    def _cause_type(site: dict[str, Any]) -> str:
        """Only looks at the site itself, so it's a fair floor for real models to beat."""
        error, status = str(site.get("error") or ""), site.get("status") or 0
        if "ENOTFOUND" in error:
            return "domain_not_found"
        if "CERT" in error:
            return "certificate"
        if "Timed out" in error:
            return "timeout"
        if error:
            return "connection_failed"
        if status >= 500:
            return "server_error"
        return "page_missing" if status in (404, 410) else "unknown"

    @staticmethod
    def _symptoms(messages: list[BaseMessage]) -> str:
        for m in messages:
            if isinstance(m, ToolMessage) and m.name == "check_site":
                site = json.loads(m.text).get("result", {})
                if not site.get("ok"):
                    return f"Website down {site.get('error') or site.get('status') or ''}"
        return "Unusual change in traffic"

    @staticmethod
    def _report(messages: list[BaseMessage]) -> dict[str, Any]:
        found: dict[str, tuple[str, dict[str, Any]]] = {}
        for m in messages:
            if isinstance(m, ToolMessage) and m.name != "submit_report":
                body = json.loads(m.text)
                found[m.name] = (body.get("source", ""), body.get("result", {}))
        evidence = []
        site_id, site = found.get("check_site", ("", {}))
        down = not site.get("ok")
        if site.get("error"):
            evidence.append({"claim": f"The site failed with {site['error']}", "source": site_id})
        elif site.get("status"):
            evidence.append({"claim": f"The site answered {site['status']}", "source": site_id})
        traffic_id, traffic = found.get("get_traffic", ("", {}))
        if "current" in traffic:
            views, before = traffic["current"]["pageviews"], traffic["previous"]["pageviews"]
            evidence.append(
                {
                    "claim": f"{views} pageviews in 24 hours, against {before} a week earlier",
                    "source": traffic_id,
                }
            )
        source_id, sources = found.get("get_breakdown", ("", {}))
        top = (sources.get("rows") or [None])[0]
        if top:
            evidence.append(
                {
                    "claim": f"Top source: {top['key']}, {top['pageviews']} pageviews",
                    "source": source_id,
                }
            )
        _, memory = found.get("search_memory", ("", {}))
        known = (memory.get("memories") or [None])[0]
        no_dns = "ENOTFOUND" in str(site.get("error"))
        tip = "Look at the top source and see what changed there."
        return {
            "summary": "The site can't be reached right now."
            if down
            else "The site is reachable. The change is in how many people visit.",
            "likelyCause": "The domain name does not resolve, so browsers can't find the site."
            if no_dns
            else "The web server is not answering properly."
            if down
            else "A change in traffic, not an outage.",
            "causeType": PracticeModel._cause_type(site),
            "confidence": "medium" if no_dns else "low",
            "evidence": evidence,
            "usedMemory": [known["ref"]] if known else [],
            "suggestedActions": [
                "Check that the domain hasn't expired and its DNS records are correct.",
                "Check your hosting provider's status page.",
            ]
            if down
            else [tip],
        }
