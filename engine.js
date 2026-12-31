// One Stockfish worker, one search at a time. A new request stops the running one, whose caller gets null.
export class Engine{
  constructor(){this.seq=0;this.chain=Promise.resolve();this.ready=new Promise((res,rej)=>{try{const w=this.w=new Worker('engine/stockfish-19-lite-single.js');
    w.onerror=()=>rej(new Error('engine'));w.onmessage=e=>{const l=String(e.data);if(l==='uciok'){w.postMessage('setoption name Hash value 32');w.postMessage('isready')}else if(l==='readyok')res();else this.on?.(l)};w.postMessage('uci')}catch(x){rej(x)}});this.ready.catch(()=>{})}
  go(fen,o){const id=++this.seq;if(this.busy)this.w.postMessage('stop');
    return this.chain=this.chain.then(()=>this.ready).then(()=>{if(id!==this.seq)return null;return new Promise(res=>{let cp=0,pv=[];this.busy=true;const s=fen.split(' ')[1]==='w'?1:-1;
      this.on=l=>{const m=l.match(/ score (cp|mate) (-?\d+).*? pv (.+)/);if(m){cp=s*(m[1]==='cp'?+m[2]:(+m[2]>0?1:-1)*(10000-Math.abs(m[2])));pv=m[3].trim().split(' ')}
        if(l.startsWith('bestmove')){this.busy=false;this.on=null;const best=l.split(' ')[1];res(id===this.seq?{cp,pv,best:best==='(none)'?null:best}:null)}};
      const p=x=>this.w.postMessage(x);p('setoption name UCI_LimitStrength value '+!!o.elo);if(o.elo)p('setoption name UCI_Elo value '+o.elo);p('position fen '+fen);p(o.nodes?'go nodes '+o.nodes:'go movetime '+o.movetime)})}).catch(()=>null)}
}
