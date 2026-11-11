/* QRS – Seite „Leistungen“: Hero-Clip lädt erst, wenn er ins Bild kommt; Abschnitte blenden beim Erreichen ein. */
(function(){
'use strict';
const {$$,RM}=window.QRS;
const vids=$$('video[data-src]');
if(vids.length&&!RM){
  const io=new IntersectionObserver(es=>{ es.forEach(e=>{ const v=e.target;
    if(e.isIntersecting){ if(!v.src) v.src=v.dataset.src; const pr=v.play(); if(pr&&pr.catch) pr.catch(()=>{}); }
    else if(!v.paused) v.pause(); }); },{rootMargin:'120px 0px'});
  vids.forEach(v=>io.observe(v));
}
// Ablauf und Bericht spielen ihre Lichtpunkte nur, solange sie sichtbar sind
const live=$$('.flow,.rp-doc');
if(live.length&&!RM&&'IntersectionObserver' in window){
  const io2=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('on',e.isIntersecting)),{threshold:.25});
  live.forEach(n=>io2.observe(n));
}else live.forEach(n=>n.classList.add('on'));
})();
