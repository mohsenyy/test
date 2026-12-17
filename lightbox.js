// بزرگ‌نمایی عکس گواهی‌ها: هر لینک <a data-zoom href="عکس"> با کلیک در یک پنجره‌ی بزرگ باز می‌شود (Esc یا کلیک برای بستن).
(function () {
  var st = document.createElement('style');
  st.textContent = '.lb{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.86);display:flex;align-items:center;justify-content:center;padding:16px;cursor:zoom-out}.lb img{max-width:96vw;max-height:92vh;border-radius:8px;background:#fff;box-shadow:0 10px 40px rgba(0,0,0,.5)}.lb button{position:absolute;top:12px;inset-inline-start:12px;width:42px;height:42px;border-radius:50%;border:0;background:#fff;color:#111;font-size:1.3rem;cursor:pointer}';
  document.head.appendChild(st);
  var last = null;
  function key(e) { if (e.key === 'Escape') close(); }
  function close() {
    var o = document.querySelector('.lb');
    if (o) { o.remove(); document.removeEventListener('keydown', key); if (last && last.focus) last.focus(); }
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-zoom]');
    if (!a) return;
    e.preventDefault(); last = a;
    var o = document.createElement('div'); o.className = 'lb';
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'نمایش بزرگ گواهی');
    var im = document.createElement('img'); im.src = a.href; im.alt = (a.querySelector('img') || {}).alt || '';
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'بستن'); b.textContent = '✕';
    o.appendChild(im); o.appendChild(b); o.addEventListener('click', close);
    document.body.appendChild(o); b.focus(); document.addEventListener('keydown', key);
  });
})();
