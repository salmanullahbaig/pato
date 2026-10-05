"""Run every site build step in the right order:

    python tools/build.py

1. sync_layout.py   shared header/footer, asset versions, breadcrumb data
2. build_pages.py   one page per member (members/) and news post (news/)
3. build_sitemap.py sitemap.xml

Run it after editing the menu/footer, any CSS/JS, data/members.json or
data/news.json.
"""
import pathlib
import runpy

TOOLS = pathlib.Path(__file__).resolve().parent
for step in ("sync_layout.py", "build_pages.py", "build_sitemap.py"):
    print("==>", step)
    runpy.run_path(str(TOOLS / step), run_name="__main__")
