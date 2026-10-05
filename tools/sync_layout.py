"""Stamp the shared header and footer into every page.

The site has no build step: each page is a complete HTML file you can edit
directly. The header (with its dropdown menus) and footer live once in
_layout/header.html and _layout/footer.html. After changing either, run:

    python tools/sync_layout.py              (all pages)
    python tools/sync_layout.py about.html   (just these)

Each page marks where they go:

    <!-- LAYOUT:HEADER -->  ...  <!-- /LAYOUT:HEADER -->
    <!-- LAYOUT:FOOTER -->  ...  <!-- /LAYOUT:FOOTER -->

and can set two attributes on <body>:

    data-section="news"    highlights that top-level menu item
    data-header="overlay"  transparent header over a dark hero (homepage)

Links pointing at the current file get aria-current="page", and local CSS/JS
links get a ?v=<hash> so browsers always load the latest version. Run it
after editing any CSS or JS file too.
"""
import hashlib
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
HEADER = (ROOT / "_layout" / "header.html").read_text(encoding="utf-8").rstrip() + "\n"
FOOTER = (ROOT / "_layout" / "footer.html").read_text(encoding="utf-8").rstrip() + "\n"

BLOCK = r"(<!-- LAYOUT:{0} -->\n)(.*?)(  <!-- /LAYOUT:{0} -->)"


def render_header(page, body_attrs):
    section = re.search(r'data-section="([^"]+)"', body_attrs)
    overlay = 'data-header="overlay"' in body_attrs
    html = HEADER.replace("{{HEADER_MOD}}", " site-header--overlay" if overlay else "")
    if section:
        html = html.replace(
            'data-section="%s"' % section.group(1),
            'data-section="%s" data-current' % section.group(1),
        )
    return mark_current(html, page)


def mark_current(html, page):
    """aria-current on links to this page (menu and footer, not the logo)."""
    return re.sub(
        r'<a ((?:class="(?!brand)[^"]*" )?)href="%s"' % re.escape(page),
        r'<a \1href="%s" aria-current="page"' % page,
        html,
    )


def version_assets(text):
    """Add ?v=<content hash> to local CSS/JS links so browsers never keep a
    stale copy after an update (the hash changes only when the file does)."""
    def repl(m):
        attr, path = m.group(1), m.group(2)
        f = ROOT / path
        if not f.exists():
            return m.group(0)
        digest = hashlib.md5(f.read_bytes()).hexdigest()[:8]
        return '%s="%s?v=%s"' % (attr, path, digest)
    return re.sub(r'\b(href|src)="((?:css|js)/[\w./-]+\.(?:css|js))(?:\?v=\w+)?"', repl, text)


def sync(path):
    text = path.read_text(encoding="utf-8")
    body = re.search(r"<body([^>]*)>", text)
    if not body or "<!-- LAYOUT:HEADER -->" not in text:
        return False
    header = render_header(path.name, body.group(1))
    footer = mark_current(FOOTER, path.name)
    new = re.sub(BLOCK.format("HEADER"), lambda m: m.group(1) + header + m.group(3), text, flags=re.S)
    new = re.sub(BLOCK.format("FOOTER"), lambda m: m.group(1) + footer + m.group(3), new, flags=re.S)
    new = version_assets(new)
    if new != text:
        path.write_text(new, encoding="utf-8", newline="\n")
        print("updated", path.name)
    return True


if __name__ == "__main__":
    # optional file names: python tools/sync_layout.py about.html news.html
    pages = [ROOT / a for a in sys.argv[1:]] or sorted(ROOT.glob("*.html"))
    skipped = [p.name for p in pages if not sync(p)]
    if skipped:
        print("no layout markers (left alone):", ", ".join(skipped), file=sys.stderr)
