import fs from 'fs';import {spawn} from 'child_process';import readline from 'readline';import {nodes} from './graph.mjs';
const OUT='/home/claude/build/evals.jsonl';const done=new Set(fs.existsSync(OUT)?fs.readFileSync(OUT,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l).k):[]);
const q=[...nodes.values()].filter(n=>!done.has(n.k));console.log(nodes.size,q.length);const N=+process.argv[2]||200000;const lim=+process.argv[3]||1e9;let i=0;const t=Date.now();
function worker(){return new Promise(res=>{const p=spawn('node',['node_modules/stockfish/bin/stockfish-19-lite-single.js']);const s=x=>p.stdin.write(x+'\n');let cur,pv={};
const next=()=>{if(i>=q.length||i>=lim){p.kill();return res()}cur=q[i++];pv={};s('position fen '+cur.fen);s('go nodes '+N)};
readline.createInterface({input:p.stdout}).on('line',l=>{if(l=='readyok')next();let m=l.match(/^info depth (\d+) .*multipv (\d+) score (cp|mate) (-?\d+)(?: (?:upper|lower)bound)? .* pv (.*)/);if(m)pv[m[2]]=[m[3]=='cp'?+m[4]:(m[4]>0?1:-1)*(10000-Math.abs(m[4])),m[5].split(' ').slice(0,6).join(' '),+m[1]];
if(l.startsWith('bestmove')){fs.appendFileSync(OUT,JSON.stringify({k:cur.k,pv:Object.values(pv)})+'\n');next()}});
s('uci');s('setoption name MultiPV value 3');s('setoption name Hash value 64');s('isready')})}
await Promise.all([worker(),worker()]);console.log('done',i,(Date.now()-t)/1000)
