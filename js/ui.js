/* =====================================================================
 * ui.js — 画面・演出・保存。ルール本体は engine.js、数値は data.js。
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.YDATA, E = window.YENGINE, DLG = window.YDIALOGUES, AUD = window.YAUDIO;
  const C = D.CONFIG;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const app = $('#app');
  function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ---------------- 保存（localStorage） ---------------- */
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 保存不可でも続行 */ } }
  };
  const K = { notes: 'yowasetai.notes.v1', deck: 'yowasetai.deck.v1', set: 'yowasetai.settings.v1', unlocked: 'yowasetai.unlocked.v1' };
  let notes = LS.get(K.notes, {});
  /* 解放済みカード（基本カードは常に解放） */
  let unlocked = LS.get(K.unlocked, null);
  if (!Array.isArray(unlocked)) unlocked = [];
  unlocked = Array.from(new Set(D.BASE_CARDS.concat(unlocked.filter(id => D.CARD_BY_ID[id]))));
  const isUnlocked = id => unlocked.includes(id);
  function deckValid(d) {
    if (!Array.isArray(d) || d.length !== C.deckSize) return false;
    const cnt = {};
    return d.every(id => { cnt[id] = (cnt[id] || 0) + 1; return D.CARD_BY_ID[id] && isUnlocked(id) && cnt[id] <= C.maxCopies; });
  }
  let deck = LS.get(K.deck, null);
  if (!deckValid(deck)) deck = D.DEFAULT_DECK.slice();
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let settings = Object.assign({ bgm: true, se: true, fx: reduced ? 'weak' : 'normal' }, LS.get(K.set, {}));
  function applySettings() {
    app.dataset.fx = settings.fx;
    AUD.configure({ bgm: settings.bgm, se: settings.se });
    LS.set(K.set, settings);
  }
  applySettings();

  let newUnlocks = 0;
  function unlock(id, form) {
    const c = D.CARD_BY_ID[id];
    const n = notes[id] || (notes[id] = {});
    const keys = D.isUniform(c) ? ['s', 'h', 'm'] : [form];
    let ch = false;
    keys.forEach(k => { if (!n[k]) { n[k] = 1; ch = true; newUnlocks++; } });
    if (ch) LS.set(K.notes, notes);
  }
  function totalUnlocked() {
    let t = 0;
    D.CARDS.forEach(c => ['s', 'h', 'm'].forEach(k => { if (notes[c.id] && notes[c.id][k]) t++; }));
    return t;
  }

  /* ---------------- 共通UI ---------------- */
  let screen = 'title';
  function show(name) {
    screen = name;
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === 's-' + name));
    if (name === 'select') buildSelect();
    if (name === 'deck') buildDeck();
    if (name === 'notes') buildNotes();
    if (name !== 'battle') { app.className = 'p-sober e-sober'; }
  }
  function toast(text) {
    let t = $('#toast');
    if (!t) { t = h('div'); t.id = 'toast'; app.appendChild(t); }
    t.textContent = text; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on');
  }
  function bindLongPress(el, onTap, onLong) {
    let timer = null, long = false, sx = 0, sy = 0, moved = false;
    el.addEventListener('pointerdown', e => {
      long = false; moved = false; sx = e.clientX; sy = e.clientY;
      clearTimeout(timer);
      if (onLong) timer = setTimeout(() => { long = true; onLong(e); }, 430);
    });
    el.addEventListener('pointermove', e => {
      if (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10) { moved = true; clearTimeout(timer); }
    });
    el.addEventListener('pointerup', () => { clearTimeout(timer); if (!long && !moved && onTap) onTap(); });
    ['pointercancel', 'pointerleave'].forEach(t => el.addEventListener(t, () => clearTimeout(timer)));
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  function openModal(id) { $(id).classList.add('show'); }
  function closeModals() { $$('.modal').forEach(m => m.classList.remove('show')); }
  $$('.modal').forEach(m => m.addEventListener('pointerdown', e => { if (e.target === m && !m.dataset.lock) m.classList.remove('show'); }));

  /* ---------------- 図鑑・カード詳細シート ---------------- */
  function openCardSheet(id, curForm) {
    const c = D.CARD_BY_ID[id];
    const axis = c.kind === 'sake' ? '相手の状態で形態が変わる' : '自分の状態で形態が変わる';
    const n = notes[id] || {};
    const sh = $('#cardSheet');
    let rows = '';
    ['s', 'h', 'm'].forEach(k => {
      const open = !!n[k];
      const nm = D.formName(c, k);
      rows += `<div class="frow f-${k} ${curForm === k ? 'cur' : ''}">
        <div class="fl">${D.FORM_NAMES[k]}${curForm === k ? '<em>いま</em>' : ''}</div>
        <div class="ft2"><b>${nm}</b>${open ? D.formText(c, k) : '<span class="lock">？？？　まだ見ていない形態</span>'}</div></div>`;
    });
    sh.innerHTML = `<div class="sh-head"><span class="kd2 k-${c.kind}">${D.KIND_NAMES[c.kind]}</span>
        ${c.type ? `<span class="ty t-${c.type}">${c.type}</span>` : ''}<span class="cs">コスト ${c.cost}</span></div>
      <div class="art sheet-art t-${c.type || ''} k-${c.kind}"></div>
      <h3>${c.name}</h3><div class="axis">${axis}</div>${rows}
      <button class="btn close">とじる</button>`;
    YART.mount($('.sheet-art', sh), c);
    $('.close', sh).onclick = () => $('#m-card').classList.remove('show');
    openModal('#m-card');
  }

  /* ---------------- 利き酒ノート ---------------- */
  function buildNotes() {
    const list = $('#notesList'); list.innerHTML = '';
    $('#notesCount').textContent = totalUnlocked() + ' / ' + D.CARDS.length * 3;
    ['sake', 'pour', 'snack', 'misc', 'draw'].forEach(kind => {
      list.appendChild(h('div', 'grp', D.KIND_NAMES[kind] + (kind === 'sake' ? '（相手の状態で変化）' : kind === 'draw' ? '' : '（自分の状態で変化）')));
      D.CARDS.filter(c => c.kind === kind).forEach(c => {
        const n = notes[c.id] || {};
        const row = h('button', 'ntile k-' + kind,
          `<span class="cost">${c.cost}</span><span class="nm">${c.name}</span>
           <span class="dots">${['s', 'h', 'm'].map(k => `<i class="${n[k] ? 'on' : ''} f-${k}"></i>`).join('')}</span>`);
        row.onclick = () => openCardSheet(c.id);
        list.appendChild(row);
      });
    });
  }

  /* ---------------- デッキ編集 ---------------- */
  let slotSel = null;
  function buildDeck() {
    const slots = $('#deckSlots'); slots.innerHTML = '';
    $('#deckCount').textContent = deck.length + ' / ' + C.deckSize + ' 枚　解放 ' + unlocked.length + ' / ' + D.CARDS.length;
    deck.forEach((id, i) => {
      const c = D.CARD_BY_ID[id];
      const b = h('button', 'slot k-' + c.kind + (slotSel === i ? ' sel' : ''), `<span class="cost">${c.cost}</span><span class="nm">${c.name}</span>`);
      bindLongPress(b, () => { slotSel = slotSel === i ? null : i; buildDeck(); }, () => openCardSheet(id));
      slots.appendChild(b);
    });
    const pool = $('#deckPool'); pool.innerHTML = '';
    D.CARDS.forEach(c => {
      const cnt = deck.filter(x => x === c.id).length;
      const lock = !isUnlocked(c.id);
      const tag = lock ? `<span class="kd2 lk">未解放・${D.ENEMIES[D.REWARD_SOURCE[c.id]].name}の報酬</span>` : `<span class="kd2 k-${c.kind}">${D.KIND_NAMES[c.kind]}</span>`;
      const b = h('button', 'prow k-' + c.kind + (lock ? ' locked' : ''),
        `<span class="cost">${c.cost}</span><span class="nm">${c.name}</span>${tag}<span class="cnt">${cnt ? '×' + cnt : ''}</span>`);
      bindLongPress(b, () => {
        if (lock) { toast('未解放：' + D.ENEMIES[D.REWARD_SOURCE[c.id]].name + 'に勝つと報酬候補に出ます'); return; }
        if (slotSel == null) { toast('先に、上のデッキからカードを選んでください'); return; }
        const cur = deck[slotSel];
        if (cur === c.id) return;
        if (cnt >= C.maxCopies) { toast('同じカードは' + C.maxCopies + '枚までです'); return; }
        deck[slotSel] = c.id; LS.set(K.deck, deck); buildDeck();
      }, () => openCardSheet(c.id));
      pool.appendChild(b);
    });
  }
  $('#deckReset').onclick = () => { deck = D.DEFAULT_DECK.slice(); LS.set(K.deck, deck); slotSel = null; buildDeck(); };

  /* ---------------- 敵選択 ---------------- */
  function buildSelect() {
    const list = $('#enemyList'); list.innerHTML = '';
    D.ENEMY_ORDER.forEach(id => {
      const d = D.ENEMIES[id];
      const b = h('button', 'ecard',
        `<span class="thumb" style="background-image:url(${d.img})"></span>
         <span class="einfo"><span class="eord">第${d.order}戦</span><b class="ename deco distort">${d.name}</b>
         <span class="eend">耐久 ${d.endure}　<small class="rw">報酬 ${D.REWARDS[id].filter(isUnlocked).length}/${D.REWARDS[id].length}解放</small></span>
         <span class="etr">${d.traits.map(t => '・' + t).join('<br>')}</span></span>`);
      b.onclick = () => startBattle(id);
      list.appendChild(b);
    });
  }

  /* ---------------- 設定・遊び方 ---------------- */
  function openSettings(inBattle) {
    const sh = $('#settingsSheet');
    const seg = (key, opts) => opts.map(o => `<button class="seg ${String(settings[key]) === String(o[0]) ? 'on' : ''}" data-k="${key}" data-v="${o[0]}">${o[1]}</button>`).join('');
    sh.innerHTML = `<h3>設定</h3>
      <div class="srow"><span>BGM</span><div>${seg('bgm', [[true, 'オン'], [false, 'オフ']])}</div></div>
      <div class="srow"><span>効果音</span><div>${seg('se', [[true, 'オン'], [false, 'オフ']])}</div></div>
      <div class="srow"><span>揺れ・ノイズ</span><div>${seg('fx', [['normal', '通常'], ['weak', '弱'], ['off', 'オフ']])}</div></div>
      <p class="snote">自分の酔いに連動した画面の歪みの強さ。酔い度・耐久・コスト・効果文は常に正常表示です。</p>
      ${inBattle ? '<button class="btn danger" id="giveUp">あきらめる（相手選択へ）</button>' : '<button class="btn small" id="resetNotes">利き酒ノートを初期化</button>'}
      <button class="btn close">とじる</button>`;
    $$('.seg', sh).forEach(b => b.onclick = () => {
      const k = b.dataset.k; let v = b.dataset.v;
      if (v === 'true') v = true; else if (v === 'false') v = false;
      settings[k] = v; applySettings();
      $$(`.seg[data-k="${k}"]`, sh).forEach(x => x.classList.toggle('on', x === b));
    });
    $('.close', sh).onclick = closeModals;
    const gu = $('#giveUp', sh); if (gu) gu.onclick = () => { closeModals(); abandon(); };
    const rn = $('#resetNotes', sh); if (rn) rn.onclick = () => { if (confirm('利き酒ノートの解放記録を消します。よろしいですか？')) { notes = {}; LS.set(K.notes, notes); toast('初期化しました'); } };
    openModal('#m-settings');
  }
  function openRules() {
    const sh = $('#settingsSheet');
    sh.innerHTML = `<h3>遊び方</h3><div class="rules">
      <p><b>勝敗</b>　相手の酔い度が耐久度に達したら勝ち。自分の酔い度が耐久（20）に達したら負け。</p>
      <p><b>ターン</b>　酒力3・2枚ドロー。酒（銘柄）は1ターン1枚、相手が酩酊以上なら2枚まで。</p>
      <p><b>積み酒</b>　酒の遅効分は、注いで2ターン後の手番開始時に相手へ発現。</p>
      <p><b>状態</b>　しらふ→ほろ酔い→酩酊→泥酔。カードは状態で形態が変わる（銘柄は相手、他は自分の状態）。未経験の形態は中身が伏せられ、一度見ると利き酒ノートに載る。</p>
      <p><b>隙</b>　ほろ酔い＝耐性が薄れる／酩酊＝肴の防御を無視・酒2枚／泥酔＝積み酒が一斉に発現。</p>
      <p><b>操作</b>　カードをタップで選択、もう一度タップか「使う」で使用。長押しでそのカードの解放済み形態を確認。</p></div>
      <button class="btn close">とじる</button>`;
    $('.close', sh).onclick = closeModals;
    openModal('#m-settings');
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-go],[data-act]'); if (!t) return;
    AUD.bgm(true);
    if (t.dataset.go) show(t.dataset.go);
    else if (t.dataset.act === 'settings') openSettings(false);
    else if (t.dataset.act === 'rules') openRules();
    else if (t.dataset.act === 'reset') {
      if (confirm('進行をリセットします。\n解放したカードとデッキが初期状態に戻ります（利き酒ノートは残ります）。よろしいですか？')) {
        unlocked = D.BASE_CARDS.slice(); deck = D.DEFAULT_DECK.slice(); slotSel = null;
        LS.set(K.unlocked, unlocked); LS.set(K.deck, deck); toast('進行をリセットしました');
      }
    }
  });
  document.addEventListener('pointerdown', () => AUD.resume(), { once: true });
  document.addEventListener('visibilitychange', () => { document.hidden ? AUD.pause() : AUD.resume(); });

  /* =================================================================
   *  戦闘
   * ================================================================= */
  let G = null, def = null, busy = false, selected = null;
  const cardEls = new Map(), lastForm = {};
  let roundSay = false, lastLine = '', resultTimer = null;
  const handEl = $('#hand');

  function startBattle(id) {
    clearTimeout(resultTimer);
    closeModals();
    $('#s-result').classList.remove('active');
    YFX.reset();
    def = D.ENEMIES[id];
    G = new E.Game(id, deck);
    newUnlocks = 0; selected = null; lastLine = '';
    cardEls.forEach(el => el.remove()); cardEls.clear(); Object.keys(lastForm).forEach(k => delete lastForm[k]);
    $('#eImg').src = def.img; $('#eGhost').src = def.img;
    $('#pName').textContent = def.name;
    $('#bubbleText').textContent = '';
    $('#bubble').classList.remove('show');
    show('battle');
    layoutEnemy();
    AUD.bgm(true);
    busy = true; roundSay = false;
    G.start();
    say(pickLine('start'));
    render();
    processEvents().then(() => { busy = false; render(); });
  }

  function layoutEnemy() {
    const box = $('#enemy'); if (!box || !def) return;
    const w = box.clientWidth, hh = box.clientHeight; if (!w || !hh) return;
    const sc = Math.max(w / 768, hh / 1280);
    const iw = 768 * sc, ih = 1280 * sc, ox = (w - iw) / 2, oy = 0;
    const b = $('#eBlush');
    b.style.width = iw * 0.36 + 'px'; b.style.height = iw * 0.13 + 'px';
    b.style.left = ox + def.face.x * iw - iw * 0.18 + 'px';
    b.style.top = oy + (def.face.y + 0.035) * ih - iw * 0.065 + 'px';
  }
  window.addEventListener('resize', () => { layoutEnemy(); if (G) renderHand(); });

  function pickLine(cat) {
    const arr = (DLG[def.id] && DLG[def.id][cat]) || [];
    if (!arr.length) return '';
    const pool = arr.length > 1 ? arr.filter(s => s !== lastLine) : arr;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function say(text) {
    if (!text) return;
    lastLine = text;
    $('#bubbleText').textContent = text;
    const b = $('#bubble'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('show', 'pop');
  }
  function announce() {
    const a = G.intentInfo(0).act;
    if (a.say === 'weak' || a.say === 'strong') say(pickLine(a.say));   // 勧め以外は予告セリフなし
  }

  /* ---------- イベント消化 ---------- */
  let floatSeq = 0;
  function float(ev) {
    const t = ev.who === 'e' ? $('#gE') : $('#gP');
    const r = t.getBoundingClientRect(), a = $('#s-battle').getBoundingClientRect();
    const d = h('div', 'float ' + (ev.tone || ''));
    d.textContent = ev.text;
    d.style.left = (r.left - a.left + r.width / 2) + 'px';
    d.style.top = (r.top - a.top + 24 + (floatSeq % 4) * 15) + 'px';
    d.style.animationDelay = (floatSeq * 70) + 'ms';
    floatSeq++;
    $('#floats').appendChild(d);
    setTimeout(() => d.remove(), 1700 + floatSeq * 70);
  }
  async function showBanner(main, sub, tone, ms) {
    const b = h('div', 'bn ' + tone, `<div class="bm deco distort">${main}</div>${sub ? `<div class="bs">${sub}</div>` : ''}`);
    $('#banner').appendChild(b);
    await sleep(ms);
    b.classList.add('out'); await sleep(180); b.remove();
  }
  async function processEvents() {
    const evs = G.drain();
    floatSeq = 0;
    let best = null, sipped = false;
    const seq = [];
    for (const ev of evs) {
      switch (ev.type) {
        case 'sfx': AUD.se(ev.name); break;
        case 'float': float(ev); if (ev.who === 'e' && ev.tone === 'hit' && !sipped) { sipped = true; YFX.enemy('sip'); } break;
        case 'bandChange': if (ev.who === 'e' && ev.up) YFX.enemy('big'); break;
        case 'say': if (!best || ev.pri >= best.pri) best = ev; break;
        case 'tsumiAdd': pulse('#cups'); break;
        case 'tsumi': pulse('#cups'); break;
        case 'banner': seq.push({ main: ev.text.split('　— ')[0], sub: ev.text.split('　— ')[1], tone: ev.tone, ms: ev.tone === 'gap' ? 1250 : 800 }); break;
        case 'enemyAct': if (ev.kind === 'pour') YFX.enemy('lean'); seq.push({ main: `${def.name}「${ev.name}」`, sub: ev.text, tone: 'enemy', ms: 850 }); break;
        case 'weakChanged': seq.push({ main: `${def.name}の弱点が移ろった`, sub: '', tone: 'calm', ms: 700 }); break;
        case 'over': break;
      }
    }
    if (best) { say(pickLine(best.cat)); roundSay = true; }
    for (const s of seq) await showBanner(s.main, s.sub, s.tone, s.ms);
  }
  function pulse(sel) { const el = $(sel); el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }

  /* ---------- 描画 ---------- */
  const BAND_ORDER = ['sober', 'horo', 'meitei', 'deidei'];
  function setBandClass(who, band) {
    BAND_ORDER.forEach(b => app.classList.remove(who + '-' + b));
    app.classList.add(who + '-' + band);
  }
  function setGauge(sel, drunk, endure, dEl, eEl, tEl, band) {
    $(dEl).textContent = drunk; $(eEl).textContent = endure;
    $(tEl).textContent = D.BAND_NAMES[band]; $(tEl).dataset.b = band;
    $(sel).style.setProperty('--pct', Math.min(100, drunk / endure * 100).toFixed(1) + '%');
  }
  const BANDS_UI = () => C.bands.map(x => x * 100 + '%');

  function render() {
    if (!G) return;
    const e = G.e, p = G.p;
    const eb = G.eBand(), pb = G.pBand();
    setBandClass('e', eb); setBandClass('p', pb);
    BANDS_UI().forEach((v, i) => { $$('.gt.t' + (i + 1)).forEach(t => { t.style.bottom = v; }); });
    setGauge('#gE', e.drunk, e.endure, '#gEd', '#gEe', '#gEt', eb);
    setGauge('#gP', p.drunk, p.endure, '#gPd', '#gPe', '#gPt', pb);

    // 敵の情報
    const lines = [];
    if (def.resist) lines.push(`耐性 <b>${def.resist}</b>`);
    if (e.sealed) lines.push(`封じ <b class="seal">${e.sealed}</b>`);
    lines.push(def.weak || def.weakCycle ? `弱点 <b>${e.weakKnown ? e.weak : '？'}</b>` : '弱点 なし');
    $('#pInfo').innerHTML = lines.join('<br>');

    // 次の行動（完全情報）
    const it = G.intentInfo(0), a = it.act;
    const ico = { pour: '🍶', water: '💧', zakana: '🍢', seal: '🚫' }[a.kind];
    let body = '';
    if (a.kind === 'pour') body = `酔い＋${it.base}` + (it.eff !== it.base ? `<span class="eff">→ ＋${it.eff}</span>` : '');
    else if (a.kind === 'water') body = `自分の酔い−${a.value}`;
    else if (a.kind === 'zakana') body = '次に受ける酒が半分に／自分の酔い＋' + (a.selfDrunk || 0);
    else if (a.kind === 'seal') body = '系統封じを変える／自分の酔い＋' + (a.selfDrunk || 0);
    let nxt = '';
    if (e.peek) { const n2 = G.intentInfo(1).act; nxt = `<div class="next">その次：${n2.name}${n2.kind === 'pour' ? '（＋' + G.intentInfo(1).base + '）' : ''}</div>`; }
    $('#intent').innerHTML = `<div class="il">次の行動</div><div class="ib"><span>${ico}</span><b>${a.name}</b></div><div class="id">${body}</div>${nxt}`;

    renderCups(); renderChips();

    // 酒力・山札
    const maxE = Math.max(C.energy, G.energy);
    $('#energy').innerHTML = Array.from({ length: maxE }, (_, i) => `<i class="${i < G.energy ? 'on' : ''}"></i>`).join('');
    $('#piles').innerHTML = `<span>山札 <b>${G.deck.length}</b></span><span>捨札 <b>${G.discard.length}</b></span>`;
    $('#btnEnd').disabled = busy || !!G.over;
    renderHand(); renderDetail();
  }

  function cupSvg(fill) {
    const y = 20 - fill * 14;
    return `<svg viewBox="0 0 34 26" width="34" height="26"><defs><clipPath id="c${Math.random().toString(36).slice(2, 6)}"></clipPath></defs>
      <path d="M4 6 L30 6 Q30 24 17 24 Q4 24 4 6 Z" fill="#f3ecd8" stroke="#4a3626" stroke-width="1.4"/>
      <path d="M5.2 ${Math.max(7, y)} L28.8 ${Math.max(7, y)} Q28 22.6 17 22.6 Q6 22.6 5.2 ${Math.max(7, y)} Z" fill="#e1b04d" opacity=".92"/></svg>`;
  }
  function renderCups() {
    const wrap = $('#cups'), ts = G.e.tsumi.slice().sort((x, y) => x.due - y.due);
    wrap.innerHTML = '';
    if (!ts.length) { wrap.appendChild(h('span', 'none', 'なし')); return; }
    ts.forEach(t => {
      const left = Math.max(0, t.due - G.turn);
      wrap.appendChild(h('div', 'cup', `${cupSvg(Math.min(1, t.amt / 8))}<b>${t.amt}</b><small>あと${left}</small>`));
    });
  }
  function renderChips() {
    const p = G.p, e = G.e, ch = [];
    const lim = G.sakeLimit();
    ch.push(['酒 ' + G.sakeCount + '/' + lim, 'plain']);
    if (p.nextImm) ch.push(['次の酒 即効＋' + p.nextImm, 'buff']);
    if (p.nextLateMul > 1) ch.push(['次の酒 遅効×' + p.nextLateMul, 'buff']);
    if (p.shield) ch.push(['次の勧め −' + p.shield, 'guard']);
    if (p.half) ch.push(['次の勧め 半分', 'guard']);
    if (p.eat) ch.push(['勧め −' + p.eat.amt + '（あと' + p.eat.left + '回）', 'guard']);
    if (p.nextEnergy) ch.push(['次ターン 酒力＋' + p.nextEnergy, 'buff']);
    if (p.enemyBonus) ch.push(['反動 次の勧め＋' + p.enemyBonus, 'bad']);
    if (e.zakana) ch.push([G.eRank() >= 2 ? '相手の肴：酩酊で無効' : '相手の肴で次の酒が半分', 'bad']);
    if (e.grow) ch.push(['積み酒が育つ（あと' + e.grow + '）', 'buff']);
    $('#chips').innerHTML = ch.map(c => `<span class="chip ${c[1]}">${c[0]}</span>`).join('');
  }

  /* ---------- 手札 ---------- */
  const FORM_SHORT = { sober: 'しらふ', horo: 'ほろ酔い', meitei: '酩酊', deidei: '泥酔' };
  function buildCard(inst) {
    const c = D.CARD_BY_ID[inst.id];
    const el = h('div', 'card k-' + c.kind + (c.type ? ' t-' + c.type : ''),
      `<i class="stripe"></i><div class="art"></div><span class="cost"></span><span class="nm"></span><span class="kd">${D.KIND_MARK[c.kind]}</span><div class="tx"></div><div class="ft"></div>`);
    el.dataset.uid = inst.uid;
    YART.mount($('.art', el), c);
    bindLongPress(el, () => onCardTap(inst.uid), () => {
      const i = G && G.hand.findIndex(x => x.uid === inst.uid);
      openCardSheet(inst.id, i >= 0 ? G.formKeyFor(c) : null);
    });
    return el;
  }
  function renderHand() {
    const n = G.hand.length;
    const W = handEl.clientWidth || 360, cw = 98;
    const step = n > 1 ? Math.min(cw * 0.92, (W - cw - 10) / (n - 1)) : 0;
    const x0 = (W - (cw + step * (n - 1))) / 2;
    const seen = new Set();
    const mid = (n - 1) / 2;
    G.hand.forEach((inst, i) => {
      seen.add(inst.uid);
      const c = D.CARD_BY_ID[inst.id];
      const fk = G.formKeyFor(c);
      let el = cardEls.get(inst.uid), fresh = false;
      if (!el) { el = buildCard(inst); cardEls.set(inst.uid, el); handEl.appendChild(el); fresh = true; }
      const prev = lastForm[inst.uid];
      if (prev && prev !== fk) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
      lastForm[inst.uid] = fk;
      unlock(c.id, fk);
      el.classList.remove('f-s', 'f-h', 'f-m'); el.classList.add('f-' + fk);
      $('.cost', el).textContent = c.cost;
      $('.nm', el).textContent = D.formName(c, fk);
      $('.tx', el).textContent = D.formText(c, fk);
      const axisBand = c.kind === 'sake' ? G.eBand() : G.pBand();
      $('.ft', el).textContent = (c.kind === 'sake' ? '相手' : '自分') + '・' + FORM_SHORT[axisBand];
      const can = G.canPlay(i).ok;
      el.classList.toggle('dim', !can && !G.pending);
      const sel = selected === inst.uid;
      el.classList.toggle('sel', sel);
      el.classList.toggle('last', i === n - 1);
      const rot = sel ? 0 : (i - mid) * 3.2, ty = sel ? -14 : Math.pow(i - mid, 2) * 1.6;
      el.style.left = (x0 + step * i) + 'px';
      el.style.transform = `translateY(${ty}px) rotate(${rot}deg)`;
      el.style.zIndex = sel ? 60 : i + 1;
      if (fresh) { el.classList.add('drawn'); setTimeout(() => el.classList.remove('drawn'), 600); }
    });
    cardEls.forEach((el, uid) => {
      if (!seen.has(uid)) {
        cardEls.delete(uid); delete lastForm[uid];
        el.classList.add('leaving'); el.style.zIndex = 90;
        setTimeout(() => el.remove(), 420);
      }
    });
  }
  function renderDetail() {
    const d = $('#detail');
    const i = selected ? G.hand.findIndex(x => x.uid === selected) : -1;
    if (i < 0) {
      selected = null;
      d.innerHTML = `<div class="dhint">カードをタップで選択、もう一度タップで使用。<br>長押しで、解放済みの形態をノートで確認。</div>`;
      return;
    }
    const inst = G.hand[i], c = D.CARD_BY_ID[inst.id], fk = G.formKeyFor(c);
    const axisBand = c.kind === 'sake' ? G.eBand() : G.pBand();
    const chk = G.canPlay(i);
    let prev = '';
    if (c.kind === 'sake') {
      const r = G.previewSake(c);
      prev = r.sealed ? '<div class="dprev bad">この系統は封じられている（酔い0）</div>'
        : `<div class="dprev">実効：酔い＋${r.imm}${r.late ? '、積み酒＋' + r.late : ''}${r.notes.length ? '（' + r.notes.join('・') + '）' : ''}</div>`;
    }
    d.innerHTML = `<div class="dmain f-${fk}">
        <div class="dh"><span class="ftag">${c.kind === 'sake' ? '相手が' : '自分が'}${D.BAND_NAMES[axisBand]}</span><b>${D.formName(c, fk)}</b><span class="dc">コスト ${c.cost}</span></div>
        <div class="dt">${D.formText(c, fk)}</div>${prev}</div>
      <button class="btn use" id="btnUse" ${chk.ok ? '' : 'disabled'}>${chk.ok ? '使う' : (chk.reason === 'busy' ? '…' : chk.reason)}</button>`;
    $('#btnUse').onclick = () => playSelected();
  }

  function onCardTap(uid) {
    if (busy || !G || G.over) return;
    AUD.se('card');
    if (selected === uid) { playSelected(); return; }
    selected = uid; renderHand(); renderDetail();
  }

  /* ---------- カード使用 ---------- */
  async function playSelected() {
    if (busy || !selected) return;
    const i = G.hand.findIndex(x => x.uid === selected);
    if (i < 0) return;
    const chk = G.canPlay(i);
    if (!chk.ok) { toast(chk.reason); return; }
    busy = true;
    const inst = G.hand[i], pc = D.CARD_BY_ID[inst.id], pf = G.formKeyFor(pc);
    const pel = cardEls.get(inst.uid), prect = pel ? pel.getBoundingClientRect() : null;
    selected = null;
    G.play(i);
    YFX.card(pc, pf, prect);
    render();
    await processEvents();
    await handlePending();
    if (!checkOver()) { busy = false; render(); }
  }
  async function handlePending() {
    while (G.pending && !G.over) {
      const pd = G.pending;
      render();
      if (pd.type === 'sashimi') {
        const v = await choose('刺身の盛り合わせ', '誰に出す？', [
          { v: 'self', t: '自分が食べる', s: `${C.sashimiEatTurns}ターン、勧めの酔い−${C.sashimiEatAmt}` },
          { v: 'enemy', t: '相手に振る舞う', s: `相手の積み酒が毎ターン＋1ずつ育つ（${C.sashimiGrowTurns}ターン）` }]);
        G.resolvePending(v);
      } else if (pd.type === 'discard') {
        const idx = await pickHand('捨てるカードを1枚選ぶ', () => true, false);
        G.resolvePending(idx);
      } else if (pd.type === 'freePour') {
        const idx = await pickHand('コストなしで注ぐ酒を選ぶ', c => c.kind === 'sake', true);
        if (idx != null) { const fc = D.CARD_BY_ID[G.hand[idx].id]; YFX.card(fc, G.formKeyFor(fc), null); }
        G.resolvePending(idx);
      }
      render();
      await processEvents();
    }
  }
  function choose(title, sub, opts) {
    return new Promise(res => {
      const sh = $('#choiceSheet'); const m = $('#m-choice');
      sh.innerHTML = `<h3>${title}</h3><div class="axis">${sub}</div>` + opts.map((o, i) => `<button class="btn opt" data-i="${i}"><b>${o.t}</b><small>${o.s || ''}</small></button>`).join('');
      m.dataset.lock = '1';
      $$('.opt', sh).forEach(b => b.onclick = () => { m.classList.remove('show'); delete m.dataset.lock; res(opts[+b.dataset.i].v); });
      openModal('#m-choice');
    });
  }
  function pickHand(title, filter, cancelable) {
    return new Promise(res => {
      const sh = $('#choiceSheet'); const m = $('#m-choice');
      sh.innerHTML = `<h3>${title}</h3><div class="pickgrid"></div>` + (cancelable ? '<button class="btn small cancel">やめる</button>' : '');
      const grid = $('.pickgrid', sh);
      G.hand.forEach((inst, i) => {
        const c = D.CARD_BY_ID[inst.id];
        if (!filter(c)) return;
        const fk = G.formKeyFor(c);
        const b = h('button', 'btn opt f-' + fk, `<b>${D.formName(c, fk)}</b><small>コスト${c.cost}｜${D.formText(c, fk)}</small>`);
        b.onclick = () => { m.classList.remove('show'); delete m.dataset.lock; res(i); };
        grid.appendChild(b);
      });
      const cn = $('.cancel', sh); if (cn) cn.onclick = () => { m.classList.remove('show'); delete m.dataset.lock; res(null); };
      m.dataset.lock = '1';
      openModal('#m-choice');
    });
  }

  /* ---------- ターン終了 ---------- */
  async function endTurn() {
    if (busy || !G || G.over) return;
    busy = true; selected = null; roundSay = false;
    render();
    await sleep(220);
    G.enemyAct();
    render();
    await processEvents();
    if (checkOver()) return;
    await sleep(120);
    G.startTurn();
    render();
    await processEvents();
    if (checkOver()) return;
    if (!roundSay) announce();
    busy = false; render();
  }
  $('#btnEnd').onclick = endTurn;
  $('#btnMenu').onclick = () => { if (G && !G.over) openSettings(true); };

  /* ---------- 決着 ---------- */
  function checkOver() {
    if (!G.over) return false;
    busy = true; selected = null; render();
    const win = G.over === 'win';
    AUD.se(win ? 'win' : 'lose');
    say(pickLine(win ? 'enemyLose' : 'playerLose'));
    if (win) { YFX.down(); YFX.win(); } else YFX.lose();
    resultTimer = setTimeout(async () => {
      rewardName = null; rewardNote = '';
      if (G && G.over === 'win') await offerReward();
      showResult();
    }, win ? 2000 : 1700);
    return true;
  }
  let rewardName = null, rewardNote = '';
  async function offerReward() {
    const pool = D.REWARDS[def.id].filter(id => !isUnlocked(id));
    if (!pool.length) { rewardNote = 'この相手の報酬カードは、すべて解放済み'; return; }
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const picks = pool.slice(0, D.REWARD_CHOICES);
    const opts = picks.map(id => {
      const c = D.CARD_BY_ID[id], n = notes[id] || {};
      const k = ['s', 'h', 'm'].find(x => n[x]);
      return { v: id, t: c.name, s: `${D.KIND_NAMES[c.kind]}${c.type ? '・' + c.type : ''}｜コスト${c.cost}｜` + (k ? D.FORM_NAMES[k] + '：' + D.formText(c, k) : '効果は未確認') };
    });
    const id = await choose('報酬カードを選ぶ', `${def.name}を酔い潰した！　解放する1枚を選んでください（未解放の報酬 残り${pool.length}種）`, opts);
    unlocked.push(id); LS.set(K.unlocked, unlocked);
    rewardName = D.CARD_BY_ID[id].name;
  }
  function showResult() {
    const win = G.over === 'win';
    $('#rTitle').textContent = win ? '酔い潰した！' : '酔い潰された…';
    $('#rTitle').className = 'rtitle deco ' + (win ? 'win' : 'lose');
    $('#rLine').textContent = `${def.name}「${$('#bubbleText').textContent}」`;
    $('#rStat').innerHTML = `${G.turn}ターン　／　新しく書き込まれた形態 <b>${newUnlocks}</b>　／　ノート ${totalUnlocked()}/${D.CARDS.length * 3}`
      + (rewardName ? `<br><b class="got">『${rewardName}』を解放！</b>` : rewardNote ? `<br>${rewardNote}` : '');
    const id = def.id;
    const bt = $('#rBtns'); bt.innerHTML = '';
    const add = (t, f, cls) => { const b = h('button', 'btn ' + (cls || ''), t); b.onclick = f; bt.appendChild(b); };
    add(win ? 'もう一度' : '同じ相手にもう一度', () => startBattle(id), 'big');
    add(win ? '相手を選ぶ' : '相手を選び直す', () => { $('#s-result').classList.remove('active'); show('select'); });
    if (win) add('タイトルへ', () => { $('#s-result').classList.remove('active'); AUD.bgm(true); show('title'); }, 'ghost');
    $('#s-result').classList.add('active');
  }
  function abandon() {
    clearTimeout(resultTimer);
    YFX.reset();
    G = null; busy = false;
    show('select');
  }

  /* ---------------- ノイズ素材（粒子） ---------------- */
  (function () {
    const cv = document.createElement('canvas'); cv.width = cv.height = 96;
    const cx = cv.getContext('2d'), im = cx.createImageData(96, 96);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = Math.random() * 255 | 0;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = Math.random() < 0.5 ? 0 : 150;
    }
    cx.putImageData(im, 0, 0);
    document.documentElement.style.setProperty('--noise', `url(${cv.toDataURL()})`);
  })();

  /* ---------------- 起動 ---------------- */
  show('title');
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('service-worker.js').catch(() => {}); });
  }
  // 開発・検証用フック（コンソールから window.__yw で状態を見られる）
  window.__yw = { get G() { return G; }, startBattle, render };
})();
