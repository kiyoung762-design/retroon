#!/usr/bin/env python3
"""레트로ON 개인정보처리방침 · 스토어 링크 라이브 검증 — Playwright (390×844).

[기록] 이 스크립트는 v13 시점(PRO 이용권·요금표) 기준입니다. v14 전 기능 100% 무료 개편 이후의
검증은 tools/verify_v14.py 를 실행하세요. (v13 PRO 검사 항목들은 v14에서 의도적으로 무효입니다.)

    python3 tools/verify_privacy.py https://kiyoung762-design.github.io/retroon/ /workspace/downloads

확인 항목:
- privacy.html HTTP 200 · 3개국어(KO/EN/JA) 전환 · ?lang= 우선순위 · 언어 버튼 · 390px 가로 넘침 0
- 필수 고지(로컬 처리 100% · 서버 전송 0 · 카메라·위치 권한 · 광고/추적 SDK 없음)와 사업자 정보(다온소프트 · 김기영 · 428-17-02859 · kiyoung762@gmail.com)
- 메인 페이지 하단 ‘개인정보처리방침’ 링크와 PRO 모달 안 링크 → privacy.html 이동 · 언어 따라 링크 문구 번역(KO/EN/JA)
- 메인 페이지 회귀: 콘솔 오류 0 · 390px 가로 넘침 0 · PRO 모달 화면 안(overflow 0)
- 스크린샷 저장: retroon-privacy-ko/en/ja-390.png · retroon-privacy-link-pro.png
"""
import sys, os, json, urllib.request, urllib.error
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

REQ = {
    'ko': ['100% 기기 안에서만', '0건', '카메라 권한', '위치 권한', '광고', '제3자 추적 SDK가 없습니다', '다온소프트', '김기영', '428-17-02859', 'kiyoung762@gmail.com', '카메라', '위치', '기기 안에서만 처리', '전송·저장되지 않습니다'],
    'en': ['100% processed on your device', 'zero transfers', 'Camera permission', 'Location permission', 'no ads or third-party tracking SDKs', 'DAONSOFT', '428-17-02859', 'kiyoung762@gmail.com', 'never sent to or stored on an external server'],
    'ja': ['100%端末内で処理', '0件', 'カメラ権限', '位置情報権限', '広告', '第三者トラッキングSDKはありません', 'DAONSOFT', '428-17-02859', 'kiyoung762@gmail.com', '外部サーバーへ送信・保存されません'],
}
TITLE = {'ko': '개인정보처리방침 — 레트로ON', 'en': 'Privacy Policy — RetroON', 'ja': 'プライバシーポリシー — レトロON'}

