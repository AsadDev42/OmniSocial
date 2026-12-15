"""Export the existing Personal draft without including the active Team composer."""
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
        page.set_default_timeout(7000)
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
        if l("#entry-manual").is_visible(): l("#entry-manual").click()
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
        page.goto(BASE+'#settings')
        with page.expect_download() as export:
            page.get_by_role('button',name='Export backup').click()
        backup=json.loads(Path(export.value.path()).read_text())
        assert team not in json.dumps(backup),backup
        assert backup['draft']['text']==personal and backup['draft']['workspace']=='' and token not in json.dumps(backup), backup.get('draft')
        restore_draft={**backup['draft'],'text':'Recovered Personal from the backup'}
        file=dict(name='draft-only.json',mimeType='application/json',buffer=json.dumps({'version':1,'draft':restore_draft}).encode())
        l('[data-act="importData"]').set_input_files(file)
        expect(l('#toast')).to_contain_text('Switch the Composer to Personal')
        assert page.evaluate('JSON.parse(localStorage.getItem("sm-composer-draft-v2")).text')==personal
        assert page.evaluate('JSON.parse(sessionStorage.getItem("sm-verified-team-draft")).draft.text')==team
        page.goto(BASE+'#composer')
        l('#p-workspace').select_option('')
        page.goto(BASE+'#settings')
        l('[data-act="importData"]').set_input_files(file)
        expect(l('#ask-msg')).to_contain_text('Restore 1 Composer draft')
        expect(l('#ask-cancel')).to_be_focused()
        l('#ask-ok').click()
        expect(l('#toast')).to_contain_text('Backup restored')
        page.goto(BASE+'#composer')
        expect(l('#p-text')).to_have_value('Recovered Personal from the backup')
        l('#p-workspace').select_option(str(ws))
        expect(l('#p-text')).to_have_value(team)
        assert not made
        print(width,'backup included exact Personal draft, excluded Team and credentials; scope prompt led to exact restore with Team untouched',flush=True)
        cx.close()
