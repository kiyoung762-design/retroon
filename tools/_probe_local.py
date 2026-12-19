import sys, json, base64, os
from playwright.sync_api import sync_playwright
from PIL import Image

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8124/'
OUTDIR = sys.argv[2] if len(sys.argv) > 2 else '/workspace/.tmp/retroon_probe'
os.makedirs(OUTDIR, exist_ok=True)


def sig(page):
    """Hash a downsampled preview to compare pixels."""
    return page.evaluate("""() => {
      const c = document.getElementById('preview');
      const t = document.createElement('canvas'); t.width = 32; t.height = 32;
      const x = t.getContext('2d'); x.drawImage(c, 0, 0, 32, 32);
      const d = x.getImageData(0, 0, 32, 32).data;
      let h = 0, sum = [0,0,0];
      for (let i = 0; i < d.length; i += 4) { h = (h * 31 + d[i] + d[i+1]*3 + d[i+2]*7) >>> 0; sum[0]+=d[i]; sum[1]+=d[i+1]; sum[2]+=d[i+2]; }
      const n = d.length / 4;
      return {h, mean: sum.map(v => Math.round(v / n / 10) * 10)};
    }""")


with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR', timezone_id='Asia/Seoul')
    page = ctx.new_page()
    logs = []
    page.on('console', lambda m: logs.append(f'[{m.type}] {m.text}'))
    page.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
    page.on('response', lambda r: logs.append(f'[http {r.status}] {r.url}') if r.status >= 400 else None)
    downloads = []
    page.on('download', lambda d: downloads.append(d.suggested_filename))
    page.goto(URL, wait_until='networkidle')
    page.wait_for_timeout(1200)

    print('initial sig', sig(page))
    page.screenshot(path=os.path.join(OUTDIR, 'p01_default.png'))

    # sheet: fx
    page.click('.tool[data-sheet="fx"]')
    page.wait_for_timeout(450)
    page.screenshot(path=os.path.join(OUTDIR, 'p02_sheet_fx.png'))
    # leak left
    page.click('#leakSeg button[data-leak="left"]')
    page.wait_for_timeout(350)
    print('after leak left', sig(page))
    page.locator('#preview').screenshot(path=os.path.join(OUTDIR, 'e_leak_left.png'))
    page.click('#leakSeg button[data-leak="right"]')
    page.wait_for_timeout(350)
    page.locator('#preview').screenshot(path=os.path.join(OUTDIR, 'e_leak_right.png'))
    page.click('#leakSeg button[data-leak="none"]')
    # sliders: grain 100, vignette 80, bloom 90
    page.eval_on_selector('#grainRange', "el => { el.value = 90; el.dispatchEvent(new Event('input', {bubbles:true})); }")
    page.eval_on_selector('#vignetteRange', "el => { el.value = 85; el.dispatchEvent(new Event('input', {bubbles:true})); }")
    page.eval_on_selector('#bloomRange', "el => { el.value = 90; el.dispatchEvent(new Event('input', {bubbles:true})); }")
    page.wait_for_timeout(350)
    print('after fx max', sig(page), page.inner_text('#grainVal'), page.inner_text('#vignetteVal'), page.inner_text('#bloomVal'))
    page.locator('#preview').screenshot(path=os.path.join(OUTDIR, 'e_fx_max.png'))

    # grade tab
    page.click('.stab[data-tab="grade"]')
    page.wait_for_timeout(250)
    page.eval_on_selector('#exposureRange', "el => { el.value = 40; el.dispatchEvent(new Event('input', {bubbles:true})); }")
    page.eval_on_selector('#temperatureRange', "el => { el.value = -60; el.dispatchEvent(new Event('input', {bubbles:true})); }")
    page.wait_for_timeout(300)
    print('after grade', sig(page), page.inner_text('#exposureVal'), page.inner_text('#temperatureVal'))
    page.screenshot(path=os.path.join(OUTDIR, 'p03_sheet_grade.png'))
    page.click('#resetGrade')

    # stamp tab
    page.click('.stab[data-tab="stamp"]')
    page.wait_for_timeout(250)
    page.screenshot(path=os.path.join(OUTDIR, 'p04_sheet_stamp.png'))
    page.click('#stampOpts button[data-stamp="today"]')
    page.wait_for_timeout(200)
    print('todayDemo', page.inner_text('#todayDemo'))
    page.click('#stampOpts button[data-stamp="off"]')
    page.wait_for_timeout(200)
    print('stamp off sig equals?', sig(page))
    page.click('#stampOpts button[data-stamp="26"]')
    page.wait_for_timeout(250)

    # frame tab / polaroid
    page.click('.stab[data-tab="frame"]')
    page.wait_for_timeout(200)
    page.click('#ratioGrid button[data-ratio="polaroid"]')
    page.wait_for_timeout(400)
    print('memoWrap hidden?', page.eval_on_selector('#memoWrap', 'el=>el.hidden'))
    page.fill('#memoInput', '2026 겨울, 우리 동네')
    page.wait_for_timeout(500)
    page.screenshot(path=os.path.join(OUTDIR, 'p05_sheet_frame_polaroid.png'))
    page.locator('#preview').screenshot(path=os.path.join(OUTDIR, 'e_polaroid.png'))
    page.click('#sheetClose')
    page.wait_for_timeout(300)
    page.screenshot(path=os.path.join(OUTDIR, 'p06_polaroid_page.png'))
    print('polaroid sig', sig(page))

    # ratio 1:1, 9:16
    page.click('.tool[data-sheet="frame"]')
    page.wait_for_timeout(250)
    page.click('#ratioGrid button[data-ratio="9:16"]')
    page.wait_for_timeout(450)
    page.screenshot(path=os.path.join(OUTDIR, 'p07_ratio_916.png'))
    page.click('#ratioGrid button[data-ratio="1:1"]')
    page.wait_for_timeout(450)
    page.locator('#preview').screenshot(path=os.path.join(OUTDIR, 'e_ratio_11.png'))
    page.click('#sheetClose')

    # back to 3:4 + stamp 98
    page.click('.tool[data-sheet="frame"]'); page.wait_for_timeout(200)
    page.click('#ratioGrid button[data-ratio="3:4"]'); page.wait_for_timeout(250)
    page.click('.stab[data-tab="stamp"]'); page.wait_for_timeout(150)
    page.click('#stampOpts button[data-stamp="98"]'); page.wait_for_timeout(200)
    page.click('#sheetClose'); page.wait_for_timeout(200)

    # compare toggle
    s0 = sig(page)
    page.click('#compareBtn')
    page.wait_for_timeout(350)
    print('compare on aria', page.get_attribute('#compareBtn', 'aria-pressed'), 'sig', sig(page))
    page.screenshot(path=os.path.join(OUTDIR, 'p08_compare_on.png'))
    page.click('#compareBtn')
    page.wait_for_timeout(350)
    print('compare off aria', page.get_attribute('#compareBtn', 'aria-pressed'), 'sig', sig(page))

    # selections of filters pixel check
    sigs = {}
    for fid in ['d98', 'seoul', 'dispo800', 'cafe400', 'bw400', 'cream', 'hongdae', 'summer', 'europe', 'sunset160']:
        page.click(f'.fchip[data-id="{fid}"]')
        page.wait_for_timeout(220)
        sigs[fid] = sig(page)['h']
    print('filter hashes', sigs)
    print('distinct filter hashes:', len(set(sigs.values())))

    # back to d98
    page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(250)

    # PRO flow: select cream (PRO), save -> taste allowed; save again -> modal
    page.click('.fchip[data-id="cream"]'); page.wait_for_timeout(300)
    page.click('#shutterBtn'); page.wait_for_timeout(700)
    print('after taste save: downloads', downloads, 'toast:', page.inner_text('#toast'))
    page.click('#shutterBtn'); page.wait_for_timeout(500)
    print('pro modal hidden?', page.eval_on_selector('#proBackdrop', 'el=>el.hidden'))
    page.screenshot(path=os.path.join(OUTDIR, 'p09_pro_modal.png'))
    page.click('#proLater'); page.wait_for_timeout(250)

    # free filter save -> download + roll
    page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(300)
    page.click('#shutterBtn'); page.wait_for_timeout(800)
    print('after free save: downloads', downloads, 'toast:', page.inner_text('#toast'), 'rollCount:', page.inner_text('#rollCount'))
    page.screenshot(path=os.path.join(OUTDIR, 'p10_after_save.png'))

    # roll
    page.click('#rollBtn'); page.wait_for_timeout(500)
    page.screenshot(path=os.path.join(OUTDIR, 'p11_roll.png'))
    print('roll items:', page.eval_on_selector_all('.roll-item', 'els=>els.length'))
    page.click('.roll-item'); page.wait_for_timeout(450)
    page.screenshot(path=os.path.join(OUTDIR, 'p12_viewer.png'))
    print('viewer meta:', page.inner_text('#viewerMeta'))
    page.click('#viewerClose'); page.wait_for_timeout(200)
    page.click('#rollClose'); page.wait_for_timeout(200)

    # camera attempt (no camera in headless) -> graceful toast
    page.click('#cameraBtn'); page.wait_for_timeout(1200)
    print('camera toast:', page.inner_text('#toast'), 'live hidden?', page.eval_on_selector('#liveBadge', 'el=>el.hidden'))

    # album upload
    page.set_input_files('#fileInput', '/workspace/retroon/assets/samples/daily-walk.jpg')
    page.wait_for_timeout(700)
    print('after album sourceLabel:', page.inner_text('#sourceLabel'), 'sig', sig(page))
    page.screenshot(path=os.path.join(OUTDIR, 'p13_album.png'))

    # format toggle
    page.click('#formatBtn'); page.wait_for_timeout(150)
    print('format:', page.inner_text('#formatBtn'))

    # ssr check: scroll height
    print('scrollHeight', page.evaluate('document.documentElement.scrollHeight'))
    print('LOGS:', '\n'.join(logs) if logs else 'none')
    b.close()
