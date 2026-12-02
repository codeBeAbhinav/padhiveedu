{
"use strict";
const { T, PROBS, AUTH, LADDERS, AREAS, PARTNERS, SOURCES, ICON } = window.PV;

/* ================= helpers ================= */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const DAY = 864e5;
const iso = d => { const x = new Date(d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
const toMs = s => typeof s === "number" ? s : new Date(s + "T00:00:00").getTime();
const daysSince = s => s ? Math.max(0, Math.floor((Date.now() - toMs(s)) / DAY)) : 0;
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = s => { if (!s) return ""; const d = new Date(toMs(s)); return isNaN(d) ? "" : d.getDate() + " " + MON[d.getMonth()] + " " + d.getFullYear(); };
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const today = () => iso(Date.now());
let toastT; function toast(m) { const el = $("#toast"); el.textContent = m; clearTimeout(toastT); toastT = setTimeout(() => el.textContent = "", 2400); }
async function copy(txt) { try { await navigator.clipboard.writeText(txt); toast(t("copied")); } catch (e) { toast(t("dlFail")); } }
function t(k) { const v = T[S.lang][k]; return v === undefined ? T.en[k] : v; }
const nm = o => o ? (S.lang === "ta" ? o.ta : o.en) : "";
const prob = k => PROBS.find(p => p.k === k);
const area = k => AREAS.find(a => a.k === k);
const ico = (k, sz = 24, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k] || ""}</svg>`;
const PINC = { recorded: "#E4572E", filed: "#141414", answered: "#2F7D5B", noaction: "#141414" };
const pin = st => `<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M12 27s-9-8-9-15a9 9 0 1118 0c0 7-9 15-9 15z" fill="${PINC[st] || PINC.recorded}" stroke="#141414" stroke-width="1.6"/>${st === "answered" ? '<path d="M8.5 12l2.5 2.5L16 9.5" fill="none" stroke="#F1F1E9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' : st === "noaction" ? '<path d="M9 9l6 6M15 9l-6 6" stroke="#F1F1E9" stroke-width="2" stroke-linecap="round"/>' : '<circle cx="12" cy="12" r="3.5" fill="#F1F1E9"/>'}</svg>`;
const slug = s => { const a = String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40); if (a.length >= 3) return a; let h = 0; for (const c of String(s)) h = (h * 31 + c.codePointAt(0)) >>> 0; return "h" + h.toString(36); };
const monthIdx = s => { const d = new Date(toMs(s)); return (d.getFullYear() - 2000) * 12 + d.getMonth(); };
const monthLbl = m => MON[m % 12] + " " + (2000 + Math.floor(m / 12));
const telHref = v => "tel:" + v.replace(/[^0-9+]/g, "");

/* ================= OpenStreetMap lanes (same numbering as the Kallukuttai Street Map) ================= */
const K = 1.1132, LAT0 = 1297250, LON0 = 8023500, COS = Math.cos(12.9725 * Math.PI / 180);
const proj = (la, lo) => [(lo - LON0) * K * COS, -(la - LAT0) * K];
const unproj = (x, y) => [(-y / K + LAT0) / 1e5, (x / (K * COS) + LON0) / 1e5];
const dec = s => { let la = 0, lo = 0; return s.split(";").map((p, i) => { const [a, b] = p.split(",").map(Number); if (!i) { la = a; lo = b; } else { la += a; lo += b; } return proj(la, lo); }); };
const CLASS = { tertiary: "Main road", tertiary_link: "Main road", residential: "Residential lane", living_street: "Living street", service: "Service lane", footway: "Path", path: "Path", pedestrian: "Path" };
const WIDTH = { tertiary: 4.5, tertiary_link: 3.5, residential: 3, living_street: 2.6, service: 2, footway: 1.6, path: 1.6, pedestrian: 1.6 };
const OSML = [], RAILS = [];
(window.OSM ? window.OSM.DATA : "").split("\n").forEach(line => {
  if (!line) return;
  const [osm, kind, name, , oneway, geom] = line.split("|");
  const pts = dec(geom);
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  if (len < 1.5) return;
  if (kind.startsWith("r:")) { RAILS.push(pts); return; }
  const hw = kind.slice(2);
  let acc = 0, mid = pts[0], ang = 0;
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + seg >= len / 2) { const q = (len / 2 - acc) / (seg || 1); mid = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * q, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * q]; ang = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]); break; }
    acc += seg;
  }
  let deg = ang * 180 / Math.PI; if (deg > 90) deg -= 180; if (deg <= -90) deg += 180;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  OSML.push({ osm, hw, name, oneway: oneway === "yes", pts, len, mid, deg, bb: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
});
OSML.sort((a, b) => a.mid[1] - b.mid[1] || a.mid[0] - b.mid[0]);
OSML.forEach((l, i) => { l.id = "L" + String(i + 1).padStart(3, "0"); l.key = "osm-" + l.osm; l.cls = CLASS[l.hw] || "Lane"; const ll = unproj(l.mid[0], l.mid[1]); l.lat = ll[0].toFixed(6); l.lon = ll[1].toFixed(6); });
const OSMBY = new Map(OSML.map(l => [l.key, l]));
const WATER = (window.OSM ? window.OSM.WATER : "").split("\n").filter(Boolean).map(l => { const [, name, g] = l.split("|"); return { name, pts: dec(g) }; });
const POIS = (window.OSM ? window.OSM.POIS : "").split("\n").filter(Boolean).map(l => { const [la, lo, name, type] = l.split("|"); return { name, type, p: proj(+la, +lo) }; });
const ALLBB = OSML.reduce((b, l) => [Math.min(b[0], l.bb[0]), Math.min(b[1], l.bb[1]), Math.max(b[2], l.bb[2]), Math.max(b[3], l.bb[3])], [1e9, 1e9, -1e9, -1e9]);
const kalluBB = () => { const r = OSML.filter(l => l.hw === "residential"); if (!r.length) return ALLBB; const xs = r.map(l => l.mid[0]).sort((a, b) => a - b), ys = r.map(l => l.mid[1]).sort((a, b) => a - b); const cx = xs[xs.length >> 1], cy = ys[ys.length >> 1]; return [cx - 380, cy - 300, cx + 380, cy + 300]; };
const dpath = pts => "M" + pts.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");

/* ================= state and storage ================= */
const COLS = ["lanes", "households", "diary", "issues", "feedback", "fvotes", "site"];
const S = {
  lang: "en", guide: "q", view: "home", step: 0, draft: null, done: null,
  shared: {}, local: {}, v: {}, byLane: new Map(),
  db: null, me: null, canWrite: null, owner: false, state: "wait",
  sheet: null, openIssue: null, confirm: null, fb: { kind: "", where: [], impact: "", role: "" }, fbDone: null, fbF: "all", layer: "lanes", mapSel: null, mv: {}, q: "", mq: ""
};
COLS.forEach(c => { S.shared[c] = new Map(); S.local[c] = new Map(); });
const LS = "pv-house-v1";
const DEV = (() => { try { let d = localStorage.getItem("pv-dev"); if (!d) { d = "d" + Math.random().toString(36).slice(2, 10); localStorage.setItem("pv-dev", d); } return d; } catch (e) { return "d0"; } })();
function loadLocal() {
  try {
    const o = JSON.parse(localStorage.getItem(LS) || "{}");
    S.lang = o.lang === "ta" ? "ta" : "en";
    COLS.forEach(c => { if (o.local && Array.isArray(o.local[c])) S.local[c] = new Map(o.local[c]); });
    S.draft = o.draft || null; S.layer = o.layer || "lanes"; S.guide = "g";
  } catch (e) { }
}
function persist() {
  try { const local = {}; COLS.forEach(c => local[c] = [...S.local[c]]); localStorage.setItem(LS, JSON.stringify({ lang: S.lang, guide: S.guide, local, draft: S.draft, layer: S.layer })); } catch (e) { }
}
let idb = null; const memP = {};
function openIDB() { return new Promise(r => { try { const q = indexedDB.open("pv-house", 1); q.onupgradeneeded = () => q.result.createObjectStore("photos"); q.onsuccess = () => { idb = q.result; r(); }; q.onerror = () => r(); } catch (e) { r(); } }); }
function putPhoto(id, v) { memP[id] = v || null; if (!idb) return; try { const x = idb.transaction("photos", "readwrite").objectStore("photos"); v ? x.put(v, id) : x.delete(id); } catch (e) { } }
function getPhoto(id) { return new Promise(r => { if (memP[id] !== undefined) return r(memP[id]); if (!idb) return r(null); try { const q = idb.transaction("photos").objectStore("photos").get(id); q.onsuccess = () => { memP[id] = q.result || null; r(memP[id]); }; q.onerror = () => r(null); } catch (e) { r(null); } }); }

/* merged view of shared + this phone's unshared records */
function rebuild() {
  COLS.forEach(c => { S.v[c] = new Map([...S.shared[c], ...S.local[c]]); });
  S.byLane = new Map();
  for (const [id, h] of S.v.households) { if (!h || !h.lane) continue; const a = S.byLane.get(h.lane) || []; a.push(Object.assign({}, h, { id })); S.byLane.set(h.lane, a); }
  S.stats = new Map(); for (const k of S.byLane.keys()) S.stats.set(k, laneStats(k));
}
const pendingCount = () => COLS.reduce((n, c) => n + S.local[c].size, 0);
function fail(e) { if (e && e.code === "invalid_argument") S.canWrite = false; toast(t("fail")); }
async function put(col, id, doc) {
  S.local[col].set(id, doc); rebuild(); persist(); render();
  if (S.db && S.canWrite !== false) {
    try { await S.db.collection(col).doc(id).set(doc); S.local[col].delete(id); rebuild(); persist(); render(); }
    catch (e) { fail(e); render(); }
  } else toast(t("savedLocal"));
}
async function del(col, id) {
  S.local[col].delete(id);
  if (S.db && S.shared[col].has(id)) { try { await S.db.collection(col).doc(id).delete(); } catch (e) { fail(e); } }
  rebuild(); persist(); render();
}
async function diarySet(key, day, v, exact) {
  const cur = S.v.diary.get(key) || { d: {} };
  const d = Object.assign({}, cur.d || {});
  const removing = exact ? v == null : d[day] === v;
  if (removing) delete d[day]; else d[day] = v;
  const doc = { d };
  S.local.diary.set(key, doc); rebuild(); persist(); render();
  if (S.db && S.canWrite !== false) {
    try {
      const ref = S.db.collection("diary").doc(key);
      if (S.shared.diary.has(key) && !removing) await ref.update({ d: { [day]: v } }); else await ref.set(doc);
      S.local.diary.delete(key); rebuild(); persist(); render();
    } catch (e) { fail(e); render(); }
  }
}
async function uploadAll() {
  if (!S.db) return;
  for (const c of COLS) for (const [id, doc] of [...S.local[c]]) {
    try { await S.db.collection(c).doc(id).set(doc); S.local[c].delete(id); } catch (e) { fail(e); rebuild(); persist(); render(); return; }
  }
  rebuild(); persist(); render(); toast(t("saved"));
}
async function connect() {
  let db = null, user = null;
  try { db = await window.claude.use("db"); } catch (e) { }
  try { user = await window.claude.use("user"); } catch (e) { }
  if (user) { try { S.me = await user.id(); } catch (e) { } try { S.owner = !!(await user.isOwner()); } catch (e) { } try { S.canWrite = await user.can("data.write"); } catch (e) { } }
  if (!db) { S.state = "none"; render(); return; }
  S.db = db; S.state = "wait"; render();
  const timer = setTimeout(() => { if (S.state === "wait") { S.state = "slow"; render(); } }, 10000);
  let firsts = 0;
  S.org = new Map(); S.apps = new Map();
  db.collection("organisers").onSnapshot(snap => { S.org = new Map(snap.docs.map(d => [d.id, d.data()])); S.orgReady = true; render(); }, () => { S.orgReady = true; render(); });
  if (S.owner) db.collection("applications").onSnapshot(snap => { S.apps = new Map(snap.docs.map(d => [d.id, d.data()])); render(); }, () => { });
  else if (S.me) db.collection("applications").doc(S.me).get().then(d => { S.myApp = d && d.exists ? d.data() : null; render(); }).catch(() => { });
  COLS.forEach(c => db.collection(c).onSnapshot(snap => {
    S.shared[c] = new Map(snap.docs.map(d => [d.id, d.data()]));
    if (!snap.metadata.fromCache && S.state !== "ok") { firsts++; if (firsts >= COLS.length) { clearTimeout(timer); S.state = "ok"; } }
    rebuild(); render();
  }, () => { clearTimeout(timer); S.state = "slow"; render(); }));
}

/* ================= derived lane data ================= */
function laneDoc(key) { return S.v.lanes ? (S.v.lanes.get(key) || {}) : {}; }
function laneLabel(key) { const o = OSMBY.get(key), d = laneDoc(key); return d.name || (o && o.name) || (o ? t("unnamed") + " " + o.id : key); }
function laneArea(key) {
  const d = laneDoc(key); if (d.area) return d.area;
  const hs = S.byLane.get(key) || []; const c = {}; hs.forEach(h => { if (h.area) c[h.area] = (c[h.area] || 0) + 1; });
  return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || "";
}
function laneStats(key) {
  const hs = S.byLane.get(key) || [];
  const pc = {}; let since = ""; const sinceBy = {};
  hs.forEach(h => (h.probs || []).forEach(p => { pc[p] = (pc[p] || 0) + 1; if (h.since && (!sinceBy[p] || h.since < sinceBy[p])) sinceBy[p] = h.since; }));
  hs.forEach(h => { if (h.since && (h.probs || []).length && (!since || h.since < since)) since = h.since; });
  const fq = hs.map(h => h.freq).filter(f => typeof f === "number" && f >= 0);
  const avg = fq.length ? fq.reduce((a, b) => a + b, 0) / fq.length : null;
  const d = (S.v.diary && S.v.diary.get(key) || {}).d || {};
  let came = 0, logged = 0; for (const k in d) if (daysSince(k) < 30) { logged++; if (d[k] === 1) came++; }
  const withProb = hs.filter(h => (h.probs || []).length).length;
  const refs = hs.map(h => h.ref).filter(Boolean);
  return { hs, n: hs.length, pc, since, sinceBy, avg, came, logged, withProb, refs, d };
}
function issuesOf(key) {
  const st = S.stats.get(key); if (!st) return [];
  return PROBS.filter(p => st.pc[p.k]).map(p => { const id = key + "__" + p.k; return { id, p, k: st.pc[p.k], since: st.sinceBy[p.k] || st.since, doc: S.v.issues.get(id) || {} }; })
    .sort((a, b) => b.k - a.k);
}
const iStatus = i => i.doc.status || "recorded";
function ladderOf(i) {
  const L = LADDERS[i.p.lad]; const s = iStatus(i);
  if (s === "recorded") return { L, cur: 0, open: 0, s };
  const open = daysSince(i.doc.refAt || Date.now()); let cur = 0; L.forEach((x, n) => { if (open >= x[0]) cur = n; });
  return { L, cur, open, s };
}
function totals() {
  let houses = 0, fsum = 0, fn = 0, open = 0, longest = 0;
  for (const [, h] of S.v.households) { houses++; if (typeof h.freq === "number" && h.freq >= 0) { fsum += h.freq; fn++; } if ((h.probs || []).length && h.since) longest = Math.max(longest, daysSince(h.since)); }
  for (const k of S.byLane.keys()) issuesOf(k).forEach(i => { if (iStatus(i) !== "answered") open++; });
  return { houses, lanes: S.byLane.size, avg: fn ? (fsum / fn).toFixed(1) : "–", open, longest };
}

/* ================= messages and letters ================= */
const areaName = (k, lang) => { const a = area(k); return a ? (lang === "ta" ? a.ta : a.en) : ""; };
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
function houseMsg(h, lang) {
  const lane = laneLabel(h.lane), ar = areaName(h.area || laneArea(h.lane), lang);
  const probs = (h.probs || []).map(k => lang === "ta" ? prob(k).ta : prob(k).en);
  if (lang === "ta") return [
    `பெருங்குடி, மண்டலம் 14, சென்னை 600096, ${ar}, ${lane} பகுதியில் உள்ள ஒரு வீட்டிலிருந்து புகார்.`,
    probs.length ? `பிரச்சனைகள்: ${probs.join("; ")}.` : "",
    h.freq >= 0 ? `வீடு வீடாகக் குப்பை எடுக்க வாரத்தில் ${h.freq} நாள் மட்டுமே வருகிறார்கள்${h.last ? `, கடைசியாக ${fmt(h.last)} அன்று` : ""}.` : `குப்பை எடுக்க ஒழுங்காக வருவதில்லை${h.last ? `, கடைசியாக ${fmt(h.last)} அன்று` : ""}.`,
    h.since ? `${fmt(h.since)} முதல் (${daysSince(h.since)} நாட்கள்).` : "",
    "இந்தப் புகாரைப் பதிவு செய்து புகார் எண்ணைத் தெரிவிக்கவும்."].filter(Boolean).join("\n");
  return [
    `Complaint from a household on ${lane}, ${ar}, Perungudi, Zone 14, Chennai 600096.`,
    probs.length ? `Problems: ${probs.join("; ")}.` : "",
    h.freq >= 0 ? `Door-to-door collection comes ${plural(h.freq, "day")} a week${h.last ? `, last on ${fmt(h.last)}` : ""}.` : `Door-to-door collection is irregular${h.last ? `, last on ${fmt(h.last)}` : ""}.`,
    h.since ? `Since ${fmt(h.since)} (${daysSince(h.since)} days).` : "",
    "Please register this complaint and share the reference number."].filter(Boolean).join("\n");
}
function laneMsg(key, i, lang) {
  const st = S.stats.get(key), lane = laneLabel(key), ar = areaName(laneArea(key), lang), homes = laneDoc(key).homes;
  if (lang === "ta") return [
    `பெருங்குடி, மண்டலம் 14, சென்னை 600096, ${ar}, ${lane} தெருவிலிருந்து கூட்டுப் புகார்.`,
    `பிரச்சனை: ${i.p.ta}.`,
    `இந்தத் தெருவில் பதிவான ${st.n} வீடுகளில் ${i.k} வீடுகள் இதைச் சொல்கின்றன${homes ? ` (தெருவில் சுமார் ${homes} வீடுகள்)` : ""}.`,
    st.avg != null ? `வீடுகள் சொல்வதன்படி வாரத்தில் சராசரியாக ${st.avg.toFixed(1)} நாள் மட்டுமே குப்பை எடுக்க வருகிறார்கள்.` : "",
    st.logged ? `தெரு நாட்குறிப்பு, கடந்த 30 நாட்கள்: பதிவான ${st.logged} நாட்களில் ${st.came} நாள் வந்தார்கள்.` : "",
    i.since ? `${fmt(i.since)} முதல் தெரியும் (${daysSince(i.since)} நாட்கள்).` : "",
    st.refs.length ? `வீடுகளின் புகார் எண்கள்: ${st.refs.join(", ")}.` : "",
    "இதைத் தெருவின் ஒரே புகாராகப் பதிவு செய்து, எடுத்த நடவடிக்கையையும் தேதியையும் தெரிவிக்கவும்."].filter(Boolean).join("\n");
  return [
    `Collective complaint from ${lane}, ${ar}, Perungudi, Zone 14, Chennai 600096.`,
    `Problem: ${i.p.en}.`,
    `Reported by ${i.k} of ${st.n} households recorded on this lane${homes ? ` (about ${homes} homes on the lane)` : ""}.`,
    st.avg != null ? `Households report door-to-door collection on ${st.avg.toFixed(1)} days a week on average.` : "",
    st.logged ? `Lane diary, last 30 days: collection came on ${st.came} of ${st.logged} logged days.` : "",
    i.since ? `Known since ${fmt(i.since)} (${daysSince(i.since)} days).` : "",
    st.refs.length ? `Household reference numbers: ${st.refs.join(", ")}.` : "",
    "Please register this as one complaint for the lane and reply with the action taken and a date."].filter(Boolean).join("\n");
}
const ADDR = { gcc: "Greater Chennai Corporation, Ripon Building, Chennai 600003", z14: "No. 6/64 Puzhuthivakkam Main Road, Chennai 600091", cnc: "Ward 184, Zone 14, Greater Chennai Corporation", se: "Solid Waste Management Department, Ripon Building, Chennai 600003", cm: "Mudhalvarin Mugavari Department, Secretariat, Chennai 600009", rti: "Public Information Officer, Greater Chennai Corporation, Ripon Building, Chennai 600003", pcb: "Tamil Nadu Pollution Control Board, Chennai", cmw: "Chennai Metropolitan Water Supply and Sewerage Board, Chennai", ngt: "National Green Tribunal (Southern Zone), Chennai" };
function letterText(key, i) {
  const st = S.stats.get(key), { L, cur, s } = ladderOf(i), a = L[s === "answered" ? 0 : cur][1];
  const lane = laneLabel(key), ar = areaName(laneArea(key), "en"), o = OSMBY.get(key);
  const rows = st.hs.filter(h => (h.probs || []).includes(i.p.k)).map(h => `  ${h.code || "–"}   ${h.freq >= 0 ? h.freq + " days/week" : "not sure"}   since ${fmt(h.since) || "–"}   ${h.ref ? "ref " + h.ref : "no ref yet"}`);
  return `To
${AUTH[a].en}
${ADDR[a] || ""}

Date: ${fmt(today())}

Subject: ${i.p.en}, ${lane}, ${ar}, Perungudi${i.doc.ref ? ` (reference ${i.doc.ref})` : ""}

Respected Sir or Madam,

We write together as households of ${lane}${o ? ` (OpenStreetMap way ${o.osm}, near ${o.lat}, ${o.lon})` : ""}, ${ar}, Perungudi, Zone 14, Chennai 600096.

${i.k} of the ${st.n} households recorded on our lane report: ${i.p.en.toLowerCase()}.${laneDoc(key).homes ? ` There are about ${laneDoc(key).homes} homes on the lane.` : ""}
${st.avg != null ? `Households report door-to-door collection on ${st.avg.toFixed(1)} days a week on average.\n` : ""}${st.logged ? `Our lane diary for the last 30 days shows collection came on ${st.came} of ${st.logged} logged days.\n` : ""}${i.since ? `The problem has been known since ${fmt(i.since)}, that is ${daysSince(i.since)} days.\n` : ""}${i.doc.ref ? `It was registered on ${fmt(i.doc.refAt)} under reference ${i.doc.ref} and has been open for ${daysSince(i.doc.refAt)} days.\n` : ""}
Households reporting this (house codes only):
${rows.join("\n")}

We request that the lane be inspected and the problem resolved, and that we be told in writing what action was taken and by when.

Yours faithfully,
Households of ${lane}, through their lane organisers

${(() => { const w = st.hs.filter(h => (h.probs || []).includes(i.p.k) && h.note && /^[\x20-\x7E\u2018-\u201D\u2013\u2014\u20B9]+$/.test(h.note.trim())).map(h => `  ${h.code || "–"}: "${h.note.trim()}"`); return w.length ? `In the households' own words (house codes only):\n${w.join("\n")}\n\n` : ""; })()}Evidence we can show: ${i.p.bring}.`;
}

