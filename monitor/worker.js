// A Cloudflare Worker that wakes Lumora up to check the monitored sites.
// It runs away from Lumora's own hosting and holds no data.
export default {
  async scheduled(event, env) {
    const url = new URL("/api/cron/monitor", env.LUMORA_URL);
    // A full check every 15 minutes. In between, a quick one that lets
    // Lumora's database sleep unless a site went down or came back. Runs can
    // start a little late, so any minute from :00 to :04 counts as :00.
    if (new Date(event.scheduledTime).getUTCMinutes() % 15 >= 5) {
      url.searchParams.set("quick", "1");
    }
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${env.CRON_SECRET}` },
      signal: AbortSignal.timeout(60_000),
    });
    const body = await res.text();
    if (!res.ok) throw new Error(`Lumora answered ${res.status}: ${body}`);
    console.log(body);
  },
};
