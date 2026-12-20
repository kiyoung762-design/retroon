#!/usr/bin/env python3
"""레트로ON 다국어(EN / JA) 라이브 검증 — Playwright (390×844).

    python3 tools/verify_i18n.py https://kiyoung762-design.github.io/retroon/ /workspace/downloads

- ?lang=en · ?lang=ja 진입: 타이틀·브랜드·샘플·필름 10종·도구 바·시트·모달·토스트 전부 번역
- 화면·시트·모달에 남은 한글 0자 (텍스트 노드 · aria-label/title/placeholder/alt · 입력값 · title)
- 헤더/도구/시트/모달 넘침·잘림 0 · 한 줄 유지 · 390px 페이지 가로 넘침 0
- 에디션 6종 기본 프리셋(신문 DAILY RETRO / 思い出日報 등) 언어별 전환 + 직접 수정값은 유지
- 타임머신 PRO · Coming Soon / PRO · まもなく公開 + 6종 라벨 + 안내 토스트
- v11 앱 실행 표지(스플래시) — v9 타이포 표지 복원: EN/JA 워드마크(RetroON / レトロON)·태그라인(90s Film Camera / 90年代フィルムカメラ) 번역 · aria/alt 번역 · 잔존 한글 0자 · 탭 즉시 닫힘 · 스크린샷 retroon-en-splash.png · retroon-ja-splash.png
- v11 깨끗한 첫 화면 — 표지가 닫힌 뒤 기본 샘플 사진 · 오버레이 기본 숨김(is-clean) · 잔존 한글 0자
- v12 오프닝 음성 — EN/JA 표지를 탭해 닫으면 그 언어의 안내 음성(intro_en.mp3 · intro_ja.mp3) 1회 재생 · 재생 중 · 길이 ~2초 · ?v=12
- v8 AI 지우개(PRO · Soon / PRO · 公開予定) 티저 시트 번역 · 토스트 · 한글 0자 · 톡톡 보정 0건
- v7 워터마크 3종: 서명 · 로고 각인 · 위치 QR 번역 라벨, 한글 0자, 기본값(로고 ON · 서명/QR OFF · EN/JA 기본 구글맵)
- JPG/PNG 저장(매직 바이트 · PIL verify · 1080×1440) · 저장 완료 미리보기 · PRO 모달 · 필름롤
- KO → EN → JA → KO 순환 토글 · localStorage 유지 · URL ?lang= 우선순위 · navigator.language 추론
- 콘솔 오류 0 · pageerror 0 · HTTP 4xx/5xx 0
- 검수 스크린샷: retroon-en-camera.png · retroon-en-newspaper.png · retroon-en-timemachine.png ·
  retroon-ja-camera.png · retroon-ja-newspaper.png
"""
import sys, os, json, re, time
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

SPEC = {
    'en': {
        'title': 'RetroON — Retro Film Camera',
        'brand': 'RetroON',
        'code': 'EN',
        'sample': 'Sample 1/4 · Cafe Latte',
        'tools': ['Effects', 'Adjust', 'Date', 'Frame', 'Eraser'],
        'filters': ['98 Digicam', 'Seoul Film', 'Disposable 800', 'Cafe 400', 'B&W 400', 'Cream Wedding', 'Hongdae Night', 'Summer Beach', 'Europe 200', 'Sunset 160'],
        'ftabs': ['Classic', 'Edition', 'Collage', 'Time Machine'],
        'editions': ['Newspaper', 'Bromide', 'Magazine', 'Cassette', 'Cinema Poster', 'CD Label'],
        'news': {'masthead': 'DAILY RETRO', 'headline': 'WHAT A DAY!', 'caption': 'Today’s star in the spotlight'},
        'presets': {'bromideTitle': 'STAR OF TODAY', 'magTitle': 'PERSON OF THE YEAR', 'cassetteTitle': 'OUR WINTER', 'cassetteArtist': 'Star of Today',
                    'cinemaTitle': 'WINTER MIRACLE', 'cinemaCast': 'Starring Today’s Star', 'cinemaCopy': 'A heartwarming holiday hit!',
                    'cdTitle': 'WINTER MIXTAPE', 'cdLine': '2026.12 · My Winter Picks'},
        'tmBadge': 'PRO · Coming Soon',
        'tmLabels': ['70s Boy Uniform', '70s Girl Uniform', '90s Boy Uniform', '90s Girl Uniform', '80s City Bus', '90s Dabang'],
        'tmTitle': 'AI Time Machine · Coming Soon',
        'tmToast': 'AI Time Machine is coming soon!',
        'comicBadge': 'PRO · Coming Soon', 'comicTitle': '3D Storybook · Cinema Anime', 'comicToast': 'AI Comic & Anime is coming soon!',
        'halation': 'Halation', 'leakLabels': ['None', 'Left', 'Right', 'Top', 'Diag', 'Random'],
        'styleLabels': {
            'nstyle': ['Classic Broadsheet', 'Sports Scoop', 'Extra Edition', '90s Weekend Color', 'Retro Tabloid'],
            'bstyle': ['90s Teen', '80s Idol', 'Youth Romance', 'Concert Special', 'B&W Portrait'],
            'mstyle': ['Fashion Modern', 'Interview', 'Cinema Look', 'Street Mag', 'Travel Essay'],
            'cstyle': ['90s Pop', 'Night Drive', 'Indie Tape', 'Neon City Pop', 'Cream Ballad'],
            'fstyle': ['Big Release Classic', 'Youth Melodrama', 'Noir Thriller', 'Action Blockbuster', 'Indie Film Fest'],
            'dstyle': ['Winter Mixtape', 'Y2K Hologram', 'Clear Crystal', 'B&W Demo CD', 'Gold Best'],
        },
        'proTexts': ['Monthly Plan', 'Lifetime Ownership', '₩2,500', 'Continue with Free Films'],
        'rollTotal': '3 photos',
        'aiEraser': {'title': 'AI Eraser', 'badge': 'PRO · Soon', 'head': 'AI Eraser Preview', 'desc': 'Remove people, poles & distractions seamlessly with AI. Coming soon to PRO.', 'aria': 'AI Eraser coming soon to PRO notice', 'toast': 'AI Eraser is coming soon to PRO!'},
        'savedDesc': 'press and hold',
        'wm': {
            'head': 'Watermark', 'sigTitle': 'My Signature', 'logoTitle': 'Logo Engraving', 'logoOff': 'Turn Off Logo', 'qrTitle': 'Location QR Watermark',
            'notice': 'Off by default. Turn it on only at a café or travel spot.', 'gps': 'Turn On with Current Location (GPS)',
            'styles': ['Typewriter', 'Handwriting', 'Orange Stamp'], 'poss': ['Bottom Left', 'Bottom Right', 'Top Left', 'Top Right'],
            'maps': ['Google Maps', 'Kakao Maps', 'Naver Map'],
            'qrToast': 'Location QR watermark on · Google Maps',
        },
        'deleteArmed': 'Tap Again to Delete',
        'splashAlt': 'A photographer holding a silver film camera shoots a passing woman in a golden-hour Seoul alley', 'splashAria': 'RetroON cover — tap to close', 'brandTitle': 'Replay cover',
        'splashWord': 'RetroON', 'splashTag': '90s Film Camera',
    },
    'ja': {
        'title': 'レトロON — エモいフィルムカメラ',
        'brand': 'レトロON',
        'code': 'JA',
        'sample': 'サンプル 1/4 · カフェラテ',
        'tools': ['エフェクト', '補正', '日付', 'フレーム', '消しゴム'],
        'filters': ['98 デジカメ', 'ソウルフィルム', '使い捨て 800', 'カフェ 400', 'モノクロ 400', 'クリームウェディング', '弘大の夜', '夏の海辺', 'ヨーロッパ 200', '夕焼け 160'],
        'ftabs': ['クラシック', 'エディション', 'コラージュ', 'タイムマシン'],
        'editions': ['新聞', 'ブロマイド', '雑誌', 'カセット', '映画ポスター', 'CDラベル'],
        'news': {'masthead': '思い出日報', 'headline': 'ついにやった！', 'caption': '今日の主役、カメラの前に立つ'},
        'presets': {'bromideTitle': '今日の主役', 'magTitle': '今年の人', 'cassetteTitle': '私たちの冬', 'cassetteArtist': '今日の主役',
                    'cinemaTitle': '冬の奇跡', 'cinemaCast': '主演 今日の主役', 'cinemaCopy': '笑いと感動の話題作！',
                    'cdTitle': '冬ミックステープ', 'cdLine': '2026.12 · わたしの選曲'},
        'tmBadge': 'PRO · まもなく公開',
        'tmLabels': ['70s 男子制服', '70s 女子制服', '90s 男子制服', '90s 女子制服', '80s 市内バス', '90s 喫茶店'],
        'tmTitle': 'AIタイムマシン · アップデート予定',
        'tmToast': 'AIタイムマシンはまもなくアップデート予定です！',
        'comicBadge': 'PRO · まもなく公開', 'comicTitle': 'シネマアニメ風 · 光と夕焼け', 'comicToast': 'AIアニメ変換はまもなくアップデート予定です！',
        'halation': 'ハレーション', 'leakLabels': ['なし', '左', '右', '上', '斜め', 'ランダム'],
        'styleLabels': {
            'nstyle': ['王道朝刊', 'スポーツ特ダネ', '緊急号外 特報', '90s 週末カラー版', 'レトロタブロイド'],
            'bstyle': ['90s ティーン', '80s アイドル', '青春ムービー', 'コンサート記念', 'モノクログラビア'],
            'mstyle': ['ファッション・モダン', '人物インタビュー', 'シネマ・ルック', 'ストリート誌', '旅のエッセイ'],
            'cstyle': ['90s 歌謡', '夜のドライブ', 'インディーズテープ', 'ネオン・シティポップ', 'クリーム・バラード'],
            'fstyle': ['大公開クラシック', '青春メロドラマ', 'ノワール・スリラー', 'アクション大作', 'インディー映画祭'],
            'dstyle': ['冬ミックステープ', 'Y2Kホログラム', 'クリアクリスタル', 'モノクロデモCD', 'ゴールドベスト'],
        },
        'proTexts': ['月額プラン', '買い切り', '₩2,500', '無料フィルムで続ける'],
        'rollTotal': '3枚',
        'aiEraser': {'title': 'AI消しゴム', 'badge': 'PRO · 公開予定', 'head': 'AI消しゴム プレビュー', 'desc': '人・電柱・不要なものをAIで自然に消去。PROで近日公開予定です。', 'aria': 'AI消しゴム PRO公開予定のお知らせ', 'toast': 'AI消しゴムは近日PROで公開予定です！'},
        'savedDesc': '長押しして',
        'wm': {
            'head': 'ウォーターマーク', 'sigTitle': 'マイサイン', 'logoTitle': 'ロゴ刻印', 'logoOff': 'ロゴ刻印オフ', 'qrTitle': '位置QRウォーターマーク',
            'notice': '初期設定はオフです。カフェや旅先でだけオンにしてください。', 'gps': '現在地(GPS)でオンにする',
            'styles': ['タイプライター', '手書き', 'オレンジ判子'], 'poss': ['左下', '右下', '左上', '右上'],
            'maps': ['Googleマップ', 'Kakaoマップ', 'NAVERマップ'],
            'qrToast': '位置QRウォーターマークをオンにしました · Googleマップ',
        },
        'deleteArmed': 'もう一度押すと削除',
        'splashAlt': 'ゴールデンアワーのソウルの路地で、シルバーのフィルムカメラを構える写真家と通りすがりの女性', 'splashAria': 'レトロON カバー — タップで閉じる', 'brandTitle': 'カバーをもう一度見る',
        'splashWord': 'レトロON', 'splashTag': '90年代フィルムカメラ',
    },
}

