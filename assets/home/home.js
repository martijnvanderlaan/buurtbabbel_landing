// BuurtBabbel homepage "Het Middelpunt".
//
// Twee canvasverhalen die je met gewoon scrollen bestuurt (geen scroll-jacking):
//  - het begin: een week bekendmakingen van alle gemeenten als stippen, de camera
//    gaat naar Rotterdam en Middelland, het wordt dag vanuit de pin en er komen
//    ringen van 250 m tot 1 km met vier echte bekendmakingen;
//  - het slot: de stippen worden het logo en het logo het app-icoon.
// Verder: de telefoon met de app, reageren, meten zonder cookies en "Beweging uit".
// Zonder JavaScript staat alles als gewone tekst op de pagina.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
function bezier(x1, y1, x2, y2) {
  const bx = (u) => 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u;
  const by = (u) => 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;
  const dx = (u) => 3 * (1 - u) * (1 - u) * x1 + 6 * (1 - u) * u * (x2 - x1) + 3 * u * u * (1 - x2);
  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let u = t;
    for (let i = 0; i < 8; i++) {
      const e = bx(u) - t, d = dx(u);
      if (Math.abs(e) < 1e-5 || d === 0) break;
      u = clamp(u - e / d);
    }
    return by(u);
  };
}
// De bewegingscurves van de app; io voor cameraritten.
const E = { std: bezier(0.2, 0, 0, 1), enter: bezier(0.05, 0.7, 0.1, 1), exit: bezier(0.3, 0, 0.8, 0.15), io: bezier(0.65, 0, 0.35, 1) };
function spring(t, k = 380, z = 0.72) {
  if (t <= 0) return 0;
  const w = Math.sqrt(k), wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * t));
}
const hash = (n) => {
  n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15);
  return (n >>> 0) / 4294967296;
};
const C = {
  z950: [1, 33, 31], z900: [3, 54, 51], z800: [2, 77, 73], z700: [4, 97, 92], z600: [11, 118, 112], z500: [21, 154, 146],
  z400: [49, 191, 182], z300: [120, 216, 208], z200: [173, 234, 228], z100: [213, 246, 242], ink: [12, 24, 25],
  paper: [242, 245, 245], white: [255, 255, 255],
};
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const fmt = (n) => Math.round(n).toLocaleString("nl-NL");
// de kaart overdag: rustig grijsgroen, zodat ringen, pin en bekendmakingen de aandacht houden
const MAP_DAY = rgb(mix(C.paper, C.z700, 0.17));

const params = new URLSearchParams(location.search);
const REC = params.has("rec");
const root = document.documentElement;
const mq = matchMedia("(prefers-reduced-motion: reduce)");
let reduced = mq.matches;

// ---------------------------------------------------------------- toestel en knoppen
const ua = navigator.userAgent || "";
const isAndroid = /android/i.test(ua);
const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const platform = isIOS ? "ios" : isAndroid ? "android" : "desktop";
const storeHref = {};
for (const a of $$("[data-store]")) storeHref[`${a.dataset.store}:${a.dataset.cta}`] = a.href;
if (platform !== "desktop") {
  for (const a of $$("[data-store]")) a.hidden = a.dataset.store !== platform;
  for (const a of $$("[data-store]")) {
    const big = $(".store-big", a), small = $(".store-small", a);
    if (!a.hidden && big && small) { small.textContent = "Gratis"; big.textContent = platform === "ios" ? "Download voor iPhone" : "Download voor Android"; }
  }
}
const float = $("[data-float]");
if (float && platform !== "desktop") {
  float.href = platform === "ios"
    ? "https://apps.apple.com/app/apple-store/id6785822711?pt=122156765&ct=home-float&mt=8"
    : "https://play.google.com/store/apps/details?id=app.buurtbabbel.buurtbabbel&referrer=utm_source%3Dwebsite%26utm_medium%3Dhome%26utm_campaign%3Dhome-float";
}

// ---------------------------------------------------------------- meten zonder cookies
// Zoals assets/share/share.js: geen cookies, niets op het toestel, elke weergave een
// eigen willekeurig id. Alleen op buurtbabbel.app, zodat previews en tests niet meetellen.
const data = (() => { try { return JSON.parse($("#bb-data").textContent); } catch { return {}; } })();
// Eén id per weergave, ook voor het aanmeldblok van het weekoverzicht op deze pagina.
const viewId = (globalThis.bbViewId ??= crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
const measuring = /(^|\.)buurtbabbel\.app$/.test(location.hostname) && !!data.posthogKey && !REC;
function send(event, props = {}) {
  if (!measuring) return;
  let referrer = "$direct";
  try { if (document.referrer) referrer = new URL(document.referrer).host; } catch { /* leeg */ }
  const body = JSON.stringify({
    api_key: data.posthogKey, event, distinct_id: viewId, timestamp: new Date().toISOString(),
    properties: {
      $lib: "buurtbabbel-web", $process_person_profile: false, $current_url: location.origin + location.pathname, $host: location.host,
      $pathname: location.pathname, $referring_domain: referrer,
      $os: isIOS ? "iOS" : isAndroid ? "Android" : "", $device_type: platform === "desktop" ? "Desktop" : "Mobile",
      page: "home", platform, view_id: viewId, ...props,
    },
  });
  // Een adblocker laat fetch mislukken: dat is prima, dus geen foutmelding in de console.
  try { fetch("https://eu.i.posthog.com/i/v0/e/", { method: "POST", body, keepalive: true, mode: "no-cors", headers: { "Content-Type": "text/plain" } }).catch(() => {}); }
  catch { navigator.sendBeacon?.("https://eu.i.posthog.com/i/v0/e/", body); }
}
globalThis.bbSend = send; // voor places.js, dat hier ook zoekt
send("$pageview");
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("[data-cta]");
  if (a) send("web_cta_clicked", { cta: a.dataset.cta, target_host: a.host || null, store: a.dataset.store || null });
});
const seenScenes = new Set();
function sceneSeen(name) {
  if (!name || seenScenes.has(name)) return;
  seenScenes.add(name);
  send("scene_viewed", { scene: name });
}

