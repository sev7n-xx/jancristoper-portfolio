/* ==========================================================================
   CONTACT
   1. click-to-copy on the large email link
   2. the "Currently" block: availability, live local time, reply time, links
   3. the form: inline validation, then send, then a calm thank-you

   The text for the "Currently" block comes from js/contact-data.js.
   ========================================================================== */

(function () {
  'use strict';

  var section = document.querySelector('.contact');
  if (!section) return;

  var SITE = window.SITE || {};
  var CONTACT = window.CONTACT || {};

  // a small helper that makes an element, like the other section scripts
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  /* ============================================================ 1. COPY */

  var emailLink = section.querySelector('[data-copy-email]');
  var copyButton = section.querySelector('[data-copy-button]');
  var copiedLabel = section.querySelector('[data-copied]'); // read out by screen readers only
  var EMAIL = emailLink ? emailLink.getAttribute('data-copy-email') : '';
  var copiedTimer = null;

  // the clipboard API needs a secure page; the old way covers the rest
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var box = el('textarea');
      box.value = text;
      box.setAttribute('readonly', '');
      box.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(box);
      box.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
      document.body.removeChild(box);
      if (ok) resolve(); else reject(new Error('copy refused'));
    });
  }

  function flashButton(text, copied) {
    copyButton.textContent = text;
    copyButton.classList.toggle('is-copied', copied);
    if (copiedLabel) copiedLabel.textContent = copied ? 'Email address copied to clipboard.' : '';
    window.clearTimeout(copiedTimer);
    copiedTimer = window.setTimeout(function () {
      copyButton.textContent = 'Copy';
      copyButton.classList.remove('is-copied');
      if (copiedLabel) copiedLabel.textContent = '';
    }, 2000);
  }

  if (emailLink && copyButton && EMAIL) {
    copyButton.addEventListener('click', function () {
      copyText(EMAIL).then(function () {
        flashButton('Copied!', true);
      }, function () {
        // copying was refused: select the address so Ctrl+C or a long press works
        var range = document.createRange();
        range.selectNodeContents(emailLink);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        flashButton('Select & copy', false);
      });
    });
  }

  /* ========================================================= 2. CURRENTLY */

  var availability = section.querySelector('[data-availability]');
  var replyTime = section.querySelector('[data-reply-time]');
  var socials = section.querySelector('[data-socials]');

  if (availability) availability.textContent = CONTACT.availability || '';
  if (replyTime) replyTime.textContent = CONTACT.replyTime || '';

  // the social links: a small icon beside each name (simple outline icons, no logos or colours)
  var SOCIAL_ICONS = {
    linkedin: '<svg class="social-link__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 10.5V16M8 7.75v.01M12 16v-5.5M12 13a2.5 2.5 0 0 1 5 0v3"/></svg>',
    instagram: '<svg class="social-link__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.25 6.75v.01"/></svg>',
    github: '<svg class="social-link__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.500-1.400 5.500-6a4.600 4.600 0 0 0-1.300-3.200 4.200 4.200 0 0 0-.1-3.200s-1.100-.3-3.500 1.300a12.300 12.300 0 0 0-6.200 0C6.500 2.800 5.400 3.100 5.400 3.100a4.200 4.200 0 0 0-.1 3.200A4.600 4.600 0 0 0 4 9.500c0 4.600 2.700 5.700 5.500 6-.6.600-.6 1.200-.5 2V21"/></svg>'
  };

  // the social links
  if (socials) {
    (CONTACT.socials || []).forEach(function (item) {
      if (!item.url) return; // an empty url means "do not show this one"

      var li = el('li');
      var link = el('a', 'social-link');
      link.href = item.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';

      var icon = SOCIAL_ICONS[String(item.label).toLowerCase()];
      if (icon) link.insertAdjacentHTML('beforeend', icon);
      link.appendChild(el('span', 'social-link__text', item.label));
      link.appendChild(el('span', 'visually-hidden', ' (opens in a new tab)'));

      li.appendChild(link);
      socials.appendChild(li);
    });
  }

  // the live local time (same idea as the hero's clock)
  var clock = section.querySelector('[data-contact-clock]');
  var place = section.querySelector('[data-contact-place]');

  if (place) place.textContent = SITE.city || SITE.country || '';

  if (clock) {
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

    var tick = function () {
      var now = new Date();
      clock.textContent = formatter.format(now);
      clock.setAttribute('datetime', now.toISOString());
    };

    tick();
    window.setInterval(tick, 15000);
  }

  /* ============================================================== 3. FORM */

  var form = section.querySelector('[data-contact-form]');
  if (!form) return;

  var fieldsBox = form.querySelector('[data-form-fields]');
  var success = form.querySelector('[data-form-success]');
  var sentName = form.querySelector('[data-sent-name]');
  var sentNote = form.querySelector('[data-sent-note]');
  var status = form.querySelector('[data-form-status]');
  var trap = form.querySelector('[data-form-trap]'); // spam trap: people never see or fill it
  var submit = form.querySelector('[data-form-submit]');
  var resetButton = form.querySelector('[data-form-reset]');

  // Each field has a check. It returns a message when something is wrong,
  // or an empty string when the value is fine.
  var fields = {
    name: {
      input: form.elements.name,
      error: form.querySelector('#contact-name-error'),
      check: function (value) {
        if (value === '') return 'Please tell me your name.';
        return '';
      }
    },
    email: {
      input: form.elements.email,
      error: form.querySelector('#contact-email-error'),
      check: function (value) {
        if (value === '') return 'Please add your email so I can reply.';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'That email does not look quite right.';
        return '';
      }
    },
    message: {
      input: form.elements.message,
      error: form.querySelector('#contact-message-error'),
      check: function (value) {
        if (value === '') return 'Please write a few words.';
        if (value.length < 10) return 'A little more detail, please (at least 10 characters).';
        return '';
      }
    }
  };

  // Check one field and show or clear its message. Returns true when it is fine.
  function validate(key) {
    var field = fields[key];
    var message = field.check(field.input.value.trim());

    field.error.textContent = message;
    if (message) field.input.setAttribute('aria-invalid', 'true');
    else field.input.removeAttribute('aria-invalid');

    return message === '';
  }

  Object.keys(fields).forEach(function (key) {
    var input = fields[key].input;

    // check when the person leaves the field...
    input.addEventListener('blur', function () {
      validate(key);
    });

    // ...and once a message is showing, update it as they fix the problem
    input.addEventListener('input', function () {
      if (input.getAttribute('aria-invalid')) validate(key);
    });
  });

  /* ---- the thank-you ---- */

  function showSuccess(name, reallySent) {
    sentName.textContent = name;
    sentNote.textContent = reallySent
      ? 'Your message is on its way. I will reply as soon as I can.'
      : 'Your email app should have opened with your message ready. Just press send there. If nothing opened, write to me at ' + EMAIL + '.';

    fieldsBox.hidden = true;
    success.hidden = false;
    success.focus(); // moves screen-reader users to the message
  }

  function setStatus(message, isError) {
    status.textContent = message;
    status.classList.toggle('is-error', !!isError);
    // errors are announced right away, quiet notes politely
    status.setAttribute('role', isError ? 'alert' : 'status');
  }

  function showAgain() {
    form.reset();
    setStatus('', false);
    success.hidden = true;
    fieldsBox.hidden = false;
    fields.name.input.focus();
  }

  resetButton.addEventListener('click', showAgain);

  /* ---- sending ---- */

  function send(data) {
    setStatus('', false);

    // Option A: no form service set up. Open the visitor's email app instead.
    if (!CONTACT.formEndpoint) {
      var subject = 'Message from ' + data.name + ' via your portfolio';
      var body = data.message + '\n\n' + data.name + '\n' + data.email;
      window.location.href =
        'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      showSuccess(data.name, false);
      return;
    }

    // Option B: send to the form service (for example Formspree).
    submit.disabled = true;
    submit.textContent = 'Sending…';

    // give up after 15 seconds so the button never stays stuck
    var controller = window.AbortController ? new AbortController() : null;
    var giveUp = window.setTimeout(function () {
      if (controller) controller.abort();
    }, 15000);

    fetch(CONTACT.formEndpoint, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new FormData(form),
      signal: controller ? controller.signal : undefined
    })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (result) {
          // Formspree answers 200 with JSON; a refusal is a non-200
          var refused = result && (result.success === false || result.success === 'false');
          if (!response.ok || refused) throw new Error('Not sent');
          showSuccess(data.name, true);
        });
      })
      .catch(function () {
        setStatus('Sorry, that did not send. Please try again, or write to me at ' + EMAIL + '.', true);
      })
      .then(function () {
        // runs after success or failure: put the button back
        window.clearTimeout(giveUp);
        submit.disabled = false;
        submit.textContent = 'Send Message';
      });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    // Check every field (no stopping at the first problem) so all messages show.
    var allGood = true;
    var firstBad = null;
    Object.keys(fields).forEach(function (key) {
      if (!validate(key)) {
        allGood = false;
        if (!firstBad) firstBad = fields[key].input;
      }
    });

    if (!allGood) {
      firstBad.focus();
      return;
    }

    // Spam trap: a person never sees this field, so a filled one means a bot.
    // Pretend it worked and send nothing.
    if (trap && trap.value.trim() !== '') {
      showSuccess(fields.name.input.value.trim(), true);
      return;
    }

    send({
      name: fields.name.input.value.trim(),
      email: fields.email.input.value.trim(),
      message: fields.message.input.value.trim()
    });
  });
})();
