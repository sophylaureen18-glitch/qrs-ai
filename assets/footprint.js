(function(){
'use strict';
const {$,$$,el,txt,de,pad,hms,RM,rnd}=window.QRS;
/* ---------- Footprint-Demo ---------- */
(function(){
  const svg=$('#sigSvg'); const X0=46,X1=626,MID=140,AMP=104,N=260;
  for(let i=0;i<=8;i++){ const x=X0+(X1-X0)*i/8; el('line',{x1:x,y1:24,x2:x,y2:256,class:'grid'},svg); }
  for(let j=-2;j<=2;j++){ const y=MID+j*52; el('line',{x1:X0,y1:y,x2:X1,y2:y,class:'grid'},svg); }
  el('line',{x1:X0,y1:MID,x2:X1,y2:MID,class:'axis'},svg);
  [['0 ms',X0,'start'],['10 ms',X0+(X1-X0)/4],['20 ms',X0+(X1-X0)/2],['30 ms',X0+(X1-X0)*3/4],['40 ms',X1,'end']].forEach(a=>txt(svg,a[1],278,a[0],null,a[2]));
  const yl=txt(svg,16,MID,'Strom'); yl.setAttribute('transform','rotate(-90 16 '+MID+')');
  const ref=el('path',{class:'ref'},svg), meas=el('path',{class:'meas s-ok'},svg);
  const scan=el('rect',{x:X0,y:24,width:60,height:232,class:'scan'},svg);
  const sg=s=>s<0?-1:1;
  const DEV={
    psu:{ok:th=>{const s=Math.sin(th);return .92*sg(s)*Math.pow(Math.abs(s),10);},
         bad:th=>{const s=Math.sin(th);return 1.18*sg(s)*Math.pow(Math.abs(s),20)+.07*Math.sin(th*14)*Math.pow(Math.abs(s),3);},
         okR:{m:98,p:'Gleichmäßige, schmale Stromspitzen, genau wie im Footprint.',d:'Das Netzteil arbeitet einwandfrei.',t:'Nichts zu tun.'},
         badR:{lv:'warn',m:74,p:'Die Stromspitzen sind höher und schmaler als sonst, der Verlauf ist unruhiger.',d:'Typisches Zeichen für einen alternden Kondensator im Netzteil.',t:'Netzteil beim nächsten Wartungstermin tauschen.'}},
    motor:{ok:th=>.78*Math.sin(th-.55),
         bad:th=>.78*Math.sin(th-.55)*(1+.2*Math.sin(th*.75))+.08*Math.sin(5*th),
         okR:{m:97,p:'Gleichmäßiger, runder Stromverlauf ohne Schwankungen.',d:'Motor und Lager laufen rund.',t:'Nichts zu tun.'},
         badR:{lv:'warn',m:81,p:'Die Stromstärke schwankt regelmäßig auf und ab, dazu kommen kleine Zacken.',d:'Frühes Anzeichen dafür, dass sich das Lager abnutzt.',t:'Lager prüfen und den Austausch planen, bevor der Motor ausfällt.'}},
    led:{ok:th=>.6*Math.sin(th)+.05*Math.sin(3*th),
         bad:th=>{const b=.6*Math.sin(th)+.05*Math.sin(3*th);const ph=((th/(2*Math.PI))*2)%1;const drop=Math.exp(-Math.pow((ph-.35)/.05,2));return b*(1-.92*drop)+.12*Math.exp(-Math.pow((ph-.43)/.012,2))*sg(Math.sin(th));},
         okR:{m:99,p:'Ruhiger, gleichmäßiger Stromverlauf.',d:'Der LED-Treiber arbeitet stabil.',t:'Nichts zu tun.'},
         badR:{lv:'warn',m:68,p:'Der Strom bricht regelmäßig kurz ein und springt dann wieder an.',d:'Der LED-Treiber setzt immer wieder aus.',t:'LED-Treiber tauschen. Die Leuchten selbst sind in Ordnung.'}},
    ev:{ok:th=>.9*Math.sin(th),
         bad:th=>{const s=Math.sin(th);return .9*s*(s>0?1.06:.82)+.2;},
         okR:{m:98,p:'Sauberer, symmetrischer Stromverlauf.',d:'Der Ladepunkt arbeitet einwandfrei.',t:'Nichts zu tun.'},
         badR:{lv:'alarm',m:59,p:'Der Strom ist nach einer Seite verschoben, die beiden Hälften sind ungleich.',d:'Kann auf einen Isolationsfehler im Ladekabel hindeuten.',t:'Ladepunkt sperren und Ladekabel prüfen lassen.'}}
  };
  const VER={ok:'In Ordnung',warn:'Auffällig',alarm:'Kritisch'};
  let dev='psu', st='bad', cur=null, anim=0;
  const sample=f=>{const a=[];for(let i=0;i<=N;i++){a.push(f(i/N*4*Math.PI));}return a;};
  const toPath=a=>a.map((y,i)=>(i?'L':'M')+(X0+(X1-X0)*i/N).toFixed(1)+' '+(MID-y*AMP).toFixed(1)).join('');
  function render(){
    const D=DEV[dev], R=st==='ok'?D.okR:D.badR, lv=st==='ok'?'ok':R.lv;
    ref.setAttribute('d',toPath(sample(D.ok)));
    const target=sample(st==='ok'?D.ok:D.bad);
    meas.setAttribute('class','meas s-'+lv);
    $('#keyMeas').style.borderTopColor=lv==='ok'?'var(--teal)':lv==='warn'?'var(--warn)':'var(--alarm)';
    $('#sLamp').className='lampx s-'+lv; $('#sVerdict').textContent=VER[lv];
    $('#sMatch').textContent=R.m+' %'; const mbar=$('#sMatchBar'); mbar.style.width=R.m+'%'; mbar.style.backgroundColor=lv==='ok'?'var(--ok)':lv==='warn'?'var(--warn)':'var(--alarm)';
    $('#sPattern').textContent=R.p; $('#sDiag').textContent=R.d; $('#sTodo').textContent=R.t;
    if(!cur||RM){ cur=target; meas.setAttribute('d',toPath(cur)); return; }
    const from=cur.slice(), t0=performance.now(), Dur=520; cancelAnimationFrame(anim);
    (function stepA(now){ const p=Math.min(1,(now-t0)/Dur), e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
      cur=from.map((y,i)=>y+(target[i]-y)*e); meas.setAttribute('d',toPath(cur));
      const sx=X0+(X1-X0-60)*p; scan.setAttribute('x',sx.toFixed(1)); scan.style.opacity=p<1?1:0;
      if(p<1) anim=requestAnimationFrame(stepA); })(t0);
  }
  const tabs=$$('#sig .tab');
  function selTab(b,focus){ tabs.forEach(x=>{ const on=x===b; x.setAttribute('aria-selected',on); x.tabIndex=on?0:-1; }); if(focus) b.focus(); dev=b.dataset.dev; render(); }
  tabs.forEach((b,i)=>{ b.addEventListener('click',()=>selTab(b)); b.addEventListener('keydown',e=>{ let j=null; if(e.key==='ArrowRight') j=(i+1)%tabs.length; if(e.key==='ArrowLeft') j=(i-1+tabs.length)%tabs.length; if(e.key==='Home') j=0; if(e.key==='End') j=tabs.length-1; if(j!==null){ e.preventDefault(); selTab(tabs[j],true); } }); });
  $$('#sig .seg button').forEach(b=>b.addEventListener('click',()=>{ $$('#sig .seg button').forEach(x=>x.setAttribute('aria-pressed',x===b)); st=b.dataset.st; render(); }));
  render();
})();
/* ---------- Hero-Clip: lädt erst, wenn er ins Bild kommt; ohne Bewegungswunsch bleibt das Standbild ---------- */
(function(){
  const vids=$$('video[data-src]'); if(!vids.length||RM) return;
  const io=new IntersectionObserver(es=>{ es.forEach(e=>{ const v=e.target;
    if(e.isIntersecting){ if(!v.src) v.src=v.dataset.src; const pr=v.play(); if(pr&&pr.catch) pr.catch(()=>{}); }
    else if(!v.paused) v.pause(); }); },{rootMargin:'120px 0px'});
  vids.forEach(v=>io.observe(v));
})();
})();
