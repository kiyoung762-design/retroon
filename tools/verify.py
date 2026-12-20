#!/usr/bin/env python3
"""레트로ON 라이브 검증 — Playwright (390×844).

    python3 tools/verify.py https://kiyoung762-design.github.io/retroon/ /workspace/downloads

- 기존: 샘플 로드 · 필터 10종 · 날짜 스탬프 · 빛샘 · 폴라로이드 · 원본 비교 · PRO · 필름롤 · PWA
- v8 AI 지우개(PRO · 곧 오픈 티저): 로컬 지우개·인페인팅 0 · 배지·안내 카드 문구 정확 · 카드 클릭은 안내 토스트만 · 캔버스 불변
- v8 화질: v5 필터 수치 복원(할레이션 기본 0 · 빛샘 기본 OFF) · 프리뷰 DPR 반영(고해상도) · JPG 품질 0.95 · 톡톡 보정 0건 · 로컬 지우개 소스 0건
- 에디션 프레임: 신문(시대 전환·대제목 입력) · 브로마이드 · 잡지 · 카세트 · 극장 포스터 · CD 라벨
- 콜라주(분할): 15종 레이아웃 · 테두리 색/두께 · 모서리 · 칸 사진 교체 · 필터·저장 연동
- 타임머신(PRO AI · 준비 중 티저): PRO · 곧 오픈 배지 · 화보 6장 갤러리 · 안내 카드 · 얼굴 슬라이더 0개 · 카드/썸네일 클릭은 안내 토스트만 · 메인 캔버스 불변
- v7 워터마크 3종: 나만의 서명(타자기체·손글씨·오렌지 도장, 위치 4곳, 크기·투명도, localStorage) · 앱 로고 각인(기본 ON, PRO 맛보기 끄기) · 위치 QR(기본 OFF, 장소/좌표/GPS, 지도 3종, 실제 저장본 cv2 디코딩)
- v11 앱 실행 표지(스플래시) — v9 타이포 표지 복원: 9:16 표지(1080×1920) cover · 하단 그라데이션 · 앰버 카메라 아이콘 · 레트로ON 워드마크 · 주황 밑줄 · “90년대 필름 감성 카메라” 태그라인 · 하단 3px 진행선 · 약 1.4초 뒤 페이드 아웃(누적 ~2초 hidden) · 탭 즉시 닫힘 · 헤더 로고 다시 보기 · retroon-v11-splash.png(390×844 @2x)
- v11 깨끗한 첫 화면: 표지가 닫힌 직후 프레임 없는 기본 샘플 사진(카페 라떼 · 3:4) · 샘플 배지·원본 칩·점 인디케이터 기본 숨김(is-clean · opacity 0 · pointer-events none) · 탭하면 2.2초 peek · 좌우 스와이프 샘플 전환 · 길게 누르기 원본 비교 · 저장된 에디션(cinema 포스터 등) ratio는 다시 열 때 복원 0 · retroon-v11-home-clean.png
- v11 소스·캐시: index.html ?v=11 · sw.js retroon-shell-v11 + splash_cover 프리캐시 · .vf.is-clean CSS/JS · 진입 시 state.ratio='3:4' 강제
- v12 오프닝 음성: 표지가 닫히며 깨끗한 첫 화면으로 넘어가는 순간 지금 언어의 밝은 안내 음성(intro_ko/en/ja.mp3 ?v=12) 1회 재생 · 사운드 토글 OFF면 미재생 · 표지 탭 닫힘 즉시 재생 · 1.4초 자동 닫힘에서 자동재생이 막히면(NotAllowedError) 조용히 삼키고 첫 터치·클릭에서 1회 폴백 재생(콘솔 오류 0) · 헤더 로고로 다시 열어 닫을 때도 재생 · 3개 MP3 HTTP 200 · audio/mpeg(서버에 따라 audio/mp3) · 1.5~2.2초 · 30~80KB
- v12 소스·캐시: index.html ?v=12 · sw.js retroon-shell-v12 + intro_ko/en/ja.mp3 프리캐시
- 콘솔 오류 0 · pageerror 0 · HTTP 4xx/5xx 0
- 대표 스크린샷 저장: retroon-v11-splash / retroon-v11-home-clean / retroon-v8-ai-eraser / retroon-v8-clean-photo / retroon-v8-qr-slim / newspaper / bromide / magazine / cassette / cinema / cd / collage / timemachine-soon / retroon-v7-watermark-sheet / retroon-v7-qr-photo / retroon-v7-saved-qr
"""
import sys, os, json, re, time
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'https://kiyoung762-design.github.io/retroon/'
SHOTDIR = sys.argv[2] if len(sys.argv) > 2 else '/workspace/downloads'
os.makedirs(SHOTDIR, exist_ok=True)
SAMPLE_B = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'samples', 'daily-walk.jpg'))

results = []
def check(name, ok, detail=''):
    results.append({'name': name, 'ok': bool(ok), 'detail': str(detail)})
    print(('PASS ' if ok else 'FAIL ') + name + ((' — ' + str(detail)) if detail else ''))

SIG_JS = """() => {
  const c = document.getElementById('preview');
  const t = document.createElement('canvas'); t.width = 40; t.height = 40;
  const x = t.getContext('2d'); x.drawImage(c, 0, 0, 40, 40);
  const d = x.getImageData(0, 0, 40, 40).data;
  let h = 0, sr = 0, sg = 0, sb = 0, mono = 0, n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) {
    h = (h * 31 + d[i] + d[i+1] * 3 + d[i+2] * 7) >>> 0;
    sr += d[i]; sg += d[i+1]; sb += d[i+2];
    mono += Math.abs(d[i] - d[i+1]) + Math.abs(d[i+1] - d[i+2]);
  }
  return {h, mean: Math.round((sr + sg + sb) / n / 3), mono: +(mono / n).toFixed(1), w: c.width, hh: c.height};
}"""

REGION_JS = """() => {
  const c = document.getElementById('preview');
  const x = c.getContext('2d');
  const W = c.width, H = c.height;
  const out = {};
  const br = x.getImageData(Math.floor(W * 0.62), Math.floor(H * 0.85), Math.floor(W * 0.36), Math.floor(H * 0.13)).data;
  let orange = 0;
  for (let i = 0; i < br.length; i += 4) {
    const r = br[i], g = br[i+1], b = br[i+2];
    if (r > 190 && g > 70 && g < 190 && b < 110 && r - b > 110) orange++;
  }
  out.orange = orange;
  const left = x.getImageData(0, 0, Math.floor(W * 0.16), H).data;
  let sl = 0; for (let i = 0; i < left.length; i += 4) sl += left[i] + left[i+1] + left[i+2];
  out.leftMean = Math.round(sl / (left.length / 4) / 3);
  const right = x.getImageData(W - Math.floor(W * 0.16), 0, Math.floor(W * 0.16), H).data;
  let sr = 0; for (let i = 0; i < right.length; i += 4) sr += right[i] + right[i+1] + right[i+2];
  out.rightMean = Math.round(sr / (right.length / 4) / 3);
  return out;
}"""

def sig(page):
    return page.evaluate(SIG_JS)

MEDIA_SPY_JS = """(() => {
  window.__mediaLog = [];
  const orig = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    const src = this.src || this.currentSrc || '';
    const rec = { src: src, t: Math.round(performance.now()), ok: null, err: null };
    window.__mediaLog.push(rec);
    window.__lastAudio = this;
    // 테스트 전용: 다음 intro 재생 1회를 자동재생 정책 차단(NotAllowedError)으로 시뮬레이션
    if (window.__blockNextIntro && /intro_(ko|en|ja)\.mp3/.test(src)) {
      window.__blockNextIntro = false;
      rec.err = 'NotAllowedError';
      return Promise.reject(new DOMException('play() failed because the user did not interact with the document first.', 'NotAllowedError'));
    }
    let p;
    try { p = orig.apply(this, arguments); } catch (e) { rec.err = (e && e.name) || 'Error'; throw e; }
    if (p && typeof p.then === 'function') {
      p.then(() => { rec.ok = true; }).catch((e) => { rec.err = (e && e.name) || 'Error'; });
    }
    return p;
  };
})();"""

def intro_calls(page):
    return page.evaluate("""() => (window.__mediaLog || []).filter(x => /intro_(ko|en|ja)\.mp3/.test(x.src))
      .map(x => ({src: x.src.split('/').slice(-1)[0], ok: x.ok, err: x.err}))""")

def region(page):
    return page.evaluate(REGION_JS)

def wait_splash_gone(page):
    """앱 실행 표지가 사라질 때까지 기다린다 (자동 1.4초 + 페이드 0.54초)."""
    page.wait_for_function("() => { const s = document.getElementById('splash'); return !s || s.hidden; }", timeout=10000)

def peek_vf(page, x=195, y=300):
    """깨끗한 뷰파인더를 한 번 탭해 오버레이를 잠깐 띄운다 (2.2초)."""
    page.mouse.click(x, y)
    page.wait_for_timeout(320)

def long_press_compare(page, x=195, y=300, ms=430):
    """뷰파인더를 길게 누르는 동안 원본 비교 → 놓으면 복귀."""
    page.mouse.move(x, y)
    page.mouse.down()
    page.wait_for_timeout(ms)
    during = page.evaluate("() => ({pressed: document.getElementById('compareBtn').getAttribute('aria-pressed'), clean: document.getElementById('vf').classList.contains('is-clean')})")
    page.mouse.up()
    page.wait_for_timeout(320)
    after = page.evaluate("() => ({pressed: document.getElementById('compareBtn').getAttribute('aria-pressed'), clean: document.getElementById('vf').classList.contains('is-clean')})")
    return during, after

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
    wait_splash_gone(page)

def new_page(browser, logs, accept_downloads=True):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                              locale='ko-KR', timezone_id='Asia/Seoul', accept_downloads=accept_downloads)
    ctx.add_init_script(MEDIA_SPY_JS)
    page = ctx.new_page()
    page.on('console', lambda m: logs['console'].append({'type': m.type, 'text': m.text}) if m.type == 'error' else None)
    page.on('pageerror', lambda e: logs['pageerror'].append(str(e)))
    page.on('response', lambda r: logs['bad'].append(f'{r.status} {r.url}') if r.status >= 400 else None)
    page.on('requestfailed', lambda r: logs['failed'].append(f'{r.url} {r.failure}'))
    page.on('download', lambda d: logs['downloads'].append(d.suggested_filename))
    return ctx, page

def open_frame(page, ftab):
    """프레임 시트 열고 탭 선택 (이미 열려 있으면 탭만)."""
    if page.eval_on_selector('#sheet', 'el => el.hidden'):
        page.click('.tool[data-sheet="frame"]')
        page.wait_for_timeout(320)
    page.click(f'.ftab[data-ftab="{ftab}"]')
    page.wait_for_timeout(180)

def close_sheet(page):
    if not page.eval_on_selector('#sheet', 'el => el.hidden'):
        page.click('#sheetClose')
        page.wait_for_timeout(320)

def close_saved(page):
    """저장 완료 미리보기 모달 닫기."""
    if not page.eval_on_selector('#savedBackdrop', 'el => el.hidden'):
        page.click('#savedClose')
        page.wait_for_timeout(180)

def magic_hex(path, n=8):
    with open(path, 'rb') as f:
        return f.read(n).hex()

def pil_verify(path):
    try:
        from PIL import Image
        Image.open(path).verify()
        im = Image.open(path)
        return im.size, True
    except Exception:
        return (0, 0), False

def pil_mean(path):
    try:
        from PIL import Image, ImageStat
        return ImageStat.Stat(Image.open(path).convert('RGB')).mean
    except Exception:
        return [0, 0, 0]

def region_diff(a, b, box):
    """두 이미지의 지정 영역(box) 평균 절대 픽셀 차이 (0~255)."""
    try:
        from PIL import Image, ImageChops, ImageStat
        ia = Image.open(a).convert('RGB').crop(box)
        ib = Image.open(b).convert('RGB').crop(box)
        return sum(ImageStat.Stat(ImageChops.difference(ia, ib)).mean) / 3
    except Exception:
        return 0.0

