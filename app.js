import {Chess} from './lib/chess.js';
import {Board, mini} from './board.js';
import {Engine} from './engine.js';
import {iris} from './iris.js';

const $=(s,r=document)=>r.querySelector(s), app=$('#app');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/* ---------- book ---------- */
// node: [hash, eval (centipawns, White's view), name index or -1, moves, engine alternatives]
// move: [san, node, lines through it, main lines through it, centipawns lost]
let N,NAMES,V,C,byHash;
const LOSS_BAD=90;
const good=m=>m[4]<=60||(m[3]>0&&m[4]<=90);
const rank=m=>Math.log(1+m[2])+1.5*Math.log(1+m[3])-m[4]/45;
const follow=(i,san)=>{const m=i>=0&&N[i][3].find(m=>m[0]===san);return m?m[1]:-1};
const walk=sans=>sans.reduce((i,s)=>follow(i,s),0);
const nameAt=sans=>{let i=0,n=-1;for(const s of sans){i=follow(i,s);if(i<0)break;if(N[i][2]>=0)n=N[i][2]}return n<0?'':NAMES[n]};
const pgn=(sans,from=0)=>sans.map((s,i)=>i<from?'':(i%2?(i===from?`${(i>>1)+1}...`:''):`${(i>>1)+1}. `)+s).slice(from).join(' ');
const fmt=cp=>Math.abs(cp)>9000?(cp>0?'+':'-')+'M'+(10000-Math.abs(cp)):(cp>0?'+':cp<0?'\u2212':'')+(Math.abs(cp)/100).toFixed(1);
const verdict=(cp,side)=>{const s=side==='w'?cp:-cp;return s>250?'You are winning':s>90?'You are clearly better':s>30?'You are slightly better':s>=-30?'The position is balanced':s>=-90?'You are slightly worse':s>=-250?'You are clearly worse':'You are losing'};

/* ---------- memory: one record per position, so transpositions share it ---------- */
let mem=load('cat.mem',{}), prefs=load('cat.prefs',{level:'all',from1:false,elo:'1700',coach:true});
const day=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5), GAP=[0,1,3,7,16,35,90];
const box=i=>mem[N[i][0]]?.[0]??0;
const due=i=>{const m=mem[N[i][0]];return !!m&&m[1]<=day()};
function grade(i,ok){const h=N[i][0],m=mem[h]??[0,0,0,0];m[2]++;
  if(!ok){m[0]=0;m[1]=day();m[3]++}else if(m[1]<=day()){m[0]=Math.min(6,m[0]+1);m[1]=day()+GAP[m[0]]}
  mem[h]=m;save('cat.mem',mem)}
const reach=new Map();
function positions(root,side,ply,main){ // user-to-move positions below root
  const k=root+side+main;if(reach.has(k))return reach.get(k);
  const seen=new Set(),out=[];(function go(i,p){if(seen.has(i))return;seen.add(i);const mine=(p%2===0)===(side==='w');
    const ms=N[i][3].filter(m=>main?m[3]>0&&m[4]<=90:mine?good(m):m[4]<=LOSS_BAD);
    if(mine&&ms.some(good))out.push(i);ms.forEach(m=>go(m[1],p+1))})(root,ply);
  reach.set(k,out);return out}
const mastery=(root,side,ply,main)=>{const p=positions(root,side,ply,main);return p.length?p.reduce((s,i)=>s+Math.min(3,box(i)),0)/(3*p.length):0};

/* ---------- home ---------- */
const courseRow=c=>{const d=positions(c.i,c.side,c.root.length,true).filter(due).length;
  return `<a class="row" href="#/o/${c.id}">${iris(c.m)}<div><h3>${esc(c.name)}</h3><p>${c.side==='w'?'White':'Black'}, ${esc(pgn(c.root))}</p></div>${d?`<em>${d} due</em>`:''}</a>`};
const varRow=v=>`<a class="row v" href="#/v/${v.id}"><div><h3>${esc(v.name)}</h3><p>${v.eco}, ${esc(pgn(v.mv))}</p></div></a>`;
const refresh=()=>C.forEach(c=>c.m=mastery(c.i,c.side,c.root.length,true));
const allDue=()=>Object.keys(mem).filter(h=>mem[h][1]<=day()&&byHash.has(h)).map(h=>byHash.get(h));

