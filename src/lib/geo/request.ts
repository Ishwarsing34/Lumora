import { countryName } from "./countries";

/** Read the visitor country from common CDN / edge headers. */
export function getCountryFromHeaders(headers: Headers): {
  code: string;
  name: string;
} {
  const akamai = headers
    .get("x-akamai-edgescape")
    ?.split(",")
    .find((p) => p.trim().startsWith("country_code="))
    ?.split("=")[1];

  const raw =
    headers.get("x-vercel-ip-country") ||
    headers.get("cf-ipcountry") ||
    headers.get("fastly-geo-country") ||
    headers.get("cloudfront-viewer-country") ||
    akamai ||
    "XX";

  const code = /^[A-Za-z]{2}$/.test(raw) ? raw.toUpperCase() : "XX";
  return { code, name: countryName(code) };
}
