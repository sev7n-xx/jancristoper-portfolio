/* ==========================================================================
   WORK: builds the project cards from js/projects.js and runs the filter.
   - sizes alternate large (8 columns) / small (4 columns), reversing each row
   - filtering fades the grid out, re-flows the visible cards, fades back in
   ========================================================================== */

(function () {
  'use strict';

  var grid = document.querySelector('[data-work-grid]');
  var filters = document.querySelector('[data-work-filters]');
  var projects = window.PROJECTS || [];
  var categories = window.CATEGORIES || [];
  if (!grid || !filters) return;

  var FADE = 350;
  var cards = [];

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  /* ---------------------------------------------------------------- cards */

  projects.forEach(function (p, i) {
    var card = el('li', 'work-card');
    card.setAttribute('data-category', p.category);

    var link = el('a', 'work-card__link');
    link.href = p.url || '#';

    var media = el('span', 'work-card__media');
    var cv = p.cover || null;
    var img = el('img', 'work-card__img');
    img.src = cv ? cv.image : p.image;
    img.alt = p.alt || p.title;
    if (cv && cv.pos) img.style.objectPosition = cv.pos;
    else if (p.focus) img.style.objectPosition = p.focus;
    img.loading = i < 2 ? 'eager' : 'lazy';
    img.decoding = 'async';
    var bar = el('span', 'work-card__bar label', 'View Project');
    if (cv) {
      media.classList.add('has-cover');
      media.style.setProperty('--cover-a', cv.a);
      media.style.setProperty('--cover-b', cv.b);
      var frame = el('span', 'cover-frame');
      if (cv.host) {
        var chrome = el('span', 'cover-chrome');
        chrome.setAttribute('aria-hidden', 'true');
        chrome.appendChild(el('i'));
        chrome.appendChild(el('i'));
        chrome.appendChild(el('i'));
        chrome.appendChild(el('span', 'cover-url', cv.host));
        frame.appendChild(chrome);
      }
      var shot = el('span', 'cover-shot');
      if (cv.ratio) shot.style.aspectRatio = cv.ratio;
      shot.appendChild(img);
      frame.appendChild(shot);
      media.appendChild(frame);
    } else {
      media.appendChild(img);
    }
    media.appendChild(bar);

    var meta = el('span', 'work-card__meta label', p.category + ' · ' + p.year);

    var heading = el('span', 'work-card__heading');
    var num = el('span', 'work-card__number', pad(i + 1));
    num.setAttribute('aria-hidden', 'true');
    var title = el('h3', 'work-card__title', p.title);
    heading.appendChild(title);
    heading.appendChild(num);

    var desc = el('span', 'work-card__desc', p.description);

    link.appendChild(media);
    link.appendChild(meta);
    link.appendChild(heading);
    link.appendChild(desc);
    card.appendChild(link);

    // Tech-stack tags and external links sit outside the card link, so no link is nested in another.
    if (p.stack && p.stack.length) {
      var stack = el('ul', 'work-card__stack');
      stack.setAttribute('aria-label', 'Tech stack');
      p.stack.forEach(function (t) { stack.appendChild(el('li', 'work-card__tag label', t)); });
      card.appendChild(stack);
    }

    var actions = (p.links || []).filter(function (l) { return l && l.url; });
    if (actions.length) {
      var row = el('div', 'work-card__links');
      actions.forEach(function (l) {
        var a = el('a', 'text-link work-card__action', l.label + ' \u2197');
        a.href = l.url;
        if (l.internal) {
          a.setAttribute('aria-label', l.label + ': ' + p.title);
        } else {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.setAttribute('aria-label', l.label + ': ' + p.title + ' (opens in a new tab)');
        }
        row.appendChild(a);
      });
      card.appendChild(row);
    }
    grid.appendChild(card);
    cards.push(card);
  });

  /* ------------------------------------------------------------- layout */

  // Visible cards alternate large / small; each row swaps which comes first.
  function layout(active) {
    var i = 0;
    cards.forEach(function (card) {
      var show = active === 'All' || card.getAttribute('data-category') === active;
      card.hidden = !show;
      if (!show) return;
      var row = Math.floor(i / 2);
      var first = i % 2 === 0;
      var large = row % 2 === 0 ? first : !first;
      card.classList.toggle('is-large', large);
      card.classList.toggle('is-small', !large);
      i += 1;
    });
  }

  /* ------------------------------------------------------------ filters */

  var current = 'All';
  var timer = null;

  ['All'].concat(categories).forEach(function (name) {
    var li = el('li');
    var btn = el('button', 'text-link text-link--quiet label work__filter', name);
    btn.type = 'button';
    btn.setAttribute('data-filter', name);
    btn.setAttribute('aria-pressed', name === 'All' ? 'true' : 'false');
    li.appendChild(btn);
    filters.appendChild(li);
  });

  filters.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-filter]');
    if (!btn) return;
    var name = btn.getAttribute('data-filter');
    if (name === current) return;
    current = name;

    filters.querySelectorAll('[data-filter]').forEach(function (b) {
      b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
    });

    window.clearTimeout(timer);
    grid.classList.add('is-fading');
    timer = window.setTimeout(function () {
      layout(current);
      // let the new layout paint at opacity 0 before fading back in
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          grid.classList.remove('is-fading');
        });
      });
    }, FADE);
  });

  layout(current);

  var all = document.querySelector('[data-work-all]');
  if (all && window.PROJECTS_ALL_URL) all.setAttribute('href', window.PROJECTS_ALL_URL);
})();
