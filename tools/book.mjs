import fs from 'fs';import crypto from 'crypto';import {Chess} from 'chess.js';import {nodes,named,courses} from './graph.mjs';
const ev=new Map(fs.readFileSync('/home/claude/build/evals.jsonl','utf8').trim().split('\n').map(l=>{const j=JSON.parse(l);return[j.k,j.pv]}));
const list=[...nodes.values()],names=[],ni=new Map();const nid=s=>{if(!ni.has(s)){ni.set(s,names.length);names.push(s)}return ni.get(s)};
const seen=new Set();let miss=0;
const sgn=n=>n.k.split(' ')[1]=='w'?1:-1;
for(const n of list){const p=ev.get(n.k);if(p&&p.length)n.cp=sgn(n)*p[0][0];else{const g=new Chess(n.fen);if(g.isCheckmate())n.cp=-sgn(n)*10000;else{miss++;n.cp=0;n.no=1}}n.pv=p||[]}
const warn=[];
const out=list.map(n=>{const s=sgn(n);const h=crypto.createHash('sha1').update(n.k).digest('base64url').slice(0,7);if(seen.has(h))throw 'collision';seen.add(h);
const alt=n.pv.map(([c,pv])=>{const g=new Chess(n.fen);const u=pv.split(' ')[0];return[g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}).san,n.pv[0][0]-c]});
const ch=Object.entries(n.mv).map(([san,e])=>{const a=alt.find(x=>x[0]==san);let loss=(n.no||e.c.no)?0:Math.max(0,s*(n.cp-e.c.cp));if(a)loss=Math.min(loss,a[1]);e.loss=loss=Math.min(2000,Math.round(loss));return[san,e.c.id,e.w,e.t,loss]}).sort((a,b)=>b[2]-a[2]);
return[h,n.cp,n.name?nid(n.name):-1,ch,alt.filter(a=>a[1]<=40&&!n.mv[a[0]]).slice(0,2)]});
for(const c of courses)for(const l of c.lines){const g=new Chess();let n=nodes.get(g.fen().split(' ').slice(0,4).join(' '));[...c.root,...l.mv].forEach((m,i)=>{const e=n.mv[m];if(e.loss>70&&i>=c.root.length)warn.push(`${c.id} | ${l.label} | ply ${i+1} ${m} loss ${e.loss} | best ${out[n.id][4].map(x=>x[0])} ${n.pv[0]?.[1]}`);n=e.c})}
const vars=named.map(v=>[v.eco,v.name,v.mv.join(' ')]);
fs.writeFileSync('/home/claude/site/data/book.json',JSON.stringify({nodes:out,names,vars,courses:courses.map(({id,name,side,root,group,idea,w,b,lines})=>({id,name,side,root,group,idea,w,b,lines}))}));
console.log('nodes',out.length,'missing',miss,'vars',vars.length,'courses',courses.length,'lines',courses.reduce((s,c)=>s+c.lines.length,0));console.log(warn.join('\n'))
