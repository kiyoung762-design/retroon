#!/usr/bin/env python3
"""루미(LUMI) v16 검증 — 화이트 매거진 리디자인 + 🔒 비밀저장소(무료 3장 + PRO 준비 중) · 📍 GPS 국가 자동 전환 · ✨ AI 스튜디오 · PRO 안내 (Playwright · 390×844).

    python3 tools/verify_secret.py local                     # /workspace/retroon 를 로컬 서버로 띄워 검증
    python3 tools/verify_secret.py https://kiyoung762-design.github.io/retroon/ /workspace/downloads

검증 항목
A. 정적: index.html ?v=16 · sw.js retroon-shell-v16 · 화이트 매거진 테마 · 브랜드 루미(LUMI) · privacy.html 3개국어
B. 첫 화면(화이트 매거진): 1줄 헤더 + 뷰파인더 + 🔓 일반/🔒 비밀 세그먼트 + 4탭(아트 기본·필름·보정·AI) · 날짜·워터마크 기본 OFF · 필름 탭 전환 · 보정 인라인 시트 · 390×844 · 넘침 0
C. PIN 설정(4자리+확인 · 처음 안내 "지우기 전에 먼저 PIN을 풀고 갤러리로 내보내세요") → 비밀저장소 ON · 배지
D. 비밀 모드 저장: 다운로드 0건 · 필름롤 미노출 · IndexedDB secret_photos 암호문(ArrayBuffer)만 · PIN 평문 없음
E. 새로고침 자동 잠금 · 잘못된 PIN 거부 · 올바른 PIN → 복호화 썸네일 · 비밀 폴더 경고 문구
F. 갤러리 내보내기: 복사만 / 내보내고 비밀 폴더에서 삭제 · 전체 갤러리로 내보내기(진행률·완료·원본 삭제 선택) · 필름롤 이동 · 영구 삭제 · PIN 변경 · 전체 비우기 · 잊음 초기화
F2. 🔒 비밀 폴더 무료 체험 3장 → 4번째 저장 시 "🔒 PRO로 무제한 잠금 해제 (준비 중)" 모달 · 저장 안 됨(3장 유지) · 기존 사진 열람·내보내기·삭제는 무료
G. ✨ AI 스튜디오: 툴 버튼 → 4종 카드(PRO 준비 중 · 예상 크레딧 · 전/후 설명) → 상세 모달(사진 선택 미리보기 · 알림 받기 · PRO 요금제 보기)
   · 4번 카드 인기 변환 스타일 프리셋 5종(홍콩 느와르·애니/만화·빈티지 잡지·3D 피규어·흑백 시네마) · 가짜 AI 결과 0건(run → not-ready)
G2. PRO 요금제 안내 모달: 월 2,900원 / 연 29,000원 · "출시 예정 · 현재 실제 결제되지 않음" · 혜택 3종 · 가짜 결제 0(requestCheckout → not-ready · 결제 입력칸 0)
H. 📍 GPS 국가 자동 전환: 서울→ko "📍 현위치 한국" · 도쿄→ja "📍 現在地 日本" · 뉴욕→en "📍 Location US"
   · 런던(글로벌)→"📍 Location Global" · 위치 거부 → 타임존 폴백 · 수동 언어 우선(점선 배지·툴팁) · 배지 탭 복귀 · 오프라인 경계 · 외부 API 요청 0
I. 콘솔 오류 0 · pageerror 0 · 4xx/5xx 0 · EN/JA 잔존 한글 0
스크린샷: veil_v16_home.png · veil_v16_secret.png · veil_v16_art_rain.png · veil_v16_film_tab.png · veil_v16_ai.png · retroon_secret_home.png · retroon_secret_vault.png · retroon_pro_modal.png · retroon_geo_seoul/tokyo/ny.png
"""
import sys, os, re, time, json, threading, http.server, socketserver, functools, urllib.request
from playwright.sync_api import sync_playwright

ARG = sys.argv[1] if len(sys.argv) > 1 else 'local'
SHOTDIR = sys.argv[2] if len(sys.argv) > 2 else '/workspace/downloads'
os.makedirs(SHOTDIR, exist_ok=True)
SAMPLE_IMG = '/workspace/retroon/assets/samples/cafe-latte.jpg'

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
    URL = ARG
    if not URL.endswith('/'):
        URL += '/'

results = []


def check(name, ok, detail=''):
    results.append({'name': name, 'ok': bool(ok), 'detail': str(detail)})
    print(('PASS ' if ok else 'FAIL ') + name + ((' — ' + str(detail)) if detail else ''))


def http_get(path):
    r = urllib.request.urlopen(URL + path, timeout=30)
    return r.status, r.read().decode('utf-8', 'replace')


LOCALE = {'ko': 'ko-KR', 'en': 'en-US', 'ja': 'ja-JP'}
GEO = {
    'seoul': {'latitude': 37.5665, 'longitude': 126.9780},
    'tokyo': {'latitude': 35.6812, 'longitude': 139.7671},
    'ny': {'latitude': 40.7128, 'longitude': -74.0060},
    'london': {'latitude': 51.5074, 'longitude': -0.1278},
}
KOREAN_RE = re.compile(r'[\uac00-\ud7a3\u1100-\u11ff\u3130-\u318f]')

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



SIG_JS = """() => { const c = document.getElementById('preview'); const t = document.createElement('canvas'); t.width = 48; t.height = 48; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 48, 48); const d = x.getImageData(0, 0, 48, 48).data; let h = 0, s = 0; for (let i = 0; i < d.length; i += 4) { h = (h * 31 + d[i] + d[i+1] * 3 + d[i+2] * 7) >>> 0; s += d[i] + d[i+1] + d[i+2]; } return {h, mean: +(s / (d.length / 4) / 3).toFixed(1)}; }"""


def sig(page):
    return page.evaluate(SIG_JS)


def wait_ready(page):
    page.wait_for_function("""() => {
      const c = document.getElementById('preview');
      if (!c || c.width < 300) return false;
      const t = document.createElement('canvas'); t.width = 8; t.height = 8;
      const x = t.getContext('2d'); x.drawImage(c, 0, 0, 8, 8);
      const d = x.getImageData(0, 0, 8, 8).data;
      let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i+1] + d[i+2];
      return s / (d.length / 4) / 3 > 45;
    }""", timeout=15000)
    page.wait_for_function("() => { const s = document.getElementById('splash'); return !s || s.hidden; }", timeout=12000)
    page.wait_for_timeout(500)


def new_ctx(browser, locale='ko-KR', tz='Asia/Seoul', geo=None, grant=False, logs=None, downloads=None):
    kw = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale=locale, timezone_id=tz, accept_downloads=True)
    if geo:
        kw['geolocation'] = geo
    if grant:
        kw['permissions'] = ['geolocation']
    ctx = browser.new_context(**kw)
    page = ctx.new_page()
    if logs is not None:
        logs.setdefault('console', []); logs.setdefault('pageerror', []); logs.setdefault('bad', []); logs.setdefault('req', [])
        page.on('console', lambda m: logs['console'].append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: logs['pageerror'].append(str(e)))
        page.on('response', lambda r: logs['bad'].append(f'{r.status} {r.url}') if r.status >= 400 else None)
        page.on('request', lambda r: logs['req'].append(r.url))
    if downloads is not None:
        page.on('download', lambda d: downloads.append({'name': d.suggested_filename, 'path': _safe_path(d)}))
    return ctx, page


def _safe_path(d):
    try:
        return d.path()
    except Exception:
        return None


def clear_toast(page):
    page.evaluate("() => { document.getElementById('toast').textContent = ''; }")


def hide_toast(page):
    page.evaluate("() => { const t = document.getElementById('toast'); t.textContent = ''; t.classList.remove('show'); }")


def press_pin(page, digits, settle=True):
    for d in digits:
        page.click(f'#pinPad button[data-pin="{d}"]')
        page.wait_for_timeout(70)
    if settle:
        page.wait_for_timeout(900)


def geo_state(page):
    return page.evaluate("() => window.__RETROON__ ? window.__RETROON__.geo() : null")


def secret_state(page):
    return page.evaluate("() => window.__RETROON__ ? window.__RETROON__.secret() : null")


def save_secret(page, timeout=20000):
    clear_toast(page)
    page.click('#shutterBtn')
    page.wait_for_function("() => document.getElementById('toast').textContent.indexOf('비밀 폴더에 저장했어요') >= 0", timeout=timeout)
    page.wait_for_timeout(500)


IDB_JS = """async () => {
  const open = () => new Promise((res, rej) => { const r = indexedDB.open('retroon-roll'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const db = await open();
  const stores = Array.from(db.objectStoreNames);
  const getAll = (name) => new Promise((res, rej) => { const tx = db.transaction(name, 'readonly'); const q = tx.objectStore(name).getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => rej(q.error); });
  const sec = stores.includes('secret_photos') ? await getAll('secret_photos') : [];
  const photos = stores.includes('photos') ? await getAll('photos') : [];
  const tag = (v) => Object.prototype.toString.call(v);
  const check = (v) => {
    if (v == null) return { tag: String(v), len: 0, head: [] };
    const len = v.byteLength || 0;
    let head = [];
    if (v.byteLength) { const u = new Uint8Array(v, 0, Math.min(8, v.byteLength)); head = Array.from(u); }
    return { tag: tag(v), len, head };
  };
  const desc = sec.map(r => {
    const keys = Object.keys(r);
    let plain = false, plainHit = '';
    for (const k of keys) {
      const v = r[k];
      if (typeof v === 'string' && (v.indexOf('data:image') >= 0 || v.indexOf('base64') >= 0 || v.length > 500)) { plain = true; plainHit = k; }
    }
    const data = check(r.data), thumb = check(r.thumb), meta = check(r.meta);
    const jpegMagic = data.head[0] === 0xFF && data.head[1] === 0xD8 && data.head[2] === 0xFF;
    const pngMagic = data.head[0] === 0x89 && data.head[1] === 0x50 && data.head[2] === 0x4E && data.head[3] === 0x47;
    return { id: r.id, createdAt: r.createdAt, keys, data, thumb, meta, ivTag: tag(r.iv), tivTag: tag(r.tiv), mivTag: tag(r.miv),
             plain, plainHit, jpegMagic, pngMagic, thumbJpegMagic: thumb.head[0] === 0xFF && thumb.head[1] === 0xD8 };
  });
  const lsd = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); lsd[k] = localStorage.getItem(k); }
  return { stores, secCount: sec.length, photosCount: photos.length, desc, ls: lsd };
}"""


def idb_dump(page):
    return page.evaluate(IDB_JS)


