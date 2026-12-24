# 🤍 루미 (LUMI) — 미니멀 화이트 매거진 카메라

> v20 — **라이브 카메라 & 필터 초선명(크리스프) 화질 업그레이드**를 넣었습니다. 실기기에서 “필터 적용하면 흐리게 보이던데 깔끔하게”라고 해 주신 그대로, ① 전체화면 라이브 캔버스를 `LIVE_SCALE_FS 0.6(648×864)` → 화면 물리 픽셀에 맞춘 **동적 0.9~1.0(972×1296 ~ 1080×1440)** 로 올리고, ② 아트·필름 20종의 과한 번짐(bloom)·할레이션·그레인·뿌연 안개(낮은 대비·들뜬 블랙·강한 워시)를 크리스프하게 다시 튜닝하고, ③ 그레이드+디테일 언샤프를 한 번의 픽셀 패스로 합치고(강도 0.4 = v19의 약 1.7배) ④ 촬영 캡처도 고화질 이중선형(`imageSmoothingQuality:'high'`) · 저장 JPEG `0.96` 으로 또렷하게. 필터를 눌러도 원본보다 쨍하고 깨끗하게 보입니다 — 첫 화면 기본값 ‘원본 · 내추럴’(무보정 원본)과 전체화면 라이브·비밀저장소·AI 스튜디오·3개국어는 100% 그대로입니다.


## v20 — 라이브 카메라 & 필터 초선명(크리스프) 화질 업그레이드

- **라이브 뷰파인더 해상도 상향** — `liveScale()` 이 전체화면 라이브에서 `clamp(min(1080, viewportW × DPR) / baseW, LIVE_SCALE_FS 0.9, LIVE_SCALE_FS_MAX 1.0)` 를 계산: DPR2 → **972×1296**, DPR3 → **1080×1440**(v19 648×864 대비 2.25~2.78× 픽셀). `getUserMedia` 요청도 `width:{ideal:1080}` · `height:{ideal:1440}` 로 3:4 출력(1080×1440)에 맞춘 고해상도 스트림. 모든 캔버스 컨텍스트 `imageSmoothingQuality = 'high'`.
- **크리스프 튜닝(아트 10종 · 필름 10종)** — 과한 `bloom`(예: 52→10, 56→12)·`halation`(42→6 등)·`grain`(44~58→16~24)·`fade`(20~26→8~10)·과한 저대비(con -14→-4)를 절제하고 맑은 대비·선명한 색감으로 재조정. 오버레이 워시(눈·비·햇살·노을)와 빛샘(screen 0.62)·그레인(0.7→0.42)·번짐 합성(0.92→0.62)도 대폭 낮춰 **배경 사진은 선명하게 유지**.
- **초선명 파이프라인** — `applyGradeDetail()` 이 컬러 그레이드(LUT)와 디테일 언샤프(`CRISP_DETAIL = 0.4 · thresh 2`, v19 0.16×1.5=0.24)를 한 번의 `getImageData/putImageData` 로 처리하고 src 버퍼를 재사용. 무보정 원본(`pipe.raw`)은 지금처럼 픽셀 가공 0(v18 유지). 번짐·할레이션은 절반 해상도에서 블러 후 고화질 업스케일.
- **성능(고해상도 라이브 대응)** — `buildPipeline()` 상태 서명 캐시(LUT 재생성 0) · 눈·비·햇살·노을 오버레이 `sceneArtCache` 블릿 · 동안 보정(인물) 라이브 고속 경로(`applyYouthLive`: 절반 해상도 스무딩 + 톤업 LUT) · `Float32Array` 스크래치 재사용(매 프레임 75MB 할당 제거) · `liveMs`/`liveFrames` 상태 노출. 라이브 프레임 시간: 원본 ~5ms · 아트·필름 32~62ms · 인물 ~90ms(헤드리스 서버 CPU 기준).
- **촬영·저장** — `captureFrame()` 캡처 `imageSmoothingQuality:'high'` · 저장 JPEG 품질 `0.96` · 1080×1440.
- **v19·v18 회귀 0** — 유라이크 전체화면 라이브(100dvh) · 상단 `×`/일반·비밀/`↻` · 하단 필터칩·눈비 슬라이더·앨범·셔터·편집 · 첫 화면 ‘원본 · 내추럴’(raw) · 비밀저장소(AES-GCM · 다운로드 0 · 3장 무료→PRO) · AI 스튜디오 4종 + PRO 모달 + GPS + KO/EN/JA(한글 0).
- **검증**: `tools/verify_v20.py` — 390×844 · 1080×1440 체크·라인 패턴 가짜 카메라 스트림으로 **라플라시안 분산(선명도)·대비(stdL)·화면표시(780×1688)** 정량 비교: v19에서 아트 6종이 원본의 0.28~0.63×로 무너지던 선명도가 v20에서 **1.09~1.42×(화면표시 0.98~1.35×)** 로 유지·향상, 저장본(맑은 날) 7778 vs 원본 6767. 72항목 전부 PASS · 콘솔/페이지 에러 0 · 4xx/5xx 0.
- **캐시**: `sw.js` `retroon-shell-v20`, 자산 `?v=20`.
- **스크린샷**: `downloads/lumi_v20_crisp_live.png` · `downloads/lumi_v20_crisp_art.png`

