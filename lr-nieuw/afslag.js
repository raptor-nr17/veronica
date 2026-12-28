/* Luisterroute nieuw: de afslagen (678/562). Dit bestand REKENT alleen: geen scherm, geen netwerk, geen opslag, geen klok.
 *
 * Twee dingen:
 *  1. WAAR de afslagen zijn, voor een weg die de planner uitrekende (een rondje, van-naar). Een afslag is er alleen op een
 *     ECHTE kruising: een punt waar voor dit vervoer drie of meer wegvakken samenkomen. Een bocht in de weg zonder zijweg is
 *     geen keuze en wordt niet gezegd. Rechtdoor zeggen we alleen als de straat daar een andere naam krijgt en je je kunt vergissen.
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
    // 678/565: de fiets hoort als laatste een echt "Nu". Daarvoor was het laatste wat je hoorde "Over 40 meter" (acht
    // seconden keer je snelheid), en met een zijstraat vlak ervoor weet je dan niet welke. De bevestiging blijft nu boven de
    // dertig meter en de laatste eronder, ook op een snelle fiets (vier seconden bij 25 km/u is 28 meter). In de praktijk
    // komt het "Nu" net onder de dertig meter: zie kies().
    fietsen: [{ naam: 'eerste', seconden: 30, minMeter: 120 }, { naam: 'bevestiging', seconden: 12, minMeter: 45 }, { naam: 'laatste', seconden: 4, minMeter: 15, dubbel: true }],
    // 678/573: de auto hoort drie zinnen, geen vier: de laatste twee lagen vijf tellen uit elkaar.
    auto: [{ naam: 'eerste', seconden: 60, minMeter: 500 }, { naam: 'bevestiging', seconden: 20, minMeter: 150 }, { naam: 'laatste', seconden: 8, minMeter: 60, dubbel: true }]
  };
  var LOS_EERDER_M = 15;
  var NU_M = 30;          // dichterbij zeggen we "nu" in plaats van een afstand
  var HAAST_S = 3;        // komt de volgende waarschuwing binnen zoveel seconden, dan slaan we deze over
  // 678/565: omkeren en DEZELFDE weg terug (bij een plek aan het eind van een doodlopend stuk): zeggen we als je er bent.
  var TERUG_FASE = { naam: 'laatste', seconden: 4, minMeter: 15, dubbel: true };
  // 678/565: zijstraten aan DEZELFDE kant vlak voor een afslag. `zij` bij een afslag = hoeveel meter ervoor ze liggen.
  var ZIJ_ZOEK_M = 80;    // zo ver voor de afslag kijken we
  var ZIJ_VOOR_M = 10;    // een zijstraat telt als "nog voor je" als hij minstens zoveel meter verder ligt dan jij
  var ZIJ_NA_M = 5;       // "nu" zeggen we pas als je zoveel meter voorbij de laatste zijstraat bent
  var ZIJ_MIN_M = 5;      // maar nooit later dan zoveel meter voor de afslag
  var ZIJ_MIN_S = 2;      // en nooit later dan zoveel tellen rijden ervoor (678/573)
  // 678/573: twee bochten vlak na elkaar worden EEN zin ("rechtsaf, daarna meteen linksaf"). Los van elkaar was er geen tijd:
  // de tweede zin kwam na de tweede bocht. Liggen ze heel dicht op elkaar, dan komt er geen tweede "Nu" meer achteraan.
  var SAMEN_S = 8, SAMEN_MIN_M = 20, SAMEN_STIL_S = 4;  var VOORBIJ_M = 10;     // zoveel meter voorbij een afslag telt hij niet meer
  var TERUGKIJK_M = 20;   // de richting van een weg meten we over de laatste (of eerste) twintig meter
  // De pijl op het scherm: zelf getekend, een vorm per soort (nooit alleen een kleur), in de kleur van de tekst.
  function pijl(soort) {
    var kop = '<svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">';
    var HOEK = { rechtdoor: 0, 'flauw rechts': 45, afrit: 45, rechts: 90, 'flauw links': -45, links: -90 };
    if (soort === 'aankomst') return kop + '<path d="M14 42V8"/><path d="M14 9h22l-6 8 6 8H14"/></svg>';
    if (soort === 'kijk') return kop + '<path d="M6 12l12-5 12 5 12-5v29l-12 5-12-5-12 5z"/><path d="M18 7v29"/><path d="M30 12v29"/></svg>';
    if (soort === 'keer') return kop + '<path d="M16 42V20a9 9 0 0 1 18 0v14"/><path d="M26 28l8 8 8-8"/></svg>';
    if (rotondeNr(soort)) return kop + '<g transform="translate(48 0) scale(-1 1)"><circle cx="24" cy="24" r="17" stroke-dasharray="88 19" stroke-dashoffset="-9"/><path d="M33 5l9 6-8 7"/></g><text x="24" y="31" text-anchor="middle" font-size="20" font-weight="700" fill="currentColor" stroke="none">' + (rotondeNr(soort) === ROND ? '' : rotondeNr(soort)) + '</text></svg>';
    return kop + '<g transform="rotate(' + (HOEK[soort] || 0) + ' 24 24)"><path d="M24 42V8"/><path d="M12 20L24 8l12 12"/></g></svg>';
  }
  var WOORD = { links: 'linksaf', rechts: 'rechtsaf', 'flauw links': 'flauw links', 'flauw rechts': 'flauw rechts', rechtdoor: 'rechtdoor', keer: 'keer om', afrit: 'de afrit op' };
  // 678/623: een rotonde. De soort draagt het nummer van de afslag: rotonde1 t/m rotonde6. Zie rotondes().
  var RANGEN = ['eerste', 'tweede', 'derde', 'vierde', 'vijfde', 'zesde'];
  RANGEN.forEach(function (r, i) { WOORD['rotonde' + (i + 1)] = 'op de rotonde de ' + r + ' afslag'; });
  // 678/851: over dezelfde weg terug: dan zeggen we geen nummer maar "helemaal rond". Dat klopt altijd, ook als de borden of de kaart een weg meer of minder hebben.
  var ROND = 9; WOORD.rotonde9 = 'op de rotonde helemaal rond, dezelfde weg terug';
  // Hoe lang je op de rotonde zelf rijdt. Een bewaarde of gedeelde route draagt dat getal niet mee: dan een gewone rotonde.
  function kringVan(a) { return rotondeNr(a.soort) ? a.kringM || 40 : 0; }
  var RONDE_BIJ_M = 125;   // zo dichtbij zie je hem: dan de korte zin, zonder afstand
  function rotondeNr(soort) { var m = /^rotonde([1-69])$/.exec(soort || ''); return m ? Number(m[1]) : 0; }

  function punt(q) { return { lat: q[1], lon: q[0] }; }
  function peiling(a, b) {
    var f1 = a.lat * Math.PI / 180, f2 = b.lat * Math.PI / 180, dl = (b.lon - a.lon) * Math.PI / 180;
    var y = Math.sin(dl) * Math.cos(f2), x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }
  // De richting aan het begin (of het eind) van een lijn, gemeten over TERUGKIJK_M meter. 678/811: op PRECIES die afstand, ook tussen twee punten in. Tot het eerste punt erna telde
  // een lang stuk na de volgende bocht helemaal mee, en leek een stukje van veertien meter rechtdoor.
  function richtingBij(lijn, eind) {
    var l = eind ? lijn.slice().reverse() : lijn, a = l[0], i = 1, b = l[1], van = 0, tot = K.afstandM(a, b);
    while (i < l.length - 1 && tot < TERUGKIJK_M) { van = tot; b = l[++i]; tot += K.afstandM(l[i - 1], b); }
    if (tot > TERUGKIJK_M) { var f = (TERUGKIJK_M - van) / (tot - van), p = l[i - 1]; b = { lat: p.lat + (b.lat - p.lat) * f, lon: p.lon + (b.lon - p.lon) * f }; }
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
  // Welke wegvakken er voor DIT vervoer op een punt samenkomen: buren(graf)(knoop).
  function buren(graf) {
    if (graf._lrBuren) return graf._lrBuren;
    // 678/632: alle rijtjes achter elkaar in een lange rij getallen, een lijstje maken we pas als er om gevraagd wordt
    var r = graf.net.randen, gezien = new Uint8Array(r.a.length), begin = new Int32Array(graf.n + 1), g = graden(graf), i, j, e, klaar = {};
    for (i = 0; i < graf.n; i++) begin[i + 1] = begin[i] + g[i];
    var vul = begin.slice(), lijst = new Int32Array(begin[graf.n]);
    for (j = 0; j < graf.rand.length; j++) {
      e = graf.rand[j];
      if (gezien[e]) continue;
      gezien[e] = 1; lijst[vul[r.a[e]]++] = e; lijst[vul[r.b[e]]++] = e;
    }
    var b = function (knoop) { return klaar[knoop] || (klaar[knoop] = Array.prototype.slice.call(lijst, begin[knoop], begin[knoop + 1])); };
    try { Object.defineProperty(graf, '_lrBuren', { value: b, enumerable: false }); } catch (x) { /* dan rekenen we het de volgende keer opnieuw */ }
    return b;
  }
  var PAD_RE = /^(fiets|voet|wandel)pad$/i;   // zo heet in het wegenbestand een pad zonder eigen naam
  var TWIJFEL_GRADEN = 55;
  var GEEN_NAAM = { Nr: 1, D: 1 };   // 678/629: zo staat het in het wegenbestand, maar het is geen straatnaam
  function geenNaam(s) { return GEEN_NAAM[s] === 1; }
  function naamVan(net, e) { var s = (net.randen.n && net.namen && net.namen[net.randen.n[e]]) || ''; return GEEN_NAAM[s] ? '' : s; }

  // ---- 678/623: ROTONDES. Welk wegvak een rotonde is staat in de gegevens: `ro` in het net (het Nationaal Wegenbestand, soort baan NRB, alleen kringen die
  // echt rond en in een richting zijn; tools/luisterroute-nieuw/rotondes.js). Zonder die kolom, of als het tellen niet zeker is, blijven het gewone
  // afslagen. We tellen de wegen waar een auto de rotonde AF mag (die zie je liggen, ook als jij er zelf niet in mag), van waar je hem op rijdt tot en met
  // de jouwe. Mag jij ergens af waar een auto dat niet mag (een fietspad), of komen er twee wegen op een punt uit, dan is tellen gokken en
  // doen we het niet. Hetzelfde als een weg twee keer mee kan tellen: bij een weg met een vluchtheuvel liggen eraf en erop naast elkaar, en soms mist bij die van erop de rijrichting (eenArm).
  // 678/838: op een kleine rotonde zitten twee echte wegen ook binnen ARM_M van elkaar. Dat zijn er zeker twee als ze geen naam hebben, allebei beide kanten op gaan, uit elkaar
  // wijzen en niet op hetzelfde punt uitkomen (de twee helften van een weg met een vluchtheuvel komen daar wel samen).
  var ARM_M = 30, ARM_LOS_M = 15, ARM_UIT_GRADEN = 70;
  function eenArm(p, q) { if (!p.naam && !q.naam && p.beide && q.beide && p.eind !== q.eind && Math.abs((p.kant - q.kant + 540) % 360 - 180) > ARM_UIT_GRADEN) return false; return ((!p.naam || p.naam === q.naam) && q.m - p.m < ARM_M) || (!(p.beide && q.beide) && q.m - p.m < ARM_LOS_M); }
  function metRotondes(net, lijst) {   // de kolom `ro` erbij, op het nummer van het wegvak
    if (!net || !net.randen || net.randen.ro || !net.randen.id || !lijst || !lijst.wvk) return net;
    var ja = {}, id = net.randen.id, ro = new Array(id.length);
    lijst.wvk.forEach(function (w) { ja[w] = 1; });
    for (var e = 0; e < ro.length; e++) ro[e] = ja[id[e]] ? 1 : 0;
    net.randen.ro = ro; return net;
  }
  function bijKring(net) {   // per punt van een rotonde: welke wegvakken er samenkomen
    if (net._lrKring) return net._lrKring;
    var r = net.randen, op = {}, e, n = r.a.length, ja = new Uint8Array(net.knopen.x.length);
    for (e = 0; e < n; e++) if (r.ro[e]) { op[r.a[e]] = []; op[r.b[e]] = []; ja[r.a[e]] = ja[r.b[e]] = 1; }
    for (e = 0; e < n; e++) { if (ja[r.a[e]]) op[r.a[e]].push(e); if (ja[r.b[e]] && r.b[e] !== r.a[e]) op[r.b[e]].push(e); }
    try { Object.defineProperty(net, '_lrKring', { value: op, enumerable: false }); } catch (x) { /* dan rekenen we het de volgende keer opnieuw */ }
    return op;
  }
  // De rotondes in een rij wegvakken: [{ van: het eerste wegvak op de kring, tot: het wegvak waar je hem af gaat, nr }]. `soort` = het voertuig van de planner.
  function rotondes(T, net, randen, soort) {
    var r = net.randen, V = T.VLAG, uit = [];
    if (!r.ro || !V || !randen) return uit;
    var eigen = soort === 'trekker' ? [V.TH, V.TT] : T.SCOOTER && T.SCOOTER[soort] ? [T.SCOOTER[soort].h, T.SCOOTER[soort].t] : [0, 0], bij = null;
    function mag(e, knoop) { return !!(r.f[e] & (r.a[e] === knoop ? V.AH : V.AT)) && !(r.f[e] & V.FP); }
    for (var i = 1; i < randen.length; i++) {
      if (!r.ro[randen[i].e] || r.ro[randen[i - 1].e]) continue;
      var j = i, nr = 0, zeker = true, dicht = false, m = 0, vorige = null; bij = bij || bijKring(net);
      var wegen = function (knoop, tel) {   // de wegen waar je hier af mag
        var af = 0;
        (bij[knoop] || []).forEach(function (e) {
          if (r.ro[e]) return;
          if (tel && !(r.f[e] & (V.AH | V.AT | V.FP))) dicht = true;   // 678/851: een weg die voor de auto helemaal dicht is zie je misschien wel liggen: dan klopt tellen niet
          if (!mag(e, knoop)) { if (tel && (r.f[e] & (r.a[e] === knoop ? eigen[0] : eigen[1]))) zeker = false; return; }
          var nu = { m: m, naam: naamVan(net, e), beide: mag(e, r.a[e] === knoop ? r.b[e] : r.a[e]), eind: r.a[e] === knoop ? r.b[e] : r.a[e], kant: richtingBij(T.lijnVan(net, e, r.a[e] === knoop ? 'h' : 't').map(punt), false) };
          if (tel && vorige && eenArm(vorige, nu)) zeker = false;
          vorige = nu; af++;
        });
        return af;
      };
      wegen(randen[i].r === 'h' ? r.a[randen[i].e] : r.b[randen[i].e], false);
      while (j < randen.length && r.ro[randen[j].e]) {
        var s = randen[j], af; m += r.m[s.e]; af = wegen(s.r === 'h' ? r.b[s.e] : r.a[s.e], true);
        if (af > 1) zeker = false;
        nr += af; j++;
      }
      if (j < randen.length) {   // eindigt de weg op de rotonde zelf, dan zeggen we niets over een afslag
        var laatste = randen[j - 1], einde = laatste.r === 'h' ? r.b[laatste.e] : r.a[laatste.e];
        if (randen[i - 1].e === randen[j].e && mag(randen[j].e, einde)) uit.push({ van: i, tot: j, nr: ROND });
        else if (zeker && !dicht && nr >= 1 && nr <= RANGEN.length && mag(randen[j].e, einde)) uit.push({ van: i, tot: j, nr: nr });
      }
      i = j;
    }
    return uit;
  }

  // 678/850: te voet heeft het padennet bij een kruising of plein vaak stukjes van een paar meter. Dan kwamen er zes afslagen in 47 meter, en die kan niemand volgen.
  // Drie of meer afslagen vlak achter elkaar worden er een: de kant die je in totaal op gaat. Twee binnen KLUIT_PAAR_M ook, en ga je in totaal rechtdoor, dan zeggen
  // we niets. Alleen als de eerste bocht dezelfde kant op is als het geheel; anders stuurt een zin je bij de eerste stap verkeerd, en blijft alles zoals het was.
  var KLUIT_GAT_M = 15, KLUIT_LANG_M = 30, KLUIT_PAAR_M = 5;
  function kluitjes(l) {
    var uit = [], kant = function (s) { return /rechts/.test(s) ? 1 : /links/.test(s) ? -1 : 0; };
    for (var i = 0; i < l.length; i++) {
      var j = i;
      while (j + 1 < l.length && kant(l[i].soort) && kant(l[j + 1].soort) && l[j + 1].opMeter - l[j].opMeter <= KLUIT_GAT_M && l[j + 1].opMeter - l[i].opMeter <= KLUIT_LANG_M) j++;
      var paar = j === i + 1 && l[j].opMeter - l[i].opMeter <= KLUIT_PAAR_M;
      if (j > i + 1 || paar) {
        var s = soortVan((l[j].naar - l[i].van + 540) % 360 - 180);
        if (paar && s === 'rechtdoor') { i = j; continue; }
        if (kant(s) && kant(s) === kant(l[i].soort)) { uit.push(Object.assign({}, l[i], { soort: s, straat: l[j].straat, pad: l[j].pad })); i = j; continue; }
      }
      uit.push(l[i]);
    }
    uit.forEach(function (a) { delete a.van; delete a.naar; });
    return uit;
  }

  /**
   * De afslagen van een weg. `benen` = [{ randen: [{e, r}] of null (geen weg gevonden), beginM }]: de stukken van de rit in
   * volgorde, met de meter langs de hele lijn waar elk stuk begint. Twee stukken achter elkaar met een weg tellen als een
   * doorlopende weg: ook op de overgang (bij een plek) hoor je dan de afslag. Geeft [{ opMeter, soort, straat }].
   */
  function vanBenen(T, graf, benen) {
    var net = graf.net, gr = graden(graf), uit = [], vorig = null, rij = [];
    // De zijstraten aan dezelfde kant (kant: 1 = rechts, -1 = links) op de laatste ZIJ_ZOEK_M meter voor het begin van rij[i].
    function zijstraten(i, kant) {
      var bu = buren(graf), terug = 0, lijst = [];
      for (var j = i - 1; j >= 1 && terug < ZIJ_ZOEK_M; j--) {
        terug += rij[j].lang;
        if (terug >= ZIJ_ZOEK_M || rij[j].begin || (net.randen.ro && net.randen.ro[rij[j].e])) break;   // niet verder terug dan het begin van dit stuk (daar kan gekeerd zijn)
        var kn = rij[j].knoop, kop = richtingBij(rij[j - 1].lijn, true), l = bu(kn);
        for (var q = 0; q < l.length; q++) {
          if (l[q] === rij[j].e || l[q] === rij[j - 1].e) continue;
          var weg = T.lijnVan(net, l[q], net.randen.a[l[q]] === kn ? 'h' : 't').map(punt);
          var dd = ((richtingBij(weg, false) - kop) + 540) % 360 - 180;
          if (Math.abs(dd) >= 25 && Math.abs(dd) < 150 && (dd > 0 ? 1 : -1) === kant) { lijst.push(Math.round(terug)); break; }
        }
      }
      return lijst;
    }
    // 678/629: rechtdoor met een andere straatnaam zeggen we alleen als je je kunt vergissen: er loopt daar nog een weg bijna dezelfde kant op.
    function twijfel(kn, voor, e) {
      var kop = richtingBij(voor.lijn, true);
      return buren(graf)(kn).some(function (x) {
        if (x === e || x === voor.e) return false;
        var weg = T.lijnVan(net, x, net.randen.a[x] === kn ? 'h' : 't').map(punt);
        return Math.abs(((richtingBij(weg, false) - kop) + 540) % 360 - 180) < TWIJFEL_GRADEN;
      });
    }
    function gaatDoor(kn, e) { return buren(graf)(kn).some(function (x) { return x !== e && net.randen.c[x] === 0 && net.randen.a[x] === kn; }); }
    benen.forEach(function (b) {
      if (!b.randen || !b.randen.length) { vorig = null; rij = []; return; }
      var m = b.beginM || 0, kringen = graf.lopen ? [] : rotondes(T, net, b.randen, graf.soort), kring = null;
      b.randen.forEach(function (s, nr) {
        var lijn = T.lijnVan(net, s.e, s.r).map(punt), lang = 0;
        for (var i = 1; i < lijn.length; i++) lang += K.afstandM(lijn[i - 1], lijn[i]);
        kringen.forEach(function (q) { if (q.van === nr) kring = Object.assign({ m: m, naam: naamVan(net, vorig.e) }, q); });
        if (kring && nr === kring.tot) {   // een zin voor de hele rotonde, op de plek waar je hem op rijdt
          var naamK = naamVan(net, s.e), nieuwK = !!naamK && naamK !== kring.naam;
          uit.push({ opMeter: Math.round(kring.m), soort: 'rotonde' + kring.nr, straat: nieuwK ? naamK : '', pad: '', kringM: Math.round(m - kring.m) });
          kring = null;
        } else if (vorig && !kring) {
          var knoop = s.r === 'h' ? net.randen.a[s.e] : net.randen.b[s.e];
          var d = ((richtingBij(lijn, false) - richtingBij(vorig.lijn, true)) + 540) % 360 - 180, soort = soortVan(d);
          // 678/767: van de autosnelweg af terwijl die zelf doorgaat: de afrit loopt eerst bijna rechtdoor, en heette dan "rechtdoor", pas tachtig meter ervoor gezegd
          if (net.randen.c && net.randen.c[vorig.e] === 0 && net.randen.c[s.e] !== 0 && Math.abs(d) < 60 && gaatDoor(knoop, vorig.e)) soort = 'afrit';
          var naamV = naamVan(net, vorig.e), naamN = naamVan(net, s.e);
          var zeg = soort === 'keer' || (gr[knoop] >= 3 && (soort !== 'rechtdoor' || (!!naamN && !!naamV && naamN !== naamV && twijfel(knoop, vorig, s.e))));
          // de naam alleen als hij NIEUW is: wie op de Stationsweg blijft hoort niet nog eens "de Stationsweg"
          var nieuw = soort !== 'keer' && !!naamN && naamN !== naamV;
          // 678/565: omkeren aan het eind van een stuk (bij een plek, of op de bestemming) en over DEZELFDE weg terug: dat
          // zeggen we ("Keer om en rijd dezelfde weg terug."). Een scherpe bocht naar een ANDERE weg op zo'n punt blijft stil.
          var terug = soort === 'keer' && nr === 0 && s.e === vorig.e;
          if (soort === 'keer' && nr === 0 && !terug) zeg = false;
          if (zeg) {
            var a = { opMeter: Math.round(m), soort: soort, straat: nieuw && !PAD_RE.test(naamN) ? naamN : '', pad: nieuw && PAD_RE.test(naamN) ? naamN.toLowerCase() : '' };
            if (terug) a.terug = true;
            if (graf.lopen) { a.van = richtingBij(vorig.lijn, true); a.naar = richtingBij(lijn, false); }   // voor kluitjes()
            if (soort !== 'keer' && soort !== 'rechtdoor' && soort !== 'afrit') { var zij = zijstraten(rij.length, d > 0 ? 1 : -1); if (zij.length) a.zij = zij; }
            uit.push(a);
          }
        }
        rij.push({ e: s.e, lijn: lijn, lang: lang, knoop: s.r === 'h' ? net.randen.a[s.e] : net.randen.b[s.e], begin: nr === 0 });
        vorig = { e: s.e, lijn: lijn };
        m += lang;
      });
    });
    return graf.lopen ? kluitjes(uit) : uit;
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
  function kies(afslagen, voortgang, vervoer, snelheid, gezegd, vanafM, plek, eerder) {   // `eerder` = de meters die bij `voortgang` al zijn opgeteld voor de stem (678/634)   // `vanafM` (678/790): een afslag voor dit punt telt niet: daar kwam je van een andere kant op de route
    var stand = {}, k;
    for (k in gezegd || {}) stand[k] = gezegd[k];
    var nr = -1;
    for (var i = 0; i < (afslagen || []).length; i++) if (afslagen[i].opMeter + kringVan(afslagen[i]) >= voortgang - VOORBIJ_M && !(afslagen[i].opMeter < vanafM)) { nr = i; break; }   // op de rotonde zelf blijft hij staan tot je eraf bent
    if (nr < 0) return { volgende: null, zeg: null, gezegd: stand };
    var a = afslagen[nr], meter = Math.max(0, a.opMeter - voortgang), fases = FASES[vervoer] || FASES.wandelen, past = -1;
    // 678/861: waar de tekening de hoek afsnijdt ben je langs de lijn eerder dan echt. Zolang je er langs de lijn nog niet bent, telt ook de afstand tot de kruising zelf
    if (meter > 0 && plek && a.kruising && !a.kruisingLos) meter = Math.max(meter, K.afstandM(plek, a.kruising) - (eerder || 0));
    // ligt de kruising heel ver van de lijn (`kruisingLos`), dan meten we langs de lijn. Daar loopt de lijn vlak voor de hoek al anders dan de weg en ben je op de lijn "van de route af": "Nu" komt dus iets eerder
    if (a.kruisingLos && meter > 0 && meter < NU_M + LOS_EERDER_M) meter = Math.min(meter, NU_M - 1);
    // Omkeren zeggen we alleen als je er bent: het is het eind van een doodlopend stuk, vaak bij een plek met een verhaal.
    // Een stuk waar we de afslagen niet weten ('kijk', alleen op een vaste route): ook alleen als je er bent.
    // Rechtdoor (de straat krijgt een andere naam) vraagt niets van je: een keer zeggen is genoeg, vlak ervoor.
    if (a.soort === 'keer' || a.soort === 'kijk' || a.soort === 'rechtdoor') fases = fases.slice(-1);
    if (a.terug) fases = [TERUG_FASE];
    // 678/565: ligt er vlak voor de afslag nog een zijstraat aan dezelfde kant, dan komt de LAATSTE waarschuwing ("nu") pas
    // als je die voorbij bent. Anders sla je een straat te vroeg af.
    var laatst = fases.length - 1, zij = a.zij && a.zij.length ? a.zij[0] : null;
    for (var f = 0; f < fases.length; f++) {
      var d = drempel(fases[f], vervoer, snelheid);
      if (f === laatst && zij != null) d = Math.min(d, Math.max(ZIJ_MIN_M, ZIJ_MIN_S * Math.max(SNELHEID[vervoer] || SNELHEID.wandelen, snelheid > 0 ? snelheid : 0), zij - ZIJ_NA_M));
      if (meter <= d) past = f;
    }
    // 678/565: komt de VOLGENDE waarschuwing binnen een paar tellen (je begon er vlak voor, bijvoorbeeld omdat de vorige
    // afslag er kort voor lag), dan slaan we deze over. Anders hoor je "Over 60 meter ..." en twaalf meter later "Over 50
    // meter ...". Niet als er een zijstraat tussen ligt: dan is de eerdere zin ("het is de tweede weg") juist nodig.
    if (past >= 0 && past < laatst && zij == null && meter >= NU_M) {
      var straks = past + 1 === laatst ? Math.max(drempel(fases[laatst], vervoer, snelheid), NU_M) : drempel(fases[past + 1], vervoer, snelheid);
      if (meter - straks < HAAST_S * Math.max(SNELHEID[vervoer] || SNELHEID.wandelen, snelheid > 0 ? snelheid : 0)) past = -1;
    }
    // Zo dichtbij dat de zin "Nu ..." wordt: dat IS de laatste waarschuwing. Anders hoor je twee keer achter elkaar "nu".
    // Met een zijstraat ertussen niet: dan zeggen we "bij de tweede weg" als dat zeker is, en anders nog even niets.
    if (past >= 0 && past < laatst && meter < NU_M) {
      if (zij == null || meter <= Math.max(ZIJ_MIN_M, zij - ZIJ_NA_M)) past = laatst;
      else if (!ervoor(a, meter)) past = -1;
    }
    var zeg = null;
    if (past >= 0 && !((stand[nr] || 0) > past)) {
      zeg = { fase: fases[past].naam, dubbel: !!fases[past].dubbel, nr: past, van: fases.length };
      stand[nr] = past + 1;
      var b = afslagen[nr + 1], v = Math.max(SNELHEID[vervoer] || SNELHEID.wandelen, snelheid > 0 ? snelheid : 0);
      var ertussen = b ? b.opMeter - a.opMeter - kringVan(a) : 0;
      if (b && isBocht(a) && isBocht(b) && b.soort !== 'keer' && ertussen <= Math.max(SAMEN_MIN_M, SAMEN_S * v)) {
        zeg.erna = b;
        // de tweede bocht is nu aangekondigd: alleen zijn eigen "Nu" komt nog, en ook die niet als hij er vlak op zit
        var fb = (FASES[vervoer] || FASES.wandelen).length;
        stand[nr + 1] = Math.max(stand[nr + 1] || 0, ertussen <= SAMEN_STIL_S * v ? fb : fb - 1);
      }
    }
    return { volgende: { aanwijzing: a, meter: meter, nr: nr }, zeg: zeg, gezegd: stand };
  }
  function isBocht(a) { return a.soort !== 'rechtdoor' && a.soort !== 'kijk' && a.soort !== 'aankomst'; }
  // Over hoeveel tellen komt de volgende zin die een verhaal ONDERBREEKT (de eerste aankondiging of het "Nu")? 678/573: een
  // verhaal gaat pas verder als er weer even rust is. Infinity = er komt niets meer.
  function rustS(afslagen, voortgang, vervoer, snelheid, gezegd) {
    var v = Math.max(SNELHEID[vervoer] || SNELHEID.wandelen, snelheid > 0 ? snelheid : 0), beste = Infinity;
    for (var i = 0; i < (afslagen || []).length; i++) {
      var a = afslagen[i];
      if (a.opMeter < voortgang - VOORBIJ_M) continue;
      if (a.opMeter - voortgang > 200 * v) break;
      var fases = a.terug ? [TERUG_FASE] : a.soort === 'keer' || a.soort === 'kijk' || a.soort === 'rechtdoor' ? (FASES[vervoer] || FASES.wandelen).slice(-1) : FASES[vervoer] || FASES.wandelen;
      for (var f = (gezegd && gezegd[i]) || 0; f < fases.length; f++) {
        if (!onderbreekt(f, fases.length)) continue;
        beste = Math.min(beste, Math.max(0, (a.opMeter - voortgang - drempel(fases[f], vervoer, snelheid)) / v));
      }
    }
    return beste;
  }
  // Tijdens een verhaal worden alleen de eerste aankondiging en het "Nu" gezegd; wat ertussen zit is een piepje en staat op
  // het scherm. `nr` = de hoeveelste fase, `van` = hoeveel fases deze afslag heeft.
  function onderbreekt(nr, van) { return nr === 0 || nr === van - 1; }

  // De afstand zoals je hem zegt: afgerond, en onder de dertig meter "nu".
  function afstandWoord(m) {
    if (m < NU_M) return 'Nu';
    if (m >= 975) return 'Over ' + String(Math.round(m / 100) / 10).replace('.', ',') + ' kilometer';
    return 'Over ' + (m >= 200 ? Math.round(m / 50) * 50 : Math.round(m / 10) * 10) + ' meter';
  }
  // De hele zin voor de stem: "Over 200 meter rechtsaf, Voorstraat." Geen lidwoord voor de naam: "de De Knekkeren" en
  // "de 't Noard" kloppen niet, en welk lidwoord goed is staat niet in het wegenbestand.
  // Hoeveel zijstraten aan dezelfde kant er ZEKER nog tussen jou en de afslag liggen (met ruimte voor een plek die er tien
  // meter naast zit). Liever een te weinig dan een te veel: wie "de tweede" hoort terwijl hij de eerste al voorbij is,
  // rijdt de goede straat voorbij.
  function ervoor(a, meter) { return (a.zij || []).filter(function (z) { return z < meter - ZIJ_VOOR_M; }).length; }
  var RANG = { 1: 'tweede', 2: 'derde' };
  function zin(a, meter, vervoer, erna) {
    var v = afstandWoord(meter), kr = rotondeNr(a.soort);
    if (kr === ROND) return (meter < RONDE_BIJ_M ? 'Rijd op de rotonde helemaal rond en neem dezelfde weg terug.' : v + ' een rotonde. Rijd helemaal rond en neem dezelfde weg terug.') + (erna ? ' Daarna meteen ' + WOORD[erna.soort] + '.' : '');
    if (kr) {   // "Over 200 meter een rotonde. Neem de tweede afslag, Voorstraat." en vlak ervoor "Neem op de rotonde de tweede afslag."
      var afslag = 'de ' + RANGEN[kr - 1] + ' afslag', straatK = a.straat ? ', ' + a.straat : '';
      if (meter < RONDE_BIJ_M) return 'Neem op de rotonde ' + afslag + straatK + '.' + (erna ? ' Daarna meteen ' + WOORD[erna.soort] + '.' : '');
      return v + ' een rotonde. Neem ' + afslag + straatK + '.' + (erna ? ' Daarna meteen ' + WOORD[erna.soort] + '.' : '');
    }
    if (erna) {
      var eerst = WOORD[a.soort], dan = WOORD[erna.soort];
      if (a.soort === 'keer') return (a.terug ? 'Keer om en ' + (vervoer === 'wandelen' ? 'loop' : 'rijd') + ' dezelfde weg terug.' : 'Keer hier om.') + ' Daarna meteen ' + dan + '.';
      // van ver met de straatnamen erbij; vlak ervoor zo kort als het kan
      return meter < NU_M ? 'Nu ' + eerst + ', daarna meteen ' + dan + '.' : v + ' ' + eerst + (a.straat ? ', ' + a.straat : '') + ', en daarna meteen ' + dan + (erna.straat ? ', ' + erna.straat : '') + '.';
    }
    if (a.soort === 'aankomst') return meter < NU_M ? 'Je bent bij het eind van de route.' : v + ' ben je bij het eind van de route.';
    if (a.soort === 'keer' && a.terug) return 'Keer om en ' + (vervoer === 'wandelen' ? 'loop' : 'rijd') + ' dezelfde weg terug.';
    if (a.soort === 'keer') return meter < NU_M ? 'Keer hier om.' : v + ' keer je om.';
    if (a.soort === 'kijk') return vervoer === 'auto' ? KIJK_AUTO_ZIN : KIJK_ZIN;
    var naam = a.straat ? ', ' + a.straat + '.' : a.pad ? ', het ' + a.pad + ' op.' : '.';
    var rang = (a.soort === 'links' || a.soort === 'rechts') ? RANG[ervoor(a, meter)] : null;
    if (rang && meter < NU_M) return WOORD[a.soort].charAt(0).toUpperCase() + WOORD[a.soort].slice(1) + ' bij de ' + rang + ' weg' + naam;
    return v + ' ' + WOORD[a.soort] + naam + (rang ? ' Het is de ' + rang + ' weg ' + a.soort + '.' : '');
  }
  // Voor het scherm: drie korte regels. Nooit alleen een pijl: het woord staat er altijd bij.
  function scherm(a, meter) {
    // nog niet bij het stuk: de afstand erbij; op het stuk zelf: "hier"
    if (a.soort === 'kijk') return { afstand: meter >= NU_M ? afstandWoord(meter) : '', woord: meter >= NU_M ? 'kijk op de kaart' : 'Kijk op de kaart', straat: meter >= NU_M ? 'daar weet ik de afslagen niet' : 'hier weet ik de afslagen niet', soort: 'kijk' };
    if (rotondeNr(a.soort) === ROND) return { afstand: afstandWoord(meter), woord: 'Rotonde, helemaal rond', straat: 'dezelfde weg terug', soort: a.soort };
    if (rotondeNr(a.soort)) return { afstand: afstandWoord(meter), woord: 'Rotonde, ' + RANGEN[rotondeNr(a.soort) - 1] + ' afslag', straat: a.straat || '', soort: a.soort };
    var w = a.soort === 'aankomst' ? 'Eind van de route' : WOORD[a.soort];
    return { afstand: afstandWoord(meter), woord: w.charAt(0).toUpperCase() + w.slice(1), straat: a.terug ? 'dezelfde weg terug' : a.straat || (a.pad ? 'het ' + a.pad + ' op' : ''), soort: a.soort };
  }

  // ---- 678/563: de VASTE routes. Hun afslagen zijn bij het bouwen uitgerekend (tools/luisterroute-nieuw/afslagen.js) en
  // staan bij de route: `lijst` = [{ m, s, n, p }], `gaten` = [[van, tot]] = de stukken waar de tekening en het wegenbestand
  // het niet eens zijn. Daar zeggen we geen afslag maar eerlijk "kijk op de kaart".
  var KIJK_ZIN = 'Kijk op de kaart. Hier weet ik de afslagen niet.', KIJK_AUTO_ZIN = 'Volg hier de borden. Ik weet de afslagen hier niet.';
  function vast(lijst, gaten, totM) {
    var uit = (lijst || []).map(function (a) { var r = { opMeter: a.m, soort: a.s, straat: a.n || '', pad: a.p || '' }; if (a.k) r.kruising = { lat: a.k[0], lon: a.k[1] }; return r; });
    (gaten || []).forEach(function (g) { uit.push({ opMeter: g[0], totMeter: g[1], soort: 'kijk', straat: '', pad: '' }); });
    uit.sort(function (a, b) { return a.opMeter - b.opMeter; });
    return metAankomst(uit, totM);
  }
  // Ben je nu op een stuk waar we de afslagen niet weten?
  function inGat(afslagen, voortgang) {
    for (var i = 0; i < (afslagen || []).length; i++) if (afslagen[i].soort === 'kijk' && afslagen[i].opMeter <= voortgang && voortgang < afslagen[i].totMeter) return afslagen[i];
    return null;
  }
  // Van een vaste route af: die rekenen we NIET opnieuw uit (hij is met de hand gemaakt). We wijzen terug naar het punt van
  // de lijn VOORUIT dat het dichtst bij is: hoe ver en welke kant op.
  var WIND = ['het noorden', 'het noordoosten', 'het oosten', 'het zuidoosten', 'het zuiden', 'het zuidwesten', 'het westen', 'het noordwesten'];
  function windrichting(graden) { return WIND[Math.round((((graden % 360) + 360) % 360) / 45) % 8]; }
  function terug(lijn, cum, plek, voortgang) {
    var o = K.opLijn(lijn, cum, plek, voortgang), i = Math.min(o.i, lijn.length - 2), d = cum[i + 1] - cum[i], t = d > 0 ? (o.meter - cum[i]) / d : 0;
    var p = { lat: lijn[i].lat + (lijn[i + 1].lat - lijn[i].lat) * t, lon: lijn[i].lon + (lijn[i + 1].lon - lijn[i].lon) * t };
    var m = o.afstand >= 1000 ? String(Math.round(o.afstand / 100) / 10).replace('.', ',') + ' kilometer' : Math.round(o.afstand / 10) * 10 + ' meter';
    return { punt: p, meter: o.meter, afstand: o.afstand, kant: windrichting(peiling(plek, p)), zin: 'De route ligt ' + m + ' naar ' + windrichting(peiling(plek, p)) + '.' };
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
    // 678/569: het nieuwe begin mag uit stukken bestaan (naar je tussenstop, en daarna verder): elk stuk is een eigen been
    var benen = [], bm = 0, delen = been.delen || [{ randen: been.randen, meters: nieuwBegin }];
    delen.forEach(function (d, nr) {
      var eind = nr === delen.length - 1 ? nieuwBegin : Math.min(nieuwBegin, bm + d.meters);
      benen.push({ randen: d.randen, beginM: bm, eindM: eind }); bm = eind;
    });
    (rit.benen || []).forEach(function (b) {
      if (b.beginM >= doelM - 0.5) benen.push({ randen: b.randen, beginM: b.beginM + schuif, eindM: b.eindM + schuif });
    });
    var stukken = [{ weg: true, lijn: been.lijn }];
    if (rit.lijn.length - i >= 2) stukken.push({ weg: true, lijn: rit.lijn.slice(i) });
    return { lijn: lijn, cum: cum, sm: sm, benen: benen, stukken: stukken };
  }

  // ---- 678/615: een tussenstop op een VASTE route. De route zelf verandert niet: op meter `m` ga je er even af, en over dezelfde plek kom je er weer op.
  // `heen` en `terug` = [{ lat, lon }] van de route naar de stop en weer naar de route; `erbij` = de afslagen daarop (meters vanaf `m`). Alles na `m`
  // schuift op. Geeft { lijn, cum, sm, afslagen, langerM, stopM }.
  var UITSTAP_KNIK_M = 15;
  function uitstap(rit, m, heen, terug, erbij) {
    var i = 0; while (i < rit.cum.length - 2 && rit.cum[i + 1] <= m) i++;
    var d = rit.cum[i + 1] - rit.cum[i], t = d > 0 ? Math.max(0, Math.min(1, (m - rit.cum[i]) / d)) : 0, a = rit.lijn[i], b = rit.lijn[i + 1];
    var p = { lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t };
    var los = [p].concat(heen, terug, [p]), c = K.cumulatief(los), langer = c[c.length - 1], stop = c[heen.length];
    var lijn = rit.lijn.slice(0, i + 1).concat(los, rit.lijn.slice(i + 1)), cum = K.cumulatief(lijn);
    function schuif(x) { return x > m ? x + langer : x; }
    var af = [];
    (rit.afslagen || []).forEach(function (x) {
      if (x.totMeter > m && x.opMeter < m) { af.push(Object.assign({}, x, { totMeter: Math.round(m) }), Object.assign({}, x, { opMeter: Math.round(m + langer), totMeter: x.totMeter + langer })); return; }
      af.push(Object.assign({}, x, { opMeter: schuif(x.opMeter) }, x.totMeter == null ? {} : { totMeter: schuif(x.totMeter) }));
    });
    (stop > UITSTAP_KNIK_M ? erbij || [] : []).forEach(function (x) { af.push(Object.assign({}, x, { opMeter: Math.round(x.opMeter + m) })); });
    // van de route af, en er weer op: die twee afslagen kent het wegennet niet, want de route is getekend
    var voor = rit.lijn.slice(0, i + 1).concat([p]), na = [p].concat(rit.lijn.slice(i + 1));
    function knik(x, y, op) {
      if (x.length < 2 || y.length < 2) return;
      var s = soortVan(((richtingBij(y, false) - richtingBij(x, true)) + 540) % 360 - 180);
      if (s !== 'rechtdoor') af.push({ opMeter: Math.round(op), soort: s, straat: '', pad: '' });
    }
    var uitdun = function (l) { return l.filter(function (q, nr) { return !nr || K.afstandM(l[nr - 1], q) > 0.5; }); };
    // 678/850: ligt de stop maar een paar meter naast de route, dan loop of rijd je gewoon door: geen "rechtsaf, en daarna meteen rechtsaf"
    if (stop > UITSTAP_KNIK_M) { knik(uitdun(voor), uitdun([p].concat(heen)), m); knik(uitdun(heen.slice(-1).concat(terug, [p])), uitdun(na), m + langer); }
    af.sort(function (x, y) { return x.opMeter - y.opMeter; });
    return { lijn: lijn, cum: cum, afslagen: af, langerM: langer, stopM: m + stop, sm: rit.sm.map(function (x) { return Object.assign({}, x, { meter: schuif(x.meter) }); }) };
  }

  // Het eind van het stuk waar je op bent. Ben je daar al vlakbij (binnen `dichtM`), dan het eind van het stuk erna.
  function doelVan(benen, voortgang, dichtM) {
    for (var i = 0; i < (benen || []).length; i++) if (benen[i].eindM > voortgang + (dichtM || 0)) return benen[i].eindM;
    return null;
  }

  // ---- 678/741: DE WEG TERUG naar de route. Waar mag je er weer op: liever vooruit dan achter je, maar nooit meer dan `SLA_M` route
  // overslaan en nooit voorbij een plek met een verhaal dat je nog niet had (`stopM`). Nog niet begonnen en ver van het begin: dan
  // mag je er ook halverwege op, anders reed je eerst het hele eind naar het begin. Geeft meters langs de route.
  var SLA_M = { wandelen: 200, fietsen: 600, auto: 2000 }, VER_VAN_BEGIN_M = 3000;
  function aansluitPunten(q) {
    var grens = Math.min(q.vt + (SLA_M[q.vervoer] || SLA_M.wandelen), q.stopM == null ? q.eindM : Math.max(q.vt, q.stopM), q.eindM), uit = [];
    function erbij(m) { if (!uit.some(function (x) { return Math.abs(x - m) < 30; })) uit.push(m); }
    erbij(q.vt);
    [q.dichtstM, q.vt + (grens - q.vt) / 3, q.vt + (grens - q.vt) * 2 / 3, grens].forEach(function (m) { if (m != null && m >= q.vt && m <= grens) erbij(m); });
    if (!q.begonnen && q.dichtstM != null && q.beginVerM > VER_VAN_BEGIN_M && q.dichtstVerM < q.beginVerM / 2) erbij(q.dichtstM);
    return uit;
  }
  // 678/767: lukt geen van die punten, dan verder kijken: een eind terug (je rijdt dat stuk nog een keer) en verder vooruit dan
  // `SLA_M`. Nog steeds nooit voorbij een plek met een verhaal dat je niet had: er wordt niets overgeslagen.
  function meerPunten(q) {
    var max = Math.max(q.vt, Math.min(q.stopM == null ? q.eindM : q.stopM, q.eindM)), van = Math.min(q.vt + (SLA_M[q.vervoer] || SLA_M.wandelen), max), uit = [];
    function erbij(m) { if (m >= 0 && m <= max && !uit.some(function (x) { return Math.abs(x - m) < 30; })) uit.push(m); }
    [q.vt - 150, q.vt - 500, q.vt - 1500, 0, van + (max - van) / 3, van + (max - van) * 2 / 3, max].forEach(erbij);
    return uit;
  }
  // 678/767 (keuze van 26 december): ligt de route vlak voor je, dan stuur ik je geen kilometers terug voor een plek die je oversloeg. `gewoon` en `vooruit` = hoe lang de weg
  // terug is (null = die is er niet). Vooruit wint pas als de gewone weg meer dan drie kilometer langer is EN meer dan twee keer zo lang.
  var VOORUIT_SCHEELT_M = 3000;
  // 678/811: en nooit als je daarmee meer route overslaat dan twee keer die weg: op de Slaperdijk verviel er zo 39 kilometer, om er 15 te sparen (678/816).
  var OVERSLAAN_MAX = 2;
  // 678/851: `overM` = hoeveel route je met vooruit extra overslaat vergeleken met de gewone weg terug. Die meters rijd je anders ook nog; eerst telden ze niet mee.
  function liefstVooruit(gewoon, vooruit, slaM, overM) { var om = gewoon + Math.max(0, overM || 0); return vooruit != null && (gewoon == null || (gewoon > vooruit && om - vooruit > VOORUIT_SCHEELT_M && om > 2 * vooruit && !(slaM > OVERSLAAN_MAX * gewoon))); }
  // De punten vooruit: het dichtste punt van de route, en er vlak voor en vlak na (soms ligt er water tussen). Nooit voorbij `grensM`: een punt dat je zelf koos, of waar je omkeert.
  function vooruitPunten(dichtstM, vt, grensM) { return [dichtstM, dichtstM + 400, dichtstM - 400, dichtstM + 1000].filter(function (m) { return m > vt && m <= grensM; }); }
  // de afslag op de plek waar twee lijnen aan elkaar komen (de weg terug en de route); null = rechtdoor
  function aanknik(voor, na, op) {
    var uitdun = function (l) { return l.filter(function (q, nr) { return !nr || K.afstandM(l[nr - 1], q) > 0.5; }); }, x = uitdun(voor), y = uitdun(na);
    if (x.length < 2 || y.length < 2) return null;
    var d = ((richtingBij(y, false) - richtingBij(x, true)) + 540) % 360 - 180, s = soortVan(d);
    return s === 'rechtdoor' ? null : { opMeter: Math.round(op), soort: s, straat: '', pad: '', hoek: d };
  }

  var A = { SLA_M: SLA_M, VOORUIT_SCHEELT_M: VOORUIT_SCHEELT_M, aansluitPunten: aansluitPunten, meerPunten: meerPunten, liefstVooruit: liefstVooruit, vooruitPunten: vooruitPunten, aanknik: aanknik, doelVan: doelVan, uitstap: uitstap, SNELHEID: SNELHEID, FASES: FASES, VOORBIJ_M: VOORBIJ_M, vanBenen: vanBenen, kluitjes: kluitjes, rotondes: rotondes, metRotondes: metRotondes, rotondeNr: rotondeNr, metAankomst: metAankomst, graden: graden, drempel: drempel, kies: kies,
    zin: zin, scherm: scherm, pijl: pijl, afstandWoord: afstandWoord, soortVan: soortVan, peiling: peiling, omleiden: omleiden, WOORD: WOORD,
    vast: vast, inGat: inGat, terug: terug, windrichting: windrichting, naamVan: naamVan, geenNaam: geenNaam, KIJK_ZIN: KIJK_ZIN, KIJK_AUTO_ZIN: KIJK_AUTO_ZIN, rustS: rustS, onderbreekt: onderbreekt, ervoor: ervoor, TERUG_FASE: TERUG_FASE,
    ZIJ: { zoek: ZIJ_ZOEK_M, voor: ZIJ_VOOR_M, na: ZIJ_NA_M, min: ZIJ_MIN_M }, NU_M: NU_M };
  if (typeof module === 'object' && module.exports) module.exports = A; else wortel.LRAfslag = A;
})(this);
