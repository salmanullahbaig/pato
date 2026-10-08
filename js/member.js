/* ==========================================================================
   PATO — Member profile (member.html?id=<slug>)
   One template for every member: reads data/members.json and fills in the
   company's numbers and contact details.
   Depends on js/main.js (window.PATO helpers).
   ========================================================================== */
(function () {
  'use strict';
  var P = window.PATO;
  var box = document.getElementById('profile');
  if (!box) return;
  var titleEl = document.getElementById('profile-title');
  var leadEl = document.getElementById('profile-lead');
  var crumbEl = document.querySelector('[data-crumb]');
  var id = new URLSearchParams(location.search).get('id');

  var I = {
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c3 3.2 3 14.8 0 18"/><path d="M12 3c-3 3.2-3 14.8 0 18"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>'
  };
  function icon(name) {
    return '<span class="icon-tile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[name] + '</svg></span>';
  }
  function row(name, label, valueHtml) {
    return '<li>' + icon(name) + '<div><span class="contact-list__label">' + label + '</span><p class="contact-list__value">' + valueHtml + '</p></div></li>';
  }

  /* "0092-348-8448807" / "0347-5143635" / "+92-51-2745981" → "+923488448807" etc. for tel: links */
  function telHref(n) {
    var d = String(n).replace(/[^\d+]/g, '');
    if (d.indexOf('00') === 0) d = '+' + d.slice(2);
    else if (d.charAt(0) === '0') d = '+92' + d.slice(1);
    return 'tel:' + d;
  }
  function waDigits(n) {
    var d = String(n).replace(/\D/g, '');
    if (d.indexOf('00') === 0) d = d.slice(2);
    else if (d.charAt(0) === '0') d = '92' + d.slice(1);
    return d;
  }
  function webHref(u) { return /^https?:\/\//i.test(u) ? u : 'http://' + u; }
  function webLabel(u) { return u.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, ''); }
  function initials(name) {
    var w = name.replace(/\(.*?\)/g, '').split(/\s+/).filter(function (x) { return /^[A-Za-z]/.test(x); });
    return ((w[0] || '?')[0] + ((w[1] || '')[0] || '')).toUpperCase();
  }

  function setMeta(title, desc) {
    document.title = title + ' | PATO';
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', desc);
  }

  function notFound() {
    titleEl.textContent = 'Member not found';
    leadEl.textContent = 'We couldn’t find this company in the PATO member register.';
    if (crumbEl) crumbEl.textContent = 'Not found';
    setMeta('Member not found', 'This company was not found in the PATO member register.');
    box.innerHTML = '<div class="empty"><p><strong>No member matches this link.</strong></p>' +
      '<p style="margin-top:8px">The link may be out of date, or the company may no longer be listed. Search the <a href="members.html">member directory</a> or <a href="verify.html">verify a member</a> by number.</p></div>';
    box.setAttribute('aria-busy', 'false');
  }

  function render(m) {
    var place = [m.city, m.province !== m.city ? m.province : ''].filter(Boolean).join(', ');
    titleEl.textContent = m.name;
    leadEl.textContent = 'Licensed tour operator' + (place ? ' based in ' + place : '') + '. PATO member' + (m.patoNo ? ' no. ' + m.patoNo : '') + '.';
    if (crumbEl) crumbEl.textContent = m.name;
    setMeta(m.name, m.name + ' is a PATO member tour operator' + (place ? ' in ' + place : '') + '. Contact details, PATO number and DTS licence number.');

    var rows = [];
    if (m.contact) rows.push(row('user', 'Contact person', P.esc(m.contact) + (m.designation ? ', ' + P.esc(m.designation) : '')));
    if (m.address) rows.push(row('pin', 'Address', P.esc(m.address)));
    if (m.phones && m.phones.length) rows.push(row('phone', 'Phone', m.phones.map(function (n) {
      return '<a href="' + P.esc(telHref(n)) + '">' + P.esc(n) + '</a>';
    }).join('')));
    if (m.whatsapp) rows.push(row('chat', 'WhatsApp', '<a href="https://wa.me/' + waDigits(m.whatsapp) + '" target="_blank" rel="noopener">+' + waDigits(m.whatsapp) + '</a>'));
    if (m.emails && m.emails.length) rows.push(row('mail', 'Email', m.emails.map(function (e) {
      return '<a href="mailto:' + P.esc(e) + '">' + P.esc(e) + '</a>';
    }).join('')));
    if (m.website) rows.push(row('web', 'Website', '<a href="' + P.esc(webHref(m.website)) + '" target="_blank" rel="noopener nofollow">' + P.esc(webLabel(m.website)) + '</a>'));

    box.innerHTML =
      '<div class="profile">' +
        '<div class="panel">' +
          '<div class="profile__head" style="margin-bottom:8px">' +
            '<span class="profile__mono" aria-hidden="true">' + P.esc(initials(m.name)) + '</span>' +
            '<div><span class="badge badge--verified"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I.check + '</svg>Verified PATO member</span>' +
            '<h2 class="h3" style="margin-top:8px">Contact details</h2></div>' +
          '</div>' +
          (rows.length ? '<ul class="contact-list">' + rows.join('') + '</ul>' : '<p class="muted">No contact details listed. Contact the PATO secretariat for help reaching this member.</p>') +
        '</div>' +
        '<aside class="stack" style="--stack: var(--sp-4)">' +
          '<div class="panel panel--tint">' +
            '<h3>Membership</h3>' +
            '<dl class="facts">' +
              (m.patoNo ? '<dt>PATO reg. no.</dt><dd>' + P.esc(m.patoNo) + '</dd>' : '') +
              (m.licenceNo ? '<dt>DTS licence no.</dt><dd>' + P.esc(m.licenceNo) + '</dd>' : '') +
              (place ? '<dt>Based in</dt><dd>' + P.esc(place) + '</dd>' : '') +
            '</dl>' +
            '<div class="profile__actions">' +
              '<a class="btn btn--primary btn--block" href="verify.html?no=' + encodeURIComponent(m.licenceNo || m.patoNo || m.name) + '">Link to verification</a>' +
            '</div>' +
          '</div>' +
          '<p class="dir-note">PATO does not take bookings; your contract is with the member operator. Membership confirms a company is licensed and bound by PATO’s code of conduct. It is not a guarantee of an operator’s finances, so always book against a written contract.</p>' +
          '<p class="small"><a href="complaints.html">Report a problem with this listing</a></p>' +
        '</aside>' +
      '</div>';
    box.setAttribute('aria-busy', 'false');
  }

  if (!id) { notFound(); return; }
  P.getJSON('data/members.json').then(function (data) {
    var m = data.members.filter(function (x) { return x.id === id; })[0];
    if (m) render(m); else notFound();
  }).catch(function (err) {
    console.error(err);
    box.setAttribute('aria-busy', 'false');
    box.innerHTML = '<p class="empty">The member register could not be loaded. Please try again, or call the secretariat on <a href="tel:+92512745981">+92 51 2745981</a>.</p>';
  });
})();
