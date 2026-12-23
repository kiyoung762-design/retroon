/* 베일필름 — ✨ AI 스튜디오 (v15 · PRO · API 연결 준비 중)
   ──────────────────────────────────────────────────────────────
   · 4종 메뉴의 메타데이터(아이콘·크레딧·스타일 프리셋)만 정의하는 모듈 스텁.
   · 실제 AI API/백엔드는 아직 연결하지 않았다 — run() 은 항상 { ok:false, reason:'not-ready' } 를 돌려주고,
     어떤 가짜 변환 결과도 만들지 않는다.
   · 실제 API를 붙일 때: apiConnected = true, run(itemId, input) 안에서 서버 호출로 교체하면 된다. */
(function () {
  'use strict';
  var ITEMS = [
    { id: 'upscale', icon: '🔍', i18n: 'ai.upscale', credits: 2 },
    { id: 'eraser', icon: '🪄', i18n: 'ai.eraser', credits: 3 },
    { id: 'relight', icon: '💡', i18n: 'ai.relight', credits: 2 },
    {
      id: 'stillcut', icon: '🎬', i18n: 'ai.stillcut', credits: 5,
      /* 인기 변환 스타일 프리셋 — TikTok 등에서 많이 쓰는 변환 톤 (출시 후 이 프리셋으로 변환) */
      presets: [
        { id: 'hknoir', i18n: 'ai.stillcut.p.hknoir' },
        { id: 'anime', i18n: 'ai.stillcut.p.anime' },
        { id: 'magazine', i18n: 'ai.stillcut.p.magazine' },
        { id: 'figure3d', i18n: 'ai.stillcut.p.figure3d' },
        { id: 'noirbw', i18n: 'ai.stillcut.p.noirbw' }
      ]
    }
  ];
  var API = {
    ready: false,          // 실제 AI 백엔드 연동 전 — 항상 준비 중
    apiConnected: false,
    items: ITEMS.slice(),
    get: function (id) {
      for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i];
      return null;
    },
    presetLabelKey: function (presetId) { return 'ai.stillcut.p.' + presetId; },
    /* 가짜 AI 결과 생성 금지 — API 연결 전에는 항상 not-ready */
    run: function (itemId, input) {
      return Promise.resolve({ ok: false, reason: 'not-ready', item: itemId || null });
    }
  };
  window.RetroAIStudio = API;
})();
