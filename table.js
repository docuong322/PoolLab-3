/* Contact diagram, lesson decals, and the software renderer's ball artwork.
   All game views use the perspective camera in camera.js. */
(() => {
'use strict';
const TAU=Math.PI*2, W=1100,H=600, PAD=50;
let ctx,mode,skin,rotate=false;
// Television colours: saturated resin, and black instead of white on 9-15.
const colors=['#efe8cd','#f5a11f','#0f55cc','#cc1013','#f25f5b','#4c1fe2','#0d7d50','#a9430f','#111113'];
let set={cap:'#111113',plate:'#fffdf4',ink:'#080c18'};
function wear(s){set=s;s.colors.forEach((v,i)=>colors[i]=v)}
const palettes={
  grey:['#5c5c5e','#8b8b8d','#8b8b8d','#717173','#4c4c4e','#474749','#2c2c2e'],
  teal:['#20615b','#259687','#20ac98','#0e776f','#084844','#04534e','#04322e'],
  blue:['#15557a','#187faa','#259eda','#106997','#083859','#094061','#052746'],
  pine:['#195b37','#278254','#25995b','#166e43','#064127','#0c492b','#042514'],
  wine:['#812b43','#a33652','#b8415b','#8e253c','#541728','#602038','#2c0818']
};
function g(gr,...c){c.forEach((v,i)=>gr.addColorStop(i/(c.length-1),v));return gr}
function rad(x,y,r,...c){return g(ctx.createRadialGradient(x,y,0,x,y,r),...c)}
function fill(f){if(f){ctx.fillStyle=f;ctx.fill()}}
function stroke(s,width){if(s){ctx.strokeStyle=s;ctx.lineWidth=width;ctx.stroke()}}
function circle(x,y,r,f,s,w=1){ctx.beginPath();ctx.arc(x,y,r,0,TAU);fill(f);stroke(s,w)}
function poly(pts,f,s,w=1){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(f)ctx.closePath();fill(f);stroke(s,w)}
function round(x,y,w,h,r,f,s,l=1){
 ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();fill(f);stroke(s,l)
}
function box(x,y,w,h,f){ctx.fillStyle=f;ctx.fillRect(x,y,w,h)}
function relative(x,y,angle,fn){ctx.save();ctx.translate(x,y);ctx.rotate(angle);fn();ctx.restore()}
function letters(str,x,y,size,color,bold=true){ctx.save();ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=(bold?'900 ':'500 ')+size+'px Arial,sans-serif';ctx.fillText(str,x,y);ctx.restore()}
function size(m,cloth){mode=m;skin=palettes[cloth]?cloth:'grey'}
function look(b){
 if(!b.id)return colors[0];
 if(mode==='snooker')return b.id<=15?'#e51a25':['#ffd620','#008651','#894800','#1355dc','#ff769e','#101114'][b.id-16];
 if(!Physics.corner)return b.id===1?'#f5a11f':'#cc1013';
 return colors[b.id>8?b.id-8:b.id]
}
function drawBall(b){
 const r=Physics.r, color=look(b), isPool=mode!=='snooker'&&Physics.corner&&b.id, stripe=isPool&&b.id>8;
 relative(b.x,b.y,rotate?Math.PI/2:0,()=>{
  ctx.scale(r,r);
  circle(0,0,1,stripe?set.cap:color,'#021b24',.055);
  ctx.save();ctx.beginPath();ctx.arc(0,0,1,0,TAU);ctx.clip();
  const moving=Math.abs(b.vx)+Math.abs(b.vy)>2;
  if(isPool) {
   const roll=(b.rollX||0)+(b.rollY||0)*.65, sin=moving?Math.sin(roll):0;
   relative(0,0, (b.twist||0)*.24+Math.cos(b.id*4.7)*.44,()=>{
    if(stripe)box(-1,-.59+sin*.39,2,1.18,color);
    relative(sin*.53,sin*.28,moving?roll*.25:0,()=>{
     ctx.scale(1-.32*Math.abs(sin),1);
     circle(0,0,.51,set.plate);
     letters(String(b.id),0,.035,b.id>=10?.67:.85,set.ink)
    })
   })
  }
  circle(0,0,1,rad(-.25,-.36,1.46,'#ffffff23','#fff0ce03','#0000190a','#01001948','#030218b8'));
  ctx.beginPath();ctx.ellipse(-.39,-.56,.325,.14,-.57,0,TAU);fill('#ffffffbe')
  ctx.beginPath();ctx.ellipse(.37,-.58,.14,.08,.45,0,TAU);fill('#ffffff89')
  ctx.beginPath();ctx.arc(0,0,.9,.28,2.2);stroke('#defff83d',.066);
  ctx.restore();
 })
}
function path(pts,color,w,dash=[],limit=Infinity){
 if(!pts||pts.length<2)return;
 const lines=[[pts[0].x,pts[0].y]];
 for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],d=Math.hypot(a.x-b.x,a.y-b.y);
  if(d>limit){lines.push([a.x+(b.x-a.x)*limit/d,a.y+(b.y-a.y)*limit/d]);break}
  lines.push([b.x,b.y]);limit-=d
 }
 ctx.setLineDash(dash);poly(lines,null,color,w);ctx.setLineDash([])
}
function annotations(l,show) {
 if(!l)return;
 const z=l.zone;
 if(z) {
  circle(z.x,z.y,z.r,'#87ffa128','#d2ffbd',2);
  circle(z.x,z.y,3.6,'#daffc8')
 }
 if(l.pocket!=null){const p=Physics.pockets[l.pocket];circle(p.x,p.y,p.r+3,'#f5bb231a','#ffdb5b',3)}
 if(!show)return;
 if(l.guide)path(l.guide,'#ffd767e8',2.4,[6,6]);
 if(l.ghost){circle(l.ghost.x,l.ghost.y,Physics.r,'#fff0ae44','#ffcf44',1.8)}
 for(const p of l.marks||[])relative(p.x,p.y,rotate?Math.PI/2:0,()=>{
   circle(0,0,4.6,'#ffd43b','#1e1d13');
   const up=rotate?p.x>=500:p.y<250;
   const offset=up?24:-24;
   const width=ctx.measureText(p.label).width*1.7+20;
   round(-width/2,offset-10,width,20,5,'#061d27c9');letters(p.label,0,offset+1,15,'#ffe589')
 })
}
function render(s,opts){
 ctx=opts.hintsOnly.getContext('2d');ctx.resetTransform();ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
 ctx.scale(ctx.canvas.width/W,ctx.canvas.height/H);ctx.translate(PAD,PAD);
 ctx.lineCap='round';ctx.lineJoin='round';
 const {lesson:l,show,edit}=opts,r=Physics.r;
 annotations(l,show);
 if(opts.called!=null){const p=Physics.pockets[opts.called];circle(p.x,p.y,p.r+3,'#f5bb231a','#ffdb5b',3)}
 if(edit)for(const b of s.balls)if(!b.out)circle(b.x,b.y,r+4,null,'#ffee84b3',2);
 if(l&&show&&l.contact)circle(l.contact.x,l.contact.y,3.4,'#ffd13d','#3c260d',.9)
}
function renderBall(context,b,radius){
 const old=ctx;ctx=context;ctx.save();
 ctx.scale(radius/Physics.r,radius/Physics.r);
 if(rotate)ctx.rotate(-Math.PI/2);
 drawBall({...b,x:0,y:0});ctx.restore();ctx=old
}
globalThis.Table={size,render,colors,wear,worn:()=>set,look,drawBall:renderBall,portrait:()=>rotate};
})();