def main():
    # HTTP 200 (fetch 직접)
    try:
        r = urllib.request.urlopen(URL + 'privacy.html', timeout=30)
        code = r.status
        html = r.read().decode('utf-8', 'replace')
        check('privacy.html HTTP 200', code == 200 and len(html) > 5000, f'HTTP {code} · {len(html)} bytes')
    except Exception as e:
        check('privacy.html HTTP 200', False, repr(e))
        html = ''
    check('privacy.html 소스 — 다온소프트 · 대표 김기영 · 사업자등록번호 428-17-02859 · 문의 이메일 · 시행일 2026-12-20',
          all(k in html for k in ['다온소프트', '김기영', '428-17-02859', 'kiyoung762@gmail.com', '2026년 12월 20일', 'DAONSOFT']),
          'ok' if all(k in html for k in ['다온소프트', '김기영', '428-17-02859', 'kiyoung762@gmail.com']) else 'missing')
    check('privacy.html 소스 — 미구현 AI(타임머신·AI 지우개·AI 만화) 언급 0 · 「피클」 0',
          not any(w in html for w in ['타임머신', 'Time Machine', 'タイムマシン', 'AI 지우개', 'AI Eraser', 'AI 만화', '피클', 'Pickle', 'ピクル']), '')

    with sync_playwright() as p:
        b = p.chromium.launch()

        # ── 1) privacy.html 3개국어 · 390px
        for lang in ['ko', 'en', 'ja']:
            loc = {'ko': 'ko-KR', 'en': 'en-US', 'ja': 'ja-JP'}[lang]
            ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale=loc)
            pg = ctx.new_page()
            errs = []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errs.append(str(e)))
            resp = pg.goto(URL + 'privacy.html' + (f'?lang={lang}' if lang != 'ko' else ''), wait_until='networkidle')
            info = pg.evaluate("""() => {
              const on = [...document.querySelectorAll('.doc')].filter(d => getComputedStyle(d).display !== 'none');
              const txt = on.map(d => d.innerText).join('\\n');
              const over = [...document.querySelectorAll('.doc.on *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > 390.6 || r.left < -0.6); }).map(e => e.tagName + '.' + e.className).slice(0, 6);
              const btns = [...document.querySelectorAll('[data-lang-btn]')].filter(x => x.getAttribute('aria-pressed') === 'true').map(x => x.dataset.langBtn);
              return {lang: document.documentElement.lang, title: document.title, on: on.map(d => d.dataset.doc), txt,
                      sw: document.documentElement.scrollWidth, over, btns, h1: on[0] ? on[0].querySelector('h1').innerText : ''};
            }""")
            missing = [k for k in REQ[lang] if k not in info['txt']]
            check(f'[{lang}] privacy.html — 언어 전환({lang}) · 제목 · 필수 고지·사업자 정보 · 390px 넘침 0 · 콘솔 오류 0',
                  resp.status == 200 and info['on'] == [lang] and info['lang'] == lang and info['title'] == TITLE[lang]
                  and info['btns'] == [lang] and info['sw'] <= 390 and not info['over'] and not missing and not errs,
                  f"HTTP {resp.status} / on {info['on']} / title '{info['title']}' / sw {info['sw']} / over {info['over']} / missing {missing} / errs {errs[:2]}")
            pg.screenshot(path=os.path.join(SHOTDIR, f'retroon-privacy-{lang}-390.png'), full_page=False)
            ctx.close()

        # ── 2) 언어 버튼 클릭 · ?lang= 우선순위
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR')
        pg = ctx.new_page()
        pg.goto(URL + 'privacy.html?lang=ja', wait_until='networkidle')
        q_lang = pg.evaluate("() => document.documentElement.lang")
        pg.click('[data-lang-btn="en"]'); pg.wait_for_timeout(200)
        after = pg.evaluate("() => ({lang: document.documentElement.lang, title: document.title, search: location.search, back: document.getElementById('backLink').innerText})")
        check('privacy.html — ?lang=ja 우선 적용 · English 버튼 클릭 시 즉시 전환·주소 갱신',
              q_lang == 'ja' and after['lang'] == 'en' and after['title'] == TITLE['en'] and 'lang=en' in after['search'] and 'Back' in after['back'], f'{q_lang} → {after}')
        ctx.close()

        # ── 3) 메인 페이지: 개인정보처리방침 링크(하단·PRO 모달) · 3개국어 문구 · 회귀 0
        for lang in ['ko', 'en', 'ja']:
            loc = {'ko': 'ko-KR', 'en': 'en-US', 'ja': 'ja-JP'}[lang]
            ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale=loc)
            pg = ctx.new_page()
            errs = []
            http_bad = []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('response', lambda r: http_bad.append(f'{r.status} {r.url}') if (r.status >= 400 and '127.0.0.1' not in r.url and 'favicon' not in r.url) else None)
            pg.goto(URL + (f'?lang={lang}' if lang != 'ko' else ''), wait_until='networkidle')
            pg.wait_for_function("() => { const s = document.getElementById('splash'); return !s || s.hidden; }", timeout=12000)
            home = pg.evaluate("""() => {
              const a = document.getElementById('privacyLink'); const r = a.getBoundingClientRect();
              const pn = document.querySelector('.privacy-note').getBoundingClientRect();
              return {text: a.innerText.trim(), href: a.getAttribute('href'), right: Math.round(r.right), bottom: Math.round(pn.bottom),
                      vh: innerHeight, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight};
            }""")
            exp_link = {'ko': '개인정보처리방침', 'en': 'Privacy Policy', 'ja': 'プライバシーポリシー'}[lang]
            check(f'[{lang}] 메인 하단 개인정보처리방침 링크 — 문구 번역 · privacy.html · 390px 화면 안 · 가로 넘침 0 · 콘솔 오류 0',
                  home['text'] == exp_link and home['href'] == 'privacy.html' and home['right'] <= 390 and home['bottom'] <= home['vh'] + 1
                  and home['sw'] <= 390 and not errs and not http_bad,
                  f"{home} / errs {errs[:2]} / http {http_bad[:2]}")

            # PRO 모달 열기: PRO 필름 맛보기 저장 1회 → 두 번째 저장에서 모달
            pg.click('.fchip[data-id="cream"]'); pg.wait_for_timeout(350)
            pg.click('#shutterBtn'); pg.wait_for_timeout(1600)
            if not pg.eval_on_selector('#savedBackdrop', 'el => el.hidden'):
                pg.click('#savedClose'); pg.wait_for_timeout(260)
            pg.click('#shutterBtn'); pg.wait_for_timeout(650)
            pro = pg.evaluate("""() => {
              const bd = document.getElementById('proBackdrop'); const m = document.querySelector('.pro-modal'); const r = m.getBoundingClientRect();
              const a = document.getElementById('proPrivacyLink'); const ar = a.getBoundingClientRect();
              return {open: !bd.hidden, text: a.innerText.trim(), href: a.getAttribute('href'),
                      top: Math.round(r.top), bottom: Math.round(r.bottom), sh: m.scrollHeight, ch: m.clientHeight,
                      right: Math.round(ar.right), linkBottom: Math.round(ar.bottom), sw: document.documentElement.scrollWidth};
            }""")
            check(f'[{lang}] PRO 모달 안 개인정보처리방침 링크 — 문구 번역 · 모달 화면 안(스크롤 0) · 390px 넘침 0',
                  pro['open'] and pro['text'] == exp_link and pro['href'] == 'privacy.html' and pro['top'] >= 0 and pro['bottom'] <= 845
                  and pro['sh'] <= pro['ch'] + 1 and pro['right'] <= 390 and pro['sw'] <= 390,
                  pro)
            if lang == 'ko':
                pg.screenshot(path=os.path.join(SHOTDIR, 'retroon-privacy-link-pro.png'), full_page=False)
            # 링크 클릭 → privacy.html 이동 (ko만)
            if lang == 'ko':
                pg.click('#proPrivacyLink'); pg.wait_for_load_state('networkidle'); pg.wait_for_timeout(250)
                moved = pg.url.split('?')[0].endswith('/privacy.html') and pg.evaluate("() => document.documentElement.lang === 'ko'")
                check('[ko] PRO 모달 링크 클릭 → privacy.html 이동', moved, pg.url)
            ctx.close()
        b.close()

    ok = sum(1 for r in results if r['ok'])
    print(f'\n== {ok}/{len(results)} PASS ==')
    with open(os.path.join(SHOTDIR, 'retroon-verify-privacy.json'), 'w', encoding='utf-8') as f:
        json.dump(results, f, ensure_ascii=False, indent=1)
    sys.exit(0 if ok == len(results) else 1)

if __name__ == '__main__':
    main()
