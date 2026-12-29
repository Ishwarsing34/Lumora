"""Turns a provider, model and the user's own key into a chat model."""

import re
from typing import Any

from langchain_anthropic import ChatAnthropic
from langchain_core.language_models import BaseChatModel
from langchain_openai import ChatOpenAI

from .net import public_client
from .practice import PracticeModel

TIMEOUT = 120
# Claude models from before adaptive thinking reject it
_OLDER_CLAUDE = re.compile(r"claude-(3|(opus|sonnet|haiku)-4-(0|1|5|20\d{6})(-|$))")
# OpenAI models that reason. The others reject the setting.
_OPENAI_REASONING = re.compile(r"^(o\d|gpt-([5-9]|\d{2}))(?!.*-chat)")


def build_model(
    provider: str,
    model: str,
    api_key: str,
    allow_practice: bool,
    base_url: str | None = None,
    retries: int = 2,
) -> BaseChatModel:
    common: dict[str, Any] = {
        "model": model,
        "api_key": api_key,
        "timeout": TIMEOUT,
        "max_retries": retries,
    }
    if provider == "practice":
        if allow_practice:
            return PracticeModel()
    elif provider == "anthropic":
        if _OLDER_CLAUDE.match(model):
            return ChatAnthropic(**common, max_tokens=8_000)
        # Thinking can't be combined with a forced tool call, so the prompt asks for
        # submit_report instead of forcing it.
        return ChatAnthropic(
            **common,
            max_tokens=16_000,
            thinking={"type": "adaptive", "display": "summarized"},
            output_config={"effort": "medium"},
        )
    elif provider == "openai":
        if _OPENAI_REASONING.match(model):
            common |= {
                "reasoning": {"effort": "medium"},
                "include": ["reasoning.encrypted_content"],
            }
        # Don't keep the site's data on OpenAI's side
        return ChatOpenAI(**common, use_responses_api=True, store=False)
    elif provider == "google":
        # Heavy to import, so only when it's used
        from langchain_google_genai import ChatGoogleGenerativeAI

        return ChatGoogleGenerativeAI(**common | {"max_retries": max(retries, 1)})
    elif base_url and base_url.startswith("https://"):
        # Everyone else speaks OpenAI's chat format at their own address
        return ChatOpenAI(
            **common,
            base_url=base_url,
            use_responses_api=False,
            http_async_client=public_client(TIMEOUT),
        )
    raise ValueError("Unknown provider")


def status_of(error: BaseException | None) -> int | None:
    """Providers put the HTTP status in different places, sometimes on the cause."""
    while error:
        for name in ("status_code", "code"):
            if isinstance(value := getattr(error, name, None), int):
                return value
        error = error.__cause__
    return None


def explain_error(error: Exception) -> str:
    """A message that is safe to show. Provider errors can echo parts of a key."""
    status = status_of(error)
    if status == 401:
        return "The AI provider rejected your API key. Check it in Settings → AI models."
    if status == 402:
        return "Your account with the AI provider is out of credit."
    if status == 403:
        return "Your API key is not allowed to use this model."
    if status == 404:
        return (
            "The AI provider doesn't offer this model to your account, "
            "or the model can't use tools, which the agent needs."
        )
    if status == 429:
        return "The AI provider says you've hit a limit or run out of credit."
    if status in (400, 422):
        return (
            "The AI provider rejected the request. The key may be wrong, the model may not "
            "support tools, or your account may be out of credit."
        )
    if status:
        return f"The AI provider had a problem (error {status}). Try again shortly."
    if type(error).__name__.endswith(("ConnectionError", "TimeoutError")):
        return "Could not reach the AI provider. Check its address in Settings → AI models."
    return "The investigation stopped because of an unexpected error."
