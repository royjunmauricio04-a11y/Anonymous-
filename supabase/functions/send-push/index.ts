// Supabase Edge Function: send-push (Web Push notifications, v20)
// Secrets to set in Supabase > Edge Functions > Secrets (never in GitHub):
//   VAPID_PUBLIC_KEY   required - base64url 65-byte public key from npx web-push generate-vapid-keys
//   VAPID_PRIVATE_KEY  required - base64url 32-byte private key from the same command
//   VAPID_SUBJECT      optional - mailto:you@example.com (default: mailto:anonymous-app)
//   ALLOWED_ORIGIN     optional - example https://your-site.onrender.com (default: any)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided to the function automatically.
//
// The client (push.js) posts: { p_to_key, body, song, artist }.
// The sender must be logged in: their JWT is verified against the auth server.
// The payload never contains the sender identity. Recipients who blocked the
// sender get nothing, and dead subscriptions (404/410) are removed.

const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SB_SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const PUB = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
const PRIV = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
const SUBJECT = Deno.env.get("VAPID_SUBJECT") ?? "mailto:anonymous-app";

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

// Best-effort rate limit: 30 pushes per 10 minutes per sender
const hits = new Map<string, number[]>();
function limited(key: string) {
  const now = Date.now();
  const a = (hits.get(key) ?? []).filter((t) => now - t < 600000);
  a.push(now);
  hits.set(key, a);
  return a.length > 30;
}

const te = new TextEncoder();

function b64urlDecode(s: string): Uint8Array {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const raw = atob(s);
  const u = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i);
  return u;
}
function b64urlEncode(u: Uint8Array): string {
  let s = "";
  for (const b of u) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function concat(...parts: Uint8Array[]): Uint8Array {
  const len = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(len);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt, info },
    key,
    bytes * 8,
  );
  return new Uint8Array(bits);
}

// VAPID JWT (ES256) per RFC 8292
async function vapidJwt(endpoint: string, pubU8: Uint8Array, privU8: Uint8Array): Promise<string> {
  const origin = new URL(endpoint).origin;
  const header = b64urlEncode(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64urlEncode(te.encode(JSON.stringify({
    aud: origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: SUBJECT,
  })));
  const signed = header + "." + claims;
  const jwk = {
    kty: "EC",
    crv: "P-256",
    x: b64urlEncode(pubU8.slice(1, 33)),
    y: b64urlEncode(pubU8.slice(33, 65)),
    d: b64urlEncode(privU8),
  };
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, te.encode(signed)));
  return signed + "." + b64urlEncode(sig);
}

// RFC 8291 aes128gcm payload encryption (no external dependency)
async function encryptPayload(payload: string, uaPub: Uint8Array, authSecret: Uint8Array): Promise<Uint8Array> {
  const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, eph.privateKey, 256));
  const ephPub = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
  const ikm = await hkdf(authSecret, shared, concat(te.encode("WebPush: info"), new Uint8Array([0]), uaPub, ephPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\u0000"), 16);
  const nonce = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\u0000"), 12);
  const body = te.encode(payload);
  const rs = 4096;
  if (body.length + 1 > rs - 17) throw new Error("payload_too_long");
  const record = new Uint8Array(body.length + 1); // message + last-record delimiter
  record.set(body, 0);
  record[body.length] = 0x02;
  const cekKey = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, cekKey, record));
  const head = new Uint8Array(3 + 4 + 1 + 65); // salt(16) | rs(4) | idlen(1) | key(65)
  head.set(salt, 0);
  new DataView(head.buffer).setUint32(16, rs);
  head[20] = 65;
  head.set(ephPub, 21);
  return concat(head, ct);
}

