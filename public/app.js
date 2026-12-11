const VIEW = document.getElementById("view");
const TOAST = document.getElementById("toast");
const SHEET = document.getElementById("sheet");
const CAT_KEY = "vs-cat-v2";
const PCAT_KEY = "vs-pcat-v1";
const RECENT_KEY = "vs-recent-players";
const VA = "https://valorant-api.com";
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const STANDALONE = navigator.standalone === true || (typeof matchMedia === "function" && matchMedia("(display-mode: standalone)").matches);
const INSTALL_KEY = "vs-install-hint";
const SELF_KEY = "vs-self-v2";
const NIGHT_KEY = "vs-night-seen";
const DAY_MS = 86400000;
const DEMO = typeof window !== "undefined" && window.VS_DEMO === true;
const CUR = { vp: "85ad13f7-3d1b-5128-9eb2-7cd8ee0b5741", rad: "e59aa87c-4cbf-517a-5983-6e81511be9b7", kc: "85ca954a-41f2-ce94-9b45-8ca3dd39a00d" };
const TIER_PRICE = { Select: 875, Deluxe: 1275, Premium: 1775, Exclusive: 2175, Ultra: 2475 };
const TIER_ORDER = ["Ultra", "Exclusive", "Premium", "Deluxe", "Select"];
const ITEM_LABEL = { skin: "造型", chroma: "配色", buddy: "吊飾", spray: "噴漆", card: "玩家卡片", title: "稱號", flex: "手勢", agent: "特務", currency: "點數", other: "物品" };
const LEVEL_LABEL = { VFX: "特效", Animation: "動畫", Finisher: "終結特效", SoundEffects: "音效", KillCounter: "擊殺計數", InspectAndKill: "檢視與擊殺", KillBanner: "擊殺橫幅", TopFrag: "頂尖表現", Transformation: "變形", HeartbeatAndMapSensor: "心跳感應", Randomizer: "隨機外觀", Fishbowl: "特殊效果" };
if (IOS) document.documentElement.classList.add("is-ios");

const ICONS = {
  home: "<svg viewBox=\"0 0 24 24\"><path d=\"M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19v-8.5Z\"/></svg>",
  store: "<svg viewBox=\"0 0 24 24\"><path d=\"M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z\"/><path d=\"M9 8V6.5a3 3 0 0 1 6 0V8\"/></svg>",
  night: "<svg viewBox=\"0 0 24 24\"><path d=\"M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z\"/></svg>",
  owned: "<svg viewBox=\"0 0 24 24\"><rect x=\"3.5\" y=\"4\" width=\"7\" height=\"7\" rx=\"1.6\"/><rect x=\"13.5\" y=\"4\" width=\"7\" height=\"7\" rx=\"1.6\"/><rect x=\"3.5\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.6\"/><rect x=\"13.5\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.6\"/></svg>",
  wish: "<svg viewBox=\"0 0 24 24\"><path d=\"m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z\"/></svg>",
  player: "<svg viewBox=\"0 0 24 24\"><circle cx=\"11\" cy=\"8\" r=\"4\"/><path d=\"M3.5 20c.8-3.5 3.8-5.5 7.5-5.5 1.3 0 2.5.2 3.5.7\"/><circle cx=\"18\" cy=\"17\" r=\"2.6\"/><path d=\"m20 19 1.8 1.8\"/></svg>",
  sync: "<svg viewBox=\"0 0 24 24\"><path d=\"M20 11a8 8 0 0 0-14.5-4.5L4 8\"/><path d=\"M4 4v4h4\"/><path d=\"M4 13a8 8 0 0 0 14.5 4.5L20 16\"/><path d=\"M20 20v-4h-4\"/></svg>",
  search: "<svg viewBox=\"0 0 24 24\"><circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"m20 20-4.3-4.3\"/></svg>",
  ext: "<svg viewBox=\"0 0 24 24\"><path d=\"M14 4h6v6\"/><path d=\"M20 4 11 13\"/><path d=\"M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4\"/></svg>",
  share: "<svg viewBox=\"0 0 24 24\"><path d=\"M12 3v12\"/><path d=\"m7.5 7.5 4.5-4.5 4.5 4.5\"/><path d=\"M7 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1\"/></svg>",
  paste: "<svg viewBox=\"0 0 24 24\"><rect x=\"6\" y=\"4\" width=\"12\" height=\"17\" rx=\"2\"/><path d=\"M9 4.5V3h6v1.5\"/><path d=\"M9 11h6M9 15h4\"/></svg>",
  play: "<svg viewBox=\"0 0 24 24\"><path d=\"M8 5.5v13l11-6.5-11-6.5Z\"/></svg>",
  close: "<svg viewBox=\"0 0 24 24\"><path d=\"M6 6l12 12M18 6 6 18\"/></svg>"
};

const TABS = [
  { id: "home", name: "首頁" },
  { id: "store", name: "商店" },
  { id: "night", name: "夜市" },
  { id: "owned", name: "收藏" },
  { id: "player", name: "玩家" }
];
const VIEWS = ["home", "store", "night", "owned", "wish", "history", "player", "settings", "relink"];
const NAV_OF = { wish: "owned", history: "owned", relink: "settings" };

const QUEUES = {
  competitive: "競技", unrated: "一般", swiftplay: "超激進戰", spikerush: "輻能搶攻", deathmatch: "死鬥",
  teamdeathmatch: "團隊死鬥", premier: "Premier", ggteam: "升級戰", onefa: "複製戰", custom: "自訂", newmap: "新地圖", snowball: "打雪仗"
};

const state = {
  me: null,
  store: null,
  lastNight: null,
  extras: null,
  wish: [],
  cat: null,
  pcat: null,
  view: "home",
  syncing: false,
  player: null,
  self: null,
  hist: null,
  owned: undefined,
  ownedAt: null,
  detail: null
};

function esc(v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c]);
}

function toast(msg, err) {
  TOAST.textContent = msg;
  TOAST.classList.toggle("err", !!err);
  TOAST.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => TOAST.classList.remove("show"), err ? 4200 : 2400);
}

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function api(path, opts) {
  const o = opts || {};
  const init = { method: o.method || "GET", credentials: "same-origin", headers: { "X-VS": "1" } };
  if (o.body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(o.body);
  }
  let res;
  try {
    res = await fetch(path, init);
  } catch {
    throw new ApiError(0, "network", "網路連線有問題，稍後再試。");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== "/api/login") {
    renderLogin();
    throw new ApiError(401, "unauthorized", "請先登入。");
  }
  if (!res.ok || data.ok === false) throw new ApiError(res.status, data.code || "error", data.error || "發生錯誤（" + res.status + "）");
  return data;
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function countdown(ms) {
  if (ms <= 0) return "00:00:00";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return (d ? d + "天 " : "") + pad(h) + ":" + pad(m) + ":" + pad(sec);
}

function clock(ts) {
  const d = new Date(ts);
  return (d.getMonth() + 1) + "/" + d.getDate() + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
}

function ago(ts) {
  const diff = Date.now() - ts;
  const m = Math.round(diff / 60000);
  if (m < 1) return "剛剛";
  if (m < 60) return m + " 分鐘前";
  const h = Math.round(m / 60);
  if (h < 24) return h + " 小時前";
  const d = Math.round(h / 24);
  if (d < 30) return d + " 天前";
  return clock(ts);
}

const WEEK = ["日", "一", "二", "三", "四", "五", "六"];
function dayLabel(day) {
  const d = new Date(day + "T00:00:00Z");
  return { date: (d.getUTCMonth() + 1) + "/" + d.getUTCDate(), week: "週" + WEEK[d.getUTCDay()] };
}

async function vaData(path, lang) {
  const q = new URLSearchParams();
  if (lang) q.set("language", lang);
  if (path === "/v1/agents") q.set("isPlayableCharacter", "true");
  const qs = q.toString();
  try {
    const r = await fetch(VA + path + (qs ? "?" + qs : ""));
    if (r.ok) return (await r.json()).data;
  } catch {
  }
  const p = new URLSearchParams({ p: path });
  if (lang) p.set("language", lang);
  const r = await fetch("/api/va?" + p.toString(), { credentials: "same-origin" });
  if (!r.ok) throw new Error("讀不到遊戲資料（" + r.status + "）");
  return (await r.json()).data;
}

function readCache(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

function writeCache(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
  }
}

function fmt(n) {
  const v = Math.round(Number(n) || 0);
  return v >= 10000 ? v.toLocaleString("en-US") : String(v);
}

function setView(html) {
  VIEW.innerHTML = html;
  reveal();
}

let revealObs = null;
function reveal() {
  const items = Array.from(VIEW.querySelectorAll(".rv:not(.in)"));
  if (!items.length) return;
  if (typeof IntersectionObserver !== "function") {
    items.forEach((x) => x.classList.add("in"));
    return;
  }
  if (!revealObs) {
    revealObs = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          revealObs.unobserve(en.target);
        }
      }
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.01 });
  }
  items.forEach((x) => revealObs.observe(x));
}

setInterval(() => {
  document.querySelectorAll("[data-day-ends]").forEach((el) => {
    const left = Number(el.dataset.dayEnds) - Date.now();
    el.style.width = Math.max(0, Math.min(100, 100 - (left / DAY_MS) * 100)).toFixed(2) + "%";
  });
  document.querySelectorAll("[data-ends]").forEach((el) => {
    const left = Number(el.dataset.ends) - Date.now();
    el.textContent = countdown(left);
    if (left <= 0 && !el.dataset.done) {
      el.dataset.done = "1";
      if (state.view === "store" || state.view === "night" || state.view === "home") setTimeout(() => refreshStore(true), 4000);
    }
  });
}, 1000);

function dayFill(ends) {
  return Math.max(0, Math.min(100, 100 - ((ends - Date.now()) / DAY_MS) * 100)).toFixed(2);
}

async function gameVersion() {
  const v = await vaData("/v1/version");
  return v.version + "|" + v.riotClientBuild;
}

async function loadCatalog() {
  const cached = readCache(CAT_KEY);
  if (cached && Date.now() - cached.at < 12 * 3600 * 1000) return cached;
  let version = null;
  try {
    version = await gameVersion();
  } catch {
    if (cached) return cached;
  }
  if (cached && cached.v === version) {
    cached.at = Date.now();
    writeCache(CAT_KEY, cached);
    return cached;
  }
  const [wz, we, tiers, cur] = await Promise.all([
    vaData("/v1/weapons", "zh-TW"),
    vaData("/v1/weapons", "en-US"),
    vaData("/v1/contenttiers", "zh-TW"),
    vaData("/v1/currencies", "zh-TW").catch(() => [])
  ]);
  const en = new Map();
  for (const w of we) for (const s of w.skins || []) en.set(s.uuid, [s.displayName, w.displayName]);
  const skins = [];
  const lv = {};
  for (const w of wz) {
    for (const s of w.skins || []) {
      if (!s.contentTierUuid) continue;
      const e = en.get(s.uuid) || ["", ""];
      const icon = (s.levels && s.levels[0] && s.levels[0].displayIcon) || s.displayIcon || (s.chromas && s.chromas[0] && (s.chromas[0].fullRender || s.chromas[0].displayIcon)) || "";
      const idx = skins.push([s.uuid, s.displayName, e[0], w.displayName, e[1], s.contentTierUuid, icon]) - 1;
      lv[s.uuid] = idx;
      for (const l of s.levels || []) lv[l.uuid] = idx;
      for (const c of s.chromas || []) lv[c.uuid] = idx;
    }
  }
  const tmap = {};
  for (const t of tiers) tmap[t.uuid] = [t.displayName, t.devName, "#" + String(t.highlightColor || "8d99a5").slice(0, 6), t.displayIcon, t.rank];
  const icon = (id) => {
    const c = (cur || []).find((x) => x.uuid === id);
    return c ? c.displayIcon || "" : "";
  };
  const cat = { v: version, at: Date.now(), skins, lv, tiers: tmap, vp: icon(CUR.vp), rad: icon(CUR.rad), kc: icon(CUR.kc) };
  writeCache(CAT_KEY, cat);
  return cat;
}

async function ensureCat() {
  if (state.cat) return state.cat;
  state.cat = await loadCatalog();
  return state.cat;
}

function skinOf(id) {
  const cat = state.cat;
  const key = String(id || "").toLowerCase();
  const idx = cat && cat.lv[key];
  if (idx === undefined || idx === null) return { id: key, uuid: key, zh: "未知造型", en: key.slice(0, 8), wzh: "", wen: "", tier: null, icon: "", known: false };
  const s = cat.skins[idx];
  const t = cat.tiers[s[5]] || null;
  return { id: key, uuid: s[0], zh: s[1], en: s[2], wzh: s[3], wen: s[4], tierId: s[5], tier: t ? { zh: t[0], en: t[1], color: t[2], icon: t[3] } : null, icon: s[6], known: true };
}

function curIcon(kind, cls) {
  const src = state.cat && state.cat[kind];
  const alt = kind === "vp" ? "VP" : kind === "rad" ? "RP" : "KC";
  return src ? "<img class=\"" + (cls || "vp") + "\" src=\"" + esc(src) + "\" alt=\"" + alt + "\">" : "<span class=\"cur-txt\">" + alt + "</span>";
}

function vpIcon() {
  return curIcon("vp", "vp");
}

function tierPrice(s) {
  const base = s.tier ? TIER_PRICE[s.tier.en] || 0 : 0;
  return /melee/i.test(s.wen || "") ? base * 2 : base;
}

function wishIdsOf(skin) {
  const cat = state.cat;
  if (!cat) return [skin.id];
  const out = [];
  for (const [k, v] of Object.entries(cat.lv)) if (cat.skins[v][0] === skin.uuid) out.push(k);
  return out;
}

function wishedSkin(skin) {
  return state.wish.some((w) => w.id === skin.id || w.skin_uuid === skin.uuid);
}

function ownedSet() {
  if (!Array.isArray(state.owned)) return null;
  if (state.ownedSetSrc === state.owned) return state.ownedSetCache;
  const set = new Set();
  for (const id of state.owned) {
    const s = skinOf(id);
    if (s.known) set.add(s.uuid);
  }
  state.ownedSetSrc = state.owned;
  state.ownedSetCache = set;
  return set;
}

function ownedSkin(skin) {
  const set = ownedSet();
  return !!(set && set.has(skin.uuid));
}

async function loadOwned(force) {
  if (state.owned !== undefined && !force) return state.owned;
  try {
    const r = await api("/api/collection");
    state.owned = r.owned;
    state.ownedAt = r.ownedAt;
  } catch {
    state.owned = null;
  }
  return state.owned;
}

