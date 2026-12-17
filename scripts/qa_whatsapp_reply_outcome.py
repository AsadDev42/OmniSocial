"""Receipt honesty and draft recovery in the real Inbox UI; no network or provider sends."""
from pathlib import Path
import os

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = r"""() => {
    window.workspaceId = 2;
    window.backend = {token:"synthetic",url:""};
    window.workspaces = [{id:2,name:"Studio",role:"owner"},{id:3,name:"Other studio",role:"owner"}];
    window.outgoing = [];
    window.notices = [];
    window.toast = s => notices.push(s);
    window.mode = "failed";
    const now=new Date();
    const cursor="v1.id."+"v".repeat(43);
    const message=(id,body,offset)=>({id,conversationId:"thread",direction:"inbound",kind:"text",body,
        status:"received",timestamp:new Date(now.getTime()-offset).toISOString()});
    const inbound=message("latest","Today’s customer message",300000), older=message("older","Older message",86400000);
    const note={id:1,author:"Fixture",text:"Existing internal note",createdAt:inbound.timestamp,canRemove:true};
    const results={2:[],3:[]};
    window.beFetch = async (path, opts={}) => {
        const n=Number(path.match(/workspaces\/(\d+)/)?.[1]);
        if (!n) throw Error("Unexpected request");
        if (opts.method==="POST") {
            const {body,mode:postMode}=JSON.parse(opts.body);
            if (!path.endsWith("/thread/reply") || postMode !== "text") throw Error("Unexpected write");
            outgoing.push({workspace:n,body,key:opts.headers["Idempotency-Key"]});
            const status=mode;
            const receipt={conversationId:"thread",mode:"text",body,dryRun:status==="dry_run",
                status,id:(status==="dry_run"?"dryrun-":"wamid-")+outgoing.length,timestamp:new Date().toISOString()};
            if (status==="forbidden") throw Object.assign(Error("Forbidden fixture"),{status:403});
            if (status==="ambiguous") return {...receipt,status:"accepted",body:"Another reply"};
            if (window.holdReply) {
                holdReply=false;
                await new Promise(resolve=>window.releaseReply=resolve);
            }
            results[n].push({...receipt,direction:"outbound",kind:"text"});
            return receipt;
        }
        if (path.includes("?before=")) return {messages:[older],nextCursor:null};
        if (path.includes("/thread")) {
            if (window.holdHistory) {
                holdHistory=false;
                await new Promise(resolve=>window.releaseHistory=resolve);
            }
            return {messages:[inbound,...results[n]],teamNotes:[note],meta:{humanTakeover:true},nextCursor:cursor};
        }
        return {conversations:[{id:"thread",displayName:n===2?"Studio contact":"Other contact",botMuted:true}],assignees:[]};
    };
}"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox","--disable-dev-shm-usage"])
    page = browser.new_page(viewport={"width":390,"height":930},service_workers="block")
    page.route("**/*", lambda route: route.abort())
    html = (ROOT / "index.html").read_text().split('<section id="s-whatsapp" class="section">',1)[1].split("</section>",1)[0]
    page.set_content('<main id="s-whatsapp" class="active">' + html + '</main>')
    page.evaluate(FIXTURE)
    page.add_script_tag(path=ROOT / "whatsapp-inbox.js")
    get = page.locator
    reply, send, thread = get("#wa-reply-text"), get("#wa-reply-send-btn"), get("#wa-inbox-thread")
    error, note = get("#wa-draft-save-error"), get("#wa-whisper-input")
    contact = lambda name: page.get_by_role("button",name=name,exact=False)
    contact("Studio contact").click()
    expect(thread).to_contain_text("Today’s customer message")
    get("#wa-history-older").click()
    expect(thread).to_contain_text("Older message")
    note.fill("New note in progress")
    reply.fill("Keep failed text")
    send.click()
    expect(error).to_contain_text("reported a failed reply")
    expect(thread).to_contain_text("Failed")
    expect(reply).to_have_value("Keep failed text")
    expect(note).to_have_value("New note in progress")
    expect(thread).to_contain_text("Older message")
    page.evaluate("mode='ambiguous'")
    reply.fill("Retry same request")
    send.click()
    expect(error).to_contain_text("outcome unconfirmed")
    expect(reply).to_have_value("Retry same request")
    send.click()
    expect(error).to_contain_text("outcome unconfirmed")
    assert page.evaluate("outgoing[1].key===outgoing[2].key")
    page.evaluate("mode='forbidden'")
    send.click()
    expect(error).to_contain_text("can’t reply in the selected workspace")
    expect(reply).to_have_value("Retry same request")
    page.evaluate("mode='dry_run'")
    reply.fill("Test text is not delivered")
    send.click()
    expect(thread).to_contain_text("Test reply (not sent)")
    expect(reply).to_have_value("Test text is not delivered")
    assert "No WhatsApp message was sent" in page.evaluate("notices.at(-1)")
    # Receipt then follow-up read: do not restore a stale draft over new typing.
    page.evaluate("mode='accepted'; holdHistory=true")
    reply.fill("Accepted text")
    send.click()
    page.wait_for_function("typeof releaseHistory==='function'")
    expect(reply).to_have_value("")
    reply.fill("Newer typing during follow-up read")
    page.evaluate("releaseHistory(); releaseHistory=null")
    expect(thread).to_contain_text("Accepted by WhatsApp (delivery not confirmed)")
    expect(reply).to_have_value("Newer typing during follow-up read")
    expect(note).to_have_value("New note in progress")
    expect(thread).to_contain_text("Older message")
    expect(get("#wa-takeover-btn")).to_have_text("Resume automation")
    # A late same-ID receipt from the other workspace cannot clear this editor.
    page.evaluate("holdReply=true")
    send.click()
    page.wait_for_function("typeof releaseReply==='function'")
    get("#wa-inbox-workspace").select_option("3")
    contact("Other contact").click()
    expect(thread).to_contain_text("Today’s customer message")
    reply.fill("Other workspace draft")
    page.evaluate("releaseReply(); releaseReply=null")
    expect(reply).to_have_value("Other workspace draft")
    expect(thread).not_to_contain_text("Newer typing during follow-up read")
    expect(get("#wa-takeover-btn")).to_have_text("Resume automation")
    assert page.evaluate("outgoing.every(o=>o.workspace===2)")
    browser.close()
print("PASS: failed, mismatched, forbidden, stub and accepted outcomes; stable retry ID; older history, notes and new typing retained; stale workspace isolated")
