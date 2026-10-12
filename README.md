# PATO website (static)

Website of the Pakistan Association of Tour Operators. Plain HTML + CSS +
vanilla JS: no build step, no server code, no database.

## Run locally
JSON data is loaded with `fetch()`, which browsers block on `file://`. Serve the folder:

    cd site
    python -m http.server 8000      # then open http://localhost:8000

## Go live
Upload the whole folder to any static host (cPanel/FTP, Netlify, Cloudflare Pages,
GitHub Pages). Point `www.pato.org.pk` at it. The 404 page works automatically on
Netlify, Cloudflare Pages and GitHub Pages, and through `.htaccess` on Apache/cPanel.

Old WordPress addresses (e.g. `/about-us/`, `/members-directory/`) redirect to the new
pages: `.htaccess` handles Apache/cPanel and `_redirects` handles Netlify/Cloudflare
Pages. Keep these files when uploading.

If the domain is not `https://www.pato.org.pk/`, update `canonical`/`og:url` tags,
`robots.txt` and `DOMAIN` in `tools/build_pages.py`, `tools/build_sitemap.py` and
`tools/sync_layout.py`, then run the build.

### After launch
1. Add the site to Google Search Console and Bing Webmaster Tools and submit
   `https://www.pato.org.pk/sitemap.xml`.
2. Create or claim a Google Business Profile for the Islamabad office.
3. Ask members to link to their PATO profile page (`members/<id>.html`).

## Structure
    index.html               Homepage
    about.html …             One file per page (see docs/SITEMAP.md)
    member.html, news-post.html   Layout templates for members/ and news/ (also
                             forward old ?id= links)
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
    members/, news/          Generated pages (do not edit by hand)
    tools/build.py           Runs all build steps below
    tools/sync_layout.py     Shared header/footer, asset versions, breadcrumb data
    tools/build_pages.py     One page per member and news post
    tools/build_sitemap.py   Regenerates sitemap.xml
    .htaccess, _redirects    Redirects from old URLs, 404 page, caching

## Staff tasks
After any change below, run **`python tools/build.py`**. It stamps the shared
header/footer into every page, versions CSS/JS links, rebuilds the member and
news pages, and regenerates the sitemap.

**Edit the menu or footer:** change `_layout/header.html` or `_layout/footer.html`.

**Add a news post:** in `data/news.json` copy a post and change `id` (unique, used in
the URL), `date` (YYYY-MM-DD), `category` (news | notice | event), `title`, `excerpt`,
`body`, and optionally `image`. The newest three appear on the homepage. Each post
gets its own page at `news/<id>.html` when you run the build.

**Add or update a member:** edit `data/members.json` (`id` is the URL slug and must be
unique) and update `"updated"` to today's date. Each member gets a page at
`members/<id>.html` when you run the build, plus a QR code at `members/qr/<id>.svg`
that opens their verification (needs `pip install qrcode` once). The profile page
shows the member badge (`images/badge/pato-member-badge.svg`), the QR code and the
code members paste into their own website.

**Forms:** contact, complaint, membership and footer newsletter forms open the visitor's email app,
addressed to pato.secretariat@gmail.com. To receive submissions directly instead, create a
form at a service such as Formspree, set the form's `action` and `method="post"`, and
remove its `data-mailto` attribute.

## Content sources
Member register, news, office bearers, constitution, events calendar, contact details,
photos, favicon and the Annual Magazine come from the previous pato.org.pk site
(October 2026). Hero and card videos are Pexels stock (see docs/CREDITS.md).