HANGUL_JS = r"""() => {
  const re = /[\u3131-\u318e\uac00-\ud7a3]/;
  const out = {text: [], attrs: [], inputs: [], title: ''};
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const pe = n.parentElement;
    if (!pe) continue;
    const tag = pe.tagName;
    if (tag === 'SCRIPT' || tag === 'NOSCRIPT' || tag === 'STYLE') continue;
    if (re.test(n.nodeValue)) out.text.push(n.nodeValue.trim().slice(0, 60));
  }
  document.querySelectorAll('*').forEach(el => {
    ['aria-label','title','placeholder','alt'].forEach(a => {
      const v = el.getAttribute(a);
      if (v && re.test(v)) out.attrs.push(a + '=' + v.slice(0, 50) + ' <' + el.tagName + (el.id ? '#' + el.id : '') + '>');
    });
  });
  document.querySelectorAll('input[type=text]').forEach(el => { if (re.test(el.value)) out.inputs.push(el.id + '=' + el.value); });
  if (re.test(document.title)) out.title = document.title;
  return out;
}"""

def hangul_scan(page):
    r = page.evaluate(HANGUL_JS)
    total = len(r['text']) + len(r['attrs']) + len(r['inputs']) + (1 if r['title'] else 0)
    return total, r

def hangul_ok(r):
    return len(r['text']) == 0 and len(r['attrs']) == 0 and len(r['inputs']) == 0 and not r['title']

OVERFLOW_JS = """(scope) => {
  const root = document.querySelector(scope);
  if (!root) return {missing: scope, bad: []};
  const bad = [];
  root.querySelectorAll('button, input, label, .seg, .ftabs').forEach(b => {
    const r = b.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    const label = (b.innerText || b.id || b.getAttribute('aria-label') || b.tagName).trim().slice(0, 26);
    if (r.right > 390.6 || r.left < -0.6) bad.push(label + ':edge ' + Math.round(r.left) + '..' + Math.round(r.right));
    if (b.scrollWidth > b.clientWidth + 1) bad.push(label + ':clip ' + b.scrollWidth + '>' + b.clientWidth);
  });
  return {bad, pageW: document.documentElement.scrollWidth};
}"""

HEADER_JS = """() => {
  const tb = document.querySelector('.topbar');
  const kids = Array.from(document.querySelectorAll('.topbar .brand, .topbar-actions > *'));
  const centers = kids.map(k => { const r = k.getBoundingClientRect(); return r.top + r.height / 2; });
  const spread = Math.max.apply(null, centers) - Math.min.apply(null, centers);
  const bad = [];
  kids.forEach(k => {
    const r = k.getBoundingClientRect();
    const label = (k.innerText || k.getAttribute('aria-label') || k.id || k.className).trim().slice(0, 20);
    if (r.right > 390.6 || r.left < -0.6) bad.push(label + ':edge ' + Math.round(r.left) + '..' + Math.round(r.right));
  });
  const brandName = document.querySelector('.brand-name');
  const bn = brandName.getBoundingClientRect();
  const btnBad = [];
  document.querySelectorAll('.topbar-actions > button').forEach(b => {
    const r = b.getBoundingClientRect();
    const label = b.innerText.trim() || b.id;
    if (r.height > 37) btnBad.push(label + ':tall ' + Math.round(r.height));
    if (b.scrollWidth > b.clientWidth + 1) btnBad.push(label + ':clip ' + b.scrollWidth + '>' + b.clientWidth);
    if ((b.innerText || '').trim().indexOf(String.fromCharCode(10)) !== -1) btnBad.push(label + ':multiline');
    const cs = getComputedStyle(b);
    if (cs.whiteSpace !== 'nowrap' && b.classList.contains('fmt-btn')) btnBad.push(label + ':wrap');
    const range = document.createRange(); range.selectNodeContents(b);
    const lineTops = new Set(Array.from(range.getClientRects()).map(rc => Math.round(rc.top)));
    if (lineTops.size > 1) btnBad.push(label + ':lines ' + lineTops.size);
  });
  const fmt = document.getElementById('formatBtn');
  const fmtBox = fmt.getBoundingClientRect();
  return {rows: spread <= 6 ? 1 : 2, spread: Math.round(spread), bad, btnBad, fmtH: Math.round(fmtBox.height), fmtText: fmt.innerText.trim(),
          fmtW: Math.round(fmtBox.width), brandH: Math.round(bn.height), topH: Math.round(tb.getBoundingClientRect().height),
          pageW: document.documentElement.scrollWidth, brandName: brandName.innerText.trim()};
}"""

