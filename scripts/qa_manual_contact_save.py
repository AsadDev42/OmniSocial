"""Walk both local source-to-Contacts journeys in Chromium, with no provider access."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8928/"
SCREENSHOTS = Path(os.environ["QA_SCREENSHOTS"]) if os.environ.get("QA_SCREENSHOTS") else None

def color_metrics(p, locator):
    return locator.evaluate("""element => {
      const rgb = value => (value.match(/[\\d.]+/g) || []).map(Number);
      const color = rgb(getComputedStyle(element).color);
      let rgbBg = [255, 255, 255], parents = [];
      for(let e=element; e; e=e.parentElement) parents.unshift(e);
      for(const e of parents){
        const [r,g,b,a=1] = rgb(getComputedStyle(e).backgroundColor);
        if(a) rgbBg=rgbBg.map((v,i)=>v*(1-a)+[r,g,b][i]*a);
      }
      const L = channels => channels.slice(0,3).map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4)
        .reduce((a,v,i)=>a+v*[0.2126,0.7152,0.0722][i],0);
      const values = [L(color),L(rgbBg)].sort((a,b)=>b-a);
      return (values[0]+0.05)/(values[1]+0.05);
    }""")

def screenshot(locator, name):
    if SCREENSHOTS:
        locator.screenshot(path=SCREENSHOTS / name)

def saved(p):
    return p.evaluate("JSON.parse(localStorage.getItem('sm-contacts') || '[]')")

def reject(p, value=True):
    p.evaluate("value => { window.rejectContactsFixture=value; }", value)

def exact(p, route, user):
    p.goto(BASE + route)
    return p.locator("#inbox-list [data-inbox-id]" if route == "#inbox" else "#outreach-list .item").filter(has_text=user)

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox", "--disable-dev-shm-usage"])
    for w, h in ((320,568),(390,844),(1440,960)):
        for theme in ("light","dark"):
            c = b.new_context(viewport={"width":w,"height":h}, is_mobile=w<600, has_touch=w<600,
                              permissions=["clipboard-read","clipboard-write"], service_workers="block")
            traffic = []
            def serve(r):
                u = urlparse(r.request.url)
                if u.netloc != "localhost:8928" or u.path.startswith("/api/"):
                    traffic.append(u.geturl())
                    return r.abort()
                f = ROOT / (u.path.strip("/") or "index.html")
                return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
            c.route("**/*", serve)
            c.add_init_script("""(() => {
              const write = Storage.prototype.setItem;
              Storage.prototype.setItem = function(key, value) {
                if (key === "sm-contacts" && window.rejectContactsFixture)
                  throw new DOMException("Fixture: quota exceeded", "QuotaExceededError");
                return write.call(this,key,value);
              };
              if (!localStorage.getItem("sm-accounts-list"))
                localStorage.setItem("sm-accounts-list",JSON.stringify([{name:"Instagram — Fixture",user:"@fixture_studio"}]));
              localStorage.setItem("sm-theme",THEME);
            })()""".replace("THEME", json.dumps(theme)))
            p = c.new_page()
            p.set_default_timeout(4500)
            p.clock.set_fixed_time(datetime(2026,12,16,11,tzinfo=timezone.utc))
            L = p.locator
            def activate(locator):
                locator.tap() if w < 600 else locator.click()
            def fit():
                assert p.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1")
            p.goto(BASE+"#inbox")
            activate(L("#entry-manual"))
            activate(L("#in-log"))
            L("#in-platform").select_option("Instagram")
            L("#in-account").select_option("@fixture_studio")
            L("#in-sender").fill("@fixture_sender")
            L("#in-message").fill("Could we review a sample next week?")
            activate(L("#s-inbox [data-act=addInbox]"))
            row = L("#inbox-list [data-inbox-id]").filter(has_text="@fixture_sender")
            activate(row)
            reader = L("#in-reader")
            assert color_metrics(p, reader.locator(".in-meta").first) >= 4.5
            activate(reader.get_by_role("button",name="Write reply draft",exact=True))
            L("#ask-textarea").fill("Yes. Tuesday works for me.")
            activate(L("#ask-ok"))
            activate(reader.get_by_role("button",name="Copy reply",exact=True))
            assert p.evaluate("navigator.clipboard.readText()") == "Yes. Tuesday works for me."
            expect(reader).to_contain_text("send it in the original app")
            expect(row.locator(".in-status")).to_have_text("Reply draft saved")
            assert color_metrics(p, row.locator(".in-status")) >= 4.5

            reject(p)
            inbox_save = reader.get_by_role("button",name="Save to Contacts")
            activate(inbox_save)
            fit()
            screenshot(L("#s-inbox"), f"{os.getenv('QA_BUILD','current')}-inbox-{w}-{theme}.png")
            if os.getenv("QA_BEFORE"):
                expect(L("#toast")).to_contain_text("Saved @fixture_sender to Contacts")
                assert saved(p) == []
            else:
                alert = reader.get_by_role("alert")
                expect(alert).to_have_text("Contact not saved. Browser storage is full. Back up your data before freeing space, then try again.")
                assert color_metrics(p, alert) >= 4.5
                assert saved(p) == []
                expect(reader).to_contain_text("Yes. Tuesday works for me.")
                reject(p, False)
                activate(inbox_save)
                expect(alert).to_have_count(0)
                expect(L("#toast")).to_contain_text("Saved @fixture_sender to this browser’s Contacts")
                assert [x["handle"] for x in saved(p)] == ["@fixture_sender"]

            p.goto(BASE+"#outreach")
            L("#o-brand").fill("@fixture_brand")
            L("#o-from").select_option("@fixture_studio")
            L("#o-date").fill("2026-12-13")
            L("#o-issue").fill("Slow catalogue on mobile")
            activate(L("#s-outreach [data-act=addOutreach]"))
            brand = L("#outreach-list .item").filter(has_text="@fixture_brand")
            expect(brand).to_contain_text("First follow-up · Due today · 2026-12-16")
            ratio = color_metrics(p, brand.locator(".due"))
            brand.get_by_role("combobox").select_option("followup")
            expect(brand).to_contain_text("Second follow-up · Upcoming · 2026-12-20")
            assert not any(x["handle"]=="@fixture_brand" for x in saved(p))
            save_btn = brand.get_by_role("button",name="Save to Contacts")
            reject(p)
            save_btn.focus()
            p.keyboard.press("Enter")
            fit()
            screenshot(L("#s-outreach"), f"{os.getenv('QA_BUILD','current')}-outreach-{w}-{theme}.png")
            if os.getenv("QA_BEFORE"):
                expect(L("#toast")).to_contain_text("Saved @fixture_brand to Contacts")
                assert saved(p) == []
            else:
                alert = brand.get_by_role("alert")
                expect(alert).to_contain_text("Contact not saved")
                expect(save_btn).to_be_focused()
                assert color_metrics(p, alert) >= 4.5
                assert [x["handle"] for x in saved(p)] == ["@fixture_sender"]
                reject(p, False)
                activate(save_btn)
                expect(alert).to_have_count(0)
                expect(L("#toast")).to_contain_text("Saved @fixture_brand to this browser’s Contacts")
                before = saved(p)
                p.clock.set_fixed_time(datetime(2026,12,17,11,tzinfo=timezone.utc))
                reject(p)
                activate(save_btn)
                expect(alert).to_contain_text("Contact not saved")
                assert saved(p) == before
                reject(p, False)
                p.goto(BASE+"#contacts")
                expect(L("#s-contacts")).to_be_visible()
                expect(L("#s-contacts")).to_contain_text("@fixture_sender")
                expect(L("#s-contacts")).to_contain_text("@fixture_brand")
                p.reload()
                assert {x["handle"] for x in saved(p)} == {"@fixture_sender","@fixture_brand"}
                expect(L("#s-contacts")).to_contain_text("@fixture_sender")
                expect(L("#s-contacts")).to_contain_text("@fixture_brand")

                if w == 390 and theme == "dark":
                    # Capacity rejects new contact but still allows an exact existing update.
                    p.evaluate("""localStorage.setItem("sm-contacts",
                        JSON.stringify(JSON.parse(localStorage.getItem("sm-contacts"))
                          .filter(x=>x.handle === "@fixture_sender")
                          .concat(Array.from({length:1999},(_,i)=>({id:"capacity"+i,name:"Fixture "+i})))))""")
                    brand = exact(p, "#outreach", "@fixture_brand")
                    activate(brand.get_by_role("button",name="Save to Contacts"))
                    expect(brand.get_by_role("alert")).to_contain_text("2,000-contact limit")
                    assert len(saved(p)) == 2000 and any(x["id"] == "capacity1998" for x in saved(p))
                    row = exact(p, "#inbox", "@fixture_sender")
                    activate(row)
                    activate(reader.get_by_role("button",name="Save to Contacts"))
                    expect(L("#toast")).to_contain_text("Saved @fixture_sender to this browser’s Contacts")
                    assert len(saved(p)) == 2000 and any(x["id"] == "capacity1998" for x in saved(p))
                    p.evaluate('localStorage.setItem("sm-contacts", "{")')
                    activate(reader.get_by_role("button",name="Save to Contacts"))
                    expect(reader.get_by_role("alert")).to_contain_text("couldn’t read the existing list")
                    assert p.evaluate('localStorage.getItem("sm-contacts")') == "{"

            assert not traffic, traffic
            print(w, theme, "before: false success twice" if os.getenv("QA_BEFORE") else "after: verified save, failure, retry, and reload from both sources",
                  f"due badge contrast {ratio:.2f}:1", flush=True)
            c.close()
    b.close()