/* ================= views ================= */
const NAV = [["home", '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'], ["lanes", '<path d="M9 4L3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>'], ["record", '<path d="M12 5v14M5 12h14"/>'], ["res", '<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/>'], ["ask", '<path d="M12 3v18M9 21h6"/><path d="M12 5h7l2 2.5-2 2.5h-7zM12 11.5H5L3 14l2 2.5h7"/>']];
function renderNav() { $("#nav").innerHTML = NAV.map(([k, p]) => `<a href="#${k}" class="${k === "record" ? "rec" : ""}" ${S.view === k || (k === "res" && S.view === "book") ? 'aria-current="page"' : ""}><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg></span><span class="tx">${esc(t("nav")[k])}</span></a>`).join(""); }
function banner() {
  const b = t("board"); let h = "";
  const pill = x => `<div class="pill">${esc(x)}</div>`;
  if (S.state === "none") h += pill(b.none); else if (S.state === "wait") h += pill(b.wait); else if (S.state === "slow") h += pill(b.slow);
  if (S.db && S.canWrite === false) h += pill(b.ro);
  const n = pendingCount();
  if (n && S.db && S.canWrite !== false) h += `<div class="note"><b>${esc(t("pending")(n))}</b> <button class="btn s" data-act="upload" style="margin-left:6px">${esc(t("uploadB"))}</button></div>`;
  return h;
}
const why = () => "";
const planHTML = () => `<ol class="plan">${t("plan").map(([a, b]) => `<li><b>${esc(a)}</b><p>${esc(b)}</p></li>`).join("")}</ol>`;
const proposal = () => `<div class="prop"><div class="wrap"><a href="#ask">${esc(t("proposal"))} →</a></div></div>`;
const fold = (title, body, open) => `<details class="fold" ${open ? "open" : ""}><summary>${esc(title)}</summary>${body}</details>`;

const ART = [
  `<svg viewBox="0 0 300 170" aria-hidden="true"><defs><pattern id="dt" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#D3D1C7"/></pattern></defs><rect width="300" height="170" fill="url(#dt)"/><g stroke="#D3D1C7" stroke-width="6" stroke-linecap="round" fill="none"><path d="M20 40h260M20 85h260M20 130h260M70 20v130M160 20v130M240 20v130"/></g><path d="M20 85h260" stroke="#EC6A42" stroke-width="10" stroke-linecap="round"/><g fill="#F4C2AE">${[40, 90, 130, 190, 220, 260].map(x => `<rect x="${x - 9}" y="60" width="18" height="16" rx="3"/><rect x="${x - 9}" y="95" width="18" height="16" rx="3"/>`).join("")}</g></svg>`,
  `<svg viewBox="0 0 300 170" aria-hidden="true"><rect width="300" height="170" fill="#FBF3EE"/><circle cx="110" cy="92" r="52" fill="#F9D9CC"/><circle cx="160" cy="92" r="52" fill="#F4C2AE" opacity=".85"/><circle cx="205" cy="92" r="52" fill="#EFA98E" opacity=".7"/><circle cx="238" cy="46" r="22" fill="#2F7D5B"/><path d="M228 46l7 7 13-14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  `<svg viewBox="0 0 300 170" aria-hidden="true"><rect width="300" height="170" fill="#F6F5F1"/>${["M", "T", "W", "T", "F", "S", "S"].map((d, n) => `<circle cx="${42 + n * 36}" cy="118" r="14" fill="${[0, 2, 4].includes(n) ? "#EC6A42" : "#fff"}" stroke="#D3D1C7" stroke-width="2"/><text x="${42 + n * 36}" y="123" text-anchor="middle" font-family="Inter,sans-serif" font-size="12" font-weight="700" fill="${[0, 2, 4].includes(n) ? "#fff" : "#6B6A64"}">${d}</text>`).join("")}<text x="40" y="78" font-family="Inter,sans-serif" font-size="58" font-weight="800" fill="#1C1C1A" letter-spacing="-3">3</text><text x="86" y="76" font-family="Inter,sans-serif" font-size="15" font-weight="600" fill="#6B6A64">days a week</text></svg>`,
  `<svg viewBox="0 0 300 170" aria-hidden="true"><rect width="300" height="170" fill="#FBF3EE"/><rect x="50" y="56" width="150" height="86" rx="10" fill="#F9D9CC"/><rect x="66" y="44" width="150" height="86" rx="10" fill="#F4C2AE"/><rect x="82" y="32" width="150" height="86" rx="10" fill="#fff" stroke="#E4E2DA"/><g stroke="#D3D1C7" stroke-width="5" stroke-linecap="round"><path d="M100 58h90M100 76h70M100 94h80"/></g><g transform="translate(232 112) rotate(-14)"><circle r="34" fill="none" stroke="#DD4C22" stroke-width="3"/><circle r="27" fill="none" stroke="#DD4C22" stroke-width="1"/><text y="5" text-anchor="middle" font-family="Inter,sans-serif" font-size="13" font-weight="800" fill="#DD4C22" letter-spacing="1.5">FILED</text></g></svg>`
];
const BAG = `<svg class="tg" viewBox="-10 -10 20 20" aria-hidden="true"><path d="M-6-2Q-9 9 0 9Q9 9 6-2Q0-4.5-6-2ZM-2.4-3.4L-3.5-8L0-5.5L3.5-8L2.4-3.4Z" fill="currentColor"/></svg>`;
const MK = `<i class="tgm" aria-hidden="true"></i>`;
const endPoints = () => `<ul class="endp">${t("endP").map(x => `<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>${esc(x)}</li>`).join("")}</ul>`;
function tapes(st, flip) {
  const seq = (arr, sep) => `<div class="seq">${arr.map(w => `<span>${esc(w)}</span>${sep}`).join("")}</div>`;
  const A = st.tapeA, B = st.tapeB;
  const a = `<div class="tape a${flip ? " f" : ""}"><div class="trk" data-dir="${flip ? 1 : -1}" data-sp="0.6">${seq(A, MK)}${seq(A, MK)}${seq(A, MK)}</div></div>`;
  const b = `<div class="tape b${flip ? " f" : ""}"><div class="trk" data-dir="${flip ? -1 : 1}" data-sp="0.9">${seq(B, '<b class="ast">✱</b>')}${seq(B, '<b class="ast">✱</b>')}${seq(B, '<b class="ast">✱</b>')}</div></div>`;
  return `<section class="tapes" aria-hidden="true">${a}${b}</section>`;
}
// step illustrations: halftone ground with stacked translucent vermilion forms
const DOTS = id => `<defs><pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".9" fill="#CFCDC4"/></pattern></defs><rect width="400" height="250" fill="#F4F3EE"/><rect width="400" height="250" fill="url(#${id})"/>`;
const TINT = ["#FBE3D7", "#F7D2C1", "#F4C2AE", "#EFA98E", "#EC6A42"];
const DECK = [
  // a lane of houses, stepping along
  `<svg viewBox="0 0 400 250" aria-hidden="true">${DOTS("hd0")}${[0, 1, 2, 3, 4, 5, 6].map(k => `<rect x="${18 + k * 46}" y="${30 + k * 24}" width="120" height="86" rx="6" fill="${TINT[k % 5]}" opacity=".85"/>`).join("")}</svg>`,
  // one conversation per door
  `<svg viewBox="0 0 400 250" aria-hidden="true">${DOTS("hd1")}${[0, 1, 2, 3, 4].map(k => `<circle cx="${40 + k * 80}" cy="125" r="78" fill="${TINT[k]}" opacity=".78"/>`).join("")}</svg>`,
  // a week of collection, day by day
  `<svg viewBox="0 0 400 250" aria-hidden="true">${DOTS("hd2")}${[150, 60, 190, 40, 120, 30, 90].map((h, k) => `<rect x="${32 + k * 50}" y="${222 - h}" width="38" height="${h}" rx="4" fill="${TINT[[4, 1, 3, 0, 2, 0, 1][k]]}" opacity=".9"/>`).join("")}<rect x="20" y="222" width="360" height="3" fill="#1C1C1A" opacity=".2"/></svg>`,
  // many tickets, one letter
  `<svg viewBox="0 0 400 250" aria-hidden="true">${DOTS("hd3")}${[0, 1, 2, 3, 4].map(k => `<rect x="${200 - 150 + k * 28}" y="${125 - 150 + k * 28}" width="${300 - k * 56}" height="${300 - k * 56}" fill="${TINT[k]}" opacity=".85" transform="rotate(45 200 125)"/>`).join("")}</svg>`
];
// heading whose words rise out of a mask, one after another
const mh = (txt, tag = "h2", cls = "") => `<${tag} class="mh ${cls}">${String(txt).split(" ").map((w, n) => `<span class="w" style="--wi:${n}"><span>${esc(w)}</span></span>`).join(" ")}</${tag}>`;
const lbl = (n, txt) => `<span class="lbl2"><i>${n}</i>${esc(txt)}</span>`;
const SICO = {
  houses: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" fill="currentColor"/></svg>`,
  days: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="8" cy="15" r="1.8" fill="currentColor"/><circle cx="12" cy="15" r="1.8" fill="currentColor"/></svg>`,
  open: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4h11l-2 4 2 4H5" fill="currentColor"/><path d="M5 3v18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`
};
// "What you do" pictures: one slot per step, filled by whoever runs the site
function howSlot(n, title) {
  const I = t("iss"), own = (S.v.site && S.v.site.get("how" + n) || {}).img;
  const img = own || `how/how${n}.webp`, alt = (I.howAlt || [])[n] || title;
  return `<div class="hslot has"><img src="${img}" alt="${esc(alt)}" loading="lazy">${S.owner ? `<label class="hchg"><input type="file" accept="image/*" data-how="${n}" hidden>${esc(I.slotChange)}</label>` : ""}</div>`;
}
document.addEventListener("change", async e => {
  const n = e.target.dataset && e.target.dataset.how; if (n === undefined || !e.target.files[0]) return;
  try { const u = await shrink(e.target.files[0], 900); if (S.db && S.owner) put("site", "how" + n, { img: u, at: Date.now() }); render(); } catch (x) { toast(t("vf").phFail); }
});
// infographic built from the research numbers (52 homes, 2 bins, 19 years, 3 fires, 4 conditions)
function issInfo(I) {
  const G = I.ig, bins = [17, 40], Y0 = 2007, Y1 = 2026;
  const HS = '<svg viewBox="0 0 24 24" class="ig-h" aria-hidden="true"><path d="M3 11L12 3l9 8v10H3z"/></svg>';
  const BS = '<svg viewBox="0 0 24 24" class="ig-b" aria-hidden="true"><path d="M4 6.5h16M9.5 6.5V4h5v2.5"/><path d="M5.5 6.5l1.3 14.5h10.4l1.3-14.5z"/><path d="M10 10v8M14 10v8"/></svg>';
  const house = k => bins.includes(k) ? BS : HS;
  return `<figure class="issinfo" aria-label="${esc(G.aria)}">
    <div class="igrow"><div class="ighd"><div class="igst"><b>52</b><span>${esc(G.homes)}</span></div><div class="igst"><b class="v">2</b><span>${esc(G.bins)}</span></div></div>
      <div class="iggrid">${Array.from({ length: 54 }, (_, k) => house(k)).join("")}</div>
      <p class="igkey"><span>${HS}${esc(G.kH)}</span><span>${BS}${esc(G.kB)}</span></p></div>
    <div class="igrow"><div class="ighd"><div class="igst"><b>19</b><span>${esc(G.years)}</span></div><div class="igst"><b class="v">3</b><span>${esc(G.fires)}</span></div></div>
      <div class="igline"><div class="igbar">${Array.from({ length: Y1 - Y0 }, (_, k) => `<i style="--k:${k}"></i>`).join("")}</div>
        <div class="igfire">${[0, 1, 2].map(() => `<svg viewBox="0 0 16 20" aria-hidden="true"><path d="M8 1c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 5 1-2 1-5 1-9z"/></svg>`).join("")}</div>
        <div class="igyrs"><span>${Y0}</span><span>${Y1}</span></div></div></div>
    <div class="igrow"><div class="ighd one"><div class="igst"><b>4</b><span>${esc(G.conds)}</span></div></div>
      <ol class="igcond">${G.cond.map((c, n) => `<li><i>${n + 1}</i>${esc(c)}</li>`).join("")}</ol></div>
    <figcaption>${esc(G.src)}</figcaption></figure>`;
}
function vHome() {
  const s = totals(), st = t("story"), R = t("round"), F = t("fb"), I = t("iss");
  return `<div id="story" class="plain">
  <section class="hwrap"><div class="hcard"><canvas class="litter" aria-hidden="true"></canvas>
    <div class="hin"><a class="kicker" href="#ask">${esc(t("proposal"))} →</a>
    ${mh(t("heroH"), "h1", "hero1")}<p class="lede">${esc(I.hero)}</p>
    <div class="row hcta"><a class="btn v" href="#record">${esc(t("startB"))}</a><a class="btn o" href="#map">${esc(I.seeMap)}</a></div>
    <p class="mv">${esc(st.move)}</p></div></div></section>
  ${tapes(st)}
  <section class="sec iss"><div class="wrap wide c">
    <p class="eyebrow">${esc(I.eyebrow)}</p>${mh(I.h)}<p class="lede">${esc(I.lede)}</p>
    <div class="issgrid">
      ${issInfo(I)}
      <div class="isscard"><div class="ich"><b>${esc(I.cardH)}</b><span>${esc(I.cardS)}</span></div>
        <ul class="facts">${I.facts.map(([n, l], k) => `<li><span class="fk">${esc(I.keys[k])}</span><b>${esc(n)}</b><span>${esc(l)}</span></li>`).join("")}</ul>
      </div>
    </div>
    <p class="issp litp">${I.p2.split(" ").map(w => `<span class="${/record|பதிவு/i.test(w) ? "hl" : ""}">${esc(w)}</span>`).join(" ")}</p>
    <div class="loops">
      ${[["a", I.adjH, I.adjS, I.adj], ["r", I.recH, I.recS, I.rec]].map(([k, h, sub, L]) => `<div class="loop ${k}"><div class="loh"><b>${esc(h)}</b><span>${esc(sub)}</span></div><ol>${L.map((x, n) => `<li><i>${n + 1}</i>${esc(x)}</li>`).join("")}</ol><p class="lof">${esc(k === "a" ? I.adjF : I.recF)}</p></div>`).join("")}
    </div>
    <p class="src">${esc(I.src)}</p>
  </div></section>
  <section class="sec hmap"><div class="wrap wide c"><p class="eyebrow">${esc(I.mapE)}</p>${mh(st.mapH)}<p class="lede">${esc(I.mapP)}</p>
    <div class="row lays">${Object.entries(t("layers")).map(([k, l]) => `<button class="chip" data-layer="${k}" aria-pressed="${S.layer === k}">${esc(l)}</button>`).join("")}</div></div>
    <div class="mapfield"><div class="wrap wide">${mapBox("homemap", false, true)}<p class="attr">${esc(t("mapNote"))}</p></div></div>
    <div class="wrap wide c"><div class="stats bstats">
      <a href="#lanes"><b>${s.houses}</b><span>${esc(t("sHouses"))}</span></a>
      <a href="#map"><b class="v">${s.avg}</b><span>${esc(t("sDays"))}</span></a>
      <a href="#lanes"><b>${s.open}</b><span>${esc(t("sOpen"))}</span></a></div>${banner()}
      <a class="btn o more" href="#map">${esc(I.openMap)} →</a></div></section>
  <section class="deck" style="--n:${R.length}"><div class="dpin">
    <div class="dhead"><p class="eyebrow">${esc(I.howE)}</p>${mh(st.stackH)}<p>${esc(st.stackP)}</p></div>
    <ol class="dstage">${R.map(([a, b], n) => `<li class="dcard" style="--i:${n}">${howSlot(n, a)}<div class="dtx"><span class="fn">${String(n + 1).padStart(2, "0")} / ${String(R.length).padStart(2, "0")}</span><h3>${esc(a)}</h3><p>${esc(b)}</p></div></li>`).join("")}</ol>
  </div></section>
  <section class="sec rte"><div class="wrap wide"><div class="dpanel c">
    <p class="eyebrow">${esc(I.routeE)}</p>${mh(st.routeH)}<p class="lede">${esc(st.routeP)}</p>
    <ol class="rcards">${LADDERS.gcc.map(([d, k], n) => `<li><div class="rtop"><i>${String(n + 1).padStart(2, "0")}</i><span class="rd">${esc(t("dayN")(d))}</span></div><b>${esc(nm(AUTH[k]))}</b></li>`).join("")}<li class="rgo"><a href="#ask"><span>${esc(st.seeAll)}</span><em aria-hidden="true">→</em></a></li></ol></div></div></section>
  <section class="sec faq"><div class="wrap wide"><div class="c"><p class="eyebrow">${esc(I.faqE)}</p>${mh(st.faqH)}<p class="lede">${esc(st.faqA1)} <a href="#ideas">${esc(st.faqA2)}</a></p></div>
    <div class="fl">${t("faq").map(([q, a]) => `<details><summary><h3>${esc(q)}</h3><i aria-hidden="true"></i></summary><p>${esc(a)}</p></details>`).join("")}</div></div></section>
  ${tapes(st, true)}
  <section class="sec endc"><div class="wrap wide c">${mh(I.endH)}${endPoints()}<div class="row hcta"><a class="btn v" href="#record">${esc(t("startB"))}</a><a class="btn o" href="#ideas">${esc(F.headB)}</a></div></div></section>
  </div>`;
}

function laneCard(key) {
  const st = S.stats.get(key); const homes = +laneDoc(key).homes || 0; const o = OSMBY.get(key);
  const iss = issuesOf(key); const open = iss.filter(i => iStatus(i) !== "answered").length;
  const pct = homes ? Math.min(100, Math.round(st.n / homes * 100)) : 0;
  return `<button class="lane" data-lane="${esc(key)}"><h4>${esc(laneLabel(key))} <small>${esc(o ? o.id : "")}${laneArea(key) ? " · " + esc(areaName(laneArea(key), S.lang)) : ""}</small></h4>
  <div class="meta">${esc(t("houses")(st.n))}${homes ? ` ${esc(t("of"))} ~${homes}` : ""} · ${esc(t("collAvg"))}: ${st.avg != null ? `<b>${st.avg.toFixed(1)}</b> ${esc(t("perWeek"))}` : esc(t("noData"))}${st.logged ? " · " + esc(t("diaryRate")(st.came, st.logged)) : ""}</div>
  ${homes ? `<div class="bar"><i style="width:${pct}%"></i></div>` : ""}
  <div class="tags">${iss.slice(0, 5).map(i => `<span class="tag ${i.k / st.n >= .5 ? "hot" : ""}">${ico(i.p.k, 14)}${esc(nm(i.p))} · ${i.k}</span>`).join("")}${open ? `<span class="tag">${pin("recorded")}${open}</span>` : ""}</div></button>`;
}
function vLanes() {
  const q = S.q.trim().toLowerCase();
  let keys = [...S.byLane.keys()].filter(k => !q || laneLabel(k).toLowerCase().includes(q) || (OSMBY.get(k) || {}).id?.toLowerCase().includes(q));
  keys.sort((a, b) => S.stats.get(b).withProb - S.stats.get(a).withProb || S.stats.get(b).n - S.stats.get(a).n);
  const groups = {}; keys.forEach(k => { const a = laneArea(k) || "other"; (groups[a] = groups[a] || []).push(k); });
  return `<main><div class="wrap">${banner()}<div class="th"><h2>${esc(t("lanesH"))}</h2>${why("lanes")}</div><p class="hint">${esc(t("lanesP"))}</p>
  <label class="field"><span class="lab">${esc(t("search"))}</span><input id="laneQ" type="search" value="${esc(S.q)}" autocomplete="off"></label>
  <div id="laneList">${keys.length ? AREAS.filter(a => groups[a.k]).map(a => `<h3>${esc(nm(a))}</h3>${groups[a.k].map(laneCard).join("")}`).join("") : `<div class="note q">${esc(t("noLanes"))}</div>`}</div>
  <div class="grid2"><a class="btn v" href="#record">${esc(t("startB"))}</a><a class="btn o" href="#map">${esc(t("mapB"))}</a></div></div></main>`;
}




