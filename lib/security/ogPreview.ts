import { checkPublicUrl } from "@/lib/security/ssrf";
import type { OgPreview } from "@/lib/types";

const UA = "Zip-ingBot/0.1 (metadata preview; +https://jibjung-demo.vercel.app/about)";
const MAX_BYTES = 512 * 1024;

function extractMeta(html: string, property: string): string | undefined {
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${property}["'][^>]*content=["']([^"']*)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${property}["']`, "i"),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decodeEntities(match[1]).slice(0, 300);
  }
  return undefined;
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

async function readLimited(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder("utf-8");
  let received = 0;
  let text = "";
  while (received < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      received += value.byteLength;
      text += decoder.decode(value, { stream: true });
    }
  }
  try {
    await reader.cancel();
  } catch {
    // 이미 끝난 스트림은 무시
  }
  return text;
}

export async function fetchOgPreview(rawUrl: string): Promise<OgPreview> {
  let current = rawUrl;
  for (let hop = 0; hop <= 2; hop += 1) {
    const check = await checkPublicUrl(current);
    if (!check.ok) return { ok: false, reason: check.reason };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch(check.url, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "user-agent": UA,
          accept: "text/html,application/xhtml+xml",
        },
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) return { ok: false, reason: "redirect_without_location" };
        current = new URL(location, check.url).toString();
        continue;
      }
      if (!response.ok) return { ok: false, reason: `http_${response.status}` };
      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.includes("text/html")) return { ok: false, reason: "not_html" };
      const html = await readLimited(response);
      const title = extractMeta(html, "og:title") ?? decodeEntities(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? "").slice(0, 300);
      const description = extractMeta(html, "og:description") ?? extractMeta(html, "description");
      const siteName = extractMeta(html, "og:site_name");
      if (!title && !description) return { ok: false, reason: "no_metadata" };
      return {
        ok: true,
        url: check.url.toString(),
        title: title || undefined,
        description,
        siteName,
      };
    } catch (error) {
      const reason = error instanceof Error && error.name === "AbortError" ? "timeout" : "fetch_failed";
      return { ok: false, reason };
    } finally {
      clearTimeout(timer);
    }
  }
  return { ok: false, reason: "too_many_redirects" };
}
