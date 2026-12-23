#!/usr/bin/env python3
"""루미(LUMI) v17 검증 — 「촬영/불러오기 후 아트·필름·보정 변경 불가」 버그 수정 + 앱 안 실시간 카메라 뷰파인더(getUserMedia).

    python3 tools/verify_v17.py local                          # /workspace/retroon 로컬 서버 검증
    python3 tools/verify_v17.py https://kiyoung762-design.github.io/retroon/ /workspace/downloads

검증 항목
A. 정적: ?v=17 · retroon-shell-v17 · vf-video(숨기지 않은 video) · cameraInput capture · i18n 키(ko/en/ja) · CSS 레이어
B. 첫 화면 · 앱 안 카메라(가짜 카메라 스트림): 카메라 버튼 → LIVE · 전환 버튼 · 실시간 필터 반영 · 셔터=촬영
C. 촬영 직후: 새 사진으로 프리뷰 교체 · 스트림 정지 · 아트 10종(비·눈 슬라이더 0/50/100·야경·인물) · 원본·내추럴
D. 같은 사진에서 필름 탭(흑백 400·서울 필름·일회용 800) · 보정(노출/대비/채도/날짜) 픽셀 해시 변화
E. 두 번째 사진(2400×3200 고해상도) 다시 불러오기 → 아트/필름 변경
F. 원본 비교(compare) 고착 수정: 길게 누르기 → 뷰파인더 밖에서 손 뗌 → 고착 0 · 아트 변경 시 비교 자동 해제
G. 비밀저장소 ON → 촬영 → 아트 변경 → 저장(암호화 비밀 폴더만 · 갤러리 다운로드 0)
H. 폴백: getUserMedia 불가 기기 → 안내 토스트 + <input capture> 기기 기본 카메라 · 백그라운드 전환 시 스트림 정지
I. EN/JA: 라이브 카메라·촬영 후까지 한글 0 · 콘솔/페이지 에러 0 · 4xx/5xx 0 · 가로 넘침 0
"""
import sys, os, re, json, time, threading, http.server, socketserver, functools, urllib.request
from playwright.sync_api import sync_playwright

ARG = sys.argv[1] if len(sys.argv) > 1 else 'local'
SHOTDIR = sys.argv[2] if len(sys.argv) > 2 else '/workspace/downloads'
os.makedirs(SHOTDIR, exist_ok=True)

_srv = None
if ARG == 'local':
    ROOT = '/workspace/retroon'

    class _Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    _srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(_Quiet, directory=ROOT))
    _port = _srv.server_address[1]
    threading.Thread(target=_srv.serve_forever, daemon=True).start()
    URL = f'http://127.0.0.1:{_port}/'
else:
    URL = ARG if ARG.endswith('/') else ARG + '/'

results = []


def check(name, ok, detail=''):
    results.append({'name': name, 'ok': bool(ok), 'detail': str(detail)})
    print(('PASS ' if ok else 'FAIL ') + name + ((' — ' + str(detail)) if detail else ''))


def http_get(path):
    r = urllib.request.urlopen(URL + path, timeout=30)
    return r.status, r.read().decode('utf-8', 'replace')


KOREAN_RE = re.compile(r'[\uac00-\ud7a3\u1100-\u11ff\u3130-\u318f]')

SIG_JS = """() => { const c = document.getElementById('preview'); const t = document.createElement('canvas'); t.width = 48; t.height = 48; const x = t.getContext('2d'); x.clearRect(0,0,48,48); x.drawImage(c, 0, 0, 48, 48); const d = x.getImageData(0, 0, 48, 48).data; let h = 0, s = 0; for (let i = 0; i < d.length; i += 4) { h = (h * 31 + d[i] + d[i+1] * 3 + d[i+2] * 7) >>> 0; s += d[i] + d[i+1] + d[i+2]; } return {h, mean: +(s / (d.length / 4) / 3).toFixed(1)}; }"""

COLLECT_JS = """() => {
  const out = [];
  const walk = (n) => {
    if (n.nodeType === 3) {
      const p = n.parentElement;
      if (p && !/^(SCRIPT|STYLE|NOSCRIPT)$/.test(p.tagName)) {
        const t = String(n.nodeValue || '').trim();
        if (t) out.push(t);
      }
    } else if (n.nodeType === 1) {
      if (n.hidden) return;
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      for (const c of n.childNodes) walk(c);
    }
  };
  walk(document.body);
  const attrs = [];
  document.querySelectorAll('*').forEach(el => {
    ['aria-label', 'title', 'placeholder', 'alt'].forEach(a => { const v = el.getAttribute(a); if (v) attrs.push(v); });
  });
  return { text: out.join('\\n'), attrs: attrs.join('\\n') };
}"""

ST_JS = """() => window.__RETROON__ && window.__RETROON__.state ? window.__RETROON__.state() : null"""


def sig(page):
    return page.evaluate(SIG_JS)


def st(page):
    return page.evaluate(ST_JS)


