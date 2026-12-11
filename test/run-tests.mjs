import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import worker, { runDaily } from "../src/worker.js";
import { parseRedirect, parseCookieInput, regionFromGeo, parseStorefront, parseExtras, dayKey, authorizeUrl } from "../src/riot.js";
import { loadAuth } from "../src/db.js";

class Stmt {
  constructor(db, sql) {
    this.db = db;
    this.sql = sql;
    this.args = [];
  }
  bind(...args) {
    const s = new Stmt(this.db, this.sql);
    s.args = args;
    return s;
  }
  async first() {
    return this.db.prepare(this.sql).get(...this.args) || null;
  }
  async all() {
    return { results: this.db.prepare(this.sql).all(...this.args) };
  }
  async run() {
    const r = this.db.prepare(this.sql).run(...this.args);
    return { meta: { changes: Number(r.changes) } };
  }
}

function makeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
  return { prepare: (sql) => new Stmt(db, sql), raw: db };
}

const store = new Map();
globalThis.caches = {
  default: {
    async match(req) {
      const r = store.get(req.url);
      return r ? r.clone() : undefined;
    },
    async put(req, res) {
      store.set(req.url, res.clone());
    }
  }
};

function b64url(obj) {
  return Buffer.from(JSON.stringify(obj)).toString("base64url");
}

function jwt(payload) {
  return b64url({ alg: "RS256" }) + "." + b64url(payload) + ".sig";
}

const PUUID = "11111111-2222-3333-4444-555555555555";
const SKIN_A = "aaaaaaaa-0000-0000-0000-000000000001";
const SKIN_B = "aaaaaaaa-0000-0000-0000-000000000002";
const SKIN_C = "aaaaaaaa-0000-0000-0000-000000000003";
const SKIN_D = "aaaaaaaa-0000-0000-0000-000000000004";
const NIGHT_1 = "bbbbbbbb-0000-0000-0000-000000000001";
const VP = "85ad13f7-3d1b-5128-9eb2-7cd8ee0b5741";

const mock = {
  calls: [],
  tg: [],
  gone: new Set(),
  pushAuth: [],
  storeStatus: 200,
  reauth: "ok",
  geo: "ap",
  storeToken: null,
  henrik: 200,
  wallet: 200
};
const BUNDLE = "cccccccc-0000-0000-0000-000000000001";
const BUDDY = "dddddddd-0000-0000-0000-000000000001";
const CARD = "dddddddd-0000-0000-0000-000000000002";
const KC = "85ca954a-41f2-ce94-9b45-8ca3dd39a00d";

function freshAccess() {
  return jwt({ sub: PUUID, exp: Math.floor(Date.now() / 1000) + 3600 });
}

function storefront() {
  return {
    SkinsPanelLayout: {
      SingleItemOffers: [SKIN_A, SKIN_B, SKIN_C, SKIN_D],
      SingleItemOffersRemainingDurationInSeconds: 5 * 3600,
      SingleItemStoreOffers: [SKIN_A, SKIN_B, SKIN_C, SKIN_D].map((id, i) => ({ OfferID: id, Cost: { [VP]: 875 + i * 400 } }))
    },
    BonusStore: {
      BonusStoreOffers: [1, 2, 3, 4, 5, 6].map((n) => ({
        Offer: { OfferID: "x" + n, Cost: { [VP]: 1775 }, Rewards: [{ ItemTypeID: "e7c63390-eda7-46e0-bb7a-a6abdacd2433", ItemID: n === 1 ? NIGHT_1 : "bbbbbbbb-0000-0000-0000-00000000000" + n }] },
        DiscountPercent: 30 + n,
        DiscountCosts: { [VP]: Math.round(1775 * (1 - (30 + n) / 100)) }
      })),
      BonusStoreRemainingDurationInSeconds: 3 * 86400
    },
    FeaturedBundle: {
      Bundles: [{
        DataAssetID: BUNDLE,
        CurrencyID: VP,
        Items: [
          { Item: { ItemTypeID: "e7c63390-eda7-46e0-bb7a-a6abdacd2433", ItemID: SKIN_A, Amount: 1 }, BasePrice: 2175, DiscountPercent: 0.33, DiscountedPrice: 1450 },
          { Item: { ItemTypeID: "dd3bf334-87f3-40bd-b043-682a57a8dc3a", ItemID: BUDDY, Amount: 1 }, BasePrice: 475, DiscountPercent: 1, DiscountedPrice: 0 }
        ],
        TotalBaseCost: { [VP]: 2650 },
        TotalDiscountedCost: { [VP]: 1450 },
        DurationRemainingInSeconds: 7 * 86400
      }]
    },
    AccessoryStore: {
      AccessoryStoreOffers: [{ Offer: { OfferID: "acc1", Cost: { [KC]: 3000 }, Rewards: [{ ItemTypeID: "3f296c07-64c3-494c-923b-fe692a4fa1bd", ItemID: CARD, Quantity: 1 }] } }],
      AccessoryStoreRemainingDurationInSeconds: 5 * 86400
    }
  };
}

