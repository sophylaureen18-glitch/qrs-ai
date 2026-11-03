/* QRS.AI – 3D-Reise (Vorschau): Texte, Stationsleiste, Scroll-Fortschritt.
   Die 3D-Technik (/assets/reise-3d.js) wird erst geladen, wenn jemand die Reise wirklich beginnt. */
const STEPS = [
  { id: 'einstieg', n: '', title: 'Hinein in den Strom', line: 'Die drei Stromphasen werden zu einem Kabel. Scrollen Sie weiter, wir schauen hinein.', len: 1.4 },
  { id: 'unsichtbar', n: '01', title: 'Unsichtbar', line: 'Heute sieht man erst das Ergebnis: den Ausfall.', sub: 'Störungen im Stromnetz bleiben verborgen, bis eine Maschine stockt oder ein Bereich dunkel wird.' },
  { id: 'quelle', n: '02', title: 'Die Quelle', line: 'Ab der Energiequelle hört QRS.AI mit.', sub: 'Sensoren an Trafo und Generatoren erfassen, was ins Netz fließt.' },
  { id: 'nerven', n: '03', title: 'Das Nervensystem', line: 'Bis zu <b class="rs-count">0</b> Messwerte, wie ein Nervensystem für Ihren Strom.', sub: 'Von der Hauptverteilung bis zum einzelnen Stromkreis.' },
  { id: 'footprint', n: '04', title: 'Footprint', line: 'QRS.AI lernt, wie Ihre Anlage im gesunden Zustand aussieht.', sub: 'Jedes Gerät hat seine eigene elektrische Signatur.' },
  { id: 'erkennen', n: '05', title: 'Erkennen', line: 'Probleme erkennen, bevor sie teuer werden.', cards: [
    { lv: 'warn', dev: 'Pumpe 3', msg: 'Das Lager nutzt sich ab. Austausch einplanen.' },
    { lv: 'alarm', dev: 'Ladesäule 2', msg: 'Fehlerstrom erkannt. Nur dieser Ladepunkt ist abgeschaltet, alles andere läuft weiter.' }] },
  { id: 'leitstand', n: '06', title: 'Der Leitstand', line: 'Ein Blick genügt: Grün, Gelb, Rot.', timeline: true },
  { id: 'ueberall', n: '07', title: 'Überall einsetzbar', line: 'Vom Festival bis zur Bohrinsel.', final: true, len: 1.4 }
];
const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const sec = $('#reise'), stepsBox = $('#reise-steps'), stage = $('.reise-stage'), canvas = $('#reise-cv');
if (sec) init();