## v19 — 유라이크 전체화면 라이브 카메라

- **전체화면 진입** — `startCamera()` 성공 직후 `enterFullscreenLive()` → `body.is-live-fullscreen` + `#liveUI` 표시. `.stage`·`.vf`·`#preview` 가 `position:fixed; inset:0; width:100vw; height:100dvh; background:#000` 로 화면을 꽉 채우고 `#preview` 는 `object-fit:cover`. 화이트 매거진 `.topbar`·`.secret-bar`·`.deck`·`.dock`·`.foot` 은 `display:none`.
- **라이브 해상도** — 전체화면에서는 `LIVE_SCALE_FS = 0.6`(648×864)으로 렌더해 화면 크기에 맞춰 더 선명하게. 일반(인앱 뷰파인더) 라이브는 기존 `LIVE_SCALE 0.34` 그대로.
- **상단 플로팅**(`safe-area-inset-top` 존중) — 좌 `×`(`#liveFsClose`, 스트림 정지 → 편집 복귀) · 중앙 슬림 `🔓 일반 | 🔒 비밀` 미니 알약(`#liveSecretSeg` — 비밀 ON 이면 인디고 글로우 + `🔒 갤러리 미저장` 노트) · 우 `↻`(`#liveFsFlip`, 전/후면 전환 · 전면 거울 반전 유지).
- **하단 플로팅**(`safe-area-inset-bottom` 존중 · 어두운 하단 그라데이션) — 미니 필터칩 캐러셀 `#liveChipRow`(원본·내추럴 + 아트 10종 + `필름` 전환 칩 → 필름 10종 · `✦ 아트` 복귀 칩, 탭 한 번으로 실시간 교체) · 눈/비 감성 선택 시 슬림 반투명 `0~100%` 슬라이더(`#liveMoodRange`, 메인 아트 슬라이더와 값 공유) · `앨범`(`#liveAlbumBtn`) · 중앙 대형 원형 셔터(`#liveFsShutter` 78px, 일반 흰 링/코어 · 비밀 인디고 링/자물쇠) · `✨ 편집`(`#liveEditBtn`).
- **촬영 동작** — 셔터 → 셔터음 + 전체화면 화이트 플래시(`#liveFsFlash.go`) → `drawCover` 로 1080×1440 캡처 → 150ms 뒤 `stopCamera(false)`(`track.stop()` · `exitFullscreenLive()`) → `state.source={kind:'captured'}` → 화이트 매거진 편집 화면 복귀(`방금 찍은 사진` · 선택한 아트/필름이 그대로 적용 · 아트·필름·보정·AI·저장 바로 가능).
- **필터 로직** — `liveSelectArt()`(원본/아트 교체, 전체화면에서는 토스트 없이) · `liveSelectFilm()`(`selectFilter`) · `updateLiveFilterUI()`(활성 칩·눈/비 슬라이더·필름 목록 중 슬라이더 숨김). 비밀 모드는 기존 `updateSecretUI()` 가 라이브 미니 알약·인디고 글로우·셔터 자물쇠를 함께 갱신 — 메인 세그먼트와 같은 `secretSetNormal()`/`secretRequestOn()` 사용.
- **정리** — `stopCamera()` 가 항상 `exitFullscreenLive()` · `visibilitychange` · `pagehide` · `×` · 촬영 완료 · 앨범 선택 시 `track.stop()`. `getUserMedia` 실패 시 기존처럼 안내 토스트 + `<input capture>` 기본 카메라 폴백(전체화면 진입 안 함).
- **v18 회귀 0** — 첫 화면 ‘원본 · 내추럴’(`raw`) · 새로고침 초기화 · 원본 비교 고착 방지 · 비밀저장소 AES-GCM 저장(다운로드 0) · EN/JA 번역 그대로.
- 검증: `tools/verify_v19.py` (Playwright · 390×844 · 고정 장면 가짜 카메라 스트림 · 58항목)
- 캐시: `sw.js` `retroon-shell-v19`, 자산 `?v=19`.
- 스크린샷: `downloads/lumi_v19_fullscreen_live.png` · `downloads/lumi_v19_fullscreen_snow.png` · `downloads/lumi_v19_after_capture.png`