function res(status, body, headers) {
  return new Response(body === undefined ? "" : typeof body === "string" ? body : JSON.stringify(body), { status, headers: headers || { "Content-Type": "application/json" } });
}

globalThis.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input.url;
  const opt = init || {};
  mock.calls.push({ url, method: opt.method || "GET", headers: opt.headers || {}, body: opt.body });
  if (url.startsWith("https://auth.riotgames.com/authorize")) {
    const cookie = (opt.headers && opt.headers.Cookie) || "";
    if (!cookie.includes("ssid=")) return res(200, "<html>login</html>", { "Content-Type": "text/html" });
    if (mock.reauth === "blocked") return res(403, "blocked");
    if (mock.reauth === "expired") return res(200, "<html>login</html>", { "Content-Type": "text/html" });
    const h = new Headers({ location: "https://playvalorant.com/opt_in#access_token=" + freshAccess() + "&scope=openid&id_token=idtok&token_type=Bearer&expires_in=3600" });
    h.append("Set-Cookie", "ssid=NEWSSID_0123456789abcdefghij; Path=/; HttpOnly");
    h.append("Set-Cookie", "clid=uw1; Path=/");
    return new Response("", { status: 303, headers: h });
  }
  if (url === "https://entitlements.auth.riotgames.com/api/token/v1") {
    assert.equal(opt.method, "POST");
    return res(200, { entitlements_token: "ent-token" });
  }
  if (url === "https://auth.riotgames.com/userinfo") return res(200, { sub: PUUID, acct: { game_name: "DemoPlayer", tag_line: "TW1" } });
  if (url === "https://riot-geo.pas.si.riotgames.com/pas/v1/product/valorant") {
    assert.equal(opt.method, "PUT");
    assert.ok(JSON.parse(opt.body).id_token);
    return res(200, { token: jwt({ affinity: mock.geo }), affinities: {} });
  }
  if (url === "https://valorant-api.com/v1/version") return res(200, { data: { riotClientVersion: "release-11.11-shipping-6-3556814" } });
  if (url.startsWith("https://pd.ap.a.pvp.net/store/v3/storefront/")) {
    assert.equal(opt.method, "POST");
    assert.equal(opt.body, "{}");
    assert.equal(opt.headers["X-Riot-Entitlements-JWT"], "ent-token");
    assert.ok(opt.headers["X-Riot-ClientVersion"]);
    assert.ok(opt.headers["X-Riot-ClientPlatform"]);
    mock.storeToken = opt.headers.Authorization;
    if (mock.storeStatus !== 200) {
      const s = mock.storeStatus;
      mock.storeStatus = 200;
      return res(s, { errorCode: "BAD_CLAIMS" });
    }
    return res(200, storefront());
  }
  if (url.startsWith("https://pd.ap.a.pvp.net/store/v1/wallet/")) {
    assert.equal(opt.headers["X-Riot-Entitlements-JWT"], "ent-token");
    if (mock.wallet !== 200) return res(mock.wallet, { errorCode: "x" });
    return res(200, { Balances: { [VP]: 1234, "e59aa87c-4cbf-517a-5983-6e81511be9b7": 40, [KC]: 8000 } });
  }
  if (url.startsWith("https://pd.ap.a.pvp.net/store/v1/entitlements/")) {
    assert.ok(url.endsWith("/e7c63390-eda7-46e0-bb7a-a6abdacd2433"));
    return res(200, { ItemTypeID: "e7c63390-eda7-46e0-bb7a-a6abdacd2433", Entitlements: [{ TypeID: "x", ItemID: SKIN_B.toUpperCase() }, { ItemID: SKIN_C }, { ItemID: SKIN_C }] });
  }
  if (url.startsWith("https://valorant-api.com/v1/bundles/")) return res(200, { data: { displayName: "測試組合包", displayIcon: "https://media.valorant-api.com/bundles/x.png", verticalPromoImage: null } });
  if (url.startsWith("https://valorant-api.com/v1/buddies/levels/")) return res(200, { data: { displayName: "測試吊飾", displayIcon: "https://media.valorant-api.com/b.png" } });
  if (url.startsWith("https://valorant-api.com/v1/playercards/")) return res(200, { data: { displayName: "測試卡片", wideArt: "https://media.valorant-api.com/c.png" } });
  if (url.startsWith("https://valorant-api.com/v1/weapons/skins/")) return res(200, { data: { uuid: "x", displayName: "detail" } });
  if (url.startsWith("https://web.push.apple.com/")) {
    assert.equal(opt.method, "POST");
    assert.equal(opt.headers["Content-Encoding"], "aes128gcm");
    mock.pushAuth.push(opt.headers.Authorization);
    if (mock.gone.has(url)) return res(410, "");
    const ua = devices.get(url);
    mock.tg.push({ ...(await decryptPush(ua, opt.body)), endpoint: url, text: "" });
    mock.tg.at(-1).text = mock.tg.at(-1).title + "\n" + mock.tg.at(-1).body;
    return res(201, "");
  }
  if (url.startsWith("https://api.henrikdev.xyz/")) {
    assert.equal(opt.headers.Authorization, "henrik-key");
    if (mock.henrik !== 200) return res(mock.henrik, { errors: [{ message: "nope" }] });
    return res(200, { status: 200, data: { name: "Other", tag: "KR1", puuid: "p2" } });
  }
  throw new Error("unexpected fetch " + url);
};

