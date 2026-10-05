/* ==========================================================================
   PATO — Tourism calendar (events.html)
   Highlights the current month and marks it in the month jump-bar.
   ========================================================================== */
(function () {
  'use strict';
  var names = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  var now = names[new Date().getMonth()];
  var section = document.querySelector('.month[data-month="' + now + '"]');
  if (section) {
    section.classList.add('month--current');
    var title = section.querySelector('.month__title');
    if (title) title.insertAdjacentHTML('beforeend', ' <span class="badge badge--verified">This month</span>');
  }
  var link = document.querySelector('.month-nav a[data-month="' + now + '"]');
  if (link) { link.classList.add('is-current'); link.setAttribute('aria-label', link.textContent + ' (this month)'); }
})();
