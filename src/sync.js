import { loadAuth, saveAuth, markNotified, kvGetJson, kvSetJson } from "./db.js";
import { RiotError, cookieReauth, getEntitlements, getUserInfo, getRegion, clientVersion, fetchStorefront, parseStorefront, dayKey, parseRedirect, parseExtras, fetchWallet, fetchOwned, resolveItems, resolveBundle, SKIN_TYPE } from "./riot.js";
import { notify } from "./push.js";

const MARGIN = 3 * 60 * 1000;

async function completeTokens(tokens, prev) {
  const entitlements = await getEntitlements(tokens.accessToken);
  const info = await getUserInfo(tokens.accessToken);
  if (prev && prev.puuid && prev.puuid !== info.puuid) {
    throw new RiotError("other_account", "這次登入的是另一個 Riot 帳號（" + info.gameName + "#" + info.tagLine + "）。請先在設定裡解除連結再換帳號。");
  }
  let region = prev && prev.region;
  let shard = prev && prev.shard;
  if (!shard || !prev || prev.puuid !== info.puuid) {
    const geo = await getRegion(tokens.accessToken, tokens.idToken);
    region = geo.region;
    shard = geo.shard;
  }
  return {
    accessToken: tokens.accessToken,
    idToken: tokens.idToken,
    exp: tokens.exp,
    entitlements,
    puuid: info.puuid,
    gameName: info.gameName,
    tagLine: info.tagLine,
    region,
    shard
  };
}

export async function linkFromUrl(env, url, cookies) {
  const tokens = parseRedirect(url);
  const prev = await loadAuth(env);
  const keepPrev = prev && prev.puuid === tokens.puuid ? prev : null;
  const base = await completeTokens(tokens, keepPrev || (prev ? { puuid: prev.puuid } : null));
  const auth = {
    ...base,
    cookies: cookies || (keepPrev ? keepPrev.cookies : null) || null,
    cookiesLatest: keepPrev ? keepPrev.cookiesLatest || null : null,
    cookieOk: keepPrev ? keepPrev.cookieOk : null,
    cookieError: keepPrev ? keepPrev.cookieError || "" : "",
    linkedAt: keepPrev ? keepPrev.linkedAt : Date.now()
  };
  await saveAuth(env, auth);
  return auth;
}

export async function reauthWithCookies(env, auth) {
  const sets = [auth.cookies];
  if (auth.cookiesLatest && auth.cookiesLatest.ssid !== auth.cookies.ssid) sets.push(auth.cookiesLatest);
  let lastError = null;
  for (let i = 0; i < sets.length; i++) {
    try {
      const r = await cookieReauth(sets[i]);
      const next = await completeTokens(r.tokens, auth);
      const updated = {
        ...auth,
        ...next,
        cookies: i === 0 ? auth.cookies : sets[i],
        cookiesLatest: r.cookies,
        cookieOk: Date.now(),
        cookieError: ""
      };
      await saveAuth(env, updated);
      return updated;
    } catch (e) {
      lastError = e;
      if (e.code === "blocked" || e.code === "network") break;
    }
  }
  await saveAuth(env, { ...auth, cookieError: lastError ? lastError.message : "unknown" });
  throw lastError || new RiotError("cookie_expired", "自動登入失敗。");
}

export async function ensureAuth(env, force) {
  const auth = await loadAuth(env);
  if (!auth) throw new RiotError("not_linked", "還沒連結 Riot 帳號。");
  if (!force && auth.exp - Date.now() > MARGIN && auth.entitlements) return auth;
  if (auth.cookies && auth.cookies.ssid) return reauthWithCookies(env, auth);
  throw new RiotError("token_expired", "Riot 登入已過期（大約一小時），需要重新連結。");
}

