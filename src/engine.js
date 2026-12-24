/* 一折成双 1.0 · 四乘四折叠规则。动作只读，next 是独立的新状态。 */
(function (w) {
  'use strict';
  const EMPTY = '0000000000000000', DIRS = 'LRUDlrudS';
  const arcs = Object.create(null);
  for (let n=0; n<8; n++) {
    const width = n<4 ? 1:2, spine = n%4;
    const cell = (x,y)=>[4*y+x, 4*y+3-x, 4*x+y, 12-4*x+y][spine];
    const a = arcs[DIRS[n]] = [];
    for (let x=0;x<width;x++) for (let y=0;y<4;y++) {
      a.push(cell(x,y),cell(2*width-1-x,y));
    }
  }
  function start(level) {
    return Object.assign({},level,{g:level.g, under:level.under || EMPTY, pin:level.pin==null ? -1:level.pin,
      swap:!!level.swap, holes:(level.holes||[]).slice(), locks:(level.locks||[]).slice()});
  }
  function left(s) { return ((s.g+(s.under||EMPTY)).replace(/0/g,'').length>>1); }
  function clear(s) { return s.g===EMPTY && (!s.under || s.under===EMPTY); }
  const invalid=(s,bad,moves=[])=>({ok:false,bad,next:s,moves,hits:0});
  // 预演与求解走同一条状态转移路径。fast 模式只跳过错误文案和动效描述。
  function fold(s,d,fast) {
    const g=s.g, under=s.under, pin=s.pin, locks=s.locks;
    if(d==='S') {
      if(!s.swap || pin<0 || g[pin]!=='1') return fast ? null : invalid(s,'这一步不能换爪');
      const k=g.indexOf('1')===pin ? g.lastIndexOf('1') : g.indexOf('1');
      if(k<0 || k===pin) return fast ? null : invalid(s,'另一只红袜还没露出来');
      if(locks.indexOf(k)>=0) return fast ? null : invalid(s,'另一只红袜被夹住了');
      const next=Object.assign({},s,{pin:k,swap:false});
      return fast ? next : {ok:true,bad:'',next,moves:[],hits:0};
    }
    const a=arcs[d];
    if(!a) return fast ? null : invalid(s,'请朝被子里面滑动');
    let hits=0, b=null, u=null, newPin=pin, hotLocks=locks;
    const moves=fast ? null : [];
    let bad='', rank=0;
    for(let p=0;p<a.length;p+=2){
      const i=a[p], x=g[i]; if(x==='0') continue;
      const j=a[p+1], y=g[j], match=x===y;
      const cause=i===pin?4:locks.indexOf(i)>=0?3:s.holes.indexOf(j)>=0?2:y!=='0'&&!match?1:0;
      if(cause && fast) return null;
      if(!fast){
        const e = cause===4 ? (s.swap?'猫爪压住了，试试换爪':'有爪印的袜子不能移动') :
          cause===3?'衣夹压住了，折另一只过来':cause===2?'袜子不能落在破洞里':
          cause===1?'花色不同，换条折线吧':'';
        if(cause>rank){rank=cause;bad=e;}
        const fromUnder=under[i]!=='0', toUnder=match&&under[j]!=='0';
        moves.push({i,j,match,e,reveal:fromUnder||toUnder,fromUnder,toUnder});
      }
      if(!b) b=g.split('');
      b[i]=under[i]; b[j]=match?under[j]:x;
      if(under[i]!=='0'||(match&&under[j]!=='0')){
        if(!u) u=under.split('');
        u[i]='0'; if(match)u[j]='0';
      }
      if(match){
        hits++;
        if(j===pin)newPin=-1;
        if(hotLocks.indexOf(j)>=0)hotLocks=hotLocks.filter(v=>v!==j);
      }
    }
    if(!b || bad) return fast ? null : invalid(s,bad||'这边没有袜子，换个方向',moves);
    const body={g:b.join(''),under:u?u.join(''):under,pin:newPin,swap:s.swap&&newPin>=0,holes:s.holes,locks:hotLocks};
    return fast?body:{ok:true,bad:'',next:Object.assign({},s,body),moves,hits};
  }
  function step(s,d){return fold(s,d,false);}
  function key(s) {
    let lm=0; for(let i=0;i<s.locks.length;i++)lm|=1<<s.locks[i];
    return s.g+s.under+String.fromCharCode(s.pin+1+(s.swap?17:0),lm);
  }
  function solve(s) {
    if(clear(s))return '';
    const states=[s],paths=[''],seen=new Set([key(s)]);
    for(let p=0;p<states.length;p++){
      const h=states[p];
      for(let i=0,n=h.swap&&h.pin>=0?9:8;i<n;i++){
        const t=fold(h,DIRS[i],true);if(!t)continue;
        if(clear(t))return paths[p]+DIRS[i];
        const k=key(t); if(seen.has(k))continue;
        seen.add(k);states.push(t);paths.push(paths[p]+DIRS[i]);
      }
    }
    return null;
  }
  const names={L:'向右短折',R:'向左短折',U:'向下短折',D:'向上短折',l:'向右对折',r:'向左对折',u:'向下对折',d:'向上对折',S:'点猫换爪'};
  w.Puzzle=Object.freeze({start,step,left,solve,clear,dirs:DIRS,names:Object.freeze(names),size:4});
})(typeof window!=='undefined'?window:globalThis);