function home(){refresh();
  const last=C.find(c=>c.id===load('cat.last'))||C[0], total=C.reduce((s,c)=>s+c.m,0)/C.length, d=allDue().length;
  app.innerHTML=`<section class="hero"><div><h1>Gufomatto<small>Chess opening training by Integrale</small></h1>
  <p>Pick an opening, understand its idea, then answer whatever your opponent plays. The iris opens as the moves stick.</p><p class="pun">Gufo matto is Italian for “crazy owl”. Scacco matto is checkmate.</p>
  <div class="acts"><a class="btn" href="#/o/${last.id}">Train the ${esc(last.name)}</a>${d?`<a class="btn ghost" href="#/review">Review ${d} due position${d>1?'s':''}</a>`:''}</div></div>
  <a class="lens" href="#/o/${last.id}" aria-label="Train the ${esc(last.name)}">${mini(fenOf(last.root),last.side)}${iris(.55+.45*last.m,true)}</a></section>
  <div class="search"><input type="search" placeholder="Search ${V.length.toLocaleString('en')} named variations" aria-label="Search openings" autocomplete="off"></div>
  <div id="list"></div>
  <footer class="foot"><p>Your progress lives in this browser. Move it between phone and computer with a backup file.</p>
  <button id="ex">Back up progress</button><button id="im">Restore progress</button><input type="file" id="fi" accept=".json,application/json" hidden>
  <p style="margin-top:18px">Variation names from the <a href="https://github.com/lichess-org/chess-openings">Lichess openings list</a>. Every position checked with <a href="https://github.com/nmrugg/stockfish.js">Stockfish</a>, which is also your opponent. Rules by <a href="https://github.com/jhlywa/chess.js">chess.js</a>, pieces by Colin M.L. Burnett.</p></footer>`;
  const list=$('#list'),inp=$('input[type=search]');
  const draw=()=>{const q=inp.value.trim().toLowerCase();
    if(!q){list.innerHTML=[...new Set(C.map(c=>c.group))].map(g=>`<section class="grp"><h2>${esc(g)}</h2><div class="rows">${C.filter(c=>c.group===g).map(courseRow).join('')}</div></section>`).join('');return}
    const w=norm(q).split(/\s+/),hit=s=>w.every(x=>norm(s).includes(x));
    const cs=C.filter(c=>hit(c.name)),vs=V.filter(v=>hit(v.name+' '+v.eco+' '+pgn(v.mv)));
    list.innerHTML=(cs.length?`<section class="grp"><h2>Guided openings</h2><div class="rows">${cs.map(courseRow).join('')}</div></section>`:'')
      +(vs.length?`<section class="grp"><h2>${vs.length} named variation${vs.length>1?'s':''}</h2><div class="rows">${vs.slice(0,80).map(varRow).join('')}</div>${vs.length>80?'<p class="mute">Showing the first 80. Add a word to narrow it down.</p>':''}</section>`:'')
      ||'<p class="grp mute">No opening matches. Try a name, an ECO code such as B90, or moves such as 1. e4 c5.</p>'};
  inp.oninput=draw;draw();
  $('#ex').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'chess-aperture-training',mem})],{type:'application/json'}));a.download='gufomatto-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
  $('#im').onclick=()=>$('#fi').click();
  $('#fi').onchange=async e=>{try{const j=JSON.parse(await e.target.files[0].text());if(j.app!=='chess-aperture-training'||typeof j.mem!=='object')throw 0;
    for(const h in j.mem){const r=j.mem[h];if(Array.isArray(r)&&r.length===4&&r.every(Number.isFinite)&&(!mem[h]||r[2]>=mem[h][2]))mem[h]=r}save('cat.mem',mem);home()}catch{alert('That file is not a progress backup from this site.')}}}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f']/g,'').replace(/defence/g,'defense');
const fenOf=sans=>{const g=new Chess();sans.forEach(s=>g.move(s));return g.fen()};

function all(){const fam=new Map();V.forEach(v=>{const f=v.name.split(':')[0];fam.has(f)?fam.get(f).push(v):fam.set(f,[v])});
  const L=[...fam].sort((a,b)=>a[0].localeCompare(b[0]));
  app.innerHTML=`<h2 style="margin:20px 0 6px">All openings</h2><p class="mute" style="margin-bottom:18px">${V.length.toLocaleString('en')} named variations in ${L.length} families. Any of them can be drilled.</p>${L.map(([f,v],i)=>`<details data-i="${i}"><summary>${esc(f)}<span>${v.length}</span></summary><div class="rows"></div></details>`).join('')}`;
  app.querySelectorAll('details').forEach(d=>d.ontoggle=()=>{const r=$('.rows',d);if(d.open&&!r.innerHTML)r.innerHTML=L[d.dataset.i][1].map(varRow).join('')})}

