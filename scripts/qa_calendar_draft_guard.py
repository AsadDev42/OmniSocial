"""Exercise Calendar entry into a workspace with its own unsaved draft."""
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
        page.on('dialog',lambda d:d.accept() if d.type=='beforeunload' else d.dismiss())
        l=page.locator
        page.goto(BASE+'#composer')
        team='Synthetic team draft that Calendar must preserve'
        email=f'scope-review-{width}@example.invalid'
        reg=api('POST','auth/register',{'email':email,'password':PW,'name':f'Workspace owner {width}'})
        token=reg['token']; ws=api('GET','workspaces',token=token)['workspaces'][0]['id']
        second=api('POST','workspaces',{'name':'Alternate team'},token=token)['workspace']['id']
        page.evaluate('(args)=>localStorage.setItem("sm-backend",JSON.stringify(args))',dict(url=BASE.rstrip('/'),email=email,token=token))
        page.reload()
        expect(l(f'#p-workspace option[value="{ws}"]')).to_have_count(1)

        expect(l(f'#p-workspace option[value="{ws}"]')).to_contain_text('My workspace')
        expect(l(f'#p-workspace option[value="{second}"]')).to_contain_text('Alternate team')
        l('#p-workspace').select_option(str(ws))
        expect(l('#p-text')).to_have_value('')
        l('#p-text').fill(team)
        l('#p-comment').fill('Only the primary team comment')
        l('#p-workspace').select_option(str(second))
        expect(l('#p-text')).to_have_value('')
        alternate='Only for the alternate workspace'
        l('#p-text').fill(alternate)
        l('#p-comment').fill('Only the alternate comment')
        page.reload()
        expect(l('#p-workspace')).to_have_value(str(second))
        expect(l('#p-text')).to_have_value(alternate)
        expect(l('#p-comment')).to_have_value('Only the alternate comment')
        l('#p-workspace').select_option('')
        l('#p-text').fill('')
        l('#p-assignee').select_option('')
        expect(l('#p-date')).to_have_value('')
        page.goto(BASE+'#calendar')
        l('#cal-workspace').select_option(str(ws))
        day=l('#cal .day:not(.past) .daybtn').last
        expected_date=day.locator('..').get_attribute('data-date')
        record=lambda:page.evaluate("(ws)=>JSON.parse(sessionStorage.getItem('sm-verified-team-draft:'+ws)).draft",ws)
        before=record()
        day.click()
        dialog=l('#ask-dialog')
        expect(dialog).to_be_visible()
        expect(dialog.locator('#ask-msg')).to_contain_text('Its content will stay unchanged')
        dialog.get_by_role('button',name='Cancel').click()
        expect(l('#s-calendar')).to_have_class('section active')
        assert record()==before
        day.click()
        dialog.get_by_role('button',name='OK',exact=True).click()
        expect(l('#p-workspace')).to_have_value(str(ws))
        expect(l('#p-text')).to_have_value(team)
        expect(l('#p-comment')).to_have_value(before['comment'])
        expect(l('#p-date')).to_have_value(expected_date)
        saved=record()
        assert saved['text']==before['text'] and saved['comment']==before['comment'] and saved['date']==expected_date and not made
        print(width,'Calendar Cancel leaves both drafts untouched; OK retains exact Team caption and comment',flush=True)
        cx.close()
