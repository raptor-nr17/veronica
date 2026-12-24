// Luisterroute, de proef: BUS OF TREIN. Rekent alleen: geen scherm, geen netwerk, geen opslag, geen klok. De haltes en lijnen komen uit
// ovlijnen.json (OpenStreetMap, ODbL). Er staan GEEN vertrektijden in: of een lijn vandaag rijdt weten we niet.
(function (wortel) {
  'use strict';
  var K = typeof module === 'object' && module.exports ? require('./kern.js') : wortel.LRKern;
  var E5 = 100000;
  var BUURT_M = 3000, BUURT_MAX = 5, NAAM_MAX = 8;
  var BIJ_HALTE_M = 90;    // zo dicht bij de halte ben je er
  var LIJN_M = 200;        // zo ver van de lijn mag je plek zijn (een bus rijdt om een rotonde, een telefoon zit er naast)
  var VERHAAL_VOORUIT_M = 150, VERHAAL_ACHTER_M = 400;
  var PAS_M = 200;         // zo dicht bij de lijn hoort een halte; verder weg is hij niet te plaatsen

  function uitpakken(l) {   // [dlon, dlat, ...] in 1e-5 graad
    var x = 0, y = 0, uit = [];
    for (var i = 0; i < l.length; i += 2) { x += l[i]; y += l[i + 1]; uit.push({ lat: y / E5, lon: x / E5 }); }
    return uit;
  }
  function open(d) {
    var haltes = d.haltes.map(function (h, i) { return { i: i, naam: h[2], lat: h[0] / E5, lon: h[1] / E5 }; });
    var lijnen = d.lijnen.map(function (l, i) { return { i: i, soort: l.s, nr: l.n, net: l.w || '', van: l.v, naar: l.t, h: l.h, delen: l.l }; });
    var bij = haltes.map(function () { return []; });
    lijnen.forEach(function (l) { l.h.forEach(function (h) { if (bij[h].indexOf(l.i) < 0) bij[h].push(l.i); }); });
    return { haltes: haltes, lijnen: lijnen, bij: bij, stand: d.stand, naamsvermelding: d.naamsvermelding, licentie: d.licentie };
  }
  function plat(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  // Haltes zoeken op naam: elk woord moet in de naam staan; wat met het eerste woord begint gaat voor.
  function zoekNaam(d, q, plek) {
    var w = plat(q).split(' ').filter(Boolean);
    if (!w.length || plat(q).length < 2) return [];
    return d.haltes.filter(function (h) { var n = plat(h.naam); return d.bij[h.i].length && w.every(function (x) { return n.indexOf(x) >= 0; }); })
      .map(function (h) { return { h: h, m: plek ? K.afstandM(plek, h) : null, voor: plat(h.naam).indexOf(w[0]) === 0 ? 0 : 1 }; })
      .sort(function (a, b) { return a.voor - b.voor || (a.m || 0) - (b.m || 0) || a.h.naam.localeCompare(b.h.naam, 'nl'); })
      .slice(0, NAAM_MAX).map(function (x) { return { halte: x.h.i, naam: x.h.naam, meter: x.m }; });
  }
  function buurt(d, plek) {
    return d.haltes.filter(function (h) { return d.bij[h.i].length; }).map(function (h) { return { halte: h.i, naam: h.naam, meter: K.afstandM(plek, h) }; })
      .filter(function (x) { return x.meter <= BUURT_M; }).sort(function (a, b) { return a.meter - b.meter; }).slice(0, BUURT_MAX);
  }
  function sleutel(l) { return l.soort + '|' + l.nr + '|' + l.net; }
  function nrSorteer(a, b) { return (a.soort === 'trein' ? 0 : 1) - (b.soort === 'trein' ? 0 : 1) || (parseInt(a.nr.replace(/\D/g, ''), 10) || 0) - (parseInt(b.nr.replace(/\D/g, ''), 10) || 0) || a.nr.localeCompare(b.nr, 'nl'); }
  // De kanten op die je bij deze halte kunt: alleen als er na de halte nog een halte komt. Twee varianten met hetzelfde eind waarvan
  // de ene helemaal in de andere zit: alleen de lange.
  function richtingen(d, lijst, h) {
    var uit = lijst.map(function (i) {
      var l = d.lijnen[i], p = l.h.indexOf(h);
      if (p < 0 || p >= l.h.length - 1) return null;
      return { lijn: i, naar: l.naar, eind: d.haltes[l.h[l.h.length - 1]].naam, rest: l.h.slice(p + 1) };
    }).filter(Boolean).sort(function (a, b) { return b.rest.length - a.rest.length || a.lijn - b.lijn; });
    var houd = [];
    uit.forEach(function (r) {
      var dubbel = houd.some(function (x) { var j = 0; return x.naar === r.naar && r.rest.every(function (q) { var k = x.rest.indexOf(q, j); if (k < 0) return false; j = k + 1; return true; }); });
      if (!dubbel) houd.push(r);
    });
    // gelijke namen: zeg erbij waar hij langs gaat
    houd.forEach(function (r) {
      var gelijk = houd.filter(function (x) { return x.naar === r.naar; });
      if (gelijk.length < 2) return;
      var eigen = r.rest.filter(function (q) { return gelijk.every(function (x) { return x === r || x.rest.indexOf(q) < 0; }); });
      if (eigen.length) r.langs = d.haltes[eigen[Math.floor(eigen.length / 2)]].naam;
    });
    return houd.sort(function (a, b) { return a.naar.localeCompare(b.naar, 'nl'); });
  }
  function lijnenBij(d, h) {
    var groep = {};
    (d.bij[h] || []).forEach(function (i) { (groep[sleutel(d.lijnen[i])] = groep[sleutel(d.lijnen[i])] || []).push(i); });
    return Object.keys(groep).map(function (k) {
      var l = d.lijnen[groep[k][0]], r = richtingen(d, groep[k], h);
      return { sleutel: k, soort: l.soort, nr: l.nr, naarToe: r.map(function (x) { return x.naar; }).filter(function (n, i, a) { return a.indexOf(n) === i; }), richtingen: r };
    }).filter(function (g) { return g.richtingen.length; }).sort(nrSorteer);
  }
  function uitstappen(d, lijn, van) {
    var l = d.lijnen[lijn], p = l.h.indexOf(van);
    if (p < 0) return [];
    var heel = lijnMet(l.delen), m = plaats(heel.lijn, heel.cum, l.h.map(function (h) { return d.haltes[h]; })), gezien = {};
    return l.h.slice(p + 1).map(function (h, i) { return { halte: h, naam: d.haltes[h].naam, keer: i + 1, meter: m[p + 1 + i].meter }; })
      .filter(function (x) { if (x.halte === van || gezien[x.halte]) return false; gezien[x.halte] = 1; return x.meter > m[p].meter + 1; })
      .map(function (x) { return { halte: x.halte, naam: x.naam, keer: x.keer }; });
  }
  // De losse stukken aan elkaar. Tussen twee stukken zit een GAT: daar kennen we de weg niet (hij gaat buiten de kaart).
  function lijnMet(delen) {
    var lijn = [], gat = [];   // gat[i] = true: het stukje van punt i naar i+1 is geen echte weg
    delen.forEach(function (d) {
      var p = uitpakken(d);
      if (!p.length) return;
      if (lijn.length) gat[lijn.length - 1] = true;
      lijn = lijn.concat(p);
    });
    return { lijn: lijn, gat: gat, cum: K.cumulatief(lijn) };
  }
  // Waar elke halte langs de lijn ligt, in de volgorde van de rit: altijd vooruit. Geeft per halte { meter, naast }.
  function plaats(lijn, cum, punten) {
    var vanaf = 0;
    return punten.map(function (q) {
      var beste = null;
      for (var i = 0; i < lijn.length - 1; i++) {
        if (cum[i + 1] < vanaf - 1) continue;
        var o = K.opLijn([lijn[i], lijn[i + 1]], [cum[i], cum[i + 1]], q, cum[i]);
        if (beste && beste.afstand <= PAS_M && o.meter - beste.meter > 600) break;   // de lijn komt later nog eens langs: dat is de volgende keer
        if (!beste || o.afstand < beste.afstand) beste = o;
      }
      if (!beste) return { meter: vanaf, naast: Infinity };
      var meter = Math.max(vanaf, beste.meter);
      if (beste.afstand <= PAS_M) vanaf = meter;
      return { meter: meter, naast: beste.afstand };
    });
  }
  // De reis van `van` naar `naar` op deze lijn: het stuk lijn, de stukken voor de kaart, de haltes met hun plek langs de lijn.
  function reis(d, lijnNr, van, naar) {
    var l = d.lijnen[lijnNr], a = l.h.indexOf(van), b = a < 0 ? -1 : l.h.indexOf(naar, a + 1);
    if (b < 0) return null;
    var heel = lijnMet(l.delen), m = plaats(heel.lijn, heel.cum, l.h.map(function (h) { return d.haltes[h]; }));
    var begin = m[a].meter, eind = m[b].meter;
    if (!(eind > begin)) return null;
    function punt(meter) {
      var i = 0; while (i < heel.cum.length - 2 && heel.cum[i + 1] <= meter) i++;
      var t = heel.cum[i + 1] > heel.cum[i] ? (meter - heel.cum[i]) / (heel.cum[i + 1] - heel.cum[i]) : 0;
      return { lat: heel.lijn[i].lat + (heel.lijn[i + 1].lat - heel.lijn[i].lat) * t, lon: heel.lijn[i].lon + (heel.lijn[i + 1].lon - heel.lijn[i].lon) * t, i: i };
    }
    var p0 = punt(begin), p1 = punt(eind), lijn = [{ lat: p0.lat, lon: p0.lon }], gat = [];
    for (var i = p0.i + 1; i <= p1.i; i++) { gat[lijn.length - 1] = !!heel.gat[i - 1]; lijn.push(heel.lijn[i]); }
    gat[lijn.length - 1] = !!heel.gat[p1.i]; lijn.push({ lat: p1.lat, lon: p1.lon });
    var cum = K.cumulatief(lijn), stukken = [], gaten = [], nu = null;
    for (var j = 0; j < lijn.length - 1; j++) {
      var weg = !gat[j];
      if (!nu || nu.weg !== weg) { nu = { weg: weg, lijn: [lijn[j]] }; stukken.push(nu); }
      nu.lijn.push(lijn[j + 1]);
      if (!weg) gaten.push([cum[j], cum[j + 1]]);
    }
    var haltes = [];
    for (var h = a; h <= b; h++) haltes.push({ halte: l.h[h], naam: d.haltes[l.h[h]].naam, lat: d.haltes[l.h[h]].lat, lon: d.haltes[l.h[h]].lon, meter: h === b ? cum[cum.length - 1] : Math.max(0, Math.min(cum[cum.length - 1], m[h].meter - begin)) });
    return { lijnNr: lijnNr, soort: l.soort, nr: l.nr, naar: l.naar, lijn: lijn, cum: cum, stukken: stukken, gaten: gaten, haltes: haltes };
  }
  // Ligt dit punt langs de lijn (meter) in een gat?
  function inGat(r, meter) { return r.gaten.some(function (g) { return meter > g[0] + 1 && meter < g[1] - 1; }); }
  // De plekken langs deze reis. Niet in een gat: daar weten we niet waar de bus rijdt.
  function langs(r, plekken, naastM) {
    return plekken.map(function (p) { var o = K.opLijn(r.lijn, r.cum, p); return { p: p, meter: o.meter, afstand: o.afstand }; })
      .filter(function (x) { return x.afstand <= naastM && !inGat(r, x.meter); })
      .sort(function (a, b) { return a.meter - b.meter; });
  }
  // Een plek van de telefoon erbij. `s` = { voortgang, halte (de eerste die nog komt), sprong }. Geeft de nieuwe stand:
  // { voortgang, halte, opLijn (false = we zien je niet bij deze lijn), er (true = je bent bij je halte), sprong }.
  function volg(r, s, plek, verM) {
    var w = K.volgLijn(r.lijn, r.cum, plek, s.voortgang, 0, verM, s.sprong), o = w.o, ruis = plek.nauwkeurig > 0 ? Math.min(plek.nauwkeurig, 150) : 0;
    var op = o.afstand <= LIJN_M + ruis && !(plek.nauwkeurig > 500);
    var voortgang = op ? Math.max(s.voortgang, o.meter) : s.voortgang, halte = s.halte || 1;
    var laatste = r.haltes.length - 1;
    while (op && halte < laatste && voortgang > r.haltes[halte].meter + BIJ_HALTE_M / 2) halte++;
    var er = !!s.er || (op && (K.afstandM(plek, r.haltes[laatste]) <= BIJ_HALTE_M || voortgang >= r.cum[r.cum.length - 1] - 20) && voortgang > r.cum[r.cum.length - 1] - 400);
    return { voortgang: voortgang, halte: halte, opLijn: op, er: er, sprong: w.sprong };
  }
  var DRIE_VANAF = 6;
  // Wat er op het scherm staat, en wat de stem een keer zegt. `zeg.id` is nieuw als er iets nieuws te zeggen is.
  function stand(r, s) {
    var laatste = r.haltes.length - 1, doel = r.haltes[laatste].naam, volgende = r.haltes[s.halte], nog = laatste - s.halte + 1;
    if (s.er) return { zin: 'Je bent bij ' + doel + '. Hier stap je uit.', zeg: { id: 'er', tekst: 'Hier moet je eruit.', dubbel: true } };
    if (!s.opLijn) return { zin: 'Ik zie je nu niet bij deze lijn.', zeg: null };
    var m = Math.max(0, volgende.meter - s.voortgang), ver = K.afstandTekst(m).replace('op ', '');
    if (nog === 1) return { zin: 'Hierna moet je eruit: ' + doel + ', nog ' + ver + '.', zeg: { id: 'eruit', tekst: 'Hierna moet je eruit.', dubbel: true } };
    // 678/634: een rit van zes haltes of meer krijgt er een stap bij: nog drie haltes. Alleen "Hier moet je eruit" mag een verhaal onderbreken.
    return { zin: 'Nog ' + nog + ' haltes. De volgende is ' + volgende.naam + ', nog ' + ver + '.',
      zeg: nog === 2 ? { id: 'twee', tekst: 'Nog twee haltes.', dubbel: false } : nog === 3 && laatste >= DRIE_VANAF ? { id: 'drie', tekst: 'Nog drie haltes.', dubbel: false } : null };
  }
  // Welke plekken nu aan de beurt zijn: vlak voor je, of net voorbij. Verder voorbij = stil afvinken.
  function aanDeBeurt(sm, voortgang, gehad) {
    var hier = [], voorbij = [];
    sm.forEach(function (x) {
      if (gehad[x.id]) return;
      if (voortgang > x.meter + VERHAAL_ACHTER_M) voorbij.push(x.id);
      else if (voortgang >= x.meter - VERHAAL_VOORUIT_M) hier.push(x.id);
    });
    return { hier: hier, voorbij: voorbij };
  }
  var OV = { DRIE_VANAF: DRIE_VANAF, open: open, uitpakken: uitpakken, zoekNaam: zoekNaam, buurt: buurt, lijnenBij: lijnenBij, richtingen: richtingen, uitstappen: uitstappen, lijnMet: lijnMet, plaats: plaats, reis: reis, inGat: inGat, langs: langs, volg: volg, stand: stand, aanDeBeurt: aanDeBeurt,
    BUURT_M: BUURT_M, BUURT_MAX: BUURT_MAX, BIJ_HALTE_M: BIJ_HALTE_M, LIJN_M: LIJN_M, PAS_M: PAS_M, VERHAAL_VOORUIT_M: VERHAAL_VOORUIT_M, VERHAAL_ACHTER_M: VERHAAL_ACHTER_M };
  if (typeof module === 'object' && module.exports) module.exports = OV; else wortel.LROv = OV;
})(this);