/* ---------- resources: what the campaign made ---------- */
function vRes() {
  const R = t("res"), tab = S.resTab || "doc";
  const need = tab === "doc" ? "doc" : tab === "news" ? "news01" : null;
  if (need && !(window.BOOKS || {})[need]) loadScript(BOOKSRC[need] + "book.js").then(() => { if (S.view === "res") render(); });
  const icon = { doc: '<path d="M4 5.5A1.5 1.5 0 015.5 4H11v16H5.5A1.5 1.5 0 014 18.5zM20 5.5A1.5 1.5 0 0018.5 4H13v16h5.5a1.5 1.5 0 001.5-1.5z"/>', news: '<path d="M4 5h13v14H6a2 2 0 01-2-2zM17 9h3v8a2 2 0 01-2 2M7 8h7M7 11h7M7 14h4"/>', cards: '<rect x="3" y="6" width="12" height="15" rx="1.5"/><path d="M8 3.5h10.5A1.5 1.5 0 0120 5v13"/>' };
  const tabs = `<div class="ltabs" role="tablist" aria-label="${esc(R.h)}">${Object.entries(R.tabs).map(([k, [l, m]]) => `<button type="button" role="tab" class="ltab" data-rtab="${k}" aria-selected="${tab === k}"><svg viewBox="0 0 24 24" aria-hidden="true">${icon[k]}</svg><span><b>${esc(l)}</b><small>${esc(m)}</small></span></button>`).join("")}</div>`;
  const tocList = (D, id) => D ? `<ol class="ltoc">${D.toc.map(c => `<li><button type="button" data-open="${id}:${c.p}"><i>${esc(c.c)}</i><span>${esc(c.t)}</span><em>${esc(t("res").news.pg)} ${c.p}</em></button></li>`).join("")}</ol>` : `<p class="hint">…</p>`;
  let body = "";
  if (tab === "doc") {
    const D = (window.BOOKS || {}).doc, last = BK.last.doc;
    body = `<div class="lpanel ldoc">
      <button type="button" class="lcover" data-open="doc:${last || 5}" aria-label="${esc(R.doc.open)}"><img src="doc/p05.webp" alt="" loading="lazy"></button>
      <div class="linfo"><h3>${esc(R.doc.t)}</h3><p class="lmeta">${esc(R.doc.meta)}</p><p>${esc(R.doc.d)}</p>
        <div class="ract"><button type="button" class="btn v" data-open="doc:${last || 5}">${esc(last && last > 5 ? R.doc.resume(last) : R.doc.open)} →</button><a class="btn o" href="doc/Padhiveedu-Docbook.pdf" download>${esc(R.pdf)}</a></div>
        <p class="lsub">${esc(R.doc.toc)}</p>${tocList(D, "doc")}</div></div>`;
  } else if (tab === "news") {
    const D = (window.BOOKS || {}).news01;
    body = `<div class="lpanel lnews"><p class="lintro">${esc(R.news.d)}</p>${R.news.issues.map(is => `<article class="liss">
      <button type="button" class="lcover np" data-open="${is.id}:1" aria-label="${esc(R.news.read + ": " + is.n)}"><img src="news/i01-p1.webp" alt="" loading="lazy"></button>
      <div class="linfo"><p class="lkick">${esc(is.n)} · ${esc(is.date)}</p><h3>${esc(is.t)}</h3><p class="lmeta">${esc(is.pages)}</p><p class="ldraft">${esc(is.draft)}</p>
        <div class="ract"><button type="button" class="btn v" data-open="${is.id}:1">${esc(R.news.read)} →</button></div>
        <p class="lsub">${esc(R.news.inside)}</p>${tocList(D, is.id)}</div></article>`).join("")}</div>`;
  } else {
    const back = S.pcSide === "b";
    body = `<div class="lpanel lcards"><div class="lchead"><p class="lintro">${esc(R.cards.d)}</p>
      <div class="lseg" role="group"><button type="button" data-pcside="f" aria-pressed="${!back}">${esc(R.cards.fronts)}</button><button type="button" data-pcside="b" aria-pressed="${back}">${esc(R.cards.backs)}</button></div></div>
      <p class="hint">${esc(R.cards.hint)}</p>
      <ol class="pcgrid">${R.cards.list.map((x, i) => `<li><button type="button" class="pcc${back ? " flip" : ""}" data-pcturn="${i}" aria-label="${esc(String(i + 1).padStart(2, "0") + " · " + x + " · " + R.flip)}"><span class="pcin"><img class="f" src="pc/c${i + 1}f.webp" alt="" loading="lazy"><img class="b" src="pc/c${i + 1}b.webp" alt="" loading="lazy"></span></button>
        <div class="pcl"><span><b>${String(i + 1).padStart(2, "0")}</b>${esc(x)}</span><button type="button" class="pco" data-pc="${i}" aria-label="${esc(R.cards.open)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg></button></div></li>`).join("")}</ol></div>`;
  }
  return `<main class="resv"><div class="wrap wide">
  <div class="reshead"><h2>${esc(R.h)}</h2><p class="lede">${esc(R.p)}</p></div>
  ${tabs}<div role="tabpanel">${body}</div>
  <div class="pclb" id="pcLb" hidden><div class="pclbin" role="dialog" aria-modal="true"><div class="pcbar"><b id="pcT"></b><button type="button" class="btn o s" data-pcx="1">${esc(t("bk").close)}</button></div>
    <div class="pcstage"><button type="button" class="bkside l" data-pcn="-1" aria-label="${esc(t("bk").prev)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button><button type="button" class="pcbig" data-pcflip="1" aria-label="${esc(R.flip)}"><span class="pcin"><img class="f" id="pcF" alt=""><img class="b" id="pcB" alt=""></span></button><button type="button" class="bkside r" data-pcn="1" aria-label="${esc(t("bk").next)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>
    <div class="pcfoot"><button type="button" class="btn s" data-pcflip="1">${esc(R.flip)}</button></div></div></div>
  </div></main>`;
}
try { S.resTab = localStorage.getItem("pv-rtab") || "doc"; } catch (e) { }
document.addEventListener("click", e => {
  if (S.view !== "res") return;
  const tb = e.target.closest("[data-rtab]"); if (tb) { S.resTab = tb.dataset.rtab; try { localStorage.setItem("pv-rtab", S.resTab); } catch (x) { } render(); const f = document.querySelector(`[data-rtab="${S.resTab}"]`); if (f) f.focus(); return; }
  const op = e.target.closest("[data-open]"); if (op) { const [id, pg] = op.dataset.open.split(":"); openBook(id, +pg); location.hash = id === "doc" ? "#book" : "#news"; return; }
  const sd = e.target.closest("[data-pcside]"); if (sd) { S.pcSide = sd.dataset.pcside; document.querySelectorAll(".pcgrid .pcc").forEach(c => c.classList.toggle("flip", S.pcSide === "b")); document.querySelectorAll("[data-pcside]").forEach(b => b.setAttribute("aria-pressed", b === sd)); return; }
  const tu = e.target.closest("[data-pcturn]"); if (tu) { tu.classList.toggle("flip"); return; }
});
document.addEventListener("keydown", e => { if (S.view !== "res") return; const tb = e.target.closest && e.target.closest("[data-rtab]"); if (!tb || !/Arrow(Left|Right)/.test(e.key)) return; const ks = Object.keys(t("res").tabs), i = ks.indexOf(tb.dataset.rtab); const n = ks[(i + (e.key === "ArrowRight" ? 1 : ks.length - 1)) % ks.length]; document.querySelector(`[data-rtab="${n}"]`).click(); });
let PCI = 0;
function pcShow(i) { const R = t("res"); PCI = (i + 8) % 8; const lb = $("#pcLb"); if (!lb) return; $("#pcF").src = `pc/c${PCI + 1}f.webp`; $("#pcB").src = `pc/c${PCI + 1}b.webp`; $("#pcT").textContent = `${String(PCI + 1).padStart(2, "0")} / 08 · ${R.cards.list[PCI]}`; { const g = document.querySelector(`[data-pcturn="${PCI}"]`); lb.querySelector(".pcbig").classList.toggle("flip", !!(g && g.classList.contains("flip"))); } lb.hidden = false; document.documentElement.classList.add("bk-lock"); }
function pcClose() { const lb = $("#pcLb"); if (lb) lb.hidden = true; document.documentElement.classList.remove("bk-lock"); }
document.addEventListener("click", e => {
  if (S.view !== "res") return; const c = e.target.closest("[data-pc],[data-pcn],[data-pcflip],[data-pcx]"); if (!c) return;
  if (c.dataset.pc !== undefined) return pcShow(+c.dataset.pc);
  if (c.dataset.pcn) return pcShow(PCI + +c.dataset.pcn);
  if (c.dataset.pcflip) { const b = document.querySelector(".pcbig"); if (b) b.classList.toggle("flip"); return; }
  if (c.dataset.pcx) return pcClose();
});
document.addEventListener("keydown", e => { const lb = $("#pcLb"); if (S.view !== "res" || !lb || lb.hidden) return; if (e.key === "Escape") pcClose(); else if (e.key === "ArrowRight") pcShow(PCI + 1); else if (e.key === "ArrowLeft") pcShow(PCI - 1); else if (e.key === " " || e.key === "f") { e.preventDefault(); document.querySelector(".pcbig").classList.toggle("flip"); } });

/* ---------- docbook: a scrollable booklet, read like Apple Books ---------- */
const BK = { id: "doc", drawer: "", q: "", cur: 0, last: {} };
const NEWS_ISSUES = [["news01", "Issue 01 · Known since 2014 · Nov 2026"]];
const BOOKSRC = { doc: "doc/", news01: "news/" };
const BD = () => (window.BOOKS || {})[BK.id];
const pgImg = (b, n, th) => (th ? b.th : b.img).replace("{nn}", String(n).padStart(2, "0")).replace("{n}", n);
try { const o = JSON.parse(localStorage.getItem("pv-book2") || "{}"); BK.last = o.last || {}; } catch (e) { }
const bkSave = () => { BK.last[BK.id] = BK.cur; try { localStorage.setItem("pv-book2", JSON.stringify({ last: BK.last })); } catch (e) { } };
function openBook(id, page) { if (BK.id !== id) { BK.id = id; BK.cur = 0; BK.drawer = ""; BK.q = ""; } if (page) BK.pending = page; const v = $("#view"); if (v) v.dataset.v = ""; }
function loadScript(src) { return new Promise((res, rej) => { const e = document.createElement("script"); e.src = src; e.onload = res; e.onerror = rej; document.head.appendChild(e); }); }
const partOf = n => { const T = (BD() || {}).toc || []; let p = T[0]; for (const x of T) if (x.p <= n) p = x; return p; };
function vBook() {
  const B = t("bk"), D = BD();
  if (!D) { loadScript(BOOKSRC[BK.id] + "book.js").then(() => { if (S.view === "book") { $("#view").dataset.v = ""; render(); } }); return `<main class="bookv"><div class="wrap"><p class="hint">…</p></div></main>`; }
  const isNews = BK.id.startsWith("news"), pages = D.pages, pg = p => `<figure class="pg" id="pg-${p.n}" data-n="${p.n}"><img src="${pgImg(D, p.n)}" width="${p.w}" height="${p.h}" alt="${esc(B.page)} ${p.n}" loading="${p.n < D.first + 5 ? "eager" : "lazy"}" decoding="async">${(D.hot[p.n] || []).map(h => `<button type="button" class="hot" data-go="${h.to}" style="left:${(h.x * 100).toFixed(2)}%;top:${(h.y * 100).toFixed(2)}%;width:${(h.w * 100).toFixed(2)}%;height:${(h.h * 100).toFixed(2)}%" aria-label="${esc(B.page)} ${h.to}${h.label ? ": " + esc(h.label) : ""}"></button>`).join("")}</figure>`;
  // facing pages: odd pages sit on the right, so the first page stands alone
  const slides = [[pages[0]]]; for (let i = 1; i < pages.length; i += 2) slides.push(pages.slice(i, i + 2));
  return `<main class="bookv">
  <div class="bkbar"><div class="bkin">
    <a class="bkb" href="#res" aria-label="${esc(t("res").label)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span>${esc(t("res").label)}</span></a>
    <button type="button" class="bkb" data-bk="contents" aria-label="${esc(B.contents)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg><span>${esc(B.contents)}</span></button>
    <div class="bkt">${isNews ? `<label class="bkiss"><span class="vh">${esc(B.issue)}</span><select id="bkIssue">${NEWS_ISSUES.map(([id, l]) => `<option value="${id}" ${id === BK.id ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>` : `<b>${esc(B.title)}</b>`}<small id="bkPart">${esc(partOf(BK.cur || D.first).t)}</small></div>
    <button type="button" class="bkb ic" data-bk="search" aria-label="${esc(B.search)}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg></button>
    ${isNews ? `<button type="button" class="bkb ic" data-bk="zoom" aria-label="${esc(B.zoom)}" title="${esc(B.zoom)}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2M8.5 11h5M11 8.5v5"/></svg></button>` : ""}
    ${D.pdf ? `<a class="bkb ic" href="${D.pdf}" download aria-label="${esc(B.dl)}" title="${esc(B.dl)}">`: `<a class="bkb ic" hidden>`}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg></a>
  </div></div>
  <div class="bkstage">
    <button type="button" class="bkside l" data-bk="prev" aria-label="${esc(B.prev)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
    ${isNews ? `<p class="bkdraft">${esc(B.draft)}</p>` : ""}
    <div class="bkpages" id="bkPages" style="--pa:${D.ar || .7125}" tabindex="0" aria-label="${esc(B.title)}">${slides.map((sl, i) => `<div class="spr${sl.length === 1 ? " one" : ""}" data-s="${i}">${sl.map(pg).join("")}</div>`).join("")}</div>
    <button type="button" class="bkside r" data-bk="next" aria-label="${esc(B.next)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
  </div>
  <div class="bkscrub"><div class="bkin">
    <div class="bkrange"><div class="bkprev" id="bkPrev" hidden><img alt=""><span></span></div><input type="range" id="bkR" min="${D.first}" max="${D.last}" value="${BK.cur || D.first}" aria-label="${esc(B.page)}"></div>
    <span class="bkno" id="bkNo"></span>
  </div></div>
  <div class="bkdrawer" id="bkDrawer" ${BK.drawer ? "" : "hidden"}><div class="bkscrim" data-bk="close"></div><div class="bkpanel" role="dialog" aria-modal="true" aria-label="${esc(B.contents)}">${drawerHTML()}</div></div>
  <div class="bkzoom" id="bkZoom" hidden><div class="bkzbar"><span id="bkZn"></span><button type="button" class="btn o s" data-bk="unzoom">${esc(B.close)}</button></div><div class="bkzsc"><img id="bkZi" alt=""></div></div>
  </main>`;
}
function drawerHTML() {
  const B = t("bk"), D = BD(), cur = BK.cur || D.first, cp = partOf(cur);
  const tabs = `<div class="bktabs" role="tablist">${["contents", "pages", "search"].map(k => `<button type="button" role="tab" data-bk="${k}" aria-selected="${BK.drawer === k}">${esc(B[k])}</button>`).join("")}<button type="button" class="bkb ic bkx" data-bk="close" aria-label="${esc(B.close)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
  let c = "";
  if (BK.drawer === "contents") c = `<p class="bkhint">${esc(B.jumpHint)}</p><ol class="bktoc">${D.toc.map(x => `<li class="${x === cp ? "on" : ""}"><button type="button" class="bkpart" data-go="${x.p}"><i>${esc(x.c)}</i><span>${esc(x.t)}</span><em>${x.p}</em></button>${x.s.length ? `<ol>${x.s.map(y => `<li><button type="button" data-go="${y.p}" class="${y.p === cur ? "on" : ""}"><span>${esc(y.t)}</span><em>${y.p}</em></button></li>`).join("")}</ol>` : ""}</li>`).join("")}</ol>`;
  if (BK.drawer === "pages") c = `<div class="bkthumbs">${D.pages.map(p => `<button type="button" data-go="${p.n}" class="${p.n === cur ? "on" : ""}"><img src="${pgImg(D, p.n, 1)}" alt="" loading="lazy"><span>${p.n}</span></button>`).join("")}</div>`;
  if (BK.drawer === "search") { const q = BK.q.trim().toLowerCase(), T = (window.BOOKTEXT || {})[BK.id]; let hits = [];
    if (q.length > 1 && T) for (const [n, tx] of Object.entries(T)) { const i = tx.toLowerCase().indexOf(q); if (i >= 0) hits.push([+n, tx.slice(Math.max(0, i - 50), i), tx.slice(i, i + q.length), tx.slice(i + q.length, i + q.length + 70)]); }
    c = `<input type="search" id="bkQ" placeholder="${esc(B.searchP)}" value="${esc(BK.q)}" autocomplete="off"><ol class="bkhits">${!T ? "<li>…</li>" : q.length > 1 && !hits.length ? `<li class="none">${esc(B.noHits)}</li>` : hits.slice(0, 40).map(([n, a, m, b]) => `<li><button type="button" data-go="${n}"><em>${esc(B.page)} ${n} · ${esc(partOf(n).t)}</em><span>…${esc(a)}<mark>${esc(m)}</mark>${esc(b)}…</span></button></li>`).join("")}</ol>`; }
  return tabs + `<div class="bkbody">${c}</div>`;
}
const bkPg = () => document.getElementById("bkPages");
const bkSlideOf = el => { const sp = el.parentElement; return sp && getComputedStyle(sp).display !== "contents" ? sp : el; };
function bkJump(n, smooth) {
  const D = BD(); n = Math.max(D.first, Math.min(D.last, n));
  const el = document.getElementById("pg-" + n), box = bkPg(); if (!el || !box) return;
  BK.drawer = ""; const dr = $("#bkDrawer"); if (dr) dr.hidden = true; document.documentElement.classList.remove("bk-lock");
  const tg = bkSlideOf(el), sm = smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  bkLock = Date.now() + (sm ? 1500 : 250);
  box.scrollTo({ left: tg.offsetLeft - (box.clientWidth - tg.offsetWidth) / 2, behavior: sm ? "smooth" : "auto" });
  BK.cur = n; bkSync();
}
function bkStep(dir) {
  const box = bkPg(); if (!box) return; const el = document.getElementById("pg-" + BK.cur); if (!el) return;
  const cur = bkSlideOf(el), all = [...box.querySelectorAll(getComputedStyle(cur).display === "contents" || cur === el ? ".pg" : ".spr")];
  const i = all.indexOf(cur), nx = all[Math.max(0, Math.min(all.length - 1, i + dir))]; if (!nx) return;
  bkJump(+(nx.dataset.n || nx.querySelector(".pg").dataset.n), true);
}
function bkWhich() {
  const box = bkPg(); if (!box) return 0; const mid = box.getBoundingClientRect().left + box.clientWidth / 2; let best = 0, bd = 1e9;
  for (const f of box.querySelectorAll(".pg")) { const r = f.getBoundingClientRect(); const d = Math.abs((r.left + r.right) / 2 - mid); if (d < bd) { bd = d; best = +f.dataset.n; } }
  // in a spread, the left page names the pair
  const el = document.getElementById("pg-" + best), sp = el && bkSlideOf(el); if (sp && sp !== el) best = +sp.querySelector(".pg").dataset.n;
  return best;
}
function bkSync() {
  const D = BD(); if (!D) return; const B = t("bk"), r = $("#bkR"), no = $("#bkNo"), pt = $("#bkPart");
  const el = document.getElementById("pg-" + BK.cur), sp = el && bkSlideOf(el), ns = sp && sp !== el ? [...sp.querySelectorAll(".pg")].map(x => x.dataset.n) : [BK.cur];
  if (r && !r.matches(":active")) { r.value = BK.cur; r.style.setProperty("--p", ((BK.cur - D.first) / (D.last - D.first) * 100).toFixed(1) + "%"); }
  if (no) no.textContent = `${ns.length > 1 ? B.pages2 : B.page} ${ns.join("–")} ${B.of} ${D.last}`; if (pt) pt.textContent = partOf(BK.cur).t; bkSave();
}
function bkDrawer(k) {
  BK.drawer = k; const dr = $("#bkDrawer"); if (!dr) return;
  if (!k) { dr.hidden = true; document.documentElement.classList.remove("bk-lock"); return; }
  if (k === "search" && !(window.BOOKTEXT || {})[BK.id]) loadScript(BOOKSRC[BK.id] + "text.js").then(() => { if (BK.drawer === "search") bkDrawer("search"); });
  dr.querySelector(".bkpanel").innerHTML = drawerHTML(); dr.hidden = false; document.documentElement.classList.add("bk-lock");
  const on = dr.querySelector(".bkbody .on"); if (on) on.scrollIntoView({ block: "center" });
  if (k === "search") { const q = $("#bkQ"); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
}
let bkLock = 0, bkRaf = 0;
addEventListener("resize", () => { if (S.view === "book" && bkPg()) bkJump(BK.cur); });
function bookGo(n) { BK.pending = n; }
function initBook() {
  const D = BD(), box = bkPg(); if (!D || !box) return;
  if (!BK.cur) BK.cur = BK.last[BK.id] || D.first;
  box.addEventListener("scrollend", () => { bkLock = 0; const n = bkWhich(); if (n && n !== BK.cur) { BK.cur = n; bkSync(); } });
  box.addEventListener("scroll", () => { if (bkRaf) return; bkRaf = requestAnimationFrame(() => { bkRaf = 0; if (Date.now() < bkLock) return; const n = bkWhich(); if (n && n !== BK.cur) { BK.cur = n; bkSync(); } }); }, { passive: true });
  // a vertical wheel or trackpad turns pages sideways
  box.addEventListener("wheel", e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); box.scrollBy({ left: e.deltaY }); } }, { passive: false });
  const go = BK.pending || BK.cur; BK.pending = 0; if (BK.pending === 0) BK.cur = go; requestAnimationFrame(() => bkJump(go));
}
document.addEventListener("click", e => {
  const g = e.target.closest("[data-go]"); if (g && S.view === "book") { e.preventDefault(); e.stopPropagation(); bkJump(+g.dataset.go, false); return; }
  const b = e.target.closest("[data-bk]"); if (!b || S.view !== "book") return; const k = b.dataset.bk, D = BD();
  if (k === "contents" || k === "pages" || k === "search") return bkDrawer(k);
  if (k === "close") return bkDrawer("");
  if (k === "zoom") { const z = $("#bkZoom"); if (!z) return; $("#bkZi").src = pgImg(BD(), BK.cur); $("#bkZn").textContent = `${t("bk").page} ${BK.cur}`; z.hidden = false; document.documentElement.classList.add("bk-lock"); return; }
  if (k === "unzoom") { const z = $("#bkZoom"); if (z) z.hidden = true; document.documentElement.classList.remove("bk-lock"); return; }
  if (false) { BK.zoom = Math.max(.7, Math.min(1.6, +(BK.zoom + (k === "zin" ? .15 : -.15)).toFixed(2))); const m = document.querySelector(".bookv"); if (m) m.style.setProperty("--bz", BK.zoom); bkSave(); requestAnimationFrame(() => bkJump(BK.cur)); return; }
  if (k === "spread") { BK.spread = !BK.spread; bkSave(); const keep = BK.cur; $("#view").dataset.v = ""; render(); requestAnimationFrame(() => bkJump(keep)); return; }
  if (k === "prev" || k === "next") { bkStep(k === "next" ? 1 : -1); return; }
}, true);
document.addEventListener("input", e => {
  if (S.view !== "book") return;
  if (e.target.id === "bkQ") { BK.q = e.target.value; const pos = e.target.selectionStart; bkDrawer("search"); const q = $("#bkQ"); if (q) q.setSelectionRange(pos, pos); return; }
  if (e.target.id === "bkR") { const n = +e.target.value, D = BD(), pv = $("#bkPrev"); e.target.style.setProperty("--p", ((n - D.first) / (D.last - D.first) * 100).toFixed(1) + "%"); if (pv) { pv.hidden = false; pv.querySelector("img").src = pgImg(BD(), n, 1); pv.querySelector("span").textContent = `${n} · ${partOf(n).t}`; pv.style.left = ((n - D.first) / (D.last - D.first) * 100) + "%"; } const no = $("#bkNo"); if (no) no.textContent = `${t("bk").page} ${n} ${t("bk").of} ${D.last}`; }
});
document.addEventListener("change", e => { if (e.target.id === "bkR" && S.view === "book") { const pv = $("#bkPrev"); if (pv) pv.hidden = true; bkJump(+e.target.value); } });
document.addEventListener("keydown", e => {
  if (S.view !== "book" || (e.target.closest && e.target.closest("input,textarea"))) return;
  if (e.key === "Escape" && BK.drawer) { bkDrawer(""); return; }
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); bkStep(e.key === "ArrowRight" ? 1 : -1); }
});

