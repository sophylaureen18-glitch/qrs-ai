'use strict';
/*
  Vercel-Funktion für das Anfrage-Formular (POST /api/anfrage).

  Freischalten in Vercel → Project → Settings → Environment Variables:
    RESEND_API_KEY      API-Schlüssel von resend.com
    ANFRAGE_EMPFAENGER  Empfängeradresse(n), mehrere mit Komma trennen
    ANFRAGE_ABSENDER    optional, z. B. "Q.R.S AI Webseite <anfrage@qrs-ai.com>" (Domain muss bei Resend verifiziert sein)
  Ohne RESEND_API_KEY und ANFRAGE_EMPFAENGER antwortet die Funktion mit 503 {error:"not_configured"};
  die Webseite zeigt dann einen Platzhalter-Hinweis.

  Datenschutz: Die Angaben werden nur per E-Mail weitergeleitet, nicht gespeichert und nicht protokolliert.
*/

const ANLAGEN = [
  'Industrie und Produktion',
  'Rechenzentrum oder kritische Infrastruktur',
  'Events und Festivals',
  'TV, Film und Theater',
  'Baustelle, Offshore oder Außengelände',
  'Andere'
];
const ANLIEGEN = ['Beratungsgespräch', 'Rückruf', 'Vor-Ort-Termin'];
const MAX = { name: 120, firma: 160, email: 200, telefon: 60, nachricht: 4000 };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TEL = /^[+\d\s()\/.-]{5,40}$/;

function reply(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

function readBody(req) {
  if (req.body !== undefined && req.body !== null) return Promise.resolve(req.body);
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 100000) { reject(new Error('too_large')); req.destroy(); }
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
}

const str = v => (typeof v === 'string' ? v.trim() : '');
const oneLine = s => s.replace(/[\r\n\t]+/g, ' ');
const tooLong = n => 'Bitte kürzen Sie Ihre Angabe auf höchstens ' + n.toLocaleString('de-DE') + ' Zeichen.';

function validate(b) {
  const d = {
    name: str(b.name), firma: str(b.firma), email: str(b.email), telefon: str(b.telefon),
    anlage: str(b.anlage), anliegen: str(b.anliegen), nachricht: str(b.nachricht),
    einwilligung: b.einwilligung === true
  };
  const f = {};
  if (!d.name) f.name = 'Bitte geben Sie Ihren Namen ein.';
  else if (d.name.length > MAX.name) f.name = tooLong(MAX.name);
  if (!d.firma) f.firma = 'Bitte geben Sie Ihre Firma an.';
  else if (d.firma.length > MAX.firma) f.firma = tooLong(MAX.firma);
  if (!d.email) f.email = 'Bitte geben Sie Ihre E-Mail-Adresse ein.';
  else if (d.email.length > MAX.email || !EMAIL.test(d.email)) f.email = 'Bitte prüfen Sie die E-Mail-Adresse, zum Beispiel name@firma.de.';
  if (d.telefon && (d.telefon.length > MAX.telefon || !TEL.test(d.telefon))) f.telefon = 'Bitte geben Sie die Telefonnummer nur mit Ziffern, Leerzeichen und + - / ( ) an.';
  if (!d.nachricht) f.nachricht = 'Bitte schreiben Sie uns kurz, worum es geht.';
  else if (d.nachricht.length > MAX.nachricht) f.nachricht = tooLong(MAX.nachricht);
  if (!d.einwilligung) f.einwilligung = 'Bitte stimmen Sie zu, damit wir Ihre Anfrage bearbeiten dürfen.';
  if (!ANLAGEN.includes(d.anlage)) d.anlage = '';
  if (!ANLIEGEN.includes(d.anliegen)) d.anliegen = '';
  return { d, f };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(res, 405, { error: 'method_not_allowed' });
  }

  let body;
  try {
    body = await readBody(req);
    if (Buffer.isBuffer(body)) body = body.toString('utf8');
    if (typeof body === 'string') body = body ? JSON.parse(body) : {};
  } catch (e) {
    return reply(res, 400, { error: 'invalid_json' });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(res, 400, { error: 'invalid_json' });

  // Honeypot: Bots füllen das versteckte Feld aus. Wir tun so, als wäre alles gut, senden aber nichts.
  if (str(body.website)) return reply(res, 200, { ok: true });

  const { d, f } = validate(body);
  if (Object.keys(f).length) return reply(res, 400, { error: 'invalid', fields: f });

  const key = process.env.RESEND_API_KEY;
  const to = (process.env.ANFRAGE_EMPFAENGER || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!key || !to.length) return reply(res, 503, { error: 'not_configured' });
  const from = process.env.ANFRAGE_ABSENDER || 'Q.R.S AI Webseite <onboarding@resend.dev>';

  const text = [
    'Neue Anfrage über die Q.R.S AI-Webseite',
    '',
    'Name: ' + d.name,
    'Firma: ' + d.firma,
    'E-Mail: ' + d.email,
    'Telefon: ' + (d.telefon || '–'),
    'Art der Anlage: ' + (d.anlage || '–'),
    'Anliegen: ' + (d.anliegen || '–'),
    '',
    'Nachricht:',
    d.nachricht,
    '',
    'Einwilligung zur Verarbeitung: ja'
  ].join('\n');

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to,
        reply_to: d.email,
        subject: oneLine('Neue Anfrage über qrs-ai: ' + d.firma).slice(0, 200),
        text
      })
    });
    if (!r.ok) {
      console.error('Anfrage: E-Mail-Versand fehlgeschlagen, Status ' + r.status);
      return reply(res, 502, { error: 'send_failed' });
    }
    return reply(res, 200, { ok: true });
  } catch (e) {
    console.error('Anfrage: E-Mail-Dienst nicht erreichbar');
    return reply(res, 502, { error: 'send_failed' });
  }
};
