# PATO website (static)

Plain HTML + CSS + vanilla JS. No build step, no server code, no database.

## Run locally
JSON data is loaded with `fetch()`, which browsers block on `file://`. Serve the folder:

    cd site
    python -m http.server 8000      # then open http://localhost:8000

Any static host works (Netlify, Cloudflare Pages, GitHub Pages, cPanel).

## Structure
    index.html            Homepage (built)
    styleguide.html       Design system: colours, type, buttons, cards, forms
    css/styles.css        Global design system (tokens, components, header, footer)
    css/home.css          Homepage-only sections
    js/main.js            Shared: nav, scroll reveal, newsletter, helpers (window.PATO)
    js/home.js            Homepage: latest news + verify tool
    data/members.json     Member register (used by directory, profiles, verify)
    data/news.json        News, events and notices
    data/circulars.json   Circulars & downloads
    images/               WebP + JPG fallbacks (incl. video posters)
    videos/               Hero (desktop 16:9 + mobile 9:16) and help-card loops
    docs/SITEMAP.md       Site map and navigation
    docs/CREDITS.md       Sources and licence for stock video footage
    sitemap.xml, robots.txt

## Staff: adding a news post
Open `data/news.json`, copy an existing post, change `id` (unique, used in the URL),
`date` (YYYY-MM-DD), `category` (news | event | notice), `title`, `excerpt`.
The newest three posts appear on the homepage automatically.

## Placeholders
Everything with a dashed gold outline (`.ph`) or `[square brackets]` is placeholder
content to confirm with PATO. Members are SAMPLE data; news, office bearers, contact
details and "What PATO does" come from pato.org.pk (Oct 2026). Leader photos, the
members group photo, the AJK image and favicon are taken from pato.org.pk too.
Before launch: replace content, then delete section 8 in `css/styles.css`.
