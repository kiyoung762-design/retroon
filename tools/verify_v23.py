#!/usr/bin/env python3
"""루미(LUMI) v23 검증 — 온디바이스 AI 스튜디오 4종 체험판 (키·비용 0 · 서버 전송 0).

    python3 tools/verify_v23.py local                          # /workspace/retroon 로컬 서버 검증
    python3 tools/verify_v23.py https://kiyoung762-design.github.io/retroon/ /workspace/downloads

검증 항목
A. 정적: ?v=23 · retroon-shell-v23 · v22 잔존 0 · 온디바이스 어댑터(js/ai-studio.js) · 4종 엔진 마커 · 5종 스틸컷 · AI 작업 DOM · CSS · i18n 3개국어
   · v22 GPU 라이브/정밀 파이프라인 마커 100% 보존
B. v22 핵심 회귀 0: 첫 화면 ‘원본·내추럴’ · GPU 라이브 getImageData/putImageData 0회 · fps≥45 · 라이브 필터 CSS · GPS · 콘솔/페이지 에러 0 · 넘침 0
C. ★★ 4종 실제 픽셀 변화 정량 검증 (1080×1440 합성 테스트 차트를 앨범으로 불러와)
   C1. upscale : 2160×2880 (2배) · 플레인 2× 대비 엣지 샤프니스 ↑ · 평면 노이즈 ↓ · 전/후 슬라이더 드래그 동작 · 해상도 표기
   C2. eraser  : 브러시 마스크 칠하기 → 다중 패스 경계 확산 인페인팅 → 빨간 물체 제거(주변 색과의 색차 급감) · 실행 취소/전체 지우기
   C3. relight : 광원 좌상단 → 우하단 이동 시 밝기 분포 역전(TL↓ BR↑) · 프리셋 3종·세기 슬라이더 즉시 반영 · 해시 변화
   C4. stillcut: 5종 모두 서로 다른 픽셀 해시 · 원본과 모두 다름 · 느와르/흑백 시네마스코프 레터박스 · 잡지 마스트헤드 · 다시 선택
D. 결과 연결: [사진에 적용] → 편집 화면 소스 교체 · [저장] 일반(다운로드 + 저장 모달 + 필름롤) · 비밀저장소 ON 저장(다운로드 0 + AES-GCM 암호문)
E. EN/JA: AI 스튜디오 4종 UI 잔존 한글 0자 · 배지 ‘On-device preview’ / ‘端末内プレビュー’ · 콘솔/페이지 에러 0

스크린샷: lumi_v23_ai_upscale.png · lumi_v23_ai_eraser.png · lumi_v23_ai_stillcut.png
"""
import sys, os, re, json, time, threading, http.server, socketserver, functools, urllib.request, tempfile
from playwright.sync_api import sync_playwright

ARG = sys.argv[1] if len(sys.argv) > 1 else 'local'
SHOTDIR = sys.argv[2] if len(sys.argv) > 2 else '/workspace/downloads'
os.makedirs(SHOTDIR, exist_ok=True)

try:
    import numpy as np
    from PIL import Image, ImageDraw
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

# ── 결정적(고정 장면) 가짜 카메라 스트림 + getImageData/putImageData 스파이 카운터 (v22 회귀 검증용) ──
FAKE_INIT_SCRIPT = r"""
(() => {
  window.__gm = [];
  window.__gid = 0; window.__pid = 0; window.__spy = true;
  (() => {
    const og = CanvasRenderingContext2D.prototype.getImageData;
    const op = CanvasRenderingContext2D.prototype.putImageData;
    CanvasRenderingContext2D.prototype.getImageData = function(...a){ if (window.__spy) window.__gid++; return og.apply(this, a); };
    CanvasRenderingContext2D.prototype.putImageData = function(...a){ if (window.__spy) window.__pid++; return op.apply(this, a); };
  })();
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1440;
  const x = c.getContext('2d');
  x.fillStyle = '#e6e1d5'; x.fillRect(0, 0, 1080, 1440);
  const cols = ['#e23b3b', '#f2a52a', '#e8e04a', '#3fb24b', '#2fa8c9', '#3a59d1', '#8b45c9', '#e062a8'];
  cols.forEach((cc, i) => { x.fillStyle = cc; x.fillRect(60 + i * 122, 12, 100, 36); });
  x.fillStyle = '#808080'; x.fillRect(60, 60, 440, 420);
  x.fillStyle = '#e0b090'; x.fillRect(580, 60, 440, 420);
  x.fillStyle = '#111';
  for (let i = 0; i < 30; i++) x.fillRect(90 + i * 30, 570, 3, 300);
  x.strokeStyle = '#101010'; x.lineWidth = 3;
  for (let r = 30; r <= 150; r += 24) { x.beginPath(); x.arc(300, 1190, r, 0, Math.PI * 2); x.stroke(); }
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

ST_JS = """() => window.__RETROON__ && window.__RETROON__.state ? window.__RETROON__.state() : null"""
AI_JS = """() => window.__RETROON__ && window.__RETROON__.ai ? window.__RETROON__.ai() : null"""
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
  const roots = [document.getElementById('aiBackdrop'), document.getElementById('aiDetailBackdrop'), document.getElementById('aiList')].filter(Boolean);
  roots.forEach(r => walk(r));
  const attrs = [];
  ['#aiBackdrop', '#aiDetailBackdrop'].forEach(sel => {
    const root = document.querySelector(sel);
    if (!root) return;
    root.querySelectorAll('*').forEach(el => {
      ['aria-label', 'title', 'placeholder', 'alt'].forEach(a => { const v = el.getAttribute(a); if (v) attrs.push(v); });
    });
  });
  return { text: out.join('\\n'), attrs: attrs.join('\\n') };
}"""

# 캔버스 통계: 해시 · 평균 RGB · 채도 · 영역 통계
CANVAS_STATS_JS = """(a) => {
  const sel = a && a.sel, fracBox = a && a.box;
  const c = document.querySelector(sel);
  if (!c || !c.width) return null;
  const w = c.width, h = c.height;
  const t = document.createElement('canvas'); t.width = 128; t.height = Math.max(1, Math.round(128 * h / w));
  const x = t.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(c, 0, 0, t.width, t.height);
  const d = x.getImageData(0, 0, t.width, t.height).data;
  let hash = 2166136261 >>> 0, s = [0, 0, 0], sat = 0, lum = 0;
  for (let i = 0; i < d.length; i += 4) {
    hash ^= d[i]; hash = Math.imul(hash, 16777619) >>> 0;
    hash ^= d[i + 1]; hash = Math.imul(hash, 16777619) >>> 0;
    hash ^= d[i + 2]; hash = Math.imul(hash, 16777619) >>> 0;
    s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2];
    sat += Math.abs(d[i] - d[i + 1]) + Math.abs(d[i + 1] - d[i + 2]);
    lum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  }
  const n = d.length / 4;
  let box = null;
  if (fracBox) {
    const [fx0, fy0, fx1, fy1] = fracBox;
    const x0 = Math.round(fx0 * w), y0 = Math.round(fy0 * h), x1 = Math.round(fx1 * w), y1 = Math.round(fy1 * h);
    const bx = c.getContext('2d').getImageData(x0, y0, x1 - x0, y1 - y0).data;
    let bs = 0, bl = 0, bs2 = 0, bn = 0;
    for (let i = 0; i < bx.length; i += 4) { const L = 0.299 * bx[i] + 0.587 * bx[i + 1] + 0.114 * bx[i + 2]; bl += L; bs2 += L * L; bs += bx[i] + bx[i + 1] + bx[i + 2]; bn++; }
    const blm = bl / bn;
    box = { lum: +blm.toFixed(2), std: +Math.sqrt(Math.max(0, bs2 / bn - blm * blm)).toFixed(2), mean: +(bs / bn / 3).toFixed(1), n: bn };
  }
  return { w, h, hash: hash >>> 0, mean: s.map(v => +(v / n).toFixed(1)), sat: +(sat / n).toFixed(2), lum: +(lum / n).toFixed(1), box };
}"""

# 업스케일 정량: 결과(aiAfterCanvas) vs 플레인 2× 업스케일(aiBeforeCanvas를 고품질 2배로만 확대) — 같은 박스에서 샤프니스·평면 노이즈 비교
UPSCALE_METRICS_JS = r"""(box) => {
  const before = document.getElementById('aiBeforeCanvas');
  const after = document.getElementById('aiAfterCanvas');
  const bw = before.width, bh = before.height;
  const dw = after.width, dh = after.height;
  const ref = document.createElement('canvas'); ref.width = dw; ref.height = dh;
  const rx = ref.getContext('2d', { willReadFrequently: true });
  rx.imageSmoothingEnabled = true; rx.imageSmoothingQuality = 'high';
  rx.drawImage(before, 0, 0, bw, bh, 0, 0, dw, dh);
  const rd = rx.getImageData(0, 0, dw, dh).data;
  const ax = after.getContext('2d', { willReadFrequently: true });
  const ad = ax.getImageData(0, 0, dw, dh).data;
  const sx = dw / 1080, sy = dh / 1440;
  const lumOf = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  const grad = (d, x0, y0, x1, y1) => {
    /* 엣지 에너지(제곱 기울기) — 계단형 경계에서도 샤프닝(전이 폭 축소)을 정직하게 측정 */
    let s = 0, n = 0;
    for (let y = y0 + 1; y < y1 - 1; y++) for (let x = x0 + 1; x < x1 - 1; x++) {
      const i = (y * dw + x) * 4;
      const L = lumOf(d, i);
      const dx = lumOf(d, i + 4) - L, dy = lumOf(d, i + dw * 4) - L;
      s += dx * dx + dy * dy;
      n++;
    }
    return +(s / n).toFixed(2);
  };
  const flatStd = (d, x0, y0, x1, y1) => {
    let s = 0, s2 = 0, n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const L = lumOf(d, (y * dw + x) * 4); s += L; s2 += L * L; n++;
    }
    const m = s / n; return +Math.sqrt(Math.max(0, s2 / n - m * m)).toFixed(3);
  };
  const e = [Math.round(130 * sx), Math.round(90 * sy), Math.round(560 * sx), Math.round(340 * sy)];
  const f = [Math.round(130 * sx), Math.round(430 * sy), Math.round(450 * sx), Math.round(630 * sy)];
  const sharpRef = grad(rd, e[0], e[1], e[2], e[3]);
  const sharpAfter = grad(ad, e[0], e[1], e[2], e[3]);
  const stdRef = flatStd(rd, f[0], f[1], f[2], f[3]);
  const stdAfter = flatStd(ad, f[0], f[1], f[2], f[3]);
  let diff = 0, dn = 0;
  for (let i = 0; i < ad.length; i += 16 * 4) { diff += Math.abs(ad[i] - rd[i]) + Math.abs(ad[i + 1] - rd[i + 1]) + Math.abs(ad[i + 2] - rd[i + 2]); dn++; }
  return { refW: ref.width, refH: ref.height, dw, dh, sharpRef, sharpAfter, sharpGain: +(sharpAfter / sharpRef).toFixed(3),
    stdRef, stdAfter, stdRatio: +(stdAfter / stdRef).toFixed(3), meanDiff: +(diff / dn / 3).toFixed(2) };
}"""

