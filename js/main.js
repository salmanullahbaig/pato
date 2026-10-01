/* ==========================================================================
   PATO — Shared site script (loaded on every page)
   - Mobile navigation drawer
   - Header state on scroll (overlay header on the homepage)
   - Newsletter form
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

  /* ---------- Overlay header becomes solid after scrolling ---------- */
  var header = document.querySelector('.site-header--overlay');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true });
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

  /* ---------- Newsletter signup ----------
     PLACEHOLDER: no backend yet. Point the form's `action` at Mailchimp,
     Brevo, Formspree etc. and remove the preventDefault below.            */
  document.querySelectorAll('[data-newsletter]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = form.querySelector('input[type="email"]');
      var msg = form.querySelector('.newsletter__msg');
      if (!input.checkValidity()) {
        input.setAttribute('aria-invalid', 'true');
        msg.textContent = 'Please enter a valid email address.';
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      msg.textContent = 'Thank you, you’re subscribed. (Demo: not yet connected to a mailing service.)';
      form.reset();
    });
  });

  /* ---------- Footer year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
