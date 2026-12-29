(() => {
'use strict';
const $=id=>document.getElementById(id), bind=(id,fn)=>$(id).onclick=fn;
const {clamp,mix,smooth,rate,wrap}=Ease;
const icons={
 play:'<path d="m3 3 13 13m2 2 3 3-1 1-3-3M3 21l4-4M9 15 21 3M3 20l1 1M18 8l2 2M4 3l-1 1"/><circle cx="12" cy="4" r="2"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 school:'<path d="m1 9 11-5 11 5-11 5-11-5ZM5 11v6q7 5 14 0v-6m3-1v6"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3zm13 0 6 6m0-6-6 6"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
 settings:'<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
 reload:'<path d="M4 11a8 8 0 1 1 2 6M4 4v7h7"/>',
 undo:'<path d="M9 5 3 11l6 6M3 11h11q7 0 7 8"/>',
 book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14"/>',
 aim:'<circle cx="12" cy="12" r="7.4"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
 gem:'<path d="M4 20 15 9M13 7l4 4M15.500 8.500l3-3M18 3.500v-2M20.500 6h2M20 4l1.300-1.300"/>',
 walk:'<circle cx="13" cy="4" r="2"/><path d="m9 21 3-6-2-4 1-4 3 1 2 4 3 1M10 11l-3 2v3m5-1 3 2 1 4"/>',
 auto:'<path d="M20 12a8 8 0 0 1-14.300 4.900M4 12a8 8 0 0 1 14.300-4.900"/><path d="M18.500 2.800v4.400h-4.400M5.500 21.200v-4.400h4.400"/><circle cx="12" cy="12" r="1.700" fill="currentColor"/>',
 top:'<rect x="2" y="6" width="20" height="12" rx="2.5"/><path d="M12 6v2m0 8v2"/><circle cx="8" cy="12" r="1.3" fill="currentColor"/><circle cx="16" cy="11" r="1.3" fill="currentColor"/>',
 cue:'<path d="M4 20 19 5" stroke-width="2.600"/><path d="m17.500 4 2.500 2.500"/>',
 hit:'<circle cx="17" cy="7" r="4.2" fill="currentColor"/><path d="m2 20 9-8 1 1-8 9z"/>',
 pen:'<path d="M4 20l1-4.500L16.500 4 20 7.500 8.500 19z"/><path d="m14 6.500 3.500 3.500"/>',
 cup:'<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 5.500H3.500V7A3.500 3.500 0 0 0 7 10.500M17 5.500h3.500V7a3.500 3.500 0 0 1-3.500 3.500M12 14v3.500M8 20.500h8M9.500 20.500c0-2 1-3 2.500-3s2.500 1 2.500 3"/>',
 star:'<path d="m12 3 2.700 5.800 6.300.800-4.600 4.300 1.200 6.200L12 17.100 6.400 20.100l1.200-6.200L3 9.600l6.300-.800z" fill="currentColor"/>',
 film:'<path d="M4 12a8 8 0 1 0 3-6.200M4 4v5h5"/><path d="M10.500 9v6l5-3z" fill="currentColor"/>',
 coin:'<circle cx="12" cy="12" r="9" fill="#e9bf57" stroke="#8a6416"/><path d="M12 7.500v9M9.500 9.500h3.700a1.800 1.800 0 0 1 0 3.600H9.500" stroke="#6b4a0c"/>',
 shop:'<path d="M4 9h16l-1 11H5zM8 9V7a4 4 0 0 1 8 0v2"/>',
 online:'<path d="M2 9a15 15 0 0 1 20 0M5.500 12.700a10 10 0 0 1 13 0M9 16.300a5 5 0 0 1 6 0"/><circle cx="12" cy="19.500" r="1" fill="currentColor"/>',
 eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
 leave:'<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',
 save:'<path d="M12 4v11m-5-4.500 5 5 5-5M5 20h14"/>',down:'<path d="m6 9 6 6 6-6"/>',up:'<path d="m6 15 6-6 6 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',check:'<path d="m4 13 5 5 11-12"/>',
 chalk:'<path d="M5 10.500 12 7l7 3.500v6L12 20l-7-3.500z"/><path d="m5 10.500 7 3.500 7-3.500M12 14v6"/><path d="M12 10.500a2.200 1 0 1 0 .01 0" fill="currentColor"/>',
 home:'<path d="M3 11.500 12 4l9 7.500M6 10v10h4.500v-6h3v6H18V10"/>',two:'<circle cx="8" cy="7" r="3"/><circle cx="16.500" cy="8" r="2.500"/><path d="M2.500 20c0-4 2.300-6.500 5.500-6.500s5.500 2.500 5.500 6.500M15 13.800c3.700-.8 6.500 1.700 6.500 6.200"/>',
 repeat:'<path d="M4 11V9a3 3 0 0 1 3-3h12m-3-3 3 3-3 3M20 13v2a3 3 0 0 1-3 3H5m3-3-3 3 3 3"/>',
 lift:'<path d="M7 17 19 4" stroke-width="2.600"/><circle cx="5" cy="19.500" r="2" fill="currentColor"/><path d="M12.500 20a8 8 0 0 0 7-6m0 0 1.500 3m-1.500-3-3 1.500"/>',
 lock:'<rect x="5" y="10.500" width="14" height="10" rx="2.500"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3M12 14.500v2.500"/>',
 flag:'<path d="M6 21V4M6 5h12l-3 4.200 3 4.300H6"/>',
 shield:'<path d="M12 3 5 6v5.500c0 4.600 2.900 7.800 7 9.500 4.100-1.700 7-4.900 7-9.500V6z"/><path d="m8.800 12 2.300 2.300 4.200-4.500"/>',
 fast:'<path d="M3 5v14l9-7zM12 5v14l9-7z" fill="currentColor"/>',
 demo:'<path d="M7 4v16l13-8z" fill="currentColor"/>',edit:'<path d="M12 2v20M2 12h20M9 5l3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/>'
};
const ico=name=>'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">'+icons[name]+'</svg>';
for(const el of document.querySelectorAll('[data-icon]'))el.insertAdjacentHTML('afterbegin',ico(el.dataset.icon));
const clone=v=>JSON.parse(JSON.stringify(v)), limit=clamp;
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),towards=(p,q)=>Math.atan2(q.y-p.y,q.x-p.x);
function get(k,fallback){try{return JSON.parse(localStorage.getItem('poollab.'+k))??fallback}catch{return fallback}}
function put(k,v){try{localStorage.setItem('poollab.'+k,JSON.stringify(v))}catch{}}
const pref=Object.assign({name:'',names:['Cơ thủ 1','Cơ thủ 2'],race:3,breaks:'alt',sound:true,guide:true,cloth:'auto',speed:1,calls:true,home:true,level:'normal',stroke:'real',sense:'normal',invert:false,graphics:'auto',crouch:'low',chalk:true,pace:1,mode:'',foe:'son',avatar:'toi',called:{},ways:{}},get('prefs2',{}));
if(!(pref.cloth in Table.cloths))pref.cloth='auto';
for(const k of['foe','avatar'])pref[k]=globalThis.PoolBuild?.moved?.[pref[k]]||pref[k];
if(!(pref.foe in Catalog.people))pref.foe='son';if(!(pref.avatar in Catalog.people))pref.avatar='toi';
// The own player with glasses came with version 2.9; before it everybody began as Đăng Nhím.
if(!pref.own){pref.own=true;if(pref.avatar==='dang')pref.avatar='toi'}
// Players got other names and codes in 2.12; the test build brings a list of the old ones.
for(const [a,b] of Object.entries(globalThis.PoolBuild?.moved||{}))for(const k of['called','ways'])if(a in pref[k]){pref[k][b]??=pref[k][a];delete pref[k][a]}
const savePrefs=()=>put('prefs2',pref);
const APP=Object.assign({name:'PoolLab',version:'2.19.1',site:''},globalThis.PoolBuild),WEB=/^http/.test(location.protocol);
const updateWeb=WEB?'Hãy cập nhật iOS hoặc trình duyệt':'Hãy cập nhật “Android System WebView” trên CH Play';
// The real height of the window; on an iPhone 100vh also counts what the bars of Safari hide.
const tall=()=>document.documentElement.style.setProperty('--vh',innerHeight/100+'px');tall();window.addEventListener('resize',tall);
const completed=get('lessons',{}),levelName=Object.fromEntries(Object.entries(CPU.ranks).map(([k,v])=>[k,v.name]));
pref.level=CPU.rankOf(pref.level);
const rankTag=v=>v==='cn'?'Pro':'Hạng '+levelName[v];
const types=['8','9','10','6','snooker','chinese','carom','three'];
// A match is a race to so many racks. won and first count by seat; me is my seat,
// which is 1 only for the guest of an online room.
const newRace=o=>Object.assign({game:0,to:1,won:[0,0],rack:1,first:0,open:0,alt:true,level:'e',style:'even',temper:'calm',likes:[],foe:'son',guide:true,calls:false,home:false,done:false,gain:0,table:null},o);
let race=newRace(),me=0,net=null;
let state,kind='cpu',shot,history=[],count=0,li=-1,lesson=null,show=true,editing=false,report=null,botAt=0,demo=false;
let saving=null; // while a film goes to the gallery
let frame,previous=0,dirty=true,shape,trail=[],toastTimer,modal='',pendingLesson=false;
let palm=null,chalkUp=0,chalkBy=0,leap=0,late=0;
let aimTo=0,backAt=0,riseAt=0,hitAt=0,struck=null,drag=null,pinch=null,uiKey='',lastTick=0,restAt=0;
let tick0=0,slotH=0,scoreHtml='',sinceChalk=0;
const chalk={want:false,t:0,beat:0};
// The jump cue is raised only after the line has been chosen with a level cue.
let raised=false;
// Waiting: 1 is real time, more runs ahead.
const paces=[1,2,4,8];
let pace=1,home=false;
// The computer at work on its next shot, a little in every picture.
let mind=null,trick='';
// Practising one position: after every shot the balls go back to where they lay.
let drill=null;
const drills=createDrills({get,put});
const score=$('score'),shade=$('shade'),dialog=$('dialog'),table=$('surface'),pad=$('cuePad'),ruler=$('ruler'),joy=$('stickPad');
const rig=Table.rig,touches=new Map(),audio=createSound(()=>pref.sound),bell=audio.play;
// Contacts happen between two pictures: place each sound at its exact moment.
const hear=(name,speed,b)=>{if(name==='pocket')name=tableNow().pocket;const rep=film?film.report:report,run=film?film.rate:pref.speed*pace;audio.play(name,speed,{at:rep?Math.max(0,rep.elapsed-tick0)/run:0,...Table.ear(b)})};
// The last shot, kept so that it can be watched again, and the replay running now.
let last=null,film=null;
// The stroke: how far the tip is drawn back, in table units, and what moves it.
const REST=7,DRAW=112;
const stroke={phase:'idle',pull:0,to:0,peak:0,last:0,power:0,t:0,from:0,id:null,y0:0,samples:[]};
const capOf=pull=>clamp(.04+.96*Math.pow(clamp(pull/DRAW,0,1),1.3),.04,1);
const pullOf=power=>DRAW*Math.pow(clamp((power-.04)/.96,0,1),1/1.3);
const swinging=()=>stroke.phase==='auto'||stroke.phase==='push'||stroke.phase==='await';
// In a match the aiming line is agreed on beforehand: both players have it or none.
const aidsOn=()=>state.solo?show:race.guide;
// From above a match can only be looked at.
const looking=()=>rig.mode==='top'&&!state.solo&&!editing;
const isBot=()=>kind==='cpu'&&state.turn===1&&!state.over;
// The turn of the computer or of the player on the other phone.
// Looking on at a match of two others: both seats are theirs, so it is always somebody else's turn.
const watching=()=>kind==='net'&&!!net?.watch;
const away=()=>(kind==='cpu'||kind==='net')&&(state.turn!==me||watching())&&!state.over;
// The figure in the room that plays: the one opponent, or in a match looked on at the one whose turn it is.
const player=()=>Table.persons()[watching()?state.turn:0];
const live=()=>kind==='net'&&!!net;
const canAim=()=>!home&&!report&&!film&&!swinging()&&!state.over&&!away()&&!pendingLesson;
const tableNow=()=>film?.tape?Catalog.table(film.tape.mode,film.tape.table):lesson?Catalog.plain:Catalog.table(state.mode,kind==='net'?race.table:bag.using('table'));
const setTable=()=>Physics.configure(state.mode,tableNow().make);
const clothNow=()=>pref.cloth!=='auto'?pref.cloth:lesson||Catalog.pool(state.mode)?'grey':state.mode==='carom'||state.mode==='three'?'blue':'pine';
// The cue in play: my own, the one of the other phone, or one that suits the computer.
function clubOf(what=shot.kind||'play'){
 if(what==='masse')what='play'; // struck with the playing cue
 const list=Catalog.cues[what]||Catalog.cues.play;
 if(!away())return bag.item(what in Catalog.cues?what:'play');
 return foeCue(what)
}
function foeCue(what,cues=net?.cues){
 const list=Catalog.cues[what]||Catalog.cues.play;
 return kind==='net'?list[cues?.[what]]||Object.values(list)[0]:what==='play'?list[Catalog.people[race.foe]?.cue]||list[{e:'p314',d:'p314',c:'z3',b:'cynergy',a:'ignite',cn:'revo'}[race.level]]||list.ngocmy:Object.values(list)[0]
}
const force=v=>lesson||isBot()?null:{force:v.force,spin:v.spin};
const cue=()=>state.balls.find(b=>b.id===state.cueId);
const isPool=()=>Physics.corner>0&&state.mode!=='snooker';
// What the key beside the cue offers. The break cue is not among them: it comes out for the break by itself.
const shotNames={play:'Bắn thường',break:'Phá bi',jump:'Nhảy bi',masse:'Masse'};
// The strokes with a raised cue, and its slope in radians as the solver wants it.
const tilted=(k=shot.kind)=>k==='jump'||k==='masse',slopeOf=(s=shot,c=cue())=>+PoolStick.steep(c,s).toFixed(4);
// Where the cue ball may stand for the break: behind the line, or in the D.
const zone=()=>!state.opening||!Physics.corner||lesson||state.mode==='practice'?'':state.mode==='snooker'?'D':'line';
const stock=()=>isPool()&&zone()?'break':'play';
// In the practice room every ball may be moved before every shot, from where one stands:
// the cue ball at once, the others after a short press, so that aiming never moves them.
const roams=()=>(kind==='practice'||kind==='solo')&&!lesson&&!state.over;
const placing=()=>!!(state.inHand||zone()||roams());
const crouch=()=>rig.crouch({low:4.2,mid:7.5,high:12}[pref.crouch]||4.2);
const idBall=id=>state.balls.find(b=>b.id===id);
const nameOf=id=>watching()?net.sides[id].name:kind==='net'&&race.names?race.names[id]:kind==='local'?pref.names[id]:id===me?'Bạn':kind==='net'?net?.name||race.rival||'Đối thủ':called(race.foe);
// People keep the name they were given by the player, also on their back.
// Names once saved cut short, such as “Dương Quốc Hoà”, are whole again.
const called=id=>{const own=pref.called[id],born=Catalog.people[id]?.name;return own&&!(own.length>=14&&born?.startsWith(own))?own:born||'Máy'};
// How somebody plays: as told in the catalogue, or as the player has set it.
const natural=foe=>{const p=Catalog.people[foe];return{style:p.style,temper:p.temper||'calm',likes:[...p.likes||[]]}};
const wayOf=foe=>{const w={...natural(foe),...pref.ways[foe]};return{style:w.style in CPU.styles?w.style:'even',temper:w.temper in CPU.tempers?w.temper:'calm',likes:(Array.isArray(w.likes)?w.likes:[]).filter(k=>k in CPU.likings)}};
const dealt=(foe=pref.foe)=>{const p=Catalog.people[foe];return{foe,level:p.league==='pro'?p.level:pref.level,...wayOf(foe)}};
// Names come from people, also from the other phone: plain letters only.
const tidy=(s,other='',long=14)=>String(s??'').replace(/[<>&"'`\\]/g,'').replace(/\s+/g,' ').trim().slice(0,long)||other;
const ballTag=n=>'<span class="ball '+(n>8?'stripe':'')+'" style="--color:'+Table.colors[n>8?n-8:n]+';--cap:'+Table.worn().cap+';--plate:'+Table.worn().plate+';--ink:'+Table.worn().ink+'"><i>'+n+'</i></span>';
const label=m=>Number(m)?'Pool '+m+' bi':Rules.info[m].name;
// Safari lets sound start only at the end of a touch.
for(const e of['pointerdown','touchend','click'])document.addEventListener(e,audio.unlock,{passive:true});
for(const e of['gesturestart','gesturechange'])document.addEventListener(e,v=>v.preventDefault(),{passive:false});
const reel=createReel({get,put});
const bag=createBag({get,put,ico,openBox,close,notice,bind,bell,
 // another: the table, the room or the balls differ from those on screen. done: back to the game.
 redraw(another,done){
  if(another){if(done){if(kind!=='net'&&!lesson&&!report&&!swinging()){setTable();dirty=true}layout();refresh();if(home)paintHome()}else Table.size({mode:'8',cloth:pref.cloth!=='auto'?pref.cloth:'grey',graphics:pref.graphics,table:Catalog.table('8',bag.using('table')),arena:bag.using('arena'),balls:bag.item('balls')})}
  restAt=performance.now()+900;request(false)
 },
 person:{name:k=>called(k),mine:()=>pref.avatar,foe:()=>pref.foe,set(what,k){if(what==='mine')pref.avatar=k;else pref.foe=k;savePrefs();notice('')}},
 changed(what){
  if(what==='list'){allowed();if(!bag.showing&&kind!=='net'&&!lesson&&!report&&!swinging()){setTable();layout();dirty=true}if(home)paintHome();return}
  if(bag.showing){request(false);return}
  if(what==='table'&&kind!=='net'&&!lesson&&!report&&!swinging()){setTable();dirty=true}
  if(what==='table'||what==='arena'||what==='balls'){layout();refresh()}else request()
 },
 tryOut(what,item){
  if(live()){bag.endTrial();notice('Đang đấu online nên chưa thử được.');return}
  if(what==='break')loadMatch('9','solo');else loadMatch('practice','practice');
  if(what==='jump'){shot.kind='jump';raised=false;rig.nod(0);refresh()}
  notice('Đang dùng thử '+item.name+'.',3200)
 }});
function save(){if(!watching()&&!film?.held&&!lesson&&!report&&!swinging())put('match',{state,kind,shot,count,race,me,drill,history:kind==='net'?[]:history.slice(-4),net:net&&kind==='net'?{code:net.link.code,host:net.host,id:net.id,name:net.name,cues:net.cues,rank:net.rank||null,when:Date.now()}:null})}
function layout(){if(bag.showing)return;slotH=0;Table.size({mode:state.mode,cloth:clothNow(),graphics:pref.graphics,table:tableNow(),arena:lesson?'club':film?.tape?.arena in Catalog.arenas?film.tape.arena:bag.using('arena'),balls:bag.item('balls')});request()}
function request(recalc=true){if(recalc)dirty=true;if(!frame&&!saving)frame=requestAnimationFrame(loop)}
function notice(msg,duration=2450){
 if(home)msg='';
 clearTimeout(toastTimer);if(msg)$('notice').textContent=msg;$('notice').classList.toggle('on',!!msg);
 if(msg)toastTimer=setTimeout(()=>$('notice').classList.remove('on'),duration)
}
// Start of a rack or lesson: fade in from black behind the cue ball.
let cuesAt=0;
function enter(headAt=1){
 leaveHome();
 // The other cues of this match are painted before anybody reaches for them.
 clearTimeout(cuesAt);cuesAt=setTimeout(()=>{if(home||!isPool())return;for(const it of [kind==='cpu'||kind==='net'?foeCue('play'):null,bag.item('jump'),bag.item('break')])if(it)CueArt.skin(THREE,it,false)},1500);
 const veil=$('veil');
 veil.classList.add('on');
 layout();aimTo=shot.angle;
 rig.freeze(false);
 rig.go(away()?'view':'aim',{angle:shot.angle,headAt,instant:true});rig.pinch(1);rig.again(); // the zoom of before is gone, and nobody has turned the picture yet
 if(!away()&&!lesson)askChalk();
 requestAnimationFrame(()=>requestAnimationFrame(()=>veil.classList.remove('on')))
}
function spinName(s){
 const xp=Math.round(Math.abs(s.sx)*100),yp=Math.round(Math.abs(s.sy)*100);
 return [xp?(s.sx<0?'Trái ':'Phải ')+xp+'%':'',yp?(s.sy<0?'Dưới ':'Trên ')+yp+'%':''].filter(Boolean).join(' · ')||'Chính tâm'
}
// A rail or a ball behind the cue ball keeps the tip up. shot.want is what the player asked
// for: it comes back as soon as there is room again.
const tipWay={};
const tipLow=(s=shot)=>cue().out?-2:PoolStick.lowest(cue(),s,state.balls,Physics.r,tipWay);
function tipRule(){
 const low=tipLow();shot.want??=shot.sy;
 const sy=Math.max(shot.want,low);if(Math.abs(sy-shot.sy)<.004)return;
 const up=sy>shot.sy;shot.sy=+sy.toFixed(3);dirty=true;spinDot();
 const key=tipWay.ball?'ballTip':'railTip';
 if(up&&low>(tipWay.ball?-.2:.35)&&!shot.told&&!lesson&&get(key,0)<6){shot.told=true;put(key,get(key,0)+1);notice(tipWay.ball?'Có bi nằm sát sau bi cái: phải gác cơ qua bi đó nên không chạm thấp được.':'Bi cái sát băng: đầu cơ phải chạm phần trên của bi.',2800)}
}
function spinDot(){
 for(const el of document.querySelectorAll('.cueball i')){el.style.left=(50+shot.sx*25)+'%';el.style.top=(50-shot.sy*25)+'%'}
}
// Six, nine and ten ball: both play the same balls, so there is one row of them in
// the middle. The ball to be hit first is marked, the ones that are down are faint.
const shared=()=>['6','9','10'].includes(state.mode);
// The balls as they lie right now: in a film those of the film. down tells when one falls.
const lying=()=>film?film.balls:state.balls,downOf=()=>lying().reduce((n,b)=>b.out?n|1<<b.id:n,0);
let down=0;
function rowOf(){
 const next=state.over&&!film?0:Math.min(...lying().filter(b=>b.id&&!b.out).map(b=>b.id));
 return '<div class="slots row" aria-label="Bi còn lại">'+lying().filter(b=>b.id).map(b=>'<span class="slot '+(b.out?'gone':b.id===next?'next':'')+'">'+ballTag(b.id)+'</span>').join('')+'</div>'
}
function person(i,side){
 const group=state.groups[i],pts=state.score[i];
 let sub=shared()?'':'<div class="detail">'+pts+' điểm</div>';
 if(state.mode==='8'||state.mode==='chinese'){
  let cells='';
  for(let j=1;j<=7;j++){const id=j+(group==='Sọc'?8:0);cells+='<span class="slot '+(group&&lying().find(b=>b.id===id).out?'gone':'')+'">'+(group?ballTag(id):'')+'</span>'}
  sub='<div class="slots">'+cells+'</div>'
 }
 const badge=group||(i===1&&kind==='cpu'?rankTag(race.level):''),won=race.to>1?'<b class="won">'+race.won[i]+'</b>':'';
 return '<div class="player p'+side+(state.turn===i?' active':'')+'">'+(side===2?won:'')+'<div class="who"><div class="pname">'+nameOf(i)+(badge?'<small>'+badge+'</small>':'')+'</div>'+sub+'</div>'+(side===1?won:'')+'</div>'
}
// Rewrite the scoreboard only when it says something new.
function board(html,wire){if(html===scoreHtml)return;scoreHtml=html;score.innerHTML=html;wire()}
function refresh(){
 spinDot();
 const training=kind==='practice'||kind==='solo';
 if(film?.tape){
  const f=film,r=f.rec.rec,t=f.tape,tag=r.t?.length?r.t.join(' · '):r.m;
  board('<div class="mode both"><b>'+(f.what==='best'?ico('star')+'Highlight':f.what==='all'?'Cả trận':'Ván '+r.r)+'</b><small><b class="gold">'+t.names[r.w]+'</b> · '+tag+(f.what===r.r?'':' · Ván '+r.r)+'</small>'+(shared()?rowOf():'')+'</div>',()=>{})
 }else if(lesson){
  board('<div class="lessonTitle"><button id="lessons">'+(li+1)+'. '+lesson.title+ico('down')+'</button><span>'+lesson.summary+'</span></div><button id="method" class="secondary">'+ico('book')+'Cách đánh</button><button id="watch" class="secondary">'+ico('demo')+'Xem mẫu</button>',()=>{bind('lessons',academy);bind('method',()=>teach(li));bind('watch',example)});
  $('watch').disabled=!!(report||film||swinging())
 }else if(training){
  board('<div class="mode'+(shared()?' both':'')+'"><button id="pick">'+(kind==='solo'?label(state.mode):drill?.name||'Tập tự do')+ico('down')+'</button><small>'+(drill?(Physics.corner?'Vào ':'Ăn điểm ')+drill.made+' / '+drill.shots+' cú'+(drill.run>1?' · '+drill.run+' cú liền':''):(shared()?'':state.score[0]+' điểm · ')+count+' cú'+(kind==='solo'?' · '+state.target:''))+'</small>'+(shared()?rowOf():'')+'</div><div class="practiceActions"><button id="again1" class="secondary'+(drill?' on':'')+'" aria-pressed="'+!!drill+'"'+(editing?' hidden':'')+'>'+ico('repeat')+'Lặp lại</button><button id="move" class="'+(editing?'primary':'secondary')+'">'+ico(editing?'check':'edit')+(editing?'Xong':'Xếp bi')+'</button><button id="shuffle" class="secondary">'+ico('reload')+'Đổi thế</button></div>',()=>{bind('pick',()=>matches(true));bind('shuffle',shuffle);bind('again1',repeat);
  bind('move',()=>{if(editing)finishEdit();else if(canAim()){editing=true;if(rig.mode!=='top')rig.go('aim',{angle:shot.angle,headAt:1});raised=false;notice(kind==='practice'?'Kéo bi trên bàn. Chạm vào khay để thêm hoặc bớt bi.':'Kéo từng bi đến vị trí bạn muốn.');refresh()}})});
 }else{
  const lost=kind==='net'&&(!net||net.link.state!=='live'),clock=kind==='net'&&!lost&&!state.over&&!report&&!swinging()?' · '+Math.ceil(timeLeft())+' s':'';
  const sub=lost?'Mất kết nối, đang nối lại…':state.over?race.done||race.to===1?'Hết trận':'Hết ván':report||swinging()?'Đang đánh':away()?watching()?nameOf(state.turn)+' đang ngắm':shared()?'Đối thủ ngắm':nameOf(1-me)+' đang ngắm':state.inHand?'Kéo bi cái để đặt':shared()?'Lượt bạn':state.target;
  board(person(me,1)+'<div class="mode'+(shared()?' both':'')+'"><button id="pick">'+label(state.mode)+(race.to>1?' · Chạm '+race.to:'')+ico('down')+'</button><small>'+sub+clock+fans()+'</small>'+(shared()?rowOf():'')+'</div>'+person(1-me,2),()=>bind('pick',()=>live()?roomInfo():matches()))
 }
 tray();
 $('legend').hidden=!state.solo||!show||editing||!!report||!!film||pendingLesson;
 $('landKey').hidden=shot.kind!=='jump';if(tilted())paintTilt();
 $('homeSound').innerHTML=$('sound').innerHTML=ico(pref.sound?'sound':'mute');$('sound').setAttribute('aria-pressed',String(pref.sound));
 $('guide').hidden=!state.solo;$('guide').classList.toggle('active',aidsOn());$('guide').setAttribute('aria-pressed',String(aidsOn()));
 $('undo').hidden=kind==='net';$('undo').disabled=!!(swinging()||report||film)||(!lesson&&!history.length);
 const action=film||watching()?'':pendingLesson?'Thử lại':state.over?race.done||state.solo?'Ván mới':'Ván tiếp':'';
 $('action').hidden=!action;$('action').textContent=action;
 request()
}
// Who is seen at the table: the opponent, and in the views from outside also oneself.
// The two of them in a film: the one who shoots bends down at once, the other waits.
const slotOf=seat=>watching()?seat:seat===me?1:0;
function castFilm(){
 const f=film,r=f.rec,t=f.tape;if(lesson||state.solo&&!t)return[];
 const ids=t?t.people:watching()?net.sides.map(s=>s.who):me?[kind==='net'?net?.who||'khai':race.foe,pref.avatar]:[pref.avatar,kind==='cpu'?race.foe:kind==='net'?net?.who||'khai':pref.foe],out=[null,null],fresh=f.fresh>0;
 for(const seat of[0,1]){const on=seat===r.w;out[slotOf(seat)]={who:ids[seat] in Catalog.people?ids[seat]:'khai',name:t?t.names[seat]:nameOf(seat),turn:on,aims:on,swing:on&&!!f.report,busy:!!f.report,jump:fresh,sits:true,club:on?r.item:null}}
 if(f.fresh&&out.every((p,i)=>Table.persons()[i]?.who===p.who))f.fresh--;
 follow(Table.persons()[slotOf(r.w)],true);return out
}
// Back to the picture that follows the player by itself, after turning or zooming.
function watchAgain(){
 if(!film&&!away())rig.go('view',{from:shot.angle,time:.7});else{rig.again();if(rig.mode!=='view')rig.go('view')}
 refresh();request(false)
}
/* What the camera should know of the person at the table (camera.js, follow3): where the
   player is and goes, the line of the shot, and what is going on. */
function follow(p,turn){
 if(!turn||!p?.visible||rig.mode!=='view'){rig.guest(null);rig.watch(null);return}
 const plan=p.act.plan,rolls=film?!!film.report&&film.t-film.at>.55:!!report&&performance.now()-hitAt>420,c=film?film.struck||film.balls.find(b=>b.id===film.rec.q):report?struck||cue():cue(),w=plan?plan.angle+p.act.off:null;
 const balls=film?film.balls:state.balls,h=w==null?null:[Math.cos(w),Math.sin(w)],on=h&&balls.filter(b=>!b.out&&b.id!==c.id).map(b=>({b,d:(b.x-c.x)*h[0]+(b.y-c.y)*h[1],s:Math.abs((b.y-c.y)*h[0]-(b.x-c.x)*h[1])})).filter(v=>v.d>0&&v.s<3.4*Physics.r).sort((a,b)=>a.d-b.d)[0],long=on?Math.min(on.d,430):200;
 rig.guest({x:(plan?plan.stand:p.place)[0],y:p.high,z:(plan?plan.stand:p.place)[1]});
 rig.watch({stage:p.act.doing==='show'&&p.act.fuss>.2?'show':rolls?'roll':p.act.bend>.02||p.act.sight>.35?'aim':'walk',place:p.place,dest:plan?plan.stand:p.act.way?.to||null,head:p.top,elbow:p.elbow,ball:[c.x,c.y],angle:w,aim:h?[c.x+h[0]*long,c.y+h[1]*long]:null,balls:balls.filter(b=>!b.out)})
}
// Where a player stands for a shot, and where the last one of one's own was played from.
const behind=(c,a)=>[c.x-330*Math.cos(a),c.y-330*Math.sin(a)];
// Two others at the table: the one who plays, and the one who waits in the chair or shows a cue.
function seats(held){
 const wait=stroke.phase==='await',swing=!wait&&(swinging()||held);
 return[0,1].map(seat=>{
  const turn=!state.over&&seat===state.turn,far=turn?net.pose:net.idle,busy=turn&&swing,does=busy||report&&turn?'':far?.does||'';
  return{who:net.sides[seat].who,name:nameOf(seat),turn,aims:turn&&(wait||busy||!report&&!!far&&!far.stands),swing:busy,to:null,near:turn?report?null:far?.at||behind(cue(),shot.angle):far?far.at:null,sits:turn||!far,busy:!!report,
   club:does==='show'&&far.item||(turn?clubOf():null),what:does==='show'?far.what:null,does,show2:does==='show'?far:null,facing:does==='show'?far.face:null,sight:0,jump:turn&&leap>0&&!busy,pace:wait?2.4*pace:pace}
 })
}
function cast(held){
 if(film&&!home)return castFilm();
 const foe=home?pref.foe:lesson?null:kind==='cpu'?race.foe:kind==='net'?net?.who||'khai':null,list=[];
 if(watching()&&!home){list.push(...seats(held));if(leap>0)leap--}
 else if(foe){
  const turn=!home&&away(),wait=stroke.phase==='await',busyCue=!wait&&(swinging()||held),idle=!turn&&kind==='net'&&!home?net?.idle:null,far=idle||(kind==='net'?net?.pose:null),does=idle?'show':!turn||busyCue||report?'':kind==='net'?far?.does||'':chalkUp>0?'chalk':'';
  list.push({who:foe,name:kind==='net'&&!home?nameOf(1-me):called(foe),turn,aims:turn&&(wait||busyCue||kind==='net'&&!report&&!!far&&!far.stands||kind!=='net'&&!mind&&!!botAt&&!(chalkUp>0)),swing:busyCue,to:isBot()&&!busyCue?aimTo:null,near:idle?idle.at:turn&&!report?far?.at||behind(cue(),shot.angle):null,sits:!home&&!idle,busy:!!report,club:does==='show'&&far.item||(turn?clubOf():null),what:does==='show'?far.what:null,
   does,show2:does==='show'?far:null,facing:does==='show'?far.face:null,sight:kind==='net'?0:.45,jump:leap>0&&!busyCue,pace:wait?2.4*pace:pace});
  if(leap>0)leap--
 }
 follow(player(),!!foe&&!home&&away());
 // Oneself: only the arms and the cue in them, seen through one's own eyes.
 if(palm)list[1]={who:pref.avatar,name:tidy(pref.name,'PoolLab'),turn:false,aims:false,inside:true,at:palm.at,facing:palm.at[2],does:palm.off?'':'show',show2:palm,club:palm.item,what:palm.what,pace:1};
 return list
}
// Classes on <body> decide which controls exist. Touch the DOM on change only.
let uiPull=false;
function syncUI(){
 const busy=!canAim(),low=rig.headTo<.5,pull=stroke.phase==='hold'&&stroke.pull>(uiPull?.5:3);
 const cues=isPool()&&!lesson,which=shot.kind||'play';
 const waits=waiting(),jump=tilted(which)&&!busy&&!editing&&rig.mode==='aim';
 const again=!!last&&!report&&!film&&!swinging()&&!editing;
 const say=saying()&&!busy&&!editing&&rig.mode!=='walk';
 const auto=(busy&&!editing&&(away()||!!report)||!!film)&&!home;
 const back=!!state.offer&&!busy&&!editing,give=giving()&&!editing;
 const key=[watching(),auto,rig.turned,!!palm,palm?.off,back,give,say,state.push,plea.push,plea.id,plea.pocket,state.calls,rig.mode,busy,editing,low,pull,cues,which,again,!!film,film?.rate,film?.i,film?.list.length,looking(),home,waits,pace,jump,raised].join();
 if(key===uiKey)return;
 uiKey=key;uiPull=pull;
 $('cueView').hidden=watching();$('waitKeys').hidden=!waits;for(const b of $('waitKeys').children)b.classList.toggle('selected',+b.dataset.pace===pace);
 $('raise').hidden=!jump;$('raise').classList.toggle('call',!raised);$('tilt').hidden=!jump;if(jump)$('raise').lastElementChild.textContent=raised?'Hạ cơ':'Dựng cơ';
 $('backBtn').hidden=!back;$('grantBtn').hidden=!give;$('pushBtn').hidden=!say||!state.push;$('pushBtn').classList.toggle('active',plea.push);$('pushBtn').setAttribute('aria-pressed',String(plea.push));
 $('callBtn').hidden=!say||!state.calls||plea.push;if(!$('callBtn').hidden){$('callBtn').firstElementChild.innerHTML=callMap(plea.pocket);$('callBtn').lastElementChild.textContent='Bi '+plea.id}
 $('replay').hidden=!again;$('film').hidden=!film;$('filmPrev').hidden=$('filmNext').hidden=!film||film.list.length<2;if(film){$('filmPrev').disabled=film.i<1;$('filmNext').disabled=film.i>=film.list.length-1;$('filmTitle').textContent=film.list.length>1?film.i+1+' / '+film.list.length:'Xem lại'}
 for(const b of document.querySelectorAll('[data-rate]'))b.classList.toggle('selected',+b.dataset.rate===film?.rate);
 $('palm').hidden=!palm||!!palm.off;$('cueBtn').hidden=!cues||stock()==='break';$('cueBtn').lastElementChild.textContent=shotNames[which];$('cueBtn').classList.toggle('active',tilted(which));
 if(busy||editing||rig.mode==='walk')$('cueMenu').hidden=true;
 for(const b of document.querySelectorAll('[data-cue]'))b.classList.toggle('selected',b.dataset.cue===which);
 document.body.className=[home?'home':'',rig.mode,looking()?'look':'',busy?'busy':'',editing?'edit':'',pull?'pulling':'',film?'film':''].filter(Boolean).join(' ');
 const on=rig.mode==='view'&&!rig.turned;$('autoBtn').hidden=!auto;$('autoBtn').classList.toggle('active',on);$('autoBtn').setAttribute('aria-pressed',String(on));
 $('topBtn').classList.toggle('active',rig.mode==='top');$('walkBtn').classList.toggle('active',rig.mode==='walk');
 $('headBtn').innerHTML=ico(low?'up':'down')+'<span>'+(low?'Đứng lên':'Cúi ngắm')+'</span>'
}
let padAt='';
function syncPad(){
 // Reading a size here every frame would force the page to lay itself out.
 if(!slotH)slotH=pad.querySelector('.slot').clientHeight;
 const live=stroke.phase==='hold'||swinging(),k=stroke.pull/DRAW,at=(k*slotH*.70).toFixed(1);
 if(at!==padAt){padAt=at;$('grip').style.transform='translateY('+at+'px)';$('fill').style.transform='scaleY('+Math.max(0,k*.70/.78).toFixed(4)+')'}
 const text=live&&stroke.pull>3||stroke.phase==='follow'?Math.round(shot.power*100)+'%':'';
 if($('amount').textContent!==text)$('amount').textContent=text;
 const deg=((((shot.angle*180/Math.PI)%360)+540)%360-180).toFixed(2).replace('.',',')+'°';
 if($('degrees').textContent!==deg){$('degrees').textContent=deg;ruler.firstElementChild.style.transform='translateX('+(-shot.angle*2400%10).toFixed(2)+'px)'}
}
function resetMotion(){
 show=true;raised=false;pace=1;palm=null;rig.palm(null);chalkUp=0;hush();mind=null;trick='';touches.clear();drag=pinch=null;report=film=last=null;rig.foot(.93);botAt=riseAt=backAt=0;struck=null;previous=0;demo=editing=pendingLesson=false;trail=[];shape=null;chalk.want=false;chalk.t=0;$('cueMenu').hidden=true;
 Object.assign(stroke,{phase:'idle',pull:0,to:0,peak:0,last:0,id:null});Table.drops().length=0;notice('')
}
// Somebody the owner of the game has shut again cannot be picked any more.
function allowed(){let was=pref.foe+pref.avatar;if(!bag.has('people',pref.foe))pref.foe='son';if(!bag.has('people',pref.avatar))pref.avatar='toi';if(was!==pref.foe+pref.avatar)savePrefs()}
function loadMatch(m='8',type='cpu',rules={}){
 // A match under way waits while somebody practises or plays online.
 if(type==='cpu'||type==='local')put('kept',null);
 else if(!lesson&&unfinished()&&!state.solo&&kind!=='net')put('kept',get('match',null));
 if(net&&type!=='net')hangUp();
 if(type!=='practice'&&type!=='solo')bag.endTrial();
 kind=type;if(type!=='net')me=0;
 race=newRace({to:pref.race,alt:pref.breaks==='alt',...dealt(),guide:pref.guide,calls:pref.calls,home:pref.home,...rules});
 if(type==='practice'||type==='solo')race.to=1;
 rackUp(m)
}
// The next rack of the match, or a new match between the same players.
function nextRack(){
 if(kind==='practice'&&state.setup){lay({balls:state.setup,once:true});return}
 if(race.done||state.solo){const open=state.solo?0:1-race.open;race=newRace({...race,id:0,game:race.game+1,won:[0,0],rack:1,first:open,open,done:false})}
 else{race.first=race.alt||state.winner===null?1-race.first:state.winner;race.rack++}
 rackUp(state.mode)
}
function rackUp(m){
 close();resetMotion();drill=null;lesson=null;li=-1;
 state=Rules.start(m,kind==='practice'||kind==='solo',race.first,kind==='practice'||kind==='solo'?{}:race);setTable();history=[];count=0;
 shot={angle:0,power:.5,sx:0,sy:0,kind:stock()};
 if(m==='practice'){const b=idBall(1);b.y=224;
  const a=towards(b,{x:1000,y:0});
  shot.angle=towards(cue(),{x:b.x-2*Physics.r*Math.cos(a),y:b.y-2*Physics.r*Math.sin(a)})}
 else if(m==='snooker')shot.angle=.051;
 else if(!Physics.corner)shot.angle=towards(cue(),idBall(2))+.02;
 botStart();enter();refresh();save();hint();startClock()
}
function hint(){
 if(!away())setTimeout(()=>{
  if(home||away())return;
  if(roams()&&!get('roamed',false)){put('roamed',true);notice('Kéo bi cái để đặt chỗ khác. Bi mục tiêu thì giữ ngón tay một chút rồi kéo.',6500);return}
  if(get('hinted',false)){if(zone()&&!state.solo)notice(zone()==='D'?'Kéo bi cái để đặt trong vòng chữ D.':'Kéo bi cái để đặt sau vạch.',4200);return}
  put('hinted',true);
  notice(pref.stroke==='real'?'Vuốt ngang để ngắm. Kéo cơ xuống rồi đẩy lên để đánh.':'Vuốt ngang để ngắm. Kéo cơ xuống rồi thả ra để đánh.',5200)
 },900)
}
function snapshot(){history.push(clone({state,shot,count}));if(history.length>18)history.shift()}
function undo(){
 if(report||film||swinging()||kind==='net')return;
 if(lesson){loadLesson(li,shot);return}
 if(!history.length)return;
 const seen=last;resetMotion();last=seen;({state,shot,count}=history.pop());aimTo=shot.angle;if(!state.solo&&reel.tape?.id===race.id)reel.back(race.rack,count);
 rig.go(rig.mode==='top'?'top':'aim',{angle:shot.angle,headAt:rig.headTo});refresh();save();notice('Đã quay lại cú trước')
}
function moveBall(b,p){
 const r=Physics.r,x=limit(p.x,r+.3,999.7-r),y=limit(p.y,r+.3,499.7-r);
 return putBall(b,x,y)
}
function putBall(b,x,y){
 const r=Physics.r,where=b===cue()&&!editing&&!state.inHand&&kind!=='practice'?zone():'';
 if(where==='line')x=Math.min(x,250);
 else if(where==='D'){x=Math.min(x,207);const l=Math.hypot(x-207,y-250);if(l>81){x=207+(x-207)*81/l;y=250+(y-250)*81/l}}
 if(Physics.pockets.some(h=>Math.hypot(x-h.x,y-h.y)<h.r+5))return;
 if(state.balls.some(o=>o!==b&&!o.out&&Math.hypot(x-o.x,y-o.y)<2*r+.2))return;
 b.x=x;b.y=y;request()
}
function shuffle(){
 if(!canAim())return;
 snapshot();state.opening=false;
 for(const b of state.balls)if(!b.out)moveBall(b,{x:50+Math.random()*900,y:48+Math.random()*404});
 fix();
 if(state.target==='Phá bi')state.target='Bàn mở';if(!Physics.corner)state.target=state.mode==='carom'?'Chạm cả 2 bi':'Đủ 3 băng';
 autoAim();if(!editing)rig.go(rig.mode==='top'?'top':'aim',{angle:shot.angle,headAt:1});refresh();save()
}
// What lies on the table now is the position to practise.
function fix(){
 if(kind==='practice')state.setup=state.balls.filter(b=>!b.out).map(b=>[b.id,b.x,b.y]);
 if(drill)Object.assign(drill,{state:clone(state),shots:0,made:0,run:0})
}
const fresh=(id,x,y)=>({id,x,y,vx:0,vy:0,out:false});
function repeat(){
 if(!canAim()||editing)return;
 if(drill){drill=null;notice('Đã tắt lặp lại. Bi nằm đâu đánh tiếp ở đó.')}
 else{drill={name:'',shots:0,made:0,run:0,state:null};fix();notice('Đánh xong, bi tự về đúng thế này để bạn tập tiếp.',3000)}
 refresh();save()
}
// Put a prepared position on the table.
function lay(d){
 loadMatch('practice','practice');
 state.balls=d.balls.map(b=>fresh(...b)).sort((a,b)=>a.id-b.id);state.opening=false;
 if(!d.once)drill={name:d.name||'',shots:0,made:0,run:0,state:null};
 fix();autoAim();
 if(d.kind)Object.assign(shot,{kind:d.kind,el:d.el,sx:d.sx||0,power:d.power||shot.power,angle:shot.angle+(d.turn||0)});
 aimTo=shot.angle;enter(tilted(d.kind)?0:1);refresh();save();
 if(tilted(d.kind))notice(d.kind==='jump'?'Ngắm đường bi trước, rồi bấm Dựng cơ để đánh.':'Áp phê đã đặt sẵn. Bấm Dựng cơ, chỉnh độ dốc rồi ra lực gọn.',3600)
}
// The tray beside the table: one tap puts a ball on the table or takes it off.
let trayKey='';
function tray(){
 const on=editing&&kind==='practice',box=$('tray');
 box.hidden=!on;
 if(!on)return;
 const has=id=>!!idBall(id)&&!idBall(id).out,key=Array.from({length:15},(_,i)=>+has(i+1)).join('');
 if(key===trayKey&&$('trayBalls').firstChild)return;
 trayKey=key;
 $('trayBalls').innerHTML=Array.from({length:15},(_,i)=>'<button data-ball="'+(i+1)+'" class="'+(has(i+1)?'in':'')+'" aria-label="Bi '+(i+1)+'" aria-pressed="'+has(i+1)+'">'+ballTag(i+1)+'</button>').join('');
 for(const b of $('trayBalls').children)b.onclick=()=>carry(+b.dataset.ball)
}
const others=()=>state.balls.filter(b=>b.id&&!b.out);
function carry(id){
 let b=idBall(id);
 if(b&&!b.out){if(others().length<2){notice('Cần ít nhất một bi để đánh.');return}snapshot();idBall(id).out=true;refresh();return}
 snapshot();
 // The free place nearest to the middle of the table.
 let best=null,near=Infinity;
 const R=2*Physics.r+4;
 for(let x=40;x<=960;x+=20)for(let y=40;y<=460;y+=20){
  const d=Math.hypot(x-500,y-250);
  if(d<near&&!state.balls.some(o=>!o.out&&Math.hypot(o.x-x,o.y-y)<R)){near=d;best=[x,y]}
 }
 if(!best)return;
 b=idBall(id);
 if(!b){b=fresh(id,...best);state.balls.push(b);state.balls.sort((a,c)=>a.id-c.id)}
 else Object.assign(b,fresh(id,...best));
 refresh()
}
bind('trayClear',()=>{
 const left=others();if(left.length<2)return;
 snapshot();const keep=left[0].id;
 for(const b of state.balls)if(b.id&&b.id!==keep)b.out=true;
 notice('Còn bi cái và bi '+keep+'. Chạm vào khay để thêm bi.',2600);refresh()
});
bind('traySave',()=>{
 openBox('Lưu thế bi','<div class="fields">'+field('layName','Tên thế bi','Thế '+(drills.own.length+1),18)+'</div><p><small>Thế đã lưu nằm trong Luyện tập, tối đa '+drills.MOST+' thế.</small></p><div class="actions"><button class="secondary" id="no">Quay lại</button><button class="primary" id="yes">Lưu và tập</button></div>');
 bind('no',close);
 bind('yes',()=>{
  const d=drills.add(String($('layName').value).replace(/[<>&"'`\\]/g,'').trim().slice(0,18)||'Thế bi',state.balls.filter(b=>!b.out));
  close();drill={name:d.name,shots:0,made:0,run:0,state:null};finishEdit();notice('Đã lưu. Đánh xong, bi tự về đúng thế này.',3000)
 })
});
function finishEdit(){const moved=editing;editing=false;if(moved)fix();autoAim();rig.go('aim',{angle:shot.angle,headAt:1});refresh();save()}
// The ball a straight cue ball meets first.
// What a player says before the shot: right after the break that it is a push out or,
// with calls, which ball
// goes into which pocket. Until it is chosen by hand it follows the aim.
const plea={push:false,id:0,pocket:0,own:false},saying=()=>isPool()&&!lesson&&!state.solo&&!state.opening&&!state.over;
function guess(){
 if(!saying()||!state.calls)return;
 const legal=Rules.legalIds(state),c=cue();
 if(plea.own&&idBall(plea.id)&&!idBall(plea.id).out)return;
 plea.own=false;
 const id=meets(shot.angle)||legal[0],b=idBall(id);if(!b)return;
 const ux=Math.cos(shot.angle),uy=Math.sin(shot.angle),dx=b.x-c.x,dy=b.y-c.y,m=limit((dx*uy-dy*ux)/(2*Physics.r),-1,1),k=Math.sqrt(1-m*m),w=Math.atan2(uy*k-ux*m,ux*k+uy*m);
 let best=0,least=9;Physics.pockets.forEach((p,i)=>{const off=Math.abs(wrap(Math.atan2(p.y-b.y,p.x-b.x)-w));if(off<least){least=off;best=i}});
 plea.id=id;plea.pocket=best
}
function hush(){plea.push=plea.own=false}
// Between friends the one who waits may give away the last few balls: the rack is won
// without playing them out.
const remains=()=>{const on=state.balls.filter(b=>b.id&&!b.out).map(b=>b.id);if(state.mode!=='8'&&state.mode!=='chinese')return on.length;const g=state.groups[state.turn];return g?on.filter(id=>id===8||(id<8)===(g==='Trơn')).length:99};
const giving=()=>(kind==='local'||kind==='net'&&away()&&!watching()&&net?.link.state==='live')&&isPool()&&!home&&!lesson&&!state.solo&&!state.over&&!state.opening&&!report&&!film&&!swinging()&&remains()<=4;
function askGrant(){
 if(!giving())return;
 const to=nameOf(state.turn),from=nameOf(1-state.turn);
 openBox('Miễn các bi còn lại?','<p>'+from+' miễn cho '+to+'. '+to+' thắng ván này mà không phải đánh nốt.</p><div class="actions"><button class="secondary" id="no">Đánh nốt</button><button class="primary" id="yes">Miễn</button></div>');
 bind('no',close);
 bind('yes',()=>{close();if(!giving())return;if(kind==='net'){net.link.send('grant',{n:count});notice('Đã miễn cho '+to+'.',2600)}else granted()})
}
function granted(){
 const w=state.turn,from=nameOf(1-w);
 if(modal)close();
 hush();editing=false;raised=false;mind=null;botAt=backAt=riseAt=0;struck=null;drag=pinch=null;touches.clear();rig.freeze(false);chalk.want=false;chalk.t=0;Object.assign(stroke,{phase:'idle',pull:0,to:0,peak:0,id:null});
 Rules.concede(state,w);tally();reel.score(race);notice('');refresh();save();endScreen({message:from+' miễn các bi còn lại.'})
}
const callMap=n=>'<svg viewBox="0 0 38 38"><rect x="6.500" y="11.500" width="25" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="1.700"/>'+[[7,12],[19,11],[31,12],[7,26],[19,27],[31,26]].map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i===n?5:2.100)+'" fill="'+(i===n?'#e9bf57':'currentColor')+'"/>').join('')+'</svg>';
function callPick(){
 const holes=Physics.pockets.map((p,i)=>'<button data-hole="'+i+'" class="'+(i===plea.pocket?'selected':'')+'" style="left:'+p.x/10+'%;top:'+p.y/5+'%" aria-label="Lỗ '+(i+1)+'"></button>').join('');
 const on=state.balls.filter(b=>b.id&&!b.out).map(b=>'<button data-say="'+b.id+'" class="'+(b.id===plea.id?'selected':'')+'" style="left:'+b.x/10+'%;top:'+b.y/5+'%" aria-label="Bi '+b.id+'">'+ballTag(b.id)+'</button>').join('');
 openBox('Chỉ lỗ','<p>Chạm bi, rồi chạm lỗ bạn định đưa bi vào.</p><div id="callTable">'+holes+on+'</div><div class="actions"><button class="secondary" id="callAuto">Tự theo đường ngắm</button><button class="primary" id="callOk">Xong</button></div>','wide');
 const mark=(k,v)=>{for(const b of $('callTable').querySelectorAll('[data-'+k+']'))b.classList.toggle('selected',+b.dataset[k]===v)};
 for(const b of $('callTable').children)b.onclick=()=>{plea.own=true;if(b.dataset.say){plea.id=+b.dataset.say;mark('say',plea.id)}else{plea.pocket=+b.dataset.hole;mark('hole',plea.pocket)}uiKey='';request()};
 bind('callOk',close);bind('callAuto',()=>{plea.own=false;guess();uiKey='';close();request()})
}
function meets(a){
 const c=cue(),R=2*Physics.r;let best=null,way=Infinity;
 for(const p of state.balls){
  if(p===c||p.out)continue;
  const t=(p.x-c.x)*Math.cos(a)+(p.y-c.y)*Math.sin(a),side=(p.x-c.x)*Math.sin(a)-(p.y-c.y)*Math.cos(a);
  if(t<=0||Math.abs(side)>=R)continue;
  const l=t-Math.sqrt(R*R-side*side);if(l<way){way=l;best=p.id}
 }
 return best
}
// The ball the aim meets: how far it is and how far beside the line.
function ahead(){
 const c=cue(),b=idBall(meets(shot.angle));if(!b)return null;
 return {far:distance(c,b),side:Math.abs((b.x-c.x)*Math.sin(shot.angle)-(b.y-c.y)*Math.cos(shot.angle))}
}
// The fullest line onto a ball that no other ball blocks, or null.
function lineTo(id){
 const c=cue(),b=idBall(id),a=towards(c,b),d=distance(c,b);
 for(const k of [0,.5,-.5,1,-1,1.4,-1.4,1.75,-1.75]){const t=a+Math.asin(limit(k*Physics.r/d,-1,1));if(meets(t)===id)return t}
 return null
}
function autoAim(){
 const allowed=Rules.legalIds(state),c=cue();
 const ids=allowed.slice().sort((a,b)=>distance(c,idBall(a))-distance(c,idBall(b)));
 const goal=ids.find(id=>lineTo(id)!==null)??ids[0];
 raised=false;
 // Who practises jumping keeps the jump cue from shot to shot.
 const kind0=tilted(shot?.kind)&&(drill||kind==='practice')?shot.kind:stock(),was0=kind0===shot?.kind&&tilted(kind0)?shot:null;
 shot={angle:goal!=null?lineTo(goal)??towards(c,idBall(goal)):0,power:.4,sx:was0?.kind==='masse'?was0.sx:0,sy:0,kind:kind0,el:was0?.el};aimTo=shot.angle
}
// The other player's turn is watched from a place that shows the whole table.
// A view the player picked meanwhile stays until the turn changes.
function botStart(fresh=true){
 if(!away())return;
 if(isBot()){
  if(fresh)pace=paces.includes(pref.pace)?pref.pace:1;
  // Offered a shot whose ball it cannot see, the computer hands it back after a look.
  if(state.offer&&!Rules.legalIds(state).some(id=>lineTo(id)!==null)){
   mind=null;botAt=0;backAt=performance.now()+2300;if(rig.mode!=='top')rig.go('view',{angle:shot.angle});return
  }
  const c=cue(),goal=Rules.legalIds(state).map(idBall).sort((a,b)=>distance(c,a)-distance(c,b))[0];
  shot={angle:goal?towards(c,goal):0,power:.4,sx:0,sy:0,kind:'play'};aimTo=shot.angle;
  think();botAt=mind.since+(fresh?1500:900)*CPU.manner(race).wait;
  // Chalk at the start of a turn and now and then between two shots.
  chalkUp=fresh||(count+race.rack)%3===1?1.1:0;chalkBy=mind.since+9000
 }
 if(rig.mode!=='top'&&(fresh||rig.mode==='aim')){
  rig.go('view',{angle:shot.angle});
  if(!get('viewHint',false)){put('viewHint',true);setTimeout(()=>away()&&notice('Vuốt để xoay góc nhìn, hai ngón để thu phóng.',3200),1500)}
 }
}
// Beside the game if the phone lets it, else a little in every picture.
function think(){
 const m=mind={work:null,since:performance.now(),value:null},here=()=>{if(mind===m)m.work=CPU.think(state,race.level,race)};
 Mind.ask(state,race.level,race,state.mode,tableNow().make,v=>{if(v)m.value=v;else here()})
}
// Lets the computer think for so many milliseconds. True once it has decided.
function ponder(ms){
 if(!mind)return true;
 if(!mind.work&&!mind.value){if(performance.now()-mind.since<9000)return false;mind.work=CPU.think(state,race.level,race)}
 const end=performance.now()+ms;
 do{
  const n=mind.value?{done:true,value:mind.value}:mind.work.next();
  if(!n.done)continue;
  const {place,note,angle,power,sx,sy,el,kind:how}=n.value;mind=null;trick=note||'';
  state.call=state.opening||!isPool()?null:note==='push'?{push:true}:state.calls?n.value.call||null:null;
  if(place&&(state.inHand||zone()))moveBall(cue(),place);
  // Seen walking, the player need not turn a cue in the air.
  shot={angle:Table.persons()[0]?.visible?angle:shot.angle,power,sx,sy:Math.max(sy,tipLow({angle,sx,el,kind:how||'play'})),kind:how||'play',el};aimTo=angle;
  // Time to walk to the cue and be seen aiming.
  botAt=Math.max(botAt,performance.now()+500);
  return true
 }while(performance.now()<end);
 return false
}
const tricks={push:'báo push out',safe:'thủ bi',kick:'đánh a băng',bank:'cân bi',combo:'đánh cộng',jump:'nhảy bi',masse:'đánh masse'};
// An unattended stroke: the opponent, a demonstration or the space bar.
// Raise the butt of the cue for a jump or a massé, or lower it again to look along the line.
function raiseCue(on){
 if(!canAim()||!tilted())return;
 raised=on;chalk.want=false;rig.nod(0);
 if(rig.mode!=='aim')rig.go('aim',{angle:shot.angle,headAt:0});
 if(on)notice((pref.stroke==='real'?'Kéo cơ xuống rồi đẩy lên':'Kéo cơ xuống rồi thả ra')+(shot.kind==='jump'?'. Kéo càng xa thì bi bay càng cao.':', ra lực gọn. Bi cong về phía áp phê.'),2600);
 request()
}
// Balls that still roll and the computer's turn can run faster.
const waiting=()=>!home&&!film&&!modal&&!pendingLesson&&!editing&&(!!report&&!report.done||isBot()&&(!!mind||!!botAt||!!backAt||swinging()||!!report));
function strike(){
 if(looking()&&!isBot())return;
 if(swinging()||report||film||!isBot()&&!canAim()||editing)return;
 audio.unlock();botAt=0;notice('');if(isBot()&&tricks[trick])notice(nameOf(1)+' '+tricks[trick],1900);aimTo=shot.angle=wrap(aimTo);
 if(rig.mode!=='aim'&&rig.mode!=='top'&&!isBot())rig.go('aim',{angle:shot.angle,headAt:0});
 chalk.t=0;chalk.want=false;raised=true;rig.nod(0);Object.assign(stroke,{phase:'auto',t:0,easy:Math.max(1,2+(count+race.rack)%2+CPU.manner(race).strokes),from:pullOf(shot.power),power:shot.power});refresh()
}
const degrees=a=>(Math.abs(a)*180/Math.PI).toFixed(1).replace('.',',')+'°';
function launch(balls,blow,id=state.cueId){
 const rep=Physics.shoot(balls,id,...blow);
 return Object.assign(rep,{spinStep:Table.spinStep,visual:true,drops:Table.drops()})
}
// The tape of the match under way.
function reelOn(){
 race.id||=kind==='net'&&net?.id?'n'+net.id+race.game:Date.now();
 if(reel.tape?.id===race.id)return;
 const foe=kind==='cpu'?race.foe:kind==='net'?net?.who||'khai':Object.keys(Catalog.people).find(k=>k!==pref.avatar),names=[0,1].map(nameOf),people=watching()?net.sides.map(s=>s.who):me?[foe,pref.avatar]:[pref.avatar,foe];
 reel.begin({id:race.id,mode:state.mode,table:kind==='net'?race.table:bag.using('table'),arena:bag.using('arena'),names,people,to:race.to,me})
}
function hit(power){
 shot.power=power;
 if(!away()&&!lesson&&kind!=='net')snapshot();
 const c=cue(),now=performance.now(),item=clubOf(),theirs=kind==='net'&&away();
 if(!away())state.call=saying()?plea.push&&state.push?{push:true}:state.calls?{id:plea.id,pocket:plea.pocket}:null:null;
 struck={id:c.id,x:c.x,y:c.y,out:false};trail=[];notice('');
 bell({break:'breakShot',jump:'jumpShot',masse:'jumpShot'}[shot.kind]||'shot',Physics.speed(power),Table.ear(c));
 // No rack is perfect: hair-wide gaps make every break run differently. They stay
 // below the .035 between racked balls, so none ever overlap.
 if(state.opening&&!theirs&&!lesson&&isPool())for(const b of state.balls)if(b.id&&!b.out){b.x+=(Math.random()-.5)*.024;b.y+=(Math.random()-.5)*.024}
 // On the red rim of the ball the tip slips and the shot leaves its line.
 const luck=(Math.random()<.5?-1:1)*(.5+Math.random()*.5),off=Physics.slip(shot.sx,shot.sy,luck,lesson||isBot()?1:item.slip),k=off.spin/Math.max(1,Math.hypot(shot.sx,shot.sy));
 const blow=theirs?net.blow:[shot.angle+off.angle,power*off.power,shot.sx*k,shot.sy*k,shot.kind,force(item),tilted()?0:+off.lift.toFixed(4),slopeOf(shot,c)];
 last={balls:clone(state.balls),shot:clone(shot),blow,item,w:state.turn,q:state.cueId};
 if(!lesson&&!state.solo&&!drill&&kind!=='practice'){reelOn();reel.shot(state,{...shot,club:item?.id},blow,race.rack,count)}
 if(net&&kind==='net'){if(theirs)net.pose=null;else net.shown=''}
 if(kind==='net'&&!theirs)net?.link.send('shot',{b:wire(state.balls),shot,blow,call:state.call});
 report=launch(state.balls,blow);
 if(off.over>.02&&!theirs){
  if(off.over>.2)bell('jumpShot',260,Table.ear(c));
  notice((off.low>.5&&!tilted()?'Chạm quá thấp: đầu cơ xúc bi nảy lên':off.high>.5?'Chạm quá cao: đầu cơ trượt qua lưng bi, bi đi yếu':'Trượt cơ ở vùng đỏ')+', lệch '+(off.angle<0?'trái ':'phải ')+degrees(off.angle),3000)
 }
 hitAt=now;riseAt=now+(away()?650:1150);
 stroke.phase='follow';stroke.pull=0;stroke.id=null;refresh()
}
function swing(dt){
 const s=stroke;
 // The other player was quicker than the picture of them: a moment to get down to the ball.
 if(s.phase==='await'){const p=player();s.t+=dt;if(!p?.visible||p.set0||s.t>2.4){s.phase='push';s.t=0}else if(s.t>1.9)leap=2;return true}
 if(s.phase==='push'){
  s.t+=dt;const k=s.t/(.17-.08*s.power);
  if(k>=1){hit(s.power);return true}
  s.pull=s.from*(1-k*k);return true
 }
 if(s.phase==='auto'){
  // Two or three easy strokes, a stop close to the ball, a slow last one back, a breath.
  s.t+=dt;const easy=s.easy,beat=.56,p=s.from,t=s.t-easy*beat,near=p*.05;
  if(t>=1.02){s.phase='push';s.t=0;return true}
  s.pull=t<0?near+p*(.42+.1*Math.floor(s.t/beat)/easy)*(1-Math.cos(s.t/beat*2*Math.PI))/2:t<.2?near:mix(near,p,smooth(.2,.86,t));
  return true
 }
 const to=s.phase==='follow'?-(REST+12+26*s.power):s.to,before=s.pull;
 s.pull+=(to-s.pull)*rate(dt,s.phase==='hold'?away()?.08:.016:s.phase==='follow'?.04:.075);
 if(Math.abs(to-s.pull)<.05)s.pull=to;
 return s.pull!==before
}
function settle(){
 let event=report;const theirs=kind==='net'&&away();
 if(theirs){
  // Both phones computed the same shot; the one that played it has the last word.
  // Of two players looked on at, the next one may have been heard first.
  const at=watching()?net.queue.findIndex(q=>q[0]==='end'):0,word=net?.queue[at];
  if(word?.[0]==='end'){net.queue.splice(at,1);unwire(word[1].b);event={...event,...verdict(word[1].ev)}}
  else if(!net?.orphan){if(watching()){net.stuck||=performance.now();if(performance.now()-net.stuck>7000)catchUp()}return}
  if(net)net.orphan=false,net.stuck=0;if(watching())net.pose=net.idle=null
 }else if(kind==='net')net?.link.send('end',{b:wire(state.balls),ev:outcome(event)});
 report=null;struck=null;riseAt=0;
 Object.assign(stroke,{phase:'idle',pull:0,to:0,peak:0});
 const mine=!away();
 if(lesson){
  const result=lesson.assess(state.balls,event,shot);
  if(result.success&&!demo){result.gain=completed[li]?0:bag.earn(bag.reward('lesson'));completed[li]=true;put('lessons',completed);bell('win',720)}
  pendingLesson=true;refresh();feedback(result);return
 }
 hush();count++;const before=state.turn,res=Rules.finish(state,event),hurried=pace>1;
 if(drill){
  const good=Physics.corner?event.potted.some(id=>id!==state.cueId&&!event.flown.includes(id))&&!event.potted.includes(state.cueId):!!res.success;
  drill.shots++;drill.made+=good;drill.run=good?drill.run+1:0;
  state=clone(drill.state);
  res.message=(good?drill.run>1?'Vào! '+drill.run+' cú liền.':'Vào!':event.potted.includes(state.cueId)?'Bi cái rơi lỗ.':'Chưa vào.')+' Bi đã về thế cũ.'
 }
 if(!lesson&&!state.solo&&!drill)reel.result(event,res,state);
 if(state.over){tally();if(!state.solo)reel.score(race)}
 if(!isBot())pace=1;
 startClock();
 if(!state.over){
  autoAim();botStart(state.turn!==before);
  if(!away()&&!hurried&&(state.turn!==before||++sinceChalk>=3))askChalk();
  // Whoever turned the view after their own shot keeps it until Vào cơ.
  const stay=rig.mode==='top'||rig.mode==='walk'&&rig.strolled||mine&&rig.mode==='view'&&rig.turned;
  if(!away()&&!stay)rig.go('aim',{angle:shot.angle,headAt:1,...(hurried?{time:.45}:{})});
  notice(res.message+((kind==='local'||watching())&&state.turn!==before?' Đến lượt '+nameOf(state.turn)+'.':'')+(state.inHand&&!away()?' Kéo bi cái để đặt.':'')+(state.offer&&!away()?' Bạn đánh tiếp, hoặc bấm Trả lại.':''),state.offer?4200:2250)
 }
 refresh();save();
 if(state.over)endScreen(res);
 if(net?.owes)share();
 exhibit();drain()
}
/* Watching shots again: the same blow on the same balls gives the same picture, slow
   or fast and from another side. film.list holds the shots to be shown: the last one,
   a rack, a whole match or its best moments. film.held keeps the game that waits
   meanwhile when a recorded match is on. */
const cueOf=(k,id)=>(Catalog.cues[k]||Catalog.cues.play)[id]||Catalog.cues.play.ngocmy;
function unpack(mode,b){const all=Rules.rack(mode).map(v=>({...v,out:true}));for(const [id,x,y] of b){const v=all.find(v=>v.id===id);if(v)Object.assign(v,{x,y,out:false})}return all}
function watch(after=null){
 if(!last||report||swinging()||editing||film)return;
 roll([{balls:last.balls,shot:last.shot,blow:last.blow,item:last.item,w:last.w??state.turn,q:last.q??state.cueId}],{after,rate:.5})
}
// A stretch of a recorded match. what: best, all or the number of a rack.
function watchTape(t,what,after=null){
 if(report||swinging()||editing||film||live())return;
 const from=what==='best'?reel.best(t):t.shots.filter(s=>s.m!=null&&(what==='all'||s.r===what));if(!from.length)return;
 const list=from.map(s=>({balls:unpack(t.mode,s.b),shot:{angle:s.s[0],power:s.s[1],sx:s.s[2],sy:s.s[3],kind:s.s[4],el:s.s[5]},blow:s.x,item:cueOf(s.s[4],s.c),w:s.w,q:s.q,rec:s}));
 const held={state,shot,kind,race,count,me,home,last};
 if(home)leaveHome();
 roll(list,{after,rate:what==='best'?.5:1,tape:t,what,held})
}
function roll(list,o){
 const back={mode:rig.mode,head:rig.headTo};
 if(modal)close();
 chalk.t=0;chalk.want=false;botAt=0;notice('');$('cueMenu').hidden=true;
 film={list,i:0,back,...o};
 if(o.tape){
  kind='tape';state=Rules.start(o.tape.mode,false,0);state.opening=false;me=o.tape.me||0;race=newRace({table:o.tape.table,foe:o.tape.people?.[1-me]||pref.foe});
  Physics.configure(state.mode,tableNow().make);layout()
 }
 rig.foot(.6);reelTo(0)
}
function reelTo(i){
 const f=film;f.i=clamp(i,0,f.list.length-1);const r=f.rec=f.list[f.i];
 if(f.tape){state.balls=clone(r.balls);state.cueId=r.q;state.turn=r.w}
 rewind();
 // From the long side the player stood on, where the whole table is largest.
 const c=f.balls.find(b=>b.id===r.q),a=r.shot.angle,from=Math.atan2(c.y-300*Math.sin(a)<250?.95:-.95,c.x-300*Math.cos(a)<500?.32:-.32);
 rig.go('view',{from,time:.7});refresh()
}
function rewind(){
 const r=film.rec;Object.assign(film,{balls:clone(r.balls),report:null,struck:null,done:0,t:0,at:0,fresh:3,pull:0});
 film.trail=[];Table.drops().length=0;request()
}
function play(dt){
 const f=film,r=f.rec,c=f.balls.find(b=>b.id===r.q);
 f.t+=dt*Math.max(.5,Math.min(2,f.rate));
 if(!f.report){
  const p=Table.persons()[slotOf(r.w)];
  if(!rig.arrived||p?.who&&p.visible&&!p.set0&&f.t<3)f.t=Math.min(f.t,.4);
  // The view settles first, then the cue comes through.
  const k=clamp((f.t-1.08)/.15,0,1);
  f.pull=pullOf(r.shot.power)*.75*smooth(.42,1,f.t)*(1-k*k);
  if(k<1)return true;
  f.struck={id:c.id,x:c.x,y:c.y,out:false};f.at=f.t;
  bell({break:'breakShot',jump:'jumpShot'}[r.blow[4]]||'shot',Physics.speed(r.blow[1]),Table.ear(c));
  f.report=launch(f.balls,r.blow,r.q)
 }
 f.pull+=(-(REST+12+26*r.shot.power)-f.pull)*rate(dt,.04);
 if(f.done){
  // On to the next one after a short look at where the balls came to rest.
  if(f.list.length>1&&f.i<f.list.length-1&&f.t-f.done>(f.what==='best'?1.1:.5)){reelTo(f.i+1);return true}
  return Table.drops().length>0||f.list.length>1&&f.i<f.list.length-1
 }
 if(!c.out&&(state.solo||f.list.length>1)&&(!f.trail.length||distance(c,f.trail[f.trail.length-1])>4))f.trail.push({x:c.x,y:c.y});
 tick0=f.report.elapsed;
 const moving=Physics.step(f.balls,dt*f.rate,f.report,hear);
 if(!moving)f.done=f.t;
 return true
}
function endFilm(quiet=false){
 if(!film)return;
 const {back,after,held}=film;film=null;rig.foot(.93);Table.drops().length=0;dirty=true;
 if(held){
  ({state,shot,kind,race,count,me,last}=held);Physics.configure(state.mode,tableNow().make);layout();
  if(held.home&&!quiet){showHome();after?.();return}
 }
 if(after&&!quiet){refresh();after();drain();return}
 if(isBot()){if(!mind)botStart();botAt=performance.now()+1100;rig.go('view',{angle:shot.angle})}
 else if(canAim()&&back.mode!=='view')rig.go(back.mode,{angle:shot.angle,headAt:back.mode==='aim'?back.head:null});
 refresh();drain()
}
/* The film that is on, from its first shot to its last, as a video in the gallery.
   Every picture is drawn once more at an even pace, however long the phone takes
   for each, and the sounds are mixed by the same clock. */
const nap=ms=>new Promise(r=>setTimeout(r,ms));
function caption(f){
 const c=document.createElement('canvas');c.width=1280;c.height=720;
 const x=c.getContext('2d'),r=f.rec,t=f.tape,names=t?.names.map((n,i)=>i===me&&n==='Bạn'?tidy(pref.name,n):n),who=t?names[r.w]:state.solo?'':r.w===me?tidy(pref.name,nameOf(me)):nameOf(r.w),say=r.rec?.t?.length?r.rec.t.join(' · '):'',sub=t?names.join(' – ')+(f.list.length>1||say?' · Ván '+r.rec.r:''):label(state.mode),font=(w,s)=>w+' '+s+'px system-ui,Roboto,sans-serif';
 x.textBaseline='middle';x.shadowColor='#000';
 x.font=font(700,26);const a=who?x.measureText(who).width:0,b=say?x.measureText((who?'  ':'')+say).width:0;x.font=font(500,18);const w=Math.max(a+b,x.measureText(sub).width)+44,h=who||say?74:44;
 x.fillStyle='#0c0c0ec4';x.beginPath();x.roundRect?x.roundRect(28,26,w,h,16):x.rect(28,26,w,h);x.fill();
 if(who||say){x.font=font(700,26);x.fillStyle='#f2c65c';x.fillText(who,50,52);x.fillStyle='#fff';x.fillText((who?'  ':'')+say,50+a,52)}
 x.font=font(500,18);x.fillStyle='#ffffffb8';x.fillText(sub,50,26+h-(who||say?21:22));
 x.shadowBlur=6;x.textAlign='right';x.font=font(800,24);x.fillStyle='#ffffffa6';x.fillText('PoolLab',1250,690);
 return c
}
async function saveFilm(){
 if(!film||saving||modal)return;
 const f=film,many=f.list.length,fps=many>8?30:60,job=saving={stop:false},world=$('world'),bar=$('savingBar'),say=$('savingText');
 let out=null,saved=false,why='';
 cancelAnimationFrame(frame);frame=0;bar.value=0;say.textContent='0%';$('saving').hidden=false;document.body.classList.add('saving');
 try{
  out=await Film.open({width:1280,height:720,fps});
  Table.frame(1280,720);reelTo(0);
  // A sound falls between two pictures, and the coder of a phone adds a trace of silence in front.
  let notes=audio.record(()=>Math.max(0,out.time-.5/fps-out.lag)),t=performance.now(),heard=0,shotAt=-1,idle=0,top=null;
  const sheet=document.createElement('canvas');sheet.width=1280;sheet.height=720;const x=sheet.getContext('2d',{alpha:false});
  const sound=async to=>{const pcm=out.sound&&to>heard?await createSound.mix(notes,heard,to):null;await out.part(pcm,heard);heard=to;const old=notes.filter(n=>n.t<heard-3).length;if(old)notes.splice(0,old)};
  while(!job.stop){
   if(document.hidden){await nap(250);continue}
   previous=t;t+=1000/fps;loop(t);
   if(film!==f){why='Đoạn xem lại đã dừng vì đến lượt bạn.';job.stop=true;break}
   if(f.i!==shotAt){shotAt=f.i;idle=0;top=caption(f)}
   // Each shot begins once the camera and the player are in their places.
   if(!f.report&&f.t<=.41&&idle++<fps*8){await nap(idle%3?0:12);continue}
   x.drawImage(world,0,0,1280,720);x.drawImage(top,0,0);await out.frame(sheet);
   if(out.time-heard>4.2)await sound(out.time-.2);
   const part=Math.min(.98,(f.i+Math.min(1,f.report?.2+(f.done?.8:Math.min(.7,f.report.elapsed/12)):.1))/many);
   if(part>bar.value+.004){bar.value=part;say.textContent=Math.round(part*100)+'%'+(many>1?' · cú '+(f.i+1)+' / '+many:'')}
   if(f.done&&f.i===many-1&&f.t-f.done>1.3)break
  }
  if(!job.stop){
   await sound(out.time);say.textContent='Đang cất vào thư viện…';bar.value=1;
   const d=new Date(),two=n=>String(n).padStart(2,'0');
   saved=await out.close('PoolLab_'+d.getFullYear()+two(d.getMonth()+1)+two(d.getDate())+'_'+two(d.getHours())+two(d.getMinutes())+two(d.getSeconds()));
   if(!saved)why='PoolLab chưa được phép lưu vào thư viện. Hãy bật quyền Bộ nhớ cho PoolLab trong Cài đặt của điện thoại rồi thử lại.'
  }
 }catch(e){
  console.warn('film',e);
  why=e?.message==='coder'?'Máy này chưa ghi được video. '+updateWeb+' rồi thử lại.':e?.message==='room'?'Không đủ chỗ trống để lưu video.':'Chưa lưu được video. Hãy thử lại.'
 }
 if(!saved)out?.stop();
 audio.record(null);saving=null;Table.frame(0);layout();$('saving').hidden=true;document.body.classList.remove('saving');previous=0;
 if(film)rewind();request();
 if(why)openBox('Chưa lưu được','<p>'+why+'</p><div class="actions"><button class="primary" id="ok">Đóng</button></div>');
 else if(saved)openBox('Đã lưu video','<p>'+(globalThis.Host?.videoOpen?'Video nằm trong thư viện, album PoolLab.':'Video đã được tải về máy.')+(out.sound?'':' Máy này không ghi được tiếng nên video không có âm thanh.')+'</p><div class="actions">'+(out.canSend?'<button class="secondary" id="sendFilm">Gửi cho bạn bè</button>':'')+'<button class="primary" id="ok">Xong</button></div>');
 if(modal){bind('ok',close);if(saved&&out.canSend)bind('sendFilm',()=>out.send())}
}
// The matches kept on this phone, the one under way first.
const whenOf=t=>{const d=new Date(t);return d.toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit'})+' '+d.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})};
function reels(back=null){
 const list=reel.tapes;
 openBox('Xem lại',(list.length?'<div class="tapes">'+list.map((t,i)=>{
  const racks=[...new Set(t.shots.filter(s=>s.m!=null).map(s=>s.r))],n=reel.best(t).length;
  return '<article><header><b>'+t.names[0]+' <em>'+t.won.join(' – ')+'</em> '+t.names[1]+'</b><small>'+label(t.mode)+(t.to>1?' · Chạm '+t.to:'')+' · '+t.shots.length+' cú · '+whenOf(t.at||t.id)+(t.done?'':' · đang đánh')+'</small></header><div>'+
   '<button class="primary" data-tape="'+i+'" data-what="best">'+ico('star')+'Highlight <small>'+n+' pha</small></button>'+(racks.length>1?'<button class="secondary" data-tape="'+i+'" data-what="all">Cả trận</button>':'')+racks.map(r=>'<button class="secondary" data-tape="'+i+'" data-what="'+r+'">Ván '+r+'</button>').join('')+'</div></article>'}).join('')+'</div>':
  '<p>Chưa có trận nào. Đánh một ván với máy hoặc với bạn bè, PoolLab tự ghi lại từng cú để xem lại ở đây.</p>')+(back?'<div class="actions"><button class="secondary" id="back">Quay lại</button></div>':''),'wide');
 if(back)bind('back',back);
 for(const b of dialog.querySelectorAll('[data-tape]'))b.onclick=()=>watchTape(list[+b.dataset.tape],/\d/.test(b.dataset.what)?+b.dataset.what:b.dataset.what,()=>reels(back))
}
function loop(t){
 frame=0;
 if(document.hidden)return;
 const ms=previous?t-previous:0,dt=previous?clamp(ms/1000,.001,.05):1/60;
 previous=t;
 const shown=bag.view(dt,t);
 if(shown){
  const more=Table.render(shown.state,shown.opts);
  if(more||shown.moving||t<restAt)request(false);else{previous=0;if(Table.calm())request(false)}
  return
 }
 const paused=!!modal&&modal!=='spin'&&!live(),remote=live()&&away()&&!report&&!film;
 let busy=false;
 if(!paused){
  // Ahead of time: everything that waits for the clock moves closer.
  if(pace>1){const k=ms*(pace-1);if(botAt)botAt-=k;if(backAt)backAt-=k;if(report){hitAt-=k;if(riseAt)riseAt-=k}}
  if(mind&&isBot()&&!film&&!home){busy=true;ponder(t-mind.since>2500?12:5)}
  if(home){busy=true;rig.drift(dt*.045)}
  if(backAt&&!home){busy=true;if(t>=backAt){backAt=0;if(isBot())handBack()}}
  if(chalkUp>0){const p=Table.persons()[0];if(!isBot()||!p?.visible||t>chalkBy)chalkUp=0;else if(p.act.doing==='chalk'&&p.act.fuss>=1&&!mind){busy=true;chalkUp-=dt*pace}}
  // The cue never moves without the player: should the way have been too long, a leap ends it.
  if(botAt&&!mind&&!home&&!(chalkUp>0)){busy=true;const p=Table.persons()[0];if(t>=botAt){if(!p?.visible||p.set0){late=0;strike()}else if((late+=dt*pace)>13){leap=2;late=0}}}
  const left=remote||isBot()?wrap(aimTo-shot.angle):aimTo-shot.angle;
  if((canAim()||remote||botAt&&!mind&&isBot()&&!swinging())&&left){shot.angle=Math.abs(left)<2e-6?aimTo:shot.angle+left*rate(dt,remote||isBot()?.1:.028);dirty=busy=true}
  if(live()&&(canAim()||palm&&!state.over))showCue(t);
  busy=swing(isBot()?dt*pace:dt)||busy;
  busy=handle(dt)||busy;
  const ready=Table.prepare(report||rig.moving?1.5:3);
  if(chalking(dt,ready)||!ready)busy=true;
  if(film)busy=play(dt)||busy;
  if(report){
   busy=true;
   const c=cue();
   if(state.solo&&show&&!c.out&&(!trail.length||distance(c,trail[trail.length-1])>4))trail.push({x:c.x,y:c.y});
   tick0=report.elapsed;
   const moving=!report.done&&Physics.step(state.balls,dt*pace*(demo?.7:pref.speed),report,hear);
   if(!moving)report.done=true;
   if(riseAt&&t>=riseAt){riseAt=0;if(moving&&rig.mode==='aim')rig.go('view',{from:shot.angle})}
   if(!moving&&t-hitAt>(away()?700:900)&&!Table.drops().length){settle();request();return}
  }
 }
 // A ball that falls leaves the row at the top at once, not when all lie still.
 if((report||film)&&downOf()!==down){down=downOf();refresh()}
 const aiming=canAim()&&!editing&&!palm,bot=away(),held=!!report&&t-hitAt<(bot?650:1150);
 if(aiming){tipRule();if(tilted())paintTilt()}
 if(dirty){
  shape=aiming&&aidsOn()?Physics.predict(state.balls,state.cueId,shot.angle,Math.max(.12,shot.power),shot.sx,shot.sy,shot.kind,state.solo?Infinity:0,force(clubOf()),slopeOf()):null;
  dirty=false;if(aiming)guess()
 }
 const displayed=film?{...state,cueId:film.rec.q,balls:film.report?Physics.visualBalls(film.balls,film.report):film.balls}:report?{...state,balls:Physics.visualBalls(state.balls,report)}:state;
 const tools=home||palm?0:film?!film.report||film.t-film.at<.55:(aiming||remote||swinging()||held)&&(rig.mode!=='aim'||rig.arrived),white=displayed.balls.find(b=>b.id===(film?film.rec.q:state.cueId));
 const near=aiming&&rig.mode==='aim'?ahead():null,mark=shape?.targetId!=null&&idBall(shape.targetId);
 const level=aiming&&tilted()&&!raised,held2=!!drag&&drag.type==='aim';
 const easing=Table.render(displayed,{people:cast(held),pace,reach:held2?0:mark&&!mark.out?distance(cue(),mark):near?.far||0,target:shape?.ghost&&idBall(shape.targetId)||null,dt,frameMs:!saving&&(busy||lastTick)?ms:0,prediction:aidsOn()?shape:null,lesson:film?null:lesson,called:film||home?null:state.call&&!state.call.push&&(away()||report||swinging())?state.call.pocket??null:aiming&&saying()&&state.calls&&!plea.push?plea.pocket:null,show,shot:film?film.rec.shot:level||live()&&away()&&!swinging()&&!report&&net.pose?.flat?{...shot,flat:true}:shot,aiming,edit:editing,rolling:!!(film?film.report:report),
  club:film?film.rec.item:held?last?.item:clubOf(),gap:REST+(film?film.pull:stroke.pull),cueAt:film?film.struck:struck,training:state.solo,trail:film?film.trail:show?trail:null,
  cueShow:tools&&(bot||film||rig.mode!=='walk')?1:0,armShow:tools&&!bot&&!film&&!chalk.t&&rig.mode==='aim'?1:0,
  chalk:chalk.t,place:busyNow()||editing?null:drag?.type==='ball'&&drag.moved?{x:drag.ball.x,y:drag.ball.y,zone:state.inHand||drag.ball!==cue()?'':zone()}:drag?.type==='ball'||(state.inHand||zone())&&!cue().out?{x:(drag?.ball||cue()).x,y:(drag?.ball||cue()).y,zone:''}:null,
  align:rig.mode==='aim'&&!bot&&!report&&!film?1-smooth(.26,.72,rig.head):1,
  follow:report&&white&&!white.out?white:null,focus:white&&!white.out?white:null,hidden:near,
  illegal:!lesson&&aiming&&shape?.targetId!=null&&!Rules.legalIds(state).includes(shape.targetId)});
 if(saving)return;
 clearView(t,displayed.balls);
 syncUI();syncPad();
 lastTick=busy||easing;
 // Draw on for a moment after the last movement, so that fading controls and
 // the screen's own refresh rate settle over a steady picture.
 if(lastTick)restAt=t+2500;
 if((lastTick||t<restAt)&&!paused)request(false);
 else{previous=0;if(!paused&&Table.calm())request(false)}
}
/* Nothing may hide a ball. The close-up of the contact goes where the fewest balls
   and no part of the shot lie under it, and any key above a ball turns glassy. */
const panels=[];
let lookedAt=0,panelsAt='';
function measure(){
 const key=uiKey+table.clientWidth+table.clientHeight+score.offsetWidth;
 if(key===panelsAt)return;
 panelsAt=key;panels.length=0;
 for(const el of document.querySelectorAll('#score,#tools button,#views button,#says button,#sideKeys button,#ruler,#cuePad .slot,#corner button,#waitKeys button')){
  const b=el.getBoundingClientRect();if(b.width)panels.push({el,x:b.left,y:b.top,w:b.width,h:b.height,thin:el.classList.contains('thin')});else el.classList.remove('thin')
 }
}
function clearView(t,balls){
 if(t-lookedAt<90)return;
 lookedAt=t;measure();
 const seen=[],W=table.clientWidth,H=table.clientHeight,put=(x,y,worth,r=0)=>{const p=Table.project(x,y);if(p)seen.push({x:p.x,y:p.y,r:r*p.k,worth})};
 for(const b of balls)if(!b.out)put(b.x,b.y,b.id===state.cueId||b.id===shape?.targetId?3:1,Physics.r);
 const way=(list,all)=>{if(!list)return;let last=null;for(const p of list){if(last)for(let k=1;k<=5;k++)put(mix(last.x,p.x,k/5),mix(last.y,p.y,k/5),2);last=p;if(!all&&p===shape.ghost)break}};
 if(shape){way(shape.cue,state.solo);if(state.solo)way(shape.object,true)}
 const under=(x,y,w,h)=>seen.reduce((n,p)=>n+(p.x+p.r>x&&p.x-p.r<x+w&&p.y+p.r>y&&p.y-p.r<y+h?p.worth:0),0);
 for(const p of panels){const thin=under(p.x,p.y,p.w,p.h)>0;if(thin!==p.thin){p.thin=thin;p.el.classList.toggle('thin',thin)}}
}
const busyNow=()=>!!report||!!film||swinging()||away()||state.over||pendingLesson;
function askChalk(){if(pref.chalk){chalk.want=true;sinceChalk=0}}
// Chalk the tip while standing. Any other move of the player ends it at once.
function chalking(dt,ready){
 const calm=canAim()&&!editing&&rig.mode==='aim'&&rig.headTo>.7&&stroke.phase==='idle';
 if(chalk.want&&ready&&calm&&!rig.moving&&rig.head>.8){chalk.want=false;chalk.t=.001;chalk.beat=0}
 if(!chalk.t)return chalk.want&&calm;
 chalk.t+=dt;
 if(!calm||chalk.t>2.3){chalk.t=0;return true}
 const beat=Math.floor(chalk.t*13/Math.PI+.5);
 if(beat!==chalk.beat){chalk.beat=beat;if(chalk.t>.45&&chalk.t<1.8)bell('chalk',1,{pan:.1,far:180})}
 return true
}
function openBox(title,content,style='',type='basic'){
 touches.clear();drag=pinch=null;rig.stick(0,0);
 modal=type;shade.hidden=false;shade.className='';dialog.className=style;dialog.removeAttribute('aria-label');
 dialog.innerHTML='<div class="dhead"><h2 id="title">'+title+'</h2><button id="close" class="iconbtn" aria-label="Đóng">'+ico('close')+'</button></div>'+content;
 const tabs=dialog.querySelector('.tabs');if(tabs){dialog.firstChild.prepend(tabs);$('title').className='unseen'}
 bind('close',close);dialog.scrollTop=0
}
let shut=null; // what else closing this box means
function close(){
 if(modal==='spin')save();
 const also=shut;shut=null;
 shade.hidden=true;modal='';shade.className='';previous=0;if(state)request();
 also?.();
 if(home&&!modal){paintHome();refresh()}
}
// The keyboard covers the lower half of the screen: bring the field above it.
dialog.addEventListener('focusin',e=>{if(e.target.tagName==='INPUT')setTimeout(()=>e.target.scrollIntoView({block:'start',behavior:'smooth'}),120)});
// A slip of the finger beside the box must not cancel a room whose code is already sent.
shade.onpointerdown=e=>{if(e.target===shade&&modal!=='room')close()};
window.cueBack=()=>{
 if(bag.leave())return true;
 if(saving){saving.stop=true;return true}
 // The room whose code is sent stays: the phone asks whether to leave, and the room is there again afterwards.
 if(modal==='room'&&net?.host)return false;
 if(modal){close();return true}
 if(film){endFilm();return true}
 if(palm){putDown();return true}
 if(home)return false;
 if(watching()){roomInfo();return true}
 if(lesson){restore();showHome();return true}
 if(editing){finishEdit();return true}
 if(rig.mode!=='aim'&&canAim()){approach();return true}
 return showHome()
};
function confirmBox(title,msg,text,action){
 openBox(title,'<p>'+msg+'</p><div class="actions"><button class="secondary" id="cancel">Hủy</button><button id="yes" class="primary">'+text+'</button></div>');
 bind('cancel',close);bind('yes',action)
}
const settings0=()=>({to:race.to,alt:race.alt,level:race.level,style:race.style,temper:race.temper,likes:race.likes,foe:race.foe,guide:race.guide});
function restart(){
 if(lesson){loadLesson(li);return}
 if(kind==='net'){if(state.over){if(race.done&&net?.rank)endScreen({message:'',seen:true});else ready()}else roomInfo();return}
 if(state.over){nextRack();return}
 if(!count&&!report&&race.rack===1){loadMatch(state.mode,kind,settings0());return}
 confirmBox('Đánh lại từ đầu?',race.to>1?'Trận chạm '+race.to+' hiện tại sẽ bắt đầu lại từ 0 – 0.':'Ván hiện tại sẽ kết thúc. Bạn sẽ bắt đầu lại từ thế khai cuộc.','Đánh lại',()=>loadMatch(state.mode,kind,settings0()))
}
// Adds the finished rack to the match and pays the player for it.
function tally(){
 const w=state.winner;let gain=0;race.gain=0;
 if(state.solo){race.gain=bag.earn(kind==='solo'&&w===0&&!state.placed?bag.reward('solo',state.mode):0);return}
 if(w!==null)race.won[w]++;
 race.done=w!==null&&race.won[w]>=race.to;
 if(race.done&&live()&&net.rank)rankSay(net.rank,w===me);
 if(kind==='local')gain=bag.reward('local');
 else{
  const worth=bag.reward(kind==='net'?'net':race.level,state.mode);
  gain=w===me?worth:5;
  if(race.done&&w===me)gain+=Math.round(worth*(race.to-1)/10)*5
 }
 race.gain=watching()?0:bag.earn(gain)
}
// After a rack: what to see again.
function again(res){
 const back=()=>endScreen(res),t=reel.tape?.id===race.id&&!state.solo&&!live()?reel.tape:null;
 if(!t){watch(back);return}
 const racks=new Set(t.shots.map(s=>s.r)).size,row=(id,icon,name,note)=>'<button class="secondary" id="'+id+'">'+ico(icon)+'<span><b>'+name+'</b><small>'+note+'</small></span></button>';
 openBox('Xem lại','<div class="again">'+row('a1','film','Cú cuối','Chiếu chậm')+row('a2','star','Highlight','Những pha hay nhất')+row('a3','repeat','Ván '+race.rack,t.shots.filter(s=>s.r===race.rack).length+' cú')+(racks>1?row('a4','demo','Cả trận',t.shots.length+' cú'):'')+'</div><div class="actions"><button class="secondary" id="back">Quay lại</button></div>');
 const go=()=>again(res);bind('a1',()=>watch(go));bind('a2',()=>watchTape(t,'best',go));bind('a3',()=>watchTape(t,race.rack,go));if(racks>1)bind('a4',()=>watchTape(t,'all',go));bind('back',back)
}
function endScreen(res){
 if(watching()){endSeen(res);return}
 const w=state.winner,more=!state.solo&&!race.done,ranked=race.done&&live()&&!!net.rank,verb=(more&&race.to>1?' thắng ván '+race.rack:race.to>1?' thắng trận':' thắng')+'!';
 const msg=w===null?'Hòa điểm':state.solo?(w?'Chưa thắng':'Hoàn thành!'):nameOf(w)+verb;
 if(!res.seen&&(w===me||kind==='local'))bell('win',800);
 res.seen=true;
 openBox(msg,(state.solo?'':race.to>1?'<div class="tally"><span>'+nameOf(me)+'</span><b>'+race.won[me]+' – '+race.won[1-me]+'</b><span>'+nameOf(1-me)+'</span></div>':'')+
  '<p>'+res.message+'</p><div class="note">'+label(state.mode)+(race.to>1?' · Chạm '+race.to:'')+' · '+count+' cú'+(shared()?'':state.solo?' · '+state.score[0]+' điểm':race.to>1?'':' · '+state.score[me]+' – '+state.score[1-me])+(race.gain?'<span class="gain">+'+bag.coins(race.gain)+'</span>':'')+'</div>'+rankNote(race.done&&live()&&net.rank)+
  '<div class="actions">'+(more?'':'<button id="change" class="secondary">'+(kind==='net'?'Rời phòng':'Đổi trận')+'</button>')+'<button id="seen" class="secondary">Xem lại</button><button class="primary" id="again">'+(more?'Ván tiếp theo':state.solo?'Ván mới':ranked?'Tìm trận mới':'Đấu lại')+'</button></div>','','end');
 bind('again',()=>ranked?(leave(),findFoe()):kind==='net'?ready():nextRack());if(!more)bind('change',()=>{if(kind==='net')leave();else matches(state.solo)});
 $('seen').hidden=!last;bind('seen',()=>again(res));
 if(kind==='net'&&net?.mine)waitNote()
}
const buttons=(list,selected,k)=>'<div class="seg">'+Object.entries(list).map(([key,val])=>'<button data-'+k+'="'+key+'" class="'+(key===selected?'selected':'')+'">'+val+'</button>').join('')+'</div>';
function options(attr,fn){
 const elems=dialog.querySelectorAll('[data-'+attr+']');
 for(const el of elems)el.onclick=()=>{for(const p of elems)p.classList.toggle('selected',p===el);fn(el.dataset[attr])}
}
const races={1:'1 ván',3:'Chạm 3',4:'Chạm 4',5:'Chạm 5',7:'Chạm 7',9:'Chạm 9'};
const field=(id,label,value,max=14)=>'<label class="field"><span>'+label+'</span><input id="'+id+'" maxlength="'+max+'" value="'+value+'" autocomplete="off" autocapitalize="words" spellcheck="false"></label>';
/* Choosing what to play. One sheet for matches, one for practice; the tabs on top
   lead from one to the other. Everything starts out as it was used last. */
const short={8:'8 bi',9:'9 bi',10:'10 bi',6:'6 bi',snooker:'Snooker',chinese:'Heyball',carom:'Carom',three:'3 băng',practice:'Tự do'};
const token=m=>Number(m)?ballTag(+m):m==='chinese'?ballTag(8):m==='practice'?'<span class="num">'+ico('target')+'</span>':'<span class="ball" style="--color:'+(m==='snooker'?'#e5222b':m==='three'?'#f7ae12':'#fffdf2')+'"></span>';
const chips=(list,m,k)=>'<div class="modes">'+list.map(v=>'<button data-'+k+'="'+v+'" class="'+(v===m?'selected':'')+'">'+token(v)+'<span>'+short[v]+'</span></button>').join('')+'</div>';
const gearRow=()=>'<div class="gearRow">'+[['table','Bàn'],['arena','Không gian'],['balls','Bộ bi'],['play','Cơ']].map(([k,n])=>'<button data-gear="'+k+'"><small>'+n+'</small><b>'+bag.item(k).name+'</b></button>').join('')+'</div>';
const whos={cpu:'Đấu với máy',local:'Hai người',net:'Online',train:'Luyện tập'};
const tabsOf=who=>'<div class="seg tabs">'+Object.entries(whos).map(([k,v])=>'<button data-who="'+k+'" class="'+(k===who?'selected':'')+'">'+v+'</button>').join('')+'</div>';
const lastMode=()=>types.includes(pref.mode)?pref.mode:types.includes(state?.mode)?state.mode:'9';
const terms=(m=lastMode())=>label(m)+' · '+called(pref.foe)+' ('+rankTag(dealt().level)+') · '+races[pref.race]+(m==='10'?pref.calls?' · chỉ lỗ':' · không chỉ lỗ':'')+' · '+(pref.guide?'có':'không')+' đường ngắm';
function matches(training=false,current=null){
 if(training){practise();return}
 if(!lesson&&!home)save();
 let {m=lastMode(),player=kind==='local'||kind==='net'?kind:'cpu',level=pref.level,to=pref.race,alt=pref.breaks,guide=pref.guide,calls=pref.calls,home:kitchen=pref.home,foe=pref.foe}=current||{},side=Catalog.people[foe].group;
 const again=()=>matches(false,{m,player,level,to,alt,guide,calls,home:kitchen,foe});
 const faces=()=>Object.entries(Catalog.people).filter(([,p])=>p.group===side).map(([k,p])=>'<button data-foe="'+k+'" class="'+(k===foe?'selected':'')+(bag.shut('people',k)?' shut':'')+'"><img src="shop/face-'+k+'.jpg" alt="" loading="lazy">'+bag.badge('people',k)+'<b>'+called(k)+'</b><small>'+(p.league==='pro'?rankTag(p.level):'Tự chọn hạng')+'</small></button>').join('');
 openBox('Trận mới',tabsOf(player)+chips(types,m,'variant')+'<div class="sheet"><div>'+
 '<div id="forLocal" class="fields">'+field('n0','Cơ thủ 1',pref.names[0])+field('n1','Cơ thủ 2',pref.names[1])+'</div>'+
 '<div id="forNet">'+(Ranks.on?'<div class="actions hall"><button class="primary" id="find">Tìm người lạ</button><button class="secondary" id="board">Bảng xếp hạng</button></div><h3>Chơi với bạn bè</h3>':'')+'<div class="fields room">'+field('nick','Tên của bạn',pref.name)+'<label class="field"><span>Có mã phòng?</span><span class="join"><input id="code" maxlength="'+Relay.size+'" placeholder="Nhập mã" enterkeyhint="go" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="secondary" id="enter">Vào</button><button class="secondary" id="peek">Xem</button></span></label></div><p id="codeNote" hidden></p><p><small>Chưa có mã thì bấm Tạo phòng rồi gửi mã cho người kia. Bấm Xem để xem trực tiếp hai người đang đánh trong phòng đó.</small></p></div>'+
 '<h3>Số ván</h3>'+buttons({1:'1',3:'3',4:'4',5:'5',7:'7',9:'9'},String(to),'race')+'<p><small id="raceInfo"></small></p>'+
 '<h3>Đường ngắm</h3>'+buttons({yes:'Hai bên đều có',no:'Hai bên đều không'},guide?'yes':'no','line')+'<div id="forTen"><h3>Chỉ lỗ</h3>'+buttons({yes:'Có chỉ lỗ',no:'Không cần'},calls?'yes':'no','calls')+'</div><div id="forNine"><h3>Phá đủ bếp</h3>'+buttons({yes:'Cần đủ 3 bi',no:'Không cần'},kitchen?'yes':'no','kitchen')+'<p><small>Đủ khi có 3 bi vào lỗ hoặc về chạm vạch bếp sau cú phá.</small></p></div><div id="who"><h3>Phá bi</h3>'+buttons({alt:'Luân phiên',winner:'Thắng thì phá'},alt,'breaks')+'</div></div><div>'+
 '<div id="forCpu"><h3>Đối thủ</h3>'+buttons(Catalog.groups,side,'side')+'<div class="foes" id="foes"></div><p class="note" id="rankInfo"></p>'+field('foeName','Tên hiện trong trận và trên áo',called(foe),22)+'<div id="ownLevel"><h3>Hạng</h3>'+buttons(levelName,level,'difficulty')+'</div><div id="ways"></div></div>'+'<h3>Đồ đang dùng</h3>'+gearRow()+'</div></div>'+
 '<div class="actions"><button class="secondary" id="rules">Luật chơi</button><button class="primary" id="start">Bắt đầu</button></div>','setup');
 const keep=()=>{pref.names=[tidy($('n0').value,'Cơ thủ 1'),tidy($('n1').value,'Cơ thủ 2')];pref.name=tidy($('nick').value);pref.mode=m;pref.level=level;pref.race=+to;pref.breaks=alt;pref.guide=guide;pref.calls=calls;pref.home=kitchen;pref.foe=foe;rename();savePrefs()};
 const rename=()=>{const v=tidy($('foeName').value,'',22);if(v&&v!==Catalog.people[foe].name)pref.called[foe]=v;else delete pref.called[foe]};
 const show=()=>{
  $('forCpu').hidden=player!=='cpu';$('forLocal').hidden=player!=='local';$('forNet').hidden=player!=='net';$('who').hidden=+to<2;
  $('start').textContent=player==='net'?'Tạo phòng':'Bắt đầu';
  $('forTen').hidden=m!=='10';$('forNine').hidden=m!=='10'&&m!=='9';const p=Catalog.people[foe],lv=p.league==='pro'?p.level:level;$('ownLevel').hidden=p.league==='pro';
  $('rankInfo').innerHTML=p.info+' <b>'+(lv==='cn'?'':'Hạng ')+levelName[lv]+'.</b> '+(p.league==='pro'?'':CPU.ranks[lv].info+' ')+'Thắng một ván được '+bag.coins(bag.reward(lv,m));
  $('raceInfo').textContent=+to<2?'Đánh một ván.':'Ai thắng '+to+' ván trước là thắng trận.'
 };
 // The table of how this opponent plays: each player's own, kept until it is put back.
 const names=list=>Object.fromEntries(Object.entries(list).map(([k,v])=>[k,v.name]));
 const ways=()=>{
  const w=wayOf(foe),own=foe in pref.ways,put=o=>{pref.ways[foe]={...w,...o};const a=JSON.stringify(wayOf(foe)),b=JSON.stringify(natural(foe));if(a===b)delete pref.ways[foe];savePrefs();ways()};
  $('ways').innerHTML='<h3>Lối đánh</h3>'+buttons(names(CPU.styles),w.style,'style')+'<p><small>'+CPU.styles[w.style].info+'</small></p><h3>Tính cách</h3>'+buttons(names(CPU.tempers),w.temper,'temper')+'<p><small>'+CPU.tempers[w.temper].info+'</small></p><h3>Sở thích <small>chọn bao nhiêu cũng được</small></h3><div class="seg many">'+Object.entries(CPU.likings).map(([k,v])=>'<button data-like="'+k+'" aria-pressed="'+w.likes.includes(k)+'" class="'+(w.likes.includes(k)?'selected':'')+'">'+v.name+'</button>').join('')+'</div><p><small>'+(w.likes.length?w.likes.map(k=>CPU.likings[k].info).join(', ').replace(/^./,c=>c.toUpperCase())+'.':'Không mê cú nào riêng.')+'</small></p>'+(own?'<button class="secondary full" id="natural">Đặt lại như gốc</button>':'');
  options('style',v=>put({style:v}));options('temper',v=>put({temper:v}));
  for(const el of dialog.querySelectorAll('[data-like]'))el.onclick=()=>{const k=el.dataset.like;put({likes:Object.keys(CPU.likings).filter(q=>q===k?!w.likes.includes(q):w.likes.includes(q))})};
  if(own)bind('natural',()=>{delete pref.ways[foe];savePrefs();ways()})
 };
 const line=()=>{$('foes').innerHTML=faces();$('foes').scrollLeft=0;options('foe',v=>{if(!bag.has('people',v)){for(const b of dialog.querySelectorAll('[data-foe]'))b.classList.toggle('selected',b.dataset.foe===foe);$('rankInfo').innerHTML='<b>'+called(v)+(bag.shut('people',v)?' chưa mở.</b> Muốn mở, gửi mã máy <b class="mark">'+Locks.code+'</b> cho chủ game.':' chưa vào đội của bạn.</b> Mời bằng xu trong Cửa hàng, mục Cơ thủ.');return}rename();const old=dialog.querySelector('[data-foe="'+foe+'"] b');if(old)old.textContent=called(foe);foe=v;$('foeName').value=called(foe);show();ways()});dialog.querySelector('.foes .selected')?.scrollIntoView({block:'nearest',inline:'center'})};
 show();ways();line();
 options('side',v=>{side=v;line()});
 options('who',v=>{keep();if(v==='train')practise();else{player=v;again()}});
 options('variant',v=>{m=v;show()});options('difficulty',v=>{level=v;show()});options('line',v=>guide=v==='yes');
 options('calls',v=>calls=v==='yes');options('kitchen',v=>kitchen=v==='yes');
 $('foeName').onchange=()=>{rename();const b=dialog.querySelector('[data-foe="'+foe+'"] b');if(b)b.textContent=called(foe)};
 options('race',v=>{to=+v;show()});options('breaks',v=>alt=v);
 options('gear',k=>{keep();bag.shop(k,again)});
 if(Ranks.on){bind('find',()=>{keep();findFoe()});bind('board',()=>{keep();standings(again)})}
 bind('rules',()=>{keep();rules(m,again)});
 bind('start',()=>{keep();if(player==='net')openRoom(m);else loadMatch(m,player)});
 bind('enter',()=>{keep();joinRoom($('code').value)});bind('peek',()=>{keep();watchRoom($('code').value)});$('code').oninput=()=>{const c=$('code');c.value=c.value.toUpperCase()};
 dialog.onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();e.target.blur();if(e.target.id==='code')$('enter').click()}}
}
// Practice starts with a single tap.
function practise(){
 if(!lesson&&!home)save();
 const pose=d=>{const mine=drills.own.includes(d);return '<button class="choice" data-pose="'+d.id+'"><span class="num">'+ico(mine?'edit':'repeat')+'</span><span><b>'+d.name+'</b><small>'+d.info+'</small></span>'+(mine?'<i class="drop" data-drop="'+d.id+'" role="button" aria-label="Xóa '+d.name+'">'+ico('close')+'</i>':'')+'</button>'};
 const done=Object.values(completed).filter(Boolean).length;
 openBox('Trận mới',tabsOf('train')+'<h3>Đánh cả bàn, có đường bi</h3>'+chips(['practice',...types],'','whole')+'<div class="sheet"><div>'+
  '<h3>Tự xếp</h3><button class="choice full" id="arrange"><span class="num">'+ico('edit')+'</span><span><b>Xếp thế bi mới</b><small>Thêm, bớt, kéo từng bi rồi lưu lại</small></span></button>'+
  '<h3>Học từng bước</h3><button class="choice full" id="school"><span class="num">'+ico('school')+'</span><span><b>'+Academy.lessons.length+' bài học</b><small>Đã xong '+done+' bài</small></span></button><h3>Đồ đang dùng</h3>'+gearRow()+'</div>'+
  '<div><h3>Tập lặp lại một thế</h3><p><small>Đánh xong, bi tự về chỗ cũ. Có đếm số cú vào.</small></p><div class="choices one">'+[...drills.own,...drills.ready].map(pose).join('')+'</div></div></div>','setup');
 options('who',v=>{if(v!=='train')matches(false,{player:v})});
 options('whole',v=>loadMatch(v,v==='practice'?'practice':'solo'));
 options('gear',k=>bag.shop(k,practise));
 options('pose',id=>{const d=drills.find(id);if(d)lay(d)});
 bind('school',academy);
 bind('arrange',()=>{loadMatch('practice','practice');editing=true;rig.go('aim',{angle:shot.angle,headAt:1,instant:true});notice('Kéo bi trên bàn. Chạm vào khay để thêm hoặc bớt bi.',3600);refresh()});
 for(const el of dialog.querySelectorAll('[data-drop]'))el.onclick=e=>{e.stopPropagation();drills.remove(el.dataset.drop);practise()}
}
function rules(m,back){
 const info=Rules.info[m];
 openBox(label(m),' <p>'+info.desc+'</p><ol>'+info.rules.map(t=>'<li>'+t+'</li>').join('')+'</ol><h3>Điều khiển</h3><p>Vuốt ngang để xoay hướng ngắm: vuốt chậm để căn tinh, vuốt nhanh để quay. Vuốt dọc để cúi xuống ngắm dọc thân cơ hoặc đứng lên nhìn thế bi. Thanh dưới cùng dùng để vi chỉnh.</p><p>Cây cơ ở mép phải là tay đánh của bạn. Kéo xuống để rút cơ, đẩy lên để đánh. Kéo xa và đẩy nhanh thì bi mạnh. Có thể nhấp cơ vài lần trước khi đánh. Nếu thích kiểu kéo rồi thả, đổi trong Cài đặt.</p><p>Bấm Đi quanh để bước quanh bàn bằng cần tròn bên trái, vuốt màn hình để nhìn. Bấm Vào cơ để cúi xuống ngắm sẵn từ bi cái tới bi cần đánh; nếu có nhiều bi hợp lệ, trò chơi chọn bi ở hướng bạn đang đứng.</p><p>Đánh xong, hoặc khi đối thủ đánh, góc nhìn tự xoay theo người đang đánh và luôn thấy cả bàn: vừa xem đối thủ đi, bôi lơ, cúi ngắm, ra cơ, vừa xem thế bi. Vuốt để tự xoay, hai ngón để thu phóng, bấm Tự xoay để về lại góc đó. Bấm Xem lại để xem lại cú vừa rồi từ mọi phía, nhanh hay chậm.</p><p>Lúc phá bi, bạn được kéo bi cái để đặt sau vạch. Cơ phá tự ra cho cú phá, xong lại về cơ đánh. Bấm Ngắm cơ để cầm cây cơ lên trước mắt: vuốt dọc để xoay, vuốt ngang để đưa cơ qua lại, hai ngón để đưa gần. Người chơi cùng cũng thấy bạn làm vậy. Nút Bắn thường mở ra Nhảy bi và Masse.</p><p>Nhảy bi: ngắm đường bi rồi kéo thước Góc dựng cơ, hoặc bấm + và − từng độ một. Cơ càng dốc thì qua được bi cản càng gần; kéo cơ càng xa thì bi bay càng cao. Bi cái gần băng mới dựng cao được, xa băng thì phải gác cơ lên lết và chỉ dốc vừa phải. Chạm thấp thì bi cái lùi, giữa bi thì đứng hoặc nhích lên, cao thì tiến. Để bi văng khỏi bàn là lỗi.</p><p>Masse: chọn áp phê trái hoặc phải, chỉnh Góc dựng cơ rồi ra lực gọn. Bi cái cong về phía áp phê, cơ càng dốc cong càng gắt, đánh càng mạnh thì càng đi xa rồi mới cong.</p><p>Áp phê: đặt đầu cơ trong vùng trắng thì bi đi đúng đường ngắm; chạm sang vùng đỏ thì trượt cơ, bi lệch khỏi đường ngắm, yếu và ít xoáy hơn.</p><p>Khi thi đấu chỉ có đường từ bi cái tới bi mục tiêu; vòng tròn là chỗ bi cái chạm bi, màu đỏ báo chạm sai bi. Trong phòng tập có thêm đường ra của bi đích (vàng), của bi cái (xanh) và chỗ bi cái rơi xuống khi nhảy (xanh lá).</p><div class="actions"><button class="primary" id="ok">'+(back?'Quay lại':'Đã hiểu')+'</button></div>');
 bind('ok',back||close)
}
function academy(){
 const done=Object.values(completed).filter(Boolean).length;
 openBox('Học bi-a','<p>Đã hoàn thành '+done+' / '+Academy.lessons.length+' bài</p><div class="track"><i style="width:'+done/Academy.lessons.length*100+'%"></i></div><div class="choices">'+Academy.lessons.map((l,i)=>'<button class="choice '+(completed[i]?'done':'')+'" data-unit="'+i+'"><span class="num">'+(completed[i]?ico('check'):i+1)+'</span><span><b>'+l.title+'</b><small>'+l.category+'</small></span></button>').join('')+'</div>','wide');
 options('unit',n=>teach(+n))
}
function teach(n){
 const l=Academy.lessons[n];
 openBox((n+1)+'. '+l.title,'<p>'+l.summary+'</p><ol>'+l.steps.map(t=>'<li>'+t+'</li>').join('')+'</ol><div class="note">Lực mẫu '+Math.round(l.solution.power*100)+'% · '+spinName(l.solution)+'</div><div class="actions"><button id="list" class="secondary">Danh sách</button><button class="primary" id="begin">Vào tập</button></div>');
 bind('list',academy);bind('begin',()=>loadLesson(n))
}
function loadLesson(n,keep){
 if(!lesson)save();
 if(net)hangUp();
 close();resetMotion();drill=null;kind='lesson';li=n;lesson=Academy.lessons[n];show=true;
 race=newRace();me=0;state=Rules.start(lesson.mode,true);setTable();
 state.balls=clone(lesson.balls);state.opening=false;count=0;history=[];
 shot=keep?clone(keep):{angle:lesson.solution.angle+(n===0?.026:.035),power:lesson.solution.power,sx:0,sy:0};
 enter();refresh()
}
function example(){
 loadLesson(li,lesson.solution);demo=true;strike();refresh();notice('Cú mẫu · '+Math.round(shot.power*100)+'% · '+spinName(shot),1600)
}
function feedback(res){
 const head=demo?'Cú mẫu':res.success?'Hoàn thành!':'Thử lại nhé';
 const button=demo?'Tự thực hành':res.success?(li+1<Academy.lessons.length?'Bài tiếp theo':'Danh sách'):'Thử lại';
 openBox(head,'<p>'+res.message+'</p><div class="note">Lực '+Math.round(shot.power*100)+'% · '+spinName(shot)+(res.gain?'<span class="gain">+'+bag.coins(res.gain)+'</span>':'')+'</div>'+(demo?'<p>Cú mẫu giúp bạn quan sát đường bi. Tự đánh thành công để hoàn thành bài học.</p>':'')+'<div class="actions"><button class="secondary" id="review">'+(res.success&&!demo?'Tập lại':'Xem mẫu')+'</button><button class="secondary" id="seen">Xem lại</button><button id="next" class="primary">'+button+'</button></div>');
 bind('seen',()=>watch(()=>feedback(res)));
 bind('review',()=>{if(res.success&&!demo)loadLesson(li);else example()});
 bind('next',()=>{if(demo)loadLesson(li);else if(!res.success)loadLesson(li,shot);else if(li+1<Academy.lessons.length)teach(li+1);else academy()})
}
function mainMenu(){
 const list=live()?[['home0','play',watching()?'Xem tiếp':'Đánh tiếp','Quay lại bàn'],['m1','online',watching()?'Đang xem trực tiếp':'Trận online',watching()?'Tỉ số, mời thêm người, thôi xem':'Tỉ số, người xem, rời trận'],['m7','shop','Cửa hàng','Cơ, bàn, bi, không gian'],['m4','book','Luật chơi','Cách chơi và điều khiển'],['m6','settings','Cài đặt','Điều khiển, hình, tiếng']]:
  [['home0','play','Đánh tiếp','Quay lại bàn'],['home1','home','Màn hình chính','Ván đang chơi được giữ lại'],['m1','target','Đổi trận','Thể loại, đối thủ, luật trận'],['m5','reload',lesson?'Thử lại':'Đánh lại','Bắt đầu lại từ đầu'],['m7','shop','Cửa hàng','Cơ, bàn, bi, không gian'],['m8','film','Xem lại','Highlight, cả ván, cả trận'],['m6','settings','Cài đặt','Điều khiển, hình, tiếng'],['m4','book',lesson?'Bài học':'Luật chơi','Cách chơi và điều khiển']];
 openBox('PoolLab '+bag.coins(),'<div class="choices">'+list
  .map(([id,i,a,b])=>'<button class="choice" id="'+id+'"><span class="num">'+ico(i)+'</span><span><b>'+a+'</b><small>'+b+'</small></span></button>').join('')+'</div>');
 bind('home0',close);bind('m1',()=>live()?roomInfo():matches(state.solo));bind('m4',()=>lesson?teach(li):rules(state.mode));bind('m6',()=>settings());bind('m7',()=>bag.shop());if(!live())bind('m8',()=>reels());
 if(!live()){bind('home1',()=>{close();showHome()});bind('m5',()=>{close();restart()})}
}
let page='hand';
function settings(at=page){
 page=at;
 const names={auto:'Theo bàn',grey:'Xám',teal:'Ngọc lam',blue:'Xanh dương',pine:'Xanh lá',wine:'Đỏ rượu'};
 const line=(name,body,note='')=>'<div class="line"><span><b>'+name+'</b>'+(note?'<small>'+note+'</small>':'')+'</span>'+body+'</div>';
 const pages={
  hand:line('Cách đánh',buttons({real:'Đẩy cơ thật',release:'Kéo rồi thả'},pref.stroke,'stroke'),pref.stroke==='real'?'Kéo cơ xuống rồi đẩy lên. Kéo xa, đẩy nhanh thì bi mạnh.':'Kéo cơ xuống để chọn lực, thả tay là đánh.')+
   line('Độ nhạy khi ngắm',buttons({slow:'Chậm',normal:'Vừa',fast:'Nhanh'},pref.sense,'sense'))+
   line('Chiều vuốt',buttons({no:'Cơ theo tay',yes:'Bàn theo tay'},pref.invert?'yes':'no','invert'))+
   line('Độ cao mắt khi cúi',buttons({low:'Thấp',mid:'Vừa',high:'Cao'},pref.crouch,'crouch')),
  look:line('Đồ họa',buttons({auto:'Tự động',fast:'Mượt',sharp:'Nét cao'},pref.graphics,'graphics'),'Máy giật thì chọn Mượt.')+
   line('Màu nỉ','<div class="swatch"><button data-cloth="auto" class="auto '+(pref.cloth==='auto'?'selected':'')+'">Theo bàn</button>'+Object.entries(Table.cloths).map(([k,v])=>'<button aria-label="'+names[k]+'" data-cloth="'+k+'" class="'+(k===pref.cloth?'selected':'')+'" style="--s:'+v+'"></button>').join('')+'</div>')+
   line('Âm thanh',buttons({yes:'Bật',no:'Tắt'},pref.sound?'yes':'no','noise')),
  flow:line('Tốc độ lượt đối thủ',buttons({1:'1×',2:'2×',4:'4×',8:'8×'},String(pref.pace),'pace'),'Đổi lúc nào cũng được bằng dãy nút ở góc phải.')+
   line('Tốc độ bi',buttons({slow:'0,5×',normal:'1×',fast:'1,5×'},pref.speed===1?'normal':pref.speed<1?'slow':'fast','speed'))+
   line('Tự bôi lơ đầu lượt',buttons({yes:'Bật',no:'Tắt'},pref.chalk?'yes':'no','lo'))+
   line('Đường ngắm khi thi đấu','<button class="secondary" id="toMatch">Chọn trong Trận mới</button>','Là luật chung của trận, hai bên như nhau.')};
 openBox('Cài đặt',tabsPage({hand:'Điều khiển',look:'Hình và tiếng',flow:'Nhịp chơi',about:'Thông tin'},at)+(pages[at]||'')+(at==='about'?'<div id="aboutText"></div>':''),'wide');
 options('page',v=>settings(v));
 options('stroke',v=>{pref.stroke=v;savePrefs();padText();settings()});
 options('sense',v=>{pref.sense=v;savePrefs()});
 options('crouch',v=>{pref.crouch=v;crouch();savePrefs();request()});
 options('pace',v=>{pref.pace=+v;savePrefs();if(isBot())pace=+v});
 options('lo',v=>{pref.chalk=v==='yes';if(!pref.chalk)chalk.want=false;savePrefs()});
 options('invert',v=>{pref.invert=v==='yes';savePrefs()});
 options('noise',v=>{pref.sound=v==='yes';audio.unlock();savePrefs();refresh()});
 options('cloth',v=>{pref.cloth=v;savePrefs();layout()});
 options('graphics',v=>{pref.graphics=v;savePrefs();layout()});
 options('speed',v=>{pref.speed={slow:.5,normal:1,fast:1.5}[v];savePrefs()});
 if($('toMatch'))bind('toMatch',()=>live()?notice('Đang đấu online nên không đổi được.'):matches());
 if(at==='about')$('aboutText').innerHTML=about()
}
const tabsPage=(list,at)=>'<div class="seg tabs">'+Object.entries(list).map(([k,v])=>'<button data-page="'+k+'" class="'+(k===at?'selected':'')+'">'+v+'</button>').join('')+'</div>';
const about=()=>'<p><b>'+APP.name+' · bản '+APP.version+'</b>'+(globalThis.hideCode?'':' · Mã máy <b class="mark">'+Locks.code+'</b>')+'</p>'+(Locks.bad.length?'<p><small>Dòng chưa hiểu trong tu-do.txt: '+Locks.bad.slice(0,6).map(s=>s.replace(/[<>&]/g,'')).join(' · ')+'</small></p>':'')+'<p>Bi-a góc nhìn người thật với luật rút gọn. Mọi phần trừ Chơi online đều chạy không cần mạng.</p><h3>Quyền riêng tư</h3><p>PoolLab lưu ván đang chơi, thiết lập, xu và tiến độ học trên thiết bị. Trò chơi không yêu cầu tài khoản và không chứa quảng cáo.'+(Ranks.on?' Tên bạn đặt và điểm xếp hạng được lưu trên máy chủ của PoolLab, đặt tại Cloudflare.':'')+(WEB?' Trang được đặt trên GitHub Pages; GitHub có thể ghi địa chỉ mạng của máy khi tải trang.</p><p>Để duyệt máy vào chơi, máy chủ của PoolLab lưu mã máy, loại máy, dấu mạng đã mã hóa, lúc mở game, thời gian chơi, đơn mua và mã máy người mời.':'')+'</p><p>Video chỉ được tạo khi bạn bấm Lưu ở màn hình xem lại. Video nằm trong máy của bạn, PoolLab không gửi đi đâu.</p><p>Khi bạn mở hoặc vào phòng online, tên bạn tự đặt và các cú đánh được gửi tới máy của người chơi cùng qua máy chủ trung chuyển. Nội dung được mã hóa bằng mã phòng và không được lưu lại. Ai có mã phòng cũng vào xem được trận đấu; tên người xem hiện cho hai người chơi.</p><h3>Tên thương hiệu</h3><p>Tên các hãng cơ, hãng bàn và giải đấu thuộc về chủ sở hữu của chúng. PoolLab không liên kết với các hãng và ban tổ chức này.</p><h3>Cơ thủ</h3><p>Tên, trình độ và lối đánh của các cơ thủ đều là hư cấu. Khuôn mặt và tóc dựng từ mẫu mở MakeHuman (CC0).</p><p>Bạn có thể xóa dữ liệu trong '+(WEB?'cài đặt trang web của trình duyệt':'phần thông tin ứng dụng của Android')+'.</p>';

/* ------ The front page: the table in its room turns slowly behind it. ------ */
const unfinished=()=>state&&!state.over&&!lesson&&(count>0||race.won[0]+race.won[1]>0||kind==='practice'&&!!state.setup);
function showHome(){
 if(live()||report||swinging())return false;
 if(film)endFilm(true);
 if(!lesson)save();else restore();
 home=true;mind=null;botAt=0;trick='';editing=false;chalk.want=false;chalk.t=0;$('cueMenu').hidden=true;notice('');
 rig.go('view',{instant:true});paintHome();$('home').hidden=false;refresh();return true
}
// After an online match: back to the one that was waiting, if any.
function fallBack(mode){
 const wait=get('kept',null);
 if(wait?.state){put('kept',null);put('match',wait);restore()}else loadMatch(mode,'cpu',{to:1});
 showHome()
}
function leaveHome(){if(!home)return;home=false;$('home').hidden=true}
function resume(){
 leaveHome();
 if(isBot())botStart();else rig.go(away()?'view':'aim',{angle:shot.angle,headAt:1});
 refresh()
}
function paintHome(){
 const go=unfinished(),done=Object.values(completed).filter(Boolean).length;
 const about=(st,k,r,d,n)=>st.solo?(d?.name||(k==='practice'?'Tập tự do':'Tập '+label(st.mode)))+' · '+n+' cú':label(st.mode)+' · '+(k==='cpu'?called(r.foe in Catalog.people?r.foe:pref.foe)+' ('+rankTag(r.level)+')':pref.names[0]+' – '+pref.names[1])+(r.to>1?' · '+r.won.join(' – ')+' · ván '+r.rack:'');
 const wait=get('kept',null),big=(id,i,a,b,first)=>'<button class="'+(first?'primary':'secondary')+' big" id="'+id+'">'+ico(i)+'<span><b>'+a+'</b><small>'+b+'</small></span></button>';
 $('homeCoins').innerHTML=bag.coins();
 $('homeName').hidden=!Ranks.on;$('homeName').innerHTML=ico('pen')+'<b>'+(tidy(pref.name)||'Đặt tên')+'</b>';
 $('hero').innerHTML=(wait?.state?big('hKept','play','Chơi tiếp',about(wait.state,wait.kind,wait.race,null,0),true):'')+
  (go?big('hResume',state.solo?'repeat':'play',state.solo?'Tập tiếp':'Chơi tiếp',about(state,kind,race,drill,count),!wait?.state):'')+
  big('hQuick','fast','Đấu nhanh',terms(),!go&&!wait?.state);
 $('cards').innerHTML=[['cpu','target','Đấu với máy',Object.keys(Catalog.people).length+' cơ thủ, 9 hạng'],['local','two','Hai người','Chung một máy'],['net','online','Online',Ranks.on?'Người lạ hoặc bạn bè':'Mời bằng mã phòng'],['train','repeat','Luyện tập','Xếp bi, tập lặp lại'],['school','school','Học bi-a',done+' / '+Academy.lessons.length+' bài'],['shop','shop','Cửa hàng','Cơ, bàn, bi']]
  .map(([k,i,a,b])=>'<button data-card="'+k+'">'+ico(i)+'<b>'+a+'</b><small>'+b+'</small></button>').join('');
 $('wear').innerHTML=[['arena','Không gian'],['table','Bàn'],['balls','Bộ bi'],['play','Cơ']].map(([k,n])=>'<button data-wear="'+k+'"><small>'+n+'</small><b>'+bag.item(k).name+'</b></button>').join('');
 if(go)bind('hResume',resume);
 if(wait?.state)bind('hKept',()=>{put('kept',null);put('match',wait);leaveHome();restore()});
 bind('hQuick',()=>loadMatch(lastMode(),'cpu'));
 // The owner opens things for one phone by its code, so it stands where nobody has to look for it.
 const mark=$('homeCode'),own=()=>mark.innerHTML='Mã máy <b>'+Locks.code.slice(0,3)+' '+Locks.code.slice(3)+'</b>';mark.hidden=!WEB||Locks.open||!!globalThis.hideCode||Ranks.on;own();
 mark.onclick=()=>{const text='Mã máy PoolLab 3 của mình: '+Locks.code;if(navigator.share)navigator.share({text}).catch(()=>{});else navigator.clipboard?.writeText(text).then(()=>{mark.textContent='Đã chép mã máy';setTimeout(own,1800)},()=>{})};
 for(const b of $('cards').children)b.onclick=()=>{const k=b.dataset.card;if(k==='train')practise();else if(k==='school')academy();else if(k==='shop')bag.shop('play');else matches(false,{player:k})};
 for(const b of $('wear').children)b.onclick=()=>bag.shop(b.dataset.wear)
}
$('homeRank').hidden=!Ranks.on;bind('homeRank',()=>standings());bind('homeName',()=>askName({}));bind('homeSet',()=>settings());bind('homeReel',()=>reels());bind('homeRules',()=>rules(lastMode()));
bind('homeSound',()=>{pref.sound=!pref.sound;audio.unlock();savePrefs();refresh();if(pref.sound)bell('ball',810)});
const padText=()=>{$('padHint').innerHTML=pref.stroke==='real'?'Kéo xuống<br>đẩy lên':'Kéo xuống<br>rồi thả'};
function restore(){
 const last=get('match',null);
 if(!last?.state||!(last.state.mode in Rules.info)){loadMatch('8','cpu',{to:1});return}
 if(net)hangUp();
 // An online match may go on for half an hour after the app was closed.
 const room=last.kind==='net'&&last.net&&Date.now()-last.net.when<18e5?last.net:null;
 if(last.kind==='net'&&!room){const wait=get('kept',null);if(wait?.state&&wait.kind!=='net'){put('kept',null);put('match',wait);restore()}else loadMatch(last.state.mode,'cpu');return}
 close();resetMotion();({state,shot,kind,count}=last);history=last.history||[];race=newRace(last.race);race.level=CPU.rankOf(race.level);if(!(race.foe in Catalog.people))race.foe=pref.foe;me=last.me||0;lesson=null;li=-1;drill=last.drill?.state?last.drill:null;
 if(room){connect(room.code,room.host,room);net.queue=[]}
 setTable();if(shot?.kind==='break'&&!away())shot.kind=stock();if(state.over&&!room){if(last.race&&!state.solo)nextRack();else loadMatch(state.mode,kind);return}
 botStart();enter();refresh();startClock();
 if(room&&state.over)endScreen({message:'',seen:true})
}

/* ------ Two phones. Each keeps the whole match; the one whose turn it is sends
   its shot and then the result, and both apply the same rules to it. ------ */
const LIMIT=60,EDITION=6;
// This phone, for the other side only: whoever comes back with it is let in at once.
const myself=get('self','')||(v=>(put('self',v),v))(Relay.newCode()+Relay.newCode());
const wire=list=>list.map(b=>[b.id,b.x,b.y,b.out?1:0]);
function unwire(list){
 for(const [id,x,y,out] of list){const b=idBall(id);if(b&&Number.isFinite(x+y))Object.assign(b,{x,y,out:!!out,z:0,vx:0,vy:0,vz:0,rx:0,ry:0,wz:0})}
}
const outcome=e=>({first:e.first,potted:e.potted,pots:e.pots,railBalls:e.railBalls,home:e.home,railsAfter:e.railsAfter,cueRails:e.cueRails,hits:e.hits,flown:e.flown});
// How far the match is. My own shot counts while its balls still run.
const progress=()=>race.game*1e6+race.rack*1000+count+(state.over?.5:(report||swinging())&&!away()?.25:0);
// Whatever the other phone sends is checked before it is used.
const known=(list,k)=>typeof k==='string'&&Object.keys(list).includes(k)?k:null;
const ids=list=>(Array.isArray(list)?list:[]).filter(idBall);
const verdict=e=>({first:idBall(e?.first)?e.first:null,potted:ids(e?.potted),pots:(Array.isArray(e?.pots)?e.pots:[]).filter(p=>idBall(p?.id)).map(p=>({id:p.id,pocket:+p.pocket||0})),railBalls:ids(e?.railBalls),home:ids(e?.home),railsAfter:+e?.railsAfter||0,cueRails:+e?.cueRails||0,flown:ids(e?.flown),
 hits:(Array.isArray(e?.hits)?e.hits:[]).filter(h=>idBall(h?.id)).map(h=>({...h,rails:+h.rails||0}))});
// How a player is seen by the others: name, figure and cues.
const card=()=>({name:tidy(pref.name,'Đối thủ'),cues:{play:bag.using('play'),break:bag.using('break'),jump:bag.using('jump')},avatar:pref.avatar});
const cuesOf=d=>Object.fromEntries(Object.keys(Catalog.cues).map(k=>[k,known(Catalog.cues[k],d?.cues?.[k])||Object.keys(Catalog.cues[k])[0]]));
function connect(code,host,was={}){
 if(net)hangUp();
 const mine={host,id:was.id||null,name:was.name||'',cues:was.cues||null,rank:was.rank||null,queue:[],blow:null,mine:false,theirs:false,sent:0,shown:'',crowd:new Map,shows:!!host,heard:0};
 const on=f=>(...a)=>{if(net===mine)f(...a)};
 net=mine;
 mine.link=Relay.link(code,host,{
  peer:on(()=>mine.link.send('hello',{v:EDITION,...card(),id:mine.id,at:mine.id&&kind==='net'?progress():0})),
  state:on(s=>{mine.gap=s==='live'?0:Date.now();if(kind==='net')refresh();else roomNote()}),
  message:on((type,d)=>{try{receive(type,d)}catch(e){console.warn('net',type,e)}}),
  crowd:on(gather)
 },myself)
}
function hangUp(){const n=net;net=null;if(n&&!n.watch)put('wait',null);n?.link.close()}
// A room in which nobody has met yet. A phone may throw the page away while its player is
// in another app sending the code, so the room is written down and opened again.
function holdRoom(){if(net&&!net.watch&&!net.id&&!net.rank)put('wait',{code:net.link.code,host:net.host,plan:net.plan||null,when:Date.now()})}
function backToRoom(){
 const w=get('wait',null);put('wait',null);
 if(!w||!(Date.now()-w.when<18e5)||Relay.clean(String(w.code)).length!==Relay.size||!Relay.able())return;
 if(!w.host)joinRoom(w.code);else if(types.includes(w.plan?.mode))openRoom(w.plan.mode,w)
}
function strangers(who,mine,why='chơi chung'){
 hangUp();openBox('Hai bản PoolLab khác nhau','<p>'+who+' cần cập nhật PoolLab để '+why+'.</p>'+(mine&&WEB?'<div class="actions"><button class="primary" id="renew">Tải bản mới</button></div>':''));if($('renew'))bind('renew',()=>globalThis.renewWeb?.()??location.reload())
}
function receive(type,d){
 if(!d||typeof d!=='object')d={};
 if(type==='broken'){hangUp();openBox('Chưa chơi online được','<p>Máy này thiếu phần mã hóa cần cho phòng chơi. '+updateWeb+' rồi thử lại.</p>');return}
 if(type==='full'){if(!net.id){roomNote('Phòng này đang có đủ hai người chơi.');if($('peek'))$('peek').hidden=false}return}
 if(type==='hello'){
  net.name=tidy(d.name,'Đối thủ');net.who=known(Catalog.people,d.avatar)||'khai';net.cues=cuesOf(d);
  if(d.v!==EDITION){strangers(d.v<EDITION?'Máy của đối thủ':'Máy của bạn',d.v>EDITION);return}
  if(net.host&&!net.id){
   net.id=Relay.newCode();const {mode,to,alt}=net.plan,open=Math.random()<.5?1:0;
   const deal={mode,to,alt,table:bag.using('table'),open,guide:!!net.rank||pref.guide,calls:!net.rank&&pref.calls,home:!!net.rank||pref.home};
   net.link.send('start',{id:net.id,...deal});begin(deal);exhibit()
  }else if(net.id){
   // One of us was away. Whoever got further tells the other.
   if(kind==='net'&&report&&away())net.orphan=true;
   if(net.host&&d.id!==net.id||progress()>d.at||progress()===d.at&&net.host){if(report||swinging())net.owes=true;else share()}
  }
  refresh();return
 }
 if(type==='start'&&!net.host){if(types.includes(d.mode)){net.id=String(d.id);begin(d)}return}
 if(type==='sync'){adopt(d);return}
 if(kind!=='net')return;
 if(type==='aim'){followCue(d);return}
 if(type==='bye'){
  const over=race.done,rank=net.rank;hangUp();if(film)endFilm(true);report=null;Object.assign(stroke,{phase:'idle',pull:0,to:0});
  const gain=over?0:bag.earn(bag.reward('net',state.mode));race.done=true;state.over=true;race.rival=nameOf(1-me);
  if(rank&&!over)rankSay(rank,true,true);
  openBox((race.rival)+' đã rời phòng','<p>'+(over?'Trận đấu đã xong.':'Bạn được xử thắng trận này.')+'</p>'+(gain?'<div class="note">Phần thưởng<span class="gain">+'+bag.coins(gain)+'</span></div>':'')+rankNote(rank&&!over&&rank)+'<div class="actions"><button class="primary" id="ok">Về sảnh</button></div>');
  shut=()=>fallBack(state.mode);bind('ok',close);return
 }
 net.queue.push([type,d]);drain();request()
}
function begin(d){
 put('wait',null);
 if(!lesson&&unfinished()&&!state.solo&&kind!=='net')put('kept',get('match',null));
 shut=null;kind='net';me=net.watch||net.host?0:1;net.mine=net.theirs=false;net.queue=[];
 race=newRace({to:limit(+d.to||1,1,99),alt:!!d.alt,table:known(Catalog.tables,d.table),guide:d.guide!==false,calls:!!d.calls,home:!!d.home,open:d.open?1:0,first:d.open?1:0,rival:net.name});
 bag.endTrial();rackUp(d.mode);if(net.rank)net.rank.beat=0;
 notice(nameOf(state.turn)+' phá bi trước. '+(race.to>1?'Chạm '+race.to+'.':''),3600)
}
// Works through what the other phone sent, one thing after the other.
function drain(){
 if(watching()&&!film&&net.queue.filter(q=>q[0]==='shot').length>1){catchUp();return}
 while(net&&kind==='net'&&net.queue.length&&!report&&!swinging()&&!film){
  const [type,d,seat]=net.queue[0];
  // A word that does not fit: something was missed. The next look at the table puts it right.
  if(watching()&&(type==='end'||type==='shot'&&seat!==state.turn)){net.queue.shift();net.link.ask();continue}
  if(type==='end'&&!away()){net.queue.shift();continue}
  if(type==='end')return;
  net.queue.shift();
  if(type==='shot'&&away()){
   unwire(d.b);state.call=d.call?.push&&state.push?{push:true}:d.call&&state.calls?{id:+d.call.id||0,pocket:limit(Math.round(+d.call.pocket)||0,0,5)}:null;
   const [a,p,sx,sy,k,club,up,el]=d.blow,num=(v,lo,hi)=>limit(+v||0,lo,hi);
   net.blow=[+a||0,num(p,0,1.2),num(sx,-1,1),num(sy,-1,1),strokeOf(k),{force:num(club?.force,.8,1.2),spin:num(club?.spin,.8,1.3)},num(up,0,.2),num(el,0,1.3)];
   shot={angle:+d.shot.angle||0,power:num(d.shot.power,0,1),sx:num(d.shot.sx,-2,2),sy:num(d.shot.sy,-2,2),kind:net.blow[4],el:num(d.shot.el,0,80)||undefined};aimTo=shot.angle;
   const foe=player();Object.assign(stroke,{phase:foe?.visible&&!foe.set0?'await':'push',t:0,from:Math.max(stroke.pull,pullOf(shot.power)*.75),power:shot.power,id:null});
   audio.unlock();refresh()
  }else if(type==='pass'&&away()){handOver('Hết giờ. Đến lượt '+(watching()?nameOf(1-state.turn):'bạn')+'.')}
  else if(type==='back'&&away()){handBack()}
  else if(type==='grant'&&!away()&&d.n===count&&!state.over&&!state.opening&&isPool()){net.link.send('granted',{n:count});granted()}
  else if(type==='granted'&&away()&&d.n===count&&!state.over)granted()
  else if(type==='ready'&&watching()){if(state.over&&net.sure.add(seat).size>1)bothReady()}
  else if(type==='ready'){net.theirs=true;if(net.mine)bothReady();else if(!modal)notice(nameOf(1-me)+' đã sẵn sàng.')}
 }
}
function showCue(t){
 const now=[+shot.angle.toFixed(5),shot.sx,shot.sy,shot.kind,Math.round(Math.max(0,stroke.pull)),+cue().x.toFixed(2),+cue().y.toFixed(2),shot.el||0,tilted()&&!raised?1:0,
  // How the player is seen: bent over the cue, standing behind the ball, or walking about.
  ...palm&&!palm.off?[3,null,null,+(palm.roll%62.8318).toFixed(2),Math.round(palm.slide),+palm.near.toFixed(2),palm.what,palm.i===3?1:0,Math.round(palm.at[0]),Math.round(palm.at[1]),+palm.at[2].toFixed(3)]:chalk.t?[4]:stroke.phase==='hold'&&stroke.pull>3||rig.mode==='aim'&&rig.headTo<=.5&&!chalk.t?[0]:rig.mode==='walk'?[2,...rig.spot]:[1]],sig=now.join();
 if(t-net.sent<(sig===net.shown?1500:palm?85:110))return;
 net.sent=t;net.shown=sig;net.link.flash('aim',now)
}
const strokeOf=k=>k==='masse'?k:known(Catalog.cues,k)||'play';
function followCue([a,sx,sy,k,pull,x,y,el,flat,stands,wx,wz,roll,slide,near,what,mine,px,pz,face],seat){
 // What the other one does with the cue between the shots.
 const num=(v,lo,hi)=>limit(+v||0,lo,hi),does=stands===3?{does:'show',roll:num(roll,-63,63),slide:num(slide,40,540),near:num(near,0,1),face:num(face,-7,7),what:strokeOf(what),item:watching()?foeCue(strokeOf(what),net.sides[mine?1-seat:seat].cues):mine?bag.item('play'):foeCue(strokeOf(what))}:stands===4?{does:'chalk'}:{};
 if(does.does==='show')wx=num(px,-560,1560),wz=num(pz,-520,1020);
 const idle=watching()?seat!==state.turn||state.over:!away();
 if(idle&&net)net.idle=does.does==='show'?{...does,at:[wx,wz]}:null;
 if(idle||report||swinging()||film||net.queue.length||![a,sx,sy,pull,x,y].every(Number.isFinite))return;
 aimTo=a;Object.assign(shot,{sx,sy,kind:strokeOf(k),el:+el||undefined});
 net.pose={...does,flat:!!flat,stands:+stands||0,at:Number.isFinite(wx)&&Number.isFinite(wz)?[clamp(wx,-560,1560),clamp(wz,-520,1020)]:null};
 if(placing())Object.assign(cue(),{x,y});
 stroke.phase='hold';stroke.id=null;stroke.to=clamp(pull,0,DRAW);request()
}
function share(){
 if(!net)return;net.owes=false;
 net.link.send('sync',{id:net.id,state,race,count,mine:net.mine})
}
function adopt(d){
 const next=Rules.revive(d.state),r=d.race||{},n=v=>Math.round(limit(+v||0,0,999));if(!next)return;
 if(net.watch)net.need=false;
 shut=null;close();if(!net.watch)put('wait',null);
 const fresh=kind!=='net';
 if(fresh&&net.watch){if(!lesson&&unfinished()&&!state.solo)put('kept',get('match',null));bag.endTrial()}
 resetMotion();kind='net';me=net.watch||net.host?0:1;net.id=String(d.id);net.queue=[];net.orphan=false;net.pose=net.idle=null;net.sure?.clear();
 race=newRace({game:n(r.game),to:n(r.to)||1,won:[n(r.won?.[0]),n(r.won?.[1])],rack:n(r.rack)||1,first:r.first?1:0,open:r.open?1:0,alt:!!r.alt,done:!!r.done,rival:net.name,guide:r.guide!==false,calls:!!r.calls,home:!!r.home,table:known(Catalog.tables,r.table)});state=next;count=+d.count||0;lesson=null;li=-1;history=[];
 net.theirs=!!d.mine;net.mine=false;
 shot={angle:0,power:.5,sx:0,sy:0,kind:stock()};setTable();
 if(!state.over){if(zone()==='line')aimTo=0;else autoAim()}
 botStart();enter();refresh();save();startClock();if(net.watch&&d.left>0)clockAt-=(LIMIT-Math.min(LIMIT,d.left))*1000;
 if(!net.watch)notice(fresh?'Vào lại trận đấu.':'Đã nối lại.');else if(fresh)notice('Đang xem trực tiếp '+nameOf(0)+' – '+nameOf(1)+'.',3200);
 if(race.done&&net.rank&&!net.watch&&rankLast?.match!==net.rank.match)rankSay(net.rank,race.won[me]>race.won[1-me]);
 if(state.over)endScreen({message:'',seen:true})
}
// Both have to agree before the balls are set up again.
function ready(){
 if(!net||!state.over||net.mine)return;
 net.mine=true;net.link.send('ready',{rack:race.rack});
 if(net.theirs)bothReady();else{endScreen({message:'',seen:true})}
}
function waitNote(){const b=$('again');b.disabled=true;b.textContent='Đang chờ '+nameOf(1-me)+'…'}
function bothReady(){net.mine=net.theirs=false;net.sure?.clear();nextRack();notice(nameOf(state.turn)+' phá bi.',2600);exhibit()}
// The clock runs only while both phones are connected.
let clockAt=0,clockRun=0,clockSeen=0;
const timeLeft=()=>Math.max(0,LIMIT-(Date.now()-clockAt)/1000);
function startClock(){clockAt=clockSeen=Date.now();clearInterval(clockRun);if(kind==='net')clockRun=setInterval(tock,500)}
function tock(){
 if(kind!=='net'||!net){clearInterval(clockRun);return}
 // Time during which the phone was locked or the game lay in the background does not count.
 const now=Date.now(),gap=now-clockSeen;clockSeen=now;if(gap>2500){clockAt+=gap;return}
 // Whoever looks at an old shot while the match goes on is brought back to it.
 if(watching()){if(film&&!saving&&net.queue.length){net.late||=now;if(now-net.late>9000){net.late=0;endFilm()}}else net.late=0}
 if(net.rank)rankBeat(now);
 if(net?.link.state!=='live'||report||swinging()||state.over){clockAt+=500;return}
 if(net.crowd)for(const [k,c] of net.crowd)if(now-c.at>26000)net.crowd.delete(k);
 if(!document.hidden)refresh();
 if(timeLeft()<=0&&!away()&&!film){net.link.send('pass',{});handOver('Hết giờ. Mất lượt.')}
 else if(film&&!away()&&timeLeft()<15)endFilm()
}
function handOver(msg){
 Rules.pass(state);count++;editing=false;Object.assign(stroke,{phase:'idle',pull:0,to:0,id:null});chalk.want=false;
 autoAim();botStart();if(!away()){askChalk();rig.go('aim',{angle:shot.angle,headAt:1})}
 startClock();refresh();save();notice(msg,2600);drain()
}
// After a push out: the one who made it has to shoot again.
function handBack(){
 if(!state.offer||report||film||swinging()||state.over)return;
 const who=nameOf(state.turn),mine=!away();
 if(kind==='net'){if(mine)net?.link.send('back',{})}else if(mine)snapshot();
 Rules.giveBack(state);count++;hush();editing=false;mind=null;botAt=backAt=0;Object.assign(stroke,{phase:'idle',pull:0,to:0,id:null});chalk.want=false;chalk.t=0;
 autoAim();botStart();if(!away()){askChalk();rig.go('aim',{angle:shot.angle,headAt:1})}
 startClock();refresh();save();
 notice(who+' trả lại cú đánh. '+(kind==='local'?nameOf(state.turn):away()?nameOf(state.turn):'Bạn')+' phải chạm bi '+Rules.legalIds(state)[0]+' trước.',4200);drain()
}
const inviteFans=()=>APP.site?'Vào xem tụi mình đánh bi-a trực tiếp nhé! Mã phòng '+net.link.code+'\n'+APP.site+'?xem='+net.link.code:'Vào PoolLab, chọn Online, nhập mã '+net.link.code+' rồi bấm Xem để xem tụi mình đánh nhé!';
function sendOut(text,button){if(globalThis.Host?.share)Host.share(text);else if(navigator.share)navigator.share({text}).catch(()=>{});else navigator.clipboard?.writeText(text).then(()=>{const b=$(button);if(b)b.textContent='Đã chép lời mời'},()=>{})}
const invite=()=>APP.site?'Vào đánh bi-a với mình nhé! Mã phòng '+net.link.code+'\n'+APP.site+'?phong='+net.link.code:'Vào PoolLab, chọn Online, nhập mã '+net.link.code+' để đánh với mình nhé!';
function openRoom(mode,old){
 if(!Relay.able()){receiveless();return}
 connect(old?.code||Relay.newCode(),true);net.plan=old?.plan||{mode,to:pref.race,alt:pref.breaks==='alt'};holdRoom();
 const code=net.link.code;
 openBox('Phòng của bạn','<p>Gửi mã này cho người chơi cùng. Trận bắt đầu ngay khi người kia vào phòng. Khi đã đủ hai người, ai có mã cũng vào xem được.</p><div class="code" aria-label="Mã phòng">'+code.slice(0,3)+' '+code.slice(3)+'</div><p id="roomNote" class="center"></p><div class="note">'+label(mode)+' · '+races[net.plan.to]+' · '+bag.item('table').name+'</div><div class="actions"><button class="secondary" id="cancel">Hủy phòng</button><button class="primary" id="share">Gửi mã</button></div>','','room');
 shut=()=>{if(kind!=='net')hangUp()};bind('cancel',close);
 bind('share',()=>sendOut(invite(),'share'));
 roomNote();blocked()
}
function receiveless(){openBox('Chưa chơi online được','<p>Phần hiển thị web của máy đã cũ. '+updateWeb+' rồi thử lại.</p>')}
function joinRoom(text){
 const code=Relay.clean(text||'');
 if(code.length!==Relay.size){const n=$('codeNote');if(!n)return;n.hidden=false;n.textContent='Mã phòng có '+Relay.size+' ký tự. Hãy xem lại.';return}
 if(!Relay.able()){receiveless();return}
 connect(code,false);holdRoom();
 openBox('Vào phòng '+code.slice(0,3)+' '+code.slice(3),'<p id="roomNote" class="center"></p><div class="actions"><button class="secondary" id="cancel">Thôi</button><button class="primary" id="peek" hidden>Vào xem trực tiếp</button></div>','','room');
 shut=()=>{if(kind!=='net')hangUp()};bind('cancel',close);bind('peek',()=>watchRoom(code));roomNote();blocked();
 const mine=net;setTimeout(()=>{if(net===mine&&!mine.id&&mine.link.state==='open')roomNote('Chưa thấy ai trong phòng này. Hãy xem lại mã, hoặc nhờ chủ phòng mở lại PoolLab.')},14000)
}
// Some guest networks let only web pages through.
function blocked(){const mine=net;setTimeout(()=>{if(net===mine&&mine&&!mine.id&&mine.link.state==='off')roomNote('Chưa nối được máy chủ. Nếu đang dùng Wi-Fi công ty hoặc quán, hãy thử chuyển sang 4G.')},11000)}
function roomNote(text){
 const el=$('roomNote');if(!el||!net)return;
 el.textContent=text||(net.watch?{off:'Đang kết nối…',open:'Đang tìm phòng…',live:'Đã thấy phòng, đang chờ hai người chơi…',quiet:'Người chơi đang mất mạng…'}:{off:'Đang kết nối…',open:net.host?'Đang chờ người chơi thứ hai…':'Đang tìm phòng…',live:'Đã gặp nhau, đang xếp bi…',quiet:'Người kia đang mất mạng…'})[net.link.state]
}
/* ------ Strangers and the ranking (ranks.js). A match found there is a race to three
   with the same terms for everybody, and counts for the points. ------ */
const kinds={any:'Bi nào cũng được',9:'9 bi',8:'8 bi'},pts=n=>n.toLocaleString('vi-VN');
// The name of this phone in the ranking. No two players have the same one.
const named=()=>!!tidy(pref.name)&&get('nick','')===pref.name+'/'+pref.avatar;
async function signIn(v){
 const face=pref.avatar,r=await Ranks.me(v,face);
 if(r.me){pref.name=tidy(r.me.nick);savePrefs();put('nick',pref.name+'/'+face)}
 return r
}
async function findFoe(){
 if(!Relay.able()){receiveless();return}
 if(named()){seek();return}
 if(!tidy(pref.name)){askName({go:'Tìm người lạ',then:()=>seek()});return}
 openBox('Tìm người lạ','<p class="center">Đang kết nối…</p>','','hall');const at=dialog.firstChild,r=await signIn(pref.name);if(dialog.firstChild!==at||modal!=='hall')return;
 if(r.me)seek();else askName({why:Ranks.why(r),go:'Tìm người lạ',then:()=>seek()})
}
// later: may be put off, and without a connection the name is kept and told to the hall next time.
function askName({title='Chọn tên của bạn',why='',go='Lưu tên',then=close,later=false}){
 openBox(title,'<p>Người khác thấy tên này khi đánh với bạn và trong bảng xếp hạng. Mỗi tên chỉ một người dùng, muốn đổi lúc nào cũng được.</p>'+field('nick2','Tên của bạn',tidy(pref.name))+'<p id="nickNote" class="warn"'+(why?'':' hidden')+'>'+why+'</p><div class="actions">'+(later?'<button class="secondary" id="later">Để sau</button>':'')+'<button class="primary" id="yes">'+go+'</button></div>','','hall');
 const at=dialog.firstChild,say=t=>{$('nickNote').hidden=!t;$('nickNote').textContent=t};if(later)bind('later',close);
 bind('yes',async()=>{
  const v=tidy($('nick2').value),b=$('yes');if(v.length<2){say(Ranks.why({why:'short'}));return}
  if(v===pref.name&&named()){then();return}
  b.disabled=true;b.textContent='Đang kiểm tra…';say('');const r=await signIn(v);if(dialog.firstChild!==at||modal!=='hall')return;
  if(r.me){then();return}
  if(later&&!r.code){pref.name=v;savePrefs();close();notice('Chưa có mạng. Tên sẽ được đăng ký khi bạn tìm người lạ.',3600);return}
  b.disabled=false;b.textContent=go;say(Ranks.why(r))
 });
 $('nick2').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur();$('yes').click()}}
}
// The first time in the game, and until a name is chosen.
function greet(){if(Ranks.on&&home&&!modal&&!named())askName({title:tidy(pref.name)?'Tên của bạn trong game':'Chào mừng đến PoolLab',go:'Vào chơi',later:true})}
function seek(tries=0){
 const born=Date.now();let search=null,tick=0,found=false;
 openBox('Tìm người lạ',buttons(kinds,pref.hall||'any','hall')+'<p id="roomNote" class="center">Đang kết nối…</p><p class="center"><small id="hallNote">Chạm 3, có đường ngắm, tính điểm xếp hạng.</small></p><div class="actions"><button class="secondary" id="cancel">Thôi</button><button class="secondary" id="bot">Đấu với máy</button></div>','','room');
 const say=t=>{const el=$('roomNote');if(el&&!found)el.textContent=t},stop=()=>{search?.stop();clearInterval(tick)};
 let state0='off';const show=()=>{const s=Math.floor((Date.now()-born)/1000);say(state0==='wait'?'Đang tìm đối thủ… '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'Đang kết nối…');if(s>=30&&$('hallNote'))$('hallNote').textContent=state0==='wait'?'Chưa có ai đang tìm trận. Bạn chờ thêm, hoặc đấu với máy trước.':'Chưa nối được máy chủ. Hãy kiểm tra mạng.'};
 const pair=(what,d)=>{
  if(what==='who'){put('nick','');stop();findFoe();return}
  if(what!=='pair'){state0=what;show();return}
  found=true;stop();const mode=types.includes(d.mode)?d.mode:'9';
  const foe={nick:tidy(d.foe?.nick,'Đối thủ'),pts:Math.round(+d.foe?.pts||0)};
  connect(d.code,!!d.host);net.rank={match:String(d.match),foe};net.plan={mode,to:3,alt:true};
  $('title').textContent='Đã có đối thủ';dialog.querySelector('.seg').hidden=true;$('bot').hidden=true;$('hallNote').innerHTML='<b>'+foe.nick+'</b> · '+pts(foe.pts)+' điểm · '+label(mode);
  roomNote();bell('ball',600);shut=()=>{if(kind!=='net')hangUp()};
  // The other one may have gone in the very moment of being found.
  const mine=net;setTimeout(()=>{if(net!==mine||mine.id)return;hangUp();shut=null;if(tries<4)seek(tries+1);else{openBox('Chưa vào được bàn','<p>Không nối được với đối thủ. Nếu đang dùng Wi-Fi công ty hoặc quán, hãy thử chuyển sang 4G.</p><div class="actions"><button class="primary" id="ok">Tìm lại</button></div>');bind('ok',()=>seek())}},22000)
 };
 search=Ranks.find(pref.hall||'any',EDITION,pair);tick=setInterval(show,1000);shut=stop;
 options('hall',v=>{pref.hall=v;savePrefs();search.mode(v)});
 bind('cancel',()=>{close();matches(false,{player:'net'})});bind('bot',()=>{close();loadMatch(lastMode(),'cpu')})
}
async function standings(back){
 openBox('Bảng xếp hạng','<p class="center">Đang tải…</p>','','hall');const at=dialog.firstChild,r=await Ranks.top();if(dialog.firstChild!==at||modal!=='hall')return;
 const row=(p,i,own)=>'<li class="'+(own?'own':'')+'"><b>'+i+'</b><img src="shop/face-'+(known(Catalog.people,p.avatar)||'khai')+'.jpg" alt=""><span>'+tidy(p.nick,'?')+'</span><small>'+(+p.won||0)+' thắng, '+(+p.lost||0)+' thua</small><strong>'+pts(+p.pts||0)+'</strong></li>',list=Array.isArray(r.top)?r.top:null,me0=r.me;
 openBox('Bảng xếp hạng',(!list?'<p>'+Ranks.why(r)+'</p>':list.length?'<ol class="board">'+list.map((p,i)=>row(p,i+1,p.mine)).join('')+(me0?.place>list.length?row(me0,me0.place,true):'')+'</ol>':'<p>Chưa có ai trong bảng. Thắng trận đầu tiên để đứng đầu!</p>')+(list&&!me0?.place?'<p><small>Đánh xong một trận với người lạ là bạn có tên trong bảng. Ai cũng bắt đầu từ 1.000 điểm.</small></p>':'')+'<div class="actions"><button class="secondary" id="back">Quay lại</button><button class="primary" id="find2">Tìm người lạ</button></div>','','hall');
 bind('back',back||close);bind('find2',()=>findFoe())
}
// The points of the match that just ended, once the hall knows them.
let rankLast=null;
const rankNote=r=>r?'<p class="center" id="rankNote">'+rankText(r)+'</p>':'';
const rankText=r=>{const a=rankLast?.match===r.match?rankLast.a:null;return !a||a.state==='wait'||!a.code?a?.slow?'Đang chờ máy của đối thủ xác nhận. Điểm sẽ được cộng sau ít phút.':'Đang tính điểm hạng…':a.state==='done'?'Điểm hạng: <b>'+pts(a.pts)+'</b> ('+(a.gain>0?'+':a.gain<0?'−':'')+Math.abs(a.gain)+')'+(a.gain?'':'. Hai bạn đã đánh đủ 3 trận tính điểm hôm nay.'):'Trận này không tính điểm hạng.'};
function rankSay(r,won,gone){
 let n=0;rankLast={match:r.match,a:null};
 Ranks.done(r.match,won,gone,a=>{if(rankLast?.match!==r.match)return;rankLast.a={...a,slow:++n>5};const el=$('rankNote');if(el)el.innerHTML=rankText(r)})
}
// Once a minute the hall hears that this phone is still at the table, and tells if the
// match was closed while it was away.
async function rankBeat(now){
 const mine=net,r=mine.rank;if(race.done)return;
 if(!(now-r.beat<6e4)){
  r.beat=now;const a=await Ranks.beat(r.match);if(net!==mine||race.done)return;
  if(!a.code)r.beat=now-5e4;
  if(a.state==='done'||a.state==='void'){rankLast={match:r.match,a};endRanked('Trận đã khép lại',a.state==='void'?'Trận này không tính điểm.':a.gain>0?'Bạn được xử thắng.':'Bạn vắng mặt quá lâu nên bị xử thua.',r);return}
 }
 // The other one has been away for three minutes: this one need not wait any longer.
 if(mine.link.state==='quiet'&&mine.gap&&now-mine.gap>18e4&&!modal&&now-(r.asked||0)>9e4){
  r.asked=now;confirmBox('Đối thủ mất kết nối',nameOf(1-me)+' đã mất kết nối hơn 3 phút. Bạn có thể nhận thắng hoặc chờ thêm.','Nhận thắng',()=>{if(net!==mine){close();return}if(mine.link.state==='live'){close();notice(nameOf(1-me)+' vừa quay lại.');return}rankSay(r,true,true);endRanked('Bạn thắng trận!',nameOf(1-me)+' đã bỏ trận.',r)});
  $('cancel').textContent='Chờ thêm'
 }
}
function endRanked(title,text,r){
 hangUp();if(film)endFilm(true);report=null;Object.assign(stroke,{phase:'idle',pull:0,to:0});race.done=true;state.over=true;race.rival=r.foe.nick;
 openBox(title,'<p>'+text+'</p>'+rankNote(r)+'<div class="actions"><button class="primary" id="ok">Về sảnh</button></div>');
 shut=()=>fallBack(state.mode);bind('ok',close)
}
function roomInfo(){
 const code=net.link.code,names=[...net.crowd?.values()||[]].map(c=>c.name);
 if(watching()){
  openBox('Đang xem trực tiếp',score2()+'<div class="note">'+label(state.mode)+' · '+(race.to>1?'Chạm '+race.to:'1 ván')+' · '+tableNow().name+' · Phòng '+code+(net.fans?' · '+net.fans+' người đang xem':'')+'</div><div class="actions"><button class="secondary" id="quit">'+ico('leave')+'Thôi xem</button><button class="secondary" id="fansIn">Mời thêm người xem</button><button class="primary" id="ok">Xem tiếp</button></div>');
  bind('ok',close);bind('quit',leave);bind('fansIn',()=>sendOut(inviteFans(),'fansIn'));return
 }
 openBox('Trận online'+(net.rank?' · tính điểm':''),'<div class="tally"><span>'+nameOf(me)+'</span><b>'+race.won[me]+' – '+race.won[1-me]+'</b><span>'+nameOf(1-me)+'</span></div><div class="note">'+label(state.mode)+' · '+(race.to>1?'Chạm '+race.to:'1 ván')+' · '+tableNow().name+' · '+(race.guide?'Có':'Không')+' đường ngắm · Phòng '+code+'</div><p>Mỗi cú có '+LIMIT+' giây. Nếu mất mạng hay lỡ thoát, mở lại PoolLab trong 30 phút để đánh tiếp.</p><p>'+(names.length?'Đang xem: <b>'+names.slice(0,8).join(', ')+(names.length>8?' và '+(names.length-8)+' người nữa':'')+'</b>.':'Bạn bè có mã phòng thì vào xem trực tiếp được.')+'</p><div class="actions"><button class="secondary" id="quit">'+ico('leave')+'Rời trận</button><button class="secondary" id="fansIn">Mời người xem</button><button class="primary" id="ok">Chơi tiếp</button></div>');
 bind('fansIn',()=>sendOut(inviteFans(),'fansIn'));bind('ok',close);bind('quit',()=>confirmBox('Rời trận?','Đối thủ sẽ được xử thắng.'+(net.rank?' Bạn bị trừ điểm hạng.':''),'Rời trận',leave))
}
const score2=()=>'<div class="tally"><span>'+nameOf(0)+'</span><b>'+race.won[0]+' – '+race.won[1]+'</b><span>'+nameOf(1)+'</span></div>';
/* ------ Looking on. Whoever has the code hears what the two players tell each other
   (net.js) and plays the same shots. What somebody who comes in late lacks is the state
   of the table: that is asked for, and one of the players shows it, again after every
   shot, so that anything missed is put right by itself. ------ */
const fans=()=>{const n=kind!=='net'||!net?0:net.watch?net.fans:net.crowd.size;return n?' · <span class="fans">'+ico('eye')+n+'</span>':''};
function exhibit(){
 if(!net?.crowd?.size||!net.shows)return;
 if(kind!=='net'||!net.id){net.link.show({v:EDITION,wait:true});return}
 if(report||swinging()){net.link.show({v:EDITION,busy:true});return}
 const mine=card(),other={name:net.name,cues:net.cues,avatar:net.who};
 net.link.show({v:EDITION,id:net.id,p:progress(),state,race,count,left:Math.ceil(timeLeft()),fans:net.crowd.size,sides:net.host?[mine,other]:[other,mine]})
}
// Words from those who look on. The host answers; the guest only if the host cannot.
function gather(type,d,who){
 if(type==='scene'){net.heard=Date.now();if(!net.host)net.shows=false;return}
 if(type==='gone'){net.crowd.delete(who);refresh();return}
 if(type!=='look'&&type!=='seen')return;
 const name=tidy(d?.name,'Khách'),fresh=!net.crowd.has(who);
 if(fresh&&net.crowd.size>=99)return;
 net.crowd.set(who,{name,at:Date.now()});
 if(fresh){if(kind==='net'&&!film)notice(name+' vào xem.',2200);refresh()}
 if(type!=='look')return;
 if(net.shows)exhibit();else{const mine=net,at=Date.now();setTimeout(()=>{if(net===mine&&net.heard<at){net.shows=true;exhibit()}},1600)}
}
function catchUp(){net.need=true;net.queue=[];net.stuck=0;net.link.ask()}
const sideOf=(d,seat)=>{const name=tidy(d?.name,'');return{name:!name||name==='Đối thủ'?'Người chơi '+(seat+1):name,who:known(Catalog.people,d?.avatar)||'khai',cues:cuesOf(d)}};
function watchRoom(text){
 const code=Relay.clean(text||'');
 if(code.length!==Relay.size){const n=$('codeNote');if(!n)return;n.hidden=false;n.textContent='Mã phòng có '+Relay.size+' ký tự. Hãy xem lại.';return}
 if(!Relay.able()){receiveless();return}
 shut=null;if(net)hangUp();
 const mine={watch:true,host:false,id:null,sides:[sideOf(null,0),sideOf(null,1)],sure:new Set,fans:0,need:true,met:false,stuck:0,queue:[],blow:null,sent:0,shown:'',
  get name(){return this.sides[1].name},get who(){return this.sides[state.turn].who},get cues(){return this.sides[state.turn].cues}},on=f=>(...a)=>{if(net===mine)return f(...a)};
 net=mine;
 mine.link=Relay.watch(code,tidy(pref.name,'Khách'),{
  needs:()=>mine.need,
  state:on(()=>{if(kind==='net')refresh();else roomNote()}),
  message:on((type,d,seat)=>{try{onlook(type,d,seat)}catch(e){console.warn('watch',type,e)}})
 });
 openBox('Vào xem phòng '+code.slice(0,3)+' '+code.slice(3),'<p id="roomNote" class="center"></p><div class="actions"><button class="secondary" id="cancel">Thôi</button></div>','','room');
 shut=()=>{if(kind!=='net')hangUp()};bind('cancel',close);roomNote();blocked();
 setTimeout(()=>{if(net===mine&&!mine.id&&mine.link.state==='open')roomNote('Chưa thấy ai trong phòng này. Hãy xem lại mã phòng.')},14000);
 setTimeout(()=>{if(net===mine&&!mine.met&&mine.link.state==='live')roomNote('Chưa xem được. Ít nhất một trong hai người chơi cần cập nhật PoolLab.')},20000)
}
function onlook(type,d,seat){
 if(!d||typeof d!=='object')d={};
 if(type==='broken'){receive(type);return}
 if(type==='gap'){catchUp();return}
 if((type==='hello'||type==='scene')&&d.v!==EDITION){strangers(d.v<EDITION?'Máy của người chơi':'Máy của bạn',d.v>EDITION,'xem được');return}
 if(type==='hello'){net.sides[seat]=sideOf(d,seat);refresh();return}
 if(type==='scene'){
  net.met=true;
  if(d.wait||d.busy){if(kind!=='net')roomNote(d.wait?'Trận chưa bắt đầu. Đủ hai người chơi là bạn xem được ngay.':'Đang đợi cú này xong…');return}
  if(Array.isArray(d.sides))net.sides=[0,1].map(i=>sideOf(d.sides[i],i));
  net.fans=Math.round(limit(+d.fans||0,0,99));
  if(net.need||!(report||swinging()||film||net.queue.length)&&+d.p>progress())adopt(d);else refresh();
  return
 }
 if(type==='start'){if(!seat&&types.includes(d.mode)){net.id=String(d.id);net.need=false;begin(d);net.link.ask()}return}
 if(type==='sync'){adopt(d);return}
 if(kind!=='net'||net.need)return;
 if(type==='aim'){followCue(d,seat);return}
 if(type==='bye'){
  const who=nameOf(seat),names=[nameOf(0),nameOf(1)],over=race.done,score=score2(),mode=state.mode;
  race.names=names;hangUp();if(film)endFilm(true);report=null;Object.assign(stroke,{phase:'idle',pull:0,to:0});race.done=state.over=true;
  openBox(who+' đã rời phòng',score+'<p>'+(over?'Trận đấu đã xong.':'Trận đấu dừng ở đây.')+'</p><div class="actions"><button class="primary" id="ok">Về sảnh</button></div>');
  shut=()=>fallBack(mode);bind('ok',close);return
 }
 if(type==='grant')return;
 net.queue.push([type,d,seat]);drain();request()
}
// After a rack: only the two who play decide how it goes on.
function endSeen(res){
 const w=state.winner,more=!race.done;res.seen=true;
 openBox(w===null?'Hòa điểm':nameOf(w)+(more?' thắng ván '+race.rack:race.to>1?' thắng trận':' thắng')+'!',(race.to>1?score2():'')+'<p>'+(res.message||'')+'</p><p class="center">'+(more?'Đang chờ hai người chơi vào ván tiếp…':'Đang chờ hai người chơi đấu lại…')+'</p><div class="actions"><button class="secondary" id="change">Thôi xem</button><button class="secondary" id="seen">Xem lại</button></div>','','end');
 bind('change',leave);$('seen').hidden=!last;bind('seen',()=>again(res))
}
function leave(){
 const mode=state.mode;if(net?.rank&&!race.done&&!watching())Ranks.done(net.rank.match,false);
 net?.link.send('bye',{});hangUp();fallBack(mode)
}
function approach(){
 if(!canAim())return;
 aimTo=shot.angle=onto();
 rig.go('aim',{angle:shot.angle,headAt:0});request();save()
}
// The line onto the ball to be played. With several to choose from it is the one
// the player stands facing. An aim that already meets a legal ball stays as it is.
function onto(){
 const c=cue(),legal=Rules.legalIds(state).filter(id=>!idBall(id).out),now=meets(aimTo);
 if(legal.includes(now)&&(legal.length===1||rig.mode!=='walk'))return aimTo;
 const face=rig.mode==='walk'?rig.heading(c):aimTo;
 const open=legal.filter(id=>lineTo(id)!==null),pool=open.length?open:legal;
 if(!pool.length)return aimTo;
 const off=id=>Math.abs(wrap(towards(c,idBall(id))-face)),near=id=>distance(c,idBall(id));
 const best=pool.slice().sort((a,b)=>rig.mode==='walk'?off(a)-off(b):near(a)-near(b))[0];
 return best===now?aimTo:lineTo(best)??towards(c,idBall(best))
}
bind('approach',approach);
bind('autoBtn',()=>{watchAgain();notice('Góc nhìn tự xoay theo cú đánh.',1500)});
/* One's own cue held up before the eyes, in the middle of the match. It lies in both hands:
   up and down rolls it, sideways passes it along, two fingers bring it closer. The person
   at the other phone sees all of it (showCue). */
const cuesHere=()=>[['Cơ đánh',()=>bag.item('play'),'play'],...isPool()?[['Cơ phá',()=>bag.item('break'),'break'],['Cơ nhảy',()=>bag.item('jump'),'jump']]:[],...kind==='cpu'||kind==='net'?[['Cơ đối thủ',()=>foeCue('play'),'play']]:[]];
function holdUp(i=0){
 const all=cuesHere(),[,get,what]=all[i]||all[0],item=get(),face=item.face||0;
 if(!palm){
  if(home||film||editing||watching()||(stroke.phase==='hold'||swinging())&&!away())return;
  // Where one stands: behind one's own shot, else across the table from the one who plays.
  const foe=away()?Table.persons()[0]?.place||[500,-262]:null,[x,z]=foe?[[500,-300],[500,800],[-300,250],[1300,250]].sort((a,b)=>Math.hypot(b[0]-foe[0],b[1]-foe[1])-Math.hypot(a[0]-foe[0],a[1]-foe[1]))[0]:behind(cue(),shot.angle),out=k=>{const l=x+k,m=1000+k-x,n=z+k,q=500+k-z,d=Math.min(l,m,n,q);return d<=0?[x,z]:d===l?[-k,z]:d===m?[1000+k,z]:d===n?[x,-k]:[x,500+k]},p=out(150);
  palm={at:[...p,foe?Math.atan2(250-p[1],500-p[0]):shot.angle],roll:0,slide:250,near:0,t:0};$('cueMenu').hidden=true;chalk.want=false;chalk.t=0;
  rig.go('hold',{time:.75});notice('Vuốt dọc để xoay cơ, vuốt ngang để đưa cơ qua lại, hai ngón để đưa gần mắt.',3600)
 }
 Object.assign(palm,{i,item,what,roll:face+.4,slide:palm.slide,touched:0});
 $('palmTabs').innerHTML=all.map(([n],k)=>'<button'+(k===i?' class="selected"':'')+'>'+n+'</button>').join('');[...$('palmTabs').children].forEach((b,k)=>{b.onclick=()=>holdUp(k)});
 $('palmName').innerHTML='<b>'+item.name+'</b><small>'+item.type+'</small>';refresh();request()
}
function putDown(){
 if(!palm||palm.off)return;palm.off=1;notice('');
 if(rig.mode==='hold'){if(canAim())rig.go('aim',{angle:shot.angle,headAt:1});else rig.go('view')}
 setTimeout(()=>{if(palm?.off)palm=null;refresh();request()},420);refresh();request()
}
// Every picture: the eyes follow the cue; left alone it turns slowly by itself.
function handle(dt){
 if(!palm)return false;
 if(rig.mode!=='hold'&&!palm.off){palm=null;rig.palm(null);refresh();return true}
 palm.t+=dt;if(!palm.off&&performance.now()-palm.touched>2200)palm.roll+=dt*.42;
 const f=Table.persons()[1],e=f?.visible&&f.who===pref.avatar&&f.eye;
 if(e){const n=f.act.near;rig.palm({x:e[0],y:e[1],z:e[2],yaw:palm.at[2],pitch:mix(.46,.375,n),f:mix(46,40,n)})}
 return true
}
bind('cueView',()=>holdUp());
bind('palmDone',putDown);
bind('walkBtn',()=>{if(rig.mode==='walk'){if(canAim())approach();else rig.go('view');request();return}rig.go('walk',{angle:shot.angle});request()});
bind('topBtn',()=>{
 if(rig.mode!=='top')rig.go('top');
 else if(canAim())rig.go('aim',{angle:shot.angle,headAt:1});
 else rig.go('view',{angle:shot.angle});
 request()
});
bind('headBtn',()=>{rig.nod(rig.headTo<.5?1:0);request(false)});
bind('raise',()=>raiseCue(!raised));
/* How steeply the cue is held. The part of the scale that cannot be reached from where the
   cue ball lies is crossed out: in the middle of the table the bridge has to help. */
let tiltAt='',tiltTold=0;
const scale=d=>(d-15)/65;
function paintTilt(){
 const a=PoolStick.range(cue(),shot.angle,shot.kind),deg=Math.round(PoolStick.steep(cue(),shot)*180/Math.PI),key=[deg,a.most,a.rest].join();
 if(key===tiltAt)return;
 tiltAt=key;const el=$('tilt');
 el.style.setProperty('--at',(scale(deg)*100).toFixed(1)+'%');el.style.setProperty('--top',(scale(a.most)*100).toFixed(1)+'%');
 el.setAttribute('aria-valuenow',deg);el.setAttribute('aria-valuemax',a.most);el.setAttribute('aria-valuemin',a.least);
 el.querySelector('b').textContent=deg+'°';el.querySelector('small').textContent=a.rest?'Dùng lết':'Góc dựng cơ';for(const u of el.querySelectorAll('u'))u.classList.toggle('off',+u.dataset.step>0?deg>=a.most:deg<=a.least)
}
{const el=$('tilt');let id=null;
 const put=(y)=>{
  const box=el.querySelector('i').getBoundingClientRect(),want=15+65*limit((box.bottom-y)/box.height,0,1),a=PoolStick.range(cue(),shot.angle,shot.kind);
  shot.el=Math.round(limit(want,a.least,a.most));
  if(want>a.most+3&&performance.now()-tiltTold>5000){tiltTold=performance.now();notice(a.rest?'Bi cái xa băng: phải dùng lết nên cơ chỉ dốc tới '+a.most+'°.':a.most<PoolStick.kinds[shot.kind].most-1?'Bi cái cách băng quá một tầm tay: chỉ dốc tới '+a.most+'°. Gần băng hơn mới dựng cao được.':'Đã dựng cơ hết mức.',2800)}
  dirty=true;paintTilt();request()
 };
 // One degree per tap on + or -, and on while it is held.
 let held=0;const nudge=d=>{const a=PoolStick.range(cue(),shot.angle,shot.kind);shot.el=limit(Math.round(PoolStick.steep(cue(),shot)*180/Math.PI)+d,a.least,a.most);dirty=true;paintTilt();request()};
 const letGo=()=>{clearTimeout(held);held=0};
 el.onpointerdown=e=>{
  if(!canAim()||!tilted()||stroke.id!==null)return;
  if(!raised){raised=true;rig.nod(0)}
  id=e.pointerId;el.setPointerCapture(id);
  const step=+e.target.closest('u')?.dataset.step;
  if(step){id=null;letGo();const again=t=>{nudge(step);held=setTimeout(()=>canAim()&&tilted()&&again(70),t)};again(420);return}
  put(e.clientY)
 };
 el.onpointermove=e=>{if(e.pointerId===id)put(e.clientY)};
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(held){letGo();save()}if(e.pointerId===id){id=null;save()}};
 el.onkeydown=e=>{const d={ArrowUp:1,ArrowDown:-1}[e.key];if(!d||!canAim())return;e.preventDefault();nudge(d)}
}
bind('callBtn',()=>{if(canAim())callPick()});
bind('grantBtn',askGrant);
bind('backBtn',()=>{if(canAim())handBack()});
bind('pushBtn',()=>{if(!canAim())return;plea.push=!plea.push;notice(plea.push?'Push out: không bắt buộc chạm bi '+Rules.legalIds(state)[0]+' hay chạm băng. Đánh xong, đối thủ chọn đánh tiếp hoặc trả lại.':'Đánh bình thường.',plea.push?3600:1300);request()});
for(const b of $('waitKeys').children)b.onclick=()=>{pace=+b.dataset.pace;request()};
bind('guide',()=>{show=!show;refresh();notice(aidsOn()?'Đã bật đường ngắm':'Đã tắt đường ngắm',1300)});
bind('undo',undo);bind('replay',()=>watch());bind('filmEnd',()=>endFilm());bind('filmSave',saveFilm);bind('savingStop',()=>{if(saving)saving.stop=true});bind('filmAgain',()=>{if(film){rewind();film.t=.5}});bind('filmPrev',()=>{if(film)reelTo(film.i-1)});bind('filmNext',()=>{if(film)reelTo(film.i+1)});
for(const b of document.querySelectorAll('[data-rate]'))b.onclick=()=>{if(film){film.rate=+b.dataset.rate;request()}};
bind('menu',mainMenu);
bind('sound',()=>{pref.sound=!pref.sound;audio.unlock();savePrefs();refresh();if(pref.sound)bell('ball',810)});
bind('spin',()=>{if(canAim()&&!looking())openSpinPanel({shot,low:tipLow(),ball:tipWay.ball,openBox,close,request,spinDot,spinName})});
bind('cueBtn',()=>{
 for(const b of document.querySelectorAll('[data-cue]'))b.querySelector('em').textContent=clubOf(b.dataset.cue).name;
 $('cueMenu').hidden=!$('cueMenu').hidden
});
bind('chalkBtn',()=>{$('cueMenu').hidden=true;if(!canAim()||rig.mode!=='aim'||chalk.t)return;raised=false;rig.nod(1);chalk.want=true;sinceChalk=0;request(false)});
for(const b of document.querySelectorAll('[data-cue]'))b.onclick=()=>{
 $('cueMenu').hidden=true;if(!canAim())return;
 shot.kind=b.dataset.cue;chalk.want=false;
 raised=false;
 if(tilted()){
  if(rig.mode!=='aim')rig.go('aim',{angle:shot.angle,headAt:0});rig.nod(0);shot.el=undefined;
  notice(shot.kind==='jump'?'Ngắm đường bi, kéo thước Góc dựng cơ rồi đánh. Cơ càng dốc bi nhảy càng gần.':Math.abs(shot.sx)<.2?'Bấm Áp phê chọn trái hoặc phải: bi cái cong về phía đó. Kéo thước Góc dựng cơ: càng dốc càng cong gắt.':'Bi cái cong về phía áp phê. Kéo thước Góc dựng cơ: càng dốc càng cong gắt.',4600)
 }else{shot.el=undefined;notice('')}
 refresh();save()
};
bind('action',()=>{if(editing)finishEdit();else if(pendingLesson)loadLesson(li,demo?null:shot);else restart()});

