import { seal, unseal } from "./crypto.js";

export async function kvGet(env, key) {
  const row = await env.DB.prepare("SELECT v FROM kv WHERE k = ?").bind(key).first();
  return row ? row.v : null;
}

export async function kvSet(env, key, value) {
  await env.DB.prepare("INSERT INTO kv (k, v, updated_at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at")
    .bind(key, value, Date.now())
    .run();
}

export async function kvDel(env, key) {
  await env.DB.prepare("DELETE FROM kv WHERE k = ?").bind(key).run();
}

export async function kvGetJson(env, key) {
  const v = await kvGet(env, key);
  if (!v) return null;
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
}

export async function kvSetJson(env, key, value) {
  await kvSet(env, key, JSON.stringify(value));
}

export async function loadAuth(env) {
  return unseal(env.SESSION_SECRET, await kvGet(env, "riot_auth"));
}

export async function saveAuth(env, auth) {
  await kvSet(env, "riot_auth", await seal(env.SESSION_SECRET, auth));
}

export async function clearAuth(env) {
  await kvDel(env, "riot_auth");
}

export async function markNotified(env, day, id, kind) {
  const r = await env.DB.prepare("INSERT OR IGNORE INTO notified (day, id, kind) VALUES (?, ?, ?)").bind(day, id, kind).run();
  return (r.meta && r.meta.changes) > 0;
}