function ownedSkins() {
  const set = ownedSet();
  if (!set || !state.cat) return [];
  const out = [];
  for (const uuid of set) out.push(skinOf(uuid));
  const rank = (s) => (s.tier ? TIER_ORDER.indexOf(s.tier.en) : 9);
  return out.sort((a, b) => rank(a) - rank(b) || a.wzh.localeCompare(b.wzh) || a.zh.localeCompare(b.zh));
}

async function loadHist(force) {
  if (state.hist && !force) return state.hist;
  state.hist = (await api("/api/history?limit=365")).days || [];
  state.seenCache = null;
  return state.hist;
}

function seenMap() {
  if (!state.hist) return null;
  if (state.seenCache) return state.seenCache;
  const map = new Map();
  const bump = (id, day, kind) => {
    const s = skinOf(id);
    const key = s.known ? s.uuid : s.id;
    const v = map.get(key) || { n: 0, night: 0, last: "", lastKind: "" };
    if (kind === "night") v.night++;
    else v.n++;
    if (!v.last || day > v.last) {
      v.last = day;
      v.lastKind = kind;
    }
    map.set(key, v);
  };
  for (const d of state.hist) {
    for (const o of d.daily || []) bump(o.id, d.day, "daily");
    for (const o of d.night || []) bump(o.id, d.day, "night");
  }
  state.seenCache = map;
  return map;
}

function seenOf(skin) {
  const m = seenMap();
  return m ? m.get(skin.known ? skin.uuid : skin.id) || { n: 0, night: 0, last: "", lastKind: "" } : null;
}

function seenText(skin) {
  const v = seenOf(skin);
  if (!v) return "";
  if (!v.n && !v.night) return "紀錄裡還沒出現過";
  const parts = [];
  if (v.n) parts.push("每日商店 " + v.n + " 次");
  if (v.night) parts.push("夜市 " + v.night + " 次");
  return parts.join("、") + " · 上次 " + dayLabel(v.last).date;
}

function storeNeedsSync() {
  const s = state.store;
  return !s || s.dailyEnds <= Date.now();
}

function canSync() {
  const r = state.me && state.me.riot;
  return r && r.linked && (r.tokenValid || r.autoSync);
}

async function doSync(silent) {
  if (state.syncing) return;
  state.syncing = true;
  renderIfStore();
  try {
    const r = await api("/api/sync", { method: "POST" });
    await refreshMe();
    state.store = r.store;
    if (r.store.night) state.lastNight = r.store;
    if (r.store.extras) state.extras = r.store.extras;
    state.hist = null;
    state.owned = undefined;
    if (!silent) toast(r.store.hits && r.store.hits.length ? "同步完成，有願望清單的造型！" : "同步完成");
  } catch (e) {
    if (e.code === "token_expired" || e.code === "cookie_expired") await refreshMe();
    if (!silent || e.code !== "token_expired") toast(e.message, true);
  } finally {
    state.syncing = false;
    updateDots();
    renderIfStore();
  }
}

function renderIfStore() {
  if (state.view === "store") renderStore();
  if (state.view === "night") renderNight();
  if (state.view === "home") renderHome();
}

async function refreshMe() {
  state.me = await api("/api/me");
  return state.me;
}

async function refreshStore(trySync) {
  const r = await api("/api/store");
  state.store = r.store;
  state.lastNight = r.lastNight;
  state.extras = r.extras || null;
  if (trySync && storeNeedsSync() && canSync()) await doSync(true);
  else renderIfStore();
}

async function refreshWish() {
  state.wish = (await api("/api/wishlist")).items;
  updateDots();
}

function nightNow() {
  if (state.store && state.store.night && state.store.nightEnds > Date.now()) return state.store;
  if (state.lastNight && state.lastNight.night && state.lastNight.nightEnds > Date.now()) return state.lastNight;
  return null;
}

function nightSeen(ends) {
  const v = readCache(NIGHT_KEY);
  return v && v.ends === ends && Array.isArray(v.ids) ? v.ids : [];
}

function markSeen(ends, id) {
  const ids = nightSeen(ends);
  if (!ids.includes(id)) ids.push(id);
  writeCache(NIGHT_KEY, { ends, ids });
}

function revealCard(card, ends) {
  if (!card || !card.classList.contains("covered")) return;
  markSeen(ends, card.dataset.skin);
  card.classList.add("flipping");
  card.classList.remove("covered");
  setTimeout(() => {
    card.classList.remove("flipping");
    const c = card.querySelector(".cover");
    if (c) c.remove();
  }, 800);
}

function spark(values, opts) {
  const o = opts || {};
  const v = values.filter((x) => typeof x === "number" && isFinite(x));
  if (v.length < 2) return "";
  const w = 100;
  const h = 32;
  let min = Math.min(...v);
  let max = Math.max(...v);
  if (o.zero) {
    min = Math.min(min, 0);
    max = Math.max(max, 0);
  }
  if (max === min) {
    max += 1;
    min -= 1;
  }
  const pts = v.map((x, i) => [(i / (v.length - 1)) * w, h - 3 - ((x - min) / (max - min)) * (h - 6)]);
  const line = pts.map((p) => p[0].toFixed(2) + "," + p[1].toFixed(2)).join(" ");
  const area = "0," + h + " " + line + " " + w + "," + h;
  const last = pts[pts.length - 1];
  const zero = o.zero ? "<line x1=\"0\" x2=\"100\" y1=\"" + (h - 3 - ((0 - min) / (max - min)) * (h - 6)).toFixed(2) + "\" y2=\"" + (h - 3 - ((0 - min) / (max - min)) * (h - 6)).toFixed(2) + "\" class=\"sp-zero\"/>" : "";
  return "<svg class=\"spark\" viewBox=\"0 0 100 32\" preserveAspectRatio=\"none\" aria-hidden=\"true\">" + zero + "<polygon class=\"sp-area\" points=\"" + area + "\"/><polyline class=\"sp-line\" points=\"" + line + "\"/><circle class=\"sp-dot\" cx=\"" + last[0].toFixed(2) + "\" cy=\"" + last[1].toFixed(2) + "\" r=\"1.6\"/></svg>";
}

function parseRR(data) {
  const list = Array.isArray(data) ? data : data && Array.isArray(data.history) ? data.history : [];
  const out = [];
  for (const x of list) {
    if (!x || typeof x !== "object") continue;
    const tier = x.tier && typeof x.tier === "object" ? Number(x.tier.id) : Number(x.currenttier);
    const rr = x.rr != null ? Number(x.rr) : Number(x.ranking_in_tier);
    const change = x.last_change != null ? Number(x.last_change) : Number(x.mmr_change_to_last_game);
    const elo = Number(x.elo);
    const date = x.date_raw ? Number(x.date_raw) * 1000 : x.date ? new Date(x.date).getTime() : 0;
    if (!isFinite(rr) && !isFinite(elo)) continue;
    out.push({ tier: isFinite(tier) ? tier : 0, rr: isFinite(rr) ? rr : 0, change: isFinite(change) ? change : 0, elo: isFinite(elo) ? elo : null, date: isFinite(date) ? date : 0 });
  }
  if (out.length > 1 && out[0].date && out[out.length - 1].date && out[0].date < out[out.length - 1].date) out.reverse();
  return out.slice(0, 20);
}

function rrTrend(hist) {
  if (!hist || hist.length < 2) return "";
  const series = hist.slice().reverse().map((x) => (x.elo != null ? x.elo : x.rr));
  const net = hist.reduce((a, x) => a + x.change, 0);
  const chips = hist.slice(0, 8).map((x) => "<span class=\"rr-chip " + (x.change >= 0 ? "up" : "down") + "\">" + (x.change >= 0 ? "+" : "") + x.change + "</span>").join("");
  return "<div class=\"rr-trend\"><div class=\"rr-trend-head\"><span>最近 " + hist.length + " 場 RR</span><b class=\"" + (net >= 0 ? "up" : "down") + "\">" + (net >= 0 ? "+" : "") + net + "</b></div>" + spark(series) + "<div class=\"rr-chips\">" + chips + "</div></div>";
}

function linkPanel(compact) {
  const url = state.me ? state.me.authorizeUrl : "#";
  return "<div class=\"panel\" id=\"link-panel\">" +
    "<span class=\"label\">Riot 帳號連結</span>" +
    "<h3>" + (compact ? "重新連結 Riot 帳號" : "連結你的 Riot 帳號") + "</h3>" +
    "<p>密碼只會打在 Riot 官方頁面，這個網站只收登入後的網址。</p>" +
    "<ol class=\"steps\">" +
    "<li><div><b>到 Riot 官方頁面登入</b><p>建議勾選「保持登入」，之後重新連結就不用再打密碼。</p><a class=\"btn\" href=\"" + esc(url) + "\" target=\"_blank\" rel=\"noopener noreferrer\">開啟 Riot 登入 " + ICONS.ext + "</a></div></li>" +
    "<li><div><b>複製跳轉後的網址</b><p class=\"not-ios\">登入完會跳到 playvalorant.com，網址裡有一長串 <code>#access_token=…</code>。把網址列整串複製起來，頁面顯示什麼都不用管。</p>" +
    "<p class=\"only-ios\">登入完會跳到 playvalorant.com，頁面顯示什麼都不用管。點下方的分享按鈕 <span class=\"share\">" + ICONS.share + "</span>，選「拷貝」，再點左上角「完成」回到這裡。</p></div></li>" +
    "<li><div><b>貼在這裡</b><textarea class=\"input\" id=\"link-url\" placeholder=\"https://playvalorant.com/opt_in#access_token=...\" autocomplete=\"off\" spellcheck=\"false\"></textarea>" +
    "<div class=\"row mt\"><button class=\"btn ghost\" type=\"button\" id=\"paste-url\">" + ICONS.paste + "從剪貼簿貼上</button><button class=\"btn\" type=\"button\" id=\"do-link\">連結並同步</button></div></div></li>" +
    "</ol>" +
    "<p class=\"meta only-ios\">如果貼上後說找不到 access_token，改用 Safari 打開這個網站做這一步，連好之後主畫面 App 也會生效。</p>" +
    "<p class=\"meta\">這組登入大約一小時後失效。想讓每天早上 8 點自動同步，連結後到「設定」開啟自動同步。</p>" +
    "</div>";
}

function bindLinkPanel() {
  const paste = document.getElementById("paste-url");
  const go = document.getElementById("do-link");
  const box = document.getElementById("link-url");
  if (!go) return;
  if (paste) paste.onclick = async () => {
    try {
      box.value = (await navigator.clipboard.readText()).trim();
      if (box.value) toast("已貼上");
    } catch {
      toast("瀏覽器不允許讀取剪貼簿，請長按輸入框手動貼上。", true);
    }
  };
  go.onclick = async () => {
    const url = box.value.trim();
    if (!url) return toast("先把登入後的網址貼上。", true);
    go.disabled = true;
    go.innerHTML = "<span class=\"spin\">" + ICONS.sync + "</span>連結中";
    try {
      const r = await api("/api/riot/link", { method: "POST", body: { url } });
      box.value = "";
      state.me.riot = r.riot;
      toast("已連結 " + (r.name || "Riot 帳號") + (r.syncError ? "，但同步失敗：" + r.syncError : ""), !!r.syncError);
      await refreshStore(false);
      go2("home");
    } catch (e) {
      toast(e.message, true);
    } finally {
      go.disabled = false;
      go.textContent = "連結並同步";
    }
  };
}

function installHint() {
  if (DEMO || !IOS || STANDALONE || readCache(INSTALL_KEY)) return "";
  return "<div class=\"banner info install\"><div class=\"grow\"><b>加到主畫面，當 App 用</b><p>在 Safari 點下方的分享按鈕 <span class=\"share\">" + ICONS.share + "</span>，往下選「加入主畫面」。之後從主畫面打開就是全螢幕。</p></div><button class=\"x\" type=\"button\" data-hide-install aria-label=\"關閉\">✕</button></div>";
}

function expiredBanner() {
  const r = state.me.riot;
  if (!r.linked || r.tokenValid || r.autoSync) return "";
  if (!storeNeedsSync()) return "";
  return "<div class=\"banner\"><div class=\"grow\"><b>Riot 登入已過期</b><p>今天的商店還沒同步，重新連結一次就能看到。</p></div><button class=\"btn small\" type=\"button\" data-go=\"relink\">重新連結</button></div>";
}

function cookieBanner() {
  const r = state.me.riot;
  if (!r.linked || !r.autoSync || !r.cookieError) return "";
  return "<div class=\"banner\"><div class=\"grow\"><b>自動同步失效了</b><p>" + esc(r.cookieError) + "</p></div><button class=\"btn small\" type=\"button\" data-go=\"settings\">去設定</button></div>";
}

function searchSkins(q) {
  const cat = state.cat;
  const t = q.trim().toLowerCase();
  if (!t || !cat) return [];
  const words = t.split(/\s+/);
  const out = [];
  for (const s of cat.skins) {
    const hay = (s[1] + " " + s[2] + " " + s[3] + " " + s[4]).toLowerCase();
    if (words.every((w) => hay.includes(w))) out.push(s);
    if (out.length >= 60) break;
  }
  return out;
}

function presentIn(id, uuid) {
  const hits = [];
  const s = state.store;
  const match = (x) => x.id === id || skinOf(x.id).uuid === uuid;
  if (s && s.dailyEnds > Date.now() && s.daily.some(match)) hits.push("每日商店");
  const n = state.store && state.store.night && state.store.nightEnds > Date.now() ? state.store : state.lastNight;
  if (n && n.night && n.nightEnds > Date.now() && n.night.some(match)) hits.push("夜市");
  return hits;
}

function tierTag(s) {
  return s.tier ? "<span class=\"tier\">" + (s.tier.icon ? "<img src=\"" + esc(s.tier.icon) + "\" alt=\"\">" : "") + "<b>" + esc(s.tier.zh) + "</b><em>" + esc(s.tier.en) + "</em></span>" : "<span class=\"tier\"></span>";
}