const devices = new Map();

async function hkdfT(salt, ikm, info, bytes) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, bytes * 8));
}

async function makeDevice(name) {
  const pair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const pub = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const auth = crypto.getRandomValues(new Uint8Array(16));
  const endpoint = "https://web.push.apple.com/QG" + name;
  devices.set(endpoint, { pair, pub, auth });
  return { endpoint, keys: { p256dh: Buffer.from(pub).toString("base64url"), auth: Buffer.from(auth).toString("base64url") } };
}

async function decryptPush(ua, body) {
  const data = new Uint8Array(body);
  const salt = data.slice(0, 16);
  assert.equal(new DataView(data.buffer, data.byteOffset).getUint32(16), 4096);
  const idlen = data[20];
  const asPub = data.slice(21, 21 + idlen);
  const cipher = data.slice(21 + idlen);
  const asKey = await crypto.subtle.importKey("raw", asPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: asKey }, ua.pair.privateKey, 256));
  const te = new TextEncoder();
  const info = new Uint8Array([...te.encode("WebPush: info\0"), ...ua.pub, ...asPub]);
  const ikm = await hkdfT(ua.auth, shared, info, 32);
  const cek = await hkdfT(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdfT(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, key, cipher));
  let end = plain.length - 1;
  while (end > 0 && plain[end] === 0) end--;
  assert.equal(plain[end], 2);
  return JSON.parse(new TextDecoder().decode(plain.slice(0, end)));
}

async function checkVapid(header, endpoint) {
  const m = /^vapid t=([^,]+), k=([A-Za-z0-9_-]+)$/.exec(header);
  assert.ok(m, "VAPID 標頭格式");
  const [h, p, sig] = m[1].split(".");
  const pub = await crypto.subtle.importKey("raw", Buffer.from(m[2], "base64url"), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub, Buffer.from(sig, "base64url"), new TextEncoder().encode(h + "." + p));
  assert.ok(ok, "VAPID 簽章要正確");
  const claims = JSON.parse(Buffer.from(p, "base64url").toString());
  assert.equal(claims.aud, new URL(endpoint).origin);
  assert.ok(claims.exp > Date.now() / 1000 && claims.exp < Date.now() / 1000 + 86400);
  assert.match(claims.sub, /^(https:\/\/|mailto:)/);
  return m[2];
}

const env = {
  DB: makeDb(),
  APP_PASSWORD: "correct horse",
  SESSION_SECRET: "s".repeat(48),
  HENRIK_KEY: "henrik-key",
  ASSETS: { fetch: async () => new Response("asset") }
};

let session = "";
async function call(method, path, body, opts) {
  const o = opts || {};
  const headers = { "CF-Connecting-IP": o.ip || "1.2.3.4" };
  if (session && !o.noSession) headers.Cookie = "vs_session=" + session;
  if (method !== "GET" && !o.noCsrf) headers["X-VS"] = "1";
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const r = await worker.fetch(new Request("https://vs.example.workers.dev" + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  const text = await r.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: r.status, data, headers: r.headers };
}

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push(["ok", name]);
  } catch (e) {
    results.push(["FAIL", name, e]);
  }
}

