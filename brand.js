// شكل الإيفنت: لوجو مخصوص يترفع من الأدمن، وألوان الموقع بتتاخد منه.
// لوجو IT Team بيفضل جنبه دايمًا، وسطر «Powered by» ثابت.
// الشكل بيتحفظ في Firestore (meta/brand) وبنسخة في المتصفح عشان يظهر على طول من غير وميض.
import { firebaseConfig } from "./config.js";

export const IT_LOGO = new URL("logo.png", import.meta.url).href;
export const POWERED = "Powered by IT Team – لجنة جامعة – أسقفية الشباب";
export const DEFAULT = { p: "#3878c8", s: "#80c828", d: "#1c4f94" };
const KEY = "pw.brand." + (firebaseConfig ? firebaseConfig.projectId : "none");
const PAGE = /\/wall(\.html)?$/.test(location.pathname) ? "wall"
  : /\/poster(\.html)?$/.test(location.pathname) ? "poster"
  : /\/admin(\.html)?$/.test(location.pathname) ? "admin" : "light";

// ---------- ألوان ----------
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgb2hex = (r) => "#" + r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
export const mix = (a, b, t) => { const x = hex2rgb(a), y = hex2rgb(b); return rgb2hex(x.map((v, i) => v + (y[i] - v) * t)); };
const rgba = (h, a) => `rgba(${hex2rgb(h).join(",")},${a})`;
function rgb2hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}
function hsl2hex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return rgb2hex([r, g, b].map((v) => (v + m) * 255));
}

// ألوان من اللوجو: أكتر لون موجود = الأساسي، وأكتر لون بعيد عنه = التاني، والغامق من الأساسي
export function paletteFrom(img) {
  const N = 72, c = document.createElement("canvas"), k = Math.min(1, N / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  c.width = Math.max(1, Math.round((img.naturalWidth || img.width) * k)); c.height = Math.max(1, Math.round((img.naturalHeight || img.height) * k));
  const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
  const px = g.getImageData(0, 0, c.width, c.height).data, bins = [];
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 200) continue;
    const rgb = [px[i], px[i + 1], px[i + 2]], [h, s, l] = rgb2hsl(rgb);
    if (s < 0.25 || l > 0.9 || l < 0.1) continue;   // أبيض/أسود/رمادي مش لون
    const b = bins[Math.floor(h / 15)] || (bins[Math.floor(h / 15)] = { n: 0, r: 0, g: 0, b: 0 });
    b.n++; b.r += rgb[0]; b.g += rgb[1]; b.b += rgb[2];
  }
  const list = bins.map((b, i) => b && { i, n: b.n, hex: rgb2hex([b.r / b.n, b.g / b.n, b.b / b.n]) }).filter(Boolean).sort((a, b) => b.n - a.n);
  if (!list.length) return { ...DEFAULT };
  const P = list[0], far = (a) => { const d = Math.abs(a.i - P.i) % 24; return Math.min(d, 24 - d) >= 3; };   // 45° وأكتر
  const S = list.find((a) => far(a) && a.n >= P.n * 0.04);
  let [ph, ps, pl] = rgb2hsl(hex2rgb(P.hex));
  const p = hsl2hex(ph, Math.min(ps, 0.85), Math.min(Math.max(pl, 0.32), 0.5));   // يتقري عليه كلام أبيض
  let s;
  if (S) { const [sh, ss, sl] = rgb2hsl(hex2rgb(S.hex)); s = hsl2hex(sh, Math.min(ss, 0.85), Math.min(Math.max(sl, 0.35), 0.6)); }
  else s = hsl2hex((ph + 40) % 360, Math.min(ps, 0.7), 0.5);
  return { p, s, d: hsl2hex(ph, Math.min(ps, 0.7), 0.22) };
}

// اللوجو المرفوع: أقصى 480px، شفافيته محفوظة
export function logoData(img) {
  const W = img.naturalWidth, H = img.naturalHeight, k = Math.min(1, 480 / Math.max(W, H));
  const c = document.createElement("canvas"); c.width = Math.round(W * k); c.height = Math.round(H * k);
  const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, c.width, c.height);
  let out = c.toDataURL("image/png");
  if (out.length > 380000) out = c.toDataURL("image/webp", 0.9);
  if (out.length > 380000 || !out.startsWith("data:image/webp") && !out.startsWith("data:image/png")) out = c.toDataURL("image/webp", 0.75);
  return out;
}

