/* ==========================================================================
   NAVIGATION
   - scroll-progress line
   - bar slides away on scroll down, returns on scroll up (and whenever
     something inside it takes keyboard focus)
   - the link for the section in view keeps its underline (aria-current)
   - the full-screen mobile menu: open, close, Escape, focus trap, scroll lock
   ========================================================================== */

(function () {
  'use strict';

  var root = document.documentElement;
  var nav = document.querySelector('.nav');
  var bar = document.querySelector('.nav-progress__bar');
  var menu = document.getElementById('menu');
  if (!nav) return;

  var lastY = window.scrollY;
  var ticking = false;
  var menuOpen = false;
  var THRESHOLD = 6; // px of travel before the bar reacts, so it never flickers

  function setNav(state) {
    if (root.getAttribute('data-nav') !== state) root.setAttribute('data-nav', state);
  }

  /* ---------------------------------------------------- progress + hide/show */

  function update() {
    ticking = false;
    var y = Math.max(0, window.scrollY);
    var max = root.scrollHeight - window.innerHeight;
    var progress = max > 0 ? Math.min(1, y / max) : 0;
    if (bar) bar.style.transform = 'scaleX(' + progress + ')';
    nav.classList.toggle('is-scrolled', y > 8); // a hairline and a soft blur once the page has moved

    if (menuOpen) {
      lastY = y;
      return;
    }
    var dy = y - lastY;
    if (y <= nav.offsetHeight) {
      setNav('');
      lastY = y;
    } else if (dy > THRESHOLD) {
      setNav('hidden');
      lastY = y;
    } else if (dy < -THRESHOLD) {
      setNav('');
      lastY = y;
    }
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  nav.addEventListener('focusin', function () {
    setNav('');
  });
  update();

  /* ------------------------------------------------------------ active link */

  var links = Array.prototype.slice.call(document.querySelectorAll('.nav [data-spy], .menu [data-spy]'));

  function setActive(id) {
    links.forEach(function (link) {
      if (id && link.getAttribute('href') === '#' + id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  if ('IntersectionObserver' in window) {
    var targets = [];
    links.forEach(function (link) {
      var el = document.getElementById(link.getAttribute('href').slice(1));
      if (el && targets.indexOf(el) === -1) targets.push(el);
    });
    var hero = document.getElementById('top');

    // a thin band across the middle of the window decides which section is "current"
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActive(entry.target === hero ? '' : entry.target.id);
        });
      },
      { rootMargin: '-45% 0px -54% 0px' }
    );
    targets.forEach(function (el) {
      spy.observe(el);
    });
    if (hero) spy.observe(hero);
  }

  /* ------------------------------------------------------------ mobile menu */

  if (!menu) return;

  var openButton = document.querySelector('[data-menu-open]');
  var closeButton = menu.querySelector('[data-menu-close]');
  var desktop = window.matchMedia('(min-width: 1100px)');

  function focusables() {
    return Array.prototype.slice.call(menu.querySelectorAll('a[href], button:not([disabled])'));
  }

  function openMenu() {
    if (menuOpen) return;
    menuOpen = true;
    setNav('');
    root.classList.add('is-locked');
    menu.classList.add('is-open');
    openButton.setAttribute('aria-expanded', 'true');
    closeButton.focus({ preventScroll: true });
  }

  function closeMenu(returnFocus) {
    if (!menuOpen) return;
    menuOpen = false;
    root.classList.remove('is-locked');
    menu.classList.remove('is-open');
    openButton.setAttribute('aria-expanded', 'false');
    if (returnFocus) openButton.focus({ preventScroll: true });
  }

  openButton.addEventListener('click', openMenu);
  closeButton.addEventListener('click', function () {
    closeMenu(true);
  });

  // choosing a link closes the menu and lets the page jump to the section
  menu.addEventListener('click', function (event) {
    var link = event.target.closest('a[href]');
    if (link) closeMenu(false);
  });

  document.addEventListener('keydown', function (event) {
    if (!menuOpen) return;
    if (event.key === 'Escape') {
      closeMenu(true);
      return;
    }
    if (event.key !== 'Tab') return;
    var items = focusables();
    var first = items[0];
    var last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  // growing past the breakpoint with the menu open would strand it
  desktop.addEventListener('change', function (event) {
    if (event.matches) closeMenu(false);
  });
})();