/* ---------- trainer ---------- */
const I={flip:'<path d="M7 4v14m0 0-3-3m3 3 3-3M17 20V6m0 0-3 3m3-3 3 3"/>',back:'<path d="m14 6-6 6 6 6"/>',next:'<path d="m10 6 6 6-6 6"/>',start:'<path d="M6 6v12M18 6l-7 6 7 6"/>'};
const ic=(id,l)=>`<button class="ic" id="${id}" aria-label="${l}" title="${l}"><svg viewBox="0 0 24 24">${I[id]}</svg></button>`;
let runs=0,T={run:-1,dead:true},engine=null;
const eng=()=>engine??=new Engine();
const wait=ms=>new Promise(r=>setTimeout(r,ms));

function trainer(o){ // {title, root:[san], side, course, mode, main, review, free}
  T={...o,g:new Chess(),sans:[],flip:o.side==='b',run:++runs,line:null,clean:0,lines:0};
  app.innerHTML=`<div class="tr"><div class="left"><div class="head"><span></span><h1>${esc(o.title)}</h1></div><div class="board"></div><div class="bar" hidden><i></i></div>
  <div class="under">${ic('start','Back to the start')}${ic('back','Back one move')}<div class="moves"></div>${ic('next','Next move')}${ic('flip','Flip the board')}</div></div>
  <div class="right">${o.free||o.review?'':`<div class="seg" role="group" aria-label="Mode"><button data-m="study">Study</button><button data-m="drill">Drill</button><button data-m="play">Play</button></div>`}
  <div class="say" aria-live="polite"></div><div class="acts"></div><div class="more"></div></div></div>`;
  T.b=new Board($('.board'),onMove);
  $('#flip').onclick=()=>{T.flip=!T.flip;draw()};
  $('#back').onclick=()=>T.mode==='play'?takeback():jump(T.sans.length-1);
  $('#start').onclick=()=>jump(T.sans.length>T.root.length?T.root.length:0);
  $('#next').onclick=nextStudy;
  app.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>setMode(b.dataset.m));
  eng();setMode(o.mode);window.scrollTo(0,0)}

function head(){const v=T.free?0:mastery(walk(T.root),T.side,T.root.length,T.main);const h=$('.head');if(T.free||T.review)h.firstElementChild.hidden=true;else h.firstElementChild.outerHTML=iris(v)}
function setPos(sans){T.g=new Chess();sans.forEach(s=>T.g.move(s));T.sans=[...sans]}
function play(san){const r=T.g.move(san);T.sans.push(r.san);return r}
const node=()=>walk(T.sans);
const turn=()=>T.g.turn();
function draw(x={}){const h=T.g.history({verbose:true}),l=h[h.length-1];
  T.b.set(T.g,{flip:T.flip,last:l?[l.from,l.to]:[],can:x.can??T.can??'',arrows:x.arrows??[]});
  const ms=T.sans.map((s,i)=>(i%2?'':`${(i>>1)+1}. `)+(i===T.sans.length-1?`<b>${s}</b>`:s)).join(' '),el=$('.moves');el.innerHTML=ms||'Starting position';el.scrollLeft=1e6;
  const st=T.mode==='study';$('#start').hidden=$('#next').hidden=!st;$('#back').hidden=!(st||T.mode==='play');$('#back').disabled=!T.sans.length||(T.mode==='play'&&T.sans.length<=T.base)}
function bar(cp){const b=$('.bar');b.hidden=cp==null;if(cp!=null)b.firstElementChild.style.width=(100/(1+Math.exp(-cp/220)))+'%'}
function say(cls,t,p=''){const s=$('.say');s.className='say '+cls;s.innerHTML=`<strong>${t}</strong>${p?`<p>${p}</p>`:''}`}
function acts(list){const a=$('.right .acts');a.innerHTML='';list.forEach(([t,f,ghost])=>{const b=document.createElement('button');b.className='btn'+(ghost?' ghost':'');b.textContent=t;b.onclick=f;a.append(b)})}
const uciOf=(g,san)=>{try{const c=new Chess(g.fen()),m=c.move(san);return [m.from,m.to]}catch{return null}};

