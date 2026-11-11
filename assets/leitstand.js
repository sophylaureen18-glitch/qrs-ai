(function(){
'use strict';
const {$,$$,el,txt,de,pad,hms,RM,rnd}=window.QRS;
/* ---------- Leitstand ---------- */
const Leitstand=(function(){
  const svg=$('#map'), gW=el('g',{},svg), gN=el('g',{},svg);
  const nodes={}, order=[];
  let hz=50;
  const add=n=>{nodes[n.id]=n;order.push(n);return n;};
  for(let i=0;i<4;i++) add({id:'g'+(i+1),type:'gen',label:'Einspeisung '+(i+1),sub:'500 kVA',cx:230+i*180,y:24,w:120,h:58,status:'ok',kva:rnd(300,360),kva0:0});
  add({id:'nshv',type:'nshv',label:'NSHV',sub:'Hauptverteilung',cx:500,y:150,w:220,h:56,status:'ok'});
  const OFF=[-84,-28,28,84];
  for(let j=0;j<4;j++){
    const ucx=125+j*250;
    add({id:'u'+(j+1),type:'uvt',label:(j+1)+'-UVT',sub:'600 A / 400 V',cx:ucx,y:290,w:150,h:50,parent:'nshv',status:'ok',amp:rnd(260,380)});
    OFF.forEach((o,m)=>{ const b=[0,0,0,0].map(()=>rnd(4,11)); add({id:'e'+(j+1)+'-'+(m+1),type:'evt',label:(j+1)+'-'+(m+1),sub:'EVT',cx:ucx+o,y:420,w:46,h:40,parent:'u'+(j+1),status:'ok',base:b,circ:b.slice(),rcd:rnd(2,7),fault:null,rising:null}); });
  }
  order.forEach(n=>{ if(n.type==='gen') n.kva0=n.kva; });
  function wire(n,x1,y1,x2,y2){ const d='M'+x1+' '+y1+'L'+x2+' '+y2; el('path',{d,class:'wire'},gW); n.flow=el('path',{d,class:'flow f-ok'},gW); }
  order.forEach(n=>{
    if(n.type==='gen') wire(n,n.cx,n.y+n.h,500,150);
    if(n.type==='uvt') wire(n,500,206,n.cx,290);
    if(n.type==='evt') wire(n,nodes[n.parent].cx,340,n.cx,420);
  });
  const STXT={ok:'in Ordnung',warn:'Vorwarnung',alarm:'Alarm'};
  order.forEach(n=>{
    const gg=el('g',{class:'node t-'+n.type,tabindex:'0',role:'button'},gN); n.g=gg;
    el('rect',{class:'frame',x:n.cx-n.w/2,y:n.y,width:n.w,height:n.h,rx:n.type==='evt'?5:8},gg);
    if(n.type==='evt'){ txt(gg,n.cx,n.y+17,n.label,'lbl'); txt(gg,n.cx,n.y+32,n.sub,'sub'); n.dot=el('circle',{cx:n.cx,cy:n.y+n.h+26,r:9,class:'dot'},gg); }
    else{
      txt(gg,n.cx,n.y+n.h/2-(n.type==='nshv'?1:2),n.label,'lbl'); txt(gg,n.cx,n.y+n.h/2+(n.type==='nshv'?17:15),n.sub,'sub');
      const lx=n.cx+n.w/2+15, ly=n.y+n.h/2;
      el('rect',{x:lx-9,y:ly-26,width:18,height:52,rx:9,class:'tl'},gg);
      n.lamps={alarm:el('circle',{cx:lx,cy:ly-15,r:5.5,class:'lamp'},gg),warn:el('circle',{cx:lx,cy:ly,r:5.5,class:'lamp'},gg),ok:el('circle',{cx:lx,cy:ly+15,r:5.5,class:'lamp'},gg)};
    }
    gg.addEventListener('click',()=>select(n.id));
    gg.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); select(n.id); } });
  });
  const evts=order.filter(n=>n.type==='evt');
  let sel='e3-1';
  function setInitial(){
    evts.forEach(n=>{ n.fault=null; n.rising=null; n.circ=n.base.slice(); });
    nodes['e2-3'].fault={kind:'over',c:3,level:'warn'};
    nodes['e3-1'].fault={kind:'rcd',c:1,level:'alarm'};
  }
  function paint(){
    evts.forEach(n=>n.status=n.fault?n.fault.level:'ok');
    order.filter(n=>n.type==='uvt').forEach(u=>{ const kids=evts.filter(e=>e.parent===u.id); u.status=kids.some(e=>e.status==='alarm')?'alarm':kids.some(e=>e.status==='warn')?'warn':'ok'; });
    order.forEach(n=>{
      if(n.lamps) for(const key in n.lamps) n.lamps[key].setAttribute('class','lamp'+(key===n.status?' on-'+key:''));
      if(n.dot) n.dot.setAttribute('class','dot on-'+n.status+(n.status==='alarm'&&!RM?' blink':''));
      if(n.flow) n.flow.setAttribute('class','flow f-'+n.status);
      n.g.classList.toggle('sel',n.id===sel);
      ['ok','warn','alarm'].forEach(k=>n.g.classList.toggle('s-'+k,n.status===k));
      n.g.setAttribute('aria-label',(n.type==='evt'?n.label+' EVT':n.label+', '+n.sub)+': '+STXT[n.status]);
      n.g.setAttribute('aria-pressed',n.id===sel?'true':'false');
    });
    const c={ok:0,warn:0,alarm:0}; evts.forEach(n=>c[n.status]++);
    $('#chips').innerHTML='<span class="chip"><i style="background:var(--ok)"></i>'+c.ok+' in Ordnung</span><span class="chip"><i style="background:var(--warn)"></i>'+c.warn+' Vorwarnung</span><span class="chip"><i style="background:var(--alarm)"></i>'+c.alarm+' Alarm</span>';
    renderAlarms();
  }
  function faultTitle(n){ return n.fault.kind==='over'?'Überlast':'FI-Schutzschalter ausgelöst'; }
  function faultWhere(n){ return 'Stromkreis '+(n.fault.c+1)+', '+(n.fault.kind==='over'?'über 16 A':'Fehlerstrom über 28 mA'); }
  function renderAlarms(){
    const list=$('#alist'), fs=evts.filter(n=>n.fault).sort((a,b)=>(a.fault.level==='alarm'?0:1)-(b.fault.level==='alarm'?0:1));
    if(!fs.length){ list.innerHTML='<li class="empty">Keine offenen Meldungen. Alle Verteiler arbeiten im erlaubten Bereich.</li>'; return; }
    list.innerHTML=fs.map(n=>'<li class="al s-'+n.fault.level+'"><button type="button" class="al-main" data-sel="'+n.id+'"><strong>'+n.label+' EVT: '+faultTitle(n)+'</strong><span>'+faultWhere(n)+'</span></button><button type="button" class="al-fix" data-fix="'+n.id+'" aria-label="'+n.label+' EVT als behoben markieren">Behoben</button></li>').join('');
  }
  $('#alist').addEventListener('click',e=>{
    const s=e.target.closest('[data-sel]'), f=e.target.closest('[data-fix]');
    if(s) select(s.dataset.sel);
    if(f){ const n=nodes[f.dataset.fix]; const c=n.fault.c; n.fault=null; n.circ[c]=n.base[c]; log('ok',n.label+' EVT: als behoben markiert, Stromkreis '+(c+1)+' wieder im erlaubten Bereich.'); paint(); detail(); }
  });
  function bar(p,cls,lim){ p=Math.max(0,Math.min(100,p)); return '<span class="bar"><i class="'+cls+'" style="width:'+p.toFixed(1)+'%"></i>'+(lim!=null?'<b style="left:'+lim+'%"></b>':'')+'</span>'; }
  function row(key,v,b){ return '<div class="r"><div class="k"><span>'+key+'</span><b>'+v+'</b></div>'+(b||'')+'</div>'; }
  const TYPE={gen:'Einspeisung, Nennleistung 500 kVA',nshv:'Hauptverteilung (NSHV), der zentrale Stromverteiler',uvt:'Unterverteilung (UVT), 600 A / 400 V',evt:'Endverteiler (EVT) mit vier Stromkreisen'};
  function detail(){
    const n=nodes[sel];
    $('#dName').textContent=n.type==='evt'?n.label+' EVT':n.label;
    $('#dType').textContent=TYPE[n.type];
    $('#dLamp').className='lampx s-'+n.status;
    const ds=$('#dState'); ds.className='d-state s-'+n.status;
    if(n.type==='evt'&&n.fault) ds.textContent=(n.fault.level==='alarm'?'Alarm: ':'Vorwarnung: ')+faultTitle(n)+', '+faultWhere(n)+'.';
    else if(n.type==='uvt'&&n.status!=='ok') ds.textContent=(n.status==='alarm'?'Alarm':'Vorwarnung')+' in einem der Endverteiler darunter.';
    else ds.textContent='In Ordnung. Alle Werte im erlaubten Bereich.';
    let h='';
    if(n.type==='gen'){ h+=row('Leistung',de(n.kva)+' kVA von 500 kVA',bar(n.kva/5,'s-bg-ok')); h+=row('Spannung',de(rnd(398,402))+' V'); h+=row('Frequenz',de(hz,2)+' Hz'); }
    if(n.type==='nshv'){ const sum=order.filter(x=>x.type==='gen').reduce((a,x)=>a+x.kva,0); h+=row('Gesamtleistung',de(sum)+' kVA von 2.000 kVA',bar(sum/20,'s-bg-ok')); h+=row('Einspeisungen aktiv','4 von 4'); h+=row('Frequenz',de(hz,2)+' Hz'); }
    if(n.type==='uvt'){ const kids=evts.filter(e=>e.parent===n.id), c={ok:0,warn:0,alarm:0}; kids.forEach(e=>c[e.status]++); h+=row('Strom',de(n.amp)+' A von 600 A',bar(n.amp/6,'s-bg-'+(n.status==='ok'?'ok':n.status))); h+=row('Spannung L1 / L2 / L3',de(rnd(397,403))+' / '+de(rnd(397,403))+' / '+de(rnd(397,403))+' V'); h+=row('Endverteiler',c.ok+' in Ordnung, '+c.warn+' Vorwarnung, '+c.alarm+' Alarm'); }
    if(n.type==='evt'){
      n.circ.forEach((I,i)=>{ const f=n.fault&&n.fault.c===i; const tripped=f&&n.fault.kind==='rcd'; const lv=f?n.fault.level:(I>=15?'warn':'ok');
        h+=row('Stromkreis '+(i+1),tripped?'abgeschaltet':de(I,1)+' A',bar(tripped?0:I/20*100,'s-bg-'+lv,80)); });
      const rcdF=n.fault&&n.fault.kind==='rcd';
      h+=row('Fehlerstrom',rcdF?'über 28 mA, FI ausgelöst':de(n.rcd,1)+' mA',bar(rcdF?100:n.rcd/35*100,'s-bg-'+(rcdF?'alarm':'ok'),80));
    }
    $('#dMx').innerHTML=h;
  }
  let revealSel=null;
  function select(id){ sel=id; paint(); detail(); if(revealSel) revealSel(id); }
  function log(lv,msg){ const ol=$('#log'), li=document.createElement('li'); const cls={warn:'lw',alarm:'la',ok:'lo',info:''}[lv]||''; li.innerHTML='<time>'+hms()+'</time><span class="'+cls+'"></span>'; li.lastChild.textContent=msg; ol.prepend(li); while(ol.children.length>6) ol.lastChild.remove(); }
  function flash(n){ if(RM) return; n.g.classList.remove('flash'); void n.g.getBBox(); n.g.classList.add('flash'); setTimeout(()=>n.g.classList.remove('flash'),1600); }
  function tick(){
    if(document.hidden) return;
    hz+=(50-hz)*.35+rnd(-.012,.012); hz=Math.max(49.97,Math.min(50.03,hz));
    order.forEach(n=>{
      if(n.type==='gen') n.kva+=(n.kva0-n.kva)*.25+rnd(-6,6);
      if(n.type==='uvt') n.amp=Math.max(120,Math.min(560,n.amp+rnd(-8,8)));
      if(n.type==='evt'){
        n.circ=n.circ.map((I,i)=>{ if(n.fault&&n.fault.c===i) return n.fault.kind==='over'?rnd(16.3,17.4):0; if(n.rising&&n.rising.c===i) return rnd(14.8,15.8); return Math.max(.5,I+(n.base[i]-I)*.3+rnd(-.5,.5)); });
        n.rcd=(n.fault&&n.fault.kind==='rcd')?n.rcd:Math.max(.8,Math.min(9,n.rcd+rnd(-.6,.6)));
      }
    });
    detail();
  }
  $('#simBtn').addEventListener('click',()=>{
    const free=evts.filter(n=>!n.fault&&!n.rising);
    if(!free.length){ log('info','Alle Endverteiler haben bereits eine Meldung. Setzen Sie die Demo zurück.'); return; }
    const n=free[Math.floor(Math.random()*free.length)], c=Math.floor(Math.random()*4);
    if(Math.random()<.55){
      n.rising={c}; log('info',n.label+' EVT: Strom in Stromkreis '+(c+1)+' steigt ('+de(rnd(14.8,15.6),1)+' A).'); select(n.id); flash(n);
      setTimeout(()=>{ n.rising=null; n.fault={kind:'over',c,level:'warn'}; n.circ[c]=rnd(16.4,17.2); log('warn',n.label+' EVT: Überlast in Stromkreis '+(c+1)+', '+de(n.circ[c],1)+' A, Grenze 16 A.'); paint(); detail(); flash(n); },1400);
    } else {
      n.fault={kind:'rcd',c,level:'alarm'}; log('alarm',n.label+' EVT: FI-Schutzschalter in Stromkreis '+(c+1)+' ausgelöst (Fehlerstrom '+de(rnd(29,36),1)+' mA).'); select(n.id); flash(n);
    }
  });
  $('#resetBtn').addEventListener('click',()=>{ setInitial(); sel='e3-1'; $('#log').innerHTML=''; log('info','Demo zurückgesetzt.'); paint(); detail(); revealSel(sel); });
  setInitial();
  const now=Date.now(), ts=ms=>hms(new Date(now-ms));
  const ol=$('#log');
  [['System gestartet, 16 Endverteiler verbunden.','',300000],['2-3 EVT: Überlast in Stromkreis 4, 16,9 A, Grenze 16 A.','lw',120000],['3-1 EVT: FI-Schutzschalter in Stromkreis 2 ausgelöst (Fehlerstrom 31,4 mA).','la',42000]].forEach(e=>{ const li=document.createElement('li'); li.innerHTML='<time>'+ts(e[2])+'</time><span class="'+e[1]+'"></span>'; li.lastChild.textContent=e[0]; ol.prepend(li); });
  paint(); detail();
  setInterval(tick,1000);
  const sc=$('.c-scroll');
  function reveal(id){ if(sc.scrollWidth<=sc.clientWidth+2) return; const n=nodes[id], vb=svg.viewBox.baseVal, kf=svg.getBoundingClientRect().width/vb.width; const x=n.cx*kf+18-sc.clientWidth/2; sc.scrollTo({left:Math.max(0,x),behavior:RM?'auto':'smooth'}); }
  revealSel=reveal;
  return {onShow(){ detail(); reveal(sel); }};
})();
requestAnimationFrame(()=>Leitstand.onShow());
/* ---------- Statusleiste: Uhrzeit; Hero-Clip lädt erst, wenn er ins Bild kommt ---------- */
(function(){
  const ck=$('#monClock'); if(ck){ const tick=()=>{ const d=new Date(); ck.textContent=pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds()); }; tick(); setInterval(tick,1000); }
  const vids=$$('video[data-src]'); if(!vids.length||RM) return;
  const io=new IntersectionObserver(es=>{ es.forEach(e=>{ const v=e.target;
    if(e.isIntersecting){ if(!v.src) v.src=v.dataset.src; const pr=v.play(); if(pr&&pr.catch) pr.catch(()=>{}); }
    else if(!v.paused) v.pause(); }); },{rootMargin:'120px 0px'});
  vids.forEach(v=>io.observe(v));
})();
})();
