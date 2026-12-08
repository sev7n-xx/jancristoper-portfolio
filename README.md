# Jancristoper F. Paulasa: Portfolio

Quiet-luxury portfolio. Plain HTML, CSS and JavaScript: no framework, no build step, no npm. Deployed as a static site on Netlify.

## Preview

Fonts are loaded from a neighbouring folder, so open the site through a local server rather than by double-clicking the file:

```
python3 -m http.server 8000
```

Then visit `http://localhost:8000/` and `http://localhost:8000/style-guide/`. (VS Code's Live Server works too.)

## Deploy

**Netlify:** drag the whole folder onto app.netlify.com/drop, or connect the repo. `netlify.toml` already sets the publish directory to the project root and there is no build command. Nothing here needs Python or a server; Python is only an optional way to preview locally (`tools/build-brand-assets.py` is a one-time helper and is not used by the live site).

Publish the folder as it is on GitHub Pages or Netlify (no build command; publish directory is the project root). Every path is relative, so it also works from a sub-path such as `username.github.io/portfolio/`.

## Structure

```
index.html                  the whole one-page site
style-guide/                every token, component and brand asset on one page
css/
  fonts.css                 self-hosted @font-face
  tokens.css                ALL colours, type scale, spacing, motion (edit here)
  base.css                  reset, element defaults, focus, reduced motion
  layout.css                container + 12-column grid
  components/               section, heading, label, button, text-link, divider, logo, portrait,
                            nav, menu, hero, work, about, services, experience, testimonials,
                            contact, footer, case, scene
js/
  content.js                name, initials, school, city, country, time zone
  components.js             <site-logo> and <site-portrait>
  nav.js                    progress line, hide/show on scroll, active link, mobile menu
  motion.js                 scroll reveals, parallax, custom cursor, page transition
  hero.js                   entry animation and the live local time
public/
  brand/logo/               the logo as supplied + the White and Navy treatments
  brand/photo/              original portrait, 4:5 and 1:1 crops, blurred loading previews
  brand/favicon/            16, 32, 180, 512 + manifest (favicon.ico is also in the root)
  fonts/                    Cormorant Garamond + Inter (woff2) and their licences
  projects/                 project screenshots
  resume/                   the résumé PDF
tools/build-brand-assets.py rebuilds every derived brand file from the two originals
tools/set-domain.py         swaps the stand-in domain for your real one
tools/og-image.html         source of the social preview image
robots.txt  sitemap.xml     for search engines
```

## Using the components

```html
<!-- Section: white | softwhite | navy | midnight. Everything inside adapts. -->
<section class="section section--softwhite">
  <div class="container">
    <header class="section__header">
      <p class="section-label">
        <span class="section-label__numeral" aria-hidden="true">I</span>
        <span class="section-label__rule" aria-hidden="true"></span>
        <span class="section-label__text">About</span>
      </p>
      <h2>Heading with <em>emphasis</em></h2>
    </header>
    <div class="grid"><div class="col-start-2 col-6">…</div></div>
  </div>
</section>

<a class="btn btn--solid" href="#">View work</a>
<a class="btn btn--outline" href="#">Download CV</a>
<a class="text-link" href="#">Read more</a>
<hr class="divider">

<site-logo variant="original|white|navy" size="sm|md|lg|xl"></site-logo>
<site-portrait ratio="4x5|1x1" frame="on|off"></site-portrait>
```

Load order on every page: `css/fonts.css`, `tokens.css`, `base.css`, `layout.css`, then `components/*.css`; `js/content.js` first, then `js/components.js` with `defer`.

## Where the copy lives

- **Hero text** (label, heading, paragraph, credential line) is plain HTML in `index.html`. Search for `hero__eyebrow`, `hero__title`, `hero__lede` and `hero__credential`.
- **Name, initials, city, country and time zone** are in `js/content.js`. Set `city` and the hero's local-time line shows it instead of the country.
- **Navigation links** are listed twice in `index.html` (the bar and the mobile menu). Each link's `href` must match a section `id` for the active underline to follow the page.
- **Entry animation timing** is the `--d` (delay) value on each `data-reveal` element and heading line.

## Testimonials (currently hidden)

The section is hidden while `js/testimonials-data.js` is empty, because no real testimonials have been supplied. Nothing is shown and nothing is invented.

**To turn it on:** add real quotes (with permission) to `js/testimonials-data.js`. The section appears by itself as soon as the list has an entry. Optionally add `#testimonials` links to the nav bar, the mobile menu and the footer in `index.html`.

- Change the speed with `data-interval` on the section in `index.html` (milliseconds).
- Quotes cross-fade on a timer; it pauses on hover, keyboard focus and when the tab is hidden; the numbers are buttons; Left/Right arrows and swipe work; with reduced motion it never advances by itself.
- Files: `css/components/testimonials.css`, `js/testimonials.js`, `js/testimonials-data.js`.

## Projects and case studies

Everything lives in `js/projects.js` (read the comment at the top). Each project gets a case study at `project.html?slug=<slug>`.

- `study.built` is the first-person "What I built" line. `study.role` is the short job title in the info row.
- `study.links` makes the Live site / GitHub buttons. A link with an empty `url` is simply not shown, so you can paste an address in later.
- `study.results` (2 or 3 real, provable facts) is optional. Leave it out when you have none.
- The "Projects built" and "Tools in my stack" numbers in About (Languages + Tools together) are counted automatically from `js/projects.js` and `js/services-data.js`.
- When you add a project, also add its `project.html?slug=...` line to `sitemap.xml`.

## Contact and Footer

- **Email address:** on the large link in `index.html` (search for `data-copy-email`). It appears three times: the `href`, `data-copy-email` and the visible text.
- **"Currently" block, social links, form endpoint:** `js/contact-data.js`.
- **The form** checks each field as the visitor leaves it. With `formEndpoint` empty (the current setting) it opens the visitor's email app with the message written. The form sends through Formspree (set in `formEndpoint`). It sends for real, shows a thank-you on success and a visible error message on failure. A hidden spam-trap field (`_gotcha`) is already in the form; messages that fill it are ignored.
- **Footer:** links and the year are plain HTML at the bottom of `index.html`.

## SEO and sharing

- `index.html` and `project.html` carry canonical, Open Graph and Twitter tags. `index.html` also has JSON-LD `Person` data. On `project.html`, `js/case.js` rewrites the title, description, canonical and share tags for each project.
- The address in those tags is the stand-in `https://TODO-your-domain.example`. Replace it once:

  ```
  python3 tools/set-domain.py https://yourdomain.com
  ```

- `public/brand/og-image.jpg` (1200 x 630) is the share picture. Its source is `tools/og-image.html`: open it in a browser at 1200 x 630 and screenshot it to change it.
- `robots.txt` and `sitemap.xml` are in the project root.
- Social networks read the tags in the HTML, not the ones JavaScript rewrites, so a shared project link shows the general site card. The browser tab and search results do show the project's own title.

## Resume

`public/resume/Jancristoper_Paulasa_Resume.pdf` is what the Download button serves (`RESUME_URL` in `js/experience-data.js`). Replace the file (same name) to update it. Keep it in step with the site: same project names, same tools, same roles, and every project written as solo work.

## 3D layer

- `js/scene.js`: hero WebGL scene (plain WebGL, no library). Colours come from `--navy` / `--steel` in tokens.css. It never covers text (the canvas ignores the pointer and sits behind the copy), pauses off screen, draws one still frame with reduced motion, runs at 30 frames a second with fewer points on phones, and removes itself if WebGL is missing or only available in slow software mode.
- `js/tilt.js`: 3D tilt on the project cards and depth on the portrait (mouse devices only, off with reduced motion).
- `css/components/scene.css`: styles for both.
- To remove the 3D: delete the `scene.css` link and the `scene.js` / `tilt.js` script tags in index.html.

## Brand rules (enforced in code)

- **Logo:** used only from the supplied file. Aspect ratio fixed, so it cannot stretch or crop. Minimum height 28px. Clear space of half its height is built into the component. Appears only in the navigation, hero credential line, Education, intro loader and footer.
- **Treatments:** `original` (full colour, on White or Soft White), `white` (on Navy or Midnight), `navy` (single colour, subtle placements). The White and Navy files are a pixel-for-pixel colour mapping of the supplied artwork, not a redraw (see `tools/build-brand-assets.py`).
- **Portrait:** 4:5 (or 1:1 for footer/Open Graph), 15% desaturated, easing to full colour on hover over 600ms, 1px offset frame 16px behind and below it, Navy-and-initials fallback if the image fails.
- **Palette:** eight colours only. Steel Blue (2.6:1 on White) is never used for readable text on light surfaces.

## Rebuilding brand assets

```
pip install pillow
python3 tools/build-brand-assets.py
```


## Motion polish (css/components/motion.css + js/motion.js)

Effects only: no colour, font, size or position was changed. Delete the `motion.css` link and the `motion.js` script from `index.html` and `project.html` and the site is exactly as it was before.

- **Reveals:** headings rise word by word, section labels draw their rule, project cards rise with the image wiped in bottom to top, form rows / footer rows / hairlines rise or draw. Items arriving together are staggered by `--stagger`.
- **Parallax:** hero copy and portrait, About portrait, project numbers. Off below 768px.
- **Cursor:** desktop mouse only. A 10px Navy dot; a 36px ring over links; a 48px "View" disc over project images; white on Navy surfaces; hidden over form fields.
- **Page transition:** a Navy panel between `index.html` and `project.html`.
- **Hover:** buttons press in, neighbouring nav / footer / social links step back, the project "View Project" bar slides up and the title leans in, other cards soften while one is hovered.
- **Reduced motion:** `motion.js` does nothing at all, so those visitors see the page exactly as before.
- Easing, distance and stagger live in `css/tokens.css` (`--ease-out`, `--rise`, `--stagger`, `--cursor-*`).

## Dev Arcade (hidden mini games)

A hidden modal with five games: **Catch the Stack**, **Bug Squasher**, **Merge Conflict**, **Flappy Deploy** and **Typing Sprint**. It opens from the footer's **Play Arcade** button, or by clicking the footer crest three times.

- `js/game.js` is the shell: dialog, header buttons, game tabs, HUD, shared `#0b1628` canvas, pause (tab switch or **P**), Web Audio sound (muted by default) and a best score per game in `localStorage` (`jfp-arcade-best-<id>`).
- `js/games/*.js` hold one game each. A game registers itself on `window.DevArcade.games` (tab order = script order in index.html) and receives a small `api` (canvas, HUD, sound, popups, `over()`).
- `css/components/game.css` styles it; the signal colours are the `--game-*` tokens in `css/tokens.css`.
- Text to tweak: tech pills in `TAGS` (`games/catch.js`), typing snippets in `SNIPPETS` (`games/typing.js`), the merge ladder in `LADDER` (`games/merge.js`).
- To remove it: delete `js/game.js`, `js/games/`, `css/components/game.css`, the `Play` button and `footer__actions` wrapper in the footer, and the game `<link>` and `<script>` tags.
