"""First-use local Sites/Funnels: actual controls, preview, navigation, reload, ZIP."""
import os
from zipfile import ZipFile
from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture

BASE = "http://site-editor-resume.test/"
WEBSITE = "Fictional studio notes"
FUNNEL = "Fictional workshop funnel"
TITLE = "Field notes"
WEB_TEXT = "The fictional studio field notes"
FUNNEL_TEXT = "The fictional workshop second-step offer"


def main(browser, width, *, baseline=False):
    context, page, act, go, _, traffic, writes = browser_fixture(browser, BASE, width, {})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    l = page.locator
    projects, pages = l("#site-project-select"), l("#site-page-select")
    title = l("#se-page-title")
    frame = page.frame_locator("#site-preview-frame")

    def start(kind, name):
        act(l("#site-new-project summary"))
        act(l("#site-new-" + kind))
        expect(l("#se-proj-name")).to_be_focused()
        l("#se-proj-name").fill(name)
        return projects.input_value()

    def content(text):
        l('[data-blk-idx="0"][data-blk-field="heading"]').fill(text)
        expect(frame.get_by_role("heading", name=text, exact=True)).to_be_visible()

    def archive():
        baseline = page.evaluate("localStorage.getItem('sm-sites')")
        with page.expect_download() as event:
            act(l("#site-download-project"))
        d = event.value
        with ZipFile(d.path()) as z:
            assert not z.testzip()
            contents = {path: z.read(path).decode() for path in z.namelist()}
        assert page.evaluate("localStorage.getItem('sm-sites')") == baseline
        assert "does not deploy" in contents["README.txt"]
        return d.suggested_filename, contents

    def expect_website_zip():
        name, files = archive()
        assert name == "fictional-studio-notes.zip", name
        assert set(files)=={"index.html","services.html","contact.html","field-notes.html","README.txt"}, set(files)
        assert WEB_TEXT in files["field-notes.html"] and FUNNEL_TEXT not in "".join(files.values())
        assert 'href="field-notes.html"' in files["index.html"]
        return name

    def expect_funnel_zip():
        name, files = archive()
        assert name == "fictional-workshop-funnel.zip", name
        assert set(files)=={"index.html","step-2.html","step-3.html","README.txt"}, set(files)
        assert FUNNEL_TEXT in files["step-2.html"] and WEB_TEXT not in "".join(files.values())
        assert "not an A/B router" in files["README.txt"]
        return name

    try:
        page.goto(BASE + "#sites")
        if l("#entry-manual").is_visible():
            act(l("#entry-manual"))
        expect(l("#s-sites")).to_be_visible()
        website = start("website", WEBSITE)
        act(l("#site-publish-btn"))
        expect(l("#site-versions-card .item")).to_have_count(1)
        act(l("#site-add-page"))
        web_page = pages.input_value()
        expect(title).to_have_value("Page 4")
        title.fill(TITLE)
        l("#se-page-slug").fill("field-notes")
        content(WEB_TEXT)
        expect(l("#site-preview-frame")).to_have_attribute("sandbox", "")
        expect(l(".site-preview-scope")).to_contain_text("Nothing is publicly hosted")
        act(l('[data-site-vp="mobile"]'))
        expect(l("#site-preview-frame")).to_have_class("site-preview-frame vp-mobile")
        if width < 760 and l(".site-back-editor").is_visible():
            act(l(".site-back-editor"))
            expect(l("#site-editor-pane")).to_be_focused()
        expect(page).to_have_url(BASE + "#sites")
        expect_website_zip()

        funnel = start("funnel", FUNNEL)
        pages.select_option(index=1)
        step = pages.input_value()
        expect(title).to_have_value("Step 2: Offer")
        act(l('[data-ab-select="B"]').first)
        content(FUNNEL_TEXT)
        expect_funnel_zip()
        stored_projects = page.evaluate("localStorage.getItem('sm-sites')")

        projects.select_option(website)
        pages.select_option(web_page)
        expect(frame.get_by_role("heading", name=WEB_TEXT, exact=True)).to_be_visible()
        go("dashboard")
        page.go_back()
        expect(page).to_have_url(BASE + "#sites")
        expect(projects).to_have_value(website)
        expect(pages).to_have_value(web_page)
        expect(frame.get_by_role("heading", name=WEB_TEXT, exact=True)).to_be_visible()
        page.reload()
        expected_web = (website, web_page)
        actual_web = (projects.input_value(), pages.input_value())
        after_web_names = (l("#se-proj-name").input_value(), title.input_value())
        wrong_or_intended_name, wrong_or_intended_files = archive()
        assert page.evaluate("localStorage.getItem('sm-sites')") == stored_projects
        print(width, "Website + fourth page at reload", expected_web == actual_web,
              "actual project/step:", after_web_names, "immediate ZIP:", wrong_or_intended_name,
              "entries", sorted(wrong_or_intended_files), flush=True)

        # The saved site wasn't deleted; a knowledgeable user can reselect and correctly export it.
        projects.select_option(website)
        pages.select_option(web_page)
        expect(title).to_have_value(TITLE)
        expect(frame.get_by_role("heading", name=WEB_TEXT, exact=True)).to_be_visible()
        expect_website_zip()

        projects.select_option(funnel)
        pages.select_option(step)
        expect(frame.get_by_role("heading", name=FUNNEL_TEXT, exact=True)).to_be_visible()
        page.reload()
        expected_step = (funnel, step)
        actual_step = (projects.input_value(), pages.input_value())
        print(width, "Newest funnel + second step at reload", expected_step == actual_step,
              "actual project/step:", (l("#se-proj-name").input_value(), title.input_value()),
              "expected step variant still in ZIP:", expect_funnel_zip(), flush=True)
        pages.select_option(step)
        expect(frame.get_by_role("heading", name=FUNNEL_TEXT, exact=True)).to_be_visible()
        if not baseline:
            assert wrong_or_intended_name == "fictional-studio-notes.zip"
            assert WEB_TEXT in wrong_or_intended_files["field-notes.html"]
            assert page.evaluate("JSON.parse(sessionStorage.getItem('sm-sites-selection-v1'))") == list(expected_step)
            expect(l("#site-selection-notice")).to_be_hidden()

            # A different project's page ID must never fall back to this website's Home.
            page.evaluate("(ids)=>sessionStorage.setItem('sm-sites-selection-v1',JSON.stringify(ids))", [website, step])
            page.reload()
            expect(projects).to_have_value(website)
            expect(pages).to_have_value("")
            expect(l("#site-selection-notice")).to_contain_text("page or step is no longer available")
            expect(l("#site-download-btn")).to_be_disabled()
            expect(l("#site-download-project")).to_be_disabled()
            expect(l("#site-selected-editor")).to_be_hidden()
            pages.select_option(web_page)
            expect(title).to_have_value(TITLE)

            # A new tab has its normal default and can intentionally restore/delete local fixture data.
            other = context.new_page()
            other.on("pageerror", lambda error: errors.append(str(error)))
            other.goto(BASE + "#sites")
            new_projects = other.locator("#site-project-select")
            expect(new_projects).to_have_value(funnel)
            expect(other.locator("#se-page-title")).to_have_value("Step 1: Opt-in")
            new_projects.select_option(website)
            act(other.locator("#site-versions-card .item").get_by_role("button",name="Restore",exact=True))
            expect(other.locator("#toast")).to_contain_text("Restored v1")
            page.reload()
            expect(projects).to_have_value(website)
            expect(pages).to_have_value("")
            expect(l("#site-selection-notice")).to_contain_text("page or step is no longer available")
            expect(l("#site-download-btn")).to_be_disabled()
            expect(l("#site-download-project")).to_be_disabled()
            pages.select_option(index=2)
            expect(title).to_have_value("Services")
            known_name, known_files = archive()
            assert known_name == "fictional-studio-notes.zip" and "field-notes.html" not in known_files

            act(other.locator("#site-delete-proj"))
            expect(other.locator("#ask-msg")).to_contain_text(WEBSITE)
            act(other.locator("#ask-ok"))
            expect(other.locator("#toast")).to_contain_text("Now editing " + FUNNEL)
            expect(new_projects).to_have_value(funnel)

            # The first tab still shows its now-deleted selection; the attempted export must stop.
            downloads = []
            page.on("download", lambda event: downloads.append(event.suggested_filename))
            expect(projects).to_have_value(website)
            act(l("#site-download-project"))
            expect(l("#site-selection-notice")).to_contain_text("selected project is no longer available")
            expect(projects).to_be_focused()
            expect(projects).to_have_value("")
            expect(pages).to_be_disabled()
            expect(l("#site-download-btn")).to_be_disabled()
            expect(l("#site-download-project")).to_be_disabled()
            expect(l("#site-selected-editor")).to_be_hidden()
            assert l("#site-preview-frame").get_attribute("srcdoc") is None
            assert not downloads
            page.reload()
            expect(projects).to_have_value("")
            expect(l("#site-download-btn")).to_be_disabled()
            expect(l("#site-download-project")).to_be_disabled()
            projects.select_option(funnel)
            pages.select_option(step)
            expect_funnel_zip()
            other.close()
            print(width, "PASS explicit recovery of mismatch, missing page via version restore, stale export/missing project, normal explicit delete, new-tab defaults", flush=True)
        assert not traffic and not writes and not errors, (traffic, writes, errors)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        print(width, "working: create website/funnel, real sandbox, local persistence, same-tab Back, exact archived bytes; no requests/writes externally", flush=True)
        return actual_web == expected_web and actual_step == expected_step
    finally:
        context.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
        results = {width:main(browser,width,baseline=os.getenv("SITE_BASELINE")=="1") for width in (320,390,1440)}
        browser.close()
    assert all(results.values()), results
