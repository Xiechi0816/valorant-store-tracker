import { sign, verify, sameText } from "./crypto.js";
import { kvSet, kvDel, kvGetJson, loadAuth, saveAuth, clearAuth, markNotified } from "./db.js";
import { RiotError, authorizeUrl, parseCookieInput } from "./riot.js";
import { linkFromUrl, reauthWithCookies, syncStore, publicExtras } from "./sync.js";
import { notify, pushStatus, vapidKeys, allowedEndpoint } from "./push.js";

const SESSION_DAYS = 60;
const REGIONS = new Set(["ap", "na", "eu", "kr", "br", "latam"]);
const VA_PATHS = new Set(["/v1/version", "/v1/weapons", "/v1/contenttiers", "/v1/competitivetiers", "/v1/agents", "/v1/maps", "/v1/currencies", "/v1/bundles"]);
const VA_ITEM = /^\/v1\/weapons\/skins\/[0-9a-f-]{36}$/;

function json(data, status, extra) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...(extra || {}) }
  });
}

function fail(status, code, message) {
  return json({ ok: false, code, error: message }, status);
}

function cookieValue(request, name) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

async function makeSession(env) {
  const exp = String(Date.now() + SESSION_DAYS * 86400 * 1000);
  return exp + "." + (await sign(env.SESSION_SECRET, "session:" + exp));
}

async function validSession(request, env) {
  const v = cookieValue(request, "vs_session");
  if (!v) return false;
  const [exp, sig] = v.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return (await verify(env.SESSION_SECRET, "session:" + exp, sig)) ? Number(exp) : false;
}

function sessionCookie(value, maxAge) {
  return "vs_session=" + value + "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" + maxAge;
}

async function body(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

function riotFail(e) {
  if (e instanceof RiotError) {
    const status = e.code === "not_linked" || e.code === "token_expired" || e.code === "cookie_expired" ? 409 : 502;
    return fail(status, e.code, e.message);
  }
  return fail(500, "error", "發生錯誤：" + (e && e.message ? e.message : String(e)));
}

async function handleLogin(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") || "local";
  const since = Date.now() - 15 * 60 * 1000;
  await env.DB.prepare("DELETE FROM login_attempts WHERE at < ?").bind(since).run();
  const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ?").bind(ip).first();
  if (count && count.n >= 8) return fail(429, "too_many", "嘗試太多次，15 分鐘後再試。");
  const data = await body(request);
  if (!env.APP_PASSWORD || !(await sameText(data.password || "", env.APP_PASSWORD))) {
    await env.DB.prepare("INSERT INTO login_attempts (ip, at) VALUES (?, ?)").bind(ip, Date.now()).run();
    return fail(401, "bad_password", "密碼不對。");
  }
  await kvSet(env, "site_url", new URL(request.url).origin);
  return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(await makeSession(env), SESSION_DAYS * 86400) });
}

function authView(auth) {
  if (!auth) return { linked: false };
  return {
    linked: true,
    gameName: auth.gameName,
    tagLine: auth.tagLine,
    region: auth.region,
    shard: auth.shard,
    tokenValid: auth.exp - Date.now() > 60 * 1000,
    tokenExp: auth.exp,
    autoSync: !!(auth.cookies && auth.cookies.ssid),
    cookieOk: auth.cookieOk || null,
    cookieError: auth.cookieError || ""
  };
}

function storeRow(row) {
  if (!row) return null;
  return {
    day: row.day,
    syncedAt: row.synced_at,
    daily: JSON.parse(row.daily),
    dailyEnds: row.daily_ends,
    night: row.night ? JSON.parse(row.night) : null,
    nightEnds: row.night_ends
  };
}

async function latestStore(env) {
  return storeRow(await env.DB.prepare("SELECT * FROM stores ORDER BY day DESC LIMIT 1").first());
}

