"""Validate canonical marketing metadata in the release source, not indexing."""
from datetime import date, timezone, datetime
from html.parser import HTMLParser
from pathlib import Path
import json
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://asaddev42.github.io/OmniSocial/"

class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonical = []
        self.meta = {}
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonical.append(attrs.get("href"))
        if tag == "meta" and (key := attrs.get("property", attrs.get("name"))):
            self.meta[key] = attrs.get("content", "")

def parse(path):
    markup = (ROOT / path).read_text(encoding="utf-8")
    head = Head()
    head.feed(markup.split("</head>", 1)[0])
    return head, markup

def asset(url):
    assert url.startswith(BASE), url
    path = (ROOT / url.removeprefix(BASE)).resolve()
    assert path.is_relative_to(ROOT) and path.is_file(), url

urls = ElementTree.parse(ROOT / "sitemap.xml").findall("{*}url")
dates = {entry.findtext("{*}loc"): entry.findtext("{*}lastmod") for entry in urls}
assert len(urls) == len(dates) == 17
for url, lastmod in dates.items():
    assert url.startswith(BASE) and date.fromisoformat(lastmod) <= datetime.now(timezone.utc).date()
    path = url.removeprefix(BASE)
    head, _ = parse(path + "index.html" if path.endswith("/") else path)
    assert head.canonical == [url] and head.meta["og:url"] == url, url
    assert "noindex" not in head.meta["robots"].lower(), url
    for key in ("description", "og:title", "og:description", "og:image:alt", "twitter:image:alt"):
        assert head.meta[key].strip(), (url, key)
    assert head.meta["twitter:card"] == "summary_large_image"
    assert head.meta["og:image"] == head.meta["twitter:image"]
    asset(head.meta["og:image"])

home, markup = parse("website/index.html")
graph = json.loads(markup.split('<script type="application/ld+json">', 1)[1].split("</script>", 1)[0])["@graph"]
website = next(g for g in graph if g["@type"] == "WebSite")
assert date.fromisoformat(dates[BASE + "website/"]) >= date.fromisoformat(website["dateModified"])
for path in ("platforms.html", "compare.html", "pricing.html"):
    assert date.fromisoformat(dates[BASE + "website/" + path]) >= date(2026, 12, 16), path
assert "noindex" in parse("index.html")[0].meta["robots"]
assert "noindex" in parse("404.html")[0].meta["robots"]
assert f"Sitemap: {BASE}sitemap.xml" in (ROOT / "robots.txt").read_text(encoding="utf-8")
print("17 source routes: canonical, date, OG/Twitter images and crawler intent consistent; app and 404 excluded.")
