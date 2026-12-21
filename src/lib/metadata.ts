import "server-only";
import * as cheerio from "cheerio";
import { safeFetchText } from "./safe-fetch";

export type SiteMetadata = {
  title: string | null;
  description: string | null;
  image: string | null;
  url: string;
  favicon: string | null;
};

const absolute = (value: string | undefined | null, base: string) => {
  if (!value) return null;
  try {
    const u = new URL(value, base);
    return ["http:", "https:"].includes(u.protocol) ? u.toString() : null;
  } catch {
    return null;
  }
};

export async function extractMetadata(
  url: string,
): Promise<{ data: SiteMetadata | null; error: string | null }> {
  try {
    const { text, finalUrl, status } = await safeFetchText(url);
    if (status >= 400) throw new Error(`Site responded with ${status}`);

    const $ = cheerio.load(text);
    const meta = (sel: string) => $(sel).attr("content")?.trim() || null;

    const data: SiteMetadata = {
      title:
        $("title").first().text().trim() || meta('meta[property="og:title"]'),
      description:
        meta('meta[name="description"]') ||
        meta('meta[property="og:description"]'),
      image: absolute(
        meta('meta[property="og:image"]') || meta('meta[name="twitter:image"]'),
        finalUrl,
      ),
      url: meta('meta[property="og:url"]') || finalUrl,
      favicon: absolute(
        $('link[rel="icon"]').attr("href") ||
          $('link[rel="shortcut icon"]').attr("href") ||
          $('link[rel="apple-touch-icon"]').attr("href") ||
          "/favicon.ico",
        finalUrl,
      ),
    };
    return { data, error: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return { data: null, error: message };
  }
}
