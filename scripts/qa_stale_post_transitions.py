"""Scope moves reconcile only the affected Personal row against live tab storage."""
import json
import os
from pathlib import Path
import secrets
import sqlite3
import subprocess
import tempfile
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SERVER = """
const { createApp } = require('./backend/src/app');
const { openDb } = require('./backend/src/db');
const app = createApp(openDb(process.argv[1]), {registrationOpen: true,
  jwtSecret: require('node:crypto').randomBytes(32).toString('hex')});
const server = app.listen(0, '127.0.0.1', () => console.log(server.address().port));
"""

def api(base, method, path, *, token=None, data=None):
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    with urlopen(Request(base + 'api/' + path, method=method, headers=headers,
                         data=json.dumps(data).encode() if data is not None else None),
                 timeout=5) as response:
        return json.load(response)


def visit(browser, base, db, width, role, scenario):
    def register(label):
        email = f'{label}-{role}-{width}-{scenario}@example.invalid'
        user = api(base, 'POST', 'auth/register', data={
            'email': email, 'password': secrets.token_urlsafe(24), 'name': label,
        })
        return email, user['token']

    owner_email, owner_token = register('owner')
    ws = api(base, 'GET', 'workspaces', token=owner_token)['workspaces'][0]['id']
    email, token = register('editor') if role == 'editor' else (owner_email, owner_token)
    with sqlite3.connect(db) as con:
        if role == 'editor':
            user_id = con.execute('SELECT id FROM users WHERE email=?', (email,)).fetchone()[0]
            con.execute("""INSERT INTO workspace_members(workspace_id,user_id,email,role,status)
                           VALUES (?,?,?,'editor','active')""", (ws, user_id, email))
        con.execute("""INSERT INTO social_connections(workspace_id,platform,handle,status)
                       VALUES (?,'Instagram','@fixture','connected')""", (ws,))
    to_personal = scenario.endswith('-personal') or scenario == 'quota-after'
    from_ui = not scenario.startswith('remote-')
    local_source = scenario in ('conflict-before', 'conflict-after')
    hold_response = scenario in ('race-unrelated', 'conflict-after')
    expected_scope = None if to_personal else ws
    target_text = 'Scope transition candidate'
    held = []
    team = None if local_source else api(base, 'POST', 'posts', token=token, data={
        'platform': 'Instagram', 'account': '@fixture', 'status': 'draft',
        'workspace_id': ws if to_personal else None, 'text': target_text,
        'result_reach': 14, 'result_saves': 3, 'result_clicks': 2,
    })
    context = browser.new_context(viewport={'width': width, 'height': 900}, service_workers='block',
                                  is_mobile=width < 500, has_touch=width < 500)
    context.set_default_timeout(6500)
    writes, external = [], []

    def route(r):
        url = urlsplit(r.request.url)
        if url.netloc != urlsplit(base).netloc:
            external.append(r.request.url)
            return r.abort()
        if url.path.startswith('/api/'):
            if r.request.method != 'GET':
                writes.append((r.request.method, url.path))
                expected_write = ('PUT', f"/api/posts/{team['id']}") if team else ('POST', '/api/posts')
                if (r.request.method, url.path) != expected_write:
                    return r.abort()
                if hold_response:
                    held.append((r, r.fetch()))
                    return
            return r.continue_()
        path = ROOT / (url.path.strip('/') or 'index.html')
        return r.fulfill(path=path) if path.is_file() else r.fulfill(status=404)

    context.route('**/*', route)
    seed = {
        'sm-accounts-list': [{'name': 'Instagram', 'user': '@fixture'}],
        'sm-posts': [{'id': 91, 'platform': 'Instagram', 'account': '@fixture',
                      'status': 'draft', 'text': 'Original Personal caption'}],
        'sm-assign': {'91': 19},
        'sm-employees': [{'id': 19, 'name': 'Local fixture', 'role': 'editor'}],
        'sm-backend': {'url': base.rstrip('/'), 'token': token, 'email': email},
        'sm-workspace-id': ws,
        'sm-composer-draft-v2': {'text': 'Unsaved Personal caption', 'workspace': '', 'savedAt': 1},
    }
    if not to_personal:
        seed['sm-posts'].append({'id':92,'server_id':team['id'] if team else None,'platform':'Instagram',
                                 'account':'@fixture','status':'draft','text':target_text,
                                 'result_reach':14,'result_saves':3,'result_clicks':2})
        seed['sm-assign']['92']=19
    context.add_init_script('for (const [k,v] of Object.entries('+json.dumps(seed)+')) '
                            'if (localStorage.getItem(k)===null) localStorage.setItem(k, JSON.stringify(v));')

    a, b = context.new_page(), context.new_page()
    for tab in (a, b):
        tab.goto(base + '#queue')
        expect(tab.locator('#posts .item').filter(has_text=target_text)).to_be_visible()
        expect(tab.locator('#posts .item').filter(has_text='Original Personal caption')).to_be_visible()

    def edit(tab, caption):
        tab.locator('#posts .item').filter(has_text=caption).get_by_role('button', name='Edit', exact=True).click()
        expect(tab.locator('#p-text')).to_have_value(caption)

    def snapshots():
        return a.evaluate("""['sm-posts','sm-assign','sm-composer-draft-v2']
                             .map(k => localStorage.getItem(k))""")


    if from_ui:
        edit(b, target_text)
        b.locator('#p-workspace').select_option('' if to_personal else str(ws))
        b.locator('#p-text').fill(target_text + ' submitted')
        if to_personal:
            b.locator('#p-assignee').select_option('19')
    if hold_response:
        b.locator('#add-post-btn').click()
        for _ in range(20):
            if held:
                break
            b.wait_for_timeout(50)
        assert len(held) == 1 and held[0][1].ok
    conflict = scenario in ('conflict-before', 'conflict-after')
    edit(a, target_text if conflict else 'Original Personal caption')
    a.locator('#p-text').fill('Newer Personal caption')
    a.locator('#p-assignee').select_option('')
    a.locator('#add-post-btn').click()
    expect(a.locator('#toast')).to_contain_text('Post updated')
    expected = snapshots()
    assert 'Newer Personal caption' in expected[0]
    assert str(92 if conflict else 91) not in json.loads(expected[1])
    if scenario == 'quota-after':
        b.evaluate("""() => {
          window.originalStorageSet = Storage.prototype.setItem;
          Storage.prototype.setItem = function(key, value) {
            if (this === localStorage && key === 'sm-posts')
              throw new DOMException('Browser storage is full', 'QuotaExceededError');
            return window.originalStorageSet.call(this, key, value);
          };
        }""")
    if from_ui:
        if hold_response:
            held[0][0].fulfill(response=held[0][1])
        else:
            b.locator('#add-post-btn').click()
        if conflict or scenario == 'quota-after':
            msg = 'The affected Personal post changed' if scenario == 'conflict-before' else 'The server saved the post'
            expect(b.locator('#p-error')).to_contain_text(msg)
            expect(b.locator('#p-text')).to_have_value(target_text + ' submitted')
            assert snapshots() == expected
            if scenario == 'quota-after':
                b.evaluate("() => { Storage.prototype.setItem = window.originalStorageSet; }")
                b.locator('#add-post-btn').click()
                expect(b.locator('#toast')).to_contain_text('No second server save was sent')
            else:
                b.locator('#add-post-btn').click()
                expect(b.locator('#p-error')).to_contain_text(msg)
                expect(b.locator('#p-text')).to_have_value(target_text + ' submitted')
                assert len(writes) == int(scenario == 'conflict-after'), writes
                with sqlite3.connect(db) as con:
                    count=con.execute('SELECT count(*) FROM posts WHERE workspace_id=?',(ws,)).fetchone()[0]
                    assert count == int(scenario == 'conflict-after'), count
                assert snapshots() == expected
                assert not external
                print(scenario, 'PASS newer exact target kept, unsaved form kept, expected server writes:', len(writes))
                context.close()
                return
        else:
            expect(b.locator('#toast')).to_contain_text('Post moved to Personal' if to_personal else 'Team post saved')
        assert len(writes) == 1, writes
    else:
        api(base, 'PUT', f"posts/{team['id']}", token=token,
            data={'workspace_id': expected_scope, 'text': 'Candidate moved remotely'})
        b.goto(base + '#team')
        expect(b.locator('#team-status')).to_contain_text('Your role')
        b.goto(base + '#queue')
        expect(b.locator('#posts .item').filter(has_text='Candidate moved remotely')).to_be_visible()
        assert not writes, writes
    with sqlite3.connect(db) as con:
        actual = con.execute('SELECT workspace_id FROM posts WHERE id=?', (team['id'],)).fetchone()[0]
        assert actual == expected_scope, (expected_scope, actual)
    actual = snapshots()
    assert next(p['text'] for p in json.loads(actual[0]) if p['id'] == 91) == 'Newer Personal caption'
    assert '91' not in json.loads(actual[1]), 'Scope transition overwrote newer Personal assignment'
    assert actual[2] == expected[2], 'A scope move changed the separate saved Composer draft'
    target = next((p for p in json.loads(actual[0]) if p.get('server_id') == team['id']), None)
    assert bool(target) == to_personal
    if to_personal:
        assert target['account'] == '@fixture'
        assert target['text'] == (target_text + ' submitted' if from_ui else 'Candidate moved remotely')
        if from_ui:
            assert json.loads(actual[1])[str(target['id'])] == 19
    assert not external
    print(scenario, 'PASS server scope', expected_scope, 'newer unrelated caption, assignment and draft retained')
    context.close()


with tempfile.TemporaryDirectory() as tmp:
    db = str(Path(tmp) / 'team-cache.sqlite')
    env = {'PATH': os.environ['PATH'], 'OMNI_QUIET_LOG': '1'}
    with subprocess.Popen(['node', '-e', SERVER, db], cwd=ROOT, env=env,
                          stdout=subprocess.PIPE, text=True) as server:
        try:
            base = 'http://127.0.0.1:' + str(int(server.stdout.readline())) + '/'
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
                cases = os.environ.get('CASE', 'ui-to-personal,ui-to-team,remote-to-personal,remote-to-team,race-unrelated,conflict-before,conflict-after,quota-after').split(',')
                for width in map(int, os.environ.get('WIDTHS', '390').split(',')):
                    for scenario in cases:
                        visit(browser, base, db, width, 'owner', scenario)
                browser.close()
        finally:
            server.terminate()
