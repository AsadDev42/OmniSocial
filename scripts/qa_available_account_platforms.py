"""Available platforms are opt-in shortcuts to the one Social accounts editor."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright
ROOT = Path(os.environ.get("OMNI_QA_ROOT", Path(__file__).resolve().parents[1]))
HOST = "accounts-platforms.test"
BASE = f"http://{HOST}/"
NINE = ("Facebook Page", "Instagram", "Google Business Profile", "LinkedIn Profile", "TikTok",
        "YouTube", "Pinterest", "Threads", "Bluesky")
H = "@sample_accounts_catalog"
defs = (ROOT / "app.js").read_text(encoding="utf-8").split("const PLATFORM_DEFS=", 1)[1].split(";\nconst LIMITS=", 1)[0]
expected_buttons = {f"Add {entry['name']} account" for entry in json.loads(defs)}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (320, 390, 1440):
        touch=width<500
        c=browser.new_context(viewport={"width":width,"height":910},is_mobile=touch,has_touch=touch,
                              service_workers="block",reduced_motion="reduce")
        foreign=[]
        def assets(r):
            url=urlsplit(r.request.url)
            f=ROOT/(url.path.strip("/") or "index.html")
            if url.netloc==HOST and r.request.method=="GET" and not url.path.startswith("/api/") and f.is_file():
                return r.fulfill(path=f)
            foreign.append(url.netloc+url.path)
            return r.abort()
        c.route("**/*",assets)
        p=c.new_page();errors=[];p.on("pageerror",lambda e:errors.append(str(e)))
        p.set_default_timeout(5500);p.goto(BASE+"#accounts")
        a=p.locator
        rows=a("#accounts-list .item")
        expect(rows).to_have_count(0)
        expect(a("#accounts-list")).to_contain_text("No accounts yet")
        def click(el):
            el.tap() if touch else el.click()
        section=p.get_by_role("region",name="Available platforms",exact=True)
        if os.getenv("EXPECT_BASELINE_NO_CATALOG"):
            expect(section).to_have_count(0)
            click(p.get_by_role("button",name="Add account",exact=True))
            expect(a("#qa-platform")).to_have_value("")
            print(width,"BASELINE: available platforms not represented on Social accounts; can only choose via generic editor",flush=True)
            c.close()
            continue
        expect(section).to_be_visible()
        expect(section).to_contain_text("This does not connect")
        assert section.locator("button:visible").count()==9
        dialog=p.get_by_role("dialog",name="Add account",exact=True)
        for name in NINE:
            button=section.get_by_role("button",name=f"Add {name} account",exact=True)
            expect(button).to_be_visible()
            assert button.bounding_box()["height"] >= (44 if touch else 40)
            click(button)
            expect(dialog).to_be_visible()
            expect(a("#qa-platform")).to_have_value(name)
            expect(a("#qa-handle")).to_be_focused()
            click(dialog.get_by_role("button",name="Cancel",exact=True))
            expect(dialog).to_be_hidden()
            expect(button).to_be_focused()
            expect(rows).to_have_count(0)
        assert p.evaluate("localStorage.getItem('sm-accounts-list')") is None
        extra=section.locator("details")
        expect(extra).not_to_have_attribute("open","")
        assert section.get_by_role("button",name="Add LinkedIn Page account",exact=True).count()==0
        click(extra.locator("summary"))
        all_buttons = section.locator("button:visible")
        expect(all_buttons).to_have_count(len(expected_buttons))
        assert set(all_buttons.evaluate_all("(es) => es.map(x=>x.getAttribute('aria-label'))")) == expected_buttons
        for name in ("Facebook Page","Facebook Group","LinkedIn Profile","LinkedIn Page","Bluesky"):
            button=section.get_by_role("button",name=f"Add {name} account",exact=True)
            click(button)
            expect(a("#qa-platform")).to_have_value(name)
            a("#qa-handle").fill(H)
            click(dialog.get_by_role("button",name="Save account",exact=True))
            expect(dialog).to_be_hidden()
            saved=p.get_by_role("button",name=f"Connection details for {name} {H}",exact=True)
            expect(saved).to_have_count(1)
            expect(saved).to_be_focused()
        expect(rows).to_have_count(5)
        click(section.get_by_role("button",name="Add LinkedIn Page account",exact=True))
        a("#qa-handle").fill(H.upper())
        click(dialog.get_by_role("button",name="Save account",exact=True))
        expect(dialog).to_be_visible()
        expect(a("#qa-save-status")).to_contain_text("already in your list")
        a("#qa-handle").press("Escape")
        expect(dialog).to_be_hidden()
        click(p.get_by_role("button",name="Add account",exact=True))
        expect(a("#qa-platform")).to_have_value("")
        expect(a("#qa-platform")).to_be_focused()
        click(dialog.get_by_role("button",name="Cancel",exact=True))
        p.reload()
        expect(rows).to_have_count(5)
        expect(a("#acc-count")).to_have_text("5 / 5 accounts")
        assert section.locator("button:visible").count()==9
        expect(rows.filter(has_text="Facebook Group")).to_contain_text("Manual only")
        expect(rows.filter(has_text="Facebook Page")).to_contain_text("Not connected")
        assert p.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
        assert not foreign and not errors,(foreign,errors)
        print(width,"PASS visible nine shortcuts; every catalog choice; exact single editor, focus and cancel; separate Facebook/LinkedIn variants and Bluesky save/reload; duplicates rejected; no provider or phantom rows",flush=True)
        c.close()
    browser.close()