/* ---------- feedback: pain points, feature requests, corrections ---------- */
const FBI = {
  pain: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 15.5c1-1.2 2.2-1.8 3.5-1.8s2.5.6 3.5 1.8M9 9.5h.01M15 9.5h.01"/></svg>`,
  idea: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0012 3z"/></svg>`,
  wrong: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5h.01"/></svg>`,
  other: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>`
};
const votesOf = id => { let n = 0, mine = false; for (const [k, v] of S.v.fvotes || []) if (v && v.f === id) { n++; if (k === id + "__" + DEV) mine = true; } return { n, mine }; };
function ideasList() {
  const out = [];
  for (const [id, f] of S.v.feedback || []) { if (!f || (f.status === "hidden" && !S.owner)) continue; out.push(Object.assign({ id }, f, { votes: votesOf(id) })); }
  return out.sort((a, b) => (b.status !== "done") - (a.status !== "done") || b.votes.n - a.votes.n || (b.at || 0) - (a.at || 0));
}
function ideaCard(f) {
  const F = t("fb"), v = f.votes, st = f.status || "new";
  return `<li class="idea"><div class="itop"><span class="ik k-${esc(f.kind)}">${FBI[f.kind] || FBI.other}${esc((F.kinds[f.kind] || F.kinds.other)[0])}</span>${(f.where || []).map(w => `<span class="iw">${esc(F.where[w] || w)}</span>`).join("")}${f.impact ? `<span class="iw imp-${esc(f.impact)}">${esc(F.impact[f.impact] || "")}</span>` : ""}<span class="ist s-${esc(st)}">${esc(F.status[st] || st)}</span></div>
  <p>${esc(f.text)}</p>${f.reply ? `<p class="ireply"><b>${esc(F.replyL)}</b> ${esc(f.reply)}</p>` : ""}
  <div class="ibot"><button type="button" class="metoo" data-vote="${esc(f.id)}" aria-pressed="${v.mine}"><span aria-hidden="true">＋</span>${esc(F.metoo)} <b>${v.n}</b></button><small>${esc(F.roles[f.role] || "")}${f.at ? " · " + new Date(f.at).toLocaleDateString(S.lang === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "short" }) : ""}</small>
  ${S.owner ? `<span class="iown">${["new", "planned", "done", "hidden"].map(k => `<button type="button" data-fbst="${esc(f.id)}" data-v="${k}" aria-pressed="${st === k}">${esc(F.status[k])}</button>`).join("")}</span>` : ""}</div></li>`;
}
function topIdeas() {
  const F = t("fb"), L = ideasList().filter(f => f.status !== "done").slice(0, 3);
  if (!L.length) return "";
  return `<div class="topi"><div class="topih"><b>${esc(F.topH)}</b><a href="#ideas">${esc(F.seeAll)} →</a></div><ol class="ideas">${L.map(ideaCard).join("")}</ol></div>`;
}
function vIdeas() {
  const F = t("fb"), f = S.fb, k = f.kind;
  const chips = (key, opts, multi) => `<div class="row fbchips">${Object.entries(opts).map(([v, l]) => `<button type="button" class="chip" data-fb="${key}" data-v="${v}" aria-pressed="${multi ? f[key].includes(v) : f[key] === v}">${esc(l)}</button>`).join("")}</div>`;
  const list = ideasList().filter(x => S.fbF === "all" || x.kind === S.fbF);
  const form = S.fbDone ? `<div class="fbdone"><span class="fbi big">${FBI.idea}</span><h3>${esc(F.thanksH)}</h3><p>${esc(F.thanksP)}</p><div class="grid2"><button class="btn o" data-act="fbmore">${esc(F.another)}</button><a class="btn" href="#fbboard">${esc(F.seeBoard)}</a></div></div>` : `
    <div class="fbstep"><span class="lab"><i>1</i>${esc(F.q1)}</span><div class="fbkinds">${Object.entries(F.kinds).map(([v, [a, b]]) => `<button type="button" data-fb="kind" data-v="${v}" aria-pressed="${k === v}"><span class="fbi">${FBI[v]}</span><b>${esc(a)}</b><small>${esc(b)}</small></button>`).join("")}</div></div>
    ${k ? `<div class="fbstep"><span class="lab"><i>2</i>${esc(F.q2)}</span>${chips("where", F.where, true)}</div>
    ${k === "pain" || k === "wrong" ? `<div class="fbstep"><span class="lab"><i>3</i>${esc(F.q3)}</span>${chips("impact", F.impact)}</div>` : ""}
    <div class="fbstep"><label class="lab" for="fbText"><i>${k === "pain" || k === "wrong" ? 4 : 3}</i>${esc(F.qText[k])}</label><textarea id="fbText" maxlength="500" rows="4" placeholder="${esc(F.ph[k])}"></textarea><span class="small">${esc(F.privacy)}</span></div>
    <div class="fbstep"><span class="lab"><i>${k === "pain" || k === "wrong" ? 5 : 4}</i>${esc(F.q5)}</span>${chips("role", F.roles)}</div>
    <button class="btn v wide" data-act="fbsend">${esc(F.send)}</button>` : ""}`;
  return `<main class="ideasv"><div class="wrap">${banner()}<div class="th"><h2>${esc(F.pageH)}</h2></div><p class="hint">${esc(F.pageP)}</p>
  <div class="fbform">${form}</div>
  <h3 id="fbboard" class="fbbh">${esc(F.boardH)} <small>${ideasList().length}</small></h3>
  <div class="row fbchips">${["all", "pain", "idea", "wrong", "other"].map(x => `<button type="button" class="chip" data-fbf="${x}" aria-pressed="${S.fbF === x}">${esc(x === "all" ? F.all : F.kinds[x][0])}</button>`).join("")}</div>
  ${list.length ? `<ol class="ideas">${list.map(ideaCard).join("")}</ol>` : `<div class="note q">${esc(F.empty)}</div>`}</div></main>`;
}

/* ---------- record wizard ---------- */
const blank = (keep = {}) => Object.assign({ id: uid("h"), area: "", lane: "", newLane: "", code: "", consent: false, freq: null, wd: [], last: "", goes: null, probs: [], none: false, since: "", sq: null, note: "", ref: "", step: 0, edit: false, photo: 0, photoAt: 0, lm: 0, dist: null, acc: null, locBy: "", geo: "", checks: [false, false, false], agreeAt: 0, pics: [] }, keep);
function laneKeyOf(d) { if (d.newLane && d.newLane.trim()) return "c-" + (d.area || "other") + "-" + slug(d.newLane.trim()); return d.lane; }
function suggestCode(key, area) {
  const o = OSMBY.get(key); const pre = o ? o.id : ((AREAS.find(a => a.k === area) || {}).s || "H") + "-" + (laneDoc(key).name || S.draft.newLane || "X").replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase();
  const used = new Set((S.byLane.get(key) || []).map(h => String(h.code || "").toUpperCase()));
  let n = (S.byLane.get(key) || []).length + 1; let c;
  do { c = `${pre}-${String(n).padStart(2, "0")}`; n++; } while (used.has(c.toUpperCase()));
  return c;
}
function dupCode(d) { const key = laneKeyOf(d); const c = String(d.code || "").trim().toUpperCase(); if (!c) return false; return (S.byLane.get(key) || []).some(h => h.id !== d.id && String(h.code || "").trim().toUpperCase() === c); }
function missing(d) {
  const m = [], n = t("need");
  if (!d.area) m.push([0, n.area]); if (!laneKeyOf(d)) m.push([0, n.lane]); if (!String(d.code).trim()) m.push([0, n.code]);
  if (d.freq === null || d.freq === undefined) m.push([1, n.freq]);
  if (!d.probs.length && !d.none) m.push([2, n.probs]);
  if (d.probs.length && !d.since) m.push([3, n.since]);
  if (!(d.pics || []).length) m.push([3, n.photo]);
  if (!d.locBy) m.push([4, n.loc]);
  if (!(d.checks || []).every(Boolean)) m.push([4, n.checks]);
  if (!d.agreeAt) m.push([4, n.agree]);
  return m;
}
function pickItems() {
  const q = (S.pq || "").trim().toLowerCase(); const d = S.draft;
  let L = OSML.filter(l => !q || laneLabel(l.key).toLowerCase().includes(q) || l.id.toLowerCase().includes(q) || (l.name || "").toLowerCase().includes(q));
  const custom = [...S.v.lanes.keys()].filter(k => !OSMBY.has(k) && (!q || laneLabel(k).toLowerCase().includes(q)));
  const RES = l => ["residential", "living_street", "service"].includes(l.hw) ? 1 : 0;
  L.sort((a, b) => (S.byLane.has(b.key) - S.byLane.has(a.key)) || (RES(b) - RES(a)) || (!!(b.name || laneDoc(b.key).name) - !!(a.name || laneDoc(a.key).name)) || b.len - a.len);
  const items = [...custom.map(k => ({ key: k, sub: areaName(laneDoc(k).area, S.lang) })), ...L.slice(0, 40).map(l => ({ key: l.key, sub: l.id + " · " + l.cls }))];
  return items.map(it => `<button type="button" data-pick="${esc(it.key)}" aria-pressed="${d.lane === it.key && !d.newLane}"><span>${esc(laneLabel(it.key))}</span><small>${esc(it.sub)}${S.byLane.has(it.key) ? " · " + S.byLane.get(it.key).length : ""}</small></button>`).join("");
}
/* ================= organisers: sign up, approval, admin ================= */
function myOrg() { return S.org && S.me ? S.org.get(S.me) : null; }
function canRecord() { if (!S.db) return true; if (S.owner) return true; const o = myOrg(); return !!(o && o.status === "approved"); }
function orgCode() { if (S.owner) return "ADMIN"; const o = myOrg(); return o && o.code || ""; }
function vJoin() {
  const O = t("org"), o = myOrg(), a = S.myApp;
  const box = (h, p, extra = "") => `<main><div class="wrap jwrap"><div class="jcard"><span class="lbl2"><i>!</i>${esc(O.eyebrow)}</span><h2>${esc(h)}</h2><p>${esc(p)}</p>${extra}</div></div></main>`;
  if (!S.me) return box(O.signinH, O.signinP);
  if (!S.orgReady) return box(O.waitH, "");
  if (o && o.status === "rejected") return box(O.rejH, O.rejP);
  if (o && o.status === "suspended") return box(O.susH, O.susP);
  if (a && !o) return box(O.pendH, O.pendP, `<dl class="jsum"><dt>${esc(O.f.name)}</dt><dd>${esc(a.name)}</dd><dt>${esc(O.f.area)}</dt><dd>${esc(nm(AREAS.find(x => x.k === a.area) || { en: a.area, ta: a.area }))}</dd><dt>${esc(O.sentL)}</dt><dd>${esc(new Date(a.at).toLocaleDateString())}</dd></dl>`);
  const f = S.join || {};
  return `<main><div class="wrap jwrap"><form class="jcard" id="joinForm" novalidate>
    <span class="lbl2"><i>1</i>${esc(O.eyebrow)}</span><h2>${esc(O.h)}</h2><p>${esc(O.p)}</p>
    <ol class="jsteps">${O.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
    <label class="field"><span class="lab">${esc(O.f.name)}</span><input id="j-name" autocomplete="name" maxlength="80" value="${esc(f.name || "")}" required></label>
    <label class="field"><span class="lab">${esc(O.f.phone)}</span><input id="j-phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="14" placeholder="98xxxxxxxx" value="${esc(f.phone || "")}" required><span class="small">${esc(O.f.phoneH)}</span></label>
    <label class="field"><span class="lab">${esc(O.f.area)}</span><select id="j-area" required><option value="">${esc(O.f.pick)}</option>${AREAS.map(x => `<option value="${x.k}" ${f.area === x.k ? "selected" : ""}>${esc(nm(x))}</option>`).join("")}</select></label>
    <label class="field"><span class="lab">${esc(O.f.lanes)}</span><input id="j-lanes" maxlength="160" placeholder="${esc(O.f.lanesP)}" value="${esc(f.lanes || "")}"></label>
    <label class="field"><span class="lab">${esc(O.f.role)}</span><select id="j-role" required><option value="">${esc(O.f.pick)}</option>${Object.entries(O.roles).map(([k, l]) => `<option value="${k}" ${f.role === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
    <label class="field"><span class="lab">${esc(O.f.ref)}</span><input id="j-ref" maxlength="80" placeholder="${esc(O.f.refP)}" value="${esc(f.ref || "")}"></label>
    <label class="check"><input type="checkbox" id="j-adult" ${f.adult ? "checked" : ""}><span>${esc(O.f.adult)}</span></label>
    <label class="check"><input type="checkbox" id="j-ok" ${f.ok ? "checked" : ""}><span>${esc(O.f.ok)}</span></label>
    <p class="small jpriv">${esc(O.priv)}</p>
    <p class="jerr" id="jErr" role="alert"></p>
    <button class="btn v" type="submit">${esc(O.send)}</button>
  </form></div></main>`;
}
document.addEventListener("submit", async e => {
  if (e.target.id !== "joinForm") return; e.preventDefault();
  const O = t("org"), g = id => (document.getElementById(id) || {}), err = $("#jErr");
  const f = { name: g("j-name").value.trim(), phone: g("j-phone").value.replace(/[^0-9]/g, "").replace(/^(91)(\d{10})$/, "$2"), area: g("j-area").value, lanes: g("j-lanes").value.trim(), role: g("j-role").value, ref: g("j-ref").value.trim(), adult: g("j-adult").checked, ok: g("j-ok").checked };
  S.join = f;
  const bad = !f.name || f.name.length < 2 ? O.e.name : !/^[6-9]\d{9}$/.test(f.phone) ? O.e.phone : !f.area ? O.e.area : !f.role ? O.e.role : !f.adult ? O.e.adult : !f.ok ? O.e.ok : "";
  if (bad) { err.textContent = bad; return; }
  const doc = { name: f.name, phone: f.phone, area: f.area, lanes: f.lanes, role: f.role, ref: f.ref, adult: true, consent: true, at: Date.now(), lang: S.lang };
  try { await S.db.collection("applications").doc(S.me).set(doc); S.myApp = doc; S.join = null; S.justNav = true; render(); window.scrollTo(0, 0); }
  catch (x) { err.textContent = O.e.send; }
});
function vAdmin() {
  const O = t("org"), A = O.ad;
  if (!S.owner) return `<main><div class="wrap jwrap"><div class="jcard"><h2>${esc(A.noH)}</h2><p>${esc(A.noP)}</p></div></div></main>`;
  const apps = [...(S.apps || new Map())].sort((x, y) => y[1].at - x[1].at), org = S.org || new Map();
  const by = new Map(); for (const [, h] of S.v.households) if (h && h.by) { const r = by.get(h.by) || { n: 0, last: 0 }; r.n++; r.last = Math.max(r.last, h.at || 0); by.set(h.by, r); }
  const pend = apps.filter(([id]) => !org.has(id)), ok = apps.filter(([id]) => (org.get(id) || {}).status === "approved"), off = apps.filter(([id]) => ["rejected", "suspended"].includes((org.get(id) || {}).status));
  const areaN = k => nm(AREAS.find(x => x.k === k) || { en: k || "–", ta: k || "–" });
  const row = ([id, a], kind) => { const o = org.get(id) || {}, r = by.get(id) || { n: 0, last: 0 };
    return `<article class="arow"><div class="arh">${o.code ? `<b class="acode">${esc(o.code)}</b>` : ""}<b>${esc(a.name)}</b><span class="small">${esc(O.roles[a.role] || a.role || "")} · ${esc(areaN(a.area))}</span></div>
    <dl class="adl"><dt>${esc(O.f.phone)}</dt><dd><a href="tel:+91${esc(a.phone)}">${esc(a.phone)}</a></dd><dt>${esc(A.lanesL)}</dt><dd>${esc(a.lanes || "–")}</dd><dt>${esc(A.refL)}</dt><dd>${esc(a.ref || "–")}</dd><dt>${esc(A.applied)}</dt><dd>${esc(new Date(a.at).toLocaleString())}</dd>${kind === "ok" ? `<dt>${esc(A.houses)}</dt><dd>${r.n}${r.last ? " · " + esc(A.lastAt) + " " + esc(new Date(r.last).toLocaleDateString()) : ""}</dd>` : ""}${o.status && kind === "off" ? `<dt>${esc(A.status)}</dt><dd>${esc(A.st[o.status] || o.status)}</dd>` : ""}</dl>
    <div class="row">${kind === "pend" ? `<button class="btn v s" data-adm="approve" data-id="${esc(id)}">${esc(A.approve)}</button><button class="btn o s" data-adm="reject" data-id="${esc(id)}">${esc(A.reject)}</button>` : kind === "ok" ? `<button class="btn o s" data-adm="suspend" data-id="${esc(id)}">${esc(A.suspend)}</button>` : `<button class="btn o s" data-adm="approve" data-id="${esc(id)}">${esc(A.restore)}</button>`}</div></article>`; };
  const sec = (h, list, kind, empty) => `<section class="asec"><h3>${esc(h)} <span class="acount">${list.length}</span></h3>${list.length ? list.map(x => row(x, kind)).join("") : `<p class="hint">${esc(empty)}</p>`}</section>`;
  const counts = ["households", "lanes", "diary", "issues", "feedback"].map(c => `<li><b>${(S.v[c] || new Map()).size}</b><span>${esc(A.cols[c])}</span></li>`).join("");
  return `<main class="admv"><div class="wrap">
    <div class="reshead"><h2>${esc(A.h)}</h2><p class="lede">${esc(A.p)}</p></div>
    ${sec(A.pendH, pend, "pend", A.pendE)}${sec(A.okH, ok, "ok", A.okE)}${off.length ? sec(A.offH, off, "off", "") : ""}
    <section class="asec"><h3>${esc(A.dataH)}</h3><p class="hint">${esc(A.dataP)}</p><ul class="acounts">${counts}</ul>
      <div class="row"><button class="btn v s" data-adm="csv">${esc(A.csv)}</button><button class="btn o s" data-adm="json">${esc(A.json)}</button></div></section>
  </div></main>`;
}
async function admSave(name, blob) { let dl = null; try { dl = await window.claude.use("downloads"); } catch (e) { } if (!dl) { toast(t("dlFail")); return; } try { await dl.save({ filename: name, data: blob }); } catch (e) { toast(t("dlFail")); } }
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-adm]"); if (!b || !S.owner || !S.db) return; const A = t("org").ad, k = b.dataset.adm, id = b.dataset.id;
  if (k === "approve") { const used = [...S.org.values()].map(o => +String(o.code || "").replace(/\D/g, "") || 0); const old = (S.org.get(id) || {}).code; const code = old || "ORG-" + String(Math.max(0, ...used) + 1).padStart(2, "0"); const a = S.apps.get(id) || {};
    try { await S.db.collection("organisers").doc(id).set({ status: "approved", code, area: a.area || "", at: Date.now() }); toast(A.done.approve + " " + code); } catch (x) { toast(t("fail")); } return; }
  if (k === "reject" || k === "suspend") { try { await S.db.collection("organisers").doc(id).set(Object.assign({}, S.org.get(id) || {}, { status: k === "reject" ? "rejected" : "suspended", at: Date.now() })); toast(A.done[k]); } catch (x) { toast(t("fail")); } return; }
  const stamp = new Date().toISOString().slice(0, 10);
  if (k === "json") { const out = {}; for (const c of COLS) out[c] = Object.fromEntries(S.v[c] || new Map()); out.organisers = Object.fromEntries(S.org); out.applications = Object.fromEntries(S.apps); return admSave(`padhiveedu-backup-${stamp}.json`, new Blob([JSON.stringify(out, null, 2)], { type: "application/json" })); }
  if (k === "csv") { const cols = ["id", "organiser", "area", "lane", "lane_name", "house_code", "collection_days", "last_came", "problems", "since", "note", "photos", "location_check", "recorded_at"];
    const q = v => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const rows = [...S.v.households].map(([hid, h]) => [hid, (S.org.get(h.by) || {}).code || (h.org || ""), h.area, h.lane, laneLabel(h.lane), h.code, h.freq, h.last, (h.probs || []).join(" "), h.since, h.note, (h.pics || []).length, h.ver ? h.ver.loc : "", h.at ? new Date(h.at).toISOString() : ""].map(q).join(","));
    return admSave(`padhiveedu-households-${stamp}.csv`, new Blob(["\ufeff" + cols.join(",") + "\n" + rows.join("\n")], { type: "text/csv" })); }
});
function vRecord() {
  if (!canRecord()) return vJoin();
  if (S.done) return vDone();
  const d = S.draft || (S.draft = blank()); const st = S.step; const W = t("w"), H = t("wh"); let b = "";
  if (st === 0) {
    const key = laneKeyOf(d); const dup = dupCode(d);
    b = `<span class="lab">${esc(t("area"))}</span><div class="row" style="margin-bottom:16px">${AREAS.map(a => `<button class="chip" data-area="${a.k}" aria-pressed="${d.area === a.k}">${esc(nm(a))}</button>`).join("")}</div>
    <span class="lab">${esc(t("laneFind"))}</span>${mapBox("pickmap", true)}
    <input id="pickQ" type="search" placeholder="${esc(t("search"))}" value="${esc(S.pq || "")}" autocomplete="off" style="margin-top:10px"><div class="picklist" id="pickList">${pickItems()}</div>
    <label class="field"><span class="lab">${esc(t("laneNew"))}</span><input id="f-newLane" value="${esc(d.newLane)}" placeholder="${esc(t("laneNewP"))}" autocomplete="off"></label>
    ${key ? `<div class="note q"><b>${esc(t("lane"))}:</b> ${esc(d.newLane ? d.newLane : laneLabel(key))}${OSMBY.get(key) && !d.newLane ? " · " + OSMBY.get(key).id : ""}</div>` : ""}
    <label class="field"><span class="lab">${esc(t("code"))}</span><div class="row" style="flex-wrap:nowrap"><input id="f-code" value="${esc(d.code)}" autocomplete="off" autocapitalize="characters" style="text-transform:uppercase">${key ? `<button class="btn o s nowrap" data-act="suggest" type="button">${esc(suggestCode(key, d.area))}</button>` : ""}</div><span class="small">${esc(t("codeH"))}</span></label>
    ${dup ? wbox("err", t("codeDupH"), t("codeDup")) : ""}
    ${wbox("info", t("vf").aheadH, t("vf").ahead)}`;
  }
  if (st === 1) { const wd = d.wd || []; b = `<span class="lab">${esc(t("days"))}</span><div class="week">${t("wd").map((l, n) => `<button class="wd" data-wd="${n}" aria-pressed="${wd.includes(n)}" aria-label="${esc(t("wdFull")[n])}">${esc(l)}</button>`).join("")}</div>
    <div class="weekout"><b>${d.freq === -1 ? "?" : d.freq == null ? "–" : d.freq}</b><span>${esc(t("perWeek"))}</span><span class="row" style="margin-left:auto"><button class="chip" data-wdall="1">${esc(t("everyDay"))}</button><button class="chip" data-wdall="0">${esc(t("never"))}</button><button class="chip" data-freq="-1" aria-pressed="${d.freq === -1}">${esc(t("notSure"))}</button></span></div>
    <span class="lab">${esc(t("lastCame"))}</span><div class="row" style="margin-bottom:8px">${t("lastQ").map((l, n) => `<button class="chip" data-lastd="${[0, 1, 3, 7][n]}" aria-pressed="${d.last === iso(Date.now() - [0, 1, 3, 7][n] * DAY)}">${esc(l)}</button>`).join("")}</div>
    <label class="field" style="max-width:220px"><input type="date" id="f-last" value="${esc(d.last)}" max="${today()}" min="2014-01-01" aria-label="${esc(t("lastCame"))}"></label>
    <span class="lab">${esc(t("goes"))}</span><div class="row">${t("goesO").map((l, i) => `<button class="chip" data-goes="${i}" aria-pressed="${d.goes === i}">${esc(l)}</button>`).join("")}</div>`; }
  if (st === 2) b = `<div class="tiles">${PROBS.map(p => `<button class="tile" data-prob="${p.k}" aria-pressed="${d.probs.includes(p.k)}">${ico(p.k)}${esc(nm(p))}</button>`).join("")}<button class="tile" data-prob="none" aria-pressed="${d.none}">${ico("none")}${esc(t("none"))}</button></div>`;
  if (st === 3) {
    const now = new Date(), Y = now.getFullYear(), sd = d.since ? new Date(toMs(d.since)) : null, sy = sd ? sd.getFullYear() : Y - 1, sm = sd ? sd.getMonth() : now.getMonth(), maxM = sy === Y ? now.getMonth() : 11, V = t("vf");
    b = (d.probs.length ? `<div class="tl since2"><div class="tlout"><b id="tlDays">${d.since ? daysSince(d.since) : "–"}</b><span id="tlLbl">${d.since ? esc(t("dayW")) + " · " + esc(t("sinceL")) + " " + esc(MON[sm] + " " + sy) : esc(t("tlH"))}</span></div>
    <label class="sl"><span class="slh"><span>${esc(t("yearL"))}</span><b id="yOut">${sy}</b></span><input type="range" id="f-y" min="2000" max="${Y}" value="${sy}" step="1" style="--p:${((sy - 2000) / (Y - 2000) * 100).toFixed(1)}%" aria-label="${esc(t("yearL"))}"><span class="slt"><i>2000</i><i>${Math.round((2000 + Y) / 2)}</i><i>${Y}</i></span></label>
    <label class="sl"><span class="slh"><span>${esc(t("monthL"))}</span><b id="mOut">${esc(MON[sm])}</b></span><input type="range" id="f-m" min="0" max="${maxM}" value="${Math.min(sm, maxM)}" step="1" style="--p:${(maxM ? Math.min(sm, maxM) / maxM * 100 : 100).toFixed(1)}%" aria-label="${esc(t("monthL"))}"><span class="slt"><i>${esc(MON[0])}</i><i>${esc(MON[maxM])}</i></span></label>
    <div class="row" style="margin:16px 0 6px">${t("sinceQ").slice(0, 2).map((l, i) => `<button class="chip" data-sq="${i}" aria-pressed="${d.sq === i}">${esc(l)}</button>`).join("")}<span class="small">${esc(t("elder"))}</span></div>
    ${fold(t("exact"), `<input type="date" id="f-since" value="${esc(d.since)}" max="${today()}" min="2000-01-01" aria-label="${esc(t("exact"))}">`)}</div>` : "") +
    `<div class="phstep"><span class="lab">${esc(t("photo"))} <em class="req">${esc(V.req)}</em></span>
    ${wbox("warn", V.rulesH, V.rules)}
    <div class="phgrid" id="phgrid">${(d.pics || []).map((p, i) => `<figure class="phit" data-phk="${esc(p.k)}"><button type="button" class="phx" data-rmph="${i}" aria-label="${esc(t("remove"))}">×</button><figcaption>${i + 1}</figcaption></figure>`).join("")}
      ${(d.pics || []).length < 6 ? `<label class="phadd"><input type="file" id="f-photo" accept="image/*" capture="environment" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><b>${esc((d.pics || []).length ? V.addMore : V.take)}</b></label>
      <label class="phadd g"><input type="file" id="f-photos" accept="image/*" multiple hidden><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 16l5-5 4 4 3-3 4 4"/></svg><b>${esc(V.gallery)}</b></label>` : ""}</div>
    <p class="small phn">${esc(V.count((d.pics || []).length))}</p>
    ${!(d.pics || []).length ? wbox("err", V.needH, V.need) : (d.pics || []).some(p => Date.now() - p.at > DAY) ? wbox("warn", V.oldH, V.old) : wbox("ok", V.okH, V.ok)}</div>
    <label class="field notef"><span class="lab">${esc(t("noteL"))}</span><span class="small nhow">${esc(t("noteHow"))}</span><textarea id="f-note" class="ruled" rows="4" maxlength="300" placeholder="${esc(t("noteP"))}">${esc(d.note)}</textarea><span class="small">${esc(t("noteH"))}</span></label>`;
  }
  if (st === 4) {
    const V = t("vf"), key = laneKeyOf(d), ck = d.checks || [], when = x => new Date(x).toLocaleTimeString(S.lang === "ta" ? "ta-IN" : "en-IN", { hour: "numeric", minute: "2-digit" });
    const card = (n, ok, title, body) => `<section class="vcard ${ok ? "ok" : ""}"><div class="vhead"><span class="vnum">${ok ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>` : n}</span><h3>${esc(title)}</h3><span class="vst">${esc(ok ? V.done : V.todo)}</span></div><div class="vbody">${body}</div></section>`;
    b = `<div class="vlist">
    ${card(1, !!(d.pics || []).length, V.c1, (d.pics || []).length ? `<p class="small">${esc(V.taken)} ${esc(when(d.photoAt || d.photo))}</p>` : `${wbox("err", V.needH, V.need)}<button class="btn o s" data-goto="3">${esc(V.goPhoto)}</button>`)}
    ${card(2, !!d.locBy, V.c2, d.locBy === "gps" ? wbox("ok", V.c2okH, V.c2ok(d.dist, d.acc)) : d.locBy === "landmark" ? wbox("ok", V.lmOkH, V.lmOk) :
      `${d.geo === "far" ? wbox("warn", V.farH, V.far(d.dist)) : d.geo === "fail" ? wbox("err", V.failH, V.fail) : ""}
      <button class="btn ${d.geo === "busy" ? "o" : ""}" data-act="geo" ${d.geo === "busy" ? "disabled" : ""}>${esc(d.geo === "busy" ? V.busy : V.c2btn)}</button><p class="small">${esc(V.c2note)}</p>
      ${d.geo === "fail" ? `<div class="lm"><span class="lab">${esc(V.lmH)}</span><p class="small" style="margin:0 0 8px">${esc(V.lmP)}</p><label class="btn o s"><input type="file" id="f-lm" accept="image/*" capture="environment" hidden>${esc(V.lmB)}</label></div>` : ""}`)}
    ${card(3, ck.every(Boolean), V.c3, `<div class="vchecks">${V.items.map((x, i) => `<label class="check"><input type="checkbox" id="f-c${i}" ${ck[i] ? "checked" : ""}><span>${esc(x)}</span></label>`).join("")}</div>`)}
    ${card(4, !!d.agreeAt, V.c4, d.agreeAt ? wbox("ok", V.c4okH, V.c4ok(when(d.agreeAt))) : ck.every(Boolean) ? `<p class="small" style="margin:0 0 12px">${esc(V.c4p)}</p><div class="agreetxt">${V.items2.map(x => `<p>${esc(x)}</p>`).join("")}</div><button class="btn v hold agree" data-agree="1" type="button"><span>${esc(V.c4btn)}</span></button>` : wbox("info", V.c4waitH, V.c4wait))}
    </div>`;
  }
  if (st === 5) {
    const m = missing(d); const key = laneKeyOf(d);
    b = (m.length ? `<div class="miss"><b>${esc(t("still")(m.length))}</b>${m.map(x => `<button data-goto="${x[0]}">${esc(x[1])}</button>`).join("")}</div>` : "") +
      `<dl>${[[t("area"), areaName(d.area, S.lang)], [t("lane"), key ? (d.newLane || laneLabel(key)) : ""], [t("code"), String(d.code).toUpperCase()], [t("days"), d.freq === -1 ? t("notSure") : d.freq], [t("lastCame"), fmt(d.last)], [t("goes"), d.goes != null ? t("goesO")[d.goes] : ""], [t("w")[2], d.none ? t("none") : d.probs.map(k => nm(prob(k))).join(", ")], [t("w")[3], d.since ? fmt(d.since) + " · " + t("knownDays")(daysSince(d.since)) : ""], [t("noteL").replace(/\s*\(.*\)$/, ""), d.note]].map(r => `<div class="sum"><dt>${esc(r[0])}</dt><dd>${esc(r[1] === "" || r[1] == null ? "–" : r[1])}</dd></div>`).join("")}</dl>
      <label class="field" style="margin-top:12px"><span class="lab">${esc(t("refOwn"))}</span><input id="f-ref" value="${esc(d.ref)}" placeholder="${esc(t("refP"))}" autocomplete="off"></label>`;
  }
  return `<main><div class="wrap">${st === 0 ? banner() : ""}<div class="prog" aria-hidden="true">${W.map((_, i) => `<i class="${i <= st ? "on" : ""}"></i>`).join("")}</div><div class="small">${st + 1} / ${W.length}</div>
  <div class="th"><h2 id="wTitle" tabindex="-1">${esc(W[st])}</h2>${why("w" + st)}</div>${H[st] ? `<p class="hint">${esc(H[st])}</p>` : ""}${b}
  <div class="wfoot">${st > 0 ? `<button class="btn o" data-act="back">${esc(t("back"))}</button>` : ""}${st < W.length - 1 ? `<button class="btn" data-act="next">${esc(t("next"))}</button>` : `<button class="btn v" data-act="save" ${missing(d).length ? "disabled" : ""}>${esc(d.edit ? t("update") : t("save"))}</button>`}</div>
  </div></main>`;
}
function vDone() {
  setTimeout(() => { S.doneSeen = S.done; }, 0);
  const h = Object.assign({}, S.v.households.get(S.done) || {}, { id: S.done }); if (!h.lane) { S.done = null; return vRecord(); }
  const msg = houseMsg(h, S.lang);
  return `<main><div class="wrap"><div class="row" style="gap:16px;margin:6px 0 10px;flex-wrap:nowrap"><div class="stamp ${S.doneSeen === S.done ? "" : "in"}"><div><b>RECORDED</b><small>PERUNGUDI</small></div></div><h2>${esc(t("doneH"))}</h2></div>
  <p class="hint">${esc(t("doneP"))}</p>${why("done")}${fold(t("msgL"), `<div class="letter">${esc(msg)}</div>`)}
  <div style="display:grid;gap:10px;margin-bottom:16px"><a class="btn v w" href="https://wa.me/919445551913?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${esc(t("waHouse"))}</a>
  <div class="grid2"><button class="btn o" data-copytext="house">${esc(t("copyMsg"))}</button><a class="btn o" href="tel:1913">${esc(t("callB"))}</a></div></div>
  <label class="field"><span class="lab">${esc(t("refOwn"))}</span><div class="row" style="flex-wrap:nowrap"><input id="doneRef" value="${esc(h.ref || "")}" placeholder="${esc(t("refP"))}" autocomplete="off"><button class="btn s" data-act="houseref">${esc(t("saveRef"))}</button></div></label>
  <div class="grid2"><button class="btn" data-act="nexthouse">${esc(t("nextHouse"))}</button><button class="btn o" data-lane="${esc(h.lane)}">${esc(t("openLane"))}</button></div></div></main>`;
}

/* ---------- map ---------- */
function mapBox(id, small, stat) {
  return `<div class="mapframe ${small ? "sm" : ""}"><div class="mapbox ${small ? "sm" : ""} ${stat ? "static" : ""}" id="${id}"><svg role="img" aria-label="${esc(t("mapH"))}"><g class="vw"></g><g class="labels"></g></svg>
  <div class="ovl"></div>
  ${stat ? "" : `<div class="zm"><button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" class="t" data-z="fit">${esc(t("fit"))}</button>${id === "bigmap" ? `<button type="button" class="fs" data-z="full" aria-label="${esc(t("fullB"))}" title="${esc(t("fullB"))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path class="o" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path class="c" d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg></button>` : ""}</div>`}
  <div class="scale"><i></i><span></span></div></div>
  ${true ? "" : `<div class="badge" aria-hidden="true"><svg viewBox="0 0 200 200"><defs><path id="bc-${id}" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0"/></defs><text><textPath href="#bc-${id}" textLength="486" lengthAdjust="spacing">${esc(t("badgeT"))}</textPath></text></svg><span><img class="bmark" src="logo/mark.svg" alt=""></span></div>`}</div>`;
}
const GROUPS = { all: () => true, main: l => l.hw.startsWith("tertiary"), res: l => l.hw === "residential" || l.hw === "living_street", svc: l => l.hw === "service", path: l => ["footway", "path", "pedestrian"].includes(l.hw), rec: l => S.stats.has(l.key) };
const EARTH = ["#1C1C1A", "#DD4C22", "#3A4636", "#6B6A64", "#B43A15", "#5E6E52"];
function laneColour(l, sel) {
  if (sel) return ["#DD4C22", 8];
  const inG = GROUPS[S.mgroup || "all"](l);
  const st = S.stats.get(l.key); const base = (WIDTH[l.hw] || 2.2) + .4;
  if (!inG) return ["rgba(28,28,26,.1)", base];
  if (S.layer === "lanes" || !st || !st.n) { if (S.layer !== "lanes" && (!st || !st.n)) return ["#C9C7BC", base]; return [EARTH[parseInt(l.id.slice(1), 10) % EARTH.length], base + (l.hw.startsWith("tertiary") ? 1.5 : 0)]; }
  if (S.layer === "coll") { if (st.avg == null) return ["#C9C7BC", base + 1]; return [st.avg <= 1 ? "#DD4C22" : st.avg <= 3 ? "#1C1C1A" : "#2F7D5B", base + 2.5]; }
  if (S.layer === "cover") return ["#5E6E52", base + 1.5 + Math.min(st.n, 12) * .5];
  const share = st.withProb / st.n; return [`rgba(221,76,34,${(.4 + .6 * share).toFixed(2)})`, base + 2.5];
}
function initMap(id, sel, onTap, opts = {}) {
  const box = document.getElementById(id); if (!box) return;
  const svg = box.querySelector("svg"), vw = box.querySelector(".vw"), lab = box.querySelector(".labels"), ovl = box.querySelector(".ovl"), NS = "http://www.w3.org/2000/svg";
  const mk = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
  WATER.forEach(w => { mk("path", { d: dpath(w.pts) + "Z", fill: "#E4E7DA", stroke: "#9FB08E", "stroke-width": 1.5, class: "lp" }, vw); });
  RAILS.forEach(r => { mk("path", { d: dpath(r), class: "lp", stroke: "#3A4636", "stroke-width": 3, "stroke-dasharray": "10 6" }, vw); });
  const order = OSML.slice().sort((a, b) => (GROUPS[S.mgroup || "all"](a) - GROUPS[S.mgroup || "all"](b)) || (S.stats.has(a.key) - S.stats.has(b.key)) || ((a.key === sel) - (b.key === sel)));
  order.forEach(l => { const [c, w] = laneColour(l, l.key === sel); mk("path", { d: dpath(l.pts), class: "lp", stroke: "#FBFAF7", "stroke-width": w + 2.2 }, vw); mk("path", { d: dpath(l.pts), class: "lp", stroke: c, "stroke-width": w }, vw); });
  OSML.forEach(l => { const h = mk("path", { d: dpath(l.pts), class: "hit", "data-k": l.key }, vw); const tt = document.createElementNS(NS, "title"); tt.textContent = laneLabel(l.key) + " · " + l.id; h.appendChild(tt); });
  const labels = OSML.map(l => { const txt = (laneDoc(l.key).name || l.name || "").trim(); if (!txt || l.key === sel) return null; const e = mk("text", { class: "lbl", display: "none" }, lab); e.textContent = txt || l.id; return { l, e, w: (txt || l.id).length * 6.2 + 6 }; }).filter(Boolean);
  // landmark pills and the selected-lane pin, as HTML overlays
  ovl.innerHTML = POIS.map((p, n) => `<span class="pill2" data-poi="${n}">${esc(p.name)}</span>`).join("") + (sel && OSMBY.get(sel) ? `<div class="here"><i class="rip1"></i><i class="rip2"></i><svg viewBox="0 0 24 28" class="mpin"><path d="M12 27s-9-8-9-15a9 9 0 1118 0c0 7-9 15-9 15z" fill="#DD4C22"/><circle cx="12" cy="12" r="4" fill="#FFFFFF"/></svg><span class="stick"><b>${esc(t("yourLane"))}</b>${esc(laneLabel(sel))}</span></div>` : "");
  const pills = [...ovl.querySelectorAll(".pill2")], here = ovl.querySelector(".here");
  let v = S.mv[id];
  const size = () => { const r = box.getBoundingClientRect(); return [r.width, r.height]; };
  const fit = bb => { const [W, H] = size(); const w = bb[2] - bb[0], h = bb[3] - bb[1]; const s = Math.min(14, Math.max(.2, Math.min((W - 40) / Math.max(w, 20), (H - 40) / Math.max(h, 20)))); v = S.mv[id] = { s, tx: W / 2 - (bb[0] + bb[2]) / 2 * s, ty: H / 2 - (bb[1] + bb[3]) / 2 * s }; };
  if (!v) { const o = sel && OSMBY.get(sel); fit(o ? [o.bb[0] - 60, o.bb[1] - 60, o.bb[2] + 60, o.bb[3] + 60] : opts.bb || ALLBB); }
  let raf = 0;
  const draw = () => {
    const [W, H] = size();
    vw.setAttribute("transform", `translate(${v.tx} ${v.ty}) scale(${v.s})`);
    const placed = [];
    labels.sort((a, b) => (b.l.key === sel) - (a.l.key === sel) || b.l.len - a.l.len).forEach(({ l, e, w }) => {
      const sx = l.mid[0] * v.s + v.tx, sy = l.mid[1] * v.s + v.ty;
      const ok = l.key === sel || (l.len * v.s >= w * .9 && GROUPS[S.mgroup || "all"](l));
      if (!ok || sx < -40 || sy < -20 || sx > W + 40 || sy > H + 20) { e.setAttribute("display", "none"); return; }
      const r = l.deg * Math.PI / 180, hw = Math.abs(Math.cos(r)) * w / 2 + Math.abs(Math.sin(r)) * 7, hh = Math.abs(Math.sin(r)) * w / 2 + Math.abs(Math.cos(r)) * 7;
      if (l.key !== sel && placed.some(q => Math.abs(q[0] - sx) < q[2] + hw && Math.abs(q[1] - sy) < q[3] + hh)) { e.setAttribute("display", "none"); return; }
      placed.push([sx, sy, hw, hh]); e.setAttribute("display", "inline"); e.setAttribute("transform", `translate(${sx.toFixed(1)} ${sy.toFixed(1)}) rotate(${l.deg.toFixed(1)})`);
    });
    if (here) { const o = OSMBY.get(sel); here._xy = [o.mid[0] * v.s + v.tx, o.mid[1] * v.s + v.ty]; here.classList.toggle("r", here._xy[0] < 200); here.classList.toggle("lo", here._xy[1] < 150); }
    const pp = [];
    pills.forEach((el, n) => { const p = POIS[n].p; const sx = p[0] * v.s + v.tx, sy = p[1] * v.s + v.ty; const vis = !pills.slice(0, n).some((q, m) => POIS[m].name === POIS[n].name && q.style.display !== "none") && sx > 10 && sy > 24 && sx < W - (el._w || (el._w = el.offsetWidth || 200)) - 52 && sy < H - 10 && (v.s > .55 || POIS[n].type === "key" || POIS[n].type === "station"); const hs = here ? here._xy : null; const clash = pp.some(q => Math.abs(q[0] - sx) < 110 && Math.abs(q[1] - sy) < 26) || (hs && (here.classList.contains("r") ? sx > hs[0] - 40 && sx < hs[0] + 220 : sx > hs[0] - 180 && sx < hs[0] + 60) && (here.classList.contains("lo") ? sy > hs[1] - 30 && sy < hs[1] + 130 : sy > hs[1] - 130 && sy < hs[1] + 30)); el.style.display = vis && !clash ? "" : "none"; if (vis && !clash) pp.push([sx, sy]); el.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`; });
    if (here) { const o = OSMBY.get(sel); here.style.transform = `translate(${(o.mid[0] * v.s + v.tx).toFixed(1)}px,${(o.mid[1] * v.s + v.ty).toFixed(1)}px)`; }
    const steps = [10, 20, 50, 100, 200, 500, 1000]; let m = 10; for (const s of steps) if (s * v.s <= 110) m = s;
    box.querySelector(".scale i").style.width = (m * v.s) + "px"; box.querySelector(".scale span").textContent = m + " m";
  };
  const want = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
  const zoomAt = (cx, cy, f) => { const r = box.getBoundingClientRect(), x = cx - r.left, y = cy - r.top, ns = Math.min(14, Math.max(.2, v.s * f)); f = ns / v.s; v.tx = x - (x - v.tx) * f; v.ty = y - (y - v.ty) * f; v.s = ns; want(); };
  if (opts.static) {
    svg.addEventListener("click", e => { const k = e.target.getAttribute && e.target.getAttribute("data-k"); if (k) onTap(k); });
  } else {
    const ptrs = new Map(); let moved = 0, downT = null, pinch = 0;
    svg.addEventListener("pointerdown", e => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); downT = e.target; moved = 0; try { svg.setPointerCapture(e.pointerId); } catch (x) { } if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    svg.addEventListener("pointermove", e => {
      if (!ptrs.has(e.pointerId)) return; const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const dd = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, dd / pinch); pinch = dd; moved = 99; return; }
      const dx = e.clientX - prev[0], dy = e.clientY - prev[1]; moved += Math.abs(dx) + Math.abs(dy); v.tx += dx; v.ty += dy; want();
    });
    const up = e => { if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); pinch = 0;
      if (e.type === "pointerup" && moved < 6 && !ptrs.size) { const k = downT && downT.getAttribute && downT.getAttribute("data-k"); onTap(k || null); } };
    svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
    svg.addEventListener("wheel", e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0015)); }, { passive: false });
    box.querySelector(".zm").addEventListener("click", e => { const b = e.target.closest("[data-z]"); if (!b) return; const r = box.getBoundingClientRect(); const z = b.dataset.z; if (z === "full") { mapFull(box); return; } if (z === "fit") { fit(ALLBB); draw(); } else zoomAt(r.left + r.width / 2, r.top + r.height / 2, z === "in" ? 1.5 : 1 / 1.5); });
  }
  if (id === "bigmap") {
    if (window.__pvKeys) removeEventListener("keydown", window.__pvKeys);
    window.__pvKeys = e => {
      if (S.view !== "lanes" || !box.isConnected || e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest("input,textarea,select,[contenteditable]"))) return;
      const r = box.getBoundingClientRect(); if (r.bottom < innerHeight * .35 || r.top > innerHeight * .65) return;
      const k = e.key.toLowerCase(), step = e.shiftKey ? 120 : 48; let dx = 0, dy = 0;
      if (k === "w" || k === "arrowup") dy = step; else if (k === "s" || k === "arrowdown") dy = -step; else if (k === "a" || k === "arrowleft") dx = step; else if (k === "d" || k === "arrowright") dx = -step;
      else if (k === "+" || k === "=" || k === "e") { zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1.25); e.preventDefault(); return; }
      else if (k === "-" || k === "_" || k === "q") { zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1 / 1.25); e.preventDefault(); return; }
      else return;
      e.preventDefault(); v.tx += dx; v.ty += dy; want();
    };
    addEventListener("keydown", window.__pvKeys);
  }
  const ro = new ResizeObserver(want); ro.observe(box);
  draw();
}
function mapFull(box, force) {
  const fr = box.closest(".mapframe"); if (!fr) return;
  const on = force === undefined ? !fr.classList.contains("full") : force;
  fr.classList.toggle("full", on); document.documentElement.classList.toggle("map-lock", on);
  const b = fr.querySelector('[data-z="full"]'); if (b) { const l = on ? t("fullX") : t("fullB"); b.setAttribute("aria-label", l); b.title = l; }
  if (on && !fr.querySelector(".fullbar")) fr.insertAdjacentHTML("afterbegin", `<div class="fullbar"><b>${esc(t("mapH"))}</b><span>${esc(t("fullHint"))}</span><button type="button" class="btn o s" data-z2="close">${esc(t("fullX"))}</button></div>`);
  if (!on) { const fb = fr.querySelector(".fullbar"); if (fb) fb.remove(); }
}
document.addEventListener("click", e => { if (e.target.closest('[data-z2="close"]')) { const b = document.getElementById("bigmap"); if (b) mapFull(b, false); } });
document.addEventListener("keydown", e => { if (e.key === "Escape" && document.documentElement.classList.contains("map-lock")) { const b = document.getElementById("bigmap"); if (b) mapFull(b, false); } });
function groupChips() {
  const cnt = k => OSML.filter(GROUPS[k]).length;
  return `<div class="row segs" role="group" aria-label="${esc(t("segH"))}">${Object.entries(t("segs")).map(([k, l]) => `<button class="chip" data-mgroup="${k}" aria-pressed="${(S.mgroup || "all") === k}">${esc(l)} <small>${cnt(k)}</small></button>`).join("")}</div>`;
}
function zoomTo(id, key) { const o = OSMBY.get(key); const box = document.getElementById(id); if (!o || !box) return; const r = box.getBoundingClientRect(); const bb = [o.bb[0] - 220, o.bb[1] - 160, o.bb[2] + 220, o.bb[3] + 160]; const s = Math.min(5, Math.max(.2, Math.min((r.width - 40) / (bb[2] - bb[0]), (r.height - 40) / (bb[3] - bb[1])))); S.mv[id] = { s, tx: r.width / 2 - (bb[0] + bb[2]) / 2 * s, ty: r.height / 2 - (bb[1] + bb[3]) / 2 * s }; }
function extLinks(key) {
  const o = OSMBY.get(key);
  if (!o) { const q = encodeURIComponent(laneLabel(key) + ", Kallukuttai, Perungudi, Chennai"); return `<div class="links"><a href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">Google Maps</a></div>`; }
  const L = [[t("earth"), `https://earth.google.com/web/@${o.lat},${o.lon},12a,250d,35y,0h,45t,0r`], [t("sat"), `https://www.google.com/maps/@?api=1&map_action=map&center=${o.lat},${o.lon}&zoom=19&basemap=satellite`], [t("sv"), `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${o.lat},${o.lon}`], [t("mly"), `https://www.mapillary.com/app/?lat=${o.lat}&lng=${o.lon}&z=18`], [t("osm"), `https://www.openstreetmap.org/way/${o.osm}`]];
  if (!o.name) L.push([t("fixOsm"), `https://www.openstreetmap.org/edit?way=${o.osm}`]);
  return `<div class="links">${L.map(([a, h]) => `<a href="${h}" target="_blank" rel="noopener">${esc(a)}</a>`).join("")}</div>`;
}
function vMap() {
  const sel = S.mapSel; const o = sel && OSMBY.get(sel); const st = sel && S.stats.get(sel);
  const lg = t("leg");
  const legend = S.layer === "lanes" ? `<span><i style="background:linear-gradient(90deg,${EARTH.join(",")})"></i>${esc(lg.lanes)}</span>` : S.layer === "coll" ? `<span><i style="background:#DD4C22"></i>${esc(lg.c0)}</span><span><i style="background:#2B2B2B"></i>${esc(lg.c1)}</span><span><i style="background:#2F7D5B"></i>${esc(lg.c2)}</span>` : S.layer === "cover" ? `<span><i style="background:#5E6E52;height:8px"></i>${esc(lg.cover)}</span>` : `<span><i style="background:#B98F7E"></i>${esc(lg.none)}</span><span><i style="background:rgba(221,76,34,.45)"></i><i style="background:#DD4C22"></i>${esc(lg.prob)}</span>`;
  const mq = S.mq.trim().toLowerCase();
  const inG = OSML.filter(GROUPS[S.mgroup || "all"]);
  const hits = (mq ? OSML.filter(l => laneLabel(l.key).toLowerCase().includes(mq) || l.id.toLowerCase().includes(mq)) : (S.mgroup && S.mgroup !== "all" ? inG : [])).slice(0, mq ? 8 : 60);
  return `<main class="mapv"><div class="wrap"><div class="th"><h2>${esc(t("mapH"))}</h2>${why("map")}</div><p class="hint">${esc(t("mapP"))}</p>
  ${groupChips()}
  <div class="row" style="margin:0 0 12px">${Object.entries(t("layers")).map(([k, l]) => `<button class="chip lay" data-layer="${k}" aria-pressed="${S.layer === k}">${esc(l)}</button>`).join("")}</div></div>
  <div class="mapfield"><div class="wrap">${mapBox("bigmap", false)}<p class="keyhint"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> ${esc(t("keysOr"))} <kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd> ${esc(t("keysMove"))} · <kbd>+</kbd><kbd>−</kbd> ${esc(t("keysZoom"))}</p><p class="attr">${esc(t("mapNote"))}</p></div></div>
  <div class="wrap"><div class="legend">${legend}</div>
  <input id="mapQ" type="search" placeholder="${esc(t("search"))}" value="${esc(S.mq)}" autocomplete="off"><div class="picklist" id="mapHits" ${hits.length ? "" : "hidden"}>${hits.map(l => `<button type="button" data-msel="${l.key}" aria-pressed="${l.key === sel}"><span>${esc(laneLabel(l.key))}</span><small>${l.id} · ${esc(l.cls)}${S.stats.has(l.key) ? " · " + S.stats.get(l.key).n : ""}</small></button>`).join("")}</div>
  ${o ? `<div class="mcard"><h3 style="margin:0">${esc(laneLabel(sel))} <small class="small">${laneLabel(sel).endsWith(o.id) ? "" : o.id + " · "}${esc(o.cls)} · ${Math.round(o.len)} m</small></h3>
    ${st ? `<p class="meta" style="margin:6px 0">${esc(t("houses")(st.n))} · ${esc(t("collAvg"))}: ${st.avg != null ? st.avg.toFixed(1) + " " + esc(t("perWeek")) : esc(t("noData"))}</p><div class="tags">${issuesOf(sel).slice(0, 6).map(i => `<span class="tag">${ico(i.p.k, 14)}${esc(nm(i.p))} · ${i.k}</span>`).join("")}</div>` : `<p class="meta">${esc(t("noData"))}</p>`}
    ${extLinks(sel)}<div class="grid2">${st ? `<button class="btn" data-lane="${sel}">${esc(t("openLane"))}</button>` : ""}<button class="btn v" data-act="recordhere">${esc(t("recordHere"))}</button></div></div>` : ""}
  </div></main>`;
}

