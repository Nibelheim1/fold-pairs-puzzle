// 检查所有关卡和每一局可到达的状态，包括偏离推荐路线的分支。
// 仅用 Node.js 标准库。算法按二维折线计算目标格，与游戏中预计算的弧表独立。
'use strict';
const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm'),path=require('path');
const io=vm.createContext({window:{}});
for(const name of ['engine','levels'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/'+name+'.js'),'utf8'),io);
const {Puzzle:P,LEVELS,DAILY}=io.window, E='0'.repeat(16),ix=Array.from({length:16},(_,i)=>i);
const sum=L=>L.reduce((x,y)=>x+y,0);
const key=s=>[s.g,s.under,s.pin,+s.swap,s.holes.join(','),s.locks.join(',')].join('|');
function reference(s,d){
  if(d==='S'){
    if(s.pin<0||!s.swap)return null;
    let i=ix.find(i=>s.g[i]==='1'&&i!==s.pin);
    if(i==null||s.locks.includes(i))return null;
    return {...s,pin:i,swap:false};
  }
  const wide=d===d.toLowerCase(),upper=d.toUpperCase(),forward=upper==='L'||upper==='U',xAxis=upper==='L'||upper==='R';
  const cut=wide?2:forward?1:3;
  let stacks=ix.map(i=>(s.under[i]+s.g[i]).replace(/0/g,'').split(''));
  const r={...s,locks:s.locks.slice()},moves=[];
  for(let i of ix){
    let u=xAxis?i%4:Math.floor(i/4);
    if(s.g[i]==='0'||((u<cut)!==forward))continue;
    let v=cut*2-1-u;
    let j=i+(v-u)*(xAxis?1:4);
    if(i===s.pin||s.locks.includes(i)||s.holes.includes(j))return null;
    if(s.g[j]!=='0'&&s.g[i]!==s.g[j])return null;
    moves.push([i,j]);
  }
  if(!moves.length)return null;
  for(let [i,j] of moves){
    let a=stacks[i].pop();
    if(stacks[j].length){
      if(r.pin===j){r.pin=-1;r.swap=false}
      r.locks=r.locks.filter(k=>k!==j);
      assert.equal(stacks[j].pop(),a);
    }else stacks[j].push(a);
  }
  r.g=stacks.map(z=>z.pop()||'0').join('');
  r.under=stacks.map(z=>z.pop()||'0').join('');
  return r;
}
function canonical(s) {
  let values=[];
  for(let dx of [0,1])for(let dy of [0,1])for(let transpose of [0,1]){
    let pattern=new Map([['0','0']]),v='';
    for(let board of [s.g,s.under])for(let i of ix){
      let x=i%4,y=Math.floor(i/4);if(dx)x=3-x;if(dy)y=3-y;
      let t=board[transpose?4*x+y:4*y+x];
      if(!pattern.has(t))pattern.set(t,String(pattern.size));
      v+=pattern.get(t);
    }
    values.push(v);
  }return values.sort()[0];
}
function inventory(s) {
  assert.match(s.g,/^[0-6]{16}$/);assert.match(s.under,/^[0-6]{16}$/);
  for(let i of ix){
    if(s.under[i]!=='0'){assert.notEqual(s.g[i],'0');assert.notEqual(s.g[i],s.under[i])}
    if(s.locks.includes(i))assert.notEqual(s.g[i],'0');
    if(s.holes.includes(i))assert.equal(s.g[i],'0');
  }
  if(s.pin>=0){assert.equal(s.g[s.pin],'1');assert.ok(!s.locks.includes(s.pin));assert.ok(!s.under.includes('1'));}
  if(s.swap)assert.ok(s.pin>=0);
  let counts=ix.slice(0,7).map(()=>0);
  for(let glyph of s.g+s.under)counts[+glyph]++;
  for(let n of counts.slice(1))assert.ok(n===0||n===2);
  assert.equal(P.left(s),(32-counts[0])/2)
}
function examine(base){
 const s=P.start(base), vertices=[s],index=new Map([[key(s),0]]),parents=[[]],edges=[],cost=[];
 let finish=-1, count=0,extras=0,hiddenLocks=new Set(s.locks),hiddenHoles=new Set(s.holes),allLocks=0,allHoles=0;
 for(let i=0;i<vertices.length;i++){
   const v=vertices[i]; inventory(v); edges.push({});
   if(P.clear(v)){assert.equal(v.g,E);assert.equal(v.under,E);assert.equal(finish,-1);finish=i}
   const keyV=key(v);
   for(let d of 'LRUDlrudS'){
     const z=reference(v,d), r=P.step(v,d);
     assert.equal(r.ok,!!z); assert.equal(!!r.bad,!z);
     assert.equal(key(v),keyV);
     if(z){
       assert.equal(key(z),key(r.next)); assert.equal(r.hits,P.left(v)-P.left(r.next));
       assert.equal(r.hits,r.moves.filter(m=>m.match).length);
       if(d==='S') assert.equal(r.moves.length,0);
       for(let m of r.moves) {
         assert.equal(m.match,v.g[m.i]===v.g[m.j]);
         assert.equal(m.fromUnder,v.under[m.i]!=='0');
         assert.equal(m.toUnder,m.match&&v.under[m.j]!=='0');
         assert.ok(!m.e);
       }
       let k=key(z);
       if(!index.has(k)){index.set(k,vertices.length);vertices.push(z);parents.push([])}
       edges[i][d]=index.get(k);parents[index.get(k)].push(i);count++;
     }else{
       assert.equal(key(r.next),keyV);
       if(d!=='S'){
        // 某种限制确实改变可达分支，另计单个标记单独起作用的情况。
        if(v.holes.length&&reference({...v,holes:[]},d)){allHoles++;for(let h of v.holes)if(reference({...v,holes:v.holes.filter(x=>x!==h)},d))hiddenHoles.delete(h)}
        if(v.locks.length&&reference({...v,locks:[]},d)){allLocks++;for(let h of v.locks)if(reference({...v,locks:v.locks.filter(x=>x!==h)},d))hiddenLocks.delete(h)}
       }
     }
   }
 }
 assert.ok(finish>=0);
 // 从空床反向广搜，校验所有状态的最短答案或无解判定。
 const reverse=[finish];cost[finish]=0;
 for(let p of reverse)for(let who of parents[p])if(cost[who]===undefined){cost[who]=cost[p]+1;reverse.push(who)}
 assert.equal(cost[0],base.par);
 for(let i=0;i<vertices.length;i++){
   let route=P.solve(vertices[i]);
   if(cost[i]===undefined){assert.equal(route,null);continue}
   assert.equal(route.length,cost[i]);let point=i;
   for(let d of route){
     point=edges[point][d];assert.notEqual(point,undefined)
   }
   assert.equal(point,finish);
 }
 let point=0;
 for(let d of base.path){point=edges[point][d];assert.notEqual(point,undefined)}
 assert.equal(point,finish);
 assert.equal(base.par,base.path.length);assert.equal(P.solve(s),base.path);
 assert.equal(hiddenLocks.size,0,'装饰性衣夹');assert.equal(hiddenHoles.size,0,'装饰性破洞');
 let needsSwap=false,lateSwap=false;
 if(base.swap){
   needsSwap=P.solve({...s,swap:false})===null;
   lateSwap=P.solve(P.step(s,'S').next)===null;
   assert.ok(needsSwap);
 }
 return {id:base.id,chapter:base.chapter,tier:base.tier,par:base.par,states:vertices.length,edges:count,back:reverse.length,dead:vertices.length-reverse.length,hasH:s.holes.length>0,hasK:s.locks.length>0,hiddenHoles:[...hiddenHoles],hiddenLocks:[...hiddenLocks],allHoles,allLocks,needsSwap,lateSwap};
}
let keys=new Set();
const inspect=arr=>arr.map((q,i)=>{
 assert.equal(i+1,q.id);let k=canonical(q);assert.ok(!keys.has(k));keys.add(k);
 return examine(q)
});
function report(rows){
 let col=k=>rows.map(r=>r[k]),n=x=>rows.filter(x).length;
 return {puzzles:rows.length,steps:[Math.min(...col('par')),Math.max(...col('par'))],avg:+(sum(col('par'))/rows.length).toFixed(2),
 states:sum(col('states')),largest:Math.max(...col('states')),actionsTested:sum(col('states'))*9,legal:sum(col('edges')),dead:sum(col('dead')),swap:n(t=>t.needsSwap),timed:n(t=>t.lateSwap),
 irrelevantH:n(t=>t.hasH&&!t.allHoles),irrelevantK:n(t=>t.hasK&&!t.allLocks),hiddenH:n(t=>t.hiddenHoles.length),hiddenK:n(t=>t.hiddenLocks.length)}
}
assert.equal(new Set(LEVELS.map(l=>l.path)).size,192);
assert.equal(LEVELS.length,192);assert.equal(DAILY.length,365);
const a=inspect(LEVELS),b=inspect(DAILY);
for(let i=0;i<8;i++)assert.equal(a.filter(t=>t.chapter===i+1).length,24);
assert.deepEqual([1,2,3].map(tier=>b.filter(t=>t.tier===tier).length),[120,120,125]);
console.log(JSON.stringify({story:report(a),challenge:report(b),chapters:[1,2,3,4,5,6,7,8].map(c=>report(a.filter(t=>t.chapter===c))),tiers:[1,2,3].map(r=>report(b.filter(t=>t.tier===r)))},null,2));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify({a,b}))