// ---------------------------------------------------------------- beweging uit
const toggles = $$("[data-motion-toggle]");
function setReduced(v, fromUser = false) {
  reduced = v;
  root.dataset.motion = v ? "off" : "on";
  for (const b of toggles) {
    b.setAttribute("aria-pressed", String(v));
    const l = $(".motion-label", b);
    if (l) l.textContent = v ? "Beweging aan" : "Beweging uit";
    b.setAttribute("aria-label", v ? "Beweging aan" : "Beweging uit");
  }
  story.sceneChanged = -1;
  dirty = true;
  if (fromUser) send("motion_toggled", { motion: v ? "off" : "on" });
}
for (const b of toggles) b.addEventListener("click", () => setReduced(!reduced, true));
mq.addEventListener("change", (e) => setReduced(e.matches));

// ---------------------------------------------------------------- data
const VERSION_WEEK = "/assets/home/data/week.json?v=65af9d7061";
const VERSION_STAD = "/assets/home/data/stad.json?v=36aa6baa2d";
function int16Pairs(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Int16Array(bytes.buffer);
}
const D = { ready: false };
async function loadData() {
  const [week, stad] = await Promise.all([fetch(VERSION_WEEK).then((r) => r.json()), fetch(VERSION_STAD).then((r) => r.json())]);
  const w = int16Pairs(week.points), n = w.length / 2;
  D.wx = new Float32Array(n); D.wy = new Float32Array(n); D.wph = new Float32Array(n); D.wsp = new Float32Array(n);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < n; i++) {
    // de stippen staan op een raster van 100 m; een vaste kleine verschuiving haalt het raster weg
    const x = (w[2 * i] + hash(i * 3 + 1) - 0.5) * 0.1, y = (w[2 * i + 1] + hash(i * 5 + 2) - 0.5) * 0.1;
    D.wx[i] = x; D.wy[i] = y; D.wph[i] = hash(i * 7 + 1) * 6.283; D.wsp[i] = 0.6 + hash(i * 13 + 5) * 1.1;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  D.bbox = [x0, y0, x1, y1];
  D.pin = { x: stad.pin[0] * 0.1, y: stad.pin[1] * 0.1 };
  D.rdam = { x: stad.rotterdam[0] * 0.1, y: stad.rotterdam[1] * 0.1 };
  const unit = stad.unitNear / 1000;
  const near = int16Pairs(stad.near), far = int16Pairs(stad.far);
  D.nx = new Float32Array(near.length / 2); D.ny = new Float32Array(near.length / 2); D.nf = new Float32Array(near.length / 2);
  for (let i = 0; i < D.nx.length; i++) {
    D.nx[i] = D.pin.x + near[2 * i] * unit; D.ny[i] = D.pin.y + near[2 * i + 1] * unit;
    // zachte rand: de gebouwen lopen tussen 1,9 en 2,4 km uit
    D.nf[i] = 1 - inv(1.9, 2.4, Math.hypot(near[2 * i], near[2 * i + 1]) * unit);
  }
  D.fx = new Float32Array(far.length / 2); D.fy = new Float32Array(far.length / 2); D.fd = new Float32Array(far.length / 2);
  for (let i = 0; i < D.fx.length; i++) {
    D.fx[i] = D.pin.x + far[2 * i] * unit; D.fy[i] = D.pin.y + far[2 * i + 1] * unit;
    D.fd[i] = Math.hypot(far[2 * i], far[2 * i + 1]) * unit;
  }
  D.notices = stad.notices.map((s) => ({ x: D.pin.x + s.x / 1000, y: D.pin.y + s.y / 1000, m: s.m }));
  D.ready = true;
}

// ---------------------------------------------------------------- tekenen in stippen
function makeBatch(ctx) {
  // Stippen per kleur in tien doorzichtigheidsbakken: één fill per bak.
  const B = Array.from({ length: 10 }, () => []);
  return {
    put(x, y, r, a, W, H) {
      if (a <= 0.01 || x < -20 || y < -20 || x > W + 20 || y > H + 20) return;
      B[Math.min(9, (a * 10) | 0)].push(x, y, r);
    },
    flush(color) {
      for (let b = 0; b < 10; b++) {
        const L = B[b];
        if (!L.length) continue;
        ctx.globalAlpha = (b + 0.5) / 10;
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let i = 0; i < L.length; i += 3) {
          const r = L[i + 2];
          if (r < 1.5) ctx.rect(L[i] - r, L[i + 1] - r, 2 * r, 2 * r);
          else { ctx.moveTo(L[i] + r, L[i + 1]); ctx.arc(L[i], L[i + 1], r, 0, 6.2832); }
        }
        ctx.fill();
        L.length = 0;
      }
      ctx.globalAlpha = 1;
    },
  };
}
function markPath(ctx, k, ox, oy) {
  ctx.beginPath();
  ctx.arc(ox - 37.5 * k, oy, 15 * k, 0, 6.2832);
  ctx.moveTo(ox + 52.5 * k, oy); ctx.arc(ox + 37.5 * k, oy, 15 * k, 0, 6.2832);
  ctx.moveTo(ox + 15 * k, oy); ctx.arc(ox, oy, 15 * k, 0, 6.2832);
  ctx.moveTo(ox + 10.6066 * k, oy + 10.6066 * k); ctx.lineTo(ox, oy + 21.2132 * k); ctx.lineTo(ox - 10.6066 * k, oy + 10.6066 * k); ctx.closePath();
}
// binnen het teken, of tot d (in tekeneenheden) erbuiten: dan sluiten de stippen na het knippen aan op de rand
const inMark = (x, y, d = 0) => {
  const r2 = (15 + d) ** 2;
  return (x + 37.5) ** 2 + y * y <= r2 || (x - 37.5) ** 2 + y * y <= r2 || x * x + y * y <= r2 ||
    (y >= 10.6066 - d && y <= 21.2132 + d && Math.abs(x) <= 21.2132 + d * 1.4142 - y);
};
function logoMatrix(cx, oy, k, g) {
  const pts = [];
  for (let row = 0, py = -15 * k - g; py <= 21.3 * k + g; row++, py += g * 0.866) {
    for (let px = -52.5 * k - g + (row % 2 ? g / 2 : 0); px <= 52.5 * k + g; px += g) if (inMark(px / k, py / k, (g * 0.6) / k)) pts.push({ x: cx + px, y: oy + py });
  }
  return pts.sort((a, b) => a.x - b.x || a.y - b.y);
}
function sizeCanvas(cv) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = cv.clientWidth || innerWidth, H = cv.clientHeight || innerHeight;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  return { W, H, dpr };
}
const isMobile = (W, H) => W < 820 || W / H < 1;

