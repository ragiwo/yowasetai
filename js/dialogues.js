/* =====================================================================
 * dialogues.js — 相手キャラのセリフ（3人 × 15本 = 45本・正本）
 * キー:
 *   start                       戦闘開始
 *   hitSober/hitHoro/hitMeitei/hitDeidei   酒を注がれた時（注がれた後の相手の状態）
 *   weak / strong               勧める時（次の行動の予告とセット。弱い勧め／強い勧め）
 *   enemyHoro/enemyMeitei/enemyDeidei      相手自身の状態変化（最優先）
 *   tsumi                       積み酒が発現した時
 *   enemyLow                    あと少し（相手＝看板娘がピンチ）
 *   playerLow                   あと少し（自分＝プレイヤーがピンチ）
 *   enemyLose                   看板娘が潰れた時（プレイヤー勝利）
 *   playerLose                  プレイヤーが潰れた時（プレイヤー敗北）
 * 優先度・直近回避は ui.js / engine.js 側。プレイヤーのセリフは無い。
 * ===================================================================== */
(function (root) {
  'use strict';
  const DIALOGUES = {
    aoi: {
      start: ['いらっしゃい、見習いさん！ あたしを酔い潰せたら一人前だって。…できるかな？'],
      hitSober: ['ん、いい香り。…って、油断させようとしてる？'],
      hitHoro: ['ふふ、回ってきたかも'],
      hitMeitei: ['あれ、もう一杯あったっけ…？'],
      hitDeidei: ['むにゃ…まだ、だいじょうぶ…'],
      weak: ['はい、あたしからのおすすめ！'],
      strong: ['乾杯しよ？ ね？ 断らないよね？'],
      enemyHoro: ['あ、なんか楽しくなってきた'],
      enemyMeitei: ['あたし、こんなに飲んだっけ…'],
      enemyDeidei: ['もう…目が回る…'],
      tsumi: ['うわ、さっきのが今きた…！'],
      enemyLow: ['ま、まだ潰れてないもん…'],
      playerLow: ['見習いさん、顔赤いよ？ 無理しないでね'],
      enemyLose: ['あー…やられたぁ。…でも、楽しかった'],
      playerLose: ['ほら、言ったでしょ。あたし強いんだから']
    },
    shino: {
      start: ['見習いの腕、見せてもらうわ。…私を酔わせられたら、認めてあげる'],
      hitSober: ['…悪くない注ぎ方ね'],
      hitHoro: ['ふふ、少し回ってきたかも'],
      hitMeitei: ['…あら、私としたことが'],
      hitDeidei: ['もう…見ないで…'],
      weak: ['どうぞ、私のおすすめよ'],
      strong: ['断らないわよね？'],
      enemyHoro: ['…少し、楽しくなってきたわ'],
      enemyMeitei: ['こんなはずじゃ…'],
      enemyDeidei: ['もう…限界、かも…'],
      tsumi: ['っ…！ 後から効くタイプ、ね…'],
      enemyLow: ['…まだよ。まだ酔ってないわ'],
      playerLow: ['あら、もう音を上げるの？ あなたの顔、真っ赤よ'],
      enemyLose: ['…認めるわ。あなたの勝ちよ'],
      playerLose: ['当然の結果ね。お疲れさま、見習いさん']
    },
    hiou: {
      start: ['蔵の酒を語る資格があるか、見せてもらおう。…参れ'],
      hitSober: ['ふむ、悪くない'],
      hitHoro: ['…良い酒だ'],
      hitMeitei: ['ぬ…、効いておる…'],
      hitDeidei: ['もう…立っておれぬ…'],
      weak: ['飲め。これが蔵の味だ'],
      strong: ['遠慮は無用だ。飲み干せ'],
      enemyHoro: ['…悪くない夜だ'],
      enemyMeitei: ['こんな見習いごときに…'],
      enemyDeidei: ['わ、わらわが…'],
      tsumi: ['ぐ…、後から来るとは。…見事だ'],
      enemyLow: ['まだだ…蔵は、守る…'],
      playerLow: ['その目…潰れる者の目だな'],
      enemyLose: ['…見事。蔵の名を、そなたに預けよう'],
      playerLose: ['修業が足りぬな。出直してこい']
    }
  };
  root.YDIALOGUES = DIALOGUES;
  if (typeof module !== 'undefined' && module.exports) module.exports = DIALOGUES;
})(typeof window !== 'undefined' ? window : globalThis);
