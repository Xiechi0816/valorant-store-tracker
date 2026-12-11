const enc = new TextEncoder();
const dec = new TextDecoder();

export function toB64(bytes) {
  let s = "";
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]);
  return btoa(s);
}

export function fromB64(text) {
  const s = atob(text);
  const arr = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) arr[i] = s.charCodeAt(i);
  return arr;
}

export function toB64Url(bytes) {
  return toB64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromB64Url(text) {
  let t = text.replace(/-/g, "+").replace(/_/g, "/");
  while (t.length % 4) t += "=";
  return fromB64(t);
}

async function aesKey(secret) {
  const raw = await crypto.subtle.digest("SHA-256", enc.encode("vs-aes:" + secret));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

async function hmacKey(secret) {
  return crypto.subtle.importKey("raw", enc.encode("vs-hmac:" + secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function seal(secret, value) {
  const key = await aesKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(value))));
  const out = new Uint8Array(iv.length + ct.length);
  out.set(iv, 0);
  out.set(ct, iv.length);
  return toB64(out);
}

export async function unseal(secret, text) {
  if (!text) return null;
  try {
    const data = fromB64(text);
    const key = await aesKey(secret);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: data.slice(0, 12) }, key, data.slice(12));
    return JSON.parse(dec.decode(plain));
  } catch {
    return null;
  }
}

export async function sign(secret, data) {
  const key = await hmacKey(secret);
  return toB64Url(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

export async function verify(secret, data, signature) {
  try {
    const key = await hmacKey(secret);
    return await crypto.subtle.verify("HMAC", key, fromB64Url(signature), enc.encode(data));
  } catch {
    return false;
  }
}

export async function sameText(a, b) {
  const ha = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(String(a))));
  const hb = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(String(b))));
  let diff = 0;
  for (let i = 0; i < ha.length; i++) diff |= ha[i] ^ hb[i];
  return diff === 0;
}

export function decodeJwt(token) {
  try {
    const part = String(token).split(".")[1];
    if (!part) return null;
    return JSON.parse(dec.decode(fromB64Url(part)));
  } catch {
    return null;
  }
}

export function randomHex(bytes) {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
}
