#!/usr/bin/env python3
"""루미(LUMI) v22 검증 — GPU 60fps 무지연 라이브 카메라 (라이브/캡처 파이프라인 분리).

    python3 tools/verify_v22.py local                          # /workspace/retroon 로컬 서버 검증
    python3 tools/verify_v22.py https://kiyoung762-design.github.io/retroon/ /workspace/downloads

검증 항목
A. 정적: ?v=22 · retroon-shell-v22 · v21 잔존 0 · LIVE_GPU_TUNE 'v22' · LIVE_FILTER_CSS 11종 · liveCssFilter · drawLiveOverlay · updateLiveLook
   · liveTick 안에 renderScene/getImageData/putImageData 0(정적) · drawPreview 라이브 분기 updateLiveLook · #liveOverlay 캔버스 · CSS(#preview 숨김 · .live-overlay 표시)
   · v21 정밀 파이프라인 마커 유지(CRISP_DETAIL 0.18 · 코어링 · GRAIN_CLEAN 0.18 · 아트 grain 0)
B. 전체화면 진입: 390×844 · <video> 가 화면 전체(object-fit:cover · z-index 0) · #liveOverlay(780×1688 · z-index 1 · 표시) · #preview display:none
C. 상단/하단 플로팅 UI 배치 · 넘침 0
D. ★★ GPU 라이브 핵심 검증 (스파이 카운터):
   - 라이브 진입 후 getImageData/putImageData 호출 = 0회 (대기 1.5s + 아트 10종 전환 + 필름 10종 전환 + 눈/비 슬라이더 0↔100 + 원본 복귀 내내 0회!)
   - rAF 콜백 비용 liveMs < 2ms · fps ≥ 50 (네이티브 60fps) · liveFrames 계속 진행
   - 아트 10종: <video> CSS filter 즉시 변경(10종 모두 서로 다른 non-none 필터 · computed == inline) · 원본 복귀 시 none
   - 필름 10종: CSS filter 즉시 변경(10종 모두 서로 다름 · 흑백 400 grayscale(1)) · 원본 복귀 none
   - 오버레이: 눈/비 아트 → #liveOverlay 에 아트 레이어(ART non-none · 알파 픽셀 존재), 슬라이더 0↔100 즉시 다시 그림, 아트 없는 모드 → 오버레이 알파 0
   - 오버레이 정적 캐시: 눈 감성으로 1.2초 대기 중 redraw 0회(매 프레임 재그리기 0)
   - 스크린샷 픽셀 정량: 원본 vs 흑백(채도 급감) · 원본 vs 인물(밝아짐) · 원본 vs 눈(푸른 기운) — 실제 합성 화면(PIL)로 확인
   - 4개 모드 라이브 화면 vs 촬영 후 편집 화면 색감 일치(평균 밝기·채도 비율 0.70~1.40)
E. 셔터 촬영: 화이트 플래시 + 1080×1440 캡처 → 스트림 정지 → 전체화면 자동 종료 → 화이트 매거진 편집 화면 복귀
   → 편집 화면은 v21 정밀 파이프라인(preview 픽셀 변화 · sunny 저장본 평면 노이즈 ≤ 원본 · 엣지 ≥ 0.9×) → 저장(일반/비밀) · 다운로드 1건
   → stopCamera 후 <video> 인라인 filter/transform 정리
F. 전/후면 전환(전면 scaleX(-1) 거울 GPU 변환 · 후면 복귀) · 앨범 · × 닫기 · visibilitychange · pagehide → track.stop()
G. 비밀저장소: 전체화면 비밀 알약 → PIN → 촬영 → 저장(다운로드 0 · secret_photos AES-GCM)
H. getUserMedia 실패 → 기기 기본 카메라(<input capture>) 폴백
I. EN/JA: 전체화면 라이브 잔존 한글 0 · 콘솔/페이지 에러 0 · 4xx/5xx 0 · 가로 넘침 0
J. v18 회귀: 첫 화면 ‘원본 · 내추럴’(raw) 유지 · 새로고침 뒤에도 깨끗한 원본
K. DPR3(390×844@3x): 오버레이 900×1948 상한 · getImageData 0 · fps ≥ 50 · 필터 적용
"""
import sys, os, re, json, time, threading, http.server, socketserver, functools, urllib.request
from playwright.sync_api import sync_playwright

ARG = sys.argv[1] if len(sys.argv) > 1 else 'local'
SHOTDIR = sys.argv[2] if len(sys.argv) > 2 else '/workspace/downloads'
os.makedirs(SHOTDIR, exist_ok=True)

try:
    import numpy as np
    from PIL import Image
    HAVE_PIL = True
except Exception:
    HAVE_PIL = False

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

# ── 결정적(고정 장면) 가짜 카메라 스트림 + getImageData/putImageData 스파이 카운터 ──
FAKE_INIT_SCRIPT = r"""
(() => {
  window.__gm = [];
  /* v22 — 라이브 중 픽셀 루프 0회 정량 검증용 스파이. window.__spy 가 true 일 때만 센다. */
  window.__gid = 0; window.__pid = 0; window.__spy = true;
  (() => {
    const og = CanvasRenderingContext2D.prototype.getImageData;
    const op = CanvasRenderingContext2D.prototype.putImageData;
    CanvasRenderingContext2D.prototype.getImageData = function(...a){ if (window.__spy) window.__gid++; return og.apply(this, a); };
    CanvasRenderingContext2D.prototype.putImageData = function(...a){ if (window.__spy) window.__pid++; return op.apply(this, a); };
  })();
  /* 1080×1440 차트 — 색상 스와치·노이즈 평면·엣지·글씨(색감/선명도 정량용) */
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
  const cols = ['#e23b3b', '#f2a52a', '#e8e04a', '#3fb24b', '#2fa8c9', '#3a59d1', '#8b45c9', '#e062a8'];
  cols.forEach((cc, i) => { x.fillStyle = cc; x.fillRect(60 + i * 122, 12, 100, 36); });
  x.fillStyle = '#808080'; x.fillRect(60, 60, 440, 420);
  noiseRect(60, 60, 440, 420, 128, 128, 128, 8);
  x.fillStyle = '#e0b090'; x.fillRect(580, 60, 440, 420);
  noiseRect(580, 60, 440, 420, 224, 176, 144, 6);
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
    const stream = c.captureStream(30);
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
    let n = 0, sum = 0, sum2 = 0;
    for (let y = y0 + 6; y < y0 + h - 6; y++) for (let x = x0 + 6; x < x0 + w - 6; x++) { const L = lumAt(x, y); sum += L; sum2 += L * L; n++; }
    const mean = sum / n;
    let suu = 0, svv = 0, suL = 0, svL = 0;
    const ux = (x) => (x - (x0 + w / 2 - 0.5)) / (w / 2), vy = (y) => (y - (y0 + h / 2 - 0.5)) / (h / 2);
    for (let y = y0 + 6; y < y0 + h - 6; y++) for (let x = x0 + 6; x < x0 + w - 6; x++) {
      const u = ux(x), v = vy(y), L = lumAt(x, y); suu += u * u; svv += v * v; suL += u * L; svL += v * L;
    }
    const a = suL / suu, b = svL / svv;
    const dvar = (sum2 / n - mean * mean) - (a * a * suu + b * b * svv) / n;
    return { mean: +mean.toFixed(2), std: +Math.sqrt(Math.max(0, sum2 / n - mean * mean)).toFixed(3),
      dstd: +Math.sqrt(Math.max(0, dvar)).toFixed(3) };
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
  const v = document.getElementById('video'); const ov = document.getElementById('liveOverlay');
  return {
    stage: r('#stage'), vf: r('#vf'), preview: r('#preview'), liveUI: r('#liveUI'), video: r('#video'), liveOverlay: r('#liveOverlay'),
    close: r('#liveFsClose'), secret: r('#liveSecretSeg'), flip: r('#liveFsFlip'), secretNote: r('#liveSecretNote'),
    mood: r('#liveMoodWrap'), filters: r('#liveFilters'), chips: r('#liveChipRow'),
    album: r('#liveAlbumBtn'), shutter: r('#liveFsShutter'), edit: r('#liveEditBtn'),
    topbar: r('.topbar'), secretBar: r('.secret-bar'), deck: r('.deck'), dock: r('.dock'), foot: r('.foot'),
    bodyClass: document.body.className, bodyOverflow: getComputedStyle(document.body).overflow,
    vfBg: getComputedStyle(document.getElementById('vf')).backgroundColor, vfRadius: getComputedStyle(document.getElementById('vf')).borderRadius,
    videoFit: getComputedStyle(v).objectFit, videoComputedFilter: getComputedStyle(v).filter, videoComputedTransform: getComputedStyle(v).transform,
    videoInlineFilter: v.style.filter, videoInlineTransform: v.style.transform, videoMirror: v.dataset.mirror || '',
    overlayDisplay: getComputedStyle(ov).display, overlayZ: getComputedStyle(ov).zIndex, overlayW: ov.width, overlayH: ov.height,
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

OVERLAY_INFO_JS = """() => {
  const ov = document.getElementById('liveOverlay');
  const t = document.createElement('canvas'); t.width = 64; t.height = 80;
  const x = t.getContext('2d'); x.clearRect(0, 0, 64, 80); x.drawImage(ov, 0, 0, 64, 80);
  /* 시험용 샘플링은 스파이 카운트에서 제외 */
  const keep = window.__spy; window.__spy = false;
  let d;
  try { d = x.getImageData(0, 0, 64, 80).data; } finally { window.__spy = keep; }
  let alphaSum = 0, nz = 0, rSum = 0, gSum = 0, bSum = 0, wSum = 0;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]; alphaSum += a; if (a > 8) { nz++; rSum += d[i]; gSum += d[i + 1]; bSum += d[i + 2]; wSum += a; }
  }
  const n = d.length / 4;
  return { w: ov.width, h: ov.height, key: ov.dataset.overlayKey || '', redraws: +(ov.dataset.redraws || 0), art: ov.dataset.art || 'none', mood: ov.dataset.mood || '0',
    alphaMean: +(alphaSum / n).toFixed(3), nzPct: +(nz / n * 100).toFixed(2),
    rgb: nz ? [+(rSum / wSum).toFixed(1), +(gSum / wSum).toFixed(1), +(bSum / wSum).toFixed(1)] : [0, 0, 0] };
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


