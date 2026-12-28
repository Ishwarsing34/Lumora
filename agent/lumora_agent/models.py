"""Turns a provider, model and the user's own key into a chat model."""

from typing import Any

from langchain_anthropic import ChatAnthropic
from langchain_core.language_models import BaseChatModel
from langchain_openai import ChatOpenAI

from .practice import PracticeModel


def build_model(provider: str, model: str, api_key: str, allow_practice: bool) -> BaseChatModel:
    common: dict[str, Any] = {"model": model, "api_key": api_key, "timeout": 120, "max_retries": 2}
    if provider == "anthropic":
        # Thinking can't be combined with a forced tool call, so the prompt asks for
        # submit_report instead of forcing it.
        return ChatAnthropic(
            **common,
            max_tokens=16_000,
            thinking={"type": "adaptive", "display": "summarized"},
            output_config={"effort": "medium"},
        )
    if provider == "openai":
        return ChatOpenAI(
            **common,
            use_responses_api=True,
            reasoning={"effort": "medium"},
            # Don't keep the site's data on OpenAI's side
            store=False,
            include=["reasoning.encrypted_content"],
        )
    if provider == "practice" and allow_practice:
        return PracticeModel()
    raise ValueError("Unknown provider")


def explain_error(error: Exception) -> str:
    """A message that is safe to show. Provider errors can echo parts of a key."""
    status = getattr(error, "status_code", None)
    if status == 401:
        return "The AI provider rejected your API key. Check it in Settings → AI models."
    if status == 403:
        return "Your API key is not allowed to use this model."
    if status == 404:
        return "The AI provider doesn't offer this model to your account."
    if status == 429:
        return "The AI provider says you've hit a limit or run out of credit."
    if status == 400:
        return "The AI provider rejected the request. Your account may be out of credit."
    if status:
        return f"The AI provider had a problem (error {status}). Try again shortly."
    return "The investigation stopped because of an unexpected error."