// ---------------------------------------------------------------- het begin
const story = {
  el: $(".story"), stage: $(".story-stage"), cv: $(".story-canvas"),
  hero: $(".layer-hero"), zoom: $(".layer-zoom"), odh: $(".layer-odh"), hint: $(".scroll-hint"),
  items: $$(".odh-item"), bar: $(".bar"), sceneChanged: -1, fadeT0: -1e9, hot: -1, active: true,
};
story.ctx = story.cv?.getContext("2d");
story.batch = story.ctx && makeBatch(story.ctx);
story.el?.classList.add("is-live");
const RINGS = [250, 500, 1000];
const SCENE_P = [0.03, 0.3, 0.92];
const sceneOf = (p) => (p < 0.14 ? 0 : p < 0.52 ? 1 : 2);
const pointer = { x: -1e4, y: -1e4, a: 0 };

function storyLayout() {
  const s = story;
  if (!s.cv || !D.ready) return;
  Object.assign(s, sizeCanvas(s.cv));
  const { W, H } = s;
  s.mobile = isMobile(W, H);
  s.area = s.mobile ? { x: 0, y: H * 0.44, w: W, h: H * 0.56 } : { x: W * 0.42, y: 88, w: W * 0.58, h: H - 120 };
  const ax = s.area.x + s.area.w / 2, ay = s.area.y + s.area.h / 2, m = Math.min(s.area.w, s.area.h);
  const [x0, y0, x1, y1] = D.bbox;
  s.K0 = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, s: Math.min(s.area.w / (x1 - x0), s.area.h / (y1 - y0)) * 0.92, ax, ay };
  s.K1 = { cx: lerp(D.pin.x, D.rdam.x, 0.5), cy: lerp(D.pin.y, D.rdam.y, 0.5), s: m / 12, ax, ay };
  // Middelland: op de telefoon staat de lijst bovenin, dus de pin zit onderin het scherm
  const ayM = s.mobile ? Math.max(H * 0.74, H - 190) : ay;
  s.K2 = { cx: D.pin.x, cy: D.pin.y, s: (s.mobile ? 0.62 : 0.5) * m, ax: s.mobile ? W / 2 : ax, ay: ayM };
  // op de telefoon staat de tekst boven de kaart: daar komt een waas achter
  const bottom = (el) => (el ? el.offsetTop + el.offsetHeight : 0);
  s.zoomBottom = bottom(s.zoom); s.odhBottom = bottom(s.odh);
  // ringen: stippen op vaste afstanden, die vanaf boven rondgaan
  const sp = s.mobile ? 8.5 : 10;
  s.rings = RINGS.map((rm) => {
    const r = (rm / 1000) * s.K2.s;
    return { m: rm, r, n: Math.max(16, Math.round((2 * Math.PI * r) / sp)) };
  });
}

function zoomI(A, B, u) {
  const sc = Math.exp(lerp(Math.log(A.s), Math.log(B.s), u));
  const w = (1 / A.s - 1 / sc) / (1 / A.s - 1 / B.s);
  return { cx: lerp(A.cx, B.cx, w), cy: lerp(A.cy, B.cy, w), s: sc, ax: lerp(A.ax, B.ax, u), ay: lerp(A.ay, B.ay, u) };
}
function cam(p) {
  const s = story;
  if (p <= 0.08) return s.K0;
  if (p <= 0.34) return zoomI(s.K0, s.K1, E.io(inv(0.08, 0.34, p)));
  if (p <= 0.5) return zoomI(s.K1, s.K2, E.io(inv(0.34, 0.5, p)));
  return s.K2;
}
const toS = (c, x, y) => [c.ax + (x - c.cx) * c.s, c.ay + (y - c.cy) * c.s];

function label(ctx, text, x, y, a, col, align = "center", halo = null, size = 13) {
  if (a <= 0.01) return;
  ctx.font = `600 ${size}px Figtree, system-ui, sans-serif`;
  ctx.textAlign = align;
  if (halo) { ctx.lineJoin = "round"; ctx.lineWidth = 5; ctx.strokeStyle = rgb(halo, a); ctx.strokeText(text, x, y); }
  ctx.fillStyle = rgb(col, a);
  ctx.fillText(text, x, y);
}
function show(el, a, dy = 0) {
  if (!el) return;
  el.style.opacity = a;
  el.style.transform = dy ? `translateY(${dy}px)` : "";
  el.style.visibility = a <= 0.001 ? "hidden" : "visible";
}

