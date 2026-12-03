/* ==========================================================================
   HERO
   - starts the entry animation once the display fonts are ready (so the
     heading never reflows mid-reveal)
   - the live local time
   ========================================================================== */

(function () {
  'use strict';

  var SITE = window.SITE || {};
  var hero = document.querySelector('.hero');
  if (!hero) return;

  /* -------------------------------------------------------- entry animation */

  var started = false;

  function start() {
    if (started) return;
    started = true;
    // two frames, so the hidden start state has been painted before it transitions
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        hero.classList.add('is-in');
      });
    });
  }

  if (document.fonts && document.fonts.load) {
    var ready = Promise.all([
      document.fonts.load('300 64px "Cormorant Garamond"'),
      document.fonts.load('italic 300 64px "Cormorant Garamond"'),
      document.fonts.load('400 16px "Inter"')
    ]);
    // never hold the page back for more than a moment
    Promise.race([ready, new Promise(function (resolve) { setTimeout(resolve, 1500); })]).then(start, start);
  } else {
    start();
  }

  /* -------------------------------------------------------------- local time */

  var time = hero.querySelector('[data-clock]');
  var place = hero.querySelector('[data-clock-place]');
  if (!time) return;

  if (place) place.textContent = SITE.city || SITE.country || '';

  var formatter;
  try {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: SITE.timeZone || undefined,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  } catch (error) {
    formatter = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  }

  function tick() {
    var now = new Date();
    time.textContent = formatter.format(now);
    time.setAttribute('datetime', now.toISOString());
  }

  tick();
  window.setInterval(tick, 15000);
})();
