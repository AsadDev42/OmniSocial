from playwright.sync_api import sync_playwright,expect
from urllib.parse import urlparse,parse_qs
from pathlib import Path
import json,os
root=Path(__file__).resolve().parents[1]; URL='http://localhost:8814/'; token='synthetic-authorized-client-token'; dead='synthetic-expired-link-from-fixture'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  state=dict(post=dict(id=101,platform='LinkedIn Page',account='QA Studio',status='review',workspace_id=11,date='2026-12-30',time='17:00',timezone='UTC',text='Main QA caption',variants={'LinkedIn Page':'Exact LinkedIn variant'},comment='Exact first comment',media='https://example.invalid/QA-media.mp4'),published=False,created=0,revoked=False,comments=[])
  calls=[]; external=[]; offline=[True]; fail_refresh=[False]
  old='synthetic-authorized-legacy-link'
  ws=dict(id=11,name='QA studio',role='owner')
  def route(r):
   u=urlparse(r.request.url); path=u.path; m=r.request.method
   if u.netloc!='localhost:8814':external.append(u.geturl());return r.abort()
   if not path.startswith('/api/'):
    f=root/(path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
   calls.append((m,path))
   post=state['post']; public=dict(post,text=post['variants']['LinkedIn Page'])
   if m=='POST' and path=='/api/posts/101/share':
    assert r.request.post_data_json=={'days':14,'feedback_only':True}
    state['created']+=1;return r.fulfill(status=201,json=dict(id=5,token=token,expires_at='2026-12-27T18:00:00Z',feedback_only=True))
   if path==f'/api/share/{dead}' or path.startswith(f'/api/share/{token}') and state['revoked']:
    return r.fulfill(status=404,json={'error':'Ye link ab kaam nahi karta, naya link mango'})
   if path==f'/api/share/{old}':return r.fulfill(json=dict(post=public,comments=[],may_change_status=True,approval_due_now=True))
   if path==f'/api/share/{token}' and offline[0]:return r.fulfill(status=503,json={'error':'Fixture outage'})
   if path==f'/api/share/{token}':return r.fulfill(json=dict(post=public,comments=state['comments'],may_change_status=False))
   if path==f'/api/share/{token}/comment':
    q=r.request.post_data_json; state['comments'].append(q)
    decision=q['decision'];offline[0]=fail_refresh[0]
    return r.fulfill(status=201,json=dict(ok=True,decision=decision,post_status=post['status'],approved_applied=False,changes_applied=False))
   if m=='DELETE' and path=='/api/share/5':state['revoked']=True;return r.fulfill(json={'revoked':True})
   if path=='/api/share-links':return r.fulfill(json={'share_links':[dict(id=5,post=public,feedback_only=True,expires_at='2026-12-27T18:00:00Z',revoked=state['revoked'],comments=len(state['comments']))] if state['created'] else []})
   if path=='/api/share-links/5/comments':return r.fulfill(json={'comments':state['comments']})
   out={'workspaces':[ws]} if path=='/api/workspaces' else {'workspace':ws,'role':'owner','members':[]} if path.endswith('/members') else {'posts':[post],'total':1} if path=='/api/posts' else {'connections':[],'queue':[]}
   return r.fulfill(json=out)
  def ctx():
   c=b.new_context(viewport={'width':w,'height':930},service_workers='block');c.set_default_timeout(4500);c.route('**/*',route);return c
  actual=URL+'?share='+token+'&be='+URL.rstrip('/')
  client=ctx();q=client.new_page();q.goto(actual,wait_until='load');dlg=q.locator('#share-dialog')
  expect(dlg).to_contain_text('Could not load this review right now')
  expect(dlg.get_by_role('button',name='Approve')).to_have_count(0)
  offline[0]=False
  dlg.get_by_role('button',name='Retry loading review').click()
  expect(dlg).to_contain_text('Exact LinkedIn variant');expect(dlg).to_contain_text('QA Studio');expect(dlg).to_contain_text('17:00 (UTC)');expect(dlg).to_contain_text('Exact first comment')
  expect(dlg.get_by_role('link',name='https://example.invalid/QA-media.mp4')).to_have_attribute('href',state['post']['media'])
  dlg.get_by_role('button',name='Send comment').click();expect(q.locator('#share-feedback')).to_contain_text('Enter a comment');assert not state['comments']
  dlg.get_by_role('textbox',name='Your name').fill('QA Reviewer')
  dlg.get_by_role('textbox',name='Comment',exact=True).fill('A synthetic review note')
  dlg.get_by_role('button',name='Send comment').click();expect(dlg.locator('#share-comments')).to_contain_text('A synthetic review note')
  expect(dlg).to_contain_text('Queue status: In review')
  fail_refresh[0]=True
  dlg.get_by_role('button',name='Approve').click()
  expect(dlg).to_contain_text('Approval recorded. The queue status is unchanged.')
  expect(dlg).to_contain_text('Do not resubmit your decision')
  assert len(state['comments'])==2
  fail_refresh[0]=False;offline[0]=False
  dlg.get_by_role('button',name='Retry loading review').click()
  expect(dlg.locator('#share-comments')).to_contain_text('Approved by client');assert state['post']['status']=='review'
  dlg.get_by_role('button',name='Request changes').click()
  expect(q.locator('#share-feedback')).to_contain_text('Describe what should change')
  assert len(state['comments'])==2
  dlg.get_by_role('textbox',name='Comment',exact=True).fill('Shorten the opening.')
  dlg.get_by_role('button',name='Request changes').click()
  expect(dlg.locator('#share-comments')).to_contain_text('Shorten the opening.')
  assert state['post']['status']=='review' and state['comments'][-1]['body']=='Shorten the opening.'
  q.goto(actual.replace(token,old),wait_until='load')
  expect(dlg).to_contain_text('can change the queue status')
  dlg.get_by_role('button',name='Approve').click()
  expect(q.locator('#ask-msg')).to_contain_text('due immediately')
  q.locator('#ask-cancel').click()
  assert len(state['comments'])==3
  state['revoked']=True
  for url in [actual,actual.replace(token,dead)]:
   q.goto(url,wait_until='load');expect(dlg).to_contain_text('This link is no longer available')
   expect(dlg.get_by_role('button',name='Approve')).to_have_count(0)
   expect(dlg.get_by_role('button',name='Request changes')).to_have_count(0)
   expect(dlg.get_by_role('button',name='Close')).to_be_focused()
   expect(dlg).not_to_contain_text('Exact LinkedIn variant')
  assert not external,external
  print(w,'PASS recipient recovery, feedback only, blank reason blocked, legacy warning, revoke and unavailable close-only',flush=True)
  client.close()