SIG_JS = """() => {
  const c = document.getElementById('preview');
  const t = document.createElement('canvas'); t.width = 40; t.height = 40;
  const x = t.getContext('2d'); x.drawImage(c, 0, 0, 40, 40);
  const d = x.getImageData(0, 0, 40, 40).data;
  let h = 0, s = 0, n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) { h = (h * 31 + d[i] + d[i+1] * 3 + d[i+2] * 7) >>> 0; s += d[i] + d[i+1] + d[i+2]; }
  return {h, mean: Math.round(s / n / 3), w: c.width, hh: c.height};
}"""

def sig(page):
    return page.evaluate(SIG_JS)

def wait_splash_gone(page):
    """v9 앱 실행 표지가 사라질 때까지 기다린다 (자동 1.4초 + 페이드 0.54초)."""
    page.wait_for_function("() => { const s = document.getElementById('splash'); return !s || s.hidden; }", timeout=10000)

def wait_ready(page):
    page.wait_for_function("""() => {
      const c = document.getElementById('preview');
      if (!c || c.width < 300) return false;
      const t = document.createElement('canvas'); t.width = 8; t.height = 8;
      const x = t.getContext('2d'); x.drawImage(c, 0, 0, 8, 8);
      const d = x.getImageData(0, 0, 8, 8).data;
      let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i+1] + d[i+2];
      return s / (d.length / 4) / 3 > 45;
    }""", timeout=20000)
    wait_splash_gone(page)

def new_page(browser, logs, locale='ko-KR'):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                              locale=locale, timezone_id='Asia/Seoul', accept_downloads=True)
    ctx.add_init_script("""(() => {
      window.__mediaLog = [];
      const orig = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        const rec = { src: this.src || this.currentSrc || '', t: Math.round(performance.now()), ok: null, err: null };
        window.__mediaLog.push(rec);
        window.__lastAudio = this;
        let p;
        try { p = orig.apply(this, arguments); } catch (e) { rec.err = (e && e.name) || 'Error'; throw e; }
        if (p && typeof p.then === 'function') {
          p.then(() => { rec.ok = true; }).catch((e) => { rec.err = (e && e.name) || 'Error'; });
        }
        return p;
      };
    })();""")
    page = ctx.new_page()
    page.on('console', lambda m: logs['console'].append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: logs['pageerror'].append(str(e)))
    page.on('response', lambda r: logs['bad'].append(f'{r.status} {r.url}') if r.status >= 400 else None)
    page.on('requestfailed', lambda r: logs['failed'].append(f'{r.url} {r.failure}'))
    page.on('download', lambda d: logs['downloads'].append(d.suggested_filename))
    return ctx, page

def new_logs():
    return {'console': [], 'pageerror': [], 'bad': [], 'failed': [], 'downloads': []}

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

def close_saved(page):
    if not page.eval_on_selector('#savedBackdrop', 'el => el.hidden'):
        page.click('#savedClose'); page.wait_for_timeout(180)

def close_sheet(page):
    if not page.eval_on_selector('#sheet', 'el => el.hidden'):
        page.click('#sheetClose'); page.wait_for_timeout(300)

def open_frame(page, ftab):
    if page.eval_on_selector('#sheet', 'el => el.hidden'):
        page.click('.tool[data-sheet="frame"]'); page.wait_for_timeout(320)
    page.click(f'.ftab[data-ftab="{ftab}"]'); page.wait_for_timeout(200)

