// A camera iris. open = 0 (shut) to 1 (wide). lens = blades only, so what lies behind shows through.
export function iris(open,lens=false){const n=8,R=50,r=lens?6+42*open:4+38*open,rot=open*.9,pt=(a,q)=>[50+q*Math.cos(a),50+q*Math.sin(a)];
  const v=[...Array(n)].map((_,i)=>pt(rot+i*2*Math.PI/n,r));
  const hit=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,px=b[0]-50,py=b[1]-50,B=px*ux+py*uy,D=Math.sqrt(Math.max(0,B*B-(px*px+py*py-R*R)));return [b[0]+ux*(D-B),b[1]+uy*(D-B)]};
  const p=v.map((a,i)=>hit(a,v[(i+1)%n])),f=q=>q.map(x=>x.toFixed(2)).join(' ');
  const blades=v.map((a,i)=>`<path d="M${f(a)}L${f(p[i])}A${R} ${R} 0 0 0 ${f(p[(i+n-1)%n])}Z" fill="hsl(203 ${14}% ${lens?13+i%2*3+Math.round(5*Math.sin(i)):30+Math.round(9*Math.sin(i*1.3))}%)" stroke="#000" stroke-width="${lens?.5:1.6}" stroke-linejoin="round"/>`).join('');
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${lens?'':`<circle cx="50" cy="50" r="49" fill="${open>0?'#6cc0ec':'#000'}"/>`}${blades}${lens?'<circle cx="50" cy="50" r="49.4" fill="none" stroke="#3a454c" stroke-width="1.2"/>':''}</svg>`}
