/* ==========================================================================
   PATO — "On this page" side navigation
   Marks the link for the section currently in view (.aside-nav a.is-active).
   Works on any page with .aside-nav links pointing at #section ids.
   ========================================================================== */
(function () {
  'use strict';
  var links = Array.prototype.slice.call(document.querySelectorAll('.aside-nav a[href^="#"]'));
  if (!links.length || !('IntersectionObserver' in window)) return;
  var byId = {};
  links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
  var visible = {};
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
    var first = links.filter(function (a) { return visible[a.getAttribute('href').slice(1)]; })[0];
    if (!first) return;
    links.forEach(function (a) { a.classList.toggle('is-active', a === first); });
  }, { rootMargin: '-20% 0px -60% 0px' });
  Object.keys(byId).forEach(function (id) {
    var el = document.getElementById(id);
    if (el) observer.observe(el);
  });
})();
