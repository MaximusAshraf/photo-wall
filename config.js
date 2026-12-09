// إعدادات Firebase: مش مكتوبة في الكود. الأدمن بيدخلها مرة من صفحة الأدمن (بتتحفظ في المتصفح)،
// وكل اللينكات والـ QR اللي بتطلع من الأدمن بتشيلها معاها (?fb=...) فموبايلات الزوار والشاشة بيحفظوها أول ما يفتحوا.
// مفاتيح الويب في Firebase عامة بطبيعتها؛ الحماية من firestore.rules.
export const FB_KEY = "pw.firebase";

export function fbEncode(c) { return [c.apiKey, c.projectId, c.appId || ""].join("~"); }
export function fbDecode(s) {
  const [apiKey, projectId, appId] = String(s || "").split("~");
  if (!/^[\w-]{20,}$/.test(apiKey || "") || !/^[a-z0-9-]{4,40}$/.test(projectId || "")) return null;
  const c = { apiKey, projectId, authDomain: projectId + ".firebaseapp.com" };
  if (appId) c.appId = appId;
  return c;
}
// بيقرا الإعدادات اللي اتلزقت من Firebase console (كود JS أو JSON)
export function fbParse(text) {
  const g = (k) => (String(text).match(new RegExp(k + "\\s*[:=]\\s*[\"']([^\"']+)[\"']")) || [])[1];
  const c = { apiKey: g("apiKey"), projectId: g("projectId") };
  if (!c.apiKey || !c.projectId) return null;
  for (const k of ["authDomain", "storageBucket", "messagingSenderId", "appId"]) { const v = g(k); if (v) c[k] = v; }
  c.authDomain = c.authDomain || c.projectId + ".firebaseapp.com";
  return c;
}
export function fbSave(c) { try { if (c) localStorage.setItem(FB_KEY, JSON.stringify(c)); else localStorage.removeItem(FB_KEY); } catch {} }

function load() {
  const sp = new URLSearchParams(location.search);
  if (sp.has("fb")) {
    const c = fbDecode(sp.get("fb"));
    sp.delete("fb");
    try { history.replaceState(history.state, "", location.pathname + (sp.toString() ? "?" + sp : "") + location.hash); } catch {}
    if (c) {
      let old = null; try { old = JSON.parse(localStorage.getItem(FB_KEY) || "null"); } catch {}
      // نفس المشروع؟ نسيب الإعدادات الكاملة اللي عند الأدمن زي ما هي
      if (!old || old.projectId !== c.projectId || old.apiKey !== c.apiKey) fbSave(c);
      return old && old.projectId === c.projectId && old.apiKey === c.apiKey ? old : c;
    }
  }
  try { const s = localStorage.getItem(FB_KEY); if (s) return JSON.parse(s); } catch {}
  return null;
}
export const firebaseConfig = load();

// إعدادات العرض - عدّلها براحتك
export const SETTINGS = {
  BOARD_SIZE: 50,      // عدد الصور في اللوحة الواحدة
  IDLE_MS: 30000,      // بعد كام ملي ثانية من غير تصوير يبدأ التدوير
  BOARD_MS: 10000,     // مدة عرض كل لوحة أثناء التدوير
  MAX_TILE: 720,       // أكبر مقاس للمربع بالبكسل (بقدر مقاس الصورة المرفوعة)
  THUMB_PX: 720,       // مقاس الصورة المرفوعة (مربع)، والجودة ثابتة
  JPEG_QUALITY: 0.8,
};
