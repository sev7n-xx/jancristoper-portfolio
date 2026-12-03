/* ==========================================================================
   SERVICES: builds the service rows and toolkit from js/services-data.js
   and fades them in once, softly, as they scroll into view.
   ========================================================================== */

(function () {
  'use strict';

  var list = document.querySelector('[data-services-list]');
  var toolkit = document.querySelector('[data-toolkit]');
  var services = window.SERVICES || [];
  var groups = window.TOOLKIT || [];

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  /* ------------------------------------------------------------- services */

  if (list) {
    services.forEach(function (s, i) {
      var li = el('li', 'service');
      li.setAttribute('data-services-reveal', '');
      li.style.setProperty('--d', i * 90 + 'ms');

      var link = el('a', 'service__link grid');
      link.href = s.url || '#contact';

      var num = el('span', 'service__number', pad(i + 1));
      num.setAttribute('aria-hidden', 'true');

      var nameWrap = el('span', 'service__name-wrap');
      nameWrap.appendChild(el('span', 'service__name', s.name));
      nameWrap.insertAdjacentHTML('beforeend', '<svg class="service__arrow" viewBox="0 0 40 16" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="M0 8h38M31 1l7 7-7 7"/></svg>');

      var desc = el('span', 'service__desc', s.description);

      link.appendChild(num);
      link.appendChild(nameWrap);
      link.appendChild(desc);
      li.appendChild(link);
      list.appendChild(li);
    });
  }

  /* -------------------------------------------------------------- toolkit */

  if (toolkit) {
    groups.forEach(function (g, i) {
      var col = el('div', 'toolkit__group');
      col.setAttribute('data-services-reveal', '');
      col.style.setProperty('--d', i * 120 + 'ms');
      col.appendChild(el('h3', 'toolkit__title label', g.title));
      var ul = el('ul', 'toolkit__list');
      g.items.forEach(function (item) {
        ul.appendChild(el('li', 'toolkit__item', item));
      });
      col.appendChild(ul);
      toolkit.appendChild(col);
    });
  }

  /* ----------------------------------------------------------- fade on scroll */

  var items = document.querySelectorAll('[data-services-reveal]');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (n) { n.classList.add('is-in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.2 });
  items.forEach(function (n) { io.observe(n); });
})();
