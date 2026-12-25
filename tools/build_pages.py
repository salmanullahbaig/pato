"""Build one static, search-friendly page per member and per news post.

    python tools/build_pages.py

Writes members/<id>.html (from data/members.json) and news/<id>.html (from
data/news.json). Each page has its own <title>, description, canonical URL,
Open Graph tags and schema.org structured data, and its content is in the
HTML itself, so search engines can index every company and article.

Also writes members/qr/<id>.svg: a QR code that opens the member's live
verification. This needs the qrcode package (pip install qrcode); without
it the existing QR files are left as they are and a warning is printed.

The layout comes from member.html and news-post.html (already stamped with the
shared header/footer by sync_layout.py), so run sync_layout.py first. Run this
after adding or editing members or posts, then run build_sitemap.py.
"""
import html
import json
import pathlib
import re
from urllib.parse import quote

DOMAIN = "https://www.pato.org.pk/"
ROOT = pathlib.Path(__file__).resolve().parent.parent
esc = lambda s: html.escape(str(s if s is not None else ""), quote=True)

ICONS = {
    "pin": '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    "phone": '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    "mail": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    "web": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c3 3.2 3 14.8 0 18"/><path d="M12 3c-3 3.2-3 14.8 0 18"/>',
    "chat": '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    "user": '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6"/>',
    "check": '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
}
CATS = {"news": ("News", "badge--verified", "News & press releases"),
        "notice": ("Notice", "badge--neutral", "Notices"),
        "event": ("Event", "badge--gold", "Events")}


# ---------------------------------------------------------------- helpers
def relink(text, prefix="../"):
    """Make relative links work from a sub-folder (members/, news/)."""
    def fix(m):
        attr, url = m.group(1), m.group(2)
        if re.match(r"^(?:[a-z]+:|#|/|$)", url):
            return m.group(0)
        return '%s="%s%s"' % (attr, prefix, url)
    return re.sub(r'\b(href|src|srcset|action)="([^"]*)"', fix, text)


def set_head(page, title, desc, url, image=None, og_type="website"):
    page = re.sub(r"<title>.*?</title>", "<title>%s</title>" % esc(title), page, flags=re.S)
    page = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + esc(desc), page)
    page = re.sub(r'(<meta property="og:description" content=")[^"]*', lambda m: m.group(1) + esc(desc), page)
    page = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + esc(title), page)
    page = re.sub(r'(<meta property="og:type" content=")[^"]*', lambda m: m.group(1) + og_type, page)
    page = re.sub(r'<meta name="robots"[^>]*>\n\s*', "", page)
    page = re.sub(r'<script data-redirect>.*?</script>\n\s*', "", page)  # template-only forwarder
    canon = '<link rel="canonical" href="%s">' % esc(url)
    if 'rel="canonical"' in page:
        page = re.sub(r'<link rel="canonical"[^>]*>', canon, page)
    else:
        page = page.replace('<meta name="theme-color"', canon + '\n  <meta name="theme-color"', 1)
    ogurl = '<meta property="og:url" content="%s">' % esc(url)
    page = re.sub(r'<meta property="og:url"[^>]*>', ogurl, page) if "og:url" in page else page.replace(canon, canon + "\n  " + ogurl, 1)
    if image:
        page = re.sub(r'(<meta property="og:image" content=")[^"]*', lambda m: m.group(1) + DOMAIN + image, page)
    return page


def add_ld(page, *objs):
    block = "".join('\n  <script type="application/ld+json">%s</script>' % json.dumps(o, ensure_ascii=False) for o in objs)
    return page.replace("</head>", block + "\n</head>", 1)


def breadcrumbs(*items):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(items)]}


def replace_main(page, main):
    return re.sub(r"  <main id=\"main\">.*?  </main>", lambda m: main, page, flags=re.S)


def drop_script(page, name):
    return re.sub(r'\s*<script src="js/%s(?:\?v=\w+)?" defer></script>' % re.escape(name), "", page)


def write(folder, items):
    out = ROOT / folder
    out.mkdir(exist_ok=True)
    keep = set()
    for name, text in items:
        keep.add(name)
        (out / name).write_text(text, encoding="utf-8", newline="\n")
    for old in out.glob("*.html"):  # remove pages for deleted members/posts
        if old.name not in keep:
            old.unlink()
    print("%s/: %d pages" % (folder, len(keep)))


