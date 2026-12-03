# STILL NEEDED FROM YOU

Nothing below was invented. Each item is marked TODO in the code where it belongs.

## Must do before launch
1. **Domain**: run `python3 tools/set-domain.py https://yourdomain.com` (your custom domain or your *.netlify.app address). Until then canonical, share tags, JSON-LD, robots.txt and sitemap.xml contain the stand-in `https://TODO-your-domain.example`.
2. **Formspree**: paste your real form address into `formEndpoint` in `js/contact-data.js`. Empty = the form opens the visitor's email app (works, but less smooth).
3. **Résumé PDF**: it still says "nine-student group project", "Group 4 (9 students)" and "a team of nine", and lists "student team" roles. Re-export it without team size, in first person about your own parts (see the notes in the chat reply).

## Project links and facts (js/projects.js, search "TODO")
4. GitHub address for each of the 4 projects (empty buttons are hidden until filled).
5. Live address for Red Spartans Bulletin Prototype.
6. TechSpartan live link is a one-deploy Netlify address (`6ab61e5d...--techspartan.netlify.app`). Replace it with the site's main address if you have one.
7. **E-Barangay Desktop: Java or Python?** Your brief said Java; the screens and résumé say Python + Tkinter, and that is what the site says. Confirm and correct `tools` if needed.
8. Confirm the "What I built" line on each project is accurate and say more if you like (it is based only on what the site already said you did).
9. E-Barangay results "2 Connected apps / 1 Shared database": confirm, or replace with numbers you can prove (e.g. how many document types). No results were added to the other projects because none were supplied.

## Content you did not supply
10. Real testimonials (section is hidden until `js/testimonials-data.js` has an entry).
11. New case studies (Linear Algebra regression, OMNITRACK, PiggyBot): each needs summary, your role, tools, 2 to 3 screenshots, results. The count in About updates by itself when you add them.
12. Confirm "Typically replies within 24 hours" and the Instagram link (`js/contact-data.js`).
13. Optional: replace `public/brand/og-image.jpg` (a ready-made draft is included) with your own 1200 x 630 image.
