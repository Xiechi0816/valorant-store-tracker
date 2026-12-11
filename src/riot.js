import { decodeJwt, randomHex } from "./crypto.js";
import { kvGetJson, kvSetJson } from "./db.js";

export const VP = "85ad13f7-3d1b-5128-9eb2-7cd8ee0b5741";
export const SKIN_TYPE = "e7c63390-eda7-46e0-bb7a-a6abdacd2433";
const PLATFORM = "ew0KCSJwbGF0Zm9ybVR5cGUiOiAiUEMiLA0KCSJwbGF0Zm9ybU9TIjogIldpbmRvd3MiLA0KCSJwbGF0Zm9ybU9TVmVyc2lvbiI6ICIxMC4wLjE5MDQyLjEuMjU2LjY0Yml0IiwNCgkicGxhdGZvcm1DaGlwc2V0IjogIlVua25vd24iDQp9";
const UA = "RiotGamesApi/24.11.0.4602 rso-auth (Windows;10;;Professional, x64) riot_client/0";
const REGION_SHARD = { na: "na", latam: "na", br: "na", eu: "eu", ap: "ap", kr: "kr", pbe: "pbe" };
const COOKIE_NAMES = ["ssid", "clid", "csid", "tdid", "sub", "asid"];

export class RiotError extends Error {
  constructor(code, message, status) {
    super(message);
    this.code = code;
    this.status = status || 0;
  }
}

export function authorizeUrl(nonce) {
  const p = new URLSearchParams({
    redirect_uri: "https://playvalorant.com/opt_in",
    client_id: "play-valorant-web-prod",
    response_type: "token id_token",
    nonce: nonce || "1",
    scope: "account openid"
  });
  return "https://auth.riotgames.com/authorize?" + p.toString().replace(/\+/g, "%20");
}

export function parseRedirect(input) {
  const text = String(input || "").trim();
  const start = text.search(/(access_token|id_token|scope|token_type|expires_in|iss|session_state)=/);
  if (start < 0) throw new RiotError("bad_url", "這不是登入後的網址，裡面找不到 access_token。");
  const params = new URLSearchParams(text.slice(start).split("#").join("&"));
  const accessToken = params.get("access_token");
  const idToken = params.get("id_token");
  if (!accessToken || !idToken) throw new RiotError("bad_url", "網址不完整，缺少 access_token 或 id_token，請整串複製。");
  const payload = decodeJwt(accessToken);
  if (!payload || !payload.sub) throw new RiotError("bad_url", "access_token 格式不對，請重新登入再複製一次。");
  const expiresIn = Number(params.get("expires_in")) || 3600;
  const exp = payload.exp ? payload.exp * 1000 : Date.now() + expiresIn * 1000;
  return { accessToken, idToken, puuid: payload.sub, exp };
}

export function parseCookieInput(input) {
  const text = String(input || "").trim().replace(/^cookie:\s*/i, "");
  if (!text) throw new RiotError("bad_cookie", "沒有貼上任何內容。");
  const out = {};
  if (!text.includes("=")) {
    out.ssid = text.replace(/\s+/g, "");
  } else {
    for (const part of text.split(/[;\n\t]+/)) {
      const i = part.indexOf("=");
      if (i < 0) continue;
      const name = part.slice(0, i).trim();
      const value = part.slice(i + 1).trim();
      if (COOKIE_NAMES.includes(name) && value) out[name] = value;
    }
  }
  if (!out.ssid || out.ssid.length < 20) throw new RiotError("bad_cookie", "找不到 ssid，請確認複製的是 auth.riotgames.com 底下名為 ssid 的值。");
  return out;
}

export function cookieHeader(cookies) {
  return Object.entries(cookies || {}).filter(([k, v]) => v && COOKIE_NAMES.includes(k)).map(([k, v]) => k + "=" + v).join("; ");
}

function setCookies(res) {
  const out = {};
  const list = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
  for (const line of list) {
    const first = line.split(";")[0];
    const i = first.indexOf("=");
    if (i < 0) continue;
    const name = first.slice(0, i).trim();
    const value = first.slice(i + 1).trim();
    if (COOKIE_NAMES.includes(name) && value) out[name] = value;
  }
  return out;
}

