/* 一折成双 · 窗台晒太阳
   A 32-bar miniature for nylon strings, upright bass, felt keys and a music box.
   All waveforms and the score are original. No media, network or worklet required. */
(function (w) {
  'use strict';
  const d=w.document, Audio=w.AudioContext||w.webkitAudioContext;
  const cfg={music:true,sfx:true}, rate=24000, tau=2*Math.PI;
  let ctx=null, buffers, out, music, fx, ready=false, manual=false, blurred=false, hidden=false;
  let active=false, menu=true, timer=0, cursor=0, due=0, serial=0, musicLanes, fxLanes;
  const live=new Set(), stamps=Object.create(null);
  const hz=n=>440*Math.pow(2,(n-69)/12);
  const blocked=()=>manual||blurred||hidden||!!(d&&d.hidden);
  const clock=()=>ctx.currentTime;
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  function instruments(){
    const bank=Object.create(null);
    let seed=35291;
    const noise=()=>((seed=Math.imul(1664525,seed)+1013904223|0) / 2147483648);
    function sample(name,root,secs,fill){
      bank[name]=()=>{
        seed=35291+root;
        const s=new Float32Array(Math.round(secs*rate));
        fill(s);
        let peak=.0001;
        for(let i=0;i<s.length;i++)peak=Math.max(peak,Math.abs(s[i]));
        for(let i=0;i<s.length;i++)s[i]*=Math.min(1,i/38,(s.length-i-1)/570)/peak;
        return {pcm:s,root};
      };
    }
    // Damped resonators keep the cost at first touch independent of the song length.
    function instrument(name,root,duration,attack,partials,pluck){
      sample(name,root,duration,s=>{
        for(const [mul,weight,decay] of partials){
          const omega=hz(root)*mul*tau/rate, r=Math.exp(-1/(decay*rate));
          let prev=0,y=weight*Math.sin(omega)*r;
          const m=2*Math.cos(omega)*r,n=r*r;
          for(let i=0;i<s.length;i++){
            s[i]+=y;
            const next=m*y-n*prev;prev=y;y=next;
          }
        }
        let low=0,hit=pluck;
        for(let i=0;i<s.length;i++){
          low+=.29*(noise()-low);hit*=.9976;
          s[i]=(s[i]+low*hit)*Math.min(1,i/(attack*rate));
        }
        // Diffuse early reflections, printed into each voice instead of a live reverb.
        if(name!=='bass'){
          let echo=0;
          for(let i=2919;i<s.length;i++){
            echo+=.24*(.126*s[i-1263]-.092*s[i-1937]+.091*s[i-2919]-echo);
            s[i]+=echo;
          }
        }
      });
    }
    instrument('gut',61,1.74,.004,[[1,1,.36],[2.001,.56,.21],[3.003,.23,.11],
      [4.01,.08,.07],[5.013,.14,.062],[7.021,.055,.04],[.69,.22,.024]],.29);
    instrument('bass',45,1.96,.011,[[1,1,.45],[2.002,.65,.35],[3.003,.27,.15],
      [3.999,.07,.13],[5.02,.08,.048]],.12);
    instrument('felt',69,2.7,.012,[[1,.67,.68],[1.0024,.43,.53],[2.004,.29,.32],
      [3.003,.08,.14],[4.012,.042,.08],[6.018,.018,.046]],.035);
    instrument('bell',77,1.65,.0035,[[1,1,.35],[2,.24,.21],[3.97,.18,.095],
      [2.76,.075,.039],[5.23,.05,.074],[7.97,.028,.04]],.08);
    sample('cotton',60,.29,s=>{
      let a=0,b=0;
      for(let i=0;i<s.length;i++){
        const u=i/s.length;
        const n=noise();a+=(.24+.39*u)*(n-a);b+=.16*(a-b);
        const swell=Math.max(0,1-Math.abs(u-.38)*2.7), edge=Math.max(0,1-Math.abs(u-.78)*6);
        s[i]=(a-b)*(swell*swell+.65*edge)+.045*edge*Math.sin(i*221*tau/rate);
      }
    });
    sample('tap',60,.112,s=>{
      let p=0;
      for(let i=0;i<s.length;i++){
        const t=i/rate;p+=tau*(174+349*Math.exp(-t*85))/rate;
        s[i]=Math.sin(p)*Math.exp(-t*44)+noise()*.24*Math.exp(-t*480);
      }
    });
    sample('mew',60,.51,s=>{
      let p=0;
      for(let i=0;i<s.length;i++){
        const u=i/s.length, open=Math.sin(u*Math.PI);
        const f=387+257*Math.sin(Math.pow(u,.66)*Math.PI)+10*Math.sin(5*tau*u);
        p+=tau*f/rate;
        const env=Math.pow(open,.84)*(.9+.075*Math.cos(9*tau*u));
        s[i]=env*((.71+.28*u)*Math.sin(p)+(.15+.57*open)*Math.sin(2*p)
          +.19*(1-u)*Math.sin(3*p)+.08*Math.sin(4*p)+.026*noise());
      }
    });
    return bank;
  }
  const recipes=instruments(), prepared=Object.create(null), queue=Object.keys(recipes);
  function sampleFor(id){
    if(buffers[id])return buffers[id];
    const {pcm,root}=prepared[id]||recipes[id]();
    const buf=ctx.createBuffer(1,pcm.length,rate);
    buf.getChannelData(0).set(pcm);
    delete prepared[id];
    return (buffers[id]={buf,root});
  }
  // Prepare one small waveform per idle slice. AudioContext stays locked until touch.
  function warm(){
    if(!Audio||!queue.length||!w.setTimeout)return;
    const run=()=>{
      if(!cfg.music&&!cfg.sfx)return;
      const id=queue.shift();
      if(id&&!(buffers&&buffers[id]))prepared[id]=recipes[id]();
      warm();
    };
    if(w.requestIdleCallback)w.requestIdleCallback(run,{timeout:450});
    else w.setTimeout(run,26);
  }
  warm();
  function bus(dest,level){
    const node=ctx.createGain();node.gain.value=level;node.connect(dest);return node;
  }
  // Gain lanes, buses and sample data persist. Only one-shot sources are transient.
  function lanes(dest,count){
    return Array.from({length:count},(_,i)=>{
      let output=dest;
      if(ctx.createStereoPanner){
        output=ctx.createStereoPanner();
        output.pan.value=[-.13,.11,.04,-.05][i%4];output.connect(dest);
      }
      return {dest,node:bus(output,0),end:0};
    });
  }
  function note(dest,id,n,t,gain,len){
    if(!active||!ctx||ctx.state==='closed')return;
    const bank=sampleFor(id);
    const lane=(dest===fx?fxLanes:musicLanes).find(l=>l.end<=t);
    if(!lane)return;
    const speed=Math.pow(2,(n-bank.root)/12);
    len=Math.min(len||3,bank.buf.duration/speed);
    const src=ctx.createBufferSource(),amp=lane.node.gain;
    src.buffer=bank.buf;src.playbackRate.value=speed;
    src.connect(lane.node);
    const end=t+len;
    amp.setValueAtTime(gain,t);
    amp.setValueAtTime(gain,end-Math.min(.093,len*.33));
    amp.linearRampToValueAtTime(0,end);
    lane.end=end+.002;
    const item={src,dest};live.add(item);
    src.onended=()=>{live.delete(item);try{src.disconnect()}catch(_){}};
    src.start(t);src.stop(end+.001);
  }
  function silence(dest){
    if(!ctx)return;
    const now=clock();
    for(const item of live){
      if(dest&&item.dest!==dest)continue;
      try{item.src.stop(now+.014)}catch(_){}
      live.delete(item);
    }
    for(const l of musicLanes.concat(fxLanes)){
      if(dest&&dest!==l.dest)continue;
      l.end=now+.016;
      l.node.gain.cancelScheduledValues(now);
      l.node.gain.setTargetAtTime(0,now,.004);
    }
    if(!dest||dest===music){
      clearTimeout(timer);timer=0;due=0;
    }
    if(!dest||dest===fx)for(const key in stamps)delete stamps[key];
  }
  // Chords are bass, alternate bass and four fingerings. Slots are swung eighths.
  const chords={
    C:[48,43,55,59,62,64], A:[45,40,55,60,64,71], D:[50,45,57,60,64,65],
    G:[43,50,53,59,62,64], E:[40,47,55,59,62,67], F:[41,48,57,60,64,67],
    V:[40,43,55,60,62,64], M:[41,48,56,60,62,65], T:[45,52,55,61,64,69],
    S:[43,50,55,60,62,65], H:[48,43,57,60,62,64]
  };
  const score=[
    ['C','..G.E.D.'],['A','C...E.G.'],['D','A..GE.F.'],['G','D.......'],
    ['E','..B.G.E.'],['A','c..B..G.'],['F','A...G.E.'],['S','D.....E.'],
    ['H','G...E.D.'],['V','C....GE.'],['F','A..c..G.'],['M','F...D...'],
    ['E','G...B..c'],['T','B..A..E.'],['D','F.E.D.C.'],['G','..D.....'],
    ['F','c..A.G..'],['G','B...A.G.'],['E','E..G..B.'],['A','c.......'],
    ['F','..G.A.c.'],['E','d..B..G.'],['D','A...F.E.'],['G','D....GB.'],
    ['A','c...B.G.'],['E','E...G...'],['F','A..G..E.'],['V','G.....E.'],
    ['D','F..E..D.'],['G','B...G.D.'],['C','E..G..D.'],['H','C.......']
  ];
  const pitches={C:60,D:62,E:64,F:65,G:67,A:69,B:71,c:72,d:74};
  const beat=60/82;
  function step(index,t){
    const slot=index%8, bar=Math.floor(index/8), cycle=Math.floor(bar/score.length);
    const [key,phrase]=score[bar%score.length], ch=chords[key];
    const micro=Math.sin(index*9.8)*.004;
    const play=(id,n,a,d,lag)=>note(music,id,n,Math.max(clock()+.002,t+(lag||0)+micro),a,d);
    const sparse=!menu, cadence=bar%8===7;
    if(slot===0)play('bass',ch[0],.127,beat*1.95);
    if(slot===5&&!cadence&&(menu||bar%3===0))play('bass',ch[1],.082,beat*1.32);
    if(slot===0||slot===3||(slot===6&&!cadence&&(!sparse||bar%2===1))){
      const k=(bar+cycle)%4;
      if(slot===0){
        play('gut',ch[2],.093,1.18,.012);
        play('gut',ch[3],.069,.91,.039);
      }else if(slot===3){
        play('gut',ch[k%2?5:4],.087,1.12);
        if(!sparse&&k!==2)play('gut',ch[3],.064,.65,.024);
      }else play('gut',ch[k<2?3:2],.071,.71);
    }
    const lead=pitches[phrase[slot]];
    if(lead&&(!sparse||slot===0||slot===4||bar%4===3||bar%4===1&&slot===2)){
      const high=(bar%8===6&&slot===0)||(cycle%2&&bar%8===2&&slot===0);
      play('felt',lead,slot===0 ? .117 : .096,slot===0?1.79:1.37,.009);
      if(high)play('bell',lead+12,.034,1.12,.035);
    }
    if(menu&&(slot===2||slot===6)&&!cadence){
      play('cotton',slot===2?63:68,slot===2 ? .014 : .020,.18,.014);
      if(bar%4===1&&slot===2)play('gut',ch[4]+12,.033,.4,.019);
    }
    if(menu&&slot===7&&bar%4===2)play('tap',47,.021,.13);
  }
  function pump(){
    timer=0;
    if(!active||!cfg.music||ctx.state==='closed')return;
    if(ctx.state==='running'||!ctx.state){
      const now=clock();
      if(!due||due<now-.07)due=now+.025;
      while(due<now+.22){
        const odd=cursor%2;
        step(cursor++,Math.max(due,now+.003));
        due+=beat*(odd ? .445 : .555);
      }
      timer=setTimeout(pump,clamp(Math.round((due-now-.16)*1000),65,370));
    }
  }
  const gap={tap:.05,flip:.072,pair:.045,combo:.12,cat:.51,wrong:.22,undo:.075,hint:.16,
    coin:.055,clear:.45,star:.075,unlock:.38,open:.12,pick:.045};
  function play(name,value){
    if(!ready||!active||!cfg.sfx||blocked()||!Object.prototype.hasOwnProperty.call(gap,name))return;
    const now=clock();
    if(stamps[name]!==undefined&&now-stamps[name]<gap[name])return;
    stamps[name]=now;
    const n=clamp(Math.floor(+value||1),1,8)-1;
    const hit=(id,key,g,dur,wait)=>note(fx,id,key,now+.018+(wait||0),g,dur);
    const run=(id,ns,dt,gain,len,start)=>ns.forEach((key,i)=>hit(id,key,gain*(1-.055*i),len,(start||0)+i*dt));
    const tones=[72,76,79,81,84,86,88,91];
    switch(name){
      case 'tap': hit('tap',62,.124,.13);break;
      case 'pick':hit('tap',69,.106,.09);hit('gut',71,.112,.14,.009);break;
      case 'flip':hit('cotton',58+(serial++%3),.143,.32);hit('tap',51,.084,.12,.157);break;
      case 'pair':hit('gut',tones[n]-12,.13,.33);hit('bell',tones[n],.129,.57,.039);break;
      case 'combo':run('bell',n>=3?[72,76,79,84,88]:[72,76,79,84],.067,.116,.54);break;
      case 'cat':hit('mew',58+serial++%3,.089,.6);break;
      case 'wrong':hit('tap',54,.114,.14);run('gut',[57,52],.095,.117,.14);break;
      case 'undo':hit('cotton',67,.127,.2);run('felt',[76,72],.065,.117,.26);break;
      case 'hint':run('bell',[76,81],.13,.099,.59);break;
      case 'coin':run('bell',[83,88],.062,.104,.34);break;
      case 'clear':
        run('gut',[55,60,64,67],.027,.116,.95);
        run('felt',[72,76,79,81,84],.126,.155,1.14);
        hit('bell',84,.096,.96,.508);break;
      case 'star':hit('bell',[76,79,84][Math.min(2,n)],.132,.79);break;
      case 'unlock':
        run('felt',[65,69,72,76,74,79],.098,.143,.95);
        run('bell',[79,84,88],.11,.112,.79,.43);break;
      case 'open':run('gut',[64,67,72],.064,.131,.43);break;
    }
  }
  const quietly=p=>{if(p&&typeof p.catch==='function')p.catch(()=>{})};
  function sync(){
    if(!ctx||!ready||ctx.state==='closed')return;
    const on=!blocked()&&(cfg.music||cfg.sfx);
    if(!on){
      if(active){
        active=false;
        silence();
        out.gain.cancelScheduledValues(clock());out.gain.setTargetAtTime(0,clock(),.004);
      }
      if(ctx.state==='running')try{
        const pending=ctx.suspend();
        if(pending&&pending.then)quietly(pending.then(()=>{if(active&&!blocked())sync()}));
      }catch(_){}
      return;
    }
    if(!active){
      active=true;
      out.gain.cancelScheduledValues(clock());out.gain.setTargetAtTime(.89,clock(),.016);
    }
    if(ctx.state==='suspended'||ctx.state==='interrupted'){
      try{quietly(ctx.resume())}catch(_){}
    }
    if(cfg.music&&!timer)pump();
  }
  function unlock(){
    if(!Audio||blocked())return false;
    if(!ctx||ctx.state==='closed'){
      try{
        ctx=new Audio();
        if(ctx.state==='suspended'||ctx.state==='interrupted')quietly(ctx.resume());
        out=bus(ctx.destination,0);music=bus(out,menu ? .73 : .58);fx=bus(out,.93);
        musicLanes=lanes(music,10);fxLanes=lanes(fx,15);
        buffers=Object.create(null);
        ctx.onstatechange=()=>{
          if(!ctx)return;
          if(ctx.state==='running'&&ready)sync();
          if(ctx.state==='closed'){active=ready=false;clearTimeout(timer);timer=due=0;live.clear()}
        };
        ready=true;
      }catch(_){
        if(ctx&&ctx.close)try{quietly(ctx.close())}catch(__){}
        ready=false;ctx=null;return false;
      }
    }
    sync();
    return true;
  }
  function set(prefs){
    if(!prefs)return;
    const wasMusic=cfg.music,wasFx=cfg.sfx;
    if(typeof prefs.music==='boolean')cfg.music=prefs.music;
    if(typeof prefs.sfx==='boolean')cfg.sfx=prefs.sfx;
    if(ctx&&ready){
      if(wasMusic&&!cfg.music)silence(music);
      if(wasFx&&!cfg.sfx)silence(fx);
      sync();
    }
  }
  function scene(name){
    menu=name!=='play';
    if(ctx&&ready)music.gain.setTargetAtTime(menu ? .73 : .58,clock(),.26);
  }
  function pause(value){manual=!!value;sync()}
  function event(target,key,fn){if(target&&target.addEventListener)target.addEventListener(key,fn,{passive:true})}
  event(w,'blur',()=>{blurred=true;sync()});
  event(w,'focus',()=>{blurred=false;sync()});
  event(w,'pagehide',()=>{hidden=true;sync()});
  event(w,'pageshow',()=>{hidden=false;blurred=false;sync()});
  event(d,'visibilitychange',()=>{if(!d.hidden&&(!d.hasFocus||d.hasFocus()))blurred=false;sync()});
  // A fresh gesture can resume WebViews where OS audio interruptions block autofocus.
  const gesture=()=>{if(manual||hidden||d&&d.hidden)return;blurred=false;if(!ready||!active||ctx.state!=='running')unlock()};
  event(w,'pointerdown',gesture);event(w,'touchend',gesture);event(w,'keydown',gesture);
  w.CozyAudio=Object.freeze({unlock,set,pause,scene,play});
})(window);
