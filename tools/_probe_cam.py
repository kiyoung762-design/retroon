import sys, os
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8124/'
OUTDIR = sys.argv[2] if len(sys.argv) > 2 else '/workspace/.tmp/retroon_probe'
os.makedirs(OUTDIR, exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR', timezone_id='Asia/Seoul', permissions=['camera'])
    page = ctx.new_page()
    logs = []
    page.on('console', lambda m: logs.append(f'[{m.type}] {m.text}'))
    page.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
    page.goto(URL, wait_until='networkidle')
    page.wait_for_timeout(1200)

    # sheet open view (shrunk preview)
    page.click('.tool[data-sheet="fx"]')
    page.wait_for_timeout(600)
    page.screenshot(path=os.path.join(OUTDIR, 'c01_sheet_fx_shrunk.png'))
    page.click('#leakSeg button[data-leak="left"]')
    page.wait_for_timeout(400)
    page.screenshot(path=os.path.join(OUTDIR, 'c02_sheet_fx_leak.png'))
    page.click('#sheetClose')
    page.wait_for_timeout(500)
    page.screenshot(path=os.path.join(OUTDIR, 'c03_leak_full.png'))

    # camera with fake device
    page.click('#cameraBtn')
    page.wait_for_timeout(1800)
    print('live badge hidden:', page.eval_on_selector('#liveBadge', 'el=>el.hidden'))
    print('video:', page.evaluate("(()=>{const v=document.getElementById('video');return {w:v.videoWidth,h:v.videoHeight,rs:v.readyState,paused:v.paused}})()"))
    print('cam label:', page.inner_text('#cameraBtnLabel'), '| shutter aria:', page.get_attribute('#shutterBtn', 'aria-label'))
    page.screenshot(path=os.path.join(OUTDIR, 'c04_live.png'))
    page.click('#shutterBtn')
    page.wait_for_timeout(700)
    print('after capture label:', page.inner_text('#sourceLabel'), '| toast:', page.inner_text('#toast'), '| live hidden:', page.eval_on_selector('#liveBadge', 'el=>el.hidden'))
    page.screenshot(path=os.path.join(OUTDIR, 'c05_captured.png'))

    # camera again then flip, then close
    page.click('#cameraBtn'); page.wait_for_timeout(1200)
    print('live again:', not page.eval_on_selector('#liveBadge', 'el=>el.hidden'))
    page.click('#cameraBtn'); page.wait_for_timeout(1500)
    print('after flip live:', not page.eval_on_selector('#liveBadge', 'el=>el.hidden'), 'label', page.inner_text('#cameraBtnLabel'))
    page.click('#liveClose'); page.wait_for_timeout(500)
    print('after liveClose:', page.inner_text('#sourceLabel'), '| toast:', page.inner_text('#toast'))
    print('LOGS:', '\n'.join(logs) if logs else 'none')
    b.close()
