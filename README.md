# PATO website (static)

Website of the Pakistan Association of Tour Operators. Plain HTML + CSS +
vanilla JS: no build step, no server code, no database.

## Run locally
JSON data is loaded with `fetch()`, which browsers block on `file://`. Serve the folder:

    cd site
    python -m http.server 8000      # then open http://localhost:8000

## Go live
Upload the whole folder to any static host (cPanel/FTP, Netlify, Cloudflare Pages,
GitHub Pages). Point `www.pato.org.pk` at it. `404.html` is picked up automatically by
Netlify, Cloudflare Pages and GitHub Pages; on Apache/cPanel add
`ErrorDocument 404 /404.html` to `.htaccess`.

If the domain is not `https://www.pato.org.pk/`, update `canonical`/`og:url` tags,
`robots.txt` and `DOMAIN` in `tools/build_sitemap.py`, then rebuild the sitemap.

## Structure
    index.html               Homepage
    about.html …             One file per page (see docs/SITEMAP.md)
    member.html, news-post.html   Templates filled from JSON (?id=…)
    _layout/header.html      Header + dropdown menus (shared)
    _layout/footer.html      Footer (shared)
    _layout/page-template.html   Starting point for a new page
    css/styles.css           Design system, header, footer, inner-page components
    css/home.css             Homepage sections (also news cards / verify result)
    css/*.css                Page-group styles
    js/main.js               Shared: menus, email forms, helpers (window.PATO)
    js/verify.js             Verify a member (homepage + verify.html)
    data/members.json        Member register (directory, profiles, verify)
    data/news.json           News, notices and events
    data/circulars.json      Downloads
    downloads/               PDFs (Annual Magazine 2025)
    tools/sync_layout.py     Copies the shared header/footer into every page
    tools/build_sitemap.py   Regenerates sitemap.xml

## Staff tasks
**Edit the menu or footer:** change `_layout/header.html` or `_layout/footer.html`,
then run `python tools/sync_layout.py` so every page gets the update.

**Add a news post:** in `data/news.json` copy a post and change `id` (unique, used in
the URL), `date` (YYYY-MM-DD), `category` (news | notice | event), `title`, `excerpt`,
`body`, and optionally `image`. The newest three appear on the homepage. Then run
`python tools/build_sitemap.py`.

**Add or update a member:** edit `data/members.json` (`id` is the URL slug and must be
unique). Update `"updated"` to today's date, then run `python tools/build_sitemap.py`.

**Forms:** contact, complaint and membership forms open the visitor's email app,
addressed to pato.secretariat@gmail.com. To receive submissions directly instead, create a
form at a service such as Formspree, set the form's `action` and `method="post"`, and
remove its `data-mailto` attribute.

## Content sources
Member register, news, office bearers, constitution, events calendar, contact details,
photos, favicon and the Annual Magazine come from the previous pato.org.pk site
(October 2026). Hero and card videos are Pexels stock (see docs/CREDITS.md).
