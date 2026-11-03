/* QRS.AI – 3D-Reise (Vorschau): ein einziges Erlebnis statt Seiten.
   Die Seite selbst scrollt nicht. Jeder Wisch (Mausrad, Touchpad, Wischen, Pfeiltasten) löst eine Fahrt aus:
   von der Startseite in die Pulsader hinein (Einleitung), danach durch den Strom zur nächsten Station.
   Die Leiste rechts springt direkt (kurze Fahrt). Die 3D-Technik (/assets/reise-3d.js) lädt im Hintergrund. */
const ST = [
  { id: 'einleitung', n: '00', rail: 'Einleitung', title: 'Hinein in den Strom', line: 'Jedes Gerät hinterlässt im Strom seine eigene Signatur, wie einen Herzschlag.', sub: 'QRS.AI hört diesen Puls rund um die Uhr ab und merkt, wenn etwas aus dem Takt gerät. Kommen Sie mit: Ein Wisch bringt Sie zur nächsten Station.' },
  { id: 'unsichtbar', n: '01', title: 'Unsichtbar', line: 'Heute sieht man erst das Ergebnis: den Ausfall.', sub: 'Störungen im Stromnetz bleiben verborgen, bis eine Maschine stockt oder ein ganzer Bereich dunkel wird.' },
  { id: 'quelle', n: '02', title: 'Die Quelle', line: 'Ab der Energiequelle hört QRS.AI mit.', sub: 'Ein Sensor legt sich um die Leitung und erfasst, was ins Netz fließt.' },
  { id: 'nervensystem', n: '03', title: 'Das Nervensystem', line: 'Bis zu <b class="rs-count">0</b> Messwerte, wie ein Nervensystem für Ihren Strom.', sub: 'Von der Hauptverteilung bis zum einzelnen Stromkreis.' },
  { id: 'footprint', n: '04', title: 'Footprint', line: 'QRS.AI lernt, wie Ihre Anlage im gesunden Zustand aussieht.', sub: 'Jedes Gerät hat seine eigene elektrische Signatur. Sie wird als Fußabdruck gespeichert.' },
  { id: 'erkennen', n: '05', title: 'Erkennen', line: 'Probleme erkennen, bevor sie teuer werden.', cards: [
    { lv: 'warn', dev: 'Pumpe 3', msg: 'Das Lager nutzt sich ab. Austausch einplanen.', at: 3.2 },
    { lv: 'alarm', dev: 'Ladesäule 2', msg: 'Fehlerstrom erkannt. Nur dieser Ladepunkt ist gesperrt, alles andere läuft weiter.', at: 6.6 }] },
  { id: 'leitstand', n: '06', title: 'Der Leitstand', line: 'Ein Blick genügt: Grün, Gelb, Rot.', sub: 'Von der Einspeisung bis zum Endverteiler, jede Ebene mit eigener Ampel.', timeline: 7.2 },
  { id: 'ueberall', n: '07', title: 'Überall einsetzbar', line: 'Vom Festival bis zur Bohrinsel.', final: true }
];
const LAST = ST.length - 1;
const MOODS = ['#050d1a', '#070a1f', '#041519', '#0a0822', '#050f20', '#120c16', '#03130f', '#0b0820'];
const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const sec = $('#reise'), stage = $('.reise-stage'), canvas = $('#reise-cv'), hero = $('#view-start');
if (sec) init();