function setMode(m){T.run=++runs;T.mode=m;T.can='';app.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));$('.more').innerHTML='';acts([]);bar(null);head();
  if(!T.free&&T.course)save('cat.last',T.course.id);
  if(m==='study'){T.line=null;setPos(T.root);study()}else if(m==='drill'){drillOpts();startLine()}else startPlay()}

/* study */
function jump(k){if(T.mode!=='study')return;setPos(T.sans.slice(0,Math.max(0,k)));study()}
function nextSan(){const L=T.line;if(L&&L.length>T.sans.length&&T.sans.every((s,i)=>s===L[i]))return L[T.sans.length];
  if(T.sans.length<T.root.length&&T.sans.every((s,i)=>s===T.root[i]))return T.root[T.sans.length];
  const i=node();return i<0?null:[...N[i][3]].sort((a,b)=>rank(b)-rank(a))[0]?.[0]}
function nextStudy(){const s=nextSan();if(s&&T.mode==='study'){play(s);study()}}
async function study(){const run=(T.run=++runs),i=node(),nm=nameAt(T.sans),atRoot=T.sans.length===T.root.length&&T.sans.every((s,k)=>s===T.root[k]);T.can=turn();
  const ns=nextSan();$('#next').disabled=!ns;draw({arrows:ns?[[...uciOf(T.g,ns),'sky']]:[]});
  const c=T.course;
  if(atRoot&&c&&T.exact)say('','The idea',esc(c.idea));else say('',esc(nm||'Starting position'),i<0?'You have left the book. The engine is looking at it.':'');
  const cp=i>=0?N[i][1]:null;bar(cp);
  acts([[T.line?'Drill this line':'Drill it',()=>{T.mode='drill';app.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m==='drill'));$('.more').innerHTML='';if(T.line){T.side=lineSide();T.flip=T.side==='b'}drillOpts();startLine()}],['Play from here',()=>{T.from=[...T.sans];setMode('play')},1]]);
  let h='';
  if(atRoot&&c)h+=`<div class="plan">${T.exact?'':`<p><b>${esc(c.name)}.</b> ${esc(c.idea)}</p>`}<p><b>White:</b> ${esc(c.w)}</p><p><b>Black:</b> ${esc(c.b)}</p></div>`;
  if(i>=0){const ms=[...N[i][3]].sort((a,b)=>rank(b)-rank(a));
    if(ms.length)h+=`<div class="mv bk"><h3>${turn()==='w'?'White':'Black'} can play</h3>${ms.map(m=>`<button data-s="${m[0]}"><b>${m[0]}</b><span>${esc(N[m[1]][2]>=0?NAMES[N[m[1]][2]]:m[3]?'Main line':'')}</span><i class="${m[4]>LOSS_BAD?'q':''}">${fmt(N[m[1]][1])}</i></button>`).join('')}</div>`;
    else h+=`<p class="mute" style="margin-top:18px">The book ends here at ${fmt(cp)}.${N[i][4][0]?` The engine continues with ${N[i][4][0][0]}.`:''}</p>`}
  if(atRoot&&c&&T.exact)h+=`<div class="mv ln"><h3>Lines worth knowing</h3>${c.lines.map((l,k)=>`<button data-l="${k}"><b>${esc(l.label)}</b><i class="mute">${l.mv.length} moves deep</i></button>`).join('')}</div>`;
  $('.more').innerHTML=h;
  $('.more').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.s){play(b.dataset.s);study()}else if(b.dataset.l){const l=c.lines[b.dataset.l];T.line=[...c.root,...l.mv];study();app.querySelectorAll('.ln button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.l===b.dataset.l));if(innerWidth<=860)window.scrollTo({top:0,behavior:'smooth'});say('',esc(l.label),'Step through it with the arrow under the board, or drill it.')}};
  if(i<0&&!T.g.isGameOver()){const r=await eng().go(T.g.fen(),{nodes:250000});if(run===T.run&&r){bar(r.cp);say('',esc(nm||'Your own line'),`You have left the book. Engine: ${fmt(r.cp)}, best is ${esc(sanLine(T.g.fen(),r.pv,3))}.`)}}}
function sanLine(fen,pv,k){const c=new Chess(fen),o=[];for(const u of pv.slice(0,k)){try{o.push(c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}).san)}catch{break}}return o.join(' ')}

