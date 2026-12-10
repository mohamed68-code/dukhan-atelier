(function () {
  'use strict';

  var hdr = document.getElementById('hdr');
  var bar = document.getElementById('bar');
  var hero = document.getElementById('hero');

  function onScroll() {
    var y = window.scrollY || 0;
    if (hdr) hdr.classList.toggle('is-stuck', y > 40);
    if (bar && hero) {
      var h = hero.offsetHeight || 1;
      var p = Math.min(Math.max(y / (h * 0.9), 0), 1);
      bar.style.width = (p * 100).toFixed(2) + '%';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ظهور تدريجي عند التمرير
  var items = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  // تنبيه العرض التجريبي
  var toast = document.getElementById('toast');
  var timer = null;
  function showToast() {
    if (!toast) return;
    toast.classList.add('is-on');
    clearTimeout(timer);
    timer = setTimeout(function () { toast.classList.remove('is-on'); }, 3600);
  }
  document.querySelectorAll('.js-demo').forEach(function (el) {
    el.addEventListener('click', function (e) {
      if (el.tagName === 'BUTTON') e.preventDefault();
      showToast();
    });
  });

  // تنقّل سلس مع مراعاة الهيدر
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      var top = target.getBoundingClientRect().top + window.scrollY - 64;
      window.scrollTo({ top: top, behavior: 'smooth' });
    });
  });
})();
