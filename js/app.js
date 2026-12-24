/* 루미 — 90년대 올드폰·필름 감성 카메라
   모든 사진 처리는 이 브라우저 안(Canvas)에서만 이루어지고 서버로 보내지 않는다. */
(() => {
  'use strict';

  /* ════════════════════════════ 상수 ════════════════════════════ */
  const SAMPLES = [
    { id: 'latte',  name: '카페 라떼', nameEn: 'Cafe Latte', nameJa: 'カフェラテ', src: 'assets/samples/cafe-latte.jpg',  alt: '햇살 드는 창가 카페의 라떼와 필름카메라' },
    { id: 'seoul',  name: '서울 야경', nameEn: 'Seoul Night', nameJa: 'ソウルの夜景', src: 'assets/samples/seoul-night.jpg', alt: '비 내리는 서울 골목의 밤 풍경' },
    { id: 'sunset', name: '바다 노을', nameEn: 'Sunset Beach', nameJa: '夕焼けの海', src: 'assets/samples/sunset-beach.jpg', alt: '노을 지는 바닷가' },
    { id: 'daily',  name: '햇살 산책', nameEn: 'Sunny Walk', nameJa: '日差しの散歩', src: 'assets/samples/daily-walk.jpg',    alt: '햇살 좋은 골목을 걷는 사람' },
  ];

  /* 필름 10종 — 모두 오리지널 네이밍. g: 컬러 그레이드, fx: 기본 효과값 */
  const FILTERS = [
    {
      id: 'd98', name: '98 디카', nameEn: '98 Digicam', nameJa: '98 デジカメ',
      sw: ['#dbe6c8', '#c9b278', '#3d4a39'],
      /* v20 크리스프 — v19의 과한 fade·bloom·grain을 절제해 또렷하고 깨끗한 98 디카 색감으로 */
      g: { sat: 0.98, exp: 0.1, con: -4, temp: 9, tint: 8, fade: 8, gam: [1.07, 1.1, 1.0], gain: [1.0, 1.0, 0.98], sh: [-0.3, 0.72, 0.5], hi: [0.55, 0.22, 0.0], mat: [1.02, 0.04, 0, 0.02, 1.0, 0.02, 0, 0.04, 0.95] },
      fx: { grain: 22, leak: 'none', vignette: 18, bloom: 8, halation: 0 },
    },
    {
      id: 'seoul', name: '서울 필름', nameEn: 'Seoul Film', nameJa: 'ソウルフィルム',
      sw: ['#f2b45f', '#3f7f86', '#12242a'],
      g: { sat: 1.04, exp: 0.0, con: 16, temp: 4, tint: -4, fade: 4, gam: [1.03, 1.02, 1.03], gain: [1.0, 0.99, 1.0], sh: [-0.55, 0.55, 1.0], hi: [1.0, 0.42, -0.35], mat: null },
      fx: { grain: 16, leak: 'none', vignette: 16, bloom: 6, halation: 0 },
    },
    {
      id: 'dispo800', name: '일회용 800', nameEn: 'Disposable 800', nameJa: '使い捨て 800',
      sw: ['#fff0d2', '#dc8a5c', '#1f1b24'],
      g: { sat: 1.18, exp: 0.14, con: 24, temp: -2, tint: -2, fade: 2, gam: [1.02, 1.0, 1.02], gain: [1.02, 1.0, 1.02], sh: [-0.1, 0.05, 0.45], hi: [0.55, 0.4, 0.35], mat: null },
      fx: { grain: 24, leak: 'none', vignette: 26, bloom: 4, halation: 0 },
    },
    {
      id: 'cafe400', name: '카페 400', nameEn: 'Cafe 400', nameJa: 'カフェ 400',
      sw: ['#f8dcab', '#c88f5d', '#402b1f'],
      g: { sat: 0.92, exp: 0.12, con: 0, temp: 22, tint: 4, fade: 7, gam: [1.06, 1.03, 0.94], gain: [1.0, 0.99, 0.95], sh: [0.45, 0.3, 0.05], hi: [0.95, 0.62, 0.2], mat: null },
      fx: { grain: 14, leak: 'none', vignette: 10, bloom: 8, halation: 0 },
    },
    {
      id: 'bw400', name: '흑백 400', nameEn: 'B&W 400', nameJa: 'モノクロ 400',
      sw: ['#ececec', '#8a8a8a', '#121212'],
      g: { sat: 0, exp: -0.02, con: 34, temp: 0, tint: 0, fade: 2, gam: [1.0, 1.0, 1.0], gain: [1.0, 1.0, 1.0], sh: [-0.1, 0.0, 0.2], hi: [0.2, 0.2, 0.25], mat: null },
      fx: { grain: 22, leak: 'none', vignette: 18, bloom: 0, halation: 0 },
    },
    {
      id: 'cream', name: '크림 웨딩', nameEn: 'Cream Wedding', nameJa: 'クリームウェディング',
      sw: ['#fff7ec', '#f4cbc4', '#a89390'],
      g: { sat: 0.92, exp: 0.3, con: -2, temp: 10, tint: -4, fade: 10, gam: [1.13, 1.09, 1.07], gain: [1.03, 1.0, 0.98], sh: [0.5, 0.3, 0.6], hi: [0.55, 0.45, 0.45], mat: null },
      fx: { grain: 8, leak: 'none', vignette: 4, bloom: 10, halation: 0 },
    },
    {
      id: 'hongdae', name: '홍대 밤', nameEn: 'Hongdae Night', nameJa: '弘大の夜',
      sw: ['#ff5fb6', '#5b4bff', '#0d0b28'],
      g: { sat: 1.26, exp: -0.18, con: 30, temp: -24, tint: -6, fade: 0, gam: [0.96, 0.98, 1.12], gain: [0.98, 0.96, 1.06], sh: [-0.7, 0.05, 1.0], hi: [1.0, 0.15, 0.95], mat: null },
      fx: { grain: 18, leak: 'none', vignette: 28, bloom: 10, halation: 0 },
    },
    {
      id: 'summer', name: '여름 바닷가', nameEn: 'Summer Beach', nameJa: '夏の海辺',
      sw: ['#c4f4ec', '#22bcc8', '#075c7c'],
      g: { sat: 1.3, exp: 0.3, con: 12, temp: 4, tint: 10, fade: 0, gam: [1.02, 1.09, 1.09], gain: [0.98, 1.01, 1.04], sh: [-0.55, 0.9, 0.95], hi: [0.75, 0.7, 0.15], mat: null },
      fx: { grain: 12, leak: 'none', vignette: 10, bloom: 6, halation: 0 },
    },
    {
      id: 'europe', name: '유럽 200', nameEn: 'Europe 200', nameJa: 'ヨーロッパ 200',
      sw: ['#ebdcae', '#8e9c62', '#35321f'],
      g: { sat: 0.92, exp: 0.06, con: 4, temp: 14, tint: 8, fade: 8, gam: [1.04, 1.05, 0.94], gain: [1.0, 1.0, 0.93], sh: [-0.25, 0.55, 0.05], hi: [0.75, 0.52, 0.12], mat: null },
      fx: { grain: 16, leak: 'none', vignette: 14, bloom: 4, halation: 0 },
    },
    {
      id: 'sunset160', name: '노을 160', nameEn: 'Sunset 160', nameJa: '夕焼け 160',
      sw: ['#ffd57e', '#ff7a2f', '#5c1e30'],
      g: { sat: 1.22, exp: 0.1, con: 14, temp: 36, tint: -2, fade: 4, gam: [1.09, 0.98, 0.9], gain: [1.05, 0.98, 0.9], sh: [0.65, -0.05, 0.45], hi: [1.0, 0.55, 0.0], mat: null },
      fx: { grain: 16, leak: 'none', vignette: 18, bloom: 12, halation: 0 },
    },
  ];

  /* v18 — ‘원본 · 내추럴’ = 필름·효과·보정 전부 없는 무보정 원본 (필름 칩 10종에는 넣지 않는다) */
  const ORIGINAL_FILTER = {
    id: 'none', name: '원본 · 내추럴', nameEn: 'Original · Natural', nameJa: 'オリジナル · ナチュラル',
    sw: ['#ffffff', '#d9d9d9', '#8c8c8c'],
    g: null,
    fx: { grain: 0, leak: 'none', vignette: 0, bloom: 0, halation: 0 },
  };

  const SPECIAL_FRAMES = { newspaper: true, bromide: true, magazine: true, cassette: true, cinema: true, cd: true };
  const BASE_DIMS = { '3:4': [1080, 1440], '1:1': [1080, 1080], '9:16': [1080, 1920], 'polaroid': [1200, 1400], 'newspaper': [1080, 1440], 'bromide': [1080, 1440], 'magazine': [1080, 1440], 'cassette': [1080, 1440], 'cinema': [1080, 1440], 'cd': [1080, 1080] };
  const POL_MARGIN = 60;   // 폴라로이드 여백(1080 기준)
  const POL_PHOTO = 1080;
  const PREVIEW_SCALE_MIN = 0.5;
  const PREVIEW_SCALE_MAX = 1;
  let previewScaleNow = 0.5;   // 화면 DPR 에 맞춰 drawPreview 가 갱신
  const LIVE_SCALE = 0.34;
  /* v20 — 전체화면 라이브 초선명: v19의 0.6(648×864)은 큰 휴대폰 화면(object-fit:cover 확대)에서 뭉개져 보였다.
     화면 물리 픽셀(최대 1080폭)을 목표로 최소 0.9(972×1296) · 최대 1.0(1080×1440)으로 상향. */
  const LIVE_SCALE_FS = 0.9;
  const LIVE_SCALE_FS_MAX = 1.0;
  const LIVE_CRISP_TUNE = 'v21';   // 파이프라인 캐시 무효화용 버전 태그
  /* v22 — GPU 라이브 카메라: 라이브 미리보기는 CPU 렌더 0회. <video> 자체(하드웨어 가속 · 네이티브 60fps)를 화면에
     직접 띄우고, 아트·필름 색감은 <video> CSS filter 로 0ms 비용으로, 오버레이는 필터 변경 시 한 번만 그리는
     캐시 캔버스(#liveOverlay)로 합성한다. 촬영 후 편집·저장 화면은 그대로 v21 정밀 LUT 파이프라인 1회 실행. */
  const LIVE_GPU_TUNE = 'v22';
  /* 필름 10종 + 원본의 CSS filter 프리셋 — v21 LUT 그레이드(sat·exp·con·temp·페이드)를 네이티브 CSS 필터로 매핑 */
  const LIVE_FILTER_CSS = {
    none:      { brightness: 1.000, contrast: 1.00, saturate: 1.00, sepia: 0.00, hue: 0,  grayscale: 0 },
    d98:       { brightness: 1.06,  contrast: 0.97, saturate: 0.99, sepia: 0.08, hue: -5, grayscale: 0 },
    seoul:     { brightness: 1.00,  contrast: 1.14, saturate: 1.08, sepia: 0.05, hue: -8, grayscale: 0 },
    dispo800:  { brightness: 1.10,  contrast: 1.22, saturate: 1.20, sepia: 0.05, hue: -2, grayscale: 0 },
    cafe400:   { brightness: 1.08,  contrast: 0.99, saturate: 1.00, sepia: 0.18, hue: -6, grayscale: 0 },
    bw400:     { brightness: 0.99,  contrast: 1.32, saturate: 1.00, sepia: 0.00, hue: 0,  grayscale: 1 },
    cream:     { brightness: 1.23,  contrast: 0.96, saturate: 1.00, sepia: 0.08, hue: -4, grayscale: 0 },
    hongdae:   { brightness: 0.87,  contrast: 1.27, saturate: 1.30, sepia: 0.06, hue: 10, grayscale: 0 },
    summer:    { brightness: 1.23,  contrast: 1.10, saturate: 1.42, sepia: 0.00, hue: -4, grayscale: 0 },
    europe:    { brightness: 1.04,  contrast: 1.02, saturate: 1.02, sepia: 0.10, hue: -3, grayscale: 0 },
    sunset160: { brightness: 1.07,  contrast: 1.13, saturate: 1.28, sepia: 0.24, hue: -12, grayscale: 0 },
  };
  /* v21 — 노이즈 완전 제거(클린 화질): 언샤프는 코어링(임계값)으로 평면 노이즈를 건너뛰고
     뚜렷한 엣지에만 절제된 강도로. 평면 미세 노이즈는 가볍게 눌러 매끈하게. */
  const CRISP_DETAIL = 0.18;       // v21 — 명확한 엣지에만 적용하는 절제된 언샤프 강도(0.4 → 0.18)
  const CRISP_CORE_LO = 10;        // |detail| 이 이 값 이하 = 평면(노이즈) 구간 → 샤픈 0 · 노이즈 감쇠
  const CRISP_CORE_HI = 22;        // |detail| 이 이 값 이상 = 뚜렷한 엣지 → 완전 강도(그 사이는 부드럽게 전환)
  const DENOISE_BASE = 0.32;       // v21 — 평면 미세 노이즈 감쇠 기본값(2px 간격 8-이웃 평균으로 블렌드)
  const DENOISE_PER_GAIN = 0.80;   // 루마 LUT 이득이 노이즈를 키운 만큼 감쇠도 함께 올린다(과보정·대비·밝기)
  const DENOISE_MAX = 1.0;         // 최대 = 2px 간격 8-이웃 평균으로 완전히 블렌드(평면에서만)
  const GRAIN_CLEAN = 0.18;        // v21 — 필름 그레인 렌더링 가중치(0.42 → 0.18, 아주 곱고 깨끗한 미세 질감만)
  const MAX_ROLL = 24;
  const LS_PREFS = 'retroon_prefs_v1';
  const LEAK_LABEL = { none: '없음', left: '왼쪽', right: '오른쪽', top: '상단', diag: '대각선', random: '랜덤' };
  const LEAK_SIDES = ['left', 'right', 'top', 'diag'];
  function randomLeakSide(exclude) {
    const pool = LEAK_SIDES.filter((s) => s !== exclude);
    return pool[Math.floor(Math.random() * pool.length)] || 'left';
  }
  const STAMP_LABEL = { '98': "'98 12 19", '26': "'26 12 19", today: '오늘 날짜', off: '끄기' };

  /* 🎨 환경별 아트 모드 (Scene Art Presets) 10종 — 환경만 탭하면 필름·효과·보정이 한 번에 예술적으로 적용된다.
     overlay: 'snow' | 'rain' | 'sunny' | 'glow' — renderScene 에서 회화풍 소프트 오버레이를 그린다. */
  const ART_MOOD_DEFAULT = 45;
  /* v21 — 클린 화질: 모든 아트 모드 10종의 렌더링 그레인 = 0 (노이즈를 단 1도 얹지 않는다).
     사용자가 보정 탭에서 그레인 슬라이더를 직접 올릴 때만 그레인이 작동한다.
     bloom·halation·들뜬 블랙은 v20처럼 절제 유지, 인물(youth 30)만 에지 보존 피부결 정돈. */
  const ART_MODES = [
    { id: 'portrait', icon: '👤', name: '인물', nameEn: 'Portrait', nameJa: 'ポートレート', filter: 'cream',
      fx: { grain: 0, leak: 'none', vignette: 8, bloom: 8, halation: 6 }, grade: { exposure: 15, contrast: 0, saturation: 2, temperature: 8, youth: 30 } },
    { id: 'night', icon: '🌙', name: '야경', nameEn: 'Night', nameJa: '夜景', filter: 'seoul',
      fx: { grain: 0, leak: 'none', vignette: 28, bloom: 8, halation: 4 }, grade: { exposure: -15, contrast: 26, saturation: 4, temperature: -8, youth: 0 } },
    { id: 'cafe', icon: '☕', name: '카페', nameEn: 'Cafe', nameJa: 'カフェ', filter: 'cafe400',
      fx: { grain: 0, leak: 'none', vignette: 10, bloom: 8, halation: 0 }, grade: { exposure: 12, contrast: 2, saturation: 6, temperature: 16, youth: 0 } },
    { id: 'food', icon: '🍽', name: '음식', nameEn: 'Food', nameJa: 'フード', filter: 'dispo800',
      fx: { grain: 0, leak: 'none', vignette: 12, bloom: 4, halation: 0 }, grade: { exposure: 10, contrast: 20, saturation: 14, temperature: 12, youth: 0 } },
    { id: 'sunset', icon: '🌅', name: '노을', nameEn: 'Sunset', nameJa: '夕焼け', filter: 'sunset160', overlay: 'glow',
      fx: { grain: 0, leak: 'right', vignette: 16, bloom: 10, halation: 6 }, grade: { exposure: 6, contrast: 10, saturation: 14, temperature: 20, youth: 0 } },
    { id: 'rainy', icon: '🌧', name: '비 감성', nameEn: 'Rainy', nameJa: '雨エモ', filter: 'seoul', overlay: 'rain',
      fx: { grain: 0, leak: 'none', vignette: 20, bloom: 6, halation: 0 }, grade: { exposure: -8, contrast: 16, saturation: -6, temperature: -20, youth: 0 } },
    { id: 'travel', icon: '🌊', name: '여행', nameEn: 'Travel', nameJa: '旅', filter: 'summer',
      fx: { grain: 0, leak: 'none', vignette: 8, bloom: 6, halation: 0 }, grade: { exposure: 14, contrast: 6, saturation: 10, temperature: -4, youth: 0 } },
    { id: 'neon', icon: '🏙', name: '네온', nameEn: 'Neon Noir', nameJa: 'ネオン', filter: 'hongdae',
      fx: { grain: 0, leak: 'top', vignette: 18, bloom: 10, halation: 6 }, grade: { exposure: -6, contrast: 28, saturation: 20, temperature: -22, youth: 0 } },
    { id: 'snow', icon: '❄️', name: '눈 감성', nameEn: 'Snow', nameJa: '雪エモ', filter: 'europe', overlay: 'snow',
      fx: { grain: 0, leak: 'none', vignette: 8, bloom: 6, halation: 4 }, grade: { exposure: 10, contrast: 2, saturation: -6, temperature: -14, youth: 0 } },
    { id: 'sunny', icon: '☀️', name: '맑은 날', nameEn: 'Sunny', nameJa: '晴れの日', filter: 'summer', overlay: 'sunny',
      fx: { grain: 0, leak: 'none', vignette: 6, bloom: 6, halation: 2 }, grade: { exposure: 15, contrast: 6, saturation: 8, temperature: 4, youth: 0 } },
  ];

  /* ════════════════════════════ 다국어 (KO / EN / JA) ════════════════════════════ */
  const LANGS = ['ko', 'en', 'ja'];
  const LS_LANG = 'retroon_lang';
  let lang = 'ko';

  const I18N = {
    ko: {
      'meta.title': '루미 — 감성 필름 카메라',
      'meta.desc': '90년대 올드폰·필름 감성 사진 필터 10종. 그레인·빛샘·날짜 스탬프·폴라로이드 프레임까지 — 사진은 브라우저에서만 보정되고 서버로 전송되지 않아요.',
      'meta.ogDesc': '90년대 올드폰·필름 감성 필터 10종과 날짜 스탬프·폴라로이드 프레임',
      'lang.aria': '언어 바꾸기 (한국어 → English → 日本語)',
      'lang.title': '언어',
      'splash.aria': '루미 표지 — 탭하면 닫기',
      'splash.alt': '골든아워 서울 골목에서 은색 필름 카메라를 든 작가가 지나가는 여성을 찍는 모습',
      'splash.tag': '90년대 필름 감성 카메라',
      'brand.title': '표지 다시 보기',
      'brand.sub': '루미',
      'mtab.aria': '편집 도구 탭',
      'mtab.art': '아트', 'mtab.film': '필름', 'mtab.grade': '보정',
      'util.format': '저장 형식', 'util.sound': '셔터음',
      'format.aria': '저장 형식 바꾸기 (JPG / PNG)',
      'format.title': '저장 형식',
      'rollBtn.aria': '내 필름롤 열기',
      'sound.ariaOff': '셔터음 끄기', 'sound.ariaOn': '셔터음 켜기', 'sound.titleOn': '셔터음 켜짐', 'sound.titleOff': '셔터음 꺼짐',
      'stage.aria': '미리보기',
      'preview.aria': '필터가 적용된 사진 미리보기',
      'compare.aria': '원본 비교 (누르거나 꾹 누르기)',
      'compare.label': '원본',
      'liveClose.aria': '카메라 끄기',
      'live.secretAria': '일반 · 비밀 모드 전환',
      'live.normal': '일반', 'live.secret': '비밀', 'live.secretNote': '갤러리 미저장',
      'live.film': '필름', 'live.art': '아트', 'live.edit': '편집', 'live.editAria': '촬영해서 편집 화면으로',
      'live.chipsAria': '라이브 아트·필름 필터', 'live.moodAria': '눈·비 세기',
      'stripWrap.aria': '필름 필터 고르기',
      'strip.aria': '필름 필터',
      'tools.aria': '세부 조정',
      'tool.fx': '효과', 'tool.grade': '보정', 'tool.stamp': '날짜', 'tool.frame': '프레임',
      'dock.aria': '촬영과 저장',
      'album.aria': '앨범에서 사진 불러오기', 'album': '앨범',
      'shutter.aria': '사진 저장', 'shutter.captureAria': '사진 찍기', 'shutter.label': '저장',
      'camera.aria': '카메라로 찍기', 'camera.label': '카메라', 'camera.flip': '전환', 'camera.flipAria': '전면·후면 카메라 바꾸기',
      'localNote': '기본 기능 무료 · 기기 내 처리(서버 전송 0)',
      'privacy.link': '개인정보처리방침',
      'sheet.close': '닫기',
      'sheet.tabs.aria': '조정 종류',
      'tab.fx': '효과', 'tab.grade': '보정', 'tab.stamp': '날짜', 'tab.frame': '프레임',
      'sheet.fx': '효과', 'sheet.grade': '보정', 'sheet.stamp': '날짜 스탬프', 'sheet.frame': '프레임', 'sheet.default': '조정',
      'fx.grain': '그레인', 'fx.leak': '빛샘', 'fx.leak.none': '없음', 'fx.leak.left': '왼쪽', 'fx.leak.right': '오른쪽', 'fx.leak.top': '상단', 'fx.leak.diag': '대각선', 'fx.leak.random': '랜덤', 'fx.halation': '할레이션', 'fx.vignette': '비네트', 'fx.bloom': '번짐',
      'grade.youth': '동안 보정',
      'grade.youthHint': '피부결 정돈 · 화사한 톤업 · 생기 광택 · 미세 윤곽 선명도 (로컬 처리)',
      'grade.exposure': '노출', 'grade.contrast': '대비', 'grade.saturation': '채도', 'grade.temperature': '색온도', 'grade.reset': '보정 초기화',
      'zoom.aria': '편집 화면 확대 (핀치 줌 1×~3×)', 'zoom.to': (n) => n + '배로 확대', 'zoom.reset': '1×로 되돌리기',
      'stamp.hint': '사진 오른쪽 아래에 오렌지 LCD 도트로 날짜가 새겨져요.',
      'stamp.aria': '날짜 스탬프',
      'stamp.sub.98': '1998 디카 감성', 'stamp.sub.26': '2026 요즘 감성', 'stamp.sub.today': '오늘 날짜 자동', 'stamp.sub.off': '스탬프 끄기',
      'wm.head': '워터마크', 'wm.headSub': '서명 · 로고 각인 · 위치 QR',
      'wm.sig.title': '나만의 서명', 'wm.sig.toggleAria': '서명 워터마크 켜기·끄기',
      'wm.sig.label': '서명 문구', 'wm.sig.ph': '예: @myid · 짧은 시그니처',
      'wm.sig.style': '스타일', 'wm.sig.style.typewriter': '타자기체', 'wm.sig.style.script': '손글씨', 'wm.sig.style.stamp': '오렌지 도장',
      'wm.sig.pos': '위치', 'wm.pos.bl': '좌하', 'wm.pos.br': '우하', 'wm.pos.tl': '좌상', 'wm.pos.tr': '우상',
      'wm.sig.size': '크기', 'wm.sig.opacity': '투명도',
      'wm.sig.hint': '비워 두면 사진에 새겨지지 않아요. 입력한 서명은 이 기기에만 저장돼요.',
      'wm.logo.title': '앱 로고 각인', 'wm.logo.off': '로고 각인', 'wm.logo.toggleAria': '로고 각인 켜기·끄기',
      'wm.logo.desc': '미니멀한 LUMI 로고 각인 — 사진 본연의 느낌을 살리고 싶으면 꺼 두세요.',
      'wm.logo.free': '기본은 꺼져 있어요 · 언제든 무료로 켜고 끌 수 있어요',
      'wm.qr.title': '위치 QR 워터마크', 'wm.qr.toggleAria': '위치 QR 워터마크 켜기·끄기',
      'wm.qr.notice': '기본은 꺼져 있어요. 카페·여행지에서만 켜 주세요.',
      'wm.qr.place': '장소명', 'wm.qr.placePh': '예: 연남동 카페', 'wm.qr.coord': '좌표 (선택)',
      'wm.qr.gps': '현재 위치(GPS)로 켜기', 'wm.qr.map': '지도 앱',
      'wm.qr.map.google': '구글맵', 'wm.qr.map.kakao': '카카오맵', 'wm.qr.map.naver': '네이버지도',
      'wm.qr.hint': '켠 동안에만 사진에 새겨지고 위치 정보는 저장되지 않아요 · 서버 전송 0',
      'ftabs.aria': '프레임 종류',
      'ftab.basic': '일반', 'ftab.edition': '에디션', 'ftab.collage': '분할',
      'ratio.aria': '사진 비율', 'ratio.polaroid': '폴라로이드',
      'memo.label': '폴라로이드 한 줄 메모', 'memo.ph': '예: 2026 겨울, 우리 동네', 'memo.hint': '흰 여백 아래쪽에 손글씨로 새겨져요.',
      'edition.aria': '에디션 프레임',
      'ed.newspaper': '신문', 'ed.bromide': '브로마이드', 'ed.magazine': '잡지', 'ed.cassette': '카세트', 'ed.cinema': '극장 포스터', 'ed.cd': 'CD 라벨',
      'news.styleLbl': '신문 스타일', 'news.styleAria': '신문 스타일 5종',
      'news.style.classic': '정통 조간', 'news.style.sports': '스포츠·연예 특종', 'news.style.extra': '긴급 호외 특보', 'news.style.weekend': '90s 컬러 주말판', 'news.style.tabloid': '복고 타블로이드',
      'news.decade': '시대 프리셋', 'decade.1970': '1970년대', 'decade.1980': '1980년대', 'decade.1990': '1990년대',
      'news.print': '인쇄 방식', 'news.print.mono': '흑백 망점', 'news.print.color': '컬러 인쇄',
      'news.masthead': '신문 제호', 'news.masthead.ph': '예: 추억일보',
      'news.headline': '1면 대제목', 'news.headline.ph': '예: 드디어 해냈다!',
      'news.chips.aria': '대제목 추천', 'news.chip.1': '대박 예고', 'news.chip.2': '생일 특집', 'news.chip.3': '오늘의 1면',
      'news.caption': '사진 캡션 한 줄', 'news.caption.ph': '예: 오늘의 주인공, 카메라 앞에 서다',
      'news.hint': '제목·제호·캡션을 바꾸면 신문 1면에 바로 반영돼요.',
      'bromide.style': '브로마이드 스타일', 'bromide.styleAria': '브로마이드 스타일 5종', 'bromide.teen': '90s 하이틴', 'bromide.idol': '80s 아이돌', 'bromide.cinema': '청춘 영화', 'bromide.concert': '콘서트 기념', 'bromide.mono': '흑백 화보',
      'bromide.title': '포스터 대제목', 'bromide.title.ph': '예: 오늘의 주인공',
      'bromide.sub': '영문 서브타이틀', 'bromide.sub.ph': '예: SPECIAL ISSUE',
      'bromide.hint': '벽에 붙인 옛 포스터처럼 접힌 자국·모퉁이 테이프가 들어가요.',
      'mag.style': '잡지 스타일', 'mag.styleAria': '잡지 스타일 5종', 'mag.fashion': '패션 모던', 'mag.interview': '인물 인터뷰', 'mag.cinema': '시네마 룩', 'mag.street': '스트릿 매거진', 'mag.travel': '여행 에세이',
      'mag.masthead': '잡지 제호', 'mag.masthead.ph': '예: RETRO',
      'mag.title': '커버 특집 제목', 'mag.title.ph': '예: 올해의 인물',
      'mag.chips.aria': '특집 제목 추천', 'mag.chip.1': '올해의 인물', 'mag.chip.2': '겨울 특집', 'mag.chip.3': '단독 인터뷰',
      'mag.hint': 'VOL.12 · 바코드 · 커버 카피가 자동으로 들어가요.',
      'cassette.style': '카세트 스타일', 'cassette.styleAria': '카세트 스타일 5종', 'cassette.gayo': '90s 가요', 'cassette.drive': '밤 드라이브', 'cassette.indie': '인디 테이프', 'cassette.citypop': '네온 시티팝', 'cassette.ballad': '크림 발라드',
      'cassette.title': '앨범 제목', 'cassette.title.ph': '예: 우리의 겨울',
      'cassette.artist': '아티스트 / 한 줄 부제', 'cassette.artist.ph': '예: 오늘의 주인공',
      'cassette.hint': 'J-카드 줄노트에 트랙리스트와 SPEC 배지가 함께 인쇄돼요.',
      'cinema.styleLbl': '극장 포스터 스타일', 'cinema.styleAria': '극장 포스터 스타일 5종',
      'cinema.style.classic': '대개봉 클래식', 'cinema.style.romance': '청춘 멜로', 'cinema.style.noir': '누아르 스릴러', 'cinema.style.action': '액션 블록버스터', 'cinema.style.indie': '독립영화제',
      'cinema.title': '영화 제목', 'cinema.title.ph': '예: 겨울의 기적',
      'cinema.cast': '주연 / 감독', 'cinema.cast.ph': '예: 주연 오늘의 주인공',
      'cinema.copy': '상영 한 줄 카피', 'cinema.copy.ph': '예: 웃음과 감동의 초대작!',
      'cinema.hint': '바랜 전단지 질감 위에 빨간 도장·별 배지가 찍혀요.',
      'cd.styleLbl': 'CD 라벨 스타일', 'cd.styleAria': 'CD 라벨 스타일 5종',
      'cd.style.winter': '겨울 믹스테이프', 'cd.style.holo': 'Y2K 홀로그램', 'cd.style.crystal': '투명 크리스탈', 'cd.style.mono': '흑백 데모CD', 'cd.style.gold': '골드 베스트',
      'cd.title': '앨범 제목', 'cd.title.ph': '예: 겨울 믹스테이프',
      'cd.line': '한 줄 문구 / 날짜', 'cd.line.ph': '예: 2026.12 · 나만의 선곡',
      'cd.hint': '둥근 CD 라벨 위에 제목이 호를 그리며 인쇄돼요.',
      'collage.layout': '분할 레이아웃', 'collage.aria': '분할 레이아웃',
      'collage.hint': '사진 칸을 탭하면 그 칸의 사진을 앨범에서 바꿀 수 있어요. 필름·그레인·날짜 스탬프도 통째로 적용돼요.',
      'collage.gap': '테두리 두께', 'collage.border': '테두리 색상', 'collage.radius': '모서리 둥글기',
      'border.white': '화이트', 'border.black': '블랙', 'border.cream': '크림', 'border.gold': '골드', 'border.gold.val': '레트로 골드',
      'roll.title': '내 필름롤',
      'roll.total': (n) => n + '장',
      'roll.empty': '아직 필름롤이 비어 있어요.<br>마음에 드는 샷을 <b>저장</b>하면 여기에 담겨요.',
      'roll.note': '사진은 이 기기의 브라우저에만 보관돼요.',
      'roll.itemAria': (n) => n + ' 사진 보기',
      'viewer.aria': '필름롤 사진', 'viewerImg.alt': '필름롤에 저장한 사진',
      'viewer.download': '기기에 저장', 'viewer.delete': '삭제', 'viewer.deleteArmed': '한 번 더 누르면 삭제', 'viewer.close': '닫기',
      'viewerRatio.polaroid': '폴라로이드', 'viewerRatio.newspaper': '신문 1면', 'viewerRatio.bromide': '브로마이드', 'viewerRatio.magazine': '잡지 표지', 'viewerRatio.cassette': '카세트 자켓', 'viewerRatio.cinema': '극장 포스터', 'viewerRatio.cd': 'CD 라벨',
      'saved.badge': '저장 완료', 'saved.title': '사진을 저장했어요',
      'saved.desc': '파일이 안 열리면 아래 사진을 <b>길게 눌러 “이미지 저장”</b>을 누르거나 <b>공유하기</b>를 눌러 주세요.',
      'saved.imgAlt': '저장한 사진 미리보기', 'saved.download': '기기에 다시 저장', 'saved.share': '공유하기',
      'saved.note': '사진은 이 브라우저에서 만들어져요 · 서버 전송 0',
      'source.sample': (i, n, name) => `샘플 ${i}/${n} · ${name}`,
      'source.nextAria': '다음 샘플 사진 보기', 'source.backAria': '샘플 사진으로 돌아가기',
      'source.album': '앨범에서 고른 사진', 'source.captured': '방금 찍은 사진',
      'layout.full': '1칸', 'layout.col2': '세로 2분할', 'layout.row2': '가로 2분할', 'layout.diag2': '사선 2분할',
      'layout.top2bot1': '상 2 + 하 1', 'layout.top1bot2': '상 1 + 하 2', 'layout.left1right2': '좌 1 + 우 2', 'layout.left2right1': '좌 2 + 우 1',
      'layout.rows3': '가로 3단', 'layout.cols3': '세로 3단', 'layout.lambda3': '사선 3분할 (Λ)',
      'layout.rows4': '가로 4단', 'layout.cols4': '세로 4단', 'layout.left3right1': '좌 3 + 우 1', 'layout.top3bot1': '상 3 + 하 1',
      'toast.onlyImages': '사진 파일만 불러올 수 있어요.',
      'toast.collageReplaced': (i) => `${i}번 칸 사진을 바꿨어요.`,
      'toast.openFailed': '이 사진은 열지 못했어요. 다른 사진을 골라 보세요.',
      'toast.sampleChanged': '샘플 사진을 바꿨어요.',
      'toast.albumLoaded': '앨범 사진을 불러왔어요. 필름을 골라 보세요.',
      'toast.cameraUnsupported': '이 브라우저에서는 카메라를 열 수 없어요. 앨범이나 샘플로 즐겨 보세요.',
      'toast.cameraDenied': '카메라 권한이 없어요. 앨범이나 샘플로 계속 체험해 보세요.',
      'toast.cameraFailed': '카메라를 열 수 없어요. 앨범이나 샘플로 계속 체험해 보세요.',
      'toast.cameraNotReady': '카메라 화면이 아직 준비되지 않았어요.',
      'toast.captured': '찍었어요! 마음에 들면 저장을 눌러 남겨요.',
      'toast.cameraOff': '카메라를 껐어요.',
      'toast.cameraFallback': '앱 카메라를 바로 열 수 없어 기기 기본 카메라로 엽니다.',
      'toast.savedAgain': '기기에 다시 저장했어요 · 안 열리면 사진을 길게 눌러 저장해 주세요.',
      'toast.shareTitle': '루미 사진',
      'toast.shareOpened': '공유 창을 열었어요. 갤러리·메신저로 저장할 수 있어요.',
      'toast.shareUnsupported': '이 브라우저는 공유하기를 지원하지 않아요. 사진을 길게 눌러 “이미지 저장”을 눌러 주세요.',
      'toast.shareFailed': '공유 창을 열지 못했어요. 사진을 길게 눌러 저장해 주세요.',
      'toast.saveFailed': '저장 파일을 만들지 못했어요. 다시 시도해 주세요.',
      'toast.saved': (fmt, dims) => `저장했어요 · ${fmt} ${dims} · 필름롤에 담김`,
      'toast.logoOff': '로고 각인을 껐어요 · 이제 각인 없이 저장돼요.', 'toast.logoOn': '로고 각인을 켰어요.',
      'toast.soundOn': '셔터음을 켰어요.', 'toast.soundOff': '셔터음을 껐어요.',
      'toast.formatChanged': (f) => `저장 형식을 ${f}로 바꿨어요.`,
      'toast.photoSavedDevice': '사진을 기기에 저장했어요.',
      'toast.cannotResave': '이 사진은 다시 저장할 수 없어요.',
      'toast.rollRemoved': '필름롤에서 지웠어요.',
      'toast.sigEmpty': '서명 문구를 입력하면 사진에 새겨져요.',
      'toast.sigOn': '서명 워터마크를 켰어요.', 'toast.sigOff': '서명 워터마크를 껐어요.',
      'toast.qrOn': (map) => `위치 QR 워터마크를 켰어요 · ${map}`,
      'toast.qrOff': '위치 QR 워터마크를 껐어요.',
      'toast.qrNeed': '장소명이나 좌표를 입력하거나 현재 위치(GPS)를 눌러 주세요.',
      'toast.qrBadCoord': '좌표는 35.1905, 126.8240 형식으로 입력해 주세요.',
      'toast.qrGpsOn': '현재 위치로 위치 QR 워터마크를 켰어요.',
      'toast.qrGpsDenied': '위치 권한이 없어 GPS를 쓸 수 없어요. 장소명이나 좌표를 직접 입력해 주세요.',
      'toast.qrGpsFail': '현재 위치를 가져오지 못했어요. 잠시 후 다시 시도해 주세요.',
      'toast.qrGpsUnsupported': '이 브라우저에서는 GPS를 쓸 수 없어요.',
      /* v15 — 🔒 비밀저장소 (PIN 잠금 · AES-GCM 암호화 · 갤러리 미저장) */
      'secret.barAria': '비밀저장소 모드',
      'secret.modeAria': '일반 · 비밀저장소 모드 전환',
      'secret.normal': '일반',
      'secret.mode': '비밀저장소',
      'secret.vaultBtn': '비밀 폴더',
      'secret.vaultAria': '비밀 폴더 열기 (PIN 잠금)',
      'secret.badgeOn': '비밀저장소 ON (갤러리 미저장)',
      'secret.vaultTitle': '비밀 폴더',
      'secret.total': (n) => n + '장',
      'secret.lock': '잠그기',
      'secret.changePin': 'PIN 변경',
      'secret.wipe': '전체 비우기',
      'secret.wipeArmed': '한 번 더 누르면 비움',
      'secret.notice': '이 폴더의 사진은 휴대폰 내부 앱 전용 저장소(IndexedDB)에 AES-256으로 암호화해 보관해요. 기본 갤러리·파일 앱에는 보이지 않고 서버로도 전송되지 않아요.',
      'secret.empty': '아직 비밀 사진이 없어요.<br>비밀저장소 모드에서 셔터를 누르면 여기에 담겨요.',
      'secret.itemAria': '비밀 사진 보기',
      'secret.viewerAria': '비밀 사진',
      'secret.viewerAlt': '비밀 폴더에 저장한 사진',
      'secret.export': '갤러리로 내보내기',
      'secret.moveRoll': '필름롤로 이동',
      'secret.delete': '영구 삭제',
      'secret.deleteArmed': '한 번 더 누르면 삭제',
      'secret.close': '닫기',
      'secret.pinTitleSet': '비밀저장소 PIN 만들기',
      'secret.pinTitleUnlock': '비밀저장소 잠금 해제',
      'secret.pinTitleVerify': '지금 쓰는 PIN 입력',
      'secret.pinTitleNew': '새 PIN 만들기',
      'secret.pinSubSet': '비밀 사진을 잠글 4자리 숫자를 정해 주세요.',
      'secret.pinSubConfirm': '확인을 위해 같은 4자리 숫자를 한 번 더 눌러 주세요.',
      'secret.pinSubUnlock': '4자리 PIN을 눌러 비밀 폴더를 열어요.',
      'secret.pinSubVerify': '지금 쓰는 4자리 PIN을 눌러 주세요.',
      'secret.pinSubNew': '새로 쓸 4자리 숫자를 정해 주세요.',
      'secret.pinWrong': 'PIN이 맞지 않아요. 다시 눌러 주세요.',
      'secret.pinMismatch': '두 번 입력한 PIN이 달라요. 처음부터 다시 정해 주세요.',
      'secret.pinOkSet': '비밀저장소 PIN을 만들었어요 — 지우기 전에 먼저 갤러리로 내보내세요.',
      'secret.pinOkUnlock': '잠금을 풀었어요',
      'secret.pinOkChange': 'PIN을 바꿨어요',
      'secret.pinForgot': 'PIN이 기억나지 않아요 · 초기화',
      'secret.warnNoRecover': 'PIN을 잊으면 복구할 수 없어요 — 초기화만 가능합니다.',
      'secret.forgotTitle': 'PIN을 잃어버렸나요?',
      'secret.forgotDesc': 'PIN은 사진을 잠그는 열쇠라서, 잊으면 사진을 되살릴 수 없어요. 한 번 더 누르면 비밀 폴더의 사진과 PIN이 모두 지워지고 처음부터 다시 쓸 수 있어요.',
      'secret.forgotArmed': '한 번 더 누르면 비밀 폴더 전체 삭제',
      'secret.wipeDesc': '비밀 폴더의 사진이 모두 지워져요. 되돌릴 수 없어요. 지우기 전에 먼저 갤러리로 내보내세요.',
      'secret.needUnlock': '비밀저장소가 잠겨 있어요. 먼저 PIN을 풀어 주세요.',
      'secret.noCrypto': '이 브라우저에서는 비밀저장소를 쓸 수 없어요.',
      'secret.pinDelAria': '한 자리 지우기',
      'secret.pinNeed4': '4자리 숫자를 모두 눌러 주세요.',
      'secret.resetDone': '비밀 폴더를 초기화했어요.',
      'toast.secretOn': '비밀저장소 모드 — 저장하면 갤러리가 아닌 비밀 폴더에 암호화 저장돼요.',
      'toast.secretOff': '일반 모드 — 저장하면 기기 갤러리와 필름롤에 저장돼요.',
      'toast.secretSaved': (fmt, dims) => `비밀 폴더에 저장했어요 · ${fmt} ${dims} · 갤러리 미저장`,
      'toast.secretExported': '갤러리로 내보냈어요.',
      'toast.secretMoved': '필름롤로 옮겼어요.',
      'toast.secretDeleted': '비밀 사진을 지웠어요.',
      'toast.secretWiped': '비밀 폴더를 모두 비웠어요.',
      'toast.secretLocked': '비밀저장소를 잠갔어요.',
      'toast.secretIdle': '2분 동안 조작이 없어 비밀저장소를 자동으로 잠갔어요.',
      'toast.secretReset': '비밀 폴더를 초기화했어요.',
      'secret.exportAll': '전체 갤러리로 내보내기',
      'secret.exportAllAria': '비밀 사진 전체를 갤러리로 내보내기',
      'secret.exportProgress': (d, n) => `갤러리로 내보내는 중… ${d}/${n}`,
      'secret.exportDone': (d, n) => `${d}/${n}장을 갤러리로 내보냈어요`,
      'secret.exportAsk': '갤러리로 내보냈어요. 비밀 폴더 원본은 어떻게 할까요?',
      'secret.exportKeep': '복사만 (원본 두기)',
      'secret.exportDrop': '비밀 폴더에서 삭제',
      'secret.exportAllAsk': '비밀 사진을 모두 갤러리로 내보냈어요. 비밀 폴더 원본도 지울까요?',
      'secret.wipeHint': '앱이나 데이터를 지우기 전에 먼저 PIN을 풀고 갤러리로 내보내세요. 비밀 폴더에서 지운 사진은 되살릴 수 없어요.',
      'secret.firstTip': '앱이나 데이터를 지우기 전에 먼저 PIN을 풀고 갤러리로 내보내세요.',
      'toast.secretExportedAll': (n) => `${n}장을 갤러리로 내보냈어요.`,
      'toast.secretKept': '비밀 폴더에 원본을 그대로 두었어요.',
      'toast.secretMovedOut': '갤러리로 옮기고 비밀 폴더에서 삭제했어요.',
      'toast.secretEmptyList': '내보낼 비밀 사진이 없어요.',
      'toast.secretMovedOutAll': '갤러리로 모두 옮기고 비밀 폴더를 비웠어요.',
      /* v23 — ✨ AI 스튜디오 · 온디바이스 체험 4종 (키·비용 0) */
      'ai.tab': 'AI',
      'ai.tabBadge': '체험',
      'ai.toolAria': 'AI 스튜디오 열기 (온디바이스 체험)',
      'ai.title': 'AI 스튜디오',
      'ai.sub': '키·비용 없이 지금 폰에서 바로 도는 온디바이스 체험판 — 서버 전송 0',
      'ai.onDevice': '온디바이스 체험',
      'ai.onDeviceNote': '이 기기 안에서 픽셀을 직접 계산해요 · 서버 전송 0',
      'ai.credits': '무료 체험 · 크레딧 0',
      'ai.before': 'BEFORE',
      'ai.after': 'AFTER',
      'ai.upscale.title': '초정밀 2× 업스케일 복원',
      'ai.upscale.tag': '2× 업스케일',
      'ai.upscale.desc': '현재 사진을 실제 2배 해상도(최대 2160×2880)로 올리고, 엣지는 또렷하게·평면 노이즈는 깨끗하게 다듬어요.',
      'ai.upscale.before': '흐릿하고 노이즈 많던 사진',
      'ai.upscale.after': '2× 해상도 — 윤곽·질감까지 또렷하게',
      'ai.upscale.run': '2× 업스케일 실행',
      'ai.upscale.hint': '실행 후 슬라이더를 좌우로 밀어 전/후를 비교하세요',
      'ai.upscale.ready': '2배로 복원했어요 — 슬라이더로 전/후 비교',
      'ai.eraser.title': '터치 마법 지우개',
      'ai.eraser.tag': '마법 지우개',
      'ai.eraser.desc': '지우고 싶은 곳을 손가락으로 문질러 칠하고 실행하면, 주변 색·결로 매끄럽게 메워요.',
      'ai.eraser.before': '행인·전선이 들어온 사진',
      'ai.eraser.after': '배경은 그대로, 방해물만 사라짐',
      'ai.eraser.brush': '브러시 크기',
      'ai.eraser.undo': '실행 취소',
      'ai.eraser.clear': '전체 지우기',
      'ai.eraser.run': '지우기 실행',
      'ai.eraser.hint': '지우고 싶은 곳을 손가락으로 문질러 칠하세요',
      'ai.eraser.needMask': '먼저 지우고 싶은 곳을 칠해 주세요',
      'ai.eraser.done': '주변 색으로 메웠어요 · 더 칠하고 다시 실행할 수 있어요',
      'ai.relight.title': '스튜디오 조명 리라이팅',
      'ai.relight.tag': '리라이팅',
      'ai.relight.desc': '사진 위에서 빛 위치를 끌어 옮기면 거리 감쇠 조명과 반대편 음영이 픽셀마다 실제로 반영돼요.',
      'ai.relight.before': '역광에 어두운 사진',
      'ai.relight.after': '골든아워 · 달빛 · 스포트라이트',
      'ai.relight.golden': '따뜻한 골든아워',
      'ai.relight.moonlight': '시원한 달빛',
      'ai.relight.spotlight': '드라마틱 스포트',
      'ai.relight.intensity': '세기',
      'ai.relight.run': '리라이팅 실행',
      'ai.relight.hint': '사진 위의 ☀ 를 끌어 빛을 비출 곳을 옮기세요',
      'ai.relight.ready': '조명을 다시 비췄어요',
      'ai.relightPresetAria': '조명 프리셋 3종',
      'ai.relightHandleAria': '빛 위치 옮기기',
      'ai.stillcut.title': '영화 스틸컷 5종',
      'ai.stillcut.tag': '무비 스틸',
      'ai.stillcut.desc': '스타일을 누르면 그 자리에서 픽셀이 변환돼요 — 홍콩 느와르부터 흑백 시네마까지 5종.',
      'ai.stillcut.before': '평범한 스냅 사진',
      'ai.stillcut.after': '홍콩 느와르 · 애니 · 잡지 표지 · 피규어 · 흑백',
      'ai.stillcut.p.hknoir': '90년대 홍콩 느와르',
      'ai.stillcut.p.anime': '감성 애니·만화',
      'ai.stillcut.p.magazine': '빈티지 잡지 표지',
      'ai.stillcut.p.figure3d': '3D 피규어',
      'ai.stillcut.p.noirbw': '클래식 흑백 시네마',
      'ai.stillcut.hint': '스타일을 누르면 바로 변환돼요',
      'ai.stillcut.ready': '스틸컷 변환 완료 — 다른 스타일도 골라 보세요',
      'ai.presetAria': '변환 스타일 5종',
      'ai.compareAria': '전/후 비교 슬라이더',
      'ai.beforeAria': '현재 사진',
      'ai.working': '온디바이스로 계산 중…',
      'ai.fail': '처리에 실패했어요. 다시 시도해 주세요.',
      'ai.needResult': '먼저 위의 실행 버튼을 눌러 주세요',
      'ai.apply': '사진에 적용',
      'ai.reselect': '다시 선택',
      'ai.save': '저장',
      'ai.applied': '사진에 적용했어요 — 편집 화면에서 이어서 저장할 수 있어요',
      'ai.appliedSource': 'AI 스튜디오 결과',
      'ai.preparing': '현재 사진을 준비하는 중…',
      'ai.cardMore': '체험하기 ›',
      'pro.brandTitle': '루미 PRO',
      'pro.unlockTitle': '🔒 PRO로 무제한 잠금 해제 (준비 중)',
      'pro.soonBadge': '출시 예정 · 현재 실제 결제되지 않음',
      'pro.secretLimitDesc': (n) => `비밀 폴더 무료 체험 ${n}장을 모두 채웠어요. PRO가 출시되면 비밀 사진을 무제한으로 저장할 수 있어요. 이미 저장한 사진의 열람·PIN 해제·갤러리 내보내기·삭제는 지금도 항상 무료예요.`,
      'pro.monthlyName': '월간 이용권',
      'pro.monthlyPrice': '월 2,900원',
      'pro.yearlyName': '연간 이용권',
      'pro.yearlyPrice': '연 29,000원',
      'pro.yearlySave': '월 약 2,417원 · 2개월 할인',
      'pro.soonTag': '준비 중',
      'pro.benefit1': '🔒 비밀 폴더 무제한 저장',
      'pro.benefit2': '✨ AI 스튜디오 월 기본 크레딧',
      'pro.benefit3': '➕ 추가 크레딧 팩 (선택)',
      'pro.creditNote': 'AI 크레딧 (준비 중) — 월 기본 크레딧과 추가 크레딧 팩은 출시 시점에 안내해요.',
      'pro.noCharge': '지금은 준비 중이라 결제가 진행되지 않아요. 버튼을 눌러도 돈이 나가지 않습니다.',
      'pro.notify': '🔔 출시 알림 받기 (준비 중)',
      'pro.notified': '🔔 출시 알림 받을게요 ✓',
      'pro.notifyOnToast': 'PRO 출시 알림을 이 기기에 기억해 둘게요',
      'pro.notifyOffToast': 'PRO 출시 알림 신청을 해제했어요',
      'pro.close': '닫기',
      'secret.quota': (n, max) => `무료 체험 ${n}/${max}장`,
      'secret.quotaFull': '무료 체험 3/3장 · PRO 무제한 (준비 중)',
      'toast.secretLimit': '비밀 폴더 무료 체험 3장을 다 썼어요 — PRO 무제한은 준비 중이에요.',
      /* v15 — 🎨 환경별 아트 모드 (Scene Art Presets) */
      'art.wrapAria': '환경별 아트 모드',
      'art.aria': '환경별 아트 모드 10종 — 환경만 탭하면 어울리는 예술 톤이 바로 적용돼요',
      'art.label': '🎨 아트 모드',
      'art.original': '원본 · 내추럴',
      'art.moodSnow': '눈송이',
      'art.moodRain': '비 감성',
      'toast.artOn': (name) => `🎨 ${name} 아트 모드 — 환경에 맞는 예술 톤을 입혔어요`,
      'toast.artOff': '아트 모드를 해제했어요.',
      'toast.original': '원본 · 내추럴 사진으로 되돌렸어요.',
    },
    en: {
      'meta.title': 'LUMI — Retro Film Camera',
      'meta.desc': '10 retro film filters with a 90s digicam vibe. Grain, light leaks, date stamp, and Polaroid frames — photos are edited only in your browser and never sent to a server.',
      'meta.ogDesc': '10 retro film filters with date stamps and Polaroid frames',
      'lang.aria': 'Change language: English → Japanese → Korean',
      'lang.title': 'Language',
      'splash.aria': 'LUMI cover — tap to close',
      'splash.alt': 'A photographer holding a silver film camera shoots a passing woman in a golden-hour Seoul alley',
      'splash.tag': '90s Film Camera',
      'brand.title': 'Replay cover',
      'brand.sub': 'MAGAZINE CAMERA',
      'mtab.aria': 'Edit tool tabs',
      'mtab.art': 'Art', 'mtab.film': 'Film', 'mtab.grade': 'Adjust',
      'util.format': 'File format', 'util.sound': 'Shutter sound',
      'format.aria': 'Change save format (JPG / PNG)',
      'format.title': 'Save format',
      'rollBtn.aria': 'Open my film roll',
      'sound.ariaOff': 'Mute shutter sound', 'sound.ariaOn': 'Unmute shutter sound', 'sound.titleOn': 'Shutter sound on', 'sound.titleOff': 'Shutter sound off',
      'stage.aria': 'Preview',
      'preview.aria': 'Photo preview with filter applied',
      'compare.aria': 'Compare with original (tap or press and hold)',
      'compare.label': 'Original',
      'liveClose.aria': 'Turn off camera',
      'live.secretAria': 'Switch between normal and secret mode',
      'live.normal': 'Normal', 'live.secret': 'Secret', 'live.secretNote': 'Not saved to gallery',
      'live.film': 'Film', 'live.art': 'Art', 'live.edit': 'Edit', 'live.editAria': 'Capture and open the editor',
      'live.chipsAria': 'Live art and film filters', 'live.moodAria': 'Snow and rain intensity',
      'stripWrap.aria': 'Choose a film filter',
      'strip.aria': 'Film filters',
      'tools.aria': 'Fine adjustments',
      'tool.fx': 'Effects', 'tool.grade': 'Adjust', 'tool.stamp': 'Date', 'tool.frame': 'Frame',
      'dock.aria': 'Capture and save',
      'album.aria': 'Load a photo from your album', 'album': 'Album',
      'shutter.aria': 'Save photo', 'shutter.captureAria': 'Capture photo', 'shutter.label': 'Save',
      'camera.aria': 'Take a photo with the camera', 'camera.label': 'Camera', 'camera.flip': 'Flip', 'camera.flipAria': 'Switch between front and back camera',
      'localNote': 'Core features free · On-device processing (zero uploads)',
      'privacy.link': 'Privacy Policy',
      'sheet.close': 'Close',
      'sheet.tabs.aria': 'Adjustment type',
      'tab.fx': 'Effects', 'tab.grade': 'Adjust', 'tab.stamp': 'Date', 'tab.frame': 'Frame',
      'sheet.fx': 'Effects', 'sheet.grade': 'Adjust', 'sheet.stamp': 'Date Stamp', 'sheet.frame': 'Frame', 'sheet.default': 'Adjust',
      'fx.grain': 'Grain', 'fx.leak': 'Light Leak', 'fx.leak.none': 'None', 'fx.leak.left': 'Left', 'fx.leak.right': 'Right', 'fx.leak.top': 'Top', 'fx.leak.diag': 'Diag', 'fx.leak.random': 'Random', 'fx.halation': 'Halation', 'fx.vignette': 'Vignette', 'fx.bloom': 'Bloom',
      'grade.youth': 'Youth Glow',
      'grade.youthHint': 'Smoothed skin · bright tone-up · healthy glow · subtle definition (on-device)',
      'grade.exposure': 'Exposure', 'grade.contrast': 'Contrast', 'grade.saturation': 'Saturation', 'grade.temperature': 'Warmth', 'grade.reset': 'Reset Adjustments',
      'zoom.aria': 'Zoom editing view (pinch 1× to 3×)', 'zoom.to': (n) => 'Zoom ' + n + '×', 'zoom.reset': 'Back to 1×',
      'stamp.hint': 'The date is stamped at the bottom right in orange LCD dots.',
      'stamp.aria': 'Date stamp',
      'stamp.sub.98': '1998 Digicam Vibe', 'stamp.sub.26': '2026 Modern Vibe', 'stamp.sub.today': 'Today’s Date (Auto)', 'stamp.sub.off': 'Turn Stamp Off',
      'wm.head': 'Watermark', 'wm.headSub': 'Signature · Logo Engraving · Location QR',
      'wm.sig.title': 'My Signature', 'wm.sig.toggleAria': 'Toggle signature watermark',
      'wm.sig.label': 'Signature text', 'wm.sig.ph': 'e.g. @myid · short signature',
      'wm.sig.style': 'Style', 'wm.sig.style.typewriter': 'Typewriter', 'wm.sig.style.script': 'Handwriting', 'wm.sig.style.stamp': 'Orange Stamp',
      'wm.sig.pos': 'Position', 'wm.pos.bl': 'Bottom Left', 'wm.pos.br': 'Bottom Right', 'wm.pos.tl': 'Top Left', 'wm.pos.tr': 'Top Right',
      'wm.sig.size': 'Size', 'wm.sig.opacity': 'Opacity',
      'wm.sig.hint': 'Leave it blank and nothing is added. Your signature is saved only on this device.',
      'wm.logo.title': 'Logo Engraving', 'wm.logo.off': 'Logo mark', 'wm.logo.toggleAria': 'Turn logo mark on or off',
      'wm.logo.desc': 'A minimal LUMI logo mark — keep it off to preserve the photo’s natural look.',
      'wm.logo.free': 'Off by default · turn it on or off anytime, free',
      'wm.qr.title': 'Location QR Watermark', 'wm.qr.toggleAria': 'Toggle location QR watermark',
      'wm.qr.notice': 'Off by default. Turn it on only at a café or travel spot.',
      'wm.qr.place': 'Place name', 'wm.qr.placePh': 'e.g. Yeonnam-dong cafe', 'wm.qr.coord': 'Coordinates (optional)',
      'wm.qr.gps': 'Turn On with Current Location (GPS)', 'wm.qr.map': 'Map app',
      'wm.qr.map.google': 'Google Maps', 'wm.qr.map.kakao': 'Kakao Maps', 'wm.qr.map.naver': 'Naver Map',
      'wm.qr.hint': 'Only added while on — your location is never saved · Zero uploads',
      'ftabs.aria': 'Frame type',
      'ftab.basic': 'Classic', 'ftab.edition': 'Edition', 'ftab.collage': 'Collage',
      'ratio.aria': 'Photo ratio', 'ratio.polaroid': 'Polaroid',
      'memo.label': 'Polaroid Caption', 'memo.ph': 'e.g. Winter 2026, Memories', 'memo.hint': 'Written in handwriting on the white bottom margin.',
      'edition.aria': 'Edition frames',
      'ed.newspaper': 'Newspaper', 'ed.bromide': 'Bromide', 'ed.magazine': 'Magazine', 'ed.cassette': 'Cassette', 'ed.cinema': 'Cinema Poster', 'ed.cd': 'CD Label',
      'news.styleLbl': 'Newspaper Style', 'news.styleAria': '5 newspaper styles',
      'news.style.classic': 'Classic Broadsheet', 'news.style.sports': 'Sports Scoop', 'news.style.extra': 'Extra Edition', 'news.style.weekend': '90s Weekend Color', 'news.style.tabloid': 'Retro Tabloid',
      'news.decade': 'Era Preset', 'decade.1970': '1970s', 'decade.1980': '1980s', 'decade.1990': '1990s',
      'news.print': 'Print Style', 'news.print.mono': 'B&W Halftone', 'news.print.color': 'Color Print',
      'news.masthead': 'Masthead', 'news.masthead.ph': 'e.g. DAILY RETRO',
      'news.headline': 'Front Page Headline', 'news.headline.ph': 'e.g. WHAT A DAY!',
      'news.chips.aria': 'Headline suggestions', 'news.chip.1': 'Big News', 'news.chip.2': 'Birthday', 'news.chip.3': 'Front Page',
      'news.caption': 'Photo Caption', 'news.caption.ph': 'e.g. Today’s star in the spotlight',
      'news.hint': 'Headline, masthead, and caption update the front page instantly.',
      'bromide.style': 'Bromide Style', 'bromide.styleAria': '5 bromide styles', 'bromide.teen': '90s Teen', 'bromide.idol': '80s Idol', 'bromide.cinema': 'Youth Romance', 'bromide.concert': 'Concert Special', 'bromide.mono': 'B&W Portrait',
      'bromide.title': 'Poster Title', 'bromide.title.ph': 'e.g. STAR OF TODAY',
      'bromide.sub': 'Subtitle', 'bromide.sub.ph': 'e.g. SPECIAL ISSUE',
      'bromide.hint': 'Folded creases and corner tape, just like an old poster on the wall.',
      'mag.style': 'Magazine Style', 'mag.styleAria': '5 magazine styles', 'mag.fashion': 'Fashion Modern', 'mag.interview': 'Interview', 'mag.cinema': 'Cinema Look', 'mag.street': 'Street Mag', 'mag.travel': 'Travel Essay',
      'mag.masthead': 'Magazine Masthead', 'mag.masthead.ph': 'e.g. RETRO',
      'mag.title': 'Cover Story Title', 'mag.title.ph': 'e.g. PERSON OF THE YEAR',
      'mag.chips.aria': 'Cover story suggestions', 'mag.chip.1': 'PERSON OF THE YEAR', 'mag.chip.2': 'Winter Special', 'mag.chip.3': 'Exclusive Interview',
      'mag.hint': 'VOL.12, barcode, and cover copy are added automatically.',
      'cassette.style': 'Cassette Style', 'cassette.styleAria': '5 cassette styles', 'cassette.gayo': '90s Pop', 'cassette.drive': 'Night Drive', 'cassette.indie': 'Indie Tape', 'cassette.citypop': 'Neon City Pop', 'cassette.ballad': 'Cream Ballad',
      'cassette.title': 'Album Title', 'cassette.title.ph': 'e.g. OUR WINTER',
      'cassette.artist': 'Artist / Tagline', 'cassette.artist.ph': 'e.g. Star of Today',
      'cassette.hint': 'The track list and SPEC badges are printed on the lined J-card.',
      'cinema.styleLbl': 'Cinema Poster Style', 'cinema.styleAria': '5 cinema poster styles',
      'cinema.style.classic': 'Big Release Classic', 'cinema.style.romance': 'Youth Melodrama', 'cinema.style.noir': 'Noir Thriller', 'cinema.style.action': 'Action Blockbuster', 'cinema.style.indie': 'Indie Film Fest',
      'cinema.title': 'Movie Title', 'cinema.title.ph': 'e.g. WINTER MIRACLE',
      'cinema.cast': 'Starring / Director', 'cinema.cast.ph': 'e.g. Starring Today’s Star',
      'cinema.copy': 'Tagline', 'cinema.copy.ph': 'e.g. A heartwarming holiday hit!',
      'cinema.hint': 'Red stamps and star badges on a faded flyer texture.',
      'cd.styleLbl': 'CD Label Style', 'cd.styleAria': '5 CD label styles',
      'cd.style.winter': 'Winter Mixtape', 'cd.style.holo': 'Y2K Hologram', 'cd.style.crystal': 'Clear Crystal', 'cd.style.mono': 'B&W Demo CD', 'cd.style.gold': 'Gold Best',
      'cd.title': 'Album Title', 'cd.title.ph': 'e.g. WINTER MIXTAPE',
      'cd.line': 'Tagline / Date', 'cd.line.ph': 'e.g. 2026.12 · My Winter Picks',
      'cd.hint': 'The title prints along an arc on the round CD label.',
      'collage.layout': 'Collage Layout', 'collage.aria': 'Collage layout',
      'collage.hint': 'Tap a cell to swap its photo from your album. Film, grain, and date stamp apply to the whole collage.',
      'collage.gap': 'Border Width', 'collage.border': 'Border Color', 'collage.radius': 'Corner Roundness',
      'border.white': 'White', 'border.black': 'Black', 'border.cream': 'Cream', 'border.gold': 'Gold', 'border.gold.val': 'Retro Gold',
      'roll.title': 'My Film Roll',
      'roll.total': (n) => n + (n === 1 ? ' photo' : ' photos'),
      'roll.empty': 'Your film roll is still empty.<br>Tap <b>Save</b> on a shot you like and it will land here.',
      'roll.note': 'Photos are kept only in this browser on this device.',
      'roll.itemAria': (n) => 'View ' + n + ' photo',
      'viewer.aria': 'Film roll photo', 'viewerImg.alt': 'Photo saved in the film roll',
      'viewer.download': 'Save to Device', 'viewer.delete': 'Delete', 'viewer.deleteArmed': 'Tap Again to Delete', 'viewer.close': 'Close',
      'viewerRatio.polaroid': 'Polaroid', 'viewerRatio.newspaper': 'Newspaper Front Page', 'viewerRatio.bromide': 'Bromide', 'viewerRatio.magazine': 'Magazine Cover', 'viewerRatio.cassette': 'Cassette Jacket', 'viewerRatio.cinema': 'Cinema Poster', 'viewerRatio.cd': 'CD Label',
      'saved.badge': 'Saved', 'saved.title': 'Photo Saved',
      'saved.desc': 'If the file won’t open, <b>press and hold</b> the photo below and choose <b>“Save Image”</b>, or tap <b>Share</b>.',
      'saved.imgAlt': 'Saved photo preview', 'saved.download': 'Save to Device Again', 'saved.share': 'Share',
      'saved.note': 'Made right in this browser · Zero uploads',
      'source.sample': (i, n, name) => `Sample ${i}/${n} · ${name}`,
      'source.nextAria': 'Show next sample photo', 'source.backAria': 'Back to sample photos',
      'source.album': 'Photo from Album', 'source.captured': 'Just Captured',
      'layout.full': 'Single', 'layout.col2': '2 Columns', 'layout.row2': '2 Rows', 'layout.diag2': 'Diagonal 2',
      'layout.top2bot1': 'Top 2 + Bottom 1', 'layout.top1bot2': 'Top 1 + Bottom 2', 'layout.left1right2': 'Left 1 + Right 2', 'layout.left2right1': 'Left 2 + Right 1',
      'layout.rows3': '3 Rows', 'layout.cols3': '3 Columns', 'layout.lambda3': 'Diagonal 3 (Λ)',
      'layout.rows4': '4 Rows', 'layout.cols4': '4 Columns', 'layout.left3right1': 'Left 3 + Right 1', 'layout.top3bot1': 'Top 3 + Bottom 1',
      'toast.onlyImages': 'Only image files can be loaded.',
      'toast.collageReplaced': (i) => `Replaced the photo in cell ${i}.`,
      'toast.openFailed': 'Couldn’t open this photo. Try another one.',
      'toast.sampleChanged': 'Sample photo changed.',
      'toast.albumLoaded': 'Album photo loaded. Now pick a film.',
      'toast.cameraUnsupported': 'This browser can’t open the camera. Try the album or samples instead.',
      'toast.cameraDenied': 'Camera permission was denied. Keep exploring with the album or samples.',
      'toast.cameraFailed': 'Couldn’t open the camera. Keep exploring with the album or samples.',
      'toast.cameraNotReady': 'The camera view isn’t ready yet.',
      'toast.captured': 'Captured! Tap Save to keep it if you like it.',
      'toast.cameraOff': 'Camera turned off.',
      'toast.cameraFallback': 'The in-app camera couldn’t open — opening your device camera instead.',
      'toast.savedAgain': 'Saved to your device again · if it won’t open, press and hold the photo to save.',
      'toast.shareTitle': 'LUMI photo',
      'toast.shareOpened': 'Share sheet opened — you can save to Gallery or Messenger.',
      'toast.shareUnsupported': 'This browser doesn’t support sharing. Press and hold the photo and choose “Save Image”.',
      'toast.shareFailed': 'Couldn’t open the share sheet. Press and hold the photo to save.',
      'toast.saveFailed': 'Couldn’t create the file. Please try again.',
      'toast.saved': (fmt, dims) => `Saved · ${fmt} ${dims} · added to Film Roll`,
      'toast.logoOff': 'Logo engraving off · saves without it from now on.', 'toast.logoOn': 'Logo engraving on.',
      'toast.soundOn': 'Shutter sound on.', 'toast.soundOff': 'Shutter sound off.',
      'toast.formatChanged': (f) => `Save format set to ${f}.`,
      'toast.photoSavedDevice': 'Photo saved to your device.',
      'toast.cannotResave': 'This photo can’t be saved again.',
      'toast.rollRemoved': 'Removed from Film Roll.',
      'toast.sigEmpty': 'Type a signature and it will be stamped on your photo.',
      'toast.sigOn': 'Signature watermark on.', 'toast.sigOff': 'Signature watermark off.',
      'toast.qrOn': (map) => `Location QR watermark on · ${map}`,
      'toast.qrOff': 'Location QR watermark off.',
      'toast.qrNeed': 'Enter a place name or coordinates, or tap Current Location (GPS).',
      'toast.qrBadCoord': 'Enter coordinates like 35.1905, 126.8240.',
      'toast.qrGpsOn': 'Location QR watermark turned on with your current location.',
      'toast.qrGpsDenied': 'Location permission is blocked. Enter a place name or coordinates instead.',
      'toast.qrGpsFail': 'Couldn’t get your current location. Please try again.',
      'toast.qrGpsUnsupported': 'GPS is not available in this browser.',
      /* v15 — 🔒 Secret Vault (PIN lock · AES-GCM encryption · never saved to gallery) */
      'secret.barAria': 'Secret Vault mode',
      'secret.modeAria': 'Switch between Normal and Secret Vault mode',
      'secret.normal': 'Normal',
      'secret.mode': 'Secret Vault',
      'secret.vaultBtn': 'Secret Folder',
      'secret.vaultAria': 'Open Secret Folder (PIN locked)',
      'secret.badgeOn': 'Secret Vault ON (not saved to gallery)',
      'secret.vaultTitle': 'Secret Folder',
      'secret.total': (n) => n + (n === 1 ? ' photo' : ' photos'),
      'secret.lock': 'Lock',
      'secret.changePin': 'Change PIN',
      'secret.wipe': 'Clear all',
      'secret.wipeArmed': 'Tap again to clear',
      'secret.notice': 'Photos in this folder are encrypted with AES-256 in an app-only store (IndexedDB) inside your phone. They never appear in your gallery or file apps and are never sent to a server.',
      'secret.empty': 'No secret photos yet.<br>Press the shutter in Secret Vault mode and they will land here.',
      'secret.itemAria': 'View secret photo',
      'secret.viewerAria': 'Secret photo',
      'secret.viewerAlt': 'Photo saved in the Secret Folder',
      'secret.export': 'Export to gallery',
      'secret.moveRoll': 'Move to Film Roll',
      'secret.delete': 'Delete forever',
      'secret.deleteArmed': 'Tap again to delete',
      'secret.close': 'Close',
      'secret.pinTitleSet': 'Create a Secret Vault PIN',
      'secret.pinTitleUnlock': 'Unlock Secret Vault',
      'secret.pinTitleVerify': 'Enter your current PIN',
      'secret.pinTitleNew': 'Set a new PIN',
      'secret.pinSubSet': 'Choose 4 digits to lock your secret photos.',
      'secret.pinSubConfirm': 'Tap the same 4 digits once more to confirm.',
      'secret.pinSubUnlock': 'Tap your 4-digit PIN to open the Secret Folder.',
      'secret.pinSubVerify': 'Tap your current 4-digit PIN.',
      'secret.pinSubNew': 'Choose the new 4 digits you want to use.',
      'secret.pinWrong': 'That PIN is not right. Please try again.',
      'secret.pinMismatch': 'The two PINs did not match. Please start over and set it again.',
      'secret.pinOkSet': 'Your Secret Vault PIN is set — export to your gallery before deleting the app.',
      'secret.pinOkUnlock': 'Unlocked',
      'secret.pinOkChange': 'PIN changed',
      'secret.pinForgot': 'Forgot your PIN? Reset',
      'secret.warnNoRecover': 'If you forget your PIN it cannot be recovered — only reset.',
      'secret.forgotTitle': 'Forgot your PIN?',
      'secret.forgotDesc': 'Your PIN is the key that locks the photos, so if you lose it the photos cannot be recovered. Tap again to erase every photo and the PIN, and start fresh.',
      'secret.forgotArmed': 'Tap again to erase the whole Secret Folder',
      'secret.wipeDesc': 'All photos in the Secret Folder will be erased. This cannot be undone. Export to your gallery first.',
      'secret.needUnlock': 'The Secret Vault is locked. Please unlock it with your PIN first.',
      'secret.noCrypto': 'This browser cannot use the Secret Vault.',
      'secret.pinDelAria': 'Delete one digit',
      'secret.pinNeed4': 'Please tap all 4 digits.',
      'secret.resetDone': 'Secret Folder reset.',
      'toast.secretOn': 'Secret Vault mode — saves go to the encrypted Secret Folder, not your gallery.',
      'toast.secretOff': 'Normal mode — saves go to your gallery and Film Roll.',
      'toast.secretSaved': (fmt, dims) => `Saved to Secret Folder · ${fmt} ${dims} · not in gallery`,
      'toast.secretExported': 'Exported to your gallery.',
      'toast.secretMoved': 'Moved to Film Roll.',
      'toast.secretDeleted': 'Secret photo deleted.',
      'toast.secretWiped': 'Secret Folder cleared.',
      'toast.secretLocked': 'Secret Vault locked.',
      'toast.secretIdle': 'No activity for 2 minutes — Secret Vault locked automatically.',
      'toast.secretReset': 'Secret Folder reset.',
      'secret.exportAll': 'Export all to gallery',
      'secret.exportAllAria': 'Export all secret photos to your gallery',
      'secret.exportProgress': (d, n) => `Exporting to gallery… ${d}/${n}`,
      'secret.exportDone': (d, n) => `Exported ${d}/${n} to gallery`,
      'secret.exportAsk': 'Exported to your gallery. What about the original in the Secret Folder?',
      'secret.exportKeep': 'Keep copy (stay)',
      'secret.exportDrop': 'Delete from Secret Folder',
      'secret.exportAllAsk': 'All secret photos were exported to your gallery. Delete the originals from the Secret Folder too?',
      'secret.wipeHint': 'Before deleting the app or its data, unlock with your PIN and export to your gallery first. Photos deleted from the Secret Folder cannot be recovered.',
      'secret.firstTip': 'Before deleting the app or its data, unlock with your PIN and export to your gallery first.',
      'toast.secretExportedAll': (n) => `Exported ${n} photo(s) to your gallery.`,
      'toast.secretKept': 'Original kept in the Secret Folder.',
      'toast.secretMovedOut': 'Exported to gallery and removed from the Secret Folder.',
      'toast.secretEmptyList': 'No secret photos to export.',
      'toast.secretMovedOutAll': 'Exported everything to your gallery and cleared the Secret Folder.',
      /* v15 — ✨ AI Studio · PRO (coming soon) */
      /* v23 — AI Studio · 4 on-device preview tools (zero keys, zero cost) */
      'ai.tab': 'AI',
      'ai.tabBadge': 'TRY',
      'ai.toolAria': 'Open AI Studio (on-device preview)',
      'ai.title': 'AI Studio',
      'ai.sub': 'An on-device preview that runs right on your phone — zero keys, zero cost, zero uploads',
      'ai.onDevice': 'On-device preview',
      'ai.onDeviceNote': 'Pixels are computed right on this device · zero uploads',
      'ai.credits': 'Free preview · 0 credits',
      'ai.before': 'BEFORE',
      'ai.after': 'AFTER',
      'ai.upscale.title': 'Precision 2× Upscale Restore',
      'ai.upscale.tag': '2× Upscale',
      'ai.upscale.desc': 'Doubles your photo’s real resolution (up to 2160×2880), sharpening edges while gently cleaning flat-area noise.',
      'ai.upscale.before': 'A blurry, noisy photo',
      'ai.upscale.after': '2× resolution — crisp edges and texture',
      'ai.upscale.run': 'Run 2× upscale',
      'ai.upscale.hint': 'After running, drag the slider left and right to compare before and after',
      'ai.upscale.ready': 'Restored at 2× — compare before and after with the slider',
      'ai.eraser.title': 'Touch Magic Eraser',
      'ai.eraser.tag': 'Magic Eraser',
      'ai.eraser.desc': 'Rub over what you want gone, then run it — the area is smoothly filled with the colors and texture around it.',
      'ai.eraser.before': 'A photo with passersby or wires in it',
      'ai.eraser.after': 'Same background, only the clutter gone',
      'ai.eraser.brush': 'Brush size',
      'ai.eraser.undo': 'Undo',
      'ai.eraser.clear': 'Clear all',
      'ai.eraser.run': 'Erase',
      'ai.eraser.hint': 'Rub with your finger over what you want to erase',
      'ai.eraser.needMask': 'Paint over what you want gone first',
      'ai.eraser.done': 'Filled with the surrounding colors · paint more and run again',
      'ai.relight.title': 'Studio Relight',
      'ai.relight.tag': 'Relight',
      'ai.relight.desc': 'Drag the light anywhere on the photo — per-pixel distance falloff and the shadow on the far side update for real.',
      'ai.relight.before': 'A backlit, dark photo',
      'ai.relight.after': 'Golden hour · moonlight · spotlight',
      'ai.relight.golden': 'Warm Golden Hour',
      'ai.relight.moonlight': 'Cool Moonlight',
      'ai.relight.spotlight': 'Dramatic Spotlight',
      'ai.relight.intensity': 'Intensity',
      'ai.relight.run': 'Run relight',
      'ai.relight.hint': 'Drag the ☀ on the photo to move where the light shines',
      'ai.relight.ready': 'Relit the scene',
      'ai.relightPresetAria': '3 lighting presets',
      'ai.relightHandleAria': 'Move light position',
      'ai.stillcut.title': '5 Movie Still Styles',
      'ai.stillcut.tag': 'Movie Still',
      'ai.stillcut.desc': 'Tap a style and the pixels transform right there — from Hong Kong noir to classic B&W cinema, 5 styles.',
      'ai.stillcut.before': 'An ordinary snapshot',
      'ai.stillcut.after': 'Hong Kong noir · anime · magazine · figure · B&W',
      'ai.stillcut.p.hknoir': '90s Hong Kong Noir',
      'ai.stillcut.p.anime': 'Anime / Manga',
      'ai.stillcut.p.magazine': 'Vintage Magazine Cover',
      'ai.stillcut.p.figure3d': '3D Figure',
      'ai.stillcut.p.noirbw': 'Classic B&W Cinema',
      'ai.stillcut.hint': 'Tap a style to transform instantly',
      'ai.stillcut.ready': 'Still cut ready — try another style too',
      'ai.presetAria': '5 transformation styles',
      'ai.compareAria': 'Before and after comparison slider',
      'ai.beforeAria': 'Current photo',
      'ai.working': 'Computing on device…',
      'ai.fail': 'Processing failed. Please try again.',
      'ai.needResult': 'Press the run button above first',
      'ai.apply': 'Apply to photo',
      'ai.reselect': 'Choose again',
      'ai.save': 'Save',
      'ai.applied': 'Applied to your photo — you can save it from the editor',
      'ai.appliedSource': 'AI Studio result',
      'ai.preparing': 'Preparing your current photo…',
      'ai.cardMore': 'Try ›',
      'pro.brandTitle': 'LUMI PRO',
      'pro.unlockTitle': '🔒 Unlock unlimited with PRO (coming soon)',
      'pro.soonBadge': 'Coming soon · No real payment is taken now',
      'pro.secretLimitDesc': (n) => `You’ve used all ${n} free Secret Folder trials. With PRO at launch you can save unlimited secret photos. Viewing, PIN unlock, exporting to gallery and deleting your saved photos stay free forever.`,
      'pro.monthlyName': 'Monthly',
      'pro.monthlyPrice': '₩2,900 / mo',
      'pro.yearlyName': 'Yearly',
      'pro.yearlyPrice': '₩29,000 / yr',
      'pro.yearlySave': 'about ₩2,417/mo · 2 months off',
      'pro.soonTag': 'Coming soon',
      'pro.benefit1': '🔒 Unlimited Secret Folder storage',
      'pro.benefit2': '✨ Monthly base credits for AI Studio',
      'pro.benefit3': '➕ Extra credit packs (optional)',
      'pro.creditNote': 'AI credits (coming soon) — monthly base credits and extra packs will be announced at launch.',
      'pro.noCharge': 'It’s still in preparation, so no payment happens. Tapping the button won’t charge you anything.',
      'pro.notify': '🔔 Notify me at launch (coming soon)',
      'pro.notified': '🔔 Notify me at launch ✓',
      'pro.notifyOnToast': 'We’ll remember on this device to tell you when PRO launches',
      'pro.notifyOffToast': 'PRO launch notification removed',
      'pro.close': 'Close',
      'secret.quota': (n, max) => `Free trial ${n}/${max}`,
      'secret.quotaFull': 'Free trial 3/3 · PRO unlimited (coming soon)',
      'toast.secretLimit': 'You’ve used all 3 free Secret Folder trials — PRO unlimited is coming soon.',
      /* v15 — 🎨 Scene Art Presets */
      'art.wrapAria': 'Scene Art Modes',
      'art.aria': '10 Scene Art Modes — tap an environment to apply its artistic tone',
      'art.label': '🎨 Art Modes',
      'art.original': 'Original',
      'art.moodSnow': 'Snowfall',
      'art.moodRain': 'Rain Mood',
      'toast.artOn': (name) => `🎨 ${name} Art Mode — an artistic tone for that scene`,
      'toast.artOff': 'Art Mode turned off.',
      'toast.original': 'Back to the original photo.',
    },
    ja: {
      'meta.title': 'LUMI — エモいフィルムカメラ',
      'meta.desc': '90年代のガラケー・フィルム感を楽しめる写真フィルター10種。グレイン・光漏れ・日付スタンプ・ポラロイドフレームまで — 写真はこのブラウザ内だけで処理され、サーバーには送信されません。',
      'meta.ogDesc': '90年代のガラケー・フィルム感フィルター10種と日付スタンプ・ポラロイドフレーム',
      'lang.aria': '言語を切り替える：日本語 → 英語 → 韓国語',
      'lang.title': '言語',
      'splash.aria': 'LUMI カバー — タップで閉じる',
      'splash.alt': 'ゴールデンアワーのソウルの路地で、シルバーのフィルムカメラを構える写真家と通りすがりの女性',
      'splash.tag': '90年代フィルムカメラ',
      'brand.title': 'カバーをもう一度見る',
      'brand.sub': 'マガジンカメラ',
      'mtab.aria': '編集ツールタブ',
      'mtab.art': 'アート', 'mtab.film': 'フィルム', 'mtab.grade': '補正',
      'util.format': '保存形式', 'util.sound': 'シャッター音',
      'format.aria': '保存形式を切り替える (JPG / PNG)',
      'format.title': '保存形式',
      'rollBtn.aria': 'マイフィルムロールを開く',
      'sound.ariaOff': 'シャッター音をオフ', 'sound.ariaOn': 'シャッター音をオン', 'sound.titleOn': 'シャッター音 オン', 'sound.titleOff': 'シャッター音 オフ',
      'stage.aria': 'プレビュー',
      'preview.aria': 'フィルターを適用した写真のプレビュー',
      'compare.aria': '元の写真と比較（タップまたは長押し）',
      'compare.label': 'オリジナル',
      'liveClose.aria': 'カメラをオフ',
      'live.secretAria': '通常・シークレットモード切替',
      'live.normal': '通常', 'live.secret': 'シークレット', 'live.secretNote': 'ギャラリーに保存しない',
      'live.film': 'フィルム', 'live.art': 'アート', 'live.edit': '編集', 'live.editAria': '撮影して編集画面へ',
      'live.chipsAria': 'ライブ アート・フィルム フィルター', 'live.moodAria': '雪・雨の強さ',
      'stripWrap.aria': 'フィルムフィルターを選ぶ',
      'strip.aria': 'フィルムフィルター',
      'tools.aria': '詳細調整',
      'tool.fx': 'エフェクト', 'tool.grade': '補正', 'tool.stamp': '日付', 'tool.frame': 'フレーム',
      'dock.aria': '撮影と保存',
      'album.aria': 'アルバムから写真を読み込む', 'album': 'アルバム',
      'shutter.aria': '写真を保存', 'shutter.captureAria': '写真を撮る', 'shutter.label': '保存',
      'camera.aria': 'カメラで撮影', 'camera.label': 'カメラ', 'camera.flip': '切替', 'camera.flipAria': '前面・背面カメラを切り替える',
      'localNote': '基本機能は無料 · 端末内で処理(サーバー送信 0)',
      'privacy.link': 'プライバシーポリシー',
      'sheet.close': '閉じる',
      'sheet.tabs.aria': '調整の種類',
      'tab.fx': 'エフェクト', 'tab.grade': '補正', 'tab.stamp': '日付', 'tab.frame': 'フレーム',
      'sheet.fx': 'エフェクト', 'sheet.grade': '補正', 'sheet.stamp': '日付スタンプ', 'sheet.frame': 'フレーム', 'sheet.default': '調整',
      'fx.grain': 'グレイン', 'fx.leak': '光漏れ', 'fx.leak.none': 'なし', 'fx.leak.left': '左', 'fx.leak.right': '右', 'fx.leak.top': '上', 'fx.leak.diag': '斜め', 'fx.leak.random': 'ランダム', 'fx.halation': 'ハレーション', 'fx.vignette': 'ビネット', 'fx.bloom': 'にじみ',
      'grade.youth': '青春グロウ',
      'grade.youthHint': '肌のキメを整え · 明るくトーンアップ · 血色グロウ · 輪郭をほんのりシャープに（ローカル処理）',
      'grade.exposure': '露出', 'grade.contrast': 'コントラスト', 'grade.saturation': '彩度', 'grade.temperature': '色温度', 'grade.reset': '補正をリセット',
      'zoom.aria': '編集画面のズーム（ピンチ 1×〜3×）', 'zoom.to': (n) => n + '倍に拡大', 'zoom.reset': '1×に戻す',
      'stamp.hint': '写真の右下にオレンジのLCDドットで日付が焼き込まれます。',
      'stamp.aria': '日付スタンプ',
      'stamp.sub.98': '1998 デジカメ感', 'stamp.sub.26': '2026 いま風', 'stamp.sub.today': '今日の日付を自動で', 'stamp.sub.off': 'スタンプをオフ',
      'wm.head': 'ウォーターマーク', 'wm.headSub': 'サイン · ロゴ刻印 · 位置QR',
      'wm.sig.title': 'マイサイン', 'wm.sig.toggleAria': 'サインウォーターマークのオン・オフ',
      'wm.sig.label': 'サイン文字', 'wm.sig.ph': '例：@myid · ひとことサイン',
      'wm.sig.style': 'スタイル', 'wm.sig.style.typewriter': 'タイプライター', 'wm.sig.style.script': '手書き', 'wm.sig.style.stamp': 'オレンジ判子',
      'wm.sig.pos': '位置', 'wm.pos.bl': '左下', 'wm.pos.br': '右下', 'wm.pos.tl': '左上', 'wm.pos.tr': '右上',
      'wm.sig.size': 'サイズ', 'wm.sig.opacity': '不透明度',
      'wm.sig.hint': '空欄なら写真に入りません。入力したサインはこの端末にのみ保存されます。',
      'wm.logo.title': 'ロゴ刻印', 'wm.logo.off': 'ロゴ刻印', 'wm.logo.toggleAria': 'ロゴ刻印のオン・オフ',
      'wm.logo.desc': 'ミニマルなLUMIロゴ刻印 — 写真本来の雰囲気を残したいときはオフに。',
      'wm.logo.free': '既定はオフ · いつでも無料でオン・オフできます',
      'wm.qr.title': '位置QRウォーターマーク', 'wm.qr.toggleAria': '位置QRウォーターマークのオン・オフ',
      'wm.qr.notice': '初期設定はオフです。カフェや旅先でだけオンにしてください。',
      'wm.qr.place': '場所名', 'wm.qr.placePh': '例：代官山カフェ', 'wm.qr.coord': '座標（任意）',
      'wm.qr.gps': '現在地(GPS)でオンにする', 'wm.qr.map': '地図アプリ',
      'wm.qr.map.google': 'Googleマップ', 'wm.qr.map.kakao': 'Kakaoマップ', 'wm.qr.map.naver': 'NAVERマップ',
      'wm.qr.hint': 'オンの間だけ写真に入り、位置情報は保存されません · サーバー送信 0',
      'ftabs.aria': 'フレームの種類',
      'ftab.basic': 'クラシック', 'ftab.edition': 'エディション', 'ftab.collage': 'コラージュ',
      'ratio.aria': '写真の比率', 'ratio.polaroid': 'ポラロイド',
      'memo.label': 'ポラロイドのひとことメモ', 'memo.ph': '例：2026年 冬、私たちの街', 'memo.hint': '白い余白の下に手書き風に入ります。',
      'edition.aria': 'エディションフレーム',
      'ed.newspaper': '新聞', 'ed.bromide': 'ブロマイド', 'ed.magazine': '雑誌', 'ed.cassette': 'カセット', 'ed.cinema': '映画ポスター', 'ed.cd': 'CDラベル',
      'news.styleLbl': '新聞スタイル', 'news.styleAria': '新聞スタイル5種',
      'news.style.classic': '王道朝刊', 'news.style.sports': 'スポーツ特ダネ', 'news.style.extra': '緊急号外 特報', 'news.style.weekend': '90s 週末カラー版', 'news.style.tabloid': 'レトロタブロイド',
      'news.decade': '年代プリセット', 'decade.1970': '1970年代', 'decade.1980': '1980年代', 'decade.1990': '1990年代',
      'news.print': '印刷方式', 'news.print.mono': 'モノクロ網点', 'news.print.color': 'カラー印刷',
      'news.masthead': '新聞の題字', 'news.masthead.ph': '例：思い出日報',
      'news.headline': '1面トップ見出し', 'news.headline.ph': '例：ついにやった！',
      'news.chips.aria': '見出しの候補', 'news.chip.1': '大ニュース', 'news.chip.2': '誕生日', 'news.chip.3': '今日の1面',
      'news.caption': '写真キャプション', 'news.caption.ph': '例：今日の主役、カメラの前に立つ',
      'news.hint': '見出し・題字・キャプションを変えると、新聞1面にすぐ反映されます。',
      'bromide.style': 'ブロマイドのスタイル', 'bromide.styleAria': 'ブロマイドのスタイル5種', 'bromide.teen': '90s ティーン', 'bromide.idol': '80s アイドル', 'bromide.cinema': '青春ムービー', 'bromide.concert': 'コンサート記念', 'bromide.mono': 'モノクログラビア',
      'bromide.title': 'ポスターの大見出し', 'bromide.title.ph': '例：今日の主役',
      'bromide.sub': 'サブタイトル', 'bromide.sub.ph': '例：SPECIAL ISSUE',
      'bromide.hint': '壁に貼った昔のポスターのように、折り目と角のテープが入ります。',
      'mag.style': '雑誌のスタイル', 'mag.styleAria': '雑誌のスタイル5種', 'mag.fashion': 'ファッション・モダン', 'mag.interview': '人物インタビュー', 'mag.cinema': 'シネマ・ルック', 'mag.street': 'ストリート誌', 'mag.travel': '旅のエッセイ',
      'mag.masthead': '雑誌の題字', 'mag.masthead.ph': '例：RETRO',
      'mag.title': 'カバー特集タイトル', 'mag.title.ph': '例：今年の人',
      'mag.chips.aria': '特集タイトルの候補', 'mag.chip.1': '今年の人', 'mag.chip.2': '冬の特集', 'mag.chip.3': '独占インタビュー',
      'mag.hint': 'VOL.12・バーコード・カバーコピーが自動で入ります。',
      'cassette.style': 'カセットのスタイル', 'cassette.styleAria': 'カセットのスタイル5種', 'cassette.gayo': '90s 歌謡', 'cassette.drive': '夜のドライブ', 'cassette.indie': 'インディーズテープ', 'cassette.citypop': 'ネオン・シティポップ', 'cassette.ballad': 'クリーム・バラード',
      'cassette.title': 'アルバムタイトル', 'cassette.title.ph': '例：私たちの冬',
      'cassette.artist': 'アーティスト / ひとことサブタイトル', 'cassette.artist.ph': '例：今日の主役',
      'cassette.hint': 'Jカードの罫線ノートにトラックリストとSPECバッジがいっしょに印刷されます。',
      'cinema.styleLbl': '映画ポスターのスタイル', 'cinema.styleAria': '映画ポスターのスタイル5種',
      'cinema.style.classic': '大公開クラシック', 'cinema.style.romance': '青春メロドラマ', 'cinema.style.noir': 'ノワール・スリラー', 'cinema.style.action': 'アクション大作', 'cinema.style.indie': 'インディー映画祭',
      'cinema.title': '映画タイトル', 'cinema.title.ph': '例：冬の奇跡',
      'cinema.cast': '主演 / 監督', 'cinema.cast.ph': '例：主演 今日の主役',
      'cinema.copy': '上映ひとことコピー', 'cinema.copy.ph': '例：笑いと感動の話題作！',
      'cinema.hint': '色あせたチラシの質感に、赤いスタンプと星のバッジが押されます。',
      'cd.styleLbl': 'CDラベルのスタイル', 'cd.styleAria': 'CDラベルのスタイル5種',
      'cd.style.winter': '冬ミックステープ', 'cd.style.holo': 'Y2Kホログラム', 'cd.style.crystal': 'クリアクリスタル', 'cd.style.mono': 'モノクロデモCD', 'cd.style.gold': 'ゴールドベスト',
      'cd.title': 'アルバムタイトル', 'cd.title.ph': '例：冬ミックステープ',
      'cd.line': 'ひとことメモ / 日付', 'cd.line.ph': '例：2026.12 · わたしの選曲',
      'cd.hint': '丸いCDラベルの上に、タイトルが弧を描いて印刷されます。',
      'collage.layout': 'コラージュのレイアウト', 'collage.aria': 'コラージュのレイアウト',
      'collage.hint': '写真のマスをタップすると、そのマスの写真をアルバムから差し替えられます。フィルム・グレイン・日付スタンプもまとめて適用されます。',
      'collage.gap': '枠線の太さ', 'collage.border': '枠線の色', 'collage.radius': '角の丸み',
      'border.white': 'ホワイト', 'border.black': 'ブラック', 'border.cream': 'クリーム', 'border.gold': 'ゴールド', 'border.gold.val': 'レトロゴールド',
      'roll.title': 'マイフィルムロール',
      'roll.total': (n) => n + '枚',
      'roll.empty': 'まだフィルムロールは空です。<br>気に入ったショットを<b>保存</b>するとここにたまります。',
      'roll.note': '写真はこの端末のブラウザ内だけに保管されます。',
      'roll.itemAria': (n) => n + ' の写真を見る',
      'viewer.aria': 'フィルムロールの写真', 'viewerImg.alt': 'フィルムロールに保存した写真',
      'viewer.download': '端末に保存', 'viewer.delete': '削除', 'viewer.deleteArmed': 'もう一度押すと削除', 'viewer.close': '閉じる',
      'viewerRatio.polaroid': 'ポラロイド', 'viewerRatio.newspaper': '新聞1面', 'viewerRatio.bromide': 'ブロマイド', 'viewerRatio.magazine': '雑誌カバー', 'viewerRatio.cassette': 'カセットジャケット', 'viewerRatio.cinema': '映画ポスター', 'viewerRatio.cd': 'CDラベル',
      'saved.badge': '保存完了', 'saved.title': '写真を保存しました',
      'saved.desc': 'ファイルが開かないときは、下の写真を<b>長押しして「画像を保存」</b>を選ぶか、<b>共有</b>を押してください。',
      'saved.imgAlt': '保存した写真のプレビュー', 'saved.download': '端末にもう一度保存', 'saved.share': '共有',
      'saved.note': '写真はこのブラウザ内で作られます · サーバー送信 0',
      'source.sample': (i, n, name) => `サンプル ${i}/${n} · ${name}`,
      'source.nextAria': '次のサンプル写真を見る', 'source.backAria': 'サンプル写真に戻る',
      'source.album': 'アルバムで選んだ写真', 'source.captured': 'いま撮った写真',
      'layout.full': '1マス', 'layout.col2': '縦2分割', 'layout.row2': '横2分割', 'layout.diag2': '斜め2分割',
      'layout.top2bot1': '上2 + 下1', 'layout.top1bot2': '上1 + 下2', 'layout.left1right2': '左1 + 右2', 'layout.left2right1': '左2 + 右1',
      'layout.rows3': '横3段', 'layout.cols3': '縦3段', 'layout.lambda3': '斜め3分割（Λ）',
      'layout.rows4': '横4段', 'layout.cols4': '縦4段', 'layout.left3right1': '左3 + 右1', 'layout.top3bot1': '上3 + 下1',
      'toast.onlyImages': '写真ファイルだけ読み込めます。',
      'toast.collageReplaced': (i) => `${i}番のマスの写真を替えました。`,
      'toast.openFailed': 'この写真は開けませんでした。別の写真を選んでみてください。',
      'toast.sampleChanged': 'サンプル写真を替えました。',
      'toast.albumLoaded': 'アルバムの写真を読み込みました。フィルムを選んでみてください。',
      'toast.cameraUnsupported': 'このブラウザではカメラを開けません。アルバムかサンプルで楽しんでください。',
      'toast.cameraDenied': 'カメラの権限がありません。アルバムかサンプルで続けて体験してみてください。',
      'toast.cameraFailed': 'カメラを開けませんでした。アルバムかサンプルで続けて体験してみてください。',
      'toast.cameraNotReady': 'カメラの画面がまだ準備できていません。',
      'toast.captured': '撮れました！気に入ったら保存を押して残しましょう。',
      'toast.cameraOff': 'カメラをオフにしました。',
      'toast.cameraFallback': 'アプリ内カメラを開けないため、端末のカメラで開きます。',
      'toast.savedAgain': '端末にもう一度保存しました · 開かないときは写真を長押しして保存してください。',
      'toast.shareTitle': 'LUMIの写真',
      'toast.shareOpened': '共有シートを開きました。ギャラリーやメッセンジャーに保存できます。',
      'toast.shareUnsupported': 'このブラウザは共有に対応していません。写真を長押しして「画像を保存」を押してください。',
      'toast.shareFailed': '共有シートを開けませんでした。写真を長押しして保存してください。',
      'toast.saveFailed': '保存ファイルを作れませんでした。もう一度お試しください。',
      'toast.saved': (fmt, dims) => `保存しました · ${fmt} ${dims} · フィルムロールに入りました`,
      'toast.logoOff': 'ロゴ刻印をオフにしました · これからは刻印なしで保存されます。', 'toast.logoOn': 'ロゴ刻印をオンにしました。',
      'toast.soundOn': 'シャッター音をオンにしました。', 'toast.soundOff': 'シャッター音をオフにしました。',
      'toast.formatChanged': (f) => `保存形式を ${f} に変えました。`,
      'toast.photoSavedDevice': '写真を端末に保存しました。',
      'toast.cannotResave': 'この写真はもう一度保存できません。',
      'toast.rollRemoved': 'フィルムロールから消しました。',
      'toast.sigEmpty': 'サインを入力すると写真に入ります。',
      'toast.sigOn': 'サインウォーターマークをオンにしました。', 'toast.sigOff': 'サインウォーターマークをオフにしました。',
      'toast.qrOn': (map) => `位置QRウォーターマークをオンにしました · ${map}`,
      'toast.qrOff': '位置QRウォーターマークをオフにしました。',
      'toast.qrNeed': '場所名か座標を入力するか、現在地(GPS)を押してください。',
      'toast.qrBadCoord': '座標は 35.1905, 126.8240 の形式で入力してください。',
      'toast.qrGpsOn': '現在地で位置QRウォーターマークをオンにしました。',
      'toast.qrGpsDenied': '位置情報の権限がありません。場所名や座標を直接入力してください。',
      'toast.qrGpsFail': '現在地を取得できませんでした。もう一度お試しください。',
      'toast.qrGpsUnsupported': 'このブラウザではGPSを使えません。',
      /* v15 — 🔒 シークレット保管庫 (PINロック · AES-GCM暗号化 · ギャラリーに保存しない) */
      'secret.barAria': 'シークレット保管庫モード',
      'secret.modeAria': '通常・シークレット保管庫モードの切替',
      'secret.normal': '通常',
      'secret.mode': 'シークレット保管庫',
      'secret.vaultBtn': 'シークレットフォルダ',
      'secret.vaultAria': 'シークレットフォルダを開く（PINロック）',
      'secret.badgeOn': 'シークレット保管庫 ON（ギャラリーに保存しない）',
      'secret.vaultTitle': 'シークレットフォルダ',
      'secret.total': (n) => n + '枚',
      'secret.lock': 'ロック',
      'secret.changePin': 'PIN変更',
      'secret.wipe': '全て消去',
      'secret.wipeArmed': 'もう一度押すと消去',
      'secret.notice': 'このフォルダの写真は、端末内のアプリ専用ストレージ（IndexedDB）にAES-256で暗号化して保管されます。標準のギャラリーやファイルアプリには表示されず、サーバーにも送信されません。',
      'secret.empty': 'まだシークレット写真はありません。<br>シークレット保管庫モードでシャッターを押すと、ここに保存されます。',
      'secret.itemAria': 'シークレット写真を見る',
      'secret.viewerAria': 'シークレット写真',
      'secret.viewerAlt': 'シークレットフォルダに保存した写真',
      'secret.export': 'ギャラリーへ書き出し',
      'secret.moveRoll': 'フィルムロールへ移動',
      'secret.delete': '完全に削除',
      'secret.deleteArmed': 'もう一度押すと削除',
      'secret.close': '閉じる',
      'secret.pinTitleSet': 'シークレット保管庫のPIN作成',
      'secret.pinTitleUnlock': 'シークレット保管庫のロック解除',
      'secret.pinTitleVerify': '現在のPINを入力',
      'secret.pinTitleNew': '新しいPINを作成',
      'secret.pinSubSet': 'シークレット写真を守る4桁の数字を決めてください。',
      'secret.pinSubConfirm': '確認のため、同じ4桁をもう一度押してください。',
      'secret.pinSubUnlock': '4桁のPINを押してシークレットフォルダを開きます。',
      'secret.pinSubVerify': '現在使っている4桁のPINを押してください。',
      'secret.pinSubNew': '新しく使う4桁の数字を決めてください。',
      'secret.pinWrong': 'PINが違います。もう一度押してください。',
      'secret.pinMismatch': '2回のPINが一致しません。最初から決め直してください。',
      'secret.pinOkSet': 'シークレット保管庫のPINを作成しました — 削除の前にまずギャラリーへ書き出してください。',
      'secret.pinOkUnlock': 'ロックを解除しました',
      'secret.pinOkChange': 'PINを変更しました',
      'secret.pinForgot': 'PINを忘れた · 初期化',
      'secret.warnNoRecover': 'PINを忘れると復元できません — 初期化のみ可能です。',
      'secret.forgotTitle': 'PINを忘れましたか？',
      'secret.forgotDesc': 'PINは写真を守る鍵なので、忘れると写真は復元できません。もう一度押すとシークレットフォルダの写真とPINがすべて消え、最初から使えるようになります。',
      'secret.forgotArmed': 'もう一度押すとシークレットフォルダを全削除',
      'secret.wipeDesc': 'シークレットフォルダの写真がすべて消えます。元に戻せません。消す前にまずギャラリーへ書き出してください。',
      'secret.needUnlock': 'シークレット保管庫はロックされています。先にPINを入力してください。',
      'secret.noCrypto': 'このブラウザではシークレット保管庫を使えません。',
      'secret.pinDelAria': '1桁消す',
      'secret.pinNeed4': '4桁すべて押してください。',
      'secret.resetDone': 'シークレットフォルダを初期化しました。',
      'toast.secretOn': 'シークレット保管庫モード — 保存先はギャラリーではなく暗号化フォルダになります。',
      'toast.secretOff': '通常モード — 保存するとギャラリーとフィルムロールに入ります。',
      'toast.secretSaved': (fmt, dims) => `シークレットフォルダに保存 · ${fmt} ${dims} · ギャラリーに保存しない`,
      'toast.secretExported': 'ギャラリーへ書き出しました。',
      'toast.secretMoved': 'フィルムロールへ移動しました。',
      'toast.secretDeleted': 'シークレット写真を削除しました。',
      'toast.secretWiped': 'シークレットフォルダを空にしました。',
      'toast.secretLocked': 'シークレット保管庫をロックしました。',
      'toast.secretIdle': '2分間操作がなかったため、シークレット保管庫を自動でロックしました。',
      'toast.secretReset': 'シークレットフォルダを初期化しました。',
      'secret.exportAll': 'すべてギャラリーへ書き出し',
      'secret.exportAllAria': 'シークレット写真をすべてギャラリーへ書き出す',
      'secret.exportProgress': (d, n) => `ギャラリーへ書き出し中… ${d}/${n}`,
      'secret.exportDone': (d, n) => `${d}/${n}枚をギャラリーへ書き出しました`,
      'secret.exportAsk': 'ギャラリーへ書き出しました。シークレットフォルダの元の写真はどうしますか？',
      'secret.exportKeep': 'コピーだけ（元を残す）',
      'secret.exportDrop': 'シークレットフォルダから削除',
      'secret.exportAllAsk': 'シークレット写真をすべてギャラリーへ書き出しました。元の写真も削除しますか？',
      'secret.wipeHint': 'アプリやデータを削除する前に、まずPINを解除してギャラリーへ書き出してください。シークレットフォルダから削除した写真は元に戻せません。',
      'secret.firstTip': 'アプリやデータを削除する前に、まずPINを解除してギャラリーへ書き出してください。',
      'toast.secretExportedAll': (n) => `${n}枚をギャラリーへ書き出しました。`,
      'toast.secretKept': 'シークレットフォルダに元の写真を残しました。',
      'toast.secretMovedOut': 'ギャラリーへ書き出してシークレットフォルダから削除しました。',
      'toast.secretEmptyList': '書き出すシークレット写真がありません。',
      'toast.secretMovedOutAll': 'すべてギャラリーへ書き出してシークレットフォルダを空にしました。',
      /* v15 — ✨ AIスタジオ · PRO（準備中） */
      /* v23 — AIスタジオ · 端末内プレビュー4種（キー・費用0） */
      'ai.tab': 'AI',
      'ai.tabBadge': '体験',
      'ai.toolAria': 'AIスタジオを開く（端末内プレビュー）',
      'ai.title': 'AIスタジオ',
      'ai.sub': 'キーも費用もなしで、今すぐスマホの中で動く端末内プレビュー版 — サーバー送信 0',
      'ai.onDevice': '端末内プレビュー',
      'ai.onDeviceNote': 'この端末内でピクセルを直接計算します · サーバー送信 0',
      'ai.credits': '無料体験 · クレジット0',
      'ai.before': 'BEFORE',
      'ai.after': 'AFTER',
      'ai.upscale.title': '超高精細 2×アップスケール復元',
      'ai.upscale.tag': '2×アップスケール',
      'ai.upscale.desc': '今の写真を実際の2倍解像度（最大2160×2880）に上げ、輪郭はくっきり、平面のノイズはきれいに整えます。',
      'ai.upscale.before': 'ぼやけてノイズの多い写真',
      'ai.upscale.after': '2×解像度 — 輪郭・質感までくっきり',
      'ai.upscale.run': '2×アップスケール実行',
      'ai.upscale.hint': '実行後、スライダーを左右に動かして前後を比較してください',
      'ai.upscale.ready': '2倍に復元しました — スライダーで前後を比較',
      'ai.eraser.title': 'タッチマジック消しゴム',
      'ai.eraser.tag': 'マジック消しゴム',
      'ai.eraser.desc': '消したい場所を指でなぞって塗り、実行すると周りの色・質感でなめらかに埋めます。',
      'ai.eraser.before': '通行人・電線が入った写真',
      'ai.eraser.after': '背景はそのまま、邪魔なものだけ消える',
      'ai.eraser.brush': 'ブラシサイズ',
      'ai.eraser.undo': '元に戻す',
      'ai.eraser.clear': '全部消す',
      'ai.eraser.run': '消去を実行',
      'ai.eraser.hint': '消したい場所を指でなぞって塗ってください',
      'ai.eraser.needMask': '先に消したい場所を塗ってください',
      'ai.eraser.done': '周りの色で埋めました · もっと塗って再実行できます',
      'ai.relight.title': 'スタジオライティング再照明',
      'ai.relight.tag': 'リライト',
      'ai.relight.desc': '写真の上で光の位置をドラッグすると、距離減衰の光と反対側の陰影がピクセルごとに実際に反映されます。',
      'ai.relight.before': '逆光で暗い写真',
      'ai.relight.after': 'ゴールデンアワー · 月明かり · スポットライト',
      'ai.relight.golden': '暖かなゴールデンアワー',
      'ai.relight.moonlight': '涼しい月明かり',
      'ai.relight.spotlight': 'ドラマチックスポット',
      'ai.relight.intensity': '強さ',
      'ai.relight.run': 'リライト実行',
      'ai.relight.hint': '写真の上の☀をドラッグして光を当てる場所を動かします',
      'ai.relight.ready': '照明を当て直しました',
      'ai.relightPresetAria': '照明プリセット3種',
      'ai.relightHandleAria': '光の位置を動かす',
      'ai.stillcut.title': '映画スチル5種',
      'ai.stillcut.tag': 'ムービースチル',
      'ai.stillcut.desc': 'スタイルを押すとその場でピクセルが変換されます — 香港ノワールから白黒シネマまで5種。',
      'ai.stillcut.before': '普通のスナップ写真',
      'ai.stillcut.after': '香港ノワール · アニメ · 雑誌表紙 · フィギュア · 白黒',
      'ai.stillcut.p.hknoir': '90年代 香港ノワール',
      'ai.stillcut.p.anime': 'エモいアニメ・漫画',
      'ai.stillcut.p.magazine': 'ヴィンテージ雑誌の表紙',
      'ai.stillcut.p.figure3d': '3Dフィギュア',
      'ai.stillcut.p.noirbw': 'クラシック白黒シネマ',
      'ai.stillcut.hint': 'スタイルを押すとすぐ変換します',
      'ai.stillcut.ready': 'スチル変換完了 — 他のスタイルも選んでみてください',
      'ai.presetAria': '変換スタイル5種',
      'ai.compareAria': '前後比較スライダー',
      'ai.beforeAria': '現在の写真',
      'ai.working': '端末内で計算中…',
      'ai.fail': '処理に失敗しました。もう一度お試しください。',
      'ai.needResult': '先に上の実行ボタンを押してください',
      'ai.apply': '写真に適用',
      'ai.reselect': '選び直す',
      'ai.save': '保存',
      'ai.applied': '写真に適用しました — 編集画面から保存できます',
      'ai.appliedSource': 'AIスタジオの結果',
      'ai.preparing': '今の写真を準備中…',
      'ai.cardMore': '試す ›',
      'pro.brandTitle': 'LUMI PRO',
      'pro.unlockTitle': '🔒 PROで無制限にロック解除（準備中）',
      'pro.soonBadge': 'リリース予定 · 現在は実際の決済は行われません',
      'pro.secretLimitDesc': (n) => `シークレットフォルダの無料体験${n}枚を使い切りました。PROのリリース後は無制限に保存できます。すでに保存した写真の閲覧・PIN解除・ギャラリーへの書き出し・削除は今もずっと無料です。`,
      'pro.monthlyName': '月額プラン',
      'pro.monthlyPrice': '月 2,900ウォン',
      'pro.yearlyName': '年額プラン',
      'pro.yearlyPrice': '年 29,000ウォン',
      'pro.yearlySave': '月あたり約2,417ウォン · 2か月分お得',
      'pro.soonTag': '準備中',
      'pro.benefit1': '🔒 シークレットフォルダ無制限保存',
      'pro.benefit2': '✨ AIスタジオ 月間基本クレジット',
      'pro.benefit3': '➕ 追加クレジットパック（任意）',
      'pro.creditNote': 'AIクレジット（準備中）— 月間基本クレジットと追加パックはリリース時に案内します。',
      'pro.noCharge': '現在は準備中のため決済は行われません。ボタンを押しても料金はかかりません。',
      'pro.notify': '🔔 リリース通知を受け取る（準備中）',
      'pro.notified': '🔔 リリース通知を受け取る ✓',
      'pro.notifyOnToast': 'PROリリース時にこの端末にお知らせします',
      'pro.notifyOffToast': 'PROリリース通知の申し込みを解除しました',
      'pro.close': '閉じる',
      'secret.quota': (n, max) => `無料体験 ${n}/${max}枚`,
      'secret.quotaFull': '無料体験 3/3枚 · PRO無制限（準備中）',
      'toast.secretLimit': 'シークレットフォルダの無料体験3枚を使い切りました — PRO無制限は準備中です。',
      /* v15 — 🎨 シーン別アートモード */
      'art.wrapAria': 'シーン別アートモード',
      'art.aria': 'シーン別アートモード10種 — シーンをタップするだけで似合うアートトーンがすぐに',
      'art.label': '🎨 アートモード',
      'art.original': 'オリジナル',
      'art.moodSnow': '雪量',
      'art.moodRain': '雨の質感',
      'toast.artOn': (name) => `🎨 ${name} アートモード — シーンに合うエモいトーンを適用しました`,
      'toast.artOff': 'アートモードを解除しました。',
      'toast.original': 'オリジナル写真に戻しました。',
    },
  };

  /* 에디션 6종 × 스타일 5종 기본 프리셋 (사용자가 직접 수정하지 않은 기본값일 때만 스타일·언어에 맞춰 바뀐다) */
  const EDITION_BASE_STYLE = { news: 'classic', bromide: 'teen', magazine: 'fashion', cassette: 'gayo', cinema: 'classic', cd: 'winter' };
  const STYLE_PRESETS = {
    ko: {
      news: {
        classic: { masthead: '추억일보', headline: '드디어 해냈다!', sub: '화제의 주인공 등장', caption: '오늘의 주인공, 카메라 앞에 서다' },
        sports: { masthead: '스포츠 추억', headline: '역전 우승! 별이 빛났다', sub: '9회말 극장 같은 한 방', caption: '우승의 주인공, 환하게 웃다' },
        extra: { masthead: '추억 호외', headline: '긴급 속보! 지금 이 순간', sub: '동네를 뒤흔든 대사건', caption: '현장에 울려 퍼진 환호성' },
        weekend: { masthead: '주말 추억', headline: '주말엔 이 사진 한 장', sub: '컬러로 담은 우리 동네', caption: '주말 오후, 카메라를 들고' },
        tabloid: { masthead: '특종 일보', headline: '단독! 오늘의 주인공', sub: '세상에 없던 충격 보도', caption: '전면을 장식한 화제의 인물' },
      },
      bromide: {
        teen: { title: '오늘의 주인공', sub: 'SPECIAL ISSUE' },
        idol: { title: '그 시절 아이돌', sub: 'STAR OF 1988' },
        cinema: { title: '우리들의 청춘', sub: 'YOUTH ROMANCE' },
        concert: { title: '콘서트 기념', sub: 'LIVE IN 1996' },
        mono: { title: '흑백 화보', sub: 'MONO PORTRAIT' },
      },
      magazine: {
        fashion: { masthead: 'RETRO', title: '올해의 인물' },
        interview: { masthead: 'RETRO', title: '그 사람의 하루' },
        cinema: { masthead: 'RETRO', title: '시네마 룩' },
        street: { masthead: 'STREET', title: '스트릿 매거진' },
        travel: { masthead: 'TRIP', title: '여행 에세이' },
      },
      cassette: {
        gayo: { title: '우리의 겨울', artist: '오늘의 주인공' },
        drive: { title: '밤 드라이브', artist: '새벽 두 시의 도로' },
        indie: { title: '인디 테이프', artist: '동네 밴드 데모' },
        citypop: { title: '네온 시티팝', artist: '1988 서울 나이트' },
        ballad: { title: '크림 발라드', artist: '따뜻한 겨울 노래' },
      },
      cinema: {
        classic: { title: '겨울의 기적', cast: '주연 오늘의 주인공', copy: '웃음과 감동의 초대작!' },
        romance: { title: '청춘의 계절', cast: '주연 오늘의 주인공', copy: '그 해 여름의 첫사랑 이야기' },
        noir: { title: '그림자 도시', cast: '주연 오늘의 주인공', copy: '어둠 속에 숨은 진실' },
        action: { title: '최후의 작전', cast: '주연 오늘의 주인공', copy: '피할 수 없다면 돌파하라!' },
        indie: { title: '우리 동네 영화제', cast: '주연 오늘의 주인공', copy: '작지만 진심인 이야기' },
      },
      cd: {
        winter: { title: '겨울 믹스테이프', line: '2026.12 · 나만의 선곡' },
        holo: { title: 'Y2K 홀로그램 믹스', line: '2000.01 · 반짝이는 선곡' },
        crystal: { title: '투명 크리스탈', line: '2026 · 맑은 목소리' },
        mono: { title: '흑백 데모 CD', line: 'demo · 98.12 손글씨' },
        gold: { title: '골드 베스트', line: 'BEST OF 1996 · 명곡 모음' },
      },
    },
    en: {
      news: {
        classic: { masthead: 'DAILY RETRO', headline: 'WHAT A DAY!', sub: 'Today’s Star Has Arrived', caption: 'Today’s star in the spotlight' },
        sports: { masthead: 'RETRO SPORTS', headline: 'COMEBACK WIN!', sub: 'A walk-off for the ages', caption: 'Champion smiles for the camera' },
        extra: { masthead: 'RETRO EXTRA', headline: 'BREAKING NEWS!', sub: 'The moment everyone will remember', caption: 'Cheers echoed through town' },
        weekend: { masthead: 'WEEKEND', headline: 'Weekend, Captured in Color', sub: 'Our neighborhood in living color', caption: 'A weekend afternoon with a camera' },
        tabloid: { masthead: 'THE SCOOP', headline: 'EXCLUSIVE! The Star of Today', sub: 'The story nobody expected', caption: 'The face on the front page' },
      },
      bromide: {
        teen: { title: 'STAR OF TODAY', sub: 'SPECIAL ISSUE' },
        idol: { title: '80s IDOL', sub: 'STAR OF 1988' },
        cinema: { title: 'YOUTH ROMANCE', sub: 'A FILM BY RETRO' },
        concert: { title: 'CONCERT NIGHT', sub: 'LIVE IN 1996' },
        mono: { title: 'B&W PORTRAIT', sub: 'MONO EDITION' },
      },
      magazine: {
        fashion: { masthead: 'RETRO', title: 'PERSON OF THE YEAR' },
        interview: { masthead: 'RETRO', title: 'DAY IN THEIR LIFE' },
        cinema: { masthead: 'RETRO', title: 'CINEMA LOOK' },
        street: { masthead: 'STREET', title: 'STREET MAGAZINE' },
        travel: { masthead: 'WANDER', title: 'TRAVEL ESSAY' },
      },
      cassette: {
        gayo: { title: 'OUR WINTER', artist: 'Star of Today' },
        drive: { title: 'NIGHT DRIVE', artist: 'Midnight FM 98.3' },
        indie: { title: 'INDIE TAPE', artist: 'Bedroom Demo' },
        citypop: { title: 'NEON CITY POP', artist: 'Seoul Night 1988' },
        ballad: { title: 'CREAM BALLAD', artist: 'Warm Winter Song' },
      },
      cinema: {
        classic: { title: 'WINTER MIRACLE', cast: 'Starring Today’s Star', copy: 'A heartwarming holiday hit!' },
        romance: { title: 'YOUTH IN BLOOM', cast: 'Starring Today’s Star', copy: 'A first love to remember' },
        noir: { title: 'SHADOW CITY', cast: 'Starring Today’s Star', copy: 'Some truths stay in the dark' },
        action: { title: 'FINAL STRIKE', cast: 'Starring Today’s Star', copy: 'No retreat. Only action.' },
        indie: { title: 'NEIGHBORHOOD FEST', cast: 'Starring Today’s Star', copy: 'Small story, big heart' },
      },
      cd: {
        winter: { title: 'WINTER MIXTAPE', line: '2026.12 · My Winter Picks' },
        holo: { title: 'Y2K HOLO MIX', line: '2000.01 · Shiny Picks' },
        crystal: { title: 'CLEAR CRYSTAL', line: '2026 · Pure Voice' },
        mono: { title: 'B&W DEMO CD', line: 'demo · handwritten notes' },
        gold: { title: 'GOLD BEST', line: 'BEST OF 1996 · Greatest Hits' },
      },
    },
    ja: {
      news: {
        classic: { masthead: '思い出日報', headline: 'ついにやった！', sub: '話題の主役が登場', caption: '今日の主役、カメラの前に立つ' },
        sports: { masthead: 'スポーツ思い出', headline: '逆転優勝！', sub: '9回裏の劇的な一打', caption: '優勝の主役、満面の笑み' },
        extra: { masthead: '思い出号外', headline: '緊急速報！', sub: '町を揺るがせた大事件', caption: '現場に響いた歓声' },
        weekend: { masthead: '週末思い出', headline: '週末はこの一枚', sub: 'カラーで残す私たちの町', caption: '週末の午後、カメラを手に' },
        tabloid: { masthead: '特ダネ日報', headline: '独占！今日の主役', sub: '誰も知らなかった衝撃取材', caption: '一面を飾る話題の人物' },
      },
      bromide: {
        teen: { title: '今日の主役', sub: 'SPECIAL ISSUE' },
        idol: { title: 'あの頃のアイドル', sub: 'STAR OF 1988' },
        cinema: { title: '青春ムービー', sub: 'YOUTH ROMANCE' },
        concert: { title: 'コンサート記念', sub: 'LIVE IN 1996' },
        mono: { title: 'モノクログラビア', sub: 'MONO PORTRAIT' },
      },
      magazine: {
        fashion: { masthead: 'RETRO', title: '今年の人' },
        interview: { masthead: 'RETRO', title: 'あの人の一日' },
        cinema: { masthead: 'RETRO', title: 'シネマ・ルック' },
        street: { masthead: 'STREET', title: 'ストリート誌' },
        travel: { masthead: 'TRIP', title: '旅のエッセイ' },
      },
      cassette: {
        gayo: { title: '私たちの冬', artist: '今日の主役' },
        drive: { title: '夜のドライブ', artist: 'ミッドナイト FM' },
        indie: { title: 'インディーズテープ', artist: '宅録デモテープ' },
        citypop: { title: 'ネオン・シティポップ', artist: '1988 ソウル・ナイト' },
        ballad: { title: 'クリーム・バラード', artist: '温かい冬の歌' },
      },
      cinema: {
        classic: { title: '冬の奇跡', cast: '主演 今日の主役', copy: '笑いと感動の話題作！' },
        romance: { title: '青春の季節', cast: '主演 今日の主役', copy: 'あの夏の初恋ものがたり' },
        noir: { title: '影の街', cast: '主演 今日の主役', copy: '闇に隠された真実' },
        action: { title: '最後の作戦', cast: '主演 今日の主役', copy: '退けない。突き進め！' },
        indie: { title: '町の映画祭', cast: '主演 今日の主役', copy: '小さくても真心の物語' },
      },
      cd: {
        winter: { title: '冬ミックステープ', line: '2026.12 · わたしの選曲' },
        holo: { title: 'Y2K ホログラムミックス', line: '2000.01 · きらめく選曲' },
        crystal: { title: 'クリアクリスタル', line: '2026 · 澄んだ声' },
        mono: { title: 'モノクロデモCD', line: 'demo · 手書きメモ' },
        gold: { title: 'ゴールドベスト', line: 'BEST OF 1996 · 名曲集' },
      },
    },
  };
  function stylePresets(edition, style) {
    const table = STYLE_PRESETS[lang] || STYLE_PRESETS.ko;
    return (table[edition] && table[edition][style]) || STYLE_PRESETS.ko[edition][style] || STYLE_PRESETS.ko[edition][EDITION_BASE_STYLE[edition]];
  }
  function isPresetText(edition, key, cur) {
    const v = String(cur == null ? '' : cur).trim();
    if (!v) return true;
    for (let li = 0; li < LANGS.length; li++) {
      const tb = STYLE_PRESETS[LANGS[li]][edition];
      if (!tb) continue;
      const styles = Object.keys(tb);
      for (let si = 0; si < styles.length; si++) {
        if (tb[styles[si]][key] === cur) return true;
      }
    }
    return false;
  }
  function applyStylePresets(edition, style) {
    const def = stylePresets(edition, style);
    if (!def) return;
    Object.keys(def).forEach((key) => {
      if (isPresetText(edition, key, state[edition][key])) state[edition][key] = def[key];
    });
  }

  /* 추천 칩 문구 (data-hl / data-mt 는 한국어 키로 남겨 두고 언어별 값을 적용한다) */
  const NEWS_CHIPS = [
    { hl: { ko: '대박 예고!', en: 'BIG NEWS!', ja: '大ニュース！' }, sub: { ko: '이번 주 최고의 화제', en: 'This week’s hottest topic', ja: '今週いちばんの話題' } },
    { hl: { ko: '생일 축하 특집', en: 'HAPPY BIRTHDAY!', ja: '誕生日おめでとう！' }, sub: { ko: '오늘의 주인공을 소개합니다', en: 'Meet today’s star', ja: '今日の主役をご紹介します' } },
    { hl: { ko: '오늘의 1면', en: 'FRONT PAGE TODAY', ja: '今日の1面' }, sub: { ko: '지금 이 순간을 담다', en: 'Capturing this very moment', ja: 'この瞬間を残す' } },
  ];
  const MAG_CHIPS = [
    { ko: '올해의 인물', en: 'PERSON OF THE YEAR', ja: '今年の人' },
    { ko: '겨울 특집', en: 'Winter Special', ja: '冬の特集' },
    { ko: '단독 인터뷰', en: 'Exclusive Interview', ja: '独占インタビュー' },
  ];

  function t(key) {
    const d = I18N[lang] || I18N.ko;
    let v = d[key];
    if (v === undefined) v = I18N.ko[key];
    if (typeof v === 'function') return v.apply(null, Array.prototype.slice.call(arguments, 1));
    return v === undefined ? key : v;
  }
  function L3(ko, en, ja) { return lang === 'ja' ? ja : lang === 'en' ? en : ko; }
  function pick(ko, en, ja) { return L3(ko, en, ja); }

  /* ════════════════════════════ 상태 ════════════════════════════ */
  const state = {
    /* v18 — 첫 화면은 언제나 ‘원본 · 내추럴’ (필름·아트·효과·보정 없음) */
    filterId: 'none',
    art: '',
    artMoods: { snow: ART_MOOD_DEFAULT, rain: ART_MOOD_DEFAULT },
    fx: { grain: 0, leak: 'none', vignette: 0, bloom: 0, halation: 0 },
    leakSide: 'none',
    grade: { exposure: 0, contrast: 0, saturation: 0, temperature: 0, youth: 0 },
    stamp: 'off',
    ratio: '3:4',
    memo: '',
    format: 'jpg',
    sound: true,
    source: { kind: 'sample', index: 0 },
    compare: false,
    live: false,
    facing: 'environment',
    frameTab: 'basic',
    news: { style: 'classic', decade: '1980', print: 'mono', masthead: '추억일보', headline: '드디어 해냈다!', sub: '화제의 주인공 등장', caption: '오늘의 주인공, 카메라 앞에 서다' },
    bromide: { style: 'teen', title: '오늘의 주인공', sub: 'SPECIAL ISSUE' },
    magazine: { style: 'fashion', masthead: 'RETRO', title: '올해의 인물' },
    cassette: { style: 'gayo', title: '우리의 겨울', artist: '오늘의 주인공' },
    cinema: { style: 'classic', title: '겨울의 기적', cast: '주연 오늘의 주인공', copy: '웃음과 감동의 초대작!' },
    cd: { style: 'winter', title: '겨울 믹스테이프', line: '2026.12 · 나만의 선곡' },
    collage: { layout: 'full', gap: 8, color: '#FFFFFF', borderName: '화이트', radius: 8, custom: {} },
    /* v7 워터마크 3종 — 서명(기본 OFF · 입력값만 localStorage 저장) · 로고 각인(기본 ON) · 위치 QR(기본 OFF · 비저장) */
    wm: {
      sig: { on: false, text: '', style: 'typewriter', pos: 'bl', size: 100, opacity: 85 },
      logoOn: false,
      qr: { on: false, label: '', coordText: '', lat: null, lng: null, map: 'google' },
    },
  };

  let pipe = null;

  /* ════════════════════════════ DOM ════════════════════════════ */
  const $ = (id) => document.getElementById(id);
  const app = $('app');
  const langBtn = $('langBtn');
  const brandEl = $('brand');
  const brandNameEl = $('brandName');
  const splashEl = $('splash');
  const splashWordEl = $('splashWord');
  const preview = $('preview');
  const stage = $('stage');
  const vf = $('vf');
  const sourceBtn = $('sourceBtn');
  const sourceLabel = $('sourceLabel');
  const sampleDots = $('sampleDots');
  const liveBadge = $('liveBadge');
  const liveClose = $('liveClose');
  const vfLiveFlip = $('vfLiveFlip');
  /* v19 — 유라이크 전체화면 라이브 카메라 플로팅 UI */
  const liveUI = $('liveUI');
  const liveFsClose = $('liveFsClose');
  const liveFsFlip = $('liveFsFlip');
  const liveSecretSeg = $('liveSecretSeg');
  const liveNormalBtn = $('liveNormalBtn');
  const liveSecretBtn = $('liveSecretBtn');
  const liveSecretNote = $('liveSecretNote');
  const liveMoodWrap = $('liveMoodWrap');
  const liveMoodIcon = $('liveMoodIcon');
  const liveMoodRange = $('liveMoodRange');
  const liveMoodVal = $('liveMoodVal');
  const liveChipRow = $('liveChipRow');
  const liveAlbumBtn = $('liveAlbumBtn');
  const liveFsShutter = $('liveFsShutter');
  const liveEditBtn = $('liveEditBtn');
  const liveFsFlash = $('liveFsFlash');
  const compareBtn = $('compareBtn');
  const compareLabel = $('compareLabel');
  const flashEl = $('flash');
  const filterStrip = $('filterStrip');
  const artStrip = $('artStrip');
  const artMoodWrap = $('artMoodWrap');
  const artMoodIcon = $('artMoodIcon');
  const artMoodLabel = $('artMoodLabel');
  const artMoodVal = $('artMoodVal');
  const artMoodRange = $('artMoodRange');
  const formatBtn = $('formatBtn');
  const soundBtn = $('soundBtn');
  const rollBtn = $('rollBtn');
  const rollCount = $('rollCount');
  const albumBtn = $('albumBtn');
  const fileInput = $('fileInput');
  const cameraInput = $('cameraInput');
  const shutterBtn = $('shutterBtn');
  const shutterInner = $('shutterInner');
  const shutterLabel = $('shutterLabel');
  const cameraBtn = $('cameraBtn');
  const cameraBtnLabel = $('cameraBtnLabel');
  const video = $('video');
  /* v22 — GPU 라이브 캐시 오버레이(아트·비네트) */
  const liveOverlay = $('liveOverlay');
  const liveOverlayCtx = liveOverlay ? liveOverlay.getContext('2d') : null;
  const toastEl = $('toast');

  const sheet = $('sheet');
  const sheetBody = sheet ? sheet.querySelector('.sheet-body') : null;
  const sheetBackdrop = $('sheetBackdrop');
  const sheetTitle = $('sheetTitle');
  const sheetClose = $('sheetClose');
  const stabButtons = Array.from(document.querySelectorAll('.stab'));
  const panelEls = Array.from(document.querySelectorAll('.panel'));
  const toolButtons = Array.from(document.querySelectorAll('.tool[data-sheet]'));

  const grainRange = $('grainRange'), grainVal = $('grainVal');
  const halationRange = $('halationRange'), halationVal = $('halationVal');
  const vignetteRange = $('vignetteRange'), vignetteVal = $('vignetteVal');
  const bloomRange = $('bloomRange'), bloomVal = $('bloomVal');
  const leakSeg = $('leakSeg'), leakVal = $('leakVal');
  const vfZoomEl = $('vfZoom');
  const zoomButtons = vfZoomEl ? Array.from(vfZoomEl.querySelectorAll('button')) : [];
  const newsStyleStrip = $('newsStyleStrip'), newsStyleVal = $('newsStyleVal');
  const newsDecadeCtl = $('newsDecadeCtl'), newsPrintCtl = $('newsPrintCtl');
  const cinemaStyleStrip = $('cinemaStyleStrip'), cinemaStyleVal = $('cinemaStyleVal');
  const cdStyleStrip = $('cdStyleStrip'), cdStyleVal = $('cdStyleVal');
  const youthRange = $('youthRange'), youthVal = $('youthVal');
  const exposureRange = $('exposureRange'), exposureVal = $('exposureVal');
  const contrastRange = $('contrastRange'), contrastVal = $('contrastVal');
  const saturationRange = $('saturationRange'), saturationVal = $('saturationVal');
  const temperatureRange = $('temperatureRange'), temperatureVal = $('temperatureVal');
  const resetGrade = $('resetGrade');
  const stampOpts = $('stampOpts');
  const todayDemo = $('todayDemo');
  const ratioGrid = $('ratioGrid');
  const memoWrap = $('memoWrap');
  const memoInput = $('memoInput');
  const memoCount = $('memoCount');
  const ftabButtons = Array.from(document.querySelectorAll('.ftab'));
  const fgroups = Array.from(document.querySelectorAll('.fgroup'));
  const ratioButtons = Array.from(document.querySelectorAll('[data-ratio]'));
  const memoWrapEl = memoWrap;

  const newsWrap = $('newsWrap');
  const newsDecadeSeg = $('newsDecadeSeg'), newsDecadeVal = $('newsDecadeVal');
  const newsPrintSeg = $('newsPrintSeg'), newsPrintVal = $('newsPrintVal');
  const newsMasthead = $('newsMasthead'), newsMastheadCount = $('newsMastheadCount');
  const newsHeadline = $('newsHeadline'), newsHeadlineCount = $('newsHeadlineCount');
  const newsHeadlineChips = $('newsHeadlineChips');
  const newsCaption = $('newsCaption'), newsCaptionCount = $('newsCaptionCount');
  const bromideWrap = $('bromideWrap');
  const bromideStyleSeg = $('bromideStyleSeg'), bromideStyleVal = $('bromideStyleVal');
  const bromideTitle = $('bromideTitle'), bromideTitleCount = $('bromideTitleCount');
  const bromideSub = $('bromideSub'), bromideSubCount = $('bromideSubCount');
  const magWrap = $('magWrap');
  const magStyleSeg = $('magStyleSeg'), magStyleVal = $('magStyleVal');
  const magMasthead = $('magMasthead'), magMastheadCount = $('magMastheadCount');
  const magTitle = $('magTitle'), magTitleCount = $('magTitleCount');
  const magTitleChips = $('magTitleChips');
  const cassetteWrap = $('cassetteWrap');
  const cassetteStyleSeg = $('cassetteStyleSeg'), cassetteStyleVal = $('cassetteStyleVal');
  const cassetteTitle = $('cassetteTitle'), cassetteTitleCount = $('cassetteTitleCount');
  const cassetteArtist = $('cassetteArtist'), cassetteArtistCount = $('cassetteArtistCount');
  const cinemaWrap = $('cinemaWrap');
  const cinemaTitle = $('cinemaTitle'), cinemaTitleCount = $('cinemaTitleCount');
  const cinemaCast = $('cinemaCast'), cinemaCastCount = $('cinemaCastCount');
  const cinemaCopy = $('cinemaCopy'), cinemaCopyCount = $('cinemaCopyCount');
  const cdWrap = $('cdWrap');
  const cdTitle = $('cdTitle'), cdTitleCount = $('cdTitleCount');
  const cdLine = $('cdLine'), cdLineCount = $('cdLineCount');
  const collageGrid = $('collageGrid'), collageName = $('collageName');
  const gapRange = $('gapRange'), gapVal = $('gapVal');
  const radiusRange = $('radiusRange'), radiusVal = $('radiusVal');
  const borderSwatches = $('borderSwatches'), borderColorVal = $('borderColorVal');
  const collageInput = $('collageInput');

  const rollBackdrop = $('rollBackdrop');
  const rollSheet = $('rollSheet');
  const rollClose = $('rollClose');
  const rollGrid = $('rollGrid');
  const rollEmpty = $('rollEmpty');
  const rollTotal = $('rollTotal');

  const savedBackdrop = $('savedBackdrop');
  const savedClose = $('savedClose');
  const savedImg = $('savedImg');
  const savedMeta = $('savedMeta');
  const savedDownload = $('savedDownload');
  const savedShare = $('savedShare');

  const viewerBackdrop = $('viewerBackdrop');
  const viewerImg = $('viewerImg');
  const viewerMeta = $('viewerMeta');
  const viewerDownload = $('viewerDownload');
  const viewerDelete = $('viewerDelete');
  const viewerClose = $('viewerClose');
  /* v15 — 🔒 비밀저장소 DOM */
  const secretBar = $('secretBar');
  const modeNormalBtn = $('modeNormalBtn');
  const modeSecretBtn = $('modeSecretBtn');
  const vaultBtn = $('vaultBtn');
  const vaultCount = $('vaultCount');
  const vfSecretBadge = $('vfSecretBadge');
  const pinBackdrop = $('pinBackdrop');
  const pinModal = $('pinModal');
  const pinClose = $('pinClose');
  const pinTitle = $('pinTitle');
  const pinSub = $('pinSub');
  const pinDots = $('pinDots');
  const pinMsg = $('pinMsg');
  const pinPad = $('pinPad');
  const pinForgot = $('pinForgot');
  const secretBackdrop = $('secretBackdrop');
  const secretPanel = $('secretPanel');
  const secretTotal = $('secretTotal');
  const secretLockBtn = $('secretLockBtn');
  const secretCloseBtn = $('secretCloseBtn');
  const secretChangePinBtn = $('secretChangePin');
  const secretWipeBtn = $('secretWipeBtn');
  const secretGrid = $('secretGrid');
  const secretEmpty = $('secretEmpty');
  const secretViewerBackdrop = $('secretViewerBackdrop');
  const secretViewerImg = $('secretViewerImg');
  const secretViewerMeta = $('secretViewerMeta');
  const secretExportBtn = $('secretExport');
  const secretMoveRollBtn = $('secretMoveRoll');
  const secretDeleteBtn = $('secretDelete');
  const secretViewerClose = $('secretViewerClose');
  const pinTip = $('pinTip');
  const secretExportAllBtn = $('secretExportAll');
  const secretProgress = $('secretProgress');
  const secretWarnEl = $('secretWarn');
  const secretExportBar = $('secretExportBar');
  const secretExportKeep = $('secretExportKeep');
  const secretExportDrop = $('secretExportDrop');
  const vaultExportBar = $('vaultExportBar');
  const vaultExportKeep = $('vaultExportKeep');
  const vaultExportDrop = $('vaultExportDrop');
  const secretQuota = $('secretQuota');
  /* v23 — ✨ AI 스튜디오 · 온디바이스 체험 4종 DOM */
  const aiToolBtn = $('aiToolBtn');
  const aiBackdrop = $('aiBackdrop');
  const aiPanel = $('aiPanel');
  const aiClose = $('aiClose');
  const aiList = $('aiList');
  const aiDetailBackdrop = $('aiDetailBackdrop');
  const aiDetail = $('aiDetail');
  const aiDetailClose = $('aiDetailClose');
  const aiDetailIcon = $('aiDetailIcon');
  const aiDetailTitle = $('aiDetailTitle');
  const aiDetailDesc = $('aiDetailDesc');
  const aiStage = $('aiStage');
  const aiBeforeCanvas = $('aiBeforeCanvas');
  const aiCmpWrap = $('aiCmpWrap');
  const aiAfterCanvas = $('aiAfterCanvas');
  const aiMaskCanvas = $('aiMaskCanvas');
  const aiCmpLine = $('aiCmpLine');
  const aiCmpKnob = $('aiCmpKnob');
  const aiBeforeTag = $('aiBeforeTag');
  const aiLightHandle = $('aiLightHandle');
  const aiStageHint = $('aiStageHint');
  const aiResultMeta = $('aiResultMeta');
  const aiOnDevBadge = $('aiOnDevBadge');
  const aiCtlUpscale = $('aiCtlUpscale');
  const aiCtlEraser = $('aiCtlEraser');
  const aiCtlRelight = $('aiCtlRelight');
  const aiCtlStillcut = $('aiCtlStillcut');
  const aiUpscaleRun = $('aiUpscaleRun');
  const aiBrushRange = $('aiBrushRange');
  const aiBrushVal = $('aiBrushVal');
  const aiEraserUndo = $('aiEraserUndo');
  const aiEraserClear = $('aiEraserClear');
  const aiEraserRun = $('aiEraserRun');
  const aiRelightPresets = $('aiRelightPresets');
  const aiIntensityRange = $('aiIntensityRange');
  const aiIntensityVal = $('aiIntensityVal');
  const aiRelightRun = $('aiRelightRun');
  const aiStillcutChips = $('aiStillcutChips');
  const aiApplyBtn = $('aiApplyBtn');
  const aiReselectBtn = $('aiReselectBtn');
  const aiSaveBtn = $('aiSaveBtn');
  const proBackdrop = $('proBackdrop');
  const proModal = $('proModal');
  const proClose = $('proClose');
  const proTitle = $('proTitle');
  const proReasonEl = $('proReason');
  const proNotifyBtn = $('proNotifyBtn');
  const proCloseBtn = $('proCloseBtn');
  /* v7 워터마크 3종 컨트롤 */
  const wmSigToggle = $('sigToggle'), wmSigInput = $('sigInput'), wmSigCount = $('sigCount');
  const wmSigStyleSeg = $('sigStyleSeg'), wmSigPosSeg = $('sigPosSeg');
  const wmSigSizeRange = $('sigSizeRange'), wmSigSizeVal = $('sigSizeVal');
  const wmSigOpacityRange = $('sigOpacityRange'), wmSigOpacityVal = $('sigOpacityVal');
  const wmLogoOffToggle = $('logoOffToggle');
  const wmQrToggle = $('qrToggle'), wmQrLabelInput = $('qrLabelInput'), wmQrCoordInput = $('qrCoordInput');
  const wmQrGpsBtn = $('qrGpsBtn'), wmQrMapSeg = $('qrMapSeg'), wmQrUrlPreview = $('qrUrlPreview');

  /* ════════════════════════════ 작은 유틸 ════════════════════════════ */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pad2 = (n) => String(n).padStart(2, '0');
  function currentFilter() {
    if (state.filterId === 'none') return ORIGINAL_FILTER;
    return FILTERS.find((f) => f.id === state.filterId) || ORIGINAL_FILTER;
  }
  function filterName(f) { return L3(f.name, f.nameEn || f.name, f.nameJa || f.name); }
  function sampleName(s) { return L3(s.name, s.nameEn || s.name, s.nameJa || s.name); }
  function filterNameOfItem(it) {
    if (!it) return '';
    if (it.filterId === 'none') return filterName(ORIGINAL_FILTER);
    const f = FILTERS.find((x) => x.id === it.filterId);
    return f ? filterName(f) : (it.filterName || '');
  }
  function collageLayoutName(lay) { return t('layout.' + lay.id); }
  const BORDER_VAL_KEY = { '#FFFFFF': 'white', '#141416': 'black', '#F4EFE6': 'cream', '#E8D59B': 'gold.val' };

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  let toastTimer = 0;
  function toast(msg, ms = 2600) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
  }

  function flash() {
    flashEl.classList.remove('go', 'shutter-black');
    void flashEl.offsetWidth;
    flashEl.classList.add('go');
  }
  /* 쫀득한 셔터 손맛 — 짧은 기계식 블랙아웃 + 가벼운 진동 */
  function shutterKick() {
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) { /* 무시 */ }
    if (!flashEl) return;
    flashEl.classList.remove('go', 'shutter-black');
    void flashEl.offsetWidth;
    flashEl.classList.add('shutter-black');
    setTimeout(() => { try { flashEl.classList.remove('shutter-black'); } catch (e) { /* 무시 */ } }, 330);
  }

  function sanitizeTexts(src, enums) {
    const out = {};
    Object.keys(src).forEach((k) => {
      const v = src[k];
      if (typeof v === 'string') out[k] = v.slice(0, 40);
      if (enums && enums[k] && typeof v === 'string' && enums[k].indexOf(v) !== -1) out[k] = v;
      else if (enums && enums[k]) delete out[k];
    });
    return out;
  }
  function loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(LS_PREFS) || 'null');
      if (p && typeof p === 'object') {
        if (p.format === 'png' || p.format === 'jpg') state.format = p.format;
        if (p.sound === false) state.sound = false;
        if (p.stamp && STAMP_LABEL[p.stamp]) state.stamp = p.stamp;
        /* v11 — 프레임(ratio)은 저장값을 복원하지 않는다. 앱을 열면 항상 프레임 없는 기본 사진(3:4)으로 시작한다.
           (예전에 고른 극장 포스터·신문 같은 에디션이 첫 화면에 다시 뜨던 문제 방지) */
        if (typeof p.memo === 'string') state.memo = p.memo.slice(0, 24);
        if (p.news && typeof p.news === 'object') Object.assign(state.news, sanitizeTexts(p.news, { style: ['classic', 'sports', 'extra', 'weekend', 'tabloid'], decade: ['1970', '1980', '1990'], print: ['mono', 'color'] }));
        if (p.bromide && typeof p.bromide === 'object') Object.assign(state.bromide, sanitizeTexts(p.bromide, { style: ['teen', 'idol', 'cinema', 'concert', 'mono'] }));
        if (p.magazine && typeof p.magazine === 'object') Object.assign(state.magazine, sanitizeTexts(p.magazine, { style: ['fashion', 'interview', 'cinema', 'street', 'travel'] }));
        if (p.cassette && typeof p.cassette === 'object') Object.assign(state.cassette, sanitizeTexts(p.cassette, { style: ['gayo', 'drive', 'indie', 'citypop', 'ballad'] }));
        if (p.cinema && typeof p.cinema === 'object') Object.assign(state.cinema, sanitizeTexts(p.cinema, { style: ['classic', 'romance', 'noir', 'action', 'indie'] }));
        if (p.cd && typeof p.cd === 'object') Object.assign(state.cd, sanitizeTexts(p.cd, { style: ['winter', 'holo', 'crystal', 'mono', 'gold'] }));
        if (p.sig && typeof p.sig === 'object') {
          const sg = p.sig;
          if (typeof sg.text === 'string') state.wm.sig.text = sg.text.slice(0, 24);
          if (['typewriter', 'script', 'stamp'].indexOf(sg.style) >= 0) state.wm.sig.style = sg.style;
          if (['bl', 'br', 'tl', 'tr'].indexOf(sg.pos) >= 0) state.wm.sig.pos = sg.pos;
          if (typeof sg.size === 'number' && isFinite(sg.size)) state.wm.sig.size = clamp(Math.round(sg.size), 60, 160);
          if (typeof sg.opacity === 'number' && isFinite(sg.opacity)) state.wm.sig.opacity = clamp(Math.round(sg.opacity), 20, 100);
          state.wm.sig.on = !!sg.on && !!state.wm.sig.text.trim();
        }
      }
    } catch (e) { /* 저장된 설정이 없거나 막혀 있으면 기본값 */ }
  }
  function savePrefs() {
    try {
      localStorage.setItem(LS_PREFS, JSON.stringify({ format: state.format, sound: state.sound, stamp: state.stamp, memo: state.memo,
        news: state.news, bromide: state.bromide, magazine: state.magazine, cassette: state.cassette, cinema: state.cinema, cd: state.cd,
        sig: { on: state.wm.sig.on, text: state.wm.sig.text, style: state.wm.sig.style, pos: state.wm.sig.pos, size: state.wm.sig.size, opacity: state.wm.sig.opacity } }));
    } catch (e) { /* 무시 */ }
  }

  /* ════════════════════════════ 컬러 파이프라인 ════════════════════════════ */
  function mulMat3(a, b) {
    const o = new Array(9);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
      }
    }
    return o;
  }

  let pipeKey = '';
  function buildPipeline() {
    const f = currentFilter();
    const g = f.g || {};
    const adj = state.grade;
    const fx = state.fx;
    /* v20 — 라이브 25fps에서 매 프레임 LUT·매트릭스를 다시 만들지 않도록 상태 서명이 같으면 캐시 재사용 */
    const key = [LIVE_CRISP_TUNE, f.id, state.art, adj.exposure || 0, adj.contrast || 0, adj.saturation || 0, adj.temperature || 0, adj.youth || 0,
      fx.grain, fx.leak, fx.vignette, fx.bloom, fx.halation == null ? 0 : fx.halation, state.leakSide || 'none'].join('|');
    if (pipe && pipeKey === key) return;
    pipeKey = key;

    const sat = clamp((g.sat == null ? 1 : g.sat) * (1 + (adj.saturation || 0) / 100), 0, 3.5);
    const exp = (g.exp || 0) + (adj.exposure || 0) / 50;
    const conRaw = (g.con || 0) + (adj.contrast || 0);
    const conK = conRaw >= 0 ? 1 + (conRaw / 100) * 0.9 : 1 + (conRaw / 100) * 0.62;
    const temp = (g.temp || 0) + (adj.temperature || 0);
    const tint = g.tint || 0;
    const fade = clamp((g.fade || 0) / 100, 0, 0.6);
    const gam = g.gam || [1, 1, 1];
    const gain = g.gain || [1, 1, 1];
    const sh = g.sh || [0, 0, 0];
    const hi = g.hi || [0, 0, 0];

    // 채도 매트릭스 (Rec.601 루마 기준) × 필름 고유 컬러 매트릭스
    const lr = 0.299, lg = 0.587, lb = 0.114;
    const s = sat;
    let M = [
      lr * (1 - s) + s, lg * (1 - s), lb * (1 - s),
      lr * (1 - s), lg * (1 - s) + s, lb * (1 - s),
      lr * (1 - s), lg * (1 - s), lb * (1 - s) + s,
    ];
    if (g.mat) M = mulMat3(g.mat, M);

    const expMul = Math.pow(2, exp);
    // 색온도(+따뜻) · 틴트(+그린 / -마젠타) · 채널 게인
    const tGain = [
      (1 + temp * 0.0022) * (1 - tint * 0.0006) * (1 + tint * 0.0002),
      (1 + tint * 0.0012),
      (1 - temp * 0.0022) * (1 - tint * 0.0006) * (1 + tint * 0.0002),
    ];
    const gains = [0, 1, 2].map((c) => (gain[c] == null ? 1 : gain[c]) * tGain[c] * expMul);

    const luts = [new Uint8ClampedArray(256), new Uint8ClampedArray(256), new Uint8ClampedArray(256)];
    const lift = fade * 0.16;
    for (let ch = 0; ch < 3; ch++) {
      const lut = luts[ch];
      const gk = gains[ch];
      const gm = gam[ch] || 1;
      const yGain = 1 / gm;
      const shc = sh[ch] || 0;
      const hic = hi[ch] || 0;
      for (let i = 0; i < 256; i++) {
        let v = (i / 255) * gk;
        // 대비 (0.5 중심)
        v = (v - 0.5) * conK + 0.5;
        v = clamp(v, 0, 1);
        // 감마 커브
        if (yGain !== 1) v = Math.pow(v, yGain);
        // 페이드 (블랙 리프트 + 화이트 살짝 압축)
        v = lift + v * (1 - lift * 0.88);
        // 그림자 · 하이라이트 틴트
        const cl = clamp(v, 0, 1);
        if (shc) v += shc * Math.pow(1 - cl, 2.2) * 0.1;
        if (hic) v += hic * Math.pow(cl, 2.0) * 0.1;
        lut[i] = clamp(v, 0, 1) * 255;
      }
    }

    /* v21 — 루마 LUT(노출·대비·감마·게인)의 중간톤 기울기 = 평면 노이즈 증폭 배율.
       좁은 구간(±12)의 기울기를 밝기대별로 재어 가장 큰 값을 쓴다(하이라이트 클리핑에 흔들리지 않게).
       이 배율이 클수록 평면 감쇠(denoise)도 함께 올려 결과 노이즈가 원본을 넘지 않게 한다. */
    const lumLut = (i) => 0.299 * luts[0][i] + 0.587 * luts[1][i] + 0.114 * luts[2][i];
    const slopeAt = (x) => (lumLut(x + 12) - lumLut(x - 12)) / 24;
    const lumaGain = clamp(Math.max(slopeAt(96), slopeAt(128), slopeAt(160), slopeAt(200)), 0.5, 3);

    const grainV = clamp(fx.grain, 0, 100);
    const vignetteV = clamp(fx.vignette, 0, 100);
    const bloomV = clamp(fx.bloom, 0, 100);
    const halationV = clamp(fx.halation == null ? 0 : fx.halation, 0, 100);
    /* v18 — 무보정 원본: 아트·필름 없음 + 효과·보정 모두 0 이면 픽셀 가공(디테일 샤픈 포함)을 건너뛴다 */
    const raw = f.id === 'none' && !state.art && sat === 1 && exp === 0 && conRaw === 0 && temp === 0 && tint === 0 && fade === 0
      && !(adj.youth || 0) && grainV <= 0 && vignetteV <= 0 && bloomV <= 0 && halationV <= 0
      && (!state.leakSide || state.leakSide === 'none');

    /* v21 — 평면 미세 노이즈 감쇠: LUT 이득이 1보다 크면(대비·노출 상향) 그만큼 감쇠도 올린다. 무보정 원본은 0. */
    const denoiseV = raw ? 0 : clamp(DENOISE_BASE + Math.max(0, lumaGain - 1) * DENOISE_PER_GAIN, 0, DENOISE_MAX);

    pipe = {
      m: M, luts,
      grain: grainV,
      vignette: vignetteV,
      bloom: bloomV,
      halation: halationV,
      leakSide: state.leakSide,
      mono: sat < 0.06,
      raw,
      crisp: raw ? 0 : CRISP_DETAIL,     // v21 — 무보정 원본은 0, 필터 적용 시 뚜렷한 엣지에만 절제된 언샤프
      denoise: denoiseV,                 // v21 — 평면(코어링 구간) 미세 노이즈 감쇠
      lumaGain,                          // v21 — 루마 LUT 이득(진단용)
    };
  }

  function applyGrade(ctx2d, w, h) {
    const img = ctx2d.getImageData(0, 0, w, h);
    const d = img.data;
    const m = pipe.m;
    const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], m4 = m[4], m5 = m[5], m6 = m[6], m7 = m[7], m8 = m[8];
    const lr = pipe.luts[0], lg = pipe.luts[1], lb = pipe.luts[2];
    for (let i = 0, n = d.length; i < n; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      let rr = m0 * r + m1 * g + m2 * b;
      let gg = m3 * r + m4 * g + m5 * b;
      let bb = m6 * r + m7 * g + m8 * b;
      rr = rr < 0 ? 0 : rr > 255 ? 255 : rr | 0;
      gg = gg < 0 ? 0 : gg > 255 ? 255 : gg | 0;
      bb = bb < 0 ? 0 : bb > 255 ? 255 : bb | 0;
      d[i] = lr[rr];
      d[i + 1] = lg[gg];
      d[i + 2] = lb[bb];
    }
    ctx2d.putImageData(img, 0, 0);
  }

  /* v21 — 클린 화질(노이즈 완전 제거) 파이프라인:
     컬러 그레이드(LUT) + 코어링(coring) 언샤프 + 평면 미세 노이즈 감쇠를 한 번의 패스로 처리한다.
     · 코어링 게이트 |detail| 은 그레이드 전 원본 픽셀(그린 채널)로 판단 → 대비 강한 필터에서도 게이트가 부풀지 않는다.
     · |detail| ≤ CRISP_CORE_LO (피부·하늘·벽 등 평면 노이즈 구간) → 샤픈 0, 2px 간격 8-이웃 평균 쪽으로 블렌드(denoise).
       (간격 2px 인 이유: 카메라·다운스케일로 이웃 픽셀 노이즈가 상관돼 있어, 2px 떨어진 표본을 평균해야 노이즈가 실제로 줄어든다.)
     · |detail| ≥ CRISP_CORE_HI (눈·머리카락·윤곽 등 뚜렷한 엣지) → CRISP_DETAIL(0.18) 만큼만 또렷하게.
     · 그 사이는 소프트 코어링으로 부드럽게 전환해 경계에 이중 윤곽이 생기지 않는다.
     · 원본·그레이드 스냅샷 버퍼는 크기별로 한 번만 만들어 재사용한다(라이브 GC 부담 0). */
  let detailSrcBuf = null;
  let detailGradBuf = null;
  function applyGradeDetail(ctx2d, w, h) {
    const img = ctx2d.getImageData(0, 0, w, h);
    const d = img.data;
    const n = d.length;
    const sharpen = pipe.crisp || 0;
    const denoise = pipe.denoise || 0;
    const refine = (sharpen > 0 || denoise > 0) && w >= 4 && h >= 4;
    let srcRaw = null;
    if (refine) {
      if (!detailSrcBuf || detailSrcBuf.length < n) detailSrcBuf = new Uint8ClampedArray(n);
      srcRaw = detailSrcBuf;
      srcRaw.set(d);   // 그레이드 전 원본 — 코어링 게이트 전용
    }
    const m = pipe.m;
    const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], m4 = m[4], m5 = m[5], m6 = m[6], m7 = m[7], m8 = m[8];
    const lr = pipe.luts[0], lg = pipe.luts[1], lb = pipe.luts[2];
    for (let i = 0; i < n; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      let rr = m0 * r + m1 * g + m2 * b;
      let gg = m3 * r + m4 * g + m5 * b;
      let bb = m6 * r + m7 * g + m8 * b;
      rr = rr < 0 ? 0 : rr > 255 ? 255 : rr | 0;
      gg = gg < 0 ? 0 : gg > 255 ? 255 : gg | 0;
      bb = bb < 0 ? 0 : bb > 255 ? 255 : bb | 0;
      d[i] = lr[rr];
      d[i + 1] = lg[gg];
      d[i + 2] = lb[bb];
    }
    if (refine) {
      if (!detailGradBuf || detailGradBuf.length < n) detailGradBuf = new Uint8ClampedArray(n);
      const srcG = detailGradBuf;
      srcG.set(d);   // 그레이드 후 스냅샷 — 이웃 평균을 이미 수정된 픽셀에서 읽지 않도록(방향성 번짐 방지)
      const stride = w * 4, stride2 = stride * 2;
      const inv = 1 / (CRISP_CORE_HI - CRISP_CORE_LO);
      for (let y = 2; y < h - 2; y++) {
        let i = (y * w + 2) * 4;
        for (let x = 2; x < w - 2; x++, i += 4) {
          const up = i - stride, dn = i + stride, lf = i - 4, rt = i + 4;
          const upL = up - 4, upR = up + 4, dnL = dn - 4, dnR = dn + 4;
          const up2 = i - stride2, dn2 = i + stride2;
          /* 코어링 게이트 — 그레이드 전 원본 그린 채널의 2px 간격 8-이웃 평균 대비 디테일 */
          let dg = srcRaw[i + 1] - (srcRaw[up2 - 8 + 1] + srcRaw[up2 + 1] + srcRaw[up2 + 8 + 1] + srcRaw[i - 8 + 1] + srcRaw[i + 8 + 1]
            + srcRaw[dn2 - 8 + 1] + srcRaw[dn2 + 1] + srcRaw[dn2 + 8 + 1]) * 0.125;
          if (dg < 0) dg = -dg;
          let wE = (dg - CRISP_CORE_LO) * inv;
          wE = wE < 0 ? 0 : wE > 1 ? 1 : wE;
          const ks = sharpen * wE, kd = denoise * (1 - wE);
          if (ks <= 0.0005 && kd <= 0.0005) continue;
          /* 평면(코어) → kd 만큼 2px 간격 8-이웃 평균으로 블렌드(노이즈 감쇠)
             엣지 → ks 만큼 인접 8-이웃 평균 대비 디테일을 더해 또렷하게 (그 사이는 연속 전환) */
          for (let c = 0; c < 3; c++) {
            const c0 = srcG[i + c];
            let v = c0;
            if (ks > 0.0005) {
              const b1 = (srcG[upL + c] + srcG[up + c] + srcG[upR + c] + srcG[lf + c] + srcG[rt + c]
                + srcG[dnL + c] + srcG[dn + c] + srcG[dnR + c]) * 0.125;
              v += (c0 - b1) * ks;
            }
            if (kd > 0.0005) {
              const b2 = (srcG[up2 - 8 + c] + srcG[up2 + c] + srcG[up2 + 8 + c] + srcG[i - 8 + c] + srcG[i + 8 + c]
                + srcG[dn2 - 8 + c] + srcG[dn2 + c] + srcG[dn2 + 8 + c]) * 0.125;
              v += (b2 - c0) * kd;
            }
            d[i + c] = v;
          }
        }
      }
    }
    ctx2d.putImageData(img, 0, 0);
  }

  /* ════════════════════════════ 동안 보정 (로컬 픽셀 처리) ════════════════════════════ */
  function boxBlurPlane(plane, w, h, r, tmp, out) {
    const win = r * 2 + 1;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += plane[row + (i < 0 ? 0 : i >= w ? w - 1 : i)];
      for (let x = 0; x < w; x++) {
        tmp[row + x] = sum / win;
        const addX = x + r + 1 < w ? x + r + 1 : w - 1;
        const subX = x - r > 0 ? x - r : 0;
        sum += plane[row + addX] - plane[row + subX];
      }
    }
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += tmp[(i < 0 ? 0 : i >= h ? h - 1 : i) * w + x];
      for (let y = 0; y < h; y++) {
        out[y * w + x] = sum / win;
        const addY = y + r + 1 < h ? y + r + 1 : h - 1;
        const subY = y - r > 0 ? y - r : 0;
        sum += tmp[addY * w + x] - tmp[subY * w + x];
      }
    }
  }

  /* v20 — 동안 보정 버퍼 재사용 풀: v19은 매 프레임 Float32Array 12개(6MB×12)를 새로 할당해 라이브에서 GC가 멈췄다 */
  const youthScratch = { n: 0 };
  function youthBuffers(n) {
    if (youthScratch.n !== n) {
      youthScratch.n = n;
      youthScratch.tmp = new Float32Array(n);
      youthScratch.f = new Float32Array(n);
      youthScratch.p = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
      youthScratch.s = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
      youthScratch.w = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
      youthScratch.sharp = new Float32Array(n);
    }
    return youthScratch;
  }

  /* v20 — 라이브 전용 고속 동안 보정: 피부결 스무딩·광택(저주파)은 절반 해상도에서 블러 → 이중선형 업샘플,
     미세 윤곽 샤픈은 앞단 applyGradeDetail 이 맡는다(라이브 1080×1440에서도 25fps 유지). */
  const youthLiveScratch = { n: 0 };
  function youthLiveBuffers(hn) {
    if (youthLiveScratch.n !== hn) {
      youthLiveScratch.n = hn;
      youthLiveScratch.tmp = new Float32Array(hn);
      youthLiveScratch.p = [new Float32Array(hn), new Float32Array(hn), new Float32Array(hn)];
      youthLiveScratch.s = [new Float32Array(hn), new Float32Array(hn), new Float32Array(hn)];
    }
    return youthLiveScratch;
  }
  function applyYouthLive(img, w, h, t) {
    const d = img.data;
    const hw = (w + 1) >> 1, hh = (h + 1) >> 1, hn = hw * hh;
    const yl = youthLiveBuffers(hn);
    const pR = yl.p[0], pG = yl.p[1], pB = yl.p[2];
    for (let y = 0; y < h; y += 2) {
      const row = (y >> 1) * hw;
      let i = y * w * 4;
      for (let x = 0; x < w; x += 2, i += 8) {
        const j = row + (x >> 1);
        pR[j] = d[i]; pG[j] = d[i + 1]; pB[j] = d[i + 2];
      }
    }
    const rSoft = Math.max(1, Math.round(Math.min(hw, hh) * 0.008));
    const sR = yl.s[0], sG = yl.s[1], sB = yl.s[2];
    const blurInto = (p, r, out) => { boxBlurPlane(p, hw, hh, r, yl.tmp, out); boxBlurPlane(out, hw, hh, r, yl.tmp, out); };
    blurInto(pR, rSoft, sR); blurInto(pG, rSoft, sG); blurInto(pB, rSoft, sB);
    // 화사한 톤업 LUT — 감마 밝기 + 그림자 리프트 + 피치·크림 워밍 (전체 경로와 동일 공식)
    const gam = 1 - 0.18 * t;
    const lift = 0.05 * t;
    const gR = 1 + 0.05 * t, gG = 1 + 0.02 * t, gB = 1 - 0.04 * t;
    const lutR = new Float32Array(256), lutG = new Float32Array(256), lutB = new Float32Array(256);
    for (let v = 0; v < 256; v++) {
      const x = v / 255;
      let y = Math.pow(x, gam);
      y += lift * Math.pow(1 - y, 2.2);
      lutR[v] = clamp(y * gR, 0, 1) * 255;
      lutG[v] = clamp(y * gG, 0, 1) * 255;
      lutB[v] = clamp(y * gB, 0, 1) * 255;
    }
    const glow = t * 0.16;
    for (let y = 0; y < h; y++) {
      const ys = (y >> 1) * hw;   // 절반 해상도 보간 레이어 — 스무딩 성분은 저주파라 최근접 샘플로도 충분히 매끄럽다
      let i = y * w * 4;
      for (let x = 0; x < w; x++, i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const jh = ys + (x >> 1);
        const br = sR[jh], bg = sG[jh], bb = sB[jh];
        const lumO = 0.299 * r + 0.587 * g + 0.114 * b;
        const lumB = 0.299 * br + 0.587 * bg + 0.114 * bb;
        const diff = Math.abs(lumO - lumB);
        const edgeK = 1 / (1 + (diff * diff) / 420);
        const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        const dcb = Math.max(0, Math.abs(cb - 101) - 24);
        const dcr = Math.max(0, Math.abs(cr - 151) - 20);
        const skin = clamp(1 - (dcb + dcr) / 30, 0, 1);
        const sm = t * edgeK * (0.34 + 0.66 * skin) * 0.94;
        const wr = r + (br - r) * sm, wg = g + (bg - g) * sm, wb = b + (bb - b) * sm;
        let rr = lutR[wr < 0 ? 0 : wr > 255 ? 255 : (wr + 0.5) | 0];
        let gg = lutG[wg < 0 ? 0 : wg > 255 ? 255 : (wg + 0.5) | 0];
        let bv = lutB[wb < 0 ? 0 : wb > 255 ? 255 : (wb + 0.5) | 0];
        const qr = br / 255, qg = bg / 255, qb = bb / 255;
        const ar = glow * qr * qr, ag = glow * qg * qg * 0.9, ab = glow * qb * qb * 0.72;
        rr = 255 - (255 - rr) * (1 - ar);
        gg = 255 - (255 - gg) * (1 - ag);
        bv = 255 - (255 - bv) * (1 - ab);
        d[i] = rr < 0 ? 0 : rr > 255 ? 255 : rr;
        d[i + 1] = gg < 0 ? 0 : gg > 255 ? 255 : gg;
        d[i + 2] = bv < 0 ? 0 : bv > 255 ? 255 : bv;
      }
    }
  }

  /* 0% = 원본 그대로 · 값이 올라갈수록 피부결 스무딩(에지 보존) → 화사한 톤업 → 생기 광택 → 미세 윤곽 */
  function applyYouth(ctx2d, w, h) {
    const t = clamp((state.grade.youth || 0) / 100, 0, 1);
    if (t <= 0.001) return;
    const img = ctx2d.getImageData(0, 0, w, h);
    /* v20 — 라이브 뷰파인더에서는 고속 경로(절반 해상도 스무딩 + 업샘플)로 25fps 유지. 저장·편집은 전체 품질 경로 */
    if (state.live) { applyYouthLive(img, w, h, t); ctx2d.putImageData(img, 0, 0); return; }
    const d = img.data;
    const n = w * h;
    const ys = youthBuffers(n);
    const pR = ys.p[0], pG = ys.p[1], pB = ys.p[2];
    for (let i = 0, j = 0; j < n; i += 4, j++) { pR[j] = d[i]; pG[j] = d[i + 1]; pB[j] = d[i + 2]; }
    const tmp = ys.tmp;
    const blurInto = (p, r, out) => {
      boxBlurPlane(p, w, h, r, tmp, out);
      boxBlurPlane(out, w, h, r, tmp, out);
    };
    const rSoft = Math.max(1, Math.round(Math.min(w, h) * 0.008));
    const sR = ys.s[0], sG = ys.s[1], sB = ys.s[2];
    blurInto(pR, rSoft, sR); blurInto(pG, rSoft, sG); blurInto(pB, rSoft, sB);

    // 1) 에지 보존 피부결 스무딩 — 윤곽(눈·머리카락·배경 경계)은 거의 건드리지 않음
    const wR = ys.w[0], wG = ys.w[1], wB = ys.w[2];
    const sharpW = ys.sharp;
    for (let j = 0; j < n; j++) {
      const r = pR[j], g = pG[j], b = pB[j];
      const br = sR[j], bg = sG[j], bb = sB[j];
      const lumO = 0.299 * r + 0.587 * g + 0.114 * b;
      const lumB = 0.299 * br + 0.587 * bg + 0.114 * bb;
      const diff = Math.abs(lumO - lumB);
      const edgeK = 1 / (1 + (diff * diff) / 420);
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
      const dcb = Math.max(0, Math.abs(cb - 101) - 24);
      const dcr = Math.max(0, Math.abs(cr - 151) - 20);
      const skin = clamp(1 - (dcb + dcr) / 30, 0, 1);
      const sm = t * edgeK * (0.34 + 0.66 * skin) * 0.94;
      wR[j] = r + (br - r) * sm;
      wG[j] = g + (bg - g) * sm;
      wB[j] = b + (bb - b) * sm;
      sharpW[j] = t * 0.42 * (1 - 0.6 * skin);
    }

    // 2) 미세 윤곽 선명도 (작은 반경 unsharp mask — 피부는 매끈하게, 눈·머리·옷은 또렷하게)
    const applySharp = (src, wArr) => {
      blurInto(src, 1, ys.f);
      const f = ys.f;
      for (let j = 0; j < n; j++) wArr[j] += (src[j] - f[j]) * sharpW[j];
    };
    applySharp(pR, wR); applySharp(pG, wG); applySharp(pB, wB);

    // 3) 화사한 톤업 LUT — 감마 밝기 + 그림자 리프트 + 피치·크림 워밍
    const gam = 1 - 0.18 * t;
    const lift = 0.05 * t;
    const gR = 1 + 0.05 * t, gG = 1 + 0.02 * t, gB = 1 - 0.04 * t;
    const lutR = new Float32Array(256), lutG = new Float32Array(256), lutB = new Float32Array(256);
    for (let v = 0; v < 256; v++) {
      const x = v / 255;
      let y = Math.pow(x, gam);
      y += lift * Math.pow(1 - y, 2.2);
      lutR[v] = clamp(y * gR, 0, 1) * 255;
      lutG[v] = clamp(y * gG, 0, 1) * 255;
      lutB[v] = clamp(y * gB, 0, 1) * 255;
    }
    const glow = t * 0.16;
    for (let j = 0, i = 0; j < n; j++, i += 4) {
      let r = lutR[wR[j] < 0 ? 0 : wR[j] > 255 ? 255 : Math.round(wR[j])];
      let g = lutG[wG[j] < 0 ? 0 : wG[j] > 255 ? 255 : Math.round(wG[j])];
      let b = lutB[wB[j] < 0 ? 0 : wB[j] > 255 ? 255 : Math.round(wB[j])];
      // 4) 은은한 생기 광택 (밝은 부분이 부드럽게 번지는 스크린 블렌드)
      const br = sR[j] / 255, bg = sG[j] / 255, bb = sB[j] / 255;
      const ar = glow * br * br, ag = glow * bg * bg * 0.9, ab = glow * bb * bb * 0.72;
      r = 255 - (255 - r) * (1 - ar);
      g = 255 - (255 - g) * (1 - ag);
      b = 255 - (255 - b) * (1 - ab);
      d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
    ctx2d.putImageData(img, 0, 0);
  }

  /* ════════════════════════════ 레이아웃 & 캔버스들 ════════════════════════════ */
  function layoutFor(ratio, scale) {
    const [W, H] = BASE_DIMS[ratio] || BASE_DIMS['3:4'];
    if (ratio === 'polaroid') {
      return {
        ratio, scale, W: Math.round(W * scale), H: Math.round(H * scale), polaroid: true,
        px: Math.round(POL_MARGIN * scale), py: Math.round(POL_MARGIN * scale),
        pw: Math.round(POL_PHOTO * scale), ph: Math.round(POL_PHOTO * scale),
      };
    }
    return { ratio, scale, W: Math.round(W * scale), H: Math.round(H * scale), polaroid: false, px: 0, py: 0, pw: Math.round(W * scale), ph: Math.round(H * scale) };
  }

  function makeCanvas() { const c = document.createElement('canvas'); return c; }
  const workCv = makeCanvas();
  const workCtx = workCv.getContext('2d', { willReadFrequently: true });
  const glowCv = makeCanvas();
  const tmpCv = makeCanvas();
  const photoCv = makeCanvas();
  const maskWorkCv = makeCanvas();
  const maskWorkCtx = maskWorkCv.getContext('2d', { willReadFrequently: true });
  function ensureCanvas(cv, w, h) {
    if (cv.width !== w) cv.width = w;
    if (cv.height !== h) cv.height = h;
    return cv;
  }

  // 그레인 노이즈 타일 (한 번 만들어 재사용)
  const noiseTiles = [];
  function makeNoiseTile(seed) {
    const N = 192;
    const c = makeCanvas(); c.width = N; c.height = N;
    const x = c.getContext('2d');
    const img = x.createImageData(N, N);
    const d = img.data;
    let s = seed || 1234567;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < d.length; i += 4) {
      const r = rnd(), g2 = rnd();
      // 살짝 색이 섞인 필름 그레인
      const v = 128 + (r - 0.5) * 190;
      d[i] = clamp(v + (g2 - 0.5) * 26, 0, 255);
      d[i + 1] = clamp(v, 0, 255);
      d[i + 2] = clamp(v - (g2 - 0.5) * 26, 0, 255);
      d[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  for (let i = 0; i < 3; i++) noiseTiles.push(makeNoiseTile(911 + i * 7919));
  let noiseIdx = 0;

  /* ════════════════════════════ 소스 ════════════════════════════ */
  const sampleImgs = SAMPLES.map((s) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = s.src;
    return img;
  });
  let samplesReady = false;

  function getSource() {
    return getRawSource();
  }

  function getRawSource() {
    if (state.live && video.readyState >= 2 && video.videoWidth) {
      return { el: video, w: video.videoWidth, h: video.videoHeight, mirror: state.facing === 'user' };
    }
    const s = state.source;
    if (s.kind === 'sample') {
      const img = sampleImgs[s.index];
      if (img && img.complete && img.naturalWidth) return { el: img, w: img.naturalWidth, h: img.naturalHeight, mirror: false };
      return null;
    }
    if (s.kind === 'album') {
      const img = s.el || s.img;
      const w = s.w || (img && (img.naturalWidth || img.width)) || 0;
      const h = s.h || (img && (img.naturalHeight || img.height)) || 0;
      if (img && w > 0 && h > 0) return { el: img, w, h, mirror: false };
      return null;
    }
    if (s.kind === 'captured' && s.canvas) {
      return { el: s.canvas, w: s.canvas.width, h: s.canvas.height, mirror: false };
    }
    /* v23 — AI 스튜디오 결과를 [사진에 적용]한 캔버스 */
    if (s.kind === 'ai' && s.canvas) {
      return { el: s.canvas, w: s.canvas.width, h: s.canvas.height, mirror: false };
    }
    return null;
  }

  function drawCover(ctx2d, src, dx, dy, dw, dh, mirror) {
    const sw = src.w, sh = src.h;
    const sc = Math.max(dw / sw, dh / sh);
    const cw = dw / sc, ch = dh / sc;
    const sx = (sw - cw) / 2, sy = (sh - ch) / 2;
    ctx2d.save();
    if (mirror) {
      ctx2d.translate(dx + dw, dy);
      ctx2d.scale(-1, 1);
      ctx2d.drawImage(src.el, sx, sy, cw, ch, 0, 0, dw, dh);
    } else {
      ctx2d.drawImage(src.el, sx, sy, cw, ch, dx, dy, dw, dh);
    }
    ctx2d.restore();
  }

  /* ════════════════════════════ 효과 그리기 ════════════════════════════ */
  /* v20 — 번짐(bloom): 저주파 효과라 절반 해상도에서 블러한 뒤 고화질 업스케일 → 고해상도 라이브에서도 가볍고
     원본 디테일은 건드리지 않는다. 합성 가중치도 낮춰(0.92→0.62) 뿌연 베일 없이 깔끔하게. */
  function drawBloom(ctx2d, work, L) {
    const alpha = pipe.bloom / 100;
    if (alpha <= 0.001) return;
    const gw = Math.max(8, Math.round(L.pw / 2)), gh = Math.max(8, Math.round(L.ph / 2));
    const g = ensureCanvas(glowCv, gw, gh);
    const gx = g.getContext('2d');
    gx.setTransform(1, 0, 0, 1, 0, 0);
    gx.globalCompositeOperation = 'source-over';
    gx.globalAlpha = 1;
    gx.clearRect(0, 0, gw, gh);
    const blurPx = Math.max(1.2, gw * 0.016);
    if (typeof gx.filter === 'string') {
      gx.imageSmoothingEnabled = true; gx.imageSmoothingQuality = 'high';
      gx.filter = `blur(${blurPx}px) brightness(1.18) contrast(1.45) saturate(1.12)`;
      gx.drawImage(work, 0, 0, gw, gh);
      gx.filter = 'none';
    } else {
      // canvas filter 미지원 브라우저: 축소→확대로 부드러운 블러
      const sw = Math.max(8, Math.round(gw / 9)), sh = Math.max(8, Math.round(gh / 9));
      const small = ensureCanvas(tmpCv, sw, sh);
      const sx = small.getContext('2d');
      sx.clearRect(0, 0, sw, sh);
      sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = 'high';
      sx.drawImage(work, 0, 0, sw, sh);
      // 하이라이트 강조: 작은 이미지를 두 번 그려 밝은 부분을 살림
      gx.imageSmoothingEnabled = true; gx.imageSmoothingQuality = 'high';
      gx.drawImage(small, 0, 0, gw, gh);
      gx.globalCompositeOperation = 'lighter';
      gx.globalAlpha = 0.32;
      gx.drawImage(small, 0, 0, gw, gh);
      gx.globalCompositeOperation = 'source-over';
      gx.globalAlpha = 1;
    }
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(L.px, L.py, L.pw, L.ph);
    ctx2d.clip();
    ctx2d.imageSmoothingEnabled = true; ctx2d.imageSmoothingQuality = 'high';
    ctx2d.globalCompositeOperation = 'screen';
    ctx2d.globalAlpha = alpha * 0.62;
    ctx2d.drawImage(g, L.px, L.py, L.pw, L.ph);
    ctx2d.restore();
  }

  function drawLeak(ctx2d, L) {
    const side = pipe.leakSide;
    if (!side || side === 'none') return;
    const x = L.px, y = L.py, W = L.pw, H = L.ph;
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(x, y, W, H);
    ctx2d.clip();
    ctx2d.globalCompositeOperation = 'screen';
    ctx2d.globalAlpha = 0.62;   // v20 — 빛샘을 깔끔하게(은은한 빛번짐은 유지, 화면을 뿌옇게 덮지 않도록)

    if (side === 'top') {
      // 상단에서 쏟아지는 따뜻한 빛기둥 + 좌우 색 번짐
      const g1 = ctx2d.createLinearGradient(x + W * 0.28, y, x + W * 0.62, y + H * 0.78);
      g1.addColorStop(0, 'rgba(255,226,170,0.95)');
      g1.addColorStop(0.22, 'rgba(255,160,70,0.64)');
      g1.addColorStop(0.58, 'rgba(255,84,88,0.24)');
      g1.addColorStop(1, 'rgba(255,84,88,0)');
      ctx2d.fillStyle = g1;
      ctx2d.fillRect(x, y, W, H);
      const g2 = ctx2d.createRadialGradient(x + W * 0.3, y, 0, x + W * 0.3, y, W * 0.72);
      g2.addColorStop(0, 'rgba(255,246,214,0.95)');
      g2.addColorStop(0.32, 'rgba(255,176,96,0.6)');
      g2.addColorStop(0.68, 'rgba(255,100,40,0.2)');
      g2.addColorStop(1, 'rgba(255,100,40,0)');
      ctx2d.fillStyle = g2;
      ctx2d.fillRect(x, y, W, H);
      const g3 = ctx2d.createRadialGradient(x + W * 0.78, y + H * 0.04, 0, x + W * 0.78, y + H * 0.04, W * 0.52);
      g3.addColorStop(0, 'rgba(255,210,170,0.72)');
      g3.addColorStop(0.45, 'rgba(255,120,110,0.3)');
      g3.addColorStop(1, 'rgba(255,90,90,0)');
      ctx2d.fillStyle = g3;
      ctx2d.fillRect(x, y, W, H);
    } else if (side === 'diag') {
      // 대각선 빛줄기 — 모서리에서 대각선으로 가로지르는 오렌지·마젠타
      const g1 = ctx2d.createLinearGradient(x, y, x + W, y + H);
      g1.addColorStop(0, 'rgba(255,236,190,0.95)');
      g1.addColorStop(0.2, 'rgba(255,150,64,0.66)');
      g1.addColorStop(0.48, 'rgba(255,86,96,0.26)');
      g1.addColorStop(0.7, 'rgba(255,90,150,0.14)');
      g1.addColorStop(1, 'rgba(255,90,150,0)');
      ctx2d.fillStyle = g1;
      ctx2d.beginPath();
      ctx2d.moveTo(x, y); ctx2d.lineTo(x + W * 0.56, y); ctx2d.lineTo(x + W, y + H * 0.62); ctx2d.lineTo(x + W, y + H); ctx2d.lineTo(x + W * 0.42, y + H); ctx2d.lineTo(x, y + H * 0.4);
      ctx2d.closePath(); ctx2d.fill();
      const g2 = ctx2d.createRadialGradient(x, y, 0, x, y, W * 0.7);
      g2.addColorStop(0, 'rgba(255,248,220,0.95)');
      g2.addColorStop(0.32, 'rgba(255,176,90,0.6)');
      g2.addColorStop(0.7, 'rgba(255,100,60,0.18)');
      g2.addColorStop(1, 'rgba(255,100,60,0)');
      ctx2d.fillStyle = g2;
      ctx2d.fillRect(x, y, W, H);
      const g3 = ctx2d.createRadialGradient(x + W, y + H, 0, x + W, y + H, W * 0.5);
      g3.addColorStop(0, 'rgba(255,150,200,0.6)');
      g3.addColorStop(0.5, 'rgba(255,90,140,0.22)');
      g3.addColorStop(1, 'rgba(255,90,140,0)');
      ctx2d.fillStyle = g3;
      ctx2d.fillRect(x, y, W, H);
    } else {
      const left = side === 'left';
      // 1) 벽에서 번져 드는 따뜻한 빛의 띠
      const g1 = ctx2d.createLinearGradient(left ? x : x + W, y + H * 0.12, left ? x + W * 0.8 : x + W * 0.2, y + H * 0.46);
      g1.addColorStop(0, 'rgba(255,214,150,0.92)');
      g1.addColorStop(0.26, 'rgba(255,132,52,0.62)');
      g1.addColorStop(0.6, 'rgba(255,64,74,0.22)');
      g1.addColorStop(1, 'rgba(255,64,74,0)');
      ctx2d.fillStyle = g1;
      ctx2d.fillRect(x, y, W, H);

      // 2) 뜨거운 빛덩어리 (위쪽)
      const cx = left ? x + W * 0.02 : x + W * 0.98;
      const cy = y + H * 0.24;
      const g2 = ctx2d.createRadialGradient(cx, cy, 0, cx, cy, W * 0.62);
      g2.addColorStop(0, 'rgba(255,244,214,0.95)');
      g2.addColorStop(0.3, 'rgba(255,170,90,0.62)');
      g2.addColorStop(0.66, 'rgba(255,100,40,0.18)');
      g2.addColorStop(1, 'rgba(255,100,40,0)');
      ctx2d.fillStyle = g2;
      ctx2d.fillRect(x, y, W, H);

      // 3) 아래쪽 붉은 새어나옴
      const cy2 = y + H * 0.8;
      const g3 = ctx2d.createRadialGradient(cx, cy2, 0, cx, cy2, W * 0.46);
      g3.addColorStop(0, 'rgba(255,120,140,0.55)');
      g3.addColorStop(0.5, 'rgba(255,80,90,0.2)');
      g3.addColorStop(1, 'rgba(255,80,90,0)');
      ctx2d.fillStyle = g3;
      ctx2d.fillRect(x, y, W, H);
    }

    ctx2d.restore();
  }

  /* ── 할레이션: 밝은 하이라이트 주변이 붉은빛·주황빛으로 은은하게 번지는 필름 효과 ── */
  function drawHalation(ctx2d, work, L) {
    const alpha = pipe.halation / 100;
    if (alpha <= 0.001) return;
    const gw = Math.max(8, Math.round(L.pw / 2)), gh = Math.max(8, Math.round(L.ph / 2));
    const g = ensureCanvas(glowCv, gw, gh);
    const gx = g.getContext('2d');
    gx.setTransform(1, 0, 0, 1, 0, 0);
    gx.globalCompositeOperation = 'source-over';
    gx.globalAlpha = 1;
    gx.clearRect(0, 0, gw, gh);
    const hasFilter = typeof gx.filter === 'string';
    const blurPx = Math.max(2.0, gw * 0.026);
    if (hasFilter) {
      // 하이라이트만 추려내(대비↑·밝기↓) 넓게 블러 → 붉은 주황으로 물들인 뒤 screen 합성
      gx.imageSmoothingEnabled = true; gx.imageSmoothingQuality = 'high';
      gx.filter = `blur(${blurPx}px) brightness(0.86) contrast(2.7) saturate(0)`;
      gx.drawImage(work, 0, 0, gw, gh);
      gx.filter = 'none';
      gx.globalCompositeOperation = 'multiply';
      gx.fillStyle = 'rgb(255,96,48)';
      gx.fillRect(0, 0, gw, gh);
      gx.globalCompositeOperation = 'source-over';
    } else {
      // canvas filter 미지원 브라우저: 축소→확대 블러에 하이라이트 강조
      const sw = Math.max(8, Math.round(gw / 8)), sh = Math.max(8, Math.round(gh / 8));
      const small = ensureCanvas(tmpCv, sw, sh);
      const sx = small.getContext('2d');
      sx.clearRect(0, 0, sw, sh);
      sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = 'high';
      sx.drawImage(work, 0, 0, sw, sh);
      gx.imageSmoothingEnabled = true; gx.imageSmoothingQuality = 'high';
      gx.filter = 'none';
      gx.drawImage(small, 0, 0, gw, gh);
      gx.globalCompositeOperation = 'multiply';
      gx.fillStyle = 'rgb(255,110,60)';
      gx.fillRect(0, 0, gw, gh);
      gx.globalCompositeOperation = 'source-over';
    }
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(L.px, L.py, L.pw, L.ph);
    ctx2d.clip();
    ctx2d.imageSmoothingEnabled = true; ctx2d.imageSmoothingQuality = 'high';
    ctx2d.globalCompositeOperation = 'screen';
    ctx2d.globalAlpha = Math.min(0.62, alpha * 0.58);
    ctx2d.drawImage(g, L.px, L.py, L.pw, L.ph);
    ctx2d.restore();
  }

  function drawVignette(ctx2d, L) {
    const a = pipe.vignette / 100;
    if (a <= 0.001) return;
    const cx = L.px + L.pw / 2, cy = L.py + L.ph / 2;
    const rMax = Math.hypot(L.pw, L.ph) / 2;
    const g = ctx2d.createRadialGradient(cx, cy, rMax * 0.36, cx, cy, rMax * 1.02);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.55, `rgba(0,0,0,${(0.2 * a).toFixed(3)})`);
    g.addColorStop(0.85, `rgba(0,0,0,${(0.62 * a).toFixed(3)})`);
    g.addColorStop(1, `rgba(0,0,0,${(0.9 * a).toFixed(3)})`);
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(L.px, L.py, L.pw, L.ph);
    ctx2d.clip();
    ctx2d.fillStyle = g;
    ctx2d.fillRect(L.px, L.py, L.pw, L.ph);
    ctx2d.restore();
  }

  /* 필름 그레인 — 처음 버전(v1~v5)의 부드러운 오버레이 노이즈 패턴.
     캔버스 픽셀 기준 1:1이라 미리보기와 저장본의 입자 비율이 같다. */
  function drawGrain(ctx2d, L) {
    const a = pipe.grain / 100;
    if (a <= 0.001) return;
    const pat = ctx2d.createPattern(noiseTiles[noiseIdx % noiseTiles.length], 'repeat');
    if (!pat) return;
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(L.px, L.py, L.pw, L.ph);
    ctx2d.clip();
    const ox = (noiseIdx * 37) % 192, oy = (noiseIdx * 59) % 192;
    ctx2d.translate(L.px - ox, L.py - oy);
    ctx2d.globalCompositeOperation = 'overlay';
    /* v21 — 필름 그레인도 아주 곱고 깨끗한 미세 질감만(0.42→0.18). 아트 모드 10종은 grain=0 이라 이 함수가 아예 그리지 않는다. */
    ctx2d.globalAlpha = a * GRAIN_CLEAN;
    ctx2d.fillStyle = pat;
    ctx2d.fillRect(0, 0, L.pw + 192, L.ph + 192);
    ctx2d.restore();
  }

  /* ════════════════════════════ 🎨 환경별 아트 모드 오버레이 (회화풍 소프트 레이어) ════════════════════════════
     · 날카로운 선·스티커 금지 — 전부 반투명 레디얼 그라데이션과 넓은 브러시 번짐(수채화·인상파 느낌)으로만 그린다.
     · snow/rain 은 조절 슬라이더 값(0~100%)에 밀도·크기·투명도가 연동되고, 저장 캔버스에도 같은 함수가 그려진다. */
  function artSoftBlob(ctx2d, x, y, r, rgb, a) {
    if (!(a > 0.001) || !(r > 0.2)) return;
    const g = ctx2d.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a.toFixed(3)})`);
    g.addColorStop(0.45, `rgba(${rgb},${(a * 0.55).toFixed(3)})`);
    g.addColorStop(0.78, `rgba(${rgb},${(a * 0.16).toFixed(3)})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx2d.fillStyle = g;
    ctx2d.beginPath();
    ctx2d.arc(x, y, r, 0, Math.PI * 2);
    ctx2d.fill();
  }

  /* v20 — 오버레이 캐시: 눈·비·햇살·노을 레이어는 (아트·세기·크기)가 같으면 매 프레임 다시 그릴 필요가 없다.
     한 번 그려 오프스크린 캔버스에 올려 두고 매 프레임 drawImage(블릿)만 한다 — 라이브 25fps 에서 고해상도라도 빠르게. */
  const sceneArtCache = { key: '', canvas: null };
  function drawSceneArt(ctx2d, L) {
    const m = currentArt();
    if (!m || !m.overlay || state.compare) return;
    const mood = artMoodValue() / 100;
    const moodKey = (m.overlay === 'snow' || m.overlay === 'rain') ? Math.round(mood * 100) : 0;
    const key = `${LIVE_CRISP_TUNE}|${m.id}|${m.overlay}|${moodKey}|${L.W}x${L.H}`;
    if (sceneArtCache.key !== key || !sceneArtCache.canvas) {
      const cv = sceneArtCache.canvas || makeCanvas();
      cv.width = L.W; cv.height = L.H;
      const cx = cv.getContext('2d');
      cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.globalAlpha = 1;
      cx.globalCompositeOperation = 'source-over';
      cx.clearRect(0, 0, L.W, L.H);
      if (m.overlay === 'snow') drawSnowArt(cx, L, mood);
      else if (m.overlay === 'rain') drawRainArt(cx, L, mood);
      else if (m.overlay === 'sunny') drawSunnyArt(cx, L);
      else if (m.overlay === 'glow') drawGlowArt(cx, L);
      sceneArtCache.canvas = cv;
      sceneArtCache.key = key;
    }
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(L.px, L.py, L.pw, L.ph);
    ctx2d.clip();
    ctx2d.drawImage(sceneArtCache.canvas, 0, 0);
    ctx2d.restore();
  }

  /* ❄️ 눈 감성 — 수채화 같은 차가운 숨결 + 깊이감 있는 눈송이 보케 (0%=거의 없음 · 45%=은은하게 예쁘게 · 100%=몽환 폭설) */
  function drawSnowArt(ctx2d, L, mood) {
    const W = L.W, H = L.H, k = W / 1080;
    const m = clamp(mood, 0, 1);
    if (m <= 0.02) return;
    const rnd = prng(20261224);
    // 1) 차가운 아이스블루 수채화 번짐 — v20: 배경이 뿌옇게 덮이지 않도록 아주 옅게(0.19→0.06)
    const wash = ctx2d.createLinearGradient(0, 0, 0, H);
    wash.addColorStop(0, `rgba(186,222,255,${(0.06 * m).toFixed(3)})`);
    wash.addColorStop(0.42, `rgba(214,234,255,${(0.015 * m).toFixed(3)})`);
    wash.addColorStop(1, `rgba(244,240,232,${(0.04 * m).toFixed(3)})`);
    ctx2d.fillStyle = wash;
    ctx2d.fillRect(0, 0, W, H);
    // 2) 큰 수채화 얼룩 (물감이 스민 듯 부드러운 원형 워시)
    for (let i = 0; i < 5; i++) {
      artSoftBlob(ctx2d, rnd() * W, rnd() * H, (150 + rnd() * 190) * k, i % 2 ? '226,240,255' : '255,247,235', 0.035 * m);
    }
    // 3) 뒤쪽 작은 눈송이 — 가늘고 고운 점
    const farN = Math.round(34 + 84 * m);
    for (let i = 0; i < farN; i++) {
      artSoftBlob(ctx2d, rnd() * W, rnd() * H, (2.4 + rnd() * 3.6) * k, '255,255,255', (0.28 + rnd() * 0.32) * (0.5 + 0.5 * m));
    }
    // 4) 중간 눈송이 — 보케와 잘은 플레이크 섞임
    const midN = Math.round(14 + 32 * m);
    for (let i = 0; i < midN; i++) {
      artSoftBlob(ctx2d, rnd() * W, rnd() * H, (6.5 + rnd() * 11.5) * k, '252,253,255', (0.34 + rnd() * 0.34) * (0.45 + 0.55 * m));
    }
    // 5) 앞쪽 큰 눈송이 — 초점 나간 듯 부드러운 원형 보케 (가장자리가 번지게 두 겹으로) — v20: 배경 가림 최소화
    const nearN = Math.round(5 + 12 * m);
    for (let i = 0; i < nearN; i++) {
      const x = rnd() * W, y = rnd() * H, r = (22 + rnd() * 42) * k;
      artSoftBlob(ctx2d, x, y, r * 1.5, '235,245,255', 0.06 * (0.35 + 0.65 * m));
      artSoftBlob(ctx2d, x, y, r, '255,255,255', (0.2 + rnd() * 0.14) * (0.45 + 0.55 * m));
    }
  }

  /* 🌧 비 감성 — 젖은 유리창 같은 청회색 틸 워시 + 사선 빗줄기 + 물방울 하이라이트 + 젖은 빛번짐 (0%=거의 없음) */
  function drawRainArt(ctx2d, L, mood) {
    const W = L.W, H = L.H, k = W / 1080;
    const m = clamp(mood, 0, 1);
    if (m <= 0.02) return;
    const rnd = prng(77123);
    // 1) 청회색 틸 워시 — v20: 사진을 덮는 안개를 대폭 낮춰 배경 디테일을 선명하게 유지
    const wash = ctx2d.createLinearGradient(0, 0, 0, H);
    wash.addColorStop(0, `rgba(116,158,184,${(0.06 * m).toFixed(3)})`);
    wash.addColorStop(0.5, `rgba(120,160,185,${(0.015 * m).toFixed(3)})`);
    wash.addColorStop(1, `rgba(56,86,108,${(0.08 * m).toFixed(3)})`);
    ctx2d.fillStyle = wash;
    ctx2d.fillRect(0, 0, W, H);
    // 2) 젖은 네온 빛번짐 — 아래쪽에 흐릿하게 번지는 마젠타·시안 반사 (회화적)
    const glows = [['255,128,172', 0.2, 0.11], ['116,202,236', 0.62, 0.12], ['255,200,140', 0.42, 0.08]];
    glows.forEach((gg) => {
      const cx = (gg[1] + (rnd() - 0.5) * 0.14) * W;
      const cy = (0.84 + rnd() * 0.12) * H;
      artSoftBlob(ctx2d, cx, cy, (260 + rnd() * 160) * k, gg[0], gg[2] * m);
    });
    // 3) 유리창 물방울 하이라이트 — 작고 둥근 방울 (가장자리 부드럽게, 안쪽에 작은 빛점)
    const dropN = Math.round(12 + 46 * m);
    for (let i = 0; i < dropN; i++) {
      const x = rnd() * W, y = rnd() * H * 0.92;
      const r = (2.6 + rnd() * 5.4) * k;
      const dg = ctx2d.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r * 1.5);
      dg.addColorStop(0, `rgba(240,250,255,${(0.42 * (0.5 + 0.5 * m)).toFixed(3)})`);
      dg.addColorStop(0.55, `rgba(200,228,244,${(0.18 * (0.5 + 0.5 * m)).toFixed(3)})`);
      dg.addColorStop(1, 'rgba(200,228,244,0)');
      ctx2d.fillStyle = dg;
      ctx2d.beginPath();
      ctx2d.ellipse(x, y, r * 0.74, r * 1.12, 0, 0, Math.PI * 2);
      ctx2d.fill();
      artSoftBlob(ctx2d, x - r * 0.28, y - r * 0.42, r * 0.55, '255,255,255', 0.4 * (0.5 + 0.5 * m));
      // 살짝 흘러내린 자국 (부드러운 그라데이션 타원)
      const len = r * (1.4 + rnd() * 2.6);
      const tg = ctx2d.createLinearGradient(x, y, x, y + len);
      tg.addColorStop(0, `rgba(230,244,252,${(0.14 * (0.4 + 0.6 * m)).toFixed(3)})`);
      tg.addColorStop(1, 'rgba(230,244,252,0)');
      ctx2d.fillStyle = tg;
      ctx2d.beginPath();
      ctx2d.ellipse(x, y + len * 0.5, r * 0.34, len * 0.5, 0, 0, Math.PI * 2);
      ctx2d.fill();
    }
    // 4) 사선 빗줄기 — 굵고 투명한 3겹 패스로 부드럽게 번지게 (날카로운 선 금지)
    const streaks = Math.round(8 + 20 * m);
    ctx2d.lineCap = 'round';
    for (let i = 0; i < streaks; i++) {
      const x = rnd() * W * 1.1, y = rnd() * H * 0.75;
      const len = (90 + rnd() * 190) * k;
      const dx = -len * 0.26;
      [2.4, 1.5, 0.8].forEach((wk, j) => {
        const sg = ctx2d.createLinearGradient(x, y, x + dx, y + len);
        const a = (0.09 + 0.08 * m) * (j === 0 ? 0.8 : j === 1 ? 1 : 1.1);
        sg.addColorStop(0, 'rgba(226,242,252,0)');
        sg.addColorStop(0.25, `rgba(226,242,252,${a.toFixed(3)})`);
        sg.addColorStop(1, 'rgba(226,242,252,0)');
        ctx2d.strokeStyle = sg;
        ctx2d.lineWidth = wk * (8 + 6 * m) * k;
        ctx2d.beginPath();
        ctx2d.moveTo(x, y);
        ctx2d.lineTo(x + dx, y + len);
        ctx2d.stroke();
      });
    }
    // 5) 은은한 소프트 비네트 (유리 너머로 본 느낌) — v20: 가장자리만 살짝
    const vg = ctx2d.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.32, W / 2, H * 0.5, Math.hypot(W, H) * 0.62);
    vg.addColorStop(0, 'rgba(8,16,24,0)');
    vg.addColorStop(0.7, `rgba(8,16,24,${(0.1 * m).toFixed(3)})`);
    vg.addColorStop(1, `rgba(8,16,24,${(0.26 * m).toFixed(3)})`);
    ctx2d.fillStyle = vg;
    ctx2d.fillRect(0, 0, W, H);
  }

  /* ☀️ 맑은 날 — 따뜻한 햇살 워시 + 초점 나간 렌즈 플레어 (부드러운 원형 번짐) */
  function drawSunnyArt(ctx2d, L) {
    const W = L.W, H = L.H, k = W / 1080;
    const cx = W * 0.82, cy = H * 0.14;
    /* v20 — 햇살 워시·플레어를 절제해 사진이 뿌옇게 뜨지 않고 쨍하게 */
    const rg = ctx2d.createRadialGradient(cx, cy, 0, cx, cy, W * 1.05);
    rg.addColorStop(0, 'rgba(255,246,220,0.18)');
    rg.addColorStop(0.3, 'rgba(255,228,176,0.08)');
    rg.addColorStop(0.62, 'rgba(210,236,255,0.03)');
    rg.addColorStop(1, 'rgba(255,224,170,0)');
    ctx2d.fillStyle = rg;
    ctx2d.fillRect(0, 0, W, H);
    const dx = W * 0.5 - cx, dy = H * 0.5 - cy;
    const flares = [[0.5, 44, '255,238,200', 0.11], [0.78, 26, '255,214,168', 0.09], [1.06, 58, '196,228,255', 0.07], [1.3, 30, '255,242,214', 0.08]];
    flares.forEach((f) => {
      const fx = cx + dx * (0.5 + f[0] * 0.9), fy = cy + dy * (0.5 + f[0] * 0.9);
      artSoftBlob(ctx2d, fx, fy, f[1] * k * 2.4, f[2], f[3]);
    });
    artSoftBlob(ctx2d, W * 0.2, H * 0.1, W * 0.5, '196,232,255', 0.06);
    artSoftBlob(ctx2d, W * 0.5, H * 0.98, W * 0.6, '255,228,186', 0.05);
  }

  /* 🌅 노을 — 골든아워 피치·앰버 수채화 워시 + 몽환 글로우 */
  function drawGlowArt(ctx2d, L) {
    const W = L.W, H = L.H;
    /* v20 — 골든아워 워시를 절제해 노을 색은 살리되 사진은 맑고 또렷하게 */
    const lg = ctx2d.createLinearGradient(0, 0, W, H);
    lg.addColorStop(0, 'rgba(255,224,170,0.07)');
    lg.addColorStop(0.5, 'rgba(255,186,150,0.02)');
    lg.addColorStop(1, 'rgba(255,150,120,0.06)');
    ctx2d.fillStyle = lg;
    ctx2d.fillRect(0, 0, W, H);
    artSoftBlob(ctx2d, W * 0.72, H * 0.24, W * 0.62, '255,206,150', 0.10);
    artSoftBlob(ctx2d, W * 0.3, H * 0.78, W * 0.55, '255,170,150', 0.06);
    artSoftBlob(ctx2d, W * 0.5, H * 0.48, W * 0.3, '255,236,200', 0.04);
  }

  /* ── 날짜 스탬프 (오렌지 7세그먼트 LCD) ── */
  const SEG_MAP = {
    '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc',
    '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg',
  };
  function stampText(sel) {
    if (sel === 'off') return null;
    if (sel === '98') return "'98 12 19";
    if (sel === '26') return "'26 12 19";
    const d = new Date();
    return `'${String(d.getFullYear()).slice(-2)} ${pad2(d.getMonth() + 1)} ${pad2(d.getDate())}`;
  }
  function todayStampString() {
    const d = new Date();
    return `'${String(d.getFullYear()).slice(-2)} ${pad2(d.getMonth() + 1)} ${pad2(d.getDate())}`;
  }

  function drawSevenSegDigit(ctx2d, digit, x, y, w, h, th, color) {
    const segs = SEG_MAP[digit];
    if (!segs) return;
    const p = th * 0.5;      // 모서리 여백
    const midY = y + h / 2;
    const seg = (name) => {
      if (segs.indexOf(name) === -1) return;
      ctx2d.beginPath();
      if (name === 'a') { ctx2d.moveTo(x + p + th * 0.35, y + th * 0.5); ctx2d.lineTo(x + w - p - th * 0.35, y + th * 0.5); }
      else if (name === 'g') { ctx2d.moveTo(x + p + th * 0.35, midY); ctx2d.lineTo(x + w - p - th * 0.35, midY); }
      else if (name === 'd') { ctx2d.moveTo(x + p + th * 0.35, y + h - th * 0.5); ctx2d.lineTo(x + w - p - th * 0.35, y + h - th * 0.5); }
      else if (name === 'f') { ctx2d.moveTo(x + th * 0.5, y + p + th * 0.35); ctx2d.lineTo(x + th * 0.5, midY - p - th * 0.35); }
      else if (name === 'b') { ctx2d.moveTo(x + w - th * 0.5, y + p + th * 0.35); ctx2d.lineTo(x + w - th * 0.5, midY - p - th * 0.35); }
      else if (name === 'e') { ctx2d.moveTo(x + th * 0.5, midY + p + th * 0.35); ctx2d.lineTo(x + th * 0.5, y + h - p - th * 0.35); }
      else if (name === 'c') { ctx2d.moveTo(x + w - th * 0.5, midY + p + th * 0.35); ctx2d.lineTo(x + w - th * 0.5, y + h - p - th * 0.35); }
      ctx2d.strokeStyle = color;
      ctx2d.lineWidth = th;
      ctx2d.lineCap = 'round';
      ctx2d.stroke();
    };
    ['a', 'b', 'c', 'd', 'e', 'f', 'g'].forEach(seg);
  }

  function drawStamp(ctx2d, L) {
    const str = stampText(state.stamp);
    if (!str) return;
    const h = L.pw * 0.044;
    const w = h * 0.55;
    const th = h * 0.125;
    const gap = h * 0.17;
    const space = h * 0.5;
    const primeW = h * 0.2;

    const walk = (draw) => {
      let cx = 0;
      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        if (ch === "'") {
          if (draw) {
            const px = cx, py = 0;
            ctx2d.beginPath();
            ctx2d.moveTo(px + primeW * 0.55, py + h * 0.02);
            ctx2d.lineTo(px + primeW * 1.05, py + h * 0.02);
            ctx2d.lineTo(px + primeW * 0.5, py + h * 0.32);
            ctx2d.lineTo(px + primeW * 0.05, py + h * 0.32);
            ctx2d.closePath();
            ctx2d.fillStyle = ctx2d.strokeStyle;
            ctx2d.fill();
          }
          cx += primeW + gap * 0.3;
        } else if (ch === ' ') {
          cx += space;
        } else {
          if (draw) drawSevenSegDigit(ctx2d, ch, cx, 0, w, h, th, ctx2d.strokeStyle);
          cx += w + gap;
        }
      }
      return cx - gap;
    };

    const totalW = walk(false);
    const right = L.px + L.pw - L.pw * 0.055;
    const bottom = L.py + L.ph - L.ph * 0.05;
    const startX = right - totalW;
    const startY = bottom - h;

    ctx2d.save();
    ctx2d.translate(startX, startY);
    ctx2d.strokeStyle = '#FF8B2C';
    ctx2d.fillStyle = '#FF8B2C';
    ctx2d.globalAlpha = 0.95;
    ctx2d.shadowColor = 'rgba(255,104,20,0.85)';
    ctx2d.shadowBlur = Math.max(2, h * 0.38);
    ctx2d.lineJoin = 'round';
    walk(true);
    ctx2d.restore();
  }

  /* ── 폴라로이드 종이 & 손글씨 메모 ── */
  function drawPolaroidPaper(ctx2d, L) {
    const g = ctx2d.createLinearGradient(0, 0, L.W, L.H);
    g.addColorStop(0, '#FAF6EE');
    g.addColorStop(0.55, '#F4EFE4');
    g.addColorStop(1, '#EBE5D8');
    ctx2d.fillStyle = g;
    ctx2d.fillRect(0, 0, L.W, L.H);
    // 가장자리 살짝 그을린 종이 느낌
    const v = ctx2d.createRadialGradient(L.W / 2, L.H * 0.42, L.W * 0.32, L.W / 2, L.H * 0.45, L.W * 0.85);
    v.addColorStop(0, 'rgba(120,95,60,0)');
    v.addColorStop(1, 'rgba(120,95,60,0.10)');
    ctx2d.fillStyle = v;
    ctx2d.fillRect(0, 0, L.W, L.H);
    // 사진 자리 그림자
    ctx2d.save();
    ctx2d.shadowColor = 'rgba(70,52,32,0.34)';
    ctx2d.shadowBlur = Math.max(4, 16 * L.scale);
    ctx2d.shadowOffsetY = Math.max(1, 4 * L.scale);
    ctx2d.fillStyle = '#201d19';
    ctx2d.fillRect(L.px, L.py, L.pw, L.ph);
    ctx2d.restore();
  }

  function drawPolaroidMemo(ctx2d, L) {
    const text = (state.memo || '').trim();
    if (!text) return;
    const maxW = L.W - 112 * L.scale;
    let fs = Math.round(70 * L.scale);
    let font = `700 ${fs}px Gaegu, "Nanum Pen Script", "Comic Sans MS", cursive, sans-serif`;
    ctx2d.save();
    ctx2d.textAlign = 'center';
    ctx2d.textBaseline = 'middle';
    ctx2d.fillStyle = '#2e2a25';
    ctx2d.font = font;
    let mw = ctx2d.measureText(text).width;
    while (mw > maxW && fs > 22 * L.scale) {
      fs -= 1;
      font = `700 ${fs}px Gaegu, "Nanum Pen Script", "Comic Sans MS", cursive, sans-serif`;
      ctx2d.font = font;
      mw = ctx2d.measureText(text).width;
    }
    const cx = L.W / 2;
    const cy = L.py + L.ph + (L.H - L.py - L.ph) * 0.54;
    ctx2d.fillText(text, cx, cy);
    ctx2d.restore();
  }

  /* ════════════════════════════ 에디션 프레임 공통 도우미 ════════════════════════════ */
  function prng(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function rgba(hex, a) { const c = hexToRgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
  function serifFont(weight, size) { return `${weight} ${Math.max(6, size)}px "Nanum Myeongjo","Noto Serif KR",Batang,"AppleMyungjo",Georgia,serif`; }
  function sansFont(weight, size) { return `${weight} ${Math.max(6, size)}px Pretendard,"Pretendard Variable","Noto Sans KR",sans-serif`; }
  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y); ctx.arcTo(x + w, y, x + w, y + rr, rr);
    ctx.lineTo(x + w, y + h - rr); ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    ctx.lineTo(x + rr, y + h); ctx.arcTo(x, y + h, x, y + h - rr, rr);
    ctx.lineTo(x, y + rr); ctx.arcTo(x, y, x + rr, y, rr);
    ctx.closePath();
  }
  function wrapLines(ctx, text, maxW) {
    const lines = [];
    const paras = String(text == null ? '' : text).split(/\n/);
    for (const para of paras) {
      const words = para.split(/\s+/).filter(Boolean);
      let cur = '';
      for (const w of words) {
        const test = cur ? cur + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW) { cur = test; continue; }
        if (cur) { lines.push(cur); cur = ''; }
        if (ctx.measureText(w).width <= maxW) { cur = w; continue; }
        let chunk = '';
        for (const ch of w) {
          if (chunk && ctx.measureText(chunk + ch).width > maxW) { lines.push(chunk); chunk = ch; }
          else chunk += ch;
        }
        cur = chunk;
      }
      if (cur) lines.push(cur);
    }
    return lines.length ? lines : [''];
  }
  function fitWrapped(ctx, text, maxW, maxLines, maxSize, minSize, fontFn) {
    let size = maxSize;
    while (size > minSize) {
      ctx.font = fontFn(size);
      const lines = wrapLines(ctx, text, maxW);
      if (lines.length <= maxLines) return { size, lines };
      size -= Math.max(1, size * 0.06);
    }
    ctx.font = fontFn(minSize);
    return { size: minSize, lines: wrapLines(ctx, text, maxW).slice(0, maxLines) };
  }
  function fitOneLine(ctx, text, maxW, maxSize, minSize, fontFn) {
    let size = maxSize;
    ctx.font = fontFn(size);
    while (ctx.measureText(text).width > maxW && size > minSize) {
      size -= Math.max(0.5, size * 0.05);
      ctx.font = fontFn(size);
    }
    return size;
  }
  function drawTracked(ctx, text, cx, y, tracking, align) {
    const chars = Array.from(String(text));
    const ws = chars.map((ch) => ctx.measureText(ch).width);
    let total = ws.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
    let x = align === 'left' ? cx : align === 'right' ? cx - total : cx - total / 2;
    const prevAlign = ctx.textAlign;
    ctx.textAlign = 'left';
    chars.forEach((ch, i) => { ctx.fillText(ch, x, y); x += ws[i] + tracking; });
    ctx.textAlign = prevAlign;
    return total;
  }
  function drawCoverBias(ctx, src, dx, dy, dw, dh, biasY) {
    const sw = src.w, sh = src.h;
    const sc = Math.max(dw / sw, dh / sh);
    const cw = dw / sc, ch = dh / sc;
    const sx = (sw - cw) / 2;
    const sy = clamp((sh - ch) * (biasY == null ? 0.42 : biasY), 0, Math.max(0, sh - ch));
    ctx.drawImage(src.el, sx, sy, cw, ch, dx, dy, dw, dh);
  }
  function drawGradedPhoto(ctx, x, y, w, h, src, biasY) {
    const tw = Math.max(2, Math.round(w)), th = Math.max(2, Math.round(h));
    if (!src) {
      ctx.save();
      ctx.fillStyle = '#22232a'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#8e887d'; ctx.font = sansFont(600, Math.min(w, h) * 0.09); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pick('사진을 불러오는 중…', 'Loading photo…', '写真を読み込み中…'), x + w / 2, y + h / 2);
      ctx.restore();
      return;
    }
    const c = ensureCanvas(photoCv, tw, th);
    const cx = photoCv.getContext('2d', { willReadFrequently: true });
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    cx.clearRect(0, 0, tw, th);
    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    drawCoverBias(cx, src, 0, 0, tw, th, biasY);
    if (!pipe) buildPipeline();
    applyGrade(cx, tw, th);
    ctx.drawImage(c, x, y, w, h);
  }
  function drawPaperTexture(ctx, L, seed, grainAlpha, fiberAlpha) {
    const W = L.W, H = L.H, s = L.scale;
    ctx.save();
    const pat = ctx.createPattern(noiseTiles[seed % noiseTiles.length], 'repeat');
    if (pat) {
      ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = grainAlpha;
      ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
    const rnd = prng(seed * 9973 + 17);
    ctx.save();
    ctx.strokeStyle = `rgba(90,70,40,${fiberAlpha})`;
    ctx.lineWidth = Math.max(0.5, 1 * s);
    const n = Math.round(90 * s + 18);
    for (let i = 0; i < n; i++) {
      const x = rnd() * W, y = rnd() * H, len = (8 + rnd() * 34) * s, a = (rnd() - 0.5) * 0.9;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
    }
    ctx.restore();
  }
  function drawStains(ctx, L, seed, count, alpha) {
    const W = L.W, H = L.H, s = L.scale;
    const rnd = prng(seed * 7919 + 5);
    ctx.save();
    for (let i = 0; i < count; i++) {
      const x = rnd() * W, y = rnd() * H, r = (40 + rnd() * 150) * s;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(112,82,38,${alpha * (0.6 + rnd() * 0.4)})`);
      g.addColorStop(0.55, `rgba(112,82,38,${alpha * 0.35})`);
      g.addColorStop(1, 'rgba(112,82,38,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(x, y, r * (0.8 + rnd() * 0.6), r * (0.6 + rnd() * 0.5), rnd() * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function drawEdgeAging(ctx, L, strength, rgbStr) {
    const W = L.W, H = L.H;
    ctx.save();
    const rg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.38, W / 2, H / 2, Math.hypot(W, H) * 0.56);
    rg.addColorStop(0, 'rgba(0,0,0,0)');
    rg.addColorStop(0.72, `rgba(${rgbStr},${0.05 * strength})`);
    rg.addColorStop(1, `rgba(${rgbStr},${0.32 * strength})`);
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    let g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgba(${rgbStr},${0.17 * strength})`); g.addColorStop(0.1, 'rgba(0,0,0,0)');
    g.addColorStop(0.9, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(${rgbStr},${0.19 * strength})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, `rgba(${rgbStr},${0.15 * strength})`); g.addColorStop(0.08, 'rgba(0,0,0,0)');
    g.addColorStop(0.92, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(${rgbStr},${0.17 * strength})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  function drawFold(ctx, W, H, s, strength) {
    if (strength <= 0) return;
    const t = Math.max(1, 1.6 * s);
    ctx.save();
    let g = ctx.createLinearGradient(W / 2 - 16 * s, 0, W / 2 + 16 * s, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.42, `rgba(40,30,15,${0.10 * strength})`);
    g.addColorStop(0.5, `rgba(255,255,255,${0.30 * strength})`);
    g.addColorStop(0.58, `rgba(40,30,15,${0.08 * strength})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(W / 2 - 16 * s, 0, 32 * s, H);
    ctx.fillStyle = `rgba(40,30,15,${0.09 * strength})`; ctx.fillRect(W / 2 - t / 2, 0, t, H);
    g = ctx.createLinearGradient(0, H / 2 - 16 * s, 0, H / 2 + 16 * s);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.42, `rgba(40,30,15,${0.10 * strength})`);
    g.addColorStop(0.5, `rgba(255,255,255,${0.30 * strength})`);
    g.addColorStop(0.58, `rgba(40,30,15,${0.08 * strength})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, H / 2 - 16 * s, W, 32 * s);
    ctx.fillStyle = `rgba(40,30,15,${0.09 * strength})`; ctx.fillRect(0, H / 2 - t / 2, W, t);
    ctx.restore();
  }
  function drawInkSpecks(ctx, L, seed, count, colorCss) {
    const rnd = prng(seed * 3571 + 3);
    ctx.save(); ctx.fillStyle = colorCss;
    for (let i = 0; i < count; i++) {
      ctx.globalAlpha = 0.22 + rnd() * 0.45;
      const r = (0.5 + rnd() * 1.8) * L.scale;
      ctx.beginPath(); ctx.arc(rnd() * L.W, rnd() * L.H, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function drawStar(ctx, cx, cy, r, color, points) {
    const n = points || 5;
    ctx.save(); ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const ang = -Math.PI / 2 + i * Math.PI / n;
      const rr = i % 2 === 0 ? r : r * 0.44;
      const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.restore();
  }
  function drawArcText(ctx, text, cx, cy, radius, centerAngle, tracking, dir) {
    const chars = Array.from(String(text));
    const ws = chars.map((c) => ctx.measureText(c).width);
    const total = ws.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
    const totalAng = total / radius;
    const prevAlign = ctx.textAlign, prevBase = ctx.textBaseline;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let ang = centerAngle - totalAng / 2;
    chars.forEach((ch, i) => {
      const w = ws[i];
      const mid = ang + (w + tracking) / 2 / radius;
      // bottom: 왼쪽→오른쪽으로 읽도록 중심각 기준 대칭 이동
      const a = dir === 'bottom' ? 2 * centerAngle - mid : mid;
      const px = cx + Math.cos(a) * radius, py = cy + Math.sin(a) * radius;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(dir === 'bottom' ? a - Math.PI / 2 : a + Math.PI / 2);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
      ang += (w + tracking) / radius;
    });
    ctx.textAlign = prevAlign; ctx.textBaseline = prevBase;
  }
  function arcTextAngular(text, ctx, radius, tracking) {
    const chars = Array.from(String(text));
    let total = tracking * Math.max(0, chars.length - 1);
    chars.forEach((c) => { total += ctx.measureText(c).width; });
    return total / radius;
  }

  /* ════════════════════════════ 신문 1면 ════════════════════════════ */
  const NEWS_FILLER = [
    '어느덧 한 해가 저물어 간다. 동네 골목마다 사람들의 웃음소리가 넘쳐나고, 오늘도 평범한 하루가 특별한 기억으로 남는다.',
    '취재진이 현장을 찾았을 때 주인공은 환하게 웃으며 손을 흔들어 보였다. 주변 이웃들도 한마디씩 거들며 기쁨을 함께 나눴다.',
    '전문가들은 이번 소식이 오래도록 회자될 만하다며, 무엇보다 진심이 담겨 있어 더욱 값지다고 전했다.',
    '한편 우리 동네 소식통에 따르면 내일도 맑은 날씨가 이어질 전망이며, 따뜻한 차 한 잔과 함께 옛 추억을 떠올리기 좋은 날이 될 것으로 보인다.',
    '기자는 이 순간을 오래 간직하고 싶다는 마음으로 셔터를 눌렀다. 사진 속 표정은 세월이 흘러도 변하지 않을 것이다.',
    '관계자들은 앞으로도 이러한 따뜻한 이야기가 곳곳에서 계속 이어지길 바란다고 밝혔다. 오늘의 주인공에게 큰 박수를 보낸다.',
    '지면을 준비한 편집진은 독자 여러분의 하루에 작은 미소가 번지기를 바란다는 인사를 전해 왔다.',
  ];
  const NEWS_FILLER_EN = [
    'The year is quietly drawing to a close. Laughter spills from every corner of the neighborhood, and another ordinary day settles into a very special memory.',
    'When our reporter arrived on the scene, the star of the day waved brightly with a warm smile. Neighbors chimed in one by one, sharing the joy.',
    'Experts say this news will be talked about for a long time, and that it is all the more precious for the sincerity behind it.',
    'Meanwhile, local sources say tomorrow will bring more clear skies — a fine day to brew a warm cup of tea and wander back through old memories.',
    'Our reporter pressed the shutter, wishing to keep this moment for a long time. The expression in the photo will not change as the years go by.',
    'Those involved said they hope warm stories like this one will keep spreading through town. A big round of applause for today’s star.',
    'The editors who prepared this page send their regards, hoping a small smile finds its way into your day.',
  ];
  const NEWS_FILLER_JA = [
    '気がつけば、年の瀬もすぐそこ。町の路地ごとに笑い声があふれ、今日も何気ない一日が特別な記憶として残っていく。',
    '取材に訪れたとき、主役は明るく笑って手を振ってくれた。まわりの人たちもひとことずつ添えて、喜びを分かち合った。',
    '専門家は「この知らせは長く語り継がれるだろう。なにより真心がこもっていて、いっそう価値がある」と語った。',
    'なお町のうわさによれば、明日も晴れが続く見込みで、温かいお茶を一杯いれながら昔の思い出にひたるのにぴったりの一日になりそうだ。',
    '記者はこの瞬間を長く残しておきたいという気持ちでシャッターを切った。写真の中の表情は、時が経っても変わらないだろう。',
    '関係者は「これからもこうした温かい話が町のあちこちに続いてほしい」と話した。今日の主役に大きな拍手を送りたい。',
    '紙面を準備した編集部からは、読者のみなさんの一日に小さな笑顔が広がりますように、とのあいさつが届いた。',
  ];
  const NEWS_DECADES = {
    '1970': {
      label: '1970년대', labelEn: '1970s', labelJa: '1970年代',
      date: '1972년 7월 4일 (화)', dateEn: 'July 4, 1972 (Tue)', dateJa: '昭和47年7月4日 (火)',
      price: '값 50원', priceEn: 'Price 50 won', priceJa: '1部 50円',
      badge: '특종', badgeEn: 'SCOOP', badgeJa: '特ダネ',
      paper: '#d3ba82', paper2: '#c8b078', paperLight: '#e0d0a4', ink: '#2a2116', accent: '#93301d',
      mastSize: 138, headMax: 72, subSize: 31, photoH: 496, cols: 3, halftoneCell: 6.4,
      photoPaper: [226, 207, 164], photoInk: [38, 31, 22], photoContrast: 1.22, photoBright: -0.02,
      grain: 0.26, stains: 0.12, fold: 0.95, aging: 1.05, boxed: false, accentBar: false,
      lead: '【추억 특종】', leadEn: '[RETRO SCOOP]', leadJa: '【思い出特ダネ】',
    },
    '1980': {
      label: '1980년대', labelEn: '1980s', labelJa: '1980年代',
      date: '1986년 12월 19일 (금)', dateEn: 'December 19, 1986 (Fri)', dateJa: '昭和61年12月19日 (金)',
      price: '값 100원', priceEn: 'Price 100 won', priceJa: '1部 100円',
      badge: '단독', badgeEn: 'EXCLUSIVE', badgeJa: '独占',
      paper: '#e2d6b6', paper2: '#d8caa4', paperLight: '#ece2c8', ink: '#2c261c', accent: '#9a3b22',
      mastSize: 126, headMax: 66, subSize: 29, photoH: 474, cols: 3, halftoneCell: 5.2,
      photoPaper: [236, 227, 204], photoInk: [40, 34, 27], photoContrast: 1.16, photoBright: -0.01,
      grain: 0.19, stains: 0.085, fold: 0.7, aging: 0.85, boxed: true, accentBar: false,
      lead: '【본보 단독】', leadEn: '[EXCLUSIVE]', leadJa: '【本紙独占】',
    },
    '1990': {
      label: '1990년대', labelEn: '1990s', labelJa: '1990年代',
      date: '1993년 10월 12일 (화)', dateEn: 'October 12, 1993 (Tue)', dateJa: '平成5年10月12日 (火)',
      price: '값 200원', priceEn: 'Price 200 won', priceJa: '1部 200円',
      badge: '화제', badgeEn: 'HOT TOPIC', badgeJa: '話題',
      paper: '#ebe9e2', paper2: '#e2dfd6', paperLight: '#f2f0ea', ink: '#23252b', accent: '#e0591c',
      mastSize: 116, headMax: 62, subSize: 27, photoH: 460, cols: 3, halftoneCell: 4.4,
      photoPaper: [244, 242, 236], photoInk: [36, 37, 44], photoContrast: 1.12, photoBright: 0.0,
      grain: 0.12, stains: 0.045, fold: 0.45, aging: 0.55, boxed: false, accentBar: true,
      lead: '【오늘의 화제】', leadEn: '[TODAY’S TOP STORY]', leadJa: '【今日の話題】',
    },
  };

  function drawHalftonePhoto(ctx, x, y, w, h, src, cfg, s, colorOverride) {
    if (!src) {
      ctx.save();
      ctx.fillStyle = rgba(cfg.paperLight, 0.9); ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = rgba(cfg.ink, 0.5); ctx.lineWidth = Math.max(1, 1.5 * s); ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = rgba(cfg.ink, 0.5); ctx.font = serifFont(700, 22 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pick('사진을 불러오는 중…', 'Loading photo…', '写真を読み込み中…'), x + w / 2, y + h / 2);
      ctx.restore(); return;
    }
    const tw = Math.max(2, Math.round(w)), th = Math.max(2, Math.round(h));
    const c = ensureCanvas(photoCv, tw, th);
    const cx = photoCv.getContext('2d', { willReadFrequently: true });
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    cx.clearRect(0, 0, tw, th);
    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    drawCoverBias(cx, src, 0, 0, tw, th, 0.42);
    if (!pipe) buildPipeline();
    applyGrade(cx, tw, th);
    const img = cx.getImageData(0, 0, tw, th);
    const d = img.data;
    const color = colorOverride === undefined ? state.news.print === 'color' : !!colorOverride;
    const cell = Math.max(2.6, cfg.halftoneCell * s);
    const ang = 0.46, ca = Math.cos(ang), sa = Math.sin(ang);
    const ax = 2 * Math.PI * ca / cell, ay = 2 * Math.PI * sa / cell;
    const bx = -2 * Math.PI * sa / cell, by = 2 * Math.PI * ca / cell;
    const cosAX = new Float32Array(tw), sinAX = new Float32Array(tw);
    const cosBX = new Float32Array(tw), sinBX = new Float32Array(tw);
    for (let i = 0; i < tw; i++) { cosAX[i] = Math.cos(ax * i); sinAX[i] = Math.sin(ax * i); cosBX[i] = Math.cos(bx * i); sinBX[i] = Math.sin(bx * i); }
    const cosAY = new Float32Array(th), sinAY = new Float32Array(th);
    const cosBY = new Float32Array(th), sinBY = new Float32Array(th);
    for (let i = 0; i < th; i++) { cosAY[i] = Math.cos(ay * i); sinAY[i] = Math.sin(ay * i); cosBY[i] = Math.cos(by * i); sinBY[i] = Math.sin(by * i); }
    const pp = cfg.photoPaper, pk = cfg.photoInk;
    const contrast = cfg.photoContrast || 1.12, sharp = 9;
    for (let yy = 0; yy < th; yy++) {
      const cAy = cosAY[yy], sAy = sinAY[yy], cBy = cosBY[yy], sBy = sinBY[yy];
      for (let xx = 0; xx < tw; xx++) {
        const i = (yy * tw + xx) * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        let lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        lum = clamp((lum - 0.5) * contrast + 0.5 + (cfg.photoBright || 0), 0, 1);
        const c1 = cosAX[xx] * cAy - sinAX[xx] * sAy;
        const c2 = cosBX[xx] * cBy - sinBX[xx] * sBy;
        const t = 0.5 + 0.25 * (c1 + c2);
        const cov = clamp((t - lum) * sharp + 0.5, 0, 1);
        if (color) {
          const cr = clamp(r + (r - lum * 255) * 0.12, 0, 255);
          const cg = clamp(g + (g - lum * 255) * 0.12, 0, 255);
          const cb = clamp(b + (b - lum * 255) * 0.12, 0, 255);
          d[i] = clamp(pp[0] * (1 - cov) + cr * cov, 0, 255);
          d[i + 1] = clamp(pp[1] * (1 - cov) + cg * cov, 0, 255);
          d[i + 2] = clamp(pp[2] * (1 - cov) + cb * cov, 0, 255);
        } else {
          d[i] = clamp(pp[0] * (1 - cov) + pk[0] * cov, 0, 255);
          d[i + 1] = clamp(pp[1] * (1 - cov) + pk[1] * cov, 0, 255);
          d[i + 2] = clamp(pp[2] * (1 - cov) + pk[2] * cov, 0, 255);
        }
      }
    }
    cx.putImageData(img, 0, 0);
    ctx.drawImage(c, x, y, w, h);
  }

  function drawNewspaperPage(ctx, L, src) {
    const st = state.news.style || 'classic';
    if (st === 'sports') return drawNewsSportsPage(ctx, L, src);
    if (st === 'extra') return drawNewsExtraPage(ctx, L, src);
    if (st === 'weekend') return drawNewsWeekendPage(ctx, L, src);
    if (st === 'tabloid') return drawNewsTabloidPage(ctx, L, src);
    const W = L.W, H = L.H, s = L.scale;
    const N = state.news;
    const cfg = NEWS_DECADES[N.decade] || NEWS_DECADES['1980'];
    const M = 64 * s, cw = W - 2 * M;
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, cfg.paperLight); bg.addColorStop(0.35, cfg.paper); bg.addColorStop(1, cfg.paper2);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    drawStains(ctx, L, 31, 5, cfg.stains);
    drawEdgeAging(ctx, L, cfg.aging, '120,92,46');

    ctx.fillStyle = cfg.ink; ctx.textBaseline = 'alphabetic';
    ctx.font = serifFont(700, 21 * s);
    ctx.textAlign = 'left'; ctx.fillText(pick(cfg.date, cfg.dateEn || cfg.date, cfg.dateJa || cfg.date), M, 116 * s);
    ctx.textAlign = 'center'; ctx.fillText(pick('제 1 면', 'PAGE 1', '第1面'), W / 2, 116 * s);
    ctx.textAlign = 'right'; ctx.fillText(pick(cfg.price, cfg.priceEn || cfg.price, cfg.priceJa || cfg.price), W - M, 116 * s);
    ctx.fillRect(M, 130 * s, cw, 2.4 * s);
    ctx.fillRect(M, 136 * s, cw, 1 * s);

    const mast = (N.masthead || '').trim() || pick('추억일보', 'DAILY RETRO', '思い出日報');
    let ms = cfg.mastSize;
    const mastFit = fitOneLine(ctx, mast, cw - 16 * s, ms * s, 52 * s, (sz) => serifFont(800, sz));
    ctx.textAlign = 'center'; ctx.fillStyle = cfg.ink;
    ctx.shadowColor = rgba(cfg.ink, 0.35); ctx.shadowBlur = 1.6 * s;
    const mastBase = 142 * s + mastFit * 0.9;
    ctx.fillText(mast, W / 2, mastBase);
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    let y = mastBase + 20 * s;
    ctx.fillRect(M, y, cw, 6 * s);
    ctx.fillRect(M, y + 10 * s, cw, 2 * s);
    y += 26 * s;
    const photoTop = y + 232 * s;

    // kicker 배지
    const kickY = y;
    const badgeTxt = pick(cfg.badge, cfg.badgeEn || cfg.badge, cfg.badgeJa || cfg.badge);
    let kickW = 78 * s;
    if (cfg.accentBar) {
      ctx.fillStyle = cfg.accent; ctx.font = sansFont(800, 17 * s);
      kickW = Math.max(84 * s, ctx.measureText(badgeTxt).width + 24 * s);
      roundRect(ctx, M, kickY, kickW, 30 * s, 4 * s); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(badgeTxt, M + kickW / 2, kickY + 16 * s);
    } else {
      ctx.fillStyle = cfg.ink; ctx.font = serifFont(800, 18 * s);
      kickW = Math.max(78 * s, ctx.measureText(badgeTxt).width + 22 * s);
      ctx.fillRect(M, kickY, kickW, 30 * s);
      ctx.fillStyle = cfg.paperLight; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(badgeTxt, M + kickW / 2, kickY + 16 * s);
    }
    const kickLineX = Math.max(90 * s, kickW + 6 * s);
    ctx.fillStyle = cfg.ink; ctx.globalAlpha = 0.5;
    ctx.fillRect(M + kickLineX, kickY + 14.5 * s, cw - kickLineX, 1.2 * s);
    ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';

    // 대제목
    const head = (N.headline || '').trim() || pick('오늘의 1면', 'FRONT PAGE', '今日の1面');
    const fit = fitWrapped(ctx, head, cw - 24 * s, 2, cfg.headMax * s, 36 * s, (sz) => serifFont(800, sz));
    let hy = kickY + 30 * s + 14 * s + fit.size * 0.82;
    ctx.textAlign = 'center'; ctx.fillStyle = cfg.ink;
    ctx.shadowColor = rgba(cfg.ink, 0.28); ctx.shadowBlur = 1.2 * s;
    fit.lines.forEach((ln, i) => {
      ctx.font = serifFont(800, fit.size);
      ctx.fillText(ln, W / 2, hy + i * fit.size * 1.12);
    });
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';

    // 부제
    const sub = (N.sub || '').trim();
    if (sub) {
      const ss = fitOneLine(ctx, sub, cw - 30 * s, cfg.subSize * s, 15 * s, (sz) => serifFont(700, sz));
      const subY = photoTop - 16 * s;
      ctx.font = serifFont(700, ss);
      ctx.fillStyle = rgba(cfg.ink, 0.92); ctx.textAlign = 'center';
      ctx.fillText(sub, W / 2, subY);
      const tw = ctx.measureText(sub).width;
      ctx.fillStyle = rgba(cfg.ink, 0.4);
      const lx = W / 2 - tw / 2 - 16 * s, rx = W / 2 + tw / 2 + 16 * s;
      if (lx > M + 10 * s) ctx.fillRect(M + 6 * s, subY - ss * 0.32, lx - M - 6 * s, 1.4 * s);
      if (rx < W - M - 10 * s) ctx.fillRect(rx, subY - ss * 0.32, W - M - 6 * s - rx, 1.4 * s);
    }

    // 사진 (하프톤)
    const ph = cfg.photoH * s;
    if (cfg.boxed) {
      ctx.strokeStyle = rgba(cfg.ink, 0.55); ctx.lineWidth = Math.max(1, 1.4 * s);
      ctx.strokeRect(M - 8 * s, photoTop - 8 * s, cw + 16 * s, ph + 16 * s);
    }
    drawHalftonePhoto(ctx, M, photoTop, cw, ph, src, cfg, s);
    ctx.strokeStyle = rgba(cfg.ink, 0.5); ctx.lineWidth = Math.max(1, 1.3 * s);
    ctx.strokeRect(M, photoTop, cw, ph);

    // 캡션
    const py2 = photoTop + ph;
    let cy = py2 + 34 * s;
    const cap = (N.caption || '').trim();
    if (cap) {
      const cs = fitOneLine(ctx, '▲ ' + cap, cw - 8 * s, 23 * s, 13 * s, (sz) => serifFont(700, sz));
      ctx.font = serifFont(700, cs); ctx.textAlign = 'left'; ctx.fillStyle = rgba(cfg.ink, 0.95);
      ctx.fillText('▲ ' + cap, M + 2 * s, cy);
    }
    if (cfg.accentBar) {
      ctx.fillStyle = cfg.accent; ctx.fillRect(M, cy + 12 * s, cw, 7 * s);
      cy += 12 * s;
    }
    const colTop = cy + 30 * s;
    const colGap = 22 * s;
    const colW = (cw - colGap * (cfg.cols - 1)) / cfg.cols;
    const colBottom = H - 58 * s;
    const fs = 20.5 * s, lh = 27.5 * s;
    ctx.font = serifFont(400, fs);
    const maxLinesPerCol = Math.max(1, Math.floor((colBottom - colTop) / lh));
    const need = maxLinesPerCol * cfg.cols;
    let leadText;
    if (lang === 'en') leadText = (cfg.leadEn || cfg.lead) + ' ' + (N.sub || '') + '. ' + (N.headline || '') + ' — the whole neighborhood is already buzzing with the news. ';
    else if (lang === 'ja') leadText = (cfg.leadJa || cfg.lead) + ' ' + (N.sub || '') + '。' + (N.headline || '') + ' の知らせが届くと、町のあちこちですでに笑顔の花が咲いた。 ';
    else leadText = cfg.lead + ' ' + (N.sub || '') + '. ' + (N.headline || '') + ' 소식이 전해지자 동네 곳곳에서는 벌써 웃음꽃이 피어났다. ';
    const filler = lang === 'en' ? NEWS_FILLER_EN : lang === 'ja' ? NEWS_FILLER_JA : NEWS_FILLER;
    const pool = [leadText].concat(filler);
    const allLines = [];
    for (let pass = 0; pass < 4 && allLines.length < need; pass++) {
      for (const sent of pool) {
        const ls = wrapLines(ctx, sent, colW);
        for (const ln of ls) { allLines.push(ln); if (allLines.length >= need) break; }
        if (allLines.length >= need) break;
      }
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    for (let c = 0; c < cfg.cols; c++) {
      const cx0 = M + c * (colW + colGap);
      if (c > 0) { ctx.fillStyle = rgba(cfg.ink, 0.25); ctx.fillRect(cx0 - colGap / 2, colTop, Math.max(1, 1 * s), colBottom - colTop - 4 * s); }
      ctx.fillStyle = rgba(cfg.ink, 0.9); ctx.font = serifFont(400, fs);
      for (let r = 0; r < maxLinesPerCol; r++) {
        const ln = allLines[c * maxLinesPerCol + r];
        if (!ln) break;
        ctx.fillText(ln, cx0, colTop + (r + 1) * lh - 6 * s);
      }
    }
    drawStains(ctx, L, 77, 4, cfg.stains * 0.8);
    drawFold(ctx, W, H, s, cfg.fold);
    drawPaperTexture(ctx, L, 3, cfg.grain, 0.05);
    drawEdgeAging(ctx, L, cfg.aging * 0.7, '110,82,40');
    drawInkSpecks(ctx, L, 9, 46, rgba(cfg.paperLight, 0.62));
  }

  /* ── 신문 공통: 기사 채움 줄 계산 ── */
  function newsBodyLines(ctx, colW, need) {
    const N = state.news;
    const lead = lang === 'en'
      ? `${N.headline || ''} — ${N.sub || ''}. The whole neighborhood is already buzzing with the news. `
      : lang === 'ja'
        ? `${N.headline || ''}。${N.sub || ''} の知らせが届くと、町のあちこちですでに笑顔の花が咲いた。 `
        : `${N.headline || ''} 소식이 전해지자 동네 곳곳에서는 벌써 웃음꽃이 피어났다. `;
    const filler = lang === 'en' ? NEWS_FILLER_EN : lang === 'ja' ? NEWS_FILLER_JA : NEWS_FILLER;
    const pool = [lead].concat(filler);
    const all = [];
    for (let pass = 0; pass < 4 && all.length < need; pass++) {
      for (const sent of pool) {
        const ls = wrapLines(ctx, sent, colW);
        for (const ln of ls) { all.push(ln); if (all.length >= need) break; }
        if (all.length >= need) break;
      }
    }
    return all;
  }

  /* ── 신문 스타일 ② 스포츠·연예 특종: 컬러 대형 헤드라인 + 별 배지 ── */
  function drawNewsSportsPage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, N = state.news;
    const M = 56 * s, cw = W - 2 * M;
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fbfaf5'); bg.addColorStop(0.6, '#f2efe6'); bg.addColorStop(1, '#e8e3d6');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // 상단 컬러 배너
    ctx.fillStyle = '#13224f'; ctx.fillRect(0, 0, W, 58 * s);
    ctx.fillStyle = '#e5222c'; ctx.beginPath(); ctx.moveTo(W - 250 * s, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 58 * s); ctx.lineTo(W - 170 * s, 58 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.font = sansFont(900, 23 * s); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    drawTracked(ctx, pick('스포츠·연예 특종', 'SPORTS & SHOWBIZ SCOOP', 'スポーツ・芸能スクープ'), M, 30 * s, 3 * s, 'left');
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'right'; ctx.font = sansFont(700, 19 * s);
    ctx.fillText(pick('1986년 12월 19일 (금)', 'December 19, 1986 (Fri)', '昭和61年12月19日 (金)'), W - M, 30 * s);
    // 제호
    const mast = (N.masthead || '').trim() || pick('스포츠 추억', 'RETRO SPORTS', 'スポーツ思い出');
    const mFit = fitOneLine(ctx, mast, cw - 100 * s, 122 * s, 46 * s, (sz) => sansFont(900, sz));
    ctx.font = sansFont(900, mFit); ctx.fillStyle = '#13224f'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(mast, M, 172 * s);
    ctx.fillStyle = '#e5222c'; ctx.font = sansFont(900, 40 * s); ctx.fillText('★', W - M - 70 * s, 170 * s);
    drawStar(ctx, W - M - 28 * s, 150 * s, 26 * s, '#ffd23f');
    ctx.fillStyle = '#13224f'; ctx.fillRect(M, 186 * s, cw, 8 * s);
    ctx.fillStyle = '#e5222c'; ctx.fillRect(M, 186 * s, 190 * s, 8 * s);
    // 대제목 (컬러)
    const head = (N.headline || '').trim() || pick('역전 우승! 별이 빛났다', 'COMEBACK WIN!', '逆転優勝！');
    const hFit = fitWrapped(ctx, head, cw, 2, 92 * s, 44 * s, (sz) => sansFont(900, sz));
    const hy = 212 * s + hFit.size * 0.86;
    ctx.textAlign = 'center';
    hFit.lines.forEach((ln, i) => {
      const ly = hy + i * hFit.size * 1.08;
      ctx.font = sansFont(900, hFit.size);
      ctx.fillStyle = 'rgba(19,34,79,0.25)'; ctx.fillText(ln, W / 2 + 4 * s, ly + 4 * s);
      ctx.fillStyle = i === 0 ? '#e5222c' : '#13224f'; ctx.fillText(ln, W / 2, ly);
    });
    const subY = hy + (hFit.lines.length - 1) * hFit.size * 1.08 + 42 * s;
    const sub = (N.sub || '').trim();
    if (sub) {
      const ss = fitOneLine(ctx, sub, cw - 20 * s, 30 * s, 16 * s, (sz) => sansFont(700, sz));
      ctx.font = sansFont(700, ss); ctx.fillStyle = '#3b4664'; ctx.fillText(sub, W / 2, subY);
    }
    // 컬러 사진
    const photoTop = subY + 26 * s, ph = 458 * s;
    const scfg = { photoPaper: [246, 244, 238], photoInk: [24, 26, 34], photoContrast: 1.12, photoBright: 0.0, halftoneCell: 4.2 };
    ctx.fillStyle = '#13224f'; ctx.fillRect(M - 8 * s, photoTop - 8 * s, cw + 16 * s, ph + 16 * s);
    drawHalftonePhoto(ctx, M, photoTop, cw, ph, src, scfg, s, true);
    ctx.save(); ctx.translate(M + cw - 52 * s, photoTop + 52 * s); ctx.rotate(0.18);
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, 0, 40 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#13224f'; ctx.lineWidth = 4 * s; ctx.stroke();
    drawStar(ctx, 0, 0, 26 * s, '#e5222c');
    ctx.restore();
    // 캡션 바
    const capY = photoTop + ph + 8 * s;
    ctx.fillStyle = '#13224f'; ctx.fillRect(M, capY, cw, 40 * s);
    const cap = (N.caption || '').trim();
    if (cap) {
      const cs = fitOneLine(ctx, '▲ ' + cap, cw - 24 * s, 22 * s, 13 * s, (sz) => sansFont(700, sz));
      ctx.font = sansFont(700, cs); ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('▲ ' + cap, M + 12 * s, capY + 21 * s);
    }
    // 하단 박스 기사 2개
    const boxTop = capY + 58 * s, boxH = H - boxTop - 46 * s;
    const gap = 18 * s, bw = (cw - gap) / 2;
    const titles = [pick('오늘의 스코어', 'TODAY’S SCORE', '今日のスコア'), pick('이번 주의 선수', 'PLAYER OF THE WEEK', '今週の選手')];
    const accents = ['#e5222c', '#13224f'];
    ctx.textBaseline = 'alphabetic';
    for (let c = 0; c < 2; c++) {
      const bx = M + c * (bw + gap);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, boxTop, bw, boxH);
      ctx.strokeStyle = 'rgba(19,34,79,0.34)'; ctx.lineWidth = Math.max(1, 1.5 * s); ctx.strokeRect(bx, boxTop, bw, boxH);
      ctx.fillStyle = accents[c]; ctx.fillRect(bx, boxTop, bw, 36 * s);
      ctx.fillStyle = '#ffffff'; ctx.font = sansFont(800, 19 * s); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(titles[c], bx + 12 * s, boxTop + 19 * s);
      const fs = 18.5 * s, lh = 26 * s;
      ctx.font = sansFont(500, fs); ctx.fillStyle = '#262a36'; ctx.textBaseline = 'alphabetic';
      const maxLines = Math.max(1, Math.floor((boxH - 56 * s) / lh));
      const lines = newsBodyLines(ctx, bw - 24 * s, maxLines);
      for (let r = 0; r < maxLines; r++) {
        if (!lines[r]) break;
        ctx.fillText(lines[r], bx + 12 * s, boxTop + 58 * s + r * lh);
      }
    }
    drawPaperTexture(ctx, L, 3, 0.05, 0.02);
  }

  /* ── 신문 스타일 ③ 긴급 호외 특보: 빨간 호외 스탬프 + 구겨진 갱지 ── */
  function drawNewsExtraPage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, N = state.news;
    const M = 58 * s, cw = W - 2 * M;
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#e0d2ac'); bg.addColorStop(0.45, '#d3c292'); bg.addColorStop(1, '#c7b37f');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    drawStains(ctx, L, 52, 7, 0.14);
    // 구긴 자국
    const rnd = prng(7331);
    for (let i = 0; i < 26; i++) {
      const x0 = rnd() * W, y0 = rnd() * H, ang = rnd() * Math.PI, len = (120 + rnd() * 380) * s;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,248,224,0.34)' : 'rgba(92,72,36,0.22)';
      ctx.lineWidth = (1 + rnd() * 2.2) * s;
      ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + Math.cos(ang) * len * 0.5 + (rnd() - 0.5) * 40 * s, y0 + Math.sin(ang) * len * 0.5);
      ctx.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.fillStyle = '#2b2419'; ctx.textBaseline = 'alphabetic';
    ctx.font = serifFont(700, 20 * s);
    ctx.textAlign = 'left'; ctx.fillText(pick('1993년 12월 20일 (월)', 'December 20, 1993 (Mon)', '平成5年12月20日 (月)'), M, 96 * s);
    ctx.textAlign = 'right'; ctx.fillText(pick('호외', 'EXTRA', '号外'), W - M, 96 * s);
    ctx.fillRect(M, 108 * s, cw, 3 * s); ctx.fillRect(M, 114 * s, cw, 1 * s);
    // 제호
    const mast = (N.masthead || '').trim() || pick('추억 호외', 'RETRO EXTRA', '思い出号外');
    const ms = fitOneLine(ctx, mast, cw - 40 * s, 118 * s, 46 * s, (sz) => serifFont(800, sz));
    ctx.font = serifFont(800, ms); ctx.fillStyle = '#241d13'; ctx.textAlign = 'center';
    ctx.fillText(mast, W / 2, 232 * s);
    ctx.fillRect(M, 250 * s, cw, 5 * s);
    // 빨간 호외 스탬프
    ctx.save(); ctx.translate(W - 132 * s, 176 * s); ctx.rotate(-0.16);
    const stTxt = pick('호외', 'EXTRA', '号外');
    ctx.font = serifFont(900, 62 * s);
    const stw = Math.max(132 * s, ctx.measureText(stTxt).width + 54 * s), sth = 96 * s;
    ctx.strokeStyle = 'rgba(196,30,24,0.88)'; ctx.lineWidth = 7 * s; ctx.strokeRect(-stw / 2, -sth / 2, stw, sth);
    ctx.lineWidth = 2.5 * s; ctx.strokeRect(-stw / 2 + 10 * s, -sth / 2 + 10 * s, stw - 20 * s, sth - 20 * s);
    ctx.fillStyle = 'rgba(196,30,24,0.88)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(stTxt, 0, 3 * s);
    ctx.restore();
    // 대제목
    const head = (N.headline || '').trim() || pick('긴급 속보! 지금 이 순간', 'BREAKING NEWS!', '緊急速報！');
    const hf = fitWrapped(ctx, head, cw - 20 * s, 2, 88 * s, 40 * s, (sz) => serifFont(900, sz));
    const hy = 268 * s + hf.size * 0.9;
    ctx.fillStyle = '#1d1710'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    hf.lines.forEach((ln, i) => { ctx.font = serifFont(900, hf.size); ctx.fillText(ln, W / 2, hy + i * hf.size * 1.08); });
    const subY = hy + (hf.lines.length - 1) * hf.size * 1.08 + 42 * s;
    const sub = (N.sub || '').trim();
    if (sub) {
      const ss = fitOneLine(ctx, sub, cw - 40 * s, 30 * s, 15 * s, (sz) => serifFont(700, sz));
      ctx.font = serifFont(700, ss); ctx.fillStyle = 'rgba(36,29,19,0.9)'; ctx.fillText(sub, W / 2, subY);
    }
    // 긴급 속보 띠
    const bandY = subY + 18 * s;
    ctx.fillStyle = '#c21e18'; ctx.fillRect(M, bandY, cw, 38 * s);
    ctx.fillStyle = '#fff3d8'; ctx.font = serifFont(800, 23 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    drawTracked(ctx, pick('긴급 속보 · 호외', 'BREAKING · EXTRA EDITION', '緊急速報・号外'), W / 2, bandY + 20 * s, 4 * s, 'center');
    // 흑백 사진
    const photoTop = bandY + 58 * s, ph = 426 * s;
    const ecfg = { photoPaper: [222, 208, 174], photoInk: [34, 28, 20], photoContrast: 1.24, photoBright: -0.02, halftoneCell: 5.6 };
    drawHalftonePhoto(ctx, M, photoTop, cw, ph, src, ecfg, s, false);
    ctx.strokeStyle = 'rgba(36,29,19,0.7)'; ctx.lineWidth = Math.max(1, 2.4 * s); ctx.strokeRect(M, photoTop, cw, ph);
    ctx.strokeStyle = 'rgba(36,29,19,0.35)'; ctx.lineWidth = Math.max(1, 1 * s); ctx.strokeRect(M - 6 * s, photoTop - 6 * s, cw + 12 * s, ph + 12 * s);
    // 캡션
    const cy = photoTop + ph + 32 * s;
    const cap = (N.caption || '').trim();
    if (cap) {
      const cs = fitOneLine(ctx, '▲ ' + cap, cw - 8 * s, 22 * s, 13 * s, (sz) => serifFont(700, sz));
      ctx.font = serifFont(700, cs); ctx.fillStyle = 'rgba(30,24,16,0.95)'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('▲ ' + cap, M + 2 * s, cy);
    }
    // 3단 기사
    const colTop = cy + 24 * s, colGap = 20 * s, cols = 3;
    const colW = (cw - colGap * (cols - 1)) / cols, colBottom = H - 46 * s;
    const fs = 18.5 * s, lh = 25 * s;
    ctx.font = serifFont(400, fs);
    const maxLines = Math.max(1, Math.floor((colBottom - colTop) / lh));
    const allLines = newsBodyLines(ctx, colW, maxLines * cols);
    ctx.fillStyle = 'rgba(30,24,16,0.92)'; ctx.textAlign = 'left';
    for (let c = 0; c < cols; c++) {
      const cx0 = M + c * (colW + colGap);
      if (c > 0) { ctx.fillStyle = 'rgba(30,24,16,0.3)'; ctx.fillRect(cx0 - colGap / 2, colTop, Math.max(1, 1 * s), colBottom - colTop); ctx.fillStyle = 'rgba(30,24,16,0.92)'; }
      ctx.font = serifFont(400, fs);
      for (let r = 0; r < maxLines; r++) {
        const ln = allLines[c * maxLines + r]; if (!ln) break;
        ctx.fillText(ln, cx0, colTop + (r + 1) * lh - 6 * s);
      }
    }
    ctx.save(); ctx.globalAlpha = 0.35;
    for (let i = 0; i < 10; i++) {
      const x0 = rnd() * W, y0 = rnd() * H, ang = rnd() * Math.PI, len = (160 + rnd() * 360) * s;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,248,224,0.5)' : 'rgba(80,62,30,0.4)'; ctx.lineWidth = (1 + rnd() * 2) * s;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len); ctx.stroke();
    }
    ctx.restore();
    drawFold(ctx, W, H, s, 0.9);
    drawPaperTexture(ctx, L, 11, 0.26, 0.08);
    drawEdgeAging(ctx, L, 1.0, '110,82,40');
    drawInkSpecks(ctx, L, 15, 36, 'rgba(232,220,186,0.6)');
  }

  /* ── 신문 스타일 ④ 90s 컬러 주말판: 컬러 사진 + 박스 기사 ── */
  function drawNewsWeekendPage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, N = state.news;
    const M = 54 * s, cw = W - 2 * M;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fbfaf6'); bg.addColorStop(0.5, '#f5f2ea'); bg.addColorStop(1, '#ebe6d8');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const hg = ctx.createLinearGradient(0, 0, W, 0);
    hg.addColorStop(0, '#0f8f8a'); hg.addColorStop(0.55, '#16a39a'); hg.addColorStop(1, '#ff8a3d');
    ctx.fillStyle = hg; ctx.fillRect(0, 0, W, 168 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.moveTo(W * 0.62, 0); ctx.lineTo(W * 0.78, 0); ctx.lineTo(W * 0.68, 168 * s); ctx.lineTo(W * 0.52, 168 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff7e4'; ctx.font = sansFont(800, 20 * s); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    drawTracked(ctx, pick('주말 추억 · 90s 컬러판', 'WEEKEND RETRO · 90s COLOR EDITION', '週末思い出 · 90s カラー版'), M, 30 * s, 3 * s, 'left');
    ctx.textAlign = 'right'; ctx.font = sansFont(700, 19 * s);
    ctx.fillText(pick('1995년 6월 10일 (토)', 'June 10, 1995 (Sat)', '平成7年6月10日 (土)'), W - M, 30 * s);
    const mast = (N.masthead || '').trim() || pick('주말 추억', 'WEEKEND', '週末思い出');
    const ms = fitOneLine(ctx, mast, cw - 30 * s, 96 * s, 42 * s, (sz) => sansFont(900, sz));
    ctx.font = sansFont(900, ms); ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 8 * s; ctx.fillText(mast, W / 2, 136 * s);
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    const head = (N.headline || '').trim() || pick('주말엔 이 사진 한 장', 'Weekend, Captured in Color', '週末はこの一枚');
    const hf = fitWrapped(ctx, head, cw - 20 * s, 2, 74 * s, 38 * s, (sz) => sansFont(900, sz));
    const hy = 168 * s + 58 * s + hf.size * 0.86;
    ctx.fillStyle = '#1b1d22'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    hf.lines.forEach((ln, i) => { ctx.font = sansFont(900, hf.size); ctx.fillText(ln, W / 2, hy + i * hf.size * 1.1); });
    const lastY = hy + (hf.lines.length - 1) * hf.size * 1.1;
    ctx.fillStyle = '#16a39a'; ctx.fillRect(W / 2 - 110 * s, lastY + 16 * s, 220 * s, 6 * s);
    const subY = lastY + 52 * s;
    const sub = (N.sub || '').trim();
    if (sub) {
      const ss = fitOneLine(ctx, sub, cw - 30 * s, 29 * s, 15 * s, (sz) => sansFont(700, sz));
      ctx.font = sansFont(700, ss); ctx.fillStyle = '#0f8f8a'; ctx.fillText(sub, W / 2, subY);
    }
    const photoTop = subY + 26 * s, ph = 452 * s, pfw = cw - 14 * s, pfx = M + 7 * s;
    ctx.save();
    ctx.shadowColor = 'rgba(40,34,20,0.3)'; ctx.shadowBlur = 18 * s; ctx.shadowOffsetY = 8 * s;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(pfx, photoTop, pfw, ph);
    ctx.restore();
    const wcfg = { photoPaper: [250, 248, 242], photoInk: [28, 30, 38], photoContrast: 1.1, photoBright: 0.0, halftoneCell: 3.6 };
    drawHalftonePhoto(ctx, pfx + 10 * s, photoTop + 10 * s, pfw - 20 * s, ph - 20 * s, src, wcfg, s, true);
    ctx.strokeStyle = '#16a39a'; ctx.lineWidth = Math.max(1, 2.4 * s); ctx.strokeRect(pfx, photoTop, pfw, ph);
    ctx.save(); ctx.translate(pfx + 54 * s, photoTop + 54 * s); ctx.rotate(-0.18);
    ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.arc(0, 0, 38 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff7e4'; ctx.lineWidth = 3 * s; ctx.stroke();
    ctx.fillStyle = '#fff7e4'; ctx.font = sansFont(900, 17 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(pick('주말', 'WEEKEND', '週末'), 0, 1 * s);
    ctx.restore();
    const cy = photoTop + ph + 34 * s;
    const cap = (N.caption || '').trim();
    if (cap) {
      const cs = fitOneLine(ctx, '● ' + cap, cw - 12 * s, 23 * s, 13 * s, (sz) => sansFont(700, sz));
      ctx.font = sansFont(700, cs); ctx.fillStyle = '#20242c'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('● ' + cap, M + 4 * s, cy);
    }
    const boxTop = cy + 24 * s, boxH = H - boxTop - 42 * s, gap = 16 * s, bw = (cw - gap) / 2;
    const tints = ['#e8f6f4', '#fff0e2'];
    const hdrs = ['#0f8f8a', '#ff8a3d'];
    const bt = [pick('주말 특집', 'WEEKEND FEATURE', '週末特集'), pick('컬러 화보', 'COLOR STORY', 'カラーグラビア')];
    for (let c = 0; c < 2; c++) {
      const bx = M + c * (bw + gap);
      ctx.fillStyle = tints[c]; ctx.fillRect(bx, boxTop, bw, boxH);
      ctx.strokeStyle = 'rgba(27,29,34,0.22)'; ctx.lineWidth = Math.max(1, 1.4 * s); ctx.strokeRect(bx, boxTop, bw, boxH);
      ctx.fillStyle = hdrs[c]; ctx.fillRect(bx, boxTop, 8 * s, boxH);
      ctx.fillStyle = '#1b1d22'; ctx.font = sansFont(800, 20 * s); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(bt[c], bx + 22 * s, boxTop + 34 * s);
      ctx.fillStyle = hdrs[c]; ctx.fillRect(bx + 22 * s, boxTop + 44 * s, 58 * s, 3 * s);
      const fs = 18 * s, lh = 25.5 * s;
      ctx.font = sansFont(500, fs); ctx.fillStyle = '#2b2f38';
      const maxLines = Math.max(1, Math.floor((boxH - 64 * s) / lh));
      const lines = newsBodyLines(ctx, bw - 40 * s, maxLines);
      for (let r = 0; r < maxLines; r++) {
        if (!lines[r]) break;
        ctx.fillText(lines[r], bx + 22 * s, boxTop + 68 * s + r * lh);
      }
    }
    drawPaperTexture(ctx, L, 6, 0.06, 0.02);
    drawEdgeAging(ctx, L, 0.32, '100,80,50');
  }

  /* ── 신문 스타일 ⑤ 복고 타블로이드: 전면 사진 + 강한 테두리·바코드 ── */
  function drawNewsTabloidPage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, N = state.news;
    const M = 44 * s, cw = W - 2 * M;
    ctx.fillStyle = '#ffe14a'; ctx.fillRect(0, 0, W, H);
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, 'rgba(255,255,255,0.18)'); bg.addColorStop(0.5, 'rgba(255,225,74,0)'); bg.addColorStop(1, 'rgba(255,180,30,0.25)');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#121212'; ctx.lineWidth = 10 * s; ctx.strokeRect(8 * s, 8 * s, W - 16 * s, H - 16 * s);
    ctx.fillStyle = '#121212'; ctx.fillRect(M, 40 * s, cw, 132 * s);
    ctx.fillStyle = '#ffe14a'; ctx.fillRect(M, 40 * s, cw, 10 * s); ctx.fillRect(M, 162 * s, cw, 10 * s);
    const mast = (N.masthead || '').trim() || pick('특종 일보', 'THE SCOOP', '特ダネ日報');
    const ms = fitOneLine(ctx, mast, cw - 60 * s, 92 * s, 44 * s, (sz) => sansFont(900, sz));
    ctx.font = sansFont(900, ms); ctx.fillStyle = '#ffe14a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(mast, W / 2, 110 * s);
    ctx.fillStyle = '#ff2e2e'; ctx.fillRect(M, 182 * s, cw, 42 * s);
    ctx.fillStyle = '#ffffff'; ctx.font = sansFont(800, 21 * s); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    drawTracked(ctx, pick('세상에 없던 충격 보도', 'THE STORY NOBODY EXPECTED', '誰も知らなかった衝撃取材'), M + 14 * s, 204 * s, 3 * s, 'left');
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffe14a'; ctx.font = sansFont(800, 20 * s);
    ctx.fillText(pick('제1면', 'PAGE 1', '第1面'), W - M - 12 * s, 204 * s);
    const head = (N.headline || '').trim() || pick('단독! 오늘의 주인공', 'EXCLUSIVE! The Star of Today', '独占！今日の主役');
    const hf = fitWrapped(ctx, head, cw, 2, 104 * s, 46 * s, (sz) => sansFont(900, sz));
    const hy = 244 * s + hf.size * 0.9;
    hf.lines.forEach((ln, i) => {
      ctx.font = sansFont(900, hf.size);
      ctx.lineWidth = 12 * s; ctx.strokeStyle = '#ffffff'; ctx.lineJoin = 'round'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.strokeText(ln, W / 2, hy + i * hf.size * 1.02);
      ctx.fillStyle = '#121212'; ctx.fillText(ln, W / 2, hy + i * hf.size * 1.02);
    });
    const subY = hy + (hf.lines.length - 1) * hf.size * 1.02 + 40 * s;
    const sub = (N.sub || '').trim();
    if (sub) {
      const ss = fitOneLine(ctx, sub, cw - 20 * s, 28 * s, 15 * s, (sz) => sansFont(800, sz));
      ctx.font = sansFont(800, ss); ctx.fillStyle = '#121212'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(sub, W / 2, subY);
    }
    const photoTop = subY + 20 * s, ph = 560 * s;
    ctx.fillStyle = '#121212'; ctx.fillRect(M - 8 * s, photoTop - 8 * s, cw + 16 * s, ph + 16 * s);
    const tcfg = { photoPaper: [248, 246, 240], photoInk: [20, 20, 22], photoContrast: 1.2, photoBright: 0.01, halftoneCell: 4.0 };
    drawHalftonePhoto(ctx, M, photoTop, cw, ph, src, tcfg, s, true);
    ctx.strokeStyle = '#ff2e2e'; ctx.lineWidth = 5 * s; ctx.strokeRect(M + 12 * s, photoTop + 12 * s, cw - 24 * s, ph - 24 * s);
    ctx.save(); ctx.translate(M + 108 * s, photoTop + 104 * s); ctx.rotate(-0.2);
    ctx.fillStyle = '#ff2e2e'; ctx.beginPath();
    const spikes = 12;
    for (let i = 0; i < spikes * 2; i++) {
      const ang = (i / (spikes * 2)) * Math.PI * 2, rr = i % 2 === 0 ? 88 * s : 62 * s;
      const x = Math.cos(ang) * rr, y = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 3 * s; ctx.stroke();
    ctx.fillStyle = '#ffe14a'; ctx.font = sansFont(900, 34 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(pick('특종!', 'SCOOP!', '特ダネ！'), 0, 2 * s);
    ctx.restore();
    const capY = photoTop + ph + 12 * s;
    ctx.fillStyle = '#121212'; ctx.fillRect(M, capY, cw, 46 * s);
    const cap = (N.caption || '').trim();
    if (cap) {
      const cs = fitOneLine(ctx, '▶ ' + cap, cw - 28 * s, 24 * s, 13 * s, (sz) => sansFont(800, sz));
      ctx.font = sansFont(800, cs); ctx.fillStyle = '#ffe14a'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('▶ ' + cap, M + 14 * s, capY + 24 * s);
    }
    const colTop = capY + 64 * s, colBottom = H - 40 * s;
    const colW = cw * 0.64, gap = 22 * s;
    const fs = 19 * s, lh = 26 * s;
    ctx.font = sansFont(600, fs);
    const maxLines = Math.max(1, Math.floor((colBottom - colTop) / lh));
    const lines = newsBodyLines(ctx, colW, maxLines);
    ctx.fillStyle = '#121212'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    for (let r = 0; r < maxLines; r++) {
      const ln = lines[r]; if (!ln) break;
      ctx.fillText(ln, M, colTop + (r + 1) * lh - 6 * s);
    }
    ctx.fillStyle = '#121212'; ctx.fillRect(M + colW + gap / 2, colTop, 3 * s, colBottom - colTop);
    const bcX = M + colW + gap + 6 * s, bcW = cw - colW - gap - 6 * s;
    drawBarcode(ctx, bcX, colBottom - 120 * s, bcW, 120 * s, s, '9 781995 121900');
    ctx.fillStyle = '#121212'; ctx.font = sansFont(900, 17 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(pick('단독 보도', 'EXCLUSIVE', '独占報道'), bcX + bcW / 2, colBottom - 148 * s);
    drawPaperTexture(ctx, L, 9, 0.08, 0.02);
  }

  /* ════════════════════════════ 브로마이드 ════════════════════════════ */
  const BROMIDE_STYLES = {
    teen: {
      label: '90s 하이틴', bg1: '#ffd447', bg2: '#ff9a3d', bg3: '#ff7a2f', ink: '#2a1608', accent: '#e2342b', cream: '#fff4d6',
      titleMain: '#fff4d6', titleStroke: '#2a1608', titleShadow: '#b3261c', subStyle: 'band', subBg: '#e2342b', subInk: '#fff4d6', tape: 'rgba(255,241,170,0.62)',
    },
    cinema: {
      label: '명화 극장', bg1: '#1b2c56', bg2: '#0c1428', bg3: '#14213f', ink: '#f4e3b2', accent: '#d8ae55', cream: '#f4e3b2',
      titleMain: '#f0d488', titleStroke: 'rgba(0,0,0,0)', titleShadow: 'rgba(0,0,0,0.55)', subStyle: 'gold', subBg: 'rgba(216,174,85,0.16)', subInk: '#ecd28f', tape: 'rgba(245,235,200,0.4)',
    },
    idol: {
      label: '80s 아이돌', bg1: '#fff6e8', bg2: '#ffe4d3', bg3: '#ffd8c0', ink: '#2b2a55', accent: '#ff6b4a', cream: '#ffffff', mint: '#6fd6c4',
      titleMain: '#2b2a55', titleStroke: '#ffffff', titleShadow: '#ff8a5c', subStyle: 'band', subBg: '#ff6b4a', subInk: '#ffffff', tape: 'rgba(255,236,180,0.62)',
    },
    concert: {
      label: '콘서트 기념', bg1: '#1a0b3b', bg2: '#3a0f5e', bg3: '#0b0620', ink: '#ffe9ff', accent: '#ff4fd8', cream: '#ffffff',
      titleMain: '#ffffff', titleStroke: 'rgba(0,0,0,0)', titleShadow: '#7a18c9', subStyle: 'band', subBg: '#ff4fd8', subInk: '#16061f', tape: 'rgba(120,240,255,0.45)',
    },
    mono: {
      label: '흑백 화보', bg1: '#f4f2ee', bg2: '#e2dfd9', bg3: '#cfcbc4', ink: '#141414', accent: '#141414', cream: '#ffffff',
      titleMain: '#141414', titleStroke: 'rgba(0,0,0,0)', titleShadow: 'rgba(0,0,0,0.18)', subStyle: 'gold', subBg: '#141414', subInk: '#f4f2ee', tape: 'rgba(255,255,255,0.55)',
    },
  };

  function drawTape(ctx, cx, cy, rot, color, s) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    const tw = 150 * s, th = 44 * s;
    const g = ctx.createLinearGradient(0, -th / 2, 0, th / 2);
    g.addColorStop(0, color); g.addColorStop(0.5, 'rgba(255,255,255,0.34)'); g.addColorStop(1, color);
    ctx.fillStyle = g;
    ctx.shadowColor = 'rgba(0,0,0,0.2)'; ctx.shadowBlur = 4 * s; ctx.shadowOffsetY = 1 * s;
    ctx.fillRect(-tw / 2, -th / 2, tw, th);
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1 * s;
    ctx.strokeRect(-tw / 2 + 1, -th / 2 + 1, tw - 2, th - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(-tw / 2, -1.5 * s, tw, 3 * s);
    ctx.restore();
  }

  function drawBromidePage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale;
    const cfg = BROMIDE_STYLES[state.bromide.style] || BROMIDE_STYLES.teen;
    const B = state.bromide;
    const style = state.bromide.style;

    // 배경
    const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
    bg.addColorStop(0, cfg.bg1); bg.addColorStop(0.55, cfg.bg2); bg.addColorStop(1, cfg.bg3);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    if (style === 'teen') {
      // 태양 광선 버스트
      ctx.save();
      ctx.translate(W / 2, H * 0.34);
      for (let i = 0; i < 26; i++) {
        const a0 = (i / 26) * Math.PI * 2, a1 = a0 + Math.PI / 26;
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a0) * W * 1.2, Math.sin(a0) * H * 1.2);
        ctx.lineTo(Math.cos(a1) * W * 1.2, Math.sin(a1) * H * 1.2);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,246,214,0.2)' : 'rgba(226,52,43,0.08)';
        ctx.fill();
      }
      ctx.restore();
      // 하단 사선 스트라이프
      ctx.save();
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(226,52,43,0.22)' : 'rgba(255,244,214,0.2)';
        ctx.beginPath();
        const x = -H + i * 120 * s;
        ctx.moveTo(x, H); ctx.lineTo(x + 60 * s, H); ctx.lineTo(x + 60 * s + 180 * s, H - 180 * s); ctx.lineTo(x + 180 * s, H - 180 * s);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    } else if (style === 'cinema') {
      // 스포트라이트
      const sp = ctx.createRadialGradient(W / 2, H * 0.34, 40 * s, W / 2, H * 0.4, W * 0.85);
      sp.addColorStop(0, 'rgba(255,226,160,0.22)'); sp.addColorStop(0.6, 'rgba(40,70,140,0.12)'); sp.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = sp; ctx.fillRect(0, 0, W, H);
      // 골드 이중 프레임
      ctx.strokeStyle = cfg.accent; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.strokeRect(28 * s, 28 * s, W - 56 * s, H - 56 * s);
      ctx.strokeStyle = rgba(cfg.accent, 0.55); ctx.lineWidth = Math.max(1, 1.2 * s); ctx.strokeRect(42 * s, 42 * s, W - 84 * s, H - 84 * s);
      // 모서리 다이아몬드
      [[28, 28], [W - 28, 28], [28, H - 28], [W - 28, H - 28]].forEach(([x, y]) => drawStar(ctx, x, y, 13 * s, cfg.accent, 4));
    } else if (style === 'idol') {
      // 민트 폴카 도트
      ctx.save();
      const rnd = prng(771);
      for (let i = 0; i < 120; i++) {
        const x = rnd() * W, y = rnd() * H, r = (3 + rnd() * 7) * s;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(111,214,196,0.45)' : 'rgba(255,107,74,0.22)';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      // 코너 사선 리본
      ctx.fillStyle = 'rgba(111,214,196,0.85)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(250 * s, 0); ctx.lineTo(0, 250 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,138,92,0.75)';
      ctx.beginPath(); ctx.moveTo(W, H); ctx.lineTo(W - 230 * s, H); ctx.lineTo(W, H - 230 * s); ctx.closePath(); ctx.fill();
    } else if (style === 'concert') {
      // 무대 스포트라이트 빔(마젠타·시안) + 별빛
      const sg = ctx.createRadialGradient(W / 2, H * 0.62, 30 * s, W / 2, H * 0.6, W * 0.9);
      sg.addColorStop(0, 'rgba(255,120,230,0.28)'); sg.addColorStop(0.55, 'rgba(90,50,180,0.14)'); sg.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      const beams = [[0.22, -0.24, 'rgba(255,79,216,0.36)'], [0.76, 0.22, 'rgba(90,230,255,0.32)'], [0.48, -0.05, 'rgba(255,240,180,0.22)'], [0.9, 0.42, 'rgba(180,120,255,0.28)']];
      beams.forEach(([bx, dir, col]) => {
        const topX = bx * W, tg = ctx.createLinearGradient(topX, 0, W / 2, H);
        tg.addColorStop(0, col); tg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = tg; ctx.beginPath();
        ctx.moveTo(topX - 26 * s, 0); ctx.lineTo(topX + 26 * s, 0); ctx.lineTo(W / 2 + dir * W + 250 * s, H); ctx.lineTo(W / 2 + dir * W - 250 * s, H);
        ctx.closePath(); ctx.fill();
      });
      ctx.restore();
      const rnd = prng(1996);
      for (let i = 0; i < 70; i++) {
        const x = rnd() * W, y = rnd() * H, r = (1.5 + rnd() * 3.5) * s;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.85)' : (i % 3 === 1 ? 'rgba(255,120,230,0.7)' : 'rgba(110,235,255,0.7)');
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      // 하단 무대 그리드
      ctx.strokeStyle = 'rgba(110,235,255,0.22)'; ctx.lineWidth = Math.max(1, 1.2 * s);
      for (let i = 0; i < 7; i++) ctx.beginPath(), ctx.moveTo(W / 2 + (i - 3) * 46 * s, H * 0.86), ctx.lineTo(W / 2 + (i - 3) * 190 * s, H), ctx.stroke();
      for (let i = 0; i < 4; i++) ctx.beginPath(), ctx.moveTo(0, H * 0.86 + i * 22 * s), ctx.lineTo(W, H * 0.86 + i * 22 * s), ctx.stroke();
    } else {
      // 흑백 화보: 그레이지 종이 + 얇은 이중 프레임
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(0, 0, W, H * 0.4);
      ctx.strokeStyle = 'rgba(20,20,20,0.82)'; ctx.lineWidth = Math.max(1.5, 2.6 * s); ctx.strokeRect(30 * s, 30 * s, W - 60 * s, H - 60 * s);
      ctx.strokeStyle = 'rgba(20,20,20,0.35)'; ctx.lineWidth = Math.max(1, 1 * s); ctx.strokeRect(42 * s, 42 * s, W - 84 * s, H - 84 * s);
    }
    drawPaperTexture(ctx, L, 5, 0.08, 0.03);

    // 상단 영문 서브타이틀
    const subText = ((B.sub || '').trim() || 'SPECIAL ISSUE').toUpperCase();
    if (cfg.subStyle === 'band') {
      ctx.save();
      ctx.font = sansFont(800, 26 * s);
      let tr = 4 * s;
      let wSub = 0;
      const chars = Array.from(subText);
      chars.forEach((c, i) => { wSub += ctx.measureText(c).width + (i < chars.length - 1 ? tr : 0); });
      const bw = Math.min(W - 200 * s, wSub + 90 * s), bh = 54 * s, bx = W / 2 - bw / 2, by = 92 * s;
      ctx.fillStyle = cfg.subBg; roundRect(ctx, bx, by, bw, bh, 10 * s); ctx.fill();
      ctx.fillStyle = cfg.subInk; ctx.textBaseline = 'middle';
      const sc = clamp((bw - 60 * s) / Math.max(1, wSub), 0.5, 1);
      ctx.font = sansFont(800, 26 * s * sc);
      const tr2 = tr * sc;
      let twt = 0; chars.forEach((c, i) => { twt += ctx.measureText(c).width + (i < chars.length - 1 ? tr2 : 0); });
      drawTracked(ctx, subText, W / 2 - twt / 2, by + bh / 2 + 1 * s, tr2, 'left');
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = cfg.subInk; ctx.textBaseline = 'middle';
      const fs = fitOneLine(ctx, subText, W - 380 * s, 32 * s, 18 * s, (sz) => serifFont(700, sz));
      ctx.font = serifFont(700, fs);
      let twt = 0; const chars = Array.from(subText); chars.forEach((c) => { twt += ctx.measureText(c).width + 5 * s; }); twt -= 5 * s;
      const wDrawn = drawTracked(ctx, subText, W / 2, 124 * s, 5 * s, 'center');
      ctx.fillStyle = rgba(cfg.accent, 0.7);
      ctx.fillRect(W / 2 - wDrawn / 2 - 120 * s, 123 * s, 84 * s, 1.6 * s);
      ctx.fillRect(W / 2 + wDrawn / 2 + 36 * s, 123 * s, 84 * s, 1.6 * s);
      drawStar(ctx, W / 2 - wDrawn / 2 - 28 * s, 123 * s, 9 * s, cfg.accent, 4);
      drawStar(ctx, W / 2 + wDrawn / 2 + 28 * s, 123 * s, 9 * s, cfg.accent, 4);
      ctx.restore();
    }

    // 사진 프린트 (약하게 기울인 흰 테두리)
    const rot = style === 'teen' ? -0.03 : style === 'idol' ? 0.026 : style === 'concert' ? -0.012 : 0;
    const cxP = W / 2, cyP = 640 * s;
    const ow = 860 * s, oh = 920 * s;
    ctx.save();
    ctx.translate(cxP, cyP); ctx.rotate(rot);
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 34 * s; ctx.shadowOffsetY = 16 * s;
    ctx.fillStyle = '#fbf8f1'; ctx.fillRect(-ow / 2, -oh / 2, ow, oh);
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    const ipx = -ow / 2 + 24 * s, ipy = -oh / 2 + 24 * s, ipw = ow - 48 * s, iph = oh - 48 * s;
    ctx.save(); ctx.beginPath(); ctx.rect(ipx, ipy, ipw, iph); ctx.clip();
    if (style === 'mono' && typeof ctx.filter === 'string') {
      ctx.filter = 'grayscale(1) contrast(1.14) brightness(1.02)';
      drawGradedPhoto(ctx, ipx, ipy, ipw, iph, src, 0.4);
      ctx.filter = 'none';
    } else {
      drawGradedPhoto(ctx, ipx, ipy, ipw, iph, src, 0.4);
    }
    if (style === 'concert') { ctx.fillStyle = 'rgba(255,90,220,0.10)'; ctx.fillRect(ipx, ipy, ipw, iph); ctx.fillStyle = 'rgba(80,220,255,0.08)'; ctx.fillRect(ipx, ipy, ipw, iph * 0.5); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = Math.max(1, 1.4 * s); ctx.strokeRect(ipx, ipy, ipw, iph);
    ctx.restore();

    // 네 귀퉁이 스카치테이프
    const leftX = 108 * s, rightX = W - 108 * s, topY = 190 * s, botY = 1090 * s;
    drawTape(ctx, leftX, topY, -0.66, cfg.tape, s);
    drawTape(ctx, rightX, topY, 0.66, cfg.tape, s);
    drawTape(ctx, leftX, botY, 0.66, cfg.tape, s);
    drawTape(ctx, rightX, botY, -0.66, cfg.tape, s);

    // 스타일 장식
    if (style === 'teen') {
      drawStar(ctx, 120 * s, 1140 * s, 26 * s, '#fff4d6');
      drawStar(ctx, W - 118 * s, 1130 * s, 20 * s, '#2a1608');
      drawStar(ctx, 170 * s, 1090 * s, 12 * s, '#e2342b');
    } else if (style === 'idol') {
      drawStar(ctx, 118 * s, 1140 * s, 24 * s, cfg.mint, 4);
      drawStar(ctx, W - 128 * s, 1128 * s, 28 * s, cfg.accent, 4);
      drawStar(ctx, W - 200 * s, 1168 * s, 14 * s, '#ffd23f', 4);
    } else if (style === 'concert') {
      // 콘서트 기념 티켓 스텁 + 네온 별
      drawStar(ctx, 120 * s, 1136 * s, 26 * s, '#59e6ff', 4);
      drawStar(ctx, W - 122 * s, 1128 * s, 30 * s, '#ff4fd8', 4);
      drawStar(ctx, W - 204 * s, 1168 * s, 14 * s, '#fff2a8', 4);
      ctx.save(); ctx.translate(W - 150 * s, 120 * s); ctx.rotate(0.12);
      ctx.fillStyle = '#ff4fd8'; roundRect(ctx, -120 * s, -22 * s, 240 * s, 44 * s, 8 * s); ctx.fill();
      ctx.fillStyle = '#16061f'; ctx.font = sansFont(900, 17 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ADMIT ONE · LIVE 1996', 0, 1 * s);
      ctx.restore();
    } else {
      drawStar(ctx, 120 * s, 1130 * s, 16 * s, cfg.accent, 4);
      drawStar(ctx, W - 120 * s, 1130 * s, 16 * s, cfg.accent, 4);
      ctx.fillStyle = 'rgba(20,20,20,0.65)'; ctx.font = serifFont(700, 20 * s); ctx.textAlign = 'center';
      ctx.fillText('PORTRAIT · MONO EDITION', W / 2, 1200 * s);
    }

    // 하단 대제목
    const title = (B.title || '').trim() || pick('오늘의 주인공', 'STAR OF TODAY', '今日の主役');
    const tf = (sz) => (style === 'cinema' || style === 'mono') ? serifFont(800, sz) : sansFont(900, sz);
    const ts = fitOneLine(ctx, title, W - 150 * s, 156 * s, 56 * s, tf);
    ctx.font = tf(ts);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const titleY = 1284 * s;
    // 그림자
    ctx.fillStyle = cfg.titleShadow;
    ctx.fillText(title, W / 2 + 6 * s, titleY + 8 * s);
    if (style === 'teen' || style === 'idol') {
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, 10 * s); ctx.strokeStyle = cfg.titleStroke;
      ctx.strokeText(title, W / 2, titleY);
    } else if (style === 'cinema') {
      ctx.shadowColor = 'rgba(216,174,85,0.55)'; ctx.shadowBlur = 14 * s;
    } else if (style === 'concert') {
      ctx.shadowColor = 'rgba(255,79,216,0.75)'; ctx.shadowBlur = 22 * s;
    }
    ctx.fillStyle = cfg.titleMain;
    ctx.fillText(title, W / 2, titleY);
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';

    // 타이틀 아래 장식
    if (style === 'cinema') {
      ctx.fillStyle = rgba(cfg.accent, 0.75);
      ctx.fillRect(W / 2 - 260 * s, 1320 * s, 220 * s, 1.6 * s);
      ctx.fillRect(W / 2 + 40 * s, 1320 * s, 220 * s, 1.6 * s);
      drawStar(ctx, W / 2, 1320 * s, 12 * s, cfg.accent, 4);
    } else if (style === 'concert') {
      ctx.fillStyle = 'rgba(110,235,255,0.8)'; ctx.fillRect(W / 2 - 240 * s, 1322 * s, 480 * s, 2 * s);
    } else if (style === 'mono') {
      ctx.fillStyle = 'rgba(20,20,20,0.5)'; ctx.fillRect(W / 2 - 200 * s, 1322 * s, 400 * s, 1.6 * s);
    }
    ctx.fillStyle = rgba(style === 'cinema' ? '#f4e3b2' : style === 'idol' ? '#2b2a55' : style === 'mono' ? '#141414' : '#fff4d6', 0.85);
    ctx.font = sansFont(700, 22 * s);
    drawTracked(ctx, style === 'concert' ? '· LIVE TOUR 1996 · RETRO POSTER ·' : '· 1996 · RETRO POSTER ·', W / 2, 1368 * s, 4 * s, 'center');

    // 접힌 십자 자국 · 인쇄 질감
    drawFold(ctx, W, H, s, 0.36);
    drawPaperTexture(ctx, L, 8, 0.1, 0.025);
    drawEdgeAging(ctx, L, 0.4, '60,40,20');
  }

  /* ════════════════════════════ 잡지 표지 ════════════════════════════ */
  const MAG_STYLES = {
    fashion: {
      label: '패션 모던', bg: '#f7f5f0', ink: '#111114', sub: '#5c5c63', accent: '#e03a2f', rule: 'rgba(17,17,20,0.85)',
      mastFont: 'sans', titleCol: '#ffffff', scrim: 'rgba(0,0,0,', teasers: ['새로운 계절을 입다', '스타일의 모든 것'], teasersEn: ['Wear the New Season', 'All About Style'], teasersJa: ['新しい季節を着る', 'スタイルのすべて'], tagline: 'STYLE & CULTURE', photoRadius: 4, frame: 'line',
    },
    interview: {
      label: '인물 인터뷰', bg: '#f3e4c8', ink: '#3b2414', sub: '#7b5a3c', accent: '#c4621d', rule: 'rgba(59,36,20,0.8)',
      mastFont: 'serif', titleCol: '#fff7e8', scrim: 'rgba(40,20,5,', teasers: ['가장 따뜻한 겨울 이야기', '그 사람의 하루를 들여다보다'], teasersEn: ['The Warmest Winter Story', 'A Day in Their Life'], teasersJa: ['いちばん温かい冬の話', 'あの人の一日をのぞく'], tagline: 'PEOPLE & STORY', photoRadius: 26, frame: 'cream',
    },
    cinema: {
      label: '시네마 룩', bg: '#17171c', ink: '#e8c67a', sub: '#a9905a', accent: '#d9a441', rule: 'rgba(232,198,122,0.75)',
      mastFont: 'sans', titleCol: '#f6e7bc', scrim: 'rgba(8,8,12,', teasers: ['스크린 밖의 명장면', '이 달의 컬렉션'], teasersEn: ['Great Scenes Off Screen', 'This Month’s Collection'], teasersJa: ['スクリーンの外の名場面', '今月のコレクション'], tagline: 'CINEMA & BOOK', photoRadius: 6, frame: 'gold',
    },
    street: {
      label: '스트릿 매거진', bg: '#ffd93b', ink: '#101014', sub: '#3b3210', accent: '#ff3b30', rule: 'rgba(16,16,20,0.9)',
      mastFont: 'sans', titleCol: '#ffffff', scrim: 'rgba(16,16,20,', teasers: ['이번 달의 스트릿', '힙한 거리의 모든 것'], teasersEn: ['This Month on the Street', 'All About the Cool Blocks'], teasersJa: ['今月のストリート', 'かっこいい街のすべて'], tagline: 'STREET & YOUTH', photoRadius: 0, frame: 'thick',
    },
    travel: {
      label: '여행 에세이', bg: '#eaf4f6', ink: '#1f4d5c', sub: '#5f8791', accent: '#ff9d5c', rule: 'rgba(31,77,92,0.5)',
      mastFont: 'serif', titleCol: '#ffffff', scrim: 'rgba(20,58,66,', teasers: ['바람 따라 걸은 길', '기억에 남는 풍경'], teasersEn: ['A Path Taken by the Breeze', 'Scenery Worth Remembering'], teasersJa: ['風に誘われた道', '心に残る景色'], tagline: 'TRAVEL ESSAY', photoRadius: 22, frame: 'white',
    },
  };

  function drawBarcode(ctx, x, y, w, h, s, digits) {
    ctx.save();
    ctx.fillStyle = '#fbfaf6'; roundRect(ctx, x, y, w, h, 6 * s); ctx.fill();
    const rnd = prng(20261219);
    const barTop = y + 12 * s, barH = h - 44 * s;
    let bx = x + 16 * s;
    ctx.fillStyle = '#151517';
    while (bx < x + w - 16 * s) {
      const bw = (1 + Math.floor(rnd() * 3)) * 3.2 * s;
      if (bx + bw > x + w - 16 * s) break;
      ctx.fillRect(bx, barTop, bw, barH);
      bx += bw + (1 + Math.floor(rnd() * 2)) * 3.2 * s;
    }
    ctx.fillStyle = '#151517';
    ctx.font = sansFont(600, 19 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(digits, x + w / 2, y + h - 12 * s);
    ctx.restore();
  }

  function drawMagazinePage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale;
    const cfg = MAG_STYLES[state.magazine.style] || MAG_STYLES.fashion;
    const G = state.magazine;
    const style = state.magazine.style || 'fashion';
    const M = 56 * s;
    ctx.fillStyle = cfg.bg; ctx.fillRect(0, 0, W, H);
    if (style === 'street') {
      // 거리 매거진: 대각선 블랙 스트라이프 + 하프톤 도트 장식
      ctx.save();
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(16,16,20,0.12)' : 'rgba(255,59,48,0.12)';
        ctx.beginPath();
        const x = -H + i * 170 * s;
        ctx.moveTo(x, 0); ctx.lineTo(x + 76 * s, 0); ctx.lineTo(x + 76 * s + 520 * s, 520 * s); ctx.lineTo(x + 520 * s, 520 * s);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    } else if (style === 'travel') {
      // 여행 에세이: 부드러운 햇살 원 + 구름 + 점선 비행 경로
      const sun = ctx.createRadialGradient(W - 130 * s, 130 * s, 10 * s, W - 130 * s, 130 * s, 300 * s);
      sun.addColorStop(0, 'rgba(255,214,150,0.55)'); sun.addColorStop(1, 'rgba(255,214,150,0)');
      ctx.fillStyle = sun; ctx.fillRect(0, 0, W, 460 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      [[120, 880, 86, 30], [330, 930, 120, 34], [W - 150, 1010, 74, 26]].forEach(([cx, cy, rx, ry]) => { ctx.beginPath(); ctx.ellipse(cx * s, cy * s, rx * s, ry * s, 0, 0, Math.PI * 2); ctx.fill(); });
      ctx.save(); ctx.strokeStyle = 'rgba(31,77,92,0.42)'; ctx.lineWidth = Math.max(1.5, 2.4 * s); ctx.setLineDash([9 * s, 11 * s]);
      ctx.beginPath(); ctx.moveTo(70 * s, 1090 * s); ctx.quadraticCurveTo(W * 0.45, 930 * s, W - 90 * s, 1020 * s); ctx.stroke();
      ctx.restore();
      ctx.save(); ctx.translate(W - 120 * s, 1020 * s); ctx.rotate(0.5);
      ctx.fillStyle = '#ff9d5c'; ctx.beginPath(); ctx.moveTo(0, -16 * s); ctx.lineTo(10 * s, 12 * s); ctx.lineTo(0, 6 * s); ctx.lineTo(-10 * s, 12 * s); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // 상단 스트립
    ctx.fillStyle = cfg.sub; ctx.font = sansFont(700, 22 * s); ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left'; ctx.fillText('VOL.12 · 2026.12', M, 98 * s);
    ctx.textAlign = 'center'; ctx.fillText('SPECIAL EDITION', W / 2, 98 * s);
    ctx.textAlign = 'right'; ctx.fillText(pick('5,000원', '5,000 WON', '500円'), W - M, 98 * s);
    ctx.fillStyle = cfg.rule; ctx.fillRect(M, 116 * s, W - 2 * M, Math.max(1, 1.6 * s));

    // 마스트헤드
    const mast = (G.masthead || '').trim() || 'RETRO';
    const mastFontFn = (sz) => cfg.mastFont === 'serif' ? serifFont(800, sz) : sansFont(900, sz);
    const ms = fitOneLine(ctx, mast, W - 2 * M - 16 * s, 214 * s, 64 * s, mastFontFn);
    ctx.font = mastFontFn(ms);
    ctx.fillStyle = cfg.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const mastBase = 128 * s + ms * 0.88;
    ctx.shadowColor = rgba(cfg.ink, 0.16); ctx.shadowBlur = 1.2 * s;
    if (style === 'street') {
      // 스트릿: 오프셋 레드 섀도우 + 블랙 마스트헤드
      const wt0 = ctx.measureText(mast).width;
      const tr0 = Math.min(14 * s, Math.max(2 * s, (W - 2 * M - 16 * s - wt0) / Math.max(1, Array.from(mast).length)));
      ctx.save(); ctx.fillStyle = cfg.accent; ctx.shadowBlur = 0;
      drawTracked(ctx, mast, W / 2 + 9 * s, mastBase + 9 * s, tr0, 'center');
      ctx.restore();
      ctx.fillStyle = cfg.ink;
      drawTracked(ctx, mast, W / 2, mastBase, tr0, 'center');
    } else if (cfg.mastFont === 'sans') {
      const wt = ctx.measureText(mast).width;
      drawTracked(ctx, mast, W / 2, mastBase, Math.min(14 * s, Math.max(2 * s, (W - 2 * M - 16 * s - wt) / Math.max(1, Array.from(mast).length))), 'center');
    } else {
      ctx.fillText(mast, W / 2, mastBase);
    }
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';

    const photoTop = Math.max(322 * s, mastBase + 14 * s);
    const photoBottom = 1170 * s;
    const px = M, pw = W - 2 * M, ph = photoBottom - photoTop;

    // 사진 프레임
    ctx.save();
    if (cfg.photoRadius > 0) { roundRect(ctx, px, photoTop, pw, ph, cfg.photoRadius * s); ctx.clip(); }
    else { ctx.beginPath(); ctx.rect(px, photoTop, pw, ph); ctx.clip(); }
    drawGradedPhoto(ctx, px, photoTop, pw, ph, src, 0.36);
    // 하단 스크림
    const sg = ctx.createLinearGradient(0, photoBottom - 430 * s, 0, photoBottom);
    sg.addColorStop(0, cfg.scrim + '0)');
    sg.addColorStop(0.55, cfg.scrim + '0.52)');
    sg.addColorStop(1, cfg.scrim + '0.88)');
    ctx.fillStyle = sg; ctx.fillRect(px, photoBottom - 430 * s, pw, 430 * s);
    ctx.restore();

    if (cfg.frame === 'line') { ctx.strokeStyle = cfg.rule; ctx.lineWidth = Math.max(1, 2 * s); ctx.strokeRect(px, photoTop, pw, ph); }
    else if (cfg.frame === 'cream') { ctx.strokeStyle = '#fff8ea'; ctx.lineWidth = Math.max(2, 10 * s); roundRect(ctx, px, photoTop, pw, ph, cfg.photoRadius * s); ctx.stroke(); }
    else if (cfg.frame === 'gold') { ctx.strokeStyle = cfg.accent; ctx.lineWidth = Math.max(1, 2.4 * s); ctx.strokeRect(px + 14 * s, photoTop + 14 * s, pw - 28 * s, ph - 28 * s); }
    else if (cfg.frame === 'thick') {
      ctx.strokeStyle = '#101014'; ctx.lineWidth = Math.max(4, 14 * s); ctx.strokeRect(px - 7 * s, photoTop - 7 * s, pw + 14 * s, ph + 14 * s);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.strokeRect(px + 8 * s, photoTop + 8 * s, pw - 16 * s, ph - 16 * s);
      // 코너 스티커
      ctx.save(); ctx.translate(px + pw - 62 * s, photoTop + 62 * s); ctx.rotate(0.16);
      ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(0, 0, 46 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffe13b'; ctx.lineWidth = 4 * s; ctx.stroke();
      ctx.fillStyle = '#ffe13b'; ctx.font = sansFont(900, 16 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('STREET', 0, 1 * s);
      ctx.restore();
    } else if (cfg.frame === 'white') {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(4, 14 * s); roundRect(ctx, px, photoTop, pw, ph, cfg.photoRadius * s); ctx.stroke();
      ctx.save(); ctx.shadowColor = 'rgba(20,50,60,0.25)'; ctx.shadowBlur = 14 * s; ctx.shadowOffsetY = 5 * s;
      ctx.strokeStyle = 'rgba(31,77,92,0.16)'; ctx.lineWidth = Math.max(1, 1.5 * s); roundRect(ctx, px - 6 * s, photoTop - 6 * s, pw + 12 * s, ph + 12 * s, cfg.photoRadius * s); ctx.stroke();
      ctx.restore();
      // 모서리 마스킹 테이프
      const tape = (cx, cy, rot) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.fillStyle = 'rgba(255,157,92,0.72)'; ctx.fillRect(-56 * s, -15 * s, 112 * s, 30 * s); ctx.fillStyle = 'rgba(255,255,255,0.24)'; ctx.fillRect(-56 * s, -15 * s, 112 * s, 8 * s); ctx.restore(); };
      tape(px + 26 * s, photoTop + 26 * s, -0.66);
      tape(px + pw - 26 * s, photoTop + 26 * s, 0.66);
      // 우표 스탬프
      ctx.save(); ctx.translate(W - M - 46 * s, 286 * s); ctx.rotate(0.1);
      ctx.fillStyle = 'rgba(255,255,255,0.86)'; ctx.fillRect(-54 * s, -38 * s, 108 * s, 76 * s);
      ctx.strokeStyle = '#ff9d5c'; ctx.lineWidth = 3 * s; ctx.strokeRect(-54 * s, -38 * s, 108 * s, 76 * s);
      ctx.fillStyle = '#1f4d5c'; ctx.font = serifFont(800, 17 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('POST', 0, -8 * s); ctx.font = serifFont(700, 14 * s); ctx.fillText('1996', 0, 14 * s);
      ctx.restore();
    }

    // 커버 카피 (사진 아래쪽)
    const cx0 = px + 46 * s, cwW = pw - 92 * s;
    let cy = photoBottom - 42 * s;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = sansFont(600, 25 * s); ctx.fillStyle = 'rgba(255,255,255,0.94)';
    const teasers = lang === 'en' ? (cfg.teasersEn || cfg.teasers) : lang === 'ja' ? (cfg.teasersJa || cfg.teasers) : cfg.teasers;
    for (let i = teasers.length - 1; i >= 0; i--) {
      ctx.fillText('· ' + teasers[i], cx0, cy);
      cy -= 34 * s;
    }
    const title = (G.title || '').trim() || pick('올해의 인물', 'PERSON OF THE YEAR', '今年の人');
    const tf = (sz) => cfg.mastFont === 'serif' ? serifFont(800, sz) : sansFont(900, sz);
    const fit = fitWrapped(ctx, title, cwW, 2, 84 * s, 36 * s, tf);
    const lh = fit.size * 1.08;
    let ty = cy - 22 * s;
    ctx.fillStyle = cfg.titleCol; ctx.textAlign = 'left';
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 9 * s;
    for (let i = fit.lines.length - 1; i >= 0; i--) {
      ctx.font = tf(fit.size);
      ctx.fillText(fit.lines[i], cx0, ty);
      ty -= lh;
    }
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    const topLineBase = ty + lh;
    const kickY = topLineBase - fit.size * 0.98;
    if (kickY > photoTop + 30 * s) {
      ctx.fillStyle = cfg.accent; ctx.fillRect(cx0, kickY - 22 * s, 8 * s, 26 * s);
      ctx.font = sansFont(800, 22 * s); ctx.fillStyle = '#ffffff';
      drawTracked(ctx, 'COVER STORY', cx0 + 18 * s, kickY, 3 * s, 'left');
    }

    // 하단 정보
    const by = 1240 * s;
    ctx.fillStyle = cfg.ink; ctx.font = cfg.mastFont === 'serif' ? serifFont(800, 28 * s) : sansFont(800, 27 * s); ctx.textAlign = 'left';
    ctx.fillText(pick('2026년 12월호', 'December 2026', '2026年12月号'), M + 4 * s, by);
    ctx.fillStyle = cfg.sub; ctx.font = style === 'travel' ? serifFont(700, 21 * s) : sansFont(700, 20 * s);
    drawTracked(ctx, cfg.tagline, M + 4 * s, by + 36 * s, 3 * s, 'left');
    ctx.fillStyle = cfg.accent; ctx.fillRect(M + 4 * s, by + 56 * s, 120 * s, 5 * s);
    if (style === 'travel') {
      ctx.fillStyle = cfg.sub; ctx.font = serifFont(700, 20 * s); ctx.textAlign = 'right';
      ctx.fillText(pick('바람이 머문 자리', 'Where the Breeze Rested', '風が泊まった場所'), W - M - 4 * s, by + 4 * s);
    }

    // 바코드
    drawBarcode(ctx, W - M - 280 * s, 1226 * s, 280 * s, 132 * s, s, '9 772026 121900');

    // 종이 질감 마감
    drawPaperTexture(ctx, L, 6, 0.08, 0.02);
    drawEdgeAging(ctx, L, 0.35, '80,64,40');
  }

  /* ════════════════════════════ 카세트 테이프 자켓 ════════════════════════════ */
  const CASSETTE_STYLES = {
    gayo: {
      label: '90s 가요', desk1: '#232630', desk2: '#111319', deskGlow: 'rgba(255,150,90,0.16)', caseTint: 'rgba(228,238,255,0.10)',
      paper: '#f7ecd4', paper2: '#f0dfbd', ink: '#1f2a5a', accent: '#f26b2a', line: 'rgba(31,42,90,0.22)', lineStrong: 'rgba(242,107,42,0.6)',
      badgeBg: '#1f2a5a', badgeInk: '#f7ecd4', sheen: 'rgba(255,255,255,0.18)', header: '#f26b2a',
    },
    drive: {
      label: '밤 드라이브', desk1: '#12162b', desk2: '#070a16', deskGlow: 'rgba(255,95,162,0.2)', caseTint: 'rgba(180,200,255,0.10)',
      paper: '#151b36', paper2: '#0f1429', ink: '#e9ecff', accent: '#ff5fa2', line: 'rgba(160,190,255,0.2)', lineStrong: 'rgba(255,95,162,0.6)',
      badgeBg: '#ff5fa2', badgeInk: '#12162b', sheen: 'rgba(255,180,230,0.16)', header: '#7de3ff',
    },
    indie: {
      label: '인디 테이프', desk1: '#2a2b24', desk2: '#141510', deskGlow: 'rgba(200,210,140,0.12)', caseTint: 'rgba(240,245,225,0.10)',
      paper: '#f4efdd', paper2: '#e9e2c9', ink: '#2f3424', accent: '#6f7d3c', line: 'rgba(111,125,60,0.3)', lineStrong: 'rgba(176,85,47,0.55)',
      badgeBg: '#6f7d3c', badgeInk: '#f4efdd', sheen: 'rgba(255,255,255,0.14)', header: '#b0552f',
    },
    citypop: {
      label: '네온 시티팝', desk1: '#1a0f3d', desk2: '#08051a', deskGlow: 'rgba(255,90,210,0.24)', caseTint: 'rgba(120,230,255,0.10)',
      paper: '#17123a', paper2: '#0e0a26', ink: '#fdf2ff', accent: '#ff5fd2', line: 'rgba(140,230,255,0.3)', lineStrong: 'rgba(255,95,210,0.72)',
      badgeBg: '#18d7c8', badgeInk: '#0b0620', sheen: 'rgba(140,230,255,0.2)', header: '#18d7c8',
    },
    ballad: {
      label: '크림 발라드', desk1: '#efe2cc', desk2: '#d8c3a3', deskGlow: 'rgba(255,240,210,0.4)', caseTint: 'rgba(255,250,235,0.24)',
      paper: '#fdf6e8', paper2: '#f4e7d0', ink: '#5a3b25', accent: '#c47a4a', line: 'rgba(120,80,50,0.26)', lineStrong: 'rgba(196,122,74,0.62)',
      badgeBg: '#c47a4a', badgeInk: '#fdf6e8', sheen: 'rgba(255,255,255,0.3)', header: '#b05f3c',
    },
  };

  function drawCassettePage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale;
    const style = state.cassette.style || 'gayo';
    const cfg = CASSETTE_STYLES[style] || CASSETTE_STYLES.gayo;
    const C = state.cassette;

    // 1) 데스크 매트
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, cfg.desk1); g.addColorStop(1, cfg.desk2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const mg = ctx.createRadialGradient(W * 0.5, H * 0.42, 40 * s, W * 0.5, H * 0.5, W * 0.85);
    mg.addColorStop(0, cfg.deskGlow); mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg; ctx.fillRect(0, 0, W, H);
    if (style === 'citypop') {
      // 네온 시티팝: 스트라이프 석양 + 원근 그리드
      const sunG = ctx.createLinearGradient(0, 250 * s, 0, 860 * s);
      sunG.addColorStop(0, '#ffe66d'); sunG.addColorStop(0.5, '#ff7a59'); sunG.addColorStop(1, '#ff3fa4');
      ctx.save(); ctx.beginPath(); ctx.arc(W / 2, 600 * s, 360 * s, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = sunG; ctx.fillRect(0, 200 * s, W, 800 * s);
      ctx.fillStyle = '#140a30';
      for (let i = 0; i < 7; i++) ctx.fillRect(W / 2 - 360 * s, 600 * s + i * 42 * s, 720 * s, (8 + i * 3) * s);
      ctx.restore();
      const gg = ctx.createLinearGradient(0, 980 * s, 0, H);
      gg.addColorStop(0, 'rgba(255,63,164,0.36)'); gg.addColorStop(1, 'rgba(24,215,200,0.12)');
      ctx.fillStyle = gg; ctx.fillRect(0, 990 * s, W, H - 990 * s);
      ctx.strokeStyle = 'rgba(120,240,255,0.45)'; ctx.lineWidth = Math.max(1, 1.6 * s);
      for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.moveTo(W / 2, 1000 * s); ctx.lineTo(W / 2 + (i - 7) * 130 * s, H); ctx.stroke(); }
      for (let i = 0; i < 7; i++) { const y = 1000 * s + Math.pow(i / 6, 2) * (H - 1000 * s); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    } else if (style === 'ballad') {
      // 크림 발라드: 부드러운 보케 + 리본
      const rnd = prng(303);
      for (let i = 0; i < 26; i++) {
        const x = rnd() * W, y = rnd() * H, r = (14 + rnd() * 46) * s;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.32)' : 'rgba(255,214,170,0.28)';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(196,122,74,0.35)'; ctx.fillRect(0, 44 * s, W, 10 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(0, 54 * s, W, 5 * s);
    }
    drawPaperTexture(ctx, L, 4, 0.10, 0.03);

    // 2) 케이스
    const cx0 = 140 * s, cy0 = 96 * s, cw = 800 * s, ch = 1248 * s, cr = 38 * s;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 48 * s; ctx.shadowOffsetY = 24 * s;
    ctx.fillStyle = 'rgba(10,12,18,0.72)';
    roundRect(ctx, cx0, cy0, cw, ch, cr); ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, cx0, cy0, cw, ch, cr); ctx.clip();
    const pg = ctx.createLinearGradient(cx0, cy0, cx0 + cw, cy0 + ch);
    pg.addColorStop(0, 'rgba(210,225,255,0.16)'); pg.addColorStop(0.35, 'rgba(255,255,255,0.05)');
    pg.addColorStop(0.6, 'rgba(20,24,34,0.55)'); pg.addColorStop(1, 'rgba(200,215,245,0.12)');
    ctx.fillStyle = pg; ctx.fillRect(cx0, cy0, cw, ch);
    ctx.fillStyle = cfg.caseTint; ctx.fillRect(cx0, cy0, cw, ch);

    // 3) J-카드 종이
    const px0 = 186 * s, py0 = 140 * s, pw = 708 * s, ph = 1150 * s;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14 * s; ctx.shadowOffsetY = 4 * s;
    ctx.fillStyle = cfg.paper; ctx.fillRect(px0, py0, pw, ph); ctx.restore();
    const pgp = ctx.createLinearGradient(px0, py0, px0 + pw, py0 + ph);
    pgp.addColorStop(0, cfg.paper); pgp.addColorStop(1, cfg.paper2);
    ctx.fillStyle = pgp; ctx.fillRect(px0, py0, pw, ph);

    // 4) 앨범 자켓 사진
    const photoH = 690 * s;
    ctx.save(); ctx.beginPath(); ctx.rect(px0, py0, pw, photoH); ctx.clip();
    drawGradedPhoto(ctx, px0, py0, pw, photoH, src, 0.4);
    ctx.restore();
    ctx.strokeStyle = rgba(cfg.ink, 0.32); ctx.lineWidth = Math.max(1, 1.5 * s); ctx.strokeRect(px0, py0, pw, photoH);

    const pb = py0 + photoH;
    // 5) SPEC 배지
    const specs = ['STEREO', 'NORMAL BIAS', 'C-90', 'SIDE A'];
    ctx.textBaseline = 'middle';
    const by = pb + 22 * s, bh = 34 * s;
    let bs = 17 * s;
    ctx.font = sansFont(800, bs);
    let totalW = 0; const bws = specs.map((sp) => { const w = ctx.measureText(sp).width + 22 * s; totalW += w; return w; });
    totalW += 8 * s * (specs.length - 1);
    const maxBW = pw - 68 * s;
    const bk = totalW > maxBW ? maxBW / totalW : 1;
    let bx = px0 + 34 * s + (totalW * bk < maxBW ? (maxBW - totalW * bk) / 2 : 0);
    specs.forEach((sp, i) => {
      const w = bws[i] * bk;
      ctx.fillStyle = cfg.badgeBg; roundRect(ctx, bx, by, w, bh, 5 * s); ctx.fill();
      ctx.fillStyle = cfg.badgeInk; ctx.textAlign = 'center';
      ctx.font = sansFont(800, bs * bk);
      ctx.fillText(sp, bx + w / 2, by + bh / 2 + 1 * s);
      bx += w + 8 * s * bk;
    });

    // 6) 앨범 제목 · 아티스트
    const album = (C.title || '').trim() || pick('우리의 겨울', 'OUR WINTER', '私たちの冬');
    const artist = (C.artist || '').trim() || pick('오늘의 주인공', 'Star of Today', '今日の主役');
    const albumFont = (sz) => style === 'ballad' ? serifFont(800, sz) : sansFont(900, sz);
    const ts = fitOneLine(ctx, album, pw - 76 * s, 64 * s, 30 * s, albumFont);
    ctx.font = albumFont(ts); ctx.fillStyle = cfg.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(album, px0 + 34 * s, pb + 120 * s);
    const as = fitOneLine(ctx, artist, pw - 76 * s, 28 * s, 16 * s, (sz) => sansFont(700, sz));
    ctx.font = sansFont(700, as); ctx.fillStyle = cfg.accent;
    ctx.fillText(artist, px0 + 36 * s, pb + 166 * s);

    // 7) 줄노트 트랙리스트
    const lineX = px0 + 34 * s, lineW = pw - 68 * s;
    const rows = [
      { t: 'SIDE A — TRACK LIST', head: true },
      { t: '01. ' + album },
      { t: pick('02. 그날의 기억', '02. That Day’s Memory', '02. あの日の記憶') },
      { t: pick('03. 겨울 산책', '03. Winter Walk', '03. 冬の散歩') },
      { t: pick('04. 안녕, 옛 친구', '04. Hello, Old Friend', '04. こんにちは、昔の友達') },
    ];
    ctx.lineWidth = Math.max(1, 1.2 * s);
    rows.forEach((row, i) => {
      const lineY = pb + 208 * s + i * 44 * s;
      ctx.strokeStyle = cfg.line;
      ctx.beginPath(); ctx.moveTo(lineX, lineY); ctx.lineTo(lineX + lineW, lineY); ctx.stroke();
      if (row.head) { ctx.font = sansFont(800, 22 * s); ctx.fillStyle = cfg.accent; drawTracked(ctx, row.t, px0 + 42 * s, lineY - 10 * s, 2 * s, 'left'); }
      else {
        const rfs = fitOneLine(ctx, row.t, lineW - 16 * s, 27 * s, 15 * s, (sz) => sansFont(600, sz));
        ctx.font = sansFont(600, rfs); ctx.fillStyle = rgba(cfg.ink, 0.92);
        ctx.fillText(row.t, px0 + 42 * s, lineY - 10 * s);
      }
    });
    ctx.strokeStyle = cfg.lineStrong; ctx.beginPath();
    ctx.moveTo(px0 + 26 * s, pb + 184 * s); ctx.lineTo(px0 + 26 * s, pb + 420 * s); ctx.stroke();

    // 8) 플라스틱 디테일 (힌지 홈 · 측면 리브 · 대각선 아크릴 반사)
    // 왼쪽 힌지 홈
    for (let i = 0; i < 3; i++) {
      const hx = cx0 + 8 * s, hy = cy0 + 230 * s + i * 96 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.34)'; roundRect(ctx, hx, hy, 18 * s, 66 * s, 9 * s); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; roundRect(ctx, hx + 3 * s, hy + 3 * s, 4 * s, 60 * s, 2 * s); ctx.fill();
    }
    // 상단 래치 홈
    ctx.fillStyle = 'rgba(0,0,0,0.32)'; roundRect(ctx, W / 2 - 46 * s, cy0 + 8 * s, 92 * s, 16 * s, 8 * s); ctx.fill();
    // 오른쪽 리브
    for (let i = 0; i < 12; i++) {
      const ry = cy0 + 150 * s + i * 86 * s;
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(cx0 + cw - 26 * s, ry, 16 * s, 4 * s);
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(cx0 + cw - 26 * s, ry + 4 * s, 16 * s, 2 * s);
    }
    // 하단 리브
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(cx0 + 130 * s + i * 90 * s, cy0 + ch - 34 * s, 60 * s, 4 * s);
    }
    // 대각선 아크릴 반사광
    ctx.save();
    const sheen = (x, w, a) => {
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.beginPath();
      ctx.moveTo(x, cy0); ctx.lineTo(x + w, cy0); ctx.lineTo(x + w - 420 * s, cy0 + ch); ctx.lineTo(x - 420 * s, cy0 + ch);
      ctx.closePath(); ctx.fill();
    };
    sheen(cx0 + 420 * s, 120 * s, 0.085);
    sheen(cx0 + 560 * s, 46 * s, 0.10);
    sheen(cx0 - 160 * s, 80 * s, 0.05);
    ctx.restore();
    // 테두리 하이라이트
    ctx.strokeStyle = style === 'citypop' ? 'rgba(120,240,255,0.62)' : style === 'ballad' ? 'rgba(196,122,74,0.5)' : 'rgba(255,255,255,0.24)';
    ctx.lineWidth = Math.max(1, style === 'citypop' ? 3 * s : 2 * s);
    if (style === 'citypop') { ctx.shadowColor = 'rgba(255,95,210,0.8)'; ctx.shadowBlur = 18 * s; }
    roundRect(ctx, cx0 + 1 * s, cy0 + 1 * s, cw - 2 * s, ch - 2 * s, cr); ctx.stroke();
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = Math.max(1, 3 * s);
    roundRect(ctx, cx0 + 5 * s, cy0 + 5 * s, cw - 10 * s, ch - 10 * s, cr - 4 * s); ctx.stroke();
    ctx.restore();

    if (style === 'citypop') {
      // 네온 글로우 프레임 + 반짝이 별
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const ng = ctx.createLinearGradient(0, 0, W, H);
      ng.addColorStop(0, 'rgba(24,215,200,0.16)'); ng.addColorStop(0.5, 'rgba(255,95,210,0.08)'); ng.addColorStop(1, 'rgba(24,215,200,0.14)');
      ctx.fillStyle = ng; ctx.fillRect(0, 0, W, H);
      ctx.restore();
      drawStar(ctx, 70 * s, 70 * s, 22 * s, '#5ff6ff', 4);
      drawStar(ctx, W - 66 * s, 92 * s, 16 * s, '#ff5fd2', 4);
      drawStar(ctx, 74 * s, H - 74 * s, 14 * s, '#ffe66d', 4);
      drawStar(ctx, W - 72 * s, H - 96 * s, 20 * s, '#5ff6ff', 4);
    } else if (style === 'ballad') {
      // 크림 발라드: 따뜻한 비네트 + 리본 하트 스탬프
      const vg = ctx.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.8);
      vg.addColorStop(0, 'rgba(255,250,240,0)'); vg.addColorStop(1, 'rgba(160,110,70,0.26)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.translate(W - 84 * s, H - 84 * s);
      ctx.fillStyle = 'rgba(196,122,74,0.85)'; ctx.beginPath(); ctx.arc(0, 0, 40 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fdf6e8'; ctx.font = serifFont(800, 34 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('♥', 0, 2 * s);
      ctx.restore();
    }
    drawPaperTexture(ctx, L, 7, 0.06, 0.02);
    drawEdgeAging(ctx, L, 0.45, style === 'ballad' ? '120,90,60' : '0,0,0');
  }

  /* ════════════════════════════ 극장 포스터 (70·80년대 전단지) ════════════════════════════ */
  function drawCinemaPosterPage(ctx, L, src) {
    const st = state.cinema.style || 'classic';
    if (st === 'romance') return drawCinemaRomancePage(ctx, L, src);
    if (st === 'noir') return drawCinemaNoirPage(ctx, L, src);
    if (st === 'action') return drawCinemaActionPage(ctx, L, src);
    if (st === 'indie') return drawCinemaIndiePage(ctx, L, src);
    const W = L.W, H = L.H, s = L.scale;
    const C = state.cinema;
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#f0e2bc'); bg.addColorStop(0.5, '#e9d7ab'); bg.addColorStop(1, '#dfc994');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    drawStains(ctx, L, 45, 5, 0.10);
    drawPaperTexture(ctx, L, 2, 0.20, 0.06);

    ctx.strokeStyle = '#b3271b'; ctx.lineWidth = Math.max(2, 5 * s); ctx.strokeRect(34 * s, 34 * s, W - 68 * s, H - 68 * s);
    ctx.strokeStyle = 'rgba(179,39,27,0.65)'; ctx.lineWidth = Math.max(1, 2 * s); ctx.strokeRect(46 * s, 46 * s, W - 92 * s, H - 92 * s);

    // 상단 타이틀 배너
    ctx.fillStyle = '#c3201a'; ctx.fillRect(62 * s, 86 * s, W - 124 * s, 190 * s);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(62 * s, 86 * s, W - 124 * s, 10 * s); ctx.fillRect(62 * s, 266 * s, W - 124 * s, 10 * s);
    drawStar(ctx, 112 * s, 184 * s, 30 * s, '#ffd23f');
    drawStar(ctx, W - 112 * s, 184 * s, 30 * s, '#ffd23f');
    const title = (C.title || '').trim() || pick('겨울의 기적', 'WINTER MIRACLE', '冬の奇跡');
    const ts = fitOneLine(ctx, title, W - 280 * s, 96 * s, 40 * s, (sz) => serifFont(800, sz));
    ctx.font = serifFont(800, ts); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, 8 * s); ctx.strokeStyle = '#1c130c';
    ctx.fillStyle = '#1c130c'; ctx.fillText(title, W / 2 + 5 * s, 184 * s + 5 * s);
    ctx.strokeText(title, W / 2, 184 * s);
    ctx.fillStyle = '#ffd23f'; ctx.fillText(title, W / 2, 184 * s);

    // 사진 (간판 그림 느낌)
    const px = 90 * s, py = 306 * s, pw = 900 * s, ph = 556 * s;
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(px - 12 * s, py - 12 * s, pw + 24 * s, ph + 24 * s);
    ctx.fillStyle = '#1c130c'; ctx.fillRect(px - 5 * s, py - 5 * s, pw + 10 * s, ph + 10 * s);
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    drawGradedPhoto(ctx, px, py, pw, ph, src, 0.4);
    ctx.fillStyle = 'rgba(255,120,40,0.10)'; ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = 'rgba(255,210,63,0.08)'; ctx.fillRect(px, py, pw, ph * 0.45);
    ctx.restore();

    // 빨간 별 도장 (대개봉!)
    ctx.save();
    ctx.translate(px + pw - 98 * s, py + 98 * s); ctx.rotate(-0.2);
    ctx.fillStyle = 'rgba(196,32,26,0.9)'; ctx.beginPath(); ctx.arc(0, 0, 74 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffe9c8'; ctx.lineWidth = Math.max(1.5, 4 * s); ctx.beginPath(); ctx.arc(0, 0, 64 * s, 0, Math.PI * 2); ctx.stroke();
    drawStar(ctx, 0, -34 * s, 14 * s, '#ffe9c8');
    const stampTxt = pick('대개봉!', 'NOW ON!', '大公開！');
    const stSize = fitOneLine(ctx, stampTxt, 104 * s, 30 * s, 16 * s, (sz) => serifFont(800, sz));
    ctx.fillStyle = '#ffe9c8'; ctx.font = serifFont(800, stSize); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(stampTxt, 0, 16 * s);
    ctx.restore();

    // 작은 배지 2종
    const badge = (txt, x, y, rot, bgc, inkc, bc) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.font = serifFont(800, 26 * s);
      const tw = ctx.measureText(txt).width + 38 * s, bh = 44 * s;
      ctx.fillStyle = bgc; ctx.fillRect(-tw / 2, -bh / 2, tw, bh);
      ctx.strokeStyle = bc; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.strokeRect(-tw / 2, -bh / 2, tw, bh);
      ctx.fillStyle = inkc; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, 0, 1 * s);
      ctx.restore();
    };
    badge(pick('절찬 상영중!', 'NOW SHOWING!', '絶賛公開中！'), px + 128 * s, py + 42 * s, -0.05, '#ffd23f', '#1c130c', '#1c130c');
    badge(pick('총천연색!', 'IN FULL COLOR!', '総天然色！'), px + pw - 130 * s, py + ph - 42 * s, 0.05, '#c3201a', '#ffe9c8', '#ffe9c8');

    // 주연 / 감독
    const cast = (C.cast || '').trim() || pick('주연 오늘의 주인공', 'Starring Today’s Star', '主演 今日の主役');
    const cs = fitOneLine(ctx, cast, W - 240 * s, 44 * s, 20 * s, (sz) => serifFont(800, sz));
    ctx.font = serifFont(800, cs); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#1c130c';
    ctx.fillText(cast, W / 2, 928 * s);
    ctx.fillStyle = 'rgba(255,210,63,0.85)'; ctx.fillRect(W / 2 - 260 * s, 938 * s, 520 * s, 6 * s);

    // 한 줄 카피
    const copy = (C.copy || '').trim() || pick('웃음과 감동의 초대작!', 'A heartwarming holiday hit!', '笑いと感動の話題作！');
    const cps = fitOneLine(ctx, copy, W - 200 * s, 56 * s, 26 * s, (sz) => serifFont(800, sz));
    ctx.font = serifFont(800, cps); ctx.textAlign = 'center';
    ctx.lineWidth = Math.max(2, 5 * s); ctx.strokeStyle = '#fff3d0'; ctx.lineJoin = 'round';
    ctx.strokeText(copy, W / 2, 1010 * s);
    ctx.fillStyle = '#c3201a'; ctx.fillText(copy, W / 2, 1010 * s);

    // 별 줄
    drawStar(ctx, W / 2 - 70 * s, 1050 * s, 13 * s, '#c3201a');
    drawStar(ctx, W / 2, 1050 * s, 16 * s, '#c3201a');
    drawStar(ctx, W / 2 + 70 * s, 1050 * s, 13 * s, '#c3201a');

    // 하단 극장 안내 띠
    ctx.fillStyle = '#1c130c'; ctx.fillRect(64 * s, 1074 * s, W - 128 * s, 66 * s);
    const info = pick('조조·학생할인 · 단체관람 환영 · 매일 3회 상영', 'Matinee & student discount · Groups welcome · 3 shows daily', 'モーニング・学生割引 · 団体歓迎 · 毎日3回上映');
    const isz = fitOneLine(ctx, info, W - 200 * s, 27 * s, 14 * s, (sz) => serifFont(700, sz));
    ctx.font = serifFont(700, isz); ctx.fillStyle = '#ffd23f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(info, W / 2, 1108 * s);

    // 고전 크레딧 블록
    ctx.textBaseline = 'alphabetic';
    const credits = lang === 'en' ? [
      'Produced by Retro Films Co.    Presented by Old Town Cinema',
      'Screenplay · Kim Chuu-ok    Directed by Park Myeong-jang',
      'Theme Song · Neighborhood Choir    Art · Hand-painted Signs',
      'Inquiries · Theater Box Office',
    ] : lang === 'ja' ? [
      '製作 · 思い出フィルム(株)    配給 · 昔の映画館',
      '脚本 · キム・チュオク    監督 · パク・ミョンジャン',
      '主題歌 · 町内合唱団    美術 · 手描き看板',
      'お問い合わせ · 映画館チケット売場',
    ] : [
      '제작 · 추억필름 ㈜    제공 · 옛날극장',
      '각본 · 김추억    감독 · 박명장',
      '주제가 · 동네 합창단    미술 · 손그림 간판',
      '문의 · 극장 매표소',
    ];
    ctx.fillStyle = rgba('#1c130c', 0.84);
    credits.forEach((ln, i) => {
      const fs = fitOneLine(ctx, ln, W - 220 * s, 23 * s, 13 * s, (sz) => serifFont(600, sz));
      ctx.font = serifFont(600, fs); ctx.textAlign = 'center';
      ctx.fillText(ln, W / 2, 1190 * s + i * 38 * s);
    });
    ctx.fillStyle = rgba('#1c130c', 0.5); ctx.font = sansFont(600, 15 * s); ctx.textAlign = 'center';
    ctx.fillText(pick('※ 실제 인물·사건·극장과 관계없는 추억 전단지입니다', '※ A nostalgic flyer, unrelated to any real person, event, or theater.', '※ 実在の人物・事件・映画館とは関係のない思い出チラシです'), W / 2, 1366 * s);

    // 마감: 접힘 · 얼룩 · 잉크 번짐
    drawStains(ctx, L, 91, 3, 0.06);
    drawFold(ctx, W, H, s, 0.35);
    drawEdgeAging(ctx, L, 0.8, '120,85,40');
    drawInkSpecks(ctx, L, 12, 34, 'rgba(240,226,188,0.6)');
  }

  /* ── 극장 포스터 스타일 ② 청춘 멜로: 파스텔 핑크 + 아치 사진 + 꽃잎 ── */
  function drawCinemaRomancePage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, C = state.cinema;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fff0f4'); bg.addColorStop(0.45, '#ffdbe6'); bg.addColorStop(1, '#f6b9cf');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.3, H * 0.18, 20 * s, W * 0.3, H * 0.18, 520 * s);
    glow.addColorStop(0, 'rgba(255,255,255,0.85)'); glow.addColorStop(0.5, 'rgba(255,226,236,0.35)'); glow.addColorStop(1, 'rgba(255,226,236,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    const rnd = prng(520);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * W, y = rnd() * H, r = (6 + rnd() * 15) * s, rot = rnd() * 3;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.65)' : (i % 3 === 1 ? 'rgba(255,150,180,0.35)' : 'rgba(255,200,215,0.5)');
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    const title = (C.title || '').trim() || pick('청춘의 계절', 'YOUTH IN BLOOM', '青春の季節');
    const ts = fitOneLine(ctx, title, W - 160 * s, 104 * s, 44 * s, (sz) => serifFont(800, sz));
    ctx.font = serifFont(800, ts); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#a8326b';
    ctx.fillText(title, W / 2, 150 * s);
    ctx.fillStyle = 'rgba(168,50,107,0.5)'; ctx.fillRect(W / 2 - 140 * s, 174 * s, 280 * s, 2.4 * s);
    const px = 110 * s, py = 214 * s, pw = W - 220 * s, ph = 640 * s;
    ctx.save(); ctx.shadowColor = 'rgba(150,60,90,0.35)'; ctx.shadowBlur = 26 * s; ctx.shadowOffsetY = 12 * s;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(px - 14 * s, py - 14 * s, pw + 28 * s, ph + 28 * s);
    ctx.restore();
    ctx.save(); ctx.beginPath(); roundRect(ctx, px, py, pw, ph, 70 * s); ctx.clip();
    drawGradedPhoto(ctx, px, py, pw, ph, src, 0.38);
    ctx.fillStyle = 'rgba(255,170,200,0.12)'; ctx.fillRect(px, py, pw, ph);
    ctx.restore();
    ctx.strokeStyle = 'rgba(168,50,107,0.35)'; ctx.lineWidth = Math.max(1, 1.6 * s); roundRect(ctx, px, py, pw, ph, 70 * s); ctx.stroke();
    const cast = (C.cast || '').trim() || pick('주연 오늘의 주인공', 'Starring Today’s Star', '主演 今日の主役');
    const cs = fitOneLine(ctx, cast, W - 240 * s, 36 * s, 18 * s, (sz) => serifFont(700, sz));
    ctx.font = serifFont(700, cs); ctx.fillStyle = '#7c2a52'; ctx.fillText(cast, W / 2, 934 * s);
    const copy = (C.copy || '').trim() || pick('그 해 여름의 첫사랑 이야기', 'A first love to remember', 'あの夏の初恋ものがたり');
    const cps = fitOneLine(ctx, copy, W - 160 * s, 52 * s, 22 * s, (sz) => serifFont(700, sz));
    ctx.font = serifFont(700, cps); ctx.fillStyle = '#c7437c'; ctx.fillText(copy, W / 2, 1004 * s);
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = i === 0 ? '#e2568e' : 'rgba(226,86,142,0.6)'; ctx.font = serifFont(800, (i === 0 ? 30 : 20) * s);
      ctx.fillText('♥', W / 2 + i * 46 * s, 1070 * s);
    }
    ctx.fillStyle = 'rgba(124,42,82,0.82)'; ctx.font = serifFont(700, 22 * s);
    ctx.fillText(pick('오는 겨울, 당신의 첫사랑이 찾아옵니다', 'This winter, your first love returns', 'この冬、あなたの初恋が帰ってくる'), W / 2, 1180 * s);
    ctx.font = serifFont(600, 19 * s); ctx.fillStyle = 'rgba(124,42,82,0.66)';
    ctx.fillText(pick('전국 극장 대개봉 · 12월 24일', 'In theaters everywhere · Dec 24', '全国ロードショー · 12月24日'), W / 2, 1222 * s);
    drawPaperTexture(ctx, L, 5, 0.07, 0.02);
    drawEdgeAging(ctx, L, 0.3, '150,90,110');
  }

  /* ── 극장 포스터 스타일 ③ 누아르 스릴러: 흑백 대비 + 블라인드 그림자 + 레드 포인트 ── */
  function drawCinemaNoirPage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, C = state.cinema;
    ctx.fillStyle = '#0b0b0e'; ctx.fillRect(0, 0, W, H);
    const beam = ctx.createLinearGradient(0, 0, W, H * 0.8);
    beam.addColorStop(0, 'rgba(120,140,180,0.28)'); beam.addColorStop(0.4, 'rgba(120,140,180,0.05)'); beam.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W * 0.5, 0); ctx.lineTo(W, H * 0.7); ctx.lineTo(W * 0.36, H); ctx.lineTo(0, H * 0.5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(240,240,245,0.8)'; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.strokeRect(40 * s, 40 * s, W - 80 * s, H - 80 * s);
    ctx.strokeStyle = 'rgba(240,240,245,0.22)'; ctx.lineWidth = Math.max(1, 1 * s); ctx.strokeRect(52 * s, 52 * s, W - 104 * s, H - 104 * s);
    ctx.fillStyle = '#e23b2e'; ctx.fillRect(82 * s, 84 * s, 160 * s, 36 * s);
    ctx.fillStyle = '#ffffff'; ctx.font = sansFont(900, 19 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    drawTracked(ctx, pick('느와르', 'NOIR', 'ノワール'), 162 * s, 103 * s, 4 * s, 'center');
    const title = (C.title || '').trim() || pick('그림자 도시', 'SHADOW CITY', '影の街');
    const ts = fitOneLine(ctx, title, W - 190 * s, 118 * s, 44 * s, (sz) => sansFont(900, sz));
    ctx.save(); ctx.translate(W / 2, 214 * s); ctx.scale(0.86, 1.06);
    ctx.font = sansFont(900, ts); ctx.fillStyle = '#f4f4f8'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, 0, 0);
    ctx.restore();
    ctx.fillStyle = '#e23b2e'; ctx.fillRect(140 * s, 242 * s, W - 280 * s, 5 * s);
    const px = 86 * s, py = 292 * s, pw = W - 172 * s, ph = 580 * s;
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    if (typeof ctx.filter === 'string') { ctx.filter = 'grayscale(1) contrast(1.4) brightness(0.86)'; drawGradedPhoto(ctx, px, py, pw, ph, src, 0.4); ctx.filter = 'none'; }
    else drawGradedPhoto(ctx, px, py, pw, ph, src, 0.4);
    for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(0,0,0,0.34)'; ctx.beginPath(); ctx.moveTo(px, py + (i * 96 + 10) * s); ctx.lineTo(px + pw, py + (i * 96 - 30) * s); ctx.lineTo(px + pw, py + (i * 96 - 6) * s); ctx.lineTo(px, py + (i * 96 + 34) * s); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = '#f4f4f8'; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.strokeRect(px, py, pw, ph);
    const cast = (C.cast || '').trim() || pick('주연 오늘의 주인공', 'Starring Today’s Star', '主演 今日の主役');
    const cs = fitOneLine(ctx, cast, W - 220 * s, 40 * s, 18 * s, (sz) => sansFont(800, sz));
    ctx.font = sansFont(800, cs); ctx.fillStyle = '#e8e8ee'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(cast, W / 2, 934 * s);
    const copy = (C.copy || '').trim() || pick('어둠 속에 숨은 진실', 'Some truths stay in the dark', '闇に隠された真実');
    const cps = fitOneLine(ctx, copy, W - 180 * s, 50 * s, 22 * s, (sz) => serifFont(700, sz));
    ctx.font = serifFont(700, cps); ctx.fillStyle = '#e23b2e'; ctx.fillText(copy, W / 2, 1012 * s);
    ctx.fillStyle = 'rgba(232,232,238,0.7)'; ctx.font = sansFont(700, 20 * s);
    drawTracked(ctx, pick('어둠이 걷히기 전, 진실을 마주하라', 'Face the truth before the dark lifts', '闇が晴れる前に、真実と向き合え'), W / 2, 1128 * s, 3 * s, 'center');
    ctx.fillStyle = 'rgba(232,232,238,0.45)'; ctx.font = sansFont(600, 18 * s);
    ctx.fillText(pick('전국 극장 대개봉 · 12월 19일', 'In theaters everywhere · Dec 19', '全国ロードショー · 12月19日'), W / 2, 1200 * s);
    ctx.fillStyle = 'rgba(226,59,46,0.8)'; ctx.font = sansFont(700, 20 * s); ctx.textAlign = 'right';
    ctx.fillText('00:19:96', W - 80 * s, H - 76 * s);
    drawPaperTexture(ctx, L, 8, 0.12, 0.03);
    drawEdgeAging(ctx, L, 0.6, '0,0,0');
  }

  /* ── 극장 포스터 스타일 ④ 액션 블록버스터: 폭발 방사선 + 사선 컷 사진 + 블록 타이틀 ── */
  function drawCinemaActionPage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, C = state.cinema;
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0a1224'); bg.addColorStop(0.55, '#131c36'); bg.addColorStop(1, '#070a14');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, 560 * s);
    for (let i = 0; i < 24; i++) {
      const a0 = (i / 24) * Math.PI * 2, a1 = a0 + Math.PI / 24;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,122,47,0.2)' : 'rgba(255,210,63,0.1)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a0) * W * 1.2, Math.sin(a0) * W * 1.2); ctx.lineTo(Math.cos(a1) * W * 1.2, Math.sin(a1) * W * 1.2); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#ff7a2f'; ctx.fillRect(0, 0, W, 14 * s); ctx.fillRect(0, H - 14 * s, W, 14 * s);
    for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 === 0 ? '#ffd23f' : '#111'; ctx.beginPath(); const x = i * 76 * s; ctx.moveTo(x, 0); ctx.lineTo(x + 38 * s, 0); ctx.lineTo(x + 8 * s, 14 * s); ctx.lineTo(x - 30 * s, 14 * s); ctx.closePath(); ctx.fill(); }
    const title = (C.title || '').trim() || pick('최후의 작전', 'FINAL STRIKE', '最後の作戦');
    const ts = fitOneLine(ctx, title, W - 130 * s, 128 * s, 46 * s, (sz) => sansFont(900, sz));
    ctx.save(); ctx.translate(W / 2, 178 * s); ctx.transform(1, 0, -0.16, 1, 0, 0);
    ctx.font = sansFont(900, ts); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#e5222c'; ctx.fillText(title, 6 * s, 7 * s);
    ctx.lineWidth = 8 * s; ctx.strokeStyle = '#ffd23f'; ctx.lineJoin = 'round'; ctx.strokeText(title, 0, 0);
    ctx.fillStyle = '#ffffff'; ctx.fillText(title, 0, 0);
    ctx.restore();
    const py = 250 * s, ph = 610 * s;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(84 * s, py); ctx.lineTo(W - 60 * s, py - 26 * s); ctx.lineTo(W - 96 * s, py + ph); ctx.lineTo(48 * s, py + ph + 26 * s); ctx.closePath(); ctx.clip();
    drawGradedPhoto(ctx, 40 * s, py - 30 * s, W - 80 * s, ph + 60 * s, src, 0.4);
    ctx.fillStyle = 'rgba(255,122,47,0.14)'; ctx.fillRect(0, py, W, ph + 60 * s);
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.moveTo(84 * s, py); ctx.lineTo(W - 60 * s, py - 26 * s); ctx.lineTo(W - 96 * s, py + ph); ctx.lineTo(48 * s, py + ph + 26 * s); ctx.closePath();
    ctx.strokeStyle = '#ff7a2f'; ctx.lineWidth = Math.max(2, 7 * s); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(W - 150 * s, py + 70 * s); ctx.rotate(0.14);
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); for (let i = 0; i < 24; i++) { const ang = (i / 24) * Math.PI * 2, rr = i % 2 === 0 ? 86 * s : 58 * s; const x = Math.cos(ang) * rr, y = Math.sin(ang) * rr; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#111'; ctx.font = sansFont(900, 25 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(pick('대폭발!', 'BOOM!', '大爆破！'), 0, 2 * s);
    ctx.restore();
    const badge = (txt, x, y, rot, bgc, inkc) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = sansFont(900, 25 * s); const tw = ctx.measureText(txt).width + 44 * s; ctx.fillStyle = bgc; ctx.fillRect(-tw / 2, -25 * s, tw, 50 * s); ctx.fillStyle = inkc; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 1 * s); ctx.restore(); };
    badge(pick('액션 블록버스터', 'ACTION BLOCKBUSTER', 'アクション大作'), 264 * s, 908 * s, -0.04, '#e5222c', '#ffffff');
    badge(pick('전율의 대개봉!', 'NOW EXPLODING!', '絶叫の大公開！'), W - 244 * s, 908 * s, 0.04, '#ffd23f', '#111');
    const cast = (C.cast || '').trim() || pick('주연 오늘의 주인공', 'Starring Today’s Star', '主演 今日の主役');
    const cs = fitOneLine(ctx, cast, W - 180 * s, 42 * s, 18 * s, (sz) => sansFont(900, sz));
    ctx.font = sansFont(900, cs); ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(cast, W / 2, 988 * s);
    const copy = (C.copy || '').trim() || pick('피할 수 없다면 돌파하라!', 'No retreat. Only action.', '退けない。突き進め！');
    const cps = fitOneLine(ctx, copy, W - 130 * s, 56 * s, 24 * s, (sz) => sansFont(900, sz));
    ctx.font = sansFont(900, cps); ctx.lineWidth = 7 * s; ctx.strokeStyle = '#111'; ctx.lineJoin = 'round'; ctx.strokeText(copy, W / 2, 1064 * s);
    ctx.fillStyle = '#ffd23f'; ctx.fillText(copy, W / 2, 1064 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.font = sansFont(700, 21 * s);
    ctx.fillText(pick('IMAX 대개봉 · 12월 25일', 'IMAX BIG RELEASE · DEC 25', 'IMAX 大公開 · 12月25日'), W / 2, 1176 * s);
    ctx.fillStyle = '#ff7a2f'; ctx.fillRect(W / 2 - 220 * s, 1204 * s, 440 * s, 4 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.font = sansFont(600, 18 * s);
    ctx.fillText(pick('총제작비 초대형 프로젝트', 'A mega-scale blockbuster event', '超大型プロジェクト作品'), W / 2, 1250 * s);
    drawPaperTexture(ctx, L, 6, 0.1, 0.02);
  }

  /* ── 극장 포스터 스타일 ⑤ 독립영화제: 미니멀 크림 + 월계관 + 작은 사진 ── */
  function drawCinemaIndiePage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, C = state.cinema;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fbf9f3'); bg.addColorStop(1, '#efe9dc'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#1c1c1c'; ctx.lineWidth = Math.max(1.5, 2.4 * s); ctx.strokeRect(50 * s, 50 * s, W - 100 * s, H - 100 * s);
    ctx.fillStyle = '#1c1c1c'; ctx.font = sansFont(800, 20 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    drawTracked(ctx, pick('우리 동네 독립영화제 · 1996', 'NEIGHBORHOOD INDIE FILM FEST · 1996', '町のインディー映画祭 · 1996'), W / 2, 110 * s, 4 * s, 'center');
    const px = 190 * s, py = 186 * s, pw = W - 380 * s, ph = 560 * s;
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    if (typeof ctx.filter === 'string') { ctx.filter = 'grayscale(1) contrast(1.08) brightness(1.04)'; drawGradedPhoto(ctx, px, py, pw, ph, src, 0.4); ctx.filter = 'none'; }
    else drawGradedPhoto(ctx, px, py, pw, ph, src, 0.4);
    ctx.restore();
    ctx.strokeStyle = '#1c1c1c'; ctx.lineWidth = Math.max(1, 1.6 * s); ctx.strokeRect(px, py, pw, ph);
    const title = (C.title || '').trim() || pick('우리 동네 영화제', 'NEIGHBORHOOD FEST', '町の映画祭');
    const ts = fitOneLine(ctx, title, W - 330 * s, 76 * s, 32 * s, (sz) => serifFont(800, sz));
    ctx.font = serifFont(800, ts); ctx.fillStyle = '#1c1c1c'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, W / 2, 852 * s);
    const laurel = (dir) => {
      ctx.save(); ctx.translate(W / 2, 820 * s); ctx.scale(dir, 1);
      ctx.strokeStyle = '#1c1c1c'; ctx.lineWidth = Math.max(1.2, 2 * s);
      ctx.beginPath(); ctx.arc(-140 * s, 0, 180 * s, Math.PI * 0.86, Math.PI * 1.34); ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.9 + i * 0.05);
        const lx = -140 * s + Math.cos(a) * 180 * s, ly = Math.sin(a) * 180 * s;
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = '#1c1c1c'; ctx.beginPath(); ctx.ellipse(0, -9 * s, 4.5 * s, 11 * s, 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    };
    laurel(1); laurel(-1);
    const cast = (C.cast || '').trim() || pick('주연 오늘의 주인공', 'Starring Today’s Star', '主演 今日の主役');
    const cs = fitOneLine(ctx, cast, W - 260 * s, 30 * s, 16 * s, (sz) => serifFont(600, sz));
    ctx.font = serifFont(600, cs); ctx.fillStyle = '#3a3a3a'; ctx.fillText(cast, W / 2, 942 * s);
    const copy = (C.copy || '').trim() || pick('작지만 진심인 이야기', 'Small story, big heart', '小さくても真心の物語');
    const cps = fitOneLine(ctx, copy, W - 220 * s, 38 * s, 18 * s, (sz) => serifFont(600, sz));
    ctx.font = serifFont(600, cps); ctx.fillStyle = '#555'; ctx.fillText(copy, W / 2, 1002 * s);
    ctx.fillStyle = '#1c1c1c'; ctx.fillRect(W / 2 - 60 * s, 1050 * s, 120 * s, 2 * s);
    ctx.font = sansFont(700, 20 * s); ctx.fillStyle = '#2a2a2a';
    drawTracked(ctx, pick('상영작 · 공식 초청', 'OFFICIAL SELECTION', '上映作品 · 公式招待'), W / 2, 1104 * s, 4 * s, 'center');
    ctx.font = serifFont(600, 20 * s); ctx.fillStyle = '#5a5a5a';
    ctx.fillText(pick('12월 20일 토요일 오후 7시 · 옛날극장', 'Dec 20, Sat 7 PM · Old Town Cinema', '12月20日(土) 午後7時 · 昔の映画館'), W / 2, 1170 * s);
    ctx.font = sansFont(600, 16 * s); ctx.fillStyle = '#777';
    ctx.fillText(pick('※ 실제 인물·단체와 관계없는 추억 전단지입니다', '※ A nostalgic flyer, unrelated to any real person or group.', '※ 実在の人物・団体とは関係のない思い出チラシです'), W / 2, 1280 * s);
    drawPaperTexture(ctx, L, 12, 0.07, 0.025);
    drawEdgeAging(ctx, L, 0.35, '110,95,70');
  }

  /* ════════════════════════════ CD 라벨 스티커 ════════════════════════════ */
  function holoConic(ctx, cx, cy, r, alpha) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    const stripes = [
      ['rgba(255,120,170,', 200], ['rgba(255,214,120,', 235], ['rgba(130,235,190,', 270],
      ['rgba(120,200,255,', 305], ['rgba(180,150,255,', 340], ['rgba(255,120,170,', 380],
    ];
    for (let i = 0; i < stripes.length; i++) {
      const a0 = (stripes[i][1] * Math.PI) / 180;
      const a1 = a0 + 0.34;
      const g = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
      g.addColorStop(0, stripes[i][0] + (alpha * 0.2) + ')');
      g.addColorStop(0.55, stripes[i][0] + (alpha * 0.85) + ')');
      g.addColorStop(1, stripes[i][0] + (alpha * 0.15) + ')');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a1); ctx.closePath(); ctx.fill();
    }
    // 부채꼴 하이라이트
    for (let i = 0; i < 2; i++) {
      const a0 = (i === 0 ? 205 : 20) * Math.PI / 180;
      const g2 = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r);
      g2.addColorStop(0, 'rgba(255,255,255,0)');
      g2.addColorStop(0.6, 'rgba(255,255,255,' + (alpha * 0.72) + ')');
      g2.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a0 + 0.3); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  const CD_STYLES = {
    winter: {
      label: '겨울 믹스테이프', desk1: '#23252d', desk2: '#0c0d12', haloA: 'rgba(140,170,255,0.16)', haloB: 'rgba(255,140,190,0.06)',
      caseBg: 'rgba(16,18,26,0.72)', disc: ['#f4f6fb', '#c8ccd6', '#9aa0ae'], hub: ['#f7f9fd', '#cdd2dc', '#8f95a3'],
      holo: 0.30, text: '#ffffff', textShadow: 'rgba(0,0,0,0.7)', photoTint: 'rgba(255,240,220,0.06)', photoAlpha: 1, specInk: 'rgba(226,232,246,0.86)',
    },
    holo: {
      label: 'Y2K 홀로그램', desk1: '#161044', desk2: '#05030f', haloA: 'rgba(90,240,255,0.3)', haloB: 'rgba(255,90,220,0.24)',
      caseBg: 'rgba(20,14,52,0.7)', disc: ['#f8f6ff', '#d5e4ff', '#a8b6e8'], hub: ['#ffffff', '#c9d6ff', '#8a9be0'],
      holo: 0.86, text: '#ffffff', textShadow: 'rgba(40,0,90,0.8)', photoTint: 'rgba(140,220,255,0.10)', photoAlpha: 1, specInk: 'rgba(190,245,255,0.92)',
    },
    crystal: {
      label: '투명 크리스탈', desk1: '#dfeef2', desk2: '#9cc3cc', haloA: 'rgba(255,255,255,0.5)', haloB: 'rgba(190,240,255,0.25)',
      caseBg: 'rgba(180,215,225,0.34)', disc: ['#ffffff', '#e6f4f8', '#b9d8e0'], hub: ['#ffffff', '#d6ebf0', '#9dbfc8'],
      holo: 0.22, text: '#1b4b58', textShadow: 'rgba(255,255,255,0.7)', photoTint: 'rgba(220,248,255,0.32)', photoAlpha: 0.62, specInk: 'rgba(31,77,92,0.8)',
    },
    mono: {
      label: '흑백 데모CD', desk1: '#2a2a2c', desk2: '#0e0e10', haloA: 'rgba(200,200,200,0.14)', haloB: 'rgba(140,140,140,0.08)',
      caseBg: 'rgba(18,18,20,0.78)', disc: ['#4a4a4c', '#262628', '#111113'], hub: ['#d8d8da', '#9a9a9e', '#5c5c60'],
      holo: 0, text: '#f4f4f4', textShadow: 'rgba(0,0,0,0.85)', photoTint: 'rgba(20,20,20,0.0)', photoAlpha: 1, specInk: 'rgba(220,220,220,0.84)',
    },
    gold: {
      label: '골드 베스트', desk1: '#2b2114', desk2: '#0e0a05', haloA: 'rgba(255,214,120,0.26)', haloB: 'rgba(255,160,60,0.12)',
      caseBg: 'rgba(26,18,8,0.76)', disc: ['#fff4c8', '#e6bc58', '#9a6a1e'], hub: ['#fff2c2', '#d8a94a', '#8a5c18'],
      holo: 0.24, text: '#fff6d8', textShadow: 'rgba(60,30,0,0.8)', photoTint: 'rgba(255,200,90,0.2)', photoAlpha: 1, specInk: 'rgba(255,238,196,0.9)',
    },
  };

  function drawCdPage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale;
    const D = state.cd;
    const style = state.cd.style || 'winter';
    const cfg = CD_STYLES[style] || CD_STYLES.winter;
    // 1) 매트 테이블
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, cfg.desk1); bg.addColorStop(0.5, cfg.desk2); bg.addColorStop(1, cfg.desk2);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const halo = ctx.createRadialGradient(W / 2, H * 0.46, 30 * s, W / 2, H * 0.5, W * 0.75);
    halo.addColorStop(0, cfg.haloA); halo.addColorStop(0.6, cfg.haloB); halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);
    if (style === 'holo') {
      // Y2K: 네온 글로우 링 + 반짝이 별
      const gl = ctx.createRadialGradient(W / 2, H / 2, W * 0.28, W / 2, H / 2, W * 0.64);
      gl.addColorStop(0, 'rgba(90,240,255,0)'); gl.addColorStop(0.72, 'rgba(90,240,255,0.3)'); gl.addColorStop(0.86, 'rgba(255,90,220,0.26)'); gl.addColorStop(1, 'rgba(255,90,220,0)');
      ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
      drawStar(ctx, 108 * s, 118 * s, 26 * s, '#8ff6ff', 4);
      drawStar(ctx, W - 104 * s, 150 * s, 20 * s, '#ff9be8', 4);
      drawStar(ctx, 92 * s, H - 120 * s, 18 * s, '#fff28a', 4);
      drawStar(ctx, W - 110 * s, H - 96 * s, 28 * s, '#8ff6ff', 4);
    } else if (style === 'crystal') {
      // 투명 크리스탈: 유리 반사 스트라이프
      ctx.save(); ctx.globalAlpha = 0.55;
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); const x = 120 * s + i * 230 * s; ctx.moveTo(x, 0); ctx.lineTo(x + 70 * s, 0); ctx.lineTo(x - 180 * s, H); ctx.lineTo(x - 250 * s, H); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      drawStar(ctx, 110 * s, 130 * s, 22 * s, '#ffffff', 4);
      drawStar(ctx, W - 108 * s, H - 130 * s, 18 * s, '#ffffff', 4);
    } else if (style === 'mono') {
      // 흑백 데모: 거친 종이+테이프 느낌
      ctx.save(); ctx.globalAlpha = 0.5; drawStains(ctx, L, 33, 4, 0.12); ctx.restore();
    } else if (style === 'gold') {
      const sh = ctx.createLinearGradient(0, 0, W, H);
      sh.addColorStop(0, 'rgba(255,230,150,0.28)'); sh.addColorStop(0.45, 'rgba(255,200,90,0.05)'); sh.addColorStop(1, 'rgba(255,170,60,0.22)');
      ctx.fillStyle = sh; ctx.fillRect(0, 0, W, H);
      drawStar(ctx, 108 * s, 118 * s, 22 * s, '#ffe9a8', 4);
      drawStar(ctx, W - 104 * s, 132 * s, 22 * s, '#ffe9a8', 4);
      drawStar(ctx, W - 120 * s, H - 112 * s, 16 * s, '#ffe9a8', 4);
    }
    drawPaperTexture(ctx, L, 4, 0.10, 0.03);

    // 2) 투명 CD 케이스 (사각 플라스틱)
    const jx = 62 * s, jy = 62 * s, jw = W - 124 * s, jh = H - 124 * s, jr = 30 * s;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 40 * s; ctx.shadowOffsetY = 20 * s;
    ctx.fillStyle = cfg.caseBg; roundRect(ctx, jx, jy, jw, jh, jr); ctx.fill();
    ctx.restore();
    ctx.save();
    roundRect(ctx, jx, jy, jw, jh, jr); ctx.clip();
    const jg = ctx.createLinearGradient(jx, jy, jx + jw, jy + jh);
    jg.addColorStop(0, 'rgba(220,232,255,0.16)'); jg.addColorStop(0.4, 'rgba(255,255,255,0.04)');
    jg.addColorStop(0.65, 'rgba(10,12,20,0.4)'); jg.addColorStop(1, 'rgba(210,222,250,0.12)');
    ctx.fillStyle = jg; ctx.fillRect(jx, jy, jw, jh);
    // 대각선 케이스 반사
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.moveTo(jx + 520 * s, jy); ctx.lineTo(jx + 640 * s, jy); ctx.lineTo(jx + 200 * s, jy + jh); ctx.lineTo(jx + 80 * s, jy + jh); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.moveTo(jx + 700 * s, jy); ctx.lineTo(jx + 744 * s, jy); ctx.lineTo(jx + 304 * s, jy + jh); ctx.lineTo(jx + 260 * s, jy + jh); ctx.closePath(); ctx.fill();
    // 케이스 모서리 힌지 홈
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; roundRect(ctx, jx + 6 * s, jy + 240 * s, 16 * s, 90 * s, 8 * s); ctx.fill();
    roundRect(ctx, jx + 6 * s, jy + jh - 330 * s, 16 * s, 90 * s, 8 * s); ctx.fill();

    // 3) 원형 CD 디스크
    const cx = W / 2, cy = 520 * s, R = 372 * s;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30 * s; ctx.shadowOffsetY = 12 * s;
    ctx.fillStyle = cfg.disc[1]; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 디스크 베이스 + 미세 반사 링
    const silver = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
    silver.addColorStop(0, cfg.disc[0]); silver.addColorStop(0.5, cfg.disc[1]); silver.addColorStop(1, cfg.disc[2]);
    ctx.fillStyle = silver; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

    if (src) {
      // 라벨 인쇄 영역: 사진을 원형으로 (동심원 크롭)
      const c = ensureCanvas(photoCv, 640, 640);
      const pcx = photoCv.getContext('2d', { willReadFrequently: true });
      pcx.setTransform(1, 0, 0, 1, 0, 0); pcx.globalAlpha = 1; pcx.globalCompositeOperation = 'source-over';
      pcx.clearRect(0, 0, 640, 640);
      pcx.imageSmoothingEnabled = true; pcx.imageSmoothingQuality = 'high';
      drawCoverBias(pcx, src, 0, 0, 640, 640, 0.4);
      if (!pipe) buildPipeline();
      applyGrade(pcx, 640, 640);
      if (style === 'mono') {
        // 흑백 데모CD: 사진도 모노크롬
        const pimg = pcx.getImageData(0, 0, 640, 640); const pd = pimg.data;
        for (let i = 0; i < pd.length; i += 4) { const g = (pd[i] * 77 + pd[i + 1] * 150 + pd[i + 2] * 29) >> 8; pd[i] = g; pd[i + 1] = g; pd[i + 2] = g; }
        pcx.putImageData(pimg, 0, 0);
      }
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.94, 0, Math.PI * 2); ctx.arc(cx, cy, R * 0.25, 0, Math.PI * 2, true); ctx.clip('evenodd');
      ctx.globalAlpha = cfg.photoAlpha;
      ctx.drawImage(photoCv, cx - R, cy - R, R * 2, R * 2);
      ctx.globalAlpha = 1;
      // 은은한 틴트로 CD 인쇄 느낌
      ctx.fillStyle = cfg.photoTint; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // 홀로그램/광택
    if (cfg.holo > 0.005) holoConic(ctx, cx, cy, R, cfg.holo);
    if (style === 'holo') {
      // Y2K: 강한 레인보우 시프트 + 크롬 링
      holoConic(ctx, cx, cy, R, 0.6);
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.45;
      const rb = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      rb.addColorStop(0, '#ff6ad5'); rb.addColorStop(0.35, '#ffe36a'); rb.addColorStop(0.65, '#62f3ff'); rb.addColorStop(1, '#9d7bff');
      ctx.fillStyle = rb; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(2, 5 * s); ctx.beginPath(); ctx.arc(cx, cy, R * 0.98, 0, Math.PI * 2); ctx.stroke();
      drawStar(ctx, cx - R * 0.52, cy - R * 0.42, 22 * s, '#ffffff', 4);
      drawStar(ctx, cx + R * 0.58, cy + R * 0.3, 16 * s, '#a6fbff', 4);
      drawStar(ctx, cx + R * 0.2, cy - R * 0.72, 12 * s, '#ffd6f6', 4);
    } else if (style === 'crystal') {
      // 크리스탈: 유리처럼 밝은 반사 호
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.5;
      const cg = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.45, 10 * s, cx, cy, R);
      cg.addColorStop(0, 'rgba(255,255,255,0.95)'); cg.addColorStop(0.4, 'rgba(200,245,255,0.2)'); cg.addColorStop(1, 'rgba(160,220,240,0)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.beginPath(); ctx.arc(cx, cy, R * 0.965, 0, Math.PI * 2); ctx.stroke();
    } else if (style === 'gold') {
      ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.5;
      const goldLight = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      goldLight.addColorStop(0, 'rgba(255,250,210,0.9)'); goldLight.addColorStop(0.45, 'rgba(255,204,90,0.15)'); goldLight.addColorStop(1, 'rgba(255,230,150,0.7)');
      ctx.fillStyle = goldLight; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,238,180,0.9)'; ctx.lineWidth = Math.max(2, 5 * s); ctx.beginPath(); ctx.arc(cx, cy, R * 0.965, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(120,78,16,0.5)'; ctx.lineWidth = Math.max(1, 2 * s); ctx.beginPath(); ctx.arc(cx, cy, R * 0.9, 0, Math.PI * 2); ctx.stroke();
    } else if (style === 'mono') {
      // 흑백 데모: 손그리기 마커 테두리
      ctx.strokeStyle = 'rgba(245,245,245,0.85)'; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.setLineDash([14 * s, 9 * s]); ctx.beginPath(); ctx.arc(cx, cy, R * 0.9, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    // 바깥 은색 림
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = Math.max(1.5, 4 * s);
    ctx.beginPath(); ctx.arc(cx, cy, R - 2 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(20,24,34,0.45)'; ctx.lineWidth = Math.max(1, 2 * s);
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.955, 0, Math.PI * 2); ctx.stroke();
    // 미세한 반사 링들
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = Math.max(1, 1.4 * s);
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.62, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.48, 0, Math.PI * 2); ctx.stroke();

    // 가운데 허브 링 + 스핀들 구멍
    const hubR = R * 0.26, holeR = R * 0.115;
    const hub = ctx.createRadialGradient(cx - hubR * 0.3, cy - hubR * 0.3, hubR * 0.1, cx, cy, hubR);
    hub.addColorStop(0, cfg.hub[0]); hub.addColorStop(0.55, cfg.hub[1]); hub.addColorStop(1, cfg.hub[2]);
    ctx.fillStyle = hub; ctx.beginPath(); ctx.arc(cx, cy, hubR, 0, Math.PI * 2); ctx.fill();
    // 허브의 작은 클립 홈
    ctx.strokeStyle = 'rgba(90,96,110,0.55)'; ctx.lineWidth = Math.max(1, 2 * s);
    ctx.beginPath(); ctx.arc(cx, cy, hubR * 0.74, 0.4, 1.3); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, hubR * 0.74, 0.4 + Math.PI, 1.3 + Math.PI); ctx.stroke();
    // 투명 스핀들 구멍 (케이스 배경 비침)
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, holeR, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = 'rgba(14,16,24,0.92)'; ctx.fillRect(cx - holeR, cy - holeR, holeR * 2, holeR * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.arc(cx - holeR * 0.3, cy - holeR * 0.25, holeR * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(30,34,44,0.7)'; ctx.lineWidth = Math.max(1.5, 3 * s);
    ctx.beginPath(); ctx.arc(cx, cy, holeR, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = Math.max(1, 1.6 * s);
    ctx.beginPath(); ctx.arc(cx, cy, hubR, 0, Math.PI * 2); ctx.stroke();

    // 4) 디스크 위 인쇄 타이틀 (위쪽 호) + 한 줄 문구 (아래쪽 호)
    const title = (D.title || '').trim() || pick('겨울 믹스테이프', 'WINTER MIXTAPE', '冬ミックステープ');
    const line = (D.line || '').trim() || pick('2026.12 · 나만의 선곡', '2026.12 · My Winter Picks', '2026.12 · わたしの選曲');
    const arcR = R * 0.80;
    const titleFont = (sz) => style === 'mono' ? `700 ${Math.max(6, sz)}px Gaegu, "Nanum Myeongjo", serif` : style === 'gold' ? serifFont(800, sz) : sansFont(800, sz);
    const tTrack = 9 * s;
    let tsz = 50 * s;
    ctx.font = titleFont(tsz);
    const maxAng = 2.2;
    while (arcTextAngular(title, ctx, arcR, tTrack) > maxAng && tsz > 22 * s) { tsz -= 2 * s; ctx.font = titleFont(tsz); }
    ctx.shadowColor = cfg.textShadow; ctx.shadowBlur = 10 * s; ctx.shadowOffsetY = 2 * s;
    ctx.fillStyle = cfg.text;
    drawArcText(ctx, title, cx, cy, arcR, -Math.PI / 2, tTrack, 'top');
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

    const lineR = R * 0.83;
    const lTrack = 4 * s;
    let lsz = 30 * s;
    const lineFont = (sz) => style === 'mono' ? `700 ${Math.max(6, sz)}px Gaegu, "Nanum Myeongjo", serif` : sansFont(700, sz);
    ctx.font = lineFont(lsz);
    while (arcTextAngular(line, ctx, lineR, lTrack) > 2.2 && lsz > 14 * s) { lsz -= 1 * s; ctx.font = lineFont(lsz); }
    ctx.fillStyle = cfg.text; ctx.shadowColor = cfg.textShadow; ctx.shadowBlur = 8 * s;
    drawArcText(ctx, line, cx, cy, lineR, Math.PI / 2, lTrack, 'bottom');
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';

    // 디스크 위 장식
    const starInk = style === 'crystal' ? 'rgba(27,75,88,0.6)' : style === 'mono' ? 'rgba(245,245,245,0.8)' : style === 'gold' ? 'rgba(255,246,214,0.9)' : 'rgba(255,255,255,0.75)';
    drawStar(ctx, cx - R * 0.42, cy - R * 0.12, 9 * s, starInk, 4);
    drawStar(ctx, cx + R * 0.42, cy - R * 0.12, 9 * s, starInk, 4);
    if (style === 'holo') {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.28);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1.5, 3 * s);
      ctx.beginPath(); ctx.moveTo(-R * 0.92, R * 0.5); ctx.lineTo(-R * 0.5, R * 0.92); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.font = sansFont(900, 22 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      drawTracked(ctx, 'Y2K', cx, cy + R * 0.62, 3 * s, 'center');
    } else if (style === 'gold') {
      ctx.save(); ctx.translate(cx, cy - R * 0.56); ctx.rotate(-0.06);
      ctx.fillStyle = '#121212'; ctx.fillRect(-115 * s, -24 * s, 230 * s, 48 * s);
      ctx.strokeStyle = '#f5cd6e'; ctx.lineWidth = 2 * s; ctx.strokeRect(-115 * s, -24 * s, 230 * s, 48 * s);
      ctx.fillStyle = '#f5cd6e'; ctx.font = serifFont(800, 26 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      drawTracked(ctx, pick('베스트', 'BEST', 'ベスト'), 0, 1 * s, 5 * s, 'center');
      ctx.restore();
    } else if (style === 'mono') {
      ctx.save(); ctx.translate(cx + R * 0.44, cy + R * 0.46); ctx.rotate(-0.12);
      ctx.fillStyle = 'rgba(245,245,245,0.92)'; roundRect(ctx, -58 * s, -22 * s, 116 * s, 44 * s, 4 * s); ctx.fill();
      ctx.fillStyle = '#1a1a1c'; ctx.font = sansFont(900, 18 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('DEMO', 0, 1 * s);
      ctx.restore();
    }

    // 5) 케이스 하단 스펙 표기
    const spec = 'COMPACT DISC · RECORDABLE · 700MB · 80min';
    const spsz = fitOneLine(ctx, spec, W - 220 * s, 24 * s, 12 * s, (sz) => sansFont(700, sz));
    ctx.font = sansFont(700, spsz); ctx.fillStyle = cfg.specInk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    drawTracked(ctx, spec, W / 2, 942 * s, 2.4 * s, 'center');
    // 케이스 테두리 하이라이트
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = Math.max(1, 2 * s);
    roundRect(ctx, jx + 1 * s, jy + 1 * s, jw - 2 * s, jh - 2 * s, jr); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = Math.max(1, 3 * s);
    roundRect(ctx, jx + 5 * s, jy + 5 * s, jw - 10 * s, jh - 10 * s, jr - 4 * s); ctx.stroke();

    drawPaperTexture(ctx, L, 7, 0.05, 0.015);
  }

  /* ════════════════════════════ 콜라주 / 분할 ════════════════════════════ */
  const CR = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const COLLAGE_LAYOUTS = [
    { id: 'full', name: '1칸', cells: [CR(0, 0, 1, 1)] },
    { id: 'col2', name: '세로 2분할', cells: [CR(0, 0, 0.5, 1), CR(0.5, 0, 1, 1)] },
    { id: 'row2', name: '가로 2분할', cells: [CR(0, 0, 1, 0.5), CR(0, 0.5, 1, 1)] },
    { id: 'diag2', name: '사선 2분할', cells: [[[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]]] },
    { id: 'top2bot1', name: '상 2 + 하 1', cells: [CR(0, 0, 0.5, 0.5), CR(0.5, 0, 1, 0.5), CR(0, 0.5, 1, 1)] },
    { id: 'top1bot2', name: '상 1 + 하 2', cells: [CR(0, 0, 1, 0.5), CR(0, 0.5, 0.5, 1), CR(0.5, 0.5, 1, 1)] },
    { id: 'left1right2', name: '좌 1 + 우 2', cells: [CR(0, 0, 0.5, 1), CR(0.5, 0, 1, 0.5), CR(0.5, 0.5, 1, 1)] },
    { id: 'left2right1', name: '좌 2 + 우 1', cells: [CR(0, 0, 0.5, 0.5), CR(0, 0.5, 0.5, 1), CR(0.5, 0, 1, 1)] },
    { id: 'rows3', name: '가로 3단', cells: [CR(0, 0, 1, 1 / 3), CR(0, 1 / 3, 1, 2 / 3), CR(0, 2 / 3, 1, 1)] },
    { id: 'cols3', name: '세로 3단', cells: [CR(0, 0, 1 / 3, 1), CR(1 / 3, 0, 2 / 3, 1), CR(2 / 3, 0, 1, 1)] },
    { id: 'lambda3', name: '사선 3분할 (Λ)', cells: [[[0, 0], [0.5, 0], [0, 1]], [[0.5, 0], [1, 0], [1, 1]], [[0, 1], [0.5, 0], [1, 1]]] },
    { id: 'rows4', name: '가로 4단', cells: [CR(0, 0, 1, 0.25), CR(0, 0.25, 1, 0.5), CR(0, 0.5, 1, 0.75), CR(0, 0.75, 1, 1)] },
    { id: 'cols4', name: '세로 4단', cells: [CR(0, 0, 0.25, 1), CR(0.25, 0, 0.5, 1), CR(0.5, 0, 0.75, 1), CR(0.75, 0, 1, 1)] },
    { id: 'left3right1', name: '좌 3 + 우 1', cells: [CR(0, 0, 0.5, 1 / 3), CR(0, 1 / 3, 0.5, 2 / 3), CR(0, 2 / 3, 0.5, 1), CR(0.5, 0, 1, 1)] },
    { id: 'top3bot1', name: '상 3 + 하 1', cells: [CR(0, 0, 1 / 3, 0.5), CR(1 / 3, 0, 2 / 3, 0.5), CR(2 / 3, 0, 1, 0.5), CR(0, 0.5, 1, 1)] },
  ];
  function currentCollageLayout() {
    return COLLAGE_LAYOUTS.find((l) => l.id === state.collage.layout) || COLLAGE_LAYOUTS[0];
  }
  function collageOn() { return state.collage.layout !== 'full'; }
  function insetPolygon(pts, d) {
    const n = pts.length;
    if (d <= 0.001) return pts.map((p) => [p[0], p[1]]);
    let cx = 0, cy = 0; pts.forEach((p) => { cx += p[0]; cy += p[1]; }); cx /= n; cy /= n;
    const lines = [];
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      let ex = b[0] - a[0], ey = b[1] - a[1];
      const len = Math.hypot(ex, ey) || 1; ex /= len; ey /= len;
      let nx = -ey, ny = ex;
      if ((cx - a[0]) * nx + (cy - a[1]) * ny < 0) { nx = -nx; ny = -ny; }
      lines.push({ px: a[0] + nx * d, py: a[1] + ny * d, ex, ey });
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      const l1 = lines[(i - 1 + n) % n], l2 = lines[i];
      const det = l1.ex * l2.ey - l1.ey * l2.ex;
      if (Math.abs(det) < 1e-6) { out.push([l2.px, l2.py]); continue; }
      const t = ((l2.px - l1.px) * l2.ey - (l2.py - l1.py) * l2.ex) / det;
      out.push([l1.px + l1.ex * t, l1.py + l1.ey * t]);
    }
    return out;
  }
  function pathPolygon(ctx, pts, r) {
    const n = pts.length;
    ctx.beginPath();
    if (!(r > 0.01)) {
      pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
      ctx.closePath(); return;
    }
    ctx.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
    for (let i = 0; i < n; i++) {
      const p = pts[i], nx = pts[(i + 1) % n], prev = pts[(i - 1 + n) % n];
      const l1 = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      const l2 = Math.hypot(nx[0] - p[0], nx[1] - p[1]);
      const rr = Math.min(r, l1 * 0.45, l2 * 0.45);
      ctx.arcTo(p[0], p[1], nx[0], nx[1], rr);
    }
    ctx.closePath();
  }
  function pointInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      const hit = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
      if (hit) inside = !inside;
    }
    return inside;
  }
  function collageSources(n) {
    const cur = getSource();
    const baseIdx = state.source.kind === 'sample' ? state.source.index : 0;
    const out = [];
    for (let i = 0; i < n; i++) {
      const c = state.collage.custom[i];
      if (c && c.el) { out.push(c); continue; }
      if (i === 0) { out.push(cur); continue; }
      const im = sampleImgs[(baseIdx + i) % SAMPLES.length];
      if (im && im.complete && im.naturalWidth) out.push({ el: im, w: im.naturalWidth, h: im.naturalHeight });
      else out.push(cur);
    }
    return out;
  }
  function drawCollageWork(wctx, pw, ph) {
    const layout = currentCollageLayout();
    const k = pw / 540; // 슬라이더 값은 540 기준(미리보기) 픽셀
    const gap = state.collage.gap * k;
    const rad = state.collage.radius * k;
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    wctx.globalAlpha = 1; wctx.globalCompositeOperation = 'source-over';
    wctx.fillStyle = state.collage.color;
    wctx.fillRect(0, 0, pw, ph);
    const srcs = collageSources(layout.cells.length);
    const ix = gap, iy = gap, iw = Math.max(1, pw - gap * 2), ih = Math.max(1, ph - gap * 2);
    layout.cells.forEach((poly, i) => {
      const mapped = poly.map(([u, v]) => [ix + u * iw, iy + v * ih]);
      const pts = insetPolygon(mapped, gap / 2);
      const src = srcs[i];
      if (!src) return;
      let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
      pts.forEach(([x, y]) => { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; });
      if (maxX - minX < 1 || maxY - minY < 1) return;
      wctx.save();
      pathPolygon(wctx, pts, rad);
      wctx.clip();
      drawCover(wctx, src, minX, minY, maxX - minX, maxY - minY, false);
      wctx.restore();
    });
  }

  function drawSpecialFrame(ctx2d, L, src) {
    if (state.ratio === 'newspaper') drawNewspaperPage(ctx2d, L, src);
    else if (state.ratio === 'bromide') drawBromidePage(ctx2d, L, src);
    else if (state.ratio === 'magazine') drawMagazinePage(ctx2d, L, src);
    else if (state.ratio === 'cassette') drawCassettePage(ctx2d, L, src);
    else if (state.ratio === 'cinema') drawCinemaPosterPage(ctx2d, L, src);
    else if (state.ratio === 'cd') drawCdPage(ctx2d, L, src);
  }

  let pendingCollageCell = -1;

  /* ════════════════════════════ 핀치 줌 (편집 화면 1×~3× · 표시용) ════════════════════════════ */
  const zoom = { z: 1, tx: 0, ty: 0 };
  const pz = { pointers: new Map(), pinch: null, drag: null };

  function zoomAllowed() {
    return (sheetOpen && activeTab === 'grade') || zoom.z > 1.001;
  }
  function applyZoomTransform() {
    const tf = (zoom.z === 1 && zoom.tx === 0 && zoom.ty === 0)
      ? '' : `translate(${zoom.tx.toFixed(2)}px, ${zoom.ty.toFixed(2)}px) scale(${zoom.z.toFixed(4)})`;
    preview.style.transform = tf;
    const allowed = zoomAllowed();
    if (vfZoomEl) vfZoomEl.hidden = !allowed;
    vf.classList.toggle('zoom-active', allowed);
    zoomButtons.forEach((b) => {
      const n = Number(b.dataset.zoom);
      const on = Math.abs(zoom.z - n) < 0.02;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', n === 1 ? t('zoom.reset') : t('zoom.to', n));
    });
  }
  function clampZoomPan() {
    const rect = vf.getBoundingClientRect();
    const w = rect.width || preview.clientWidth || 300, h = rect.height || preview.clientHeight || 400;
    const mx = w * (zoom.z - 1) / 2, my = h * (zoom.z - 1) / 2;
    zoom.tx = clamp(zoom.tx, -mx, mx);
    zoom.ty = clamp(zoom.ty, -my, my);
    if (zoom.z <= 1.001) { zoom.z = 1; zoom.tx = 0; zoom.ty = 0; }
  }
  function setZoom(n) {
    zoom.z = clamp(n, 1, 3);
    zoom.tx = 0; zoom.ty = 0;
    clampZoomPan();
    applyZoomTransform();
  }
  function resetZoom() { zoom.z = 1; zoom.tx = 0; zoom.ty = 0; applyZoomTransform(); }
  zoomButtons.forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    const n = Number(b.dataset.zoom);
    if (n === 1) resetZoom(); else setZoom(n);
  }));

  function pzDist() { const a = Array.from(pz.pointers.values()); return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
  function pzMid() { const a = Array.from(pz.pointers.values()); return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 }; }
  function pzStartPinch() {
    const m = pzMid();
    pz.pinch = { d0: Math.max(20, pzDist()), z0: zoom.z, tx0: zoom.tx, ty0: zoom.ty, mx: m.x, my: m.y };
  }
  function pzMovePinch() {
    if (!pz.pinch || pz.pointers.size < 2) return;
    const m = pzMid(), d = Math.max(20, pzDist());
    const z = clamp(pz.pinch.z0 * (d / pz.pinch.d0), 1, 3);
    const rect = vf.getBoundingClientRect();
    const c = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const st = pz.pinch;
    const qx = (st.mx - c.x - st.tx0) / st.z0;
    const qy = (st.my - c.y - st.ty0) / st.z0;
    zoom.z = z;
    zoom.tx = m.x - c.x - z * qx;
    zoom.ty = m.y - c.y - z * qy;
    clampZoomPan();
    applyZoomTransform();
  }
  // 보정(grade) 시트·줌 상태에서 미리보기 핀치/드래그 이동
  preview.addEventListener('pointerdown', (e) => {
    if (!((sheetOpen && activeTab === 'grade') || zoom.z > 1.001)) return;
    if (pz.pointers.has(e.pointerId)) return;
    pz.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { preview.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    if (pz.pointers.size === 2) { pz.drag = null; pzStartPinch(); }
    else if (pz.pointers.size === 1 && zoom.z > 1.001) {
      pz.drag = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, tx0: zoom.tx, ty0: zoom.ty };
    }
  });
  preview.addEventListener('pointermove', (e) => {
    if (!pz.pointers.has(e.pointerId)) return;
    pz.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pz.pinch && pz.pointers.size >= 2) { e.preventDefault(); pzMovePinch(); return; }
    if (pz.drag && pz.drag.pointerId === e.pointerId) {
      zoom.tx = pz.drag.tx0 + (e.clientX - pz.drag.x);
      zoom.ty = pz.drag.ty0 + (e.clientY - pz.drag.y);
      clampZoomPan();
      applyZoomTransform();
    }
  });
  const previewPzEnd = (e) => {
    if (!pz.pointers.has(e.pointerId)) return;
    pz.pointers.delete(e.pointerId);
    if (pz.pointers.size < 2) pz.pinch = null;
    if (pz.drag && pz.drag.pointerId === e.pointerId) pz.drag = null;
  };
  preview.addEventListener('pointerup', previewPzEnd);
  preview.addEventListener('pointercancel', previewPzEnd);

  /* ════════════════════════════ v7: 워터마크 3종 (서명 · 로고 각인 · 위치 QR) ════════════════════════════
     모두 브라우저 안(Canvas)에서만 그린다. QR도 repo 안의 로컬 라이브러리(vendor/qrcode.js)로 만들고 외부 API를 쓰지 않는다. */
  let qrMatCache = { key: '', qr: null };
  function wmQrMatrix(text) {
    if (!text) return null;
    if (qrMatCache.key === text) return qrMatCache.qr;
    try {
      const qc = window.qrcode;
      if (!qc) return null;
      if (qc.stringToBytesFuncs && qc.stringToBytesFuncs['UTF-8']) qc.stringToBytes = qc.stringToBytesFuncs['UTF-8'];
      const qr = qc(0, 'M');
      qr.addData(text, 'Byte');
      qr.make();
      qrMatCache = { key: text, qr };
      return qr;
    } catch (e) { return null; }
  }

  function parseCoordText(raw) {
    const s = String(raw == null ? '' : raw).trim().replace(/[°]/g, ' ').replace(/\s+/g, ' ');
    if (!s) return { empty: true, lat: null, lng: null };
    const m = s.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
    if (!m) return { empty: false, lat: null, lng: null };
    const lat = Number(m[1]), lng = Number(m[2]);
    if (!isFinite(lat) || !isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return { empty: false, lat: null, lng: null };
    return { empty: false, lat, lng };
  }

  function qrPayload() {
    const q = state.wm.qr;
    if (!q || !q.on) return null;
    const label = String(q.label || '').trim();
    const hasCoords = typeof q.lat === 'number' && isFinite(q.lat) && typeof q.lng === 'number' && isFinite(q.lng);
    if (!label && !hasCoords) return null;
    const latS = hasCoords ? q.lat.toFixed(6) : '';
    const lngS = hasCoords ? q.lng.toFixed(6) : '';
    const disp = label || `${q.lat.toFixed(4)}, ${q.lng.toFixed(4)}`;
    const map = q.map === 'kakao' || q.map === 'naver' ? q.map : 'google';
    let url;
    if (map === 'kakao') {
      const kn = label || disp.replace(/[,\s]+/g, ' ').trim();
      url = hasCoords ? `https://map.kakao.com/link/map/${encodeURIComponent(kn)},${latS},${lngS}` : `https://map.kakao.com/link/search/${encodeURIComponent(label)}`;
    } else if (map === 'naver') {
      url = hasCoords ? `https://map.naver.com/p?c=${lngS},${latS},16` : `https://map.naver.com/p/search/${encodeURIComponent(label)}`;
    } else {
      url = hasCoords ? `https://www.google.com/maps?q=${latS},${lngS}` : `https://www.google.com/maps?q=${encodeURIComponent(label)}`;
    }
    return { url, label: disp, map };
  }

  /* drawStamp와 같은 식으로 오렌지 날짜 스탬프가 차지하는 사각형을 구한다 (겹침 자동 분리용) */
  function wmStampRect(L) {
    const str = stampText(state.stamp);
    if (!str) return null;
    const h = L.pw * 0.044, w = h * 0.55, gap = h * 0.17, space = h * 0.5, primeW = h * 0.2;
    let cx = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === "'") cx += primeW + gap * 0.3;
      else if (ch === ' ') cx += space;
      else cx += w + gap;
    }
    const totalW = cx - gap;
    const right = L.px + L.pw - L.pw * 0.055;
    const bottom = L.py + L.ph - L.ph * 0.05;
    return { x: right - totalW, y: bottom - h, w: totalW, h: h };
  }

  /* 모서리 배치 — 날짜 스탬프(BR) > 사용자가 고른 서명 > 위치 QR(자동) > 로고 각인(자동, 가장 작음) 순으로
     빈 모서리를 골라 서로 겹치지 않게 한다. 서명을 우하에 두면 스탬프 위로 비켜 쌓는다. */
  function wmLayoutFor(L) {
    const wm = state.wm;
    const sigText = String(wm.sig.text || '').trim();
    const sigOn = !!wm.sig.on && !!sigText;
    const qrData = qrPayload();
    const qrOn = !!(qrData && qrData.url);
    const stampRect = wmStampRect(L);
    const out = { stamp: stampRect, stampCorner: stampRect ? 'br' : '', sig: null, qr: null, logo: null };
    const used = {};
    if (stampRect) used.br = 'stamp';
    if (sigOn) {
      const c = wm.sig.pos || 'bl';
      out.sig = { corner: c, text: sigText, style: wm.sig.style, size: wm.sig.size, opacity: wm.sig.opacity };
      used[c] = used[c] ? used[c] + '+sig' : 'sig';
    }
    if (qrOn) {
      let c = ['bl', 'tl', 'tr', 'br'].find((x) => !used[x]);
      if (!c) c = 'tl';
      out.qr = { corner: c, url: qrData.url, label: qrData.label, map: qrData.map };
      used[c] = 'qr';
    }
    if (wm.logoOn) {
      const c = ['bl', 'br', 'tl', 'tr'].find((x) => !used[x]);
      if (c) { out.logo = { corner: c }; used[c] = 'logo'; }
    }
    return out;
  }

  function wmCornerPoint(corner, L, w, h, mx, my) {
    const x0 = L.px, y0 = L.py, pw = L.pw, ph = L.ph;
    if (corner === 'tl') return { x: x0 + mx, y: y0 + my };
    if (corner === 'tr') return { x: x0 + pw - mx - w, y: y0 + my };
    if (corner === 'br') return { x: x0 + pw - mx - w, y: y0 + ph - my - h };
    return { x: x0 + mx, y: y0 + ph - my - h };
  }

  /* ② 앱 기본 감성 로고 각인 — 작은 카메라 글리프 + 루미 '98 (반투명 크림 각인) */
  function drawWmLogo(ctx2d, L, layout, k) {
    const corner = layout.logo.corner;
    const brand = 'LUMI';
    const year = "'98";
    const iconW = 28 * k, iconH = 22 * k;
    const fs = Math.max(9, 21 * k);
    const yearFs = Math.max(8, 19 * k);
    const trk = 1.1 * k;
    ctx2d.save();
    ctx2d.font = sansFont(700, fs);
    const chars = Array.from(brand);
    const bw = chars.reduce((a, ch) => a + ctx2d.measureText(ch).width, 0) + trk * Math.max(0, chars.length - 1);
    ctx2d.font = sansFont(800, yearFs);
    const yw = ctx2d.measureText(year).width;
    const gap1 = 9 * k, gap2 = 7 * k;
    const totalW = iconW + gap1 + bw + gap2 + yw;
    const mx = 56 * k;
    const cy = (corner === 'tl' || corner === 'tr') ? L.py + 76 * k : L.py + L.ph - 78 * k;
    const x = (corner === 'br' || corner === 'tr') ? L.px + L.pw - mx - totalW : L.px + mx;

    ctx2d.globalAlpha = 0.86;
    ctx2d.shadowColor = 'rgba(0,0,0,0.55)';
    ctx2d.shadowBlur = Math.max(2, 5 * k);
    ctx2d.shadowOffsetY = 1.2 * k;
    const gx = x, gy = cy - iconH * 0.5;
    ctx2d.strokeStyle = 'rgba(244,239,230,0.86)';
    ctx2d.lineWidth = Math.max(1, 1.9 * k);
    ctx2d.lineJoin = 'round';
    ctx2d.lineCap = 'round';
    roundRect(ctx2d, gx, gy + 5 * k, iconW, 17 * k, 4.5 * k); ctx2d.stroke();
    ctx2d.beginPath(); ctx2d.moveTo(gx + 7.5 * k, gy + 5.2 * k); ctx2d.lineTo(gx + 10 * k, gy + 1.6 * k); ctx2d.lineTo(gx + 17.5 * k, gy + 1.6 * k); ctx2d.lineTo(gx + 20 * k, gy + 5.2 * k); ctx2d.stroke();
    ctx2d.beginPath(); ctx2d.arc(gx + 13.5 * k, gy + 13.4 * k, 5.3 * k, 0, Math.PI * 2); ctx2d.stroke();
    ctx2d.beginPath(); ctx2d.arc(gx + 13.5 * k, gy + 13.4 * k, 2.1 * k, 0, Math.PI * 2); ctx2d.fillStyle = 'rgba(244,239,230,0.8)'; ctx2d.fill();
    ctx2d.beginPath(); ctx2d.arc(gx + 23 * k, gy + 8.4 * k, 1.4 * k, 0, Math.PI * 2); ctx2d.fillStyle = '#FF9A4C'; ctx2d.fill();

    ctx2d.font = sansFont(700, fs);
    ctx2d.textBaseline = 'middle';
    ctx2d.fillStyle = 'rgba(244,239,230,0.86)';
    drawTracked(ctx2d, brand, x + iconW + gap1, cy + 0.8 * k, trk, 'left');
    ctx2d.font = sansFont(800, yearFs);
    ctx2d.fillStyle = 'rgba(255,154,76,0.94)';
    ctx2d.textAlign = 'left';
    ctx2d.fillText(year, x + iconW + gap1 + bw + gap2, cy + 0.8 * k);
    ctx2d.restore();
    layout.logo.rect = { x: x, y: cy - iconH / 2, w: totalW, h: iconH };
  }

  /* ① 나만의 서명 워터마크 — 타자기체 / 손글씨 / 오렌지 작은 도장 */
  function drawWmSignature(ctx2d, L, layout, k) {
    const sg = layout.sig;
    const pct = clamp(Number(sg.size) || 100, 60, 160) / 100;
    const alpha = clamp(Number(sg.opacity) || 85, 20, 100) / 100;
    const mx = 58 * k;
    const p = L.px, q = L.py, pw = L.pw, ph = L.ph;
    const corner = sg.corner;
    const fontFor = (size) => {
      if (sg.style === 'script') return `700 ${Math.max(8, size)}px Gaegu,"Nanum Pen Script","Comic Sans MS",cursive`;
      if (sg.style === 'stamp') return sansFont(800, size);
      return `600 ${Math.max(8, size)}px "Courier New",Courier,"Liberation Mono","DejaVu Sans Mono",ui-monospace,monospace`;
    };
    const baseFs = sg.style === 'script' ? 48 : sg.style === 'stamp' ? 27 : 30;
    let fs = baseFs * k * pct;
    const maxW = pw * 0.52;
    ctx2d.save();
    ctx2d.font = fontFor(fs);
    const chars = Array.from(sg.text);
    const trk = sg.style === 'typewriter' ? 1.6 * k : 0;
    const measureTw = () => chars.reduce((a, ch) => a + ctx2d.measureText(ch).width, 0) + trk * Math.max(0, chars.length - 1);
    const extra = sg.style === 'stamp' ? fs * 0.55 * 2 : 0;
    const avail = Math.max(40 * k, maxW - extra);
    let tw = measureTw();
    if (tw > avail) {
      fs = Math.max(8, fs * (avail / tw));
      ctx2d.font = fontFor(fs);
      tw = measureTw();
    }
    const padX = fs * 0.55, padY = fs * 0.34;
    const boxW = sg.style === 'stamp' ? tw + padX * 2 : tw;
    const boxH = sg.style === 'stamp' ? fs + padY * 2 : fs * 1.15;
    let cy = (corner === 'tl' || corner === 'tr') ? q + 92 * k : q + ph - 92 * k;
    if (corner === 'br' && layout.stamp) cy = layout.stamp.y - 18 * k - boxH / 2;
    let cx = (corner === 'bl' || corner === 'tl') ? p + mx + boxW / 2 : p + pw - mx - boxW / 2;
    cx = clamp(cx, p + mx + boxW / 2, Math.max(p + mx + boxW / 2, p + pw - mx - boxW / 2));

    ctx2d.globalAlpha = alpha;
    ctx2d.shadowColor = 'rgba(0,0,0,0.55)';
    ctx2d.shadowBlur = Math.max(2, 5 * k);
    ctx2d.shadowOffsetY = 1.6 * k;
    ctx2d.textBaseline = 'middle';
    if (sg.style === 'stamp') {
      ctx2d.translate(cx, cy);
      ctx2d.rotate(-5 * Math.PI / 180);
      const col = '#FF8B2C';
      ctx2d.strokeStyle = col;
      ctx2d.fillStyle = col;
      ctx2d.lineWidth = Math.max(1.4, fs * 0.1);
      roundRect(ctx2d, -boxW / 2, -boxH / 2, boxW, boxH, fs * 0.3); ctx2d.stroke();
      ctx2d.lineWidth = Math.max(0.8, fs * 0.042);
      ctx2d.globalAlpha = alpha * 0.78;
      roundRect(ctx2d, -boxW / 2 + fs * 0.2, -boxH / 2 + fs * 0.2, boxW - fs * 0.4, boxH - fs * 0.4, fs * 0.18); ctx2d.stroke();
      ctx2d.globalAlpha = alpha;
      ctx2d.font = fontFor(fs);
      ctx2d.textAlign = 'center';
      ctx2d.fillText(sg.text, 0, fs * 0.06);
    } else if (sg.style === 'script') {
      ctx2d.translate(cx, cy);
      ctx2d.rotate(-3.5 * Math.PI / 180);
      ctx2d.font = fontFor(fs);
      ctx2d.fillStyle = 'rgba(255,244,224,0.96)';
      ctx2d.textAlign = 'center';
      ctx2d.fillText(sg.text, 0, fs * 0.02);
    } else {
      ctx2d.font = fontFor(fs);
      ctx2d.fillStyle = 'rgba(246,238,224,0.95)';
      drawTracked(ctx2d, sg.text, cx, cy, trk, 'center');
    }
    ctx2d.restore();
    layout.sig.rect = { x: cx - boxW / 2, y: cy - boxH / 2, w: boxW, h: boxH };
  }

  function fitEllipsis(ctx2d, text, maxW) {
    let t = String(text);
    if (ctx2d.measureText(t).width <= maxW) return t;
    while (t.length > 1 && ctx2d.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }

  function drawMapPin(ctx2d, x, cy, size, color) {
    ctx2d.save();
    ctx2d.fillStyle = color;
    const r = size * 0.34;
    const cyc = cy - size * 0.1;
    ctx2d.beginPath();
    ctx2d.arc(x, cyc, r, Math.PI * 0.78, Math.PI * 0.22, false);
    ctx2d.lineTo(x, cy + size * 0.48);
    ctx2d.closePath();
    ctx2d.fill();
    ctx2d.beginPath();
    ctx2d.arc(x, cyc, r * 0.42, 0, Math.PI * 2);
    ctx2d.fillStyle = 'rgba(255,253,248,0.96)';
    ctx2d.fill();
    ctx2d.restore();
  }

  /* ③ 감성 위치 QR 워터마크 — 흰색 반투명 폴라로이드 스티커 + 짧은 장소 라벨(핀 아이콘) */
  function drawWmQr(ctx2d, L, layout, k) {
    const qr = wmQrMatrix(layout.qr.url);
    if (!qr) { layout.qr = null; return; }
    const n = qr.getModuleCount();
    const quiet = 4;
    const total = n + quiet * 2;
    const target = 190 * k;   // v8: 슬림 스티커(약 28% 축소) · QR 모듈은 스캔 가능한 최소 안전 크기 유지
    let cell = Math.floor(target / total);
    const minCell = k >= 0.9 ? 4 : 2;
    if (cell < minCell) cell = minCell;
    const qSize = cell * total;
    const padTop = Math.round(7 * k), padSide = Math.round(7 * k), padBottom = Math.round(6 * k);
    const labelH = Math.round(30 * k);
    const gapLabel = Math.round(4 * k);
    const sw = qSize + padSide * 2;
    const sh = padTop + qSize + gapLabel + labelH + padBottom;
    const mx = 40 * k, my = 40 * k;
    const pos = wmCornerPoint(layout.qr.corner, L, sw, sh, mx, my);
    const x = Math.round(pos.x), y = Math.round(pos.y);
    const radius = Math.max(2, Math.round(11 * k));

    ctx2d.save();
    ctx2d.shadowColor = 'rgba(0,0,0,0.42)';
    ctx2d.shadowBlur = Math.max(3, 14 * k);
    ctx2d.shadowOffsetY = Math.max(1, 5 * k);
    ctx2d.fillStyle = 'rgba(251,248,241,0.93)';
    roundRect(ctx2d, x, y, sw, sh, radius);
    ctx2d.fill();
    ctx2d.shadowColor = 'transparent';
    ctx2d.shadowBlur = 0;
    ctx2d.shadowOffsetY = 0;
    const qx = x + padSide, qy = y + padTop;
    ctx2d.fillStyle = 'rgba(255,254,250,0.97)';
    roundRect(ctx2d, qx, qy, qSize, qSize, Math.max(1, Math.round(4 * k)));
    ctx2d.fill();
    ctx2d.fillStyle = 'rgba(16,14,12,0.98)';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) ctx2d.fillRect(qx + (quiet + c) * cell, qy + (quiet + r) * cell, cell, cell);
      }
    }
    ctx2d.strokeStyle = 'rgba(40,32,24,0.10)';
    ctx2d.lineWidth = Math.max(0.7, 1 * k);
    roundRect(ctx2d, x + 0.5 * k, y + 0.5 * k, sw - 1 * k, sh - 1 * k, radius);
    ctx2d.stroke();
    const fs = Math.max(7, Math.round(16 * k));
    ctx2d.font = sansFont(700, fs);
    ctx2d.textBaseline = 'middle';
    const ly = qy + qSize + gapLabel + labelH / 2 + 0.5 * k;
    const pinSize = fs * 1.15;
    const gapPin = Math.max(2, 4 * k);
    const maxLabelW = sw - padSide * 2 - pinSize - gapPin;
    const label = fitEllipsis(ctx2d, layout.qr.label || '', maxLabelW);
    const lw = ctx2d.measureText(label).width;
    const totalW = pinSize + gapPin + lw;
    const lx = x + (sw - totalW) / 2;
    drawMapPin(ctx2d, lx + pinSize / 2, ly - 0.5 * k, pinSize, 'rgba(255,122,47,0.95)');
    ctx2d.fillStyle = 'rgba(42,36,30,0.93)';
    ctx2d.textAlign = 'left';
    ctx2d.fillText(label, lx + pinSize + gapPin, ly + 0.5 * k);
    ctx2d.restore();
    layout.qr.rect = { x: x, y: y, w: sw, h: sh, qx: qx, qy: qy, qSize: qSize, cell: cell, modules: n };
  }

  function publishWmData(L, layout) {
    try {
      const el = preview;
      if (!el) return;
      el.dataset.logo = layout.logo ? 'on' : 'off';
      el.dataset.logoCorner = layout.logo ? layout.logo.corner : '';
      el.dataset.sigCorner = layout.sig ? layout.sig.corner : '';
      el.dataset.sigStyle = layout.sig ? layout.sig.style : '';
      el.dataset.qrOn = layout.qr ? 'on' : 'off';
      el.dataset.qrCorner = layout.qr ? layout.qr.corner : '';
      el.dataset.qrUrl = layout.qr ? layout.qr.url : '';
      el.dataset.qrLabel = layout.qr ? layout.qr.label : '';
      el.dataset.wm = JSON.stringify({
        stamp: layout.stampCorner || '', sig: layout.sig ? layout.sig.corner : '',
        qr: layout.qr ? layout.qr.corner : '', logo: layout.logo ? layout.logo.corner : '',
      });
      const sc = L.scale || 1;
      el.dataset.qrRect = layout.qr && layout.qr.rect ? [layout.qr.rect.x, layout.qr.rect.y, layout.qr.rect.w, layout.qr.rect.h].map((v) => Math.round(v / sc)).join(',') : '';
      el.dataset.wmRects = JSON.stringify({
        stamp: layout.stamp ? [layout.stamp.x, layout.stamp.y, layout.stamp.w, layout.stamp.h].map((v) => Math.round(v / sc)) : null,
        sig: layout.sig && layout.sig.rect ? [layout.sig.rect.x, layout.sig.rect.y, layout.sig.rect.w, layout.sig.rect.h].map((v) => Math.round(v / sc)) : null,
        qr: layout.qr && layout.qr.rect ? [layout.qr.rect.x, layout.qr.rect.y, layout.qr.rect.w, layout.qr.rect.h].map((v) => Math.round(v / sc)) : null,
        logo: layout.logo && layout.logo.rect ? [layout.logo.rect.x, layout.logo.rect.y, layout.logo.rect.w, layout.logo.rect.h].map((v) => Math.round(v / sc)) : null,
      });
      if (layout.qr) document.documentElement.setAttribute('data-qr-url', layout.qr.url);
      else document.documentElement.removeAttribute('data-qr-url');
    } catch (e) { /* 무시 */ }
  }

  function drawWatermarks(ctx2d, L) {
    const k = L.pw / 1080;
    const layout = wmLayoutFor(L);
    if (layout.sig) drawWmSignature(ctx2d, L, layout, k);
    if (layout.qr) drawWmQr(ctx2d, L, layout, k);
    if (layout.logo) drawWmLogo(ctx2d, L, layout, k);
    publishWmData(L, layout);
  }

  /* ════════════════════════════ 메인 렌더 ════════════════════════════ */
  function renderScene(out, scale, opts) {
    const options = opts || {};
    const compare = options.compare !== undefined ? options.compare : state.compare;
    const L = layoutFor(state.ratio, scale);
    if (out.width !== L.W) out.width = L.W;
    if (out.height !== L.H) out.height = L.H;
    const ctx2d = out.getContext('2d');
    ctx2d.setTransform(1, 0, 0, 1, 0, 0);
    ctx2d.globalAlpha = 1;
    ctx2d.globalCompositeOperation = 'source-over';
    ctx2d.imageSmoothingEnabled = true;
    ctx2d.imageSmoothingQuality = 'high';   // v20 — 고화질 이중선형 업스케일(번짐 레이어 업스케일 포함)
    ctx2d.clearRect(0, 0, L.W, L.H);

    if (!compare && SPECIAL_FRAMES[state.ratio]) {
      drawSpecialFrame(ctx2d, L, getSource());
      drawWatermarks(ctx2d, L);
      return;
    }

    if (L.polaroid) drawPolaroidPaper(ctx2d, L);

    const src = compare ? getRawSource() : getSource();
    const work = ensureCanvas(workCv, L.pw, L.ph);
    const wctx = workCtx;
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    wctx.globalAlpha = 1;
    wctx.globalCompositeOperation = 'source-over';
    wctx.imageSmoothingEnabled = true;
    wctx.imageSmoothingQuality = 'high';
    wctx.clearRect(0, 0, L.pw, L.ph);

    if (src) {
      if (collageOn() && !compare) drawCollageWork(wctx, L.pw, L.ph);
      else drawCover(wctx, src, 0, 0, L.pw, L.ph, src.mirror);
      if (!compare) {
        if (pipe && pipe.raw) { /* v18 — 무보정 원본은 소스 픽셀 그대로 (색보정·동안·디테일 샤픈 0) */ }
        /* v21 — 한 번의 픽셀 패스로 그레이드 + 코어링 언샤프 + 평면 노이즈 감쇠 → 그 위에 동안 보정(있을 때만) */
        else { applyGradeDetail(wctx, L.pw, L.ph); applyYouth(wctx, L.pw, L.ph); }
      }
    } else {
      // 사진을 아직 못 불러온 순간의 안내
      wctx.fillStyle = '#18181c';
      wctx.fillRect(0, 0, L.pw, L.ph);
      wctx.fillStyle = '#8e887d';
      wctx.font = `600 ${Math.round(L.pw * 0.045)}px Pretendard, sans-serif`;
      wctx.textAlign = 'center';
      wctx.textBaseline = 'middle';
      wctx.fillText(pick('사진을 불러오는 중…', 'Loading photo…', '写真を読み込み中…'), L.pw / 2, L.ph / 2);
    }

    ctx2d.drawImage(work, L.px, L.py);

    if (src && !compare) {
      drawBloom(ctx2d, work, L);
      drawHalation(ctx2d, work, L);
      drawLeak(ctx2d, L);
      drawVignette(ctx2d, L);
      drawGrain(ctx2d, L);
      drawSceneArt(ctx2d, L);
      drawStamp(ctx2d, L);
    }
    if (L.polaroid) drawPolaroidMemo(ctx2d, L);
    if (src && !compare) drawWatermarks(ctx2d, L);
  }

  function fitViewfinder() {
    /* v19 — 전체화면 라이브 중에는 CSS(100vw×100dvh · object-fit:cover)가 뷰파인더를 꽉 채운다 */
    if (state.live && document.body.classList.contains('is-live-fullscreen')) {
      vf.classList.remove('is-polaroid', 'is-paper');
      vf.style.width = '';
      vf.style.height = '';
      return;
    }
    const L = layoutFor(state.ratio, 1);
    const ratio = L.W / L.H;
    const stageW = stage.clientWidth || 358;
    const stageH = stage.clientHeight || 440;
    let w = stageW, h = w / ratio;
    if (h > stageH) { h = stageH; w = h * ratio; }
    vf.style.width = Math.round(w) + 'px';
    vf.style.height = Math.round(h) + 'px';
    vf.classList.toggle('is-polaroid', state.ratio === 'polaroid');
    vf.classList.toggle('is-paper', !!SPECIAL_FRAMES[state.ratio]);
  }

  let previewRaf = 0;
  let previewDirty = false;
  /* v17 — 예약 중에 또 바뀌면(previewDirty) 최신 상태로 한 번 더 그린다. 라이브 중에도 호출 가능. */
  function schedulePreview() {
    if (previewRaf) { previewDirty = true; return; }
    previewRaf = requestAnimationFrame(() => {
      previewRaf = 0;
      previewDirty = false;
      try { drawPreview(); } catch (e) { /* 한 프레임 오류로 앱 전체가 멈추지 않게 */ }
      if (previewDirty) schedulePreview();
    });
  }
  function computePreviewScale() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    // 시트를 여닫을 때 배율이 바뀌지 않도록 스테이지(최대 폭) 기준으로 계산
    const cssW = stage.clientWidth || vf.clientWidth || 354;
    const want = Math.round(cssW * dpr);
    return clamp(want / BASE_DIMS['3:4'][0], PREVIEW_SCALE_MIN, PREVIEW_SCALE_MAX);
  }
  /* v20 — 전체화면 라이브 해상도: 화면 물리 픽셀(viewportW × DPR, 최대 1080폭)에 맞춰 0.9~1.0 사이로 고정.
     v19 648×864 → 972×1296(DPR 2) ~ 1080×1440(DPR 3) 으로 확연히 선명해졌다. */
  function liveScale() {
    if (state.live && document.body.classList.contains('is-live-fullscreen')) {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const vw = window.innerWidth || document.documentElement.clientWidth || 390;
      const wantW = Math.min(1080, Math.round(vw * dpr));
      const baseW = (BASE_DIMS[state.ratio] || BASE_DIMS['3:4'])[0];
      return clamp(wantW / baseW, LIVE_SCALE_FS, LIVE_SCALE_FS_MAX);
    }
    return LIVE_SCALE;
  }
  function drawPreview() {
    buildPipeline();
    if (state.live) {
      /* v22 — 전체화면 라이브는 GPU <video> + CSS filter + 캐시 오버레이가 그린다. CPU renderScene(픽셀 루프) 0회! */
      if (document.body.classList.contains('is-live-fullscreen')) {
        updateLiveLook();
        fitViewfinder();
        return;
      }
      renderScene(preview, liveScale(), { compare: false });
      fitViewfinder();
      return;
    }
    fitViewfinder();
    previewScaleNow = computePreviewScale();
    renderScene(preview, previewScaleNow, null);
    fitViewfinder();
  }

  /* ════════════════════════════ UI 동기화 ════════════════════════════ */
  function setRangeFill(el) {
    const min = Number(el.min), max = Number(el.max), v = Number(el.value);
    const p = max === min ? 0 : ((v - min) / (max - min)) * 100;
    el.style.setProperty('--fill', p.toFixed(1) + '%');
  }

  /* ════════════════════════════ v11 깨끗한 첫 화면 ════════════════════════════
     표지(스플래시)가 열리면 첫 샘플 사진(카페 라떼 · 프레임 없음) 위에 아무 UI도 덮이지 않는다.
     샘플 배지 · 원본 칩 · 점 인디케이터는 기본 숨김(is-clean). 사진을 탭하거나 스와이프하면 2.2초 동안만 드러나고,
     사진을 길게 누르면 누르는 동안 원본과 비교된다. */
  let vfClean = true;
  let vfPeekTimer = 0;
  function vfCleanEligible() {
    return !state.live && state.source.kind === 'sample';
  }
  function applyVfClean() {
    if (!vf) return;
    const clean = vfCleanEligible() && vfClean && !cmpDownAt && !state.compare;
    vf.classList.toggle('is-clean', clean);
  }
  function peekVfOverlays(ms) {
    vfClean = false;
    applyVfClean();
    clearTimeout(vfPeekTimer);
    vfPeekTimer = setTimeout(() => { vfPeekTimer = 0; vfClean = true; applyVfClean(); }, ms || 2200);
  }

  function updateCompareUI() {
    compareBtn.setAttribute('aria-pressed', state.compare ? 'true' : 'false');
    applyVfClean();
  }

  function updateLiveUI() {
    liveBadge.hidden = !state.live;
    if (vfLiveFlip) vfLiveFlip.hidden = !state.live;
    sourceBtn.hidden = state.live;
    sampleDots.hidden = state.live || state.source.kind !== 'sample';
    cameraBtnLabel.textContent = state.live ? t('camera.flip') : t('camera.label');
    cameraBtn.setAttribute('aria-label', state.live ? t('camera.flipAria') : t('camera.aria'));
    shutterBtn.classList.toggle('is-live', state.live);
    shutterBtn.setAttribute('aria-label', state.live ? t('shutter.captureAria') : t('shutter.aria'));
    if (state.live) {
      shutterInner.innerHTML = '';
      shutterLabel.textContent = '';
    } else {
      shutterInner.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11"/><path d="m7.5 11.5 4.5 4.5 4.5-4.5"/><path d="M5 19.5h14"/></svg>';
      shutterLabel.textContent = t('shutter.label');
    }
    /* v19 — 전체화면 라이브 플로팅 필터칩·감성 슬라이더 동기화 */
    if (liveUI && !liveUI.hidden) buildLiveChips();
    applyVfClean();
  }

  function updateSourceUI() {
    const s = state.source;
    if (s.kind === 'sample') {
      const smp = SAMPLES[s.index];
      sourceLabel.textContent = t('source.sample', s.index + 1, SAMPLES.length, sampleName(smp));
      sourceBtn.setAttribute('aria-label', t('source.nextAria'));
    } else if (s.kind === 'album') {
      sourceLabel.textContent = s.fromCamera ? t('source.captured') : t('source.album');
      sourceBtn.setAttribute('aria-label', t('source.backAria'));
    } else if (s.kind === 'ai') {
      sourceLabel.textContent = t('ai.appliedSource');
      sourceBtn.setAttribute('aria-label', t('source.backAria'));
    } else {
      sourceLabel.textContent = t('source.captured');
      sourceBtn.setAttribute('aria-label', t('source.backAria'));
    }
    sampleDots.innerHTML = '';
    if (s.kind === 'sample') {
      sampleDots.hidden = state.live;
      SAMPLES.forEach((_, i) => {
        const d = document.createElement('i');
        if (i === s.index) d.className = 'on';
        sampleDots.appendChild(d);
      });
    } else {
      sampleDots.hidden = true;
    }
    applyVfClean();
  }

  function syncStyleStrip(strip, dataKey, current) {
    if (!strip) return;
    Array.from(strip.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset[dataKey] === current;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  function updateToolDots() {
    const f = currentFilter();
    const fxDirty = state.fx.grain !== f.fx.grain || state.fx.vignette !== f.fx.vignette || state.fx.bloom !== f.fx.bloom || state.fx.leak !== f.fx.leak || (state.fx.halation || 0) !== (f.fx.halation == null ? 30 : f.fx.halation);
    const grDirty = !!(state.grade.exposure || state.grade.contrast || state.grade.saturation || state.grade.temperature || state.grade.youth);
    const wmDirty = (state.wm.sig.on && !!String(state.wm.sig.text || '').trim()) || !!state.wm.qr.on || !state.wm.logoOn;
    const stampDot = state.stamp !== '98' || wmDirty;
    const frameDot = state.ratio !== '3:4' || !!state.memo.trim() || collageOn();
    const map = { fx: fxDirty, grade: grDirty, stamp: stampDot, frame: frameDot };
    toolButtons.forEach((b) => {
      const dot = b.querySelector('.tool-dot');
      if (dot) dot.hidden = !map[b.dataset.sheet];
    });
  }

  function syncRadioSeg(seg, attr, val) {
    if (!seg) return;
    Array.from(seg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset[attr] === val;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  /* v7 워터마크 컨트롤 상태 반영 */
  function updateWmUI() {
    const wm = state.wm;
    if (wmSigToggle) wmSigToggle.setAttribute('aria-checked', wm.sig.on ? 'true' : 'false');
    if (wmSigInput && wmSigInput.value !== wm.sig.text) wmSigInput.value = wm.sig.text;
    if (wmSigCount) wmSigCount.textContent = wm.sig.text.length + '/24';
    syncRadioSeg(wmSigStyleSeg, 'style', wm.sig.style);
    syncRadioSeg(wmSigPosSeg, 'pos', wm.sig.pos);
    if (wmSigSizeRange) { wmSigSizeRange.value = wm.sig.size; wmSigSizeVal.textContent = wm.sig.size + '%'; setRangeFill(wmSigSizeRange); }
    if (wmSigOpacityRange) { wmSigOpacityRange.value = wm.sig.opacity; wmSigOpacityVal.textContent = wm.sig.opacity + '%'; setRangeFill(wmSigOpacityRange); }
    if (wmLogoOffToggle) wmLogoOffToggle.setAttribute('aria-checked', wm.logoOn ? 'true' : 'false');
    if (wmQrToggle) wmQrToggle.setAttribute('aria-checked', wm.qr.on ? 'true' : 'false');
    syncRadioSeg(wmQrMapSeg, 'map', wm.qr.map || 'google');
    if (wmQrLabelInput && wmQrLabelInput.value !== wm.qr.label) wmQrLabelInput.value = wm.qr.label;
    if (wmQrCoordInput && wmQrCoordInput.value !== wm.qr.coordText) wmQrCoordInput.value = wm.qr.coordText;
    if (wmQrUrlPreview) {
      const pl = qrPayload();
      if (pl && pl.url) { wmQrUrlPreview.textContent = pl.url; wmQrUrlPreview.hidden = false; }
      else { wmQrUrlPreview.textContent = ''; wmQrUrlPreview.hidden = true; }
    }
  }

  function syncUI() {
    // 필름 칩
    Array.from(filterStrip.querySelectorAll('.fchip')).forEach((b) => {
      const on = b.dataset.id === state.filterId;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    // 효과 슬라이더
    grainRange.value = state.fx.grain; grainVal.textContent = state.fx.grain + '%'; setRangeFill(grainRange);
    if (halationRange) {
      const hv = state.fx.halation == null ? 0 : state.fx.halation;
      halationRange.value = hv; halationVal.textContent = hv + '%'; setRangeFill(halationRange);
    }
    vignetteRange.value = state.fx.vignette; vignetteVal.textContent = state.fx.vignette + '%'; setRangeFill(vignetteRange);
    bloomRange.value = state.fx.bloom; bloomVal.textContent = state.fx.bloom + '%'; setRangeFill(bloomRange);
    leakVal.textContent = t('fx.leak.' + state.fx.leak);
    Array.from(leakSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.leak === state.fx.leak;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    // 보정 슬라이더
    youthRange.value = state.grade.youth; youthVal.textContent = state.grade.youth + '%'; setRangeFill(youthRange);
    exposureRange.value = state.grade.exposure;
    exposureVal.textContent = (state.grade.exposure / 50 >= 0 ? '+' : '') + (state.grade.exposure / 50).toFixed(2) + ' EV';
    setRangeFill(exposureRange);
    contrastRange.value = state.grade.contrast; contrastVal.textContent = (state.grade.contrast > 0 ? '+' : '') + state.grade.contrast; setRangeFill(contrastRange);
    saturationRange.value = state.grade.saturation; saturationVal.textContent = (state.grade.saturation > 0 ? '+' : '') + state.grade.saturation; setRangeFill(saturationRange);
    temperatureRange.value = state.grade.temperature; temperatureVal.textContent = (state.grade.temperature > 0 ? '+' : '') + state.grade.temperature; setRangeFill(temperatureRange);
    // 날짜
    todayDemo.textContent = todayStampString();
    Array.from(stampOpts.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.stamp === state.stamp;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    // 프레임 · 에디션 · 분할
    ratioButtons.forEach((b) => {
      const on = !collageOn() && b.dataset.ratio === state.ratio;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    memoWrap.hidden = state.ratio !== 'polaroid';
    if (memoInput.value !== state.memo) memoInput.value = state.memo;
    memoCount.textContent = state.memo.length + '/24';
    newsWrap.hidden = state.ratio !== 'newspaper';
    bromideWrap.hidden = state.ratio !== 'bromide';
    magWrap.hidden = state.ratio !== 'magazine';
    cassetteWrap.hidden = state.ratio !== 'cassette';
    cinemaWrap.hidden = state.ratio !== 'cinema';
    cdWrap.hidden = state.ratio !== 'cd';
    ftabButtons.forEach((b) => {
      const on = b.dataset.ftab === state.frameTab;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    fgroups.forEach((g) => {
      const on = g.dataset.fgroup === state.frameTab;
      g.classList.toggle('is-active', on);
      g.hidden = !on;
    });
    // 에디션 스타일 칩 5종
    syncStyleStrip(newsStyleStrip, 'nstyle', state.news.style);
    if (newsStyleVal) newsStyleVal.textContent = t('news.style.' + (state.news.style || 'classic'));
    if (newsDecadeCtl) newsDecadeCtl.hidden = (state.news.style || 'classic') !== 'classic';
    if (newsPrintCtl) newsPrintCtl.hidden = (state.news.style || 'classic') !== 'classic';
    syncStyleStrip(cinemaStyleStrip, 'fstyle', state.cinema.style || 'classic');
    if (cinemaStyleVal) cinemaStyleVal.textContent = t('cinema.style.' + (state.cinema.style || 'classic'));
    syncStyleStrip(cdStyleStrip, 'dstyle', state.cd.style || 'winter');
    if (cdStyleVal) cdStyleVal.textContent = t('cd.style.' + (state.cd.style || 'winter'));
    // 신문
    const dc = NEWS_DECADES[state.news.decade] || NEWS_DECADES['1980'];
    newsDecadeVal.textContent = pick(dc.label, dc.labelEn || dc.label, dc.labelJa || dc.label);
    Array.from(newsDecadeSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.decade === state.news.decade;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    newsPrintVal.textContent = t(state.news.print === 'color' ? 'news.print.color' : 'news.print.mono');
    Array.from(newsPrintSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.print === state.news.print;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (newsMasthead.value !== state.news.masthead) newsMasthead.value = state.news.masthead;
    if (newsHeadline.value !== state.news.headline) newsHeadline.value = state.news.headline;
    if (newsCaption.value !== state.news.caption) newsCaption.value = state.news.caption;
    newsMastheadCount.textContent = state.news.masthead.length + '/' + (newsMasthead.maxLength || 10);
    newsHeadlineCount.textContent = state.news.headline.length + '/26';
    newsCaptionCount.textContent = state.news.caption.length + '/30';
    // 브로마이드
    bromideStyleVal.textContent = t('bromide.' + state.bromide.style);
    Array.from(bromideStyleSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.bstyle === state.bromide.style;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (bromideTitle.value !== state.bromide.title) bromideTitle.value = state.bromide.title;
    if (bromideSub.value !== state.bromide.sub) bromideSub.value = state.bromide.sub;
    bromideTitleCount.textContent = state.bromide.title.length + '/14';
    bromideSubCount.textContent = state.bromide.sub.length + '/20';
    // 잡지
    magStyleVal.textContent = t('mag.' + state.magazine.style);
    Array.from(magStyleSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.mstyle === state.magazine.style;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (magMasthead.value !== state.magazine.masthead) magMasthead.value = state.magazine.masthead;
    if (magTitle.value !== state.magazine.title) magTitle.value = state.magazine.title;
    magMastheadCount.textContent = state.magazine.masthead.length + '/10';
    magTitleCount.textContent = state.magazine.title.length + '/18';
    // 카세트
    cassetteStyleVal.textContent = t('cassette.' + state.cassette.style);
    Array.from(cassetteStyleSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.cstyle === state.cassette.style;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (cassetteTitle.value !== state.cassette.title) cassetteTitle.value = state.cassette.title;
    if (cassetteArtist.value !== state.cassette.artist) cassetteArtist.value = state.cassette.artist;
    cassetteTitleCount.textContent = state.cassette.title.length + '/16';
    cassetteArtistCount.textContent = state.cassette.artist.length + '/20';
    // 극장 포스터
    if (cinemaTitle.value !== state.cinema.title) cinemaTitle.value = state.cinema.title;
    if (cinemaCast.value !== state.cinema.cast) cinemaCast.value = state.cinema.cast;
    if (cinemaCopy.value !== state.cinema.copy) cinemaCopy.value = state.cinema.copy;
    cinemaTitleCount.textContent = state.cinema.title.length + '/16';
    cinemaCastCount.textContent = state.cinema.cast.length + '/24';
    cinemaCopyCount.textContent = state.cinema.copy.length + '/28';
    // CD 라벨
    if (cdTitle.value !== state.cd.title) cdTitle.value = state.cd.title;
    if (cdLine.value !== state.cd.line) cdLine.value = state.cd.line;
    cdTitleCount.textContent = state.cd.title.length + '/18';
    cdLineCount.textContent = state.cd.line.length + '/28';
    // 분할
    Array.from(collageGrid.querySelectorAll('.cbtn')).forEach((b) => {
      const on = b.dataset.layout === state.collage.layout;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    collageName.textContent = collageLayoutName(currentCollageLayout());
    gapRange.value = state.collage.gap; gapVal.textContent = state.collage.gap + 'px'; setRangeFill(gapRange);
    radiusRange.value = state.collage.radius; radiusVal.textContent = state.collage.radius + 'px'; setRangeFill(radiusRange);
    Array.from(borderSwatches.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.color === state.collage.color;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    borderColorVal.textContent = t('border.' + (BORDER_VAL_KEY[state.collage.color] || 'white'));
    // 형식
    formatBtn.textContent = state.format.toUpperCase();
    updateWmUI();
    updateToolDots();
    updateCompareUI();
  }

  /* ════════════════════════════ 필름 필터 ════════════════════════════ */
  function buildFilters() {
    filterStrip.innerHTML = '';
    FILTERS.forEach((f) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fchip';
      b.dataset.id = f.id;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', f.id === state.filterId ? 'true' : 'false');
      const nm = filterName(f);
      b.setAttribute('aria-label', nm);
      b.style.setProperty('--s1', f.sw[0]);
      b.style.setProperty('--s2', f.sw[1]);
      b.style.setProperty('--s3', f.sw[2]);
      b.innerHTML = `<span class="fsw" aria-hidden="true"></span><span class="fn">${nm}</span>`;
      b.addEventListener('click', () => selectFilter(f.id, true));
      filterStrip.appendChild(b);
    });
  }

  function applyFilterDefaults(f) {
    state.fx = { grain: f.fx.grain, leak: f.fx.leak, vignette: f.fx.vignette, bloom: f.fx.bloom, halation: f.fx.halation == null ? 0 : f.fx.halation };
    state.leakSide = f.fx.leak === 'random' ? randomLeakSide('') : f.fx.leak;
    state.grade = { exposure: 0, contrast: 0, saturation: 0, temperature: 0, youth: 0 };
  }

  function selectFilter(id, scroll) {
    const f = FILTERS.find((x) => x.id === id);
    if (!f) return;
    clearArt();   // v15 — 필름을 직접 고르면 아트 모드 강조는 해제된다 (필터·효과는 필름 기본값으로)
    state.filterId = id;
    noiseIdx = (noiseIdx + 1) % noiseTiles.length;
    applyFilterDefaults(f);
    syncUI();
    if (scroll) {
      const chip = filterStrip.querySelector(`.fchip[data-id="${id}"]`);
      if (chip && chip.scrollIntoView) {
        try { chip.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e) { chip.scrollIntoView(); }
      }
    }
    schedulePreview();
  }

  /* ════════════════════════════ 🎨 환경별 아트 모드 (Scene Art Presets) ════════════════════════════
     환경만 탭하면 필름·효과·보정이 한 번에 적용된다. 같은 칩을 다시 누르면 해제.
     ❄️ 눈 감성 · 🌧 비 감성 은 0~100% 세기 슬라이더(state.artMoods)가 오버레이·저장 캔버스에 그대로 반영된다. */
  function artModeById(id) { return ART_MODES.find((x) => x.id === id) || null; }
  function artName(m) { return L3(m.name, m.nameEn || m.name, m.nameJa || m.name); }
  function currentArt() { return artModeById(state.art); }
  function artMoodValue() {
    const m = currentArt();
    if (!m) return ART_MOOD_DEFAULT;
    const v = state.artMoods[m.id];
    return typeof v === 'number' && isFinite(v) ? clamp(v, 0, 100) : ART_MOOD_DEFAULT;
  }
  function artHasMood(m) { return !!m && (m.overlay === 'snow' || m.overlay === 'rain'); }

  function buildArtStrip() {
    if (!artStrip) return;
    artStrip.innerHTML = '';
    const lab = document.createElement('span');
    lab.className = 'art-label';
    lab.setAttribute('aria-hidden', 'true');
    lab.textContent = t('art.label');
    artStrip.appendChild(lab);
    /* v16 — 첫 칩 ‘원본 · 내추럴’ — 아트 프리셋 없이 필름 기본값으로 되돌린다 */
    const orig = document.createElement('button');
    orig.type = 'button';
    orig.className = 'achip achip-orig' + (state.art ? '' : ' is-active');
    orig.dataset.art = '';
    orig.setAttribute('role', 'radio');
    orig.setAttribute('aria-checked', state.art ? 'false' : 'true');
    orig.setAttribute('aria-label', t('art.original'));
    const oic = document.createElement('span'); oic.className = 'achip-ic'; oic.setAttribute('aria-hidden', 'true'); oic.textContent = '◯';
    const onm = document.createElement('span'); onm.className = 'achip-name'; onm.textContent = t('art.original');
    orig.appendChild(oic); orig.appendChild(onm);
    orig.addEventListener('click', selectOriginalArt);
    artStrip.appendChild(orig);
    ART_MODES.forEach((m) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'achip' + (state.art === m.id ? ' is-active' : '');
      b.dataset.art = m.id;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', state.art === m.id ? 'true' : 'false');
      const ic = document.createElement('span'); ic.className = 'achip-ic'; ic.setAttribute('aria-hidden', 'true'); ic.textContent = m.icon;
      const nm = document.createElement('span'); nm.className = 'achip-name'; nm.textContent = artName(m);
      b.appendChild(ic); b.appendChild(nm);
      b.addEventListener('click', () => applyArtMode(m.id));
      artStrip.appendChild(b);
    });
    updateArtUI();
  }
  function updateArtUI() {
    if (artStrip) {
      Array.from(artStrip.querySelectorAll('.achip')).forEach((b) => {
        const id = b.dataset.art || '';
        const on = state.art ? id === state.art : id === '';
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    }
    const m = currentArt();
    const showMood = artHasMood(m);
    if (artMoodWrap) artMoodWrap.hidden = !showMood;
    app.classList.toggle('has-art-mood', showMood);
    if (showMood) {
      const v = artMoodValue();
      if (artMoodIcon) artMoodIcon.textContent = m.icon;
      if (artMoodLabel) artMoodLabel.textContent = t(m.overlay === 'snow' ? 'art.moodSnow' : 'art.moodRain');
      if (artMoodVal) artMoodVal.textContent = v + '%';
      if (artMoodRange) { artMoodRange.value = String(v); setRangeFill(artMoodRange); }
    }
  }
  function clearArt() {
    if (!state.art) return;
    state.art = '';
    updateArtUI();
  }
  /* v18 — ‘원본 · 내추럴’: 아트·필름·효과·보정을 모두 걷어낸 깨끗한 무보정 원본으로 되돌린다 */
  function applyOriginalDefaults() {
    state.art = '';
    state.filterId = 'none';
    applyFilterDefaults(ORIGINAL_FILTER);
  }
  function resetToOriginal() {
    applyOriginalDefaults();
    noiseIdx = (noiseIdx + 1) % noiseTiles.length;
    syncUI();
    updateArtUI();
    schedulePreview();
  }
  function selectOriginalArt() {
    resetToOriginal();
    toast(t('toast.original'), 2200);
  }
  function applyArtMode(id, silent) {
    const m = artModeById(id);
    if (!m) return;
    if (state.art === id) {
      // v18 — 같은 칩을 다시 누르면 해제 — ‘원본 · 내추럴’(무보정 원본)로 되돌린다
      resetToOriginal();
      if (!silent) toast(t('toast.artOff'), 2200);
      return;
    }
    state.art = id;
    const f = FILTERS.find((x) => x.id === m.filter) || FILTERS[0];
    state.filterId = f.id;
    noiseIdx = (noiseIdx + 1) % noiseTiles.length;
    applyFilterDefaults(f);
    state.fx = { grain: m.fx.grain, leak: m.fx.leak, vignette: m.fx.vignette, bloom: m.fx.bloom, halation: m.fx.halation };
    state.leakSide = m.fx.leak === 'random' ? randomLeakSide('') : m.fx.leak;
    state.grade = Object.assign({ exposure: 0, contrast: 0, saturation: 0, temperature: 0, youth: 0 }, m.grade);
    syncUI();
    updateArtUI();
    const chip = artStrip ? artStrip.querySelector(`.achip[data-art="${id}"]`) : null;
    if (chip && chip.scrollIntoView) {
      try { chip.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e) { /* 무시 */ }
    }
    if (!silent) toast(t('toast.artOn', artName(m)), 2200);
    schedulePreview();
  }
  if (artMoodRange) artMoodRange.addEventListener('input', () => {
    const m = currentArt();
    if (!artHasMood(m)) return;
    const v = clamp(Math.round(Number(artMoodRange.value) || 0), 0, 100);
    state.artMoods[m.id] = v;
    if (artMoodVal) artMoodVal.textContent = v + '%';
    setRangeFill(artMoodRange);
    schedulePreview();
  });
  // 효과·보정 슬라이더나 누끼/탭을 직접 만지면 아트 모드 강조는 해제된다
  if (sheet) {
    sheet.addEventListener('input', (e) => {
      const tg = e.target;
      if (tg && tg.tagName === 'INPUT' && tg.type === 'range') clearArt();
    });
    sheet.addEventListener('click', (e) => {
      const b = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!b) return;
      if (b.dataset && (b.dataset.leak !== undefined || b.dataset.tab !== undefined || b.dataset.ftab !== undefined)) clearArt();
      if (b.id === 'resetGrade') clearArt();
    });
  }

  /* ════════════════════════════ 바텀시트 ════════════════════════════ */
  let sheetOpen = false;
  let activeTab = 'fx';
  let mainTab = 'art';

  /* v16 — 메인 도구 탭: 아트(기본) · 필름 · 보정(효과/보정/날짜/프레임 인라인 시트) · AI(모달) */
  const mainTabs = Array.from(document.querySelectorAll('.mtab[data-mtab]'));
  const mainPanels = Array.from(document.querySelectorAll('.mpanel[data-mpanel]'));

  function switchTab(tab) {
    const tb = tab || 'fx';
    activeTab = tb;
    if (sheetTitle) sheetTitle.textContent = t('sheet.' + tb) === ('sheet.' + tb) ? t('sheet.default') : t('sheet.' + tb);
    stabButtons.forEach((b) => {
      const on = b.dataset.tab === tb;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    panelEls.forEach((p) => p.classList.toggle('is-active', p.dataset.panel === tb));
    if (sheet) sheet.classList.toggle('stamp-tab', tb === 'stamp');
    if (app) app.classList.toggle('stamp-tab', tb === 'stamp');
    if (sheetBody) sheetBody.scrollTop = 0;
    applyZoomTransform();
  }

  function setMainTab(id) {
    if (id === 'ai') { openAiStudio(); return; }
    if (id !== 'art' && id !== 'film' && id !== 'grade') id = 'art';
    mainTab = id;
    mainTabs.forEach((b) => {
      const on = b.dataset.mtab === id;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    mainPanels.forEach((p) => {
      const on = p.dataset.mpanel === id;
      p.classList.toggle('is-active', on);
      p.hidden = !on;
    });
    sheetOpen = id === 'grade';
    app.classList.toggle('sheet-open', sheetOpen);
    if (sheetOpen) switchTab(activeTab || 'fx');
    else {
      if (sheet) sheet.classList.remove('stamp-tab');
      app.classList.remove('stamp-tab');
    }
    requestAnimationFrame(() => fitViewfinder());
    applyZoomTransform();
  }

  function openSheet(tab) {
    closeRoll();
    activeTab = tab || 'fx';
    setMainTab('grade');
  }
  function closeSheet() {
    if (!sheetOpen) return;
    if (mainTab === 'grade') { setMainTab('art'); return; }
    sheetOpen = false;
    app.classList.remove('sheet-open');
    if (sheet) sheet.classList.remove('stamp-tab');
    app.classList.remove('stamp-tab');
    applyZoomTransform();
  }

  mainTabs.forEach((b) => b.addEventListener('click', () => {
    if (b.id === 'aiToolBtn') return;   /* AI 탭은 openAiStudio 전용 리스너가 모달을 연다 */
    setMainTab(b.dataset.mtab);
  }));
  toolButtons.forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.sheet === 'frame') {
      state.frameTab = SPECIAL_FRAMES[state.ratio] ? 'edition' : (collageOn() ? 'collage' : 'basic');
      syncUI();
    }
    openSheet(b.dataset.sheet);
  }));
  stabButtons.forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  if (sheetClose) sheetClose.addEventListener('click', closeSheet);
  if (sheetBackdrop) sheetBackdrop.addEventListener('click', closeSheet);
  setMainTab('art');

  /* ════════════════════════════ 효과·보정 컨트롤 ════════════════════════════ */
  grainRange.addEventListener('input', () => { state.fx.grain = Number(grainRange.value); grainVal.textContent = state.fx.grain + '%'; setRangeFill(grainRange); updateToolDots(); schedulePreview(); });
  if (halationRange) halationRange.addEventListener('input', () => { state.fx.halation = Number(halationRange.value); halationVal.textContent = state.fx.halation + '%'; setRangeFill(halationRange); updateToolDots(); schedulePreview(); });
  vignetteRange.addEventListener('input', () => { state.fx.vignette = Number(vignetteRange.value); vignetteVal.textContent = state.fx.vignette + '%'; setRangeFill(vignetteRange); updateToolDots(); schedulePreview(); });
  bloomRange.addEventListener('input', () => { state.fx.bloom = Number(bloomRange.value); bloomVal.textContent = state.fx.bloom + '%'; setRangeFill(bloomRange); updateToolDots(); schedulePreview(); });

  Array.from(leakSeg.querySelectorAll('button')).forEach((b) => {
    b.addEventListener('click', () => {
      const v = b.dataset.leak;
      state.fx.leak = v;
      if (v === 'random') state.leakSide = randomLeakSide(state.leakSide);
      else state.leakSide = v;
      syncUI();
      schedulePreview();
    });
  });

  exposureRange.addEventListener('input', () => { state.grade.exposure = Number(exposureRange.value); exposureVal.textContent = (state.grade.exposure / 50 >= 0 ? '+' : '') + (state.grade.exposure / 50).toFixed(2) + ' EV'; setRangeFill(exposureRange); updateToolDots(); schedulePreview(); });
  contrastRange.addEventListener('input', () => { state.grade.contrast = Number(contrastRange.value); contrastVal.textContent = (state.grade.contrast > 0 ? '+' : '') + state.grade.contrast; setRangeFill(contrastRange); updateToolDots(); schedulePreview(); });
  saturationRange.addEventListener('input', () => { state.grade.saturation = Number(saturationRange.value); saturationVal.textContent = (state.grade.saturation > 0 ? '+' : '') + state.grade.saturation; setRangeFill(saturationRange); updateToolDots(); schedulePreview(); });
  temperatureRange.addEventListener('input', () => { state.grade.temperature = Number(temperatureRange.value); temperatureVal.textContent = (state.grade.temperature > 0 ? '+' : '') + state.grade.temperature; setRangeFill(temperatureRange); updateToolDots(); schedulePreview(); });

  resetGrade.addEventListener('click', () => {
    state.grade = { exposure: 0, contrast: 0, saturation: 0, temperature: 0, youth: 0 };
    syncUI();
    schedulePreview();
  });
  youthRange.addEventListener('input', () => {
    state.grade.youth = Number(youthRange.value);
    youthVal.textContent = state.grade.youth + '%';
    setRangeFill(youthRange);
    updateToolDots();
    schedulePreview();
  });

  Array.from(stampOpts.querySelectorAll('button')).forEach((b) => {
    b.addEventListener('click', () => {
      state.stamp = b.dataset.stamp;
      savePrefs();
      syncUI();
      schedulePreview();
    });
  });

  /* ── v7 워터마크 3종 컨트롤 (서명 · 로고 각인 · 위치 QR) ── */
  function wmRefresh(save) {
    if (save) savePrefs();
    updateWmUI();
    updateToolDots();
    schedulePreview();
  }
  if (wmSigInput) wmSigInput.addEventListener('input', () => {
    const v = wmSigInput.value.slice(0, 24);
    state.wm.sig.text = v;
    state.wm.sig.on = !!v.trim();
    if (wmSigToggle) wmSigToggle.setAttribute('aria-checked', state.wm.sig.on ? 'true' : 'false');
    if (wmSigCount) wmSigCount.textContent = v.length + '/24';
    savePrefs();
    updateToolDots();
    schedulePreview();
  });
  if (wmSigToggle) wmSigToggle.addEventListener('click', () => {
    if (state.wm.sig.on) {
      state.wm.sig.on = false;
      wmRefresh(true);
      toast(t('toast.sigOff'));
    } else {
      if (!String(state.wm.sig.text || '').trim()) {
        toast(t('toast.sigEmpty'));
        try { wmSigInput.focus(); } catch (e) { /* 무시 */ }
        return;
      }
      state.wm.sig.on = true;
      wmRefresh(true);
      toast(t('toast.sigOn'));
    }
  });
  if (wmSigStyleSeg) Array.from(wmSigStyleSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => {
    state.wm.sig.style = b.dataset.style || 'typewriter';
    wmRefresh(true);
  }));
  if (wmSigPosSeg) Array.from(wmSigPosSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => {
    state.wm.sig.pos = b.dataset.pos || 'bl';
    wmRefresh(true);
  }));
  if (wmSigSizeRange) wmSigSizeRange.addEventListener('input', () => {
    state.wm.sig.size = clamp(Number(wmSigSizeRange.value) || 100, 60, 160);
    if (wmSigSizeVal) wmSigSizeVal.textContent = state.wm.sig.size + '%';
    setRangeFill(wmSigSizeRange);
    wmRefresh(true);
  });
  if (wmSigOpacityRange) wmSigOpacityRange.addEventListener('input', () => {
    state.wm.sig.opacity = clamp(Number(wmSigOpacityRange.value) || 85, 20, 100);
    if (wmSigOpacityVal) wmSigOpacityVal.textContent = state.wm.sig.opacity + '%';
    setRangeFill(wmSigOpacityRange);
    wmRefresh(true);
  });

  /* ② 로고 각인 끄기 — 기본 ON, v14부터 언제든 무료로 자유롭게 켜고 끈다 */
  if (wmLogoOffToggle) wmLogoOffToggle.addEventListener('click', () => {
    state.wm.logoOn = !state.wm.logoOn;
    updateWmUI(); updateToolDots(); schedulePreview();
    toast(t(state.wm.logoOn ? 'toast.logoOn' : 'toast.logoOff'), 3000);
  });

  /* ③ 위치 QR — 기본 OFF · 장소명/좌표 직접 입력 또는 GPS */
  function qrHasData() {
    const qr = state.wm.qr;
    return !!(String(qr.label || '').trim() || (typeof qr.lat === 'number' && typeof qr.lng === 'number' && isFinite(qr.lat) && isFinite(qr.lng)));
  }
  function qrMapName(map) { return t('wm.qr.map.' + (map === 'kakao' || map === 'naver' ? map : 'google')); }
  function qrApplyFromInputs() {
    const qr = state.wm.qr;
    qr.label = wmQrLabelInput ? wmQrLabelInput.value.slice(0, 20) : '';
    const rawCoord = wmQrCoordInput ? wmQrCoordInput.value.slice(0, 24) : '';
    qr.coordText = rawCoord;
    const pc = parseCoordText(rawCoord);
    qr.lat = pc.lat;
    qr.lng = pc.lng;
    if (qr.on && !qrHasData()) qr.on = false;
    updateWmUI();
    updateToolDots();
    schedulePreview();
  }
  if (wmQrLabelInput) wmQrLabelInput.addEventListener('input', qrApplyFromInputs);
  if (wmQrCoordInput) wmQrCoordInput.addEventListener('input', qrApplyFromInputs);
  if (wmQrToggle) wmQrToggle.addEventListener('click', () => {
    const qr = state.wm.qr;
    if (qr.on) {
      qr.on = false;
      updateWmUI(); updateToolDots(); schedulePreview();
      toast(t('toast.qrOff'));
      return;
    }
    if (!qrHasData()) {
      const pc = parseCoordText(qr.coordText || '');
      toast((!pc.empty && pc.lat === null) ? t('toast.qrBadCoord') : t('toast.qrNeed'), 3200);
      return;
    }
    qr.on = true;
    updateWmUI(); updateToolDots(); schedulePreview();
    toast(t('toast.qrOn', qrMapName(qr.map || 'google')), 3000);
  });
  if (wmQrMapSeg) Array.from(wmQrMapSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => {
    const m = b.dataset.map;
    state.wm.qr.map = (m === 'kakao' || m === 'naver') ? m : 'google';
    updateWmUI(); updateToolDots(); schedulePreview();
  }));
  if (wmQrGpsBtn) wmQrGpsBtn.addEventListener('click', () => {
    if (!navigator.geolocation || !navigator.geolocation.getCurrentPosition) {
      toast(t('toast.qrGpsUnsupported'), 3200);
      return;
    }
    wmQrGpsBtn.disabled = true;
    const done = () => { try { wmQrGpsBtn.disabled = false; } catch (e) { /* 무시 */ } };
    try {
      navigator.geolocation.getCurrentPosition((pos) => {
        done();
        const c = pos && pos.coords;
        if (!c || !isFinite(c.latitude) || !isFinite(c.longitude)) { toast(t('toast.qrGpsFail'), 3200); return; }
        const qr = state.wm.qr;
        qr.lat = Number(c.latitude);
        qr.lng = Number(c.longitude);
        qr.coordText = qr.lat.toFixed(5) + ', ' + qr.lng.toFixed(5);
        qr.on = true;
        updateWmUI(); updateToolDots(); schedulePreview();
        toast(t('toast.qrGpsOn'), 3200);
      }, (err) => {
        done();
        const denied = err && err.code === 1;
        toast(denied ? t('toast.qrGpsDenied') : t('toast.qrGpsFail'), 3600);
      }, { enableHighAccuracy: false, timeout: 9000, maximumAge: 60000 });
    } catch (e) { done(); toast(t('toast.qrGpsFail'), 3200); }
  });

  /* 프레임 컨트롤은 아래 '에디션·분할 컨트롤'에서 배선한다 */

  memoInput.addEventListener('input', () => {
    state.memo = memoInput.value.slice(0, 24);
    memoCount.textContent = state.memo.length + '/24';
    savePrefs();
    updateToolDots();
    schedulePreview();
  });

  /* ════════════════════════════ 에디션 · 분할 컨트롤 ════════════════════════════ */
  function selectRatio(r) {
    if (!BASE_DIMS[r]) return;
    state.ratio = r;
    state.collage.layout = 'full';
    if (state.ratio === 'polaroid') state.frameTab = 'basic';
    if (zoom.z !== 1) resetZoom();
    savePrefs();
    updateSourceUI();
    syncUI();
    fitViewfinder();
    schedulePreview();
  }
  function bindStyleStrip(strip, dataKey, edition, field) {
    if (!strip) return;
    Array.from(strip.querySelectorAll('button')).forEach((b) => {
      b.addEventListener('click', () => {
        const st = b.dataset[dataKey];
        if (!st) return;
        state[edition][field] = st;
        applyStylePresets(edition, st);
        savePrefs();
        syncUI();
        schedulePreview();
      });
    });
  }
  bindStyleStrip(newsStyleStrip, 'nstyle', 'news', 'style');
  bindStyleStrip(bromideStyleSeg, 'bstyle', 'bromide', 'style');
  bindStyleStrip(magStyleSeg, 'mstyle', 'magazine', 'style');
  bindStyleStrip(cassetteStyleSeg, 'cstyle', 'cassette', 'style');
  bindStyleStrip(cinemaStyleStrip, 'fstyle', 'cinema', 'style');
  bindStyleStrip(cdStyleStrip, 'dstyle', 'cd', 'style');
  ratioButtons.forEach((b) => b.addEventListener('click', () => selectRatio(b.dataset.ratio)));
  ftabButtons.forEach((b) => b.addEventListener('click', () => {
    state.frameTab = b.dataset.ftab;
    syncUI();
    requestAnimationFrame(() => fitViewfinder());
  }));

  function onTextInput(el, getter, setter, counter, max) {
    el.addEventListener('input', () => {
      const lim = el.hasAttribute('data-max-ko') ? (el.maxLength || max) : max;
      const v = el.value.slice(0, lim);
      setter(v);
      if (counter) counter.textContent = v.length + '/' + lim;
      savePrefs();
      updateToolDots();
      schedulePreview();
    });
  }
  Array.from(newsDecadeSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => { state.news.decade = b.dataset.decade; savePrefs(); syncUI(); schedulePreview(); }));
  Array.from(newsPrintSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => { state.news.print = b.dataset.print; savePrefs(); syncUI(); schedulePreview(); }));
  onTextInput(newsMasthead, null, (v) => { state.news.masthead = v; }, newsMastheadCount, 10);
  onTextInput(newsHeadline, null, (v) => { state.news.headline = v; }, newsHeadlineCount, 26);
  onTextInput(newsCaption, null, (v) => { state.news.caption = v; }, newsCaptionCount, 30);
  Array.from(newsHeadlineChips.querySelectorAll('button')).forEach((b, i) => b.addEventListener('click', () => {
    const chip = NEWS_CHIPS[i];
    state.news.headline = chip ? chip.hl[lang] : b.dataset.hl;
    state.news.sub = chip ? chip.sub[lang] : (b.dataset.sub || state.news.sub);
    savePrefs(); syncUI(); schedulePreview();
  }));

  Array.from(bromideStyleSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => { state.bromide.style = b.dataset.bstyle; savePrefs(); syncUI(); schedulePreview(); }));
  onTextInput(bromideTitle, null, (v) => { state.bromide.title = v; }, bromideTitleCount, 14);
  onTextInput(bromideSub, null, (v) => { state.bromide.sub = v; }, bromideSubCount, 20);

  Array.from(magStyleSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => { state.magazine.style = b.dataset.mstyle; savePrefs(); syncUI(); schedulePreview(); }));
  onTextInput(magMasthead, null, (v) => { state.magazine.masthead = v; }, magMastheadCount, 10);
  onTextInput(magTitle, null, (v) => { state.magazine.title = v; }, magTitleCount, 18);
  Array.from(magTitleChips.querySelectorAll('button')).forEach((b, i) => b.addEventListener('click', () => {
    const chip = MAG_CHIPS[i];
    state.magazine.title = chip ? chip[lang] : b.dataset.mt;
    savePrefs(); syncUI(); schedulePreview();
  }));

  Array.from(cassetteStyleSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => { state.cassette.style = b.dataset.cstyle; savePrefs(); syncUI(); schedulePreview(); }));
  onTextInput(cassetteTitle, null, (v) => { state.cassette.title = v; }, cassetteTitleCount, 16);
  onTextInput(cassetteArtist, null, (v) => { state.cassette.artist = v; }, cassetteArtistCount, 20);

  onTextInput(cinemaTitle, null, (v) => { state.cinema.title = v; }, cinemaTitleCount, 16);
  onTextInput(cinemaCast, null, (v) => { state.cinema.cast = v; }, cinemaCastCount, 24);
  onTextInput(cinemaCopy, null, (v) => { state.cinema.copy = v; }, cinemaCopyCount, 28);

  onTextInput(cdTitle, null, (v) => { state.cd.title = v; }, cdTitleCount, 18);
  onTextInput(cdLine, null, (v) => { state.cd.line = v; }, cdLineCount, 28);

  function buildCollageGrid() {
    collageGrid.innerHTML = '';
    COLLAGE_LAYOUTS.forEach((lay) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cbtn'; b.dataset.layout = lay.id;
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', lay.id === state.collage.layout ? 'true' : 'false');
      const lnm = collageLayoutName(lay);
      b.setAttribute('aria-label', lnm); b.title = lnm;
      const S = 40, pad = 2.4;
      const polys = lay.cells.map((poly) => {
        const pts = poly.map(([u, v]) => `${(pad + u * (S - pad * 2)).toFixed(1)},${(pad + v * (S - pad * 2)).toFixed(1)}`).join(' ');
        return `<polygon class="cp" points="${pts}"/>`;
      }).join('');
      b.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">${polys}</svg>`;
      b.addEventListener('click', () => selectCollageLayout(lay.id));
      collageGrid.appendChild(b);
    });
  }
  function selectCollageLayout(id) {
    const lay = COLLAGE_LAYOUTS.find((l) => l.id === id);
    if (!lay) return;
    if (id === 'full') {
      state.collage.layout = 'full';
    } else {
      state.collage.layout = id;
      if (state.ratio !== '3:4' && state.ratio !== '1:1') state.ratio = '3:4';
    }
    savePrefs();
    syncUI();
    fitViewfinder();
    schedulePreview();
  }
  gapRange.addEventListener('input', () => { state.collage.gap = Number(gapRange.value); gapVal.textContent = state.collage.gap + 'px'; setRangeFill(gapRange); updateToolDots(); schedulePreview(); });
  radiusRange.addEventListener('input', () => { state.collage.radius = Number(radiusRange.value); radiusVal.textContent = state.collage.radius + 'px'; setRangeFill(radiusRange); schedulePreview(); });
  Array.from(borderSwatches.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => {
    state.collage.color = b.dataset.color;
    syncUI(); schedulePreview();
  }));

  // 콜라주 칸 탭 → 그 칸 사진 교체
  preview.addEventListener('click', (e) => {
    if (!collageOn() || state.live) return;
    if (state.ratio !== '3:4' && state.ratio !== '1:1') return;
    const rect = preview.getBoundingClientRect();
    const L = layoutFor(state.ratio, previewScaleNow);
    const cx = (e.clientX - rect.left) * (preview.width / rect.width);
    const cy = (e.clientY - rect.top) * (preview.height / rect.height);
    const u = (cx - L.px) / L.pw, v = (cy - L.py) / L.ph;
    if (u < 0 || v < 0 || u > 1 || v > 1) return;
    const layout = currentCollageLayout();
    let hit = -1;
    layout.cells.forEach((poly, i) => { if (hit < 0 && pointInPoly(u, v, poly)) hit = i; });
    if (hit < 0) return;
    pendingCollageCell = hit;
    collageInput.click();
  });
  collageInput.addEventListener('change', async () => {
    const file = collageInput.files && collageInput.files[0];
    collageInput.value = '';
    const cellIdx = pendingCollageCell;
    pendingCollageCell = -1;
    if (!file || cellIdx < 0) return;
    if (file.type && !file.type.startsWith('image/')) { toast(t('toast.onlyImages')); return; }
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.decoding = 'async';
      await new Promise((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('load')); img.src = url; });
      state.collage.custom[cellIdx] = { el: img, w: img.naturalWidth, h: img.naturalHeight };
      schedulePreview();
      toast(t('toast.collageReplaced', cellIdx + 1));
    } catch (err) {
      toast(t('toast.openFailed'));
    }
  });

  /* ════════════════════════════ 비교(원본 ↔ 보정) ════════════════════════════
     v17 — 모바일에서 손가락이 버튼 밖에서 떨어져도(pointerup 유실) 비교 상태가 고착되지 않게
     window 포인터 해제 + 짧은 탭=토글 / 길게 누르기(누르는 동안만)로 다시 썼다.
     (고착되면 renderScene 이 원본 경로로만 그려 아트·필름·보정 변경이 전혀 안 보였다.) */
  let cmpDownAt = 0, cmpPrev = false, cmpHeld = false, cmpTimer = 0;
  function cancelCmp() { if (cmpTimer) { clearTimeout(cmpTimer); cmpTimer = 0; } }
  function setCompare(on) {
    const v = !!on;
    state.compare = v;
    updateCompareUI();
    schedulePreview();
  }
  function clearCompare() {
    if (!state.compare) return;
    state.compare = false;
    updateCompareUI();
  }
  compareBtn.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    cmpDownAt = performance.now();
    cmpPrev = state.compare;
    cmpHeld = false;
    cancelCmp();
    cmpTimer = setTimeout(() => {
      cmpTimer = 0;
      if (!cmpDownAt) return;
      cmpHeld = true;
      state.compare = !cmpPrev;   // 길게 누르는 동안만 반대쪽 보기
      updateCompareUI();
      schedulePreview();
    }, 320);
  });
  const endCompare = () => {
    cancelCmp();
    if (!cmpDownAt) return;
    const dt = performance.now() - cmpDownAt;
    cmpDownAt = 0;
    if (cmpHeld) { state.compare = cmpPrev; cmpHeld = false; }
    else if (dt < 700) { state.compare = !cmpPrev; }   // 짧은 탭 = 원본 비교 켜기/끄기
    updateCompareUI();
    schedulePreview();
  };
  window.addEventListener('pointerup', endCompare, true);
  window.addEventListener('pointercancel', endCompare, true);
  compareBtn.addEventListener('lostpointercapture', endCompare);
  compareBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  compareBtn.addEventListener('click', (e) => {
    if (e.detail === 0) toggleCompare();   // 키보드(Enter/Space)
  });
  function toggleCompare() { setCompare(!state.compare); }
  /* v17 — 아트·필름·보정을 바꾸면 원본 비교는 자동 해제 — 변경이 가려지지 않는다 */
  const deckRoot = document.querySelector('.deck');
  if (deckRoot) {
    deckRoot.addEventListener('click', (e) => {
      const t2 = e.target;
      if (t2 && t2.closest && t2.closest('#compareBtn')) return;
      clearCompare();
    }, true);
    deckRoot.addEventListener('input', () => clearCompare(), true);
  }

  /* ════════════════════════════ 소스 전환 ════════════════════════════ */
  function cycleSource(dir) {
    const step = dir === -1 ? -1 : 1;
    if (state.source.kind === 'sample') {
      state.source = { kind: 'sample', index: (state.source.index + step + SAMPLES.length) % SAMPLES.length };
    } else {
      state.source = { kind: 'sample', index: 0 };
    }
    if (state.live) stopCamera(false);
    resetTransientViewState();
    state.collage.custom = {};
    updateSourceUI();
    updateLiveUI();
    peekVfOverlays(2200);   // v11 — 샘플을 바꾸면 배지·점을 잠깐 보여 준다
    allSamplesReady().then(() => drawPreview());
    toast(t('toast.sampleChanged'));
  }
  sourceBtn.addEventListener('click', () => cycleSource(1));

  /* ════════════════════════════ v11 깨끗한 첫 화면 제스처 ════════════════════════════
     탭: 샘플 배지·원본 칩·점을 2.2초 동안 보기 · 좌우 스와이프: 이전/다음 샘플 · 길게 누르기: 누르는 동안 원본 비교 */
  const vfG = { id: -1, x: 0, y: 0, t: 0, moved: false, timer: 0, holding: false, cmpPrev: false, active: false };
  function vfGestureAllowed() {
    return !state.live && !(sheetOpen && activeTab === 'grade') && zoom.z <= 1.001;
  }
  function cancelVfHold() {
    if (vfG.timer) { clearTimeout(vfG.timer); vfG.timer = 0; }
  }
  function endVfHold() {
    cancelVfHold();
    if (!vfG.holding) return;
    vfG.holding = false;
    state.compare = vfG.cmpPrev;
    updateCompareUI();
    schedulePreview();
  }
  preview.addEventListener('pointerdown', (e) => {
    if (!vfGestureAllowed()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (state.source.kind !== 'sample') { peekVfOverlays(2200); return; }   // 앨범·촬영 사진은 칩으로 샘플 복귀
    if (vfG.active) return;
    vfG.active = true; vfG.id = e.pointerId; vfG.x = e.clientX; vfG.y = e.clientY;
    vfG.t = performance.now(); vfG.moved = false; vfG.holding = false; vfG.cmpPrev = state.compare;
    cancelVfHold();
    vfG.timer = setTimeout(() => {
      vfG.timer = 0;
      if (!vfG.active || vfG.moved) return;
      vfG.holding = true;
      state.compare = true;
      updateCompareUI();
      schedulePreview();
    }, 340);
  });
  preview.addEventListener('pointermove', (e) => {
    if (!vfG.active || e.pointerId !== vfG.id) return;
    if (Math.hypot(e.clientX - vfG.x, e.clientY - vfG.y) > 12 && !vfG.holding) {
      vfG.moved = true;
      cancelVfHold();
    }
  });
  function endVfPointer(e) {
    if (!vfG.active || e.pointerId !== vfG.id) return;
    vfG.active = false;
    if (vfG.holding) { endVfHold(); return; }
    cancelVfHold();
    const dx = e.clientX - vfG.x, dy = e.clientY - vfG.y;
    const dt = performance.now() - vfG.t;
    if (vfG.moved && Math.abs(dx) >= 38 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      cycleSource(dx < 0 ? 1 : -1);
    } else if (!vfG.moved && dt < 420) {
      peekVfOverlays(2200);
    }
  }
  /* v17 — 손가락이 뷰파인더 밖에서 떨어져도(pointerup 유실) 꾹 누르기·스와이프 상태가 남지 않게 window 에서 받는다 */
  window.addEventListener('pointerup', endVfPointer, true);
  window.addEventListener('pointercancel', (e) => {
    if (!vfG.active || e.pointerId !== vfG.id) return;
    vfG.active = false;
    endVfHold();
  }, true);
  preview.addEventListener('contextmenu', (e) => e.preventDefault());

  /* v17 — 촬영·불러오기 직전에 부르는 임시 상태 초기화.
     원본 비교·꾹 누르기·스와이프가 남아 있으면 새 사진에서 아트·필름·보정 변경이 안 보이던 버그의 뿌리. */
  function resetTransientViewState() {
    cancelVfHold();
    vfG.active = false; vfG.holding = false; vfG.moved = false;
    cancelCmp(); cmpDownAt = 0; cmpHeld = false;
    if (state.compare) { state.compare = false; updateCompareUI(); }
  }

  albumBtn.addEventListener('click', () => {
    if (state.live) stopCamera(false);
    fileInput.click();
  });

  /* v17 — 고해상도 카메라 사진(예: 4000×3000 · EXIF 회전) 도 무리 없이 불러온다.
     1순위 createImageBitmap(imageOrientation:'from-image') → 긴 변이 2400px 를 넘으면 줄여서 캔버스에
     2순위 <img> (브라우저가 EXIF 회전을 자동 반영) */
  const SOURCE_MAX_EDGE = 2400;
  async function loadUserImage(file) {
    const url = URL.createObjectURL(file);
    try {
      if (typeof createImageBitmap === 'function') {
        try {
          const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
          const w = bmp.width, h = bmp.height;
          const m = Math.max(w, h);
          if (m > SOURCE_MAX_EDGE) {
            const k = SOURCE_MAX_EDGE / m;
            const c = makeCanvas();
            c.width = Math.max(1, Math.round(w * k));
            c.height = Math.max(1, Math.round(h * k));
            const x = c.getContext('2d');
            x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
            x.drawImage(bmp, 0, 0, c.width, c.height);
            try { if (bmp.close) bmp.close(); } catch (e) { /* 무시 */ }
            return { el: c, w: c.width, h: c.height };
          }
          return { el: bmp, w, h };
        } catch (e) { /* 아래 <img> 경로로 */ }
      }
      const img = new Image();
      img.decoding = 'async';
      await new Promise((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error('load'));
        img.src = url;
      });
      return { el: img, w: img.naturalWidth, h: img.naturalHeight };
    } finally {
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) { /* 무시 */ } }, 4000);
    }
  }

  /* v17 — 앨범 선택 · 기기 기본 카메라 폴백(cameraInput) 공통 로더.
     불러온 뒤 반드시 resetTransientViewState() 로 원본 비교·꾹 누르기 상태를 끈다. */
  async function loadChosenPhoto(file, fromCamera) {
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      toast(t('toast.onlyImages'));
      return;
    }
    try {
      const got = await loadUserImage(file);
      if (!got || !got.el || !(got.w > 0) || !(got.h > 0)) throw new Error('empty');
      if (state.live) stopCamera(false);   // v19 — 전체화면 라이브 중 앨범 선택 시 스트림 정지·전체화면 종료
      resetTransientViewState();
      state.collage.custom = {};
      state.source = { kind: 'album', img: got.el, el: got.el, w: got.w, h: got.h, fromCamera: !!fromCamera, name: file.name || t(fromCamera ? 'source.captured' : 'source.album') };
      updateSourceUI();
      drawPreview();
      toast(t(fromCamera ? 'toast.captured' : 'toast.albumLoaded'));
    } catch (e) {
      toast(t('toast.openFailed'));
    }
  }
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    await loadChosenPhoto(file, false);
  });
  if (cameraInput) cameraInput.addEventListener('change', async () => {
    const file = cameraInput.files && cameraInput.files[0];
    cameraInput.value = '';
    await loadChosenPhoto(file, true);
  });

  /* ════════════════════════════ 카메라 (v17 — 앱 안 실시간 뷰파인더) ════════════════════════════
     · 카메라 버튼 → getUserMedia 로 뷰파인더 안에 실시간 스트림을 띄우고, 지금 고른 아트·필름·보정을
       실시간으로 입혀 보여 준다.
     · 셔터 = 실제 촬영(찰칵) → 그 프레임을 편집 프리뷰로 올리고 스트림을 끈다 → 이제 아트·필름·보정을
       바꾼 뒤 다시 셔터(저장)를 누른다. 비밀저장소 ON 이면 저장은 암호화 비밀 폴더로만 간다.
     · getUserMedia 를 못 쓰면(미지원·권한 거부·비보안·첫 프레임 없음) 조용히 안내하고
       기기 기본 카메라 입력(<input type=file capture="environment">)으로 폴백한다. */
  let stream = null;
  let liveRaf = 0, liveLast = 0;
  let camStarting = false;
  let capturePending = false;

  /* ════════════════════════════ v19 — 유라이크 전체화면 라이브 카메라 ════════════════════════════
     · LIVE 가 켜지면 body.is-live-fullscreen + #liveUI 로 100vw×100dvh 전체화면 뷰파인더를 띄운다.
     · 상단 미니 알약(일반/비밀) · ↻ · × / 하단 필터칩(아트·필름) · 눈·비 세기 슬라이더 · 앨범 · 셔터 · 편집. */
  let liveFilterMode = 'art';

  function isFullscreenLive() {
    return state.live && document.body.classList.contains('is-live-fullscreen');
  }
  function enterFullscreenLive() {
    if (!state.live) return;
    document.body.classList.add('is-live-fullscreen');
    if (liveUI) liveUI.hidden = false;
    liveFilterMode = state.art ? 'art' : ((state.filterId && state.filterId !== 'none') ? 'film' : 'art');
    fitViewfinder();
    updateSecretUI();
    /* v22 — 전체화면 GPU 라이브 진입: <video> CSS filter + 거울 반전 + 캐시 오버레이 적용 */
    updateLiveLook(true);
  }
  function exitFullscreenLive() {
    if (liveFsFlash) liveFsFlash.classList.remove('go');
    document.body.classList.remove('is-live-fullscreen');
    if (liveUI) liveUI.hidden = true;
  }

  function buildLiveChips() {
    if (!liveChipRow) return;
    liveChipRow.innerHTML = '';
    const mkChip = () => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'lfs-chip';
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
      return b;
    };
    const mkPart = (cls, text) => {
      const s = document.createElement('span');
      if (cls) s.className = cls;
      s.setAttribute('aria-hidden', 'true');
      s.textContent = text;
      return s;
    };
    if (liveFilterMode === 'film') {
      FILTERS.forEach((f) => {
        const b = mkChip();
        b.dataset.liveFilm = f.id;
        b.style.setProperty('--s1', f.sw[0]); b.style.setProperty('--s2', f.sw[1]); b.style.setProperty('--s3', f.sw[2]);
        const sw = document.createElement('span'); sw.className = 'lfs-sw'; sw.setAttribute('aria-hidden', 'true');
        const nm = document.createElement('span'); nm.textContent = filterName(f);
        b.appendChild(sw); b.appendChild(nm);
        b.addEventListener('click', () => liveSelectFilm(f.id));
        liveChipRow.appendChild(b);
      });
      const back = document.createElement('button');
      back.type = 'button'; back.className = 'lfs-chip is-mode'; back.dataset.liveMode = 'art';
      back.setAttribute('aria-checked', 'false');
      back.appendChild(mkPart('lfs-chip-ic', '✦'));
      back.appendChild(mkPart('', t('live.art')));
      back.addEventListener('click', () => { liveFilterMode = 'art'; buildLiveChips(); });
      liveChipRow.appendChild(back);
    } else {
      const orig = mkChip(); orig.dataset.liveArt = '';
      orig.appendChild(mkPart('lfs-chip-ic', '◯'));
      orig.appendChild(mkPart('', t('art.original')));
      orig.addEventListener('click', () => liveSelectArt(''));
      liveChipRow.appendChild(orig);
      ART_MODES.forEach((m) => {
        const b = mkChip(); b.dataset.liveArt = m.id;
        b.appendChild(mkPart('lfs-chip-ic', m.icon));
        b.appendChild(mkPart('', artName(m)));
        b.addEventListener('click', () => liveSelectArt(m.id));
        liveChipRow.appendChild(b);
      });
      const film = document.createElement('button');
      film.type = 'button'; film.className = 'lfs-chip is-mode'; film.dataset.liveMode = 'film';
      film.setAttribute('aria-checked', 'false');
      film.appendChild(mkPart('lfs-chip-ic', '◎'));
      film.appendChild(mkPart('', t('live.film')));
      film.addEventListener('click', () => { liveFilterMode = 'film'; buildLiveChips(); });
      liveChipRow.appendChild(film);
    }
    updateLiveFilterUI(true);
  }

  function updateLiveFilterUI(center) {
    if (liveMoodWrap) {
      const m = currentArt();
      const showMood = liveFilterMode !== 'film' && artHasMood(m);
      liveMoodWrap.hidden = !showMood;
      if (showMood) {
        const v = artMoodValue();
        if (liveMoodIcon) liveMoodIcon.textContent = m.icon;
        if (liveMoodVal) liveMoodVal.textContent = v + '%';
        if (liveMoodRange) { liveMoodRange.value = String(v); setRangeFill(liveMoodRange); }
      }
    }
    if (!liveChipRow) return;
    Array.from(liveChipRow.querySelectorAll('.lfs-chip')).forEach((b) => {
      let on = false;
      if (b.dataset.liveArt !== undefined) on = state.art ? b.dataset.liveArt === state.art : b.dataset.liveArt === '';
      else if (b.dataset.liveFilm !== undefined) on = !state.art && state.filterId === b.dataset.liveFilm;
      else return;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (center) {
      const act = liveChipRow.querySelector('.lfs-chip.is-active');
      if (act && act.scrollIntoView) {
        try { act.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) { /* 무시 */ }
      }
    }
  }

  /* ════════════════════════════ v22 — GPU 60fps 무지연 라이브 룩 ════════════════════════════
     · 라이브 전체화면에서는 <video> 자체(하드웨어 가속)를 화면에 직접 보여 준다 — CPU getImageData/putImageData 0회.
     · 색감은 <video> 의 CSS filter(brightness·contrast·saturate·sepia·hue-rotate·grayscale)로 0ms 비용(네이티브 60fps).
     · 눈·비·노을·햇살 아트 오버레이 + 비네트 + 색온도 틴트는 #liveOverlay 캔버스에 "필터가 바뀔 때만 한 번" 그려
       깍아 둔다(매 프레임 rAF 재그리기 0).
     · 전면 카메라 거울 반전은 <video> 에 translateZ(0) scaleX(-1) — GPU 레이어 승격. */
  let liveLookSeq = 0;
  let liveOverlayRedraws = 0;
  let liveOverlayKey = '';
  let liveLookInfo = { css: 'none', filter: 'none' };

  function liveCssFilter() {
    const f = currentFilter();
    const base = LIVE_FILTER_CSS[f.id] || LIVE_FILTER_CSS.none;
    const adj = state.grade || {};
    const expMul = Math.pow(2, (adj.exposure || 0) / 50);
    const conAdj = adj.contrast || 0;
    const conK = conAdj >= 0 ? 1 + (conAdj / 100) * 0.9 : 1 + (conAdj / 100) * 0.62;
    const satAdj = 1 + (adj.saturation || 0) / 100;
    const youth = clamp((adj.youth || 0) / 100, 0, 1);
    const br = clamp(base.brightness * expMul * (1 + 0.05 * youth), 0.3, 2.6);
    const ct = clamp(base.contrast * conK * (1 - 0.02 * youth), 0.3, 2.4);
    const st = clamp(base.saturate * satAdj * (1 - 0.04 * youth), 0, 3.4);
    let sep = base.sepia;
    let hue = base.hue;
    const tempAdj = adj.temperature || 0;
    if (tempAdj > 0) { sep = clamp(sep + (tempAdj / 100) * 0.26, 0, 0.6); hue -= (tempAdj / 100) * 6; }
    const gray = base.grayscale;
    const identity = Math.abs(br - 1) < 0.004 && Math.abs(ct - 1) < 0.004 && Math.abs(st - 1) < 0.004 && sep < 0.004 && gray < 0.004 && Math.abs(hue) < 0.25 && tempAdj === 0;
    if (identity) return { css: 'none', filter: f.id, brightness: 1, contrast: 1, saturate: 1, sepia: 0, hue: 0, grayscale: 0, temp: tempAdj, youth };
    const parts = [];
    if (Math.abs(br - 1) >= 0.004) parts.push(`brightness(${br.toFixed(3)})`);
    if (Math.abs(ct - 1) >= 0.004) parts.push(`contrast(${ct.toFixed(3)})`);
    if (Math.abs(st - 1) >= 0.004) parts.push(`saturate(${st.toFixed(3)})`);
    if (sep >= 0.004) parts.push(`sepia(${sep.toFixed(3)})`);
    if (Math.abs(hue) >= 0.25) parts.push(`hue-rotate(${hue.toFixed(1)}deg)`);
    if (gray >= 0.004) parts.push(`grayscale(${gray.toFixed(3)})`);
    const css = parts.join(' ');
    return { css: css || 'none', filter: f.id, brightness: br, contrast: ct, saturate: st, sepia: sep, hue: hue, grayscale: gray, temp: tempAdj, youth };
  }

  function liveOverlayLayout() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const vw = window.innerWidth || document.documentElement.clientWidth || 390;
    const vh = window.innerHeight || document.documentElement.clientHeight || 844;
    const w = clamp(Math.round(vw * dpr), 240, 900);
    const h = Math.max(240, Math.round(w * (vh / Math.max(1, vw))));
    return { W: w, H: h, scale: w / 1080, px: 0, py: 0, pw: w, ph: h };
  }

  function drawLiveOverlay() {
    if (!liveOverlay || !liveOverlayCtx) return;
    const L = liveOverlayLayout();
    const m = currentArt();
    const hasArt = !!(m && m.overlay);
    const mood = artMoodValue();
    const moodKey = (hasArt && (m.overlay === 'snow' || m.overlay === 'rain')) ? Math.round(mood) : 0;
    const vig = pipe ? pipe.vignette : 0;
    const temp = state.grade.temperature || 0;
    const key = `${LIVE_GPU_TUNE}|${m ? m.id : ''}|${hasArt ? m.overlay : ''}|${moodKey}|${L.W}x${L.H}|${Math.round(vig)}|${Math.round(temp)}`;
    if (key === liveOverlayKey && liveOverlay.width === L.W && liveOverlay.height === L.H) return;
    if (liveOverlay.width !== L.W || liveOverlay.height !== L.H) { liveOverlay.width = L.W; liveOverlay.height = L.H; }
    const cx = liveOverlayCtx;
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalAlpha = 1;
    cx.globalCompositeOperation = 'source-over';
    cx.clearRect(0, 0, L.W, L.H);
    if (hasArt) drawSceneArt(cx, L);
    if (vig > 0.5) drawVignette(cx, L);
    if (Math.abs(temp) >= 2) {
      const a = Math.min(0.26, Math.abs(temp) / 100 * 0.26);
      cx.fillStyle = temp > 0 ? `rgba(255,152,64,${a.toFixed(3)})` : `rgba(70,132,255,${a.toFixed(3)})`;
      cx.fillRect(0, 0, L.W, L.H);
    }
    liveOverlayKey = key;
    liveOverlayRedraws++;
    liveOverlay.dataset.overlayKey = key;
    liveOverlay.dataset.redraws = String(liveOverlayRedraws);
    liveOverlay.dataset.art = hasArt ? m.overlay : 'none';
    liveOverlay.dataset.mood = String(moodKey);
  }

  function updateLiveLook(force) {
    if (!state.live) return;
    try { buildPipeline(); } catch (e) { /* 무시 */ }
    const look = liveCssFilter();
    if (video) {
      video.style.filter = look.css === 'none' ? '' : look.css;
      video.style.transform = state.facing === 'user' ? 'translateZ(0) scaleX(-1)' : 'translateZ(0)';
      video.style.willChange = 'filter';
      video.dataset.liveFilter = look.css;
      video.dataset.liveLook = String(++liveLookSeq);
      video.dataset.mirror = state.facing === 'user' ? '1' : '0';
    }
    if (force) liveOverlayKey = '';
    try { drawLiveOverlay(); } catch (e) { /* 다음 변경에서 회복 */ }
    liveLookInfo = look;
  }

  function liveRenderNow() {
    if (!state.live) return;
    updateLiveLook();
  }

  function liveSelectArt(id) {
    if (!id || state.art === id) {
      applyOriginalDefaults();
      noiseIdx = (noiseIdx + 1) % noiseTiles.length;
      syncUI();
      updateArtUI();
    } else {
      applyArtMode(id, true);   // 전체화면 라이브에서는 토스트 없이 조용히 교체
    }
    updateLiveFilterUI();
    liveRenderNow();
  }

  function liveSelectFilm(id) {
    selectFilter(id, false);
    updateLiveFilterUI();
    liveRenderNow();
  }

  if (liveMoodRange) liveMoodRange.addEventListener('input', () => {
    const m = currentArt();
    if (!artHasMood(m)) return;
    const v = clamp(Math.round(Number(liveMoodRange.value) || 0), 0, 100);
    state.artMoods[m.id] = v;
    if (liveMoodVal) liveMoodVal.textContent = v + '%';
    if (artMoodRange) { artMoodRange.value = String(v); setRangeFill(artMoodRange); }
    if (artMoodVal) artMoodVal.textContent = v + '%';
    setRangeFill(liveMoodRange);
    liveRenderNow();
  });

  function stopStreamTracks() {
    if (stream) {
      try { stream.getTracks().forEach((tk) => { try { tk.stop(); } catch (e) { /* 무시 */ } }); } catch (e) { /* 무시 */ }
      stream = null;
    }
    try { video.pause(); } catch (e) { /* 무시 */ }
    try { video.srcObject = null; } catch (e) { /* 무시 */ }
    try { video.removeAttribute('src'); } catch (e) { /* 무시 */ }
  }

  function cameraFallback() {
    stopCamera(false);
    toast(t('toast.cameraFallback'), 3600);
    try { if (cameraInput) cameraInput.click(); } catch (e) { /* 무시 */ }
  }

  async function startCamera() {
    if (camStarting) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast(t('toast.cameraUnsupported'), 3000);
      try { if (cameraInput) cameraInput.click(); } catch (e) { /* 무시 */ }
      return;
    }
    camStarting = true;
    stopStreamTracks();
    cancelAnimationFrame(liveRaf); liveRaf = 0;
    try {
      /* v20 — 초선명 스트림: 3:4 기본 출력(1080×1440)에 맞춰 고해상도 ideal 요청(기기 사정에 따라 자동 협상) */
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: state.facing === 'user' ? 'user' : { ideal: 'environment' },
          width: { ideal: 1080 },
          height: { ideal: 1440 },
        },
        audio: false,
      });
      if (!stream || !stream.getVideoTracks || !stream.getVideoTracks().length) throw new Error('no-video');
      video.srcObject = stream;
      /* v17 — state.live 를 먼저 켜고 UI 를 바로 바꿔야 한다. 일부 WebView 는 play() 약속이 늦게(또는 안) 풀려서
         await video.play() 뒤에만 live 로 두면 카메라 화면이 영영 안 뜼다. */
      state.live = true;
      state.compare = false;
      updateCompareUI();
      enterFullscreenLive();
      updateLiveUI();
      fitViewfinder();
      liveLast = 0;
      try { const p = video.play(); if (p && p.catch) p.catch(() => { /* 자동 재생이 막혀도 프레임이 오면 그림 */ }); } catch (e) { /* 무시 */ }
      liveRaf = requestAnimationFrame(liveTick);
      /* 첫 프레임이 준비될 때까지 최대 2.5초 — 그래도 없으면 기본 카메라로 폴백 */
      const t0 = performance.now();
      while (state.live && !(video.videoWidth > 0 && video.readyState >= 2)) {
        if (performance.now() - t0 > 2500) { cameraFallback(); return; }
        await new Promise((res) => setTimeout(res, 60));
      }
    } catch (err) {
      cameraFallback();
    } finally {
      camStarting = false;
    }
  }

  function stopCamera(restore) {
    stopStreamTracks();
    state.live = false;
    cancelAnimationFrame(liveRaf);
    liveRaf = 0;
    /* v22 — GPU 라이브 룩(필터·거울·캐시 오버레이) 정리 */
    if (video) {
      video.style.filter = '';
      video.style.transform = '';
      video.style.willChange = '';
      video.dataset.liveFilter = 'off';
      video.dataset.liveLook = '0';
      video.dataset.mirror = '0';
    }
    liveOverlayKey = '';
    exitFullscreenLive();
    updateLiveUI();
    updateSourceUI();
    if (restore !== false) { fitViewfinder(); schedulePreview(); }
  }

  /* v22 — GPU 라이브 rAF 루프: 캔버스·픽셀 작업 0회(getImageData/putImageData 0).
     프레임 간격(FPS)과 콜백 비용만 재서 실기기 성능을 진단한다 — 콜백 오버헤드 < 2ms. */
  let liveFrameMs = 0, liveFrameCount = 0, liveFps = 0;
  function liveTick(t) {
    if (!state.live) return;
    liveRaf = requestAnimationFrame(liveTick);   // v17 — 한 프레임 오류가 나도 루프가 죽지 않게 먼저 예약
    const t0 = performance.now();
    liveFrameCount++;
    if (liveLast) {
      const gap = t - liveLast;
      if (gap > 0 && gap < 2000) liveFps = liveFps ? liveFps * 0.9 + (1000 / gap) * 0.1 : 1000 / gap;
    }
    liveLast = t;
    const dt = performance.now() - t0;
    liveFrameMs = liveFrameMs ? liveFrameMs * 0.8 + dt * 0.2 : dt;
  }

  function captureFrame() {
    if (capturePending) return;
    if (!state.live || !video.videoWidth) { toast(t('toast.cameraNotReady')); return; }
    const wasFs = isFullscreenLive();
    try {
      const L = layoutFor(state.ratio, 1);
      const c = makeCanvas();
      c.width = L.pw;
      c.height = L.ph;
      const cx = c.getContext('2d');
      /* v20 — 촬영 캡처도 고화질 이중선형(imageSmoothingQuality:'high')으로 뭉개짐 없이 또렷하게 */
      cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
      drawCover(cx, { el: video, w: video.videoWidth, h: video.videoHeight }, 0, 0, c.width, c.height, state.facing === 'user');
      playShutterSound();
      /* v19 — 전체화면에서는 짧은 화이트 플래시를 먼저 터뜨리고 150ms 뒤 전체화면을 닫아 화이트 매거진 편집 화면으로 매끄럽게 복귀 */
      if (wasFs && liveFsFlash) {
        liveFsFlash.classList.remove('go');
        void liveFsFlash.offsetWidth;
        liveFsFlash.classList.add('go');
      }
      const finalize = () => {
        capturePending = false;
        stopCamera(false);
        state.source = { kind: 'captured', canvas: c };
        state.collage.custom = {};
        resetTransientViewState();   // ★ 촬영 뒤 원본 비교·꾹 누르기 상태를 반드시 초기화
        updateSourceUI();
        updateCompareUI();
        flash();
        drawPreview();               // ★ rAF 예약이 아니라 즉시 그린다 (촬영 직후 첫 프레임 보장)
        toast(t('toast.captured'));
      };
      if (wasFs) {
        capturePending = true;
        setTimeout(finalize, 150);
      } else {
        finalize();
      }
    } catch (e) {
      capturePending = false;
      stopCamera(false);
      toast(t('toast.cameraFailed'), 3000);
    }
  }

  function flipCamera() {
    state.facing = state.facing === 'user' ? 'environment' : 'user';
    startCamera();
  }
  cameraBtn.addEventListener('click', () => {
    if (state.live) flipCamera(); else startCamera();
  });
  if (vfLiveFlip) vfLiveFlip.addEventListener('click', () => { if (state.live) flipCamera(); });
  liveClose.addEventListener('click', () => {
    stopCamera(true);
    toast(t('toast.cameraOff'));
  });
  /* v19 — 전체화면 라이브 플로팅 컨트롤 */
  if (liveFsClose) liveFsClose.addEventListener('click', () => {
    stopCamera(true);
    toast(t('toast.cameraOff'));
  });
  if (liveFsFlip) liveFsFlip.addEventListener('click', () => { if (state.live) flipCamera(); });
  if (liveAlbumBtn) liveAlbumBtn.addEventListener('click', () => { fileInput.click(); });
  if (liveFsShutter) liveFsShutter.addEventListener('click', () => { if (state.live) captureFrame(); });
  if (liveEditBtn) liveEditBtn.addEventListener('click', () => { if (state.live) captureFrame(); });
  if (liveNormalBtn) liveNormalBtn.addEventListener('click', () => secretSetNormal());
  if (liveSecretBtn) liveSecretBtn.addEventListener('click', () => secretRequestOn());
  /* v17 — 탭이 백그라운드로 가면 카메라 스트림을 반드시 해제 (배터리·카메라 점유 누수 0) */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (state.live || stream)) stopCamera(true);
  });
  window.addEventListener('pagehide', () => { if (state.live || stream) stopCamera(false); });

  /* ════════════════════════════ 저장 (v14 — 전 기능 100% 무료) ════════════════════════════ */
  /* 매직 넘버 검증: JPG = FF D8 FF, PNG = 89 50 4E 47 0D 0A 1A 0A */
  function bytesMatchMagic(b, mime) {
    if (!b || b.length < 8) return false;
    if (mime === 'image/png') {
      return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47 && b[4] === 0x0D && b[5] === 0x0A && b[6] === 0x1A && b[7] === 0x0A;
    }
    return b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF;
  }
  function dataUrlToBytes(dataUrl) {
    const i = dataUrl.indexOf(',');
    if (i < 0) return null;
    const bin = atob(dataUrl.slice(i + 1));
    const arr = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k);
    return arr;
  }
  function bytesToDataUrl(bytes, mime) {
    let s = '';
    const CH = 0x8000;
    for (let i = 0; i < bytes.length; i += CH) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    }
    return `data:${mime};base64,` + btoa(s);
  }

  /* Canvas → 실제 바이트. JPG/PNG 매직 넘버까지 확인하고 MIME을 명시한 Blob을 만든다.
     (toBlob이 빈 파일·다른 형식을 내면 toDataURL 경로로 폴백) */
  async function encodeCanvas(canvas, mime, q) {
    const type = mime === 'image/png' ? 'image/png' : 'image/jpeg';
    let bytes = null;
    if (typeof canvas.toBlob === 'function') {
      try {
        const b = await new Promise((resolve) => {
          let done = false;
          const fin = (v) => { if (!done) { done = true; resolve(v); } };
          try { canvas.toBlob((bb) => fin(bb), type, q); } catch (e) { fin(null); }
          setTimeout(() => fin(null), 5000);
        });
        if (b && b.size > 0) bytes = new Uint8Array(await b.arrayBuffer());
      } catch (e) { bytes = null; }
    }
    if (!bytes || !bytesMatchMagic(bytes, type)) {
      try { bytes = dataUrlToBytes(canvas.toDataURL(type, q)); } catch (e) { bytes = null; }
    }
    if (!bytes || !bytesMatchMagic(bytes, type)) return null;
    const blob = new Blob([bytes], { type });
    const dataUrl = bytesToDataUrl(bytes, type);
    return { blob, bytes, dataUrl, type, ext: type === 'image/png' ? 'png' : 'jpg' };
  }

  function stampForFile(d) {
    return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}_${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`;
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    // 안드로이드 다운로드 매니저가 파일을 다 받을 때까지 blob URL을 유지한다 (즉시 revoke 금지 → 0바이트/깨진 파일 방지)
    setTimeout(() => {
      try { a.remove(); } catch (e) { /* 무시 */ }
      URL.revokeObjectURL(url);
    }, 60000);
  }

  /* blob: 다운로드가 막히는 인앱 웹뷰용 data: URL 다운로드 폴백 */
  function triggerDataUrlDownload(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { try { a.remove(); } catch (e) { /* 무시 */ } }, 2000);
  }

  /* ── 저장 완료 미리보기 모달: 길게 눌러 저장 · 공유하기 ── */
  let savedInfo = null;
  function openSavedModal(enc, filename, w, h) {
    savedInfo = { dataUrl: enc.dataUrl, blob: enc.blob, filename, mime: enc.type };
    if (savedImg) savedImg.src = enc.dataUrl;
    if (savedMeta) savedMeta.textContent = `${enc.ext.toUpperCase()} · ${w}×${h} · ${(enc.blob.size / 1024).toFixed(0)}KB · ${filename}`;
    if (savedBackdrop) savedBackdrop.hidden = false;
  }
  function closeSaved() { if (savedBackdrop) savedBackdrop.hidden = true; }
  if (savedClose) savedClose.addEventListener('click', closeSaved);
  if (savedBackdrop) savedBackdrop.addEventListener('click', (e) => { if (e.target === savedBackdrop) closeSaved(); });
  if (savedDownload) savedDownload.addEventListener('click', () => {
    if (!savedInfo) return;
    const ua = navigator.userAgent || '';
    if (/Android/i.test(ua) && savedInfo.dataUrl) triggerDataUrlDownload(savedInfo.dataUrl, savedInfo.filename);
    else triggerDownload(savedInfo.blob, savedInfo.filename);
    toast(t('toast.savedAgain'), 3200);
  });
  if (savedShare) savedShare.addEventListener('click', async () => {
    if (!savedInfo) return;
    try {
      const file = new File([savedInfo.blob], savedInfo.filename, { type: savedInfo.mime });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: t('toast.shareTitle') });
        toast(t('toast.shareOpened'), 3200);
      } else {
        toast(t('toast.shareUnsupported'), 3800);
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      toast(t('toast.shareFailed'), 3600);
    }
  });

  async function handleShutter() {
    shutterKick();
    if (state.live) { captureFrame(); return; }
    if (state.compare) { state.compare = false; updateCompareUI(); schedulePreview(); }
    await doSave(currentFilter());
  }
  shutterBtn.addEventListener('click', handleShutter);

  async function doSave(filter) {
    shutterBtn.classList.remove('is-saving');
    void shutterBtn.offsetWidth;
    shutterBtn.classList.add('is-saving');
    playShutterSound();
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) { /* 무시 */ }

    const out = makeCanvas();
    noiseIdx = (noiseIdx + 1) % noiseTiles.length;
    buildPipeline();   // v18 — 저장 직전 최신 상태로 파이프라인(무보정 원본 판정 포함)을 다시 만든다
    renderScene(out, 1, { compare: false });

    const isPng = state.format === 'png';
    const mime = isPng ? 'image/png' : 'image/jpeg';
    const enc = await encodeCanvas(out, mime, isPng ? undefined : 0.96);   // v20 — 저장본 JPEG 품질 0.96
    if (!enc) { toast(t('toast.saveFailed')); return; }
    const dims = out.width + '×' + out.height;
    const fmtTag = isPng ? 'PNG' : 'JPG';

    /* v15 — 🔒 비밀저장소 모드: 갤러리/다운로드(a.download)로 절대 내보내지 않고,
       기기 내부 앱 전용 IndexedDB(secret_photos)에 AES-GCM 암호문으로만 저장한다. 서버 전송 0. */
    if (secret.enabled) {
      if (!secret.unlocked || !secret.key) {
        toast(t('secret.needUnlock'), 3000);
        openPinModal(secretLoadMeta() ? 'unlock' : 'set', 'enableMode');
        return;
      }
      /* v15 PRO — 비밀 폴더는 무료 체험 3장까지. 4번째 저장부터 PRO(준비 중) 안내만 띄운다.
         이미 저장된 사진의 열람·PIN 해제·내보내기·삭제는 항상 무료 — 여기서는 새 저장만 막는다. */
      if (window.RetroPro && !window.RetroPro.canSaveSecret()) {
        toast(t('toast.secretLimit'), 3200);
        openProModal('secret-limit');
        return;
      }
      try {
        await secretSavePhoto(enc, filter, out, new Date());
        await reloadSecretGrid();
        resetSecretIdle();
        flash();
        toast(t('toast.secretSaved', fmtTag, dims), 3200);
      } catch (e) {
        toast(t('toast.saveFailed'), 2800);
      }
      return;
    }

    const blob = enc.blob;

    const now = new Date();
    const filename = `lumi_${stampForFile(now)}.${enc.ext}`;   // 특수문자·한글·공백 없는 고정 파일명
    triggerDownload(blob, filename);

    // 필름롤 썸네일
    const tw = 320;
    const th = makeCanvas();
    th.width = tw;
    th.height = Math.max(1, Math.round(tw * out.height / out.width));
    const tx = th.getContext('2d');
    tx.imageSmoothingEnabled = true;
    tx.imageSmoothingQuality = 'high';
    tx.drawImage(out, 0, 0, th.width, th.height);
    let thumb = '';
    try { thumb = th.toDataURL('image/jpeg', 0.8); } catch (e) { thumb = ''; }

    const item = {
      id: String(now.getTime()) + '-' + Math.floor(Math.random() * 1e5),
      blob,
      thumb,
      w: out.width,
      h: out.height,
      filterId: filter.id,
      filterName: filterName(filter),
      ratio: state.ratio,
      memo: state.ratio === 'polaroid' ? state.memo.trim() : '',
      stamp: state.stamp,
      createdAt: now.getTime(),
    };
    try { await rollAdd(item); } catch (e) { memRoll.unshift(item); if (memRoll.length > MAX_ROLL) memRoll.length = MAX_ROLL; }
    await refreshRoll();
    flash();
    openSavedModal(enc, filename, out.width, out.height);
    toast(t('toast.saved', fmtTag, dims));
  }

  /* ── 셔터음 (Web Audio 합성) ── */
  let audioCtx = null;
  function playShutterSound() {
    if (!state.sound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t = audioCtx.currentTime;
      const burst = (start, dur, freq, vol) => {
        const len = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
        const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 1.1;
        const gn = audioCtx.createGain();
        gn.gain.setValueAtTime(vol, start);
        gn.gain.exponentialRampToValueAtTime(0.001, start + dur);
        src.connect(bp); bp.connect(gn); gn.connect(audioCtx.destination);
        src.start(start); src.stop(start + dur);
      };
      burst(t, 0.045, 2600, 0.45);         // 찰칵 — 첫 번째 셔터
      burst(t + 0.065, 0.06, 1150, 0.3);   // 둘째 날
      const osc = audioCtx.createOscillator();
      const og = audioCtx.createGain();
      osc.type = 'square'; osc.frequency.setValueAtTime(180, t);
      og.gain.setValueAtTime(0.12, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      osc.connect(og); og.connect(audioCtx.destination);
      osc.start(t); osc.stop(t + 0.035);
    } catch (e) { /* 소리가 막혀 있어도 저장은 계속 */ }
  }
  /* ── v12 오프닝 음성 — 표지가 닫히며 깨끗한 첫 화면으로 넘어가는 순간 1회 재생 ──
     · 지금 언어(ko/en/ja)에 맞는 밝은 안내 음성 MP3를 1회 재생한다.
     · 헤더 사운드 토글(🔊/🔇)이 OFF면 재생하지 않는다.
     · 표지를 탭해서 닫으면 사용자 제스처 안에서 바로 재생.
     · 1.4초 자동 닫힘 때 브라우저가 자동재생을 막으면(NotAllowedError) 조용히 넘기고,
       직후 첫 터치·클릭·키 입력에서 한 번 자연스럽게 재생한다(콘솔 오류 0). */
  /* v15 루미 — 기존 intro_ko.mp3 가 변경 전 앱 이름을 말하고 있어 기본 재생을 잠시 꺼 둔다.
     새 루미 안내 음성 MP3로 교체할 준비가 되면 INTRO_ENABLED = true 로 바꿔 준다. */
  const INTRO_ENABLED = false;
  const INTRO_SRC = {
    ko: 'assets/audio/intro_ko.mp3?v=15',
    en: 'assets/audio/intro_en.mp3?v=15',
    ja: 'assets/audio/intro_ja.mp3?v=15'
  };
  const introAudios = {};
  let introFallbackArmed = false;
  let introFallbackHandler = null;

  function ensureIntroAudio(code) {
    if (!INTRO_ENABLED) return null;   // v15 — 새 루미 MP3 교체 전까지 오프닝 음성 사용 안 함
    const key = (code === 'en' || code === 'ja') ? code : 'ko';
    let a = introAudios[key];
    if (!a) {
      try {
        a = new Audio();
        a.preload = 'auto';
        a.volume = 0.9;
        a.setAttribute('playsinline', '');
        a.src = INTRO_SRC[key];
        a.load();
        introAudios[key] = a;
      } catch (e) { return null; }
    }
    return a;
  }
  function disarmIntroFallback() {
    if (!introFallbackArmed) return;
    introFallbackArmed = false;
    if (introFallbackHandler) {
      ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'].forEach((ev) => document.removeEventListener(ev, introFallbackHandler, true));
      introFallbackHandler = null;
    }
  }
  function armIntroFallback() {
    if (introFallbackArmed) return;
    introFallbackArmed = true;
    introFallbackHandler = (e) => {
      if (!state.sound) { disarmIntroFallback(); return; }
      // 표지가 아직 떠 있으면(닫히는 중은 제외) 표지 닫힘에서 재생한다
      if (splashEl && !splashEl.hidden && !splashEl.classList.contains('closing')) return;
      const tg = e && e.target;
      if (tg && tg.closest && tg.closest('#soundBtn, #brand')) { disarmIntroFallback(); return; }
      disarmIntroFallback();
      playIntro(false);
    };
    ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'].forEach((ev) => document.addEventListener(ev, introFallbackHandler, true));
  }
  function playIntro(allowFallback) {
    if (!INTRO_ENABLED) { disarmIntroFallback(); return; }   // v15 — 오프닝 음성 기본 재생 OFF (새 MP3 교체 예정)
    if (!state.sound) { disarmIntroFallback(); return; }
    const a = ensureIntroAudio(lang);
    if (!a) return;
    try {
      a.pause();
      a.currentTime = 0;
      const p = a.play();
      if (p && typeof p.then === 'function') {
        p.then(() => { disarmIntroFallback(); }).catch(() => {
          /* 자동재생 정책으로 막혀도 조용히 삼킨다 — 첫 터치·클릭 때 한 번 재생 */
          if (allowFallback) armIntroFallback();
        });
      }
    } catch (e) {
      if (allowFallback) armIntroFallback();
    }
  }
  function updateSoundUI() {
    soundBtn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', state.sound ? t('sound.ariaOff') : t('sound.ariaOn'));
    soundBtn.title = state.sound ? t('sound.titleOn') : t('sound.titleOff');
  }
  soundBtn.addEventListener('click', () => {
    state.sound = !state.sound;
    savePrefs();
    if (!state.sound) disarmIntroFallback();
    else ensureIntroAudio(lang);
    updateSoundUI();
    if (state.sound) playShutterSound();
    toast(state.sound ? t('toast.soundOn') : t('toast.soundOff'));
  });

  /* ════════════════════════════ 저장 형식 ════════════════════════════ */
  formatBtn.addEventListener('click', () => {
    state.format = state.format === 'jpg' ? 'png' : 'jpg';
    savePrefs();
    formatBtn.textContent = state.format.toUpperCase();
    toast(t('toast.formatChanged', state.format.toUpperCase()));
  });

  /* ════════════════════════════ 필름롤 (IndexedDB) ════════════════════════════ */
  const DB_NAME = 'retroon-roll', DB_STORE = 'photos';
  const DB_VERSION = 2;                    // v15 — secret_photos 스토어 추가
  const SECRET_STORE = 'secret_photos';
  let dbPromise = null;
  let memRoll = [];
  let rollItems = [];

  function openDB() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('no-idb'));
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(DB_STORE)) {
            const os = db.createObjectStore(DB_STORE, { keyPath: 'id' });
            os.createIndex('createdAt', 'createdAt', { unique: false });
          }
          // v15 — 🔒 비밀저장소: 암호문만 담는 별도 스토어(일반 필름롤과 완전히 분리)
          if (!db.objectStoreNames.contains(SECRET_STORE)) {
            const ss = db.createObjectStore(SECRET_STORE, { keyPath: 'id' });
            ss.createIndex('createdAt', 'createdAt', { unique: false });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('idb'));
      }).catch((err) => { dbPromise = null; throw err; });
    }
    return dbPromise;
  }
  async function rollAll() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).getAll();
      req.onsuccess = () => resolve((req.result || []).sort((a, b) => b.createdAt - a.createdAt));
      req.onerror = () => reject(req.error || new Error('idb-read'));
    });
  }
  async function rollAdd(item) {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('idb-write'));
      tx.onabort = () => reject(tx.error || new Error('idb-abort'));
    });
    // 오래된 사진 정리
    try {
      const all = await rollAll();
      if (all.length > MAX_ROLL) {
        const extra = all.slice(MAX_ROLL);
        await new Promise((resolve) => {
          const tx = db.transaction(DB_STORE, 'readwrite');
          const os = tx.objectStore(DB_STORE);
          extra.forEach((it) => os.delete(it.id));
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
          tx.onabort = () => resolve();
        });
      }
    } catch (e) { /* 정리 실패는 무시 */ }
  }
  async function rollDelete(id) {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('idb-del'));
      tx.onabort = () => reject(tx.error || new Error('idb-abort'));
    });
  }

  async function refreshRoll() {
    let items = [];
    try { items = await rollAll(); } catch (e) { items = memRoll.slice(); }
    rollItems = items;
    if (rollCount) {
      rollCount.textContent = items.length;
      rollCount.hidden = items.length === 0;
    }
    rollTotal.textContent = t('roll.total', items.length);
    rollGrid.innerHTML = '';
    items.forEach((it) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'roll-item';
      b.dataset.id = it.id;
      b.setAttribute('aria-label', t('roll.itemAria', filterNameOfItem(it)));
      if (it.thumb) {
        const im = document.createElement('img');
        im.src = it.thumb;
        im.alt = '';
        im.loading = 'lazy';
        b.appendChild(im);
      }
      const sp = document.createElement('span');
      sp.className = 'rfname';
      sp.textContent = filterNameOfItem(it);
      b.appendChild(sp);
      b.addEventListener('click', () => openViewer(it));
      rollGrid.appendChild(b);
    });
    rollEmpty.hidden = items.length > 0;
    rollGrid.hidden = items.length === 0;
  }

  let rollOpen = false;
  function openRoll() {
    closeSheet();
    rollOpen = true;
    rollBackdrop.hidden = false;
    rollSheet.hidden = false;
    refreshRoll();
  }
  function closeRoll() {
    if (!rollOpen) return;
    rollOpen = false;
    rollBackdrop.hidden = true;
    rollSheet.hidden = true;
  }
  rollBtn.addEventListener('click', openRoll);
  rollClose.addEventListener('click', closeRoll);
  rollBackdrop.addEventListener('click', closeRoll);

  /* ── 필름롤 사진 보기 ── */
  let viewerItem = null, viewerUrl = null, deleteArmed = false, deleteTimer = 0;
  function disarmDelete() {
    deleteArmed = false;
    clearTimeout(deleteTimer);
    viewerDelete.classList.remove('armed');
    viewerDelete.textContent = t('viewer.delete');
  }
  function viewerMetaText(it) {
    const d = new Date(it.createdAt);
    const ratioTxt = [t('viewerRatio.' + it.ratio), it.ratio].find((x) => x && x.indexOf('viewerRatio.') !== 0) || it.ratio;
    return `${filterNameOfItem(it)} · ${ratioTxt} · ${it.w}×${it.h} · ${d.getMonth() + 1}.${d.getDate()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}${it.memo ? ' · “' + it.memo + '”' : ''}`;
  }
  function renderViewerMeta() {
    if (viewerItem) viewerMeta.textContent = viewerMetaText(viewerItem);
  }
  function openViewer(it) {
    viewerItem = it;
    if (viewerUrl) URL.revokeObjectURL(viewerUrl);
    viewerUrl = it.blob ? URL.createObjectURL(it.blob) : it.thumb;
    viewerImg.src = viewerUrl;
    renderViewerMeta();
    disarmDelete();
    viewerBackdrop.hidden = false;
  }
  function closeViewer() {
    viewerBackdrop.hidden = true;
    viewerItem = null;
    disarmDelete();
    viewerImg.removeAttribute('src');
    if (viewerUrl) { URL.revokeObjectURL(viewerUrl); viewerUrl = null; }
  }
  viewerClose.addEventListener('click', closeViewer);
  viewerBackdrop.addEventListener('click', (e) => { if (e.target === viewerBackdrop) closeViewer(); });
  viewerDownload.addEventListener('click', () => {
    if (!viewerItem) return;
    if (viewerItem.blob) {
      const ext = (viewerItem.blob.type || 'image/jpeg').includes('png') ? 'png' : 'jpg';
      triggerDownload(viewerItem.blob, `lumi_${stampForFile(new Date(viewerItem.createdAt))}.${ext}`);
      toast(t('toast.photoSavedDevice'));
    } else {
      toast(t('toast.cannotResave'));
    }
  });
  viewerDelete.addEventListener('click', async () => {
    if (!viewerItem) return;
    if (!deleteArmed) {
      deleteArmed = true;
      viewerDelete.classList.add('armed');
      viewerDelete.textContent = t('viewer.deleteArmed');
      clearTimeout(deleteTimer);
      deleteTimer = setTimeout(disarmDelete, 2800);
      return;
    }
    const id = viewerItem.id;
    try { await rollDelete(id); } catch (e) { memRoll = memRoll.filter((x) => x.id !== id); }
    closeViewer();
    await refreshRoll();
    toast(t('toast.rollRemoved'));
  });

  /* ════════════════════════════ 🔒 비밀저장소 (v15) ════════════════════════════
     · 🔒 비밀저장소 모드에서 저장한 사진은 기기 갤러리/다운로드로 내보내지 않고,
       휴대폰 내부 앱 전용 IndexedDB(secret_photos)에 Web Crypto AES-GCM(256bit)로 암호화해 보관한다.
       서버 전송 0 · 일반 필름롤(photos)과 완전히 분리되어 필름롤 목록에는 절대 보이지 않는다.
     · PIN은 평문 저장 없이 PBKDF2-SHA256(210,000회) + 랜덤 salt → AES 키·검증 해시로만 저장한다.
     · 자동 잠금: visibilitychange(앱 전환·화면 꺼짐) · 2분 비활동 · 새로고침(세션 키를 메모리에서 파기). */
  const SECRET_META_KEY = 'retroon_secret_v1';
  const SECRET_PBKDF2_ITER = 210000;
  const SECRET_IDLE_MS = 120000;
  const secret = {
    enabled: false, unlocked: false, key: null,
    items: [], itemUrls: [], viewerItem: null, viewerBlob: null, viewerUrl: null, viewerThumbUrl: '',
  };
  const pin = { mode: 'set', step: 1, buf: '', first: '', after: null, busy: false, forgotArmed: false, forgotTimer: 0, shakeTimer: 0 };
  let secretWipeArmed = false, secretWipeTimer = 0, secretDeleteArmed = false, secretDeleteTimer = 0, secretIdleTimer = 0;

  function secretCryptoOk() {
    return !!(window.crypto && window.crypto.subtle && typeof window.crypto.subtle.importKey === 'function' && typeof window.crypto.getRandomValues === 'function');
  }
  function bufToB64(buf) {
    const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function b64ToBytes(b64) {
    const s = atob(b64);
    const u8 = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
    return u8;
  }
  function secretLoadMeta() {
    try {
      const m = JSON.parse(localStorage.getItem(SECRET_META_KEY) || 'null');
      if (m && m.v === 1 && typeof m.salt === 'string' && typeof m.verifier === 'string' && m.salt && m.verifier) return m;
    } catch (e) { /* 무시 */ }
    return null;
  }
  function secretSaveMeta(m) {
    try { localStorage.setItem(SECRET_META_KEY, JSON.stringify(m)); } catch (e) { /* 무시 */ }
  }
  function secretClearMeta() {
    try { localStorage.removeItem(SECRET_META_KEY); } catch (e) { /* 무시 */ }
  }

  /* PIN(4자리) → PBKDF2-SHA256 → AES-GCM 키 + 검증 해시(SHA-256). PIN 원문은 어디에도 저장하지 않는다. */
  async function secretDerive(pinCode, saltBytes) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(pinCode)), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: saltBytes, iterations: SECRET_PBKDF2_ITER, hash: 'SHA-256' }, base, 256);
    const raw = new Uint8Array(bits);
    const vbuf = new Uint8Array(raw.length + 24);
    vbuf.set(raw, 0);
    vbuf.set(new TextEncoder().encode('retroon-secret-verify-v1'), raw.length);
    const vdig = await crypto.subtle.digest('SHA-256', vbuf);
    const key = await crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
    raw.fill(0); vbuf.fill(0);
    return { key, verifier: bufToB64(vdig) };
  }
  async function secretEncrypt(key, bytes) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes);
    return { iv, ct };
  }
  async function secretDecrypt(key, iv, ct) {
    const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: (iv instanceof Uint8Array ? iv : new Uint8Array(iv)) }, key, ct);
    return new Uint8Array(buf);
  }

  /* ── secret_photos IndexedDB (암호문 전용) ── */
  function secretIdbAll() {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(SECRET_STORE, 'readonly');
      const req = tx.objectStore(SECRET_STORE).getAll();
      req.onsuccess = () => resolve((req.result || []).sort((a, b) => b.createdAt - a.createdAt));
      req.onerror = () => reject(req.error || new Error('secret-read'));
    }));
  }
  function secretIdbGet(id) {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(SECRET_STORE, 'readonly');
      const req = tx.objectStore(SECRET_STORE).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error('secret-get'));
    }));
  }
  function secretIdbPut(rec) {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(SECRET_STORE, 'readwrite');
      tx.objectStore(SECRET_STORE).put(rec);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('secret-write'));
      tx.onabort = () => reject(tx.error || new Error('secret-abort'));
    }));
  }
  function secretIdbDelete(id) {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(SECRET_STORE, 'readwrite');
      tx.objectStore(SECRET_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('secret-del'));
      tx.onabort = () => reject(tx.error || new Error('secret-abort'));
    }));
  }
  function secretIdbClear() {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(SECRET_STORE, 'readwrite');
      tx.objectStore(SECRET_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('secret-clear'));
      tx.onabort = () => reject(tx.error || new Error('secret-abort'));
    }));
  }

  /* 사진 1장 암호화 저장 — 원본 바이트·메타(메모 포함)·썸네일 모두 각각 새 IV로 AES-GCM 암호화. 평문 이미지/DataURL은 저장하지 않는다. */
  async function secretSavePhoto(enc, filter, out, now) {
    const key = secret.key;
    if (!key) throw new Error('locked');
    const meta = {
      w: out.width, h: out.height, mime: enc.type, ext: enc.ext,
      filterId: filter.id, filterName: filterName(filter),
      ratio: state.ratio, memo: state.ratio === 'polaroid' ? state.memo.trim() : '',
      stamp: state.stamp, createdAt: now.getTime(),
    };
    const tw = 320;
    const th = makeCanvas();
    th.width = tw;
    th.height = Math.max(1, Math.round(tw * out.height / out.width));
    const tx = th.getContext('2d');
    tx.imageSmoothingEnabled = true;
    tx.imageSmoothingQuality = 'high';
    tx.drawImage(out, 0, 0, th.width, th.height);
    let thBytes = null;
    try { thBytes = dataUrlToBytes(th.toDataURL('image/jpeg', 0.8)); } catch (e) { thBytes = null; }
    if (!thBytes || !thBytes.length) thBytes = enc.bytes;
    const eData = await secretEncrypt(key, enc.bytes);
    const eMeta = await secretEncrypt(key, new TextEncoder().encode(JSON.stringify(meta)));
    const eThumb = await secretEncrypt(key, thBytes);
    const rec = {
      id: String(now.getTime()) + '-' + Math.floor(Math.random() * 1e5),
      createdAt: now.getTime(),
      iv: eData.iv, data: eData.ct,
      miv: eMeta.iv, meta: eMeta.ct,
      tiv: eThumb.iv, thumb: eThumb.ct,
    };
    await secretIdbPut(rec);
    return { id: rec.id, meta };
  }

  function revokeSecretUrls() {
    secret.itemUrls.forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) { /* 무시 */ } });
    secret.itemUrls = [];
    (secret.pendingRevoke || []).forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) { /* 무시 */ } });
    secret.pendingRevoke = [];
  }
  async function secretLoadItems() {
    /* 이전 썸네일 blob URL은 그리드를 다시 그린 뒤(DOM에서 분리된 뒤) 해지한다 → ERR_FILE_NOT_FOUND 콘솔 오류 방지 */
    const oldUrls = secret.itemUrls;
    const key = secret.key;
    const items = [];
    const newUrls = [];
    if (key) {
      let recs = [];
      try { recs = await secretIdbAll(); } catch (e) { recs = []; }
      for (const rec of recs) {
        try {
          const meta = JSON.parse(new TextDecoder().decode(await secretDecrypt(key, rec.miv, rec.meta)));
          const thBytes = await secretDecrypt(key, rec.tiv, rec.thumb);
          const thumbUrl = URL.createObjectURL(new Blob([thBytes], { type: 'image/jpeg' }));
          newUrls.push(thumbUrl);
          items.push({ id: rec.id, createdAt: rec.createdAt, meta, thumbUrl });
        } catch (e) { /* 복호화 실패 레코드는 건너뜀 */ }
      }
    }
    secret.pendingRevoke = (secret.pendingRevoke || []).concat(oldUrls);
    secret.itemUrls = newUrls;
    secret.items = items;
    return items;
  }

  function renderSecretGrid() {
    if (!secretGrid) return;
    secretGrid.innerHTML = '';
    (secret.pendingRevoke || []).forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) { /* 무시 */ } });
    secret.pendingRevoke = [];
    secret.items.forEach((it) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'roll-item';
      b.dataset.id = it.id;
      b.setAttribute('aria-label', t('secret.itemAria'));
      const im = document.createElement('img');
      im.src = it.thumbUrl;
      im.alt = '';
      im.loading = 'lazy';
      b.appendChild(im);
      const sp = document.createElement('span');
      sp.className = 'rfname';
      sp.textContent = filterNameOfItem(it.meta);
      b.appendChild(sp);
      b.addEventListener('click', () => openSecretViewer(it));
      secretGrid.appendChild(b);
    });
    const n = secret.items.length;
    if (secretTotal) secretTotal.textContent = t('secret.total', n);
    if (secretEmpty) secretEmpty.hidden = n > 0;
    secretGrid.hidden = n === 0;
    updateSecretQuota();
  }

  function updateSecretUI() {
    const on = !!secret.enabled;
    app.classList.toggle('secret-on', on);
    if (modeNormalBtn) {
      modeNormalBtn.classList.toggle('is-active', !on);
      modeNormalBtn.setAttribute('aria-checked', !on ? 'true' : 'false');
    }
    if (modeSecretBtn) {
      modeSecretBtn.classList.toggle('is-active', on);
      modeSecretBtn.setAttribute('aria-checked', on ? 'true' : 'false');
    }
    if (vfSecretBadge) vfSecretBadge.hidden = !on;
    /* v19 — 전체화면 라이브 상단 미니 알약(일반/비밀)도 같은 상태로 */
    if (liveUI) liveUI.classList.toggle('is-secret', on);
    if (liveNormalBtn) {
      liveNormalBtn.classList.toggle('is-active', !on);
      liveNormalBtn.setAttribute('aria-checked', !on ? 'true' : 'false');
    }
    if (liveSecretBtn) {
      liveSecretBtn.classList.toggle('is-active', on);
      liveSecretBtn.setAttribute('aria-checked', on ? 'true' : 'false');
    }
    if (liveSecretNote) liveSecretNote.hidden = !on;
    // 저장된 개수는 잠금 해제 전에는 숨긴다(프라이버시)
    const cnt = (secret.unlocked && secret.key) ? secret.items.length : 0;
    if (window.RetroPro) window.RetroPro.setSecretCount(cnt);
    if (vaultCount) {
      vaultCount.textContent = cnt > 0 ? String(cnt) : '';
      vaultCount.hidden = cnt <= 0;
    }
    updateSecretQuota();
  }

  /* 무료 체험 잔여 표시 (비밀 폴더 상단) — PRO 무제한은 준비 중 */
  function updateSecretQuota() {
    if (!secretQuota) return;
    if (!secret.unlocked || !secret.key) { secretQuota.hidden = true; return; }
    const n = secret.items.length;
    const max = (window.RetroPro && window.RetroPro.secretFreeLimit) || 3;
    secretQuota.hidden = false;
    secretQuota.textContent = n >= max ? t('secret.quotaFull') : t('secret.quota', n, max);
    secretQuota.classList.toggle('is-full', n >= max);
  }

  /* ── PIN 모달 ── */
  function resetPinForgot() {
    pin.forgotArmed = false;
    clearTimeout(pin.forgotTimer);
    if (pinForgot) pinForgot.textContent = t('secret.pinForgot');
  }
  function renderPinUI(msg, ok) {
    const tkey = { set: 'secret.pinTitleSet', unlock: 'secret.pinTitleUnlock', verify: 'secret.pinTitleVerify', 'new': 'secret.pinTitleNew' }[pin.mode] || 'secret.pinTitleSet';
    let skey = 'secret.pinSubSet';
    if (pin.mode === 'unlock') skey = 'secret.pinSubUnlock';
    else if (pin.mode === 'verify') skey = 'secret.pinSubVerify';
    else if (pin.mode === 'new') skey = pin.step === 2 ? 'secret.pinSubConfirm' : 'secret.pinSubNew';
    else skey = pin.step === 2 ? 'secret.pinSubConfirm' : 'secret.pinSubSet';
    if (pinTitle) pinTitle.textContent = t(tkey);
    if (pinSub) pinSub.textContent = t(skey);
    if (pinDots) Array.from(pinDots.children).forEach((d, i) => d.classList.toggle('on', i < pin.buf.length));
    if (pinMsg) {
      pinMsg.textContent = msg || '';
      pinMsg.classList.toggle('ok', !!ok);
    }
    if (pinForgot) pinForgot.hidden = pin.mode !== 'unlock';
    // 처음 PIN을 만들 때: 앱·데이터를 지우기 전에 먼저 PIN을 풀고 갤러리로 내보내라는 안내 한 줄
    if (pinTip) pinTip.hidden = pin.mode !== 'set';
  }
  function shakePin() {
    if (!pinModal) return;
    pinModal.classList.remove('shake');
    void pinModal.offsetWidth;
    pinModal.classList.add('shake');
    clearTimeout(pin.shakeTimer);
    pin.shakeTimer = setTimeout(() => { try { pinModal.classList.remove('shake'); } catch (e) { /* 무시 */ } }, 420);
  }
  function openPinModal(mode, after) {
    if (!secretCryptoOk()) { toast(t('secret.noCrypto'), 3200); return; }
    pin.mode = mode;
    pin.step = 1;
    pin.buf = '';
    pin.first = '';
    pin.after = after || null;
    pin.busy = false;
    resetPinForgot();
    renderPinUI();
    if (pinBackdrop) pinBackdrop.hidden = false;
  }
  function closePinModal() {
    if (pinBackdrop) pinBackdrop.hidden = true;
    pin.buf = '';
    pin.first = '';
    pin.after = null;
    pin.busy = false;
    resetPinForgot();
  }

  async function pinPress(k) {
    if (pin.busy || !pinBackdrop || pinBackdrop.hidden) return;
    if (k === 'del') { pin.buf = pin.buf.slice(0, -1); renderPinUI(); return; }
    if (!/^[0-9]$/.test(k) || pin.buf.length >= 4) return;
    pin.buf += k;
    renderPinUI();
    if (pin.buf.length === 4) await pinSubmit();
  }

  async function pinSubmit() {
    const code = pin.buf;
    pin.busy = true;
    try {
      if (pin.mode === 'set') {
        if (pin.step === 1) { pin.first = code; pin.buf = ''; pin.step = 2; pin.busy = false; renderPinUI(); return; }
        if (code !== pin.first) {
          pin.first = ''; pin.step = 1; pin.buf = '';
          shakePin(); renderPinUI(t('secret.pinMismatch')); pin.busy = false; return;
        }
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const d = await secretDerive(code, salt);
        secretSaveMeta({ v: 1, salt: bufToB64(salt), verifier: d.verifier, iter: SECRET_PBKDF2_ITER });
        secret.key = d.key; secret.unlocked = true;
        const after = pin.after;
        closePinModal();
        toast(t('secret.pinOkSet'), 2800);
        await afterPinAuth(after);
        return;
      }
      if (pin.mode === 'unlock' || pin.mode === 'verify') {
        const m = secretLoadMeta();
        if (!m) { closePinModal(); toast(t('secret.noCrypto'), 2800); return; }
        const d = await secretDerive(code, b64ToBytes(m.salt));
        if (d.verifier !== m.verifier) {
          pin.buf = ''; shakePin(); renderPinUI(t('secret.pinWrong')); pin.busy = false; return;
        }
        if (pin.mode === 'unlock') {
          secret.key = d.key; secret.unlocked = true;
          const after = pin.after;
          closePinModal();
          toast(t('secret.pinOkUnlock'), 2200);
          await afterPinAuth(after);
          return;
        }
        // verify — PIN 변경 1단계: 지금 PIN 확인 → 새 PIN 설정으로
        pin.mode = 'new'; pin.step = 1; pin.buf = ''; pin.first = ''; pin.busy = false;
        renderPinUI();
        return;
      }
      if (pin.mode === 'new') {
        if (pin.step === 1) { pin.first = code; pin.buf = ''; pin.step = 2; pin.busy = false; renderPinUI(); return; }
        if (code !== pin.first) {
          pin.first = ''; pin.step = 1; pin.buf = '';
          shakePin(); renderPinUI(t('secret.pinMismatch')); pin.busy = false; return;
        }
        await secretChangePin(code);
        closePinModal();
        toast(t('secret.pinOkChange'), 2400);
        return;
      }
    } catch (e) {
      pin.buf = ''; pin.busy = false;
      renderPinUI(t('secret.noCrypto'));
    }
  }

  async function afterPinAuth(after) {
    resetSecretIdle();
    // 잠금 해제 직후에는 항상 저장소를 다시 읽어 개수·무료 체험 잔여(RetroPro)를 정확히 맞춘다
    try { await secretLoadItems(); renderSecretGrid(); } catch (e) { /* 무시 */ }
    updateSecretUI();
    if (after === 'enableMode') {
      secret.enabled = true;
      updateSecretUI();
      toast(t('toast.secretOn'), 3000);
      return;
    }
    if (after === 'openVault' || after === 'enableAndOpenVault') {
      if (after === 'enableAndOpenVault') secret.enabled = true;
      updateSecretUI();
      await openSecretVault();
    }
  }

  /* PIN 변경 — 기존 사진을 새 키로 모두 다시 암호화한다. */
  async function secretChangePin(newPin) {
    const oldKey = secret.key;
    if (!oldKey) throw new Error('locked');
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const d = await secretDerive(newPin, salt);
    const recs = await secretIdbAll();
    for (const rec of recs) {
      try {
        const metaB = await secretDecrypt(oldKey, rec.miv, rec.meta);
        const dataB = await secretDecrypt(oldKey, rec.iv, rec.data);
        const thB = await secretDecrypt(oldKey, rec.tiv, rec.thumb);
        const e1 = await secretEncrypt(d.key, dataB);
        const e2 = await secretEncrypt(d.key, metaB);
        const e3 = await secretEncrypt(d.key, thB);
        await secretIdbPut({ id: rec.id, createdAt: rec.createdAt, iv: e1.iv, data: e1.ct, miv: e2.iv, meta: e2.ct, tiv: e3.iv, thumb: e3.ct });
      } catch (e) { /* 깨진 레코드는 건너뜀 */ }
    }
    secretSaveMeta({ v: 1, salt: bufToB64(salt), verifier: d.verifier, iter: SECRET_PBKDF2_ITER });
    secret.key = d.key;
    await secretLoadItems();
    renderSecretGrid();
    updateSecretUI();
  }

  async function secretWipeAll(resetPinToo) {
    try { await secretIdbClear(); } catch (e) { /* 무시 */ }
    revokeSecretUrls();
    secret.items = [];
    if (resetPinToo) {
      secretClearMeta();
      secret.key = null; secret.unlocked = false; secret.enabled = false;
    }
    closeSecretViewer();
    renderSecretGrid();
    updateSecretUI();
  }

  function resetSecretIdle() {
    clearTimeout(secretIdleTimer);
    secretIdleTimer = 0;
    if (!secret.unlocked || !secret.key) return;
    secretIdleTimer = setTimeout(() => {
      if (secret.unlocked) lockSecret(false, t('toast.secretIdle'));
    }, SECRET_IDLE_MS);
  }

  function lockSecret(silent, msg) {
    const wasOpen = secret.unlocked || !!secret.key || secret.enabled;
    secret.key = null;
    secret.unlocked = false;
    secret.enabled = false;
    closeSecretViewer();
    if (secretBackdrop) secretBackdrop.hidden = true;
    disarmSecretWipe();
    hideSecretExportAsk();
    if (secretGrid) secretGrid.innerHTML = '';
    revokeSecretUrls();
    secret.items = [];
    clearTimeout(secretIdleTimer);
    secretIdleTimer = 0;
    updateSecretUI();
    if (wasOpen && !silent) toast(msg || t('toast.secretLocked'), 3000);
  }

  /* ── 비밀 폴더 ── */
  async function openSecretVault() {
    if (!secret.key || !secret.unlocked) {
      openPinModal(secretLoadMeta() ? 'unlock' : 'set', 'openVault');
      return;
    }
    hideSecretExportAsk();
    if (secretProgress) secretProgress.hidden = true;
    if (secretBackdrop) secretBackdrop.hidden = false;
    await secretLoadItems();
    renderSecretGrid();
    updateSecretUI();
    resetSecretIdle();
  }
  function closeSecretVault() {
    if (secretBackdrop) secretBackdrop.hidden = true;
    disarmSecretWipe();
    hideSecretExportAsk();
  }
  async function reloadSecretGrid() {
    await secretLoadItems();
    renderSecretGrid();
    updateSecretUI();
  }

  function disarmSecretDelete() {
    secretDeleteArmed = false;
    clearTimeout(secretDeleteTimer);
    if (secretDeleteBtn) {
      secretDeleteBtn.classList.remove('armed');
      secretDeleteBtn.textContent = t('secret.delete');
    }
  }
  function disarmSecretWipe() {
    secretWipeArmed = false;
    clearTimeout(secretWipeTimer);
    if (secretWipeBtn) {
      secretWipeBtn.classList.remove('armed');
      secretWipeBtn.textContent = t('secret.wipe');
    }
  }

  function closeSecretViewer() {
    if (secretViewerBackdrop) secretViewerBackdrop.hidden = true;
    if (secretViewerImg) secretViewerImg.removeAttribute('src');
    if (secret.viewerUrl) { try { URL.revokeObjectURL(secret.viewerUrl); } catch (e) { /* 무시 */ } }
    secret.viewerUrl = null;
    secret.viewerBlob = null;
    secret.viewerItem = null;
    secret.viewerThumbUrl = '';
    disarmSecretDelete();
    hideSecretExportAsk();
  }

  async function openSecretViewer(it) {
    const key = secret.key;
    if (!key) { lockSecret(false); return; }
    try {
      const rec = await secretIdbGet(it.id);
      if (!rec) return;
      const bytes = await secretDecrypt(key, rec.iv, rec.data);
      const thBytes = await secretDecrypt(key, rec.tiv, rec.thumb);
      if (secret.viewerUrl) { try { URL.revokeObjectURL(secret.viewerUrl); } catch (e) { /* 무시 */ } }
      const blob = new Blob([bytes], { type: (it.meta && it.meta.mime) || 'image/jpeg' });
      secret.viewerUrl = URL.createObjectURL(blob);
      secret.viewerBlob = blob;
      secret.viewerItem = it;
      secret.viewerThumbUrl = bytesToDataUrl(thBytes, 'image/jpeg');
      if (secretViewerImg) secretViewerImg.src = secret.viewerUrl;
      if (secretViewerMeta) secretViewerMeta.textContent = secretMetaText(it);
      disarmSecretDelete();
      hideSecretExportAsk();
      if (secretViewerBackdrop) secretViewerBackdrop.hidden = false;
      resetSecretIdle();
    } catch (e) {
      toast(t('toast.openFailed'), 2800);
    }
  }
  function secretMetaText(it) {
    const meta = Object.assign({}, it.meta, { createdAt: it.createdAt });
    return viewerMetaText(meta);
  }

  /* ── 갤러리로 안전 내보내기 (수동) — 내보낸 뒤 “복사만 / 비밀 폴더에서 삭제” 선택 ── */
  function hideSecretExportAsk() {
    if (secretExportBar) secretExportBar.hidden = true;
    if (vaultExportBar) vaultExportBar.hidden = true;
  }
  function showSecretExportAsk(where) {
    hideSecretExportAsk();
    if (where === 'viewer' && secretExportBar) secretExportBar.hidden = false;
    if (where === 'vault' && vaultExportBar) vaultExportBar.hidden = false;
  }
  function secretDownloadName(meta, suffix) {
    const stamp = stampForFile(new Date((meta && meta.createdAt) || Date.now()));
    const ext = meta && meta.ext === 'png' ? 'png' : 'jpg';
    return `lumi_${stamp}${suffix || ''}.${ext}`;
  }

  let secretExporting = false;
  async function secretExportAllPhotos() {
    if (secretExporting) return;
    if (!secret.key || !secret.unlocked) { toast(t('secret.needUnlock'), 2800); return; }
    const key = secret.key;
    let recs = [];
    try { recs = await secretIdbAll(); } catch (e) { recs = []; }
    if (!recs.length) { toast(t('toast.secretEmptyList'), 2400); return; }
    secretExporting = true;
    hideSecretExportAsk();
    const total = recs.length;
    let done = 0;
    if (secretExportAllBtn) secretExportAllBtn.disabled = true;
    if (secretProgress) {
      secretProgress.hidden = false;
      secretProgress.textContent = t('secret.exportProgress', 0, total);
    }
    try {
      for (let i = 0; i < recs.length; i++) {
        const k = secret.key;
        if (!k) break;   // 중간에 잠기면 중단
        const rec = recs[i];
        try {
          const meta = JSON.parse(new TextDecoder().decode(await secretDecrypt(k, rec.miv, rec.meta)));
          const bytes = await secretDecrypt(k, rec.iv, rec.data);
          const blob = new Blob([bytes], { type: meta.mime || 'image/jpeg' });
          triggerDownload(blob, secretDownloadName(meta, '_' + pad2(done + 1)));
          done++;
        } catch (e) { /* 깨진 항목은 건너뜀 */ }
        if (secretProgress) secretProgress.textContent = t('secret.exportProgress', done, total);
        await new Promise((r) => setTimeout(r, 240));
      }
    } finally {
      secretExporting = false;
      if (secretExportAllBtn) secretExportAllBtn.disabled = false;
    }
    if (secretProgress) secretProgress.textContent = t('secret.exportDone', done, total);
    toast(t('toast.secretExportedAll', done), 3200);
    resetSecretIdle();
    if (done > 0) showSecretExportAsk('vault');
  }

  /* ── 이벤트 연결 ── */
  /* v19 — 메인 세그먼트와 전체화면 라이브 미니 알약이 같은 함수를 쓴다 */
  function secretSetNormal() {
    if (!secret.enabled) return;
    secret.enabled = false;
    updateSecretUI();
    toast(t('toast.secretOff'), 2600);
  }
  function secretRequestOn() {
    if (secret.enabled) return;
    if (!secretCryptoOk()) { toast(t('secret.noCrypto'), 3200); return; }
    if (secret.unlocked && secret.key) {
      secret.enabled = true;
      updateSecretUI();
      toast(t('toast.secretOn'), 3000);
      resetSecretIdle();
      return;
    }
    const meta = secretLoadMeta();
    openPinModal(meta ? 'unlock' : 'set', 'enableMode');
  }
  if (modeNormalBtn) modeNormalBtn.addEventListener('click', () => secretSetNormal());
  if (modeSecretBtn) modeSecretBtn.addEventListener('click', () => secretRequestOn());
  if (vaultBtn) vaultBtn.addEventListener('click', async () => {
    if (!secretCryptoOk()) { toast(t('secret.noCrypto'), 3200); return; }
    if (secret.unlocked && secret.key) { await openSecretVault(); return; }
    const meta = secretLoadMeta();
    openPinModal(meta ? 'unlock' : 'set', 'openVault');
  });
  if (pinPad) pinPad.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('button[data-pin]') : null;
    if (!b) return;
    pinPress(b.getAttribute('data-pin'));
  });
  if (pinClose) pinClose.addEventListener('click', closePinModal);
  if (pinBackdrop) pinBackdrop.addEventListener('click', (e) => { if (e.target === pinBackdrop) closePinModal(); });
  if (pinForgot) pinForgot.addEventListener('click', async () => {
    if (!pin.forgotArmed) {
      pin.forgotArmed = true;
      pinForgot.textContent = t('secret.forgotArmed');
      if (pinSub) pinSub.textContent = t('secret.forgotDesc');
      if (pinMsg) { pinMsg.textContent = ''; pinMsg.classList.remove('ok'); }
      clearTimeout(pin.forgotTimer);
      pin.forgotTimer = setTimeout(() => { resetPinForgot(); renderPinUI(); }, 4500);
      return;
    }
    resetPinForgot();
    await secretWipeAll(true);
    closePinModal();
    toast(t('toast.secretReset'), 2800);
  });
  if (secretCloseBtn) secretCloseBtn.addEventListener('click', closeSecretVault);
  if (secretLockBtn) secretLockBtn.addEventListener('click', () => lockSecret(false));
  if (secretBackdrop) secretBackdrop.addEventListener('click', (e) => { if (e.target === secretBackdrop) closeSecretVault(); });
  if (secretChangePinBtn) secretChangePinBtn.addEventListener('click', () => {
    if (!secret.key) return;
    openPinModal('verify', 'changePin');
  });
  if (secretWipeBtn) secretWipeBtn.addEventListener('click', async () => {
    if (!secretWipeArmed) {
      secretWipeArmed = true;
      secretWipeBtn.classList.add('armed');
      secretWipeBtn.textContent = t('secret.wipeArmed');
      toast(t('secret.wipeDesc'), 3200);
      clearTimeout(secretWipeTimer);
      secretWipeTimer = setTimeout(disarmSecretWipe, 3200);
      return;
    }
    disarmSecretWipe();
    await secretWipeAll(false);
    toast(t('toast.secretWiped'), 2600);
  });
  if (secretViewerClose) secretViewerClose.addEventListener('click', closeSecretViewer);
  if (secretViewerBackdrop) secretViewerBackdrop.addEventListener('click', (e) => { if (e.target === secretViewerBackdrop) closeSecretViewer(); });
  if (secretExportBtn) secretExportBtn.addEventListener('click', () => {
    if (!secret.viewerItem || !secret.viewerBlob) return;
    const meta = secret.viewerItem.meta || {};
    // 수동 내보내기 — 이용자가 이 버튼을 눌렀을 때만 기기 갤러리(다운로드)로 내보낸다
    triggerDownload(secret.viewerBlob, secretDownloadName(meta));
    toast(t('toast.secretExported'), 2400);
    showSecretExportAsk('viewer');
  });
  if (secretExportKeep) secretExportKeep.addEventListener('click', () => {
    hideSecretExportAsk();
    toast(t('toast.secretKept'), 2200);
  });
  if (secretExportDrop) secretExportDrop.addEventListener('click', async () => {
    if (!secret.viewerItem) return;
    const id = secret.viewerItem.id;
    try { await secretIdbDelete(id); } catch (e) { /* 무시 */ }
    hideSecretExportAsk();
    closeSecretViewer();
    await reloadSecretGrid();
    toast(t('toast.secretMovedOut'), 2600);
  });
  if (secretExportAllBtn) secretExportAllBtn.addEventListener('click', () => { secretExportAllPhotos(); });
  if (vaultExportKeep) vaultExportKeep.addEventListener('click', () => {
    hideSecretExportAsk();
    toast(t('toast.secretKept'), 2200);
  });
  if (vaultExportDrop) vaultExportDrop.addEventListener('click', async () => {
    hideSecretExportAsk();
    await secretWipeAll(false);
    if (secretProgress) secretProgress.hidden = true;
    toast(t('toast.secretMovedOutAll'), 2800);
  });
  if (secretMoveRollBtn) secretMoveRollBtn.addEventListener('click', async () => {
    if (!secret.viewerItem || !secret.viewerBlob) return;
    const it = secret.viewerItem;
    const meta = it.meta || {};
    const rollItem = {
      id: String(Date.now()) + '-' + Math.floor(Math.random() * 1e5),
      blob: secret.viewerBlob,
      thumb: secret.viewerThumbUrl || '',
      w: meta.w || 0, h: meta.h || 0,
      filterId: meta.filterId, filterName: meta.filterName || '',
      ratio: meta.ratio || '3:4', memo: meta.memo || '', stamp: meta.stamp,
      createdAt: meta.createdAt || Date.now(),
    };
    try { await rollAdd(rollItem); } catch (e) { memRoll.unshift(rollItem); if (memRoll.length > MAX_ROLL) memRoll.length = MAX_ROLL; }
    try { await secretIdbDelete(it.id); } catch (e) { /* 무시 */ }
    closeSecretViewer();
    await reloadSecretGrid();
    try { await refreshRoll(); } catch (e) { /* 무시 */ }
    toast(t('toast.secretMoved'), 2600);
  });
  if (secretDeleteBtn) secretDeleteBtn.addEventListener('click', async () => {
    if (!secret.viewerItem) return;
    if (!secretDeleteArmed) {
      secretDeleteArmed = true;
      secretDeleteBtn.classList.add('armed');
      secretDeleteBtn.textContent = t('secret.deleteArmed');
      clearTimeout(secretDeleteTimer);
      secretDeleteTimer = setTimeout(disarmSecretDelete, 2800);
      return;
    }
    const id = secret.viewerItem.id;
    try { await secretIdbDelete(id); } catch (e) { /* 무시 */ }
    closeSecretViewer();
    await reloadSecretGrid();
    toast(t('toast.secretDeleted'), 2400);
  });

  /* 자동 잠금 — 앱 전환·화면 끔(visibilitychange) + 2분 비활동 */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && secret.unlocked) lockSecret(true);
  });
  ['pointerdown', 'touchstart', 'keydown', 'click'].forEach((ev) => {
    document.addEventListener(ev, () => { if (secret.unlocked) resetSecretIdle(); }, true);
  });

  /* ════════════════════════════ ✨ AI 스튜디오 — 온디바이스 체험 4종 (v23) ════════════════════════════
     · 서버 AI가 아니다 — 이 기기 안에서 실제 픽셀을 계산하는 '온디바이스 체험'이다. 결과 상단에 항상 배지를 붙인다.
     · 픽셀 연산은 전부 js/ai-studio.js(RetroAIStudio) 어댑터 한 곳에 모아 두어, 나중에 클라우드 AI API로 교체하기 쉽다.
     · 현재 편집 중인 사진(원본 또는 편집 결과)을 작업 캔버스로 쓴다. 결과는 [사진에 적용] 또는 [저장](비밀저장소 연동)으로 이어진다. */
  const AI_STUDIO = window.RetroAIStudio || null;
  let aiDetailItem = null, aiDragId = -1, aiDragMode = null, aiRelightTimer = 0, aiRelightRaf = 0, proReasonKey = null;
  const aiW = {
    tool: null, base: null, preview: null, result: null, resultMeta: '', busy: false, job: 0,
    compare: 0.5, strokes: [], brush: 7, rpreset: 'golden', intensity: 70, lx: 0.32, ly: 0.30,
    preset: null, ranPreset: null, drawId: -1
  };

  function aiT(item, field) { return t(item.i18n + '.' + field); }
  function aiNewCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w) || 1);
    c.height = Math.max(1, Math.round(h) || 1);
    return c;
  }
  /* 현재 편집 중인 사진(원본 또는 편집 결과)을 저장 해상도(배율 1)로 렌더한 작업 캔버스 */
  function aiBuildBase() {
    const out = aiNewCanvas(BASE_DIMS['3:4'][0], BASE_DIMS['3:4'][1]);
    noiseIdx = (noiseIdx + 1) % noiseTiles.length;
    buildPipeline();
    renderScene(out, 1, { compare: false });
    return out;
  }
  function aiMakePreview(base) {
    const mw = 420;
    if (base.width <= mw) {
      const c = aiNewCanvas(base.width, base.height);
      c.getContext('2d').drawImage(base, 0, 0);
      return c;
    }
    const ph = Math.max(1, Math.round(base.height * mw / base.width));
    const c = aiNewCanvas(mw, ph);
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(base, 0, 0, mw, ph);
    return c;
  }

  function buildAiList() {
    if (!aiList || !AI_STUDIO) return;
    aiList.innerHTML = '';
    AI_STUDIO.items.forEach((it) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'ai-card';
      card.dataset.ai = it.id;
      const ic = document.createElement('span'); ic.className = 'ai-card-ic'; ic.setAttribute('aria-hidden', 'true'); ic.textContent = it.icon || '✨';
      const body = document.createElement('span'); body.className = 'ai-card-body';
      const top = document.createElement('span'); top.className = 'ai-card-top';
      const title = document.createElement('strong'); title.className = 'ai-card-title'; title.textContent = aiT(it, 'title');
      const badge = document.createElement('span'); badge.className = 'ondev-badge';
      const dot = document.createElement('i'); dot.setAttribute('aria-hidden', 'true');
      const bt = document.createElement('span'); bt.textContent = t('ai.onDevice');
      badge.appendChild(dot); badge.appendChild(bt);
      top.appendChild(title); top.appendChild(badge);
      const tag = document.createElement('span'); tag.className = 'ai-card-tag'; tag.textContent = aiT(it, 'tag');
      const desc = document.createElement('span'); desc.className = 'ai-card-desc'; desc.textContent = aiT(it, 'desc');
      const foot = document.createElement('span'); foot.className = 'ai-card-foot';
      const cr = document.createElement('span'); cr.className = 'ai-card-credits'; cr.textContent = t('ai.credits');
      const more = document.createElement('span'); more.className = 'ai-card-more'; more.textContent = t('ai.cardMore');
      foot.appendChild(cr); foot.appendChild(more);
      body.appendChild(top); body.appendChild(tag); body.appendChild(desc); body.appendChild(foot);
      card.appendChild(ic); card.appendChild(body);
      card.addEventListener('click', () => openAiDetail(it.id));
      aiList.appendChild(card);
    });
  }
  function openAiStudio() {
    buildAiList();
    if (aiBackdrop) aiBackdrop.hidden = false;
  }
  function closeAiStudio() { if (aiBackdrop) aiBackdrop.hidden = true; }

  /* 도구별 컨트롤 칩(리라이팅 프리셋 3종 · 스틸컷 스타일 5종) */
  function aiBuildRelightChips() {
    if (!aiRelightPresets || !AI_STUDIO) return;
    aiRelightPresets.innerHTML = '';
    (AI_STUDIO.relightPresets || ['golden', 'moonlight', 'spotlight']).forEach((pid) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ai-chip' + (aiW.rpreset === pid ? ' is-active' : '');
      b.dataset.rpreset = pid;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', aiW.rpreset === pid ? 'true' : 'false');
      b.textContent = t('ai.relight.' + pid);
      b.addEventListener('click', () => {
        if (aiW.busy) return;
        aiW.rpreset = pid;
        aiW.result = null;
        aiUpdateChips();
        aiRelightLive(false);
      });
      aiRelightPresets.appendChild(b);
    });
  }
  function aiBuildStillcutChips() {
    if (!aiStillcutChips || !aiDetailItem) return;
    aiStillcutChips.innerHTML = '';
    (aiDetailItem.presets || []).forEach((pr) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ai-chip' + (aiW.preset === pr.id ? ' is-active' : '');
      b.dataset.preset = pr.id;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', aiW.preset === pr.id ? 'true' : 'false');
      b.textContent = t(pr.i18n);
      b.addEventListener('click', () => { if (!aiW.busy) aiRunStillcut(pr.id); });
      aiStillcutChips.appendChild(b);
    });
  }
  function aiUpdateChips() {
    Array.from(aiRelightPresets ? aiRelightPresets.children : []).forEach((x) => {
      const on = x.dataset.rpreset === aiW.rpreset;
      x.classList.toggle('is-active', on);
      x.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    Array.from(aiStillcutChips ? aiStillcutChips.children : []).forEach((x) => {
      const on = x.dataset.preset === aiW.preset;
      x.classList.toggle('is-active', on);
      x.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }
  function aiSetBusy(on, msg) {
    aiW.busy = !!on;
    if (aiDetail) aiDetail.classList.toggle('is-busy', !!on);
    [aiUpscaleRun, aiEraserRun, aiRelightRun, aiApplyBtn, aiSaveBtn, aiReselectBtn, aiEraserUndo, aiEraserClear, aiBrushRange, aiIntensityRange].forEach((b) => { if (b) b.disabled = !!on; });
    if (msg && aiStageHint) aiStageHint.textContent = msg;
  }
  function aiRefreshMetaAndHint() {
    if (!aiDetailItem) return;
    if (aiResultMeta) aiResultMeta.textContent = aiW.resultMeta || '';
    const id = aiDetailItem.id;
    let key = 'ai.' + id + '.hint';
    if (id === 'upscale') key = aiW.result ? 'ai.upscale.ready' : 'ai.upscale.hint';
    else if (id === 'eraser') key = aiW.result ? 'ai.eraser.done' : 'ai.eraser.hint';
    else if (id === 'relight') key = aiW.result ? 'ai.relight.ready' : 'ai.relight.hint';
    else if (id === 'stillcut') key = aiW.result ? 'ai.stillcut.ready' : 'ai.stillcut.hint';
    if (aiStageHint) aiStageHint.textContent = t(key);
  }
  /* 상세 모달의 정적 텍스트·컨트롤 표시 갱신(언어 전환 때도 호출) */
  function renderAiDetail() {
    const it = aiDetailItem;
    if (!it) return;
    if (aiDetailIcon) aiDetailIcon.textContent = it.icon || '✨';
    if (aiDetailTitle) aiDetailTitle.textContent = t(it.i18n + '.title');
    if (aiDetailDesc) aiDetailDesc.textContent = t(it.i18n + '.desc');
    if (aiCtlUpscale) aiCtlUpscale.hidden = it.id !== 'upscale';
    if (aiCtlEraser) aiCtlEraser.hidden = it.id !== 'eraser';
    if (aiCtlRelight) aiCtlRelight.hidden = it.id !== 'relight';
    if (aiCtlStillcut) aiCtlStillcut.hidden = it.id !== 'stillcut';
    if (it.id === 'relight') aiBuildRelightChips();
    if (it.id === 'stillcut') aiBuildStillcutChips();
    if (aiBrushVal) aiBrushVal.textContent = aiW.brush + '%';
    if (aiBrushRange) aiBrushRange.value = String(aiW.brush);
    if (aiIntensityVal) aiIntensityVal.textContent = aiW.intensity + '%';
    if (aiIntensityRange) aiIntensityRange.value = String(aiW.intensity);
    if (it.id === 'eraser') aiUpdateChips();
    if (!aiW.busy) aiRefreshMetaAndHint();
  }

  function aiSizeStage() {
    if (!aiStage || !aiW.base) return;
    const w = aiW.base.width, h = aiW.base.height;
    const wrap = aiStage.parentElement;
    const avail = Math.max(180, (wrap ? wrap.clientWidth : 340));
    const maxH = Math.max(180, Math.min(window.innerHeight * 0.44, 430));
    let sw = avail, sh = sw * h / w;
    if (sh > maxH) { sh = maxH; sw = sh * w / h; }
    aiStage.style.width = Math.round(sw) + 'px';
    aiStage.style.height = Math.round(sh) + 'px';
  }
  function aiPositionHandle() {
    if (!aiLightHandle) return;
    aiLightHandle.style.left = (aiW.lx * 100).toFixed(2) + '%';
    aiLightHandle.style.top = (aiW.ly * 100).toFixed(2) + '%';
  }
  function aiPaintAfter(src, w, h) {
    if (!aiAfterCanvas) return;
    if (aiAfterCanvas.width !== w) aiAfterCanvas.width = w;
    if (aiAfterCanvas.height !== h) aiAfterCanvas.height = h;
    const x = aiAfterCanvas.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.clearRect(0, 0, w, h);
    x.drawImage(src, 0, 0, w, h);
  }
  function aiShowCompare(frac) {
    const f = clamp(frac, 0, 1);
    aiW.compare = f;
    if (aiCmpWrap) aiCmpWrap.hidden = false;
    if (aiAfterCanvas) aiAfterCanvas.style.clipPath = 'inset(0 ' + ((1 - f) * 100).toFixed(2) + '% 0 0)';
    if (aiCmpLine) { aiCmpLine.hidden = false; aiCmpLine.style.left = (f * 100).toFixed(2) + '%'; }
    if (aiCmpKnob) aiCmpKnob.setAttribute('aria-valuenow', String(Math.round(f * 100)));
    if (aiBeforeTag) aiBeforeTag.hidden = false;
  }
  function aiShowResultOnly() {
    if (aiCmpWrap) aiCmpWrap.hidden = false;
    if (aiAfterCanvas) aiAfterCanvas.style.clipPath = '';
    if (aiCmpLine) aiCmpLine.hidden = true;
    if (aiBeforeTag) aiBeforeTag.hidden = true;
  }
  function aiShowBaseOnly() {
    if (aiCmpWrap) aiCmpWrap.hidden = true;
    if (aiCmpLine) aiCmpLine.hidden = true;
    if (aiAfterCanvas) aiAfterCanvas.style.clipPath = '';
  }

  function aiSyncBeforeFromBase() {
    if (!aiBeforeCanvas || !aiW.base) return;
    aiBeforeCanvas.width = aiW.base.width;
    aiBeforeCanvas.height = aiW.base.height;
    const bx = aiBeforeCanvas.getContext('2d');
    bx.imageSmoothingEnabled = true; bx.imageSmoothingQuality = 'high';
    bx.clearRect(0, 0, aiW.base.width, aiW.base.height);
    bx.drawImage(aiW.base, 0, 0);
  }
  function aiClearMask() {
    if (!aiMaskCanvas) return;
    const x = aiMaskCanvas.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, aiMaskCanvas.width, aiMaskCanvas.height);
  }
  function aiInitToolUi() {
    const tool = aiW.tool, base = aiW.base;
    if (!base) return;
    aiSyncBeforeFromBase();
    if (aiAfterCanvas) { aiAfterCanvas.width = 1; aiAfterCanvas.height = 1; aiAfterCanvas.style.clipPath = ''; }
    if (aiCmpWrap) aiCmpWrap.hidden = true;
    if (aiCmpLine) aiCmpLine.hidden = true;
    if (aiBeforeTag) aiBeforeTag.hidden = false;
    if (aiMaskCanvas) { aiMaskCanvas.hidden = true; aiMaskCanvas.width = base.width; aiMaskCanvas.height = base.height; }
    if (aiStage) aiStage.classList.remove('is-erasing');
    if (aiLightHandle) aiLightHandle.hidden = true;
    if (aiReselectBtn) aiReselectBtn.hidden = true;
    aiW.resultMeta = base.width + '×' + base.height;
    aiSizeStage();
    if (tool === 'upscale') {
      aiW.compare = 0.5;
    } else if (tool === 'eraser') {
      if (aiBeforeTag) aiBeforeTag.hidden = true;
      if (aiMaskCanvas) aiMaskCanvas.hidden = false;
      if (aiStage) aiStage.classList.add('is-erasing');
      aiClearMask();
    } else if (tool === 'relight') {
      if (aiBeforeTag) aiBeforeTag.hidden = true;
      if (aiLightHandle) aiLightHandle.hidden = false;
      aiW.preview = aiMakePreview(base);
      aiPositionHandle();
      aiRelightLive(true);
    } else if (tool === 'stillcut') {
      if (aiBeforeTag) aiBeforeTag.hidden = false;
    }
    aiUpdateChips();
  }

  async function openAiDetail(id) {
    const it = AI_STUDIO ? AI_STUDIO.get(id) : null;
    if (!it) return;
    aiDetailItem = it;
    aiW.tool = id; aiW.base = null; aiW.preview = null; aiW.result = null; aiW.resultMeta = '';
    aiW.compare = 0.5; aiW.strokes = []; aiW.preset = null; aiW.ranPreset = null;
    aiW.rpreset = 'golden'; aiW.intensity = 70; aiW.lx = 0.32; aiW.ly = 0.30;
    aiW.job++;
    clearTimeout(aiRelightTimer);
    renderAiDetail();
    if (aiDetailBackdrop) aiDetailBackdrop.hidden = false;
    /* 모달이 먼저 그려지게 한 프레임 양보한 뒤 현재 사진을 작업 캔버스로 만든다 */
    aiSetBusy(true, t('ai.preparing'));
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
    if (!aiDetailItem || aiDetailItem.id !== id) return;
    try {
      if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
    } catch (e) { /* 무시 */ }
    if (!aiDetailItem || aiDetailItem.id !== id) return;
    let base = null;
    try { base = aiBuildBase(); } catch (e) { base = null; }
    if (!aiDetailItem || aiDetailItem.id !== id) return;
    if (!base) { aiSetBusy(false); toast(t('ai.fail'), 2600); return; }
    aiW.base = base;
    aiInitToolUi();
    aiSetBusy(false);
    aiRefreshMetaAndHint();
  }
  function closeAiDetail() {
    aiW.job++;
    clearTimeout(aiRelightTimer);
    if (aiRelightRaf) { cancelAnimationFrame(aiRelightRaf); aiRelightRaf = 0; }
    if (aiDetailBackdrop) aiDetailBackdrop.hidden = true;
    aiDetailItem = null; aiW.tool = null; aiW.base = null; aiW.result = null; aiW.preview = null; aiW.strokes = [];
    aiW.busy = false; aiDragMode = null; aiDragId = -1; aiW.drawId = -1;
    if (aiStage) aiStage.classList.remove('is-erasing');
    if (aiDetail) aiDetail.classList.remove('is-busy');
  }

  /* ── 1) 업스케일 ── */
  async function aiRunUpscale() {
    if (aiW.busy || !aiW.base || !AI_STUDIO) return;
    aiSetBusy(true, t('ai.working'));
    const res = await AI_STUDIO.run('upscale', { canvas: aiW.base });
    aiSetBusy(false);
    if (!res || !res.ok) { toast(t('ai.fail'), 2600); return; }
    aiW.result = res.canvas;
    aiW.resultMeta = res.meta.srcW + '×' + res.meta.srcH + ' → ' + res.meta.w + '×' + res.meta.h;
    aiPaintAfter(res.canvas, res.canvas.width, res.canvas.height);
    aiW.compare = 0.5;
    aiShowCompare(aiW.compare);
    if (aiReselectBtn) aiReselectBtn.hidden = true;
    if (aiResultMeta) aiResultMeta.textContent = aiW.resultMeta;
    if (aiStageHint) aiStageHint.textContent = t('ai.upscale.ready');
  }

  /* ── 2) 지우개 ── */
  function aiMaskPoint(e) {
    const r = aiMaskCanvas.getBoundingClientRect();
    const sx = aiMaskCanvas.width / Math.max(1, r.width);
    const sy = aiMaskCanvas.height / Math.max(1, r.height);
    return {
      x: clamp((e.clientX - r.left) * sx, 0, aiMaskCanvas.width),
      y: clamp((e.clientY - r.top) * sy, 0, aiMaskCanvas.height)
    };
  }
  function aiMaskWidth() { return Math.max(3, (aiW.base ? aiW.base.width : 1080) * aiW.brush / 100); }
  function aiPaintStrokeOnMask(stroke) {
    const x2 = aiMaskCanvas.getContext('2d');
    const w = stroke.w, pts = stroke.pts;
    x2.save();
    x2.fillStyle = 'rgba(255,72,72,0.55)';
    x2.strokeStyle = 'rgba(255,72,72,0.55)';
    x2.lineWidth = w; x2.lineCap = 'round'; x2.lineJoin = 'round';
    if (pts.length === 1) {
      x2.beginPath(); x2.arc(pts[0].x, pts[0].y, w / 2, 0, Math.PI * 2); x2.fill();
    } else {
      x2.beginPath(); x2.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) x2.lineTo(pts[i].x, pts[i].y);
      x2.stroke();
      x2.beginPath(); x2.arc(pts[0].x, pts[0].y, w / 2, 0, Math.PI * 2); x2.fill();
      x2.beginPath(); x2.arc(pts[pts.length - 1].x, pts[pts.length - 1].y, w / 2, 0, Math.PI * 2); x2.fill();
    }
    x2.restore();
  }
  function aiRedrawMask() {
    if (!aiMaskCanvas) return;
    const x2 = aiMaskCanvas.getContext('2d');
    x2.clearRect(0, 0, aiMaskCanvas.width, aiMaskCanvas.height);
    aiW.strokes.forEach(aiPaintStrokeOnMask);
  }
  function aiMaskDown(e) {
    if (aiW.tool !== 'eraser' || aiW.busy) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const stroke = { w: aiMaskWidth(), pts: [aiMaskPoint(e)] };
    aiW.strokes.push(stroke);
    aiW.drawId = e.pointerId;
    try { aiMaskCanvas.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    aiPaintStrokeOnMask(stroke);
  }
  function aiMaskMove(e) {
    if (aiW.drawId !== e.pointerId) return;
    const stroke = aiW.strokes[aiW.strokes.length - 1];
    if (!stroke) return;
    e.preventDefault();
    const pt = aiMaskPoint(e);
    const last = stroke.pts[stroke.pts.length - 1];
    if (Math.hypot(pt.x - last.x, pt.y - last.y) < Math.max(1.5, stroke.w * 0.08)) return;
    stroke.pts.push(pt);
    const x2 = aiMaskCanvas.getContext('2d');
    x2.save();
    x2.strokeStyle = 'rgba(255,72,72,0.55)';
    x2.lineWidth = stroke.w; x2.lineCap = 'round'; x2.lineJoin = 'round';
    x2.beginPath(); x2.moveTo(last.x, last.y); x2.lineTo(pt.x, pt.y); x2.stroke();
    x2.restore();
  }
  function aiMaskUp(e) {
    if (aiW.drawId !== e.pointerId) return;
    aiW.drawId = -1;
  }
  async function aiRunEraser() {
    if (aiW.busy || !aiW.base || !AI_STUDIO) return;
    if (!aiW.strokes.length) { toast(t('ai.eraser.needMask'), 2200); return; }
    aiSetBusy(true, t('ai.working'));
    const res = await AI_STUDIO.run('eraser', { canvas: aiW.base, mask: aiMaskCanvas });
    aiSetBusy(false);
    if (!res || !res.ok) { toast(t('ai.fail'), 2600); return; }
    if (!res.meta || !res.meta.masked) { toast(t('ai.eraser.needMask'), 2200); return; }
    aiW.base = res.canvas;
    aiW.result = res.canvas;
    aiW.strokes = [];
    /* 결과를 작업 캔버스로 되돌리고, 추가 지우기를 다시 칠할 수 있게 마스크를 비운다 */
    aiSyncBeforeFromBase();
    aiClearMask();
    aiW.resultMeta = aiW.base.width + '×' + aiW.base.height + ' · ' + res.meta.masked.toLocaleString('en-US') + ' px';
    if (aiResultMeta) aiResultMeta.textContent = aiW.resultMeta;
    if (aiStageHint) aiStageHint.textContent = t('ai.eraser.done');
  }

  /* ── 3) 리라이팅 ── */
  function aiRelightPreviewFrame() {
    if (aiRelightRaf) return;
    aiRelightRaf = requestAnimationFrame(() => {
      aiRelightRaf = 0;
      if (aiW.tool !== 'relight' || !aiW.preview || !AI_STUDIO) return;
      const pv = AI_STUDIO.relightQuick({ canvas: aiW.preview, preset: aiW.rpreset, intensity: aiW.intensity, lightX: aiW.lx, lightY: aiW.ly });
      if (!pv) return;
      aiPaintAfter(pv, pv.width, pv.height);
      aiShowResultOnly();
    });
  }
  function aiRelightLive(immediate) {
    if (aiW.tool !== 'relight' || !aiW.base) return;
    aiRelightPreviewFrame();
    clearTimeout(aiRelightTimer);
    const myJob = ++aiW.job;
    aiRelightTimer = setTimeout(async () => {
      if (aiW.tool !== 'relight' || !AI_STUDIO || !aiW.base) return;
      const res = await AI_STUDIO.run('relight', { canvas: aiW.base, preset: aiW.rpreset, intensity: aiW.intensity, lightX: aiW.lx, lightY: aiW.ly });
      if (myJob !== aiW.job || aiW.tool !== 'relight' || !aiW.base) return;
      if (!res || !res.ok) { toast(t('ai.fail'), 2600); return; }
      aiW.result = res.canvas;
      aiW.resultMeta = aiW.base.width + '×' + aiW.base.height;
      aiPaintAfter(res.canvas, res.canvas.width, res.canvas.height);
      aiShowResultOnly();
      if (aiResultMeta) aiResultMeta.textContent = aiW.resultMeta;
      if (aiStageHint && !aiW.busy) aiStageHint.textContent = t('ai.relight.ready');
    }, immediate ? 0 : 90);
  }

  /* ── 4) 스틸컷 ── */
  async function aiRunStillcut(preset) {
    if (aiW.busy || !aiW.base || !AI_STUDIO) return;
    aiW.preset = preset; aiW.ranPreset = preset;
    aiUpdateChips();
    aiSetBusy(true, t('ai.working'));
    try {
      if (document.fonts && document.fonts.load) {
        await Promise.race([
          document.fonts.load('700 120px "Playfair Display"', 'LUMI'),
          new Promise((r) => setTimeout(r, 1200))
        ]);
      }
    } catch (e) { /* 무시 */ }
    const res = await AI_STUDIO.run('stillcut', { canvas: aiW.base, preset });
    aiSetBusy(false);
    if (!res || !res.ok) { toast(t('ai.fail'), 2600); return; }
    aiW.result = res.canvas;
    aiW.resultMeta = res.meta.w + '×' + res.meta.h;
    aiPaintAfter(res.canvas, res.canvas.width, res.canvas.height);
    aiShowResultOnly();
    if (aiReselectBtn) aiReselectBtn.hidden = false;
    if (aiResultMeta) aiResultMeta.textContent = aiW.resultMeta;
    if (aiStageHint) aiStageHint.textContent = t('ai.stillcut.ready');
  }
  function aiReselect() {
    if (aiW.tool !== 'stillcut' || aiW.busy || !aiW.base) return;
    aiW.job++;
    aiW.preset = null; aiW.ranPreset = null; aiW.result = null;
    aiShowBaseOnly();
    if (aiBeforeTag) aiBeforeTag.hidden = false;
    if (aiReselectBtn) aiReselectBtn.hidden = true;
    aiUpdateChips();
    aiW.resultMeta = aiW.base.width + '×' + aiW.base.height;
    if (aiResultMeta) aiResultMeta.textContent = aiW.resultMeta;
    if (aiStageHint) aiStageHint.textContent = t('ai.stillcut.hint');
  }

  /* ── 결과 확보 · 사진에 적용 · 저장 ── */
  async function aiEnsureResult() {
    if (!AI_STUDIO || !aiW.base) return null;
    if (aiW.tool === 'eraser' && aiW.strokes.length) { await aiRunEraser(); return aiW.result; }
    if (aiW.result) return aiW.result;
    if (aiW.tool === 'upscale') { await aiRunUpscale(); return aiW.result; }
    if (aiW.tool === 'eraser') { toast(t('ai.needResult'), 2400); return null; }
    if (aiW.tool === 'stillcut') {
      if (aiW.preset) { await aiRunStillcut(aiW.preset); return aiW.result; }
      toast(t('ai.needResult'), 2400); return null;
    }
    if (aiW.tool === 'relight') {
      aiSetBusy(true, t('ai.working'));
      const res = await AI_STUDIO.run('relight', { canvas: aiW.base, preset: aiW.rpreset, intensity: aiW.intensity, lightX: aiW.lx, lightY: aiW.ly });
      aiSetBusy(false);
      if (!res || !res.ok) { toast(t('ai.fail'), 2600); return null; }
      aiW.result = res.canvas;
      aiW.resultMeta = aiW.base.width + '×' + aiW.base.height;
      aiPaintAfter(res.canvas, res.canvas.width, res.canvas.height);
      aiShowResultOnly();
      if (aiResultMeta) aiResultMeta.textContent = aiW.resultMeta;
      return aiW.result;
    }
    return null;
  }
  function aiApplyToEditor(result) {
    if (!result) return;
    if (state.live) stopCamera(false);
    state.source = { kind: 'ai', canvas: result, name: 'AI Studio' };
    resetTransientViewState();
    state.collage.custom = {};
    state.collage.layout = 'full';
    state.stamp = 'off';
    state.wm.logoOn = false;
    state.wm.sig.on = false;
    state.wm.qr.on = false;
    applyOriginalDefaults();
    const ar = result.width / result.height;
    state.ratio = Math.abs(ar - 1) < 0.02 ? '1:1' : Math.abs(ar - 9 / 16) < 0.02 ? '9:16' : '3:4';
    noiseIdx = (noiseIdx + 1) % noiseTiles.length;
    resetZoom();
    syncUI();
    updateArtUI();
    updateSourceUI();
    updateCompareUI();
    fitViewfinder();
    schedulePreview();
    closeAiDetail();
    closeAiStudio();
    toast(t('ai.applied'), 3200);
  }
  async function aiApply() {
    if (aiW.busy) return;
    const result = await aiEnsureResult();
    if (!result) return;
    aiApplyToEditor(result);
  }
  function aiWorkFilter() {
    const label = t('ai.onDevice');
    return { id: 'ai-' + (aiW.tool || 'studio'), name: label, nameEn: label, nameJa: label };
  }
  async function aiSaveResult() {
    if (aiW.busy) return;
    /* 비밀저장소 모드 — 저장 전에 잠금·무료 한도를 먼저 확인(일반 저장과 동일한 규칙) */
    if (secret.enabled) {
      if (!secret.unlocked || !secret.key) {
        toast(t('secret.needUnlock'), 3000);
        openPinModal(secretLoadMeta() ? 'unlock' : 'set', 'enableMode');
        return;
      }
      if (window.RetroPro && !window.RetroPro.canSaveSecret()) {
        toast(t('toast.secretLimit'), 3200);
        openProModal('secret-limit');
        return;
      }
    }
    const result = await aiEnsureResult();
    if (!result) return;
    aiSetBusy(true, t('ai.working'));
    const isPng = state.format === 'png';
    const mime = isPng ? 'image/png' : 'image/jpeg';
    const enc = await encodeCanvas(result, mime, isPng ? undefined : 0.96);
    if (!enc) { aiSetBusy(false); toast(t('toast.saveFailed')); return; }
    const dims = result.width + '×' + result.height;
    const fmtTag = isPng ? 'PNG' : 'JPG';
    const now = new Date();
    try {
      if (secret.enabled) {
        /* 🔒 비밀저장소: 다운로드(a.download) 0 · IndexedDB 에 AES-GCM 암호문으로만 저장 */
        await secretSavePhoto(enc, aiWorkFilter(), result, now);
        await reloadSecretGrid();
        resetSecretIdle();
        aiSetBusy(false);
        flash();
        toast(t('toast.secretSaved', fmtTag, dims), 3200);
        return;
      }
      const filename = `lumi_ai_${stampForFile(now)}.${enc.ext}`;
      triggerDownload(enc.blob, filename);
      const tw = 320;
      const th = makeCanvas();
      th.width = tw;
      th.height = Math.max(1, Math.round(tw * result.height / result.width));
      const tx = th.getContext('2d');
      tx.imageSmoothingEnabled = true; tx.imageSmoothingQuality = 'high';
      tx.drawImage(result, 0, 0, th.width, th.height);
      let thumb = '';
      try { thumb = th.toDataURL('image/jpeg', 0.8); } catch (e) { thumb = ''; }
      const item = {
        id: String(now.getTime()) + '-' + Math.floor(Math.random() * 1e5),
        blob: enc.blob,
        thumb,
        w: result.width,
        h: result.height,
        filterId: 'ai-' + (aiW.tool || 'studio'),
        filterName: t('ai.onDevice'),
        ratio: state.ratio,
        memo: '',
        stamp: 'off',
        createdAt: now.getTime(),
      };
      try { await rollAdd(item); } catch (e) { memRoll.unshift(item); if (memRoll.length > MAX_ROLL) memRoll.length = MAX_ROLL; }
      await refreshRoll();
      aiSetBusy(false);
      flash();
      closeAiDetail();
      closeAiStudio();
      openSavedModal(enc, filename, result.width, result.height);
      toast(t('toast.saved', fmtTag, dims));
    } catch (e) {
      aiSetBusy(false);
      toast(t('toast.saveFailed'), 2800);
    }
  }

  /* ── 스테이지 포인터: 리라이팅 빛 옮기기 · 업스케일 전/후 비교 슬라이더 ── */
  function aiMoveLight(e) {
    if (!aiStage) return;
    const r = aiStage.getBoundingClientRect();
    aiW.lx = clamp((e.clientX - r.left) / Math.max(1, r.width), 0.04, 0.96);
    aiW.ly = clamp((e.clientY - r.top) / Math.max(1, r.height), 0.04, 0.96);
    aiPositionHandle();
    aiRelightPreviewFrame();
  }
  function aiMoveCompare(e) {
    if (!aiStage) return;
    const r = aiStage.getBoundingClientRect();
    aiShowCompare(clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1));
  }
  function aiStageDown(e) {
    if (!aiDetailItem || aiW.busy || !aiW.base) return;
    const tool = aiW.tool;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (tool === 'relight') {
      aiDragMode = 'light'; aiDragId = e.pointerId;
      try { aiStage.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
      aiW.result = null;
      aiMoveLight(e);
      e.preventDefault();
    } else if (tool === 'upscale' && aiW.result) {
      aiDragMode = 'compare'; aiDragId = e.pointerId;
      try { aiStage.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
      aiMoveCompare(e);
      e.preventDefault();
    }
  }
  function aiStageMove(e) {
    if (e.pointerId !== aiDragId) return;
    if (aiDragMode === 'light') { aiMoveLight(e); e.preventDefault(); }
    else if (aiDragMode === 'compare') { aiMoveCompare(e); e.preventDefault(); }
  }
  function aiStageUp(e) {
    if (e.pointerId !== aiDragId) return;
    const m = aiDragMode;
    aiDragMode = null; aiDragId = -1;
    if (m === 'light' && aiW.tool === 'relight') aiRelightLive(true);
  }

  /* ── 이벤트 연결 ── */
  if (aiToolBtn) aiToolBtn.addEventListener('click', openAiStudio);
  if (aiClose) aiClose.addEventListener('click', closeAiStudio);
  if (aiBackdrop) aiBackdrop.addEventListener('click', (e) => { if (e.target === aiBackdrop) closeAiStudio(); });
  if (aiDetailClose) aiDetailClose.addEventListener('click', closeAiDetail);
  if (aiDetailBackdrop) aiDetailBackdrop.addEventListener('click', (e) => { if (e.target === aiDetailBackdrop) closeAiDetail(); });
  if (aiUpscaleRun) aiUpscaleRun.addEventListener('click', aiRunUpscale);
  if (aiEraserRun) aiEraserRun.addEventListener('click', aiRunEraser);
  if (aiRelightRun) aiRelightRun.addEventListener('click', () => { if (!aiW.busy) { aiW.result = null; aiRelightLive(true); } });
  if (aiApplyBtn) aiApplyBtn.addEventListener('click', aiApply);
  if (aiSaveBtn) aiSaveBtn.addEventListener('click', aiSaveResult);
  if (aiReselectBtn) aiReselectBtn.addEventListener('click', aiReselect);
  if (aiEraserUndo) aiEraserUndo.addEventListener('click', () => {
    if (aiW.busy || aiW.tool !== 'eraser' || !aiW.strokes.length) return;
    aiW.strokes.pop(); aiRedrawMask();
  });
  if (aiEraserClear) aiEraserClear.addEventListener('click', () => {
    if (aiW.busy || aiW.tool !== 'eraser') return;
    aiW.strokes = []; aiRedrawMask();
  });
  if (aiBrushRange) aiBrushRange.addEventListener('input', () => {
    aiW.brush = clamp(Number(aiBrushRange.value) || 7, 2, 22);
    if (aiBrushVal) aiBrushVal.textContent = aiW.brush + '%';
  });
  if (aiIntensityRange) aiIntensityRange.addEventListener('input', () => {
    aiW.intensity = clamp(Number(aiIntensityRange.value) || 0, 0, 100);
    if (aiIntensityVal) aiIntensityVal.textContent = aiW.intensity + '%';
    if (aiW.tool === 'relight' && !aiW.busy) { aiW.result = null; aiRelightLive(false); }
  });
  if (aiMaskCanvas) {
    aiMaskCanvas.addEventListener('pointerdown', aiMaskDown);
    aiMaskCanvas.addEventListener('pointermove', aiMaskMove);
    aiMaskCanvas.addEventListener('pointerup', aiMaskUp);
    aiMaskCanvas.addEventListener('pointercancel', aiMaskUp);
  }
  if (aiStage) {
    aiStage.addEventListener('pointerdown', aiStageDown);
    aiStage.addEventListener('pointermove', aiStageMove);
    aiStage.addEventListener('pointerup', aiStageUp);
    aiStage.addEventListener('pointercancel', aiStageUp);
  }
  if (aiCmpKnob) aiCmpKnob.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      aiShowCompare(clamp(aiW.compare + (e.key === 'ArrowLeft' ? -0.05 : 0.05), 0, 1));
      e.preventDefault();
    }
  });
  window.addEventListener('resize', () => { if (aiDetailItem) aiSizeStage(); });

  /* ── PRO 요금제 안내 모달 (준비 중 · 실제 결제 없음) ── */
  function applyProModalText() {
    const max = (window.RetroPro && window.RetroPro.secretFreeLimit) || 3;
    if (proTitle) proTitle.textContent = proReasonKey === 'secret-limit' ? t('pro.unlockTitle') : t('pro.brandTitle');
    if (proReasonEl) {
      if (proReasonKey === 'secret-limit') { proReasonEl.hidden = false; proReasonEl.textContent = t('pro.secretLimitDesc', max); }
      else { proReasonEl.hidden = true; proReasonEl.textContent = ''; }
    }
    updateProNotifyBtn();
  }
  function openProModal(reason) {
    proReasonKey = reason || null;
    applyProModalText();
    if (proBackdrop) proBackdrop.hidden = false;
  }
  function closeProModal() { if (proBackdrop) proBackdrop.hidden = true; }
  function updateProNotifyBtn() {
    if (!proNotifyBtn || !window.RetroPro) return;
    const on = window.RetroPro.isNotified('pro');
    proNotifyBtn.textContent = on ? t('pro.notified') : t('pro.notify');
    proNotifyBtn.classList.toggle('is-on', on);
    proNotifyBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  if (proNotifyBtn) proNotifyBtn.addEventListener('click', () => {
    if (!window.RetroPro) return;
    const on = !window.RetroPro.isNotified('pro');
    window.RetroPro.setNotify('pro', on);
    updateProNotifyBtn();
    toast(on ? t('pro.notifyOnToast') : t('pro.notifyOffToast'), 2600);
  });
  if (proClose) proClose.addEventListener('click', closeProModal);
  if (proCloseBtn) proCloseBtn.addEventListener('click', closeProModal);
  if (proBackdrop) proBackdrop.addEventListener('click', (e) => { if (e.target === proBackdrop) closeProModal(); });

  /* ════════════════════════════ 키보드 ════════════════════════════ */
  document.addEventListener('keydown', (e) => {
    // v15 — PIN 모달이 열려 있으면 숫자·백스페이스로도 입력
    if (pinBackdrop && !pinBackdrop.hidden) {
      if (/^[0-9]$/.test(e.key)) { pinPress(e.key); return; }
      if (e.key === 'Backspace') { pinPress('del'); return; }
    }
    if (e.key === 'Escape') {
      if (proBackdrop && !proBackdrop.hidden) { closeProModal(); return; }
      if (aiDetailBackdrop && !aiDetailBackdrop.hidden) { closeAiDetail(); return; }
      if (aiBackdrop && !aiBackdrop.hidden) { closeAiStudio(); return; }
      if (secretViewerBackdrop && !secretViewerBackdrop.hidden) { closeSecretViewer(); return; }
      if (pinBackdrop && !pinBackdrop.hidden) { closePinModal(); return; }
      if (secretBackdrop && !secretBackdrop.hidden) { closeSecretVault(); return; }
      if (savedBackdrop && !savedBackdrop.hidden) { closeSaved(); return; }
      if (!viewerBackdrop.hidden) { closeViewer(); return; }
      if (rollOpen) { closeRoll(); return; }
      if (sheetOpen) closeSheet();
    }
  });

  /* ════════════════════════════ 📍 GPS 국가 자동 전환 (v15) ════════════════════════════
     · 외부 API 요청 0 — 좌표 → 국가 판별은 기기 안의 오프라인 좌표 경계 박스로만 한다.
     · 1단계(즉시): 타임존(서울→ko, 도쿄→ja, 그 외 navigator.languages) → 언어
     · 2단계(GPS): 현재 좌표 → 국가(한국·일본·미국·글로벌) → 언어 자동 전환 (루미는 KO/EN/JA 3개국어 — 기타 지역은 en/Global)
     · 사용자가 언어 버튼을 직접 누르면 수동(langMode=manual)으로 기억해 새로고침·GPS가 덮어쓰지 않는다.
     · 📍 배지를 누르면 수동을 풀고 다시 GPS 자동 모드로 돌아간다. */
  const LS_LANGMODE = 'retroon_langmode_v1';
  const LS_GEO = 'retroon_geo_v1';
  const LS_GEOSRC = 'retroon_geosrc_v1';
  const GEO_REGIONS = ['ko', 'ja', 'us', 'global'];
  const GEO_LANG = { ko: 'ko', ja: 'ja', us: 'en', global: 'en' };
  const GEO_TXT = {
    ko: {
      countries: { ko: '한국', ja: '일본', us: '미국', global: '글로벌' },
      prefix: '📍 현위치 ', locating: '📍 위치 확인 중…',
      tipAuto: 'GPS 현위치 기준 · {c} — 누르면 다시 감지',
      tipTz: '시간대 기준 · {c} — 누르면 GPS로 정밀 감지',
      tipLang: '언어 설정 기준 · {c} — 누르면 GPS로 정밀 감지',
      tipManual: '수동 선택: {m} · 감지된 현위치: {c} — 누르면 현위치 기준 자동으로',
      tipLocating: '현위치를 확인하는 중…',
      tipNoPerm: '위치 권한 없음 · 시간대 기준 {c} — 눌러 다시 시도',
      tipFail: '위치 확인 실패 · 시간대 기준 {c} — 눌러 다시 시도',
      tipUnsupported: '이 기기는 위치 감지를 지원하지 않음 · 시간대 기준 {c}'
    },
    en: {
      countries: { ko: 'Korea', ja: 'Japan', us: 'US', global: 'Global' },
      prefix: '📍 Location ', locating: '📍 Locating…',
      tipAuto: 'GPS location · {c} — tap to detect again',
      tipTz: 'Time zone · {c} — tap to refine with GPS',
      tipLang: 'Language setting · {c} — tap to refine with GPS',
      tipManual: 'Manual: {m} · Detected location: {c} — tap to follow location again',
      tipLocating: 'Checking your location…',
      tipNoPerm: 'Location permission off · time zone · {c} — tap to retry',
      tipFail: 'Location check failed · time zone · {c} — tap to retry',
      tipUnsupported: 'Location is not supported on this device · time zone · {c}'
    },
    ja: {
      countries: { ko: '韓国', ja: '日本', us: 'アメリカ', global: 'グローバル' },
      prefix: '📍 現在地 ', locating: '📍 位置を確認中…',
      tipAuto: 'GPS 現在地 · {c} — タップで再検出',
      tipTz: 'タイムゾーン基準 · {c} — タップで GPS 検出',
      tipLang: '言語設定基準 · {c} — タップで GPS 検出',
      tipManual: '手動選択: {m} · 検出した現在地: {c} — タップで位置基準の自動に戻す',
      tipLocating: '現在地を確認中…',
      tipNoPerm: '位置情報の権限なし · タイムゾーン基準 · {c} — タップで再試行',
      tipFail: '位置確認に失敗 · タイムゾーン基準 · {c} — タップで再試行',
      tipUnsupported: 'この端末は位置情報に対応していません · タイムゾーン基準 · {c}'
    }
  };
  const geo = { region: 'global', src: 'tz', mode: 'auto', locating: false, lastErr: null, savedRegion: null, savedSrc: null };
  const geoBtn = $('geoBtn');

  function geoText() { return GEO_TXT[lang] || GEO_TXT.en; }
  function geoFill(s, c, m) { return String(s).replace(/\{c\}/g, c).replace(/\{m\}/g, m); }
  function geoLs(key, val) {
    try {
      if (val === undefined) return localStorage.getItem(key);
      if (val === null) localStorage.removeItem(key); else localStorage.setItem(key, val);
    } catch (e) { /* 무시 */ }
    return null;
  }

  /* 오프라인 국가 경계 판별 — 좌표만으로, 서버 요청 없음 */
  function geoRegionFromCoords(lat, lon) {
    if (typeof lat !== 'number' || typeof lon !== 'number' || !isFinite(lat) || !isFinite(lon)) return null;
    /* 한국 박스 안에 들어오는 대마도·이키섬(일본 서남단)은 일본 우선 예외 */
    if (lat >= 33.0 && lat <= 34.8 && lon >= 128.6 && lon <= 130.0) return 'ja';
    if (lat >= 33.0 && lat <= 38.9 && lon >= 124.5 && lon <= 132.0) return 'ko';
    if (lat >= 24.0 && lat <= 45.7 && lon >= 122.9 && lon <= 146.0) return 'ja';
    if (lat >= 24.0 && lat <= 50.0 && lon >= -125.0 && lon <= -66.0) return 'us';
    return 'global';
  }
  function geoLangOf(region) { return GEO_LANG[region] || 'en'; }

  /* 1단계: 타임존으로 즉시 추정 (첫 렌더 전에 적용해 깜박임 없음) */
  function geoFromTimezone() {
    let tz = '';
    try { tz = String(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch (e) { /* 무시 */ }
    if (tz === 'Asia/Seoul') return { lang: 'ko', region: 'ko', src: 'tz' };
    if (tz === 'Asia/Tokyo') return { lang: 'ja', region: 'ja', src: 'tz' };
    const list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    let lg = 'en';
    for (let i = 0; i < list.length; i++) {
      const l = String(list[i] || '').toLowerCase();
      if (l.indexOf('ko') === 0) { lg = 'ko'; break; }
      if (l.indexOf('ja') === 0) { lg = 'ja'; break; }
      if (l.indexOf('en') === 0) { lg = 'en'; break; }
    }
    return { lang: lg, region: 'global', src: 'lang' };
  }

  function geoLoad() {
    geo.mode = geoLs(LS_LANGMODE) === 'manual' ? 'manual' : 'auto';
    const r = geoLs(LS_GEO) || '';
    const s = geoLs(LS_GEOSRC) || '';
    geo.savedRegion = GEO_REGIONS.indexOf(r) >= 0 ? r : null;
    geo.savedSrc = (s === 'gps' || s === 'tz' || s === 'lang') ? s : null;
  }
  function geoSave() {
    if (geo.mode === 'manual') geoLs(LS_LANGMODE, 'manual'); else geoLs(LS_LANGMODE, null);
    if (GEO_REGIONS.indexOf(geo.region) >= 0) geoLs(LS_GEO, geo.region);
    geoLs(LS_GEOSRC, geo.src);
  }

  function renderGeoUi() {
    if (!geoBtn) return;
    const tx = geoText();
    const cname = (tx.countries && tx.countries[geo.region]) || tx.countries.global;
    const label = geo.locating ? tx.locating : (tx.prefix + cname);
    const key = geo.mode === 'manual' ? 'tipManual'
      : geo.locating ? 'tipLocating'
      : geo.lastErr === 'denied' ? 'tipNoPerm'
      : geo.lastErr === 'unsupported' ? 'tipUnsupported'
      : geo.lastErr === 'fail' ? 'tipFail'
      : geo.src === 'gps' ? 'tipAuto' : geo.src === 'tz' ? 'tipTz' : 'tipLang';
    const tip = geoFill(tx[key], cname, String(lang).toUpperCase());
    geoBtn.textContent = label;
    geoBtn.title = tip;
    geoBtn.setAttribute('aria-label', tip);
    geoBtn.setAttribute('data-geo-region', geo.region);
    geoBtn.setAttribute('data-geo-mode', geo.mode);
    geoBtn.setAttribute('data-geo-src', geo.src);
    geoBtn.classList.toggle('is-manual', geo.mode === 'manual');
    geoBtn.classList.toggle('is-locating', !!geo.locating);
  }

  function geoApplyLang(next) {
    if (geo.mode === 'manual') return;
    if (next !== 'ko' && next !== 'en' && next !== 'ja') next = 'en';
    if (next !== lang) setLang(next, false);
    else renderGeoUi();
  }

  /* 2단계: GPS 현재 좌표 → 국가 확정. 거부·실패·타임아웃이면 1단계 결과를 조용히 유지 */
  function geoLocate() {
    if (!navigator.geolocation) { geo.locating = false; geo.lastErr = 'unsupported'; renderGeoUi(); return; }
    geo.locating = true;
    geo.lastErr = null;
    renderGeoUi();
    let done = false;
    const finish = (region, errKind) => {
      if (done) return;
      done = true;
      geo.locating = false;
      if (region) {
        geo.lastErr = null;
        geo.region = region;
        geo.src = 'gps';
        geoSave();
        geoApplyLang(geoLangOf(region));
      } else {
        geo.lastErr = errKind || 'fail';
        if (geo.mode !== 'manual') {
          const s1 = geoFromTimezone();
          geo.region = s1.region;
          geo.src = s1.src;
          geoSave();
          geoApplyLang(s1.lang);
        }
      }
      renderGeoUi();
    };
    try {
      navigator.geolocation.getCurrentPosition((pos) => {
        const c = pos && pos.coords;
        const reg = c ? geoRegionFromCoords(c.latitude, c.longitude) : null;
        if (reg) finish(reg); else finish(null, 'fail');
      }, (err) => {
        finish(null, (err && err.code === 1) ? 'denied' : 'fail');
      }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 });
    } catch (e) { finish(null, 'fail'); }
  }

  function geoAskAndLocate() {
    if (geo.mode === 'manual') return;
    if (!navigator.geolocation) { geo.lastErr = 'unsupported'; renderGeoUi(); return; }
    const once = () => {
      let asked = false;
      try { asked = sessionStorage.getItem(LS_GEO + '_asked') === '1'; } catch (e) { /* 무시 */ }
      if (asked) { renderGeoUi(); return; }   // prompt 상태에서는 첫 진입 1회만 시도
      try { sessionStorage.setItem(LS_GEO + '_asked', '1'); } catch (e) { /* 무시 */ }
      geoLocate();
    };
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'geolocation' }).then((p) => {
        if (geo.mode === 'manual') return;
        if (p.state === 'granted') geoLocate();
        else if (p.state === 'denied') { geo.lastErr = 'denied'; renderGeoUi(); }
        else once();
      }).catch(() => { once(); });
    } else { once(); }
  }

  /* 📍 배지 탭: 수동 선택을 풀고 다시 자동 모드로 — 즉시 1단계, 이어서 GPS 정밀 판별 */
  function geoOnTap(e) {
    if (e) { e.stopPropagation(); if (e.preventDefault) e.preventDefault(); }
    if (geo.locating) return;
    geo.mode = 'auto';
    geo.lastErr = null;
    geo.locating = false;
    const s1 = geoFromTimezone();
    geo.region = s1.region;
    geo.src = s1.src;
    geoSave();
    if (lang !== s1.lang) setLang(s1.lang, false);
    renderGeoUi();
    if (!navigator.geolocation) { geo.lastErr = 'unsupported'; geoSave(); renderGeoUi(); return; }
    geoLocate();
  }
  if (geoBtn) geoBtn.addEventListener('click', geoOnTap);

  /* ════════════════════════════ 언어 전환 (KO → EN → JA) ════════════════════════════ */
  function resolveLang() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q === 'en' || q === 'ko' || q === 'ja') return { lang: q, fromQuery: true };
    } catch (e) { /* 무시 */ }
    try {
      const s = localStorage.getItem(LS_LANG);
      if (s === 'en' || s === 'ko' || s === 'ja') return { lang: s, fromQuery: false };
    } catch (e) { /* 무시 */ }
    const nav = String(navigator.language || 'en').toLowerCase();
    if (nav.indexOf('ko') === 0) return { lang: 'ko', fromQuery: false };
    if (nav.indexOf('ja') === 0) return { lang: 'ja', fromQuery: false };
    return { lang: 'en', fromQuery: false };
  }

  /* 사용자가 직접 수정하지 않은 기본 프리셋(어느 언어·스타일의 기본값이든)만 현재 언어·스타일 기본값으로 바뀐다 */
  function applyPresetLanguage(l) {
    Object.keys(EDITION_BASE_STYLE).forEach((sec) => {
      const st = (state[sec] && state[sec].style) || EDITION_BASE_STYLE[sec];
      const table = STYLE_PRESETS[l] || STYLE_PRESETS.ko;
      const def = (table[sec] && table[sec][st]) || STYLE_PRESETS.ko[sec][EDITION_BASE_STYLE[sec]];
      Object.keys(def).forEach((key) => {
        const cur = String(state[sec][key] || '').trim();
        if (!cur || isPresetText(sec, key, cur)) state[sec][key] = def[key];
      });
    });
  }

  function setMetaAttr(attr, key, val) {
    const el = document.querySelector('meta[' + attr + '="' + key + '"]');
    if (el) el.setAttribute('content', val);
  }

  function applyStaticLanguage() {
    document.documentElement.lang = lang;
    document.title = t('meta.title');
    setMetaAttr('name', 'description', t('meta.desc'));
    setMetaAttr('property', 'og:title', t('meta.title'));
    setMetaAttr('property', 'og:description', t('meta.ogDesc'));
    setMetaAttr('name', 'apple-mobile-web-app-title', lang === 'ko' ? '루미' : lang === 'ja' ? 'LUMI' : 'LUMI');
    if (brandNameEl) brandNameEl.innerHTML = 'LU<em>MI</em>';
    if (brandEl) brandEl.setAttribute('aria-label', lang === 'ko' ? 'LUMI 루미' : 'LUMI');
    if (splashWordEl) splashWordEl.innerHTML = lang === 'ko' ? '루<em>미</em>' : 'LU<em>MI</em>';
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.getAttribute('data-i18n-title')); });
    document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.getAttribute('data-i18n-ph')); });
    document.querySelectorAll('[data-i18n-alt]').forEach((el) => { el.setAttribute('alt', t(el.getAttribute('data-i18n-alt'))); });
    document.querySelectorAll('[data-max-ko]').forEach((el) => {
      const v = Number(el.getAttribute(lang === 'ja' ? 'data-max-ja' : lang === 'en' ? 'data-max-en' : 'data-max-ko'));
      if (v > 0) el.maxLength = v;
    });
    if (langBtn) {
      langBtn.textContent = lang.toUpperCase();
      langBtn.setAttribute('aria-label', t('lang.aria'));
      langBtn.title = t('lang.title');
      langBtn.setAttribute('data-lang', lang);
    }
  }

  function applyDynamicLanguage() {
    buildFilters();
    buildArtStrip();
    buildCollageGrid();
    switchTab(activeTab);
    syncUI();
    updateSourceUI();
    updateLiveUI();
    updateCompareUI();
    updateSoundUI();
    refreshRoll();
    renderViewerMeta();
    updateSecretUI();
    if (secret.unlocked && secretBackdrop && !secretBackdrop.hidden) renderSecretGrid();
    renderGeoUi();
    buildAiList();
    if (aiDetailItem) renderAiDetail();
    applyProModalText();
  }

  function setLang(next, manual) {
    if (next !== 'ko' && next !== 'en' && next !== 'ja') return;
    if (manual) { geo.mode = 'manual'; geoSave(); }
    if (next === lang) { renderGeoUi(); return; }
    lang = next;
    if (state.sound) ensureIntroAudio(lang);   // v12 — 바뀐 언어의 오프닝 음성을 미리 준비
    try { localStorage.setItem(LS_LANG, lang); } catch (e) { /* 무시 */ }
    try {
      const url = new URL(location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.set('lang', lang);
        history.replaceState(null, '', url.pathname + url.search + url.hash);
      }
    } catch (e) { /* 무시 */ }
    applyPresetLanguage(lang);
    applyStaticLanguage();
    applyDynamicLanguage();
    renderGeoUi();
    if (state.live) updateLiveUI(); else drawPreview();
  }

  if (langBtn) langBtn.addEventListener('click', () => {
    // v15 — 언어 버튼을 직접 누르면 수동 선택(langMode=manual)으로 기억해 GPS가 덮어쓰지 않는다
    setLang(LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length], true);
  });

  /* ════════════════════════════ v11 앱 실행 표지 (스플래시) — v9 타이포 표지 복원 ════════════════════════════
     앱을 열면 1.4초 동안 타이포 표지(루미 + 90년대 필름 감성 카메라 + 진행선)를 보여 주고 부드럽게 사라진다.
     화면을 탭하면 즉시 닫히고, 헤더의 로고를 누르면 다시 볼 수 있다. */
  const SPLASH_MS = 1400;
  const SPLASH_FADE_MS = 540;
  let splashTimer = 0;
  let splashHideTimer = 0;
  let splashIntroPlayed = false;

  function hideSplash(instant) {
    if (!splashEl || splashEl.hidden) return;
    clearTimeout(splashTimer);
    clearTimeout(splashHideTimer);
    splashTimer = 0;
    if (!splashIntroPlayed) {
      splashIntroPlayed = true;
      playIntro(true);   // v12 — 표지가 닫히며 첫 화면으로 넘어가는 순간 1회 재생
    }
    if (instant) {
      splashHideTimer = 0;
      splashEl.classList.remove('live', 'closing');
      splashEl.hidden = true;
      return;
    }
    splashEl.classList.add('closing');
    splashHideTimer = setTimeout(() => {
      splashHideTimer = 0;
      splashEl.hidden = true;
      splashEl.classList.remove('live', 'closing');
    }, SPLASH_FADE_MS);
  }

  function showSplash(autoClose) {
    if (!splashEl) return;
    clearTimeout(splashTimer);
    clearTimeout(splashHideTimer);
    splashTimer = 0;
    splashHideTimer = 0;
    splashIntroPlayed = false;
    disarmIntroFallback();
    splashEl.classList.remove('live', 'closing');
    splashEl.hidden = false;
    void splashEl.offsetWidth;   // 표지 타이포·진행선 애니메이션 다시 시작
    splashEl.classList.add('live');
    if (autoClose !== false) splashTimer = setTimeout(() => hideSplash(false), SPLASH_MS);
  }

  if (splashEl) {
    splashEl.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); hideSplash(true); });
    splashEl.addEventListener('click', (e) => { e.preventDefault(); hideSplash(true); });
    splashEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); hideSplash(true); }
    });
  }
  if (brandEl) {
    brandEl.addEventListener('click', () => showSplash(true));
    brandEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showSplash(true); }
    });
  }

  /* ════════════════════════════ 샘플 로딩 & 시작 ════════════════════════════ */
  function allSamplesReady() {
    if (samplesReady) return Promise.resolve();
    return Promise.all(sampleImgs.map((img) => new Promise((resolve) => {
      if (img.complete && img.naturalWidth) { resolve(); return; }
      const done = () => resolve();
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      setTimeout(done, 6000);
    }))).then(() => { samplesReady = true; });
  }

  function init() {
    const resolved = resolveLang();
    geoLoad();
    const s1 = geoFromTimezone();
    if (resolved.fromQuery) {
      // URL로 언어를 지정(?lang=ko|en|ja) — 그 언어를 쓰고 수동 선택으로 기억한다
      lang = resolved.lang;
      geo.mode = 'manual';
      geo.region = geo.savedRegion || s1.region;
      geo.src = geo.savedSrc || s1.src;
      try { localStorage.setItem(LS_LANG, lang); } catch (e) { /* 무시 */ }
      geoSave();
    } else if (geo.mode === 'manual') {
      // 사용자가 언어 버튼으로 직접 고른 언어 — 새로고침·GPS가 덮어쓰지 않는다
      let saved = null;
      try { saved = localStorage.getItem(LS_LANG); } catch (e) { saved = null; }
      lang = (saved === 'ko' || saved === 'en' || saved === 'ja') ? saved : s1.lang;
      geo.region = geo.savedRegion || s1.region;
      geo.src = geo.savedSrc || (geo.savedRegion ? 'gps' : s1.src);
    } else {
      // 자동 — 타임존·언어 설정으로 즉시 렌더하고, 이어서 GPS로 정밀 판별한다
      geo.mode = 'auto';
      lang = s1.lang;
      geo.region = s1.region;
      geo.src = s1.src;
      geoSave();
    }
    loadPrefs();
    /* v11 — 첫 화면은 언제나 프레임 없는 기본 샘플 사진(카페 라떼 · 3:4)으로 시작한다.
       (예전 저장값에 극장 포스터·신문 같은 에디션 프레임이 남아 있어도 무시) */
    state.ratio = '3:4';
    state.frameTab = 'basic';
    state.collage.layout = 'full';
    state.collage.custom = {};
    state.compare = false;
    state.source = { kind: 'sample', index: 0 };
    /* v18 — 첫 화면은 언제나 깨끗한 ‘원본 · 내추럴’: 아트·필름 없음 + 효과·보정 0 + 날짜 스탬프 OFF + 로고 각인 OFF.
       (localStorage 의 비밀저장소 PIN/암호문·언어·GPS·필름롤은 건드리지 않는다) */
    applyOriginalDefaults();
    state.stamp = 'off';
    state.wm.logoOn = false;
    applyPresetLanguage(lang);
    applyFilterDefaults(currentFilter());
    applyStaticLanguage();
    applyDynamicLanguage();
    fitViewfinder();
    drawPreview();
    updateSecretUI();
    renderGeoUi();
    if (state.sound) ensureIntroAudio(lang);   // v12 — 표지가 닫히기 전에 오프닝 음성을 미리 불러 둔다
    showSplash(true);   // v11 앱 실행 표지 — v9 타이포 복원

    // 2단계: GPS 정밀 판별 (허용돼 있으면 팝업 없이, prompt면 첫 진입 1회만 시도)
    if (geo.mode === 'auto') geoAskAndLocate();

    allSamplesReady().then(() => { if (!state.live) drawPreview(); });

    if (document.fonts && document.fonts.load) {
      try {
        document.fonts.load('700 48px Gaegu', '가나다라마바사 2026 겨울 Winter Memories 冬の思い出');
        Promise.all([
          document.fonts.load('800 48px "Nanum Myeongjo"', '추억일보 드디어 해냈다 겨울의 기적 DAILY RETRO WHAT A DAY 思い出日報 冬の奇跡'),
          document.fonts.load('700 48px "Nanum Myeongjo"', '1986년 12월 19일 특종 단독 昭和61年 独占'),
          document.fonts.load('400 24px "Nanum Myeongjo"', '어느덧 한 해가 저물어 간다 The year is quietly 気がつけば'),
        ]).then(() => { if (!state.live) schedulePreview(); }).catch(() => {});
      } catch (e) { /* 무시 */ }
    }

    window.addEventListener('resize', () => { fitViewfinder(); clampZoomPan(); applyZoomTransform(); if (state.live) updateLiveLook(true); else schedulePreview(); });
    window.addEventListener('orientationchange', () => { setTimeout(() => { fitViewfinder(); clampZoomPan(); applyZoomTransform(); if (state.live) updateLiveLook(true); }, 250); });

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => {});
      });
    }

    // test/debug surface (read-only)
    window.__RETROON__ = {
      geo: () => ({ region: geo.region, src: geo.src, mode: geo.mode, locating: geo.locating, lastErr: geo.lastErr, lang }),
      geoRegionFromCoords,
      state: () => ({ live: state.live, facing: state.facing, compare: state.compare, source: state.source.kind, filter: state.filterId, art: state.art, ratio: state.ratio, previewW: preview.width, previewH: preview.height,
        liveMs: +liveFrameMs.toFixed(3), liveFrames: liveFrameCount, liveScale: liveScale(), liveFps: +liveFps.toFixed(1),
        liveFilterCss: liveLookInfo.css || 'none', videoFilter: video ? (video.style.filter || 'none') : 'none',
        videoComputedFilter: video ? getComputedStyle(video).filter : 'none',
        videoTransform: video ? (video.style.transform || '') : '', videoMirror: video ? video.dataset.mirror === '1' : false,
        liveLookSeq: liveLookSeq, liveOverlayKey: liveOverlayKey, liveOverlayRedraws: liveOverlayRedraws,
        liveOverlayW: liveOverlay ? liveOverlay.width : 0, liveOverlayH: liveOverlay ? liveOverlay.height : 0,
        liveOverlayArt: liveOverlay ? (liveOverlay.dataset.art || 'none') : 'none',
        crisp: pipe ? +(+pipe.crisp || 0).toFixed(3) : 0, denoise: pipe ? +(+(pipe.denoise || 0)).toFixed(3) : 0, lumaGain: pipe ? +(+(pipe.lumaGain || 0)).toFixed(3) : 0,
        fullscreen: document.body.classList.contains('is-live-fullscreen'),
        sourceDims: state.source.kind === 'captured' ? [state.source.canvas.width, state.source.canvas.height] : (state.source.kind === 'album' ? [state.source.w, state.source.h] : null),
        raw: !!(pipe && pipe.raw), fx: Object.assign({}, state.fx), grade: Object.assign({}, state.grade), stamp: state.stamp, logo: state.wm.logoOn }),
      secret: () => ({ enabled: secret.enabled, unlocked: secret.unlocked, hasPin: !!secretLoadMeta(), count: secret.items.length }),
      pro: () => (window.RetroPro ? { ready: window.RetroPro.ready, freeLimit: window.RetroPro.secretFreeLimit, secretCount: window.RetroPro.state.secretCount, canSaveSecret: window.RetroPro.canSaveSecret(), isPro: window.RetroPro.isPro(), checkout: window.RetroPro.requestCheckout('monthly') } : null),
      ai: () => (window.RetroAIStudio ? {
        ready: window.RetroAIStudio.ready, apiConnected: window.RetroAIStudio.apiConnected, mode: window.RetroAIStudio.mode,
        version: window.RetroAIStudio.version, items: window.RetroAIStudio.items.map((x) => x.id),
        stillcutPresets: window.RetroAIStudio.stillcutPresets, relightPresets: window.RetroAIStudio.relightPresets,
        open: !!(aiDetailItem), tool: aiW.tool, busy: aiW.busy, hasResult: !!aiW.result,
        baseDims: aiW.base ? [aiW.base.width, aiW.base.height] : null, resultDims: aiW.result ? [aiW.result.width, aiW.result.height] : null,
        resultMeta: aiW.resultMeta, compare: +aiW.compare.toFixed(3), brush: aiW.brush, strokes: aiW.strokes.length,
        preset: aiW.preset, ranPreset: aiW.ranPreset,
        relight: { preset: aiW.rpreset, intensity: aiW.intensity, x: +aiW.lx.toFixed(3), y: +aiW.ly.toFixed(3) }
      } : null),
    };
  }

  init();
})();
