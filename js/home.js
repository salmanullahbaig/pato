/* ==========================================================================
   PATO — Homepage script
   1. Latest news (3 newest posts from data/news.json)
   2. Verify a member (looks up data/members.json by PATO no. or licence no.)
   Depends on js/main.js (window.PATO helpers).
   ========================================================================== */
(function () {
  'use strict';
  var P = window.PATO;

  var ICONS = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    cross: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3z"/></svg>',
    fb: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.7V4.4a22 22 0 0 0-2.5-.1c-2.4 0-4.1 1.5-4.1 4.2v2.3H7.5V14h2.7v8z"/></svg>'
  };
  var CATEGORY = { news: ['News', 'badge--verified'], event: ['Event', 'badge--gold'], notice: ['Notice', 'badge--neutral'] };

  /* 0. BACKGROUND VIDEOS (hero + "How can we help" cards) ================
     - Hero: portrait phones get the 9:16 file, everything else 16:9
     - Each video loads only when it nears the screen and pauses when it
       leaves, so off-screen clips never use data or battery
     - Skipped for reduced-motion users and Data Saver / 2G connections
       (the still poster image stays, so nothing looks broken)
     - The pause button in the hero pauses/resumes ALL background videos  */
  var conn = navigator.connection || {};
  var skipVideo = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
                  conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
  var heroVideo = document.querySelector('.hero__video');
  var pauseBtn = document.querySelector('.hero__pause');
  var portrait = window.matchMedia('(max-width: 767px) and (orientation: portrait)');
  var userPaused = false;
  var bgVideos = [];   // { el, visible }

  function srcFor(el) {
    if (el === heroVideo) return el.getAttribute(portrait.matches ? 'data-src-mobile' : 'data-src-desktop');
    return el.getAttribute('data-src');
  }
  function sync(v) {
    var want = srcFor(v.el);
    if (v.visible && v.el.getAttribute('src') !== want) {   // first load, or phone rotated
      v.el.classList.remove('is-playing');
      v.el.src = want;
    }
    if (v.visible && !userPaused) v.el.play().catch(function () {}); // autoplay may be refused; poster stays
    else if (v.el.getAttribute('src')) v.el.pause();
  }

  if (!skipVideo) {
    document.querySelectorAll('.hero__video, .help-card__video').forEach(function (el) {
      var v = { el: el, visible: false };
      bgVideos.push(v);
      el.addEventListener('playing', function () {
        el.classList.add('is-playing');
        if (pauseBtn) pauseBtn.hidden = false;
      });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          v.visible = entries[0].isIntersecting;
          sync(v);
        }, { rootMargin: '200px 0px', threshold: 0 }).observe(el.parentElement);
      } else { v.visible = true; sync(v); }
    });

    if (portrait.addEventListener) portrait.addEventListener('change', function () {
      bgVideos.forEach(function (v) { if (v.el === heroVideo) sync(v); });
    });

    if (pauseBtn) pauseBtn.addEventListener('click', function () {
      userPaused = !userPaused;
      bgVideos.forEach(sync);
      pauseBtn.setAttribute('aria-pressed', String(userPaused));
      pauseBtn.setAttribute('aria-label', userPaused ? 'Play background videos' : 'Pause background videos');
    });
  }

  /* 1. LATEST NEWS ======================================================== */
  var newsGrid = document.getElementById('news-grid');
  if (newsGrid) {
    P.getJSON('data/news.json').then(function (data) {
      var posts = data.posts.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 3);
      newsGrid.innerHTML = posts.map(renderPost).join('');
      newsGrid.setAttribute('aria-busy', 'false');
    }).catch(function (err) {
      console.error(err);
      newsGrid.setAttribute('aria-busy', 'false');
      newsGrid.innerHTML = '<p class="muted">News could not be loaded right now. <a href="news.html">See all news &amp; events</a>.</p>';
    });
  }

  function renderPost(post) {
    var url = new URL('news-post.html?id=' + encodeURIComponent(post.id), location.href).href;
    var share = P.shareLinks(url, post.title);
    var cat = CATEGORY[post.category] || CATEGORY.news;
    var day = P.formatDate(post.date, { day: 'numeric' });
    var mon = P.formatDate(post.date, { month: 'short' });
    return '' +
      '<article class="card card--hover news-card">' +
        (post.image ?
        '<div class="card__media news-card__media">' +
          '<img src="' + P.esc(post.image) + '" alt="' + P.esc(post.imageAlt || '') + '" loading="lazy" decoding="async" width="720" height="480">' +
          '<span class="badge ' + cat[1] + '">' + cat[0] + '</span>' +
          '<span class="news-card__date-block" aria-hidden="true"><b>' + day + '</b><span>' + mon + '</span></span>' +
        '</div>' : '') +
        '<div class="card__body">' +
          '<div class="news-card__meta"><time datetime="' + P.esc(post.date) + '">' + P.formatDate(post.date) + '</time></div>' +
          '<h3 class="card__title"><a href="news-post.html?id=' + encodeURIComponent(post.id) + '">' + P.esc(post.title) + '</a></h3>' +
          '<p class="news-card__excerpt">' + P.esc(post.excerpt) + '</p>' +
        '</div>' +
        '<div class="card__footer">' +
          '<span class="link-arrow" aria-hidden="true">Read more <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>' +
          '<div class="share">' +
            '<a class="share__btn share__btn--wa" href="' + share.whatsapp + '" target="_blank" rel="noopener" aria-label="Share “' + P.esc(post.title) + '” on WhatsApp">' + ICONS.wa + '</a>' +
            '<a class="share__btn share__btn--fb" href="' + share.facebook + '" target="_blank" rel="noopener" aria-label="Share “' + P.esc(post.title) + '” on Facebook">' + ICONS.fb + '</a>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  /* 2. VERIFY A MEMBER ==================================================== */
  var form = document.getElementById('verify-form');
  if (!form) return;
  var input = document.getElementById('verify-input');
  var result = document.getElementById('verify-result');
  var error = document.getElementById('verify-error');

  /* Normalise so "pato 142", "PATO-0142" and "0142" all match. */
  function norm(s) { return String(s).toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function patoDigits(s) { var m = norm(s).match(/^(?:PATO)?0*(\d+)$/); return m ? m[1] : null; }

  function findMember(members, query) {
    var q = norm(query), d = patoDigits(query);
    return members.filter(function (m) {
      return norm(m.licenceNo) === q || norm(m.id) === q || (d && patoDigits(m.id) === d);
    })[0];
  }

  function todayISO() {
    var t = new Date();
    return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  }

  function details(m) {
    return '<dl>' +
      '<dt>Company</dt><dd>' + P.esc(m.name) + '</dd>' +
      '<dt>PATO no.</dt><dd>' + P.esc(m.id) + '</dd>' +
      '<dt>Licence no.</dt><dd>' + P.esc(m.licenceNo) + '</dd>' +
      '<dt>Based in</dt><dd>' + P.esc(m.city) + ', ' + P.esc(m.province) + '</dd>' +
    '</dl>';
  }

  function show(kind, icon, html) {
    result.className = 'verify-result verify-result--' + kind;
    result.innerHTML = '<span class="verify-result__icon">' + ICONS[icon] + '</span><div>' + html + '</div>';
  }

  function verify(query) {
    error.hidden = true;
    input.removeAttribute('aria-invalid');
    if (norm(query).length < 3) {
      error.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      result.className = 'verify-result'; result.innerHTML = '';
      return;
    }
    P.getJSON('data/members.json').then(function (data) {
      var m = findMember(data.members, query);
      var shareUrl = 'verify.html?no=' + encodeURIComponent(query.trim());

      if (m && m.status === 'active' && m.validUntil >= todayISO()) {
        show('ok', 'check',
          '<p class="verify-result__title">Verified PATO member, valid until ' + P.formatDate(m.validUntil, { day: 'numeric', month: 'long', year: 'numeric' }) + '</p>' +
          details(m) +
          '<div class="actions"><a href="member.html?id=' + encodeURIComponent(m.id) + '">View member profile</a>' +
          '<a href="' + shareUrl + '">Link to this result</a></div>');
      } else if (m) {
        var label = m.status === 'suspended' ? 'Membership suspended' : 'Membership expired on ' + P.formatDate(m.validUntil, { day: 'numeric', month: 'long', year: 'numeric' });
        show('warn', 'clock',
          '<p class="verify-result__title">' + label + '</p>' +
          details(m) +
          '<p class="small" style="margin-top:12px">This company is <strong>not currently</strong> a PATO member in good standing. Ask them for proof of renewal, or <a href="contact.html">contact the secretariat</a>.</p>');
      } else {
        show('bad', 'cross',
          '<p class="verify-result__title">No PATO member found for “' + P.esc(query.trim()) + '”</p>' +
          '<p class="small" style="margin-top:8px">Check the number and try again. If a company claims to be a PATO member but doesn’t appear here, please let us know.</p>' +
          '<div class="actions"><a href="members.html">Browse the member directory</a><a href="complaints.html">Report a false claim</a></div>');
      }
    }).catch(function (err) {
      console.error(err);
      show('bad', 'cross', '<p class="verify-result__title">The register could not be loaded</p><p class="small" style="margin-top:8px">Please try again in a moment, or call the secretariat to verify by phone.</p>');
    });
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); verify(input.value); });
  document.querySelectorAll('[data-verify-example]').forEach(function (btn) {
    btn.addEventListener('click', function () { input.value = btn.getAttribute('data-verify-example'); verify(input.value); });
  });
})();
