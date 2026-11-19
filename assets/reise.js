/* Q.R.S AI – Startseite als 3D-Erlebnis: ein einziges Erlebnis statt Seiten.
   Die Seite selbst scrollt nicht. Startseite: drei 3D-Stromkabel (gleiche 3D-Szene wie die Reise).
   Erster Wisch: man wird in ein Kabelende gezogen und springt in Lichtgeschwindigkeit zur Einleitung.
   Danach: ein Wisch = ruhige Überleitung zur nächsten Station. Die Leiste rechts springt direkt.
   Ohne WebGL oder bei „Bewegung reduzieren“: 2D-Puls auf der Startseite, Stationen als Text. */
const ST = [
  { id: 'einleitung', n: '00', rail: 'Einleitung', long: true, center: true, title: 'Die Betrachtung des ganzheitlichen Systems', line: 'Wozu ein intelligentes Stromnetz?', sub: [
    'Es hat sich in den letzten 30 Jahren sehr viel verändert. Mittlerweile sind elektronische Geräte im Haushalt wie Radio, Fernseher und Kaffeeautomat intelligenter als die Stromverteilung. Ein noch besseres Beispiel sind moderne Kraftfahrzeuge, die uns jegliche Information zum Fahrzeugstatus und Wartungsintervall übermitteln.',
    'Das Stromnetz unterliegt zunehmend den Rückwirkungen von nichtlinearen Verbrauchern und Leistungselektronik. Das hat die Potenz von Störemissionen deutlich angehoben und wirkt sich negativ auf das gesamte Anlagenspektrum aus.'] },
  { id: 'unsichtbar', n: '01', long: true, title: 'Unsichtbar', line: 'All dies geschieht in der abstrakten, unsichtbaren elektrischen Energetik, in einer für uns verborgenen Dimension.', sub: [
    'Wir sehen nur das Endresultat der Kräfte, die zu kostenintensiven Produktionsausfällen und Zerstörung führen. Ein Gutachter, Analytiker oder EMV-Experte soll es diagnostizieren und Lösungen ausarbeiten. Bei jedem Installationsausbau und jeder Neuanschaffung von Produktionsanlagen.',
    'Nachhaltigkeit und Kosteneinsparung sehen anders aus.'] },
  { id: 'quelle', n: '02', title: 'Die Quelle', line: 'Ab der Energiequelle hört Q.R.S AI mit.', sub: 'Sensoren legen sich an die Leitungen und erfassen, was ins Netz fließt.' },
  { id: 'nervensystem', n: '03', long: true, title: 'Zentralnervensystem', line: 'Die AI-Software ist das Gehirn, das wie bei uns Menschen nur wichtige Informationen ins Bewusstsein weitergibt.', sub: [
    'Im Unterbewusstsein werden bis zu <b class="rs-count">0</b> Messdaten erfasst und aufgezeichnet. Bei Bedarf lassen sie sich abrufen, zur Beweisführung oder zur Rekonstruktion von z. B. Schadensfällen, um eventuelle Korrelationen zu überprüfen.',
    'Q.R.S AI ist eine Nachbildung des Zentralnervensystems und neuronaler Vernetzung.'] },
  { id: 'footprint', n: '04', title: 'Footprint', line: 'Jede Anlage, jede Maschine und jedes Gerät hat eigene elektrische Konsumeigenschaften. Diese werden von Q.R.S AI als Fußabdruck gespeichert.', sub: 'Brechen Messdaten aus und wird der Fußabdruck überschritten, wird der Q.R.S AI-Administrator darüber informiert.' },
  { id: 'erkennen', n: '05', long: true, rail: 'Betriebssicherheit', title: 'Betriebssicherheit und Stabilität', line: 'Lückenlose Sicherheitsdokumentation und vorbeugende Wartung.', sub: 'Protokollierte Beweisführung, gesetzlich anerkannt.', zeit: [
    ['Vergangenheit', 'Wichtiges Instrument für Gutachter, Sachverständige von Versicherern und Betriebsingenieure, um Gegenmaßnahmen einzuleiten oder den Verursacher zu verorten.'],
    ['Gegenwart', 'Die Footprint-Technologie stellt die Gegenwart dar und reagiert auf Messwerte außerhalb des Normbereichs mit Vorwarnungen und Alarmmeldungen.'],
    ['Zukunft', 'Die Footprint-Technologie optimiert Ihre betriebsüblichen Wartungsintervalle und schützt Sie vor Totalausfällen.']] },
  { id: 'leitstand', n: '06', title: 'Der Leitstand', line: 'Ihre individuelle Anlagentopographie wird ins Q.R.S AI übernommen.', sub: 'Läuft auf Großbildschirm, Desktop und mobilem Endgerät.', tabs: true },
  { id: 'ueberall', n: '07', rail: 'The World of Q.R.S AI', title: 'THE WORLD OF Q.R.S AI', line: 'Klicken Sie auf einen Einsatzort.', sites: true, final: true }
];
const LAST = ST.length - 1;
const VIEWS = [
  ['Vergangenheit', 'aufgezeichnet', 'Jeder Messwert ist aufgezeichnet. Spulen Sie zurück und sehen Sie, was vor einem Ausfall passiert ist.'],
  ['Gegenwart', 'live', 'Die ganze Anlage live als Ampel, von der Einspeisung bis zum Endverteiler.'],
  ['Zukunft', 'vorhergesagt', 'Q.R.S AI sagt voraus, welche Geräte bald Wartung brauchen, und schlägt einen Termin vor.']];