/* ---------- who to ask ---------- */
function contactsHTML(a) { return a.c.map(([ty, v, label]) => ty === "tel" ? `<a href="${telHref(v)}">${esc(v)}</a>` : ty === "wa" ? `<a href="https://wa.me/91${v}" target="_blank" rel="noopener">WhatsApp ${esc(v)}</a>` : ty === "web" ? `<a href="${v}" target="_blank" rel="noopener">${esc(label || v)}</a>` : `<button type="button" data-copy="${esc(v)}">${esc(v)}</button>`).join(""); }
function askFocus() { const r = document.querySelector(".abook"); if (!r) return; const top = r.getBoundingClientRect().top + scrollY - 76; if (Math.abs(scrollY - top) > 40) scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
function vAsk() {
  const A = t("ask2"), p = prob(S.askProb), st = p ? (S.askStep == null ? 1 : S.askStep) : 0, lad = p ? LADDERS[p.lad] : null, used = ["gcc", "z14", "cnc", "se", "cm", "pcb", "cmw"];
  const steps = `<ol class="astep" role="list">${A.steps.map((l, i) => `<li><button type="button" data-astep="${i}" aria-current="${st === i ? "step" : "false"}" ${i > 0 && !p ? "disabled" : ""}><i>${i + 1}</i>${esc(l)}</button></li>`).join("")}</ol>`;
  let main = "";
  if (st === 0) main = `<div class="apanel-h"><h3>${esc(A.q0)}</h3><p>${esc(A.p0)}</p></div><div class="aprobs">${PROBS.map(x => `<button type="button" data-askp="${x.k}" aria-pressed="${S.askProb === x.k}"><span class="api">${ico(x.k, 22)}</span><span class="apt"><b>${esc(nm(x))}</b><small>${esc(A.first)} ${esc(nm(AUTH[LADDERS[x.lad][0][1]]))}</small></span></button>`).join("")}</div>`;
  if (st === 1) main = `<div class="apanel-h"><h3>${esc(A.q1)}</h3><p>${esc(t("ladderP"))}</p></div><ol class="aroute">${lad.map(([d, k], n) => `<li class="${n === 0 ? "now" : ""}"><div class="ard"><span class="arn">${String(n + 1).padStart(2, "0")}</span><span class="arday">${esc(t("dayN")(d))}</span></div><div class="arb"><b>${esc(nm(AUTH[k]))}</b><p>${esc(AUTH[k].d)}</p><div class="contact">${contactsHTML(AUTH[k])}</div></div></li>`).join("")}</ol>`;
  if (st === 2) main = `<div class="apanel-h"><h3>${esc(A.q2)}</h3><p>${esc(A.p2)}</p></div><div class="abring"><span class="tagl">${esc(t("bring"))}</span><p>${esc(p.bring || "")}</p></div><ul class="achk">${A.always.map(x => `<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>${esc(x)}</li>`).join("")}</ul><div class="grid2"><a class="btn v" href="#record">${esc(t("startB"))}</a><a class="btn o" href="#lanes">${esc(A.openLane)}</a></div>`;
  const sw = st === 0 ? "" : `<div class="aswitch"><label for="askSel">${esc(A.problemL)}</label><div class="aselw"><span class="api sm">${ico(p.k, 18)}</span><select id="askSel">${PROBS.map(x => `<option value="${x.k}" ${x.k === p.k ? "selected" : ""}>${esc(nm(x))}</option>`).join("")}</select></div></div>`;
  const nav = st === 0 ? "" : `<div class="anav"><button type="button" class="btn o s" data-astep="${st - 1}">← ${esc(t("back"))}</button>${st < 2 ? `<button type="button" class="btn s" data-astep="${st + 1}">${esc(A.next)} →</button>` : ""}</div>`;
  const side = p ? `<p class="sidek">${esc(A.sumH)}</p><div class="sidep"><span class="api inv">${ico(p.k, 20)}</span><b>${esc(nm(p))}</b></div>
    <dl class="sidedl"><div><dt>${esc(A.firstL)}</dt><dd>${esc(nm(AUTH[lad[0][1]]))}</dd></div><div><dt>${esc(A.thenL)}</dt><dd>${esc(nm(AUTH[(lad[1] || lad[0])[1]]))} · ${esc(t("dayN")((lad[1] || lad[0])[0]))}</dd></div><div><dt>${esc(A.lastL)}</dt><dd>${esc(nm(AUTH[lad[lad.length - 1][1]]))}</dd></div></dl>
    <div class="sidec contact">${contactsHTML(AUTH[lad[0][1]])}</div><label class="sidesw"><span>${esc(A.change)}</span><select id="askSel2">${PROBS.map(x => `<option value="${x.k}" ${x.k === p.k ? "selected" : ""}>${esc(nm(x))}</option>`).join("")}</select></label>` : `<p class="sidek">${esc(A.sumH)}</p><p class="sidee">${esc(A.sumEmpty)}</p><svg class="sidepin" viewBox="0 0 24 28" aria-hidden="true"><path d="M12 27s-9-8-9-15a9 9 0 1118 0c0 7-9 15-9 15z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="3.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
  const more = [[t("contactsH"), used.filter(k => !LADDERS.gcc.some(x => x[1] === k)).map(k => `<div class="mcont"><b>${esc(nm(AUTH[k]))}</b><div class="contact">${contactsHTML(AUTH[k])}</div></div>`).join("")],
    [t("planH"), planHTML()], [t("lawH"), `<ul class="list">${t("law").map(x => `<li>${esc(x)}</li>`).join("")}</ul>`], [t("safeH"), `<ul class="list n">${t("safe").map(x => `<li>${esc(x)}</li>`).join("")}</ul>`],
    [t("forH"), `<ul class="list">${t("forL").map(x => `<li>${esc(x)}</li>`).join("")}</ul>`], [t("notH"), `<ul class="list n">${t("notL").map(x => `<li>${esc(x)}</li>`).join("")}</ul>`],
    [t("partnersH"), `<p class="hint">${esc(t("partnersP"))}</p><div class="partners">${PARTNERS.map(x => `<div><span class="k"><span>${x.kind === "gov" ? "Government" : x.kind === "ngo" ? "NGO" : "Community"}</span><span>${esc(t("proposed"))}</span></span><b>${esc(nm(x))}</b><p>${esc(x.role)}</p></div>`).join("")}</div>`]];
  return proposal() + `<main class="askv">
  <section class="ahero"><div class="wrap wide"><span class="tape-l">${esc(A.sticker)}</span><h2>${esc(A.h)}</h2><p>${esc(A.p)}</p></div></section>
  <section class="aflow"><div class="wrap wide"><div class="abook"><div class="apanel">${steps}${sw}<div class="abody" id="askRoute">${main}</div>${nav}</div><aside class="aside" aria-live="polite">${side}</aside></div></div></section>
  <section class="amore"><div class="wrap wide"><div class="fhead"><div><span class="lbl2"><i>i</i>${esc(A.moreL)}</span><h2>${esc(A.moreH)}</h2></div><p>${esc(t("ladderP"))}</p></div>
    <div class="fl">${more.map(([h, b]) => `<details><summary><h3>${esc(h)}</h3><i aria-hidden="true"></i></summary><div class="flb">${b}</div></details>`).join("")}</div>
    <a class="fblink" href="#ideas"><span class="fbi">${FBI.idea}</span><span><b>${esc(t("fb").linkH)}</b><small>${esc(t("fb").linkP)}</small></span><em aria-hidden="true">→</em></a></div></section>
</main>`;
}

/* ---------- lane sheet ---------- */
function issueHTML(key, i) {
  const { L, cur, open, s } = ladderOf(i); const st = S.stats.get(key); const ex = S.openIssue === i.id;
  const a = AUTH[L[s === "answered" ? 0 : cur][1]]; const msg = laneMsg(key, i, S.lang);
  const head = `<button type="button" data-issue="${esc(i.id)}" aria-expanded="${ex}">${ico(i.p.k, 26, "i")}<span><b>${esc(nm(i.p))}</b><span class="small">${esc(t("rep")(i.k, st.n))} · ${esc(t("knownDays")(daysSince(i.since)))}</span></span><span class="st">${pin(s)}${esc(t("st")[s])}${s !== "recorded" && s !== "answered" ? " · " + esc(t("openDays")(open)) : ""}</span></button>`;
  if (!ex) return `<div class="issue">${head}</div>`;
  return `<div class="issue">${head}<div class="body">
  ${s !== "answered" ? `<div class="note"><span class="lab">${esc(s === "recorded" ? t("fileNow") : t("stepNow"))}</span><b>${esc(nm(a))}</b>${S.guide === "g" ? `<div class="small" style="margin:4px 0">${esc(a.d)}</div>` : ""}<div class="contact">${contactsHTML(a)}</div></div>
  ${fold(t("msgL"), `<div class="letter">${esc(msg)}</div>`)}
  <div style="display:grid;gap:10px;margin-bottom:14px">${L[cur][1] === "gcc" || s === "recorded" && i.p.lad === "gcc" ? `<a class="btn v w" href="https://wa.me/919445551913?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${esc(t("waLane"))}</a>` : ""}
  <div class="grid2"><button class="btn o" data-copytext="${esc(i.id)}">${esc(t("copyMsg"))}</button><button class="btn o" data-copyletter="${esc(i.id)}">${esc(t("copyLetter"))}</button></div><button class="btn o w" data-letter="${esc(i.id)}">${esc(t("letterB"))}</button></div>
  <label class="field"><span class="lab">${esc(t("refLane"))}</span><div class="row" style="flex-wrap:nowrap"><input id="iref-${esc(i.id)}" value="${esc(i.doc.ref || "")}" placeholder="${esc(t("refP"))}" autocomplete="off"><button class="btn s" data-iref="${esc(i.id)}">${esc(t("saveRef"))}</button></div></label>
  <div class="row" style="margin-bottom:12px"><input id="ians-${esc(i.id)}" placeholder="${esc(t("ansP"))}" style="flex:1 1 220px"><button class="btn g s" data-ians="${esc(i.id)}">${esc(t("ansB"))}</button><button class="btn o s" data-inoact="${esc(i.id)}">${esc(t("noactB"))}</button></div>` : `<p>${esc(i.doc.ansNote || "")}</p>`}
  <h4 style="margin:14px 0 6px">${esc(t("ladderH"))}</h4>
  <ol class="ladder">${L.map(([d, k], n) => `<li data-n="${n + 1}" class="${s === "answered" || (s !== "recorded" && n < cur) ? "done" : n === cur ? "now" : ""}"><b>${esc(nm(AUTH[k]))}</b><small>${esc(t("dayN")(d))}</small></li>`).join("")}</ol></div></div>`;
}
function sheetHTML(key) {
  const st = S.stats.get(key) || laneStats(key); const o = OSMBY.get(key); const d = laneDoc(key); const iss = issuesOf(key);
  const days = []; for (let n = 13; n >= 0; n--) days.push(iso(Date.now() - n * DAY));
  const dd = st.d || {};
  const hs = st.hs.slice().sort((a, b) => String(a.code).localeCompare(String(b.code), undefined, { numeric: true }));
  return `<div class="sbar"><h2 id="shTitle">${esc(laneLabel(key))}</h2><button class="btn o s" data-act="close">${esc(t("close"))}</button></div>
  <p class="meta" style="margin-top:0">${o ? `${o.id} · ${esc(o.cls)} · ${Math.round(o.len)} m` : ""}${laneArea(key) ? " · " + esc(areaName(laneArea(key), S.lang)) : ""}</p>
  <p><b>${esc(t("houses")(st.n))}</b>${d.homes ? ` ${esc(t("of"))} ~${esc(d.homes)}` : ""} · ${esc(t("collAvg"))}: ${st.avg != null ? `<b>${st.avg.toFixed(1)}</b> ${esc(t("perWeek"))}` : esc(t("noData"))}</p>
  <span class="lab">${esc(t("laneLook"))}</span>${extLinks(key)}
  <div class="th"><h3>${esc(t("diaryH"))}</h3>${why("diary")}</div><p class="small" style="margin-top:0">${esc(t("diaryP"))}</p>
  <div class="diary">${days.map(x => `<button type="button" data-dc="${x}" class="${dd[x] === 1 ? "c" : dd[x] === 0 ? "m" : ""}" aria-label="${esc(fmt(x))}: ${dd[x] === 1 ? esc(t("came")) : dd[x] === 0 ? esc(t("missed")) : "–"}">${+x.slice(8)}</button>`).join("")}</div><p class="small" style="margin:0 0 6px">${esc(t("dcHint"))}</p>
  <p class="small">${st.logged ? esc(t("diaryRate")(st.came, st.logged)) : ""}</p>
  <div class="row" style="margin-bottom:8px"><span class="lab" style="margin:0">${esc(t("today"))}</span><button class="btn g s" data-diary="${today()}" data-v="1">${esc(t("came"))}</button><button class="btn v s" data-diary="${today()}" data-v="0">${esc(t("missed"))}</button></div>
  <div class="row" style="flex-wrap:nowrap"><input type="date" id="dday" max="${today()}" value="" aria-label="${esc(t("pickDay"))}" style="max-width:180px"><button class="btn o s" data-diaryday="1">${esc(t("came"))}</button><button class="btn o s" data-diaryday="0">${esc(t("missed"))}</button></div>
  <div class="th"><h3>${esc(t("complaintsH"))}</h3>${why("complaints")}</div><p class="small" style="margin-top:0">${esc(t("complaintsP"))}</p>
  ${iss.length ? iss.map(i => issueHTML(key, i)).join("") : `<p class="meta">${esc(t("noData"))}</p>`}
  <h3>${esc(t("housesOn"))}</h3>
  ${hs.map(h => `<div class="hh"><div><b>${esc(String(h.code).toUpperCase())}</b> <span class="small">${h.freq >= 0 ? esc(h.freq + " " + t("perWeek")) : esc(t("notSure"))}${h.since ? " · " + esc(fmt(h.since)) : ""}${h.ref ? " · " + esc(h.ref) : ""}${S.local.households.has(h.id) ? " · " + esc(t("savedLocal")) : ""}</span><div class="tags">${(h.probs || []).map(p => `<span class="tag" title="${esc(nm(prob(p)))}">${ico(p, 14)}</span>`).join("")}</div></div>
  <div class="row">${S.confirm === h.id ? `<span class="small" style="max-width:16em">${esc(t("sure"))}</span><button class="btn v s" data-rmyes="${esc(h.id)}">${esc(t("yes"))}</button><button class="btn o s" data-act="rmno">${esc(t("no"))}</button>` : `<button class="btn o s" data-edit="${esc(h.id)}">${esc(t("edit"))}</button><button class="btn o s hold" data-hold="${esc(h.id)}" title="${esc(t("holdHint"))}"><i></i><span>${esc(t("holdRm"))}</span></button>`}</div></div>`).join("")}
  <h3>${esc(t("laneName"))}</h3>
  <label class="field"><input id="ln-name" value="${esc(d.name || "")}" placeholder="${esc(o && o.name ? o.name : t("laneNewP"))}" autocomplete="off"></label>
  <span class="lab">${esc(t("laneArea"))}</span><div class="row" style="margin-bottom:12px">${AREAS.map(a => `<button class="chip" data-larea="${a.k}" aria-pressed="${(d.area || laneArea(key)) === a.k}">${esc(nm(a))}</button>`).join("")}</div>
  <label class="field" style="max-width:240px"><span class="lab">${esc(t("homesEst"))}</span><input id="ln-homes" type="number" inputmode="numeric" min="1" max="2000" value="${esc(d.homes || "")}"></label>
  <div class="grid2" style="margin-bottom:10px"><button class="btn o" data-act="savelane">${esc(t("saveLane"))}</button><button class="btn v" data-act="recordlane">${esc(t("recordHere"))}</button></div>`;
}

/* ---------- PDF letter ---------- */
let pdfLib = null;
function loadPdf() { return pdfLib || (pdfLib = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"; s.onload = () => res(window.jspdf.jsPDF); s.onerror = () => { pdfLib = null; rej(); }; document.head.appendChild(s); })); }
async function downloadLetter(key, i) {
  const text = letterText(key, i); let dl = null; try { dl = await window.claude.use("downloads"); } catch (e) { }
  if (!dl) { copy(text); toast(t("dlFail")); return; }
  try {
    const J = await loadPdf(); const doc = new J({ unit: "mm", format: "a4" });
    doc.setFillColor(241, 241, 233); doc.rect(0, 0, 210, 22, "F"); doc.setFillColor(228, 87, 46); doc.rect(0, 0, 4, 297, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(14); doc.setTextColor(20, 20, 20); doc.text("Lane complaint · Perungudi, Zone 14", 14, 14);
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.text("Recorded house to house with Padhiveedu", 196, 14, { align: "right" });
    doc.setFontSize(10.5); let y = 32; doc.splitTextToSize(text, 180).forEach(l => { if (y > 282) { doc.addPage(); y = 20; } doc.text(l, 14, y); y += 5.2; });
    const st = S.stats.get(key); let pics = 0;
    for (const h of st.hs) { if (pics >= 4) break; if (!(h.probs || []).includes(i.p.k)) continue; const ph = await getPhoto((h.pics || [h.id])[0]); if (!ph) continue; if (y > 215) { doc.addPage(); y = 20; } doc.addImage(ph, "JPEG", 14 + (pics % 2) * 92, y + 4, 86, 64); doc.setFontSize(8); doc.text(String(h.code).toUpperCase(), 14 + (pics % 2) * 92, y + 72); if (pics % 2) y += 76; pics++; }
    await dl.save({ filename: "lane-complaint-" + slug(laneLabel(key)) + "-" + i.p.k + ".pdf", data: doc.output("blob") });
  } catch (e) { copy(text); toast(t("dlFail")); }
}

/* ================= render ================= */
function snapInputs(root) { const m = {}; root.querySelectorAll("input[id],textarea[id]").forEach(e => { if (e.type !== "file" && e.type !== "checkbox") m[e.id] = e.value; }); const a = document.activeElement; return { m, focus: a && a.id && root.contains(a) ? a.id : null, sel: a && a.selectionStart != null ? [a.selectionStart, a.selectionEnd] : null }; }
function restoreInputs(root, snap) { for (const id in snap.m) { const e = root.querySelector("#" + CSS.escape(id)); if (e && e.value !== snap.m[id] && !/^f-/.test(id)) e.value = snap.m[id]; } if (snap.focus) { const e = root.querySelector("#" + CSS.escape(snap.focus)); if (e) { e.focus({ preventScroll: true }); if (snap.sel) try { e.setSelectionRange(snap.sel[0], snap.sel[1]); } catch (x) { } } } }
const RV = ".hero h1,.hero p,.stats>div,.grid2,.round>details,.fold,.lane,.owes>div,.ladder li,.partners>div,.mapbox,.legend,.mcard,.tiles>.tile,.days,.picklist,.check,.issue,.sum,.wfoot,.th,.field,.diary,.hh,.letter,.note,.pill,main h3";
function reveal(root) {
  if (!("IntersectionObserver" in window)) return;
  root.classList.add("anim");
  const els = [...root.querySelectorAll(RV + ",.litp,.fl details,.mh,.lbl2,.bstats a,.rcards li,.fcard,.ftabs")].filter(e => !e.closest(".hcard") && !(document.documentElement.classList.contains("gs") && e.closest("#story")));
  const idx = new Map(); els.forEach(e => { const p = e.parentElement; const n = idx.get(p) || 0; idx.set(p, n + 1); e.style.setProperty("--d", Math.min(n, 8)); e.classList.add("rv"); });
  const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { rootMargin: "0px 0px -6% 0px", root: root.id === "sheetIn" ? root : null });
  els.forEach(e => io.observe(e));
  root.querySelectorAll(".ladder").forEach(l => { const lis = [...l.children]; const done = lis.filter(li => li.classList.contains("done") || li.classList.contains("now")).length; requestAnimationFrame(() => l.style.setProperty("--fill", lis.length ? Math.round(done / lis.length * 100) + "%" : "0%")); });
  root.querySelectorAll(".stats b").forEach(b => { if (document.documentElement.classList.contains("gs") && b.closest("#story")) return; const v = parseFloat(b.textContent); if (!isFinite(v) || v <= 0) return; const dec = /\./.test(b.textContent) ? 1 : 0; const t0 = performance.now(); const step = now => { const k = Math.min(1, (now - t0) / 700); b.textContent = (v * (1 - Math.pow(1 - k, 3))).toFixed(dec); if (k < 1) requestAnimationFrame(step); }; if (!matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(step); });
}
function settle(root) { root.classList.remove("anim"); root.querySelectorAll(".ladder").forEach(l => { const lis = [...l.children]; const done = lis.filter(li => li.classList.contains("done") || li.classList.contains("now")).length; l.style.setProperty("--fill", lis.length ? Math.round(done / lis.length * 100) + "%" : "0%"); }); }
let rendering = false, again = false;
function render() { if (rendering) { again = true; return; } rendering = true; try { renderNow(); } finally { rendering = false; } if (again) { again = false; setTimeout(render, 0); } }
function renderNow() {
  document.documentElement.lang = S.lang; $("#lang").textContent = t("langB"); { const fh = $("#fbhead"); if (fh) { fh.querySelector("span").textContent = t("fb").headB; fh.setAttribute("aria-label", t("fb").headB); fh.toggleAttribute("aria-current", S.view === "ideas"); } }  $("#lockup").src = S.lang === "ta" ? "logo/lockup-ta.svg" : "logo/lockup-en.svg";
  renderNav(); { const ah = $("#adhead"); if (ah) { ah.hidden = !S.owner; ah.querySelector("span").textContent = t("org").ad.nav; ah.toggleAttribute("aria-current", S.view === "admin"); } }
  const view = $("#view"); const snap = snapInputs(view); const y = window.scrollY;
  if (S.view === "book" && view.dataset.v === "book" && view.dataset.l === S.lang && view.dataset.b === BK.id) { /* keep the reader as it is */ } else {
  view.innerHTML = S.view === "lanes" ? vMap().replace(/<\/main>\s*$/, "") + vLanes().replace(/^<main>/, "") : S.view === "record" ? vRecord() : S.view === "ask" ? vAsk() : S.view === "ideas" ? vIdeas() : S.view === "book" ? vBook() : S.view === "res" ? vRes() : S.view === "admin" ? vAdmin() : vHome();
  view.dataset.v = S.view; view.dataset.l = S.lang; view.dataset.b = BK.id; }
  restoreInputs(view, snap); window.scrollTo(0, y);
  const fresh = S.justNav;
  if (S.justNav) { S.justNav = false; reveal(view); } else settle(view);
  if (S.askAnim) { S.askAnim = false; const r = $("#askRoute"); if (r) reveal(r); }
  popIt(view);
  const h1 = view.querySelector(".hero1"); if (h1 && view.classList.contains("anim") && !document.documentElement.classList.contains("gs")) { h1.classList.add("rv"); setTimeout(() => h1.classList.add("in"), 60); }
  if (window.PVStory) window.PVStory.init();
  if (window.PVMotion) window.PVMotion.init(view, fresh);
  if (S.view === "book") initBook();
  if (S.view === "lanes") initMap("bigmap", S.mapSel, k => { S.mapSel = k; render(); });
  if (S.view === "home") initMap("homemap", null, k => { S.mapSel = k; S.mv.bigmap = null; delete S.mv.bigmap; location.hash = "#map"; setTimeout(() => zoomTo("bigmap", k), 0); }, { static: true, bb: kalluBB() });
  if (S.view === "record" && !S.done && S.step === 0) initMap("pickmap", S.draft.newLane ? null : S.draft.lane, k => { if (!k) return; S.draft.lane = k; S.draft.newLane = ""; const ar = laneDoc(k).area; if (ar && !S.draft.area) S.draft.area = ar; if (!S.draft.code) S.draft.code = suggestCode(k, S.draft.area); persist(); render(); });
  if (S.view === "record" && !S.done && S.step === 3) showPhoto();
  if (S.sheet) { const inn = $("#sheetIn"); const sn = snapInputs(inn); const sy = inn.scrollTop; inn.innerHTML = sheetHTML(S.sheet); restoreInputs(inn, sn); inn.scrollTop = sy; $("#sheet").hidden = false; if (S.sheetNav) { S.sheetNav = false; reveal(inn); } else settle(inn); popIt(inn); }
}
function go(view) { if (view !== "record") S.done = null; S.justNav = true; S.view = view; S.sheet = null; $("#sheet").hidden = true; render(); window.scrollTo(0, 0); }
function route() { let h = (location.hash || "#home").slice(1); if (h === "news" || h === "book") { openBook(h === "news" ? "news01" : "doc", BK.pending); h = "book"; }
  if (h === "map") { go("lanes"); requestAnimationFrame(() => { const m = document.querySelector(".mapv"); if (m) m.scrollIntoView(); }); return; } go(["home", "lanes", "record", "ask", "ideas", "book", "res", "admin"].includes(h) ? h : "home"); }
function openLane(key) { S.sheetNav = true; S.sheet = key; S.openIssue = null; S.confirm = null; render(); $("#sheetIn").scrollTop = 0; const c = $("#sheetIn [data-act=close]"); if (c) c.focus(); }
function closeSheet() { S.sheet = null; $("#sheet").hidden = true; }

/* ================= wizard actions ================= */
function readDraft() {
  const d = S.draft; if (!d) return; const g = id => { const e = document.getElementById(id); return e ? e.value : undefined; };
  let v;
  if ((v = g("f-newLane")) !== undefined) d.newLane = v.slice(0, 80);
  if ((v = g("f-code")) !== undefined) d.code = v.trim().slice(0, 24).toUpperCase();
  [0, 1, 2].forEach(i => { const c = document.getElementById("f-c" + i); if (c) { d.checks = (d.checks || [false, false, false]).slice(); d.checks[i] = c.checked; } });
  if ((v = g("f-last")) !== undefined) d.last = v;
  if ((v = g("f-since")) !== undefined) d.since = v;
  if ((v = g("f-note")) !== undefined) d.note = v.slice(0, 300);
  if ((v = g("f-ref")) !== undefined) d.ref = v.trim().slice(0, 40);
  persist();
}
async function showPhoto() { if (!S.draft) return; for (const f of document.querySelectorAll(".phit[data-phk]")) { const u = await getPhoto(f.dataset.phk); if (u) f.style.backgroundImage = `url("${u}")`; } }
function shrink(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 1000 / Math.max(im.width, im.height)); const cv = document.createElement("canvas"); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL("image/jpeg", .72)); }; im.onerror = rej; im.src = r.result; }; r.onerror = rej; r.readAsDataURL(file); }); }
async function saveHouse() {
  readDraft(); const d = S.draft; if (missing(d).length) return;
  const key = laneKeyOf(d);
  if (d.newLane && d.newLane.trim() && !S.v.lanes.has(key)) await put("lanes", key, { name: d.newLane.trim(), area: d.area, at: Date.now() });
  else if (OSMBY.has(key) && !laneDoc(key).area) await put("lanes", key, Object.assign({}, laneDoc(key), { area: d.area, at: laneDoc(key).at || Date.now() }));
  const prev = S.v.households.get(d.id) || {};
  const doc = { by: S.me || "", org: orgCode(), lane: key, area: d.area, code: String(d.code).trim().toUpperCase(), consent: true, freq: d.freq, wd: d.freq >= 0 ? (d.wd || []) : [], last: d.last || "", goes: d.goes, probs: d.none ? [] : d.probs.slice(), since: d.probs.length && !d.none ? d.since : "", note: d.note.trim(), pics: (d.pics || []).map(p => p.k), ver: { photo: d.photoAt || d.photo || 0, loc: d.locBy, dist: d.dist, acc: d.acc, checks: 3, agree: d.agreeAt, at: Date.now() }, ref: d.ref || prev.ref || "", refAt: d.ref ? (prev.ref === d.ref ? prev.refAt || Date.now() : Date.now()) : (prev.refAt || null), at: prev.at || Date.now(), upd: Date.now() };
  const id = d.id; S.done = id; S.draft = null; S.step = 0; persist();
  await put("households", id, doc);
}
function nextHouse() {
  const h = S.v.households.get(S.done) || {}; S.done = null;
  S.draft = blank({ area: h.area || "", lane: h.lane || "" }); S.draft.code = h.lane ? suggestCode(h.lane, h.area) : ""; S.step = 0; persist(); render(); window.scrollTo(0, 0);
}

