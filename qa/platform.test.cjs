/*
 * 仅 Node 测试环境注入宿主，不打入发行包。
 * 执行 node qa/platform.test.cjs（从源码目录运行）。
 */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../src/platform.js'),'utf8');
let passed=0;
const drain=async()=>{for(let i=0;i<40;i++)await Promise.resolve();};
class Surface{
  constructor(){this.events={};this.children=[];this.attrs={};this.value='';}
  addEventListener(k,f){(this.events[k] ||= new Set()).add(f);}
  removeEventListener(k,f){this.events[k]?.delete(f);}
  dispatch(k,d={}){this.events[k]?.forEach(f=>f(d));}
  dispatchEvent(e){this.dispatch(e.type,e);}
  appendChild(child){child.parent=this;this.children.push(child);return child;}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);}
  setAttribute(k,v){this.attrs[k]=v;}
  get textContent(){return this.value+this.children.map(v=>v.textContent).join('');}
  set textContent(v){this.value=v;this.children=[];}
  attachShadow(){this.shadowRoot=new Surface();return this.shadowRoot;}
  querySelectorAll(tag){return this.children.flatMap(n=>[...(n.tag===tag?[n]:[]),...n.querySelectorAll(tag)]);}
  focus(){}
}
function kit(args={}){
  let now=1795000000000, seq=0, timers=new Map(), prefs=args.memory||new Map(),cloud=[],files=new Map();
  if(args.consent)prefs.set('pair.tuanzi.consent.1',args.consent);
  const host=new Surface(), ad=new Surface(), win=new Surface(), doc=new Surface();
  const stat={login:0,createAd:0,show:0,load:0,destroy:0,writes:0,reads:0,deletes:0,reload:0,reset:0};
  const events=(target,list)=>list.forEach(name=>{
    target['on'+name]=fn=>target.addEventListener(name,fn);
    target['off'+name]=fn=>target.removeEventListener(name,fn);
  });
  events(host,['Show','Hide']);events(ad,['Load','Close','Error']);
  ad.load=()=>{stat.load++;return args.load?args.load():Promise.resolve();};
  ad.show=()=>{stat.show++;return args.show?args.show():Promise.resolve();};
  ad.destroy=()=>stat.destroy++;
  host.createRewardedVideoAd=opts=>{
    assert.equal(opts.orientation,'portrait');assert.equal('adUnitId' in opts,false);
    stat.createAd++;return ad;
  };
  host.login=params=>{
    stat.login++;
    if(args.loginFail)return params.fail({errno:6});
    params.success({code:'ephemeral'});
  };
  host.env={USER_DATA_PATH:'tapfile://usr'};
  const io={
    writeFile:opts=>{assert.equal(opts.encoding,'utf8');files.set(opts.filePath,opts.data);opts.success({});},
    readFile:opts=>opts.success({data:files.get(opts.filePath)}),
    unlink:opts=>{files.delete(opts.filePath);}
  };
  const manager={
    getArchiveList:opts=>{
      stat.reads++;
      if(args.noList)return opts.fail({errno:400007});
      if(args.invalidList)return opts.success({});
      return opts.success({saves:cloud});
    },
    getArchiveData:opts=>{
      const obj=cloud.find(s=>s.uuid===opts.archiveUUID && s.fileId===opts.archiveFileId);
      if(!obj)return opts.fail({errno:400002});
      files.set(opts.targetFilePath,obj.text);opts.success({filePath:opts.targetFilePath});
    },
    createArchive:opts=>{
      if(args.rateLimit){args.rateLimit=false;return opts.fail({errno:400001});}
      assert(!cloud.length);
      const s={uuid:'ABC',fileId:'id'+ ++stat.writes,name:opts.archiveMetaData.name,text:files.get(opts.archiveFilePath)};
      cloud.push(s);opts.success(s);
    },
    updateArchive:opts=>{
      assert.equal(cloud[0].uuid,opts.archiveUUID);
      cloud[0].text=files.get(opts.archiveFilePath);
      cloud[0].fileId='id'+ ++stat.writes;opts.success(cloud[0]);
    },
    deleteArchive:opts=>{
      assert.equal(cloud[0].uuid,opts.archiveUUID);stat.deletes++;
      cloud.pop();opts.success({});
    }
  };
  host.getCloudSaveManager=()=>manager;
  host.getFileSystemManager=()=>io;
  doc.readyState='loading';doc.createElement=tag=>Object.assign(new Surface(),{tag});doc.body=new Surface();doc.hidden=false;
  win.document=doc;win.location={reload:()=>stat.reload++};win.Event=class{constructor(type){this.type=type;}};
  win.addEventListener('pair-reset',()=>stat.reset++);
  win.localStorage={getItem:k=>prefs.get(k)||null,setItem:(k,v)=>prefs.set(k,v),removeItem:k=>prefs.delete(k)};
  if(args.blockStorage)Object.defineProperty(win,'localStorage',{get(){throw new Error('disabled');}});
  if(!args.offline)win.tap=host;
  const time=async ms=>{
    const end=now+ms;
    while(true){
      const next=[...timers].sort((a,b)=>a[1].due-b[1].due)[0];
      if(!next || next[1].due>end)break;
      now=next[1].due;timers.delete(next[0]);next[1].fn();await drain();
    }
    now=end;await drain();
  };
  vm.runInNewContext(source,{
    window:win, Date:{now:()=>now},
    setTimeout(fn,ms){timers.set(++seq,{fn,due:now+ms});return seq;},
    clearTimeout(id){timers.delete(id);}
  });
  doc.dispatch('DOMContentLoaded');doc.readyState='complete';
  const click=async label=>{
    const btn=doc.body.children[0].shadowRoot.querySelectorAll('button').find(n=>n.textContent===label);
    assert.ok(btn,'按钮不存在 '+label);await btn.onclick();await drain();
  };
  return {p:win.PairPlatform,host,ad,doc,win,stat,prefs,click,time,timers,cloud,files,args};
}
const test=async(name,f)=>{await f();console.log('✓',name);passed++;};
(async()=>{
  await test('离线不请求广告或云服务，不发虚假奖励',async()=>{
    const {p,stat,click}=kit({offline:true});
    assert(!p.inTap && p.canSave && !p.cloud && !p.ads);assert.equal(await p.reward(),'unavailable');
    assert.equal((await p.read()).status,'unavailable');assert.equal(await p.write({}),'unavailable');
    p.privacy();assert(p.dialogOpen);await click('返回游戏');assert(!p.dialogOpen);assert.equal(stat.createAd,0);
  });
  await test('首次显示隐私，未同意和拒绝时不创建广告、不访问云档',async()=>{
    const {p,stat,click,prefs}=kit();
    assert(p.inTap && p.paused && p.dialogOpen && !p.canSave);assert.equal(prefs.size,0);
    assert.equal((await p.read()).status,'unavailable');
    await click('不同意');assert(!p.canSave&&!p.paused&&!p.ads&&!p.cloud);
    assert.equal(stat.login,0);assert.equal(stat.createAd,0);
    p.privacy();await click('同意并开启');assert(p.canSave&&p.cloud);
  });
  await test('本地存储被禁用时，存档桥不阻塞页面',async()=>{
    const {p,click}=kit({blockStorage:true});await click('不同意');assert.equal(p.paused,false);
  });
  await test('首次启动 60 秒内不可播，跨重启保存时间',async()=>{
    const {p,click,time,prefs,stat}=kit();await click('同意');
    await time(59999);assert(!p.ads);assert.equal(await p.reward(),'unavailable');assert.equal(stat.createAd,0);
    await time(1);assert(p.ads);
    const again=kit({memory:prefs});assert(!again.p.dialogOpen);await again.time(60001);assert(again.p.ads);
  });
  await test('仅完整关闭发奖，拦截重复请求、重复事件与残留监听',async()=>{
    const {p,ad,time,stat,host}=kit({consent:'yes'});await time(61000);
    const history=[];p.onLife(v=>history.push(v));let done=false;
    const z=p.reward().then(v=>{done=true;return v;});assert.equal(await p.reward(),'busy');
    ad.dispatch('Load');await drain();assert(!done && p.paused);assert.equal(stat.show,1);
    ad.dispatch('Close',{isEnded:true});ad.dispatch('Close',{isEnded:true});
    assert.equal(await z,'rewarded');assert.deepEqual(history,[false,true,false]);
    await time(900);ad.dispatch('Load');const q=p.reward();ad.dispatch('Close',{isEnded:false});
    assert.equal(await q,'cancelled');assert.equal(stat.createAd,1);
    await time(900);ad.dispatch('Load');const j=p.reward();ad.dispatch('Close',{isEnded:'true'});assert.equal(await j,'cancelled');
    p.destroy();p.destroy();
    assert.equal(stat.destroy,1);assert.equal(ad.events.Close.size,0);assert.equal(host.events.Hide.size,0);
  });
  await test('后台、广告播放、返回前台的音频状态互不覆盖',async()=>{
    const {p,ad,time,host,doc}=kit({consent:'yes'});await time(61000);
    const q=p.reward();ad.dispatch('Load');host.dispatch('Hide');ad.dispatch('Close',{isEnded:true});
    assert.equal(await q,'rewarded');assert(p.paused);
    doc.hidden=true;doc.dispatch('visibilitychange');host.dispatch('Show');assert(p.paused);
    doc.hidden=false;doc.dispatch('visibilitychange');assert(!p.paused);
    await time(900);const y=p.reward();host.dispatch('Hide');assert.equal(await y,'cancelled');host.dispatch('Show');assert(!p.paused);
  });
  await test('无填充、已关闭、频控与错误正确分类，兼容数字与字符串',async()=>{
    for(const [err,status] of [[{errno:-1,errCode:1004},'empty'],[{errCode:'1008'},'unavailable'],[{errCode:'2004'},'busy'],[{errno:-1},'error']]){
      const {p,ad,time}=kit({consent:'yes'});await time(61000);
      const z=p.reward();ad.dispatch('Error',err);assert.equal(await z,status);assert(!p.paused);
    }
  });
  await test('展示拒绝和显式 load 降级不会锁死',async()=>{
    const {p,ad,time,stat}=kit({consent:'yes',show:()=>Promise.reject({errno:'1004'})});
    await time(61000);const q=p.reward();await time(1900);assert.equal(stat.load,1);
    assert.equal(await q,'empty');assert(!p.paused);
    const next=p.reward();assert.equal(await next,'busy');
    ad.dispatch('Close',{isEnded:true});assert(!p.paused);
  });
  await test('加载超时、播放超时返回主流程，迟到的关闭事件不发给下一次',async()=>{
    const {p,ad,time}=kit({consent:'yes',load:()=>new Promise(()=>{})});await time(61000);
    const q=p.reward();await time(12001);assert.equal(await q,'timeout');assert(!p.paused);
    const z=p.reward();ad.dispatch('Load');await time(180010);assert.equal(await z,'timeout');assert(!p.paused);
    await time(1000);assert.equal(await p.reward(),'unavailable');ad.dispatch('Close',{isEnded:true});assert(p.ads);
  });
  await test('关闭游戏时解除未完成请求与计时器',async()=>{
    const {p,time,timers}=kit({consent:'yes'});await time(61000);const z=p.reward();p.destroy();
    assert.equal(await z,'cancelled');assert.equal(timers.size,0);
  });
  await test('云档先读后写，合并限流，深拷贝最新进度，清理临时文件',async()=>{
    const {p,time,cloud,files,stat}=kit({consent:'yes'});const messages=[];p.onCloud(s=>messages.push(s));
    assert.equal(await p.write({stage:8}),'conflict');assert.equal((await p.read()).status,'empty');
    assert.equal(await p.write({stage:9}),'ok');assert.equal(stat.writes,1);assert.equal(files.size,0);
    assert.equal(await p.write({stage:10}),'queued');const obj={stage:12,note:'绒球'};assert.equal(await p.write(obj),'queued');obj.stage=99;
    assert.equal((await p.read()).status,'busy','重新点击同步不能取消等待中的上传');
    await time(61000);assert.equal(stat.writes,1);await time(1000);assert.equal(stat.writes,2);
    assert.deepEqual(messages,['ok']);assert.equal(cloud.length,1);assert.equal((await p.read()).data.stage,12);
    assert(!cloud[0].text.includes('ephemeral'));assert.equal(files.size,0);
  });
  await test('两端更新冲突时不覆盖，读取异常和恶意数据阻断写入',async()=>{
    const {p,cloud,time,args}=kit({consent:'yes'});await p.read();await p.write({n:1});cloud[0].fileId='other';
    await time(63000);assert.equal(await p.write({n:2}),'conflict');assert.equal(await p.write({n:3}),'conflict');
    args.invalidList=true;assert.equal((await p.read()).status,'error');args.invalidList=false;
    cloud[0].text='{"__proto__":{"oops":true}}';assert.equal((await p.read()).status,'error');assert.equal(await p.write({}),'conflict');
    args.noList=true;assert.equal((await p.read()).status,'error');
    assert.equal((await kit({consent:'yes',loginFail:true}).p.read()).status,'error');
  });
  await test('云服务限流仅延迟重试一次，回调反映真实结果',async()=>{
    const {p,stat,time}=kit({consent:'yes',rateLimit:true});const messages=[];p.onCloud(v=>messages.push(v));
    await p.read();assert.equal(await p.write({stage:9}),'queued');await time(62000);assert.equal(stat.writes,1);
    assert.deepEqual(messages,['ok']);
  });
  await test('删除云档需二次确认，仅影响当前游戏，撤回授权清本地并通知重启',async()=>{
    const {p,prefs,click,stat,cloud}=kit({consent:'yes'});await p.read();await p.write({stage:9});
    prefs.set('pair.tuanzi.v1','mine');prefs.set('pair.tuanzi.safe.v1','backup');prefs.set('other','keep');
    p.privacy();await click('删除本游戏云档');await click('取消');assert.equal(cloud.length,1);
    await click('删除本游戏云档');await click('删除云档');assert.equal(cloud.length,0);assert.equal(prefs.get('pair.tuanzi.v1'),'mine');
    await click('撤回授权');await click('撤回并清空');
    assert.equal(prefs.has('pair.tuanzi.v1'),false);assert.equal(prefs.has('pair.tuanzi.safe.v1'),false);
    assert.equal(prefs.get('other'),'keep');assert.equal(stat.reset,1);assert.equal(stat.reload,1);assert(!p.canSave);
  });
  await test('空档和已有云档在切后台后均失效，换到另一账号不能沿用原选择',async()=>{
    for(const exists of [false,true]){
      const {p,host,doc,cloud}=kit({consent:'yes'}),b=kit({consent:'yes'}),msg=[];
      if(exists)cloud.push({name:'pair_tuanzi_v1',uuid:'A',fileId:'a',text:'{"n":5}'});
      p.onCloud(e=>msg.push(e));
      assert.equal((await p.read()).status,exists?'ok':'empty');
      host.dispatch('Hide');doc.hidden=true;doc.dispatch('visibilitychange');
      host.getCloudSaveManager=b.host.getCloudSaveManager;host.getFileSystemManager=b.host.getFileSystemManager;
      host.dispatch('Show');doc.hidden=false;doc.dispatch('visibilitychange');
      assert.deepEqual(msg,['expired']);assert.equal(await p.write({n:5}),'expired');
      assert.equal(b.cloud.length,0);
      assert.equal((await p.read()).status,'empty');assert.equal(await p.write({n:7}),'ok');
      assert.equal(JSON.parse(b.cloud[0].text).n,7);
    }
  });
  await test('已排队的更新切后台即取消，重回前台不会静默覆盖',async()=>{
    const {p,host,time,stat,cloud}=kit({consent:'yes'}),msg=[];
    p.onCloud(e=>msg.push(e));
    await p.read();await p.write({n:1});assert.equal(await p.write({n:2}),'queued');p.releaseCloud();
    host.dispatch('Hide');host.dispatch('Show');await time(80000);
    assert.equal(stat.writes,1);assert.equal(JSON.parse(cloud[0].text).n,1);
    assert.deepEqual(msg,['expired']);assert.equal((await p.read()).status,'ok');
  });
  await test('登录浮层先回成功再显示前台，读写沿用同一会话，失效后必须重读',async()=>{
    const {p,host,stat}=kit({consent:'yes'}),msg=[];
    p.onCloud(e=>msg.push(e));
    const login=host.login;
    host.login=params=>{host.dispatch('Hide');login(params);};
    host.checkSession=args=>args.success({});
    const first=p.read();await drain();assert.equal(stat.reads,0);host.dispatch('Show');
    assert.equal((await first).status,'empty');assert.equal(await p.write({n:8}),'ok');
    assert.equal(stat.login,1);assert.deepEqual(msg,[]);
    const b=kit({consent:'yes'});await b.p.read();b.host.checkSession=params=>params.fail({errno:1});
    b.p.onCloud(e=>msg.push(e));
    assert.equal(await b.p.write({n:9}),'expired');assert.equal(b.stat.writes,0);assert.deepEqual(msg,['expired']);
  });
  await test('广告浮层的短暂宿主隐藏不会取消排队上传，真实页面隐藏会取消',async()=>{
    for(const hidden of [false,true]){
      const {p,host,doc,time,ad,stat}=kit({consent:'yes'}),msg=[];p.onCloud(e=>msg.push(e));
      await time(61000);await p.read();await p.write({n:1});await p.write({n:2});p.releaseCloud();
      const video=p.reward();ad.dispatch('Load');host.dispatch('Hide');
      if(hidden){doc.hidden=true;doc.dispatch('visibilitychange');}
      await time(62000);assert.equal(stat.writes,1);
      ad.dispatch('Close',{isEnded:true});assert.equal(await video,'rewarded');host.dispatch('Show');
      if(hidden){doc.hidden=false;doc.dispatch('visibilitychange');}
      await time(1500);assert.equal(stat.writes,hidden?1:2);assert.deepEqual(msg,[hidden?'expired':'ok']);
      assert.notEqual(await p.write({n:3}),'queued');
    }
  });
  await test('云列表读取或提交前校验期间切后台，迟到回调不恢复旧授权',async()=>{
    for(const writing of [false,true]){
      const {p,host,stat}=kit({consent:'yes'}),manager=host.getCloudSaveManager(),msg=[];
      if(writing)await p.read();
      p.onCloud(e=>msg.push(e));
      let finish;manager.getArchiveList=args=>{finish=()=>args.success({saves:[]});};
      const request=writing?p.write({n:1}):p.read();await drain();
      host.dispatch('Hide');host.dispatch('Show');finish();const result=await request;
      assert.equal(writing?result:result.status,'expired');assert.deepEqual(msg,['expired']);
      assert.equal(stat.writes,0);assert.equal(await p.write({n:2}),'expired');
    }
  });
  await test('已交给宿主的提交按实际结果通知，返回后旧选择不可复用',async()=>{
    const {p,host}=kit({consent:'yes'}),manager=host.getCloudSaveManager(),msg=[];
    p.onCloud(e=>msg.push(e));await p.read();let finish;
    manager.createArchive=args=>{finish=()=>args.success({uuid:'a',fileId:'b'});};
    const request=p.write({n:1});await drain();host.dispatch('Hide');host.dispatch('Show');finish();
    assert.equal(await request,'ok');assert.deepEqual(msg,[]);assert.equal(await p.write({n:2}),'conflict');
  });
  await test('取消选择即释放授权，后台返回后不得沿用之前的删除确认',async()=>{
    const {p,host,click,stat}=kit({consent:'yes'});
    await p.read();p.releaseCloud();assert.equal(await p.write({n:1}),'conflict');
    await p.read();await p.write({n:1});p.releaseCloud();p.privacy();await click('删除本游戏云档');
    host.dispatch('Hide');host.dispatch('Show');await click('删除云档');assert.equal(stat.deletes,0);
  });
  console.log('通过 '+passed+' 组宿主接口模拟测试。测试环境没有真实广告请求或云端写入。');
})().catch(err=>{console.error(err);process.exitCode=1;});
