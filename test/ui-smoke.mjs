import { readFileSync, writeFileSync, rmSync } from "node:fs";
import assert from "node:assert/strict";

class ClassList {
  constructor() {
    this.s = new Set();
  }
  add(c) {
    this.s.add(c);
  }
  remove(c) {
    this.s.delete(c);
  }
  toggle(c, on) {
    if (on === undefined ? !this.s.has(c) : on) this.s.add(c);
    else this.s.delete(c);
  }
  contains(c) {
    return this.s.has(c);
  }
}

const elements = new Map();
function el(id) {
  if (!elements.has(id)) {
    elements.set(id, {
      id,
      innerHTML: "",
      textContent: "",
      value: "",
      hidden: false,
      dataset: {},
      style: {},
      classList: new ClassList(),
      offsetWidth: 1,
      focus() {},
      select() {},
      scrollIntoView() {},
      addEventListener() {},
      querySelector() {
        return null;
      },
      querySelectorAll() {
        return [];
      },
      appendChild() {}
    });
  }
  return elements.get(id);
}

const ls = new Map();
globalThis.localStorage = { getItem: (k) => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)) };
globalThis.document = {
  getElementById: el,
  querySelectorAll: () => [],
  addEventListener() {},
  createElement: () => el("tmp" + Math.random()),
  documentElement: el("html"),
  visibilityState: "visible"
};
globalThis.window = { scrollTo() {}, addEventListener() {}, scrollY: 0 };
globalThis.location = { hash: "" };
globalThis.history = { replaceState(a, b, h) { location.hash = h; } };
globalThis.confirm = () => true;
Object.defineProperty(globalThis, "navigator", { value: { clipboard: { readText: async () => "" } }, configurable: true });
globalThis.setInterval = () => 0;

const SKIN = "11111111-aaaa-0000-0000-000000000000";
const LV = (n) => "11111111-aaaa-0000-0000-00000000000" + n;
const TIER = "e046854e-406c-37f4-6607-19a9ba8426fc";
const now = Date.now();

function weapons(lang) {
  return [{
    uuid: "w1",
    displayName: lang === "zh-TW" ? "幻象" : "Phantom",
    skins: [1, 2, 3, 4, 5, 6, 7].map((n) => ({
      uuid: n === 1 ? SKIN : "skin-" + n,
      displayName: (lang === "zh-TW" ? "測試造型 " : "Test Skin ") + n + (n === 3 ? " <script>" : ""),
      contentTierUuid: TIER,
      displayIcon: "https://media.valorant-api.com/x.png",
      levels: [{ uuid: n === 1 ? LV(1) : LV(n), displayIcon: n === 2 ? null : "https://media.valorant-api.com/l.png" }],
      chromas: []
    })).concat([{ uuid: "standard", displayName: "標準", contentTierUuid: null, levels: [], chromas: [] }])
  }];
}

const va = {
  "/v1/version": { version: "11.11", riotClientBuild: "1", riotClientVersion: "r" },
  "/v1/contenttiers": [{ uuid: TIER, displayName: "尊爵", devName: "Exclusive", highlightColor: "f5955b80", displayIcon: "https://media.valorant-api.com/t.png", rank: 3 }],
  "/v1/currencies": [
    { uuid: "85ad13f7-3d1b-5128-9eb2-7cd8ee0b5741", displayIcon: "https://media.valorant-api.com/vp.png" },
    { uuid: "e59aa87c-4cbf-517a-5983-6e81511be9b7", displayIcon: "https://media.valorant-api.com/rad.png" },
    { uuid: "85ca954a-41f2-ce94-9b45-8ca3dd39a00d", displayIcon: "https://media.valorant-api.com/kc.png" }
  ],
  "/v1/agents": [{ uuid: "ag1", displayName: "捷風", displayIconSmall: "https://media.valorant-api.com/a.png" }],
  "/v1/competitivetiers": [{ tiers: [{ tier: 0, tierName: "未分級", color: "ffffffff" }, { tier: 21, tierName: "超凡入聖 1", color: "f0f0f0ff", smallIcon: "https://media.valorant-api.com/s.png", largeIcon: "https://media.valorant-api.com/L.png" }] }]
};

