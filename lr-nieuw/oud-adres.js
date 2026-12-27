// Luisterroute (proef), 678/730: de adressen en de gegevens van de OUDE app begrijpen, voor de overstap.
// Dit bestand laadt voor app.js en herschrijft een oud adres naar een adres dat app.js al kent (#naar=, #tocht=, #r=, #speurtocht).
// Zo hoeft app.js niets van de oude app te weten.
// Alles wat uit een adres of uit de opslag komt is onbetrouwbaar: nakijken, begrenzen, en nooit als HTML in de pagina.
// Van de oude gegevens (taal, favorieten) wordt alleen gelezen: er wordt niets gewist of veranderd.
(function (wortel) {
  'use strict';
  var MAX_CODE = 60000, MAX_Q = 80, MIN_Q = 2;
  var OUD_TAAL = 'taal', OUD_FAV = 'favorieten', STERREN = 'lrnieuw_sterren', STERREN_KLAAR = 'lrnieuw_oud_sterren';
  var ONBEKEND = 'Dit oude adres kent de nieuwe app niet. Je bent bij het begin.';
  var UIT_OUD = 'Deze speurtocht komt uit de oude app.';
  var ANDERE_LETTERS = 'Het eindwoord paste niet bij het aantal opdrachten. De letters werken daarom anders. Jouw woord staat aan het eind.';
  var NIET_ALLES = 'Niet alles kon precies mee. Kijk de opdrachten na voor je speelt.';
  // wat de oude app zelf zei bij een opdracht zonder vraag
  var GEEN_VRAAG = 'Kijk hier samen goed rond.';

  function kaal(t) { return String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f\u2028\u2029<>]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function plat(t) { return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ''); }

  // ?q=... (ook delen vanuit een andere app: title, text, url), in dezelfde volgorde als de oude app. '' = niets om te zoeken.
  function zoekvraag(search) {
    var p, q;
    try { p = new URLSearchParams(String(search || '').slice(0, 4000)); } catch (e) { return ''; }
    q = p.get('q') || p.get('text') || p.get('title') || '';
    if (/^\s*https?:\/\//i.test(q)) q = p.get('title') || '';
    q = kaal(q).slice(0, MAX_Q).trim();
    return q.length < MIN_Q || /^https?:\/\//i.test(q) ? '' : q;
  }
  function zonderZoek(search) {
    var p;
    try { p = new URLSearchParams(search); } catch (e) { return ''; }
    ['q', 'text', 'title', 'url'].forEach(function (k) { p.delete(k); });
    var s = p.toString();
    return s ? '?' + s : '';
  }

  // De link van een eigen speurtocht uit de oude app (server/eigentocht.js) in de vorm van de nieuwe (speurtocht.js).
  // -> null = kapot, anders { tocht, andereLetters, nietAlles }
  function vanOudeTocht(code, geenVraag) {
    var net = String(code || ''), rauw;
    if (net.length > MAX_CODE) return null;
    // net als de oude app: een punt of regeleinde dat een chatprogramma erachter plakte telt niet mee
    net = net.replace(/-/g, '+').replace(/_/g, '/').replace(/%[0-9A-Fa-f]{2}/g, '').replace(/[^A-Za-z0-9+/]/g, '');
    try { rauw = JSON.parse(decodeURIComponent(escape(wortel.atob(net)))); } catch (e) { return null; }
    if (!rauw || typeof rauw !== 'object' || Number(rauw.v) > 1 || !Array.isArray(rauw.stops)) return null;
    var titel = kaal(rauw.titel).slice(0, 60);
    if (!titel) return null;
    var nietAlles = false, letters = '';
    // een veld: opschonen en begrenzen; verandert er meer dan witruimte, dan zeggen we dat
    function veld(x, max) {
      var was = String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, max).trim(), is = kaal(x).slice(0, max).trim();
      if (is !== was) nietAlles = true;
      return is;
    }
    var stops = [];
    rauw.stops.slice(0, 12).forEach(function (s) {
      if (!s || typeof s !== 'object') return;
      var naam = veld(s.naam, 60);
      if (!naam) return;
      var soort = s.soort === 'doe' || s.soort === 'foto' ? s.soort : 'vraag', antwoord = '';
      if (soort === 'vraag') {
        (Array.isArray(s.antwoorden) ? s.antwoorden : []).slice(0, 4).forEach(function (a) {
          // De nieuwe app knipt op komma en puntkomma. Een brede komma knipt niet en telt bij het nakijken net zo.
          var t = veld(a, 60).replace(/,/g, '\uFF0C').replace(/;/g, '\uFF1B');
          if (!t) return;
          var samen = antwoord ? antwoord + '; ' + t : t;
          if (!plat(t) || samen.length > 120) { nietAlles = true; return; }
          antwoord = samen;
        });
        if (!antwoord) soort = 'doe';
      }
      var o = { n: naam, p: null, t: veld(s.verhaal, 600), s: soort, v: veld(s.vraag, 200) || geenVraag || GEEN_VRAAG, a: antwoord, h: '' };
      var lat = Number(s.lat), lon = Number(s.lon);
      if (s.lat != null && s.lon != null && isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) o.p = [Math.round(lat * 1e5) / 1e5, Math.round(lon * 1e5) / 1e5];
      var letter = String(s.letter || '').slice(0, 1).toUpperCase();
      if (/[A-Z]/.test(letter)) letters += letter;
      stops.push(o);
    });
    if (!stops.length) return null;
    // Het woord: de nieuwe app neemt het alleen als het precies zoveel letters heeft als er opdrachten zijn.
    var slot = veld(rauw.slotwoord, 60).toUpperCase(), bedoeld = slot || letters;
    var woord = bedoeld.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '');
    var past = /^[A-Z]+$/.test(woord) && woord.length === stops.length;
    var andereLetters = !!bedoeld && !past;
    return { tocht: { titel: titel, woord: past ? woord : '', slotzin: andereLetters ? bedoeld : '', stops: stops }, andereLetters: andereLetters, nietAlles: nietAlles };
  }

  // De adressen voor wie iets betaald heeft, en het hulpadres. Alleen een bouw met een extra laag (__lrHaak) kent ze.
  var KOPERS = /^#(gd=[a-f0-9]{16}|[ks]=[^&]{4,160}|diag)$/;

  // Kent de nieuwe app dit hekje?
  function bekend(hash, kopers, leesPin) {
    if (/^#(tocht=|naar=|rit=|route=|speurtocht$)/.test(hash) || /^#r=[a-z0-9-]{1,80}$/.test(hash)) return true;
    if (/^#pin=/.test(hash)) return !leesPin || !!leesPin(hash);
    return !!kopers && KOPERS.test(hash);
  }

  // Een oud adres -> { hash, search, zin, tocht }: wat er in het adres moet komen en wat we erbij zeggen.
  function vertaal(pad, search, hash, o) {
    var uit = { hash: hash || '', search: search || '', zin: '', tocht: null };
    if (uit.hash === '#') uit.hash = '';
    if (/[?&](q|text|title|url)=/.test(uit.search)) {
      var q = zoekvraag(uit.search);
      uit.search = zonderZoek(uit.search);
      if (!uit.hash && q) uit.hash = '#naar=' + encodeURIComponent(q);
    }
    if (!uit.hash && /\/groep\/?$/.test(pad || '')) uit.hash = '#speurtocht';
    var t = /^#(?:.*&)?t=([^&]*)/.exec(uit.hash);
    if (t) {
      var x = vanOudeTocht(t[1], o.geenVraag);
      // kapot: app.js zegt zelf al dat de link niet klopt
      uit.hash = '#tocht=' + (x ? o.pakLink(x.tocht) : 'kapot');
      uit.tocht = x;
      return uit;
    }
    if (/^#r=/i.test(uit.hash)) uit.hash = '#r=' + uit.hash.slice(3).toLowerCase().replace(/\/+$/, '');
    if (uit.hash && !bekend(uit.hash, o.kopers, o.leesPin)) { uit.hash = ''; uit.zin = ONBEKEND; }
    return uit;
  }

  // De oude favorieten zijn nummers van plekken; de nieuwe sterren zijn nummers van verhalen ("plek#nr").
  function oudeSterren(favorieten, stops) {
    var uit = [];
    (Array.isArray(favorieten) ? favorieten.slice(0, 500) : []).forEach(function (id) {
      var s = typeof id === 'string' && stops.filter(function (q) { return q.id === id; })[0];
      if (s) (s.verhalen || []).forEach(function (v) { if (!v.stop) uit.push(s.id + '#' + v.nr); });
    });
    return uit;
  }

  var api = { zoekvraag: zoekvraag, vanOudeTocht: vanOudeTocht, bekend: bekend, vertaal: vertaal, oudeSterren: oudeSterren, ONBEKEND: ONBEKEND, UIT_OUD: UIT_OUD, ANDERE_LETTERS: ANDERE_LETTERS, NIET_ALLES: NIET_ALLES, GEEN_VRAAG: GEEN_VRAAG };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  wortel.LROudAdres = api;

  // ---- in de browser ----
  var doc = wortel.document;
  function lees(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function bewaar(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* dan alleen nu */ } }

  // De oude taalkeuze, alleen als de nieuwe nog niets koos. Dit moet voor app.js de taal bepaalt.
  var taalSleutel = wortel.LRTaalScherm.SLEUTEL;
  if (!lees(taalSleutel) && wortel.LRTaal.een(lees(OUD_TAAL))) bewaar(taalSleutel, lees(OUD_TAAL));
  function taal() { var t = lees(taalSleutel); return wortel.LRTaal.een(t) ? t : 'nl'; }

  function zin(t) { var p = doc.createElement('p'); p.className = 'klein'; p.textContent = t; return p; }
  var melding = null, bijTocht = doc.createElement('div');
  bijTocht.id = 'krijgOud';
  var maat = doc.getElementById('krijgMaat');
  if (maat) maat.parentNode.insertBefore(bijTocht, maat.nextSibling);
  function weg() { if (melding) melding.remove(); melding = null; }
  doc.addEventListener('click', weg, true);

  function kijk() {
    var loc = wortel.location, loopt = wortel.__lrNieuw && wortel.__lrNieuw.nu().loopt;
    if (loopt) return;   // tijdens een rit doet een link niets
    // de extra laag laadt na app.js: bij zo'n adres kijken we pas als alles er is
    if (KOPERS.test(loc.hash) && doc.readyState === 'loading') { doc.addEventListener('DOMContentLoaded', kijk, { once: true }); return; }
    var u = vertaal(loc.pathname, loc.search, loc.hash, { geenVraag: wortel.LRTaal.maak([], taal()).zin(GEEN_VRAAG), pakLink: wortel.LRSpeur.pakLink, kopers: !!wortel.__lrHaak, leesPin: wortel.Trekkerroute && wortel.Trekkerroute.leesPin });
    bijTocht.replaceChildren();
    if (u.tocht) {
      bijTocht.appendChild(zin(UIT_OUD));
      if (u.tocht.andereLetters) bijTocht.appendChild(zin(ANDERE_LETTERS));
      if (u.tocht.nietAlles) bijTocht.appendChild(zin(NIET_ALLES));
    }
    var oudeHash = loc.hash === '#' ? '' : loc.hash;
    if (u.hash !== oudeHash || u.search !== loc.search) {
      try { history.replaceState(history.state, '', loc.pathname + u.search + u.hash); } catch (e) { /* dan blijft het adres staan */ }
    }
    if (u.zin) {
      weg();
      melding = zin(u.zin); melding.id = 'oudZin'; melding.setAttribute('role', 'status'); melding.style.margin = '8px 16px';
      doc.body.insertBefore(melding, doc.body.firstChild);
    }
  }

  // De oude favorieten een keer overnemen. Lukt het laden niet, dan proberen we het een volgende keer weer.
  function sterrenOver() {
    var fav;
    if (lees(STERREN_KLAAR)) return;
    try { fav = JSON.parse(lees(OUD_FAV) || 'null'); } catch (e) { return; }
    if (!Array.isArray(fav) || !fav.length) return;
    fetch('data.json').then(function (r) { if (!r.ok) throw new Error('data'); return r.json(); }).then(function (d) {
      var S = wortel.LRSpullen, nu;
      try { nu = JSON.parse(lees(STERREN) || '[]'); } catch (e) { nu = []; }
      var l = S.schoonSterren(S.schoonSterren(nu).concat(oudeSterren(fav, d.stops)));
      localStorage.setItem(STERREN, JSON.stringify(l));
      localStorage.setItem(STERREN_KLAAR, '1');
    }).catch(function () { /* volgende keer */ });
  }

  wortel.addEventListener('hashchange', kijk);   // voor die van app.js, want dit bestand laadt eerder
  kijk();
  sterrenOver();
})(typeof window !== 'undefined' ? window : globalThis);