def lang_flow(browser, L, spec):
    logs = new_logs()
    ctx, page = new_page(browser, logs, locale='ko-KR')   # 브라우저 언어 ko → ?lang= 쿼리가 이겨야 한다
    page.goto(URL + '?lang=' + L, wait_until='domcontentloaded')

    # ── 0) v11 앱 실행 표지(스플래시) — v9 타이포 표지 복원 · 언어별 번역 · 잔존 한글 0자
    page.wait_for_function("() => { const s = document.getElementById('splash'); return !!(s && s.classList.contains('live') && !s.hidden); }", timeout=20000)
    page.wait_for_function("() => { const i = document.getElementById('splashPhoto'); return !!(i && i.complete && i.naturalWidth > 0); }", timeout=15000)
    page.wait_for_timeout(820)
    sp = page.evaluate("""() => {
      const s = document.getElementById('splash'), i = document.getElementById('splashPhoto'), w = document.getElementById('splashWord'), tg = document.getElementById('splashTag');
      const r = s.getBoundingClientRect();
      const inner = document.querySelector('.splash-inner'), sh = document.querySelector('.splash-shade'), pr = document.querySelector('.splash-progress');
      return {live: s.classList.contains('live'), hidden: s.hidden, word: w.innerText.trim(), tag: tg.innerText.trim(),
              kids: Array.from(s.children).map(e => e.id || e.className || e.tagName),
              aria: s.getAttribute('aria-label'), alt: i.getAttribute('alt'), src: i.getAttribute('src'), nat: [i.naturalWidth, i.naturalHeight],
              fit: getComputedStyle(i).objectFit, rect: [Math.round(r.width), Math.round(r.height)],
              innerOp: parseFloat(getComputedStyle(inner).opacity), shade: getComputedStyle(sh).backgroundImage.slice(0, 20), progH: Math.round(pr.getBoundingClientRect().height),
              brandTitle: document.getElementById('brand').getAttribute('title'), splashText: s.innerText};
    }""")
    sp_hangul = bool(re.search(r'[\u3131-\u318e\uac00-\ud7a3]', sp['splashText'] + sp['aria'] + sp['alt'] + sp['brandTitle']))
    nSP, hSP = hangul_scan(page)
    sp_shot = os.path.join(SHOTDIR, f'retroon-{L}-splash.png')
    page.screenshot(path=sp_shot)
    print('saved', sp_shot)
    check(f'[{L}] v11 스플래시 — v9 타이포 표지 복원 · 워드마크/태그라인/aria/alt 번역 · 한글 0자 · 9:16 표지 cover · ?v=12',
          sp['live'] and not sp['hidden'] and sp['word'] == spec['splashWord'] and sp['tag'] == spec['splashTag']
          and sp['kids'] == ['splashPhoto', 'splash-shade', 'splash-inner', 'splash-progress'] and sp['innerOp'] >= 0.9
          and 'linear-gradient' in sp['shade'] and sp['progH'] == 3
          and sp['aria'] == spec['splashAria'] and sp['alt'] == spec['splashAlt'] and sp['brandTitle'] == spec['brandTitle']
          and sp['nat'] == [1080, 1920] and sp['fit'] == 'cover' and sp['rect'] == [390, 844]
          and sp['src'] == 'assets/splash_cover.jpg?v=12' and not sp_hangul and nSP == 0,
          f"word '{sp['word']}' / tag '{sp['tag']}' / {sp['aria']} / {sp['alt'][:44]}… / {sp['nat']} / kids {sp['kids']} / innerOp {sp['innerOp']} / hangul {hSP if nSP else 0}")
    # 스플래시를 탭하면 즉시 닫히고(촬영 방해 0) 메인 화면이 바로 나온다
    # (스크린샷 뒤 자동 닫힘을 기다린 다음, 헤더 로고로 다시 띄워 탭 닫힘을 확인한다)
    wait_splash_gone(page)
    page.click('#brand')
    page.wait_for_function("() => { const s = document.getElementById('splash'); return s.classList.contains('live') && !s.hidden; }", timeout=3000)
    page.wait_for_timeout(260)
    page.evaluate("() => { window.__mediaLog.length = 0; window.__lastAudio = null; }")
    t_tap = time.time()
    page.mouse.click(195, 360)
    wait_splash_gone(page)
    tap_ms = (time.time() - t_tap) * 1000
    check(f'[{L}] v11 스플래시 — 화면을 탭하면 즉시 닫힘', tap_ms < 1200, f'{tap_ms:.0f}ms')
    page.wait_for_timeout(700)   # v12 오프닝 음성 재생 진행 확인
    intro = page.evaluate("""() => { const log = (window.__mediaLog || []).filter(x => /intro_(ko|en|ja)\\.mp3/.test(x.src));
      const a = window.__lastAudio;
      return {calls: log.map(x => ({src: x.src.split('/').slice(-1)[0], ok: x.ok, err: x.err})),
              paused: a ? a.paused : null, ct: a ? +a.currentTime.toFixed(2) : null, dur: a ? +a.duration.toFixed(2) : null}; }""")
    exp_intro = f'intro_{L}.mp3?v=12'
    check(f'[{L}] v12 오프닝 음성 — 표지를 탭해 닫으면 {exp_intro} 1회 재생(재생 중 · 길이 ~2초)',
          len(intro['calls']) == 1 and intro['calls'][0]['src'] == exp_intro and intro['calls'][0]['ok'] is True
          and intro['calls'][0]['err'] is None and intro['paused'] is False and intro['ct'] is not None and intro['ct'] > 0.2
          and 1.5 <= (intro['dur'] or 0) <= 2.3, intro)
    wait_ready(page); page.wait_for_timeout(500)
    page.wait_for_function("() => document.getElementById('vf').classList.contains('is-clean')", timeout=4500)
    page.wait_for_timeout(350)   # 오버레이 페이드 아웃(0.28초) 완료 후 측정

    # ── 0-b) v11 깨끗한 첫 화면 — 표지가 닫힌 뒤 기본 샘플 사진 · 오버레이 숨김 · 잔존 한글 0자
    clean_home = page.evaluate("""() => { const vf = document.getElementById('vf'), sb = document.getElementById('sourceBtn');
      return {clean: vf.classList.contains('is-clean'), topOp: parseFloat(getComputedStyle(document.querySelector('.vf-top')).opacity),
              footOp: parseFloat(getComputedStyle(document.querySelector('.vf-foot')).opacity), pe: getComputedStyle(sb).pointerEvents,
              paper: vf.classList.contains('is-paper')}; }""")
    nCH, hCH = hangul_scan(page)
    check(f'[{L}] v11 깨끗한 첫 화면 — 표지가 닫힌 뒤 기본 샘플 사진(프레임 없음) · 오버레이(배지·칩·점) 숨김 · 한글 0자',
          clean_home['clean'] and clean_home['topOp'] == 0 and clean_home['footOp'] == 0 and clean_home['pe'] == 'none'
          and not clean_home['paper'] and nCH == 0,
          f"{clean_home} / hangul {hCH if nCH else 0}")

    # ── 1) 진입: 타이틀 · 브랜드 · 언어 버튼 · localStorage
    info = page.evaluate("""() => ({
      title: document.title, htmlLang: document.documentElement.lang,
      brand: document.getElementById('brandName').innerText.trim(),
      langBtn: document.getElementById('langBtn').innerText.trim(),
      stored: localStorage.getItem('retroon_lang'),
      sample: document.getElementById('sourceLabel').innerText.trim(),
      tools: Array.from(document.querySelectorAll('.tools .tool')).map(b => b.innerText.trim()),
      filters: Array.from(document.querySelectorAll('.fchip .fn')).map(e => e.innerText.trim()),
    })""")
    check(f'[{L}] ?lang={L} 진입 — 타이틀·브랜드·언어 버튼·저장값',
          info['title'] == spec['title'] and info['htmlLang'] == L and info['brand'] == spec['brand']
          and info['langBtn'] == spec['code'] and info['stored'] == L,
          f"{info['title']} / {info['brand']} / btn {info['langBtn']} / stored {info['stored']}")
    check(f'[{L}] 샘플 라벨 · 도구 5개 · 필름 10종 이름',
          info['sample'] == spec['sample'] and info['tools'] == spec['tools'] and info['filters'] == spec['filters'],
          f"{info['sample']} / {info['tools']} / {info['filters'][:3]}…")

    # ── 2) 헤더 한 줄 · 넘침 0
    hd = page.evaluate(HEADER_JS)
    page_ow = page.evaluate("() => document.documentElement.scrollWidth")
    check(f'[{L}] 헤더 한 줄 · 넘침/줄바꿈 0 · JPG 버튼 한 줄(높이 29) · 390px 페이지 가로 넘침 0',
          hd['rows'] == 1 and len(hd['bad']) == 0 and len(hd['btnBad']) == 0 and hd['topH'] <= 46 and page_ow <= 390
          and hd['brandName'] == spec['brand'] and hd['fmtH'] == 29 and hd['fmtText'] == 'JPG' and hd['fmtW'] >= 44,
          f"rows {hd['rows']} / bad {hd['bad']} / btnBad {hd['btnBad']} / topH {hd['topH']} / JPG h{hd['fmtH']} w{hd['fmtW']} / pageW {page_ow}")

    tools_ov = page.evaluate("""() => Array.from(document.querySelectorAll('.tools .tool')).map(b => {
      const r = b.getBoundingClientRect();
      return {t: b.innerText.trim(), y: Math.round(r.y), x: Math.round(r.x), w: Math.round(r.width), sw: b.scrollWidth, cw: b.clientWidth};
    })""")
    check(f'[{L}] 도구 5개 한 줄 · 넘침/잘림 0',
          len(set(t['y'] for t in tools_ov)) == 1 and all(t['sw'] <= t['cw'] + 1 for t in tools_ov) and all(t['x'] >= 0 and t['x'] + t['w'] <= 390 for t in tools_ov),
          [(t['t'], t['sw'], t['cw']) for t in tools_ov])

    # ── 3) 한글 0자 (메인 화면)
    n, h = hangul_scan(page)
    check(f'[{L}] 메인 화면 잔존 한글 0자 (텍스트·aria·title·placeholder·alt·입력값·title 태그)', n == 0, h if n else '')

    page.screenshot(path=os.path.join(SHOTDIR, f'retroon-{L}-camera.png'))
    print('saved', os.path.join(SHOTDIR, f'retroon-{L}-camera.png'))

    # ── 4) 시트 4종 (효과·보정·날짜·프레임) — 한글 0 · 넘침 0
    sheet_ok = True; sheet_detail = {}
    page.click('.tool[data-sheet="fx"]'); page.wait_for_timeout(340)
    for tool in ['fx', 'grade', 'stamp', 'frame']:
        if tool != 'fx':
            page.click(f'.stab[data-tab="{tool}"]'); page.wait_for_timeout(300)
        n2, h2 = hangul_scan(page)
        ov = page.evaluate(OVERFLOW_JS, '#sheet')
        if n2 or ov['bad'] or ov['pageW'] > 390:
            sheet_ok = False
            sheet_detail[tool] = {'hangul': h2, 'ov': ov}
    check(f'[{L}] 효과·보정·날짜·프레임 시트 — 한글 0자 · 버튼 넘침/잘림 0', sheet_ok, sheet_detail)

    page.click('.stab[data-tab="fx"]'); page.wait_for_timeout(250)
    fx_i18n = page.evaluate("() => ({leak: Array.from(document.querySelectorAll('#leakSeg button')).map(b => b.innerText.trim()), halLbl: document.querySelector('label[for=halationRange]').innerText.trim()})")
    check(f'[{L}] 할레이션·빛샘 6버튼 라벨 번역', fx_i18n['leak'] == spec['leakLabels'] and fx_i18n['halLbl'] == spec['halation'], fx_i18n)
    page.click('.stab[data-tab="frame"]'); page.wait_for_timeout(260)

    # ── 5) 프레임 탭 · 에디션 6종 · 프리셋
    ftabs = page.evaluate("() => Array.from(document.querySelectorAll('.ftab')).map(b => b.innerText.trim())")
    check(f'[{L}] 프레임 탭 4종 라벨', ftabs == spec['ftabs'], ftabs)
    page.click('.ftab[data-ftab="edition"]'); page.wait_for_timeout(250)
    ed_labels = page.evaluate("() => Array.from(document.querySelectorAll('#editionGrid button')).map(b => b.innerText.trim())")
    check(f'[{L}] 에디션 6종 라벨', ed_labels == spec['editions'], ed_labels)

    ed_sigs = {}
    ed_hangul = {}
    for rid in ['newspaper', 'bromide', 'magazine', 'cassette', 'cinema', 'cd']:
        page.click(f'#editionGrid button[data-ratio="{rid}"]'); page.wait_for_timeout(650)
        ed_sigs[rid] = sig(page)
        n3, h3 = hangul_scan(page)
        if n3: ed_hangul[rid] = h3
    check(f'[{L}] 에디션 6종 렌더링 · 서로 다른 픽셀 · 한글 0자',
          len(set(v['h'] for v in ed_sigs.values())) == 6 and ed_sigs['cd']['w'] == ed_sigs['cd']['hh'] and ed_sigs['newspaper']['w'] >= 600 and abs(ed_sigs['newspaper']['w'] / ed_sigs['newspaper']['hh'] - 0.75) < 0.01 and not ed_hangul,
          f"unique {len(set(v['h'] for v in ed_sigs.values()))} / hangul {ed_hangul}")

    page.click('#editionGrid button[data-ratio="newspaper"]'); page.wait_for_timeout(800)
    news_vals = page.evaluate("""() => ({masthead: newsMasthead.value, headline: newsHeadline.value, caption: newsCaption.value,
                                        max: newsMasthead.maxLength, count: newsMastheadCount.innerText, shown: newsDecadeVal.innerText})""")
    check(f'[{L}] 신문 기본 프리셋 — 제호 · 대제목 · 캡션 · 시대 라벨',
          news_vals['masthead'] == spec['news']['masthead'] and news_vals['headline'] == spec['news']['headline']
          and news_vals['caption'] == spec['news']['caption'] and news_vals['count'] == f"{len(news_vals['masthead'])}/{news_vals['max']}"
          and not re.search(r'[\uac00-\ud7a3]', news_vals['shown']),
          f"{news_vals}")
    page.screenshot(path=os.path.join(SHOTDIR, f'retroon-{L}-newspaper.png'))
    print('saved', os.path.join(SHOTDIR, f'retroon-{L}-newspaper.png'))

    presets = page.evaluate("""() => ({bromideTitle: bromideTitle.value, magTitle: magTitle.value, cassetteTitle: cassetteTitle.value,
      cassetteArtist: cassetteArtist.value, cinemaTitle: cinemaTitle.value, cinemaCast: cinemaCast.value, cinemaCopy: cinemaCopy.value,
      cdTitle: cdTitle.value, cdLine: cdLine.value})""")
    bad_p = {k: (presets[k], v) for k, v in spec['presets'].items() if presets[k] != v}
    check(f'[{L}] 에디션 6종 기본 프리셋 문구 (브로마이드·잡지·카세트·극장·CD)', not bad_p, bad_p or presets)

    # ── 5-b) v6: 에디션 6×5=30종 스타일 라벨·렌더·한글 0자
    style_specs = [
        ('newspaper', 'nstyle', ['classic', 'sports', 'extra', 'weekend', 'tabloid'], 'classic'),
        ('bromide', 'bstyle', ['teen', 'idol', 'cinema', 'concert', 'mono'], 'teen'),
        ('magazine', 'mstyle', ['fashion', 'interview', 'cinema', 'street', 'travel'], 'fashion'),
        ('cassette', 'cstyle', ['gayo', 'drive', 'indie', 'citypop', 'ballad'], 'gayo'),
        ('cinema', 'fstyle', ['classic', 'romance', 'noir', 'action', 'indie'], 'classic'),
        ('cd', 'dstyle', ['winter', 'holo', 'crystal', 'mono', 'gold'], 'winter'),
    ]
    st_hashes = {}; st_hangul = {}; st_labels_bad = {}
    for rid, dk, keys, dflt in style_specs:
        page.click(f'#editionGrid button[data-ratio="{rid}"]'); page.wait_for_timeout(420)
        got = page.evaluate(f"() => Array.from(document.querySelectorAll('[data-{dk}]')).map(b => b.innerText.trim())")
        if got != spec['styleLabels'][dk]: st_labels_bad[rid] = got
        for st in keys:
            page.click(f'[data-{dk}="{st}"]'); page.wait_for_timeout(350)
            st_hashes[(rid, st)] = sig(page)['h']
            nx, hx = hangul_scan(page)
            if nx: st_hangul[f'{rid}.{st}'] = hx
        page.click(f'[data-{dk}="{dflt}"]'); page.wait_for_timeout(220)
    check(f'[{L}] 에디션 6종 스타일 칩 5종 라벨 번역 (30칩) · 한글 0자', not st_labels_bad and not st_hangul, st_labels_bad or st_hangul)
    check(f'[{L}] 에디션 6×5=30종 스타일 렌더링 · 서로 다른 픽셀 30/30', len(set(st_hashes.values())) == 30, f"unique {len(set(st_hashes.values()))}/30")
    restored = page.evaluate("() => ({news: newsHeadline.value, bromide: bromideTitle.value, mag: magTitle.value, cassette: cassetteTitle.value, cinema: cinemaTitle.value, cd: cdTitle.value})")
    restored_bad = {k: (restored[k], v) for k, v in [('news', spec['news']['headline']), ('bromide', spec['presets']['bromideTitle']), ('mag', spec['presets']['magTitle']), ('cassette', spec['presets']['cassetteTitle']), ('cinema', spec['presets']['cinemaTitle']), ('cd', spec['presets']['cdTitle'])] if restored[k] != v}
    check(f'[{L}] 스타일 순회 후 기본 스타일·기본 프리셋 문구 복귀', not restored_bad, restored_bad or restored)

    # ── 6) 콜라주 탭 · 타임머신 탭
    page.click('.ftab[data-ftab="collage"]'); page.wait_for_timeout(280)
    n4, h4 = hangul_scan(page)
    coll = page.evaluate("""() => ({name: collageName.innerText.trim(), layouts: Array.from(document.querySelectorAll('#collageGrid .cbtn')).map(b => b.getAttribute('aria-label'))})""")
    check(f'[{L}] 콜라주 탭 — 레이아웃 이름 번역 · 한글 0자 · 15종',
          n4 == 0 and len(coll['layouts']) == 15 and coll['name'] not in ('1칸', ''), f"{coll['name']} / {coll['layouts'][:4]} / hangul {h4 if n4 else 0}")

    page.click('.ftab[data-ftab="timemachine"]'); page.wait_for_timeout(500)
    page.wait_for_function("() => { const ims = Array.from(document.querySelectorAll('#tmGrid .tm-btn img')); return ims.length === 6 && ims.every(im => im.complete && im.naturalWidth > 0); }", timeout=20000)
    page.wait_for_timeout(600)
    tm = page.evaluate("""() => ({badge: tmBadge.innerText.trim(),
      labels: Array.from(document.querySelectorAll('#tmGrid .tm-btn')).map(b => b.innerText.trim()),
      title: document.querySelector('.tm-card-txt strong').innerText.trim(),
      card: tmCard.getBoundingClientRect().bottom <= document.querySelector('.sheet-body').getBoundingClientRect().bottom + 1})""")
    n5, h5 = hangul_scan(page)
    check(f'[{L}] 타임머신 탭 — 배지 · 화보 6종 라벨 · 안내 카드 제목 · 한글 0자',
          tm['badge'] == spec['tmBadge'] and tm['labels'] == spec['tmLabels'] and tm['title'] == spec['tmTitle'] and n5 == 0 and tm['card'],
          f"{tm['badge']} / {tm['labels']} / {tm['title']} / fits {tm['card']} / hangul {h5 if n5 else 0}")
    if L == 'en':
        page.screenshot(path=os.path.join(SHOTDIR, 'retroon-en-timemachine.png'))
        print('saved', os.path.join(SHOTDIR, 'retroon-en-timemachine.png'))
    page.click('#tmCard'); page.wait_for_timeout(260)
    tm_toast = page.inner_text('#toast').strip()
    tm_ov = page.evaluate(OVERFLOW_JS, '#sheet')
    check(f'[{L}] 타임머신 안내 카드 클릭 — 안내 토스트 · 넘침 0',
          tm_toast == spec['tmToast'] and not tm_ov['bad'] and tm_ov['pageW'] <= 390, f"'{tm_toast}' / {tm_ov}")
    page.wait_for_timeout(2700)
    comic = page.evaluate("() => ({badge: comicBadge.innerText.trim(), title: comicTitle.innerText.trim(), fits: comicCard.getBoundingClientRect().bottom <= document.querySelector('.sheet-body').getBoundingClientRect().bottom + 1})")
    nC, hC = hangul_scan(page)
    page.click('#comicCard'); page.wait_for_timeout(220)
    c_toast = page.inner_text('#toast').strip()
    check(f'[{L}] AI 만화·웹툰 부록 티저 — 배지·제목·안내 토스트 번역 · 한글 0자',
          comic['badge'] == spec['comicBadge'] and comic['title'] == spec['comicTitle'] and comic['fits'] and nC == 0 and c_toast == spec['comicToast'],
          f"{comic} / '{c_toast}' / hangul {hC if nC else 0}")
    page.wait_for_timeout(2600)

    # ── 7) 기본 탭 복귀 → 일반 3:4 → v8 AI 지우개(PRO 티저) 시트 · 톡톡 보정 0건
    open_frame(page, 'basic'); page.wait_for_timeout(200)
    page.click('#ratioGrid button[data-ratio="3:4"]'); page.wait_for_timeout(400)
    close_sheet(page); page.wait_for_timeout(250)
    s_before_er = sig(page)
    page.click('#eraserToolBtn'); page.wait_for_timeout(450)
    er = page.evaluate("""() => ({
      open: !document.getElementById('eraserSheet').hidden,
      title: document.getElementById('eraserTitle').innerText.trim(),
      badge: document.getElementById('eraserBadge').innerText.trim(),
      head: document.querySelector('.ai-eraser-head .tm-head-title').innerText.trim(),
      strong: document.querySelector('#eraserCard strong').innerText.trim(),
      desc: document.querySelector('#eraserCard .tm-card-txt span').innerText.trim(),
      aria: document.getElementById('eraserCard').getAttribute('aria-label'),
      legacy: ['brushRange','eraseUndo','eraseReset','eraseApply','eraseCloseBtn','tapGlowSheet','tapGlowEntry','puffLayer','retouchSurface'].filter(id => document.getElementById(id)).length,
      tapEls: document.querySelectorAll('.tap-entry, .tap-btn, .tap-actions, #puffLayer').length,
    })""")
    n6, h6 = hangul_scan(page)
    er_ov = page.evaluate(OVERFLOW_JS, '#eraserSheet')
    es = spec['aiEraser']
    check(f'[{L}] AI 지우개 시트 — “{es["title"]}” · 배지 “{es["badge"]}” · 설명 문구 번역 정확 · 한글 0자 · 넘침 0',
          er['open'] and er['title'] == es['title'] and er['badge'] == es['badge'] and er['head'] == es['head']
          and er['strong'] == es['title'] and er['desc'] == es['desc'] and er['aria'] == es['aria']
          and n6 == 0 and not er_ov['bad'] and er_ov['pageW'] <= 390,
          f"{er['title']} / {er['badge']} / {er['head']} / '{er['desc']}' / hangul {h6 if n6 else 0} / ov {er_ov['bad']}")
    page.click('#eraserCard'); page.wait_for_timeout(260)
    er_toast = page.inner_text('#toast').strip()
    s_after_er = sig(page)
    check(f'[{L}] AI 지우개 카드 클릭 — 번역 안내 토스트만 · 픽셀 불변 · 로컬 지우개/톡톡 보정 UI 0건',
          er_toast == es['toast'] and s_after_er['h'] == s_before_er['h'] and er['legacy'] == 0 and er['tapEls'] == 0,
          f"'{er_toast}' / {s_before_er['h']}→{s_after_er['h']} / legacy {er['legacy']} / tap {er['tapEls']}")
    page.wait_for_timeout(2500)
    page.click('#eraserClose'); page.wait_for_timeout(320)

    # ── 8) JPG 저장 → 저장 완료 모달 · 매직 바이트 · PIL
    with page.expect_download() as dl:
        page.click('#shutterBtn')
    page.wait_for_timeout(700)
    jpath = os.path.join(SHOTDIR, f'_tmp_{L}_save.jpg')
    dl.value.save_as(jpath)
    jname = dl.value.suggested_filename
    jsize, jok = pil_verify(jpath)
    saved_open = not page.eval_on_selector('#savedBackdrop', 'el => el.hidden')
    saved_txt = page.inner_text('.saved-modal')
    n7, h7 = hangul_scan(page)
    saved_ov = page.evaluate(OVERFLOW_JS, '.saved-modal')
    check(f'[{L}] JPG 저장 — 매직 FF D8 FF · PIL verify · 1080×1440 · 파일명',
          bool(re.match(r'^retroon_\d{8}_\d{6}\.jpg$', jname)) and magic_hex(jpath, 3) == 'ffd8ff' and jok and jsize == (1080, 1440),
          f"{jname} / {magic_hex(jpath)} / {jsize} / verify {jok}")
    check(f'[{L}] 저장 완료 미리보기 모달 — 번역 · 한글 0자 · 넘침 0',
          saved_open and spec['savedDesc'] in saved_txt.replace('\n', ' ') and n7 == 0 and not saved_ov['bad'], f"hangul {h7 if n7 else 0} / {saved_ov['bad']}")
    close_saved(page); page.wait_for_timeout(200)

    # ── 9) PNG 저장
    page.click('#formatBtn'); page.wait_for_timeout(180)
    assert page.inner_text('#formatBtn').strip() == 'PNG'
    with page.expect_download() as dl2:
        page.click('#shutterBtn')
    page.wait_for_timeout(700)
    ppath = os.path.join(SHOTDIR, f'_tmp_{L}_save.png')
    dl2.value.save_as(ppath)
    pname = dl2.value.suggested_filename
    psize, pok = pil_verify(ppath)
    check(f'[{L}] PNG 저장 — 매직 89 50 4E 47 · PIL verify · 1080×1440 · 파일명',
          bool(re.match(r'^retroon_\d{8}_\d{6}\.png$', pname)) and magic_hex(ppath, 8) == '89504e470d0a1a0a' and pok and psize == (1080, 1440),
          f"{pname} / {magic_hex(ppath)} / {psize} / verify {pok}")
    close_saved(page); page.wait_for_timeout(200)
    page.click('#formatBtn'); page.wait_for_timeout(150)

    # ── 10) PRO 모달
    page.click('.fchip[data-id="cream"]'); page.wait_for_timeout(320)
    with page.expect_download() as dl3:
        page.click('#shutterBtn')
    page.wait_for_timeout(700)
    toast_taste = page.inner_text('#toast')
    close_saved(page); page.wait_for_timeout(200)
    page.click('#shutterBtn'); page.wait_for_timeout(420)
    pro_open = not page.eval_on_selector('#proBackdrop', 'el => el.hidden')
    pro_txt = page.inner_text('.pro-modal') if pro_open else ''
    pro_ov = page.evaluate(OVERFLOW_JS, '.pro-modal')
    n8, h8 = hangul_scan(page)
    check(f'[{L}] PRO 안내 모달 — 번역 문구 · 한글 0자 · 넘침 0',
          pro_open and all(s in pro_txt for s in spec['proTexts']) and n8 == 0 and not pro_ov['bad'],
          f"{spec['proTexts'][:2]} / hangul {h8 if n8 else 0} / {pro_ov['bad']}")
    check(f'[{L}] PRO 첫 저장 맛보기 토스트 — 한국어 잔존 0', not re.search(r'[\uac00-\ud7a3]', toast_taste), f"'{toast_taste}'")
    page.click('#proLater'); page.wait_for_timeout(250)
    page.click('.fchip[data-id="d98"]'); page.wait_for_timeout(280)

    # ── 11) 필름롤 시트 · 뷰어
    page.click('#rollBtn'); page.wait_for_timeout(600)
    roll = page.evaluate("""() => ({total: rollTotal.innerText.trim(), items: document.querySelectorAll('.roll-item').length,
      names: Array.from(document.querySelectorAll('.roll-item .rfname')).map(e => e.innerText.trim())})""")
    n9, h9 = hangul_scan(page)
    roll_ov = page.evaluate(OVERFLOW_JS, '#rollSheet')
    check(f'[{L}] 필름롤 — 저장본 보관 · 총 개수 표기 · 한글 0자 · 넘침 0',
          roll['items'] >= 3 and roll['total'] == spec['rollTotal'] and n9 == 0 and not roll_ov['bad'],
          f"{roll['total']} / {roll['items']} / {roll['names'][:4]}")
    page.click('.roll-item'); page.wait_for_timeout(420)
    vmeta = page.inner_text('#viewerMeta')
    n10, h10 = hangul_scan(page)
    page.click('#viewerDelete'); page.wait_for_timeout(200)
    armed = page.inner_text('#viewerDelete').strip()
    check(f'[{L}] 필름롤 뷰어 — 메타 번역 · 삭제 확인 문구 · 한글 0자',
          n10 == 0 and not re.search(r'[\uac00-\ud7a3]', vmeta) and armed == spec['deleteArmed'], f"'{vmeta}' / '{armed}' / hangul {h10 if n10 else 0}")
    page.click('#viewerClose'); page.wait_for_timeout(250)
    page.click('#rollClose'); page.wait_for_timeout(250)

    # ── 12) 언어 순환 토글: EN/JA → 다음 → … → 제자리
    cyc = []
    for _ in range(3):
        page.click('#langBtn'); page.wait_for_timeout(450)
        cyc.append(page.evaluate("""() => ({code: document.getElementById('langBtn').innerText.trim(), brand: document.getElementById('brandName').innerText.trim(),
          htmlLang: document.documentElement.lang, stored: localStorage.getItem('retroon_lang'), title: document.title, url: location.search})"""))
    seq = [c['code'] for c in cyc]
    if L == 'en':
        exp = ['JA', 'KO', 'EN']
    else:
        exp = ['KO', 'EN', 'JA']
    back_home = cyc[-1]
    check(f'[{L}] 언어 버튼 3회 순환 — {L.upper()} → ' + ' → '.join(exp) + f' → {L.upper()} · localStorage · 타이틀·브랜드 복귀',
          seq == exp and back_home['stored'] == L and back_home['htmlLang'] == L and back_home['brand'] == spec['brand']
          and back_home['title'] == spec['title'] and back_home['url'] == '?lang=' + L,
          f"{seq} / {back_home}")

    # ── 13) 기본 프리셋 즉시 전환(캔버스 변화) · 직접 수정값 유지
    open_frame(page, 'edition'); page.wait_for_timeout(200)
    page.click('#editionGrid button[data-ratio="newspaper"]'); page.wait_for_timeout(700)
    before = sig(page)
    close_sheet(page); page.wait_for_timeout(250)
    page.click('#langBtn'); page.wait_for_timeout(700)        # EN→JA / JA→KO
    after = sig(page)
    v_sw = page.input_value('#newsMasthead')
    open_frame(page, 'edition'); page.wait_for_timeout(250)
    page.fill('#newsHeadline', 'MY OWN SHOT'); page.wait_for_timeout(400)
    close_sheet(page); page.wait_for_timeout(250)
    page.click('#langBtn'); page.wait_for_timeout(650)
    page.click('#langBtn'); page.wait_for_timeout(700)        # 제자리 언어로 복귀
    v_kept = page.input_value('#newsHeadline')
    check(f'[{L}] 기본 프리셋 즉시 언어 전환(캔버스 변화) · 사용자가 직접 쓴 대제목은 유지',
          before['h'] != after['h'] and v_sw != spec['news']['masthead'] and v_kept == 'MY OWN SHOT',
          f"hash {before['h']}→{after['h']} / 전환된 제호 '{v_sw}' / 직접 입력 유지 '{v_kept}'")
    close_sheet(page); page.wait_for_timeout(250)

    # ── 14) v7: 워터마크 3종 — 번역 · 기본값 · 입력/토글 · 한글 0자 · 넘침 0
    page.click('.tool[data-sheet="stamp"]'); page.wait_for_timeout(380)
    wm = page.evaluate("""() => ({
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
      logo: preview.dataset.logo, qr: preview.dataset.qrOn, sig: preview.dataset.sigCorner,
      sigAria: document.getElementById('sigToggle').getAttribute('aria-checked'),
      qrAria: document.getElementById('qrToggle').getAttribute('aria-checked'),
      logoAria: document.getElementById('logoOffToggle').getAttribute('aria-checked'),
      sigPh: document.getElementById('sigInput').placeholder, placePh: document.getElementById('qrLabelInput').placeholder,
    })""")
    nW, hW = hangul_scan(page)
    wm_ov = page.evaluate(OVERFLOW_JS, '#sheet')
    ws = spec['wm']
    check(f'[{L}] v7 워터마크 3종 카드 — 제목·안내·칩 라벨 번역 · 한글 0자 · 넘침 0',
          wm['head'] == ws['head'] and wm['sigTitle'] == ws['sigTitle'] and wm['logoTitle'] == ws['logoTitle'] and wm['logoOff'] == ws['logoOff']
          and wm['qrTitle'] == ws['qrTitle'] and wm['notice'] == ws['notice'] and wm['gps'] == ws['gps']
          and wm['styles'] == ws['styles'] and wm['poss'] == ws['poss'] and wm['maps'] == ws['maps']
          and nW == 0 and not wm_ov['bad'] and wm_ov['pageW'] <= 390,
          f"{wm['head']} / {wm['styles']} / {wm['maps']} / {wm['sigPh']} / hangul {hW if nW else 0} / ov {wm_ov['bad']}")
    check(f'[{L}] v7 워터마크 기본값 — 로고 각인 ON · 서명 OFF · 위치 QR OFF · EN/JA 기본 지도 구글맵',
          wm['mapActive'] == 'google' and wm['logo'] == 'on' and wm['qr'] == 'off' and wm['sig'] == ''
          and wm['sigAria'] == 'false' and wm['qrAria'] == 'false' and wm['logoAria'] == 'false', wm)
    page.fill('#sigInput', '@myid'); page.wait_for_timeout(340)
    sh = {}
    for st in ['typewriter', 'script', 'stamp']:
        page.click(f'#sigStyleSeg button[data-style="{st}"]'); page.wait_for_timeout(300)
        sh[st] = sig(page)['h']
    sig_ui = page.evaluate("() => ({on: document.getElementById('sigToggle').getAttribute('aria-checked'), style: preview.dataset.sigStyle, corner: preview.dataset.sigCorner, count: document.getElementById('sigCount').innerText})")
    nS, hS = hangul_scan(page)
    check(f'[{L}] v7 서명 워터마크 — 입력 자동 ON · 스타일 3종 픽셀 변화 · 한글 0자',
          sig_ui['on'] == 'true' and sig_ui['style'] == 'stamp' and sig_ui['corner'] == 'bl' and sig_ui['count'] == '5/24'
          and len(set(sh.values())) == 3 and nS == 0, f"{sig_ui} / hashes {sh} / hangul {hS if nS else 0}")
    place = 'Yeonnam' if L == 'en' else '代官山'
    page.fill('#qrLabelInput', place); page.wait_for_timeout(150)
    page.fill('#qrCoordInput', '35.1905, 126.8240'); page.wait_for_timeout(200)
    off_q = page.evaluate("() => preview.dataset.qrOn")
    page.click('#qrToggle'); page.wait_for_timeout(480)
    q = page.evaluate("() => ({on: preview.dataset.qrOn, url: preview.dataset.qrUrl, label: preview.dataset.qrLabel, toast: document.getElementById('toast').innerText, wm: JSON.parse(preview.dataset.wm)})")
    nQ, hQ = hangul_scan(page)
    corners = [q['wm']['stamp'], q['wm']['sig'], q['wm']['qr'], q['wm']['logo']]
    check(f'[{L}] v7 위치 QR — 입력만으로는 OFF · 켜면 Google 지도 URL · 번역 토스트 · 모서리 자동 분리 · 한글 0자',
          off_q == 'off' and q['on'] == 'on' and q['url'] == 'https://www.google.com/maps?q=35.190500,126.824000' and q['label'] == place
          and q['toast'].strip() == ws['qrToast'] and len(set(corners)) == 4 and nQ == 0,
          f"{q} / corners {corners} / hangul {hQ if nQ else 0}")
    close_sheet(page); page.wait_for_timeout(260)

    check(f'[{L}] 콘솔 오류 0', len(logs['console']) == 0, logs['console'][:3])
    check(f'[{L}] pageerror 0', len(logs['pageerror']) == 0, logs['pageerror'][:3])
    check(f'[{L}] HTTP 4xx/5xx · 요청 실패 0', len(logs['bad']) == 0 and len(logs['failed']) == 0, (logs['bad'][:3], logs['failed'][:3]))
    ctx.close()
    for tmp in [jpath, ppath]:
        try: os.remove(tmp)
        except OSError: pass

