#!/usr/bin/env python3
"""루미(LUMI) v19 검증 — 유라이크(ULike) 스타일 전체화면 라이브 카메라.

    python3 tools/verify_v19.py local                          # /workspace/retroon 로컬 서버 검증
    python3 tools/verify_v19.py https://kiyoung762-design.github.io/retroon/ /workspace/downloads

검증 항목
A. 정적: ?v=19 · retroon-shell-v19 · #liveUI 플로팅 마크업 · is-live-fullscreen CSS · i18n live.* ko/en/ja
B. 전체화면 진입: 카메라 → body.is-live-fullscreen · #liveUI 표시 · stage/vf/preview 가 390×844 전체를 꽉 채움
   · object-fit:cover · 화이트 매거진 헤더·카드·덱·독·푸터 display:none
C. 상단 플로팅(× · 일반/비밀 미니 알약 · ↻) / 하단 플로팅(미니 필터칩 캐러셀 · 슬라이더 · 앨범 · 셔터 · 편집) 위치·가독성·오버플로 0
D. 전체화면 라이브 필터: 아트 모드 교체(픽셀 해시 변화) · 눈/비 감성 슬라이더 0↔100% 픽셀 변화 · 필름 전환 칩 → 필름 10종 즉시 적용 · 원본 복귀
E. 셔터 촬영: 화이트 플래시 + 셔터음 → 1080×1440 캡처 → 스트림 정지(track.stop) → 전체화면 자동 종료 → 화이트 매거진 편집 화면(방금 찍은 사진) 복귀
   → 편집 화면에서 아트·필름 변경 → 저장(다운로드·필름롤·저장 모달 1080×1440)
F. 전/후면 전환(전면 거울 반전) · 앨범 · × 닫기 · visibilitychange · pagehide → track.stop() 완전 정리
G. 비밀저장소: 전체화면 비밀 알약 → PIN 설정 → 인디고 글로우 + 갤러리 미저장 → 전체화면 촬영 → 저장 시 다운로드 0 + IndexedDB secret_photos AES-GCM 암호문
H. getUserMedia 실패 → 기기 기본 카메라(<input capture>) 폴백 (전체화면 진입 안 함)
I. EN/JA: 전체화면 라이브 잔존 한글 0 · 라벨 번역 · 콘솔/페이지 에러 0 · 4xx/5xx 0 · 가로 넘침 0
J. v18 회귀: 첫 화면 ‘원본 · 내추럴’(raw) 유지 · 새로고침 뒤에도 깨끗한 원본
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

# ── 결정적(고정 장면) 가짜 카메라 스트림 — 픽셀 해시 비교를 흔들림 없이 정확하게 ──
FAKE_INIT_SCRIPT = r"""
(() => {
  window.__gm = [];
  const c = document.createElement('canvas'); c.width = 960; c.height = 1280;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 1280);
  g.addColorStop(0, '#ffcf8a'); g.addColorStop(.42, '#f08a5d'); g.addColorStop(.62, '#6b4a7a'); g.addColorStop(1, '#1d1b33');
  x.fillStyle = g; x.fillRect(0, 0, 960, 1280);
  const sg = x.createRadialGradient(300, 430, 10, 300, 430, 280);
  sg.addColorStop(0, 'rgba(255,248,220,1)'); sg.addColorStop(.35, 'rgba(255,220,150,.85)'); sg.addColorStop(1, 'rgba(255,200,120,0)');
  x.fillStyle = sg; x.beginPath(); x.arc(300, 430, 280, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff6d8'; x.beginPath(); x.arc(300, 430, 95, 0, Math.PI * 2); x.fill();
  x.fillStyle = 'rgba(255,235,225,.42)';
  [[560, 300, 170, 46], [700, 360, 130, 36], [450, 240, 120, 30]].forEach(([cx, cy, rx, ry]) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill(); });
  x.fillStyle = '#241c33';
  [[40, 760, 150, 390], [210, 680, 120, 470], [350, 820, 170, 330], [540, 700, 140, 450], [700, 790, 120, 360], [840, 720, 120, 430]].forEach(([bx, by, bw, bh]) => { x.fillRect(bx, by, bw, bh); });
  x.fillStyle = 'rgba(255,214,140,.9)';
  for (let i = 0; i < 46; i++) { const bx = 60 + ((i * 97) % 860), by = 720 + ((i * 53) % 430); x.fillRect(bx, by, 16, 22); }
  x.fillStyle = '#15121f'; x.fillRect(0, 1060, 960, 220);
  [[140, 1130], [330, 1090], [560, 1140], [790, 1100]].forEach(([cx, cy]) => {
    const rg = x.createRadialGradient(cx, cy, 2, cx, cy, 46);
    rg.addColorStop(0, 'rgba(255,230,180,.9)'); rg.addColorStop(1, 'rgba(255,200,120,0)');
    x.fillStyle = rg; x.beginPath(); x.arc(cx, cy, 46, 0, Math.PI * 2); x.fill();
  });
  let n = 0;
  navigator.mediaDevices.getUserMedia = async (constraints) => {
    window.__gm.push(constraints || {});
    const stream = c.captureStream(10);
    window.__lastStream = stream;
    n++;
    x.fillStyle = (n % 2) ? 'rgba(255,255,255,0.001)' : 'rgba(255,255,255,0.002)';
    x.fillRect(0, 0, 1, 1);
    return stream;
  };
})();
"""

SIG_JS = """() => {
  const c = document.getElementById('preview'); const t = document.createElement('canvas'); t.width = 64; t.height = 64;
  const x = t.getContext('2d'); x.clearRect(0, 0, 64, 64); x.drawImage(c, 0, 0, 64, 64);
  const d = x.getImageData(0, 0, 64, 64).data; let h = 0, s = 0, r = 0, g = 0, b = 0, sat = 0;
  for (let i = 0; i < d.length; i += 4) {
    h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) >>> 0;
    s += d[i] + d[i + 1] + d[i + 2]; r += d[i]; g += d[i + 1]; b += d[i + 2];
    sat += Math.abs(d[i] - d[i + 1]) + Math.abs(d[i + 1] - d[i + 2]);
  }
  const n = d.length / 4;
  return { h, mean: +(s / n / 3).toFixed(1), r: +(r / n).toFixed(1), g: +(g / n).toFixed(1), b: +(b / n).toFixed(1), sat: +(sat / n).toFixed(1) };
}"""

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

GEOM_JS = """() => {
  const r = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1), r: +b.right.toFixed(1), b: +b.bottom.toFixed(1), display: cs.display, vis: cs.visibility, pos: cs.position, z: cs.zIndex }; };
  const p = document.getElementById('preview');
  return {
    stage: r('#stage'), vf: r('#vf'), preview: r('#preview'), liveUI: r('#liveUI'),
    close: r('#liveFsClose'), secret: r('#liveSecretSeg'), flip: r('#liveFsFlip'), secretNote: r('#liveSecretNote'),
    mood: r('#liveMoodWrap'), filters: r('#liveFilters'), chips: r('#liveChipRow'),
    album: r('#liveAlbumBtn'), shutter: r('#liveFsShutter'), edit: r('#liveEditBtn'),
    topbar: r('.topbar'), secretBar: r('.secret-bar'), deck: r('.deck'), dock: r('.dock'), foot: r('.foot'),
    bodyClass: document.body.className, bodyOverflow: getComputedStyle(document.body).overflow,
    vfBg: getComputedStyle(document.getElementById('vf')).backgroundColor,
    previewFit: getComputedStyle(p).objectFit, vfRadius: getComputedStyle(document.getElementById('vf')).borderRadius,
    previewTransform: getComputedStyle(p).transform,
    docSW: document.documentElement.scrollWidth, docSH: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight
  };
}"""

CHIPS_JS = """() => Array.from(document.querySelectorAll('#liveChipRow .lfs-chip')).map(b => ({
  text: b.textContent.trim(), art: b.dataset.liveArt === undefined ? null : b.dataset.liveArt,
  film: b.dataset.liveFilm === undefined ? null : b.dataset.liveFilm,
  mode: b.dataset.liveMode === undefined ? null : b.dataset.liveMode,
  active: b.classList.contains('is-active'), checked: b.getAttribute('aria-checked'),
  x: +b.getBoundingClientRect().x.toFixed(1), r: +b.getBoundingClientRect().right.toFixed(1)
}))"""

LIVE_OVERFLOW_JS = """() => {
  const bad = [];
  const check = (sel) => { const el = document.querySelector(sel); if (!el) return; const b = el.getBoundingClientRect();
    if (b.width > 0 && (b.left < -1.5 || b.right > innerWidth + 1.5 || b.top < -1.5 || b.bottom > innerHeight + 1.5)) bad.push(sel + ':' + [b.left, b.top, b.right, b.bottom].map(Math.round).join(',')); };
  ['#liveFsClose', '#liveSecretSeg', '#liveFsFlip', '#liveMoodWrap', '#liveFsShutter', '#liveAlbumBtn', '#liveEditBtn'].forEach(check);
  return { docSW: document.documentElement.scrollWidth, iw: innerWidth, bad };
}"""

SECRET_DUMP_JS = """async () => {
  const open = () => new Promise((res, rej) => { const r = indexedDB.open('retroon-roll'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const db = await open();
  const stores = Array.from(db.objectStoreNames);
  const getAll = (name) => new Promise((res, rej) => { const tx = db.transaction(name, 'readonly'); const q = tx.objectStore(name).getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => rej(q.error); });
  const sec = stores.includes('secret_photos') ? await getAll('secret_photos') : [];
  const photos = stores.includes('photos') ? await getAll('photos') : [];
  db.close();
  return { stores, secCount: sec.length, photosCount: photos.length,
    sec: sec.map(x => ({ dataTag: Object.prototype.toString.call(x.data), dataLen: x.data ? x.data.byteLength || x.data.length || 0 : 0 })) };
}"""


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
      let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2];
      return s / (d.length / 4) / 3 > 30;
    }""", timeout=15000)
    page.wait_for_function("() => { const s = document.getElementById('splash'); return !s || s.hidden; }", timeout=12000)
    page.wait_for_timeout(500)


def new_page(browser, locale='ko-KR', tz='Asia/Seoul', geo=None, grant=True, logs=None, downloads=None, fake=None):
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
    if fake == 'static':
        ctx.add_init_script(FAKE_INIT_SCRIPT)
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


def wait_live(page, timeout=9000):
    page.wait_for_function("""() => {
      const s = window.__RETROON__ && window.__RETROON__.state ? window.__RETROON__.state() : null;
      const v = document.getElementById('video');
      return !!(s && s.live && s.fullscreen && v && v.videoWidth > 0 && v.readyState >= 2);
    }""", timeout=timeout)


def live_chip(page, art=None, film=None, mode=None, wait=420):
    if art is not None:
        sel = f'#liveChipRow .lfs-chip[data-live-art="{art}"]'
    elif film is not None:
        sel = f'#liveChipRow .lfs-chip[data-live-film="{film}"]'
    else:
        sel = f'#liveChipRow .lfs-chip[data-live-mode="{mode}"]'
    page.evaluate("""(sel) => { const b = document.querySelector(sel); if (b && b.scrollIntoView) { try { b.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {} } }""", sel)
    page.wait_for_timeout(120)
    page.locator(sel).tap()
    page.wait_for_timeout(wait)


def set_live_mood(page, v, wait=420):
    page.evaluate("""(v) => { const r = document.getElementById('liveMoodRange'); r.value = String(v); r.dispatchEvent(new Event('input', { bubbles: true })); }""", v)
    page.wait_for_timeout(wait)


def click_art(page, aid):
    page.evaluate("""(aid) => { const b = document.querySelector('#artStrip .achip[data-art="' + aid + '"]'); if (b && b.scrollIntoView) { try { b.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {} } }""", aid)
    page.wait_for_timeout(120)
    page.locator(f'#artStrip .achip[data-art="{aid}"]').tap()
    page.wait_for_timeout(480)


def press_pin(page, digits, settle=True):
    for d in digits:
        page.click(f'#pinPad button[data-pin="{d}"]')
        page.wait_for_timeout(70)
    if settle:
        page.wait_for_timeout(900)


def overflow_ok(page):
    o = page.evaluate("""() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth,
        wide: Array.from(document.querySelectorAll('body *')).filter(e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && (r.right > innerWidth + 1.5 || r.left < -1.5) && !e.closest('.art-strip, .film-strip, .sheet-backdrop, .modal-backdrop, .splash, .splash-photo, .sheet, .toast, .lfs-chips'); }).slice(0, 5).map(e => (e.id || e.className || e.tagName).toString().slice(0, 40)) })""")
    return (o['sw'] <= o['iw'] + 1 and len(o['wide']) == 0), o


def main():
    IS_LIVE = ARG != 'local'
    SUF = 'live' if IS_LIVE else 'local'
    SHOT_LIVE = os.path.join(SHOTDIR, 'lumi_v19_fullscreen_live.png' if IS_LIVE else f'lumi_v19_fullscreen_live_{SUF}.png')
    SHOT_SNOW = os.path.join(SHOTDIR, 'lumi_v19_fullscreen_snow.png' if IS_LIVE else f'lumi_v19_fullscreen_snow_{SUF}.png')
    SHOT_AFTER = os.path.join(SHOTDIR, 'lumi_v19_after_capture.png' if IS_LIVE else f'lumi_v19_after_capture_{SUF}.png')

    # ───────── A) 정적 검사 ─────────
    try:
        code_idx, idx = http_get('index.html')
        code_sw, sw = http_get('sw.js')
        code_app, app = http_get('js/app.js')
        code_css, css = http_get('css/app.css')
        check('A. index·sw·app.js·app.css HTTP 200', all(c == 200 for c in [code_idx, code_sw, code_app, code_css]), f'{code_idx}/{code_sw}/{code_app}/{code_css}')
        if not IS_LIVE:
            check('A. v19 자산 쿼리 — css·app.js·pro-gate·ai-studio·vendor·splash ?v=19 · ?v=18 잔존 0',
                  all(f'{p}?v=19' in idx for p in ['css/app.css', 'js/app.js', 'js/pro-gate.js', 'js/ai-studio.js', 'vendor/qrcode.js', 'assets/splash_cover.jpg']) and '?v=18' not in idx, '')
            check('A. v19 서비스워커 — retroon-shell-v19 · 프리캐시 ?v=19 · v18 잔존 0',
                  'retroon-shell-v19' in sw and 'retroon-shell-v18' not in sw and '?v=18' not in sw and './js/app.js?v=19' in sw and './css/app.css?v=19' in sw, '')
        check('A. index.html — #liveUI 플로팅 마크업(× · 일반/비밀 · ↻ · 감성 슬라이더 · 필터칩 · 앨범 · 셔터 · 편집)',
              all(x in idx for x in ['id="liveUI"', 'id="liveFsClose"', 'id="liveSecretSeg"', 'id="liveNormalBtn"', 'id="liveSecretBtn"', 'id="liveFsFlip"',
                                     'id="liveMoodWrap"', 'id="liveMoodRange"', 'id="liveChipRow"', 'id="liveAlbumBtn"', 'id="liveFsShutter"', 'id="liveEditBtn"', 'id="liveFsFlash"']), '')
        check('A. app.js v19 코드 — is-live-fullscreen · enterFullscreenLive · exitFullscreenLive · LIVE_SCALE_FS · buildLiveChips · liveSelectFilm · liveMoodRange',
              all(k in app for k in ['is-live-fullscreen', 'enterFullscreenLive', 'exitFullscreenLive', 'LIVE_SCALE_FS', 'buildLiveChips', 'liveSelectFilm', 'liveSelectArt', 'liveMoodRange', 'liveSecretBtn', 'capturePending', 'liveFsFlash']), '')
        check('A. app.css v19 — body.is-live-fullscreen 100vw×100dvh · object-fit:cover · .live-ui 플로팅 · .lfs-shutter',
              all(k in css for k in ['body.is-live-fullscreen', '100vw', '100dvh', 'object-fit:cover', '.live-ui', '.lfs-secret', '.lfs-chip', '.lfs-shutter', '.lfs-mood', 'env(safe-area-inset-top)', 'env(safe-area-inset-bottom)']), '')
        check('A. i18n live.* ko/en/ja — 라이브 라벨 3개 언어',
              all(k in app for k in ["'live.secretAria': '일반 · 비밀 모드 전환'", "'live.secretNote': '갤러리 미저장'", "'live.edit': '편집'",
                                     "'live.secretAria': 'Switch between normal and secret mode'", "'live.secretNote': 'Not saved to gallery'", "'live.edit': 'Edit'",
                                     "'live.secretAria': '通常・シークレットモード切替'", "'live.secretNote': 'ギャラリーに保存しない'", "'live.edit': '編集'"]), '')
    except Exception as e:
        check('A. 정적 검사 예외', False, repr(e))

    p = sync_playwright().start()
    browser = p.chromium.launch(args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])

    # ══════════ 1) 메인 — 전체화면 진입·플로팅 UI·필터·촬영·편집·저장 ══════════
    logs = {}
    dls = []
    ctx, page = new_page(browser, geo={'latitude': 37.5665, 'longitude': 126.9780}, logs=logs, downloads=dls, fake='static')
    try:
        page.goto(URL, wait_until='networkidle')
        wait_ready(page)
        s_init = sig(page)
        s0 = st(page)
        g0 = page.evaluate(GEOM_JS)
        check('J. 첫 화면 v18 회귀 — 원본 · 내추럴(filter=none · art=\'\' · raw=true) · 전체화면 아님(liveUI hidden · body 평범)',
              s0['filter'] == 'none' and s0['art'] == '' and s0['raw'] is True and s0['live'] is False and s0['fullscreen'] is False
              and page.evaluate("() => document.getElementById('liveUI').hidden === true") and 'is-live-fullscreen' not in g0['bodyClass'], f"{s0['filter']}/{s0['art']}/raw={s0['raw']} {g0['bodyClass']!r}")

        # ── B) 전체화면 진입 ──
        tap(page, '#cameraBtn')
        wait_live(page)
        page.wait_for_timeout(650)
        s1 = st(page)
        g1 = page.evaluate(GEOM_JS)
        check('B. 카메라 버튼 → 라이브(getUserMedia 가짜 스트림 · videoWidth>0) · body.is-live-fullscreen · #liveUI 표시',
              s1['live'] is True and s1['fullscreen'] is True and 'is-live-fullscreen' in g1['bodyClass']
              and page.evaluate("() => document.getElementById('video').videoWidth") == 960
              and page.evaluate("() => document.getElementById('liveUI').hidden === false"), f"{s1} | {g1['bodyClass']}")
        full = all(abs(g1[k]['x']) <= 1.5 and abs(g1[k]['y']) <= 1.5 and abs(g1[k]['w'] - 390) <= 1.5 and abs(g1[k]['h'] - 844) <= 1.5 for k in ['stage', 'vf', 'preview', 'liveUI'])
        check('B. 전체화면 뷰파인더 — stage·vf·preview·#liveUI 모두 390×844(0,0) 꽉 채움 · position:fixed · 검은 배경',
              full and g1['stage']['pos'] == 'fixed' and g1['vf']['pos'] == 'fixed' and g1['vfBg'] == 'rgb(0, 0, 0)' and g1['vfRadius'] == '0px'
              and g1['bodyOverflow'] == 'hidden' and g1['docSW'] <= 391,
              f"stage={g1['stage']} vf={g1['vf']} preview={g1['preview']} bg={g1['vfBg']} radius={g1['vfRadius']}")
        check('B. 라이브 캔버스 전체화면 — object-fit:cover · 살아있는 캔버스(648×864 = LIVE_SCALE_FS 0.6) · transform 없음',
              g1['previewFit'] == 'cover' and s1['previewW'] == 648 and s1['previewH'] == 864 and g1['previewTransform'] == 'none',
              f"fit={g1['previewFit']} preview={s1['previewW']}×{s1['previewH']} tf={g1['previewTransform']}")
        check('B. 화이트 매거진 헤더·비밀바·도구덱·독·푸터 모두 숨김(display:none)',
              all(g1[k]['display'] == 'none' for k in ['topbar', 'secretBar', 'deck', 'dock', 'foot']),
              ' / '.join(f"{k}={g1[k]['display']}" for k in ['topbar', 'secretBar', 'deck', 'dock', 'foot']))

        # ── C) 상단·하단 플로팅 컨트롤 ──
        top_ok = (g1['close']['display'] != 'none' and g1['flip']['display'] != 'none' and g1['secret']['display'] != 'none'
                  and g1['close']['y'] >= 0 and g1['secret']['y'] >= 0 and g1['flip']['y'] >= 0
                  and g1['close']['r'] < g1['secret']['x'] + 1 and g1['secret']['r'] < g1['flip']['x'] + 1
                  and g1['close']['w'] >= 38 and g1['flip']['w'] >= 38 and g1['secret']['h'] >= 30)
        check('C. 상단 플로팅 — 좌 × · 중앙 일반/비밀 미니 알약 · 우 ↻ (겹침 0 · 화면 안 · 38px+ 터치)',
              top_ok, f"close={g1['close']} secret={g1['secret']} flip={g1['flip']}")
        cs_sh, cs_ls = page.evaluate("""() => { const a=getComputedStyle(document.getElementById('liveFsClose')); const s=getComputedStyle(document.getElementById('liveFsFlip')); return [a.backdropFilter||a.webkitBackdropFilter, s.backgroundColor]; }""")
        check('C. 상단 플로팅 반투명 유리(backdrop blur) · 어두운 반투명 바탕',
              ('blur' in (cs_sh or '')) and 'rgba' in cs_ls, f'backdrop={cs_sh} bg={cs_ls}')
        chips1 = page.evaluate(CHIPS_JS)
        art_chips = [c for c in chips1 if c['art'] is not None]
        mode_chips = [c for c in chips1 if c['mode'] is not None]
        check('C. 하단 미니 필터칩 캐러셀 — 원본·내추럴 + 아트 모드 10종 + 필름 전환 칩(총 12개) · 첫 칩 활성',
              len(chips1) == 12 and len(art_chips) == 11 and len(mode_chips) == 1 and mode_chips[0]['mode'] == 'film'
              and art_chips[0]['art'] == '' and art_chips[0]['active'] is True and art_chips[0]['checked'] == 'true'
              and '원본' in art_chips[0]['text'] and '필름' in mode_chips[0]['text'],
              f'{len(chips1)} chips: ' + ', '.join(c["text"] for c in chips1[:4]) + '…')
        check('C. 하단 필터칩 가로 캐러셀(넘침은 칩 줄 안에서만 스크롤) · 칩 줄이 셔터 위에 배치',
              page.evaluate("() => { const r=document.getElementById('liveChipRow'); return r.scrollWidth > r.clientWidth + 40; }")
              and g1['chips']['b'] <= g1['shutter']['y'] + 1, f"chips b={g1['chips']['b']} shutter y={g1['shutter']['y']}")
        shutter_cx = g1['shutter']['x'] + g1['shutter']['w'] / 2
        ctrl_ok = (abs(shutter_cx - 195) <= 2 and abs(g1['shutter']['w'] - 78) <= 2 and abs(g1['shutter']['h'] - 78) <= 2
                   and g1['album']['x'] < g1['shutter']['x'] and g1['edit']['x'] > g1['shutter']['r']
                   and g1['album']['b'] <= 845 and g1['edit']['b'] <= 845 and g1['shutter']['b'] <= 845)
        check('C. 하단 컨트롤 — 중앙 대형 원형 셔터(78px · 화면 중앙 정렬) · 좌 앨범 · 우 편집 · 화면 안',
              ctrl_ok, f"shutter={g1['shutter']} album={g1['album']} edit={g1['edit']}")
        check('C. 눈·비 감성 슬라이더는 아트 미선택(원본) 상태에선 숨김 · 하단 다크 그라데이션 위 플로팅',
              g1['mood']['display'] == 'none' and page.evaluate("() => getComputedStyle(document.querySelector('.lfs-bottom')).backgroundImage.indexOf('gradient') >= 0"), f"mood={g1['mood']['display']}")
        lov = page.evaluate(LIVE_OVERFLOW_JS)
        check('C. 전체화면 가로 넘침 0 · 플로팅 요소 전부 뷰포트 안',
              lov['docSW'] <= lov['iw'] + 1 and len(lov['bad']) == 0, str(lov))
        page.screenshot(path=SHOT_LIVE)

        # ── D) 전체화면 실시간 필터 ──
        h_raw = sig(page)
        live_chip(page, art='portrait')
        h_art = sig(page)
        chips_p = page.evaluate(CHIPS_JS)
        check('D. 전체화면 라이브 아트(인물) 탭 → 즉시 실시간 픽셀 변화 · active 칩 이동 · state.art=portrait',
              h_art['h'] != h_raw['h'] and st(page)['art'] == 'portrait'
              and any(c['art'] == 'portrait' and c['active'] for c in chips_p) and st(page)['raw'] is False,
              f"{h_raw['h']} → {h_art['h']} (mean {h_raw['mean']}→{h_art['mean']})")
        live_chip(page, art='rainy')
        h_rain = sig(page)
        g_rain = page.evaluate(GEOM_JS)
        check('D. 비 감성 아트 탭 → 픽셀 변화 + 슬림 반투명 0~100% 슬라이더 바로 표시(45%)',
              h_rain['h'] != h_art['h'] and st(page)['art'] == 'rainy' and g_rain['mood']['display'] != 'none'
              and page.evaluate("() => document.getElementById('liveMoodVal').textContent") == '45%'
              and abs((g_rain['mood']['x'] + g_rain['mood']['w'] / 2) - 195) <= 2,
              f"{h_art['h']} → {h_rain['h']} mood={g_rain['mood']}")
        set_live_mood(page, 0)
        h_m0 = sig(page)
        set_live_mood(page, 100)
        h_m100 = sig(page)
        mood_ui = page.evaluate("""() => ({ val: document.getElementById('liveMoodVal').textContent, main: document.getElementById('artMoodVal').textContent,
            mainRange: document.getElementById('artMoodRange').value, fill: document.getElementById('liveMoodRange').style.getPropertyValue('--fill'),
            bg: getComputedStyle(document.getElementById('liveMoodWrap')).backgroundColor })""")
        check('D. 비 감성 슬라이더 0% ↔ 100% → 실시간 캔버스 픽셀 해시 변화 · 값/필 동기화 · 반투명 배경',
              h_m0['h'] != h_m100['h'] and mood_ui['val'] == '100%' and mood_ui['main'] == '100%' and mood_ui['mainRange'] == '100'
              and mood_ui['fill'] == '100.0%' and 'rgba' in mood_ui['bg'],
              f"{h_m0['h']} → {h_m100['h']} ui={mood_ui}")
        live_chip(page, art='snow')
        page.wait_for_timeout(350)
        g_snow = page.evaluate(GEOM_JS)
        s_snow = st(page)
        check('D. 눈 감성 아트 탭 → state.art=snow · 슬라이더 표시(직전 값 유지) · 픽셀 변화',
              s_snow['art'] == 'snow' and g_snow['mood']['display'] != 'none' and s_snow['raw'] is False
              and page.evaluate("() => document.getElementById('liveMoodVal').textContent") == '45%', f"{s_snow['art']} / {g_snow['mood']}")
        set_live_mood(page, 70)
        live_chip(page, art='cafe')
        hidden_after_cafe = page.evaluate("() => document.getElementById('liveMoodWrap').hidden")
        live_chip(page, art='snow')
        kept = page.evaluate("() => document.getElementById('liveMoodVal').textContent")
        check('D. 아트를 바꾸면 슬라이더 숨김 · 눈 감성으로 돌아오면 이전 세기(70%) 기억',
              hidden_after_cafe is True and kept == '70%', f'hidden={hidden_after_cafe} kept={kept}')
        set_live_mood(page, 45)
        page.wait_for_timeout(250)
        h_snow = sig(page)
        page.screenshot(path=SHOT_SNOW)
        check('D. 눈 감성 전체화면 스크린샷 저장', os.path.exists(SHOT_SNOW), SHOT_SNOW)

        # 필름 전환 칩 → 필름 10종 즉시 적용
        live_chip(page, mode='film', wait=350)
        chips_f = page.evaluate(CHIPS_JS)
        film_chips = [c for c in chips_f if c['film'] is not None]
        back_chips = [c for c in chips_f if c['mode'] == 'art']
        check('D. 필름 전환 칩 → 필름 10종 + 아트 복귀 칩으로 교체 · 슬라이더 숨김',
              len(film_chips) == 10 and len(back_chips) == 1 and back_chips[0]['text'].strip() != ''
              and page.evaluate("() => document.getElementById('liveMoodWrap').hidden") is True
              and film_chips[0]['text'] == '98 디카' and film_chips[4]['text'] == '흑백 400', f'{len(film_chips)} films + {back_chips}')
        live_chip(page, film='bw400')
        h_bw = sig(page)
        s_bw = st(page)
        chips_bw = page.evaluate(CHIPS_JS)
        check('D. 전체화면에서 필름(흑백 400) 탭 → 즉시 실시간 픽셀 변화 · 무채색 전환 · state.filter=bw400 · art=\'\'',
              h_bw['h'] != h_snow['h'] and s_bw['filter'] == 'bw400' and s_bw['art'] == ''
              and any(c['film'] == 'bw400' and c['active'] for c in chips_bw)
              and h_bw['sat'] < h_snow['sat'] * 0.35,
              f"{h_snow['h']} → {h_bw['h']} sat {h_snow['sat']}→{h_bw['sat']}")
        live_chip(page, mode='art', wait=350)
        chips_back = page.evaluate(CHIPS_JS)
        check('D. 아트 복귀 칩 → 원본·내추럴 + 아트 10종 + 필름 전환 칩 복원',
              len(chips_back) == 12 and any(c['mode'] == 'film' for c in chips_back), f'{len(chips_back)} chips')
        live_chip(page, art='')
        h_orig = sig(page)
        s_orig = st(page)
        check('D. 라이브에서 ‘원본 · 내추럴’ 탭 → 무보정 원본 복귀(filter=none · art=\'\' · raw=true · 해시 == 라이브 첫 원본)',
              h_orig['h'] == h_raw['h'] and s_orig['filter'] == 'none' and s_orig['art'] == '' and s_orig['raw'] is True,
              f"{h_bw['h']} → {h_orig['h']} (live raw {h_raw['h']})")

        # ── E) 셔터 촬영 → 화이트 매거진 편집 화면 복귀 → 편집 → 저장 ──
        live_chip(page, art='snow', wait=380)
        h_snow2 = sig(page)
        page.evaluate("""() => { window.__flashSeen = false; const el = document.getElementById('liveFsFlash');
            const mo = new MutationObserver(() => { if (el.classList.contains('go')) window.__flashSeen = true; });
            mo.observe(el, { attributes: true, attributeFilter: ['class'] }); window.__flashMO = mo; }""")
        dls_before = len(dls)
        tap(page, '#liveFsShutter')
        page.wait_for_function("() => { const s = window.__RETROON__.state(); return !s.live && !s.fullscreen && s.source === 'captured'; }", timeout=8000)
        page.wait_for_timeout(650)
        s_cap = st(page)
        g_cap = page.evaluate(GEOM_JS)
        flash_seen = page.evaluate("() => window.__flashSeen")
        tracks = page.evaluate("() => window.__lastStream.getVideoTracks().map(t => t.readyState)")
        check('E. 셔터 → 화이트 플래시(.go) + 셔터음 재생 · 전체화면 자동 종료 · 화이트 매거진 편집 화면 복귀',
              flash_seen is True and s_cap['live'] is False and s_cap['fullscreen'] is False and 'is-live-fullscreen' not in g_cap['bodyClass']
              and page.evaluate("() => document.getElementById('liveUI').hidden === true")
              and all(g_cap[k]['display'] != 'none' for k in ['topbar', 'deck', 'dock']) and g_cap['stage']['pos'] != 'fixed'
              and g_cap['vf']['w'] < 380 and g_cap['vf']['h'] < 780,
              f"flash={flash_seen} stage={g_cap['stage']} vf={g_cap['vf']}")
        check('E. 프레임 캡처 1080×1440 · 스트림 완전 정지(track ended · srcObject null) · source=captured · 라벨 "방금 찍은 사진"',
              s_cap['sourceDims'] == [1080, 1440] and tracks == ['ended']
              and page.evaluate("() => document.getElementById('video').srcObject === null")
              and page.inner_text('#sourceLabel').strip() == '방금 찍은 사진' and dls_before == len(dls),
              f"dims={s_cap['sourceDims']} tracks={tracks} label={page.inner_text('#sourceLabel').strip()} dls+{len(dls)-dls_before}")
        h_snow_ed = sig(page)
        page.screenshot(path=SHOT_AFTER)
        check('E. 촬영 직후 스크린샷 저장', os.path.exists(SHOT_AFTER), SHOT_AFTER)

        # 편집 화면에서도 방금 찍은 사진에 눈 감성이 적용되어 있는지 — 원본으로 되돌렸다가 다시 눈 감성
        click_art(page, '')
        h_raw_ed = sig(page)
        click_art(page, 'snow')
        h_snow_ed2 = sig(page)
        check('E. 촬영 직후 편집 화면 — 선택했던 눈 감성 아트가 그대로 적용된 방금 찍은 사진 · 원본 비교 OFF',
              s_cap['source'] == 'captured' and s_cap['art'] == 'snow' and s_cap['compare'] is False
              and h_snow_ed['h'] != h_raw_ed['h'] and h_snow_ed2['h'] != h_raw_ed['h'],
              f"art={s_cap['art']} compare={s_cap['compare']} snow={h_snow_ed['h']} raw={h_raw_ed['h']} again={h_snow_ed2['h']}")

        # 편집 화면에서 아트 변경 → 저장
        h_cap0 = sig(page)
        click_art(page, 'rainy')
        h_cap1 = sig(page)
        check('E. 복귀한 편집 화면에서 아트(비 감성) 변경 → 즉시 픽셀 변화 · compare 고착 없음',
              h_cap1['h'] != h_cap0['h'] and st(page)['art'] == 'rainy' and st(page)['compare'] is False,
              f"{h_cap0['h']} → {h_cap1['h']}")
        tap(page, '#shutterBtn')
        page.wait_for_function("() => document.getElementById('savedBackdrop') && !document.getElementById('savedBackdrop').hidden", timeout=12000)
        page.wait_for_timeout(400)
        saved_meta = page.inner_text('#savedMeta')
        toast_txt = page.inner_text('#toast')
        check('E. 편집한 사진 저장 → 다운로드 1건(lumi_*.jpg) · 저장 모달 1080×1440 · 토스트 저장 완료',
              len(dls) == dls_before + 1 and dls[-1].startswith('lumi_') and dls[-1].endswith('.jpg')
              and '1080×1440' in saved_meta and 'JPG' in saved_meta and '저장했어요' in toast_txt,
              f"dl={dls[-1] if dls else None} meta={saved_meta} toast={toast_txt[:60]}")
        page.locator('#savedClose').tap()
        page.wait_for_timeout(350)
        idb0 = page.evaluate(SECRET_DUMP_JS)
        check('E. 일반 저장 → 필름롤(IndexedDB photos)에 1장 담김', idb0['photosCount'] == 1, f"{idb0['photosCount']}장")
        check('E. 편집 화면 390×844 넘침 0', overflow_ok(page)[0], overflow_ok(page)[1])

        # 실제 편집 화면에서 다시 카메라 → 전체화면 재진입 → × 닫기
        tap(page, '#cameraBtn')
        wait_live(page)
        page.wait_for_timeout(400)
        reopened = st(page)['fullscreen'] is True
        tap(page, '#liveFsClose')
        page.wait_for_function("() => { const s = window.__RETROON__.state(); return !s.live && !s.fullscreen; }", timeout=6000)
        page.wait_for_timeout(450)
        gx = page.evaluate(GEOM_JS)
        tx = page.evaluate("() => window.__lastStream.getVideoTracks().map(t => t.readyState)")
        check('F. 편집 화면 → 카메라 재진입(전체화면) → × 닫기 → 전체화면 종료 · 스트림 정지 · 화이트 편집 화면 유지',
              reopened and st(page)['live'] is False and 'is-live-fullscreen' not in gx['bodyClass'] and tx == ['ended']
              and page.evaluate("() => document.getElementById('liveUI').hidden === true") and gx['deck']['display'] != 'none'
              and page.inner_text('#sourceLabel').strip() == '방금 찍은 사진',
              f"reopened={reopened} tracks={tx} deck={gx['deck']['display']}")

        check('A. 콘솔 에러 0 · pageerror 0 · 4xx/5xx 0', not logs.get('console') and not logs.get('pageerror') and not logs.get('bad'),
              f"console={logs.get('console', [])[:3]} pageerror={logs.get('pageerror', [])[:2]} bad={logs.get('bad', [])[:3]}")

        # ── J) 새로고침 → v18 첫 화면 원본 유지 ──
        page.reload(wait_until='networkidle')
        wait_ready(page)
        sr = st(page)
        check('J. 촬영·저장·아트 사용 뒤 새로고침 → 다시 깨끗한 원본 · 내추럴(무보정 원본 · 전체화면 아님)',
              sr['filter'] == 'none' and sr['art'] == '' and sr['raw'] is True and sr['live'] is False and sr['fullscreen'] is False
              and sig(page)['h'] == s_init['h'], f"{sr['filter']}/{sr['art']}/raw={sr['raw']}")
    except Exception as e:
        check('B~J 검증 예외', False, repr(e))
    ctx.close()

    # ══════════ 2) 전/후면 전환 · 앨범 · visibilitychange · pagehide ══════════
    logs2 = {}
    ctx2, p2 = new_page(browser, geo={'latitude': 37.5665, 'longitude': 126.9780}, logs=logs2, fake='static')
    try:
        p2.goto(URL, wait_until='networkidle')
        wait_ready(p2)
        h_base = sig(p2)
        tap(p2, '#cameraBtn')
        wait_live(p2)
        p2.wait_for_timeout(500)
        h_live0 = sig(p2)
        tap(p2, '#liveFsFlip')
        p2.wait_for_function("() => { const s = window.__RETROON__.state(); const v = document.getElementById('video'); return s.facing === 'user' && s.live && s.fullscreen && v.videoWidth > 0 && v.readyState >= 2; }", timeout=9000)
        p2.wait_for_timeout(700)
        gm = p2.evaluate("() => window.__gm.map(c => (c.video && c.video.facingMode) || null)")
        h_user = sig(p2)
        g_flip = p2.evaluate(GEOM_JS)
        check('F. 전체화면에서 ↻ 전면 전환 → facing=user · getUserMedia facingMode:user 재요청 · 전체화면 유지 · 전면 거울 반전(픽셀 변화)',
              st(p2)['facing'] == 'user' and st(p2)['fullscreen'] is True and any(x == 'user' for x in gm)
              and g_flip['preview']['w'] == 390 and h_user['h'] != h_live0['h'],
              f"gm={gm} {h_live0['h']}→{h_user['h']} vf={g_flip['vf']}")
        tap(p2, '#liveFsFlip')
        p2.wait_for_function("() => { const s = window.__RETROON__.state(); const v = document.getElementById('video'); return s.facing === 'environment' && s.live && s.fullscreen && v.videoWidth > 0 && v.readyState >= 2; }", timeout=9000)
        p2.wait_for_timeout(700)
        h_back = sig(p2)
        check('F. 다시 ↻ 후면 복귀 → facing=environment · 거울 해제 픽셀 원복',
              st(p2)['facing'] == 'environment' and h_back['h'] == h_live0['h'], f"{h_user['h']}→{h_back['h']} (base {h_live0['h']})")

        # 앨범 버튼 — 전체화면에서 파일 선택기 → 사진 불러오면 전체화면 종료 + 앨범 소스
        try:
            with p2.expect_file_chooser(timeout=5000) as fci:
                tap(p2, '#liveAlbumBtn')
            fc = fci.value
            fc.set_files('/workspace/retroon/assets/samples/daily-walk.jpg')
            p2.wait_for_function("() => window.__RETROON__.state().source === 'album'", timeout=12000)
            p2.wait_for_timeout(650)
            s_alb = st(p2)
            g_alb = p2.evaluate(GEOM_JS)
            alb_tracks = p2.evaluate("() => window.__lastStream.getVideoTracks().map(t => t.readyState)")
            check('F. 전체화면 앨범 버튼 → 앨범 사진 불러오기 → 스트림 정지 · 전체화면 종료 · 편집 화면(앨범에서 고른 사진)',
                  s_alb['live'] is False and s_alb['fullscreen'] is False and alb_tracks == ['ended'] and s_alb['source'] == 'album'
                  and 'is-live-fullscreen' not in g_alb['bodyClass'] and p2.inner_text('#sourceLabel').strip() == '앨범에서 고른 사진',
                  f"{s_alb['source']} tracks={alb_tracks} label={p2.inner_text('#sourceLabel').strip()}")
        except Exception as e:
            check('F. 전체화면 앨범 버튼 → 앨범 사진 불러오기', False, repr(e))

        # visibilitychange
        tap(p2, '#cameraBtn')
        wait_live(p2)
        p2.wait_for_timeout(300)
        p2.evaluate("""() => { try { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); } catch (e) {} document.dispatchEvent(new Event('visibilitychange')); }""")
        p2.wait_for_timeout(450)
        vis_state = st(p2)
        vis_tracks = p2.evaluate("() => window.__lastStream.getVideoTracks().map(t => t.readyState)")
        vis_body = p2.evaluate("() => document.body.className")
        check('F. 전체화면 라이브 중 visibilitychange(백그라운드) → 스트림 해제 · 전체화면 종료 · liveUI 숨김',
              vis_state['live'] is False and vis_state['fullscreen'] is False and vis_tracks == ['ended']
              and 'is-live-fullscreen' not in vis_body and p2.evaluate("() => document.getElementById('video').srcObject === null")
              and p2.evaluate("() => document.getElementById('liveUI').hidden === true"),
              f"{vis_state} tracks={vis_tracks} body={vis_body!r}")
        p2.evaluate("""() => { try { delete document.hidden; } catch (e) { try { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); } catch (e2) {} } document.dispatchEvent(new Event('visibilitychange')); }""")
        p2.wait_for_timeout(250)

        # pagehide
        tap(p2, '#cameraBtn')
        wait_live(p2)
        p2.wait_for_timeout(300)
        p2.evaluate("() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }))")
        p2.wait_for_timeout(400)
        ph_state = st(p2)
        ph_tracks = p2.evaluate("() => window.__lastStream.getVideoTracks().map(t => t.readyState)")
        check('F. pagehide → 카메라 스트림 즉시 정지 · 전체화면 종료',
              ph_state['live'] is False and ph_state['fullscreen'] is False and ph_tracks == ['ended'], f"{ph_state} tracks={ph_tracks}")
        check('F. 전환·앨범·닫기 경로 콘솔/페이지 에러 0 · 4xx/5xx 0',
              not logs2.get('console') and not logs2.get('pageerror') and not logs2.get('bad'),
              f"console={logs2.get('console', [])[:3]} pageerror={logs2.get('pageerror', [])[:2]} bad={logs2.get('bad', [])[:3]}")
    except Exception as e:
        check('F. 전환/닫기 검증 예외', False, repr(e))
    ctx2.close()

    # ══════════ 3) 비밀저장소 — 전체화면 비밀 알약 → PIN → 전체화면 촬영 → 저장(다운로드 0) ══════════
    logs3 = {}
    dls3 = []
    ctx3, p3 = new_page(browser, geo={'latitude': 37.5665, 'longitude': 126.9780}, logs=logs3, downloads=dls3, fake='static')
    try:
        p3.goto(URL, wait_until='networkidle')
        wait_ready(p3)
        tap(p3, '#cameraBtn')
        wait_live(p3)
        p3.wait_for_timeout(450)
        tap(p3, '#liveSecretBtn')
        p3.wait_for_timeout(500)
        pin_open = p3.evaluate("() => !document.getElementById('pinBackdrop').hidden")
        pin_on_top = p3.evaluate("""() => { const r = document.querySelector('#pinBackdrop .pin-panel, #pinBackdrop .pin-card, #pinBackdrop [role=dialog]') || document.querySelector('#pinBackdrop > *'); if (!r) return false; const b = r.getBoundingClientRect(); const el = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!(el && el.closest('#pinBackdrop')); }""")
        check('G. 전체화면 상단 비밀 알약 탭 → PIN 만들기 모달이 전체화면 위에 열림(z-index)',
              pin_open and pin_on_top and st(p3)['fullscreen'] is True, f'pin={pin_open} ontop={pin_on_top}')
        press_pin(p3, ['1', '2', '3', '4'], settle=False)
        press_pin(p3, ['1', '2', '3', '4'], settle=False)
        p3.wait_for_function("() => document.getElementById('pinBackdrop').hidden", timeout=10000)
        p3.wait_for_timeout(650)
        sec_ui = p3.evaluate("""() => { const ui = document.getElementById('liveUI'); const sb = document.getElementById('liveSecretBtn'); const note = document.getElementById('liveSecretNote');
            const lock = document.querySelector('.lfs-shutter-lock'); const seg = document.getElementById('liveSecretSeg');
            return { enabled: window.__RETROON__.secret().enabled, unlocked: window.__RETROON__.secret().unlocked, hasPin: window.__RETROON__.secret().hasPin,
              isSecret: ui.classList.contains('is-secret'), btnActive: sb.classList.contains('is-active'), checked: sb.getAttribute('aria-checked'),
              normalActive: document.getElementById('liveNormalBtn').classList.contains('is-active'), noteHidden: note.hidden, noteText: note.textContent.trim(),
              lockDisplay: getComputedStyle(lock).display, segShadow: getComputedStyle(seg).boxShadow, appSecretOn: document.getElementById('app').classList.contains('secret-on'),
              live: window.__RETROON__.state().live, fullscreen: window.__RETROON__.state().fullscreen }; }""")
        check('G. PIN 설정 완료 → 비밀저장소 ON · 전체화면 미니 알약 인디고 글로우 · 🔒 갤러리 미저장 · 셔터 인디고/자물쇠',
              sec_ui['enabled'] and sec_ui['unlocked'] and sec_ui['hasPin'] and sec_ui['isSecret'] and sec_ui['btnActive'] and sec_ui['checked'] == 'true'
              and sec_ui['normalActive'] is False and sec_ui['noteHidden'] is False and '갤러리 미저장' in sec_ui['noteText']
              and sec_ui['lockDisplay'] != 'none' and sec_ui['segShadow'] != 'none' and sec_ui['appSecretOn'] and sec_ui['fullscreen'],
              f"{sec_ui}")
        p3.screenshot(path=os.path.join(SHOTDIR, ('lumi_v19_fullscreen_secret.png' if IS_LIVE else f'lumi_v19_fullscreen_secret_{SUF}.png')))

        # 전체화면 비밀 라이브 촬영 → 저장
        live_chip(p3, art='night', wait=380)
        tap(p3, '#liveFsShutter')
        p3.wait_for_function("() => { const s = window.__RETROON__.state(); return !s.live && !s.fullscreen && s.source === 'captured'; }", timeout=8000)
        p3.wait_for_timeout(650)
        sec_after = p3.evaluate("() => ({ enabled: window.__RETROON__.secret().enabled, art: window.__RETROON__.state().art, source: window.__RETROON__.state().source })")
        p3.evaluate("() => { document.getElementById('toast').textContent = ''; }")
        tap(p3, '#shutterBtn')
        p3.wait_for_function("() => document.getElementById('toast').textContent.indexOf('비밀 폴더에 저장했어요') >= 0", timeout=20000)
        p3.wait_for_timeout(600)
        idb = p3.evaluate(SECRET_DUMP_JS)
        check('G. 비밀 ON 전체화면 촬영 → 편집 복귀(비밀 유지) → 저장 → 다운로드 0건 · secret_photos 1장 AES-GCM 암호문 · 일반 필름롤 0장',
              sec_after['enabled'] is True and sec_after['source'] == 'captured' and sec_after['art'] == 'night' and len(dls3) == 0
              and idb['secCount'] == 1 and all(x['dataTag'] == '[object ArrayBuffer]' and x['dataLen'] > 1000 for x in idb['sec'])
              and idb['photosCount'] == 0,
              f"dls={dls3} sec={idb['secCount']} photos={idb['photosCount']} {idb['sec'][:1]}")
        tap(p3, '#modeNormalBtn')
        p3.wait_for_timeout(350)
        check('G. 비밀 모드 끄기 → 일반 모드 복귀 · 콘솔/페이지 에러 0',
              p3.evaluate("() => window.__RETROON__.secret().enabled") is False and not logs3.get('console') and not logs3.get('pageerror') and not logs3.get('bad'),
              f"console={logs3.get('console', [])[:2]} pageerror={logs3.get('pageerror', [])[:2]} bad={logs3.get('bad', [])[:2]}")
    except Exception as e:
        check('G. 비밀저장소 검증 예외', False, repr(e))
    ctx3.close()

    # ══════════ 4) EN / JA — 전체화면 라이브 한글 0 ══════════
    for code, loc, tz, geo in [('en', 'en-US', 'America/New_York', {'latitude': 40.7128, 'longitude': -74.0060}),
                                ('ja', 'ja-JP', 'Asia/Tokyo', {'latitude': 35.6812, 'longitude': 139.7671})]:
        lg = {}
        ctxg, pg = new_page(browser, locale=loc, tz=tz, geo=geo, logs=lg, fake='static')
        try:
            pg.goto(URL + f'?lang={code}', wait_until='networkidle')
            wait_ready(pg)
            tap(pg, '#cameraBtn')
            wait_live(pg)
            pg.wait_for_timeout(600)
            tg = pg.evaluate(COLLECT_JS)
            kg = KOREAN_RE.findall(tg['text'] + '\n' + tg['attrs'])
            chips_g = pg.evaluate(CHIPS_JS)
            norm_txt = pg.inner_text('#liveNormalBtn').strip()
            secret_txt = pg.inner_text('#liveSecretBtn').strip()
            edit_txt = pg.inner_text('#liveEditBtn').strip()
            album_txt = pg.inner_text('#liveAlbumBtn').strip()
            exp_norm = 'Normal' if code == 'en' else '通常'
            exp_edit = 'Edit' if code == 'en' else '編集'
            exp_orig = 'Original' if code == 'en' else 'オリジナル'
            check(f'I[{code.upper()}]. 전체화면 라이브 잔존 한글 0 (텍스트·aria/alt 포함) · 원본 칩 "{exp_orig}" · 라벨 번역(일반/비밀/편집/앨범)',
                  len(kg) == 0 and chips_g[0]['text'] == '◯' + exp_orig and norm_txt.endswith(exp_norm) and edit_txt.endswith(exp_edit) and album_txt.endswith('Album' if code == 'en' else 'アルバム'),
                  f'korean={kg[:8]} chips0="{chips_g[0]["text"]}" normal="{norm_txt}" secret="{secret_txt}" edit="{edit_txt}" album="{album_txt}"')
            live_chip(pg, art='snow')
            tg2 = pg.evaluate(COLLECT_JS)
            kg2 = KOREAN_RE.findall(tg2['text'] + '\n' + tg2['attrs'])
            check(f'I[{code.upper()}]. 눈 감성 슬라이더 표시(전체화면) · 한글 0 · 가로 넘침 0',
                  pg.evaluate("() => document.getElementById('liveMoodWrap').hidden") is False and len(kg2) == 0 and overflow_ok(pg)[0],
                  f'korean={kg2[:6]} overflow={overflow_ok(pg)[1]}')
            pg.screenshot(path=os.path.join(SHOTDIR, f'lumi_v19_fullscreen_{code}_{SUF}.png'))
            check(f'I[{code.upper()}]. 콘솔/페이지 에러 0 · 4xx/5xx 0', not lg.get('console') and not lg.get('pageerror') and not lg.get('bad'),
                  f"console={lg.get('console', [])[:2]} pageerror={lg.get('pageerror', [])[:2]} bad={lg.get('bad', [])[:2]}")
        except Exception as e:
            check(f'I[{code.upper()}] 검증 예외', False, repr(e))
        ctxg.close()

    browser.close()

    # ══════════ 5) getUserMedia 실패 → 기기 기본 카메라 폴백 (전체화면 진입 안 함) ══════════
    try:
        b2 = p.chromium.launch()   # 가짜 장치 없음 → getUserMedia 실패
        lg2 = {}
        c3, pg2 = new_page(b2, geo={'latitude': 37.5665, 'longitude': 126.9780}, logs=lg2)
        pg2.goto(URL, wait_until='networkidle')
        wait_ready(pg2)
        chooser_opened = {'v': False}
        try:
            with pg2.expect_file_chooser(timeout=6000) as fc_info:
                tap(pg2, '#cameraBtn')
            fc = fc_info.value
            chooser_opened['v'] = True
            pg2.wait_for_timeout(450)
            toast_txt = pg2.inner_text('#toast')
            fb = pg2.evaluate("() => ({ st: window.__RETROON__.state(), liveUIHidden: document.getElementById('liveUI').hidden, body: document.body.className })")
            check('H. getUserMedia 불가 → 안내 토스트 + <input capture> 기기 기본 카메라 열림 · 전체화면 미진입(live=false · liveUI hidden · body 평범)',
                  ('기본 카메라' in toast_txt) and fb['st']['live'] is False and fb['st']['fullscreen'] is False and fb['liveUIHidden'] is True
                  and 'is-live-fullscreen' not in fb['body'],
                  f'toast="{toast_txt}" state={fb}')
            fc.set_files('/workspace/retroon/assets/samples/sunset-beach.jpg')
            pg2.wait_for_function("() => window.__RETROON__.state().source === 'album'", timeout=12000)
            pg2.wait_for_timeout(500)
            check('H. 폴백으로 고른 사진 → 편집 화면에 정상 표시 · 전체화면 아님',
                  pg2.inner_text('#sourceLabel').strip() == '방금 찍은 사진' and pg2.evaluate("() => window.__RETROON__.state().fullscreen") is False,
                  pg2.inner_text('#sourceLabel').strip())
        except Exception as inner:
            if not chooser_opened['v']:
                check('H. getUserMedia 불가 → 기기 기본 카메라 폴백', False, f'file chooser 안 열림: {inner!r}; toast="{pg2.inner_text("#toast")}"')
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
        for f in fails:
            print(' -', f['name'], '|', f['detail'][:260])
    sys.exit(0 if passed == total else 1)


if __name__ == '__main__':
    main()
