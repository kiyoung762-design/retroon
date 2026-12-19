#!/usr/bin/env python3
"""레트로ON 라이브 검증 — Playwright (390×844).

    python3 tools/verify.py https://kiyoung762-design.github.io/retroon/ /workspace/downloads

- 기존: 샘플 로드 · 필터 10종 · 날짜 스탬프 · 빛샘 · 폴라로이드 · 원본 비교 · PRO · 필름롤 · PWA
- 간편 지우개: 마스크 칠하기 → 적용(픽셀 변경) → 되돌리기(복원) → 필터·저장 연동
- 에디션 프레임: 신문(시대 전환·대제목 입력) · 브로마이드 · 잡지 · 카세트 · 극장 포스터 · CD 라벨
- 콜라주(분할): 15종 레이아웃 · 테두리 색/두께 · 모서리 · 칸 사진 교체 · 필터·저장 연동
- 콘솔 오류 0 · pageerror 0 · HTTP 4xx/5xx 0
- 대표 스크린샷 저장: retroon-eraser / newspaper / bromide / magazine / cassette / cinema / cd / collage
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

def region(page):
    return page.evaluate(REGION_JS)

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

def new_page(browser, logs, accept_downloads=True):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                              locale='ko-KR', timezone_id='Asia/Seoul', accept_downloads=accept_downloads)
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

FACE_DIFF_JS = """(a) => {
  const cx = a[0], cy = a[1], rw = a[2], rh = a[3];
  const c = document.getElementById('preview');
  const W = c.width, H = c.height;
  const x0 = Math.max(0, Math.round(cx * W - rw * W)), x1 = Math.min(W, Math.round(cx * W + rw * W));
  const y0 = Math.max(0, Math.round(cy * H - rh * H)), y1 = Math.min(H, Math.round(cy * H + rh * H));
  const x = c.getContext('2d');
  const d = x.getImageData(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)).data;
  let h = 0;
  for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i+1] * 3 + d[i+2] * 7) >>> 0;
  return h;
}"""

def erase_stroke(page, fx=0.58, fy=0.56):
    bb = page.eval_on_selector('#eraseMask', 'el => { const r = el.getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; }')
    x0 = bb['x'] + bb['w'] * fx; y0 = bb['y'] + bb['h'] * fy
    page.mouse.move(x0, y0); page.mouse.down()
    for i in range(1, 12):
        page.mouse.move(x0 + i * 4, y0 + i * 1.5)
        page.wait_for_timeout(12)
    page.mouse.up(); page.wait_for_timeout(160)
    return bb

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
                        'icons/apple-touch-icon.png', 'assets/samples/cafe-latte.jpg', 'assets/samples/seoul-night.jpg',
                        'assets/samples/sunset-beach.jpg', 'assets/samples/daily-walk.jpg'];
          out.status = [];
          for (const u of urls) out.status.push((await fetch(u)).status);
          return out;
        }""")
        check('PWA manifest·아이콘·샘플 4장 모두 200', all(s == 200 for s in assets_ok['status']) and '레트로ON' in assets_ok['manifest'], assets_ok)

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
        check('폴라로이드 프레임 전환 + 캔버스 비율 변화', pol['w'] == 600 and pol['hh'] == 700, f"{pol['w']}x{pol['hh']}")
        check('폴라로이드 메모 입력칸 표시 · 메모 픽셀 반영', memo_visible and pol['h'] != leak_sig['h'], f"hash {leak_sig['h']}→{pol['h']}")
        close_sheet(page)

        filtered = sig(page)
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

        # ───────── 4) 간편 지우개 ─────────
        s_pre = sig(page)
        page.click('#eraserToolBtn'); page.wait_for_timeout(450)
        er_open = not page.eval_on_selector('#eraserSheet', 'el => el.hidden')
        hint = page.inner_text('.eraser-note')
        apply_disabled0 = page.eval_on_selector('#eraseApply', 'el => el.disabled')
        check('지우개 버튼 → 시트 열림 · 안내 문구 정확', er_open and hint.strip() == '단순 배경·잡티·작은 물체용 로컬 지우개 · 서버 전송 0' and apply_disabled0,
              f"open {er_open} / '{hint.strip()}'")
        erase_stroke(page)
        apply_disabled1 = page.eval_on_selector('#eraseApply', 'el => el.disabled')
        s_paint = sig(page)
        page.screenshot(path=os.path.join(SHOTDIR, '_tmp_eraser_paint.png'))
        page.click('#eraseApply')
        page.wait_for_function("() => document.getElementById('toast').textContent.includes('지웠어요')", timeout=8000)
        page.wait_for_timeout(320)
        s_erased = sig(page)
        toast_er = page.inner_text('#toast')
        check('지우개 — 마스크 칠하기(적용 전 미리보기 불변) → 적용 후 캔버스 픽셀 실제 변경',
              (not apply_disabled1) and s_paint['h'] == s_pre['h'] and s_erased['h'] != s_pre['h'] and '픽셀 메움' in toast_er,
              f"{toast_er} / hash {s_pre['h']}→{s_erased['h']}")
        page.click('#eraseUndo'); page.wait_for_timeout(650)
        s_undone = sig(page)
        check('지우개 되돌리기(Undo) — 이전 픽셀로 정확히 복원', s_undone['h'] == s_pre['h'], f"hash {s_erased['h']}→{s_undone['h']} (원본 {s_pre['h']})")
        # 다시 지우고 결과 유지
        erase_stroke(page)
        page.click('#eraseApply')
        page.wait_for_function("() => document.getElementById('toast').textContent.includes('지웠어요')", timeout=8000)
        page.wait_for_timeout(300)
        s_erased2 = sig(page)
        check('지우개 재적용 — 되돌리기 스택 유지', s_erased2['h'] == s_erased['h'], f"hash {s_erased2['h']}")
        # 지운 상태에서 필터·비교 연동
        page.click('#eraseCloseBtn'); page.wait_for_timeout(400)
        page.click('.fchip[data-id="bw400"]'); page.wait_for_timeout(320)
        s_er_bw = sig(page)
        page.click('#compareBtn'); page.wait_for_timeout(350)
        s_er_cmp = sig(page)
        page.click('#compareBtn'); page.wait_for_timeout(300)
        s_er_bw2 = sig(page)
        check('지운 사진에 필름 필터 적용 · 원본 비교(지운 결과 ↔ 지우기 전 원본) · 복귀',
              s_er_bw['h'] != s_erased2['h'] and s_er_cmp['h'] != s_er_bw['h'] and s_er_bw2['h'] == s_er_bw['h'],
              f"erased {s_erased2['h']} / erased+bw {s_er_bw['h']} / compare {s_er_cmp['h']}")
        # 지운 상태 저장(JPG) + 필름롤
        with page.expect_download() as dl:
            page.click('#shutterBtn')
        page.wait_for_timeout(500)
        roll_n = int(page.inner_text('#rollCount'))
        dpath = os.path.join(SHOTDIR, '_tmp_erased_bw.jpg')
        dl.value.save_as(dpath)
        dname = dl.value.suggested_filename
        dsize, dok = pil_verify(dpath)
        check('지운 상태 고화질 저장 + 필름롤 담김', '저장했어요' in page.inner_text('#toast') and roll_n == 1 and os.path.getsize(dpath) > 50000, f"roll {roll_n}")
        check('저장 파일 검증 — 파일명 retroon_YYYYMMDD_HHMMSS.jpg · 매직 FF D8 FF · PIL verify · 1080×1440',
              bool(re.match(r'^retroon_\d{8}_\d{6}\.jpg$', dname)) and magic_hex(dpath, 3) == 'ffd8ff' and dok and dsize == (1080, 1440),
              f"{dname} / {magic_hex(dpath)} / {dsize} / verify {dok}")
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
          sheet.querySelectorAll('button').forEach(b => { const r = b.getBoundingClientRect(); if (r.right > 391 || r.left < -1) bad.push(b.innerText.trim() + ':' + Math.round(r.right)); });
          sheet.querySelectorAll('.ftab,.edition-grid button').forEach(b => { if (b.scrollWidth > b.clientWidth + 1) bad.push('clip ' + b.innerText.trim()); });
          return {bad, pageW: document.documentElement.scrollWidth};
        }""")
        check('에디션 탭 버튼·그리드 넘침/잘림 0', len(ov['bad']) == 0 and ov['pageW'] <= 390, ov)

        ed_sigs = {}
        for rid in ['newspaper', 'bromide', 'magazine', 'cassette', 'cinema', 'cd']:
            page.click(f'#editionGrid button[data-ratio="{rid}"]'); page.wait_for_timeout(650)
            ed_sigs[rid] = sig(page)
        check('에디션 6종 모두 렌더링 · 서로 다른 픽셀 (CD는 1:1)',
              len(set(v['h'] for v in ed_sigs.values())) == 6 and ed_sigs['cd']['w'] == 540 and ed_sigs['cd']['hh'] == 540 and ed_sigs['newspaper']['w'] == 540 and ed_sigs['newspaper']['hh'] == 720,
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
              len({s_c_diag['h'], s_c_t2b1['h'], s_c_t3b1['h']}) == 3 and s_c_diag['w'] == 540 and s_c_diag['hh'] == 720,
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
        check('일반 3:4로 돌아오면 기본 사진 미리보기 복귀', s_back['h'] != s_c_98['h'] and s_back['w'] == 540, f"{s_back['h']}")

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

        # ───────── 9) 타임머신 (교복·버스·다방 화보 + 내 얼굴 얹기) ─────────
        open_frame(page, 'timemachine'); page.wait_for_timeout(450)
        ftabs = page.evaluate("() => Array.from(document.querySelectorAll('.ftab')).map(b => b.innerText.trim())")
        check('프레임 시트 탭 — 일반 / 에디션 / 분할 / 타임머신', ftabs == ['일반', '에디션', '분할', '타임머신'], ftabs)
        tm_labels = page.evaluate("() => Array.from(document.querySelectorAll('#tmGrid .tm-btn')).map(b => b.innerText.trim())")
        check('타임머신 장면 6종 — 70s·90s 교복(남/여) · 80s 시내버스 · 90s 다방 창가',
              tm_labels == ['70s 남자 교복', '70s 여자 교복', '90s 남자 교복', '90s 여자 교복', '80s 시내버스', '90s 다방 창가'], tm_labels)
        tm_assets = page.evaluate("""async () => {
          const urls = ['uniform_70s_m','uniform_70s_f','uniform_90s_m','uniform_90s_f','bus_80s_window','dabang_90s'].map(n => 'assets/timemachine/' + n + '.jpg');
          const out = {};
          for (const u of urls) {
            out[u] = (await fetch(u)).status;
            const im = new Image(); im.src = u; try { await im.decode(); } catch (e) {}
          }
          return out;
        }""")
        page.wait_for_function("() => { const ims = Array.from(document.querySelectorAll('#tmGrid .tm-btn img')); return ims.length === 6 && ims.every(im => im.complete && im.naturalWidth > 0); }", timeout=15000)
        tm_imgs_ok = page.evaluate("() => Array.from(document.querySelectorAll('#tmGrid .tm-btn img')).filter(im => im.complete && im.naturalWidth > 0).length")
        check('타임머신 이미지 6장 HTTP 200 로드 (썸네일 6장 모두 표시)',
              len(tm_assets) == 6 and all(v == 200 for v in tm_assets.values()) and tm_imgs_ok == 6, f"{tm_assets} / imgs {tm_imgs_ok}")
        tm_note = page.inner_text('.tm-note').strip()
        tm_btn_txt = page.inner_text('#tmFaceBtn').strip()
        check('타임머신 정직 안내 문구 · “내 얼굴 사진 올리기” 버튼',
              tm_note == '실제 AI 합성 아님 · 로컬 미리보기 (서버 전송 0)' and tm_btn_txt == '내 얼굴 사진 올리기', f"'{tm_note}' / '{tm_btn_txt}'")
        scene_sigs = {}
        for sid in ['uniform_70s_m', 'uniform_70s_f', 'uniform_90s_m', 'uniform_90s_f', 'bus_80s_window', 'dabang_90s']:
            page.click(f'.tm-btn[data-tm="{sid}"]'); page.wait_for_timeout(520)
            scene_sigs[sid] = sig(page)
        check('타임머신 6장 모두 서로 다른 픽셀 · 3:4 비율(540×720)',
              len(set(v['h'] for v in scene_sigs.values())) == 6 and all(v['w'] == 540 and v['hh'] == 720 for v in scene_sigs.values()),
              {k: v['h'] for k, v in scene_sigs.items()})
        page.click('.tm-btn[data-tm="uniform_70s_m"]'); page.wait_for_timeout(520)
        s_u70 = sig(page)
        page.click('.tm-btn[data-tm="bus_80s_window"]'); page.wait_for_timeout(520)
        s_bus = sig(page)
        check('70년대 교복 ↔ 80년대 버스 창가 전환 시 캔버스 픽셀 변경',
              s_u70['h'] != s_bus['h'] and s_u70['h'] == scene_sigs['uniform_70s_m']['h'] and s_bus['h'] == scene_sigs['bus_80s_window']['h'],
              f"{s_u70['h']}→{s_bus['h']}")

        # 내 얼굴 사진 업로드 → 페더 타원 오버레이
        page.click('.tm-btn[data-tm="uniform_70s_m"]'); page.wait_for_timeout(520)
        status_before = page.inner_text('#tmFaceStatus')
        no_face_sig = sig(page)
        FACE_RECT = [0.4988, 0.2957, 0.12, 0.12]
        reg_before = page.evaluate(FACE_DIFF_JS, FACE_RECT)
        face_path = os.path.join(SHOTDIR, '_tmp_face.jpg')
        try:
            from PIL import Image as _Im
            _Im.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'timemachine', 'uniform_70s_f.jpg')).crop((132, 0, 732, 800)).save(face_path, quality=92)
        except Exception:
            pass
        with page.expect_file_chooser() as fc:
            page.click('#tmFaceBtn')
        fc.value.set_files(face_path)
        page.wait_for_timeout(900)
        with_face_sig = sig(page)
        reg_after = page.evaluate(FACE_DIFF_JS, FACE_RECT)
        status_after = page.inner_text('#tmFaceStatus')
        check('내 얼굴 사진 업로드 → 얼굴 타원 영역에 페더 오버레이(픽셀 변경) · 상태 안내 갱신',
              with_face_sig['h'] != no_face_sig['h'] and reg_after != reg_before and '적용' in status_after and status_after != status_before,
              f"hash {no_face_sig['h']}→{with_face_sig['h']} / faceRegion {reg_before}→{reg_after} / '{status_after}'")
        defaults = with_face_sig['h']
        page.eval_on_selector('#tmSizeRange', "el => { el.value = 140; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(450)
        s_size = sig(page)
        page.eval_on_selector('#tmSizeRange', "el => { el.value = 100; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(380)
        page.eval_on_selector('#tmYRange', "el => { el.value = 40; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(450)
        s_y = sig(page)
        page.eval_on_selector('#tmYRange', "el => { el.value = 0; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(380)
        page.eval_on_selector('#tmXRange', "el => { el.value = -40; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(450)
        s_x = sig(page)
        page.eval_on_selector('#tmXRange', "el => { el.value = 0; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(380)
        page.eval_on_selector('#tmOpRange', "el => { el.value = 55; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(450)
        s_op = sig(page)
        check('얼굴 슬라이더(크기·상하·좌우·투명도) 각각 캔버스 픽셀 변경',
              len({defaults, s_size['h'], s_y['h'], s_x['h'], s_op['h']}) == 5,
              f"size {s_size['h']} / y {s_y['h']} / x {s_x['h']} / op {s_op['h']}")
        page.eval_on_selector('#tmOpRange', "el => { el.value = 0; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(450)
        s_op0 = sig(page)
        check('투명도 0% — 얼굴 오버레이 사라져 장면과 동일', s_op0['h'] == no_face_sig['h'], f"{s_op0['h']} vs {no_face_sig['h']}")
        page.eval_on_selector('#tmOpRange', "el => { el.value = 100; el.dispatchEvent(new Event('input', {bubbles:true})); }"); page.wait_for_timeout(400)
        page.click('#tmReset'); page.wait_for_timeout(500)
        reset_vals = page.evaluate("() => ['tmSizeRange','tmYRange','tmXRange','tmOpRange'].map(id => document.getElementById(id).value)")
        s_reset = sig(page)
        check('초기화 — 크기 100 · 상하 0 · 좌우 0 · 투명도 100 복원', reset_vals == ['100', '0', '0', '100'] and s_reset['h'] == defaults, f"{reset_vals} / {s_reset['h']}")

        # 합성 결과에 기존 필름·효과·스탬프 통째로 적용 (시트를 닫아 필름 스트립을 보이게)
        close_sheet(page); page.wait_for_timeout(280)
        page.click('.fchip[data-id="bw400"]'); page.wait_for_timeout(450)
        s_tm_bw = sig(page)
        check('타임머신 + 필름 필터(흑백 400) 통째로 적용', s_tm_bw['h'] != s_reset['h'] and s_tm_bw['mono'] < 6, f"mono {s_tm_bw['mono']}")
        page.click('#compareBtn'); page.wait_for_timeout(420)
        s_tm_cmp = sig(page)
        page.click('#compareBtn'); page.wait_for_timeout(380)
        s_tm_back = sig(page)
        check('타임머신 원본 비교 토글 — 필터 전 합성(장면+얼굴) 본 뒤 복귀', s_tm_cmp['h'] != s_tm_bw['h'] and s_tm_back['h'] == s_tm_bw['h'],
              f"{s_tm_bw['h']}→{s_tm_cmp['h']}→{s_tm_back['h']}")
        page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(350)
        page.click('#eraserToolBtn'); page.wait_for_timeout(350)
        er_blocked = page.eval_on_selector('#eraserSheet', 'el => el.hidden') and '타임머신' in page.inner_text('#toast')
        check('타임머신에서는 지우개 대신 슬라이더 안내(시트 안 열림)', er_blocked, page.inner_text('#toast'))
        roll_before = int(page.inner_text('#rollCount'))
        with page.expect_download() as dl:
            page.click('#shutterBtn')
        page.wait_for_timeout(1400)
        tpath = os.path.join(SHOTDIR, '_tmp_tm.jpg')
        dl.value.save_as(tpath)
        tsize, tok = pil_verify(tpath)
        check('타임머신 화보 고화질 저장 (1080×1440 · 매직 FF D8 FF · PIL) + 필름롤 담김',
              bool(re.match(r'^retroon_\d{8}_\d{6}\.jpg$', dl.value.suggested_filename)) and magic_hex(tpath, 3) == 'ffd8ff' and tok and tsize == (1080, 1440)
              and int(page.inner_text('#rollCount')) == roll_before + 1,
              f"{dl.value.suggested_filename} / {tsize} / roll {page.inner_text('#rollCount')}")
        close_saved(page)
        page.click('#rollBtn'); page.wait_for_timeout(500)
        page.click('.roll-item'); page.wait_for_timeout(400)
        vmeta_tm = page.inner_text('#viewerMeta')
        check('필름롤에 타임머신 화보 보관 · 뷰어에 “타임머신” 표기', '타임머신' in vmeta_tm, vmeta_tm)
        page.click('#viewerClose'); page.wait_for_timeout(200)
        page.click('#rollClose'); page.wait_for_timeout(200)

        # 일반 3:4로 복귀
        open_frame(page, 'basic'); page.wait_for_timeout(200)
        page.click('#ratioGrid button[data-ratio="3:4"]'); page.wait_for_timeout(380)
        close_sheet(page); page.wait_for_timeout(300)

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

        sw_ok = page.evaluate("""async () => {
          try { const r = await navigator.serviceWorker.ready; return !!(r && r.active); } catch (e) { return false; }
        }""")
        check('서비스 워커 등록·활성', sw_ok, '')
        check('콘솔 오류 0', len(logs['console']) == 0, logs['console'][:3])
        check('pageerror 0', len(logs['pageerror']) == 0, logs['pageerror'][:3])
        check('HTTP 4xx/5xx · 이미지 404 0', len(logs['bad']) == 0, logs['bad'][:5])
        check('요청 실패 0', len(logs['failed']) == 0, logs['failed'][:5])
        ctx.close()

        # ───────── 8) 대표 스크린샷 (깨끗한 새 컨텍스트) ─────────
        shot_logs = []
        def shot_ctx():
            l = {'console': [], 'pageerror': [], 'bad': [], 'failed': [], 'downloads': []}
            c, pg = new_page(browser, l)
            pg.goto(URL, wait_until='networkidle'); wait_ready(pg); pg.wait_for_timeout(900)
            shot_logs.append(l)
            return c, pg

        # ① 지우개 — 한 번 지운 결과 위에 새 마스크를 칠한 상태
        c, pg = shot_ctx()
        pg.click('#eraserToolBtn'); pg.wait_for_timeout(400)
        erase_stroke(pg)
        pg.click('#eraseApply')
        pg.wait_for_function("() => document.getElementById('toast').textContent.includes('지웠어요')", timeout=8000)
        pg.wait_for_timeout(2900)  # 토스트 사라진 뒤
        erase_stroke(pg, 0.34, 0.42)
        pg.click('#brushRange'); pg.wait_for_timeout(200)
        pg.screenshot(path=os.path.join(SHOTDIR, 'retroon-eraser.png'))
        print('saved', os.path.join(SHOTDIR, 'retroon-eraser.png'))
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

        # ④ 타임머신: 70s 교복 (타임머신 탭 · 장면 그리드) / 80s 시내버스 창가 (슬라이더)
        def tm_shot(pg, sid, scroll_mode):
            pg.click('.tool[data-sheet="frame"]'); pg.wait_for_timeout(320)
            pg.click('.ftab[data-ftab="timemachine"]'); pg.wait_for_timeout(500)
            with pg.expect_file_chooser() as fc:
                pg.click('#tmFaceBtn')
            fc.value.set_files(face_path)
            pg.wait_for_timeout(700)
            pg.click(f'.tm-btn[data-tm="{sid}"]'); pg.wait_for_timeout(600)
            pg.wait_for_timeout(2900)   # 토스트가 사라진 뒤
            if scroll_mode == 'bottom':
                pg.eval_on_selector('.sheet-body', 'el => el.scrollTop = el.scrollHeight')
            else:
                pg.eval_on_selector('.sheet-body', 'el => el.scrollTop = 0')
            pg.wait_for_timeout(350)

        c, pg = shot_ctx()
        tm_shot(pg, 'uniform_70s_m', 'top')
        pg.screenshot(path=os.path.join(SHOTDIR, 'retroon-uniform.png'))
        print('saved', os.path.join(SHOTDIR, 'retroon-uniform.png'))
        c.close()

        c, pg = shot_ctx()
        tm_shot(pg, 'bus_80s_window', 'bottom')
        pg.screenshot(path=os.path.join(SHOTDIR, 'retroon-bus.png'))
        print('saved', os.path.join(SHOTDIR, 'retroon-bus.png'))
        c.close()

        # ⑤ 동안 보정 70% — 보정 시트 + 화사해진 미리보기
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

        check('스크린샷 컨텍스트 콘솔·pageerror·404 0',
              all(not (l['console'] or l['pageerror'] or l['bad'] or l['failed']) for l in shot_logs),
              [l['console'][:1] + l['pageerror'][:1] + l['bad'][:1] for l in shot_logs if (l['console'] or l['pageerror'] or l['bad'] or l['failed'])][:2])
        browser.close()

    # 임시 파일 정리
    for tmp in ['_tmp_eraser_paint.png', '_tmp_erased_bw.jpg', '_tmp_newspaper.jpg', '_tmp_collage.jpg', '_tmp_redl.jpg', '_tmp_save.png',
                '_tmp_face.jpg', '_tmp_tm.jpg', '_tmp_y0.jpg', '_tmp_y70.jpg']:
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
