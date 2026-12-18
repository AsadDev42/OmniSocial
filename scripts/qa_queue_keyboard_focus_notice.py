"""A first-run, keyboard-only local draft and its actionable notice."""
import math
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://queue-keys.test/"
HANDLE = "@north_qa_fixture"
CAPTION = "Fictional north studio keyboard draft"
COMMENT = "First line for later"
EDIT = '#posts button[data-act="editPost"]'
TRACK = """() => {
  window.queueReveals=[];
  const original=Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView=function(options) {
    if(this.matches('#posts button,#p-text'))window.queueReveals.push(this.dataset.act||this.id);
    return original.call(this,options);
  };
}"""
FRAME = "new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))"


def serve(route, traffic):
    req = route.request
    if not req.url.startswith(BASE) or req.method != "GET" or req.url.startswith(BASE + "api/"):
        traffic.append((req.method, req.url))
        return route.abort()
    filename = req.url.removeprefix(BASE).split("?", 1)[0] or "index.html"
    path = (ROOT / filename).resolve()
    return route.fulfill(path=path) if path.is_relative_to(ROOT) and path.is_file() else route.fulfill(status=404)


def work(browser, width, height, scale, overlap):
    traffic, errors, checkpoints = [], [], []
    with browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=scale,
                             reduced_motion="reduce") as context:
        context.route("**/*", lambda r: serve(r, traffic))
        page = context.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(8000)
        page.goto(BASE + "#dashboard")
        loc, keys = page.locator, page.keyboard
        cdp = context.new_cdp_session(page)
        cdp.send("Accessibility.enable")

        def ax(selector, role, name):
            expect(loc(selector)).to_be_focused()
            state = loc(selector).evaluate("""e=>{
              const r=e.getBoundingClientRect(),s=getComputedStyle(e);
              const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
              return [e.matches(':focus-visible'),e.contains(hit),s.outlineStyle,s.outlineWidth,hit?.id];
            }""")
            assert state[:4] == [True, True, "solid", "2px"], (selector, state, width, height)
            doc = cdp.send("DOM.getDocument")["root"]["nodeId"]
            node_id = cdp.send("DOM.querySelector", {"nodeId": doc, "selector": selector})["nodeId"]
            node = cdp.send("Accessibility.getPartialAXTree", {"nodeId": node_id, "fetchRelatives": False})["nodes"][0]
            focused = next((v["value"]["value"] for v in node.get("properties", []) if v["name"] == "focused"), False)
            assert (node["role"]["value"], node["name"]["value"], focused) == (role, name, True)
            checkpoints.append(selector)

        def tab(selector):
            for _ in range(120):
                if page.evaluate("sel=>document.activeElement.matches(sel)", selector):
                    return
                keys.press("Tab")
            raise AssertionError(f"{width}×{height} unreachable by Tab: {selector}")

        def search(query, section):
            keys.press("Control+k")
            expect(loc("#cmd-input")).to_be_focused()
            keys.type(query)
            expect(loc("#cmd-list [aria-selected=true]")).to_contain_text(query)
            keys.press("Enter")
            expect(loc("#s-" + section)).to_be_visible()

        tab("#entry-manual")
        ax("#entry-manual", "button", "Plan on this device")
        keys.press("Enter")
        expect(loc("#s-dashboard")).to_be_visible()
        search("Social accounts", "accounts")
        expect(loc("#accounts-list")).to_contain_text("No accounts yet")
        tab("#add-account-btn")
        ax("#add-account-btn", "button", "Add account")
        keys.press("Enter")
        ax("#qa-platform", "combobox", "Platform")
        keys.press("Home")
        keys.press("ArrowDown")
        expect(loc("#qa-platform")).to_have_value("Instagram")
        keys.press("Tab")
        ax("#qa-handle", "textbox", "Handle or username")
        keys.type(HANDLE)
        tab("#quick-account-form button[type=submit]")
        ax("#quick-account-form button[type=submit]", "button", "Save account")
        keys.press("Enter")
        expect(loc("#accounts-list")).to_contain_text(HANDLE)
        expect(loc("#account-add-dialog")).to_be_hidden()
        ax(f'#accounts-list button[data-connection-handle="{HANDLE}"]', "button",
           f"Connection details for Instagram {HANDLE}")
        search("Overview", "dashboard")
        tab("#overview-compose")
        ax("#overview-compose", "button", "New post")
        keys.press("Enter")
        ax("#p-text", "textbox", "Caption")
        expect(loc("#p-account")).to_have_value(HANDLE)
        expect(loc("#p-status")).to_have_value("draft")
        keys.type(CAPTION)
        tab("#p-comment")
        ax("#p-comment", "textbox", "First comment or hashtags")
        keys.type(COMMENT)
        tab("#add-post-btn")
        ax("#add-post-btn", "button", "Add to queue")
        keys.press("Enter")
        notice = loc("#toast")
        expect(notice).to_contain_text("Added to queue")
        expect(notice).to_have_attribute("aria-live", "polite")
        receipt = notice.get_by_role("button", name="Open in Queue", exact=True)
        expect(receipt).to_be_visible()
        data = page.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")
        assert len(data) == 1 and [data[0][k] for k in ("text", "account", "status")] == [CAPTION, HANDLE, "draft"]
        search("Post queue", "queue")
        expect(loc("#posts .item[data-post-id]")).to_have_count(1)
        expect(loc(f'#posts [data-post-id="{data[0]["id"]}"]')).to_contain_text(CAPTION)
        page.evaluate(TRACK)
        tab(EDIT)
        page.evaluate(FRAME)
        expect(receipt).to_be_visible()
        ax(EDIT, "button", "Edit")
        queue_calls = page.evaluate("window.queueReveals")
        if overlap is True:
            assert queue_calls, (width, height, queue_calls)
        elif overlap is False:
            assert not queue_calls, (width, height, queue_calls)
        keys.press("Enter")
        page.evaluate(FRAME)
        expect(receipt).to_be_visible()
        ax("#p-text", "textbox", "Caption")
        calls = page.evaluate("window.queueReveals")
        if scale == 2:
            assert "p-text" in calls, calls
        elif overlap is False:
            assert not calls, calls
        expect(loc("#p-text")).to_have_value(CAPTION)
        expect(loc("#p-comment")).to_have_value(COMMENT)
        expect(loc("#p-account")).to_have_value(HANDLE)
        expect(loc("#p-status")).to_have_value("draft")
        assert page.evaluate("innerWidth===document.documentElement.scrollWidth")
        assert not traffic and not errors, (traffic, errors)
        mode = "200% reflow proxy, not browser zoom" if scale == 2 else "standard scale"
        print(width, height, mode, "PASS", len(checkpoints), "AX checkpoints; exact Draft; notice retained; reveal", calls, flush=True)


