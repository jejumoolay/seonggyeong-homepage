/* 성경철강농자재 — 스크롤 3D 등장 효과 & 카드 3D 기울기 */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 스크롤하면 입체적으로 나타나기 */
  var groups = [
    ['.sec-head', false], ['.stat', true], ['.product', true], ['.about-visual', false], ['.about-grid > div:last-child', false],
    ['.gallery figure', true], ['.service', true], ['.board', true], ['.info-item', true], ['.map', false], ['form', false]
  ];
  var items = [];
  groups.forEach(function (g) {
    document.querySelectorAll(g[0]).forEach(function (el, i) {
      el.classList.add('reveal');
      if (g[1]) el.style.setProperty('--d', (i % 4) * 0.09 + 's');
      items.push(el);
    });
  });
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  /* 마우스를 따라 기울어지는 카드 */
  if (reduce || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.querySelectorAll('.product, .service, .gallery figure, .board, .about-visual').forEach(function (el) {
    el.classList.add('tilt');
    var max = el.classList.contains('about-visual') ? 7 : 9;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      el.style.transition = 'transform .08s linear, box-shadow .2s';
      el.style.transform = 'perspective(900px) rotateX(' + (-py * max).toFixed(2) + 'deg) rotateY(' + (px * max * 1.2).toFixed(2) + 'deg) translateZ(14px)';
      el.style.setProperty('--gx', ((px + 0.5) * 100).toFixed(1) + '%');
      el.style.setProperty('--gy', ((py + 0.5) * 100).toFixed(1) + '%');
      el.classList.add('tilting');
    });
    el.addEventListener('pointerleave', function () {
      el.style.transition = 'transform .6s cubic-bezier(.2,.8,.2,1), box-shadow .3s';
      el.style.transform = '';
      el.classList.remove('tilting');
    });
  });
})();
