"""Test the real hosted application with disposable records and a simulated provider."""
import os
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
SERVER = """
const {openDb}=require('./backend/src/db');
const {createApp}=require('./backend/src/app');
let app; const init=()=>app=createApp(openDb(':memory:'),{jwtSecret:'synthetic',registrationOpen:true,hosted:true,
  schedulerMode:'off',billing:{key:'sk_test_fixture',origin:'https://test.example',
  fetch:async()=>{throw Error('No external requests in QA')}}});
const server=require('http').createServer((req,res)=>app(req,res)).listen(0,'127.0.0.1',()=>{
  process.env.CORS_ORIGINS='http://127.0.0.1:'+server.address().port;
  init();console.log(server.address().port);
});
"""
server = Popen(["node","-e",SERVER], cwd=ROOT, stdout=PIPE, text=True,
               env={**os.environ,"OMNI_QUIET_LOG":"1"})
try:
    origin = "http://127.0.0.1:" + str(int(server.stdout.readline()))
    base = origin + "/OmniSocial/"
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
        for width in [320,390,1440]:
            page = browser.new_page(viewport={"width":width,"height":820},reduced_motion="reduce",
                                    service_workers="allow")
            page.set_default_timeout(7500)
            errors = []
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
            page.goto(base+"website/#client-example")
            expect(page.locator("#home-practice")).to_have_attribute("open","")
            sample=page.locator("#client-example")
            before=page.evaluate('JSON.stringify(localStorage)')
            for step in range(1,5):
                expect(sample.locator("h3")).to_contain_text(f"{step} of 4")
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                sample.locator(".btn").focus()
                page.keyboard.press("Enter")
            assert before==page.evaluate('JSON.stringify(localStorage)')
            page.goto(base+"website/pricing.html")
            expect(page.get_by_text("Primary owners can open test billing in Team")).to_be_visible()
            page.locator("#yearly").click()
            page.locator("#channels").fill("11")
            page.locator(".expenses summary").click()
            expect(page.locator(".expenses output")).to_contain_text("3 unknown")
            for field,value in zip(page.locator(".expense-fields input").all(),["10","12.50","5"]):
                field.fill(value)
            expect(page.locator(".expenses output")).to_contain_text("Essentials $80.83 · Team $130.83")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            page.goto(base)
            page.locator("#entry-start").click()
            expect(page.locator("#be-url")).to_have_value(origin)
            page.locator("#be-email").fill(f"example{width}@example.net")
            page.locator("#be-pass").fill("Synthetic-only-124")
            page.locator("#be-register-btn").click()
            page.locator("#ask-ok").click()
            expect(page.locator("#be-status")).to_contain_text("Signed in")
            page.goto(base+"#team")
            page.locator("#billing-preview summary").click()
            expect(page.locator("#billing-preview [role=status]")).to_have_text("No test subscription.")
            page.locator('#billing-preview [name=channels]').fill("11")
            expect(page.locator(".billing-quote")).to_contain_text("$64 USD per month")
            page.locator("#billing-preview .btn").click()
            expect(page.locator("#billing-preview [role=status]")).to_contain_text("Unable to verify")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert not errors, errors
            print(width,"hosted registration, sample workflow, fees, owner quote and provider outage passed",flush=True)
            page.close()
        browser.close()
finally:
    server.terminate()
    server.wait()