export async function syncStore(env) {
  let auth = await ensureAuth(env, false);
  const version = await clientVersion(env);
  let r = await fetchStorefront(auth, version);
  if ((r.status === 400 || r.status === 401 || r.status === 403) && auth.cookies && auth.cookies.ssid) {
    auth = await ensureAuth(env, true);
    r = await fetchStorefront(auth, version);
  }
  if (r.status !== 200) {
    const code = r.json && (r.json.errorCode || r.json.error) ? " " + (r.json.errorCode || r.json.error) : "";
    if (r.status === 400 || r.status === 401) throw new RiotError("token_expired", "Riot 拒絕了目前的登入（" + r.status + code + "），需要重新連結。", r.status);
    throw new RiotError("store_failed", "讀取商店失敗（" + r.status + code + "）。", r.status);
  }
  const now = Date.now();
  const parsed = parseStorefront(r.json, now);
  const day = dayKey(parsed.dailyEnds);
  await env.DB.prepare("INSERT INTO stores (day, synced_at, daily, daily_ends, night, night_ends) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(day) DO UPDATE SET synced_at = excluded.synced_at, daily = excluded.daily, daily_ends = excluded.daily_ends, night = excluded.night, night_ends = excluded.night_ends")
    .bind(day, now, JSON.stringify(parsed.daily), parsed.dailyEnds, parsed.night ? JSON.stringify(parsed.night) : null, parsed.nightEnds)
    .run();
  const hits = await notifyWishlist(env, day, parsed);
  let extras = null;
  try {
    extras = await syncExtras(env, auth, version, r.json, now);
  } catch {
  }
  return { day, syncedAt: now, ...parsed, hits, extras: extras ? publicExtras(extras) : null };
}

export function publicExtras(x) {
  if (!x) return null;
  return { syncedAt: x.syncedAt, wallet: x.wallet || null, bundles: x.bundles || [], accessory: x.accessory || null, ownedCount: Array.isArray(x.owned) ? x.owned.length : null, ownedAt: x.ownedAt || null };
}

export async function syncExtras(env, auth, version, json, now) {
  const prev = (await kvGetJson(env, "extras")) || {};
  const parsed = parseExtras(json, now);
  let wallet = null;
  let owned = null;
  try {
    wallet = await fetchWallet(auth, version);
  } catch {
  }
  try {
    owned = await fetchOwned(auth, version, SKIN_TYPE);
  } catch {
  }
  const want = [];
  for (const b of parsed.bundles) for (const it of b.items) want.push(it);
  if (parsed.accessory) for (const o of parsed.accessory.offers) want.push(o);
  let names = {};
  try {
    names = await resolveItems(env, want, 20);
  } catch {
  }
  for (const b of parsed.bundles) {
    b.meta = await resolveBundle(env, b.id);
    for (const it of b.items) if (names[it.id]) it.meta = names[it.id];
  }
  if (parsed.accessory) for (const o of parsed.accessory.offers) if (names[o.id]) o.meta = names[o.id];
  const extras = {
    syncedAt: now,
    wallet: wallet || prev.wallet || null,
    walletAt: wallet ? now : prev.walletAt || null,
    bundles: parsed.bundles.length ? parsed.bundles : (prev.bundles || []).filter((b) => b.ends > now),
    accessory: parsed.accessory || (prev.accessory && prev.accessory.ends > now ? prev.accessory : null),
    owned: owned || prev.owned || null,
    ownedAt: owned ? now : prev.ownedAt || null
  };
  await kvSetJson(env, "extras", extras);
  return extras;
}

export async function notifyWishlist(env, day, parsed) {
  const rows = (await env.DB.prepare("SELECT id, name_zh, name_en, weapon_zh FROM wishlist").all()).results || [];
  if (!rows.length) return [];
  const wish = new Map(rows.map((w) => [w.id, w]));
  const hits = [];
  for (const o of parsed.daily) if (wish.has(o.id)) hits.push({ kind: "daily", offer: o, wish: wish.get(o.id) });
  if (parsed.night) {
    const nightKey = "night-" + new Date(parsed.nightEnds).toISOString().slice(0, 10);
    for (const o of parsed.night) if (wish.has(o.id)) hits.push({ kind: "night", key: nightKey, offer: o, wish: wish.get(o.id) });
  }
  const fresh = [];
  for (const h of hits) {
    const isNew = await markNotified(env, h.kind === "daily" ? day : h.key, h.offer.id, h.kind);
    if (isNew) fresh.push(h);
  }
  if (fresh.length) {
    const lines = fresh.map((h) => {
      const name = h.wish.name_zh || h.wish.name_en || "願望清單造型";
      if (h.kind === "daily") return "🛒 " + name + "　" + h.offer.cost + " VP";
      return "🌙 夜市 " + name + "　" + h.offer.final + " VP（-" + h.offer.pct + "%）";
    });
    const onlyNight = fresh.every((h) => h.kind === "night");
    await notify(env, { title: "✨ 願望清單的造型出現了", body: lines.join("\n"), url: onlyNight ? "/#night" : "/#store", tag: "wish-" + day });
  }
  return hits.map((h) => ({ kind: h.kind, id: h.offer.id }));
}
