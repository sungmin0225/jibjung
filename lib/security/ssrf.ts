import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const PRIVATE_V4 = [
  /^0\./,
  /^10\./,
  /^100\.(6[4-9]|[7-9]\d|1[0-1]\d|12[0-7])\./,
  /^127\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^192\.0\.0\./,
  /^192\.168\./,
  /^198\.1[89]\./,
  /^22[4-9]\./,
  /^2[3-5]\d\./,
];

function isPrivateV4(address: string): boolean {
  return PRIVATE_V4.some((pattern) => pattern.test(address));
}

function isPrivateV6(address: string): boolean {
  const normalized = address.toLowerCase();
  return (
    normalized === "::1" ||
    normalized === "::" ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    normalized.startsWith("fe80") ||
    normalized.startsWith("::ffff:127.")
  );
}

export type UrlCheck = { ok: true; url: URL } | { ok: false; reason: string };

/** 사용자가 붙여넣은 단일 URL만 허용한다. https, 공인 IP, 443 포트, 사설망 금지. */
export async function checkPublicUrl(raw: string): Promise<UrlCheck> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, reason: "invalid_url" };
  }
  if (url.protocol !== "https:") return { ok: false, reason: "https_only" };
  if (url.port && url.port !== "443") return { ok: false, reason: "port_blocked" };
  const host = url.hostname.toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) {
    return { ok: false, reason: "private_host" };
  }
  if (host.includes("[")) return { ok: false, reason: "ipv6_blocked" };

  if (isIP(host) === 4) {
    if (isPrivateV4(host)) return { ok: false, reason: "private_ip" };
    return { ok: true, url };
  }

  try {
    const records = await lookup(host, { all: true, verbatim: true });
    if (records.length === 0) return { ok: false, reason: "dns_failed" };
    for (const record of records) {
      if (record.family === 4 && isPrivateV4(record.address)) return { ok: false, reason: "private_ip" };
      if (record.family === 6 && isPrivateV6(record.address)) return { ok: false, reason: "private_ip" };
    }
  } catch {
    return { ok: false, reason: "dns_failed" };
  }
  return { ok: true, url };
}
