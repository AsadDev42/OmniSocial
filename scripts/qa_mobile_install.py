"""Smoke-test the packaged assets and the browser install controls."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root = Path(__file__).resolve().parents[1]
for folder in ('android/app/src/main/assets/public','ios/App/App/public'):
    target = root/'mobile'/folder
    for asset in ('index.html','workspace.js','app.js','listening.js','sw.js'):
        assert (target/asset).read_bytes() == (root/'mobile/www'/asset).read_bytes()
    assert not (target/'backend/src').exists()
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
    for native in (False, True):
        p = b.new_page(viewport=dict(width=390,height=840),service_workers='block')
        p.set_default_timeout(10000)
        p.goto('http://127.0.0.1:8080/'+('mobile/www/' if native else ''))
        if p.locator('#entry-manual').is_visible():
            p.locator('#entry-manual').press('Enter')
        p.evaluate("openSection('settings')")
        panel = p.locator('#install-planner')
        if native:
            expect(panel).to_be_hidden()
            p.evaluate("openSection('composer')")
            expect(p.locator('#p-text')).to_be_visible()
        else:
            panel.locator('summary').click()
            p.evaluate("""() => {
              const event=new Event('beforeinstallprompt',{cancelable:true});
              event.prompt=async()=>window.dispatchEvent(new Event('appinstalled'));
              window.dispatchEvent(event)
            }""")
            panel.locator('button').press('Enter')
            expect(panel.locator('[role=status]')).to_have_text('OmniSocial is installed.')
        p.close()
    b.close()