function popIt(root) { if (!S.pop) return; const [k, v] = S.pop; S.pop = null; const el = root.querySelector(`[data-${k}="${CSS.escape(String(v))}"]`); if (el) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); } }
function stampFx(word) { return; }
function stampFxOld(word) { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; const f = document.createElement("div"); f.className = "fx"; f.innerHTML = `<div class="stamp go"><div><b>${esc(word)}</b><small>PERUNGUDI</small></div></div>`; document.body.appendChild(f); setTimeout(() => f.remove(), 1200); }
const buzz = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) { } };
let holdT = null, holdEl = null;
document.addEventListener("pointerdown", e => {
  const tap = e.target.closest(".btn,.chip,.tile,.wd,.diary button,.owes button"); if (tap) buzz();
  const ag = e.target.closest("[data-agree]");
  if (ag && S.draft) { holdEl = ag; ag.classList.add("holding"); holdT = setTimeout(() => { ag.classList.remove("holding"); holdEl = null; buzz(); S.draft.agreeAt = Date.now(); persist(); stampFx(t("vf").stamp); render(); }, 1500); return; }
  const h = e.target.closest("[data-hold]"); if (!h) return;
  holdEl = h; h.classList.add("holding");
  holdT = setTimeout(async () => { const id = h.dataset.hold; h.classList.remove("holding"); holdEl = null; buzz(); { const hh = S.v.households.get(id); (hh && hh.pics || [id]).forEach(k => putPhoto(k, null)); } await del("households", id); }, 900);
});
const holdStop = () => { clearTimeout(holdT); if (holdEl) holdEl.classList.remove("holding"); holdEl = null; };
["pointerup", "pointercancel", "pointerleave"].forEach(ev => document.addEventListener(ev, holdStop, true));
document.addEventListener("input", e => {
  if (e.target.id !== "f-tl" || !S.draft) return; const m = +e.target.value; const M = +e.target.max;
  const dt = new Date(2000 + Math.floor(m / 12), m % 12, 1); const since = iso(Math.min(dt.getTime(), Date.now()));
  S.draft.since = since; S.draft.sq = null; e.target.style.setProperty("--p", (m / M * 100).toFixed(1) + "%");
  const a = $("#tlDays"), b = $("#tlLbl"); if (a) a.textContent = daysSince(since); if (b) b.textContent = t("dayW") + " · " + monthLbl(m);
  const ex = $("#f-since"); if (ex) ex.value = since;
});


