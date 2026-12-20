#!/usr/bin/env python3
"""레트로ON v14 라이브 검증 — Playwright (390×844 · KO / EN / JA).

    python3 tools/verify_v14.py https://kiyoung762-design.github.io/retroon/ /workspace/downloads

v14 — 전 기능 100% 무료 선출시 (광고 0 · 결제창 0)
- 소스/캐시: index.html ?v=14 · sw.js retroon-shell-v14 · PRO·가격 문자열 0 · v13 잔존 0
- 잠금·PRO 배지·PRO 안내 모달·유료 가격 문구 DOM 0건 (선택자 0 · 보이는 글자/속성 0)
- 필름 10종 전부 무료 선택·저장 (기존 PRO 5종 포함 · PRO 모달 0 · 맛보기 1회 제한 0 · 연속 저장 무제한)
- 로고 각인 끄기 무료 상시: 끄면 미리보기·저장본에 각인 없음, 저장 후에도 꺼진 상태 유지(리셋 0),
  다시 켜기/끄기 자유 · 서명·위치 QR·동안 보정 접근 제한 0
- 하단 안내 "100% 무료 · 광고 없음 · 가입 없음 · 기기 내 처리(사진 서버 전송 0)" 3개국어 ·
  EN/JA 잔존 한글 0자 · 390px 가로 넘침 0 · 빈 광고 자리/광고 스크립트 0
- 콘솔 오류 0 · pageerror 0 · HTTP 4xx/5xx 0
- 대표 스크린샷: retroon-v14-home.png · retroon-v14-filters.png
"""
import sys, os, re, time, urllib.request, urllib.error
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'https://kiyoung762-design.github.io/retroon/'
if not URL.endswith('/'):
    URL += '/'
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
  let h = 0, sr = 0, sg = 0, sb = 0, n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) {
    h = (h * 31 + d[i] + d[i+1] * 3 + d[i+2] * 7) >>> 0;
    sr += d[i]; sg += d[i+1]; sb += d[i+2];
  }
  return {h, mean: Math.round((sr + sg + sb) / n / 3), w: c.width, hh: c.height};
}"""
def sig(page):
    return page.evaluate(SIG_JS)

# 로고 각인이 그려진 미리보기 캔버스 영역(rect)의 평균 밝기·대비 — 각인 유무 비교용
LOGO_REGION_JS = """() => {
  const c = document.getElementById('preview');
  const rect = JSON.parse(c.dataset.wmRects || '{}').logo;
  if (!rect) return null;
  const x = c.getContext('2d');
  const k = c.width / 1080;   // wmRects 는 1080 기준 좌표(3:4) — 미리보기 캔버스 폭에 맞춤
  const [rx, ry, rw, rh] = rect.map(v => Math.round(v * k));
  const pad = 6;
  const sx = Math.max(0, rx - pad), sy = Math.max(0, ry - pad);
  const sw = Math.min(c.width - sx, rw + pad * 2), sh = Math.min(c.height - sy, rh + pad * 2);
  if (sw <= 0 || sh <= 0) return null;
  const d = x.getImageData(sx, sy, sw, sh).data;
  let s = 0, mx = 0, n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i+1] + d[i+2]) / 3; s += v; if (v > mx) mx = v; }
  return {mean: +(s / n).toFixed(2), max: Math.round(mx), box: [sx, sy, sw, sh]};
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
      for (const c of n.childNodes) walk(c);
    }
  };
  walk(document.body);
  const attrs = [];
  document.querySelectorAll('*').forEach(el => {
    ['aria-label', 'title', 'placeholder', 'alt'].forEach(a => {
      const v = el.getAttribute(a); if (v) attrs.push(v);
    });
  });
  const vals = [];
  document.querySelectorAll('input[type="text"], textarea').forEach(el => { if (el.value) vals.push(el.value); });
  return { text: out.join('\\n'), attrs: attrs.join('\\n'), vals: vals.join('\\n'), title: document.title };
}"""

BANNED_RES = [
    re.compile(r'(?<![A-Za-z])PRO(?![A-Za-z])'),
    re.compile(r'1,000\s*원|3,000\s*원|4,000\s*원'),
    re.compile(r'\$\s?0\.99|\$\s?1\.99|\$\s?2\.99|¥\s?120|¥\s?360|¥\s?480'),
    re.compile(r'오픈\s*이벤트|Launch\s+Event|オープン記念'),
    re.compile(r'월\s*구독|평생\s*이용권|Monthly\s+Plan|Lifetime\s+Pass|月額プラン|買い切り'),
    re.compile(r'이용권|인앱\s*결제|구독|맛보기|(?<![A-Za-z])trial(?![A-Za-z])|お試し(?!ください)|利用券|アプリ内課金|Subscription|in-app\s+purchase|결제'),
]
KOREAN_RE = re.compile(r'[\uac00-\ud7a3\u1100-\u11ff\u3130-\u318f]')

def banned_hits(text):
    hits = []
    for r in BANNED_RES:
        for m in r.finditer(text or ''):
            hits.append(m.group(0))
    return sorted(set(hits))

SPEC = {
    'ko': {
        'note': '100% 무료 · 광고 없음 · 가입 없음 · 기기 내 처리(사진 서버 전송 0)',
        'logoNote': '끄고 싶으면 언제든 끌 수 있어요 · 무료',
        'savedWord': '저장했어요',
        'filters': ['98 디카', '서울 필름', '일회용 800', '카페 400', '흑백 400', '크림 웨딩', '홍대 밤', '여름 바닷가', '유럽 200', '노을 160'],
        'logoOffToast': '로고 각인을 껐어요',
        'logoOnToast': '로고 각인을 켰어요',
    },
    'en': {
        'note': '100% Free · No Ads · No Sign-up · On-device Processing (Zero Photo Uploads)',
        'logoNote': 'Turn it off anytime · Free',
        'savedWord': 'Saved',
        'filters': ['98 Digicam', 'Seoul Film', 'Disposable 800', 'Cafe 400', 'B&W 400', 'Cream Wedding', 'Hongdae Night', 'Summer Beach', 'Europe 200', 'Sunset 160'],
        'logoOffToast': 'Logo engraving off',
        'logoOnToast': 'Logo engraving on',
    },
    'ja': {
        'note': '100%無料 · 広告なし · 登録不要 · 端末内で処理(写真サーバー送信 0)',
        'logoNote': 'いつでもオフにできます · 無料',
        'savedWord': '保存しました',
        'filters': ['98 デジカメ', 'ソウルフィルム', '使い捨て 800', 'カフェ 400', 'モノクロ 400', 'クリームウェディング', '弘大の夜', '夏の海辺', 'ヨーロッパ 200', '夕焼け 160'],
        'logoOffToast': 'ロゴ刻印をオフにしました',
        'logoOnToast': 'ロゴ刻印をオンにしました',
    },
}
LOCALE = {'ko': 'ko-KR', 'en': 'en-US', 'ja': 'ja-JP'}
FILTER_IDS = ['d98', 'seoul', 'dispo800', 'cafe400', 'bw400', 'cream', 'hongdae', 'summer', 'europe', 'sunset160']
FORMER_PRO_IDS = ['cream', 'hongdae', 'summer', 'europe', 'sunset160']

def http_get(url):
    req = urllib.request.Request(url, headers={'Cache-Control': 'no-cache', 'User-Agent': 'retroon-verify-v14'})
    r = urllib.request.urlopen(req, timeout=30)
    return r.status, r.read().decode('utf-8', 'replace')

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
    page.wait_for_timeout(650)

def new_ctx(browser, lang, logs, downloads):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                              locale=LOCALE[lang], timezone_id='Asia/Seoul', accept_downloads=True)
    page = ctx.new_page()
    page.on('console', lambda m: logs['console'].append({'type': m.type, 'text': m.text}) if m.type == 'error' else None)
    page.on('pageerror', lambda e: logs['pageerror'].append(str(e)))
    page.on('response', lambda r: logs['bad'].append(f'{r.status} {r.url}') if r.status >= 400 else None)
    page.on('requestfailed', lambda r: logs['failed'].append(f'{r.url} {r.failure}'))
    page.on('download', lambda d: downloads.append(d))
    return ctx, page

def close_saved(page):
    if page.eval_on_selector('#savedBackdrop', 'el => !el.hidden'):
        page.click('#savedClose')
        page.wait_for_timeout(220)

def save_once(page, downloads, expect_jpg=True):
    """셔터 클릭 → 저장 완료 모달 → 다운로드 파일 확인 후 모달 닫기."""
    before = len(downloads)
    page.click('#shutterBtn')
    page.wait_for_function("() => !document.getElementById('savedBackdrop').hidden", timeout=10000)
    page.wait_for_timeout(300)
    deadline = time.time() + 4
    while len(downloads) <= before and time.time() < deadline:
        page.wait_for_timeout(120)
    ok_dl = len(downloads) > before
    dl = downloads[-1] if ok_dl else None
    info = {'dl': ok_dl, 'name': None, 'magic': None, 'size': 0, 'toast': page.inner_text('#toast'),
            'saved_meta': page.inner_text('#savedMeta'),
            'pro_modal': page.evaluate("() => !!document.getElementById('proBackdrop') || !!document.querySelector('.pro-modal')"),
            'saved_open': page.eval_on_selector('#savedBackdrop', 'el => !el.hidden')}
    if dl is not None:
        info['name'] = dl.suggested_filename
        try:
            path = dl.path()
            with open(path, 'rb') as f:
                head = f.read(8)
            info['magic'] = head.hex()
            info['size'] = os.path.getsize(path)
        except Exception as e:
            info['err'] = repr(e)
    return info

def main():
    # ───────── 0) 소스·캐시 정적 검사 ─────────
    srcs = {}
    for f in ['index.html', 'sw.js', 'js/app.js', 'css/app.css']:
        try:
            code, text = http_get(URL + f)
            srcs[f] = text
            check(f'[{f}] HTTP 200 · {len(text):,} bytes', code == 200 and len(text) > 1000, f'HTTP {code}')
        except Exception as e:
            srcs[f] = ''
            check(f'[{f}] HTTP 200', False, repr(e))

    idx, sw, app, css = srcs['index.html'], srcs['sw.js'], srcs['js/app.js'], srcs['css/app.css']
    check('v14 캐시 — index.html ?v=14 (css·js·vendor·splash) · ?v=13 잔존 0',
          'css/app.css?v=14' in idx and 'js/app.js?v=14' in idx and 'vendor/qrcode.js?v=14' in idx
          and 'splash_cover.jpg?v=14' in idx and '?v=13' not in idx,
          f"css v14 {'css/app.css?v=14' in idx} / js v14 {'js/app.js?v=14' in idx} / v13 {idx.count('?v=13')}")
    check('v14 서비스워커 — retroon-shell-v14 · v13 잔존 0 · 프리캐시 ?v=14',
          "retroon-shell-v14" in sw and "retroon-shell-v13" not in sw and '?v=13' not in sw and './js/app.js?v=14' in sw and './css/app.css?v=14' in sw,
          f"cache v14 {'retroon-shell-v14' in sw} / v13 {sw.count('retroon-shell-v13')} / v13q {sw.count('?v=13')}")
    app_banned = banned_hits(app)
    check('v14 소스 — 앱 JS에 PRO·가격·구독·맛보기 문자열 0 · proBackdrop/proTaste 잔존 0',
          not app_banned and 'proBackdrop' not in app and 'proTaste' not in app and 'openProModal' not in app and 'pro-modal' not in app,
          f'hits {app_banned[:6]} / proBackdrop {app.count("proBackdrop")} / proTaste {app.count("proTaste")}')
    idx_nocomment = re.sub(r'<!--[\s\S]*?-->', '', re.sub(r'<svg[\s\S]*?</svg>', '', idx))
    idx_banned = banned_hits(idx_nocomment)
    check('v14 소스 — index.html에 PRO 배지·결제 모달·가격 문구 0 · 빈 광고 박스/광고 스크립트 0',
          not idx_banned and 'proBackdrop' not in idx and 'wm-pro-pill' not in idx and 'adsbygoogle' not in idx_nocomment.lower()
          and 'admob' not in idx_nocomment.lower() and 'googlesyndication' not in idx_nocomment.lower()
          and '<ins' not in idx_nocomment.lower() and '<iframe' not in idx_nocomment.lower(),
          f'hits {idx_banned[:6]} / proBackdrop {idx.count("proBackdrop")}')
    check('v14 소스 — CSS에 PRO 배지·요금표·결제 모달 규칙 0 (.fchip .pro · .fsep · .wm-pro-pill · .plan)',
          not any(k in css for k in ['.fchip .pro', '.fsep', '.wm-pro-pill', '.plan-row', '.pro-modal', '.pro-badge', '.btn-primary']),
          '')
    try:
        code, priv = http_get(URL + 'privacy.html')
        check('v14 privacy.html — HTTP 200 · 유료 이용권/인앱결제 문구 제거 · 100% 무료·광고 없음(3개국어)',
              code == 200 and '유료 이용권은' not in priv and 'Paid passes are' not in priv and '有料パスはGoogle Play' not in priv
              and '맛보기 사용 여부' not in priv and 'trial-use flags' not in priv and 'お試し利用の有無' not in priv
              and priv.count('100% 무료') >= 1 and priv.count('100% free') >= 1 and priv.count('100%無料') >= 1,
              f'HTTP {code}')
    except Exception as e:
        check('v14 privacy.html — HTTP 200 · 유료 문구 제거', False, repr(e))

    with sync_playwright() as p:
        browser = p.chromium.launch()

        for lang in ['ko', 'en', 'ja']:
            spec = SPEC[lang]
            logs = {'console': [], 'pageerror': [], 'bad': [], 'failed': []}
            downloads = []
            ctx, page = new_ctx(browser, lang, logs, downloads)
            resp = page.goto(URL + (f'?lang={lang}' if lang != 'ko' else ''), wait_until='networkidle')
            wait_ready(page)
            tag = f'[{lang.upper()}]'

            # ───────── 1) 홈 + 하단 100% 무료 안내 ─────────
            note = page.evaluate("""() => {
              const span = document.querySelector('.local-note span');
              const wrap = document.querySelector('.local-note');
              const r = span.getBoundingClientRect(), w = wrap.getBoundingClientRect();
              const cs = getComputedStyle(span);
              const lh = parseFloat(cs.lineHeight) || 14;
              return {text: span.innerText.trim(), w: Math.round(r.width), h: Math.round(r.height),
                      left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom),
                      wrapSW: wrap.scrollWidth, wrapCW: wrap.clientWidth,
                      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, vh: innerHeight,
                      vis: r.width > 0 && r.height > 0 && cs.display !== 'none' && parseFloat(cs.opacity) > 0,
                      lines: Math.round(r.height / lh)};
            }""")
            check(f'{tag} 하단 안내 — "{spec["note"]}" · 보임 · 390px 화면 안 · 가로 넘침 0 · 1~2줄',
                  note['text'] == spec['note'] and note['vis'] and note['left'] >= -1 and note['right'] <= 391
                  and note['bottom'] <= note['vh'] + 1 and note['sw'] <= 390 and note['wrapSW'] <= note['wrapCW'] + 1 and note['lines'] <= 2,
                  note)

            # ───────── 2) 잠금·PRO·가격 DOM 0건 ─────────
            dom = page.evaluate("""() => {
              const sels = ['#proBackdrop', '.pro-modal', '.pro-badge', '.pro-list', '.pro-chip', '.plan', '.plan-row',
                            '.wm-pro-pill', '.fchip .pro', '.fsep', '.btn-primary', '[id^="pro"]',
                            'ins.adsbygoogle', '.adsbygoogle', '[id*="admob" i]', '[class*="admob" i]', '.ad-slot', '#adSlot'];
              const counts = {};
              sels.forEach(s => { counts[s] = document.querySelectorAll(s).length; });
              const chips = Array.from(document.querySelectorAll('.fchip')).map(b => ({
                id: b.dataset.id, text: b.innerText.trim(), aria: b.getAttribute('aria-label') || '',
                hasPro: !!b.querySelector('.pro'), disabled: b.disabled,
                checked: b.getAttribute('aria-checked')
              }));
              return {counts, chips, chipCount: chips.length,
                      stripChildren: document.getElementById('filterStrip').children.length,
                      htmlSw: document.documentElement.scrollWidth,
                      homeVisible: document.getElementById('savedBackdrop').hidden && document.getElementById('sheet').hidden};
            }""")
            nonzero = {k: v for k, v in dom['counts'].items() if v}
            check(f'{tag} 잠금 아이콘·PRO 배지·PRO 안내 모달·요금표·빈 광고 자리 DOM 0건',
                  not nonzero, f'nonzero {nonzero}')
            chip_names = [c['text'].split('\n')[0].strip() for c in dom['chips']]
            # 필름 칩 텍스트는 이름 + (혹시 남은 배지) — 줄바꿈 제거 후 이름만 비교
            chip_texts = [c['text'].replace('\n', '').strip() for c in dom['chips']]
            check(f'{tag} 필름 필터 10종 칩 — 10개 · PRO 배지 0 · 비활성 0 · 이름 10종 일치',
                  dom['chipCount'] == 10 and dom['stripChildren'] == 10
                  and all(not c['hasPro'] and not c['disabled'] for c in dom['chips'])
                  and all(banned_hits(c['aria']) == [] for c in dom['chips'])
                  and all(n in ct for n, ct in zip(spec['filters'], chip_texts)),
                  f"count {dom['chipCount']}/strip {dom['stripChildren']} / names {chip_texts}")

            col = page.evaluate(COLLECT_JS)
            col_all = col['text'] + '\n' + col['attrs'] + '\n' + col['vals'] + '\n' + col['title']
            hits = banned_hits(col_all)
            check(f'{tag} 홈 화면 보이는 글자·aria/title/placeholder/alt·입력값 — PRO/가격/구독/결제/맛보기 0건',
                  not hits, f'hits {hits[:8]}')
            if lang in ('en', 'ja'):
                ko = KOREAN_RE.findall(col_all)
                check(f'{tag} 잔존 한글 0자 (홈 텍스트·속성·입력값·제목)',
                      not ko, f'korean {sorted(set(ko))[:12]}')

            # ───────── 3) 대표 스크린샷 (KO) ─────────
            if lang == 'ko':
                home_png = os.path.join(SHOTDIR, 'retroon-v14-home.png')
                page.screenshot(path=home_png)
                try:
                    from PIL import Image
                    im = Image.open(home_png)
                    dims = im.size
                except Exception:
                    dims = (0, 0)
                check('v14 대표 스크린샷 retroon-v14-home.png — 390×844 @2x (780×1688) · 저장',
                      dims == (780, 1688) and os.path.getsize(home_png) > 150000,
                      f'{dims} / {os.path.getsize(home_png) if os.path.exists(home_png) else 0:,}B')

            # ───────── 4) 필름 10종 전체 선택 가능 (기존 PRO 5종 포함) ─────────
            hashes = []
            sel_ok = True
            sel_detail = []
            for fid in FILTER_IDS:
                page.click(f'.fchip[data-id="{fid}"]')
                page.wait_for_timeout(300)
                st = page.evaluate("""(id) => {
                  const b = document.querySelector('.fchip[data-id="' + id + '"]');
                  const c = document.getElementById('preview');
                  return {checked: b.getAttribute('aria-checked'), active: b.classList.contains('is-active'),
                          disabled: b.disabled, pro: !!b.querySelector('.pro'), logo: c.dataset.logo};
                }""", fid)
                s = sig(page)
                hashes.append(s['h'])
                ok1 = st['checked'] == 'true' and st['active'] and not st['disabled'] and not st['pro']
                sel_ok = sel_ok and ok1
                sel_detail.append((fid, ok1, s['h']))
            uniq = len(set(hashes))
            check(f'{tag} 필름 10종 전부 선택 가능 — 칩 클릭 시 aria-checked/is-active 전환 · 10종 모두 다른 결과(해시 {uniq}/10)',
                  sel_ok and uniq == 10, f'ok {sel_ok} / uniq {uniq} / {sel_detail[:3]}')

            if lang == 'ko':
                # 스트립을 오른쪽 끝(기존 PRO 5종)으로 스크롤해 대표 'filters' 스크린샷
                page.click('.fchip[data-id="sunset160"]')
                page.wait_for_timeout(320)
                page.evaluate("() => { const s = document.getElementById('filterStrip'); s.scrollTo({left: s.scrollWidth, behavior: 'instant'}); }")
                page.wait_for_timeout(420)
                page.evaluate("() => { window.scrollTo(0, 0); }")
                fp = os.path.join(SHOTDIR, 'retroon-v14-filters.png')
                page.screenshot(path=fp)
                strip = page.evaluate("""() => {
                  const s = document.getElementById('filterStrip');
                  const chips = Array.from(s.querySelectorAll('.fchip')).map(b => {
                    const r = b.getBoundingClientRect();
                    return {id: b.dataset.id, text: b.innerText.trim(), inView: r.right > 0 && r.left < 390, hasPro: !!b.querySelector('.pro')};
                  });
                  return {scrollLeft: Math.round(s.scrollLeft), max: Math.round(s.scrollWidth - s.clientWidth),
                          inView: chips.filter(c => c.inView).map(c => c.id), anyPro: chips.some(c => c.hasPro)};
                }""")
                try:
                    from PIL import Image
                    dims2 = Image.open(fp).size
                except Exception:
                    dims2 = (0, 0)
                check('v14 대표 스크린샷 retroon-v14-filters.png — 필터 스트립 오른쪽 끝(기존 PRO 5종) 표시 · PRO 배지 0 · 780×1688',
                      dims2 == (780, 1688) and os.path.getsize(fp) > 150000 and strip['scrollLeft'] >= strip['max'] - 2
                      and 'sunset160' in strip['inView'] and not strip['anyPro'],
                      f'{dims2} / {os.path.getsize(fp) if os.path.exists(fp) else 0:,}B / inView {strip["inView"]}')

            # ───────── 5) 기존 PRO 필터 저장 — 무제한·결제창 0 ─────────
            if lang == 'ko':
                saves = []
                for fid in FORMER_PRO_IDS:
                    page.click(f'.fchip[data-id="{fid}"]')
                    page.wait_for_timeout(260)
                    inf = save_once(page, downloads)
                    saves.append((fid, inf))
                    close_saved(page)
            else:
                saves = []
                for fid in ['cream', 'hongdae']:
                    page.click(f'.fchip[data-id="{fid}"]')
                    page.wait_for_timeout(260)
                    inf = save_once(page, downloads)
                    saves.append((fid, inf))
                    close_saved(page)
            ok_saves = all(
                inf['dl'] and inf['name'] and re.match(r'^retroon_\d{8}_\d{6}\.jpg$', inf['name'])
                and str(inf['magic'] or '').startswith('ffd8ff') and inf['size'] > 50000
                and inf['saved_open'] and not inf['pro_modal']
                and spec['savedWord'] in inf['toast'] and banned_hits(inf['toast']) == []
                and 'JPG' in inf['saved_meta'] and '1080×1440' in inf['saved_meta']
                for _, inf in saves
            )
            check(f'{tag} 기존 PRO 필터 {len(saves)}종 연속 저장 — 전부 무료 · 다운로드 JPG 매직 · 저장 완료 모달 · PRO 결제창 0 · 맛보기/이용권 토스트 0',
                  len(saves) == (5 if lang == 'ko' else 2) and ok_saves,
                  [(fid, inf['name'], str(inf['magic'])[:6], inf['size'], inf['saved_meta'][:30], inf['toast'][:44], inf['pro_modal']) for fid, inf in saves])

            # ───────── 6) 로고 각인 끄기 — 무료 상시 · 저장 후에도 유지 ─────────
            # 깨끗한 기준: '98 디카 선택 · 시트 닫힘 상태
            page.click('.fchip[data-id="d98"]')
            page.wait_for_timeout(360)
            base = page.evaluate("""() => {
              const c = document.getElementById('preview');
              return {logo: c.dataset.logo, corner: c.dataset.logoCorner, h: null};
            }""")
            sig_on = sig(page)['h']
            reg_on = page.evaluate(LOGO_REGION_JS)
            page.click('.tool[data-sheet="stamp"]')
            page.wait_for_timeout(420)
            sheet1 = page.evaluate("""() => {
              const t = document.getElementById('logoOffToggle');
              const n = document.getElementById('logoFreeNote');
              const card = document.getElementById('wmLogoCard');
              return {hidden: document.getElementById('sheet').hidden, checked: t && t.getAttribute('aria-checked'),
                      aria: t && t.getAttribute('aria-label'), note: n ? n.innerText.trim() : null,
                      proPill: card ? card.querySelectorAll('.wm-pro-pill').length : -1,
                      cardHits: card ? card.innerText : ''};
            }""")
            check(f'{tag} 날짜 탭 — 로고 각인 끄기 무료 스위치(기본 ON) · PRO 배지 0 · 안내 "{spec["logoNote"]}"',
                  not sheet1['hidden'] and sheet1['checked'] == 'false' and sheet1['proPill'] == 0
                  and sheet1['note'] == spec['logoNote'] and banned_hits(sheet1['cardHits']) == []
                  and banned_hits(sheet1['aria'] or '') == [],
                  sheet1)
            col2 = page.evaluate(COLLECT_JS)
            hits2 = banned_hits(col2['text'] + '\n' + col2['attrs'] + '\n' + col2['vals'] + '\n' + col2['title'])
            check(f'{tag} 날짜 탭(서명·로고·위치 QR) 보이는 글자·속성 — PRO/가격/구독/결제/맛보기 0건', not hits2, f'hits {hits2[:8]}')
            if lang in ('en', 'ja'):
                ko2 = KOREAN_RE.findall(col2['text'] + '\n' + col2['attrs'] + '\n' + col2['vals'])
                check(f'{tag} 날짜 탭 잔존 한글 0자', not ko2, f'korean {sorted(set(ko2))[:12]}')

            # 끄기 클릭 → 무료 토스트 → 시트 닫고 미리보기 dataset.logo = off
            page.click('#logoOffToggle')
            page.wait_for_timeout(360)
            off_state = page.evaluate("""() => {
              const c = document.getElementById('preview');
              return {checked: document.getElementById('logoOffToggle').getAttribute('aria-checked'),
                      logo: c.dataset.logo, toast: document.getElementById('toast').innerText,
                      modal: !!document.querySelector('#proBackdrop, .pro-modal')};
            }""")
            page.click('#sheetClose')
            page.wait_for_timeout(520)
            sig_off = sig(page)['h']
            reg_off = page.evaluate(LOGO_REGION_JS)
            check(f'{tag} 로고 각인 끄기 클릭 — 즉시 OFF(무료) · PRO 모달 0 · 토스트 "{spec["logoOffToast"]}" · 미리보기 각인 제거 확인',
                  off_state['checked'] == 'true' and off_state['logo'] == 'off' and not off_state['modal']
                  and spec['logoOffToast'] in off_state['toast'] and banned_hits(off_state['toast']) == []
                  and sig_off != sig_on,
                  f"state {off_state} / sig {sig_on}→{sig_off}")

            # 끈 상태로 저장 1 → 저장 후에도 OFF 유지 (v13 맛보기처럼 리셋되지 않음)
            inf1 = save_once(page, downloads)
            close_saved(page)
            page.wait_for_timeout(260)
            after1 = page.evaluate("""() => { const c = document.getElementById('preview'); return {logo: c.dataset.logo}; }""")
            # 저장 2 (같은 OFF 상태로 연속 저장 — 무제한)
            inf2 = save_once(page, downloads)
            close_saved(page)
            page.wait_for_timeout(260)
            after2 = page.evaluate("""() => { const c = document.getElementById('preview'); return {logo: c.dataset.logo}; }""")
            check(f'{tag} 로고 각인 끈 채 연속 2회 저장 — 다운로드 2 · PRO 모달 0 · 저장 완료 후에도 OFF 유지(리셋 0)',
                  inf1['dl'] and inf2['dl'] and not inf1['pro_modal'] and not inf2['pro_modal']
                  and str(inf1['magic'] or '').startswith('ffd8ff') and str(inf2['magic'] or '').startswith('ffd8ff')
                  and after1['logo'] == 'off' and after2['logo'] == 'off'
                  and spec['savedWord'] in inf1['toast'] and spec['savedWord'] in inf2['toast'],
                  f"dl {inf1['dl']}/{inf2['dl']} magic {str(inf1['magic'])[:6]}/{str(inf2['magic'])[:6]} after {after1['logo']}/{after2['logo']} toast '{inf1['toast'][:40]}'")

            # 다시 켜기 → OFF 상태에서 켜기/끄기 자유 (제한·모달 0)
            page.click('.tool[data-sheet="stamp"]')
            page.wait_for_timeout(360)
            page.click('#logoOffToggle')   # ON
            page.wait_for_timeout(300)
            on_state = page.evaluate("""() => { const c = document.getElementById('preview'); return {checked: document.getElementById('logoOffToggle').getAttribute('aria-checked'), logo: c.dataset.logo, toast: document.getElementById('toast').innerText, modal: !!document.querySelector('#proBackdrop, .pro-modal')}; }""")
            page.click('#logoOffToggle')   # 다시 OFF
            page.wait_for_timeout(300)
            off2_state = page.evaluate("""() => { const c = document.getElementById('preview'); return {checked: document.getElementById('logoOffToggle').getAttribute('aria-checked'), logo: c.dataset.logo, toast: document.getElementById('toast').innerText, modal: !!document.querySelector('#proBackdrop, .pro-modal')}; }""")
            page.click('#logoOffToggle')   # 원래 기본 ON으로 복귀
            page.wait_for_timeout(300)
            back_on = page.evaluate("""() => { const c = document.getElementById('preview'); return {checked: document.getElementById('logoOffToggle').getAttribute('aria-checked'), logo: c.dataset.logo}; }""")
            check(f'{tag} 로고 각인 켜기/끄기 반복 자유 — ON·OFF·ON 전환 정상 · PRO 모달 0 · 토스트 번역',
                  on_state['checked'] == 'false' and on_state['logo'] == 'on' and spec['logoOnToast'] in on_state['toast'] and not on_state['modal']
                  and off2_state['checked'] == 'true' and off2_state['logo'] == 'off' and spec['logoOffToast'] in off2_state['toast'] and not off2_state['modal']
                  and back_on['checked'] == 'false' and back_on['logo'] == 'on',
                  f"on {on_state} / off {off2_state} / back {back_on}")

            # ───────── 7) 워터마크·동안 보정 접근 제한 0 (서명 · 위치 QR · 동안) ─────────
            page.fill('#sigInput', 'TEST')   # 입력하면 서명 워터마크가 자동 ON
            page.wait_for_timeout(420)
            if page.evaluate("() => document.getElementById('sigToggle').getAttribute('aria-checked')") != 'true':
                page.click('#sigToggle')
                page.wait_for_timeout(320)
            page.fill('#qrLabelInput', 'Cafe')
            page.wait_for_timeout(200)
            page.click('#qrToggle')
            page.wait_for_timeout(360)
            wm_state = page.evaluate("""() => {
              const c = document.getElementById('preview');
              return {sig: document.getElementById('sigToggle').getAttribute('aria-checked'), sigCorner: c.dataset.sigCorner,
                      qr: document.getElementById('qrToggle').getAttribute('aria-checked'), qrOn: c.dataset.qrOn,
                      modal: !!document.querySelector('#proBackdrop, .pro-modal')};
            }""")
            # 효과/보정 탭: 동안 보정 슬라이더 자유 조작
            page.click('.stab[data-tab="grade"]')
            page.wait_for_timeout(220)
            page.evaluate("""() => { const r = document.getElementById('youthRange'); r.value = 80; r.dispatchEvent(new Event('input', {bubbles: true})); }""")
            page.wait_for_timeout(320)
            youth = page.evaluate("""() => ({val: document.getElementById('youthVal').innerText, valRange: document.getElementById('youthRange').value, modal: !!document.querySelector('#proBackdrop, .pro-modal'), disabled: document.getElementById('youthRange').disabled})""")
            check(f'{tag} 서명·위치 QR·동안 보정 전부 무료 접근 — 서명 ON · QR ON · 동안 80% · PRO 모달 0',
                  wm_state['sig'] == 'true' and wm_state['sigCorner'] and wm_state['qr'] == 'true' and wm_state['qrOn'] == 'on'
                  and not wm_state['modal'] and youth['val'] == '80%' and not youth['modal'] and not youth['disabled'],
                  f'{wm_state} / youth {youth}')
            # 되돌리기 (서명·QR OFF, 동안 0) — 이후 상태 깨끗하게
            page.click('.stab[data-tab="stamp"]'); page.wait_for_timeout(220)
            page.click('#sigToggle'); page.wait_for_timeout(160)
            page.click('#qrToggle'); page.wait_for_timeout(160)
            page.evaluate("""() => { const r = document.getElementById('youthRange'); r.value = 0; r.dispatchEvent(new Event('input', {bubbles: true})); }""")
            page.wait_for_timeout(150)
            page.click('#sheetClose')
            page.wait_for_timeout(360)

            # ───────── 8) 프레임 탭: 에디션 30종 · 분할 15종 잠금 0 ─────────
            page.click('.tool[data-sheet="frame"]')
            page.wait_for_timeout(380)
            page.click('.ftab[data-ftab="edition"]')
            page.wait_for_timeout(260)
            ed = page.evaluate("""() => ({
              editions: document.querySelectorAll('#editionGrid button').length,
              styleStrips: ['newsStyleStrip','bromideStyleSeg','magStyleSeg','cassetteStyleSeg','cinemaStyleStrip','cdStyleStrip'].map(id => document.getElementById(id) ? document.getElementById(id).querySelectorAll('button').length : 0),
              locks: document.querySelectorAll('.pro, .pro-badge, .wm-pro-pill, .fsep, #proBackdrop, .pro-modal').length,
              disabled: Array.from(document.querySelectorAll('#editionGrid button')).filter(b => b.disabled || b.getAttribute('aria-disabled') === 'true').length
            })""")
            page.click('.ftab[data-ftab="collage"]')
            page.wait_for_timeout(260)
            colg = page.evaluate("""() => ({layouts: document.querySelectorAll('#collageGrid .cbtn').length,
              locks: document.querySelectorAll('.pro, .pro-badge, .wm-pro-pill, .fsep, #proBackdrop, .pro-modal').length,
              disabled: Array.from(document.querySelectorAll('#collageGrid .cbtn')).filter(b => b.disabled).length})""")
            check(f'{tag} 프레임 — 에디션 30종(6×5) · 분할 콜라주 15종 전부 잠금 0 · 비활성 0',
                  ed['editions'] == 6 and ed['styleStrips'] == [5, 5, 5, 5, 5, 5] and ed['locks'] == 0 and ed['disabled'] == 0
                  and colg['layouts'] == 15 and colg['locks'] == 0 and colg['disabled'] == 0,
                  f'ed {ed} / collage {colg}')
            page.click('#sheetClose')
            page.wait_for_timeout(300)

            # ───────── 9) 종합 오류·넘침 0 ─────────
            fin = page.evaluate("""() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
              errors: null})""")
            check(f'{tag} 콘솔 오류 0 · pageerror 0 · HTTP 4xx/5xx 0 · 요청 실패 0 · 390px 가로 넘침 0',
                  not logs['console'] and not logs['pageerror'] and not logs['bad'] and not logs['failed'] and fin['sw'] <= 390,
                  f"console {logs['console'][:2]} / pageerror {logs['pageerror'][:2]} / bad {logs['bad'][:2]} / failed {logs['failed'][:2]} / sw {fin['sw']}")
            ctx.close()

        browser.close()

    total = len(results)
    npass = sum(1 for r in results if r['ok'])
    print(f'\n=== RETROON v14 VERIFY: {npass}/{total} PASS ===')
    for r in results:
        if not r['ok']:
            print('FAILED:', r['name'], '—', r['detail'][:300])
    sys.exit(0 if npass == total else 1)

if __name__ == '__main__':
    main()
