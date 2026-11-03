/* QRS.AI – 3D-Reise (Vorschau): Stationsmodell.
   Ein Wisch = nächste Station (CSS-Scroll-Snap, kein Abschnitt schiebt sich ins Bild).
   Die Bühne steht fest, Bild und Text blenden über; die Animationen laufen von selbst.
   Die 3D-Technik (/assets/reise-3d.js) lädt erst, wenn jemand die Reise beginnt. */
const ST = [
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
const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const sec = $('#reise'), slotsBox = $('#reise-steps'), stage = $('.reise-stage'), canvas = $('#reise-cv');
if (sec) init();

function init() {
  document.documentElement.classList.add('reise-snap');
  slotsBox.innerHTML = ST.map((s, i) => `<div class="rs-slot" id="station-${s.id}" data-i="${i}"></div>`).join('');
  const slots = $$('.rs-slot', slotsBox);
  // Textfeld (fest, blendet über)
  const panel = document.createElement('div'); panel.className = 'rs-panel'; panel.setAttribute('aria-live', 'polite'); document.body.appendChild(panel);
  const fadeEl = document.createElement('div'); fadeEl.className = 'reise-fade'; stage.appendChild(fadeEl);
  // Stationsleiste
  const rail = document.createElement('nav'); rail.className = 'reise-rail'; rail.setAttribute('aria-label', 'Stationen der Reise');
  rail.innerHTML = `<ol><li><button type="button" data-home aria-label="Zurück zur Startseite"><span class="rr-n"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 12l5-5 5 5"/></svg></span><span class="rr-t">Start</span></button></li>${ST.map((s, i) => `<li><button type="button" data-i="${i}" aria-label="Station ${s.n}: ${s.title}"><span class="rr-n">${s.n}</span><span class="rr-t">${s.title}</span></button></li>`).join('')}</ol>
    <button type="button" class="rr-skip" data-skip><span class="rr-long">Reise </span>überspringen</button>`;
  document.body.appendChild(rail);
  const btns = $$('button[data-i]', rail);

  let idx = -1, engine = null, loading = false, wantStart = false, timers = [], raf = 0;
  function html(i) {
    if (i === -1) return `<div class="rs-card"><span class="rs-n">Einstieg</span><h2>Hinein in den Strom</h2></div>`;
    const s = ST[i];
    return `<div class="rs-card">
      <span class="rs-n">${s.n}</span><h2>${s.title}</h2><p class="rs-line">${s.line}</p>${s.sub ? `<p class="rs-sub">${s.sub}</p>` : ''}
      ${s.cards ? `<div class="rs-alerts">${s.cards.map(c => `<div class="rs-alert rs-${c.lv}"><i></i><div><strong>${c.dev}</strong><span>${c.msg}</span></div></div>`).join('')}</div>` : ''}
      ${s.timeline ? `<ol class="rs-time"><li><b>Vergangenheit</b><span>aufgezeichnet</span></li><li class="now"><b>Gegenwart</b><span>live</span></li><li><b>Zukunft</b><span>vorhergesagt</span></li></ol>` : ''}
      ${s.final ? `<p class="rs-claim">Make your grid smart<i class="rs-dot" aria-hidden="true"></i></p><div class="cta-row"><a class="btn" href="/kontakt#anfrage">Beratungstermin vereinbaren</a><a class="btn ghost" href="/leitstand">Leitstand ansehen</a></div>` : ''}
    </div>`;
  }
  let shown = null;
  function setText(i) {
    if (shown === i) return; shown = i; timers.forEach(clearTimeout); timers = []; if (raf) cancelAnimationFrame(raf);
    panel.classList.remove('in');
    timers.push(setTimeout(() => {
      panel.innerHTML = html(i); panel.classList.add('in');
      if (i < 0) return; const s = ST[i], stat = RM || !engine;
      const cnt = $('.rs-count', panel); if (cnt) { if (stat) cnt.textContent = '5.000'; else { const t0 = performance.now(); const step = now => { const k = Math.min(1, (now - t0) / 2800), e = 1 - Math.pow(1 - k, 3); cnt.textContent = Math.round(e * 5000).toLocaleString('de-DE'); if (k < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); } }
      if (s.cards) $$('.rs-alert', panel).forEach((a, k) => { if (stat) a.classList.add('on'); else timers.push(setTimeout(() => a.classList.add('on'), s.cards[k].at * 1000)); });
      const tl = $('.rs-time', panel); if (tl) { if (stat) tl.classList.add('on'); else timers.push(setTimeout(() => tl.classList.add('on'), s.timeline * 1000)); }
    }, 220));
  }
  function setActive(i) { btns.forEach((b, j) => { if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); }
  function tops() { const t = sec.offsetTop; return slots.map(s => s.offsetTop + t); }
  function current() {
    const y = window.scrollY, T = tops(), heroH = T[0];
    if (y < heroH * .5) return -1;
    let best = 0, d = Infinity; T.forEach((t, i) => { const dd = Math.abs(y - t); if (dd < d) { d = dd; best = i; } }); return best;
  }
  function apply(i, { jump = false } = {}) {
    const prev = idx; idx = i; setActive(i);
    document.body.classList.toggle('reise-active', i >= 0);
    stage.style.setProperty('--mood', ['#070a1f', '#041519', '#0a0822', '#050f20', '#120c16', '#03130f', '#0b0820'][Math.max(0, i)]);
    if (i < 0) { panel.classList.remove('in'); shown = null; if (engine) setTimeout(() => { if (idx < 0) engine.stop(); }, 600); return; }
    // Intro (in die Pulsader gezogen) nur beim ersten Einstieg pro Besuch – danach direkt zur Station
    let first = true; try { first = !sessionStorage.getItem('qrsIntro'); } catch (e) {}
    const intro = prev === -1 && i === 0 && !jump && first; if (intro) { try { sessionStorage.setItem('qrsIntro', '1'); } catch (e) {} }
    if (!engine) { setText(i); ensure(); wantStart = intro; return; }
    engine.start();
    if (intro) engine.goTo(0, { fromStart: true }); else engine.goTo(i);
  }
  let ticking = false;
  function onScroll() { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; const i = current(); if (i !== idx) apply(i); }); }
  window.addEventListener('scroll', onScroll, { passive: true });
  // Mausrad / Touchpad: eine Geste = genau eine Station weiter (kein Weiterrollen durch Nachlauf)
  let wheelAcc = 0, wheelLock = 0, wheelIdle = 0;
  window.addEventListener('wheel', e => {
    if (e.ctrlKey || mnOpen()) return;
    const i = current(); if (i < 0 && e.deltaY < 0) return; // auf der Startseite nach oben: normal
    e.preventDefault();
    const now = performance.now(); clearTimeout(wheelIdle); wheelIdle = setTimeout(() => { wheelAcc = 0; }, 180);
    if (now < wheelLock) return;
    wheelAcc += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    if (Math.abs(wheelAcc) < 30) return;
    const dir = wheelAcc > 0 ? 1 : -1; wheelAcc = 0; wheelLock = now + 850;
    const target = Math.max(-1, Math.min(ST.length - 1, i + dir)); if (target === i) return;
    const T = tops(); window.scrollTo({ top: target < 0 ? 0 : T[target], behavior: RM ? 'auto' : 'smooth' });
  }, { passive: false });
  const mnOpen = () => { const m = document.getElementById('mnav'); return m && !m.hidden; };
  window.addEventListener('resize', () => { if (engine) engine.resize(); onScroll(); });

  function goSlot(i) { const T = tops(); window.scrollTo({ top: i < 0 ? 0 : T[i], behavior: 'auto' }); const now = current(); if (now !== idx) apply(now, { jump: true }); }
  rail.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-home')) { goSlot(-1); return; } if (b.hasAttribute('data-skip')) { goSlot(ST.length - 1); return; } goSlot(+b.dataset.i); });
  const startLink = $('.reise-start'); if (startLink) startLink.addEventListener('click', e => { e.preventDefault(); ensure(); window.scrollTo({ top: tops()[0], behavior: RM ? 'auto' : 'smooth' }); });

  function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
  if (RM || !webglOK()) sec.classList.add('reise-static');
  function ensure() {
    if (engine || loading || sec.classList.contains('reise-static')) return; loading = true;
    import('/assets/reise-3d.js').then(m => {
      engine = m.createReise(canvas, { onFade: f => { fadeEl.style.opacity = f.toFixed(3); }, onStation: k => setText(k) });
      engine.resize(); sec.classList.add('reise-ready');
      if (idx >= 0) { engine.start(); if (wantStart) engine.goTo(0, { fromStart: true }); else engine.goTo(idx); }
    }).catch(() => sec.classList.add('reise-static'));
  }
  // Laden, sobald jemand zu scrollen beginnt (oder nach einer Ruhepause)
  const kick = () => { ensure(); ['wheel', 'touchstart', 'keydown', 'scroll'].forEach(ev => window.removeEventListener(ev, kick)); };
  ['wheel', 'touchstart', 'keydown', 'scroll'].forEach(ev => window.addEventListener(ev, kick, { passive: true, once: true }));
  setTimeout(() => (window.requestIdleCallback || (f => setTimeout(f, 1)))(ensure), 4500);
  document.addEventListener('visibilitychange', () => { if (!engine) return; if (document.hidden) engine.stop(); else if (idx >= 0) engine.start(); });
  // Direktlink, z. B. /reise-vorschau#station-leitstand
  const h = location.hash.replace('#station-', ''); const di = ST.findIndex(s => s.id === h); if (di >= 0) setTimeout(() => goSlot(di), 60);
  onScroll();
}
