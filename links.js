// لينكات صفحات الموقع، ومعاها إعدادات Firebase (?fb=) عشان أي موبايل يفتح اللينك أو الـ QR يشتغل على طول.
(function () {
  var KEY = "pw.firebase";
  function cfg() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function fb() { var c = cfg(); return c ? [c.apiKey, c.projectId, c.appId || ""].join("~") : ""; }
  // page: اسم الصفحة جنب الصفحة الحالية ("" = صفحة التصوير)، params: باقي البارامترات
  window.pageLink = function (page, params) {
    var u = new URL(page || "./", location.href);
    u.search = ""; u.hash = "";
    var p = params || {};
    for (var k in p) if (p[k] != null && p[k] !== "") u.searchParams.set(k, p[k]);
    var f = fb(); if (f) u.searchParams.set("fb", f);
    return u.href;
  };
  // صفحة التصوير (ولو فيه كود: بتدخل بيه على طول)
  window.capLink = function (code) { return window.pageLink("", code ? { c: code } : null); };
  var base = new URL("./", location.href);
  window.APP_URL = base.href.replace(/\/$/, "");
  window.APP_HOST = (base.host + base.pathname).replace(/\/$/, "");
})();