await test("authorizeUrl 使用官方登入參數", () => {
  const u = new URL(authorizeUrl("1"));
  assert.equal(u.host, "auth.riotgames.com");
  assert.equal(u.searchParams.get("redirect_uri"), "https://playvalorant.com/opt_in");
  assert.equal(u.searchParams.get("response_type"), "token id_token");
  assert.ok(!authorizeUrl("1").includes("+"));
});

await test("parseRedirect 解析完整網址、只貼 hash 也行", () => {
  const at = freshAccess();
  const full = "https://playvalorant.com/opt_in#access_token=" + at + "&scope=account+openid&iss=https%3A%2F%2Fauth.riotgames.com&id_token=IDT&token_type=Bearer&session_state=x&expires_in=3600";
  const a = parseRedirect(full);
  assert.equal(a.puuid, PUUID);
  assert.equal(a.idToken, "IDT");
  assert.ok(a.exp > Date.now());
  const b = parseRedirect("  access_token=" + at + "&id_token=IDT  ");
  assert.equal(b.accessToken, at);
  assert.throws(() => parseRedirect("https://playvalorant.com/"), /access_token/);
  assert.throws(() => parseRedirect("https://playvalorant.com/opt_in#access_token=" + at), /id_token/);
});

await test("parseCookieInput 接受純 ssid 或整串 cookie", () => {
  assert.equal(parseCookieInput("eyJhbGciOiJIUzI1NiJ9.abcdefghijklmnop").ssid, "eyJhbGciOiJIUzI1NiJ9.abcdefghijklmnop");
  const c = parseCookieInput("Cookie: ssid=AAAAAAAAAAAAAAAAAAAAAAAA; clid=uw1; other=1");
  assert.equal(c.ssid, "AAAAAAAAAAAAAAAAAAAAAAAA");
  assert.equal(c.clid, "uw1");
  assert.equal(c.other, undefined);
  assert.throws(() => parseCookieInput("short"), /ssid/);
});

await test("regionFromGeo 從 JWT payload 讀地區", () => {
  assert.equal(regionFromGeo({ token: jwt({ affinity: "ap" }) }), "ap");
  assert.equal(regionFromGeo({ affinities: { live: "KR" } }), "kr");
  assert.equal(regionFromGeo({ token: jwt({ affinities: { live: "eu" } }) }), "eu");
  assert.equal(regionFromGeo({}), null);
});

await test("parseStorefront 解析每日商店與夜市", () => {
  const now = Date.UTC(2026, 11, 11, 3, 0, 0);
  const p = parseStorefront(storefront(), now);
  assert.equal(p.daily.length, 4);
  assert.deepEqual(p.daily[0], { id: SKIN_A, cost: 875 });
  assert.equal(p.night.length, 6);
  assert.equal(p.night[0].id, NIGHT_1);
  assert.equal(p.night[0].pct, 31);
  assert.equal(p.night[0].cost, 1775);
  assert.equal(p.night[0].final, Math.round(1775 * 0.69));
  assert.equal(p.dailyEnds, now + 5 * 3600 * 1000);
  assert.equal(dayKey(Date.UTC(2026, 11, 12, 0, 0, 0)), "2026-12-11");
  const noNight = storefront();
  delete noNight.BonusStore;
  assert.equal(parseStorefront(noNight, now).night, null);
  assert.throws(() => parseStorefront({}, now), /格式/);
});

await test("parseExtras 解析精選組合包與配件商店", () => {
  const now = Date.UTC(2026, 11, 11, 3, 0, 0);
  const x = parseExtras(storefront(), now);
  assert.equal(x.bundles.length, 1);
  assert.equal(x.bundles[0].id, BUNDLE);
  assert.equal(x.bundles[0].base, 2650);
  assert.equal(x.bundles[0].final, 1450);
  assert.equal(x.bundles[0].ends, now + 7 * 86400 * 1000);
  assert.deepEqual(x.bundles[0].items.map((i) => i.type), ["skin", "buddy"]);
  assert.equal(x.bundles[0].items[0].pct, 33);
  assert.equal(x.bundles[0].items[1].final, 0);
  assert.equal(x.accessory.offers[0].type, "card");
  assert.equal(x.accessory.offers[0].kc, 3000);
  const old = { FeaturedBundle: { Bundle: { DataAssetID: BUNDLE, Items: [], DurationRemainingInSeconds: 60 } } };
  assert.equal(parseExtras(old, now).bundles.length, 1);
  assert.deepEqual(parseExtras({}, now), { bundles: [], accessory: null });
});

