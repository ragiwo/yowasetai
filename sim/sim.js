// 簡易ボットによる勝率シミュレーション: node sim/sim.js [試行回数]
const D = require('../js/data.js'); const E = require('../js/engine.js');
const N = +process.argv[2] || 2000;
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function score(g,i){
  const c=g.card(g.hand[i]);
  if(c.kind==='sake') return 50 + c.cost*2;                    // 酒は最後寄り（修飾の後）
  if(c.kind==='pour'||c.id===19||c.id===20) return g.hand.some(h=>g.card(h).kind==='sake')?100:5;
  if(c.id===23||c.id===24||c.id===22){ return g.p.drunk>=10?120:(c.cost===0?60:1) }
  if(c.kind==='draw') return 90;
  if(c.id===25) return g.p.drunk<=8?40:-1;
  if(c.id===26||c.id===27||c.id===28) return 45;
  return 30;
}
function run(enemy, seed, deck){
  const g=new E.Game(enemy, deck, {rng:mulberry(seed)});
  g.start(); let guard=0;
  while(!g.over && guard++<60){
    for(let k=0;k<20 && !g.over;k++){
      const c=[]; g.hand.forEach((h,i)=>{ if(g.canPlay(i).ok) c.push(i) });
      if(!c.length) break;
      // 酒は「注ぐ価値」があるとき(封じ以外)優先度順
      c.sort((a,b)=>{ const sa=g.card(g.hand[a]), sb=g.card(g.hand[b]);
        const pa=(sa.kind==='sake'&&g.e.sealed===sa.type)?-5:score(g,a), pb=(sb.kind==='sake'&&g.e.sealed===sb.type)?-5:score(g,b); return pb-pa });
      const i=c[0]; if(score(g,i)<0) break;
      if(g.card(g.hand[i]).kind==='sake' && g.e.sealed===g.card(g.hand[i]).type) break;
      g.play(i);
      while(g.pending){ const t=g.pending.type;
        if(t==='sashimi') g.resolvePending('self'); else if(t==='discard') g.resolvePending(0);
        else g.resolvePending(g.hand.findIndex(h=>g.card(h).kind==='sake')); }
    }
    if(g.over) break;
    g.enemyAct(); g.pmax=Math.max(g.pmax||0,g.p.drunk); if(g.over) break; g.startTurn();
    g.drain();
  }
  return {r:g.over, t:g.turn, pd:g.p.drunk, pm:g.pmax||0};
}
// フル解放デッキ（強いカード中心。同名2枚まで）
const FULL=[116,116,101,101,103,103,109,13,16,20]; // 秘蔵×2・大吟醸冷酒×2・大吟醸熱燗×2・純米熱燗・もっきり・一気あおり・塩辛
const DECKS={ '初期デッキ':D.DEFAULT_DECK, 'フル解放':FULL };
const only=process.argv[3];
for(const [dn,deck] of Object.entries(DECKS)){
  for(const en of D.ENEMY_ORDER){ if(only&&only!==en) continue; let w=0,t=0,tw=0,pm=0;
    for(let x=1;x<=N;x++){const r=run(en,x,deck); if(r.r==='win'){w++;tw+=r.t} t+=r.t; pm+=r.pm}
    console.log(dn.padEnd(6),en.padEnd(6),'勝率',(w/N*100).toFixed(1)+'%','平均ターン',(t/N).toFixed(1),'(勝ち時',(tw/Math.max(1,w)).toFixed(1)+')','自分の最大酔い平均',(pm/N).toFixed(1)); }
}
