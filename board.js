const F='abcdefgh',xy=(s,f)=>{const x=F.indexOf(s[0]),y=8-s[1];return f?[7-x,7-y]:[x,y]};
const use=(c,t)=>`<svg viewBox="0 0 40 40"><use href="#${c}${t}"/></svg>`;
export function mini(fen,side){const g=fen.split(' ')[0].split('/').flatMap(r=>[...r].flatMap(c=>+c?Array(+c).fill(''):[c]));if(side==='b')g.reverse();
  return `<span class="mini">${g.map((p,i)=>`<i class="${(i+(i>>3))%2?'d':''}">${p?use(p<'a'?'w':'b',p.toLowerCase()):''}</i>`).join('')}</span>`}
export class Board{
  constructor(el,cb){this.el=el;this.cb=cb;this.p=new Map();this.sel=null;this.sq={};
    for(let y=0;y<8;y++)for(let x=0;x<8;x++){const d=document.createElement('div');d.className='sq'+((x+y)%2?' d':'');d.style.left=x*12.5+'%';d.style.top=y*12.5+'%';el.append(d);this.sq[x+','+y]=d}
    this.ar=document.createElementNS('http://www.w3.org/2000/svg','svg');this.ar.setAttribute('class','ar');this.ar.setAttribute('viewBox','0 0 8 8');el.append(this.ar);
    el.onpointerdown=e=>this.down(e);el.onpointermove=e=>this.move(e);el.onpointerup=e=>this.up(e);el.onpointercancel=()=>{this.drop();this.paint()}}
  at(e){const r=this.el.getBoundingClientRect();let x=Math.floor((e.clientX-r.left)/r.width*8),y=Math.floor((e.clientY-r.top)/r.height*8);if(x<0||y<0||x>7||y>7)return null;if(this.o.flip){x=7-x;y=7-y}return F[x]+(8-y)}
  cell(s){return this.sq[xy(s,this.o.flip).join(',')]}
  set(g,o){this.g=g;const flipped=this.o&&this.o.flip!==o.flip;this.o=o;this.sel=null;this.drop();this.el.querySelector('.promo')?.remove();
    const want=new Map();g.board().flat().forEach(p=>p&&want.set(p.square,p.color+p.type));
    const free=[];for(const [s,e] of this.p)if(want.get(s)!==e.k){free.push([s,e]);this.p.delete(s)}
    for(const [s,k] of want){if(this.p.has(s))continue;let b=-1,bd=99;free.forEach(([f,e],i)=>{if(e.k===k){const d=Math.hypot(F.indexOf(f[0])-F.indexOf(s[0]),f[1]-s[1]);if(d<bd){bd=d;b=i}}});
      let e;if(b>=0)e=free.splice(b,1)[0][1];else{e={k,d:document.createElement('div')};e.d.className='pc';e.d.innerHTML=use(k[0],k[1]);this.el.insertBefore(e.d,this.ar)}this.p.set(s,e)}
    free.forEach(([,e])=>e.d.remove());
    for(const [s,e] of this.p)this.place(s,e);this.paint();if(flipped||!this.co)this.coords()}
  place(s,e){const [x,y]=xy(s,this.o.flip);e.d.style.transform=`translate(${x*100}%,${y*100}%)`}
  coords(){this.co=1;this.el.querySelectorAll('.sq b').forEach(b=>b.remove());for(let i=0;i<8;i++){const f=this.o.flip;this.sq[i+',7'].insertAdjacentHTML('beforeend',`<b class="f">${F[f?7-i:i]}</b>`);this.sq['0,'+i].insertAdjacentHTML('beforeend',`<b class="r">${f?i+1:8-i}</b>`)}}
  paint(){Object.values(this.sq).forEach(d=>d.classList.remove('last','sel','dot','cap','chk'));this.o.last.forEach(s=>this.cell(s).classList.add('last'));
    if(this.g.isCheck()){for(const [s,e] of this.p)if(e.k===this.g.turn()+'k')this.cell(s).classList.add('chk')}
    if(this.sel){this.cell(this.sel).classList.add('sel');this.legal.forEach(m=>this.cell(m.to).classList.add(m.captured?'cap':'dot'))}
    this.ar.innerHTML=this.o.arrows.map(([a,b,c])=>{const [x1,y1]=xy(a,this.o.flip),[x2,y2]=xy(b,this.o.flip),dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,X=x2+.5-ux*.12,Y=y2+.5-uy*.12,q=.42;
      return `<g opacity="${c==='soft'?.45:.88}"><path d="M${x1+.5+ux*.3} ${y1+.5+uy*.3}L${X-ux*q} ${Y-uy*q}" stroke="#0d6fa3" stroke-width=".17"/><path d="M${X} ${Y}L${X-ux*q-uy*.26} ${Y-uy*q+ux*.26}L${X-ux*q+uy*.26} ${Y-uy*q-ux*.26}Z" fill="#0d6fa3"/></g>`}).join('')}
  pickup(s){this.sel=s;this.legal=this.g.moves({square:s,verbose:true});this.paint()}
  down(e){if(e.button>0||!this.o.can||e.target.closest('.promo'))return;const s=this.at(e);if(!s)return;
    if(this.sel&&s!==this.sel&&this.legal.some(m=>m.to===s))return this.go(this.sel,s,false);
    const p=this.p.get(s);if(p&&p.k[0]===this.o.can){this.again=this.sel===s;this.pickup(s);this.dr={s,p,x:e.clientX,y:e.clientY,on:false};try{this.el.setPointerCapture(e.pointerId)}catch{}}else{this.sel=null;this.paint()}}
  move(e){const d=this.dr;if(!d)return;if(!d.on&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)return;d.on=true;d.p.d.classList.add('drag');const r=this.el.getBoundingClientRect(),w=r.width/8;d.p.d.style.transform=`translate(${e.clientX-r.left-w/2}px,${e.clientY-r.top-w/2}px)`}
  drop(){const d=this.dr;if(!d)return;this.dr=null;d.p.d.classList.remove('drag');if(this.p.get(d.s)===d.p)this.place(d.s,d.p)}
  up(e){const d=this.dr;if(!d)return;const t=this.at(e);if(d.on&&t&&t!==d.s&&this.legal.some(m=>m.to===t)){this.dr=null;d.p.d.classList.remove('drag');return this.go(d.s,t)}
    this.drop();if(!d.on&&this.again){this.sel=null;this.paint()}}
  go(from,to){const ms=this.legal.filter(m=>m.to===to);this.sel=null;const back=()=>{for(const [s,e] of this.p)this.place(s,e);this.paint()};
    if(!ms[0].promotion){this.cb({from,to});return}
    back();const c=this.o.can,v=document.createElement('div');v.className='promo';v.innerHTML=['q','r','b','n'].map((t,i)=>`<button data-t="${t}" aria-label="Promote to ${['queen','rook','bishop','knight'][i]}">${use(c,t)}</button>`).join('');
    v.onpointerdown=e=>e.stopPropagation();v.onclick=e=>{const b=e.target.closest('button');v.remove();if(b)this.cb({from,to,promotion:b.dataset.t})};this.el.append(v)}
}
