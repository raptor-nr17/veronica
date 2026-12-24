// Luisterroute (proef): de speurtocht (678/581). Rekent alleen: geen scherm, geen opslag, geen netwerk, geen toeval en geen klok.
// Twee soorten. VRAGEN op een route: bij elk verhaal dat je hoorde een vraag, en elke vraag geeft een letter van een woord.
// DE GROEPSTOCHT: acht opdrachten door Stavoren. De uitweg is altijd gratis: een hint, het antwoord of overslaan kost niets.
(function (wortel) {
  'use strict';
  var TALEN = ['nl', 'de', 'en'];
  var WOORDEN = {
    nl: ['KEI', 'BOOT', 'HAVEN', 'VISSER', 'KLIPPER', 'SCHIPPER', 'VUURTOREN', 'KOMPASROOS'],
    de: ['SEE', 'BOOT', 'HAFEN', 'SEGLER', 'MATROSE', 'SCHIFFER', 'SEGELBOOT', 'LEUCHTTURM'],
    en: ['SEA', 'BOAT', 'SHORE', 'SAILOR', 'HARBOUR', 'SAILBOAT', 'ANCHORAGE', 'LIGHTHOUSE']
  };
  var MIN_LETTERS = 3, MAX_LETTERS = 10, STIL_MS = 7 / 3.6;   // boven wandeltempo geen vraag op het scherm
  function vinger(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
  function hussel(lijst, zaad) {   // steeds dezelfde volgorde bij hetzelfde zaad
    return lijst.map(function (x, i) { return { x: x, s: vinger(zaad + ':' + i) }; }).sort(function (a, b) { return a.s - b.s; }).map(function (q) { return q.x; });
  }
  function getaal(taal) { return TALEN.indexOf(taal) >= 0 ? taal : 'nl'; }
  function een(drie, taal) { return drie[TALEN.indexOf(getaal(taal))]; }

  // ---- vragen op een route. n = hoeveel vragen deze rit heeft. Te weinig voor een woord = alleen vragen, zonder letters.
  function begin(taal, n, zaad) {
    var l = Math.min(MAX_LETTERS, n), w = l < MIN_LETTERS ? '' : WOORDEN[getaal(taal)][l - MIN_LETTERS];
    return { woord: w, volgorde: hussel(w.split('').map(function (_, i) { return i; }), 'w' + zaad), open: [], stand: {} };
  }
  function gehoord(sp, k) { if (!sp.stand[k] && sp.open.indexOf(k) < 0) sp.open.push(k); }
  function weg(sp, k) { sp.open = sp.open.filter(function (x) { return x !== k; }); }
  function klaar(sp, k, hoe) { weg(sp, k); if (!sp.stand[k]) sp.stand[k] = hoe; }   // 'goed' (zelf) of 'gezien' (antwoord bekeken)
  function aantal(sp, hoe) { return Object.keys(sp.stand).filter(function (k) { return !hoe || sp.stand[k] === hoe; }).length; }
  function letters(sp) { var n = aantal(sp), aan = sp.volgorde.slice(0, n); return sp.woord.split('').map(function (c, i) { return aan.indexOf(i) >= 0 ? c : ''; }); }
  function af(sp) { return !!sp.woord && aantal(sp) >= sp.woord.length; }
  function keuzes(vraag, zaad) { return hussel([0, 1, 2], zaad).map(function (i) { return { tekst: vraag[i + 1], goed: i === 0 }; }); }
  // Mag er nu een vraag op het scherm? Lopend altijd; anders alleen als we WETEN dat je stilstaat of langzaam gaat.
  function magVraag(vervoer, snelheid) { return typeof snelheid === 'number' && isFinite(snelheid) ? snelheid <= STIL_MS : vervoer === 'wandelen'; }

  // ---- de groepstocht. De stand: { v, stop, stap: 'intro'|'ga'|'lees'|'vraag'|'goed'|'slot'|'eind', trede, af: { g1: 'goed'|'gezien'|'over' }, klok, sec, naam, zei }
  var STAPPEN = ['intro', 'ga', 'lees', 'vraag', 'goed', 'slot', 'eind'];
  function verse() { return { v: 1, stop: 0, stap: 'intro', trede: 0, af: {}, klok: false, sec: 0, naam: '', zei: '' }; }
  function schoonTekst(t, n) { return String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
  function schoon(x, stops) {   // wat er in de opslag stond: klopt het niet, dan is er geen tocht
    if (!x || x.v !== 1 || !(x.stop >= 0 && x.stop < stops.length) || x.stop % 1 || STAPPEN.indexOf(x.stap) < 0) return null;
    var uit = verse();
    uit.stop = x.stop; uit.stap = x.stap; uit.trede = Math.max(0, Math.min(9, Math.floor(Number(x.trede) || 0))); uit.klok = x.klok === true;
    uit.sec = Math.max(0, Math.min(86400, Math.floor(Number(x.sec) || 0))); uit.naam = schoonTekst(x.naam, 40); uit.zei = schoonTekst(x.zei, 200);
    stops.forEach(function (s) { var a = x.af && x.af[s.id]; if (a === 'goed' || a === 'gezien' || a === 'over') uit.af[s.id] = a; });
    if ((uit.stap === 'slot' || uit.stap === 'eind') && stops.some(function (s) { return !uit.af[s.id]; })) return null;
    return uit;
  }
  function plat(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function klopt(vraag, antwoord) {
    var a = plat(antwoord); if (!a) return false;
    if (vraag.soort === 'tel') { var m = /\d+/.exec(a); return !!m && Math.abs(Number(m[0]) - vraag.getal) <= (vraag.marge || 0); }
    return vraag.goed.some(function (g) { var p = plat(g); return a === p || (p.length > 2 && (' ' + a + ' ').indexOf(' ' + p + ' ') >= 0); });
  }
  // Wat staat er na zoveel keer vragen of misgokken? Eerst de hints, dan het antwoord. Een foute gok zet ook een trede.
  function hulp(vraag, trede) { var h = vraag.hints || []; return { hints: h.slice(0, trede), nogHints: trede < h.length, antwoord: trede > h.length }; }
  function zonderAntwoord(vraag) { return vraag.soort === 'foto' || vraag.soort === 'doe'; }
  function letterRij(groep, st) { var r = groep.woord.split('').map(function () { return ''; }); groep.stops.forEach(function (s) { if (st.af[s.id]) r[s.positie - 1] = s.letter; }); return r; }
  function volgende(st, stops) {   // na een opdracht: de volgende, of het slot
    for (var i = 1; i <= stops.length; i++) { var j = (st.stop + i) % stops.length; if (!st.af[stops[j].id]) { st.stop = j; st.stap = 'ga'; st.trede = 0; return st; } }
    st.stap = 'slot'; st.trede = 0; return st;
  }
  function slotTekst(slot, zei) { var w = plat(zei).split(' '), raak = slot.woorden.filter(function (x) { return x.w.some(function (q) { var p = plat(q); return p.indexOf(' ') > 0 ? (' ' + w.join(' ') + ' ').indexOf(' ' + p + ' ') >= 0 : w.indexOf(p) >= 0; }); })[0]; return raak ? raak.tekst : slot.anders; }
  function tijd(sec) { var m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  var WIND = ['noorden', 'noordoosten', 'oosten', 'zuidoosten', 'zuiden', 'zuidwesten', 'westen', 'noordwesten'];
  function kant(a, b) { var x = (b.lon - a.lon) * Math.cos(a.lat * Math.PI / 180), y = b.lat - a.lat; return WIND[Math.round(((Math.atan2(x, y) * 180 / Math.PI + 360) % 360) / 45) % 8]; }
  var api = { WOORDEN: WOORDEN, MIN_LETTERS: MIN_LETTERS, MAX_LETTERS: MAX_LETTERS, WIND: WIND, een: een, begin: begin, gehoord: gehoord, klaar: klaar, aantal: aantal, letters: letters, af: af, keuzes: keuzes, magVraag: magVraag,
    verse: verse, schoon: schoon, klopt: klopt, hulp: hulp, zonderAntwoord: zonderAntwoord, letterRij: letterRij, volgende: volgende, slotTekst: slotTekst, tijd: tijd, kant: kant, schoonTekst: schoonTekst, plat: plat };
  if (typeof module === 'object' && module.exports) module.exports = api; else wortel.LRSpeur = api;
})(typeof window !== 'undefined' ? window : globalThis);
