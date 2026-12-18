"""OmniSocial shell + visible-entry UX regression; uses an isolated, offline fixture."""
import mimetypes
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = "http://127.0.0.1:8765/"
MOBILE_PRIMARY = ("dashboard", "composer", "queue", "calendar")
DESTINATIONS = MOBILE_PRIMARY + (
    "assistant", "library", "inbox", "comments", "contacts", "outreach", "whatsapp", "analytics",
    "competitors", "campaigns", "sites", "accounts", "team", "settings",
)


def offline(route):
    u = urlparse(route.request.url)
    if u.hostname != "127.0.0.1":
        return route.abort()
    p = ROOT / (u.path.lstrip("/") or "index.html")
    if not p.is_file() or not p.resolve().is_relative_to(ROOT):
        return route.fulfill(status=404)
    return route.fulfill(path=p,content_type=mimetypes.guess_type(p.name)[0] or "application/octet-stream")


def run(browser, width, dark, thorough, locale="en"):
    phone = width <= 760
    page = browser.new_page(viewport={"width": width,"height": 690 if width <= 390 else 820},
                            has_touch=phone, service_workers="block", accept_downloads=True)
    page.route("**/*",offline)
    page.add_init_script(f'''
        localStorage.setItem("sm-onboard-manual","1");
        localStorage.setItem("sm-onboard-done","1");
        localStorage.setItem("sm-theme-version","2");
        localStorage.setItem("sm-locale","{locale}");
        localStorage.setItem("sm-theme","{'dark' if dark else 'light'}");
    ''')
    page.goto(URL, wait_until="load")
    expect(page.locator(".shell-header-actions")).to_be_visible()
    page.evaluate("document.fonts.ready")
    theme = "dark" if dark else "light"
    expect(page.locator("html")).to_have_attribute("data-theme",theme)
    if locale == "ur":
        expect(page.locator("html")).to_have_attribute("dir","rtl")

    def go(r):
        if phone and r not in MOBILE_PRIMARY:
            page.locator("#more-open").click()
            expect(page.locator("#more-sheet")).to_be_visible()
            page.locator(f'#more-list [data-more-section="{r}"]').click()
        elif not phone and r == "settings":
            page.locator("#nav-settings").click()
        else:
            nav = "#bottomnav" if phone else ".app-sidebar"
            item=page.locator(f'{nav} button[data-s="{r}"]')
            if not phone and r in ("campaigns","sites") and not item.is_visible():
                page.locator("#nav-extra-tools > summary").click()
            item.click()
        expect(page.locator(f'main > #s-{r}.active')).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.locator(f'#s-{r}').evaluate('e => e.scrollWidth <= e.clientWidth'), r

    geometry = page.evaluate("""() => {
       const eligible = el => el && el.getBoundingClientRect().width && getComputedStyle(el).visibility !== 'hidden';
       const nodes = [document.querySelector('#cmd-open'), document.querySelector('.shell-header-actions'),
          ...document.querySelectorAll('.shell-brand-mobile img')].filter(eligible);
       const rects = nodes.map(e => e.getBoundingClientRect());
       const overlap = rects.some((a,i) => rects.some((b,j) => i<j && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top));
       return {overlap, bounds:rects.every(r=>r.left >= -1 && r.right <= innerWidth+1), height:document.querySelector('.app-header').offsetHeight};
    }""")
    assert geometry["bounds"] and not geometry["overlap"], (width,geometry)
    if width <= 600:
        assert geometry["height"] <= 66, geometry
    if phone:
        assert page.locator("#bottomnav button").evaluate_all("""els=>els.every(e=>{
          const x=e.getBoundingClientRect(), label=e.querySelector('.shell-bottom-label').getBoundingClientRect();
          return x.height>=44 && label.left>=x.left-1 && label.right<=x.right+1;
        })""")

    for btn, panel in (("#header-profile-btn","#header-profile-menu"),("#header-notif-btn","#header-notif-menu")):
        page.locator(btn).press("Enter")
        pop = page.locator(panel)
        expect(pop).to_be_visible()
        if panel == "#header-profile-menu":
            expect(pop.locator('[data-profile-act="accounts"],[data-profile-act="team"]')).to_have_count(0)
        ok = pop.evaluate("""p=>{
            const r=p.getBoundingClientRect(), h=document.querySelector('header.app-header').getBoundingClientRect();
            const bar=document.querySelector('#bottomnav').getBoundingClientRect();
            return r.left>=-1 && r.right<=innerWidth+1 && r.top>=h.bottom-1 &&
                   r.bottom<=(bar.height?bar.top:innerHeight)+1;
        }""")
        assert ok, (width,panel,pop.bounding_box())
        page.keyboard.press("Escape")
        expect(pop).to_be_hidden()
        expect(page.locator(btn)).to_be_focused()

    if thorough:
        for r in DESTINATIONS:
            go(r)
        # Start at the visible calls to action, not direct target hashes.
        go("dashboard")
        page.locator("#overview-compose").click()
        expect(page.locator("#s-composer.active #p-text")).to_be_editable()
        page.locator("#p-text").fill("UI QA private draft")
        page.wait_for_function("""() => JSON.parse(localStorage.getItem('sm-composer-draft-v2')||'{}').text === 'UI QA private draft'""")
        page.reload(wait_until="load")
        expect(page.locator("#p-text")).to_have_value("UI QA private draft")
        go("calendar")
        page.locator('#s-calendar [data-plan-view="queue"]').click()
        expect(page.locator("#s-queue.active")).to_be_visible()
        go("accounts")
        page.locator("#add-account-btn").click()
        expect(page.locator("#account-add-dialog")).to_be_visible()
        page.keyboard.press("Escape")
        expect(page.locator("#account-add-dialog")).to_be_hidden()
        page.get_by_role("button", name="Manage connections", exact=True).click()
        expect(page.locator("#connections-title")).to_be_visible()
        page.get_by_role("button", name="Back to accounts", exact=True).click()
        expect(page.locator("#accounts-title")).to_be_visible()
        go("inbox")
        page.get_by_role("button", name="Log message", exact=True).click()
        expect(page.locator("#in-capture")).to_be_visible()
        page.locator("#in-cancel").click()
        expect(page.locator("#in-capture")).to_be_hidden()
        go("comments")
        expect(page.locator("#comments-title")).to_be_visible()
        go("settings")
        backup = page.get_by_role("button",name="Export backup",exact=True)
        page.keyboard.press("Tab")
        backup.evaluate("""e=>{
           const y=scrollY+e.getBoundingClientRect().top;
           scrollTo(0,y-3); e.focus({preventScroll:true});
        }""")
        expect(backup).to_be_focused()
        page.wait_for_function("""() => {
            const e=document.activeElement,r=e.getBoundingClientRect();
            const h=document.querySelector('.app-header').getBoundingClientRect();
            const b=document.querySelector('#bottomnav').getBoundingClientRect();
            const x=r.x+r.width/2,y=r.y+r.height/2;
            return r.top>=h.bottom-1 && r.bottom<=(b.height?b.top:innerHeight)+1 &&
                e.contains(document.elementFromPoint(x,y));
        }""",timeout=5000)
        with page.expect_download() as download:
            backup.press("Enter")
        assert download.value.suggested_filename.endswith(".json")
        assert Path(download.value.path()).stat().st_size > 20
    page.close()
    print(f"PASS {width}px {theme} {locale}: header/nav/popovers" + (f" and {len(DESTINATIONS)} visible destinations plus 6 task journeys" if thorough else ""))


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
        for width in (320, 390, 600, 601, 760, 761, 1024, 1440):
            for dark in (False, True):
                run(browser,width,dark,width in (320, 1440))
        run(browser,320,False,False,"ur")
        run(browser,390,True,False,"ur")
        browser.close()