await test("沒登入網站時 API 一律 401", async () => {
  const r = await call("GET", "/api/me", undefined, { noSession: true });
  assert.equal(r.status, 401);
  const a = await worker.fetch(new Request("https://vs.example.workers.dev/"), env);
  assert.equal(await a.text(), "asset");
});

await test("網站密碼錯誤會擋，太多次會鎖", async () => {
  for (let i = 0; i < 8; i++) {
    const r = await call("POST", "/api/login", { password: "nope" }, { ip: "9.9.9.9" });
    assert.equal(r.status, 401);
  }
  const locked = await call("POST", "/api/login", { password: "correct horse" }, { ip: "9.9.9.9" });
  assert.equal(locked.status, 429);
});

await test("網站密碼正確會拿到 HttpOnly session", async () => {
  const r = await call("POST", "/api/login", { password: "correct horse" });
  assert.equal(r.status, 200);
  const sc = r.headers.get("set-cookie");
  assert.match(sc, /HttpOnly/);
  assert.match(sc, /SameSite=Strict/);
  session = sc.split(";")[0].split("=")[1];
  const forged = await call("GET", "/api/me", undefined, { noSession: true });
  assert.equal(forged.status, 401);
  session = session;
});

await test("快到期的 session 打開 App 時會自動續期", async () => {
  const { sign } = await import("../src/crypto.js");
  const keep = session;
  const exp = String(Date.now() + 10 * 86400 * 1000);
  session = exp + "." + (await sign(env.SESSION_SECRET, "session:" + exp));
  const r = await call("GET", "/api/me");
  assert.equal(r.status, 200);
  const sc = r.headers.get("set-cookie");
  assert.ok(sc && /Max-Age=5184000/.test(sc), "要發新的 60 天 cookie");
  session = keep;
  const fresh = await call("GET", "/api/me");
  assert.equal(fresh.headers.get("set-cookie"), null);
});

await test("偽造 session 無效", async () => {
  const keep = session;
  session = String(Date.now() + 1e9) + ".AAAA";
  const r = await call("GET", "/api/me");
  assert.equal(r.status, 401);
  session = keep;
});

await test("沒有 X-VS 標頭的寫入請求會被擋", async () => {
  const r = await call("POST", "/api/sync", undefined, { noCsrf: true });
  assert.equal(r.status, 403);
});

await test("/api/me 未連結狀態", async () => {
  const r = await call("GET", "/api/me");
  assert.equal(r.status, 200);
  assert.equal(r.data.riot.linked, false);
  assert.equal(r.data.henrik, true);
  assert.ok(r.data.authorizeUrl.startsWith("https://auth.riotgames.com/authorize"));
});

await test("同步前沒連結會回 409", async () => {
  const r = await call("POST", "/api/sync");
  assert.equal(r.status, 409);
  assert.equal(r.data.code, "not_linked");
});

await test("貼錯網址會回清楚的錯誤", async () => {
  const r = await call("POST", "/api/riot/link", { url: "https://playvalorant.com/zh-tw/" });
  assert.equal(r.status, 502);
  assert.equal(r.data.code, "bad_url");
});

await test("推播：沒有裝置時測試會回 409", async () => {
  const r = await call("POST", "/api/push/test");
  assert.equal(r.status, 409);
});

await test("推播：擋掉不是推播服務的位址", async () => {
  const dev = await makeDevice("x");
  for (const endpoint of ["https://evil.example.com/a", "http://web.push.apple.com/a", "https://web.push.apple.com.evil.com/a", "https://169.254.169.254/latest", "https://web.push.apple.com:8443/a"]) {
    const r = await call("POST", "/api/push/subscribe", { subscription: { endpoint, keys: dev.keys } });
    assert.equal(r.status, 400, endpoint);
  }
  const badKey = await call("POST", "/api/push/subscribe", { subscription: { endpoint: dev.endpoint, keys: { p256dh: "x", auth: "y" } } });
  assert.equal(badKey.status, 400);
});