function skinCard(offer, i, opts) {
  const o = opts || {};
  const s = skinOf(offer.id);
  const wished = wishedSkin(s);
  const owned = ownedSkin(s);
  const color = s.tier ? s.tier.color : "#8d99a5";
  let price;
  if (o.night) price = "<div class=\"price-wrap\"><span class=\"save\">省 " + (offer.cost - offer.final) + "</span><span class=\"price\"><s>" + offer.cost + "</s>" + vpIcon() + offer.final + "</span></div>";
  else price = "<span class=\"price\">" + vpIcon() + offer.cost + "</span>";
  let badges = "";
  if (o.night) badges += "<span class=\"badge red\">-" + offer.pct + "%</span>";
  if (wished) badges += "<span class=\"badge gold\">★ 願望清單</span>";
  if (owned) badges += "<span class=\"badge\">已擁有</span>";
  const cls = "skin" + (o.feature ? " feature" : "") + (o.night ? " ncard" : "") + (wished ? " wish" : "") + (o.covered ? " covered" : "");
  return "<article class=\"" + cls + "\" style=\"--tier:" + esc(color) + ";--i:" + i + "\" data-skin=\"" + esc(s.id) + "\" data-detail=\"" + esc(s.id) + "\">" +
    "<div class=\"skin-top\"><span class=\"weapon\">" + esc(s.wzh) + (s.wen && s.wen !== s.wzh ? " · " + esc(s.wen) : "") + "</span><span class=\"badges\">" + badges + "</span></div>" +
    "<div class=\"skin-art\">" + (s.icon ? "<img class=\"gun\" loading=\"lazy\" src=\"" + esc(s.icon) + "\" alt=\"" + esc(s.zh) + "\">" : "") + "</div>" +
    "<div class=\"skin-body\">" + (o.feature ? "<span class=\"feat-label\">今日焦點</span>" : "") + "<h3 class=\"skin-name\">" + esc(s.zh) + "</h3><div class=\"skin-en\">" + esc(s.en) + "</div>" +
    "<div class=\"skin-foot\">" + tierTag(s) + price + "</div>" + (o.feature ? "<span class=\"more\">看細節與影片 ›</span>" : "") + "</div>" +
    "<button class=\"star" + (wished ? " on" : "") + "\" type=\"button\" data-star=\"" + esc(s.id) + "\" aria-label=\"加入願望清單\">" + ICONS.wish + "</button>" +
    (o.covered ? "<button class=\"cover\" type=\"button\" data-reveal=\"" + esc(s.id) + "\" aria-label=\"翻開這張\"><span class=\"cover-mark\">?</span><span class=\"cover-text\">點一下翻開</span></button>" : "") +
    "</article>";
}

function cardArt(card, kind) {
  if (!card) return "";
  if (typeof card === "object") return card[kind] || (card.id ? "https://media.valorant-api.com/playercards/" + encodeURIComponent(card.id) + "/" + kind + "art.png" : "");
  return "https://media.valorant-api.com/playercards/" + encodeURIComponent(card) + "/" + kind + "art.png";
}

function selfCardHtml() {
  const r = state.me.riot;
  const p = state.self && state.self.key === (r.gameName + "#" + r.tagLine).toLowerCase() ? state.self : null;
  const t = p && p.tier >= 3 ? tierInfo(p.tier) : null;
  const avatar = p && p.small ? "<img class=\"me-avatar\" src=\"" + esc(p.small) + "\" alt=\"\">" : "<span class=\"me-avatar initial\">" + esc(String(r.gameName || "?").slice(0, 1).toUpperCase()) + "</span>";
  let html = (p && p.wide ? "<div class=\"me-bg\" style=\"background-image:url('" + esc(p.wide) + "')\"></div>" : "") +
    "<div class=\"me-head\">" + avatar + "<div class=\"me-info\"><div class=\"me-name\">" + esc(r.gameName) + "<span>#" + esc(r.tagLine) + "</span></div>" +
    "<div class=\"me-sub\">" + esc(String(r.region || "").toUpperCase()) + (p && p.level ? " · 等級 " + esc(p.level) : "") + (r.autoSync ? " · 每天自動同步" : "") + "</div></div></div>";
  if (t) {
    html += "<div class=\"me-rank\" style=\"--rank:" + esc(t.color) + "\">" + (t.large || t.small ? "<img src=\"" + esc(t.large || t.small) + "\" alt=\"\">" : "") +
      "<div class=\"me-rank-text\"><b>" + esc(t.name) + "</b><span>" + esc(p.rr) + " RR" + (p.change ? " <em class=\"" + (p.change >= 0 ? "up" : "down") + "\">" + (p.change >= 0 ? "+" : "") + esc(p.change) + "</em>" : "") + "</span>" +
      "<div class=\"rr\"><i style=\"width:" + Math.max(0, Math.min(100, p.rr)) + "%\"></i></div></div></div>" + rrTrend(p.hist);
  } else if (!state.me.henrik) {
    html += "<p class=\"me-note\">設定 HenrikDev 的 key 後，這裡會顯示段位和 RR 走勢。</p>";
  } else if (p) {
    html += "<p class=\"me-note\">這個賽季還沒有段位。</p>";
  } else {
    html += "<p class=\"me-note\">讀取段位中…</p>";
  }
  return html;
}

async function loadSelf(force) {
  const r = state.me && state.me.riot;
  if (!r || !r.linked || !state.me.henrik) return;
  const key = (r.gameName + "#" + r.tagLine).toLowerCase();
  const cached = readCache(SELF_KEY);
  const paint = () => {
    const box = document.getElementById("me-card");
    if (box) box.innerHTML = selfCardHtml();
  };
  if (cached && cached.key === key) state.self = cached;
  if (!force && cached && cached.key === key && Date.now() - cached.at < 6 * 3600 * 1000) {
    if (!state.pcat) await loadPlayerCatalog().catch(() => null);
    paint();
    return;
  }
  const p = { name: r.gameName, tag: r.tagLine, region: r.region || "ap" };
  const [pcat, acc, mmr, hist] = await Promise.all([loadPlayerCatalog().catch(() => null), henrik("account", p), henrik("mmr", p).catch(() => null), henrik("mmrhistory", p).catch(() => null)]);
  if (pcat) state.pcat = pcat;
  const cur = mmr && mmr.current && mmr.current.tier ? mmr.current : null;
  const self = { key, at: Date.now(), level: acc.account_level || 0, wide: cardArt(acc.card, "wide"), small: cardArt(acc.card, "small"), tier: cur ? cur.tier.id : 0, rr: cur ? cur.rr || 0 : 0, change: cur ? cur.last_change || 0 : 0, hist: parseRR(hist) };
  writeCache(SELF_KEY, self);
  state.self = self;
  paint();
}

function topOffer(s) {
  if (!s || !s.daily || !s.daily.length) return null;
  return s.daily.reduce((a, o) => (o.cost > a.cost ? o : a), s.daily[0]);
}

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "夜深了" : h < 11 ? "早安" : h < 18 ? "午安" : "晚安";
}

function walletTiles() {
  const w = state.extras && state.extras.wallet;
  const tile = (kind, name, val) => "<div class=\"wallet-tile\">" + curIcon(kind, "w-icon") + "<div class=\"w-num\">" + (val == null ? "—" : fmt(val)) + "</div><div class=\"w-name\">" + name + "</div></div>";
  return "<div class=\"wallet\">" + tile("vp", "VALORANT 點數", w ? w.vp : null) + tile("rad", "輻能點數", w ? w.rad : null) + tile("kc", "王國點數", w ? w.kc : null) + "</div>" +
    (w ? "" : "<p class=\"fine\">按一次同步，就會讀到你的錢包。</p>");
}

function renderHome() {
  setTitle("首頁");
  if (!state.me.riot.linked) {
    setView("<div class=\"page\"><section class=\"hero rv\"><p class=\"eyebrow\">VALORANT 商店</p><h1 class=\"headline\">你的商店，<br>每天自己送上門。</h1><p class=\"tagline\">連結一次 Riot 帳號，每天早上 8 點自動同步。</p></section><div class=\"rv\">" + linkPanel(false) + "</div></div>");
    bindLinkPanel();
    return;
  }
  const r = state.me.riot;
  const s = state.store;
  const fresh = s && s.dailyEnds > Date.now();
  const top = fresh ? topOffer(s) : null;
  const ts = top ? skinOf(top.id) : null;
  const night = nightNow();
  let html = "<div class=\"page\">" + installHint() + expiredBanner() + cookieBanner();
  html += "<section class=\"hero hero-home rv\"" + (ts && ts.tier ? " style=\"--tier:" + esc(ts.tier.color) + "\"" : "") + "><p class=\"eyebrow\">" + greeting() + "，" + esc(r.gameName) + "</p>";
  if (ts) {
    html += "<h1 class=\"headline\">" + esc(ts.zh) + "</h1><p class=\"tagline\">今天商店裡最貴的一把，" + top.cost + " VP。</p>" +
      "<div class=\"links\"><a href=\"#store\" data-go=\"store\">查看今日商店 ›</a><a href=\"#\" data-detail=\"" + esc(ts.id) + "\">看細節與影片 ›</a></div>" +
      "<div class=\"hero-shot\" data-detail=\"" + esc(ts.id) + "\">" + (ts.icon ? "<img src=\"" + esc(ts.icon) + "\" alt=\"" + esc(ts.zh) + "\">" : "") + "</div>" +
      "<p class=\"hero-meta\">商店重置倒數 <span class=\"mono\" data-ends=\"" + s.dailyEnds + "\">" + countdown(s.dailyEnds - Date.now()) + "</span></p>";
  } else {
    html += "<h1 class=\"headline\">今天的商店<br>還沒同步。</h1><p class=\"tagline\">" + (canSync() ? "按一下，馬上把今天的四把抓下來。" : "Riot 登入過期了，重新連結一次就好。") + "</p>" +
      "<div class=\"links\">" + (canSync() ? "<button class=\"pill-btn\" type=\"button\" id=\"home-sync\"" + (state.syncing ? " disabled" : "") + ">" + (state.syncing ? "同步中…" : "立即同步") + "</button>" : "<button class=\"pill-btn\" type=\"button\" data-go=\"relink\">重新連結</button>") + "</div>";
  }
  html += "</section>";
  html += "<section class=\"section rv\"><div class=\"sec-head\"><h2 class=\"title\">錢包。</h2><p class=\"sub\">" + (state.extras && state.extras.syncedAt ? "同步於 " + clock(state.extras.syncedAt) : "跟著商店一起同步") + "</p></div>" + walletTiles() + "</section>";
  html += "<section class=\"section rv\"><div class=\"sec-head\"><h2 class=\"title\">段位。</h2><p class=\"sub\"><a href=\"#\" data-pick=\"" + esc(r.gameName + "#" + r.tagLine) + "\" data-region=\"" + esc(r.region || "ap") + "\">看完整戰績 ›</a></p></div><div class=\"me-card\" id=\"me-card\">" + selfCardHtml() + "</div></section>";
  if (fresh) {
    html += "<section class=\"section rv\"><div class=\"sec-head\"><h2 class=\"title\">今天的四把。</h2><p class=\"sub\"><a href=\"#store\" data-go=\"store\">全部 ›</a></p></div><div class=\"mini-row\">" +
      s.daily.map((o) => {
        const k = skinOf(o.id);
        return "<button class=\"mini-tile" + (wishedSkin(k) ? " wish" : "") + "\" type=\"button\" style=\"--tier:" + esc(k.tier ? k.tier.color : "#8d99a5") + "\" data-detail=\"" + esc(k.id) + "\">" + (k.icon ? "<img loading=\"lazy\" src=\"" + esc(k.icon) + "\" alt=\"\">" : "") + "<b>" + esc(k.zh) + "</b><span>" + vpIcon() + o.cost + "</span></button>";
      }).join("") + "</div></section>";
  }
  const b = state.extras && state.extras.bundles && state.extras.bundles.find((x) => x.ends > Date.now());
  if (b || night) {
    html += "<section class=\"section rv\"><div class=\"promo-row\">";
    if (b) html += "<a class=\"promo\" href=\"#store\" data-go=\"store\"><span class=\"eyebrow\">精選組合包</span><b>" + esc(bundleName(b)) + "</b><span class=\"promo-sub\">剩 <span class=\"mono\" data-ends=\"" + b.ends + "\">" + countdown(b.ends - Date.now()) + "</span></span>" + (b.meta && b.meta.icon ? "<img src=\"" + esc(b.meta.icon) + "\" alt=\"\">" : "") + "</a>";
    if (night) html += "<a class=\"promo night\" href=\"#night\" data-go=\"night\"><span class=\"eyebrow\">夜市開放中</span><b>最高 -" + night.night.reduce((a, o) => Math.max(a, o.pct), 0) + "%</b><span class=\"promo-sub\">剩 <span class=\"mono\" data-ends=\"" + night.nightEnds + "\">" + countdown(night.nightEnds - Date.now()) + "</span></span></a>";
    html += "</div></section>";
  }
  const owned = ownedSkins();
  const value = owned.reduce((a, x) => a + tierPrice(x), 0);
  const hits = state.wish.filter((w) => presentIn(w.id, w.skin_uuid).length).length;
  html += "<section class=\"section light rv\"><div class=\"sec-head\"><h2 class=\"title\">你的收藏。</h2><p class=\"sub\"><a href=\"#owned\" data-go=\"owned\">打開收藏庫 ›</a></p></div><div class=\"stat-trio\">" +
    "<div><div class=\"big-num\">" + (Array.isArray(state.owned) ? owned.length : "—") + "</div><div class=\"k\">擁有的造型</div></div>" +
    "<div><div class=\"big-num\">" + (Array.isArray(state.owned) ? fmt(value) : "—") + "</div><div class=\"k\">估計價值（VP）</div></div>" +
    "<div><div class=\"big-num\">" + state.wish.length + "</div><div class=\"k\">願望清單" + (hits ? "，" + hits + " 件在架上" : "") + "</div></div></div></section>";
  html += "</div>";
  setView(html);
  const hs = document.getElementById("home-sync");
  if (hs) hs.onclick = () => doSync(false);
  if (state.owned === undefined) loadOwned(false).then(() => {
    if (state.view === "home") renderHome();
  });
}

function bundleName(b) {
  return (b.meta && b.meta.name) || "精選組合包";
}

function itemView(it) {
  if (it.type === "skin" || it.type === "chroma") {
    const s = skinOf(it.id);
    return { name: s.zh, sub: s.wzh, icon: s.icon, color: s.tier ? s.tier.color : "", detail: s.known ? s.id : "" };
  }
  return { name: (it.meta && it.meta.name) || ITEM_LABEL[it.type] || "物品", sub: ITEM_LABEL[it.type] || "物品", icon: it.meta && it.meta.icon, color: "", detail: "", type: it.type };
}

