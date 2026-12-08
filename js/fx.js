/* =====================================================================
 * fx.js — 戦闘の演出（カード使用エフェクト・敵のアクション・決着演出）
 * CSS は style.css の「演出」節。DOM 以外には依存しない。
 * ===================================================================== */
(function (root) {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const TYPE_COL = { '香り': '#f2c94c', '甘口': '#ff8fbf', '辛口': '#ffffff', '重い': '#a56cf0' };
  const TOK = '<svg viewBox="0 0 40 52" width="40" height="52"><path d="M12 48Q4 48 4 38Q4 30 11 26L11 12L29 12L29 26Q36 30 36 38Q36 48 28 48Z" fill="#f1ead6" stroke="#2b1a10" stroke-width="1.6" stroke-linejoin="round"/><path d="M5 38Q20 34 35 38" stroke="#2b3a66" stroke-width="3.4" fill="none"/><ellipse cx="20" cy="12" rx="9" ry="2.4" fill="#2b1a10"/></svg>';
  const CUP = '<svg viewBox="0 0 64 44" width="110" height="76"><path d="M6 14L58 14Q58 40 32 40Q6 40 6 14Z" fill="#f6f0dc" stroke="#2b1a10" stroke-width="2.2" stroke-linejoin="round"/><ellipse cx="32" cy="14" rx="26" ry="5" fill="#e1b04d" stroke="#2b1a10" stroke-width="1.8"/><path d="M12 22Q32 30 52 22" stroke="#2b3a66" stroke-width="2.6" fill="none"/></svg>';

  function rel(el) {
    const r = el.getBoundingClientRect(), a = $('#s-battle').getBoundingClientRect();
    return { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height / 2, w: r.width, h: r.height };
  }
  function add(cls, html, x, y, ms, vars) {
    const d = document.createElement('div');
    d.className = 'fx-' + cls.split(' ').join(' fx-');
    if (html) d.innerHTML = html;
    d.style.left = x + 'px'; d.style.top = y + 'px';
    if (vars) Object.keys(vars).forEach(k => d.style.setProperty(k, vars[k]));
    $('#fxlayer').appendChild(d);
    setTimeout(() => d.remove(), ms);
    return d;
  }
  function flag(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), ms);
  }

  /* ---- 系統ごとの粒子 ---- */
  function burst(type, x, y) {
    if (type === '香り') {
      for (let i = 0; i < 14; i++) add('pt gold', '', x, y, 1300, { '--dx': rnd(-34, 34) + 'px', '--dy': rnd(-58, -14) + 'px', '--s': rnd(.6, 1.3), '--d': rnd(0, .3) + 's' });
    } else if (type === '甘口') {
      for (let i = 0; i < 10; i++) add('pt bub', '', x, y, 1500, { '--dx': rnd(-26, 26) + 'px', '--dy': rnd(-66, -26) + 'px', '--s': rnd(.7, 1.6), '--d': rnd(0, .35) + 's' });
    } else if (type === '辛口') {
      for (let i = 0; i < 12; i++) add('pt line', '', x, y, 900, { '--ang': (i * 30 + rnd(-8, 8)) + 'deg', '--d': rnd(0, .08) + 's' });
    } else if (type === '重い') {
      for (let i = 0; i < 3; i++) add('ring purple', '', x, y, 1500, { '--d': i * .2 + 's' });
    }
  }

  /* ---- 銘柄：徳利→杯へ注ぐ＋系統の粒子＋積み酒の杯が光る ---- */
  function sake(card, form) {
    const a = rel($('.tokkuri')), b = rel($('#cups'));
    add('tok', TOK, a.x, a.y, 1600, { '--tx': (b.x - a.x - 30) + 'px', '--ty': (b.y - a.y - 40) + 'px' });
    setTimeout(() => add('stream', '', b.x - 8, b.y - 46, 700, {}), 430);
    setTimeout(() => {
      burst(card.type, b.x, b.y - 8);
      if ((card.forms[form].late || 0) > 0) flag($('#cups'), 'glowfx', 1400);
    }, 760);
  }

  /* ---- 注ぎ方：杯が大きく表示＋加算の数字が浮かぶ ---- */
  function labels(fx) {
    const L = [];
    fx.forEach(o => {
      if (o.op === 'nextImm') L.push(['次の酒 即効＋' + o.n, 'up']);
      else if (o.op === 'nextLateMul') L.push(['次の酒 遅効×' + o.n, 'up']);
      else if (o.op === 'enemyDrunk') L.push(['相手 ＋' + o.n, 'up']);
      else if (o.op === 'selfDrunk') L.push(['自分 ' + (o.n > 0 ? '＋' : '−') + Math.abs(o.n), o.n > 0 ? 'bad' : 'up']);
      else if (o.op === 'selfEndure') L.push(['耐久 ' + (o.n > 0 ? '＋' : '−') + Math.abs(o.n), o.n > 0 ? 'up' : 'bad']);
      else if (o.op === 'draw') L.push(['ドロー＋' + o.n, 'up']);
      else if (o.op === 'nextEnergy') L.push(['次ターン 酒力＋' + o.n, 'up']);
      else if (o.op === 'extraSake') L.push(['酒を＋' + o.n + '枚', 'up']);
    });
    return L.slice(0, 3);
  }
  function pour(card, form) {
    const W = $('#s-battle').clientWidth, S = rel($('#stage'));
    const x = W / 2, y = S.y * .9;
    add('bigcup', CUP, x, y, 1100);
    labels(card.forms[form].fx).forEach((l, i) => add('num ' + l[1], l[0], x, y + 22 + i * 26, 1500, { '--d': (.15 + i * .18) + 's' }));
  }

  /* ---- 肴：皿がスライドして出る ---- */
  function snack(card) {
    const t = rel($('#table'));
    const art = root.YART ? root.YART.svg(card) : '';
    add('plate', '<div class="dish"></div>' + art, t.x, t.y - 6, 1700);
  }

  /* ---- 水：青い波紋＋自分の酔いゲージが光る ---- */
  function water() {
    const g = rel($('#gP'));
    for (let i = 0; i < 3; i++) add('ring blue', '', g.x, g.y, 1500, { '--d': i * .22 + 's' });
    flag($('#gP'), 'wglow', 1300);
  }

  /* ---- ドロー・場作り：カードが光って手札側へ飛ぶ ---- */
  function fly(rect) {
    const a = $('#s-battle').getBoundingClientRect();
    const sx = rect.left - a.left + rect.width / 2, sy = rect.top - a.top + rect.height / 2;
    const t = rel($('#piles'));
    add('flash', '', sx, sy, 600);
    const o = add('orb', '', sx, sy, 1100);
    requestAnimationFrame(() => requestAnimationFrame(() => { o.style.left = t.x + 'px'; o.style.top = t.y + 'px'; o.classList.add('go'); }));
  }

  /* ---- カード使用の入口 ---- */
  function card(card, form, rect) {
    try {
      if (card.kind === 'sake') sake(card, form);
      else if (card.kind === 'pour') pour(card, form);
      else if (card.kind === 'snack') snack(card);
      else if (card.id === 23 || card.id === 24) water();
      else if (rect) fly(rect);
    } catch (e) { /* 演出の失敗でゲームを止めない */ }
  }

  /* ---- 敵のアクション ---- */
  function enemy(kind) {
    const E = $('#enemy');
    if (!E) return;
    if (kind === 'lean') flag($('.epose', E), 'lean', 900);
    else {
      flag($('.ereact', E), kind, kind === 'big' ? 1000 : 700);
      flag($('#eBlush'), 'flash', 1000);
    }
  }
  function down() { const E = $('#enemy'); if (E) E.classList.add('down'); }

  /* ---- 決着 ---- */
  function win() {
    const W = $('#s-battle').clientWidth, S = rel($('#stage'));
    add('glowburst', '', W / 2, S.y, 1900);
    const P = 'M6 14L58 14Q58 40 32 40Q6 40 6 14Z';
    add('cupfill', `<svg viewBox="0 0 64 44" width="170" height="117"><defs><clipPath id="cfc"><path d="${P}"/></clipPath></defs>
      <path d="${P}" fill="#f6f0dc"/><g clip-path="url(#cfc)"><rect class="liq" x="0" y="10" width="64" height="40" fill="#e9b94f"/></g>
      <path d="${P}" fill="none" stroke="#2b1a10" stroke-width="2.2" stroke-linejoin="round"/><ellipse cx="32" cy="14" rx="26" ry="5" fill="none" stroke="#2b1a10" stroke-width="1.8"/></svg>`, W / 2, S.y, 1900);
  }
  function lose() { $('#darken').classList.add('on'); }

  function reset() {
    const L = $('#fxlayer'); if (L) L.innerHTML = '';
    const d = $('#darken'); if (d) d.classList.remove('on');
    const E = $('#enemy'); if (E) E.classList.remove('down');
  }

  root.YFX = { card, enemy, down, win, lose, reset };
})(window);