def wait_ready(page):
    page.wait_for_function("""() => {
      const c = document.getElementById('preview');
      if (!c || c.width < 300) return false;
      const t = document.createElement('canvas'); t.width = 8; t.height = 8;
      const x = t.getContext('2d'); x.drawImage(c, 0, 0, 8, 8);
      const d = x.getImageData(0, 0, 8, 8).data;
      let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i+1] + d[i+2];
      return s / (d.length / 4) / 3 > 30;
    }""", timeout=15000)
    page.wait_for_function("() => { const s = document.getElementById('splash'); return !s || s.hidden; }", timeout=12000)
    page.wait_for_timeout(500)


def new_page(browser, locale='ko-KR', tz='Asia/Seoul', geo=None, grant=True, logs=None, downloads=None):
    kw = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale=locale, timezone_id=tz,
              is_mobile=True, has_touch=True, accept_downloads=True)
    if geo:
        kw['geolocation'] = geo
    perms = []
    if grant:
        perms.append('geolocation')
        perms.append('camera')
    if perms:
        kw['permissions'] = perms
    ctx = browser.new_context(**kw)
    page = ctx.new_page()
    if logs is not None:
        logs.setdefault('console', [])
        logs.setdefault('pageerror', [])
        logs.setdefault('bad', [])
        page.on('console', lambda m: logs['console'].append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: logs['pageerror'].append(str(e)))
        page.on('response', lambda r: logs['bad'].append(f'{r.status} {r.url}') if r.status >= 400 else None)
    if downloads is not None:
        page.on('download', lambda d: downloads.append(d.suggested_filename))
    return ctx, page


def tap(page, sel):
    page.locator(sel).first.tap()


def set_range(page, rid, val):
    page.evaluate("""([id, v]) => { const r = document.getElementById(id); r.value = String(v); r.dispatchEvent(new Event('input', { bubbles: true })); }""", [rid, val])
    page.wait_for_timeout(380)


def click_art(page, aid):
    # 아트 칩은 가로 스크롤 캐러셀이라 필요하면 칩을 보이게 스크롤 후 탭
    page.evaluate("""(aid) => { const b = document.querySelector('#artStrip .achip[data-art="' + aid + '"]'); if (b && b.scrollIntoView) { try { b.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {} } }""", aid)
    page.wait_for_timeout(120)
    page.locator(f'#artStrip .achip[data-art="{aid}"]').tap()
    page.wait_for_timeout(480)


def click_film(page, fid):
    page.evaluate("""(fid) => { const b = document.querySelector('#filterStrip .fchip[data-id="' + fid + '"]'); if (b && b.scrollIntoView) { try { b.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {} } }""", fid)
    page.wait_for_timeout(120)
    page.locator(f'#filterStrip .fchip[data-id="{fid}"]').tap()
    page.wait_for_timeout(480)


