"""Team-only saves and refreshes must not replace other tabs' Personal records."""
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
    team = api(base, 'POST', 'posts', token=token, data={
        'platform': 'Instagram', 'account': '@fixture', 'status': 'draft',
        'workspace_id': ws, 'text': 'Original Team caption',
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
                if not (r.request.method == 'PUT' and url.path == f"/api/posts/{team['id']}"):
                    return r.abort()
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
    context.add_init_script('for (const [k,v] of Object.entries('+json.dumps(seed)+')) '
                            'if (localStorage.getItem(k)===null) localStorage.setItem(k, JSON.stringify(v));')

    a, b = context.new_page(), context.new_page()
    for tab in (a, b):
        tab.goto(base + '#queue')
        expect(tab.locator('#posts .item').filter(has_text='Original Team caption')).to_be_visible()
        expect(tab.locator('#posts .item').filter(has_text='Original Personal caption')).to_be_visible()

    def edit(tab, caption):
        tab.locator('#posts .item').filter(has_text=caption).get_by_role('button', name='Edit', exact=True).click()
        expect(tab.locator('#p-text')).to_have_value(caption)

    def snapshots():
        return a.evaluate("""['sm-posts','sm-assign','sm-composer-draft-v2']
                             .map(k => localStorage.getItem(k))""")

    if scenario == 'transition':
        # The exception is a real change of scope. Verify the owner may still move
        # one record, and a remote move back removes only the cached copy.
        edit(b, 'Original Team caption')
        b.locator('#p-workspace').select_option('')
        b.locator('#add-post-btn').click()
        expect(b.locator('#toast')).to_contain_text('Post moved to Personal')
        assert writes == [('PUT', f"/api/posts/{team['id']}")], writes
        def personal_rows():
            return json.loads(snapshots()[0])
        moved = next(post for post in personal_rows() if post.get('server_id') == team['id'])
        assert moved['workspace_id'] is None
        with sqlite3.connect(db) as con:
            assert con.execute('SELECT workspace_id FROM posts WHERE id=?', (team['id'],)).fetchone() == (None,)
        api(base, 'PUT', f"posts/{team['id']}", token=token,
            data={'workspace_id': ws, 'text': 'Returned to Team'})
        b.goto(base + '#team')
        expect(b.locator('#team-status')).to_contain_text('Your role')
        b.goto(base + '#queue')
        expect(b.locator('#posts .item').filter(has_text='Returned to Team')).to_be_visible()
        assert [row['text'] for row in personal_rows()] == ['Original Personal caption']
        assert not external, external
        print(width, role, scenario, 'PASS explicit Team-to-Personal move and cache removal on move back')
        context.close()
        return

    if scenario == 'save':
        edit(b, 'Original Team caption')
        expect(b.locator('#p-workspace')).to_have_value(str(ws))
        b.locator('#p-text').fill('Team caption saved independently')
    edit(a, 'Original Personal caption')
    a.locator('#p-text').fill('Newer Personal caption')
    a.locator('#add-post-btn').click()
    expect(a.locator('#toast')).to_contain_text('Post updated')
    expected = snapshots()
    assert 'Newer Personal caption' in expected[0]
    b.evaluate('''() => {
        const keys = new Set(['sm-posts','sm-assign','sm-composer-draft-v2']);
        window.personalWrites = [];
        for (const method of ['setItem','removeItem']) {
            const native = Storage.prototype[method];
            Storage.prototype[method] = function(key, ...args) {
                if (this === localStorage && keys.has(key)) window.personalWrites.push([key,method]);
                return native.call(this, key, ...args);
            };
        }
    }''')
    if scenario == 'save':
        b.locator('#add-post-btn').click()
        expect(b.locator('#toast')).to_contain_text('Team post saved')
        assert snapshots()[0] == expected[0], 'Team save overwrote the newer Personal queue'
        assert writes == [('PUT', f"/api/posts/{team['id']}")], writes
        expect(b.locator('#p-text')).to_have_value('Unsaved Personal caption')
    else:
        api(base, 'PUT', f"posts/{team['id']}", token=token,
            data={'text': 'Team caption saved independently'})
        b.goto(base + '#team')
        expect(b.locator('#team-status')).to_contain_text('Your role')
        b.goto(base + '#queue')
        expect(b.locator('#posts .item').filter(has_text='Team caption saved independently')).to_be_visible()
        assert snapshots()[0] == expected[0], 'Team refresh overwrote the newer Personal queue'
        assert not writes, writes
    assert snapshots() == expected, 'The Team operation wrote a Personal assignment or in-progress draft'
    assert b.evaluate("window.personalWrites") == [], b.evaluate("window.personalWrites")
    with sqlite3.connect(db) as con:
        assert con.execute('SELECT workspace_id,text FROM posts WHERE id=?', (team['id'],)).fetchone() == (
            ws, 'Team caption saved independently')
    b.goto(base + '#queue')
    b.reload()
    expect(b.locator('#posts .item').filter(has_text='Newer Personal caption')).to_be_visible()
    expect(b.locator('#posts .item').filter(has_text='Team caption saved independently')).to_be_visible()
    assert not external, external
    print(width, role, scenario, 'PASS real Team state; newer Personal queue, assignment and draft unchanged')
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
                cases = os.environ.get('QA_TEAM_CACHE_CASES', 'save,refresh,transition').split(',')
                for width, role in ((320, 'editor'), (390, 'owner'), (1440, 'editor')):
                    for scenario in cases:
                        if scenario == 'transition' and role != 'owner':
                            continue
                        visit(browser, base, db, width, role, scenario)
                browser.close()
        finally:
            server.terminate()
