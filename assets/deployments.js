'use strict';
const el=id=>document.getElementById(id), date=ms=>new Date(ms).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
let data=[], names={}, busy=false;
const status=r=>r.status==='closing'?(r.reason==='manual'?'已申请取消':'结束中'):r.status==='stopped'&&r.reason==='manual'?'已取消':({active:'运行中',stopped:'已结束',inactive:'未启用 / 已停用'}[r.status]||r.status||'未知');
async function get(url){const res=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error();return res.json();}
function draw(){
 const query=el('q').value.trim().toLowerCase(), rows=data.filter(r=>(!el('status').value||status(r)===el('status').value)&&[names[r.wallet],r.wallet,r.strategy,r.asset].join(' ').toLowerCase().includes(query));
 el('count').textContent='显示 '+new Set(rows.map(r=>r.wallet)).size+' 个地址，'+rows.length+' 笔部署';
 el('rows').replaceChildren(...rows.map(r=>{const row=document.createElement('tr');for(const text of [(names[r.wallet]||'未备注')+' · '+r.wallet,r.strategy,r.asset,Number(r.amount).toLocaleString('en-US',{maximumFractionDigits:6}),status(r),r.start?date(r.start*1000):'—',r.stop?date(r.stop*1000):'—',r.reason||'—'])row.insertCell().textContent=text;return row;}));
}
async function load(){if(busy)return;busy=true;try{
 const dir=await get('/data/names.json').catch(()=>null);if(dir)names=dir.names;
 let feed,src='实时查询';try{feed=await get('/api/activity');if(feed.scope!=='all')throw Error();}catch{feed=await get('/data/activity-baseline.json');if(feed.scope!=='all')throw Error();src='实时接口暂不可用，显示最近完整快照';}
 data=feed.rows.slice().sort((a,b)=>b.start-a.start);
 const active=data.filter(r=>r.status==='active');el('summary').textContent=new Set(data.map(r=>r.wallet)).size+' 个部署地址 · '+data.length+' 笔历史部署 · 运行中 '+active.length+' 笔 / '+active.reduce((n,r)=>n+Number(r.amount),0).toLocaleString('en-US',{maximumFractionDigits:2})+' USDC';
 const old=el('status').value;el('status').replaceChildren(new Option('全部状态',''),...[...new Set(data.map(status))].map(v=>new Option(v,v)));if([...el('status').options].some(o=>o.value===old))el('status').value=old;
 el('source').textContent=src+' · '+date(feed.at)+' 北京时间 · 自 2026-10-01 起';draw();
 }catch{el('source').textContent='本次未能获取完整部署记录，请稍后刷新。';}finally{busy=false;}}
el('q').oninput=draw;el('status').onchange=draw;el('reload').onclick=load;load();setInterval(load,60000);