/* One finger aims, nods, looks around or carries a ball. Two fingers zoom. */
const gain=()=>mix(.0016,.0034,rig.head)*({slow:.6,normal:1,fast:1.6})[pref.sense]*(pref.invert?-1:1);
table.oncontextmenu=e=>e.preventDefault();
table.onpointerdown=e=>{
 if(modal||touches.size>=2)return;
 $('cueMenu').hidden=true;
 table.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(touches.size===2){
  if(drag?.ball)dropBall(false);
  if(report)rise();
  const [a,b]=touches.values();drag=null;pinch={span:Math.max(20,distance(a,b)),zoom:rig.zoom,near:palm?.near};return
 }
 drag={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:e.timeStamp,t0:e.timeStamp,head:rig.headTo,axis:'',speed:0};
 if(rig.mode==='hold'){drag.type='hold';return}
 if(rig.mode==='walk'){drag.type='look';return}
 if(rig.mode==='view'){drag.type='orbit';return}
 if(report&&rig.mode==='aim'){drag.type='rise';return}
 if(!canAim()){drag=null;return}
 if(editing||placing()){
  const p=Table.local(e),reach=Math.max(Physics.r*1.7,24);
  const b=p&&state.balls.filter(b=>!b.out&&(editing||b===cue())&&distance(b,p)<reach).sort((a,b)=>distance(a,p)-distance(b,p))[0];
  if(b){lift(b,p);notice('');return}
  const other=!editing&&roams()&&!looking()&&p&&state.balls.filter(b=>!b.out&&distance(b,p)<reach).sort((a,b)=>distance(a,p)-distance(b,p))[0];
  if(other){const mine=drag;setTimeout(()=>{if(drag!==mine||mine.axis||mine.ball||!canAim()||Math.hypot(mine.x-mine.x0,mine.y-mine.y0)>5)return;lift(other,p);mine.pressed=mine.t0;notice('Đang giữ bi '+other.id+', kéo để dời.',1500);request()},270)}
 }
 if(editing&&rig.mode==='top'){drag=null;return}
 if(looking()){drag=null;return}
 drag.type=rig.mode==='top'?'point':'aim';
 if(drag.type==='point'){const p=Table.local(e);drag.a=p?towards(cue(),p):0}
};
function lift(b,p){Object.assign(drag,{type:'ball',ball:b,from:{x:b.x,y:b.y},dx:b.x-p.x,dy:b.y-p.y});rig.freeze(true)}
// Leave the shot and look at the table from any side while the balls still run.
function rise(){if(rig.mode==='aim'){riseAt=0;rig.go('view',{from:shot.angle,time:.45});request(false)}}
function dropBall(keep){
 if(!keep&&drag.ball){drag.ball.x=drag.from.x;drag.ball.y=drag.from.y}
 rig.freeze(false);
 if(!editing&&drag.moved){if(roams()){if(drag.ball!==cue()&&state.opening)state.opening=false;state.placed=true;state.inHand=false;fix()}autoAim();if(rig.mode==='aim')rig.go('aim',{angle:shot.angle,headAt:rig.headTo})}
 refresh();
 save();request()
}
table.onpointermove=e=>{
 if(!touches.has(e.pointerId))return;
 touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pinch){if(touches.size===2){const [a,b]=touches.values(),k=distance(a,b)/pinch.span;if(palm){palm.near=clamp((pinch.near||0)+(k-1)*1.1,0,1);palm.touched=performance.now()}else rig.pinch(pinch.zoom*k);request(false)}return}
 if(!drag)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y,span=Math.max(1,e.timeStamp-drag.t);
 drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;
 if(drag.type==='hold'){if(palm){palm.roll+=dy*.014;palm.slide=clamp(palm.slide-dx*mix(.42,.27,palm.near),40,540);palm.touched=performance.now()}request(false);return}
 if(drag.type==='look'){rig.look(dx*.0042,dy*.0036);request(false);return}
 if(drag.type==='rise'){if(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)<6)return;if(rig.mode==='aim')rise();drag.type='orbit'}
 if(drag.type==='orbit'){rig.orbit(dx*.0058,dy*.0046);request(false);return}
 // A swipe the phone was too busy to report in time is still a swipe, not a press.
 if(drag.pressed&&!drag.moved&&e.timeStamp-drag.pressed<255&&Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>5){drag.type='aim';drag.ball=null;drag.pressed=0;rig.freeze(false);notice('')}
 if(drag.type==='ball'){
  if(!drag.moved&&Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)<3)return;
  const p=Table.local(e);
  if(p){if(!drag.moved){drag.moved=true;const now={x:drag.ball.x,y:drag.ball.y};snapshot();Object.assign(drag.ball,now)}moveBall(drag.ball,{x:p.x+drag.dx,y:p.y+drag.dy})}
  return
 }
 if(!canAim())return;
 if(drag.type==='point'){
  const p=Table.local(e);
  if(p&&distance(p,cue())>14){const a=towards(cue(),p);aimTo+=wrap(a-drag.a);drag.a=a;request()}
  return
 }
 if(!drag.axis){
  const tx=e.clientX-drag.x0,ty=e.clientY-drag.y0;
  if(Math.hypot(tx,ty)<5)return;
  drag.axis=Math.abs(tx)>Math.abs(ty)*.9?'x':'y'
 }
 if(drag.axis==='y'){rig.nod(drag.head-(e.clientY-drag.y0)/170);request(false);return}
 // Slow fingers get fine control, a quick swipe turns the player around.
 drag.speed=mix(drag.speed,Math.abs(dx)/span,.45);
 aimTo+=dx*gain()*(.16+.84*smooth(.04,.75,drag.speed));request()
};
table.onpointerup=table.onpointercancel=table.onlostpointercapture=e=>{
 if(!touches.delete(e.pointerId))return;
 if(pinch){if(!touches.size)pinch=null;drag=null;return}
 if(!drag)return;
 if(drag.type==='ball')dropBall(e.type!=='pointercancel');
 else if(drag.axis==='y'){const h=rig.headTo;rig.nod(h<.2?0:h>.88?1:h);request(false)}
 else if(drag.type!=='look'&&drag.type!=='orbit'&&drag.type!=='rise')save();
 drag=null
};
table.addEventListener('wheel',e=>{
 if(modal)return;
 e.preventDefault();if(e.ctrlKey||rig.mode!=='aim')rig.pinch(rig.zoom*Math.exp(-e.deltaY*.0015));else rig.nod(rig.headTo-e.deltaY*.0011);
 request(false)
},{passive:false});

