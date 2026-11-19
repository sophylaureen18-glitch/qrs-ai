(function(){
'use strict';
const {$,$$,el,txt,de,pad,hms,RM,rnd}=window.QRS;
/* ---------- Großer Puls (Startseite) ---------- */
const Pulse=(function(){
  const view=$('#view-start'), cv=$('#pulse'), cx=cv.getContext('2d'), zone=$('#pzone'), card=$('#fcard');
  const cDot=$('.fc-dot',card), cDev=$('.fc-dev',card), cMsg=$('.fc-msg',card);
  const COL={teal:'#3ee0d2',volt:'#4d93ff',ice:'#cfe6ff',warn:'#ffcc33',alarm:'#ff4d5e'};
  const LINES=[{c:COL.teal,o:0,main:true},{c:COL.volt,o:2*Math.PI/3},{c:COL.ice,o:4*Math.PI/3}];
  const EX=[
    {dev:'Pumpe 3',msg:'Hochfrequente Oberschwingungen detektiert: Das Lager nutzt sich ab. Austausch in den nächsten Wochen einplanen.',lv:'warn'},
    {dev:'Server-Netzteil im IT-Raum',msg:'Ein Kondensator altert. Beim nächsten Wartungstermin tauschen.',lv:'warn'},
    {dev:'Ladesäule 2',msg:'Fehlerstrom erkannt. Ladepunkt vorsorglich gesperrt.',lv:'alarm'},
    {dev:'Kantine, Spülmaschine',msg:'Zieht deutlich mehr Strom als sonst. Heizstab prüfen lassen.',lv:'warn'},
    {dev:'Hallenbeleuchtung',msg:'Ein LED-Treiber setzt kurz aus. Treiber tauschen, die Leuchten sind in Ordnung.',lv:'warn'}
  ];
  const hex2=(h,a)=>{const n=parseInt(h.slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')';};
  const g=(u,s)=>Math.exp(-(u*u)/(2*s*s));
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const ease=p=>1-Math.pow(1-p,3);
  const qrs=u=>-.22*g(u+2.3,.9)+g(u,.75)-.36*g(u-2.1,.95);
  let W=0,H=0,Z={top:0,h:0,cy:0,bottom:0},A=0,k=0,step=2,qs=10,sig=100;
  const DRIFT=34;               // px/s, wie schnell die Wellen nach rechts wandern
  let T=0,last=0,raf=0,running=false;
  const ptr={x:-999,y:0,tx:-999,ty:0,inT:0,inV:0};
  let pulses=[],nextPulse=1.7,lastBeat=-9,ripples=[],an=null,nextAn=3.8,exI=0;

  function measure(){
    const r=view.getBoundingClientRect(), d=Math.min(window.devicePixelRatio||1,2);
    W=r.width; H=r.height; cv.width=Math.round(W*d); cv.height=Math.round(H*d); cx.setTransform(d,0,0,d,0,0);
    const zr=zone.getBoundingClientRect(); Z.top=zr.top-r.top; Z.h=zr.height; Z.bottom=Z.top+Z.h; Z.cy=Z.top+Z.h*.5;
    A=Math.min(Z.h*.27,180); const lam=clamp(W*.42,240,920); k=2*Math.PI/lam;
    step=W>1400?3:2; qs=Math.max(8,W*.0085); sig=Math.max(90,W*.09);
  }
  // Grundwelle ohne Puls/Störung (für Marker-Position)
  function base(i,x,amp){
    let m=amp; if(ptr.inV>.01){ const dx=x-ptr.x; if(Math.abs(dx)<sig*4) m*=1+.42*ptr.inV*g(dx,sig); }
    return Math.sin(k*x-k*DRIFT*T+LINES[i].o)*m;
  }
  function yAt(i,x,amp){
    let y=base(i,x,amp);
    if(LINES[i].main){ for(const p of pulses){ const u=(x-p.x)/qs; if(u>-6&&u<6) y+=.56*A*p.s*qrs(u); } }
    if(an&&an.i===i&&an.e>0){ const dd=x-an.x; if(Math.abs(dd)<an.w*4) y+=an.e*A*.42*g(dd,an.w)*Math.sin(dd*.36+T*17); }
    return Z.cy-y;
  }
  function path(i,amp,x1){ const p=new Path2D(); p.moveTo(0,yAt(i,0,amp)); for(let x=step;x<x1;x+=step) p.lineTo(x,yAt(i,x,amp)); p.lineTo(x1,yAt(i,x1,amp)); return p; }
  function glow(p,x,r,col,a,lw){ const gr=cx.createLinearGradient(x-r,0,x+r,0); gr.addColorStop(0,hex2(col,0)); gr.addColorStop(.5,hex2(col,a)); gr.addColorStop(1,hex2(col,0)); cx.strokeStyle=gr; cx.lineWidth=lw; cx.stroke(p); }
  function spawnAnomaly(){
    const ex=EX[exI++%EX.length];
    const r=Math.random(), i=r<.5?0:(r<.75?1:2);
    const x0=W*rnd(W<700?.22:.16,W<700?.6:.58);
    an={i,x0,x:x0,t0:T,e:0,w:Math.max(18,W*.016),lv:ex.lv,col:ex.lv==='alarm'?COL.alarm:COL.warn,ex,side:null,above:null,shown:false,cw:0,ch:0};
    cDev.textContent=ex.dev; cMsg.textContent=ex.msg; cDot.style.background=an.col;
    an.cw=card.offsetWidth; an.ch=card.offsetHeight;
    nextAn=T+rnd(6.5,9);
  }
  function update(dt){
    // Zeiger weich nachführen
    const kk=1-Math.exp(-dt*7); ptr.x+=(ptr.tx-ptr.x)*kk; ptr.y+=(ptr.ty-ptr.y)*kk;
    const prox=ptr.inT?g(ptr.y-Z.cy,Z.h*.6):0; ptr.inV+=(prox-ptr.inV)*(1-Math.exp(-dt*4));
    // Herzschlag
    if(T>=nextPulse){ pulses.push({t0:T,x:-90,s:1}); lastBeat=T; nextPulse=T+rnd(1.3,1.5); }
    const sp=(W+180)/2.2;
    pulses.forEach(p=>{ p.x=-90+(T-p.t0)*sp; });
    pulses=pulses.filter(p=>p.x<W+90);
    ripples=ripples.filter(r=>T-r.t0<1.2);
    // Auffälligkeit
    if(!an&&T>=nextAn&&Z.h>140) spawnAnomaly();
    if(an){
      const age=T-an.t0;
      an.x=an.x0+age*DRIFT;
      an.e=age<.35?age/.35:(age<4.6?1:Math.max(0,1-(age-4.6)/1));
      if(age>.7&&!an.shown&&age<4.9){ an.shown=true; card.classList.add('on'); }
      if(age>=4.9&&an.shown){ an.shown=false; card.classList.remove('on'); }
      if(age>5.7){ an=null; }
    }
  }
  function draw(){
    cx.globalCompositeOperation='source-over'; cx.globalAlpha=1;
    cx.clearRect(0,0,W,H);
    const ramp=ease(clamp((T-.45)/1.4,0,1)), reveal=ease(clamp(T/1.05,0,1));
    const bt=T-lastBeat, swell=1+.05*g(bt,.07)+.025*g(bt-.26,.07);
    const amp=A*ramp*swell, x1=Math.max(2,W*reveal);
    // Nulllinie
    cx.globalAlpha=.1; cx.strokeStyle=COL.ice; cx.lineWidth=1; cx.beginPath(); cx.moveTo(0,Math.round(Z.cy)+.5); cx.lineTo(x1,Math.round(Z.cy)+.5); cx.stroke();
    const P=[path(0,amp,x1),path(1,amp,x1),path(2,amp,x1)];
    // ruhige Phasen
    for(const i of [2,1]){ cx.strokeStyle=LINES[i].c; cx.lineCap='round'; cx.lineJoin='round';
      cx.globalAlpha=.07; cx.lineWidth=8; cx.stroke(P[i]); cx.globalAlpha=.55; cx.lineWidth=1.5; cx.stroke(P[i]); }
    // Hauptlinie
    cx.strokeStyle=COL.teal; cx.globalAlpha=.05; cx.lineWidth=26; cx.stroke(P[0]);
    cx.globalAlpha=.13; cx.lineWidth=10; cx.stroke(P[0]);
    cx.globalAlpha=1; cx.lineWidth=2.8; cx.stroke(P[0]);
    // Leuchten
    cx.globalCompositeOperation='lighter'; cx.globalAlpha=1;
    for(const p of pulses){ glow(P[0],p.x,170,COL.teal,.45,16); glow(P[0],p.x,130,'#e6fffb',.95,3.4); }
    if(ptr.inV>.02){ for(let i=0;i<3;i++) glow(P[i],ptr.x,sig*1.5,i?LINES[i].c:'#e6fffb',.5*ptr.inV,i?3:4.5); }
    for(const r of ripples){ const age=T-r.t0, f=1-age/1.2, dist=age*W*.55;
      for(let i=0;i<3;i++){ glow(P[i],r.x+dist,70,'#ffffff',.55*f,3); glow(P[i],r.x-dist,70,'#ffffff',.55*f,3); } }
    if(an&&an.e>0){ glow(P[an.i],an.x,an.w*4,an.col,.9*an.e,4); glow(P[an.i],an.x,an.w*5,an.col,.3*an.e,16); }
    cx.globalCompositeOperation='source-over';
    // Klick-Wellen
    for(const r of ripples){ const age=T-r.t0, f=1-age/1.2; cx.globalAlpha=.6*f; cx.strokeStyle=COL.teal; cx.lineWidth=1.5; cx.beginPath(); cx.arc(r.x,r.y,10+ease(age/1.2)*240,0,Math.PI*2); cx.stroke(); }
    // Markierung + Karte
    if(an){
      const age=T-an.t0, ax=an.x, ay=Z.cy-base(an.i,ax,amp);
      const lock=ease(clamp((age-.15)/.6,0,1)), fade=age<4.7?1:Math.max(0,1-(age-4.7)/1);
      const rf=Math.max(24,an.w*1.9), rr=rf+46*(1-lock);
      cx.globalAlpha=Math.min(1,lock*1.4)*fade; cx.strokeStyle=an.col; cx.lineWidth=1.6; cx.setLineDash([5,5]);
      cx.beginPath(); cx.arc(ax,ay,rr,0,Math.PI*2); cx.stroke(); cx.setLineDash([]);
      cx.beginPath(); for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){ cx.moveTo(ax+Math.cos(a)*(rr+3),ay+Math.sin(a)*(rr+3)); cx.lineTo(ax+Math.cos(a)*(rr+10),ay+Math.sin(a)*(rr+10)); } cx.stroke();
      // Kartenposition: Seite und oben/unten einmal festlegen
      const cw=an.cw, ch=an.ch, gap=rf+16;
      if(an.side===null){ an.side=(ax+gap+cw<W-16)?'r':'l'; an.above=(ay-gap-ch>Z.top+4); }
      let left=an.side==='r'?ax+gap:ax-gap-cw, topY=an.above?ay-gap-ch:ay+gap;
      left=clamp(left,16,W-cw-16); topY=clamp(topY,Z.top+4,Math.max(Z.top+4,Z.bottom-ch-4));
      card.style.transform='translate('+Math.round(left)+'px,'+Math.round(topY)+'px)';
      if(an.shown||age<5){
        const axn=clamp(ax,left+14,left+cw-14), ayn=an.above?topY+ch:topY;
        const dx=axn-ax, dy=ayn-ay, L=Math.hypot(dx,dy)||1;
        if(L>rr+14){ cx.globalAlpha=.55*fade*clamp((age-.6)/.3,0,1); cx.lineWidth=1; cx.beginPath(); cx.moveTo(ax+dx/L*(rr+12),ay+dy/L*(rr+12)); cx.lineTo(axn,ayn); cx.stroke(); }
      }
    }
    // Schreibkopf beim Einschalten
    if(reveal<1){ const yh=yAt(0,x1,amp); cx.globalAlpha=1; cx.fillStyle='#e6fffb'; cx.beginPath(); cx.arc(x1,yh,3.5,0,Math.PI*2); cx.fill(); cx.globalAlpha=.3; cx.fillStyle=COL.teal; cx.beginPath(); cx.arc(x1,yh,12,0,Math.PI*2); cx.fill(); }
    cx.globalAlpha=1;
  }
  function frame(now){
    raf=0; if(!running) return;
    const dt=last?Math.min(.05,(now-last)/1000):0.016; last=now; T+=dt;
    update(dt); draw();
    raf=requestAnimationFrame(frame);
  }
  function staticFrame(){ measure(); T=6.2; lastBeat=-9; pulses=[{t0:0,x:W*.64,s:1}]; an=null; card.classList.remove('on'); draw(); }
  function start(){
    measure();
    if(RM){ staticFrame(); return; }
    if(running) return; running=true; last=0; raf=requestAnimationFrame(frame);
  }
  function stop(){ running=false; if(raf) cancelAnimationFrame(raf); raf=0; card.classList.remove('on'); if(an) an.shown=false; }
  // Zeiger / Touch
  function local(e){ const r=view.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; }
  view.addEventListener('pointermove',e=>{ const [x,y]=local(e); if(ptr.tx<-900){ ptr.x=x; ptr.y=y; } ptr.tx=x; ptr.ty=y; ptr.inT=1; });
  view.addEventListener('pointerleave',()=>{ ptr.inT=0; });
  view.addEventListener('pointerup',e=>{ if(e.pointerType!=='mouse') setTimeout(()=>{ ptr.inT=0; },500); });
  view.addEventListener('pointercancel',()=>{ ptr.inT=0; });
  view.addEventListener('pointerdown',e=>{ if(e.target.closest('a,button')) return; const [x,y]=local(e); ptr.tx=x; ptr.ty=y; if(ptr.x<-900){ptr.x=x;ptr.y=y;} ptr.inT=1; if(!RM&&running) ripples.push({x,y,t0:T}); });
  window.addEventListener('resize',()=>{ { measure(); if(RM||!running) { if(RM) staticFrame(); else draw(); } if(an){ an.cw=card.offsetWidth; an.ch=card.offsetHeight; an.side=null; } } });
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) stop(); else start(); });
  // Test-Hook: Auffälligkeit sofort auslösen (ändert die normalen Zeiten nicht)
  window.__qrsPulse={anomaly(){ if(an) an=null; nextAn=T; }};
  return {start,stop};
})();
Pulse.start();
// Nach dem Laden der Schriften verschiebt sich das Layout leicht: neu vermessen.
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>window.dispatchEvent(new Event('resize')));
})();