function storyFrame(pRaw, T) {
  const s = story, ctx = s.ctx;
  if (!ctx || !D.ready || !s.K0) return;
  const { W, H, dpr } = s;
  let p = pRaw;
  if (reduced) {
    const sc = sceneOf(pRaw);
    if (sc !== s.sceneChanged) { s.sceneChanged = sc; s.fadeT0 = T; }
    p = SCENE_P[sc];
  }
  const intro = reduced ? 1e6 : T;
  const c = cam(p);
  const [px, py] = toS(c, D.pin.x, D.pin.y);
  const dayU = E.io(inv(0.5, 0.6, p));
  const Rfar = Math.hypot(Math.max(px, W - px), Math.max(py, H - py));
  const Rday = dayU >= 1 ? 1e6 : dayU * Rfar * 1.02, R2 = Rday * Rday;
  const isDay = (x, y) => dayU > 0 && (x - px) * (x - px) + (y - py) * (y - py) < R2;
  const B = s.batch;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // nacht, en de dag die vanuit de pin opkomt
  if (dayU < 1) {
    ctx.fillStyle = rgb(C.z950); ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(c.ax, c.ay, 0, c.ax, c.ay, Math.max(W, H) * 0.7);
    g.addColorStop(0, rgb(C.z900, 0.95)); g.addColorStop(1, rgb(C.z950, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (dayU > 0) {
    ctx.fillStyle = rgb(C.paper);
    if (dayU >= 1) ctx.fillRect(0, 0, W, H);
    else {
      ctx.beginPath(); ctx.arc(px, py, Rday, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = rgb(C.z400, 0.7 * (1 - dayU)); ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = rgb(C.z400, 0.25 * (1 - dayU)); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(px, py, Rday + 14, 0, 6.2832); ctx.stroke();
    }
  }

  const zoomK = inv(Math.log(s.K0.s), Math.log(s.K2.s), Math.log(c.s));
  // de kaart van Rotterdam: verder weg land (raster 220 m), dichtbij gebouwen (raster 36 m).
  // De stippen groeien mee met de zoom, zodat straten als lege lijnen leesbaar blijven.
  const farA = E.std(inv(0.16, 0.3, p)) * (1 - E.std(inv(0.42, 0.5, p)));
  if (farA > 0) {
    const r = clamp(0.22 * c.s * 0.2, 0.8, 3);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < D.fx.length; i++) {
        const [x, y] = toS(c, D.fx[i], D.fy[i]);
        if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
        const day = isDay(x, y);
        if (day !== (pass === 1)) continue;
        B.put(x, y, r, farA * (1 - inv(6, 9, D.fd[i])) * (day ? 0.8 : 0.75), W, H);
      }
      B.flush(pass ? MAP_DAY : rgb(C.z700));
    }
  }
  const nearA = E.std(inv(0.3, 0.46, p));
  if (nearA > 0) {
    const r = clamp(0.036 * c.s * (s.mobile ? 0.3 : 0.26), 0.6, 4);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < D.nx.length; i++) {
        const [x, y] = toS(c, D.nx[i], D.ny[i]);
        if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
        const day = isDay(x, y);
        if (day !== (pass === 1)) continue;
        B.put(x, y, r, nearA * D.nf[i] * (day ? 1 : 0.55), W, H);
      }
      B.flush(pass ? MAP_DAY : rgb(C.z700));
    }
  }

  // de week: elke bekendmaking een stip
  const rW = (s.mobile ? 1.05 : 1.25) * lerp(1, 2.1, zoomK);
  const hover = !reduced && pointer.a > 0 && p < 0.16;
  // overdag gaat het over de vier bekendmakingen uit de app: de weekstippen maken plaats
  const weekA = 1 - E.std(inv(0.52, 0.6, p));
  for (let pass = 0; pass < 2 && weekA > 0; pass++) {
    for (let i = 0; i < D.wx.length; i++) {
      let [x, y] = toS(c, D.wx[i], D.wy[i]);
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      if (hover) {
        const dx = x - pointer.x, dy = y - pointer.y, d = Math.hypot(dx, dy);
        if (d < 90 && d > 0.01) { const f = (1 - d / 90) ** 2 * 18 * pointer.a; x += (dx / d) * f; y += (dy / d) * f; }
      }
      const day = isDay(x, y);
      if (day !== (pass === 1)) continue;
      const ia = reduced ? 1 : clamp((intro - D.wph[i] * 60) / 700);
      const tw = reduced ? 0.85 : 0.6 + 0.4 * Math.sin((T / 1000) * D.wsp[i] + D.wph[i]);
      B.put(x, y, rW, ia * tw * (day ? 0.85 : 1) * weekA, W, H);
    }
    B.flush(rgb(pass ? C.z600 : C.z300));
  }

  // nieuwe bekendmakingen lichten op (alleen 's nachts, in het begin)
  if (!reduced && p < 0.2) {
    ctx.lineWidth = 1.2;
    for (let j = 0; j < 8; j++) {
      const slot = Math.floor(T / 260) - j, age = (T - slot * 260) / 1600;
      if (age < 0 || age > 1) continue;
      const i = Math.floor(hash(slot * 31 + 7) * D.wx.length);
      const [x, y] = toS(c, D.wx[i], D.wy[i]);
      ctx.strokeStyle = rgb(C.white, (1 - age) * 0.75 * (1 - inv(0.1, 0.2, p)));
      ctx.beginPath(); ctx.arc(x, y, 2 + 12 * E.std(age), 0, 6.2832); ctx.stroke();
    }
  }

  // ringen op 250 m, 500 m en 1 km: dezelfde afstanden als in de app
  if (p > 0.55) {
    ctx.font = `600 ${s.mobile ? 12 : 13}px Figtree, system-ui, sans-serif`;
    s.rings.forEach((ring, i) => {
      const u = reduced ? (p > 0.6 ? 1 : 0) : inv(0.56 + 0.03 * i, 0.66 + 0.03 * i, p);
      if (u <= 0) return;
      const rr = (s.mobile ? 2 : 2.4) - i * 0.25;
      for (let j = 0; j < ring.n; j++) {
        const f = j / ring.n, a = clamp((u * 1.15 - f) * 12);
        if (a <= 0) continue;
        const ang = -Math.PI / 2 + f * 6.2832;
        const wave = reduced ? 0.9 : 0.8 + 0.2 * Math.sin((T / 1000) * 2 - f * 12 - i);
        B.put(px + Math.cos(ang) * ring.r, py + Math.sin(ang) * ring.r, rr * (0.6 + 0.4 * a), a * wave, W, H);
      }
      B.flush(rgb(C.z600));
      // het label staat op de ring, linksonder; past dat niet, dan linksboven
      const la = E.std(inv(0.62 + 0.03 * i, 0.66 + 0.03 * i, p));
      if (la <= 0) return;
      const text = ring.m >= 1000 ? `${ring.m / 1000} km` : `${ring.m} m`, tw = ctx.measureText(text).width;
      let lx = px - ring.r * 0.7071, ly = py + ring.r * 0.7071;
      if (ly > H - 16 || lx < tw / 2 + 12) { ly = py - ring.r * 0.7071; }
      if (ly < 80 || lx < tw / 2 + 12) return;
      ctx.globalAlpha = la;
      ctx.fillStyle = rgb(C.paper);
      ctx.beginPath(); ctx.roundRect(lx - tw / 2 - 7, ly - 11, tw + 14, 22, 11); ctx.fill();
      ctx.fillStyle = rgb(C.z700); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(text, lx, ly + 0.5);
      ctx.textBaseline = "alphabetic"; ctx.globalAlpha = 1;
    });
  }

  // de pin valt in de buurt
  const pinU = inv(0.44, 0.52, p);
  if (pinU > 0) {
    const drop = reduced ? 1 : spring(pinU * 0.9), k = s.mobile ? 0.6 : 0.72, a = clamp(pinU * 3);
    const oy = py - (1 - drop) * 70 - 21.2 * k;
    ctx.fillStyle = rgb(C.ink, 0.18 * a);
    ctx.beginPath(); ctx.ellipse(px, py + 2, 9 * clamp(drop), 3 * clamp(drop), 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = rgb(dayU > 0 ? C.z600 : C.z400, a);
    ctx.beginPath(); ctx.arc(px, oy, 15 * k, 0, 6.2832);
    ctx.moveTo(px + 10.6066 * k, oy + 10.6066 * k); ctx.lineTo(px, oy + 21.2132 * k); ctx.lineTo(px - 10.6066 * k, oy + 10.6066 * k); ctx.fill();
    ctx.fillStyle = rgb(C.white, a);
    ctx.beginPath(); ctx.arc(px, oy, 5.2 * k, 0, 6.2832); ctx.fill();
  }

  // de vier bekendmakingen, genummerd zoals in de lijst
  s.markers = [];
  D.notices.forEach((n, i) => {
    const a = E.std(inv(0.64 + i * 0.03, 0.69 + i * 0.03, p));
    if (a <= 0) return;
    const [mx, my] = toS(c, n.x, n.y);
    const hot = s.hot === i;
    const r = (s.mobile ? 10 : 12) * (0.6 + 0.4 * spring(a * 0.9, 520, 0.55)) * (hot ? 1.18 : 1);
    s.markers.push({ x: mx, y: my, r });
    ctx.fillStyle = rgb(hot ? C.z700 : C.z600, a);
    ctx.beginPath(); ctx.arc(mx, my, r, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = rgb(C.white, a); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = rgb(C.white, a);
    ctx.font = `800 ${s.mobile ? 11 : 13}px Gabarito, system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), mx, my + 0.5);
    ctx.textBaseline = "alphabetic";
  });

  // plaatsnamen tijdens de rit
  const [rx, ry] = toS(c, D.rdam.x, D.rdam.y);
  label(ctx, "Rotterdam", rx, ry - 18, 0.9 * E.std(inv(0.22, 0.27, p)) * (1 - E.std(inv(0.34, 0.38, p))), C.z100);
  const buurtA = E.std(inv(0.44, 0.48, p)) * (1 - E.std(inv(0.56, 0.6, p)));
  label(ctx, "Middelland", px, py + 28, 0.95 * buurtA, isDay(px, py + 24) ? C.z700 : C.z100);

  // tekst blijft leesbaar: een zachte waas achter de tekst (telefoon: bovenin, computer: links)
  if (s.mobile) {
    const veil = (yb, col, a) => {
      if (a <= 0.01) return;
      const g = ctx.createLinearGradient(0, 0, 0, yb + 70);
      g.addColorStop(0, rgb(col, 0.9 * a)); g.addColorStop(clamp((yb - 10) / (yb + 70)), rgb(col, 0.85 * a)); g.addColorStop(1, rgb(col, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, yb + 70);
    };
    veil(s.zoomBottom, C.z950, E.std(inv(0.13, 0.19, p)) * (1 - E.std(inv(0.4, 0.46, p))));
    veil(s.odhBottom, C.paper, dayU * E.std(inv(0.56, 0.62, p)));
  } else {
    const night = 1 - dayU, cw = Math.min(W * 0.5, 700);
    const g = ctx.createLinearGradient(0, 0, cw, 0);
    const col = dayU >= 1 ? C.paper : C.z950;
    g.addColorStop(0, rgb(col, dayU >= 1 ? 0.9 : 0.75 * night)); g.addColorStop(0.7, rgb(col, dayU >= 1 ? 0.6 : 0.4 * night)); g.addColorStop(1, rgb(col, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, H);
  }

  // Beweging uit: scènes als stilstaande beelden met een korte overgang
  if (reduced) {
    const f = 1 - clamp((T - s.fadeT0) / 200);
    if (f > 0) { ctx.fillStyle = rgb(dayU >= 1 ? C.paper : C.z950, f); ctx.fillRect(0, 0, W, H); }
  }
  storyOverlays(p, T, dayU, px, py, Rday);
}

let countStarted = -1;
function storyOverlays(p, T, dayU, px, py, Rday) {
  const s = story;
  const out = E.exit(inv(0.07, 0.13, p));
  show(s.hero, 1 - out, -40 * out);
  const za = E.std(inv(0.15, 0.21, p)) * (1 - E.exit(inv(0.38, 0.44, p)));
  show(s.zoom, za, (1 - E.std(inv(0.15, 0.21, p))) * 24);
  const oa = E.std(inv(0.58, 0.64, p));
  show(s.odh, oa, (1 - oa) * 24);
  s.items.forEach((el, i) => {
    const a = E.std(inv(0.64 + i * 0.03, 0.69 + i * 0.03, p));
    el.style.opacity = a;
    el.style.transform = `translateY(${(1 - a) * 12}px)`;
  });
  if (s.hint) s.hint.style.opacity = 1 - inv(0.01, 0.05, p);
  if (1 - out > 0.5) sceneSeen("hero");
  if (za > 0.5) sceneSeen("zoom");
  if (oa > 0.5) sceneSeen("om_de_hoek");

  // het teken in de kop: de stippen ploppen, babbelen, en de middelste wordt de pin
  const marks = s.heroMarks || (s.heroMarks = $$(".hero-mark .hm"));
  marks.forEach((el, i) => {
    const t = (T - 300 - i * 120) / 1000;
    const pop = reduced ? 1 : spring(clamp(t, 0, 2), 520, 0.55);
    const bab = reduced ? 0 : T > 700 && T < 1500 ? Math.max(0, Math.sin(((T - 700 - i * 110) / 1000) * 2 * Math.PI * 1.6)) * 7 * (1 - clamp((T - 1200) / 300)) : 0;
    el.setAttribute("transform", `translate(${(i - 1) * 37.5} ${-bab}) scale(${Math.max(0.001, pop)}) translate(${-(i - 1) * 37.5} 0)`);
    el.style.opacity = pop > 0.02 ? 1 : 0;
  });
  const tipU = reduced ? 1 : spring(clamp((T - 1450) / 1000, 0, 2), 380, 0.72);
  const tip = s.heroTip || (s.heroTip = $(".hero-mark .hm-tip"));
  const mid = s.heroMid || (s.heroMid = $(".hero-mark .hm-2 circle"));
  if (tip && mid) {
    tip.setAttribute("d", `M10.6066 10.6066L0 ${10.6066 + 10.6066 * clamp(tipU, 0, 1.2)}L-10.6066 10.6066Z`);
    mid.style.fill = tipU > 0.02 ? "" : "#fff";
    tip.style.opacity = tipU > 0.02 ? 1 : 0;
  }
  // de teller telt op als de pagina net open is
  const num = s.num || (s.num = $(".count-num"));
  if (num) {
    if (countStarted < 0) countStarted = T < 400 && !reduced ? T : 1e9;
    const u = countStarted > 1e8 ? 1 : E.std(clamp((T - countStarted - 500) / 1400));
    const txt = fmt(Number(num.dataset.count) * u);
    if (num.textContent !== txt) num.textContent = txt;
  }

  // de balk: licht of donker, afhankelijk van wat eronder ligt
  if (s.stage && s.stage.classList.contains("is-day") !== dayU >= 0.98) s.stage.classList.toggle("is-day", dayU >= 0.98);
  const barDay = dayU >= 1 || (dayU > 0 && Math.hypot(story.W / 2 - px, 32 - py) < Rday);
  s.tone = barDay ? "light" : "dark";
}

// ---------------------------------------------------------------- het slot
const finale = { el: $(".finale"), cv: $(".finale-canvas"), text: $(".finale-text"), active: false };
finale.ctx = finale.cv?.getContext("2d");
finale.batch = finale.ctx && makeBatch(finale.ctx);
function finaleLayout() {
  const f = finale;
  if (!f.cv || !D.ready) return;
  Object.assign(f, sizeCanvas(f.cv));
  const { W, H } = f;
  f.mobile = isMobile(W, H);
  f.S = f.mobile ? Math.min(W * 0.36, 150) : Math.min(H * 0.22, 190);
  // icoon en tekst samen ongeveer in het midden van het scherm
  f.icx = W / 2; f.icy = f.mobile ? H * 0.3 : H * 0.36;
  const lw = f.mobile ? Math.min(W * 0.8, 360) : Math.min(W * 0.46, 600), k = lw / 105, g = f.mobile ? 7.4 : 10;
  f.LG = { k, g, cx: W / 2, oy: f.icy - 3.1 * k };
  f.logo = logoMatrix(f.LG.cx, f.LG.oy, k, g);
  // waar de stippen vandaan komen: heel Nederland, klein in het midden
  const [x0, y0, x1, y1] = D.bbox;
  const sc = Math.min(W * 0.7 / (x1 - x0), H * 0.62 / (y1 - y0)) * (f.mobile ? 0.95 : 0.8);
  f.nl = { sc, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, ax: W / 2, ay: H * (f.mobile ? 0.44 : 0.48) };
  const n = f.logo.length, step = D.wx.length / n;
  f.src = [];
  for (let i = 0; i < n; i++) {
    const k2 = Math.floor(i * step);
    f.src.push({ x: f.nl.ax + (D.wx[k2] - f.nl.cx) * sc, y: f.nl.ay + (D.wy[k2] - f.nl.cy) * sc });
  }
  f.src.sort((a, b) => a.x - b.x || a.y - b.y);
  if (f.text) f.text.style.top = `${f.icy + f.S / 2 + (f.mobile ? 28 : 40)}px`;
}
function finaleFrame(q, T) {
  const f = finale, ctx = f.ctx;
  if (!ctx || !D.ready || !f.logo) return;
  if (reduced) q = q < 0.35 ? 0.05 : 1;
  const { W, H, dpr } = f, B = f.batch;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = rgb(C.paper); ctx.fillRect(0, 0, W, H);
  const nlA = 1;
  const fly = E.io(inv(0.14, 0.46, q)), grow = inv(0.46, 0.52, q), solid = inv(0.5, 0.56, q);
  // eerst krimpt het teken tot icoonmaat, dan groeit de tegel erachter
  const shrink = E.io(inv(0.55, 0.63, q)), icon = E.std(inv(0.6, 0.7, q));
  // Nederland in stippen; wie niet meedoet aan het logo, verdwijnt
  const rest = nlA * (1 - E.std(inv(0.14, 0.3, q)));
  if (rest > 0) {
    const { sc, cx, cy, ax, ay } = f.nl;
    for (let i = 0; i < D.wx.length; i += 2) B.put(ax + (D.wx[i] - cx) * sc, ay + (D.wy[i] - cy) * sc, 1.1, rest * 0.55, W, H);
    B.flush(rgb(C.z600));
  }
  const n = f.logo.length, rT = f.LG.g * lerp(0.34, 0.72, E.std(grow));
  if (solid < 1) {
    for (let i = 0; i < n; i++) {
      const sP = f.src[i], t = f.logo[i];
      const st = E.std(clamp(fly * 1.25 - (i / n) * 0.25));
      B.put(lerp(sP.x, t.x, st), lerp(sP.y, t.y, st), lerp(1.2, rT, st), nlA, W, H);
    }
    if (grow > 0) { ctx.save(); markPath(ctx, f.LG.k, f.LG.cx, f.LG.oy); ctx.clip(); }
    B.flush(rgb(C.z600));
    if (grow > 0) ctx.restore();
  }
  // het teken wordt het app-icoon
  const k2 = (f.S * 0.7) / 105;
  const k = lerp(f.LG.k, k2, shrink), oy = lerp(f.LG.oy, f.icy - 3.1 * k2, shrink);
  if (icon > 0) {
    const S = f.S * (reduced ? 1 : spring(icon, 380, 0.72)), r = S * 0.225;
    ctx.save();
    ctx.shadowColor = rgb(C.z600, 0.35 * icon); ctx.shadowBlur = 50 * icon; ctx.shadowOffsetY = 20 * icon;
    ctx.fillStyle = rgb(C.z600, clamp(icon * 1.5));
    ctx.beginPath(); ctx.roundRect(f.icx - S / 2, f.icy - S / 2, S, S, r); ctx.fill();
    ctx.restore();
  }
  if (solid > 0) {
    ctx.fillStyle = rgb(mix(C.z600, C.white, icon), solid);
    markPath(ctx, k, f.LG.cx, oy); ctx.fill();
  }
  const ta = E.std(inv(0.66, 0.76, q));
  show(f.text, ta, (1 - ta) * 18);
  if (ta > 0.5) sceneSeen("download");
}

// ---------------------------------------------------------------- de telefoon
const phone = $(".phone");
const steps = $$(".app-step");
let screen = "";
function phoneStep() {
  if (!phone || !steps.length) return;
  const mobile = innerWidth < 960;
  let active = steps[0];
  for (const st of steps) if (st.getBoundingClientRect().top < innerHeight * (mobile ? 0.8 : 0.55)) active = st;
  const next = active.dataset.screen;
  if (next === screen) return;
  screen = next;
  phone.dataset.screen = next === "odh" ? "odh" : "vandaag";
  const scroll = $(".ph-scroll", phone), wk = $(".ph-weekend", phone);
  let shift = 0;
  if (next === "weekend" && wk) shift = wk.offsetTop - 10;
  else if (next === "vandaag" && mobile) shift = vandaagShift();
  if (scroll) scroll.style.transform = shift ? `translateY(${-shift}px)` : "";
  for (const st of steps) st.classList.toggle("is-active", st === active);
  sceneSeen(active.dataset.scene);
}
// Op lage telefoons valt de onderkant van de telefoon zacht weg (zie .phone in home.css). Schuif het
// scherm Vandaag dan net zo ver op dat de kaart met "Ik ga" helemaal in beeld staat.
function vandaagShift() {
  const heard = $(".ph-heard", phone), view = $(".ph-vandaag", phone), col = phone.parentElement;
  if (!heard || !view || !col) return 0;
  const barH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar-h")) || 58;
  const sh = parseFloat(getComputedStyle(col, "::before").height) - barH - 38;
  if (!(sh > 0)) return 0;
  const bottom = view.getBoundingClientRect().top - phone.getBoundingClientRect().top + heard.offsetTop + heard.offsetHeight;
  return Math.round(Math.min(Math.max(0, bottom - (sh - 56)), heard.offsetTop - 8));
}
const ikGa = $("[data-ik-ga]");
ikGa?.addEventListener("click", () => {
  const on = ikGa.getAttribute("aria-pressed") !== "true";
  ikGa.setAttribute("aria-pressed", String(on));
  $("span", ikGa).textContent = on ? "Je gaat" : "Ik ga";
  $("use", ikGa).setAttribute("href", on ? "#i-check" : "#i-plus");
  ikGa.classList.remove("is-pop"); void ikGa.offsetWidth; if (!reduced) ikGa.classList.add("is-pop");
  send("web_demo_tapped", { demo: "ik_ga", on });
});

// ---------------------------------------------------------------- reageren
const reactFoot = $(".react-foot");
for (const btn of $$(".react")) {
  btn.addEventListener("click", () => {
    const on = btn.getAttribute("aria-pressed") !== "true";
    for (const b of $$(".react")) { b.setAttribute("aria-pressed", "false"); $(".react-n", b).textContent = "0"; }
    if (on) {
      btn.setAttribute("aria-pressed", "true");
      $(".react-n", btn).textContent = "1";
      btn.classList.remove("is-pop"); void btn.offsetWidth; if (!reduced) btn.classList.add("is-pop");
    }
    const label = $(".react-l", btn).textContent;
    if (reactFoot) reactFoot.textContent = on ? `Jij reageerde met ${label}. In de app zien je buren dit als één tik; hier bewaren we hem niet.` : "Probeer maar. Dit is een voorbeeld: je reactie bewaren we niet.";
    // Alleen dat het voorbeeld is geprobeerd, niet welke reactie: de pagina belooft dat we die niet bewaren.
    send("web_demo_tapped", { demo: "reaction", on });
  });
}

// ---------------------------------------------------------------- nieuw: bereik en buurten
// De keuze zelf doet de stylesheet (:has); hier tellen we alleen dat het voorbeeld is geprobeerd.
for (const [sel, demo] of [["[data-reach]", "reach"], ["[data-hoods]", "buurten"]]) {
  $(sel)?.addEventListener("change", () => send("web_demo_tapped", { demo }));
}

// ---------------------------------------------------------------- secties in beeld
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) sceneSeen(e.target.dataset.scene);
}, { threshold: 0.35 });
for (const el of $$("section.band[data-scene]")) io.observe(el);

// ---------------------------------------------------------------- balk, zwevende knop, lus
const bar = $(".bar");
const appSection = $(".app");
const mailSection = $("#weekoverzicht");
const lookSection = $("#jouw-buurt");
let lastY = scrollY;
function sectionProgress(el) {
  const r = el.getBoundingClientRect(), max = el.offsetHeight - innerHeight;
  return { p: max > 0 ? clamp(-r.top / max) : 0, visible: r.bottom > 0 && r.top < innerHeight };
}
function chrome(storyP, storyVisible, finaleVisible) {
  const y = scrollY, down = y > lastY + 4, up = y < lastY - 4;
  if (down && y > 240) bar.classList.add("is-hidden");
  else if (up || y < 240) bar.classList.remove("is-hidden");
  if (bar.contains(document.activeElement)) bar.classList.remove("is-hidden");
  lastY = y;
  const overStory = storyVisible && story.el.getBoundingClientRect().bottom > 64;
  bar.classList.toggle("is-solid", !overStory);
  bar.dataset.tone = overStory ? story.tone || "dark" : "light";
  if (float) {
    // Niet over de app-uitleg heen: daar staat de uitleg onderin beeld, onder de telefoon,
    // en zou de knop de laatste regels afdekken. En niet over het zoekveld of het formulier voor de mail.
    const under = (el) => {
      const r = el?.getBoundingClientRect();
      return !!r && r.top < innerHeight - 96 && r.bottom > innerHeight - 24;
    };
    const covers = [appSection, mailSection, lookSection].some(under);
    const show = platform !== "desktop" && !finaleVisible && !covers && (!storyVisible || storyP > 0.1);
    float.hidden = false;
    float.classList.toggle("is-away", !show);
    float.tabIndex = show ? 0 : -1;
  }
}

let t0 = performance.now();
// Zuinig met de batterij: zonder scrollen of muis tekenen we 30 keer per seconde in plaats
// van 60, en met Beweging uit alleen als er echt iets verandert.
let lastActive = 0, lastSY = -1, frameN = 0, dirty = true;
function loop(now) {
  requestAnimationFrame(loop);
  const T = now - t0, sy = scrollY;
  if (sy !== lastSY) { lastActive = now; lastSY = sy; dirty = true; }
  frameN++;
  const idle = now - lastActive > 1500 && T > 3000;
  const fading = reduced && T - story.fadeT0 < 260;
  const draw = reduced ? dirty || fading : !idle || frameN % 2 === 0;
  const sp = story.el ? sectionProgress(story.el) : { p: 0, visible: false };
  const fp = finale.el ? sectionProgress(finale.el) : { p: 0, visible: false };
  if (draw) {
    if (sp.visible) storyFrame(sp.p, T);
    if (fp.visible) finaleFrame(fp.p, T);
    dirty = false;
  }
  phoneStep();
  chrome(sp.p, sp.visible, fp.visible && fp.p > 0.55);
}
const wake = () => { lastActive = performance.now(); dirty = true; };

function layoutAll() { storyLayout(); finaleLayout(); screen = ""; dirty = true; }
addEventListener("resize", () => { layoutAll(); });
addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  wake();
  pointer.x = e.clientX; pointer.y = e.clientY; pointer.a = 1;
  // een nummer op de kaart en de kaart in de lijst lichten samen op
  let hot = -1;
  for (const [i, m] of (story.markers || []).entries()) if (Math.hypot(m.x - e.clientX, m.y - e.clientY) < m.r + 6) hot = i;
  const item = e.target.closest?.(".odh-item");
  if (item) hot = Number(item.dataset.notice);
  if (hot !== story.hot) { story.hot = hot; story.items.forEach((el, i) => el.classList.toggle("is-hot", i === hot)); }
}, { passive: true });
document.addEventListener("pointerleave", () => { pointer.a = 0; });

setReduced(reduced);
loadData().then(() => {
  layoutAll();
  if (REC) {
    window.__bb = {
      story: (p, T, ptr) => { if (ptr) { pointer.x = ptr[0]; pointer.y = ptr[1]; pointer.a = ptr[2]; } else pointer.a = 0; storyFrame(p, T); },
      finale: (q, T) => finaleFrame(q, T), layout: layoutAll, reduced: (v) => setReduced(v), phone: phoneStep, chrome,
    };
    window.__bbReady = true;
  } else {
    document.fonts.ready.then(() => { t0 = performance.now(); requestAnimationFrame(loop); });
  }
}).catch(() => {
  // Zonder data geen canvas: de tekst staat er al.
  story.el?.classList.remove("is-live");
  root.classList.add("no-canvas");
});