# 지우개 정량: 물체 영역 평균색 vs 주변 배경 평균색의 색차
ERASE_METRICS_JS = r"""(sel) => {
  const c = document.querySelector(sel);
  const x = c.getContext('2d', { willReadFrequently: true });
  const w = c.width, h = c.height;
  const sx = w / 1080, sy = h / 1440;
  const mean = (x0, y0, x1, y1) => {
    const d = x.getImageData(Math.round(x0 * sx), Math.round(y0 * sy), Math.round((x1 - x0) * sx), Math.round((y1 - y0) * sy)).data;
    let s = [0, 0, 0], n = 0;
    for (let i = 0; i < d.length; i += 4) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; }
    return s.map(v => +(v / n).toFixed(1));
  };
  const obj = mean(480, 930, 600, 1030);           // 물체 중심(노란 링 포함 영역 · 중심 540,980 · r95)
  const bg1 = mean(350, 930, 430, 1030);           // 왼쪽 배경
  const bg2 = mean(650, 930, 730, 1030);           // 오른쪽 배경
  const bg = [0, 1, 2].map(i => +((bg1[i] + bg2[i]) / 2).toFixed(1));
  const dist = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
  return { obj, bg, dist: +dist(obj, bg).toFixed(1), redness: +(obj[0] - obj[1]).toFixed(1), bgRedness: +(bg[0] - bg[1]).toFixed(1) };
}"""

# 리라이팅 정량: 좌상단·우하단 박스 평균 휘도
RELIGHT_METRICS_JS = r"""(sel) => {
  const c = document.querySelector(sel);
  const x = c.getContext('2d', { willReadFrequently: true });
  const w = c.width, h = c.height; const sx = w / 1080, sy = h / 1440;
  const lum = (x0, y0, x1, y1) => {
    const d = x.getImageData(Math.round(x0 * sx), Math.round(y0 * sy), Math.round((x1 - x0) * sx), Math.round((y1 - y0) * sy)).data;
    let s = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { s += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; n++; }
    return +(s / n).toFixed(1);
  };
  return { tl: lum(60, 60, 420, 420), br: lum(660, 900, 1020, 1200), center: lum(380, 620, 700, 940) };
}"""

# 스틸컷 특징: 흑백 채도 · 레터박스 상단 바 밝기 · 잡지 마스트헤드 밝은 픽셀 비율 · 심도(중앙 vs 주변부 샤프니스)
STILL_FEATURES_JS = r"""(sel) => {
  const c = document.querySelector(sel);
  const x = c.getContext('2d', { willReadFrequently: true });
  const w = c.width, h = c.height; const sx = w / 1080, sy = h / 1440;
  const region = (x0, y0, x1, y1) => x.getImageData(Math.round(x0 * sx), Math.round(y0 * sy), Math.round((x1 - x0) * sx), Math.round((y1 - y0) * sy)).data;
  const satOf = (d) => { let s = 0, n = 0; for (let i = 0; i < d.length; i += 4) { s += Math.abs(d[i] - d[i + 1]) + Math.abs(d[i + 1] - d[i + 2]); n++; } return +(s / n).toFixed(2); };
  const lumOf = (d) => { let s = 0, n = 0; for (let i = 0; i < d.length; i += 4) { s += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; n++; } return +(s / n).toFixed(1); };
  const brightPct = (d, th) => { let k = 0, n = 0; for (let i = 0; i < d.length; i += 4) { const L = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; if (L > th) k++; n++; } return +(k / n * 100).toFixed(2); };
  const grad = (x0, y0, x1, y1) => {
    const d = region(x0, y0, x1, y1);
    const rw = Math.round((x1 - x0) * sx), rh = Math.round((y1 - y0) * sy);
    let s = 0, n = 0;
    for (let yy = 1; yy < rh - 1; yy++) for (let xx = 1; xx < rw - 1; xx++) {
      const i = (yy * rw + xx) * 4;
      const L = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const R = 0.299 * d[i + 4] + 0.587 * d[i + 5] + 0.114 * d[i + 6];
      const D = 0.299 * d[i + rw * 4] + 0.587 * d[i + rw * 4 + 1] + 0.114 * d[i + rw * 4 + 2];
      s += Math.abs(R - L) + Math.abs(D - L); n++;
    }
    return +(s / n).toFixed(2);
  };
  return {
    w, h,
    satCenter: satOf(region(300, 480, 780, 960)),
    topBarLum: lumOf(region(40, 10, 1040, 55)),
    topQuarterLum: lumOf(region(40, 10, 1040, 300)),
    midBandLum: lumOf(region(100, 560, 980, 880)),
    mastheadBrightPct: brightPct(region(250, 150, 830, 360), 225),
    centerSharp: grad(440, 705, 640, 835),
    cornerSharp: grad(880, 1260, 1040, 1380)
  };
}"""

# AI 작업 화면 기하·오버플로
AI_GEOM_JS = """() => {
  const r = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1), r: +b.right.toFixed(1), b: +b.bottom.toFixed(1) }; };
  const d = document.getElementById('aiDetail');
  return { detail: r('#aiDetail'), stage: r('#aiStage'), stageW: document.getElementById('aiStage').style.width, stageH: document.getElementById('aiStage').style.height,
    iw: innerWidth, ih: innerHeight, docSW: document.documentElement.scrollWidth, docSH: document.documentElement.scrollHeight,
    detailSW: d ? d.scrollWidth : 0, detailCW: d ? d.clientWidth : 0,
    badgeText: document.getElementById('aiOnDevBadge') ? document.getElementById('aiOnDevBadge').textContent.trim() : '',
    metaText: document.getElementById('aiResultMeta') ? document.getElementById('aiResultMeta').textContent.trim() : '',
    clip: document.getElementById('aiAfterCanvas').style.clipPath,
    lineLeft: document.getElementById('aiCmpLine').style.left,
    lineHidden: document.getElementById('aiCmpLine').hidden,
    handleLeft: document.getElementById('aiLightHandle').style.left,
    handleTop: document.getElementById('aiLightHandle').style.top,
    overlay: (() => { const c = document.querySelector('#aiCmpWrap'); const b = c.getBoundingClientRect(); return { w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; })() };
}"""