/* The cue in the player's right hand follows the finger one to one. */
pad.onpointerdown=e=>{
 if(modal||!canAim()||editing||looking()||stroke.id!==null)return;
 pad.setPointerCapture(e.pointerId);$('cueMenu').hidden=true;
 aimTo=shot.angle;rig.nod(0);if(tilted())raised=true;
 const unit=DRAW/Math.max(90,(slotH||pad.querySelector('.slot').clientHeight)*.70);
 Object.assign(stroke,{phase:'hold',id:e.pointerId,unit,y0:e.clientY-stroke.pull/unit,to:stroke.pull,peak:0,last:0,rest:null,samples:[{t:e.timeStamp,y:e.clientY}]});
 notice('');request(false)
};
pad.onpointermove=e=>{
 const s=stroke;
 if(e.pointerId!==s.id||s.phase!=='hold')return;
 // A slow frame hands over many moves at once, sometimes the whole stroke. Each one
 // counts, or the backswing would be missed. The list already ends with this event:
 // adding it twice would make the push read as standing still.
 const seen=e.getCoalescedEvents?.()||[];
 for(const p of seen.length?seen:[e]){
  const power=drawn(p.timeStamp,p.clientY);
  if(power){release(e);hit(power);return}
 }
 request()
};
function showPower(v){if(Math.abs(v-shot.power)>.002){shot.power=v;dirty=true}}
// The finger at height y: moves the cue, and gives the power once the push reaches the ball.
function drawn(t,y){
 const s=stroke;
 s.samples.push({t,y});
 while(s.samples.length>2&&t-s.samples[0].t>70)s.samples.shift();
 let d=(y-s.y0)*s.unit;
 if(d<0&&s.peak<5){s.y0=y;d=0}
 // A new backswing after a practice stroke starts a new peak. So does a finger that has
 // come to rest, or crept back a little: that is less power, not a stroke.
 if(d>s.last&&s.last<s.peak*.7)s.peak=d;
 const r=s.rest;
 if(r&&Math.abs(d-r.d)<=8){if(t-r.t>160&&d>10)s.peak=d;r.at=t}
 else{if(r&&t-r.at>160&&r.d>10&&r.d<s.peak)s.peak=r.d;s.rest={t,at:t,d}} // a finger that lies still sends nothing
 s.peak=Math.max(s.peak,d);s.last=d;s.to=clamp(d,0,DRAW);
 if(pref.stroke==='release'){showPower(capOf(s.to));return 0}
 // The power on show follows the cue both ways, except in the quick push of the stroke.
 const from=s.samples[0],push=(from.y-y)*s.unit/Math.max(4,t-from.t)*1000;
 if(push<420)showPower(Math.max(.12,capOf(s.to)));
 if(d<=0&&s.peak>=5){
  const a=s.samples[0],pace=(a.y-y)*s.unit/Math.max(4,t-a.t)*1000;
  const power=Math.min(capOf(s.peak),Math.pow(clamp(pace/1150,0,1),.85));
  if(power>=.045)return power;
  s.peak=0;s.y0=y;s.to=0
 }
 return 0
}
function release(e){stroke.id=null;if(pad.hasPointerCapture(e.pointerId))pad.releasePointerCapture(e.pointerId)}
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
 const s=stroke;
 if(e.pointerId!==s.id)return;
 release(e);s.phase='idle';
 if(pref.stroke==='release'&&e.type==='pointerup'&&s.to>7)Object.assign(s,{phase:'push',t:0,from:s.pull,power:capOf(s.to)});
 s.to=0;refresh()
};
let turn=null;
ruler.onpointerdown=e=>{if(modal||!canAim()||looking())return;ruler.setPointerCapture(e.pointerId);turn={id:e.pointerId,x:e.clientX}};
ruler.onpointermove=e=>{
 if(turn?.id!==e.pointerId||!canAim())return;
 aimTo+=(e.clientX-turn.x)*.00013*(pref.invert?-1:1);turn.x=e.clientX;request()
};
ruler.onpointerup=ruler.onpointercancel=()=>{turn=null;save()};
let walkId=null;
function steer(e){
 const b=joy.getBoundingClientRect(),R=b.width/2;
 let x=(e.clientX-b.left-R)/(R*.8),y=(e.clientY-b.top-R)/(R*.8);
 const l=Math.hypot(x,y),k=l>1?1/l:1;x*=k;y*=k;
 joy.firstElementChild.style.transform='translate('+x*R*.55+'px,'+y*R*.55+'px)';
 const soft=v=>Math.sign(v)*Math.max(0,Math.abs(v)-.12)/.88;
 rig.stick(soft(x),-soft(y));request(false)
}
joy.onpointerdown=e=>{if(modal)return;walkId=e.pointerId;joy.setPointerCapture(walkId);steer(e)};
joy.onpointermove=e=>{if(e.pointerId===walkId)steer(e)};
joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=()=>{walkId=null;joy.firstElementChild.style.transform='';rig.stick(0,0);request(false)};
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){window.cueBack();return}
 if(modal||!canAim()||looking()||e.target.tagName==='INPUT')return;
 const side={ArrowLeft:-1,ArrowRight:1}[e.key],nod={ArrowUp:1,ArrowDown:-1}[e.key];
 if(side){e.preventDefault();aimTo+=side*(e.shiftKey?1:.05)*Math.PI/180;request()}
 if(nod){e.preventDefault();rig.nod(rig.headTo+nod*.12);request(false)}
 if(e.code==='Space'&&!e.repeat&&e.target.tagName!=='BUTTON'){e.preventDefault();strike()}
});
window.addEventListener('resize',layout);window.addEventListener('orientationchange',()=>setTimeout(()=>{tall();layout()},350));window.addEventListener('room',()=>request());
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();holdRoom();audio.pause()}else{previous=0;request();audio.resume()}});
allowed();crouch();padText();restore();if(!live())showHome();
// Opened from an invitation. A match in the same room simply goes on.
const guestCode=new URLSearchParams(location.search).get('phong'),fanCode=new URLSearchParams(location.search).get('xem');
if(fanCode){try{window.history.replaceState(null,'',location.pathname)}catch{}if(!live())watchRoom(fanCode)}
else if(guestCode){try{window.history.replaceState(null,'',location.pathname)}catch{}if(!live()&&Relay.clean(guestCode).length===Relay.size)joinRoom(guestCode)}
else if(!live()){backToRoom();greet()}
Locks.refresh()
})();
