import { toB64Url, fromB64Url, seal, unseal } from "./crypto.js";
import { kvGet, kvSet } from "./db.js";

const enc = new TextEncoder();
const HOSTS = ["web.push.apple.com", "fcm.googleapis.com", "updates.push.services.mozilla.com"];
const HOST_SUFFIXES = [".push.apple.com", ".notify.windows.com", ".push.services.mozilla.com"];

export function allowedEndpoint(endpoint) {
  let u;
  try {
    u = new URL(endpoint);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.port || u.username || u.password) return false;
  const h = u.hostname.toLowerCase();
  return HOSTS.includes(h) || HOST_SUFFIXES.some((s) => h.endsWith(s));
}

function concat(...parts) {
  const len = parts.reduce((a, p) => a + p.length, 0);
  const out = new Uint8Array(len);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

async function hkdf(salt, ikm, info, bytes) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, bytes * 8));
}

export async function vapidKeys(env) {
  const stored = await unseal(env.SESSION_SECRET, await kvGet(env, "vapid"));
  if (stored && stored.jwk && stored.pub) return stored;
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  const pub = toB64Url(await crypto.subtle.exportKey("raw", pair.publicKey));
  const keys = { jwk, pub };
  await kvSet(env, "vapid", await seal(env.SESSION_SECRET, keys));
  return keys;
}

async function vapidHeader(keys, endpoint, subject) {
  const aud = new URL(endpoint).origin;
  const head = toB64Url(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = toB64Url(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const key = await crypto.subtle.importKey("jwk", keys.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head + "." + body));
  return "vapid t=" + head + "." + body + "." + toB64Url(sig) + ", k=" + keys.pub;
}

export async function encryptPayload(p256dh, authSecret, text) {
  const uaPublic = fromB64Url(p256dh);
  const auth = fromB64Url(authSecret);
  const uaKey = await crypto.subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const local = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", local.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, local.privateKey, 256));
  const ikm = await hkdf(auth, shared, concat(enc.encode("WebPush: info\0"), uaPublic, asPublic), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const plain = concat(enc.encode(text), new Uint8Array([2]));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, plain));
  const header = new Uint8Array(21 + asPublic.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = asPublic.length;
  header.set(asPublic, 21);
  return concat(header, cipher);
}

async function subject(env) {
  const site = env.SITE_URL || (await kvGet(env, "site_url")) || "";
  return /^https:\/\//.test(site) ? site : "mailto:noreply@valorant-store.invalid";
}

export async function pushOne(env, sub, message, keys, subj) {
  const body = await encryptPayload(sub.p256dh, sub.auth, JSON.stringify(message));
  const res = await fetch(sub.endpoint, {
    method: "POST",
    headers: {
      Authorization: await vapidHeader(keys, sub.endpoint, subj),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: "86400",
      Urgency: "high"
    },
    body
  });
  return res.status;
}

export async function notify(env, message) {
  const subs = (await env.DB.prepare("SELECT endpoint, p256dh, auth FROM push_subs").all()).results || [];
  if (!subs.length) return { sent: 0, total: 0 };
  const keys = await vapidKeys(env);
  const subj = await subject(env);
  let sent = 0;
  for (const sub of subs) {
    try {
      const status = await pushOne(env, sub, message, keys, subj);
      if (status >= 200 && status < 300) sent++;
      else if (status === 404 || status === 410) await env.DB.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(sub.endpoint).run();
    } catch {
    }
  }
  return { sent, total: subs.length };
}

export async function pushStatus(env) {
  const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM push_subs").first();
  return { devices: row ? row.n : 0 };
}
