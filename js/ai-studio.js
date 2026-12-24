/* 루미 — ✨ AI 스튜디오 (v23 · 온디바이스 체험판)
   ──────────────────────────────────────────────────────────────
   · 서버 AI가 아니다. 이 기기(브라우저) 안에서 실제 픽셀을 계산하는 '온디바이스 체험' 엔진이다.
     결과 상단에는 항상 작은 "온디바이스 체험" 배지가 붙는다(앱 UI 담당). 서버 전송 0 · 키 0 · 비용 0.
   · 4종 모두 진짜로 픽셀이 바뀐다(가짜 로딩·같은 사진 금지):
       1) upscale  — 2× 고품질 업스케일(최대 2160×2880) + 코어링 언샤프(엣지 선명 ↑ · 평면 노이즈 감쇠) + 미세 대비
       2) eraser   — 마스크 영역을 경계에서 안쪽으로 채우는 다중 패스 경계 확산(multi-pass diffusion) 인페인팅
       3) relight  — 키라이트 위치·프리셋·세기에 따른 픽셀별 거리 감쇠 조명 + 반대편 음영(falloff)
       4) stillcut — 5종 고유 픽셀 변환(홍콩 느와르 · 애니/만화 · 빈티지 잡지 표지 · 3D 피규어 · 흑백 시네마)
   · 나중에 정식 클라우드 AI API로 바꿀 때는 이 파일의 run() 안쪽만 교체하면 된다(단일 어댑터).
     apiConnected=false 는 "클라우드 AI API는 아직 연결되지 않았다"는 정직한 표시다. */