> v18 — 앱을 열었을 때 첫 화면 기본값을 **‘원본 · 내추럴’(무보정 원본 사진)** 으로 초기화했습니다. 아트·필름·효과·보정을 아무리 쓰고 새로고침해도 첫 화면은 다시 깨끗한 원본으로 시작하고, 사용자가 아트·필름 탭에서 직접 고를 때만 즉시 적용됩니다. ‘원본 · 내추럴’ 칩을 누르면 아트·필름·효과·보정을 모두 걷어낸 무보정 원본으로 돌아옵니다. 비밀저장소 PIN/암호문·언어·GPS·필름롤은 그대로 보존됩니다.

## v18 — 첫 화면 ‘원본 · 내추럴’ 기본값

- **기본 상태** — `state.filterId = 'none'`(필름 없음) · `state.art = ''` · 효과 4종(그레인·비네트·번짐·할레이션) 0 · 빛샘 없음 · 보정 5종(노출·대비·채도·색온도·동안) 0 · 날짜 스탬프 OFF · 로고 각인 OFF.
- **무보정 원본** — `ORIGINAL_FILTER`(내부 id `none`) 추가. `buildPipeline()` 이 아트·필름 없음 + 효과·보정 0 을 `pipe.raw` 로 판정하면 색보정·동안·디테일 샤픈을 건너뛰고 소스 픽셀을 그대로 그립니다(원본 비교 `compare` 와 픽셀 동일).
- **아트 ‘원본 · 내추럴’ 칩** — 누르면 아트·필름·보정을 모두 걷어낸 깨끗한 원본으로(`applyOriginalDefaults` / `resetToOriginal`). 아트 칩을 다시 눌러 해제할 때도 동일. 토스트 `toast.original` KO/EN/JA.
- **새로고침·첫 실행** — `init()` 에서 `loadPrefs()` 뒤 `applyOriginalDefaults()` + `state.stamp = 'off'` + `state.wm.logoOn = false`. 이전에 고른 아트·필름·스탬프가 첫 화면을 덮지 않음.
- **보존** — `localStorage` 의 비밀저장소 PIN 메타(`retroon_secret_v1`)·언어(`retroon_langmode_v1`/`retroon_lang`)·GPS(`retroon_geo_v1`/`retroon_geosrc_v1`)·`retroon_prefs_v1`(형식/소리 등) 와 IndexedDB `retroon-roll`(필름롤·`secret_photos`)은 지우지 않음.
- **v17 회귀 0** — 인앱 카메라·원본 비교 고착 수정·비밀저장소·아트 10종·필름 10종·보정·프레임 그대로(verify_v17 기능 항목 전부 통과, 버전 문자열 2항목만 v18로 갱신).
- 검증: `tools/verify_v18.py` (Playwright · 390×844 · 40항목)
- 캐시: `sw.js` `retroon-shell-v18`, 자산 `?v=18`.

> v17 — 「사진을 찍거나 불러온 뒤 아트·필름·보정을 바꿔도 사진이 안 바뀜」 버그를 고치고, **카메라 버튼을 누르면 앱 뷰파인더 안에서 실시간 카메라 화면(getUserMedia)** 이 흐르며 필터가 실시간으로 먹는 **인앱 카메라**를 넣었습니다. 셔터 = 찰칵 촬영 → 그 사진을 편집 프리뷰로 올리고 스트림을 끔 → 아트·필름·보정을 자유롭게 바꾼 뒤 다시 셔터(저장). getUserMedia 를 못 쓰는 기기·권한 거부·비보안 환경에서는 안내 토스트와 함께 기기 기본 카메라(`<input type="file" capture="environment">`)로 안전하게 폴백합니다.

## v17 — 촬영 후 필터 변경 버그 수정 + 인앱 실시간 카메라