function bundleSection(b) {
  const save = b.base > b.final && b.base ? Math.round((1 - b.final / b.base) * 100) : 0;
  const items = b.items.map((it) => {
    const v = itemView(it);
    const price = it.final === 0 && it.base ? "<span class=\"free\">免費</span>" : (it.base > it.final ? "<s>" + it.base + "</s>" : "") + vpIcon() + it.final;
    return "<button class=\"b-item" + (v.type === "card" ? " card" : "") + (v.type === "title" ? " title-item" : "") + "\" type=\"button\"" + (v.detail ? " data-detail=\"" + esc(v.detail) + "\"" : "") + (v.color ? " style=\"--tier:" + esc(v.color) + "\"" : "") + ">" +
      "<span class=\"b-art\">" + (v.icon ? "<img loading=\"lazy\" src=\"" + esc(v.icon) + "\" alt=\"\">" : "<span class=\"b-txt\">" + esc(v.name) + "</span>") + "</span>" +
      "<span class=\"b-name\">" + esc(v.name) + "</span><span class=\"b-sub\">" + esc(v.sub) + (it.amount > 1 ? " ×" + it.amount : "") + "</span><span class=\"b-price\">" + price + "</span></button>";
  }).join("");
  const img = b.meta && (b.meta.icon || b.meta.icon2);
  return "<section class=\"section bundle rv\"><p class=\"eyebrow\">精選組合包 · 剩 <span class=\"mono\" data-ends=\"" + b.ends + "\">" + countdown(b.ends - Date.now()) + "</span></p>" +
    "<h2 class=\"headline-2\">" + esc(bundleName(b)) + "</h2>" + (b.meta && (b.meta.desc || b.meta.sub) ? "<p class=\"tagline\">" + esc(b.meta.desc || b.meta.sub) + "</p>" : "") +
    "<div class=\"bundle-price\">" + (b.base > b.final ? "<s>" + fmt(b.base) + "</s>" : "") + "<b>" + vpIcon() + fmt(b.final) + "</b>" + (save ? "<span class=\"save-pill\">省 " + save + "%</span>" : "") + "</div>" +
    (img ? "<div class=\"bundle-shot\"><img src=\"" + esc(img) + "\" alt=\"" + esc(bundleName(b)) + "\"></div>" : "") +
    "<div class=\"b-items\">" + items + "</div></section>";
}

function accessorySection(acc) {
  const tiles = acc.offers.map((o) => {
    const v = itemView(o);
    return "<div class=\"acc" + (o.type === "card" ? " card" : "") + "\"><span class=\"acc-art\">" + (v.icon ? "<img loading=\"lazy\" src=\"" + esc(v.icon) + "\" alt=\"\">" : "<span class=\"b-txt\">" + esc(v.name) + "</span>") + "</span>" +
      "<span class=\"b-sub\">" + esc(ITEM_LABEL[o.type] || "物品") + "</span><span class=\"b-name\">" + esc(v.name) + "</span><span class=\"b-price\">" + curIcon("kc", "vp") + fmt(o.kc) + "</span></div>";
  }).join("");
  return "<section class=\"section rv\"><div class=\"sec-head\"><h2 class=\"title\">配件商店。</h2><p class=\"sub\">用王國點數兌換 · 剩 <span class=\"mono\" data-ends=\"" + acc.ends + "\">" + countdown(acc.ends - Date.now()) + "</span></p></div><div class=\"acc-row\">" + tiles + "</div></section>";
}

function renderStore() {
  setTitle("商店");
  if (!state.me.riot.linked) {
    setView("<div class=\"page\"><div class=\"rv\">" + linkPanel(false) + "</div></div>");
    bindLinkPanel();
    return;
  }
  const s = state.store;
  const fresh = s && s.dailyEnds > Date.now();
  let html = "<div class=\"page\">" + installHint() + expiredBanner() + cookieBanner();
  const total = s ? s.daily.reduce((a, o) => a + o.cost, 0) : 0;
  html += "<section class=\"hero hero-store rv\"><p class=\"eyebrow\">每日商店" + (s ? " · " + dayLabel(s.day).date + " " + dayLabel(s.day).week : "") + "</p>" +
    "<h1 class=\"headline\">" + (fresh ? "今天的四把。" : s ? "商店已經重置。" : "還沒有商店。") + "</h1>" +
    "<p class=\"tagline\">" + (fresh ? "重置倒數 <span class=\"mono\" data-ends=\"" + s.dailyEnds + "\">" + countdown(s.dailyEnds - Date.now()) + "</span>" : s ? "同步一次就會換成今天的。" : "按下同步，把今天的商店抓下來。") + "</p>" +
    "<div class=\"dayline\"><i" + (fresh ? " data-day-ends=\"" + s.dailyEnds + "\" style=\"width:" + dayFill(s.dailyEnds) + "%\"" : " style=\"width:100%\"") + "></i></div>" +
    "<div class=\"hero-actions\">" + (s ? "<span class=\"total\">4 件共 " + vpIcon() + "<b>" + total + "</b></span>" : "") +
    "<button class=\"pill-btn\" type=\"button\" id=\"sync-btn\"" + (state.syncing ? " disabled" : "") + "><span class=\"" + (state.syncing ? "spin" : "") + "\">" + ICONS.sync + "</span>" + (state.syncing ? "同步中" : "立即同步") + "</button></div>" +
    "<p class=\"fine\">" + (s ? "上次同步 " + clock(s.syncedAt) : "還沒有同步紀錄") + "</p></section>";
  if (s) {
    const top = s.daily.indexOf(topOffer(s));
    const order = [top].concat(s.daily.map((_, i) => i).filter((i) => i !== top));
    html += "<div class=\"bento\">" + order.map((k, n) => skinCard(s.daily[k], n + 1, { feature: n === 0 })).join("") + "</div>";
  }
  const x = state.extras;
  if (x && x.bundles) for (const b of x.bundles) if (b.ends > Date.now()) html += bundleSection(b);
  if (x && x.accessory && x.accessory.ends > Date.now() && x.accessory.offers.length) html += accessorySection(x.accessory);
  html += "</div>";
  setView(html);
  VIEW.querySelectorAll(".bento .skin").forEach((c) => c.classList.add("rv"));
  reveal();
  const btn = document.getElementById("sync-btn");
  if (btn) btn.onclick = () => {
    if (!canSync()) {
      toast("Riot 登入已過期，請先重新連結。", true);
      return go2("relink");
    }
    doSync(false);
  };
}

function renderNight() {
  setTitle("夜市");
  if (!state.me.riot.linked) {
    setView("<div class=\"page\"><div class=\"rv\">" + linkPanel(false) + "</div></div>");
    bindLinkPanel();
    return;
  }
  const s = nightNow();
  let html = "<div class=\"page\">" + expiredBanner();
  if (!s) {
    const last = state.lastNight;
    html += "<section class=\"hero rv\"><p class=\"eyebrow\">夜市</p><h1 class=\"headline\">夜市休息中。</h1><p class=\"tagline\">" + (last ? "上次夜市在 " + clock(last.nightEnds) + " 結束。" : "開放期間，每天同步時會一起抓下來。") + "</p></section>";
  } else {
    const total = s.night.reduce((a, o) => a + (o.cost - o.final), 0);
    const best = s.night.reduce((a, o) => Math.max(a, o.pct), 0);
    const seen = nightSeen(s.nightEnds);
    const hidden = s.night.filter((o) => !seen.includes(String(o.id).toLowerCase())).length;
    html += "<section class=\"hero hero-night rv\"><p class=\"eyebrow\">夜市 · 剩 <span class=\"mono\" data-ends=\"" + s.nightEnds + "\">" + countdown(s.nightEnds - Date.now()) + "</span></p>" +
      "<h1 class=\"headline\">六張牌，<br>翻開看看。</h1><p class=\"tagline\">最高折扣</p><div class=\"big-pct\">-" + best + "%</div>" +
      "<p class=\"fine\">6 件全買可省 " + total + " VP · 同步於 " + clock(s.syncedAt) + "</p>" +
      (hidden ? "<div class=\"hero-actions center\"><button class=\"pill-btn\" type=\"button\" id=\"reveal-all\">全部翻開</button></div>" : "") + "</section>";
    html += "<div class=\"grid night-grid\">" + s.night.map((o, i) => skinCard(o, i + 1, { night: true, covered: !seen.includes(String(o.id).toLowerCase()) })).join("") + "</div>";
  }
  html += "</div>";
  setView(html);
  if (!s) return;
  VIEW.querySelectorAll("[data-reveal]").forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      revealCard(b.closest(".skin"), s.nightEnds);
      const left = VIEW.querySelectorAll(".skin.covered").length;
      const all = document.getElementById("reveal-all");
      if (!left && all) all.remove();
    };
  });
  const all = document.getElementById("reveal-all");
  if (all) all.onclick = () => {
    all.disabled = true;
    Array.from(VIEW.querySelectorAll(".skin.covered")).forEach((c, k) => setTimeout(() => revealCard(c, s.nightEnds), k * 140));
    setTimeout(() => all.remove(), 400);
  };
}

function segHtml(cur) {
  const items = [["owned", "收藏庫"], ["wish", "願望清單"], ["history", "商店紀錄"]];
  return "<div class=\"seg-wrap\"><div class=\"seg big\" role=\"tablist\">" + items.map(([v, n]) => "<button type=\"button\" role=\"tab\" data-go=\"" + v + "\" class=\"" + (cur === v ? "on" : "") + "\">" + n + "</button>").join("") + "</div></div>";
}

function ownedTile(s) {
  const color = s.tier ? s.tier.color : "#8d99a5";
  return "<button class=\"o-tile\" type=\"button\" style=\"--tier:" + esc(color) + "\" data-detail=\"" + esc(s.id) + "\">" + (s.icon ? "<img loading=\"lazy\" src=\"" + esc(s.icon) + "\" alt=\"\">" : "") +
    "<b>" + esc(s.zh) + "</b><span>" + esc(s.wzh) + "</span></button>";
}

