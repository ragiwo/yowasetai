/* =====================================================================
 * data.js — 数値・カード・敵のデータ定義（調整はここだけで完結する）
 *  形態キー: s=しらふ / h=ほろ酔い / m=酩酊以上
 *  銘柄カード(kind:'sake')の形態は「相手の状態」、それ以外は「自分の状態」で決まる。
 * ===================================================================== */
(function (root) {
  'use strict';

  /* ---------- 全体の数値（叩き台） ---------- */
  const CONFIG = {
    playerEndure: 20,
    startHand: 3,
    drawPerTurn: 2,
    energy: 3,
    handLimit: 8,
    bands: [0.3, 0.6, 0.85],   // しらふ|ほろ酔い|酩酊|泥酔 の境目（耐久に対する割合）
    playerRecover: 1,          // 自分の手番開始時に抜ける酔い
    tsumiDelay: 2,             // 積み酒が発現するまでのターン数
    weakBonus: 1,              // 弱点の系統の酒：即効＋
    resistMult: 0.5,           // 耐性の系統の酒：倍率（切り捨て）
    resistMultHoro: 0.75,      // 相手がほろ酔い以上のとき耐性は半分に弱まる（0.5→0.75）
    sashimiEatAmt: 3,          // 刺身(自分が食べる)：勧めの酔い−
    sashimiEatTurns: 2,        //   …その持続ターン数
    sashimiGrowTurns: 4,       // 刺身(相手に振る舞う)：積み酒が育つターン数
    sakeLimit: 1,              // 1ターンに注げる酒（銘柄）の枚数
    sakeLimitMeitei: 2,        //   …相手が酩酊以上のとき
    deckSize: 10,
    maxCopies: 2,              // デッキ編集での同名カード上限
    lowMargin: 4,              // 「あと少し」のセリフ：耐久まで残りこの値以下で発話
    eNaturalFloor: 0
  };

  const BAND_NAMES = { sober: 'しらふ', horo: 'ほろ酔い', meitei: '酩酊', deidei: '泥酔' };
  const BAND_RANK = { sober: 0, horo: 1, meitei: 2, deidei: 3 };
  const FORM_NAMES = { s: 'しらふ', h: 'ほろ酔い', m: '酩酊以上' };
  const TYPES = ['香り', '重い', '甘口', '辛口'];
  const KIND_NAMES = { sake: '銘柄', pour: '注ぎ方', snack: '肴', misc: '水・場', draw: 'ドロー' };
  const KIND_MARK = { sake: '酒', pour: '注', snack: '肴', misc: '場', draw: '引' };

  /* ---------- カード ---------- */
  // 銘柄: 形態 {imm:即効, late:遅効(積み酒), x:[特殊]}
  const S = (id, name, type, cost, s, h, m, note, extra) =>
    Object.assign({ id, name, kind: 'sake', type, cost, forms: { s, h, m }, note: note || '' }, extra || {});
  // 非銘柄: 形態 {text, fx:[ops]}   ops は engine.js の runFx を参照
  const T = (id, name, kind, cost, forms, note, extra) =>
    Object.assign({ id, name, kind, cost, forms, note: note || '' }, extra || {});
  const ALL = (fx, text) => ({ s: { text, fx }, h: { text, fx }, m: { text, fx } });

  const CARDS = [
    /* ---- 銘柄カード（id = 100 + 通し番号。旧 1〜12 は廃止） ---- */
    S(101, '大吟醸・冷酒', '香り', 3, { imm: 5, late: 5 }, { imm: 6, late: 3 }, { imm: 4, late: 1 }, '即効最強クラス＋遅効'),
    S(102, '大吟醸・ひや', '香り', 2, { imm: 5, late: 3 }, { imm: 6, late: 2 }, { imm: 4, late: 1 }),
    S(103, '大吟醸・熱燗', '香り', 2, { imm: 7 }, { imm: 8 }, { imm: 8, x: ['release1'] }, '遅効なし・即効特化'),
    S(104, '吟醸・冷酒', '香り', 3, { imm: 4, late: 5 }, { imm: 5, late: 3 }, { imm: 3, late: 1 }),
    S(105, '吟醸・ひや', '香り', 2, { imm: 4, late: 3 }, { imm: 5, late: 2 }, { imm: 3, late: 1 }),
    S(106, '吟醸・温燗', '香り', 1, { imm: 4, late: 2 }, { imm: 5, late: 1 }, { imm: 4, late: 1 }),
    S(107, '純米・冷酒', '重い', 2, { imm: 3, late: 5 }, { imm: 4, late: 4 }, { imm: 3, late: 2 }),
    S(108, '純米・ひや', '重い', 1, { imm: 3, late: 3 }, { imm: 4, late: 2 }, { imm: 3, late: 1 }),
    S(109, '純米・熱燗', '重い', 1, { imm: 5 }, { imm: 6 }, { imm: 6, x: ['release1'] }),
    S(110, '本醸造・冷酒', '辛口', 2, { imm: 2, late: 5 }, { imm: 3, late: 4 }, { imm: 2, late: 3 }),
    S(111, '本醸造・ひや', '辛口', 1, { imm: 2, late: 3 }, { imm: 3, late: 2 }, { imm: 2, late: 2 }),
    S(112, '本醸造・熱燗', '辛口', 1, { imm: 4 }, { imm: 5 }, { imm: 5, x: ['release1'] }),
    S(113, 'スパークリング', '甘口', 1, { imm: 2, late: 1 }, { imm: 3, late: 1 }, { imm: 4, late: 1 }, '安定枠'),
    S(114, '貴醸酒', '甘口', 1, { imm: 1, late: 6 }, { imm: 3, late: 4 }, { imm: 4, late: 2 }, '遅効最大'),
    S(115, '低アルコール酒', '甘口', 1, { imm: 1, late: 1 }, { imm: 2, late: 1 }, { imm: 2, late: 2 }, '1ターン1枚の制限に数えない', { noCount: true }),
    S(116, '秘蔵の大吟醸', '香り', 3, { imm: 3, late: 10 }, { imm: 5, late: 5 }, { imm: 3, late: 2 }, 'レア・切り札', { rare: true }),

    /* ---- 注ぎ方カード（自分の状態で変化） ---- */
    T(13, 'もっきり注ぎ', 'pour', 0, {
      s: { text: '次に注ぐ酒の即効＋2', fx: [{ op: 'nextImm', n: 2 }] },
      h: { text: '次に注ぐ酒の即効＋4', fx: [{ op: 'nextImm', n: 4 }] },
      m: { text: '次に注ぐ酒の即効＋6。自分の耐久−2', fx: [{ op: 'nextImm', n: 6 }, { op: 'selfEndure', n: -2 }] }
    }),
    T(14, '献杯', 'pour', 1, {
      s: { text: '次に注ぐ酒の遅効を2倍', fx: [{ op: 'nextLateMul', n: 2 }] },
      h: { text: '次に注ぐ酒の即効＋3', fx: [{ op: 'nextImm', n: 3 }] },
      m: { text: '次に注ぐ酒の即効＋5。自分の酔い＋1', fx: [{ op: 'nextImm', n: 5 }, { op: 'selfDrunk', n: 1 }] }
    }),
    T(15, '回し飲み', 'pour', 1, {
      s: { text: '相手の酔い＋1', fx: [{ op: 'enemyDrunk', n: 1 }] },
      h: { text: '相手の酔い＋2。1枚引く', fx: [{ op: 'enemyDrunk', n: 2 }, { op: 'draw', n: 1 }] },
      m: { text: '相手の酔い＋3。自分の酔い＋2', fx: [{ op: 'enemyDrunk', n: 3 }, { op: 'selfDrunk', n: 2 }] }
    }),
    T(16, '一気あおり', 'pour', 1, {
      s: { text: '次に注ぐ酒の即効＋2', fx: [{ op: 'nextImm', n: 2 }] },
      h: { text: '次に注ぐ酒の即効＋4', fx: [{ op: 'nextImm', n: 4 }] },
      m: { text: '次に注ぐ酒の即効＋6。自分の酔い＋3', fx: [{ op: 'nextImm', n: 6 }, { op: 'selfDrunk', n: 3 }] }
    }),
    T(17, '徳利の追加', 'pour', 1, {
      s: { text: '次のターンのエネルギー＋1', fx: [{ op: 'nextEnergy', n: 1 }] },
      h: { text: '2枚引く', fx: [{ op: 'draw', n: 2 }] },
      m: { text: '2枚引く。自分の耐久−1', fx: [{ op: 'draw', n: 2 }, { op: 'selfEndure', n: -1 }] }
    }),
    T(18, 'ラストオーダー', 'pour', 2, {
      s: { text: 'このターン、酒をもう1枚注げる', fx: [{ op: 'extraSake', n: 1 }] },
      h: { text: 'このターン、酒をもう1枚注げる。次に注ぐ酒の即効＋2', fx: [{ op: 'extraSake', n: 1 }, { op: 'nextImm', n: 2 }] },
      m: { text: 'このターン、酒をもう1枚注げる。次に注ぐ酒の即効＋2。自分の酔い＋2', fx: [{ op: 'extraSake', n: 1 }, { op: 'nextImm', n: 2 }, { op: 'selfDrunk', n: 2 }] }
    }),

    /* ---- 肴カード ---- */
    T(19, '枝豆', 'snack', 0, {
      s: { text: '次に勧められる酒の酔い−2', fx: [{ op: 'nextReduce', n: 2 }] },
      h: { text: '次に勧められる酒の酔い−2。追加で1枚引く', fx: [{ op: 'nextReduce', n: 2 }, { op: 'draw', n: 1 }] },
      m: { text: '次に勧められる酒の酔い−2', fx: [{ op: 'nextReduce', n: 2 }] }
    }),
    T(20, '塩辛', 'snack', 1, {
      s: { text: '次に勧められる酒の酔い−4', fx: [{ op: 'nextReduce', n: 4 }] },
      h: { text: '次に勧められる酒の酔い−4', fx: [{ op: 'nextReduce', n: 4 }] },
      m: { text: '次に勧められる酒の酔い−4。自分の耐久＋1', fx: [{ op: 'nextReduce', n: 4 }, { op: 'selfEndure', n: 1 }] }
    }),
    T(21, '刺身の盛り合わせ', 'snack', 2,
      ALL([{ op: 'sashimi' }], '選ぶ：自分が食べる＝2ターン、勧めの酔い−3／相手に振る舞う＝相手の積み酒が毎ターン＋1ずつ育つ')),
    T(22, '漬物の盛り合わせ', 'snack', 0, {
      s: { text: '1枚引く', fx: [{ op: 'draw', n: 1 }] },
      h: { text: '自分の酔い−2', fx: [{ op: 'selfDrunk', n: -2 }] },
      m: { text: '自分の酔い−2', fx: [{ op: 'selfDrunk', n: -2 }] }
    }),

    /* ---- 水・場作り・条件カード ---- */
    T(23, '和らぎ水', 'misc', 0, {
      s: { text: '次に勧められる酒の酔いが半分', fx: [{ op: 'nextHalf' }] },
      h: { text: '自分の酔い−3', fx: [{ op: 'selfDrunk', n: -3 }] },
      m: { text: '自分の酔い−3', fx: [{ op: 'selfDrunk', n: -3 }] }
    }),
    T(24, 'お冷やの追加', 'misc', 1, {
      s: { text: '次に勧められる酒の酔い−3', fx: [{ op: 'nextReduce', n: 3 }] },
      h: { text: '自分の酔い−4', fx: [{ op: 'selfDrunk', n: -4 }] },
      m: { text: '自分の酔い−4', fx: [{ op: 'selfDrunk', n: -4 }] }
    }),
    T(25, '付き合い酒（乾杯）', 'misc', 1,
      ALL([{ op: 'selfDrunk', n: 3 }, { op: 'enemyDrunk', n: 3 }, { op: 'enemyEndure', n: -1, if: { eb: ['meitei', 'deidei'] } }],
        '自分と相手の酔い＋3ずつ。相手が酩酊以上なら相手の耐久−1も')),
    T(26, '利き酒', 'misc', 0, {
      s: { text: '相手の弱点と、その次の勧めが分かる。1枚引く', fx: [{ op: 'reveal', weak: true, peek: true }, { op: 'draw', n: 1 }] },
      h: { text: '相手の弱点が分かる', fx: [{ op: 'reveal', weak: true }] },
      m: { text: '何も分からない。相手の酔い＋1', fx: [{ op: 'enemyDrunk', n: 1 }] }
    }),
    T(27, '酔いが回る', 'misc', 1,
      ALL([{ op: 'release', mode: 'byBand' }], '相手の積み酒を発現：相手しらふ＝1つだけ／ほろ酔い＝半分／酩酊以上＝全部')),
    T(28, '止めの燗', 'misc', 2,
      ALL([
        { op: 'enemyDrunk', n: 2, if: { eb: ['sober', 'meitei', 'deidei'] } },
        { op: 'enemyDrunk', n: 3, if: { eb: ['horo'] } },
        { op: 'freePour', if: { eb: ['deidei'] } }
      ], '相手の酔い＋2（ほろ酔いで＋3）。相手が泥酔なら、手札の酒1枚をコストなしで注げる')),

    /* ---- ドローカード ---- */
    T(29, 'お品書きをめくる', 'draw', 0, ALL([{ op: 'draw', n: 1 }], '1枚引く')),
    T(30, '大将のおすすめ', 'draw', 1, ALL([{ op: 'draw', n: 2 }], '2枚引く')),
    T(31, '相席の縁', 'draw', 2, ALL([{ op: 'drawDiscard', draw: 3, discard: 1 }], '3枚引いて、1枚捨てる'))
  ];

  /* ---------- 形態別カード名（しらふ／ほろ酔い／酩酊以上）。未記載のカードは基本名 ---------- */
  const NAMES = {
    101: { s: '大吟醸・冷酒', h: '香り立つ大吟醸', m: '香りの抜けた大吟醸' },
    102: { s: '大吟醸・ひや', h: '冴える大吟醸', m: '鈍る大吟醸' },
    103: { s: '大吟醸・熱燗', h: '温みの大吟醸', m: '回りの大吟醸' },
    104: { s: '吟醸・冷酒', h: '香りの開く吟醸', m: '香りの消える吟醸' },
    105: { s: '吟醸・ひや', h: 'キレの増す吟醸', m: '丸くなる吟醸' },
    106: { s: '吟醸・温燗', h: 'ふくらむ温燗', m: '回る温燗' },
    107: { s: '純米・冷酒', h: '旨みの開く純米', m: '重さの残る純米' },
    108: { s: '純米・ひや', h: '締まる純米', m: '鈍る純米' },
    109: { s: '純米・熱燗', h: '温みの純米', m: '回りの純米' },
    110: { s: '本醸造・冷酒', h: '遅れて来る本醸造', m: 'まだ残る本醸造' },
    111: { s: '本醸造・ひや', h: 'すっきり本醸造', m: '粘る本醸造' },
    112: { s: '本醸造・熱燗', h: '温みの回る熱燗', m: '酔いを回す熱燗' },
    113: { s: 'スパークリング', h: '泡の弾けるスパークリング', m: '喉を通る泡' },
    114: { s: '貴醸酒', h: '甘みの開く貴醸酒', m: '重なる貴醸酒' },
    115: { s: '低アルコール酒', h: '軽さに任せる一杯', m: '油断の軽さ' },
    116: { s: '秘蔵の大吟醸', h: '香りの奔流・秘蔵', m: '秘蔵の無駄遣い' },
    13: { s: '正確なもっきり', h: '勢いのもっきり', m: 'なみなみもっきり' },
    14: { s: '静かな献杯', h: 'ノリの献杯', m: '無礼講の献杯' },
    15: { s: '礼儀の回し飲み', h: '弾む回し飲み', m: '止まらない回し飲み' },
    16: { s: '様子見あおり', h: '勢いあおり', m: '一気の代償' },
    17: { s: '次への布石', h: '場の回る追加', m: '無理な追加' },
    18: { s: '計画的ラストオーダー', h: '盛り上がりのラスト', m: '背水のラストオーダー' }
  };
  CARDS.forEach(c => { if (NAMES[c.id]) c.names = NAMES[c.id]; });

  const CARD_BY_ID = {};
  CARDS.forEach(c => { CARD_BY_ID[c.id] = c; });

  /* 初期状態で使える基本カード10種（それ以外は勝利報酬で解放） */
  const BASE_CARDS = [112, 111, 108, 113, 25, 13, 19, 22, 23, 29];
  const DEFAULT_DECK = BASE_CARDS.slice();   // 基本10種を各1枚
  /* 報酬プール（敵ごと。勝利時に未解放カードから最大3択） */
  const REWARDS = {
    aoi: [115, 107, 106, 114, 15, 30],
    shino: [104, 105, 102, 26, 27, 14, 31],
    hiou: [101, 103, 110, 109, 116, 18, 28, 21, 16, 17, 20, 24]
  };
  const REWARD_CHOICES = 3;
  const REWARD_SOURCE = {};
  Object.keys(REWARDS).forEach(e => REWARDS[e].forEach(id => { REWARD_SOURCE[id] = e; }));

  /* ---------- 銘柄カードの効果文を生成 ---------- */
  const X_TEXT = { release1: '積み酒を1つ発現させる', 'endure-1': '相手の耐久−1', rawNext: '反動：次の相手の勧め＋1' };
  function sakeText(f) {
    const p = [];
    if (f.imm) p.push('酔い＋' + f.imm);
    if (f.late) p.push('積み酒＋' + f.late + '（2ターン後に発現）');
    let t = p.join('、');
    if (f.x) t += (t ? '。' : '') + f.x.map(k => X_TEXT[k]).join('。');
    return t;
  }
  function getForm(card, k) { return card.forms[k]; }
  function formText(card, k) {
    const f = card.forms[k];
    return card.kind === 'sake' ? sakeText(f) : f.text;
  }
  /* 形態ごとのカード名。未設定なら基本名（cards_v1 の形態別名を使う場合はここに追記） */
  function formName(card, k) {
    return (card.names && card.names[k]) || card.name;
  }
  /* 3形態すべてが同一効果か（図鑑で一括解放する判定用） */
  function isUniform(card) {
    if (card.kind === 'sake') return false;
    const a = card.forms.s.text;
    return card.forms.h.text === a && card.forms.m.text === a;
  }

  /* ---------- 敵 ---------- */
  // rotation の各要素: kind = pour(勧め) / water(自分の酔い−) / zakana(肴で防御) / seal(系統封じ変更)
  //   say   = セリフ分類（dialogues.js のキー）
  //   bonus = 敵がminBand以上のとき value を差し替え
  const ENEMIES = {
    aoi: {
      id: 'aoi', order: 1, name: '澪', img: 'assets/enemy_aoi.png',
      endure: 20, regen: 1, weak: '甘口', resist: null,
      face: { x: 0.52, y: 0.27 },
      traits: ['毎ターン、自分の酔いが1抜ける（回復が速い）', '弱点がある（利き酒で判明）'],
      rotation: [
        { name: '様子見の勧め', kind: 'pour', value: 3, say: 'weak' },
        { name: 'ノリの勧め', kind: 'pour', value: 5, bonus: { minBand: 'horo', value: 6 }, say: 'strong' },
        { name: '水を飲む', kind: 'water', value: 2, say: 'water' }
      ]
    },
    shino: {
      id: 'shino', order: 2, name: '獺祭', img: 'assets/enemy_shino.png',
      endure: 44, regen: 0, weak: '甘口', resist: '辛口',
      face: { x: 0.46, y: 0.27 },
      traits: ['辛口の酒は酔いが半分（切り捨て）', '甘口に弱い（利き酒で判明）', '肴で防御する'],
      rotation: [
        { name: '静かな勧め', kind: 'pour', value: 7, say: 'weak' },
        { name: '強い勧め', kind: 'pour', value: 8, bonus: { minBand: 'meitei', value: 9 }, say: 'strong' },
        { name: '肴を勧める', kind: 'zakana', value: 0, selfDrunk: 2, say: 'special' },
        { name: '水で口直し', kind: 'water', value: 2, say: 'water' }
      ]
    },
    hiou: {
      id: 'hiou', order: 3, name: '赤武', img: 'assets/enemy_hiou.png',
      endure: 46, regen: 0, weak: null, resist: null, seal: true, weakCycle: 3,
      face: { x: 0.52, y: 0.25 },
      traits: ['味の系統を1つ無効化している', '弱点が3ターンごとに移ろう'],
      rotation: [
        { name: '静かな勧め', kind: 'pour', value: 6, say: 'weak' },
        { name: '強い勧め', kind: 'pour', value: 7, say: 'strong' },
        { name: '系統封じを変える', kind: 'seal', value: 0, selfDrunk: 2, say: 'special' },
        { name: '振る舞い酒', kind: 'pour', value: 9, say: 'strong' }
      ]
    }
  };
  const ENEMY_ORDER = ['aoi', 'shino', 'hiou'];

  root.YDATA = {
    CONFIG, BAND_NAMES, BAND_RANK, FORM_NAMES, TYPES, KIND_NAMES, KIND_MARK,
    CARDS, CARD_BY_ID, DEFAULT_DECK, BASE_CARDS, REWARDS, REWARD_CHOICES, REWARD_SOURCE, ENEMIES, ENEMY_ORDER,
    sakeText, formText, formName, getForm, isUniform
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.YDATA;
})(typeof window !== 'undefined' ? window : globalThis);
