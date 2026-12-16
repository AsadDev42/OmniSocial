"""Exercise browser-local Team roles and an isolated workspace invitation.

Runs its own in-memory Express/SQLite server. Requires backend/node_modules,
Python Playwright and optionally CHROMIUM_PATH. No email or provider service.
"""
from pathlib import Path
import json
import os
from secrets import token_urlsafe
from subprocess import Popen, PIPE
from urllib.parse import urlsplit
from urllib.request import ProxyHandler, Request, build_opener

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SERVER = """
const {createApp} = require('./backend/src/app'), {openDb} = require('./backend/src/db');
const app = createApp(openDb(':memory:'), {
  registrationOpen: true, jwtSecret: require('node:crypto').randomBytes(32).toString('hex')
});
const server = app.listen(0,'127.0.0.1',() => console.log(server.address().port));
"""


def check(browser, base, width):
    owner = f'ownership{width}@example.invalid'
    person = f'collocated{width}@example.invalid'
    request = Request(base + '/api/auth/register', data=json.dumps({
        'name': 'Owner QA', 'email': owner, 'password': token_urlsafe(24)
    }).encode(), headers={'Content-Type': 'application/json'})
    with build_opener(ProxyHandler({})).open(request, timeout=8) as response:
        token = json.load(response)['token']
    touch = width < 760
    ctx = browser.new_context(viewport={'width': width, 'height': 900}, has_touch=touch,
                              is_mobile=touch, service_workers='block', reduced_motion='reduce')
    session = json.dumps({'url': base, 'email': owner, 'token': token})
    ctx.add_init_script('if(top===window)localStorage.setItem("sm-backend",' + json.dumps(session) + ');')
    writes, external = [], []

    def route(r):
        url = urlsplit(r.request.url)
        if url.netloc != urlsplit(base).netloc:
            external.append(url.path)
            return r.abort()
        if url.path.startswith('/api/'):
            if r.request.method not in ('GET', 'OPTIONS'):
                writes.append((r.request.method, url.path))
                if r.request.method != 'POST' or not url.path.endswith('/invite'):
                    return r.abort()
            return r.continue_()
        file = ROOT / (url.path.strip('/') or 'index.html')
        return r.fulfill(path=file) if file.is_file() else r.fulfill(status=404)

    ctx.route('**/*', route)
    page = ctx.new_page()
    page.set_default_timeout(8000)
    at = page.locator

    def activate(target):
        target.tap() if touch else target.press('Enter')

    page.goto(base + '/#team')
    expect(at('#team-status')).to_contain_text('Your role: Owner')
    button = at('#team-local-panel').get_by_role('button', name='Add local assignee', exact=True)
    expect(button).to_be_visible()
    expect(button).to_have_accessible_description(
        'For assignments on this device. Adding someone here does not give them online access.')
    activate(button)
    expect(at('#emp-dialog')).to_have_accessible_name('Add local assignee')
    expect(at('#emp-form-hint')).to_contain_text('does not send an invitation')
    at('#emp-name').fill('Synthetic shared email')
    at('#emp-email').fill(person)
    activate(at('#emp-save'))
    expect(at('#toast')).to_contain_text('Local assignee added in this browser. No invitation was sent.')
    expect(at('#emp-list')).to_contain_text(person)
    expect(at('#team-list')).not_to_contain_text(person)
    expect(at('#nav-team')).to_have_text('1 member')
    activate(at('#emp-list [data-act=editEmployee]'))
    at('#emp-role').select_option('admin')
    activate(at('#emp-save'))
    expect(at('#emp-list')).to_contain_text('Local role: Admin')
    expect(at('#team-list')).not_to_contain_text(person)
    expect(at('#nav-team')).to_have_text('1 member')
    assert page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth')
    assert not writes and not external

    expect(at('#online-invite-scope')).to_contain_text('does not send an email')
    at('#team-email').fill(person)
    activate(at('#team-invite-controls').get_by_role('button', name='Create invitation link'))
    expect(at('#team-invite-out')).to_contain_text('No email was sent')
    expect(at('#team-list')).to_contain_text(person)
    expect(at('#team-list')).to_contain_text('Invited')
    expect(at('#team-list')).to_contain_text('role: Editor')
    expect(at('#nav-team')).to_have_text('1 member')
    assert len(writes) == 1 and writes[0][1].endswith('/invite') and not external
    print(width, 'PASS local Admin and separate pending Editor for same email; one active member only')
    ctx.close()


if __name__ == '__main__':
    env = {'PATH': os.environ['PATH'], 'OMNI_QUIET_LOG': '1'}
    with Popen(['node', '-e', SERVER], cwd=ROOT, env=env, stdout=PIPE, text=True) as server:
        try:
            address = 'http://127.0.0.1:' + str(int(server.stdout.readline()))
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                             args=['--no-sandbox', '--disable-dev-shm-usage'])
                for viewport in (320, 390, 1440):
                    check(browser, address, viewport)
                browser.close()
        finally:
            server.terminate()