function renderOwned() {
  setTitle("收藏");
  if (!state.me.riot.linked) {
    setView("<div class=\"page\">" + segHtml("owned") + "<div class=\"rv\">" + linkPanel(false) + "</div></div>");
    bindLinkPanel();
    return;
  }
  if (state.owned === undefined) {
    setView("<div class=\"page\">" + segHtml("owned") + "<div class=\"skeleton tall\"></div></div>");
    loadOwned(false).then(() => {
      if (state.view === "owned") renderOwned();
    });
    return;
  }
  let html = "<div class=\"page\">" + segHtml("owned");
  if (!Array.isArray(state.owned)) {
    html += "<section class=\"hero rv\"><p class=\"eyebrow\">收藏庫</p><h1 class=\"headline\">你的收藏，<br>一次看完。</h1><p class=\"tagline\">按一次同步，就會讀到你擁有的所有造型。</p>" +
      (canSync() ? "<div class=\"hero-actions center\"><button class=\"pill-btn\" type=\"button\" id=\"own-sync\">立即同步</button></div>" : "") + "</section></div>";
    setView(html);
    const b = document.getElementById("own-sync");
    if (b) b.onclick = () => doSync(false).then(() => go2("owned"));
    return;
  }
  const list = ownedSkins();
  const value = list.reduce((a, x) => a + tierPrice(x), 0);
  const unknown = state.owned.length - list.reduce((a, s) => a + wishIdsOf(s).filter((k) => state.owned.includes(k)).length, 0);
  const byTier = TIER_ORDER.map((t) => [t, list.filter((s) => s.tier && s.tier.en === t)]).filter((x) => x[1].length);
  const byWeapon = new Map();
  for (const s of list) byWeapon.set(s.wzh, (byWeapon.get(s.wzh) || 0) + 1);
  const weapons = [...byWeapon.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxW = weapons.length ? weapons[0][1] : 1;
  html += "<section class=\"hero rv\"><p class=\"eyebrow\">收藏庫</p><h1 class=\"headline\">" + list.length + " 款造型。</h1><p class=\"tagline\">依階級原價估算，大約值 " + vpIcon() + fmt(value) + " VP。</p>" +
    (state.ownedAt ? "<p class=\"fine\">讀取於 " + clock(state.ownedAt) + (unknown > 0 ? " · 另有部分通行證或活動造型沒有列入估價" : "") + "</p>" : "") + "</section>";
  if (list.length) {
    html += "<section class=\"section rv\"><div class=\"split\"><div class=\"card-flat\"><h3 class=\"card-title\">依階級</h3>" +
      byTier.map(([t, arr]) => {
        const s = arr[0];
        return "<div class=\"bar-row\" style=\"--tier:" + esc(s.tier.color) + "\"><span class=\"bar-label\">" + (s.tier.icon ? "<img src=\"" + esc(s.tier.icon) + "\" alt=\"\">" : "") + esc(s.tier.zh) + "</span><span class=\"bar\"><i style=\"width:" + Math.max(4, Math.round((arr.length / list.length) * 100)) + "%\"></i></span><b>" + arr.length + "</b></div>";
      }).join("") + "</div>" +
      "<div class=\"card-flat\"><h3 class=\"card-title\">最多造型的武器</h3>" +
      weapons.map(([w, n]) => "<div class=\"bar-row plain\"><span class=\"bar-label\">" + esc(w) + "</span><span class=\"bar\"><i style=\"width:" + Math.max(4, Math.round((n / maxW) * 100)) + "%\"></i></span><b>" + n + "</b></div>").join("") + "</div></div></section>";
    html += "<section class=\"section rv\"><div class=\"search\">" + ICONS.search + "<input class=\"input\" id=\"own-q\" type=\"search\" placeholder=\"在收藏裡找造型或武器\" autocomplete=\"off\"></div><div class=\"o-grid mt\" id=\"own-grid\">" + list.map(ownedTile).join("") + "</div></section>";
  }
  html += "</div>";
  setView(html);
  const q = document.getElementById("own-q");
  if (q) q.oninput = () => {
    const t = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const hit = list.filter((s) => t.every((w) => (s.zh + " " + s.en + " " + s.wzh + " " + s.wen).toLowerCase().includes(w)));
    document.getElementById("own-grid").innerHTML = hit.length ? hit.map(ownedTile).join("") : "<p class=\"fine\">收藏裡沒有符合的造型。</p>";
  };
}

function wishRow(item) {
  const s = skinOf(item.id);
  const hits = presentIn(item.id, item.skin_uuid || s.uuid);
  const color = s.tier ? s.tier.color : "#8d99a5";
  const seen = seenText(s);
  return "<div class=\"item" + (hits.length ? " hit" : "") + "\" style=\"--tier:" + esc(color) + "\">" +
    "<button class=\"thumb\" type=\"button\" data-detail=\"" + esc(s.id) + "\">" + (s.icon || item.icon ? "<img loading=\"lazy\" src=\"" + esc(s.icon || item.icon) + "\" alt=\"\">" : "") + "</button>" +
    "<div class=\"info\"><div class=\"t1\">" + esc(s.known ? s.zh : item.name_zh) + "</div><div class=\"t2\"><span class=\"tierdot\" style=\"background:" + esc(color) + "\"></span>" + esc(s.known ? s.en : item.name_en) + "</div>" +
    (seen ? "<div class=\"t3\">" + esc(seen) + "</div>" : "") + "</div>" +
    (hits.length ? hits.map((h) => "<span class=\"pill\">★ " + h + "</span>").join("") : "") +
    "<button class=\"btn ghost small\" type=\"button\" data-unwish=\"" + esc(item.id) + "\">移除</button></div>";
}

function resultRow(s) {
  const t = state.cat.tiers[s[5]];
  const skin = skinOf(s[0]);
  const wished = wishedSkin(skin);
  return "<div class=\"item\" style=\"--tier:" + esc(t ? t[2] : "#8d99a5") + "\">" +
    "<button class=\"thumb\" type=\"button\" data-detail=\"" + esc(s[0]) + "\">" + (s[6] ? "<img loading=\"lazy\" src=\"" + esc(s[6]) + "\" alt=\"\">" : "") + "</button>" +
    "<div class=\"info\"><div class=\"t1\">" + esc(s[1]) + "</div><div class=\"t2\"><span class=\"tierdot\" style=\"background:" + esc(t ? t[2] : "#8d99a5") + "\"></span>" + esc(s[2]) + "</div></div>" +
    (ownedSkin(skin) ? "<span class=\"pill muted\">已擁有</span>" : "") +
    "<button class=\"btn small" + (wished ? " ghost" : "") + "\" type=\"button\" data-addwish=\"" + esc(s[0]) + "\">" + (wished ? "已加入" : "加入") + "</button></div>";
}

function renderWish() {
  setTitle("願望清單");
  const hits = state.wish.filter((w) => presentIn(w.id, w.skin_uuid).length).length;
  let html = "<div class=\"page\">" + segHtml("wish");
  html += "<section class=\"hero compact rv\"><p class=\"eyebrow\">願望清單</p><h1 class=\"headline\">" + (hits ? hits + " 件就在架上。" : "想要的，先記下來。") + "</h1><p class=\"tagline\">出現在每日商店或夜市時，會標示出來並通知你。</p></section>";
  if (!state.me.push.devices) html += "<div class=\"banner info rv\"><div class=\"grow\"><b>還沒開啟通知</b><p>開啟後，願望清單的造型出現時，手機會跳出通知。</p></div><button class=\"btn small\" type=\"button\" data-go=\"settings\">去開啟</button></div>";
  html += "<div class=\"search rv\">" + ICONS.search + "<input class=\"input\" id=\"wish-q\" type=\"search\" placeholder=\"搜尋造型、武器（中文或英文都可以）\" autocomplete=\"off\"></div>";
  html += "<div class=\"list mt\" id=\"wish-results\"></div>";
  html += "<div class=\"list-head rv\">我的願望清單 · " + state.wish.length + "</div>";
  html += "<div class=\"list rv\" id=\"wish-list\">" + (state.wish.length ? state.wish.map(wishRow).join("") : "<div class=\"panel empty\">用上面的搜尋把想要的造型加進來。</div>") + "</div>";
  html += "</div>";
  setView(html);
  const q = document.getElementById("wish-q");
  const results = document.getElementById("wish-results");
  const run = () => {
    const list = searchSkins(q.value);
    results.innerHTML = q.value.trim() ? (list.length ? list.map(resultRow).join("") : "<p class=\"fine\">找不到符合的造型。</p>") : "";
  };
  q.oninput = () => {
    state.wishQuery = q.value;
    clearTimeout(q.t);
    q.t = setTimeout(run, 120);
  };
  if (state.wishQuery) {
    q.value = state.wishQuery;
    run();
  }
  if (!state.hist) loadHist(false).then(() => {
    if (state.view === "wish") {
      const box = document.getElementById("wish-list");
      if (box && state.wish.length) box.innerHTML = state.wish.map(wishRow).join("");
    }
  }).catch(() => {});
}

async function addWish(levelOrSkinId) {
  const s = skinOf(levelOrSkinId);
  if (wishedSkin(s)) return;
  const ids = wishIdsOf(s);
  const primary = ids.find((k) => k !== s.uuid) || s.id;
  await api("/api/wishlist", { method: "POST", body: { id: primary, skin: s.uuid, nameZh: s.zh, nameEn: s.en, weaponZh: s.wzh, icon: s.icon, tier: s.tier ? s.tier.en : "" } });
  await refreshWish();
  toast("已加入願望清單：" + s.zh);
}

async function removeWish(skin) {
  const targets = state.wish.filter((w) => w.id === skin.id || w.skin_uuid === skin.uuid);
  for (const w of targets) await api("/api/wishlist/" + encodeURIComponent(w.id), { method: "DELETE" });
  await refreshWish();
  toast("已從願望清單移除");
}

async function renderHistory() {
  setTitle("商店紀錄");
  setView("<div class=\"page\">" + segHtml("history") + "<div class=\"skeleton tall\"></div></div>");
  let days;
  try {
    days = await loadHist(true);
  } catch (e) {
    setView("<div class=\"page\">" + segHtml("history") + "<div class=\"panel empty\">" + esc(e.message) + "</div></div>");
    return;
  }
  if (state.view !== "history") return;
  let html = "<div class=\"page\">" + segHtml("history");
  if (!days.length) {
    setView(html + "<section class=\"hero compact rv\"><h1 class=\"headline\">還沒有紀錄。</h1><p class=\"tagline\">每天同步一次就會存一筆。</p></section></div>");
    return;
  }
  const map = seenMap();
  const top = [...map.entries()].map(([k, v]) => [k, v.n + v.night, v]).sort((a, b) => b[1] - a[1]).slice(0, 5).filter((x) => x[1] > 1);
  const nights = days.filter((d) => d.night).length;
  const vp = days.reduce((a, d) => a + d.daily.reduce((x, o) => x + o.cost, 0), 0);
  html += "<section class=\"hero compact rv\"><p class=\"eyebrow\">商店紀錄</p><h1 class=\"headline\">記錄了 " + days.length + " 天。</h1><p class=\"tagline\">其中 " + nights + " 天有夜市，每日商店平均 " + Math.round(vp / days.length) + " VP。</p></section>";
  if (top.length) {
    html += "<section class=\"section rv\"><div class=\"card-flat\"><h3 class=\"card-title\">最常出現</h3>" + top.map(([k, n, v]) => {
      const s = skinOf(k);
      return "<button class=\"rank-row\" type=\"button\" data-detail=\"" + esc(s.id) + "\" style=\"--tier:" + esc(s.tier ? s.tier.color : "#8d99a5") + "\">" + (s.icon ? "<img loading=\"lazy\" src=\"" + esc(s.icon) + "\" alt=\"\">" : "<span></span>") + "<span class=\"rr-name\">" + esc(s.zh) + "<small>上次 " + dayLabel(v.last).date + "</small></span><b>" + n + " 次</b></button>";
    }).join("") + "</div></section>";
  }
  html += "<div class=\"days\">" + days.map((d, i) => {
    const lab = dayLabel(d.day);
    const minis = d.daily.map((o) => {
      const s = skinOf(o.id);
      return "<div class=\"mini" + (wishedSkin(s) ? " wish" : "") + "\" style=\"--tier:" + esc(s.tier ? s.tier.color : "#5d6b78") + "\">" + (s.icon ? "<img loading=\"lazy\" src=\"" + esc(s.icon) + "\" alt=\"\">" : "") + "</div>";
    }).join("");
    const rows = d.daily.map((o) => histRow(o, false)).join("") + (d.night ? "<div class=\"list-head\">夜市</div>" + d.night.map((o) => histRow(o, true)).join("") : "");
    return "<div class=\"day rv" + (i === 0 ? " today" : "") + "\"><div class=\"day-head\" data-toggle-day><div class=\"day-date\">" + lab.date + "<small>" + lab.week + "</small></div><div class=\"day-strip\">" + minis + "</div><div class=\"day-tags\">" + (d.night ? "<span class=\"pill night\">夜市</span>" : "") + "<span class=\"day-vp\">" + d.daily.reduce((a, o) => a + o.cost, 0) + " VP</span><span class=\"chev\"></span></div></div>" +
      "<div class=\"day-body\"><div class=\"list\">" + rows + "</div></div></div>";
  }).join("") + "</div></div>";
  setView(html);
}

function histRow(o, night) {
  const s = skinOf(o.id);
  const wished = wishedSkin(s);
  return "<div class=\"item" + (wished ? " hit" : "") + "\" style=\"--tier:" + esc(s.tier ? s.tier.color : "#8d99a5") + "\"><button class=\"thumb\" type=\"button\" data-detail=\"" + esc(s.id) + "\">" + (s.icon ? "<img loading=\"lazy\" src=\"" + esc(s.icon) + "\" alt=\"\">" : "") + "</button>" +
    "<div class=\"info\"><div class=\"t1\">" + esc(s.zh) + "</div><div class=\"t2\"><span class=\"tierdot\" style=\"background:" + esc(s.tier ? s.tier.color : "#8d99a5") + "\"></span>" + esc(s.en) + "</div></div>" +
    (wished ? "<span class=\"pill\">★</span>" : "") +
    "<span class=\"price sm\">" + (night ? "<s>" + o.cost + "</s>" + o.final : o.cost) + "</span></div>";
}

function currentPrice(s) {
  const st = state.store;
  if (st && st.dailyEnds > Date.now()) {
    const o = st.daily.find((x) => skinOf(x.id).uuid === s.uuid);
    if (o) return { text: vpIcon() + o.cost, note: "今天的每日商店" };
  }
  const n = nightNow();
  if (n) {
    const o = n.night.find((x) => skinOf(x.id).uuid === s.uuid);
    if (o) return { text: "<s>" + o.cost + "</s>" + vpIcon() + o.final, note: "夜市 -" + o.pct + "%" };
  }
  const p = tierPrice(s);
  return p ? { text: "約 " + vpIcon() + p, note: "依階級估算" } : { text: "—", note: "" };
}

function openDetail(id) {
  const s = skinOf(id);
  if (!s.known || !SHEET) return;
  state.detail = { skin: s, data: null, chroma: 0, video: "" };
  SHEET.hidden = false;
  document.documentElement.classList.add("lock");
  drawDetail();
  setTimeout(() => SHEET.classList.add("open"), 20);
  if (!state.hist) loadHist(false).then(() => drawDetail()).catch(() => {});
  if (state.owned === undefined) loadOwned(false).then(() => drawDetail());
  vaData("/v1/weapons/skins/" + s.uuid, "zh-TW").then((d) => {
    if (state.detail && state.detail.skin.uuid === s.uuid) {
      state.detail.data = d;
      drawDetail();
    }
  }).catch(() => {
    if (state.detail) {
      state.detail.data = { failed: true };
      drawDetail();
    }
  });
}

function closeDetail() {
  if (!SHEET || SHEET.hidden) return;
  SHEET.classList.remove("open");
  document.documentElement.classList.remove("lock");
  state.detail = null;
  setTimeout(() => {
    if (!state.detail) {
      SHEET.hidden = true;
      SHEET.innerHTML = "";
    }
  }, 320);
}

function levelName(l, i) {
  const key = String(l.levelItem || "").split("::").pop();
  return "等級 " + (i + 1) + (key && LEVEL_LABEL[key] ? " · " + LEVEL_LABEL[key] : "");
}

function drawDetail() {
  const d = state.detail;
  if (!d || !SHEET) return;
  const s = d.skin;
  const data = d.data && !d.data.failed ? d.data : null;
  const chromas = data && Array.isArray(data.chromas) ? data.chromas : [];
  const levels = data && Array.isArray(data.levels) ? data.levels : [];
  const ch = chromas[d.chroma] || null;
  const img = (ch && (ch.fullRender || ch.displayIcon)) || s.icon;
  const price = currentPrice(s);
  const seen = seenOf(s);
  const owned = ownedSkin(s);
  const wished = wishedSkin(s);
  const shot = d.video ? "<video class=\"d-video\" src=\"" + esc(d.video) + "\" controls autoplay playsinline></video>" : img ? "<img src=\"" + esc(img) + "\" alt=\"" + esc(s.zh) + "\">" : "";
  let html = "<div class=\"sheet-backdrop\" data-close></div><div class=\"sheet-panel\" role=\"dialog\" aria-modal=\"true\" aria-label=\"" + esc(s.zh) + "\" style=\"--tier:" + esc(s.tier ? s.tier.color : "#8d99a5") + "\">" +
    "<button class=\"sheet-x\" type=\"button\" data-close aria-label=\"關閉\">" + ICONS.close + "</button>" +
    "<p class=\"eyebrow\">" + esc(s.wzh) + (s.tier ? " · " + esc(s.tier.zh) : "") + "</p><h2 class=\"headline-2\">" + esc(s.zh) + "</h2><p class=\"d-en\">" + esc(s.en) + "</p>" +
    "<div class=\"d-shot" + (d.video ? " has-video" : "") + "\">" + shot + "</div>";
  if (chromas.length > 1) {
    html += "<div class=\"swatches\">" + chromas.map((c, i) => "<button type=\"button\" class=\"sw" + (i === d.chroma && !d.video ? " on" : "") + "\" data-chroma=\"" + i + "\" title=\"" + esc(c.displayName || "") + "\">" + (c.swatch ? "<img src=\"" + esc(c.swatch) + "\" alt=\"\">" : "<span>" + (i + 1) + "</span>") + "</button>").join("") + "</div>" +
      "<p class=\"d-chroma-name\">" + esc(ch ? String(ch.displayName || "").replace(/\s*\n\s*/g, " ") : "") + "</p>";
  }
  html += "<div class=\"d-facts\"><div><span>價格</span><b>" + price.text + "</b><em>" + esc(price.note) + "</em></div>" +
    "<div><span>出現紀錄</span><b>" + (seen ? seen.n + seen.night + " 次" : "—") + "</b><em>" + (seen && seen.last ? "上次 " + dayLabel(seen.last).date + (seen.lastKind === "night" ? " 夜市" : "") : seen ? "還沒出現過" : "讀取中") + "</em></div>" +
    "<div><span>狀態</span><b>" + (owned ? "已擁有" : Array.isArray(state.owned) ? "尚未擁有" : "—") + "</b><em>" + (wished ? "在願望清單裡" : "") + "</em></div></div>";
  if (levels.length) {
    html += "<h3 class=\"card-title\">升級等級</h3><div class=\"levels\">" + levels.map((l, i) => "<div class=\"level\"><span>" + esc(levelName(l, i)) + "</span>" + (l.streamedVideo ? "<button type=\"button\" class=\"play\" data-video=\"" + esc(l.streamedVideo) + "\">" + ICONS.play + "播放</button>" : "<em>沒有影片</em>") + "</div>").join("") + "</div>";
    const cv = chromas.filter((c) => c.streamedVideo);
    if (cv.length) html += "<div class=\"levels\">" + cv.map((c) => "<div class=\"level\"><span>" + esc(String(c.displayName || "配色").replace(/\s*\n\s*/g, " ")) + "</span><button type=\"button\" class=\"play\" data-video=\"" + esc(c.streamedVideo) + "\">" + ICONS.play + "播放</button></div>").join("") + "</div>";
  } else if (!data) {
    html += "<p class=\"fine\">" + (d.data && d.data.failed ? "等級和配色資料暫時讀不到。" : "讀取等級和配色…") + "</p>";
  }
  html += "<div class=\"d-actions\"><button class=\"pill-btn" + (wished ? " ghost" : "") + "\" type=\"button\" data-star=\"" + esc(s.id) + "\">" + (wished ? "從願望清單移除" : "加入願望清單") + "</button></div></div>";
  SHEET.innerHTML = html;
}

async function loadPlayerCatalog() {
  if (state.pcat) return state.pcat;
  const cached = readCache(PCAT_KEY);
  if (cached && Date.now() - cached.at < 24 * 3600 * 1000) return (state.pcat = cached);
  const [agents, maps, mapsEn, comp] = await Promise.all([
    vaData("/v1/agents", "zh-TW"),
    vaData("/v1/maps", "zh-TW"),
    vaData("/v1/maps", "en-US"),
    vaData("/v1/competitivetiers", "zh-TW")
  ]);
  const a = {};
  for (const x of agents) a[x.uuid] = [x.displayName, x.displayIconSmall || x.displayIcon];
  const m = {};
  for (const x of maps) m[x.uuid] = [x.displayName, x.listViewIcon || x.splash];
  const mEn = {};
  for (const x of mapsEn) mEn[String(x.displayName).toLowerCase()] = x.uuid;
  const last = comp[comp.length - 1];
  const t = {};
  for (const x of last.tiers) t[x.tier] = [x.tierName, "#" + String(x.color || "ffffffff").slice(0, 6), x.smallIcon, x.largeIcon];
  const pcat = { at: Date.now(), a, m, mEn, t };
  writeCache(PCAT_KEY, pcat);
  return (state.pcat = pcat);
}

async function henrik(kind, p) {
  const q = new URLSearchParams({ kind, name: p.name, tag: p.tag, region: p.region });
  if (p.mode) q.set("mode", p.mode);
  if (p.start) q.set("start", String(p.start));
  let res;
  try {
    res = await fetch("/api/henrik?" + q.toString(), { credentials: "same-origin" });
  } catch {
    throw new Error("網路連線有問題。");
  }
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.data) return data.data;
  if (data.error) throw new Error(data.error);
  if (res.status === 404) throw new Error("找不到這位玩家，確認名稱和標籤，或換個地區試試。");
  if (res.status === 429) throw new Error("查詢太頻繁，等一分鐘再試。");
  if (res.status === 401 || res.status === 403) throw new Error("HenrikDev 的 API key 無效或還沒啟用。");
  const msg = data.errors && data.errors[0] && data.errors[0].message;
  throw new Error(msg ? "查詢失敗：" + msg : "查詢失敗（" + res.status + "）");
}

