"""Run the real Manual Inbox with fresh fictional records and no backend/provider traffic."""
from pathlib import Path
from urllib.parse import urlsplit
from datetime import datetime, timezone
import os
from playwright.sync_api import expect,sync_playwright
ROOT=Path(__file__).resolve().parents[1]
BASE="http://127.0.0.1:8978/"
ACCT="@fictional_brand_exact"
A="Fictional Instagram sender";B="Fictional Facebook sender";C="Fictional new message while the other tab edits"
CAPTION="This reply should survive a blocked save.\nKeep the second line."
def run(browser,w):
  mobile=w<760
  ctx=browser.new_context(viewport={"width":w,"height":850},has_touch=mobile,is_mobile=mobile,service_workers="block",reduced_motion="reduce")
  ctx.grant_permissions(["clipboard-read","clipboard-write"],origin=BASE.rstrip("/"))
  blocked=[]
  def route(r):
    u=urlsplit(r.request.url)
    if u.netloc!=urlsplit(BASE).netloc or u.path.startswith("/api/"):
      blocked.append(r.request.url);return r.abort()
    f=ROOT/(u.path.strip("/") or "index.html")
    return r.fulfill(path=f) if f.is_file() else r.abort()
  ctx.route("**/*",route)
  p=ctx.new_page();p.clock.set_fixed_time(datetime(2026,12,16,17,tzinfo=timezone.utc));p.set_default_timeout(4400)
  l=p.locator
  def act(el):el.tap() if mobile else el.click()
  def roster():
    return p.evaluate("JSON.parse(localStorage.getItem('sm-inbox')||'[]')")
  def by(name):
    return next(x for x in roster() if x["sender"]==name)
  def row(name):
    return l("#inbox-list [data-inbox-id]").filter(has_text=name)
  def new(platform,sender,needs_add=False):
    act(l("#in-log"))
    l("#in-platform").select_option(platform)
    l("#in-sender").fill(sender)
    l("#in-message").fill("Original message.\nTwo lines for "+platform)
    save=l("#s-inbox").get_by_role("button",name="Save message",exact=True)
    if needs_add:
      expect(l("#in-account")).to_have_value("")
      act(save)
      expect(l("#toast")).to_contain_text("Add a receiving account")
      expect(l("#in-add-account")).to_be_focused()
      act(l("#in-add-account"))
      expect(l("#ask-msg")).to_contain_text(platform+" receiving handle")
      l("#ask-input").fill(ACCT);act(l("#ask-ok"))
      if platform=="Facebook Page":
        expect(l("#ask-msg")).to_contain_text("profile URL (optional)")
        act(l("#ask-ok"))
      expect(l("#in-account")).to_have_value(ACCT)
      expect(l("#in-message")).to_have_value("Original message.\nTwo lines for "+platform)
    l("#in-account").select_option(ACCT)
    l("#in-type").select_option("comment" if platform=="Facebook Page" else "dm")
    act(save)
    expect(l("#toast")).to_contain_text("Added to the manual inbox")
    expect(l("#in-desk")).to_be_visible()
  def log(*x):print(w,*x,flush=True)
  try:
    p.goto(BASE+"#inbox")
    if l("#entry-manual").is_visible():act(l("#entry-manual"))
    expect(l("#s-inbox")).to_be_visible()
    expect(l("#s-inbox")).to_contain_text("Nothing is fetched or sent")
    expect(l("#inbox-list")).to_contain_text("manual inbox is empty")
    new("Instagram",A,True);new("Facebook Page",B,True)
    assert len(roster())==2
    by_platform={x["platform"]:x for x in roster()}
    assert by_platform["Instagram"]["account"]==by_platform["Facebook Page"]["account"]==ACCT
    l("#in-account-filter").select_option(label="Instagram · "+ACCT)
    expect(row(A)).to_have_count(1);expect(row(B)).to_have_count(0)
    act(row(A))
    expect(l("#in-reader")).to_contain_text("Instagram · "+ACCT+" · DM")
    expect(l("#in-reader-title")).to_be_focused()
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    touch=l("#in-reader :is(button,a):visible").evaluate_all("(els)=>els.map(e=>e.getBoundingClientRect().height)")
    assert touch and min(touch)>=(44 if mobile else 40),touch
    log("Fresh exact receiving identity and narrow layout","PASS","Same handle logged/filtered independently per platform. No guessing, entered text retained across account creation.")

    write=l("#in-reader").get_by_role("button",name="Write reply draft",exact=True)
    act(write);l("#ask-textarea").fill("Cancel this unsaved text.")
    act(l("#ask-cancel"))
    assert not by(A)["reply"]
    act(write);expect(l("#ask-msg")).to_contain_text(ACCT)
    l("#ask-textarea").fill(CAPTION)
    # Exercise callback isolation: another ordinary dialog waits for the reply editor.
    p.evaluate("""() => {
      window.queuedInboxConfirmation=null;
      void askConfirm('Independent QA confirmation').then(v=>window.queuedInboxConfirmation=v);
    }""")
    p.evaluate("""() => {
      window.originalSetter=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k==='sm-inbox')throw new DOMException('full','QuotaExceededError');
        return window.originalSetter.call(this,k,v);
      };
    }""")
    act(l("#ask-ok"))
    expect(l("#toast")).to_contain_text("storage is full")
    assert not by(A)["reply"]
    p.evaluate("() => {Storage.prototype.setItem=window.originalSetter}")
    expect(l("#ask-dialog")).to_be_visible()
    expect(l("#ask-msg")).to_contain_text("Reply draft")
    expect(l("#ask-textarea")).to_have_value(CAPTION)
    expect(l("#ask-details [role=alert]")).to_contain_text("Your text is still here")
    act(l("#ask-ok"))
    expect(l("#ask-msg")).to_have_text("Independent QA confirmation")
    act(l("#ask-ok"))
    p.wait_for_function("window.queuedInboxConfirmation===true")
    expect(l("#toast")).to_contain_text("Reply draft saved. Nothing was sent.")
    log("Reply quota recovery","PASS","Exact multiline reply retained; normal Cancel, retry and queued dialog remain independent.")
    expect(l("#in-reader")).to_contain_text("Reply draft")
    assert by(A)["reply"]==CAPTION and by(A)["reply_confirmed"] is False
    act(l("#in-reader").get_by_role("button",name="Copy reply",exact=True))
    expect(l("#toast")).to_contain_text("Reply copied. Nothing was sent.")
    assert p.evaluate("navigator.clipboard.readText()")==CAPTION
    assert by(A)["reply_confirmed"] is False
    send=l("#in-reader").get_by_role("button",name="Record as sent",exact=True)
    act(send);expect(l("#ask-msg")).to_contain_text("Have you already sent")
    expect(l("#ask-cancel")).to_be_focused();act(l("#ask-cancel"))
    assert by(A)["reply_confirmed"] is False
    act(send);act(l("#ask-ok"))
    expect(l("#in-reader")).to_contain_text("Delivery isn’t verified")
    p.reload();expect(l("#in-reader")).to_contain_text("Delivery isn’t verified")
    assert by(A)["reply_confirmed"] is True and by(A)["status"]=="replied"
    log("Draft/copy/record/reload","PASS","Clipboard exact; neither save nor copy records a sent message; explicit confirmation only marks manual, delivery unverified.")

    # Only real actions by two tabs of one synthetic local browser profile.
    act(l("#in-back"));expect(l("#in-reader")).to_be_hidden()
    act(row(B));act(l("#in-reader").get_by_role("button",name="Write reply draft",exact=True))
    l("#ask-textarea").fill("The original saved reply")
    act(l("#ask-ok"));expect(l("#toast")).to_contain_text("Reply draft saved")
    act(l("#in-back"));expect(l("#in-reader")).to_be_hidden()
    second=ctx.new_page();second.goto(BASE+"#inbox");second.set_default_timeout(4400)
    s=second.locator
    expect(s("#inbox-list [data-inbox-id]")).to_have_count(2)
    new("Instagram",C)
    assert len(roster())==3
    before=roster()
    s("#inbox-list [data-inbox-id]").filter(has_text=B).click()
    s("#in-reader").get_by_role("button",name="Edit reply draft",exact=True).click()
    typed="Reply from another tab; should not overwrite other records"
    s("#ask-textarea").fill(typed);s("#ask-ok").click()
    expect(s("#ask-details [role=alert]")).to_contain_text("Copy this reply before reloading")
    expect(s("#ask-textarea")).to_have_value(typed)
    assert roster()==before
    s("#ask-cancel").click()
    # The same raw storage guard covers manual sent recording too.
    s("#in-reader").get_by_role("button",name="Record as sent",exact=True).click()
    s("#ask-ok").click()
    expect(s("#toast")).to_contain_text("Inbox records changed in another tab")
    assert roster()==before and by(B)["reply_confirmed"] is False
    second.reload()
    expect(s("#in-reader")).to_contain_text("The original saved reply")
    expect(s("#inbox-list")).to_contain_text(C)
    log("Two-tab data retention","PASS","Old reply edit and Record as sent cannot write stale list; typed reply stays copyable and all three records survive reload.")
    act(row(B))
    expect(l("#in-reader")).to_contain_text("The original saved reply")
    s("#in-reader").get_by_role("button",name="Edit reply draft",exact=True).click()
    updated="Use this revised reply, not the old one."
    s("#ask-textarea").fill(updated)
    s("#ask-ok").click()
    expect(s("#toast")).to_contain_text("Reply draft saved")
    assert by(B)["reply"]==updated
    copy=l("#in-reader").get_by_role("button",name="Copy reply",exact=True)
    p.evaluate("navigator.clipboard.writeText('clipboard sentinel')")
    act(copy)
    assert p.evaluate("navigator.clipboard.readText()")=="clipboard sentinel", "Stale copy changed the clipboard"
    expect(l("#toast")).to_contain_text("Reload Inbox and reopen")
    p.reload()
    expect(l("#in-reader")).to_contain_text(updated)
    p.evaluate("""() => {
      window.savedInboxGet=Storage.prototype.getItem;
      Storage.prototype.getItem=function(k){
        if(k==='sm-inbox')throw new DOMException('unreadable','SecurityError');
        return window.savedInboxGet.call(this,k);
      }
    }""")
    act(copy)
    assert p.evaluate("navigator.clipboard.readText()")=="clipboard sentinel"
    expect(l("#toast")).to_contain_text("Reload Inbox and reopen")
    p.evaluate("() => { Storage.prototype.getItem=window.savedInboxGet; }")
    act(copy)
    expect(l("#toast")).to_contain_text("Reply copied. Nothing was sent.")
    assert p.evaluate("navigator.clipboard.readText()")==updated
    assert by(B)["reply_confirmed"] is False
    log("Current saved reply copy","PASS","Stale and unreadable storage leave clipboard alone; reloaded copy is exact and records no send.")
    assert not blocked,blocked
  except Exception as e:
    log("INCOMPLETE",str(e).replace("\n"," ")[:380],p.url,l("#toast").text_content())
    raise
  finally:ctx.close()
with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
  for w in (320,390,1440):run(b,w)
  b.close()
