/* تنبيه عند نزول نسخة أحدث من لوحة التحكم: الصفحة المفتوحة قد تبقى نسخة قديمة مخزّنة بالمتصفح.
   نقارن تاريخ تعديل الصفحة المفتوحة بتاريخ تعديلها على الخادم (طلب HEAD بدون تخزين). */
(function () {
  const mine = new Date(document.lastModified).getTime();
  let shown = false;
  async function check() {
    if (shown || !mine) return;
    try {
      const r = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' });
      const lm = new Date(r.headers.get('last-modified') || 0).getTime();
      if (lm && lm - mine > 2000) show();
    } catch (_) {}
  }
  function show() {
    shown = true;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'نزلت نسخة أحدث من لوحة التحكم. اضغط هنا لتحديث الصفحة';
    b.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;border:0;background:#FFB89A;color:#0B4A4E;font:700 14px "IBM Plex Sans Arabic",sans-serif;padding:11px 14px;cursor:pointer;';
    b.addEventListener('click', () => location.reload());
    document.body.appendChild(b);
  }
  check();
  setInterval(check, 180000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
})();