# ---------------------------------------------------------------- members
def tel_href(n):
    d = re.sub(r"[^\d+]", "", n)
    if d.startswith("00"):
        d = "+" + d[2:]
    elif d.startswith("0"):
        d = "+92" + d[1:]
    return "tel:" + d


def wa_digits(n):
    d = re.sub(r"\D", "", n)
    return d[2:] if d.startswith("00") else ("92" + d[1:] if d.startswith("0") else d)


def initials(name):
    w = [x for x in re.sub(r"\(.*?\)", "", name).split() if re.match(r"[A-Za-z]", x)]
    return ((w[0][0] if w else "?") + (w[1][0] if len(w) > 1 else "")).upper()


def icon(name):
    return ('<span class="icon-tile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg></span>' % ICONS[name])


def verify_url(m):
    return DOMAIN + "verify.html?no=" + quote(str(m.get("licenceNo") or m.get("patoNo") or m["name"]))


def qr_svg(text):
    """Compact SVG QR code (one path, horizontal runs merged), or None if the
    qrcode package isn't installed."""
    try:
        import qrcode
    except ImportError:
        return None
    qr = qrcode.QRCode(border=2, error_correction=qrcode.constants.ERROR_CORRECT_M)
    qr.add_data(text)
    qr.make(fit=True)
    grid = qr.get_matrix()
    d = []
    for y, line in enumerate(grid):
        x = 0
        while x < len(line):
            if line[x]:
                start = x
                while x < len(line) and line[x]:
                    x += 1
                d.append("M%d %dh%dv1h-%dz" % (start, y, x - start, x - start))
            else:
                x += 1
    n = len(grid)
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d" shape-rendering="crispEdges">'
            '<rect width="%d" height="%d" fill="#fff"/><path fill="#04261A" d="%s"/></svg>\n'
            % (n, n, n * 8, n * 8, n, n, "".join(d)))


def badge_panel(m):
    url = verify_url(m)
    code = ('<a href="%s" target="_blank" rel="noopener"><img src="%simages/badge/pato-member-badge.svg" '
            'alt="Verified PATO member: check our licence" width="240" height="72"></a>' % (url, DOMAIN))
    return '''<div class="panel badge-panel">
              <h3>PATO member badge</h3>
              <p class="small">Is this your company? Add the badge to your website, and print the QR code on brochures, invoices and your office door. Both open your live entry in the PATO register.</p>
              <img class="badge-panel__badge" src="images/badge/pato-member-badge.svg" alt="Verified PATO member badge" width="240" height="72" loading="lazy">
              <div class="badge-panel__qr"><img src="members/qr/%(id)s.svg" alt="QR code linking to the PATO verification of %(name)s" width="148" height="148" loading="lazy"></div>
              <a class="btn btn--outline btn--block btn--sm" href="members/qr/%(id)s.svg" download="pato-member-qr-%(id)s.svg">Download QR code</a>
              <label class="label badge-panel__label" for="badge-code">Code for your website</label>
              <textarea class="textarea badge-panel__code" id="badge-code" rows="4" readonly>%(code)s</textarea>
              <button class="btn btn--primary btn--block btn--sm" type="button" data-copy-from="badge-code">Copy code</button>
              <p class="small badge-panel__msg" role="status" aria-live="polite"></p>
            </div>''' % {"id": esc(m["id"]), "name": esc(m["name"]), "code": esc(code)}


COPY_SCRIPT = '''
  <script>
    document.querySelectorAll('[data-copy-from]').forEach(function (b) {
      b.addEventListener('click', function () {
        var box = document.getElementById(b.getAttribute('data-copy-from')), msg = b.parentNode.querySelector('.badge-panel__msg');
        box.select();
        (navigator.clipboard ? navigator.clipboard.writeText(box.value) : Promise.reject()).then(
          function () { msg.textContent = 'Code copied. Paste it into your website.'; },
          function () { msg.textContent = 'Press Ctrl+C (or Cmd+C) to copy the selected code.'; });
      });
    });
  </script>'''


