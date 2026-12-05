/* Idol Life Slot - original, fictional career simulation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.IdolLife=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const STATS=['歌唱','ダンス','表現力','トーク','人気','精神力'];
const FOCUS=['歌姫','ダンス','表現力','バラエティ','ファン人気','努力家'];
const GROWTH=['早熟','普通','晩成','超晩成'];
const STAGES=['14歳・レッスン','15歳・レッスン','16歳・最終審査','17歳・初シングル','18歳・2年目','19歳・3年目','20歳・4年目','21歳・5年目','22歳・6年目','23歳・7年目','24歳・8年目','25歳・卒業'];
const BASE_TIERS=[['灰',0,0,.10],['白',1,2,.42],['青',3,4,.28],['緑',5,6,.13],['赤',7,9,.05],['金',10,13,.017],['虹',15,20,.003]].map(([name,min,max,p])=>({name,min,max,p}));
const APTITUDE_PROBS=[.25,.30,.25,.13,.05,.02];
const APTITUDE_MOD=[-.13,-.065,0,.065,.13,.22];
const GROWTH_PROBS=[.20,.52,.23,.05];
function sampleIndex(r,probs){let x=r();for(let i=0;i<probs.length;i++){x-=probs[i];if(x<0)return i}return probs.length-1}
const probabilityCache=new Map();
function tierProbs(mod=0,rush=false){const key=Math.round(mod*1000)*2+Number(rush);if(probabilityCache.has(key))return probabilityCache.get(key);const weights=BASE_TIERS.map((t,i)=>t.p*Math.exp(mod*(i-1))*(rush&&i===6?1.5:1));const sum=weights.reduce((a,b)=>a+b,0);const probs=weights.map(w=>w/sum);probabilityCache.set(key,probs);return probs}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function make(seed,name='',focus=0){const r=rng(seed);const aptitude=sampleIndex(r,APTITUDE_PROBS);const growth=sampleIndex(r,GROWTH_PROBS);focus=clamp(Math.floor(Number(focus)||0),0,5);const weakness=(focus+1+Math.floor(r()*5))%6;return{v:2,weakness,seed:seed>>>0,name:name||'星野ひかり',focus:clamp(Math.floor(Number(focus)||0),0,5),aptitude,growth,turn:0,stats:Array.from({length:6},(_,i)=>3+Math.floor(r()*5)+(i===focus?2:0)),rush:0,route:'trainee',position:'研究生',selected:0,centers:0,solo:0,dome:false,redwhite:false,events:[],last:null}}
function total(s){return s.stats.reduce((a,b)=>a+b,0)}
function score(s){return total(s)+s.selected*2+s.centers*5+(s.dome?12:0)+(s.redwhite?8:0)}
function grade(n){return n>=95?'S':n>=80?'A':n>=65?'B':n>=50?'C':n>=35?'D':n>=23?'E':n>=12?'F':'G'}
function step(s){
 if(!s||s.turn>=12)return s;
 if(s.v===1)return stepV1(s);
 const n={...s,stats:[...s.stats],events:[...s.events]},t=s.turn+1,r=rng((s.seed^Math.imul(t,0x9e3779b9))>>>0);
 const growthMod=n.growth===0?(t<=4?.10:t>=9?-.08:0):n.growth===2?(t>=8?.10:t<=3?-.07:0):n.growth===3?(t>=10?.22:t<=5?-.09:0):0;
 const startRush=s.rush===0&&r()<(.105+n.aptitude*.016+(t>=8&&n.growth>=2?.035:0));
 if(startRush)n.rush=2+Number(r()<.25);
 const active=n.rush>0,delta=[],tiers=[];
 const routeMod=t>=4?(n.route==='major'?.045:n.route==='indie'?-.035:0):0;
 for(let i=0;i<6;i++){const mod=growthMod+(APTITUDE_MOD[n.aptitude]||0)+(i===n.focus?.11:i===n.weakness?-.08:0)+(active?.24:0)+routeMod;
 const tier=sampleIndex(r,tierProbs(mod,active)),spec=BASE_TIERS[tier],x=spec.min+Math.floor(r()*(spec.max-spec.min+1));
 const actual=Math.min(100-n.stats[i],x);n.stats[i]+=actual;delta.push(actual);tiers.push(tier);
 }
 if(active)n.rush--;n.turn=t;let headline='',detail='',milestone=false,level=0;
 const sTotal=total(n),ability=sTotal+(n.stats[4]-n.stats.reduce((a,b)=>a+b,0)/6)*1.5;
 if(t===3){milestone=true;const audition=ability+(r()-.5)*42;if(audition>=109){n.route='major';n.position='新メンバー';headline='大型オーディション 合格！';detail='夢のメジャーデビューへ';level=3}else if(audition>=82){n.route='local';n.position='新メンバー';headline='小規模グループ 合格';detail='小さなステージからスタート';level=1}else{n.route='indie';n.position='候補生';headline='最終審査 不合格';detail='夢を諦めず、インディーズで再挑戦';level=0}}
 else if(t>=4){
 if(n.route!=='major'&&t>=5&&ability+(r()-.5)*35>t*27+38){n.route='major';headline='逆転のメジャーデビュー！';detail='努力がスカウトの目に留まった';level=3;milestone=true}
 const performance=ability/t+(r()-.5)*9;
 if(n.route==='major'){
 if(performance>31&&r()<.76){n.position='センター';n.centers++;n.selected++;if(!headline){headline=n.centers===1?'初センターに抜擢！':'センター再任';detail='スポットライトがあなたを照らす';level=3;milestone=true}}
 else if(performance>24){n.position='選抜';n.selected++;if(!headline){headline='選抜メンバー入り';detail='新曲のステージに立つ';level=1}}
 else{n.position='アンダー';if(!headline){headline='今回は選抜落ち';detail='次のチャンスを信じて練習を続ける'}}
 }else{n.position=n.route==='local'?(performance>26?'フロント':'メンバー'):'自主活動';if(!headline){headline=n.route==='local'?'ライブ活動':'小さなライブハウス';detail='少しずつファンを増やしていく'}}
 if(t>=7&&n.route==='major'&&n.selected>=3&&n.stats[4]>=48&&r()<.16){n.solo++;headline='ソロ写真集・個人活動！';detail='グループの外でも注目が集まる';level=Math.max(level,2);milestone=true}
 if(t>=9&&n.route==='major'&&n.centers>=3&&!n.redwhite&&ability>300&&r()<.22){n.redwhite=true;headline='年末の大型音楽番組へ！';detail='全国に歌声が届いた';level=3;milestone=true}
 if(t>=10&&n.route==='major'&&n.centers>=4&&!n.dome&&ability>355&&r()<.18){n.dome=true;headline='ドーム公演決定！';detail='満員のペンライトが夢を照らす';level=4;milestone=true}
 if(t===12){milestone=true;if(!n.dome&&!n.redwhite){headline='最後のステージ';detail='12年間の夢を胸に、新しい人生へ'}else detail+=' ／ ついに卒業の時'}
 }else{n.position='研究生';headline=['基礎レッスン','初めてのステージ練習'][t-1];detail='夢に向かって一歩ずつ'}
 const rarity=Math.max(...tiers.map(t=>t>=6?4:t===5?3:t===4?2:t>=2?1:0),level);
 if(startRush&&t!==3&&t!==12&&!milestone){headline='覚醒 RUSH！';detail='成長期突入：金・虹の期待度がアップ';level=Math.max(level,3);milestone=true}
 n.last={delta,tiers,headline,detail,milestone,rarity:Math.max(rarity,level),rushStarted:startRush,rushActive:active};
 if(milestone||t===3||t===12)n.events.push({turn:t,headline,position:n.position});
 return n;
}
function title(s){if(s.v===1)return titleV1(s);const x=score(s);if(s.dome&&s.centers>=6&&x>=450)return'伝説の絶対的センター';if(s.dome)return'ドームの主役';if(s.redwhite&&s.centers>=4)return'国民的アイドル';if(s.centers>=4)return'不動のセンター';if(s.centers>=1)return'夢を掴んだセンター';if(s.solo>=2)return'マルチタレント';if(s.selected>=5)return'選抜常連';if(s.selected>=1)return'選抜メンバー';if(s.route==='major')return'努力のアンダー';if(s.route==='local'&&x>=250)return'地元のスター';if(s.route==='local')return'ライブアイドル';if(x>=240)return'インディーズの星';return'夢を追い続けた人'}
function stepV1(s){
 if(!s||s.turn>=12)return s;
 const n={...s,stats:[...s.stats],events:[...s.events]},t=s.turn+1,r=rng((s.seed^Math.imul(t,0x9e3779b9))>>>0);
 const growthMod=n.growth===0?(t<=4?.055:t>=9?-.04:0):n.growth===2?(t>=8?.06:t<=3?-.035:0):n.growth===3?(t>=10?.14:t<=5?-.05:0):0;
 const startRush=s.rush===0&&r()<(.055+n.aptitude*.019+(t>=8&&n.growth>=2?.045:0));
 if(startRush)n.rush=2+Number(r()<.25);
 const active=n.rush>0,delta=[],tiers=[];
 for(let i=0;i<6;i++){let p=r()+growthMod+n.aptitude*.029+(i===n.focus?.052:0)+(active?.13:0);let x,tier;
 if(p>1.15){x=15+Math.floor(r()*8);tier=4}else if(p>1.015){x=9+Math.floor(r()*5);tier=3}else if(p>.89){x=5+Math.floor(r()*4);tier=2}else if(p>.58){x=3+Math.floor(r()*2);tier=1}else{x=1+Math.floor(r()*3);tier=0}
 const fatigue=t>=8&&n.growth===0&&r()<.08;if(fatigue&&tier===0)x=0;
 const actual=Math.min(100-n.stats[i],x);n.stats[i]+=actual;delta.push(actual);tiers.push(tier);
 }
 if(active)n.rush--;n.turn=t;let headline='',detail='',milestone=false,level=0;
 const sTotal=total(n),ability=sTotal+(n.stats[4]-n.stats.reduce((a,b)=>a+b,0)/6)*1.5;
 if(t===3){milestone=true;const audition=ability+(r()-.5)*42;if(audition>=113){n.route='major';n.position='新メンバー';headline='大型オーディション 合格！';detail='夢のメジャーデビューへ';level=3}else if(audition>=82){n.route='local';n.position='新メンバー';headline='小規模グループ 合格';detail='小さなステージからスタート';level=1}else{n.route='indie';n.position='候補生';headline='最終審査 不合格';detail='夢を諦めず、インディーズで再挑戦';level=0}}
 else if(t>=4){
 if(n.route!=='major'&&t>=5&&ability+(r()-.5)*35>t*27+38){n.route='major';headline='逆転のメジャーデビュー！';detail='努力がスカウトの目に留まった';level=3;milestone=true}
 const performance=ability/t+(r()-.5)*9;
 if(n.route==='major'){
 if(performance>31&&r()<.76){n.position='センター';n.centers++;n.selected++;if(!headline){headline=n.centers===1?'初センターに抜擢！':'センター再任';detail='スポットライトがあなたを照らす';level=3;milestone=true}}
 else if(performance>24){n.position='選抜';n.selected++;if(!headline){headline='選抜メンバー入り';detail='新曲のステージに立つ';level=1}}
 else{n.position='アンダー';if(!headline){headline='今回は選抜落ち';detail='次のチャンスを信じて練習を続ける'}}
 }else{n.position=n.route==='local'?(performance>26?'フロント':'メンバー'):'自主活動';if(!headline){headline=n.route==='local'?'ライブ活動':'小さなライブハウス';detail='少しずつファンを増やしていく'}}
 if(t>=7&&n.route==='major'&&n.selected>=3&&n.stats[4]>=48&&r()<.16){n.solo++;headline='ソロ写真集・個人活動！';detail='グループの外でも注目が集まる';level=Math.max(level,2);milestone=true}
 if(t>=9&&n.route==='major'&&n.centers>=3&&!n.redwhite&&ability>320&&r()<.22){n.redwhite=true;headline='年末の大型音楽番組へ！';detail='全国に歌声が届いた';level=3;milestone=true}
 if(t>=10&&n.route==='major'&&n.centers>=4&&!n.dome&&ability>390&&r()<.18){n.dome=true;headline='ドーム公演決定！';detail='満員のペンライトが夢を照らす';level=4;milestone=true}
 if(t===12){milestone=true;if(!n.dome&&!n.redwhite){headline='最後のステージ';detail='12年間の夢を胸に、新しい人生へ'}else detail+=' ／ ついに卒業の時'}
 }else{n.position='研究生';headline=['基礎レッスン','初めてのステージ練習'][t-1];detail='夢に向かって一歩ずつ'}
 const rarity=Math.max(...tiers,level);
 if(startRush&&t!==3&&t!==12&&!milestone){headline='覚醒 RUSH！';detail='成長期突入：金・虹の期待度がアップ';level=Math.max(level,3);milestone=true}
 n.last={delta,tiers,headline,detail,milestone,rarity:Math.max(rarity,level),rushStarted:startRush,rushActive:active};
 if(milestone||t===3||t===12)n.events.push({turn:t,headline,position:n.position});
 return n;
}
function titleV1(s){const x=score(s);if(s.dome&&s.centers>=6&&x>=505)return'伝説の絶対的センター';if(s.dome)return'ドームの主役';if(s.redwhite&&s.centers>=4)return'国民的アイドル';if(s.centers>=4)return'不動のセンター';if(s.centers>=1)return'夢を掴んだセンター';if(s.solo>=2)return'マルチタレント';if(s.selected>=5)return'選抜常連';if(s.selected>=1)return'選抜メンバー';if(s.route==='major')return'努力のアンダー';if(s.route==='local'&&x>=250)return'地元のスター';if(s.route==='local')return'ライブアイドル';if(x>=240)return'インディーズの星';return'夢を追い続けた人'}

function rank(s,cohort){const counts=cohort[s.turn]||[];let better=0,tie=0;const val=score(s);for(let i=val;i<counts.length;i++){if(i===val)tie=counts[i]||0;else better+=counts[i]||0}return clamp(1+better+Math.floor(tie/2),1,10000)}
function simulate(seed,focus){let s=make(seed,'',focus);while(s.turn<12)s=step(s);return s}
return{STATS,FOCUS,GROWTH,STAGES,BASE_TIERS,APTITUDE_PROBS,GROWTH_PROBS,tierProbs,make,step,score,total,grade,title,rank,simulate,rng};
});