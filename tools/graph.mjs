import fs from 'fs';import {Chess} from 'chess.js';
const B='/home/claude/build/';
export const key=f=>f.split(' ').slice(0,4).join(' ');
export const nodes=new Map();
const get=f=>{const k=key(f);let n=nodes.get(k);if(!n)nodes.set(k,n={k,fen:f,mv:{},id:nodes.size});return n};
export function add(moves,w,cur){const g=new Chess();let n=get(g.fen());for(const m of moves){const r=g.move(m);const c=get(g.fen());const e=n.mv[r.san]??={c,w:0,t:0};e.w+=w;if(cur)e.t++;n=c}return n}
export const named=[];
for(const f of 'abcde')for(const l of fs.readFileSync(B+f+'.tsv','utf8').trim().split('\n').slice(1)){const[eco,name,p]=l.split('\t');const mv=p.replace(/\d+\.+ ?/g,'').trim().split(/\s+/);const n=add(mv,1);n.name=name;n.eco=eco;named.push({eco,name,mv,n})}
export const courses=[];let c;
for(const l of fs.readFileSync(B+'courses.txt','utf8').split('\n')){
if(l[0]=='#'){const[id,name,side,root,group]=l.slice(2).split(' | ');courses.push(c={id,name,side,root:root.split(' '),group,lines:[]})}
else if(l[0]=='-'){const i=l.indexOf(' | ');const mv=l.slice(i+3).trim().split(/\s+/);const trap=l[2]=='!';c.lines.push({label:l.slice(trap?3:2,i),mv});add([...c.root,...mv],1,!trap)}
else if(l){const i=l.indexOf(': ');c[l.slice(0,i)]=l.slice(i+2)}}