const offers = [1, 2, 3, 4].map((n) => ({ id: LV(n), cost: 1775 }));
const storeData = { day: "2026-12-11", syncedAt: now - 1000, daily: offers, dailyEnds: now + 3600e3, night: [1, 2, 3, 4, 5, 6].map((n) => ({ id: LV(n), cost: 1775, final: 1200, pct: 32 })), nightEnds: now + 86400e3 };
const extras = {
  syncedAt: now - 1000,
  wallet: { vp: 12345, rad: 40, kc: 8000 },
  bundles: [{
    id: "bundle-1",
    ends: now + 5 * 86400e3,
    base: 5275,
    final: 4350,
    meta: { name: "測試組合包", desc: "整套一起帶走。", icon: "https://media.valorant-api.com/b.png" },
    items: [
      { type: "skin", id: LV(1), amount: 1, base: 2175, final: 1450, pct: 33 },
      { type: "buddy", id: "buddy-1", amount: 1, base: 475, final: 0, pct: 100, meta: { name: "測試吊飾", icon: "https://media.valorant-api.com/bd.png" } },
      { type: "card", id: "card-9", amount: 1, base: 375, final: 375, pct: 0, meta: { name: "測試卡面", icon: "https://media.valorant-api.com/cd.png" } }
    ]
  }],
  accessory: { ends: now + 3 * 86400e3, offers: [{ offer: "o1", type: "spray", id: "spray-1", qty: 1, kc: 3000, meta: { name: "測試噴漆", icon: "https://media.valorant-api.com/sp.png" } }] },
  ownedCount: 3,
  ownedAt: now - 1000
};
const owned = ["skin-2", "skin-4", LV(6)];
const mmrHistory = { history: [0, 1, 2, 3, 4].map((i) => ({ tier: { id: 21 }, rr: 42 - i * 10, last_change: i % 2 ? -18 : 22, elo: 2142 - i * 10, date: new Date(now - i * 3600e3).toISOString() })) };
const skinDetail = {
  uuid: SKIN,
  displayName: "測試造型 1",
  contentTierUuid: TIER,
  displayIcon: "https://media.valorant-api.com/x.png",
  chromas: [{ uuid: "c1", displayName: "測試造型 1", fullRender: "https://media.valorant-api.com/c1.png", swatch: "https://media.valorant-api.com/sw1.png" }, { uuid: "c2", displayName: "測試造型 1 等級 2（紅）", fullRender: "https://media.valorant-api.com/c2.png", swatch: "https://media.valorant-api.com/sw2.png", streamedVideo: "https://media.valorant-api.com/c2.mp4" }],
  levels: [{ uuid: LV(1), displayName: "測試造型 1", levelItem: null, streamedVideo: null }, { uuid: "lv2", displayName: "測試造型 1 等級 2", levelItem: "EEquippableSkinLevelItem::VFX", streamedVideo: "https://media.valorant-api.com/l2.mp4" }]
};
let me = {
  ok: true,
  riot: { linked: true, gameName: "DemoPlayer", tagLine: "TW1", region: "ap", shard: "ap", tokenValid: true, tokenExp: now + 3000e3, autoSync: false, cookieOk: null, cookieError: "" },
  push: { devices: 0 },
  henrik: true,
  lastSync: now,
  authorizeUrl: "https://auth.riotgames.com/authorize?x=1"
};
let wish = [{ id: LV(2), skin_uuid: "skin-2", name_zh: "測試造型 2", name_en: "Test Skin 2" }];

