(function(){
'use strict';
const {$,$$,el,txt,de,pad,hms,RM,rnd}=window.QRS;
/* ---------- Journey ---------- */
const Journey=(function(){
  const svg=$('#jsvg'), L=[null];
  for(let i=1;i<=5;i++) L.push(el('g',{class:'lv lv'+i},svg));
  function wire(g,x1,y1,x2,y2){ const d='M'+x1+' '+y1+'L'+x2+' '+y2; el('path',{d,class:'wire'},g); el('path',{d,class:'flow'},g); }
  const gens=[65,155,245,335];
  gens.forEach((x,i)=>{ el('rect',{x:x-32,y:20,width:64,height:42,rx:6,class:'box'},L[1]); txt(L[1],x,38,'G'+(i+1),'t-sm'); txt(L[1],x,53,'500 kVA'); });
  gens.forEach(x=>wire(L[2],x,62,200,132));
  el('rect',{x:128,y:132,width:144,height:44,rx:8,class:'box'},L[2]); txt(L[2],200,159,'NSHV','t-big');
  const uv=[50,150,250,350];
  uv.forEach((x,i)=>{ wire(L[3],200,176,x,240); el('rect',{x:x-40,y:240,width:80,height:36,rx:6,class:'box'},L[3]); txt(L[3],x,262,(i+1)+'-UVT'); });
  const offs=[-33,-11,11,33];
  uv.forEach(x=>offs.forEach(o=>{ wire(L[4],x,276,x+o,346); el('rect',{x:x+o-8,y:346,width:16,height:16,rx:3,class:'box'},L[4]); }));
  uv.forEach(x=>offs.forEach(o=>wire(L[5],x+o,362,x+o,400)));
  el('path',{d:'M9 400H391',class:'wire'},L[5]); el('path',{d:'M9 400H391',class:'flow'},L[5]);
  const cons=[['E-Mobility','M-4-8h8v11h-8z M-2-11v3 M2-11v3 M0 3v4q0 3 3 3h4'],['Kantine','M-5-9v6q0 3 2 3t2-3v-6 M-3 0v9 M5-9v18 M5-9q-4 3-3 9h3'],['Beleuchtung','M0-9a6 6 0 0 1 4 10.5v2.5h-8v-2.5a6 6 0 0 1 4-10.5z M-3 7h6'],['IT','M-8-7h16v11h-16z M-3 8h6 M0 4v4'],['Produktion','M0-9v3 M0 6v3 M-9 0h3 M6 0h3 M-6.4-6.4l2.1 2.1 M4.3 4.3l2.1 2.1 M-6.4 6.4l2.1-2.1 M4.3-4.3l2.1-2.1'],['Objektschutz','M-8-5h11l5-3v9l-5-3h-11z M-4 1v6h-4']];
  cons.forEach((c,i)=>{ const x=40+i*64; wire(L[5],x,400,x,436); el('circle',{cx:x,cy:458,r:21,class:'box'},L[5]); const gg=el('g',{transform:'translate('+x+' 458)'},L[5]); el('path',{d:c[1],class:'ico'},gg); if(c[0]==='Produktion') el('circle',{cx:0,cy:0,r:4,class:'ico'},gg); txt(L[5],x,498,c[0],'t-sm'); });
  const names=['Einspeisung','Hauptverteilung','Unterverteilung','Endverteilung','Verbraucher'];
  const steps=$$('.step'), cap=$('#jcap');
  let cur=0;
  function setLevel(n){ if(n===cur) return; cur=n; for(let i=1;i<=5;i++){ L[i].classList.toggle('lit',i<=n); L[i].classList.toggle('now',i===n); }
    steps.forEach(s=>{ const on=+s.dataset.level===n; s.classList.toggle('now',on); const b=$('.step-h',s); if(b) b.setAttribute('aria-expanded',String(on)); });
    cap.textContent='Ebene '+n+' von 5: '+names[n-1]; }
  setLevel(1);
  // Ebenen zum Anklicken (kein Scroll-Effekt): Knopf in der Liste oder Ebene im Schema
  steps.forEach(s=>{ const b=$('.step-h',s); if(b) b.addEventListener('click',()=>setLevel(+s.dataset.level)); });
  for(let i=1;i<=5;i++){ L[i].style.cursor='pointer'; L[i].addEventListener('click',()=>setLevel(i)); }
  return {reset(){ cur=0; setLevel(1); }};
})();

/* ---------- 3D-Clips: laden erst, wenn sie ins Bild kommen; ohne Bewegungswunsch bleibt das Standbild ---------- */
(function(){
  const vids=$$('video[data-src]'); if(!vids.length) return;
  const still=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(still) return;
  const io=new IntersectionObserver(es=>{ es.forEach(e=>{ const v=e.target;
    if(e.isIntersecting){ if(!v.src) v.src=v.dataset.src; const pr=v.play(); if(pr&&pr.catch) pr.catch(()=>{}); }
    else if(!v.paused) v.pause(); }); },{rootMargin:'120px 0px'});
  vids.forEach(v=>io.observe(v));
})();
})();

