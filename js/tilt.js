/* ==========================================================================
   TILT: 3D hover tilt on the project cards. Pointer devices only; switched off for reduced motion.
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
})();
