'use strict';
const money=v=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(v);
async function brief(){
 const box=el('brief');try{
 const [days,ad,dir]=await Promise.all(['daily_total','addr_daily','names'].map(k=>json('/data/'+k+'.json')));
 const complete=days.filter(r=>!r.partial).sort((a,b)=>a.day.localeCompare(b.day)), last=complete.at(-1), prev=complete.at(-2);
 if(!prev||Date.parse(last.day)-Date.parse(prev.day)!==86400000)throw Error();
 const target=new Date(Date.now()-86400000).toISOString().slice(0,10);
 const current=last.day===target;
 const rows=ad.filter(r=>r.day===last.day), before=new Map(ad.filter(r=>r.day===prev.day).map(r=>[r.addr,r.equity]));
 const people=new Map();
 for(const r of rows){if(!before.has(r.addr))continue;const owner=(dir.customers||[]).find(c=>c.addresses.includes(r.addr));const key=owner?.name||r.addr;const p=people.get(key)||{name:owner?.name||dir.names[r.addr]||r.label,delta:0,pnl:0,flow:0};p.delta+=r.equity-before.get(r.addr);p.pnl+=r.pnl_day;p.flow+=r.net_flow;people.set(key,p);}
 box.replaceChildren();const add=(tag,msg)=>{const n=document.createElement(tag);n.textContent=msg;box.append(n);return n;};
 add('h2',current?'昨日资金变化':'最近完整日资金变化');add('p',last.day+' UTC · 北京时间当日 08:00 至次日 08:00'+(current?'':' · 昨日日报尚未更新'));
 add('h2',money(last.equity-prev.equity));add('p','期初 '+money(prev.equity)+' → 期末 '+money(last.equity)+' ｜ 交易盈亏 '+money(last.pnl_day)+' ｜ 推算净流入 '+money(last.net_flow));
 const list=document.createElement('details');list.open=false;const head=document.createElement('summary');head.textContent='客户资金变化（按变动金额从大到小）';list.append(head);box.append(list);
 for(const p of [...people.values()].sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta))){const l=document.createElement('p');l.textContent=p.name+'　'+money(p.delta)+'　｜ 盈亏 '+money(p.pnl)+'　｜ 推算净流入 '+money(p.flow);list.append(l);}
 }catch{box.textContent='资金日报读取失败，请刷新重试。';}
}
const observed=new Map();
function notifyRows(source,rows){
 const key=r=>[r.wallet,r.kind,r.time,r.reason||'',r.strategy||'',r.amount].join('|');
 const previous=observed.get(source);const now=new Set(rows.map(key));observed.set(source,now);
 if(!previous)return;
 const fresh=rows.filter(r=>!previous.has(key(r)));if(!fresh.length)return;
 for(const r of fresh.slice(-8)){const msg=(names[r.wallet]||r.wallet.slice(-6))+' · '+r.kind+' · '+(r.strategy||'')+' '+r.amount+' '+(r.unit||'USDC');const n=document.createElement('p');n.textContent=date(r.time)+'　'+msg;el('notices').prepend(n);if(window.Notification?.permission==='granted')try{new Notification('AlphaNet 运营动态',{body:msg,tag:key(r)});}catch{}}
}
el('notify').onclick=async()=>{try{const p=await Notification.requestPermission();el('notify').textContent=p==='granted'?'桌面提醒已开启':'未开启桌面提醒（可在浏览器权限中更改）';}catch{el('notify').textContent='此浏览器仅支持页内提醒';}};