function parseRiotId(text) {
  const t = String(text || "").trim();
  const i = t.lastIndexOf("#");
  if (i <= 0 || i === t.length - 1) return null;
  return { name: t.slice(0, i).trim(), tag: t.slice(i + 1).trim() };
}

function recentPlayers() {
  return readCache(RECENT_KEY) || [];
}

function pushRecent(p) {
  const list = recentPlayers().filter((x) => !(x.name.toLowerCase() === p.name.toLowerCase() && x.tag.toLowerCase() === p.tag.toLowerCase()));
  list.unshift({ name: p.name, tag: p.tag, region: p.region });
  writeCache(RECENT_KEY, list.slice(0, 8));
}

function tierInfo(id) {
  const t = state.pcat && state.pcat.t[id];
  return t ? { name: t[0], color: t[1], small: t[2], large: t[3] } : null;
}

function mapInfo(meta) {
  const pc = state.pcat;
  const id = meta.map && meta.map.id;
  const byId = id && pc.m[id];
  if (byId) return { name: byId[0], img: byId[1] };
  const en = meta.map && String(meta.map.name || "").toLowerCase();
  const uid = en && pc.mEn[en];
  if (uid && pc.m[uid]) return { name: pc.m[uid][0], img: pc.m[uid][1] };
  return { name: (meta.map && meta.map.name) || "", img: "" };
}

function queueName(q) {
  if (!q) return "";
  const key = String(q.id || q.name || "").toLowerCase().replace(/[\s_-]/g, "");
  return QUEUES[key] || q.name || q.id || "";
}

function renderPlayer() {
  setTitle("玩家");
  const p = state.player;
  const me = state.me.riot;
  if (!state.me.henrik) {
    setView("<div class=\"page\"><section class=\"hero rv\"><p class=\"eyebrow\">玩家查詢</p><h1 class=\"headline\">還差一把鑰匙。</h1><p class=\"tagline\">查其他玩家要靠 HenrikDev 的免費 key（Riot 官方 API 要正式核准才能用）。照 README 的步驟拿到 key 後，設成 HENRIK_KEY 就能用了。</p></section></div>");
    return;
  }
  const recent = recentPlayers();
  let html = "<div class=\"page\"><section class=\"hero compact rv\"><p class=\"eyebrow\">玩家查詢</p><h1 class=\"headline\">看看對手的底細。</h1><p class=\"tagline\">段位、RR 走勢、常用特務和地圖，一次看完。</p></section>" +
    "<div class=\"query rv\"><div class=\"search\">" + ICONS.search + "<input class=\"input\" id=\"pid\" placeholder=\"名稱#標籤\" autocomplete=\"off\" autocapitalize=\"off\" spellcheck=\"false\" value=\"" + esc(p ? p.name + "#" + p.tag : "") + "\"></div>" +
    "<select class=\"select\" id=\"pregion\">" + ["ap", "kr", "na", "eu", "latam", "br"].map((r) => "<option value=\"" + r + "\"" + ((p ? p.region : me.region || "ap") === r ? " selected" : "") + ">" + r.toUpperCase() + "</option>").join("") + "</select>" +
    "<button class=\"pill-btn\" type=\"button\" id=\"pgo\">查詢</button></div>" +
    "<div class=\"chips rv\">" + (me.linked ? "<button class=\"chip\" type=\"button\" data-pick=\"" + esc(me.gameName + "#" + me.tagLine) + "\" data-region=\"" + esc(me.region || "ap") + "\">我自己</button>" : "") +
    recent.map((r) => "<button class=\"chip\" type=\"button\" data-pick=\"" + esc(r.name + "#" + r.tag) + "\" data-region=\"" + esc(r.region) + "\">" + esc(r.name) + "<span>#" + esc(r.tag) + "</span></button>").join("") + "</div>" +
    "<div id=\"presult\"></div></div>";
  setView(html);
  const go = () => {
    const id = parseRiotId(document.getElementById("pid").value);
    if (!id) return toast("請輸入 名稱#標籤，例如 Player#TW1", true);
    lookupPlayer({ ...id, region: document.getElementById("pregion").value, mode: "" });
  };
  document.getElementById("pgo").onclick = go;
  document.getElementById("pid").onkeydown = (e) => {
    if (e.key === "Enter") go();
  };
  if (p && p.result) drawPlayer();
}

async function lookupPlayer(p) {
  state.player = { ...p, loading: true, result: null };
  const box = document.getElementById("presult");
  if (box) box.innerHTML = "<div class=\"skeleton\" style=\"height:220px\"></div><div class=\"skeleton mt\" style=\"height:140px\"></div><div class=\"skeleton mt\" style=\"height:72px\"></div>";
  try {
    const [pcat, acc, mmr, matches, hist] = await Promise.all([
      loadPlayerCatalog().catch(() => ({ a: {}, m: {}, mEn: {}, t: {} })),
      henrik("account", p),
      henrik("mmr", p).catch((e) => ({ error: e.message })),
      henrik("matches", p).catch((e) => ({ error: e.message })),
      henrik("mmrhistory", p).catch(() => null)
    ]);
    state.pcat = pcat;
    state.player = { ...p, name: acc.name || p.name, tag: acc.tag || p.tag, result: { acc, mmr, matches: Array.isArray(matches) ? matches : [], matchesError: matches.error || "", rrHist: parseRR(hist), start: 0 } };
    pushRecent(state.player);
    if (state.view === "player") renderPlayer();
  } catch (e) {
    state.player = { ...p, result: null };
    const b = document.getElementById("presult");
    if (b) b.innerHTML = "<div class=\"panel empty\">" + esc(e.message) + "</div>";
  }
}

function findMe(m) {
  const r = state.player.result;
  return m.players.find((x) => x.puuid === r.acc.puuid) || m.players.find((x) => String(x.name).toLowerCase() === state.player.name.toLowerCase() && String(x.tag).toLowerCase() === state.player.tag.toLowerCase()) || null;
}

function matchFacts(m) {
  const me = findMe(m);
  if (!me) return null;
  const teams = m.teams || [];
  const mine = teams.find((t) => t.team_id === me.team_id);
  const other = teams.find((t) => t.team_id !== me.team_id);
  const rounds = mine ? mine.rounds.won + mine.rounds.lost : 0;
  let result = "draw";
  if (mine && mine.won) result = "win";
  else if (mine && other && other.won) result = "lose";
  else if (mine && mine.rounds.won !== mine.rounds.lost) result = mine.rounds.won > mine.rounds.lost ? "win" : "lose";
  if (!mine) result = "ffa";
  const st = me.stats || {};
  const hs = st.headshots || 0;
  const shots = hs + (st.bodyshots || 0) + (st.legshots || 0);
  return { me, mine, other, rounds, result, st, shots, hs, acs: rounds ? Math.round((st.score || 0) / rounds) : st.score || 0 };
}

function matchView(m, idx) {
  const f = matchFacts(m);
  if (!f) return "";
  const pc = state.pcat;
  const { me, mine, other, rounds, result, st } = f;
  const map = mapInfo(m.metadata);
  const agent = pc.a[me.agent && me.agent.id] || [me.agent ? me.agent.name : "", ""];
  const hsPct = f.shots ? Math.round((f.hs / f.shots) * 100) : 0;
  const scoreText = mine ? mine.rounds.won + " : " + mine.rounds.lost : "—";
  const resultText = result === "win" ? "勝利" : result === "lose" ? "落敗" : result === "draw" ? "平手" : "";
  const teams = m.teams || [];
  let board = "";
  const sorted = (tid) => m.players.filter((x) => x.team_id === tid).sort((a, b) => b.stats.score - a.stats.score);
  const prow = (x) => {
    const ag = pc.a[x.agent && x.agent.id] || ["", ""];
    const ti = tierInfo(x.tier && x.tier.id);
    const acsX = rounds ? Math.round(x.stats.score / rounds) : x.stats.score;
    return "<div class=\"prow" + (x === me ? " me" : "") + "\">" + (ag[1] ? "<img src=\"" + esc(ag[1]) + "\" alt=\"\">" : "<span></span>") +
      "<span class=\"nm\" data-pick=\"" + esc(x.name + "#" + x.tag) + "\" data-region=\"" + esc(state.player.region) + "\">" + esc(x.name) + "<span>#" + esc(x.tag) + "</span></span>" +
      (ti && ti.small ? "<img src=\"" + esc(ti.small) + "\" alt=\"" + esc(ti.name) + "\" title=\"" + esc(ti.name) + "\">" : "<span></span>") +
      "<span class=\"num\">" + acsX + "</span><span class=\"num\">" + x.stats.kills + "/" + x.stats.deaths + "/" + x.stats.assists + "</span></div>";
  };
  if (teams.length >= 2) {
    board = [mine, other].filter(Boolean).map((t) => "<div class=\"team-title " + (t.won ? "win" : "lose") + "\">" + (t === mine ? "我方" : "敵方") + " · " + t.rounds.won + "</div>" +
      "<div class=\"prow head\"><span></span><span>玩家</span><span></span><span class=\"num\">ACS</span><span class=\"num\">K/D/A</span></div>" + sorted(t.team_id).map(prow).join("")).join("");
  } else {
    board = m.players.slice().sort((a, b) => b.stats.score - a.stats.score).map(prow).join("");
  }
  return "<div class=\"match " + result + "\" style=\"--i:" + Math.min(idx, 10) + "\">" + (map.img ? "<div class=\"map-bg\" style=\"background-image:url('" + esc(map.img) + "')\"></div>" : "") +
    "<div class=\"mrow\" data-toggle-match><span class=\"bar\"></span>" + (agent[1] ? "<img class=\"agent\" src=\"" + esc(agent[1]) + "\" alt=\"" + esc(agent[0]) + "\">" : "<span class=\"agent\"></span>") +
    "<div class=\"m-mid\"><div class=\"kda\">" + st.kills + " / " + st.deaths + " / " + st.assists + "</div><div class=\"sub\">" + esc(map.name) + " · " + esc(queueName(m.metadata.queue)) + " · " + esc(agent[0]) + " · " + ago(new Date(m.metadata.started_at).getTime()) + "</div>" +
    "<div class=\"sub\">" + (rounds ? "ACS " + f.acs : "分數 " + (st.score || 0)) + " · 爆頭率 " + hsPct + "% · 傷害 " + (st.damage ? st.damage.dealt : 0) + "</div></div>" +
    "<div class=\"m-score\"><div class=\"score\">" + scoreText + "</div><div class=\"sub\">" + resultText + "</div></div></div>" +
    "<div class=\"board\">" + board + "</div></div>";
}

function pct(a, b) {
  return b ? Math.round((a / b) * 100) : 0;
}

