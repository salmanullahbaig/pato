# PATO website — sitemap

Static site: plain HTML, CSS and vanilla JS. Content that changes often
(members, news, circulars) lives in `/data/*.json` and is rendered by JS.

```
/                                   index.html            Home  ✅ built
│
├── About ─────────────────────────
│   ├── /about.html                  About PATO (history, mission, code of conduct)
│   └── /executive-committee.html    Executive Committee (office bearers, members, term)
│
├── Find an operator ──────────────
│   ├── /members.html                Member directory (live search + city / tour-type filters)
│   │     ?city=&type=&q=            ← homepage search lands here pre-filtered
│   ├── /member.html?id=PATO-0123    Member profile (one template, reads members.json)
│   └── /verify.html                 Verify a member (licence no. or PATO no.)
│         ?no=PATO-0123              ← shareable result link
│
├── Membership ────────────────────
│   └── /membership.html             Benefits, criteria, fees, online application
│         #apply                     ← application form (with document upload)
│
├── Explore Pakistan ──────────────
│   ├── /destinations.html           Destinations overview
│   │     #gilgit-baltistan  #punjab  #khyber-pakhtunkhwa  #sindh  #balochistan
│   └── /traveller-guide.html        Visas, safety, seasons, permits, booking tips
│
├── News & resources ──────────────
│   ├── /news.html                   News & events list (filter: news / event / notice)
│   ├── /news-post.html?id=slug      Single post (one template, reads news.json)
│   └── /circulars.html              Circulars & downloads (filter by topic + year)
│
├── Help ──────────────────────────
│   ├── /complaints.html             Complaint process (steps, response times, form)
│   └── /contact.html                Contact (office, map, form)
│
└── Utility ───────────────────────
    ├── /privacy.html  /terms.html
    ├── /404.html
    ├── /sitemap.xml   /robots.txt
```

## Primary navigation
About · Members · Membership · Destinations · News & Events · Contact  +  **[Join PATO]** button

## Footer navigation
- **Association:** About, Executive Committee, Membership, Circulars & Downloads
- **Travellers:** Member directory, Verify a member, Destinations, Traveller guide, Complaint process
- **Contact:** address, phone, email, socials, newsletter signup

## Audience → entry points
| Audience | Lands on | Goes to |
|---|---|---|
| Traveller | Home hero search | Members → Member profile → Contact operator |
| Overseas operator | "How can we help" card | Members (filtered) → Verify |
| Prospective member | "Join PATO" button | Membership → Apply |
| Association / government | "How can we help" card | About → Executive Committee → Circulars |