def row(name, label, value):
    return ('<li>%s<div><span class="contact-list__label">%s</span><p class="contact-list__value">%s</p></div></li>'
            % (icon(name), label, value))


def member_page(tpl, m):
    place = ", ".join(x for x in [m.get("city"), m.get("province") if m.get("province") != m.get("city") else None] if x)
    url = DOMAIN + "members/%s.html" % quote(m["id"])
    title = "%s | Tour Operator%s | PATO" % (m["name"], " in " + m["city"] if m.get("city") else "")
    desc = ("%s is a licensed tour operator%s and a member of the Pakistan Association of Tour Operators (PATO no. %s). "
            "Contact details and DTS licence number." % (m["name"], " based in " + place if place else "", m.get("patoNo") or "-"))
    rows = []
    if m.get("contact"):
        rows.append(row("user", "Contact person", esc(m["contact"]) + (", " + esc(m["designation"]) if m.get("designation") else "")))
    if m.get("address"):
        rows.append(row("pin", "Address", esc(m["address"])))
    if m.get("phones"):
        rows.append(row("phone", "Phone", "".join('<a href="%s">%s</a>' % (esc(tel_href(n)), esc(n)) for n in m["phones"])))
    if m.get("whatsapp"):
        d = wa_digits(m["whatsapp"])
        rows.append(row("chat", "WhatsApp", '<a href="https://wa.me/%s" target="_blank" rel="noopener">+%s</a>' % (d, d)))
    if m.get("emails"):
        rows.append(row("mail", "Email", "".join('<a href="mailto:%s">%s</a>' % (esc(e), esc(e)) for e in m["emails"])))
    if m.get("website"):
        w = m["website"] if re.match(r"https?://", m["website"], re.I) else "http://" + m["website"]
        label = re.sub(r"^https?://(www\.)?", "", w, flags=re.I).rstrip("/")
        rows.append(row("web", "Website", '<a href="%s" target="_blank" rel="noopener nofollow">%s</a>' % (esc(w), esc(label))))
    verify_q = quote(str(m.get("licenceNo") or m.get("patoNo") or m["name"]))
    lead = "Licensed tour operator%s. PATO member%s." % (" based in " + place if place else "", " no. %s" % m["patoNo"] if m.get("patoNo") else "")
    region_link = ('<a href="members.html?region=%s">More operators in %s</a>' % (quote(m["province"]), esc(m["province"]))) if m.get("province") else ""

    main = '''  <main id="main">
    <section class="page-hero">
      <div class="container page-hero__inner">
        <ol class="breadcrumb" aria-label="Breadcrumb">
          <li><a href="index.html">Home</a></li>
          <li><a href="members.html">Member directory</a></li>
          <li aria-current="page">%(name)s</li>
        </ol>
        <p class="eyebrow">PATO member</p>
        <h1>%(name)s</h1>
        <p class="page-hero__lead">%(lead)s</p>
      </div>
    </section>
    <section class="section">
      <div class="container">
        <a class="back-link" href="members.html"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>Back to the directory</a>
        <div class="profile">
          <div class="panel">
            <div class="profile__head" style="margin-bottom:8px">
              <span class="profile__mono" aria-hidden="true">%(ini)s</span>
              <div><span class="badge badge--verified"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%(check)s</svg>Verified PATO member</span>
              <h2 class="h3" style="margin-top:8px">Contact details</h2></div>
            </div>
            %(rows)s
          </div>
          <aside class="stack" style="--stack: var(--sp-4)">
            <div class="panel panel--tint">
              <h3>Membership</h3>
              <dl class="facts">%(facts)s</dl>
              <div class="profile__actions"><a class="btn btn--primary btn--block" href="verify.html?no=%(vq)s">Link to verification</a></div>
            </div>
            <p class="dir-note">PATO membership confirms a company is licensed and bound by PATO’s code of conduct. It is not a guarantee of an operator’s finances, so always book against a written contract.</p>
            <p class="small">%(region)s</p>
            <p class="small"><a href="complaints.html">Report a problem with this listing</a></p>
            %(badge)s
          </aside>
        </div>
      </div>
    </section>
  </main>''' % {
        "name": esc(m["name"]), "lead": esc(lead), "ini": esc(initials(m["name"])), "check": ICONS["check"],
        "rows": '<ul class="contact-list">%s</ul>' % "".join(rows) if rows else '<p class="muted">No contact details listed. Contact the PATO secretariat for help reaching this member.</p>',
        "facts": "".join(x for x in [
            "<dt>PATO reg. no.</dt><dd>%s</dd>" % esc(m["patoNo"]) if m.get("patoNo") else "",
            "<dt>DTS licence no.</dt><dd>%s</dd>" % esc(m["licenceNo"]) if m.get("licenceNo") else "",
            "<dt>Based in</dt><dd>%s</dd>" % esc(place) if place else ""]),
        "vq": verify_q, "region": region_link, "badge": badge_panel(m)}

    page = drop_script(replace_main(tpl, main + COPY_SCRIPT), "member.js")
    page = set_head(page, title, desc, url)
    biz = {"@context": "https://schema.org", "@type": "TravelAgency", "name": m["name"], "url": url,
           "memberOf": {"@type": "Organization", "name": "Pakistan Association of Tour Operators", "url": DOMAIN}}
    if m.get("address"):
        biz["address"] = {"@type": "PostalAddress", "streetAddress": m["address"], "addressCountry": "PK"}
        if m.get("city"):
            biz["address"]["addressLocality"] = m["city"]
        if m.get("province"):
            biz["address"]["addressRegion"] = m["province"]
    if m.get("phones"):
        biz["telephone"] = m["phones"][0]
    if m.get("emails"):
        biz["email"] = m["emails"][0]
    if m.get("website"):
        biz["sameAs"] = [m["website"] if re.match(r"https?://", m["website"], re.I) else "http://" + m["website"]]
    page = add_ld(page, biz, breadcrumbs(("Home", DOMAIN), ("Member directory", DOMAIN + "members.html"), (m["name"], url)))
    return relink(page)


