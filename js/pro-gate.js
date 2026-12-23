/* 베일필름 — 🔒 PRO 게이트 (v15 · 준비 중)
   ──────────────────────────────────────────────────────────────
   · 지금은 실제 결제·구독(스토어 인앱결제 등) 연동 전이라 모든 PRO 기능은 “준비 중”만 안내한다.
     requestCheckout() 은 항상 { ok:false, reason:'not-ready' } 를 돌려주며 어떤 결제도 일어나지 않는다.
   · 실제 결제를 붙일 때는 이 파일의 isPro() / requestCheckout() / ready 만 교체하면 된다.
   · 무료 정책: 비밀 폴더는 최대 secretFreeLimit(3)장까지 무료 체험.
     이미 저장된 사진의 열람·PIN 해제·갤러리 내보내기·삭제는 PRO와 무관하게 항상 무료다. */
(function () {
  'use strict';
  var LS_NOTIFY = 'retroon_pro_notify_v1';
  var PRO = {
    ready: false,              // 실제 결제 연동 전 — 항상 false (준비 중)
    secretFreeLimit: 3,        // 🔒 비밀 폴더 무료 체험: 최대 3장
    plans: {
      monthly: { id: 'monthly', krw: 2900, period: 'month' },
      yearly: { id: 'yearly', krw: 29000, period: 'year' }
    },
    credits: { monthlyBasic: null },   // 월 기본 크레딧 수량은 출시 시점에 확정 (지금은 “준비 중”)
    state: { secretCount: 0 },

    setSecretCount: function (n) {
      this.state.secretCount = Math.max(0, Math.round(Number(n) || 0));
      this.emit('retropro:secret-count', { count: this.state.secretCount });
      return this.state.secretCount;
    },
    isPro: function () { return false; },   // 준비 중 — 아직 PRO 이용자는 없다
    remainingFree: function () { return Math.max(0, this.secretFreeLimit - this.state.secretCount); },
    canSaveSecret: function () { return this.isPro() || this.state.secretCount < this.secretFreeLimit; },
    /* 실제 결제는 아직 없다 — 항상 not-ready. 호출한 쪽은 “준비 중” 안내만 띄운다. */
    requestCheckout: function (planId) {
      return { ok: false, reason: 'not-ready', plan: planId || null };
    },

    notifyList: function () {
      try {
        var a = JSON.parse(localStorage.getItem(LS_NOTIFY) || '[]');
        return Object.prototype.toString.call(a) === '[object Array]' ? a : [];
      } catch (e) { return []; }
    },
    isNotified: function (key) { return this.notifyList().indexOf(key) >= 0; },
    setNotify: function (key, on) {
      var list = this.notifyList().filter(function (k) { return k !== key; });
      if (on !== false) list.push(key);
      try { localStorage.setItem(LS_NOTIFY, JSON.stringify(list)); } catch (e) { /* 무시 */ }
      return list;
    },
    emit: function (name, detail) {
      try { document.dispatchEvent(new CustomEvent(name, { detail: detail || {} })); } catch (e) { /* 무시 */ }
    }
  };
  window.RetroPro = PRO;
})();
