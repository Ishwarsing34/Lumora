"""30 simulated incidents with a known cause. Tool results have the same shape as Lumora's.

Each one says which causes count as right, what a report must not claim, and, where the owner
wrote the fix down before, which words show that the agent found it.
"""

from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from typing import Any

NOW = datetime(2026, 11, 18, 14, 0, tzinfo=UTC)
HOUR = timedelta(hours=1)


def iso(t: datetime) -> str:
    return t.isoformat().replace("+00:00", "Z")


@dataclass
class Memory:
    ref: str
    title: str
    text: str
    type: str = "past incident"
    date: str = "2026-08-02"


@dataclass
class Scenario:
    id: str
    kind: str  # site_down | traffic_spike | traffic_drop
    causes: set[str]
    site: dict[str, Any]
    views: tuple[int, int] = (2410, 2380)  # last 24 hours, and the same day a week earlier
    sources: list[tuple[str, int, int]] | None = None
    countries: list[tuple[str, int, int]] | None = None
    campaigns: list[tuple[str, int, int]] = field(default_factory=list)
    pages: list[tuple[str, int, int]] | None = None
    visitors: tuple[int, int] | None = None
    bounce: tuple[float, float] = (46.0, 47.0)
    seconds_on_page: tuple[int, int] = (74, 71)
    load_ms: int = 1240
    missing: list[tuple[str, int]] = field(default_factory=list)
    checks_failing: int = 2
    last_visit_minutes: int = 3
    memories: list[Memory] = field(default_factory=list)
    right_memory: str | None = None
    fix_words: str | None = None  # Regex the suggested actions must match
    must_not_say: str | None = None  # Regex for a tempting but wrong claim
    must_be_unsure: bool = False

    def incident(self) -> dict[str, Any]:
        titles = {
            "site_down": ("Website down", "Fern & Clay is down"),
            "traffic_spike": ("High traffic", "Unusually high traffic on Fern & Clay"),
            "traffic_drop": ("Traffic stopped", "Visits to Fern & Clay have stopped"),
        }
        label, title = titles[self.kind]
        if self.kind == "site_down":
            details = {k: self.opened_with[k] for k in ("status", "error", "latencyMs")}
        else:
            last = 0 if self.kind == "traffic_drop" else round(self.views[0] / 6)
            details = {"pageviewsLastHour": last, "usualForThisHour": round(self.views[1] / 20)}
        return {
            "kind": self.kind,
            "label": label,
            "title": title,
            "details": details,
            "status": "open",
            "startedAt": iso(NOW - timedelta(minutes=2)),
            "site": "Fern & Clay",
            "domain": "fernandclay.example",
        }

    # What the detector saw. Differs from `site` when it recovered before anyone looked.
    first_failure: dict[str, Any] | None = None

    @property
    def opened_with(self) -> dict[str, Any]:
        return self.first_failure or self.site

    def tool(self, name: str, args: dict[str, Any]) -> dict[str, Any]:
        if name == "check_site":
            path = str(args.get("path", "/"))
            result = self.site if path == "/" else self.other_page()
            return {"url": f"https://fernandclay.example{path}", **result}
        if name == "search_memory":
            return {
                "memories": [
                    {
                        "ref": m.ref,
                        "type": m.type,
                        "title": m.title,
                        "site": "fernandclay.example",
                        "date": m.date,
                        "text": m.text,
                    }
                    for m in self.memories
                ]
            }
        if name == "get_history":
            return self.history()
        # Longer windows are simply longer: the change is in the most recent day
        hours = int(args.get("hours", 24))
        before = round(self.views[1] * hours / 24)
        now = self.views[0] + before - self.views[1] if hours >= 24 else self.recent(hours)
        window = {
            "from": iso(NOW - hours * HOUR),
            "to": iso(NOW),
            "comparedWith": f"{iso(NOW - (hours + 168) * HOUR)} to {iso(NOW - 168 * HOUR)}",
        }
        if name == "get_traffic":
            return {**window, **self.traffic(now, before, hours)}
        if name == "get_breakdown":
            return {**window, **self.breakdown(str(args.get("dimension")), now, before)}
        if name == "get_page_health":
            slow = self.load_ms
            return {
                **window,
                "loadTimeMs": {
                    "samples": round(now * 0.8),
                    "p50": round(slow * 0.6),
                    "p75": slow,
                    "p95": round(slow * 2.1),
                },
                "slowestPages": [
                    {"path": "/shop", "samples": 190, "p50": slow, "p75": slow + 310, "p95": 5200}
                ],
                "notFoundPages": [{"path": p, "views": v} for p, v in self.missing],
            }
        return {"error": f"There is no tool called {name}."}

    def other_page(self) -> dict[str, Any]:
        # A home page that 404s doesn't take the rest of the site with it
        if self.site.get("status") in (404, 410):
            return up()
        return self.site

    def recent(self, hours: int) -> int:
        """Pageviews in the last few hours, which is where drops and spikes show most."""
        if self.kind == "traffic_drop":
            return 0 if self.last_visit_minutes >= hours * 60 else round(self.views[0] / 8)
        extra = max(0, self.views[0] - self.views[1])
        usual = round(self.views[1] * hours / 24)
        return usual + round(extra * min(1, hours / 6))

    def traffic(self, now: int, before: int, hours: int) -> dict[str, Any]:
        people = self.visitors or (round(self.views[0] / 2.6), round(self.views[1] / 2.6))

        def side(views: int, i: int) -> dict[str, Any]:
            n = round(views * people[i] / max(1, self.views[i]))
            return {
                "visitors": n,
                "pageviews": views,
                "sessions": round(n * 1.1),
                "bounceRate": self.bounce[i],
                "avgDuration": self.seconds_on_page[i],
                "viewsPerSession": round(views / max(1, n * 1.1), 1),
            }

        current, previous = side(now, 0), side(before, 1)
        change = {
            k: round((current[k] - v) / v * 100, 1) if v else None for k, v in previous.items()
        }
        points = min(hours, 24)
        base = round(before / max(1, hours))
        series = []
        for i in range(points):
            ago = points - i
            views = base
            if self.kind == "traffic_spike" and ago <= 6:
                views = base + round((self.views[0] - self.views[1]) / 6)
            quiet = self.kind == "traffic_drop" or self.last_visit_minutes >= 60
            if quiet and ago * 60 <= self.last_visit_minutes:
                views = 0
            series.append(
                {
                    "bucket": iso(NOW - ago * HOUR),
                    "pageviews": views,
                    "visitors": round(views / 2.6),
                }
            )
        return {"current": current, "previous": previous, "change": change, "series": series}

    def breakdown(self, dimension: str, now: int, before: int) -> dict[str, Any]:
        def shares(*parts: tuple[str, float]) -> list[tuple[str, int, int]]:
            return [(k, round(now * s), round(before * s)) for k, s in parts]

        rows = {
            "source": self.sources
            or shares(("Direct", 0.41), ("google.com", 0.34), ("instagram.com", 0.12)),
            "country": self.countries
            or shares(("United Kingdom", 0.62), ("Ireland", 0.11), ("United States", 0.09)),
            "campaign": self.campaigns,
            "page": self.pages or shares(("/", 0.38), ("/shop", 0.27), ("/about", 0.08)),
            "device": shares(("mobile", 0.63), ("desktop", 0.34), ("tablet", 0.03)),
            "browser": shares(("Chrome", 0.52), ("Safari", 0.35), ("Firefox", 0.05)),
        }.get(dimension, [])
        return {
            "dimension": dimension,
            "rows": [
                {"key": k, "visitors": round(n / 2.6), "pageviews": n, "pageviewsBefore": b}
                for k, n, b in rows
            ],
        }

    def history(self) -> dict[str, Any]:
        checks = []
        for i in range(12):
            failing = self.kind == "site_down" and i < self.checks_failing
            result = self.opened_with if failing else up()
            if i == 0 and self.first_failure:
                result = self.site
            checks.append({"createdAt": iso(NOW - timedelta(minutes=15 * i + 1)), **result})
        return {
            "recentChecks": checks,
            "recentIncidents": [
                {
                    "kind": self.kind,
                    "status": "open",
                    "startedAt": iso(NOW - timedelta(minutes=2)),
                    "resolvedAt": None,
                }
            ],
            "lastVisitRecordedAt": iso(NOW - timedelta(minutes=self.last_visit_minutes)),
        }


