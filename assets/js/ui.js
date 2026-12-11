/* ==========================================================================
   Noctis Architect — small body-level interactions
   Everything is delegated or re-applied on DOM changes, so it keeps working
   after app.js swaps <main> during page transitions.
     · live local clock in the home hero
     · screenshot preview that follows the cursor over work rows
     · tag text "A · B · C" → individual chips
     · contact: copy the three-line brief
   ========================================================================== */
(function () {
  'use strict';
  var D = document, H = D.documentElement;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  var t = function (k) {
    var L = window.NX_I18N || {}, l = H.lang === 'fa' ? 'fa' : 'en';
    return (L[l] && L[l][k]) || (L.en && L.en[k]) || '';
  };
  var reduce = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var fine = window.matchMedia ? matchMedia('(hover: hover) and (pointer: fine)') : { matches: false };

  /* ---------------------------------------------------------------- clock */
  var fmt = null;
  try { fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tehran', hour12: false }); } catch (e) {}
  function tick() {
    if (!fmt) return;
    var s = fmt.format(new Date());
    $$('.nx-clock').forEach(function (el) { if (el.textContent !== s) el.textContent = s; });
  }
  setInterval(tick, 15000);

  /* ---------------------------------------------------------------- tag chips */
  function chips() {
    $$('.row .tg:not(.chipped)').forEach(function (el) {
      var parts = el.textContent.split('·').map(function (x) { return x.trim(); }).filter(Boolean);
      el.textContent = '';
      parts.forEach(function (p) { var s = D.createElement('span'); s.textContent = p; el.appendChild(s); });
      el.classList.add('chipped');
    });
  }

  /* ---------------------------------------------------------------- work preview */
  var pv = null, pvImg = null, on = false, x = 0, y = 0, cx = 0, cy = 0, raf = 0, cur = null;
  function ensurePreview() {
    if (pv) return;
    pv = D.createElement('div'); pv.className = 'wpv'; pv.setAttribute('aria-hidden', 'true');
    pvImg = D.createElement('img'); pvImg.alt = ''; pvImg.decoding = 'async';
    pv.appendChild(pvImg); D.body.appendChild(pv);
  }
  function loop() {
    cx += (x - cx) * 0.16; cy += (y - cy) * 0.16;
    var tilt = Math.max(-8, Math.min(8, (x - cx) * 0.12));
    pv.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0) rotate(' + tilt + 'deg)';
    raf = (on || Math.abs(x - cx) > 0.5 || Math.abs(y - cy) > 0.5) ? requestAnimationFrame(loop) : 0;
  }
  function base() {
    // resolve the screenshot path relative to the site root, whichever page we are on
    var s = D.querySelector('script[src$="assets/js/ui.js"]');
    return s ? s.getAttribute('src').replace(/assets\/js\/ui\.js$/, '') : '';
  }
  D.addEventListener('pointerover', function (e) {
    if (!fine.matches || reduce.matches) return;
    var row = e.target.closest && e.target.closest('.row[data-shot]');
    if (row === cur) return;
    cur = row;
    if (!row) { if (pv) pv.classList.remove('on'); on = false; return; }
    ensurePreview();
    var src = base() + row.getAttribute('data-shot');
    if (pvImg.getAttribute('src') !== src) pvImg.setAttribute('src', src);
    if (!on) { cx = x = e.clientX; cy = y = e.clientY; }
    on = true; pv.classList.add('on');
    if (!raf) raf = requestAnimationFrame(loop);
  });
  D.addEventListener('pointermove', function (e) {
    x = e.clientX; y = e.clientY;
    if (on && !raf) raf = requestAnimationFrame(loop);
  }, { passive: true });
  function hide() { cur = null; on = false; if (pv) pv.classList.remove('on'); }
  D.addEventListener('pointerleave', hide);
  window.addEventListener('scroll', function () { if (on && cur && !cur.matches(':hover')) hide(); }, { passive: true });
  D.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a[data-p]')) hide(); });

  /* ---------------------------------------------------------------- Apple-only contact rows */
  if (/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)) {
    D.querySelectorAll('[data-apple]').forEach(function (el) { el.hidden = false; });
  }

  /* ---------------------------------------------------------------- save contact (vCard) */
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-vcard]');
    if (!b) return;
    var site = location.origin + location.pathname.replace(/[^/]*$/, '');
    var v = [
      'BEGIN:VCARD', 'VERSION:3.0',
      'N:Architect;Noctis;;;', 'FN:Noctis Architect',
      'ORG:Noctis Architect', 'TITLE:Programmer & Web Developer',
      'TEL;TYPE=CELL,VOICE,pref:+989304900656',
      'item1.TEL:+447769589101', 'item1.X-ABLabel:WhatsApp / iMessage',
      'EMAIL;TYPE=INTERNET:emroozisajjad68@gmail.com',
      'URL:' + site,
      'X-SOCIALPROFILE;TYPE=telegram:https://t.me/mr_noctis',
      'X-SOCIALPROFILE;TYPE=github:https://github.com/Noctis-Architect',
      'X-SOCIALPROFILE;TYPE=instagram:https://instagram.com/nocarch',
      'END:VCARD'
    ].join('\r\n');
    var a = D.createElement('a');
    a.href = URL.createObjectURL(new Blob([v], { type: 'text/vcard' }));
    a.download = 'Noctis-Architect.vcf';
    D.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    var lbl = b.querySelector('[data-i]');
    b.classList.add('ok');
    if (lbl) lbl.textContent = t('c_saved');
    clearTimeout(b._t);
    b._t = setTimeout(function () { b.classList.remove('ok'); if (lbl) lbl.textContent = t('c_save'); }, 2600);
  });

  /* ---------------------------------------------------------------- copy brief */
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-copy-brief]');
    if (!b) return;
    var text = t('brief_tpl');
    var lbl = b.querySelector('[data-i]');
    var done = function () {
      b.classList.add('ok');
      if (lbl) lbl.textContent = t('brief_copied');
      clearTimeout(b._t);
      b._t = setTimeout(function () { b.classList.remove('ok'); if (lbl) lbl.textContent = t('brief_copy'); }, 2600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
    function fallback() {
      var ta = D.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      D.body.appendChild(ta); ta.select();
      try { D.execCommand('copy'); done(); } catch (err) {}
      ta.remove();
    }
  });

  /* ---------------------------------------------------------------- engine page: Z24 model, loaded with visible progress */
  // Uncompressed sizes, so the bar is right whatever the server compresses. Update Z24 if z24.js changes.
  var Z24_LIBS = [
    { url: 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', size: 603445, ready: function () { return window.THREE; } },
    { url: 'assets/js/z24.js', local: true, size: 35997, ready: function () { return window.NXZ24; } }
  ];
  var z24Load = null;
  function loadZ24(progress) {
    if (z24Load) { z24Load.progress = progress; return z24Load.p; }
    var self = { progress: progress };
    var total = 0, done = [];
    Z24_LIBS.forEach(function (l, i) { total += l.size; done[i] = l.ready() ? l.size : 0; });
    function report() {
      var got = done.reduce(function (a, b) { return a + b; }, 0);
      self.progress(Math.min(got, total), Math.max(got, total));
    }
    function run(code) { var sc = D.createElement('script'); sc.text = code; D.head.appendChild(sc); }
    function one(l, i) {
      if (l.ready()) return Promise.resolve();
      var url = l.local ? base() + l.url : l.url;
      return fetch(url).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        if (!r.body || !r.body.getReader || !window.TextDecoder) return r.text();
        var rd = r.body.getReader(), dec = new TextDecoder(), out = '';
        return (function pump() {
          return rd.read().then(function (c) {
            if (c.done) return out + dec.decode();
            done[i] += c.value.length; report();
            out += dec.decode(c.value, { stream: true });
            return pump();
          });
        })();
      }).then(function (code) { done[i] = Math.max(done[i], l.size); report(); run(code); if (!l.ready()) throw new Error('load'); });
    }
    report();
    self.p = one(Z24_LIBS[0], 0).then(function () { return one(Z24_LIBS[1], 1); });
    self.p.catch(function () { z24Load = null; });
    z24Load = self;
    return self.p;
  }
  function kb(n) {
    var fa = H.lang === 'fa', v = Math.round(n / 1024);
    return fa ? v.toLocaleString('fa-IR') : String(v);
  }
  function z24() {
    $$('[data-z24]').forEach(function (root) {
      if (root._z) return;
      root._z = true;
      var pct = root.querySelector('.z24-pct'), ring = root.querySelector('.z24-ring-p'),
          lt = root.querySelector('.z24-lt'), by = root.querySelector('.z24-bytes');
      var fa = function () { return H.lang === 'fa'; };
      loadZ24(function (got, total) {
        var p = Math.round(got / total * 100);
        pct.textContent = fa() ? p.toLocaleString('fa-IR') + '٪' : p + '%';
        ring.style.strokeDashoffset = String(100 - p);
        by.textContent = fa() ? kb(got) + ' از ' + kb(total) + ' کیلوبایت' : kb(got) + ' KB of ' + kb(total) + ' KB';
      }).then(function () {
        lt.setAttribute('data-i', 'z_building'); lt.textContent = t('z_building');
        // let the "building" text paint before the model blocks the main thread
        requestAnimationFrame(function () { setTimeout(function () {
          if (!root.isConnected) return;
          try { root._destroy = window.NXZ24.mount(root); root.classList.add('ready'); }
          catch (e) { root.classList.add('failed'); lt.setAttribute('data-i', 'z_error'); lt.textContent = t('z_error'); }
        }, 30); });
      }, function () {
        root.classList.add('failed'); root._z = false;
        lt.setAttribute('data-i', 'z_error'); lt.textContent = t('z_error');
      });
    });
  }

  /* ---------------------------------------------------------------- home work strip: dots so it reads as swipeable on phones */
  function siteDots() {
    $$('.home-work .sites').forEach(function (box) {
      if (box._dots) return;
      var items = $$('.site', box);
      if (items.length < 2) return;
      var dots = D.createElement('div');
      dots.className = 'sites-dots';
      dots.setAttribute('aria-hidden', 'true');
      var btns = items.map(function (it) {
        var b = D.createElement('button');
        b.type = 'button'; b.tabIndex = -1;
        b.addEventListener('click', function () { it.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'nearest', inline: 'start' }); });
        dots.appendChild(b);
        return b;
      });
      btns[0].classList.add('on');
      box.parentNode.insertBefore(dots, box.nextSibling);
      box._dots = dots;
      if (!window.IntersectionObserver) return;
      var io = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) {
          if (en.intersectionRatio < 0.6) return;
          var i = items.indexOf(en.target);
          btns.forEach(function (b, k) { b.classList.toggle('on', k === i); });
        });
      }, { root: box, threshold: [0.6] });
      items.forEach(function (it) { io.observe(it); });
    });
  }

  /* ---------------------------------------------------------------- (re)apply */
  function enhance() { tick(); chips(); z24(); siteDots(); }
  enhance();
  var main = D.getElementById('main');
  if (main && window.MutationObserver) {
    new MutationObserver(function () { hide(); enhance(); }).observe(main, { childList: true });
  }
})();
