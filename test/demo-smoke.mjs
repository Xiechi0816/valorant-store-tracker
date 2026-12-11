import { readFileSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { runInThisContext } from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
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
const appended = [];
function el(id) {
  if (!elements.has(id)) {
    elements.set(id, {
      id,
      innerHTML: "",
      textContent: "",
      value: "",
      hidden: false,
      disabled: false,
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
      appendChild(x) {
        appended.push(x);
      }
    });
  }
  return elements.get(id);
}

const ls = new Map();
globalThis.window = globalThis;
globalThis.localStorage = { getItem: (k) => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)) };
globalThis.document = {
  getElementById: el,
  querySelectorAll: () => [],
  addEventListener() {},
  createElement: () => el("tmp" + Math.random()),
  visibilityState: "visible",
  readyState: "complete",
  body: el("body"),
  documentElement: el("html")
};
globalThis.scrollTo = () => {};
globalThis.addEventListener = () => {};
globalThis.location = { hash: "", href: "https://demo.test/valorant-store-tracker/", origin: "https://demo.test", protocol: "https:" };
globalThis.history = { replaceState(a, b, h) { location.hash = h; } };
globalThis.confirm = () => true;
Object.defineProperty(globalThis, "navigator", { value: { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", platform: "iPhone", clipboard: { readText: async () => "" } }, configurable: true });
globalThis.setInterval = () => 0;

const TIERS = [
  ["12683d76-48d7-84a3-4e09-6985794f0445", "Select", "精選"],
  ["0cebb8be-46d7-c12a-d306-e9907bfc5a25", "Deluxe", "豪華"],
  ["60bca009-4182-7998-dee7-b8a2558dc369", "Premium", "尊爵"],
  ["e046854e-406c-37f4-6607-19a9ba8426fc", "Exclusive", "獨家"],
  ["411e4a55-4e59-7757-41f0-86a53f101bb5", "Ultra", "極致"]
];
const WEAPONS = [["Phantom", "幻象", "Rifle"], ["Vandal", "暴徒", "Rifle"], ["Operator", "間諜", "Sniper"], ["Spectre", "狂怒", "SMG"], ["Sheriff", "神射", "Sidearm"], ["Melee", "近戰武器", "Melee"]];
const uid = (a, b, c) => [a, b, c].map((n) => String(n).padStart(4, "0")).join("") + "-0000-4000-8000-" + String(a * 10000 + b * 100 + c).padStart(12, "0");

function weapons(lang) {
  return WEAPONS.map(([en, zh, cat], wi) => ({
    uuid: uid(1, wi, 0),
    displayName: lang === "zh-TW" ? zh : en,
    category: "EEquippableCategory::" + cat,
    skins: [0, 1, 2, 3, 4, 5].map((si) => ({
      uuid: uid(2, wi, si),
      displayName: si === 0 ? (lang === "zh-TW" ? "標準" : "Standard") : (lang === "zh-TW" ? "系列" + si + " " + zh : "Series " + si + " " + en),
      contentTierUuid: si === 0 ? null : TIERS[(wi + si) % 5][0],
      displayIcon: si === 0 ? null : "https://media.valorant-api.com/s" + wi + si + ".png",
      levels: [{ uuid: uid(3, wi, si), displayIcon: "https://media.valorant-api.com/l" + wi + si + ".png" }],
      chromas: []
    }))
  }));
}

const AGENTS = ["捷風", "瑟符", "斯凱", "奧門", "芮娜", "幽影", "蕾茲", "賽諾瓦", "KAY/O", "海神", "夜戮", "史黛菈"].map((n, i) => ({ uuid: uid(4, i, 0), displayName: n, displayIconSmall: "https://media.valorant-api.com/a" + i + ".png" }));
const MAPS = (lang) => ["Ascent", "Bind", "Haven", "Split", "Lotus"].map((n, i) => ({ uuid: uid(5, i, 0), displayName: lang === "zh-TW" ? "地圖" + i : n, tacticalDescription: "A/B Sites", listViewIcon: "https://media.valorant-api.com/m" + i + ".png", displayIcon: "x" })).concat([{ uuid: uid(5, 9, 0), displayName: "The Range", tacticalDescription: null, listViewIcon: "r" }]);
const COMP = [{ tiers: Array.from({ length: 28 }, (_, i) => ({ tier: i, tierName: i < 3 ? "未分級" : "段位 " + i, color: "ffffffff", smallIcon: "https://media.valorant-api.com/t" + i + ".png", largeIcon: "https://media.valorant-api.com/T" + i + ".png" })) }];

const vaCalls = [];
function json(body, status) {
  return new Response(JSON.stringify(body), { status: status || 200, headers: { "Content-Type": "application/json" } });
}
globalThis.fetch = async (input) => {
  const url = new URL(String(input));
  if (url.host !== "valorant-api.com") throw new Error("demo 不應該連到 " + url.href);
  vaCalls.push(url.pathname);
  const lang = url.searchParams.get("language");
  const p = url.pathname;
  if (p === "/v1/version") return json({ data: { version: "11.11", riotClientBuild: "1", riotClientVersion: "r" } });
  if (p === "/v1/weapons") return json({ data: weapons(lang) });
  if (p === "/v1/contenttiers") return json({ data: TIERS.map(([u, dev, zh], i) => ({ uuid: u, devName: dev, displayName: lang === "zh-TW" ? zh : dev, highlightColor: "f5955b80", displayIcon: "https://media.valorant-api.com/tier" + i + ".png", rank: i })) });
  if (p === "/v1/currencies") return json({ data: [{ uuid: "85ad13f7-3d1b-5128-9eb2-7cd8ee0b5741", displayIcon: "https://media.valorant-api.com/vp.png" }, { uuid: "e59aa87c-4cbf-517a-5983-6e81511be9b7", displayIcon: "https://media.valorant-api.com/rad.png" }, { uuid: "85ca954a-41f2-ce94-9b45-8ca3dd39a00d", displayIcon: "https://media.valorant-api.com/kc.png" }] });
  if (p === "/v1/bundles") return json({ data: [1, 2, 3].map((i) => ({ uuid: uid(6, i, 0), displayName: "系列" + i, displayNameSubText: null, description: "系列" + i, extraDescription: "第 " + i + " 套組合。", displayIcon: "https://media.valorant-api.com/b" + i + ".png", displayIcon2: "https://media.valorant-api.com/bb" + i + ".png" })) });
  if (p === "/v1/buddies") return json({ data: [1, 2, 3].map((i) => ({ uuid: uid(7, i, 0), displayName: "系列" + i + " 吊飾", displayIcon: "https://media.valorant-api.com/bd" + i + ".png", levels: [{ uuid: uid(7, i, 1) }] })) });
  if (p === "/v1/sprays") return json({ data: [1, 2, 3].map((i) => ({ uuid: uid(8, i, 0), displayName: "系列" + i + " 噴漆", displayIcon: "https://media.valorant-api.com/sp" + i + ".png", fullTransparentIcon: null })) });
  if (p === "/v1/playercards") return json({ data: [1, 2, 3].map((i) => ({ uuid: uid(9, i, 0), displayName: "系列" + i + " 卡面", wideArt: "https://media.valorant-api.com/cw" + i + ".png" })) });
  if (p.startsWith("/v1/weapons/skins/")) {
    const id = p.split("/").pop();
    const w = weapons("zh-TW").flatMap((x) => x.skins).find((x) => x.uuid === id);
    if (!w) return json({ status: 404 }, 404);
    return json({ data: { ...w, chromas: [{ uuid: id + "c", displayName: w.displayName, fullRender: "https://media.valorant-api.com/fr.png", swatch: "https://media.valorant-api.com/sw.png" }], levels: [{ uuid: w.levels[0].uuid, displayName: w.displayName, levelItem: null, streamedVideo: null }, { uuid: id + "l2", displayName: w.displayName + " 等級 2", levelItem: "EEquippableSkinLevelItem::VFX", streamedVideo: "https://media.valorant-api.com/v.mp4" }] } });
  }
  if (p === "/v1/agents") return json({ data: AGENTS });
  if (p === "/v1/maps") return json({ data: MAPS(lang) });
  if (p === "/v1/competitivetiers") return json({ data: COMP });
  return json({ status: 404 }, 404);
};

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

function htmlOk(html, name) {
  assert.ok(html.length > 50, name + " 沒有內容");
  assert.ok(!html.includes("undefined"), name + " 出現 undefined");
  assert.ok(!html.includes("NaN"), name + " 出現 NaN");
  assert.ok(!html.includes("[object Object]"), name + " 出現 [object Object]");
}

const root = new URL("..", import.meta.url);
const dist = new URL("../dist-demo-test/", import.meta.url);

await step("打包展示版：路徑改成相對、注入假資料腳本", async () => {
  execFileSync(process.execPath, [fileURLToPath(new URL("../demo/build.mjs", import.meta.url)), "dist-demo-test"], { env: { ...process.env, GITHUB_REPOSITORY: "someone/valorant-store-tracker" }, stdio: "pipe" });
  const html = readFileSync(new URL("index.html", dist), "utf8");
  assert.doesNotMatch(html, /(href|src)="\/(?!\/)/);
  assert.doesNotMatch(html, /noindex/);
  const iDemo = html.indexOf("./demo-api.js");
  const iApp = html.indexOf("./app.js");
  assert.ok(iDemo > 0 && iDemo < iApp, "假資料腳本要在 app.js 之前");
  assert.match(html, /https:\/\/github\.com\/someone\/valorant-store-tracker/);
  assert.ok(!existsSync(new URL("sw.js", dist)), "展示版不放 service worker");
  assert.ok(!existsSync(new URL("_headers", dist)));
  assert.ok(existsSync(new URL(".nojekyll", dist)));
  const manifest = JSON.parse(readFileSync(new URL("manifest.webmanifest", dist), "utf8"));
  assert.equal(manifest.start_url, "./#home");
  assert.ok(manifest.icons.every((i) => !i.src.startsWith("/")));
});

runInThisContext(readFileSync(new URL("demo-api.js", dist), "utf8"));
const demo = globalThis.__vsDemo;
const call = async (path, init) => {
  const r = await fetch(path, init);
  return { status: r.status, data: await r.json() };
};

await step("假資料 API：商店、夜市、歷史都用真的造型編號", async () => {
  assert.equal(globalThis.VS_DEMO, true);
  const levels = new Set(weapons("zh-TW").flatMap((w) => w.category.includes("Melee") ? [] : w.skins.filter((s) => s.contentTierUuid).map((s) => s.levels[0].uuid)));
  const me = await call("/api/me");
  assert.equal(me.data.riot.gameName, "DemoPlayer");
  const st = (await call("/api/store")).data.store;
  assert.equal(st.daily.length, 4);
  assert.ok(st.daily.every((o) => levels.has(o.id) && [875, 1275, 1775, 2175, 2475].includes(o.cost)));
  assert.equal(new Set(st.daily.map((o) => o.id)).size, 4);
  assert.ok(st.dailyEnds > Date.now() && st.dailyEnds - Date.now() <= 86400000);
  assert.equal(new Date(st.dailyEnds).getUTCHours(), 0);
  assert.equal(st.day, demo.dayKey(st.dailyEnds));
  const again = (await call("/api/store")).data.store;
  assert.deepEqual(again.daily, st.daily, "同一天重新整理要一樣");
  const h = (await call("/api/history?limit=120")).data.days;
  assert.equal(h.length, 60);
  assert.equal(h[0].day, st.day);
  assert.notDeepEqual(h[1].daily, h[0].daily);
  assert.ok(h.some((d) => d.night) && h.some((d) => !d.night));
  for (const d of h) {
    if (!d.night) continue;
    assert.equal(d.night.length, 6);
    for (const n of d.night) {
      assert.ok(levels.has(n.id));
      assert.ok(n.pct >= 14 && n.pct <= 49);
      assert.equal(n.final, Math.round(n.cost * (1 - n.pct / 100)));
    }
    assert.ok(d.nightEnds >= d.dailyEnds);
  }
});

await step("假資料 API：錢包、組合包、配件、收藏、牌位走勢", async () => {
  const levels = new Set(weapons("zh-TW").flatMap((w) => w.category.includes("Melee") ? [] : w.skins.filter((s) => s.contentTierUuid).map((s) => s.levels[0].uuid)));
  const x = (await call("/api/store")).data.extras;
  assert.ok(x.wallet.vp >= 1200 && x.wallet.vp <= 9800);
  assert.ok(x.wallet.kc >= 2000);
  assert.equal(x.bundles.length, 1);
  const b = x.bundles[0];
  assert.match(b.meta.name, /^系列\d$/);
  assert.ok(b.ends > Date.now());
  const skinItems = b.items.filter((i) => i.type === "skin");
  assert.ok(skinItems.length >= 3);
  assert.ok(skinItems.every((i) => levels.has(i.id) && i.final < i.base));
  assert.ok(b.items.some((i) => i.type === "buddy" && i.final === 0 && i.meta.name.startsWith(b.meta.name)));
  assert.equal(b.final, b.items.reduce((a, i) => a + i.final, 0));
  assert.ok(x.accessory.offers.length >= 3 && x.accessory.offers.every((o) => o.kc > 0 && o.meta.name));
  const again = (await call("/api/store")).data.extras;
  assert.deepEqual(again.bundles, x.bundles, "同一週組合包要一樣");
  const owned = (await call("/api/collection")).data.owned;
  assert.ok(owned.length >= 20 && owned.every((id) => levels.has(id)));
  const st = (await call("/api/store")).data.store;
  assert.ok(owned.includes(st.daily[2].id), "今天商店要有一把已擁有");
  const hist = (await call("/api/henrik?" + new URLSearchParams({ kind: "mmrhistory", name: "Nova", tag: "TW1", region: "ap" }))).data.data.history;
  const mmr = (await call("/api/henrik?" + new URLSearchParams({ kind: "mmr", name: "Nova", tag: "TW1", region: "ap" }))).data.data;
  assert.equal(hist.length, 12);
  assert.equal(hist[0].tier.id, mmr.current.tier.id);
  assert.equal(hist[0].rr, mmr.current.rr);
  assert.equal(hist[0].last_change, mmr.current.last_change);
  assert.ok(hist.every((h) => h.rr >= 0 && h.rr < 100));
});

await step("假資料 API：願望清單存在瀏覽器，設定類操作一律擋下", async () => {
  const w = (await call("/api/wishlist")).data.items;
  assert.ok(w.length >= 3);
  const st = (await call("/api/store")).data.store;
  assert.ok(w.some((x) => x.id === st.daily[1].id), "預設願望清單要有一件今天的商店造型");
  await call("/api/wishlist", { method: "POST", body: JSON.stringify({ id: "lv-x", skin: "sk-x", nameZh: "新造型" }) });
  assert.ok(JSON.parse(ls.get("vs-demo-wish")).some((x) => x.id === "lv-x"));
  await call("/api/wishlist/lv-x", { method: "DELETE" });
  assert.ok(!JSON.parse(ls.get("vs-demo-wish")).some((x) => x.id === "lv-x"));
  for (const p of ["/api/riot/link", "/api/riot/unlink", "/api/riot/cookie", "/api/push/key", "/api/push/subscribe", "/api/push/test"]) {
    const r = await call(p, { method: "POST", body: "{}" });
    assert.equal(r.status, 403, p);
    assert.match(r.data.error, /展示版/);
  }
});

await step("假資料 API：玩家查詢固定、合理", async () => {
  const q = (kind, extra) => call("/api/henrik?" + new URLSearchParams({ kind, name: "Nova", tag: "TW1", region: "ap", ...(extra || {}) }));
  const acc = (await q("account")).data.data;
  assert.equal(acc.name, "Nova");
  const acc2 = (await q("account")).data.data;
  assert.deepEqual(acc, acc2);
  const mmr = (await q("mmr")).data.data;
  assert.ok(mmr.current.tier.id >= 9 && mmr.current.tier.id <= 24);
  assert.ok(mmr.peak.tier.id >= mmr.current.tier.id);
  const m = (await q("matches")).data.data;
  assert.equal(m.length, 10);
  const mapIds = new Set(MAPS("en-US").filter((x) => x.tacticalDescription).map((x) => x.uuid));
  for (const x of m) {
    assert.equal(x.players.length, 10);
    assert.ok(mapIds.has(x.metadata.map.id));
    assert.equal(new Set(x.players.map((p) => p.agent.id)).size, 10);
    const me = x.players.find((p) => p.puuid === acc.puuid);
    assert.ok(me);
    const red = x.teams.find((t) => t.team_id === "Red");
    const target = x.metadata.queue.id === "swiftplay" ? 5 : 13;
    assert.equal(Math.max(red.rounds.won, red.rounds.lost), target);
    assert.equal(red.won, red.rounds.won === target);
  }
  for (let i = 1; i < m.length; i++) assert.ok(new Date(m[i].metadata.started_at) < new Date(m[i - 1].metadata.started_at));
  const more = (await q("matches", { start: "10" })).data.data;
  assert.equal(more.length, 10);
  assert.ok(new Date(more[0].metadata.started_at) < new Date(m[9].metadata.started_at));
  const comp = (await q("matches", { mode: "competitive" })).data.data;
  assert.ok(comp.every((x) => x.metadata.queue.id === "competitive"));
  assert.equal((await q("matches", { start: "30" })).data.data.length, 0);
});

const src = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const tmp = new URL("./.demo-app-under-test.mjs", import.meta.url);
writeFileSync(tmp, src.replace(/\nboot\(\);\s*$/, "\nglobalThis.__app = { state, go2, boot, lookupPlayer, addWish, removeWish, skinOf, searchSkins, doSync, renderLogin, openDetail, closeDetail };\n"));
await import(tmp.href);
const app = globalThis.__app;
const view = el("view");
const tick = () => new Promise((r) => setTimeout(r, 30));

await step("真正的介面跑在展示資料上：首頁、商店與夜市", async () => {
  await app.boot();
  await tick();
  htmlOk(view.innerHTML, "首頁");
  assert.match(view.innerHTML, /錢包。/);
  assert.match(view.innerHTML, /你的收藏。/);
  assert.match(view.innerHTML, /系列\d/);
  await new Promise((r) => setTimeout(r, 900));
  assert.match(el("me-card").innerHTML, /me-rank/, "自己的段位卡要出現");
  assert.match(el("me-card").innerHTML, /等級 \d+/);
  assert.match(el("me-card").innerHTML, /rr-trend/, "牌位走勢要出現");
  htmlOk(el("me-card").innerHTML, "段位卡");
  app.go2("store");
  await tick();
  htmlOk(view.innerHTML, "商店");
  assert.equal((view.innerHTML.match(/<article class="skin/g) || []).length, 4);
  assert.match(view.innerHTML, /class="skin feature/);
  assert.match(view.innerHTML, /精選組合包/);
  assert.match(view.innerHTML, /配件商店。/);
  assert.match(view.innerHTML, /已擁有/);
  assert.match(view.innerHTML, /★ 願望清單/);
  assert.doesNotMatch(view.innerHTML, /加到主畫面，當 App 用/);
  app.go2("night");
  htmlOk(view.innerHTML, "夜市");
  const st = (await call("/api/store")).data.store;
  assert.ok(st.night, "展示版今天一定要有夜市");
  assert.equal((view.innerHTML.match(/<article class="skin/g) || []).length, 6);
  assert.match(view.innerHTML, /-\d+%/);
});

await step("真正的介面跑在展示資料上：細節與收藏", async () => {
  const st = (await call("/api/store")).data.store;
  app.openDetail(st.daily[0].id);
  await tick();
  await tick();
  const sheet = el("sheet");
  assert.equal(sheet.hidden, false);
  htmlOk(sheet.innerHTML, "細節");
  assert.match(sheet.innerHTML, /data-video/);
  app.closeDetail();
  await tick();
  app.go2("owned");
  await tick();
  await tick();
  htmlOk(view.innerHTML, "收藏");
  assert.match(view.innerHTML, /\d+ 款造型/);
  assert.match(view.innerHTML, /id="own-grid"/);
});

await step("真正的介面跑在展示資料上：願望、歷史、玩家、設定", async () => {
  app.go2("wish");
  htmlOk(view.innerHTML, "願望");
  assert.doesNotMatch(view.innerHTML, /還沒開啟通知/);
  app.go2("history");
  await tick();
  htmlOk(view.innerHTML, "歷史");
  assert.match(view.innerHTML, /週/);
  assert.match(view.innerHTML, /記錄了 60 天/);
  app.go2("player");
  await app.lookupPlayer({ name: "Nova", tag: "TW1", region: "ap", mode: "" });
  await tick();
  const html = el("presult").innerHTML;
  htmlOk(html, "玩家結果");
  assert.match(html, /段位 \d+/);
  assert.match(html, /RR/);
  assert.match(html, /勝利|落敗/);
  assert.match(html, /載入更多/);
  assert.match(html, /勝率/);
  assert.match(html, /常用特務/);
  app.go2("settings");
  htmlOk(view.innerHTML, "設定");
  assert.ok(!vaCalls.some((p) => p.startsWith("/api")), "不能打到後端");
});

await step("展示版標籤會掛上去", async () => {
  assert.ok(appended.some((x) => x.className === "demo-badge" && /DEMO/.test(x.innerHTML) && /Riot Games 無關/.test(x.innerHTML)));
});

rmSync(tmp, { force: true });
rmSync(dist, { recursive: true, force: true });
void root;
console.log(out.join("\n"));
