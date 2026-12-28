// A Cloudflare Worker that wakes Lumora up to check the monitored sites.
// It runs away from Lumora's own hosting and holds no data.
export default {
  async scheduled(_event, env) {
    const res = await fetch(new URL("/api/cron/monitor", env.LUMORA_URL), {
      headers: { Authorization: `Bearer ${env.CRON_SECRET}` },
      signal: AbortSignal.timeout(60_000),
    });
    const body = await res.text();
    if (!res.ok) throw new Error(`Lumora answered ${res.status}: ${body}`);
    console.log(body);
  },
};