async function latestNight(env) {
  return storeRow(await env.DB.prepare("SELECT * FROM stores WHERE night IS NOT NULL ORDER BY day DESC LIMIT 1").first());
}

async function proxyCached(request, upstream, init, ttl) {
  const cache = caches.default;
  const key = new Request(new URL(request.url).origin + "/__cache?u=" + encodeURIComponent(upstream));
  const hit = await cache.match(key);
  if (hit) return hit;
  const res = await fetch(upstream, init);
  const out = new Response(res.body, {
    status: res.status,
    headers: { "Content-Type": res.headers.get("Content-Type") || "application/json", "Cache-Control": "private, max-age=" + ttl }
  });
  if (res.status === 200) await cache.put(key, out.clone());
  return out;
}

async function handleHenrik(request, env, url) {
  if (!env.HENRIK_KEY) return fail(503, "no_henrik_key", "還沒設定 HenrikDev 的 API key（HENRIK_KEY），所以查不了其他玩家。");
  const kind = url.searchParams.get("kind");
  const name = (url.searchParams.get("name") || "").trim();
  const tag = (url.searchParams.get("tag") || "").trim().replace(/^#/, "");
  const region = (url.searchParams.get("region") || "ap").toLowerCase();
  const mode = (url.searchParams.get("mode") || "").toLowerCase();
  if (!name || !tag || name.length > 32 || tag.length > 8) return fail(400, "bad_id", "請輸入完整的 名稱#標籤。");
  if (!REGIONS.has(region)) return fail(400, "bad_region", "地區不正確。");
  const n = encodeURIComponent(name);
  const t = encodeURIComponent(tag);
  let path;
  if (kind === "account") path = "/valorant/v2/account/" + n + "/" + t;
  else if (kind === "mmr") path = "/valorant/v3/mmr/" + region + "/pc/" + n + "/" + t;
  else if (kind === "mmrhistory") path = "/valorant/v1/mmr-history/" + region + "/" + n + "/" + t;
  else if (kind === "matches") {
    const start = Math.max(0, Math.min(200, Number(url.searchParams.get("start")) || 0));
    path = "/valorant/v4/matches/" + region + "/pc/" + n + "/" + t + "?size=10&start=" + start + (/^[a-z]{3,20}$/.test(mode) ? "&mode=" + mode : "");
  } else return fail(400, "bad_kind", "查詢種類不正確。");
  return proxyCached(request, "https://api.henrikdev.xyz" + path, { headers: { Authorization: env.HENRIK_KEY, Accept: "application/json" } }, kind === "account" ? 600 : kind === "mmrhistory" ? 300 : 90);
}

async function handleVa(request, url) {
  const p = url.searchParams.get("p") || "";
  const lang = url.searchParams.get("language") || "";
  if (!VA_PATHS.has(p) && !VA_ITEM.test(p)) return fail(400, "bad_path", "不支援的資料。");
  const q = new URLSearchParams();
  if (/^[a-z]{2}-[A-Z]{2}$/.test(lang)) q.set("language", lang);
  if (p === "/v1/agents") q.set("isPlayableCharacter", "true");
  const upstream = "https://valorant-api.com" + p + (q.toString() ? "?" + q.toString() : "");
  return proxyCached(request, upstream, {}, p === "/v1/version" ? 3600 : 43200);
}

async function api(request, env, url) {
  const path = url.pathname;
  const method = request.method;
  if (path === "/api/login" && method === "POST") return handleLogin(request, env);
  const sessionExp = await validSession(request, env);
  if (!sessionExp) return fail(401, "unauthorized", "請先登入。");
  if (method !== "GET" && request.headers.get("X-VS") !== "1") return fail(403, "csrf", "請求來源不正確。");

  if (path === "/api/logout" && method === "POST") return json({ ok: true }, 200, { "Set-Cookie": sessionCookie("x", 0) });

  if (path === "/api/me" && method === "GET") {
    const auth = await loadAuth(env);
    const last = await env.DB.prepare("SELECT day, synced_at FROM stores ORDER BY day DESC LIMIT 1").first();
    const renew = sessionExp - Date.now() < (SESSION_DAYS - 7) * 86400 * 1000 ? { "Set-Cookie": sessionCookie(await makeSession(env), SESSION_DAYS * 86400) } : {};
    return json({
      ok: true,
      riot: authView(auth),
      push: await pushStatus(env),
      henrik: !!env.HENRIK_KEY,
      lastSync: last ? last.synced_at : null,
      authorizeUrl: authorizeUrl("1")
    }, 200, renew);
  }

  if (path === "/api/riot/link" && method === "POST") {
    const data = await body(request);
    try {
      const cookies = data.cookie ? parseCookieInput(data.cookie) : null;
      const auth = await linkFromUrl(env, data.url, cookies);
      let store = null;
      let syncError = "";
      try {
        store = await syncStore(env);
      } catch (e) {
        syncError = e.message;
      }
      return json({ ok: true, riot: authView(await loadAuth(env)), store, syncError, name: auth.gameName });
    } catch (e) {
      return riotFail(e);
    }
  }

  if (path === "/api/riot/cookie" && method === "POST") {
    const data = await body(request);
    const auth = await loadAuth(env);
    if (!auth) return fail(409, "not_linked", "請先用登入網址連結一次 Riot 帳號。");
    try {
      const cookies = parseCookieInput(data.cookie);
      const updated = await reauthWithCookies(env, { ...auth, cookies, cookiesLatest: null });
      return json({ ok: true, riot: authView(updated) });
    } catch (e) {
      if (e instanceof RiotError && e.code === "blocked") {
        return fail(502, "blocked", e.message + " 你的 cookie 已存起來，但雲端自動同步可能做不到，詳細原因寫在說明裡。");
      }
      return riotFail(e);
    }
  }

  if (path === "/api/riot/cookie" && method === "DELETE") {
    const auth = await loadAuth(env);
    if (auth) await saveAuth(env, { ...auth, cookies: null, cookiesLatest: null, cookieOk: null, cookieError: "" });
    return json({ ok: true, riot: authView(await loadAuth(env)) });
  }

  if (path === "/api/riot/unlink" && method === "POST") {
    await clearAuth(env);
    await kvDel(env, "extras");
    return json({ ok: true });
  }

  if (path === "/api/sync" && method === "POST") {
    try {
      const store = await syncStore(env);
      return json({ ok: true, store });
    } catch (e) {
      return riotFail(e);
    }
  }

  if (path === "/api/store" && method === "GET") {
    return json({ ok: true, store: await latestStore(env), lastNight: await latestNight(env), extras: publicExtras(await kvGetJson(env, "extras")), now: Date.now() });
  }

  if (path === "/api/collection" && method === "GET") {
    const x = (await kvGetJson(env, "extras")) || {};
    return json({ ok: true, owned: Array.isArray(x.owned) ? x.owned : null, ownedAt: x.ownedAt || null });
  }

  if (path === "/api/history" && method === "GET") {
    const limit = Math.max(1, Math.min(365, Number(url.searchParams.get("limit")) || 60));
    const rows = (await env.DB.prepare("SELECT * FROM stores ORDER BY day DESC LIMIT ?").bind(limit).all()).results || [];
    return json({ ok: true, days: rows.map(storeRow) });
  }

  if (path === "/api/wishlist" && method === "GET") {
    const rows = (await env.DB.prepare("SELECT * FROM wishlist ORDER BY added_at DESC").all()).results || [];
    return json({ ok: true, items: rows });
  }

  if (path === "/api/wishlist" && method === "POST") {
    const d = await body(request);
    const id = String(d.id || "").toLowerCase();
    if (!/^[0-9a-f-]{36}$/.test(id)) return fail(400, "bad_id", "造型 ID 不正確。");
    const clip = (v) => String(v || "").slice(0, 200);
    await env.DB.prepare("INSERT INTO wishlist (id, skin_uuid, name_zh, name_en, weapon_zh, icon, tier, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING")
      .bind(id, clip(d.skin), clip(d.nameZh), clip(d.nameEn), clip(d.weaponZh), clip(d.icon), clip(d.tier), Date.now())
      .run();
    return json({ ok: true });
  }

  if (path.startsWith("/api/wishlist/") && method === "DELETE") {
    const id = decodeURIComponent(path.slice("/api/wishlist/".length)).toLowerCase();
    await env.DB.prepare("DELETE FROM wishlist WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }

  if (path === "/api/push/key" && method === "GET") {
    const keys = await vapidKeys(env);
    return json({ ok: true, publicKey: keys.pub });
  }

  if (path === "/api/push/subscribe" && method === "POST") {
    const d = await body(request);
    const sub = d.subscription || {};
    const keys = sub.keys || {};
    if (!allowedEndpoint(sub.endpoint)) return fail(400, "bad_endpoint", "這個推播位址不支援。");
    if (!/^[A-Za-z0-9_-]{80,100}$/.test(keys.p256dh || "") || !/^[A-Za-z0-9_-]{16,32}$/.test(keys.auth || "")) return fail(400, "bad_keys", "推播金鑰格式不對。");
    await env.DB.prepare("INSERT INTO push_subs (endpoint, p256dh, auth, label, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, label = excluded.label")
      .bind(sub.endpoint, keys.p256dh, keys.auth, String(d.label || "").slice(0, 60), Date.now())
      .run();
    return json({ ok: true, push: await pushStatus(env) });
  }

  if (path === "/api/push/unsubscribe" && method === "POST") {
    const d = await body(request);
    await env.DB.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(String(d.endpoint || "")).run();
    return json({ ok: true, push: await pushStatus(env) });
  }

  if (path === "/api/push/test" && method === "POST") {
    const r = await notify(env, { title: "✅ 通知測試成功", body: "願望清單的造型出現時，會像這樣通知你。", url: "/#wish", tag: "test" });
    if (!r.total) return fail(409, "no_devices", "還沒有裝置開啟通知。");
    if (!r.sent) return fail(502, "push_failed", "推播送不出去，請在這台裝置重新開啟通知。");
    return json({ ok: true, sent: r.sent, total: r.total });
  }

  if (path === "/api/henrik" && method === "GET") return handleHenrik(request, env, url);
  if (path === "/api/va" && method === "GET") return handleVa(request, url);

  return fail(404, "not_found", "找不到這個功能。");
}

export async function runDaily(env) {
  const now = Date.now();
  const today = new Date(now).toISOString().slice(0, 10);
  const have = await env.DB.prepare("SELECT synced_at FROM stores WHERE day = ?").bind(today).first();
  if (have) return { skipped: true };
  try {
    const r = await syncStore(env);
    return { ok: true, day: r.day };
  } catch (e) {
    const code = e && e.code ? e.code : "error";
    const auth = await loadAuth(env);
    if (auth && (await markNotified(env, today, "sync", "error"))) {
      let msg;
      if (code === "token_expired" || code === "cookie_expired") {
        msg = "Riot 登入過期了，點這裡重新連結一次就會同步。";
      } else if (code === "blocked") {
        msg = "自動同步被 Riot 登入伺服器擋下了，點這裡重新連結一次就能看到今天的商店。";
      } else {
        msg = "自動同步失敗：" + String(e.message || code).slice(0, 120);
      }
      await notify(env, { title: "🔑 今天的商店還沒同步", body: msg, url: "/#relink", tag: "sync-" + today });
    }
    return { ok: false, code };
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        return await api(request, env, url);
      } catch (e) {
        return fail(500, "error", "伺服器錯誤：" + (e && e.message ? e.message : String(e)));
      }
    }
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Not found", { status: 404 });
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runDaily(env));
  }
};
