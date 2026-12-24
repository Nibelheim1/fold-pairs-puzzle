(function(w){
'use strict';
const P=w.PairPlatform,A=w.CozyAudio,E=w.Puzzle,L=w.LEVELS,D=w.DAILY;
const $=k=>document.getElementById(k),cv=$('game'),C=cv.getContext('2d',{alpha:false}),I={};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),pi=Math.PI,tau=2*pi,now=()=>performance.now();
const teal='#177b68',brown='#623720',cream='#fff8df',sub='#865e43',dark='#773c21',coral='#b84633',TEAL=['#6bd6ac','#32ad8d','#279978','#126a58'],GOLD=['#ffe69c','#ffbd45','#f59729','#b55f24'],SOFT=['#fffef0','#fff2d1','#f9dfaa','#ac683b'],RED=['#ffae83','#f4755a','#da5142','#9f4132'];
const titles=['阳光晒台','猫爪捣蛋','补丁花园','木夹小巷','被窝寻宝','双层阁楼','团子的秘密','晚风归家'];
const desc=['短滑一排，长滑两排','把另一只红袜送到猫爪下','让袜子绕开破洞','把同款折到衣夹上','移开上层，露出底下的袜子','衣夹和破洞藏在叠袜之间','先找红袜，再决定哪一刻换爪','把一路学会的本领都用上'];
const themes=[
 ['薄荷奶糖','#418e78','#7dc7ab','#f5e7c8','#fff6dd',0],
 ['蜜桃气泡','#c56962','#f2a797','#fbd7c2','#fff1e2',45],
 ['云朵苏打','#4778a0','#93c8e5','#d3e3ee','#f7f4dc',80],
 ['金桂糯米','#b77830','#f8bf54','#f6deab','#fff8d3',125],
 ['薰衣草田','#8269a8','#bda5d9','#e7d6ee','#fff1e7',175],
 ['青柚果园','#678342','#a3c06c','#e0e9bb','#f7f3d8',210],
 ['樱花来信','#b25e81','#df91b0','#ffe0df','#fff3df',270],
 ['蓝莓晚安','#384878','#697db1','#b9cde2','#e6e3ed',330],
 ['焦糖小熊','#9b5932','#c48a5e','#eed2af','#fff2d9',400],
 ['海盐汽水','#298797','#7acfd7','#c9f0ed','#fff4de',465],
 ['柿子红了','#ad402e','#e96640','#f7c79d','#ffedca',520],
 ['星月摇篮','#3f4567','#7680a6','#b6bcd3','#eee5dd',680]
];
// Cumulative daily rewards. No expiry or penalty for missed days.
const motifs=[
 ['心心',1,'#de604c','M0 13C-7 7 -19 -1 -14 -10C-10 -16 -3 -13 0 -7C4 -14 11 -15 14 -9C18 -1 7 7 0 13Z'],
 ['锦鲤',3,'#3184ae','M-9 0Q0 -14 15 0Q1 14 -9 0L-16 8L-16 -8ZM7 -2a2 2 0 1 0 0 .01Z'],
 ['猫团',7,'#ce7d28','M-13 -12L-5 -7Q0 -9 5 -7L13 -12L14 3Q13 13 0 13Q-13 13 -14 3ZM-5 2a1.9 1.9 0 1 0 0 .1ZM5 2a1.9 1.9 0 1 0 0 .1ZM-2 5L0 8L2 5Z'],
 ['月牙',10,'#8a72bc','M8 -13A14 14 0 1 0 13 9Q-8 10 8 -13Z'],
 ['风车',14,'#269981','M0 0L-7 -14H3L0 0L14 -7V3L0 0L7 14H-3L0 0L-14 7V-3Z'],
 ['郁金香',21,'#db698d','M-11 -13L-5 -8L0 -14L5 -8L11 -13Q12 2 2 3V9Q6 4 13 5Q10 14 0 14Q-9 14 -13 5Q-6 4 -2 9V3Q-12 2 -11 -13Z'],
 ['白鲸',28,'#4586b7','M-14 2C-13 -10 2 -10 6 -3Q8 0 10 -1Q8 -6 9 -10Q13 -9 14 -5Q18 -7 20 -6Q20 -1 14 1Q11 12 -4 10Q-14 10 -14 2ZM-8 0a1.8 1.8 0 1 0 0 .1Z'],
 ['兔耳',35,'#ba7db2','M-7 -3Q-14 -18 -8 -17Q-4 -16 -3 -5H3Q4 -17 8 -17Q14 -18 7 -3Q18 11 0 12Q-18 11 -7 -3ZM-4 3a1.5 1.5 0 1 0 0 .1ZM4 3a1.5 1.5 0 1 0 0 .1Z'],
 ['松果林',42,'#268474','M0 -16L10 -4H6L13 4H9L16 12H3V16H-3V12H-16L-9 4H-13L-6 -4H-10Z'],
 ['星河',56,'#826fc3','M-4 -15Q-2 -3 7 0Q-1 3 -4 15Q-6 3 -15 0Q-6 -3 -4 -15ZM10 -13L12 -8L17 -6L12 -4L10 1L8 -4L3 -6L8 -8Z'],
 ['蝴蝶结',70,'#d35848','M-4 -3Q-18 -14 -16 -6V6Q-15 13 -4 4L-10 13L-3 12L0 4L3 12L10 13L4 4Q15 13 16 6V-6Q18 -14 4 -3Q0 -6 -4 -3ZM-3 0A3 3 0 1 0 3 0A3 3 0 1 0 -3 0Z'],
 ['小皇冠',84,'#d79622','M-15 -9L-7 -3L0 -13L7 -3L15 -9L11 7H-11ZM-11 9H11V13H-11ZM0 -5L-3 1L0 4L3 1Z']
];
let albumFrom='daily',quiltMark=-1;
function ornament(i,x,y,z,tone){
 const m=motifs[i];at(x,y,0,z);const p=new Path2D(m[3]);
 if(!tone){c.strokeStyle='#fffdf0';c.lineWidth=3.6;c.stroke(p)}
 c.fillStyle=tone||m[2];c.fill(p,'evenodd');end()
}
const unlockedMarks=()=>motifs.filter(m=>S.days.length>=m[1]).length;
function openAlbum(){albumFrom=modal;S.albumSeen=unlockedMarks();store();modalOpen('album')}
const KEY='pair.tuanzi.v1',BAK='pair.tuanzi.safe.v1',today=()=>Math.floor((Date.now()+28800000)/86400000);
function blank(){return {v:1,stamp:0,yarn:0,owned:[0],skin:0,main:{},free:{},active:null,days:[],ach:[],mark:-1,albumSeen:0,music:true,sfx:true,calm:false,records:{best:0,pairs:0,swap:0,rounds:0,independent:0},daily:{day:today(),done:[0,0,0],claim:false,ads:0},lastAd:0,streak:0,first:Date.now()}}
function sane(x){
 const num=n=>Number.isSafeInteger(n)&&n>=0,dict=o=>o&&typeof o==='object'&&!Array.isArray(o);
 if(!dict(x)||x.v!==1||!dict(x.daily)||!dict(x.main)||!dict(x.free)||!Array.isArray(x.owned)||!Array.isArray(x.days)||!Array.isArray(x.daily.done)||x.daily.done.length!==3||!num(x.yarn)||!num(x.daily.day)||x.daily.day>1000000)return null;
 const z=blank(),d=x.daily;
 for(const k of ['yarn','stamp','lastAd','streak','first'])if(num(x[k]))z[k]=x[k];
 for(const k of ['music','sfx','calm'])if(typeof x[k]==='boolean')z[k]=x[k];
 for(const k of Object.keys(z.records))if(num(x.records?.[k]))z.records[k]=x.records[k];
 const valid=(n,l)=>num(n)&&n>=l.par&&n<=240;
 for(const [tag,ls] of [['main',L],['free',D]])for(const k in x[tag]){
   const j=Number(k);if(Number.isInteger(j)&&j>=1&&j<=ls.length&&valid(x[tag][k],ls[j-1]))z[tag][j]=x[tag][k]
 }
 z.daily.day=d.day;z.daily.ads=num(d.ads)?Math.min(6,d.ads):0;z.daily.claim=d.claim===true;
 z.daily.done=d.done.map((n,i)=>valid(n,daily(i,d.day))?n:0);
 z.days=[...new Set(x.days.filter(n=>num(n)&&n<=1000000))];
 if(num(x.mark)&&motifs[x.mark]&&z.days.length>=motifs[x.mark][1])z.mark=x.mark;
 if(num(x.albumSeen))z.albumSeen=Math.min(x.albumSeen,motifs.length);
 z.owned=[...new Set([0,...x.owned.filter(i=>num(i)&&i<themes.length)])];
 if(z.owned.includes(x.skin))z.skin=x.skin;
 if(Array.isArray(x.ach))z.ach=[...new Set(x.ach.filter(i=>num(i)&&i<awards.length))];
 const a=x.active;
 if(dict(a)&&num(a.id)&&(a.mode==='daily'?a.id<3&&a.day===today():a.id>=1&&(a.mode==='main'?a.id<=L.length:a.mode==='free'&&a.id<=D.length))&&typeof a.path==='string'&&/^[LRUDlrudS]{0,240}$/.test(a.path)){
    z.active={mode:a.mode,id:a.id,day:today(),path:a.path,guide:!!a.guide,assisted:!!a.assisted}
 }
 return z
}
let S,volatile=false,resetting=false,localCandidate=null;
function getLocal(){
 if(!P.canSave)return null;
 for(let k of [KEY,BAK]){let raw;try{raw=localStorage.getItem(k)}catch(e){volatile=true;continue}
  try{const z=sane(JSON.parse(raw));if(z)return z}catch(e){}
 }
 return null
}
function load(){volatile=!P.canSave;S=getLocal()||blank();checkDate();A.set({music:S.music,sfx:S.sfx})}
function store(){if(resetting||!P.canSave||localCandidate)return;S.stamp=Date.now();try{let old=localStorage.getItem(KEY);if(old){try{if(sane(JSON.parse(old)))localStorage.setItem(BAK,old)}catch(e){}}localStorage.setItem(KEY,JSON.stringify(S));volatile=false}catch(e){volatile=true}}
function reconcile(){
 const local=getLocal();
 if(!local){store();return}
 if(S.records.rounds||S.active||entries()||S.yarn){localCandidate=local;modalOpen('reconcile');return}
 S=local;volatile=false;checkDate();A.set({music:S.music,sfx:S.sfx});screen='home';goHome()
}
function keep(which){
 const old=localCandidate;localCandidate=null;
 if(!old)return;
 if(which==='saved'){S=old;screen='home';A.set({music:S.music,sfx:S.sfx});goHome()}
 else {S.lastAd=Math.max(S.lastAd,old.lastAd);if(old.daily.day===S.daily.day)S.daily.ads=Math.max(S.daily.ads,old.daily.ads);dismiss()}
 checkDate();store();speak(volatile?'本机存储不可用，进度仅本次有效':'已保存所选进度')
}
function checkDate(){if(S.daily.day!==today()){S.daily=blank().daily;if(S.active?.mode==='daily')S.active=null}}
function stars(l,steps){return steps<=l.par?3:steps<=l.par+2?2:1}
const entries=()=>Object.keys(S.main).length,unlocked=()=>{for(let n=1;n<L.length;n++)if(!S.main[n])return n;return L.length},totalStars=()=>L.reduce((n,l)=>n+(S.main[l.id]?stars(l,S.main[l.id]):0),0)
const pools=[1,2,3].map(k=>D.filter(v=>v.tier===k));
function daily(i,day=today()){const a=pools[i];return a[(day*37+79*i+3)%a.length]}
function lev(mode,id){return mode==='main'?L[id-1]:mode==='daily'?daily(id):D[id-1]}
function bestOf(mode,id){return mode==='main'?S.main[id]:mode==='daily'?S.daily.done[id]:S.free[id]}
const awards=[
 ['第一双','完成第一关',()=>entries(),1,20],['一网打尽','一折收好 3 双',()=>S.records.best,3,40],['晒台常客','完成 24 关',()=>entries(),24,50],['心有灵犀','成功换爪并通关 8 次',()=>S.records.swap,8,60],
 ['被窝探险','完成 100 关',()=>entries(),100,100],['自由之风','收好 36 道自由谜局',()=>Object.keys(S.free).length,36,90],['常来坐坐','累计 7 天完成每日三题',()=>S.days.length,7,140],['星光满床','主线攒下 288 颗星',totalStars,288,150],
 ['手艺人','累计收好 1,000 双袜子',()=>S.records.pairs,1000,160],['独当一面','不用提示完成 80 局',()=>S.records.independent,80,120],['满柜暖意','收集 12 款被面',()=>S.owned.length,12,230],['最好的搭档','主线集齐 576 颗星',totalStars,576,360]
];
const readyAward=i=>!S.ach.includes(i)&&awards[i][2]()>=awards[i][3];
const levelsPer=24,W=414;let H=736,scale=2,T=0,dirty=true,screen='home',modal=null,sheetT=0,mode='main',id=1,dayOf=0,level,state,trail=[],route='',hint='',guide=false,assisted=false,dead=false,grab=null,ani=null,msg='',msgTime=0,toast='',toastTime=0,shake=0,fx=[],hit=[],busy=false,slow=false,settle=null,frame=-1,prev=0,press='',menuIndex=0,skinPage=0,bookPage=0,turnT=0,lastDay=0,cloudCandidate=null,deferredCloud=false,seenConsent=false,peek=false,chapterNew=0;
let B=185,BX=33,BW=348,SZ=87,boardImg=null,boardSkin=-1,backImg=null,bgType='',redraw=true;
const font='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Heiti SC",sans-serif';
let c=C;
function rr(x,y,w,h,r,f,s,b=1){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,Math.max(0,Math.min(w/2,h/2,r)));else{r=Math.max(0,Math.min(w/2,h/2,r));c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}paint(f,s,b)}
function paint(f,s,b=1){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=b;c.stroke()}}
function oval(x,y,w,h,f,s,b=1){c.beginPath();c.ellipse(x,y,w,h,0,0,tau);paint(f,s,b)}
function line(x,y,X,Y,f,b=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);paint(null,f,b)}
function path(d,f,s,b=1){const q=new Path2D(d);if(f){c.fillStyle=f;c.fill(q)}if(s){c.strokeStyle=s;c.lineWidth=b;c.stroke(q)}}
function gr(y,h,...a){let g=c.createLinearGradient(0,y,0,y+h);a.forEach((v,i)=>g.addColorStop(i/(a.length-1),v));return g}
function txt(s,x,y,size=16,col=brown,wt=750,max=390,align='center',stroke='',thick=3){c.font=(wt>=650?700:500)+' '+size+'px '+font;c.textAlign=align;c.textBaseline='middle';if(stroke){c.lineWidth=thick;c.strokeStyle=stroke;c.strokeText(String(s),x,y,max)}c.fillStyle=col;c.fillText(String(s),x,y,max)}
function at(x,y,r=0,z=1){c.save();c.translate(x,y);if(r)c.rotate(r);if(z!==1)c.scale(z,z)}
function end(){c.restore()}
function sh(y=3,b=4,f='#6d300d50'){c.shadowColor=f;c.shadowBlur=b*scale;c.shadowOffsetY=y*scale}
function flat(){c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0}
function stitch(x,y,w,h,r,col='#fff6ca',k=1.3){c.setLineDash([3,4]);rr(x,y,w,h,r,null,col,k);c.setLineDash([])}
function dot(x,y){oval(x,y,7.5,7.5,'#ef5534','#fff4d9',2);oval(x-1,y-2,2,1.5,'#fff3cc')}
function shine(x,y,z,f='#fffdd8'){at(x,y,0,z);path('M0 -1Q.08 -.08 .8 0 Q.08 .08 0 1Q-.08 .08 -.8 0 Q-.08 -.08 0 -1',f);end()}
function paw(x,y,z=1,f=cream){at(x,y,.06,z);oval(-6,-4,2.3,3.5,f);oval(-1,-7,2.4,3.3,f);oval(4.5,-6,2.45,3.15,f);oval(8.1,-1.2,2.13,2.65,f);path('M-6 4Q-3 -2 0 -2 Q4 -2 6 5 Q7 9 2 8Q0 7 -4 8Q-10 8 -6 4',f);end()}
function flower(x,y,z=1){at(x,y,0,z);for(let i=0;i<6;i++){c.rotate(pi/3);oval(0,-5,3,5,'#fffbe3','#c7803d66',.6)}oval(0,0,3.4,3.4,'#f5b235');end()}
function icon(type,x,y,z=1,color=brown){
 at(x,y,0,z);
 if(type==='home')path('M-14 -1L0 -13L14 -1H11V10Q11 12 9 12H4V4H-4V12H-9Q-11 12 -11 10V-1Z',color,color,1);
 if(type==='gear'){for(let i=0;i<8;i++){c.rotate(pi/4);rr(-2.8,-14,5.6,8,1.6,color)}oval(0,0,8,8,null,color,5)}
 if(type==='pause'){rr(-9,-10,6,20,2,color);rr(3,-10,6,20,2,color)}
 if(type==='lock'){rr(-8,-2,16,13,3,color);rr(-5,-10,10,14,5,null,color,3);oval(0,4,1.9,2.4,cream)}
 if(type==='play')path('M-7 -10Q-7 -13 -4 -11L11 -2Q14 0 11 2L-4 11Q-7 13 -7 10Z',color)
 if(type==='left'||type==='right'){if(type==='right')c.scale(-1,1);path('M4 -10L-6 0L4 10',null,color,5)}
 if(type==='close')path('M-8 -8L8 8M-8 8L8 -8',null,color,4)
 if(type==='video'){rr(-15,-10,30,20,5,null,color,2.2);path('M-4 -6L6 0L-4 6Z',color)}
 if(type==='tick')path('M-9 0L-3 7L10 -7',null,color,4)
 end()
}
const boxS=[[.033,.018,.28,.306],[.358,.018,.278,.306],[.688,.018,.278,.306],[.033,.348,.28,.305],[.358,.348,.28,.305],[.687,.348,.281,.305],[.018,.682,.325,.286],[.347,.675,.3,.294],[.657,.675,.337,.302]];
const boxUI=[[.046,.046,.292,.289],[.363,.044,.28,.279],[.68,.056,.261,.267],[.036,.369,.299,.263],[.351,.361,.292,.263],[.661,.361,.299,.269],[.052,.674,.268,.266],[.358,.66,.269,.29],[.667,.66,.288,.286]];
function spr(n,x,y,size,r=0,fade=1,shadow=0){
 let j=n>8,im=j?I.buttons:I.socks,box=(j?boxUI:boxS)[j?n-9:n];
 if(!box)return;
 const [a,b,w,h]=box,z=im.width||im.naturalWidth,f=size/Math.max(w,h);
 at(x,y,r);c.globalAlpha*=fade;if(shadow)sh(shadow,shadow,'#62371362');c.drawImage(im,a*z,b*z,w*z,h*z,-f*w/2,-f*h/2,f*w,f*h);end()
}
function surface(a,b,fun,dpr=scale){const el=document.createElement('canvas');el.width=Math.round(a*dpr);el.height=Math.round(b*dpr);const old=c;c=el.getContext('2d');c.scale(dpr,dpr);c.lineCap=c.lineJoin='round';fun();c=old;return el}
function area(key,x,y,a,b,fn){hit.push({key,x,y,a,b,fn})}
function pillow(x,y,a,b,colors=SOFT,r=b*.45,st=true){
 const [l,m,d,k]=colors;sh(3,3,'#69290a35');rr(x,y+4,a,b,r,k,k,1.7);flat();rr(x,y,a,b,r,gr(y,b,l,m,d),k,1.7);rr(x+2,y+2,a-4,b-5,r-1,null,'#ffffff71',2);if(st)stitch(x+5,y+5,a-10,b-10,r-4,'#fffce5b9',1.15)
}
function btn(key,title,x,y,a,b,fn,pal=TEAL,size=18,pic=null){
 const down=press===key;at(x,y+(down?3:0),0,down?.974:1);pillow(-a/2,-b/2,a,b,pal,Math.min(b/2,22),b>39);const col=pal===SOFT||pal===GOLD?brown:'#fffde9';
 if(pic!==null){if(typeof pic==='string')icon(pic,-a*.5+24,0,.83,col);else spr(pic,-a*.5+25,0,30)}
 txt(title,pic===null?0:10,0,size,col,850,a-(pic===null?19:54),'center',pal===TEAL?'#167c6766':'',2);end();area(key,x-a/2,y-b/2-3,a,b+8,fn)
}
function round(key,name,x,y,fn,pal=SOFT,r=21){at(x,y+(press===key?3:0),0,press===key?.95:1);pillow(-r,-r,r*2,r*2,pal,r,false);icon(name,0,0,r/24,pal===SOFT?brown:cream);end();area(key,x-r-3,y-r-3,r*2+6,r*2+8,fn)}
function badge(x,y,n,k=6,a=80){rr(x-a/2,y-15,a,30,15,'#653718ce','#fff2c5',1.6);spr(k,x-a/2+7,y,35,-.13);txt(n,x+10,y,16,cream,800,a-30)}
function strip(x,y,w,h){sh(2,3);rr(x-w/2,y-h/2,w,h,15,gr(y-h/2,h,'#fffdec','#ffe9b9'),'#a26235',1.4);flat();stitch(x-w/2+4,y-h/2+4,w-8,h-8,11,'#dbab71',1)}
function speak(s,ms=1800){toast=s;toastTime=now()+ms;dirty=true}
function note(s,ms=1750){msg=s;msgTime=now()+ms;dirty=true}
function modalOpen(name){modal=name;sheetT=now();press='';grab=null;peek=false;dirty=true}
function dismiss(){modal=null;press='';grab=null;peek=false;dirty=true}
function goHome(){if(screen==='play'&&!settle)remember();screen='home';dismiss();ani=null;fx=[];A.scene('home');settle=null;hint='';press='';redraw=true}
function gate(){return P.ads&&!busy&&!!S.main[1]&&entries()>=2&&!(mode==='main'&&id===1)&&S.daily.ads<6&&Date.now()-S.lastAd>=90000}
function remember(){
 if(!level||settle||screen!=='play'||E.clear(state)||(mode==='daily'&&dayOf!==today()))return;
 S.active={mode,id,day:dayOf,path:route,guide,assisted};store()
}
function start(m,i,restore=false){
 checkDate();mode=m;id=i;dayOf=today();level=lev(m,i);if(!level){S.active=null;return goHome()}
 trail=[];state=E.start(level);route='';guide=false;assisted=false;fx=[];dead=false;hint='';shake=0;ani=null;settle=null;msgTime=toastTime=0;
 const a=S.active;
 if(restore&&a&&a.mode===m&&a.id===i&&(m!=='daily'||a.day===today())){
  for(let d of String(a.path||'').slice(0,256)){const v=E.step(state,d);if(!v.ok||E.clear(v.next))break;route+=d;trail.push(state);state=v.next}
  guide=!!a.guide;assisted=!!a.assisted;
 }
 screen='play';dismiss();A.scene('play');redraw=true;turnT=now();rethink();remember();
}
function resume(){checkDate();let a=S.active;if(a&&lev(a.mode,a.id)&&(a.mode!=='daily'||a.day===today()))start(a.mode,a.id,true);else start('main',unlocked())}
function choose(m,i){
 if(S.active&&S.active.mode===m&&S.active.id===i)return resume();
 if(S.active?.path){wants={m,i,back:modal};return modalOpen('replace')}
 start(m,i)
}
let wants=null;
function rethink(){
 const sol=E.solve(state);dead=sol===null;
 hint=guide&&!dead?sol[0]:'';if(dead)note('这里配不齐了，撤回再试',2000)
}
function undo(){
 if(ani||!trail.length)return note('还没有折过哦');
 state=trail.pop();route=route.slice(0,-1);hint='';msgTime=0;fx=[];A.play('undo');rethink();turnT=now();remember()
}
function oneHint(){dismiss();if(dead){while(dead&&trail.length)undo();note('已退回可解的一步');return}
 const sol=E.solve(state);if(!sol)return;
 hint=sol[0];msgTime=0;A.play('hint');assisted=true;remember()
}
function doMove(d){
 if(ani||busy||modal||screen!=='play'||!d)return;
 const v=E.step(state,d);hint='';msgTime=0;
 if(!v.ok){shake=now();note(v.bad);A.play('wrong');if(guide&&!dead)hint=E.solve(state)?.[0];return}
 if(route.length>=240){note('这床折了太多次，撤回或重来吧');return}
 ani={v,d,t:now(),len:S.calm?135:d==='S'?405:525,old:state,played:false};A.play(d==='S'?'cat':'flip')
}
function finishMove(){
 const {v,d,old}=ani;if(v.hits&&!ani.played)A.play(v.hits>1?'combo':'pair',v.hits);
 trail.push(old);route+=d;state=v.next;ani=null;turnT=now();
 if(v.hits>1)note('一下收好 '+v.hits+' 双！',1080)
 if(d==='S')note('团子换爪了，原来的红袜可以动啦',1500);
 if(E.clear(state)){win();return}
 rethink();remember()
}
function nextFree(tier,skip){let a=pools[tier-1].filter(l=>!S.free[l.id]&&l.id!==skip);if(!a.length)a=pools[tier-1].filter(l=>l.id!==skip);return a[Math.floor(Math.random()*a.length)].id}
function nextOne(){
 if(mode==='main'){if(id<L.length)start('main',id+1);else{goHome();bookPage=2;modalOpen('book')}}
 else if(mode==='daily'){let j=S.daily.done.findIndex(n=>!n);if(j<0){goHome();modalOpen('daily')}else start('daily',j)}
 else start('free',nextFree(level.tier,id))
}
function win(){
 const inTime=mode!=='daily'||dayOf===today();checkDate();
 let old=inTime?bestOf(mode,id):null,z=stars(level,route.length),prize=0,broke=!old||old>route.length;
 const hist=S.records;
 hist.pairs+=E.left(level);for(let j=0;j<trail.length;j++)hist.best=Math.max(hist.best,E.left(trail[j])-E.left(trail[j+1]||state));
 hist.rounds++;if(!assisted)hist.independent++;if(route.includes('S'))hist.swap++;
 if(broke&&inTime){
  prize=old?Math.max(0,z-stars(level,old))*3:(mode==='main'?7:mode==='daily'?15+id*5:4)+3*z;
  if(mode==='main')S.main[id]=route.length;
  if(mode==='daily'){S.daily.done[id]=route.length;if(S.daily.done.every(Boolean)&&!S.days.includes(dayOf)){S.days.push(dayOf);S.streak=S.days.includes(dayOf-1)?S.streak+1:1}}
  if(mode==='free')S.free[id]=route.length
 }
 const ch=mode==='main'&&id%24===0&&!old;
 if(ch)prize+=30;
 S.yarn+=prize;S.active=null;
 settle={z,old,prize,broke,bonus:false,ch,t:now(),played:0,expired:!inTime};
 store();modalOpen('win');A.play('clear');burst(207,H*.35,36,188)
}
async function watch(spot){
 checkDate();if(!gate())return speak('当前没有可用视频，仍可正常游戏');
 const ticket=settle;busy=true;dirty=true;let outcome;
 try{outcome=await P.reward(spot==='win'?'结算毛线加倍':'本局全程提示')}catch(e){outcome='error'}
 busy=false;dirty=true;
 if(outcome==='rewarded'){
  checkDate();S.daily.ads++;S.lastAd=Date.now();
  if(spot==='win'&&ticket&&ticket===settle&&!ticket.bonus){ticket.bonus=true;S.yarn+=ticket.prize;A.play('coin');speak('额外收到 '+ticket.prize+' 团毛线')}
  else if(spot==='help'&&!guide){guide=true;oneHint();speak('已开启本局路线提示')}
  store();
 }else speak(({cancelled:'视频未看完，本次不发额外奖励',unavailable:'视频暂不可用',empty:'暂时没有视频，稍后再试',busy:'视频正在准备',timeout:'网络超时，请稍后再试'})[outcome]||'视频加载失败，请稍后再试')
}
async function sync(){
 if(!P.cloud)return speak('请在 TapTap 中使用云存档');
 busy=true;deferredCloud=false;let r;try{r=await P.read()}catch(e){r={status:'error'}}busy=false;
 if(r.status==='busy')return speak('正在等待上次备份，请稍后再试');
 if(r.status==='expired')return speak('云档选择已失效，请重新读取并核对账号',2800);
 if(!['ok','empty'].includes(r.status))return speak('没有读到云档，请稍后再试');
 cloudCandidate=r.status==='ok'?sane(r.data):null;
 if(!cloudCandidate&&r.status==='ok'){P.releaseCloud?.();return speak('云档版本不匹配，已保留原记录')}
 modalOpen('cloud')
}
async function upload(){
 busy=true;let result;try{result=await P.write(S)}catch(e){result='error'}busy=false;
 P.releaseCloud?.();cloudCandidate=null;const m={ok:'已备份到云端',expired:'请重新读取云档并核对账号',queued:'上传已排队，请勿立即退出',unavailable:'当前无法备份',conflict:'云档已更新，请重新读取',error:'备份失败，请稍后再试'};
 modalOpen('settings');speak(m[result]||m.error)
}
function restoreCloud(){
 if(!cloudCandidate)return;
 P.releaseCloud?.();checkDate();const before=S;
 screen='home';settle=state=null;S=cloudCandidate;cloudCandidate=null;checkDate();
 S.daily.ads=Math.max(S.daily.ads,before.daily.ads);S.lastAd=Math.max(S.lastAd,before.lastAd);A.set({music:S.music,sfx:S.sfx});store();goHome();speak('已使用云端存档')
}
function burst(x,y,n=9,r=66){
 if(S.calm)return;
 for(let k=0;k<n;k++){let u=k*2.399+T/465;fx.push({x,y,vx:Math.cos(u)*r*(.5+(k%5)/10),vy:Math.sin(u)*r-r*.26,t:now(),life:r>120?1150:560,col:['#ffe691','#fffbee','#ff9177','#86e2ac'][k%4]})}
}
function sparks(){for(let p of fx){let q=clamp((T-p.t)/p.life,0,1);if(q>=1)continue;at(p.x+p.vx*q,p.y+p.vy*q+q*q*68,q*3);c.globalAlpha=1-q;shine(0,0,(1-q)*10+2,p.col);end()}fx=fx.filter(v=>T-v.t<v.life)}
function makeBack(){
 bgType=screen;backImg=surface(W,H,()=>{
 if(screen==='home'){
  const a=I.home;let dest=H*.774;
  const sw=Math.min(a.width,a.height*.774*W/dest);c.drawImage(a,(a.width-sw)/2,0,sw,a.height*.774,0,0,W,dest);
  c.drawImage(a,(a.width-sw)/2,a.height*.773,sw,a.height*.227,0,dest-1,W,H-dest+2);
 } else {
  const a=I.table;let bh=B-5;
  const sw=Math.min(a.width,a.height*.261*W/bh);
  c.drawImage(a,(a.width-sw)/2,0,sw,a.height*.264,0,0,W,bh+1);
  c.drawImage(a,(a.width-sw)/2,a.height*.263,sw,a.height*.737,0,bh,W,H-bh);
 }
 })
}
function home(){
 if(!S.calm)for(let k=0;k<14;k++){let q=k*51.1,off=T*.0016+q;shine(30+(k*149)%360,H*.14+(k*31)%(H*.55)+12*Math.sin(off),1+5*Math.pow(Math.max(0,Math.sin(off)),3),'#fff9b0')}
 round('settings','gear',36,35,()=>modalOpen('settings'));
 badge(112,34,S.yarn,6,85);area('wallet',67,13,93,43,()=>{skinPage=0;modalOpen('skins')});
 let wig=S.calm?0:Math.sin(T/750)*2;at(207,H*.147+wig,0);c.drawImage(I.logo,-152,-49,304,99);end();
 // 角色和主按钮之间给插画留出呼吸空间。
 let y=H*.728;
 let current=S.active,tag=current?(current.mode==='main'?'继续第 '+current.id+' 关':current.mode==='daily'?'继续每日挑战':'继续自由谜局'):entries()===L.length?'重温最后一关':entries()?'第 '+unlocked()+' 关':'开始整理';
 at(207,y,0,press==='start'?.96:1);
 pillow(-132,-34,264,66,TEAL,33,true);
 txt(tag,16,-1,25,'#fffde9',900,193,'center','#117b66',2.6);paw(-99,-1,1.55);
 shine(115,-19,10);shine(-117,20,6);end();area('start',68,y-38,278,78,resume);
 if(!S.calm)shine(312+Math.sin(T*.002)*8,y-18,8+Math.sin(T*.004)*6);
 let z=H*.865;
 const acts=[['章节',9,()=>{menuIndex=Math.floor((unlocked()-1)/24);modalOpen('levels')}],['每日',10,()=>modalOpen('daily')],['自由',11,()=>modalOpen('free')],['被面',12,()=>{skinPage=Math.floor(S.skin/6);modalOpen('skins')}],['手账',13,()=>{bookPage=0;modalOpen('book')}]];
 for(let i=0;i<acts.length;i++){
  const x=51+i*78,k='nav'+i;at(x,z-11+(press===k?4:0),0,press===k?.92:1);
  spr(acts[i][1],0,0,56,i%2?.07:-.09,1,3);txt(acts[i][0],0,39,16,'#673415',850,72,'center','#ffefc9',3.2);
  if((i===4&&awards.some((_,j)=>readyAward(j)))||(i===1&&!S.daily.claim)||(i===3&&S.albumSeen<unlockedMarks()))dot(22,-20);
  end();area(k,x-36,z-45,72,97,acts[i][2])
 }
 rr(0,H-44,414,46,0,'#622b0b80');
 txt('隐私政策',61,H-22,14,cream,700);area('privacy',3,H-47,117,47,()=>P.privacy());
 txt('8+  适龄提示',207,H-22,14,cream,700);area('age',139,H-47,136,47,()=>modalOpen('age'));
 txt(volatile?'未保存 · 设置':'团子的洗衣铺',346,H-22,13,cream,600);area('info',283,H-47,131,47,()=>modalOpen('settings'))
}
function cell(j){return [BX+(j%4+.5)*SZ,B+(Math.floor(j/4)+.5)*SZ]}
function themePatch(i,x,y,w,h){
 const [,edge,f,lo,hi]=themes[i];
 rr(x,y,w,h,11,f,edge,1.6);stitch(x+4,y+4,w-8,h-8,9);
 rr(x+8,y+8,w-16,h-16,7,hi,edge,1);
 c.save();c.clip();
 for(let b=0;b<3;b++)for(let a=0;a<4;a++){
  let X=x+8+a*(w-16)/4,Y=y+8+b*(h-16)/3;
  if((a+b)%2)rr(X,Y,(w-16)/4,(h-16)/3,0,lo);
  if((a+b)%2===0){if(S.mark>=0)ornament(S.mark,X+(w-16)/8,Y+(h-16)/6,.42,edge+'b8');else if(i%3===1)flower(X+(w-16)/8,Y+(h-16)/6,.5);else if(i%3===2)shine(X+(w-16)/8,Y+(h-16)/6,6,edge+'aa');else paw(X+(w-16)/8,Y+(h-16)/6,.58,edge+'70')}
 }c.restore()
}
function makeQuilt(){
 boardSkin=S.skin;quiltMark=S.mark;
 boardImg=surface(414,408,()=>{
 let [,edge,trim,lo,hi]=themes[S.skin];
 sh(6,7,'#66361569');rr(14,13,386,387,28,edge,'#84401c',1.9);flat();
 rr(14,8,386,387,27,gr(8,387,trim,edge,trim),edge,2.3);
 rr(17,10,380,380,25,null,'#fffadd88',2);
 stitch(21,15,372,372,22,'#fff5d3cf',1.6);
 rr(29,22,356,358,21,'#fff7dc',edge,1.8);
 c.save();rr(BX,26,BW,BW,17,cream);c.clip();
 for(let i=0;i<16;i++){
  let x=BX+i%4*SZ,y=26+Math.floor(i/4)*SZ,alt=(i+Math.floor(i/4))%2;
  rr(x,y,SZ,SZ,0,alt?lo:hi);
  for(let j=0;j<SZ;j+=SZ/6){line(x+j+3,y,x+j+3,y+SZ,alt?'#fffef135':edge+'0a',6);line(x,y+j+3,x+SZ,y+j+3,alt?'#fffef135':edge+'0a',6)}
  const tone=edge+'2a';
  if(S.mark>=0)ornament(S.mark,x+44,y+44,1.03,edge+'38');
  else if(S.skin%3===0)paw(x+44,y+44,1.08,tone);
  else if(S.skin%3===1){at(x+44,y+44);c.globalAlpha=.38;flower(0,0,1.22);end()}
  else if(S.skin%3===2){shine(x+40,y+44,10,tone);shine(x+53,y+35,5,tone)}
  for(let j=0;j<36;j++)line(x+3+j%6*14,y+5+Math.floor(j/6)*14,x+4+j%6*14,y+7+Math.floor(j/6)*14,'#692c1712',.8)
 }
 for(let j=1;j<=3;j++){let a=j*SZ;
  line(BX+a+1,26,BX+a+1,374,'#fffefa90',2);line(BX,27+a,381,27+a,'#fffefa90',2);
  c.setLineDash([4.5,4]);line(BX+a,26,BX+a,374,'#b48453aa',1.45);line(BX,26+a,381,26+a,'#b48453aa',1.45);c.setLineDash([])
 }
 end();
 for(let j=0;j<4;j++){at(207,200,j*pi*.5);pillow(-23,-197,46,20,[trim,trim,edge,edge],9,false);path('M-7 -190L0 -184L7 -190',null,cream,3);end()}
 for(let x of [29,385])for(let y of [22,378]){oval(x,y,6,6,'#fff4ce',edge,1.3);line(x-2,y-2,x+2,y+2,edge,1.5);line(x+2,y-2,x-2,y+2,edge,1.5)}
 })
}
function hole(x,y){at(x,y,-.26);oval(0,4,32,26,'#bd8154a3');oval(0,-1,31,25,gr(-28,54,'#4a2b23','#906048'),'#fff1c9',3);c.setLineDash([3,4]);oval(0,-1,34,29,null,'#97512d',1.6);c.setLineDash([]);path('M-26 -13l12 11M-6 -25l7 12M17 9L29 3M-11 19L-6 9',null,'#eed5af',2);end()}
function pinMark(x,y){
 sh(2,2);oval(x,y,15,15,'#fff7df','#b95033',1.7);flat();paw(x,y,1.2,'#d9593f')
}
function clothespin(x,y){
 at(x,y,.42);sh(2,1);rr(-8,-19,16,37,3,'#c2873e','#804729',1.8);flat();
 rr(-7,-18,14,32,3,gr(-18,32,'#ffefb6','#e39a42'),'#985433',1.2);
 line(0,-17,0,-8,'#a46032',2);line(-6,-1,7,-1,'#5a4540',4);oval(0,-1,3.4,3.4,'#fcd783','#7e5138',1.7);end()
}
function sock(z,x,y,i,size=74,opacity=1,tilt=0){
 if(!+z)return;
 spr(+z-1,x,y,size,tilt+Math.sin(4.7*i+1.2)*.118,opacity,2)
}
function drawPiece(st,i){
 const [x,y]=cell(i),z=st.g[i],u=st.under[i];
 if(+u){
  sock(u,x-10,y-10,i,peek?70:58,1,-.28);
  if(!peek)sock(z,x+9,y+9,i,62);else{c.save();c.globalAlpha=.8;sock(z,x+24,y+24,i,33);end()}
 }else sock(z,x,y,i,73,peek?.3:1);
 if(st.pin===i)pinMark(x+24,y+23);
 if(st.locks.includes(i))clothespin(x+20,y-22)
}
function foldFrame(d){let k='LRUDlrud'.indexOf(d);at(207,B+174,[0,pi,pi/2,-pi/2][k%4]);return k>=4?174:87}
function preview(d,p,teach){
 if(!d||d==='S')return;
 const color=p.ok?'#13856b':'#c3482e',len=foldFrame(d),dest=len-174;
 rr(-174,-174,len,348,8,color+'20');c.setLineDash([7,5]);line(dest,-174,dest,174,color,3);c.setLineDash([]);end();
 for(let v of p.moves){
  const [x,y]=cell(v.j);
  if(v.e){let [a,b]=cell(v.i);if(v.i===state.pin||state.locks.includes(v.i))rr(a-37,b-37,74,74,12,'#db443322','#b33d27',2)}
  if(!v.match&&!v.e)sock(state.g[v.i],x,y,v.i,64,.4);
  if(!teach||v.match||v.e){rr(x-37,y-37,74,74,13,null,v.e?'#ba3d28':color,2.3);
   if(v.e||v.match){oval(x+25,y-24,11,11,v.e?'#bf4332':teal,cream,2);icon(v.e?'close':'tick',x+25,y-24,.57,cream)}}
 }
 const shift=teach&&!S.calm?6*Math.sin(T*.006):0;
 foldFrame(d);at(-159+shift,0);
 const len2=len-16;
 line(0,0,len2,0,cream,11);line(0,0,len2,0,color,5.5);
 const shft='M'+(len2-9)+' -10l11 10 -11 10';path(shft,null,cream,10);path(shft,null,color,5);
 if(teach){oval(-5,0,12,12,'#fffcde',color,2);paw(-5,0,.86,color)}
 end();end()
}
function animDraw(){
 let {old,v,d,t,len}=ani,p=clamp((T-t)/len,0,1);
 if(d==='S'){
  for(let i=0;i<16;i++)if(old.g[i]!=='0')drawPiece({...old,pin:-1},i);
  let [x,y]=cell(old.pin),[X,Y]=cell(v.next.pin);pinMark(23+x+(X-x)*p,23+y+(Y-y)*p-Math.sin(p*pi)*40);
  return
 }
 const q=Math.min(1,p/.49),h=(1-Math.cos(q*pi))*.5,fly=clamp((p-.46)/.54,0,1);
 for(let i=0;i<16;i++){
  const a=v.moves.find(m=>m.i===i),b=v.moves.find(m=>m.j===i);
  if(!a&&(!b||!b.match||p<.45))drawPiece(old,i);
  if((a&&a.fromUnder)||(b&&b.toUnder&&p>=.45))drawPiece(v.next,i)
 }
 const length=foldFrame(d);let left=-174+length,edge=-Math.cos(pi*(p<.49?q:1-fly))*length;
 let width=Math.abs(edge),lift=Math.sqrt(Math.max(0,1-(width/length)**2));
 if(width>0.3){
  const [,border,thread,light]=themes[S.skin],x=left+Math.min(0,edge);
  const cloth=c.createLinearGradient(left,0,left+edge,0);
  cloth.addColorStop(0,border);cloth.addColorStop(.08,thread);cloth.addColorStop(.67,thread);
  cloth.addColorStop(.96,light);cloth.addColorStop(1,border);
  c.globalAlpha=clamp(Math.min(p/.16,(1-p)/.21),0,.92);
  sh(3+lift*8,4+lift*11,'#5a260d70');
  rr(x,-174,width,348,10,cloth,border,1.6);flat();
  if(width>18){
   stitch(x+5,-168,width-10,336,7,cream);
   for(let k=1;k<4;k++)line(x+1,-174+87*k,x+width-1,-174+87*k,'#fffad39a',1.6);
   if(length>87)line(left+edge/2,-174,left+edge/2,174,'#fff3d5a0',2);
   for(let i=0;i<length/87;i++)for(let j=0;j<4;j++){
    const X=left+edge*(i+.5)/(length/87),Y=-130.5+87*j;
    if((i+j)%2===0)rr(X-width*40/length,Y-40,width*80/length,80,5,'#ffffea2c');
    at(X,Y);c.scale(width/length,1);
    if(S.mark>=0)ornament(S.mark,0,0,.83,'#ffffdc9a');else paw(0,0,.99,'#ffffdc8e');
    end()
   }
  }
 }
 end();
 for(let m of v.moves){
  let [x,y]=cell(m.i),[X,Y]=cell(m.j);let a=x+(X-x)*h,b=y+(Y-y)*h-8*Math.sin(q*pi),z=1+Math.sin(q*pi)*.12;
  if(fly&&m.match){
   a+=(317-a)*fly; b+=(B*.655-b)*fly-(40+Math.min(62,Math.abs(317-X)*.21))*Math.sin(fly*pi);
   z=1-fly*.78;shine(X,Y,36*Math.sin(fly*pi),'#fbc652')
  }
  sock(old.g[m.i],a,b,m.i,z*73,m.match?1-fly*.5:1,m.match?fly*pi:0)
 }
 if(!ani.played&&p>.44){ani.played=true;if(v.hits){A.play(v.hits>1?'combo':'pair',v.hits);for(const m of v.moves)if(m.match)burst(...cell(m.j))}}
}
function levelName(){
 return mode==='main'?'第 '+id+' 关':mode==='daily'?'今日 · '+['晨','午','晚'][id]:'自由 '+id
}
function getIntro(){
 if(dead)return '';
 if(hint)return hint;
 if(mode==='main'&&[1,2].includes(id))return E.solve(state)?.[0];
 if(mode==='main'&&id===29&&!route)return 'S';
 return ''
}
function infoLine(d,p,instruct){
 if(peek)return '正在查看下层 · 点“收起”继续';
 if(d==='S')return '点团子换爪，移动另一只红袜';
 if(d&&p){
  if(!p.ok)return p.bad;
  if(instruct&&mode==='main'&&id===1&&!route)return '向右滑一格，收好两双袜子';
  if(instruct&&mode==='main'&&id===2&&!route)return '向右长滑两格，把整床对折';
  return E.names[d]+'  ·  '+(p.hits?'配成 '+p.hits+' 双':'先换个位置')
 }
 if(msgTime>T)return msg;
 if(dead)return '这里走不通了，撤回再试';
 if(!route&&mode==='main'&&level.tip)return level.tip;
 if(guide)return '团子正在帮你找路线';
 if(mode==='main'&&id<=4)return '让同款重合，异色不能相叠';
 if(state.under!=='0000000000000000')return '上层移开，下层留在原格';
 if(state.pin>=0)return state.swap?'换爪只有一次，想好再点团子':'爪印压住了，把搭档折过来';
 if(state.locks.length)return '夹住的袜子要等搭档来找它';
 if(state.holes.length)return '可以跨过破洞，别落进去';
 return '沿被边向里折，收好所有袜子'
}
function playfield(){
 round('pause','pause',34,33,()=>modalOpen('pause'));badge(112,34,S.yarn,6,83);
 const y=B*.655;
 strip(71,y,106,66);txt(levelName(),71,y-11,20,dark,850,93);
 txt(mode==='main'?titles[level.chapter-1]:['轻松','巧手','烧脑'][level.tier-1]+'谜局',71,y+13,13,sub,700,89);
 strip(343,y,108,66);
 const num=E.left(level)-E.left(state);
 const pop=ani?.v.hits&&!S.calm?Math.sin(clamp(((T-ani.t)/ani.len-.67)/.33,0,1)*pi):0;
 spr(8,317,y-pop*3,42+pop*7,pop*.09,1,1.4);txt(num+' / '+E.left(level),363,y-7,16,brown,850,52);txt('已配对',363,y+13,12,sub,650,51);
 if(state.pin>=0){
  area('paw',138,B*.26,138,B*.74-30,()=>{if(state.swap)doMove('S');else{A.play('cat');note('团子正压着这只袜子')}})
  if(state.swap){
   const z=B-46;at(207,z,0,press==='paw'?.96:1);pillow(-53,-14,106,28,hint==='S'?RED:GOLD,14,false);paw(-35,0,.81,dark);txt('换爪 ×1',10,0,14,brown,800);end()
  }
 } else area('pat',153,B*.35,110,B*.65-30,()=>{A.play('cat');burst(207,B*.55,8,37);note('喵～ 这床晒得暖暖的！')});
 if(!boardImg||boardSkin!==S.skin||quiltMark!==S.mark)makeQuilt();
 let dx=shake&&T-shake<260&&!S.calm?Math.sin((T-shake)*.075)*3.6:0;
 at(dx,0);c.drawImage(boardImg,0,B-26,414,408);
 for(let i of state.holes)hole(...cell(i));
 let d='',p=null,tutorial=false;
 if(ani)animDraw();else{
  for(let j=0;j<16;j++)if(+state.g[j])drawPiece(state,j);
  if(!peek&&!modal){
   tutorial=!grab;d=grab?.dir||(tutorial?getIntro():'');p=d&&d!=='S'?E.step(state,d):null;
   if(d==='S'){let [x,y]=cell(state.pin);oval(x+24,y+23,19,19,null,'#f9b436',3)}
   else if(p)preview(d,p,tutorial);
  }
 }
 end();
 let bottom=B+374,gap=H-bottom,bar=bottom+gap*.26;
 const text=infoLine(d,p,tutorial);
 strip(207,bar,350,61);txt(text,207,bar-11,16.2,(d&&p&&!p.ok)||dead?coral:teal,850,322);
 if(ani||!route&&id<=2&&mode==='main'){
  txt('短滑一排  ·  长滑两排     最少 '+level.par+' 步',207,bar+13,13.2,sub,650,326)
 }else{
  txt('已用 '+route.length+' 步',100,bar+13,13.4,sub,700,92);line(154,bar+8,154,bar+18,'#b0815377',1.5);
  txt('最少 '+level.par+' 步',207,bar+13,13.4,sub,700,90);line(260,bar+8,260,bar+18,'#b0815377',1.5);
  txt('最佳 '+(bestOf(mode,id)||'—'),311,bar+13,13.4,sub,700,94)
 }
 const have=state.under!=='0000000000000000';
 const actions=[['撤回',15,undo],['重来',16,()=>{if(route)modalOpen('restart');else note('已经在起点啦')}],['提示',14,()=>{if(!gate()||guide||dead)oneHint();else modalOpen('hint')}],[have?peek?'收起':'看底层':'玩法',17,()=>have?(peek=!peek):modalOpen('help')]];
 const ty=bottom+gap*.715-(gap<155?2:0);
 actions.forEach(([label,pic,fn],i)=>{
  const x=69+92*i,k='tool'+i;
  at(x,ty-8+(press===k?3:0),0,(press===k?.95:1)*(gap<155?.89:1));
  oval(0,5,30,26,'#88411955');oval(0,1,30,28,'#fff3ce','#915329',1.7);
  oval(0,0,26,24,'#ffe4a5','#fffeea',2);
  if(have&&i===3){sock(1,-5,-2,1,35);sock(2,5,7,3,34)}else spr(pic,0,0,46,i===2&&!S.calm?Math.sin(T*.003)*.09:0,1,1.6);
  txt(label,0,42,15,brown,850,80,'center',cream,3.5);if((!i&&dead)||i===2&&guide)dot(23,-20);end();area(k,x-40,ty-42,80,95,fn)
 })
}
function panel(title,h,fn=dismiss){
 hit=[];rr(0,0,W,H,0,'#36211783');
 const top=Math.round((H-h)/2);
 sh(8,12,'#33190577');rr(22,top+6,370,h,28,'#ac6035','#703818',2);flat();
 rr(22,top,370,h,28,gr(top,h,'#fff8dd','#fffaeb','#ffe9bf'),'#854923',2.1);
 stitch(29,top+7,356,h-14,22,'#daad78',1.3);
 at(207,top+16,-.012);pillow(-115,-23,230,49,TEAL,16);txt(title,0,1,21,cream,850,210);flower(-107,1,1.4);flower(107,-2,1.3);end();
 if(fn)round('close','close',365,top+23,fn,RED,18);
 return top
}
function smallStar(x,y,n,size=18){
 for(let i=0;i<3;i++){const a=x+(i-1)*size;
  if(i<n)spr(7,a,y,size);
  else {at(a,y,0,size/24);path('M0 -10L3 -4L10 -3L5 2L6 9L0 6L-6 9L-5 2L-10 -3L-3 -4Z','#e5c38e','#b28054',.7);end()}
 }
}
function arrows(y,k,num,fn){
 if(k>0)round('prev','left',72,y,()=>{fn(k-1);A.play('pick')},SOFT,19);
 if(k<num-1)round('next','right',342,y,()=>{fn(k+1);A.play('pick')},SOFT,19);
 txt((k+1)+'  /  '+num,207,y,16,sub)
}
function texts(lines,y,d=26,size=15,col=sub){lines.forEach((l,i)=>txt(l,207,y+i*d,size,col,650,322))}
function rewardBtn(k,name,x,y,fn){btn(k,name,x,y,284,44,fn,SOFT,14,'video')}
function shortPrompt(title,text,yes,action,cancel,okColor=TEAL){
 const t=panel(title,280,cancel);texts(text,t+84,28);
 btn('cancel','取消',123,t+214,128,48,cancel,SOFT);btn('confirm',yes,286,t+214,150,48,action,okColor,17)
}
function buttonsOnSettings(y,key,name,val=S[key]){
 txt(name,62,y,16,brown,700,175,'left');
 const x=323;rr(x-29,y-14,58,29,15,val?teal:'#af9984');
 oval(x+(val?14:-14),y,12,12,'#fff7de','#7f502a',1);if(val)icon('tick',x-11,y,.59,cream);
 area('option-'+key,49,y-22,314,44,()=>{S[key]=!S[key];A.set({music:S.music,sfx:S.sfx});store();A.play('pick')})
}
function overlay(){
 let t=0;switch(modal){
 case 'levels':{
  const i=menuIndex,base=i*24;
  t=panel('第 '+(i+1)+' 章  ·  '+titles[i],608);
  txt(desc[i],207,t+69,15,teal,750,318);const high=unlocked();
  for(let j=0;j<24;j++){
   const l=L[base+j];if(!l)continue;
   let x=83+(j%4)*83,y=t+120+Math.floor(j/4)*70,b=S.main[l.id],lock=l.id>high,live=l.id===high&&!b;
   const k='l'+l.id;
   at(x,y+(press===k?3:0));pillow(-33,-27,66,53,lock?['#f7e7ca','#ecdbb9','#e5d0ad','#b09470']:live?TEAL:SOFT,14,false);
   if(lock){icon('lock',0,-6,.85,'#a48868');txt(l.id,0,13,12,'#8d6e50')}
   else{txt(l.id,0,-7,20,live?cream:brown,850);smallStar(0,12,b?stars(l,b):0,15)}
   if(S.active?.mode==='main'&&S.active.id===l.id)dot(26,-22);end();
   area(k,x-35,y-28,70,63,()=>lock?speak('先收好第 '+high+' 关的袜子吧'):choose('main',l.id))
  }
  arrows(t+533,i,8,n=>menuIndex=n);
  txt('已完成 '+entries()+' / 192     ·     星星 '+totalStars()+' / 576',207,t+578,14,sub);
  break
 }
 case 'daily':{
  t=panel('每日三折',526);const z=new Date(today()*864e5);
  txt((z.getUTCMonth()+1)+' 月 '+z.getUTCDate()+' 日    ·    北京时间零点更新',207,t+71,14,sub);
  for(let j=0;j<3;j++){
   let n=daily(j),y=t+128+j*82,b=S.daily.done[j];
   rr(43,y-34,328,70,16,j===1?'#f8e6c7':'#f5e2c1','#d5aa73',1.1);
   spr([2,0,3][j],77,y,50,-.15);
   txt(['晨光 · 轻松','午后 · 巧手','夜灯 · 烧脑'][j],112,y-11,16,brown,800,141,'left');
   if(b)smallStar(139,y+13,stars(n,b),18);else txt('最少 '+n.par+' 步',112,y+13,13,sub,650,132,'left');
   btn('d'+j,b?'重温':'整理',316,y,86,42,()=>choose('daily',j),b?SOFT:TEAL,16)
  }
  const ready=S.daily.done.every(Boolean),got=S.daily.claim;
  let len=S.days.includes(today())||S.days.includes(today()-1)?S.streak:0;
  txt('连续完成 '+len+' 天    ·    累计 '+S.days.length+' 天',207,t+363,15,sub);
  btn('claim',got?'今日奖励已领':ready?'领取 40 团毛线':'完成三题得 40 团毛线',207,t+413,262,50,()=>{checkDate();if(S.daily.claim)return speak('明天再来吧');if(!S.daily.done.every(Boolean))return speak('先收好今天的三床被子');S.daily.claim=true;S.yarn+=40;store();A.play('coin');burst(207,t+410);speak('获得 40 团毛线')},ready&&!got?GOLD:SOFT,17,13);
  const count=unlockedMarks();
  const tag=count>S.albumSeen?'新纹样 · '+motifs[count-1][0]:count===12?'所有纹样已收齐':'再完成 '+(motifs[count][1]-S.days.length)+' 天得「'+motifs[count][0]+'」';
  btn('album','绣花册  ·  '+tag,207,t+481,277,39,openAlbum,SOFT,14);
  if(count>S.albumSeen)dot(335,t+466);break
 }
 case 'free':{
  t=panel('自由谜局',462);
  txt('不受主线进度限制，优先抽未解过的题',207,t+73,15,sub,700,323);
  for(let j=0;j<3;j++){
   const a=pools[j],v=a.filter(l=>S.free[l.id]).length,y=t+139+j*100;
   rr(43,y-39,328,80,16,'#f8e6c6','#d4a16d',1);spr([1,2,4][j],81,y,49,-.1);
   txt(['轻松慢折','巧手过招','烧脑残局'][j],114,y-12,17,brown,800,140,'left');
   txt('完成 '+v+' / '+a.length,114,y+13,14,sub,600,144,'left');
   btn('free'+j,'抽一床',314,y,92,44,()=>choose('free',nextFree(j+1)),TEAL,15)
  }
  txt('共 '+D.length+' 题   ·   与主线题库独立',207,t+419,15,teal);break
 }
  case 'album':{
  const back=()=>modalOpen(albumFrom);
  t=panel('团子的绣花册',617,back);
  txt('累计完成每日三折 '+S.days.length+' 天   ·   已收集 '+unlockedMarks()+' / 12',207,t+70,15,teal,800,329);
  txt('不用连续打卡，解锁的纹样可以缝在任意被面上',207,t+99,13,sub,650,321);
  for(let i=0;i<12;i++){
   const [name,need,tone]=motifs[i],on=S.mark===i,ready=need<=S.days.length;
   const x=94+i%3*113,y=t+154+Math.floor(i/3)*96;
   rr(x-50,y-35,100,86,14,on?'#d2f3d7':ready?'#fff1cd':'#f3e7d3',on?teal:'#dab082',on?2:1);
   stitch(x-46,y-31,92,78,12,on?'#69b99d':'#debd88',1);
   ornament(i,x,y-10,1.08,ready?null:'#bca384');
   txt(name,x,y+13,13,ready?brown:sub,800,90);
   if(on){oval(x+33,y-18,10,10,teal,cream,1);icon('tick',x+33,y-18,.48,cream)}
   txt(on?'已缝上':ready?'点我缝上':need+' 天解锁',x,y+33,12,ready?teal:sub,650,85);
   area('motif'+i,x-51,y-36,102,88,()=>{if(!ready)return speak('再完成 '+(need-S.days.length)+' 天每日三折');
    S.mark=on?-1:i;store();A.play('pick');burst(x,y-10,8,50);speak(on?'已换回原配纹样':'已缝上「'+name+'」')})
  }
  btn('back','返回',122,t+564,130,45,back,SOFT,17);
  btn('resetMark','原配纹样',287,t+564,143,45,()=>{S.mark=-1;store();A.play('pick');speak('已恢复原配纹样')},TEAL,15);
  break
 }
 case 'skins':{
  t=panel('团子的被面',570);badge(129,t+76,S.yarn,6,110);btn('album','绣花册',283,t+76,119,36,openAlbum,SOFT,15);if(S.albumSeen<unlockedMarks())dot(335,t+61);
  for(let j=0;j<6;j++){
   const i=skinPage*6+j,sk=themes[i],x=127+j%2*160,y=t+159+Math.floor(j/2)*114,wear=S.skin===i,owned=S.owned.includes(i);
   themePatch(i,x-60,y-43,120,65);if(wear){oval(x+51,y-35,14,14,teal,cream,1.6);icon('tick',x+51,y-35,.71,cream)}
   txt(sk[0],x-26,y+41,14,brown,750,70);
   if(owned)txt(wear?'使用中':'换上',x+39,y+41,13,teal,800,54);
   else{spr(6,x+22,y+41,20);txt(sk[5],x+48,y+41,13,sub,750)}
   area('skin'+i,x-70,y-49,140,109,()=>{if(owned){S.skin=i;store();A.play('pick');speak('已铺好「'+sk[0]+'」')}else{wants=i;modalOpen('buy')}})
  }
  arrows(t+486,skinPage,2,k=>skinPage=k);txt('用闯关获得的毛线，解锁永久被面',207,t+535,14,sub);break
 }
 case 'buy':{
  const i=wants,price=themes[i][5],back=()=>modalOpen('skins');
  t=panel(themes[i][0],395,back);
  themePatch(i,93,t+68,228,145);
  txt('需要 '+price+' 团毛线   ·   已有 '+S.yarn+' 团',207,t+250,16,sub);
  btn('cancel','返回',123,t+323,122,50,back,SOFT);
  btn('buy',S.yarn>=price?'解锁并换上':'去闯关',284,t+323,149,50,()=>{if(S.yarn<price)return resume();S.yarn-=price;S.owned.push(i);S.skin=i;store();back();A.play('unlock');burst(207,H/2);speak('有新被面啦')},TEAL,17);break
 }
 case 'book':{
  t=panel('团子的手账',576);
  txt('累计收好 '+S.records.pairs+' 双袜子   ·   最多一折 '+S.records.best+' 双',207,t+73,14,sub);
  for(let j=0;j<4;j++){
   let i=bookPage*4+j,a=awards[i],got=S.ach.includes(i),ok=readyAward(i),v=Math.min(a[2](),a[3]),y=t+144+j*96;
   rr(42,y-43,330,86,14,got?'#ebf1d9':'#f7e5c7','#e1bf89',1);
   spr(got?7:i%6,72,y,42);
   txt(a[0],101,y-22,16,brown,800,150,'left');
   txt(a[1],101,y+1,12.7,sub,600,159,'left');
   txt(v+' / '+a[3],101,y+23,12.5,teal,700,142,'left');
   if(got){icon('tick',318,y,.87,teal)}
   else btn('ach'+i,'+'+a[4],316,y,88,41,()=>{if(!readyAward(i))return speak(a[1]);S.yarn+=a[4];S.ach.push(i);store();A.play('coin');burst(316,y);speak('收到了 '+a[4]+' 团毛线')},ok?GOLD:SOFT,15,6)
  }
  arrows(t+509,bookPage,3,k=>bookPage=k);txt('完成手账目标后，点毛线领取奖励',207,t+553,13,sub);break
 }
 case 'pause':{
  t=panel('小憩一会儿',485);
  txt(levelName()+'   ·   '+titles[level.chapter-1],207,t+77,17,teal);
  btn('continue','继续整理',207,t+140,256,54,dismiss,TEAL,20,'play');
  btn('rules','折被小课堂',207,t+216,256,48,()=>modalOpen('help'),SOFT,17,17);
  btn('settings','声音与存档',207,t+282,256,48,()=>modalOpen('settings'),SOFT,17,'gear');
  btn('home','回到首页',207,t+354,256,48,goHome,SOFT,17,'home');
  txt(volatile?'本次进度只在当前页面保留':'每一步都会自动保存到本机',207,t+430,14,sub);break
 }
 case 'settings':{
  const back=()=>screen==='play'?modalOpen('pause'):dismiss();
  t=panel('游戏设置',537,back);
  buttonsOnSettings(t+90,'music','背景音乐');buttonsOnSettings(t+145,'sfx','动作音效');buttonsOnSettings(t+200,'calm','简化动画');
  line(52,t+239,363,t+239,'#daba8d',1);
  txt(volatile?'当前仅保留本次进度':'本机自动保存已开启',207,t+265,16,teal);
  btn('cloud',P.cloud?'管理云存档':'云存档说明',207,t+315,253,45,P.cloud?sync:()=>speak(P.inTap?'请确认已授权且客户端支持云存档':'在 TapTap 宿主中可使用云存档'),SOFT,16);
  btn('privacy','隐私政策与数据管理',207,t+382,253,45,()=>P.privacy(),SOFT,16);
  btn('ok','完成',207,t+454,202,46,back);
  txt('一折成双  ·  v1.0.0',207,t+509,12,sub);break
 }
 case 'reconcile':{
  t=panel('选择保留的进度',376,null);
  texts(['本机已有进度，当前这次也有新进度。','选择后会替换另一份，无法合并。'],t+79,26,15,brown);
  const label=q=>Object.keys(q.main).length+' 关 · '+q.yarn+' 团毛线';
  btn('keepNew','保留本次  '+label(S),207,t+190,303,54,()=>keep('session'),TEAL,16);
  btn('keepOld','恢复原档  '+label(localCandidate),207,t+271,303,54,()=>keep('saved'),SOFT,16);
  txt('共用设备请先核对进度',207,t+339,14,sub);break
 }
 case 'cloud':{
  const q=cloudCandidate,back=()=>{P.releaseCloud?.();cloudCandidate=null;modalOpen('settings')};
  t=panel('云存档',435,back);
  texts(['本机   '+entries()+' 关  ·  '+S.yarn+' 团毛线',q?'云端   '+Object.keys(q.main).length+' 关  ·  '+q.yarn+' 团毛线':'云端还没有存档'],t+90,34,16,brown);
  if(q){txt('云档时间  '+new Date(q.stamp).toLocaleString('zh-CN'),207,t+164,13,sub)}
  btn('push','将本机进度备份到云端',207,t+222,274,48,()=>modalOpen('push'),TEAL,17);
  if(q)btn('pull','用云档恢复本机进度',207,t+295,274,48,()=>modalOpen('pull'),SOFT,17);
  texts(['本机进度由设备共用，请核对当前账号。','不同设备上的进度不会自动合并。'],t+363,23,14);break
 }
 case 'pull':case 'push':{
  let pull=modal==='pull';shortPrompt('确认替换存档',pull?['将覆盖本机进度并返回首页。','确定使用云端存档吗？']:['本机进度由设备共用。','请确认当前 TapTap 账号正确。',cloudCandidate?'将替换当前账号的云端进度。':'将为当前账号创建云档。'],pull?'确认恢复':'确认备份',pull?restoreCloud:upload,()=>modalOpen('cloud'));break
 }
 case 'age':{
  t=panel('适龄提示  8+',402);
  texts(['本游戏建议年满 8 周岁的用户体验。','未成年人请在监护人指导下使用。','','内容以折叠、配对和空间推理为主，','含自愿观看的激励视频广告，','游戏内不提供付费购买。','','合理安排时间，注意用眼休息。'],t+80,27,15);
  btn('ok','知道了',207,t+341,206,45,dismiss);break
 }
 case 'help':{
  t=panel('折被小课堂',587);
  const rules=[['向内滑动','短滑折最外一排，长滑折两排。','也可点四周箭头，长按后松手对折。'],['成双收好','同款重合收走，遇空位会挪过去。','不同款相撞，整次折叠都不算。'],['猫爪与衣夹','压住的袜子不能动，把搭档折过来。','出现换爪时，点团子可换一次，算一步。'],['破洞和双层袜','能跨过洞，不能落到洞里。','上层移开才露下层，点“看底层”预览。'],['星星怎么算','用最少步得三星，多一两步得两星。','不限时间，撤回免费，提示不扣星。']];
  rules.forEach(([title,l,r],i)=>{let y=t+80+i*87;txt(title,207,y,16,teal,850);texts([l,r],y+24,21,14,brown)});
  btn('ok','开始折吧',207,t+525,224,48,dismiss);break
 }
 case 'restart':shortPrompt('重新铺好？',['这局将从第一步重新来。','已获得的星星与毛线都会保留。'],'重新开始',()=>{const keep=guide;start(mode,id);if(keep){guide=true;oneHint()}},dismiss);break;
 case 'replace':shortPrompt('换一床被子？',['还有一局没收完，换题会替换它。','已完成的关卡和奖励不受影响。'],'换一床',()=>start(wants.m,wants.i),()=>modalOpen(wants.back));break;
 case 'hint':{
  t=panel('团子的提示',330);
  txt('需要帮忙找一条路吗？',207,t+86,16,sub);
  btn('one','免费提示下一步',207,t+148,260,52,oneHint);
  if(gate())rewardBtn('video','看完视频广告 · 本局全程提示',207,t+228,()=>watch('help'));
  txt('随时可免费再问，不影响星级',207,t+289,13,sub);break
 }
 case 'win':{
  const o=settle,elapsed=T-o.t;const perfect=o.z===3;
  t=panel(o.ch?(id===192?'八章全收好啦':'整章收好啦'):perfect?'完美成双！':'收拾好啦',521,null);
  const up=screen==='play'&&id===192&&mode==='main';
  const endD=mode==='daily'&&S.daily.done.every(Boolean);
  for(let i=0;i<3;i++){
   let v=clamp((elapsed-110-i*130)/260,0,1),x=207+(i-1)*83,y=t+(i===1?99:114),size=i===1?90:72;
   if(i>=o.z){at(x,y,(i-1)*.18,size/25);path('M0 -10L3 -4L10 -3L5 2L6 9L0 6L-6 9L-5 2L-10 -3L-3 -4Z','#ead3aa','#c99761',.65);end();continue}
   if(v>.02){if(o.played<=i){o.played=i+1;A.play('star',i+1)}
    spr(7,x,y,size*(S.calm?1:v+.25*Math.sin(v*pi)),(i-1)*.18,1,3)}
  }
  txt(levelName()+'   ·   '+route.length+' 步完成   /   最少 '+level.par+' 步',207,t+182,16,brown,800);
  let line1=o.expired?'昨日谜题已结束，未登记今日奖励':up?'最后一床也收齐了，谢谢你陪着团子。':o.ch?'新章节「'+titles[level.chapter]+'」已开启':!o.old?'第一次收好这床被子':o.broke?'比上次少用 '+(o.old-route.length)+' 步！':'个人最佳  '+o.old+' 步';
  txt(line1,207,t+215,15,teal,750,317);
  if(o.prize){spr(6,150,t+260,43,0,1,1.6);txt('+'+(o.prize*(o.bonus?2:1))+'  团毛线',228,t+260,20,teal,850)}
  else txt('刷新星级可补领差额毛线',207,t+260,14,sub);
  if(!o.bonus&&o.prize&&gate())rewardBtn('double','看完视频广告 · 额外领 '+o.prize+' 团毛线',207,t+324,()=>watch('win'));
  else txt(o.bonus?'额外奖励已收好':endD&&S.albumSeen<unlockedMarks()?'新纹样已解锁，去每日的绣花册看看吧':perfect?'这已经是最少步数啦':'再试一次，找找更短的折法',207,t+322,14,sub);
  btn('advance',up?'查看手账':mode==='main'?'下一关':mode==='free'?'再抽一床':endD?'每日奖励':'下一题',207,t+397,255,55,nextOne,TEAL,20,'play');
  btn('home','回首页',125,t+473,134,41,goHome,SOFT,15,'home');btn('again','再玩一次',289,t+473,134,41,()=>start(mode,id),SOFT,15,16);break
 }
 }
}
function paintAll(t){
 T=t;dirty=false;if(deferredCloud&&!P.paused&&!busy){deferredCloud=false;speak('云档选择已失效，请重新读取并核对账号',3200)}
 const day=today();
 if(day!==lastDay){lastDay=day;checkDate();if(screen==='play'&&mode==='daily'&&!settle&&dayOf!==day)speak('跨过零点，本局仍可练习，奖励已刷新',3200)}
 if(ani&&T>=ani.t+ani.len)finishMove();
 if(!backImg||bgType!==screen)makeBack();
 hit=[];c.drawImage(backImg,0,0,W,H);
 if(screen==='home')home();else playfield();
 if(modal)overlay();
 sparks();
 if(toastTime>T){let q=toastTime-T,yy=screen==='home'?H*.624:B+190;
  at(207,yy);c.globalAlpha=clamp(q/190,0,1);rr(-173,-22,346,44,20,'#482819ed','#ffe6b8',1.4);txt(toast,0,0,15,cream,700,322);end()}
 if(busy&&!P.dialogOpen){rr(0,0,W,H,0,'#3c2a2080');strip(207,H/2,256,78);txt('正在连接 TapTap…',207,H/2,16,teal)}
}
function tick(t){
 if(!document.hidden){
  if(grab?.fold&&grab.edge&&grab.motion<10&&t-grab.t>420&&!grab.long){grab.long=true;grab.dir=grab.edge.toLowerCase();dirty=true}
  const live=ani||grab||fx.length||T<shake+280||(modal==='win'&&T<sheetT+900);
  if(dirty||t-prev>=(live?15:modal||S.calm?200:screen==='home'?48:46)){
   paintAll(t);prev=t
  }
 }
 frame=requestAnimationFrame(tick)
}
function resize(){
 const r=$('view').getBoundingClientRect(),rw=r.width||w.innerWidth,rh=r.height||w.innerHeight;
 H=clamp(Math.round(W*rh/rw),708,940);
 let width=Math.min(rw,rh*W/H),height=width*H/W;
 scale=clamp(width/W*(w.devicePixelRatio||1),1,3);
 cv.style.width=width+'px';cv.style.height=height+'px';cv.width=Math.round(W*scale);cv.height=Math.round(H*scale);
 C.setTransform(cv.width/W,0,0,cv.height/H,0,0);C.lineJoin=C.lineCap='round';C.imageSmoothingEnabled=true;C.imageSmoothingQuality='high';
 B=Math.round(H*.264);backImg=null;boardImg=null;grab=null;press='';dirty=true
}
function xy(e){let b=cv.getBoundingClientRect();return [(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height]}
const target=(x,y)=>hit.slice().reverse().find(k=>x>=k.x&&x<=k.x+k.a&&y>=k.y&&y<=k.y+k.b);
function down(e){
 if(e.button>0||e.isPrimary===false||grab||ani||P.paused||busy)return;
 if(e.cancelable)e.preventDefault();A.unlock();
 if(dirty)paintAll(now());
 const [x,y]=xy(e);
 const key=target(x,y);const fold=!key&&!modal&&screen==='play'&&y>=B-28&&y<=B+378;
 if(!key&&!fold)return;
 if(fold&&peek){peek=false;dirty=true;return}
 const delta=[x,414-x,y-(B-24),B+376-y],m=Math.min(...delta),edge=m<=65?'LRUD'[delta.indexOf(m)]:'';
 try{cv.setPointerCapture(e.pointerId)}catch(error){}
 grab={x,y,id:e.pointerId,t:now(),btn:key,fold,motion:0,edge,dir:fold?edge:'',long:false};press=key?.key||'';dirty=true
}
function move(e){
 if(!grab||e.pointerId!==grab.id)return;
 const [x,y]=xy(e);const dx=x-grab.x,dy=y-grab.y,d=Math.max(Math.abs(dx),Math.abs(dy));grab.motion=d;
 if(grab.fold){
  const k=Math.abs(dx)>Math.abs(dy)?dx>0?'L':'R':dy>0?'U':'D';
  grab.dir=d<10?(grab.moved?'':grab.edge):d>=112?k.toLowerCase():k;
  if(d>=10)grab.moved=true;
  if(!grab.moved&&(grab.long||now()-grab.t>=420))grab.dir=grab.edge.toLowerCase()
 } else press=target(x,y)?.key===grab.btn.key?grab.btn.key:'';
 dirty=true
}
function stop(){press='';grab=null;dirty=true}
function up(e){
 if(!grab||e.pointerId!==grab.id)return;
 if(P.paused||busy)return stop();
 move(e);const g=grab,[x,y]=xy(e),button=g.btn;
 stop();
 if(g.fold){
  if(x<0||x>414||y<B-80||y>B+424)return note('已取消这次折叠');
  if(g.dir)doMove(g.dir);else if(!g.moved)note('按住向里滑，松手折被子');
 }else if(button&&target(x,y)?.key===button.key){
  A.play('tap');button.fn()
 }
}
function keys(e){
 if(P.paused||busy||ani||grab||e.repeat)return;
 if(e.key==='Escape'){e.preventDefault();if(modal){let b=hit.find(x=>x.key==='close'||x.key==='home');if(b)b.fn()}else if(screen==='play')modalOpen('pause');return}
 if(modal)return;
 A.unlock();if(screen==='home'){if(e.key==='Enter')resume();return}
 const d={ArrowRight:'L',ArrowLeft:'R',ArrowDown:'U',ArrowUp:'D',' ':'S'}[e.key];
 if(d){e.preventDefault();doMove(e.shiftKey&&d!=='S'?d.toLowerCase():d)}else if(e.key.toLowerCase()==='z')undo();else if(e.key.toLowerCase()==='h')oneHint()
}
function init(){
 load();resize();
 P.onLife(v=>{A.pause(v);if(v)stop();else dirty=true});
 P.onConsent(ok=>{if(ok&&seenConsent&&volatile)reconcile();seenConsent=true;dirty=true});
 P.onCloud(k=>{
  if(k==='ok'&&!busy)speak('云档已备份');
  if(k==='conflict')speak('云端档案已变化，请重新读取');
  if(k==='error'||k==='unavailable')speak('云档未备份，请重试');
  if(k==='expired'){cloudCandidate=null;if(['cloud','push','pull'].includes(modal))modalOpen('settings');deferredCloud=true;dirty=true}
 });
 w.addEventListener('pair-reset',()=>{resetting=true});
 w.addEventListener('resize',resize);w.addEventListener('orientationchange',resize);w.addEventListener('blur',stop);
 w.addEventListener('keydown',keys);cv.addEventListener('pointerdown',down);cv.addEventListener('pointermove',move);cv.addEventListener('pointerup',up);
 cv.addEventListener('pointercancel',stop);cv.addEventListener('lostpointercapture',stop);cv.addEventListener('contextmenu',e=>e.preventDefault());
 $('room').style.backgroundImage='url("'+I.table.src+'")';
 paintAll(now());$('load').style.display='none';frame=requestAnimationFrame(tick)
}
let loaded=0;
function boot(){
 const sources=w.PAIR_ASSETS||{home:'art/home.webp',table:'art/table.webp',buttons:'art/buttons.webp',socks:'art/socks.webp',logo:'art/logo.webp'};
 Promise.all(Object.keys(sources).map(n=>new Promise((ok,no)=>{let img=I[n]=new Image();img.onload=()=>{$('progress').style.width=(++loaded*20)+'%';ok()};img.onerror=no;img.src=sources[n]}))).then(init).catch(err=>{
  console.error('一折成双启动失败',err);$('message').textContent='资源加载失败，点此重新铺床';$('load').onclick=()=>location.reload()
 })
}
boot()
})(window)
