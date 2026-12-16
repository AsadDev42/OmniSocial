"""Check approved OmniSocial assets and that app and website still display them."""
import json
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath
import posixpath
from urllib.parse import urlsplit

def asset_bytes(file_path: Path) -> bytes:
    data = file_path.read_bytes()
    return data.replace(b"\r\n", b"\n") if file_path.suffix.lower() == ".svg" else data


root = Path(__file__).resolve().parents[1]
manifest = root / "docs/product/APPROVED-BRAND.sha256"
protected = {}
for line in manifest.read_text(encoding="utf-8").splitlines():
    digest, path = line.split(maxsplit=1)
    assert path not in protected, f"Duplicate approved path: {path}"
    file = root / path
    assert file.is_file(), f"Approved asset is missing: {path}"
    assert sha256(asset_bytes(file)).hexdigest() == digest, f"Approved asset changed: {path}"
    protected[path] = digest

# The companion builds from its own Docker context. Copies must stay byte-identical.
companion = root / "whatsapp-tool/apps/web/public"
for copy, approved in [
    ("omnisocial-icon.svg", "brand/icon-light.svg"),
    ("omnisocial-favicon.svg", "favicon.svg"),
]:
    assert (companion / copy).is_file(), f"Companion asset is missing: {copy}"
    assert sha256(asset_bytes(companion / copy)).hexdigest() == protected[approved], (
        f"Companion asset no longer matches {approved}: {copy}"
    )

class Branding(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.page = page
        self.images = set()
        self.icons = set()

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        src = data.get("src") if tag == "img" else data.get("href")
        if not src:
            return
        if tag == "img":
            destination = self.images
        elif tag == "link" and set((data.get("rel") or "").lower().split()) & {"icon", "apple-touch-icon"}:
            destination = self.icons
        else:
            return
        parts = urlsplit(src)
        if parts.netloc or parts.scheme:
            destination.add(src)  # An alternate logo origin does not count as an approved favicon.
        elif parts.path.startswith("/OmniSocial/"):
            destination.add(parts.path.removeprefix("/OmniSocial/"))
        else:
            destination.add(posixpath.normpath(str(PurePosixPath(self.page).parent / parts.path)))

pages = ["index.html", "help.html", "privacy.html", "terms.html", "404.html"]
pages += [path.relative_to(root).as_posix() for path in sorted((root / "website").glob("*.html"))]
identity = {"brand/omnisocial.svg", "brand/omnisocial-dark.svg"}
for page in pages:
    parser = Branding(page)
    parser.feed((root/page).read_text(encoding="utf-8"))
    if page != "404.html":  # This compact screen uses the product name in text, not a wordmark.
        assert identity <= parser.images, f"Both approved wordmarks must be present: {page}"
    assert not any(path.startswith("brand/") and path not in protected for path in parser.images), page
    assert parser.icons and parser.icons <= protected.keys(), f"Unapproved or missing favicon: {page}"
for name, theme in [("manifest.webmanifest", ""), ("manifest-light.webmanifest", "-light")]:
    parsed = json.loads((root/name).read_text(encoding="utf-8"))
    per_size = {f"icon-192{theme}.png", f"icon-512{theme}.png"}
    icons = {icon.get("src") for icon in parsed["icons"]}
    assert per_size == icons and icons <= protected.keys(), f"Install icons changed: {name}"
    for shortcut in parsed.get("shortcuts", []):
        assert {icon.get("src") for icon in shortcut.get("icons", [])} <= per_size, name
print(f"{len(protected)} approved assets match the freeze; {len(pages)} pages and 2 manifests checked.")
