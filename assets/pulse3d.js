/* QRS.AI – 3D-Puls für die Startseite (Vorschau).
   Eigene Perspektiv-Projektion im 2D-Canvas: keine 3D-Bibliothek, damit der erste Bildschirm schnell bleibt.
   Drei Stromphasen als leuchtende Bänder, die in die Tiefe laufen; echter Herzschlag (~66 bpm) mit
   QRS-Ausschlag, „Atmen" des ganzen Feldes und weichem Lichtring. Zeiger/Touch: Bänder schwellen an,
   Tippen schickt eine Lichtwelle. Ab und zu eine Beispiel-Auffälligkeit mit verständlicher Karte. */
(function(){
'use strict';
const {$,RM,rnd}=window.QRS;
const view=$('#view-start'), cv=$('#pulse'), cx=cv.getContext('2d'), zone=$('#pzone'), card=$('#fcard');
const cDot=$('.fc-dot',card), cDev=$('.fc-dev',card), cMsg=$('.fc-msg',card);
const COL={teal:'#3ee0d2',volt:'#4d93ff',ice:'#cfe6ff',warn:'#ffcc33',alarm:'#ff4d5e',core:'#e6fffb'};
const EX=[
  {dev:'Pumpe 3',msg:'Das Lager nutzt sich ab. Austausch in den nächsten Wochen einplanen.',lv:'warn'},
  {dev:'Server-Netzteil im IT-Raum',msg:'Ein Kondensator altert. Beim nächsten Wartungstermin tauschen.',lv:'warn'},
  {dev:'Ladesäule 2',msg:'Fehlerstrom erkannt. Ladepunkt vorsorglich gesperrt.',lv:'alarm'},
  {dev:'Kantine, Spülmaschine',msg:'Zieht deutlich mehr Strom als sonst. Heizstab prüfen lassen.',lv:'warn'},
  {dev:'Hallenbeleuchtung',msg:'Ein LED-Treiber setzt kurz aus. Treiber tauschen, die Leuchten sind in Ordnung.',lv:'warn'}
];
// Linien: Tiefe z0 (0 = vorne), Phase, Farbe
const LINES=[
  {c:COL.teal,z0:0,  ph:0,              main:true, w:3.2},
  {c:COL.volt,z0:1.1,ph:2*Math.PI/3,    w:2.2},
  {c:COL.ice, z0:2.2,ph:4*Math.PI/3,    w:1.8}
];
const XMIN=-4.2, XMAX=11, SLOPE=.62, D=2.3, LAM=2.5, KX=2*Math.PI/LAM, Y0=-.42, AMP=.5, BAND=.22;
const hex=(h,a)=>{const n=parseInt(h.slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')';};
const g=(u,s)=>Math.exp(-(u*u)/(2*s*s));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=p=>1-Math.pow(1-p,3);
const qrs=u=>-.22*g(u+2.3,.9)+g(u,.75)-.36*g(u-2.1,.95);

let W=0,H=0,F=0,VX=0,VY=0,Z={top:0,h:0,bottom:0,cy:0},STEP=.045;
let T=0,last=0,raf=0,running=false;
const BEAT=60/66;
let nextBeat=1.2,lastBeat=-9,spikes=[],rings=[],ripples=[],an=null,nextAn=4.2,exI=0;
const ptr={x:-999,y:0,tx:-999,ty:0,inT:0,inV:0};

function measure(){
  const r=view.getBoundingClientRect(), d=Math.min(window.devicePixelRatio||1,2);
  W=r.width; H=r.height; cv.width=Math.round(W*d); cv.height=Math.round(H*d); cx.setTransform(d,0,0,d,0,0);
  const zr=zone.getBoundingClientRect(); Z.top=zr.top-r.top; Z.h=zr.height; Z.bottom=Z.top+Z.h; Z.cy=Z.top+Z.h*.5;
  const mob=W<760;
  F=Math.min(W*(mob?.42:.34),Z.h*2.3+120);
  VX=W*(mob?.40:.44);
  VY=Z.top+Z.h*(mob?.30:.34);
  STEP=W>1500?.05:.045;
}
const zOf=(i,x)=>LINES[i].z0+SLOPE*(x-XMIN);
function P(x,y,z){ const s=F/(z+D); return [VX+x*s, VY-y*s, s]; }

// Weltwelle (ohne Projektion), mit Herzschlag, Störung und Zeiger-Schwellung
function waveY(i,x,amp,swell){
  let y=Math.sin(KX*x-T*2.4+LINES[i].ph)*amp*swell;
  if(LINES[i].main){ for(const s of spikes){ const u=(x-s.x)/.11; if(u>-7&&u<7) y+=.9*amp*s.k*qrs(u); } }
  if(an&&an.i===i&&an.e>0){ const dd=x-an.x; if(Math.abs(dd)<1.2) y+=an.e*amp*.55*g(dd,.22)*Math.sin(dd*9+T*16); }
  return y;
}
function swellAt(sx,sy){
  if(ptr.inV<.01) return 1;
  return 1+.55*ptr.inV*g(sx-ptr.x,Math.max(90,W*.09))*g(sy-ptr.y,Z.h*.7);
}
// Punkte eines Bandes berechnen
function build(i,amp){
  const top=[],bot=[];
  for(let x=XMIN;x<=XMAX;x+=STEP){
    const z=zOf(i,x); const [sx0,,s]=P(x,0,z);
    if(sx0>W+40) break;
    const sw=swellAt(sx0,VY-(Y0)*s);
    const y=Y0+waveY(i,x,amp,sw);
    const p=P(x,y,z), q=P(x,y-BAND*(1+.6*(sw-1)),z);
    top.push(p); bot.push(q);
  }
  return {top,bot};
}
function fog(z){ return clamp(1.15-z/9.5,.08,1); }

function drawFloor(){
  cx.lineWidth=1;
  // Längslinien parallel zu den Bändern
  for(let k=-2;k<=5;k++){
    const z0=k*.9; cx.beginPath(); let started=false;
    for(let x=XMIN;x<=XMAX;x+=.5){ const z=z0+SLOPE*(x-XMIN); if(z+D<.3) continue; const [sx,sy]=P(x,Y0-.95,z); if(!started){cx.moveTo(sx,sy);started=true;} else cx.lineTo(sx,sy); }
    cx.strokeStyle=hex(COL.ice,.045); cx.stroke();
  }
  // Querlinien
  for(let x=Math.ceil(XMIN);x<=XMAX;x+=1){
    const a=P(x,Y0-.95,-1.8+SLOPE*(x-XMIN)), b=P(x,Y0-.95,4.5+SLOPE*(x-XMIN));
    cx.beginPath(); cx.moveTo(a[0],a[1]); cx.lineTo(b[0],b[1]); cx.strokeStyle=hex(COL.ice,.035*fog(SLOPE*(x-XMIN))); cx.stroke();
  }
}
function strokePts(pts,col,a,lw){
  // Segmentweise, damit Tiefe Breite und Helligkeit bestimmt
  const n=pts.length; if(n<2) return;
  const seg=6;
  for(let j=0;j<n-1;j+=seg){
    const e=Math.min(n-1,j+seg), s=pts[j][2], z=F/s-D;
    cx.beginPath(); cx.moveTo(pts[j][0],pts[j][1]); for(let m=j+1;m<=e;m++) cx.lineTo(pts[m][0],pts[m][1]);
    cx.globalAlpha=a*fog(z); cx.lineWidth=Math.max(.6,lw*s/(F/D)); cx.strokeStyle=col; cx.stroke();
  }
}
function fillBand(b,col){
  const n=b.top.length; if(n<2) return;
  const seg=10;
  for(let j=0;j<n-1;j+=seg){
    const e=Math.min(n-1,j+seg), s=b.top[j][2], z=F/s-D;
    cx.beginPath(); cx.moveTo(b.top[j][0],b.top[j][1]);
    for(let m=j+1;m<=e;m++) cx.lineTo(b.top[m][0],b.top[m][1]);
    for(let m=e;m>=j;m--) cx.lineTo(b.bot[m][0],b.bot[m][1]);
    cx.closePath(); cx.globalAlpha=.16*fog(z); cx.fillStyle=col; cx.fill();
  }
}
function cableDetail(b,i,amp){
  // Ringe quer über das Band, wandern mit dem Strom: wirkt wie ein segmentiertes Kabel / eine Ader
  const SPC=.42, off=(T*.9)%SPC, col=LINES[i].c; cx.lineWidth=1;
  for(let x=XMIN+off;x<=XMAX;x+=SPC){
    const z=zOf(i,x); const [sx0]=P(x,0,z); if(sx0>W+20) break; if(sx0<-20) continue;
    const y=Y0+waveY(i,x,amp,1), a=P(x,y,z), q=P(x,y-BAND,z), ry=Math.abs(q[1]-a[1])/2+1.5, rx=Math.max(1.2,ry*.32);
    cx.globalAlpha=.5*fog(z); cx.strokeStyle=col; cx.beginPath(); cx.ellipse((a[0]+q[0])/2,(a[1]+q[1])/2,rx,ry,0,0,Math.PI*2); cx.stroke();
  }
  strokePts(b.bot,col,.35,LINES[i].w*.45);
}
function particles(i,amp){
  const n=i===0?16:10, col=i===0?COL.core:LINES[i].c;
  for(let k=0;k<n;k++){ const u=((k/n)+T*(.05+.02*i))%1, x=XMIN+u*(XMAX-XMIN), z=zOf(i,x); const [sx,sy,sc]=P(x,Y0+waveY(i,x,amp,1),z); if(sx>W+10) continue;
    const r=(i===0?3.2:2.4)*sc/(F/D)+.6; cx.globalAlpha=.9*fog(z); cx.fillStyle=col; cx.beginPath(); cx.arc(sx,sy,r,0,Math.PI*2); cx.fill(); }
}
function glowAt(sx,sy,r,col,a){
  const gr=cx.createRadialGradient(sx,sy,0,sx,sy,r); gr.addColorStop(0,hex(col,a)); gr.addColorStop(1,hex(col,0));
  cx.globalAlpha=1; cx.fillStyle=gr; cx.beginPath(); cx.arc(sx,sy,r,0,Math.PI*2); cx.fill();
}
function nearestIdx(pts,sx){ let bi=0,bd=1e9; for(let j=0;j<pts.length;j+=2){ const d=Math.abs(pts[j][0]-sx); if(d<bd){bd=d;bi=j;} } return bi; }

function spawnAnomaly(){
  const ex=EX[exI++%EX.length], r=Math.random(), i=r<.55?0:(r<.8?1:2);
  an={i,x:rnd(-1.4,2.2),t0:T,e:0,col:ex.lv==='alarm'?COL.alarm:COL.warn,shown:false,side:null,above:null,cw:0,ch:0};
  cDev.textContent=ex.dev; cMsg.textContent=ex.msg; cDot.style.background=an.col;
  an.cw=card.offsetWidth; an.ch=card.offsetHeight; nextAn=T+rnd(7,9.5);
}

function update(dt){
  const kk=1-Math.exp(-dt*7); ptr.x+=(ptr.tx-ptr.x)*kk; ptr.y+=(ptr.ty-ptr.y)*kk;
  const prox=ptr.inT?g(ptr.y-Z.cy,Z.h*.75):0; ptr.inV+=(prox-ptr.inV)*(1-Math.exp(-dt*4));
  if(T>=nextBeat){ lastBeat=T; nextBeat=T+BEAT; spikes.push({x:XMIN-.6,k:1}); rings.push({t0:T}); }
  spikes.forEach(s=>{ s.x+=dt*5.2; }); spikes=spikes.filter(s=>s.x<XMAX);
  rings=rings.filter(r=>T-r.t0<1.6); ripples=ripples.filter(r=>T-r.t0<1.3);
  if(!an&&T>=nextAn&&Z.h>140) spawnAnomaly();
  if(an){ const age=T-an.t0;
    an.e=age<.35?age/.35:(age<4.6?1:Math.max(0,1-(age-4.6)));
    if(age>.7&&!an.shown&&age<4.9){ an.shown=true; card.classList.add('on'); }
    if(age>=4.9&&an.shown){ an.shown=false; card.classList.remove('on'); }
    if(age>5.7) an=null; }
}

function draw(){
  cx.globalCompositeOperation='source-over'; cx.globalAlpha=1; cx.clearRect(0,0,W,H);
  const on=ease(clamp((T-.2)/1.3,0,1));
  const bt=T-lastBeat, breathe=1+.07*g(bt,.08)+.035*g(bt-.24,.08);
  const amp=AMP*on*breathe;
  drawFloor();
  // Lichtring des Herzschlags (liegt auf der Ebene unter den Bändern)
  cx.globalCompositeOperation='lighter';
  for(const r of rings){ const age=T-r.t0, f=1-age/1.6, rad=.2+ease(age/1.6)*2.6, cxW=-1.2, cz=.9;
    cx.beginPath(); for(let a=0;a<=Math.PI*2+.01;a+=.12){ const p=P(cxW+Math.cos(a)*rad,Y0-.95,cz+Math.sin(a)*rad*.8); if(a===0) cx.moveTo(p[0],p[1]); else cx.lineTo(p[0],p[1]); }
    cx.globalAlpha=.32*f*on; cx.strokeStyle=COL.teal; cx.lineWidth=2.2; cx.stroke(); }
  cx.globalCompositeOperation='source-over';
  const B=[build(2,amp),build(1,amp),build(0,amp)];
  // hinten nach vorne
  fillBand(B[0],COL.ice); cableDetail(B[0],2,amp); strokePts(B[0].top,COL.ice,.55,LINES[2].w);
  fillBand(B[1],COL.volt); cableDetail(B[1],1,amp); strokePts(B[1].top,COL.volt,.65,LINES[1].w);
  fillBand(B[2],COL.teal); cableDetail(B[2],0,amp);
  cx.globalCompositeOperation='lighter';
  strokePts(B[2].top,COL.teal,.12,LINES[0].w*7);
  strokePts(B[2].top,COL.teal,.25,LINES[0].w*2.6);
  cx.globalCompositeOperation='source-over';
  strokePts(B[2].top,COL.teal,1,LINES[0].w);
  cx.globalCompositeOperation='lighter'; particles(2,amp); particles(1,amp); particles(0,amp); cx.globalCompositeOperation='source-over';
  // Leuchten: Herzschlag-Spitzen, Zeiger, Klickwellen, Störung
  cx.globalCompositeOperation='lighter';
  const main=B[2].top;
  for(const s of spikes){ const z=zOf(0,s.x); const [sx,sy,sc]=P(s.x,Y0+waveY(0,s.x,amp,1),z); const k=sc/(F/D);
    glowAt(sx,sy,150*k+20,COL.teal,.42*fog(z)); glowAt(sx,sy,40*k+6,COL.core,.9*fog(z)); }
  if(ptr.inV>.02) glowAt(ptr.x,ptr.y,Math.max(120,W*.11),COL.teal,.08*ptr.inV);
  for(const r of ripples){ const age=T-r.t0, f=1-age/1.3, dist=age*W*.6;
    for(const b of B){ for(const sx of [r.x+dist,r.x-dist]){ if(sx<0||sx>W) continue; const j=nearestIdx(b.top,sx); const p=b.top[j]; if(p) glowAt(p[0],p[1],28,'#ffffff',.55*f); } } }
  if(an&&an.e>0){ const z=zOf(an.i,an.x), [sx,sy]=P(an.x,Y0+waveY(an.i,an.x,amp,1),z); glowAt(sx,sy,46,an.col,.55*an.e); glowAt(sx,sy,14,'#fff6d6',.8*an.e); }
  cx.globalCompositeOperation='source-over';
  for(const r of ripples){ const age=T-r.t0, f=1-age/1.3; cx.globalAlpha=.55*f; cx.strokeStyle=COL.teal; cx.lineWidth=1.5; cx.beginPath(); cx.arc(r.x,r.y,10+ease(age/1.3)*230,0,Math.PI*2); cx.stroke(); }
  // Markierung + Karte
  if(an){
    const age=T-an.t0, z=zOf(an.i,an.x), [ax,ay,sc]=P(an.x,Y0+waveY(an.i,an.x,amp,1),z);
    const lock=ease(clamp((age-.15)/.6,0,1)), fade=age<4.7?1:Math.max(0,1-(age-4.7));
    const rf=Math.max(22,36*sc/(F/D)), rr=rf+46*(1-lock);
    cx.globalAlpha=Math.min(1,lock*1.4)*fade; cx.strokeStyle=an.col; cx.lineWidth=1.6; cx.setLineDash([5,5]);
    cx.beginPath(); cx.arc(ax,ay,rr,0,Math.PI*2); cx.stroke(); cx.setLineDash([]);
    const cw=an.cw, ch=an.ch, gap=rf+22;
    if(an.side===null){ an.side=(ax+gap+cw<W-16)?'r':'l'; an.above=(ay-gap-ch-14>Z.top+4);
      const l0=an.side==='r'?ax+gap:ax-gap-cw, t0=an.above?ay-gap-ch-14:ay+gap+14;
      an.left=clamp(l0,16,W-cw-16); an.top=clamp(t0,Z.top+4,Math.max(Z.top+4,Z.bottom-ch-4));
      card.style.transform='translate('+Math.round(an.left)+'px,'+Math.round(an.top)+'px)'; }
    const left=an.left, topY=an.top;
    const axn=clamp(ax,left+14,left+cw-14), ayn=an.above?topY+ch:topY, dx=axn-ax, dy=ayn-ay, L=Math.hypot(dx,dy)||1;
    if(L>rr+14){ cx.globalAlpha=.55*fade*clamp((age-.6)/.3,0,1); cx.lineWidth=1; cx.beginPath(); cx.moveTo(ax+dx/L*(rr+12),ay+dy/L*(rr+12)); cx.lineTo(axn,ayn); cx.stroke(); }
  }
  cx.globalAlpha=1;
}

function frame(now){ raf=0; if(!running) return; const dt=last?Math.min(.05,(now-last)/1000):.016; last=now; T+=dt; update(dt); draw(); raf=requestAnimationFrame(frame); }
function staticFrame(){ measure(); T=6; lastBeat=-9; spikes=[{x:.4,k:1}]; rings=[]; an=null; card.classList.remove('on'); draw(); }
function start(){ measure(); if(RM){ staticFrame(); return; } if(running) return; running=true; last=0; raf=requestAnimationFrame(frame); }
function stop(){ running=false; if(raf) cancelAnimationFrame(raf); raf=0; card.classList.remove('on'); if(an) an.shown=false; }

function local(e){ const r=view.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; }
view.addEventListener('pointermove',e=>{ const [x,y]=local(e); if(ptr.tx<-900){ptr.x=x;ptr.y=y;} ptr.tx=x; ptr.ty=y; ptr.inT=1; });
view.addEventListener('pointerleave',()=>{ ptr.inT=0; });
view.addEventListener('pointerup',e=>{ if(e.pointerType!=='mouse') setTimeout(()=>{ptr.inT=0;},500); });
view.addEventListener('pointercancel',()=>{ ptr.inT=0; });
view.addEventListener('pointerdown',e=>{ if(e.target.closest('a,button')) return; const [x,y]=local(e); ptr.tx=x; ptr.ty=y; if(ptr.x<-900){ptr.x=x;ptr.y=y;} ptr.inT=1; if(!RM&&running) ripples.push({x,y,t0:T}); });
window.addEventListener('resize',()=>{ measure(); if(RM) staticFrame(); else if(!running) draw(); if(an){ an.cw=card.offsetWidth; an.ch=card.offsetHeight; an.side=null; } });
document.addEventListener('visibilitychange',()=>{ if(document.hidden) stop(); else if(visible&&!paused) start(); });
// Nur rendern, wenn der erste Bildschirm sichtbar ist
let visible=true;
if('IntersectionObserver' in window){ new IntersectionObserver(es=>{ visible=es[0].isIntersecting; if(visible&&!document.hidden&&!paused) start(); else stop(); },{threshold:0}).observe(view); }
let paused=false;
window.__qrsPulse={anomaly(){ an=null; nextAn=T; }, beat(){ nextBeat=T; },
  // Bildschirmpunkt (0..1) einer Ader, in die man beim Start der Reise hineingezogen wird
  focus(){ measure(); const x=.15, p=P(x,Y0,zOf(0,x)); return {x:clamp(p[0]/W,.05,.95), y:clamp(p[1]/H,.05,.95)}; },
  pause(){ paused=true; stop(); }, resume(){ paused=false; if(visible&&!document.hidden) start(); }};
start();
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>window.dispatchEvent(new Event('resize')));
})();
