/* ==========================================================================
   ABOUT
   - fades the section in once it scrolls into view
   - counts each stat up softly, one time
   Without JavaScript (or with reduced motion) the final numbers just show.
   ========================================================================== */

(function () {
  'use strict';

  var about = document.querySelector('.about');
  if (!about) return;

  // "Projects built" and "Tools in my stack" follow the data files, so they never go stale.
  function syncCount(selector, total) {
    var node = about.querySelector(selector);
    if (!node || !total) return;
    node.setAttribute('data-count', total);
    var width = parseInt(node.getAttribute('data-pad'), 10) || 0;
    var s = String(total);
    while (s.length < width) s = '0' + s;
    node.textContent = s;
  }
  syncCount('[data-projects-count]', (window.PROJECTS || []).length);
  // "Tools in my stack" counts the Languages and Tools columns together
  var toolTotal = (window.TOOLKIT || []).reduce(function (sum, g) {
    return sum + (g.title === 'Languages' || g.title === 'Tools' ? (g.items || []).length : 0);
  }, 0);
  syncCount('[data-tools-count]', toolTotal);

  var numbers = about.querySelectorAll('[data-count]');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DURATION = 1600;

  function pad(value, width) {
    var s = String(value);
    while (s.length < width) s = '0' + s;
    return s;
  }

  function render(el, value) {
    var width = parseInt(el.getAttribute('data-pad'), 10) || 0;
    el.textContent = pad(value, width) + (el.getAttribute('data-suffix') || '');
  }

  function easeOut(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function countUp(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    if (reduce) {
      render(el, target);
      return;
    }
    var startTime = null;
    function frame(now) {
      if (startTime === null) startTime = now;
      var t = Math.min((now - startTime) / DURATION, 1);
      render(el, Math.round(target * easeOut(t)));
      if (t < 1) window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  function play() {
    about.classList.add('is-in');
    numbers.forEach(countUp);
  }

  // Start every number at zero so the count has somewhere to climb from.
  if (!reduce) numbers.forEach(function (el) { render(el, 0); });

  if (!('IntersectionObserver' in window)) {
    play();
    return;
  }

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          observer.disconnect();
          play();
        }
      });
    },
    { threshold: 0.25 }
  );
  observer.observe(about);
})();