// ---------- تطبيق الشكل على الصفحة ----------
let current = null;
const style = document.createElement("style"); style.id = "pw-brand-css";
const BASE_CSS = `
.pw-pair{display:flex!important;align-items:center;justify-content:center;gap:calc(var(--pw-h,60px)*.18);width:fit-content!important;height:auto!important;max-width:100%}
.pw-pair img{display:block;width:auto;max-width:none;object-fit:contain;background:none!important;box-shadow:none!important;padding:0!important;margin:0!important;border-radius:0!important}
.pw-pair .pw-m{height:var(--pw-h,60px);max-width:calc(var(--pw-h,60px)*2.6)}
.pw-pair .pw-it{height:calc(var(--pw-h,60px)*.7)}
.pw-pair .pw-sep{width:1px;align-self:stretch;background:rgba(0,0,0,.14);margin:calc(var(--pw-h,60px)*.08) 0}`;
function colorsCss(b) {
  const P = b.p, S = b.s, D = b.d;
  if (PAGE === "wall") return `:root{--accent:${S}}
html{background:radial-gradient(120% 80% at 100% 100%, ${rgba(S, 0.28)} 0%, ${rgba(S, 0)} 55%), linear-gradient(160deg,${D} 0%,${mix(D, P, 0.6)} 55%,${P} 100%) fixed!important}`;
  if (PAGE === "poster") return `:root{--navy:${D};--blue:${P};--green:${S};--green-d:${mix(S, "#000000", 0.35)};--ink:${mix(D, "#000000", 0.15)};--soft-blue:${mix(P, "#ffffff", 0.88)};--soft-green:${mix(S, "#ffffff", 0.88)}}`;
  if (PAGE === "admin") return "";
  return `:root{--accent:${P};--accent2:${mix(P, "#ffffff", 0.25)};--navy:${D};--ink:${D};--teal:${S};--soft:${mix(S, "#ffffff", 0.86)};--line:${mix(S, "#ffffff", 0.72)}}
html,body{background:linear-gradient(180deg,${mix(P, "#ffffff", 0.87)} 0%,${mix(S, "#ffffff", 0.87)} 100%) fixed!important}`;
}
function pairHeight(img) {
  if (PAGE === "poster") return "24mm";
  if (PAGE === "admin") return img.closest("#login") ? "70px" : "32px";
  return "58px";
}
function applyLogos(b) {
  const logo = b && b.logo;
  // كل لوجو في الصفحات: اللوجو المخصوص وجنبه لوجو IT Team
  document.querySelectorAll("img.logo").forEach((img) => {
    if (!logo) return;
    const w = document.createElement("div");
    w.className = img.className + " pw-pair";
    if (img.getAttribute("style")) w.setAttribute("style", img.getAttribute("style"));
    w.style.setProperty("--pw-h", pairHeight(img));
    w.innerHTML = `<img class="pw-m" alt=""><span class="pw-sep"></span><img class="pw-it" alt="IT Team">`;
    w.querySelector(".pw-it").src = IT_LOGO;
    w._orig = img; img.replaceWith(w);
  });
  document.querySelectorAll(".pw-pair").forEach((w) => {
    if (logo) w.querySelector(".pw-m").src = logo;
    else if (w._orig) w.replaceWith(w._orig);
  });
  // الشاشة: اللوجو المخصوص في النص، ولوجو IT Team في كارت جنبه
  const sb = document.querySelector("#side .sd-brand img"), it = document.getElementById("sd-it");
  if (sb) sb.src = logo || IT_LOGO;
  if (it) it.style.display = logo ? "" : "none";
}
function apply(b) {
  current = b && (b.logo || b.p) ? b : null;
  style.textContent = BASE_CSS + (current && current.p ? colorsCss(current) : "");
  if (!style.isConnected) document.head.appendChild(style);
  applyLogos(current);
  window.PW_BRAND = current;
  dispatchEvent(new CustomEvent("pwbrand", { detail: current }));
}
export const getBrand = () => current;

// لوجو مجمّع (المخصوص + IT) كصورة، للبوستات والعلامة
export async function brandLogoImage(b = current) {
  const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const itImg = await load(IT_LOGO);
  if (!b || !b.logo) return itImg;
  const m = await load(b.logo), H = 400, mw = m.naturalWidth * H / m.naturalHeight, ih = H * 0.7, iw = itImg.naturalWidth * ih / itImg.naturalHeight, gap = 60;
  const c = document.createElement("canvas"); c.width = Math.round(mw + gap + iw); c.height = H;
  const g = c.getContext("2d"); g.drawImage(m, 0, 0, mw, H);
  g.fillStyle = "rgba(0,0,0,.14)"; g.fillRect(mw + gap / 2 - 2, H * 0.12, 4, H * 0.76);
  g.drawImage(itImg, mw + gap, (H - ih) / 2, iw, ih);
  return load(c.toDataURL("image/png"));
}

// أول حاجة: النسخة المحفوظة في المتصفح، وبعدها من Firestore (ولو اتغيرت من الأدمن بتتحدّث لوحدها)
let cached = null; try { cached = JSON.parse(localStorage.getItem(KEY) || "null"); } catch {}
apply(cached);
const EMU = new URLSearchParams(location.search).has("emu") && location.hostname === "localhost";
if ((firebaseConfig || EMU) && !new URLSearchParams(location.search).has("demo")) {
  (async () => {
    const { db } = await import("./db.js");
    const { doc, onSnapshot } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");
    onSnapshot(doc(db, "meta", "brand"), (s) => {
      const d = s.exists() ? s.data() : null, b = d ? { logo: d.logo || "", p: d.p, s: d.s, d: d.d } : null;
      try { if (b) localStorage.setItem(KEY, JSON.stringify(b)); else localStorage.removeItem(KEY); } catch {}
      apply(b);
    }, () => {});
  })().catch(() => {});
}
