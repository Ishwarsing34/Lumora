"""Turns text into vectors, so memories can be found by meaning. Runs here, needs no key."""

import asyncio
import hashlib
import os
import tempfile
import threading
from functools import lru_cache
from pathlib import Path

import httpx
import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

# BAAI/bge-small-en-v1.5 (MIT licence), int8 ONNX build. Pinned: vectors from different
# models can't be compared, so changing it means indexing every memory again.
MODEL = "bge-small-en-v1.5"
DIMENSIONS = 384
_BASE = (
    "https://huggingface.co/Xenova/bge-small-en-v1.5/resolve/"
    "ea104dacec62c0de699686887e3f920caeb4f3e3"
)
_FILES = {
    "onnx/model_quantized.onnx": "6c9c6101a956d62dfb5e7190c538226c0c5bb9cb27b651234b6df063ee7dbfe4",
    "tokenizer.json": "d241a60d5e8f04cc1b2b3e9ef7a4921b27bf526d9f6050ab90f9267a1f9e5c66",
}
_QUERY_PREFIX = "Represent this sentence for searching relevant passages: "
_lock = threading.Lock()


def _folder() -> Path:
    default = Path(tempfile.gettempdir()) / "lumora-embed"
    return Path(os.environ.get("EMBED_MODEL_DIR") or default)


def _file(name: str) -> Path:
    """The model file, downloaded once and always checked against its known fingerprint."""
    path = _folder() / Path(name).name
    if path.exists() and hashlib.sha256(path.read_bytes()).hexdigest() == _FILES[name]:
        return path
    data = httpx.get(f"{_BASE}/{name}", follow_redirects=True, timeout=30).raise_for_status()
    if hashlib.sha256(data.content).hexdigest() != _FILES[name]:
        raise RuntimeError(f"{name} does not match its expected checksum")
    path.parent.mkdir(parents=True, exist_ok=True)
    partial = path.with_suffix(f".{os.getpid()}.part")
    partial.write_bytes(data.content)
    partial.replace(path)
    return path


@lru_cache(maxsize=1)
def _load() -> tuple[Tokenizer, ort.InferenceSession]:
    tokenizer = Tokenizer.from_file(str(_file("tokenizer.json")))
    tokenizer.enable_truncation(512)
    tokenizer.enable_padding()
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    session = ort.InferenceSession(
        str(_file("onnx/model_quantized.onnx")), options, providers=["CPUExecutionProvider"]
    )
    return tokenizer, session


def embed_now(texts: list[str], *, query: bool = False) -> list[list[float]]:
    with _lock:
        tokenizer, session = _load()
    vectors: list[list[float]] = []
    for start in range(0, len(texts), 8):
        batch = texts[start : start + 8]
        encoded = tokenizer.encode_batch([_QUERY_PREFIX + t if query else t for t in batch])
        feed = {
            "input_ids": np.array([e.ids for e in encoded], dtype=np.int64),
            "attention_mask": np.array([e.attention_mask for e in encoded], dtype=np.int64),
            "token_type_ids": np.array([e.type_ids for e in encoded], dtype=np.int64),
        }
        first = session.run(None, feed)[0][:, 0]  # BGE uses the first token's vector
        first = first / np.linalg.norm(first, axis=1, keepdims=True)
        vectors += [[round(float(x), 6) for x in v] for v in first]
    return vectors


async def embed(texts: list[str], *, query: bool = False) -> list[list[float]]:
    return await asyncio.to_thread(embed_now, texts, query=query)


if __name__ == "__main__":  # Used by the Dockerfile to put the model in the image
    print(MODEL, len(embed_now(["ready"])[0]))
