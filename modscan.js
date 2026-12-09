// فحص محتوى الصور (للأدمن بس): صور حساسة (NSFWJS) + إشارة يد غلط (كشف اليد + حالة الأصابع).
// كل حاجة بتشتغل جوه متصفح الأدمن في iframes منفصلة، والصور مبتتبعتش لأي مكان.
// الفحص مساعد مش ضمان: بيغلط في الاتجاهين.

const FRAMES = {
  nsfw: { src: "nframe.html?v=1", total: 7.78e6 },
  hand: { src: "handframe.html?v=3", total: 17.6e6 },
};
const state = {};
for (const k of Object.keys(FRAMES)) state[k] = { el: null, loaded: false, waiting: new Map(), done: 0, total: FRAMES[k].total, text: "", ready: null };
let msgId = 0;
const cbs = new Set();
export function onScanProgress(fn) { cbs.add(fn); return () => cbs.delete(fn); }
export const scannerReady = () => Object.values(state).every((s) => s.ok);
function emit() {
  const d = Object.values(state).reduce((a, s) => a + s.done, 0), t = Object.values(state).reduce((a, s) => a + s.total, 0);
  const info = { pct: Math.min(100, Math.floor(d / t * 100)), doneMB: d / 1e6, totalMB: t / 1e6, text: Object.values(state).map((s) => s.text).filter(Boolean).slice(-1)[0] || "", ready: scannerReady() };
  cbs.forEach((f) => { try { f(info); } catch {} });
}
function ensure(k) {
  const s = state[k]; if (s.el) return s.el;
  const f = document.createElement("iframe");
  f.src = FRAMES[k].src; f.setAttribute("aria-hidden", "true");
  f.style.cssText = "position:fixed;width:1px;height:1px;left:-10px;top:-10px;border:0;opacity:0;pointer-events:none";
  document.body.appendChild(f); s.el = f;
  addEventListener("message", (ev) => {
    if (ev.source !== f.contentWindow) return;
    const m = ev.data || {};
    if (m.progress) { s.done = m.progress.done; s.total = m.progress.total; s.text = m.progress.text; emit(); return; }
    const w = s.waiting.get(m.id); if (!w) return;
    s.waiting.delete(m.id); m.error ? w.rej(new Error(m.error)) : w.res(m);
  });
  return f;
}
function call(k, op, payload, transfer) {
  const f = ensure(k), s = state[k];
  return new Promise((res, rej) => {
    const id = ++msgId; s.waiting.set(id, { res, rej });
    const send = () => f.contentWindow.postMessage({ id, op, ...payload }, "*", transfer || []);
    if (s.loaded) send(); else f.addEventListener("load", () => { s.loaded = true; send(); }, { once: true });
  });
}
export async function loadScanner() {
  const jobs = Object.keys(FRAMES).map((k) => {
    const s = state[k];
    if (!s.ready) { s.ready = call(k, "init", {}).then(() => { s.done = s.total; s.ok = true; emit(); }); s.ready.catch(() => { s.ready = null; }); }
    return s.ready;
  });
  emit(); await Promise.all(jobs); emit();
}

// ---- حساسية الفحص ----
export const SENS = {
  // hand: أقل ثقة لليد. t3 = نسب المدّ بالأبعاد التلاتة، t2 = نفس الفكرة على مستوى الصورة (أي واحدة تنجح تكفي)
  // mid: أقل مدّ للصباع الأوسط · oMax: أقصى مدّ مسموح لباقي الأصابع (سبابة/بنصر/خنصر) · ratio: ونسبتها لمدّ الأوسط
  strict:  { porn: 0.20, sexy: 0.55, hand: 0.35, t3: { mid: 1.35, oMax: 1.25, ratio: 0.80 }, t2: { mid: 1.7, oMax: 1.7, ratio: 0.75 } },
  normal:  { porn: 0.45, sexy: 0.75, hand: 0.45, t3: { mid: 1.45, oMax: 1.15, ratio: 0.72 }, t2: { mid: 1.9, oMax: 1.6, ratio: 0.62 } },
  lenient: { porn: 0.70, sexy: 0.90, hand: 0.60, t3: { mid: 1.55, oMax: 1.00, ratio: 0.62 }, t2: { mid: 2.1, oMax: 1.5, ratio: 0.55 } },
};

// الصباع الأوسط مفرود والتلاتة التانيين (السبابة والبنصر والخنصر) مقفولين؟ من نسب مدّ الأصابع اللي بيحسبها كاشف اليد (MediaPipe)
export function isMiddleFinger(h, sens) {
  if (!(h.score >= sens.hand)) return false;
  const ok = (r, t) => r && r.mid >= t.mid && [r.idx, r.ring, r.pinky].every((o) => o <= Math.min(t.oMax, r.mid * t.ratio));
  return ok(h.r, sens.t3) || ok(h.r2, sens.t2);
}

// بيرجّع { s: خطورة 0-100, h: إشارة يد؟, f: مشبوهة؟, why: ["nsfw","hand"], cls }
export async function scanImage(dataUrl, sensKey = "normal") {
  const sens = SENS[sensKey] || SENS.normal;
  const blob = await (await fetch(dataUrl)).blob();
  const [b1, b2] = await Promise.all([createImageBitmap(blob), createImageBitmap(blob)]);
  const big = Math.max(b2.width, b2.height), k = Math.min(1, 800 / big);
  let handBmp = b2;
  if (k < 1) { const c = document.createElement("canvas"); c.width = Math.round(b2.width * k); c.height = Math.round(b2.height * k); c.getContext("2d").drawImage(b2, 0, 0, c.width, c.height); handBmp = await createImageBitmap(c); b2.close(); }
  const [n, hd] = await Promise.all([call("nsfw", "scan", { bitmap: b1 }, [b1]), call("hand", "hands", { bitmap: handBmp }, [handBmp])]);
  const p = n.p, porn = (p.Porn || 0) + (p.Hentai || 0), sexy = p.Sexy || 0;
  const nsfw = porn >= sens.porn || sexy >= sens.sexy;
  const hand = (hd.hands || []).some((h) => isMiddleFinger(h, sens));
  const s = Math.round(100 * Math.max(porn, sexy * 0.8));
  const why = []; if (nsfw) why.push("nsfw"); if (hand) why.push("hand");
  return { s, h: hand, f: nsfw || hand, why, cls: p, hands: (hd.hands || []).length, raw: hd.hands || [] };   // raw: تفاصيل الأيدي (للفحص والضبط)
}