function playerStats(matches) {
  const pc = state.pcat;
  const rows = matches.map((m) => ({ m, f: matchFacts(m) })).filter((x) => x.f);
  if (!rows.length) return "";
  let k = 0;
  let d = 0;
  let a = 0;
  let hs = 0;
  let shots = 0;
  let acsSum = 0;
  let acsN = 0;
  let wins = 0;
  let decided = 0;
  const agents = new Map();
  const maps = new Map();
  for (const { m, f } of rows) {
    k += f.st.kills || 0;
    d += f.st.deaths || 0;
    a += f.st.assists || 0;
    hs += f.hs;
    shots += f.shots;
    if (f.rounds) {
      acsSum += f.acs;
      acsN++;
    }
    const won = f.result === "win";
    if (f.result === "win" || f.result === "lose") {
      decided++;
      if (won) wins++;
    }
    const aid = f.me.agent && f.me.agent.id;
    const ag = agents.get(aid) || { n: 0, w: 0, dec: 0, k: 0, d: 0, name: (pc.a[aid] || [f.me.agent ? f.me.agent.name : ""])[0], icon: (pc.a[aid] || ["", ""])[1] };
    ag.n++;
    ag.k += f.st.kills || 0;
    ag.d += f.st.deaths || 0;
    if (f.result === "win" || f.result === "lose") ag.dec++;
    if (won) ag.w++;
    agents.set(aid, ag);
    const mp = mapInfo(m.metadata);
    const mv = maps.get(mp.name) || { n: 0, w: 0, dec: 0, img: mp.img };
    mv.n++;
    if (f.result === "win" || f.result === "lose") mv.dec++;
    if (won) mv.w++;
    maps.set(mp.name, mv);
  }
  const kd = d ? (k / d).toFixed(2) : String(k);
  const trend = rows.slice().reverse().map(({ f }) => (f.st.deaths ? f.st.kills / f.st.deaths : f.st.kills || 0));
  const n = rows.length;
  let html = "<section class=\"section rv\"><div class=\"sec-head\"><h2 class=\"title\">最近 " + n + " 場。</h2><p class=\"sub\">以目前載入的對戰計算</p></div>" +
    "<div class=\"stat-grid\">" +
    "<div class=\"stat\"><div class=\"v\">" + (decided ? pct(wins, decided) + "%" : "—") + "</div><div class=\"k\">勝率 · " + wins + " 勝 " + (decided - wins) + " 敗</div></div>" +
    "<div class=\"stat\"><div class=\"v\">" + kd + "</div><div class=\"k\">K/D · 平均 " + (k / n).toFixed(1) + " / " + (d / n).toFixed(1) + " / " + (a / n).toFixed(1) + "</div></div>" +
    "<div class=\"stat\"><div class=\"v\">" + pct(hs, shots) + "%</div><div class=\"k\">爆頭率</div></div>" +
    "<div class=\"stat\"><div class=\"v\">" + (acsN ? Math.round(acsSum / acsN) : "—") + "</div><div class=\"k\">平均 ACS</div></div></div>";
  if (trend.length >= 2) html += "<div class=\"card-flat mt\"><h3 class=\"card-title\">K/D 走勢 <small>由舊到新</small></h3>" + spark(trend) + "</div>";
  const agentRows = [...agents.values()].sort((x, y) => y.n - x.n).slice(0, 5);
  const mapRows = [...maps.entries()].filter((x) => x[0]).sort((x, y) => y[1].n - x[1].n).slice(0, 5);
  html += "<div class=\"split mt\"><div class=\"card-flat\"><h3 class=\"card-title\">常用特務</h3>" + agentRows.map((x) => "<div class=\"brk\">" + (x.icon ? "<img src=\"" + esc(x.icon) + "\" alt=\"\">" : "<span></span>") + "<span class=\"brk-name\">" + esc(x.name) + "<small>" + x.n + " 場 · K/D " + (x.d ? (x.k / x.d).toFixed(2) : x.k) + "</small></span><b>" + (x.dec ? pct(x.w, x.dec) + "%" : "—") + "</b></div>").join("") + "</div>" +
    "<div class=\"card-flat\"><h3 class=\"card-title\">地圖</h3>" + mapRows.map(([name, v]) => "<div class=\"brk map\">" + (v.img ? "<img src=\"" + esc(v.img) + "\" alt=\"\">" : "<span></span>") + "<span class=\"brk-name\">" + esc(name) + "<small>" + v.n + " 場</small></span><b>" + (v.dec ? pct(v.w, v.dec) + "%" : "—") + "</b></div>").join("") + "</div></div></section>";
  return html;
}

function drawPlayer() {
  const box = document.getElementById("presult");
  if (!box) return;
  const p = state.player;
  const r = p.result;
  const acc = r.acc;
  const mmr = r.mmr && !r.mmr.error ? r.mmr : null;
  const cardId = acc.card && typeof acc.card === "object" ? acc.card.id : acc.card;
  const card = acc.card && typeof acc.card === "object" && acc.card.wide ? acc.card.wide : cardId ? "https://media.valorant-api.com/playercards/" + encodeURIComponent(cardId) + "/wideart.png" : "";
  const cur = mmr && mmr.current ? tierInfo(mmr.current.tier.id) || { name: mmr.current.tier.name, color: "#ff4655" } : null;
  const small = cardArt(acc.card, "small");
  const ranked = cur && mmr.current.tier.id >= 3;
  let html = "<div class=\"player-hero rv\" style=\"--rank:" + esc(cur && cur.color ? cur.color : "#ff4655") + "\">" + (card ? "<div class=\"card-bg\" style=\"background-image:url('" + esc(card) + "')\"></div>" : "") +
    (small ? "<img class=\"ph-avatar\" src=\"" + esc(small) + "\" alt=\"\">" : "") +
    "<div class=\"ph-main\"><p class=\"eyebrow\">" + esc(String(acc.region || p.region).toUpperCase()) + " · 等級 " + esc(acc.account_level) + "</p><div class=\"player-name\">" + esc(acc.name) + "<span>#" + esc(acc.tag) + "</span></div>" +
    (ranked ? "<div class=\"ph-rank-name\">" + esc(cur.name) + " · " + esc(mmr.current.rr) + " RR</div>" : "") +
    "</div>" + (ranked && cur.large ? "<img class=\"ph-rank\" src=\"" + esc(cur.large) + "\" alt=\"" + esc(cur.name) + "\">" : "") + "</div>";
  if (mmr && mmr.current) {
    const peak = mmr.peak && mmr.peak.tier ? tierInfo(mmr.peak.tier.id) || { name: mmr.peak.tier.name } : null;
    const season = (mmr.seasonal || []).slice(-1)[0];
    const change = mmr.current.last_change || 0;
    html += "<section class=\"section rv\"><div class=\"split\"><div class=\"card-flat\"><div class=\"rank-box\">" + (cur.small ? "<img src=\"" + esc(cur.small) + "\" alt=\"\">" : "") + "<div><span class=\"k\">目前段位</span><div class=\"rank-name\" style=\"color:" + esc(cur.color || "inherit") + "\">" + esc(cur.name) + "</div>" +
      (mmr.current.tier.id >= 3 ? "<div class=\"meta\">" + mmr.current.rr + " RR <span class=\"delta " + (change >= 0 ? "up" : "down") + "\">" + (change >= 0 ? "+" : "") + change + "</span></div><div class=\"rr\" style=\"--rank:" + esc(cur.color || "#ff4655") + "\"><i style=\"width:" + Math.max(0, Math.min(100, mmr.current.rr)) + "%\"></i></div>" : "<div class=\"meta\">還沒有段位</div>") +
      "</div></div>" + rrTrend(r.rrHist) + "</div>" +
      "<div class=\"card-flat\">" + (peak ? "<div class=\"rank-box\">" + (peak.small ? "<img src=\"" + esc(peak.small) + "\" alt=\"\">" : "") + "<div><span class=\"k\">最高段位</span><div class=\"rank-name\">" + esc(peak.name) + "</div><div class=\"meta\">" + esc(mmr.peak.season ? mmr.peak.season.short || "" : "") + "</div></div></div>" : "") +
      (season ? "<div class=\"stat-grid two mt\"><div class=\"stat\"><div class=\"v\">" + season.wins + "</div><div class=\"k\">本季勝場</div></div><div class=\"stat\"><div class=\"v\">" + season.games + "</div><div class=\"k\">本季場數</div></div><div class=\"stat\"><div class=\"v\">" + (season.games ? Math.round((season.wins / season.games) * 100) : 0) + "%</div><div class=\"k\">勝率</div></div><div class=\"stat\"><div class=\"v\">" + esc(season.season ? season.season.short || "" : "") + "</div><div class=\"k\">賽季</div></div></div>" : "") +
      "</div></div></section>";
  } else {
    html += "<div class=\"panel mt rv\"><span class=\"k\">段位</span><p>" + esc(r.mmr && r.mmr.error ? r.mmr.error : "查不到段位資料。") + "</p></div>";
  }
  html += playerStats(r.matches);
  html += "<div class=\"sec-head mt rv\"><h2 class=\"title\">對戰紀錄。</h2><div class=\"seg\" id=\"mode-seg\">" +
    [["", "全部"], ["competitive", "競技"], ["unrated", "一般"], ["swiftplay", "超激進戰"]].map(([v, n]) => "<button type=\"button\" data-mode=\"" + v + "\" class=\"" + ((p.mode || "") === v ? "on" : "") + "\">" + n + "</button>").join("") + "</div></div>";
  html += "<div id=\"match-list\">" + (r.matches.length ? r.matches.map(matchView).join("") : "<div class=\"panel empty\">" + esc(r.matchesError || "最近沒有對戰紀錄。") + "</div>") + "</div>";
  if (r.matches.length >= 10 && r.matches.length < 50) html += "<button class=\"btn ghost block mt\" type=\"button\" id=\"more-matches\">載入更多</button>";
  box.innerHTML = html;
  reveal();
  const more = document.getElementById("more-matches");
  if (more) more.onclick = async () => {
    more.disabled = true;
    try {
      const next = await henrik("matches", { ...p, start: r.matches.length });
      r.matches = r.matches.concat(next);
      drawPlayer();
    } catch (e) {
      toast(e.message, true);
      more.disabled = false;
    }
  };
  document.querySelectorAll("#mode-seg button").forEach((b) => {
    b.onclick = async () => {
      p.mode = b.dataset.mode;
      document.querySelectorAll("#mode-seg button").forEach((x) => x.classList.toggle("on", x === b));
      const list = document.getElementById("match-list");
      list.innerHTML = "<div class=\"skeleton\" style=\"height:72px\"></div><div class=\"skeleton mt\" style=\"height:72px\"></div>";
      try {
        r.matches = await henrik("matches", p);
        r.matchesError = "";
      } catch (e) {
        r.matches = [];
        r.matchesError = e.message;
      }
      drawPlayer();
    };
  });
}

function renderSettings(focusLink) {
  setTitle("設定", "");
  const r = state.me.riot;
  let html = "<div class=\"reveal\">";
  if (r.linked) {
    html += "<div class=\"panel\" style=\"--i:0\"><span class=\"label\">Riot 帳號</span><h3>" + esc(r.gameName) + "<span style=\"color:var(--faint)\">#" + esc(r.tagLine) + "</span></h3>" +
      "<dl class=\"kv\"><dt>地區</dt><dd>" + esc(String(r.region || "").toUpperCase()) + "（伺服器 " + esc(r.shard) + "）</dd>" +
      "<dt>登入狀態</dt><dd>" + (r.tokenValid ? "<span class=\"ok\">有效</span>，" + clock(r.tokenExp) + " 到期" : "<span class=\"bad\">已過期</span>") + "</dd>" +
      "<dt>每天自動同步</dt><dd>" + (r.autoSync ? (r.cookieError ? "<span class=\"bad\">失效</span>" : "<span class=\"ok\">開啟</span>" + (r.cookieOk ? "，上次成功 " + clock(r.cookieOk) : "")) : "關閉") + "</dd>" +
      "<dt>上次同步</dt><dd>" + (state.me.lastSync ? clock(state.me.lastSync) : "—") + "</dd></dl>" +
      "<div class=\"row\"><button class=\"btn small dark\" type=\"button\" data-go=\"relink\">重新連結</button><button class=\"btn ghost small\" type=\"button\" id=\"unlink\">解除連結</button></div></div>";
  }
  if (!r.linked || focusLink) html += "<div style=\"--i:1\" class=\"mt\">" + linkPanel(r.linked) + "</div>";
  if (r.linked) {
    html += "<div class=\"panel\" style=\"--i:2\" id=\"auto-panel\"><span class=\"label\">每天早上 8 點自動同步</span><h3>" + (r.autoSync ? "已開啟" : "開啟自動同步") + "</h3>" +
      "<p>登入網址的權杖大約一小時就失效，沒辦法自己續。要讓伺服器每天 8 點自己抓商店，需要 Riot 登入頁的 <code>ssid</code> cookie，它代表「保持登入」的狀態，不是密碼，通常可以用一個月左右。</p>" +
      (r.cookieError ? "<div class=\"banner\"><div class=\"grow\"><b>上次自動登入失敗</b><p>" + esc(r.cookieError) + "</p></div></div>" : "") +
      "<details class=\"more\"" + (r.autoSync ? "" : " open") + "><summary>怎麼拿 ssid（要用電腦的 Chrome 或 Edge）</summary><ol>" +
      "<li>用上面的「開啟 Riot 登入」登入一次，記得勾「保持登入」。</li>" +
      "<li>回到 <code>auth.riotgames.com</code> 那個分頁（或重開一次登入連結），按 F12 打開開發人員工具。</li>" +
      "<li>上方選「Application」（應用程式），左邊展開 Cookies，點 <code>https://auth.riotgames.com</code>。</li>" +
      "<li>找到名稱是 <code>ssid</code> 的那一列，雙擊 Value 欄全選複製，貼到下面。</li></ol></details>" +
      "<textarea class=\"input mt\" id=\"cookie-in\" placeholder=\"貼上 ssid 的值\" autocomplete=\"off\" spellcheck=\"false\"></textarea>" +
      "<div class=\"row mt\"><button class=\"btn\" type=\"button\" id=\"save-cookie\">儲存並測試</button>" + (r.autoSync ? "<button class=\"btn ghost small\" type=\"button\" id=\"del-cookie\">關閉自動同步</button>" : "") + "</div>" +
      "<p class=\"meta\">ssid 等同於你的登入狀態，只會加密存在你自己的 Cloudflare 資料庫。不想用了就按「關閉自動同步」，或在 Riot 帳號頁登出所有裝置讓它失效。</p></div>";
  }
  html += "<div class=\"panel\" style=\"--i:3\" id=\"push-panel\"><span class=\"label\">通知</span><h3 id=\"push-title\">檢查中…</h3><p id=\"push-text\"></p><div class=\"row\" id=\"push-actions\"></div>" +
    "<p class=\"meta\">願望清單的造型出現，或早上自動同步需要你處理時，會傳通知到開啟過的裝置。目前有 " + state.me.push.devices + " 台裝置開啟。</p></div>";
  html += "<div class=\"panel\" style=\"--i:4\"><span class=\"label\">網站</span><div class=\"row mt\"><button class=\"btn ghost small\" type=\"button\" id=\"logout\">登出這個網站</button></div>" +
    "<p class=\"meta\">商店和段位資料來自 Riot 遊戲用戶端的非官方介面與 HenrikDev，Riot 隨時可能改動，使用風險自負。</p></div>";
  html += "</div>";
  setView(html);
  bindLinkPanel();
  drawPushPanel();
  if (focusLink) {
    const lp = document.getElementById("link-panel");
    if (lp) setTimeout(() => lp.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  }
  const on = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.onclick = fn;
  };
  on("unlink", async () => {
    if (!confirm("確定要解除連結？歷史紀錄和願望清單會保留。")) return;
    await api("/api/riot/unlink", { method: "POST" });
    await refreshMe();
    toast("已解除連結");
    renderSettings(false);
  });
  on("save-cookie", async () => {
    const v = document.getElementById("cookie-in").value.trim();
    if (!v) return toast("先貼上 ssid。", true);
    const b = document.getElementById("save-cookie");
    b.disabled = true;
    b.textContent = "測試中…";
    try {
      await api("/api/riot/cookie", { method: "POST", body: { cookie: v } });
      toast("自動同步已開啟，測試登入成功");
    } catch (e) {
      toast(e.message, true);
    }
    await refreshMe();
    renderSettings(false);
  });
  on("del-cookie", async () => {
    await api("/api/riot/cookie", { method: "DELETE" });
    await refreshMe();
    toast("已關閉自動同步，ssid 已刪除");
    renderSettings(false);
  });
  on("logout", async () => {
    await api("/api/logout", { method: "POST" }).catch(() => {});
    renderLogin();
  });
}

