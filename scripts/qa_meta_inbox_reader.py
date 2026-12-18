"""Connected reader UI against a local fixture. No provider calls or writes."""
from pathlib import Path
import os

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = r"""() => {
  window.fixtureAccount = {token:"test-a",url:"https://fixture.invalid"};
  window.fixtureWorkspace = 1; window.fixtureGets = [];
  window.OmniAppHooks = {
    getBackend: () => fixtureAccount, getWorkspaceId: () => fixtureWorkspace,
    beFetch: async (path, opts) => {
      if (opts.method && opts.method !== "GET") throw Error("Unexpected write");
      fixtureGets.push(path);
      const workspace = Number(path.split("/")[3]);
      const local = {workspace_id:workspace, connection_id:4, platform:"Facebook Page"};
      if (path.endsWith("/accounts")) {
        if (workspace === 2) return {workspace_id:2, accounts:[]};
        if (window.onlyUnverified) return {workspace_id:1, accounts:[
          {connection_id:5,platform:"Instagram",label:"Fictional IG",state:"setup_required",reason:"Reconnect with Instagram Login and grant Manage Messages."}
        ]};
        return {workspace_id:1, accounts:[
          {connection_id:4, platform:"Facebook Page", label:"Fictional Page", state:"ready"},
          {connection_id:5, platform:"Instagram", label:"Fictional IG", state:"setup_required", reason:"This connection does not support Instagram DMs here."},
          {connection_id:6, platform:"Instagram", mode:"instagram_login", label:"Fictional IG Login", state:"ready"}
        ]};
      }
      if (path.includes('/accounts/6/')) {
        const ig = {workspace_id:1,connection_id:6,platform:"Instagram",mode:"instagram_login"};
        const igThread = "ig_" + "t".repeat(177);
        if (window.blockIg) throw Object.assign(Error("Fixture Instagram permissions"), {status:409,code:"META_SETUP_REQUIRED"});
        if (path.includes("/messages")) return {...ig,conversation_id:igThread,next_cursor:null,history_limit:20,
          messages:[{id:"ig-message-1",text:"Instagram native test message",sender_label:"Fictional IG sender",direction:"incoming",created_at:"2026-10-02T13:00:00Z"}]};
        return {...ig,next_cursor:null,conversations:[{id:igThread,label:"Instagram fixture thread",thread_ref:"v1.ig.thread"}]};
      }
      if (path.includes("/conversations/")) {
        if (window.blockMessage) throw Object.assign(Error("Hidden upstream error"),{status:403});
        if (window.holdMessage) await new Promise(resolve=>window.releaseFixture=resolve);
        if (path.includes("msg-page")) return {...local,conversation_id:"th-1",next_cursor:null,
          messages:[{id:"m-1",text:"Earlier message",sender_label:"Fictional customer",direction:"incoming",created_at:"2026-10-01T12:00:00Z"}]};
        return {...local,conversation_id:"th-1",next_cursor:"msg-page",
          messages:[{id:"m-2",text:"<strong>Keep this text literal</strong>",sender_label:"Fictional customer",direction:"incoming",created_at:"2026-10-02T12:00:00Z"}]};
      }
      if (path.includes("thread-page")) {
        if (window.holdList) await new Promise(resolve=>window.releaseList=resolve);
        return {...local,next_cursor:null,
          conversations:[{id:"th-1",thread_ref:"v1.first.ref",label:"Same display name"},{id:"th-2",thread_ref:"v1.other.ref",label:"Same display name"}]};
      }
      if (window.emptyMailbox) return {...local,next_cursor:null,conversations:[]};
      return {...local,next_cursor:"thread-page",conversations:[{id:"th-1",thread_ref:"v1.first.ref",label:"Same display name"}]};
    }
  };
}"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (320,390,1440):
        page = browser.new_page(viewport={"width":width,"height":850},service_workers="block")
        page.route("**/*", lambda route: route.abort())
        page.set_content('<main id="s-inbox" class="active"><div class="pagehead"><h1>Manual inbox</h1></div><button>Log message</button></main>')
        for css in ("design-tokens.css","app.css","workspace.css","modules.css","shadcn.css"):
            page.add_style_tag(path=ROOT / css)
        page.evaluate(FIXTURE)
        page.add_script_tag(path=ROOT / "meta-inbox.js")
        page.get_by_text("Facebook and Instagram messages",exact=True).click()
        assert page.evaluate("fixtureGets.length===0")
        page.get_by_role("button",name="Check workspace connections").click()
        expect(page.get_by_text("does not support Instagram DMs",exact=False)).to_be_visible()
        page.get_by_label("Connected receiving account",exact=True).select_option("4")
        page.evaluate("window.holdMessage=true")
        page.get_by_role("button",name="Same display name").first.click()
        page.wait_for_function("typeof window.releaseFixture==='function'")
        page.get_by_role("button",name="Load more conversations").click()
        expect(page.get_by_role("button",name="Same display name")).to_have_count(2)
        page.evaluate("window.holdMessage=false; releaseFixture(); delete window.releaseFixture")
        expect(page.get_by_text("<strong>Keep this text literal</strong>",exact=True)).to_be_visible(timeout=1800)
        # Reverse order: opening a thread while the next list page is still loading.
        page.get_by_role("button",name="Refresh conversations").click()
        page.evaluate("window.holdList=true")
        page.get_by_role("button",name="Load more conversations").click()
        page.wait_for_function("typeof window.releaseList==='function'")
        page.get_by_role("button",name="Same display name").first.click()
        opened=page.get_by_text("<strong>Keep this text literal</strong>",exact=True)
        expect(opened).to_be_visible()
        assert opened.evaluate("node => node.children.length===0")
        page.evaluate("window.holdList=false; releaseList(); delete window.releaseList")
        expect(page.get_by_role("button",name="Same display name")).to_have_count(2)
        expect(opened).to_be_visible()
        search=page.get_by_label("Search loaded conversations",exact=True)
        before=page.evaluate("fixtureGets.length")
        search.fill("unmatched term")
        expect(page.get_by_text("No loaded conversations match",exact=False)).to_be_visible()
        expect(page.get_by_role("button",name="Same display name")).to_have_count(0)
        expect(opened).to_be_visible()
        search.fill("Name")
        expect(page.get_by_role("button",name="Same display name")).to_have_count(2)
        expect(page.get_by_text("2 of 2 loaded conversations match.",exact=True)).to_be_visible()
        assert page.evaluate("fixtureGets.length")==before
        search.fill("")
        assert page.get_by_role("button",name="Same display name").first.get_attribute("aria-current") == "true"
        page.get_by_role("button",name="Load older messages").click()
        expect(page.get_by_text("Earlier message",exact=True)).to_be_visible()
        expect(opened).to_be_visible()
        assert page.evaluate("fixtureGets.at(-1).includes('/v1.first.ref/messages?cursor=msg-page')")
        page.evaluate("window.blockMessage=true")
        page.get_by_role("button",name="Same display name").first.click()
        expect(page.get_by_text("You don’t have access",exact=False)).to_be_visible()
        page.evaluate("window.blockMessage=false; window.holdMessage=true")
        page.get_by_role("button",name="Same display name").first.click()
        page.wait_for_function("typeof window.releaseFixture==='function'")
        page.evaluate("fixtureWorkspace=2; dispatchEvent(new Event('omni:inbox-context-change')); releaseFixture()")
        expect(page.get_by_text("Workspace or session changed",exact=False)).to_be_visible()
        expect(opened).to_have_count(0)
        page.get_by_role("button",name="Check workspace connections").click()
        expect(page.get_by_text("No Facebook or Instagram message source",exact=False)).to_be_visible()
        expect(page.get_by_role("link",name="Connect account",exact=True)).to_have_attribute("href","#connect")
        expect(page.get_by_role("button",name="Log message")).to_be_visible()
        page.evaluate("fixtureWorkspace=1;dispatchEvent(new Event('omni:inbox-context-change'));window.holdMessage=false")
        page.get_by_role("button",name="Check workspace connections").click()
        page.evaluate("window.blockIg=true")
        page.get_by_label("Connected receiving account",exact=True).select_option("6")
        expect(page.get_by_text("Reconnect with Instagram Login",exact=False)).to_be_visible(timeout=3000)
        page.evaluate("window.blockIg=false")
        page.get_by_role("button",name="Refresh conversations").click()
        page.get_by_role("button",name="Instagram fixture thread",exact=True).click()
        expect(page.get_by_text("Instagram native test message",exact=True)).to_be_visible()
        expect(page.get_by_text("Instagram only returns details",exact=False)).to_be_visible()
        expect(page.get_by_role("button",name="Load older messages")).to_be_hidden()
        page.evaluate("window.onlyUnverified=true")
        page.get_by_role("button",name="Check workspace connections").click()
        expect(page.get_by_text("None of these connections can read messages yet",exact=False)).to_be_visible()
        expect(page.get_by_role("link",name="Review account connections",exact=True)).to_be_visible()
        page.evaluate("window.onlyUnverified=false; window.emptyMailbox=true")
        page.get_by_role("button",name="Check workspace connections").click()
        page.get_by_label("Connected receiving account",exact=True).select_option("4")
        expect(page.get_by_text("No conversations were returned after checking this account.",exact=True)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.close()
        print(f"{width}px PASS: exact account, same-name thread, both paging orders, access error, stale workspace, manual log unchanged, search, distinct connection and empty states")
    browser.close()
