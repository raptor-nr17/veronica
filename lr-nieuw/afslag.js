/* Luisterroute nieuw: de afslagen (678/562). Dit bestand REKENT alleen: geen scherm, geen netwerk, geen opslag, geen klok.
 *
 * Twee dingen:
 *  1. WAAR de afslagen zijn, voor een weg die de planner uitrekende (een rondje, van-naar). Een afslag is er alleen op een
 *     ECHTE kruising: een punt waar voor dit vervoer drie of meer wegvakken samenkomen. Een bocht in de weg zonder zijweg is
 *     geen keuze en wordt niet gezegd. Rechtdoor zeggen we alleen als de straat daar een andere naam krijgt.
 *  2. WANNEER een afslag gezegd wordt. Dat rekenen we in TIJD, niet in meters: wie fietst hoort hem eerder dan wie loopt.
 *     De seconden en de ondergrens in meters zijn die van de gewone gids (92). De afstand schaalt alleen OMHOOG met je
 *     snelheid, nooit omlaag: wie stilstaat voor een kruising hoort hem toch op tijd.
 *
 * De straatnamen komen uit het wegenbestand in het net. Staat er geen naam, dan zeggen we geen naam.
 */
(function (wortel) {
  'use strict';
  var K = wortel.LRKern || (typeof require === 'function' ? require('./kern.js') : null);

  // Hoe hard je gaat als de telefoon het niet zegt, in meter per seconde (4,5 / 15 / 50 km per uur).
  var SNELHEID = { wandelen: 1.25, fietsen: 4.2, auto: 13.9 };
  // De fases van ver naar dichtbij. `dubbel` = de laatste waarschuwing (twee piepjes als er een verhaal klinkt).
  var FASES = {
    wandelen: [{ naam: 'eerste', seconden: 25, minMeter: 40 }, { naam: 'laatste', seconden: 8, minMeter: 15, dubbel: true }],
    fietsen: [{ naam: 'eerste', seconden: 30, minMeter: 120 }, { naam: 'bevestiging', seconden: 15, minMeter: 50 }, { naam: 'laatste', seconden: 8, minMeter: 25, dubbel: true }],
    auto: [{ naam: 'vroeg', seconden: 115, minMeter: 800 }, { naam: 'eerste', seconden: 35, minMeter: 300 }, { naam: 'bevestiging', seconden: 15, minMeter: 150 },
      { naam: 'laatste', seconden: 10, minMeter: 60, dubbel: true }]
  };
  var NU_M = 30;          // dichterbij zeggen we "nu" in plaats van een afstand
  var VOORBIJ_M = 10;     // zoveel meter voorbij een afslag telt hij niet meer
  var TERUGKIJK_M = 20;   // de richting van een weg meten we over de laatste (of eerste) twintig meter
  // De pijl op het scherm: zelf getekend, een vorm per soort (nooit alleen een kleur), in de kleur van de tekst.
  function pijl(soort) {
    var kop = '<svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">';
    var HOEK = { rechtdoor: 0, 'flauw rechts': 45, rechts: 90, 'flauw links': -45, links: -90 };
    if (soort === 'aankomst') return kop + '<path d="M14 42V8"/><path d="M14 9h22l-6 8 6 8H14"/></svg>';
    if (soort === 'keer') return kop + '<path d="M16 42V20a9 9 0 0 1 18 0v14"/><path d="M26 28l8 8 8-8"/></svg>';
    return kop + '<g transform="rotate(' + (HOEK[soort] || 0) + ' 24 24)"><path d="M24 42V8"/><path d="M12 20L24 8l12 12"/></g></svg>';
  }
  var WOORD = { links: 'linksaf', rechts: 'rechtsaf', 'flauw links': 'flauw links', 'flauw rechts': 'flauw rechts', rechtdoor: 'rechtdoor', keer: 'keer om' };

  function punt(q) { return { lat: q[1], lon: q[0] }; }
  function peiling(a, b) {
    var f1 = a.lat * Math.PI / 180, f2 = b.lat * Math.PI / 180, dl = (b.lon - a.lon) * Math.PI / 180;
    var y = Math.sin(dl) * Math.cos(f2), x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }
  // De richting aan het begin (of het eind) van een lijn, gemeten over TERUGKIJK_M meter.
  function richtingBij(lijn, eind) {
    var l = eind ? lijn.slice().reverse() : lijn, a = l[0], i = 1, b = l[1];
    while (i < l.length - 1 && K.afstandM(a, l[i]) < TERUGKIJK_M) b = l[++i];
    return eind ? peiling(b, a) : peiling(a, b);
  }
  function soortVan(d) {
    var a = Math.abs(d);
    return a < 25 ? 'rechtdoor' : a < 60 ? (d > 0 ? 'flauw rechts' : 'flauw links') : a < 150 ? (d > 0 ? 'rechts' : 'links') : 'keer';
  }
  // Hoeveel wegvakken er voor DIT vervoer op elk punt samenkomen (elk wegvak een keer, ook als je er twee kanten op mag).
  function graden(graf) {
    if (graf._lrGraden) return graf._lrGraden;
    var r = graf.net.randen, g = new Uint16Array(graf.n), gezien = new Uint8Array(r.a.length);
    for (var j = 0; j < graf.rand.length; j++) {
      var e = graf.rand[j];
      if (gezien[e]) continue;
      gezien[e] = 1; g[r.a[e]]++; g[r.b[e]]++;
    }
    try { Object.defineProperty(graf, '_lrGraden', { value: g, enumerable: false }); } catch (x) { /* dan rekenen we het de volgende keer opnieuw */ }
    return g;
  }
  var PAD_RE = /^(fiets|voet|wandel)pad$/i;   // zo heet in het wegenbestand een pad zonder eigen naam
  function naamVan(net, e) { return (net.randen.n && net.namen && net.namen[net.randen.n[e]]) || ''; }

  /**
   * De afslagen van een weg. `benen` = [{ randen: [{e, r}] of null (geen weg gevonden), beginM }]: de stukken van de rit in
   * volgorde, met de meter langs de hele lijn waar elk stuk begint. Twee stukken achter elkaar met een weg tellen als een
   * doorlopende weg: ook op de overgang (bij een plek) hoor je dan de afslag. Geeft [{ opMeter, soort, straat }].
   */
  function vanBenen(T, graf, benen) {
    var net = graf.net, gr = graden(graf), uit = [], vorig = null;
    benen.forEach(function (b) {
      if (!b.randen || !b.randen.length) { vorig = null; return; }
      var m = b.beginM || 0;
      b.randen.forEach(function (s, nr) {
        var lijn = T.lijnVan(net, s.e, s.r).map(punt), lang = 0;
        for (var i = 1; i < lijn.length; i++) lang += K.afstandM(lijn[i - 1], lijn[i]);
        if (vorig) {
          var knoop = s.r === 'h' ? net.randen.a[s.e] : net.randen.b[s.e];
          var d = ((richtingBij(lijn, false) - richtingBij(vorig.lijn, true)) + 540) % 360 - 180, soort = soortVan(d);
          var naamV = naamVan(net, vorig.e), naamN = naamVan(net, s.e);
          var zeg = soort === 'keer' || (gr[knoop] >= 3 && (soort !== 'rechtdoor' || (!!naamN && !!naamV && naamN !== naamV)));
          // de naam alleen als hij NIEUW is: wie op de Stationsweg blijft hoort niet nog eens "de Stationsweg"
          var nieuw = soort !== 'keer' && !!naamN && naamN !== naamV;
          // Omkeren aan het eind van een stuk (bij een plek, of op de bestemming) zeggen we niet: daar klinkt het verhaal of
          // de naam, en heen en terug lopen daar over dezelfde meters, zodat de telefoon niet kan zien welke kant je op gaat.
          if (soort === 'keer' && nr === 0) zeg = false;
          if (zeg) uit.push({ opMeter: Math.round(m), soort: soort, straat: nieuw && !PAD_RE.test(naamN) ? naamN : '', pad: nieuw && PAD_RE.test(naamN) ? naamN.toLowerCase() : '' });
        }
        vorig = { e: s.e, lijn: lijn };
        m += lang;
      });
    });
    return uit;
  }
  // Het eind van de rit hoort er altijd bij.
  function metAankomst(afslagen, totaalM) { return afslagen.concat([{ opMeter: Math.round(totaalM), soort: 'aankomst', straat: '' }]); }

  // Op hoeveel meter voor de afslag deze fase begint.
  function drempel(fase, vervoer, snelheid) {
    var v = Math.max(SNELHEID[vervoer] || SNELHEID.wandelen, typeof snelheid === 'number' && snelheid > 0 ? snelheid : 0);
    return Math.max(fase.minMeter, fase.seconden * v);
  }
  /**
   * Wat nu? `gezegd` = { nr: nummer van de laatst gezegde fase + 1 }. Geeft:
   *   { volgende: { aanwijzing, meter, nr } of null, zeg: { fase, dubbel } of null, gezegd: de nieuwe stand }.
   * De LAATST passende fase telt: wie op zestig meter van een afslag begint, hoort niet eerst "over driehonderd meter".
   * Fases die je zo overslaat zijn meteen afgevinkt. Een afslag die je voorbij bent telt niet meer; daar blijft niets hangen.
   */
  function kies(afslagen, voortgang, vervoer, snelheid, gezegd) {
    var stand = {}, k;
    for (k in gezegd || {}) stand[k] = gezegd[k];
    var nr = -1;
    for (var i = 0; i < (afslagen || []).length; i++) if (afslagen[i].opMeter >= voortgang - VOORBIJ_M) { nr = i; break; }
    if (nr < 0) return { volgende: null, zeg: null, gezegd: stand };
    var a = afslagen[nr], meter = Math.max(0, a.opMeter - voortgang), fases = FASES[vervoer] || FASES.wandelen, past = -1;
    // Omkeren zeggen we alleen als je er bent: het is het eind van een doodlopend stuk, vaak bij een plek met een verhaal.
    if (a.soort === 'keer') fases = fases.slice(-1);
    for (var f = 0; f < fases.length; f++) if (meter <= drempel(fases[f], vervoer, snelheid)) past = f;
    // Zo dichtbij dat de zin "Nu ..." wordt: dat IS de laatste waarschuwing. Anders hoor je twee keer achter elkaar "nu".
    if (past >= 0 && meter < NU_M) past = fases.length - 1;
    var zeg = null;
    if (past >= 0 && !((stand[nr] || 0) > past)) { zeg = { fase: fases[past].naam, dubbel: !!fases[past].dubbel }; stand[nr] = past + 1; }
    return { volgende: { aanwijzing: a, meter: meter, nr: nr }, zeg: zeg, gezegd: stand };
  }

  // De afstand zoals je hem zegt: afgerond, en onder de dertig meter "nu".
  function afstandWoord(m) {
    if (m < NU_M) return 'Nu';
    if (m >= 1000) return 'Over ' + String(Math.round(m / 100) / 10).replace('.', ',') + ' kilometer';
    return 'Over ' + (m >= 200 ? Math.round(m / 50) * 50 : Math.round(m / 10) * 10) + ' meter';
  }
  // De hele zin voor de stem: "Over 200 meter rechtsaf, Voorstraat." Geen lidwoord voor de naam: "de De Knekkeren" en
  // "de 't Noard" kloppen niet, en welk lidwoord goed is staat niet in het wegenbestand.
  function zin(a, meter) {
    var v = afstandWoord(meter);
    if (a.soort === 'aankomst') return meter < NU_M ? 'Je bent bij het eind van de route.' : v + ' ben je bij het eind van de route.';
    if (a.soort === 'keer') return meter < NU_M ? 'Keer hier om.' : v + ' keer je om.';
    return v + ' ' + WOORD[a.soort] + (a.straat ? ', ' + a.straat + '.' : a.pad ? ', het ' + a.pad + ' op.' : '.');
  }
  // Voor het scherm: drie korte regels. Nooit alleen een pijl: het woord staat er altijd bij.
  function scherm(a, meter) {
    var w = a.soort === 'aankomst' ? 'Eind van de route' : WOORD[a.soort];
    return { afstand: afstandWoord(meter), woord: w.charAt(0).toUpperCase() + w.slice(1), straat: a.straat || (a.pad ? 'het ' + a.pad + ' op' : ''), soort: a.soort };
  }

  /**
   * Van de route af op een rit die de planner uitrekende. `doelM` = het eind van het stuk waar je op was (de volgende plek van
   * een rondje, of de bestemming van een reis); `been` = { lijn, randen }: de weg van waar je bent naar dat punt. Daarna
   * gaat de oude lijn verder. `rit` = { lijn, cum, sm, benen }, `stops` = de plekken (met lat en lon), `gehad` = wat al
   * geweest is. Geeft { lijn, cum, sm, benen, stukken }. Een plek na het doel schuift mee. Een plek ervoor die je nog niet
   * had blijft alleen als de nieuwe weg er ook langs komt; anders valt hij eruit (we sturen je er niet voor terug).
   */
  function omleiden(rit, been, doelM, stops, gehad) {
    var i = 0;
    while (i < rit.cum.length - 1 && rit.cum[i] < doelM - 0.5) i++;
    var lijn = been.lijn.slice();
    for (var j = i; j < rit.lijn.length; j++) if (K.afstandM(lijn[lijn.length - 1], rit.lijn[j]) > 1) lijn.push(rit.lijn[j]);
    if (lijn.length === 1) lijn.push({ lat: lijn[0].lat, lon: lijn[0].lon });
    var cum = K.cumulatief(lijn), nieuwBegin = 0;
    for (var q = 1; q < been.lijn.length; q++) nieuwBegin += K.afstandM(been.lijn[q - 1], been.lijn[q]);
    var schuif = nieuwBegin - rit.cum[i];
    var sm = [];
    rit.sm.forEach(function (s) {
      if (s.meter >= doelM - 0.5) { sm.push({ id: s.id, meter: s.meter + schuif, naastLijn: s.naastLijn }); return; }
      if (gehad && gehad[s.id]) return;
      var p = (stops || []).filter(function (x) { return x.id === s.id; })[0];
      if (!p) return;
      var o = K.opLijn(lijn, cum, p);
      if (o.afstand <= K.NAAST_MAX_M && o.meter <= nieuwBegin + 0.5) sm.push({ id: s.id, meter: o.meter, naastLijn: o.afstand });
    });
    sm.sort(function (a, b) { return a.meter - b.meter; });
    var benen = [{ randen: been.randen, beginM: 0, eindM: nieuwBegin }];
    (rit.benen || []).forEach(function (b) {
      if (b.beginM >= doelM - 0.5) benen.push({ randen: b.randen, beginM: b.beginM + schuif, eindM: b.eindM + schuif });
    });
    var stukken = [{ weg: true, lijn: been.lijn }];
    if (rit.lijn.length - i >= 2) stukken.push({ weg: true, lijn: rit.lijn.slice(i) });
    return { lijn: lijn, cum: cum, sm: sm, benen: benen, stukken: stukken };
  }

  // Het eind van het stuk waar je op bent. Ben je daar al vlakbij (binnen `dichtM`), dan het eind van het stuk erna.
  function doelVan(benen, voortgang, dichtM) {
    for (var i = 0; i < (benen || []).length; i++) if (benen[i].eindM > voortgang + (dichtM || 0)) return benen[i].eindM;
    return null;
  }

  var A = { doelVan: doelVan, SNELHEID: SNELHEID, FASES: FASES, VOORBIJ_M: VOORBIJ_M, vanBenen: vanBenen, metAankomst: metAankomst, graden: graden, drempel: drempel, kies: kies,
    zin: zin, scherm: scherm, pijl: pijl, afstandWoord: afstandWoord, soortVan: soortVan, peiling: peiling, omleiden: omleiden, WOORD: WOORD };
  if (typeof module === 'object' && module.exports) module.exports = A; else wortel.LRAfslag = A;
})(this);
