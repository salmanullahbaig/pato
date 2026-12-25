/* ==========================================================================
   PATO — News blog
   news.html       featured story + filterable, searchable grid of posts
                   (?category=news|notice|event and ?q= stay in the URL)
   news-post.html  one article from ?id=: hero image, formatted body, share,
                   sidebar (recent, categories), previous/next, related posts
   Data: data/news.json. Depends on js/main.js (window.PATO helpers).
   ========================================================================== */
(function () {
  'use strict';
  var P = window.PATO;
  var CATS = {
    news: { label: 'News', plural: 'News & press releases', badge: 'badge--verified' },
    notice: { label: 'Notice', plural: 'Notices', badge: 'badge--neutral' },
    event: { label: 'Event', plural: 'Events', badge: 'badge--gold' }
  };
  var PAGE_SIZE = 9;
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

  function sorted(posts) { return posts.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }); }
  function cat(p) { return CATS[p.category] || CATS.news; }
  function postUrl(p) { return 'news/' + encodeURIComponent(p.id) + '.html'; }
  function blocks(p) { return Array.isArray(p.body) ? p.body : String(p.body || '').split(/\n\s*\n/); }
  function readMins(p) {
    var words = (p.title + ' ' + blocks(p).join(' ')).split(/\s+/).length;
    return Math.max(1, Math.round(words / 200));
  }
  function meta(p) {
    return '<time datetime="' + P.esc(p.date) + '">' + P.formatDate(p.date, { day: 'numeric', month: 'long', year: 'numeric' }) + '</time>' +
      '<span class="blog-meta__dot" aria-hidden="true"></span><span class="blog-meta__read">' + CLOCK + readMins(p) + ' min read</span>';
  }
  function badge(p) { return '<span class="badge ' + cat(p).badge + '">' + cat(p).label + '</span>'; }
  function img(p, cls, eager) {
    return p.image ? '<img class="' + cls + '" src="' + P.esc(p.image) + '" alt="' + P.esc(p.imageAlt || '') + '"' +
      (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async" width="1280" height="720">' : '';
  }

  /* Card used in the grid and for related posts */
  function card(p) {
    return '<article class="blog-card">' +
      '<a class="blog-card__media" href="' + postUrl(p) + '" tabindex="-1" aria-hidden="true">' + img(p, 'blog-card__img') + badge(p) + '</a>' +
      '<div class="blog-card__body">' +
        '<p class="blog-meta">' + meta(p) + '</p>' +
        '<h3 class="blog-card__title"><a href="' + postUrl(p) + '">' + P.esc(p.title) + '</a></h3>' +
        '<p class="blog-card__excerpt">' + P.esc(p.excerpt) + '</p>' +
        '<span class="blog-card__more" aria-hidden="true">Read article ' + ARROW + '</span>' +
      '</div>' +
    '</article>';
  }

  /* ======================= news.html ======================= */
  var grid = document.getElementById('blog-grid');
  if (grid) {
    var featuredEl = document.getElementById('blog-featured');
    var chipsEl = document.getElementById('blog-chips');
    var search = document.getElementById('blog-search');
    var countEl = document.getElementById('blog-count');
    var moreBtn = document.getElementById('blog-more');
    var all = [], state = { cat: '', q: '', shown: PAGE_SIZE };

    var syncUrl = function () {
      var url = new URL(location.href);
      ['category', 'q'].forEach(function (k) { url.searchParams.delete(k); });
      if (state.cat) url.searchParams.set('category', state.cat);
      if (state.q) url.searchParams.set('q', state.q);
      history.replaceState(null, '', url);
    };

    var render = function () {
      var q = state.q.toLowerCase();
      var filtered = all.filter(function (p) {
        return (!state.cat || p.category === state.cat) &&
          (!q || (p.title + ' ' + p.excerpt + ' ' + blocks(p).join(' ')).toLowerCase().indexOf(q) !== -1);
      });
      // Featured story only on the unfiltered view; otherwise everything goes in the grid
      var showFeatured = !state.cat && !state.q && filtered.length > 0;
      featuredEl.hidden = !showFeatured;
      if (showFeatured) {
        var f = filtered[0];
        featuredEl.innerHTML =
          '<a class="blog-featured__media" href="' + postUrl(f) + '" tabindex="-1" aria-hidden="true">' + img(f, 'blog-featured__img', true) + '</a>' +
          '<div class="blog-featured__body">' +
            '<p class="blog-featured__kicker">Latest ' + badge(f) + '</p>' +
            '<h2 class="blog-featured__title"><a href="' + postUrl(f) + '">' + P.esc(f.title) + '</a></h2>' +
            '<p class="blog-featured__excerpt">' + P.esc(f.excerpt) + '</p>' +
            '<p class="blog-meta">' + meta(f) + '</p>' +
            '<a class="btn btn--primary" href="' + postUrl(f) + '">Read the full story ' + ARROW + '</a>' +
          '</div>';
        filtered = filtered.slice(1);
      }
      var page = filtered.slice(0, state.shown);
      grid.innerHTML = page.length ? page.map(card).join('') :
        (showFeatured ? '' : '<p class="empty" style="grid-column:1/-1">No posts match' + (state.q ? ' “' + P.esc(state.q) + '”' : '') +
          '. <a href="news.html">See all news &amp; events</a>.</p>');
      grid.setAttribute('aria-busy', 'false');
      moreBtn.hidden = filtered.length <= state.shown;
      var total = filtered.length + (showFeatured ? 1 : 0);
      countEl.textContent = total + (total === 1 ? ' article' : ' articles');
      chipsEl.querySelectorAll('[data-filter]').forEach(function (c) {
        c.setAttribute('aria-pressed', String(c.getAttribute('data-filter') === state.cat));
      });
      syncUrl();
    };

    var buildChips = function () {
      var counts = { '': all.length };
      all.forEach(function (p) { counts[p.category] = (counts[p.category] || 0) + 1; });
      var html = '<button class="chip" type="button" data-filter="">All <span class="chip__count">' + counts[''] + '</span></button>';
      Object.keys(CATS).forEach(function (k) {
        if (counts[k]) html += '<button class="chip" type="button" data-filter="' + k + '">' + CATS[k].plural + ' <span class="chip__count">' + counts[k] + '</span></button>';
      });
      chipsEl.innerHTML = html;
      chipsEl.addEventListener('click', function (e) {
        var c = e.target.closest('[data-filter]');
        if (!c) return;
        state.cat = c.getAttribute('data-filter'); state.shown = PAGE_SIZE; render();
      });
    };

    var params = new URLSearchParams(location.search);
    state.cat = CATS[params.get('category')] ? params.get('category') : '';
    state.q = params.get('q') || '';
    search.value = state.q;
    var t;
    search.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { state.q = search.value.trim(); state.shown = PAGE_SIZE; render(); }, 150);
    });
    moreBtn.addEventListener('click', function () { state.shown += PAGE_SIZE; render(); });

    P.getJSON('data/news.json').then(function (data) {
      all = sorted(data.posts);
      buildChips();
      render();
    }).catch(function (err) {
      console.error(err);
      grid.setAttribute('aria-busy', 'false');
      grid.innerHTML = '<p class="empty" style="grid-column:1/-1">News could not be loaded right now. Please try again later.</p>';
    });
  }

  /* ======================= news-post.html ======================= */
  var article = document.getElementById('post-article');
  if (article) {
    var id = new URLSearchParams(location.search).get('id');
    var $ = function (s) { return document.getElementById(s); };

    /* Body blocks → HTML: '## ' heading, '- ' bullets (grouped), '![caption](path)' image, else paragraph */
    var bodyHtml = function (p) {
      var out = '', inList = false;
      blocks(p).forEach(function (b) {
        b = String(b).trim();
        if (!b) return;
        if (b.indexOf('- ') === 0) {
          if (!inList) { out += '<ul>'; inList = true; }
          out += '<li>' + P.esc(b.slice(2)) + '</li>';
          return;
        }
        if (inList) { out += '</ul>'; inList = false; }
        var img = /^!\[(.*)\]\((\S+)\)$/.exec(b);
        if (img) {
          out += '<figure class="post-inline-figure"><img src="' + P.esc(img[2]) + '" alt="' + P.esc(img[1]) + '" loading="lazy"><figcaption>' + P.esc(img[1]) + '</figcaption></figure>';
          return;
        }
        out += b.indexOf('## ') === 0 ? '<h2>' + P.esc(b.slice(3)) + '</h2>' : '<p>' + P.esc(b) + '</p>';
      });
      return out + (inList ? '</ul>' : '');
    };

    var notFound = function () {
      document.title = 'Post not found | PATO';
      $('post-title').textContent = 'Post not found';
      $('post-crumb').textContent = 'Not found';
      $('post-meta').innerHTML = '';
      article.innerHTML = '<div class="empty">We couldn’t find that post. It may have been moved. <a href="news.html">See all news &amp; events</a>.</div>';
      article.setAttribute('aria-busy', 'false');
      $('post-aside').hidden = true;
    };

    P.getJSON('data/news.json').then(function (data) {
      var posts = sorted(data.posts);
      var i = -1;
      posts.forEach(function (p, k) { if (p.id === id) i = k; });
      if (i < 0) return notFound();
      var p = posts[i];
      var url = location.href;
      var share = P.shareLinks(url, p.title);

      document.title = p.title + ' | PATO';
      var md = document.querySelector('meta[name="description"]');
      if (md) md.setAttribute('content', p.excerpt);
      $('post-crumb').textContent = p.title;
      $('post-badge').innerHTML = badge(p);
      $('post-title').textContent = p.title;
      $('post-meta').innerHTML =
        '<span class="post-author"><img src="images/pato-favicon.png" alt="" width="36" height="36"><span><strong>PATO Secretariat</strong><span>Islamabad</span></span></span>' +
        '<span class="blog-meta">' + meta(p) + '</span>';

      var prev = posts[i + 1], next = posts[i - 1]; // older / newer
      article.innerHTML =
        (p.image ? '<figure class="post-figure">' + img(p, 'post-figure__img', true) + (p.imageAlt ? '<figcaption>' + P.esc(p.imageAlt) + '</figcaption>' : '') + '</figure>' : '') +
        '<p class="post-lead">' + P.esc(p.excerpt) + '</p>' +
        '<div class="post-body prose">' + bodyHtml(p) + '</div>' +
        '<div class="post-share"><span>Share this article</span>' +
          '<a class="share__btn share__btn--wa" href="' + share.whatsapp + '" target="_blank" rel="noopener" aria-label="Share on WhatsApp">' + P.ICONS.wa + '</a>' +
          '<a class="share__btn share__btn--fb" href="' + share.facebook + '" target="_blank" rel="noopener" aria-label="Share on Facebook">' + P.ICONS.fb + '</a>' +
          '<button class="share__btn" type="button" id="copy-link" aria-label="Copy link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg></button>' +
          '<span class="post-share__msg" id="copy-msg" role="status" aria-live="polite"></span>' +
        '</div>' +
        '<nav class="post-nav" aria-label="More articles">' +
          (prev ? '<a class="post-nav__link" href="' + postUrl(prev) + '"><span>← Previous</span><strong>' + P.esc(prev.title) + '</strong></a>' : '<span></span>') +
          (next ? '<a class="post-nav__link post-nav__link--next" href="' + postUrl(next) + '"><span>Next →</span><strong>' + P.esc(next.title) + '</strong></a>' : '<span></span>') +
        '</nav>';
      article.setAttribute('aria-busy', 'false');

      var copy = $('copy-link');
      copy.addEventListener('click', function () {
        (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () {
          $('copy-msg').textContent = 'Link copied';
        }, function () { $('copy-msg').textContent = url; });
      });

      // Sidebar: recent posts + categories
      $('post-recent').innerHTML = posts.filter(function (x) { return x.id !== p.id; }).slice(0, 4).map(function (x) {
        return '<li><a href="' + postUrl(x) + '">' + (x.image ? '<img src="' + P.esc(x.image) + '" alt="" loading="lazy" width="96" height="72">' : '') +
          '<span><strong>' + P.esc(x.title) + '</strong><time datetime="' + P.esc(x.date) + '">' + P.formatDate(x.date) + '</time></span></a></li>';
      }).join('');
      var counts = {};
      posts.forEach(function (x) { counts[x.category] = (counts[x.category] || 0) + 1; });
      $('post-cats').innerHTML = Object.keys(CATS).filter(function (k) { return counts[k]; }).map(function (k) {
        return '<li><a href="news.html?category=' + k + '">' + CATS[k].plural + '<span>' + counts[k] + '</span></a></li>';
      }).join('');

      // Related: same category first, then most recent
      var others = posts.filter(function (x) { return x.id !== p.id; });
      var related = others.filter(function (x) { return x.category === p.category; })
        .concat(others.filter(function (x) { return x.category !== p.category; })).slice(0, 3);
      if (related.length) {
        $('related-grid').innerHTML = related.map(card).join('');
        $('related').hidden = false;
      }
    }).catch(function (err) {
      console.error(err);
      notFound();
    });
  }
})();