- **근본 원인 ①「원본 비교(compare)」 상태 고착** — 뷰파인더를 길게 누르거나 `원본` 칩을 누를 때 `pointerup` 이 버튼/뷰파인더 밖에서 떨어지면(모바일 터치에서 흔함) 비교 상태가 `true` 로 남았고, 그 뒤로는 `renderScene` 이 원본 경로로만 그려서 아트·필름·보정을 눌러도 **아무 변화가 없었습니다**. → `window` 포인터 해제 + 짧은 탭=토글 / 길게 누르기(누르는 동안만)로 재작성, 아트·필름·보정을 바꾸면 비교 자동 해제, 촬영·앨범·샘플 전환 시 임시 상태 초기화(`resetTransientViewState`).
- **근본 원인 ② 숨긴 `<video>`** — `<video hidden>`(display:none)은 일부 안드로이드 WebView 에서 프레임을 캔버스로 넘기지 못해 라이브 화면/촬영본이 검거나 멈춘 채가 될 수 있었습니다. → `<video class="vf-video">` 를 뷰파인더 안 레이어로 옮기고 캔버스가 덮는 구조로 변경. `await video.play()` 가 늦게 풀려도 바로 라이브로 들어가고 첫 프레임을 최대 2.5초 기다립니다.
- **근본 원인 ③ 라이브 루프·예약 렌더** — 라이브 중 `renderScene` 오류가 한 번 나면 rAF 루프가 죽고 `state.live` 가 남아 필터 변경이 막혔습니다 → try/catch + 선예약, 라이브 중에도 `schedulePreview` 동작, `previewDirty` 로 최신 상태 재렌더.
- **인앱 카메라** — `카메라` 버튼 → `getUserMedia` 실시간 뷰파인더(현재 아트·필름·보정 실시간 반영) · 전/후면 전환 `↻`(`#vfLiveFlip` / 카메라 버튼) · 라이브 닫기 `×` · 전면 셔터는 좌우 거울 반전(저장본도 동일) · 셔터=촬영 · 비밀저장소 ON 이면 저장은 암호화 비밀 폴더로만 · `visibilitychange`/`pagehide`/촬영/닫기/앨범 전환 시 `track.stop()`.
- **폴백** — getUserMedia 실패(권한 거부·미지원·장치 없음·첫 프레임 없음) → 토스트 `앱 카메라를 바로 열 수 없어 기기 기본 카메라로 엽니다.` + `#cameraInput`(`capture="environment"`) 기본 카메라.
- **고해상도 로더** — `createImageBitmap({imageOrientation:'from-image'})` 1순위, 긴 변 2400px 초과 시 축소, 실패 시 `<img>` 폴백 (EXIF 회전·대용량 사진 안전).
- **i18n** — `toast.cameraFallback` KO/EN/JA 추가, 라이브 버튼·전환 라벨 번역.
- 검증: `tools/verify_v17.py` (Playwright · 390×844 · 59항목 — 가짜 카메라 스트림으로 라이브 촬영 → 아트/필름/보정 픽셀 해시, compare 고착, 비밀저장소 저장, 폴백, EN/JA 한글 0, 에러 0, 넘침 0)
- 캐시: `sw.js` `retroon-shell-v18`, 자산 `?v=18`.

> v16 — 앱 표시명을 **루미 (LUMI)** 로 바꾸고, 이전의 90년대 다크·주황 테마를 완전히 걷어낸 **미니멀 화이트 매거진 톤**으로 전면 리디자인했습니다. 기존 URL·저장소(`kiyoung762-design/retroon`), IndexedDB DB 이름(`retroon-roll`), `localStorage` 키는 데이터 보존을 위해 그대로입니다. 다운로드 파일명 접두사는 `lumi_`, 오프닝 음성은 새 음성으로 교체할 때까지 기본 재생 OFF(`INTRO_ENABLED = false`).

## v16 화이트 매거진 리디자인

