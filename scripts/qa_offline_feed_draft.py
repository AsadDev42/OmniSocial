"""Browser acceptance for Library local RSS/Atom file → guarded caption."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://127.0.0.1:8768/"
RSS = b"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<item><title>First article &amp; notes</title><link>https://feed.example.invalid/one</link>
<description><![CDATA[<img src="https://blocked.example.invalid/one.png">]]></description></item>
<item><title>Chosen &lt;b&gt;article&lt;/b&gt;</title><link>https://feed.example.invalid/two?a=1&amp;b=2</link></item>
<item><title>Not for import</title><link>javascript:unsupported</link></item>
<item><title>Credentials</title><link>https://name:unsafe@feed.example.invalid/</link></item>
</channel></rss>"""
ATOM = b"""<?xml version="1.0"?>
<atom:feed xmlns:atom="http://www.w3.org/2005/Atom"><atom:entry><atom:title>Atom article</atom:title>
<atom:link rel="enclosure" href="https://blocked.example.invalid/media"/>
<atom:link rel="alternate" href="https://feed.example.invalid/atom"/></atom:entry></atom:feed>"""
CAPTION = "Chosen <b>article</b>\n\nhttps://feed.example.invalid/two?a=1&b=2"
OLD = "A different caption that should stay until confirmation"