def pointer(browser):
    traffic = []
    with browser.new_context(viewport={"width": 320, "height": 750}, reduced_motion="reduce") as context:
        context.route("**/*", lambda r: serve(r, traffic))
        context.add_init_script("""localStorage.setItem('sm-posts',JSON.stringify([
          {id:12,platform:'Instagram',account:'@fixture',status:'draft',text:'A fictional pointer test'}
        ]));""")
        page = context.new_page()
        page.goto(BASE + "#queue")
        page.evaluate(TRACK)
        page.evaluate("toast('Fixture notice',()=>{},'Open in Queue')")
        edit, notice = page.locator(EDIT), page.locator("#toast")
        box, cover = edit.bounding_box(), notice.bounding_box()
        page.mouse.wheel(0, max(0, math.ceil(box["y"] - cover["y"] + 10)))
        page.wait_for_function("""()=>document.querySelector('#posts [data-act="editPost"]').getBoundingClientRect().top
           <document.getElementById('toast').getBoundingClientRect().top-4""")
        box, cover = edit.bounding_box(), notice.bounding_box()
        assert box["y"] + box["height"] > cover["y"], (box, cover)
        page.mouse.move(box["x"] + box["width"]/2, box["y"] + 3)
        page.mouse.down()
        expect(edit).to_be_focused()
        page.evaluate(FRAME)
        assert not edit.evaluate("e=>e.matches(':focus-visible')")
        assert page.evaluate("window.queueReveals") == []
        page.mouse.move(2, 2)
        page.mouse.up()
        expect(notice.get_by_role("button", name="Open in Queue")).to_be_visible()
        assert not traffic, traffic
        print("320 pointer with partial overlap: PASS no focus reveal scroll", flush=True)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                         args=["--no-sandbox", "--disable-dev-shm-usage"])
    for case in ((320, 750, 1, True), (320, 960, 1, False), (720, 460, 2, None), (1440, 920, 1, False)):
        work(browser, *case)
    pointer(browser)
    browser.close()
