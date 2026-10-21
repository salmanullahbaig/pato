/* ==========================================================================
   PATO — Member directory (members.html)
   Reads data/members.json and filters it in the browser: search, region,
   city, sort. Filters live in the URL (?q=&region=&city=&sort=) so results
   can be shared, and the homepage hero search lands here pre-filtered.
   Depends on js/main.js (window.PATO helpers).
   ========================================================================== */
(function () {
  'use strict';
  var P = window.PATO;
  var PAGE = 24;

  var form = document.getElementById('dir-form');
  if (!form) return;
  var qEl = document.getElementById('dir-q');
  var regionEl = document.getElementById('dir-region');
  var cityEl = document.getElementById('dir-city');
  var sortEl = document.getElementById('dir-sort');
  var chips = document.getElementById('dir-chips');
  var grid = document.getElementById('dir-grid');
  var countEl = document.getElementById('dir-count');
  var clearBtn = document.getElementById('dir-clear');
  var moreBtn = document.getElementById('dir-more');

  var PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';

  var members = [], shown = PAGE;

  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, ''); }

  function countBy(list, key) {
    var c = {};
    list.forEach(function (m) { if (m[key]) c[m[key]] = (c[m[key]] || 0) + 1; });
    return c;
  }

  function fillSelect(select, counts, allLabel, value) {
    var keys = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b); });
    select.innerHTML = '<option value="">' + allLabel + '</option>' + keys.map(function (k) {
      return '<option value="' + P.esc(k) + '">' + P.esc(k) + ' (' + counts[k] + ')</option>';
    }).join('');
    select.value = keys.indexOf(value) !== -1 ? value : '';
  }

  /* City list follows the chosen region, so you can't pick an empty combination. */
  function refreshCities() {
    var pool = regionEl.value ? members.filter(function (m) { return m.province === regionEl.value; }) : members;
    fillSelect(cityEl, countBy(pool, 'city'), 'All cities', cityEl.value);
  }

  function renderChips() {
    var counts = countBy(members, 'province');
    var keys = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    chips.innerHTML = ['<button class="chip" type="button" data-region="" aria-pressed="' + (!regionEl.value) + '">All<span>' + members.length + '</span></button>']
      .concat(keys.map(function (k) {
        return '<button class="chip" type="button" data-region="' + P.esc(k) + '" aria-pressed="' + (regionEl.value === k) + '">' + P.esc(k) + '<span>' + counts[k] + '</span></button>';
      })).join('');
  }

  function matches(m, q) {
    if (!q) return true;
    var digits = q.replace(/^pato/, '');
    if (/^\d+$/.test(digits) && m.patoNo === +digits) return true;
    var hay = norm(m.name) + ' ' + norm(m.city) + ' ' + norm(m.licenceNo) + ' ' + norm(m.contact) + ' ' +
              (m.keywords || []).map(norm).join(' ');
    // "and" / "&" are skipped so "Treks and Tours" also finds "Treks & Tours"
    return q.split(/\s+/).map(norm).filter(function (w) { return w && w !== 'and'; })
      .every(function (w) { return hay.indexOf(w) !== -1; });
  }

  function filtered() {
    var q = qEl.value.trim().toLowerCase();
    var list = members.filter(function (m) {
      return (!regionEl.value || m.province === regionEl.value) &&
             (!cityEl.value || m.city === cityEl.value) &&
             matches(m, q);
    });
    var sort = sortEl.value;
    list.sort(function (a, b) {
      if (sort === 'no') return (a.patoNo || 9999) - (b.patoNo || 9999);
      var c = a.name.localeCompare(b.name);
      return sort === 'za' ? -c : c;
    });
    return list;
  }

  function initials(name) {
    var w = name.replace(/\(.*?\)/g, '').split(/\s+/).filter(function (x) { return /^[A-Za-z]/.test(x); });
    return ((w[0] || '?')[0] + ((w[1] || '')[0] || '')).toUpperCase();
  }

  function card(m) {
    var place = [m.city, m.province !== m.city ? m.province : ''].filter(Boolean).join(', ');
    return '<li class="card card--hover member-card"><div class="card__body">' +
      '<div class="member-card__top"><span class="member-card__mono" aria-hidden="true">' + P.esc(initials(m.name)) + '</span>' +
      '<div><h2 class="card__title"><a href="members/' + encodeURIComponent(m.id) + '.html">' + P.esc(m.name) + '</a></h2>' +
      (place ? '<p class="member-card__place">' + PIN + P.esc(place) + '</p>' : '') + '</div></div>' +
      '<div class="member-card__ids">' +
        (m.patoNo ? '<span class="badge">PATO no. ' + P.esc(m.patoNo) + '</span>' : '') +
        (m.licenceNo ? '<span class="badge badge--neutral">Licence ' + P.esc(m.licenceNo) + '</span>' : '') +
      '</div></div></li>';
  }

  function syncUrl() {
    var params = new URLSearchParams();
    if (qEl.value.trim()) params.set('q', qEl.value.trim());
    if (regionEl.value) params.set('region', regionEl.value);
    if (cityEl.value) params.set('city', cityEl.value);
    if (sortEl.value !== 'az') params.set('sort', sortEl.value);
    var qs = params.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
  }

  function render() {
    var list = filtered();
    grid.innerHTML = list.length ? list.slice(0, shown).map(card).join('') :
      '<li class="empty" style="grid-column:1/-1">No members match these filters. Try a different spelling, or <button class="dir-clear" type="button" data-clear>clear all filters</button>.</li>';
    grid.setAttribute('aria-busy', 'false');
    var active = qEl.value.trim() || regionEl.value || cityEl.value;
    countEl.innerHTML = active
      ? '<strong>' + list.length + '</strong> of ' + members.length + ' members match'
      : '<strong>' + members.length + '</strong> PATO member companies';
    clearBtn.hidden = !active;
    moreBtn.hidden = list.length <= shown;
    moreBtn.textContent = 'Show more (' + (list.length - shown) + ' remaining)';
    renderChips();
    syncUrl();
  }

  function reset() { shown = PAGE; render(); }

  function clearAll() {
    qEl.value = ''; regionEl.value = ''; sortEl.value = 'az';
    refreshCities(); cityEl.value = '';
    reset(); qEl.focus();
  }

  P.getJSON('data/members.json').then(function (data) {
    members = data.members;
    var params = new URLSearchParams(location.search);
    qEl.value = params.get('q') || '';
    fillSelect(regionEl, countBy(members, 'province'), 'All regions', params.get('region') || '');
    cityEl.value = '';
    refreshCities();
    var city = params.get('city') || '';
    if (city && !regionEl.value) {               // a city alone also selects its region
      var hit = members.filter(function (m) { return m.city === city; })[0];
      if (hit) { regionEl.value = hit.province; refreshCities(); }
    }
    cityEl.value = city;
    if (cityEl.value !== city) cityEl.value = '';
    sortEl.value = ['az', 'za', 'no'].indexOf(params.get('sort')) !== -1 ? params.get('sort') : 'az';
    render();
  }).catch(function (err) {
    console.error(err);
    grid.setAttribute('aria-busy', 'false');
    countEl.textContent = '';
    grid.innerHTML = '<li class="empty" style="grid-column:1/-1">The member register could not be loaded. Please try again, or call the secretariat on <a href="tel:+92512745981">+92 51 2745981</a>.</li>';
  });

  var timer;
  qEl.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(reset, 150); });
  regionEl.addEventListener('change', function () { refreshCities(); reset(); });
  cityEl.addEventListener('change', reset);
  sortEl.addEventListener('change', reset);
  form.addEventListener('submit', function (e) { e.preventDefault(); reset(); });
  clearBtn.addEventListener('click', clearAll);
  grid.addEventListener('click', function (e) { if (e.target.closest('[data-clear]')) clearAll(); });
  chips.addEventListener('click', function (e) {
    var b = e.target.closest('[data-region]');
    if (!b) return;
    regionEl.value = b.getAttribute('data-region');
    refreshCities(); reset();
  });
  moreBtn.addEventListener('click', function () {
    var first = shown;
    shown += PAGE; render();
    var next = grid.children[first] && grid.children[first].querySelector('a');
    if (next) next.focus();
  });
})();
