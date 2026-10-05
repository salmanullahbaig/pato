"""Regenerate sitemap.xml from the pages, member register and news posts.

    python tools/build_sitemap.py

Run it after adding pages, members or news posts. Change DOMAIN if the
site moves.
"""
import datetime
import json
import pathlib
from urllib.parse import quote
from xml.sax.saxutils import escape

DOMAIN = "https://www.pato.org.pk/"
ROOT = pathlib.Path(__file__).resolve().parent.parent
SKIP = {"404.html", "styleguide.html", "member.html", "news-post.html"}  # templates / not for search
TODAY = datetime.date.today().isoformat()


def url(loc, priority, lastmod=TODAY):
    return "  <url><loc>%s</loc><lastmod>%s</lastmod><priority>%s</priority></url>" % (escape(loc), lastmod, priority)


def main():
    rows = [url(DOMAIN, "1.0")]
    for page in sorted(ROOT.glob("*.html")):
        if page.name in SKIP or page.name == "index.html":
            continue
        rows.append(url(DOMAIN + page.name, "0.8"))

    news = json.loads((ROOT / "data" / "news.json").read_text(encoding="utf-8"))
    for post in news["posts"]:
        rows.append(url(DOMAIN + "news/" + quote(post["id"]) + ".html", "0.7", post["date"]))

    members = json.loads((ROOT / "data" / "members.json").read_text(encoding="utf-8"))
    for m in members["members"]:
        rows.append(url(DOMAIN + "members/" + quote(m["id"]) + ".html", "0.6", members["updated"]))

    xml = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
           + "\n".join(rows) + "\n</urlset>\n")
    (ROOT / "sitemap.xml").write_text(xml, encoding="utf-8", newline="\n")
    print("sitemap.xml:", len(rows), "URLs")


if __name__ == "__main__":
    main()
