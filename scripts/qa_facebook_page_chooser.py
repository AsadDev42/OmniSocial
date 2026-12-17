"""OAuth callback fragment → explicit Page chooser; fixture only, never contact Meta."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import os

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://127.0.0.1:8996"
TOKEN = "omni_sel_" + "x" * 32
PAGES = [{"external_account_id":"7831001","handle":"Page One","name":"Page One","platform":"Facebook Page"},
         {"external_account_id":"7831002","handle":"Page Two","name":"Page Two","platform":"Facebook Page"}]

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (390,1440):
        context = b.new_context(viewport={"width":width,"height":880},service_workers="block")
        seed = {"sm-backend":{"url":BASE,"email":"page-qa@example.invalid","token":"fixture-session"},"sm-workspace-id":1}
        context.add_init_script("for (const [k,v] of Object.entries("+json.dumps(seed)+")) localStorage.setItem(k,JSON.stringify(v));")
        calls = []
        external = []

        def route(r):
            url = urlsplit(r.request.url)
            if url.netloc != urlsplit(BASE).netloc:
                external.append(r.request.url)
                return r.abort()
            if url.path == "/api/oauth/connect/facebook/pages/preview" and r.request.method == "POST":
                calls.append(("preview",r.request.post_data_json))
                return r.fulfill(json={"ok":True,"provider":"facebook","pages":PAGES})
            if url.path == "/api/oauth/connect/facebook/pages" and r.request.method == "POST":
                calls.append(("save",r.request.post_data_json))
                return r.fulfill(status=201,json={"ok":True,"connections":[{**PAGES[1],"status":"connected"}]})
            if url.path == "/api/workspaces":
                return r.fulfill(json={"workspaces":[{"id":1,"name":"Fixture workspace","role":"owner"}]})
            if url.path == "/api/connections":
                return r.fulfill(json={"connections":[],"workspace_id":1,"role":"owner"})
            if url.path.startswith("/api/"):
                return r.fulfill(json={}) if r.request.method == "GET" else r.abort()
            f = ROOT / (url.path.lstrip("/") or "index.html")
            return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)

        context.route("**/*",route)
        page = context.new_page()
        page.goto(BASE+"/index.html#connect?connected=facebook&selection_token="+TOKEN)
        expect(page).to_have_url(BASE+"/index.html#connect")
        root = page.locator('.facebook-page-chooser[data-provider="facebook"]')
        expect(root).to_be_visible()
        expect(root.get_by_text("Page Two · ID",exact=False)).to_be_visible()
        assert calls == [("preview",{"workspace_id":1,"selection_token":TOKEN})],calls
        assert page.evaluate("(token)=>!JSON.stringify(localStorage).includes(token)",TOKEN)
        save = root.get_by_role("button",name="Connect selected Pages")
        expect(save).to_be_disabled()
        page.get_by_role("checkbox",name="Page Two · ID 7831002").check()
        expect(save).to_be_enabled()
        assert len(calls)==1
        save.click()
        expect(page.locator("#toast")).to_contain_text("Facebook Page connected")
        assert calls[-1] == ("save",{"workspace_id":1,"selection_token":TOKEN,"selected_ids":["7831002"]}),calls
        expect(root.get_by_role("button",name="Connect selected Pages")).to_be_hidden()
        assert not external,external
        context.close()
        print(f"{width}px PASS fragment scrub, no storage and no automatic connection; selected exact Page only")
    b.close()
