"""Check that shared handle spelling cannot join unrelated local contacts."""
import csv
import io
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8928"
ACCOUNT = "@fixture_tiktok"
HANDLE = "@same_handle"


def read_contacts(page):
    return page.evaluate("JSON.parse(localStorage.getItem('sm-contacts') || '[]')")


def by_channel(page):
    return {row["channel"]: row for row in read_contacts(page) if row["handle"].lstrip("@").lower() == HANDLE[1:]}


def routes(ctx):
    external = []

    def serve(request):
        url = urlsplit(request.request.url)
        if url.netloc != "localhost:8928" or request.request.method != "GET" or url.path.startswith("/api/"):
            external.append(request.request.url)
            return request.abort()
        path = ROOT / (url.path.strip("/") or "index.html")
        return request.fulfill(path=path) if path.is_file() else request.fulfill(status=404)

    ctx.route("**/*", serve)
    return external


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (320, 390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 920}, has_touch=width < 600)
        external = routes(ctx)
        page = ctx.new_page()
        page.set_default_timeout(5000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        loc = page.locator
        page.goto(ORIGIN + "/#contacts")
        loc("#entry-manual").click()
        page.goto(ORIGIN + "/#contacts")

        def add(name, handle, channel, stage="lead", tags="", email="", phone=""):
            loc("#crm-add-toggle").click()
            loc("#crm-name").fill(name)
            loc("#crm-handle").fill(handle)
            loc("#crm-channel").select_option(channel)
            loc("#crm-stage").select_option(stage)
            loc("#crm-tags").fill(tags)
            loc("#crm-email").fill(email)
            loc("#crm-phone").fill(phone)
            page.get_by_role("button", name="Save contact", exact=True).click()

        add("Instagram lead", HANDLE, "Instagram", "opted_out", "instagram-only")
        original = by_channel(page)["Instagram"]
        assert original["optedOut"]
        page.goto(ORIGIN + "/#inbox")
        loc("#in-log").click()
        loc("#in-platform").select_option("TikTok")
        loc("#in-add-account").click()
        loc("#ask-input").fill(ACCOUNT)
        loc("#ask-ok").click()
        expect(loc("#in-account")).to_have_value(ACCOUNT)
        loc("#in-sender").fill(HANDLE)
        loc("#in-message").fill("TikTok context must not join Instagram")
        loc("#s-inbox [data-act=addInbox]").click()
        loc("#inbox-list [data-inbox-id]").filter(has_text=HANDLE).click()
        loc("#in-reader").get_by_role("button", name="Save to Contacts", exact=True).click()
        channel = by_channel(page)
        assert set(channel) == {"Instagram", "TikTok"}, f"{width}px: {channel}"
        assert channel["Instagram"] == original
        assert channel["TikTok"]["stage"] == "lead" and not channel["TikTok"]["optedOut"]
        assert channel["TikTok"]["timeline"][0]["text"] == "DM: TikTok context must not join Instagram"
        tt = channel["TikTok"]["id"]

        page.goto(ORIGIN + "/#contacts")
        add("Same TikTok profile", "SAME_HANDLE", "TikTok", tags="tiktok-only")
        channel = by_channel(page)
        assert len(channel) == 2 and channel["TikTok"]["id"] == tt
        assert channel["Instagram"] == original
        assert "tiktok-only" in channel["TikTok"]["tags"]
        assert "instagram-only" not in channel["TikTok"]["tags"]
        expect(loc("#crm-count")).to_have_text("2 contacts")

        add("Separate email lead", "@only_email", "Instagram", email="fixture@example.invalid")
        add("Separate phone lead", "@only_phone", "Instagram", phone="+1 (202) 555-0144")

        payload = (
            "name,handle,channel,email,phone,tags,note\n"
            "Instagram imports,SAME_HANDLE, iG ,,,ig_from_csv,Instagram-only CSV note\n"
            "YouTube lead,@same_handle,YouTube,,,yt_from_csv,YouTube-only CSV note\n"
            "Found email,@another_handle,TikTok,FIXTURE@EXAMPLE.INVALID,,same_email,Matching email only\n"
            "Found phone,@another_handle,Facebook Page,,12025550144,same_phone,Matching phone only\n"
        )
        loc("#crm-import-file").set_input_files({"name": "fixtures.csv", "mimeType": "text/csv", "buffer": payload.encode()})
        expect(loc("#crm-import-status")).to_have_text("CSV imported: 1 added, 3 merged")
        page.reload()
        expect(loc("#crm-count")).to_have_text("5 contacts")
        channel = by_channel(page)
        assert channel["Instagram"]["id"] == original["id"] and channel["Instagram"]["optedOut"]
        assert channel["Instagram"]["tags"] == ["instagram-only", "ig_from_csv"]
        assert channel["TikTok"]["id"] == tt and "ig_from_csv" not in channel["TikTok"]["tags"]
        assert channel["YouTube"]["timeline"][0]["text"] == "YouTube-only CSV note"
        assert not channel["YouTube"]["optedOut"]
        assert len({row["id"] for row in channel.values()}) == 3
        c = {row["handle"]: row for row in read_contacts(page)}
        assert "same_email" in c["@only_email"]["tags"] and "same_phone" in c["@only_phone"]["tags"]
        loc("#crm-data-tools summary").click()
        with page.expect_download() as csv_download:
            loc("#crm-export-btn").click()
        exported = list(csv.DictReader(io.StringIO(Path(csv_download.value.path()).read_text())))
        assert {(r["channel"], r["opted_out"]) for r in exported if r["handle"].lower() == "'" + HANDLE} == {
            ("Instagram", "true"), ("TikTok", "false"), ("YouTube", "false")
        }, exported

        if width == 390:
            page.goto(ORIGIN + "/#settings")
            with page.expect_download() as json_download:
                page.get_by_role("button", name="Export backup", exact=True).click()
            backup = Path(json_download.value.path()).read_bytes()
            expect(loc("#toast")).to_contain_text("Personal backup downloaded")
            assert json.loads(backup)["extra"]["sm-contacts"] == read_contacts(page)
            # Restore through Settings in a second, disposable browser context, not the source tab.
            restored = browser.new_context(viewport={"width": width, "height": 920})
            restored_external = routes(restored)
            restore = restored.new_page()
            restore.set_default_timeout(5000)
            restore.goto(ORIGIN + "/#contacts")
            assert read_contacts(restore) == []
            restore.locator("#entry-manual").click()
            restore.goto(ORIGIN + "/#settings")
            restore.locator('input[data-act="importData"]').set_input_files(
                {"name": "fixtures.json", "mimeType": "application/json", "buffer": backup}
            )
            restore.locator("#ask-ok").click()
            expect(restore.locator("#toast")).to_contain_text("Backup restored")
            restore.goto(ORIGIN + "/#contacts")
            expect(restore.locator("#crm-count")).to_have_text("5 contacts")
            assert by_channel(restore) == channel
            assert not restored_external, restored_external
            restored.close()

        assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1")
        assert not external, external
        assert not errors, errors
        print(f"{width}px PASS: separate network handles, same-channel and direct match, reload, CSV" +
              (" and backup restored" if width == 390 else ""), flush=True)
        ctx.close()
    browser.close()
