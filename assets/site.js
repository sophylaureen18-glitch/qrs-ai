/* QRS – gemeinsame Skripte aller Seiten (Header, Menü, Kontaktdaten, Hilfsfunktionen) */
/* ==========================================================
   KONFIGURATION – hier die echten Kontaktdaten eintragen.
   Leere Werte ("") bleiben auf der Seite als Platzhalter sichtbar.
   Ist "email" gesetzt, bietet das Anfrage-Formular diese Adresse als E-Mail-Alternative an,
   solange der Formularversand noch nicht freigeschaltet ist (siehe README).
   ========================================================== */
const CONFIG = {
  company: "Ursula Hotz – Hotz Consulting elektrische Sicherheit",  // Anbieterin (Q.R.S AI ist ein Produkt, keine Firma)
  showroom: "",         // z. B. "Musterstraße 1, 80331 München"
  phone: "+49 89 90 90 06 14",
  email: "academy@vibrations-academy.com",
  companyAddress: "Ursula Hotz · Hotz Consulting elektrische Sicherheit · Fasanenweg 10, 85652 Landsham"    // Footer
};

window.QRS=(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const NS='http://www.w3.org/2000/svg';
function el(tag,attrs,parent){const e=document.createElementNS(NS,tag);if(attrs)for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e;}
function txt(parent,x,y,s,cls,anchor){const t=el('text',{x,y,'text-anchor':anchor||'middle'},parent);if(cls)t.setAttribute('class',cls);t.textContent=s;return t;}
const de=(n,d=0)=>Number(n).toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d});
const pad=(n,l=2)=>String(n).padStart(l,'0');
const hms=(d=new Date())=>pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds());
const RM=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------- Config / Kontakt ---------- */
$$('[data-cfg]').forEach(n=>{
  const v=CONFIG[n.dataset.cfg];
  if(v){ n.classList.remove('ph');
    if(n.dataset.cfg==='email'){ n.innerHTML=''; const a=document.createElement('a'); a.href='mailto:'+v; a.textContent=v; n.appendChild(a);}
    else if(n.dataset.cfg==='phone'){ n.innerHTML=''; const a=document.createElement('a'); a.href='tel:'+v.replace(/[^+\d]/g,''); a.textContent=v; n.appendChild(a);}
    else n.textContent=v; }
});

/* ---------- Header ---------- */
const top=$('#top-bar');
const onScroll=()=>top.classList.toggle('scrolled',window.scrollY>24);
window.addEventListener('scroll',onScroll,{passive:true}); onScroll();
const mb=$('.menu-btn'), mn=$('#mnav');
function setMenu(open){ mn.hidden=!open; mb.setAttribute('aria-expanded',String(open)); mb.textContent=open?'Schließen':'Menü'; document.body.style.overflow=open?'hidden':''; if(open){ const f=$('a',mn); if(f) f.focus(); } }
mb.addEventListener('click',()=>setMenu(mn.hidden));
$$('a',mn).forEach(a=>a.addEventListener('click',()=>setMenu(false)));
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!mn.hidden){ setMenu(false); mb.focus(); } });

/* ---------- Seite eingeblendet ---------- */
requestAnimationFrame(()=>document.body.classList.add('ready'));

return {$,$$,NS,el,txt,de,pad,hms,RM,rnd,CONFIG};
})();
