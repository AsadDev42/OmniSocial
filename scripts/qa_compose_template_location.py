"""Reusable captions have one home; Compose bulk paste remains a separate path."""
import json
import os
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://compose-tools.test/"
DRAFT = "Keep my original clip caption"
CUSTOM = "Saved launch hook from this browser."
BUILTIN = "Here is one thing to try when [problem]: [tip]."
SEED = {"sm-accounts-list": [{"name":"Instagram", "user":"@placement_fixture"}],
        "sm-custom":[{"kind":"template","name":"Saved launch hook","content":CUSTOM}]}
with BytesIO() as out:
    Image.new("RGB",(20,20),"purple").save(out,format="PNG")
    IMAGE = out.getvalue()


def run(browser, width):
    ctx = browser.new_context(viewport={"width":width,"height":900},has_touch=width<700,
                              service_workers="block",accept_downloads=True)
    ctx.add_init_script("if(top===window)for(const [k,v] of Object.entries("+json.dumps(SEED)+"))"
                        "if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v));")
    denied, errors = [], []
    def serve(route):
        req = route.request
        url = urlsplit(req.url)
        if url.netloc!="compose-tools.test" or req.method!="GET" or url.path.startswith("/api/"):
            denied.append((req.method,url.netloc,url.path))
            return route.abort()
        file = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
    ctx.route("**/*",serve)
    page=ctx.new_page()
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(BASE+"#composer")
    l=page.locator
    if l("#entry-manual").is_visible():
        l("#entry-manual").click()
    expect(l("#s-composer")).to_be_visible()
    expect(l("#s-composer [data-act=useTemplate]")).to_have_count(0)
    expect(l("#bulk-text")).to_be_hidden()
    l("#p-text").fill(DRAFT)
    l("#p-account").select_option("@placement_fixture")
    l("#composer-first-comment > summary").click()
    l("#p-comment").fill("Keep the first comment")
    l("#composer-schedule > summary").click()
    l("#p-date").fill("2027-02-10")
    l("#p-time").fill("10:23")
    l("#p-media-file").set_input_files({"name":"source.png","mimeType":"image/png","buffer":IMAGE})
    expect(l("#media-download-original")).to_be_visible()

    def browse():
        link=l("#browse-caption-templates")
        if not link.is_visible():
            l("#s-composer details.composer-tools:not([id]) > summary").click()
        link.press("Enter")
        expect(l("#library-captions")).to_be_focused()
        expect(page).to_have_url(BASE+"#library")

    browse()
    expect(l("#prompts [data-caption-example]")).to_have_count(6)
    expect(l("#prompts").get_by_text("Saved launch hook",exact=True)).to_have_count(1)
    l("#lib-search").fill("Reel hook")
    builtin=l("#prompts [data-caption-example]").filter(has_text="Reel hook")
    expect(builtin).to_be_visible()
    expect(l("#prompts [data-caption-example]:visible")).to_have_count(1)
    expect(l("#prompts").get_by_text("Saved launch hook",exact=True)).to_have_count(0)
    builtin.get_by_role("button",name="Use in Composer").click()
    expect(l("#ask-cancel")).to_be_focused()
    l("#ask-cancel").click()
    expect(l("#s-library")).to_be_visible()
    l("#lib-search").fill("")
    l("#prompts [data-library-saved]").filter(has_text="Saved launch hook").get_by_role("button",name="Use in Composer").click()
    expect(l("#ask-cancel")).to_be_focused()
    l("#ask-dialog").get_by_role("button",name="Append to caption").click()
    expect(l("#p-text")).to_have_value(DRAFT+"\n\n"+CUSTOM)
    browse()
    expect(l("#lib-search")).to_have_value("")
    builtin.get_by_role("button",name="Use in Composer").click()
    l("#ask-dialog").get_by_role("button",name="Append to caption").click()
    page.reload()
    expect(l("#p-text")).to_have_value(DRAFT+"\n\n"+CUSTOM+"\n\n"+BUILTIN)
    expect(l("#p-comment")).to_have_value("Keep the first comment")
    expect(l("#p-date")).to_have_value("2027-02-10")
    expect(l("#p-time")).to_have_value("10:23")
    expect(l("#p-account")).to_have_value("@placement_fixture")
    with page.expect_download() as download:
        l("#media-download-original").click()
    assert Path(download.value.path()).read_bytes()==IMAGE
    l("#cmd-open").click()
    l("#cmd-input").fill("Compose bulk posts")
    page.get_by_role("option",name="Compose bulk posts",exact=False).first.click()
    expect(l("#bulk-text")).to_be_focused()
    l("#bulk-text").fill("One independent bulk draft")
    l('[data-act="bulkAdd"]').click()
    expect(l("#p-text")).to_have_value(DRAFT+"\n\n"+CUSTOM+"\n\n"+BUILTIN)
    page.goto(BASE+"#queue")
    expect(l("#posts .item")).to_have_count(1)
    expect(l("#posts .item")).to_contain_text("One independent bulk draft")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not denied and not errors, (denied,errors)
    print(width,"canonical Library reuse keeps caption choices, date, account and original file; independent bulk command saves one draft",flush=True)
    ctx.close()


with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (320,390,1440):
        run(browser,width)
    browser.close()