/* drill */
function drillOpts(){$('.more').onclick=null;$('.more').innerHTML=`<div class="opts">
  <div class="opt"><span>You play</span><div class="seg" id="side"><button data-s="w">White</button><button data-s="b">Black</button></div></div>
  <label>Opponent replies<select id="lv"><option value="main">Main lines only</option><option value="all">All known replies</option><option value="traps">Also mistakes to punish</option></select></label>
  <label>Start from move 1<input type="checkbox" id="f1"></label></div>`;
  const sd=()=>app.querySelectorAll('#side button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===T.side));sd();
  app.querySelectorAll('#side button').forEach(b=>b.onclick=()=>{T.side=b.dataset.s;T.flip=T.side==='b';sd();head();startLine()});
  $('#lv').value=prefs.level;$('#lv').onchange=e=>{prefs.level=e.target.value;save('cat.prefs',prefs);startLine()};
  $('#f1').checked=prefs.from1;$('#f1').onchange=e=>{prefs.from1=e.target.checked;save('cat.prefs',prefs);startLine()}}

const oppMoves=i=>{const ms=N[i][3];if(prefs.level==='traps')return ms;const s=ms.filter(m=>m[4]<=LOSS_BAD);if(prefs.level==='main'){const t=s.filter(m=>m[3]>0);return t.length?t:s.sort((a,b)=>rank(b)-rank(a)).slice(0,1)}return s};
function need(i,p,memo){if(memo.has(i))return memo.get(i);memo.set(i,0);const mine=(p%2===0)===(T.side==='w');let v=0;
  if(mine){const ms=N[i][3].filter(good);if(ms.length)v+=!mem[N[i][0]]?1:due(i)?1.6:.06;for(const m of ms)v+=.6*need(m[1],p+1,memo)/ms.length}
  else{const ms=oppMoves(i);for(const m of ms)v+=.8*need(m[1],p+1,memo)/Math.sqrt(ms.length)}
  memo.set(i,v);return v}
function pick(i){let ms=oppMoves(i);if(!ms.length)return null;const deep=ms.filter(m=>N[m[1]][3].some(good));if(deep.length)ms=deep; // prefer replies the book can answer
  const memo=new Map(),p=T.sans.length;
  const w=ms.map(m=>Math.sqrt(m[2]+3*m[3])*(m[4]>LOSS_BAD?1.5:1)*(.05+need(m[1],p+1,memo))*(T.recent?.includes(m[1])?.35:1));
  let r=Math.random()*w.reduce((a,b)=>a+b,0);for(let k=0;k<ms.length;k++)if((r-=w[k])<=0)return ms[k];return ms[ms.length-1]}

function lineSide(){let i=0;const w=[0,0];T.line.forEach((s,k)=>{const m=N[i][3].find(m=>m[0]===s);if(k>=T.root.length)w[k%2]=Math.max(w[k%2],m[4]);i=m[1]});return w[0]>130&&w[1]<=130?'b':w[1]>130&&w[0]<=130?'w':T.side} // you play the side that springs the trap
function startLine(){T.fb='';T.run=++runs;T.tries=0;T.miss=0;T.hits=0;T.can='';bar(null);acts([]);
  T.forced=T.line??T.root;const rootI=walk(T.forced);
  const leaf=!T.line&&!(rootI>=0&&N[rootI][3].length>0&&positions(rootI,T.side,T.root.length,false).length);
  let s=(prefs.from1||leaf||T.review)?0:T.root.length;
  if(T.review)s=Math.max(0,T.forced.length-1);
  setPos(T.forced.slice(0,s));draw();
  say('',T.review?'Which move here?':`You play ${T.side==='w'?'White':'Black'}`,T.review?'Find the book move for this position.':T.line?'Play the line exactly.':'Play the book move. Several can be right.');step()}
async function step(){const run=T.run;if(T.g.isGameOver())return done();
  const k=T.sans.length,i=node(),forced=k<T.forced.length;T.tries=0;
  if(turn()===T.side){
    if(!forced&&(T.line||!N[i][3].some(good)))return done();
    T.can=T.side;draw();acts([['Show me',hint,1]]);return}
  T.can='';draw();
  let m;if(forced)m=T.forced[k];else{if(T.line)return done();const c=pick(i);if(!c)return done();m=c[0];T.recent=[c[1],...(T.recent??[])].slice(0,6);T.oppErr=c[4]>LOSS_BAD}
  await wait(T.sans.length===0?350:520);if(run!==T.run)return;
  const before=nameAt(T.sans);play(m);const nm=nameAt(T.sans);
  if(!forced&&T.oppErr)say('warn',`${m} is a mistake`,'Find the move that punishes it.');else if(!forced||T.hits||nm!==before)say('',`${T.side==='w'?'Black':'White'} plays ${m}`,(nm!==before&&nm?esc(nm)+'. ':'')+(T.fb??'')||'Your move.');T.fb='';
  step()}
const answers=()=>{const k=T.sans.length;if(k<T.forced.length)return [T.forced[k]];return [...N[node()][3]].filter(good).sort((a,b)=>rank(b)-rank(a)).map(m=>m[0])};
function hint(){const a=answers();if(!a.length)return;if(!T.tries)grade(node(),false),T.miss++;T.tries=9;draw({arrows:a.slice(0,3).map((s,k)=>[...uciOf(T.g,s),k?'soft':'sky'])});say('',a[0],a.length>1?`Also in the book: ${a.slice(1,5).join(', ')}.`:'Play it on the board to continue.');acts([])}
async function drillMove(san){const i=node(),a=answers(),k=T.sans.length,forced=k<T.forced.length,run=T.run;
  if(a.includes(san)){if(!T.tries)grade(i,true);T.hits++;const old=nameAt(T.sans);play(san);T.can='';draw();const nm=nameAt(T.sans);
    T.fb=(T.tries?'':`${san} was right. `)+(a.length>1?`Also possible: ${a.filter(s=>s!==san).slice(0,3).join(', ')}.`:'');
    say('ok',T.tries?`${san}, that is it`:`${san} is right`,(nm&&nm!==old?esc(nm)+'. ':'')+(a.length>1?`Also possible: ${a.filter(s=>s!==san).slice(0,3).join(', ')}.`:''));
    acts([]);head();if(T.review)return doneReview();return step()}
  const m=N[i][3].find(m=>m[0]===san),alt=N[i][4].find(x=>x[0]===san);draw();
  if(forced&&m&&good(m))return say('warn',`${san} is theory too`,'But this line goes another way. Try again.');
  if(!m&&alt&&alt[1]<=25)return say('warn',`${san} is playable`,'The engine likes it, but the book goes elsewhere. Try again.');
  if(!T.tries){grade(i,false);T.miss++;head()}T.tries++;
  const c=new Chess(T.g.fen());c.move(san);const fen=c.fen(),over=c.isGameOver();
  say('bad',`Not ${san}`,T.tries>1?'The arrow shows the book move.':'Look again.');
  if(T.tries>1)draw({arrows:a.slice(0,1).map(s=>[...uciOf(T.g,s),'sky'])});
  if(over)return;const tries=T.tries,r=await eng().go(fen,{nodes:200000});if(run!==T.run||T.sans.length!==k||T.tries!==tries||!r)return;
  const lost=(T.side==='w'?1:-1)*(N[i][1]-r.cp),reply=sanLine(fen,r.pv,1);
  say('bad',`Not ${san}`,(Math.abs(r.cp)>9000?`It allows mate, starting with ${reply}. `:lost>35?`It costs about ${(lost/100).toFixed(1)} pawns after ${reply}. `:'It is not losing, but it leaves the book. ')+(tries>1?'The arrow shows the book move.':'Look again.'))}
function done(){T.can='';draw();T.lines++;if(!T.miss)T.clean++;const i=node(),cp=i>=0?N[i][1]:null;
  if(T.g.isCheckmate())say('ok','Checkmate','The trap worked to the end.');
  else{bar(cp);say(T.miss?'':'ok',T.miss?`Line finished, ${T.miss} to fix`:'Clean line',`${cp!=null?`${verdict(cp,T.side)} (${fmt(cp)}). `:''}${esc(nameAt(T.sans))}. ${T.clean} clean of ${T.lines} this session.`)}
  const end=[...T.sans];
  acts([['Next line',startLine],...(T.g.isGameOver()?[]:[['Play on from here',()=>{T.from=end;setMode('play')},1]])]);head()}

/* review: due positions one at a time */
let paths;
function pathTo(t){if(!paths){paths=new Map([[0,null]]);const q=[0];for(let a=0;a<q.length;a++)for(const m of N[q[a]][3])if(!paths.has(m[1])){paths.set(m[1],[q[a],m[0]]);q.push(m[1])}}
  const o=[];for(let i=t;paths.get(i);i=paths.get(i)[0])o.unshift(paths.get(i)[1]);return o}
function review(){const q=allDue().filter(i=>N[i][3].some(good));if(!q.length){app.innerHTML=`<div class="loading"><p style="margin-bottom:20px">Nothing is due. Drill an opening and its positions come back here on the day you are about to forget them.</p><a class="btn" href="#/">Choose an opening</a></div>`;return}
  const i=q[Math.floor(Math.random()*q.length)],p=pathTo(i);
  trainer({title:nameAt(p)||'Starting position',root:p,side:p.length%2?'b':'w',mode:'drill',review:true});$('.more').innerHTML=`<p class="mute" style="margin-top:18px">${q.length} due today</p>`}
function doneReview(){T.can='';draw();acts([['Next position',review]])}

/* play */
const LV=[['1320','Casual, 1320'],['1500','Club, 1500'],['1700','Strong club, 1700'],['2000','Expert, 2000'],['2300','Master, 2300'],['2700','Grandmaster, 2700'],['max','Full strength']];
function startPlay(){const b=T.from??(T.free?[]:T.root);T.from=null;T.start=b;T.base=b.length;setPos(b);T.book=true;T.flip=T.side==='b';T.evalNow=null;
  $('.more').onclick=null;$('.more').innerHTML=`<div class="opts"><div class="opt"><span>You play</span><div class="seg" id="side"><button data-s="w">White</button><button data-s="b">Black</button></div></div>
  <label>Opponent<select id="elo">${LV.map(l=>`<option value="${l[0]}">${l[1]}</option>`).join('')}</select></label><label>Point out my mistakes<input type="checkbox" id="co"></label></div>`;
  const sd=()=>app.querySelectorAll('#side button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===T.side));sd();
  app.querySelectorAll('#side button').forEach(b=>b.onclick=()=>{T.side=b.dataset.s;T.flip=T.side==='b';T.from=T.start;T.run=++runs;startPlay()});
  $('#elo').value=prefs.elo;$('#elo').onchange=e=>{prefs.elo=e.target.value;save('cat.prefs',prefs)};$('#co').checked=prefs.coach;$('#co').onchange=e=>{prefs.coach=e.target.checked;save('cat.prefs',prefs);if(!prefs.coach)bar(null)};
  say('',`You play ${T.side==='w'?'White':'Black'}`,'The opponent follows the book with varied replies, then thinks for itself.');playTurn()}
function over(){const g=T.g;if(!g.isGameOver())return false;T.can='';draw();
  if(g.isCheckmate())turn()===T.side?say('bad','Checkmate','The engine wins this one.'):say('ok','Checkmate','You win.');
  else say('','Draw',g.isStalemate()?'Stalemate.':g.isThreefoldRepetition()?'The position occurred three times.':g.isInsufficientMaterial()?'Not enough material to mate.':'Fifty moves without progress.');
  acts([['Play again',again]]);return true}
function again(){T.from=T.start;T.run=++runs;startPlay()}
async function playTurn(){const run=T.run;if(over())return;
  if(turn()===T.side){T.can=T.side;draw();acts([['Hint',playHint,1],['Restart',again,1]]);T.evalNow=null;
    if(prefs.coach){const fen=T.g.fen(),r=await eng().go(fen,{nodes:180000});if(run===T.run&&r&&T.g.fen()===fen){T.evalNow={fen,...r};bar(r.cp)}}return}
  T.can='';draw();acts([]);const i=node(),ms=i<0?[]:N[i][3].filter(m=>m[4]<=60);
  if(ms.length&&T.book){await wait(480);if(run!==T.run)return;const w=ms.map(m=>Math.sqrt(m[2]+3*m[3]));let r=Math.random()*w.reduce((a,b)=>a+b,0),c=ms[0];for(let k=0;k<ms.length;k++)if((r-=w[k])<=0){c=ms[k];break}
    play(c[0]);const nm=nameAt(T.sans);if(!T.keep)say('',c[0],esc(nm))}
  else{T.book=false;const t=Date.now(),r=await eng().go(T.g.fen(),{movetime:600,elo:prefs.elo==='max'?null:+prefs.elo});if(run!==T.run)return;if(!r||!r.best)return say('bad','The engine did not start','Reload the page to try again.');await wait(Math.max(0,350-(Date.now()-t)));if(run!==T.run)return;
    const m=T.g.move({from:r.best.slice(0,2),to:r.best.slice(2,4),promotion:r.best[4]});T.sans.push(m.san);if(!T.keep)say('',m.san,'Out of book. The engine is thinking for itself.')}
  T.keep=false;playTurn()}
async function playMove(san){const run=T.run,was=T.evalNow,fen0=T.g.fen(),inBook=node()>=0&&N[node()][3].some(m=>m[0]===san&&good(m));play(san);T.can='';draw();if(over())return;
  if(prefs.coach&&!inBook&&was?.fen===fen0){const r=await eng().go(T.g.fen(),{nodes:150000});if(run!==T.run)return;
    if(r){bar(r.cp);const lost=(T.side==='w'?1:-1)*(was.cp-r.cp);if(lost>80&&was.best){T.keep=true;say(lost>200?'bad':'warn',`${san} ${lost>200?'is a blunder':'is inaccurate'}`,`${sanLine(fen0,[was.best],1)} was better${Math.abs(r.cp)>9000||Math.abs(was.cp)>9000?'':`, by about ${(lost/100).toFixed(1)} pawns`}. Take the move back or play on.`)}}}
  playTurn()}
async function playHint(){const run=T.run,fen=T.g.fen(),r=T.evalNow?.fen===fen?T.evalNow:await eng().go(fen,{nodes:250000});if(run!==T.run||!r||T.g.fen()!==fen)return;
  draw({arrows:[[r.best.slice(0,2),r.best.slice(2,4),'sky']]});say('',sanLine(fen,[r.best],1),`The engine's idea: ${esc(sanLine(fen,r.pv,4))}.`)}
function takeback(){T.run=++runs;let k=T.sans.length-1;while(k>T.base&&(k%2===0)!==(T.side==='w'))k--;setPos(T.sans.slice(0,Math.max(T.base,k)));T.book=true;T.keep=false;say('','Move taken back','Try something else.');playTurn()}

function onMove(m){const c=new Chess(T.g.fen()),san=c.move(m).san;if(T.mode==='study'){play(san);study()}else if(T.mode==='drill')drillMove(san);else playMove(san)}

/* ---------- routes ---------- */
function route(){T={run:-1,dead:true};const [,a,b]=location.hash.split('/');
  if(a==='o'){const c=C.find(c=>c.id===b);if(c)return trainer({title:c.name,root:c.root,side:c.side,course:c,exact:true,main:true,mode:mastery(c.i,c.side,c.root.length,true)?'drill':'study'})}
  if(a==='v'&&V[b]){const v=V[b],c=C.filter(c=>c.root.every((s,i)=>v.mv[i]===s)).sort((x,y)=>y.root.length-x.root.length)[0];return trainer({title:v.name,root:v.mv,side:v.side,course:c,main:false,mode:'study'})}
  if(a==='all')return all();if(a==='review')return review();
  if(a==='play')return trainer({title:'Play a game',root:[],side:'w',mode:'play',free:true});
  home()}
addEventListener('hashchange',()=>{route();if(T.dead)scrollTo(0,0)});
addEventListener('keydown',e=>{if(T.dead||/INPUT|SELECT/.test(e.target.tagName))return;if(T.mode==='study'){if(e.key==='ArrowLeft')jump(T.sans.length-1);if(e.key==='ArrowRight')nextStudy()}});

const curtain=()=>{const s=$('#splash');if(!s||s.className)return;s.className='off';setTimeout(()=>s.remove(),350)};
$('#splash').onclick=curtain;
try{const [bk,sp]=await Promise.all([fetch('data/book.json').then(r=>{if(!r.ok)throw 0;return r.json()}),fetch('assets/pieces.svg').then(r=>r.text())]);
  $('#sprite').innerHTML=sp;
  N=bk.nodes;NAMES=bk.names;byHash=new Map(N.map((n,i)=>[n[0],i]));
  const firstOf={};V=bk.vars.map(([eco,name,mv],id)=>({id,eco,name,mv:mv.split(' ')}));
  V.forEach(v=>{const f=v.name.split(':')[0];if(!firstOf[f]||v.mv.length<firstOf[f])firstOf[f]=v.mv.length});V.forEach(v=>v.side=firstOf[v.name.split(':')[0]]%2?'w':'b');
  C=bk.courses.map(c=>({...c,i:walk(c.root)}));route();
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;setTimeout(curtain,Math.max(0,(calm?700:2100)-performance.now()));
  if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js');
}catch(e){console.error(e);curtain();app.innerHTML='<p class="loading">The opening book did not load. Check the connection and reload the page.</p>'}