await test("推播：iPhone 訂閱後，測試通知能正確加密並簽章", async () => {
  const k1 = await call("GET", "/api/push/key");
  const k2 = await call("GET", "/api/push/key");
  assert.equal(k1.data.publicKey, k2.data.publicKey, "VAPID 金鑰要固定");
  assert.equal(Buffer.from(k1.data.publicKey, "base64url").length, 65);
  const raw = env.DB.raw.prepare("SELECT v FROM kv WHERE k = 'vapid'").get().v;
  assert.ok(!raw.includes("\"d\""), "私鑰要加密存");
  const dev = await makeDevice("phone");
  const r = await call("POST", "/api/push/subscribe", { subscription: dev, label: "iPhone" });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.push.devices, 1);
  const t = await call("POST", "/api/push/test");
  assert.equal(t.status, 200, JSON.stringify(t.data));
  assert.equal(mock.tg.length, 1);
  assert.match(mock.tg[0].title, /測試/);
  const k = await checkVapid(mock.pushAuth.at(-1), dev.endpoint);
  assert.equal(k, k1.data.publicKey);
  const me = await call("GET", "/api/me");
  assert.equal(me.data.push.devices, 1);
  mock.tg.length = 0;
});

await test("願望清單新增、驗證與讀取", async () => {
  const bad = await call("POST", "/api/wishlist", { id: "../../x" });
  assert.equal(bad.status, 400);
  const add = await call("POST", "/api/wishlist", { id: SKIN_B.toUpperCase(), skin: "s-b", nameZh: "<b>測試</b> 造型", nameEn: "Test Skin", weaponZh: "幻象" });
  assert.equal(add.status, 200);
  await call("POST", "/api/wishlist", { id: NIGHT_1, skin: "s-n", nameZh: "夜市造型" });
  const list = await call("GET", "/api/wishlist");
  assert.equal(list.data.items.length, 2);
  assert.ok(list.data.items.some((x) => x.id === SKIN_B));
});

await test("貼登入網址連結帳號：查地區、用 POST v3 抓商店、存歷史、通知願望清單", async () => {
  const at = freshAccess();
  const url = "https://playvalorant.com/opt_in#access_token=" + at + "&scope=account%20openid&id_token=IDT&token_type=Bearer&expires_in=3600";
  const r = await call("POST", "/api/riot/link", { url });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.syncError, "");
  assert.equal(r.data.riot.gameName, "DemoPlayer");
  assert.equal(r.data.riot.region, "ap");
  assert.equal(r.data.riot.autoSync, false);
  assert.equal(r.data.store.daily.length, 4);
  assert.equal(r.data.store.night.length, 6);
  assert.equal(mock.storeToken, "Bearer " + at);
  assert.ok(!mock.calls.some((c) => c.url.includes("/store/v2/")));
  assert.equal(mock.tg.length, 1);
  const msg = mock.tg[0].text;
  assert.match(msg, /願望清單/);
  assert.match(msg, /<b>測試<\/b> 造型\u3000\d+ VP/);
  assert.match(msg, /夜市 夜市造型/);
  assert.equal(mock.tg[0].url, "/#store");
  await checkVapid(mock.pushAuth.at(-1), "https://web.push.apple.com/x");
  const raw = env.DB.raw.prepare("SELECT v FROM kv WHERE k = 'riot_auth'").get().v;
  assert.ok(!raw.includes(at.slice(0, 30)), "token 要加密存");
  assert.ok(!raw.includes("DemoPlayer"));
});

await test("同一天再同步不會重複通知", async () => {
  const r = await call("POST", "/api/sync");
  assert.equal(r.status, 200);
  assert.equal(mock.tg.length, 1);
  const h = await call("GET", "/api/history");
  assert.equal(h.data.days.length, 1);
  const s = await call("GET", "/api/store");
  assert.equal(s.data.store.daily[1].id, SKIN_B);
  assert.equal(s.data.lastNight.night.length, 6);
});

await test("權杖過期又沒 ssid：同步回 token_expired", async () => {
  const auth = await loadAuth(env);
  const { saveAuth } = await import("../src/db.js");
  await saveAuth(env, { ...auth, exp: Date.now() - 1000 });
  const r = await call("POST", "/api/sync");
  assert.equal(r.status, 409);
  assert.equal(r.data.code, "token_expired");
  const me = await call("GET", "/api/me");
  assert.equal(me.data.riot.tokenValid, false);
});

await test("設定 ssid：雲端自動重新登入成功", async () => {
  mock.reauth = "ok";
  const bad = await call("POST", "/api/riot/cookie", { cookie: "x" });
  assert.equal(bad.status, 502);
  assert.equal(bad.data.code, "bad_cookie");
  const r = await call("POST", "/api/riot/cookie", { cookie: "ORIGINALSSID_0123456789abcdef" });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.riot.autoSync, true);
  assert.equal(r.data.riot.tokenValid, true);
  const auth = await loadAuth(env);
  assert.equal(auth.cookies.ssid, "ORIGINALSSID_0123456789abcdef");
  assert.equal(auth.cookiesLatest.ssid, "NEWSSID_0123456789abcdefghij");
  const reauthCall = mock.calls.filter((c) => c.url.startsWith("https://auth.riotgames.com/authorize")).at(-1);
  assert.equal(reauthCall.headers.Cookie, "ssid=ORIGINALSSID_0123456789abcdef");
});

