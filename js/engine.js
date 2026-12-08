/* =====================================================================
 * engine.js — 戦闘ルール本体（UI非依存。Node でもシミュレーション可能）
 * ===================================================================== */
(function (root) {
  'use strict';
  const D = root.YDATA || require('./data.js');
  const C = D.CONFIG;
  const RANK = D.BAND_RANK;

  function bandOf(drunk, endure) {
    const r = drunk / endure;
    if (r < C.bands[0]) return 'sober';
    if (r < C.bands[1]) return 'horo';
    if (r < C.bands[2]) return 'meitei';
    return 'deidei';
  }
  const formOfBand = b => (b === 'sober' ? 's' : b === 'horo' ? 'h' : 'm');

  class Game {
    constructor(enemyId, deckIds, opts) {
      opts = opts || {};
      this.rng = opts.rng || Math.random;
      this.def = D.ENEMIES[enemyId];
      this.events = [];
      this.turn = 0;
      this.over = null;          // null | 'win' | 'lose'
      this.pending = null;       // 選択待ち {type:'sashimi'|'discard'|'freePour'}
      this.uid = 0;
      this.energy = 0;
      this.sakeCount = 0;
      this.p = { drunk: 0, endure: C.playerEndure, nextEnergy: 0, nextImm: 0, nextLateMul: 1,
                 shield: 0, half: false, eat: null, extraSake: 0, enemyBonus: 0 };
      this.e = { drunk: 0, endure: this.def.endure, rot: 0, weak: this.def.weak || null, weakKnown: false,
                 sealed: null, zakana: false, tsumi: [], grow: 0, peek: false };
      this.deck = this.shuffle(deckIds.slice());
      this.discard = [];
      this.hand = [];
      if (this.def.seal) this.e.sealed = this.pick(D.TYPES);
      if (this.def.weakCycle) this.e.weak = this.pick(D.TYPES.filter(t => t !== this.e.sealed));
      this.bandP = 'sober';
      this.bandE = 'sober';
    }

    /* ---------- 基本ユーティリティ ---------- */
    rand() { return this.rng(); }
    pick(a) { return a[Math.floor(this.rand() * a.length)]; }
    shuffle(a) {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(this.rand() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }
    emit(type, data) { this.events.push(Object.assign({ type }, data || {})); }
    drain() { const ev = this.events; this.events = []; return ev; }

    pBand() { return bandOf(this.p.drunk, this.p.endure); }
    eBand() { return bandOf(this.e.drunk, this.e.endure); }
    eRank() { return RANK[this.eBand()]; }
    card(inst) { return D.CARD_BY_ID[inst.id]; }
    formKeyFor(card) {
      return formOfBand(card.kind === 'sake' ? this.eBand() : this.pBand());
    }
    sakeLimit() {
      return (this.eRank() >= 2 ? C.sakeLimitMeitei : C.sakeLimit) + this.p.extraSake;
    }

    /* ---------- 山札・手札 ---------- */
    draw(n) {
      for (let i = 0; i < n; i++) {
        if (this.deck.length === 0) {
          if (this.discard.length === 0) break;
          this.deck = this.shuffle(this.discard);
          this.discard = [];
          this.emit('log', { text: '山札を切り直した' });
        }
        const id = this.deck.pop();
        if (this.hand.length >= C.handLimit) {
          this.discard.push(id);
          this.emit('float', { who: 'p', text: '手札上限', tone: 'info' });
          continue;
        }
        this.hand.push({ uid: ++this.uid, id });
      }
      this.emit('sfx', { name: 'card' });
    }

    /* ---------- 開始・ターン ---------- */
    start() {
      this.draw(C.startHand);
      this.startTurn();
    }

    startTurn() {
      const e = this.e;
      this.turn++;
      this.sakeCount = 0;
      this.p.extraSake = 0;
      // 1. 積み酒の発現（刺身で育った分を含む）
      if (e.grow > 0) { e.tsumi.forEach(t => { t.amt += 1; }); e.grow--; }
      const due = e.tsumi.filter(t => t.due <= this.turn);
      if (due.length) {
        e.tsumi = e.tsumi.filter(t => t.due > this.turn);
        const sum = due.reduce((a, t) => a + t.amt, 0);
        this.emit('tsumi', { amount: sum });
        this.emit('say', { cat: 'tsumi', pri: 6 });
        this.addEnemy(sum, '積み酒');
      }
      if (this.checkEnd()) return;
      // 2. 自分の酔いが抜ける → 状態判定はこの後
      if (this.p.drunk > 0) {
        this.p.drunk = Math.max(0, this.p.drunk - C.playerRecover);
        this.emit('float', { who: 'p', text: '−' + C.playerRecover, tone: 'good' });
      }
      this.checkBands();
      const lowE = this.e.endure - this.e.drunk <= C.lowMargin, lowP = this.p.endure - this.p.drunk <= C.lowMargin;
      if (lowE && !this.lowE) this.emit('say', { cat: 'enemyLow', pri: 4 });
      else if (lowP && !this.lowP) this.emit('say', { cat: 'playerLow', pri: 4 });
      this.lowE = lowE; this.lowP = lowP;
      // 3. エネルギー回復・ドロー
      this.energy = C.energy + this.p.nextEnergy;
      this.p.nextEnergy = 0;
      this.draw(C.drawPerTurn);
      this.emit('turnStart', { turn: this.turn });
    }

    /* ---------- 酔いの増減 ---------- */
    addEnemy(n, label) {
      const e = this.e;
      e.drunk = Math.max(0, e.drunk + n);
      if (n !== 0) this.emit('float', { who: 'e', text: (n > 0 ? '+' : '') + n + (label ? ' ' + label : ''), tone: n > 0 ? 'hit' : 'good' });
      this.flushIfDeidei();
    }
    addPlayer(n) {
      this.p.drunk = Math.max(0, this.p.drunk + n);
      if (n !== 0) this.emit('float', { who: 'p', text: (n > 0 ? '+' : '') + n, tone: n > 0 ? 'bad' : 'good' });
    }
    // 泥酔：積み酒は全て即時発現
    flushIfDeidei() {
      const e = this.e;
      if (this.eBand() === 'deidei' && e.tsumi.length) {
        const sum = e.tsumi.reduce((a, t) => a + t.amt, 0);
        e.tsumi = [];
        this.emit('tsumi', { amount: sum, instant: true });
        e.drunk += sum;
        this.emit('float', { who: 'e', text: '積み酒 +' + sum, tone: 'hit' });
      }
    }
    releaseTsumi(count) {
      const e = this.e;
      if (!e.tsumi.length) return;
      e.tsumi.sort((a, b) => a.due - b.due);
      const take = count === 'all' ? e.tsumi.length : Math.min(count, e.tsumi.length);
      const got = e.tsumi.splice(0, take);
      const sum = got.reduce((a, t) => a + t.amt, 0);
      this.emit('tsumi', { amount: sum, instant: true });
      this.addEnemy(sum, '積み酒');
    }

    /* ---------- 酒を注ぐ ---------- */
    // known=true のとき、未判明の弱点は計算に含めない（UI表示用）
    calcSake(card, form, known) {
      const f = card.forms[form], e = this.e, p = this.p, def = this.def;
      let imm = (f.imm || 0) + p.nextImm;
      let late = (f.late || 0) * p.nextLateMul;
      const notes = [];
      let weakHit = false;
      if (e.sealed === card.type) return { imm: 0, late: 0, sealed: true, weakHit: false, notes: ['系統封じ'] };
      if (e.weak && e.weak === card.type && (!known || e.weakKnown)) { imm += C.weakBonus; weakHit = true; notes.push('弱点'); }
      if (def.resist && def.resist === card.type) {
        const m = this.eRank() >= 1 ? C.resistMultHoro : C.resistMult;
        imm = Math.floor(imm * m); late = Math.floor(late * m); notes.push('耐性');
      }
      if (e.zakana && this.eRank() < 2) { imm = Math.floor(imm / 2); late = Math.floor(late / 2); notes.push('肴で防御'); }
      return { imm, late, sealed: false, weakHit, notes };
    }
    previewSake(card) { return this.calcSake(card, this.formKeyFor(card), true); }

    pourSake(card, form, free) {
      const e = this.e, p = this.p;
      const r = this.calcSake(card, form, false);
      p.nextImm = 0; p.nextLateMul = 1; e.zakana = false;
      if (!free && !card.noCount) this.sakeCount++;
      this.emit('sfx', { name: 'pour' });
      if (r.weakHit) { e.weakKnown = true; this.emit('weakHit', {}); }
      if (r.sealed) this.emit('float', { who: 'e', text: '封じられた！', tone: 'info' });
      if (r.imm > 0) this.addEnemy(r.imm);
      if (r.late > 0) {
        e.tsumi.push({ amt: r.late, due: this.turn + C.tsumiDelay });
        this.emit('tsumiAdd', { amount: r.late });
        this.flushIfDeidei();
      }
      this.emit('say', { cat: { sober: 'hitSober', horo: 'hitHoro', meitei: 'hitMeitei', deidei: 'hitDeidei' }[this.eBand()], pri: 3 });
      const f = card.forms[form];
      (f.x || []).forEach(x => {
        if (x === 'rawNext') p.enemyBonus += 1;
        else if (x === 'release1') this.releaseTsumi(1);
        else if (x === 'endure-1') { e.endure = Math.max(1, e.endure - 1); this.emit('float', { who: 'e', text: '耐久−1', tone: 'hit' }); }
      });
    }

    /* ---------- カードを使う ---------- */
    canPlay(i) {
      if (this.over || this.pending) return { ok: false, reason: 'busy' };
      const inst = this.hand[i];
      if (!inst) return { ok: false, reason: 'none' };
      const card = this.card(inst);
      if (card.cost > this.energy) return { ok: false, reason: 'エネルギーが足りない' };
      if (card.kind === 'sake' && !card.noCount && this.sakeCount >= this.sakeLimit())
        return { ok: false, reason: '今ターンは、これ以上酒を注げない' };
      return { ok: true };
    }

    play(i) {
      const chk = this.canPlay(i);
      if (!chk.ok) return chk;
      const inst = this.hand[i], card = this.card(inst);
      const form = this.formKeyFor(card);
      this.energy -= card.cost;
      this.hand.splice(i, 1);
      this.discard.push(inst.id);
      this.emit('played', { card: card.id, form, uid: inst.uid });
      if (card.kind === 'sake') this.pourSake(card, form, false);
      else this.runFx(card.forms[form].fx);
      this.afterAction();
      return { ok: true };
    }

    condOk(c) {
      if (!c) return true;
      if (c.eb && !c.eb.includes(this.eBand())) return false;
      if (c.pb && !c.pb.includes(this.pBand())) return false;
      return true;
    }

    runFx(fx) {
      const p = this.p, e = this.e;
      for (const op of fx) {
        if (!this.condOk(op.if)) continue;
        switch (op.op) {
          case 'nextImm': p.nextImm += op.n; break;
          case 'nextLateMul': p.nextLateMul *= op.n; break;
          case 'selfEndure':
            p.endure = Math.max(1, p.endure + op.n);
            this.emit('float', { who: 'p', text: '耐久' + (op.n > 0 ? '+' : '') + op.n, tone: op.n > 0 ? 'good' : 'bad' });
            break;
          case 'selfDrunk': this.addPlayer(op.n); break;
          case 'enemyDrunk': this.emit('sfx', { name: 'cup' }); this.addEnemy(op.n); break;
          case 'enemyEndure':
            e.endure = Math.max(1, e.endure + op.n);
            this.emit('float', { who: 'e', text: '耐久' + op.n, tone: 'hit' });
            break;
          case 'draw': this.draw(op.n); break;
          case 'nextEnergy': p.nextEnergy += op.n; break;
          case 'extraSake': p.extraSake += op.n; break;
          case 'nextReduce': p.shield += op.n; break;
          case 'nextHalf': p.half = true; break;
          case 'reveal':
            if (op.weak) {
              e.weakKnown = true;
              this.emit('float', { who: 'e', text: e.weak ? '弱点：' + e.weak : '弱点なし', tone: 'info' });
            }
            if (op.peek) e.peek = true;
            break;
          case 'release': {
            const n = e.tsumi.length;
            if (!n) break;
            const r = this.eRank();
            this.releaseTsumi(op.mode === 'byBand' ? (r === 0 ? 1 : r === 1 ? Math.ceil(n / 2) : 'all') : op.n);
            break;
          }
          case 'sashimi': this.pending = { type: 'sashimi' }; break;
          case 'drawDiscard':
            this.draw(op.draw);
            if (this.hand.length) this.pending = { type: 'discard', n: op.discard };
            break;
          case 'freePour':
            if (this.hand.some(h => this.card(h).kind === 'sake')) this.pending = { type: 'freePour' };
            break;
        }
      }
    }

    // 選択待ちの解決。arg: sashimi='self'|'enemy' / discard,freePour=手札index(freePourはnull可)
    resolvePending(arg) {
      const pd = this.pending;
      if (!pd) return;
      if (pd.type === 'sashimi') {
        if (arg === 'self') this.p.eat = { amt: C.sashimiEatAmt, left: C.sashimiEatTurns };
        else this.e.grow = C.sashimiGrowTurns;
        this.pending = null;
      } else if (pd.type === 'discard') {
        const inst = this.hand.splice(arg, 1)[0];
        if (inst) this.discard.push(inst.id);
        this.pending = null;
      } else if (pd.type === 'freePour') {
        this.pending = null;
        if (arg != null) {
          const inst = this.hand.splice(arg, 1)[0];
          const card = this.card(inst);
          this.discard.push(inst.id);
          this.emit('played', { card: card.id, form: this.formKeyFor(card), uid: inst.uid, free: true });
          this.pourSake(card, this.formKeyFor(card), true);
        }
      }
      this.afterAction();
    }

    afterAction() {
      this.checkBands();
      this.checkEnd();
    }

    /* ---------- 敵の行動 ---------- */
    intentInfo(offset) {
      offset = offset || 0;
      const rot = this.def.rotation;
      const act = rot[(this.e.rot + offset) % rot.length];
      let base = act.value;
      if (act.bonus && this.eRank() >= RANK[act.bonus.minBand]) base = act.bonus.value;
      if (act.kind === 'pour' && offset === 0) base += this.p.enemyBonus;
      const eff = act.kind === 'pour' ? this.calcIncoming(base) : null;
      return { act, base, eff };
    }
    calcIncoming(v) {
      const p = this.p;
      if (p.half) v = Math.floor(v / 2);
      v -= p.shield;
      if (p.eat && p.eat.left > 0) v -= p.eat.amt;
      return Math.max(0, v);
    }

    enemyAct() {
      const e = this.e, def = this.def, p = this.p;
      if (this.over) return;
      if (def.regen && e.drunk > 0) {
        e.drunk = Math.max(0, e.drunk - def.regen);
        this.emit('float', { who: 'e', text: '−' + def.regen, tone: 'good' });
      }
      const { act, base, eff } = this.intentInfo(0);
      let text = '';
      if (act.kind === 'pour') {
        p.shield = 0; p.half = false; p.enemyBonus = 0;
        text = '酔い+' + eff + (eff !== base ? '（' + base + '→' + eff + '）' : '');
        this.emit('sfx', { name: 'cup' });
        this.addPlayer(eff);
      } else if (act.kind === 'water') {
        e.drunk = Math.max(0, e.drunk - act.value);
        text = '自分の酔い−' + act.value;
        this.emit('float', { who: 'e', text: '−' + act.value, tone: 'good' });
      } else if (act.kind === 'zakana') {
        e.zakana = true;
        text = '次に受ける酒の酔いが半分に';
        if (act.selfDrunk) { this.addEnemy(act.selfDrunk); text += '　自分の酔い＋' + act.selfDrunk; }
      } else if (act.kind === 'seal') {
        const old = e.sealed;
        e.sealed = this.pick(D.TYPES.filter(t => t !== old));
        text = '封じる系統：' + e.sealed;
        if (act.selfDrunk) { this.addEnemy(act.selfDrunk); text += '　自分の酔い＋' + act.selfDrunk; }
      }
      this.emit('enemyAct', { name: act.name, text, kind: act.kind });
      if (p.eat) { p.eat.left--; if (p.eat.left <= 0) p.eat = null; }
      e.rot++;
      e.peek = false;
      if (def.weakCycle && this.turn % def.weakCycle === 0) {
        e.weak = this.pick(D.TYPES.filter(t => t !== e.sealed && t !== e.weak));
        e.weakKnown = false;
        this.emit('weakChanged', {});
      }
      this.afterAction();
    }

    /* ---------- 状態変化・決着 ---------- */
    checkBands() {
      const pb = this.pBand(), eb = this.eBand();
      if (eb !== this.bandE) {
        const up = RANK[eb] > RANK[this.bandE];
        this.bandE = eb;
        this.emit('bandChange', { who: 'e', band: eb, up });
        if (up) {
          const t = { horo: '耐性が薄れる', meitei: '酒を2枚まで注げる／肴の防御は効かない', deidei: '積み酒が一気に発現する' }[eb];
          this.emit('banner', { text: '隙！　' + this.def.name + 'が' + D.BAND_NAMES[eb] + '　— ' + t, tone: 'gap' });
          this.emit('say', { cat: { horo: 'enemyHoro', meitei: 'enemyMeitei', deidei: 'enemyDeidei' }[eb], pri: 10 });
          this.emit('sfx', { name: 'state' });
        }
      }
      if (pb !== this.bandP) {
        const up = RANK[pb] > RANK[this.bandP];
        this.bandP = pb;
        this.emit('bandChange', { who: 'p', band: pb, up });
        this.emit('banner', { text: '自分が' + D.BAND_NAMES[pb] + 'に', tone: up ? 'state' : 'calm' });
        this.emit('sfx', { name: 'state' });
      }
    }

    checkEnd() {
      if (this.over) return true;
      if (this.e.drunk >= this.e.endure) this.over = 'win';
      else if (this.p.drunk >= this.p.endure) this.over = 'lose';
      if (this.over) this.emit('over', { result: this.over });
      return !!this.over;
    }
  }

  root.YENGINE = { Game, bandOf, formOfBand };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.YENGINE;
})(typeof window !== 'undefined' ? window : globalThis);
