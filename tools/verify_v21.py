#!/usr/bin/env python3
"""루미(LUMI) v21 검증 — 노이즈 완전 제거(클린 화질): 아트 그레인 0 · 코어링 언샤프 · 평면 노이즈 감쇠.

    python3 tools/verify_v21.py local                          # /workspace/retroon 로컬 서버 검증
    python3 tools/verify_v21.py https://kiyoung762-design.github.io/retroon/ /workspace/downloads

검증 항목
A. 정적: ?v=21 · retroon-shell-v21 · v20 잔존 0 · v21 파이프라인 마커(CRISP_DETAIL 0.18 · CRISP_CORE_LO/HI · GRAIN_CLEAN 0.18 · DENOISE_BASE/PER_GAIN · lumaGain) · 아트 10종 grain 0 · #liveUI · i18n
B. 전체화면 진입: 카메라 → 390×844 전체화면 · object-fit:cover · getUserMedia 제약(width ideal 1080 · height ideal 1440) · liveScale 동적(DPR2 → 972×1296)
C. 상단/하단 플로팅 UI 배치 · 넘침 0
D. 실시간 필터 교체(아트·필름·눈/비 슬라이더·원본 복귀) 픽셀 해시 변화
S. ★★ v21 클린 화질 검증 — 노이즈 낀 평면(회색·피부톤) + 선명한 엣지(가는 선·체커·글씨·원) 가짜 카메라 스트림(1080×1440):
   - 아트 10종: 프리셋 그레인 = 0(렌더링 그레인 없음) · state.fx.grain=0 · crisp 0.18 · denoise > 0
   - ★ 평면 노이즈 표준편차(조명 그라데이션 제거 후) — 아트 10종 모두 원본 대비 ≤ 1.00× (절대 커지지 않음) · 실측 ≤ 0.85× (매끈 감소)
   - ★ 엣지 선명도 — 아트 10종 윤곽(가는 선) ≥ 0.85× 원본 · 체커/글씨 ≥ 0.95× · 주력 6종 평균 ≥ 1.0× (흐려지지 않음)
   - 필름 10종: 그레인 렌더링 가중치 0.18(0.42→0.18) · 평면 노이즈 ≤ 1.0× 원본 · 엣지 ≥ 0.95×
   - 라이브 프레임 시간(liveMs) · 프레임 진행 확인(성능)
T. 저장본(1080×1440) 클린: 촬영 → 편집에서 맑은 날 vs 원본 저장 → savedImg 디코드 평면 노이즈(맑은 날 ≤ 원본) · 엣지 유지 · 해상도
   + 보정 탭 그레인 슬라이더를 직접 올릴 때만 그레인이 작동하는지(0 → 40% → 0)
E. 셔터 촬영: 화이트 플래시 + 셔터음 → 1080×1440 캡처 → 스트림 정지 → 전체화면 자동 종료 → 화이트 매거진 편집 화면 복귀 → 아트 변경 → 저장(일반/비밀)
F. 전/후면 전환 · 앨범 · × 닫기 · visibilitychange · pagehide → track.stop()
G. 비밀저장소: 전체화면 비밀 알약 → PIN → 촬영 → 저장(다운로드 0 · secret_photos AES-GCM)
H. getUserMedia 실패 → 기기 기본 카메라(<input capture>) 폴백
I. EN/JA: 전체화면 라이브 잔존 한글 0 · 콘솔/페이지 에러 0 · 4xx/5xx 0 · 가로 넘침 0
J. v18 회귀: 첫 화면 ‘원본 · 내추럴’(raw) 유지 · 새로고침 뒤에도 깨끗한 원본
K. DPR3 기기(390×844@3x) 라이브 캔버스 1080×1440(liveScale 1.0) · 맑은 날 평면 노이즈 ≤ 원본 · 엣지 유지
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
  /* v21 클린 화질 검증용 1080×1440 차트 — 노이즈 낀 평면(회색 σ≈8 · 피부톤 σ≈6)과
     선명한 엣지(가는 선·체커·원·글씨)를 한 장에 담는다. 결정적 PRNG 라 매 실행 동일. */
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1440;
  const x = c.getContext('2d');
  x.fillStyle = '#e6e1d5'; x.fillRect(0, 0, 1080, 1440);
  let s = 20261224;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.732;
  const noiseRect = (x0, y0, w, h, r, g, b, sig) => {
    const im = x.getImageData(x0, y0, w, h); const d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = gauss() * sig;
      d[i] = Math.max(0, Math.min(255, r + n));
      d[i + 1] = Math.max(0, Math.min(255, g + n));
      d[i + 2] = Math.max(0, Math.min(255, b + n));
      d[i + 3] = 255;
    }
    x.putImageData(im, x0, y0);
  };
  // 색상 스와치 (필터 색감 변화 감지용)
  const cols = ['#e23b3b', '#f2a52a', '#e8e04a', '#3fb24b', '#2fa8c9', '#3a59d1', '#8b45c9', '#e062a8'];
  cols.forEach((cc, i) => { x.fillStyle = cc; x.fillRect(60 + i * 122, 12, 100, 36); });
  // 노이즈 낀 평면 1 — 중간 회색
  x.fillStyle = '#808080'; x.fillRect(60, 60, 440, 420);
  noiseRect(60, 60, 440, 420, 128, 128, 128, 8);
  // 노이즈 낀 평면 2 — 피부톤
  x.fillStyle = '#e0b090'; x.fillRect(580, 60, 440, 420);
  noiseRect(580, 60, 440, 420, 224, 176, 144, 6);
  // 선명한 엣지 영역
  x.fillStyle = '#efeae0'; x.fillRect(60, 540, 960, 840);
  noiseRect(60, 540, 960, 840, 239, 234, 224, 6);
  x.fillStyle = '#111';
  for (let i = 0; i < 30; i++) x.fillRect(90 + i * 30, 570, 3, 300);
  for (let i = 0; i < 10; i++) x.fillRect(90, 580 + i * 32, 870, 3);
  for (let yy = 0; yy < 10; yy++) for (let xx = 0; xx < 20; xx++) {
    if ((xx + yy) % 2 === 0) { x.fillStyle = '#111'; x.fillRect(90 + xx * 43, 900 + yy * 24, 21, 12); }
  }
  x.strokeStyle = '#101010'; x.lineWidth = 3;
  for (let r = 30; r <= 150; r += 24) { x.beginPath(); x.arc(300, 1190, r, 0, Math.PI * 2); x.stroke(); }
  x.fillStyle = '#000'; x.font = '700 30px sans-serif';
  x.fillText('LUMI NOISE CORING TEST 0123456789', 480, 1150);
  x.font = '700 22px sans-serif';
  x.fillText('가나다라마바사 아자차카타파하', 480, 1200);
  let n = 0;
  navigator.mediaDevices.getUserMedia = async (constraints) => {
    window.__gm.push(constraints || {});
    const stream = c.captureStream(10);
    window.__lastStream = stream;
    n++;
    /* captureStream 은 캔버스가 바뀔 때 프레임을 낸다 — 측정 영역 밖 1px 만 갱신해 첫 프레임을 밀어 준다 */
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


NOISE_JS = r"""() => {
  const c = document.getElementById('preview');
  const cw = c.width, ch = c.height;
  const t = document.createElement('canvas'); t.width = cw; t.height = ch;
  const tx = t.getContext('2d'); tx.imageSmoothingEnabled = false; tx.drawImage(c, 0, 0);
  const d = tx.getImageData(0, 0, cw, ch).data;
  const rectOf = (x0, y0, w, h) => [Math.round(x0 / 1080 * cw), Math.round(y0 / 1440 * ch), Math.round(w / 1080 * cw), Math.round(h / 1440 * ch)];
  const lumAt = (x, y) => { const i = (y * cw + x) * 4; return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; };
  const flat = (r) => {
    const [x0, y0, w, h] = rectOf(...r);
    let n = 0, sum = 0, sum2 = 0, hf1 = 0, hf2 = 0;
    for (let y = y0 + 6; y < y0 + h - 6; y++) for (let x = x0 + 6; x < x0 + w - 6; x++) {
      const L = lumAt(x, y); sum += L; sum2 += L * L; n++;
      let nb = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) nb += lumAt(x + dx, y + dy);
      const res = L - nb / 8; hf1 += res; hf2 += res * res;
    }
    const mean = sum / n, hm = hf1 / n;
    // 완만한 조명 변화(비네트·빛샘 그라데이션)를 뺀 순수 노이즈 표준편차 — 1차 평면 최소제곱 제거
    let suu = 0, svv = 0, suL = 0, svL = 0;
    const ux = (x) => (x - (x0 + w / 2 - 0.5)) / (w / 2), vy = (y) => (y - (y0 + h / 2 - 0.5)) / (h / 2);
    for (let y = y0 + 6; y < y0 + h - 6; y++) for (let x = x0 + 6; x < x0 + w - 6; x++) {
      const u = ux(x), v = vy(y), L = lumAt(x, y);
      suu += u * u; svv += v * v; suL += u * L; svL += v * L;
    }
    const a = suL / suu, b = svL / svv;
    const dvar = (sum2 / n - mean * mean) - (a * a * suu + b * b * svv) / n;
    return { mean: +mean.toFixed(2), std: +Math.sqrt(Math.max(0, sum2 / n - mean * mean)).toFixed(3),
      dstd: +Math.sqrt(Math.max(0, dvar)).toFixed(3), hf: +Math.sqrt(Math.max(0, hf2 / n - hm * hm)).toFixed(3) };
  };
  const lap = (r) => {
    const [x0, y0, w, h] = rectOf(...r); let n = 0, s1 = 0, s2 = 0;
    for (let y = y0 + 2; y < y0 + h - 2; y++) for (let x = x0 + 2; x < x0 + w - 2; x++) {
      const L = -4 * lumAt(x, y) + lumAt(x - 1, y) + lumAt(x + 1, y) + lumAt(x, y - 1) + lumAt(x, y + 1);
      s1 += L; s2 += L * L; n++;
    }
    const m = s1 / n; return +(s2 / n - m * m).toFixed(1);
  };
  return {
    cw, ch,
    gray: flat([100, 100, 360, 340]),
    skin: flat([620, 100, 360, 340]),
    edgeLap: lap([90, 570, 870, 300]),
    checkerLap: lap([90, 900, 870, 240]),
    textLap: lap([470, 1100, 540, 130]),
    circleLap: lap([140, 1040, 320, 300])
  };
}"""

NOISE_SRC_JS = r"""(src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    try {
      const w = img.naturalWidth, h = img.naturalHeight;
      const t = document.createElement('canvas'); t.width = w; t.height = h;
      const tx = t.getContext('2d'); tx.drawImage(img, 0, 0);
      const d = tx.getImageData(0, 0, w, h).data;
      const rectOf = (x0, y0, rw, rh) => [Math.round(x0 / 1080 * w), Math.round(y0 / 1440 * h), Math.round(rw / 1080 * w), Math.round(rh / 1440 * h)];
      const lumAt = (x, y) => { const i = (y * w + x) * 4; return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; };
      const flat = (r) => {
        const [x0, y0, rw, rh] = rectOf(...r);
        let n = 0, sum = 0, sum2 = 0;
        for (let y = y0 + 8; y < y0 + rh - 8; y++) for (let x = x0 + 8; x < x0 + rw - 8; x++) { const L = lumAt(x, y); sum += L; sum2 += L * L; n++; }
        const mean = sum / n;
        let suu = 0, svv = 0, suL = 0, svL = 0;
        const ux = (x) => (x - (x0 + rw / 2 - 0.5)) / (rw / 2), vy = (y) => (y - (y0 + rh / 2 - 0.5)) / (rh / 2);
        for (let y = y0 + 8; y < y0 + rh - 8; y++) for (let x = x0 + 8; x < x0 + rw - 8; x++) {
          const u = ux(x), v = vy(y), L = lumAt(x, y); suu += u * u; svv += v * v; suL += u * L; svL += v * L;
        }
        const a = suL / suu, b = svL / svv;
        const dvar = (sum2 / n - mean * mean) - (a * a * suu + b * b * svv) / n;
        return { mean: +mean.toFixed(2), std: +Math.sqrt(Math.max(0, sum2 / n - mean * mean)).toFixed(3), dstd: +Math.sqrt(Math.max(0, dvar)).toFixed(3) };
      };
      const lap = (r) => {
        const [x0, y0, rw, rh] = rectOf(...r); let n = 0, s1 = 0, s2 = 0;
        for (let y = y0 + 3; y < y0 + rh - 3; y++) for (let x = x0 + 3; x < x0 + rw - 3; x++) {
          const L = -4 * lumAt(x, y) + lumAt(x - 1, y) + lumAt(x + 1, y) + lumAt(x, y - 1) + lumAt(x, y + 1);
          s1 += L; s2 += L * L; n++;
        }
        const m = s1 / n; return +(s2 / n - m * m).toFixed(1);
      };
      resolve({ w, h, gray: flat([100, 100, 360, 340]), skin: flat([620, 100, 360, 340]),
        edgeLap: lap([90, 570, 870, 300]), checkerLap: lap([90, 900, 870, 240]), textLap: lap([470, 1100, 540, 130]) });
    } catch (e) { reject(e); }
  };
  img.onerror = () => reject(new Error('img-load'));
  img.src = src;
})"""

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


def noise(page):
    return page.evaluate(NOISE_JS)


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
    SHOT_LIVE = os.path.join(SHOTDIR, 'lumi_v21_clean_live.png' if IS_LIVE else f'lumi_v21_clean_live_{SUF}.png')
    SHOT_ART = os.path.join(SHOTDIR, 'lumi_v21_clean_art.png' if IS_LIVE else f'lumi_v21_clean_art_{SUF}.png')
    SHOT_AFTER = os.path.join(SHOTDIR, 'lumi_v21_after_capture.png' if IS_LIVE else f'lumi_v21_after_capture_{SUF}.png')
    SHOTS_META = {}

    # ───────── A) 정적 검사 ─────────
    try:
        code_idx, idx = http_get('index.html')
        code_sw, sw = http_get('sw.js')
        code_app, app = http_get('js/app.js')
        code_css, css = http_get('css/app.css')
        check('A. index·sw·app.js·app.css HTTP 200', all(c == 200 for c in [code_idx, code_sw, code_app, code_css]), f'{code_idx}/{code_sw}/{code_app}/{code_css}')
        if not IS_LIVE:
            check('A. v21 자산 쿼리 — css·app.js·pro-gate·ai-studio·vendor·splash ?v=21 · v20 잔존 0',
                  all(f'{p}?v=21' in idx for p in ['css/app.css', 'js/app.js', 'js/pro-gate.js', 'js/ai-studio.js', 'vendor/qrcode.js', 'assets/splash_cover.jpg']) and '?v=20' not in idx, '')
            check('A. v21 서비스워커 — retroon-shell-v21 · 프리캐시 ?v=21 · v20 잔존 0',
                  'retroon-shell-v21' in sw and 'retroon-shell-v20' not in sw and '?v=20' not in sw and './js/app.js?v=21' in sw and './css/app.css?v=21' in sw, '')
        check('A. index.html — #liveUI 플로팅 마크업(× · 일반/비밀 · ↻ · 감성 슬라이더 · 필터칩 · 앨범 · 셔터 · 편집)',
              all(x in idx for x in ['id="liveUI"', 'id="liveFsClose"', 'id="liveSecretSeg"', 'id="liveNormalBtn"', 'id="liveSecretBtn"', 'id="liveFsFlip"',
                                     'id="liveMoodWrap"', 'id="liveMoodRange"', 'id="liveChipRow"', 'id="liveAlbumBtn"', 'id="liveFsShutter"', 'id="liveEditBtn"', 'id="liveFsFlash"']), '')
        check('A. app.js v21 코드 — 클린 파이프라인 마커(CRISP_DETAIL 0.18 · CRISP_CORE_LO 10 · CRISP_CORE_HI 22 · GRAIN_CLEAN 0.18 · DENOISE_BASE · DENOISE_PER_GAIN · lumaGain · denoise) + v20 초선명·라이브 마커 유지',
              all(k in app for k in ['const CRISP_DETAIL = 0.18', 'const CRISP_CORE_LO = 10', 'const CRISP_CORE_HI = 22', 'const GRAIN_CLEAN = 0.18',
                                     'const DENOISE_BASE', 'const DENOISE_PER_GAIN', 'const DENOISE_MAX = 1.0', 'lumaGain', 'denoise: denoiseV',
                                     'applyGradeDetail', 'applyYouthLive', 'youthLiveBuffers', 'sceneArtCache', 'LIVE_SCALE_FS_MAX', "LIVE_CRISP_TUNE = 'v21'", 'liveFrameMs',
                                     'is-live-fullscreen', 'enterFullscreenLive', 'exitFullscreenLive', 'LIVE_SCALE_FS', 'buildLiveChips', 'liveSelectFilm', 'liveSelectArt', 'liveMoodRange', 'liveSecretBtn', 'capturePending', 'liveFsFlash']), '')
        am_blk = app[app.index('const ART_MODES = ['): app.index('];', app.index('const ART_MODES = ['))]
        check('A. ★ 아트 모드 10종 그레인 = 0 — ART_MODES 안에 0이 아닌 grain 없음(정확히 grain: 0 × 10) · 필터 10종은 프리셋 그레인 유지(8~24)',
              am_blk.count('grain: 0') == 10 and not re.search(r'grain: [1-9]', am_blk) and 'grain: 0' in app and 'globalAlpha = a * GRAIN_CLEAN' in app, f"art grain:0 x{am_blk.count('grain: 0')}")
        check('A. 크리스프·그레인 절제 — v19의 과한 bloom·halation·grain 값 제거(52/56 bloom · 42 halation · 58 grain 없음) · 필름 그레인 0.42→0.18 · capture 0.96 JPEG',
              all(x not in app for x in ['bloom: 52', 'bloom: 56', 'halation: 42', 'grain: 58', 'grain: 56']) and 'a * 0.42' not in app
              and 'isPng ? undefined : 0.96' in app and "imageSmoothingQuality = 'high'" in app
              and 'width: { ideal: 1080 }' in app and 'height: { ideal: 1440 }' in app, '')
        check('A. v20 라이브 해상도 코드 유지 — LIVE_SCALE_FS = 0.9 · LIVE_SCALE_FS_MAX = 1.0 · liveScale() 동적(viewportW×DPR, 최대 1080)',
              'const LIVE_SCALE_FS = 0.9' in app and 'const LIVE_SCALE_FS_MAX = 1.0' in app and 'Math.min(1080, Math.round(vw * dpr))' in app, '')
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
              and page.evaluate("() => document.getElementById('video').videoWidth") == 1080
              and page.evaluate("() => document.getElementById('liveUI').hidden === false"), f"{s1} | {g1['bodyClass']}")
        full = all(abs(g1[k]['x']) <= 1.5 and abs(g1[k]['y']) <= 1.5 and abs(g1[k]['w'] - 390) <= 1.5 and abs(g1[k]['h'] - 844) <= 1.5 for k in ['stage', 'vf', 'preview', 'liveUI'])
        check('B. 전체화면 뷰파인더 — stage·vf·preview·#liveUI 모두 390×844(0,0) 꽉 채움 · position:fixed · 검은 배경',
              full and g1['stage']['pos'] == 'fixed' and g1['vf']['pos'] == 'fixed' and g1['vfBg'] == 'rgb(0, 0, 0)' and g1['vfRadius'] == '0px'
              and g1['bodyOverflow'] == 'hidden' and g1['docSW'] <= 391,
              f"stage={g1['stage']} vf={g1['vf']} preview={g1['preview']} bg={g1['vfBg']} radius={g1['vfRadius']}")
        check('B. ★ 라이브 캔버스 초선명 해상도 — v19 648×864 → v20 972×1296 (0.9×, DPR2) · object-fit:cover · transform 없음',
              g1['previewFit'] == 'cover' and s1['previewW'] == 972 and s1['previewH'] == 1296 and abs(s1.get('liveScale', 0) - 0.9) < 1e-6
              and s1['previewW'] * s1['previewH'] >= 648 * 864 * 2.2 and g1['previewTransform'] == 'none',
              f"fit={g1['previewFit']} preview={s1['previewW']}×{s1['previewH']} liveScale={s1.get('liveScale')} v19=648×864(2.25× 픽셀) tf={g1['previewTransform']}")
        gm0 = page.evaluate("() => (window.__gm || [])[0]")
        check('B. getUserMedia 고해상도 요청 — width ideal 1080 · height ideal 1440 · facingMode environment · audio false',
              gm0 and gm0.get('audio') is False and gm0.get('video', {}).get('width', {}).get('ideal') == 1080
              and gm0.get('video', {}).get('height', {}).get('ideal') == 1440, str(gm0))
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

        # ── S) ★★ v21 클린 화질 검증 — 노이즈 낀 평면 + 선명한 엣지 차트 ──
        s_raw = st(page)
        m_raw = noise(page)
        h_raw_live = sig(page)
        gm_now = page.evaluate("() => ({ vw: document.getElementById('video').videoWidth, vh: document.getElementById('video').videoHeight })")
        check('S. 소스 스트림 1080×1440 · 라이브 캔버스 972×1296 · 라이브 프레임 진행(liveFrames) · 프레임 시간 기록',
              gm_now['vw'] == 1080 and gm_now['vh'] == 1440 and s_raw['previewW'] == 972 and s_raw['previewH'] == 1296
              and s_raw.get('liveFrames', 0) >= 3 and s_raw.get('liveMs') is not None,
              f"src={gm_now} preview={s_raw['previewW']}×{s_raw['previewH']} liveMs={s_raw.get('liveMs')} frames={s_raw.get('liveFrames')}")
        check('S. 원본·내추럴(raw) 기준선 — 무보정(raw=true · crisp 0 · denoise 0) · 평면 노이즈 기준값 기록',
              s_raw['raw'] is True and s_raw['filter'] == 'none' and s_raw['art'] == '' and s_raw.get('crisp', 0) == 0 and s_raw.get('denoise', 0) == 0
              and m_raw['gray']['dstd'] > 1.0 and m_raw['skin']['dstd'] > 1.0 and m_raw['edgeLap'] > 1000,
              f"raw gray dstd={m_raw['gray']['dstd']} std={m_raw['gray']['std']} skin dstd={m_raw['skin']['dstd']} edgeLap={m_raw['edgeLap']} checker={m_raw['checkerLap']} text={m_raw['textLap']}")

        ART_LIST = [('portrait', True), ('night', True), ('cafe', True), ('food', False), ('sunset', False),
                    ('rainy', True), ('travel', False), ('neon', False), ('snow', True), ('sunny', True)]
        art_m = {}
        perf = {'raw': s_raw.get('liveMs')}
        for aid, req in ART_LIST:
            live_chip(page, art=aid, wait=650)
            sa = st(page)
            ma = noise(page)
            art_m[aid] = (sa, ma)
            perf[aid] = sa.get('liveMs')
            if aid == 'sunny':
                page.screenshot(path=SHOT_LIVE)
                SHOTS_META['live'] = {'art': aid, 'shot': SHOT_LIVE, 'noise': ma}
            if aid == 'snow':
                page.screenshot(path=SHOT_ART)
                SHOTS_META['art'] = {'art': aid, 'shot': SHOT_ART, 'noise': ma}

        # 1) 아트 10종 그레인 0 + 파이프라인
        grain_bad = [a for a, _ in ART_LIST if art_m[a][0]['fx']['grain'] != 0]
        pipe_bad = [a for a, _ in ART_LIST if not (abs(art_m[a][0].get('crisp', -1) - 0.18) < 1e-6 and art_m[a][0].get('denoise', 0) > 0.3)]
        check('S. ★ 아트 모드 10종 — 프리셋 그레인 0(fx.grain=0) · crisp 0.18 · 평면 감쇠 denoise > 0 (노이즈를 얹지 않음)',
              len(grain_bad) == 0 and len(pipe_bad) == 0,
              ' / '.join(f"{a}: grain={art_m[a][0]['fx']['grain']} crisp={art_m[a][0].get('crisp')} denoise={art_m[a][0].get('denoise')} gain={art_m[a][0].get('lumaGain')}" for a, _ in ART_LIST) + f" | grain_bad={grain_bad} pipe_bad={pipe_bad}")

        # 2) ★ 평면 노이즈 표준편차 — 원본 대비 절대 커지지 않음
        def ratios(ms):
            return {a: (ms[a]['gray']['dstd'] / m_raw['gray']['dstd'], ms[a]['skin']['dstd'] / m_raw['skin']['dstd']) for a in ms}
        art_ratios = ratios({a: art_m[a][1] for a, _ in ART_LIST})
        noise_bad = [f"{a} gray×{g:.2f} skin×{s:.2f}" for a, (g, s) in art_ratios.items() if g > 1.0 or s > 1.0]
        worst_g = max(g for g, s in art_ratios.values()); worst_s = max(s for g, s in art_ratios.values())
        check('S. ★★ 아트 10종 평면 노이즈 — 원본 대비 절대 커지지 않음 (평면 회색·피부톤 표준편차, 완만한 조명 그라데이션 제거 후 ≤ 1.00×)',
              len(noise_bad) == 0, ' / '.join(f"{a}: gray×{g:.2f} skin×{s:.2f}" for a, (g, s) in art_ratios.items()) + (' FAIL:' + ', '.join(noise_bad) if noise_bad else ''))
        check('S. ★ 아트 10종 클린 — 평면 노이즈 실측 최대 ≤ 0.85× 원본(회색·피부톤 모두 매끈 감소) · v20(그레인 0.42) 대비 대폭 감소',
              worst_g <= 0.85 and worst_s <= 0.85, f"worst gray×{worst_g:.2f} · worst skin×{worst_s:.2f} (raw gray dstd={m_raw['gray']['dstd']} skin={m_raw['skin']['dstd']})")

        # 3) ★ 엣지 선명도 — 윤곽이 흐려지지 않고 또렷하게 유지
        edge_bad = []
        edge_all = {}
        for a, _ in ART_LIST:
            ma = art_m[a][1]
            er = ma['edgeLap'] / m_raw['edgeLap']; cr = ma['checkerLap'] / m_raw['checkerLap']; tr = ma['textLap'] / m_raw['textLap']
            edge_all[a] = (er, cr, tr)
            if er < 0.85 or cr < 0.95 or tr < 0.95:
                edge_bad.append(f"{a}: edge×{er:.2f} chk×{cr:.2f} txt×{tr:.2f}")
        req6 = ['portrait', 'night', 'cafe', 'rainy', 'snow', 'sunny']
        req6_avg = sum(edge_all[a][0] for a in req6) / len(req6)
        check('S. ★ 엣지 선명도 — 아트 10종 윤곽(가는 선) 원본 대비 ≥ 0.85× · 체커·글씨 ≥ 0.95× (코어링이 엣지를 흐리지 않음)',
              len(edge_bad) == 0, ' / '.join(f"{a}: edge×{er:.2f} chk×{cr:.2f} txt×{tr:.2f}" for a, (er, cr, tr) in edge_all.items()) + (' FAIL:' + '; '.join(edge_bad) if edge_bad else ''))
        check('S. ★ 주력 6종(인물·야경·카페·비·눈·맑은 날) 평균 엣지 선명도 ≥ 1.0× 원본',
              req6_avg >= 1.0, f"req6 avg edge×{req6_avg:.2f} · " + ' / '.join(f"{a}: edge×{edge_all[a][0]:.2f}" for a in req6))
        check('S. 아트 전환 중 콘솔/페이지 에러 0 · 4xx/5xx 0',
              not logs.get('console') and not logs.get('pageerror') and not logs.get('bad'),
              f"console={logs.get('console', [])[:2]} pageerror={logs.get('pageerror', [])[:2]} bad={logs.get('bad', [])[:3]}")

        # 4) 필름 10종 — 그레인 0.18 가중치, 깨끗하고 선명한 색감
        live_chip(page, mode='film', wait=380)
        FILM_IDS = ['d98', 'seoul', 'dispo800', 'cafe400', 'bw400', 'cream', 'hongdae', 'summer', 'europe', 'sunset160']
        film_m = {}
        for fid in FILM_IDS:
            live_chip(page, film=fid, wait=600)
            sf = st(page); film_m[fid] = (sf, noise(page)); perf['film:' + fid] = sf.get('liveMs')
        film_ratios = ratios({f: film_m[f][1] for f in FILM_IDS})
        film_noise_bad = [f"{f} gray×{g:.2f} skin×{s:.2f}" for f, (g, s) in film_ratios.items() if g > 1.0 or s > 1.0]
        film_edge_bad = [f for f in FILM_IDS if film_m[f][1]['edgeLap'] / m_raw['edgeLap'] < 0.95 or film_m[f][1]['textLap'] / m_raw['textLap'] < 0.95]
        f_worst = max(max(g, s) for g, s in film_ratios.values())
        check('S. ★ 필름 10종 클린 — 평면 노이즈 원본 대비 ≤ 1.00× (그레인 0.42→0.18 · 평면 감쇠) · 프리셋 그레인 값 유지(0<g≤24)',
              len(film_noise_bad) == 0 and all(film_m[f][0]['fx']['grain'] > 0 for f in FILM_IDS) and all(film_m[f][0]['fx']['grain'] <= 24 for f in FILM_IDS),
              ' / '.join(f"{f}: gray×{g:.2f} skin×{s:.2f} (grain {film_m[f][0]['fx']['grain']})" for f, (g, s) in film_ratios.items()) + (' FAIL:' + ','.join(film_noise_bad) if film_noise_bad else ''))
        check('S. ★ 필름 10종 엣지 선명도 — 라플라시안 ≥ 0.95× 원본 · 글씨 ≥ 0.95× (지저분하지 않고 또렷)',
              len(film_edge_bad) == 0, ' / '.join(f"{f}: edge×{film_m[f][1]['edgeLap']/m_raw['edgeLap']:.2f} txt×{film_m[f][1]['textLap']/m_raw['textLap']:.2f}" for f in FILM_IDS) + (' FAIL:' + ','.join(film_edge_bad) if film_edge_bad else ''))

        live_chip(page, film='bw400')
        s_bw1 = st(page)
        live_chip(page, mode='art', wait=350)
        live_chip(page, art='', wait=450)
        s_back_raw = st(page)
        h_back_raw = sig(page)
        check('S. 필름(흑백 400) → 아트 복귀 → 원본·내추럴 복귀 — raw 복원 · 해시 == 라이브 첫 원본',
              s_bw1['filter'] == 'bw400' and s_back_raw['raw'] is True and s_back_raw['filter'] == 'none' and h_back_raw['h'] == h_raw_live['h'],
              f"bw400={s_bw1['filter']} back={s_back_raw['filter']}/{s_back_raw['art']}/raw={s_back_raw['raw']} h={h_back_raw['h']} vs first={h_raw_live['h']}")
        # 성능
        ms_raw = perf.get('raw') or 0
        ms_art = [perf[a] for a, _ in ART_LIST if perf.get(a) is not None]
        ms_film = [perf['film:' + f] for f in FILM_IDS if perf.get('film:' + f) is not None]
        check('S. 성능 — 라이브 프레임 시간: 원본 60ms 미만 · 아트/필름(인물 제외) 120ms 미만 · 인물(동안 보정) 220ms 미만',
              ms_raw < 60 and all(perf[a] < 120 for a, _ in ART_LIST if a != 'portrait') and perf.get('portrait', 999) < 220
              and all(x < 120 for x in ms_film),
              f"raw={perf.get('raw')}ms art={ {a: perf.get(a) for a, _ in ART_LIST} } film_max={max(ms_film) if ms_film else None}ms")
        print('  [S] 원본 기준: gray dstd=%s std=%s skin dstd=%s edgeLap=%s checker=%s text=%s' % (m_raw['gray']['dstd'], m_raw['gray']['std'], m_raw['skin']['dstd'], m_raw['edgeLap'], m_raw['checkerLap'], m_raw['textLap']))
        print('  [S] 아트 평면 노이즈(원본 대비): ' + ' / '.join(f"{a}: gray×{g:.2f} skin×{s:.2f}" for a, (g, s) in art_ratios.items()))
        print('  [S] 아트 엣지(원본 대비): ' + ' / '.join(f"{a}: edge×{edge_all[a][0]:.2f} chk×{edge_all[a][1]:.2f} txt×{edge_all[a][2]:.2f}" for a in edge_all))
        print('  [S] 필름 평면 노이즈(원본 대비): ' + ' / '.join(f"{f}: gray×{g:.2f} skin×{s:.2f}" for f, (g, s) in film_ratios.items()))
        print('  [S] 필름 엣지: ' + ' / '.join(f"{f}: edge×{film_m[f][1]['edgeLap']/m_raw['edgeLap']:.2f}" for f in FILM_IDS))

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

        # ── T) ★ 저장본(1080×1440) 클린 — 맑은 날 저장 vs 원본 저장 + 보정 탭 수동 그레인 ──
        def save_and_measure(art_id, label):
            click_art(page, art_id)
            page.wait_for_timeout(500)
            tap(page, '#shutterBtn')
            page.wait_for_function("() => document.getElementById('savedBackdrop') && !document.getElementById('savedBackdrop').hidden", timeout=15000)
            page.wait_for_timeout(400)
            src_data = page.evaluate("() => document.getElementById('savedImg').src")
            m = page.evaluate(NOISE_SRC_JS, src_data)
            meta = page.inner_text('#savedMeta')
            page.locator('#savedClose').tap()
            page.wait_for_timeout(350)
            return m, meta
        m_sunny, meta_sunny = save_and_measure('sunny', 'sunny')
        m_rawsave, meta_rawsave = save_and_measure('', 'raw')
        check('T. ★ 저장본(1080×1440) 클린 — 맑은 날 저장본 평면 노이즈 ≤ 원본 저장본 · 엣지 선명도 ≥ 0.9× 원본 저장본 · 해상도 1080×1440',
              m_sunny['w'] == 1080 and m_sunny['h'] == 1440 and m_rawsave['w'] == 1080 and m_rawsave['h'] == 1440
              and m_sunny['gray']['dstd'] <= m_rawsave['gray']['dstd'] and m_sunny['skin']['dstd'] <= m_rawsave['skin']['dstd']
              and m_sunny['edgeLap'] >= m_rawsave['edgeLap'] * 0.9 and m_sunny['textLap'] >= m_rawsave['textLap'] * 0.9,
              f"sunny {m_sunny['w']}×{m_sunny['h']} gray dstd={m_sunny['gray']['dstd']} skin={m_sunny['skin']['dstd']} edge={m_sunny['edgeLap']} txt={m_sunny['textLap']} | raw gray={m_rawsave['gray']['dstd']} skin={m_rawsave['skin']['dstd']} edge={m_rawsave['edgeLap']} txt={m_rawsave['textLap']} | meta={meta_sunny[:48]}")
        check('T. 저장 ISO/메타 — JPG · 1080×1440 · 저장 완료 모달 메타 표기', '1080×1440' in meta_sunny and 'JPG' in meta_sunny, meta_sunny[:60])

        # 보정 탭 그레인 슬라이더 — 직접 올릴 때만 작동(0 → 40% → 0)
        pg_raw0 = noise(page); h_g0 = sig(page)
        page.evaluate("""() => { const r = document.getElementById('grainRange'); r.value = '40'; r.dispatchEvent(new Event('input', { bubbles: true })); }""")
        page.wait_for_timeout(600)
        pg_raw40 = noise(page); h_g40 = sig(page); st_g40 = st(page)
        page.evaluate("""() => { const r = document.getElementById('grainRange'); r.value = '0'; r.dispatchEvent(new Event('input', { bubbles: true })); }""")
        page.wait_for_timeout(600)
        pg_raw_back = noise(page); h_gback = sig(page); st_gback = st(page)
        check('T. ★ 보정 탭 그레인 슬라이더 — 직접 올릴 때만 작동: 0% → 40% 평면 노이즈↑ · 해시 변화 · 0% 복귀 시 원상 복원',
              h_g40['h'] != h_g0['h'] and pg_raw40['gray']['dstd'] > pg_raw0['gray']['dstd'] * 1.05
              and st_g40['fx']['grain'] == 40 and h_gback['h'] == h_g0['h'] and st_gback['fx']['grain'] == 0,
              f"grain0 gray dstd={pg_raw0['gray']['dstd']} → grain40 {pg_raw40['gray']['dstd']} (h {h_g0['h']}→{h_g40['h']}) → back {pg_raw_back['gray']['dstd']} (h {h_gback['h']}) grain={st_g40['fx']['grain']}→{st_gback['fx']['grain']}")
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

    # ══════════ 1b) K) DPR3 기기(390×844@3x) — 라이브 캔버스 1080×1440 최대 해상도 ══════════
    try:
        logs_d3 = {}
        kw3 = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=3, locale='ko-KR', timezone_id='Asia/Seoul',
                   is_mobile=True, has_touch=True, permissions=['camera', 'geolocation'], geolocation={'latitude': 37.5665, 'longitude': 126.9780})
        ctx_d3 = browser.new_context(**kw3)
        ctx_d3.add_init_script(FAKE_INIT_SCRIPT)
        pd3 = ctx_d3.new_page()
        pd3.on('console', lambda m: logs_d3.setdefault('console', []).append(m.text) if m.type == 'error' else None)
        pd3.on('pageerror', lambda e: logs_d3.setdefault('pageerror', []).append(str(e)))
        pd3.goto(URL, wait_until='networkidle')
        wait_ready(pd3)
        tap(pd3, '#cameraBtn')
        wait_live(pd3)
        pd3.wait_for_timeout(800)
        sd3 = st(pd3)
        check('K. DPR3(390×844@3x) 라이브 캔버스 — 1080×1440 (liveScale 1.0 · v19 648×864 대비 2.8× 픽셀)',
              sd3['previewW'] == 1080 and sd3['previewH'] == 1440 and abs(sd3.get('liveScale', 0) - 1.0) < 1e-6,
              f"preview={sd3['previewW']}×{sd3['previewH']} liveScale={sd3.get('liveScale')} liveMs={sd3.get('liveMs')}")
        live_chip(pd3, art='sunny', wait=600)
        m_d3 = noise(pd3)
        live_chip(pd3, art='', wait=400)
        m_d3_raw = noise(pd3)
        check('K. DPR3 맑은 날 — 평면 노이즈 ≤ 원본(1080×1440 라이브) · 엣지 선명도 ≥ 0.85× · 글씨 ≥ 0.9× · 콘솔/페이지 에러 0',
              m_d3['gray']['dstd'] <= m_d3_raw['gray']['dstd'] and m_d3['skin']['dstd'] <= m_d3_raw['skin']['dstd']
              and m_d3['edgeLap'] >= m_d3_raw['edgeLap'] * 0.85 and m_d3['textLap'] >= m_d3_raw['textLap'] * 0.9
              and not logs_d3.get('console') and not logs_d3.get('pageerror'),
              f"sunny gray dstd={m_d3['gray']['dstd']} vs raw {m_d3_raw['gray']['dstd']} | skin {m_d3['skin']['dstd']} vs {m_d3_raw['skin']['dstd']} | edge×{m_d3['edgeLap']/m_d3_raw['edgeLap']:.2f} txt×{m_d3['textLap']/m_d3_raw['textLap']:.2f} logs={logs_d3}")
        ctx_d3.close()
    except Exception as e:
        check('K. DPR3 검증 예외', False, repr(e))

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
        p3.screenshot(path=os.path.join(SHOTDIR, ('lumi_v21_fullscreen_secret.png' if IS_LIVE else f'lumi_v21_fullscreen_secret_{SUF}.png')))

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
            pg.screenshot(path=os.path.join(SHOTDIR, f'lumi_v21_fullscreen_{code}_{SUF}.png'))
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