await test("過期後同步會自動用 ssid 換新權杖", async () => {
  const { saveAuth } = await import("../src/db.js");
  const auth = await loadAuth(env);
  await saveAuth(env, { ...auth, exp: Date.now() - 1000 });
  const r = await call("POST", "/api/sync");
  assert.equal(r.status, 200, JSON.stringify(r.data));
});

await test("商店回 400 時會強制重新登入再試一次", async () => {
  mock.storeStatus = 400;
  const before = mock.calls.filter((c) => c.url.includes("/storefront/")).length;
  const r = await call("POST", "/api/sync");
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(mock.calls.filter((c) => c.url.includes("/storefront/")).length, before + 2);
});

await test("每天排程：今天已同步就跳過", async () => {
  env.DB.raw.exec("DELETE FROM stores");
  const today = new Date().toISOString().slice(0, 10);
  env.DB.raw.prepare("INSERT INTO stores (day, synced_at, daily, daily_ends) VALUES (?, ?, '[]', 0)").run(today, Date.now());
  const n = mock.calls.length;
  const r = await runDaily(env);
  assert.equal(r.skipped, true);
  assert.equal(mock.calls.length, n);
  env.DB.raw.exec("DELETE FROM stores");
});

await test("每天排程：被 Riot 擋下時只通知一次", async () => {
  const { saveAuth } = await import("../src/db.js");
  const auth = await loadAuth(env);
  await saveAuth(env, { ...auth, exp: Date.now() - 1000 });
  mock.reauth = "blocked";
  mock.tg.length = 0;
  const r1 = await runDaily(env);
  assert.equal(r1.ok, false);
  assert.equal(r1.code, "blocked");
  const r2 = await runDaily(env);
  assert.equal(r2.ok, false);
  assert.equal(mock.tg.length, 1);
  assert.match(mock.tg[0].text, /擋下/);
  const me = await call("GET", "/api/me");
  assert.ok(me.data.riot.cookieError);
  env.DB.raw.exec("DELETE FROM notified WHERE kind = 'error'");
});

await test("每天排程：ssid 失效時通知重新連結", async () => {
  mock.reauth = "expired";
  mock.tg.length = 0;
  const r = await runDaily(env);
  assert.equal(r.code, "cookie_expired");
  assert.match(mock.tg[0].text, /重新連結/);
  assert.equal(mock.tg[0].url, "/#relink");
  env.DB.raw.exec("DELETE FROM notified WHERE kind = 'error'");
});

await test("每天排程：一切正常時會同步並存起來", async () => {
  mock.reauth = "ok";
  const r = await runDaily(env);
  assert.equal(r.ok, true, JSON.stringify(r));
  const h = await call("GET", "/api/history");
  assert.equal(h.data.days.length, 1);
});

await test("同步時存下錢包、組合包、配件與收藏", async () => {
  const s = await call("GET", "/api/store");
  const x = s.data.extras;
  assert.deepEqual(x.wallet, { vp: 1234, rad: 40, kc: 8000 });
  assert.equal(x.bundles[0].meta.name, "測試組合包");
  assert.equal(x.bundles[0].items[1].meta.name, "測試吊飾");
  assert.equal(x.accessory.offers[0].meta.name, "測試卡片");
  assert.equal(x.accessory.offers[0].meta.icon, "https://media.valorant-api.com/c.png");
  assert.equal(x.ownedCount, 2);
  assert.equal(x.owned, undefined);
  const c = await call("GET", "/api/collection");
  assert.deepEqual(c.data.owned.sort(), [SKIN_B, SKIN_C].sort());
  const n = mock.calls.filter((c) => c.url.startsWith("https://valorant-api.com/v1/bundles/")).length;
  mock.wallet = 500;
  const r = await call("POST", "/api/sync");
  assert.equal(r.status, 200);
  mock.wallet = 200;
  assert.deepEqual(r.data.store.extras.wallet, { vp: 1234, rad: 40, kc: 8000 });
  assert.equal(mock.calls.filter((c) => c.url.startsWith("https://valorant-api.com/v1/bundles/")).length, n);
});

await test("重新貼網址時保留 ssid 設定", async () => {
  const url = "https://playvalorant.com/opt_in#access_token=" + freshAccess() + "&id_token=IDT2";
  const r = await call("POST", "/api/riot/link", { url });
  assert.equal(r.status, 200);
  assert.equal(r.data.riot.autoSync, true);
});

