/* =====================================================================
 * cardart.js — カード絵。通常はインラインSVG（モチーフ）＋系統カラーの背景。
 *  assets/cards/<カードID>.png があれば、SVGより優先して表示する（対応表は README）。
 *  viewBox は 64×46。差し替え用画像は 64:46 に近い横長だと収まりが良い。
 * ===================================================================== */
(function (root) {
  'use strict';
  const INK = '#2b1a10';
  const ART_DIR = 'assets/cards/';
  const ART_EXT = 'png';

  const st = (w) => `stroke="${INK}" stroke-width="${w || 1.3}" stroke-linejoin="round" stroke-linecap="round"`;
  const star = (x, y, r, c) => `<path d="M${x} ${y - r}L${x + r * .3} ${y - r * .3}L${x + r} ${y}L${x + r * .3} ${y + r * .3}L${x} ${y + r}L${x - r * .3} ${y + r * .3}L${x - r} ${y}L${x - r * .3} ${y - r * .3}Z" fill="${c || '#f2c94c'}" ${st(.8)}/>`;
  const snow = (x, y, r) => [0, 60, 120].map(a => `<line x1="${x}" y1="${y - r}" x2="${x}" y2="${y + r}" transform="rotate(${a} ${x} ${y})" stroke="#4aa3d8" stroke-width="1.5" stroke-linecap="round"/>`).join('') + `<circle cx="${x}" cy="${y}" r="1.4" fill="#fff"/>`;
  const drop = (x, y, s, c) => `<path d="M${x} ${y - 5 * s}Q${x + 4 * s} ${y} ${x} ${y + 3 * s}Q${x - 4 * s} ${y} ${x} ${y - 5 * s}Z" fill="${c || '#7cc4ee'}" ${st(.9)}/>`;
  const steam = (x, y, n) => Array.from({ length: n }, (_, i) => {
    const xx = x + i * 5 - (n - 1) * 2.5;
    return `<path d="M${xx} ${y}q-3 -3 0 -6t0 -6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/><path d="M${xx} ${y}q-3 -3 0 -6t0 -6" fill="none" stroke="${INK}" stroke-width=".5" opacity=".5"/>`;
  }).join('');
  const glass = (cx, base, liquid) => `<path d="M${cx - 8} ${base - 20}L${cx + 8} ${base - 20}L${cx + 6} ${base}L${cx - 6} ${base}Z" fill="#eaf6ff" ${st()}/>
    <path d="M${cx - 7.2} ${base - 12}L${cx + 7.2} ${base - 12}L${cx + 6} ${base - 1}L${cx - 6} ${base - 1}Z" fill="${liquid || '#f3e7b4'}" opacity=".9"/>`;
  const tokkuri = (cx, base, s, c) => `<path d="M${cx - 5 * s} ${base}Q${cx - 9 * s} ${base} ${cx - 9 * s} ${base - 8 * s}Q${cx - 9 * s} ${base - 14 * s} ${cx - 3 * s} ${base - 17 * s}L${cx - 3 * s} ${base - 22 * s}L${cx + 3 * s} ${base - 22 * s}L${cx + 3 * s} ${base - 17 * s}Q${cx + 9 * s} ${base - 14 * s} ${cx + 9 * s} ${base - 8 * s}Q${cx + 9 * s} ${base} ${cx + 5 * s} ${base}Z" fill="${c || '#f1ead6'}" ${st()}/>
    <path d="M${cx - 8 * s} ${base - 8 * s}Q${cx} ${base - 11 * s} ${cx + 8 * s} ${base - 8 * s}" fill="none" stroke="#2b3a66" stroke-width="${2 * s}"/>`;
  const ochoko = (cx, base, s, fill) => `<path d="M${cx - 7 * s} ${base - 8 * s}L${cx + 7 * s} ${base - 8 * s}Q${cx + 7 * s} ${base} ${cx} ${base}Q${cx - 7 * s} ${base} ${cx - 7 * s} ${base - 8 * s}Z" fill="${fill || '#f3ecd8'}" ${st()}/><ellipse cx="${cx}" cy="${base - 8 * s}" rx="${7 * s}" ry="${1.6 * s}" fill="#d9a54a" ${st(.8)}/>`;
  const rice = (x, y) => `<path d="M${x} ${y + 12}Q${x + 2} ${y} ${x + 7} ${y - 8}" fill="none" ${st(1.2)}/>` +
    [0, 1, 2, 3, 4].map(i => `<ellipse cx="${x + 1.5 + i * 1.5}" cy="${y + 8 - i * 4}" rx="2.2" ry="1.2" transform="rotate(-50 ${x + 1.5 + i * 1.5} ${y + 8 - i * 4})" fill="#f6e7a6" ${st(.7)}/>`).join('') +
    [0, 1, 2, 3].map(i => `<ellipse cx="${x + 5 - i * 1.2}" cy="${y + 6 - i * 4}" rx="2.2" ry="1.2" transform="rotate(50 ${x + 5 - i * 1.2} ${y + 6 - i * 4})" fill="#f6e7a6" ${st(.7)}/>`).join('');
  const hanko = (x, y) => `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" rx="2" fill="#c9432b" ${st(.8)}/><text x="${x}" y="${y + 4.5}" font-size="11" font-weight="900" text-anchor="middle" fill="#fff" font-family="serif">本</text>`;

  const GRADE = { 1: [3], 2: [2], 3: [1] };
  /* 銘柄: 温度＝容器、グレード＝飾り */
  const SAKE = {
    101: ['cold', 'dai'], 102: ['hiya', 'dai'], 103: ['hot', 'dai'], 104: ['cold', 'gin'], 105: ['hiya', 'gin'], 106: ['warm', 'gin'],
    107: ['cold', 'jun'], 108: ['hiya', 'jun'], 109: ['hot', 'jun'], 110: ['cold', 'hon'], 111: ['hiya', 'hon'], 112: ['hot', 'hon']
  };
  function sakeSvg(id) {
    const [t, g] = SAKE[id];
    let v = '';
    if (t === 'cold') v = glass(24, 40, '#d9eefb') + snow(40, 14, 6.5) + `<path d="M17 24q7 -3 14 0" fill="none" stroke="#fff" stroke-width="1"/>`;
    else if (t === 'hiya') v = glass(24, 40, '#f3e7b4') + drop(39, 30, 1.1) + drop(44, 20, .8);
    else if (t === 'hot') v = tokkuri(24, 42, 1.05) + steam(24, 17, 3);
    else v = tokkuri(24, 42, 1) + steam(24, 17, 1) + ochoko(46, 42, .9);
    let b = '';
    if (g === 'dai') b = star(52, 10, 6) + star(45, 22, 4.5) + star(56, 26, 4);
    else if (g === 'gin') b = star(52, 12, 6) + star(46, 24, 4.2);
    else if (g === 'jun') b = rice(48, 18);
    else b = hanko(52, 14);
    return v + b;
  }

  const ART = {
    13: () => `<rect x="10" y="22" width="30" height="20" rx="2" fill="#d9b072" ${st()}/><rect x="13" y="25" width="24" height="14" fill="#f3e7b4" opacity=".85"/><path d="M40 14q5 8 4 24" fill="none" stroke="#f3e7b4" stroke-width="3" opacity=".8"/>${glass(25, 28, '#f3e7b4')}${drop(48, 34, 1)}${drop(53, 26, .8)}`,
    14: () => `<g transform="rotate(-18 20 30)">${ochoko(20, 36, 1.1)}</g><g transform="rotate(18 44 30)">${ochoko(44, 36, 1.1)}</g>${star(32, 12, 5)}<path d="M28 20l4 -4m4 4l-4 -4" stroke="${INK}" stroke-width="1" fill="none"/>`,
    15: () => `<ellipse cx="32" cy="30" rx="18" ry="8" fill="#e6584a" ${st()}/><ellipse cx="32" cy="28" rx="15" ry="5.5" fill="#f3e7b4" ${st(.8)}/><path d="M14 16a20 12 0 0 1 36 0" fill="none" ${st(1.4)}/><path d="M50 16l-5 -1m5 1l1 -5" fill="none" ${st(1.4)}/><path d="M14 40a20 12 0 0 0 36 0" fill="none" ${st(1.4)} opacity=".7"/>`,
    16: () => `<g transform="rotate(35 30 24)">${ochoko(30, 34, 1.5)}</g><path d="M46 8q4 6 0 12q-1 -5 -5 -6q5 -2 5 -6Z" fill="#f08a3a" ${st(.9)}/><path d="M52 18l8 -4m-8 8l9 0m-9 5l8 4" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>`,
    17: () => `${tokkuri(20, 42, .85, '#e4dcc4')}${tokkuri(38, 42, 1.05)}<text x="52" y="14" font-size="13" font-weight="900" fill="${INK}" font-family="serif">+</text>`,
    18: () => `<path d="M16 34q0 -16 16 -16t16 16Z" fill="#e9c35a" ${st()}/><rect x="12" y="34" width="40" height="4" rx="2" fill="#b48a2a" ${st()}/><circle cx="32" cy="15" r="3" fill="#e9c35a" ${st()}/><path d="M24 28q4 -6 12 -5" fill="none" stroke="#fff" stroke-width="1.5" opacity=".7"/>`,
    19: () => `<path d="M8 28q16 -22 40 -8q-6 14 -40 8Z" fill="#7fbf5a" ${st()}/>${[16, 26, 36].map(x => `<circle cx="${x}" cy="${x < 20 ? 28 : x < 30 ? 24 : 22}" r="4" fill="#a9de7b" ${st(.9)}/>`).join('')}<path d="M24 36q16 -16 34 -8q-4 12 -34 8Z" fill="#8fcf67" ${st()}/>${[32, 42, 50].map(x => `<circle cx="${x}" cy="${x < 40 ? 33 : 31}" r="3.6" fill="#b8e68a" ${st(.9)}/>`).join('')}`,
    20: () => `<path d="M12 22h40q0 18 -20 18t-20 -18Z" fill="#f1ead6" ${st()}/><path d="M16 22q6 -8 12 -2t12 -3t10 3" fill="#c9432b" ${st(.9)}/><path d="M20 21q4 -4 8 0m6 -1q4 -5 8 0" fill="none" stroke="#e86a50" stroke-width="2" stroke-linecap="round"/>`,
    21: () => `<ellipse cx="32" cy="32" rx="28" ry="10" fill="#f5f0e2" ${st()}/><path d="M10 28q10 -10 22 -4" fill="#9ed07a" ${st(.9)}/>${[0, 1, 2].map(i => `<path d="M${18 + i * 11} 30q3 -12 7 -3q-1 8 -5 8Z" fill="${i % 2 ? '#f08a8a' : '#f4a6a0'}" ${st(.9)}/>`).join('')}<circle cx="50" cy="28" r="3.5" fill="#fff" ${st(.8)}/>`,
    22: () => `<ellipse cx="32" cy="32" rx="26" ry="9" fill="#f5f0e2" ${st()}/>${[0, 1, 2, 3].map(i => `<circle cx="${18 + i * 9.5}" cy="${i % 2 ? 31 : 28}" r="5.2" fill="#a5d36a" ${st(.9)}/><circle cx="${18 + i * 9.5}" cy="${i % 2 ? 31 : 28}" r="2" fill="#d8efae"/>`).join('')}<path d="M44 20l6 -5m-4 0l4 4" stroke="#c9432b" stroke-width="2.4" stroke-linecap="round"/>`,
    23: () => `${glass(28, 40, '#bfe3f7')}<ellipse cx="28" cy="25" rx="6.5" ry="1.6" fill="none" stroke="#fff" stroke-width="1"/><ellipse cx="46" cy="34" rx="8" ry="3" fill="none" stroke="#4aa3d8" stroke-width="1.3"/><ellipse cx="46" cy="34" rx="13" ry="5" fill="none" stroke="#4aa3d8" stroke-width="1" opacity=".6"/>`,
    24: () => `<path d="M18 40q-4 0 -4 -10q0 -10 8 -14l0 -4h12l0 4q8 4 8 14q0 10 -4 10Z" fill="#cdeaf9" ${st()}/><path d="M14 30q16 4 28 0" fill="none" stroke="#fff" stroke-width="1.2" opacity=".8"/><path d="M42 20q8 -2 8 8" fill="none" ${st(1.4)}/>${drop(54, 36, 1)}${drop(48, 41, .7)}`,
    25: () => `<g transform="rotate(-15 20 30)">${glass(20, 42, '#f3e7b4')}</g><g transform="rotate(15 44 30)">${glass(44, 42, '#f3e7b4')}</g>${star(32, 12, 6)}<path d="M26 7l-3 -3m15 3l3 -3m-9 0v-3" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>`,
    26: () => `<ellipse cx="32" cy="24" rx="22" ry="17" fill="#f6f1e2" ${st()}/><circle cx="32" cy="24" r="14" fill="#fff" stroke="#2b4d9a" stroke-width="3"/><circle cx="32" cy="24" r="7.5" fill="#fff" stroke="#2b4d9a" stroke-width="3"/><circle cx="32" cy="24" r="2.2" fill="#2b4d9a"/>`,
    27: () => `<path d="M32 24m0 0a3 3 0 1 1 6 0a8 8 0 1 1 -16 0a13 13 0 1 1 26 0a18 18 0 1 1 -36 0" fill="none" stroke="#e0603c" stroke-width="2.4" stroke-linecap="round"/>${star(54, 8, 4, '#fff')}${star(10, 38, 3.5, '#fff')}`,
    28: () => `${tokkuri(26, 42, 1.05, '#f1d6c0')}${steam(26, 17, 3)}<path d="M47 40q-8 -6 -2 -14q1 5 5 6q2 -4 -1 -9q9 6 5 17q-3 3 -7 0Z" fill="#f08a3a" ${st(.9)}/>`,
    29: () => `<rect x="10" y="6" width="44" height="34" rx="2" fill="#f4e4b8" ${st()}/><rect x="6" y="4" width="5" height="38" rx="2" fill="#a56b3a" ${st(.9)}/><rect x="53" y="4" width="5" height="38" rx="2" fill="#a56b3a" ${st(.9)}/><path d="M18 14h28M18 22h28M18 30h18" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/><circle cx="46" cy="30" r="4" fill="#c9432b"/>`,
    30: () => `<path d="M16 30q-8 -2 -6 -10q2 -6 8 -4q2 -8 10 -8q8 0 10 8q6 -2 8 4q2 8 -6 10Z" fill="#fff" ${st()}/><rect x="16" y="30" width="26" height="9" fill="#fff" ${st()}/><path d="M16 35h26" stroke="#c9432b" stroke-width="2"/>${star(51, 14, 6)}${star(56, 28, 3.5)}`,
    31: () => `${ochoko(18, 38, 1.1)}${ochoko(46, 38, 1.1)}<path d="M24 28q8 -12 16 0" fill="none" stroke="#e0603c" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 3"/>${star(32, 12, 4.5, '#ffb3c8')}`
  };

  function svg(card) {
    let inner;
    try { inner = SAKE[card.id] ? sakeSvg(card.id) : (ART[card.id] ? ART[card.id]() : ochoko(32, 40, 1.6)); }
    catch (e) { inner = ''; }
    return `<svg viewBox="0 0 64 46" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${inner}</svg>`;
  }

  /* 画像の有無はIDごとに1回だけ確認（'ok' | 'none' | 'wait'） */
  const state = {}, waiting = {};
  function probe(id, cb) {
    if (state[id] === 'ok') { cb(true); return; }
    if (state[id] === 'none') return;
    (waiting[id] = waiting[id] || []).push(cb);
    if (state[id] === 'wait') return;
    state[id] = 'wait';
    const im = new Image();
    im.onload = () => { state[id] = 'ok'; (waiting[id] || []).forEach(f => f(true)); waiting[id] = []; };
    im.onerror = () => { state[id] = 'none'; waiting[id] = []; };
    im.src = ART_DIR + id + '.' + ART_EXT;
  }
  /* 要素 box（.art）に、SVG→（あれば）画像の順で描画する */
  function mount(box, card) {
    box.dataset.aid = card.id;
    box.innerHTML = svg(card);
    probe(card.id, () => {
      if (box.dataset.aid !== String(card.id)) return;
      box.classList.add('has-img');
      box.innerHTML = `<img src="${ART_DIR}${card.id}.${ART_EXT}" alt="" draggable="false">`;
    });
  }

  root.YART = { svg, mount, ART_DIR, ART_EXT };
})(window);
