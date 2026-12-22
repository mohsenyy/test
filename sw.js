// نسخه را فقط با bump.sh عوض کنید تا version.json هم هماهنگ بماند
const VERSION = '1.0.37';
const CACHE = `pouyasys-${VERSION}`;
const FILES = ['./', './index.html', './dejavu.html', './content.json', './render.js', './content-loader.js', './lightbox.js', './teacher.html', './mohsen.html', './mehdi.html', './mahmood.html', './manifest.webmanifest', './icon.svg', './version.json',
  './images/teacher-placeholder.svg', './images/wallpaper.jpg', './images/footer-gold.jpg',
  './images/teacher1.jpg', './images/teacher2.jpg', './images/teacher3.jpg', './images/teacher4.jpg'];

self.addEventListener('install', e => {
  // بدون skipWaiting: نسخه جدید منتظر می‌ماند تا کاربر دکمه «به‌روزرسانی» را بزند
  // هر فایل جداگانه ذخیره می‌شود تا حذف شدن یک عکس (مثلاً از پنل) نصب را خراب نکند
  e.waitUntil(caches.open(CACHE).then(c =>
    Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {})))));
});

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (e.data && e.data.type === 'GET_VERSION') e.source.postMessage({ type: 'VERSION', version: VERSION });
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isVersion = new URL(req.url).pathname.endsWith('version.json');
  e.respondWith(
    fetch(req, isVersion ? { cache: 'no-store' } : undefined)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});