async function readJson(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function cookieReauth(cookies) {
  let res;
  try {
    res = await fetch(authorizeUrl(randomHex(16)), {
      method: "GET",
      headers: { Cookie: cookieHeader(cookies), "User-Agent": UA, Accept: "text/html,application/json" },
      redirect: "manual"
    });
  } catch (e) {
    throw new RiotError("network", "連不到 Riot 登入伺服器：" + e.message);
  }
  const location = res.headers.get("location") || "";
  if (location.includes("access_token=")) {
    const tokens = parseRedirect(location);
    return { tokens, cookies: { ...cookies, ...setCookies(res) } };
  }
  if (res.status === 403 || res.status === 429) {
    throw new RiotError("blocked", "Riot 登入伺服器拒絕了雲端主機的請求（" + res.status + "）。", res.status);
  }
  throw new RiotError("cookie_expired", "自動登入的 cookie 已失效，需要重新連結一次。", res.status);
}

export async function getEntitlements(accessToken) {
  const res = await fetch("https://entitlements.auth.riotgames.com/api/token/v1", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken },
    body: "{}"
  });
  const json = await readJson(res);
  if (!res.ok || !json || !json.entitlements_token) {
    throw new RiotError(res.status === 401 ? "token_expired" : "entitlements", "取得 entitlements token 失敗（" + res.status + "）。", res.status);
  }
  return json.entitlements_token;
}

export async function getUserInfo(accessToken) {
  const res = await fetch("https://auth.riotgames.com/userinfo", { headers: { Authorization: "Bearer " + accessToken } });
  const json = await readJson(res);
  if (!res.ok || !json || !json.sub) {
    throw new RiotError(res.status === 401 ? "token_expired" : "userinfo", "讀取 Riot 帳號資料失敗（" + res.status + "）。", res.status);
  }
  return {
    puuid: json.sub,
    gameName: json.acct ? json.acct.game_name || "" : "",
    tagLine: json.acct ? json.acct.tag_line || "" : ""
  };
}

export function regionFromGeo(json) {
  const candidates = [];
  if (json && json.affinities) candidates.push(json.affinities.live);
  const payload = json && json.token ? decodeJwt(json.token) : null;
  if (payload) {
    candidates.push(payload.affinity);
    if (payload.affinities) candidates.push(payload.affinities.live);
    candidates.push(payload.region);
  }
  for (const c of candidates) {
    if (typeof c === "string" && REGION_SHARD[c.toLowerCase()]) return c.toLowerCase();
  }
  return null;
}

export async function getRegion(accessToken, idToken) {
  const res = await fetch("https://riot-geo.pas.si.riotgames.com/pas/v1/product/valorant", {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken },
    body: JSON.stringify({ id_token: idToken })
  });
  const json = await readJson(res);
  const region = regionFromGeo(json);
  if (!res.ok || !region) throw new RiotError("region", "查詢帳號地區失敗（" + res.status + "）。", res.status);
  return { region, shard: REGION_SHARD[region] };
}

export async function clientVersion(env) {
  const cached = await kvGetJson(env, "client_version");
  if (cached && cached.v && Date.now() - cached.at < 6 * 3600 * 1000) return cached.v;
  try {
    const res = await fetch("https://valorant-api.com/v1/version");
    const json = await readJson(res);
    const v = json && json.data && json.data.riotClientVersion;
    if (v) {
      await kvSetJson(env, "client_version", { v, at: Date.now() });
      return v;
    }
  } catch {
  }
  if (cached && cached.v) return cached.v;
  throw new RiotError("version", "取得遊戲版本號失敗，稍後再試。");
}

export function pdHeaders(auth, version) {
  return {
    Authorization: "Bearer " + auth.accessToken,
    "X-Riot-Entitlements-JWT": auth.entitlements,
    "X-Riot-ClientPlatform": PLATFORM,
    "X-Riot-ClientVersion": version,
    "Content-Type": "application/json"
  };
}

export async function fetchStorefront(auth, version) {
  const res = await fetch("https://pd." + auth.shard + ".a.pvp.net/store/v3/storefront/" + auth.puuid, {
    method: "POST",
    headers: pdHeaders(auth, version),
    body: "{}"
  });
  return { status: res.status, json: await readJson(res) };
}

function vpOf(cost) {
  if (!cost) return 0;
  if (typeof cost[VP] === "number") return cost[VP];
  const v = Object.values(cost).find((x) => typeof x === "number");
  return v || 0;
}

function pctOf(value) {
  if (typeof value !== "number" || !isFinite(value)) return 0;
  return value > 0 && value <= 1 ? Math.round(value * 100) : Math.round(value);
}

