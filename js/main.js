/* ==========================================================================
   PATO — Shared site script (loaded on every page)
   - Mobile navigation drawer
   - Header state on scroll (overlay header on the homepage)
   - Dropdown menus, email forms
   - Small helpers exposed as window.PATO for page scripts
   No dependencies. Loaded with `defer`.
   ========================================================================== */
(function () {
  'use strict';

  document.documentElement.classList.remove('no-js');

  /* ---------- Helpers (shared with page scripts) ---------- */
  var PATO = window.PATO = {};

  /** Fetch a JSON file from /data. Results are cached per page load. */
  var cache = {};
  PATO.getJSON = function (path) {
    if (!cache[path]) {
      cache[path] = fetch(path, { cache: 'no-cache' }).then(function (res) {
        if (!res.ok) throw new Error('Could not load ' + path + ' (' + res.status + ')');
        return res.json();
      });
    }
    return cache[path];
  };

  /** "2026-09-24" → "24 Sep 2026" (parsed as a local date, no timezone shift) */
  PATO.formatDate = function (iso, opts) {
    var p = String(iso).split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString('en-GB', opts || { day: 'numeric', month: 'short', year: 'numeric' });
  };

  /** Escape text before inserting into HTML templates. */
  PATO.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /** Share URLs for WhatsApp and Facebook. */
  PATO.shareLinks = function (url, title) {
    return {
      whatsapp: 'https://wa.me/?text=' + encodeURIComponent(title + ' ' + url),
      facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url)
    };
  };

  /* ---------- Shared icons + news card ---------- */
  var ICONS = PATO.ICONS = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    cross: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3z"/></svg>',
    fb: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.7V4.4a22 22 0 0 0-2.5-.1c-2.4 0-4.1 1.5-4.1 4.2v2.3H7.5V14h2.7v8z"/></svg>'
  };
  var CATEGORY = PATO.CATEGORY = { news: ['News', 'badge--verified'], event: ['Event', 'badge--gold'], notice: ['Notice', 'badge--neutral'] };

  /** News card markup, used on the homepage and news.html. */
  PATO.renderNewsCard = function (post) {
    var url = new URL('news/' + encodeURIComponent(post.id) + '.html', location.href).href;
    var share = PATO.shareLinks(url, post.title);
    var cat = CATEGORY[post.category] || CATEGORY.news;
    var day = PATO.formatDate(post.date, { day: 'numeric' });
    var mon = PATO.formatDate(post.date, { month: 'short' });
    return '' +
      '<article class="card card--hover news-card">' +
        (post.image ?
        '<div class="card__media news-card__media">' +
          '<img src="' + PATO.esc(post.image) + '" alt="' + PATO.esc(post.imageAlt || '') + '" loading="lazy" decoding="async" width="720" height="480">' +
          '<span class="badge ' + cat[1] + '">' + cat[0] + '</span>' +
          '<span class="news-card__date-block" aria-hidden="true"><b>' + day + '</b><span>' + mon + '</span></span>' +
        '</div>' : '') +
        '<div class="card__body">' +
          '<div class="news-card__meta"><time datetime="' + PATO.esc(post.date) + '">' + PATO.formatDate(post.date) + '</time></div>' +
          '<h3 class="card__title"><a href="news/' + encodeURIComponent(post.id) + '.html">' + PATO.esc(post.title) + '</a></h3>' +
          '<p class="news-card__excerpt">' + PATO.esc(post.excerpt) + '</p>' +
        '</div>' +
        '<div class="card__footer">' +
          '<span class="link-arrow" aria-hidden="true">Read more <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>' +
          '<div class="share">' +
            '<a class="share__btn share__btn--wa" href="' + share.whatsapp + '" target="_blank" rel="noopener" aria-label="Share “' + PATO.esc(post.title) + '” on WhatsApp">' + ICONS.wa + '</a>' +
            '<a class="share__btn share__btn--fb" href="' + share.facebook + '" target="_blank" rel="noopener" aria-label="Share “' + PATO.esc(post.title) + '” on Facebook">' + ICONS.fb + '</a>' +
          '</div>' +
        '</div>' +
      '</article>';
  };

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector('[data-nav-open]');
  var drawer = document.getElementById('mobile-nav');
  var closeBtn = document.querySelector('[data-nav-close]');

  function openNav() {
    drawer.classList.add('is-open');
    drawer.removeAttribute('inert');
    document.body.classList.add('nav-open');
    toggle.setAttribute('aria-expanded', 'true');
    closeBtn.focus();
  }
  function closeNav() {
    drawer.classList.remove('is-open');
    drawer.setAttribute('inert', '');
    document.body.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus();
  }
  if (toggle && drawer) {
    toggle.addEventListener('click', openNav);
    closeBtn.addEventListener('click', closeNav);
    drawer.addEventListener('click', function (e) { if (e.target.closest('a')) closeNav(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) closeNav();
    });
  }

  /* ---------- Desktop mega menus ----------
     Hover opens them on mouse devices (CSS); click/Enter toggles for touch
     and keyboard. Escape or a click outside closes. While one is open the
     header gets .menu-open so the transparent homepage header turns solid. */
  var triggers = document.querySelectorAll('.nav__trigger');
  var siteHeader = document.querySelector('.site-header');
  function syncHeader() {
    if (siteHeader) siteHeader.classList.toggle('menu-open', !!document.querySelector('.nav__item.is-open'));
  }
  function closeMenus(except) {
    triggers.forEach(function (t) {
      if (t === except) return;
      t.setAttribute('aria-expanded', 'false');
      t.parentNode.classList.remove('is-open');
    });
    syncHeader();
  }
  triggers.forEach(function (t) {
    t.addEventListener('click', function () {
      var open = t.getAttribute('aria-expanded') !== 'true';
      closeMenus(t);
      t.setAttribute('aria-expanded', String(open));
      t.parentNode.classList.toggle('is-open', open);
      syncHeader();
    });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.nav__item')) closeMenus(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = document.querySelector('.nav__item.is-open .nav__trigger');
    closeMenus();
    if (open) open.focus();
  });
  document.querySelectorAll('.nav__item').forEach(function (item) {
    item.addEventListener('focusout', function (e) { if (!item.contains(e.relatedTarget)) closeMenus(); });
  });

  /* ---------- Sliding mega menu (News & Events) ----------
     Arrows move one tile at a time. While the menu is open the row also
     moves right every 3 s (back to the start after the last tile); it
     pauses while the pointer is on a tile or focus is inside, and stays
     still for reduced-motion users. Closing the menu resets it.        */
  document.querySelectorAll('[data-slider]').forEach(function (slider) {
    var row = slider.querySelector('.mega__tiles--slider');
    var prev = slider.querySelector('[data-slide="-1"]');
    var next = slider.querySelector('[data-slide="1"]');
    var mega = slider.closest('.mega');
    var hovering = false;
    function step() { var li = row.querySelector('li'); return li ? li.getBoundingClientRect().width + 3 : 300; }
    function atEnd() { return row.scrollLeft + row.clientWidth >= row.scrollWidth - 4; }
    function update() { prev.disabled = row.scrollLeft <= 4; next.disabled = atEnd(); }
    function go(dir) { row.scrollBy({ left: dir * step(), behavior: reduceMotionSlider ? 'auto' : 'smooth' }); }
    var reduceMotionSlider = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    prev.addEventListener('click', function () { go(-1); });
    next.addEventListener('click', function () { go(1); });
    row.addEventListener('scroll', update, { passive: true });
    row.addEventListener('mouseenter', function () { hovering = true; });
    row.addEventListener('mouseleave', function () { hovering = false; });
    var wasOpen = false;
    setInterval(function () {
      var open = getComputedStyle(mega).visibility === 'visible';
      if (!open) { if (wasOpen) { row.scrollLeft = 0; update(); } wasOpen = false; return; }
      if (!wasOpen) { wasOpen = true; update(); return; }   // give the menu a moment before the first move
      if (reduceMotionSlider || hovering || slider.contains(document.activeElement)) return;
      if (atEnd()) row.scrollTo({ left: 0, behavior: 'smooth' }); else go(1);
    }, 3000);
    update();
  });

  /* ---------- Header hides while scrolling down, returns on scroll up ----------
     Stays put while a menu is open or keyboard focus is inside it. The homepage's
     overlay header also gains a shadow once the page has scrolled.      */
  if (siteHeader) {
    var overlay = siteHeader.classList.contains('site-header--overlay');
    var lastY = window.scrollY;
    var onScroll = function () {
      var y = window.scrollY;
      if (overlay) siteHeader.classList.toggle('is-scrolled', y > 40);
      if (Math.abs(y - lastY) < 6) return;              // ignore tiny jitters
      var f = document.activeElement;
      var busy = siteHeader.classList.contains('menu-open') || (siteHeader.contains(f) && f.matches(':focus-visible'));
      siteHeader.classList.toggle('is-hidden', y > lastY && y > siteHeader.offsetHeight && !busy);
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    siteHeader.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) siteHeader.classList.remove('is-hidden'); });
    onScroll();
  }

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Count-up numbers (elements with data-count) ---------- */
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    var from = parseInt(el.getAttribute('data-from') || '0', 10); // e.g. years count up from 1950, not 0
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduceMotion || !('IntersectionObserver' in window)) return;
    var started = false;
    new IntersectionObserver(function (entries, obs) {
      if (!entries[0].isIntersecting || started) return;
      started = true; obs.disconnect();
      var t0 = performance.now(), dur = 1400;
      (function tick(now) {
        var p = Math.min((now - t0) / dur, 1);
        el.textContent = Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3))) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    }).observe(el);
  });

  /* ---------- Email forms (contact, complaints, membership) ----------
     The site has no server, so <form data-mailto="address" data-subject="...">
     validates the fields, then opens the visitor's email app with a message
     to the secretariat already written. To use a form service instead
     (Formspree, Basin, etc.), set the form's action/method and remove
     data-mailto: the form then submits normally.                          */
  document.querySelectorAll('form[data-mailto]').forEach(function (form) {
    form.setAttribute('novalidate', '');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = form.querySelector('.form-status');
      var firstBad = null;
      form.querySelectorAll('input, select, textarea').forEach(function (el) {
        var ok = el.checkValidity();
        if (ok) el.removeAttribute('aria-invalid'); else el.setAttribute('aria-invalid', 'true');
        if (!ok && !firstBad) firstBad = el;
      });
      if (firstBad) {
        if (status) { status.style.color = 'var(--danger)'; status.textContent = 'Please complete the highlighted fields.'; }
        firstBad.focus();
        return;
      }
      var lines = [];
      form.querySelectorAll('[name]').forEach(function (el) {
        if (!el.value || el.type === 'submit') return;
        if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
        var label = form.querySelector('label[for="' + el.id + '"]');
        lines.push((label ? label.textContent.replace(/\s*\*$/, '').trim() : el.name) + ': ' + el.value);
      });
      var subjectField = form.querySelector('[name="subject"]');
      var subject = (form.getAttribute('data-subject') || 'Website enquiry') + (subjectField && subjectField.value ? ': ' + subjectField.value : '');
      location.href = 'mailto:' + form.getAttribute('data-mailto') +
        '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n\n'));
      if (status) {
        status.style.color = '';
        status.innerHTML = 'Your email app should open with the message ready to send. If it doesn’t, email <a href="mailto:' +
          form.getAttribute('data-mailto') + '">' + form.getAttribute('data-mailto') + '</a> directly.';
      }
    });
  });

  /* ---------- Footer year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
