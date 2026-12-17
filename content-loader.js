// بارگذاری محتوای قابل‌ویرایش. اگر سایت روی هاست دیگری (مثل cPanel) است، محتوا مستقیم از GitHub Pages
// خوانده می‌شود تا ویرایش‌های پنل مدیریت بلافاصله دیده شود. اگر در دسترس نبود، نسخه‌ی همین هاست استفاده می‌شود.
(function () {
  var CONTENT_BASE = 'https://mohsenyy.github.io/test/';   // خالی بگذارید تا فقط از همین هاست خوانده شود
  var same = /github\.io$/.test(location.hostname);        // روی خود GitHub Pages نیازی به آدرس خارجی نیست
  function get(url, ms) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms);
    return fetch(url, { cache: 'no-cache', signal: c.signal })
      .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
      .then(function (d) { clearTimeout(t); return d; }, function (e) { clearTimeout(t); throw e; });
  }
  window.loadContent = function () {
    var base = same ? '' : CONTENT_BASE;
    var local = function () { return get('content.json', 8000).then(function (d) { d.__base = ''; return d; }); };
    if (!base) return local().catch(function () { return null; });
    return get(base + 'content.json?t=' + Math.floor(Date.now() / 30000), 3500)
      .then(function (d) { d.__base = base; return d; })
      .catch(local).catch(function () { return null; });
  };
})();
