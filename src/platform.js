/* 一折成双 · TapTap H5 宿主桥。依赖 TapTap 容器内置的 window.tap。 */
(function (w) {
  'use strict';
  const doc = w.document;
  const tap = w.tap;
  const inTap = !!tap && ['login', 'createRewardedVideoAd', 'getCloudSaveManager'].some(key => typeof tap[key] === 'function');
  const profile = w.PAIR_PUBLISHER || {};
  const KEY = 'pair.tuanzi.';
  const GAME_KEYS = [KEY+'v1',KEY+'safe.v1'];
  const CONSENT = KEY+'consent.1', AGE = KEY+'tapstart', UPLOAD = KEY+'cloudAt';
  const boot = Date.now();
  const storage = {
    get(key){try {return w.localStorage.getItem(key);} catch(_){return null;}},
    put(key, value){try {w.localStorage.setItem(key, String(value));return true;} catch(_){return false;}},
    remove(key){try {w.localStorage.removeItem(key);return true;} catch(_){return false;}}
  };
  const has = (o,key) => !!o && typeof o[key] === 'function';
  const safe = f => {try {return f();} catch(_){return undefined;}};
  const choice = inTap ? storage.get(CONSENT) : 'local';
  let enabled = !inTap || choice === 'yes', dead = false;
  let adStart = inTap && enabled ? Number(storage.get(AGE)) : 0;
  function startClock(){
    if(!inTap || !enabled) return;
    if(!adStart || adStart < 0 || adStart > Date.now()) {
      adStart = boot;
      storage.put(AGE,adStart);
    }
  }
  startClock();

  const cleanup = [], consumers = {life:new Set(), cloud:new Set(), consent:new Set()};
  function emit(kind,value){
    consumers[kind].forEach(fn => safe(()=>fn(value)));
  }
  function subscribe(kind,fn,current){
    if(dead || typeof fn !== 'function') return ()=>{};
    consumers[kind].add(fn);
    if(current!==undefined) safe(()=>fn(current));
    return ()=>consumers[kind].delete(fn);
  }
  function listen(target,type,fn){
    if(has(target,'addEventListener')){
      target.addEventListener(type,fn);
      cleanup.push(()=>target.removeEventListener(type,fn));
    }
  }
  function hook(target,type,fn,bag){
    if(has(target,'on'+type)){
      target['on'+type](fn);
      if(has(target,'off'+type)) bag.push(()=>target['off'+type](fn));
    }
  }
  function drain(bag){while(bag.length)safe(bag.pop());}
  let tapHidden=false, pageHidden=false, adActive=false, privacyNode=null;
  let cloudLife=()=>{};
  let paused=!!(doc && doc.hidden);
  const behind = ()=>tapHidden || pageHidden || !!(doc && doc.hidden);
  function life(){
    cloudLife();
    const next=!!(behind()||adActive||privacyNode);
    if(next!==paused){paused=next;emit('life',paused);}
    if(behind() && flight && flight.phase==='loading') stopAd(flight,'cancelled');
  }
  let flight=null, unit=null, loaded=false, unconfirmed=false, lastClose=0;
  const adHandlers=[];
  listen(doc,'visibilitychange',life);
  listen(w,'pagehide',()=>{pageHidden=true;life();});
  listen(w,'pageshow',()=>{pageHidden=false;life();});
  if(has(tap,'onShow') && has(tap,'onHide')){
    safe(()=>hook(tap,'Show',()=>{tapHidden=false;life();},cleanup));
    safe(()=>hook(tap,'Hide',()=>{tapHidden=true;life();},cleanup));
  }

  // 激励广告只响应主动操作。首次 60 秒与游戏侧首关限制同时生效。
  function supportsAd(){
    return !dead && enabled && inTap && has(tap,'createRewardedVideoAd') &&
      Date.now()-adStart>=60000 && !unconfirmed;
  }
  function errorKind(error){
    const code=Number(error && (error.errCode!=null ? error.errCode : error.errno));
    if(code===1004 || code===2002)return 'empty';
    if(code===2004 || code===2005)return 'busy';
    return [100,1002,1005,1006,1007,1008,1009].includes(code)?'unavailable':'error';
  }
  function stopAd(tx,result){
    if(!tx || tx!==flight)return;
    clearTimeout(tx.clock);
    clearTimeout(tx.preload);
    if(tx.phase==='showing'){
      lastClose=Date.now();
      // 若宿主未回传关闭事件，禁止下一次展示误领上一次的奖励。
      if(result==='timeout')unconfirmed=true;
    }
    flight=null;adActive=false;
    life();
    tx.resolve(result);
  }
  function timed(tx,ms){
    clearTimeout(tx.clock);
    tx.clock=setTimeout(()=>stopAd(tx,'timeout'),ms);
  }
  function showAd(tx) {
    if(tx!==flight || tx.phase!=='loading')return;
    if(dead || !enabled || behind() || privacyNode){stopAd(tx,'cancelled');return;}
    clearTimeout(tx.preload);
    tx.phase='showing';
    loaded=false;
    // 只有关闭回调可发放奖励，展示 Promise 完成不代表看完。
    timed(tx,180000);
    try {
      const result=unit.show();
      if(result && typeof result.then==='function') {
        result.then(()=>{},err=>{if(tx===flight)stopAd(tx,errorKind(err));});
      }
    } catch(err){stopAd(tx,errorKind(err));}
  }
  function disposeAd(){
    drain(adHandlers);
    const old=unit;
    unit=null;loaded=false;
    if(has(old,'destroy'))safe(()=>old.destroy());
  }
  function setupAd(){
    if(unit)return;
    const u=tap.createRewardedVideoAd({orientation:'portrait'});
    if(!has(u,'show')||!has(u,'onClose'))throw new Error('unsupported');
    unit=u;
    hook(u,'Close',res=>{
      if(u!==unit)return;
      unconfirmed=false;
      if(flight && flight.phase==='showing'){
        const completed=!!res && res.isEnded===true && enabled && !dead;
        stopAd(flight,completed?'rewarded':'cancelled');
      }
    },adHandlers);
    hook(u,'Error',err=>{
      if(u!==unit)return;
      loaded=false;
      if(flight)stopAd(flight,errorKind(err));
    },adHandlers);
    hook(u,'Load',()=>{
      if(u!==unit)return;
      loaded=true;
      if(flight && flight.phase==='loading')showAd(flight);
    },adHandlers);
  }
  function loadAd(tx){
    if(tx!==flight || tx.phase!=='loading')return;
    if(loaded || !has(unit,'load')){showAd(tx);return;}
    try {
      const p=unit.load();
      if(p && typeof p.then==='function'){
        p.then(()=>showAd(tx),err=>{
          if(tx===flight && tx.phase==='loading')stopAd(tx,errorKind(err));
        });
      }
    }catch(err){if(tx.phase==='loading')stopAd(tx,errorKind(err));}
  }
  function reward() {
    if(flight || Date.now()-lastClose<800)return Promise.resolve('busy');
    if(!supportsAd() || behind() || privacyNode)return Promise.resolve('unavailable');
    return new Promise(resolve=>{
      const tx=flight={resolve,phase:'loading',clock:null,preload:null};
      adActive=true;life();timed(tx,12000);
      const fresh=!unit;
      try {setupAd();} catch(err){disposeAd();stopAd(tx,errorKind(err));return;}
      if(tx!==flight || tx.phase!=='loading')return;
      if(loaded || !has(unit,'load'))showAd(tx);
      else if(fresh && has(unit,'onLoad')){
        // H5 单例创建后自动请求。留出回调窗口，旧容器无回调时再显式 load 一次。
        tx.preload=setTimeout(()=>loadAd(tx),1800);
      }else loadAd(tx);
    });
  }

  // 单游戏单档，读取失败、授权变更或远端版本变化都阻止覆盖。
  const SLOT='pair_tuanzi_v1';
  const readyCloud=()=>!dead && enabled && inTap && has(tap,'getCloudSaveManager') && has(tap,'getFileSystemManager');
  let rev=0, locked=false, seen=undefined, timer=null, pending=null, nextTime=0, fileSerial=0;
  let expired=-1, validating=false, submitted=false, releaseLater=false, resumeAuth=null;
  let away=false, foregroundId=0, adHideTimer=null, overlayHide=false;
  // 宿主异步删除临时文件，下一次传输不能复用旧路径。
  const transferPath=io=>io.base+'/pair_'+boot.toString(36)+'_'+(++fileSerial)+'.json';
  function invalidate(){
    ++rev; seen=undefined; pending=null; clearTimeout(timer);timer=null;
    releaseLater=false;
    if(resumeAuth)resumeAuth();
  }
  function releaseCloud(){
    if(locked || pending)releaseLater=true;
    else invalidate();
  }
  function expireCloud(){
    if(expired===rev)return;
    expired=rev;invalidate();emit('cloud','expired');
  }
  // 原生广告浮层有时仅触发 tap.onHide。真正的页面隐藏始终撤销本次选择。
  // 已交给宿主的提交不可取消，等待真实结果，禁止沿用该次授权继续写入。
  cloudLife=()=>{
    clearTimeout(adHideTimer);adHideTimer=null;
    if(!behind()){
      away=false;overlayHide=false;
      if(resumeAuth)resumeAuth();
      return;
    }
    if(away || dead)return;
    if(!pageHidden && !(doc && doc.hidden)){
      if(flight && flight.phase==='showing'){overlayHide=true;return;}
      const wait=lastClose+800-Date.now();
      if(overlayHide && wait>0){adHideTimer=setTimeout(cloudLife,wait);return;}
    }
    away=true;foregroundId++;
    if(submitted){
      seen=undefined;releaseLater=true;
      if(pending){pending=null;clearTimeout(timer);timer=null;emit('cloud','expired');}
    }else if(seen!==undefined || pending || validating)expireCloud();
  };
  // 登录弹层可先成功、后恢复前台。等页面可见再读取当前账号的档案列表。
  function awaitForeground(v){
    if(!behind())return Promise.resolve();
    return new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>{resumeAuth=null;reject(new Error('background'));},13000);
      resumeAuth=()=>{
        clearTimeout(timeout);resumeAuth=null;
        if(v!==rev || dead)reject(new Error('cancelled'));else resolve();
      };
    });
  }
  function call(obj,name,params,timeout=13000){
    return new Promise((resolve,reject)=>{
      let done=false;
      const finish=(ok,result)=>{
        if(done)return;
        done=true;clearTimeout(id);(ok?resolve:reject)(result);
      };
      const onOK=res=>finish(true,res),onError=e=>finish(false,e);
      const id=setTimeout(()=>onError(new Error('timeout')),timeout);
      try {
        const p=obj[name](Object.assign({},params,{success:onOK,fail:onError}));
        if(p && typeof p.then==='function') p.then(onOK,onError);
      } catch(err){onError(err);}
    });
  }
  function check(v){
    if(!readyCloud() || v!==rev)throw new Error('cancelled');
  }
  async function connect(v,writing=false){
    check(v);
    // 只在用户请求云功能时确认宿主登录。code 不写盘、不上传自有服务、不充当账号 ID。
    if(writing){
      // 不在备份时重新登录，避免用另一账号的新凭证接替读档时的会话。
      if(has(tap,'login') && has(tap,'checkSession')){
        try{await call(tap,'checkSession',{});}
        catch(err){if(v===rev)expireCloud();throw err;}
      }
    }else if(has(tap,'login')){
      const r=await call(tap,'login',{});
      if(!r || !r.code)throw new Error('login');
    }
    check(v);
    await awaitForeground(v);
    check(v);
    if(behind())throw new Error('background');
    validating=true;
    const cloud=tap.getCloudSaveManager(),fs=tap.getFileSystemManager();
    const base=(tap.env && tap.env.USER_DATA_PATH)||'tapfile://usr';
    return {cloud,fs,base:base.replace(/\/$/,'')};
  }
  async function getSlot(cloud,v){
    check(v);
    const list=await call(cloud,'getArchiveList',{});
    check(v);
    if(!list || !Array.isArray(list.saves))throw new Error('invalid list');
    const slots=list.saves.filter(s=>s && s.name===SLOT);
    if(slots.length>1 || (slots.length && (!slots[0].uuid||!slots[0].fileId)))throw new Error('ambiguous');
    return slots[0] || null;
  }
  function fingerprint(slot){return slot?JSON.stringify([slot.uuid,slot.fileId]):null;}
  function parse(text){
    if(typeof text!=='string' || text.length>2097152)throw new Error('invalid save');
    const data=JSON.parse(text,(key,v)=>{
      if(['__proto__','prototype','constructor'].includes(key))throw new Error('unsafe key');
      return v;
    });
    if(!data || Array.isArray(data) || typeof data!=='object')throw new Error('invalid save');
    return data;
  }
  function unlink(fs,path){
    if(has(fs,'unlink') && path) safe(()=>{const p=fs.unlink({filePath:path,fail:()=>{}});if(p && p.catch)p.catch(()=>{});});
  }
  async function read(){
    if(!readyCloud())return {status:'unavailable',data:null};
    if(locked || pending || behind())return {status:'busy',data:null};
    locked=true;invalidate();
    const v=rev;
    let temp,io;
    try{
      io=await connect(v);
      const slot=await getSlot(io.cloud,v);
      check(v);
      if(!slot){seen=null;return {status:'empty',data:null};}
      temp=transferPath(io);
      const res=await call(io.cloud,'getArchiveData',{archiveUUID:slot.uuid,archiveFileId:slot.fileId,targetFilePath:temp},20000);
      check(v);
      if(!res || !res.filePath)throw new Error('no download');
      const file=await call(io.fs,'readFile',{filePath:res.filePath,encoding:'utf8'});
      check(v);
      const data=parse(file.data);
      seen=fingerprint(slot);
      return {status:'ok',data};
    } catch(_){return {status:v===expired?'expired':'error',data:null};}
    finally{if(io)unlink(io.fs,temp);validating=false;locked=false;}
  }
  function delayMs(){
    const persisted=Number(storage.get(UPLOAD));
    const now=Date.now();
    if(persisted>0 && persisted<=now)nextTime=Math.max(nextTime,persisted+61500);
    if(nextTime>now+62000)nextTime=now;
    return Math.max(0,nextTime-now);
  }
  function schedule(){
    clearTimeout(timer);
    if(!pending || !readyCloud())return;
    timer=setTimeout(async ()=>{
      if(!pending || !readyCloud())return;
      if(locked || behind() || adActive){schedule();return;}
      const p=pending;pending=null;
      const result=await push(p);
      if(!dead && enabled && result!=='expired')emit('cloud',result);
    },Math.max(1000,delayMs()));
  }
  async function push(job){
    if(!readyCloud())return 'unavailable';
    if(seen===undefined)return 'conflict';
    if(locked || delayMs()>0 || behind() || adActive){
      pending=job;schedule();return 'queued';
    }
    locked=true;
    const v=rev;
    let io,temp;
    try{
      io=await connect(v,true);
      temp=transferPath(io);
      await call(io.fs,'writeFile',{filePath:temp,data:job.text,encoding:'utf8'});
      const slot=await getSlot(io.cloud,v);
      check(v);
      if(behind()){expireCloud();return 'expired';}
      if(fingerprint(slot)!==seen){invalidate();return 'conflict';}
      const args={archiveFilePath:temp,archiveMetaData:{name:SLOT,summary:'一折成双 · 关卡进度与收藏',extra:'v1'}};
      if(slot)args.archiveUUID=slot.uuid;
      const now=Date.now();
      nextTime=now+61500;storage.put(UPLOAD,now);
      submitted=true;
      const result=await call(io.cloud,slot?'updateArchive':'createArchive',args,22000);
      check(v);
      if(!result || !result.uuid || !result.fileId)throw new Error('invalid response');
      seen=fingerprint(result);
      return 'ok';
    } catch(err){
      if(v===expired)return 'expired';
      if(v===rev && seen===undefined){expireCloud();return 'expired';}
      if(v===rev && Number(err && (err.errno || err.errCode))===400001 && !job.retried){
        nextTime=Date.now()+61500;
        if(!pending)pending={text:job.text,retried:true};
        schedule();return 'queued';
      }
      if(v===rev)invalidate();
      return 'error';
    } finally{
      if(io)unlink(io.fs,temp);submitted=validating=locked=false;
      if(releaseLater && !pending)invalidate();
    }
  }
  async function write(data){
    if(!readyCloud())return 'unavailable';
    if(seen===undefined)return expired>=0 && expired+1===rev?'expired':'conflict';
    let text;
    try{text=JSON.stringify(data);parse(text);}catch(_){return 'error';}
    clearTimeout(timer);pending=null;
    return push({text,retried:false});
  }
  async function removeCloud(){
    if(!readyCloud())return 'unavailable';
    if(locked)return 'busy';
    locked=true;invalidate();const v=rev;
    try{
      const {cloud}=await connect(v);
      const slot=await getSlot(cloud,v);
      check(v);
      if(behind())return 'expired';
      if(!slot)return 'empty';
      submitted=true;
      await call(cloud,'deleteArchive',{archiveUUID:slot.uuid});
      return 'ok';
    }catch(_){return v===expired?'expired':'error';}
    finally{submitted=validating=locked=false;releaseLater=false;}
  }

  // 独立的隐私阅读页，不依赖字体、外部网站或宿主浏览器跳转。
  const policySections=[
    ['由谁提供服务', (profile.name || 'TapTap《一折成双》详情页公示的运营主体')+'提供本游戏。联系我们可通过'+(profile.contact || '该详情页公示的开发者联系渠道或 TapTap 客服反馈入口')+'。'],
    ['一、进度与本机存储','为让你续玩，游戏会在本机保存关卡、步数、当前棋局、挑战与收藏、虚拟奖励、设置和必要时间记录，直至你清除记录或系统回收空间。共用设备上的其他人可能看见本机进度。'+(inTap?'拒绝时只保留选择标记，本次游戏进度只存在内存，退出后不保留。':'浏览器试玩版只使用本机存档。')],
    ['二、可选云存档','在支持云存档的 TapTap 容器中，主动同步时通过 TapTap 小游戏登录与云存档服务读取和更新当前账号的本游戏进度。平台提供临时登录凭证，游戏不保存凭证，不要求获取昵称、头像、通讯录或精确位置。请先核对当前平台账号。云端数据保留到主动删除或按平台规则清理。'],
    ['三、可选激励视频','只有你主动选择观看时，游戏才会启用 TapTap 小游戏激励视频并展示广告。关闭后，平台可能预加载下一条素材。广告由 TapTap 平台的 Dirichlet 广告服务提供。广告服务为展示、统计与防作弊可能处理网络与设备信息、播放及关闭记录，具体以平台明示的广告服务清单与授权为准。本游戏读取加载、播放、关闭结果用于发放所示奖励，不向广告方提交你的存档。'],
    ['四、选择与删除','你可从隐私政策页调整授权。这里可清除本机记录，在支持该功能的 TapTap 环境也可单独删除本游戏云档。清除本机不会删除云档。撤回授权会停止新的同步和广告请求，已提交给平台的请求可能仍会完成。如需同时删除云档，请先删除云档再撤回。'],
    ['五、保护与联系','请勿在公开场合透露账号信息。游戏不另建账号，不接入独立分析 SDK。不满 14 周岁的儿童应由监护人阅读并同意后启用相关服务。如涉及查阅、更正、删除或投诉，请通过上方渠道联系运营主体。TapTap 账号注销请在平台账号设置中办理。'],
    ['六、变更','涉及处理范围或目的的重要变化会再次提示。'+(profile.updated?'更新日期为 '+profile.updated+'。':'当前为第 1 版。')]
  ];
  const styleText=`
  :host{position:fixed!important;display:block!important;inset:0!important;z-index:2147483647!important;pointer-events:auto!important}
  *{box-sizing:border-box}
  .veil{font:15px/1.68 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;color:#593828;position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;padding-top:max(20px,env(safe-area-inset-top));padding-bottom:max(16px,env(safe-area-inset-bottom));background:rgba(36,22,10,.53);-webkit-tap-highlight-color:transparent}
  .sheet{position:relative;display:flex;flex-direction:column;width:min(100%,410px);max-height:100%;background:#fff8e5;border:2px solid #985e37;box-shadow:0 7px 0 #804b2b,0 15px 42px #371d1c66,inset 0 0 0 5px #ffedb9;border-radius:28px;padding:17px 17px 19px;overflow:hidden}
  .sheet:focus{outline:none}
  h2,h3,p{padding:0;margin:0}
  h2{font-size:20px;letter-spacing:.04em;line-height:1.4;text-align:center;margin:2px 0 10px;color:#593828}
  h3{font-size:15px;line-height:1.5;color:#226e5e;margin:15px 0 4px}
  .body{padding:0 5px 9px;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;user-select:text;-webkit-user-select:text}
  .body:focus{outline:2px solid #a6d5b7;outline-offset:-2px;border-radius:9px}
  p{font-size:14px;text-align:left;overflow-wrap:anywhere}
  .callout{background:#fbeac1;padding:10px 12px;border-radius:14px;font-size:14px;line-height:1.6}
  .buttons{padding-top:12px;border-top:1px solid #e7c68b;display:flex;gap:11px}
  button{font:inherit;font-size:15px;font-weight:700;cursor:pointer;min-height:44px;min-width:44px;line-height:1.35;flex:1;padding:6px;border-radius:18px;background:#fff1cd;color:#633b26;border:1.5px solid #a56639;box-shadow:0 3px #aa6b3e;touch-action:manipulation}
  button:active{transform:translateY(2px);box-shadow:none}
  button:focus-visible{outline:3px solid #dfab49;outline-offset:1px}
  .good{background:#208c75;color:white;border-color:#196d57;box-shadow:0 3px #165846}
  .warn{background:#ac4731;color:white;border-color:#803119;box-shadow:0 3px #752c19}
  .minor{display:block;width:100%;margin:11px 0 4px;font-size:14px;color:#83422a;background:#fffaf0;border-color:#d3ac7b;box-shadow:0 2px #d7b17d}
  button[disabled]{opacity:.6;pointer-events:none}
  @media(max-height:450px){.sheet{padding:10px 14px 12px;border-radius:20px}h2{font-size:17px;margin:0 0 5px}.buttons{padding-top:6px}button{min-height:40px}}
  `;
  let previousFocus=null;
  function closePrivacy(){
    if(!privacyNode)return;
    privacyNode.remove();privacyNode=null;
    if(previousFocus && has(previousFocus,'focus'))safe(()=>previousFocus.focus());
    previousFocus=null;life();
  }
  function clearLocal(){
    invalidate();
    safe(()=>w.dispatchEvent(new w.Event('pair-reset')));
    let success=true;
    for(const k of GAME_KEYS.concat([AGE,UPLOAD]))if(!storage.remove(k))success=false;
    adStart=boot;
    return success;
  }
  function choose(ok){
    enabled=ok;
    storage.put(CONSENT,ok?'yes':'no');
    if(ok)startClock();
    if(!ok){
      stopAd(flight,'cancelled');disposeAd();invalidate();
      storage.remove(AGE);storage.remove(UPLOAD);adStart=0;
    }
    emit('consent',enabled);closePrivacy();
  }
  function privacy(initial=false){
    if(dead || privacyNode || adActive || !doc || !doc.body)return;
    initial=initial===true;
    function el(parent,tag,cls,text){
      const node=doc.createElement(tag);if(cls)node.className=cls;
      if(text!==undefined)node.textContent=text;
      parent.appendChild(node);return node;
    }
    previousFocus=doc.activeElement;
    privacyNode=el(doc.body,'div');
    privacyNode.id='pair-privacy';
    const mount=privacyNode.attachShadow({mode:'open'});
    el(mount,'style','',styleText);
    const veil=el(mount,'div','veil'),sheet=el(veil,'section','sheet');
    sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');
    sheet.setAttribute('aria-labelledby','pair-policy-title');sheet.tabIndex=-1;
    const title=el(sheet,'h2');title.id='pair-policy-title';
    const body=el(sheet,'div','body');body.tabIndex=0;
    const actions=el(sheet,'div','buttons');
    const action=(s,fn,cls='',parent=actions)=>{
      const btn=el(parent,'button',cls,s);btn.type='button';btn.onclick=fn;return btn;
    };
    const focus=()=>{body.scrollTop=0;safe(()=>sheet.focus({preventScroll:true}));};
    const render=(heading,msg)=>{
      title.textContent=heading;
      body.textContent=actions.textContent='';
      if(msg)el(body,'p','callout',msg);
    };
    let cancel=null;
    function confirmDelete(mode){
      const remote=mode==='cloud',withdraw=mode==='withdraw';
      const opening=foregroundId;
      render(remote?'删除云端记录？':withdraw?'撤回授权？':'清空本机记录？',
        remote?'将永久删除当前 TapTap 账号下《一折成双》的云端记录。本机记录保留，删除后不会自动恢复。':
        withdraw?'将停止使用平台服务，清空本机进度、设置并重启。原有云档保持不变。':
        '将删除这台设备上的本游戏进度、收藏、设置并重启。原有云档保持不变。');
      cancel=()=>main();
      action('取消',cancel);
      action(remote?'删除云档':withdraw?'撤回并清空':'确认清空',async ()=>{
        if(!remote){
          if(withdraw){enabled=false;storage.put(CONSENT,'no');disposeAd();}
          if(clearLocal()){
            w.location.reload();
          }else{
            render('本机存储不可用','请在系统中清除本游戏的站点数据后重新打开。');
            cancel=()=>w.location.reload();action('重新打开',cancel,'good');
          }
          return;
        }
        if(opening!==foregroundId || behind())return main('已切到后台，请重新核对当前账号再删除。');
        cancel=null;render('删除云端记录','正在联系 TapTap…');
        const r=await removeCloud();
        if(dead || !privacyNode)return;
        main(({ok:'已删除当前账号的本游戏云档。',empty:'没有找到本游戏的云档。',busy:'正在同步，请稍后再试。'})[r] || '没有确认删除成功，请检查网络和登录状态后再试。');
      },'warn');
      focus();
    }
    function main(msg){
      render('一折成双 · 隐私政策',msg || (
        !inTap?'当前为浏览器试玩。本机保存游戏进度，不会请求 TapTap 广告或云存档。':
        initial?'同意后会在本机保存进度，可按需使用云存档和激励视频。不同意也能玩，退出后不保存本次进度。下滑可阅读完整政策。':
        enabled?'已开启本机存档。云存档和看广告领奖均由你主动选择。':'已关闭存档和可选平台服务。你仍可在本次游玩中完成关卡。'));
      for(const [h,txt] of policySections){el(body,'h3','',h);el(body,'p','',txt);}
      if(!initial && enabled){
        action('清空本机记录',()=>confirmDelete('local'),'minor',body);
        if(readyCloud())action('删除本游戏云档',()=>confirmDelete('cloud'),'minor',body);
      }
      if(initial){
        cancel=()=>choose(false);action('不同意',cancel);action('同意',()=>choose(true),'good');
      }else{
        cancel=closePrivacy;
        if(inTap && enabled)action('撤回授权',()=>confirmDelete('withdraw'));
        action('返回游戏',closePrivacy,'good');
        if(inTap && !enabled)action('同意并开启',()=>choose(true));
      }
      focus();
    }
    for(const type of ['click','pointerdown','pointerup','pointermove','touchstart','touchmove','touchend','wheel']){
      veil.addEventListener(type,e=>e.stopPropagation());
    }
    veil.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(e.key==='Escape' && cancel){e.preventDefault();cancel();}
      if(e.key==='Tab'){
        const nodes=[body,...sheet.querySelectorAll('button')];const i=nodes.indexOf(mount.activeElement);
        const j=(i+(e.shiftKey?-1:1)+nodes.length)%nodes.length;
        e.preventDefault();nodes[j].focus();
      }
    });
    life();main();
  }
  function destroy(){
    if(dead)return;
    dead=true;invalidate();clearTimeout(adHideTimer);
    stopAd(flight,'cancelled');disposeAd();
    drain(cleanup);closePrivacy();
    Object.keys(consumers).forEach(key=>consumers[key].clear());
  }
  w.PairPlatform=Object.freeze({
    inTap,get canSave(){return enabled && !dead;},
    get ads(){return supportsAd();},get cloud(){return readyCloud();},
    get paused(){return paused;},get dialogOpen(){return !!privacyNode;},
    onLife:fn=>subscribe('life',fn,paused),
    onConsent:fn=>subscribe('consent',fn,enabled),
    onCloud:fn=>subscribe('cloud',fn),
    reward,read,write,releaseCloud,privacy:()=>privacy(false),destroy
  });
  if(inTap && choice!=='yes' && choice!=='no' && doc){
    if(doc.readyState==='loading') listen(doc,'DOMContentLoaded',()=>privacy(true));
    else privacy(true);
  }
})(window);
