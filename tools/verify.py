#!/usr/bin/env python3
"""레트로ON 라이브 검증 — Playwright (390×844).

    python3 tools/verify.py https://kiyoung762-design.github.io/retroon/ /workspace/downloads

- 샘플 로드 · 필터 3종(98 디카 / 흑백 400 / 홍대 밤) Canvas 픽셀 변경
- 날짜 스탬프 · 빛샘 · 폴라로이드 메모 · 원본 비교 토글 · PRO 모달 · 필름롤
- 콘솔 오류 0 · pageerror 0 · HTTP 4xx/5xx 0
- 대표 스크린샷 3장 저장 (retroon-camera.png · retroon-filter-list.png · retroon-polaroid.png)
"""
import sys, os, json, base64
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'https://kiyoung762-design.github.io/retroon/'
SHOTDIR = sys.argv[2] if len(sys.argv) > 2 else '/workspace/downloads'
os.makedirs(SHOTDIR, exist_ok=True)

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

# 캔버스 오른쪽 아래(날짜 스탬프 자리) 오렌지 픽셀 수 / 왼쪽·오른쪽 영역 평균 밝기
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


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ───────── 1) 기능 검증 ─────────
        logs = {'console': [], 'pageerror': [], 'bad': [], 'failed': [], 'downloads': []}
        ctx, page = new_page(browser, logs)
        page.goto(URL, wait_until='networkidle')
        wait_ready(page)
        page.wait_for_timeout(400)

        # 샘플 로드
        src_label = page.inner_text('#sourceLabel')
        s0 = sig(page)
        check('기본 샘플 로드 (샘플 1/4 · 카페 라떼)', '샘플 1/4 · 카페 라떼' in src_label and s0['mean'] > 60, f"{src_label} / mean {s0['mean']} / {s0['w']}x{s0['hh']}")

        # PWA manifest + 아이콘 + 샘플 4장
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

        # 필터 3종 픽셀 변경
        page.click('.fchip[data-id="bw400"]'); page.wait_for_timeout(280)
        s_bw = sig(page)
        page.click('.fchip[data-id="hongdae"]'); page.wait_for_timeout(280)
        s_hd = sig(page)
        page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(280)
        s_98 = sig(page)
        check('98 디카 → 흑백 400 픽셀 변경 + 무채색', s_bw['h'] != s_98['h'] and s_bw['mono'] < 6, f"hash {s_98['h']}→{s_bw['h']} / mono {s_bw['mono']}")
        check('흑백 400 → 홍대 밤 픽셀 변경', s_hd['h'] != s_bw['h'] and s_hd['h'] != s_98['h'], f"hash {s_bw['h']}→{s_hd['h']}")

        # 전체 10종 해시키 서로 다름
        hashes = {}
        for fid in ['d98', 'seoul', 'dispo800', 'cafe400', 'bw400', 'cream', 'hongdae', 'summer', 'europe', 'sunset160']:
            page.click(f'.fchip[data-id="{fid}"]'); page.wait_for_timeout(200)
            hashes[fid] = sig(page)['h']
        check('필름 10종 모두 서로 다른 픽셀 결과', len(set(hashes.values())) == 10, len(set(hashes.values())))
        page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(250)

        # 날짜 스탬프
        r_before = region(page)
        page.click('.tool[data-sheet="stamp"]'); page.wait_for_timeout(300)
        page.click('#stampOpts button[data-stamp="26"]'); page.wait_for_timeout(300)
        r_26 = region(page)
        s_26 = sig(page)
        check('날짜 스탬프 픽셀이 실제로 바뀜 (98 → 26)', s_26['h'] != s_98['h'], f"hash {s_98['h']}→{s_26['h']}")
        page.click('#stampOpts button[data-stamp="off"]'); page.wait_for_timeout(300)
        r_off = region(page)
        check('날짜 스탬프 끄기 — 오렌지 픽셀 감소', r_off['orange'] < r_before['orange'], f"s98={r_before['orange']} → off={r_off['orange']} (26={r_26['orange']})")
        page.click('#stampOpts button[data-stamp="98"]'); page.wait_for_timeout(250)

        # 빛샘
        page.click('.stab[data-tab="fx"]'); page.wait_for_timeout(200)
        base_reg = region(page)
        base_sig = sig(page)
        page.click('#leakSeg button[data-leak="left"]'); page.wait_for_timeout(320)
        leak_reg = region(page)
        leak_sig = sig(page)
        check('빛샘 왼쪽 — 픽셀 변경 + 왼쪽 밝아짐', leak_sig['h'] != base_sig['h'] and leak_reg['leftMean'] > base_reg['leftMean'] + 4,
              f"left {base_reg['leftMean']}→{leak_reg['leftMean']} / right {base_reg['rightMean']}→{leak_reg['rightMean']}")
        page.click('#leakSeg button[data-leak="none"]'); page.wait_for_timeout(250)

        # 폴라로이드 + 메모
        page.click('.stab[data-tab="frame"]'); page.wait_for_timeout(200)
        page.click('#ratioGrid button[data-ratio="polaroid"]'); page.wait_for_timeout(400)
        memo_visible = not page.eval_on_selector('#memoWrap', 'el => el.hidden')
        page.fill('#memoInput', '2026 겨울, 우리 동네'); page.wait_for_timeout(450)
        pol = sig(page)
        check('폴라로이드 프레임 전환 + 캔버스 비율 변화', pol['w'] == 600 and pol['hh'] == 700, f"{pol['w']}x{pol['hh']}")
        check('폴라로이드 메모 입력칸 표시 · 메모 픽셀 반영', memo_visible and pol['h'] != leak_sig['h'], f"hash {leak_sig['h']}→{pol['h']}")
        page.click('#sheetClose'); page.wait_for_timeout(350)

        # 원본 비교 토글
        filtered = sig(page)
        page.click('#compareBtn'); page.wait_for_timeout(350)
        pressed = page.get_attribute('#compareBtn', 'aria-pressed')
        comp = sig(page)
        page.click('#compareBtn'); page.wait_for_timeout(350)
        pressed2 = page.get_attribute('#compareBtn', 'aria-pressed')
        back = sig(page)
        check('원본 비교 토글 — 켜면 원본(무보정) 픽셀, 끄면 보정 픽셀 복귀',
              pressed == 'true' and pressed2 == 'false' and comp['h'] != filtered['h'] and back['h'] == filtered['h'],
              f"pressed {pressed}→{pressed2} / hash {filtered['h']}→{comp['h']}→{back['h']}")

        # 3:4로 되돌리기 (스크린샷·PRO 저장은 기본 비율)
        page.click('.tool[data-sheet="frame"]'); page.wait_for_timeout(250)
        page.click('#ratioGrid button[data-ratio="3:4"]'); page.wait_for_timeout(300)
        page.click('#sheetClose'); page.wait_for_timeout(250)

        # PRO 모달: 크림 웨딩 첫 저장 = 맛보기, 두 번째 저장 = 모달
        page.click('.fchip[data-id="cream"]'); page.wait_for_timeout(300)
        page.click('#shutterBtn'); page.wait_for_timeout(900)
        toast1 = page.inner_text('#toast')
        check('PRO 필름 첫 저장 — 맛보기 1회 허용 + 다운로드', '맛보기' in toast1 and len(logs['downloads']) == 1, f"{toast1} / {logs['downloads']}")
        page.click('#shutterBtn'); page.wait_for_timeout(500)
        pro_open = not page.eval_on_selector('#proBackdrop', 'el => el.hidden')
        pro_text = page.inner_text('.pro-modal') if pro_open else ''
        check('PRO 두 번째 저장 — 이용권 안내 모달 (월 2,500원 / 평생 소장)', pro_open and '2,500' in pro_text and '평생 소장' in pro_text, 'pro modal')
        page.click('#proLater'); page.wait_for_timeout(250)

        # 무료 필터 저장 + 필름롤
        page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(280)
        page.click('#shutterBtn'); page.wait_for_timeout(900)
        toast2 = page.inner_text('#toast')
        roll_n = int(page.inner_text('#rollCount'))
        check('무료 필름 저장 — 다운로드 + 필름롤 담김', '저장했어요' in toast2 and roll_n == 2 and len(logs['downloads']) == 2, f"{toast2} / roll {roll_n}")
        page.click('#rollBtn'); page.wait_for_timeout(500)
        items = page.eval_on_selector_all('.roll-item', 'els => els.length')
        page.click('.roll-item'); page.wait_for_timeout(400)
        vmeta = page.inner_text('#viewerMeta')
        viewer_ok = page.eval_on_selector('#viewerImg', 'el => el.complete && el.naturalWidth > 0')
        page.click('#viewerDelete'); page.wait_for_timeout(200)
        page.click('#viewerDelete'); page.wait_for_timeout(500)
        after_del = page.eval_on_selector_all('.roll-item', 'els => els.length')
        check('필름롤 — 다시 열기(뷰어) + 삭제(2단계 확인)', items == 2 and viewer_ok and '98 디카' in vmeta and after_del == 1, f"items {items}→{after_del} / {vmeta}")
        page.click('#rollClose'); page.wait_for_timeout(200)

        # 서비스 워커
        sw_ok = page.evaluate("""async () => {
          try { const r = await navigator.serviceWorker.ready; return !!(r && r.active); } catch (e) { return false; }
        }""")
        check('서비스 워커 등록·활성', sw_ok, '')

        # 콘솔 오류 / pageerror / 404
        check('콘솔 오류 0', len(logs['console']) == 0, logs['console'][:3])
        check('pageerror 0', len(logs['pageerror']) == 0, logs['pageerror'][:3])
        check('HTTP 4xx/5xx · 이미지 404 0', len(logs['bad']) == 0, logs['bad'][:5])
        check('요청 실패 0', len(logs['failed']) == 0, logs['failed'][:5])
        ctx.close()

        # ───────── 2) 대표 스크린샷 3장 (깨끗한 새 컨텍스트) ─────────
        # ① retroon-camera.png — 기본 화면 (98 디카 · 카페 라떼)
        l1 = {'console': [], 'pageerror': [], 'bad': [], 'failed': [], 'downloads': []}
        ctx1, pg1 = new_page(browser, l1)
        pg1.goto(URL, wait_until='networkidle'); wait_ready(pg1); pg1.wait_for_timeout(900)
        pg1.screenshot(path=os.path.join(SHOTDIR, 'retroon-camera.png'))
        print('saved', os.path.join(SHOTDIR, 'retroon-camera.png'))

        # ② retroon-filter-list.png — 서울 야경 + 홍대 밤, 필름 스트립을 PRO 쪽까지 스크롤
        pg1.click('#sourceBtn'); pg1.wait_for_timeout(600)          # 샘플 2/4 · 서울 야경
        pg1.click('.fchip[data-id="hongdae"]'); pg1.wait_for_timeout(500)
        pg1.evaluate("() => { const s = document.getElementById('filterStrip'); s.scrollTo({left: s.scrollWidth, behavior: 'instant'}); }")
        pg1.wait_for_timeout(2900)  # '샘플 사진을 바꿨어요' 토스트가 사라진 뒤
        pg1.screenshot(path=os.path.join(SHOTDIR, 'retroon-filter-list.png'))
        print('saved', os.path.join(SHOTDIR, 'retroon-filter-list.png'))
        ctx1.close()

        # ③ retroon-polaroid.png — 카페 라떼 + 카페 400 + 폴라로이드 메모 + '26 12 19
        l2 = {'console': [], 'pageerror': [], 'bad': [], 'failed': [], 'downloads': []}
        ctx2, pg2 = new_page(browser, l2)
        pg2.goto(URL, wait_until='networkidle'); wait_ready(pg2); pg2.wait_for_timeout(700)
        pg2.click('.fchip[data-id="cafe400"]'); pg2.wait_for_timeout(450)
        pg2.click('.tool[data-sheet="stamp"]'); pg2.wait_for_timeout(250)
        pg2.click('#stampOpts button[data-stamp="26"]'); pg2.wait_for_timeout(200)
        pg2.click('.stab[data-tab="frame"]'); pg2.wait_for_timeout(200)
        pg2.click('#ratioGrid button[data-ratio="polaroid"]'); pg2.wait_for_timeout(350)
        pg2.fill('#memoInput', '2026 겨울, 우리 동네'); pg2.wait_for_timeout(500)
        pg2.click('#sheetClose'); pg2.wait_for_timeout(500)
        pg2.screenshot(path=os.path.join(SHOTDIR, 'retroon-polaroid.png'))
        print('saved', os.path.join(SHOTDIR, 'retroon-polaroid.png'))
        # 스크린샷 컨텍스트에서도 오류 0
        check('스크린샷 컨텍스트 콘솔·pageerror·404 0', not (l1['console'] or l1['pageerror'] or l1['bad'] or l1['failed'] or l2['console'] or l2['pageerror'] or l2['bad'] or l2['failed']),
              {'l1': l1['console'][:2] + l1['bad'][:2], 'l2': l2['console'][:2] + l2['bad'][:2]})
        ctx2.close()
        browser.close()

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