def decode_qr(path):
    """저장된 이미지에서 실제 QR 코드를 디코딩한다 (cv2 우선, pyzbar 폴백)."""
    try:
        import cv2
        img = cv2.imread(path)
        if img is not None:
            det = cv2.QRCodeDetector()
            data, pts, _ = det.detectAndDecode(img)
            if data:
                return data, 'cv2'
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            data, pts, _ = det.detectAndDecode(gray)
            if data:
                return data, 'cv2-gray'
            # 전체 프레임에서 위치를 놓친 경우: 실제 저장본의 네 모서리(스티커 후보)를 잘라 스캔
            h, w = img.shape[:2]
            for (x0, y0, x1, y1) in [(0, 0, int(w * 0.45), int(h * 0.45)), (int(w * 0.55), 0, w, int(h * 0.45)),
                                     (0, int(h * 0.55), int(w * 0.45), h), (int(w * 0.55), int(h * 0.55), w, h)]:
                crop = img[y0:y1, x0:x1]
                data, pts, _ = det.detectAndDecode(crop)
                if data:
                    return data, 'cv2-corner'
                big = cv2.resize(crop, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
                data, pts, _ = det.detectAndDecode(big)
                if data:
                    return data, 'cv2-corner2x'
    except Exception:
        pass
    try:
        from pyzbar.pyzbar import decode as zdecode
        from PIL import Image
        res = zdecode(Image.open(path))
        if res:
            return res[0].data.decode('utf-8'), 'pyzbar'
    except Exception:
        pass
    return '', ''

EDGE_JS = """() => {
  const c = document.getElementById('preview');
  const t = document.createElement('canvas'); t.width = 135; t.height = 180;
  const x = t.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(c, 0, 0, 135, 180);
  const d = x.getImageData(0, 0, 135, 180).data;
  const lum = (i) => 0.299 * d[i] + 0.587 * d[i+1] + 0.114 * d[i+2];
  let g = 0, n = 0;
  for (let y = 1; y < 179; y++) for (let xx = 1; xx < 134; xx++) {
    const i = (y * 135 + xx) * 4;
    g += Math.abs(lum(i + 4) - lum(i - 4)) + Math.abs(lum(i + 540) - lum(i - 540)); n++;
  }
  return +(g / n).toFixed(2);
}"""

def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        logs = {'console': [], 'pageerror': [], 'bad': [], 'failed': [], 'downloads': []}
        ctx, page = new_page(browser, logs)
        page.goto(URL, wait_until='networkidle')
        wait_ready(page)
        page.wait_for_timeout(500)

        # ───────── 1) 기본 화면 · 도구 바 한 줄 ─────────
        src_label = page.inner_text('#sourceLabel')
        s0 = sig(page)
        check('기본 샘플 로드 (샘플 1/4 · 카페 라떼)', '샘플 1/4 · 카페 라떼' in src_label and s0['mean'] > 60, f"{src_label} / mean {s0['mean']} / {s0['w']}x{s0['hh']}")

        # ── v11 깨끗한 첫 화면 — 스플래시가 닫힌 직후, 프레임 없는 카페 라떼 사진만 ──
        home_png = os.path.join(SHOTDIR, 'retroon-v11-home-clean.png')
        page.screenshot(path=home_png)
        print('saved', home_png)
        hs, hok = pil_verify(home_png)
        hm = pil_mean(home_png)
        clean0 = page.evaluate("""() => {
          const vf = document.getElementById('vf'), pv = document.getElementById('preview');
          const top = document.querySelector('.vf-top'), foot = document.querySelector('.vf-foot');
          const sb = document.getElementById('sourceBtn'), cb = document.getElementById('compareBtn'), sd = document.getElementById('sampleDots');
          const csb = getComputedStyle(sb), ccb = getComputedStyle(cb), ctop = getComputedStyle(top), cfoot = getComputedStyle(foot);
          const r = sb.getBoundingClientRect(), r2 = cb.getBoundingClientRect(), r3 = sd.getBoundingClientRect();
          const at = (x, y) => { const el = document.elementFromPoint(x, y); return el ? (el.id || el.className || el.tagName) : ''; };
          return {cls: vf.className, w: pv.width, h: pv.height, ratioActive: (document.querySelector('#ratioGrid button[data-ratio].is-active') || {}).dataset.ratio,
                  paper: vf.classList.contains('is-paper'), clean: vf.classList.contains('is-clean'),
                  topOp: parseFloat(ctop.opacity), footOp: parseFloat(cfoot.opacity), sbPE: csb.pointerEvents, cbPE: ccb.pointerEvents,
                  hitChip: at(r.left + r.width / 2, r.top + r.height / 2), hitCmp: at(r2.left + r2.width / 2, r2.top + r2.height / 2),
                  hitDots: at(r3.left + r3.width / 2, r3.top + r3.height / 2),
                  activeRatioBtn: Array.from(document.querySelectorAll('#ratioGrid button.is-active')).map(b => b.dataset.ratio),
                  frameDot: document.querySelector('.tool[data-sheet="frame"] .tool-dot').hidden};
        }""")
        check('v11 첫 화면 — 스플래시 닫힌 직후 프레임 없는 기본 샘플 사진(카페 라떼 · 3:4) · 에디션(포스터) 프레임 0',
              clean0['clean'] and not clean0['paper'] and clean0['ratioActive'] == '3:4' and clean0['activeRatioBtn'] == ['3:4']
              and abs(clean0['w'] / clean0['h'] - 0.75) < 0.01 and clean0['frameDot'] is True,
              f"{clean0['cls']} / {clean0['w']}x{clean0['h']} / ratio {clean0['ratioActive']} / paper {clean0['paper']} / frameDot {clean0['frameDot']}")
        check('v11 첫 화면 오버레이 0 — 샘플 배지·원본 칩·점 인디케이터 투명(opacity 0) · pointer-events none · 그 자리를 캔버스가 받음',
              clean0['topOp'] == 0 and clean0['footOp'] == 0 and clean0['sbPE'] == 'none' and clean0['cbPE'] == 'none'
              and clean0['hitChip'] in ('preview', 'vf') and clean0['hitCmp'] in ('preview', 'vf') and clean0['hitDots'] in ('preview', 'vf'),
              f"op {clean0['topOp']}/{clean0['footOp']} / pe {clean0['sbPE']} / hits {clean0['hitChip']},{clean0['hitCmp']},{clean0['hitDots']}")
        check('v11 대표 스크린샷 retroon-v11-home-clean.png — 깨끗한 첫 화면(390×844 @2x = 780×1688) · 사진 밝고 선명',
              hs == (780, 1688) and hok and hm[0] > 60 and os.path.getsize(home_png) > 250000,
              f"{hs} / mean RGB {[round(x, 1) for x in hm]} / {os.path.getsize(home_png)}B")
        tools = page.evaluate("""() => Array.from(document.querySelectorAll('.tools .tool')).map(b => {
          const r = b.getBoundingClientRect();
          return {t: b.innerText.trim(), y: Math.round(r.y), w: Math.round(r.width), sw: b.scrollWidth, cw: b.clientWidth, x: Math.round(r.x)};
        })""")
        labels = [t['t'] for t in tools]
        same_row = len(set(t['y'] for t in tools)) == 1
        no_clip = all(t['sw'] <= t['cw'] + 1 for t in tools)
        in_view = all(t['x'] >= 0 and t['x'] + t['w'] <= 390 for t in tools)
        page_ow = page.evaluate("() => document.documentElement.scrollWidth")
        check('하단 도구 5개(효과·보정·날짜·프레임·지우개) 한 줄 · 넘침 없음',
              labels == ['효과', '보정', '날짜', '프레임', '지우개'] and same_row and no_clip and in_view and page_ow <= 390,
              f"{labels} / row {same_row} / noClip {no_clip} / pageW {page_ow}")

        assets_ok = page.evaluate("""async () => {
          const out = {};
          const m = await fetch('manifest.json').then(r => r.json());
          out.manifest = m.name + ' / ' + m.icons.length + ' icons';
          const urls = ['icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-192-maskable.png', 'icons/icon-512-maskable.png',
                        'icons/apple-touch-icon.png', 'assets/splash_cover.jpg?v=12', 'assets/samples/cafe-latte.jpg', 'assets/samples/seoul-night.jpg',
                        'assets/samples/sunset-beach.jpg', 'assets/samples/daily-walk.jpg',
                        'assets/audio/intro_ko.mp3?v=12', 'assets/audio/intro_en.mp3?v=12', 'assets/audio/intro_ja.mp3?v=12'];
          out.status = [];
          for (const u of urls) out.status.push((await fetch(u)).status);
          return out;
        }""")
        check('PWA manifest·아이콘·샘플 4장·오프닝 음성 3개 모두 200', all(s == 200 for s in assets_ok['status']) and '레트로ON' in assets_ok['manifest'], assets_ok)

        # ───────── 1-a) v12 오프닝 음성 — 3개국 MP3 · 표지 탭 닫힘 재생 · 사운드 OFF 미재생 · 자동재생 차단 폴백 ─────────
        intro_http = page.evaluate("""async () => {
          const out = {};
          for (const L of ['ko', 'en', 'ja']) {
            const u = 'assets/audio/intro_' + L + '.mp3?v=12';
            const r = await fetch(u);
            const buf = await r.arrayBuffer();
            const a = new Audio(u);
            const dur = await new Promise((res) => {
              a.addEventListener('loadedmetadata', () => res(a.duration), { once: true });
              a.addEventListener('error', () => res(-1), { once: true });
              setTimeout(() => res(-2), 5000);
              a.load();
            });
            out[L] = { status: r.status, type: r.headers.get('content-type') || '', bytes: buf.byteLength, dur: +dur.toFixed(2),
                       head: Array.from(new Uint8Array(buf.slice(0, 3))).map(b => b.toString(16).padStart(2, '0')).join(' ') };
          }
          return out;
        }""")
        check('v12 오프닝 음성 3개 — HTTP 200 · audio/mpeg(mp3) · 1.5~2.2초 · 30~80KB · MP3 헤더(ID3/MPEG 동기)',
              all(v['status'] == 200 and ('audio/mpeg' in v['type'] or 'audio/mp3' in v['type']) and 1.5 <= v['dur'] <= 2.25 and 30000 <= v['bytes'] <= 80000
                  and (v['head'].startswith('49 44 33') or v['head'].startswith('ff f')) for v in intro_http.values()), intro_http)

        # 표지를 탭해서 닫을 때 → 사용자 제스처 안에서 intro_ko.mp3 즉시 1회 재생
        page.evaluate("() => { window.__mediaLog.length = 0; window.__lastAudio = null; }")
        page.click('#brand')
        page.wait_for_function("() => { const s = document.getElementById('splash'); return s.classList.contains('live') && !s.hidden; }", timeout=3000)
        page.wait_for_timeout(220)
        page.mouse.click(195, 360)   # 표지 탭 → 즉시 닫힘 + 오프닝 음성
        page.wait_for_function("() => document.getElementById('splash').hidden", timeout=1200)
        page.wait_for_timeout(650)
        iko = page.evaluate("""() => { const a = window.__lastAudio;
          return {calls: (window.__mediaLog || []).filter(x => /intro_ko\.mp3/.test(x.src)).map(x => ({ok: x.ok, err: x.err})),
                  paused: a ? a.paused : null, ct: a ? +a.currentTime.toFixed(2) : null, dur: a ? +a.duration.toFixed(2) : null,
                  vol: a ? a.volume : null, sound: document.getElementById('soundBtn').getAttribute('aria-pressed')}; }""")
        check('v12 KO — 표지를 탭해 닫으면 intro_ko.mp3 즉시 재생(1회) · 재생 중 · 길이 ~1.96초 · 사운드 ON',
              len(iko['calls']) == 1 and iko['calls'][0]['ok'] is True and iko['calls'][0]['err'] is None
              and iko['paused'] is False and iko['ct'] is not None and iko['ct'] > 0.2 and 1.8 <= (iko['dur'] or 0) <= 2.2
              and iko['sound'] == 'true', iko)

        # 사운드 토글 OFF — 자동 닫힘·탭 닫힘 모두 재생하지 않음
        l_off = {'console': [], 'pageerror': [], 'bad': [], 'failed': [], 'downloads': []}
        c_off, p_off = new_page(browser, l_off)
        c_off.add_init_script("try { localStorage.setItem('retroon_prefs_v1', JSON.stringify({format:'jpg', sound:false, stamp:'98', memo:''})); } catch (e) {}")
        p_off.goto(URL, wait_until='domcontentloaded')
        wait_ready(p_off)
        p_off.wait_for_timeout(500)
        off_auto = intro_calls(p_off)
        p_off.click('#brand')
        p_off.wait_for_function("() => { const s = document.getElementById('splash'); return s.classList.contains('live') && !s.hidden; }", timeout=3000)
        p_off.wait_for_timeout(200)
        p_off.mouse.click(195, 360)
        p_off.wait_for_function("() => document.getElementById('splash').hidden", timeout=1200)
        p_off.wait_for_timeout(420)
        off_tap = intro_calls(p_off)
        off_btn = p_off.evaluate("() => document.getElementById('soundBtn').getAttribute('aria-pressed')")
        check('v12 사운드 OFF — 자동 닫힘·표지 탭 닫힘 모두 오프닝 음성 미재생 · 토글 aria-pressed=false',
              len(off_auto) == 0 and len(off_tap) == 0 and off_btn == 'false',
              f"auto {off_auto} / tap {off_tap} / soundBtn {off_btn}")
        check('v12 사운드 OFF 컨텍스트 콘솔·pageerror·HTTP 4xx/5xx 0',
              not l_off['console'] and not l_off['pageerror'] and not l_off['bad'] and not l_off['failed'],
              (l_off['console'][:2], l_off['pageerror'][:2], l_off['bad'][:2]))
        c_off.close()

        # 자동재생 차단 시뮬레이션 컨텍스트 — 1.4초 자동 닫힘의 첫 재생이 NotAllowedError로 막히면 조용히 넘기고 첫 터치에서 1회 폴백 재생
        # (Playwright 헤드리스 Chromium은 자동재생을 허용하므로 정책 차단을 play() 거부로 재현한다)
        l_ap = {'console': [], 'pageerror': [], 'bad': [], 'failed': [], 'downloads': []}
        c_ap, p_ap = new_page(browser, l_ap)
        c_ap.add_init_script("window.__blockNextIntro = true;")
        p_ap.goto(URL, wait_until='domcontentloaded')
        wait_ready(p_ap)   # 제스처 없는 자동 닫힘
        p_ap.wait_for_timeout(500)
        ap_blocked = intro_calls(p_ap)
        check('v12 자동 닫힘(제스처 없음) — 자동재생 차단(NotAllowedError)을 조용히 삼킴 · 콘솔 오류 0 · 폴백 대기',
              len(ap_blocked) == 1 and ap_blocked[0]['ok'] is None and ap_blocked[0]['err'] == 'NotAllowedError'
              and ap_blocked[0]['src'].startswith('intro_ko.mp3') and not l_ap['console'] and not l_ap['pageerror'],
              f"{ap_blocked} / console {l_ap['console'][:2]} / pageerror {l_ap['pageerror'][:2]}")
        p_ap.mouse.click(195, 300)   # 첫 터치 → 폴백 1회 재생
        p_ap.wait_for_timeout(650)
        ap_play = p_ap.evaluate("""() => { const a = window.__lastAudio;
          return {calls: (window.__mediaLog || []).filter(x => /intro_ko\.mp3/.test(x.src)).map(x => ({ok: x.ok, err: x.err})),
                  paused: a ? a.paused : null, ct: a ? +a.currentTime.toFixed(2) : null, dur: a ? +a.duration.toFixed(2) : null}; }""")
        check('v12 폴백 — 자동 닫힘 뒤 첫 터치에서 intro_ko.mp3 1회 재생(재생 중 · 길이 ~1.96초)',
              len(ap_play['calls']) == 2 and ap_play['calls'][1]['ok'] is True and ap_play['calls'][1]['err'] is None
              and ap_play['paused'] is False and ap_play['ct'] is not None and ap_play['ct'] > 0.2
              and 1.8 <= (ap_play['dur'] or 0) <= 2.2, ap_play)
        p_ap.mouse.click(195, 300)
        p_ap.wait_for_timeout(350)
        ap_after = intro_calls(p_ap)
        check('v12 폴백 — 재생 뒤 추가 터치로 중복 재생 0 (차단 1 + 성공 1 = 2회)', len(ap_after) == 2, ap_after)
        check('v12 자동재생 차단·폴백 컨텍스트 콘솔 오류 0 · pageerror 0 · HTTP 4xx/5xx 0',
              not l_ap['console'] and not l_ap['pageerror'] and not l_ap['bad'] and not l_ap['failed'],
              (l_ap['console'][:2], l_ap['pageerror'][:2], l_ap['bad'][:2]))
        c_ap.close()

        # ───────── 1-b) v11 깨끗한 첫 화면 제스처 — 탭 peek · 스와이프 샘플 · 길게 누르기 원본 비교 ─────────
        page.mouse.click(195, 300)   # 탭 → 오버레이 2.2초
        page.wait_for_timeout(360)
        pk = page.evaluate("""() => {
          const vf = document.getElementById('vf'), top = document.querySelector('.vf-top'), sb = document.getElementById('sourceBtn');
          const r = sb.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return {clean: vf.classList.contains('is-clean'), topOp: parseFloat(getComputedStyle(top).opacity), sbPE: getComputedStyle(sb).pointerEvents,
                  hit: el ? (el.id || el.className || el.tagName) : ''};
        }""")
        check('v11 뷰파인더 탭 → 샘플 배지·원본 칩·점이 잠깐(2.2초) 드러남 · 칩 다시 누를 수 있음',
              (not pk['clean']) and pk['topOp'] >= 0.9 and pk['sbPE'] == 'auto' and pk['hit'] in ('sourceBtn', 'sourceLabel'), pk)
        page.wait_for_timeout(2500)
        pk2 = page.evaluate("() => ({clean: document.getElementById('vf').classList.contains('is-clean'), topOp: parseFloat(getComputedStyle(document.querySelector('.vf-top')).opacity)})")
        check('v11 peek 종료 — 2.2초 뒤 오버레이 다시 숨김(깨끗한 사진 복귀)', pk2['clean'] and pk2['topOp'] == 0, pk2)

        def swipe_vf(pg, x1, x2, y=300):
            pg.mouse.move(x1, y); pg.mouse.down()
            pg.mouse.move((x1 + x2) / 2, y + 2, steps=6)
            pg.mouse.move(x2, y + 2, steps=6)
            pg.mouse.up(); pg.wait_for_timeout(460)

        swipe_vf(page, 290, 140)   # 왼쪽 스와이프 → 다음 샘플
        sw = page.evaluate("""() => ({label: document.getElementById('sourceLabel').innerText.trim(), clean: document.getElementById('vf').classList.contains('is-clean'),
          dots: Array.from(document.querySelectorAll('#sampleDots i')).findIndex(d => d.classList.contains('on'))})""")
        s_seoul = sig(page)
        check('v11 왼쪽 스와이프 → 다음 샘플(서울 야경 2/4) · 전환 직후 오버레이 잠깐 표시 · 점 인디케이터 2번째',
              sw['label'] == '샘플 2/4 · 서울 야경' and not sw['clean'] and sw['dots'] == 1 and s_seoul['h'] != s0['h'],
              f"{sw} / hash {s0['h']}→{s_seoul['h']}")
        page.wait_for_timeout(2400)
        swipe_vf(page, 140, 290)   # 오른쪽 스와이프 → 이전 샘플
        sw2 = page.evaluate("() => ({label: document.getElementById('sourceLabel').innerText.trim(), clean: document.getElementById('vf').classList.contains('is-clean')})")
        s_back_home = sig(page)
        check('v11 오른쪽 스와이프 → 이전 샘플(카페 라떼 1/4) 복귀 · 픽셀 복원',
              sw2['label'] == '샘플 1/4 · 카페 라떼' and s_back_home['h'] == s0['h'], f"{sw2} / hash {s_back_home['h']} vs {s0['h']}")
        page.wait_for_timeout(2400)

        # 길게 누르기 → 누르는 동안 원본 비교 (놓으면 보정본·깨끗한 화면으로 복귀)
        page.mouse.move(195, 300); page.mouse.down(); page.wait_for_timeout(440)
        lp_during = page.evaluate("""() => { const c = document.getElementById('preview'); const t = document.createElement('canvas'); t.width = 40; t.height = 40;
          const x = t.getContext('2d'); x.drawImage(c, 0, 0, 40, 40); const d = x.getImageData(0, 0, 40, 40).data; let h = 0;
          for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i+1] * 3 + d[i+2] * 7) >>> 0;
          return {h, pressed: document.getElementById('compareBtn').getAttribute('aria-pressed'), clean: document.getElementById('vf').classList.contains('is-clean')}; }""")
        page.mouse.up(); page.wait_for_timeout(340)
        lp_after = page.evaluate("""() => { const c = document.getElementById('preview'); const t = document.createElement('canvas'); t.width = 40; t.height = 40;
          const x = t.getContext('2d'); x.drawImage(c, 0, 0, 40, 40); const d = x.getImageData(0, 0, 40, 40).data; let h = 0;
          for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i+1] * 3 + d[i+2] * 7) >>> 0;
          return {h, pressed: document.getElementById('compareBtn').getAttribute('aria-pressed'), clean: document.getElementById('vf').classList.contains('is-clean')}; }""")
        check('v11 길게 누르기 → 누르는 동안 원본 비교(원본 칩 pressed 표시) · 놓으면 보정본·깨끗한 화면으로 복귀',
              lp_during['pressed'] == 'true' and lp_during['h'] != s0['h'] and not lp_during['clean']
              and lp_after['pressed'] == 'false' and lp_after['h'] == s0['h'] and lp_after['clean'],
              f"{lp_during} → {lp_after}")

        # 저장된 에디션 프레임(cinema 포스터) 무시 — 예전에 고른 포스터가 첫 화면에 다시 뜨지 않는다
        l_st = {'console': [], 'pageerror': [], 'bad': [], 'failed': [], 'downloads': []}
        cst, pst = new_page(browser, l_st)
        pst.goto(URL, wait_until='domcontentloaded')
        wait_ready(pst)
        pst.evaluate("""() => localStorage.setItem('retroon_prefs_v1', JSON.stringify({format:'jpg', sound:true, stamp:'98', ratio:'cinema', memo:'',
          news:{style:'classic', decade:'1980', print:'mono'}, bromide:{style:'teen'}, magazine:{style:'fashion'}, cassette:{style:'gayo'},
          cinema:{style:'classic', title:'겨울의 기적', cast:'주연 오늘의 주인공', copy:'웃음과 감동의 초대작!'}, cd:{style:'winter'}}))""")
        pst.reload(wait_until='domcontentloaded')
        wait_ready(pst)
        pst.wait_for_timeout(450)
        stale = pst.evaluate("""() => { const vf = document.getElementById('vf'), pv = document.getElementById('preview');
          return {cls: vf.className, w: pv.width, h: pv.height, paper: vf.classList.contains('is-paper'),
                  activeRatio: (document.querySelector('#ratioGrid button[data-ratio].is-active') || {}).dataset.ratio,
                  label: document.getElementById('sourceLabel').innerText.trim(), clean: vf.classList.contains('is-clean')}; }""")
        check('v11 저장값에 극장 포스터(ratio=cinema)가 남아 있어도 앱을 다시 열면 3:4 카페 라떼 사진(포스터 아님 · 깨끗한 화면)',
              stale['clean'] and not stale['paper'] and stale['activeRatio'] == '3:4' and abs(stale['w'] / stale['h'] - 0.75) < 0.01
              and stale['label'] == '샘플 1/4 · 카페 라떼' and 'is-paper' not in stale['cls'], stale)
        check('v11 저장값 무시 컨텍스트 콘솔·pageerror·HTTP 4xx/5xx 0',
              not l_st['console'] and not l_st['pageerror'] and not l_st['bad'] and not l_st['failed'],
              (l_st['console'][:2], l_st['pageerror'][:2], l_st['bad'][:2]))
        cst.close()

        # ───────── 2) 필터 10종 ─────────
        page.click('.fchip[data-id="bw400"]'); page.wait_for_timeout(280)
        s_bw = sig(page)
        page.click('.fchip[data-id="hongdae"]'); page.wait_for_timeout(280)
        s_hd = sig(page)
        page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(280)
        s_98 = sig(page)
        check('98 디카 → 흑백 400 픽셀 변경 + 무채색', s_bw['h'] != s_98['h'] and s_bw['mono'] < 6, f"hash {s_98['h']}→{s_bw['h']} / mono {s_bw['mono']}")
        check('흑백 400 → 홍대 밤 픽셀 변경', s_hd['h'] != s_bw['h'] and s_hd['h'] != s_98['h'], f"hash {s_bw['h']}→{s_hd['h']}")
        hashes = {}
        for fid in ['d98', 'seoul', 'dispo800', 'cafe400', 'bw400', 'cream', 'hongdae', 'summer', 'europe', 'sunset160']:
            page.click(f'.fchip[data-id="{fid}"]'); page.wait_for_timeout(180)
            hashes[fid] = sig(page)['h']
        check('필름 10종 모두 서로 다른 픽셀 결과', len(set(hashes.values())) == 10, len(set(hashes.values())))
        page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(250)

        # ───────── 3) 날짜 · 빛샘 · 폴라로이드 · 비교 ─────────
        r_before = region(page)
        page.click('.tool[data-sheet="stamp"]'); page.wait_for_timeout(300)
        page.click('#stampOpts button[data-stamp="26"]'); page.wait_for_timeout(300)
        s_26 = sig(page)
        check('날짜 스탬프 픽셀이 실제로 바뀜 (98 → 26)', s_26['h'] != s_98['h'], f"hash {s_98['h']}→{s_26['h']}")
        page.click('#stampOpts button[data-stamp="off"]'); page.wait_for_timeout(300)
        r_off = region(page)
        check('날짜 스탬프 끄기 — 오렌지 픽셀 감소', r_off['orange'] < r_before['orange'], f"s98={r_before['orange']} → off={r_off['orange']}")
        page.click('#stampOpts button[data-stamp="98"]'); page.wait_for_timeout(250)

        page.click('.stab[data-tab="fx"]'); page.wait_for_timeout(200)
        base_reg = region(page); base_sig = sig(page)
        page.click('#leakSeg button[data-leak="left"]'); page.wait_for_timeout(320)
        leak_reg = region(page); leak_sig = sig(page)
        check('빛샘 왼쪽 — 픽셀 변경 + 왼쪽 밝아짐', leak_sig['h'] != base_sig['h'] and leak_reg['leftMean'] > base_reg['leftMean'] + 4,
              f"left {base_reg['leftMean']}→{leak_reg['leftMean']}")
        page.click('#leakSeg button[data-leak="none"]'); page.wait_for_timeout(250)

        page.click('.stab[data-tab="frame"]'); page.wait_for_timeout(200)
        page.click('#ratioGrid button[data-ratio="polaroid"]'); page.wait_for_timeout(400)
        memo_visible = not page.eval_on_selector('#memoWrap', 'el => el.hidden')
        page.fill('#memoInput', '2026 겨울, 우리 동네'); page.wait_for_timeout(450)
        pol = sig(page)
        check('폴라로이드 프레임 전환 + 캔버스 비율 변화 (1200:1400 = 6:7 · 고해상도 프리뷰)', pol['w'] >= 700 and abs(pol['w'] / pol['hh'] - 6 / 7) < 0.01, f"{pol['w']}x{pol['hh']}")
        check('폴라로이드 메모 입력칸 표시 · 메모 픽셀 반영', memo_visible and pol['h'] != leak_sig['h'], f"hash {leak_sig['h']}→{pol['h']}")
        close_sheet(page)

        filtered = sig(page)
        peek_vf(page)   # v11 — 깨끗한 화면에서는 탭해서 칩을 띄운 뒤 원본 비교
        page.click('#compareBtn'); page.wait_for_timeout(350)
        pressed = page.get_attribute('#compareBtn', 'aria-pressed')
        comp = sig(page)
        page.click('#compareBtn'); page.wait_for_timeout(350)
        pressed2 = page.get_attribute('#compareBtn', 'aria-pressed')
        back = sig(page)
        check('원본 비교 토글 — 켜면 원본(무보정), 끄면 보정 픽셀 복귀',
              pressed == 'true' and pressed2 == 'false' and comp['h'] != filtered['h'] and back['h'] == filtered['h'],
              f"pressed {pressed}→{pressed2} / hash {filtered['h']}→{comp['h']}→{back['h']}")

        open_frame(page, 'basic')
        page.click('#ratioGrid button[data-ratio="3:4"]'); page.wait_for_timeout(300)
        # memo 지우기(폴라로이드 메모가 프레임 dot에 남지 않게)
        close_sheet(page)

        # ───────── 4) AI 지우개 — PRO · 곧 오픈 티저 (로컬 지우개 없음) ─────────
        s_pre = sig(page)
        page.click('#eraserToolBtn'); page.wait_for_timeout(450)
        er = page.evaluate("""() => ({
          open: !document.getElementById('eraserSheet').hidden,
          title: document.getElementById('eraserTitle').innerText.trim(),
          badge: document.getElementById('eraserBadge').innerText.trim(),
          head: document.querySelector('.ai-eraser-head .tm-head-title').innerText.trim(),
          strong: document.querySelector('#eraserCard strong').innerText.trim(),
          desc: document.querySelector('#eraserCard .tm-card-txt span').innerText.trim(),
          aria: document.getElementById('eraserCard').getAttribute('aria-label'),
          legacy: ['brushRange','eraseUndo','eraseReset','eraseApply','eraseCloseBtn','eraseMask','retouchSurface','tapGlowSheet','tapGlowEntry','puffLayer'].filter(id => document.getElementById(id)).length,
          ranges: document.querySelectorAll('#eraserSheet input[type=range]').length,
          buttons: Array.from(document.querySelectorAll('#eraserSheet button')).map(b => b.id || b.innerText.trim()),
          pageW: document.documentElement.scrollWidth,
        })""")
        check('AI 지우개 시트 — “AI 지우개” · 배지 “PRO · 곧 오픈” · 설명 문구 정확',
              er['open'] and er['title'] == 'AI 지우개' and er['badge'] == 'PRO · 곧 오픈' and er['strong'] == 'AI 지우개'
              and er['desc'] == '사람·전봇대·원치 않는 물체를 AI로 감쪽같이 지워요. 곧 PRO에서 열려요.'
              and er['aria'] == 'AI 지우개 PRO 오픈 예정 안내' and er['pageW'] <= 390,
              f"{er['title']} / {er['badge']} / {er['desc']} / {er['aria']}")
        check('AI 지우개 — 로컬 지우개·브러쉬·되돌리기·인페인팅 UI 0 (PRO 티저 카드만)',
              er['legacy'] == 0 and er['ranges'] == 0 and er['buttons'] == ['eraserClose', 'eraserCard'], er)
        er_card = page.evaluate("""() => { const c = document.getElementById('eraserCard').getBoundingClientRect(); const b = document.getElementById('eraserBadge').getBoundingClientRect(); const body = document.getElementById('eraserSheet').getBoundingClientRect(); return {cardIn: c.bottom <= body.bottom + 1 && c.top >= body.top - 1 && c.left >= 0 && c.right <= 391, badgeRight: b.right <= 391 && b.left >= 0, fits: body.bottom <= innerHeight + 1 && body.top >= 0}; }""")
        check('AI 지우개 시트 — 배지·카드가 화면 안에 가지런히 (넘침·겹침 0)', er_card['cardIn'] and er_card['badgeRight'] and er_card['fits'], er_card)
        page.click('#eraserCard'); page.wait_for_timeout(280)
        er_toast = page.inner_text('#toast').strip()
        er_show = page.eval_on_selector('#toast', 'el => el.classList.contains("show")')
        s_after_er = sig(page)
        check('AI 지우개 카드 클릭 — 안내 토스트만 · 미리보기 픽셀 변화 0(가짜 지우기 없음)',
              er_show and er_toast == 'AI 지우개는 곧 PRO에서 열려요!' and s_after_er['h'] == s_pre['h'],
              f"'{er_toast}' / {s_pre['h']}→{s_after_er['h']}")
        page.wait_for_timeout(2500)
        page.click('#eraserClose'); page.wait_for_timeout(420)
        er_closed = page.eval_on_selector('#eraserSheet', 'el => el.hidden')
        page.click('.fchip[data-id="bw400"]'); page.wait_for_timeout(320)
        s_bw_f = sig(page)
        peek_vf(page)
        page.click('#compareBtn'); page.wait_for_timeout(350)
        s_cmp_f = sig(page)
        page.click('#compareBtn'); page.wait_for_timeout(300)
        s_back_f = sig(page)
        check('AI 지우개 닫힘 · 필름 필터(흑백 400) 적용 · 원본 비교 토글 복귀',
              er_closed and s_bw_f['h'] != s_pre['h'] and s_cmp_f['h'] != s_bw_f['h'] and s_back_f['h'] == s_bw_f['h'],
              f"closed {er_closed} / hash {s_pre['h']}→{s_bw_f['h']} / cmp {s_cmp_f['h']}")
        # 고화질 저장(JPG) + 필름롤
        with page.expect_download() as dl:
            page.click('#shutterBtn')
        page.wait_for_timeout(500)
        roll_n = int(page.inner_text('#rollCount'))
        dpath = os.path.join(SHOTDIR, '_tmp_bw_save.jpg')
        dl.value.save_as(dpath)
        dname = dl.value.suggested_filename
        dsize, dok = pil_verify(dpath)
        check('고화질 저장 + 필름롤 담김', '저장했어요' in page.inner_text('#toast') and roll_n == 1 and os.path.getsize(dpath) > 50000, f"roll {roll_n} / {os.path.getsize(dpath)}B")
        check('저장 파일 검증 — 파일명 retroon_YYYYMMDD_HHMMSS.jpg · 매직 FF D8 FF · PIL verify · 1080×1440 · JPG 품질 0.95(대용량)',
              bool(re.match(r'^retroon_\d{8}_\d{6}\.jpg$', dname)) and magic_hex(dpath, 3) == 'ffd8ff' and dok and dsize == (1080, 1440) and os.path.getsize(dpath) >= 200000,
              f"{dname} / {magic_hex(dpath)} / {dsize} / {os.path.getsize(dpath)}B / verify {dok}")
        saved_open = not page.eval_on_selector('#savedBackdrop', 'el => el.hidden')
        saved_src = page.eval_on_selector('#savedImg', 'el => el.src.slice(0, 32)')
        saved_nw = page.eval_on_selector('#savedImg', 'el => el.complete && el.naturalWidth')
        saved_desc = page.inner_text('.saved-desc')
        saved_share_ok = page.eval_on_selector('#savedShare', 'el => !el.disabled && el.offsetWidth > 0')
        check('저장 완료 미리보기 모달 — data:image/jpeg 미리보기 · 길게 눌러 저장/공유하기 안내',
              saved_open and saved_src.startswith('data:image/jpeg;base64,') and saved_nw == 1080 and '길게 눌러' in saved_desc and '공유하기' in saved_desc and saved_share_ok,
              f"open {saved_open} / src {saved_src} / nw {saved_nw} / share {saved_share_ok}")
        with page.expect_download() as dl2:
            page.click('#savedDownload')
        page.wait_for_timeout(250)
        rpath = os.path.join(SHOTDIR, '_tmp_redl.jpg')
        dl2.value.save_as(rpath)
        check('모달 “기기에 다시 저장” — blob 유지 및 동일 매직 재다운로드',
              dl2.value.suggested_filename == dname and magic_hex(rpath, 3) == 'ffd8ff' and os.path.getsize(rpath) > 50000,
              f"{dl2.value.suggested_filename} / {os.path.getsize(rpath)}")
        close_saved(page)
        page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(250)

        # ───────── 5) 에디션 프레임 6종 ─────────
        open_frame(page, 'edition')
        ed_labels = page.evaluate("""() => Array.from(document.querySelectorAll('#editionGrid button')).map(b => b.innerText.trim())""")
        check('프레임 시트 에디션 탭 — 신문·브로마이드·잡지·카세트·극장 포스터·CD 라벨 6종',
              ed_labels == ['신문', '브로마이드', '잡지', '카세트', '극장 포스터', 'CD 라벨'], ed_labels)
        # 탭/그리드 넘침 확인
        ov = page.evaluate("""() => {
          const sheet = document.getElementById('sheet');
          const bad = [];
          sheet.querySelectorAll('button').forEach(b => { const r = b.getBoundingClientRect(); if (b.closest('.style-strip')) return; if (r.width === 0) return; if (r.right > 391 || r.left < -1) bad.push(b.innerText.trim() + ':' + Math.round(r.right)); });
          sheet.querySelectorAll('.ftab,.edition-grid button').forEach(b => { if (b.scrollWidth > b.clientWidth + 1) bad.push('clip ' + b.innerText.trim()); });
          return {bad, pageW: document.documentElement.scrollWidth};
        }""")
        check('에디션 탭 버튼·그리드 넘침/잘림 0 (스타일 칩 스트립은 가로 스크롤 영역)', len(ov['bad']) == 0 and ov['pageW'] <= 390, ov)

        ed_sigs = {}
        for rid in ['newspaper', 'bromide', 'magazine', 'cassette', 'cinema', 'cd']:
            page.click(f'#editionGrid button[data-ratio="{rid}"]'); page.wait_for_timeout(650)
            ed_sigs[rid] = sig(page)
        check('에디션 6종 모두 렌더링 · 서로 다른 픽셀 (CD는 1:1 · 신문은 3:4)',
              len(set(v['h'] for v in ed_sigs.values())) == 6 and ed_sigs['cd']['w'] == ed_sigs['cd']['hh'] and abs(ed_sigs['newspaper']['w'] / ed_sigs['newspaper']['hh'] - 0.75) < 0.01 and ed_sigs['newspaper']['w'] >= 600,
              {k: (v['h'], v['w'], v['hh']) for k, v in ed_sigs.items()})

        # 신문: 시대 전환 + 대제목 직접 입력
        page.click('#editionGrid button[data-ratio="newspaper"]'); page.wait_for_timeout(450)
        page.click('#newsDecadeSeg button[data-decade="1970"]'); page.wait_for_timeout(550)
        s_news_70 = sig(page)
        page.click('#newsDecadeSeg button[data-decade="1980"]'); page.wait_for_timeout(550)
        s_news_80 = sig(page)
        page.fill('#newsHeadline', '동네 잔치날'); page.wait_for_timeout(550)
        s_news_typed = sig(page)
        check('신문 — 시대 1970년대 → 1980년대 픽셀 변경', s_news_70['h'] != s_news_80['h'] and s_news_70['h'] != ed_sigs['newspaper']['h'], f"{ed_sigs['newspaper']['h']}→{s_news_70['h']}→{s_news_80['h']}")
        check('신문 — 1면 대제목 직접 입력 즉시 반영', s_news_typed['h'] != s_news_80['h'], f"{s_news_80['h']}→{s_news_typed['h']}")
        page.click('#newsDecadeSeg button[data-decade="1990"]'); page.wait_for_timeout(450)
        page.click('#newsPrintSeg button[data-print="color"]'); page.wait_for_timeout(450)
        s_news_90c = sig(page)
        page.click('#newsPrintSeg button[data-print="mono"]'); page.wait_for_timeout(350)
        page.click('#newsDecadeSeg button[data-decade="1980"]'); page.wait_for_timeout(350)
        page.click('#newsHeadlineChips button[data-hl="대박 예고!"]'); page.wait_for_timeout(450)
        check('신문 — 1990년대 컬러 인쇄 · 추천 대제목 반영', s_news_90c['h'] != s_news_typed['h'] and page.input_value('#newsHeadline') == '대박 예고!')
        # 신문 저장(1080×1440)
        close_sheet(page); page.wait_for_timeout(350)
        with page.expect_download() as dl:
            page.click('#shutterBtn')
        page.wait_for_timeout(450)
        npath = os.path.join(SHOTDIR, '_tmp_newspaper.jpg')
        dl.value.save_as(npath)
        try:
            from PIL import Image
            nw, nh = Image.open(npath).size
        except Exception:
            nw, nh = 0, 0
        check('신문 1면 고화질 저장 (1080×1440) + 필름롤', (nw, nh) == (1080, 1440) and int(page.inner_text('#rollCount')) == 2, f"{nw}x{nh} / roll {page.inner_text('#rollCount')}")
        close_saved(page)
        open_frame(page, 'edition')

        # 브로마이드 · 잡지 · 카세트 · 극장 · CD 텍스트/스타일 반영
        page.click('#editionGrid button[data-ratio="bromide"]'); page.wait_for_timeout(500)
        sb0 = sig(page)
        page.click('#bromideStyleSeg button[data-bstyle="cinema"]'); page.wait_for_timeout(500)
        sb1 = sig(page)
        page.fill('#bromideTitle', '우리 동네 스타'); page.wait_for_timeout(500)
        sb2 = sig(page)
        check('브로마이드 — 스타일 전환 · 제목 입력 반영', sb0['h'] != sb1['h'] != sb2['h'] and sb1['h'] != sb2['h'])
        page.click('#bromideStyleSeg button[data-bstyle="teen"]'); page.wait_for_timeout(300)

        page.click('#editionGrid button[data-ratio="magazine"]'); page.wait_for_timeout(500)
        sm0 = sig(page)
        page.click('#magStyleSeg button[data-mstyle="interview"]'); page.wait_for_timeout(500)
        sm1 = sig(page)
        page.fill('#magMasthead', '월간추억'); page.wait_for_timeout(500)
        sm2 = sig(page)
        page.click('#magTitleChips button[data-mt="단독 인터뷰"]'); page.wait_for_timeout(450)
        sm3 = sig(page)
        check('잡지 — 스타일 · 제호 입력 · 추천 특집 제목 반영', len({sm0['h'], sm1['h'], sm2['h'], sm3['h']}) == 4)
        page.click('#magStyleSeg button[data-mstyle="fashion"]'); page.wait_for_timeout(250)
        page.fill('#magMasthead', 'RETRO'); page.fill('#magTitle', '올해의 인물'); page.wait_for_timeout(350)

        page.click('#editionGrid button[data-ratio="cassette"]'); page.wait_for_timeout(500)
        sc0 = sig(page)
        page.fill('#cassetteTitle', '겨울 드라이브'); page.wait_for_timeout(500)
        sc1 = sig(page)
        page.click('#cassetteStyleSeg button[data-cstyle="drive"]'); page.wait_for_timeout(500)
        sc2 = sig(page)
        check('카세트 — 앨범 제목 입력 · 스타일 전환 반영', len({sc0['h'], sc1['h'], sc2['h']}) == 3)
        page.click('#cassetteStyleSeg button[data-cstyle="gayo"]'); page.wait_for_timeout(200)
        page.fill('#cassetteTitle', '우리의 겨울'); page.wait_for_timeout(300)

        page.click('#editionGrid button[data-ratio="cinema"]'); page.wait_for_timeout(500)
        sci0 = sig(page)
        page.fill('#cinemaTitle', '인생극장'); page.wait_for_timeout(500)
        sci1 = sig(page)
        page.fill('#cinemaCopy', '올겨울 최고의 화제작!'); page.wait_for_timeout(450)
        sci2 = sig(page)
        check('극장 포스터 — 영화 제목 · 상영 카피 입력 반영', len({sci0['h'], sci1['h'], sci2['h']}) == 3)
        page.fill('#cinemaTitle', '겨울의 기적'); page.fill('#cinemaCopy', '웃음과 감동의 초대작!'); page.wait_for_timeout(300)

        page.click('#editionGrid button[data-ratio="cd"]'); page.wait_for_timeout(500)
        sd0 = sig(page)
        page.fill('#cdTitle', '추억의 겨울 노래'); page.wait_for_timeout(500)
        sd1 = sig(page)
        page.fill('#cdLine', '2026.12.20 · 우리들의 선곡'); page.wait_for_timeout(450)
        sd2 = sig(page)
        check('CD 라벨 — 앨범 제목 · 한 줄 문구 반영', len({sd0['h'], sd1['h'], sd2['h']}) == 3)
        page.fill('#cdTitle', '겨울 믹스테이프'); page.fill('#cdLine', '2026.12 · 나만의 선곡'); page.wait_for_timeout(300)

        # ───────── 6) 콜라주(분할) ─────────
        page.click('.ftab[data-ftab="collage"]'); page.wait_for_timeout(250)
        n_layouts = page.eval_on_selector_all('.cbtn', 'els => els.length')
        check('분할 탭 — 클래식 레이아웃 15종', n_layouts == 15, n_layouts)
        page.click('.cbtn[data-layout="diag2"]'); page.wait_for_timeout(550)
        s_c_diag = sig(page)
        page.click('.cbtn[data-layout="top2bot1"]'); page.wait_for_timeout(550)
        s_c_t2b1 = sig(page)
        page.click('.cbtn[data-layout="top3bot1"]'); page.wait_for_timeout(550)
        s_c_t3b1 = sig(page)
        check('콜라주 — 사선 2분할 · 상2+하1 · 상3+하1 전환 시 캔버스 픽셀 변경',
              len({s_c_diag['h'], s_c_t2b1['h'], s_c_t3b1['h']}) == 3 and s_c_diag['w'] >= 600 and abs(s_c_diag['w'] / s_c_diag['hh'] - 0.75) < 0.01,
              f"{s_c_diag['h']} / {s_c_t2b1['h']} / {s_c_t3b1['h']}")
        # 사선 2분할 실제 픽셀 좌표 검증(대각선 양쪽 색 다름)
        diag_ok = page.evaluate("""() => {
          const c = document.getElementById('preview'); const x = c.getContext('2d');
          const a = x.getImageData(120, 360, 1, 1).data, b = x.getImageData(420, 360, 1, 1).data;
          return Math.abs(a[0]-b[0]) + Math.abs(a[1]-b[1]) + Math.abs(a[2]-b[2]);
        }""")
        # 테두리 색 · 두께 · 둥글기
        page.click('#borderSwatches button[data-color="#E8D59B"]'); page.wait_for_timeout(500)
        s_c_gold = sig(page)
        page.fill('#gapRange', '18'); page.dispatch_event('#gapRange', 'input'); page.wait_for_timeout(500)
        s_c_gap = sig(page)
        page.fill('#radiusRange', '20'); page.dispatch_event('#radiusRange', 'input'); page.wait_for_timeout(500)
        s_c_rad = sig(page)
        check('콜라주 — 테두리 색(골드) · 두께 · 모서리 둥글기 반영', len({s_c_t3b1['h'], s_c_gold['h'], s_c_gap['h'], s_c_rad['h']}) == 4,
              f"gold {s_c_gold['h']} / gap {s_c_gap['h']} / rad {s_c_rad['h']}")
        # 칸 탭 → 사진 교체
        page.click('#borderSwatches button[data-color="#FFFFFF"]'); page.wait_for_timeout(200)
        page.fill('#gapRange', '8'); page.dispatch_event('#gapRange', 'input')
        page.fill('#radiusRange', '8'); page.dispatch_event('#radiusRange', 'input'); page.wait_for_timeout(350)
        page.click('.cbtn[data-layout="top2bot1"]'); page.wait_for_timeout(500)
        s_c_before = sig(page)
        close_sheet(page)   # 시트가 미리보기를 가리지 않게 닫고 칸을 탭한다
        page.wait_for_timeout(300)
        with page.expect_file_chooser() as fc:
            page.locator('#preview').click(position={'x': 120, 'y': 120})
        fc.value.set_files(SAMPLE_B)
        page.wait_for_timeout(700)
        s_c_after = sig(page)
        check('콜라주 — 칸을 탭하면 앨범 사진으로 교체', s_c_after['h'] != s_c_before['h'], f"{s_c_before['h']}→{s_c_after['h']}")
        # 필터 연동 + 저장
        open_frame(page, 'collage')
        page.click('.cbtn[data-layout="top3bot1"]'); page.wait_for_timeout(450)
        close_sheet(page); page.wait_for_timeout(350)
        s_c_98 = sig(page)
        page.click('.fchip[data-id="bw400"]'); page.wait_for_timeout(450)
        s_c_bw = sig(page)
        with page.expect_download() as dl:
            page.click('#shutterBtn')
        page.wait_for_timeout(450)
        cpath = os.path.join(SHOTDIR, '_tmp_collage.jpg')
        dl.value.save_as(cpath)
        check('콜라주 — 필름 필터 통째로 적용 + 고화질 저장 + 필름롤', s_c_bw['h'] != s_c_98['h'] and int(page.inner_text('#rollCount')) == 3 and os.path.getsize(cpath) > 50000,
              f"roll {page.inner_text('#rollCount')}")
        close_saved(page)
        page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(300)
        # 콜라주 해제 → 기본 3:4
        open_frame(page, 'basic')
        page.click('#ratioGrid button[data-ratio="3:4"]'); page.wait_for_timeout(400)
        close_sheet(page); page.wait_for_timeout(300)
        s_back = sig(page)
        check('일반 3:4로 돌아오면 기본 사진 미리보기 복귀', s_back['h'] != s_c_98['h'] and s_back['w'] >= 600 and abs(s_back['w'] / s_back['hh'] - 0.75) < 0.01, f"{s_back['h']} / {s_back['w']}x{s_back['hh']}")

        # ───────── 7) PRO · 필름롤 · 서비스 워커 ─────────
        page.click('.fchip[data-id="cream"]'); page.wait_for_timeout(300)
        dl_before = len(logs['downloads'])
        with page.expect_download() as dl:
            page.click('#shutterBtn')
        page.wait_for_timeout(900)
        toast1 = page.inner_text('#toast')
        check('PRO 필름 첫 저장 — 맛보기 1회 허용 + 다운로드', '맛보기' in toast1 and len(logs['downloads']) == dl_before + 1, f"{toast1} / {len(logs['downloads'])}")
        close_saved(page)
        page.click('#shutterBtn'); page.wait_for_timeout(500)
        pro_open = not page.eval_on_selector('#proBackdrop', 'el => el.hidden')
        pro_text = page.inner_text('.pro-modal') if pro_open else ''
        check('PRO 두 번째 저장 — 이용권 안내 모달 (월 2,500원 / 평생 소장)', pro_open and '2,500' in pro_text and '평생 소장' in pro_text, 'pro modal')
        page.click('#proLater'); page.wait_for_timeout(250)
        page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(280)
        page.click('#rollBtn'); page.wait_for_timeout(500)
        items = page.eval_on_selector_all('.roll-item', 'els => els.length')
        page.click('.roll-item'); page.wait_for_timeout(400)
        vmeta = page.inner_text('#viewerMeta')
        viewer_ok = page.eval_on_selector('#viewerImg', 'el => el.complete && el.naturalWidth > 0')
        check('필름롤 — 저장본(지운 사진·신문·콜라주·맛보기) 보관 + 뷰어 열림', items == 4 and viewer_ok and ('98 디카' in vmeta or '크림 웨딩' in vmeta), f"items {items} / {vmeta}")
        page.click('#viewerClose'); page.wait_for_timeout(200)
        page.click('#rollClose'); page.wait_for_timeout(200)

        # ───────── 8) PNG 저장 · 저장 파이프라인 (매직 넘버 · 파일명 · 모달) ─────────
        page.click('#formatBtn'); page.wait_for_timeout(150)   # JPG → PNG
        fmt_png = page.inner_text('#formatBtn')
        with page.expect_download() as dl:
            page.click('#shutterBtn')
        page.wait_for_timeout(700)
        ppath = os.path.join(SHOTDIR, '_tmp_save.png')
        dl.value.save_as(ppath)
        pname = dl.value.suggested_filename
        psize, pok = pil_verify(ppath)
        check('PNG 저장 — 파일명 retroon_YYYYMMDD_HHMMSS.png · 매직 89 50 4E 47 · PIL verify · >10KB · 1080×1440',
              fmt_png == 'PNG' and bool(re.match(r'^retroon_\d{8}_\d{6}\.png$', pname)) and magic_hex(ppath, 8) == '89504e470d0a1a0a'
              and pok and psize == (1080, 1440) and os.path.getsize(ppath) > 10000,
              f"{pname} / {magic_hex(ppath)} / {psize} / {os.path.getsize(ppath)}B / verify {pok}")
        check('PNG 저장 완료 모달 — data:image/png 미리보기',
              page.eval_on_selector('#savedImg', 'el => el.src.slice(0, 30)').startswith('data:image/png;base64,')
              and page.eval_on_selector('#savedImg', 'el => el.complete && el.naturalWidth') == 1080,
              page.eval_on_selector('#savedMeta', 'el => el.textContent'))
        close_saved(page)
        page.click('#formatBtn'); page.wait_for_timeout(150)    # PNG → JPG

        # ───────── 9) 타임머신 — PRO AI · 준비 중 티저 (얼굴 합성 없음) ─────────
        page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(400)   # 직전 저장(doSave)이 그레인 타일을 바꿔 둔 미리보기를 한 번 동기화
        s_before_tm = sig(page)
        src_before_tm = page.inner_text('#sourceLabel')
        open_frame(page, 'timemachine'); page.wait_for_timeout(500)
        ftabs = page.evaluate("() => Array.from(document.querySelectorAll('.ftab')).map(b => b.innerText.trim())")
        check('프레임 시트 탭 — 일반 / 에디션 / 분할 / 타임머신', ftabs == ['일반', '에디션', '분할', '타임머신'], ftabs)
        tm_labels = page.evaluate("() => Array.from(document.querySelectorAll('#tmGrid .tm-btn')).map(b => b.innerText.trim())")
        check('타임머신 화보 6종 — 70s·90s 교복(남/여) · 80s 시내버스 · 90s 다방 창가',
              tm_labels == ['70s 남자 교복', '70s 여자 교복', '90s 남자 교복', '90s 여자 교복', '80s 시내버스', '90s 다방 창가'], tm_labels)
        tm_assets = page.evaluate("""async () => {
          const urls = ['uniform_70s_m','uniform_70s_f','uniform_90s_m','uniform_90s_f','bus_80s_window','dabang_90s'].map(n => 'assets/timemachine/' + n + '.jpg');
          const out = {};
          for (const u of urls) out[u] = (await fetch(u)).status;
          return out;
        }""")
        page.wait_for_function("() => { const ims = Array.from(document.querySelectorAll('#tmGrid .tm-btn img')); return ims.length === 6 && ims.every(im => im.complete && im.naturalWidth > 0); }", timeout=15000)
        tm_imgs_ok = page.evaluate("() => Array.from(document.querySelectorAll('#tmGrid .tm-btn img')).filter(im => im.complete && im.naturalWidth > 0).length")
        check('타임머신 화보 6장 HTTP 200 로드 (깨끗한 원본 썸네일 6장 모두 표시)',
              len(tm_assets) == 6 and all(v == 200 for v in tm_assets.values()) and tm_imgs_ok == 6, f"{tm_assets} / imgs {tm_imgs_ok}")
        tm_badge = page.inner_text('#tmBadge').strip()
        tm_badge_box = page.eval_on_selector('#tmBadge', "el => { const r = el.getBoundingClientRect(); return {x: Math.round(r.x), right: Math.round(r.right), y: Math.round(r.y)}; }")
        check('“PRO · 곧 오픈” 배지 — 탭 오른쪽 상단 · 문구 정확',
              tm_badge == 'PRO · 곧 오픈' and tm_badge_box['right'] > 300 and tm_badge_box['x'] > 200, f"'{tm_badge}' / {tm_badge_box}")
        tm_title = page.inner_text('.tm-card-txt strong').strip()
        tm_desc = page.inner_text('.tm-card-txt span').strip()
        check('안내 카드 — “AI 타임머신 · 업데이트 예정” + 서버 AI 준비 중 문구',
              tm_title == 'AI 타임머신 · 업데이트 예정'
              and tm_desc == '내 사진 한 장으로 머리·피부톤·조명까지 그 시절 한 사람처럼 자연스럽게 변신시켜 드릴 예정이에요. (서버 AI 연결 준비 중)',
              f"'{tm_title}' / '{tm_desc}'")
        face_ui = page.evaluate("""() => ({
          ranges: document.querySelectorAll('[data-fgroup="timemachine"] input[type=range]').length,
          ids: ['tmFaceBtn','tmSizeRange','tmYRange','tmXRange','tmOpRange','tmReset','tmFaceStatus'].filter(id => document.getElementById(id)).length,
          upload: Array.from(document.querySelectorAll('[data-fgroup="timemachine"] button')).filter(b => /얼굴/.test(b.innerText)).length,
        })""")
        check('타임머신 탭 — 얼굴 슬라이더·올리기 버튼 0개 (오버레이 UI 완전 제거)',
              face_ui['ranges'] == 0 and face_ui['ids'] == 0 and face_ui['upload'] == 0, face_ui)
        code_clean = page.evaluate("""async () => {
          const t = await (await fetch('js/app.js?v=9')).text();
          return !/FACE_ANCHORS|drawTmFace|drawTmWork|tmFaceBtn|tmSizeRange|tmOpRange|destination-in/.test(t);
        }""")
        check('js/app.js — FACE_ANCHORS·얼굴 페더 오버레이 코드 제거 확인', code_clean, code_clean)
        sheet_vis = page.evaluate("""() => {
          const body = document.querySelector('.sheet-body').getBoundingClientRect();
          const card = document.getElementById('tmCard').getBoundingClientRect();
          const grid = document.getElementById('tmGrid').getBoundingClientRect();
          const badge = document.getElementById('tmBadge').getBoundingClientRect();
          return {fits: card.bottom <= body.bottom + 1 && grid.top >= body.top - 1 && badge.top >= body.top - 1,
                  cardBottom: Math.round(card.bottom), bodyBottom: Math.round(body.bottom)};
        }""")
        check('타임머신 탭 — 배지 · 화보 6장 · 안내 카드가 스크롤 없이 한눈에', sheet_vis['fits'], sheet_vis)
        tm_canvas_same = sig(page)
        check('타임머신 탭을 열어도 메인 사진·프레임 그대로 (흐름 유지)',
              tm_canvas_same['h'] == s_before_tm['h'] and page.inner_text('#sourceLabel') == src_before_tm,
              f"{s_before_tm['h']}→{tm_canvas_same['h']} / {page.inner_text('#sourceLabel')}")
        page.click('#tmCard'); page.wait_for_timeout(250)
        t_card = page.inner_text('#toast').strip()
        card_show = page.eval_on_selector('#toast', 'el => el.classList.contains("show")')
        s_after_card = sig(page)
        check('안내 카드 클릭 — “AI 타임머신은 곧 업데이트됩니다!” 토스트만 · 캔버스 변화 없음',
              card_show and t_card == 'AI 타임머신은 곧 업데이트됩니다!' and s_after_card['h'] == s_before_tm['h'], f"'{t_card}' / show {card_show}")
        page.wait_for_timeout(2800)
        page.click('.tm-btn[data-tm="uniform_70s_m"]'); page.wait_for_timeout(250)
        t_thumb = page.inner_text('#toast').strip()
        s_after_thumb = sig(page)
        check('화보 썸네일 클릭 — 같은 안내 토스트 · 어설픈 얼굴 합성 없음 (캔버스 불변)',
              t_thumb == 'AI 타임머신은 곧 업데이트됩니다!' and s_after_thumb['h'] == s_before_tm['h'] and s_after_thumb['w'] == s_before_tm['w'],
              f"'{t_thumb}' / {s_before_tm['h']}→{s_after_thumb['h']}")
        page.wait_for_timeout(2800)
        ov_tm = page.evaluate("""() => {
          const sheet = document.getElementById('sheet');
          const bad = [];
          sheet.querySelectorAll('button').forEach(b => { const r = b.getBoundingClientRect(); if (r.right > 391 || r.left < -1) bad.push(b.innerText.trim() + ':' + Math.round(r.right)); });
          sheet.querySelectorAll('.ftab,.tm-btn,.tm-card').forEach(b => { if (b.scrollWidth > b.clientWidth + 1) bad.push('clip ' + (b.innerText.trim() || b.id)); });
          return {bad, pageW: document.documentElement.scrollWidth};
        }""")
        check('타임머신 탭 버튼·갤러리·카드 넘침/잘림 0', len(ov_tm['bad']) == 0 and ov_tm['pageW'] <= 390, ov_tm)
        # 일반 탭 복귀 → 3:4 그대로
        open_frame(page, 'basic'); page.wait_for_timeout(200)
        page.click('#ratioGrid button[data-ratio="3:4"]'); page.wait_for_timeout(350)
        close_sheet(page); page.wait_for_timeout(280)
        s_back_tm = sig(page)
        check('타임머신 탭 → 일반 3:4 복귀 — 메인 사진 그대로', s_back_tm['h'] == s_before_tm['h'] and s_back_tm['w'] == s_before_tm['w'] and s_back_tm['w'] >= 600, f"{s_back_tm['h']} / {s_back_tm['w']}x{s_back_tm['hh']}")

        # ───────── 10) 동안 보정 (0~100% 로컬 픽셀 처리) ─────────
        page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(350)
        y_base = sig(page); edge0 = page.evaluate(EDGE_JS)
        page.click('.tool[data-sheet="grade"]'); page.wait_for_timeout(350)
        ylabel = page.inner_text('.youth-ctl label')
        y0txt = page.inner_text('#youthVal')
        check('보정 시트 — 동안 보정 슬라이더(0~100%) 표시',
              ylabel.strip() == '동안 보정' and y0txt.strip() == '0%' and page.eval_on_selector('#youthRange', 'el => el.min + "-" + el.max') == '0-100',
              f"{ylabel} / {y0txt}")
        page.eval_on_selector('#youthRange', "el => { el.value = 0; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(400)
        check('동안 보정 0% — 원본과 완전히 동일', sig(page)['h'] == y_base['h'], f"{sig(page)['h']} vs {y_base['h']}")
        page.eval_on_selector('#youthRange', "el => { el.value = 70; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(800)
        y70 = sig(page); edge70 = page.evaluate(EDGE_JS)
        check('동안 보정 0% → 70% — 캔버스 픽셀 실제 변경 + 화사한 밝아짐',
              y70['h'] != y_base['h'] and y70['mean'] >= y_base['mean'] + 8, f"hash {y_base['h']}→{y70['h']} / mean {y_base['mean']}→{y70['mean']}")
        check('에지 보존 — 전체가 흐려지지 않음(윤곽 에지 강도 유지)', edge70 >= edge0 * 0.80, f"edge {edge0}→{edge70}")
        page.eval_on_selector('#youthRange', "el => { el.value = 100; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(900)
        y100 = sig(page)
        check('동안 보정 100% — 70%보다 한층 더 화사', y100['h'] != y70['h'] and y100['mean'] > y70['mean'], f"mean 70% {y70['mean']} → 100% {y100['mean']}")
        # 저장본 반영: 0% 저장 vs 70% 저장 밝기 비교
        page.eval_on_selector('#youthRange', "el => { el.value = 0; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(420)
        close_sheet(page); page.wait_for_timeout(220)
        with page.expect_download() as dl:
            page.click('#shutterBtn')
        page.wait_for_timeout(700)
        fy0 = os.path.join(SHOTDIR, '_tmp_y0.jpg'); dl.value.save_as(fy0); close_saved(page)
        page.click('.tool[data-sheet="grade"]'); page.wait_for_timeout(300)
        page.eval_on_selector('#youthRange', "el => { el.value = 70; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(800)
        close_sheet(page); page.wait_for_timeout(220)
        with page.expect_download() as dl:
            page.click('#shutterBtn')
        page.wait_for_timeout(800)
        fy70 = os.path.join(SHOTDIR, '_tmp_y70.jpg'); dl.value.save_as(fy70); close_saved(page)
        m0 = pil_mean(fy0); m70 = pil_mean(fy70)
        check('동안 보정 70% — 저장본(JPG 1080×1440)에도 화사함·톤업 그대로 반영',
              os.path.getsize(fy70) > 10000 and magic_hex(fy70, 3) == 'ffd8ff' and (sum(m70) / 3 >= sum(m0) / 3 + 8),
              f"mean0 {round(sum(m0)/3, 1)} → mean70 {round(sum(m70)/3, 1)}")
        page.click('.tool[data-sheet="grade"]'); page.wait_for_timeout(300)
        page.click('#resetGrade'); page.wait_for_timeout(450)
        check('보정 초기화 — 동안 보정도 0%로 함께 초기화',
              page.eval_on_selector('#youthVal', 'el => el.textContent').strip() == '0%' and page.eval_on_selector('#youthRange', 'el => el.value') == '0',
              page.eval_on_selector('#youthVal', 'el => el.textContent'))
        close_sheet(page)

        # ───────── 11) v6: 에디션 6종 × 스타일 5종 = 30종 ─────────
        open_frame(page, 'edition')
        style_specs = [
            ('newspaper', 'nstyle', ['정통 조간', '스포츠·연예 특종', '긴급 호외 특보', '90s 컬러 주말판', '복고 타블로이드'], ['classic', 'sports', 'extra', 'weekend', 'tabloid']),
            ('bromide', 'bstyle', ['90s 하이틴', '80s 아이돌', '청춘 영화', '콘서트 기념', '흑백 화보'], ['teen', 'idol', 'cinema', 'concert', 'mono']),
            ('magazine', 'mstyle', ['패션 모던', '인물 인터뷰', '시네마 룩', '스트릿 매거진', '여행 에세이'], ['fashion', 'interview', 'cinema', 'street', 'travel']),
            ('cassette', 'cstyle', ['90s 가요', '밤 드라이브', '인디 테이프', '네온 시티팝', '크림 발라드'], ['gayo', 'drive', 'indie', 'citypop', 'ballad']),
            ('cinema', 'fstyle', ['대개봉 클래식', '청춘 멜로', '누아르 스릴러', '액션 블록버스터', '독립영화제'], ['classic', 'romance', 'noir', 'action', 'indie']),
            ('cd', 'dstyle', ['겨울 믹스테이프', 'Y2K 홀로그램', '투명 크리스탈', '흑백 데모CD', '골드 베스트'], ['winter', 'holo', 'crystal', 'mono', 'gold']),
        ]
        all_hashes = {}
        labels_ok = True; strip_ok = True; style_detail = {}
        for rid, dk, labels, keys in style_specs:
            page.click(f'#editionGrid button[data-ratio="{rid}"]'); page.wait_for_timeout(420)
            got = page.evaluate(f"() => Array.from(document.querySelectorAll('[data-{dk}]')).map(b => b.innerText.trim())")
            if got != labels: labels_ok = False; style_detail[rid] = got
            sc = page.evaluate(f"() => {{ const s = document.querySelector('[data-{dk}]').parentElement; const cs = getComputedStyle(s); const r = s.getBoundingClientRect(); return {{n: s.querySelectorAll('button').length, ox: cs.overflowX, sw: s.scrollWidth, cw: s.clientWidth, right: Math.round(r.right)}}; }}")
            if sc['n'] != 5 or sc['ox'] not in ('auto', 'scroll') or sc['right'] > 391: strip_ok = False; style_detail['strip_' + rid] = sc
            for st in keys:
                page.click(f'[data-{dk}="{st}"]'); page.wait_for_timeout(360)
                all_hashes[(rid, st)] = sig(page)['h']
        check('에디션 6종 각각 스타일 칩 5종 라벨 정확 · 가로 스크롤 스트립 5칩', labels_ok and strip_ok, style_detail or 'ok')
        check('에디션 6×5=30종 스타일 모두 렌더링 · 서로 다른 픽셀 결과 30/30', len(set(all_hashes.values())) == 30, f"unique {len(set(all_hashes.values()))}/30")
        page.click('#editionGrid button[data-ratio="newspaper"]'); page.wait_for_timeout(350)
        page.click('[data-nstyle="sports"]'); page.wait_for_timeout(450)
        s_sports = sig(page)
        dec_hidden = page.eval_on_selector('#newsDecadeCtl', 'el => el.hidden')
        page.fill('#newsHeadline', '내가 쓴 제목'); page.wait_for_timeout(450)
        page.click('[data-nstyle="extra"]'); page.wait_for_timeout(500)
        s_extra = sig(page)
        custom_kept = page.input_value('#newsHeadline') == '내가 쓴 제목'
        page.click('[data-nstyle="classic"]'); page.wait_for_timeout(350)
        dec_back = not page.eval_on_selector('#newsDecadeCtl', 'el => el.hidden')
        check('신문 스타일 — 시대/인쇄 조정은 정통 조간에서만 표시 · 다른 스타일 클릭 시 픽셀 변경', dec_hidden and dec_back and s_sports['h'] != s_extra['h'], f"hidden {dec_hidden}/{dec_back}")
        check('스타일 전환 시 직접 입력한 문구 보존', custom_kept, page.input_value('#newsHeadline'))
        page.fill('#newsHeadline', '드디어 해냈다!'); page.wait_for_timeout(250)
        page.click('[data-nstyle="tabloid"]'); page.wait_for_timeout(450)
        preset_changed = page.input_value('#newsHeadline') != '드디어 해냈다!'
        page.click('[data-nstyle="classic"]'); page.wait_for_timeout(400)
        check('신문 스타일 전환 — 기본 프리셋 문구가 스타일에 맞게 자동 변경', preset_changed and page.input_value('#newsHeadline') == '드디어 해냈다!', page.input_value('#newsHeadline'))
        close_sheet(page); page.wait_for_timeout(250)
        # 일반 3:4 프레임으로 복귀(필름 효과·톡톡 보정은 일반 프레임에서 동작)
        open_frame(page, 'basic'); page.wait_for_timeout(200)
        page.click('#ratioGrid button[data-ratio="3:4"]'); page.wait_for_timeout(420)
        close_sheet(page); page.wait_for_timeout(280)

        # ───────── 12) v6: 리얼 35mm 그레인 · 할레이션 · 빛샘 4패턴 ─────────
        page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(300)
        page.click('.tool[data-sheet="fx"]'); page.wait_for_timeout(350)
        leak_labels = page.eval_on_selector_all('#leakSeg button', 'els => els.map(e => e.innerText.trim())')
        check('빛샘 6버튼 — 없음·좌·우·상단·대각선·랜덤', leak_labels == ['없음', '왼쪽', '오른쪽', '상단', '대각선', '랜덤'], leak_labels)
        hal_default = page.evaluate("() => ({v: document.getElementById('halationRange').value, txt: document.getElementById('halationVal').innerText.trim(), range: document.getElementById('halationRange').min + '-' + document.getElementById('halationRange').max})")
        check('할레이션 슬라이더(0~100%) 표시 · 기본 0% (선택형 — 필요할 때만 켜기)', hal_default['txt'] == hal_default['v'] + '%' and int(hal_default['v']) == 0 and hal_default['range'] == '0-100', hal_default)
        page.eval_on_selector('#halationRange', "el => { el.value = 0; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(320)
        h0 = sig(page)
        page.evaluate("""() => { const c = document.getElementById('preview'); const x = c.getContext('2d'); window.__h0 = x.getImageData(0,0,c.width,c.height).data.slice(); }""")
        page.eval_on_selector('#halationRange', "el => { el.value = 100; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(420)
        h100 = sig(page)
        hal = page.evaluate("""() => { const c = document.getElementById('preview'); const x = c.getContext('2d'); const d = x.getImageData(0,0,c.width,c.height).data; const h0 = window.__h0; let r0=0,g0=0,b0=0,r1=0,g1=0,b1=0,n=0; for (let i=0;i<d.length;i+=4){ const lum = h0[i]*0.299+h0[i+1]*0.587+h0[i+2]*0.114; if (lum > 120 && lum < 210){ r0+=h0[i]; g0+=h0[i+1]; b0+=h0[i+2]; r1+=d[i]; g1+=d[i+1]; b1+=d[i+2]; n++; } } return {n, redLift: +(((r1-b1)-(r0-b0))/n).toFixed(2), meanLift: +((r1+g1+b1)-(r0+g0+b0))/(3*n)}; }""")
        check('할레이션 0→100 — 픽셀 변경 + 하이라이트 주변 붉은·주황빛 번짐', h0['h'] != h100['h'] and hal['n'] > 500 and hal['redLift'] > 4, hal)
        page.eval_on_selector('#halationRange', "el => { el.value = 0; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(320)
        def top_mean():
            return page.evaluate("""() => { const c=document.getElementById('preview'); const x=c.getContext('2d'); const d=x.getImageData(0,0,c.width,Math.floor(c.height*0.2)).data; let s=0; for(let i=0;i<d.length;i+=4) s+=d[i]+d[i+1]+d[i+2]; return Math.round(s/(d.length/4)/3); }""")
        top0 = top_mean()
        page.click('#leakSeg button[data-leak="top"]'); page.wait_for_timeout(360)
        top1 = top_mean(); s_top = sig(page)
        page.click('#leakSeg button[data-leak="diag"]'); page.wait_for_timeout(360)
        s_diag = sig(page)
        page.click('#leakSeg button[data-leak="none"]'); page.wait_for_timeout(300)
        seen = set()
        for _ in range(8):
            page.click('#leakSeg button[data-leak="random"]'); page.wait_for_timeout(260)
            seen.add(sig(page)['h'])
        check('빛샘 상단 — 상단 밝아짐 · 대각선 패턴 픽셀 변경 · 랜덤은 누를 때마다 다른 빛샘', top1 > top0 + 6 and s_diag['h'] != s_top['h'] and s_diag['h'] != h0['h'] and len(seen) >= 3, f"top {top0}→{top1} / diag {s_diag['h']} / random unique {len(seen)}")
        page.click('#leakSeg button[data-leak="none"]'); page.wait_for_timeout(260)
        page.eval_on_selector('#grainRange', "el => { el.value = 0; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(320)
        page.evaluate("""() => { const c = document.getElementById('preview'); const x = c.getContext('2d'); window.__g0 = x.getImageData(0,0,c.width,c.height).data.slice(); }""")
        page.eval_on_selector('#grainRange', "el => { el.value = 100; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(450)
        gr = page.evaluate("""() => { const c = document.getElementById('preview'); const x = c.getContext('2d'); const d = x.getImageData(0,0,c.width,c.height).data; const g0 = window.__g0; let dk=0,dn=0,br=0,bn=0; for (let i=0;i<d.length;i+=4){ const lum = g0[i]*0.299+g0[i+1]*0.587+g0[i+2]*0.114; const df = Math.abs((d[i]+d[i+1]+d[i+2])-(g0[i]+g0[i+1]+g0[i+2]))/3; if (lum<80){ dk+=df; dn++; } else if (lum>190){ br+=df; bn++; } } return {dark: +(dk/Math.max(1,dn)).toFixed(2), bright: +(br/Math.max(1,bn)).toFixed(2), dn, bn}; }""")
        check('v5 필름 그레인 — 0→100 슬라이더로 부드러운 오버레이 입자 강도 조절(어두운·밝은 영역 고르게)', gr['dn'] > 500 and gr['bn'] > 500 and gr['dark'] > 3 and gr['bright'] > 3 and abs(gr['dark'] - gr['bright']) < gr['dark'] * 0.4, gr)
        page.eval_on_selector('#grainRange', "el => { el.value = 44; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(260)
        close_sheet(page); page.wait_for_timeout(260)

        # ───────── 13) v6: 쫀득한 셔터 손맛 (기계식 블랙아웃 + 진동) ─────────
        page.evaluate("() => { window.__vib = []; navigator.vibrate = (p) => { window.__vib.push(p); return true; }; window.__flashLog = []; const fl = document.getElementById('flash'); new MutationObserver(() => window.__flashLog.push(fl.className)).observe(fl, {attributes: true, attributeFilter: ['class']}); }")
        with page.expect_download() as dl:
            page.click('#shutterBtn')
        page.wait_for_timeout(650)
        vib = page.evaluate("() => window.__vib"); flog = page.evaluate("() => window.__flashLog")
        close_saved(page)
        check('셔터 클릭 — 기계식 블랙아웃 + navigator.vibrate(25) 진동', any('shutter-black' in c for c in flog) and 25 in vib, f"flash {flog[:5]} / vib {vib}")

        # ───────── 14) v6: 편집 화면 핀치 줌 (1×~3×) ─────────
        page.click('.tool[data-sheet="grade"]'); page.wait_for_timeout(350)
        zb = page.evaluate("() => ({hidden: document.getElementById('vfZoom').hidden, labels: Array.from(document.querySelectorAll('#vfZoom button')).map(b => b.innerText.trim())})")
        check('보정 시트(편집) — 1×/2×/3× 배율 버튼 표시', (not zb['hidden']) and zb['labels'] == ['1×', '2×', '3×'], zb)
        base_rect = page.eval_on_selector('#preview', 'el => { const r = el.getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height)}; }')
        page.click('#vfZoom button[data-zoom="2"]'); page.wait_for_timeout(200)
        z2 = page.evaluate("() => { const p = document.getElementById('preview'); const r = p.getBoundingClientRect(); return {tf: p.style.transform, w: Math.round(r.width), h: Math.round(r.height)}; }")
        check('2× 버튼 — 미리보기 캔버스가 2배 확대', 'scale(2' in z2['tf'] and z2['w'] == base_rect['w'] * 2, f"{base_rect} → {z2}")
        vfr = page.eval_on_selector('#vf', 'el => { const r = el.getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; }')
        cx, cy = vfr['x'] + vfr['w'] / 2, vfr['y'] + vfr['h'] * 0.3
        page.mouse.move(cx, cy); page.mouse.down(); page.mouse.move(cx + 40, cy + 10, steps=6); page.mouse.up(); page.wait_for_timeout(200)
        pan_tf = page.evaluate("() => document.getElementById('preview').style.transform")
        check('확대 상태에서 한 손가락 드래그 — 이동(팬) 반영됨', 'translate' in pan_tf and 'scale(2' in pan_tf and pan_tf != z2['tf'], pan_tf)
        page.evaluate("""() => { const p = document.getElementById('preview'); const r = document.getElementById('vf').getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height * 0.3;
          const ev = (t, id, x, y) => p.dispatchEvent(new PointerEvent(t, {bubbles:true, cancelable:true, pointerId:id, clientX:x, clientY:y, pointerType:'touch', isPrimary:id===11}));
          ev('pointerdown', 11, cx - 50, cy); ev('pointerdown', 12, cx + 50, cy); ev('pointermove', 11, cx - 100, cy); ev('pointermove', 12, cx + 100, cy); ev('pointerup', 11, cx - 100, cy); ev('pointerup', 12, cx + 100, cy); }""")
        page.wait_for_timeout(200)
        pinch_tf = page.evaluate("() => document.getElementById('preview').style.transform")
        check('핀치 줌(두 손가락) — 확대 배율이 최대 3×로 변경', 'scale(3' in pinch_tf and pinch_tf != pan_tf, pinch_tf)
        page.click('#vfZoom button[data-zoom="1"]'); page.wait_for_timeout(180)
        check('1× 버튼 — 확대·이동 초기화', page.evaluate("() => document.getElementById('preview').style.transform") == '', page.evaluate("() => document.getElementById('preview').style.transform"))
        close_sheet(page); page.wait_for_timeout(260)

        # ───────── 15) v8: 사진 화질 — 처음 버전(v1~v5) 필터·그레인 복원 + 소스 정리 확인 ─────────
        page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(340)
        d98info = page.evaluate("""() => ({
          grain: +document.getElementById('grainRange').value,
          halation: +document.getElementById('halationRange').value,
          leak: document.querySelector('#leakSeg button.is-active').dataset.leak,
          bloom: +document.getElementById('bloomRange').value,
          vignette: +document.getElementById('vignetteRange').value,
          pw: preview.width, ph: preview.height, dpr: devicePixelRatio,
        })""")
        check('v8 기본 필터(98 디카) — v5 수치 복원 · 할레이션 기본 0 · 빛샘 기본 OFF · 프리뷰 DPR 반영(≥600px)',
              d98info['grain'] == 44 and d98info['halation'] == 0 and d98info['leak'] == 'none' and d98info['bloom'] == 26 and d98info['vignette'] == 30 and d98info['pw'] >= 600 and d98info['dpr'] >= 1,
              d98info)
        src_clean = page.evaluate("""async () => {
          const out = {};
          for (const u of ['index.html', 'js/app.js?v=9', 'css/app.css?v=9', 'sw.js']) {
            const t = await (await fetch(u)).text();
            out[u] = {
              legacyEraser: /inpaintMask|rasterizeEraseMask|applyErase|undoErase|eraseMask|brushRange|eraseApply|drawMaskOverlay|is-erasing|[.]strokes/.test(t),
              tapGlow: /tapGlow|spawnPuff|puffLayer|tapStroke|applyTapPuffAt|tapGlowSheet|tapGlowEntry|Tap Glow|ポンポン|톡톡|puff/i.test(t),
            };
          }
          return out;
        }""")
        check('v8 소스 정리 — 로컬 지우개·인페인팅 0건 · 톡톡 보정(Tap Glow/ポンポン) 0건',
              all(not v['legacyEraser'] and not v['tapGlow'] for v in src_clean.values()), src_clean)

        # ───────── 16) v6: AI 만화·웹툰 변환 부록 티저 (PRO · 곧 오픈) ─────────
        s_before_c = sig(page)
        open_frame(page, 'timemachine'); page.wait_for_timeout(500)
        page.wait_for_function("() => { const ims = Array.from(document.querySelectorAll('#tmGrid .tm-btn img')); return ims.length === 6 && ims.every(im => im.complete && im.naturalWidth > 0); }", timeout=15000)
        page.wait_for_timeout(350)
        cinfo = page.evaluate("""() => { const body = document.querySelector('.sheet-body'); const br = body.getBoundingClientRect(); const tc = document.getElementById('tmCard').getBoundingClientRect(); const cc = document.getElementById('comicCard').getBoundingClientRect(); return {badge: document.getElementById('comicBadge').innerText.trim(), title: document.getElementById('comicTitle').innerText.trim(), desc: document.querySelector('.comic-card .tm-card-txt span').innerText.trim(), tmBottom: Math.round(tc.bottom), ccBottom: Math.round(cc.bottom), bodyBottom: Math.round(br.bottom), inTm: !!document.querySelector('[data-fgroup="timemachine"] #comicCard'), scrolls: body.scrollHeight > body.clientHeight + 1}; }""")
        check('타임머신 탭 아래 AI 만화·웹툰 부록 — “청춘 웹툰 · 감성 일러스트풍” + “PRO · 곧 오픈”', cinfo['inTm'] and cinfo['badge'] == 'PRO · 곧 오픈' and cinfo['title'] == '청춘 웹툰 · 감성 일러스트풍' and '서버 AI' in cinfo['desc'], cinfo)
        check('타임머신 + AI 만화 카드 — 스크롤 없이 한눈에 들어옴', cinfo['tmBottom'] <= cinfo['bodyBottom'] + 1 and cinfo['ccBottom'] <= cinfo['bodyBottom'] + 1 and not cinfo['scrolls'], cinfo)
        page.click('#comicCard'); page.wait_for_timeout(220)
        ctoast = page.inner_text('#toast').strip(); cshow = page.eval_on_selector('#toast', 'el => el.classList.contains("show")')
        s_after_c = sig(page)
        check('AI 만화 카드 클릭 — “AI 만화 변환은 곧 업데이트됩니다!” 토스트만 · 캔버스 변화 없음', cshow and ctoast == 'AI 만화 변환은 곧 업데이트됩니다!' and s_after_c['h'] == s_before_c['h'], f"'{ctoast}' / {s_before_c['h']}→{s_after_c['h']}")
        forbidden = page.evaluate("""async () => { const out = {}; const bad = /스즈메|디즈니|지브리|Suzume|Disney|Ghibli/i; const bad2 = /피클|Pickle|ピクル/i; for (const u of ['index.html', 'js/app.js?v=9', 'css/app.css?v=9', 'sw.js']) { const t = await (await fetch(u)).text(); out[u] = {trademark: bad.test(t), pickle: bad2.test(t)}; } return out; }""")
        check('금지어 0 — 실제 작품·회사 상표(스즈메·디즈니·지브리 등) · 피클 문구 없음', all(not v['trademark'] and not v['pickle'] for v in forbidden.values()), forbidden)
        close_sheet(page); page.wait_for_timeout(250)

        # ───────── 17) v7~v8: 워터마크 3종 (서명 · 로고 각인 · 위치 QR) ─────────
        ctx.grant_permissions(['geolocation'])
        ctx.set_geolocation({'latitude': 35.1905, 'longitude': 126.824})
        page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(300)
        page.click('.tool[data-sheet="stamp"]'); page.wait_for_timeout(420)
        wm_labels = page.evaluate("""() => ({
          head: document.querySelector('.wm-head-title').innerText.trim(),
          sigTitle: document.querySelector('#wmSigCard .wm-card-title').innerText.trim(),
          logoTitle: document.querySelector('#wmLogoCard .wm-card-title').innerText.trim(),
          logoOff: document.querySelector('#wmLogoCard .wm-switch-lbl').innerText.trim(),
          qrTitle: document.querySelector('#wmQrCard .wm-card-title').innerText.trim(),
          notice: document.querySelector('#qrNotice span').innerText.trim(),
          gps: document.querySelector('#qrGpsBtn span').innerText.trim(),
          styles: Array.from(document.querySelectorAll('#sigStyleSeg button')).map(b => b.innerText.trim()),
          poss: Array.from(document.querySelectorAll('#sigPosSeg button')).map(b => b.innerText.trim()),
          maps: Array.from(document.querySelectorAll('#qrMapSeg button')).map(b => b.innerText.trim()),
          mapActive: document.querySelector('#qrMapSeg button.is-active').dataset.map,
          sigMax: document.getElementById('sigInput').maxLength,
          wm: JSON.parse(preview.dataset.wm),
          logo: preview.dataset.logo, qr: preview.dataset.qrOn, sig: preview.dataset.sigCorner,
          sigAria: document.getElementById('sigToggle').getAttribute('aria-checked'),
          qrAria: document.getElementById('qrToggle').getAttribute('aria-checked'),
          logoAria: document.getElementById('logoOffToggle').getAttribute('aria-checked'),
        })""")
        check('v7 워터마크 섹션 — 서명 · 로고 각인 · 위치 QR 3종 카드 · 칩 라벨(스타일 3·위치 4·지도 3) · 최대 24자',
              wm_labels['head'] == '워터마크' and wm_labels['sigTitle'] == '나만의 서명' and wm_labels['logoTitle'] == '앱 로고 각인'
              and wm_labels['logoOff'] == '로고 각인 끄기' and wm_labels['qrTitle'] == '위치 QR 워터마크'
              and wm_labels['styles'] == ['타자기체', '손글씨', '오렌지 도장'] and wm_labels['poss'] == ['좌하', '우하', '좌상', '우상']
              and wm_labels['maps'] == ['구글맵', '카카오맵', '네이버지도'] and wm_labels['mapActive'] == 'google' and wm_labels['sigMax'] == 24, wm_labels)
        check('v7 기본 상태 — 로고 각인 ON · 서명 OFF · 위치 QR OFF + 안내 문구 정확',
              wm_labels['notice'] == '기본은 꺼져 있어요. 카페·여행지에서만 켜 주세요.'
              and wm_labels['sigAria'] == 'false' and wm_labels['qrAria'] == 'false' and wm_labels['logoAria'] == 'false'
              and wm_labels['logo'] == 'on' and wm_labels['qr'] == 'off' and wm_labels['sig'] == ''
              and wm_labels['wm'] == {'stamp': 'br', 'sig': '', 'qr': '', 'logo': 'bl'}, wm_labels)
        wm_ov = page.evaluate("""() => {
          const sheet = document.getElementById('sheet'); const bad = [];
          sheet.querySelectorAll('button, input, label').forEach(b => {
            const r = b.getBoundingClientRect(); if (r.width === 0 || r.height === 0) return;
            if (b.closest('.style-strip')) return;
            if (r.right > 391 || r.left < -1) bad.push((b.id || b.innerText.trim() || b.tagName) + ':' + Math.round(r.left) + '..' + Math.round(r.right));
            if (b.scrollWidth > b.clientWidth + 1) bad.push('clip ' + (b.id || b.innerText.trim()));
          });
          return {bad, pageW: document.documentElement.scrollWidth};
        }""")
        check('v7 워터마크 시트 — 버튼·입력칸 넘침/잘림 0 · 390px 가로 넘침 0', len(wm_ov['bad']) == 0 and wm_ov['pageW'] <= 390, wm_ov)

        # ② 앱 로고 각인(기본 ON) — 저장본 반영 + 끄기(PRO 맛보기 1장) + PRO 모달
        check('v7 앱 로고 각인 기본 ON — 날짜 스탬프(우하)와 겹치지 않게 좌하에 자동 배치 · 맛보기 안내',
              wm_labels['wm']['logo'] == 'bl' and wm_labels['wm']['stamp'] == 'br' and '맛보기' in page.inner_text('#logoTryNote'), page.inner_text('#logoTryNote'))
        close_sheet(page); page.wait_for_timeout(320)
        with page.expect_download() as dl:
            page.click('#shutterBtn')
        page.wait_for_timeout(750)
        logo_on_path = os.path.join(SHOTDIR, '_tmp_v7_logo_on.jpg'); dl.value.save_as(logo_on_path)
        close_saved(page); page.wait_for_timeout(220)
        page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(330)   # 저장 후 그레인 타일 동기화
        s_before_off = sig(page)
        page.click('.tool[data-sheet="stamp"]'); page.wait_for_timeout(350)
        page.click('#logoOffToggle'); page.wait_for_timeout(420)
        off_info = page.evaluate("() => ({aria: document.getElementById('logoOffToggle').getAttribute('aria-checked'), logo: preview.dataset.logo, toast: document.getElementById('toast').innerText, wm: JSON.parse(preview.dataset.wm)})")
        s_after_off = sig(page)
        check('v7 “로고 각인 끄기” 토글 — PRO 맛보기로 이번 한 장 끄기 · 미리보기 즉시 반영',
              off_info['aria'] == 'true' and off_info['logo'] == 'off' and '맛보기' in off_info['toast'] and off_info['wm']['logo'] == ''
              and s_after_off['h'] != s_before_off['h'], f"{off_info} / hash {s_before_off['h']}→{s_after_off['h']}")
        close_sheet(page); page.wait_for_timeout(320)
        with page.expect_download() as dl:
            page.click('#shutterBtn')
        page.wait_for_timeout(850)
        logo_off_path = os.path.join(SHOTDIR, '_tmp_v7_logo_off.jpg'); dl.value.save_as(logo_off_path)
        t_logo_off = page.inner_text('#toast').strip()
        after_off_save = page.evaluate("() => ({logo: preview.dataset.logo, aria: document.getElementById('logoOffToggle').getAttribute('aria-checked'), note: document.getElementById('logoTryNote').innerText.trim(), stored: localStorage.getItem('retroon_pro_logo_v1')})")
        diff_logo = region_diff(logo_on_path, logo_off_path, (40, 1335, 250, 1385))
        diff_ctrl = region_diff(logo_on_path, logo_off_path, (40, 800, 250, 850))
        check('v7 로고 각인 끄기 저장본 — 좌하 로고 영역 픽셀 차이(대조군 대비 뚜렷) · 맛보기 저장 안내 · 소진 후 자동 복귀',
              diff_logo > 12 and diff_logo > diff_ctrl * 1.6 and '로고 각인 끄기 맛보기' in t_logo_off
              and after_off_save['logo'] == 'on' and after_off_save['aria'] == 'false' and after_off_save['stored'] == '1' and '썼어요' in after_off_save['note'],
              f"logo box diff {round(diff_logo,1)} vs control {round(diff_ctrl,1)} / toast '{t_logo_off}' / {after_off_save}")
        check('v7 로고 끄기 맛보기 저장 — 일반 저장 토스트 대신 전용 맛보기 안내 토스트', '저장 완료' in t_logo_off, t_logo_off)
        close_saved(page); page.wait_for_timeout(240)
        page.click('.tool[data-sheet="stamp"]'); page.wait_for_timeout(350)
        page.click('#logoOffToggle'); page.wait_for_timeout(460)
        pro_info = page.evaluate("""() => ({open: !document.getElementById('proBackdrop').hidden, text: document.querySelector('.pro-modal').innerText,
          aria: document.getElementById('logoOffToggle').getAttribute('aria-checked'), logo: preview.dataset.logo,
          logoNoteHidden: document.getElementById('proLogoNote').hidden, tryHidden: document.getElementById('proTryNote').hidden})""")
        check('v7 로고 끄기 맛보기 소진 후 — PRO 안내 모달(로고 각인 끄기 혜택 · 월 2,500원) · 로고 각인은 ON 유지',
              pro_info['open'] and '로고 각인 끄기' in pro_info['text'] and '2,500' in pro_info['text'] and '로고 각인 끄기부터' in pro_info['text']
              and pro_info['aria'] == 'false' and pro_info['logo'] == 'on' and not pro_info['logoNoteHidden'] and pro_info['tryHidden'],
              {k: v for k, v in pro_info.items() if k != 'text'})
        page.click('#proLater'); page.wait_for_timeout(260)

        # ① 나만의 서명 워터마크 — 기본 OFF · 입력 시 자동 ON · 스타일 3종 · 위치 4곳 · 크기/투명도 · localStorage
        s_pre_sig = sig(page)
        page.fill('#sigInput', '@giyeong'); page.wait_for_timeout(400)
        sig_info = page.evaluate("() => ({on: document.getElementById('sigToggle').getAttribute('aria-checked'), text: document.getElementById('sigInput').value, count: document.getElementById('sigCount').innerText, style: preview.dataset.sigStyle, corner: preview.dataset.sigCorner, wm: JSON.parse(preview.dataset.wm)})")
        s_after_sig = sig(page)
        check('v7 서명 워터마크 — 입력하면 자동 ON · 타자기체 기본 · 좌하 배치 · 로고는 좌상으로 자동 분리',
              sig_info['on'] == 'true' and sig_info['text'] == '@giyeong' and sig_info['count'] == '8/24' and sig_info['style'] == 'typewriter'
              and sig_info['corner'] == 'bl' and sig_info['wm']['logo'] == 'tl' and sig_info['wm']['stamp'] == 'br'
              and s_after_sig['h'] != s_pre_sig['h'], f"{sig_info} / hash {s_pre_sig['h']}→{s_after_sig['h']}")
        style_hashes = {}
        for st in ['typewriter', 'script', 'stamp']:
            page.click(f'#sigStyleSeg button[data-style="{st}"]'); page.wait_for_timeout(330)
            style_hashes[st] = (sig(page)['h'], page.evaluate("() => preview.dataset.sigStyle"))
        check('v7 서명 스타일 3종(타자기체·손글씨·오렌지 도장) — 각각 다른 픽셀 · 스타일 반영',
              len({v[0] for v in style_hashes.values()}) == 3 and [v[1] for v in style_hashes.values()] == ['typewriter', 'script', 'stamp'], style_hashes)
        page.click('#sigStyleSeg button[data-style="typewriter"]'); page.wait_for_timeout(280)
        pos_hashes = {}
        for ps in ['bl', 'br', 'tl', 'tr']:
            page.click(f'#sigPosSeg button[data-pos="{ps}"]'); page.wait_for_timeout(300)
            pos_hashes[ps] = (sig(page)['h'], page.evaluate("() => preview.dataset.sigCorner"))
        page.click('#sigPosSeg button[data-pos="br"]'); page.wait_for_timeout(330)
        overlap_br = page.evaluate("""() => { const r = JSON.parse(preview.dataset.wmRects); const a = r.sig, b = r.stamp; if (!a || !b) return 0;
          const x = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]));
          const y = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1])); return x * y; }""")
        check('v7 서명 위치 4곳(좌하·우하·좌상·우상) — 모두 다른 픽셀 · 우하는 날짜 스탬프 위로 자동 분리(겹침 0)',
              len({v[0] for v in pos_hashes.values()}) == 4 and [v[1] for v in pos_hashes.values()] == ['bl', 'br', 'tl', 'tr'] and overlap_br == 0,
              f"{pos_hashes} / overlap_br {overlap_br}")
        page.click('#sigPosSeg button[data-pos="bl"]'); page.wait_for_timeout(280)
        page.eval_on_selector('#sigSizeRange', "el => { el.value = 150; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(320)
        s_size_big = sig(page)['h']
        page.eval_on_selector('#sigSizeRange', "el => { el.value = 60; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(320)
        s_size_small = sig(page)['h']
        page.eval_on_selector('#sigSizeRange', "el => { el.value = 100; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(260)
        page.eval_on_selector('#sigOpacityRange', "el => { el.value = 100; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(300)
        s_op_big = sig(page)['h']
        page.eval_on_selector('#sigOpacityRange', "el => { el.value = 30; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(300)
        s_op_small = sig(page)['h']
        page.eval_on_selector('#sigOpacityRange', "el => { el.value = 85; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(260)
        check('v7 서명 크기·투명도 슬라이더 — 값에 따라 픽셀 반영 · 퍼센트 표시',
              len({s_size_big, s_size_small}) == 2 and len({s_op_big, s_op_small}) == 2
              and page.eval_on_selector('#sigSizeVal', 'el=>el.textContent').strip() == '100%'
              and page.eval_on_selector('#sigOpacityVal', 'el=>el.textContent').strip() == '85%',
              f"size {s_size_big}/{s_size_small} opacity {s_op_big}/{s_op_small}")
        page.click('#sigToggle'); page.wait_for_timeout(320)
        sig_off = page.evaluate("() => ({on: document.getElementById('sigToggle').getAttribute('aria-checked'), corner: preview.dataset.sigCorner, text: document.getElementById('sigInput').value, toast: document.getElementById('toast').innerText})")
        page.click('#sigToggle'); page.wait_for_timeout(320)
        sig_on = page.evaluate("() => ({on: document.getElementById('sigToggle').getAttribute('aria-checked'), corner: preview.dataset.sigCorner})")
        check('v7 서명 토글 — 꺼도 문구 유지·사진에서 숨김 · 다시 켜면 복귀',
              sig_off['on'] == 'false' and sig_off['corner'] == '' and sig_off['text'] == '@giyeong' and sig_on['on'] == 'true' and sig_on['corner'] == 'bl',
              f"{sig_off} → {sig_on}")
        prefs_sig = page.evaluate("() => JSON.parse(localStorage.getItem('retroon_prefs_v1')).sig")
        check('v7 서명 입력값 localStorage 저장 (문구·스타일·위치·크기·투명도)',
              prefs_sig.get('text') == '@giyeong' and prefs_sig.get('style') == 'typewriter' and prefs_sig.get('pos') == 'bl'
              and prefs_sig.get('size') == 100 and prefs_sig.get('opacity') == 85 and prefs_sig.get('on') is True, prefs_sig)

        # ③ 감성 위치 QR 워터마크 — 기본 OFF · 장소명/좌표 · 지도 3종 · 자동 위치 분리 · 실제 저장본 디코딩
        page.fill('#qrLabelInput', '연남동 카페'); page.wait_for_timeout(180)
        page.fill('#qrCoordInput', '35.1905, 126.8240'); page.wait_for_timeout(240)
        qr_off_input = page.evaluate("() => ({on: preview.dataset.qrOn, toggle: document.getElementById('qrToggle').getAttribute('aria-checked'), url: preview.dataset.qrUrl})")
        check('v7 위치 QR 기본 OFF — 장소·좌표를 입력만 해서는 켜지지 않음(실수 노출 방지)',
              qr_off_input['on'] == 'off' and qr_off_input['toggle'] == 'false' and qr_off_input['url'] == '', qr_off_input)
        s_pre_qr = sig(page)
        page.click('#qrToggle'); page.wait_for_timeout(520)
        qr_on = page.evaluate("() => ({on: preview.dataset.qrOn, toggle: document.getElementById('qrToggle').getAttribute('aria-checked'), url: preview.dataset.qrUrl, label: preview.dataset.qrLabel, corner: preview.dataset.qrCorner, wm: JSON.parse(preview.dataset.wm), toast: document.getElementById('toast').innerText, urlText: document.getElementById('qrUrlPreview').innerText, urlHidden: document.getElementById('qrUrlPreview').hidden})")
        s_after_qr = sig(page)
        check('v7 위치 QR 켜기 — Google 지도 URL · 장소 라벨 · 미리보기 픽셀 변경 · 안내 URL 표시',
              qr_on['on'] == 'on' and qr_on['toggle'] == 'true' and qr_on['url'] == 'https://www.google.com/maps?q=35.190500,126.824000'
              and qr_on['label'] == '연남동 카페' and qr_on['urlText'] == qr_on['url'] and not qr_on['urlHidden']
              and s_after_qr['h'] != s_pre_qr['h'] and '위치 QR 워터마크를 켰어요' in qr_on['toast'], qr_on)
        qr_rect_norm = page.evaluate("() => { const r = preview.dataset.qrRect ? preview.dataset.qrRect.split(',').map(Number) : [0,0,0,0]; return {x: r[0]||0, y: r[1]||0, w: r[2]||0, h: r[3]||0}; }")
        check('v8 슬림 위치 QR 스티커 — 가로 210px·세로 245px 이하 (기존 266×310 대비 25% 이상 축소)',
              qr_rect_norm['w'] >= 120 and qr_rect_norm['w'] <= 210 and qr_rect_norm['h'] <= 245, qr_rect_norm)
        qr_overlaps = page.evaluate("""() => { const r = JSON.parse(preview.dataset.wmRects); const keys = Object.keys(r).filter(k => r[k]); const out = [];
          for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
            const a = r[keys[i]], b = r[keys[j]];
            const x = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]));
            const y = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
            if (x * y > 0) out.push(keys[i] + '/' + keys[j] + ':' + x * y);
          } return {keys, out}; }""")
        wm_corners = [qr_on['wm']['stamp'], qr_on['wm']['sig'], qr_on['wm']['qr'], qr_on['wm']['logo']]
        check('v7 모서리 4곳 자동 분리 — 날짜(우하)·서명(좌하)·QR(좌상)·로고(우상) 서로 겹침 0',
              wm_corners == ['br', 'bl', 'tl', 'tr'] and len(set(wm_corners)) == 4 and qr_on['corner'] == 'tl' and len(qr_overlaps['out']) == 0,
              f"{wm_corners} / overlaps {qr_overlaps['out']}")
        map_urls = {}; map_hashes = {}
        for m in ['kakao', 'naver', 'google']:
            page.click(f'#qrMapSeg button[data-map="{m}"]'); page.wait_for_timeout(340)
            map_urls[m] = page.evaluate("() => preview.dataset.qrUrl")
            map_hashes[m] = sig(page)['h']
        exp_urls = {
            'google': 'https://www.google.com/maps?q=35.190500,126.824000',
            'kakao': 'https://map.kakao.com/link/map/%EC%97%B0%EB%82%A8%EB%8F%99%20%EC%B9%B4%ED%8E%98,35.190500,126.824000',
            'naver': 'https://map.naver.com/p?c=126.824000,35.190500,16',
        }
        check('v7 지도 선택 칩 3종(구글맵·카카오맵·네이버지도) — 표준 지도 URL 정확 · QR 렌더 픽셀 3종 모두 다름',
              map_urls == exp_urls and len(set(map_hashes.values())) == 3, f"{map_urls} / unique {len(set(map_hashes.values()))}")
        page.fill('#qrLabelInput', ''); page.wait_for_timeout(320)
        coord_only = page.evaluate("() => ({label: preview.dataset.qrLabel, url: preview.dataset.qrUrl})")
        page.fill('#qrCoordInput', ''); page.wait_for_timeout(320)
        auto_off = page.evaluate("() => ({on: preview.dataset.qrOn, toggle: document.getElementById('qrToggle').getAttribute('aria-checked')})")
        page.fill('#qrLabelInput', '연남동 카페'); page.wait_for_timeout(220)
        page.click('#qrToggle'); page.wait_for_timeout(380)
        label_only = page.evaluate("() => ({on: preview.dataset.qrOn, label: preview.dataset.qrLabel, url: preview.dataset.qrUrl})")
        page.fill('#qrCoordInput', '35.1905, 126.8240'); page.wait_for_timeout(320)
        check('v7 위치 QR — 좌표만(라벨=좌표 표시) · 값 모두 비우면 자동 OFF · 장소명만(검색 URL) 모두 동작',
              coord_only['label'] == '35.1905, 126.8240' and coord_only['url'] == 'https://www.google.com/maps?q=35.190500,126.824000'
              and auto_off['on'] == 'off' and auto_off['toggle'] == 'false'
              and label_only['on'] == 'on' and label_only['label'] == '연남동 카페'
              and label_only['url'] == 'https://www.google.com/maps?q=%EC%97%B0%EB%82%A8%EB%8F%99%20%EC%B9%B4%ED%8E%98',
              f"{coord_only} / {auto_off} / {label_only}")
        # 현재 위치(GPS) 버튼 — Playwright geolocation(35.1905, 126.8240)
        page.fill('#qrLabelInput', ''); page.fill('#qrCoordInput', ''); page.wait_for_timeout(300)
        page.click('#qrGpsBtn')
        try:
            page.wait_for_function("() => preview.dataset.qrOn === 'on' && preview.dataset.qrUrl.indexOf('35.190500') !== -1", timeout=8000)
        except Exception:
            pass
        page.wait_for_timeout(250)
        gps_info = page.evaluate("() => ({on: preview.dataset.qrOn, toggle: document.getElementById('qrToggle').getAttribute('aria-checked'), url: preview.dataset.qrUrl, label: preview.dataset.qrLabel, coord: document.getElementById('qrCoordInput').value, toast: document.getElementById('toast').innerText})")
        check('v7 현재 위치(GPS) 버튼 — navigator.geolocation으로 좌표를 채우고 위치 QR 자동 ON',
              gps_info['on'] == 'on' and gps_info['toggle'] == 'true' and gps_info['url'] == 'https://www.google.com/maps?q=35.190500,126.824000'
              and '35.1905' in gps_info['coord'] and gps_info['label'].startswith('35.1905') and '현재 위치로' in gps_info['toast'], gps_info)
        page.fill('#qrLabelInput', '연남동 카페'); page.fill('#qrCoordInput', '35.1905, 126.8240'); page.wait_for_timeout(320)
        # 폴라로이드·에디션(특수 프레임)에서도 워터마크 3종 렌더 + 모서리 자동 분리 유지
        close_sheet(page); page.wait_for_timeout(320)
        open_frame(page, 'basic'); page.wait_for_timeout(220)
        page.click('#ratioGrid button[data-ratio="polaroid"]'); page.wait_for_timeout(560)
        pol_wm = page.evaluate("() => ({logo: preview.dataset.logo, qr: preview.dataset.qrOn, wm: JSON.parse(preview.dataset.wm)})")
        open_frame(page, 'edition'); page.wait_for_timeout(200)
        page.click('#editionGrid button[data-ratio="newspaper"]'); page.wait_for_timeout(700)
        ed_wm = page.evaluate("() => ({logo: preview.dataset.logo, qr: preview.dataset.qrOn, wm: JSON.parse(preview.dataset.wm), url: preview.dataset.qrUrl})")
        open_frame(page, 'basic'); page.wait_for_timeout(220)
        page.click('#ratioGrid button[data-ratio="3:4"]'); page.wait_for_timeout(560)
        check('v7 폴라로이드·신문 에디션에서도 워터마크 3종 렌더 · 모서리 4곳 분리 유지',
              pol_wm['logo'] == 'on' and pol_wm['qr'] == 'on' and len({v for v in pol_wm['wm'].values() if v}) == 4
              and ed_wm['logo'] == 'on' and ed_wm['qr'] == 'on' and len({v for v in ed_wm['wm'].values() if v}) == 4
              and ed_wm['url'] == 'https://www.google.com/maps?q=35.190500,126.824000',
              f"{pol_wm['wm']} / {ed_wm['wm']}")
        # 실제 저장본 QR 디코딩 검증 — 배달용 JPG + 검수용 PNG
        close_sheet(page); page.wait_for_timeout(380)
        with page.expect_download() as dl:
            page.click('#shutterBtn')
        page.wait_for_timeout(850)
        qr_jpg = os.path.join(SHOTDIR, 'retroon-v7-saved-qr.jpg'); dl.value.save_as(qr_jpg)
        saved_meta = page.inner_text('#savedMeta')
        qr_jpg_size, qr_jpg_ok = pil_verify(qr_jpg)
        dec_jpg, dec_jpg_how = decode_qr(qr_jpg)
        check('v7 저장본 JPG — 실제 QR 디코딩 성공(cv2) · 올바른 Google 지도 URL · 1080×1440 JPEG',
              dec_jpg == 'https://www.google.com/maps?q=35.190500,126.824000' and qr_jpg_size == (1080, 1440) and qr_jpg_ok and magic_hex(qr_jpg, 3) == 'ffd8ff',
              f"decoded '{dec_jpg}' ({dec_jpg_how}) / {qr_jpg_size} / {magic_hex(qr_jpg, 3)}")
        check('v7 저장 완료 미리보기 — 세 가지 워터마크가 반영된 저장본(1080×1440) · 메타 표시',
              not page.eval_on_selector('#savedBackdrop', 'el => el.hidden')
              and page.eval_on_selector('#savedImg', 'el => el.src.slice(0, 23)') == 'data:image/jpeg;base64,'
              and page.eval_on_selector('#savedImg', 'el => el.complete && el.naturalWidth') == 1080 and '1080×1440' in saved_meta,
              f"{saved_meta}")
        close_saved(page); page.wait_for_timeout(260)
        page.click('#formatBtn'); page.wait_for_timeout(220)   # JPG → PNG
        with page.expect_download() as dl:
            page.click('#shutterBtn')
        page.wait_for_timeout(950)
        qr_png = os.path.join(SHOTDIR, 'retroon-v7-qr-photo.png'); dl.value.save_as(qr_png)
        qr_png_size, qr_png_ok = pil_verify(qr_png)
        dec_png, dec_png_how = decode_qr(qr_png)
        check('v7 검수 사진(PNG) — 위치 QR + 내 서명 + 기본 로고가 실제로 찍힌 저장본 · QR 디코딩 일치 · 1080×1440 PNG',
              dec_png == 'https://www.google.com/maps?q=35.190500,126.824000' and qr_png_size == (1080, 1440) and qr_png_ok and magic_hex(qr_png, 8) == '89504e470d0a1a0a',
              f"decoded '{dec_png}' ({dec_png_how}) / {qr_png_size}")
        close_saved(page); page.wait_for_timeout(220)
        page.click('#formatBtn'); page.wait_for_timeout(220)   # PNG → JPG 복구

        # 새로고침 — 서명 입력값은 유지(localStorage), 위치 QR은 OFF·좌표 비저장(개인정보), 로고 각인 기본 ON
        page.goto(URL, wait_until='networkidle'); wait_ready(page); page.wait_for_timeout(650)
        after_reload = page.evaluate("""() => ({sig: document.getElementById('sigInput').value, sigOn: document.getElementById('sigToggle').getAttribute('aria-checked'),
          sigStyle: preview.dataset.sigStyle, sigCorner: preview.dataset.sigCorner, logo: preview.dataset.logo, qrOn: preview.dataset.qrOn,
          qrToggle: document.getElementById('qrToggle').getAttribute('aria-checked'), qrUrl: preview.dataset.qrUrl,
          qrLabel: document.getElementById('qrLabelInput').value, qrCoord: document.getElementById('qrCoordInput').value,
          logoAria: document.getElementById('logoOffToggle').getAttribute('aria-checked'), logoTry: document.getElementById('logoTryNote').innerText.trim()})""")
        check('v7 새로고침 — 서명 문구·스타일·위치 localStorage 복원 · 로고 각인 기본 ON · 맛보기 소진 상태 유지',
              after_reload['sig'] == '@giyeong' and after_reload['sigOn'] == 'true' and after_reload['sigStyle'] == 'typewriter'
              and after_reload['sigCorner'] == 'bl' and after_reload['logo'] == 'on' and after_reload['logoAria'] == 'false'
              and '썼어요' in after_reload['logoTry'], after_reload)
        check('v7 새로고침 — 위치 QR은 기본 OFF로 돌아오고 장소·좌표는 저장되지 않음(개인정보 안전)',
              after_reload['qrOn'] == 'off' and after_reload['qrToggle'] == 'false' and after_reload['qrUrl'] == ''
              and after_reload['qrLabel'] == '' and after_reload['qrCoord'] == '', after_reload)
        page.click('.tool[data-sheet="stamp"]'); page.wait_for_timeout(350)
        page.click('#logoOffToggle'); page.wait_for_timeout(430)
        pro2 = page.evaluate("() => ({open: !document.getElementById('proBackdrop').hidden, note: document.getElementById('proLogoNote').innerText})")
        check('v7 새로고침 후에도 로고 끄기 맛보기 소진 유지 — 다시 누르면 PRO 안내 모달', pro2['open'] and '로고 각인 끄기' in pro2['note'], pro2)
        page.click('#proLater'); page.wait_for_timeout(220)
        close_sheet(page); page.wait_for_timeout(220)

        sw_ok = page.evaluate("""async () => {
          try { const r = await navigator.serviceWorker.ready; return !!(r && r.active); } catch (e) { return false; }
        }""")
        check('서비스 워커 등록·활성', sw_ok, '')
        sw_cache = page.evaluate("async () => await caches.keys()")
        check('서비스 워커 캐시 retroon-shell-v12 적용', 'retroon-shell-v12' in sw_cache, sw_cache)
        check('콘솔 오류 0', len(logs['console']) == 0, logs['console'][:3])
        check('pageerror 0', len(logs['pageerror']) == 0, logs['pageerror'][:3])
        check('HTTP 4xx/5xx · 이미지 404 0', len(logs['bad']) == 0, logs['bad'][:5])
        check('요청 실패 0', len(logs['failed']) == 0, logs['failed'][:5])
        ctx.close()

        # ───────── 18) v11: 앱 실행 표지(스플래시) — v9 타이포 표지 복원 + 깨끗한 첫 화면 ─────────
        l9 = {'console': [], 'pageerror': [], 'bad': [], 'failed': [], 'downloads': []}
        c9, p9 = new_page(browser, l9)
        p9.goto(URL, wait_until='domcontentloaded')
        p9.wait_for_function("() => { const s = document.getElementById('splash'); return !!(s && s.classList.contains('live') && !s.hidden); }", timeout=10000)
        p9.wait_for_function("() => { const i = document.getElementById('splashPhoto'); return !!(i && i.complete && i.naturalWidth > 0); }", timeout=10000)
        t_live = time.time()
        sp = p9.evaluate("""() => {
          const s = document.getElementById('splash'), i = document.getElementById('splashPhoto'), w = document.getElementById('splashWord'), tg = document.getElementById('splashTag');
          const mk = document.querySelector('.splash-mark'), ru = document.querySelector('.splash-rule'), pr = document.querySelector('.splash-progress'), sh = document.querySelector('.splash-shade'), inn = document.querySelector('.splash-inner');
          const r = s.getBoundingClientRect(), ir = i.getBoundingClientRect(), wr = w.getBoundingClientRect(), tr = tg.getBoundingClientRect(), mr = mk.getBoundingClientRect(), rr = ru.getBoundingClientRect(), prr = pr.getBoundingClientRect();
          const cs = getComputedStyle(s), ci = getComputedStyle(i), cw = getComputedStyle(w), ct = getComputedStyle(tg), csh = getComputedStyle(sh), cpr = getComputedStyle(pr), cinn = getComputedStyle(inn), cm = getComputedStyle(mk), cru = getComputedStyle(ru);
          return {word: w.innerText.trim(), tag: tg.innerText.trim(), aria: s.getAttribute('aria-label'), alt: i.getAttribute('alt'),
                  src: i.getAttribute('src'), natW: i.naturalWidth, natH: i.naturalHeight, fit: ci.objectFit, pos: ci.objectPosition,
                  z: cs.zIndex, position: cs.position, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
                  imgRect: [Math.round(ir.width), Math.round(ir.height)], wordW: Math.round(wr.width), fontPx: parseFloat(cw.fontSize),
                  weight: parseInt(cw.fontWeight, 10), wordLeft: Math.round(wr.left), wordRight: Math.round(wr.right),
                  tagY: Math.round(tr.top), tagH: Math.round(tr.height), markSize: [Math.round(mr.width), Math.round(mr.height)], markBg: cm.backgroundImage.slice(0, 40),
                  ruleSize: [Math.round(rr.width), Math.round(rr.height)], ruleBg: cru.backgroundImage.slice(0, 40),
                  progH: Math.round(prr.height), progBg: cpr.backgroundColor, shadeBg: csh.backgroundImage.slice(0, 60), innerOp: parseFloat(cinn.opacity),
                  kids: Array.from(s.children).map(e => e.id || e.className || e.tagName),
                  brandTitle: document.getElementById('brand').getAttribute('title'), brandRole: document.getElementById('brand').getAttribute('role')};
        }""")
        check('v11 첫 실행 — v9 타이포 표지 복원 · 9:16 고화질 표지(1080×1920) cover · 화면 꽉 채움 · z 최상단 · 사진+그라데이션+타이포+진행선',
              sp['position'] == 'fixed' and sp['rect'] == [0, 0, 390, 844] and sp['natW'] == 1080 and sp['natH'] == 1920
              and abs(sp['natW'] / sp['natH'] - 9 / 16) < 0.005 and sp['fit'] == 'cover' and int(sp['z']) >= 900
              and sp['src'] == 'assets/splash_cover.jpg?v=12' and sp['imgRect'][0] >= 390 and sp['imgRect'][1] >= 844
              and sp['kids'] == ['splashPhoto', 'splash-shade', 'splash-inner', 'splash-progress']
              and 'linear-gradient' in sp['shadeBg'],
              f"{sp['src']} / {sp['natW']}×{sp['natH']} / {sp['fit']} {sp['pos']} / rect {sp['rect']} / img {sp['imgRect']} / z {sp['z']} / kids {sp['kids']} / hemi {sp['shadeBg']}")
        check('v11 표지 타이포 KO — “레트로ON” + “90년대 필름 감성 카메라” · 앰버 카메라 아이콘(38px) · 주황 밑줄(64×3) · 하단 3px 진행선 · 제목 굵게 한 줄',
              sp['word'] == '레트로ON' and sp['tag'] == '90년대 필름 감성 카메라' and sp['wordLeft'] >= 16 and sp['wordRight'] <= 374
              and sp['fontPx'] >= 44 and sp['weight'] >= 800 and sp['markSize'] == [38, 38] and 'linear-gradient' in sp['markBg']
              and sp['ruleSize'] == [64, 3] and 'linear-gradient' in sp['ruleBg'] and sp['progH'] == 3 and sp['tagH'] >= 14
              and '탭' in sp['aria'] and '골든아워' in sp['alt'],
              f"'{sp['word']}' / '{sp['tag']}' / {sp['fontPx']}px w{sp['wordW']} x{sp['wordLeft']}..{sp['wordRight']} / mark {sp['markSize']} / rule {sp['ruleSize']} / prog {sp['progH']}px / {sp['aria']}")
        p9.wait_for_function("() => document.getElementById('splash').hidden", timeout=5000)   # 첫 실행 — 타이머로 자동 닫힘
        # 표지가 닫힌 직후 그다음 화면 — 깨끗한 기본 샘플 사진(3:4 카페 라떼 · 프레임 없음 · 오버레이 숨김)
        first_after = p9.evaluate("""() => { const vf = document.getElementById('vf'), pv = document.getElementById('preview');
          return {cls: vf.className, clean: vf.classList.contains('is-clean'), paper: vf.classList.contains('is-paper'),
                  w: pv.width, h: pv.height, ratio: (document.querySelector('#ratioGrid button[data-ratio].is-active') || {}).dataset.ratio,
                  label: document.getElementById('sourceLabel').innerText.trim(),
                  topOp: parseFloat(getComputedStyle(document.querySelector('.vf-top')).opacity), footOp: parseFloat(getComputedStyle(document.querySelector('.vf-foot')).opacity)}; }""")
        check('v11 표지가 닫힌 직후 첫 화면 — 프레임 없는 기본 샘플 사진(카페 라떼 3:4) · 에디션(포스터) 0 · 오버레이 숨김',
              first_after['clean'] and not first_after['paper'] and first_after['ratio'] == '3:4' and abs(first_after['w'] / first_after['h'] - 0.75) < 0.01
              and first_after['label'] == '샘플 1/4 · 카페 라떼' and first_after['topOp'] == 0 and first_after['footOp'] == 0,
              first_after)
        # 헤더 로고를 눌러 다시 재생 → 1.4초 타이머 · 페이드 아웃 · hidden 을 페이지 안 시계로 정밀 측정
        timing = p9.evaluate("""async () => {
          const s = document.getElementById('splash');
          const raf = () => new Promise(r => requestAnimationFrame(r));
          const t0 = performance.now();
          document.getElementById('brand').click();
          while (!(s.classList.contains('live') && !s.hidden)) await raf();
          const showMs = performance.now() - t0;
          while (!s.classList.contains('closing')) await raf();
          const closingMs = performance.now() - t0;
          const fadeStartOpacity = +parseFloat(getComputedStyle(s).opacity).toFixed(2);
          while (!s.hidden) await raf();
          return {showMs: Math.round(showMs), closingMs: Math.round(closingMs), hiddenMs: Math.round(performance.now() - t0), fadeStartOpacity};
        }""")
        check('v11 자동 닫힘 — 다시 보기 후 약 1.4초 뒤 페이드 아웃 시작(완전 불투명에서) · 약 0.5초 페이드 후 ~2초 만에 hidden',
              1200 <= timing['closingMs'] <= 1680 and 1780 <= timing['hiddenMs'] <= 2280
              and 380 <= timing['hiddenMs'] - timing['closingMs'] <= 700 and timing['fadeStartOpacity'] >= 0.9,
              timing)
        p9.wait_for_timeout(250)
        after_s = p9.evaluate("""() => { const s = document.getElementById('splash'); const el = document.elementFromPoint(195, 420); return {hidden: s.hidden, live: s.classList.contains('live'), closing: s.classList.contains('closing'), top: el ? (el.id || el.className || el.tagName) : '', clean: document.getElementById('vf').classList.contains('is-clean')}; }""")
        check('v11 표지가 사라진 뒤 메인 화면 조작 가능 (덮개 잔존 0 · pointer-events 해제 · 깨끗한 첫 화면 유지)',
              after_s['hidden'] and not after_s['live'] and not after_s['closing'] and 'splash' not in str(after_s['top']) and after_s['clean'], after_s)

        # 헤더 로고 클릭 → 표지 다시 보기 → 950ms 시점 대표 스크린샷(390×844 @2x = 780×1688)
        p9.click('#brand')
        p9.wait_for_function("() => { const s = document.getElementById('splash'); return s.classList.contains('live') && !s.hidden; }", timeout=3000)
        p9.wait_for_timeout(950)
        cover_png = os.path.join(SHOTDIR, 'retroon-v11-splash.png')
        p9.screenshot(path=cover_png)
        cs, cok = pil_verify(cover_png)
        cm = pil_mean(cover_png)
        from PIL import Image as _PILImage, ImageStat as _PILImageStat
        _im = _PILImage.open(cover_png).convert('RGB')
        _W, _H = _im.size
        _bmean = [round(x, 1) for x in _PILImageStat.Stat(_im.crop((0, int(_H * 0.92), _W, _H))).mean]
        _lastrows = _PILImageStat.Stat(_im.crop((0, _H - 6, _W, _H))).mean
        _band = _im.crop((0, int(_H * 0.55), _W, int(_H * 0.82))); _bpx = _band.load(); _bw, _bh = _band.size
        _bright = _orange = 0
        for _y in range(0, _bh, 2):
            for _x in range(0, _bw, 2):
                _r, _g, _b = _bpx[_x, _y]
                if _r > 210 and _g > 195 and _b > 170: _bright += 1
                if _r > 190 and 60 < _g < 170 and _b < 90: _orange += 1
        check('v11 대표 스크린샷 retroon-v11-splash.png — v9 타이포 표지(390×844 @2x = 780×1688) · 사진 밝고 선명 · 타이포·주황 강조 픽셀 존재',
              cs == (780, 1688) and cok and cm[0] > 80 and cm[1] > 65 and cm[2] > 50 and os.path.getsize(cover_png) > 400000
              and _bright > 150 and _orange > 150,
              f'{cs} / mean RGB {[round(x,1) for x in cm]} / {os.path.getsize(cover_png)}B / band bright {_bright} orange {_orange}')
        check('v11 스플래시 스크린샷 하단 — 검정 그라데이션(아래 8% 어두움) + 맨 아래 주황 진행선(3px)',
              _bmean[0] < 45 and _bmean[1] < 35 and _bmean[2] < 30 and _lastrows[0] > 140 and _lastrows[0] - _lastrows[2] > 70,
              f'bottom 8% RGB {_bmean} / last6 rows {[round(x,1) for x in _lastrows]}')
        print('saved', cover_png)
        p9.wait_for_function("() => document.getElementById('splash').hidden", timeout=5000)   # 다시 보기 → 자동으로 또 닫힘

        # 화면을 탭하면 즉시 닫힘
        p9.click('#brand')
        p9.wait_for_function("() => { const s = document.getElementById('splash'); return s.classList.contains('live') && !s.hidden; }", timeout=3000)
        p9.wait_for_timeout(260)
        t_tap = time.time()
        p9.mouse.click(195, 360)
        p9.wait_for_function("() => document.getElementById('splash').hidden", timeout=600)
        tap_ms = (time.time() - t_tap) * 1000
        tap_state = p9.evaluate("() => { const s = document.getElementById('splash'); return {hidden: s.hidden, live: s.classList.contains('live'), closing: s.classList.contains('closing')}; }")
        check('v11 표지를 탭하면 즉시 닫힘 (탭 후 수백 ms 안 hidden · 촬영 방해 0)',
              tap_state['hidden'] and not tap_state['live'] and not tap_state['closing'] and tap_ms < 450, f'{tap_ms:.0f}ms / {tap_state}')

        # 로고 다시 보기(재생) → 자동으로 또 닫힘
        p9.click('#brand')
        p9.wait_for_function("() => { const s = document.getElementById('splash'); return s.classList.contains('live') && !s.hidden; }", timeout=3000)
        replay_visible = p9.evaluate("() => ({live: document.getElementById('splash').classList.contains('live'), hidden: document.getElementById('splash').hidden, word: document.getElementById('splashWord').innerText.trim(), tag: document.getElementById('splashTag').innerText.trim(), kids: document.getElementById('splash').children.length, title: document.getElementById('brand').getAttribute('title'), role: document.getElementById('brand').getAttribute('role')})")
        p9.wait_for_function("() => document.getElementById('splash').hidden", timeout=5000)
        check('v11 헤더 로고 클릭 — 표지 다시 보기(재생) 후 자동으로 닫힘 · 타이포 “레트로ON” + 태그라인 · 로고 role=button + 안내 타이틀',
              replay_visible['live'] and not replay_visible['hidden'] and replay_visible['word'] == '레트로ON'
              and replay_visible['tag'] == '90년대 필름 감성 카메라' and replay_visible['kids'] == 4
              and replay_visible['role'] == 'button' and replay_visible['title'] == '표지 다시 보기', replay_visible)

        v11_src = p9.evaluate("""async () => {
          const idx = await (await fetch('index.html')).text();
          const sw = await (await fetch('sw.js')).text();
          const css = await (await fetch('css/app.css?v=12')).text();
          const js = await (await fetch('js/app.js?v=12')).text();
          const swReady = await navigator.serviceWorker.ready.then(r => !!(r && r.active)).catch(() => false);
          const keys = await caches.keys();
          return {idx: idx.includes('assets/splash_cover.jpg?v=12') && idx.includes('css/app.css?v=12') && idx.includes('js/app.js?v=12') && idx.includes('id="splash"')
                      && ['splashWord', 'splashTag', 'splash-tag', 'splash-progress', 'splash-shade', 'splash-inner', 'splash-mark'].every(x => idx.includes(x)) && !idx.includes('?v=11'),
                  css: css.includes('.splash-word') && css.includes('.splash-shade') && css.includes('.splash-progress') && css.includes('splashBar') && css.includes('splashRise')
                      && css.includes('.vf.is-clean') && css.includes('.vf.is-clean .vf-chip'),
                  js: js.includes('showSplash') && js.includes('splashWord') && js.includes("'splash.tag'") && js.includes('peekVfOverlays') && js.includes('is-clean')
                      && js.includes("state.ratio = '3:4'") && !js.includes('if (p.ratio && BASE_DIMS[p.ratio])')
                      && js.includes('playIntro') && js.includes('armIntroFallback') && js.includes('disarmIntroFallback')
                      && js.includes('assets/audio/intro_ko.mp3?v=12') && js.includes('assets/audio/intro_en.mp3?v=12') && js.includes('assets/audio/intro_ja.mp3?v=12'),
                  sw: sw.includes('retroon-shell-v12') && sw.includes("'./assets/splash_cover.jpg?v=12'") && sw.includes('js/app.js?v=12') && sw.includes('css/app.css?v=12')
                      && ['./assets/audio/intro_ko.mp3?v=12', './assets/audio/intro_en.mp3?v=12', './assets/audio/intro_ja.mp3?v=12'].every(x => sw.includes(x)) && !sw.includes('?v=11'),
                  keys, swReady};
        }""")
        check('v12 소스·캐시 — index.html ?v=12 · sw.js retroon-shell-v12 + splash_cover·intro_ko/en/ja.mp3 프리캐시 · v9 타이포/is-clean 유지 · ratio 저장값 미복원 · playIntro/폴백 코드 · SW 캐시 적용',
              v11_src['idx'] and v11_src['css'] and v11_src['js'] and v11_src['sw'] and v11_src['swReady'] and 'retroon-shell-v12' in v11_src['keys'], v11_src)
        check('v11 표지 컨텍스트 콘솔·pageerror·HTTP 4xx/5xx 0',
              not l9['console'] and not l9['pageerror'] and not l9['bad'] and not l9['failed'], (l9['console'][:2], l9['pageerror'][:2], l9['bad'][:2], l9['failed'][:2]))
        c9.close()

        # ───────── 8) 대표 스크린샷 (깨끗한 새 컨텍스트) ─────────
        shot_logs = []
        def shot_ctx():
            l = {'console': [], 'pageerror': [], 'bad': [], 'failed': [], 'downloads': []}
            c, pg = new_page(browser, l)
            pg.goto(URL, wait_until='networkidle'); wait_ready(pg); pg.wait_for_timeout(900)
            shot_logs.append(l)
            return c, pg

        # ① v8 AI 지우개 — PRO · 곧 오픈 티저 시트
        c, pg = shot_ctx()
        pg.click('#eraserToolBtn'); pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(SHOTDIR, 'retroon-v8-ai-eraser.png'))
        print('saved', os.path.join(SHOTDIR, 'retroon-v8-ai-eraser.png'))
        c.close()

        # ② 에디션: 신문 / 브로마이드 / 잡지 / 카세트 / 극장 / CD
        shots = [
            ('newspaper', 'retroon-newspaper.png', '신문', None),
            ('bromide', 'retroon-bromide.png', '브로마이드', None),
            ('magazine', 'retroon-magazine.png', '잡지', None),
            ('cassette', 'retroon-cassette.png', '카세트', None),
            ('cinema', 'retroon-cinema.png', '극장 포스터', None),
            ('cd', 'retroon-cd.png', 'CD 라벨', None),
        ]
        for rid, fname, label, _ in shots:
            c, pg = shot_ctx()
            open_frame(pg, 'edition')
            pg.click(f'#editionGrid button[data-ratio="{rid}"]'); pg.wait_for_timeout(850)
            pg.screenshot(path=os.path.join(SHOTDIR, fname))
            print('saved', os.path.join(SHOTDIR, fname))
            c.close()

        # ③ 콜라주(분할)
        c, pg = shot_ctx()
        open_frame(pg, 'collage')
        pg.click('.cbtn[data-layout="top2bot1"]'); pg.wait_for_timeout(750)
        pg.screenshot(path=os.path.join(SHOTDIR, 'retroon-collage.png'))
        print('saved', os.path.join(SHOTDIR, 'retroon-collage.png'))
        c.close()

        # ④ 타임머신 — PRO AI · 준비 중 티저 (배지 · 화보 6장 · 안내 카드)
        c, pg = shot_ctx()
        pg.click('.tool[data-sheet="frame"]'); pg.wait_for_timeout(320)
        pg.click('.ftab[data-ftab="timemachine"]'); pg.wait_for_timeout(500)
        pg.wait_for_function("() => { const ims = Array.from(document.querySelectorAll('#tmGrid .tm-btn img')); return ims.length === 6 && ims.every(im => im.complete && im.naturalWidth > 0); }", timeout=15000)
        pg.wait_for_timeout(700)
        pg.screenshot(path=os.path.join(SHOTDIR, 'retroon-timemachine-soon.png'))
        print('saved', os.path.join(SHOTDIR, 'retroon-timemachine-soon.png'))
        c.close()

        # ④-b 안내 토스트가 보이는 순간 (참고용)
        c, pg = shot_ctx()
        pg.click('.tool[data-sheet="frame"]'); pg.wait_for_timeout(320)
        pg.click('.ftab[data-ftab="timemachine"]'); pg.wait_for_timeout(500)
        pg.wait_for_function("() => { const ims = Array.from(document.querySelectorAll('#tmGrid .tm-btn img')); return ims.length === 6 && ims.every(im => im.complete && im.naturalWidth > 0); }", timeout=15000)
        pg.click('#tmCard'); pg.wait_for_timeout(260)
        pg.screenshot(path=os.path.join(SHOTDIR, 'retroon-timemachine-toast.png'))
        print('saved', os.path.join(SHOTDIR, 'retroon-timemachine-toast.png'))
        c.close()

        # ④-c v6: 신문 긴급 호외 특보 · 스포츠 특종 · CD Y2K 홀로그램
        for rid, dk, st, fname in [
            ('newspaper', 'nstyle', 'extra', 'retroon-v6-news-extra.png'),
            ('newspaper', 'nstyle', 'sports', 'retroon-v6-news-sports.png'),
            ('cd', 'dstyle', 'holo', 'retroon-v6-cd-holo.png'),
        ]:
            c, pg = shot_ctx()
            open_frame(pg, 'edition')
            pg.click(f'#editionGrid button[data-ratio="{rid}"]'); pg.wait_for_timeout(450)
            pg.click(f'[data-{dk}="{st}"]'); pg.wait_for_timeout(850)
            pg.screenshot(path=os.path.join(SHOTDIR, fname))
            print('saved', os.path.join(SHOTDIR, fname))
            c.close()

        # ④-d v6: 할레이션·빛샘 효과 시트
        c, pg = shot_ctx()
        pg.click('.tool[data-sheet="fx"]'); pg.wait_for_timeout(320)
        pg.click('#leakSeg button[data-leak="left"]'); pg.wait_for_timeout(320)
        pg.eval_on_selector('#halationRange', "el => { el.value = 100; el.dispatchEvent(new Event('input', {bubbles:true})); }")
        pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(SHOTDIR, 'retroon-v6-halation.png'))
        print('saved', os.path.join(SHOTDIR, 'retroon-v6-halation.png'))
        c.close()

        # ④-e v6: 타임머신 + AI 만화·웹툰 부록 티저 (PRO · 곧 오픈)
        c, pg = shot_ctx()
        pg.click('.tool[data-sheet="frame"]'); pg.wait_for_timeout(320)
        pg.click('.ftab[data-ftab="timemachine"]'); pg.wait_for_timeout(450)
        pg.wait_for_function("() => { const ims = Array.from(document.querySelectorAll('#tmGrid .tm-btn img')); return ims.length === 6 && ims.every(im => im.complete && im.naturalWidth > 0); }", timeout=15000)
        pg.wait_for_timeout(650)
        pg.screenshot(path=os.path.join(SHOTDIR, 'retroon-v6-comic-teaser.png'))
        print('saved', os.path.join(SHOTDIR, 'retroon-v6-comic-teaser.png'))
        c.close()

        # ④-g v8: 기본 저장본(QR 없음 · 깨끗한 사진) + 슬림 QR 켠 저장본 (cv2 디코딩 검증)
        c, pg = shot_ctx()
        pg.click('#formatBtn'); pg.wait_for_timeout(200)   # JPG → PNG
        with pg.expect_download() as dl:
            pg.click('#shutterBtn')
        pg.wait_for_timeout(900)
        clean_png = os.path.join(SHOTDIR, 'retroon-v8-clean-photo.png'); dl.value.save_as(clean_png)
        clean_dec, clean_how = decode_qr(clean_png)
        clean_size, clean_ok = pil_verify(clean_png)
        clean_state = pg.evaluate("() => ({qr: preview.dataset.qrOn, logo: preview.dataset.logo, wm: JSON.parse(preview.dataset.wm), pw: preview.width, ph: preview.height})")
        check('v8 기본 저장본(clean-photo) — QR 기본 OFF(디코딩 0) · 로고 각인만 · 1080×1440 PNG 고화질 · 프리뷰 DPR 반영',
              clean_state['qr'] == 'off' and clean_dec == '' and clean_ok and clean_size == (1080, 1440) and clean_state['pw'] >= 600
              and magic_hex(clean_png, 8) == '89504e470d0a1a0a',
              f"qr {clean_state['qr']} / decoded '{clean_dec}' / {clean_size} / {os.path.getsize(clean_png)}B / preview {clean_state['pw']}px")
        pg.click('#savedClose'); pg.wait_for_timeout(220)
        pg.click('.tool[data-sheet="stamp"]'); pg.wait_for_timeout(420)
        pg.fill('#qrLabelInput', '연남동 카페'); pg.fill('#qrCoordInput', '35.1905, 126.8240'); pg.wait_for_timeout(220)
        pg.click('#qrToggle'); pg.wait_for_timeout(620)
        qr_shot_rect = pg.evaluate("() => preview.dataset.qrRect")
        pg.click('#sheetClose'); pg.wait_for_timeout(340)
        with pg.expect_download() as dl:
            pg.click('#shutterBtn')
        pg.wait_for_timeout(950)
        qr_slim_png = os.path.join(SHOTDIR, 'retroon-v8-qr-slim.png'); dl.value.save_as(qr_slim_png)
        qr_slim_dec, qr_slim_how = decode_qr(qr_slim_png)
        qr_slim_size, qr_slim_ok = pil_verify(qr_slim_png)
        check('v8 슬림 QR 저장본(qr-slim) — cv2 디코딩 통과 · Google 지도 URL · 1080×1440 PNG · 로고와 자동 분리',
              qr_slim_dec == 'https://www.google.com/maps?q=35.190500,126.824000' and qr_slim_ok and qr_slim_size == (1080, 1440)
              and magic_hex(qr_slim_png, 8) == '89504e470d0a1a0a',
              f"decoded '{qr_slim_dec}' ({qr_slim_how}) / {qr_slim_size} / rect {qr_shot_rect} / {os.path.getsize(qr_slim_png)}B")
        pg.click('#savedClose'); pg.wait_for_timeout(200)
        c.close()

        # ⑤ 동안 보정 70% — 보정 시트 + 화사해진 미리보기 (인물 사진 = 화보 크롭)
        face_path = os.path.join(SHOTDIR, '_tmp_face.jpg')
        try:
            from PIL import Image as _Im
            _Im.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'timemachine', 'uniform_70s_f.jpg')).crop((132, 0, 732, 800)).save(face_path, quality=92)
        except Exception:
            pass
        c, pg = shot_ctx()
        with pg.expect_file_chooser() as fc:
            pg.click('#albumBtn')
        fc.value.set_files(face_path)
        pg.wait_for_timeout(2900)
        pg.click('.tool[data-sheet="grade"]'); pg.wait_for_timeout(350)
        pg.eval_on_selector('#youthRange', "el => { el.value = 70; el.dispatchEvent(new Event('input', {bubbles:true})); }")
        pg.wait_for_timeout(900)
        pg.screenshot(path=os.path.join(SHOTDIR, 'retroon-youth-retouch.png'))
        print('saved', os.path.join(SHOTDIR, 'retroon-youth-retouch.png'))
        c.close()

        # ⑤ v7: 워터마크 3종 설정 시트 (390px 모바일 · 세 카드가 한눈에 보이도록 긴 뷰포트)
        lwm = {'console': [], 'pageerror': [], 'bad': [], 'failed': [], 'downloads': []}
        cwm = browser.new_context(viewport={'width': 390, 'height': 1400}, device_scale_factor=2, locale='ko-KR', timezone_id='Asia/Seoul', accept_downloads=True)
        pwm = cwm.new_page()
        pwm.on('console', lambda m: lwm['console'].append({'type': m.type, 'text': m.text}) if m.type == 'error' else None)
        pwm.on('pageerror', lambda e: lwm['pageerror'].append(str(e)))
        pwm.on('response', lambda r: lwm['bad'].append(f'{r.status} {r.url}') if r.status >= 400 else None)
        pwm.on('requestfailed', lambda r: lwm['failed'].append(f'{r.url} {r.failure}'))
        shot_logs.append(lwm)
        pwm.goto(URL, wait_until='networkidle'); wait_ready(pwm); pwm.wait_for_timeout(900)
        pwm.click('.tool[data-sheet="stamp"]'); pwm.wait_for_timeout(450)
        pwm.fill('#sigInput', '@giyeong'); pwm.wait_for_timeout(220)
        pwm.click('#sigStyleSeg button[data-style="script"]'); pwm.wait_for_timeout(220)
        pwm.fill('#qrLabelInput', '연남동 카페'); pwm.wait_for_timeout(140)
        pwm.fill('#qrCoordInput', '35.1905, 126.8240'); pwm.wait_for_timeout(180)
        pwm.click('#qrToggle'); pwm.wait_for_timeout(520)
        pwm.wait_for_timeout(3300)   # 토스트 사라진 뒤
        pwm.evaluate("""() => { const body = document.querySelector('.sheet-body'); const hr = document.querySelector('.wm-head').getBoundingClientRect(); const br = body.getBoundingClientRect(); body.scrollTop += (hr.top - br.top) - 6; }""")
        pwm.wait_for_timeout(350)
        wm_shot = os.path.join(SHOTDIR, 'retroon-v7-watermark-sheet.png')
        pwm.screenshot(path=wm_shot)
        print('saved', wm_shot)
        cwm.close()

        check('스크린샷 컨텍스트 콘솔·pageerror·404 0',
              all(not (l['console'] or l['pageerror'] or l['bad'] or l['failed']) for l in shot_logs),
              [l['console'][:1] + l['pageerror'][:1] + l['bad'][:1] for l in shot_logs if (l['console'] or l['pageerror'] or l['bad'] or l['failed'])][:2])
        browser.close()

    # 임시 파일 정리
    for tmp in ['_tmp_bw_save.jpg', '_tmp_newspaper.jpg', '_tmp_collage.jpg', '_tmp_redl.jpg', '_tmp_save.png',
                '_tmp_face.jpg', '_tmp_tm.jpg', '_tmp_y0.jpg', '_tmp_y70.jpg',
                '_tmp_v7_logo_on.jpg', '_tmp_v7_logo_off.jpg']:
        try: os.remove(os.path.join(SHOTDIR, tmp))
        except OSError: pass

    passed = sum(1 for r in results if r['ok'])
    total = len(results)
    print(f'\n=== {passed}/{total} checks passed ===')
    out_json = os.path.join(SHOTDIR, 'retroon-verify.json')
    with open(out_json, 'w', encoding='utf-8') as f:
        json.dump({'url': URL, 'passed': passed, 'total': total, 'results': results}, f, ensure_ascii=False, indent=2)
    print('report:', out_json)
    return 0 if passed == total else 1

if __name__ == '__main__':
    sys.exit(main())