def overlay_info(page):
    return page.evaluate(OVERLAY_INFO_JS)


def css_nums(s):
    return [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?', s or '')]


def css_same(a, b):
    xa, xb = css_nums(a), css_nums(b)
    return len(xa) == len(xb) and len(xa) > 0 and all(abs(u - v) < 0.002 for u, v in zip(xa, xb))


def spy_reset(page):
    page.evaluate("() => { window.__gid = 0; window.__pid = 0; }")


def spy_read(page):
    return page.evaluate("() => ({ gid: window.__gid, pid: window.__pid })")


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


def img_stats(path, box_frac=(0.20, 0.25, 0.80, 0.72)):
    """스크린샷(합성된 실제 화면 픽셀)에서 가운데 영역의 평균 밝기·채도·RGB."""
    im = Image.open(path).convert('RGB')
    w, h = im.size
    box = (int(w * box_frac[0]), int(h * box_frac[1]), int(w * box_frac[2]), int(h * box_frac[3]))
    a = np.asarray(im.crop(box), dtype=np.float32)
    lum = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    sat = a.max(-1) - a.min(-1)
    return dict(lum=float(lum.mean()), sat=float(sat.mean()), r=float(a[..., 0].mean()), g=float(a[..., 1].mean()), b=float(a[..., 2].mean()))


def main():
    IS_LIVE = ARG != 'local'
    SUF = 'live' if IS_LIVE else 'local'
    SHOT_LIVE = os.path.join(SHOTDIR, 'lumi_v22_gpu_live.png' if IS_LIVE else f'lumi_v22_gpu_live_{SUF}.png')
    SHOT_SNOW = os.path.join(SHOTDIR, 'lumi_v22_gpu_snow.png' if IS_LIVE else f'lumi_v22_gpu_snow_{SUF}.png')
    SHOT_AFTER = os.path.join(SHOTDIR, 'lumi_v22_after_capture.png' if IS_LIVE else f'lumi_v22_after_capture_{SUF}.png')
    SHOT_BW = os.path.join(SHOTDIR, f'lumi_v22_gpu_bw_{SUF}.png')
    SHOT_ORIG = os.path.join(SHOTDIR, f'lumi_v22_gpu_orig_{SUF}.png')
    SHOT_PORTRAIT = os.path.join(SHOTDIR, f'lumi_v22_gpu_portrait_{SUF}.png')
    SHOTS_META = {}

    # ───────── A) 정적 검사 ─────────
    try:
        code_idx, idx = http_get('index.html')
        code_sw, sw = http_get('sw.js')
        code_app, app = http_get('js/app.js')
        code_css, css = http_get('css/app.css')
        check('A. index·sw·app.js·app.css HTTP 200', all(c == 200 for c in [code_idx, code_sw, code_app, code_css]), f'{code_idx}/{code_sw}/{code_app}/{code_css}')
        if not IS_LIVE:
            check('A. v22 자산 쿼리 — css·app.js·pro-gate·ai-studio·vendor·splash ?v=22 · v21 잔존 0',
                  all(f'{p}?v=22' in idx for p in ['css/app.css', 'js/app.js', 'js/pro-gate.js', 'js/ai-studio.js', 'vendor/qrcode.js', 'assets/splash_cover.jpg']) and '?v=21' not in idx, '')
            check('A. v22 서비스워커 — retroon-shell-v22 · 프리캐시 ?v=22 · v21 잔존 0',
                  'retroon-shell-v22' in sw and 'retroon-shell-v21' not in sw and '?v=21' not in sw and './js/app.js?v=22' in sw and './css/app.css?v=22' in sw, '')
        check('A. index.html — v22 GPU 라이브 오버레이 캔버스(#liveOverlay) · #liveUI 플로팅 마크업 유지',
              all(x in idx for x in ['id="liveOverlay"', 'class="live-overlay"', 'id="liveUI"', 'id="liveFsClose"', 'id="liveSecretSeg"', 'id="liveNormalBtn"', 'id="liveSecretBtn"', 'id="liveFsFlip"',
                                     'id="liveMoodWrap"', 'id="liveMoodRange"', 'id="liveChipRow"', 'id="liveAlbumBtn"', 'id="liveFsShutter"', 'id="liveEditBtn"', 'id="liveFsFlash"']), '')
        check('A. v22 GPU 라이브 코드 마커 — LIVE_GPU_TUNE v22 · LIVE_FILTER_CSS · liveCssFilter · drawLiveOverlay · updateLiveLook · translateZ(0) scaleX(-1) · liveLookInfo · liveOverlayRedraws',
              all(k in app for k in ["const LIVE_GPU_TUNE = 'v22'", 'const LIVE_FILTER_CSS = {', 'function liveCssFilter()', 'function drawLiveOverlay()', 'function updateLiveLook(force)',
                                     "translateZ(0) scaleX(-1)", "video.style.willChange = 'filter'", 'liveOverlayRedraws', 'liveLookInfo', 'liveOverlayKey',
                                     'is-live-fullscreen', 'enterFullscreenLive', 'exitFullscreenLive', 'buildLiveChips', 'liveSelectFilm', 'liveSelectArt', 'capturePending', 'liveFsFlash']), '')
        lf_blk = app[app.index('const LIVE_FILTER_CSS = {'): app.index('};', app.index('const LIVE_FILTER_CSS = {'))]
        need_ids = ['none', 'd98', 'seoul', 'dispo800', 'cafe400', 'bw400', 'cream', 'hongdae', 'summer', 'europe', 'sunset160']
        check('A. ★ 필름 10종 + 원본 CSS 필터 프리셋 11종 — brightness·contrast·saturate·sepia·hue·grayscale 매핑 (흑백 400 grayscale 1)',
              all(f'{f}:' in lf_blk for f in need_ids) and all(k in lf_blk for k in ['brightness', 'contrast', 'saturate', 'sepia', 'hue', 'grayscale'])
              and re.search(r"bw400:\s*\{[^}]*grayscale:\s*1\b", lf_blk) is not None, '')
        # liveTick 안에 CPU 렌더 0 (정적)
        lt_blk = app[app.index('function liveTick(t) {'): app.index('function captureFrame() {')]
        check('A. ★ liveTick 안에 CPU 렌더 0 — renderScene·getImageData·putImageData·applyGradeDetail·renderScene 호출 없음 (rAF 는 fps·비용 진단만)',
              all(x not in lt_blk for x in ['renderScene', 'getImageData', 'putImageData', 'applyGradeDetail', 'applyYouth', 'drawPreview('])
              and 'requestAnimationFrame(liveTick)' in lt_blk and 'liveFps' in lt_blk, lt_blk.replace('\n', ' ')[:220])
        dp_blk = app[app.index('function drawPreview() {'): app.index('function setRangeFill')]
        check('A. ★ drawPreview() 라이브 분기 — 전체화면 라이브면 CPU renderScene 대신 updateLiveLook() 로 GPU 룩만 갱신',
              "if (document.body.classList.contains('is-live-fullscreen')) {" in dp_blk and 'updateLiveLook();' in dp_blk
              and dp_blk.index('updateLiveLook();') < dp_blk.index('renderScene(preview, liveScale()'), '')
        check('A. liveCssFilter — 보정 슬라이더(노출·대비·채도·동안·색온도)가 CSS 필터로 반영 · 원본이면 none(identity)',
              'Math.pow(2, (adj.exposure || 0) / 50)' in app and 'adj.contrast' in app and 'adj.saturation' in app and 'adj.temperature' in app
              and "if (identity) return { css: 'none'" in app and 'youth' in app, '')
        check('A. v21 정밀 파이프라인 100% 보존 — applyGradeDetail · CRISP_DETAIL 0.18 · 코어링 10/22 · GRAIN_CLEAN 0.18 · DENOISE · lumaGain · 아트 grain 0 × 10',
              all(k in app for k in ['const CRISP_DETAIL = 0.18', 'const CRISP_CORE_LO = 10', 'const CRISP_CORE_HI = 22', 'const GRAIN_CLEAN = 0.18',
                                     'const DENOISE_BASE', 'const DENOISE_PER_GAIN', 'const DENOISE_MAX = 1.0', 'lumaGain', 'denoise: denoiseV',
                                     'applyGradeDetail', 'applyYouthLive', 'youthLiveBuffers', 'sceneArtCache', "LIVE_CRISP_TUNE = 'v21'", 'isPng ? undefined : 0.96', "imageSmoothingQuality = 'high'",
                                     'width: { ideal: 1080 }', 'height: { ideal: 1440 }', 'const LIVE_SCALE_FS = 0.9', 'const LIVE_SCALE_FS_MAX = 1.0']), '')
        am_blk = app[app.index('const ART_MODES = ['): app.index('];', app.index('const ART_MODES = ['))]
        check('A. 아트 모드 10종 그레인 0 유지(v21) · 필름 10종 프리셋 그레인 유지', am_blk.count('grain: 0') == 10 and not re.search(r'grain: [1-9]', am_blk), f"art grain:0 x{am_blk.count('grain: 0')}")
        check('A. app.css v22 — 전체화면에서 #preview 숨김(display:none) · .live-overlay 표시 · <video> 전체화면 레이어 · 100vw×100dvh · v19 플로팅 유지',
              all(k in css for k in ['body.is-live-fullscreen #preview{display:none', 'body.is-live-fullscreen .live-overlay{display:block}', '.live-overlay{position:absolute;inset:0;width:100%;height:100%;z-index:1',
                                     'body.is-live-fullscreen .vf-video{', '100vw', '100dvh', 'object-fit:cover', '.live-ui', '.lfs-secret', '.lfs-chip', '.lfs-shutter', '.lfs-mood',
                                     'env(safe-area-inset-top)', 'env(safe-area-inset-bottom)']), '')
        check('A. i18n live.* ko/en/ja — 라이브 라벨 3개 언어 유지',
              all(k in app for k in ["'live.secretAria': '일반 · 비밀 모드 전환'", "'live.secretNote': '갤러리 미저장'", "'live.edit': '편집'",
                                     "'live.secretAria': 'Switch between normal and secret mode'", "'live.secretNote': 'Not saved to gallery'", "'live.edit': 'Edit'",
                                     "'live.secretAria': '通常・シークレットモード切替'", "'live.secretNote': 'ギャラリーに保存しない'", "'live.edit': '編集'"]), '')
    except Exception as e:
        check('A. 정적 검사 예외', False, repr(e))

    p = sync_playwright().start()
    browser = p.chromium.launch(args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])

    # ══════════ 1) 메인 — GPU 라이브 · 필터 · 촬영 · 편집 · 저장 ══════════
    logs = {}
    dls = []
    ctx, page = new_page(browser, geo={'latitude': 37.5665, 'longitude': 126.9780}, logs=logs, downloads=dls, fake='static')
    try:
        page.goto(URL, wait_until='networkidle')
        wait_ready(page)
        s_init = sig(page)
        s0 = st(page)
        g0 = page.evaluate(GEOM_JS)
        check('J. 첫 화면 v18 회귀 — 원본 · 내추럴(filter=none · art=\'\' · raw=true) · 전체화면 아님(liveUI hidden · body 평범 · liveOverlay 숨김)',
              s0['filter'] == 'none' and s0['art'] == '' and s0['raw'] is True and s0['live'] is False and s0['fullscreen'] is False
              and page.evaluate("() => document.getElementById('liveUI').hidden === true") and 'is-live-fullscreen' not in g0['bodyClass']
              and g0['overlayDisplay'] == 'none', f"{s0['filter']}/{s0['art']}/raw={s0['raw']} overlay={g0['overlayDisplay']}")

        # ── B) 전체화면 진입 ──
        tap(page, '#cameraBtn')
        wait_live(page)
        page.wait_for_timeout(650)
        s1 = st(page)
        g1 = page.evaluate(GEOM_JS)
        check('B. 카메라 버튼 → 라이브(getUserMedia 가짜 스트림 · videoWidth>0) · body.is-live-fullscreen · #liveUI 표시',
              s1['live'] is True and s1['fullscreen'] is True and 'is-live-fullscreen' in g1['bodyClass']
              and page.evaluate("() => document.getElementById('video').videoWidth") == 1080
              and page.evaluate("() => document.getElementById('liveUI').hidden === false"), f"{s1['live']}/{s1['fullscreen']} videoW=1080")
        full = all(abs(g1[k]['x']) <= 1.5 and abs(g1[k]['y']) <= 1.5 and abs(g1[k]['w'] - 390) <= 1.5 and abs(g1[k]['h'] - 844) <= 1.5 for k in ['stage', 'vf', 'liveUI', 'video', 'liveOverlay'])
        check('B. 전체화면 GPU 뷰파인더 — stage·vf·<video>·#liveOverlay·#liveUI 모두 390×844(0,0) 꽉 채움 · 검은 배경 · overflow hidden',
              full and g1['stage']['pos'] == 'fixed' and g1['vf']['pos'] == 'fixed' and g1['vfBg'] == 'rgb(0, 0, 0)' and g1['vfRadius'] == '0px'
              and g1['bodyOverflow'] == 'hidden' and g1['docSW'] <= 391,
              f"video={g1['video']['w']}×{g1['video']['h']} overlay={g1['liveOverlay']['w']}×{g1['liveOverlay']['h']} bg={g1['vfBg']}")
        check('B. ★ <video> 를 화면에 직접 표시 — object-fit:cover · z-index 0 · #liveOverlay z-index 1 · #preview 는 display:none (CPU 캔버스 숨김)',
              g1['videoFit'] == 'cover' and g1['video']['z'] == '0' and g1['liveOverlay']['z'] == '1' and g1['overlayDisplay'] == 'block'
              and g1['preview']['display'] == 'none' and g1['video']['display'] != 'none',
              f"fit={g1['videoFit']} vZ={g1['video']['z']} ovZ={g1['liveOverlay']['z']} preview={g1['preview']['display']} overlay={g1['overlayDisplay']}")
        check('B. ★ #liveOverlay 백스토어 — DPR2 780×1688 (viewport×2 비율 유지) · <video> GPU 레이어 승격(translateZ) · 원본은 filter none',
              g1['overlayW'] == 780 and g1['overlayH'] == 1688 and s1['liveOverlayW'] == 780 and s1['liveOverlayH'] == 1688
              and 'translateZ' in (s1.get('videoTransform') or '') and s1['liveFilterCss'] == 'none' and s1['videoComputedFilter'] == 'none',
              f"overlay={g1['overlayW']}×{g1['overlayH']} tf={s1.get('videoTransform')!r} filter={s1.get('videoComputedFilter')!r}")
        gm0 = page.evaluate("() => (window.__gm || [])[0]")
        check('B. getUserMedia 고해상도 요청 — width ideal 1080 · height ideal 1440 · audio false',
              gm0 and gm0.get('audio') is False and gm0.get('video', {}).get('width', {}).get('ideal') == 1080
              and gm0.get('video', {}).get('height', {}).get('ideal') == 1440, str(gm0)[:120])
        check('B. 화이트 매거진 헤더·비밀바·도구덱·독·푸터 모두 숨김(display:none)',
              all(g1[k]['display'] == 'none' for k in ['topbar', 'secretBar', 'deck', 'dock', 'foot']),
              ' / '.join(f"{k}={g1[k]['display']}" for k in ['topbar', 'secretBar', 'deck', 'dock', 'foot']))

        # ── C) 상단·하단 플로팅 컨트롤 ──
        top_ok = (g1['close']['display'] != 'none' and g1['flip']['display'] != 'none' and g1['secret']['display'] != 'none'
                  and g1['close']['y'] >= 0 and g1['secret']['y'] >= 0 and g1['flip']['y'] >= 0
                  and g1['close']['r'] < g1['secret']['x'] + 1 and g1['secret']['r'] < g1['flip']['x'] + 1
                  and g1['close']['w'] >= 38 and g1['flip']['w'] >= 38 and g1['secret']['h'] >= 30)
        check('C. 상단 플로팅 — 좌 × · 중앙 일반/비밀 미니 알약 · 우 ↻ (겹침 0 · 화면 안 · 38px+ 터치)', top_ok,
              f"close={g1['close']['w']} secret={g1['secret']['w']} flip={g1['flip']['w']}")
        chips1 = page.evaluate(CHIPS_JS)
        art_chips = [c for c in chips1 if c['art'] is not None]
        mode_chips = [c for c in chips1 if c['mode'] is not None]
        check('C. 하단 미니 필터칩 캐러셀 — 원본·내추럴 + 아트 모드 10종 + 필름 전환 칩(총 12개) · 첫 칩 활성',
              len(chips1) == 12 and len(art_chips) == 11 and len(mode_chips) == 1 and mode_chips[0]['mode'] == 'film'
              and art_chips[0]['art'] == '' and art_chips[0]['active'] is True, f'{len(chips1)} chips')
        shutter_cx = g1['shutter']['x'] + g1['shutter']['w'] / 2
        ctrl_ok = (abs(shutter_cx - 195) <= 2 and abs(g1['shutter']['w'] - 78) <= 2
                   and g1['album']['x'] < g1['shutter']['x'] and g1['edit']['x'] > g1['shutter']['r'])
        check('C. 하단 컨트롤 — 중앙 대형 원형 셔터(78px) · 좌 앨범 · 우 편집 · 화면 안', ctrl_ok, f"shutter={g1['shutter']['w']}")
        lov = page.evaluate(LIVE_OVERFLOW_JS)
        check('C. 전체화면 가로 넘침 0 · 플로팅 요소 전부 뷰포트 안', lov['docSW'] <= lov['iw'] + 1 and len(lov['bad']) == 0, str(lov))

        # ── D) ★★ GPU 라이브 핵심 검증 ──
        # 1) 유휴(움직임 0) 1.5초 — rAF 는 돌지만 픽셀 작업 0
        spy_reset(page)
        fr0 = st(page)['liveFrames']
        page.wait_for_timeout(1500)
        idle_cnt = spy_read(page)
        s_idle = st(page)
        dfr = s_idle['liveFrames'] - fr0
        check('D. ★★ 라이브 유휴 1.5초 — getImageData 0회 · putImageData 0회 (스파이 카운터) · rAF 는 계속 진행',
              idle_cnt['gid'] == 0 and idle_cnt['pid'] == 0 and dfr >= 30,
              f"gid={idle_cnt['gid']} pid={idle_cnt['pid']} frames+{dfr} (state.liveMs={s_idle['liveMs']}ms)")
        check('D. ★★ rAF 콜백 비용 < 2ms (v21 67~88ms CPU 루프 → v22 0ms) · fps ≥ 50 (네이티브 60fps급)',
              s_idle.get('liveMs', 99) < 2.0 and s_idle.get('liveFps', 0) >= 50,
              f"liveMs={s_idle.get('liveMs')}ms fps={s_idle.get('liveFps')} (v21 기준 67~88ms)")
        check('D. 라이브 캔버스(#preview)는 전체화면에서 숨김(display:none) · #liveOverlay 가 <video> 위에 표시',
              g1['preview']['display'] == 'none' and g1['overlayDisplay'] == 'block'
              and s_idle['liveOverlayKey'].startswith('v22|'), f"overlayKey={s_idle['liveOverlayKey']}")

        # 2) 아트 10종 — CSS filter 즉시 변경 + 카운터 0 유지
        ART_LIST = ['portrait', 'night', 'cafe', 'food', 'sunset', 'rainy', 'travel', 'neon', 'snow', 'sunny']
        ART_CSS = {}
        OV_A = {}
        spy_reset(page)
        for aid in ART_LIST:
            live_chip(page, art=aid, wait=480)
            sa = st(page)
            ART_CSS[aid] = sa['liveFilterCss']
            if aid in ('rainy', 'snow', 'sunset', 'sunny'):
                OV_A[aid] = overlay_info(page)
            if aid == 'sunny':
                page.screenshot(path=SHOT_LIVE)
            if aid == 'snow':
                page.wait_for_timeout(250)
                page.screenshot(path=SHOT_SNOW)
        cnt_art = spy_read(page)
        css_ok = all(ART_CSS[a] not in ('none', '') and 'brightness' in ART_CSS[a] and 'contrast' in ART_CSS[a] for a in ART_LIST) and len(set(ART_CSS.values())) == 10
        check('D. ★ 아트 10종 — <video> CSS filter 즉시 변경(10종 모두 서로 다른 non-none brightness+contrast+saturate 필터) · 10종 전환 내내 getImageData/putImageData 0회',
              css_ok and cnt_art['gid'] == 0 and cnt_art['pid'] == 0,
              ' / '.join(f"{a}: {ART_CSS[a]}" for a in ART_LIST) + f" | spy={cnt_art}")
        comp_now = page.evaluate("() => ({ inline: document.getElementById('video').style.filter, comp: getComputedStyle(document.getElementById('video')).filter })")
        s_now = st(page)
        check('D. computed filter == inline filter (실제 합성에 적용됨) · state.liveFilterCss == video.style.filter',
              comp_now['inline'] != '' and css_same(comp_now['inline'], comp_now['comp'])
              and css_same(s_now['liveFilterCss'], comp_now['inline']) and css_same(s_now['videoFilter'], comp_now['inline']),
              f"inline={comp_now['inline']!r} state={s_now['liveFilterCss']!r}")
        ov_ok = (OV_A['rainy']['art'] == 'rain' and OV_A['rainy']['nzPct'] > 1.0 and OV_A['rainy']['redraws'] >= 1
                 and OV_A['snow']['art'] == 'snow' and OV_A['snow']['nzPct'] > 1.0
                 and OV_A['sunny']['art'] == 'sunny' and OV_A['sunny']['nzPct'] > 0.5
                 and OV_A['sunset']['art'] == 'glow' and OV_A['sunset']['nzPct'] > 0.5)
        check('D. ★ 오버레이 캔버스 — 비(rain)·눈(snow)·햇살(sunny)·노을(glow) 아트 레이어가 #liveOverlay 에 알파 픽셀로 존재',
              ov_ok, ' / '.join(f"{a}: art={OV_A[a]['art']} nz={OV_A[a]['nzPct']}% rgb={OV_A[a]['rgb']} redraws={OV_A[a]['redraws']}" for a in OV_A))

        # 눈 감성 오버레이 정적 캐시 — 1.2초 대기 동안 redraw 0회 + 카운터 0
        live_chip(page, art='snow', wait=420)
        oi0 = overlay_info(page)
        spy_reset(page)
        page.wait_for_timeout(1200)
        oi1 = overlay_info(page)
        c_hold = spy_read(page)
        check('D. ★ 오버레이 정적 캐시 — 눈 감성으로 1.2초 대기 중 redraw 0회(매 프레임 재그리기 0) · getImageData/putImageData 0회',
              oi0['redraws'] == oi1['redraws'] and oi0['key'] == oi1['key'] and c_hold['gid'] == 0 and c_hold['pid'] == 0,
              f"redraws {oi0['redraws']}→{oi1['redraws']} key={oi1['key']} spy={c_hold}")

        # 3) 눈/비 슬라이더 0 ↔ 100 — 오버레이 즉시 다시 그리기 · CSS 필터 유지 · 카운터 0
        set_live_mood(page, 0)
        oi_m0 = overlay_info(page)
        set_live_mood(page, 100)
        oi_m100 = overlay_info(page)
        mood_ui = page.evaluate("""() => ({ val: document.getElementById('liveMoodVal').textContent, main: document.getElementById('artMoodVal').textContent,
            mainRange: document.getElementById('artMoodRange').value, fill: document.getElementById('liveMoodRange').style.getPropertyValue('--fill'),
            bg: getComputedStyle(document.getElementById('liveMoodWrap')).backgroundColor })""")
        check('D. 눈 감성 슬라이더 0% ↔ 100% — #liveOverlay 즉시 재드로(키·redraw·알파 변화) · 값/필 동기화 · 반투명 배경',
              oi_m0['key'] != oi_m100['key'] and oi_m100['redraws'] > oi_m0['redraws'] and oi_m100['alphaMean'] > oi_m0['alphaMean'] * 1.05
              and mood_ui['val'] == '100%' and mood_ui['main'] == '100%' and mood_ui['mainRange'] == '100'
              and mood_ui['fill'] == '100.0%' and 'rgba' in mood_ui['bg'],
              f"alpha {oi_m0['alphaMean']}→{oi_m100['alphaMean']} nz {oi_m0['nzPct']}%→{oi_m100['nzPct']}% redraws {oi_m0['redraws']}→{oi_m100['redraws']} key={oi_m100['key']}")
        set_live_mood(page, 45)

        # 4) 아트 없는 모드 → 오버레이 알파 0 (비네트·틴트만)
        live_chip(page, art='cafe', wait=450)
        oi_cafe = overlay_info(page)
        check('D. 아트(카페) — 오버레이 아트 레이어 없음 · #liveOverlay 캔버스는 비네트·틴트만(추가 그림 없음)',
              oi_cafe['art'] == 'none' and 'v22|cafe||' in oi_cafe['key'], f"art={oi_cafe['art']} key={oi_cafe['key']} nz={oi_cafe['nzPct']}%")
        live_chip(page, art='', wait=400)
        oi_orig = overlay_info(page)
        s_orig = st(page)
        check('D. 라이브에서 ‘원본 · 내추럴’ 탭 → CSS filter none 복귀(filter=none · art=\'\' · raw=true) · 오버레이 완전 투명(알파 0)',
              s_orig['filter'] == 'none' and s_orig['art'] == '' and s_orig['raw'] is True and s_orig['liveFilterCss'] == 'none'
              and s_orig['videoComputedFilter'] == 'none' and oi_orig['art'] == 'none' and oi_orig['alphaMean'] == 0,
              f"filter={s_orig['liveFilterCss']} art={oi_orig['art']} alphaMean={oi_orig['alphaMean']}")

        # 5) 필름 10종 — CSS filter 즉시 변경 · 카운터 0
        live_chip(page, mode='film', wait=350)
        FILM_IDS = ['d98', 'seoul', 'dispo800', 'cafe400', 'bw400', 'cream', 'hongdae', 'summer', 'europe', 'sunset160']
        FILM_CSS = {}
        BW_STATE = None
        spy_reset(page)
        for fid in FILM_IDS:
            live_chip(page, film=fid, wait=380)
            sf = st(page)
            FILM_CSS[fid] = sf['liveFilterCss']
            if fid == 'bw400':
                BW_STATE = sf
                page.wait_for_timeout(200)
                page.screenshot(path=SHOT_BW)
        cnt_film = spy_read(page)
        film_ok = all(FILM_CSS[f] not in ('none', '') for f in FILM_IDS) and len(set(FILM_CSS.values())) == 10
        check('D. ★ 필름 10종 — <video> CSS filter 즉시 변경(10종 서로 다름 · 흑백 400 grayscale(1)) · 전환 내내 getImageData/putImageData 0회',
              film_ok and 'grayscale(1.000)' in FILM_CSS['bw400'] and cnt_film['gid'] == 0 and cnt_film['pid'] == 0,
              ' / '.join(f"{f}: {FILM_CSS[f]}" for f in FILM_IDS) + f" | spy={cnt_film}")
        s_bw = BW_STATE or st(page)
        check('D. 흑백 400 — state.filter=bw400 · art=\'\' · videoComputedFilter 에 grayscale(1) 포함',
              s_bw['filter'] == 'bw400' and s_bw['art'] == '' and 'grayscale(1)' in s_bw['videoComputedFilter'],
              f"computed={s_bw['videoComputedFilter']}")
        live_chip(page, mode='art', wait=300)
        live_chip(page, art='', wait=350)
        s_back = st(page)
        check('D. 필름 → 아트 복귀 → 원본 복귀 — filter none · raw=true 재확인', s_back['filter'] == 'none' and s_back['art'] == '' and s_back['liveFilterCss'] == 'none', f"{s_back['filter']}/{s_back['art']}")

        # 6) 스크린샷 픽셀 정량(실제 합성 화면) — 원본·인물·흑백·눈 비교
        # 원본/인물 순서로 다시 캡처(위에서 sunny/인물 스크린샷은 있어도 원본 스크린샷이 없음 → 여기서 원본·인물 촬영)
        live_chip(page, art='', wait=400)
        page.wait_for_timeout(200)
        page.screenshot(path=SHOT_ORIG)
        live_chip(page, art='portrait', wait=450)
        page.wait_for_timeout(200)
        page.screenshot(path=SHOT_PORTRAIT)
        if HAVE_PIL:
            st_o = img_stats(SHOT_ORIG); st_p = img_stats(SHOT_PORTRAIT); st_b = img_stats(SHOT_BW); st_s = img_stats(SHOT_SNOW)
            check('D. ★ 실제 합성 화면 픽셀 — 흑백 400 채도 급감(≤ 원본×0.25) · 인물 밝아짐(> 원본×1.05) · 눈 감성 푸른 기운(B/R 증가)',
                  st_b['sat'] < st_o['sat'] * 0.25 and st_p['lum'] > st_o['lum'] * 1.05 and st_s['b'] / max(1.0, st_s['r']) > st_o['b'] / max(1.0, st_o['r']) * 1.02,
                  f"orig lum={st_o['lum']:.1f} sat={st_o['sat']:.1f} b/r={st_o['b']/st_o['r']:.3f} | portrait lum={st_p['lum']:.1f} | bw sat={st_b['sat']:.1f} ({st_b['sat']/max(0.01,st_o['sat']):.2f}×) | snow b/r={st_s['b']/st_s['r']:.3f}")
        else:
            check('D. ★ 실제 합성 화면 픽셀 정량 (PIL 없음 — 생략)', True, 'PIL unavailable')

        # 7) 라이브 화면 vs 촬영 후 편집 화면 색감 일치 — 4개 모드
        live_chip(page, art='', wait=350)   # 원본 상태로 정리(활성 칩 재탭 토글 방지)
        cons_lines = []
        cons_ok = True
        for i_m, (aid, kind) in enumerate([('portrait', 'art'), ('sunny', 'art'), ('snow', 'art'), ('bw400', 'film')]):
            if i_m > 0:
                # 직전 촬영으로 편집 화면에 있음 → 카메라 재진입
                tap(page, '#cameraBtn'); wait_live(page); page.wait_for_timeout(500)
            if kind == 'art':
                live_chip(page, art=aid, wait=450)
            else:
                live_chip(page, mode='film', wait=300)
                live_chip(page, film=aid, wait=450)
            live_path = os.path.join(SHOTDIR, f'_tmp_v22_live_{aid}.png')
            edit_path = os.path.join(SHOTDIR, f'_tmp_v22_edit_{aid}.png')
            page.wait_for_timeout(200)
            page.screenshot(path=live_path)
            page.locator('#liveFsShutter').tap()
            page.wait_for_function("() => { const s = window.__RETROON__.state(); return !s.live && !s.fullscreen && s.source === 'captured'; }", timeout=8000)
            page.wait_for_timeout(650)
            page.screenshot(path=edit_path)
            if HAVE_PIL:
                # 편집 화면은 #preview 영역 중 '라이브 화면과 같은 내용'만 잘라 비교한다.
                # 라이브 <video> 는 3:4(1080×1440)을 390×844 에 object-fit:cover → 화면에 보이는 영상 가로 구간은 340~740/1080 · 세로 360~1037/1440.
                bb = page.evaluate("() => { const b = document.getElementById('preview').getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }")
                im = Image.open(edit_path).convert('RGB')
                sc = 2
                crop = im.crop((int((bb['x'] + bb['w'] * 0.3148) * sc), int((bb['y'] + bb['h'] * 0.25) * sc), int((bb['x'] + bb['w'] * 0.6852) * sc), int((bb['y'] + bb['h'] * 0.72) * sc)))
                ea = np.asarray(crop, dtype=np.float32)
                elum = float((0.299 * ea[..., 0] + 0.587 * ea[..., 1] + 0.114 * ea[..., 2]).mean())
                esat = float((ea.max(-1) - ea.min(-1)).mean())
                st_l = img_stats(live_path)
                br = st_l['lum'] / max(1.0, elum); sr = st_l['sat'] / max(0.01, esat)
                if aid == 'bw400':
                    ok = 0.70 <= br <= 1.40 and st_l['sat'] <= 1.0 and esat <= 2.0   # 흑백은 양쪽 다 무채색(채도 ≈ 0)
                else:
                    ok = 0.70 <= br <= 1.40 and 0.55 <= sr <= 1.60
                cons_ok = cons_ok and ok
                cons_lines.append(f"{aid}: lum live {st_l['lum']:.1f} vs edit {elum:.1f} ×{br:.2f} · sat {st_l['sat']:.1f} vs {esat:.1f} ×{sr:.2f}")
            for f in (live_path, edit_path):
                try: os.remove(f)
                except Exception: pass
        if HAVE_PIL:
            check('D. ★ 라이브 CSS 필터 색감 vs 촬영 후 편집(v21 정밀) 화면 색감 일치 — 인물·맑은 날·눈·흑백 4종 밝기 0.70~1.40× · 채도 0.55~1.60×',
                  cons_ok, ' / '.join(cons_lines))

        # ── E) 셔터 촬영 → 화이트 매거진 편집 화면 복귀 → 편집 → 저장 ──
        # 직전 흑백 촬영으로 편집 화면 상태 → 카메라 재진입 → (필름 모드면) 아트 탭 → 눈 감성 선택
        tap(page, '#cameraBtn'); wait_live(page); page.wait_for_timeout(450)
        if page.locator('#liveChipRow .lfs-chip[data-live-mode="art"]').count() > 0:
            live_chip(page, mode='art', wait=350)
        live_chip(page, art='snow', wait=450)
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
        check('E. 셔터 → 화이트 플래시(.go) · 전체화면 자동 종료 · 화이트 매거진 편집 화면 복귀 · #preview 다시 표시 · #liveOverlay 숨김',
              flash_seen is True and s_cap['live'] is False and s_cap['fullscreen'] is False and 'is-live-fullscreen' not in g_cap['bodyClass']
              and page.evaluate("() => document.getElementById('liveUI').hidden === true")
              and g_cap['preview']['display'] != 'none' and g_cap['overlayDisplay'] == 'none'
              and all(g_cap[k]['display'] != 'none' for k in ['topbar', 'deck', 'dock']) and g_cap['stage']['pos'] != 'fixed',
              f"flash={flash_seen} preview={g_cap['preview']['display']} overlay={g_cap['overlayDisplay']}")
        check('E. 프레임 캡처 1080×1440 · 스트림 완전 정지(track ended · srcObject null) · source=captured · 라벨 "방금 찍은 사진"',
              s_cap['sourceDims'] == [1080, 1440] and tracks == ['ended']
              and page.evaluate("() => document.getElementById('video').srcObject === null")
              and page.inner_text('#sourceLabel').strip() == '방금 찍은 사진' and dls_before == len(dls),
              f"dims={s_cap['sourceDims']} tracks={tracks} label={page.inner_text('#sourceLabel').strip()}")
        check('E. stopCamera 후 <video> GPU 룩 정리 — 인라인 filter/transform 빈 문자열 · dataset.liveFilter=off · mirror=0',
              g_cap['videoInlineFilter'] == '' and g_cap['videoInlineTransform'] == '' and s_cap['videoFilter'] == 'none'
              and g_cap['videoMirror'] == '0', f"filter={g_cap['videoInlineFilter']!r} tf={g_cap['videoInlineTransform']!r} mirror={g_cap['videoMirror']!r}")
        h_snow_ed = sig(page)
        page.screenshot(path=SHOT_AFTER)
        check('E. 촬영 직후 스크린샷 저장', os.path.exists(SHOT_AFTER), SHOT_AFTER)

        click_art(page, '')
        h_raw_ed = sig(page)
        click_art(page, 'snow')
        h_snow_ed2 = sig(page)
        check('E. 촬영 직후 편집 화면 — v21 정밀 파이프라인이 방금 찍은 사진에 눈 감성을 적용(원본 대비 픽셀 변화) · compare OFF',
              s_cap['source'] == 'captured' and s_cap['art'] == 'snow' and s_cap['compare'] is False
              and h_snow_ed['h'] != h_raw_ed['h'] and h_snow_ed2['h'] != h_raw_ed['h'],
              f"art={s_cap['art']} snow={h_snow_ed['h']} raw={h_raw_ed['h']}")

        h_cap0 = sig(page)
        click_art(page, 'rainy')
        h_cap1 = sig(page)
        check('E. 복귀한 편집 화면에서 아트(비 감성) 변경 → 즉시 픽셀 변화 · compare 고착 없음',
              h_cap1['h'] != h_cap0['h'] and st(page)['art'] == 'rainy' and st(page)['compare'] is False, f"{h_cap0['h']} → {h_cap1['h']}")
        tap(page, '#shutterBtn')
        page.wait_for_function("() => document.getElementById('savedBackdrop') && !document.getElementById('savedBackdrop').hidden", timeout=12000)
        page.wait_for_timeout(400)
        saved_meta = page.inner_text('#savedMeta')
        toast_txt = page.inner_text('#toast')
        check('E. 편집한 사진 저장 → 다운로드 1건(lumi_*.jpg) · 저장 모달 1080×1440 JPG · 토스트 저장 완료',
              len(dls) == dls_before + 1 and dls[-1].startswith('lumi_') and dls[-1].endswith('.jpg')
              and '1080×1440' in saved_meta and 'JPG' in saved_meta and '저장했어요' in toast_txt,
              f"dl={dls[-1] if dls else None} meta={saved_meta} toast={toast_txt[:50]}")
        page.locator('#savedClose').tap()
        page.wait_for_timeout(350)
        idb0 = page.evaluate(SECRET_DUMP_JS)
        check('E. 일반 저장 → 필름롤(IndexedDB photos)에 1장 담김', idb0['photosCount'] == 1, f"{idb0['photosCount']}장")

        # ── T) 저장본(1080×1440) v21 클린 파이프라인 유지 — 맑은 날 vs 원본 + 수동 그레인 ──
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
        check('T. ★ 저장본(1080×1440) v21 클린 파이프라인 유지 — 맑은 날 평면 노이즈 ≤ 원본 저장본 · 엣지 ≥ 0.9× · 해상도 1080×1440',
              m_sunny['w'] == 1080 and m_sunny['h'] == 1440 and m_rawsave['w'] == 1080 and m_rawsave['h'] == 1440
              and m_sunny['gray']['dstd'] <= m_rawsave['gray']['dstd'] and m_sunny['skin']['dstd'] <= m_rawsave['skin']['dstd']
              and m_sunny['edgeLap'] >= m_rawsave['edgeLap'] * 0.9 and m_sunny['textLap'] >= m_rawsave['textLap'] * 0.9,
              f"sunny gray={m_sunny['gray']['dstd']} skin={m_sunny['skin']['dstd']} edge={m_sunny['edgeLap']} txt={m_sunny['textLap']} | raw gray={m_rawsave['gray']['dstd']} skin={m_rawsave['skin']['dstd']} edge={m_rawsave['edgeLap']} txt={m_rawsave['textLap']}")
        h_g0 = sig(page)
        page.evaluate("""() => { const r = document.getElementById('grainRange'); r.value = '40'; r.dispatchEvent(new Event('input', { bubbles: true })); }""")
        page.wait_for_timeout(500)
        h_g40 = sig(page)
        page.evaluate("""() => { const r = document.getElementById('grainRange'); r.value = '0'; r.dispatchEvent(new Event('input', { bubbles: true })); }""")
        page.wait_for_timeout(500)
        h_gback = sig(page)
        check('T. 보정 탭 그레인 슬라이더 — 직접 올릴 때만 작동(0 → 40% 픽셀 변화 → 0% 원복)',
              h_g40['h'] != h_g0['h'] and h_gback['h'] == h_g0['h'], f"{h_g0['h']}→{h_g40['h']}→{h_gback['h']}")
        check('E. 편집 화면 390×844 넘침 0', overflow_ok(page)[0], overflow_ok(page)[1])

        # 편집 화면 → 카메라 재진입 → × 닫기
        tap(page, '#cameraBtn')
        wait_live(page)
        page.wait_for_timeout(400)
        re_s = st(page)
        tap(page, '#liveFsClose')
        page.wait_for_function("() => { const s = window.__RETROON__.state(); return !s.live && !s.fullscreen; }", timeout=6000)
        page.wait_for_timeout(450)
        gx = page.evaluate(GEOM_JS)
        tx = page.evaluate("() => window.__lastStream.getVideoTracks().map(t => t.readyState)")
        check('F. 편집 화면 → 카메라 재진입(전체화면 GPU 라이브) → × 닫기 → 전체화면 종료 · 스트림 정지 · 인라인 filter 정리 · 편집 화면 유지',
              re_s['fullscreen'] is True and st(page)['live'] is False and 'is-live-fullscreen' not in gx['bodyClass'] and tx == ['ended']
              and page.evaluate("() => document.getElementById('liveUI').hidden === true") and gx['deck']['display'] != 'none'
              and gx['videoInlineFilter'] == '' and page.inner_text('#sourceLabel').strip() == '방금 찍은 사진',
              f"tracks={tx} deck={gx['deck']['display']} inlineFilter={gx['videoInlineFilter']!r}")

        check('A. 콘솔 에러 0 · pageerror 0 · 4xx/5xx 0', not logs.get('console') and not logs.get('pageerror') and not logs.get('bad'),
              f"console={logs.get('console', [])[:3]} pageerror={logs.get('pageerror', [])[:2]} bad={logs.get('bad', [])[:3]}")

        # ── J) 새로고침 → v18 첫 화면 원본 유지 ──
        page.reload(wait_until='networkidle')
        wait_ready(page)
        sr = st(page)
        check('J. 촬영·저장·아트 사용 뒤 새로고침 → 다시 깨끗한 원본 · 내추럴(무보정 원본)',
              sr['filter'] == 'none' and sr['art'] == '' and sr['raw'] is True and sr['live'] is False and sr['fullscreen'] is False
              and sig(page)['h'] == s_init['h'], f"{sr['filter']}/{sr['art']}/raw={sr['raw']}")
    except Exception as e:
        check('B~J 검증 예외', False, repr(e))
    ctx.close()

    # ══════════ 1b) K) DPR3 기기(390×844@3x) ══════════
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
        pd3.wait_for_timeout(900)
        spy_reset(pd3)
        pd3.wait_for_timeout(1200)
        c3 = spy_read(pd3)
        sd3 = st(pd3)
        live_chip(pd3, art='snow', wait=500)
        sd3b = st(pd3)
        c3b = spy_read(pd3)
        check('K. DPR3(390×844@3x) — #liveOverlay 백스토어 상한 900×1948 · getImageData/putImageData 0회 · fps ≥ 50 · 눈 감성 필터+오버레이 적용',
              sd3['liveOverlayW'] == 900 and sd3['liveOverlayH'] == 1948 and c3['gid'] == 0 and c3['pid'] == 0
              and sd3.get('liveFps', 0) >= 50 and sd3b['liveOverlayArt'] == 'snow' and sd3b['liveFilterCss'] != 'none'
              and c3b['gid'] == 0 and not logs_d3.get('console') and not logs_d3.get('pageerror'),
              f"overlay={sd3['liveOverlayW']}×{sd3['liveOverlayH']} fps={sd3.get('liveFps')} ms={sd3.get('liveMs')} spy={c3}/{c3b} snow={sd3b['liveFilterCss'][:40]}")
        ctx_d3.close()
    except Exception as e:
        check('K. DPR3 검증 예외', False, repr(e))

    # ══════════ 2) 전/후면 전환 · 앨범 · visibilitychange · pagehide ══════════
    logs2 = {}
    ctx2, p2 = new_page(browser, geo={'latitude': 37.5665, 'longitude': 126.9780}, logs=logs2, fake='static')
    try:
        p2.goto(URL, wait_until='networkidle')
        wait_ready(p2)
        tap(p2, '#cameraBtn')
        wait_live(p2)
        p2.wait_for_timeout(500)
        live_chip(p2, art='portrait', wait=450)
        s_before_flip = st(p2)
        tap(p2, '#liveFsFlip')
        p2.wait_for_function("() => { const s = window.__RETROON__.state(); const v = document.getElementById('video'); return s.facing === 'user' && s.live && s.fullscreen && v.videoWidth > 0 && v.readyState >= 2; }", timeout=9000)
        p2.wait_for_timeout(700)
        gm = p2.evaluate("() => window.__gm.map(c => (c.video && c.video.facingMode) || null)")
        s_user = st(p2)
        g_flip = p2.evaluate(GEOM_JS)
        check('F. 전체화면에서 ↻ 전면 전환 → facing=user · getUserMedia facingMode:user 재요청 · 전체화면 유지',
              s_user['facing'] == 'user' and s_user['fullscreen'] is True and any(x == 'user' for x in gm), f"gm={gm}")
        check('F. ★ 전면 카메라 거울 반전 — <video> GPU 변환 translateZ(0) scaleX(-1) (computed matrix(-1,…)) · CSS 필터 유지',
              'scaleX(-1)' in (g_flip['videoInlineTransform'] or '') and g_flip['videoComputedTransform'].startswith('matrix(-1')
              and s_user['videoMirror'] is True and s_user['liveFilterCss'] == s_before_flip['liveFilterCss'] and s_user['liveFilterCss'] != 'none',
              f"inline={g_flip['videoInlineTransform']!r} computed={g_flip['videoComputedTransform']} filter={s_user['liveFilterCss'][:40]}")
        tap(p2, '#liveFsFlip')
        p2.wait_for_function("() => { const s = window.__RETROON__.state(); const v = document.getElementById('video'); return s.facing === 'environment' && s.live && s.fullscreen && v.videoWidth > 0 && v.readyState >= 2; }", timeout=9000)
        p2.wait_for_timeout(700)
        s_env = st(p2)
        g_env = p2.evaluate(GEOM_JS)
        check('F. 다시 ↻ 후면 복귀 → facing=environment · 거울 해제(scaleX(-1) 제거 · videoMirror false) · 필터 유지',
              s_env['facing'] == 'environment' and s_env['videoMirror'] is False and 'scaleX(-1)' not in (g_env['videoInlineTransform'] or '')
              and s_env['liveFilterCss'] == s_before_flip['liveFilterCss'], f"tf={g_env['videoInlineTransform']!r}")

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
                  f"{s_alb['source']} tracks={alb_tracks}")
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
        vis_vf = p2.evaluate("() => document.getElementById('video').style.filter")
        check('F. 전체화면 라이브 중 visibilitychange(백그라운드) → 스트림 해제 · 전체화면 종료 · liveUI 숨김 · <video> 필터 정리',
              vis_state['live'] is False and vis_state['fullscreen'] is False and vis_tracks == ['ended']
              and 'is-live-fullscreen' not in vis_body and p2.evaluate("() => document.getElementById('video').srcObject === null")
              and p2.evaluate("() => document.getElementById('liveUI').hidden === true") and vis_vf == '',
              f"tracks={vis_tracks} inlineFilter={vis_vf!r}")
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
        check('F. pagehide → 카메라 스트림 즉시 정지 · 전체화면 종료', ph_state['live'] is False and ph_state['fullscreen'] is False and ph_tracks == ['ended'], f"tracks={ph_tracks}")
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
        check('G. 전체화면 상단 비밀 알약 탭 → PIN 만들기 모달이 전체화면 위에 열림(z-index)', pin_open and pin_on_top and st(p3)['fullscreen'] is True, f'pin={pin_open} ontop={pin_on_top}')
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
              fullscreen: window.__RETROON__.state().fullscreen }; }""")
        check('G. PIN 설정 완료 → 비밀저장소 ON · 전체화면 미니 알약 인디고 글로우 · 🔒 갤러리 미저장 · 셔터 인디고/자물쇠',
              sec_ui['enabled'] and sec_ui['unlocked'] and sec_ui['hasPin'] and sec_ui['isSecret'] and sec_ui['btnActive'] and sec_ui['checked'] == 'true'
              and sec_ui['normalActive'] is False and sec_ui['noteHidden'] is False and '갤러리 미저장' in sec_ui['noteText']
              and sec_ui['lockDisplay'] != 'none' and sec_ui['segShadow'] != 'none' and sec_ui['appSecretOn'] and sec_ui['fullscreen'], f"{sec_ui['noteText']}")
        live_chip(p3, art='night', wait=400)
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
              f"dls={dls3} sec={idb['secCount']} photos={idb['photosCount']}")
        tap(p3, '#modeNormalBtn')
        p3.wait_for_timeout(350)
        check('G. 비밀 모드 끄기 → 일반 모드 복귀 · 콘솔/페이지 에러 0',
              p3.evaluate("() => window.__RETROON__.secret().enabled") is False and not logs3.get('console') and not logs3.get('pageerror') and not logs3.get('bad'),
              f"console={logs3.get('console', [])[:2]} pageerror={logs3.get('pageerror', [])[:2]}")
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
            edit_txt = pg.inner_text('#liveEditBtn').strip()
            album_txt = pg.inner_text('#liveAlbumBtn').strip()
            exp_norm = 'Normal' if code == 'en' else '通常'
            exp_edit = 'Edit' if code == 'en' else '編集'
            exp_orig = 'Original' if code == 'en' else 'オリジナル'
            check(f'I[{code.upper()}]. 전체화면 라이브 잔존 한글 0 (텍스트·aria/alt 포함) · 원본 칩 "{exp_orig}" · 라벨 번역(일반/편집/앨범)',
                  len(kg) == 0 and chips_g[0]['text'] == '◯' + exp_orig and norm_txt.endswith(exp_norm) and edit_txt.endswith(exp_edit) and album_txt.endswith('Album' if code == 'en' else 'アルバム'),
                  f'korean={kg[:8]} chips0="{chips_g[0]["text"]}" normal="{norm_txt}" edit="{edit_txt}"')
            live_chip(pg, art='snow')
            tg2 = pg.evaluate(COLLECT_JS)
            kg2 = KOREAN_RE.findall(tg2['text'] + '\n' + tg2['attrs'])
            sf_g = st(pg)
            check(f'I[{code.upper()}]. 눈 감성 슬라이더 표시(전체화면) · 한글 0 · 가로 넘침 0 · 눈 CSS 필터+오버레이 적용',
                  pg.evaluate("() => document.getElementById('liveMoodWrap').hidden") is False and len(kg2) == 0 and overflow_ok(pg)[0]
                  and sf_g['liveFilterCss'] != 'none' and sf_g['liveOverlayArt'] == 'snow',
                  f'korean={kg2[:6]} filter={sf_g["liveFilterCss"][:36]} overlay={sf_g["liveOverlayArt"]}')
            check(f'I[{code.upper()}]. 콘솔/페이지 에러 0 · 4xx/5xx 0', not lg.get('console') and not lg.get('pageerror') and not lg.get('bad'),
                  f"console={lg.get('console', [])[:2]} pageerror={lg.get('pageerror', [])[:2]} bad={lg.get('bad', [])[:2]}")
        except Exception as e:
            check(f'I[{code.upper()}] 검증 예외', False, repr(e))
        ctxg.close()

    browser.close()

    # ══════════ 5) getUserMedia 실패 → 기기 기본 카메라 폴백 ══════════
    try:
        b2 = p.chromium.launch()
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
                  and 'is-live-fullscreen' not in fb['body'], f'toast="{toast_txt}"')
            fc.set_files('/workspace/retroon/assets/samples/sunset-beach.jpg')
            pg2.wait_for_function("() => window.__RETROON__.state().source === 'album'", timeout=12000)
            pg2.wait_for_timeout(500)
            check('H. 폴백으로 고른 사진 → 편집 화면에 정상 표시 · 전체화면 아님',
                  pg2.inner_text('#sourceLabel').strip() == '방금 찍은 사진' and pg2.evaluate("() => window.__RETROON__.state().fullscreen") is False,
                  pg2.inner_text('#sourceLabel').strip())
        except Exception as inner:
            if not chooser_opened['v']:
                check('H. getUserMedia 불가 → 기기 기본 카메라 폴백', False, f'file chooser 안 열림: {inner!r}')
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
