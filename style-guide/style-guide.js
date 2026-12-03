/* Style guide only: fills in the live values (real computed sizes at the current width). */
(function () {
  'use strict';

  function px(n) {
    return Math.round(n * 10) / 10 + 'px';
  }

  function update() {
    document.querySelectorAll('[data-live-size]').forEach(function (el) {
      var target = document.querySelector(el.getAttribute('data-live-size'));
      if (target) el.textContent = px(parseFloat(getComputedStyle(target).fontSize));
    });

    document.querySelectorAll('[data-live]').forEach(function (el) {
      var kind = el.getAttribute('data-live');
      if (kind === 'viewport') {
        el.textContent = px(document.documentElement.clientWidth);
      } else if (kind === 'container') {
        var c = document.querySelector('.container');
        var cs = getComputedStyle(c);
        el.textContent = px(c.getBoundingClientRect().width) + ' wide, ' + px(parseFloat(cs.paddingLeft)) + ' side padding';
      } else if (kind === 'section-space') {
        var s = document.querySelector('#colour');
        el.textContent = px(parseFloat(getComputedStyle(s).paddingTop));
      }
    });
  }

  update();
  window.addEventListener('resize', update);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);
})();
