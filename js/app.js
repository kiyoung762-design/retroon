/* 레트로ON — 90년대 올드폰·필름 감성 카메라
   모든 사진 처리는 이 브라우저 안(Canvas)에서만 이루어지고 서버로 보내지 않는다. */
(() => {
  'use strict';

  /* ════════════════════════════ 상수 ════════════════════════════ */
  const SAMPLES = [
    { id: 'latte',  name: '카페 라떼', src: 'assets/samples/cafe-latte.jpg',  alt: '햇살 드는 창가 카페의 라떼와 필름카메라' },
    { id: 'seoul',  name: '서울 야경', src: 'assets/samples/seoul-night.jpg', alt: '비 내리는 서울 골목의 밤 풍경' },
    { id: 'sunset', name: '바다 노을', src: 'assets/samples/sunset-beach.jpg', alt: '노을 지는 바닷가' },
    { id: 'daily',  name: '햇살 산책', src: 'assets/samples/daily-walk.jpg',    alt: '햇살 좋은 골목을 걷는 사람' },
  ];

  /* 타임머신 — 그 시절 교복·옛날 버스 창가·다방 화보 6장 (모두 오리지널 생성 이미지) */
  const TM_SCENES = [
    { id: 'uniform_70s_m', name: '70s 남자 교복', src: 'assets/timemachine/uniform_70s_m.jpg', alt: '1970년대 남자 검은 교복 차림의 청년' },
    { id: 'uniform_70s_f', name: '70s 여자 교복', src: 'assets/timemachine/uniform_70s_f.jpg', alt: '1970년대 여자 교복 차림의 청춘' },
    { id: 'uniform_90s_m', name: '90s 남자 교복', src: 'assets/timemachine/uniform_90s_m.jpg', alt: '1990년대 남자 교복 차림의 학생' },
    { id: 'uniform_90s_f', name: '90s 여자 교복', src: 'assets/timemachine/uniform_90s_f.jpg', alt: '1990년대 여자 교복 차림의 학생' },
    { id: 'bus_80s_window', name: '80s 시내버스', src: 'assets/timemachine/bus_80s_window.jpg', alt: '1980년대 시내버스 창가에 앉은 청년' },
    { id: 'dabang_90s', name: '90s 다방 창가', src: 'assets/timemachine/dabang_90s.jpg', alt: '1990년대 다방 창가에 앉은 여성' },
  ];
  /* 각 장면 얼굴 타원 — 864×1152 원본에서 검출한 얼굴 중심(cx·cy)과 반지름(rx·ry), 이미지 너비/높이 기준 정규화 */
  const FACE_ANCHORS = {
    uniform_70s_m:  { cx: 0.4988, cy: 0.2957, rx: 0.1427, ry: 0.1423 },
    uniform_70s_f:  { cx: 0.4999, cy: 0.3058, rx: 0.1445, ry: 0.1453 },
    uniform_90s_m:  { cx: 0.4993, cy: 0.3407, rx: 0.1112, ry: 0.1206 },
    uniform_90s_f:  { cx: 0.5059, cy: 0.3612, rx: 0.1162, ry: 0.1201 },
    bus_80s_window: { cx: 0.5100, cy: 0.4455, rx: 0.1039, ry: 0.1136 },
    dabang_90s:     { cx: 0.5146, cy: 0.3790, rx: 0.1130, ry: 0.1180 },
  };

  /* 필름 10종 — 모두 오리지널 네이밍. g: 컬러 그레이드, fx: 기본 효과값 */
  const FILTERS = [
    {
      id: 'd98', name: '98 디카', pro: false,
      sw: ['#dbe6c8', '#c9b278', '#3d4a39'],
      g: { sat: 0.94, exp: 0.1, con: -14, temp: 9, tint: 8, fade: 20, gam: [1.07, 1.1, 1.0], gain: [1.0, 1.0, 0.98], sh: [-0.3, 0.72, 0.5], hi: [0.55, 0.22, 0.0], mat: [1.02, 0.04, 0, 0.02, 1.0, 0.02, 0, 0.04, 0.95] },
      fx: { grain: 44, leak: 'none', vignette: 30, bloom: 26 },
    },
    {
      id: 'seoul', name: '서울 필름', pro: false,
      sw: ['#f2b45f', '#3f7f86', '#12242a'],
      g: { sat: 1.04, exp: 0.0, con: 16, temp: 4, tint: -4, fade: 10, gam: [1.03, 1.02, 1.03], gain: [1.0, 0.99, 1.0], sh: [-0.55, 0.55, 1.0], hi: [1.0, 0.42, -0.35], mat: null },
      fx: { grain: 34, leak: 'none', vignette: 24, bloom: 18 },
    },
    {
      id: 'dispo800', name: '일회용 800', pro: false,
      sw: ['#fff0d2', '#dc8a5c', '#1f1b24'],
      g: { sat: 1.18, exp: 0.14, con: 24, temp: -2, tint: -2, fade: 5, gam: [1.02, 1.0, 1.02], gain: [1.02, 1.0, 1.02], sh: [-0.1, 0.05, 0.45], hi: [0.55, 0.4, 0.35], mat: null },
      fx: { grain: 58, leak: 'none', vignette: 44, bloom: 14 },
    },
    {
      id: 'cafe400', name: '카페 400', pro: false,
      sw: ['#f8dcab', '#c88f5d', '#402b1f'],
      g: { sat: 0.86, exp: 0.16, con: -8, temp: 22, tint: 4, fade: 17, gam: [1.06, 1.03, 0.94], gain: [1.0, 0.99, 0.95], sh: [0.45, 0.3, 0.05], hi: [0.95, 0.62, 0.2], mat: null },
      fx: { grain: 30, leak: 'none', vignette: 16, bloom: 32 },
    },
    {
      id: 'bw400', name: '흑백 400', pro: false,
      sw: ['#ececec', '#8a8a8a', '#121212'],
      g: { sat: 0, exp: -0.02, con: 34, temp: 0, tint: 0, fade: 5, gam: [1.0, 1.0, 1.0], gain: [1.0, 1.0, 1.0], sh: [-0.1, 0.0, 0.2], hi: [0.2, 0.2, 0.25], mat: null },
      fx: { grain: 56, leak: 'none', vignette: 32, bloom: 8 },
    },
    {
      id: 'cream', name: '크림 웨딩', pro: true,
      sw: ['#fff7ec', '#f4cbc4', '#a89390'],
      g: { sat: 0.82, exp: 0.42, con: -12, temp: 10, tint: -4, fade: 26, gam: [1.13, 1.09, 1.07], gain: [1.03, 1.0, 0.98], sh: [0.5, 0.3, 0.6], hi: [0.55, 0.45, 0.45], mat: null },
      fx: { grain: 20, leak: 'none', vignette: 8, bloom: 52 },
    },
    {
      id: 'hongdae', name: '홍대 밤', pro: true,
      sw: ['#ff5fb6', '#5b4bff', '#0d0b28'],
      g: { sat: 1.26, exp: -0.18, con: 30, temp: -24, tint: -6, fade: 0, gam: [0.96, 0.98, 1.12], gain: [0.98, 0.96, 1.06], sh: [-0.7, 0.05, 1.0], hi: [1.0, 0.15, 0.95], mat: null },
      fx: { grain: 42, leak: 'none', vignette: 44, bloom: 36 },
    },
    {
      id: 'summer', name: '여름 바닷가', pro: true,
      sw: ['#c4f4ec', '#22bcc8', '#075c7c'],
      g: { sat: 1.3, exp: 0.3, con: 12, temp: 4, tint: 10, fade: 4, gam: [1.02, 1.09, 1.09], gain: [0.98, 1.01, 1.04], sh: [-0.55, 0.9, 0.95], hi: [0.75, 0.7, 0.15], mat: null },
      fx: { grain: 28, leak: 'none', vignette: 14, bloom: 26 },
    },
    {
      id: 'europe', name: '유럽 200', pro: true,
      sw: ['#ebdcae', '#8e9c62', '#35321f'],
      g: { sat: 0.92, exp: 0.06, con: 4, temp: 14, tint: 8, fade: 18, gam: [1.04, 1.05, 0.94], gain: [1.0, 1.0, 0.93], sh: [-0.25, 0.55, 0.05], hi: [0.75, 0.52, 0.12], mat: null },
      fx: { grain: 36, leak: 'none', vignette: 24, bloom: 14 },
    },
    {
      id: 'sunset160', name: '노을 160', pro: true,
      sw: ['#ffd57e', '#ff7a2f', '#5c1e30'],
      g: { sat: 1.22, exp: 0.1, con: 14, temp: 36, tint: -2, fade: 10, gam: [1.09, 0.98, 0.9], gain: [1.05, 0.98, 0.9], sh: [0.65, -0.05, 0.45], hi: [1.0, 0.55, 0.0], mat: null },
      fx: { grain: 38, leak: 'none', vignette: 30, bloom: 56 },
    },
  ];

  const SPECIAL_FRAMES = { newspaper: true, bromide: true, magazine: true, cassette: true, cinema: true, cd: true };
  const BASE_DIMS = { '3:4': [1080, 1440], '1:1': [1080, 1080], '9:16': [1080, 1920], 'polaroid': [1200, 1400], 'newspaper': [1080, 1440], 'bromide': [1080, 1440], 'magazine': [1080, 1440], 'cassette': [1080, 1440], 'cinema': [1080, 1440], 'cd': [1080, 1080], 'timemachine': [1080, 1440] };
  const POL_MARGIN = 60;   // 폴라로이드 여백(1080 기준)
  const POL_PHOTO = 1080;
  const PREVIEW_SCALE = 0.5;
  const LIVE_SCALE = 0.34;
  const MAX_ROLL = 24;
  const LS_PREFS = 'retroon_prefs_v1';
  const LS_TASTE = 'retroon_pro_taste_v1';
  const LEAK_LABEL = { none: '없음', left: '왼쪽', right: '오른쪽', random: '랜덤' };
  const STAMP_LABEL = { '98': "'98 12 19", '26': "'26 12 19", today: '오늘 날짜', off: '끄기' };

  /* ════════════════════════════ 상태 ════════════════════════════ */
  const state = {
    filterId: 'd98',
    fx: { grain: 44, leak: 'none', vignette: 30, bloom: 26 },
    leakSide: 'none',
    grade: { exposure: 0, contrast: 0, saturation: 0, temperature: 0, youth: 0 },
    tm: { scene: 'uniform_70s_m', size: 100, x: 0, y: 0, opacity: 100 },
    stamp: '98',
    ratio: '3:4',
    memo: '',
    format: 'jpg',
    sound: true,
    source: { kind: 'sample', index: 0 },
    compare: false,
    live: false,
    facing: 'environment',
    frameTab: 'basic',
    news: { decade: '1980', print: 'mono', masthead: '추억일보', headline: '드디어 해냈다!', sub: '화제의 주인공 등장', caption: '오늘의 주인공, 카메라 앞에 서다' },
    bromide: { style: 'teen', title: '오늘의 주인공', sub: 'SPECIAL ISSUE' },
    magazine: { style: 'fashion', masthead: 'RETRO', title: '올해의 인물' },
    cassette: { style: 'gayo', title: '우리의 겨울', artist: '오늘의 주인공' },
    cinema: { title: '겨울의 기적', cast: '주연 오늘의 주인공', copy: '웃음과 감동의 초대작!' },
    cd: { title: '겨울 믹스테이프', line: '2026.12 · 나만의 선곡' },
    collage: { layout: 'full', gap: 8, color: '#FFFFFF', borderName: '화이트', radius: 8, custom: {} },
  };

  let pipe = null;
  let proTasteUsed = false;

  /* ════════════════════════════ DOM ════════════════════════════ */
  const $ = (id) => document.getElementById(id);
  const app = $('app');
  const preview = $('preview');
  const stage = $('stage');
  const vf = $('vf');
  const sourceBtn = $('sourceBtn');
  const sourceLabel = $('sourceLabel');
  const sampleDots = $('sampleDots');
  const liveBadge = $('liveBadge');
  const liveClose = $('liveClose');
  const compareBtn = $('compareBtn');
  const compareLabel = $('compareLabel');
  const flashEl = $('flash');
  const filterStrip = $('filterStrip');
  const formatBtn = $('formatBtn');
  const soundBtn = $('soundBtn');
  const rollBtn = $('rollBtn');
  const rollCount = $('rollCount');
  const albumBtn = $('albumBtn');
  const fileInput = $('fileInput');
  const shutterBtn = $('shutterBtn');
  const shutterInner = $('shutterInner');
  const shutterLabel = $('shutterLabel');
  const cameraBtn = $('cameraBtn');
  const cameraBtnLabel = $('cameraBtnLabel');
  const video = $('video');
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
  const vignetteRange = $('vignetteRange'), vignetteVal = $('vignetteVal');
  const bloomRange = $('bloomRange'), bloomVal = $('bloomVal');
  const leakSeg = $('leakSeg'), leakVal = $('leakVal');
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
  const tmGrid = $('tmGrid');
  const tmFaceBtn = $('tmFaceBtn'), tmFaceStatus = $('tmFaceStatus');
  const tmSizeRange = $('tmSizeRange'), tmSizeVal = $('tmSizeVal');
  const tmXRange = $('tmXRange'), tmXVal = $('tmXVal');
  const tmYRange = $('tmYRange'), tmYVal = $('tmYVal');
  const tmOpRange = $('tmOpRange'), tmOpVal = $('tmOpVal');
  const tmReset = $('tmReset');
  const collageGrid = $('collageGrid'), collageName = $('collageName');
  const gapRange = $('gapRange'), gapVal = $('gapVal');
  const radiusRange = $('radiusRange'), radiusVal = $('radiusVal');
  const borderSwatches = $('borderSwatches'), borderColorVal = $('borderColorVal');
  const collageInput = $('collageInput');

  const eraserToolBtn = $('eraserToolBtn');
  const eraserSheet = $('eraserSheet');
  const eraserClose = $('eraserClose');
  const eraseCloseBtn = $('eraseCloseBtn');
  const brushRange = $('brushRange'), brushVal = $('brushVal');
  const eraseUndo = $('eraseUndo'), eraseReset = $('eraseReset'), eraseApply = $('eraseApply');

  const proBackdrop = $('proBackdrop');
  const proClose = $('proClose');
  const proLater = $('proLater');
  const proList = $('proList');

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

  /* ════════════════════════════ 작은 유틸 ════════════════════════════ */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pad2 = (n) => String(n).padStart(2, '0');
  function currentFilter() { return FILTERS.find((f) => f.id === state.filterId) || FILTERS[0]; }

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
    flashEl.classList.remove('go');
    void flashEl.offsetWidth;
    flashEl.classList.add('go');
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
        if (p.ratio && BASE_DIMS[p.ratio]) state.ratio = p.ratio;
        if (typeof p.memo === 'string') state.memo = p.memo.slice(0, 24);
        if (p.news && typeof p.news === 'object') Object.assign(state.news, sanitizeTexts(p.news, { decade: ['1970', '1980', '1990'], print: ['mono', 'color'] }));
        if (p.bromide && typeof p.bromide === 'object') Object.assign(state.bromide, sanitizeTexts(p.bromide, { style: ['teen', 'cinema', 'idol'] }));
        if (p.magazine && typeof p.magazine === 'object') Object.assign(state.magazine, sanitizeTexts(p.magazine, { style: ['fashion', 'interview', 'cinema'] }));
        if (p.cassette && typeof p.cassette === 'object') Object.assign(state.cassette, sanitizeTexts(p.cassette, { style: ['gayo', 'drive', 'indie'] }));
        if (p.cinema && typeof p.cinema === 'object') Object.assign(state.cinema, sanitizeTexts(p.cinema, {}));
        if (p.cd && typeof p.cd === 'object') Object.assign(state.cd, sanitizeTexts(p.cd, {}));
      }
      proTasteUsed = localStorage.getItem(LS_TASTE) === '1';
    } catch (e) { /* 저장된 설정이 없거나 막혀 있으면 기본값 */ }
  }
  function savePrefs() {
    try {
      localStorage.setItem(LS_PREFS, JSON.stringify({ format: state.format, sound: state.sound, stamp: state.stamp, ratio: state.ratio, memo: state.memo,
        news: state.news, bromide: state.bromide, magazine: state.magazine, cassette: state.cassette, cinema: state.cinema, cd: state.cd }));
    } catch (e) { /* 무시 */ }
  }
  function setTasteUsed(v) {
    proTasteUsed = !!v;
    try { if (v) localStorage.setItem(LS_TASTE, '1'); else localStorage.removeItem(LS_TASTE); } catch (e) { /* 무시 */ }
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

  function buildPipeline() {
    const f = currentFilter();
    const g = f.g || {};
    const adj = state.grade;
    const fx = state.fx;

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

    pipe = {
      m: M, luts,
      grain: clamp(fx.grain, 0, 100),
      vignette: clamp(fx.vignette, 0, 100),
      bloom: clamp(fx.bloom, 0, 100),
      leakSide: state.leakSide,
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

  /* 0% = 원본 그대로 · 값이 올라갈수록 피부결 스무딩(에지 보존) → 화사한 톤업 → 생기 글로우 → 미세 윤곽 */
  function applyYouth(ctx2d, w, h) {
    const t = clamp((state.grade.youth || 0) / 100, 0, 1);
    if (t <= 0.001) return;
    const img = ctx2d.getImageData(0, 0, w, h);
    const d = img.data;
    const n = w * h;
    const pR = new Float32Array(n), pG = new Float32Array(n), pB = new Float32Array(n);
    for (let i = 0, j = 0; j < n; i += 4, j++) { pR[j] = d[i]; pG[j] = d[i + 1]; pB[j] = d[i + 2]; }
    const tmp = new Float32Array(n);
    const blur2 = (p, r) => {
      const a = new Float32Array(n), b = new Float32Array(n);
      boxBlurPlane(p, w, h, r, tmp, a);
      boxBlurPlane(a, w, h, r, tmp, b);
      return b;
    };
    const rSoft = Math.max(1, Math.round(Math.min(w, h) * 0.008));
    const sR = blur2(pR, rSoft), sG = blur2(pG, rSoft), sB = blur2(pB, rSoft);

    // 1) 에지 보존 피부결 스무딩 — 윤곽(눈·머리카락·배경 경계)은 거의 건드리지 않음
    const wR = new Float32Array(n), wG = new Float32Array(n), wB = new Float32Array(n);
    const sharpW = new Float32Array(n);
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
      const f = blur2(src, 1);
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
      // 4) 은은한 생기 글로우 (밝은 부분이 부드럽게 번지는 스크린 블렌드)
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
    if (!state.live && eraser.edited && eraser.editedCv && eraser.ew && eraser.eh) {
      return { el: eraser.editedCv, w: eraser.ew, h: eraser.eh, mirror: false };
    }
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
      const img = s.img;
      if (img && img.naturalWidth) return { el: img, w: img.naturalWidth, h: img.naturalHeight, mirror: false };
      return null;
    }
    if (s.kind === 'captured' && s.canvas) {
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
  function drawBloom(ctx2d, work, L) {
    const alpha = pipe.bloom / 100;
    if (alpha <= 0.001) return;
    const g = ensureCanvas(glowCv, L.pw, L.ph);
    const gx = g.getContext('2d');
    gx.setTransform(1, 0, 0, 1, 0, 0);
    gx.globalCompositeOperation = 'source-over';
    gx.globalAlpha = 1;
    gx.clearRect(0, 0, L.pw, L.ph);
    const blurPx = Math.max(1.5, L.pw * 0.016);
    if (typeof gx.filter === 'string') {
      gx.filter = `blur(${blurPx}px) brightness(1.22) contrast(1.5) saturate(1.15)`;
      gx.drawImage(work, 0, 0);
      gx.filter = 'none';
    } else {
      // canvas filter 미지원 브라우저: 축소→확대로 부드러운 블러
      const sw = Math.max(8, Math.round(L.pw / 18)), sh = Math.max(8, Math.round(L.ph / 18));
      const small = ensureCanvas(tmpCv, sw, sh);
      const sx = small.getContext('2d');
      sx.clearRect(0, 0, sw, sh);
      sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = 'high';
      sx.drawImage(work, 0, 0, sw, sh);
      // 하이라이트 강조: 작은 이미지를 두 번 그려 밝은 부분을 살림
      gx.imageSmoothingEnabled = true; gx.imageSmoothingQuality = 'high';
      gx.drawImage(small, 0, 0, L.pw, L.ph);
      gx.globalCompositeOperation = 'lighter';
      gx.globalAlpha = 0.32;
      gx.drawImage(small, 0, 0, L.pw, L.ph);
      gx.globalCompositeOperation = 'source-over';
      gx.globalAlpha = 1;
    }
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(L.px, L.py, L.pw, L.ph);
    ctx2d.clip();
    ctx2d.globalCompositeOperation = 'screen';
    ctx2d.globalAlpha = alpha * 0.92;
    ctx2d.drawImage(g, L.px, L.py);
    ctx2d.restore();
  }

  function drawLeak(ctx2d, L) {
    const side = pipe.leakSide;
    if (!side || side === 'none') return;
    const x = L.px, y = L.py, W = L.pw, H = L.ph;
    const left = side === 'left';
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(x, y, W, H);
    ctx2d.clip();
    ctx2d.globalCompositeOperation = 'screen';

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

  function drawGrain(ctx2d, L) {
    const a = pipe.grain / 100;
    if (a <= 0.001) return;
    const pat = ctx2d.createPattern(noiseTiles[noiseIdx % noiseTiles.length], 'repeat');
    if (!pat) return;
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(L.px, L.py, L.pw, L.ph);
    ctx2d.clip();
    // 캔버스 픽셀 기준 1:1 그레인 → 미리보기와 저장본의 입자 비율이 같다
    const ox = (noiseIdx * 37) % 192, oy = (noiseIdx * 59) % 192;
    ctx2d.translate(L.px - ox, L.py - oy);
    ctx2d.globalCompositeOperation = 'overlay';
    ctx2d.globalAlpha = a * 0.7;
    ctx2d.fillStyle = pat;
    ctx2d.fillRect(0, 0, L.pw + 192, L.ph + 192);
    ctx2d.restore();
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
      ctx.fillText('사진을 불러오는 중…', x + w / 2, y + h / 2);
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
  const NEWS_DECADES = {
    '1970': {
      label: '1970년대', date: '1972년 7월 4일 (화)', price: '값 50원', badge: '특종',
      paper: '#d3ba82', paper2: '#c8b078', paperLight: '#e0d0a4', ink: '#2a2116', accent: '#93301d',
      mastSize: 138, headMax: 72, subSize: 31, photoH: 496, cols: 3, halftoneCell: 6.4,
      photoPaper: [226, 207, 164], photoInk: [38, 31, 22], photoContrast: 1.22, photoBright: -0.02,
      grain: 0.26, stains: 0.12, fold: 0.95, aging: 1.05, boxed: false, accentBar: false, lead: '【추억 특종】',
    },
    '1980': {
      label: '1980년대', date: '1986년 12월 19일 (금)', price: '값 100원', badge: '단독',
      paper: '#e2d6b6', paper2: '#d8caa4', paperLight: '#ece2c8', ink: '#2c261c', accent: '#9a3b22',
      mastSize: 126, headMax: 66, subSize: 29, photoH: 474, cols: 3, halftoneCell: 5.2,
      photoPaper: [236, 227, 204], photoInk: [40, 34, 27], photoContrast: 1.16, photoBright: -0.01,
      grain: 0.19, stains: 0.085, fold: 0.7, aging: 0.85, boxed: true, accentBar: false, lead: '【본보 단독】',
    },
    '1990': {
      label: '1990년대', date: '1993년 10월 12일 (화)', price: '값 200원', badge: '화제',
      paper: '#ebe9e2', paper2: '#e2dfd6', paperLight: '#f2f0ea', ink: '#23252b', accent: '#e0591c',
      mastSize: 116, headMax: 62, subSize: 27, photoH: 460, cols: 3, halftoneCell: 4.4,
      photoPaper: [244, 242, 236], photoInk: [36, 37, 44], photoContrast: 1.12, photoBright: 0.0,
      grain: 0.12, stains: 0.045, fold: 0.45, aging: 0.55, boxed: false, accentBar: true, lead: '【오늘의 화제】',
    },
  };

  function drawHalftonePhoto(ctx, x, y, w, h, src, cfg, s) {
    if (!src) {
      ctx.save();
      ctx.fillStyle = rgba(cfg.paperLight, 0.9); ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = rgba(cfg.ink, 0.5); ctx.lineWidth = Math.max(1, 1.5 * s); ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = rgba(cfg.ink, 0.5); ctx.font = serifFont(700, 22 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('사진을 불러오는 중…', x + w / 2, y + h / 2);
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
    const color = state.news.print === 'color';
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
    ctx.textAlign = 'left'; ctx.fillText(cfg.date, M, 116 * s);
    ctx.textAlign = 'center'; ctx.fillText('제 1 면', W / 2, 116 * s);
    ctx.textAlign = 'right'; ctx.fillText(cfg.price, W - M, 116 * s);
    ctx.fillRect(M, 130 * s, cw, 2.4 * s);
    ctx.fillRect(M, 136 * s, cw, 1 * s);

    const mast = (N.masthead || '').trim() || '추억일보';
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
    if (cfg.accentBar) {
      ctx.fillStyle = cfg.accent; roundRect(ctx, M, kickY, 84 * s, 30 * s, 4 * s); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = sansFont(800, 17 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(cfg.badge, M + 42 * s, kickY + 16 * s);
    } else {
      ctx.fillStyle = cfg.ink; ctx.fillRect(M, kickY, 78 * s, 30 * s);
      ctx.fillStyle = cfg.paperLight; ctx.font = serifFont(800, 18 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(cfg.badge, M + 39 * s, kickY + 16 * s);
    }
    ctx.fillStyle = cfg.ink; ctx.globalAlpha = 0.5;
    ctx.fillRect(M + 90 * s, kickY + 14.5 * s, cw - 90 * s, 1.2 * s);
    ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';

    // 대제목
    const head = (N.headline || '').trim() || '오늘의 1면';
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
    const leadText = cfg.lead + ' ' + (N.sub || '') + '. ' + (N.headline || '') + ' 소식이 전해지자 동네 곳곳에서는 벌써 웃음꽃이 피어났다. ';
    const pool = [leadText].concat(NEWS_FILLER);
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
      label: '청춘 아이돌', bg1: '#fff6e8', bg2: '#ffe4d3', bg3: '#ffd8c0', ink: '#2b2a55', accent: '#ff6b4a', cream: '#ffffff', mint: '#6fd6c4',
      titleMain: '#2b2a55', titleStroke: '#ffffff', titleShadow: '#ff8a5c', subStyle: 'band', subBg: '#ff6b4a', subInk: '#ffffff', tape: 'rgba(255,236,180,0.62)',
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
    } else {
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
    const rot = style === 'teen' ? -0.03 : style === 'idol' ? 0.026 : 0;
    const cxP = W / 2, cyP = 640 * s;
    const ow = 860 * s, oh = 920 * s;
    ctx.save();
    ctx.translate(cxP, cyP); ctx.rotate(rot);
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 34 * s; ctx.shadowOffsetY = 16 * s;
    ctx.fillStyle = '#fbf8f1'; ctx.fillRect(-ow / 2, -oh / 2, ow, oh);
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    const ipx = -ow / 2 + 24 * s, ipy = -oh / 2 + 24 * s, ipw = ow - 48 * s, iph = oh - 48 * s;
    ctx.save(); ctx.beginPath(); ctx.rect(ipx, ipy, ipw, iph); ctx.clip();
    drawGradedPhoto(ctx, ipx, ipy, ipw, iph, src, 0.4);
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
    } else {
      drawStar(ctx, 120 * s, 1130 * s, 16 * s, cfg.accent, 4);
      drawStar(ctx, W - 120 * s, 1130 * s, 16 * s, cfg.accent, 4);
    }

    // 하단 대제목
    const title = (B.title || '').trim() || '오늘의 주인공';
    const tf = (sz) => style === 'cinema' ? serifFont(800, sz) : sansFont(900, sz);
    const ts = fitOneLine(ctx, title, W - 150 * s, 156 * s, 56 * s, tf);
    ctx.font = tf(ts);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const titleY = 1284 * s;
    // 그림자
    ctx.fillStyle = cfg.titleShadow;
    ctx.fillText(title, W / 2 + 6 * s, titleY + 8 * s);
    if (style !== 'cinema') {
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, 10 * s); ctx.strokeStyle = cfg.titleStroke;
      ctx.strokeText(title, W / 2, titleY);
    } else {
      ctx.shadowColor = 'rgba(216,174,85,0.55)'; ctx.shadowBlur = 14 * s;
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
    }
    ctx.fillStyle = rgba(style === 'cinema' ? '#f4e3b2' : (style === 'idol' ? '#2b2a55' : '#fff4d6'), 0.85);
    ctx.font = sansFont(700, 22 * s);
    drawTracked(ctx, '· 1996 · RETRO POSTER ·', W / 2, 1368 * s, 4 * s, 'center');

    // 접힌 십자 자국 · 인쇄 질감
    drawFold(ctx, W, H, s, 0.36);
    drawPaperTexture(ctx, L, 8, 0.1, 0.025);
    drawEdgeAging(ctx, L, 0.4, '60,40,20');
  }

  /* ════════════════════════════ 잡지 표지 ════════════════════════════ */
  const MAG_STYLES = {
    fashion: {
      label: '패션 모던', bg: '#f7f5f0', ink: '#111114', sub: '#5c5c63', accent: '#e03a2f', rule: 'rgba(17,17,20,0.85)',
      mastFont: 'sans', titleCol: '#ffffff', scrim: 'rgba(0,0,0,', teasers: ['새로운 계절을 입다', '스타일의 모든 것'], tagline: 'STYLE & CULTURE', photoRadius: 4, frame: 'line',
    },
    interview: {
      label: '인물 인터뷰', bg: '#f3e4c8', ink: '#3b2414', sub: '#7b5a3c', accent: '#c4621d', rule: 'rgba(59,36,20,0.8)',
      mastFont: 'serif', titleCol: '#fff7e8', scrim: 'rgba(40,20,5,', teasers: ['가장 따뜻한 겨울 이야기', '그 사람의 하루를 들여다보다'], tagline: 'PEOPLE & STORY', photoRadius: 26, frame: 'cream',
    },
    cinema: {
      label: '시네마 북', bg: '#17171c', ink: '#e8c67a', sub: '#a9905a', accent: '#d9a441', rule: 'rgba(232,198,122,0.75)',
      mastFont: 'sans', titleCol: '#f6e7bc', scrim: 'rgba(8,8,12,', teasers: ['스크린 밖의 명장면', '이 달의 컬렉션'], tagline: 'CINEMA & BOOK', photoRadius: 6, frame: 'gold',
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
    const M = 56 * s;
    ctx.fillStyle = cfg.bg; ctx.fillRect(0, 0, W, H);

    // 상단 스트립
    ctx.fillStyle = cfg.sub; ctx.font = sansFont(700, 22 * s); ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left'; ctx.fillText('VOL.12 · 2026.12', M, 98 * s);
    ctx.textAlign = 'center'; ctx.fillText('SPECIAL EDITION', W / 2, 98 * s);
    ctx.textAlign = 'right'; ctx.fillText('5,000원', W - M, 98 * s);
    ctx.fillStyle = cfg.rule; ctx.fillRect(M, 116 * s, W - 2 * M, Math.max(1, 1.6 * s));

    // 마스트헤드
    const mast = (G.masthead || '').trim() || 'RETRO';
    const mastFontFn = (sz) => cfg.mastFont === 'serif' ? serifFont(800, sz) : sansFont(900, sz);
    const ms = fitOneLine(ctx, mast, W - 2 * M - 16 * s, 214 * s, 64 * s, mastFontFn);
    ctx.font = mastFontFn(ms);
    ctx.fillStyle = cfg.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const mastBase = 128 * s + ms * 0.88;
    ctx.shadowColor = rgba(cfg.ink, 0.16); ctx.shadowBlur = 1.2 * s;
    if (cfg.mastFont === 'sans') {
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

    // 커버 카피 (사진 아래쪽)
    const cx0 = px + 46 * s, cwW = pw - 92 * s;
    let cy = photoBottom - 42 * s;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = sansFont(600, 25 * s); ctx.fillStyle = 'rgba(255,255,255,0.94)';
    for (let i = cfg.teasers.length - 1; i >= 0; i--) {
      ctx.fillText('· ' + cfg.teasers[i], cx0, cy);
      cy -= 34 * s;
    }
    const title = (G.title || '').trim() || '올해의 인물';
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
    ctx.fillText('2026년 12월호', M + 4 * s, by);
    ctx.fillStyle = cfg.sub; ctx.font = sansFont(700, 20 * s);
    drawTracked(ctx, cfg.tagline, M + 4 * s, by + 36 * s, 3 * s, 'left');
    ctx.fillStyle = cfg.accent; ctx.fillRect(M + 4 * s, by + 56 * s, 120 * s, 5 * s);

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
  };

  function drawCassettePage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale;
    const cfg = CASSETTE_STYLES[state.cassette.style] || CASSETTE_STYLES.gayo;
    const C = state.cassette;

    // 1) 데스크 매트
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, cfg.desk1); g.addColorStop(1, cfg.desk2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const mg = ctx.createRadialGradient(W * 0.5, H * 0.42, 40 * s, W * 0.5, H * 0.5, W * 0.85);
    mg.addColorStop(0, cfg.deskGlow); mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg; ctx.fillRect(0, 0, W, H);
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
    const album = (C.title || '').trim() || '우리의 겨울';
    const artist = (C.artist || '').trim() || '오늘의 주인공';
    const ts = fitOneLine(ctx, album, pw - 76 * s, 64 * s, 30 * s, (sz) => sansFont(900, sz));
    ctx.font = sansFont(900, ts); ctx.fillStyle = cfg.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(album, px0 + 34 * s, pb + 120 * s);
    const as = fitOneLine(ctx, artist, pw - 76 * s, 28 * s, 16 * s, (sz) => sansFont(700, sz));
    ctx.font = sansFont(700, as); ctx.fillStyle = cfg.accent;
    ctx.fillText(artist, px0 + 36 * s, pb + 166 * s);

    // 7) 줄노트 트랙리스트
    const lineX = px0 + 34 * s, lineW = pw - 68 * s;
    const rows = [
      { t: 'SIDE A — TRACK LIST', head: true },
      { t: '01. ' + album },
      { t: '02. 그날의 기억' },
      { t: '03. 겨울 산책' },
      { t: '04. 안녕, 옛 친구' },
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
    ctx.strokeStyle = 'rgba(255,255,255,0.24)'; ctx.lineWidth = Math.max(1, 2 * s);
    roundRect(ctx, cx0 + 1 * s, cy0 + 1 * s, cw - 2 * s, ch - 2 * s, cr); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = Math.max(1, 3 * s);
    roundRect(ctx, cx0 + 5 * s, cy0 + 5 * s, cw - 10 * s, ch - 10 * s, cr - 4 * s); ctx.stroke();
    ctx.restore();

    drawPaperTexture(ctx, L, 7, 0.06, 0.02);
    drawEdgeAging(ctx, L, 0.45, '0,0,0');
  }

  /* ════════════════════════════ 극장 포스터 (70·80년대 전단지) ════════════════════════════ */
  function drawCinemaPosterPage(ctx, L, src) {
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
    const title = (C.title || '').trim() || '겨울의 기적';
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
    ctx.fillStyle = '#ffe9c8'; ctx.font = serifFont(800, 30 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('대개봉!', 0, 16 * s);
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
    badge('절찬 상영중!', px + 128 * s, py + 42 * s, -0.05, '#ffd23f', '#1c130c', '#1c130c');
    badge('총천연색!', px + pw - 130 * s, py + ph - 42 * s, 0.05, '#c3201a', '#ffe9c8', '#ffe9c8');

    // 주연 / 감독
    const cast = (C.cast || '').trim() || '주연 오늘의 주인공';
    const cs = fitOneLine(ctx, cast, W - 240 * s, 44 * s, 20 * s, (sz) => serifFont(800, sz));
    ctx.font = serifFont(800, cs); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#1c130c';
    ctx.fillText(cast, W / 2, 928 * s);
    ctx.fillStyle = 'rgba(255,210,63,0.85)'; ctx.fillRect(W / 2 - 260 * s, 938 * s, 520 * s, 6 * s);

    // 한 줄 카피
    const copy = (C.copy || '').trim() || '웃음과 감동의 초대작!';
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
    const info = '조조·학생할인 · 단체관람 환영 · 매일 3회 상영';
    const isz = fitOneLine(ctx, info, W - 200 * s, 27 * s, 14 * s, (sz) => serifFont(700, sz));
    ctx.font = serifFont(700, isz); ctx.fillStyle = '#ffd23f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(info, W / 2, 1108 * s);

    // 고전 크레딧 블록
    ctx.textBaseline = 'alphabetic';
    const credits = [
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
    ctx.fillText('※ 실제 인물·사건·극장과 관계없는 추억 전단지입니다', W / 2, 1366 * s);

    // 마감: 접힘 · 얼룩 · 잉크 번짐
    drawStains(ctx, L, 91, 3, 0.06);
    drawFold(ctx, W, H, s, 0.35);
    drawEdgeAging(ctx, L, 0.8, '120,85,40');
    drawInkSpecks(ctx, L, 12, 34, 'rgba(240,226,188,0.6)');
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

  function drawCdPage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale;
    const D = state.cd;
    // 1) 어두운 매트 테이블
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#23252d'); bg.addColorStop(0.5, '#16181f'); bg.addColorStop(1, '#0c0d12');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const halo = ctx.createRadialGradient(W / 2, H * 0.46, 30 * s, W / 2, H * 0.5, W * 0.75);
    halo.addColorStop(0, 'rgba(140,170,255,0.16)'); halo.addColorStop(0.6, 'rgba(255,140,190,0.06)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);
    drawPaperTexture(ctx, L, 4, 0.10, 0.03);

    // 2) 투명 CD 케이스 (사각 플라스틱)
    const jx = 62 * s, jy = 62 * s, jw = W - 124 * s, jh = H - 124 * s, jr = 30 * s;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 40 * s; ctx.shadowOffsetY = 20 * s;
    ctx.fillStyle = 'rgba(16,18,26,0.72)'; roundRect(ctx, jx, jy, jw, jh, jr); ctx.fill();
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
    ctx.fillStyle = '#c9ced8'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 은색 베이스 + 미세 반사 링
    const silver = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
    silver.addColorStop(0, '#f4f6fb'); silver.addColorStop(0.5, '#c8ccd6'); silver.addColorStop(1, '#9aa0ae');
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
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.94, 0, Math.PI * 2); ctx.arc(cx, cy, R * 0.25, 0, Math.PI * 2, true); ctx.clip('evenodd');
      ctx.drawImage(photoCv, cx - R, cy - R, R * 2, R * 2);
      // 은은한 웜 틴트로 CD 인쇄 느낌
      ctx.fillStyle = 'rgba(255,240,220,0.06)'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // 홀로그램/광택
    holoConic(ctx, cx, cy, R, 0.30);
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
    hub.addColorStop(0, '#f7f9fd'); hub.addColorStop(0.55, '#cdd2dc'); hub.addColorStop(1, '#8f95a3');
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
    const title = (D.title || '').trim() || '겨울 믹스테이프';
    const line = (D.line || '').trim() || '2026.12 · 나만의 선곡';
    const arcR = R * 0.80;
    const titleFont = (sz) => sansFont(800, sz);
    const tTrack = 9 * s;
    let tsz = 50 * s;
    ctx.font = titleFont(tsz);
    const maxAng = 2.2;
    while (arcTextAngular(title, ctx, arcR, tTrack) > maxAng && tsz > 22 * s) { tsz -= 2 * s; ctx.font = titleFont(tsz); }
    ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 10 * s; ctx.shadowOffsetY = 2 * s;
    ctx.fillStyle = '#ffffff';
    drawArcText(ctx, title, cx, cy, arcR, -Math.PI / 2, tTrack, 'top');
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

    const lineR = R * 0.83;
    const lTrack = 4 * s;
    let lsz = 30 * s;
    ctx.font = sansFont(700, lsz);
    while (arcTextAngular(line, ctx, lineR, lTrack) > 2.2 && lsz > 14 * s) { lsz -= 1 * s; ctx.font = sansFont(700, lsz); }
    ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 8 * s;
    drawArcText(ctx, line, cx, cy, lineR, Math.PI / 2, lTrack, 'bottom');
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';

    // 디스크 위 작은 별 장식
    drawStar(ctx, cx - R * 0.42, cy - R * 0.12, 9 * s, 'rgba(255,255,255,0.75)', 4);
    drawStar(ctx, cx + R * 0.42, cy - R * 0.12, 9 * s, 'rgba(255,255,255,0.75)', 4);

    // 5) 케이스 하단 스펙 표기
    const spec = 'COMPACT DISC · RECORDABLE · 700MB · 80min';
    const spsz = fitOneLine(ctx, spec, W - 220 * s, 24 * s, 12 * s, (sz) => sansFont(700, sz));
    ctx.font = sansFont(700, spsz); ctx.fillStyle = 'rgba(226,232,246,0.86)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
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

  /* ════════════════════════════ 간편 지우개 (로컬 인페인팅) ════════════════════════════ */
  const ERASER_MAX_UNDO = 10;
  const eraseMaskCv = $('eraseMask');
  const eraseMaskCtx = eraseMaskCv.getContext('2d');
  const eraser = {
    open: false,
    brush: 30,          // CSS px 반지름
    strokes: [],        // [{ pts:[{u,v}], ru }] — 원본 정규화 좌표
    drawing: null,
    pointerId: null,
    editedCv: null,
    ew: 0, eh: 0,
    undo: [],           // [{ x, y, img: ImageData }]
    edits: 0,
    edited: false,
  };
  let pendingCollageCell = -1;

  function baseEditDims(raw) {
    const k = Math.min(1, 1200 / Math.max(raw.w, raw.h));
    return { ew: Math.max(2, Math.round(raw.w * k)), eh: Math.max(2, Math.round(raw.h * k)) };
  }
  function ensureEditedFromRaw(raw, dims) {
    if (eraser.editedCv && eraser.ew === dims.ew && eraser.eh === dims.eh) return;
    eraser.editedCv = ensureCanvas(eraser.editedCv || makeCanvas(), dims.ew, dims.eh);
    eraser.ew = dims.ew; eraser.eh = dims.eh;
    const c = eraser.editedCv.getContext('2d', { willReadFrequently: true });
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, dims.ew, dims.eh);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(raw.el, 0, 0, raw.w, raw.h, 0, 0, dims.ew, dims.eh);
  }
  function srcToCanvasMapper() {
    const raw = getRawSource();
    if (!raw) return null;
    const L = layoutFor(state.ratio, PREVIEW_SCALE);
    const sc = Math.max(L.pw / raw.w, L.ph / raw.h);
    const cw = L.pw / sc, ch = L.ph / sc;
    const sx = (raw.w - cw) / 2, sy = (raw.h - ch) / 2;
    return {
      L, raw, sc, sx, sy,
      toCanvas(u, v) { return [L.px + (u * raw.w - sx) * sc, L.py + (v * raw.h - sy) * sc]; },
      rToCanvas(ru) { return ru * raw.w * sc; },
    };
  }
  function drawMaskOverlay() {
    const W = preview.width, H = preview.height;
    ensureCanvas(eraseMaskCv, W, H);
    eraseMaskCtx.setTransform(1, 0, 0, 1, 0, 0);
    eraseMaskCtx.clearRect(0, 0, W, H);
    if (!eraser.open) return;
    const mp = srcToCanvasMapper();
    if (!mp) return;
    const L = mp.L;
    eraseMaskCtx.save();
    eraseMaskCtx.beginPath();
    eraseMaskCtx.rect(L.px, L.py, L.pw, L.ph);
    eraseMaskCtx.clip();
    eraseMaskCtx.lineCap = 'round'; eraseMaskCtx.lineJoin = 'round';
    const drawStroke = (st, wMul, color) => {
      const wpx = Math.max(1, mp.rToCanvas(st.ru) * 2 * wMul);
      eraseMaskCtx.strokeStyle = color; eraseMaskCtx.fillStyle = color; eraseMaskCtx.lineWidth = wpx;
      const pts = st.pts;
      if (pts.length === 1) {
        const p0 = mp.toCanvas(pts[0].u, pts[0].v);
        eraseMaskCtx.beginPath(); eraseMaskCtx.arc(p0[0], p0[1], wpx / 2, 0, Math.PI * 2); eraseMaskCtx.fill();
        return;
      }
      eraseMaskCtx.beginPath();
      pts.forEach((p, i) => {
        const c = mp.toCanvas(p.u, p.v);
        if (i === 0) eraseMaskCtx.moveTo(c[0], c[1]); else eraseMaskCtx.lineTo(c[0], c[1]);
      });
      eraseMaskCtx.stroke();
    };
    for (const st of eraser.strokes) {
      drawStroke(st, 1, 'rgba(255,255,255,0.34)');
      drawStroke(st, 0.94, 'rgba(255,122,47,0.55)');
    }
    eraseMaskCtx.restore();
  }
  function eventToSource(e) {
    const mp = srcToCanvasMapper();
    if (!mp) return null;
    const rect = eraseMaskCv.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const cx = (e.clientX - rect.left) * (preview.width / rect.width);
    const cy = (e.clientY - rect.top) * (preview.height / rect.height);
    const L = mp.L;
    const wx = cx - L.px, wy = cy - L.py;
    const inPhoto = wx >= 0 && wy >= 0 && wx <= L.pw && wy <= L.ph;
    let u = (mp.sx + wx / mp.sc) / mp.raw.w;
    let v = (mp.sy + wy / mp.sc) / mp.raw.h;
    u = clamp(u, 0, 1); v = clamp(v, 0, 1);
    const cssToCanvas = preview.width / rect.width;
    const rCanvas = eraser.brush * cssToCanvas;
    const ru = (rCanvas / mp.sc) / mp.raw.w;
    return { u, v, ru, inPhoto };
  }
  eraseMaskCv.addEventListener('pointerdown', (e) => {
    if (!eraser.open) return;
    e.preventDefault();
    const p = eventToSource(e);
    if (!p || !p.inPhoto) return;
    try { eraseMaskCv.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    eraser.pointerId = e.pointerId;
    eraser.drawing = { pts: [{ u: p.u, v: p.v }], ru: p.ru };
    eraser.strokes.push(eraser.drawing);
    drawMaskOverlay();
    updateEraserUI();
  });
  eraseMaskCv.addEventListener('pointermove', (e) => {
    if (!eraser.open || !eraser.drawing || e.pointerId !== eraser.pointerId) return;
    e.preventDefault();
    const p = eventToSource(e);
    if (!p) return;
    const mp = srcToCanvasMapper();
    if (!mp) return;
    const pts = eraser.drawing.pts;
    const last = pts[pts.length - 1];
    const a = mp.toCanvas(last.u, last.v), b = mp.toCanvas(p.u, p.v);
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1.5) return;
    pts.push({ u: p.u, v: p.v });
    drawMaskOverlay();
  });
  const endEraseStroke = (e) => {
    if (!eraser.drawing) return;
    if (e && e.pointerId !== undefined && e.pointerId !== eraser.pointerId) return;
    eraser.drawing = null; eraser.pointerId = null;
    updateEraserUI();
  };
  eraseMaskCv.addEventListener('pointerup', endEraseStroke);
  eraseMaskCv.addEventListener('pointercancel', endEraseStroke);

  function rasterizeEraseMask(ew, eh) {
    const mcv = ensureCanvas(maskWorkCv, ew, eh);
    const mx = maskWorkCtx;
    mx.setTransform(1, 0, 0, 1, 0, 0);
    mx.fillStyle = '#000'; mx.fillRect(0, 0, ew, eh);
    mx.lineCap = 'round'; mx.lineJoin = 'round';
    mx.strokeStyle = '#fff'; mx.fillStyle = '#fff';
    for (const st of eraser.strokes) {
      const r = Math.max(1, st.ru * ew);
      mx.lineWidth = r * 2;
      const pts = st.pts;
      if (pts.length === 1) {
        mx.beginPath(); mx.arc(pts[0].u * ew, pts[0].v * eh, r, 0, Math.PI * 2); mx.fill();
      } else {
        mx.beginPath();
        pts.forEach((p, i) => { const x = p.u * ew, y = p.v * eh; if (i === 0) mx.moveTo(x, y); else mx.lineTo(x, y); });
        mx.stroke();
      }
    }
    const d = mx.getImageData(0, 0, ew, eh).data;
    const mask = new Uint8Array(ew * eh);
    let x0 = ew, y0 = eh, x1 = -1, y1 = -1;
    for (let y = 0, i = 0; y < eh; y++) {
      for (let x = 0; x < ew; x++, i++) {
        if (d[i * 4] > 72) {
          mask[i] = 1;
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
    }
    if (x1 < 0) return null;
    return { mask, x0, y0, x1, y1 };
  }

  // 마스크 경계에서 안쪽으로 점진적으로 채우는 멀티패스 인페인팅
  // (BFS 거리 순 onion-peel 가중 평균 → 라플라시안 확산 스무딩 → 경계 고주파 텍스처 노이즈 블렌딩)
  function inpaintMask(imgData, W, H, mask, bx0, by0, bx1, by1) {
    const pad = 18;
    const x0 = Math.max(0, bx0 - pad), y0 = Math.max(0, by0 - pad);
    const x1 = Math.min(W, bx1 + 1 + pad), y1 = Math.min(H, by1 + 1 + pad);
    const rw = x1 - x0, rh = y1 - y0, N = rw * rh;
    const buf = new Float32Array(N * 3);
    const m = new Uint8Array(N);
    const px = imgData.data;
    for (let y = 0; y < rh; y++) {
      const sy = y0 + y, srcRow = sy * W + x0;
      for (let x = 0; x < rw; x++) {
        const si = srcRow + x, di = y * rw + x;
        buf[di * 3] = px[si * 4]; buf[di * 3 + 1] = px[si * 4 + 1]; buf[di * 3 + 2] = px[si * 4 + 2];
        m[di] = mask[si];
      }
    }
    const dist = new Int32Array(N);
    let order = new Int32Array(N);
    let tail = 0;
    for (let y = 0; y < rh; y++) {
      for (let x = 0; x < rw; x++) {
        const i = y * rw + x;
        if (!m[i]) continue;
        let touch = false;
        for (let dy = -1; dy <= 1 && !touch; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= rw || ny >= rh) continue;
            if (!m[ny * rw + nx]) { touch = true; break; }
          }
        }
        if (touch) { dist[i] = 1; order[tail++] = i; }
      }
    }
    for (let h = 0; h < tail; h++) {
      const i = order[h], x = i % rw, y = (i / rw) | 0, nd = dist[i] + 1;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= rw || ny >= rh) continue;
        const j = ny * rw + nx;
        if (m[j] && dist[j] === 0) { dist[j] = nd; order[tail++] = j; }
      }
    }
    const total = tail;
    if (!total) {
      // 마스크가 화면 전체를 덮은 경우: 남은 원본 평균색으로 채움
      let ar = 0, ag = 0, ab = 0, an = 0;
      for (let i = 0; i < N; i++) if (!m[i]) { ar += buf[i * 3]; ag += buf[i * 3 + 1]; ab += buf[i * 3 + 2]; an++; }
      const fr = an ? ar / an : 128, fg = an ? ag / an : 124, fb = an ? ab / an : 118;
      for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
        const i = y * rw + x; if (!m[i]) continue;
        const si = ((y0 + y) * W + (x0 + x)) * 4;
        px[si] = fr; px[si + 1] = fg; px[si + 2] = fb;
      }
      return 0;
    }
    let maxDist = 1;
    for (let k = 0; k < total; k++) if (dist[order[k]] > maxDist) maxDist = dist[order[k]];

    // 1) onion-peel: 경계에서 안쪽으로 거리 역수 가중 평균
    const filled = new Uint8Array(N);
    for (let k = 0; k < total; k++) {
      const i = order[k], x = i % rw, y = (i / rw) | 0;
      let sr = 0, sg = 0, sb = 0, sw = 0;
      for (let dy = -2; dy <= 2; dy++) {
        const ny = y + dy; if (ny < 0 || ny >= rh) continue;
        for (let dx = -2; dx <= 2; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx; if (nx < 0 || nx >= rw) continue;
          const j = ny * rw + nx;
          if (m[j] && !filled[j]) continue;
          const w = 1 / (dx * dx + dy * dy);
          const j3 = j * 3;
          sr += buf[j3] * w; sg += buf[j3 + 1] * w; sb += buf[j3 + 2] * w; sw += w;
        }
      }
      if (sw > 0) { const i3 = i * 3; buf[i3] = sr / sw; buf[i3 + 1] = sg / sw; buf[i3 + 2] = sb / sw; }
      filled[i] = 1;
    }
    // 2) 라플라시안 확산 스무딩 (멀티패스)
    const sweeps = clamp(Math.round(maxDist * 0.9), 4, 28);
    for (let sw2 = 0; sw2 < sweeps; sw2++) {
      const fwd = (sw2 & 1) === 0;
      for (let t = 0; t < total; t++) {
        const i = order[fwd ? t : total - 1 - t];
        const x = i % rw, y = (i / rw) | 0;
        let sr = 0, sg = 0, sb = 0, sw = 0;
        if (x > 0) { const j = (i - 1) * 3; sr += buf[j]; sg += buf[j + 1]; sb += buf[j + 2]; sw++; }
        if (x < rw - 1) { const j = (i + 1) * 3; sr += buf[j]; sg += buf[j + 1]; sb += buf[j + 2]; sw++; }
        if (y > 0) { const j = (i - rw) * 3; sr += buf[j]; sg += buf[j + 1]; sb += buf[j + 2]; sw++; }
        if (y < rh - 1) { const j = (i + rw) * 3; sr += buf[j]; sg += buf[j + 1]; sb += buf[j + 2]; sw++; }
        if (sw) { const i3 = i * 3; buf[i3] = sr / sw; buf[i3 + 1] = sg / sw; buf[i3 + 2] = sb / sw; }
      }
    }
    // 3) 경계 고주파 에너지 측정 → 텍스처 노이즈 블렌딩
    let ringR = 0, ringG = 0, ringB = 0, ringN = 0;
    for (let y = 1; y < rh - 1; y++) {
      for (let x = 1; x < rw - 1; x++) {
        const i = y * rw + x;
        if (m[i]) continue;
        let near = false;
        for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < rw && ny < rh && m[ny * rw + nx]) { near = true; break; }
        }
        if (!near) continue;
        const i3 = i * 3;
        for (let c = 0; c < 3; c++) {
          let av = 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) av += buf[((y + dy) * rw + (x + dx)) * 3 + c];
          const resid = buf[i3 + c] - av / 9;
          if (c === 0) ringR += resid * resid; else if (c === 1) ringG += resid * resid; else ringB += resid * resid;
        }
        ringN++;
      }
    }
    const ampR = ringN ? Math.sqrt(ringR / ringN) * 0.9 : 0;
    const ampG = ringN ? Math.sqrt(ringG / ringN) * 0.9 : 0;
    const ampB = ringN ? Math.sqrt(ringB / ringN) * 0.9 : 0;
    let seed = (((bx0 + 7) * 73856093) ^ ((by0 + 13) * 19349663) ^ (total * 83492791) ^ ((bx1 - bx0 + 1) * 2654435761)) >>> 0 || 1;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed + 0.5) / 4294967296; };
    const gauss = () => { const u1 = rnd(), u2 = rnd(); return Math.sqrt(-2 * Math.log(u1)) * Math.cos(6.283185307 * u2); };
    for (let k = 0; k < total; k++) {
      const i = order[k], i3 = i * 3;
      const g1 = gauss();
      buf[i3] += g1 * ampR;
      buf[i3 + 1] += g1 * ampG + gauss() * ampG * 0.18;
      buf[i3 + 2] += g1 * ampB + gauss() * ampB * 0.16;
    }
    for (let y = 0; y < rh; y++) {
      for (let x = 0; x < rw; x++) {
        const i = y * rw + x;
        if (!m[i]) continue;
        const si = ((y0 + y) * W + (x0 + x)) * 4, i3 = i * 3;
        px[si] = clamp(buf[i3] + 0.5, 0, 255) | 0;
        px[si + 1] = clamp(buf[i3 + 1] + 0.5, 0, 255) | 0;
        px[si + 2] = clamp(buf[i3 + 2] + 0.5, 0, 255) | 0;
      }
    }
    return total;
  }

  async function applyErase() {
    if (eraser.drawing) return;
    if (!eraser.strokes.length) { toast('지울 곳을 먼저 사진 위에 칠해 주세요.'); return; }
    if (state.live) { toast('카메라 화면에서는 지우개를 쓸 수 없어요.'); return; }
    const raw = getRawSource();
    if (!raw) { toast('사진을 아직 불러오지 못했어요.'); return; }
    const btn = $('eraseApply');
    btn.disabled = true; btn.textContent = '지우는 중…';
    await new Promise((res) => setTimeout(res, 24));
    try {
      const dims = baseEditDims(raw);
      ensureEditedFromRaw(raw, dims);
      const ras = rasterizeEraseMask(eraser.ew, eraser.eh);
      if (!ras) { toast('지울 영역이 너무 작아요. 조금 더 크게 칠해 주세요.'); return; }
      const ectx = eraser.editedCv.getContext('2d', { willReadFrequently: true });
      const img = ectx.getImageData(0, 0, eraser.ew, eraser.eh);
      const padS = 18;
      const sx0 = Math.max(0, ras.x0 - padS), sy0 = Math.max(0, ras.y0 - padS);
      const sx1 = Math.min(eraser.ew, ras.x1 + 1 + padS), sy1 = Math.min(eraser.eh, ras.y1 + 1 + padS);
      const snap = ectx.getImageData(sx0, sy0, sx1 - sx0, sy1 - sy0);
      const n = inpaintMask(img, eraser.ew, eraser.eh, ras.mask, ras.x0, ras.y0, ras.x1, ras.y1);
      ectx.putImageData(img, 0, 0);
      eraser.undo.push({ x: sx0, y: sy0, img: snap });
      if (eraser.undo.length > ERASER_MAX_UNDO) eraser.undo.shift();
      eraser.edits++;
      eraser.edited = true;
      eraser.strokes = [];
      drawMaskOverlay();
      updateEraserUI();
      schedulePreview();
      updateEraserDot();
      toast(`지웠어요 · ${n.toLocaleString()}픽셀 메움 · 되돌리기로 되살릴 수 있어요`);
    } catch (err) {
      toast('지우기에 실패했어요. 다시 한 번 시도해 주세요.');
    } finally {
      btn.disabled = false; btn.textContent = '적용';
      updateEraserUI();
    }
  }

  function undoErase() {
    if (eraser.drawing) return;
    if (eraser.strokes.length) {
      eraser.strokes.pop();
      drawMaskOverlay(); updateEraserUI();
      return;
    }
    if (!eraser.undo.length) { toast('되돌릴 지우개 기록이 없어요.'); return; }
    const snap = eraser.undo.pop();
    if (eraser.editedCv) {
      const ectx = eraser.editedCv.getContext('2d');
      ectx.putImageData(snap.img, snap.x, snap.y);
    }
    eraser.edits = Math.max(0, eraser.edits - 1);
    eraser.edited = eraser.edits > 0;
    if (!eraser.edited) { eraser.editedCv = null; eraser.ew = 0; eraser.eh = 0; }
    schedulePreview();
    updateEraserUI();
    updateEraserDot();
    toast('되돌렸어요.');
  }
  function resetEraseEdits(close) {
    eraser.undo = []; eraser.edits = 0; eraser.edited = false;
    eraser.editedCv = null; eraser.ew = 0; eraser.eh = 0;
    eraser.strokes = []; eraser.drawing = null; eraser.pointerId = null;
    state.collage.custom = {};
    if (close && eraser.open) closeEraser();
    drawMaskOverlay(); updateEraserUI(); updateEraserDot();
  }
  function updateEraserDot() {
    const dot = eraserToolBtn ? eraserToolBtn.querySelector('.tool-dot') : null;
    if (dot) dot.hidden = !eraser.edited;
  }
  function brushLabel(v) { return v < 24 ? '작게' : v > 46 ? '크게' : '중간'; }
  function updateEraserUI() {
    if (!brushRange || !brushVal) return;
    brushRange.value = eraser.brush;
    brushVal.textContent = brushLabel(eraser.brush) + ' · ' + eraser.brush;
    setRangeFill(brushRange);
    eraseUndo.disabled = !(eraser.strokes.length || eraser.undo.length);
    eraseReset.disabled = !(eraser.edits > 0 || eraser.strokes.length);
    eraseApply.disabled = !eraser.strokes.length;
  }

  function openEraser() {
    if (state.live) { toast('카메라 화면에서는 지우개를 쓸 수 없어요. 먼저 사진을 찍어 주세요.'); return; }
    if (state.ratio === 'timemachine') { toast('타임머신 화보에서는 지우개 대신 얼굴 사진과 슬라이더를 써 보세요.', 3200); return; }
    if (SPECIAL_FRAMES[state.ratio] || collageOn()) { toast('이 프레임에서는 지우개를 쓸 수 없어요. 일반(3:4 등) 프레임에서 지운 뒤 다시 골라 주세요.', 3200); return; }
    if (!getRawSource()) { toast('사진을 아직 불러오지 못했어요.'); return; }
    closeSheet(); closeRoll();
    eraser.open = true;
    eraser.strokes = []; eraser.drawing = null; eraser.pointerId = null;
    vf.classList.add('is-erasing');
    app.classList.add('eraser-open');
    eraserSheet.hidden = false;
    eraserToolBtn.classList.add('is-active');
    eraserToolBtn.setAttribute('aria-pressed', 'true');
    requestAnimationFrame(() => { fitViewfinder(); drawMaskOverlay(); });
    updateEraserUI();
  }
  function closeEraser() {
    if (!eraser.open) return;
    eraser.open = false; eraser.drawing = null; eraser.pointerId = null; eraser.strokes = [];
    vf.classList.remove('is-erasing');
    app.classList.remove('eraser-open');
    eraserSheet.hidden = true;
    eraserToolBtn.classList.remove('is-active');
    eraserToolBtn.setAttribute('aria-pressed', 'false');
    drawMaskOverlay();
    fitViewfinder(); schedulePreview();
  }
  eraserToolBtn.addEventListener('click', () => { if (eraser.open) closeEraser(); else openEraser(); });
  eraserClose.addEventListener('click', closeEraser);
  eraseCloseBtn.addEventListener('click', closeEraser);
  brushRange.addEventListener('input', () => { eraser.brush = Number(brushRange.value); updateEraserUI(); });
  eraseUndo.addEventListener('click', undoErase);
  eraseReset.addEventListener('click', () => {
    if (!(eraser.edits > 0 || eraser.strokes.length)) return;
    resetEraseEdits(false);
    schedulePreview();
    toast('지우개를 초기화했어요.');
  });
  eraseApply.addEventListener('click', applyErase);

  /* ════════════════════════════ 타임머신 (교복·버스·다방 화보 + 내 얼굴 얹기 · 로컬) ════════════════════════════ */
  const tmImgs = {};
  /* 장면 이미지는 필요할 때만 불러온다 (모바일 데이터 절약 — 6장 약 4MB) */
  function getTmImg(id) {
    let im = tmImgs[id];
    if (!im) {
      const sc = TM_SCENES.find((x) => x.id === id) || TM_SCENES[0];
      im = new Image();
      im.decoding = 'async';
      im.addEventListener('load', () => { if (state.ratio === 'timemachine' && !state.live) schedulePreview(); });
      im.src = sc.src;
      tmImgs[id] = im;
    }
    return im;
  }
  const faceCv = makeCanvas();
  const faceCtx = faceCv.getContext('2d');

  function currentTmScene() { return TM_SCENES.find((s) => s.id === state.tm.scene) || TM_SCENES[0]; }

  /* 내 얼굴 사진 = 사용자가 지금 올린 앨범/촬영 사진 (샘플은 얼굴로 쓰지 않는다) */
  function tmFaceSource() {
    const s = state.source;
    if (s.kind === 'album' && s.img && s.img.naturalWidth) return { el: s.img, w: s.img.naturalWidth, h: s.img.naturalHeight };
    if (s.kind === 'captured' && s.canvas) return { el: s.canvas, w: s.canvas.width, h: s.canvas.height };
    return null;
  }

  /* 정규화된 FACE_ANCHORS를 현재 작업 캔버스(L.pw×L.ph) 픽셀로 변환 */
  function tmAnchorPx(sceneId, img, L) {
    const a = FACE_ANCHORS[sceneId] || FACE_ANCHORS.uniform_70s_m;
    const sc = Math.max(L.pw / img.naturalWidth, L.ph / img.naturalHeight);
    const ox = (L.pw - img.naturalWidth * sc) / 2;
    const oy = (L.ph - img.naturalHeight * sc) / 2;
    return {
      cx: ox + a.cx * img.naturalWidth * sc,
      cy: oy + a.cy * img.naturalHeight * sc,
      rx: a.rx * img.naturalWidth * sc,
      ry: a.ry * img.naturalHeight * sc,
    };
  }

  /* 부드러운 타원 + 페더 마스크로 내 얼굴 사진을 모델 얼굴 위에 자연스럽게 얹는다 */
  function drawTmFace(ctx2d, L, img) {
    const face = tmFaceSource();
    if (!face) return;
    const op = clamp(state.tm.opacity / 100, 0, 1);
    if (op <= 0.001) return;
    const A = tmAnchorPx(state.tm.scene, img, L);
    const sizeK = clamp(state.tm.size / 100, 0.2, 3);
    const dx = (state.tm.x / 100) * A.rx * 2.6;
    const dy = (state.tm.y / 100) * A.ry * 2.6;
    const fc = ensureCanvas(faceCv, L.pw, L.ph);
    const fx = faceCtx;
    fx.setTransform(1, 0, 0, 1, 0, 0);
    fx.globalAlpha = 1; fx.globalCompositeOperation = 'source-over';
    fx.clearRect(0, 0, L.pw, L.ph);
    // 업로드 사진이 얼굴 타원의 약 2.1배 상자를 덮도록 cover 배치
    const boxW = A.rx * 2 * 2.1 * sizeK, boxH = A.ry * 2 * 2.1 * sizeK;
    const sc = Math.max(boxW / face.w, boxH / face.h);
    const dw = face.w * sc, dh = face.h * sc;
    fx.imageSmoothingEnabled = true; fx.imageSmoothingQuality = 'high';
    fx.drawImage(face.el, A.cx + dx - dw / 2, A.cy + dy - dh / 2, dw, dh);
    // 페더 타원 마스크 (가운데는 불투명, 가장자리로 부드럽게 사라짐)
    fx.globalCompositeOperation = 'destination-in';
    fx.save();
    fx.translate(A.cx, A.cy);
    fx.scale(A.rx, A.ry);
    const g = fx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.64, 'rgba(0,0,0,1)');
    g.addColorStop(0.82, 'rgba(0,0,0,0.8)');
    g.addColorStop(0.94, 'rgba(0,0,0,0.3)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    fx.fillStyle = g;
    fx.fillRect(-1.7, -1.7, 3.4, 3.4);
    fx.restore();
    fx.globalCompositeOperation = 'source-over';
    ctx2d.save();
    ctx2d.globalAlpha = op;
    ctx2d.drawImage(fc, 0, 0);
    ctx2d.restore();
  }

  function drawTmWork(wctx, L) {
    const scene = currentTmScene();
    const img = getTmImg(scene.id);
    if (!img || !img.complete || !img.naturalWidth) {
      wctx.fillStyle = '#18181c';
      wctx.fillRect(0, 0, L.pw, L.ph);
      wctx.fillStyle = '#8e887d';
      wctx.font = `600 ${Math.round(L.pw * 0.045)}px Pretendard, sans-serif`;
      wctx.textAlign = 'center'; wctx.textBaseline = 'middle';
      wctx.fillText('타임머신 장면을 불러오는 중…', L.pw / 2, L.ph / 2);
      return;
    }
    drawCover(wctx, { el: img, w: img.naturalWidth, h: img.naturalHeight }, 0, 0, L.pw, L.ph, false);
    drawTmFace(wctx, L, img);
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
    ctx2d.clearRect(0, 0, L.W, L.H);

    if (!compare && SPECIAL_FRAMES[state.ratio]) {
      drawSpecialFrame(ctx2d, L, getSource());
      return;
    }

    if (L.polaroid) drawPolaroidPaper(ctx2d, L);

    const tmMode = state.ratio === 'timemachine' && !state.live;
    const src = compare ? getRawSource() : getSource();
    const work = ensureCanvas(workCv, L.pw, L.ph);
    const wctx = workCtx;
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    wctx.globalAlpha = 1;
    wctx.globalCompositeOperation = 'source-over';
    wctx.clearRect(0, 0, L.pw, L.ph);

    if (tmMode) {
      // 타임머신: 장면 화보 + (있다면) 페더 타원으로 얹은 내 얼굴 → 필름·동안 보정이 통째로 적용된다
      drawTmWork(wctx, L);
      if (!compare) { applyGrade(wctx, L.pw, L.ph); applyYouth(wctx, L.pw, L.ph); }
    } else if (src) {
      if (collageOn() && !compare) drawCollageWork(wctx, L.pw, L.ph);
      else drawCover(wctx, src, 0, 0, L.pw, L.ph, src.mirror);
      if (!compare) { applyGrade(wctx, L.pw, L.ph); applyYouth(wctx, L.pw, L.ph); }
    } else {
      // 사진을 아직 못 불러온 순간의 안내
      wctx.fillStyle = '#18181c';
      wctx.fillRect(0, 0, L.pw, L.ph);
      wctx.fillStyle = '#8e887d';
      wctx.font = `600 ${Math.round(L.pw * 0.045)}px Pretendard, sans-serif`;
      wctx.textAlign = 'center';
      wctx.textBaseline = 'middle';
      wctx.fillText('사진을 불러오는 중…', L.pw / 2, L.ph / 2);
    }

    ctx2d.drawImage(work, L.px, L.py);

    if ((tmMode && !compare) || (src && !compare)) {
      drawBloom(ctx2d, work, L);
      drawLeak(ctx2d, L);
      drawVignette(ctx2d, L);
      drawGrain(ctx2d, L);
      drawStamp(ctx2d, L);
    }
    if (L.polaroid) drawPolaroidMemo(ctx2d, L);
  }

  function fitViewfinder() {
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
  function schedulePreview() {
    if (state.live) return;
    if (previewRaf) return;
    previewRaf = requestAnimationFrame(() => {
      previewRaf = 0;
      drawPreview();
    });
  }
  function drawPreview() {
    buildPipeline();
    const scale = state.live ? LIVE_SCALE : PREVIEW_SCALE;
    renderScene(preview, scale, null);
    fitViewfinder();
    if (eraser.open) drawMaskOverlay();
  }

  /* ════════════════════════════ UI 동기화 ════════════════════════════ */
  function setRangeFill(el) {
    const min = Number(el.min), max = Number(el.max), v = Number(el.value);
    const p = max === min ? 0 : ((v - min) / (max - min)) * 100;
    el.style.setProperty('--fill', p.toFixed(1) + '%');
  }

  function updateCompareUI() {
    compareBtn.setAttribute('aria-pressed', state.compare ? 'true' : 'false');
  }

  function updateLiveUI() {
    liveBadge.hidden = !state.live;
    sourceBtn.hidden = state.live;
    sampleDots.hidden = state.live || state.source.kind !== 'sample';
    cameraBtnLabel.textContent = state.live ? '전환' : '카메라';
    cameraBtn.setAttribute('aria-label', state.live ? '전면·후면 카메라 바꾸기' : '카메라로 찍기');
    shutterBtn.classList.toggle('is-live', state.live);
    shutterBtn.setAttribute('aria-label', state.live ? '사진 찍기' : '사진 저장');
    if (state.live) {
      shutterInner.innerHTML = '';
      shutterLabel.textContent = '';
    } else {
      shutterInner.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11"/><path d="m7.5 11.5 4.5 4.5 4.5-4.5"/><path d="M5 19.5h14"/></svg>';
      shutterLabel.textContent = '저장';
    }
  }

  function updateSourceUI() {
    const s = state.source;
    if (state.ratio === 'timemachine') {
      const face = tmFaceSource();
      sourceLabel.textContent = face ? (s.kind === 'captured' ? '내 얼굴 사진 · 촬영본' : '내 얼굴 사진 · 앨범에서 고름') : '내 얼굴 사진 없음';
      sourceBtn.setAttribute('aria-label', '내 얼굴 사진 올리기');
      sampleDots.innerHTML = '';
      sampleDots.hidden = true;
      updateTmUI();
      return;
    }
    if (s.kind === 'sample') {
      const smp = SAMPLES[s.index];
      sourceLabel.textContent = `샘플 ${s.index + 1}/${SAMPLES.length} · ${smp.name}`;
      sourceBtn.setAttribute('aria-label', '다음 샘플 사진 보기');
    } else if (s.kind === 'album') {
      sourceLabel.textContent = '앨범에서 고른 사진';
      sourceBtn.setAttribute('aria-label', '샘플 사진으로 돌아가기');
    } else {
      sourceLabel.textContent = '방금 찍은 사진';
      sourceBtn.setAttribute('aria-label', '샘플 사진으로 돌아가기');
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
    updateTmUI();
  }

  function updateToolDots() {
    const f = currentFilter();
    const fxDirty = state.fx.grain !== f.fx.grain || state.fx.vignette !== f.fx.vignette || state.fx.bloom !== f.fx.bloom || state.fx.leak !== f.fx.leak;
    const grDirty = !!(state.grade.exposure || state.grade.contrast || state.grade.saturation || state.grade.temperature || state.grade.youth);
    const stampDot = state.stamp !== '98';
    const frameDot = state.ratio !== '3:4' || !!state.memo.trim() || collageOn();
    const map = { fx: fxDirty, grade: grDirty, stamp: stampDot, frame: frameDot };
    toolButtons.forEach((b) => {
      const dot = b.querySelector('.tool-dot');
      if (dot) dot.hidden = !map[b.dataset.sheet];
    });
    updateEraserDot();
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
    vignetteRange.value = state.fx.vignette; vignetteVal.textContent = state.fx.vignette + '%'; setRangeFill(vignetteRange);
    bloomRange.value = state.fx.bloom; bloomVal.textContent = state.fx.bloom + '%'; setRangeFill(bloomRange);
    leakVal.textContent = LEAK_LABEL[state.fx.leak] || '없음';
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
    // 신문
    newsDecadeVal.textContent = (NEWS_DECADES[state.news.decade] || NEWS_DECADES['1980']).label;
    Array.from(newsDecadeSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.decade === state.news.decade;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    newsPrintVal.textContent = state.news.print === 'color' ? '컬러 인쇄' : '흑백 망점';
    Array.from(newsPrintSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.print === state.news.print;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (newsMasthead.value !== state.news.masthead) newsMasthead.value = state.news.masthead;
    if (newsHeadline.value !== state.news.headline) newsHeadline.value = state.news.headline;
    if (newsCaption.value !== state.news.caption) newsCaption.value = state.news.caption;
    newsMastheadCount.textContent = state.news.masthead.length + '/10';
    newsHeadlineCount.textContent = state.news.headline.length + '/26';
    newsCaptionCount.textContent = state.news.caption.length + '/30';
    // 브로마이드
    bromideStyleVal.textContent = (BROMIDE_STYLES[state.bromide.style] || BROMIDE_STYLES.teen).label;
    Array.from(bromideStyleSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.bstyle === state.bromide.style;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (bromideTitle.value !== state.bromide.title) bromideTitle.value = state.bromide.title;
    if (bromideSub.value !== state.bromide.sub) bromideSub.value = state.bromide.sub;
    bromideTitleCount.textContent = state.bromide.title.length + '/14';
    bromideSubCount.textContent = state.bromide.sub.length + '/20';
    // 잡지
    magStyleVal.textContent = (MAG_STYLES[state.magazine.style] || MAG_STYLES.fashion).label;
    Array.from(magStyleSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.mstyle === state.magazine.style;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (magMasthead.value !== state.magazine.masthead) magMasthead.value = state.magazine.masthead;
    if (magTitle.value !== state.magazine.title) magTitle.value = state.magazine.title;
    magMastheadCount.textContent = state.magazine.masthead.length + '/10';
    magTitleCount.textContent = state.magazine.title.length + '/18';
    // 카세트
    cassetteStyleVal.textContent = (CASSETTE_STYLES[state.cassette.style] || CASSETTE_STYLES.gayo).label;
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
    collageName.textContent = currentCollageLayout().name;
    gapRange.value = state.collage.gap; gapVal.textContent = state.collage.gap + 'px'; setRangeFill(gapRange);
    radiusRange.value = state.collage.radius; radiusVal.textContent = state.collage.radius + 'px'; setRangeFill(radiusRange);
    Array.from(borderSwatches.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.color === state.collage.color;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    borderColorVal.textContent = state.collage.borderName || '화이트';
    // 타임머신
    updateTmUI();
    // 형식
    formatBtn.textContent = state.format.toUpperCase();
    updateToolDots();
    updateCompareUI();
  }

  /* ════════════════════════════ 필름 필터 ════════════════════════════ */
  function buildFilters() {
    filterStrip.innerHTML = '';
    let sepAdded = false;
    FILTERS.forEach((f) => {
      if (f.pro && !sepAdded) {
        sepAdded = true;
        const sep = document.createElement('span');
        sep.className = 'fsep';
        sep.textContent = 'PRO';
        sep.setAttribute('aria-hidden', 'true');
        filterStrip.appendChild(sep);
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fchip';
      b.dataset.id = f.id;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', f.id === state.filterId ? 'true' : 'false');
      b.setAttribute('aria-label', f.name + (f.pro ? ' (PRO 필름)' : ''));
      b.style.setProperty('--s1', f.sw[0]);
      b.style.setProperty('--s2', f.sw[1]);
      b.style.setProperty('--s3', f.sw[2]);
      b.innerHTML = `<span class="fsw" aria-hidden="true"></span><span class="fn">${f.name}</span>${f.pro ? '<span class="pro" aria-hidden="true">PRO</span>' : ''}`;
      b.addEventListener('click', () => selectFilter(f.id, true));
      filterStrip.appendChild(b);
    });
  }

  function applyFilterDefaults(f) {
    state.fx = { grain: f.fx.grain, leak: f.fx.leak, vignette: f.fx.vignette, bloom: f.fx.bloom };
    state.leakSide = f.fx.leak === 'random' ? (Math.random() < 0.5 ? 'left' : 'right') : f.fx.leak;
    state.grade = { exposure: 0, contrast: 0, saturation: 0, temperature: 0, youth: 0 };
  }

  function selectFilter(id, scroll) {
    const f = FILTERS.find((x) => x.id === id);
    if (!f) return;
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

  /* ════════════════════════════ 바텀시트 ════════════════════════════ */
  const SHEET_TITLES = { fx: '효과', grade: '보정', stamp: '날짜 스탬프', frame: '프레임' };
  let sheetOpen = false;

  function switchTab(tab) {
    sheetTitle.textContent = SHEET_TITLES[tab] || '조정';
    stabButtons.forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    panelEls.forEach((p) => p.classList.toggle('is-active', p.dataset.panel === tab));
    if (sheetBody) sheetBody.scrollTop = 0;
  }

  function openSheet(tab) {
    closeEraser();
    closeRoll();
    switchTab(tab || 'fx');
    app.classList.add('sheet-open');
    sheet.hidden = false;
    sheetBackdrop.hidden = false;
    sheetOpen = true;
    requestAnimationFrame(() => fitViewfinder());
  }
  function closeSheet() {
    if (!sheetOpen) return;
    sheet.hidden = true;
    sheetBackdrop.hidden = true;
    sheetOpen = false;
    app.classList.remove('sheet-open');
    requestAnimationFrame(() => fitViewfinder());
  }

  toolButtons.forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.sheet === 'frame') {
      state.frameTab = SPECIAL_FRAMES[state.ratio] ? 'edition' : (state.ratio === 'timemachine' ? 'timemachine' : (collageOn() ? 'collage' : 'basic'));
      syncUI();
    }
    openSheet(b.dataset.sheet);
  }));
  stabButtons.forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  sheetClose.addEventListener('click', closeSheet);
  sheetBackdrop.addEventListener('click', closeSheet);

  /* ════════════════════════════ 효과·보정 컨트롤 ════════════════════════════ */
  grainRange.addEventListener('input', () => { state.fx.grain = Number(grainRange.value); grainVal.textContent = state.fx.grain + '%'; setRangeFill(grainRange); updateToolDots(); schedulePreview(); });
  vignetteRange.addEventListener('input', () => { state.fx.vignette = Number(vignetteRange.value); vignetteVal.textContent = state.fx.vignette + '%'; setRangeFill(vignetteRange); updateToolDots(); schedulePreview(); });
  bloomRange.addEventListener('input', () => { state.fx.bloom = Number(bloomRange.value); bloomVal.textContent = state.fx.bloom + '%'; setRangeFill(bloomRange); updateToolDots(); schedulePreview(); });

  Array.from(leakSeg.querySelectorAll('button')).forEach((b) => {
    b.addEventListener('click', () => {
      const v = b.dataset.leak;
      state.fx.leak = v;
      state.leakSide = v === 'random' ? (Math.random() < 0.5 ? 'left' : 'right') : v;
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
    savePrefs();
    updateSourceUI();
    syncUI();
    fitViewfinder();
    schedulePreview();
  }
  ratioButtons.forEach((b) => b.addEventListener('click', () => selectRatio(b.dataset.ratio)));
  ftabButtons.forEach((b) => b.addEventListener('click', () => {
    const tab = b.dataset.ftab;
    if (tab === 'timemachine') {
      if (state.ratio !== 'timemachine') selectTmScene(state.tm.scene, true);
      else { state.frameTab = 'timemachine'; syncUI(); }
      return;
    }
    if (state.ratio === 'timemachine') selectRatio('3:4');   // 타임머신 탭을 나가면 기본 3:4로 복귀
    state.frameTab = tab;
    syncUI();
  }));

  function onTextInput(el, getter, setter, counter, max) {
    el.addEventListener('input', () => {
      const v = el.value.slice(0, max);
      setter(v);
      if (counter) counter.textContent = v.length + '/' + max;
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
  Array.from(newsHeadlineChips.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => {
    state.news.headline = b.dataset.hl;
    state.news.sub = b.dataset.sub || state.news.sub;
    savePrefs(); syncUI(); schedulePreview();
  }));

  Array.from(bromideStyleSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => { state.bromide.style = b.dataset.bstyle; savePrefs(); syncUI(); schedulePreview(); }));
  onTextInput(bromideTitle, null, (v) => { state.bromide.title = v; }, bromideTitleCount, 14);
  onTextInput(bromideSub, null, (v) => { state.bromide.sub = v; }, bromideSubCount, 20);

  Array.from(magStyleSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => { state.magazine.style = b.dataset.mstyle; savePrefs(); syncUI(); schedulePreview(); }));
  onTextInput(magMasthead, null, (v) => { state.magazine.masthead = v; }, magMastheadCount, 10);
  onTextInput(magTitle, null, (v) => { state.magazine.title = v; }, magTitleCount, 18);
  Array.from(magTitleChips.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => {
    state.magazine.title = b.dataset.mt;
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
      b.setAttribute('aria-label', lay.name); b.title = lay.name;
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
    state.collage.borderName = b.getAttribute('aria-label') || '화이트';
    syncUI(); schedulePreview();
  }));

  /* ── 타임머신 컨트롤 ── */
  function buildTmGrid() {
    tmGrid.innerHTML = '';
    TM_SCENES.forEach((s) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tm-btn'; b.dataset.tm = s.id;
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
      b.setAttribute('aria-label', s.alt); b.title = s.name;
      const im = document.createElement('img');
      im.src = s.src; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      const sp = document.createElement('span'); sp.textContent = s.name;
      b.appendChild(im); b.appendChild(sp);
      b.addEventListener('click', () => selectTmScene(s.id));
      tmGrid.appendChild(b);
    });
  }

  function selectTmScene(id, quiet) {
    const s = TM_SCENES.find((x) => x.id === id);
    if (!s) return;
    state.tm.scene = id;
    state.ratio = 'timemachine';
    state.frameTab = 'timemachine';
    state.collage.layout = 'full';
    updateSourceUI();
    syncUI();
    fitViewfinder();
    schedulePreview();
    if (!quiet) toast(`타임머신 · ${s.name}${tmFaceSource() ? '' : ' — 내 얼굴 사진을 올려 보세요.'}`);
  }

  function updateTmUI() {
    if (!tmSizeRange) return;
    tmSizeRange.value = state.tm.size; tmSizeVal.textContent = state.tm.size + '%'; setRangeFill(tmSizeRange);
    tmXRange.value = state.tm.x; tmXVal.textContent = (state.tm.x > 0 ? '+' : '') + state.tm.x; setRangeFill(tmXRange);
    tmYRange.value = state.tm.y; tmYVal.textContent = (state.tm.y > 0 ? '+' : '') + state.tm.y; setRangeFill(tmYRange);
    tmOpRange.value = state.tm.opacity; tmOpVal.textContent = state.tm.opacity + '%'; setRangeFill(tmOpRange);
    Array.from(tmGrid.querySelectorAll('.tm-btn')).forEach((b) => {
      const on = b.dataset.tm === state.tm.scene;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    const hasFace = !!tmFaceSource();
    tmFaceBtn.classList.toggle('has-face', hasFace);
    tmFaceStatus.classList.toggle('ok', hasFace);
    tmFaceStatus.textContent = hasFace
      ? '내 얼굴 사진이 적용됐어요 — 크기·상하·좌우로 딱 맞춰 보세요.'
      : '아직 얼굴 사진이 없어요. 버튼을 눌러 얼굴이 잘 나온 사진을 올려 보세요.';
  }

  tmFaceBtn.addEventListener('click', () => { fileInput.click(); });
  tmSizeRange.addEventListener('input', () => { state.tm.size = Number(tmSizeRange.value); tmSizeVal.textContent = state.tm.size + '%'; setRangeFill(tmSizeRange); schedulePreview(); });
  tmXRange.addEventListener('input', () => { state.tm.x = Number(tmXRange.value); tmXVal.textContent = (state.tm.x > 0 ? '+' : '') + state.tm.x; setRangeFill(tmXRange); schedulePreview(); });
  tmYRange.addEventListener('input', () => { state.tm.y = Number(tmYRange.value); tmYVal.textContent = (state.tm.y > 0 ? '+' : '') + state.tm.y; setRangeFill(tmYRange); schedulePreview(); });
  tmOpRange.addEventListener('input', () => { state.tm.opacity = Number(tmOpRange.value); tmOpVal.textContent = state.tm.opacity + '%'; setRangeFill(tmOpRange); schedulePreview(); });
  tmReset.addEventListener('click', () => {
    state.tm.size = 100; state.tm.x = 0; state.tm.y = 0; state.tm.opacity = 100;
    updateTmUI();
    schedulePreview();
    toast('얼굴 위치를 초기화했어요.');
  });

  // 콜라주 칸 탭 → 그 칸 사진 교체
  preview.addEventListener('click', (e) => {
    if (!collageOn() || eraser.open || state.live) return;
    if (state.ratio !== '3:4' && state.ratio !== '1:1') return;
    const rect = preview.getBoundingClientRect();
    const L = layoutFor(state.ratio, PREVIEW_SCALE);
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
    if (file.type && !file.type.startsWith('image/')) { toast('사진 파일만 불러올 수 있어요.'); return; }
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.decoding = 'async';
      await new Promise((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('load')); img.src = url; });
      state.collage.custom[cellIdx] = { el: img, w: img.naturalWidth, h: img.naturalHeight };
      schedulePreview();
      toast(`${cellIdx + 1}번 칸 사진을 바꿨어요.`);
    } catch (err) {
      toast('이 사진은 열지 못했어요. 다른 사진을 골라 보세요.');
    }
  });

  /* ════════════════════════════ 비교(원본 ↔ 보정) ════════════════════════════ */
  let cmpActive = false, cmpDownAt = 0, cmpPrev = false;
  compareBtn.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    cmpActive = true;
    cmpDownAt = performance.now();
    cmpPrev = state.compare;
    state.compare = !state.compare;
    updateCompareUI();
    schedulePreview();
  });
  const endCompare = () => {
    if (!cmpActive) return;
    cmpActive = false;
    const dt = performance.now() - cmpDownAt;
    if (dt >= 320) { state.compare = cmpPrev; }   // 꾹 누르기 = 누르는 동안만 반대쪽 보기
    updateCompareUI();
    schedulePreview();
  };
  compareBtn.addEventListener('pointerup', endCompare);
  compareBtn.addEventListener('pointercancel', endCompare);
  compareBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  compareBtn.addEventListener('click', (e) => {
    if (e.detail === 0) {  // 키보드(Enter/Space)로 눌렀을 때
      toggleCompare();
    }
  });
  function toggleCompare() {
    state.compare = !state.compare;
    updateCompareUI();
    schedulePreview();
  }

  /* ════════════════════════════ 소스 전환 ════════════════════════════ */
  function cycleSource() {
    if (state.source.kind === 'sample') {
      state.source = { kind: 'sample', index: (state.source.index + 1) % SAMPLES.length };
    } else {
      state.source = { kind: 'sample', index: 0 };
    }
    if (state.live) stopCamera(false);
    resetEraseEdits(false);
    updateSourceUI();
    updateLiveUI();
    allSamplesReady().then(() => drawPreview());
    toast('샘플 사진을 바꿨어요.');
  }
  sourceBtn.addEventListener('click', () => {
    if (state.ratio === 'timemachine') { fileInput.click(); return; }
    cycleSource();
  });

  albumBtn.addEventListener('click', () => {
    if (state.live) stopCamera(false);
    fileInput.click();
  });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      toast('사진 파일만 불러올 수 있어요.');
      return;
    }
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.decoding = 'async';
      await new Promise((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error('load'));
        img.src = url;
      });
      state.source = { kind: 'album', img, name: file.name || '사진' };
      resetEraseEdits(false);
      updateSourceUI();
      drawPreview();
      if (state.ratio === 'timemachine') toast('얼굴 사진을 불러왔어요. 크기·상하·좌우로 얼굴을 딱 맞춰 보세요.');
      else toast('앨범 사진을 불러왔어요. 필름을 골라 보세요.');
    } catch (e) {
      toast('이 사진은 열지 못했어요. 다른 사진을 골라 보세요.');
    }
  });

  /* ════════════════════════════ 카메라 ════════════════════════════ */
  let stream = null;
  let liveRaf = 0, liveLast = 0;

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('이 브라우저에서는 카메라를 열 수 없어요. 앨범이나 샘플로 즐겨 보세요.');
      return;
    }
    try {
      if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: state.facing === 'user' ? 'user' : { ideal: 'environment' }, width: { ideal: 1440 }, height: { ideal: 1440 } },
        audio: false,
      });
      video.srcObject = stream;
      try { await video.play(); } catch (e) { /* 자동 재생이 막혀도 다음 단계에서 처리 */ }
      state.live = true;
      state.compare = false;
      updateCompareUI();
      updateLiveUI();
      fitViewfinder();
      liveLast = 0;
      cancelAnimationFrame(liveRaf);
      liveRaf = requestAnimationFrame(liveTick);
    } catch (err) {
      if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
      state.live = false;
      updateLiveUI();
      const denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      toast(denied ? '카메라 권한이 없어요. 앨범이나 샘플로 계속 체험해 보세요.' : '카메라를 열 수 없어요. 앨범이나 샘플로 계속 체험해 보세요.', 3400);
    }
  }

  function stopCamera(restore) {
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
    try { video.pause(); } catch (e) { /* 무시 */ }
    video.srcObject = null;
    state.live = false;
    cancelAnimationFrame(liveRaf);
    liveRaf = 0;
    updateLiveUI();
    updateSourceUI();
    if (restore !== false) { fitViewfinder(); schedulePreview(); }
  }

  function liveTick(t) {
    if (!state.live) return;
    if (t - liveLast >= 44) {
      liveLast = t;
      if (video.readyState >= 2) {
        buildPipeline();
        renderScene(preview, LIVE_SCALE, null);
      }
    }
    liveRaf = requestAnimationFrame(liveTick);
  }

  function captureFrame() {
    if (!state.live || !video.videoWidth) { toast('카메라 화면이 아직 준비되지 않았어요.'); return; }
    const L = layoutFor(state.ratio, 1);
    const c = makeCanvas();
    c.width = L.pw;
    c.height = L.ph;
    const cx = c.getContext('2d');
    drawCover(cx, { el: video, w: video.videoWidth, h: video.videoHeight }, 0, 0, c.width, c.height, state.facing === 'user');
    stopCamera(false);
    state.source = { kind: 'captured', canvas: c };
    resetEraseEdits(false);
    playShutterSound();
    updateSourceUI();
    flash();
    drawPreview();
    toast('찍었어요! 마음에 들면 저장을 눌러 남겨요.');
  }

  cameraBtn.addEventListener('click', () => {
    if (state.live) {
      state.facing = state.facing === 'user' ? 'environment' : 'user';
      startCamera();
    } else {
      startCamera();
    }
  });
  liveClose.addEventListener('click', () => {
    stopCamera(true);
    toast('카메라를 껐어요.');
  });

  /* ════════════════════════════ 저장 & PRO ════════════════════════════ */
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
    toast('기기에 다시 저장했어요 · 안 열리면 사진을 길게 눌러 저장해 주세요.', 3200);
  });
  if (savedShare) savedShare.addEventListener('click', async () => {
    if (!savedInfo) return;
    try {
      const file = new File([savedInfo.blob], savedInfo.filename, { type: savedInfo.mime });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: '레트로ON 사진' });
        toast('공유 창을 열었어요. 갤러리·메신저로 저장할 수 있어요.', 3200);
      } else {
        toast('이 브라우저는 공유하기를 지원하지 않아요. 사진을 길게 눌러 “이미지 저장”을 눌러 주세요.', 3800);
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      toast('공유 창을 열지 못했어요. 사진을 길게 눌러 저장해 주세요.', 3600);
    }
  });

  async function handleShutter() {
    if (state.live) { captureFrame(); return; }
    if (state.compare) { state.compare = false; updateCompareUI(); schedulePreview(); }
    const f = currentFilter();
    if (f.pro) {
      if (!proTasteUsed) {
        setTasteUsed(true);
        await doSave(f, true);
      } else {
        openProModal(f);
      }
      return;
    }
    await doSave(f, false);
  }
  shutterBtn.addEventListener('click', handleShutter);

  async function doSave(filter, isTaste) {
    shutterBtn.classList.remove('is-saving');
    void shutterBtn.offsetWidth;
    shutterBtn.classList.add('is-saving');
    playShutterSound();
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) { /* 무시 */ }

    const out = makeCanvas();
    noiseIdx = (noiseIdx + 1) % noiseTiles.length;
    renderScene(out, 1, { compare: false });

    const isPng = state.format === 'png';
    const mime = isPng ? 'image/png' : 'image/jpeg';
    const enc = await encodeCanvas(out, mime, isPng ? undefined : 0.93);
    if (!enc) { toast('저장 파일을 만들지 못했어요. 다시 시도해 주세요.'); return; }
    const blob = enc.blob;

    const now = new Date();
    const filename = `retroon_${stampForFile(now)}.${enc.ext}`;   // 특수문자·한글·공백 없는 고정 파일명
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
      filterName: filter.name,
      ratio: state.ratio,
      memo: state.ratio === 'polaroid' ? state.memo.trim() : '',
      stamp: state.stamp,
      createdAt: now.getTime(),
    };
    try { await rollAdd(item); } catch (e) { memRoll.unshift(item); if (memRoll.length > MAX_ROLL) memRoll.length = MAX_ROLL; }
    await refreshRoll();
    flash();
    openSavedModal(enc, filename, out.width, out.height);
    const dims = out.width + '×' + out.height;
    if (isTaste) {
      toast(`PRO 맛보기 저장 완료 · ${isPng ? 'PNG' : 'JPG'} ${dims} · 다음 저장부터는 이용권이 필요해요`, 3600);
    } else {
      toast(`저장했어요 · ${isPng ? 'PNG' : 'JPG'} ${dims} · 필름롤에 담김`);
    }
  }

  function openProModal(f) {
    const proFilters = FILTERS.filter((x) => x.pro);
    proList.innerHTML = proFilters.map((x) => `<span class="pro-chip"><i style="--s1:${x.sw[0]};--s2:${x.sw[1]};--s3:${x.sw[2]}"></i>${x.name}</span>`).join('');
    proBackdrop.hidden = false;
    setTimeout(() => { try { proLater.focus(); } catch (e) { /* 무시 */ } }, 30);
  }
  function closePro() { proBackdrop.hidden = true; }
  proClose.addEventListener('click', closePro);
  proLater.addEventListener('click', closePro);
  proBackdrop.addEventListener('click', (e) => { if (e.target === proBackdrop) closePro(); });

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
  function updateSoundUI() {
    soundBtn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', state.sound ? '셔터음 끄기' : '셔터음 켜기');
    soundBtn.title = state.sound ? '셔터음 켜짐' : '셔터음 꺼짐';
  }
  soundBtn.addEventListener('click', () => {
    state.sound = !state.sound;
    savePrefs();
    updateSoundUI();
    if (state.sound) playShutterSound();
    toast(state.sound ? '셔터음을 켰어요.' : '셔터음을 껐어요.');
  });

  /* ════════════════════════════ 저장 형식 ════════════════════════════ */
  formatBtn.addEventListener('click', () => {
    state.format = state.format === 'jpg' ? 'png' : 'jpg';
    savePrefs();
    formatBtn.textContent = state.format.toUpperCase();
    toast(`저장 형식을 ${state.format.toUpperCase()}로 바꿨어요.`);
  });

  /* ════════════════════════════ 필름롤 (IndexedDB) ════════════════════════════ */
  const DB_NAME = 'retroon-roll', DB_STORE = 'photos';
  let dbPromise = null;
  let memRoll = [];
  let rollItems = [];

  function openDB() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('no-idb'));
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(DB_STORE)) {
            const os = db.createObjectStore(DB_STORE, { keyPath: 'id' });
            os.createIndex('createdAt', 'createdAt', { unique: false });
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
    rollTotal.textContent = items.length + '장';
    rollGrid.innerHTML = '';
    items.forEach((it) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'roll-item';
      b.dataset.id = it.id;
      b.setAttribute('aria-label', `${it.filterName} 사진 보기`);
      if (it.thumb) {
        const im = document.createElement('img');
        im.src = it.thumb;
        im.alt = '';
        im.loading = 'lazy';
        b.appendChild(im);
      }
      const sp = document.createElement('span');
      sp.className = 'rfname';
      sp.textContent = it.filterName;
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
    closeEraser();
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
    viewerDelete.textContent = '삭제';
  }
  function openViewer(it) {
    viewerItem = it;
    if (viewerUrl) URL.revokeObjectURL(viewerUrl);
    viewerUrl = it.blob ? URL.createObjectURL(it.blob) : it.thumb;
    viewerImg.src = viewerUrl;
    const d = new Date(it.createdAt);
    const RATIO_LABEL = { polaroid: '폴라로이드', newspaper: '신문 1면', bromide: '브로마이드', magazine: '잡지 표지', cassette: '카세트 자켓', cinema: '극장 포스터', cd: 'CD 라벨', timemachine: '타임머신' };
    const ratioTxt = RATIO_LABEL[it.ratio] || it.ratio;
    viewerMeta.textContent = `${it.filterName} · ${ratioTxt} · ${it.w}×${it.h} · ${d.getMonth() + 1}.${d.getDate()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}${it.memo ? ' · “' + it.memo + '”' : ''}`;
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
      triggerDownload(viewerItem.blob, `retroon_${stampForFile(new Date(viewerItem.createdAt))}.${ext}`);
      toast('사진을 기기에 저장했어요.');
    } else {
      toast('이 사진은 다시 저장할 수 없어요.');
    }
  });
  viewerDelete.addEventListener('click', async () => {
    if (!viewerItem) return;
    if (!deleteArmed) {
      deleteArmed = true;
      viewerDelete.classList.add('armed');
      viewerDelete.textContent = '한 번 더 누르면 삭제';
      clearTimeout(deleteTimer);
      deleteTimer = setTimeout(disarmDelete, 2800);
      return;
    }
    const id = viewerItem.id;
    try { await rollDelete(id); } catch (e) { memRoll = memRoll.filter((x) => x.id !== id); }
    closeViewer();
    await refreshRoll();
    toast('필름롤에서 지웠어요.');
  });

  /* ════════════════════════════ 키보드 ════════════════════════════ */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (savedBackdrop && !savedBackdrop.hidden) { closeSaved(); return; }
      if (!viewerBackdrop.hidden) { closeViewer(); return; }
      if (!proBackdrop.hidden) { closePro(); return; }
      if (rollOpen) { closeRoll(); return; }
      if (eraser.open) { closeEraser(); return; }
      if (sheetOpen) closeSheet();
    }
  });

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
    loadPrefs();
    buildFilters();
    buildCollageGrid();
    buildTmGrid();
    applyFilterDefaults(currentFilter());
    syncUI();
    updateSourceUI();
    updateLiveUI();
    updateCompareUI();
    updateSoundUI();
    fitViewfinder();
    drawPreview();
    refreshRoll();

    allSamplesReady().then(() => { if (!state.live) drawPreview(); });

    if (document.fonts && document.fonts.load) {
      try {
        document.fonts.load('700 48px Gaegu', '가나다라마바사 2026 겨울');
        Promise.all([
          document.fonts.load('800 48px "Nanum Myeongjo"', '추억일보 드디어 해냈다 겨울의 기적'),
          document.fonts.load('700 48px "Nanum Myeongjo"', '1986년 12월 19일 특종 단독'),
          document.fonts.load('400 24px "Nanum Myeongjo"', '어느덧 한 해가 저물어 간다'),
        ]).then(() => { if (!state.live) schedulePreview(); }).catch(() => {});
      } catch (e) { /* 무시 */ }
    }

    window.addEventListener('resize', () => { fitViewfinder(); });
    window.addEventListener('orientationchange', () => { setTimeout(fitViewfinder, 250); });

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => {});
      });
    }
  }

  init();
})();
