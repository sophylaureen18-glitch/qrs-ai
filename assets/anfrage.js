/* ---------- Anfrage-Formular (Kontakt) ----------
   Sendet die Anfrage als JSON an /api/anfrage (Vercel-Funktion, siehe api/anfrage.js).
   Solange auf Vercel keine Empfängeradresse hinterlegt ist, antwortet die Funktion mit 503;
   das Formular öffnet dann eine fertige E-Mail an die Ansprechpartnerin (Vibrations Academy, Ursula Hotz). */
(function(){
'use strict';
const {$,RM,CONFIG}=window.QRS;
const form=$('#anfrageForm'); if(!form) return;
const done=$('#fDone'), sum=$('#fSummary'), stat=$('#fStatus'), send=$('#fSend');
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, TEL=/^[+\d\s()\/.-]{5,40}$/;
const F={
  name:{req:'Bitte geben Sie Ihren Namen ein.',max:120},
  firma:{req:'Bitte geben Sie Ihre Firma an.',max:160},
  email:{req:'Bitte geben Sie Ihre E-Mail-Adresse ein.',ok:v=>EMAIL.test(v),bad:'Bitte prüfen Sie die E-Mail-Adresse, zum Beispiel name@firma.de.',max:200},
  telefon:{ok:v=>TEL.test(v),bad:'Bitte geben Sie die Telefonnummer nur mit Ziffern, Leerzeichen und + - / ( ) an.',max:60},
  nachricht:{req:'Bitte schreiben Sie uns kurz, worum es geht.',max:4000},
  einwilligung:{box:true,req:'Bitte stimmen Sie zu, damit wir Ihre Anfrage bearbeiten dürfen.'}
};
const KEYS=Object.keys(F);
const inp=k=>$('#f-'+k);
const val=k=>F[k].box?inp(k).checked:inp(k).value.trim();
function setErr(k,msg){ const e=inp(k), m=$('#e-'+k); if(msg) e.setAttribute('aria-invalid','true'); else e.removeAttribute('aria-invalid'); if(m) m.textContent=msg||''; }
function check(k){
  const f=F[k], v=val(k); let msg='';
  if(f.box){ if(!v) msg=f.req; }
  else if(!v){ if(f.req) msg=f.req; }
  else if(f.ok&&!f.ok(v)) msg=f.bad;
  else if(v.length>f.max) msg='Bitte kürzen Sie Ihre Angabe auf höchstens '+f.max.toLocaleString('de-DE')+' Zeichen.';
  setErr(k,msg); return !msg;
}
// Prüfen beim Verlassen eines ausgefüllten Felds; Fehler verschwinden, sobald korrigiert wird.
KEYS.forEach(k=>{
  const e=inp(k);
  if(F[k].box){ e.addEventListener('change',()=>{ if(e.getAttribute('aria-invalid')) check(k); }); return; }
  e.addEventListener('blur',()=>{ if(e.value.trim()) check(k); });
  e.addEventListener('input',()=>{ if(e.getAttribute('aria-invalid')) check(k); });
});

let busy=false;
function setBusy(on){ busy=on; send.disabled=on; send.textContent=on?'Wird gesendet …':'Anfrage senden'; form.setAttribute('aria-busy',on?'true':'false'); }
function data(){
  const a=form.querySelector('input[name="anliegen"]:checked');
  return {name:val('name'),firma:val('firma'),email:val('email'),telefon:val('telefon'),anlage:$('#f-anlage').value,anliegen:a?a.value:'',nachricht:val('nachricht'),einwilligung:val('einwilligung'),website:$('#f-website').value};
}
// Empfängerin, solange auf Vercel keine Adresse hinterlegt ist: Vibrations Academy (Ursula Hotz)
const TO=CONFIG.email||'academy@vibrations-academy.com';
function mailto(d){
  if(!TO) return '';
  const body=['Name: '+d.name,'Firma: '+d.firma,'E-Mail: '+d.email,d.telefon?'Telefon: '+d.telefon:'',d.anlage?'Art der Anlage: '+d.anlage:'',d.anliegen?'Anliegen: '+d.anliegen:'','',d.nachricht].filter((l,i)=>l||i===6).join('\n').slice(0,1500);
  return 'mailto:'+TO+'?subject='+encodeURIComponent('Anfrage Q.R.S AI: '+d.firma)+'&body='+encodeURIComponent(body);
}
function note(kind,d){
  const m=mailto(d);
  const alt=m?'<p>Sie können uns in der Zwischenzeit direkt schreiben: <a href="'+m+'">E-Mail öffnen</a></p>':'<p>Ihre Eingaben bleiben erhalten.</p>';
  if(kind==='not_configured'){
    // kein Platzhalter mehr: die Anfrage geht als fertige E-Mail an die Ansprechpartnerin
    stat.innerHTML='<div class="f-note ok"><p><strong>Fast geschafft.</strong> Ihre Anfrage ist fertig formuliert. Bitte senden Sie sie über Ihr E-Mail-Programm ab.</p><p>Ursula Hotz · academy@vibrations-academy.com</p><p><a class="btn small" href="'+m+'">E-Mail öffnen und senden</a></p></div>';
    try{ window.location.href=m; }catch(e){}
  } else {
    stat.innerHTML='<div class="f-note err"><p>Ihre Anfrage konnte gerade nicht gesendet werden. Bitte prüfen Sie Ihre Internetverbindung und versuchen Sie es in ein paar Minuten noch einmal.</p>'+alt+'</div>';
  }
  stat.scrollIntoView({behavior:RM?'auto':'smooth',block:'nearest'});
}
function showInvalid(keys){
  sum.textContent=keys.length===1?'Bitte prüfen Sie das markierte Feld.':'Bitte prüfen Sie die '+keys.length+' markierten Felder.';
  inp(keys[0]).focus();
}

form.addEventListener('submit',async ev=>{
  ev.preventDefault(); if(busy) return;
  stat.innerHTML='';
  const bad=KEYS.filter(k=>!check(k));
  if(bad.length){ showInvalid(bad); return; }
  sum.textContent='';
  const d=data();
  setBusy(true);
  let res=null, json={};
  try{
    res=await fetch('/api/anfrage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});
    try{ json=await res.json(); }catch(_){ json={}; }
  }catch(_){ setBusy(false); note('error',d); return; }
  setBusy(false);
  if(res.ok&&json.ok){
    form.hidden=true; done.hidden=false; done.focus();
    done.scrollIntoView({behavior:RM?'auto':'smooth',block:'center'});
    return;
  }
  if(res.status===400&&json.fields){
    const keys=KEYS.filter(k=>json.fields[k]);
    keys.forEach(k=>setErr(k,json.fields[k]));
    if(keys.length){ showInvalid(keys); return; }
  }
  if(res.status===503&&json.error==='not_configured'){ note('not_configured',d); return; }
  note('error',d);
});

$('#fAgain').addEventListener('click',()=>{
  form.reset(); KEYS.forEach(k=>setErr(k,'')); sum.textContent=''; stat.innerHTML='';
  done.hidden=true; form.hidden=false; inp('name').focus();
});
})();
/* Kontakt-Hero: Kachel „Beratungsgespräch / Rückruf / Vor-Ort-Termin“ wählt im Formular gleich das passende Anliegen */
(function(){
  document.querySelectorAll('[data-anliegen]').forEach(function(a){
    a.addEventListener('click',function(){
      var r=document.querySelector('input[name="anliegen"][value="'+a.getAttribute('data-anliegen')+'"]'); if(r) r.checked=true;
    });
  });
})();