const matches = [0, 1, 2].map((i) => ({
  metadata: { match_id: "m" + i, map: { id: "mp1", name: "Ascent" }, queue: { id: i ? "competitive" : "deathmatch", name: "Competitive" }, started_at: new Date(now - 3600e3).toISOString() },
  players: [
    { puuid: "p1", name: "Other", tag: "KR1", team_id: "Red", agent: { id: "ag1", name: "Jett" }, tier: { id: 21 }, stats: { score: 5000, kills: 20, deaths: 10, assists: 5, headshots: 30, bodyshots: 60, legshots: 10, damage: { dealt: 3000 } } },
    { puuid: "p3", name: "<img>", tag: "x", team_id: "Blue", agent: { id: "ag1" }, tier: { id: 0 }, stats: { score: 3000, kills: 10, deaths: 20, assists: 2, headshots: 0, bodyshots: 0, legshots: 0 } }
  ],
  teams: i === 0 ? [] : i === 1 ? [{ team_id: "Red", rounds: { won: 13, lost: 7 }, won: true }, { team_id: "Blue", rounds: { won: 7, lost: 13 }, won: false }] : [{ team_id: "Red", rounds: { won: 5, lost: 13 }, won: false }, { team_id: "Blue", rounds: { won: 13, lost: 5 }, won: true }]
}));

function json(body, status) {
  return new Response(JSON.stringify(body), { status: status || 200, headers: { "Content-Type": "application/json" } });
}

globalThis.fetch = async (input, init) => {
  const url = new URL(String(input), "https://site.test");
  const method = (init && init.method) || "GET";
  if (url.host === "valorant-api.com") {
    if (url.pathname.startsWith("/v1/weapons/skins/")) return json({ data: skinDetail });
    if (url.pathname === "/v1/weapons") return json({ data: weapons(url.searchParams.get("language")) });
    if (url.pathname === "/v1/maps") return json({ data: [{ uuid: "mp1", displayName: url.searchParams.get("language") === "zh-TW" ? "亞海懸城" : "Ascent", listViewIcon: "https://media.valorant-api.com/m.png" }] });
    return json({ data: va[url.pathname] });
  }
  const p = url.pathname;
  if (p === "/api/me") return json(me);
  if (p === "/api/store") return json({ ok: true, store: storeData, lastNight: storeData, extras });
  if (p === "/api/collection") return json({ ok: true, owned, ownedAt: now - 1000 });
  if (p === "/api/wishlist" && method === "GET") return json({ ok: true, items: wish });
  if (p === "/api/wishlist" && method === "POST") {
    const b = JSON.parse(init.body);
    wish.push({ id: b.id, skin_uuid: b.skin, name_zh: b.nameZh });
    return json({ ok: true });
  }
  if (p.startsWith("/api/wishlist/")) {
    wish = wish.filter((w) => w.id !== decodeURIComponent(p.split("/").pop()));
    return json({ ok: true });
  }
  if (p === "/api/history") return json({ ok: true, days: [storeData, { ...storeData, day: "2026-12-10", night: null }] });
  if (p === "/api/sync") return json({ ok: true, store: storeData });
  if (p === "/api/henrik") {
    const k = url.searchParams.get("kind");
    if (k === "account") return json({ status: 200, data: { puuid: "p1", name: "Other", tag: "KR1", region: "ap", account_level: 120, card: "card-1" } });
    if (k === "mmr") return json({ status: 200, data: { current: { tier: { id: 21, name: "Immortal 1" }, rr: 42, last_change: -18 }, peak: { tier: { id: 21 }, season: { short: "e9a3" } }, seasonal: [{ season: { short: "e10a1" }, wins: 20, games: 35 }] } });
    if (k === "matches") return json({ status: 200, data: matches });
    if (k === "mmrhistory") return json({ status: 200, data: mmrHistory });
  }
  throw new Error("unexpected " + method + " " + url.href);
};

const src = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const tmp = new URL("./.app-under-test.mjs", import.meta.url);
writeFileSync(tmp, src.replace(/\nboot\(\);\s*$/, "\nglobalThis.__app = { state, go2, boot, lookupPlayer, addWish, removeWish, skinOf, searchSkins, doSync, renderLogin, wishIdsOf, openDetail, closeDetail };\n"));
await import(tmp.href);
const app = globalThis.__app;
const view = el("view");
const tick = () => new Promise((r) => setTimeout(r, 20));