await test("關閉自動同步會刪掉 ssid", async () => {
  const r = await call("DELETE", "/api/riot/cookie");
  assert.equal(r.data.riot.autoSync, false);
  const auth = await loadAuth(env);
  assert.equal(auth.cookies, null);
});

await test("玩家查詢走 HenrikDev 並檢查輸入", async () => {
  const bad = await call("GET", "/api/henrik?kind=account&name=&tag=x&region=ap");
  assert.equal(bad.status, 400);
  const badRegion = await call("GET", "/api/henrik?kind=mmr&name=a&tag=b&region=zz");
  assert.equal(badRegion.status, 400);
  const ok = await call("GET", "/api/henrik?kind=account&name=Other%20Guy&tag=%23KR1&region=kr");
  assert.equal(ok.status, 200);
  assert.equal(ok.data.data.name, "Other");
  const hc = mock.calls.filter((c) => c.url.startsWith("https://api.henrikdev.xyz/")).at(-1);
  assert.equal(hc.url, "https://api.henrikdev.xyz/valorant/v2/account/Other%20Guy/KR1");
  await call("GET", "/api/henrik?kind=matches&name=a&tag=b&region=ap&mode=competitive&start=10");
  const mc = mock.calls.filter((c) => c.url.startsWith("https://api.henrikdev.xyz/")).at(-1);
  assert.equal(mc.url, "https://api.henrikdev.xyz/valorant/v4/matches/ap/pc/a/b?size=10&start=10&mode=competitive");
  await call("GET", "/api/henrik?kind=mmrhistory&name=a&tag=b&region=ap");
  const hh = mock.calls.filter((c) => c.url.startsWith("https://api.henrikdev.xyz/")).at(-1);
  assert.equal(hh.url, "https://api.henrikdev.xyz/valorant/v1/mmr-history/ap/a/b");
  mock.henrik = 404;
  const nf = await call("GET", "/api/henrik?kind=mmr&name=zz&tag=zz&region=ap");
  assert.equal(nf.status, 404);
  mock.henrik = 200;
});

await test("valorant-api 代理只允許白名單", async () => {
  const bad = await call("GET", "/api/va?p=/v1/../../etc");
  assert.equal(bad.status, 400);
  const ok = await call("GET", "/api/va?p=/v1/version");
  assert.equal(ok.status, 200);
  const skin = await call("GET", "/api/va?p=/v1/weapons/skins/aaaaaaaa-0000-0000-0000-000000000001&language=zh-TW");
  assert.equal(skin.status, 200);
  const bad2 = await call("GET", "/api/va?p=/v1/weapons/skins/../../x");
  assert.equal(bad2.status, 400);
});

await test("推播：裝置失效（410）會自動移除", async () => {
  const dev = await makeDevice("old");
  await call("POST", "/api/push/subscribe", { subscription: dev });
  mock.gone.add(dev.endpoint);
  const before = (await call("GET", "/api/me")).data.push.devices;
  await call("POST", "/api/push/test");
  const after = (await call("GET", "/api/me")).data.push.devices;
  assert.equal(after, before - 1);
  mock.tg.length = 0;
});

await test("推播：關閉這台裝置的通知", async () => {
  const dev = await makeDevice("off");
  await call("POST", "/api/push/subscribe", { subscription: dev });
  const n = (await call("GET", "/api/me")).data.push.devices;
  const r = await call("POST", "/api/push/unsubscribe", { endpoint: dev.endpoint });
  assert.equal(r.data.push.devices, n - 1);
});

await test("解除連結", async () => {
  const r = await call("POST", "/api/riot/unlink");
  assert.equal(r.status, 200);
  const me = await call("GET", "/api/me");
  assert.equal(me.data.riot.linked, false);
  const c = await call("GET", "/api/collection");
  assert.equal(c.data.owned, null);
});

await test("登出會清掉 session", async () => {
  const r = await call("POST", "/api/logout");
  assert.match(r.headers.get("set-cookie"), /Max-Age=0/);
});

let failed = 0;
for (const [s, name, e] of results) {
  console.log((s === "ok" ? "✓ " : "✗ ") + name);
  if (e) {
    failed++;
    console.log("   ", e && e.stack ? e.stack.split("\n").slice(0, 4).join("\n    ") : e);
  }
}
console.log("\n" + (results.length - failed) + " / " + results.length + " 通過");
process.exit(failed ? 1 : 0);
