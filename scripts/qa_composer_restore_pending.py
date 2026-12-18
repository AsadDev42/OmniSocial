"""Keep a delayed device-attachment read from leaving a stale validation error."""
import os
from playwright.sync_api import expect, sync_playwright
from qa_media_validation import BASE, PERSONAL_ACCOUNT, RED, assets, attach, payload

HOLD = """(() => {
  if (location.origin !== 'http://localhost:8794' || !sessionStorage.getItem('holdAssetLookup')) return;
  const previous = IDBObjectStore.prototype.get;
  const setter = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess').set;
  IDBObjectStore.prototype.get = function (key) {
    const request = previous.call(this, key);
    if (this.name !== 'drafts' || key !== 'composer-slides') return request;
    Object.defineProperty(request, 'onsuccess', {set(callback) {
      setter.call(request, event => {
        window.resumeOriginalLookup = () => callback.call(request, event);
      });
    }});
    return request;
  };
})();"""
with sync_playwright() as browser_tools:
    browser = browser_tools.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],
        args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
    with browser.new_context(viewport={'width':390,'height':900},is_mobile=True,has_touch=True,
                             service_workers='block') as context:
        unexpected = []
        context.route('**/*',lambda r: assets(r, [], unexpected))
        context.add_init_script(HOLD)
        page = context.new_page()
        page.goto(BASE + '/#composer',wait_until='domcontentloaded')
        page.get_by_role('button',name='Plan on this device',exact=True).click()
        page.locator('#composer-add-account').click()
        page.locator('#ask-ok').click()
        page.locator('#ask-input').fill(PERSONAL_ACCOUNT)
        page.locator('#ask-ok').click()
        page.locator('#p-text').fill('Draft whose attachment is slowly restoring')
        attach(page,payload(RED,'slow-original.png'))
        expect(page.locator('#composer-attachment-state')).to_contain_text('Attachment saved.')
        page.evaluate("sessionStorage.setItem('holdAssetLookup','1')")
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("typeof window.resumeOriginalLookup==='function'")
        expect(page.locator('#attached-media')).to_contain_text('Checking the saved attachment')
        expect(page.locator('#remove-media')).to_be_hidden()
        page.locator('#add-post-btn').click()
        expect(page.locator('#toast')).to_contain_text('Wait for the saved attachment')
        expect(page.locator('#p-error')).to_be_empty()
        assert page.evaluate("!JSON.parse(localStorage.getItem('sm-posts')||'[]').length")
        page.evaluate('window.resumeOriginalLookup()')
        expect(page.locator('#attached-media')).to_contain_text('slow-original.png')
        expect(page.locator('#attached-media')).to_contain_text('saved in this browser')
        expect(page.locator('#p-error')).to_be_empty()
        print('PASS: pending Save did not create a post or mark media invalid; same file recovered and no error remained.')
        assert not unexpected, unexpected
    browser.close()