const SITES = [
  ['Baustellen', 'Wechselnde Verbraucher, raue Bedingungen und provisorische Verteiler. Q.R.S AI erkennt Überlast und Fehlerströme, bevor Kran, Container oder Werkzeug ausfallen. Auch Vandalismus und Diebstahl werden erkannt: Wird ein Kabel durchtrennt oder ein Gerät abgeklemmt, meldet Q.R.S AI das sofort.'],
  ['Rechenzentren', 'Hohe Dauerlast rund um die Uhr. Q.R.S AI meldet früh, wenn Server-Netzteile, USV oder Kühlung auffällig werden, ganz ohne Abschaltung für Prüfungen.'],
  ['Industrieanlagen', 'Produktion, Antriebe und Steuerungen hängen an einer stabilen Versorgung. Q.R.S AI erkennt Verschleiß und Netzrückwirkungen, bevor die Linie stillsteht.'],
  ['Sicherheit und Verteidigung', 'Schutz gegen hybride Kriegsführung und Erhalt der Einsatzfähigkeit, auch unter schwierigen Bedingungen. Q.R.S AI überwacht Stromerzeuger und Feldnetze lückenlos, meldet Sabotage und Manipulation sofort an das Combat Center und dokumentiert jeden Vorfall.'],
  ['Events & Festivals', 'Temporäre Netze, schnell aufgebaut und ab der ersten Minute voll belastet. Q.R.S AI behält jede Bühne und jeden Verteiler im Blick.'],
  ['Offshore', 'Eines der größten und komplexesten Systeme: Q.R.S AI stellt einen nie dagewesenen Überblick her. An abgelegenen Standorten, an denen niemand mal eben nachsehen kann, meldet Q.R.S AI Auffälligkeiten an Land, bevor jemand ausfliegen muss.'],
  ['Messen', 'Genaue Energieabrechnung pro Stand statt Pauschalen und Sicherheit für alle Aussteller, vom Aufbau bis zum Abbau.'],
  ['Maritime Systeme', 'Kreuzfahrtschiff, Containerschiff oder Flugzeugträger: Jedes Schiff ist ein schwimmendes Kraftwerk. Q.R.S AI überwacht Bordnetz, Antriebe und Landstrom im Hafen.'],
  ['Film- und TV-Studios', 'Studios im 24/7-Betrieb, die sich für Prüfungen nicht abschalten lassen. Q.R.S AI schützt Licht, Kameras und Sendetechnik, auch während der Live-Sendung.']];
