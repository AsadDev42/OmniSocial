#!/usr/bin/env python3
"""Sitemap dobara banao: lastmod har file ki asal tabdeeli wali tareekh se.
Chalao: python3 update-sitemap.py  (release se pehle)"""
import datetime, pathlib, subprocess
R = pathlib.Path(__file__).resolve().parent
PAGES = [("website/", "website/index.html", "weekly", "1.0"),
         ("website/features.html", "website/features.html", "monthly", "0.7"),
         ("website/publishing.html", "website/publishing.html", "monthly", "0.7"),
         ("website/platforms.html", "website/platforms.html", "monthly", "0.7"),
         ("website/compare.html", "website/compare.html", "monthly", "0.7"),
         ("website/automation.html", "website/automation.html", "monthly", "0.7"),
         ("website/changelog.html", "website/changelog.html", "monthly", "0.7"),
         ("website/pricing.html", "website/pricing.html", "monthly", "0.7"),
         ("website/roadmap.html", "website/roadmap.html", "monthly", "0.7"),
         ("website/faq.html", "website/faq.html", "monthly", "0.7"),
         ("website/tools/", "website/tools/index.html", "monthly", "0.6"),
         ("website/tools/character-counter.html", "website/tools/character-counter.html", "monthly", "0.6"),
         ("website/tools/utm-builder.html", "website/tools/utm-builder.html", "monthly", "0.6"),
         ("website/tools/best-time-calculator.html", "website/tools/best-time-calculator.html", "monthly", "0.6"),
         ("help.html", "help.html", "monthly", "0.6"),
         ("privacy.html", "privacy.html", "monthly", "0.3"),
         ("terms.html", "terms.html", "monthly", "0.3")]

def page_lastmod(rel_file: str) -> str:
    try:
        dirty = subprocess.run(
            ["git", "status", "--porcelain", "--", rel_file],
            cwd=R, capture_output=True, text=True, check=False, timeout=5,
        )
        if dirty.returncode == 0 and dirty.stdout.strip():
            return datetime.datetime.fromtimestamp((R / rel_file).stat().st_mtime, datetime.timezone.utc).date().isoformat()
        res = subprocess.run(
            ["git", "log", "-1", "--format=%ct", "--", rel_file],
            cwd=R, capture_output=True, text=True, check=False, timeout=5,
        )
        if res.returncode == 0 and res.stdout.strip().isdigit():
            return datetime.datetime.fromtimestamp(int(res.stdout.strip()), datetime.timezone.utc).date().isoformat()
    except OSError:
        pass
    return datetime.datetime.fromtimestamp((R / rel_file).stat().st_mtime, datetime.timezone.utc).date().isoformat()

rows = []
for loc, file, freq, pri in PAGES:
    mtime = page_lastmod(file)
    rows.append(f"  <url>\n    <loc>https://asaddev42.github.io/OmniSocial/{loc}</loc>\n"
                f"    <lastmod>{mtime}</lastmod>\n    <changefreq>{freq}</changefreq>\n"
                f"    <priority>{pri}</priority>\n  </url>")
(R / "sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n'
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + "\n".join(rows)
    + "\n</urlset>\n",
    encoding="utf-8",
    newline="\n",
)
print("sitemap.xml updated")