function pushSupport() {
  if (!("serviceWorker" in navigator) || typeof window.PushManager === "undefined" || typeof window.Notification === "undefined") {
    if (IOS && !STANDALONE) return "need_home";
    return IOS ? "old_ios" : "unsupported";
  }
  if (IOS && !STANDALONE) return "need_home";
  return "ok";
}

function keyBytes(b64) {
  const t = b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4);
  const raw = atob(t);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function currentSub() {
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

async function enablePush() {
  if (DEMO) throw new Error("這是展示版，不能開啟通知。部署自己的版本就能用。");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error(IOS ? "通知權限沒有打開。可以到 iPhone 的「設定」→「通知」→「VAL 商店」打開，再回來按一次。" : "通知權限沒有打開，請在瀏覽器的網站設定裡允許通知。");
  const reg = await navigator.serviceWorker.ready;
  const { publicKey } = await api("/api/push/key");
  let sub = await reg.pushManager.getSubscription();
  if (sub) {
    const cur = sub.options && sub.options.applicationServerKey ? new Uint8Array(sub.options.applicationServerKey) : null;
    const want = keyBytes(publicKey);
    if (!cur || cur.length !== want.length || cur.some((b, i) => b !== want[i])) {
      await sub.unsubscribe();
      sub = null;
    }
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
  const r = await api("/api/push/subscribe", { method: "POST", body: { subscription: sub.toJSON(), label: IOS ? "iPhone" : "電腦" } });
  state.me.push = r.push;
}

async function disablePush() {
  const sub = await currentSub();
  if (sub) {
    await api("/api/push/unsubscribe", { method: "POST", body: { endpoint: sub.endpoint } });
    await sub.unsubscribe().catch(() => {});
  }
  await refreshMe();
}

async function drawPushPanel() {
  const title = document.getElementById("push-title");
  const text = document.getElementById("push-text");
  const actions = document.getElementById("push-actions");
  if (!title) return;
  const support = pushSupport();
  if (support === "need_home") {
    title.textContent = "先加到主畫面";
    text.innerHTML = "iPhone 只有主畫面 App 才能收通知。在 Safari 點分享按鈕 <span class=\"share\">" + ICONS.share + "</span>，選「加入主畫面」，從主畫面打開後再來這裡開啟。";
    return;
  }
  if (support === "old_ios") {
    title.textContent = "這支 iPhone 不支援";
    text.textContent = "要 iOS 16.4 以上才能收網頁 App 的通知，更新系統後再來開啟。";
    return;
  }
  if (support === "unsupported") {
    title.textContent = "這個瀏覽器不支援";
    text.textContent = "換用 Chrome、Edge、Firefox 或 iPhone 主畫面 App 就能開啟。";
    return;
  }
  let sub = null;
  try {
    sub = await currentSub();
  } catch {
  }
  const on = !!sub && Notification.permission === "granted";
  title.textContent = on ? "這台裝置已開啟" : "這台裝置還沒開啟";
  text.textContent = on ? "可以傳一則測試通知確認看看。" : "按下面的按鈕，再在跳出的視窗選「允許」。";
  actions.innerHTML = on
    ? "<button class=\"btn small dark\" type=\"button\" id=\"push-test\">傳測試通知</button><button class=\"btn ghost small\" type=\"button\" id=\"push-off\">關閉這台的通知</button>"
    : "<button class=\"btn small\" type=\"button\" id=\"push-on\">開啟通知</button>";
  const bind = (id, fn) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.onclick = async () => {
      el.disabled = true;
      try {
        await fn();
      } catch (e) {
        toast(e.message || "發生錯誤", true);
      }
      if (state.view === "settings" || state.view === "relink") renderSettings(state.view === "relink");
    };
  };
  bind("push-on", async () => {
    await enablePush();
    toast("通知已開啟");
  });
  bind("push-test", async () => {
    await api("/api/push/test", { method: "POST" });
    toast("已送出，幾秒內會跳出通知");
  });
  bind("push-off", async () => {
    await disablePush();
    toast("這台裝置的通知已關閉");
  });
}

function setTitle(title) {
  const t = document.getElementById("topbar-title");
  if (t) t.textContent = title;
  if (typeof document.title === "string") document.title = title + " · VALORANT 商店";
}

function updateDots() {
  const hit = state.wish.some((w) => presentIn(w.id, w.skin_uuid).length);
  document.querySelectorAll(".tab[data-go=\"owned\"]").forEach((t) => {
    let d = t.querySelector(".dot");
    if (hit && !d) {
      d = document.createElement("span");
      d.className = "dot";
      t.appendChild(d);
    } else if (!hit && d) d.remove();
  });
}

function buildNav() {
  document.getElementById("nav").innerHTML = TABS.map((t) => "<button class=\"tab\" type=\"button\" data-go=\"" + t.id + "\"><span>" + t.name + "</span></button>").join("");
  document.getElementById("tabbar").innerHTML = TABS.map((t) => "<button class=\"tab\" type=\"button\" data-go=\"" + t.id + "\">" + ICONS[t.id] + "<span>" + t.name + "</span></button>").join("");
}

function markNav() {
  const v = NAV_OF[state.view] || state.view;
  document.querySelectorAll("[data-go]").forEach((b) => {
    if (b.classList.contains("tab") || b.classList.contains("nav-settings")) b.classList.toggle("on", b.dataset.go === v);
  });
}

function go2(view) {
  const v = VIEWS.includes(view) ? view : "home";
  closeDetail();
  state.view = v;
  if (location.hash !== "#" + v) history.replaceState(null, "", "#" + v);
  markNav();
  VIEW.classList.remove("swap");
  void VIEW.offsetWidth;
  VIEW.classList.add("swap");
  window.scrollTo(0, 0);
  if (v === "home") renderHome();
  else if (v === "store") renderStore();
  else if (v === "night") renderNight();
  else if (v === "owned") renderOwned();
  else if (v === "wish") renderWish();
  else if (v === "history") renderHistory();
  else if (v === "player") renderPlayer();
  else if (v === "settings") renderSettings(false);
  else if (v === "relink") renderSettings(true);
}

function rerender() {
  if (state.view === "wish") renderWish();
  else if (state.view === "owned") renderOwned();
  else renderIfStore();
  if (state.detail) drawDetail();
}

document.addEventListener("click", async (e) => {
  if (e.target.closest("[data-close]")) return closeDetail();
  const goEl = e.target.closest("[data-go]");
  if (goEl) {
    e.preventDefault();
    return go2(goEl.dataset.go);
  }
  const star = e.target.closest("[data-star]");
  if (star) {
    const s = skinOf(star.dataset.star);
    try {
      if (wishedSkin(s)) await removeWish(s);
      else await addWish(s.id);
      rerender();
    } catch (err) {
      toast(err.message, true);
    }
    return;
  }
  const chroma = e.target.closest("[data-chroma]");
  if (chroma && state.detail) {
    state.detail.chroma = Number(chroma.dataset.chroma) || 0;
    state.detail.video = "";
    return drawDetail();
  }
  const video = e.target.closest("[data-video]");
  if (video && state.detail) {
    state.detail.video = video.dataset.video;
    drawDetail();
    const panel = SHEET.querySelector(".sheet-panel");
    if (panel) panel.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  const add = e.target.closest("[data-addwish]");
  if (add) {
    const s = skinOf(add.dataset.addwish);
    try {
      if (wishedSkin(s)) await removeWish(s);
      else await addWish(s.id);
      renderWish();
    } catch (err) {
      toast(err.message, true);
    }
    return;
  }
  const un = e.target.closest("[data-unwish]");
  if (un) {
    try {
      await api("/api/wishlist/" + encodeURIComponent(un.dataset.unwish), { method: "DELETE" });
      await refreshWish();
      renderWish();
    } catch (err) {
      toast(err.message, true);
    }
    return;
  }
  if (e.target.closest("[data-hide-install]")) {
    writeCache(INSTALL_KEY, 1);
    const b = e.target.closest(".install");
    if (b) b.remove();
    return;
  }
  const day = e.target.closest("[data-toggle-day]");
  if (day) return day.parentElement.classList.toggle("open");
  const match = e.target.closest("[data-toggle-match]");
  if (match) return match.parentElement.classList.toggle("open");
  const pick = e.target.closest("[data-pick]");
  if (pick) {
    e.preventDefault();
    const id = parseRiotId(pick.dataset.pick);
    if (!id) return;
    if (state.view !== "player") go2("player");
    const input = document.getElementById("pid");
    if (input) input.value = id.name + "#" + id.tag;
    const sel = document.getElementById("pregion");
    if (sel && pick.dataset.region) sel.value = pick.dataset.region;
    window.scrollTo({ top: 0, behavior: "smooth" });
    lookupPlayer({ ...id, region: pick.dataset.region || "ap", mode: "" });
    return;
  }
  const det = e.target.closest("[data-detail]");
  if (det && !e.target.closest(".cover")) {
    e.preventDefault();
    openDetail(det.dataset.detail);
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeDetail();
});

window.addEventListener("scroll", () => {
  document.documentElement.classList.toggle("scrolled", (window.scrollY || 0) > 8);
}, { passive: true });

window.addEventListener("hashchange", () => {
  const v = location.hash.slice(1);
  if (v && v !== state.view && state.me) go2(v);
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && state.me && (state.view === "store" || state.view === "night" || state.view === "home")) {
    refreshMe().then(() => refreshStore(true)).catch(() => {});
  }
});

function showChrome(on) {
  document.getElementById("tabbar").hidden = !on;
  document.getElementById("topbar").hidden = !on;
  document.getElementById("localnav").hidden = !on;
}

function renderLogin() {
  showChrome(false);
  closeDetail();
  state.me = null;
  VIEW.innerHTML = "<div class=\"login\"><div class=\"login-card\">" +
    "<svg viewBox=\"0 0 100 100\" class=\"brand-mark\" aria-hidden=\"true\"><path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M20 50 L48 22 H80 V54 L52 82 Z M60 36 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 Z\"/></svg>" +
    "<h1 class=\"headline\">VALORANT 商店</h1><p class=\"tagline\">你的私人商店。輸入網站密碼繼續。</p>" +
    "<div class=\"login-field\"><input class=\"input\" id=\"pw\" type=\"password\" autocomplete=\"current-password\" placeholder=\"網站密碼\"><button class=\"login-go\" type=\"button\" id=\"login-btn\" aria-label=\"進入\"><svg viewBox=\"0 0 24 24\"><path d=\"M5 12h13M13 6l6 6-6 6\"/></svg></button></div>" +
    (IOS && !STANDALONE ? "<p class=\"fine\">登入後可以從 Safari 的分享選單「加入主畫面」，當成 App 使用。主畫面 App 第一次打開也要登入一次。</p>" : "") +
    "</div></div>";
  const pw = document.getElementById("pw");
  const btn = document.getElementById("login-btn");
  const submit = async () => {
    btn.disabled = true;
    try {
      await api("/api/login", { method: "POST", body: { password: pw.value } });
      await boot();
    } catch (e) {
      toast(e.message, true);
      btn.disabled = false;
      pw.select();
    }
  };
  btn.onclick = submit;
  pw.onkeydown = (e) => {
    if (e.key === "Enter") submit();
  };
  setTimeout(() => pw.focus(), 300);
}

async function boot() {
  try {
    await refreshMe();
  } catch (e) {
    if (e.status === 401) return;
    VIEW.innerHTML = "<div class=\"panel empty\">" + esc(e.message) + "</div>";
    return;
  }
  showChrome(true);
  buildNav();
  VIEW.innerHTML = "<div class=\"page\"><div class=\"skeleton hero-sk\"></div><div class=\"skeleton tall\"></div></div>";
  try {
    await ensureCat();
  } catch {
    toast("造型資料暫時讀不到，名稱和圖片可能顯示不完整。", true);
    state.cat = { skins: [], lv: {}, tiers: {}, vp: "" };
  }
  await Promise.all([
    refreshWish().catch(() => {}),
    api("/api/store").then((r) => {
      state.store = r.store;
      state.lastNight = r.lastNight;
      state.extras = r.extras || null;
    }).catch(() => {}),
    loadPlayerCatalog().catch(() => null)
  ]);
  updateDots();
  go2(location.hash.slice(1) || "home");
  loadSelf(false).catch(() => {});
  if (storeNeedsSync() && canSync()) doSync(true);
}

if (!DEMO && "serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

boot();

