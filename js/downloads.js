/* ==========================================================================
   PATO — Downloads (circulars.html)
   Renders data/circulars.json: a featured card (the annual magazine) and a
   list of documents and reference pages.
   Depends on js/main.js (window.PATO helpers).
   ========================================================================== */
(function () {
  'use strict';
  var P = window.PATO;
  var root = document.getElementById('downloads');
  if (!root) return;

  var ICON = {
    pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>',
    page: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h10M7 17h6"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  };

  function featured(f) {
    return '<article class="dl-feature">' +
      '<picture class="dl-feature__cover"><source type="image/webp" srcset="' + P.esc(f.cover) + '.webp"><img src="' + P.esc(f.cover) + '.jpg" alt="' + P.esc(f.coverAlt) + '" width="1020" height="720"></picture>' +
      '<div class="dl-feature__body">' +
        '<p class="eyebrow">Featured download</p>' +
        '<h2 class="h2">' + P.esc(f.title) + '</h2>' +
        '<p class="lead">' + P.esc(f.description) + '</p>' +
        '<p class="small muted">PDF · ' + P.esc(f.size) + (f.pages ? ' · ' + f.pages + ' pages' : '') + '</p>' +
        '<div class="dl-feature__ctas">' +
          '<a class="btn btn--primary" href="' + P.esc(f.file) + '" download>' + ICON.download + ' Download PDF</a>' +
          '<a class="btn btn--outline" href="' + P.esc(f.file) + '" target="_blank" rel="noopener">Open in browser</a>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function item(d) {
    var isPdf = d.type === 'pdf';
    var href = P.esc(isPdf ? d.file : d.url);
    return '<li class="dl-item">' +
      '<span class="icon-tile">' + (isPdf ? ICON.pdf : ICON.page) + '</span>' +
      '<div class="dl-item__body">' +
        '<p class="dl-item__meta">' + P.esc(d.topic || '') + (d.date ? ' · <time datetime="' + P.esc(d.date) + '">' + P.formatDate(d.date) + '</time>' : '') + '</p>' +
        '<h3><a href="' + href + '"' + (isPdf ? ' download' : '') + '>' + P.esc(d.title) + '</a></h3>' +
        '<p>' + P.esc(d.description) + '</p>' +
      '</div>' +
      '<span class="dl-item__action" aria-hidden="true">' + (isPdf ? 'PDF · ' + P.esc(d.size || '') + ' ' + ICON.download : 'View ' + ICON.arrow) + '</span>' +
    '</li>';
  }

  P.getJSON('data/circulars.json').then(function (data) {
    root.innerHTML = (data.featured ? featured(data.featured) : '') +
      '<h2 class="h3 dl-heading">Documents &amp; reference</h2>' +
      '<ul class="dl-list">' + data.items.map(item).join('') + '</ul>';
    root.setAttribute('aria-busy', 'false');
  }).catch(function (err) {
    console.error(err);
    root.setAttribute('aria-busy', 'false');
    root.innerHTML = '<p class="empty">Downloads could not be loaded. <a href="downloads/pato-annual-magazine-2025.pdf">Download the Annual Magazine 2025 (PDF)</a>.</p>';
  });
})();