def main():
    # ───────── A) 정적 검사 ─────────
    try:
        code_idx, idx = http_get('index.html')
        code_sw, sw = http_get('sw.js')
        code_app, app = http_get('js/app.js')
        code_css, css = http_get('css/app.css')
        code_priv, priv = http_get('privacy.html')
        code_pro, pro_js = http_get('js/pro-gate.js')
        code_ai, ai_js = http_get('js/ai-studio.js')
        check('정적: index·sw·app.js·app.css·privacy·pro-gate.js·ai-studio.js HTTP 200',
              all(c == 200 for c in [code_idx, code_sw, code_app, code_css, code_priv, code_pro, code_ai]),
              f'{code_idx}/{code_sw}/{code_app}/{code_css}/{code_priv}/{code_pro}/{code_ai}')
        check('v16 캐시 — index.html ?v=16 (css·js·pro-gate·ai-studio·vendor·splash) · ?v=15 이하 잔존 0',
              'css/app.css?v=16' in idx and 'js/app.js?v=16' in idx and 'js/pro-gate.js?v=16' in idx and 'js/ai-studio.js?v=16' in idx
              and 'vendor/qrcode.js?v=16' in idx and 'splash_cover.jpg?v=16' in idx and '?v=15' not in idx and '?v=14' not in idx,
              f"css {'css/app.css?v=16' in idx} / js {'js/app.js?v=16' in idx} / v15idx {idx.count('?v=15')}")
        check('v16 서비스워커 — retroon-shell-v16 · 프리캐시 ?v=16 (pro-gate·ai-studio 포함) · 이전 버전 잔존 0',
              'retroon-shell-v16' in sw and 'retroon-shell-v15' not in sw and '?v=15' not in sw and '?v=14' not in sw and './js/app.js?v=16' in sw
              and './js/pro-gate.js?v=16' in sw and './js/ai-studio.js?v=16' in sw and './css/app.css?v=16' in sw, '')
        check('모듈 분리 — js/pro-gate.js(PRO 게이트 스텁) + js/ai-studio.js(AI 스튜디오 스텁) · 실제 AI/결제 연동 아님(ready=false)',
              'window.RetroPro' in pro_js and 'requestCheckout' in pro_js and 'secretFreeLimit: 3' in pro_js
              and 'window.RetroAIStudio' in ai_js and "reason: 'not-ready'" in ai_js and 'ready: false' in ai_js and 'apiConnected: false' in ai_js,
              '')
        check('소스 — index.html: 일반/비밀저장소 토글 · 비밀 폴더 · PIN 키패드 · 비밀 폴더 패널 · GPS 배지 · ✨ AI 툴 · AI 패널/상세 · PRO 모달',
              all(k in idx for k in ['id="modeNormalBtn"', 'id="modeSecretBtn"', 'id="vaultBtn"', 'id="pinPad"', 'id="secretGrid"',
                                     'id="vfSecretBadge"', 'id="secretViewerBackdrop"', 'id="geoBtn"', 'id="aiToolBtn"',
                                     'id="aiBackdrop"', 'id="aiDetailBackdrop"', 'id="aiPresetsWrap"', 'id="proBackdrop"']), '')
        check('소스 — app.js: AES-GCM · PBKDF2 · secret_photos · visibilitychange 자동 잠금 · 좌표 경계 판별 · 외부 geolocation API 0',
              all(k in app for k in ['AES-GCM', 'PBKDF2', 'secret_photos', "addEventListener('visibilitychange'", 'geoRegionFromCoords',
                                     'crypto.subtle.encrypt', 'openProModal', 'buildAiList'])
              and not any(w in app for w in ['ipapi', 'ipinfo', 'openstreetmap', 'nominatim', 'googleapis.com/geolocation', 'geocode']), '')
        # privacy 3개국어 안내
        ko_ok = ('비밀저장소(비밀 폴더)' in priv and 'AES-256' in priv and '기본 갤러리·파일 앱에 노출되지 않고' in priv
                 and '위치 정보(GPS, 선택 — 국가·언어 판별)' in priv and '서버로 전송·저장되지 않습니다' in priv
                 and '실제 결제(인앱결제·유료 이용권)가 이루어지지 않고' in priv)
        en_ok = ('Secret Vault (Secret Folder)' in priv and 'AES-256' in priv and 'never appear in your default gallery' in priv
                 and 'Location (GPS, optional — country/language detection)' in priv and 'never sent to or stored on a server' in priv
                 and 'no real payment' in priv)
        ja_ok = ('シークレット保管庫（シークレットフォルダ）' in priv and 'AES-256' in priv and '標準のギャラリーやファイルアプリには表示されず' in priv
                 and '位置情報（GPS・任意 — 国・言語の判定）' in priv and 'サーバーへ送信・保存されません' in priv
                 and '実際の決済' in priv)
        check('privacy.html — 비밀저장소(IndexedDB·AES-256) + GPS 국가 판별 + PRO는 준비 중(실제 결제 없음) 안내 3개국어',
              ko_ok and en_ok and ja_ok, f'ko {ko_ok} / en {en_ok} / ja {ja_ok}')
        code_man, man = http_get('manifest.json')
        check('브랜드명 루미(LUMI) — index title·헤더·스플래시·OG · manifest name "루미 · LUMI"/short_name "루미" · privacy 3개국어 · app.js 표시명 · 옛 이름(베일필름·VEIL FILM·레트로ON·RetroON·글로우·GLOW) 잔존 0 · URL/IndexedDB 이름은 유지 · 파일명 접두사 lumi_',
              '루미 — 감성 필름 카메라' in idx and 'id="brandName">LU<em>MI</em>' in idx and 'id="splashWord">루<em>미</em>' in idx
              and 'content="루미"' in idx and '"name": "루미 · LUMI"' in man and '"short_name": "루미"' in man and '"id": "/retroon/"' in man
              and 'LUMI' in app and '루미' in app and 'LUMI' in priv and '루미' in priv
              and not any(w in idx for w in ['베일필름', 'VEIL FILM', '레트로ON', 'RetroON', '글로우', 'GLOW'])
              and not any(w in app for w in ['베일필름', 'VEIL FILM', '레트로ON', 'RetroON'])
              and not any(w in priv for w in ['베일필름', 'VEIL FILM', 'RetroON', 'レトロON', '글로우'])
              and not any(w in man for w in ['베일필름', 'VEIL FILM', 'RetroON', '글로우', 'GLOW'])
              and "DB_NAME = 'retroon-roll'" in app and 'lumi_${stampForFile' in app and 'veilfilm_' not in app,
              f"idx title {'루미 — 감성 필름 카메라' in idx} / man {man[:80]}")
        check('v16 화이트 매거진 소스 — 4탭(아트·필름·보정·AI) · 아트 기본 활성 · 인라인 보정 시트 · 날짜 스탬프/로고 각인 기본 OFF · JPG/셔터음은 보정 탭으로 이동',
              all(k in idx for k in ['data-mtab="art"', 'data-mtab="film"', 'data-mtab="grade"', 'data-mtab="ai"', 'class="mpanel is-active" data-mpanel="art"',
                                     'data-mpanel="film"', 'data-mpanel="grade"', 'class="sheet is-inline" id="sheet"',
                                     'data-stamp="off" aria-checked="true"', 'id="formatBtn"', 'id="soundBtn"'])
              and 'data-stamp="98" aria-checked="true"' not in idx
              and 'id="formatBtn"' not in idx.split('<main class="camera">')[0]
              and 'id="soundBtn"' not in idx.split('<main class="camera">')[0]
              and "stamp: 'off'" in app and 'logoOn: false' in app and 'mtab.art' in app and 'selectOriginalArt' in app, '')
        check('v16 화이트 테마 소스 — 순백(#FFFFFF)·딥 차콜 잉크(#111113)·비밀 모드 인디고(#312E81/#4338CA) · 옛 다크/주황(#101012·#FF7A2F·#FF6B2B) 제거 · manifest theme/background #FFFFFF · color-scheme light',
              '#FFFFFF' in css and '#111113' in css and '#312E81' in css and '#4338CA' in css
              and '#FF7A2F' not in css and '#ff7a2f' not in css and '#101012' not in css and '#FF6B2B' not in css
              and '"theme_color": "#FFFFFF"' in man and '"background_color": "#FFFFFF"' in man
              and '<meta name="theme-color" content="#FFFFFF" />' in idx and '<meta name="color-scheme" content="light" />' in idx
              and '<meta name="theme-color" content="#FFFFFF" />' in priv, '')
        check('오프닝 음성 — 기존 intro_ko.mp3(구 이름) 기본 재생 OFF(INTRO_ENABLED=false) · 셔터음 토글은 그대로',
              'INTRO_ENABLED = false' in app and 'if (!INTRO_ENABLED)' in app, '')
    except Exception as e:
        check('정적 검사 예외', False, repr(e))

    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ═════════ B~F) 🔒 비밀저장소 (서울 · ko) ═════════
        logs = {'console': [], 'pageerror': [], 'bad': [], 'req': []}
        downloads = []
        ctx, page = new_ctx(browser, 'ko-KR', 'Asia/Seoul', GEO['seoul'], True, logs, downloads)
        page.goto(URL, wait_until='networkidle')
        wait_ready(page)

        # B) 첫 화면 UI — 화이트 매거진 + 4탭 로직
        page.screenshot(path=os.path.join(SHOTDIR, 'veil_v16_home.png'))
        home = page.evaluate("""() => {
          const q = (id) => { const e = document.getElementById(id); if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return {t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height), text: (e.innerText || '').trim(), aria: e.getAttribute('aria-label') || '', vis: r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'}; };
          const mtabs = Array.from(document.querySelectorAll('.mtab')).map(b => ({mtab: b.dataset.mtab, text: b.innerText.replace(/\\n/g, ' ').trim(), act: b.classList.contains('is-active'), aria: b.getAttribute('aria-selected'), vis: b.getBoundingClientRect().width > 0 && b.getBoundingClientRect().bottom <= 844}));
          const topbar = document.querySelector('.topbar').getBoundingClientRect();
          const vf = document.getElementById('vf').getBoundingClientRect();
          const chips = Array.from(document.querySelectorAll('#artStrip .achip')).map(c => ({id: c.dataset.art, name: c.querySelector('.achip-name').textContent, ic: c.querySelector('.achip-ic').textContent, act: c.classList.contains('is-active')}));
          const stampAct = document.querySelector('#stampOpts button.is-active');
          return { normal: q('modeNormalBtn'), secret: q('modeSecretBtn'), vault: q('vaultBtn'), roll: q('rollBtn'), geo: q('geoBtn'), lang: q('langBtn'), ai: q('aiToolBtn'),
                   mtabs, chips, fchips: document.querySelectorAll('#filterStrip .fchip').length,
                   activePanel: document.querySelector('.mpanel.is-active').dataset.mpanel,
                   panelHidden: Array.from(document.querySelectorAll('.mpanel')).map(p => ({id: p.dataset.mpanel, hidden: p.hidden, disp: getComputedStyle(p).display})),
                   topbar: {t: Math.round(topbar.top), b: Math.round(topbar.bottom), h: Math.round(topbar.height)},
                   vf: {t: Math.round(vf.top), b: Math.round(vf.bottom), l: Math.round(vf.left), r: Math.round(vf.right)},
                   secretTop: Math.round(document.getElementById('secretBar').getBoundingClientRect().top),
                   badgeHidden: document.getElementById('vfSecretBadge').hidden,
                   stampAct: stampAct ? {stamp: stampAct.dataset.stamp, aria: stampAct.getAttribute('aria-checked')} : null,
                   logoOff: document.getElementById('logoOffToggle').getAttribute('aria-checked'),
                   formatInTopbar: !!document.querySelector('.topbar #formatBtn'), soundInTopbar: !!document.querySelector('.topbar #soundBtn'),
                   scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, innerW: innerWidth, innerH: innerHeight,
                   appBg: getComputedStyle(document.getElementById('app')).backgroundColor, appColor: getComputedStyle(document.getElementById('app')).color,
                   bodyBg: getComputedStyle(document.body).backgroundColor,
                   whiteSheet: getComputedStyle(document.getElementById('sheet')).backgroundColor,
                   splashHidden: document.getElementById('splash').hidden,
                   oldVisible: document.body.innerText };
        }""")
        ok_vis = all(home[k] and home[k]['vis'] and home[k]['t'] >= 0 and home[k]['t'] <= 120 and home[k]['l'] >= 0 and home[k]['r'] <= 390
                     for k in ['geo', 'lang', 'vault', 'roll'])
        brand = page.evaluate("() => ({ title: document.title, brand: document.getElementById('brandName').innerText.trim(), sub: document.querySelector('.brand-sub').textContent.trim(), aria: document.getElementById('brand').getAttribute('aria-label'), mark: !!document.querySelector('.brand-mark svg') })")
        check('브랜드 표시 — 탭 제목 "루미…" · 헤더 로고 LUMI + 서브 루미 + 미니멀 조리개 SVG 마크', brand['title'].startswith('루미') and brand['brand'] == 'LUMI' and brand['sub'] == '루미' and 'LUMI' in brand['aria'] and brand['mark'], brand)
        check('첫 화면(화이트 매거진) — 상단 1줄(로고·📍현위치·KO·🔒비밀폴더·필름롤) · 뷰파인더 아래 🔓일반/🔒비밀 세그먼트 · 4탭(아트·필름·보정·✨AI PRO) · 기본 활성 = 아트 · 예전 5툴 줄 없음 · 390×844 안 · 가로/세로 넘침 0',
              ok_vis and '일반' in home['normal']['text'] and '비밀저장소' in home['secret']['text'] and '비밀 폴더' in home['vault']['aria']
              and home['topbar']['h'] <= 56 and home['secretTop'] >= home['vf']['b'] - 1
              and [m['mtab'] for m in home['mtabs']] == ['art', 'film', 'grade', 'ai'] and all(m['vis'] for m in home['mtabs'])
              and [m['mtab'] for m in home['mtabs'] if m['act']] == ['art'] and 'AI' in home['mtabs'][3]['text'] and 'PRO' in home['mtabs'][3]['text']
              and home['activePanel'] == 'art' and home['badgeHidden'] and home['scrollW'] <= 390 and home['scrollH'] <= 844
              and home['formatInTopbar'] is False and home['soundInTopbar'] is False and home['splashHidden'],
              f"topbar {home['topbar']} / vf {home['vf']} / secretTop {home['secretTop']} / mtabs {home['mtabs']} / panel {home['activePanel']}")
        check('화이트 매거진 테마 실측 — 앱 배경 rgb(255,255,255) · 본문 잉크 rgb(17,17,19) · 인라인 시트 투명 · 비활성 패널 숨김 · 옛 이름 노출 0',
              home['appBg'] == 'rgb(255, 255, 255)' and home['appColor'] == 'rgb(17, 17, 19)' and home['whiteSheet'] in ('rgb(255, 255, 255)', 'rgba(0, 0, 0, 0)')
              and all(m['disp'] == 'none' for m in home['panelHidden'] if m['id'] != 'art') and all((not m['hidden']) for m in home['panelHidden'] if m['id'] == 'art')
              and not any(w in home['oldVisible'] for w in ['베일필름', 'VEIL FILM', '레트로ON', 'RetroON', '글로우', 'GLOW']),
              f"appBg {home['appBg']} / color {home['appColor']} / sheet {home['whiteSheet']} / panels {home['panelHidden']}")
        check('기본값 — 날짜 스탬프 OFF(선택 옵션 = off) · 로고 각인 기본 OFF · 아트 칩 = "원본 · 내추럴" + 10종(인물·야경·카페·음식·노을·비 감성·여행·네온·눈 감성·맑은 날) · 기본 활성 = 원본 · 필름 10종 보존',
              home['stampAct'] == {'stamp': 'off', 'aria': 'true'} and home['logoOff'] == 'false'
              and [c['id'] for c in home['chips']] == ['', 'portrait', 'night', 'cafe', 'food', 'sunset', 'rainy', 'travel', 'neon', 'snow', 'sunny']
              and home['chips'][0]['name'] == '원본 · 내추럴' and [c['id'] for c in home['chips'] if c['act']] == [''] and home['fchips'] == 10,
              f"stamp {home['stampAct']} / logoOff {home['logoOff']} / chips {[(c['id'], c['name'], c['act']) for c in home['chips']][:3]} / fchips {home['fchips']}")
        # 탭 전환: 필름 → 필름 칩 보임 · 보정 → 인라인 시트 보임 · 아트 복귀
        page.click('.mtab[data-mtab="film"]'); page.wait_for_timeout(400)
        film_st = page.evaluate("""() => { const p = document.querySelector('.mpanel[data-mpanel="film"]'); const c = document.querySelector('#filterStrip .fchip'); const r = c.getBoundingClientRect(); return {panel: !p.hidden, chips: document.querySelectorAll('#filterStrip .fchip').length, chipVis: r.width > 0 && r.top >= 0 && r.bottom <= 844, tab: document.querySelector('.mtab.is-active').dataset.mtab, scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight}; }""")
        check('필름 탭 전환 — 필름 10종 칩 캐러셀이 화면 안에 보임 · 활성 탭 = 필름 · 가로/세로 넘침 0', film_st['panel'] and film_st['chips'] == 10 and film_st['chipVis'] and film_st['tab'] == 'film' and film_st['scrollW'] <= 390 and film_st['scrollH'] <= 844, film_st)
        page.screenshot(path=os.path.join(SHOTDIR, 'veil_v16_film_tab.png'))
        page.click('.mtab[data-mtab="grade"]'); page.wait_for_timeout(450)
        grade_st = page.evaluate("""() => { const s = document.getElementById('sheet'); const sel = getComputedStyle(s); const r = s.getBoundingClientRect(); return {panel: !document.querySelector('.mpanel[data-mpanel="grade"]').hidden, pos: sel.position, w: Math.round(r.width), vis: r.width > 0 && r.top >= 0, bg: sel.backgroundColor, tabs: Array.from(document.querySelectorAll('.stab')).map(b => b.textContent.trim()), subtab: document.querySelector('.stab.is-active').dataset.tab, utilFmt: document.getElementById('formatBtn').getBoundingClientRect().width > 0, utilSnd: document.getElementById('soundBtn').getBoundingClientRect().width > 0, scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight}; }""")
        check('보정 탭 전환 — 인라인 화이트 시트(효과·보정·날짜·프레임 세그먼트) + 저장 형식/셔터음 줄 · 활성 탭 = 보정 · 넘침 0',
              grade_st['panel'] and grade_st['pos'] == 'static' and grade_st['vis'] and grade_st['bg'] == 'rgba(0, 0, 0, 0)' and grade_st['tabs'] == ['효과', '보정', '날짜', '프레임'] and grade_st['subtab'] == 'fx' and grade_st['utilFmt'] and grade_st['utilSnd'] and grade_st['scrollW'] <= 390 and grade_st['scrollH'] <= 844, grade_st)
        page.click('.mtab[data-mtab="art"]'); page.wait_for_timeout(400)
        back_st = page.evaluate("() => ({tab: document.querySelector('.mtab.is-active').dataset.mtab, panel: document.querySelector('.mpanel.is-active').dataset.mpanel})")
        check('아트 탭 복귀 — 활성 탭·패널 모두 아트', back_st['tab'] == 'art' and back_st['panel'] == 'art', back_st)

        # C) PIN 설정(4자리 + 확인) → 비밀저장소 모드 ON
        page.click('#modeSecretBtn')
        page.wait_for_function("() => !document.getElementById('pinBackdrop').hidden", timeout=5000)
        pin_title = page.inner_text('#pinTitle')
        pin_sub = page.inner_text('#pinSub')
        pin_tip = page.evaluate("() => { const e = document.getElementById('pinTip'); return {hidden: e.hidden, text: e.innerText.trim()}; }")
        page.screenshot(path=os.path.join(SHOTDIR, 'retroon_secret_pin.png'))
        page.screenshot(path=os.path.join(SHOTDIR, 'veil_v16_secret.png'))
        check('PIN 설정 모달 — "비밀저장소 PIN 만들기" · 처음 안내 "앱이나 데이터를 지우기 전에 먼저 PIN을 풀고 갤러리로 내보내세요" · 키패드 11키 · 경고',
              pin_title == '비밀저장소 PIN 만들기' and '4자리' in pin_sub
              and page.evaluate("() => document.querySelectorAll('#pinPad button').length") == 11
              and '복구할 수 없어요' in page.inner_text('#pinWarn')
              and (not pin_tip['hidden']) and '지우기 전에 먼저 PIN을 풀고 갤러리로 내보내세요' in pin_tip['text'],
              f'{pin_title} / tip {pin_tip}')
        press_pin(page, ['1', '2', '3', '4'], settle=False)
        page.wait_for_timeout(400)
        step2 = page.inner_text('#pinSub')
        press_pin(page, ['1', '2', '3', '5'])
        mm = page.inner_text('#pinMsg')
        check('PIN 확인 불일치 → "두 번 입력한 PIN이 달라요" 안내 후 1단계로 복귀',
              '한 번 더' in step2 and '달라요' in mm and page.evaluate("() => !document.getElementById('pinBackdrop').hidden"), f'{step2} / {mm}')
        press_pin(page, ['1', '2', '3', '4'], settle=False)
        page.wait_for_timeout(400)
        press_pin(page, ['1', '2', '3', '4'], settle=False)
        page.wait_for_function("() => document.getElementById('pinBackdrop').hidden", timeout=8000)
        page.wait_for_timeout(300)
        st = secret_state(page)
        onui = page.evaluate("""() => ({badgeHidden: document.getElementById('vfSecretBadge').hidden, badgeText: document.getElementById('vfSecretBadge').innerText.trim(),
            onClass: document.getElementById('app').classList.contains('secret-on'), secretActive: document.getElementById('modeSecretBtn').classList.contains('is-active'),
            normalActive: document.getElementById('modeNormalBtn').classList.contains('is-active'), toast: document.getElementById('toast').textContent})""")
        check('PIN 설정 완료 → 비밀저장소 모드 ON · 배지 "🔒 비밀저장소 ON (갤러리 미저장)" · 토스트 "비밀저장소 모드" 안내',
              st['enabled'] and st['unlocked'] and st['hasPin'] and not onui['badgeHidden'] and '비밀저장소 ON' in onui['badgeText'] and '갤러리 미저장' in onui['badgeText']
              and onui['onClass'] and onui['secretActive'] and not onui['normalActive'] and '비밀저장소 모드' in onui['toast'],
              f'{st} / {onui}')
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(SHOTDIR, 'retroon_secret_home.png'))

        # D) 비밀 모드 저장 — 다운로드 0건
        dl_before = len(downloads)
        clear_toast(page)
        page.click('#shutterBtn')
        page.wait_for_function("() => document.getElementById('toast').textContent.indexOf('비밀 폴더에 저장했어요') >= 0", timeout=20000)
        page.wait_for_timeout(1200)
        toast_txt = page.inner_text('#toast')
        saved_open = page.evaluate("() => !document.getElementById('savedBackdrop').hidden")
        check('비밀 모드 저장 — 다운로드 이벤트 0건 · 저장 완료(갤러리) 모달 미표시 · 토스트 "비밀 폴더에 저장했어요 · JPG 1080×1440 · 갤러리 미저장"',
              len(downloads) == dl_before and not saved_open and '갤러리 미저장' in toast_txt and 'JPG' in toast_txt and '1080×1440' in toast_txt,
              f'dl {len(downloads) - dl_before} / saved_open {saved_open} / toast {toast_txt}')
        vc = page.evaluate("() => ({hidden: document.getElementById('vaultCount').hidden, text: document.getElementById('vaultCount').textContent})")
        check('비밀 폴더 개수 배지 — 잠금 해제 중 1장 표시', (not vc['hidden']) and vc['text'] == '1', vc)

        page.click('#rollBtn')
        page.wait_for_timeout(500)
        roll = page.evaluate("""() => ({items: document.querySelectorAll('#rollGrid .roll-item').length, emptyHidden: document.getElementById('rollEmpty').hidden, countHidden: document.getElementById('rollCount').hidden, total: document.getElementById('rollTotal').textContent})""")
        check('일반 필름롤 — 비밀 사진 미노출(0장 · 빈 안내 표시 · 상단 카운트 숨김)', roll['items'] == 0 and not roll['emptyHidden'] and roll['countHidden'], roll)
        page.click('#rollClose')
        page.wait_for_timeout(300)

        dump = idb_dump(page)
        d0 = dump['desc'][0] if dump['desc'] else None
        check('IndexedDB — stores: photos + secret_photos 분리 · secret_photos 1건 · 일반 photos 0건',
              'secret_photos' in dump['stores'] and 'photos' in dump['stores'] and dump['secCount'] == 1 and dump['photosCount'] == 0,
              f"stores {dump['stores']} / sec {dump['secCount']} / photos {dump['photosCount']}")
        check('IndexedDB 저장값 — data/thumb/meta 모두 ArrayBuffer(암호문) · iv 12바이트 Uint8Array · 평문 DataURL 없음 · JPEG/PNG 매직 없음',
              d0 is not None and d0['data']['tag'] == '[object ArrayBuffer]' and d0['data']['len'] > 5000
              and d0['thumb']['tag'] == '[object ArrayBuffer]' and d0['thumb']['len'] > 200
              and d0['meta']['tag'] == '[object ArrayBuffer]' and d0['meta']['len'] > 20
              and d0['ivTag'] == '[object Uint8Array]' and d0['tivTag'] == '[object Uint8Array]' and d0['mivTag'] == '[object Uint8Array]'
              and not d0['plain'] and not d0['jpegMagic'] and not d0['pngMagic'] and not d0['thumbJpegMagic'], d0['data'] if d0 else None)
        ls = dump['ls']
        meta = {}
        try:
            meta = json.loads(ls.get('retroon_secret_v1', ''))
        except Exception:
            pass
        pin_leak = [k for k, v in ls.items() if isinstance(v, str) and ('1234' in v or '1234' in k)]
        check('localStorage — PIN 원문 0건 · retroon_secret_v1 에 salt·PBKDF2 verifier만 저장',
              len(pin_leak) == 0 and len(meta.get('salt', '')) >= 16 and len(meta.get('verifier', '')) >= 40 and meta.get('iter', 0) >= 100000,
              f"leak {pin_leak} / keys {list(meta.keys())}")

        # E) 새로고침 → 자동 잠금
        page.reload(wait_until='networkidle')
        wait_ready(page)
        st2 = secret_state(page)
        lockui = page.evaluate("() => ({badgeHidden: document.getElementById('vfSecretBadge').hidden, onClass: document.getElementById('app').classList.contains('secret-on'), normal: document.getElementById('modeNormalBtn').classList.contains('is-active'), countHidden: document.getElementById('vaultCount').hidden})")
        check('새로고침 → 자동 잠금(세션 키 파기) · 일반 모드 · 배지 숨김 · 개수 숨김',
              (not st2['enabled']) and (not st2['unlocked']) and st2['hasPin'] and lockui['badgeHidden'] and not lockui['onClass'] and lockui['normal'] and lockui['countHidden'],
              f'{st2} / {lockui}')
        page.click('#vaultBtn')
        page.wait_for_function("() => !document.getElementById('pinBackdrop').hidden", timeout=5000)
        unlock_title = page.inner_text('#pinTitle')
        press_pin(page, ['0', '0', '0', '0'], settle=False)
        page.wait_for_function("() => document.getElementById('pinMsg').textContent.length > 0", timeout=8000)
        wrong_msg = page.inner_text('#pinMsg')
        still_locked = page.evaluate("() => ({pinOpen: !document.getElementById('pinBackdrop').hidden, vaultHidden: document.getElementById('secretBackdrop').hidden})")
        check('비밀 폴더 열기 — 잠금 해제 키패드 · 잘못된 PIN(0000) 거부("PIN이 맞지 않아요") · 폴더 안 열림',
              unlock_title == '비밀저장소 잠금 해제' and '맞지 않아요' in wrong_msg and still_locked['pinOpen'] and still_locked['vaultHidden'],
              f'{unlock_title} / {wrong_msg} / {still_locked}')
        press_pin(page, ['1', '2', '3', '4'], settle=False)
        page.wait_for_function("() => document.getElementById('pinBackdrop').hidden", timeout=10000)
        page.wait_for_timeout(300)
        page.wait_for_function("() => !document.getElementById('secretBackdrop').hidden", timeout=8000)
        page.wait_for_function("() => { const im = document.querySelector('#secretGrid img'); return im && im.complete && im.naturalWidth > 0; }", timeout=8000)
        vault = page.evaluate("""() => { const im = document.querySelector('#secretGrid img');
          const p = document.getElementById('secretPanel').getBoundingClientRect();
          const warn = document.getElementById('secretWarn');
          return { count: document.querySelectorAll('#secretGrid .roll-item').length, src: im ? im.getAttribute('src') : null, nw: im ? im.naturalWidth : 0,
                   total: document.getElementById('secretTotal').textContent, emptyHidden: document.getElementById('secretEmpty').hidden,
                   panel: {t: Math.round(p.top), b: Math.round(p.bottom), l: Math.round(p.left), r: Math.round(p.right)},
                   notice: document.getElementById('secretNotice').textContent, warn: warn.innerText.trim(), warnHidden: warn.hidden,
                   quota: document.getElementById('secretQuota').textContent, exportAll: document.getElementById('secretExportAll').innerText.trim(),
                   scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight }; }""")
        check('올바른 PIN → 비밀 폴더 · 복호화 썸네일(blob:) · "1장" · 경고 "앱이나 데이터를 지우기 전에 먼저 PIN을 풀고 갤러리로 내보내세요" · 무료 체험 1/3 · 전체 내보내기 버튼 · 390px 화면 안',
              vault['count'] == 1 and vault['src'].startswith('blob:') and vault['nw'] > 0 and vault['total'] == '1장'
              and vault['emptyHidden'] and 'AES-256' in vault['notice'] and (not vault['warnHidden'])
              and '지우기 전에 먼저 PIN을 풀고 갤러리로 내보내세요' in vault['warn'] and '무료 체험 1/3' in vault['quota']
              and '전체 갤러리로 내보내기' in vault['exportAll'] and vault['scrollW'] <= 390
              and vault['panel']['l'] >= 0 and vault['panel']['r'] <= 390 and vault['panel']['t'] >= 0,
              f"{vault['count']} / {vault['src'][:30] if vault['src'] else None} / quota {vault['quota']} / panel {vault['panel']} / warn {vault['warn'][:30]}")
        page.screenshot(path=os.path.join(SHOTDIR, 'retroon_secret_vault.png'))

        # 상세 보기 — 복호화 원본
        page.click('#secretGrid .roll-item')
        page.wait_for_function("() => !document.getElementById('secretViewerBackdrop').hidden", timeout=5000)
        page.wait_for_function("() => { const im = document.getElementById('secretViewerImg'); return im && im.complete && im.naturalWidth >= 1000; }", timeout=8000)
        sv = page.evaluate("""() => { const im = document.getElementById('secretViewerImg'); return {src: im.getAttribute('src'), nw: im.naturalWidth, nh: im.naturalHeight, meta: document.getElementById('secretViewerMeta').textContent,
            btns: Array.from(document.querySelectorAll('.secret-viewer-actions .vbtn')).map(b => b.textContent.trim())}; }""")
        check('비밀 사진 상세 — 복호화 원본 1080×1440 · 메타 · 버튼 [갤러리로 내보내기·필름롤로 이동·영구 삭제·닫기]',
              sv['src'].startswith('blob:') and sv['nw'] == 1080 and sv['nh'] == 1440 and '1080×1440' in sv['meta']
              and sv['btns'] == ['갤러리로 내보내기', '필름롤로 이동', '영구 삭제', '닫기'], sv)

        # F-1) 수동 내보내기 → "복사만 / 비밀 폴더에서 삭제" 선택
        dl_before = len(downloads)
        clear_toast(page)
        page.click('#secretExport')
        deadline = time.time() + 5
        while len(downloads) <= dl_before and time.time() < deadline:
            page.wait_for_timeout(120)
        exp_ok = len(downloads) == dl_before + 1
        magic = None
        if exp_ok:
            try:
                with open(downloads[-1]['path'], 'rb') as f:
                    magic = f.read(4).hex()
            except Exception as e:
                magic = repr(e)
        ask = page.evaluate("() => { const b = document.getElementById('secretExportBar'); return {hidden: b.hidden, text: b.innerText.trim(), opts: Array.from(b.querySelectorAll('.vbtn')).map(x => x.textContent.trim())}; }")
        check('갤러리로 내보내기(수동) — 다운로드 1건(JPEG · retroon_*.jpg) → "복사만 (원본 두기) / 비밀 폴더에서 삭제" 선택 표시',
              exp_ok and magic and magic.lower().startswith('ffd8ff') and downloads[-1]['name'].startswith('lumi_') and downloads[-1]['name'].endswith('.jpg')
              and (not ask['hidden']) and ask['opts'] == ['복사만 (원본 두기)', '비밀 폴더에서 삭제'] and '어떻게 할까요' in ask['text'],
              f'{downloads[-1] if downloads else None} / magic {magic} / ask {ask}')
        page.click('#secretExportKeep')
        page.wait_for_timeout(350)
        dump2 = idb_dump(page)
        keep = page.evaluate("() => ({barHidden: document.getElementById('secretExportBar').hidden, toast: document.getElementById('toast').textContent})")
        check('"복사만 (원본 두기)" — 선택 닫힘 · 토스트 "비밀 폴더에 원본을 그대로 두었어요" · 비밀 사진 1장 그대로',
              keep['barHidden'] and '그대로 두었어요' in keep['toast'] and dump2['secCount'] == 1 and dump2['photosCount'] == 0, f'{keep} / sec {dump2["secCount"]}')
        # 다시 내보내고 이번엔 "비밀 폴더에서 삭제"
        dl_before = len(downloads)
        page.click('#secretExport')
        deadline = time.time() + 5
        while len(downloads) <= dl_before and time.time() < deadline:
            page.wait_for_timeout(120)
        clear_toast(page)
        page.click('#secretExportDrop')
        page.wait_for_function("() => document.getElementById('toast').textContent.indexOf('갤러리로 옮기고 비밀 폴더에서 삭제했어요') >= 0", timeout=6000)
        page.wait_for_timeout(400)
        dump3 = idb_dump(page)
        drop = page.evaluate("() => ({viewerHidden: document.getElementById('secretViewerBackdrop').hidden, grid: document.querySelectorAll('#secretGrid .roll-item').length, emptyHidden: document.getElementById('secretEmpty').hidden})")
        check('"비밀 폴더에서 삭제" — 다운로드 1건 후 저장소에서 삭제(0건) · 상세 닫힘 · 폴더 비어 있음(빈 안내) · 일반 필름롤 0장',
              len(downloads) == dl_before + 1 and dump3['secCount'] == 0 and dump3['photosCount'] == 0 and drop['viewerHidden'] and drop['grid'] == 0 and not drop['emptyHidden'],
              f'dl {len(downloads) - dl_before} / sec {dump3["secCount"]} / {drop}')

        # F-2) 새 비밀 사진 → 필름롤로 이동
        page.click('#secretCloseBtn')
        page.wait_for_timeout(250)
        page.click('#modeSecretBtn')
        page.wait_for_timeout(300)
        st3 = secret_state(page)
        dl_before = len(downloads)
        save_secret(page)
        check('잠금 해제 세션에서 비밀저장소 모드 재선택 → PIN 없이 바로 ON · 비밀 저장 다운로드 0건',
              st3['enabled'] and len(downloads) == dl_before, f'{st3} / dl {len(downloads) - dl_before}')
        page.click('#vaultBtn')
        page.wait_for_function("() => document.querySelectorAll('#secretGrid .roll-item').length === 1", timeout=8000)
        page.click('#secretGrid .roll-item')
        page.wait_for_function("() => !document.getElementById('secretViewerBackdrop').hidden", timeout=5000)
        page.wait_for_timeout(500)
        clear_toast(page)
        page.click('#secretMoveRoll')
        page.wait_for_function("() => document.getElementById('toast').textContent.indexOf('필름롤로 옮겼어요') >= 0", timeout=8000)
        page.wait_for_timeout(500)
        dump4 = idb_dump(page)
        moved = page.evaluate("""() => ({count: document.querySelectorAll('#secretGrid .roll-item').length, emptyHidden: document.getElementById('secretEmpty').hidden, rollCountHidden: document.getElementById('rollCount').hidden, rollCount: document.getElementById('rollCount').textContent})""")
        check('필름롤로 이동 — 비밀 저장소에서 삭제(0건) · 일반 필름롤 1장(카운트 1) · 빈 안내 표시',
              dump4['secCount'] == 0 and dump4['photosCount'] == 1 and moved['count'] == 0 and not moved['emptyHidden']
              and not moved['rollCountHidden'] and moved['rollCount'] == '1', f'{dump4["secCount"]}/{dump4["photosCount"]} / {moved}')

        # F-3) 두 번째 비밀 사진 → 영구 삭제
        page.click('#secretCloseBtn')
        page.wait_for_timeout(250)
        save_secret(page)
        page.click('#vaultBtn')
        page.wait_for_function("() => document.querySelectorAll('#secretGrid .roll-item').length === 1", timeout=8000)
        page.click('#secretGrid .roll-item')
        page.wait_for_function("() => !document.getElementById('secretViewerBackdrop').hidden", timeout=5000)
        page.wait_for_timeout(400)
        page.click('#secretDelete')
        armed_txt = page.inner_text('#secretDelete')
        clear_toast(page)
        page.click('#secretDelete')
        page.wait_for_function("() => document.getElementById('toast').textContent.indexOf('비밀 사진을 지웠어요') >= 0", timeout=6000)
        page.wait_for_timeout(400)
        dump5 = idb_dump(page)
        check('영구 삭제 — 첫 클릭 확인("한 번 더 누르면 삭제") → 두 번째 클릭 삭제 · secret_photos 0건 · 빈 안내',
              armed_txt == '한 번 더 누르면 삭제' and dump5['secCount'] == 0
              and page.evaluate("() => document.querySelectorAll('#secretGrid .roll-item').length === 0 && !document.getElementById('secretEmpty').hidden"), f'{armed_txt} / sec {dump5["secCount"]}')

        # F-4) 전체 갤러리로 내보내기 (진행률·완료·원본 삭제 선택) — 비밀 사진 2장 저장 후 한 번에
        page.click('#secretCloseBtn')
        page.wait_for_timeout(200)
        save_secret(page)
        save_secret(page)
        dl_before = len(downloads)
        page.click('#vaultBtn')
        page.wait_for_function("() => document.querySelectorAll('#secretGrid .roll-item').length === 2", timeout=8000)
        clear_toast(page)
        page.click('#secretExportAll')
        page.wait_for_function("() => document.getElementById('toast').textContent.indexOf('갤러리로 내보냈어요') >= 0", timeout=15000)
        page.wait_for_timeout(500)
        deadline = time.time() + 4
        while len(downloads) < dl_before + 2 and time.time() < deadline:
            page.wait_for_timeout(120)
        exp_all = downloads[dl_before:]
        vb = page.evaluate("""() => ({progHidden: document.getElementById('secretProgress').hidden, prog: document.getElementById('secretProgress').textContent,
            barHidden: document.getElementById('vaultExportBar').hidden, barOpts: Array.from(document.querySelectorAll('#vaultExportBar .vbtn')).map(x => x.textContent.trim()),
            quota: document.getElementById('secretQuota').textContent, toast: document.getElementById('toast').textContent})""")
        names_ok = len(exp_all) == 2 and all(n['name'].startswith('lumi_') and n['name'].endswith('.jpg') for n in exp_all) and exp_all[0]['name'] != exp_all[1]['name']
        check('전체 갤러리로 내보내기 — 비밀 사진 2장이 서로 다른 파일명(lumi_*_01.jpg · _02.jpg)으로 다운로드 · 진행률/완료 "2/2장을 갤러리로 내보냈어요" · 그다음 "복사만 / 비밀 폴더에서 삭제" 선택',
              names_ok and (not vb['progHidden']) and '2/2' in vb['prog'] and '내보냈어요' in vb['prog']
              and (not vb['barHidden']) and vb['barOpts'] == ['복사만 (원본 두기)', '비밀 폴더에서 삭제'] and '무료 체험 2/3' in vb['quota'],
              f'{exp_all} / prog {vb["prog"]} / bar {vb["barOpts"]} / quota {vb["quota"]}')
        page.click('#vaultExportKeep')
        page.wait_for_timeout(300)
        dump6 = idb_dump(page)
        check('전체 내보내기 후 "복사만" — 원본 2장 그대로 유지 · 선택 닫힘',
              dump6['secCount'] == 2 and page.evaluate("() => document.getElementById('vaultExportBar').hidden"), f'sec {dump6["secCount"]}')
        # 다시 전체 내보내기 → "비밀 폴더에서 삭제"
        dl_before = len(downloads)
        page.click('#secretExportAll')
        page.wait_for_function("() => document.getElementById('toast').textContent.indexOf('갤러리로 내보냈어요') >= 0", timeout=15000)
        page.wait_for_timeout(400)
        deadline = time.time() + 4
        while len(downloads) < dl_before + 2 and time.time() < deadline:
            page.wait_for_timeout(120)
        clear_toast(page)
        page.click('#vaultExportDrop')
        page.wait_for_function("() => document.getElementById('toast').textContent.indexOf('갤러리로 모두 옮기고 비밀 폴더를 비웠어요') >= 0", timeout=6000)
        page.wait_for_timeout(400)
        dump7 = idb_dump(page)
        check('전체 내보내기 후 "비밀 폴더에서 삭제" — 다운로드 2건 · secret_photos 0건 · 일반 필름롤 1장은 그대로',
              len(downloads) == dl_before + 2 and dump7['secCount'] == 0 and dump7['photosCount'] == 1, f'dl {len(downloads) - dl_before} / sec {dump7["secCount"]} / photos {dump7["photosCount"]}')

        # F-5) PIN 변경 (재암호화) — 한 장 더 저장한 뒤 변경
        page.click('#secretCloseBtn')
        page.wait_for_timeout(200)
        save_secret(page)
        page.click('#vaultBtn')
        page.wait_for_function("() => document.querySelectorAll('#secretGrid .roll-item').length === 1", timeout=8000)
        page.click('#secretChangePin')
        page.wait_for_function("() => !document.getElementById('pinBackdrop').hidden", timeout=5000)
        vt = page.inner_text('#pinTitle')
        press_pin(page, ['1', '2', '3', '4'], settle=False)
        page.wait_for_function("() => document.getElementById('pinTitle').textContent === '새 PIN 만들기'", timeout=8000)
        page.wait_for_timeout(200)
        press_pin(page, ['5', '5', '5', '5'], settle=False)
        page.wait_for_timeout(500)
        press_pin(page, ['5', '5', '5', '5'], settle=False)
        page.wait_for_function("() => document.getElementById('pinBackdrop').hidden", timeout=10000)
        page.wait_for_timeout(600)
        v2 = page.evaluate("() => { const im = document.querySelector('#secretGrid img'); return {count: document.querySelectorAll('#secretGrid .roll-item').length, ok: !!(im && im.complete && im.naturalWidth > 0)}; }")
        check('PIN 변경 — 지금 PIN 확인 → 새 PIN(5555) 두 번 입력 → 기존 사진 새 키로 재암호화 후 그대로 1장 표시',
              vt == '지금 쓰는 PIN 입력' and v2['count'] == 1 and v2['ok'], f'{vt} / {v2}')

        # F-6) 전체 비우기(2단계 확인) — 경고 문구에 "먼저 갤러리로 내보내세요"
        clear_toast(page)
        page.click('#secretWipeBtn')
        armed_w = page.inner_text('#secretWipeBtn')
        wipe_toast = page.inner_text('#toast')
        clear_toast(page)
        page.click('#secretWipeBtn')
        page.wait_for_function("() => document.getElementById('toast').textContent.indexOf('비밀 폴더를 모두 비웠어요') >= 0", timeout=6000)
        page.wait_for_timeout(400)
        dump8 = idb_dump(page)
        check('전체 비우기 — 확인("한 번 더 누르면 비움") + 토스트에 "지우기 전에 먼저 갤러리로 내보내세요" 경고 → 두 번째 클릭 · secret_photos 0건 · 일반 필름롤(1장)은 그대로',
              armed_w == '한 번 더 누르면 비움' and '갤러리로 내보내세요' in wipe_toast and dump8['secCount'] == 0 and dump8['photosCount'] == 1,
              f'{armed_w} / {wipe_toast[:60]} / sec {dump8["secCount"]} / photos {dump8["photosCount"]}')

        # 새로고침 → 새 PIN(5555) 확인 · 잠그기 · 잊음 초기화
        page.reload(wait_until='networkidle')
        wait_ready(page)
        page.click('#vaultBtn')
        page.wait_for_function("() => !document.getElementById('pinBackdrop').hidden", timeout=5000)
        press_pin(page, ['5', '5', '5', '5'], settle=False)
        page.wait_for_function("() => !document.getElementById('secretBackdrop').hidden", timeout=10000)
        page.wait_for_timeout(300)
        v3 = page.evaluate("() => ({open: !document.getElementById('secretBackdrop').hidden, empty: !document.getElementById('secretEmpty').hidden})")
        check('PIN 변경 후 새로고침 — 새 PIN(5555)으로 잠금 해제 성공 · 폴더는 비어 있음', v3['open'] and v3['empty'], v3)
        page.click('#secretLockBtn')
        page.wait_for_timeout(400)
        st_lock = secret_state(page)
        lock2 = page.evaluate("() => ({vaultHidden: document.getElementById('secretBackdrop').hidden, badgeHidden: document.getElementById('vfSecretBadge').hidden, toast: document.getElementById('toast').textContent})")
        check('잠그기 버튼 — 비밀 폴더 닫힘 · 잠금 상태(키 파기) · 모드 OFF · 배지 숨김',
              (not st_lock['unlocked']) and (not st_lock['enabled']) and lock2['vaultHidden'] and lock2['badgeHidden'], f'{st_lock} / {lock2}')
        page.click('#vaultBtn')
        page.wait_for_function("() => !document.getElementById('pinBackdrop').hidden", timeout=5000)
        page.click('#pinForgot')
        arm_f = page.inner_text('#pinForgot')
        page.click('#pinForgot')
        page.wait_for_function("() => document.getElementById('toast').textContent.indexOf('비밀 폴더를 초기화했어요') >= 0", timeout=6000)
        page.wait_for_timeout(300)
        st_reset = secret_state(page)
        meta_after = page.evaluate("() => localStorage.getItem('retroon_secret_v1')")
        check('PIN 잊음 → 확인 후 초기화 — PIN 메타 삭제(hasPin false) · 다시 설정 가능 상태',
              '한 번 더 누르면 비밀 폴더 전체 삭제' in arm_f and (not st_reset['hasPin']) and (not st_reset['unlocked']) and meta_after is None, f'{arm_f} / {st_reset}')

        # 일반 모드 저장 회귀 (다운로드 1건 + 필름롤)
        dl_before = len(downloads)
        page.click('#shutterBtn')
        page.wait_for_function("() => !document.getElementById('savedBackdrop').hidden", timeout=20000)
        page.wait_for_timeout(300)
        deadline = time.time() + 4
        while len(downloads) <= dl_before and time.time() < deadline:
            page.wait_for_timeout(120)
        page.click('#savedClose')
        check('일반 모드 저장 회귀 — 다운로드 1건 · 저장 완료 모달 · 필름롤 2장',
              len(downloads) == dl_before + 1 and page.evaluate("() => document.getElementById('rollCount').textContent") == '2',
              f'dl {len(downloads) - dl_before}')

        check('비밀저장소 시나리오 — 콘솔 오류 0 · pageerror 0 · 4xx/5xx 0 · 가로 넘침 0',
              not logs['console'] and not logs['pageerror'] and not logs['bad']
              and page.evaluate("() => document.documentElement.scrollWidth <= 390"),
              f"console {logs['console'][:3]} / pageerror {logs['pageerror'][:2]} / bad {logs['bad'][:3]}")
        ctx.close()

        # ═════════ F2) PRO 게이트: 비밀 폴더 무료 3장 → 4번째 PRO 모달 (새 컨텍스트) ═════════
        plogs = {'console': [], 'pageerror': [], 'bad': [], 'req': []}
        pdls = []
        pctx, ppage = new_ctx(browser, 'ko-KR', 'Asia/Seoul', GEO['seoul'], True, plogs, pdls)
        ppage.goto(URL, wait_until='networkidle')
        wait_ready(ppage)
        ppage.click('#modeSecretBtn')
        ppage.wait_for_function("() => !document.getElementById('pinBackdrop').hidden", timeout=5000)
        press_pin(ppage, ['2', '4', '6', '8'], settle=False)
        ppage.wait_for_timeout(400)
        press_pin(ppage, ['2', '4', '6', '8'], settle=False)
        ppage.wait_for_function("() => document.getElementById('pinBackdrop').hidden", timeout=8000)
        ppage.wait_for_timeout(300)
        for i in range(3):
            save_secret(ppage)
        d3 = idb_dump(ppage)
        q3 = ppage.evaluate("() => ({count: document.getElementById('vaultCount').textContent, pro: window.__RETROON__.pro()})")
        check('PRO 게이트 준비 — 비밀 폴더 무료 체험 3장 저장 성공 · 다운로드 0건 · 개수 3 · canSaveSecret false(무료 한도 도달)',
              d3['secCount'] == 3 and len(pdls) == 0 and q3['count'] == '3' and q3['pro']['freeLimit'] == 3 and q3['pro']['canSaveSecret'] is False,
              f"sec {d3['secCount']} / dl {len(pdls)} / {q3}")
        # 4번째 저장 시도
        clear_toast(ppage)
        ppage.click('#shutterBtn')
        ppage.wait_for_function("() => !document.getElementById('proBackdrop').hidden", timeout=15000)
        ppage.wait_for_timeout(300)
        pro1 = ppage.evaluate("""() => { const m = document.getElementById('proModal'); const r = m.getBoundingClientRect();
          return { title: document.getElementById('proTitle').textContent, reason: document.getElementById('proReason').textContent,
                   badges: Array.from(m.querySelectorAll('.pro-pill')).map(x => x.textContent.trim()),
                   plans: Array.from(m.querySelectorAll('.pro-plan strong')).map(x => x.textContent.trim()),
                   benefits: Array.from(m.querySelectorAll('.pro-benefits li')).map(x => x.textContent.trim()),
                   noCharge: m.querySelector('.pro-nocharge').textContent, toast: document.getElementById('toast').textContent,
                   box: {t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right)},
                   inputs: m.querySelectorAll('input, select, textarea, form').length, scrollW: document.documentElement.scrollWidth }; }""")
        page_shot = os.path.join(SHOTDIR, 'retroon_pro_modal.png')
        hide_toast(ppage)
        ppage.wait_for_timeout(120)
        ppage.screenshot(path=page_shot)
        d4 = idb_dump(ppage)
        check('4번째 비밀 사진 저장 → "🔒 PRO로 무제한 잠금 해제 (준비 중)" 모달 · 3장 안내 · 저장되지 않음(3장 유지 · 다운로드 0건)',
              pro1['title'] == '🔒 PRO로 무제한 잠금 해제 (준비 중)' and '3장' in pro1['reason'] and '무료' in pro1['reason']
              and d4['secCount'] == 3 and len(pdls) == 0 and 'PRO 무제한은 준비 중' in pro1['toast'],
              f"title {pro1['title']} / sec {d4['secCount']} / dl {len(pdls)} / toast {pro1['toast']}")
        check('PRO 요금제 모달 — "출시 예정 · 현재 실제 결제되지 않음" · 월 2,900원 / 연 29,000원(준비 중) · 혜택 3종(비밀 폴더 무제한·AI 월 기본 크레딧·추가 크레딧 팩) · 결제 입력칸 0 · 화면 안',
              '현재 실제 결제되지 않음' in pro1['badges'][0] and pro1['plans'] == ['월 2,900원', '연 29,000원']
              and len(pro1['benefits']) == 3 and any('비밀 폴더 무제한' in b for b in pro1['benefits']) and any('AI 스튜디오 월 기본 크레딧' in b for b in pro1['benefits'])
              and any('추가 크레딧 팩' in b for b in pro1['benefits']) and '결제가 진행되지 않아요' in pro1['noCharge']
              and pro1['inputs'] == 0 and pro1['scrollW'] <= 390 and pro1['box']['l'] >= 0 and pro1['box']['r'] <= 390 and pro1['box']['t'] >= 0,
              pro1)
        # 가짜 결제 0 — requestCheckout not-ready
        chk = ppage.evaluate("() => window.__RETROON__.pro().checkout")
        check('가짜 결제 0 — RetroPro.ready=false · isPro=false · requestCheckout() → {ok:false, reason:"not-ready"} · 결제 버튼/링크 0',
              chk and chk.get('ok') is False and chk.get('reason') == 'not-ready'
              and ppage.evaluate("() => window.__RETROON__.pro().ready === false && window.__RETROON__.pro().isPro === false")
              and ppage.evaluate("() => !document.querySelector('#proModal a[href], #proModal iframe, #proModal script, #proModal input')"), chk)
        # 알림 받기 토글
        ppage.click('#proNotifyBtn')
        ppage.wait_for_timeout(250)
        n1 = ppage.evaluate("() => ({text: document.getElementById('proNotifyBtn').textContent, on: document.getElementById('proNotifyBtn').classList.contains('is-on'), ls: localStorage.getItem('retroon_pro_notify_v1')})")
        check('PRO 모달 "출시 알림 받기 (준비 중)" 토글 — 버튼 상태·로컬 저장만(외부 전송 0)',
              '✓' in n1['text'] and n1['on'] and n1['ls'] and 'pro' in n1['ls'], n1)
        ppage.click('#proNotifyBtn')
        ppage.wait_for_timeout(200)
        ppage.click('#proCloseBtn')
        ppage.wait_for_timeout(250)
        check('PRO 모달 닫기 → 닫힘', ppage.evaluate("() => document.getElementById('proBackdrop').hidden"))
        # 기존 3장 열람·내보내기·삭제는 무료 (PRO 모달 없이)
        ppage.click('#vaultBtn')
        ppage.wait_for_function("() => document.querySelectorAll('#secretGrid .roll-item').length === 3", timeout=8000)
        qfull = ppage.evaluate("() => ({quota: document.getElementById('secretQuota').textContent, full: document.getElementById('secretQuota').classList.contains('is-full')})")
        ppage.click('#secretGrid .roll-item')
        ppage.wait_for_function("() => !document.getElementById('secretViewerBackdrop').hidden", timeout=5000)
        ppage.wait_for_timeout(400)
        dl_before = len(pdls)
        ppage.click('#secretExport')
        deadline = time.time() + 5
        while len(pdls) <= dl_before and time.time() < deadline:
            ppage.wait_for_timeout(120)
        pro_open = ppage.evaluate("() => !document.getElementById('proBackdrop').hidden")
        ask_open = ppage.evaluate("() => !document.getElementById('secretExportBar').hidden")
        check('무료 3장 도달 상태에서도 — 기존 사진 열람·갤러리 내보내기·(삭제 선택) 는 PRO 모달 없이 항상 무료 · 무료 체험 3/3 표시',
              '3/3' in qfull['quota'] and qfull['full'] and len(pdls) == dl_before + 1 and (not pro_open) and ask_open, f'{qfull} / dl {len(pdls) - dl_before} / proOpen {pro_open}')
        clear_toast(ppage)
        ppage.click('#secretExportDrop')
        ppage.wait_for_function("() => document.getElementById('toast').textContent.indexOf('갤러리로 옮기고 비밀 폴더에서 삭제했어요') >= 0", timeout=6000)
        ppage.wait_for_timeout(400)
        check('무료 3장 상태에서 삭제(비밀 폴더에서 삭제)도 무료 — 2장으로 줄고 개수·잔여 자동 갱신 (2/3)',
              idb_dump(ppage)['secCount'] == 2 and ppage.evaluate("() => document.getElementById('secretQuota').textContent.indexOf('2/3') >= 0"), '')

        # ═════════ G) ✨ AI 스튜디오 + PRO 모달 ═════════
        ppage.click('#secretCloseBtn')
        ppage.wait_for_timeout(250)
        ppage.click('#aiToolBtn')
        ppage.wait_for_function("() => !document.getElementById('aiBackdrop').hidden", timeout=5000)
        ppage.wait_for_timeout(350)
        ai = ppage.evaluate("""() => { const p = document.getElementById('aiPanel'); const r = p.getBoundingClientRect();
          const cards = Array.from(document.querySelectorAll('#aiList .ai-card')).map(c => ({id: c.dataset.ai, title: c.querySelector('.ai-card-title').textContent,
            pill: c.querySelector('.pro-pill') ? c.querySelector('.pro-pill').textContent : '', credits: c.querySelector('.ai-card-credits').textContent,
            desc: c.querySelector('.ai-card-desc').textContent, tag: c.querySelector('.ai-card-tag').textContent}));
          return { open: !document.getElementById('aiBackdrop').hidden, title: document.getElementById('aiTitle').innerText.trim(), cards,
                   box: {t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right)}, scrollW: document.documentElement.scrollWidth }; }""")
        hide_toast(ppage)
        ppage.wait_for_timeout(120)
        ppage.screenshot(path=os.path.join(SHOTDIR, 'retroon_ai_studio.png'))
        ppage.screenshot(path=os.path.join(SHOTDIR, 'veil_v16_ai.png'))
        titles = [c['title'] for c in ai['cards']]
        check('✨ AI 스튜디오 — 툴 버튼으로 열림 · 4종 카드(초고화질 복원·행인·전선 마법 지우개·조명 다시 비추기·영화 스틸컷 재탄생) · 각 카드 "PRO · 준비 중" 배지 + 예상 크레딧 + 전/후 설명 · 390px 화면 안',
              ai['open'] and len(ai['cards']) == 4 and titles == ['AI 초고화질 복원', 'AI 행인·전선 마법 지우개', 'AI 조명 다시 비추기', 'AI 영화 스틸컷 재탄생']
              and all('PRO · 준비 중' in c['pill'] for c in ai['cards']) and all('예상' in c['credits'] and '크레딧 (준비 중)' in c['credits'] for c in ai['cards'])
              and all(len(c['desc']) > 10 and len(c['tag']) > 0 for c in ai['cards']) and ai['scrollW'] <= 390
              and ai['box']['l'] >= 0 and ai['box']['r'] <= 390 and ai['box']['t'] >= 0,
              f"{titles} / {ai['cards'][0] if ai['cards'] else None}")
        # 1번 카드 상세
        ppage.click('#aiList .ai-card[data-ai="upscale"]')
        ppage.wait_for_function("() => !document.getElementById('aiDetailBackdrop').hidden", timeout=5000)
        ppage.wait_for_timeout(300)
        det1 = ppage.evaluate("""() => ({title: document.getElementById('aiDetailTitle').textContent, desc: document.getElementById('aiDetailDesc').textContent,
            before: document.getElementById('aiDetailBefore').textContent, after: document.getElementById('aiDetailAfter').textContent,
            credits: document.getElementById('aiDetailCredits').textContent, presetsHidden: document.getElementById('aiPresetsWrap').hidden,
            nofake: document.querySelector('#aiDetail .ai-nofake').textContent, notify: document.getElementById('aiNotifyBtn').textContent,
            proBtn: document.getElementById('aiDetailProBtn').textContent, hasImg: document.querySelectorAll('#aiPreview img').length })""")
        check('AI 카드 상세(1번) — 제목·설명·BEFORE/AFTER·예상 크레딧·"실제 AI 처리는 아직 연결되지 않았어요" 안내 · 프리셋 영역 숨김(스틸컷 전용) · 알림/PRO 버튼',
              det1['title'] == 'AI 초고화질 복원' and len(det1['desc']) > 10 and len(det1['before']) > 3 and len(det1['after']) > 3
              and '예상 2 크레딧' in det1['credits'] and det1['presetsHidden'] and '연결되지 않았어요' in det1['nofake']
              and '알림 받기' in det1['notify'] and det1['proBtn'] == 'PRO 요금제 보기', det1)
        # 사진 선택 미리보기 (로컬만 · 가짜 AFTER 이미지 없음)
        ppage.set_input_files('#aiFileInput', SAMPLE_IMG)
        ppage.wait_for_function("() => { const im = document.getElementById('aiPreviewImg'); return !document.getElementById('aiPreview').hidden && im && im.complete && im.naturalWidth > 0; }", timeout=6000)
        prev = ppage.evaluate("""() => { const im = document.getElementById('aiPreviewImg'); const soon = document.querySelector('.ai-preview-soon');
            return {src: im.getAttribute('src'), nw: im.naturalWidth, soon: soon ? soon.textContent.trim() : '',
                    imgs: document.querySelectorAll('#aiPreview img').length, canvases: document.querySelectorAll('#aiDetail canvas').length}; }""")
        check('사진 선택 미리보기 — 고른 사진은 로컬 blob: 미리보기로만 표시 · AFTER 칸은 이미지 없이 "준비 중"(가짜 변환 결과 0건)',
              prev['src'].startswith('blob:') and prev['nw'] > 0 and prev['soon'] == '준비 중' and prev['imgs'] == 1 and prev['canvases'] == 0, prev)
        # 알림 받기 토글
        ppage.click('#aiNotifyBtn')
        ppage.wait_for_timeout(250)
        n2 = ppage.evaluate("() => ({text: document.getElementById('aiNotifyBtn').textContent, on: document.getElementById('aiNotifyBtn').classList.contains('is-on'), ls: localStorage.getItem('retroon_pro_notify_v1')})")
        check('AI 상세 "알림 받기 (준비 중)" → "알림 받을게요 ✓" 토글 · 로컬 기억(ai:upscale)',
              '받을게요' in n2['text'] and n2['on'] and 'ai:upscale' in (n2['ls'] or ''), n2)
        ppage.click('#aiDetailClose')
        ppage.wait_for_timeout(250)
        # 4번 카드: 스틸컷 + 인기 변환 스타일 프리셋 5종
        ppage.click('#aiList .ai-card[data-ai="stillcut"]')
        ppage.wait_for_function("() => !document.getElementById('aiDetailBackdrop').hidden && document.getElementById('aiDetailTitle').textContent === 'AI 영화 스틸컷 재탄생'", timeout=5000)
        ppage.wait_for_timeout(300)
        stc = ppage.evaluate("""() => { const w = document.getElementById('aiPresetsWrap'); const chips = Array.from(document.querySelectorAll('#aiPresetChips .ai-preset-chip')).map(c => ({id: c.dataset.preset, text: c.textContent, on: c.classList.contains('is-active')}));
            const r = document.getElementById('aiDetail').getBoundingClientRect();
            return {hidden: w.hidden, note: w.querySelector('.ai-presets-note').textContent, title: w.querySelector('.ai-presets-title').textContent, chips,
                    box: {t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right)}, scrollW: document.documentElement.scrollWidth}; }""")
        check('AI 영화 스틸컷 상세 — 인기 변환 스타일 프리셋 칩 5종(90년대 홍콩 느와르 · 감성 애니·만화 · 빈티지 잡지 표지 · 3D 피규어 · 클래식 흑백 시네마) + "PRO · API 연결 준비 중" 투명 안내',
              (not stc['hidden']) and [c['text'] for c in stc['chips']] == ['90년대 홍콩 느와르', '감성 애니·만화', '빈티지 잡지 표지', '3D 피규어', '클래식 흑백 시네마']
              and stc['chips'][0]['on'] and 'API 연결 준비 중' in stc['note'] and stc['scrollW'] <= 390,
              f"{[c['text'] for c in stc['chips']]} / note {stc['note']} / box {stc['box']}")
        ppage.click('#aiPresetChips .ai-preset-chip[data-preset="anime"]')
        ppage.wait_for_timeout(200)
        ch = ppage.evaluate("() => Array.from(document.querySelectorAll('#aiPresetChips .ai-preset-chip')).map(c => ({id: c.dataset.preset, on: c.classList.contains('is-active'), chk: c.getAttribute('aria-checked')}))")
        check('스타일 프리셋 칩 선택 — "감성 애니·만화"만 활성(aria-checked true) · 가짜 결과 생성 0건(미리보기 AFTER "준비 중" 유지)',
              [c['id'] for c in ch if c['on']] == ['anime'] and all(c['chk'] == ('true' if c['on'] else 'false') for c in ch)
              and ppage.evaluate("() => document.querySelector('.ai-preview-soon').textContent.trim() === '준비 중'"), ch)
        # 상세에서 PRO 요금제 보기
        ppage.click('#aiDetailProBtn')
        ppage.wait_for_function("() => !document.getElementById('proBackdrop').hidden", timeout=5000)
        ppage.wait_for_timeout(250)
        pro2 = ppage.evaluate("() => ({title: document.getElementById('proTitle').textContent, reason: document.getElementById('proReason').textContent, badge: document.getElementById('proSoonBadge').textContent, plans: Array.from(document.querySelectorAll('.pro-plan strong')).map(x => x.textContent.trim())})")
        check('AI 상세 → "PRO 요금제 보기" — "✨ AI 스튜디오는 PRO 전용 (준비 중)" 이유 안내 · 요금제 월 2,900원/연 29,000원 · "현재 실제 결제되지 않음"',
              pro2['title'] == '✨ AI 스튜디오는 PRO 전용 (준비 중)' and len(pro2['reason']) > 10 and '실제 결제되지 않음' in pro2['badge'] and pro2['plans'] == ['월 2,900원', '연 29,000원'], pro2)
        ppage.click('#proCloseBtn')
        ppage.wait_for_timeout(200)
        ppage.click('#aiDetailClose')
        ppage.wait_for_timeout(200)
        ppage.click('#aiClose')
        ppage.wait_for_timeout(200)
        aist = ppage.evaluate("() => ({panelHidden: document.getElementById('aiBackdrop').hidden, detailHidden: document.getElementById('aiDetailBackdrop').hidden, proHidden: document.getElementById('proBackdrop').hidden, flag: window.__RETROON__.ai(), run: null})")
        run_res = ppage.evaluate("async () => { const r = await window.RetroAIStudio.run('upscale', { sample: true }); return r; }")
        check('AI 스튜디오 스텁 — RetroAIStudio.ready=false · apiConnected=false · run() → {ok:false, reason:"not-ready"} (가짜 AI 결과 0건) · 닫기 동작',
              aist['panelHidden'] and aist['detailHidden'] and aist['proHidden'] and aist['flag']['ready'] is False and aist['flag']['apiConnected'] is False
              and aist['flag']['items'] == ['upscale', 'eraser', 'relight', 'stillcut']
              and run_res and run_res.get('ok') is False and run_res.get('reason') == 'not-ready', f'{aist} / run {run_res}')
        check('PRO 게이트 시나리오 — 콘솔 오류 0 · pageerror 0 · 4xx/5xx 0 · 가로 넘침 0',
              not plogs['console'] and not plogs['pageerror'] and not plogs['bad'] and ppage.evaluate("() => document.documentElement.scrollWidth <= 390"),
              f"console {plogs['console'][:3]} / pageerror {plogs['pageerror'][:2]} / bad {plogs['bad'][:3]}")
        pctx.close()


        # ═════════ J) 🎨 환경별 아트 모드 10종 + ❄️ 눈송이 · 🌧 비 감성 세기 조절 ═════════
        alogs = {'console': [], 'pageerror': [], 'bad': [], 'req': []}
        adls = []
        actx, apage = new_ctx(browser, 'ko-KR', 'Asia/Seoul', GEO['seoul'], True, alogs, adls)
        apage.goto(URL, wait_until='networkidle')
        wait_ready(apage)
        art0 = apage.evaluate("""() => {
          const chips = Array.from(document.querySelectorAll('#artStrip .achip')).map(c => ({id: c.dataset.art, text: c.querySelector('.achip-name').textContent, ic: c.querySelector('.achip-ic').textContent}));
          const st = document.getElementById('artStrip');
          const r = document.querySelector('#artStrip .achip').getBoundingClientRect();
          return { label: document.querySelector('#artStrip .art-label').textContent, chips, scrollable: st.scrollWidth > st.clientWidth + 5, fchips: document.querySelectorAll('#filterStrip .fchip').length,
                   moodHidden: document.getElementById('artMoodWrap').hidden, scrollW: document.documentElement.scrollWidth,
                   rect: {t: Math.round(r.top), b: Math.round(r.bottom), h: Math.round(r.height)} };
        }""")
        want = [('', '◯', '원본 · 내추럴'), ('portrait', '👤', '인물'), ('night', '🌙', '야경'), ('cafe', '☕', '카페'), ('food', '🍽', '음식'), ('sunset', '🌅', '노을'),
                ('rainy', '🌧', '비 감성'), ('travel', '🌊', '여행'), ('neon', '🏙', '네온'), ('snow', '❄️', '눈 감성'), ('sunny', '☀️', '맑은 날')]
        got = [(c['id'], c['ic'], c['text']) for c in art0['chips']]
        check('🎨 아트 스트립 — 화이트 매거진 썸네일 캐러셀 "🎨 아트 모드" 라벨 + "원본 · 내추럴" + 10종(인물·야경·카페·음식·노을·비 감성·여행·네온·눈 감성·맑은 날) · 기존 필름 10종 그대로 · 첫 화면 390px 안 · 세기 슬라이더 숨김 · 가로 넘침 0',
              art0['label'] == '🎨 아트 모드' and got == want and art0['scrollable'] and art0['moodHidden'] and art0['scrollW'] <= 390 and art0['fchips'] == 10,
              f"{art0['label']} / fchips {art0['fchips']} / {got}")
        base = sig(apage)
        mode_expect = [('portrait', 'cream'), ('night', 'seoul'), ('cafe', 'cafe400'), ('food', 'dispo800'), ('sunset', 'sunset160'),
                       ('rainy', 'seoul'), ('travel', 'summer'), ('neon', 'hongdae'), ('snow', 'europe'), ('sunny', 'summer')]
        hashes = set()
        all_ok = True
        details = []
        for mid, flt in mode_expect:
            apage.click(f'#artStrip .achip[data-art="{mid}"]')
            apage.wait_for_timeout(420)
            st = apage.evaluate("""() => ({ active: Array.from(document.querySelectorAll('#artStrip .achip.is-active')).map(c => c.dataset.art),
                filter: (document.querySelector('.fchip.is-active') || {}).dataset ? document.querySelector('.fchip.is-active').dataset.id : '',
                toast: document.getElementById('toast').textContent,
                moodHidden: document.getElementById('artMoodWrap').hidden,
                moodLabel: document.getElementById('artMoodLabel').textContent,
                moodVal: document.getElementById('artMoodVal').textContent,
                grain: document.getElementById('grainRange').value, exposure: document.getElementById('exposureRange').value,
                scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight })""")
            sg = sig(apage)
            hashes.add(sg['h'])
            ok = st['active'] == [mid] and st['filter'] == flt and f'아트 모드' in st['toast'] and st['scrollW'] <= 390 and st['scrollH'] <= 844
            if mid in ('snow', 'rainy'):
                ok = ok and (not st['moodHidden']) and st['moodVal'] == '45%' and st['moodLabel'] == ('눈송이' if mid == 'snow' else '비 감성')
            else:
                ok = ok and st['moodHidden']
            if mid == 'portrait':
                ok = ok and st['grain'] == '24' and st['exposure'] == '15'
            if mid == 'snow':
                ok = ok and st['grain'] == '18' and st['exposure'] == '10'
            all_ok = all_ok and ok
            details.append(f"{mid}:{st['filter']}:{sg['h']}")
        check('10종 원터치 적용 — 칩을 탭하면 필름·그레인·노출·빛샘·비네트·할레이션이 한 번에 바뀌고 미리보기 즉시 반영(10종 모두 다른 결과·390×844 안)',
              all_ok and len(hashes) == 10 and base['h'] not in hashes, ' / '.join(details[:6]))
        # ❄️ 눈 감성 세기 슬라이더 0 / 45 / 100
        apage.click('#artStrip .achip[data-art="snow"]')
        apage.wait_for_timeout(450)
        snow_mood = apage.evaluate("""() => { const w = document.getElementById('artMoodWrap'); const r = w.getBoundingClientRect(); const rg = document.getElementById('artMoodRange');
            return {hidden: w.hidden, label: document.getElementById('artMoodLabel').textContent, val: document.getElementById('artMoodVal').textContent, rv: rg.value, min: rg.min, max: rg.max,
                    box: {t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right)}, scrollH: document.documentElement.scrollHeight }; }""")
        def set_mood(v):
            apage.evaluate("""(v) => { const r = document.getElementById('artMoodRange'); r.value = String(v); r.dispatchEvent(new Event('input', { bubbles: true })); }""", v)
            apage.wait_for_timeout(450)
        set_mood(0); s0 = sig(apage)
        set_mood(45); s45 = sig(apage)
        set_mood(100); s100 = sig(apage)
        ov = apage.evaluate("() => ({val: document.getElementById('artMoodVal').textContent, scrollH: document.documentElement.scrollHeight, scrollW: document.documentElement.scrollWidth})")
        check('❄️ 눈 감성 — "눈송이" 슬라이더 0~100% 기본 45% · 0%/45%/100% 미리보기가 각각 달라지고(눈송이 보케 밀도·크기·투명도 연동) 올릴수록 화사해짐(평균 밝기 증가) · 390×844 안',
              (not snow_mood['hidden']) and snow_mood['label'] == '눈송이' and snow_mood['val'] == '45%' and snow_mood['rv'] == '45'
              and snow_mood['min'] == '0' and snow_mood['max'] == '100' and snow_mood['scrollH'] <= 844
              and len({s0['h'], s45['h'], s100['h']}) == 3 and s100['mean'] > s0['mean'] + 1.0
              and snow_mood['box']['l'] >= 0 and snow_mood['box']['r'] <= 390,
              f"slider {snow_mood} / means 0%={s0['mean']} 45%={s45['mean']} 100%={s100['mean']}")
        # 저장 캔버스에도 슬라이더 값 그대로 반영 (다운로드 2장 비교)
        clear_toast(apage)
        set_mood(0)
        dl_before = len(adls)
        apage.click('#shutterBtn')
        apage.wait_for_function("() => !document.getElementById('savedBackdrop').hidden", timeout=20000)
        deadline = time.time() + 5
        while len(adls) <= dl_before and time.time() < deadline:
            apage.wait_for_timeout(120)
        time.sleep(0.3)
        apage.click('#savedClose'); apage.wait_for_timeout(200)
        with open(adls[-1]['path'], 'rb') as f:
            b0 = f.read()
        set_mood(100)
        dl_before = len(adls)
        apage.click('#shutterBtn')
        apage.wait_for_function("() => !document.getElementById('savedBackdrop').hidden", timeout=20000)
        deadline = time.time() + 5
        while len(adls) <= dl_before and time.time() < deadline:
            apage.wait_for_timeout(120)
        apage.click('#savedClose'); apage.wait_for_timeout(200)
        with open(adls[-1]['path'], 'rb') as f:
            b100 = f.read()
        check('저장 캔버스 반영 — ❄️ 눈 감성 0% 저장본과 100% 저장본이 서로 다름(JPEG · 픽셀 내용 다름) · 파일명 lumi_*.jpg · 일반 모드라 다운로드 정상',
              len(adls) == 2 and b0[:3] == b'\xff\xd8\xff' and b100[:3] == b'\xff\xd8\xff' and b0 != b100 and abs(len(b100) - len(b0)) > 2000
              and adls[-1]['name'].startswith('lumi_'),
              f"name {adls[-1]['name'] if adls else None} / size {len(b0)} → {len(b100)}")
        # 🌧 비 감성 세기 슬라이더
        apage.click('#artStrip .achip[data-art="rainy"]')
        apage.wait_for_timeout(450)
        rain_mood = apage.evaluate("() => ({hidden: document.getElementById('artMoodWrap').hidden, label: document.getElementById('artMoodLabel').textContent, val: document.getElementById('artMoodVal').textContent})")
        hide_toast(apage)
        apage.wait_for_timeout(150)
        apage.screenshot(path=os.path.join(SHOTDIR, 'veil_v16_art_rain.png'))
        set_mood(0); r0 = sig(apage)
        set_mood(45); r45 = sig(apage)
        set_mood(100); r100 = sig(apage)
        rain_end = apage.evaluate("() => ({val: document.getElementById('artMoodVal').textContent, hidden: document.getElementById('artMoodWrap').hidden})")
        check('🌧 비 감성 — "비 감성" 슬라이더 0~100% 기본 45% · 0%/45%/100% 미리보기가 각각 달라지고(틸 워시·물방울·사선 빗줄기·빛번짐 세기 연동)',
              (not rain_mood['hidden']) and rain_mood['label'] == '비 감성' and rain_mood['val'] == '45%' and rain_end['val'] == '100%' and len({r0['h'], r45['h'], r100['h']}) == 3 and r0['h'] != r100['h'],
              f"slider {rain_mood} / hashes 0%={r0['h']} 45%={r45['h']} 100%={r100['h']} / means 0%={r0['mean']} 45%={r45['mean']} 100%={r100['mean']}")
        # 같은 칩 다시 누르면 해제 · 필름 직접 선택해도 해제
        apage.evaluate("() => { const r = document.getElementById('artMoodRange'); r.value = '45'; r.dispatchEvent(new Event('input', { bubbles: true })); }")
        clear_toast(apage)
        apage.click('#artStrip .achip[data-art="rainy"]')
        apage.wait_for_timeout(400)
        off = apage.evaluate("() => ({active: Array.from(document.querySelectorAll('#artStrip .achip.is-active')).map(c => c.dataset.art), moodHidden: document.getElementById('artMoodWrap').hidden, toast: document.getElementById('toast').textContent, hasMood: document.getElementById('app').classList.contains('has-art-mood'), scrollH: document.documentElement.scrollHeight})")
        check('아트 모드 해제 — 같은 칩을 다시 탭하면 해제(활성 = 원본 칩만 · 슬라이더 숨김 · 토스트 "아트 모드를 해제했어요") · 390×844 복귀',
              off['active'] == [''] and off['moodHidden'] and '해제했어요' in off['toast'] and (not off['hasMood']) and off['scrollH'] <= 844, off)
        apage.click('#artStrip .achip[data-art="cafe"]')
        apage.wait_for_timeout(400)
        apage.click('.mtab[data-mtab="film"]')
        apage.wait_for_timeout(350)
        apage.click('#filterStrip .fchip[data-id="bw400"]')
        apage.wait_for_timeout(400)
        mixed = apage.evaluate("() => ({active: Array.from(document.querySelectorAll('#artStrip .achip.is-active')).map(c => c.dataset.art), filter: document.querySelector('.fchip.is-active').dataset.id, moodHidden: document.getElementById('artMoodWrap').hidden})")
        check('아트 모드 후 필름 탭에서 필름을 직접 고르면 아트 강조 해제(필터 bw400 적용 · 원본 칩 활성)', mixed['active'] == [''] and mixed['filter'] == 'bw400' and mixed['moodHidden'], mixed)
        shot = apage.screenshot(path=os.path.join(SHOTDIR, 'retroon_art_modes.png'))
        check('아트 모드 시나리오 — 콘솔 오류 0 · pageerror 0 · 4xx/5xx 0 · 가로 넘침 0',
              not alogs['console'] and not alogs['pageerror'] and not alogs['bad'] and apage.evaluate("() => document.documentElement.scrollWidth <= 390"),
              f"console {alogs['console'][:3]} / pageerror {alogs['pageerror'][:2]} / bad {alogs['bad'][:3]}")
        actx.close()

        # ═════════ H) 📍 GPS 국가 자동 전환 ═════════
        geo_cases = [
            ('seoul', 'ko-KR', 'Asia/Seoul', GEO['seoul'], True, 'ko', '📍 현위치 한국', 'ko'),
            ('tokyo', 'ja-JP', 'Asia/Tokyo', GEO['tokyo'], True, 'ja', '📍 現在地 日本', 'ja'),
            ('ny', 'en-US', 'America/New_York', GEO['ny'], True, 'en', '📍 Location US', 'us'),
            ('london', 'en-GB', 'Europe/London', GEO['london'], True, 'en', '📍 Location Global', 'global'),
        ]
        for key, loc, tz, geo, grant, exp_lang, exp_badge, exp_region in geo_cases:
            glogs = {'console': [], 'pageerror': [], 'bad': [], 'req': []}
            gctx, gpage = new_ctx(browser, loc, tz, geo, grant, glogs, [])
            gpage.goto(URL, wait_until='networkidle')
            wait_ready(gpage)
            gpage.wait_for_function("() => { const g = window.__RETROON__ && window.__RETROON__.geo(); return g && g.src === 'gps' && !g.locating; }", timeout=9000)
            gpage.wait_for_timeout(250)
            gi = gpage.evaluate("""() => { const b = document.getElementById('geoBtn'); const r = b.getBoundingClientRect();
              return { text: b.textContent.trim(), region: b.dataset.geoRegion, mode: b.dataset.geoMode, src: b.dataset.geoSrc,
                       manual: b.classList.contains('is-manual'), title: b.title, lang: document.documentElement.lang,
                       langBtn: document.getElementById('langBtn').textContent, inView: r.top >= 0 && r.bottom <= 844 && r.left >= 0 && r.right <= 390,
                       scrollW: document.documentElement.scrollWidth }; }""")
            check(f'GPS [{key}] — 언어 {exp_lang.upper()} 자동 전환 · 배지 "{exp_badge}" · region {exp_region} · src gps · 수동 아님 · 화면 안 · 가로 넘침 0',
                  gi['text'] == exp_badge and gi['region'] == exp_region and gi['src'] == 'gps' and gi['mode'] == 'auto' and not gi['manual']
                  and gi['lang'] == exp_lang and gi['langBtn'] == exp_lang.upper() and gi['inView'] and gi['scrollW'] <= 390, gi)
            if key in ('seoul', 'tokyo', 'ny'):
                gpage.screenshot(path=os.path.join(SHOTDIR, f'retroon_geo_{key}.png'))
            FONT_HOSTS = ('cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com')
            ext = [u for u in glogs['req'] if not u.startswith(URL) and '127.0.0.1' not in u
                   and not any(h in u for h in FONT_HOSTS) and not u.startswith(('about:', 'blob:', 'data:'))]
            self_origin = [u for u in glogs['req'] if u.startswith(URL)]
            check(f'GPS [{key}] — 외부 API/타사 요청 0건(글꼴 CDN 제외 · 모든 요청 자기 출처) · 콘솔 오류 0',
                  len(ext) == 0 and not glogs['console'] and not glogs['pageerror'] and len(self_origin) >= 3, f'ext {ext[:4]} / console {glogs["console"][:2]}')
            gctx.close()

        flogs = {'console': [], 'pageerror': [], 'bad': [], 'req': []}
        fctx, fpage = new_ctx(browser, 'ko-KR', 'Asia/Seoul', None, False, flogs, [])
        fpage.goto(URL, wait_until='networkidle')
        wait_ready(fpage)
        fpage.wait_for_function("() => { const g = window.__RETROON__ && window.__RETROON__.geo(); return g && !g.locating && g.lastErr; }", timeout=9000)
        fi = fpage.evaluate("""() => { const b = document.getElementById('geoBtn'); return { text: b.textContent.trim(), region: b.dataset.geoRegion, src: b.dataset.geoSrc, mode: b.dataset.geoMode, lang: document.documentElement.lang, title: b.title, st: window.__RETROON__.geo() }; }""")
        check('GPS 거부 폴백 — 위치 권한 거부/실패 시 조용히 타임존 결과 유지: ko · "📍 현위치 한국" · 툴팁에 권한 없음 안내',
              fi['text'] == '📍 현위치 한국' and fi['region'] == 'ko' and fi['src'] == 'tz' and fi['lang'] == 'ko' and fi['mode'] == 'auto'
              and fi['st']['lastErr'] in ('denied', 'fail') and ('권한' in fi['title'] or '실패' in fi['title']) and not flogs['console'], fi)
        fpage.click('#langBtn')
        fpage.wait_for_timeout(400)
        mi = fpage.evaluate("""() => { const b = document.getElementById('geoBtn'); return { lang: document.documentElement.lang, text: b.textContent.trim(), manual: b.classList.contains('is-manual'), mode: b.dataset.geoMode, region: b.dataset.geoRegion, title: b.title, border: getComputedStyle(b).borderTopStyle, ls: localStorage.getItem('retroon_langmode_v1') }; }""")
        check('수동 언어 선택 — EN으로 전환 · 배지 점선(dashed)+수동 툴팁 "Manual: EN · Detected location: Korea" · langMode=manual',
              mi['lang'] == 'en' and mi['manual'] and mi['mode'] == 'manual' and mi['ls'] == 'manual' and mi['border'] == 'dashed'
              and mi['text'] == '📍 Location Korea' and 'Manual' in mi['title'] and 'Korea' in mi['title'], mi)
        fpage.reload(wait_until='networkidle')
        wait_ready(fpage)
        fpage.wait_for_timeout(600)
        mr = fpage.evaluate("() => ({ lang: document.documentElement.lang, text: document.getElementById('geoBtn').textContent.trim(), manual: document.getElementById('geoBtn').classList.contains('is-manual') })")
        check('수동 선택 새로고침 — GPS·타임존이 덮어쓰지 않음(EN 유지 · 점선 배지)', mr['lang'] == 'en' and mr['manual'] and mr['text'] == '📍 Location Korea', mr)
        fpage.click('#geoBtn')
        fpage.wait_for_function("() => window.__RETROON__.geo().mode === 'auto' && document.documentElement.lang === 'ko'", timeout=6000)
        fpage.wait_for_timeout(700)
        br = fpage.evaluate("() => ({ lang: document.documentElement.lang, text: document.getElementById('geoBtn').textContent.trim(), manual: document.getElementById('geoBtn').classList.contains('is-manual'), mode: window.__RETROON__.geo().mode, ls: localStorage.getItem('retroon_langmode_v1') })")
        check('📍 배지 탭 — 수동 해제 → 자동 모드 복귀 · 한국어 · "📍 현위치 한국" · 점선 해제',
              br['lang'] == 'ko' and br['text'] == '📍 현위치 한국' and (not br['manual']) and br['mode'] == 'auto' and br['ls'] is None, br)
        bounds = fpage.evaluate("""() => { const f = window.__RETROON__.geoRegionFromCoords; return {
            seoul: f(37.5665, 126.9780), busan: f(35.1796, 129.0756), jeju: f(33.4996, 126.5312),
            tsushima: f(34.2, 129.3), tokyo: f(35.6812, 139.7671), sapporo: f(43.0618, 141.3545),
            ny: f(40.7128, -74.0060), la: f(34.0522, -118.2437), hawaii: f(21.3069, -157.8583), london: f(51.5074, -0.1278),
            delhi: f(28.6139, 77.2090), sydney: f(-33.8688, 151.2093), bad: f(NaN, 0) }; }""")
        check('오프라인 좌표 경계 — 서울/부산/제주 ko · 대마도(34.2,129.3) ja 예외 · 도쿄/삿포로 ja · 뉴욕/LA us · 하와이·런던·델리·시드니 global · NaN null',
              bounds['seoul'] == 'ko' and bounds['busan'] == 'ko' and bounds['jeju'] == 'ko' and bounds['tsushima'] == 'ja'
              and bounds['tokyo'] == 'ja' and bounds['sapporo'] == 'ja' and bounds['ny'] == 'us' and bounds['la'] == 'us'
              and bounds['hawaii'] == 'global' and bounds['london'] == 'global' and bounds['delhi'] == 'global' and bounds['sydney'] == 'global' and bounds['bad'] is None, bounds)
        fctx.close()

        # ═════════ I) EN / JA 번역 — 잔존 한글 0 (PIN 모달 · AI 스튜디오 · 프리셋 · PRO 모달) ═════════
        EXP = {
            'en': {'pinTip': 'export to your gallery', 'warn': 'Before deleting the app or its data', 'presets': ['90s Hong Kong Noir', 'Anime / Manga', 'Vintage Magazine Cover', '3D Figure', 'Classic B&W Cinema'], 'proPrice': '₩2,900 / mo', 'proSoon': 'No real payment', 'art': ['Original', 'Portrait', 'Night', 'Cafe', 'Food', 'Sunset', 'Rainy', 'Travel', 'Neon Noir', 'Snow', 'Sunny'], 'moodSnow': 'Snowfall', 'moodRain': 'Rain Mood', 'artLabel': '🎨 Art Modes'},
            'ja': {'pinTip': 'ギャラリーへ書き出して', 'warn': 'アプリやデータを削除する前に', 'presets': ['90年代 香港ノワール', 'エモいアニメ・漫画', 'ヴィンテージ雑誌の表紙', '3Dフィギュア', 'クラシック白黒シネマ'], 'proPrice': '月 2,900ウォン', 'proSoon': '実際の決済は行われません', 'art': ['オリジナル', 'ポートレート', '夜景', 'カフェ', 'フード', '夕焼け', '雨エモ', '旅', 'ネオン', '雪エモ', '晴れの日'], 'moodSnow': '雪量', 'moodRain': '雨の質感', 'artLabel': '🎨 アートモード'},
        }
        for lg in ['en', 'ja']:
            lctx, lpg = new_ctx(browser, LOCALE[lg], 'Asia/Tokyo' if lg == 'ja' else 'Asia/Seoul', GEO['tokyo'] if lg == 'ja' else GEO['seoul'], True, None, [])
            lpg.goto(URL + f'?lang={lg}', wait_until='networkidle')
            wait_ready(lpg)
            lpg.wait_for_timeout(500)
            col_home = lpg.evaluate(COLLECT_JS)
            # PIN 모달 (비밀저장소 첫 진입 → PIN 만들기 · 처음 안내)
            lpg.click('#modeSecretBtn')
            lpg.wait_for_function("() => !document.getElementById('pinBackdrop').hidden", timeout=5000)
            lpg.wait_for_timeout(200)
            col_pin = lpg.evaluate(COLLECT_JS)
            tip = lpg.evaluate("() => ({hidden: document.getElementById('pinTip').hidden, text: document.getElementById('pinTip').textContent, title: document.getElementById('pinTitle').textContent})")
            lpg.click('#pinClose')
            lpg.wait_for_timeout(200)
            # AI 스튜디오 + 스틸컷 프리셋 + PRO 모달
            lpg.click('#aiToolBtn')
            lpg.wait_for_function("() => !document.getElementById('aiBackdrop').hidden", timeout=5000)
            lpg.wait_for_timeout(250)
            col_ai = lpg.evaluate(COLLECT_JS)
            lpg.click('#aiList .ai-card[data-ai="stillcut"]')
            lpg.wait_for_function("() => !document.getElementById('aiDetailBackdrop').hidden", timeout=5000)
            lpg.wait_for_timeout(250)
            pres = lpg.evaluate("() => Array.from(document.querySelectorAll('#aiPresetChips .ai-preset-chip')).map(c => c.textContent)")
            col_det = lpg.evaluate(COLLECT_JS)
            lpg.click('#aiDetailProBtn')
            lpg.wait_for_function("() => !document.getElementById('proBackdrop').hidden", timeout=5000)
            lpg.wait_for_timeout(250)
            col_pro = lpg.evaluate(COLLECT_JS)
            pro_txt = lpg.evaluate("() => document.getElementById('proModal').innerText")
            all_txt = '\n'.join([col_home['text'], col_home['attrs'], col_pin['text'], col_pin['attrs'], col_ai['text'], col_ai['attrs'], col_det['text'], col_det['attrs'], col_pro['text'], col_pro['attrs']])
            ko_chars = KOREAN_RE.findall(all_txt)
            check(f'[{lg.upper()}] 번역 — 첫 화면·PIN 모달(처음 안내 "{EXP[lg]["pinTip"]}")·AI 스튜디오·스틸컷 프리셋 5종·PRO 모달: 잔존 한글 0자 · 프리셋/요금 번역 일치',
                  len(ko_chars) == 0 and EXP[lg]['pinTip'] in tip['text'] and (not tip['hidden']) and pres == EXP[lg]['presets']
                  and EXP[lg]['proPrice'] in pro_txt and EXP[lg]['proSoon'] in pro_txt,
                  f"ko {ko_chars[:8]} / tip '{tip['text']}' / presets {pres}")
            # 🎨 아트 모드 번역 (10종 이름 · ❄️ 눈송이/🌧 비 감성 라벨)
            lpg.click('#proCloseBtn'); lpg.wait_for_timeout(250)
            lpg.click('#aiDetailClose'); lpg.wait_for_timeout(250)
            lpg.click('#aiClose'); lpg.wait_for_timeout(250)
            art_txt = lpg.evaluate("() => ({label: document.querySelector('#artStrip .art-label').textContent, names: Array.from(document.querySelectorAll('#artStrip .achip .achip-name')).map(x => x.textContent)})")
            lpg.click('#artStrip .achip[data-art="snow"]')
            lpg.wait_for_timeout(400)
            ms = lpg.evaluate("() => ({label: document.getElementById('artMoodLabel').textContent, visible: !document.getElementById('artMoodWrap').hidden, scrollW: document.documentElement.scrollWidth, chips: Array.from(document.querySelectorAll('#artStrip .achip .achip-name')).map(x => x.textContent)})")
            lpg.click('#artStrip .achip[data-art="rainy"]')
            lpg.wait_for_timeout(400)
            mr2 = lpg.evaluate("() => ({label: document.getElementById('artMoodLabel').textContent, visible: !document.getElementById('artMoodWrap').hidden})")
            col_art = lpg.evaluate(COLLECT_JS)
            ko_art = KOREAN_RE.findall(col_art['text'] + '\n' + col_art['attrs'])
            chk_art = (art_txt['label'] == EXP[lg]['artLabel'] and art_txt['names'] == EXP[lg]['art'] and ms['visible'] and ms['label'] == EXP[lg]['moodSnow']
                       and mr2['visible'] and mr2['label'] == EXP[lg]['moodRain'] and len(ko_art) == 0 and ms['scrollW'] <= 390)
            check(f'[{lg.upper()}] 아트 모드 번역 — "원본" + 10종 이름 · "{EXP[lg]["moodSnow"]}" / "{EXP[lg]["moodRain"]}" 슬라이더 라벨 · 잔존 한글 0자 · 가로 넘침 0',
                  chk_art, f"{art_txt['label']} / {art_txt['names']} / {ms['label']} / {mr2['label']} / ko {ko_art[:8]}")
            bad_names = [w for w in ['베일필름', 'VEIL FILM', '레트로ON', 'RetroON', '글로우', 'GLOW'] if w in all_txt]
            brand_l = lpg.evaluate("() => ({ name: document.getElementById('brandName').innerText.trim(), sub: document.querySelector('.brand-sub').textContent.trim(), aria: document.getElementById('brand').getAttribute('aria-label'), title: document.title })")
            check(f'[{lg.upper()}] 브랜드 LUMI — 헤더 LUMI · 서브 "{brand_l["sub"]}" · aria/title 에 LUMI · 옛 이름(베일필름·VEIL FILM·레트로ON·RetroON·글로우·GLOW) 노출 0',
                  brand_l['name'] == 'LUMI' and not KOREAN_RE.search(brand_l['sub']) and brand_l['aria'] == 'LUMI' and brand_l['title'].startswith('LUMI') and not bad_names,
                  f"{brand_l} / bad {bad_names}")
            lctx.close()

        browser.close()

    passed = sum(1 for r in results if r['ok'])
    print(f'\n=== {passed}/{len(results)} PASS ===')
    if _srv is not None:
        _srv.shutdown()
    sys.exit(0 if passed == len(results) else 1)


if __name__ == '__main__':
    main()
