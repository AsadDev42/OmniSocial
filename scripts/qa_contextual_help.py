"""Help journeys under the GitHub Pages project path with an isolated browser."""

import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8936"
BASE = ORIGIN + "/OmniSocial/"
HELP = BASE + "help.html"
CAPTION = "A synthetic first post from the Help guide"


def exercise(browser, width, theme):
    mobile = width < 700
    ctx = browser.new_context(viewport={"width": width, "height": 900}, has_touch=mobile,
                              is_mobile=mobile, color_scheme=theme,
                              permissions=["clipboard-read", "clipboard-write"])
    requests = []
    companion_probes = []
    exceptions = []

    def serve(route):
        url = urlsplit(route.request.url)
        if url.geturl() == "http://localhost:4000/ready" and route.request.method == "GET":
            companion_probes.append(url.geturl())
            return route.abort()
        if (url.netloc != "localhost:8936" or not url.path.startswith("/OmniSocial/")
                or "/api/" in url.path or route.request.method != "GET"):
            requests.append(route.request.url)
            return route.abort()
        file = ROOT / url.path.removeprefix("/OmniSocial/").strip("/")
        if file.is_dir():
            file /= "index.html"
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)

    ctx.route("**/*", serve)
    if theme == 'dark':
        ctx.add_init_script("if (window === top) { localStorage.setItem('sm-theme-version','2');localStorage.setItem('sm-theme','dark'); }")
    p = ctx.new_page()
    p.on("pageerror", lambda error: exceptions.append(str(error)))
    p.set_default_timeout(5500)
    post_date = (datetime.now(timezone.utc).date() + timedelta(days=7)).isoformat()
    L = p.locator

    def hit(locator):
        if mobile:
            locator.tap()
        else:
            locator.focus()
            p.keyboard.press("Enter")

    def help_screen():
        expect(p.get_by_role("heading", name="Help", exact=True)).to_be_visible()
        assert p.evaluate("document.documentElement.scrollWidth === innerWidth")

    def clean():
        assert not requests, requests
        assert not exceptions, exceptions

    p.goto(BASE + "website/faq.html")
    expect(p.get_by_role("heading", name="Frequently asked questions")).to_be_visible()
    hit(L("footer").get_by_role("link", name="Help center", exact=True))
    expect(p).to_have_url(HELP)
    help_screen()

    # Preserve existing logo assets and expose the initial fork without a scroll.
    brand = L("a.page-brand")
    expect(brand).to_have_attribute("href", "website/")
    assert brand.locator("img").evaluate_all("images=>images.map(x=>x.getAttribute('src'))") == [
        "brand/omnisocial.svg", "brand/omnisocial-dark.svg"
    ]
    if theme == "light":
        expect(L("html")).to_have_attribute("data-theme", "light")
    else:
        expect(L("html")).not_to_have_attribute("data-theme", "light")
    visible_logo = brand.locator(".mark-light" if theme == "light" else ".mark-dark")
    expect(visible_logo).to_be_visible()
    assert visible_logo.evaluate("img=>img.naturalWidth") > 0
    icons = L("link[rel$=icon]").evaluate_all("links=>links.map(x=>x.getAttribute('href'))")
    assert icons == ["favicon.ico","favicon-32x32.png","icon-192.png","apple-touch-icon.png","favicon.svg"]
    assert "free social media scheduler" not in p.title().lower()
    assert "data stays on your device" not in L("main").inner_text().lower()

    choices = p.get_by_role("navigation", name="Choose how you work")
    expect(choices.get_by_role("link")).to_have_count(2)
    for link in choices.get_by_role("link").all():
        expect(link).to_be_in_viewport()
        assert link.bounding_box()["height"] >= 44
    if os.getenv("QA_HELP_SCREENSHOTS"):
        p.screenshot(path=Path(os.environ["QA_HELP_SCREENSHOTS"]) / f"help-{width}-{theme}.png")
    if not mobile:
        p.keyboard.press("Tab")
        expect(p.get_by_role("link", name="Skip to content")).to_be_focused()

    anchors = {"Backup":"backup", "Manual inbox":"manual-inbox", "Brand follow-ups":"outreach",
               "WhatsApp":"whatsapp", "Analytics":"analytics"}
    topics = p.get_by_role("navigation", name="Other help topics")
    for label, target in anchors.items():
        link = topics.get_by_role("link", name=label, exact=True)
        assert link.bounding_box()["height"] >= 44
        hit(link)
        expect(p).to_have_url(HELP + "#" + target)
        expect(L("#" + target)).to_be_in_viewport()
        p.go_back()
        help_screen()

    hit(choices.get_by_role("link", name="Plan a post in this browser", exact=False))
    expect(p).to_have_url(HELP + "#first-post")
    expect(L("#first-post")).to_be_in_viewport()
    expect(L('[aria-labelledby="first-post"]')).to_contain_text("never publishes a post for you")
    hit(p.get_by_role("link", name="Open Compose", exact=True))
    expect(p).to_have_url(BASE + "index.html#composer")
    expect(L("#s-entry")).to_be_visible()
    hit(L("#entry-manual"))
    expect(L("#s-composer")).to_be_visible()
    hit(L("#composer-add-account"))
    L("#ask-select").select_option(label="Instagram")
    hit(L("#ask-ok"))
    L("#ask-input").fill("@fixture_help_first_post")
    hit(L("#ask-ok"))
    L("#p-account").select_option("@fixture_help_first_post")
    L("#p-text").fill(CAPTION)
    L("#p-date").fill(post_date)
    L("#p-time").fill("10:30")
    L("#p-tz").select_option("UTC")
    L("#p-status").select_option("ready")
    hit(L("#add-post-btn"))
    assert len(p.evaluate("JSON.parse(localStorage.getItem('sm-posts')||'[]')")) == 1

    p.goto(HELP + "#first-post")
    hit(p.get_by_role("link", name="Queue", exact=True))
    expect(p).to_have_url(BASE + "index.html#queue")
    row = L("#posts .item").filter(has_text=CAPTION)
    expect(row).to_contain_text(post_date)
    expect(row).to_contain_text("Manual publishing")
    expect(row.get_by_role("button", name="Mark as posted", exact=True)).to_be_visible()
    hit(row.get_by_role("button", name="Copy caption", exact=True))
    assert p.evaluate("navigator.clipboard.readText()") == CAPTION
    p.reload()
    expect(row).to_contain_text("Ready")
    assert p.evaluate("JSON.parse(localStorage.getItem('sm-posts'))[0].status") == "ready"

    clean()
    assert not companion_probes

    # These links reach the actual sign-in and connected workspace UI; no auth or OAuth.
    p.goto(HELP)
    hit(choices.get_by_role("link",name="Set up a connected workspace",exact=False))
    expect(p).to_have_url(HELP + "#team-access")
    expect(L("#team-access")).to_be_in_viewport()
    hit(p.get_by_role("link",name="invite them to your workspace",exact=True))
    expect(p).to_have_url(HELP + "#invite-teammate")
    expect(L("#invite-teammate")).to_be_in_viewport()
    expect(L('[aria-labelledby="invite-teammate"]')).to_contain_text("OmniSocial does not send the message.")
    expect(L('[aria-labelledby="invite-teammate"]')).to_contain_text("Open email draft")
    p.goto(HELP+"#team-access")
    hit(p.get_by_role("link",name="Connections",exact=True))
    expect(p).to_have_url(BASE + "index.html#connect")
    expect(L("#s-connect")).to_be_visible()
    hit(L("#s-connect").get_by_role("button",name="Sign in to the server",exact=True))
    expect(p).to_have_url(BASE + "index.html#settings")
    expect(L("#backend-anchor")).to_be_visible()
    expect(L("#be-url")).to_have_value("")
    expect(L("#be-signin-btn")).to_be_visible()

    for label, destination in (
        ("Settings","settings"),("Team","team"),("Media Library","library"),("Manual inbox","inbox"),
        ("Brand outreach","outreach"),("Open WhatsApp","whatsapp"),("Analytics","analytics"),("Sites & Funnels","sites")
    ):
        p.goto(HELP)
        hit(L(".help-section").get_by_role("link",name=label,exact=True))
        expect(p).to_have_url(BASE + "index.html#" + destination)
        expect(L("#s-" + destination)).to_be_visible()
    p.goto(BASE + "website/features.html")
    tasks = L(".workflow-nav details")
    if not tasks.evaluate("el => el.open"):
        hit(tasks.locator("summary"))
    hit(tasks.get_by_role("link", name="Share a draft for review", exact=True))
    expect(L("#team-work")).to_be_visible()
    hit(p.get_by_role("link",name="Read the team invitation guide",exact=True))
    expect(p).to_have_url(HELP + "#invite-teammate")
    expect(L("#invite-teammate")).to_be_in_viewport()
    expect(L('[aria-labelledby="invite-teammate"]')).to_contain_text("Open email draft")
    clean()
    ctx.close()
    print(width, theme, "Help topic jumps, local account → Ready → Queue copy and reload, connected sign-in route, nine app links and existing team anchor;",
          len(companion_probes), "blocked WhatsApp readiness probes", flush=True)


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
        for viewport in (320,390,1440):
            for scheme in ("light","dark"):
                exercise(browser, viewport, scheme)
        browser.close()
