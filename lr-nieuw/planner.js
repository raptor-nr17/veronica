/* 370: overgenomen van Cowork (7 okt, in Chrome getest met echte NWB/WKD-gegevens), met daaronder
 * het compacte net en de planner voor de telefoon. Het proefscherm van Cowork (de kaart die live
 * laadt) staat er niet meer in: de telefoon laadt het voorbereide net (net/<provincie>.json.gz). */
/* Trekkerroute: routeplanner voor trekkers op het Nationaal Wegenbestand (NWB) met de toegangsregels uit de
 * Wegkenmerkendatabase (WKD) van Rijkswaterstaat. Alles live opgehaald (CC0), rekent in de browser.
 *  - Trekker mag een wegvak op in een richting als WKD lndbw_h / lndbw_t = J (h = in tekenrichting van het wegvak).
 *  - Geen WKD-regel? Dan gelden de NWB-soort (geen fiets-/voetpaden) en de rijrichting.
 *  - Hoogte-, last- en breedtebeperkingen uit de WKD sluiten een wegvak af als de combinatie te groot is.
 *  - Ter vergelijking rekent hij ook de route voor een gewone auto.
 */
(function (wortel, maak) {
  if (typeof module === "object" && module.exports) module.exports = maak();
  else wortel.Trekkerroute = maak();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var NIET_RIJBAAN = { FP: 1, VP: 1, PP: 1, BU: 1, BUS: 1, VV: 1, TRAM: 1, RP: 1 };   // fietspad, voetpad, parkeer, bus, ruiterpad
  var AUTOSNEL = function (p) { return p.wegbehsrt === "R" || String(p.wegnummer || "").charAt(0) === "0" && p.wegbehsrt === "R"; };

  // 384: DRIE TALEN op de trekkerpagina, en sinds 392 ook op de scooterpagina. Daar laadt taal.js
  // window.TrekTaal; zonder (in Node) blijft alles letterlijk zoals het er staat: Nederlands.
  function trekTaal() { return typeof window !== "undefined" && window.TrekTaal ? window.TrekTaal : null; }
  function taalNu() { var tt = trekTaal(); return tt && (tt.taal === "de" || tt.taal === "en") ? tt.taal : "nl"; }
  function vt(s) {
    var tt = trekTaal(), a = Array.prototype.slice.call(arguments, 1);
    if (tt) return tt.t.apply(null, arguments);
    return String(s).replace(/\{(\d)\}/g, function (_, i) { return a[i] == null ? "" : a[i]; });
  }
  function getal(x) { return taalNu() === "en" ? String(x) : String(x).replace(".", ","); }

  function lengteKm(g) {
    var c = g.type === "LineString" ? [g.coordinates] : g.coordinates, d = 0;
    c.forEach(function (l) {
      for (var i = 1; i < l.length; i++) {
        var dx = (l[i][0] - l[i - 1][0]) * Math.cos(l[i][1] * Math.PI / 180) * 111.32, dy = (l[i][1] - l[i - 1][1]) * 111.32;
        d += Math.sqrt(dx * dx + dy * dy);
      }
    });
    return d;
  }

  function autoSnelheid(p) {
    var f = +p.frc;
    return f <= 1 ? 100 : f <= 3 ? 80 : f <= 5 ? 60 : 30;
  }

  /**
   * Bouw de netwerken. nwb: GeoJSON-features van wegvakken; wkd: {wvk_id: properties} van verkeerstypen;
   * beperk: {wvk_id: {hoogte, last, breedte}} (in meter/ton, laagste waarde per wegvak).
   * profiel: {snelheid, breedte, hoogte, gewicht}
   */
  function bouwGraaf(nwb, wkd, beperk, profiel, soort) {
    var knopen = {}, randen = {};
    function rand(a, b, km, minuten, f, richting) {
      (randen[a] = randen[a] || []).push({ naar: b, km: km, min: minuten, f: f, r: richting });
    }
    nwb.forEach(function (f) {
      var p = f.properties, a = p.jte_id_beg, b = p.jte_id_end;
      if (a == null || b == null) return;
      var g = f.geometry, c = g.type === "LineString" ? g.coordinates : g.coordinates[0];
      var cEind = g.type === "LineString" ? g.coordinates[g.coordinates.length - 1] : g.coordinates[g.coordinates.length - 1][g.coordinates[g.coordinates.length - 1].length - 1];
      knopen[a] = knopen[a] || c[0]; knopen[b] = knopen[b] || cEind;
      if (NIET_RIJBAAN[p.bst_code]) return;
      var km = lengteKm(g), w = wkd[p.wvk_id], heen, terug;
      var rr = p.rijrichtng;   // B beide, H heen, T terug, O onbekend
      var richtH = rr !== "T", richtT = rr !== "H";
      if (soort === "trekker") {
        if (w) { heen = w.lndbw_h === "J"; terug = w.lndbw_t === "J"; }
        else { heen = richtH; terug = richtT; if (AUTOSNEL(p)) heen = terug = false; }
        var bp = beperk[p.wvk_id];
        if (bp && ((bp.hoogte && bp.hoogte < profiel.hoogte) || (bp.last && bp.last < profiel.gewicht) || (bp.breedte && bp.breedte < profiel.breedte))) heen = terug = false;
        var v = profiel.snelheid;
        var minuten = km / v * 60;
        if (p.bst_code === "PAR" || p.bst_code === "VWG") minuten *= 0.95;   // parallelweg iets voorkeur
        if (heen) rand(a, b, km, minuten, f, "h");
        if (terug) rand(b, a, km, minuten, f, "t");
      } else {
        if (w) { heen = w.auto_h === "J"; terug = w.auto_t === "J"; }
        else { heen = richtH; terug = richtT; }
        var mA = km / autoSnelheid(p) * 60;
        if (heen) rand(a, b, km, mA, f, "h");
        if (terug) rand(b, a, km, mA, f, "t");
      }
    });
    return { knopen: knopen, randen: randen };
  }

  function dichtsteKnoop(graaf, lat, lon) {
    var beste = null, bd = Infinity;
    for (var id in graaf.randen) {
      var c = graaf.knopen[id]; if (!c) continue;
      var dx = (c[0] - lon) * Math.cos(lat * Math.PI / 180), dy = c[1] - lat, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; beste = id; }
    }
    return beste;
  }

  // Dijkstra met een eenvoudige binaire hoop
  function kortste(graaf, van, naar) {
    var dist = {}, vorige = {}, hoop = [[0, van]]; dist[van] = 0;
    function duw(x) { hoop.push(x); var i = hoop.length - 1; while (i > 0) { var o = (i - 1) >> 1; if (hoop[o][0] <= hoop[i][0]) break; var t = hoop[o]; hoop[o] = hoop[i]; hoop[i] = t; i = o; } }
    function pak() { var top = hoop[0], l = hoop.pop(); if (hoop.length) { hoop[0] = l; var i = 0; for (;;) { var a = 2 * i + 1, b = a + 1, m = i; if (a < hoop.length && hoop[a][0] < hoop[m][0]) m = a; if (b < hoop.length && hoop[b][0] < hoop[m][0]) m = b; if (m === i) break; var t = hoop[m]; hoop[m] = hoop[i]; hoop[i] = t; i = m; } } return top; }
    hoop = []; duw([0, van]);
    while (hoop.length) {
      var x = pak(), d = x[0], u = x[1];
      if (u === naar) break;
      if (d > dist[u]) continue;
      (graaf.randen[u] || []).forEach(function (r) {
        var nd = d + r.min;
        if (dist[r.naar] === undefined || nd < dist[r.naar]) { dist[r.naar] = nd; vorige[r.naar] = { van: u, rand: r }; duw([nd, r.naar]); }
      });
    }
    if (dist[naar] === undefined) return null;
    var stukken = [], km = 0, n = naar;
    while (n !== van) { var v = vorige[n]; stukken.unshift(v.rand); km += v.rand.km; n = v.van; }
    return { minuten: dist[naar], km: km, stukken: stukken };
  }

  /** Welke stukken van de trekkerroute zijn voor auto's verboden? (het 'geheime' weggetje) */
  function alleenTrekker(route, wkd) {
    return route.stukken.filter(function (r) {
      var w = wkd[r.f.properties.wvk_id];
      return w && (r.r === "h" ? w.auto_h === "N" : w.auto_t === "N");
    });
  }

  /* ======================================================================================
   * 370: HET VOORBEREIDE NET (tools/trekker/bouw-net.mjs) en de planner op de telefoon.
   * Bovenstaande functies werken op de RUWE gegevens (NWB + WKD, zoals in de proef van Cowork).
   * Hieronder dezelfde regels op een COMPACT net: een keer per maand op een computer gebouwd,
   * zodat de telefoon niet heel Friesland live hoeft op te halen.
   * ====================================================================================== */

  var VLAG = { TH: 1, TT: 2, AH: 4, AT: 8, PAR: 16, WKD: 32, CORR: 64, PROV: 128,
    // 376: de scooter-modus. Fiets, snorfiets en bromfiets per richting, en of het wegvak een
    // FIETS-/BROMMERPAD is (NWB bst_code FP) in plaats van een rijbaan. De trekker en de auto kijken
    // alleen naar hun eigen bits, dus voor hen verandert er niets.
    FH: 256, FT: 512, SH: 1024, ST: 2048, BH: 4096, BT: 8192, FP: 16384,
    // 376: binnen de bebouwde kom (WKD komgrenzen, minstens de helft van het wegvak).
    KOM: 32768,
    // 385: wat een NDW-verkeersbord zegt, op een wegvak ZONDER WKD-regel en zonder correctie
    // (de WKD blijft leidend). NDW = er is een bord gelezen; ONZ = onderbord met alleen
    // "uitgezonderd", voor wie staat er niet bij; BEST = uitgezonderd bestemmingsverkeer (alleen als
    // laatste stuk naar de bestemming); A40 = C9 met onderbord "sneller dan 25": alleen voor een
    // trekker die 40 mag. Een bord zonder uitzondering (MAG NIET) sluit gewoon TH/TT, met NDW erbij.
    NDW: 65536, ONZ: 131072, BEST: 262144, A40: 524288,
    // 387 (besluit 1 van de eigenaar, 10 okt): de WKD zegt "trekker mag", maar een NDW-bord zonder
    // bruikbare uitzondering zegt "mag niet". Het BORD gaat voor -- de app zegt de chauffeur zelf dat
    // de borden voorgaan -- maar niet als harde sluiting: de koppeling bord-wegvak kan er een keer naast
    // zitten. Dus ONZEKER: standaard vermeden, en melding b als je er toch langs rijdt.
    TEGEN: 1048576,
    // 394: een WAARNEMING (camera) of MELDING (chauffeur) zegt: hier mag het misschien niet. Telt als
    // onzeker ("gemeld"): standaard vermeden, nooit een harde sluiting en nooit een opening.
    MELD: 2097152 };

  /**
   * 394 (stap 1 van het trekkeronderzoek, 11 oktober): DE KERNREGEL.
   * "De camera en meldingen van chauffeurs mogen de app alleen VOORZICHTIGER maken, nooit minder
   * voorzichtig." Dit is de ENE poort waar een waarneming of melding een wegvak mag raken. Hij kan
   * alleen VLAG.MELD zetten. Hij zet nooit een toegang aan (TH, TT, AH, AT, fiets, snor, brom) en
   * haalt nooit een beperking weg (NDW, ONZ, BEST, A40, TEGEN, MELD). Een soort die iets zou OPENEN
   * ("mag", "kan wel", "hier ontbreekt een pad") doet hier NIETS: openen gaat alleen via een
   * correctie die een mens goedkeurt (correcties.json, regelsWegvak). check_alleen_voorzichtiger.js
   * toetst dit op elk getal en op de planner.
   */
  var TOEGANG = VLAG.TH | VLAG.TT | VLAG.AH | VLAG.AT | VLAG.FH | VLAG.FT | VLAG.SH | VLAG.ST | VLAG.BH | VLAG.BT;
  var BEPERKING = VLAG.NDW | VLAG.ONZ | VLAG.BEST | VLAG.A40 | VLAG.TEGEN | VLAG.MELD;
  var VOORZICHTIGE_SOORTEN = { magniet: 1, pastniet: 1, dicht: 1, onzeker: 1 };
  function alleenVoorzichtiger(f, w) {
    if (typeof f !== "number" || !w || !VOORZICHTIGE_SOORTEN[w.soort]) return f;
    var uit = f | VLAG.MELD;
    // Het vangnet: mocht iemand hierboven ooit iets veranderen, dan geldt nog steeds de regel.
    if ((uit & ~f & TOEGANG) || (f & ~uit & BEPERKING)) return f;
    return uit;
  }
  // 421 (stap 23): de EIGEN waarschuwing van een chauffeur werkt meteen, voor hem zelf, met een einddatum. Alleen
  // waarschuwend: "mag wel" opent nooit iets (dat gaat alleen via een correctie die een mens goedkeurt). De soorten
  // komen uit de vaste keuzes van "Klopt niet"; alles wat hier niet staat doet NIETS.
  var EIGEN_DAGEN = 24 * 3600 * 1000;
  var EIGEN_REGELS = {
    "trekker-verboden": { soort: "magniet", dagen: 90 }, "scooter-verboden": { soort: "magniet", dagen: 90 },
    "te-smal": { soort: "pastniet", dagen: 90 }, "te-laag": { soort: "pastniet", dagen: 90 }, "te-zwaar": { soort: "pastniet", dagen: 90 },
    "weg-dicht": { soort: "dicht", dagen: 3 }, "werk-aan-de-weg": { soort: "dicht", dagen: 14 }
  };
  function eigenWaarschuwing(meldSoort, wvk, nu) {
    var r = EIGEN_REGELS[meldSoort];
    if (!r || !wvk) return null;
    return { wvk: String(wvk), soort: r.soort, tot: nu + r.dagen * EIGEN_DAGEN, bron: "eigen" };
  }
  // De lijst [{wvk, soort, tot}] als waarnemingen op een KOPIE van het net; verlopen telt niet.
  function metEigenWaarschuwingen(net, lijst, nu) {
    var index = {};
    for (var i = 0; i < net.randen.id.length; i++) index[net.randen.id[i]] = i;
    var w = (lijst || []).filter(function (x) { return x && x.tot > nu && index[x.wvk] !== undefined; })
      .map(function (x) { return { e: index[x.wvk], soort: x.soort, bron: "eigen" }; });
    return w.length ? pasWaarnemingenToe(net, w) : net;
  }
  /**
   * 430 (stap 33): WAAR HOORT EEN WAARNEMING BIJ? Een bord dat de camera ziet staat op een plek, niet op een wegvak.
   * Staat het binnen KRUISPUNT_M van een kruispunt (een knoop met drie of meer wegen, fietspaden niet meegeteld), dan is
   * niet te zeggen bij welke weg het hoort: dan wordt ELKE weg aan dat kruispunt "onzeker" (alleen VLAG.MELD, via
   * alleenVoorzichtiger) in plaats van er een te gokken. Anders het dichtstbijzijnde wegvak binnen WAARNEMING_M, met de
   * soort zoals waargenomen. Verder weg: niets. Uit: [{e, soort, bron: "camera", kruispunt}] -- voor pasWaarnemingenToe.
   */
  var KRUISPUNT_M = 25, WAARNEMING_M = 30;
  function waarnemingOpNet(net, lat, lon, soort) {
    if (!VOORZICHTIGE_SOORTEN[soort]) return [];
    var r = net.randen, k = net.knopen, kx = 111320 * Math.cos(lat * Math.PI / 180) / 1e5, ky = 110540 / 1e5;
    var x0 = lon * 1e5, y0 = lat * 1e5, ver = 2000 / (111320 * Math.cos(lat * Math.PI / 180)) * 1e5;
    var graad = {}, bij = {}, besteE = -1, bd = Infinity, e;
    for (e = 0; e < r.a.length; e++) {
      var a = r.a[e], b = r.b[e];
      if (Math.abs(k.x[a] - x0) > ver && Math.abs(k.x[b] - x0) > ver) continue;   // ruim 2 km: snel overslaan
      if (r.f[e] & VLAG.FP) continue;
      graad[a] = (graad[a] || 0) + 1; graad[b] = (graad[b] || 0) + 1;
      (bij[a] = bij[a] || []).push(e); (bij[b] = bij[b] || []).push(e);
      var l = lijnVan(net, e, "h");
      for (var i = 0; i + 1 < l.length; i++) {
        var ax = (l[i][0] * 1e5 - x0) * kx, ay = (l[i][1] * 1e5 - y0) * ky, bx = (l[i + 1][0] * 1e5 - x0) * kx, by = (l[i + 1][1] * 1e5 - y0) * ky;
        var dx = bx - ax, dy = by - ay, t = dx || dy ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy))) : 0;
        var d = Math.hypot(ax + t * dx, ay + t * dy);
        if (d < bd) { bd = d; besteE = e; }
      }
    }
    var knoop = -1, kd = Infinity;
    Object.keys(graad).forEach(function (n) {
      if (graad[n] < 3) return;
      var d = Math.hypot((k.x[n] - x0) * kx, (k.y[n] - y0) * ky);
      if (d <= KRUISPUNT_M && d < kd) { kd = d; knoop = +n; }
    });
    if (knoop >= 0) return bij[knoop].map(function (x) { return { e: x, soort: "onzeker", bron: "camera", kruispunt: true }; });
    return besteE >= 0 && bd <= WAARNEMING_M ? [{ e: besteE, soort: soort, bron: "camera", kruispunt: false }] : [];
  }
  /**
   * 438 (stap 41): OP AFSTAND UITGEZET. De lijst van de beheerder ({wegvakken: [id], gemeenten: [naam]}) op een KOPIE
   * van het net: die wegvakken (of elk wegvak in die gemeente) gaan DICHT voor elk voertuig van deze app. Alleen dicht:
   * er wordt nooit een toegang gezet en nooit een beperking weggehaald. Zonder gemeenten in het net (randen.gm) kan
   * een gemeente niet uit; dat staat dan in `nietGevonden`.
   */
  function metUitgezet(net, uit) {
    var w = (uit && uit.wegvakken) || [], g = (uit && uit.gemeenten) || [];
    if (!w.length && !g.length) return net;
    var r = net.randen, f = Array.prototype.slice.call(r.f), zet = {}, gmNr = {}, gevonden = {};
    w.forEach(function (id) { zet[String(id)] = 1; });
    (net.gemeenten || []).forEach(function (naam, i) { if (g.indexOf(naam) >= 0) gmNr[i] = naam; });
    for (var e = 0; e < f.length; e++) {
      var gm = r.gm ? gmNr[r.gm[e]] : undefined;
      if (zet[r.id[e]] || gm !== undefined) {
        f[e] = f[e] & ~TOEGANG;
        gevonden[zet[r.id[e]] ? "w:" + r.id[e] : "g:" + gm] = 1;
      }
    }
    var niet = w.filter(function (id) { return !gevonden["w:" + id]; }).concat(g.filter(function (n) { return !gevonden["g:" + n]; }));
    return Object.assign({}, net, { randen: Object.assign({}, r, { f: f }), uitgezet: { wegvakken: w.length, gemeenten: g.length, nietGevonden: niet } });
  }
  /** Waarnemingen [{e, bron, soort}] op een KOPIE van het net. Het officiele net blijft ongewijzigd. */
  function pasWaarnemingenToe(net, lijst) {
    var f = Array.prototype.slice.call(net.randen.f);
    (lijst || []).forEach(function (w) { if (w && w.e >= 0 && w.e < f.length) f[w.e] = alleenVoorzichtiger(f[w.e], w); });
    var randen = Object.assign({}, net.randen, { f: f });
    return Object.assign({}, net, { randen: randen });
  }

  /**
   * 376: de voertuigen van de scooter-modus. kmu = de wettelijke grens op de rijbaan, fp = op een
   * fiets-/brommerpad. De bromfiets mag op een brommerpad 30 binnen en 40 buiten de bebouwde kom;
   * de kom staat (nog) niet in het net, dus rekenen we met 35 en tonen we beide.
   * Een speed pedelec is wettelijk een bromfiets. Een e-step/LEV volgt de fiets (alleen RDW-goedgekeurd).
   */
  var SCOOTER = {
    snorfiets:    { h: 1024, t: 2048, kmu: 25, fp: 25, naam: "snorfiets", geen: "Hier geen snorfietsen." },
    bromfiets:    { h: 4096, t: 8192, kmu: 45, fp: 35, fpTekst: "30 in de kom, 40 erbuiten", naam: "bromfiets", geen: "Hier geen brommers." },
    speedpedelec: { h: 4096, t: 8192, kmu: 45, fp: 35, fpTekst: "30 in de kom, 40 erbuiten", naam: "speed pedelec", geen: "Hier geen brommers." },
    lev:          { h: 256, t: 512, kmu: 25, fp: 25, naam: "e-step", geen: "Hier geen e-steps." }
  };

  /**
   * Wie mag waar, voor EEN wegvak, ZONDER profiel (de maten komen pas op de telefoon).
   * Volgorde, de strengste bron eerst die er IS:
   *  1. een correctie (met de hand of een goedgekeurde bordfoto) -- alleen voor de trekker;
   *  2. de WKD-regel (lndbw_h/t, auto_h/t): leidend per wegvak;
   *  3. de provinciale laag (Fryslan: LANDBOUWVERKEER 1 rijbaan, 2 alleen parallelweg, 3 beide),
   *     alleen op een provinciale weg zonder WKD-regel;
   *  4. de NWB-rijrichting, en nooit een rijksweg (wegbehsrt R).
   * Fiets-, voet-, parkeer- en buspaden doen niet mee (null).
   */
  function regelsWegvak(p, w, provCode, corr, bord) {
    var rr = p.rijrichtng, richtH = rr !== "T", richtT = rr !== "H", v = 0, th, tt, ah, at;
    // 376: een fiets-/brommerpad doet WEL mee, maar alleen voor de scooter-modus (geen TH/TT/AH/AT).
    // Zonder WKD-regel alleen de fiets: een snor- of bromfiets op een pad zonder gegevens is een gok.
    if (p.bst_code === "FP") {
      var pv = VLAG.FP | (w ? VLAG.WKD : 0);
      if (w) {
        if (w.fiets_h === "J") pv |= VLAG.FH; if (w.fiets_t === "J") pv |= VLAG.FT;
        if (w.snrfts_h === "J") pv |= VLAG.SH; if (w.snrfts_t === "J") pv |= VLAG.ST;
        if (w.brmfts_h === "J") pv |= VLAG.BH; if (w.brmfts_t === "J") pv |= VLAG.BT;
      } else { if (richtH) pv |= VLAG.FH; if (richtT) pv |= VLAG.FT; }
      return pv & (VLAG.FH | VLAG.FT | VLAG.SH | VLAG.ST | VLAG.BH | VLAG.BT) ? pv : null;
    }
    if (NIET_RIJBAAN[p.bst_code]) return null;
    if (w) { ah = w.auto_h === "J"; at = w.auto_t === "J"; } else { ah = richtH; at = richtT; }
    if (w) { th = w.lndbw_h === "J"; tt = w.lndbw_t === "J"; v |= VLAG.WKD; }
    else if (provCode && p.wegbehsrt === "P" && p.bst_code !== "PAR" && p.bst_code !== "VWG") {
      var opRijbaan = provCode === 1 || provCode === 3;
      th = opRijbaan && richtH; tt = opRijbaan && richtT; v |= VLAG.PROV;
    } else { th = richtH; tt = richtT; if (AUTOSNEL(p)) th = tt = false; }
    // 385: een NDW-bord, ALLEEN waar geen WKD-regel en geen correctie is. Correctie 2 van
    // 10 oktober: een bord zonder onderbord is MAG NIET, geen onbekend.
    if (bord && !w && !corr && bord.toegang) {
      v |= VLAG.NDW;
      if (bord.toegang === "magniet") th = tt = false;
      else if (bord.toegang === "uitgezonderd") v |= VLAG.ONZ;
      else if (bord.toegang === "bestemming") v |= VLAG.BEST;
    }
    if (bord && w && !corr && bord.toegang === "magniet") v |= VLAG.TEGEN;   // 387: zie VLAG.TEGEN
    // C9 met onderbord "sneller dan 25": wel voor 40, niet voor 25 -- OOK op een weg met WKD-regel
    // (die opent nooit iets; mag de trekker er volgens de WKD niet op, dan blijft het dicht).
    if (bord && bord.alleen40) v |= VLAG.A40;
    if (corr) {
      // Een correctie opent alleen wat de rijrichting toelaat: een bord maakt geen tweerichtingsweg.
      if (corr.trekker_h) th = corr.trekker_h === "J" && (w ? (w.auto_h === "J" || w.lndbw_h === "J" || richtH) : richtH);
      if (corr.trekker_t) tt = corr.trekker_t === "J" && (w ? (w.auto_t === "J" || w.lndbw_t === "J" || richtT) : richtT);
      v |= VLAG.CORR;
    }
    if (th) v |= VLAG.TH; if (tt) v |= VLAG.TT; if (ah) v |= VLAG.AH; if (at) v |= VLAG.AT;
    if (p.bst_code === "PAR" || p.bst_code === "VWG") v |= VLAG.PAR;
    // 376: fiets, snorfiets, bromfiets op de RIJBAAN. Met WKD de WKD; zonder: de rijrichting, en
    // nooit een rijksweg.
    if (w) {
      if (w.fiets_h === "J") v |= VLAG.FH; if (w.fiets_t === "J") v |= VLAG.FT;
      if (w.snrfts_h === "J") v |= VLAG.SH; if (w.snrfts_t === "J") v |= VLAG.ST;
      if (w.brmfts_h === "J") v |= VLAG.BH; if (w.brmfts_t === "J") v |= VLAG.BT;
    } else if (!AUTOSNEL(p)) {
      if (richtH) v |= VLAG.FH | VLAG.SH | VLAG.BH; if (richtT) v |= VLAG.FT | VLAG.ST | VLAG.BT;
    }
    return v;
  }

  // Douglas-Peucker in meters (lokaal plat; op een wegvak is dat ruim nauwkeurig genoeg).
  function vereenvoudig(c, tol) {
    if (c.length <= 2) return c.slice();
    var kl = Math.cos(c[0][1] * Math.PI / 180) * 111320, kb = 110540, houd = new Array(c.length), st = [[0, c.length - 1]];
    houd[0] = houd[c.length - 1] = true;
    while (st.length) {
      var s = st.pop(), a = s[0], b = s[1], max = -1, idx = -1;
      var ax = c[a][0] * kl, ay = c[a][1] * kb, bx = c[b][0] * kl, by = c[b][1] * kb, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      for (var i = a + 1; i < b; i++) {
        var px = c[i][0] * kl, py = c[i][1] * kb, t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
        var ex = ax + t * dx - px, ey = ay + t * dy - py, d = ex * ex + ey * ey;
        if (d > max) { max = d; idx = i; }
      }
      if (idx > 0 && max > tol * tol) { houd[idx] = true; st.push([a, idx], [idx, b]); }
    }
    return c.filter(function (_, i) { return houd[i]; });
  }

  function eenLijn(g) {
    if (g.type === "LineString") return g.coordinates;
    var uit = [];
    g.coordinates.forEach(function (l) { l.forEach(function (p, i) { if (i || !uit.length) uit.push(p); }); });
    return uit;
  }

  /**
   * Bouw het compacte net. nwb: GeoJSON-features; wkd: {wvk_id: properties}; beperk: {wvk_id:
   * {hoogte, last, breedte}}; o: {naam, provincie: {wvk_id: code}, correcties: {wvk_id: {...}},
   * kosten: {wvk_id: factor}, tolerantie (m), gemaakt ("2026-10"), bronnen: [...]}.
   * Coordinaten als gehele getallen (1e-5 graad = ongeveer een meter), lijnen als verschillen.
   */
  function maakNet(nwb, wkd, beperk, o) {
    o = o || {};
    var tol = o.tolerantie || 5, knoopNr = {}, kx = [], ky = [], namen = [], naamNr = {};
    // 385: lg = lengtegrens (cm, C17), al = aslast (ton x 10, C20), sm = de SMALSTE bekende breedte
    // (cm; wegbreedte en wegversmallingen zonder C18) -- alleen een WAARSCHUWING. w blijft de HARDE
    // breedtegrens (C18, of een correctie).
    var r = { a: [], b: [], m: [], f: [], c: [], h: [], l: [], w: [], lg: [], al: [], sm: [], k: [], n: [], g: [], id: [], gm: [], v: [] };
    // 403 (stap 10): de gemeente per wegvak (NWB gme_naam), voor "deze route gaat door: ...". Alleen als
    // het NWB hem levert; anders blijft het net zoals het was.
    var gemeenten = [], gemeenteNr = {};
    function knoop(id, p) {
      if (knoopNr[id] === undefined) { knoopNr[id] = kx.length; kx.push(Math.round(p[0] * 1e5)); ky.push(Math.round(p[1] * 1e5)); }
      return knoopNr[id];
    }
    (nwb || []).forEach(function (f) {
      var p = f.properties || {}, a = p.jte_id_beg, b = p.jte_id_end;
      if (a == null || b == null || !f.geometry) return;
      var vl = regelsWegvak(p, wkd[p.wvk_id], (o.provincie || {})[p.wvk_id], (o.correcties || {})[p.wvk_id], (o.borden || {})[p.wvk_id]);
      if (vl === null) return;
      var lijn = eenLijn(f.geometry), ka = knoop(a, lijn[0]), kb = knoop(b, lijn[lijn.length - 1]);
      var bp = beperk[p.wvk_id] || {}, nm = p.stt_naam || "";
      if (naamNr[nm] === undefined) { naamNr[nm] = namen.length; namen.push(nm); }
      var kort = vereenvoudig(lijn, tol), g = [], vx = 0, vy = 0;
      for (var i = 1; i < kort.length - 1; i++) {        // begin en eind zijn de knopen zelf
        var x = Math.round(kort[i][0] * 1e5), y = Math.round(kort[i][1] * 1e5);
        g.push(x - (i === 1 ? kx[ka] : vx), y - (i === 1 ? ky[ka] : vy)); vx = x; vy = y;
      }
      r.a.push(ka); r.b.push(kb); r.m.push(Math.round(lengteKm(f.geometry) * 1000)); r.f.push(vl); r.c.push(p.frc === undefined || p.frc === null || p.frc === '' ? 7 : +p.frc);   // frc 0 (autosnelweg) is GEEN 7
      r.h.push(bp.hoogte ? Math.round(bp.hoogte * 100) : 0); r.l.push(bp.last ? Math.round(bp.last * 10) : 0);
      r.w.push(bp.breedte ? Math.round(bp.breedte * 100) : 0);
      r.lg.push(bp.lengte ? Math.round(bp.lengte * 100) : 0); r.al.push(bp.aslast ? Math.round(bp.aslast * 10) : 0); r.sm.push(bp.smal ? Math.round(bp.smal * 100) : 0);
      r.k.push(Math.round(((o.kosten || {})[p.wvk_id] || 1) * 100));
      if (o.kom && o.kom[p.wvk_id]) r.f[r.f.length - 1] |= VLAG.KOM;
      r.n.push(naamNr[nm]); r.g.push(g); r.id.push(String(p.wvk_id));
      var gn = p.gme_naam ? String(p.gme_naam) : "";
      if (gn && gemeenteNr[gn] === undefined) { gemeenteNr[gn] = gemeenten.length; gemeenten.push(gn); }
      r.gm.push(gn ? gemeenteNr[gn] : -1);
      // 407 (stap 9): de maximumsnelheid van het wegvak (km/u, WKD), alleen als de bouwer hem levert.
      var mx = o.snelheden ? +o.snelheden[p.wvk_id] : 0;
      r.v.push(mx > 0 ? Math.round(mx) : 0);
    });
    var uit = { v: 1, naam: o.naam || "", gemaakt: o.gemaakt || "", bronnen: o.bronnen || [], kom: !!o.kom, namen: namen, knopen: { x: kx, y: ky }, randen: r };
    if (gemeenten.length) uit.gemeenten = gemeenten; else delete r.gm;
    if (!r.v.some(function (x) { return x > 0; })) delete r.v;
    return uit;
  }

  /** De lijn van rand e in rijrichting ("h" = tekenrichting van het wegvak), als [[lon,lat],...]. */
  function lijnVan(net, e, richting) {
    var r = net.randen, k = net.knopen, a = r.a[e], b = r.b[e], uit = [[k.x[a] / 1e5, k.y[a] / 1e5]], g = r.g[e], x = k.x[a], y = k.y[a];
    for (var i = 0; i < g.length; i += 2) { x += g[i]; y += g[i + 1]; uit.push([x / 1e5, y / 1e5]); }
    uit.push([k.x[b] / 1e5, k.y[b] / 1e5]);
    return richting === "t" ? uit.reverse() : uit;
  }

  // ---- 385: de trekker op een wegvak: maten, snelheid, onzeker ----

  /** Wie rijdt 25: een trekker van 25, of een van 40 met een aanhanger met een WITTE plaat (besluit a). */
  function rijdt25(profiel) { return profiel.snelheid !== 40 || profiel.aanhanger === "wit"; }
  /**
   * 407 (stap 9 van het trekkeronderzoek): DE RIJSNELHEID OP DIT WEGVAK, volgens artikel 22a RVV 1990
   * (versie geldend vanaf 1 juli 2026; gelezen door Cowork op 12 oktober 2026, weergave geen citaat):
   *  - lid 1: 25 km/u, tenzij een ander artikel lager zegt;
   *  - lid 2: 40 km/u buiten de bebouwde kom, en BINNEN de kom op (a) wegen met een vrijliggend
   *    fietspad, (b) wegen die gesloten zijn voor fietsers, en (c) wegen met een maximumsnelheid van
   *    70 km/u -- ook weer alleen als nergens een lagere snelheid geldt.
   * Dat 40 alleen met KENTEKEN mag, staat NIET in wat Cowork van het artikel zag (bron: LTO). De app
   * vraagt het daarom; zonder kenteken of bij twijfel is profiel.snelheid 25 (rijdt25).
   * (a) en (b) leest de WKD als "fiets niet op deze rijbaan" (fiets_h en fiets_t N): voor de snelheid
   * is dat hetzelfde antwoord. (c) en de lagere grens komen uit randen.v (WKD-maximumsnelheden), en
   * alleen als het net ze kent. Weet het net niet waar de kom is, dan 25: bij twijfel de lagere.
   */
  function trekkerKmu(net, e, profiel) {
    var f = net.randen.f[e], v = net.randen.v ? net.randen.v[e] : 0, k;
    if (rijdt25(profiel)) k = 25;
    else if (!net.kom) k = 25;
    else if (!(f & VLAG.KOM)) k = 40;
    else if ((f & VLAG.WKD) && !(f & (VLAG.FH | VLAG.FT))) k = 40;
    else if (v >= 70) k = 40;
    else k = 25;
    if (v > 0 && v < k) k = v;
    return k;
  }
  /** Een HARDE grens die de trekker niet haalt: hoogte (C19), breedte (C18), lengte (C17), last (C21, alleen met een gewicht). */
  // 395 (stap 2): een MARGE op hoogte en breedte. Een bord van 4,00 m laat geen voertuig van 3,95 m
  // door: een bord is afgerond, een lading wiebelt, een voorbeeld uit het onderzoek. Lengte en gewicht
  // zijn wettelijke grenzen op het bord zelf: daar geen marge. Alle maten lopen via teKrap().
  var MARGE = { hoogte: 0.10, breedte: 0.20 };
  function teKrap(net, e, profiel) {
    var r = net.randen;
    if (r.h[e] && r.h[e] / 100 < profiel.hoogte + MARGE.hoogte) return "hoogte";
    if (r.w[e] && r.w[e] / 100 < profiel.breedte + MARGE.breedte) return "breedte";
    if (r.lg && r.lg[e] && profiel.lengte && r.lg[e] / 100 < profiel.lengte) return "lengte";
    if (r.l[e] && profiel.gewicht && r.l[e] / 10 < profiel.gewicht) return "gewicht";
    return null;
  }
  /**
   * 385: ONZEKER, en waarom. "onderbord" = een bord met een onderbord dat alleen "uitgezonderd" zegt;
   * "geen-gegevens" = geen WKD-regel, geen provincie, geen correctie en geen bord: dan volgt het net
   * de gewone rijrichting. Een stuk waar een bord zegt dat het NIET mag is niet onzeker maar dicht.
   */
  function onzekerSoort(net, e) {
    var f = net.randen.f[e];
    if (!(f & (VLAG.TH | VLAG.TT)) || (f & VLAG.FP)) return null;
    if (f & VLAG.ONZ) return "onderbord";
    if (f & VLAG.TEGEN) return "tegenstrijdig";
    if (f & VLAG.MELD) return "gemeld";
    if (!(f & (VLAG.WKD | VLAG.PROV | VLAG.CORR | VLAG.NDW))) return "geen-gegevens";
    return null;
  }
  /**
   * 385 (correctie 3): de BESTEMMINGSZONE. De wegvakken met "uitgezonderd bestemmingsverkeer" die
   * via zulke wegvakken aan het begin- of eindpunt vastzitten. Alleen daar mag de route over zo'n
   * weg: als eerste of laatste stuk, nooit om door te rijden.
   */
  function bestemmingsZone(net, wegvakken) {
    var r = net.randen, zone = {}, bij = {}, rij = [], gezien = {};
    for (var e = 0; e < r.a.length; e++) if (r.f[e] & VLAG.BEST) { (bij[r.a[e]] = bij[r.a[e]] || []).push(e); (bij[r.b[e]] = bij[r.b[e]] || []).push(e); }
    wegvakken.forEach(function (e0) {
      if (e0 == null || !(r.f[e0] & VLAG.BEST) || zone[e0]) return;
      zone[e0] = 1;
      [r.a[e0], r.b[e0]].forEach(function (k) { if (!gezien[k]) { gezien[k] = 1; rij.push(k); } });
    });
    while (rij.length) {
      var k = rij.pop();
      (bij[k] || []).forEach(function (e2) {
        if (zone[e2]) return;
        zone[e2] = 1;
        [r.a[e2], r.b[e2]].forEach(function (k2) { if (!gezien[k2]) { gezien[k2] = 1; rij.push(k2); } });
      });
    }
    return zone;
  }

  /**
   * 385: het wegvak het dichtst bij een plek (rijbaan, binnen 60 m). Bij gelijke afstand (een plek
   * precies op een kruispunt) wint een wegvak ZONDER bestemmingsverkeer: op de hoek sta je niet in de straat.
   */
  function wegvakBij(net, p) {
    var vakken = rooster(net), lat = p[0], lon = p[1], cx = Math.floor(lon / ROOSTER_LON), cy = Math.floor(lat / ROOSTER_LAT);
    var kl = Math.cos(lat * Math.PI / 180) * 111320, kb = 110540, beste = null, bd = 60, gezien = {};
    for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) (vakken[(cx + dx) + ":" + (cy + dy)] || []).forEach(function (e) {
      if (gezien[e] || (net.randen.f[e] & VLAG.FP)) return; gezien[e] = 1;
      var l = lijnVan(net, e, "h");
      for (var i = 1; i < l.length; i++) {
        var ax = (l[i - 1][0] - lon) * kl, ay = (l[i - 1][1] - lat) * kb, bx = (l[i][0] - lon) * kl, by = (l[i][1] - lat) * kb;
        var vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy, t = l2 ? Math.max(0, Math.min(1, -(ax * vx + ay * vy) / l2)) : 0;
        var d = Math.sqrt(Math.pow(ax + t * vx, 2) + Math.pow(ay + t * vy, 2));
        var best = beste !== null && (net.randen.f[beste] & VLAG.BEST) && !(net.randen.f[e] & VLAG.BEST);
        if (d < bd - 0.5 || (best && d < bd + 0.5)) { bd = d; beste = e; }
      }
    });
    return beste;
  }

  /**
   * Het netwerk voor EEN profiel, als compacte buurlijsten. profiel: {snelheid, breedte, hoogte,
   * gewicht}. soort: "trekker" of "auto". Een te lage brug of een te smalle weg doet niet mee.
   */
  function grafVanNet(net, profiel, soort, opties) {
    var r = net.randen, n = net.knopen.x.length, tel = new Int32Array(n + 1), lijst = [];
    opties = opties || {};
    var blok = opties.blok || null, zone = opties.zone || null;
    for (var e = 0; e < r.a.length; e++) {
      var f = r.f[e], heen, terug, min, km = r.m[e] / 1000;
      if (soort === "trekker") {
        heen = !!(f & VLAG.TH); terug = !!(f & VLAG.TT);
        if (teKrap(net, e, profiel)) heen = terug = false;
        // 385: C9 met "sneller dan 25" -- dicht voor wie 25 rijdt (ook 40 met een witte plaat).
        if ((f & VLAG.A40) && rijdt25(profiel)) heen = terug = false;
        // 385 (besluit c): een onzeker stuk STANDAARD vermijden; alleen als de chauffeur ervoor kiest.
        if (!profiel.metOnzeker && onzekerSoort(net, e) && !(profiel.metOnzekerSoort && profiel.metOnzekerSoort === onzekerSoort(net, e))) heen = terug = false;
        // 385 (correctie 3): bestemmingsverkeer alleen als laatste (of eerste) stuk: in de zone.
        if ((f & VLAG.BEST) && !(zone && zone[e])) heen = terug = false;
        if (blok && blok[e]) heen = terug = false;
        min = km / trekkerKmu(net, e, profiel) * 60 * (f & VLAG.PAR ? 0.95 : 1) * (r.k[e] / 100);
      } else if (SCOOTER[soort]) {
        var sc = SCOOTER[soort];
        heen = !!(f & sc.h); terug = !!(f & sc.t);
        var v = (f & VLAG.FP) ? padKmu(net, f, sc) : Math.min(sc.kmu, autoSnelheid({ frc: r.c[e] }));
        min = km / v * 60 * (r.k[e] / 100);
      } else {
        heen = !!(f & VLAG.AH); terug = !!(f & VLAG.AT);
        min = km / autoSnelheid({ frc: r.c[e] }) * 60;
      }
      if (heen) { lijst.push(r.a[e], r.b[e], e, 0, min); tel[r.a[e] + 1]++; }
      if (terug) { lijst.push(r.b[e], r.a[e], e, 1, min); tel[r.b[e] + 1]++; }
    }
    for (var i = 0; i < n; i++) tel[i + 1] += tel[i];
    var m = lijst.length / 5, naar = new Int32Array(m), rand = new Int32Array(m), terugV = new Uint8Array(m), kost = new Float64Array(m), vul = tel.slice(0, n);
    for (var j = 0; j < lijst.length; j += 5) {
      var plek = vul[lijst[j]]++;
      naar[plek] = lijst[j + 1]; rand[plek] = lijst[j + 2]; terugV[plek] = lijst[j + 3]; kost[plek] = lijst[j + 4];
    }
    return { net: net, soort: soort, begin: tel, naar: naar, rand: rand, terug: terugV, kost: kost, n: n };
  }

  /** Dichtstbijzijnde knoop waar je ook echt weg kunt (minstens een uitgaande rand). */
  function dichtsteKnoopNet(graf, lat, lon) {
    var k = graf.net.knopen, cl = Math.cos(lat * Math.PI / 180), beste = -1, bd = Infinity, x0 = lon * 1e5, y0 = lat * 1e5;
    for (var i = 0; i < graf.n; i++) {
      if (graf.begin[i + 1] === graf.begin[i]) continue;
      var dx = (k.x[i] - x0) * cl, dy = k.y[i] - y0, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; beste = i; }
    }
    return beste < 0 ? null : { knoop: beste, meter: Math.sqrt(bd) * 1.1132 };
  }

  /** Dijkstra op de compacte graaf (binaire hoop op getypte rijen). null = geen route. */
  function kortsteNet(graf, van, naar) {
    var n = graf.n, dist = new Float64Array(n).fill(Infinity), vorigR = new Int32Array(n).fill(-1);
    var hk = [], hn = [];
    function duw(d, x) { hk.push(d); hn.push(x); var i = hk.length - 1; while (i > 0) { var o = (i - 1) >> 1; if (hk[o] <= hk[i]) break; var t = hk[o]; hk[o] = hk[i]; hk[i] = t; t = hn[o]; hn[o] = hn[i]; hn[i] = t; i = o; } }
    function pak() {
      var d = hk[0], x = hn[0], ld = hk.pop(), lx = hn.pop();
      if (hk.length) { hk[0] = ld; hn[0] = lx; var i = 0; for (;;) { var a = 2 * i + 1, b = a + 1, m = i; if (a < hk.length && hk[a] < hk[m]) m = a; if (b < hk.length && hk[b] < hk[m]) m = b; if (m === i) break; var t = hk[m]; hk[m] = hk[i]; hk[i] = t; t = hn[m]; hn[m] = hn[i]; hn[i] = t; i = m; } }
      return [d, x];
    }
    dist[van] = 0; duw(0, van);
    while (hk.length) {
      var top = pak(), d = top[0], u = top[1];
      if (u === naar) break;
      if (d > dist[u]) continue;
      for (var j = graf.begin[u]; j < graf.begin[u + 1]; j++) {
        var nd = d + graf.kost[j], v = graf.naar[j];
        if (nd < dist[v]) { dist[v] = nd; vorigR[v] = j; duw(nd, v); }
      }
    }
    if (dist[naar] === Infinity) return null;
    var stukken = [], km = 0, x = naar;
    while (x !== van) {
      var j2 = vorigR[x], e = graf.rand[j2], r = graf.terug[j2] ? "t" : "h", km1 = graf.net.randen.m[e] / 1000;
      stukken.unshift({ e: e, r: r, km: km1, min: graf.kost[j2] });
      km += km1;
      x = r === "h" ? graf.net.randen.a[e] : graf.net.randen.b[e];
    }
    return { minuten: dist[naar], km: km, stukken: stukken };
  }

  /**
   * 384: ONZEKER. De trekker mag dit stuk op, maar alleen omdat er GEEN regel voor bekend is: geen
   * WKD-regel, geen provinciale laag en geen correctie. Dan volgt het net de gewone rijrichting. Dat is
   * een aanname, geen gegeven -- en dat zegt het rijscherm ook (gemeten 10 okt: 2,8% van de
   * trekkerwegen in Fryslan, 212 km).
   */
  /**
   * 433 (stap 36): HET STUK-WEG-RECORD. Per wegvak, uit vaste regels:
   *  - stand per richting (heen = tekenrichting): "mag", "mag niet" of "onbekend". Onbekend = een onzekere soort
   *    (onderbord dat we niet kunnen lezen, tegenstrijdig, gemeld, geen gegevens). Een onzeker feit draagt geen
   *    richting: dan geldt het voor BEIDE richtingen waarin de trekker er anders mocht;
   *  - reden: in gewone woorden;
   *  - bronnen met datum: WKD en provincie met de datum van het net, een NDW-bord met zijn eigen datum, een correctie,
   *    en "gemeld" (camera of chauffeur);
   *  - zekerheid: "laag" bij onbekend of zonder bron; "hoog" bij een correctie of een WKD-regel; anders "midden".
   * null voor een fiets-/brommerpad (geen rijbaan voor de trekker).
   */
  var REDEN_ONZEKER = { onderbord: "onderbord dat we niet kunnen lezen", tegenstrijdig: "WKD en bord spreken elkaar tegen",
    gemeld: "gemeld door een chauffeur of de camera", "geen-gegevens": "geen gegevens over landbouwverkeer" };
  function stukWegRecord(net, e) {
    var r = net.randen, f = r.f[e], id = r.id[e];
    if (f & VLAG.FP) return null;
    var oz = onzekerSoort(net, e), bf = (net.bordFeiten || {})[id];
    var richt = function (bit) { return !(f & bit) ? "mag niet" : oz ? "onbekend" : "mag"; };
    var bronnen = [];
    if (f & VLAG.CORR) bronnen.push({ naam: "correctie (met de hand nagekeken)", datum: net.gemaakt || null });
    if (f & VLAG.WKD) bronnen.push({ naam: "WKD (Rijkswaterstaat)", datum: net.gemaakt || null });
    if (f & VLAG.PROV) bronnen.push({ naam: "provincie", datum: net.gemaakt || null });
    if (f & VLAG.NDW) bronnen.push({ naam: bf ? bf.b : "NDW-verkeersbord", datum: bf ? bf.d : null });
    if (f & VLAG.MELD) bronnen.push({ naam: "melding of camera", datum: null });
    var dicht = !(f & (VLAG.TH | VLAG.TT));
    var reden = oz ? REDEN_ONZEKER[oz]
      : dicht ? ((f & VLAG.NDW) ? "verbodsbord" : (f & VLAG.CORR) ? "correctie: niet voor trekkers" : (f & VLAG.WKD) ? "WKD: niet voor landbouwverkeer" : (f & VLAG.PROV) ? "provincie: niet voor landbouwverkeer" : "rijksweg of geen rijbaan")
      : (f & VLAG.CORR) ? "correctie" : (f & VLAG.WKD) ? "WKD" : (f & VLAG.PROV) ? "provincie" : "NDW-bord";
    var zekerheid = oz || !bronnen.length ? "laag" : (f & (VLAG.CORR | VLAG.WKD)) ? "hoog" : "midden";
    return { wvk: String(id), stand: { heen: richt(VLAG.TH), terug: richt(VLAG.TT) }, reden: reden, bronnen: bronnen, zekerheid: zekerheid };
  }
  function isOnzeker(net, e) { return !!onzekerSoort(net, e); }
  // 409b (stap 15): het aandeel van een route met een bekende regel, in hele procenten NAAR BENEDEN (nooit meer
  // beloven dan er is), en hoeveel APARTE onbekende stukken een route heeft (aaneengesloten = een stuk).
  function zekerProcent(net, stukken) {
    var totaal = 0, onzeker = 0;
    stukken.forEach(function (s) { var m = net.randen.m[s.e]; totaal += m; if (isOnzeker(net, s.e)) onzeker += m; });
    return totaal > 0 ? Math.floor(100 * (totaal - onzeker) / totaal) : 0;
  }
  // 418 (stap 16): DE PERCEEL-PIN. De link draagt de plek en de naam ACHTER HET HEKJE: dat gaat nooit naar de
  // server (zelfde regel als 111), dus geen perceel in een logboek. Alleen Nederland, en een naam van hoogstens 80
  // tekens zonder stuurtekens -- een link is invoer van buiten.
  var PIN_GRENS = { latMin: 50.7, latMax: 53.7, lonMin: 3.2, lonMax: 7.3 }, PIN_NAAM_MAX = 80;
  function schonePinNaam(n) { return String(n == null ? "" : n).replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, PIN_NAAM_MAX); }
  function geldigePin(p) {
    return !!p && typeof p.lat === "number" && typeof p.lon === "number" && isFinite(p.lat) && isFinite(p.lon)
      && p.lat >= PIN_GRENS.latMin && p.lat <= PIN_GRENS.latMax && p.lon >= PIN_GRENS.lonMin && p.lon <= PIN_GRENS.lonMax;
  }
  function pinLink(basis, modus, pin) {
    if (!geldigePin(pin)) return null;
    return (modus === "scooter" ? "https://luisterroute.com/scooter/index.html" : "https://luisterroute.com/trekker/index.html")
      + "#pin=" + pin.lat.toFixed(6) + "," + pin.lon.toFixed(6) + "&naam=" + encodeURIComponent(schonePinNaam(pin.naam));
  }
  function leesPin(hash) {
    var m = /^#?pin=(-?\d{1,3}(?:\.\d{1,8})?),(-?\d{1,3}(?:\.\d{1,8})?)(?:&naam=([^&]*))?$/.exec(String(hash || ""));
    if (!m) return null;
    var naam = "";
    try { naam = m[3] ? decodeURIComponent(m[3]) : ""; } catch (e) { naam = ""; }
    var p = { lat: +m[1], lon: +m[2], naam: schonePinNaam(naam) };
    return geldigePin(p) ? p : null;
  }
  function onzekereStukken(net, stukken) {
    var n = 0, vorig = false;
    stukken.forEach(function (s) { var o = isOnzeker(net, s.e); if (o && !vorig) n++; vorig = o; });
    return n;
  }
  /**
   * 435 (stap 38): DE VERGELIJKING in het antwoord: hoeveel km verder dan de auto (nooit negatief, op 0,1 km) en hoeveel
   * meter van de route geen bekende regel heeft (op 10 m, naar BOVEN: nooit minder onbekend noemen dan het is).
   */
  function vergelijking(net, route, auto) {
    var onb = 0;
    (route.stukken || []).forEach(function (s) { if (isOnzeker(net, s.e)) onb += net.randen.m[s.e]; });
    return { extraKm: auto ? Math.max(0, Math.round((route.km - auto.km) * 10) / 10) : null, onbekendM: Math.ceil(onb / 10) * 10 };
  }
  /** 384: wat de route echt meerekent: het aantal wegvakken met een hoogte-, gewicht- of breedtegrens. */
  function matenInNet(net) {
    var r = net.randen, uit = { hoogte: 0, gewicht: 0, breedte: 0, lengte: 0, aslast: 0, smal: 0 };
    for (var e = 0; e < r.a.length; e++) {
      if (r.h[e]) uit.hoogte++; if (r.l[e]) uit.gewicht++; if (r.w[e]) uit.breedte++;
      if (r.lg && r.lg[e]) uit.lengte++; if (r.al && r.al[e]) uit.aslast++; if (r.sm && r.sm[e]) uit.smal++;
    }
    return uit;
  }

  /**
   * 386 (punt 8d): WAAROM mag de trekker dit wegvak in deze richting NIET op, volgens de gegevens?
   * Precies dezelfde regels als grafVanNet, in dezelfde volgorde. null = hij mag wel (of we weten het
   * niet): dan wordt er ook geen reden genoemd.
   */
  function waaromNiet(net, e, richting, profiel, zone) {
    var f = net.randen.f[e];
    if (f & VLAG.FP) return null;
    if (!(f & (richting === "h" ? VLAG.TH : VLAG.TT))) return "verbod";
    var k = teKrap(net, e, profiel);
    if (k) return k;
    if ((f & VLAG.A40) && rijdt25(profiel)) return "alleen40";
    if (!profiel.metOnzeker && onzekerSoort(net, e)) return "onzeker";
    if ((f & VLAG.BEST) && !(zone && zone[e])) return "bestemming";
    return null;
  }
  /**
   * 386: op een afslag van de route: is er een weg RECHTDOOR, en waarom neemt de route die niet?
   * Alleen als de route echt afslaat (25 graden of meer) en rechtdoor een rijbaan ligt (binnen 25 graden).
   * Geeft {e, reden} of null. Een rechtdoor die gewoon MAG (de route is daar alleen langer) = null.
   */
  function rechtdoorDicht(net, route, i, profiel) {
    if (i <= 0 || i >= route.stukken.length) return null;
    var vorig = route.stukken[i - 1], s = route.stukken[i], r = net.randen;
    var knoop = s.r === "h" ? r.a[s.e] : r.b[s.e];
    var binnen = richtingBij(lijnVan(net, vorig.e, vorig.r), true), gekozen = richtingBij(lijnVan(net, s.e, s.r), false);
    if (hoekVerschil(binnen, gekozen) < 25) return null;
    var bij = net._bij;
    if (!bij) {
      bij = {};
      for (var e = 0; e < r.a.length; e++) { (bij[r.a[e]] = bij[r.a[e]] || []).push(e); (bij[r.b[e]] = bij[r.b[e]] || []).push(e); }
      try { Object.defineProperty(net, "_bij", { value: bij, enumerable: false, configurable: true }); } catch (x) { net._bij = bij; }
    }
    var beste = null;
    (bij[knoop] || []).forEach(function (e2) {
      if (e2 === vorig.e || e2 === s.e || (r.f[e2] & VLAG.FP)) return;
      var rr = r.a[e2] === knoop ? "h" : "t", hv = hoekVerschil(binnen, richtingBij(lijnVan(net, e2, rr), false));
      if (hv < 25 && (!beste || hv < beste.hv)) beste = { e: e2, r: rr, hv: hv };
    });
    if (!beste) return null;
    var reden = waaromNiet(net, beste.e, beste.r, profiel, route.zone);
    return reden ? { e: beste.e, reden: reden } : null;
  }

  /**
   * 408 (stap 14): DE KRUISPUNTEN MET EEN KEUZE langs de route, in meters vanaf het vertrek. Een knoop
   * telt als hij een ANDERE weg heeft die deze trekker vanaf daar mag inrijden (toegang in die richting,
   * past op de maten; een fietspad draagt nooit trekkertoegang) -- anders valt er niets te kiezen. Het vertrekpunt zelf telt niet.
   * Een beperking verderop wordt aangekondigd VOOR het laatste van deze kruispunten ervoor.
   */
  function keuzeKnopen(net, route, profiel) {
    var r = net.randen, bij = net._bij, uit = [], m = 0;
    if (!bij) {
      bij = {};
      for (var e = 0; e < r.a.length; e++) { (bij[r.a[e]] = bij[r.a[e]] || []).push(e); (bij[r.b[e]] = bij[r.b[e]] || []).push(e); }
      try { Object.defineProperty(net, "_bij", { value: bij, enumerable: false, configurable: true }); } catch (x) { net._bij = bij; }
    }
    route.stukken.forEach(function (s, i) {
      if (i > 0) {
        var vorig = route.stukken[i - 1], knoop = s.r === "h" ? r.a[s.e] : r.b[s.e];
        var keus = (bij[knoop] || []).some(function (e2) {
          if (e2 === vorig.e || e2 === s.e) return false;
          var mag = r.a[e2] === knoop ? (r.f[e2] & VLAG.TH) : (r.f[e2] & VLAG.TT);
          return !!mag && !teKrap(net, e2, profiel);
        });
        if (keus) uit.push(m);
      }
      m += r.m[s.e];
    });
    return uit;
  }
  /** 408: het laatste kruispunt met een keuze op of voor `meter` (null = er is er geen). */
  function laatsteKeuzeVoor(keuzes, meter) {
    var k = null;
    for (var i = 0; i < keuzes.length; i++) if (keuzes[i] <= meter) k = keuzes[i];
    return k;
  }

  function allesBest(net) { var z = {}; for (var e = 0; e < net.randen.f.length; e++) if (net.randen.f[e] & VLAG.BEST) z[e] = 1; return z; }

  /**
   * 385 (besluit d): plannen, de route TEGEN DE MATEN LEGGEN, een te krap stuk blokkeren en opnieuw
   * rekenen. De graaf laat te krappe stukken al weg; deze nacontrole is het vangnet dat het ook
   * zeker niet gebeurt, en hij levert de WAARSCHUWINGEN (gewicht, smal) en wat er NIET bekend is.
   */
  var NACONTROLE_MAX = 10;
  /**
   * 395 (stap 2, gevonden door de duizend ritten): wie IN een straat met bestemmingsverkeer vertrekt
   * of aankomt, begint of eindigt op een knoop VAN DIE STRAAT. De dichtste knoop kan op een andere weg
   * liggen; dan reed de route eerst ergens anders heen en daarna dwars door de straat -- doorrijden,
   * precies wat de zone verbiedt. Vertrek: het eind waar de rijrichting je uit de straat brengt.
   * Aankomst: het begin waar je de straat in rijdt. Bij twee richtingen het dichtste eind.
   */
  function knoopInStraat(graf, vak, p, vertrek) {
    var r = graf.net.randen, k = graf.net.knopen, f = r.f[vak], opties = [], beste = null;
    if (f & VLAG.TH) opties.push(vertrek ? r.b[vak] : r.a[vak]);
    if (f & VLAG.TT) opties.push(vertrek ? r.a[vak] : r.b[vak]);
    var cl = Math.cos(p[0] * Math.PI / 180);
    opties.forEach(function (i) {
      if (vertrek && graf.begin[i + 1] === graf.begin[i]) return;
      var dx = (k.x[i] - p[1] * 1e5) * cl, dy = k.y[i] - p[0] * 1e5, d = Math.sqrt(dx * dx + dy * dy) * 1.1132;
      if (!beste || d < beste.meter) beste = { knoop: i, meter: d };
    });
    return beste;
  }
  /**
   * 434 (stap 37): EEN BORD HALVERWEGE EEN LANG WEGVAK. Het net weet waar het bord staat (randen.bp, 0-100 in de
   * tekenrichting). Ligt je vertrek of bestemming op zo'n wegvak, dan hoort het bij de knoop aan JOUW kant van het
   * bord: de inrit voor het bord is gewoon te bereiken, en de route komt nooit van de andere kant langs het bord.
   * null = geen plek bekend (dan zoals altijd de dichtstbijzijnde knoop).
   */
  function fractieOp(net, e, p) {
    var l = lijnVan(net, e, "h"), kl = Math.cos(p[0] * Math.PI / 180) * 111320, kb = 110540, tot = 0, bij = 0, bd = Infinity;
    for (var i = 1; i < l.length; i++) {
      var ax = (l[i - 1][0] - p[1]) * kl, ay = (l[i - 1][1] - p[0]) * kb, bx = (l[i][0] - p[1]) * kl, by = (l[i][1] - p[0]) * kb;
      var dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy), t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (len * len))) : 0;
      var d = Math.hypot(ax + t * dx, ay + t * dy);
      if (d < bd) { bd = d; bij = tot + t * len; }
      tot += len;
    }
    return tot ? bij / tot : 0;
  }
  function bordKant(net, graf, vak, p) {
    var bp = net.randen.bp;
    if (vak == null || !bp || !(bp[vak] >= 0)) return null;
    var k = fractieOp(net, vak, p) * 100 < bp[vak] ? net.randen.a[vak] : net.randen.b[vak];
    // Ligt die knoop aan geen enkele weg die mag (een doodlopend stuk), dan is er GEEN route: liever eerlijk geen route
    // dan een route die van de andere kant langs het bord komt.
    var kn = net.knopen, cl = Math.cos(p[0] * Math.PI / 180), dx = (kn.x[k] - p[1] * 1e5) * cl, dy = kn.y[k] - p[0] * 1e5;
    return { knoop: k, meter: Math.sqrt(dx * dx + dy * dy) * 1.1132 };
  }
  function planTrekker(net, profiel, van, naar, zone, vakVan, vakNaar) {
    var blok = {}, r = null, g, a, b;
    for (var ronde = 0; ronde <= NACONTROLE_MAX; ronde++) {
      g = grafVanNet(net, profiel, "trekker", { zone: zone, blok: blok });
      a = dichtsteKnoopNet(g, van[0], van[1]); b = dichtsteKnoopNet(g, naar[0], naar[1]);
      if (a && vakVan != null && (net.randen.f[vakVan] & VLAG.BEST)) a = knoopInStraat(g, vakVan, van, true) || a;
      if (b && vakNaar != null && (net.randen.f[vakNaar] & VLAG.BEST)) b = knoopInStraat(g, vakNaar, naar, false) || b;
      if (a) a = bordKant(net, g, vakVan, van) || a;
      if (b) b = bordKant(net, g, vakNaar, naar) || b;
      if (!a || !b) { r = null; break; }          // misschien ligt het aan de onzekere stukken: zie hieronder
      if (b.meter > 1500) return { fout: vt("De bestemming ligt te ver van een weg in dit wegennet.") };
      r = kortsteNet(g, a.knoop, b.knoop);
      if (!r) break;
      var c = controleerRoute(net, r, profiel);
      if (!c.teKrap.length) { r.controle = c; r.nacontrole = ronde; r.zone = zone; return { route: r }; }
      c.teKrap.forEach(function (x) { blok[x.e] = 1; });
    }
    if (r) return { fout: vt("Rekenen lukte niet. Probeer het nog een keer.") };
    // Ligt het aan de maten, of aan de onzekere stukken? Dan zeggen we dat. Anders is er gewoon geen verbinding.
    var ruim = Object.assign({}, profiel, { breedte: 0, hoogte: 0, gewicht: 0, lengte: 0 });
    var kanMaten = !!planKaal(net, Object.assign({}, ruim, { metOnzeker: profiel.metOnzeker }), van, naar, zone);
    // Ook met alles open geen route: dan is er gewoon geen verbinding (een eiland, of de bestemming ligt ver van een weg).
    if (!planKaal(net, Object.assign({}, ruim, { metOnzeker: true }), van, naar, zone)) return { fout: vt("Er is geen weg waarover een trekker hier mag komen.") };
    var kanOnzeker = !profiel.metOnzeker && !!planKaal(net, Object.assign({}, profiel, { metOnzeker: true }), van, naar, zone);
    if (kanOnzeker) return { fout: vt("Zonder onzekere stukken is er geen route. Kies hieronder de route met onzekere stukken, en let dan extra op de borden."), alleenMetOnzeker: true };
    return { fout: kanMaten ? vt("Geen trekkerroute met deze maten: een brug of weg onderweg is te laag, te smal of te kort. Kijk of de hoogte, breedte en lengte kloppen.")
      : vt("Er is geen weg waarover een trekker hier mag komen.") };
  }
  function planKaal(net, profiel, van, naar, zone) {
    var g = grafVanNet(net, profiel, "trekker", { zone: zone });
    var a = dichtsteKnoopNet(g, van[0], van[1]), b = dichtsteKnoopNet(g, naar[0], naar[1]);
    return a && b && b.meter <= 1500 ? kortsteNet(g, a.knoop, b.knoop) : null;
  }

  /**
   * 385: de route tegen de maten. teKrap = stukken die een harde grens niet halen (worden geblokkeerd);
   * letOp = wat de chauffeur zelf moet zien (een gewichts- of aslastgrens -- het gewicht vragen we niet,
   * besluit a -- en een smal stuk); en per maat hoeveel er BEKEND is. Geen gegevens is nooit "past".
   */
  function controleerRoute(net, route, profiel) {
    var r = net.randen, uit = { teKrap: [], letOp: [], hoogteBorden: 0, lengteBorden: 0, breedteBorden: 0, breedteBekendM: 0, breedteOnbekendM: 0, onzekerM: 0, bestemmingM: 0 }, m = 0;
    route.stukken.forEach(function (s) {
      var e = s.e, l = r.m[e], k = teKrap(net, e, profiel);
      if (k) uit.teKrap.push({ e: e, reden: k });
      if (r.h[e]) uit.hoogteBorden++;
      if (r.lg && r.lg[e]) uit.lengteBorden++;
      if (r.w[e]) uit.breedteBorden++;
      if (r.l[e] && !profiel.gewicht) uit.letOp.push({ e: e, van: m, tot: m + l, soort: "gewicht", waarde: r.l[e] / 10 });
      if (r.al && r.al[e]) uit.letOp.push({ e: e, van: m, tot: m + l, soort: "aslast", waarde: r.al[e] / 10 });
      if (r.sm && r.sm[e]) {
        uit.breedteBekendM += l;
        if (r.sm[e] / 100 < profiel.breedte) uit.letOp.push({ e: e, van: m, tot: m + l, soort: "smal", waarde: r.sm[e] / 100 });
      } else if (!r.w[e]) uit.breedteOnbekendM += l;
      else uit.breedteBekendM += l;
      if (onzekerSoort(net, e)) uit.onzekerM += l;
      if (r.f[e] & VLAG.BEST) uit.bestemmingM += l;
      m += l;
    });
    return uit;
  }

  /** Stukken waar een auto NIET mag en de trekker wel (geel op de kaart, en zo gezegd). */
  function isAlleenTrekker(net, stuk) {
    var f = net.randen.f[stuk.e];
    return stuk.r === "h" ? (f & VLAG.TH) && !(f & VLAG.AH) : (f & VLAG.TT) && !(f & VLAG.AT);
  }

  /** Plan van A naar B. Geeft {route} of {fout: zin voor de chauffeur}. Nooit een uitzondering. */
  function plan(net, profiel, soort, van, naar) {
    try {
      if (soort === "trekker") {
        // 403: breder dan 3,00 meter zonder ontheffing, met lading, of zonder antwoord: GEEN route.
        var bb = breedteBesluit(profiel);
        if (bb.weiger) return { fout: bb.weiger, breedte: true };
        // 385: eerst de begin- en eindknoop zoeken MET alle bestemmingswegen open, dan de zone: begint
        // of eindigt de rit in zo'n straat, dan mag dat stuk -- en alleen dat.
        // De zone begint bij het WEGVAK waar je staat of heen wilt, niet bij een kruispunt: wie op de
        // hoek van zo'n straat vertrekt, rijdt er niet doorheen.
        var vakVan = wegvakBij(net, van), vakNaar = wegvakBij(net, naar);
        return planTrekker(net, profiel, van, naar, bestemmingsZone(net, [vakVan, vakNaar]), vakVan, vakNaar);
      }
      var g = grafVanNet(net, profiel, soort);
      var a = dichtsteKnoopNet(g, van[0], van[1]), b = dichtsteKnoopNet(g, naar[0], naar[1]);
      var wie = soort === "auto" ? "auto" : SCOOTER[soort] ? SCOOTER[soort].naam : "trekker";
      if (!a || !b) return { fout: SCOOTER[soort] ? "Hier ligt geen weg waar een " + wie + " mag rijden." : vt(soort === "auto" ? "Hier ligt geen weg waar een auto mag rijden." : "Hier ligt geen weg waar een trekker mag rijden.") };
      if (b.meter > 1500) return { fout: vt("De bestemming ligt te ver van een weg in dit wegennet.") };
      var r = kortsteNet(g, a.knoop, b.knoop);
      if (!r && soort === "auto") return { fout: vt("Geen autoroute gevonden.") };
      if (!r && SCOOTER[soort]) return { fout: "Er is geen weg waarover een " + wie + " hier mag komen." };
      if (!r) return { fout: vt("Er is geen weg waarover een trekker hier mag komen.") };   // (de trekker gaat via planTrekker; dit is het vangnet)
      return { route: r };
    } catch (e) {
      return { fout: vt("Rekenen lukte niet. Probeer het nog een keer.") };
    }
  }

  function peiling(a, b) {
    var y = Math.sin((b[0] - a[0]) * Math.PI / 180) * Math.cos(b[1] * Math.PI / 180);
    var x = Math.cos(a[1] * Math.PI / 180) * Math.sin(b[1] * Math.PI / 180) - Math.sin(a[1] * Math.PI / 180) * Math.cos(b[1] * Math.PI / 180) * Math.cos((b[0] - a[0]) * Math.PI / 180);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }
  function meter(a, b) {
    var dx = (b[0] - a[0]) * Math.cos((a[1] + b[1]) / 2 * Math.PI / 180) * 111320, dy = (b[1] - a[1]) * 110540;
    return Math.sqrt(dx * dx + dy * dy);
  }
  // De richting aan het eind (of begin) van een lijn, over de laatste ~20 meter.
  function richtingBij(lijn, eind) {
    var l = eind ? lijn.slice().reverse() : lijn, a = l[0], i = 1, b = l[1];
    while (i < l.length - 1 && meter(a, l[i]) < 20) b = l[++i];
    return eind ? peiling(b, a) : peiling(a, b);
  }

  /**
   * De aanwijzingen: waar verandert de straat of maakt de weg een echte bocht op een kruising.
   * Elk: {opMeter (vanaf het begin), soort: "links"|"rechts"|"flauw links"|"flauw rechts"|
   * "rechtdoor"|"keer"|"aankomst", straat, alleenTrekker}.
   */
  // Hoeveel wegvakken komen er samen in een knoop (een keer per net uitgerekend).
  // 376: per soort, want sinds de scooter-modus staan er fietspaden in het net. Voor de trekker telt
  // een fietspad dat op een kruising uitkomt NIET als zijweg -- daar kan hij niet in.
  function graden(net, soort) {
    var sleutel = "_graden_" + (SCOOTER[soort] ? soort : "rijbaan");
    if (net[sleutel]) return net[sleutel];
    var g = new Uint16Array(net.knopen.x.length), r = net.randen, sc = SCOOTER[soort];
    for (var e = 0; e < r.a.length; e++) {
      var f = r.f[e];
      if (sc ? !(f & (sc.h | sc.t)) : (f & VLAG.FP)) continue;
      g[r.a[e]]++; g[r.b[e]]++;
    }
    try { Object.defineProperty(net, sleutel, { value: g, enumerable: false, configurable: true }); } catch (x) { net[sleutel] = g; }
    return g;
  }
  /** 376: wat voor weg is dit wegvak voor de scooter: rijbaan, fietspad of brommerpad (G12a). */
  function padSoort(net, e) {
    var f = net.randen.f[e];
    if (!(f & VLAG.FP)) return "rijbaan";
    return (f & (VLAG.BH | VLAG.BT)) ? "brommerpad" : "fietspad";
  }
  // 376: de grens op een pad. Weet het net waar de kom is (net.kom), dan 30/40 voor de bromfiets;
  // anders het gemiddelde om mee te rekenen en beide in de tekst.
  function padKmu(net, f, sc) {
    if (sc.fpTekst && net.kom) return (f & VLAG.KOM) ? 30 : 40;
    return sc.fp;
  }
  /** 376: de wettelijke grens voor dit voertuig op dit wegvak, als getal en als tekst. */
  function maxSnelheid(net, e, soort) {
    var sc = SCOOTER[soort];
    if (!sc) return null;
    var f = net.randen.f[e], fp = f & VLAG.FP;
    if (!fp) return { kmu: sc.kmu, tekst: String(sc.kmu) };
    var k = padKmu(net, f, sc);
    return { kmu: k, tekst: sc.fpTekst && !net.kom ? vt(sc.fpTekst) : String(k) };
  }

  /**
   * De aanwijzingen. Alleen op een ECHTE kruising (drie of meer wegvakken): daar een bocht, of
   * rechtdoor als de straat een andere naam krijgt. Een bocht in de weg zonder zijweg is geen keuze
   * en wordt niet gezegd. Waar een stuk "alleen landbouwverkeer" begint komt altijd een aanwijzing:
   * dat is precies wat de chauffeur moet weten. Elk: {opMeter, soort, straat, alleenTrekker}.
   */
  function aanwijzingen(route, net, soort) {
    // LET OP: binnen de lus heet de BOCHT ook "soort" (rechts, links...). Het voertuig dus apart.
    var sc = SCOOTER[soort], voertuig = sc ? soort : null;
    var uit = [], afgelegd = 0, gr = graden(net, soort), lijnen = route.stukken.map(function (s) { return lijnVan(net, s.e, s.r); });
    for (var i = 0; i < route.stukken.length; i++) {
      var s = route.stukken[i];
      if (i > 0) {
        var vorig = route.stukken[i - 1], naamV = net.namen[net.randen.n[vorig.e]], naamN = net.namen[net.randen.n[s.e]];
        var knoop = s.r === "h" ? net.randen.a[s.e] : net.randen.b[s.e];
        var d = ((richtingBij(lijnen[i], false) - richtingBij(lijnen[i - 1], true)) + 540) % 360 - 180;
        var soort = Math.abs(d) < 25 ? "rechtdoor" : Math.abs(d) < 60 ? (d > 0 ? "flauw rechts" : "flauw links") : Math.abs(d) < 150 ? (d > 0 ? "rechts" : "links") : "keer";
        var alleen = !sc && !!isAlleenTrekker(net, s), nieuwAlleen = alleen && !isAlleenTrekker(net, vorig);
        var kruising = gr[knoop] >= 3;
        // 376: voor de scooter is een WISSEL tussen rijbaan en pad altijd een aanwijzing.
        var pad = sc ? padSoort(net, s.e) : null, vorigPad = sc ? padSoort(net, vorig.e) : null, wissel = !!sc && pad !== vorigPad;
        var zeg = nieuwAlleen || wissel || (kruising && (soort !== "rechtdoor" || (naamN && naamN !== naamV)));
        if (zeg) uit.push({ opMeter: Math.round(afgelegd), soort: soort, straat: naamN || "", alleenTrekker: alleen,
          pad: pad, vorigPad: vorigPad, wissel: wissel, voertuig: voertuig });
      }
      afgelegd += net.randen.m[s.e];
    }
    uit.push({ opMeter: Math.round(afgelegd), soort: "aankomst", straat: "", alleenTrekker: false });
    return uit;
  }

  // 384: de zinnen per taal. De Nederlandse zijn precies wat er al stond. Duits in de du-vorm, zoals de
  // rest van de gids.
  var ZINNEN = {
    nl: { nu: "Nu", over: "Over ", km: " kilometer", m: " meter", er: "Je bent er.", erOver: " ben je er.", aankomst: "Aankomst",
      straat: function (s) { return ", de " + s + " op"; }, alleen: " Hier mogen auto's niet, trekkers wel.",
      wat: { links: "linksaf", rechts: "rechtsaf", "flauw links": "flauw links", "flauw rechts": "flauw rechts", rechtdoor: "rechtdoor", keer: "keer om" } },
    de: { nu: "Jetzt", over: "In ", km: " Kilometern", m: " Metern", er: "Du bist da.", erOver: " bist du da.", aankomst: "Ankunft",
      straat: function (s) { return ", auf " + s; }, alleen: " Hier dürfen Autos nicht fahren, Traktoren schon.",
      wat: { links: "links abbiegen", rechts: "rechts abbiegen", "flauw links": "halb links", "flauw rechts": "halb rechts", rechtdoor: "geradeaus", keer: "wenden" } },
    en: { nu: "Now", over: "In ", km: " kilometres", m: " metres", er: "You have arrived.", erOver: " you arrive.", aankomst: "Arrival",
      straat: function (s) { return ", onto " + s; }, alleen: " Cars are not allowed here, tractors are.",
      wat: { links: "turn left", rechts: "turn right", "flauw links": "bear left", "flauw rechts": "bear right", rechtdoor: "continue straight", keer: "turn around" } }
  };
  function afstandTekst(m) {
    var z = ZINNEN[taalNu()];
    if (m < 30) return z.nu;
    if (m >= 1000) return z.over + getal(Math.round(m / 100) / 10) + z.km;
    return z.over + (m >= 200 ? Math.round(m / 50) * 50 : Math.round(m / 10) * 10) + z.m;
  }
  function watEnStraat(a) {
    var z = ZINNEN[taalNu()];
    var t = z.wat[a.soort] + (a.straat ? z.straat(a.straat) + "." : ".");
    if (a.alleenTrekker) t += z.alleen;
    if (a.wissel) t += " " + wisselZin(a);
    return t;
  }

  /** De gesproken zin. "Over 300 meter rechtsaf, de Flinkeboskje op. Hier mogen auto's niet, trekkers wel." */
  function zin(a, afstand) {
    var z = ZINNEN[taalNu()], vooraf = afstandTekst(afstand);
    if (a.soort === "aankomst") return afstand < 30 ? z.er : vooraf + z.erOver;
    return vooraf + " " + watEnStraat(a);
  }
  /**
   * 384: de aanwijzing voor het SCHERM: alleen de bocht ("Flauw links"), met een hoofdletter. De afstand
   * staat er groot boven, de straat en "Alleen landbouwverkeer" op een eigen regel eronder -- dubbel
   * zeggen maakt het in een trillende cabine alleen langer. De STEM zegt wel de hele zin (zin()).
   * Een scooter-wissel (rijbaan/pad) hoort er wel bij: die staat nergens anders.
   */
  function aanwijzingTekst(a) {
    var z = ZINNEN[taalNu()], t = a.soort === "aankomst" ? z.aankomst : z.wat[a.soort] + (a.wissel ? ". " + wisselZin(a) : "");
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  // 376: korte zinnen, voor een helm-headset. "Vanaf hier rijbaan, snorfiets." enz.
  function wisselZin(a) {
    if (a.pad === "rijbaan") return a.voertuig === "snorfiets" ? "Vanaf hier rijbaan, snorfiets." : "Vanaf hier de rijbaan.";
    if (a.pad === "brommerpad") return a.vorigPad === "fietspad" ? "Fietspad eindigt, verder op het brommerpad." : "Verder op het brommerpad.";
    return "Verder op het fietspad.";
  }

  /** De hele lijn van de route met de afstand langs de route per punt (voor volgen en van-de-route-af). */
  function routeLijn(route, net) {
    var punten = [], cum = [], tot = 0;
    route.stukken.forEach(function (s) {
      var l = lijnVan(net, s.e, s.r);
      l.forEach(function (p, i) {
        if (punten.length && i === 0) return;
        if (punten.length) tot += meter(punten[punten.length - 1], p);
        punten.push(p); cum.push(tot);
      });
    });
    return { punten: punten, cum: cum, lengte: tot };
  }

  /** Waar sta je ten opzichte van de route: {afstand (m tot de lijn), voortgang (m langs de lijn)}. */
  function opRoute(lijn, lat, lon, vanafMeter) {
    var p = [lon, lat], beste = { afstand: Infinity, voortgang: 0 }, kl = Math.cos(lat * Math.PI / 180) * 111320, kb = 110540;
    for (var i = 1; i < lijn.punten.length; i++) {
      if (vanafMeter && lijn.cum[i] < vanafMeter - 200) continue;   // niet terug naar een eerder stuk
      var a = lijn.punten[i - 1], b = lijn.punten[i];
      var ax = (a[0] - p[0]) * kl, ay = (a[1] - p[1]) * kb, bx = (b[0] - p[0]) * kl, by = (b[1] - p[1]) * kb, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      var t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0, ex = ax + t * dx, ey = ay + t * dy, d = Math.sqrt(ex * ex + ey * ey);
      if (d < beste.afstand) beste = { afstand: d, voortgang: lijn.cum[i - 1] + t * (lijn.cum[i] - lijn.cum[i - 1]) };
    }
    return beste;
  }

  /** De wettelijke maten (onderzoek 7 okt) en wat er bij een grotere combinatie gezegd moet worden. */
  // 385 (correctie 1): 3,00 m breed INCLUSIEF lading en werktuig, 4,00 m hoog, 12 m per voertuig,
  // 18,75 m per combinatie. Een aparte grens van 3,50 m geldt NIET voor trekkers en is weg.
  var MATEN = { breedte: 3.0, hoogte: 4.0, lengte: 12, lengteCombinatie: 18.75 };
  /**
   * 372: WAARSCHUWING VOOR EEN VERBODEN STUK, 100 meter vooruit.
   * Kijkt langs de rijrichting (koers in graden) op 15..vooruitM meter vooruit, zoekt per punt het
   * dichtstbijzijnde wegvak dat ONGEVEER DEZELFDE KANT op loopt (binnen 35 graden, anders is het een
   * dwarsweg op een kruising), en zegt of een trekker met dit profiel daar in DEZE richting mag.
   * Geeft null (alles goed, of geen weg te vinden) of {e, id, straat, reden, opMeter, tekst}.
   * reden: "trekker" (bord/WKD), "richting" (alleen de andere kant op), "hoogte", "gewicht", "breedte".
   */
  var ROOSTER_LAT = 0.002, ROOSTER_LON = 0.003;
  function rooster(net) {
    if (net._rooster) return net._rooster;
    var vakken = {}, n = net.randen.a.length;
    for (var e = 0; e < n; e++) {
      var l = lijnVan(net, e, "h"), x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (var i = 0; i < l.length; i++) { x0 = Math.min(x0, l[i][0]); x1 = Math.max(x1, l[i][0]); y0 = Math.min(y0, l[i][1]); y1 = Math.max(y1, l[i][1]); }
      for (var cx = Math.floor(x0 / ROOSTER_LON); cx <= Math.floor(x1 / ROOSTER_LON); cx++)
        for (var cy = Math.floor(y0 / ROOSTER_LAT); cy <= Math.floor(y1 / ROOSTER_LAT); cy++) (vakken[cx + ":" + cy] = vakken[cx + ":" + cy] || []).push(e);
    }
    Object.defineProperty(net, "_rooster", { value: vakken, enumerable: false, configurable: true });
    return vakken;
  }
  function verder(lat, lon, koers, m) {
    var k = koers * Math.PI / 180;
    return [lon + m * Math.sin(k) / (111320 * Math.cos(lat * Math.PI / 180)), lat + m * Math.cos(k) / 110540];
  }
  function hoekVerschil(a, b) { var d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
  var VERBODEN_ZIN = {
    trekker: "Let op: verderop mag geen trekker komen.",
    richting: "Let op: verderop mag een trekker alleen de andere kant op.",
    hoogte: "Let op: verderop is het te laag voor jouw trekker.",
    gewicht: "Let op: verderop is een brug te zwaar voor jouw trekker.",
    breedte: "Let op: verderop is de weg te smal voor jouw trekker.",
    lengte: "Let op: verderop mag jouw trekker niet komen, hij is te lang.",
    alleen40: "Let op: verderop mag alleen een trekker die 40 rijdt."
  };
  function magDaar(net, e, richting, profiel, soort) {
    var r = net.randen, f = r.f[e], sc = SCOOTER[soort];
    if (sc) {
      // 376: de scooter heeft geen maten, alleen wie er mag en in welke richting.
      var hierS = richting === "h" ? sc.h : sc.t, daarS = richting === "h" ? sc.t : sc.h;
      if (f & hierS) return null;
      return (f & daarS) ? "richting" : "voertuig";
    }
    var krap = teKrap(net, e, profiel);
    if (krap) return krap;
    if ((f & VLAG.A40) && rijdt25(profiel)) return "alleen40";
    var hier = richting === "h" ? VLAG.TH : VLAG.TT, daar = richting === "h" ? VLAG.TT : VLAG.TH;
    if (f & hier) return null;
    return (f & daar) ? "richting" : "trekker";
  }
  function verbodenVooruit(net, profiel, lat, lon, koers, vooruitM, soort) {
    soort = soort || "trekker";
    var sc = SCOOTER[soort];
    if (!net || typeof koers !== "number" || !isFinite(koers)) return null;
    vooruitM = vooruitM || 100;
    var vakken = rooster(net), MAX_OPZIJ = 12;
    var stappen = [];
    for (var s = 15; s < vooruitM; s += 20) stappen.push(s);
    stappen.push(vooruitM);
    for (var si = 0; si < stappen.length; si++) {
      var d = stappen[si], q = verder(lat, lon, koers, d), cx = Math.floor(q[0] / ROOSTER_LON), cy = Math.floor(q[1] / ROOSTER_LAT);
      var beste = null, bd = MAX_OPZIJ, gezien = {};
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) (vakken[(cx + dx) + ":" + (cy + dy)] || []).forEach(function (e) {
        if (gezien[e]) return; gezien[e] = 1;
        // 376: een fietspad naast de weg is voor de trekker geen weg (anders waarschuwt hij bij elk
        // vrijliggend fietspad dat binnen 12 m meeloopt).
        if (!sc && (net.randen.f[e] & VLAG.FP)) return;
        var l = lijnVan(net, e, "h");
        for (var i = 1; i < l.length; i++) {
          var a = l[i - 1], b = l[i], kl = Math.cos(q[1] * Math.PI / 180);
          var ax = (a[0] - q[0]) * 111320 * kl, ay = (a[1] - q[1]) * 110540, bx = (b[0] - q[0]) * 111320 * kl, by = (b[1] - q[1]) * 110540;
          var vx = bx - ax, vy = by - ay, len2 = vx * vx + vy * vy, t = len2 ? Math.max(0, Math.min(1, -(ax * vx + ay * vy) / len2)) : 0;
          var px = ax + t * vx, py = ay + t * vy, afst = Math.sqrt(px * px + py * py);
          if (afst >= bd) continue;
          var p = peiling(a, b), hv = hoekVerschil(p, koers);
          if (hv > 35 && hv < 145) continue;                 // een dwarsweg: daar rijd je niet op
          bd = afst; beste = { e: e, richting: hv <= 90 ? "h" : "t" };
        }
      });
      if (!beste) continue;
      var reden = magDaar(net, beste.e, beste.richting, profiel, soort);
      if (!reden) continue;
      var tekst = sc ? vt(reden === "richting" ? "Let op: verderop alleen de andere kant op." : sc.geen) : vt(VERBODEN_ZIN[reden]);
      return { e: beste.e, id: net.randen.id[beste.e], straat: (net.namen || [])[net.randen.n[beste.e]] || "", reden: reden, opMeter: Math.round(d), tekst: tekst };
    }
    return null;
  }

  /**
   * 385: wat de chauffeur over zijn maten moet weten (besluit b: boven de grens ALLEEN een duidelijke
   * melding, geen lijst van wegbeheerders). Met een ontheffing: de route kent de voorwaarden niet.
   */
  /**
   * 403 (stap 10): DE BREEDTEVRAAG. Tot 3,00 meter geen vraag. Daarboven de ontheffing en de lading.
   * Zonder ontheffing, of met lading: EERLIJK WEIGEREN, met de reden -- nooit stil een route plannen
   * voor 3,01 tot 3,50 meter. p.lading: true, false, of niet beantwoord (undefined/null).
   * Geeft { vraag: of de lading-vraag op het scherm hoort, weiger: de zin, of null }.
   */
  function breedteBesluit(p) {
    if (!(p && p.breedte > MATEN.breedte)) return { vraag: false, weiger: null };
    if (!p.ontheffing) return { vraag: true, weiger: vt("Breder dan 3,00 meter mag alleen met een ontheffing. Zonder ontheffing plan ik geen route.") };
    if (p.lading !== true && p.lading !== false) return { vraag: true, weiger: vt("Je bent breder dan 3,00 meter. Rij je met lading? Beantwoord dat eerst; tot dan plan ik geen route.") };
    if (p.lading) return { vraag: true, weiger: vt("Breder dan 3,00 meter met lading plan ik niet. Een ontheffing van de RDW (tot 3,50 meter) geldt alleen zonder lading.") };
    return { vraag: true, weiger: null };
  }
  /** 403: de gemeenten waar de route door gaat, in volgorde. null = dit wegennet kent de gemeenten niet. */
  /**
   * 405 (stap 12): DAG OF NACHT voor de kleuren van het rijscherm, uit de stand van de zon op de plek
   * (sterrenkundige benadering, op een paar minuten nauwkeurig; geen dienst, geen netwerk). Graden boven
   * de horizon. Dag = de zon boven -0,833 graden (zonsopkomst en -ondergang, met de breking).
   */
  function zonHoogte(lat, lon, ms) {
    var R = Math.PI / 180, d = (ms - 946728000000) / 864e5;
    var g = (357.529 + 0.98560028 * d) * R, q = 280.459 + 0.98564736 * d;
    var L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * R, e = (23.439 - 0.00000036 * d) * R;
    var ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
    var gmst = 18.697374558 + 24.06570982441908 * d;
    var ha = ((gmst * 15 + lon) % 360) * R - ra;
    return Math.asin(Math.sin(lat * R) * Math.sin(dec) + Math.cos(lat * R) * Math.cos(dec) * Math.cos(ha)) / R;
  }
  function isDag(lat, lon, ms) { return zonHoogte(lat, lon, ms) > -0.833; }

  function gemeentenOpRoute(net, route) {
    var gm = net && net.randen && net.randen.gm, namen = net && net.gemeenten;
    if (!gm || !namen || !route) return null;
    var uit = [];
    route.stukken.forEach(function (s) { var g = namen[gm[s.e]]; if (g && uit.indexOf(g) < 0) uit.push(g); });
    return uit;
  }

  function controleerProfiel(p) {
    var opm = [], boven = false;
    if (p.breedte > MATEN.breedte) {
      boven = true;
      if (!p.ontheffing) opm.push(vt("Breder dan 3,00 meter (met lading en werktuig) mag alleen met een ontheffing. Tussen 3,00 en 3,50 meter is dat een ontheffing van de RDW, en dan zonder lading."));
    }
    if (p.hoogte > MATEN.hoogte) { boven = true; if (!p.ontheffing) opm.push(vt("Hoger dan 4,00 meter mag alleen met een ontheffing.")); }
    if (p.lengte > MATEN.lengteCombinatie) { boven = true; if (!p.ontheffing) opm.push(vt("Langer dan 18,75 meter mag alleen met een ontheffing.")); }
    else if (p.lengte > MATEN.lengte) opm.push(vt("Langer dan 12 meter mag alleen als combinatie van trekker en aanhanger, tot 18,75 meter."));
    if (boven && p.ontheffing) opm.push(vt("Je rijdt met een ontheffing. Houd je aan de voorwaarden daarvan: de route kent ze niet."));
    if (p.snelheid !== 25 && p.snelheid !== 40) opm.push(vt("De snelheid is 25 km/u, of 40 km/u met kenteken."));
    return opm;
  }

  return {
    bouwGraaf: bouwGraaf, dichtsteKnoop: dichtsteKnoop, kortste: kortste, alleenTrekker: alleenTrekker, lengteKm: lengteKm,
    VLAG: VLAG, regelsWegvak: regelsWegvak, vereenvoudig: vereenvoudig, maakNet: maakNet, lijnVan: lijnVan,
    grafVanNet: grafVanNet, dichtsteKnoopNet: dichtsteKnoopNet, kortsteNet: kortsteNet, isAlleenTrekker: isAlleenTrekker,
    plan: plan, aanwijzingen: aanwijzingen, zin: zin, afstandTekst: afstandTekst, aanwijzingTekst: aanwijzingTekst,
    isOnzeker: isOnzeker, eigenWaarschuwing: eigenWaarschuwing, metEigenWaarschuwingen: metEigenWaarschuwingen, EIGEN_REGELS: EIGEN_REGELS, zekerProcent: zekerProcent, pinLink: pinLink, leesPin: leesPin, geldigePin: geldigePin, schonePinNaam: schonePinNaam, onzekereStukken: onzekereStukken, matenInNet: matenInNet, onzekerSoort: onzekerSoort, controleerRoute: controleerRoute,
    trekkerKmu: trekkerKmu, rijdt25: rijdt25, teKrap: teKrap, bestemmingsZone: bestemmingsZone,
    waaromNiet: waaromNiet, rechtdoorDicht: rechtdoorDicht, routeLijn: routeLijn, opRoute: opRoute,
    meter: meter, peiling: peiling, MATEN: MATEN, controleerProfiel: controleerProfiel, breedteBesluit: breedteBesluit, gemeentenOpRoute: gemeentenOpRoute, keuzeKnopen: keuzeKnopen, laatsteKeuzeVoor: laatsteKeuzeVoor, zonHoogte: zonHoogte, isDag: isDag,
    verbodenVooruit: verbodenVooruit, VERBODEN_ZIN: VERBODEN_ZIN,
    SCOOTER: SCOOTER, padSoort: padSoort, maxSnelheid: maxSnelheid, wisselZin: wisselZin,
    alleenVoorzichtiger: alleenVoorzichtiger, pasWaarnemingenToe: pasWaarnemingenToe, waarnemingOpNet: waarnemingOpNet, stukWegRecord: stukWegRecord, vergelijking: vergelijking, metUitgezet: metUitgezet, bordKant: bordKant, fractieOp: fractieOp, KRUISPUNT_M: KRUISPUNT_M, WAARNEMING_M: WAARNEMING_M, MARGE: MARGE, TOEGANG: TOEGANG, BEPERKING: BEPERKING
  };
});
