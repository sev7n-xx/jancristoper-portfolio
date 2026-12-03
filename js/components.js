/* ==========================================================================
   COMPONENTS: <site-logo> and <site-portrait>

   Plain custom elements, no framework and no build step. File paths are
   resolved from this script's own location, so they work from any page depth
   (index.html, /style-guide/, and so on).

   <site-logo variant="original|white|navy" size="sm|md|lg|xl"></site-logo>
   <site-portrait ratio="4x5|1x1" frame="on|off"></site-portrait>
   ========================================================================== */

(function () {
  'use strict';

  var script = document.currentScript;
  var ROOT = script && script.src ? new URL('../', script.src) : new URL('./', location.href);
  var SITE = window.SITE || {};

  function url(path) {
    return new URL(path, ROOT).href;
  }

  /* ------------------------------------------------------------------ Logo */

  var LOGO_FILES = {
    original: 'public/brand/logo/batstateu-redspartans-color.png',
    white: 'public/brand/logo/batstateu-redspartans-white.png',
    navy: 'public/brand/logo/batstateu-redspartans-navy.png'
  };
  var LOGO_WIDTH = 209;
  var LOGO_HEIGHT = 300;

  class SiteLogo extends HTMLElement {
    static get observedAttributes() {
      return ['variant', 'decorative'];
    }

    connectedCallback() {
      this._render();
    }

    attributeChangedCallback() {
      if (this.isConnected) this._render();
    }

    _render() {
      var variant = this.getAttribute('variant');
      if (!LOGO_FILES[variant]) variant = 'original';

      var img = this.querySelector('img');
      if (!img) {
        img = document.createElement('img');
        img.className = 'site-logo__img';
        img.width = LOGO_WIDTH;
        img.height = LOGO_HEIGHT;
        img.decoding = 'async';
        this.appendChild(img);
      }
      img.src = url(LOGO_FILES[variant]);

      if (this.hasAttribute('decorative')) {
        img.alt = '';
      } else {
        img.alt = SITE.logoAlt || 'Batangas State University Red Spartans logo';
      }
    }
  }

  /* -------------------------------------------------------------- Portrait */

  var PHOTO_DIR = 'public/brand/photo/';
  var PORTRAIT = {
    '4x5': { stem: 'portrait-4x5', widths: [800, 1200], w: 1200, h: 1500, sizes: '(min-width: 768px) 40vw, 100vw' },
    '1x1': { stem: 'portrait-1x1', widths: [600, 1200], w: 1200, h: 1200, sizes: '(min-width: 768px) 30vw, 100vw' }
  };

  function srcset(stem, widths, ext) {
    return widths
      .map(function (w) {
        return url(stem + '-' + w + '.' + ext) + ' ' + w + 'w';
      })
      .join(', ');
  }

  class SitePortrait extends HTMLElement {
    connectedCallback() {
      if (this._built) return;
      this._built = true;
      this._render();
    }

    _render() {
      var key = this.getAttribute('ratio') === '1x1' ? '1x1' : '4x5';
      var spec = PORTRAIT[key];
      // `stem` is only for testing the fallback state with a file that does not exist.
      var stem = this.getAttribute('stem') || PHOTO_DIR + spec.stem;
      var alt = this.getAttribute('alt') || 'Portrait of ' + (SITE.name || 'the author');
      var initials = this.getAttribute('initials') || SITE.initials || '';

      var inner = document.createElement('div');
      inner.className = 'site-portrait__inner';

      var frame = document.createElement('div');
      frame.className = 'site-portrait__frame';
      frame.setAttribute('aria-hidden', 'true');

      var media = document.createElement('div');
      media.className = 'site-portrait__media';

      var placeholder = document.createElement('div');
      placeholder.className = 'site-portrait__placeholder';
      placeholder.setAttribute('aria-hidden', 'true');
      placeholder.style.backgroundImage = 'url("' + url(stem + '-placeholder.jpg') + '")';

      var picture = document.createElement('picture');
      var source = document.createElement('source');
      source.type = 'image/webp';
      source.srcset = srcset(stem, spec.widths, 'webp');
      source.sizes = this.getAttribute('sizes') || spec.sizes;

      var img = document.createElement('img');
      img.className = 'site-portrait__img';
      img.alt = alt;
      img.width = spec.w;
      img.height = spec.h;
      img.decoding = 'async';
      img.loading = this.getAttribute('loading') === 'eager' ? 'eager' : 'lazy';
      img.sizes = this.getAttribute('sizes') || spec.sizes;
      img.srcset = srcset(stem, spec.widths, 'jpg');

      function showImage() {
        media.classList.add('is-loaded');
      }

      function showFallback() {
        media.classList.remove('is-loaded');
        media.textContent = '';
        var fallback = document.createElement('div');
        fallback.className = 'site-portrait__fallback';
        fallback.setAttribute('role', 'img');
        fallback.setAttribute('aria-label', alt);
        var text = document.createElement('span');
        text.setAttribute('aria-hidden', 'true');
        text.textContent = initials;
        fallback.appendChild(text);
        media.appendChild(fallback);
      }

      img.addEventListener('load', showImage);
      img.addEventListener('error', showFallback);

      picture.appendChild(source);
      picture.appendChild(img);
      media.appendChild(placeholder);
      media.appendChild(picture);
      inner.appendChild(frame);
      inner.appendChild(media);
      this.textContent = '';
      this.appendChild(inner);

      // A cached image can already be decoded; its load event still fires, but this avoids a flash.
      if (img.complete && img.naturalWidth > 0) showImage();
    }
  }

  customElements.define('site-logo', SiteLogo);
  customElements.define('site-portrait', SitePortrait);
})();
