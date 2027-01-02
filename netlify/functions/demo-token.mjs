import { createHmac } from "node:crypto";
import { getStore } from "@netlify/blobs";

const DEMO_ASSISTANTS = new Set([
  "f6fb59fc-ec70-461b-9509-dc7e4539813a", // Demo - Plumbing (Peachtree)
  "5f87bffe-7570-4a1b-9ae6-8dd98560db9e", // Demo - HVAC (Summit Air)
  "da026f1e-c69f-4134-8bce-37eb1488e1ed", // Demo - Roofing (Ironridge)
  "5f205e87-a804-43f0-bcd6-8177a58d91dd", // Demo - Med Spa (Willow & Pine)
  "7a49669d-3ca5-4a77-898b-569a57e0339f", // Demo - Real Estate (Harper Group)
  "76c8099c-c58d-42fb-bb30-24246842f6e3", // Demo - Universal (per-prospect)
]);

const ALLOWED_ORIGINS = new Set([
  "https://buckheadai.co",
  "https://www.buckheadai.co",
]);

const PER_IP_PER_DAY = 3;
const SITE_PER_DAY = 60;
const TOKEN_TTL_SECONDS = 90;
const ORG_ID = "4551dcb6-506d-4755-8bf1-ab47a9cd2480";

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

function b64url(input) {
  return Buffer.from(input).toString("base64url");
}

function signPublicJwt(secret, assistantId) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({
    orgId: process.env.VAPI_ORG_ID || ORG_ID,
    exp: now + TOKEN_TTL_SECONDS,
    token: {
      tag: "public",
      name: "Website demo",
      restrictions: {
        allowedOrigins: [...ALLOWED_ORIGINS],
        allowedAssistantIds: [assistantId],
        allowTransientAssistant: false,
      },
    },
  }));
  const sig = createHmac("sha256", secret).update(header + "." + payload).digest("base64url");
  return header + "." + payload + "." + sig;
}

function easternDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function requestOrigin(req) {
  const origin = req.headers.get("origin");
  if (origin) return origin;
  const referer = req.headers.get("referer");
  if (!referer) return "";
  try { return new URL(referer).origin; } catch { return ""; }
}

function clientIp(req, context) {
  return context.ip
    || req.headers.get("x-nf-client-connection-ip")
    || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim()
    || "unknown";
}

async function readCount(store, key) {
  const value = await store.get(key, { type: "json" });
  return value && Number.isFinite(value.count) ? value.count : 0;
}

export default async (req, context) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204 });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });

  const origin = requestOrigin(req);
  if (!ALLOWED_ORIGINS.has(origin)) return json(403, { error: "origin_not_allowed", fallback: "/demo" });

  const secret = process.env.VAPI_PRIVATE_API_KEY;
  if (!secret) return json(503, { error: "demo_unavailable", fallback: "/demo" });

  let body;
  try { body = await req.json(); } catch { return json(400, { error: "invalid_json", fallback: "/demo" }); }
  const assistantId = typeof body?.assistantId === "string" ? body.assistantId : "";
  if (!DEMO_ASSISTANTS.has(assistantId)) return json(403, { error: "assistant_not_allowed", fallback: "/demo" });

  const store = getStore("buckhead-demo");
  const kill = await store.get("kill", { type: "json" });
  if (kill && kill.disabled === true) return json(503, { error: "demo_disabled", fallback: "/demo" });

  const day = easternDay();
  const ip = clientIp(req, context);
  const ipKey = "ip:" + day + ":" + ip;
  const siteKey = "site:" + day;
  const [ipCount, siteCount] = await Promise.all([readCount(store, ipKey), readCount(store, siteKey)]);
  if (ipCount >= PER_IP_PER_DAY) return json(429, { error: "ip_limit", fallback: "/demo" });
  if (siteCount >= SITE_PER_DAY) return json(429, { error: "site_limit", fallback: "/demo" });

  await Promise.all([
    store.setJSON(ipKey, { count: ipCount + 1 }),
    store.setJSON(siteKey, { count: siteCount + 1 }),
  ]);

  return json(200, {
    token: signPublicJwt(secret, assistantId),
    expiresIn: TOKEN_TTL_SECONDS,
    maxSeconds: 120,
  });
};

export const config = { path: "/.netlify/functions/demo-token" };