export function parseStorefront(json, now) {
  const t = now || Date.now();
  const layout = json && json.SkinsPanelLayout;
  if (!layout || !Array.isArray(layout.SingleItemOffers)) throw new RiotError("store_shape", "商店資料格式跟預期不同，Riot 可能改了 API。");
  const priced = new Map((layout.SingleItemStoreOffers || []).map((o) => [String(o.OfferID || "").toLowerCase(), o]));
  const daily = layout.SingleItemOffers.map((id, i) => {
    const key = String(id).toLowerCase();
    const offer = priced.get(key) || (layout.SingleItemStoreOffers || [])[i];
    return { id: key, cost: vpOf(offer && offer.Cost) };
  });
  const dailyEnds = t + (Number(layout.SingleItemOffersRemainingDurationInSeconds) || 0) * 1000;
  let night = null;
  let nightEnds = null;
  const bonus = json.BonusStore;
  if (bonus && Array.isArray(bonus.BonusStoreOffers) && bonus.BonusStoreOffers.length) {
    night = bonus.BonusStoreOffers.map((b) => {
      const rewards = (b.Offer && b.Offer.Rewards) || [];
      const skin = rewards.find((r) => String(r.ItemTypeID || "").toLowerCase() === SKIN_TYPE) || rewards[0];
      const id = String((skin && skin.ItemID) || (b.Offer && b.Offer.OfferID) || "").toLowerCase();
      const cost = vpOf(b.Offer && b.Offer.Cost);
      const final = vpOf(b.DiscountCosts);
      let pct = pctOf(b.DiscountPercent);
      if (!pct && cost && final) pct = Math.round((1 - final / cost) * 100);
      return { id, cost, final, pct };
    }).filter((x) => x.id);
    nightEnds = t + (Number(bonus.BonusStoreRemainingDurationInSeconds) || 0) * 1000;
  }
  return { daily, dailyEnds, night, nightEnds };
}

export function dayKey(dailyEnds) {
  return new Date(dailyEnds - 23 * 3600 * 1000).toISOString().slice(0, 10);
}

export const CURRENCY = { vp: VP, rad: "e59aa87c-4cbf-517a-5983-6e81511be9b7", kc: "85ca954a-41f2-ce94-9b45-8ca3dd39a00d" };
export const ITEM_TYPES = {
  "e7c63390-eda7-46e0-bb7a-a6abdacd2433": "skin",
  "3ad1b2b2-acdb-4524-852f-954a76ddae0a": "chroma",
  "dd3bf334-87f3-40bd-b043-682a57a8dc3a": "buddy",
  "d5f120f8-ff8c-4aac-92ea-f2b5acbe9475": "spray",
  "3f296c07-64c3-494c-923b-fe692a4fa1bd": "card",
  "de7caa6b-adf7-4588-bbd1-143831e786c6": "title",
  "03a572de-4234-31ed-d344-ababa488f981": "flex",
  "01bb38e1-da47-4e6a-9b3d-945fe4655707": "agent",
  "ea6fcd2e-8373-4137-b1c0-b458947aa86d": "currency"
};

function typeOf(id) {
  return ITEM_TYPES[String(id || "").toLowerCase()] || "other";
}

function num(v) {
  const n = Number(v);
  return isFinite(n) ? n : 0;
}

export async function fetchWallet(auth, version) {
  const res = await fetch("https://pd." + auth.shard + ".a.pvp.net/store/v1/wallet/" + auth.puuid, { headers: pdHeaders(auth, version) });
  const json = await readJson(res);
  if (res.status !== 200 || !json || typeof json.Balances !== "object" || !json.Balances) return null;
  const b = json.Balances;
  return { vp: num(b[CURRENCY.vp]), rad: num(b[CURRENCY.rad]), kc: num(b[CURRENCY.kc]) };
}

export async function fetchOwned(auth, version, typeId) {
  const res = await fetch("https://pd." + auth.shard + ".a.pvp.net/store/v1/entitlements/" + auth.puuid + "/" + typeId, { headers: pdHeaders(auth, version) });
  const json = await readJson(res);
  if (res.status !== 200 || !json || !Array.isArray(json.Entitlements)) return null;
  const ids = new Set();
  for (const e of json.Entitlements) if (e && e.ItemID) ids.add(String(e.ItemID).toLowerCase());
  return [...ids];
}

