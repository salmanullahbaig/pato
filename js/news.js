/* ==========================================================================
   PATO — News pages
   news.html       all posts from data/news.json, filter chips synced with
                   ?category=news|notice|event
   news-post.html  one post from ?id=, plus "More news"
   Depends on js/main.js (window.PATO helpers + PATO.renderNewsCard).
   ========================================================================== */
(function () {
  'use strict';
  var P = window.PATO;
  var LABELS = { news: 'news & press releases', notice: 'notices', event: 'events' };

  function sorted(posts) {
    return posts.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
  }

  /* ---------- news.html: list + filters ---------- */
  var list = document.getElementById('news-list');
  if (list) {
    var chips = document.querySelectorAll('[data-filter]');
    var count = document.getElementById('news-count');
    var posts = [];

    var render = function (cat) {
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-filter') === cat)); });
      var shown = posts.filter(function (p) { return !cat || p.category === cat; });
      list.innerHTML = shown.length
        ? shown.map(P.renderNewsCard).join('')
        : '<p class="empty" style="grid-column:1/-1">No ' + (LABELS[cat] || 'posts') + ' yet. <a href="news.html">See all news &amp; events</a>.</p>';
      list.setAttribute('aria-busy', 'false');
      count.textContent = shown.length + (shown.length === 1 ? ' post' : ' posts');
    };

    var setCategory = function (cat, push) {
      if (!LABELS[cat]) cat = '';
      if (push) {
        var url = new URL(location.href);
        if (cat) url.searchParams.set('category', cat); else url.searchParams.delete('category');
        history.pushState({ category: cat }, '', url);
      }
      render(cat);
    };

    chips.forEach(function (c) {
      c.addEventListener('click', function () { setCategory(c.getAttribute('data-filter'), true); });
    });
    window.addEventListener('popstate', function () {
      setCategory(new URLSearchParams(location.search).get('category') || '', false);
    });

    P.getJSON('data/news.json').then(function (data) {
      posts = sorted(data.posts);
      setCategory(new URLSearchParams(location.search).get('category') || '', false);
    }).catch(function (err) {
      console.error(err);
      list.setAttribute('aria-busy', 'false');
      list.innerHTML = '<p class="empty" style="grid-column:1/-1">News could not be loaded right now. Please try again later.</p>';
    });
  }

  /* ---------- news-post.html: single post ---------- */
  var postEl = document.getElementById('post');
  if (postEl) {
    var id = new URLSearchParams(location.search).get('id');
    var CAT = P.CATEGORY;

    P.getJSON('data/news.json').then(function (data) {
      var all = sorted(data.posts);
      var post = all.filter(function (p) { return p.id === id; })[0];
      if (!post) return notFound();

      var cat = CAT[post.category] || CAT.news;
      var url = location.href;
      var share = P.shareLinks(url, post.title);
      var dateLong = P.formatDate(post.date, { day: 'numeric', month: 'long', year: 'numeric' });

      document.title = post.title + ' | PATO';
      var meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute('content', post.excerpt);
      document.getElementById('post-title').textContent = post.title;
      document.getElementById('post-crumb').textContent = post.title;
      document.getElementById('post-cat').textContent = cat[0];
      document.getElementById('post-date').innerHTML = '<time datetime="' + P.esc(post.date) + '">' + dateLong + '</time>';

      var paras = String(post.body || post.excerpt).split(/\n\s*\n/).map(function (p) {
        return '<p>' + P.esc(p.trim()) + '</p>';
      }).join('');

      postEl.innerHTML =
        '<article class="post__article">' +
          (post.image ? '<figure class="post__media"><img src="' + P.esc(post.image) + '" alt="' + P.esc(post.imageAlt || '') + '" width="720" height="480"></figure>' : '') +
          '<div class="post__meta"><span class="badge ' + cat[1] + '">' + cat[0] + '</span><time datetime="' + P.esc(post.date) + '">' + dateLong + '</time></div>' +
          '<p class="post__lead">' + P.esc(post.excerpt) + '</p>' +
          '<div class="prose post__body">' + paras + '</div>' +
          '<div class="post__footer">' +
            '<a class="link-arrow link-arrow--back" href="news.html"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg> All news &amp; events</a>' +
            '<div class="share"><span class="small muted">Share</span>' +
              '<a class="share__btn share__btn--wa" href="' + share.whatsapp + '" target="_blank" rel="noopener" aria-label="Share on WhatsApp">' + P.ICONS.wa + '</a>' +
              '<a class="share__btn share__btn--fb" href="' + share.facebook + '" target="_blank" rel="noopener" aria-label="Share on Facebook">' + P.ICONS.fb + '</a>' +
            '</div>' +
          '</div>' +
        '</article>';
      postEl.setAttribute('aria-busy', 'false');

      var more = all.filter(function (p) { return p.id !== post.id; }).slice(0, 3);
      if (more.length) {
        document.getElementById('more-list').innerHTML = more.map(P.renderNewsCard).join('');
        document.getElementById('more-news').hidden = false;
      }
    }).catch(function (err) {
      console.error(err);
      postEl.setAttribute('aria-busy', 'false');
      postEl.innerHTML = '<p class="empty">This post could not be loaded right now. <a href="news.html">See all news &amp; events</a>.</p>';
    });

    var notFound = function () {
      document.title = 'Post not found | PATO';
      document.getElementById('post-title').textContent = 'Post not found';
      document.getElementById('post-crumb').textContent = 'Not found';
      document.getElementById('post-cat').textContent = 'News & events';
      postEl.setAttribute('aria-busy', 'false');
      postEl.innerHTML = '<div class="empty"><p>We couldn’t find that post. It may have been moved or the link may be incomplete.</p>' +
        '<p style="margin-top:16px"><a class="btn btn--primary" href="news.html">See all news &amp; events</a></p></div>';
    };
  }
})();