def make_test_chart(path):
    """1080×1440 합성 테스트 차트 — 고주파 엣지 타깃 · 평면 노이즈 패치 · 지우개용 빨간 물체."""
    W, H = 1080, 1440
    rng = np.random.default_rng(20261224)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    t = yy / H
    r = 110 + 75 * t + 20 * np.sin(xx / W * 3.1)
    g = 150 + 25 * t + 12 * np.cos(yy / H * 2.2)
    b = 185 - 55 * t + 18 * np.sin((xx + yy) / 900.0)
    arr = np.stack([r, g, b], -1)
    arr = np.clip(arr + rng.normal(0, 4.0, (H, W, 1)), 0, 255).astype(np.uint8)
    im = Image.fromarray(arr, 'RGB')
    d = ImageDraw.Draw(im)
    # 1) 고주파 엣지 타깃 (상단) — 가는 막대 · 동심원 · 굵은 글자 획
    for i in range(40):
        x0 = 70 + i * 12
        d.rectangle([x0, 70, x0 + 6, 240], fill=(18, 18, 20) if i % 2 == 0 else (244, 240, 230))
    for i in range(9):
        y0 = 262 + i * 10
        d.rectangle([70, y0, 550, y0 + 5], fill=(20, 20, 22) if i % 2 == 0 else (240, 236, 228))
    for rr in range(24, 112, 20):
        d.ellipse([600 - rr, 180 - rr, 600 + rr, 180 + rr], outline=(15, 15, 18), width=5)
    d.ellipse([562, 142, 638, 218], fill=(30, 30, 36))
    for k in range(6):
        x0 = 740 + k * 46
        d.rectangle([x0, 90, x0 + 10, 210], fill=(16, 16, 18))
        d.rectangle([x0, 90, x0 + 30, 100], fill=(16, 16, 18))
        d.rectangle([x0, 145, x0 + 26, 155], fill=(16, 16, 18))
        d.rectangle([x0, 200, x0 + 30, 210], fill=(16, 16, 18))
    # 2) 평면 노이즈 패치 (노이즈 감쇠 측정용)
    for (x0, y0, x1, y1, col, sig) in [(90, 400, 480, 660, (150, 150, 150), 8.0), (600, 400, 990, 660, (206, 178, 148), 6.5)]:
        patch = np.clip(np.array(col, np.float32) + rng.normal(0, sig, (y1 - y0, x1 - x0, 1)), 0, 255).astype(np.uint8)
        im.paste(Image.fromarray(patch, 'RGB'), (x0, y0))
    # 3) 하단 — 부드러운 색면 (지우개 물체 주변은 순수 그라데이션만 남기도록 좌우로 분리)
    d.rectangle([90, 1080, 360, 1330], fill=(86, 120, 110))
    d.ellipse([120, 1120, 340, 1300], fill=(210, 196, 170))
    d.rectangle([780, 1080, 990, 1330], fill=(86, 120, 110))
    d.ellipse([800, 1120, 960, 1320], fill=(64, 84, 120))
    # 4) 지우개용 물체 — 빨간 원 + 노란 링 (중심 540, 980 · 반지름 95 — 하단 색면과 겹치지 않게)
    d.ellipse([540 - 95, 980 - 95, 540 + 95, 980 + 95], fill=(236, 28, 70))
    d.ellipse([540 - 54, 980 - 54, 540 + 54, 980 + 54], fill=(250, 214, 60))
    d.ellipse([540 - 24, 980 - 24, 540 + 24, 980 + 24], fill=(236, 28, 70))
    # 5) 4px 체커 패치 — 중앙(선명해야) vs 우하단 모서리(보케) : 3D 피규어 심도 측정
    def checker(x0, y0, x1, y1, cell=4, c1=(22, 22, 26), c2=(240, 236, 228)):
        for yy0 in range(y0, y1, cell):
            for xx0 in range(x0, x1, cell):
                col = c1 if ((xx0 - x0) // cell + (yy0 - y0) // cell) % 2 == 0 else c2
                d.rectangle([xx0, yy0, min(xx0 + cell - 1, x1 - 1), min(yy0 + cell - 1, y1 - 1)], fill=col)
    checker(420, 690, 660, 850)
    checker(860, 1240, 1060, 1400)
    im.save(path, 'PNG')
    return path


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
    page.wait_for_timeout(450)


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


def overflow_ok(page):
    o = page.evaluate("""() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth,
        wide: Array.from(document.querySelectorAll('body *')).filter(e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && (r.right > innerWidth + 1.5 || r.left < -1.5) && !e.closest('.art-strip, .film-strip, .sheet-backdrop, .modal-backdrop, .splash, .splash-photo, .sheet, .toast, .lfs-chips'); }).slice(0, 5).map(e => (e.id || e.className || e.tagName).toString().slice(0, 40)) })""")
    return (o['sw'] <= o['iw'] + 1 and len(o['wide']) == 0), o


def press_pin(page, digits, settle=True):
    for d in digits:
        page.click(f'#pinPad button[data-pin="{d}"]')
        page.wait_for_timeout(60)
    if settle:
        page.wait_for_timeout(800)


def ai_open_tool(page, tool):
    page.wait_for_function("() => { const b = document.getElementById('aiBackdrop'); return b && !b.hidden; }", timeout=6000)
    page.locator(f'#aiList .ai-card[data-ai="{tool}"]').tap()
    page.wait_for_function("(t) => { const a = window.__RETROON__.ai(); return a.open && a.tool === t && a.baseDims && !a.busy; }", arg=tool, timeout=15000)
    page.wait_for_timeout(250)


def ai_close_all(page):
    if page.evaluate("() => !document.getElementById('aiDetailBackdrop').hidden"):
        tap(page, '#aiDetailClose')
        page.wait_for_timeout(200)
    if page.evaluate("() => !document.getElementById('aiBackdrop').hidden"):
        tap(page, '#aiClose')
        page.wait_for_timeout(200)


def load_chart(page, chart_path):
    page.set_input_files('#fileInput', chart_path)
    page.wait_for_function("() => window.__RETROON__.state().source === 'album'", timeout=12000)
    page.wait_for_timeout(700)


def drag_stage(page, p0, p1, steps=10, hold=12):
    box = page.locator('#aiStage').bounding_box()
    x0 = box['x'] + box['width'] * p0[0]
    y0 = box['y'] + box['height'] * p0[1]
    x1 = box['x'] + box['width'] * p1[0]
    y1 = box['y'] + box['height'] * p1[1]
    page.mouse.move(x0, y0)
    page.mouse.down()
    for i in range(1, steps + 1):
        page.mouse.move(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps)
        page.wait_for_timeout(hold)
    page.mouse.up()


def main():
    IS_LIVE = ARG != 'local'
    SUF = '' if IS_LIVE else '_local'
    SHOT_UP = os.path.join(SHOTDIR, f'lumi_v23_check_upscale{SUF}.png')
    SHOT_ER = os.path.join(SHOTDIR, f'lumi_v23_check_eraser{SUF}.png')
    SHOT_SC = os.path.join(SHOTDIR, f'lumi_v23_check_stillcut{SUF}.png')
    SHOT_REAL_UP = os.path.join(SHOTDIR, f'lumi_v23_ai_upscale{SUF}.png')
    SHOT_REAL_ER = os.path.join(SHOTDIR, f'lumi_v23_ai_eraser{SUF}.png')
    SHOT_REAL_SC = os.path.join(SHOTDIR, f'lumi_v23_ai_stillcut{SUF}.png')
    chart_path = os.path.join(tempfile.gettempdir(), 'lumi_v23_test_chart.png')
    if HAVE_PIL:
        make_test_chart(chart_path)

    # ───────── A) 정적 검사 ─────────
    try:
        code_idx, idx = http_get('index.html')
        code_sw, sw = http_get('sw.js')
        code_app, app = http_get('js/app.js')
        code_css, css = http_get('css/app.css')
        code_ai, ai_js = http_get('js/ai-studio.js')
        code_pg, pg_js = http_get('js/pro-gate.js')
        check('A. index·sw·app.js·app.css·ai-studio.js·pro-gate.js HTTP 200',
              all(c == 200 for c in [code_idx, code_sw, code_app, code_css, code_ai, code_pg]),
              f'{code_idx}/{code_sw}/{code_app}/{code_css}/{code_ai}/{code_pg}')
        check('A. v23 자산 쿼리 — css·app.js·pro-gate·ai-studio·vendor·splash ?v=23 · ?v=22 잔존 0',
              all(f'{p}?v=23' in idx for p in ['css/app.css', 'js/app.js', 'js/pro-gate.js', 'js/ai-studio.js', 'vendor/qrcode.js', 'assets/splash_cover.jpg'])
              and '?v=22' not in idx, '')
        check('A. v23 서비스워커 — retroon-shell-v23 · 프리캐시 ?v=23 · v22 잔존 0',
              'retroon-shell-v23' in sw and 'retroon-shell-v22' not in sw and '?v=22' not in sw
              and './js/app.js?v=23' in sw and './js/ai-studio.js?v=23' in sw and './css/app.css?v=23' in sw, '')
        check('A. index.html — v23 AI 스튜디오 작업 화면 DOM (스테이지·전후 캔버스·마스크·비교선·광원 핸들·4종 컨트롤·적용/다시선택/저장·온디바이스 배지)',
              all(x in idx for x in ['id="aiStage"', 'id="aiBeforeCanvas"', 'id="aiAfterCanvas"', 'id="aiMaskCanvas"', 'id="aiCmpWrap"', 'id="aiCmpLine"',
                                     'id="aiCmpKnob"', 'id="aiLightHandle"', 'id="aiOnDevBadge"', 'class="ondev-badge"',
                                     'id="aiCtlUpscale"', 'id="aiUpscaleRun"', 'id="aiCtlEraser"', 'id="aiBrushRange"', 'id="aiEraserUndo"', 'id="aiEraserClear"', 'id="aiEraserRun"',
                                     'id="aiCtlRelight"', 'id="aiRelightPresets"', 'id="aiIntensityRange"', 'id="aiRelightRun"',
                                     'id="aiCtlStillcut"', 'id="aiStillcutChips"', 'id="aiApplyBtn"', 'id="aiReselectBtn"', 'id="aiSaveBtn"',
                                     'id="aiResultMeta"', 'data-i18n="ai.onDevice"']), '')
        check('A. AI 탭 배지 — PRO(준비 중) → 무료 체험 표기(data-i18n="ai.tabBadge") · AI 패널에 온디바이스 배지',
              'data-i18n="ai.tabBadge"' in idx and 'mtab-free' in idx and 'data-i18n="ai.sub"' in idx and 'aiProBtn' not in idx, '')
        check('A. ★ js/ai-studio.js — 단일 어댑터: mode on-device-preview · ready:true · apiConnected:false(정직 표시) · 서버 요청 0 (fetch/XHR 없음)',
              "var MODE = 'on-device-preview'" in ai_js and 'ready: true' in ai_js and 'apiConnected: false' in ai_js
              and 'window.RetroAIStudio = API' in ai_js and 'fetch(' not in ai_js and 'XMLHttpRequest' not in ai_js and 'sendBeacon' not in ai_js, '')
        check('A. ★ 업스케일 엔진 마커 — MAX 2160×2880 · 2배 상한 · 코어링 언샤프(0.75 / 0.36 / 12 / 24 · 2패스 박스 디테일) · 미세 대비 1.045 · 채도 1.05',
              all(k in ai_js for k in ['MAX_UP_W = 2160', 'MAX_UP_H = 2880', 'Math.min(2, MAX_UP_W / sw, MAX_UP_H / sh)', 'ks = 0.75 * tt', '-0.36', 'ad <= 12', 'ad >= 24', 'bl2.set(bl)', '1.045', '1.05']), '')
        check('A. ★ 지우개 엔진 마커 — 마스크 alpha≥24 · BFS 다중 패스 경계 확산(레이어) · 28회 가우스-자이델 평활 · 페더 블렌딩',
              all(k in ai_js for k in ['function inpaint(input)', '>= 24', 'while (cur.length && passes < 4000)', 'passes++', 'it < 28', 'orig[oo] * (1 - a)']), '')
        check('A. ★ 리라이팅 엔진 마커 — 거리 감쇠(Math.sqrt) · 프리셋 3종(golden·moonlight·spotlight) · 세기 0~100 · 하이라이트 · 그림자 색',
              all(k in ai_js for k in ['function relight(input)', 'golden:', 'moonlight:', 'spotlight:', 'Math.sqrt(dx2[x] + dy2)', 'lit * lit * lit * hl', 'shadow']), '')
        check('A. ★ 스틸컷 5종 고유 변환 마커 — hknoir(청록 섀도우·레터박스) · anime(Sobel·소프트 포스터라이즈) · magazine(LUMI·ISSUE 01·프레임·바코드) · figure3d(글로스·보케 DOF) · noirbw(2.39:1 레터박스·S커브)',
              all(k in ai_js for k in ['function stillHkNoir', 'function stillAnime', 'function stillMagazine', 'function stillFigure3d', 'function stillNoirBw',
                                       'softPoster', 'Math.sqrt(gx * gx + gy * gy)', 'trackedText(x2, \'LUMI\'', 'ISSUE 01 — VINTAGE EDITION', 'drawBarcode', 'smoothstep(0.62, 1.06, rn)',
                                       'w / 2.39', 'x0 * x0 * (3 - 2 * x0) * 0.55']), '')
        check('A. 4종 실행 어댑터 run() — upscale·eraser·relight·stillcut 분기 · relightQuick(실시간 미리보기) · MAX_UPSCALE 노출',
              all(k in ai_js for k in ["itemId === 'upscale'", "itemId === 'eraser'", "itemId === 'relight'", "itemId === 'stillcut'", 'relightQuick:', 'reason:', 'mode: MODE']), '')
        check('A. app.js v23 — 온디바이스 배지 · 4종 실행/적용/저장 · 비밀저장소 연동(secretSavePhoto) · 소스 kind ai · ai() 상태 공개',
              all(k in app for k in ['ondev-badge', "t('ai.onDevice')", 'async function aiRunUpscale', 'async function aiRunEraser', 'function aiRelightLive',
                                     'async function aiRunStillcut', 'function aiApplyToEditor', 'async function aiSaveResult', 'secretSavePhoto(enc, aiWorkFilter(), result, now)',
                                     "state.source = { kind: 'ai', canvas: result", "if (s.kind === 'ai' && s.canvas)", "t('ai.appliedSource')", 'const aiW = {', 'stillcutPresets: window.RetroAIStudio.stillcutPresets']), '')
        check('A. i18n 3개국어 — 온디바이스 체험 / On-device preview / 端末内プレビュー · 적용/다시선택/저장 · 4종 라벨',
              all(k in app for k in ["'ai.onDevice': '온디바이스 체험'", "'ai.onDevice': 'On-device preview'", "'ai.onDevice': '端末内プレビュー'",
                                     "'ai.apply': '사진에 적용'", "'ai.apply': 'Apply to photo'", "'ai.apply': '写真に適用'",
                                     "'ai.reselect': '다시 선택'", "'ai.reselect': 'Choose again'", "'ai.reselect': '選び直す'",
                                     "'ai.save': '저장'", "'ai.save': 'Save'", "'ai.save': '保存'",
                                     "'ai.eraser.run': '지우기 실행'", "'ai.eraser.run': '消去を実行'", "'ai.relight.golden': '따뜻한 골든아워'", "'ai.relight.golden': '暖かなゴールデンアワー'"]), '')
        check('A. app.css v23 — 온디바이스 배지 · AI 스테이지/레이어/마스크/비교선/광원 핸들/칩/실행 버튼',
              all(k in css for k in ['.ondev-badge{', '.ai-stage{', '.ai-layer{', '.ai-mask{', '.ai-cmp-wrap{', '.ai-cmp-line{', '.ai-light-handle{', '.ai-work-actions{', '.ai-run-btn{', '.ai-chip{', '.ai-work.is-busy']), '')
        check('A. v22 핵심 파이프라인 100% 보존 — LIVE_GPU_TUNE v22 · liveCssFilter · drawLiveOverlay · updateLiveLook · CRISP_DETAIL 0.18 · GRAIN_CLEAN 0.18 · 아트 10종 grain 0',
              all(k in app for k in ["const LIVE_GPU_TUNE = 'v22'", 'const LIVE_FILTER_CSS = {', 'function liveCssFilter()', 'function drawLiveOverlay()', 'function updateLiveLook(force)',
                                     'const CRISP_DETAIL = 0.18', 'const CRISP_CORE_LO = 10', 'const CRISP_CORE_HI = 22', 'const GRAIN_CLEAN = 0.18', 'applyGradeDetail']), '')
        am_blk = app[app.index('const ART_MODES = ['):app.index('];', app.index('const ART_MODES = ['))]
        check('A. 아트 모드 10종 그레인 0 유지(v21) · 필름 10종 LIVE_FILTER_CSS 11종 유지',
              am_blk.count('grain: 0') == 10 and all(f'{k}:' in app[app.index('const LIVE_FILTER_CSS = {'):app.index('};', app.index('const LIVE_FILTER_CSS = {'))] for k in ['none', 'd98', 'seoul', 'dispo800', 'cafe400', 'bw400', 'cream', 'hongdae', 'summer', 'europe', 'sunset160']), '')
        lt_blk = app[app.index('function liveTick(t) {'):app.index('function captureFrame() {')]
        check('A. liveTick 안에 CPU 렌더 0 — renderScene·getImageData·putImageData 없음 (v22 회귀 0)',
              all(x not in lt_blk for x in ['renderScene', 'getImageData', 'putImageData', 'applyGradeDetail', 'applyYouth']) and 'requestAnimationFrame(liveTick)' in lt_blk, '')
    except Exception as e:
        check('A. 정적 검사 예외', False, repr(e))

    p = sync_playwright().start()
    browser = p.chromium.launch(args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])

    # ══════════ B) 메인 컨텍스트 — v22 핵심 회귀 (첫 화면 · GPU 라이브 · GPS) ══════════
    logs = {}
    ctx, page = new_page(browser, geo={'latitude': 37.5665, 'longitude': 126.9780}, logs=logs, fake='static')
    try:
        page.goto(URL, wait_until='networkidle')
        wait_ready(page)
        s0 = page.evaluate(ST_JS)
        check('B. 첫 화면 v18 회귀 — 원본·내추럴(filter=none · art=\'\' · raw=true · fx/grade 0 · stamp off · logo off) · 전체화면 아님',
              s0['filter'] == 'none' and s0['art'] == '' and s0['raw'] is True and s0['live'] is False and s0['fullscreen'] is False
              and s0['stamp'] == 'off' and s0['logo'] is False and all(abs(v) < 1e-9 for v in s0['grade'].values())
              and page.evaluate("() => document.getElementById('liveUI').hidden === true"), f"filter={s0['filter']} art={s0['art']} raw={s0['raw']}")
        ok_ov, ov = overflow_ok(page)
        check('B. 첫 화면 가로 넘침 0', ok_ov, ov)
        # GPS
        page.wait_for_function("() => window.__RETROON__.geo().region === 'ko' && window.__RETROON__.geo().src === 'gps'", timeout=8000)
        geo = page.evaluate("() => window.__RETROON__.geo()")
        geo_txt = page.inner_text('#geoBtn')
        check('B. GPS 현위치 — 서울 좌표 → geo region ko · src gps · 배지 "📍 현위치 한국"',
              geo['region'] == 'ko' and geo['src'] == 'gps' and '한국' in geo_txt, f"{geo_txt} / {geo}")
        # GPU 라이브
        tap(page, '#cameraBtn')
        wait_live(page)
        page.wait_for_timeout(500)
        page.evaluate("() => { window.__gid = 0; window.__pid = 0; }")
        page.wait_for_timeout(1500)
        sp1 = page.evaluate("() => ({ gid: window.__gid, pid: window.__pid })")
        st1 = page.evaluate(ST_JS)
        check('B. ★ GPU 라이브 — 1.5초 대기 중 getImageData/putImageData 0회/0회 · fps≥45 · rAF 비용 <2ms · 전체화면',
              sp1['gid'] == 0 and sp1['pid'] == 0 and st1['liveFps'] >= 45 and st1['liveMs'] < 2 and st1['fullscreen'] is True,
              f"spy={sp1} fps={st1['liveFps']} ms={st1['liveMs']} fullscreen={st1['fullscreen']}")
        # 아트/필름 전환 중에도 0회
        page.evaluate("""() => { const b = document.querySelector('#liveChipRow .lfs-chip[data-live-art="snow"]'); if (b) b.click(); }""")
        page.wait_for_timeout(600)
        st_art = page.evaluate(ST_JS)
        page.evaluate("""() => { const b = document.querySelector('#liveChipRow .lfs-chip[data-live-film="bw400"]'); if (b) b.click(); }""")
        page.wait_for_timeout(700)
        st_film = page.evaluate(ST_JS)
        sp2 = page.evaluate("() => ({ gid: window.__gid, pid: window.__pid })")
        check('B. 라이브 아트(눈)·필름(흑백 400) 전환 — CSS filter 즉시 반영(non-none · 서로 다름) · getImageData 여전히 0회',
              sp2['gid'] == 0 and sp2['pid'] == 0 and st_art['liveFilterCss'] != 'none' and st_film['liveFilterCss'] != st_art['liveFilterCss']
              and 'grayscale(1)' in st_film['liveFilterCss'] or (st_film['liveFilterCss'] != 'none'),
              f"art={st_art['liveFilterCss'][:44]} film={st_film['liveFilterCss'][:44]} spy={sp2}")
        # 닫기
        tap(page, '#liveFsClose')
        page.wait_for_function("() => window.__RETROON__.state().live === false && window.__RETROON__.state().fullscreen === false", timeout=8000)
        page.wait_for_timeout(300)
        check('B. 라이브 닫기 → 편집 화면 복귀 · 콘솔/페이지 에러 0 · 4xx/5xx 0',
              not logs.get('console') and not logs.get('pageerror') and not logs.get('bad'),
              f"console={logs.get('console', [])[:2]} pageerror={logs.get('pageerror', [])[:2]} bad={logs.get('bad', [])[:2]}")
    except Exception as e:
        check('B. 회귀 검증 예외', False, repr(e))
    ctx.close()

    # ══════════ C1) 업스케일 ══════════
    try:
        logs1, dls1 = {}, []
        ctx1, p1 = new_page(browser, geo={'latitude': 35.1595, 'longitude': 126.8526}, logs=logs1, downloads=dls1)
        p1.goto(URL, wait_until='networkidle')
        wait_ready(p1)
        if HAVE_PIL:
            load_chart(p1, chart_path)
        st_before = p1.evaluate(ST_JS)
        base_stat = p1.evaluate("""() => { const h = window.__RETROON__.state(); return h; }""")
        tap(p1, '#aiToolBtn')
        p1.wait_for_timeout(350)
        cards = p1.evaluate("""() => Array.from(document.querySelectorAll('#aiList .ai-card')).map(c => ({ id: c.dataset.ai, title: c.querySelector('.ai-card-title').textContent.trim(), badge: c.querySelector('.ondev-badge').textContent.trim(), credits: c.querySelector('.ai-card-credits').textContent.trim(), more: c.querySelector('.ai-card-more').textContent.trim() }))""")
        check('C0. AI 스튜디오 목록 — 4종 카드 · 각 카드에 "온디바이스 체험" 배지 · 무료 체험(크레딧 0) · 체험하기 ›',
              len(cards) == 4 and [c['id'] for c in cards] == ['upscale', 'eraser', 'relight', 'stillcut']
              and all(c['badge'] == '온디바이스 체험' for c in cards) and all('무료' in c['credits'] and '크레딧 0' in c['credits'] for c in cards)
              and all(c['more'] == '체험하기 ›' for c in cards), json.dumps(cards, ensure_ascii=False)[:200])
        ok_ov2, ov2 = overflow_ok(p1)
        check('C0. AI 목록 모달 — 390px 화면 안 · 가로 넘침 0', ok_ov2 and p1.evaluate("() => document.getElementById('aiList').getBoundingClientRect().width <= 390"), ov2)

        ai_open_tool(p1, 'upscale')
        g_open = p1.evaluate(AI_GEOM_JS)
        a_open = p1.evaluate(AI_JS)
        check('C1. 업스케일 화면 진입 — 현재 사진(1080×1440) 작업 캔버스 · 결과 상단 "온디바이스 체험" 배지 · BEFORE 태그 · 스테이지 390px 안',
              a_open['baseDims'] == [1080, 1440] and g_open['badgeText'] == '온디바이스 체험' and g_open['metaText'] == '1080×1440'
              and g_open['detail']['w'] <= 390 and g_open['detail']['r'] <= 390.5 and p1.evaluate("() => !document.getElementById('aiBeforeTag').hidden"),
              f"dims={a_open['baseDims']} badge={g_open['badgeText']} meta={g_open['metaText']} detail={g_open['detail']}")
        check('C1. 작업 화면 기하 — 스테이지가 모달 안에 비율 유지(3:4) · 가로 넘침 0 · 컨트롤 4종 중 업스케일만 표시',
              abs(g_open['stage']['w'] / g_open['stage']['h'] - 0.75) < 0.02 and g_open['docSW'] <= 391
              and p1.evaluate("() => !document.getElementById('aiCtlUpscale').hidden && document.getElementById('aiCtlEraser').hidden && document.getElementById('aiCtlRelight').hidden && document.getElementById('aiCtlStillcut').hidden"),
              f"stage={g_open['stage']}")

        t0 = time.time()
        tap(p1, '#aiUpscaleRun')
        p1.wait_for_function("() => { const a = window.__RETROON__.ai(); return a.hasResult && !a.busy; }", timeout=40000)
        up_sec = round(time.time() - t0, 2)
        a_up = p1.evaluate(AI_JS)
        g_up = p1.evaluate(AI_GEOM_JS)
        check('C1. ★ 2× 업스케일 실행 — 실제 해상도 1080×1440 → 2160×2880 (정확히 2배, 상한 2160×2880) · 해상도 수치 표시',
              a_up['resultDims'] == [2160, 2880] and g_up['metaText'] == '1080×1440 → 2160×2880' and a_up['resultMeta'] == '1080×1440 → 2160×2880',
              f"dims={a_up['resultDims']} meta={g_up['metaText']} {up_sec}s")
        if HAVE_PIL:
            um = p1.evaluate(UPSCALE_METRICS_JS, None)
            check('C1. ★ 픽셀 정량 — 플레인 2× 업스케일 대비 엣지 에너지(제곱 기울기) ↑(≥1.12×) · 평면 노이즈 ↓(≤0.95×) · 결과가 플레인과 실제로 다름(평균 차이 >1)',
                  um['sharpGain'] >= 1.12 and um['stdRatio'] <= 0.95 and um['meanDiff'] > 1.0 and um['dw'] == 2160 and um['dh'] == 2880,
                  f"edge energy {um['sharpRef']}→{um['sharpAfter']} (×{um['sharpGain']}) · flat std {um['stdRef']}→{um['stdAfter']} (×{um['stdRatio']}) · diff={um['meanDiff']}")
        # 전/후 비교 슬라이더
        g_cmp0 = p1.evaluate(AI_GEOM_JS)
        drag_stage(p1, (0.5, 0.5), (0.24, 0.5), steps=8)
        p1.wait_for_timeout(200)
        g_cmp1 = p1.evaluate(AI_GEOM_JS)
        a_cmp = p1.evaluate(AI_JS)
        check('C1. 전/후(Before/After) 드래그 비교 슬라이더 — 처음 50% · 드래그 후 24%로 이동 · clip-path·구분선 위치 동기화 · BEFORE/AFTER 태그 표시',
              abs(a_cmp['compare'] - 0.24) < 0.03 and 'inset(0' in g_cmp1['clip'] and g_cmp1['lineHidden'] is False
              and abs(float(g_cmp1['lineLeft'].replace('%', '')) - a_cmp['compare'] * 100) < 1.5 and g_cmp1['lineLeft'] != g_cmp0['lineLeft']
              and p1.evaluate("() => !document.getElementById('aiCmpWrap').hidden"),
              f"compare {g_cmp0['lineLeft']}→{g_cmp1['lineLeft']} clip={g_cmp1['clip']}")
        p1.screenshot(path=SHOT_UP)
        check('C1. 스크린샷 저장 — 2× 업스케일 전/후 비교 슬라이더', os.path.exists(SHOT_UP) and os.path.getsize(SHOT_UP) > 20000, SHOT_UP)
        check('C1. 업스케일 흐름 콘솔/페이지 에러 0 · 4xx/5xx 0', not logs1.get('console') and not logs1.get('pageerror') and not logs1.get('bad'),
              f"{logs1.get('console', [])[:2]} {logs1.get('pageerror', [])[:2]}")
        ctx1.close()
    except Exception as e:
        check('C1. 업스케일 검증 예외', False, repr(e))

    # ══════════ C2) 지우개 ══════════
    try:
        logs2, dls2 = {}, []
        ctx2, p2 = new_page(browser, geo={'latitude': 35.1595, 'longitude': 126.8526}, logs=logs2, downloads=dls2)
        p2.goto(URL, wait_until='networkidle')
        wait_ready(p2)
        if HAVE_PIL:
            load_chart(p2, chart_path)
        tap(p2, '#aiToolBtn')
        p2.wait_for_timeout(300)
        ai_open_tool(p2, 'eraser')
        check('C2. 지우개 화면 — 마스크 캔버스 표시 · is-erasing · 브러시 크기 슬라이더·실행 취소·전체 지우기·지우기 실행 버튼',
              p2.evaluate("() => !document.getElementById('aiMaskCanvas').hidden && document.getElementById('aiStage').classList.contains('is-erasing') && !document.getElementById('aiCtlEraser').hidden && document.getElementById('aiBrushVal').textContent.trim() === '7%' && !document.getElementById('aiEraserRun').disabled"), '')
        if HAVE_PIL:
            m_before = p2.evaluate(ERASE_METRICS_JS, '#aiBeforeCanvas')
            # 브러시 16% 로 키우고 물체(빨간 원) 위를 가로로 3줄 문지르기
            p2.evaluate("() => { const r = document.getElementById('aiBrushRange'); r.value = '12'; r.dispatchEvent(new Event('input', { bubbles: true })); }")
            p2.wait_for_timeout(120)
            for yy in (0.645, 0.680, 0.715):
                drag_stage(p2, (0.415, yy), (0.585, yy), steps=18, hold=10)
            p2.wait_for_timeout(200)
            a_paint = p2.evaluate(AI_JS)
            mask_stat = p2.evaluate("""() => { const c = document.getElementById('aiMaskCanvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] >= 24) k++; return { masked: k, w: c.width, h: c.height, red: (() => { const i = (980 * c.width + 540) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; })() }; }""")
            check('C2. ★ 터치/마우스로 마스크 칠하기 — 반투명 붉은 브러시 스트로크 3개 · 마스크 픽셀 ≥ 30,000 · 물체 중심이 마스크로 덮임(alpha≥24)',
                  a_paint['strokes'] == 3 and mask_stat['masked'] >= 30000 and mask_stat['red'][3] >= 24 and mask_stat['red'][0] > 200,
                  f"strokes={a_paint['strokes']} masked={mask_stat['masked']} center={mask_stat['red']} brush={a_paint['brush']}")
            p2.screenshot(path=SHOT_ER)
            check('C2. 스크린샷 저장 — 터치 마법 지우개 브러시/실행 화면', os.path.exists(SHOT_ER) and os.path.getsize(SHOT_ER) > 20000, SHOT_ER)
            t0 = time.time()
            tap(p2, '#aiEraserRun')
            p2.wait_for_function("() => { const a = window.__RETROON__.ai(); return a.hasResult && !a.busy; }", timeout=25000)
            er_sec = round(time.time() - t0, 2)
            a_er = p2.evaluate(AI_JS)
            m_after = p2.evaluate(ERASE_METRICS_JS, '#aiBeforeCanvas')   # 실행 후 작업 캔버스가 결과로 교체됨
            meta_er = p2.inner_text('#aiResultMeta')
            check('C2. ★ 지우기 실행 — 다중 패스 경계 확산 인페인팅으로 빨간 물체 제거: 물체 영역 색차(주변 배경 대비) 80% 이상 감소 · 붉은 기(r-g) 소멸',
                  m_before['dist'] > 80 and m_after['dist'] <= m_before['dist'] * 0.20 and m_after['redness'] <= m_before['redness'] * 0.30 and a_er['resultDims'] == [1080, 1440],
                  f"dist {m_before['dist']}→{m_after['dist']} redness {m_before['redness']}→{m_after['redness']} obj {m_before['obj']}→{m_after['obj']} bg={m_after['bg']} {er_sec}s")
            check('C2. 결과 메타 — 메운 픽셀 수 표시("1080×1440 · N px") · 힌트 "주변 색으로 메웠어요 · 더 칠하고 다시 실행할 수 있어요" · 마스크 초기화',
                  bool(re.search(r'1080×1440 · [\d,]+ px', meta_er)) and '주변 색으로 메웠어요' in p2.inner_text('#aiStageHint')
                  and p2.evaluate("() => { const c = document.getElementById('aiMaskCanvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return false; return true; }"),
                  mm_meta := meta_er)
            # 추가 지우기 반복 + 실행 취소 / 전체 지우기
            drag_stage(p2, (0.30, 0.80), (0.45, 0.80), steps=8)
            a_s1 = p2.evaluate(AI_JS)
            drag_stage(p2, (0.55, 0.80), (0.70, 0.80), steps=8)
            a_s2 = p2.evaluate(AI_JS)
            tap(p2, '#aiEraserUndo')
            p2.wait_for_timeout(150)
            a_s3 = p2.evaluate(AI_JS)
            tap(p2, '#aiEraserClear')
            p2.wait_for_timeout(150)
            a_s4 = p2.evaluate(AI_JS)
            mask_empty = p2.evaluate("() => { const c = document.getElementById('aiMaskCanvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return false; return true; }")
            check('C2. 추가 지우기 반복 가능 — 두 번째 스트로크 2개 → 실행 취소 시 1개로 복원 · 전체 지우기 → 스트로크 0·마스크 비움',
                  a_s1['strokes'] == 1 and a_s2['strokes'] == 2 and a_s3['strokes'] == 1 and a_s4['strokes'] == 0 and mask_empty,
                  f"strokes {a_s1['strokes']}→{a_s2['strokes']}→{a_s3['strokes']}→{a_s4['strokes']}")
        check('C2. 지우개 흐름 콘솔/페이지 에러 0 · 4xx/5xx 0', not logs2.get('console') and not logs2.get('pageerror') and not logs2.get('bad'),
              f"{logs2.get('console', [])[:2]} {logs2.get('pageerror', [])[:2]}")
        ctx2.close()
    except Exception as e:
        check('C2. 지우개 검증 예외', False, repr(e))

    # ══════════ C3) 리라이팅 ══════════
    try:
        logs3 = {}
        ctx3, p3 = new_page(browser, geo={'latitude': 35.1595, 'longitude': 126.8526}, logs=logs3)
        p3.goto(URL, wait_until='networkidle')
        wait_ready(p3)
        if HAVE_PIL:
            load_chart(p3, chart_path)
        tap(p3, '#aiToolBtn')
        p3.wait_for_timeout(300)
        ai_open_tool(p3, 'relight')
        p3.wait_for_function("() => window.__RETROON__.ai().hasResult", timeout=15000)
        p3.wait_for_timeout(250)
        a_r0 = p3.evaluate(AI_JS)
        g_r0 = p3.evaluate(AI_GEOM_JS)
        check('C3. 리라이팅 화면 — 광원 핸들(☀) 표시(좌상단 32%·30%) · 프리셋 3칩(따뜻한 골든아워 선택) · 세기 슬라이더 70% · 자동 풀해상도 결과',
              p3.evaluate("() => !document.getElementById('aiLightHandle').hidden") and abs(float(g_r0['handleLeft'].replace('%', '')) - 32) < 1 and abs(float(g_r0['handleTop'].replace('%', '')) - 30) < 1
              and p3.locator('#aiRelightPresets .ai-chip').count() == 3 and p3.locator('#aiRelightPresets .ai-chip.is-active').inner_text().strip() == '따뜻한 골든아워'
              and p3.inner_text('#aiIntensityVal').strip() == '70%' and a_r0['hasResult'] is True, f"handle={g_r0['handleLeft']},{g_r0['handleTop']}")
        if HAVE_PIL:
            h0 = p3.evaluate(CANVAS_STATS_JS, {'sel': '#aiAfterCanvas', 'box': None})
            m0 = p3.evaluate(RELIGHT_METRICS_JS, '#aiAfterCanvas')
            # 광원을 우하단(0.8, 0.78)으로 드래그
            drag_stage(p3, (0.35, 0.35), (0.80, 0.78), steps=12, hold=15)
            p3.wait_for_function("() => { const a = window.__RETROON__.ai(); return Math.abs(a.relight.x - 0.8) < 0.03 && a.hasResult && !a.busy; }", timeout=15000)
            p3.wait_for_timeout(400)
            a_r1 = p3.evaluate(AI_JS)
            g_r1 = p3.evaluate(AI_GEOM_JS)
            h1 = p3.evaluate(CANVAS_STATS_JS, {'sel': '#aiAfterCanvas', 'box': None})
            m1 = p3.evaluate(RELIGHT_METRICS_JS, '#aiAfterCanvas')
            check('C3. ★ 광원 드래그(좌상단 32%·30% → 우하단 80%·78%) — 핸들 따라 이동 · 결과 해시 변경 · 좌상단 밝기 ↓ · 우하단 밝기 ↑ (거리 감쇠 조명 + 반대편 음영)',
                  abs(a_r1['relight']['x'] - 0.8) < 0.03 and abs(a_r1['relight']['y'] - 0.78) < 0.03 and h0['hash'] != h1['hash']
                  and m1['tl'] < m0['tl'] - 3 and m1['br'] > m0['br'] + 3 and abs(float(g_r1['handleLeft'].replace('%', '')) - 80) < 2.5,
                  f"light ({a_r0['relight']['x']},{a_r0['relight']['y']})→({a_r1['relight']['x']},{a_r1['relight']['y']}) · TL {m0['tl']}→{m1['tl']} · BR {m0['br']}→{m1['br']} · hash {h0['hash']}→{h1['hash']}")
            # 프리셋 3종 · 세기 슬라이더
            hashes = {'golden': h1['hash']}
            for pid, label in [('moonlight', '시원한 달빛'), ('spotlight', '드라마틱 스포트')]:
                p3.locator(f'#aiRelightPresets button[data-rpreset="{pid}"]').tap()
                p3.wait_for_function("(pid) => { const a = window.__RETROON__.ai(); return a.relight.preset === pid && a.hasResult && !a.busy; }", arg=pid, timeout=12000)
                p3.wait_for_timeout(220)
                hh = p3.evaluate(CANVAS_STATS_JS, {'sel': '#aiAfterCanvas', 'box': None})
                hashes[pid] = hh['hash']
            p3.evaluate("() => { const r = document.getElementById('aiIntensityRange'); r.value = '100'; r.dispatchEvent(new Event('input', { bubbles: true })); }")
            p3.wait_for_function("() => { const a = window.__RETROON__.ai(); return a.relight.intensity === 100 && a.hasResult && !a.busy; }", timeout=12000)
            p3.wait_for_timeout(250)
            hh2 = p3.evaluate(CANVAS_STATS_JS, {'sel': '#aiAfterCanvas', 'box': None})
            check('C3. 조명 프리셋 3종 — 골든아워·달빛·스포트라이트 모두 서로 다른 픽셀 해시 · 세기 100% 로 올리면 결과 또 달라짐 · 세기 라벨 100%',
                  len(set(hashes.values())) == 3 and hh2['hash'] not in hashes.values() and p3.inner_text('#aiIntensityVal').strip() == '100%'
                  and p3.locator('#aiRelightPresets .ai-chip.is-active').inner_text().strip() == '드라마틱 스포트',
                  f"hashes={hashes} intensity100={hh2['hash']}")
            # 리라이팅 실행 버튼 → 현재 설정으로 풀해상도 재계산
            p3.evaluate("() => { const r = document.getElementById('aiIntensityRange'); r.value = '85'; r.dispatchEvent(new Event('input', { bubbles: true })); }")
            p3.wait_for_timeout(600)
            p3.evaluate("() => { window.__RETROON__.ai(); }")
            tap(p3, '#aiRelightRun')
            p3.wait_for_function("() => { const a = window.__RETROON__.ai(); return a.hasResult && !a.busy; }", timeout=12000)
            a_r2 = p3.evaluate(AI_JS)
            check('C3. [리라이팅 실행] 버튼 → 현재 광원·프리셋·세기로 풀해상도(1080×1440) 결과 확보',
                  a_r2['resultDims'] == [1080, 1440] and a_r2['hasResult'] is True and '조명을 다시 비췄어요' in p3.inner_text('#aiStageHint'), f"dims={a_r2['resultDims']}")
        check('C3. 리라이팅 흐름 콘솔/페이지 에러 0 · 4xx/5xx 0', not logs3.get('console') and not logs3.get('pageerror') and not logs3.get('bad'),
              f"{logs3.get('console', [])[:2]} {logs3.get('pageerror', [])[:2]}")
        ctx3.close()
    except Exception as e:
        check('C3. 리라이팅 검증 예외', False, repr(e))

    # ══════════ C4) 스틸컷 5종 + 적용/저장 ══════════
    try:
        logs4, dls4 = {}, []
        ctx4, p4 = new_page(browser, geo={'latitude': 35.1595, 'longitude': 126.8526}, logs=logs4, downloads=dls4)
        p4.goto(URL, wait_until='networkidle')
        wait_ready(p4)
        if HAVE_PIL:
            load_chart(p4, chart_path)
        tap(p4, '#aiToolBtn')
        p4.wait_for_timeout(300)
        ai_open_tool(p4, 'stillcut')
        check('C4. 스틸컷 화면 — 스타일 칩 5종(홍콩 느와르·애니·잡지·3D 피규어·흑백) · 처음엔 결과 없음 · 다시 선택 숨김',
              p4.locator('#aiStillcutChips .ai-chip').count() == 5 and p4.evaluate(AI_JS)['hasResult'] is False and p4.locator('#aiReselectBtn').is_hidden(), '')
        if HAVE_PIL:
            base = p4.evaluate(CANVAS_STATS_JS, {'sel': '#aiBeforeCanvas', 'box': None})
            hashes = {}
            feats = {}
            times = {}
            for pid in ['hknoir', 'anime', 'magazine', 'figure3d', 'noirbw']:
                t0 = time.time()
                p4.locator(f'#aiStillcutChips button[data-preset="{pid}"]').tap()
                p4.wait_for_function("(pid) => { const a = window.__RETROON__.ai(); return a.ranPreset === pid && a.hasResult && !a.busy; }", arg=pid, timeout=25000)
                p4.wait_for_timeout(250)
                times[pid] = round(time.time() - t0, 2)
                st = p4.evaluate(CANVAS_STATS_JS, {'sel': '#aiAfterCanvas', 'box': None})
                ft = p4.evaluate(STILL_FEATURES_JS, '#aiAfterCanvas')
                hashes[pid] = st['hash']
                feats[pid] = {'mean': st['mean'], 'sat': st['sat'], 'lum': st['lum'], 'topBarLum': ft['topBarLum'], 'topQuarterLum': ft['topQuarterLum'],
                              'mastheadBrightPct': ft['mastheadBrightPct'], 'satCenter': ft['satCenter'], 'centerSharp': ft['centerSharp'], 'cornerSharp': ft['cornerSharp'],
                              'midBandLum': ft['midBandLum'], 'w': st['w'], 'h': st['h']}
                if pid == 'hknoir':
                    p4.screenshot(path=SHOT_SC)
                check(f'C4. 스틸컷[{pid}] 변환 — 1080×1440 · 서로 다른 결과 · 다시 선택 버튼 표시 · {times[pid]}s',
                      st['w'] == 1080 and st['h'] == 1440 and st['hash'] != base['hash'] and p4.locator('#aiReselectBtn').is_visible() and times[pid] < 8,
                      f"hash={st['hash']} mean={st['mean']} {times[pid]}s")
            check('C4. ★★ 스틸컷 5종 — 5개 해시가 모두 서로 다름(중복 0) · 원본 해시와도 모두 다름',
                  len(set(hashes.values())) == 5 and base['hash'] not in hashes.values(), f"distinct={len(set(hashes.values()))} base={base['hash']} {hashes}")
            f = feats
            check('C4. 90년대 홍콩 느와르 — 가벼운 극장 레터박스(상단 바 어두움 <12) · 강한 대비 · 청록 섀도우/따뜻한 하이라이트(원본 대비 색 변화)',
                  f['hknoir']['topBarLum'] < 12 and f['hknoir']['midBandLum'] > f['hknoir']['topBarLum'] + 30 and abs(f['hknoir']['mean'][0] - base['mean'][0]) > 3,
                  f"topBar={f['hknoir']['topBarLum']} mid={f['hknoir']['midBandLum']} mean={f['hknoir']['mean']} base={base['mean']}")
            check('C4. 감성 애니·만화 — 색면 양자화+윤곽선 변환(원본과 다른 색 분포 · 채도 상승) · 고유 해시',
                  f['anime']['sat'] > base['sat'] * 1.02 and f['anime']['lum'] > base['lum'] * 0.97,
                  f"sat {base['sat']}→{f['anime']['sat']} lum {base['lum']}→{f['anime']['lum']}")
            check('C4. 빈티지 잡지 표지 — 상단 마스트헤드 "LUMI" 흰 타이포 픽셀 존재(밝은 픽셀 >3%) · 매거진 톤 색보정',
                  f['magazine']['mastheadBrightPct'] > 3.0 and f['magazine']['mean'] != base['mean'],
                  f"mastheadBright%={f['magazine']['mastheadBrightPct']} mean={f['magazine']['mean']}")
            check('C4. 3D 피규어 — 중앙 선명 · 주변부 보케(중앙 샤프니스 > 주변부 ×1.25) · 밝고 매끈한 하이라이트(평균 밝기 상승)',
                  f['figure3d']['centerSharp'] > f['figure3d']['cornerSharp'] * 1.25 and f['figure3d']['lum'] > base['lum'] + 4,
                  f"centerSharp={f['figure3d']['centerSharp']} cornerSharp={f['figure3d']['cornerSharp']} lum {base['lum']}→{f['figure3d']['lum']}")
            check('C4. 클래식 흑백 시네마 — 완전 흑백(중앙 채도 <2) · 2.39:1 시네마스코프 레터박스(상단 1/4 검정 <12) · 중앙 밴드에 화면 존재(밝기 >40)',
                  f['noirbw']['satCenter'] < 2.0 and f['noirbw']['topQuarterLum'] < 12 and f['noirbw']['midBandLum'] > 40,
                  f"satCenter={f['noirbw']['satCenter']} topQuarterLum={f['noirbw']['topQuarterLum']} midBandLum={f['noirbw']['midBandLum']}")
            check('C4. 스크린샷 저장 — 영화 스틸컷 변환 결과(홍콩 느와르)', os.path.exists(SHOT_SC) and os.path.getsize(SHOT_SC) > 20000, SHOT_SC)
            # 다시 선택 → 다른 스타일 고르기
            tap(p4, '#aiReselectBtn')
            p4.wait_for_timeout(250)
            a_res = p4.evaluate(AI_JS)
            check('C4. [다시 선택] — 결과·선택 초기화(hasResult false · preset null · 다시 선택 숨김 · BEFORE 태그 표시) · 이후 다른 스타일 다시 변환 가능',
                  a_res['hasResult'] is False and a_res['preset'] is None and p4.locator('#aiReselectBtn').is_hidden()
                  and p4.evaluate("() => !document.getElementById('aiBeforeTag').hidden"))
            p4.locator('#aiStillcutChips button[data-preset="magazine"]').tap()
            p4.wait_for_function("() => { const a = window.__RETROON__.ai(); return a.ranPreset === 'magazine' && a.hasResult && !a.busy; }", timeout=25000)
            p4.wait_for_timeout(250)
            check('C4. 다시 선택 후 재변환 — 잡지 표지 정상 생성', p4.evaluate(AI_JS)['hasResult'] is True, '')
            # ── [사진에 적용] ──
            h_prev = p4.evaluate("""() => { const c = document.getElementById('preview'); const t = document.createElement('canvas'); t.width = 64; t.height = 64; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) >>> 0; return h; }""")
            tap(p4, '#aiApplyBtn')
            p4.wait_for_function("() => window.__RETROON__.state().source === 'ai'", timeout=10000)
            p4.wait_for_timeout(700)
            st_ap = p4.evaluate(ST_JS)
            h_after = p4.evaluate("""() => { const c = document.getElementById('preview'); const t = document.createElement('canvas'); t.width = 64; t.height = 64; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) >>> 0; return h; }""")
            check('C4. ★ [사진에 적용] — 편집 화면 소스가 AI 결과로 교체(source=ai) · 라벨 "AI 스튜디오 결과" · 보정 원복(이중 필터 0) · 모달 닫힘 · 편집 미리보기 픽셀 변경',
                  st_ap['source'] == 'ai' and st_ap['filter'] == 'none' and st_ap['art'] == '' and st_ap['raw'] is True and st_ap['ratio'] == '3:4'
                  and p4.inner_text('#sourceLabel').strip() == 'AI 스튜디오 결과' and p4.evaluate("() => document.getElementById('aiDetailBackdrop').hidden")
                  and h_prev != h_after,
                  f"source={st_ap['source']} label={p4.inner_text('#sourceLabel').strip()} hash {h_prev}→{h_after}")
            # 적용 후 편집 화면에서 그대로 저장 (v22 저장 경로 회귀)
            tap(p4, '#shutterBtn')
            p4.wait_for_timeout(2600)
            check('C4. 적용 결과를 편집 화면에서 저장 — 다운로드 lumi_*.jpg 1건 · "저장했어요" 토스트',
                  len(dls4) == 1 and dls4[0].startswith('lumi_') and '저장했어요' in p4.inner_text('#toast'), f"dls={dls4}")
        check('C4. 스틸컷 흐름 콘솔/페이지 에러 0 · 4xx/5xx 0', not logs4.get('console') and not logs4.get('pageerror') and not logs4.get('bad'),
              f"{logs4.get('console', [])[:2]} {logs4.get('pageerror', [])[:2]}")
        ctx4.close()
    except Exception as e:
        check('C4. 스틸컷 검증 예외', False, repr(e))

    # ══════════ D) AI 결과 [저장] — 일반(다운로드) / 비밀저장소(다운로드 0 + AES-GCM) ══════════
    try:
        logs5, dls5 = {}, []
        ctx5, p5 = new_page(browser, geo={'latitude': 35.1595, 'longitude': 126.8526}, logs=logs5, downloads=dls5)
        p5.goto(URL, wait_until='networkidle')
        wait_ready(p5)
        tap(p5, '#aiToolBtn')
        p5.wait_for_timeout(300)
        ai_open_tool(p5, 'upscale')
        tap(p5, '#aiUpscaleRun')
        p5.wait_for_function("() => { const a = window.__RETROON__.ai(); return a.hasResult && !a.busy; }", timeout=40000)
        tap(p5, '#aiSaveBtn')
        p5.wait_for_function("() => document.getElementById('savedBackdrop').hidden === false", timeout=15000)
        p5.wait_for_timeout(600)
        saved_meta = p5.inner_text('#savedMeta')
        check('D. AI 결과 [저장] 일반 모드 — 2160×2880 JPG 다운로드(lumi_ai_*.jpg) · 저장 완료 모달 · 필름롤 1장 · 모달 닫힘',
              len(dls5) == 1 and dls5[0].startswith('lumi_ai_') and dls5[0].endswith('.jpg') and '2160×2880' in saved_meta and 'JPG' in saved_meta
              and p5.inner_text('#rollCount').strip() == '1' and p5.evaluate("() => document.getElementById('aiDetailBackdrop').hidden"),
              f"dls={dls5} meta={saved_meta}")
        check('D. 일반 저장 콘솔/페이지 에러 0 · 4xx/5xx 0', not logs5.get('console') and not logs5.get('pageerror') and not logs5.get('bad'),
              f"{logs5.get('console', [])[:2]} {logs5.get('pageerror', [])[:2]}")
        ctx5.close()
    except Exception as e:
        check('D. 일반 저장 검증 예외', False, repr(e))

    try:
        logs6, dls6 = {}, []
        ctx6, p6 = new_page(browser, geo={'latitude': 35.1595, 'longitude': 126.8526}, logs=logs6, downloads=dls6)
        p6.goto(URL, wait_until='networkidle')
        wait_ready(p6)
        tap(p6, '#modeSecretBtn')
        p6.wait_for_timeout(450)
        press_pin(p6, ['1', '2', '3', '4'], settle=False)
        press_pin(p6, ['1', '2', '3', '4'], settle=False)
        p6.wait_for_function("() => window.__RETROON__.secret().enabled && window.__RETROON__.secret().unlocked", timeout=10000)
        p6.wait_for_timeout(500)
        tap(p6, '#aiToolBtn')
        p6.wait_for_timeout(300)
        ai_open_tool(p6, 'stillcut')
        p6.locator('#aiStillcutChips button[data-preset="hknoir"]').tap()
        p6.wait_for_function("() => { const a = window.__RETROON__.ai(); return a.ranPreset === 'hknoir' && a.hasResult && !a.busy; }", timeout=25000)
        p6.evaluate("() => { document.getElementById('toast').textContent = ''; }")
        tap(p6, '#aiSaveBtn')
        p6.wait_for_function("() => document.getElementById('toast').textContent.indexOf('비밀 폴더에 저장했어요') >= 0", timeout=15000)
        p6.wait_for_timeout(900)
        idb = p6.evaluate(SECRET_DUMP_JS)
        check('D. ★ 비밀저장소 ON 상태에서 AI 결과 [저장] — 다운로드 0건 · secret_photos 1장 AES-GCM 암호문(ArrayBuffer) · 일반 필름롤 0장 · "갤러리 미저장" 토스트',
              len(dls6) == 0 and idb['secCount'] == 1 and idb['photosCount'] == 0
              and all(x['dataTag'] == '[object ArrayBuffer]' and x['dataLen'] > 1000 for x in idb['sec'])
              and '비밀 폴더에 저장했어요' in p6.inner_text('#toast') and '갤러리 미저장' in p6.inner_text('#toast'),
              f"dls={dls6} idb={idb}")
        check('D. 비밀 저장 콘솔/페이지 에러 0 · 4xx/5xx 0', not logs6.get('console') and not logs6.get('pageerror') and not logs6.get('bad'),
              f"{logs6.get('console', [])[:2]} {logs6.get('pageerror', [])[:2]}")
        ctx6.close()
    except Exception as e:
        check('D. 비밀저장소 검증 예외', False, repr(e))

    # ══════════ E) EN / JA 번역 — AI 스튜디오 4종 잔존 한글 0 ══════════
    EXP = {
        'en': {'badge': 'On-device preview', 'apply': 'Apply to photo', 'reselect': 'Choose again', 'save': 'Save'},
        'ja': {'badge': '端末内プレビュー', 'apply': '写真に適用', 'reselect': '選び直す', 'save': '保存'},
    }
    for code, loc, tz in [('en', 'en-US', 'America/New_York'), ('ja', 'ja-JP', 'Asia/Tokyo')]:
        ctxg, pg = new_page(browser, locale=loc, tz=tz, geo={'latitude': 40.7128, 'longitude': -74.0060}, logs={})
        try:
            pg.goto(URL + f'?lang={code}', wait_until='networkidle')
            wait_ready(pg)
            tap(pg, '#aiToolBtn')
            pg.wait_for_timeout(350)
            col1 = pg.evaluate(COLLECT_JS)
            k1 = KOREAN_RE.findall(col1['text'] + '\n' + col1['attrs'])
            badges = pg.locator('#aiList .ondev-badge').all_inner_texts()
            check(f'E[{code.upper()}]. AI 목록 — 잔존 한글 0자 · 배지 "{EXP[code]["badge"]}" 4개',
                  len(k1) == 0 and len(badges) == 4 and all(b.strip() == EXP[code]['badge'] for b in badges), f"ko={k1[:6]} badges={badges[:2]}")
            bad_tools = []
            for tool in ['upscale', 'eraser', 'relight', 'stillcut']:
                ai_open_tool(pg, tool)
                if tool == 'stillcut':
                    pg.locator('#aiStillcutChips .ai-chip').first.tap()
                    pg.wait_for_function("() => { const a = window.__RETROON__.ai(); return a.hasResult && !a.busy; }", timeout=25000)
                    pg.wait_for_timeout(250)
                if tool == 'relight':
                    pg.wait_for_function("() => window.__RETROON__.ai().hasResult", timeout=15000)
                    pg.wait_for_timeout(250)
                col = pg.evaluate(COLLECT_JS)
                ko = KOREAN_RE.findall(col['text'] + '\n' + col['attrs'])
                bt = pg.evaluate("""() => ({ badge: document.getElementById('aiOnDevBadge').textContent.trim(), apply: document.getElementById('aiApplyBtn').textContent.trim(), save: document.getElementById('aiSaveBtn').textContent.trim(), reselect: document.getElementById('aiReselectBtn').textContent.trim(), hint: document.getElementById('aiStageHint').textContent.trim() })""")
                if ko or bt['badge'] != EXP[code]['badge'] or bt['apply'] != EXP[code]['apply'] or bt['save'] != EXP[code]['save'] or bt['reselect'] != EXP[code]['reselect']:
                    bad_tools.append((tool, ko[:5], bt))
                tap(pg, '#aiDetailClose')
                pg.wait_for_timeout(200)
            check(f'E[{code.upper()}]. AI 스튜디오 4종(목록·업스케일·지우개·리라이팅·스틸컷 실행 후) — 잔존 한글 0자 · 배지/적용/다시선택/저장 번역 일치',
                  len(bad_tools) == 0, str(bad_tools)[:300])
        except Exception as e:
            check(f'E[{code.upper()}] 검증 예외', False, repr(e))
        ctxg.close()

    # ══════════ F) 실서버 모바일 스크린샷 3장 (기본 샘플 사진 · 390×844) ══════════
    try:
        ctxs, ps = new_page(browser, geo={'latitude': 37.5665, 'longitude': 126.9780}, logs={})
        ps.goto(URL, wait_until='networkidle')
        wait_ready(ps)
        tap(ps, '#aiToolBtn')
        ps.wait_for_timeout(350)
        # 1) 업스케일 전/후 비교 슬라이더
        ai_open_tool(ps, 'upscale')
        tap(ps, '#aiUpscaleRun')
        ps.wait_for_function("() => { const a = window.__RETROON__.ai(); return a.hasResult && !a.busy; }", timeout=40000)
        ps.wait_for_timeout(300)
        drag_stage(ps, (0.5, 0.5), (0.44, 0.5), steps=6)
        ps.wait_for_timeout(300)
        ps.screenshot(path=SHOT_REAL_UP)
        check('F. 스크린샷 1 — lumi_v23_ai_upscale.png (기본 샘플 사진 · 2× 업스케일 전/후 비교 슬라이더)',
              os.path.exists(SHOT_REAL_UP) and os.path.getsize(SHOT_REAL_UP) > 20000
              and ps.inner_text('#aiResultMeta').strip() == '1080×1440 → 2160×2880', f"{SHOT_REAL_UP} {ps.inner_text('#aiResultMeta')}")
        tap(ps, '#aiDetailClose')
        ps.wait_for_timeout(250)
        # 2) 지우개 — 브러시로 칠한 마스크 상태
        ai_open_tool(ps, 'eraser')
        ps.evaluate("() => { const r = document.getElementById('aiBrushRange'); r.value = '9'; r.dispatchEvent(new Event('input', { bubbles: true })); }")
        ps.wait_for_timeout(120)
        drag_stage(ps, (0.36, 0.545), (0.64, 0.555), steps=16, hold=10)
        drag_stage(ps, (0.40, 0.60), (0.60, 0.605), steps=12, hold=10)
        ps.wait_for_timeout(250)
        ps.screenshot(path=SHOT_REAL_ER)
        check('F. 스크린샷 2 — lumi_v23_ai_eraser.png (기본 샘플 사진 · 터치 마법 지우개 브러시 마스크 + 브러시 크기/실행 취소/전체 지우기/지우기 실행)',
              os.path.exists(SHOT_REAL_ER) and os.path.getsize(SHOT_REAL_ER) > 20000
              and ps.evaluate(AI_JS)['strokes'] == 2, SHOT_REAL_ER)
        tap(ps, '#aiDetailClose')
        ps.wait_for_timeout(250)
        # 3) 스틸컷 — 90년대 홍콩 느와르 변환 결과
        ai_open_tool(ps, 'stillcut')
        ps.locator('#aiStillcutChips button[data-preset="hknoir"]').tap()
        ps.wait_for_function("() => { const a = window.__RETROON__.ai(); return a.ranPreset === 'hknoir' && a.hasResult && !a.busy; }", timeout=25000)
        ps.wait_for_timeout(350)
        ps.screenshot(path=SHOT_REAL_SC)
        check('F. 스크린샷 3 — lumi_v23_ai_stillcut.png (기본 샘플 사진 · 영화 스틸컷 90년대 홍콩 느와르 변환 결과 · 적용/다시 선택/저장)',
              os.path.exists(SHOT_REAL_SC) and os.path.getsize(SHOT_REAL_SC) > 20000 and ps.locator('#aiReselectBtn').is_visible(), SHOT_REAL_SC)
        ctxs.close()
    except Exception as e:
        check('F. 스크린샷 검증 예외', False, repr(e))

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
            print(' -', f['name'], '|', f['detail'][:300])
    sys.exit(0 if passed == total else 1)


if __name__ == '__main__':
    main()
