"""Verify browser-local and shared-workspace autosaves on a loopback backend."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request,urlopen
import json,os
ROOT=Path(__file__).resolve().parents[1]
BASE='http://127.0.0.1:'+os.getenv('QA_ASSIGNMENT_PORT','8834')+'/'
PW='Only-local-fixture-234'
def api(method,path,data=None,token=None):
    h={'Content-Type':'application/json'}
    if token:h['Authorization']='Bearer '+token
    return json.load(urlopen(Request(BASE+'api/'+path,data=json.dumps(data).encode() if data is not None else None,headers=h,method=method),timeout=5))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width in (390,1440):
        cx=b.new_context(viewport={'width':width,'height':900},has_touch=width==390,is_mobile=width==390,service_workers='block')
        made=[]
        def route(r):
            u=urlsplit(r.request.url)
            if u.netloc!=urlsplit(BASE).netloc:return r.abort()
            if u.path.startswith('/api/'):
                if r.request.method=='POST' and u.path=='/api/posts':made.append(r.request.post_data_json)
                return r.continue_()
            f=ROOT/(u.path.strip('/') or 'index.html')
            return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
        cx.route('**/*',route)
        page=cx.new_page()
        l=page.locator
        page.goto(BASE+'#team')
        expect(l('#emp-title')).to_contain_text('Local team members')
        expect(l('#team-server-entry')).to_be_visible()
        expect(l('#team-invite-controls')).to_be_hidden()
        l('#emp-open').click();expect(l('#emp-form-hint')).to_contain_text('does not send an invitation')
        l('#emp-name').fill('QA Local Assignee');l('#emp-save').click()
        expect(l('#emp-list')).to_contain_text('QA Local Assignee')
        page.goto(BASE+'#composer')
        expect(l('#p-workspace option')).to_have_count(1)
        personal='Personal independent draft — do not replace'
        team='Shared-workspace independent draft — not for Personal'
        l('#p-text').fill(personal)
        page.reload();expect(l('#p-text')).to_have_value(personal)
        expect(l('#p-assignee option').filter(has_text='QA Local Assignee')).to_have_count(1)
        email=f'scope-review-{width}@example.invalid'
        reg=api('POST','auth/register',{'email':email,'password':PW,'name':f'Workspace owner {width}'})
        token=reg['token']; ws=api('GET','workspaces',token=token)['workspaces'][0]['id']
        page.evaluate('(args)=>localStorage.setItem("sm-backend",JSON.stringify(args))',dict(url=BASE.rstrip('/'),email=email,token=token))
        page.reload()
        expect(l('#p-text')).to_have_value(personal)
        expect(l(f'#p-workspace option[value="{ws}"]')).to_have_count(1)
        l('#p-workspace').select_option(str(ws))
        expect(l('#p-assignee option').filter(has_text='QA Local Assignee')).to_have_count(0)
        l('#p-text').fill(team)
        orig=page.evaluate('JSON.parse(localStorage.getItem("sm-composer-draft-v2")).text')
        assert orig==personal
        assert page.evaluate('JSON.parse(sessionStorage.getItem("sm-verified-team-draft")).draft.text')==team
        assert not made
        l('#p-workspace').select_option('')
        expect(l('#p-text')).to_have_value(personal)
        assert page.evaluate('JSON.parse(localStorage.getItem("sm-composer-draft-v2")).text')==personal
        page.reload()
        expect(l('#p-text')).to_have_value(personal)
        expect(l('#p-workspace')).to_have_value('')
        l('#add-post-btn').click()
        expect(l('#toast')).to_contain_text('Added to queue')
        local=page.evaluate('JSON.parse(localStorage.getItem("sm-posts")).find(x=>x.text.includes("Personal independent"))')
        assert local['text']==personal and not local['workspace_id'] and not made
        expect(l('#p-workspace')).to_have_value('')
        expect(l(f'#p-workspace option[value="{ws}"]')).to_contain_text('My workspace')
        l('#p-workspace').select_option(str(ws))
        expect(l('#p-text')).to_have_value(team)
        page.reload()
        expect(l('#p-workspace')).to_have_value(str(ws))
        expect(l('#p-text')).to_have_value(team)
        l('#add-post-btn').click()
        expect(l('#toast')).to_contain_text('Team post saved')
        assert len(made)==1 and made[0]['text']==team and int(made[0]['workspace_id'])==ws
        print(width,'Personal and Team drafts remain separate across selection, reload and actual saves',flush=True)
        cx.close()
