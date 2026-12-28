FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim
WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy PYTHONUNBUFFERED=1
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev
COPY lumora_agent ./lumora_agent
ENV EMBED_MODEL_DIR=/app/model
RUN .venv/bin/python -m lumora_agent.embed
RUN useradd --system agent
USER agent
EXPOSE 8000
HEALTHCHECK CMD [".venv/bin/python", "-c", "import urllib.request as u; u.urlopen('http://127.0.0.1:8000/health')"]
CMD [".venv/bin/uvicorn", "lumora_agent.main:app", "--host", "0.0.0.0", "--port", "8000"]
