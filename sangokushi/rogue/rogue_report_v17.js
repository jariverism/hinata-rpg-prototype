// ROGUE v0.17 — command results and monthly dispatch.
// Presentation only: no RNG, no changes to game state or reward queue.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.HINATA_ROGUE_REPORT=api;api.install(root)}})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const F='日向軍',FIELDS={gold:'金',food:'兵糧',troops:'兵士',morale:'士気',farm:'農業',commerce:'商業',flood:'治水',wall:'城壁'};
const STATS={lead:'統率',war:'武力',int:'知力',pol:'政治',cha:'魅力',loy:'忠誠'};
const COMMANDS={farm:'農業',commerce:'商業',flood:'治水',patrol:'巡察',recruit:'徴兵',train:'訓練',search:'捜索',hire:'登用・調略',reward:'褒賞',move:'移動',transport:'輸送',attack:'出兵',diplomacy:'外交',end:'月送り'};
const val=x=>Number.isFinite(Number(x))?Number(x):0;
const text=x=>String(x??'').replace(/^【[^】]+】\s*/,'').trim();
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=x=>Math.round(x).toLocaleString('ja-JP');
function snapshot(s){
 const cities={},officers={},relations={};
 for(const [id,c] of Object.entries(s?.cities||{}))if(c?.force===F)cities[id]=Object.fromEntries(Object.keys(FIELDS).map(k=>[k,val(c[k])]));
 for(const o of s?.officers||[])if(o?.force===F)officers[o.name]={city:o.city,acted:o.acted,...Object.fromEntries(Object.keys(STATS).map(k=>[k,val(o[k])]))};
 for(const [k,v] of Object.entries(s?.relations||{}))relations[k]=val(v);
 return{cities,officers,relations,turn:val(s?.turn),year:s?.year,month:s?.month,selected:s?.selected,logs:[...(s?.logs||[])],news:[...(s?.aiNews||[])],ended:!!s?.rogue?.ended,battle:!!s?.battle};
}
// Logs are newest-first, capped by the engine. Determine the newly prepended prefix.
function newLogs(before,after){
 if(!after.length)return[];
 for(let n=0;n<=after.length;n++){const length=Math.min(before.length,after.length-n);if(length>0&&after.slice(n,n+length).every((x,i)=>x===before[i]))return after.slice(0,n).map(text).filter(Boolean)}
 return after.slice(0,Math.min(8,after.length)).map(text).filter(Boolean)
}
function commandReport(a,b,command=''){
 const rows=[],actors=[];const push=(name,field,old,next)=>{const delta=next-old;if(delta!==0)rows.push({name,field,old,next,delta})};
 for(const [id,c] of Object.entries(b.cities)){const old=a.cities[id];if(!old)continue;for(const [k,label] of Object.entries(FIELDS))push(id,label,old[k],c[k])}
 for(const [name,o] of Object.entries(b.officers)){const old=a.officers[name];if(!old){actors.push(name+'が加入');continue}if(old.acted!==o.acted&&val(o.acted)===b.turn)actors.push(name);if(old.city!==o.city)actors.push(name+'：'+old.city+' → '+o.city);for(const [k,label] of Object.entries(STATS))push(name,label,old[k],o[k])}
 for(const [k,v] of Object.entries(b.relations))if(k in a.relations)push(k,'友好度',a.relations[k],v);
 const messages=[...new Set(newLogs(a.logs,b.logs))].slice(0,5).reverse();
 if(!rows.length&&!actors.length&&!messages.length)return null;
 return{kind:'command',title:(COMMANDS[command]||command||'命令')+'の結果',actors:[...new Set(actors)].slice(0,6),rows:rows.slice(0,12),messages,failed:messages.some(x=>/失敗|拒絶|断念|不足/.test(x)),period:b.year+'年'+b.month+'月'}
}
function monthReport(a,b){
 const rows=[];for(const [k,label] of Object.entries({gold:'金',food:'兵糧',troops:'兵士'})){let sum=x=>Object.values(x.cities).reduce((n,c)=>n+c[k],0);const old=sum(a),next=sum(b);rows.push({name:'日向軍全体',field:label,old,next,delta:next-old})}
 const oldNews=new Set(a.news.map(n=>n.turn+'|'+n.text)),seen=new Set(),items=[];
 for(const n of b.news){if(!n||val(n.turn)!==b.turn||oldNews.has(n.turn+'|'+n.text))continue;const message=text(n.text);if(!message||seen.has(message))continue;seen.add(message);items.push({message,important:!!n.important})}
 for(const message of newLogs(a.logs,b.logs)){if(!/包囲網|警戒態勢|援軍を集中|敵襲|侵攻|占領された/.test(message)||seen.has(message))continue;seen.add(message);items.push({message,important:/包囲網|敵襲|占領された/.test(message)})}
 items.sort((x,y)=>Number(y.important)-Number(x.important));
 return{kind:'month',title:b.year+'年'+b.month+'月',period:'月次報告',rows,messages:[],topics:items.slice(0,4),omitted:Math.max(0,items.length-4),actors:[]}
}
function install(win){
 if(win.__rogueReportInstalled||!win.document)return;win.__rogueReportInstalled=true;const doc=win.document;
 let overlay=null,timer=null,monthRunning=false,pendingCommand='',reportSeq=0;
 const current=()=>typeof state==='undefined'?null:state;
 function dismiss(){clearTimeout(timer);overlay?.remove();overlay=null}
 function isActive(){return !!overlay}
 function show(report){
  if(!report||overlay)return;const id=++reportSeq;const el=doc.createElement('div');el.className='r17-overlay';el.dataset.reportKind=report.kind;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',report.title);
  el.innerHTML='<section class="r17-card"><div class="r17-kicker">'+(report.kind==='month'?'MONTHLY DISPATCH':'COMMAND REPORT')+'</div><h2>'+esc(report.title)+'</h2><div class="r17-period">'+esc(report.period)+'</div><div class="r17-wait"><span class="r17-emblem">✦</span><b>'+(report.kind==='month'?'諸国の軍情を確認中…':'実行結果を集計中…')+'</b></div><div class="r17-results" hidden></div></section>';
  doc.body.appendChild(el);overlay=el;doc.querySelector('.toast')?.remove();
  const reveal=()=>{if(overlay!==el||id!==reportSeq)return;el.querySelector('.r17-wait').hidden=true;const out=el.querySelector('.r17-results');
   const rowHtml=report.rows.map(x=>'<div class="r17-row"><div><small>'+esc(x.name)+'</small><b>'+esc(x.field)+'</b></div><div><small>'+fmt(x.old)+' → '+fmt(x.next)+'</small><strong class="'+(x.delta>0?'plus':x.delta<0?'minus':'neutral')+'">'+(x.delta>0?'+':'')+fmt(x.delta)+'</strong></div></div>').join('');
   const topics=report.kind==='month'?'<h3>他国の動き</h3>'+(report.topics.length?report.topics.map(n=>'<div class="r17-news '+(n.important?'important':'')+'"><span>'+(n.important?'◆':'・')+'</span>'+esc(n.message)+'</div>').join(''):'<p class="r17-none">目立った動きはありませんでした。</p>')+(report.omitted?'<p class="r17-none">ほか '+report.omitted+' 件（軍記で確認）</p>':''):'';
   out.innerHTML=(report.kind==='command'?'<div class="r17-outcome '+(report.failed?'failure':'')+'">'+(report.failed?'結果報告':'命令実行')+'</div>':'<h3>自国の増減（当月の純増減）</h3>')+(report.actors.length?'<p class="r17-actor">'+report.actors.map(esc).join('／')+'</p>':'')+report.messages.map(m=>'<p class="r17-message">'+esc(m)+'</p>').join('')+(rowHtml?'<div class="r17-deltas">'+rowHtml+'</div>':'')+topics+'<button type="button" class="r17-continue">'+(report.kind==='month'?'次の月へ':'確認')+'</button>';out.hidden=false;out.querySelector('button').onclick=dismiss;out.querySelector('button').focus({preventScroll:true});
  };
  const reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // Explicit acknowledgement after reveal; gameplay has already settled.
  timer=setTimeout(reveal,reduced?0:report.kind==='month'?750:520);
 }
 doc.addEventListener('click',e=>{
  const target=e.target?.closest?.('button,[role="button"]');if(!target)return;
  if(overlay){if(!overlay.contains(target)){e.preventDefault();e.stopImmediatePropagation()}return}
  const s=current();if(!s?.rogue||s.rogue.ended||s.battle||s.rogue.rewardOpen||s.rogue.activeReward||monthRunning)return;
  if(target.closest('header')||target.matches('[data-close],#rogueAgain,[data-rogue-start],.v15-convert-endless,.v16-finish-endless'))return;
  const cmd=target.dataset.cmd;
  if(cmd==='end')return;
  if(cmd)pendingCommand=cmd;
  const isModal=!!target.closest('#modalCard');
  if(!cmd&&!isModal)return;
  const before=snapshot(s);
  Promise.resolve().then(()=>{
   const next=current();if(next!==s||!next?.rogue||next.rogue.ended||next.battle||next.turn!==before.turn||monthRunning||overlay)return;
   const report=commandReport(before,snapshot(next),pendingCommand);
   if(report){pendingCommand='';show(report)}
  });
 },true);
 const end=win.endMonth;
 if(typeof end==='function')win.endMonth=function(){
  const s=current();if(!s?.rogue||s.rogue.ended)return end.apply(this,arguments);
  if(overlay||monthRunning)return;
  const before=snapshot(s);monthRunning=true;let result;
  try{result=end.apply(this,arguments)}finally{monthRunning=false;pendingCommand=''}
  const next=current();if(next===s&&next?.rogue&&!next.rogue.ended&&val(next.turn)>before.turn)show(monthReport(before,snapshot(next)));
  return result;
 };
 // Other modals (including upgrades/final battle) remain intact underneath the report.
 doc.addEventListener('keydown',e=>{if(overlay&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();dismiss()}},true);
 win.HINATA_ROGUE_REPORT_UI={isActive,dismiss};
}
return{snapshot,newLogs,commandReport,monthReport,install};
});