// Ansprechpartnerin für Anfragen (Station 07, gleiche Angaben wie auf /kontakt)
const KONTAKT = `<div class="rs-kontakt"><span class="rs-k-h">Ihre Ansprechpartnerin</span><strong>Ursula Hotz</strong><span class="rs-k-f">Vibrations German Electronic Solutions &amp; Academy</span><span class="rs-k-l"><a href="tel:+498990900614">+49 89 90 90 06 14</a><a href="mailto:academy@vibrations-academy.com">academy@vibrations-academy.com</a></span></div>`;
const MOODS = ['#050d1a', '#070a1f', '#041519', '#0a0822', '#050f20', '#120c16', '#03130f', '#0b0820'];
const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const sec = $('#reise'), stage = $('.reise-stage'), canvas = $('#reise-cv'), hero = $('#view-start');
const EX = [
  { dev: 'Pumpe 3', msg: 'Hochfrequente Oberschwingungen detektiert: Das Lager nutzt sich ab. Austausch in den nächsten Wochen einplanen.', lv: 'warn' },
  { dev: 'Server-Netzteil im IT-Raum', msg: 'Ein Kondensator altert. Beim nächsten Wartungstermin tauschen.', lv: 'warn' },
  { dev: 'Kantine, Spülmaschine', msg: 'Zieht deutlich mehr Strom als sonst. Heizstab prüfen lassen.', lv: 'warn' },
  { dev: 'Hallenbeleuchtung', msg: 'Ein LED-Treiber setzt kurz aus. Treiber tauschen, die Leuchten sind in Ordnung.', lv: 'warn' }
];
if (sec) init();