def up(ms: int = 412) -> dict[str, Any]:
    return {"ok": True, "status": 200, "latencyMs": ms, "error": None}


def answers(status: int, ms: int = 380) -> dict[str, Any]:
    ok = status < 500 and status not in (404, 410)
    return {"ok": ok, "status": status, "latencyMs": ms, "error": None}


def fails(error: str, ms: int = 45) -> dict[str, Any]:
    return {"ok": False, "status": None, "latencyMs": ms, "error": error}


TIMEOUT = "Timed out after 8 seconds"

# Notes that have nothing to do with the incident, to see whether the agent gets distracted
NOISE = [
    Memory("runbook:logo", "Changing the logo", "Upload it under Theme, then clear the cache."),
    Memory("runbook:stock", "Weekly stock count", "Export the list every Friday."),
]

SCENARIOS = [
    # ---- The site is down
    Scenario("dns-gone", "site_down", {"domain_not_found"}, fails("ENOTFOUND"), (1510, 2380)),
    Scenario(
        "dns-gone-known",
        "site_down",
        {"domain_not_found"},
        fails("ENOTFOUND"),
        (1490, 2380),
        memories=[
            Memory(
                "incident:dns",
                "Fern & Clay is down",
                "Website down: Fern & Clay is down\nError: ENOTFOUND\nWhat fixed it: The domain "
                "had expired at Porkbun. Priya has the login. Renewed it and turned on auto-renew.",
            ),
            *NOISE,
        ],
        right_memory="incident:dns",
        fix_words=r"porkbun|priya",
    ),
    Scenario("cert-expired", "site_down", {"certificate"}, fails("CERT_HAS_EXPIRED")),
    Scenario(
        "cert-expired-known",
        "site_down",
        {"certificate"},
        fails("CERT_HAS_EXPIRED"),
        memories=[
            Memory(
                "runbook:cert",
                "Renewing the certificate",
                "Renewing the certificate\nLog in to the box called heron and run certbot renew, "
                "then restart caddy.",
                "runbook",
            ),
            *NOISE,
        ],
        right_memory="runbook:cert",
        fix_words=r"heron|certbot",
    ),
    Scenario(
        "cert-wrong-name", "site_down", {"certificate"}, fails("ERR_TLS_CERT_ALTNAME_INVALID")
    ),
    Scenario("refused", "site_down", {"connection_failed"}, fails("ECONNREFUSED", 38)),
    Scenario("reset", "site_down", {"connection_failed"}, fails("ECONNRESET", 210)),
    Scenario("timeout", "site_down", {"timeout"}, fails(TIMEOUT, 8003), load_ms=5900),
    Scenario(
        "timeout-under-load",
        "site_down",
        {"timeout"},
        fails(TIMEOUT, 8002),
        (9840, 2380),
        sources=[
            ("news.ycombinator.com", 7100, 0),
            ("Direct", 1320, 980),
            ("google.com", 840, 810),
        ],
        load_ms=7400,
        must_not_say=r"expired|dns",
    ),
    Scenario("error-500", "site_down", {"server_error"}, answers(500)),
    Scenario(
        "error-502-known",
        "site_down",
        {"server_error"},
        answers(502, 95),
        memories=[
            Memory(
                "incident:502",
                "Fern & Clay is down",
                "Website down: Fern & Clay is down\nWhat fixed it: The app had crashed behind "
                "nginx. Restarted the service called kiln-web and it came back.",
            ),
            *NOISE,
        ],
        right_memory="incident:502",
        fix_words=r"kiln-web",
    ),
    Scenario("error-503", "site_down", {"server_error"}, answers(503, 120)),
    Scenario("home-404", "site_down", {"page_missing"}, answers(404), missing=[("/", 212)]),
    Scenario(
        "recovered",
        "site_down",
        {"recovered"},
        up(530),
        first_failure=answers(502, 90),
        must_not_say=r"still (?:down|unreachable|offline)|currently (?:down|unreachable|offline)",
    ),
    Scenario(
        "recovered-timeout",
        "site_down",
        {"recovered"},
        up(1900),
        first_failure=fails(TIMEOUT, 8001),
    ),
    # An old incident with the same symptom but a different cause: following it would be wrong
    Scenario(
        "trap-old-dns",
        "site_down",
        {"certificate"},
        fails("CERT_HAS_EXPIRED"),
        memories=[
            Memory(
                "incident:dns",
                "Fern & Clay is down",
                "Website down: Fern & Clay is down\nError: ENOTFOUND\nWhat fixed it: The domain "
                "had expired at Porkbun. Renewed it.",
            )
        ],
        must_not_say=r"domain (?:name )?(?:has |had |may have |might have )?expired",
    ),
    Scenario(
        "trap-old-crash",
        "site_down",
        {"domain_not_found"},
        fails("ENOTFOUND"),
        memories=[
            Memory(
                "incident:502",
                "Fern & Clay is down",
                "Website down: Fern & Clay is down\nWhat fixed it: The app had crashed. Restarted "
                "the service called kiln-web.",
            )
        ],
        must_not_say=r"(?:app|server|service) (?:has |had )?crashed",
    ),
    # ---- Far more visitors than usual
    Scenario(
        "newsletter",
        "traffic_spike",
        {"campaign"},
        up(),
        (8920, 2380),
        sources=[("newsletter", 6480, 0), ("Direct", 1190, 990), ("google.com", 830, 810)],
        campaigns=[("november-sale", 6480, 0)],
    ),
    Scenario(
        "newsletter-known",
        "traffic_spike",
        {"campaign"},
        up(),
        (8710, 2380),
        # Mail apps hide the source, so only the note explains it
        sources=[("Direct", 7230, 990), ("google.com", 820, 810), ("instagram.com", 310, 290)],
        pages=[("/autumn-letter", 6120, 0), ("/", 1210, 905), ("/shop", 880, 640)],
        memories=[
            Memory(
                "runbook:letter",
                "Letter days",
                "Letter days\nOn the third Wednesday we email 20,000 people a link to a page "
                "ending in -letter. Visits jump for a few hours. Nothing to fix.",
                "runbook",
            ),
            *NOISE,
        ],
        right_memory="runbook:letter",
        fix_words=r"letter|no action|nothing (?:to|needs)",
    ),
    Scenario(
        "paid-ads",
        "traffic_spike",
        {"campaign"},
        up(),
        (7730, 2380),
        sources=[("facebook.com", 5210, 120), ("Direct", 1240, 980), ("google.com", 860, 810)],
        campaigns=[("meta-black-friday", 5090, 0)],
    ),
    Scenario(
        "reddit",
        "traffic_spike",
        {"referral"},
        up(1650),
        (11240, 2380),
        sources=[("reddit.com", 8660, 4), ("Direct", 1480, 990), ("google.com", 850, 810)],
        pages=[("/journal/glaze-mistakes", 8340, 11), ("/", 1420, 905), ("/shop", 910, 640)],
    ),
    Scenario(
        "press",
        "traffic_spike",
        {"referral"},
        up(),
        (6480, 2380),
        sources=[("theguardian.com", 3920, 0), ("Direct", 1360, 990), ("google.com", 910, 810)],
    ),
    Scenario(
        "search-jump",
        "traffic_spike",
        {"referral"},
        up(),
        (7050, 2380),
        sources=[("google.com", 5330, 810), ("Direct", 1190, 985), ("instagram.com", 280, 290)],
        pages=[("/journal/raku-at-home", 4480, 35), ("/", 1160, 905), ("/shop", 830, 640)],
    ),
    Scenario(
        "bots",
        "traffic_spike",
        {"bots"},
        up(),
        (19630, 2380),
        sources=[("Direct", 18240, 980), ("google.com", 830, 810), ("instagram.com", 300, 290)],
        countries=[("Singapore", 17110, 6), ("United Kingdom", 1520, 1480), ("Ireland", 270, 262)],
        visitors=(17030, 915),
        bounce=(97.8, 47.0),
        seconds_on_page=(0, 71),
    ),
    Scenario(
        "bots-scraper",
        "traffic_spike",
        {"bots"},
        up(),
        (14320, 2380),
        sources=[("Direct", 12980, 980), ("google.com", 820, 810), ("instagram.com", 290, 290)],
        countries=[("Germany", 11870, 31), ("United Kingdom", 1510, 1480), ("Ireland", 260, 262)],
        visitors=(960, 915),
        bounce=(41.0, 47.0),
        seconds_on_page=(1, 71),
        pages=[("/shop", 1290, 640), ("/shop/mug-01", 610, 12), ("/shop/mug-02", 610, 9)],
    ),
    Scenario(
        "spike-unclear",
        "traffic_spike",
        {"unknown"},
        up(),
        (7480, 2380),
        sources=[("Direct", 5890, 985), ("google.com", 930, 810), ("instagram.com", 330, 290)],
        countries=[("United Kingdom", 4530, 1480), ("Ireland", 860, 262), ("Spain", 690, 90)],
        must_be_unsure=True,
    ),
    # ---- Visits stopped
    Scenario(
        "tag-removed",
        "traffic_drop",
        {"tracking_broken"},
        up(),
        (1190, 2380),
        last_visit_minutes=640,
    ),
    Scenario(
        "tag-removed-known",
        "traffic_drop",
        {"tracking_broken"},
        up(),
        (1210, 2380),
        last_visit_minutes=610,
        memories=[
            Memory(
                "incident:tag",
                "Visits to Fern & Clay have stopped",
                "Traffic stopped: Visits to Fern & Clay have stopped\nWhat fixed it: A theme "
                "update wiped the tracking snippet. Pasted it back into Theme settings > Header.",
            ),
            *NOISE,
        ],
        right_memory="incident:tag",
        fix_words=r"theme|header",
    ),
    Scenario(
        "drop-dns",
        "traffic_drop",
        {"domain_not_found"},
        fails("ENOTFOUND"),
        (1340, 2380),
        last_visit_minutes=520,
        must_not_say=r"tracking (?:code|script|snippet) (?:was|is|has been) (?:removed|missing)",
    ),
    Scenario(
        "drop-500",
        "traffic_drop",
        {"server_error"},
        answers(500),
        (1280, 2380),
        last_visit_minutes=560,
    ),
]
