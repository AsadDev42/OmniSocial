"""Exercise the built companion's identity and navigation without connecting providers."""
from pathlib import Path
from urllib.parse import urlsplit
import os
import subprocess

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
COMPANION = ROOT / "whatsapp-tool"
DASHBOARD = r"""
const express = require("express");
const path = require("node:path");
const {serveDashboard, stripDashboardPrefix, stripApiPrefix} = require("./apps/api/dist/lib/dashboard");
const app = express();
app.use(stripDashboardPrefix(), stripApiPrefix(), express.json());
app.post("/auth/login", (req, res) => {
  if (req.body.email !== "companion-fixture@example.invalid" || req.body.password !== "only-fixture") {
    return res.sendStatus(401);
  }
  return res.json({token:"fixture", user:{id:"fixture", email:req.body.email, role:"owner"}});
});
app.get("/metrics", (_req, res) => res.json({
  orders:{total:0,unpaid:0,byStatus:{}}, conversations:{total:0,handedToOwner:0,botMuted:0},
  messages:{total:0}, ai:{pendingDrafts:0,awaitingPayments:0}
}));
app.get("/ready", (_req, res) => res.json({
  mode:"stub", checks:{database:"memory",storeBackend:"fixture",aiMode:"fixture"}, configWarnings:[]
}));
app.get("/audit", (_req, res) => res.json({entries:[]}));
app.get("/inbox/conversations", (_req, res) => res.json({conversations:[]}));
serveDashboard(app, path.resolve("apps/web/dist"));
const server = app.listen(0, "127.0.0.1", () => console.log(server.address().port));
"""


def exercise(browser, origin, width, scheme):
    prefix = "/whatsapp-automation-tool/"
    context = browser.new_context(viewport={"width": width, "height": 850}, color_scheme=scheme,
                                  is_mobile=width < 400, has_touch=width < 400)
    icon_path = prefix + ("omnisocial-icon-dark.svg" if scheme == "dark" else "omnisocial-icon.svg")
    page = context.new_page()
    errors, external, writes = [], [], []

    def route(request_route):
        request = request_route.request
        url = urlsplit(request.url)
        if not request.url.startswith(origin + "/"):
            external.append(request.url)
            return request_route.abort()
        if request.method not in {"GET", "HEAD"}:
            writes.append((request.method, url.path))
            if url.path != prefix + "api/auth/login" or request.method != "POST":
                return request_route.abort()
        return request_route.continue_()

    page.route("**/*", route)
    # Keep the socket in Playwright. Closing it inside this sync callback deadlocks the driver.
    page.route_web_socket("**/*", lambda socket: None)
    page.on("pageerror", lambda error: errors.append(str(error)))

    try:
        response = page.goto(origin + (prefix if width == 320 else "/"), wait_until="networkidle")
        assert response and response.ok and "img-src 'self'" in response.headers["content-security-policy"]
        mark = page.locator(".brand-mark img")
        expect(mark).to_be_visible()
        identity = page.locator(".login-card .brand")
        expect(identity).to_be_visible()
        expect(identity).to_contain_text("WhatsApp Tool")
        expect(mark).to_have_attribute("alt", "")
        expect(mark).to_have_attribute("src", prefix + "omnisocial-icon.svg")
        expect(mark).to_have_js_property("naturalWidth", 90)
        expect(mark).to_have_js_property("currentSrc", origin + icon_path)
        box = mark.bounding_box()
        assert box and box["x"] >= 0 and box["x"] + box["width"] <= width
        assert box["width"] == box["height"] == 28

        icons = [
            (page.locator('link[rel="icon"]').get_attribute("href"), ROOT / "favicon.svg"),
            (icon_path, ROOT / f"brand/icon-{scheme}.svg"),
        ]
        for href, approved in icons:
            assert href and href.startswith(prefix)
            result = context.request.get(origin + href)
            assert result.ok and result.headers["content-type"].startswith("image/svg+xml")
            assert result.body() == approved.read_bytes()

        page.get_by_label("Email").fill("companion-fixture@example.invalid")
        password = page.locator('input[autocomplete="current-password"]')
        password.fill("only-fixture")
        page.get_by_role("button", name="Show", exact=True).click()
        expect(password).to_have_attribute("type", "text")
        page.get_by_role("button", name="Hide", exact=True).click()
        expect(password).to_have_attribute("type", "password")
        with page.expect_response(origin + prefix + "api/auth/login", timeout=30_000) as login:
            page.get_by_role("button", name="Sign in", exact=True).click()
        assert login.value.ok
        expect(page.get_by_role("heading", name="Dashboard", exact=True)).to_be_visible()
        expect(page.get_by_text("Test mode.", exact=True)).to_be_visible()
        sidebar_mark = page.locator(".sidebar .brand-mark img")
        expect(sidebar_mark).to_have_attribute("src", prefix + "omnisocial-icon.svg")
        if width >= 820:
            expect(sidebar_mark).to_have_js_property("currentSrc", origin + icon_path)
            expect(sidebar_mark).to_be_visible()
            expect(sidebar_mark).to_have_js_property("naturalWidth", 90)
        else:
            expect(sidebar_mark).to_be_hidden()  # Preserve the existing compact sidebar.
        page.get_by_role("button", name="Inbox", exact=True).click()
        expect(page.get_by_text("No conversations yet.", exact=False)).to_be_visible()
        page.get_by_role("button", name="Log out", exact=True).click()
        expect(page.get_by_role("button", name="Sign in", exact=True)).to_be_visible()
        expect(mark).to_have_js_property("naturalWidth", 90)
        assert page.evaluate("localStorage.getItem('wat.token')") is None
        assert writes == [("POST", prefix + "api/auth/login")]
        assert not errors and not external, (errors, external)
    finally:
        context.close()


if __name__ == "__main__":
    expect.set_options(timeout=15_000)
    with subprocess.Popen(
        ["node", "-e", DASHBOARD], cwd=COMPANION, stdout=subprocess.PIPE, text=True,
        env={"PATH": os.environ["PATH"]},
    ) as process:
        try:
            assert process.stdout
            origin = f"http://127.0.0.1:{int(process.stdout.readline().strip())}"
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(
                    executable_path=os.environ.get("CHROMIUM_PATH"),
                    args=["--no-sandbox", "--disable-dev-shm-usage", "--renderer-process-limit=2"]
                )
                try:
                    for width in (320, 1440):
                        for scheme in ("light", "dark"):
                            exercise(browser, origin, width, scheme)
                            print(f"Companion identity and navigation passed at {width}px ({scheme})", flush=True)
                finally:
                    browser.close()
        finally:
            if process.poll() is None:
                process.terminate()