# ---------------------------------------------------------------- news
def blocks(p):
    return p["body"] if isinstance(p.get("body"), list) else re.split(r"\n\s*\n", p.get("body") or "")


def body_html(p):
    out, in_list = [], False
    for b in (str(x).strip() for x in blocks(p)):
        if not b:
            continue
        if b.startswith("- "):
            if not in_list:
                out.append("<ul>")
                in_list = True
            out.append("<li>%s</li>" % esc(b[2:]))
            continue
        if in_list:
            out.append("</ul>")
            in_list = False
        img = re.match(r"!\[(.*)\]\((\S+)\)$", b)
        if img:
            out.append('<figure class="post-inline-figure"><img src="%s" alt="%s" loading="lazy">'
                       '<figcaption>%s</figcaption></figure>' % (esc(img.group(2)), esc(img.group(1)), esc(img.group(1))))
            continue
        out.append("<h2>%s</h2>" % esc(b[3:]) if b.startswith("## ") else "<p>%s</p>" % esc(b))
    if in_list:
        out.append("</ul>")
    return "\n          ".join(out)


def read_mins(p):
    return max(1, round(len((p["title"] + " " + " ".join(blocks(p))).split()) / 200))


def nice_date(iso, short=False):
    import datetime
    d = datetime.date.fromisoformat(iso)
    return d.strftime("%d %b %Y" if short else "%d %B %Y").lstrip("0")


