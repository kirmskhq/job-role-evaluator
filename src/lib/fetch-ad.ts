import { lookup } from "node:dns/promises";
import net from "node:net";

const MAX_BYTES = 2_000_000;
const TIMEOUT_MS = 8000;

export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    );
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith("::ffff:")) return isPrivateIp(v6.slice(7));
  return v6 === "::1" || v6 === "::" || v6.startsWith("fc") || v6.startsWith("fd") || v6.startsWith("fe80");
}

async function assertPublicUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new FetchAdError("That doesn't look like a valid link.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new FetchAdError("Only http and https links are supported.");
  }
  const addrs = await lookup(url.hostname, { all: true }).catch(() => {
    throw new FetchAdError("We couldn't reach that website.");
  });
  if (addrs.length === 0 || addrs.some((a) => isPrivateIp(a.address))) {
    throw new FetchAdError("That link can't be opened.");
  }
  return url;
}

export class FetchAdError extends Error {}

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", hellip: "…",
};

function decodeEntities(s: string): string {
  return s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[code.toLowerCase()] ?? m;
  });
}

export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style|noscript|svg|head|nav|footer)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6]|tr|section|article)>/gi, "\n")
      .replace(/<li[^>]*>/gi, "\n- ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n\s*\n+/g, "\n\n")
    .trim();
}

/** Many job boards embed a schema.org JobPosting; it's the cleanest source when present. */
function extractJobPosting(html: string): string | null {
  const blocks = html.match(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi) ?? [];
  for (const block of blocks) {
    const json = block.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, "");
    try {
      const data = JSON.parse(json);
      const items = Array.isArray(data) ? data : data["@graph"] ?? [data];
      for (const item of items) {
        if (item?.["@type"] === "JobPosting") {
          const parts = [
            item.title,
            item.hiringOrganization?.name,
            JSON.stringify(item.jobLocation ?? ""),
            item.employmentType,
            item.baseSalary ? `Salary: ${JSON.stringify(item.baseSalary)}` : "",
            htmlToText(String(item.description ?? "")),
          ];
          return parts.filter(Boolean).join("\n");
        }
      }
    } catch {
      // ignore malformed JSON-LD
    }
  }
  return null;
}

export async function fetchAdText(raw: string): Promise<string> {
  let url = await assertPublicUrl(raw);
  let res: Response | null = null;
  for (let hop = 0; hop < 4; hop++) {
    res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        "user-agent": "JobRoleEvaluator/1.0 (+https://github.com/kirmskhq/job-role-evaluator)",
        accept: "text/html,text/plain;q=0.9",
      },
    }).catch(() => {
      throw new FetchAdError("We couldn't load that page in time.");
    });
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      url = await assertPublicUrl(new URL(location, url).toString());
      continue;
    }
    break;
  }
  if (!res || !res.ok) {
    throw new FetchAdError("That site didn't let us read the page. Paste the job ad text instead.");
  }
  const type = res.headers.get("content-type") ?? "";
  if (!/text\/html|text\/plain|xhtml/.test(type)) {
    throw new FetchAdError("That link isn't a web page we can read. Paste the job ad text instead.");
  }
  const buf = await res.arrayBuffer();
  const html = new TextDecoder().decode(buf.byteLength > MAX_BYTES ? buf.slice(0, MAX_BYTES) : buf);
  const text = extractJobPosting(html) ?? htmlToText(html);
  if (text.length < 200) {
    throw new FetchAdError("We couldn't find the job ad on that page (it may need a login). Paste the job ad text instead.");
  }
  return text;
}
