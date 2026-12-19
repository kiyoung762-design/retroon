# 📷 레트로ON — 90년대 올드폰·필름 감성 카메라

다온소프트의 필름·올드폰 감성 카메라 PWA.
실제 Canvas 픽셀 처리로 필름 10종과 그레인·빛샘·비네트·번짐·날짜 스탬프·폴라로이드 프레임을 적용하고,
사진은 브라우저 안에서만 처리·저장됩니다(서버 전송 0).

- 라이브: https://kiyoung762-design.github.io/retroon/
- 저장소: https://github.com/kiyoung762-design/retroon

## 기능

- **카메라 촬영** (`getUserMedia`, 전/후면 전환) · **앨범 불러오기** · **샘플 사진 4장** 내장
- **오리지널 필름 필터 10종** (Canvas 컬러 매트릭스 + 채널 커브 LUT + 페이드 + 틴트)
  - 무료 5종: `98 디카`, `서울 필름`, `일회용 800`, `카페 400`, `흑백 400`
  - PRO 5종: `크림 웨딩`, `홍대 밤`, `여름 바닷가`, `유럽 200`, `노을 160`
    — 미리보기 무료, 저장은 1회 맛보기 후 월 2,500원 / 평생 소장 안내 모달
- **효과**: 그레인 · 빛샘(없음/좌/우/랜덤) · 비네트 · 번짐(Bloom)
- **보정**: 노출 · 대비 · 채도 · 색온도
- **날짜 스탬프**: `'98 12 19` / `'26 12 19` / 오늘 날짜 / 끄기 — 오렌지 7세그먼트 LCD
- **프레임**: 3:4 · 1:1 · 9:16 · 폴라로이드(흰 여백 + 손글씨 한 줄 메모)
- **원본 ↔ 보정 비교** (탭 토글 / 꾹 누르기)
- **고화질 저장** JPG / PNG (1080×1440 · 1080×1080 · 1080×1920 · 폴라로이드 1200×1400)
- **내 필름롤**: IndexedDB에 보관, 다시 보기·기기에 저장·삭제
- PWA: `manifest.json`, `sw.js`, 아이콘 세트(192/512/maskable)

## 구조

```
index.html · manifest.json · sw.js · .nojekyll
css/app.css            다크 매트 카메라 바디 (#101012 · #F4EFE6 · #FF7A2F)
js/app.js              렌더 파이프라인 · UI · 카메라 · IndexedDB 필름롤
assets/samples/*.jpg   샘플 실사 사진 4장 (720×960)
icons/*                앱 아이콘
tools/make_icons.py    아이콘 생성 스크립트
tools/verify.py        Playwright 라이브 검증 스크립트
```

## 검증

```
python3 tools/verify.py https://kiyoung762-design.github.io/retroon/
```