export function parseExtras(json, now) {
  const t = now || Date.now();
  const out = { bundles: [], accessory: null };
  const fb = json && json.FeaturedBundle;
  const list = fb && Array.isArray(fb.Bundles) && fb.Bundles.length ? fb.Bundles : fb && fb.Bundle ? [fb.Bundle] : [];
  for (const b of list) {
    const id = String(b.DataAssetID || b.ID || "").toLowerCase();
    if (!id) continue;
    const items = (b.Items || []).map((it) => {
      const item = it.Item || {};
      const base = num(it.BasePrice);
      const final = it.DiscountedPrice != null ? num(it.DiscountedPrice) : base;
      return { type: typeOf(item.ItemTypeID), id: String(item.ItemID || "").toLowerCase(), amount: num(item.Amount) || 1, base, final, pct: pctOf(it.DiscountPercent) };
    }).filter((x) => x.id);
    const base = num(b.TotalBaseCost && b.TotalBaseCost[VP]) || items.reduce((s, x) => s + x.base, 0);
    const final = num(b.TotalDiscountedCost && b.TotalDiscountedCost[VP]) || items.reduce((s, x) => s + x.final, 0);
    out.bundles.push({ id, ends: t + num(b.DurationRemainingInSeconds) * 1000, base, final, items });
  }
  const acc = json && json.AccessoryStore;
  if (acc && Array.isArray(acc.AccessoryStoreOffers)) {
    const offers = acc.AccessoryStoreOffers.map((o) => {
      const offer = o.Offer || {};
      const r = (offer.Rewards || [])[0] || {};
      const cost = offer.Cost || {};
      return { offer: String(offer.OfferID || "").toLowerCase(), type: typeOf(r.ItemTypeID), id: String(r.ItemID || "").toLowerCase(), qty: num(r.Quantity) || 1, kc: num(cost[CURRENCY.kc]) || num(Object.values(cost)[0]) };
    }).filter((x) => x.id);
    out.accessory = { ends: t + num(acc.AccessoryStoreRemainingDurationInSeconds) * 1000, offers };
  }
  return out;
}

const VA_KIND = { buddy: "buddies/levels", spray: "sprays", card: "playercards", title: "playertitles", flex: "flex" };

export async function resolveItems(env, items, limit) {
  const cache = (await kvGetJson(env, "va_names")) || {};
  let left = limit == null ? 20 : limit;
  let changed = false;
  const out = {};
  for (const it of items) {
    const kind = VA_KIND[it.type];
    if (!kind || !it.id) continue;
    if (cache[it.id]) {
      out[it.id] = cache[it.id];
      continue;
    }
    if (left <= 0) continue;
    left--;
    try {
      const res = await fetch("https://valorant-api.com/v1/" + kind + "/" + it.id + "?language=zh-TW");
      const json = await readJson(res);
      const d = json && json.data;
      if (!d) continue;
      const name = String(d.displayName || d.titleText || "").slice(0, 80);
      const icon = it.type === "card" ? d.wideArt || d.displayIcon : d.fullTransparentIcon || d.displayIcon || d.fullIcon;
      cache[it.id] = { name, icon: typeof icon === "string" ? icon : "" };
      out[it.id] = cache[it.id];
      changed = true;
    } catch {
    }
  }
  if (changed) {
    const keys = Object.keys(cache);
    if (keys.length > 600) for (const k of keys.slice(0, keys.length - 600)) delete cache[k];
    await kvSetJson(env, "va_names", cache);
  }
  return out;
}

export async function resolveBundle(env, id) {
  const cache = (await kvGetJson(env, "va_bundles")) || {};
  if (cache[id]) return cache[id];
  try {
    const res = await fetch("https://valorant-api.com/v1/bundles/" + id + "?language=zh-TW");
    const json = await readJson(res);
    const d = json && json.data;
    if (!d) return null;
    const pick = (v) => (typeof v === "string" ? v : "");
    cache[id] = { name: String(d.displayName || "").slice(0, 80), sub: String(d.displayNameSubText || "").slice(0, 80), desc: String(d.extraDescription || d.description || "").slice(0, 300), icon: pick(d.displayIcon), icon2: pick(d.displayIcon2), art: pick(d.verticalPromoImage) };
    const keys = Object.keys(cache);
    if (keys.length > 60) for (const k of keys.slice(0, keys.length - 60)) delete cache[k];
    await kvSetJson(env, "va_bundles", cache);
    return cache[id];
  } catch {
    return null;
  }
}