function htmlOk(html, name) {
  assert.ok(html.length > 50, name + " 沒有內容");
  assert.ok(!html.includes("undefined"), name + " 出現 undefined");
  assert.ok(!html.includes("NaN"), name + " 出現 NaN");
  assert.ok(!html.includes("[object Object]"), name + " 出現 [object Object]");
  assert.ok(!/<script>/.test(html), name + " 有未跳脫的 HTML");
}

const out = [];
async function step(name, fn) {
  try {
    await fn();
    out.push("✓ " + name);
  } catch (e) {
    out.push("✗ " + name + "\n    " + (e.stack || e).toString().split("\n").slice(0, 3).join("\n    "));
    process.exitCode = 1;
  }
}

await step("啟動後進首頁：牌位、錢包、收藏", async () => {
  await app.boot();
  await tick();
  await tick();
  htmlOk(view.innerHTML, "首頁");
  assert.match(view.innerHTML, /id="me-card"/);
  assert.match(view.innerHTML, /錢包。/);
  assert.match(view.innerHTML, /12,345/);
  assert.match(view.innerHTML, /8000/);
  assert.match(view.innerHTML, /你的收藏。/);
  assert.match(view.innerHTML, /測試組合包/);
  const card = el("me-card").innerHTML;
  htmlOk(card, "我的牌位");
  assert.match(card, /超凡入聖 1/);
  assert.match(card, /42 RR/);
});

