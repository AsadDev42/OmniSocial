"""Shared rule draft UI uses exact-scope fixture routes; no companion or send."""
from pathlib import Path
import os

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WIDTH = int(os.getenv("QA_VIEWPORT_WIDTH", "390"))
FIXTURE = """() => {
    window.workspaceId=1; window.backend={token:'qa',url:''};
    window.workspaces=[{id:1,name:'Owner workspace',role:'owner'},{id:2,name:'Editor workspace',role:'editor'}];
    window.ruleCalls=[]; window.stored=[];
    window.askConfirm = async () => {
        if (window.holdDiscard) return new Promise(resolve => window.releaseDiscard=resolve);
        return true;
    };
    window.beFetch = async (path, opts={}) => {
        ruleCalls.push({path,method:opts.method||'GET'});
        if (path.endsWith('/inbox')) return {conversations:[],assignees:[]};
        if (!path.startsWith('/api/workspaces/1/whatsapp/rule-drafts')) throw Error('Unscoped request');
        const scope={workspaceId:1,stamp:'d'.repeat(64),draftOnly:true};
        if (opts.method==='PUT') {
            if (window.conflict) throw Object.assign(Error('Conflict'),{status:409});
            const payload=JSON.parse(opts.body), old=stored.find(r=>r.kind===path.split('/').at(-1));
            if (payload.stamp!==scope.stamp || payload.revision!==(old?.revision||0)) throw Error('Missing current binding');
            const draft={kind:path.split('/').at(-1), reply:payload.reply, keyword:payload.keyword,
              paused:payload.paused, revision:payload.revision+1};
            if(window.holdSave) { window.holdSave=false; await new Promise(resolve=>window.releaseSave=resolve); }
            stored=[...stored.filter(r=>r.kind!==draft.kind),draft];
            return {...scope,draft};
        }
        return {...scope,drafts:stored};
    };
}"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox","--disable-dev-shm-usage"])
    page = browser.new_page(viewport={"width":WIDTH,"height":930},service_workers="block")
    page.route("**/*",lambda route: route.abort())
    page.set_content('<main id="s-whatsapp" class="active"><div id="wa-inbox-mount"></div></main>')
    for css in ("design-tokens.css", "app.css", "workspace.css", "modules.css", "shadcn.css"):
        page.add_style_tag(path=ROOT / css)
    page.evaluate(FIXTURE)
    page.add_script_tag(path=ROOT / "whatsapp-inbox.js")
    get = page.locator
    panel, picker = get("#wa-rule-preview"), get("#wa-inbox-workspace")
    summary, text, paused = panel.locator("summary"), get("#wa-rule-text"), get("#wa-rule-paused")
    status = get("#wa-rule-status")
    save = page.get_by_role("button",name="Save rule draft")
    preview = page.get_by_role("button",name="Preview rule",exact=True)
    expect(summary).to_have_text("Workspace automation drafts")
    assert page.evaluate("!ruleCalls.some(r=>r.path.endsWith('/rule-drafts'))")
    summary.click()
    expect(text).to_be_visible()
    expect(get("#wa-rule-context")).to_be_hidden()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), "rule editor overflowed viewport"
    text.fill("Workspace welcome only")
    paused.check()
    save.click()
    expect(status).to_contain_text("Live automation is unchanged")
    preview.click()
    expect(get("#wa-rule-result")).to_contain_text("paused")
    discard = get("#wa-rule-discard")
    expect(discard).to_be_hidden()
    baseline = page.evaluate("JSON.stringify({calls:ruleCalls,stored})")
    text.fill("Experiment never written")
    paused.uncheck()
    discard.click()
    expect(text).to_have_value("Workspace welcome only")
    expect(paused).to_be_checked()
    assert page.evaluate("JSON.stringify({calls:ruleCalls,stored})") == baseline
    text.fill("Do not discard a different workspace")
    page.evaluate("holdDiscard=true")
    discard.click()
    page.wait_for_function("typeof releaseDiscard==='function'")
    picker.select_option("2")
    expect(panel).to_be_hidden()
    page.evaluate("releaseDiscard(true); holdDiscard=false")
    expect(text).to_have_value("")
    picker.select_option("1")
    summary.click()
    expect(text).to_have_value("Workspace welcome only")
    assert page.evaluate("ruleCalls.filter(c=>c.method==='PUT').length") == 1
    page.evaluate("conflict=true")
    text.fill("This conflicting draft must stay")
    save.click()
    expect(status).to_contain_text("Copy your text")
    expect(text).to_have_value("This conflicting draft must stay")
    page.evaluate("conflict=false; holdSave=true")
    save.click()
    page.wait_for_function("typeof releaseSave==='function'")
    picker.select_option("2")
    expect(panel).to_be_hidden()
    page.evaluate("releaseSave()")
    expect(panel).to_be_hidden()
    expect(text).to_have_value("")
    assert page.evaluate("!ruleCalls.some(r=>r.path.includes('/2/whatsapp/rule-drafts'))")
    picker.select_option("1")
    summary.click()
    expect(text).to_have_value("This conflicting draft must stay")
    expect(paused).to_be_checked()
    page.locator("#wa-inbox-local-btn").click()
    expect(summary).to_have_text("Test automation rules")
    summary.click()
    expect(text).to_have_value("")
    assert page.evaluate("ruleCalls.every(c => c.method==='GET' || (c.method==='PUT' && c.path==='/api/workspaces/1/whatsapp/rule-drafts/welcome'))")
    browser.close()
print(f"{WIDTH}px PASS: manager draft load/save, pause preview, conflict retention, late result, editor and local isolation; no send")
