/* ==========================================================================
   EXPERIENCE: builds the tables from js/experience-data.js, sets the résumé
   link, and fades the rows up one after another as they enter the viewport.
   ========================================================================== */

(function () {
  'use strict';

  var mount = document.querySelector('[data-experience]');
  var edu = document.querySelector('[data-education]');
  var resume = document.querySelector('[data-resume]');
  if (!mount) return;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function cell(tag, className, text) {
    return el(tag, className, text);
  }

  /* ------------------------------------------------------- main table */

  var table = el('table', 'exp-table');
  table.appendChild(el('caption', 'visually-hidden', 'Experience'));

  var thead = el('thead', 'exp-table__head');
  var hr = el('tr');
  ['Years', 'Role and company', 'What I did'].forEach(function (t) {
    var th = el('th', 'exp-table__th label', t);
    th.scope = 'col';
    hr.appendChild(th);
  });
  thead.appendChild(hr);
  table.appendChild(thead);

  var tbody = el('tbody');
  (window.EXPERIENCE || []).forEach(function (r) {
    var tr = el('tr', 'exp-row');
    tr.setAttribute('data-experience-reveal', '');

    tr.appendChild(cell('td', 'exp-row__years label', r.years));

    var who = el('td', 'exp-row__who');
    who.appendChild(el('span', 'exp-row__role', r.role));
    if (r.company) who.appendChild(el('span', 'exp-row__company', r.company));
    tr.appendChild(who);

    tr.appendChild(cell('td', 'exp-row__desc', r.description));
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  mount.appendChild(table);

  /* ----------------------------------------- education and coursework */

  if (edu) {
    (window.EDUCATION_BLOCK || []).forEach(function (g) {
      var col = el('div', 'edu__group');
      col.appendChild(el('h3', 'edu__title label', g.title));

      var t = el('table', 'edu-table');
      t.appendChild(el('caption', 'visually-hidden', g.title));
      var tb = el('tbody');
      g.rows.forEach(function (r) {
        var tr = el('tr', 'edu-row');
        tr.setAttribute('data-experience-reveal', '');
        tr.appendChild(cell('td', 'edu-row__years label', r.years));
        var what = el('td', 'edu-row__what');
        what.appendChild(el('span', 'edu-row__name', r.title));
        if (r.place) what.appendChild(el('span', 'edu-row__place', r.place));
        if (r.note) what.appendChild(el('span', 'edu-row__note', r.note));
        tr.appendChild(what);
        tb.appendChild(tr);
      });
      t.appendChild(tb);
      col.appendChild(t);
      edu.appendChild(col);
    });
  }

  if (resume && window.RESUME_URL) resume.setAttribute('href', window.RESUME_URL);

  /* ----------------------------------------------- fade up, one by one */

  var rows = document.querySelectorAll('[data-experience-reveal]');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduce || !('IntersectionObserver' in window)) {
    rows.forEach(function (r) { r.classList.add('is-in'); });
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    // rows that arrive together are staggered, so they rise in sequence
    var batch = entries.filter(function (e) { return e.isIntersecting; });
    batch.forEach(function (entry, i) {
      entry.target.style.transitionDelay = i * 110 + 'ms';
      entry.target.classList.add('is-in');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.3 });
  rows.forEach(function (r) { io.observe(r); });
})();
