// نمایش محتوای قابل‌ویرایش (content.json) در صفحه‌ی اصلی. اگر فایل در دسترس نباشد، HTML ثابت صفحه نمایش داده می‌شود.
(async () => {
  const d = await window.loadContent();
  if (!d) return;
  const B = d.__base || '';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const v = d.updated ? '?v=' + d.updated : '';
  const img = p => { p = String(p || ''); return !p || /^(https?:)?\/\//.test(p) ? p : B + p + v; };
  const tel = n => { const x = String(n).replace(/[^\d+]/g, ''); if (x.startsWith('+')) return x; if (x.startsWith('00')) return '+' + x.slice(2); if (x.startsWith('0')) return '+98' + x.slice(1); return '+' + x; };
  const safe = u => /^(https?:\/\/|mailto:|tel:|tg:)/i.test(u) ? u : '';
  const ico = '<svg class="ico" aria-hidden="true"><use href="#i-phone"/></svg>';
  const set = (sel, html) => { const e = $(sel); if (e) e.innerHTML = html; };

  // دوره‌ها و خدمات
  const c = d.courses || {};
  if (c.computer) set('#computer .list', c.computer.map(x => `<li><strong><bdi>${esc(x)}</bdi></strong></li>`).join(''));
  if (c.accounting) set('#accounting .list', c.accounting.map(x => `<li><strong>${esc(x.title)}</strong>${x.note ? `<span>${esc(x.note)}</span>` : ''}</li>`).join(''));
  if (c.services) set('#services .list', c.services.map(x => `<li><strong>${esc(x)}</strong></li>`).join(''));
  if (c.webServices) set('#webservices .list', c.webServices.map(x => `<li><strong>${esc(x)}</strong></li>`).join(''));
  const txt = (sel, t) => { const e = $(sel); if (e && t != null && t !== '') e.textContent = t; };
  txt('#services h2', c.servicesTitle); txt('#webservices h2', c.webTitle);
  if (c.webIntro != null && $('#web-intro')) { $('#web-intro').textContent = c.webIntro; $('#web-intro').hidden = !c.webIntro; }
  if (d.about) set('#r-about', esc(d.about));

  // اسلایدها (به‌صورت درجا، تا اسلایدر دست‌نخورده بماند)
  document.querySelectorAll('.car-box .slide').forEach((el, i) => {
    const s = (d.slides || [])[i]; if (!s) return;
    const im = el.querySelector('img'), h = el.querySelector('h1,h2'), p = el.querySelector('p');
    if (im && s.image) { im.src = img(s.image); im.alt = s.alt || s.title || ''; }
    if (h && s.title) h.textContent = s.title;
    if (p && s.text != null) p.textContent = s.text;
  });

  // اساتید
  if (d.teachers) set('#teachers .tgrid', d.teachers.map(t => {
    const l = t.link && t.link.text ? `<p class="role"><a class="rolelink" href="${esc(t.link.href || '#')}">${esc(t.link.text)}</a></p>` : '';
    return `<article class="tcard"><img src="${esc(img(t.photo))}" alt="تصویر ${esc(t.name)}" loading="lazy" onerror="this.onerror=null;this.src='images/teacher-placeholder.svg'"><h3>${esc(t.name)}</h3><p class="role">${esc(t.role)}</p>${l}</article>`;
  }).join(''));

  // سوابق آموزشگاه
  const cert = r => r.image ? `<a class="cert" href="${esc(img(r.image))}" data-zoom aria-label="بزرگ‌نمایی گواهی ${esc(r.title)}"><img src="${esc(img(r.image))}" alt="گواهی ${esc(r.title)}" loading="lazy"></a>` : '';
  const tl = a => a && a.length ? `<ul class="tl">${a.map(r => `<li>${r.year ? `<span class="y">${esc(r.year)}</span>` : ''}<strong>${esc(r.title)}</strong>${r.desc ? `<span class="d">${esc(r.desc)}</span>` : ''}${cert(r)}</li>`).join('')}</ul>` : '<p class="d" style="color:#5d5d57">به‌زودی تکمیل می‌شود.</p>';
  if (d.records) set('#records .rec-grid', `<div class="rec"><h3>سوابق اجرایی</h3>${tl(d.records.exec)}</div><div class="rec"><h3>سوابق آموزشی</h3>${tl(d.records.edu)}</div>`);

  // تماس
  const k = d.contact || {};
  if (k.phones) {
    set('#r-contact', `<span>${esc(k.address)}</span>` + k.phones.map(p => `<span>${ico}${esc(p.label)}: <a href="tel:${tel(p.number)}" dir="ltr">${esc(p.number)}</a></span>`).join('') + (k.email ? `<span>ایمیل: <a href="mailto:${esc(k.email)}" dir="ltr">${esc(k.email)}</a></span>` : ''));
    set('#r-faddr', `<li>${esc(k.address)}</li>`);
    set('#r-fphones', k.phones.map(p => `<li>${ico}<a href="tel:${tel(p.number)}" dir="ltr">${esc(p.number)}</a></li>`).join(''));
    const cp = k.phones[k.callIndex] || k.phones[0];
    if (cp && $('#r-call')) $('#r-call').href = 'tel:' + tel(cp.number);
  }
  if (k.mapQuery) {
    const q = encodeURIComponent(k.mapQuery);
    if ($('#r-map')) $('#r-map').src = `https://www.google.com/maps?q=${q}&hl=fa&z=16&output=embed`;
    if ($('#r-maplink')) $('#r-maplink').href = `https://www.google.com/maps/search/?api=1&query=${q}`;
  }

  // شبکه‌های اجتماعی (می‌توانید لینک کامل، @آیدی یا شماره بنویسید)
  const sc = d.social || {};
  const norm = (kind, val) => {
    val = String(val || '').trim(); if (!val) return '';
    if (/^https?:\/\//i.test(val)) return safe(val);
    if (kind === 'whatsapp') return /^[+\d\s()-]+$/.test(val) ? 'https://wa.me/' + tel(val).slice(1) : '';
    const id = val.replace(/^@/, '');
    if (!/^[\w.]+$/.test(id)) return '';
    return kind === 'instagram' ? 'https://instagram.com/' + id : 'https://t.me/' + id;
  };
  document.querySelectorAll('#r-soc a[data-todo]').forEach(a => {
    const u = norm(a.dataset.todo, sc[a.dataset.todo]);
    if (u) { a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.onclick = null; a.removeAttribute('onclick'); }
  });
})();