await step("商店：四把、組合包、配件", async () => {
  app.go2("store");
  await tick();
  htmlOk(view.innerHTML, "商店");
  assert.equal((view.innerHTML.match(/<article class="skin/g) || []).length, 4);
  assert.match(view.innerHTML, /測試造型 1/);
  assert.match(view.innerHTML, /Test Skin 1/);
  assert.match(view.innerHTML, /幻象/);
  assert.match(view.innerHTML, /尊爵/);
  assert.match(view.innerHTML, /1775/);
  assert.match(view.innerHTML, /★ 願望清單/);
  assert.match(view.innerHTML, /&lt;script&gt;/);
  assert.match(view.innerHTML, /class="skin feature/);
  assert.match(view.innerHTML, /data-day-ends/);
  assert.match(view.innerHTML, /精選組合包/);
  assert.match(view.innerHTML, /測試組合包/);
  assert.match(view.innerHTML, /4350/);
  assert.match(view.innerHTML, /省 18%/);
  assert.match(view.innerHTML, /免費/);
  assert.match(view.innerHTML, /測試吊飾/);
  assert.match(view.innerHTML, /配件商店。/);
  assert.match(view.innerHTML, /測試噴漆/);
  assert.match(view.innerHTML, /data-detail=/);
});

await step("造型細節：配色、階段、影片", async () => {
  app.openDetail(LV(1));
  await tick();
  await tick();
  const sheet = el("sheet");
  assert.equal(sheet.hidden, false);
  assert.ok(sheet.classList.contains("open"));
  htmlOk(sheet.innerHTML, "細節");
  assert.match(sheet.innerHTML, /測試造型 1/);
  assert.match(sheet.innerHTML, /data-chroma/);
  assert.match(sheet.innerHTML, /data-video/);
  assert.match(sheet.innerHTML, /1775/);
  app.closeDetail();
  await tick();
});

await step("收藏庫：數量、階級、搜尋", async () => {
  app.go2("owned");
  await tick();
  await tick();
  htmlOk(view.innerHTML, "收藏");
  assert.match(view.innerHTML, /收藏庫/);
  assert.match(view.innerHTML, /id="own-q"/);
  assert.match(view.innerHTML, /測試造型 2/);
  assert.match(view.innerHTML, /3 款造型/);
  assert.match(view.innerHTML, /大約值/);
});

await step("夜市 6 件、折扣與原價", async () => {
  app.go2("night");
  htmlOk(view.innerHTML, "夜市");
  assert.equal((view.innerHTML.match(/<article class="skin/g) || []).length, 6);
  assert.match(view.innerHTML, /-32%/);
  assert.match(view.innerHTML, /<s>1775<\/s>/);
  assert.match(view.innerHTML, /1200/);
  assert.match(view.innerHTML, /data-ends/);
  assert.match(view.innerHTML, /data-reveal/);
  assert.match(view.innerHTML, /全部翻開/);
  assert.match(view.innerHTML, /最高折扣/);
});

await step("願望清單、搜尋與標示", async () => {
  app.go2("wish");
  htmlOk(view.innerHTML, "願望");
  assert.match(view.innerHTML, /★ 每日商店/);
  assert.match(view.innerHTML, /★ 夜市/);
  assert.match(view.innerHTML, /還沒開啟通知/);
  const found = app.searchSkins("phantom 5");
  assert.equal(found.length, 1);
  assert.equal(app.searchSkins("幻象").length, 7);
  await app.addWish("skin-5");
  assert.equal(wish.at(-1).id, LV(5));
  await app.removeWish(app.skinOf(LV(5)));
  assert.ok(!wish.some((w) => w.id === LV(5)));
});

await step("歷史紀錄", async () => {
  app.go2("history");
  await tick();
  htmlOk(view.innerHTML, "歷史");
  assert.match(view.innerHTML, /12\/11/);
  assert.match(view.innerHTML, /週/);
  assert.match(view.innerHTML, /記錄了/);
  assert.match(view.innerHTML, /最常出現/);
});

await step("玩家查詢：段位與對戰", async () => {
  app.go2("player");
  htmlOk(view.innerHTML, "玩家");
  await app.lookupPlayer({ name: "Other", tag: "KR1", region: "ap", mode: "" });
  await tick();
  const html = el("presult").innerHTML;
  htmlOk(html, "玩家結果");
  assert.match(html, /超凡入聖 1/);
  assert.match(html, /42 RR/);
  assert.match(html, /-18/);
  assert.match(html, /亞海懸城/);
  assert.match(html, /20 \/ 10 \/ 5/);
  assert.match(html, /13 : 7/);
  assert.match(html, /勝利/);
  assert.match(html, /落敗/);
  assert.match(html, /ACS 250/);
  assert.match(html, /爆頭率 30%/);
  assert.match(html, /&lt;img&gt;/);
  assert.match(html, /競技/);
  assert.match(html, /wideart\.png/);
  assert.match(html, /勝率/);
  assert.match(html, /常用特務/);
  assert.match(html, /K\/D 走勢/);
  assert.match(html, /捷風/);
});

await step("設定頁與連結說明", async () => {
  app.go2("settings");
  htmlOk(view.innerHTML, "設定");
  assert.match(view.innerHTML, /DemoPlayer/);
  assert.match(view.innerHTML, /ssid/);
  assert.match(view.innerHTML, /id="push-panel"/);
  assert.match(view.innerHTML, /目前有 0 台裝置開啟/);
  assert.doesNotMatch(view.innerHTML, /Telegram/i);
  app.go2("relink");
  assert.match(view.innerHTML, /開啟 Riot 登入/);
});

await step("未連結時商店頁顯示連結步驟", async () => {
  me = { ...me, riot: { linked: false } };
  app.state.me = me;
  app.go2("store");
  htmlOk(view.innerHTML, "未連結");
  assert.match(view.innerHTML, /從剪貼簿貼上/);
  assert.match(view.innerHTML, /auth\.riotgames\.com/);
});

await step("iPhone 的連結步驟與加到主畫面提示", async () => {
  me = { ...me, riot: { linked: false } };
  app.state.me = me;
  app.go2("store");
  assert.match(view.innerHTML, /class="only-ios"/);
  assert.match(view.innerHTML, /拷貝/);
  assert.match(view.innerHTML, /改用 Safari/);
});

await step("登入頁", async () => {
  app.renderLogin();
  htmlOk(view.innerHTML, "登入");
  assert.equal(el("tabbar").hidden, true);
});

rmSync(tmp, { force: true });
console.log(out.join("\n"));