- **디자인 시스템** — 순백/소프트 아이보리(`#FFFFFF`, `#F6F6F8`, 칩 `#F0F0F4`), 헤어라인(`#E6E6EC`), 딥 차콜 잉크(`#111113`, 보조 `#6B6B76`), 부드러운 그림자. 일반 모드는 모노크롬 차콜, **비밀저장소 ON 모드만 딥 슬레이트/인디고(`#312E81` / `#4338CA`)** 포인트 + 뷰파인더 얇은 인디고 테두리 + `🔒 비밀저장소 ON · 갤러리 미저장` 알약 배지. `manifest.json` 테마/배경 `#FFFFFF`.
- **로고** — 미니멀 빛·조리개 SVG 마크 + `LUMI` / 서브 `루미` (EN·JA는 `LUMI` + `MAGAZINE CAMERA` / `マガジンカメラ`).
- **기본값** — **날짜 스탬프 기본 OFF**, **로고 각인(워터마크) 기본 OFF** (원하면 `보정 → 날짜`에서 켜기).
- **메인 화면 로직** —
  1. 상단 1줄 헤더: `LUMI` 로고 · `📍 현위치 한국` 배지 · `KO` 언어 · `🔒 비밀 폴더` · 필름롤 아이콘 (JPG/셔터음 토글은 보정 탭으로 이동)
  2. 중앙 대형 매거진 뷰파인더(`border-radius: 22px`)
  3. 뷰파인더 바로 아래 `🔓 일반 | 🔒 비밀저장소` 슬림 세그먼트
  4. 메인 도구 4탭 — 기본 선택 **`아트`**:
     - **아트** — `원본 · 내추럴` + 환경별 아트 모드 10종(인물·야경·카페·음식·노을·비 감성·여행·네온·눈 감성·맑은 날) 화이트 매거진 썸네일 캐러셀. `🌧 비 감성`·`❄️ 눈 감성` 선택 시 바로 아래 0~100% 세기 슬라이더 표시(저장 캔버스에도 반영)
     - **필름** — 옛 필름 10종(`98 디카` … `노을 160`) 캐러셀
     - **보정** — 인라인 화이트 시트: 효과(그레인·빛샘·할레이션·비네트·번짐) / 보정(동안·노출·대비·채도·색온도) / 날짜(스탬프·워터마크 3종) / 프레임(비율·에디션 30종·분할) + 저장 형식(JPG/PNG)·셔터음
     - **✨ AI (PRO)** — AI 스튜디오 모달
  5. 하단 셔터 바: `앨범` · 원형 매거진 셔터(일반 차콜 / 비밀 모드 인디고) · `카메라`
  6. 얇은 푸터: `기본 기능 무료 · 기기 내 처리(서버 전송 0) · 개인정보처리방침`
- **모달·시트 전부 화이트 매거진 톤** — PIN 만들기/잠금 해제, 비밀 폴더, AI 스튜디오·상세, PRO 요금제(준비 중), 저장 완료 미리보기, 필름롤, `privacy.html`.
- 검증: `tools/verify_v16.py` (Playwright · 390×844 · 91항목)

## 기능 (v15에서 그대로 보존)

- **🔒 비밀저장소 모드 / 비밀 폴더** — 4자리 PIN(PBKDF2-SHA256 210,000회 + 랜덤 salt, 평문 저장 없음) · 사진·메타·썸네일 **Web Crypto AES-GCM 256bit** 암호화 후 IndexedDB `secret_photos`에만 저장(다운로드 0건 · 서버 전송 0 · 일반 필름롤과 분리) · `visibilitychange`·2분 비활동·새로고침 시 자동 잠금 · 갤러리로 내보내기(복사만 / 내보내고 삭제) · 전체 갤러리로 내보내기(진행률·완료·원본 삭제 선택) · 필름롤로 이동 · 영구 삭제 · PIN 변경(재암호화) · 전체 비우기 · PIN 잊음 초기화 · 삭제 전 “먼저 PIN을 풀고 갤러리로 내보내세요” 경고(KO/EN/JA)
  - **무료 3장 체험** — 4번째 비밀 사진 저장부터 `🔒 PRO로 무제한 잠금 해제 (준비 중)` 모달. 이미 저장한 사진의 열람·PIN 해제·내보내기·삭제는 항상 무료.