def news_page(tpl, posts, i):
    p = posts[i]
    label, badge_cls, _ = CATS.get(p["category"], CATS["news"])
    url = DOMAIN + "news/%s.html" % quote(p["id"])
    link = lambda x: "news/%s.html" % quote(x["id"])
    clock = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
    meta = ('<time datetime="%s">%s</time><span class="blog-meta__dot" aria-hidden="true"></span>'
            '<span class="blog-meta__read">%s%d min read</span>' % (p["date"], nice_date(p["date"]), clock, read_mins(p)))
    badge = '<span class="badge %s">%s</span>' % (badge_cls, label)
    prev_p = posts[i + 1] if i + 1 < len(posts) else None
    next_p = posts[i - 1] if i > 0 else None
    wa = "https://wa.me/?text=" + quote(p["title"] + " " + url)
    fb = "https://www.facebook.com/sharer/sharer.php?u=" + quote(url, safe="")
    others = [x for x in posts if x["id"] != p["id"]]
    related = ([x for x in others if x["category"] == p["category"]] + [x for x in others if x["category"] != p["category"]])[:3]
    counts = {}
    for x in posts:
        counts[x["category"]] = counts.get(x["category"], 0) + 1

    def card(x):
        lb, bc, _ = CATS.get(x["category"], CATS["news"])
        return ('<article class="blog-card"><a class="blog-card__media" href="%s" tabindex="-1" aria-hidden="true">'
                '<img class="blog-card__img" src="%s" alt="%s" loading="lazy" decoding="async" width="1280" height="720">'
                '<span class="badge %s">%s</span></a><div class="blog-card__body"><p class="blog-meta"><time datetime="%s">%s</time>'
                '<span class="blog-meta__dot" aria-hidden="true"></span><span class="blog-meta__read">%s%d min read</span></p>'
                '<h3 class="blog-card__title"><a href="%s">%s</a></h3><p class="blog-card__excerpt">%s</p>'
                '<span class="blog-card__more" aria-hidden="true">Read article <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></div></article>'
                % (link(x), esc(x.get("image", "")), esc(x.get("imageAlt", "")), bc, lb, x["date"], nice_date(x["date"]),
                   clock, read_mins(x), link(x), esc(x["title"]), esc(x["excerpt"])))

    recent = "".join('<li><a href="%s"><img src="%s" alt="" loading="lazy" width="96" height="72"><span><strong>%s</strong>'
                     '<time datetime="%s">%s</time></span></a></li>' % (link(x), esc(x.get("image", "")), esc(x["title"]), x["date"], nice_date(x["date"], True))
                     for x in others[:4])
    cats = "".join('<li><a href="news.html?category=%s">%s<span>%d</span></a></li>' % (k, CATS[k][2], counts[k]) for k in CATS if counts.get(k))
    nav = (('<a class="post-nav__link" href="%s"><span>← Previous</span><strong>%s</strong></a>' % (link(prev_p), esc(prev_p["title"]))) if prev_p else "<span></span>") + \
          (('<a class="post-nav__link post-nav__link--next" href="%s"><span>Next →</span><strong>%s</strong></a>' % (link(next_p), esc(next_p["title"]))) if next_p else "<span></span>")
    figure = ('<figure class="post-figure"><img class="post-figure__img" src="%s" alt="%s" fetchpriority="high" decoding="async" width="1280" height="720">'
              '<figcaption>%s</figcaption></figure>' % (esc(p["image"]), esc(p.get("imageAlt", "")), esc(p.get("imageAlt", "")))) if p.get("image") else ""

    main = '''  <main id="main">
    <section class="post-hero">
      <div class="container">
        <ol class="breadcrumb" aria-label="Breadcrumb">
          <li><a href="index.html">Home</a></li>
          <li><a href="news.html">News &amp; events</a></li>
          <li aria-current="page">%(title)s</li>
        </ol>
        <p class="post-hero__badge">%(badge)s</p>
        <h1>%(title)s</h1>
        <div class="post-hero__meta">
          <span class="post-author"><img src="images/pato-favicon.png" alt="" width="36" height="36"><span><strong>PATO Secretariat</strong><span>Islamabad</span></span></span>
          <span class="blog-meta">%(meta)s</span>
        </div>
      </div>
    </section>

    <section class="section post-section">
      <div class="container post-layout">
        <article class="post">
          %(figure)s
          <p class="post-lead">%(excerpt)s</p>
          <div class="post-body prose">
          %(body)s
          </div>
          <div class="post-share"><span>Share this article</span>
            <a class="share__btn share__btn--wa" href="%(wa)s" target="_blank" rel="noopener" aria-label="Share on WhatsApp"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg></a>
            <a class="share__btn share__btn--fb" href="%(fb)s" target="_blank" rel="noopener" aria-label="Share on Facebook"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.7V4.4a22 22 0 0 0-2.5-.1c-2.4 0-4.1 1.5-4.1 4.2v2.3H7.5V14h2.7v8z"/></svg></a>
            <button class="share__btn" type="button" data-copy="%(url)s" aria-label="Copy link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg></button>
            <span class="post-share__msg" role="status" aria-live="polite"></span>
          </div>
          <nav class="post-nav" aria-label="More articles">%(nav)s</nav>
        </article>

        <aside class="post-aside" aria-label="More from PATO">
          <div class="post-aside__box"><h2 class="post-aside__title">Recent posts</h2><ul class="post-recent">%(recent)s</ul></div>
          <div class="post-aside__box"><h2 class="post-aside__title">Categories</h2><ul class="post-cats">%(cats)s</ul></div>
          <div class="post-aside__box post-aside__box--cta">
            <h2 class="post-aside__title">Booking a tour?</h2>
            <p>Check that your operator is a licensed PATO member before you pay.</p>
            <a class="btn btn--accent btn--block" href="verify.html">Verify a member</a>
          </div>
        </aside>
      </div>
    </section>

    <section class="section section--alt" aria-labelledby="related-title">
      <div class="container">
        <div class="section-head">
          <div class="section-head__text"><p class="eyebrow">Keep reading</p><h2 id="related-title" class="h2">Related articles</h2></div>
          <a class="link-arrow" href="news.html">All news &amp; events <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
        </div>
        <div class="blog-grid">%(related)s</div>
      </div>
    </section>
  </main>
  <script>
    document.querySelectorAll('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        var msg = b.parentNode.querySelector('.post-share__msg'), u = b.getAttribute('data-copy');
        (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(
          function () { msg.textContent = 'Link copied'; }, function () { msg.textContent = u; });
      });
    });
  </script>''' % {"title": esc(p["title"]), "badge": badge, "meta": meta, "figure": figure, "excerpt": esc(p["excerpt"]),
                  "body": body_html(p), "wa": esc(wa), "fb": esc(fb), "url": esc(url), "nav": nav, "recent": recent,
                  "cats": cats, "related": "".join(card(x) for x in related)}

    page = drop_script(replace_main(tpl, main), "news.js")
    image = p.get("image", "")
    if image.endswith(".webp") and (ROOT / (image[:-5] + ".jpg")).exists():
        image = image[:-5] + ".jpg"  # JPG preview works on every social network
    page = set_head(page, p["title"] + " | PATO", p["excerpt"], url, image or None, "article")
    article = {"@context": "https://schema.org", "@type": "NewsArticle", "headline": p["title"], "description": p["excerpt"],
               "datePublished": p["date"], "dateModified": p["date"], "mainEntityOfPage": url,
               "author": {"@type": "Organization", "name": "PATO Secretariat", "url": DOMAIN},
               "publisher": {"@type": "Organization", "name": "Pakistan Association of Tour Operators",
                             "logo": {"@type": "ImageObject", "url": DOMAIN + "images/pato-logo.png"}}}
    if image:
        article["image"] = [DOMAIN + image]
    page = add_ld(page, article, breadcrumbs(("Home", DOMAIN), ("News & events", DOMAIN + "news.html"), (p["title"], url)))
    return relink(page)


