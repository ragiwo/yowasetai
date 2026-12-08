/* =====================================================================
 * audio.js — BGM / SE。音源が未配置でもエラーにならず無音で動く。
 * 置き場所: assets/audio/ （README.txt 参照）
 * ===================================================================== */
(function (root) {
  'use strict';
  const FILES = {
    bgm: 'assets/audio/bgm_main.mp3',
    pour: 'assets/audio/se_pour.mp3',     // 注ぐ音
    cup: 'assets/audio/se_cup.mp3',       // 杯の音
    card: 'assets/audio/se_card.mp3',     // カードをめくる音
    state: 'assets/audio/se_state.mp3',   // 状態変化の音
    win: 'assets/audio/se_win.mp3',
    lose: 'assets/audio/se_lose.mp3'
  };
  const cfg = { bgm: true, se: true };
  const missing = new Set();
  const cache = {};
  let bgmEl = null, bgmWanted = false;

  function probe(name) {
    if (missing.has(name)) return null;
    if (!cache[name]) {
      const a = new Audio();
      a.preload = 'auto';
      a.addEventListener('error', () => { missing.add(name); delete cache[name]; });
      a.src = FILES[name];
      cache[name] = a;
    }
    return cache[name];
  }

  const Aud = {
    configure(o) {
      Object.assign(cfg, o);
      if (!cfg.bgm && bgmEl) bgmEl.pause();
      else if (cfg.bgm && bgmWanted) Aud.bgm(true);
    },
    se(name) {
      if (!cfg.se || !FILES[name] || name === 'bgm') return;
      try {
        const a = probe(name);
        if (!a || a.readyState < 2) return;   // 読み込み前・未配置は無音
        const c = a.cloneNode();
        c.volume = 0.7;
        const pr = c.play();
        if (pr && pr.catch) pr.catch(() => {});
      } catch (e) { /* 無音で続行 */ }
    },
    bgm(on) {
      bgmWanted = on;
      try {
        if (!on) { if (bgmEl) bgmEl.pause(); return; }
        if (!cfg.bgm) return;
        if (!bgmEl) {
          bgmEl = probe('bgm');
          if (!bgmEl) return;
          bgmEl.loop = true; bgmEl.volume = 0.4;
        }
        const pr = bgmEl.play();
        if (pr && pr.catch) pr.catch(() => {});
      } catch (e) { /* 無音で続行 */ }
    },
    pause() { try { if (bgmEl) bgmEl.pause(); } catch (e) {} },
    resume() { if (bgmWanted) Aud.bgm(true); }
  };
  root.YAUDIO = Aud;
})(window);