function init() {
  document.documentElement.classList.add('reise-lock');
  const panel = document.createElement('div'); panel.className = 'rs-panel'; panel.setAttribute('aria-live', 'polite'); document.body.appendChild(panel);
  const veil = document.createElement('div'); veil.className = 'reise-fade'; stage.appendChild(veil);
  const rail = document.createElement('nav'); rail.className = 'reise-rail'; rail.setAttribute('aria-label', 'Stationen der Reise');
  rail.innerHTML = `<ol><li><button type="button" data-home aria-label="Zurück zur Startseite"><span class="rr-n"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 12l5-5 5 5"/></svg></span><span class="rr-t">Start</span></button></li>${ST.map((s, i) => `<li><button type="button" data-i="${i}" aria-label="${+s.n}: ${s.rail || s.title}"><span class="rr-n">${+s.n}</span><span class="rr-t">${s.rail || s.title}</span></button></li>`).join('')}</ol>
    <button type="button" class="rr-skip" data-skip>${window.QRS_I18N && QRS_I18N.skip ? QRS_I18N.skip : '<span class="rr-long">Reise </span>überspringen'}</button>`;
  document.body.appendChild(rail);
  const btns = $$('button[data-i]', rail);
  const hint = document.createElement('p'); hint.className = 'reise-hint'; hint.innerHTML = '<span>Wischen oder scrollen: weiter zur nächsten Station</span>'; document.body.appendChild(hint);

  let idx = -1, view = 1, site = -1, engine = null, loading = false, timers = [], raf = 0, diving = false;
  // 3D-Startseite: die Kabel kommen aus derselben 3D-Szene wie die Reise (eine durchgehende Kamerafahrt)
  function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
  const use3d = !RM && webglOK();
  const P2 = () => window.__qrsPulse || {};
  if (use3d) { document.documentElement.classList.add('hero3d'); if (P2().pause) P2().pause(); } else sec.classList.add('reise-static');
  // Beispielkarte auf der Startseite (steht still, damit man sie lesen kann)
  const card = $('#fcard'), exN = { i: 0 };
  function cardShow(x, y) {
    if (!card || idx >= 0) return; const e = EX[exN.i++ % EX.length];
    $('.fc-dot', card).style.background = e.lv === 'alarm' ? 'var(--alarm)' : 'var(--warn)'; $('.fc-dev', card).textContent = e.dev; $('.fc-msg', card).textContent = e.msg;
    const r = hero.getBoundingClientRect(), cw = card.offsetWidth || 300, ch = card.offsetHeight || 90, hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 64;
    const L = Math.max(12, Math.min(r.width - cw - 12, x + 22)), T = Math.max(hh + 8, Math.min(r.height * .66 - ch, y - ch - 22));
    card.style.transform = `translate(${Math.round(L)}px,${Math.round(T)}px)`; card.classList.add('on');
  }
  const cardHide = () => { if (card) card.classList.remove('on'); };

  /* ---------- Text ---------- */
  function html(i) {
    const s = ST[i];
    const subs = s.sub ? [].concat(s.sub).map(t => `<p class="rs-sub">${t}</p>`).join('') : '';
    return `<div class="rs-card${s.long ? ' rs-long' : ''}">
      <span class="rs-n">${+s.n}</span><h2>${s.title}</h2><p class="rs-line">${s.line}</p>${subs}
      ${s.cards ? `<div class="rs-alerts">${s.cards.map(c => `<div class="rs-alert rs-${c.lv}"><i></i><div><strong>${c.dev}</strong><span>${c.msg}</span></div></div>`).join('')}</div>` : ''}
      ${s.zeit ? `<ol class="rs-zeit">${s.zeit.map(([h, t]) => `<li><b>${h}</b><span>${t}</span></li>`).join('')}</ol>` : ''}
      ${s.tabs ? `<div class="rs-view"><p class="rs-view-h">Visuelle Darstellung von</p><div class="rs-tabs" role="tablist" aria-label="Visuelle Darstellung von">${VIEWS.map(([h, k], j) => `<button type="button" role="tab" id="rs-tab-${j}" aria-controls="rs-tabp" aria-selected="${j === view}" tabindex="${j === view ? 0 : -1}" data-v="${j}"><b>${h}</b><span>${k}</span></button>`).join('')}</div><p class="rs-tabp" id="rs-tabp" role="tabpanel" aria-labelledby="rs-tab-${view}">${VIEWS[view][2]}</p><a class="btn ghost small" href="/leitstand">Simulation zum Durchklicken</a></div>` : ''}
      ${s.sites ? `<div class="rs-sites" role="group" aria-label="Einsatzorte">${SITES.map(([n], j) => `<button type="button" data-site="${j}" aria-pressed="false">${n}</button>`).join('')}</div><div class="rs-info" hidden><div><strong></strong><p></p></div><button type="button" class="rs-x" aria-label="Schließen"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button></div>` : ''}
      ${s.final ? `<p class="rs-claim">Make your grid smart<i class="rs-dot" aria-hidden="true"></i></p><div class="cta-row"><a class="btn" href="/kontakt#anfrage">Beratungstermin vereinbaren</a><a class="btn ghost" href="/leitstand">Leitstand ansehen</a></div>${KONTAKT}` : ''}
    </div>`;
  }
  let shown = null;
  function clearTimers() { timers.forEach(clearTimeout); timers = []; if (raf) cancelAnimationFrame(raf); raf = 0; }
  function textOut() { clearTimers(); shown = null; panel.classList.remove('in'); panel.classList.add('out'); }
  function setText(i, delay = 0) {
    if (shown === i) return; shown = i; clearTimers();
    panel.classList.remove('in'); panel.classList.add('out');
    timers.push(setTimeout(() => {
      panel.classList.remove('out'); panel.classList.toggle('rs-mid', !!ST[i].center); panel.innerHTML = html(i); void panel.offsetWidth; panel.classList.add('in');
      const s = ST[i], stat = RM || !engine;
      const cnt = $('.rs-count', panel); if (cnt) { if (stat) cnt.textContent = '16.000'; else { const t0 = performance.now() + 400; const step = now => { const k = Math.max(0, Math.min(1, (now - t0) / 2800)), e = 1 - Math.pow(1 - k, 3); cnt.textContent = Math.round(e * 16000).toLocaleString('de-DE'); if (k < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); } }
      if (s.cards) $$('.rs-alert', panel).forEach((a, k) => { if (stat) a.classList.add('on'); else timers.push(setTimeout(() => a.classList.add('on'), s.cards[k].at * 1000)); });
      $$('.rs-zeit li', panel).forEach((li, k) => { if (stat) li.classList.add('on'); else timers.push(setTimeout(() => li.classList.add('on'), 700 + k * 900)); });
    }, Math.max(260, delay)));
  }

  /* ---------- Reiter (06) und Einsatzorte (07) ---------- */
  function setView(v, focus) {
    view = v; if (engine && engine.view) engine.view(v);
    $$('.rs-tabs [role=tab]', panel).forEach((b, j) => { const on = j === v; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    const p = $('.rs-tabp', panel); if (p) { p.textContent = VIEWS[v][2]; p.setAttribute('aria-labelledby', 'rs-tab-' + v); }
  }
  function setSite(i) {
    site = i; if (engine && engine.focus) engine.focus(i);
    $$('[data-site]', panel).forEach((b, j) => b.setAttribute('aria-pressed', j === i));
    const box = $('.rs-info', panel), card = $('.rs-card', panel); if (!box) return;
    if (i < 0) { box.hidden = true; if (card) card.classList.remove('rs-open'); return; }
    $('strong', box).textContent = SITES[i][0]; $('p', box).textContent = SITES[i][1]; box.hidden = false; if (card) card.classList.add('rs-open');
  }
  panel.addEventListener('click', e => {
    const t = e.target.closest('[data-v]'); if (t) { setView(+t.dataset.v); return; }
    const b = e.target.closest('[data-site]'); if (b) { const j = +b.dataset.site; setSite(j === site ? -1 : j); return; }
    if (e.target.closest('.rs-x')) setSite(-1);
  });
  panel.addEventListener('keydown', e => {
    const t = e.target.closest('[role=tab]'); if (!t) return;
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
    e.preventDefault(); e.stopPropagation(); setView((view + d + VIEWS.length) % VIEWS.length, true);
  });
  // Klick auf einen Einsatzort in der 3D-Szene (Station 07); Mauszeiger wird zur Hand
  const onUi = e => e.target && e.target.closest && e.target.closest('a,button,input,textarea,select,.mnav,.rs-panel,.reise-rail,.top,.lang-menu');
  window.addEventListener('click', e => { if (idx === 6 && engine && engine.pickScreen && !onUi(e) && engine.pickScreen(e.clientX, e.clientY)) { location.href = '/leitstand'; return; } if (idx !== LAST || !engine || !engine.pick || onUi(e)) return; const j = engine.pick(e.clientX, e.clientY); if (j >= 0) setSite(j === site ? -1 : j); else if (site >= 0) setSite(-1); });
  window.addEventListener('pointermove', e => { if (!engine || e.pointerType !== 'mouse' || onUi(e)) { if (document.body.style.cursor) document.body.style.cursor = ''; return; }
    const hit = idx === LAST && engine.pick ? engine.pick(e.clientX, e.clientY) >= 0 : idx === 6 && engine.pickScreen ? engine.pickScreen(e.clientX, e.clientY) : false; document.body.style.cursor = hit ? 'pointer' : ''; }, { passive: true });

  /* ---------- Ablauf ---------- */
  function setActive(i) { btns.forEach((b, j) => { if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); }
  // Adresszeile bleibt immer sauber (keine Station im Link) – Neuladen startet so immer auf der Startseite
  function setHash() { try { if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
  function leaveHome() { cardHide(); document.body.classList.add('reise-active'); }
  function backHome() { textOut(); document.body.classList.remove('reise-active', 'reise-diving'); if (engine) { engine.start(); engine.goTo(-1, { mode: 'cut' }); } }
  function go(i, how = 'step') {
    i = Math.max(-1, Math.min(LAST, i)); if (i === idx) return;
    const prev = idx; idx = i; setActive(i); setHash(i); site = -1; document.body.style.cursor = ''; if (engine && engine.focus) engine.focus(-1);
    document.body.classList.toggle('reise-first', i === 0);
    stage.style.setProperty('--mood', MOODS[Math.max(0, i)]);
    if (i < 0) { backHome(); return; }
    if (prev < 0) {
      leaveHome();
      diving = i === 0 && how === 'step' && !!engine;
      if (diving) { textOut(); document.body.classList.add('reise-diving'); } else setText(i, 500);
      if (!engine) return;
      engine.start(); engine.goTo(i, { mode: diving ? 'dive' : 'cut' });
      return;
    }
    diving = false;
    if (!engine) { setText(i); return; }
    textOut(); engine.start(); engine.goTo(i, { mode: how === 'jump' ? 'jump' : 'glide' });
  }
  const step = d => go(idx + d, 'step');

  /* ---------- Eingabe: eine Geste = eine Fahrt ---------- */
  const mnOpen = () => { const m = document.getElementById('mnav'); return m && !m.hidden; };
  // offenes Menü oder Sprachauswahl: Scrollen/Wischen gehört der Liste, nicht der Reise
  const langOpen = () => !!document.querySelector('.lang.open');
  const blocked = e => mnOpen() || langOpen() || (e && e.target && e.target.closest && e.target.closest('input,textarea,select,.mnav,.lang-menu,.rs-tabs'));
  let acc = 0, armed = true, lock = 0, lastW = 0, lastMag = 0;
  window.addEventListener('wheel', e => {
    if (e.ctrlKey || blocked(e)) return;
    e.preventDefault();
    const now = performance.now(), dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, mag = Math.abs(dy);
    const fresh = now - lastW > 200 || mag > lastMag * 1.6 + 4; lastW = now; lastMag = mag;
    if (!armed) { if (now > lock && fresh) { armed = true; acc = 0; } else return; }
    acc += dy; if (Math.abs(acc) < 30) return;
    const d = acc > 0 ? 1 : -1; acc = 0; armed = false; lock = now + (idx === -1 && d > 0 ? 3300 : 950);
    if (idx + d < -1 || idx + d > LAST) return; step(d);
  }, { passive: false });
  let ty = null, tx = 0;
  window.addEventListener('touchstart', e => { if (blocked(e) || e.touches.length > 1) { ty = null; return; } ty = e.touches[0].clientY; tx = e.touches[0].clientX; }, { passive: true });
  window.addEventListener('touchmove', e => { if (ty !== null && e.cancelable) e.preventDefault(); }, { passive: false });
  window.addEventListener('touchend', e => {
    if (ty === null) return; const t = e.changedTouches[0], dy = ty - t.clientY, dx = tx - t.clientX; ty = null;
    if (Math.abs(dy) < 42 || Math.abs(dy) < Math.abs(dx)) return;
    const now = performance.now(); if (now < lock - 350) return; lock = now + (idx === -1 && dy > 0 ? 3300 : 950); step(dy > 0 ? 1 : -1);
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
  // Logo: auf der Startseite ohne Neuladen zurück zu den Kabeln
  const brand = $('.top .brand'); if (brand) brand.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(-1); });
  const startLink = $('.reise-start'); if (startLink) startLink.addEventListener('click', e => { e.preventDefault(); lock = performance.now() + 3300; go(0, 'step'); });

  /* ---------- 3D laden (sofort: die Startseite ist schon 3D) ---------- */
  function fallback2d() { document.documentElement.classList.remove('hero3d'); sec.classList.add('reise-static'); if (P2().resume) P2().resume(); }
  function ensure() {
    if (engine || loading || !use3d) return; loading = true;
    import('/assets/reise-3d.js').then(m => {
      engine = m.createReise(canvas, {
        onFade: f => { veil.style.opacity = f.toFixed(3); },
        onStation: k => { if (k >= 0 && k === idx) setText(k, diving && k === 0 ? 450 : 0); diving = false; document.body.classList.remove('reise-diving'); },
        onHome: e => { if (e.on) cardShow(e.x, e.y); else cardHide(); }
      });
      engine.resize(); engine.start(); engine.goTo(idx, { mode: idx >= 0 ? 'cut' : 'init' }); if (engine.view) engine.view(view); sec.classList.add('reise-ready');
    }).catch(fallback2d);
  }
  ensure();
  document.addEventListener('visibilitychange', () => { if (!engine) return; if (document.hidden) engine.stop(); else engine.start(); });
  // Die Seite startet immer auf der Startseite, auch wenn im Link noch eine Station steht (z. B. /#station-leitstand)
  const fromHash = () => { const h = location.hash.replace('#station-', ''); return ST.findIndex(s => s.id === h); };
  setHash();
  window.addEventListener('hashchange', () => { const k = fromHash(); if (k >= 0) go(k, 'jump'); });
}
