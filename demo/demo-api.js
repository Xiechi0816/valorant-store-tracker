(function (root) {
  "use strict";

  const VA = "https://valorant-api.com";
  const WISH_KEY = "vs-demo-wish";
  const DAY = 86400000;
  const PRICE = { Select: 875, Deluxe: 1275, Premium: 1775, Exclusive: 2175, Ultra: 2475 };
  const READONLY = "這是展示版，不能變更這個設定。部署自己的版本就能用。";
  const realFetch = root.fetch ? root.fetch.bind(root) : null;
  let catalogPromise = null;
  let playerPromise = null;
  let itemsPromise = null;

  function hash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(list, n, rand) {
    const pool = list.slice();
    const out = [];
    while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    return out;
  }

  function between(rand, lo, hi) {
    return lo + Math.floor(rand() * (hi - lo + 1));
  }

  async function vaGet(path, lang, extra) {
    const q = new URLSearchParams();
    if (lang) q.set("language", lang);
    if (extra) for (const k of Object.keys(extra)) q.set(k, extra[k]);
    const qs = q.toString();
    const r = await realFetch(VA + path + (qs ? "?" + qs : ""));
    if (!r.ok) throw new Error("valorant-api " + r.status);
    return (await r.json()).data;
  }

  function loadCatalog() {
    if (!catalogPromise) {
      catalogPromise = Promise.all([vaGet("/v1/weapons", "zh-TW"), vaGet("/v1/contenttiers", "zh-TW")]).then(([weapons, tiers]) => {
        const dev = {};
        for (const t of tiers) dev[t.uuid] = t.devName;
        const skins = [];
        for (const w of weapons) {
          if (String(w.category || "").includes("Melee")) continue;
          for (const s of w.skins || []) {
            const lv = s.levels && s.levels[0];
            const price = PRICE[dev[s.contentTierUuid]];
            if (!lv || !price) continue;
            if (!(lv.displayIcon || s.displayIcon)) continue;
            skins.push({ level: lv.uuid, skin: s.uuid, zh: s.displayName, weapon: w.displayName, icon: lv.displayIcon || s.displayIcon, tier: dev[s.contentTierUuid], price });
          }
        }
        skins.sort((a, b) => (a.level < b.level ? -1 : 1));
        return skins;
      });
      catalogPromise.catch(() => { catalogPromise = null; });
    }
    return catalogPromise;
  }

  function loadPlayerData() {
    if (!playerPromise) {
      playerPromise = Promise.all([vaGet("/v1/agents", "zh-TW", { isPlayableCharacter: "true" }), vaGet("/v1/maps", "en-US")]).then(([agents, maps]) => {
        const a = agents.map((x) => ({ id: x.uuid, name: x.displayName })).sort((x, y) => (x.id < y.id ? -1 : 1));
        let m = maps.filter((x) => x.tacticalDescription && x.uuid);
        if (!m.length) m = maps.filter((x) => x.uuid && x.displayIcon);
        m = m.map((x) => ({ id: x.uuid, name: x.displayName })).sort((x, y) => (x.id < y.id ? -1 : 1));
        return { agents: a, maps: m };
      });
      playerPromise.catch(() => { playerPromise = null; });
    }
    return playerPromise;
  }

  function loadItems() {
    if (!itemsPromise) {
      const soft = (path) => vaGet(path, "zh-TW").catch(() => []);
      itemsPromise = Promise.all([soft("/v1/bundles"), soft("/v1/buddies"), soft("/v1/sprays"), soft("/v1/playercards")]).then(([bundles, buddies, sprays, cards]) => ({
        bundles: bundles.filter((b) => b.uuid && b.displayName && (b.displayIcon || b.displayIcon2)),
        buddies: buddies.filter((b) => b.uuid && b.displayIcon).map((b) => ({ id: b.levels && b.levels[0] ? b.levels[0].uuid : b.uuid, name: b.displayName, icon: b.displayIcon })),
        sprays: sprays.filter((x) => x.uuid && (x.fullTransparentIcon || x.displayIcon)).map((x) => ({ id: x.uuid, name: x.displayName, icon: x.fullTransparentIcon || x.displayIcon })),
        cards: cards.filter((x) => x.uuid && x.wideArt).map((x) => ({ id: x.uuid, name: x.displayName, icon: x.wideArt }))
      }));
      itemsPromise.catch(() => { itemsPromise = null; });
    }
    return itemsPromise;
  }

  function nextReset(now) {
    return Math.floor(now / DAY) * DAY + DAY;
  }

  function dayKey(ends) {
    return new Date(ends - 23 * 3600000).toISOString().slice(0, 10);
  }

  function nightWindow(ends) {
    const today = Math.floor(nextReset(Date.now()) / DAY);
    const cycle = Math.floor(ends / DAY);
    const pos = (((cycle - today + 3) % 21) + 21) % 21;
    if (pos >= 14) return null;
    return ends + (13 - pos) * DAY;
  }

  function storeFor(skins, ends, now) {
    const day = dayKey(ends);
    const rand = rng(hash("daily:" + day));
    const daily = pick(skins, 4, rand).map((s) => ({ id: s.level, cost: s.price }));
    const nEnds = nightWindow(ends);
    let night = null;
    if (nEnds) {
      const nr = rng(hash("night:" + nEnds));
      night = pick(skins, 6, nr).map((s) => {
        const pct = between(nr, 14, 49);
        return { id: s.level, cost: s.price, final: Math.round(s.price * (1 - pct / 100)), pct };
      });
    }
    return { day, syncedAt: Math.min(now, ends - DAY + between(rand, 60, 900) * 1000), daily, dailyEnds: ends, night, nightEnds: nEnds };
  }

  async function currentStore() {
    const skins = await loadCatalog();
    const now = Date.now();
    return storeFor(skins, nextReset(now), now);
  }

  async function defaultWish() {
    const skins = await loadCatalog();
    const st = await currentStore();
    const byLevel = {};
    for (const s of skins) byLevel[s.level] = s;
    const ids = [st.daily[1].id];
    if (st.night) ids.push(st.night[2].id);
    const rand = rng(hash("wish"));
    for (const s of pick(skins, 3, rand)) if (!ids.includes(s.level)) ids.push(s.level);
    return ids.map((id) => {
      const s = byLevel[id];
      return { id: s.level, skin_uuid: s.skin, name_zh: s.zh, name_en: "", weapon_zh: s.weapon, icon: s.icon, tier: s.tier, added_at: Date.now() };
    });
  }

  async function makeBundle(skins, items, now) {
    const week = Math.floor((now / DAY + 3) / 7);
    const ends = (week + 1) * 7 * DAY - 3 * DAY + 3600000;
    const rand = rng(hash("bundle:" + week));
    const named = [];
    for (const b of items.bundles) {
      const own = skins.filter((s) => s.zh.startsWith(b.displayName + " "));
      if (own.length >= 3) named.push({ b, own });
    }
    let meta = { name: "精選組合包" };
    let picked = pick(skins, 4, rand);
    let prefix = "";
    if (named.length) {
      const hit = named[Math.floor(rand() * named.length)];
      meta = { name: hit.b.displayName, sub: hit.b.displayNameSubText || "", desc: hit.b.extraDescription || hit.b.description || "", icon: hit.b.displayIcon, icon2: hit.b.displayIcon2 || "" };
      picked = pick(hit.own, 5, rand);
      prefix = hit.b.displayName;
    }
    const list = picked.map((s) => {
      const final = Math.round((s.price * 0.67) / 25) * 25;
      return { type: "skin", id: s.level, amount: 1, base: s.price, final, pct: Math.round((1 - final / s.price) * 100) };
    });
    const sameName = (arr) => (prefix ? arr.filter((x) => x.name.startsWith(prefix)) : []);
    const buddy = sameName(items.buddies)[0] || pick(items.buddies, 1, rand)[0];
    const card = sameName(items.cards)[0] || pick(items.cards, 1, rand)[0];
    const spray = sameName(items.sprays)[0] || pick(items.sprays, 1, rand)[0];
    if (buddy) list.push({ type: "buddy", id: buddy.id, amount: 1, base: 475, final: 0, pct: 100, meta: { name: buddy.name, icon: buddy.icon } });
    if (card) list.push({ type: "card", id: card.id, amount: 1, base: 375, final: 0, pct: 100, meta: { name: card.name, icon: card.icon } });
    if (spray) list.push({ type: "spray", id: spray.id, amount: 1, base: 325, final: 0, pct: 100, meta: { name: spray.name, icon: spray.icon } });
    const base = list.reduce((a, x) => a + x.base, 0);
    const final = list.reduce((a, x) => a + x.final, 0);
    return { id: "demo-bundle-" + week, ends, base, final, meta, items: list };
  }

  async function extras() {
    const skins = await loadCatalog();
    const items = await loadItems().catch(() => ({ bundles: [], buddies: [], sprays: [], cards: [] }));
    const now = Date.now();
    const end = nextReset(now);
    const rand = rng(hash("wallet:" + dayKey(end)));
    const week = Math.floor((now / DAY + 3) / 7);
    const ar = rng(hash("acc:" + week));
    const pool = [].concat(
      pick(items.sprays, 2, ar).map((x) => ({ type: "spray", x, kc: 3000 })),
      pick(items.buddies, 1, ar).map((x) => ({ type: "buddy", x, kc: 4000 })),
      pick(items.cards, 1, ar).map((x) => ({ type: "card", x, kc: 2500 }))
    );
    const accessory = pool.length ? { ends: (week + 1) * 7 * DAY - 3 * DAY + 3600000, offers: pool.map((o, i) => ({ offer: "demo-acc-" + i, type: o.type, id: o.x.id, qty: 1, kc: o.kc, meta: { name: o.x.name, icon: o.x.icon } })) } : null;
    return {
      syncedAt: nextReset(now) - DAY + 60000,
      wallet: { vp: between(rand, 1200, 9800), rad: between(rand, 0, 60), kc: between(rand, 2000, 12000) },
      bundles: skins.length ? [await makeBundle(skins, items, now)] : [],
      accessory,
      ownedCount: 42,
      ownedAt: nextReset(now) - DAY + 60000
    };
  }

  async function collection() {
    const skins = await loadCatalog();
    const st = await currentStore();
    const ids = pick(skins, 41, rng(hash("owned"))).map((s) => s.level);
    const extra = st.daily[2] && st.daily[2].id;
    if (extra && !ids.includes(extra)) ids.push(extra);
    return ids;
  }

  function readWish() {
    try {
      const v = JSON.parse(root.localStorage.getItem(WISH_KEY) || "null");
      return Array.isArray(v) ? v : null;
    } catch {
      return null;
    }
  }

  function writeWish(list) {
    try {
      root.localStorage.setItem(WISH_KEY, JSON.stringify(list));
    } catch {
    }
  }

  async function wishList() {
    let list = readWish();
    if (!list) {
      list = await defaultWish();
      writeWish(list);
    }
    return list;
  }

  function me() {
    const now = Date.now();
    return {
      ok: true,
      demo: true,
      riot: { linked: true, gameName: "DemoPlayer", tagLine: "TW1", region: "ap", shard: "ap", tokenValid: true, tokenExp: now + 50 * 60000, autoSync: true, cookieOk: true, cookieError: "" },
      push: { devices: 1 },
      henrik: true,
      lastSync: nextReset(now) - DAY + 60000,
      authorizeUrl: "https://auth.riotgames.com/authorize"
    };
  }

  function account(name, tag, region) {
    const rand = rng(hash("acc:" + name.toLowerCase() + "#" + tag.toLowerCase()));
    return { puuid: "demo-" + hash(name.toLowerCase() + "#" + tag.toLowerCase()).toString(16), name, tag, region: region || "ap", account_level: between(rand, 40, 420), card: null };
  }

  function mmr(name, tag) {
    const rand = rng(hash("mmr:" + name.toLowerCase() + "#" + tag.toLowerCase()));
    const tier = between(rand, 9, 24);
    const peak = Math.min(27, tier + between(rand, 0, 3));
    const games = between(rand, 18, 90);
    return {
      current: { tier: { id: tier }, rr: between(rand, 3, 97), last_change: between(rand, -24, 26) || 12 },
      peak: { tier: { id: peak }, season: { short: "e9a2" } },
      seasonal: [{ season: { short: "e10a2" }, wins: Math.round(games * (0.42 + rand() * 0.16)), games }]
    };
  }

  function mmrHistory(name, tag) {
    const cur = mmr(name, tag).current;
    const rand = rng(hash("hist:" + name.toLowerCase() + "#" + tag.toLowerCase()));
    let elo = cur.tier.id * 100 + cur.rr;
    let change = cur.last_change;
    const history = [];
    let t = Date.now() - 2 * 3600000;
    for (let i = 0; i < 12; i++) {
      const tier = Math.floor(elo / 100);
      history.push({ tier: { id: tier }, rr: elo - tier * 100, last_change: change, elo, date: new Date(t).toISOString() });
      elo -= change;
      change = rand() < 0.54 ? between(rand, 14, 26) : -between(rand, 12, 24);
      t -= between(rand, 50, 400) * 60000;
    }
    return { history };
  }

  const NAMES = ["Nova", "Kairo", "Mochi", "Raze0", "Yuki", "Tofu", "Blitz", "Lumen", "Pika", "Zed", "Orbit", "Sora", "Echo", "Mango", "Vex", "Iris", "Kumo", "Rift"];
  const TAGS = ["TW1", "JP1", "KR1", "8888", "0420", "AP1", "777", "SEA"];

  function makePlayer(rand, id, name, tag, team, agent, tier, rounds, won) {
    const k = Math.max(0, Math.round(rounds * (0.45 + rand() * 0.75) + (won ? 2 : -1)));
    const d = Math.max(1, Math.round(rounds * (0.5 + rand() * 0.45)));
    const a = Math.round(rounds * rand() * 0.45);
    const body = between(rand, 60, 140);
    const head = Math.round(body * (0.15 + rand() * 0.3));
    const leg = between(rand, 2, 14);
    return {
      puuid: id,
      name,
      tag,
      team_id: team,
      agent: { id: agent.id, name: agent.name },
      tier: { id: tier },
      stats: { score: Math.round(k * 210 + a * 55 + rounds * (40 + rand() * 60)), kills: k, deaths: d, assists: a, headshots: head, bodyshots: body, legshots: leg, damage: { dealt: Math.round(k * 140 + rand() * 900) } }
    };
  }

  async function matches(name, tag, mode, start) {
    const data = await loadPlayerData();
    const acc = account(name, tag);
    const base = mmr(name, tag).current.tier.id;
    const list = [];
    const queues = mode ? [mode] : ["competitive", "competitive", "unrated", "swiftplay", "competitive"];
    const begin = Number(start) || 0;
    if (begin >= 30) return list;
    let t = Date.now() - 2 * 3600000;
    for (let i = 0; i < begin + 10; i++) {
      const rand = rng(hash("match:" + acc.puuid + ":" + (mode || "all") + ":" + i));
      const queue = queues[Math.floor(rand() * queues.length)];
      const target = queue === "swiftplay" ? 5 : 13;
      const myWin = rand() < 0.53;
      const loser = queue === "swiftplay" ? between(rand, 0, 4) : between(rand, 3, 11);
      const redWon = myWin;
      const rounds = target + loser;
      const map = data.maps[Math.floor(rand() * data.maps.length)];
      const agents = pick(data.agents, 10, rand);
      const players = [];
      for (let p = 0; p < 10; p++) {
        const team = p < 5 ? "Red" : "Blue";
        const won = team === "Red" ? redWon : !redWon;
        const tier = queue === "competitive" ? Math.max(3, Math.min(27, base + between(rand, -2, 2))) : 0;
        if (p === 0) players.push(makePlayer(rand, acc.puuid, acc.name, acc.tag, team, agents[p], tier, rounds, won));
        else players.push(makePlayer(rand, "demo-" + i + "-" + p, NAMES[between(rand, 0, NAMES.length - 1)] + (p % 3 ? "" : between(rand, 1, 99)), TAGS[between(rand, 0, TAGS.length - 1)], team, agents[p], tier, rounds, won));
      }
      t -= between(rand, 45, 300) * 60000;
      if (i < begin) continue;
      list.push({
        metadata: { match_id: "demo-" + acc.puuid + "-" + i, map: { id: map.id, name: map.name }, queue: { id: queue, name: queue }, started_at: new Date(t).toISOString() },
        players,
        teams: [
          { team_id: "Red", rounds: { won: redWon ? target : loser, lost: redWon ? loser : target }, won: redWon },
          { team_id: "Blue", rounds: { won: redWon ? loser : target, lost: redWon ? target : loser }, won: !redWon }
        ]
      });
    }
    return list;
  }

  function json(body, status) {
    return new Response(JSON.stringify(body), { status: status || 200, headers: { "Content-Type": "application/json" } });
  }

  function readOnly() {
    return json({ ok: false, code: "demo", error: READONLY }, 403);
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  async function handle(url, init) {
    const method = ((init && init.method) || "GET").toUpperCase();
    const p = url.pathname;
    if (p === "/api/me") return json(me());
    if (p === "/api/login") return json({ ok: true });
    if (p === "/api/logout") return json({ ok: true });
    if (p === "/api/store") {
      const st = await currentStore();
      return json({ ok: true, store: st, lastNight: st.night ? st : null, extras: await extras() });
    }
    if (p === "/api/sync") {
      await wait(700);
      return json({ ok: true, store: Object.assign(await currentStore(), { extras: await extras() }) });
    }
    if (p === "/api/collection") return json({ ok: true, owned: await collection(), ownedAt: nextReset(Date.now()) - DAY + 60000 });
    if (p === "/api/history") {
      const skins = await loadCatalog();
      const now = Date.now();
      const end = nextReset(now);
      const limit = Math.min(Number(url.searchParams.get("limit")) || 30, 60);
      const days = [];
      for (let i = 0; i < limit; i++) days.push(storeFor(skins, end - i * DAY, now - i * DAY));
      return json({ ok: true, days });
    }
    if (p === "/api/wishlist" && method === "GET") return json({ ok: true, items: await wishList() });
    if (p === "/api/wishlist" && method === "POST") {
      const b = JSON.parse((init && init.body) || "{}");
      const list = await wishList();
      if (!list.some((w) => w.id === b.id)) list.push({ id: b.id, skin_uuid: b.skin, name_zh: b.nameZh, name_en: b.nameEn, weapon_zh: b.weaponZh, icon: b.icon, tier: b.tier, added_at: Date.now() });
      writeWish(list);
      return json({ ok: true });
    }
    if (p.startsWith("/api/wishlist/") && method === "DELETE") {
      const id = decodeURIComponent(p.slice("/api/wishlist/".length));
      writeWish((await wishList()).filter((w) => w.id !== id));
      return json({ ok: true });
    }
    if (p === "/api/henrik") {
      await wait(350);
      const name = (url.searchParams.get("name") || "").trim();
      const tag = (url.searchParams.get("tag") || "").trim();
      if (!name || !tag) return json({ ok: false, error: "請輸入 名稱#標籤。" }, 400);
      const kind = url.searchParams.get("kind");
      if (kind === "account") return json({ status: 200, data: account(name, tag, url.searchParams.get("region")) });
      if (kind === "mmr") return json({ status: 200, data: mmr(name, tag) });
      if (kind === "mmrhistory") return json({ status: 200, data: mmrHistory(name, tag) });
      if (kind === "matches") return json({ status: 200, data: await matches(name, tag, url.searchParams.get("mode") || "", url.searchParams.get("start")) });
      return json({ ok: false, error: "不支援的查詢" }, 400);
    }
    if (p === "/api/va") return json({ ok: false, error: "展示版沒有後端代理" }, 502);
    return readOnly();
  }

  const demoFetch = async function (input, init) {
    const raw = typeof input === "string" ? input : input && input.url ? input.url : String(input);
    const url = new URL(raw, root.location ? root.location.href : "https://demo.invalid/");
    const sameOrigin = !root.location || url.origin === root.location.origin;
    if (sameOrigin && url.pathname.startsWith("/api/")) {
      try {
        return await handle(url, init);
      } catch (e) {
        return json({ ok: false, error: "展示資料讀不到：" + (e && e.message ? e.message : e) }, 502);
      }
    }
    return realFetch(input, init);
  };

  root.VS_DEMO = true;
  root.fetch = demoFetch;
  root.__vsDemo = { handle, storeFor, nightWindow, dayKey, nextReset, loadCatalog, extras, collection };

  function badge() {
    if (!root.document || !root.document.body) return;
    const cfg = root.VS_DEMO_CONFIG || {};
    const el = root.document.createElement("div");
    el.className = "demo-badge";
    el.innerHTML = "<b>DEMO</b><span>假資料展示版，跟 Riot Games 無關</span>" + (cfg.repo ? "<a href=\"" + cfg.repo + "\" target=\"_blank\" rel=\"noopener\">原始碼</a>" : "");
    root.document.body.appendChild(el);
  }

  if (root.document) {
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", badge);
    else badge();
  }
})(typeof window !== "undefined" ? window : globalThis);
