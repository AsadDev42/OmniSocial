"""Verify clear, separate local and online Team actions on a loopback server."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request,urlopen
import json,os
root=Path(__file__).resolve().parents[1];base='http://127.0.0.1:'+os.getenv('QA_ASSIGNMENT_PORT','8834')+'/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for width in (390,1440):
  owner=f'ownership{width}@example.invalid'
  person=f'collocated{width}@example.invalid'
  r=Request(base+'api/auth/register',data=json.dumps({'name':'Owner QA','email':owner,'password':'Fixture-only-pass-234'}).encode(),headers={'Content-Type':'application/json'})
  token=json.load(urlopen(r))['token']
  c=b.new_context(viewport={'width':width,'height':900},has_touch=width==390,is_mobile=width==390,service_workers='block')
  c.add_init_script('localStorage.setItem("sm-backend",'+json.dumps(json.dumps({'url':base[:-1],'email':owner,'token':token}))+')')
  writes=[]; ext=[]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc!=urlparse(base).netloc: ext.append(r.request.url);return r.abort()
   if u.path.startswith('/api/'):
    if r.request.method not in ('GET','OPTIONS'):writes.append((r.request.method,u.path))
    return r.continue_()
   f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',route);p=c.new_page();l=p.locator;p.goto(base+'#team');expect(l('#team-status')).to_contain_text('Your role: owner')
  button=l('#s-team .pagehead').get_by_role('button',name='Add local assignee',exact=True)
  expect(button).to_be_visible()
  expect(button).to_have_accessible_description('For assignments on this device. Adding someone here does not give them online access.')
  button.click()
  expect(l('#emp-dialog')).to_have_accessible_name('Add local assignee')
  expect(l('#emp-form-hint')).to_contain_text('does not send an invitation')
  l('#emp-name').fill('Synthetic shared email')
  l('#emp-email').fill(person);l('#emp-save').click()
  expect(l('#toast')).to_contain_text('Local assignee added in this browser. No invitation was sent.')
  expect(l('#emp-list')).to_contain_text(person)
  expect(l('#team-list')).not_to_contain_text(person)
  assert not writes and not ext
  expect(l('#online-invite-scope')).to_contain_text('does not send an email')
  l('#team-email').fill(person);l('#team-invite-controls').get_by_role('button',name='Create invitation link').click()
  expect(l('#team-invite-out')).to_contain_text('No email was sent')
  expect(l('#team-list')).to_contain_text(person)
  expect(l('#team-list')).to_contain_text('Invited')
  assert len(writes)==1 and writes[0][1].endswith('/invite') and not ext
  print(width,'explicit local flow remains browser-only; the separate invitation link creates a pending online invitation even for the same email',flush=True)
  c.close()
