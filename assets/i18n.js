/* QRS – Sprachen. Knopf mit Globus in der Kopfzeile (Laptop: neben „Beratungstermin vereinbaren“, Handy: neben „Menü“).
   Deutsch ist die Grundsprache der Seite. Jede weitere Sprache ist ein eigenes kleines Paket in /assets/lang/<kürzel>.js;
   geladen wird nur die gewählte Sprache (siehe Kopf der Seiten). Die Pakete übersetzen nach Nummer (/assets/lang/keys.js).
   Die Auswahl bleibt im Browser gespeichert; die Adressen der Seiten ändern sich nicht (eine Version pro Link).
   Übersetzt wird beim Laden: Texte, Titel, Beschriftungen und alles, was später von Skripten eingefügt wird.
   Die 3D-Szene holt ihre Beschriftungen über QRS_I18N.t(). */
(function () {
  'use strict';
  var KEY = 'qrs-lang', html = document.documentElement;
  var P = window.QRS_P, K = window.QRS_KEYS;
  var lang = P && K && P.lang === html.lang ? P.lang : 'de';
  if (lang === 'de') { html.lang = 'de'; P = null; }

  // Sprachen mit fertigem Paket (alle anderen stehen mit „folgt bald“ in der Liste)
  var READY = ['de', 'en', 'fr', 'es', 'it', 'nl', 'pl', 'pt', 'da', 'sv', 'fi', 'cs', 'sk', 'hu', 'ro', 'bs', 'et', 'hr', 'sl', 'lv', 'lt', 'bg', 'el', 'ca', 'eu', 'mt', 'ga', 'cy', 'gd', 'sco', 'br'];
  // alle Sprachen: [Kürzel, Eigenname, englischer Name]
  var ALL = [
    ['de', 'Deutsch', 'German'], ['en', 'English', 'English'],
    ['eu', 'Euskara', 'Basque'], ['bs', 'Bosanski', 'Bosnian'], ['br', 'Brezhoneg', 'Breton'], ['bg', 'Български', 'Bulgarian'],
    ['ca', 'Català', 'Catalan'], ['hr', 'Hrvatski', 'Croatian'], ['cs', 'Čeština', 'Czech'], ['da', 'Dansk', 'Danish'],
    ['nl', 'Nederlands', 'Dutch'], ['et', 'Eesti', 'Estonian'], ['fi', 'Suomi', 'Finnish'], ['fr', 'Français', 'French'],
    ['el', 'Ελληνικά', 'Greek'], ['hu', 'Magyar', 'Hungarian'], ['ga', 'Gaeilge', 'Irish'], ['it', 'Italiano', 'Italian'],
    ['lv', 'Latviešu', 'Latvian'], ['lt', 'Lietuvių', 'Lithuanian'], ['mt', 'Malti', 'Maltese'], ['pl', 'Polski', 'Polish'],
    ['pt', 'Português', 'Portuguese'], ['ro', 'Română', 'Romanian'], ['gd', 'Gàidhlig', 'Scottish Gaelic'], ['sco', 'Scots', 'Scots / Ulster Scots'],
    ['sk', 'Slovenčina', 'Slovak'], ['sl', 'Slovenščina', 'Slovenian'], ['es', 'Español', 'Spanish'], ['sv', 'Svenska', 'Swedish'], ['cy', 'Cymraeg', 'Welsh']
  ];
  var DE_UI = { head: 'Sprache wählen', more: 'Weitere Sprachen', soon: 'folgt bald', aria: 'Sprache: Deutsch', skip: '<span class="rr-long">Reise </span>überspringen' };
  var DE_NAMES = { de: 'Deutsch', en: 'Englisch', eu: 'Baskisch', bs: 'Bosnisch', br: 'Bretonisch', bg: 'Bulgarisch', ca: 'Katalanisch', hr: 'Kroatisch', cs: 'Tschechisch', da: 'Dänisch', nl: 'Niederländisch', et: 'Estnisch', fi: 'Finnisch', fr: 'Französisch', el: 'Griechisch', hu: 'Ungarisch', ga: 'Irisch', it: 'Italienisch', lv: 'Lettisch', lt: 'Litauisch', mt: 'Maltesisch', pl: 'Polnisch', pt: 'Portugiesisch', ro: 'Rumänisch', gd: 'Schottisch-Gälisch', sco: 'Scots / Ulster-Scots', sk: 'Slowakisch', sl: 'Slowenisch', es: 'Spanisch', sv: 'Schwedisch', cy: 'Walisisch' };
  var UI = P ? P.ui : DE_UI, TP = P ? P.tpl : {}, LOC = P ? P.locale : 'de-DE';

  // Wörterbuch: deutscher Text → Übersetzung
  var D = null;
  if (P) { D = {}; for (var i = 0; i < K.length; i++) { var v = P.t[i + 1]; if (v != null) D[K[i]] = v; } }

  /* ---------- Übersetzen ---------- */
  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  // deutsche Zahlen (16,9 / 5.000) in die Schreibweise der Sprache
  var DEC = '.', GRP = ',';
  try { var parts = new Intl.NumberFormat(LOC).formatToParts(12345.6); parts.forEach(function (p) { if (p.type === 'decimal') DEC = p.value; if (p.type === 'group') GRP = p.value; }); } catch (e) {}
  function num(s) { return s.replace(/(\d),(\d)/g, '$1\u0001$2').replace(/(\d)\.(\d{3})(?!\d)/g, '$1\u0002$2').replace(/\u0001/g, DEC).replace(/\u0002/g, GRP); }
  var PR = null; try { PR = new Intl.PluralRules(LOC); } catch (e) {}
  // Vorlage füllen: {1} {2} … ; Mehrzahl: Objekt {one, few, many, other} je nach erster Zahl
  function f(tp) {
    var a = arguments, s = tp;
    if (s && typeof s === 'object') { var n = parseFloat(String(a[1]).replace(',', '.')); var c = PR ? PR.select(n) : (n === 1 ? 'one' : 'other'); s = s[c] || s.other; }
    if (s == null) return null;
    return String(s).replace(/\{(\d)\}/g, function (m, k) { return a[+k]; });
  }
  function d(s) { return D && D[s] !== undefined ? D[s] : s; }
  function st(s) { return s === 'in Ordnung' ? TP.ok : s === 'Vorwarnung' ? TP.warning : TP.alarm; }
  var STR = '(in Ordnung|Vorwarnung|Alarm)';
  // Texte mit Zahlen, die Skripte zusammensetzen (Leitstand-Demo, Formular, Stationen)
  var PAT = [
    [/^(\d\d): (.+)$/, function (m) { return m[1] + ': ' + d(m[2]); }],
    [/^Einspeisung (\d+)$/, function (m) { return f(TP.supply, m[1]); }],
    [/^(\d)-UVT$/, function (m) { return f(TP.sdb, m[1]); }],
    [/^(\d-\d) EVT$/, function (m) { return f(TP.fdb, m[1]); }],
    [/^Stromkreis (\d+)$/, function (m) { return f(TP.circuit, m[1]); }],
    [/^(\d+) in Ordnung$/, function (m) { return f(TP.nOk, m[1]); }],
    [/^(\d+) Vorwarnung$/, function (m) { return f(TP.nWarn, m[1]); }],
    [/^(\d+) Alarm$/, function (m) { return f(TP.nAlarm, m[1]); }],
    [new RegExp('^Einspeisung (\\d+), 500 kVA: ' + STR + '$'), function (m) { return f(TP.supply, m[1]) + ', 500 kVA: ' + st(m[2]); }],
    [new RegExp('^(\\d)-UVT, 600 A / 400 V: ' + STR + '$'), function (m) { return f(TP.sdb, m[1]) + ', 600 A / 400 V: ' + st(m[2]); }],
    [new RegExp('^(\\d-\\d) EVT: ' + STR + '$'), function (m) { return f(TP.fdb, m[1]) + ': ' + st(m[2]); }],
    [/^(\d-\d) EVT als behoben markieren$/, function (m) { return f(TP.markFixed, f(TP.fdb, m[1])); }],
    [/^(\d-\d) EVT: Überlast$/, function (m) { return f(TP.fdb, m[1]) + ': ' + TP.overload; }],
    [/^(\d-\d) EVT: FI-Schutzschalter ausgelöst$/, function (m) { return f(TP.fdb, m[1]) + ': ' + TP.rcdTripped; }],
    [/^Stromkreis (\d+), über 16 A$/, function (m) { return f(TP.circAbove, m[1]); }],
    [/^Stromkreis (\d+), Fehlerstrom über 28 mA$/, function (m) { return f(TP.circRcd, m[1]); }],
    [/^(\d-\d) EVT: Überlast in Stromkreis (\d+), ([\d,.]+) A, Grenze 16 A\.$/, function (m) { return f(TP.fdb, m[1]) + ': ' + f(TP.logOverload, m[2], num(m[3])); }],
    [/^(\d-\d) EVT: FI-Schutzschalter in Stromkreis (\d+) ausgelöst \(Fehlerstrom ([\d,.]+) mA\)\.$/, function (m) { return f(TP.fdb, m[1]) + ': ' + f(TP.logRcd, m[2], num(m[3])); }],
    [/^(\d-\d) EVT: Strom in Stromkreis (\d+) steigt \(([\d,.]+) A\)\.$/, function (m) { return f(TP.fdb, m[1]) + ': ' + f(TP.logRising, m[2], num(m[3])); }],
    [/^(\d-\d) EVT: als behoben markiert, Stromkreis (\d+) wieder im erlaubten Bereich\.$/, function (m) { return f(TP.fdb, m[1]) + ': ' + f(TP.logFixed, m[2]); }],
    [/^Alarm: FI-Schutzschalter ausgelöst, Stromkreis (\d+), Fehlerstrom über 28 mA\.$/, function (m) { return f(TP.detAlarm, m[1]); }],
    [/^Vorwarnung: Überlast, Stromkreis (\d+), über 16 A\.$/, function (m) { return f(TP.detWarn, m[1]); }],
    [/^(Alarm|Vorwarnung) in einem der Endverteiler darunter\.$/, function (m) { return m[1] === 'Alarm' ? TP.belowAlarm : TP.belowWarn; }],
    [/^Bitte prüfen Sie die (\d+) markierten Felder\.$/, function (m) { return f(TP.checkFields, m[1]); }],
    [/^Bitte kürzen Sie Ihre Angabe auf höchstens ([\d.]+) Zeichen\.$/, function (m) { return f(TP.shorten, num(m[1])); }],
    [/^Ebene (\d) von (\d): (.+)$/, function (m) { return f(TP.level, m[1], m[2], d(m[3])); }],
    [/^([\d.,]+) kVA von ([\d.,]+) kVA$/, function (m) { return f(TP.kvaOf, num(m[1]), num(m[2])); }],
    [/^([\d.,]+) A von ([\d.,]+) A$/, function (m) { return f(TP.aOf, num(m[1]), num(m[2])); }],
    [/^(\d+) von (\d+)$/, function (m) { return f(TP.nOf, m[1], m[2]); }],
    [/^Signatur erkannt: (.+)$/, function (m) { return f(TP.sig, d(m[1])); }],
    [/^UV (\d+)$/, function (m) { return f(TP.sdbN, m[1]); }],
    [/^Trafo (\d+)$/, function (m) { return f(TP.trafo, m[1]); }]
  ];
  function tr(s) {
    var k = norm(s); if (!k) return null;
    if (D[k] !== undefined) return D[k];
    for (var i = 0; i < PAT.length; i++) { var m = k.match(PAT[i][0]); if (m) { var r = PAT[i][1](m); if (r != null && r.indexOf('undefined') < 0) return r; } }
    if (/\d/.test(k)) { var n = num(k); if (n !== k) return n; }
    return null;
  }
  function t(s) { if (!D || s == null) return s; var r = tr(String(s)); return r == null ? s : r; }

  var seen = new WeakMap(), ATTR = ['title', 'aria-label', 'alt', 'placeholder'];
  function doText(n) {
    var v = n.nodeValue; if (seen.get(n) === v) return;
    var p = n.parentNode; if (p && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(p.nodeName)) return;
    var r = tr(v), nv = v;
    if (r != null) { nv = v.match(/^\s*/)[0] + r + v.match(/\s*$/)[0]; if (nv !== v) n.nodeValue = nv; }
    seen.set(n, nv);
  }
  function doAttrs(el) {
    if (el.nodeType !== 1 || el.hasAttribute('data-no-i18n')) return;
    for (var i = 0; i < ATTR.length; i++) { var a = ATTR[i], v = el.getAttribute(a); if (!v) continue; var mk = 'i18n-' + a; if (el[mk] === v) continue; var r = tr(v); if (r != null && r !== v) el.setAttribute(a, r); el[mk] = r != null ? r : v; }
  }
  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || root.hasAttribute('data-no-i18n')) return;
    doAttrs(root);
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.nodeType === 1 && n.hasAttribute('data-no-i18n') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
    for (var n = tw.nextNode(); n; n = tw.nextNode()) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  function translatePage() {
    var t0 = document.title, r = tr(t0); if (r != null) document.title = r;
    var md = document.querySelector('meta[name="description"]'); if (md) { var rd = tr(md.content); if (rd != null) md.content = rd; }
    walk(document.body);
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) { var m = list[i];
        if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttrs(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]); }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }

  window.QRS_I18N = { lang: lang, t: t, skip: UI.skip };

  /* ---------- Knopf und Auswahl ---------- */
  var DN = null; try { DN = new Intl.DisplayNames([LOC], { type: 'language' }); } catch (e) {}
  function nameIn(o) {   // Name der Sprache in der Sprache der Seite
    if (lang === 'de') return DE_NAMES[o[0]];
    if (lang === 'en') return o[2];
    var n = null; try { n = DN && DN.of(o[0]); } catch (e) {}
    return n && n !== o[0] ? n.charAt(0).toLocaleUpperCase(LOC) + n.slice(1) : o[2];
  }
  function setLang(l) { try { localStorage.setItem(KEY, l); } catch (e) {} location.reload(); }
  function buildMenu() {
    var box = document.querySelector('.top .lang'); if (!box) return;
    box.setAttribute('data-no-i18n', '');
    var btn = box.querySelector('.lang-btn'), code = box.querySelector('.lang-code');
    code.textContent = lang.toUpperCase(); btn.setAttribute('aria-label', UI.aria);
    var menu = document.createElement('div'); menu.className = 'lang-menu'; menu.id = 'lang-menu'; menu.hidden = true;
    var check = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9"/></svg>';
    var main = ALL.slice(0, 2), rest = ALL.slice(2).map(function (o) { return [o, nameIn(o)]; });
    rest.sort(function (a, b) { return a[1].localeCompare(b[1], LOC); });
    var item = function (o, nm) {
      var cur = o[0] === lang, ok = READY.indexOf(o[0]) >= 0;
      return ok ? '<li><button type="button" data-l="' + o[0] + '"' + (cur ? ' aria-current="true"' : '') + '><span class="lang-n" lang="' + o[0] + '">' + o[1] + '</span>' + (o[1] !== nm ? '<span class="lang-d">' + nm + '</span>' : '') + (cur ? check : '') + '</button></li>'
        : '<li aria-disabled="true"><span class="lang-n" lang="' + o[0] + '">' + o[1] + '</span><span class="lang-d">' + nm + '</span><span class="lang-soon">' + UI.soon + '</span></li>';
    };
    menu.innerHTML = '<p class="lang-h">' + UI.head + '</p><ul class="lang-main">' +
      main.map(function (o) { var cur = o[0] === lang; return '<li><button type="button" lang="' + o[0] + '" data-l="' + o[0] + '"' + (cur ? ' aria-current="true"' : '') + '><span>' + o[1] + '</span>' + (cur ? check : '') + '</button></li>'; }).join('') +
      '</ul><button type="button" class="lang-more-btn" aria-expanded="false" aria-controls="lang-more"><span>' + UI.more + '</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5"/></svg></button>' +
      '<ul class="lang-more" id="lang-more" hidden>' + rest.map(function (r) { return item(r[0], r[1]); }).join('') + '</ul>';
    box.appendChild(menu);
    var moreBtn = menu.querySelector('.lang-more-btn'), more = menu.querySelector('.lang-more');
    function showMore(on) { more.hidden = !on; moreBtn.setAttribute('aria-expanded', on ? 'true' : 'false'); menu.classList.toggle('more-open', on); }
    if (lang !== 'de' && lang !== 'en') showMore(true);   // gewählte weitere Sprache gleich sichtbar
    function open(on) { menu.hidden = !on; btn.setAttribute('aria-expanded', on ? 'true' : 'false'); box.classList.toggle('open', on); if (on) { var f2 = menu.querySelector('[aria-current]') || menu.querySelector('button'); if (f2) f2.focus(); } }
    btn.addEventListener('click', function (e) { e.stopPropagation(); open(menu.hidden); });
    moreBtn.addEventListener('click', function () { showMore(more.hidden); });
    menu.addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (b) { if (b.dataset.l !== lang) setLang(b.dataset.l); else open(false); } e.stopPropagation(); });
    document.addEventListener('click', function () { if (!menu.hidden) open(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus(); } });
  }

  // Kopfzeile: Passt das Menü in einer Sprache mit längeren Wörtern nicht mehr in eine Zeile,
  // erst enger setzen, sonst wie auf dem Tablet den Menü-Knopf zeigen (nichts wird abgeschnitten).
  function fitHeader() {
    var top = document.querySelector('.top'); if (!top) return;
    var nav = top.querySelector('.nav'), end = top.querySelector('.top-end'), brand = top.querySelector('.brand');
    html.classList.remove('nav-tight', 'nav-compact');
    if (!nav || !end || !brand || window.innerWidth <= 1260) return;
    var cs = getComputedStyle(top), inner = top.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), gap = parseFloat(cs.columnGap) || 24;
    // Breite der sichtbaren Inhalte (nicht der Rasterzelle, die sich dehnt)
    var cw = function (el) { var l = 1e9, r = -1e9; Array.prototype.forEach.call(el.children, function (c) { var b = c.getBoundingClientRect(); if (b.width) { l = Math.min(l, b.left); r = Math.max(r, b.right); } }); return r > l ? r - l : el.offsetWidth; };
    var need = function () { return nav.scrollWidth + cw(brand) + cw(end) + 2 * gap + 16; };
    if (need() <= inner) return;
    html.classList.add('nav-tight'); if (need() <= inner) return;
    html.classList.remove('nav-tight'); html.classList.add('nav-compact');
  }
  function ready() {
    buildMenu();
    if (D) translatePage();
    html.classList.remove('i18n-wait');
    fitHeader(); var rt = 0; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fitHeader, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHeader);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
