/* ==========================================================================
   PATO — Homepage script
   1. Latest news (3 newest posts from data/news.json)
   (Verify a member lives in js/verify.js, shared with verify.html)
   Depends on js/main.js (window.PATO helpers).
   ========================================================================== */
(function () {
  'use strict';
  var P = window.PATO;


  /* 0. BACKGROUND VIDEOS (hero + "How can we help" cards) ================
     - Hero: portrait phones get the 9:16 file, everything else 16:9;
       screens wider than 1280 device pixels get Full HD unless on 3G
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
  var hdScreen = window.innerWidth * (window.devicePixelRatio || 1) > 1280 &&
                 !/3g$/.test(conn.effectiveType || '');
  var userPaused = false;
  var bgVideos = [];   // { el, visible }

  function srcFor(el) {
    if (el === heroVideo) {
      if (portrait.matches) return el.getAttribute('data-src-mobile');
      return el.getAttribute(hdScreen ? 'data-src-hd' : 'data-src-desktop');
    }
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
      newsGrid.innerHTML = posts.map(P.renderNewsCard).join('');
      newsGrid.setAttribute('aria-busy', 'false');
    }).catch(function (err) {
      console.error(err);
      newsGrid.setAttribute('aria-busy', 'false');
      newsGrid.innerHTML = '<p class="muted">News could not be loaded right now. <a href="news.html">See all news &amp; events</a>.</p>';
    });
  }
})();
