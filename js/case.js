/* ==========================================================================
   CASE STUDY: builds project.html from js/projects.js
   Address: project.html?slug=e-barangay
   Every part of a project's `study` is optional; missing parts are left out.
   Also keeps the page's title, description, canonical address and the
   Open Graph / Twitter tags in step with the project being shown.
   ========================================================================== */

(function () {
  'use strict';

  var root = document.querySelector('[data-case]');
  var projects = window.PROJECTS || [];
  if (!root) return;

  /* ------------------------------------------------------------- helpers */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function pad(value, width) {
    var s = String(value);
    while (s.length < (width || 0)) s = '0' + s;
    return s;
  }

  function container(extra) {
    return el('div', 'container' + (extra ? ' ' + extra : ''));
  }

  function paragraphs(list) {
    return (list || []).map(function (t) { return el('p', null, t); });
  }

  function figure(image, alt, caption, modifier) {
    var fig = el('figure', 'case-figure ' + (modifier || ''));
    var img = el('img', 'case-figure__img');
    img.src = image;
    img.alt = alt || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    fig.appendChild(img);
    if (caption) fig.appendChild(el('figcaption', null, caption));
    return fig;
  }

  // Set (or create) a <meta> or <link> tag in the head.
  function setMeta(selector, attr, value, make) {
    var node = document.head.querySelector(selector);
    if (!node && make) {
      node = document.createElement(make.tag);
      Object.keys(make.attrs).forEach(function (k) { node.setAttribute(k, make.attrs[k]); });
      document.head.appendChild(node);
    }
    if (node) node.setAttribute(attr, value);
  }

  function absolute(path) {
    try { return new URL(path, window.location.href).href; } catch (e) { return path; }
  }

  function sectionLabel(numeral, text) {
    var p = el('p', 'section-label');
    var n = el('span', 'section-label__numeral', numeral);
    n.setAttribute('aria-hidden', 'true');
    var r = el('span', 'section-label__rule');
    r.setAttribute('aria-hidden', 'true');
    p.appendChild(n);
    p.appendChild(r);
    p.appendChild(el('span', 'section-label__text', text));
    return p;
  }

  /* -------------------------------------------------------- find the project */

  var slug = new URLSearchParams(window.location.search).get('slug');
  var index = -1;
  projects.forEach(function (p, i) { if (p.slug === slug) index = i; });

  if (index < 0) {
    document.title = 'Project not found · ' + ((window.SITE && SITE.name) || '');
    setMeta('meta[name="robots"]', 'content', 'noindex', { tag: 'meta', attrs: { name: 'robots' } });
    var missing = container('case-intro');
    missing.appendChild(el('h1', 'case-intro__title', 'Project not found'));
    var back = el('p', 'case-intro__summary');
    var link = el('a', 'text-link', 'Back to all projects');
    link.href = 'index.html#projects';
    back.appendChild(link);
    missing.appendChild(back);
    root.appendChild(missing);
    return;
  }

  var p = projects[index];
  var s = p.study || {};
  var next = projects[(index + 1) % projects.length];

  var siteName = (window.SITE && SITE.name) || 'Case study';
  var pageTitle = p.title + ' · Case study · ' + siteName;
  var pageDesc = s.summary || p.description;
  var pageUrl = absolute('project.html?slug=' + encodeURIComponent(p.slug));
  var pageImage = absolute(s.hero || p.image);

  document.title = pageTitle;
  setMeta('meta[name="description"]', 'content', pageDesc);
  setMeta('link[rel="canonical"]', 'href', pageUrl, { tag: 'link', attrs: { rel: 'canonical' } });
  setMeta('meta[property="og:title"]', 'content', pageTitle, { tag: 'meta', attrs: { property: 'og:title' } });
  setMeta('meta[property="og:description"]', 'content', pageDesc, { tag: 'meta', attrs: { property: 'og:description' } });
  setMeta('meta[property="og:url"]', 'content', pageUrl, { tag: 'meta', attrs: { property: 'og:url' } });
  setMeta('meta[property="og:image"]', 'content', pageImage, { tag: 'meta', attrs: { property: 'og:image' } });
  setMeta('meta[property="og:image:alt"]', 'content', s.heroAlt || p.alt || p.title, { tag: 'meta', attrs: { property: 'og:image:alt' } });
  setMeta('meta[name="twitter:title"]', 'content', pageTitle, { tag: 'meta', attrs: { name: 'twitter:title' } });
  setMeta('meta[name="twitter:description"]', 'content', pageDesc, { tag: 'meta', attrs: { name: 'twitter:description' } });
  setMeta('meta[name="twitter:image"]', 'content', pageImage, { tag: 'meta', attrs: { name: 'twitter:image' } });

  /* ----------------------------------------------------------------- intro */

  var intro = container('case-intro');
  intro.appendChild(el('p', 'label case-intro__category', p.category + (p.year ? ' · ' + p.year : '')));
  intro.appendChild(el('h1', 'case-intro__title', p.title));
  intro.appendChild(el('p', 'case-intro__summary', s.summary || p.description));

  // My role / what I built: one clear first-person line
  if (s.built) {
    var built = el('p', 'case-built');
    built.appendChild(el('span', 'label case-built__label', 'What I built'));
    built.appendChild(document.createTextNode(s.built));
    intro.appendChild(built);
  }

  var info = el('dl', 'case-info');
  [
    ['Client', s.client],
    ['Role', s.role],
    ['Year', p.year],
    ['Tools', s.tools]
  ].forEach(function (pair) {
    var item = el('div', 'case-info__item');
    item.appendChild(el('dt', 'case-info__label', pair[0]));
    item.appendChild(el('dd', 'case-info__value', pair[1] ? String(pair[1]) : '—'));
    info.appendChild(item);
  });
  intro.appendChild(info);

  // Buttons: the first link is the solid one (usually the live site), the rest are outlined.
  // A link with no url is skipped, so a missing address never leaves a dead button.
  var links = (s.links || []).filter(function (l) { return l && l.url; });
  if (links.length) {
    var linkRow = el('p', 'case-links');
    links.forEach(function (l, n) {
      var a = el('a', 'btn btn--sm ' + (n === 0 ? 'btn--solid' : 'btn--outline'), l.label || 'Visit');
      a.href = l.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.appendChild(el('span', 'visually-hidden', ' (opens in a new tab)'));
      linkRow.appendChild(a);
    });
    intro.appendChild(linkRow);
  }
  root.appendChild(intro);

  /* ------------------------------------------------------------ hero image */

  var hero = el('div', 'case-hero');
  var heroImg = el('img', 'case-hero__img');
  heroImg.src = s.hero || p.image;
  heroImg.alt = s.heroAlt || p.alt || p.title;
  heroImg.decoding = 'async';
  heroImg.setAttribute('fetchpriority', 'high'); // it is the largest thing above the fold
  heroImg.width = 1600;
  heroImg.height = 900; // matches the 16:9 box in case.css, so nothing jumps while it loads
  hero.appendChild(heroImg);
  root.appendChild(hero);

  /* -------------------------------------------------------------- Overview */

  var overview = s.overview && s.overview.length ? s.overview : [p.description];
  var secOverview = el('section', 'case-section');
  secOverview.setAttribute('aria-label', 'Overview');
  var o = container();
  var ot = el('div', 'case-text');
  ot.setAttribute('data-case-reveal', '');
  ot.appendChild(sectionLabel('01', 'Overview'));
  ot.appendChild(el('h2', null, 'The challenge'));
  paragraphs(overview).forEach(function (n) { ot.appendChild(n); });
  o.appendChild(ot);
  secOverview.appendChild(o);
  root.appendChild(secOverview);

  /* --------------------------------------------------------------- Process */

  if (s.process && s.process.length) {
    var secProcess = el('section', 'case-section');
    secProcess.setAttribute('aria-label', 'Process');
    var pc = container();

    var head = el('div', 'case-text case-block');
    head.setAttribute('data-case-reveal', '');
    head.appendChild(sectionLabel('02', 'Process'));
    pc.appendChild(head);

    s.process.forEach(function (block) {
      var wrap = el('div', 'case-block');
      wrap.setAttribute('data-case-reveal', '');
      if (block.type === 'full') {
        wrap.appendChild(figure(block.image, block.alt, block.caption, 'case-figure--full'));
      } else if (block.type === 'pair') {
        var pair = el('div', 'case-pair');
        (block.images || []).slice(0, 2).forEach(function (im) {
          pair.appendChild(figure(im.image, im.alt, im.caption));
        });
        wrap.appendChild(pair);
      } else {
        wrap.className += ' case-text';
        if (block.heading) wrap.appendChild(el('h3', null, block.heading));
        paragraphs(block.body).forEach(function (n) { wrap.appendChild(n); });
      }
      pc.appendChild(wrap);
    });
    secProcess.appendChild(pc);
    root.appendChild(secProcess);
  }

  /* ----------------------------------------------------------------- Quote */

  if (s.quote && s.quote.text) {
    var secQuote = el('section', 'case-section');
    var qc = container();
    var bq = el('blockquote', 'case-quote');
    bq.setAttribute('data-case-reveal', '');
    bq.appendChild(el('p', 'case-quote__text', '“' + s.quote.text + '”'));
    if (s.quote.cite) bq.appendChild(el('cite', 'label case-quote__cite', s.quote.cite));
    qc.appendChild(bq);
    secQuote.appendChild(qc);
    root.appendChild(secQuote);
  }

  /* ------------------------------------------------------ Solution / Outcome */

  if ((s.outcome && s.outcome.length) || (s.results && s.results.length)) {
    var secOut = el('section', 'case-section');
    secOut.setAttribute('aria-label', 'Solution and outcome');
    var oc = container();

    var tx = el('div', 'case-text');
    tx.setAttribute('data-case-reveal', '');
    tx.appendChild(sectionLabel(s.process && s.process.length ? '03' : '02', 'Solution'));
    tx.appendChild(el('h2', null, 'The outcome'));
    paragraphs(s.outcome).forEach(function (n) { tx.appendChild(n); });
    oc.appendChild(tx);

    if (s.results && s.results.length) {
      var list = el('ul', 'case-results');
      list.style.setProperty('--result-count', Math.min(s.results.length, 4));
      list.setAttribute('data-case-reveal', '');
      s.results.slice(0, 4).forEach(function (r) {
        var li = el('li', 'case-result');
        var num = el('span', 'case-result__number', pad(r.value, r.pad) + (r.suffix || ''));
        num.setAttribute('data-count', r.value);
        num.setAttribute('data-pad', r.pad || 0);
        num.setAttribute('data-suffix', r.suffix || '');
        li.appendChild(num);
        li.appendChild(el('span', 'case-result__label label', r.label));
        list.appendChild(li);
      });
      oc.appendChild(list);
    }
    secOut.appendChild(oc);
    root.appendChild(secOut);
  }

  /* ------------------------------------------------------------ Next project */

  var nextLink = el('a', 'case-next section--midnight');
  nextLink.href = next.url || 'project.html?slug=' + next.slug;
  nextLink.setAttribute('aria-label', 'Next project: ' + next.title);
  var nc = container();
  nc.appendChild(el('p', 'label', 'Next project'));
  var row = el('div', 'case-next__row');
  row.appendChild(el('span', 'case-next__title', next.title));
  row.insertAdjacentHTML('beforeend', '<svg class="case-next__arrow" viewBox="0 0 96 32" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M0 16h94M80 2l14 14-14 14"/></svg>');
  nc.appendChild(row);
  nextLink.appendChild(nc);
  root.appendChild(nextLink);

  /* ------------------------------------------------- reveal + count on scroll */

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reveals = root.querySelectorAll('[data-case-reveal]');
  var counters = root.querySelectorAll('[data-count]');

  function render(node, value) {
    node.textContent = pad(value, parseInt(node.getAttribute('data-pad'), 10) || 0) + (node.getAttribute('data-suffix') || '');
  }

  function countUp(node) {
    var target = parseInt(node.getAttribute('data-count'), 10) || 0;
    if (reduce) return render(node, target);
    var start = null;
    function frame(now) {
      if (start === null) start = now;
      var t = Math.min((now - start) / 1600, 1);
      render(node, Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  if (!reduce) counters.forEach(function (n) { render(n, 0); });

  if (!('IntersectionObserver' in window)) {
    reveals.forEach(function (n) { n.classList.add('is-in'); });
    counters.forEach(countUp);
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      entry.target.querySelectorAll('[data-count]').forEach(countUp);
      io.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  reveals.forEach(function (n) { io.observe(n); });
})();
