#!/usr/bin/env python3
"""Replace the stand-in domain with your real one, everywhere it is used.

Usage (from the project folder):
    python3 tools/set-domain.py https://yourdomain.com

Files changed: index.html, project.html, robots.txt, sitemap.xml
Run it once, after you know your address (a custom domain or your
*.netlify.app address). Safe to run again with a different address only if
you first put the stand-in back; otherwise use find-and-replace.
"""
import pathlib
import sys

STAND_IN = "https://TODO-your-domain.example"
FILES = ["index.html", "project.html", "robots.txt", "sitemap.xml"]

if len(sys.argv) != 2 or not sys.argv[1].startswith("https://"):
    sys.exit("Usage: python3 tools/set-domain.py https://yourdomain.com")

new = sys.argv[1].rstrip("/")
root = pathlib.Path(__file__).resolve().parent.parent
total = 0
for name in FILES:
    path = root / name
    text = path.read_text(encoding="utf-8")
    count = text.count(STAND_IN)
    path.write_text(text.replace(STAND_IN, new), encoding="utf-8")
    total += count
    print(f"{name}: {count} replaced")
print(f"Done. {total} places now point to {new}")
