"""Which language the person using the software has chosen.

The React app sends it in the `X-Lang` header (`hi` or `en`) with every request, so that
messages written by the server come back in the same language as the screen.
"""
from fastapi import Request


def is_english(request: Request) -> bool:
    return request.headers.get("x-lang", "").strip().lower().startswith("en")


def say(request: Request, hindi: str, english: str) -> str:
    return english if is_english(request) else hindi
