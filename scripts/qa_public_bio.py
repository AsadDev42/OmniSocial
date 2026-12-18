"""Exercise public bio management and caption scoring using a disposable, loopback-only SQLite server."""
from pathlib import Path
from subprocess import Popen, PIPE
import os
from playwright.sync_api import sync_playwright, expect

server = Popen(["node", "-e", """
const db=require('./src/db').openDb(':memory:');
db.exec("CREATE TRIGGER fixture AFTER INSERT ON workspaces BEGIN INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES(NEW.id,'Instagram','@local_example','connected'); END;");
const app=require('./src/app').createApp(db,{hosted:true,jwtSecret:'test-secret'});
const server=app.listen(0,'127.0.0.1',()=>{console.log(server.address().port);console.log=()=>{};});
"""], cwd=Path(__file__).resolve().parents[1]/'backend', stdout=PIPE, text=True)
try:
    base = "http://127.0.0.1:"+server.stdout.readline().strip()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        p = browser.new_page(viewport={"width":390,"height":820})
        p.set_default_timeout(10000)
        p.on("pageerror",lambda e: print(e.stack))
        user={"email":"local@example.test","password":"password123"}
        token=p.request.post(base+"/api/auth/register",data=user).json()["token"]
        p.goto(base+"/OmniSocial/index.html")
        p.evaluate("""([url,email,token])=>{
            localStorage.setItem('sm-backend',JSON.stringify({url,email,token}));
            localStorage.setItem('sm-local-owner',url+'|'+email);
            localStorage.setItem('sm-bio',JSON.stringify([{name:'Demo',url:'https://example.org/shop'}]));
        }""",[base,user['email'],token])
        p.reload()
        p.evaluate("openSection('settings')")
        p.locator('#public-bio summary').click()
        p.locator('#bio-refresh').click()
        expect(p.locator('#public-bio [role=status]')).to_have_text('No public page.')
        p.locator('#bio-manage input').fill('Local example')
        p.locator('#bio-publish').click()
        expect(p.locator('#ask-details')).to_contain_text('example.org')
        p.locator('#ask-ok').click()
        link=p.locator('#bio-live a').get_attribute('href')
        assert link.startswith(base+'/bio/')
        assert p.request.get(link).status==200
        p.locator('#bio-unpublish').click()
        p.locator('#ask-ok').click()
        expect(p.locator('#public-bio [role=status]')).to_have_text('No public page.')
        assert p.request.get(link).status==404
        p.wait_for_function("() => window.OmniAppHooks?.getConnections().length > 0")
        p.evaluate("openSection('composer')")
        p.locator('#p-text').fill('New collection available today.')
        p.get_by_text('Caption tools',exact=True).click()
        panel=p.locator('#caption-check')
        panel.locator('summary').click()
        panel.get_by_label('Words to include').fill('summer')
        panel.locator('button').click()
        expect(panel.locator('[role=status]')).to_contain_text('summer')
        p.locator('#p-text').fill('Summer collection available today.')
        expect(panel.locator('[role=status]')).to_be_empty()
        browser.close()
finally:
    server.terminate()
    server.wait()
