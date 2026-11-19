(function(){
'use strict';
const {$,$$,el,txt,de,pad,hms,RM,rnd}=window.QRS;
/* ---------- Einsatz-Sparklines ---------- */
(function(){
  const sgm=x=>1/(1+Math.exp(-x)), band=(h,a,b)=>sgm((h-a)*2.2)*sgm((b-h)*2.2), ga=(h,m,s)=>Math.exp(-Math.pow((h-m)/s,2)/2);
  const P={
    ind:h=>.18+.66*band(h,6,22)-.14*ga(h,12.2,.45)-.1*ga(h,18,.4),
    con:h=>.05+.12*band(h,13.5,19)+.8*band(h,19.6,23.4)*(.86+.14*Math.sin(h*9)),
    rem:h=>{const st=[.42,.6,.48,.7,.38,.55,.66,.46];return st[Math.floor(h/3)%8]+.04*Math.sin(h*4.1);}
  };
  $$('.ug-h svg[data-p]').forEach(svg=>{
    const f=P[svg.dataset.p], W=240,H=64,pd=4,N=120; const pts=[];
    for(let i=0;i<=N;i++){ const h=i/N*24; const y=Math.max(0,Math.min(1,f(h))); pts.push([(i/N*W).toFixed(1),(H-pd-y*(H-2*pd-6)).toFixed(1)]); }
    const line=pts.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join('');
    el('line',{x1:0,y1:H-pd+.5,x2:W,y2:H-pd+.5,class:'spk-x'},svg);
    el('path',{d:line+'L'+W+' '+(H-pd)+'L0 '+(H-pd)+'Z',class:'spk-a'},svg);
    el('path',{d:line,class:'spk'},svg);
  });
})();

/* ---------- Große Gelände: Schema ---------- */
(function(){
  const svg=$('#bsvg'); if(!svg) return;
  const hub={x:280,y:180};
  const sats=[{x:90,y:70,l:'Bereich A'},{x:470,y:70,l:'Bereich B'},{x:90,y:290,l:'Bereich C',w:1},{x:470,y:290,l:'Bereich D'}];
  sats.forEach(s=>{ el('path',{d:'M'+s.x+' '+s.y+'L'+hub.x+' '+hub.y,class:'link'+(s.w?' ev':'')},svg); });
  sats.forEach(s=>{
    for(let i=0;i<6;i++){ const a=i/6*Math.PI*2+.3, dx=Math.cos(a)*56, dy=Math.sin(a)*40; el('line',{x1:s.x,y1:s.y,x2:s.x+dx,y2:s.y+dy,stroke:'#18304f','stroke-width':1},svg); el('circle',{cx:s.x+dx,cy:s.y+dy,r:4,class:'dev'},svg); }
    el('circle',{cx:s.x,cy:s.y,r:18,class:'sat'+(s.w?' warn':'')},svg);
    txt(svg,s.x,s.y+(s.y<180?-52:66),s.l);
  });
  el('circle',{cx:hub.x,cy:hub.y,r:34,class:'hub'},svg);
  txt(svg,hub.x,hub.y+5,'Q.R.S AI','t-hub');
  txt(svg,(sats[2].x+hub.x)/2+18,(sats[2].y+hub.y)/2+22,'Vorwarnung',null,'start').style.fill='#ffcc33';
})();
})();
