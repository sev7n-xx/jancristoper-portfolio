/* ==========================================================================
   MOTION POLISH
   Loads last, after every section has been built, and only adds effects:

   1. scroll reveals     headings rise word by word, labels draw, cards and
                         form rows rise, project images are wiped in
   2. parallax           a few layers drift at slightly different speeds
   3. custom cursor      pointer devices only; says "View" over project images
   4. page transition    a Navy panel between index.html and project.html

   Reduced motion: nothing here runs, so the page stays exactly as it was.
   If anything below throws, `.m-on` is removed and every hidden start state
   goes with it, so content can never stay invisible.
   ========================================================================== */

(function () {
  'use strict';

  var root = document.documentElement;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm) return;

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  /* ======================================================= 1. SCROLL REVEALS */

  // [selector, effect]: the effect names are the data-m values in motion.css
  var TARGETS = [
    ['.section-label:not([data-about-reveal])', 'label'],
    ['.work__title, .services__title, .experience__title, .contact__title', 'words'],
    ['.work__filters li, .work__all', 'rise'],
    ['.work-card', 'card'],
    ['.services__seam, .footer__rule', 'draw'],
    ['.toolkit__heading, .experience__resume', 'rise'],
    ['.contact__email-block, .contact-form .field, .contact-form__actions', 'rise'],
    ['.currently__title, .currently__item, .contact__socials li', 'rise'],
    ['.footer__top > *, .footer__bottom > *', 'rise']
  ];

  // Wraps every word in two spans (an outer clip and an inner mover), keeping
  // any <em> around them. Real spaces stay between the words, so wrapping is unchanged.
  // Punctuation that touches the element before it (the comma after an <em>) is moved
  // inside that element's last word, kept upright, so the two can never be split
  // across lines. (Two boxes side by side would be allowed to break.)
  function splitWords(node, counter) {
    Array.prototype.slice.call(node.childNodes).forEach(function (child) {
      if (child.nodeType === 3) {
        var fragment = document.createDocumentFragment();
        var parts = child.textContent.split(/(\s+)/).filter(Boolean);
        var before = child.previousSibling ? child.previousSibling.textContent : ' ';
        var after = child.nextSibling ? child.nextSibling.textContent : ' ';
        parts.forEach(function (part, index) {
          if (/^\s+$/.test(part)) {
            fragment.appendChild(document.createTextNode(part));
            return;
          }
          var prev = child.previousSibling;
          if (index === 0 && prev && prev.nodeType === 1 && !/\s$/.test(before)) {
            var words = prev.querySelectorAll('.m-word__in');
            if (words.length) {
              var stuck = make('span', 'm-stuck', part);
              words[words.length - 1].appendChild(stuck);
              return;
            }
          }
          if ((index === 0 && !/\s$/.test(before)) || (index === parts.length - 1 && !/^\s/.test(after))) {
            // touches an element that is not split yet: plain text that fades in
            var punct = make('span', 'm-punct', part);
            punct.style.setProperty('--w', String(counter.n));
            fragment.appendChild(punct);
            return;
          }
          var outer = make('span', 'm-word');
          var inner = make('span', 'm-word__in', part);
          inner.style.setProperty('--w', String(counter.n));
          counter.n += 1;
          outer.appendChild(inner);
          fragment.appendChild(outer);
        });
        node.replaceChild(fragment, child);
      } else if (child.nodeType === 1) {
        splitWords(child, counter);
      }
    });
  }

  function setupReveals() {
    // the project page reveals its own blocks (js/case.js)
    if (!document.querySelector('.hero')) return;

    var pending = [];
    var seen = [];

    TARGETS.forEach(function (pair) {
      document.querySelectorAll(pair[0]).forEach(function (node) {
        if (seen.indexOf(node) !== -1) return;
        seen.push(node);
        node.setAttribute('data-m', pair[1]);
        if (pair[1] === 'words') {
          // a screen reader reads the heading as one phrase, not word by word
          node.setAttribute('aria-label', node.textContent.replace(/\s+/g, ' ').trim());
          splitWords(node, { n: 0 });
          node.querySelectorAll('.m-word, .m-punct').forEach(function (w) {
            w.setAttribute('aria-hidden', 'true');
          });
        }
        pending.push(node);
      });
    });

    // The About heading keeps its own fade; only its words are added to it.
    var aboutTitle = document.querySelector('.about__title');
    if (aboutTitle) {
      aboutTitle.setAttribute('aria-label', aboutTitle.textContent.replace(/\s+/g, ' ').trim());
      splitWords(aboutTitle, { n: 0 });
      aboutTitle.querySelectorAll('.m-word, .m-punct').forEach(function (w) {
        w.setAttribute('aria-hidden', 'true');
      });
    }

    function show(node, i) {
      node.style.setProperty('--d', Math.min(i, 5) * 90 + 'ms');
      node.classList.add('is-in');
      var at = pending.indexOf(node);
      if (at !== -1) pending.splice(at, 1);
    }

    if (!('IntersectionObserver' in window)) {
      pending.slice().forEach(function (node) { node.classList.add('is-in'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      // items that arrive together are staggered, so they rise in sequence
      var batch = entries.filter(function (e) { return e.isIntersecting; });
      batch.forEach(function (entry, i) {
        show(entry.target, i);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.01, rootMargin: '0px 0px -6% 0px' });

    pending.slice().forEach(function (node) { io.observe(node); });

    // At the very bottom of the page the last row can sit inside the 6% margin
    // and never count as visible, so anything on screen is shown from here.
    window.addEventListener('scroll', function () {
      if (!pending.length) return;
      var atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
      if (!atEnd) return;
      pending.slice().forEach(function (node) {
        if (node.getBoundingClientRect().top < window.innerHeight) {
          show(node, 0);
          io.unobserve(node);
        }
      });
    }, { passive: true });
  }

  /* ============================================================ 2. PARALLAX */

  function setupParallax() {
    var wide = window.matchMedia('(min-width: 768px)');

    // 'view': drifts against the page as the item crosses the window
    // 'top':  moves with the distance scrolled from the top (hero only)
    var LAYERS = [
      { selector: '.hero__copy', k: -0.06, mode: 'top' },
      { selector: '.hero__portrait', k: -0.12, mode: 'top' },
      { selector: '.about__portrait', k: -0.06, mode: 'view' },
      { selector: '.work-card__number', k: -0.08, mode: 'view' }
    ];

    var items = [];
    LAYERS.forEach(function (layer) {
      document.querySelectorAll(layer.selector).forEach(function (node) {
        items.push({ node: node, k: layer.k, mode: layer.mode, last: 0 });
      });
    });
    if (!items.length) return;

    var hero = document.querySelector('.hero');
    var ticking = false;
    var wasWide = true;

    function apply(item, value) {
      item.last = value;
      item.node.style.translate = value ? '0 ' + value.toFixed(1) + 'px' : '';
    }

    function update() {
      ticking = false;

      if (!wide.matches) {
        if (wasWide) items.forEach(function (item) { apply(item, 0); });
        wasWide = false;
        return;
      }
      wasWide = true;

      var vh = window.innerHeight;
      var y = Math.max(0, window.scrollY);
      var heroEnd = hero ? hero.offsetHeight : vh;

      // read every position first, then write, so the browser lays out once
      var reads = items.map(function (item) {
        if (item.mode === 'top') return Math.min(y, heroEnd);
        var r = item.node.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return null; // far off screen: leave it
        // the translate already applied is part of r.top, so take it back out
        return (r.top - item.last) + r.height / 2 - vh / 2;
      });

      items.forEach(function (item, i) {
        if (reads[i] === null) return;
        apply(item, reads[i] * item.k);
      });
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  /* ============================================================== 3. CURSOR */

  function setupCursor() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    var cursor = make('div', 'm-cursor');
    cursor.setAttribute('aria-hidden', 'true');
    var dot = make('span', 'm-cursor__dot');
    dot.appendChild(make('span', 'm-cursor__label', 'View'));
    cursor.appendChild(dot);
    document.body.appendChild(cursor);

    var x = 0;
    var y = 0;
    var targetX = 0;
    var targetY = 0;
    var shown = false;
    var frame = 0;

    // the dot trails the pointer a little; the loop stops once it has caught up
    function loop() {
      x += (targetX - x) * 0.22;
      y += (targetY - y) * 0.22;
      cursor.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      if (Math.abs(targetX - x) > 0.1 || Math.abs(targetY - y) > 0.1) {
        frame = window.requestAnimationFrame(loop);
      } else {
        frame = 0;
      }
    }

    // what the cursor looks like depends on what is under it
    function setState(el) {
      if (!el || !el.closest) return;
      var state = '';
      if (el.closest('input, textarea, select, [contenteditable]')) state = 'hidden';
      else if (el.closest('.work-card__media')) state = 'view';
      else if (el.closest('a, button, summary, label, [role="button"]')) state = 'link';

      if (cursor.getAttribute('data-state') !== state) cursor.setAttribute('data-state', state);
      cursor.classList.toggle('is-light', !!el.closest('.section--navy, .section--midnight, .on-navy, .on-midnight, .footer'));
    }

    // Scrolling moves the page under a still pointer, and not every browser then
    // sends a pointer event, so look again shortly after the scrolling stops.
    var settle = 0;
    window.addEventListener('scroll', function () {
      if (!shown) return;
      window.clearTimeout(settle);
      settle = window.setTimeout(function () {
        setState(document.elementFromPoint(targetX, targetY));
      }, 120);
    }, { passive: true });

    document.addEventListener('pointermove', function (event) {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!shown) {
        shown = true;
        x = targetX;
        y = targetY;
        root.classList.add('m-cursor-on');
      }

      setState(event.target);
      cursor.classList.remove('is-gone');

      if (!frame) frame = window.requestAnimationFrame(loop);
    }, { passive: true });

    document.addEventListener('pointerdown', function () { cursor.classList.add('is-down'); });
    document.addEventListener('pointerup', function () { cursor.classList.remove('is-down'); });
    root.addEventListener('mouseleave', function () { cursor.classList.add('is-gone'); });
    window.addEventListener('blur', function () { cursor.classList.add('is-gone'); });
  }

  /* ======================================================= 4. PAGE TRANSITION */

  function setupPageTransition() {
    var leaving = false;

    // Arriving: the head script has already covered the page with the Navy
    // panel (html.m-arriving), so nothing flashes. Lift it away.
    if (root.classList.contains('m-arriving')) {
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          root.classList.remove('m-arriving');
          root.classList.add('m-exit');
          window.setTimeout(function () { root.classList.remove('m-exit'); }, 900);
        });
      });
    }

    // a page restored by the Back button must not stay covered
    window.addEventListener('pageshow', function (event) {
      if (!event.persisted) return;
      leaving = false;
      root.classList.remove('m-leaving', 'm-arriving', 'm-exit');
    });

    function samePage(a, b) {
      return a.replace(/index\.html$/, '') === b.replace(/index\.html$/, '');
    }

    document.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var link = event.target.closest && event.target.closest('a[href]');
      if (!link) return;
      if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return;

      var url;
      try { url = new URL(link.href, window.location.href); } catch (error) { return; }
      if (url.protocol !== window.location.protocol || url.host !== window.location.host) return;
      if (!/\.html?$|\/$/.test(url.pathname)) return;     // only pages, never the PDF
      if (samePage(url.pathname, window.location.pathname)) return; // same page: smooth scroll as before

      event.preventDefault();
      if (leaving) return;
      leaving = true;
      try { window.sessionStorage.setItem('m-leave', String(Date.now())); } catch (error) { /* private mode */ }
      root.classList.add('m-leaving');
      window.setTimeout(function () { window.location.href = url.href; }, 650);
    });
  }

  /* ================================================================== start */

  root.classList.add('m-on');
  try {
    setupReveals();
    setupParallax();
    setupCursor();
  } catch (error) {
    root.classList.remove('m-on', 'm-cursor-on');
    if (window.console) window.console.warn('motion.js stopped:', error);
  }
  try {
    setupPageTransition();
  } catch (error) {
    root.classList.remove('m-arriving', 'm-leaving', 'm-exit');
  }
})();