function init() {
  document.documentElement.classList.add('reise-snap');
  // Texte
  stepsBox.innerHTML = STEPS.map((s, i) => `
    <article class="rs-step${s.final ? ' rs-final' : ''}" id="station-${s.id}" data-i="${i}" style="--len:${s.len || 1}">
      <div class="rs-card">
        ${s.n ? `<span class="rs-n">${s.n}</span>` : '<span class="rs-n">Einstieg</span>'}
        <h2>${s.title}</h2>
        <p class="rs-line">${s.line}</p>
        ${s.sub ? `<p class="rs-sub">${s.sub}</p>` : ''}
        ${s.cards ? `<div class="rs-alerts">${s.cards.map(c => `<div class="rs-alert rs-${c.lv}"><i></i><div><strong>${c.dev}</strong><span>${c.msg}</span></div></div>`).join('')}</div>` : ''}
        ${s.timeline ? `<ol class="rs-time"><li><b>Vergangenheit</b><span>aufgezeichnet</span></li><li class="now"><b>Gegenwart</b><span>live</span></li><li><b>Zukunft</b><span>vorhergesagt</span></li></ol>` : ''}
        ${s.final ? `<p class="rs-claim">Make your grid smart<i class="rs-dot" aria-hidden="true"></i></p>
          <div class="cta-row"><a class="btn" href="/kontakt#anfrage">Beratungstermin vereinbaren</a><a class="btn ghost" href="/leitstand">Leitstand ansehen</a></div>` : ''}
      </div>
    </article>`).join('');
  // Stationsleiste
  const rail = document.createElement('nav'); rail.className = 'reise-rail'; rail.setAttribute('aria-label', 'Stationen der Reise');
  rail.innerHTML = `<ol>${STEPS.map((s, i) => `<li><button type="button" data-i="${i}" aria-label="${s.n ? 'Station ' + s.n + ': ' : ''}${s.title}"><span class="rr-n">${s.n || '·'}</span><span class="rr-t">${s.title}</span></button></li>`).join('')}</ol>
    <button type="button" class="rr-skip" data-skip><span class="rr-long">Reise </span>überspringen</button>`;
  sec.appendChild(rail);
  const fade = document.createElement('div'); fade.className = 'reise-fade'; stage.appendChild(fade);
  const steps = $$('.rs-step', stepsBox), btns = $$('button[data-i]', rail), count = $('.rs-count', stepsBox), alerts = $$('.rs-alert', stepsBox);
  const TL = $('.rs-time', stepsBox);

  let engine = null, loading = false, inView = false, sTarget = 0;
  const REF = .4;
  function progress() {
    const vh = window.innerHeight, y = window.scrollY + vh * REF, last = steps.length - 1;
    for (let i = last; i >= 0; i--) {
      const top = steps[i].offsetTop + sec.offsetTop;
      if (y >= top || i === 0) {
        const h = i === last ? Math.max(1, (document.documentElement.scrollHeight - vh) + vh * REF - top) : steps[i].offsetHeight;
        return Math.max(0, i + Math.min(.9999, (y - top) / h));
      }
    }
    return 0;
  }
  function onFrame(cur, k, t) {
    // weiche Blende zwischen Stationen (am Scrollen, nicht an der Zeit)
    let f = 0; if (k > 0) f = Math.max(f, 1 - Math.min(1, t / .07)); if (k < STEPS.length - 1) f = Math.max(f, Math.max(0, (t - .93) / .07));
    fade.style.opacity = f.toFixed(3);
    if (k === 3 && count) count.textContent = Math.round(Math.min(1, t / .85) * 5000).toLocaleString('de-DE');
    if (k === 5) { alerts[0].classList.toggle('on', t > .3); alerts[1].classList.toggle('on', t > .64); }
    if (k === 6 && TL) TL.classList.toggle('on', t > .25);
  }
  function railVis() { const r = sec.getBoundingClientRect(); document.body.classList.toggle('reise-on', r.top < window.innerHeight * .5 && r.bottom > window.innerHeight * .5); }
  function setActive(i) { btns.forEach((b, j) => { if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); }
  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { ticking = false; railVis(); sTarget = progress(); setActive(Math.min(STEPS.length - 1, Math.floor(sTarget + .02)));
      if (engine) engine.setTarget(sTarget); else if (!RM) staticUpdate(sTarget); });
  }
  function staticUpdate(s) { const k = Math.min(STEPS.length - 1, Math.floor(s)), t = s - k; if (k === 3 && count) count.textContent = '5.000'; if (k === 5) alerts.forEach(a => a.classList.add('on')); if (k === 6 && TL) TL.classList.add('on'); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { if (engine) engine.resize(); onScroll(); });

  // Sprünge: sofort, ohne Durchfahrt
  function jumpTo(i) {
    const top = steps[i].offsetTop + sec.offsetTop - window.innerHeight * REF;
    stage.classList.add('jumping'); window.scrollTo({ top: Math.max(0, top + 4), behavior: 'auto' });
    sTarget = i + .01; if (engine) engine.jump(sTarget); setActive(i);
    setTimeout(() => stage.classList.remove('jumping'), 320);
  }
  rail.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-skip')) { jumpTo(STEPS.length - 1); return; } jumpTo(+b.dataset.i); });
  const startLink = $('.reise-start');
  if (startLink) startLink.addEventListener('click', e => { e.preventDefault(); ensure(); window.scrollTo({ top: sec.offsetTop + 2, behavior: RM ? 'auto' : 'smooth' }); });

  // Statische Variante: reduzierte Bewegung oder kein WebGL
  function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
  if (RM || !webglOK()) { sec.classList.add('reise-static'); count && (count.textContent = '5.000'); alerts.forEach(a => a.classList.add('on')); TL && TL.classList.add('on'); }

  function ensure() {
    if (engine || loading || sec.classList.contains('reise-static')) return; loading = true;
    import('/assets/reise-3d.js').then(m => { engine = m.createReise(canvas, { onFrame, onJump: () => { stage.classList.remove('jumping'); void stage.offsetWidth; stage.classList.add('jumping'); setTimeout(() => stage.classList.remove('jumping'), 320); } }); engine.resize(); engine.jump(progress()); if (inView) engine.start(); sec.classList.add('reise-ready'); })
      .catch(() => { sec.classList.add('reise-static'); });
  }
  if ('IntersectionObserver' in window) {
    const kick = () => { ensure(); ['wheel', 'touchstart', 'keydown', 'scroll'].forEach(ev => window.removeEventListener(ev, kick)); };
    ['wheel', 'touchstart', 'keydown', 'scroll'].forEach(ev => window.addEventListener(ev, kick, { passive: true, once: true }));
    setTimeout(() => { (window.requestIdleCallback || (f => setTimeout(f, 1)))(ensure); }, 4500);
    new IntersectionObserver(es => { inView = es[0].isIntersecting; if (engine) { if (inView && !document.hidden) engine.start(); else engine.stop(); } }, { threshold: 0 }).observe(sec);
  }
  document.addEventListener('visibilitychange', () => { if (!engine) return; if (document.hidden) engine.stop(); else if (inView) engine.start(); });
  onScroll();
}
