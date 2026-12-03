/* ==========================================================================
   TILT: 3D hover tilt on the project cards, and a little depth on the hero
   portrait. Pointer devices only; switched off for reduced motion.
   Cards are built later by work.js, so events are delegated on the grid.
   ========================================================================== */

(function () {
  'use strict';

  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!fine || calm) return;

  var MAX = 7; // degrees: kept small, this is a quiet site

  /* ------------------------------------------------------------ work cards */

  var grid = document.querySelector('[data-work-grid]');

  if (grid) {
    var active = null;

    function reset(media) {
      media.classList.remove('is-tilting');
      media.style.setProperty('--tilt-x', '0deg');
      media.style.setProperty('--tilt-y', '0deg');
      media.style.setProperty('--tilt-s', '1');
    }

    grid.addEventListener('pointermove', function (event) {
      var media = event.target.closest('.work-card__media');
      if (active && active !== media) reset(active);
      if (!media) { active = null; return; }
      active = media;

      if (!media.querySelector('.work-card__sheen')) {
        var sheen = document.createElement('span');
        sheen.className = 'work-card__sheen';
        sheen.setAttribute('aria-hidden', 'true');
        media.appendChild(sheen);
      }

      var r = media.getBoundingClientRect();
      var x = (event.clientX - r.left) / r.width;   // 0..1
      var y = (event.clientY - r.top) / r.height;   // 0..1
      media.classList.add('is-tilting');
      media.style.setProperty('--tilt-y', ((x - 0.5) * 2 * MAX).toFixed(2) + 'deg');
      media.style.setProperty('--tilt-x', ((0.5 - y) * 2 * MAX).toFixed(2) + 'deg');
      media.style.setProperty('--tilt-s', '1.015');
      media.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      media.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    });

    grid.addEventListener('pointerleave', function () {
      if (active) reset(active);
      active = null;
    });
  }

  /* ----------------------------------------------------------- hero portrait */

  var hero = document.querySelector('.hero');
  var portrait = document.querySelector('.hero__portrait site-portrait');

  if (hero && portrait) {
    hero.addEventListener('pointermove', function (event) {
      var r = hero.getBoundingClientRect();
      var nx = (event.clientX - r.left) / r.width - 0.5;
      var ny = (event.clientY - r.top) / r.height - 0.5;
      portrait.style.setProperty('--p-y', (nx * 8).toFixed(2) + 'deg');
      portrait.style.setProperty('--p-x', (-ny * 6).toFixed(2) + 'deg');
    });
    hero.addEventListener('pointerleave', function () {
      portrait.style.setProperty('--p-y', '0deg');
      portrait.style.setProperty('--p-x', '0deg');
    });
  }
})();
