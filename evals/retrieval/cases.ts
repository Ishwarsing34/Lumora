/**
 * Notes a site owner might have, and what the agent might search for later.
 * The searches avoid the notes' own wording, except where an error code is the
 * point. Written before any threshold was chosen; `split` keeps half unseen.
 */
export const NOTES: Record<string, { title: string; body: string }> = {
  domain: {
    title: "Domain expired",
    body: "The registration lapsed because the card on file was old. Renewed it at the registrar and turned on auto-renew.",
  },
  ssl: {
    title: "Certificate ran out",
    body: "Certbot had stopped renewing after the server move. Ran certbot renew and restarted nginx.",
  },
  db: {
    title: "Too many database connections",
    body: "Postgres hit its connection limit after a deploy. Turned on the pooler and restarted the app.",
  },
  memory: {
    title: "Server ran out of memory",
    body: "The image resizer leaked. Restarted the container and capped upload size at 5 MB.",
  },
  newsletter: {
    title: "Newsletter day",
    body: "Every first Monday we email 20,000 people and visits jump for two hours. Nothing to fix.",
  },
  reddit: {
    title: "Front page of Reddit",
    body: "A post took off and the shop slowed down. Turned on full page caching at Cloudflare.",
  },
  bots: {
    title: "Fake visitors from one country",
    body: "Scrapers hit the price list all night. Blocked their network in the firewall.",
  },
  script: {
    title: "Analytics snippet went missing",
    body: "A theme update removed the tracking tag from the header, so numbers fell to zero while the shop was fine. Pasted it back.",
  },
  payment: {
    title: "Checkout stuck on paying",
    body: "The payment provider had an outage. Switched to the backup provider and posted a banner.",
  },
  cdn: {
    title: "Pictures not loading",
    body: "The storage bucket permissions changed. Made the assets folder public again.",
  },
  dns: {
    title: "Wrong DNS record after moving host",
    body: "The A record still pointed at the old server. Updated it and waited an hour for it to spread.",
  },
  redirect: {
    title: "Endless redirects",
    body: "Cloudflare was set to Flexible while the server forced https. Changed the mode to Full (strict).",
  },
  billing: {
    title: "Hosting account suspended",
    body: "The invoice was unpaid so the host switched us off. Paid it and opened a ticket to be restored.",
  },
  links: {
    title: "Old links broken after redesign",
    body: "We renamed the blog folder and Google still sent people to the old addresses. Added 301 redirects.",
  },
  slowquery: {
    title: "Search page crawling",
    body: "A missing index made product search take 12 seconds. Added the index on product name.",
  },
  code: {
    title: "Odd worker crash",
    body: "Log said ERR_WORKER_7731 after the queue upgrade. Pinned the queue library to 4.2.",
  },
};

type Case = { query: string; want: string | null; split: "tune" | "test" };
const c = (split: Case["split"], want: string | null, query: string): Case => ({
  split,
  want,
  query,
});

export const CASES: Case[] = [
  c("tune", "domain", "website address no longer exists, ENOTFOUND"),
  c(
    "test",
    "domain",
    "site name cannot be resolved, did we forget to pay for it",
  ),
  c(
    "tune",
    "ssl",
    "browser warns the connection is not private, CERT_HAS_EXPIRED",
  ),
  c("test", "ssl", "https handshake fails because the TLS cert is out of date"),
  c("tune", "db", "500 errors, remaining connection slots are reserved"),
  c(
    "test",
    "db",
    "app can't open new sessions to the SQL server after release",
  ),
  c("tune", "memory", "process killed, OOM"),
  c(
    "test",
    "memory",
    "container keeps restarting when large photos are uploaded",
  ),
  c("tune", "newsletter", "sudden traffic spike from email campaign"),
  c(
    "test",
    "newsletter",
    "three times the usual visitors, source is our mailing list",
  ),
  c("tune", "reddit", "visitors surge from a social site and pages are slow"),
  c("test", "reddit", "viral thread sends thousands of people"),
  c(
    "tune",
    "bots",
    "huge number of pageviews from a single location, no sales",
  ),
  c("test", "bots", "suspicious automated crawling of product prices"),
  c("tune", "script", "visits dropped to nothing but the site loads normally"),
  c(
    "test",
    "script",
    "no events recorded since yesterday, homepage answers 200",
  ),
  c("tune", "payment", "customers can't pay for their order"),
  c("test", "payment", "card transactions time out at the last step"),
  c("tune", "cdn", "images return 403"),
  c("test", "cdn", "product photos are blank for everyone"),
  c(
    "tune",
    "dns",
    "after switching hosting company the site opens the old version",
  ),
  c("test", "dns", "domain points to the wrong IP address"),
  c("tune", "redirect", "ERR_TOO_MANY_REDIRECTS"),
  c("test", "redirect", "page keeps bouncing between http and https"),
  c("tune", "billing", "provider shows an account suspended page"),
  c("test", "billing", "server turned off by the host for non-payment"),
  c("tune", "links", "many 404 pages from search engines"),
  c("test", "links", "not found errors on articles since the new design"),
  c("tune", "slowquery", "product lookup is very slow"),
  c("test", "slowquery", "searching the catalogue takes over ten seconds"),
  c("tune", "code", "ERR_WORKER_7731"),
  c("test", "code", "background job died with err_worker_7731"),
  // Nothing in the notes helps here, so the right answer is no answer
  c("tune", null, "font looks different on Safari"),
  c("test", null, "GDPR cookie banner wording"),
  c("tune", null, "contact form emails go to spam"),
  c("test", null, "how to change the logo colour"),
  c("tune", null, "video player has no sound on iPhone"),
  c("test", null, "add a second language to the menu"),
  c("tune", null, "employee can't log in to the office wifi"),
  c("test", null, "calendar invite shows the wrong time zone"),
];