- **✨ AI 스튜디오 (PRO · API 연결 준비 중)** — 4종 카드(초고화질 복원·행인·전선 마법 지우개·조명 다시 비추기·영화 스틸컷 재탄생) · 상세 모달(사진 선택 로컬 미리보기 · 전/후 설명 · 예상 크레딧 · 알림 받기 · PRO 요금제 보기) · 영화 스틸컷 인기 변환 스타일 프리셋 5종. **가짜 변환 결과·가짜 결제 없음** — `js/ai-studio.js` · `js/pro-gate.js` 스텁(ready=false, `run()`/`requestCheckout()` → not-ready)
- **PRO 요금제 안내 모달(준비 중)** — 월 2,900원 / 연 29,000원(출시 예정 · 현재 실제 결제되지 않음) · 혜택 3종
- **📍 GPS 국가 자동 전환** — 외부 API 0(오프라인 좌표 경계: 한국/일본·대마도 예외/미국/글로벌) · 타임존 즉시 → GPS 정밀 → 수동 언어 선택 존중 · `📍 현위치 한국` / `📍 現在地 日本` / `📍 Location US`·`Location Global` 배지(누르면 자동 모드 복귀)
- **🎨 환경별 아트 모드 10종** — 원터치로 필름·그레인·빛샘·비네트·할레이션·노출·대비·채도·색온도를 조합 적용 · `❄️ 눈 감성`·`🌧 비 감성` 0~100% 세기 슬라이더(기본 45%)로 회화풍 오버레이(눈송이 보케 / 유리창 물방울·사선 빗줄기·빛번짐)가 저장 캔버스에도 그대로 반영
- **필름 필터 10종** — `98 디카`, `서울 필름`, `일회용 800`, `카페 400`, `흑백 400`, `크림 웨딩`, `홍대 밤`, `여름 바닷가`, `유럽 200`, `노을 160` (Canvas 컬러 매트릭스 + 채널 커브 LUT + 페이드 + 틴트)
- **효과**: 그레인 · 할레이션(0~100%) · 빛샘 6버튼(없음/좌/우/상단/대각선/랜덤) · 비네트 · 번짐(Bloom)
- **보정**: 노출 · 대비 · 채도 · 색온도 · 동안 보정(0~100%) · 편집 화면 핀치 줌 1×~3×
- **날짜 스탬프**: `'98 12 19` / `'26 12 19` / 오늘 날짜 / 끄기(기본) — 오렌지 7세그먼트 LCD
- **프레임**: 3:4 · 1:1 · 9:16 · 폴라로이드 · 에디션 6종 × 스타일 5종 = 30종 · 분할(콜라주) 15종
- **워터마크 3종**: 나만의 서명 · 앱 로고 각인(기본 OFF · 무료 토글) · 위치 QR(기본 OFF · 로컬 `vendor/qrcode.js`)
- **그 밖에**: 카메라 촬영(`getUserMedia` 전/후면 · 초선명 라이브) · 앨범 불러오기 · 샘플 사진 4장 · 원본 비교(길게 누르기) · 깨끗한 첫 화면 · 고화질 저장 JPG/PNG(1080×1440 등) · 저장 완료 미리보기 모달 · 내 필름롤(IndexedDB) · 다국어 KO/EN/JA · PWA(`manifest.json`, `sw.js` `retroon-shell-v20`)

## 구조

```
index.html · manifest.json · sw.js · .nojekyll · privacy.html
css/app.css            화이트 매거진 테마 (#FFFFFF · #F6F6F8 · #111113 · 비밀 모드 #312E81/#4338CA)
js/app.js              렌더 파이프라인 · UI · 카메라 · IndexedDB 필름롤 · 비밀저장소 · 워터마크
js/ai-studio.js        AI 스튜디오 스텁 (준비 중)
js/pro-gate.js         PRO 게이트 스텁 (준비 중)
vendor/qrcode.js       로컬 QR 코드 생성 라이브러리(MIT)
assets/splash_cover.jpg  앱 실행 표지 사진
assets/samples/*.jpg   샘플 실사 사진 4장
icons/*                앱 아이콘
tools/verify_v16.py    Playwright 검증 스크립트 — v16 (화이트 매거진 · 전체 기능 회귀 · KO/EN/JA · 390×844)
tools/verify_v17.py    Playwright 검증 스크립트 — v17 (인앱 카메라 · 촬영 후 필터 변경 · compare 고착 · 폴백 · KO/EN/JA)
tools/verify_v18.py    Playwright 검증 스크립트 — v18 (첫 화면 ‘원본 · 내추럴’ 기본값 · 무보정 원본 픽셀 · 새로고침 초기화 · 저장값 보존)
tools/verify_v19.py    Playwright 검증 스크립트 — v19 (유라이크 전체화면 라이브 카메라 · 플로팅 UI · 실시간 아트/필름/눈·비 슬라이더 · 촬영 복귀 · 비밀저장소 · 폴백 · KO/EN/JA)
tools/verify_v20.py    Playwright 검증 스크립트 — v20 (라이브 해상도 972×1296~1080×1440 · 선명도 라플라시안/대비 정량 비교 · 크리스프 아트·필름 20종 · 저장본 선명도 · 성능 liveMs · v19 기능 회귀)
```

## 검증

```
LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu:/workspace/.sysroot/root/usr/lib/x86_64-linux-gnu \
  python3 tools/verify_v20.py https://kiyoung762-design.github.io/retroon/ /workspace/downloads
```
