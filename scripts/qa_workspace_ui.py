"""Run against a local static server. Optional AXE_PATH points to axe.min.js."""
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

url = os.getenv("WORKSPACE_URL", "http://127.0.0.1:8080/")
pages = "dashboard queue composer calendar analytics accounts connect outreach inbox library settings"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width, theme in [(360, "light"), (768, "light"), (1440, "dark")]:
        page = browser.new_page(viewport={"width": width, "height": 900}, service_workers="block")
        page.add_init_script(f"""localStorage.setItem('sm-theme-version','2');
            localStorage.setItem('sm-theme','{theme}')""")
        page.goto(url)
        if page.locator("#entry-manual").is_visible():
            page.locator("#entry-manual").press("Enter")
            expect(page.locator("#toast")).not_to_have_class(re.compile(r"\bshow\b"), timeout=10000)
        expect(page.locator("html")).to_have_attribute("data-theme", theme)
        expect(page.locator("#cmd-open")).to_have_accessible_name(re.compile("Search"))
        print(width, page.evaluate("""() => ({
          load: performance.getEntriesByType('navigation')[0].loadEventEnd,
          fonts: performance.getEntriesByType('resource').filter(r=>r.name.includes('geist.woff2')).length,
          images: [...document.images].length
        })"""))
        if os.getenv("AXE_PATH"):
            page.evaluate(Path(os.environ["AXE_PATH"]).read_text() + "\n;void 0")
        for name in pages.split():
            elapsed = page.evaluate("""async name => {
              const start = performance.now()
              openSection(name)
              await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
              return Math.round(performance.now()-start)
            }""", name)
            expect(page.locator("#s-" + name)).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, name)
            print(name, elapsed)
            if os.getenv("AXE_PATH"):
                # Contrast must be sampled after the navigation fade completes.
                page.wait_for_timeout(350)
                errors = page.evaluate("""async () => (await axe.run({
                  runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']
                })).violations.map(v=>[v.id,v.nodes[0].target])""")
                assert not errors, (width, name, errors)
        # Empty workspaces intentionally hide the status card. Use a transient local fixture.
        page.evaluate("""posts.push({id:123, status:"draft", platform:"Instagram", text:"QA draft"});""")
        for view in ["draft", "review", "ready", "all"]:
            page.evaluate("openSection('dashboard')")
            page.locator(f'#s-dashboard [data-queue-view="{view}"]').press("Enter")
            expect(page.locator("#s-queue")).to_be_visible()
        page.close()
    browser.close()
