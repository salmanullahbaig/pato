# PATO website — site map

Static site: plain HTML, CSS and vanilla JS. Content that changes often
(members, news, downloads) lives in `/data/*.json` and is rendered by JS.

```
/                                   index.html
│
├── About ▾ ───────────────────────
│   ├── /about.html                  Who we are, what we do, aims, constitution, past presidents
│   │     #what-we-do  #aims  #constitution  #past-presidents
│   ├── /executive-committee.html    Office bearers by term + all 15 EC members
│   └── /elections.html              Election 2026–2028: results, commission, schedule
│
├── Members ▾ ─────────────────────
│   ├── /members.html                Directory (search, region/city filters)
│   │     ?q=&region=&city=&sort=    ← homepage search lands here pre-filtered
│   ├── /members/<slug>.html         Member profile (one static page per member)
│   ├── /verify.html                 Verify by PATO no., licence no. or name
│   │     ?no=93                     ← shareable result link
│   └── /complaints.html             Complaint process + form
│
├── Membership ▾ ──────────────────
│   └── /membership.html             Benefits, #criteria, #visa, #apply
│
├── Destinations ▾ ────────────────
│   ├── /destinations.html           Six regions
│   │     #gilgit-baltistan #punjab #khyber-pakhtunkhwa #sindh #balochistan #azad-kashmir
│   ├── /traveller-guide.html        Booking safely, visas, seasons, customs
│   ├── /events.html                 Tourism calendar (travel & tourism fairs)
│   └── /useful-links.html           Official sites: visas, tourism authorities, weather & safety
│
├── News & Events ▾ ───────────────
│   ├── /news.html                   All posts; ?category=news|notice|event
│   ├── /news/<slug>.html            Article (one static page per post)
│   ├── /events.html                 Tourism calendar
│   ├── /elections.html              Elections 2026–2028
│   └── /circulars.html              Downloads (Annual Magazine 2025, documents)
│
├── /faq.html                        FAQ: #travellers  #operators
│
├── /contact.html                    Office, map, contact form
│
└── Utility ───────────────────────
    ├── /privacy.html  /terms.html  /404.html
    ├── /sitemap.xml  /robots.txt  /.htaccess  /_redirects   (python tools/build.py)
    └── /styleguide.html             Design system reference (noindex)
```

## Navigation
Header: About ▾ · Members ▾ · Membership ▾ · Destinations ▾ · News & Events ▾ · Contact + **[Join PATO]**.
Defined once in `_layout/header.html`; run `python tools/sync_layout.py` after editing.

## Audience → entry points
| Audience | Lands on | Goes to |
|---|---|---|
| Traveller | Home hero search | Members → Member profile → Contact operator |
| Overseas operator | "How can we help" card | Members (filtered) → Verify |
| Prospective member | "Join PATO" button | Membership → Apply |
| Association / government | About menu | About → Executive Committee → Elections |