// warning boxes: info, ok, warn, err
const WICO = { info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', warn: '<path d="M12 3.5l9 16H3z"/><path d="M12 10v4M12 17h.01"/>', err: '<circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/>' };
const wbox = (k, h, p) => `<div class="wbox ${k}" role="${k === "err" ? "alert" : "note"}"><span class="wi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${WICO[k]}</svg></span><div><b>${esc(h)}</b>${p ? `<p>${esc(p)}</p>` : ""}</div></div>`;
// distance from a point to a lane line, in metres (map units are metres)
function distToLane(key, x, y) {
  const o = OSMBY.get(key); if (!o) return null; let best = Infinity;
  for (let i = 1; i < o.pts.length; i++) { const [ax, ay] = o.pts[i - 1], [bx, by] = o.pts[i]; const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy; const tt = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0; best = Math.min(best, Math.hypot(x - (ax + tt * dx), y - (ay + tt * dy))); }
  return best;
}
window.PVLaneLL = k => { const o = OSMBY.get(k); return o ? unproj(o.mid[0], o.mid[1]) : null; };
function geoCheck() {
  const d = S.draft; if (!d) return;
  if (!navigator.geolocation) { d.geo = "fail"; render(); return; }
  d.geo = "busy"; render();
  navigator.geolocation.getCurrentPosition(pos => {
    const [x, y] = proj(pos.coords.latitude * 1e5, pos.coords.longitude * 1e5), acc = Math.round(pos.coords.accuracy || 0), key = laneKeyOf(d);
    let dist = distToLane(key, x, y);
    if (dist == null) { const inArea = x > ALLBB[0] - 300 && x < ALLBB[2] + 300 && y > ALLBB[1] - 300 && y < ALLBB[3] + 300; dist = inArea ? 0 : 9999; }
    dist = Math.round(dist); d.dist = dist; d.acc = acc;
    if (dist <= 120 + Math.min(acc, 60)) { d.locBy = "gps"; d.geo = "ok"; } else { d.locBy = ""; d.geo = "far"; }
    persist(); render();
  }, () => { d.geo = "fail"; persist(); render(); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
}
// since when: year and month sliders
document.addEventListener("input", e => {
  if ((e.target.id !== "f-y" && e.target.id !== "f-m") || !S.draft) return;
  const now = new Date(), Y = now.getFullYear(), yEl = $("#f-y"), mEl = $("#f-m");
  const y = +yEl.value; const maxM = y === Y ? now.getMonth() : 11; mEl.max = maxM; const m = Math.min(+mEl.value, maxM); mEl.value = m;
  const since = iso(new Date(y, m, 1).getTime()); S.draft.since = since; S.draft.sq = null;
  yEl.style.setProperty("--p", ((y - 2000) / (Y - 2000) * 100).toFixed(1) + "%"); mEl.style.setProperty("--p", (maxM ? m / maxM * 100 : 100).toFixed(1) + "%");
  const a = $("#tlDays"), b = $("#tlLbl"); if (a) a.textContent = daysSince(since); if (b) b.textContent = t("dayW") + " · " + t("sinceL") + " " + MON[m] + " " + y;
  $("#yOut").textContent = y; $("#mOut").textContent = MON[m]; const ex = $("#f-since"); if (ex) ex.value = since;
});

document.addEventListener("change", e => { if ((e.target.id === "askSel" || e.target.id === "askSel2") && S.view === "ask") { S.askProb = e.target.value; if (!S.askStep) S.askStep = 1; S.askAnim = true; render(); } });
document.addEventListener("change", e => { if (e.target.id === "bkIssue") { openBook(e.target.value); render(); } });
/* ================= events ================= */
document.addEventListener("click", async e => {
  const el = e.target.closest("button,a"); if (!el) return; const D = el.dataset; const act = D.act;
  const href = el.getAttribute("href");
  if (href && href.startsWith("#") && href === (location.hash || "#home")) { e.preventDefault(); if (href === "#record" && S.done) { S.done = null; S.draft = blank(); S.step = 0; persist(); } go(href.slice(1)); return; }
  const pk = ["wd", "prob", "area", "goes", "freq", "larea", "layer", "askp", "dc", "sq", "lastd", "pick", "diary"].find(k => D[k] !== undefined); if (pk) S.pop = [pk, D[pk]];
  if (D.layerset) { S.layer = D.layerset; persist(); }
  if (D.askp !== undefined) { S.askProb = D.askp || null; S.askStep = D.askp ? 1 : 0; S.askAnim = true; render(); askFocus(); return; }
  if (D.astep !== undefined) { S.askStep = +D.astep; if (!S.askProb) S.askStep = 0; S.askAnim = true; render(); askFocus(); return; }
  if (D.dc) { const cur = (S.v.diary.get(S.sheet) || { d: {} }).d || {}; const now = cur[D.dc]; diarySet(S.sheet, D.dc, now === undefined ? 1 : now === 1 ? 0 : null, true); return; }
  if (D.hold) { if (e.detail === 0) { S.confirm = D.hold; render(); } else toast(t("holdHint")); return; }
  if (false) { S.guide = S.guide === "g" ? "q" : "g"; persist(); render(); toast(t("modeH")); return; }
  if (el.id === "lang") { S.lang = S.lang === "en" ? "ta" : "en"; persist(); render(); return; }
  if (act === "upload") { uploadAll(); return; }
  if (act === "close") { closeSheet(); return; }
  if (D.lane) { e.preventDefault(); openLane(D.lane); return; }
  if (D.layer) { S.layer = D.layer; persist(); render(); return; }
  if (D.fbgo) { S.fb = { kind: D.fbgo, where: [], impact: "", role: "" }; S.fbDone = null; return; }
  if (D.fb) { const k = D.fb, v = D.v; if (k === "where") { const w = S.fb.where; S.fb.where = w.includes(v) ? w.filter(x => x !== v) : w.concat(v); } else S.fb[k] = S.fb[k] === v && k !== "kind" ? "" : v; render(); return; }
  if (D.fbf) { S.fbF = D.fbf; render(); return; }
  if (D.vote) { const vid = D.vote + "__" + DEV; if ((S.v.fvotes || new Map()).has(vid)) del("fvotes", vid); else put("fvotes", vid, { f: D.vote, at: Date.now() }); buzz && buzz(); return; }
  if (D.fbst) { const cur = S.v.feedback.get(D.fbst); if (cur) put("feedback", D.fbst, Object.assign({}, cur, { status: D.v })); return; }
  if (D.rmph !== undefined && S.draft) { const d = S.draft, i = +D.rmph, p = (d.pics || [])[i]; if (p) { putPhoto(p.k, null); d.pics.splice(i, 1); } d.photo = d.pics.length ? Date.now() : 0; persist(); render(); return; }
  if (D.bookgo) { openBook("doc", +D.bookgo); }
  if (D.mgroup) { S.mgroup = D.mgroup; S.mq = ""; render(); return; }
  if (D.msel) { S.mapSel = D.msel; S.mq = ""; zoomTo("bigmap", D.msel); render(); return; }
  if (act === "fbmore") { S.fbDone = null; S.fb = { kind: "", where: [], impact: "", role: "" }; render(); return; }
  if (act === "fbsend") {
    const F = t("fb"), el = document.getElementById("fbText"), text = ((el && el.value) || "").trim().slice(0, 500);
    if (text.length < 8) { toast(F.tooShort); if (el) el.focus(); return; }
    if (/(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/.test(text) || /\b\d{10}\b/.test(text)) { toast(F.noPhone); if (el) el.focus(); return; }
    const id = uid("f"); put("feedback", id, { kind: S.fb.kind, where: S.fb.where.slice(0, 6), impact: S.fb.impact || "", role: S.fb.role || "", text, lang: S.lang, at: Date.now(), status: "new" });
    S.fbDone = id; S.fb = { kind: "", where: [], impact: "", role: "" }; if (el) el.value = ""; render(); window.scrollTo({ top: 0, behavior: "smooth" }); return;
  }
  if (act === "recordhere" || act === "recordlane") { const key = act === "recordlane" ? S.sheet : S.mapSel; closeSheet(); S.done = null; S.draft = blank({ lane: key, area: laneArea(key) }); S.draft.code = suggestCode(key, S.draft.area); S.step = 0; delete S.mv.pickmap; persist(); if (location.hash === "#record") go("record"); else location.hash = "#record"; return; }
  if (D.copy) { copy(D.copy); return; }
  if (D.copytext) { if (D.copytext === "house") { copy(houseMsg(Object.assign({}, S.v.households.get(S.done)), S.lang)); return; } const i = issuesOf(S.sheet).find(x => x.id === D.copytext); if (i) copy(laneMsg(S.sheet, i, S.lang)); return; }
  if (D.copyletter) { const i = issuesOf(S.sheet).find(x => x.id === D.copyletter); if (i) copy(letterText(S.sheet, i)); return; }
  if (D.letter) { const i = issuesOf(S.sheet).find(x => x.id === D.letter); if (i) downloadLetter(S.sheet, i); return; }
  if (D.issue) { S.openIssue = S.openIssue === D.issue ? null : D.issue; render(); return; }
  if (D.iref) { const v = (document.getElementById("iref-" + D.iref) || {}).value || ""; const ref = v.trim().slice(0, 40); if (!ref) return; const i = issuesOf(S.sheet).find(x => x.id === D.iref); if (!i) return; await put("issues", i.id, Object.assign({}, i.doc, { lane: S.sheet, prob: i.p.k, ref, refAt: i.doc.ref === ref && i.doc.refAt ? i.doc.refAt : Date.now(), status: iStatus(i) === "answered" ? "answered" : "filed" })); stampFx("FILED"); toast(t("refSaved")); return; }
  if (D.ians) { const i = issuesOf(S.sheet).find(x => x.id === D.ians); if (!i) return; const note = ((document.getElementById("ians-" + D.ians) || {}).value || "").slice(0, 300); stampFx("ANSWERED"); await put("issues", i.id, Object.assign({}, i.doc, { lane: S.sheet, prob: i.p.k, status: "answered", ansNote: note, ansAt: Date.now(), refAt: i.doc.refAt || Date.now() })); return; }
  if (D.inoact) { const i = issuesOf(S.sheet).find(x => x.id === D.inoact); if (!i) return; await put("issues", i.id, Object.assign({}, i.doc, { lane: S.sheet, prob: i.p.k, status: "noaction", refAt: i.doc.refAt || Date.now() })); return; }
  if (D.diary) { diarySet(S.sheet, D.diary, +D.v); return; }
  if (D.diaryday !== undefined) { const day = (document.getElementById("dday") || {}).value; if (!day || day > today()) return; diarySet(S.sheet, day, +D.diaryday); return; }
  if (D.rm) { S.confirm = D.rm; render(); return; }
  if (act === "rmno") { S.confirm = null; render(); return; }
  if (D.rmyes) { S.confirm = null; { const hh = S.v.households.get(D.rmyes); (hh && hh.pics || [D.rmyes]).forEach(k => putPhoto(k, null)); } await del("households", D.rmyes); return; }
  if (D.edit) { const h = S.v.households.get(D.edit); if (!h) return; closeSheet(); S.done = null; S.draft = blank({ id: D.edit, area: h.area || "", lane: h.lane, code: h.code || "", consent: true, freq: h.freq, wd: (h.wd || []).slice(), last: h.last || "", goes: h.goes == null ? null : h.goes, probs: (h.probs || []).slice(), none: !(h.probs || []).length, since: h.since || "", note: h.note || "", ref: h.ref || "", edit: true }); S.draft.pics = (h.pics || (h.ver ? [D.edit] : [])).map(k => ({ k, at: (h.ver && h.ver.photo) || Date.now() })); if (h.ver) Object.assign(S.draft, { photo: h.ver.photo || 1, photoAt: h.ver.photo || 0, locBy: h.ver.loc || "", dist: h.ver.dist, acc: h.ver.acc, checks: [true, true, true], agreeAt: h.ver.agree || 0 }); S.step = 1; persist(); if (location.hash === "#record") go("record"); else location.hash = "#record"; return; }
  if (D.larea) { const key = S.sheet; await put("lanes", key, Object.assign({}, laneDoc(key), { area: D.larea, at: laneDoc(key).at || Date.now() })); return; }
  if (act === "savelane") { const key = S.sheet; const name = ((document.getElementById("ln-name") || {}).value || "").trim().slice(0, 80); const homes = parseInt((document.getElementById("ln-homes") || {}).value, 10); const doc = Object.assign({}, laneDoc(key), { at: laneDoc(key).at || Date.now() }); if (name) doc.name = name; else delete doc.name; if (homes > 0 && homes < 5000) doc.homes = homes; else delete doc.homes; if (!doc.area && laneArea(key)) doc.area = laneArea(key); await put("lanes", key, doc); return; }
  if (act === "houseref") { const v = ((document.getElementById("doneRef") || {}).value || "").trim().slice(0, 40); const h = S.v.households.get(S.done); if (!h || !v) return; await put("households", S.done, Object.assign({}, h, { ref: v, refAt: h.ref === v && h.refAt ? h.refAt : Date.now() })); stampFx("FILED"); toast(t("refSaved")); return; }
  if (act === "nexthouse") { nextHouse(); return; }
  /* wizard */
  if (S.view !== "record" || !S.draft) return; const d = S.draft; readDraft();
  if (D.area) { d.area = D.area; persist(); render(); return; }
  if (D.pick) { d.lane = D.pick; d.newLane = ""; const ar = laneDoc(D.pick).area; if (ar && !d.area) d.area = ar; if (!d.code) d.code = suggestCode(D.pick, d.area); zoomTo("pickmap", D.pick); persist(); render(); return; }
  if (act === "suggest") { d.code = el.textContent.trim(); persist(); render(); return; }
  if (D.freq !== undefined) { d.freq = +D.freq; if (d.freq < 0) d.wd = []; persist(); render(); return; }
  if (D.wd !== undefined) { const n = +D.wd; const wd = (d.wd || []).slice(); const at = wd.indexOf(n); if (at >= 0) wd.splice(at, 1); else wd.push(n); d.wd = wd.sort(); d.freq = wd.length; persist(); render(); return; }
  if (D.wdall !== undefined) { d.wd = D.wdall === "1" ? [0, 1, 2, 3, 4, 5, 6] : []; d.freq = d.wd.length; S.pop = ["wd", "0"]; persist(); render(); return; }
  if (D.lastd !== undefined) { d.last = iso(Date.now() - +D.lastd * DAY); persist(); render(); return; }
  if (D.goes !== undefined) { d.goes = +D.goes; persist(); render(); return; }
  if (D.prob) { if (D.prob === "none") { d.none = !d.none; if (d.none) d.probs = []; } else { d.none = false; d.probs = d.probs.includes(D.prob) ? d.probs.filter(x => x !== D.prob) : [...d.probs, D.prob]; } persist(); render(); return; }
  if (D.sq !== undefined) { const i = +D.sq; d.sq = i; d.since = i === 4 ? "2014-01-01" : iso(Date.now() - [3, 15, 182, 400][i] * DAY); persist(); render(); return; }
  if (D.goto !== undefined) { S.step = +D.goto; d.step = S.step; persist(); render(); window.scrollTo(0, 0); const w = $("#wTitle"); if (w) w.focus({ preventScroll: true }); return; }
  if (act === "rmphoto") { return; }
  if (act === "geo") { geoCheck(); return; }
  if (act === "next") { S.justNav = true; S.step = Math.min(t("w").length - 1, S.step + 1); d.step = S.step; persist(); render(); window.scrollTo(0, 0); const w = $("#wTitle"); if (w) w.focus({ preventScroll: true }); return; }
  if (act === "back") { S.justNav = true; S.step = Math.max(0, S.step - 1); d.step = S.step; persist(); render(); window.scrollTo(0, 0); return; }
  if (act === "save") { S.justNav = true; saveHouse(); window.scrollTo(0, 0); return; }
});
document.addEventListener("change", async e => {
  const id = e.target.id;
  if ((id === "f-photo" || id === "f-photos") && e.target.files.length) {
    const d = S.draft; d.pics = d.pics || []; let bad = 0;
    for (const f of [...e.target.files]) { if (d.pics.length >= 6) break; try { const u = await shrink(f); const k = d.pics.length || d.pics.some(p => p.k === d.id) ? d.id + "-p" + Date.now().toString(36) + d.pics.length : d.id; putPhoto(k, u); d.pics.push({ k, at: f.lastModified || Date.now() }); } catch (x) { bad++; } }
    if (bad) toast(t("vf").phFail); d.photo = d.pics.length ? Date.now() : 0; d.photoAt = d.pics.length ? Math.min(...d.pics.map(p => p.at)) : 0; persist(); render(); return; }
  if (id === "f-lm" && e.target.files[0]) { try { const u = await shrink(e.target.files[0]); putPhoto(S.draft.id + "-lm", u); S.draft.lm = Date.now(); S.draft.locBy = "landmark"; persist(); render(); } catch (x) { toast(t("vf").phFail); } return; }
  if (/^f-c[0-2]$/.test(id)) { readDraft(); render(); return; }
  if (id === "f-since") { readDraft(); S.draft.sq = null; render(); return; }
  if (id === "f-tl" || id === "f-y" || id === "f-m") { persist(); render(); return; }
  if (id === "f-code" || id === "f-newLane") { readDraft(); if (id === "f-newLane" && S.draft.newLane.trim()) { S.draft.lane = ""; } render(); return; }
});
let inT;
document.addEventListener("input", e => {
  const id = e.target.id;
  if (id === "laneQ") { S.q = e.target.value; const box = $("#laneList"); if (box) { const tmp = document.createElement("div"); tmp.innerHTML = vLanes(); const nl = tmp.querySelector("#laneList"); if (nl) box.innerHTML = nl.innerHTML; } return; }
  if (id === "pickQ") { S.pq = e.target.value; const pl = $("#pickList"); if (pl) pl.innerHTML = pickItems(); return; }
  if (id === "mapQ") { S.mq = e.target.value; const mh = $("#mapHits"); if (mh) { const q = S.mq.trim().toLowerCase(); const hits = q ? OSML.filter(l => laneLabel(l.key).toLowerCase().includes(q) || l.id.toLowerCase().includes(q)).slice(0, 8) : []; mh.hidden = !hits.length; mh.innerHTML = hits.map(l => `<button type="button" data-msel="${l.key}"><span>${esc(laneLabel(l.key))}</span><small>${l.id}</small></button>`).join(""); } return; }
  if (S.view === "record" && id && id.startsWith("f-")) { clearTimeout(inT); inT = setTimeout(readDraft, 250); }
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && S.sheet) closeSheet(); if ((e.key === "Enter" || e.key === " ") && e.target.id === "ph") { e.preventDefault(); e.target.click(); } });
$("#sheet").addEventListener("click", e => { if (e.target.id === "sheet") closeSheet(); });
window.addEventListener("hashchange", route);

loadLocal(); rebuild(); if (S.draft) S.step = S.draft.step || 0;
openIDB().then(() => { route(); connect(); });
}