(function () {
  'use strict';

  var MODE = 'on-device-preview';
  var MAX_UP_W = 2160, MAX_UP_H = 2880;

  var ITEMS = [
    { id: 'upscale', icon: '🔍', i18n: 'ai.upscale', credits: 0, onDevice: true },
    { id: 'eraser', icon: '🩹', i18n: 'ai.eraser', credits: 0, onDevice: true },
    { id: 'relight', icon: '💡', i18n: 'ai.relight', credits: 0, onDevice: true },
    {
      id: 'stillcut', icon: '🎬', i18n: 'ai.stillcut', credits: 0, onDevice: true,
      presets: [
        { id: 'hknoir', i18n: 'ai.stillcut.p.hknoir' },
        { id: 'anime', i18n: 'ai.stillcut.p.anime' },
        { id: 'magazine', i18n: 'ai.stillcut.p.magazine' },
        { id: 'figure3d', i18n: 'ai.stillcut.p.figure3d' },
        { id: 'noirbw', i18n: 'ai.stillcut.p.noirbw' }
      ]
    }
  ];

  /* 조명 프리셋 3종 — light: 키라이트 색, shadow: 반대편 음영 색, radius: 빛 반경(사진 폭 기준), gain: 밝힘, ambient: 음영 감쇠, highlight: 하이라이트 */
  var RELIGHT_PRESETS = {
    golden:    { light: [1.00, 0.80, 0.54], shadow: [0.92, 0.93, 1.04], radius: 0.92, gain: 0.62, ambient: 0.42, highlight: 0.30, sat: 1.06 },
    moonlight: { light: [0.62, 0.80, 1.00], shadow: [0.80, 0.88, 1.08], radius: 0.95, gain: 0.50, ambient: 0.36, highlight: 0.22, sat: 0.96 },
    spotlight: { light: [1.00, 0.95, 0.86], shadow: [0.78, 0.79, 0.84], radius: 0.55, gain: 0.90, ambient: 0.55, highlight: 0.45, sat: 0.98 }
  };
  var STILLCUT_PRESETS = ['hknoir', 'anime', 'magazine', 'figure3d', 'noirbw'];

  /* ── 공통 유틸 ── */
  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w) || 1);
    c.height = Math.max(1, Math.round(h) || 1);
    return c;
  }
  function ctx2d(c) {
    return c.getContext('2d', { willReadFrequently: true });
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smoothstep(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  /* 3×3 박스 블러(분리형) — src/dst 가 같아도 안전(가로→tmp, 세로→dst) */
  function boxBlurPlane(src, dst, tmp, w, h) {
    var x, y, o, c, l, r, u, d;
    for (y = 0; y < h; y++) {
      o = y * w;
      for (x = 0; x < w; x++) {
        c = src[o + x];
        l = x > 0 ? src[o + x - 1] : c;
        r = x < w - 1 ? src[o + x + 1] : c;
        tmp[o + x] = (l + c + r + 1) / 3 | 0;
      }
    }
    for (y = 0; y < h; y++) {
      o = y * w;
      u = y > 0 ? o - w : o;
      d = y < h - 1 ? o + w : o;
      for (x = 0; x < w; x++) {
        dst[o + x] = (tmp[u + x] + tmp[o + x] + tmp[d + x] + 1) / 3 | 0;
      }
    }
  }

  /* ════════════════════════════════════════════════════════════════
     1) 🔍 초정밀 2× 업스케일 복원
        · 실제 2배 해상도(최대 2160×2880 상한) · 고품질 업스케일
        · v21 코어링 언샤프: |휘도 디테일| ≤10 평면은 국소 평균 쪽으로 36% 감쇠(노이즈 ↓),
          ≥22 뚜렷한 엣지는 0.58 언샤프(선명 ↑), 그 사이는 부드럽게 보간
        · 미세 대비 S커브(+4.5%) · 채도(+5%)  ════════════════════════════════════════════════════════════════ */
  function upscale(input) {
    var src = input.canvas;
    var sw = src.width, sh = src.height;
    var sc = Math.min(2, MAX_UP_W / sw, MAX_UP_H / sh);
    var dw = Math.max(1, Math.round(sw * sc)), dh = Math.max(1, Math.round(sh * sc));
    var out = makeCanvas(dw, dh);
    var ox = ctx2d(out);
    ox.imageSmoothingEnabled = true;
    ox.imageSmoothingQuality = 'high';
    ox.drawImage(src, 0, 0, sw, sh, 0, 0, dw, dh);

    var img = ox.getImageData(0, 0, dw, dh);
    var d = img.data;
    var N = dw * dh;
    var i, p, x, y, o;
    var lum = new Uint8Array(N), bl = new Uint8Array(N), bl2 = new Uint8Array(N), tmp = new Uint8Array(N);
    var br = new Uint8Array(N), bg = new Uint8Array(N), bb = new Uint8Array(N), tr = new Uint8Array(N);

    for (i = 0, p = 0; i < N; i++, p += 4) {
      lum[i] = (d[p] * 77 + d[p + 1] * 150 + d[p + 2] * 29) >> 8;
      br[i] = d[p]; bg[i] = d[p + 1]; bb[i] = d[p + 2];
    }
    boxBlurPlane(lum, bl, tmp, dw, dh);            /* 3×3 — 평면 판정·노이즈 감쇠용 */
    bl2.set(bl); boxBlurPlane(bl2, bl2, tmp, dw, dh);  /* 2패스 박스(≈5×5) — 2배 업스케일 뒤 넓어진 엣지 전이를 읽는 언샤프 디테일 */
    boxBlurPlane(br, br, tr, dw, dh);
    boxBlurPlane(bg, bg, tr, dw, dh);
    boxBlurPlane(bb, bb, tr, dw, dh);

    for (i = 0, p = 0; i < N; i++, p += 4) {
      var dl = lum[i] - bl2[i];
      var ad = dl < 0 ? -dl : dl;
      var r = d[p], g = d[p + 1], b = d[p + 2];
      if (ad <= 12) {
        /* 평면 — 노이즈를 3×3 국소 평균 쪽으로 36% 감쇠 */
        r += (r - br[i]) * -0.36;
        g += (g - bg[i]) * -0.36;
        b += (b - bb[i]) * -0.36;
      } else {
        /* 엣지 — 코어링 언샤프: ad 12→24 사이는 부드럽게, 24 이상은 휘도 디테일 0.75 를 더한다 */
        var tt = ad >= 24 ? 1 : smoothstep(12, 24, ad);
        var kd = -0.36 * (1 - tt), ks = 0.75 * tt;
        r += (r - br[i]) * kd + dl * ks;
        g += (g - bg[i]) * kd + dl * ks;
        b += (b - bb[i]) * kd + dl * ks;
      }
      /* 채도 +5% · 미세 대비 +4.5% */
      var y2 = 0.299 * r + 0.587 * g + 0.114 * b;
      r = y2 + (r - y2) * 1.05; g = y2 + (g - y2) * 1.05; b = y2 + (b - y2) * 1.05;
      r = 128 + (r - 128) * 1.045; g = 128 + (g - 128) * 1.045; b = 128 + (b - 128) * 1.045;
      d[p] = r < 0 ? 0 : r > 255 ? 255 : r;
      d[p + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      d[p + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
    ox.putImageData(img, 0, 0);
    return {
      canvas: out,
      meta: { srcW: sw, srcH: sh, w: dw, h: dh, scale: +(dw / sw).toFixed(2), capped: (sw * 2 > MAX_UP_W || sh * 2 > MAX_UP_H) }
    };
  }

  /* ════════════════════════════════════════════════════════════════
     2) 🩹 터치 마법 지우개 — 다중 패스 경계 확산 인페인팅
        · 마스크(alpha ≥ 24)를 경계부터 한 겹씩 안쪽으로 채우고(BFS 레이어 = 다중 패스),
          채운 뒤 경계 확산 평활(28회 Gauss-Seidel)로 이음새를 없앤다.
        · 마스크 가장자리 alpha 로 원본과 부드럽게 페더 블렌딩  ════════════════════════════════════════════════════════════════ */
  function inpaint(input) {
    var src = input.canvas;
    var w = src.width, h = src.height;
    var mask = input.mask;
    var out = makeCanvas(w, h);
    var ox = ctx2d(out);
    ox.drawImage(src, 0, 0);
    if (!mask) return { canvas: out, meta: { masked: 0, passes: 0 } };
    var img = ox.getImageData(0, 0, w, h);
    var d = img.data;
    var md = ctx2d(mask).getImageData(0, 0, w, h).data;
    var N = w * h;
    var masked = new Uint8Array(N);
    var known = new Uint8Array(N);
    var minX = w, minY = h, maxX = -1, maxY = -1;
    var i, x, y, ro;
    for (y = 0; y < h; y++) {
      ro = y * w;
      for (x = 0; x < w; x++) {
        if (md[(ro + x) * 4 + 3] >= 24) {
          masked[ro + x] = 1;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        } else {
          known[ro + x] = 1;
        }
      }
    }
    if (maxX < 0) return { canvas: out, meta: { masked: 0, passes: 0 } };

    /* 페더용 — 마스크 경계의 원본 픽셀을 bbox 만큼 백업 */
    var bx0 = Math.max(0, minX - 1), bz0 = Math.max(0, minY - 1);
    var bx1 = Math.min(w - 1, maxX + 1), bz1 = Math.min(h - 1, maxY + 1);
    var bw = bx1 - bx0 + 1, bh = bz1 - bz0 + 1;
    var orig = new Uint8ClampedArray(bw * bh * 4);
    for (y = bz0; y <= bz1; y++) {
      var so = (y * w + bx0) * 4;
      orig.set(d.subarray(so, so + bw * 4), (y - bz0) * bw * 4);
    }

    var DX = [-1, 0, 1, -1, 1, -1, 0, 1];
    var DY = [-1, -1, -1, 0, 0, 1, 1, 1];
    var DW = [0.7071, 1, 0.7071, 1, 1, 0.7071, 1, 0.7071];
    var inQ = new Uint8Array(N);
    var cur = [];
    var k, nx, ny, nid;
    for (y = minY; y <= maxY; y++) {
      for (x = minX; x <= maxX; x++) {
        var idx = y * w + x;
        if (!masked[idx]) continue;
        var has = 0;
        for (k = 0; k < 8; k++) {
          nx = x + DX[k]; ny = y + DY[k];
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          if (known[ny * w + nx]) { has = 1; break; }
        }
        if (has) { cur.push(idx); inQ[idx] = 1; }
      }
    }

    var passes = 0, filled = 0;
    while (cur.length && passes < 4000) {
      passes++;
      var vals = new Float32Array(cur.length * 3);
      var ci, id, cx, cy, k2, wt, np, sr, sg, sb, sw;
      for (ci = 0; ci < cur.length; ci++) {
        id = cur[ci];
        cx = id % w; cy = (id / w) | 0;
        sr = 0; sg = 0; sb = 0; sw = 0;
        for (k2 = 0; k2 < 8; k2++) {
          nx = cx + DX[k2]; ny = cy + DY[k2];
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          nid = ny * w + nx;
          if (!known[nid]) continue;
          wt = DW[k2];
          np = nid * 4;
          sr += d[np] * wt; sg += d[np + 1] * wt; sb += d[np + 2] * wt; sw += wt;
        }
        if (sw > 0) { vals[ci * 3] = sr / sw; vals[ci * 3 + 1] = sg / sw; vals[ci * 3 + 2] = sb / sw; }
      }
      var next = [];
      for (ci = 0; ci < cur.length; ci++) {
        id = cur[ci];
        np = id * 4;
        d[np] = vals[ci * 3]; d[np + 1] = vals[ci * 3 + 1]; d[np + 2] = vals[ci * 3 + 2]; d[np + 3] = 255;
        known[id] = 1; filled++;
        cx = id % w; cy = (id / w) | 0;
        for (k2 = 0; k2 < 8; k2++) {
          nx = cx + DX[k2]; ny = cy + DY[k2];
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          nid = ny * w + nx;
          if (masked[nid] && !known[nid] && !inQ[nid]) { inQ[nid] = 1; next.push(nid); }
        }
      }
      for (ci = 0; ci < cur.length; ci++) inQ[cur[ci]] = 0;
      cur = next;
    }

    /* 경계 확산 평활 — 채운 영역 안에서 4이웃(가중 2)+대각(가중 1) 평균을 28회 반복(가우스-자이델) */
    var ex0 = Math.max(1, minX), ex1 = Math.min(w - 2, maxX);
    var ey0 = Math.max(1, minY), ey1 = Math.min(h - 2, maxY);
    var it, ix, pL, pR, pU, pD, rowB;
    for (it = 0; it < 28; it++) {
      for (y = ey0; y <= ey1; y++) {
        rowB = y * w;
        for (x = ex0; x <= ex1; x++) {
          ix = rowB + x;
          if (!masked[ix]) continue;
          var pp = ix * 4;
          pL = pp - 4; pR = pp + 4; pU = pp - w * 4; pD = pp + w * 4;
          d[pp] = ((d[pL] + d[pR] + d[pU] + d[pD]) * 2 + d[pU - 4] + d[pU + 4] + d[pD - 4] + d[pD + 4]) / 12;
          d[pp + 1] = ((d[pL + 1] + d[pR + 1] + d[pU + 1] + d[pD + 1]) * 2 + d[pU - 3] + d[pU + 5] + d[pD - 3] + d[pD + 5]) / 12;
          d[pp + 2] = ((d[pL + 2] + d[pR + 2] + d[pU + 2] + d[pD + 2]) * 2 + d[pU - 2] + d[pU + 6] + d[pD - 2] + d[pD + 6]) / 12;
        }
      }
    }

    /* 마스크 가장자리 페더 블렌딩 */
    for (y = minY; y <= maxY; y++) {
      for (x = minX; x <= maxX; x++) {
        ix = y * w + x;
        if (!masked[ix]) continue;
        var a = clamp((md[ix * 4 + 3] - 20) / 90, 0, 1);
        if (a >= 0.999) continue;
        var oo = ((y - bz0) * bw + (x - bx0)) * 4;
        var q = ix * 4;
        d[q] = orig[oo] * (1 - a) + d[q] * a;
        d[q + 1] = orig[oo + 1] * (1 - a) + d[q + 1] * a;
        d[q + 2] = orig[oo + 2] * (1 - a) + d[q + 2] * a;
      }
    }
    ox.putImageData(img, 0, 0);
    return { canvas: out, meta: { masked: filled, passes: passes } };
  }

  /* ════════════════════════════════════════════════════════════════
     3) 💡 스튜디오 조명 리라이팅
        · 빛 위치(lightX, lightY 0~1)에서의 거리 감쇠(부드러운 콘 감쇠) + 반대편 자연스러운 음영(falloff)
        · 프리셋 3종(골든아워·달빛·스포트라이트) · 세기 0~100%
        · 1080px 이하에서는 전체 해상도 한 번에 계산 가능(드래그 중엔 미리보기 해상도로 실시간)  ════════════════════════════════════════════════════════════════ */
  function relight(input) {
    var src = input.canvas;
    var w = src.width, h = src.height;
    var out = makeCanvas(w, h);
    var ox = ctx2d(out);
    ox.drawImage(src, 0, 0);
    var img = ox.getImageData(0, 0, w, h);
    var d = img.data;
    var P = RELIGHT_PRESETS[input.preset] || RELIGHT_PRESETS.golden;
    var inten = clamp((input.intensity == null ? 70 : input.intensity) / 100, 0, 1);
    var lx = clamp(input.lightX == null ? 0.32 : input.lightX, 0, 1);
    var ly = clamp(input.lightY == null ? 0.30 : input.lightY, 0, 1);
    var rad = P.radius * 0.9;
    var invRad = 1 / rad;
    var hw = h / w, iw = 1 / w, ih = 1 / h;
    var dx2 = new Float32Array(w);
    var x, y;
    for (x = 0; x < w; x++) {
      var ux = ((x + 0.5) * iw - lx);
      dx2[x] = ux * ux;
    }
    var lr = P.light[0], lg = P.light[1], lb = P.light[2];
    var sr0 = P.shadow[0], sg0 = P.shadow[1], sb0 = P.shadow[2];
    var gain = P.gain, amb = P.ambient, hl = P.highlight, sat = P.sat;
    var p = 0, o = 0;
    for (y = 0; y < h; y++) {
      var uy = ((y + 0.5) * ih - ly) * hw;
      var dy2 = uy * uy;
      for (x = 0; x < w; x++, p += 4) {
        var dist = Math.sqrt(dx2[x] + dy2) * invRad;
        var t = dist >= 1 ? 0 : 1 - dist;
        t = t * t * (3 - 2 * t);
        var lit = t * inten;
        var sh = (1 - t) * inten;
        var a = 1 - amb * sh;
        var g = lit * gain;
        var kR = a * (1 + g * lr) * (1 - sh * (1 - sr0));
        var kG = a * (1 + g * lg) * (1 - sh * (1 - sg0));
        var kB = a * (1 + g * lb) * (1 - sh * (1 - sb0));
        var sp = lit * lit * lit * hl * 255;
        var r = d[p] * kR + sp * lr;
        var gg = d[p + 1] * kG + sp * lg;
        var b = d[p + 2] * kB + sp * lb;
        if (sat !== 1) {
          var y2 = 0.299 * r + 0.587 * gg + 0.114 * b;
          r = y2 + (r - y2) * sat; gg = y2 + (gg - y2) * sat; b = y2 + (b - y2) * sat;
        }
        d[p] = r < 0 ? 0 : r > 255 ? 255 : r;
        d[p + 1] = gg < 0 ? 0 : gg > 255 ? 255 : gg;
        d[p + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
      }
    }
    ox.putImageData(img, 0, 0);
    return { canvas: out, meta: { preset: input.preset || 'golden', intensity: Math.round(inten * 100), lightX: +lx.toFixed(3), lightY: +ly.toFixed(3) } };
  }

  /* ════════════════════════════════════════════════════════════════
     4) 🎬 영화 스틸컷 5종 — 각각 고유한 실제 픽셀 변환  ════════════════════════════════════════════════════════════════ */
  function freshData(src) {
    var w = src.width, h = src.height;
    var out = makeCanvas(w, h);
    var ox = ctx2d(out);
    ox.drawImage(src, 0, 0);
    var img = ox.getImageData(0, 0, w, h);
    return { out: out, ox: ox, img: img, d: img.data, w: w, h: h, N: w * h };
  }

  /* (a) 90년대 홍콩 느와르 — 딥 청록 섀도우 + 따뜻한 마젠타/엠버 하이라이트 + 강렬한 콘트라스트 + 가벼운 극장 레터박스 */
  function stillHkNoir(src) {
    var f = freshData(src), d = f.d, w = f.w, h = f.h, N = f.N;
    var i, p;
    for (i = 0, p = 0; i < N; i++, p += 4) {
      var r = 128 + (d[p] - 128) * 1.32;
      var g = 128 + (d[p + 1] - 128) * 1.32;
      var b = 128 + (d[p + 2] - 128) * 1.32;
      r = r < 0 ? 0 : r > 255 ? 255 : r;
      g = g < 0 ? 0 : g > 255 ? 255 : g;
      b = b < 0 ? 0 : b > 255 ? 255 : b;
      var l = clamp((0.299 * r + 0.587 * g + 0.114 * b) / 255, 0, 1);
      var shw = (1 - l) * (1 - l), hiw = l * l;
      /* 청록 섀도우 */
      r *= 1 - 0.24 * shw;
      g *= 1 + 0.05 * shw;
      b *= 1 + 0.18 * shw;
      /* 마젠타/엠버 하이라이트 */
      r *= 1 + 0.20 * hiw;
      g *= 1 + 0.02 * hiw;
      b *= 1 + 0.07 * hiw;
      /* 채도 +16% */
      var l2 = 0.299 * r + 0.587 * g + 0.114 * b;
      r = l2 + (r - l2) * 1.16;
      g = l2 + (g - l2) * 1.16;
      b = l2 + (b - l2) * 1.16;
      /* 비네트 */
      var px = i % w, py = (i / w) | 0;
      var vx = (px / w - 0.5) * 2, vy = (py / h - 0.5) * 2;
      var vg = 1 - 0.16 * (vx * vx + vy * vy);
      r *= vg; g *= vg; b *= vg;
      d[p] = r < 0 ? 0 : r > 255 ? 255 : r;
      d[p + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      d[p + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
    f.ox.putImageData(f.img, 0, 0);
    /* 가벼운 극장 레터박스 */
    var bar = Math.round(h * 0.055);
    f.ox.fillStyle = '#050507';
    f.ox.fillRect(0, 0, w, bar);
    f.ox.fillRect(0, h - bar, w, bar);
    return f.out;
  }

  /* (b) 감성 애니·만화 — 3×3 소프트 평면 + 소프트 포스터라이즈(5단계 색면) + Sobel 엣지 잉크 윤곽선 */
  function softPoster(v, levels) {
    var qx = clamp(v, 0, 255) / 255 * (levels - 1);
    var ff = Math.floor(qx), fr = qx - ff;
    var qq = ff + smoothstep(0.32, 0.68, fr);
    if (qq > levels - 1) qq = levels - 1;
    return qq / (levels - 1) * 255;
  }
  function stillAnime(src) {
    var f = freshData(src), w = f.w, h = f.h, N = f.N;
    var sr = new Uint8Array(N), sg = new Uint8Array(N), sb = new Uint8Array(N), tmp = new Uint8Array(N);
    var lum = new Uint8Array(N);
    var i, p;
    for (i = 0, p = 0; i < N; i++, p += 4) { sr[i] = f.d[p]; sg[i] = f.d[p + 1]; sb[i] = f.d[p + 2]; }
    /* 2패스 3×3 소프트 평면 — 목재·천 같은 미세 질감을 색면으로 뭉치고 윤곽선만 남긴다 */
    boxBlurPlane(sr, sr, tmp, w, h);
    boxBlurPlane(sg, sg, tmp, w, h);
    boxBlurPlane(sb, sb, tmp, w, h);
    boxBlurPlane(sr, sr, tmp, w, h);
    boxBlurPlane(sg, sg, tmp, w, h);
    boxBlurPlane(sb, sb, tmp, w, h);
    for (i = 0; i < N; i++) lum[i] = (sr[i] * 77 + sg[i] * 150 + sb[i] * 29) >> 8;
    /* Sobel 엣지 크기 */
    var mag = new Uint16Array(N);
    var x, y, o;
    for (y = 1; y < h - 1; y++) {
      o = y * w;
      for (x = 1; x < w - 1; x++) {
        var ix = o + x;
        var gx = (lum[ix - w + 1] + 2 * lum[ix + 1] + lum[ix + w + 1]) - (lum[ix - w - 1] + 2 * lum[ix - 1] + lum[ix + w - 1]);
        var gy = (lum[ix + w - 1] + 2 * lum[ix + w] + lum[ix + w + 1]) - (lum[ix - w - 1] + 2 * lum[ix - w] + lum[ix - w + 1]);
        var m = Math.sqrt(gx * gx + gy * gy);
        mag[ix] = m > 65535 ? 65535 : m;
      }
    }
    var LEVELS = 5;
    for (y = 0; y < h; y++) {
      o = y * w;
      for (x = 0; x < w; x++) {
        i = o + x; p = i * 4;
        var r0 = sr[i], g0 = sg[i], b0 = sb[i];
        /* 채도 +32% · 밝기 +4% */
        var l0 = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        r0 = (l0 + (r0 - l0) * 1.32) * 1.04;
        g0 = (l0 + (g0 - l0) * 1.32) * 1.04;
        b0 = (l0 + (b0 - l0) * 1.32) * 1.04;
        var r = softPoster(r0, LEVELS), g = softPoster(g0, LEVELS), b = softPoster(b0, LEVELS);
        /* 엣지 잉크 윤곽선 */
        var mm = (x === 0 || y === 0 || x === w - 1 || y === h - 1) ? (mag[o + Math.min(Math.max(x, 1), w - 2)] || 0) : mag[i];
        var e = smoothstep(120, 340, mm);
        var ink = clamp(e * 1.12, 0, 1);
        r = r * (1 - ink) + 24 * ink;
        g = g * (1 - ink) + 20 * ink;
        b = b * (1 - ink) + 34 * ink;
        f.d[p] = r; f.d[p + 1] = g; f.d[p + 2] = b;
      }
    }
    f.ox.putImageData(f.img, 0, 0);
    return f.out;
  }

  /* 트래킹(자간) 텍스트 — 가운데 정렬 */
  function trackedText(x, text, cx, y, tracking) {
    var chars = String(text).split('');
    var total = 0, i;
    for (i = 0; i < chars.length; i++) total += x.measureText(chars[i]).width;
    total += tracking * Math.max(0, chars.length - 1);
    var px = cx - total / 2;
    var prevAlign = x.textAlign;
    x.textAlign = 'left';
    for (i = 0; i < chars.length; i++) {
      x.fillText(chars[i], px, y);
      px += x.measureText(chars[i]).width + tracking;
    }
    x.textAlign = prevAlign;
  }
  function drawBarcode(x, bx, by, bw, bh, seed) {
    x.save();
    x.fillStyle = '#fffdf8';
    x.fillRect(bx, by, bw, bh);
    var s = seed || 424242;
    var rnd = function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    x.fillStyle = '#141416';
    var cx = bx + bw * 0.08;
    while (cx < bx + bw * 0.92) {
      var ww = bw * (0.012 + rnd() * 0.034);
      if (cx + ww > bx + bw * 0.92) break;
      x.fillRect(cx, by + bh * 0.14, ww, bh * 0.62);
      cx += ww + bw * (0.012 + rnd() * 0.022);
    }
    x.restore();
  }

  /* (c) 빈티지 잡지 표지 — 매거진 톤 색보정 + 깨끗한 타이포(LUMI · ISSUE 01 · 미니멀 에디토리얼 프레임) */
  function stillMagazine(src) {
    var f = freshData(src), d = f.d, w = f.w, h = f.h, N = f.N;
    var cx = w / 2, cy = h / 2;
    var maxR = Math.sqrt(cx * cx + cy * cy);
    var x, y, i, p, dx, dy;
    for (y = 0, i = 0, p = 0; y < h; y++) {
      dy = (y - cy) / maxR;
      for (x = 0; x < w; x++, i++, p += 4) {
        var r = 136 + (d[p] - 128) * 0.93;
        var g = 132 + (d[p + 1] - 128) * 0.93;
        var b = 122 + (d[p + 2] - 128) * 0.93;
        var l = 0.299 * r + 0.587 * g + 0.114 * b;
        r = l + (r - l) * 0.90;
        g = l + (g - l) * 0.90;
        b = l + (b - l) * 0.90;
        dx = (x - cx) / maxR;
        var vg = 1 - 0.16 * (dx * dx + dy * dy);
        r *= vg; g *= vg; b *= vg;
        d[p] = r < 0 ? 0 : r > 255 ? 255 : r;
        d[p + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
        d[p + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
      }
    }
    f.ox.putImageData(f.img, 0, 0);
    var x2 = f.ox;
    var s = w / 1080;
    var mx = 30 * s;
    /* 미니멀 에디토리얼 프레임 */
    x2.strokeStyle = 'rgba(255,253,248,0.82)';
    x2.lineWidth = Math.max(1.4, 2.2 * s);
    x2.strokeRect(mx, mx, w - mx * 2, h - mx * 2);

    x2.textBaseline = 'alphabetic';
    x2.fillStyle = 'rgba(255,253,248,0.94)';
    x2.shadowColor = 'rgba(0,0,0,0.32)';
    x2.shadowBlur = 8 * s;
    /* 상단 작은 호수 표기 */
    x2.font = '700 ' + Math.round(20 * s) + 'px Pretendard, "Noto Sans KR", sans-serif';
    x2.textAlign = 'left';
    x2.fillText('THE RETRO ISSUE', mx + 30 * s, mx + 44 * s);
    x2.textAlign = 'right';
    x2.fillText('No.01 · 2026', w - mx - 30 * s, mx + 44 * s);

    /* 마스트헤드 LUMI */
    var mf = Math.round(Math.min(w * 0.205, h * 0.185));
    x2.font = '700 ' + mf + 'px "Playfair Display", "Nanum Myeongjo", Georgia, serif';
    x2.fillStyle = '#fffdf8';
    x2.shadowBlur = mf * 0.07;
    x2.shadowOffsetY = mf * 0.02;
    trackedText(x2, 'LUMI', cx, mx + 30 * s + mf * 1.02, mf * 0.055);
    x2.shadowColor = 'transparent';
    x2.shadowBlur = 0;
    x2.shadowOffsetY = 0;

    /* ISSUE 01 — VINTAGE EDITION */
    var iy = mx + 30 * s + mf * 1.30;
    x2.strokeStyle = 'rgba(255,253,248,0.72)';
    x2.lineWidth = Math.max(1, 1.4 * s);
    x2.beginPath(); x2.moveTo(mx + 34 * s, iy - 10 * s); x2.lineTo(w - mx - 34 * s, iy - 10 * s); x2.stroke();
    x2.font = '700 ' + Math.round(19 * s) + 'px Pretendard, "Noto Sans KR", sans-serif';
    x2.fillStyle = 'rgba(255,253,248,0.95)';
    x2.shadowColor = 'rgba(0,0,0,0.35)';
    x2.shadowBlur = 6 * s;
    trackedText(x2, 'ISSUE 01 — VINTAGE EDITION', cx, iy + 20 * s, 6.5 * s);
    x2.shadowColor = 'transparent';
    x2.shadowBlur = 0;

    /* 하단 커버라인 */
    var baseY = h - mx - 62 * s;
    x2.textAlign = 'left';
    x2.font = '800 ' + Math.round(46 * s) + 'px Pretendard, "Noto Sans KR", sans-serif';
    x2.fillStyle = '#fffdf8';
    x2.shadowColor = 'rgba(0,0,0,0.38)';
    x2.shadowBlur = 10 * s;
    x2.fillText('THE FILM ISSUE', mx + 30 * s, baseY);
    x2.font = '600 ' + Math.round(18 * s) + 'px Pretendard, "Noto Sans KR", sans-serif';
    x2.fillText('GOLDEN HOUR, CAPTURED FOREVER', mx + 30 * s, baseY + 28 * s);
    x2.shadowColor = 'transparent';
    x2.shadowBlur = 0;

    /* 바코드 · 가격 */
    var bw = 118 * s, bh = 44 * s;
    var bx = w - mx - 32 * s - bw, by = baseY - 84 * s;
    drawBarcode(x2, bx, by, bw, bh, 990117);
    x2.font = '700 ' + Math.round(15 * s) + 'px Pretendard, sans-serif';
    x2.fillStyle = 'rgba(255,253,248,0.95)';
    x2.textAlign = 'right';
    x2.fillText('$9.00', bx + bw, by - 8 * s);
    return f.out;
  }

  /* (d) 3D 피규어 — 부드러운 하이라이트 글로스 + 색면 정리(클레이 스무딩) + 얕은 심도(주변부 미세 보케 블러) */
  function stillFigure3d(src) {
    var f = freshData(src), w = f.w, h = f.h, N = f.N;
    var r0 = new Uint8Array(N), g0 = new Uint8Array(N), b0 = new Uint8Array(N);
    var sr = new Uint8Array(N), sg = new Uint8Array(N), sb = new Uint8Array(N);
    var br = new Uint8Array(N), bg = new Uint8Array(N), bb = new Uint8Array(N);
    var tmp = new Uint8Array(N);
    var i, p;
    for (i = 0, p = 0; i < N; i++, p += 4) { r0[i] = f.d[p]; g0[i] = f.d[p + 1]; b0[i] = f.d[p + 2]; }
    sr.set(r0); sg.set(g0); sb.set(b0);
    /* 클레이 스무딩 — 3×3 박스 2패스 */
    boxBlurPlane(sr, sr, tmp, w, h); boxBlurPlane(sr, sr, tmp, w, h);
    boxBlurPlane(sg, sg, tmp, w, h); boxBlurPlane(sg, sg, tmp, w, h);
    boxBlurPlane(sb, sb, tmp, w, h); boxBlurPlane(sb, sb, tmp, w, h);
    /* 주변부 보케용 더 깊은 블러 */
    br.set(sr); bg.set(sg); bb.set(sb);
    for (var k = 0; k < 9; k++) {
      boxBlurPlane(br, br, tmp, w, h); boxBlurPlane(bg, bg, tmp, w, h); boxBlurPlane(bb, bb, tmp, w, h);
    }
    var cx = w / 2, cy = h / 2;
    var x, y, o;
    for (y = 0; y < h; y++) {
      o = y * w;
      var ny = ((y + 0.5) / h - 0.25) * (h / w);
      for (x = 0; x < w; x++) {
        i = o + x; p = i * 4;
        var nx = (x + 0.5) / w - 0.30;
        /* 클레이 베이스(원본 48% + 스무스 52%) */
        var rr = r0[i] * 0.48 + sr[i] * 0.52;
        var gg = g0[i] * 0.48 + sg[i] * 0.52;
        var bbv = b0[i] * 0.48 + sb[i] * 0.52;
        /* 채도 +22% · 밝기 +6% · 부드러운 대비 */
        var l = 0.299 * rr + 0.587 * gg + 0.114 * bbv;
        rr = (l + (rr - l) * 1.22) * 1.06;
        gg = (l + (gg - l) * 1.22) * 1.06;
        bbv = (l + (bbv - l) * 1.22) * 1.06;
        rr = 128 + (rr - 128) * 1.04;
        gg = 128 + (gg - 128) * 1.04;
        bbv = 128 + (bbv - 128) * 1.04;
        /* 글로스 하이라이트 — 좌상단 키라이트 */
        var ld = Math.sqrt(nx * nx + ny * ny) / 0.62;
        var lh = ld >= 1 ? 0 : 1 - ld;
        var ln = clamp(l / 255, 0, 1);
        var spec = ln * ln * lh * 78;
        rr += spec; gg += spec * 0.96; bbv += spec * 0.88;
        /* 림 라이트 — 오른쪽 가장자리 */
        var rim = smoothstep(0.78, 0.99, x / w) * (1 - ln * 0.5) * 26;
        rr += rim * 0.9; gg += rim * 0.95; bbv += rim;
        /* 얕은 심도 — 중앙은 선명, 주변부는 보케 */
        var rn = Math.sqrt(((x - cx) / (w * 0.5)) * ((x - cx) / (w * 0.5)) + ((y - cy) / (h * 0.5)) * ((y - cy) / (h * 0.5)));
        var dof = smoothstep(0.62, 1.06, rn);
        if (dof > 0.001) {
          rr = rr * (1 - dof) + br[i] * 1.04 * dof;
          gg = gg * (1 - dof) + bg[i] * 1.04 * dof;
          bbv = bbv * (1 - dof) + bb[i] * 1.04 * dof;
        }
        f.d[p] = rr < 0 ? 0 : rr > 255 ? 255 : rr;
        f.d[p + 1] = gg < 0 ? 0 : gg > 255 ? 255 : gg;
        f.d[p + 2] = bbv < 0 ? 0 : bbv > 255 ? 255 : bbv;
      }
    }
    f.ox.putImageData(f.img, 0, 0);
    return f.out;
  }

  /* (e) 클래식 흑백 시네마 — 2.39:1 시네마스코프 레터박스 + 진한 은염 흑백 S-커브 대비 */
  function stillNoirBw(src) {
    var f = freshData(src), d = f.d, w = f.w, h = f.h, N = f.N;
    var cx = w / 2, cy = h / 2;
    var maxR = Math.sqrt(cx * cx + cy * cy);
    var seed = 987654321;
    var rnd = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    var x, y, i, p;
    for (y = 0, i = 0, p = 0; y < h; y++) {
      var dy = (y - cy) / maxR;
      for (x = 0; x < w; x++, i++, p += 4) {
        var raw = (0.44 * d[p] + 0.42 * d[p + 1] + 0.14 * d[p + 2]) / 255;   /* 레드 필터 흑백 */
        var x0 = clamp((raw - 0.5) * 1.36 + 0.5, 0, 1);
        /* 은염 S-커브 — smoothstep 55% + 선형 45% */
        x0 = x0 * x0 * (3 - 2 * x0) * 0.55 + x0 * 0.45;
        var v = x0 * 255;
        v += (rnd() - 0.5) * 14;                    /* 필름 그레인 */
        var dx = (x - cx) / maxR;
        v *= 1 - 0.30 * (dx * dx + dy * dy);         /* 비네트 */
        v = v < 0 ? 0 : v > 255 ? 255 : v;
        d[p] = v; d[p + 1] = v; d[p + 2] = v; d[p + 3] = 255;
      }
    }
    f.ox.putImageData(f.img, 0, 0);
    /* 2.39:1 시네마스코프 레터박스 — 중앙 밴드만 크롭해 블랙 바 위에 표시 */
    var band = Math.round(w / 2.39);
    if (band < h - 4) {
      var top = Math.round((h - band) / 2);
      var cropH = Math.round(w / 2.39);
      if (cropH > h) cropH = h;
      var sy = Math.round((h - cropH) / 2);
      var fin = makeCanvas(w, h);
      var fx = ctx2d(fin);
      fx.fillStyle = '#050506';
      fx.fillRect(0, 0, w, h);
      fx.imageSmoothingEnabled = true;
      fx.imageSmoothingQuality = 'high';
      fx.drawImage(f.out, 0, sy, w, cropH, 0, top, w, band);
      return fin;
    }
    return f.out;
  }

  function stillcut(input) {
    var preset = input.preset;
    if (STILLCUT_PRESETS.indexOf(preset) < 0) return null;
    var cv;
    if (preset === 'hknoir') cv = stillHkNoir(input.canvas);
    else if (preset === 'anime') cv = stillAnime(input.canvas);
    else if (preset === 'magazine') cv = stillMagazine(input.canvas);
    else if (preset === 'figure3d') cv = stillFigure3d(input.canvas);
    else cv = stillNoirBw(input.canvas);
    return { canvas: cv, meta: { preset: preset, w: cv.width, h: cv.height } };
  }

  /* ── 어댑터 공개 API ── */
  var API = {
    version: 'v23',
    mode: MODE,
    ready: true,           /* 온디바이스 체험 엔진 준비 완료 */
    apiConnected: false,   /* 클라우드 AI API는 아직 연결되지 않음(정직 표시) */
    maxUpscale: [MAX_UP_W, MAX_UP_H],
    items: ITEMS.slice(),
    relightPresets: ['golden', 'moonlight', 'spotlight'],
    stillcutPresets: STILLCUT_PRESETS.slice(),
    get: function (id) {
      for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i];
      return null;
    },
    presetLabelKey: function (presetId) { return 'ai.stillcut.p.' + presetId; },
    /* 실시간(동기) 리라이팅 미리보기 — 앱이 드래그 중 낮은 해상도 캔버스에 호출 */
    relightQuick: function (input) {
      try { return relight(input).canvas; } catch (e) { return null; }
    },
    /* 4종 실행 — 모든 픽셀 연산은 이 어댑터 안에서만 한다 */
    run: function (itemId, input) {
      return new Promise(function (resolve) {
        setTimeout(function () {
          try {
            var inp = input || {};
            if (itemId === 'upscale') {
              if (!inp.canvas) return resolve({ ok: false, reason: 'no-input', item: itemId });
              var r1 = upscale(inp);
              return resolve({ ok: true, mode: MODE, item: itemId, canvas: r1.canvas, meta: r1.meta });
            }
            if (itemId === 'eraser') {
              if (!inp.canvas || !inp.mask) return resolve({ ok: false, reason: 'no-input', item: itemId });
              var r2 = inpaint(inp);
              return resolve({ ok: true, mode: MODE, item: itemId, canvas: r2.canvas, meta: r2.meta });
            }
            if (itemId === 'relight') {
              if (!inp.canvas) return resolve({ ok: false, reason: 'no-input', item: itemId });
              var r3 = relight(inp);
              return resolve({ ok: true, mode: MODE, item: itemId, canvas: r3.canvas, meta: r3.meta });
            }
            if (itemId === 'stillcut') {
              if (!inp.canvas) return resolve({ ok: false, reason: 'no-input', item: itemId });
              var r4 = stillcut(inp);
              if (!r4) return resolve({ ok: false, reason: 'bad-preset', item: itemId });
              return resolve({ ok: true, mode: MODE, item: itemId, canvas: r4.canvas, meta: r4.meta });
            }
            resolve({ ok: false, reason: 'unknown-item', item: itemId || null });
          } catch (e) {
            resolve({ ok: false, reason: 'error', error: String((e && e.message) || e), item: itemId || null });
          }
        }, 16);
      });
    }
  };
  window.RetroAIStudio = API;
})();
