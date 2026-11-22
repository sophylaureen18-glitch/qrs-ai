/* Q.R.S AI – Leitstand-Simulation: drei Reiter „Vergangenheit, Gegenwart, Zukunft“ (Beispieldaten).
   Gegenwart = die Live-Anlage aus leitstand.js. Vergangenheit: 30 Tage Aufzeichnung, ein Klick auf ein Ereignis rekonstruiert es.
   Zukunft: Prognose je Gerät mit Wartungsempfehlung, Termin lässt sich vormerken. */
(function(){
'use strict';
const {$,$$,el,txt,de}=window.QRS;
const T=s=>window.QRS_I18N?window.QRS_I18N.t(s):s;

/* ---------- Reiter ---------- */
const tabs=$$('.zt-tabs [role=tab]'), panels=tabs.map(t=>document.getElementById(t.getAttribute('aria-controls')));
function show(i,focus){
  tabs.forEach((t,j)=>{ const on=j===i; t.setAttribute('aria-selected',String(on)); t.tabIndex=on?0:-1; panels[j].hidden=!on; });
  if(focus) tabs[i].focus();
  if(i===0) drawHist(); if(i===2) drawFc();
}
tabs.forEach((t,i)=>{
  t.addEventListener('click',()=>show(i));
  t.addEventListener('keydown',e=>{ const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0; if(!d) return; e.preventDefault(); show((i+d+tabs.length)%tabs.length,true); });
});

/* ---------- Vergangenheit: Aufzeichnung ---------- */
const N=240, H=Array.from({length:N},(_,i)=>.45+.18*Math.sin(i*.26)+.1*Math.sin(i*1.7+1)+(i>150&&i<156?.3:0)+(i>200&&i<203?-.22:0)+(i>94&&i<98?.16:0));
const EV=[
  {i:152,lv:'alarm',name:'Alarm: FI ausgelöst',where:'UV 3 · Stromkreis 10',when:'vor 9 Tagen, 03:14:00',
   steps:[['03:13:59,6','Spannungseinbruch auf 207 V an UV 3'],['03:13:59,9','Fehlerstrom steigt auf 31,4 mA'],['03:14:00,0','FI-Schutzschalter löst aus, nur Stromkreis 10 ist abgeschaltet'],['03:14:01','Meldung an den Q.R.S AI-Administrator']],
   proof:'Ursache: Isolationsfehler im Kühlaggregat. Alle Messwerte sind beweissicher protokolliert, etwa für Gutachter und Versicherer.'},
  {i:201,lv:'warn',name:'Vorwarnung: Überlast',where:'UV 1 · Stromkreis 4',when:'vor 3 Tagen, 14:52:10',
   steps:[['14:40','Strom in Stromkreis 4 steigt langsam an'],['14:52','16,9 A, Warnschwelle 16 A überschritten'],['14:52','Vorwarnung an den Q.R.S AI-Administrator'],['15:10','Last umverteilt, Wert wieder im grünen Bereich']],
   proof:'Kein Ausfall: Die Vorwarnung kam, bevor eine Sicherung auslöste.'},
  {i:96,lv:'warn',name:'Vorwarnung: Oberschwingungen',where:'NSHV',when:'vor 18 Tagen, 09:05:42',
   steps:[['09:00','Neue Maschine in Halle 2 geht in Betrieb'],['09:05','Oberschwingungen steigen deutlich an'],['09:05','Vorwarnung mit Hinweis auf die neue Maschine'],['danach','Filter nachgerüstet, Netzqualität wieder normal']],
   proof:'Die Korrelation zwischen Inbetriebnahme und Netzrückwirkung ist in der Aufzeichnung eindeutig belegt.'}
];
let evSel=0;
const hsvg=$('#hsvg');
function drawHist(){
  if(!hsvg) return; hsvg.innerHTML='';
  const X0=40,X1=980,Y0=24,Y1=250,gx=i=>X0+(X1-X0)*i/(N-1),gy=v=>Y1-v*(Y1-Y0);
  for(let k=0;k<=4;k++) el('line',{x1:X0,x2:X1,y1:Y0+(Y1-Y0)*k/4,y2:Y0+(Y1-Y0)*k/4,class:'h-grid'},hsvg);
  for(let d=0;d<=30;d+=5) txt(hsvg,X0+(X1-X0)*d/30,Y1+28,d===30?T('heute'):d===0?T('-30 Tage'):('-'+(30-d)),'h-ax');
  const pts=H.map((v,i)=>gx(i).toFixed(1)+' '+gy(v).toFixed(1));
  el('path',{d:'M'+pts.join('L')+'L'+X1+' '+Y1+'L'+X0+' '+Y1+'Z',class:'h-area'},hsvg);
  el('path',{d:'M'+pts.join('L'),class:'h-line'},hsvg);
  EV.forEach((e,k)=>{
    const g=el('g',{class:'h-ev s-'+e.lv+(k===evSel?' sel':''),tabindex:'0',role:'button','aria-label':T(e.name)+', '+T(e.when),'aria-pressed':String(k===evSel)},hsvg);
    el('line',{x1:gx(e.i),x2:gx(e.i),y1:Y0,y2:Y1,class:'h-mark'},g);
    el('circle',{cx:gx(e.i),cy:gy(H[e.i]),r:9,class:'h-dot'},g);
    el('circle',{cx:gx(e.i),cy:gy(H[e.i]),r:36,class:'h-hit'},g);
    g.addEventListener('click',()=>pickEv(k));
    g.addEventListener('keydown',ev=>{ if(ev.key==='Enter'||ev.key===' '){ ev.preventDefault(); pickEv(k); } });
  });
}
function pickEv(k){
  evSel=k; const e=EV[k];
  $('#rName').textContent=T(e.name); $('#rWhen').textContent=T(e.where)+' · '+T(e.when);
  $('#rLamp').className='lampx s-'+e.lv;
  $('#rSteps').innerHTML=''; e.steps.forEach(([t,s])=>{ const li=document.createElement('li'); const tm=document.createElement('time'); tm.textContent=T(t); const sp=document.createElement('span'); sp.textContent=T(s); li.append(tm,sp); $('#rSteps').appendChild(li); });
  $('#rProof').textContent=T(e.proof);
  $$('#rList [data-ev]').forEach(b=>b.parentNode.classList.toggle('sel',+b.dataset.ev===k));
  drawHist();
}
const rl=$('#rList');
if(rl){
  rl.innerHTML=EV.map((e,k)=>'<li class="al s-'+e.lv+'"><button type="button" class="al-main" data-ev="'+k+'"><strong></strong><span></span></button></li>').join('');
  $$('[data-ev]',rl).forEach(b=>{ const e=EV[+b.dataset.ev]; $('strong',b).textContent=e.name; $('span',b).textContent=T(e.where)+' · '+T(e.when); b.addEventListener('click',()=>pickEv(+b.dataset.ev)); });
  pickEv(0);
}

/* ---------- Zukunft: Prognose und Wartung ---------- */
const DV=[
  {name:'Pumpe 3',why:'Das Lager nutzt sich ab. Die Stromaufnahme steigt seit Wochen leicht an.',days:18,h:.34,k:1.25,lv:'warn',rec:'Empfehlung: Lager in den nächsten 2 Wochen tauschen, am besten beim nächsten geplanten Stillstand.'},
  {name:'Server-Netzteil',why:'Ein Kondensator altert, die Welligkeit der Spannung nimmt zu.',days:41,h:.52,k:.85,lv:'warn',rec:'Empfehlung: Netzteil beim nächsten Wartungstermin tauschen.'},
  {name:'Ladesäule 2',why:'Die Kontakte erwärmen sich bei hoher Last etwas stärker als sonst.',days:75,h:.68,k:.55,lv:'ok',rec:'Empfehlung: Kontakte bei der nächsten Routineprüfung reinigen.'},
  {name:'Hallenbeleuchtung',why:'Die LED-Treiber arbeiten stabil.',days:240,h:.9,k:.2,lv:'ok',rec:'Kein Handlungsbedarf. Q.R.S AI beobachtet weiter.'}
];
let dvSel=0; const booked=new Set();
const fl=$('#fList'), fsvg=$('#fsvg');
if(fl){
  fl.innerHTML=DV.map((d,k)=>'<li><button type="button" data-dv="'+k+'" aria-pressed="false"><span class="zt-dn"><b></b><small></small></span><span class="bar"><i class="s-bg-'+(d.lv==='ok'?'ok':'warn')+'" style="width:'+(d.h*100)+'%"></i></span></button></li>').join('');
  $$('[data-dv]',fl).forEach(b=>{ const d=DV[+b.dataset.dv]; $('b',b).textContent=d.name; $('small',b).textContent=T('Wartung in '+d.days+' Tagen'); b.addEventListener('click',()=>pickDv(+b.dataset.dv)); });
}
function drawFc(){
  if(!fsvg) return; fsvg.innerHTML=''; const d=DV[dvSel];
  const X0=10,X1=510,Y0=14,Y1=190,Xn=X0+(X1-X0)*.4,gy=v=>Y1-v*(Y1-Y0);
  const uc=.4+d.days/90*.6, f=u=>.9-.62*Math.pow(u/uc,1.8); // erreicht die Ausfallgrenze nach d.days Tagen
  for(let k=0;k<=3;k++) el('line',{x1:X0,x2:X1,y1:Y0+(Y1-Y0)*k/3,y2:Y0+(Y1-Y0)*k/3,class:'h-grid'},fsvg);
  el('line',{x1:X0,x2:X1,y1:gy(.28),y2:gy(.28),class:'f-thr'},fsvg); txt(fsvg,X0+4,gy(.28)-8,T('Ausfallgrenze'),'f-t','start');
  const P=(a,b)=>{ const r=[]; for(let i=0;i<=40;i++){ const u=a+(b-a)*i/40; r.push((X0+(X1-X0)*u).toFixed(1)+' '+gy(f(u)).toFixed(1)); } return r; };
  el('path',{d:'M'+P(0,.4).join('L'),class:'f-past'},fsvg);
  el('path',{d:'M'+P(.4,1).join('L'),class:'f-next'},fsvg);
  el('line',{x1:Xn,x2:Xn,y1:Y0,y2:Y1,class:'f-now'},fsvg); txt(fsvg,Xn+6,Y1-6,T('heute'),'f-t','start');
  let u=.4; while(u<1&&f(u)>.28) u+=.005;
  if(u<1){ el('circle',{cx:X0+(X1-X0)*u,cy:gy(.28),r:7,class:'f-hit s-'+d.lv},fsvg); }
  txt(fsvg,X0,Y1+24,T('Verlauf'),'f-t','start'); txt(fsvg,X1,Y1+24,T('Vorhersage 90 Tage'),'f-t','end');
}
function pickDv(k){
  dvSel=k; const d=DV[k];
  $$('[data-dv]',fl).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.dv===k)));
  $('#fName').textContent=T(d.name); $('#fWhy').textContent=T(d.why); $('#fLamp').className='lampx s-'+d.lv;
  $('#fRec').textContent=T(d.rec); $('#fRec').className='d-state s-'+d.lv;
  const b=$('#fBtn'); b.textContent=booked.has(k)?T('Wartungstermin vorgemerkt'):T('Wartungstermin vormerken'); b.classList.toggle('ghost',booked.has(k)); b.hidden=d.days>200;
  drawFc();
}
const fb=$('#fBtn');
if(fb){ fb.addEventListener('click',()=>{ if(booked.has(dvSel)) booked.delete(dvSel); else booked.add(dvSel); pickDv(dvSel); }); pickDv(0); }
})();
