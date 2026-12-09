import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  memoryLocalCache,
  connectFirestoreEmulator,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig, fbParse, fbSave, fbEncode } from "./config.js";

const ADMIN = /\/admin(\.html)?$/.test(location.pathname);
// ?emu=1 = اختبار محلي على Firestore emulator (للتطوير فقط)
const EMU = new URLSearchParams(location.search).has("emu") && location.hostname === "localhost";

// ---------- إعداد Firebase من صفحة الأدمن ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function box(html) {
  let el = document.getElementById("fb-setup");
  if (!el) {
    el = document.createElement("div"); el.id = "fb-setup"; el.dir = "rtl";
    el.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(10,20,40,.92);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 16px;font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif";
    document.body.appendChild(el);
  }
  el.innerHTML = `<div style="background:#fff;color:#111827;max-width:620px;width:100%;border-radius:16px;padding:22px 20px;line-height:1.7;box-shadow:0 20px 60px rgba(0,0,0,.4)">${html}</div>`;
  el.style.display = "flex";
  return el;
}
const BTN = "border:0;border-radius:10px;padding:10px 16px;font:700 15px inherit;cursor:pointer";
function setupForm(cur) {
  const el = box(`
    <h2 style="margin:0 0 6px;font-size:22px">⚙️ ربط Firebase</h2>
    <p style="margin:0 0 10px;color:#4b5563">${cur ? `متوصل دلوقتي بمشروع <b dir="ltr">${esc(cur.projectId)}</b>.` : "الموقع لسه مش متوصل بقاعدة بيانات. اعمل الخطوات دي مرة واحدة:"}</p>
    <ol style="margin:0 0 12px;padding-inline-start:20px;color:#374151;font-size:14px">
      <li>من <a href="https://console.firebase.google.com/" target="_blank" rel="noopener">Firebase console</a> اعمل مشروع جديد، وفعّل <b>Firestore Database</b>.</li>
      <li>في Firestore → <b>Rules</b> الصق محتوى ملف <a href="firestore.rules" target="_blank">firestore.rules</a> واعمل Publish.</li>
      <li>Project settings → Your apps → اعمل <b>Web app</b> وانسخ <code>firebaseConfig</code> والصقه هنا.</li>
      <li>بعد الحفظ، أول دخول للأدمن هتختار كلمة السر (زرار «إعداد أول مرة»).</li>
    </ol>
    <textarea id="fb-in" dir="ltr" rows="8" style="width:100%;box-sizing:border-box;font:13px ui-monospace,Menlo,monospace;border:1px solid #d1d5db;border-radius:10px;padding:10px" placeholder='const firebaseConfig = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  appId: "..."
};'></textarea>
    <div id="fb-msg" style="min-height:22px;font-size:14px;color:#b91c1c;margin:6px 0"></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button id="fb-save" style="${BTN};background:#1d56a2;color:#fff">حفظ ووصّل</button>
      ${cur ? `<button id="fb-close" style="${BTN};background:#e5e7eb">رجوع</button><button id="fb-clear" style="${BTN};background:#fee2e2;color:#991b1b;margin-inline-start:auto">فصل المشروع</button>` : ""}
    </div>
    ${cur ? `<hr style="border:0;border-top:1px solid #e5e7eb;margin:16px 0">
    <p style="margin:0 0 6px;font-weight:700">لينكات فيها الإعدادات (افتحها على الموبايل أو الشاشة مرة واحدة):</p>
    <div style="font-size:13px;display:grid;gap:6px">
      <div>📸 صفحة التصوير: <input readonly dir="ltr" value="${esc(window.capLink ? capLink() : "")}" style="width:100%;font-size:12px" onclick="this.select()"></div>
      <div>📺 الشاشة: <input readonly dir="ltr" value="${esc(window.pageLink ? pageLink("wall.html") : "")}" style="width:100%;font-size:12px" onclick="this.select()"></div>
      <div>🔑 الأدمن على لاب تاني: <input readonly dir="ltr" value="${esc(window.pageLink ? pageLink("admin.html") : "")}" style="width:100%;font-size:12px" onclick="this.select()"></div>
    </div>
    <p style="margin:10px 0 0;font-size:13px;color:#6b7280">كل متصفح بيحفظ الإعدادات لوحده: أي لاب أو متصفح جديد يفتح اللينك المناسب مرة واحدة. الشباك الخفي (Incognito) بينساها لما يتقفل.</p>` : ""}`);
  el.querySelector("#fb-save").onclick = () => {
    const c = fbParse(el.querySelector("#fb-in").value);
    if (!c) { el.querySelector("#fb-msg").textContent = "مش لاقي apiKey و projectId في اللي اتلزق."; return; }
    fbSave(c); try { sessionStorage.clear(); } catch {}
    location.reload();
  };
  const cl = el.querySelector("#fb-close"); if (cl) cl.onclick = () => { el.style.display = "none"; };
  const cr = el.querySelector("#fb-clear");
  if (cr) cr.onclick = () => { if (confirm("تفصل الموقع عن المشروع ده على الجهاز ده؟")) { fbSave(null); try { sessionStorage.clear(); } catch {} location.reload(); } };
}

if (!firebaseConfig && !EMU) {
  if (ADMIN) setupForm(null);
  else box(`<h2 style="margin:0 0 8px;font-size:20px">الصفحة لسه مش جاهزة</h2>
    <p style="margin:0;color:#4b5563">افتح اللينك أو امسح الـ QR اللي طالع من صفحة الأدمن، وهي هتشتغل على طول.</p>`);
  await new Promise(() => {});   // نوقف الصفحة هنا لحد ما الإعدادات تتحط
}
if (ADMIN) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = "⚙️ Firebase"; b.title = "إعدادات Firebase ولينكات الموبايل والشاشة";
  b.style.cssText = "position:fixed;left:10px;bottom:10px;z-index:2147482000;border:1px solid #d1d5db;background:#fff;color:#111827;border-radius:999px;padding:6px 12px;font:600 13px system-ui;cursor:pointer;opacity:.85";
  b.onclick = () => setupForm(firebaseConfig);
  document.body.appendChild(b);
}

const app = initializeApp(firebaseConfig || { apiKey: "emulator", projectId: "demo-photo-wall" });
export const fbLink = firebaseConfig ? fbEncode(firebaseConfig) : "";

// الكاش المحلي يقلل القراءات (الحصة المجانية) عند إعادة فتح الصفحة
export const db = initializeFirestore(app, {
  localCache: EMU ? memoryLocalCache()
                  : persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
if (EMU) connectFirestoreEmulator(db, "localhost", 8080);