def persistence_and_priority(browser):
    # localStorage 유지 + 쿼리 우선순위 + navigator.language 추론
    logs = new_logs()
    ctx, page = new_page(browser, logs, locale='ko-KR')
    page.goto(URL, wait_until='networkidle'); wait_ready(page); page.wait_for_timeout(400)
    init = page.evaluate("() => ({lang: document.documentElement.lang, stored: localStorage.getItem('retroon_lang')})")
    check('[기본] ko-KR 브라우저 · 쿼리·저장값 없음 → 한국어 자동', init['lang'] == 'ko' and init['stored'] is None, init)
    page.click('#langBtn'); page.wait_for_timeout(500)   # ko → en
    page.click('#langBtn'); page.wait_for_timeout(500)   # en → ja
    page.click('#langBtn'); page.wait_for_timeout(500)   # ja → ko
    page.click('#langBtn'); page.wait_for_timeout(500)   # ko → en
    st = page.evaluate("() => ({lang: document.documentElement.lang, stored: localStorage.getItem('retroon_lang'), url: location.search})")
    page.goto(URL, wait_until='networkidle'); wait_ready(page); page.wait_for_timeout(500)
    after = page.evaluate("() => ({lang: document.documentElement.lang, brand: document.getElementById('brandName').innerText.trim()})")
    check('KO→EN→JA→KO→EN 순환 후 새로고침(쿼리 없음) — localStorage 저장값으로 EN 유지', st['lang'] == 'en' and st['stored'] == 'en' and after['lang'] == 'en' and after['brand'] == 'RetroON', f"{st} → {after}")
    page.goto(URL + '?lang=ja', wait_until='networkidle'); wait_ready(page); page.wait_for_timeout(400)
    q = page.evaluate("() => ({lang: document.documentElement.lang, stored: localStorage.getItem('retroon_lang')})")
    check('URL ?lang=ja 가 localStorage(en)보다 우선', q['lang'] == 'ja' and q['stored'] == 'ja', q)
    page.evaluate("() => localStorage.setItem('retroon_lang', 'ko')")
    page.goto(URL + '?lang=en', wait_until='networkidle'); wait_ready(page); page.wait_for_timeout(400)
    q2 = page.evaluate("() => ({lang: document.documentElement.lang, stored: localStorage.getItem('retroon_lang')})")
    check('URL ?lang=en 이 localStorage(ko)보다 우선', q2['lang'] == 'en' and q2['stored'] == 'en', q2)
    check('[저장값] 콘솔·pageerror·HTTP 오류 0', not (logs['console'] or logs['pageerror'] or logs['bad']), (logs['console'][:2], logs['pageerror'][:2], logs['bad'][:2]))
    ctx.close()

    # navigator.language 추론 (저장값·쿼리 없음)
    for loc, exp in [('ja-JP', 'ja'), ('en-US', 'en'), ('ko-KR', 'ko')]:
        l = new_logs()
        c2, p2 = new_page(browser, l, locale=loc)
        p2.goto(URL, wait_until='networkidle'); wait_ready(p2); p2.wait_for_timeout(400)
        got = p2.evaluate("() => document.documentElement.lang")
        check(f'navigator.language={loc} · 쿼리·저장값 없음 → {exp}', got == exp, got)
        c2.close()

def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for L in ['en', 'ja']:
            lang_flow(browser, L, SPEC[L])
        persistence_and_priority(browser)
        browser.close()

    passed = sum(1 for r in results if r['ok'])
    total = len(results)
    print(f'\n=== {passed}/{total} checks passed ===')
    out_json = os.path.join(SHOTDIR, 'retroon-verify-i18n.json')
    with open(out_json, 'w', encoding='utf-8') as f:
        json.dump({'url': URL, 'passed': passed, 'total': total, 'results': results}, f, ensure_ascii=False, indent=2)
    print('report:', out_json)
    return 0 if passed == total else 1

if __name__ == '__main__':
    sys.exit(main())