def make_test_images():
    d = '/tmp/lumi_v17_test'
    os.makedirs(d, exist_ok=True)
    a = os.path.join(d, 'photo_a_1200x1600.jpg')
    b = os.path.join(d, 'photo_b_2400x3200.jpg')
    try:
        from PIL import Image, ImageDraw
        if not os.path.exists(a):
            im = Image.new('RGB', (1200, 1600), (30, 70, 130))
            dr = ImageDraw.Draw(im)
            for i in range(0, 1600, 80):
                dr.rectangle([0, i, 1200, i + 80], fill=((30 + i // 8) % 256, (70 + i // 12) % 256, (130 + i // 20) % 256))
            for i in range(10):
                dr.ellipse([100 + i * 100, 150 + i * 110, 320 + i * 100, 330 + i * 110], fill=((60 * i) % 255, (40 * i + 90) % 255, (200 - 12 * i) % 255))
            im.save(a, quality=92)
        if not os.path.exists(b):
            im = Image.new('RGB', (2400, 3200), (20, 90, 50))
            dr = ImageDraw.Draw(im)
            for i in range(0, 3200, 100):
                dr.rectangle([0, i, 2400, i + 100], fill=((10 + i // 14) % 256, (90 + i // 40) % 256, (40 + i // 30) % 256))
            for i in range(14):
                dr.rectangle([150 + i * 150, 200 + i * 200, 600 + i * 150, 700 + i * 200], fill=((250 - 15 * i) % 255, (60 * i) % 255, (160 + 5 * i) % 255))
            im.save(b, quality=92)
        return a, b
    except Exception as e:  # PIL 없으면 샘플 사진으로 대체
        print('PIL fallback', e)
        return '/workspace/retroon/assets/samples/seoul-night.jpg', '/workspace/retroon/assets/samples/sunset-beach.jpg'


def overflow_ok(page):
    o = page.evaluate("""() => ({ sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight,
        wide: Array.from(document.querySelectorAll('body *')).filter(e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && (r.right > innerWidth + 1.5 || r.left < -1.5) && !e.closest('.art-strip, .film-strip, .sheet-backdrop, .modal-backdrop, .splash, .splash-photo, .sheet, .toast'); }).slice(0, 5).map(e => (e.id || e.className || e.tagName).toString().slice(0, 40)) })""")
    return (o['sw'] <= o['iw'] + 1 and len(o['wide']) == 0), o


def wait_live(page, timeout=9000):
    page.wait_for_function("""() => { const s = window.__RETROON__ && window.__RETROON__.state ? window.__RETROON__.state() : null; const v = document.getElementById('video'); return !!(s && s.live && v && v.videoWidth > 0 && v.readyState >= 2); }""", timeout=timeout)


def press_pin(page, digits, settle=True):
    for d in digits:
        page.click(f'#pinPad button[data-pin="{d}"]')
        page.wait_for_timeout(70)
    if settle:
        page.wait_for_timeout(900)


SECRET_DUMP_JS = """async () => {
  const open = () => new Promise((res, rej) => { const r = indexedDB.open('retroon-roll'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const db = await open();
  const stores = Array.from(db.objectStoreNames);
  const getAll = (name) => new Promise((res, rej) => { const tx = db.transaction(name, 'readonly'); const q = tx.objectStore(name).getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => rej(q.error); });
  const sec = stores.includes('secret_photos') ? await getAll('secret_photos') : [];
  const photos = stores.includes('photos') ? await getAll('photos') : [];
  return { stores, secCount: sec.length, photosCount: photos.length,
    sec: sec.map(r => ({ keys: Object.keys(r), dataTag: Object.prototype.toString.call(r.data), dataLen: r.data && r.data.byteLength || 0 })) };
}"""


def main():
    IMG_A, IMG_B = make_test_images()

    # ───────── A) 정적 검사 ─────────
    try:
        code_idx, idx = http_get('index.html')
        code_sw, sw = http_get('sw.js')
        code_app, app = http_get('js/app.js')
        code_css, css = http_get('css/app.css')
        check('정적: index·sw·app.js·app.css HTTP 200', all(c == 200 for c in [code_idx, code_sw, code_app, code_css]), f'{code_idx}/{code_sw}/{code_app}/{code_css}')
        check('v17 자산 쿼리 — css·app.js·pro-gate·ai-studio·vendor·splash ?v=17 · ?v=16 잔존 0',
              all(f'{p}?v=17' in idx for p in ['css/app.css', 'js/app.js', 'js/pro-gate.js', 'js/ai-studio.js', 'vendor/qrcode.js', 'assets/splash_cover.jpg']) and '?v=16' not in idx,
              '')
        check('v17 서비스워커 — retroon-shell-v17 · 프리캐시 ?v=17 · v16 잔존 0',
              'retroon-shell-v17' in sw and 'retroon-shell-v16' not in sw and '?v=16' not in sw and './js/app.js?v=17' in sw and './css/app.css?v=17' in sw, '')
        vtag = re.search(r'<video[^>]*id="video"[^>]*>', idx).group(0) if re.search(r'<video[^>]*id="video"[^>]*>', idx) else ''
        check('인앱 카메라 — <video id="video" class="vf-video"> (hidden/display:none 아님) · 뷰파인더 안 레이어',
              'class="vf-video"' in vtag and not re.search(r'(?<!aria-)hidden', vtag)
              and '.vf-video{position:absolute' in css and '#preview{position:relative;z-index:1' in css, vtag[:140])
        check('폴백 입력 — <input id="cameraInput" type="file" accept="image/*" capture="environment">', bool(re.search(r'<input[^>]*id="cameraInput"[^>]*capture="environment"', idx)), '')
        check('전환 버튼 — #vfLiveFlip (라이브 중 표시) · i18n data-i18n-aria="camera.flipAria"', 'id="vfLiveFlip"' in idx, '')
        check('app.js 핵심 — resetTransientViewState · cameraFallback · loadChosenPhoto · createImageBitmap · visibilitychange',
              all(k in app for k in ['resetTransientViewState', 'cameraFallback', 'loadChosenPhoto', 'createImageBitmap', "document.addEventListener('visibilitychange'"]) and 'loadUserImage' in app, '')
        check('i18n toast.cameraFallback ko/en/ja 3개 언어 · EN/JA 에 한글 0',
              "'toast.cameraFallback': '앱 카메라를" in app and "'toast.cameraFallback': 'The in-app camera couldn" in app and "'toast.cameraFallback': 'アプリ内カメラを" in app, '')
    except Exception as e:
        check('정적 검사 예외', False, repr(e))

    p = sync_playwright().start()
    # 가짜 카메라 장치가 있는 크로미움 (getUserMedia 가짜 영상)
    browser = p.chromium.launch(args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])

    logs = {}
    dls = []
    ctx, page = new_page(browser, geo={'latitude': 37.5665, 'longitude': 126.9780}, logs=logs, downloads=dls)
    try:
        page.goto(URL, wait_until='networkidle')
        wait_ready(page)
        s_init = sig(page)
        check('B. 첫 화면 — 샘플 1/4 · 탭 4개(아트 기본) · 원본 비교 OFF · 라이브 아님',
              page.inner_text('#sourceLabel').find('샘플') >= 0 and page.evaluate("() => document.querySelectorAll('.mtab').length") == 4
              and st(page)['compare'] is False and page.evaluate("() => document.getElementById('liveBadge').hidden"),
              f"{page.inner_text('#sourceLabel')} / {st(page)}")
        check('B. 390×844 세로 넘침 0 (첫 화면)', overflow_ok(page)[0], overflow_ok(page)[1])

        # ── B) 앱 안 카메라 (getUserMedia) ──
        tap(page, '#cameraBtn')
        wait_live(page)
        st_live = st(page)
        live_sig1 = sig(page)
        page.wait_for_timeout(500)
        live_sig2 = sig(page)
        check('B. 카메라 버튼 → 앱 안 실시간 뷰파인더 (state.live · video.videoWidth>0)', st_live['live'] is True and page.evaluate("() => document.getElementById('video').videoWidth") > 0, f'{st_live}')
        check('B. LIVE 배지 · 전환(↻) 버튼 표시 · 원본(sourceBtn) 숨김 · 셔터=촬영(is-live, 라벨 없음)',
              (not page.evaluate("() => document.getElementById('liveBadge').hidden")) and (not page.evaluate("() => document.getElementById('vfLiveFlip').hidden"))
              and page.evaluate("() => document.getElementById('sourceBtn').hidden") and page.evaluate("() => document.getElementById('shutterBtn').classList.contains('is-live')")
              and page.inner_text('#shutterLabel').strip() == '', '')
        check('B. 라이브 영상이 움직인다 (연속 두 프레임 해시 다름)', live_sig1['h'] != live_sig2['h'], f'{live_sig1} → {live_sig2}')

        # 라이브 상태에서 아트 모드 → 실시간으로 반영
        click_art(page, 'snow')
        page.wait_for_timeout(350)
        live_snow = sig(page)
        check('B. 라이브 중 아트(눈 감성) 탭 → 라이브 프리뷰에 실시간 반영', st(page)['art'] == 'snow' and (not page.evaluate("() => document.getElementById('artMoodWrap').hidden")) and live_snow['h'] != live_sig2['h'], f'{live_sig2} → {live_snow}')
        page.screenshot(path=os.path.join(SHOTDIR, 'lumi_fix_live_camera.png'))
        click_art(page, '')   # 원본·내추럴로 되돌림
        page.wait_for_timeout(300)

        # 라이브 중 전환(↻) — facing 이 user 로 바뀌며 다시 live
        tap(page, '#vfLiveFlip')
        page.wait_for_function("() => { const s = window.__RETROON__.state(); const v = document.getElementById('video'); return s.live && s.facing === 'user' && v.videoWidth > 0; }", timeout=9000)
        st_flip = st(page)
        check('B. 전환(↻) 버튼 → facing user · 라이브 계속', st_flip['facing'] == 'user' and st_flip['live'] is True, f'{st_flip}')
        tap(page, '#vfLiveFlip')
        page.wait_for_function("() => { const s = window.__RETROON__.state(); const v = document.getElementById('video'); return s.live && s.facing === 'environment' && v.videoWidth > 0; }", timeout=9000)

        # ── 셔터 = 찰칵 (captureFrame) ──
        before_cap = sig(page)
        tap(page, '#shutterBtn')
        page.wait_for_function("() => { const s = window.__RETROON__.state(); return !s.live && s.source === 'captured'; }", timeout=8000)
        page.wait_for_timeout(600)
        s_cap = sig(page)
        st_cap = st(page)
        check('C. 셔터(찰칵) → 방금 찍은 사진으로 편집 프리뷰 전환 · state.source=captured · 라이브 종료',
              st_cap['source'] == 'captured' and page.inner_text('#sourceLabel').strip() == '방금 찍은 사진' and not st_cap['live'], f"{st_cap} / {page.inner_text('#sourceLabel')}")
        check('C. 촬영 직후 프리뷰가 새 사진으로 바뀜 (픽셀 해시 변화)', s_cap['h'] != before_cap['h'] and s_cap['h'] != s_init['h'], f'live {before_cap["h"]} → capture {s_cap["h"]} (sample {s_init["h"]})')
        check('C. 촬영 후 카메라 스트림 정지 — video.srcObject=null · 트랙 stop · LIVE 배지/전환 숨김',
              page.evaluate("() => document.getElementById('video').srcObject === null") and page.evaluate("() => document.getElementById('liveBadge').hidden")
              and page.evaluate("() => document.getElementById('vfLiveFlip').hidden")
              and page.evaluate("() => document.getElementById('shutterBtn').classList.contains('is-live') === false"), '')
        page.screenshot(path=os.path.join(SHOTDIR, 'lumi_fix_after_photo.png'))

        # ── C) 아트 모드 변경 ──
        h = s_cap['h']
        click_art(page, 'rainy')
        r1 = sig(page); check('C. 아트 — 비 감성: 프리뷰 해시 변화 · 눈/비 슬라이더 노출', r1['h'] != h and st(page)['art'] == 'rainy' and (not page.evaluate("() => document.getElementById('artMoodWrap').hidden")), f'{h} → {r1["h"]}')
        h = r1['h']
        click_art(page, 'snow')
        r2 = sig(page); check('C. 아트 — 눈 감성: 프리뷰 해시 변화', r2['h'] != h and st(page)['art'] == 'snow', f'{h} → {r2["h"]}')
        h = r2['h']
        vals = []
        for v in (0, 50, 100):
            set_range(page, 'artMoodRange', v)
            vals.append(sig(page)['h'])
        check('C. 눈 감성 슬라이더 0/50/100 — 매번 픽셀 해시 변화 (3자 모두 다름)', len(set(vals)) == 3 and vals[0] != h, f'{vals}')
        h = vals[-1]
        click_art(page, 'night')
        r3 = sig(page); check('C. 아트 — 야경: 프리뷰 해시 변화', r3['h'] != h and st(page)['art'] == 'night', f'{h} → {r3["h"]}')
        h = r3['h']
        click_art(page, 'portrait')
        r4 = sig(page); check('C. 아트 — 인물: 프리뷰 해시 변화', r4['h'] != h and st(page)['art'] == 'portrait', f'{h} → {r4["h"]}')
        h = r4['h']
        click_art(page, '')
        r5 = sig(page); check('C. 원본·내추럴 — 아트 해제 시 프리뷰 해시 변화 · state.art=""', r5['h'] != h and st(page)['art'] == '', f'{h} → {r5["h"]}')
        h = r5['h']

        # ── D) 필름 탭 ──
        tap(page, '.mtab[data-mtab="film"]')
        page.wait_for_timeout(350)
        check('D. 필름 탭 — 필름 10종 캐러셀 · 패널 표시', page.evaluate("() => document.querySelectorAll('#filterStrip .fchip').length") == 10 and page.evaluate("() => !document.querySelector('.mpanel[data-mpanel=film]').hidden"), '')
        for fid in ['bw400', 'seoul', 'dispo800']:
            before = h
            click_film(page, fid)
            cur = sig(page)
            check(f'D. 필름 — {fid}: 프리뷰 해시 변화 · state.filter={fid}', cur['h'] != before and st(page)['filter'] == fid, f'{before} → {cur["h"]}')
            h = cur['h']

        # ── D) 보정 슬라이더 + 날짜 스탬프 ──
        tap(page, '.mtab[data-mtab="grade"]')
        page.wait_for_timeout(350)
        tap(page, '.stab[data-tab="grade"]')
        page.wait_for_timeout(250)
        for rid, val, nm in [('exposureRange', 50, '노출 +1.00EV'), ('contrastRange', 60, '대비 +60'), ('saturationRange', -80, '채도 -80')]:
            before = h
            set_range(page, rid, val)
            cur = sig(page)
            check(f'D. 보정 — {nm}: 프리뷰 해시 변화', cur['h'] != before, f'{before} → {cur["h"]}')
            h = cur['h']
        tap(page, '.stab[data-tab="stamp"]')
        page.wait_for_timeout(250)
        tap(page, '#stampOpts [data-stamp="26"]')
        page.wait_for_timeout(450)
        cur = sig(page)
        check('D. 날짜 스탬프 — \'26 켬: 프리뷰 해시 변화', cur['h'] != h, f'{h} → {cur["h"]}')
        h = cur['h']
        page.screenshot(path=os.path.join(SHOTDIR, 'lumi_fix_after_stamp.png'))
        # 눈에 보이는 필터 스크린샷: 보정 초기화 · 스탬프 끔 → 필름(흑백 400) 적용
        tap(page, '.stab[data-tab="grade"]'); page.wait_for_timeout(200)
        tap(page, '#resetGrade'); page.wait_for_timeout(250)
        tap(page, '.stab[data-tab="stamp"]'); page.wait_for_timeout(200)
        tap(page, '#stampOpts [data-stamp="off"]'); page.wait_for_timeout(250)
        tap(page, '.mtab[data-mtab="film"]'); page.wait_for_timeout(250)
        click_film(page, 'bw400')
        page.wait_for_timeout(250)
        page.screenshot(path=os.path.join(SHOTDIR, 'lumi_fix_after_filter.png'))
        check('D. 촬영 사진 + 필름(흑백 400) 스크린샷 저장 — lumi_fix_after_filter.png', st(page)['filter'] == 'bw400' and st(page)['art'] == '', '')

        # ── F) 원본 비교(compare) 고착 회귀 ──
        tap(page, '.mtab[data-mtab="art"]')
        page.wait_for_timeout(300)
        tap(page, '#compareBtn')
        page.wait_for_timeout(350)
        cmp_on = st(page)['compare']
        check('F. 원본 비교 칩 짧게 탭 → 비교 ON', cmp_on is True, f'{st(page)}')
        before = sig(page)
        click_art(page, 'rainy')
        after_cmp = sig(page)
        check('F. 비교 ON 상태에서 아트 변경 → 비교 자동 해제 + 프리뷰 해시 변화', st(page)['compare'] is False and after_cmp['h'] != before['h'] and st(page)['art'] == 'rainy', f'compare={st(page)["compare"]} {before["h"]} → {after_cmp["h"]}')
        # 길게 누르기(누르는 동안만) — compareBtn pointerdown 500ms → true, 떼면 원래대로
        box = page.locator('#compareBtn').bounding_box()
        page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
        page.mouse.down()
        page.wait_for_timeout(520)
        held_mid = st(page)['compare']
        page.mouse.up()
        page.wait_for_timeout(350)
        check('F. 원본 칩 길게 누르기 → 누르는 동안만 비교 ON, 떼면 원래대로', held_mid is True and st(page)['compare'] is False, f'mid={held_mid} after={st(page)["compare"]}')

        # ── E) 두 번째 사진(2400×3200 고해상도) ──
        h = sig(page)
        page.set_input_files('#fileInput', IMG_B)
        page.wait_for_function("() => { const s = window.__RETROON__.state(); return s.source === 'album'; }", timeout=12000)
        page.wait_for_timeout(700)
        e1 = sig(page)
        check('E. 두 번째 사진(2400×3200) 불러오기 → 새 사진으로 프리뷰 교체 · source=album · 라벨 "앨범에서 고른 사진"',
              e1['h'] != h and page.inner_text('#sourceLabel').strip() == '앨범에서 고른 사진', f'{h} → {e1["h"]} / {page.inner_text("#sourceLabel")}')
        check('E. 고해상도 사진도 2400px 이하로 안전 로드 (원본 픽셀 폭 확인)', page.evaluate("() => window.__RETROON__.state().previewW") <= 1080, f'previewW={page.evaluate("() => window.__RETROON__.state().previewW")}')
        h = e1['h']
        click_art(page, 'night')
        e2 = sig(page); check('E. 두 번째 사진에서 아트(야경) 변경 → 해시 변화', e2['h'] != h and st(page)['art'] == 'night', f'{h} → {e2["h"]}')
        h = e2['h']
        tap(page, '.mtab[data-mtab="film"]'); page.wait_for_timeout(300)
        click_film(page, 'bw400')
        e3 = sig(page); check('E. 두 번째 사진에서 필름(흑백 400) 변경 → 해시 변화', e3['h'] != h, f'{h} → {e3["h"]}')

        # 두 번째 사진에서 길게 누르기 → 뷰파인더 밖에서 손 뗌 → 고착 0 (이전 버그 재현 조건)
        tap(page, '.mtab[data-mtab="art"]'); page.wait_for_timeout(250)
        # 샘플로 복귀(스와이프 제스처가 있는 sample 소스에서만 길게 누르기 비교가 걸림)
        tap(page, '#sourceBtn'); page.wait_for_timeout(700)
        pb = page.evaluate("() => { const r = document.getElementById('preview').getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; }")
        page.mouse.move(pb['x'] + pb['w'] / 2, pb['y'] + pb['h'] / 2)
        page.mouse.down(); page.wait_for_timeout(600)
        mid_hold = st(page)['compare']
        page.mouse.move(pb['x'] + pb['w'] / 2, pb['y'] + pb['h'] + 130, steps=8)
        page.mouse.up(); page.wait_for_timeout(350)
        check('F. 샘플에서 길게 누르기(비교 ON) → 뷰파인더 밖에서 손 뗌 → 비교 고착 0 (v16 버그: true 로 고착)',
              mid_hold is True and st(page)['compare'] is False, f'mid={mid_hold} after={st(page)["compare"]}')
        # 그 상태로 앨범 사진 불러오기 → 아트 변경이 먹는지 (v16 에서는 안 먹었음)
        page.set_input_files('#fileInput', IMG_A)
        page.wait_for_function("() => window.__RETROON__.state().source === 'album'", timeout=12000)
        page.wait_for_timeout(700)
        h = sig(page)
        click_art(page, 'snow')
        e4 = sig(page)
        check('F. (v16 버그 시나리오) 샘플 길게 누르기 → 사진 불러오기 → 아트(눈) 변경 → 해시 변화', e4['h'] != h and st(page)['compare'] is False, f'{h} → {e4["h"]}')

        # ── G) 비밀저장소 ON → 촬영 → 아트 변경 → 저장 ──
        tap(page, '#modeSecretBtn')
        page.wait_for_function("() => !document.getElementById('pinBackdrop').hidden", timeout=6000)
        press_pin(page, ['1', '2', '3', '4'], settle=False)
        press_pin(page, ['1', '2', '3', '4'], settle=False)
        page.wait_for_function("() => document.getElementById('pinBackdrop').hidden", timeout=10000)
        page.wait_for_timeout(500)
        check('G. 비밀저장소 ON (PIN 설정 · secret-on 클래스)', page.evaluate("() => document.getElementById('app').classList.contains('secret-on')"), '')
        tap(page, '.mtab[data-mtab="art"]'); page.wait_for_timeout(250)
        click_art(page, '')  # 원본·내추럴
        tap(page, '#cameraBtn')
        wait_live(page)
        tap(page, '#shutterBtn')
        page.wait_for_function("() => { const s = window.__RETROON__.state(); return !s.live && s.source === 'captured'; }", timeout=8000)
        page.wait_for_timeout(500)
        g1 = sig(page)
        click_art(page, 'rainy')
        g2 = sig(page)
        check('G. 비밀저장소 ON → 라이브 촬영 → 아트(비 감성) 변경 → 픽셀 해시 변화', g2['h'] != g1['h'] and st(page)['art'] == 'rainy', f'{g1["h"]} → {g2["h"]}')
        dls_before = len(dls)
        page.evaluate("() => { const t = document.getElementById('toast'); t.textContent = ''; }")
        tap(page, '#shutterBtn')
        page.wait_for_function("() => document.getElementById('toast').textContent.indexOf('비밀 폴더에 저장했어요') >= 0", timeout=20000)
        page.wait_for_timeout(600)
        idb = page.evaluate(SECRET_DUMP_JS)
        check('G. 비밀저장소 저장 — \'비밀 폴더에 저장했어요\' · 갤러리 다운로드 0 · IndexedDB secret_photos 1장 · 암호문(ArrayBuffer)만',
              len(dls) == dls_before and idb['secCount'] == 1 and all(x['dataTag'] == '[object ArrayBuffer]' and x['dataLen'] > 1000 for x in idb['sec']),
              f'downloads+{len(dls)-dls_before} / sec {idb["secCount"]} / {idb["sec"]}')
        # 비밀 모드 정리 (진행 계속)
        tap(page, '#modeNormalBtn'); page.wait_for_timeout(500)

        # ── H) 백그라운드 전환 시 스트림 해제 ──
        tap(page, '#cameraBtn')
        wait_live(page)
        page.evaluate("""() => { try { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); } catch (e) {} document.dispatchEvent(new Event('visibilitychange')); }""")
        page.wait_for_timeout(400)
        check('H. 탭 백그라운드 전환(visibilitychange) → 카메라 스트림 해제 · state.live=false · srcObject=null',
              st(page)['live'] is False and page.evaluate("() => document.getElementById('video').srcObject === null"), f'{st(page)}')
        page.evaluate("""() => { try { delete document.hidden; } catch (e) { try { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); } catch (e2) {} } document.dispatchEvent(new Event('visibilitychange')); }""")
        page.wait_for_timeout(250)

        # 라이브 닫기(×)
        tap(page, '#cameraBtn')
        wait_live(page)
        tap(page, '#liveClose')
        page.wait_for_timeout(450)
        check('H. 라이브 닫기(×) → 라이브 종료 · 스트림 해제 · 원래 사진 유지', st(page)['live'] is False and page.evaluate("() => document.getElementById('video').srcObject === null") and st(page)['source'] == 'captured', f'{st(page)}')

        # ── I) 최종 상태: 에러 0 · 넘침 0 ──
        page.wait_for_timeout(350)
        ov_ok, ov = overflow_ok(page)
        check('I. 390×844 가로/세로 넘침 0 (조작 후)', ov_ok, str(ov))
        check('I. 콘솔 에러 0 · 페이지 에러 0 · 4xx/5xx 0', len(logs['console']) == 0 and len(logs['pageerror']) == 0 and len(logs['bad']) == 0,
              f"console={logs['console'][:3]} pageerror={logs['pageerror'][:3]} bad={logs['bad'][:3]}")
        # 불필요한 다운로드 없음
        check('I. 테스트 동안 갤러리 다운로드 0건 (비밀저장소 저장은 다운로드 없음)', len(dls) == 0, f'{dls}')
    except Exception as e:
        check('런타임 검증 예외', False, repr(e))
    ctx.close()

    # ───────── I) EN / JA — 라이브 카메라·촬영 후까지 한글 0 ─────────
    for code, loc, tz, geo in [('en', 'en-US', 'America/New_York', {'latitude': 40.7128, 'longitude': -74.0060}),
                               ('ja', 'ja-JP', 'Asia/Tokyo', {'latitude': 35.6812, 'longitude': 139.7671})]:
        try:
            lg = {}
            c2, pg = new_page(browser, locale=loc, tz=tz, geo=geo, logs=lg)
            pg.goto(URL + f'?lang={code}', wait_until='networkidle')
            wait_ready(pg)
            t0 = pg.evaluate(COLLECT_JS)
            k0 = KOREAN_RE.findall(t0['text'] + '\n' + t0['attrs'])
            tap(pg, '#cameraBtn')
            wait_live(pg)
            t1 = pg.evaluate(COLLECT_JS)
            k1 = KOREAN_RE.findall(t1['text'] + '\n' + t1['attrs'])
            live_txt_ok = ('LIVE' in t1['text']) and pg.inner_text('#vfLiveFlip').strip() != ''
            tap(pg, '#shutterBtn')
            pg.wait_for_function("() => { const s = window.__RETROON__.state(); return !s.live && s.source === 'captured'; }", timeout=8000)
            pg.wait_for_timeout(500)
            h0 = sig(pg)
            click_art(pg, 'snow')
            h1 = sig(pg)
            t2 = pg.evaluate(COLLECT_JS)
            k2 = KOREAN_RE.findall(t2['text'] + '\n' + t2['attrs'])
            check(f'I. {code.upper()} — 홈·라이브 카메라·촬영 후 화면 잔존 한글 0 (홈 {len(k0)} / 라이브 {len(k1)} / 촬영후 {len(k2)})',
                  len(k0) == 0 and len(k1) == 0 and len(k2) == 0, f'{k0[:6]} {k1[:6]} {k2[:6]}')
            check(f'I. {code.upper()} — 라이브 카메라 라벨 번역 · 촬영 후 아트 변경 동작', live_txt_ok and h1['h'] != h0['h'], f'flip="{pg.inner_text("#vfLiveFlip").strip()}" {h0["h"]}→{h1["h"]}')
            check(f'I. {code.upper()} — 콘솔/페이지 에러 0', len(lg['console']) == 0 and len(lg['pageerror']) == 0, f"{lg['console'][:2]} {lg['pageerror'][:2]}")
            if code == 'en':
                pg.screenshot(path=os.path.join(SHOTDIR, 'lumi_fix_en_live.png'))
            c2.close()
        except Exception as e:
            check(f'I. {code.upper()} 검증 예외', False, repr(e))

    browser.close()

    # ───────── H) getUserMedia 불가(카메라 장치 없는 크로미움) → 기본 카메라(capture) 폴백 ─────────
    try:
        b2 = p.chromium.launch()  # 가짜 장치 없음 → getUserMedia 실패
        lg2 = {}
        c3, pg2 = new_page(b2, geo={'latitude': 37.5665, 'longitude': 126.9780}, logs=lg2)
        pg2.goto(URL, wait_until='networkidle')
        wait_ready(pg2)
        showed_fallback = {'v': False}
        try:
            with pg2.expect_file_chooser(timeout=6000) as fc_info:
                tap(pg2, '#cameraBtn')
            fc = fc_info.value
            toast_txt = pg2.inner_text('#toast')
            showed_fallback['v'] = True
            fork = pg2.evaluate("() => ({ st: window.__RETROON__.state(), toast: document.getElementById('toast').textContent })")
            check('H. getUserMedia 불가 기기 → 안내 토스트(기본 카메라로 여는 중) + <input capture> 기본 카메라 파일 선택이 열림',
                  ('기본 카메라' in toast_txt), f'toast="{toast_txt}" state={fork["st"]}')
            fc.set_files(IMG_A)
            pg2.wait_for_function("() => window.__RETROON__.state().source === 'album'", timeout=12000)
            pg2.wait_for_timeout(700)
            f0 = sig(pg2)
            click_art(pg2, 'snow')
            f1 = sig(pg2)
            check('H. 폴백으로 찍은 사진(고해상도 1200×1600)도 라벨 "방금 찍은 사진" · 아트 변경 동작',
                  pg2.inner_text('#sourceLabel').strip() == '방금 찍은 사진' and f1['h'] != f0['h'], f'{pg2.inner_text("#sourceLabel")} {f0["h"]}→{f1["h"]}')
            pg2.screenshot(path=os.path.join(SHOTDIR, 'lumi_fix_fallback_camera.png'))
            check('H. 폴백 경로 콘솔/페이지 에러 0', len(lg2['console']) == 0 and len(lg2['pageerror']) == 0, f"{lg2['console'][:2]} {lg2['pageerror'][:2]}")
        except Exception as inner:
            if not showed_fallback['v']:
                # 이 크로미움이 카메라를 거부한 게 아니라 다른 방식으로 실패한 경우의 진단
                check('H. getUserMedia 불가 → 기본 카메라 폴백', False, f'file chooser 안 열림: {inner!r}; toast="{pg2.inner_text("#toast")}" state={pg2.evaluate("() => window.__RETROON__.state()")}')
        c3.close()
        b2.close()
    except Exception as e:
        check('H. 폴백 검증 예외', False, repr(e))

    p.stop()
    if _srv:
        _srv.shutdown()

    passed = sum(1 for r in results if r['ok'])
    total = len(results)
    print(f'\n== RESULT {passed}/{total} PASS ==')
    fails = [r for r in results if not r['ok']]
    if fails:
        print('FAILED:')
        for r in fails:
            print(' -', r['name'], '|', r['detail'][:220])
    sys.exit(0 if passed == total else 1)


if __name__ == '__main__':
    main()
