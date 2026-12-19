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

  const BASE_DIMS = { '3:4': [1080, 1440], '1:1': [1080, 1080], '9:16': [1080, 1920], 'polaroid': [1200, 1400] };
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
    grade: { exposure: 0, contrast: 0, saturation: 0, temperature: 0 },
    stamp: '98',
    ratio: '3:4',
    memo: '',
    format: 'jpg',
    sound: true,
    source: { kind: 'sample', index: 0 },
    compare: false,
    live: false,
    facing: 'environment',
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
  const sheetBackdrop = $('sheetBackdrop');
  const sheetTitle = $('sheetTitle');
  const sheetClose = $('sheetClose');
  const stabButtons = Array.from(document.querySelectorAll('.stab'));
  const panelEls = Array.from(document.querySelectorAll('.panel'));
  const toolButtons = Array.from(document.querySelectorAll('.tool'));

  const grainRange = $('grainRange'), grainVal = $('grainVal');
  const vignetteRange = $('vignetteRange'), vignetteVal = $('vignetteVal');
  const bloomRange = $('bloomRange'), bloomVal = $('bloomVal');
  const leakSeg = $('leakSeg'), leakVal = $('leakVal');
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

  function loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(LS_PREFS) || 'null');
      if (p && typeof p === 'object') {
        if (p.format === 'png' || p.format === 'jpg') state.format = p.format;
        if (p.sound === false) state.sound = false;
        if (p.stamp && STAMP_LABEL[p.stamp]) state.stamp = p.stamp;
        if (p.ratio && BASE_DIMS[p.ratio]) state.ratio = p.ratio;
        if (typeof p.memo === 'string') state.memo = p.memo.slice(0, 24);
      }
      proTasteUsed = localStorage.getItem(LS_TASTE) === '1';
    } catch (e) { /* 저장된 설정이 없거나 막혀 있으면 기본값 */ }
  }
  function savePrefs() {
    try {
      localStorage.setItem(LS_PREFS, JSON.stringify({ format: state.format, sound: state.sound, stamp: state.stamp, ratio: state.ratio, memo: state.memo }));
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

    if (L.polaroid) drawPolaroidPaper(ctx2d, L);

    const src = getSource();
    const work = ensureCanvas(workCv, L.pw, L.ph);
    const wctx = workCtx;
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    wctx.globalAlpha = 1;
    wctx.globalCompositeOperation = 'source-over';
    wctx.clearRect(0, 0, L.pw, L.ph);

    if (src) {
      drawCover(wctx, src, 0, 0, L.pw, L.ph, src.mirror);
      if (!compare) applyGrade(wctx, L.pw, L.ph);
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

    if (src && !compare) {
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
  }

  function updateToolDots() {
    const f = currentFilter();
    const fxDirty = state.fx.grain !== f.fx.grain || state.fx.vignette !== f.fx.vignette || state.fx.bloom !== f.fx.bloom || state.fx.leak !== f.fx.leak;
    const grDirty = !!(state.grade.exposure || state.grade.contrast || state.grade.saturation || state.grade.temperature);
    const stampDot = state.stamp !== '98';
    const frameDot = state.ratio !== '3:4' || !!state.memo.trim();
    const map = { fx: fxDirty, grade: grDirty, stamp: stampDot, frame: frameDot };
    toolButtons.forEach((b) => {
      const dot = b.querySelector('.tool-dot');
      if (dot) dot.hidden = !map[b.dataset.sheet];
    });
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
    // 프레임
    Array.from(ratioGrid.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.ratio === state.ratio;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    memoWrap.hidden = state.ratio !== 'polaroid';
    if (memoInput.value !== state.memo) memoInput.value = state.memo;
    memoCount.textContent = state.memo.length + '/24';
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
    state.grade = { exposure: 0, contrast: 0, saturation: 0, temperature: 0 };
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
  }

  function openSheet(tab) {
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

  toolButtons.forEach((b) => b.addEventListener('click', () => openSheet(b.dataset.sheet)));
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
    state.grade = { exposure: 0, contrast: 0, saturation: 0, temperature: 0 };
    syncUI();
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

  Array.from(ratioGrid.querySelectorAll('button')).forEach((b) => {
    b.addEventListener('click', () => {
      state.ratio = b.dataset.ratio;
      savePrefs();
      syncUI();
      fitViewfinder();
      schedulePreview();
    });
  });

  memoInput.addEventListener('input', () => {
    state.memo = memoInput.value.slice(0, 24);
    memoCount.textContent = state.memo.length + '/24';
    savePrefs();
    updateToolDots();
    schedulePreview();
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
    updateSourceUI();
    updateLiveUI();
    allSamplesReady().then(() => drawPreview());
    toast('샘플 사진을 바꿨어요.');
  }
  sourceBtn.addEventListener('click', cycleSource);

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
      updateSourceUI();
      drawPreview();
      toast('앨범 사진을 불러왔어요. 필름을 골라 보세요.');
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
  function canvasToBlob(canvas, mime, q) {
    return new Promise((resolve) => {
      if (canvas.toBlob) canvas.toBlob((b) => resolve(b), mime, q);
      else {
        try {
          const dataUrl = canvas.toDataURL(mime, q);
          const bin = atob(dataUrl.split(',')[1]);
          const arr = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: mime }));
        } catch (e) { resolve(null); }
      }
    });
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
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 20000);
  }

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
    const blob = await canvasToBlob(out, mime, isPng ? undefined : 0.93);
    if (!blob) { toast('저장 파일을 만들지 못했어요. 다시 시도해 주세요.'); return; }

    const now = new Date();
    const filename = `retroon_${stampForFile(now)}_${filter.id}.${isPng ? 'png' : 'jpg'}`;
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
    const ratioTxt = it.ratio === 'polaroid' ? '폴라로이드' : it.ratio;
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
      triggerDownload(viewerItem.blob, `retroon_${stampForFile(new Date(viewerItem.createdAt))}_${viewerItem.filterId}.${ext}`);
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
      if (!viewerBackdrop.hidden) { closeViewer(); return; }
      if (!proBackdrop.hidden) { closePro(); return; }
      if (rollOpen) { closeRoll(); return; }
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
      try { document.fonts.load('700 48px Gaegu', '가나다라마바사 2026 겨울'); } catch (e) { /* 무시 */ }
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