def exercise(browser, width):
    touch = width < 500
    c = browser.new_context(viewport={"width":width,"height":900}, is_mobile=touch, has_touch=touch)
    network, errors = [], []
    def serve(route):
        u = urlsplit(route.request.url)
        if u.netloc != urlsplit(BASE).netloc or u.path.startswith("/api/") or route.request.method != "GET":
            network.append(route.request.url)
            return route.abort()
        p = ROOT / (u.path.strip("/") or "index.html")
        return route.fulfill(path=p) if p.is_file() else route.fulfill(status=404)
    c.route("**/*", serve)
    p = c.new_page()
    p.set_default_timeout(5500)
    p.on("pageerror", lambda error: errors.append(str(error)))
    p.add_init_script("""if (window === window.top && !localStorage.getItem('sm-accounts-list')) {
      localStorage.setItem('sm-accounts-list',JSON.stringify([{name:'Instagram',user:'@rss_fixture'}]));
    }""")
    L = p.locator
    click = lambda element: element.tap() if touch else element.press("Enter")
    def open_library():
        # Use the visible app controller for each viewport; a desktop direct link is not the mobile route.
        if touch:
            click(L('#more-open'))
            click(L('#more-list [data-more-section="library"]'))
        else:
            click(L('#nav [data-s="library"]'))
        expect(L('#s-library')).to_be_visible()
    def disclosure():
        summary = L('#ideas-board-band summary').filter(has_text='Import a feed file')
        if not L('#feed-import-file').is_visible():
            click(summary)
    def read_file(content, name="source.xml"):
        L('#feed-import-file').set_input_files({'name':name,'mimeType':'application/xml','buffer':content})
    def draft():
        return p.evaluate("localStorage.getItem('sm-composer-draft-v2')")
    def post_rows():
        return p.evaluate("JSON.parse(localStorage.getItem('sm-posts') || '[]')")
    p.goto(BASE+'#composer')
    if L('#entry-manual').is_visible():
        click(L('#entry-manual'))
    L('#p-account').select_option('@rss_fixture')
    L('#p-text').fill(OLD)
    L('#p-comment').fill("Existing first comment")
    L('#p-date').fill("2027-01-15")
    L('#p-time').fill("14:05")
    previous = draft()
    open_library()
    disclosure()
    read_file(RSS)
    select, preview, use = L('#feed-import-article'), L('#feed-import-preview'), L('#feed-import-copy')
    expect(L('#feed-import-result')).to_have_text("2 articles with HTTPS links.")
    expect(select.locator('option')).to_have_count(3)
    expect(use).to_be_disabled()
    select.select_option('1')
    expect(preview).to_have_text(CAPTION)
    expect(preview.locator("a, img, b")).to_have_count(0)
    assert draft() == previous and post_rows() == []
    click(use)
    expect(L('#ask-cancel')).to_be_focused()
    expect(L('#ask-msg')).to_contain_text("This does not schedule or publish")
    expect(L('#ask-details')).to_contain_text("Chosen <b>article</b>")
    p.keyboard.press("Escape")
    expect(use).to_be_focused()
    assert draft() == previous and post_rows() == []

    click(use)
    expect(L('#ask-cancel')).to_be_focused()
    p.evaluate("""() => {
      const k='sm-composer-draft-v2', value=JSON.parse(localStorage.getItem(k));
      value.text='A newer draft from a second tab'; localStorage.setItem(k,JSON.stringify(value));
    }""")
    click(L('#ask-ok'))
    expect(L('#toast')).to_contain_text("draft changed")
    assert "A newer draft from a second tab" in draft() and post_rows() == []
    p.evaluate("value=>localStorage.setItem('sm-composer-draft-v2',value)", previous)

    # File change while the confirmation is open cannot replace the reviewed selection.
    click(use)
    expect(L('#ask-cancel')).to_be_focused()
    read_file(ATOM)
    expect(L('#feed-import-result')).to_contain_text("1 article")
    click(L('#ask-ok'))
    expect(L('#toast')).to_contain_text("feed article changed")
    assert draft() == previous and post_rows() == []
    select.select_option('0')
    expect(preview).to_contain_text("https://feed.example.invalid/atom")
    expect(preview).not_to_contain_text("blocked.example")
    read_file(RSS)
    expect(select.locator('option')).to_have_count(3)
    select.select_option('1')
    click(use)
    click(L('#ask-ok'))
    expect(L('#s-composer')).to_be_visible()
    expect(L('#p-text')).to_be_focused()
    expect(L('#p-text')).to_have_value(CAPTION)
    expect(L('#p-account')).to_have_value('@rss_fixture')
    expect(L('#p-comment')).to_have_value("Existing first comment")
    expect(L('#p-time')).to_have_value("14:05")
    expect(L('#p-status')).to_have_value("draft")
    assert post_rows() == []
    p.reload()
    expect(L('#p-text')).to_have_value(CAPTION)
    expect(L('#p-status')).to_have_value("draft")
    assert post_rows() == []

    open_library()
    disclosure()
    for file, message in (
        (b'<!DOCTYPE rss SYSTEM "https://blocked.example.invalid/feed.dtd"><rss version="2.0"><channel/></rss>',"unsupported XML declaration"),
        (b'<?xml-stylesheet href="https://blocked.example.invalid/feed.css"?><rss version="2.0"><channel/></rss>',"unsupported XML declaration"),
        (b'<rss version="2.0" xmlns:i="http://www.w3.org/2001/XInclude"><channel><i:include href="https://blocked.example.invalid/"/></channel></rss>',"external XML includes"),
        (b'<rss version="2.0"><channel>',"not valid XML"),
        (b'<opml version="2.0"><body/></opml>',"OPML"),
        (b'\xff\xfe', "UTF-8"),
        (b'x'*(512*1024+1), "512 KB"),
    ):
        read_file(file)
        expect(L('#feed-import-result')).to_contain_text(message)
        expect(use).to_be_hidden()
        expect(use).to_be_disabled()
        assert post_rows() == [] and CAPTION.splitlines()[0] in draft()
    long_url = 'https://feed.example.invalid/' + 'a' * 1000
    read_file(('<rss version="2.0"><channel><item><title>Long URL</title><link>' + long_url
        + '</link></item></channel></rss>').encode())
    expect(select.locator('option')).to_have_count(2)
    select.select_option('0')
    expect(preview).to_contain_text(long_url)
    click(use)
    expect(L('#ask-details')).to_contain_text(long_url)
    assert L('#ask-dialog').evaluate("el=>el.scrollWidth <= el.clientWidth")
    p.keyboard.press('Escape')

    bigger = '<rss version="2.0"><channel>' + ''.join(
       f'<item><title>Article {i}</title><link>https://feed.example.invalid/{i}</link></item>' for i in range(51)
    ) + '</channel></rss>'
    read_file(bigger.encode())
    expect(L('#feed-import-result')).to_have_text("50 articles with HTTPS links. Checked the first 50 entries.")
    expect(select.locator('option')).to_have_count(51)
    expect(select.locator('option').filter(has_text='Article 50')).to_have_count(0)
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not network, network
    assert not errors, errors
    print(f"{width}px: visible Library → local RSS/Atom → guarded exact caption, cancellation, reload, unsafe XML/links, limits, no network", flush=True)
    c.close()

if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
        for size in (320,390,1440):
            exercise(b,size)
        b.close()
