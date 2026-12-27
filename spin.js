/* A draft is committed only by Xong. Dismissing the panel with Back, Escape,
   the backdrop or the close button leaves the current shot untouched. */
(() => {
 'use strict';
 // Seen from behind the cue. The tip is drawn to scale: as long as all of it stays
 // on the white field the shot keeps its line, on the red rim it slips off.
 const art = `
 <svg class="spin-orb" viewBox="0 0 400 400" aria-hidden="true">
  <defs>
   <radialGradient id="sRed" cx=".36" cy=".26" r=".85">
    <stop stop-color="#f4454a"/><stop offset=".45" stop-color="#d3131c"/><stop offset="1" stop-color="#6d060b"/>
   </radialGradient>
   <radialGradient id="sWhite" cx=".4" cy=".3" r=".8">
    <stop stop-color="#fffdf4"/><stop offset=".6" stop-color="#f7efd8"/><stop offset="1" stop-color="#dccfae"/>
   </radialGradient>
   <linearGradient id="sReflection" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="white" stop-opacity=".7"/><stop offset="1" stop-color="white" stop-opacity=".08"/>
   </linearGradient>
  </defs>
  <circle cx="200" cy="200" r="199" fill="url(#sRed)"/>
  <circle cx="200" cy="200" r="142" fill="url(#sWhite)" stroke="#8d0b11" stroke-width="1.5"/>
  <g fill="none" stroke="#1d1b1e" stroke-width="1.7"><g transform="rotate(0 200 200)"><path d="M210 200H342"/><circle cx="220" cy="200" r="9.2" fill="#f8f0da"/><circle cx="240" cy="200" r="9.2" fill="#f8f0da"/><circle cx="260" cy="200" r="9.2" fill="#f8f0da"/><circle cx="280" cy="200" r="9.2" fill="#f8f0da"/><circle cx="300" cy="200" r="9.2" fill="#f8f0da"/></g><g transform="rotate(45 200 200)"><path d="M210 200H314"/><circle cx="220" cy="200" r="9.2" fill="#f8f0da"/><circle cx="240" cy="200" r="9.2" fill="#f8f0da"/><circle cx="260" cy="200" r="9.2" fill="#f8f0da"/><circle cx="280" cy="200" r="9.2" fill="#f8f0da"/><circle cx="300" cy="200" r="9.2" fill="#f8f0da"/></g><g transform="rotate(90 200 200)"><path d="M210 200H342"/><circle cx="220" cy="200" r="9.2" fill="#f8f0da"/><circle cx="240" cy="200" r="9.2" fill="#f8f0da"/><circle cx="260" cy="200" r="9.2" fill="#f8f0da"/><circle cx="280" cy="200" r="9.2" fill="#f8f0da"/><circle cx="300" cy="200" r="9.2" fill="#f8f0da"/></g><g transform="rotate(135 200 200)"><path d="M210 200H314"/><circle cx="220" cy="200" r="9.2" fill="#f8f0da"/><circle cx="240" cy="200" r="9.2" fill="#f8f0da"/><circle cx="260" cy="200" r="9.2" fill="#f8f0da"/><circle cx="280" cy="200" r="9.2" fill="#f8f0da"/><circle cx="300" cy="200" r="9.2" fill="#f8f0da"/></g><g transform="rotate(180 200 200)"><path d="M210 200H342"/><circle cx="220" cy="200" r="9.2" fill="#f8f0da"/><circle cx="240" cy="200" r="9.2" fill="#f8f0da"/><circle cx="260" cy="200" r="9.2" fill="#f8f0da"/><circle cx="280" cy="200" r="9.2" fill="#f8f0da"/><circle cx="300" cy="200" r="9.2" fill="#f8f0da"/></g><g transform="rotate(225 200 200)"><path d="M210 200H314"/><circle cx="220" cy="200" r="9.2" fill="#f8f0da"/><circle cx="240" cy="200" r="9.2" fill="#f8f0da"/><circle cx="260" cy="200" r="9.2" fill="#f8f0da"/><circle cx="280" cy="200" r="9.2" fill="#f8f0da"/><circle cx="300" cy="200" r="9.2" fill="#f8f0da"/></g><g transform="rotate(270 200 200)"><path d="M210 200H342"/><circle cx="220" cy="200" r="9.2" fill="#f8f0da"/><circle cx="240" cy="200" r="9.2" fill="#f8f0da"/><circle cx="260" cy="200" r="9.2" fill="#f8f0da"/><circle cx="280" cy="200" r="9.2" fill="#f8f0da"/><circle cx="300" cy="200" r="9.2" fill="#f8f0da"/></g><g transform="rotate(315 200 200)"><path d="M210 200H314"/><circle cx="220" cy="200" r="9.2" fill="#f8f0da"/><circle cx="240" cy="200" r="9.2" fill="#f8f0da"/><circle cx="260" cy="200" r="9.2" fill="#f8f0da"/><circle cx="280" cy="200" r="9.2" fill="#f8f0da"/><circle cx="300" cy="200" r="9.2" fill="#f8f0da"/></g></g>
  <circle cx="200" cy="200" r="10" fill="#d3131c"/>
  <path d="M61 128 Q86 62 163 34 L158 48 Q97 74 71 140 Z" fill="url(#sReflection)"/>
  <path d="M179 28 Q210 22 252 34 L256 46 Q213 36 175 42 Z" fill="url(#sReflection)"/>
 </svg>`;
 const direction = (label,svgRotation,dx,dy) =>
  '<button type="button" aria-label="'+label+'" title="'+label+'" data-dx="'+dx+'" data-dy="'+dy+'">'+
   '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">'+
    '<path transform="rotate('+svgRotation+' 12 12)" d="M12 20V4m-7 7 7-7 7 7"/></svg></button>';
 globalThis.openSpinPanel = function({shot,low=-2,ball=false,openBox,close,request,spinDot,spinName}){
  const draft={sx:shot.sx||0,sy:shot.sy||0},tight=low>-1.45; // low: the rail behind the ball is in the way of the cue below this
  openBox('Áp phê',`
    <div class="spin-visual">
      <div id="pad" tabindex="0" role="group" aria-label="Điểm chạm trên bi cái" aria-describedby="sHelp sReadout">
        ${tight?art.replace('</defs>','<clipPath id="sOrb"><circle cx="200" cy="200" r="199"/></clipPath></defs>').replace('</svg>','<g clip-path="url(#sOrb)"><rect x="0" y="'+(200-100*low+14).toFixed(1)+'" width="400" height="400" fill="#3a1d12" opacity=".86"/><rect x="0" y="'+(200-100*low+14).toFixed(1)+'" width="400" height="7" fill="#2f6b86"/></g></svg>'):art}
        <div class="spin-target" aria-hidden="true"></div>
      </div>
    </div>
    <div class="spin-controls">
     <div id="sHelp">${tight?ball?'Có bi nằm sát sau bi cái: phải gác cơ qua bi đó, không chạm thấp hơn vạch xanh được.':'Bi cái gần băng: cơ vướng thành bàn, không chạm thấp hơn vạch xanh được.':'Kéo đầu cơ trên bi. Mỗi vòng tròn nhỏ là 20%.'}</div>
     <div class="spin-values" aria-live="polite" aria-atomic="true">
      <output id="sReadout"></output>
      <div id="sEffect"></div>
      <div id="sZone"></div>
     </div>
     <div class="spin-step" role="group" aria-label="Chỉnh từng 1%">
      ${direction('Sang trái 1%',-90,-1,0)}
      ${direction('Xuống 1%',180,0,-1)}
      <button type="button" id="center">Về tâm</button>
      ${direction('Lên 1%',0,0,1)}
      ${direction('Sang phải 1%',90,1,0)}
     </div>
     <div class="spin-confirm">
      <button type="button" class="secondary" id="cancel">Hủy</button>
      <button type="button" class="primary" id="accept">Xong</button>
     </div>
    </div>`,'spinPanel','spin');
  const $=id=>document.getElementById(id),pad=$('pad'),target=pad.querySelector('.spin-target');
  const readout=$('sReadout'),effect=$('sEffect'),zone=$('sZone'),center=$('center');
  const directionKeys={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};
  function display(){
   target.style.left=(50+25*draft.sx)+'%';
   target.style.top=(50-25*draft.sy)+'%';
   readout.textContent=spinName(draft);
   const side=draft.sx>0?'xoáy phải':draft.sx<0?'xoáy trái':'';
   const lift=draft.sy>0?'xoáy tới':draft.sy<0?'xoáy lùi':'';
   const desc=[lift,side].filter(Boolean).join(' và ')||'Đánh giữa bi cái';
   effect.textContent=desc.charAt(0).toUpperCase()+desc.slice(1);
   const off=Physics.slip(draft.sx,draft.sy),deg=Math.abs(off.angle)*180/Math.PI,red=off.over>0;
   pad.classList.toggle('red',red);zone.classList.toggle('red',red);
   zone.textContent=!red?'Vùng trắng: bi đi đúng đường ngắm.':
    off.low>.5?'Vùng đỏ, quá thấp: đầu cơ xúc bi nảy khỏi mặt bàn, càng mạnh càng cao.':
    off.high>.5?'Vùng đỏ, quá cao: đầu cơ trượt qua lưng bi, bi đi yếu và ít xoáy.':
    deg>=.1?'Vùng đỏ: trượt cơ, bi lệch sang '+(draft.sx>0?'trái':'phải')+' khoảng '+deg.toFixed(1).replace('.',',')+'°, yếu và ít xoáy hơn.':
    'Vùng đỏ: trượt cơ, bi lệch sang trái hoặc phải, yếu và ít xoáy hơn.';
  }
  function set(x,y){
   // Integer hundredths, never beyond the rim, without losing cardinal endpoints.
   const len=Math.max(1,Math.hypot(x,y)/1.5);
   let a=Math.round(x*100/len),b=Math.round(y*100/len);
   if(a*a+b*b>22500){
    if(Math.abs(a)>Math.abs(b))a-=Math.sign(a);
    else b-=Math.sign(b);
   }
   draft.sx=a/100;draft.sy=Math.max(b/100,Math.ceil(low*100)/100);display()
  }
  const move=(dx,dy,step=1)=>set(draft.sx+dx*step/100,draft.sy+dy*step/100);
  let pointer=null;
  function position(e){
   const box=pad.getBoundingClientRect();
   const x=((e.clientX-box.left)/box.width-.5)/.25;
   const y=(.5-(e.clientY-box.top)/box.height)/.25;
   // Light axis snap on direct touch. Buttons still reach any 1% offset.
   // A finger just past the edge of the white field stays on it.
   const l=Math.hypot(x,y),k=l>1&&l<1.06?1/l-.004:1;
   set(Math.abs(x)<.04?0:x*k,Math.abs(y)<.04?0:y*k);
  }
  pad.onpointerdown=e=>{
   if(pointer!==null||e.button!==0)return;
   pointer=e.pointerId;pad.setPointerCapture(pointer);
   pad.classList.add('adjusting');position(e);
  };
  pad.onpointermove=e=>{if(pointer===e.pointerId)position(e)};
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
   if(e.pointerId!==pointer)return;
   if(e.type==='pointerup')position(e);
   pointer=null;pad.classList.remove('adjusting');
  };
  pad.oncontextmenu=e=>e.preventDefault();
  pad.onkeydown=e=>{
   const step=directionKeys[e.key];
   if(step){e.preventDefault();move(step[0],step[1],e.shiftKey?5:1)}
   if(e.key==='Home'){e.preventDefault();set(0,0)}
   if(e.key==='Enter'){e.preventDefault();$('accept').click()}
  };
  for(const button of center.parentElement.querySelectorAll('[data-dx]')){
   const dx=+button.dataset.dx,dy=+button.dataset.dy;
   let timer,repeat=false;
   button.onpointerdown=e=>{
    if(e.button!==0)return;
    button.setPointerCapture(e.pointerId);repeat=false;clearTimeout(timer);
    function tick(){
     if(!button.hasPointerCapture(e.pointerId)||!button.isConnected||$('shade').hidden)return;
     repeat=true;move(dx,dy);timer=setTimeout(tick,60)
    }
    timer=setTimeout(tick,325);
   };
   button.onpointercancel=button.onlostpointercapture=button.onpointerup=()=>clearTimeout(timer);
   button.onclick=e=>{if(!repeat||!e.detail)move(dx,dy);repeat=false};
   button.oncontextmenu=e=>e.preventDefault();
  }
  center.onclick=()=>set(0,0);
  $('cancel').onclick=close;
  $('accept').onclick=()=>{
   shot.sx=draft.sx;shot.sy=shot.want=draft.sy;spinDot();request();close();
  };
  display();
  pad.focus({preventScroll:true});
 };
})();