function rest(path: string) {
  return fetch(SB_URL + path, { headers: { apikey: SB_SERVICE, Authorization: "Bearer " + SB_SERVICE } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!SB_URL || !SB_SERVICE) return json({ error: "not_configured" }, 500);
  if (!PUB || !PRIV) return json({ error: "vapid_not_configured" }, 500);
  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return json({ error: "login_required" }, 401);
    const me = await fetch(SB_URL + "/auth/v1/user", { headers: { apikey: SB_SERVICE, Authorization: authHeader } });
    if (!me.ok) return json({ error: "login_required" }, 401);
    const sender = await me.json();
    const senderId = sender?.id;
    if (!senderId) return json({ error: "login_required" }, 401);
    if (limited(senderId)) return json({ error: "rate_limited" }, 429);

    const input = await req.json().catch(() => ({}));
    const toKey = String(input?.p_to_key ?? "").toLowerCase().trim();
    const body = String(input?.body ?? "").slice(0, 300);
    const song = String(input?.song ?? "").slice(0, 120);
    const artist = String(input?.artist ?? "").slice(0, 120);
    if (!toKey || toKey.length > 60) return json({ error: "invalid_recipient" }, 400);
    if (!body && !song) return json({ error: "invalid_payload" }, 400);

    const uRes = await rest("/rest/v1/users?username_key=eq." + encodeURIComponent(toKey) + "&select=auth_id,username&limit=1");
    if (!uRes.ok) return json({ error: "lookup_failed" }, 500);
    const users = await uRes.json();
    if (!Array.isArray(users) || !users.length || !users[0].auth_id) return json({ error: "recipient_not_found" }, 404);
    const recipientId = users[0].auth_id;

    const bRes = await rest("/rest/v1/blocks?recipient_auth_id=eq." + recipientId + "&blocked_auth_id=eq." + senderId + "&select=recipient_auth_id");
    if (bRes.ok) {
      const blocks = await bRes.json();
      if (Array.isArray(blocks) && blocks.length) return json({ skipped: "blocked" });
    }

    const sRes = await rest("/rest/v1/push_subscriptions?user_id=eq." + recipientId + "&select=endpoint,p256dh,auth&limit=10");
    if (!sRes.ok) return json({ error: "subscriptions_unavailable" }, 500);
    const subs = await sRes.json();
    if (!Array.isArray(subs) || !subs.length) return json({ delivered: 0 });

    const firstLine = body.length > 140 ? body.slice(0, 139) + "..." : body;
    const text = song
      ? (artist ? "\u{1F3B5} " + song + " - " + artist + "\n" + firstLine : "\u{1F3B5} " + song + "\n" + firstLine)
      : firstLine;
    const payload = JSON.stringify({ title: "Anonymous", body: text, tag: "anon-inbox", url: "/index.html#inbox" });

    const pubU8 = b64urlDecode(PUB);
    const privU8 = b64urlDecode(PRIV);
    if (pubU8.length !== 65 || privU8.length !== 32) return json({ error: "invalid_vapid_keys" }, 500);
    const jwt = await vapidJwt(subs[0].endpoint, pubU8, privU8);
    const auth = "vapid t=" + jwt + ", k=" + b64urlEncode(pubU8);

    let delivered = 0;
    const dead: string[] = [];
    for (const sub of subs) {
      try {
        const enc = await encryptPayload(payload, b64urlDecode(sub.p256dh), b64urlDecode(sub.auth));
        const res = await fetch(sub.endpoint, {
          method: "POST",
          headers: {
            TTL: "86400",
            Urgency: "high",
            "Content-Encoding": "aes128gcm",
            "Content-Type": "application/octet-stream",
            Authorization: auth,
          },
          body: enc,
        });
        if (res.ok) delivered++;
        else if (res.status === 404 || res.status === 410) dead.push(sub.endpoint);
      } catch (_e) { /* one bad endpoint never breaks the rest */ }
    }
    for (const ep of dead) {
      await fetch(SB_URL + "/rest/v1/push_subscriptions?endpoint=eq." + encodeURIComponent(ep), {
        method: "DELETE",
        headers: { apikey: SB_SERVICE, Authorization: "Bearer " + SB_SERVICE },
      });
    }
    return json({ delivered });
  } catch (_e) {
    return json({ error: "push_failed" }, 500);
  }
});
