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
  // 678/673: de vragen en letters van een route-speurtocht uit de opslag (na herladen). Klopt de vorm niet, dan is er niets.
  function schoonSp(x) {
    var lijst = function (l) { return Array.isArray(l) && l.every(function (k) { return typeof k === 'string'; }); };
    if (!x || typeof x.woord !== 'string' || !Array.isArray(x.volgorde) || x.volgorde.length !== x.woord.length || !lijst(x.open) || !x.stand || typeof x.stand !== 'object') return null;
    return { woord: x.woord, volgorde: x.volgorde.map(Number), open: x.open.slice(), stand: Object.assign({}, x.stand) };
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
  function verse() { return { v: 1, stop: 0, stap: 'intro', trede: 0, af: {}, per: {}, klok: false, sec: 0, naam: '', zei: '', klaar: 0 }; }
  function schoonTekst(t, n) { return String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
  function schoon(x, stops) {   // wat er in de opslag stond: klopt het niet, dan is er geen tocht
    if (!x || x.v !== 1 || !(x.stop >= 0 && x.stop < stops.length) || x.stop % 1 || STAPPEN.indexOf(x.stap) < 0) return null;
    var uit = verse();
    uit.stop = x.stop; uit.stap = x.stap; uit.trede = Math.max(0, Math.min(9, Math.floor(Number(x.trede) || 0))); uit.klok = x.klok === true;
    uit.sec = Math.max(0, Math.min(86400, Math.floor(Number(x.sec) || 0))); uit.naam = schoonTekst(x.naam, 40); uit.zei = schoonTekst(x.zei, 200); uit.klaar = x.klaar > 0 && x.klaar < 1e14 ? Math.floor(x.klaar) : 0;
    stops.forEach(function (s) { var a = x.af && x.af[s.id]; if (a === 'goed' || a === 'gezien' || a === 'over') uit.af[s.id] = a; var p = x.per && x.per[s.id]; if (a && p && p[0] >= 0 && p[1] >= 0) uit.per[s.id] = [Math.min(86400, Math.floor(p[0])), Math.min(9, Math.floor(p[1]))]; });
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
  // ---- 678/582: punten, alleen met de klok aan. Precies de streeftijd geeft het meest; te snel kost evenveel als te langzaam, dus haasten
  // helpt niet. Dezelfde telling en dezelfde code als in de gewone gids (server/groepstocht.js; de toets vergelijkt ze).
  var STREEF_S = 90, ALFABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  function punten(st) {
    return Object.keys(st.af).reduce(function (n, k) {
      var p = st.per[k]; if (st.af[k] !== 'goed' || !p) return n;
      return n + Math.max(0, Math.round(100 * (1 - Math.abs(p[0] - STREEF_S) / STREEF_S))) + Math.max(0, 100 - 25 * p[1]);
    }, 0);
  }
  function code(p, n) {
    var h = vinger(p + ':' + n), uit = '', i;
    for (i = 0; i < 3; i++) { uit += ALFABET[p % 31]; p = Math.floor(p / 31); }
    for (i = 0; i < 2; i++) { uit += ALFABET[h % 31]; h = Math.floor(h / 31); }
    return uit;
  }
  function uitCode(t, n) {   // null = geen code van deze speurtocht
    var c = String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, ''), p = 0, i;
    if (c.length !== 5) return null;
    for (i = 2; i >= 0; i--) { var k = ALFABET.indexOf(c[i]); if (k < 0) return null; p = p * 31 + k; }
    return code(p, n) === c ? p : null;
  }
  function schoonBord(l) { return (Array.isArray(l) ? l : []).filter(function (x) { return x && x.punten >= 0 && schoonTekst(x.naam, 40); }).map(function (x) { return { naam: schoonTekst(x.naam, 40), punten: Math.floor(x.punten) }; }).sort(function (a, b) { return b.punten - a.punten; }).slice(0, 12); }

  // ---- 678/582: zelf een speurtocht maken. Een opdracht is een plek uit de gids ({ k: sleutel van het verhaal }: verhaal en vraag komen van
  // ons, in elke taal) of helemaal van jezelf ({ n naam, p [lat, lon] of leeg, t verhaal, s vraag|doe|foto, v opdracht, a antwoorden, h hint }).
  var MAX = { stops: 12, tochten: 12, link: 60000, lang: 8000 };
  function schoonOpdracht(x, bestaat) {
    if (!x) return null;
    if (typeof x.k === 'string') return bestaat(x.k) ? { k: x.k } : null;
    var o = { n: schoonTekst(x.n, 60), p: null, t: schoonTekst(x.t, 600), s: ['vraag', 'doe', 'foto'].indexOf(x.s) >= 0 ? x.s : 'vraag', v: schoonTekst(x.v, 240), a: schoonTekst(x.a, 120), h: schoonTekst(x.h, 160) };
    if (Array.isArray(x.p) && Math.abs(x.p[0]) <= 90 && Math.abs(x.p[1]) <= 180) o.p = [Math.round(x.p[0] * 1e5) / 1e5, Math.round(x.p[1] * 1e5) / 1e5];
    return o.n && o.v && (o.s !== 'vraag' || plat(o.a.split(/[;,]/)[0])) ? o : null;   // zonder naam, opdracht of antwoord kan niemand hem spelen
  }
  function schoonEigen(x, bestaat) {
    if (!x || !Array.isArray(x.stops)) return null;
    return { id: typeof x.id === 'string' && /^[a-z0-9-]{1,40}$/.test(x.id) ? x.id : '', titel: schoonTekst(x.titel, 60) || 'Mijn speurtocht', woord: schoonWoord(x.woord), slotzin: schoonTekst(x.slotzin, 200), stops: x.stops.slice(0, MAX.stops).map(function (o) { return schoonOpdracht(o, bestaat); }).filter(Boolean) };
  }
  function schoonWoord(t) { return String(t || '').toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '').slice(0, MAX.stops); }
  // Het woord past alleen als het precies zoveel letters heeft als er opdrachten zijn; anders kiest de app er een van de goede lengte.
  function woordVoor(e, taal) { var n = e.stops.length; return e.woord.length === n ? e.woord : n >= MIN_LETTERS && n <= MAX_LETTERS ? WOORDEN[getaal(taal)][n - MIN_LETTERS] : ''; }
  function naarTocht(e, taal, haal) {   // -> dezelfde vorm als de groepstocht; haal(k) geeft { naam, lat, lon, tekst: [nl, de, en], bron, vraag }
    var d = function (t) { return [t, t, t]; }, w = woordVoor(e, taal), plek = hussel(e.stops.map(function (_, i) { return i; }), 'e' + e.id + w);
    return { eigen: true, titel: d(e.titel), intro: [], woord: w, slot: null, slotzin: e.slotzin ? d(e.slotzin) : null, onthuld: [], stops: e.stops.map(function (o, i) {
      var id = 'e' + (i + 1), l = w ? w[plek[i]] : '', q = o.k ? haal(o.k) : null;
      if (q) return { id: id, naam: d(q.naam), plek: { lat: q.lat, lon: q.lon }, ga: null, tekst: [q.tekst], bron: q.bron, letter: l, positie: plek[i] + 1, vraag: { soort: 'keuze', v: TALEN.map(function (t) { return q.vraag[t][0]; }), a: TALEN.map(function (t) { return q.vraag[t].slice(1); }) } };
      return { id: id, naam: d(o.n), plek: o.p ? { lat: o.p[0], lon: o.p[1] } : null, ga: null, tekst: o.t ? [d(o.t)] : [], bron: [], letter: l, positie: plek[i] + 1,
        vraag: o.s === 'vraag' ? { soort: 'typ', v: d(o.v), goed: o.a.split(/[;,]/).filter(plat), hints: o.h ? [d(o.h)] : [], opl: d(o.a.split(/[;,]/)[0].trim()) } : { soort: o.s, v: d(o.v) } };
    }) };
  }
  // Plekken zoeken: de dichtste bij het begin, elke plek een keer, en dan in een volgorde die je loopt (steeds de dichtstbijzijnde).
  function meters(a, b) { var x = (b.lon - a.lon) * Math.cos(a.lat * Math.PI / 180) * 111320, y = (b.lat - a.lat) * 110540; return Math.hypot(x, y); }
  // Niet als plek om naartoe te lopen: de naam of het verhaal hoort bij een stuk van een route, niet bij een punt (met de hand gelezen, 24 dec).
  var GEEN_ZOEKPLEK = ['w1-haventerug', 'w1-bocht', 'w2-laatstedijk', 'w2-stuwwal', 'w2-weidevogels1', 'w3-warns2', 'a1-kustdijk', 'b1-kanaal2', 'b2-lutsm2',
    'w3-steenkist', 'w3-vredestemp', 'f3-wylde2', 'w1-tjasker'];   // deze vier staan in de gids kilometers naast hun echte plek
  function zoekPlekken(lijst, begin, n, straal) {
    var bij = lijst.filter(function (p) { return GEEN_ZOEKPLEK.indexOf(String(p.k).split('#')[0]) < 0; }).map(function (p) { return { p: p, m: meters(begin, p) }; }).filter(function (x) { return x.m <= straal; }).sort(function (a, b) { return a.m - b.m; }), uit = [], nu = begin, rij = [];
    bij.forEach(function (x) { if (uit.length < n && uit.every(function (q) { return meters(q, x.p) > 60 && (!q.naam || q.naam !== x.p.naam); })) uit.push(x.p); });
    while (uit.length) { uit.sort(function (a, b) { return meters(nu, a) - meters(nu, b); }); nu = uit.shift(); rij.push(nu); }
    return rij;
  }
  // 678/635: hoe ver en hoe lang een zelfgemaakte speurtocht ongeveer is. Gemeten in rechte lijn van plek tot plek, met een
  // derde erbij voor de bochten, en zeven minuten per opdracht (lezen en puzzelen). Zo komt de groepstocht (8 opdrachten, 2 km)
  // op ongeveer anderhalf uur uit. Een plek zonder punt op de kaart telt alleen in de tijd mee.
  var OMWEG = 1.3, LOOP_M_PER_MIN = 70, MIN_PER_OPDRACHT = 7, TIJDEN = [30, 60, 120, 240];
  function schatting(plekken) {
    var m = 0, vorige = null;
    plekken.forEach(function (p) { if (!p) return; if (vorige) m += meters(vorige, p) * OMWEG; vorige = p; });
    return { meter: Math.round(m), minuten: Math.round(m / LOOP_M_PER_MIN + plekken.length * MIN_PER_OPDRACHT) };
  }
  function rondMin(min) { return Math.max(10, Math.round(min / 10) * 10); }
  // Zo veel plekken als er in je tijd passen (een tiende erover mag), bij wat er al staat. Altijd minstens een als er plek is.
  function plekkenVoorTijd(minuten, bestaand, lijst, begin, ruimte, straal) {
    var beste = zoekPlekken(lijst, begin, Math.min(1, ruimte), straal);
    for (var n = 2; n <= ruimte; n++) { var q = zoekPlekken(lijst, begin, n, straal); if (q.length < n || schatting(bestaand.concat(q)).minuten > minuten * 1.1) break; beste = q; }
    return beste;
  }
  // 678/635: het monument dat hoort bij deze plek: het verhaal noemt een rijksmonumentnummer en dat monument staat op minder dan
  // 60 meter. `lijst` = de monumenten van de kaartlaag: [lon x 1e5, lat x 1e5, nummer, naam].
  function isMonument(stop, lijst) {
    var nrs = {}; (stop.verhalen || []).forEach(function (v) { (v.bron || []).forEach(function (b) { var m = /(?:monumenten\/|monument )(\d{3,7})/i.exec(b); if (m && /monument/i.test(b)) nrs[m[1]] = 1; }); });
    return lijst.some(function (q) { return nrs[q[2]] && meters(stop, { lat: q[1] / 1e5, lon: q[0] / 1e5 }) <= 60; });
  }
  // 678/635: een regel aan het eind van een rit bij 10, 25 en 50 plekken. `al` = de hoogste die al gezegd is. 0 = niets zeggen.
  var MIJLPALEN = [10, 25, 50];
  function mijlpaal(aantal, al) { var h = MIJLPALEN.filter(function (n) { return aantal >= n; }).pop() || 0; return h > (Number(al) || 0) ? h : 0; }
  function plekkenGehoord(gehoord) { var g = {}; Object.keys(gehoord || {}).forEach(function (k) { if (gehoord[k]) g[k.split('#')[0]] = 1; }); return Object.keys(g).length; }
  // Een vrolijke tekening als het woord gekraakt is: zon, vlag en letterblokjes. Stil, zonder gezicht; de kleuren komen uit stijl.css.
  var TEKENING = '<svg viewBox="0 0 220 120" width="220" height="120" role="img" aria-label="Een tekening van een vlag en een zon">'
    + '<g fill="none" stroke="var(--blauw)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="172" cy="34" r="17"/>'
    + '<path d="M172 6v5M172 57v5M144 34h5M195 34h5M152 14l4 4M188 50l4 4M192 14l-4 4M156 50l-4 4"/><path d="M52 112V14"/><path d="M52 16h58l-14 17 14 17H52"/>'
    + '<path d="M8 112h204"/><rect x="72" y="80" width="30" height="30" rx="4"/><rect x="108" y="80" width="30" height="30" rx="4"/><rect x="144" y="80" width="30" height="30" rx="4"/>'
    + '<path d="M80 96l5 6 9-12M116 96l5 6 9-12M152 96l5 6 9-12"/></g></svg>';
  function pakLink(e) { return btoa(unescape(encodeURIComponent(JSON.stringify({ titel: e.titel, woord: e.woord, slotzin: e.slotzin || undefined, stops: e.stops })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function leesLink(t, bestaat) {   // null = kapot
    if (!t || t.length > MAX.link || !/^[\w-]+$/.test(t)) return null;
    try { var e = schoonEigen(JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/'))))), bestaat); return e && e.stops.length ? e : null; } catch (f) { return null; }
  }
  // 678/625: op de eindkaart een teken per opdracht. De vorm zegt het, niet de kleur.
  var STIP = { goed: '\u25CF', gezien: '\u25D0', over: '\u25CB' }, STIP_WOORD = { goed: 'zelf opgelost', gezien: 'antwoord bekeken', over: 'overgeslagen' };
  function stippen(stops, st) { return stops.map(function (s) { var h = st.af[s.id] || 'over'; return { hoe: h, teken: STIP[h], woord: STIP_WOORD[h] }; }); }
  function tijd(sec) { var m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  var WIND = ['noorden', 'noordoosten', 'oosten', 'zuidoosten', 'zuiden', 'zuidwesten', 'westen', 'noordwesten'];
  function kant(a, b) { var x = (b.lon - a.lon) * Math.cos(a.lat * Math.PI / 180), y = b.lat - a.lat; return WIND[Math.round(((Math.atan2(x, y) * 180 / Math.PI + 360) % 360) / 45) % 8]; }
  // 678/629: tien zinnen achter elkaar leest niemand hardop voor: stukjes van hoogstens drie zinnen. Er verandert geen letter.
  function alineas(t) {
    var z = [], nu = '';   // geen (?<=...): dat kent een oudere iPhone niet, en dan laadt het hele bestand niet
    String(t || '').split(' ').forEach(function (w, i, alle) {
      nu += (nu ? ' ' : '') + w;
      if (/[a-z0-9)][.!?]["'\u201d]?$/.test(w) && (i === alle.length - 1 || /^["'\u201c]?[A-Z]/.test(alle[i + 1]))) { z.push(nu); nu = ''; }
    });
    if (nu) z.push(nu);
    var uit = [];
    if (z.length <= 4) return [String(t || '')];
    for (var i = 0; i < z.length; i += 3) uit.push(z.slice(i, i + 3).join(' '));
    if (uit.length > 1 && z.length % 3 === 1) { var l = uit.pop(); uit[uit.length - 1] += ' ' + l; }
    return uit;
  }
  var api = { TIJDEN: TIJDEN, schatting: schatting, rondMin: rondMin, plekkenVoorTijd: plekkenVoorTijd, isMonument: isMonument, mijlpaal: mijlpaal, plekkenGehoord: plekkenGehoord, TEKENING: TEKENING, alineas: alineas, WOORDEN: WOORDEN, MIN_LETTERS: MIN_LETTERS, MAX_LETTERS: MAX_LETTERS, WIND: WIND, een: een, begin: begin, schoonSp: schoonSp, gehoord: gehoord, klaar: klaar, aantal: aantal, letters: letters, af: af, keuzes: keuzes, magVraag: magVraag,
    verse: verse, schoon: schoon, klopt: klopt, hulp: hulp, zonderAntwoord: zonderAntwoord, letterRij: letterRij, volgende: volgende, slotTekst: slotTekst, tijd: tijd, stippen: stippen, punten: punten, code: code, uitCode: uitCode, schoonBord: schoonBord, MAX: MAX, schoonOpdracht: schoonOpdracht, schoonEigen: schoonEigen, schoonWoord: schoonWoord, woordVoor: woordVoor, naarTocht: naarTocht, zoekPlekken: zoekPlekken, GEEN_ZOEKPLEK: GEEN_ZOEKPLEK, pakLink: pakLink, leesLink: leesLink, kant: kant, schoonTekst: schoonTekst, plat: plat };
  if (typeof module === 'object' && module.exports) module.exports = api; else wortel.LRSpeur = api;
})(typeof window !== 'undefined' ? window : globalThis);
