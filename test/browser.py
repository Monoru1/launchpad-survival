"""Run after serving public/; optionally pass --write-screenshots."""
import json
import os
import pathlib
import sys
from playwright.sync_api import sync_playwright, expect
root = pathlib.Path(__file__).resolve().parents[1]
url = os.getenv('TEST_URL','http://127.0.0.1:8767')
data = json.loads((root/'public/data.json').read_text())
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1440,'height':900})
    js_errors = []
    page.on('pageerror', lambda e: js_errors.append(str(e)))
    assert page.goto(url).status == 200
    expect(page.locator('#report')).to_be_visible()
    expect(page.locator('#rows tr')).to_have_count(len(data['pools']))
    expect(page.locator('#finding')).to_contain_text('$100.00')
    expect(page.locator('#paired')).to_contain_text('Matched check')
    page.locator('#threshold').select_option('1000')
    expect(page.locator('#finding')).to_contain_text('$1,000.00')
    page.locator('#threshold').select_option('100')
    page.locator('#venue').select_option('pump-fun')
    expect(page.locator('#rows tr')).to_have_count(sum(pool['venue']=='pump-fun' for pool in data['pools']))
    pool = next(pool for pool in data['pools'] if pool['venue']=='pump-fun')
    page.locator('#query').fill(pool['id'])
    expect(page.locator('#rows tr')).to_have_count(1)
    expect(page.locator('#rows a')).to_have_attribute('href','https://www.geckoterminal.com/solana/pools/'+pool['id'])
    with page.expect_download() as dl:
        page.locator('#csv').click()
    assert dl.value.suggested_filename=='aftermint-'+data['cohort']+'.csv'
    assert pool['id'] in dl.value.path().read_text()
    page.locator('#query').fill('')
    page.locator('#venue').select_option('')
    page.locator('#sort').select_option('d30')
    assert not js_errors, js_errors
    mobile = browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    mobile.goto(url)
    expect(mobile.locator('#report')).to_be_visible()
    assert mobile.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    if '--write-screenshots' in sys.argv:
        screens = root/'screenshots'
        screens.mkdir(exist_ok=True)
        page.evaluate('window.scrollTo({top:0,behavior:"instant"})')
        page.screenshot(path=screens/'analysis.png',animations='disabled')
        page.locator('#evidence').evaluate('el => window.scrollTo({top:el.offsetTop-20,behavior:"instant"})')
        page.screenshot(path=screens/'ledger.png',animations='disabled')
        mobile.screenshot(path=screens/'mobile.png',animations='disabled')
        page.locator('#method').evaluate('el => window.scrollTo({top:el.offsetTop-20,behavior:"instant"})')
        page.screenshot(path=screens/'method-candidate.jpg',animations='disabled',quality=87)
    print('PASS: desktop/mobile entry point, filters, threshold, provenance, CSV, no JS errors.')
