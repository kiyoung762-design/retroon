#!/usr/bin/env python3
"""루미(LUMI) v18 검증 — 첫 화면 기본값을 ‘원본 · 내추럴’(필름·아트·효과·보정 없음)로 초기화.

    python3 tools/verify_v18.py local                          # /workspace/retroon 로컬 서버 검증
    python3 tools/verify_v18.py https://kiyoung762-design.github.io/retroon/ /workspace/downloads

검증 항목
A. 정적: ?v=18 · retroon-shell-v18 · ORIGINAL_FILTER · applyOriginalDefaults · pipe.raw · i18n toast.original(ko/en/ja)
B. 첫 화면(로컬): state.filter='none' · art='' · raw=true · 보정/효과 슬라이더 전부 0 · 스탬프 OFF · 로고 OFF
   · ‘원본 · 내추럴’ 칩만 활성 · 필름 칩 활성 0 · 미리보기 픽셀 == 원본 비교(compare) 픽셀 (무보정 원본 픽셀)
C. 아트/필름을 적용한 뒤 새로고침 → 다시 깨끗한 ‘원본 · 내추럴’ + 원본 픽셀 (이전 아트/필름·스탬프가 덮어쓰지 않음)
D. 아트(비 감성·눈 감성) / 필름(흑백 400·서울 필름) 탭 → 즉시 픽셀 변화 · ‘원본 · 내추럴’ 다시 탭 → 무보정 원본 복귀
E. localStorage/IndexedDB 보존: 비밀저장소 PIN 메타(암호문) · 언어(langmode) · GPS · 필름롤(photos) 100% 유지 · 날짜 스탬프는 OFF로 시작
F. 간단 회귀: 인앱 카메라(가짜 스트림) 라이브 → 촬영 → 무보정 원본 그대로 · 비밀저장소 PIN 설정·ON 정상
G. EN/JA: 첫 화면 ‘원본’ 기본값 · 한글 잔존 0 · 콘솔/페이지 에러 0 · 4xx/5xx 0 · 가로 넘침 0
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
    r = urllib.request.urlopen(URL + path + ('?_=' + str(int(time.time()))), timeout=30)
    return r.status, r.read().decode('utf-8', 'replace')


KOREAN_RE = re.compile(r'[\uac00-\ud7a3\u1100-\u11ff\u3130-\u318f]')

SIG_JS = """() => { const c = document.getElementById('preview'); const t = document.createElement('canvas'); t.width = 64; t.height = 64; const x = t.getContext('2d'); x.clearRect(0,0,64,64); x.drawImage(c, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let h = 0, s = 0; for (let i = 0; i < d.length; i += 4) { h = (h * 31 + d[i] + d[i+1] * 3 + d[i+2] * 7) >>> 0; s += d[i] + d[i+1] + d[i+2]; } return {h, mean: +(s / (d.length / 4) / 3).toFixed(1)}; }"""

PIXDIFF_JS = """() => { const c = document.getElementById('preview'); const t = document.createElement('canvas'); t.width = 64; t.height = 64; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 64, 64); return {w: c.width, h: c.height, px: Array.from(x.getImageData(0, 0, 64, 64).data.filter((_, i) => i % 4 !== 3))}; }"""

ST_JS = """() => window.__RETROON__ && window.__RETROON__.state ? window.__RETROON__.state() : null"""

SECRET_DUMP_JS = """async () => {
  const open = () => new Promise((res, rej) => { const r = indexedDB.open('retroon-roll'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const db = await open();
  const stores = Array.from(db.objectStoreNames);
  const getAll = (name) => new Promise((res, rej) => { const tx = db.transaction(name, 'readonly'); const q = tx.objectStore(name).getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => rej(q.error); });
  const sec = stores.includes('secret_photos') ? await getAll('secret_photos') : [];
  const photos = stores.includes('photos') ? await getAll('photos') : [];
  db.close();
  return { stores, secCount: sec.length, photosCount: photos.length, photoFilters: photos.map(p => p.filterId || '') };
}"""

SLIDER_STATE_JS = """() => {
  const ids = ['grainRange','halationRange','vignetteRange','bloomRange','exposureRange','contrastRange','saturationRange','temperatureRange','youthRange'];
  const out = {};
  ids.forEach((id) => { const el = document.getElementById(id); out[id] = el ? Number(el.value) : null; });
  return out;
}"""

ACTIVE_JS = """() => ({
  artActive: Array.from(document.querySelectorAll('#artStrip .achip.is-active')).map((b) => b.dataset.art),
  artChecked: Array.from(document.querySelectorAll('#artStrip .achip[aria-checked="true"]')).map((b) => b.dataset.art),
  filmActive: Array.from(document.querySelectorAll('#filterStrip .fchip.is-active')).map((b) => b.dataset.id),
  filmCount: document.querySelectorAll('#filterStrip .fchip').length,
  artCount: document.querySelectorAll('#artStrip .achip').length,
  leak: (document.querySelector('#leakSeg button.is-active') || {}).dataset ? document.querySelector('#leakSeg button.is-active').dataset.leak : null,
  stamp: (document.querySelector('#stampOpts button.is-active') || {}).dataset ? document.querySelector('#stampOpts button.is-active').dataset.stamp : null,
  moodHidden: document.getElementById('artMoodWrap').hidden
})"""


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


def click_art(page, aid):
    page.evaluate("""(aid) => { const b = document.querySelector('#artStrip .achip[data-art="' + aid + '"]'); if (b && b.scrollIntoView) { try { b.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {} } }""", aid)
    page.wait_for_timeout(120)
    page.locator(f'#artStrip .achip[data-art="{aid}"]').tap()
    page.wait_for_timeout(480)


def click_film(page, fid):
    page.evaluate("""(fid) => { const b = document.querySelector('#filterStrip .fchip[data-id="' + fid + '"]'); if (b && b.scrollIntoView) { try { b.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {} } }""", fid)
    page.wait_for_timeout(120)
    page.locator(f'#filterStrip .fchip[data-id="{fid}"]').tap()
    page.wait_for_timeout(480)


def compare_sig(page):
    """원본 비교(compare) 모드로 그린 픽셀 시그니처 — 무보정 원본 기준값.
    깨끗한 첫 화면(is-clean)에서는 뷰파인더 칩이 pointer-events:none 이라, 뷰파인더를 한 번 톡 탭해
    칩을 잠깐(2.2초) 드러낸 뒤 compareBtn 좌표를 탭한다."""
    box = page.locator('#compareBtn').bounding_box()
    cx, cy = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    pe = page.evaluate("() => { const r = document.getElementById('preview').getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; }")

    def reveal():
        page.touchscreen.tap(pe['x'], pe['y'])
        page.wait_for_timeout(120)

    reveal()
    if st(page)['compare']:
        page.touchscreen.tap(cx, cy); page.wait_for_timeout(420)
    page.touchscreen.tap(cx, cy); page.wait_for_timeout(420)
    on = st(page)['compare']
    cs = sig(page)
    if not on:
        reveal(); page.touchscreen.tap(cx, cy); page.wait_for_timeout(420)
        on = st(page)['compare']; cs = sig(page)
    if st(page)['compare']:
        reveal(); page.touchscreen.tap(cx, cy); page.wait_for_timeout(420)
    off = st(page)['compare']
    return cs, on, off


def overflow_ok(page):
    o = page.evaluate("""() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth,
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


def main():
    IS_LIVE = ARG != 'local'
    HOME_SHOT = 'lumi_v18_original_home_live.png' if IS_LIVE else 'lumi_v18_local_home.png'

    # ───────── A) 정적 검사 ─────────
    try:
        code_idx, idx = http_get('index.html')
        code_sw, sw = http_get('sw.js')
        code_app, app = http_get('js/app.js')
        check('정적: index·sw·app.js HTTP 200', all(c == 200 for c in [code_idx, code_sw, code_app]), f'{code_idx}/{code_sw}/{code_app}')
        check('v18 자산 쿼리 — css·app.js·pro-gate·ai-studio·vendor·splash ?v=18 · ?v=17 잔존 0',
              all(f'{p}?v=18' in idx for p in ['css/app.css', 'js/app.js', 'js/pro-gate.js', 'js/ai-studio.js', 'vendor/qrcode.js', 'assets/splash_cover.jpg']) and '?v=17' not in idx, '')
        check('v18 서비스워커 — retroon-shell-v18 · 프리캐시 ?v=18 · v17 잔존 0',
              'retroon-shell-v18' in sw and 'retroon-shell-v17' not in sw and '?v=17' not in sw and './js/app.js?v=18' in sw and './css/app.css?v=18' in sw, '')
        check('app.js v18 코드 — ORIGINAL_FILTER · applyOriginalDefaults · resetToOriginal · pipe.raw · filterId: \'none\' 기본값',
              all(k in app for k in ['ORIGINAL_FILTER', 'applyOriginalDefaults', 'resetToOriginal', 'raw,', "filterId: 'none'"])
              and "filterId: 'd98'" not in app and 'if (pipe && pipe.raw)' in app, '')
        check('i18n toast.original ko/en/ja 3개 언어',
              "'toast.original': '원본 · 내추럴 사진으로 되돌렸어요.'" in app and "'toast.original': 'Back to the original photo.'" in app and "'toast.original': 'オリジナル写真に戻しました。'" in app, '')
    except Exception as e:
        check('정적 검사 예외', False, repr(e))

    p = sync_playwright().start()
    browser = p.chromium.launch(args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])

    logs = {}
    dls = []
    ctx, page = new_page(browser, geo={'latitude': 37.5665, 'longitude': 126.9780}, logs=logs, downloads=dls)
    try:
        page.goto(URL, wait_until='networkidle')
        wait_ready(page)
        s_init = sig(page)
        s0 = st(page)
        act0 = page.evaluate(ACTIVE_JS)
        sl0 = page.evaluate(SLIDER_STATE_JS)

        # ── B) 첫 화면 = 원본 · 내추럴 ──
        check('B. 첫 화면 state — filter=\'none\' · art=\'\' · raw=true',
              s0['filter'] == 'none' and s0['art'] == '' and s0['raw'] is True, f"{s0['filter']} / '{s0['art']}' / raw={s0['raw']}")
        check('B. 첫 화면 효과·보정 중립 — fx 0/없음 · grade 0 · youth 0',
              s0['fx'] == {'grain': 0, 'leak': 'none', 'vignette': 0, 'bloom': 0, 'halation': 0}
              and s0['grade'] == {'exposure': 0, 'contrast': 0, 'saturation': 0, 'temperature': 0, 'youth': 0}, f"{s0['fx']} {s0['grade']}")
        check('B. 첫 화면 슬라이더 9종 값 0 · 빛샘 없음',
              all(v == 0 for v in sl0.values()) and act0['leak'] == 'none', f'{sl0} leak={act0["leak"]}')
        check('B. 첫 화면 날짜 스탬프 OFF · 로고 각인 OFF',
              s0['stamp'] == 'off' and s0['logo'] is False and act0['stamp'] == 'off', f"stamp={s0['stamp']} logo={s0['logo']} chip={act0['stamp']}")
        check('B. 아트 칩 — ‘원본 · 내추럴’만 활성(checked) · 아트 칩 11개(원본+10종) · 필름 칩 10개 활성 0',
              act0['artActive'] == [''] and act0['artChecked'] == [''] and act0['artCount'] == 11 and act0['filmCount'] == 10 and act0['filmActive'] == []
              and act0['moodHidden'] is True, f'{act0}')
        cmp0, cmp_on0, cmp_off0 = compare_sig(page)
        check('B. 첫 화면 미리보기 픽셀 == 원본 비교(compare) 픽셀 — 실제 무보정 원본 (해시 동일)',
              cmp_on0 is True and cmp_off0 is False and cmp0['h'] == s_init['h'] and cmp0['mean'] == s_init['mean'], f'normal={s_init} compare={cmp0}')
        page.screenshot(path=os.path.join(SHOTDIR, HOME_SHOT))
        check(f'B. 첫 화면 모바일 스크린샷 저장 — {HOME_SHOT}', os.path.exists(os.path.join(SHOTDIR, HOME_SHOT)), os.path.join(SHOTDIR, HOME_SHOT))
        check('B. 390×844 세로 넘침 0 (첫 화면)', overflow_ok(page)[0], overflow_ok(page)[1])

        # ── D) 아트·필름 즉시 적용 ──
        raw_h = cmp0['h']
        click_art(page, 'rainy')
        r1 = sig(page); a1 = st(page)
        check('D. 아트 — 비 감성 탭 → 즉시 픽셀 변화 · art=rainy · 슬라이더 노출 · raw=false',
              r1['h'] != raw_h and a1['art'] == 'rainy' and a1['raw'] is False and (not page.evaluate("() => document.getElementById('artMoodWrap').hidden")),
              f"{raw_h} → {r1['h']} {a1['art']}")
        click_art(page, 'snow')
        r2 = sig(page); a2 = st(page)
        check('D. 아트 — 눈 감성 탭 → 즉시 픽셀 변화 · art=snow', r2['h'] != r1['h'] and a2['art'] == 'snow', f"{r1['h']} → {r2['h']}")
        tap(page, '.mtab[data-mtab="film"]'); page.wait_for_timeout(320)
        h_prev = r2['h']
        for fid in ['bw400', 'seoul']:
            click_film(page, fid)
            cur = sig(page); sf = st(page)
            check(f'D. 필름 — {fid} 탭 → 즉시 픽셀 변화 · filter={fid} · art=\'\' · raw=false',
                  cur['h'] != h_prev and sf['filter'] == fid and sf['art'] == '' and sf['raw'] is False, f"{h_prev} → {cur['h']}")
            h_prev = cur['h']
        page.screenshot(path=os.path.join(SHOTDIR, 'lumi_v18_film_bw400_seoul_%s.png' % ('live' if IS_LIVE else 'local')))

        # 원본 · 내추럴 다시 탭 → 무보정 원본 복귀
        tap(page, '.mtab[data-mtab="art"]'); page.wait_for_timeout(320)
        click_art(page, '')
        back = sig(page); sb = st(page); actb = page.evaluate(ACTIVE_JS); slb = page.evaluate(SLIDER_STATE_JS)
        check('D. ‘원본 · 내추럴’ 다시 탭 → 깨끗한 무보정 원본 복귀 (해시 == 첫 화면 원본 · filter=none · art=\'\' · raw=true · 슬라이더 0)',
              back['h'] == raw_h and sb['filter'] == 'none' and sb['art'] == '' and sb['raw'] is True and actb['artActive'] == [''] and all(v == 0 for v in slb.values())
              and actb['filmActive'] == [] and actb['moodHidden'] is True,
              f"{h_prev} → {back['h']} (raw {raw_h}) {sb['filter']}/{sb['art']}/raw={sb['raw']} sliders={slb}")
        check('D. 원본 복귀 토스트 — "원본 · 내추럴 사진으로 되돌렸어요."',
              '원본 · 내추럴 사진으로 되돌렸어요' in page.inner_text('#toast'), page.inner_text('#toast')[:60])

        # ── E) 이전 상태를 만들고 저장값 보존 확인 ──
        # 아트(비 감성) + 필름(흑백 400) + 스탬프 '26' + 저장형식 PNG + 비밀저장소 PIN + 필름롤 1장 + manual 언어/GPS
        click_art(page, 'rainy')
        tap(page, '.mtab[data-mtab="film"]'); page.wait_for_timeout(300)
        click_film(page, 'bw400')
        tap(page, '.mtab[data-mtab="grade"]'); page.wait_for_timeout(300)
        tap(page, '.stab[data-tab="stamp"]'); page.wait_for_timeout(220)
        tap(page, '#stampOpts [data-stamp="26"]'); page.wait_for_timeout(350)
        tap(page, '#formatBtn'); page.wait_for_timeout(250)
        tap(page, '#modeSecretBtn')
        page.wait_for_function("() => !document.getElementById('pinBackdrop').hidden", timeout=6000)
        press_pin(page, ['1', '2', '3', '4'], settle=False)
        press_pin(page, ['1', '2', '3', '4'], settle=False)
        page.wait_for_function("() => document.getElementById('pinBackdrop').hidden", timeout=10000)
        page.wait_for_timeout(400)
        secret_on = page.evaluate("() => document.getElementById('app').classList.contains('secret-on')")
        # 필름롤에 1장 저장 (일반 모드로 되돌린 뒤)
        tap(page, '#modeNormalBtn'); page.wait_for_timeout(400)
        tap(page, '.mtab[data-mtab="art"]'); page.wait_for_timeout(250)
        click_art(page, 'rainy')
        dls_before = len(dls)
        tap(page, '#shutterBtn')
        page.wait_for_function("() => { const m = document.getElementById('savedBackdrop'); return m && !m.hidden; }", timeout=20000)
        page.wait_for_timeout(400)
        idb1 = page.evaluate(SECRET_DUMP_JS)
        d1 = st(page); act_pre = page.evaluate(ACTIVE_JS)
        check('E. (준비) 아트 rainy+필름 seoul · 스탬프 26 · PNG · 비밀 PIN · 필름롤 1장',
              secret_on and d1['filter'] == 'seoul' and d1['art'] == 'rainy' and d1['stamp'] == '26' and d1['raw'] is False
              and idb1['photosCount'] == 1 and len(dls) > dls_before and page.inner_text('#formatBtn').strip() == 'PNG',
              f"secret={secret_on} {d1['filter']}/{d1['art']}/{d1['stamp']} roll={idb1['photosCount']} dls+{len(dls)-dls_before}")
        ls_before = page.evaluate("""() => ({ secret: localStorage.getItem('retroon_secret_v1'), langmode: localStorage.getItem('retroon_langmode_v1'),
            geo: localStorage.getItem('retroon_geo_v1'), geosrc: localStorage.getItem('retroon_geosrc_v1'), lang: localStorage.getItem('retroon_lang'),
            prefs: localStorage.getItem('retroon_prefs_v1') })""")
        # 언어 수동 + GPS 저장값을 심어 두고 새로고침 뒤에도 남아 있는지 확인
        page.evaluate("""() => { localStorage.setItem('retroon_langmode_v1', 'manual'); localStorage.setItem('retroon_geo_v1', 'ko'); localStorage.setItem('retroon_geosrc_v1', 'gps'); localStorage.setItem('retroon_lang', 'ko'); }""")
        ls_before = page.evaluate("""() => ({ secret: localStorage.getItem('retroon_secret_v1'), langmode: localStorage.getItem('retroon_langmode_v1'),
            geo: localStorage.getItem('retroon_geo_v1'), geosrc: localStorage.getItem('retroon_geosrc_v1'), lang: localStorage.getItem('retroon_lang'),
            prefs: localStorage.getItem('retroon_prefs_v1') })""")
        tap(page, '#savedClose'); page.wait_for_timeout(300)

        # ── C) 새로고침 → 다시 깨끗한 원본 · 내추럴 ──
        page.reload(wait_until='networkidle')
        wait_ready(page)
        s_re = sig(page); st_re = st(page); act_re = page.evaluate(ACTIVE_JS); sl_re = page.evaluate(SLIDER_STATE_JS)
        check('C. 새로고침 후 첫 화면 — filter=\'none\' · art=\'\' · raw=true · fx/grade 0 · 슬라이더 0',
              st_re['filter'] == 'none' and st_re['art'] == '' and st_re['raw'] is True
              and st_re['fx'] == {'grain': 0, 'leak': 'none', 'vignette': 0, 'bloom': 0, 'halation': 0}
              and st_re['grade'] == {'exposure': 0, 'contrast': 0, 'saturation': 0, 'temperature': 0, 'youth': 0} and all(v == 0 for v in sl_re.values()),
              f"{st_re['filter']}/{st_re['art']}/raw={st_re['raw']} {st_re['fx']} {st_re['grade']} sliders={sl_re}")
        check('C. 새로고침 후 — ‘원본 · 내추럴’ 칩만 활성 · 필름 칩 활성 0 · 아트 10종 그대로 · 필름 10종 그대로',
              act_re['artActive'] == [''] and act_re['artChecked'] == [''] and act_re['filmActive'] == [] and act_re['artCount'] == 11 and act_re['filmCount'] == 10
              and act_re['moodHidden'] is True, f'{act_re}')
        check('C. 새로고침 후 — 날짜 스탬프 OFF · 로고 각인 OFF (이전 26 스탬프 무시)',
              st_re['stamp'] == 'off' and st_re['logo'] is False and act_re['stamp'] == 'off', f"stamp={st_re['stamp']} chip={act_re['stamp']} logo={st_re['logo']}")
        cmp_re, cmp_on_re, cmp_off_re = compare_sig(page)
        check('C. 새로고침 후 픽셀 == 무보정 원본(compare) · 첫 로드 해시와도 동일 (이전 아트·필름 픽셀 0)',
              cmp_re['h'] == s_re['h'] and s_re['h'] == s_init['h'], f'reload={s_re} compare={cmp_re} init={s_init}')
        page.screenshot(path=os.path.join(SHOTDIR, 'lumi_v18_after_reload_%s.png' % ('live' if IS_LIVE else 'local')))

        # ── E) 보존 확인 ──
        ls_after = page.evaluate("""() => ({ secret: localStorage.getItem('retroon_secret_v1'), langmode: localStorage.getItem('retroon_langmode_v1'),
            geo: localStorage.getItem('retroon_geo_v1'), geosrc: localStorage.getItem('retroon_geosrc_v1'), lang: localStorage.getItem('retroon_lang'),
            prefs: localStorage.getItem('retroon_prefs_v1') })""")
        check('E. localStorage 보존 — 비밀저장소 PIN 메타(불변) · 언어(langmode/lang) · GPS(geo/geosrc) · prefs 유지',
              ls_after['secret'] and ls_after['secret'] == ls_before['secret'] and ls_after['langmode'] == 'manual' and ls_after['geo'] == 'ko'
              and ls_after['geosrc'] == 'gps' and ls_after['lang'] == 'ko' and ls_after['prefs'] == ls_before['prefs'],
              f"secret={bool(ls_after['secret'])} same={ls_after['secret']==ls_before['secret']} langmode={ls_after['langmode']} geo={ls_after['geo']} geosrc={ls_after['geosrc']}")
        idb2 = page.evaluate(SECRET_DUMP_JS)
        check('E. IndexedDB 보존 — 필름롤(retroon-roll/photos) 1장 유지 · 비밀저장소 스토어 유지',
              idb2['photosCount'] == 1 and 'secret_photos' in idb2['stores'] and page.evaluate("() => window.__RETROON__.secret().hasPin") is True,
              f"roll={idb2['photosCount']} stores={idb2['stores']} hasPin={page.evaluate('() => window.__RETROON__.secret().hasPin')}")
        check('E. 저장 형식 PNG 등 다른 prefs 는 loadPrefs 로 유지', page.inner_text('#formatBtn').strip() == 'PNG', page.inner_text('#formatBtn').strip())

        # ── D-2) 새로고침 뒤에도 아트/필름 즉시 동작 · 원본 복귀 ──
        click_art(page, 'snow')
        c1 = sig(page); check('D-2. 새로고침 후 아트(눈 감성) → 즉시 픽셀 변화', c1['h'] != s_re['h'] and st(page)['art'] == 'snow', f"{s_re['h']} → {c1['h']}")
        tap(page, '.mtab[data-mtab="film"]'); page.wait_for_timeout(300)
        click_film(page, 'seoul')
        c2 = sig(page); check('D-2. 새로고침 후 필름(서울 필름) → 즉시 픽셀 변화 · filter=seoul · art=\'\'', c2['h'] != c1['h'] and st(page)['filter'] == 'seoul' and st(page)['art'] == '', f"{c1['h']} → {c2['h']}")
        tap(page, '.mtab[data-mtab="art"]'); page.wait_for_timeout(300)
        click_art(page, '')
        c3 = sig(page); check('D-2. 새로고침 후 ‘원본 · 내추럴’ → 무보정 원본 복귀 (해시 == 원본 기준)', c3['h'] == s_init['h'] and st(page)['filter'] == 'none' and st(page)['raw'] is True, f"{c2['h']} → {c3['h']} (raw {s_init['h']})")

        # ── F) 간단 회귀: 인앱 카메라 + 비밀저장소 ──
        tap(page, '#cameraBtn')
        wait_live(page)
        st_live = st(page)
        check('F. 인앱 카메라 — 카메라 버튼 → 라이브(getUserMedia 가짜 스트림 · videoWidth>0) · 원본 모드 유지',
              st_live['live'] is True and page.evaluate("() => document.getElementById('video').videoWidth") > 0 and st_live['filter'] == 'none' and st_live['raw'] is True, f'{st_live}')
        tap(page, '#shutterBtn')
        page.wait_for_function("() => { const s = window.__RETROON__.state(); return !s.live && s.source === 'captured'; }", timeout=8000)
        page.wait_for_timeout(600)
        st_cap = st(page); sig_cap = sig(page)
        check('F. 라이브 셔터 → 촬영 사진으로 전환 · 스트림 정지 · 무보정 원본 상태(raw=true · filter=none)',
              st_cap['source'] == 'captured' and not st_cap['live'] and st_cap['raw'] is True and st_cap['filter'] == 'none'
              and page.evaluate("() => document.getElementById('video').srcObject === null") and sig_cap['h'] != s_init['h'], f'{st_cap}')
        click_art(page, 'rainy')
        cap2 = sig(page)
        check('F. 촬영 사진에서 아트(비 감성) 변경 → 즉시 픽셀 변화', cap2['h'] != sig_cap['h'] and st(page)['art'] == 'rainy', f"{sig_cap['h']} → {cap2['h']}")

        # 비밀저장소 간단 회귀 — PIN 메타가 있으므로 열기(잠금 해제) 모달 → 1234
        tap(page, '#modeSecretBtn')
        page.wait_for_function("() => !document.getElementById('pinBackdrop').hidden", timeout=6000)
        press_pin(page, ['1', '2', '3', '4'], settle=False)
        page.wait_for_function("() => document.getElementById('pinBackdrop').hidden", timeout=10000)
        page.wait_for_timeout(400)
        check('F. 비밀저장소 — PIN 입력으로 잠금 해제 · 비밀 모드 ON(secret-on) · PIN 메타 유지',
              page.evaluate("() => document.getElementById('app').classList.contains('secret-on')") and page.evaluate("() => window.__RETROON__.secret().unlocked") is True
              and page.evaluate("() => window.__RETROON__.secret().hasPin") is True, f'{page.evaluate("() => window.__RETROON__.secret()")}')
        tap(page, '#modeNormalBtn'); page.wait_for_timeout(400)

        # ── H) 오류·넘침 ──
        check('H. 로컬 콘솔 에러 0 · pageerror 0 · 4xx/5xx 0',
              not logs.get('console') and not logs.get('pageerror') and not logs.get('bad'),
              f"console={logs.get('console', [])[:3]} pageerror={logs.get('pageerror', [])[:2]} bad={logs.get('bad', [])[:3]}")
        check('H. 390×844 가로 넘침 0 (최종)', overflow_ok(page)[0], overflow_ok(page)[1])
    except Exception as e:
        check('B~H 검증 예외', False, repr(e))
    ctx.close()

    # ── G) EN/JA 스모크 ──
    for lg, loc, tz_ in [('en', 'en-US', 'America/New_York'), ('ja', 'ja-JP', 'Asia/Tokyo')]:
        glogs = {}
        gctx, gp = new_page(browser, locale=loc, tz=tz_, geo=None, grant=False, logs=glogs)
        try:
            gp.goto(URL + '?lang=' + lg, wait_until='networkidle')
            wait_ready(gp)
            gs = st(gp)
            gact = gp.evaluate(ACTIVE_JS)
            check(f'G[{lg.upper()}]. 첫 화면 — filter=\'none\' · art=\'\' · raw=true · 원본 칩만 활성',
                  gs['filter'] == 'none' and gs['art'] == '' and gs['raw'] is True and gact['artActive'] == [''] and gact['filmActive'] == [], f"{gs['filter']}/{gs['art']}/raw={gs['raw']} {gact['artActive']}")
            gp.screenshot(path=os.path.join(SHOTDIR, 'lumi_v18_original_%s_%s.png' % (lg, 'live' if IS_LIVE else 'local')))
            check(f'G[{lg.upper()}]. 콘솔/페이지 에러 0 · 4xx/5xx 0 · 가로 넘침 0',
                  not glogs.get('console') and not glogs.get('pageerror') and not glogs.get('bad') and overflow_ok(gp)[0],
                  f"console={glogs.get('console', [])[:2]} pageerror={glogs.get('pageerror', [])[:2]} bad={glogs.get('bad', [])[:2]} overflow={overflow_ok(gp)[1]}")
        except Exception as e:
            check(f'G[{lg.upper()}] 예외', False, repr(e))
        gctx.close()

    browser.close()
    p.stop()
    if _srv:
        _srv.shutdown()

    passed = sum(1 for r in results if r['ok'])
    total = len(results)
    print(f'\n== RESULT {passed}/{total} PASS ==')
    fails = [r for r in results if not r['ok']]
    if fails:
        print('FAILED:')
        for f in fails:
            print(' -', f['name'], '|', f['detail'][:220])
    sys.exit(0 if passed == total else 1)


if __name__ == '__main__':
    main()
