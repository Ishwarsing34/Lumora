"""An HTTP client for addresses users type in. It only ever connects to public ones."""

import asyncio
import ipaddress
import socket
from typing import Any

import httpcore
import httpx
from httpcore._backends.auto import AutoBackend


class PublicOnly(AutoBackend):
    """Checks the address actually dialled, so DNS can't change between check and use."""

    async def connect_tcp(self, host: str, port: int, *args: Any, **kwargs: Any):
        try:
            found = await asyncio.get_running_loop().getaddrinfo(
                host, port, type=socket.SOCK_STREAM
            )
        except OSError as e:
            raise httpcore.ConnectError("Address not found") from e
        ips = [info[4][0] for info in found]
        if not ips or not all(is_public(ip) for ip in ips):
            raise httpcore.ConnectError("Not a public address")
        # IPv4 first: many hosts, Vercel included, can't reach IPv6
        failure: Exception | None = None
        for ip in sorted(set(ips), key=lambda ip: ":" in ip)[:3]:
            try:
                return await super().connect_tcp(ip, port, *args, **kwargs)
            except (httpcore.ConnectError, httpcore.ConnectTimeout) as e:
                failure = e
        raise failure or httpcore.ConnectError("Could not connect")


def is_public(ip: str) -> bool:
    address = ipaddress.ip_address(ip.split("%")[0])
    mapped = getattr(address, "ipv4_mapped", None)
    address = mapped or address
    return address.is_global and not address.is_multicast


def public_client(timeout: float) -> httpx.AsyncClient:
    transport = httpx.AsyncHTTPTransport()
    # httpx has no public setting for this; the tests notice if it moves
    transport._pool._network_backend = PublicOnly()
    # A redirect would carry the user's key to another address
    return httpx.AsyncClient(
        transport=transport,
        timeout=httpx.Timeout(timeout, connect=10),
        follow_redirects=False,
    )
