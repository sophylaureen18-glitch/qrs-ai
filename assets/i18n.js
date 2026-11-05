/* QRS.AI – Sprachen. Knopf mit Globus in der Kopfzeile (Laptop: neben „Beratungstermin vereinbaren“, Handy: neben „Menü“).
   Deutsch und Englisch sind komplett, weitere Sprachen stehen schon in der Liste („folgt bald“).
   Die Auswahl bleibt im Browser gespeichert; die Adressen der Seiten ändern sich nicht (eine Version pro Link).
   Übersetzt wird beim Laden: Texte, Titel, Beschriftungen und alles, was später von Skripten eingefügt wird.
   Die 3D-Szene holt ihre Beschriftungen über QRS_I18N.t(). */
(function () {
  'use strict';
  var KEY = 'qrs-lang', html = document.documentElement;
  var lang = html.lang === 'en' ? 'en' : 'de';
  var D = lang === 'en' ? (window.QRS_EN || {}) : null;

  // weitere Sprachen: [Kürzel, Eigenname, deutscher Name, englischer Name] – alphabetisch nach deutschem Namen
  var MORE = [
    ['eu', 'Euskara', 'Baskisch', 'Basque'], ['bs', 'Bosanski', 'Bosnisch', 'Bosnian'], ['br', 'Brezhoneg', 'Bretonisch', 'Breton'],
    ['bg', 'Български', 'Bulgarisch', 'Bulgarian'], ['da', 'Dansk', 'Dänisch', 'Danish'], ['et', 'Eesti', 'Estnisch', 'Estonian'],
    ['fi', 'Suomi', 'Finnisch', 'Finnish'], ['fr', 'Français', 'Französisch', 'French'], ['el', 'Ελληνικά', 'Griechisch', 'Greek'],
    ['ga', 'Gaeilge', 'Irisch', 'Irish'], ['it', 'Italiano', 'Italienisch', 'Italian'], ['ca', 'Català', 'Katalanisch', 'Catalan'],
    ['hr', 'Hrvatski', 'Kroatisch', 'Croatian'], ['lv', 'Latviešu', 'Lettisch', 'Latvian'], ['lt', 'Lietuvių', 'Litauisch', 'Lithuanian'],
    ['mt', 'Malti', 'Maltesisch', 'Maltese'], ['nl', 'Nederlands', 'Niederländisch', 'Dutch'], ['pl', 'Polski', 'Polnisch', 'Polish'],
    ['pt', 'Português', 'Portugiesisch', 'Portuguese'], ['ro', 'Română', 'Rumänisch', 'Romanian'], ['gd', 'Gàidhlig', 'Schottisch-Gälisch', 'Scottish Gaelic'],
    ['sco', 'Scots', 'Scots / Ulster-Scots', 'Scots / Ulster Scots'], ['sv', 'Svenska', 'Schwedisch', 'Swedish'], ['sk', 'Slovenčina', 'Slowakisch', 'Slovak'],
    ['sl', 'Slovenščina', 'Slowenisch', 'Slovenian'], ['es', 'Español', 'Spanisch', 'Spanish'], ['cs', 'Čeština', 'Tschechisch', 'Czech'],
    ['hu', 'Magyar', 'Ungarisch', 'Hungarian'], ['cy', 'Cymraeg', 'Walisisch', 'Welsh']
  ];
  if (lang === 'en') MORE.sort(function (a, b) { return a[3].localeCompare(b[3], 'en'); });

  /* ---------- Übersetzen ---------- */
  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  // deutsche Zahlen (16,9 / 5.000) in englische Schreibweise (16.9 / 5,000)
  function num(s) { return s.replace(/(\d),(\d)/g, '$1\u0001$2').replace(/(\d)\.(\d{3})(?!\d)/g, '$1,$2').replace(/\u0001/g, '.'); }
  function d(s) { return D && D[s] !== undefined ? D[s] : s; }
  var ST = { 'in Ordnung': 'OK', 'Vorwarnung': 'warning', 'Alarm': 'alarm' }, STR = '(in Ordnung|Vorwarnung|Alarm)';
  // Texte mit Zahlen, die Skripte zusammensetzen (Leitstand-Demo, Formular, Stationen)
  var PAT = [
    [/^(\d\d): (.+)$/, function (m) { return m[1] + ': ' + d(m[2]); }],
    [/^Einspeisung (\d+)$/, function (m) { return 'Incoming supply ' + m[1]; }],
    [/^(\d)-UVT$/, function (m) { return m[1] + '-SDB'; }],
    [/^(\d-\d) EVT$/, function (m) { return m[1] + ' FDB'; }],
    [/^Stromkreis (\d+)$/, function (m) { return 'Circuit ' + m[1]; }],
    [/^(\d+) in Ordnung$/, function (m) { return m[1] + ' OK'; }],
    [/^(\d+) Vorwarnung$/, function (m) { return m[1] + (m[1] === '1' ? ' warning' : ' warnings'); }],
    [/^(\d+) Alarm$/, function (m) { return m[1] + (m[1] === '1' ? ' alarm' : ' alarms'); }],
    [new RegExp('^Einspeisung (\\d+), 500 kVA: ' + STR + '$'), function (m) { return 'Incoming supply ' + m[1] + ', 500 kVA: ' + ST[m[2]]; }],
    [new RegExp('^(\\d)-UVT, 600 A / 400 V: ' + STR + '$'), function (m) { return m[1] + '-SDB, 600 A / 400 V: ' + ST[m[2]]; }],
    [new RegExp('^(\\d-\\d) EVT: ' + STR + '$'), function (m) { return m[1] + ' FDB: ' + ST[m[2]]; }],
    [/^(\d-\d) EVT als behoben markieren$/, function (m) { return 'Mark ' + m[1] + ' FDB as fixed'; }],
    [/^(\d-\d) EVT: Überlast$/, function (m) { return m[1] + ' FDB: Overload'; }],
    [/^(\d-\d) EVT: FI-Schutzschalter ausgelöst$/, function (m) { return m[1] + ' FDB: RCD tripped'; }],
    [/^Stromkreis (\d+), über 16 A$/, function (m) { return 'Circuit ' + m[1] + ', above 16 A'; }],
    [/^Stromkreis (\d+), Fehlerstrom über 28 mA$/, function (m) { return 'Circuit ' + m[1] + ', residual current above 28 mA'; }],
    [/^(\d-\d) EVT: Überlast in Stromkreis (\d+), ([\d,.]+) A, Grenze 16 A\.$/, function (m) { return m[1] + ' FDB: overload in circuit ' + m[2] + ', ' + num(m[3]) + ' A, limit 16 A.'; }],
    [/^(\d-\d) EVT: FI-Schutzschalter in Stromkreis (\d+) ausgelöst \(Fehlerstrom ([\d,.]+) mA\)\.$/, function (m) { return m[1] + ' FDB: RCD in circuit ' + m[2] + ' tripped (residual current ' + num(m[3]) + ' mA).'; }],
    [/^(\d-\d) EVT: Strom in Stromkreis (\d+) steigt \(([\d,.]+) A\)\.$/, function (m) { return m[1] + ' FDB: current in circuit ' + m[2] + ' rising (' + num(m[3]) + ' A).'; }],
    [/^(\d-\d) EVT: als behoben markiert, Stromkreis (\d+) wieder im erlaubten Bereich\.$/, function (m) { return m[1] + ' FDB: marked as fixed, circuit ' + m[2] + ' back within the permitted range.'; }],
    [/^Alarm: FI-Schutzschalter ausgelöst, Stromkreis (\d+), Fehlerstrom über 28 mA\.$/, function (m) { return 'Alarm: RCD tripped, circuit ' + m[1] + ', residual current above 28 mA.'; }],
    [/^Vorwarnung: Überlast, Stromkreis (\d+), über 16 A\.$/, function (m) { return 'Warning: overload, circuit ' + m[1] + ', above 16 A.'; }],
    [/^(Alarm|Vorwarnung) in einem der Endverteiler darunter\.$/, function (m) { return (m[1] === 'Alarm' ? 'Alarm' : 'Warning') + ' in one of the final distribution boards below.'; }],
    [/^Bitte prüfen Sie die (\d+) markierten Felder\.$/, function (m) { return 'Please check the ' + m[1] + ' highlighted fields.'; }],
    [/^Bitte kürzen Sie Ihre Angabe auf höchstens ([\d.]+) Zeichen\.$/, function (m) { return 'Please shorten your entry to at most ' + num(m[1]) + ' characters.'; }],
    [/^Ebene (\d) von (\d): (.+)$/, function (m) { return 'Level ' + m[1] + ' of ' + m[2] + ': ' + d(m[3]); }],
    [/^([\d.,]+) kVA von ([\d.,]+) kVA$/, function (m) { return num(m[1]) + ' kVA of ' + num(m[2]) + ' kVA'; }],
    [/^([\d.,]+) A von ([\d.,]+) A$/, function (m) { return num(m[1]) + ' A of ' + num(m[2]) + ' A'; }],
    [/^(\d+) von (\d+)$/, function (m) { return m[1] + ' of ' + m[2]; }],
    [/^Signatur erkannt: (.+)$/, function (m) { return 'Signature recognised: ' + d(m[1]); }],
    [/^UV (\d+)$/, function (m) { return 'SDB ' + m[1]; }],
    [/^Trafo (\d+)$/, function (m) { return 'Transformer ' + m[1]; }]
  ];
  function tr(s) {
    var k = norm(s); if (!k) return null;
    if (D[k] !== undefined) return D[k];
    for (var i = 0; i < PAT.length; i++) { var m = k.match(PAT[i][0]); if (m) return PAT[i][1](m); }
    if (/\d/.test(k)) { var n = num(k); if (n !== k) return n; }
    return null;
  }
  function t(s) { if (lang === 'de' || s == null) return s; var r = tr(String(s)); return r == null ? s : r; }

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

  window.QRS_I18N = { lang: lang, t: t };

  /* ---------- Knopf und Auswahl ---------- */
  var L = lang === 'en'
    ? { head: 'Choose language', more: 'More languages', soon: 'coming soon', aria: 'Language: English' }
    : { head: 'Sprache wählen', more: 'Weitere Sprachen', soon: 'folgt bald', aria: 'Sprache: Deutsch' };
  function setLang(l) { try { localStorage.setItem(KEY, l); } catch (e) {} location.reload(); }
  function buildMenu() {
    var box = document.querySelector('.top .lang'); if (!box) return;
    box.setAttribute('data-no-i18n', '');
    var btn = box.querySelector('.lang-btn'), code = box.querySelector('.lang-code');
    code.textContent = lang.toUpperCase(); btn.setAttribute('aria-label', L.aria);
    var menu = document.createElement('div'); menu.className = 'lang-menu'; menu.id = 'lang-menu'; menu.hidden = true;
    var check = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9"/></svg>';
    menu.innerHTML = '<p class="lang-h">' + L.head + '</p><ul class="lang-main">' +
      [['de', 'Deutsch'], ['en', 'English']].map(function (o) { var cur = o[0] === lang; return '<li><button type="button" lang="' + o[0] + '" data-l="' + o[0] + '"' + (cur ? ' aria-current="true"' : '') + '><span>' + o[1] + '</span>' + (cur ? check : '') + '</button></li>'; }).join('') +
      '</ul><button type="button" class="lang-more-btn" aria-expanded="false" aria-controls="lang-more"><span>' + L.more + '</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5"/></svg></button>' +
      '<ul class="lang-more" id="lang-more" hidden>' + MORE.map(function (o) { return '<li aria-disabled="true"><span class="lang-n" lang="' + o[0] + '">' + o[1] + '</span><span class="lang-d">' + (lang === 'en' ? o[3] : o[2]) + '</span><span class="lang-soon">' + L.soon + '</span></li>'; }).join('') + '</ul>';
    box.appendChild(menu);
    var moreBtn = menu.querySelector('.lang-more-btn'), more = menu.querySelector('.lang-more');
    function open(on) { menu.hidden = !on; btn.setAttribute('aria-expanded', on ? 'true' : 'false'); box.classList.toggle('open', on); if (on) { var f = menu.querySelector('[aria-current]') || menu.querySelector('button'); if (f) f.focus(); } }
    btn.addEventListener('click', function (e) { e.stopPropagation(); open(menu.hidden); });
    moreBtn.addEventListener('click', function () { var on = more.hidden; more.hidden = !on; moreBtn.setAttribute('aria-expanded', on ? 'true' : 'false'); menu.classList.toggle('more-open', on); });
    menu.addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (b) { if (b.dataset.l !== lang) setLang(b.dataset.l); else open(false); } e.stopPropagation(); });
    document.addEventListener('click', function () { if (!menu.hidden) open(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus(); } });
  }

  function ready() {
    buildMenu();
    if (lang === 'en') translatePage();
    html.classList.remove('i18n-wait');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