function init() {
  document.documentElement.classList.add('reise-lock');
  const panel = document.createElement('div'); panel.className = 'rs-panel'; panel.setAttribute('aria-live', 'polite'); document.body.appendChild(panel);
  const veil = document.createElement('div'); veil.className = 'reise-fade'; stage.appendChild(veil);
  const rail = document.createElement('nav'); rail.className = 'reise-rail'; rail.setAttribute('aria-label', 'Stationen der Reise');
  rail.innerHTML = `<ol><li><button type="button" data-home aria-label="Zurück zur Startseite"><span class="rr-n"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 12l5-5 5 5"/></svg></span><span class="rr-t">Start</span></button></li>${ST.map((s, i) => `<li><button type="button" data-i="${i}" aria-label="${s.n}: ${s.rail || s.title}"><span class="rr-n">${s.n}</span><span class="rr-t">${s.rail || s.title}</span></button></li>`).join('')}</ol>
    <button type="button" class="rr-skip" data-skip><span class="rr-long">Reise </span>überspringen</button>`;
  document.body.appendChild(rail);
  const btns = $$('button[data-i]', rail);
  const hint = document.createElement('p'); hint.className = 'reise-hint'; hint.innerHTML = '<span>Wischen oder scrollen: weiter zur nächsten Station</span>'; document.body.appendChild(hint);

  let idx = -1, engine = null, loading = false, wantDive = false, timers = [], raf = 0, diving = false;

  /* ---------- Text ---------- */
  function html(i) {
    const s = ST[i];
    return `<div class="rs-card">
      <span class="rs-n">${s.n}</span><h2>${s.title}</h2><p class="rs-line">${s.line}</p>${s.sub ? `<p class="rs-sub">${s.sub}</p>` : ''}
      ${s.cards ? `<div class="rs-alerts">${s.cards.map(c => `<div class="rs-alert rs-${c.lv}"><i></i><div><strong>${c.dev}</strong><span>${c.msg}</span></div></div>`).join('')}</div>` : ''}
      ${s.timeline ? `<ol class="rs-time"><li><b>Vergangenheit</b><span>aufgezeichnet</span></li><li class="now"><b>Gegenwart</b><span>live</span></li><li><b>Zukunft</b><span>vorhergesagt</span></li></ol>` : ''}
      ${s.final ? `<p class="rs-claim">Make your grid smart<i class="rs-dot" aria-hidden="true"></i></p><div class="cta-row"><a class="btn" href="/kontakt#anfrage">Beratungstermin vereinbaren</a><a class="btn ghost" href="/leitstand">Leitstand ansehen</a></div>` : ''}
    </div>`;
  }
  let shown = null;
  function clearTimers() { timers.forEach(clearTimeout); timers = []; if (raf) cancelAnimationFrame(raf); raf = 0; }
  function textOut() { clearTimers(); shown = null; panel.classList.remove('in'); panel.classList.add('out'); }
  function setText(i, delay = 0) {
    if (shown === i) return; shown = i; clearTimers();
    panel.classList.remove('in'); panel.classList.add('out');
    timers.push(setTimeout(() => {
      panel.classList.remove('out'); panel.innerHTML = html(i); void panel.offsetWidth; panel.classList.add('in');
      const s = ST[i], stat = RM || !engine;
      const cnt = $('.rs-count', panel); if (cnt) { if (stat) cnt.textContent = '5.000'; else { const t0 = performance.now() + 400; const step = now => { const k = Math.max(0, Math.min(1, (now - t0) / 2800)), e = 1 - Math.pow(1 - k, 3); cnt.textContent = Math.round(e * 5000).toLocaleString('de-DE'); if (k < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); } }
      if (s.cards) $$('.rs-alert', panel).forEach((a, k) => { if (stat) a.classList.add('on'); else timers.push(setTimeout(() => a.classList.add('on'), s.cards[k].at * 1000)); });
      const tl = $('.rs-time', panel); if (tl) { if (stat) tl.classList.add('on'); else timers.push(setTimeout(() => tl.classList.add('on'), s.timeline * 1000)); }
    }, Math.max(260, delay)));
  }

  /* ---------- Ablauf ---------- */
  function setActive(i) { btns.forEach((b, j) => { if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); }
  function setHash(i) { try { history.replaceState(null, '', i < 0 ? location.pathname : '#station-' + ST[i].id); } catch (e) {} }
  let pauseT = 0, stopT = 0;
  function leaveHome() {
    const f = window.__qrsPulse && window.__qrsPulse.focus ? window.__qrsPulse.focus() : { x: .3, y: .55 };
    hero.style.setProperty('--fx', (f.x * 100).toFixed(1) + '%'); hero.style.setProperty('--fy', (f.y * 100).toFixed(1) + '%');
    clearTimeout(stopT); document.body.classList.add('reise-active');
    clearTimeout(pauseT); pauseT = setTimeout(() => { if (idx >= 0 && window.__qrsPulse && window.__qrsPulse.pause) window.__qrsPulse.pause(); }, 1300);
  }
  function backHome() {
    textOut(); document.body.classList.remove('reise-active');
    clearTimeout(pauseT); if (window.__qrsPulse && window.__qrsPulse.resume) window.__qrsPulse.resume();
    clearTimeout(stopT); stopT = setTimeout(() => { if (idx < 0 && engine) engine.stop(); }, 900);
  }
  function go(i, how = 'step') {
    i = Math.max(-1, Math.min(LAST, i)); if (i === idx) return;
    const prev = idx; idx = i; setActive(i); setHash(i);
    document.body.classList.toggle('reise-first', i === 0);
    stage.style.setProperty('--mood', MOODS[Math.max(0, i)]);
    if (i < 0) { backHome(); return; }
    if (prev < 0) {
      leaveHome();
      diving = i === 0 && how === 'step' && !RM;
      if (diving) setText(0, 2300); else setText(i, 500);
      if (!engine) { wantDive = diving; ensure(); return; }
      engine.start(); engine.goTo(i, { mode: diving ? 'dive' : 'cut' });
      return;
    }
    diving = false;
    if (!engine) { setText(i); return; }
    textOut(); engine.start(); engine.goTo(i, { mode: how === 'jump' ? 'jump' : 'warp' });
  }
  const step = d => go(idx + d, 'step');

  /* ---------- Eingabe: eine Geste = eine Fahrt ---------- */
  const mnOpen = () => { const m = document.getElementById('mnav'); return m && !m.hidden; };
  const blocked = e => mnOpen() || (e && e.target && e.target.closest && e.target.closest('input,textarea,select,.mnav'));
  let acc = 0, armed = true, lock = 0, lastW = 0, lastMag = 0;
  window.addEventListener('wheel', e => {
    if (e.ctrlKey || blocked(e)) return;
    e.preventDefault();
    const now = performance.now(), dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, mag = Math.abs(dy);
    const fresh = now - lastW > 200 || mag > lastMag * 1.6 + 4; lastW = now; lastMag = mag;
    if (!armed) { if (now > lock && fresh) { armed = true; acc = 0; } else return; }
    acc += dy; if (Math.abs(acc) < 30) return;
    const d = acc > 0 ? 1 : -1; acc = 0; armed = false; lock = now + 950;
    if (idx + d < -1 || idx + d > LAST) return; step(d);
  }, { passive: false });
  let ty = null, tx = 0;
  window.addEventListener('touchstart', e => { if (blocked(e) || e.touches.length > 1) { ty = null; return; } ty = e.touches[0].clientY; tx = e.touches[0].clientX; }, { passive: true });
  window.addEventListener('touchmove', e => { if (ty !== null && e.cancelable) e.preventDefault(); }, { passive: false });
  window.addEventListener('touchend', e => {
    if (ty === null) return; const t = e.changedTouches[0], dy = ty - t.clientY, dx = tx - t.clientX; ty = null;
    if (Math.abs(dy) < 42 || Math.abs(dy) < Math.abs(dx)) return;
    const now = performance.now(); if (now < lock - 350) return; lock = now + 950; step(dy > 0 ? 1 : -1);
  }, { passive: true });
  window.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || blocked(e)) return;
    const k = e.key, onCtl = e.target.closest && e.target.closest('a,button');
    if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !onCtl)) { e.preventDefault(); step(1); }
    else if (k === 'ArrowUp' || k === 'PageUp') { e.preventDefault(); step(-1); }
    else if (k === 'Home' && !onCtl) { e.preventDefault(); go(-1); }
    else if (k === 'End' && !onCtl) { e.preventDefault(); go(LAST, 'jump'); }
  });
  window.addEventListener('resize', () => { if (engine) engine.resize(); });
  rail.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-home')) { go(-1); return; } if (b.hasAttribute('data-skip')) { go(LAST, 'jump'); return; } go(+b.dataset.i, 'jump'); });
  const startLink = $('.reise-start'); if (startLink) startLink.addEventListener('click', e => { e.preventDefault(); ensure(); go(0, 'step'); });

  /* ---------- 3D laden ---------- */
  function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
  if (RM || !webglOK()) sec.classList.add('reise-static');
  function ensure() {
    if (engine || loading || sec.classList.contains('reise-static')) return; loading = true;
    import('/assets/reise-3d.js').then(m => {
      engine = m.createReise(canvas, { onFade: f => { veil.style.opacity = f.toFixed(3); }, onStation: k => { if (k === idx) setText(k, diving && k === 0 ? 2300 : 0); diving = false; } });
      engine.resize(); sec.classList.add('reise-ready');
      if (idx >= 0) { engine.start(); engine.goTo(idx, { mode: wantDive ? 'dive' : 'cut' }); }
    }).catch(() => sec.classList.add('reise-static'));
  }
  const kick = () => { ensure(); ['wheel', 'touchstart', 'keydown', 'pointermove'].forEach(ev => window.removeEventListener(ev, kick)); };
  ['wheel', 'touchstart', 'keydown', 'pointermove'].forEach(ev => window.addEventListener(ev, kick, { passive: true }));
  setTimeout(() => (window.requestIdleCallback || (f => setTimeout(f, 1)))(ensure), 2500);
  document.addEventListener('visibilitychange', () => { if (!engine) return; if (document.hidden) engine.stop(); else if (idx >= 0) engine.start(); });
  // Direktlink, z. B. /reise-vorschau#station-leitstand
  const fromHash = () => { const h = location.hash.replace('#station-', ''); return ST.findIndex(s => s.id === h); };
  const di = fromHash(); if (di >= 0) setTimeout(() => go(di, 'jump'), 60);
  window.addEventListener('hashchange', () => { const k = fromHash(); if (k >= 0) go(k, 'jump'); });
}
