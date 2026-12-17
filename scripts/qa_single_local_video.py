"""A device WebM must survive draft -> Queue -> reload -> original -> Edit -> Ready."""
import base64
from datetime import datetime, timezone
import os
import re
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
# Existing tiny synthetic WebM from the preview smoke fixture; reuse its exact bytes.
CLIP_NAME = "studio-fixture.webm"
CLIP = base64.b64decode(
    "GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAIdEU2bdLpN"
    "u4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1Os"
    "ggIH7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrX"
    "sYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAb0AAAAAAABZUrmvIrgEA"
    "AAAAAAA/14EBc8WIPf83kMA9pXycgQAitZyDdW5kiIEAhoVWX1ZQOYOBASPjg4QE95DV4JCw"
    "gSC6gRiagQJVsIRVuYEBElTDZ0B/c3OfY8CAZ8iZRaOHRU5DT0RFUkSHjExhdmY2MS43LjEw"
    "M3Nz2mPAi2PFiD3/N5DAPaV8Z8ilRaOHRU5DT0RFUkSHmExhdmM2MS4xOS4xMDEgbGlidnB4"
    "LXZwOWfIoUWjiERVUkFUSU9ORIeTMDA6MDA6MDAuMjUwMDAwMDAwAB9DtnXa54EAo6uBAACA"
    "gkmDQgAB8AF2ADgkHBhKAAAwYAAAEN//+/07/////1HYf///9XwAo5OBAFMAhgBAkpwAUAAA"
    "AyAAAENAo5OBAKcAhgBAkpwATuAAAyAAAENAHFO7a5G7j7OBALeK94EB8YIBqPCBAw=="
)
SERVER = r"""
const express=require('./backend/node_modules/express');
const {createApp}=require('./backend/src/app');
const {openDb}=require('./backend/src/db');
const db=openDb(':memory:'), app=express();
app.use(express.static(process.cwd()));
app.use(createApp(db,{jwtSecret:'isolated-video-fixture-no-send',env:{},
  fetchImpl(){throw new Error('A local planning fixture cannot contact a provider');}}));
const server=app.listen(0,'127.0.0.1',()=>{
  process.stdout.write('FIXTURE http://127.0.0.1:'+server.address().port+'\n');
});
"""


def run(browser, base, width):
    ctx = browser.new_context(viewport={"width": width, "height": 900},
                              is_mobile=width < 700, has_touch=width < 700,
                              accept_downloads=True)
    requests = []
    errors = []
    same_host = urlsplit(base).netloc
    def fixture_route(route):
        url = urlsplit(route.request.url)
        if url.netloc != same_host: return route.abort()
        if url.path == "/sw.js": return route.fulfill(status=404)
        return route.continue_()
    ctx.route("**/*", fixture_route)
    page = ctx.new_page()
    page.on("request", lambda request: requests.append(request))
    page.on("pageerror", lambda error: errors.append({"message":str(error),"stack":error.stack}))
    page.set_default_timeout(6500)
    page.clock.set_fixed_time(datetime(2027, 1, 4, 8, tzinfo=timezone.utc))
    page.goto(base + "/#composer")
    loc = page.locator
    if loc("#entry-manual").is_visible():
        loc("#entry-manual").click()
        page.evaluate("location.hash='composer'")
    expect(loc("#s-composer")).to_be_visible()
    loc("#composer-add-account").click()
    loc("#ask-select").select_option("Instagram")
    loc("#ask-ok").click()
    loc("#ask-input").fill("@qa_device_video")
    loc("#ask-ok").click()
    expect(loc("#p-account")).to_have_value("@qa_device_video")
    caption = "Single local video must remain the original"
    loc("#p-text").fill(caption)
    loc("#p-type").select_option("reel")
    loc("#p-date").fill("2027-01-06")
    loc("#p-time").fill("18:00")
    loc("#p-status").select_option("draft")
    loc("#p-media-file").set_input_files(dict(name=CLIP_NAME, mimeType="video/webm", buffer=CLIP))
    expect(loc("#attached-media")).to_contain_text(CLIP_NAME)
    page.wait_for_function("() => document.querySelector('#pv-body video')?.videoWidth > 0")
    expect(loc("#media-download-original")).to_be_visible()
    loc("#add-post-btn").click()
    page.goto(base + "/#queue")
    page.reload()
    card = loc("#posts .item").filter(has_text=caption)
    expect(card).to_be_visible()
    expect(card).to_contain_text("Draft")
    with page.expect_download() as download:
        card.get_by_role("button", name=re.compile(r"^Download (?:media|original video)$")).click()
    original = download.value
    suffix = Path(original.suggested_filename).suffix
    assert suffix == ".webm" and Path(original.path()).read_bytes() == CLIP, (
        f"Queue returned {suffix} instead of the attached original WebM"
    )
    card.get_by_role("button", name="Edit", exact=True).click()
    expect(loc("#p-text")).to_have_value(caption)
    expect(loc("#p-account")).to_have_value("@qa_device_video")
    page.wait_for_function("() => document.querySelector('#pv-body video')?.videoWidth > 0")
    loc("#p-status").select_option("ready")
    loc("#add-post-btn").click()
    expect(loc("#toast")).to_contain_text("Post updated")
    page.goto(base + "/#queue")
    page.reload()
    expect(card).to_contain_text("Ready")
    expect(card).not_to_contain_text("Posted")
    with page.expect_download() as ready_download:
        card.get_by_role("button", name=re.compile(r"^Download (?:media|original video)$")).click()
    assert Path(ready_download.value.path()).read_bytes() == CLIP
    missing = page.evaluate("""async caption => {
      const item=JSON.parse(localStorage.getItem("sm-posts")).find(p=>p.text===caption).media_items[0];
      await new Promise((resolve,reject)=>{
        const req=indexedDB.open("omnisocial-media-v1",1);
        req.onerror=reject;
        req.onsuccess=()=>{
          const tx=req.result.transaction("blobs","readwrite");
          tx.objectStore("blobs").delete(item.assetId);
          tx.oncomplete=()=>{req.result.close();resolve();}; tx.onerror=reject;
        };
      });
      return item.assetId;
    }""",caption)
    assert missing
    page.reload()
    card.get_by_role("button",name="Edit",exact=True).click()
    expect(loc("#p-text")).to_have_value(caption)
    loc("#add-post-btn").click()
    expect(loc("#p-error")).to_contain_text("original video is no longer in this browser")
    expect(loc("#p-text")).to_have_value(caption)
    assert not errors and not [r for r in requests if "/api/" in r.url and r.method not in ("GET", "HEAD")], errors
    print(f"{width}px: original WebM survives Queue refresh/download, reopened preview and local Ready; no server mutation")
    ctx.close()


runner = subprocess.Popen(
    ["node", "-e", SERVER], cwd=ROOT, env={**os.environ, "OMNI_QUIET_LOG": "1", "NODE_USE_ENV_PROXY": "0"},
    stdout=subprocess.PIPE, text=True,
)
try:
    address = next((line[8:].strip() for line in runner.stdout if line.startswith("FIXTURE ")), None)
    assert address, "Local no-publish backend fixture did not start"
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                     args=["--no-sandbox", "--disable-dev-shm-usage"])
        for width in (320, 390, 1440):
            run(browser, address, width)
        browser.close()
finally:
    runner.terminate()
    runner.wait(timeout=8)