# ---------------------------------------------------------------- main
def write_qr(members):
    if qr_svg("test") is None:
        print("WARNING: qrcode package not installed (pip install qrcode); member QR codes not updated")
        return
    out = ROOT / "members" / "qr"
    out.mkdir(exist_ok=True)
    keep = set()
    for m in members:
        name = m["id"] + ".svg"
        keep.add(name)
        (out / name).write_text(qr_svg(verify_url(m)), encoding="utf-8", newline="\n")
    for old in out.glob("*.svg"):
        if old.name not in keep:
            old.unlink()
    print("members/qr/: %d QR codes" % len(keep))


def main():
    members = json.loads((ROOT / "data" / "members.json").read_text(encoding="utf-8"))["members"]
    news = json.loads((ROOT / "data" / "news.json").read_text(encoding="utf-8"))["posts"]
    news = sorted(news, key=lambda p: p["date"], reverse=True)
    mtpl = (ROOT / "member.html").read_text(encoding="utf-8")
    ntpl = (ROOT / "news-post.html").read_text(encoding="utf-8")
    write("members", [(m["id"] + ".html", member_page(mtpl, m)) for m in members])
    write_qr(members)
    write("news", [(p["id"] + ".html", news_page(ntpl, news, i)) for i, p in enumerate(news)])


if __name__ == "__main__":
    main()
