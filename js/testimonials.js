/* ==========================================================================
   TESTIMONIALS: builds the slides and the 01 02 03 numbers from
   js/testimonials-data.js, then runs the carousel.

   - cross-fades to the next quote every 8 seconds (change data-interval in
     index.html to alter it)
   - pauses while the mouse is over the section, while keyboard focus is
     inside it, and while the browser tab is hidden
   - the numbers are real buttons, so Tab and Enter work; Left and Right
     arrow keys move between quotes
   - swipe left or right on a touch screen
   - with reduced motion switched on, it never advances by itself
   - the whole section stays hidden until js/testimonials-data.js has an entry
   ========================================================================== */

(function () {
  'use strict';

  var section = document.querySelector('[data-testimonials]');
  if (!section) return;

  var stage = section.querySelector('[data-testimonials-stage]');
  var numbers = section.querySelector('[data-testimonials-nav]');
  // Only entries that really have words and a name are used.
  var items = (window.TESTIMONIALS || []).filter(function (t) {
    return t && t.quote && t.name;
  });

  // No real testimonials yet: the section stays hidden (see index.html).
  if (!stage || !numbers || items.length === 0) return;
  section.hidden = false;

  var INTERVAL = parseInt(section.getAttribute('data-interval'), 10) || 8000;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var slides = [];
  var buttons = [];
  var current = 0;
  var timer = null;

  // the three reasons the carousel may be paused
  var hovering = false;
  var keyboardInside = false;

  /* ------------------------------------------------------------ helpers */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  // 1 -> "01", 12 -> "12"
  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  /* -------------------------------------------------------------- build */

  items.forEach(function (item, i) {
    var count = i + 1 + ' of ' + items.length;

    // one slide: the quote, then who said it
    var slide = el('figure', 'testimonial');
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', 'slide');
    slide.setAttribute('aria-label', count);

    var quote = el('blockquote', 'testimonial__quote');
    quote.appendChild(el('p', null, item.quote));
    slide.appendChild(quote);

    var by = el('figcaption', 'testimonial__by');
    by.appendChild(el('span', 'testimonial__name', item.name));
    by.appendChild(el('span', 'testimonial__role', item.role || ''));
    slide.appendChild(by);

    stage.appendChild(slide);
    slides.push(slide);

    // one number button
    var button = el('button', 'testimonials__number', pad(i + 1));
    button.type = 'button';
    button.setAttribute('aria-label', 'Show testimonial ' + count);
    button.addEventListener('click', function () {
      goTo(i, true);
    });
    numbers.appendChild(button);
    buttons.push(button);
  });

  /* ------------------------------------------------------- show a slide */

  // byUser is true when a person chose the slide (click, key or swipe).
  // Then screen readers are told about the change; during autoplay they are not.
  function goTo(index, byUser) {
    current = (index + items.length) % items.length; // wraps round at both ends

    stage.setAttribute('aria-live', byUser ? 'polite' : 'off');

    slides.forEach(function (slide, i) {
      slide.classList.toggle('is-active', i === current);
    });

    buttons.forEach(function (button, i) {
      if (i === current) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });

    // after a manual change, give the new quote a full 8 seconds
    if (byUser) updateTimer(true);
  }

  /* ---------------------------------------------------------- autoplay */

  function stop() {
    window.clearInterval(timer);
    timer = null;
  }

  function updateTimer(restart) {
    var paused = hovering || keyboardInside || document.hidden;

    if (reduce || paused || items.length < 2) {
      stop();
      return;
    }
    if (restart) stop();
    if (timer === null) {
      timer = window.setInterval(function () {
        goTo(current + 1, false);
      }, INTERVAL);
    }
  }

  section.addEventListener('mouseenter', function () {
    hovering = true;
    updateTimer();
  });

  section.addEventListener('mouseleave', function () {
    hovering = false;
    updateTimer(true);
  });

  // Only keyboard focus pauses it. A mouse click also focuses a button, and
  // that should not freeze the carousel until the next click elsewhere.
  function isKeyboardFocus(node) {
    try {
      return node.matches(':focus-visible');
    } catch (error) {
      return true; // very old browser: play safe and pause
    }
  }

  section.addEventListener('focusin', function (event) {
    keyboardInside = isKeyboardFocus(event.target);
    updateTimer();
  });

  section.addEventListener('focusout', function () {
    keyboardInside = false;
    updateTimer(true);
  });

  document.addEventListener('visibilitychange', function () {
    updateTimer(true);
  });

  /* ---------------------------------------------------------- keyboard */

  numbers.addEventListener('keydown', function (event) {
    var step = 0;
    if (event.key === 'ArrowRight') step = 1;
    if (event.key === 'ArrowLeft') step = -1;
    if (step === 0) return;

    event.preventDefault();
    goTo(current + step, true);
    buttons[current].focus();
  });

  /* ------------------------------------------------------------- swipe */

  var startX = 0;
  var startY = 0;
  var SWIPE_DISTANCE = 50; // px a finger must travel sideways to count as a swipe

  section.addEventListener('touchstart', function (event) {
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
  }, { passive: true });

  section.addEventListener('touchend', function (event) {
    var dx = event.changedTouches[0].clientX - startX;
    var dy = event.changedTouches[0].clientY - startY;

    // mostly sideways and far enough: a swipe (not a page scroll)
    if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) {
      goTo(current + (dx < 0 ? 1 : -1), true);
    }
  }, { passive: true });

  /* ------------------------------------------------------------- start */

  goTo(0, false);
  updateTimer(true);
})();
