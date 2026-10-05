/* ==========================================================================
   PATO — Verify a member (homepage panel + verify.html)
   Looks up data/members.json by PATO registration no., DTS licence no. or
   company name. Works on any page with #verify-form, #verify-input,
   #verify-result and #verify-error. On verify.html, ?no= runs a lookup on load
   so results can be shared as a link.
   Depends on js/main.js (window.PATO helpers).
   ========================================================================== */
(function () {
  'use strict';
  var P = window.PATO;
  var form = document.getElementById('verify-form');
  if (!form) return;
  var input = document.getElementById('verify-input');
  var result = document.getElementById('verify-result');
  var error = document.getElementById('verify-error');

  var ICON = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    cross: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>'
  };

  /* Normalise so "pato 93", "PATO-0093", "93", "id 1623" and "ID-1623" all match. */
  function norm(s) { return String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function patoDigits(s) { var m = norm(s).match(/^(?:PATO(?:NO)?)?0*(\d{1,4})$/); return m ? +m[1] : null; }

  function findMembers(members, query) {
    var q = norm(query), d = patoDigits(query);
    if (d !== null) {
      var byNo = members.filter(function (m) { return m.patoNo === d; });
      if (byNo.length) return byNo;
    }
    var byLicence = members.filter(function (m) {
      var l = norm(m.licenceNo);
      return l && (l === q || l.replace(/^ID/, '') === q.replace(/^ID/, ''));
    });
    if (byLicence.length) return byLicence;
    var words = String(query).toLowerCase().split(/\s+/).filter(function (w) { return w.length > 1; });
    if (!words.length) return [];
    return members.filter(function (m) {
      var n = m.name.toLowerCase();
      return words.every(function (w) { return n.indexOf(w) !== -1; });
    }).slice(0, 6);
  }

  function details(m) {
    return '<dl>' +
      '<dt>Company</dt><dd>' + P.esc(m.name) + '</dd>' +
      (m.patoNo ? '<dt>PATO reg. no.</dt><dd>' + P.esc(m.patoNo) + '</dd>' : '') +
      (m.licenceNo ? '<dt>DTS licence no.</dt><dd>' + P.esc(m.licenceNo) + '</dd>' : '') +
      (m.city ? '<dt>Based in</dt><dd>' + P.esc(m.city) + (m.province && m.province !== m.city ? ', ' + P.esc(m.province) : '') + '</dd>' : '') +
    '</dl>' +
    '<div class="actions"><a href="member.html?id=' + encodeURIComponent(m.id) + '">View contact details</a></div>';
  }

  function show(kind, icon, html) {
    result.className = 'verify-result verify-result--' + kind;
    result.innerHTML = '<span class="verify-result__icon">' + ICON[icon] + '</span><div>' + html + '</div>';
  }

  function verify(query) {
    error.hidden = true;
    input.removeAttribute('aria-invalid');
    if (norm(query).length < 2) {
      error.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      result.className = 'verify-result'; result.innerHTML = '';
      return;
    }
    P.getJSON('data/members.json').then(function (data) {
      var found = findMembers(data.members, query);
      var updated = P.formatDate(data.updated, { day: 'numeric', month: 'long', year: 'numeric' });
      if (found.length === 1) {
        show('ok', 'check',
          '<p class="verify-result__title">Listed in the PATO member register</p>' + details(found[0]) +
          '<p class="small muted" style="margin-top:10px">Register updated ' + updated + '. For a written confirmation, contact the secretariat.</p>');
      } else if (found.length > 1) {
        show('ok', 'check',
          '<p class="verify-result__title">' + found.length + ' members match “' + P.esc(query.trim()) + '”</p>' +
          found.map(function (m) { return '<div class="verify-result__item">' + details(m) + '</div>'; }).join('') +
          '<p class="small muted" style="margin-top:10px">Check the licence number to be sure you have the right company.</p>');
      } else {
        show('bad', 'cross',
          '<p class="verify-result__title">No PATO member found for “' + P.esc(query.trim()) + '”</p>' +
          '<p class="small" style="margin-top:8px">Check the spelling or number and try again. If a company claims to be a PATO member but doesn’t appear here, please tell the secretariat.</p>' +
          '<div class="actions"><a href="members.html">Browse the member directory</a><a href="complaints.html">Report a false claim</a></div>');
      }
    }).catch(function (err) {
      console.error(err);
      show('bad', 'cross', '<p class="verify-result__title">The register could not be loaded</p><p class="small" style="margin-top:8px">Please try again in a moment, or call the secretariat on +92 51 2745981.</p>');
    });
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); verify(input.value); });
  document.querySelectorAll('[data-verify-example]').forEach(function (btn) {
    btn.addEventListener('click', function () { input.value = btn.getAttribute('data-verify-example'); verify(input.value); });
  });

  var preset = new URLSearchParams(location.search).get('no');
  if (preset) { input.value = preset; verify(preset); }
})();
