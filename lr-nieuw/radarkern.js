/*
 * Radar-ogen — kern (geen netwerk, geen camera; puur rekenwerk, te testen in Node).
 *
 * Idee: de camera kijkt mee, de kaart zegt WAT er in de kijkrichting staat, de AI (Gemma) kiest alleen
 * uit die lijst wat hij echt ziet. Zo kan de AI niets verzinnen: hij bevestigt, hij bedenkt niet.
 * Feiten komen alleen uit open bronnen (eigen verhalen, Rijksmonumentenregister, Wikidata, OpenStreetMap).
 * Er wordt NOOIT een foto bewaard of verstuurd naar onze server.
 */
(function (wortel, maak) {
  if (typeof module === "object" && module.exports) module.exports = maak();
  else wortel.RadarOgenKern = maak();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var R = 6371008.8;
  function rad(g) { return g * Math.PI / 180; }
  function grd(r) { return r * 180 / Math.PI; }

  /** Afstand in meters tussen {lat, lon} en {lat, lon}. */
  function afstand(a, b) {
    var dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  /** Kompasrichting (0 = noord, 90 = oost) van a naar b. */
  function peiling(a, b) {
    var y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat));
    var x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) -
      Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
    return (grd(Math.atan2(y, x)) + 360) % 360;
  }

  /** Verschil tussen twee richtingen, -180..180 (negatief = links). */
  function hoekVerschil(van, naar) {
    var d = ((naar - van) % 360 + 540) % 360 - 180;
    return d === -180 ? 180 : d;
  }

  /** Rijksdriehoek (EPSG:28992) naar WGS84. Benadering van Schreutelkamp & Strang van Hees, ±1 m. */
  function rdNaarWgs84(x, y) {
    var dX = (x - 155000) * 1e-5, dY = (y - 463000) * 1e-5;
    var K = [[0, 1, 3235.65389], [2, 0, -32.58297], [0, 2, -0.2475], [2, 1, -0.84978], [0, 3, -0.0665],
      [2, 2, -0.01709], [1, 0, -0.00738], [4, 0, 0.0053], [2, 3, -0.00039], [4, 1, 0.00033], [1, 1, -0.00012]];
    var L = [[1, 0, 5260.52916], [1, 1, 105.94684], [1, 2, 2.45656], [3, 0, -0.81885], [1, 3, 0.05594],
      [3, 1, -0.05607], [0, 1, 0.01199], [3, 2, -0.00256], [1, 4, 0.00128], [0, 2, 0.00022], [2, 0, -0.00022], [5, 0, 0.00026]];
    var lat = 0, lon = 0, i;
    for (i = 0; i < K.length; i++) lat += K[i][2] * Math.pow(dX, K[i][0]) * Math.pow(dY, K[i][1]);
    for (i = 0; i < L.length; i++) lon += L[i][2] * Math.pow(dX, L[i][0]) * Math.pow(dY, L[i][1]);
    return { lat: 52.15517440 + lat / 3600, lon: 5.38720621 + lon / 3600 };
  }

  /**
   * Welke richting gebruiken we? In de auto is het kompas onbetrouwbaar (metaal, magneten in houders),
   * dus boven ±7 km/u nemen we de rijrichting van de GPS. Lopend of stilstaand: het kompas.
   */
  function kiesRichting(inv) {
    inv = inv || {};
    if (typeof inv.gpsSnelheid === "number" && inv.gpsSnelheid > 2 && typeof inv.gpsKoers === "number" && !isNaN(inv.gpsKoers))
      return { richting: inv.gpsKoers, bron: "gps" };
    if (typeof inv.kompas === "number" && !isNaN(inv.kompas)) return { richting: inv.kompas, bron: "kompas" };
    return { richting: null, bron: "geen" };
  }

  /** De kijkkegel: hoe breed en hoe ver kijken we, afhankelijk van de snelheid (km/u). */
  function kijkkegel(snelheidKmu) {
    var v = Math.max(0, snelheidKmu || 0);
    if (v < 8) return { halveHoek: 35, minAfstand: 5, maxAfstand: 250, soort: "lopen" };
    if (v < 30) return { halveHoek: 35, minAfstand: 15, maxAfstand: 350, soort: "fietsen" };
    return { halveHoek: 30, minAfstand: 40, maxAfstand: Math.min(700, 150 + v * 5), soort: "rijden" };
  }

  function kantVan(hoek) {
    var a = Math.abs(hoek);
    if (a <= 10) return "recht vooruit";
    return (hoek < 0 ? "links" : "rechts") + (a > 60 ? "" : " voor je");
  }

  var BRON_GEWICHT = { eigen: 1.0, rce: 0.85, wikidata: 0.75, osm: 0.6 };

  /**
   * Plekken binnen de kegel, beste eerst.
   * plek = {id, naam, soort, lat, lon, bron, verhaalId?, feiten?}
   */
  function kandidaten(plekken, positie, richting, kegel, max) {
    if (richting === null || richting === undefined) return [];
    var uit = [];
    for (var i = 0; i < plekken.length; i++) {
      var p = plekken[i];
      if (!p || !p.naam || typeof p.lat !== "number") continue;
      var d = afstand(positie, p);
      if (d < kegel.minAfstand || d > kegel.maxAfstand) continue;
      var h = hoekVerschil(richting, peiling(positie, p));
      if (Math.abs(h) > kegel.halveHoek) continue;
      var score = (BRON_GEWICHT[p.bron] || 0.5) * (1 - d / (kegel.maxAfstand * 1.4)) * (1 - Math.abs(h) / (kegel.halveHoek * 2));
      if (p.verhaalId) score *= 1.3;
      uit.push({ plek: p, afstand: d, hoek: h, kant: kantVan(h), score: score });
    }
    uit.sort(function (a, b) { return b.score - a.score; });
    return uit.slice(0, max || 5);
  }

  var SOORTEN = ["molen", "kerk", "toren", "vuurtoren", "brug", "sluis", "gemaal", "kasteel", "boerderij", "monument",
    "standbeeld", "museum", "haven", "huis", "stadhuis", "poort", "station", "anders"];

  /** De vraag aan Gemma: kies uit deze lijst. Kort, zodat het snel en koel blijft. */
  function bouwVraag(kand) {
    var letters = "ABCDE";
    var regels = kand.slice(0, 5).map(function (k, i) {
      return letters[i] + ": " + k.plek.naam + " (" + (k.plek.soort || "gebouw") + ", " + k.kant + ")";
    });
    return "Je kijkt door de voorruit van een auto in Nederland. Welke van deze plekken is op de foto te zien?\n" +
      regels.join("\n") + "\nZ: geen van deze\n" +
      "Let NIET op mensen of kentekens. Antwoord alleen met JSON: " +
      "{\"keuze\":\"A\",\"zeker\":0-100,\"soort\":\"" + SOORTEN.join("|") + "\"}";
  }

  /** Lees het antwoord van Gemma. Alles wat niet klopt telt als 'niets gezien'. */
  function leesAntwoord(tekst, kand, minZeker) {
    minZeker = minZeker === undefined ? 60 : minZeker;
    var leeg = { gezien: null, zeker: 0, soort: null };
    if (!tekst || typeof tekst !== "string") return leeg;
    var m = tekst.match(/\{[\s\S]*?\}/);
    if (!m) return leeg;
    var j;
    try { j = JSON.parse(m[0]); } catch (e) { return leeg; }
    var keuze = String(j.keuze || "").trim().toUpperCase().charAt(0);
    var zeker = Math.max(0, Math.min(100, Number(j.zeker) || 0));
    var soort = SOORTEN.indexOf(String(j.soort || "").toLowerCase()) >= 0 ? String(j.soort).toLowerCase() : null;
    var idx = "ABCDE".indexOf(keuze);
    if (idx < 0 || idx >= kand.length || zeker < minZeker) return { gezien: null, zeker: zeker, soort: soort };
    return { gezien: kand[idx], zeker: zeker, soort: soort };
  }

  function rondAf(m) {
    if (m < 100) return Math.max(10, Math.round(m / 10) * 10);
    return Math.round(m / 50) * 50;
  }

  /**
   * Eén korte gesproken zin, alleen uit feiten die er echt zijn. Zonder feit geen bewering.
   * feiten: {bouwjaar?, rijksmonument?, architect?, verhaalTitel?}
   */
  function maakZin(k) {
    var p = k.plek, f = p.feiten || {};
    var kant = k.kant === "recht vooruit" ? "Recht vooruit" : k.kant.charAt(0).toUpperCase() + k.kant.slice(1);
    var zin = kant + ", op zo'n " + rondAf(k.afstand) + " meter: " + p.naam + ".";
    var extra = [];
    if (f.bouwjaar && /^\d{3,4}$/.test(String(f.bouwjaar))) extra.push("Gebouwd in " + f.bouwjaar + ".");
    if (f.architect) extra.push("Ontworpen door " + f.architect + ".");
    if (f.rijksmonument) extra.push("Het is een rijksmonument.");
    if (p.verhaalId) extra.push("Er is een verhaal over deze plek.");
    return (zin + " " + extra.join(" ")).trim();
  }

  /**
   * 372 (Deel A8): welke plek wordt er verteld als er GEEN beeld meekijkt?
   * Met ogen: alleen wat dichtbij is (halve kegel), want het beeld gaat voor en vlakbij wint de
   * kaart pas als het zicht geblokkeerd is. ZONDER ogen is de kaart de enige bron -- dan heeft
   * wachten tot de halve kegel geen zin: de proefrit zweeg zo bijna een minuut terwijl het label
   * "recht vooruit, 348 m" al in beeld stond. Dan: de dichtstbijzijnde plek ongeveer vooruit
   * (binnen 25 graden) in de HELE kegel.
   */
  function kiesDichtbij(kand, kegel, zonderOgen) {
    var grens = zonderOgen ? kegel.maxAfstand : kegel.maxAfstand * 0.5;
    var lijst = (kand || []).filter(function (k) { return k.afstand <= grens && Math.abs(k.hoek) < 25; });
    lijst.sort(function (a, b) { return a.afstand - b.afstand; });
    return lijst[0] || null;
  }

  /** Niet steeds hetzelfde zeggen: per plek 30 minuten rust, en minstens 20 seconden tussen zinnen. */
  function maakVerteller(opties) {
    opties = opties || {};
    var rustPlek = opties.rustPlekMs || 30 * 60 * 1000, rustZin = opties.rustZinMs || 20 * 1000;
    var gezegd = {}, laatste = -Infinity;
    return {
      mag: function (id, nu) {
        return nu - laatste >= rustZin && !(Object.prototype.hasOwnProperty.call(gezegd, id) && nu - gezegd[id] < rustPlek);
      },
      zeg: function (id, nu) { gezegd[id] = nu; laatste = nu; }
    };
  }

  /* ---------------- Hittewacht ---------------- */

  var STANDEN = {
    zuinig: { intervalMs: 15000, naam: "Zuinig", tokens: 70 },
    normaal: { intervalMs: 8000, naam: "Normaal", tokens: 140 },
    max: { intervalMs: 4000, naam: "Maximaal", tokens: 280 }
  };

  /**
   * Bepaalt hoe warm het is en wat de modus mag. Invoer (alles optioneel):
   *  thermisch: Android-thermische status 0..6 (NONE..SHUTDOWN), via de app
   *  ruimte: Android thermal headroom (0..1+, 1 = zwaar afgeremd)
   *  batterijTemp: graden C (via de app)
   *  aiDuren: lijst met duur (ms) van de laatste AI-beurten (in de browser het enige teken van hitte:
   *           een warme telefoon remt zichzelf af, dus de AI wordt trager)
   *  laadt, batterij (0..1)
   */
  function hitte(inv) {
    inv = inv || {};
    var punten = 0, redenen = [];
    if (typeof inv.thermisch === "number") {
      if (inv.thermisch >= 4) { punten = 3; redenen.push("telefoon meldt kritiek heet"); }
      else if (inv.thermisch === 3) { punten = Math.max(punten, 2); redenen.push("telefoon remt zichzelf flink af"); }
      else if (inv.thermisch >= 1) { punten = Math.max(punten, 1); redenen.push("telefoon wordt warm"); }
    }
    if (typeof inv.ruimte === "number" && !isNaN(inv.ruimte)) {
      if (inv.ruimte >= 1.0) { punten = Math.max(punten, 3); redenen.push("geen warmteruimte meer"); }
      else if (inv.ruimte >= 0.95) { punten = Math.max(punten, 2); redenen.push("bijna geen warmteruimte"); }
      else if (inv.ruimte >= 0.85) { punten = Math.max(punten, 1); redenen.push("warmteruimte loopt op"); }
    }
    if (typeof inv.batterijTemp === "number") {
      if (inv.batterijTemp >= 45) { punten = Math.max(punten, 3); redenen.push("batterij " + inv.batterijTemp + " graden"); }
      else if (inv.batterijTemp >= 42) { punten = Math.max(punten, 2); redenen.push("batterij " + inv.batterijTemp + " graden"); }
      else if (inv.batterijTemp >= 39) { punten = Math.max(punten, 1); redenen.push("batterij " + inv.batterijTemp + " graden"); }
    }
    var d = inv.aiDuren || [];
    if (d.length >= 8) {
      var mediaan = function (a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor(a.length / 2)]; };
      var begin = mediaan(d.slice(0, 4)), eind = mediaan(d.slice(-4));
      if (begin > 0) {
        var r = eind / begin;
        if (r >= 2.5) { punten = Math.max(punten, 2); redenen.push("de herkenning is ruim twee keer zo traag (afremmen door warmte)"); }
        else if (r >= 1.6) { punten = Math.max(punten, 1); redenen.push("de herkenning wordt trager (warmte)"); }
      }
    }
    if (inv.laadt === false && typeof inv.batterij === "number" && inv.batterij < 0.3) {
      punten = Math.max(punten, 1); redenen.push("batterij onder 30% en geen oplader");
    }
    var niveau = ["koel", "warm", "heet", "te heet"][punten];
    return {
      niveau: niveau,
      redenen: redenen,
      intervalFactor: [1, 2, 4, Infinity][punten],
      ogenAan: punten < 2,          // bij 'heet' gaat de camera-AI uit, de kaart-laag blijft
      modusAan: punten < 3,         // bij 'te heet' stopt Radar-ogen helemaal
      melding: [null,
        "Je telefoon wordt warm. Radar-ogen kijkt nu minder vaak.",
        "Je telefoon is heet. De camera-herkenning staat even uit; je hoort alleen nog wat er op de kaart staat.",
        "Je telefoon is te heet. Radar-ogen is uitgezet. Luisterroute werkt gewoon door."][punten]
    };
  }

  /** Hoe lang wachten tot de volgende foto? Geen kandidaten in de kegel = niet kijken (scheelt de meeste hitte). */
  function volgendeKijk(stand, h, aantalKandidaten) {
    var s = STANDEN[stand] || STANDEN.normaal;
    if (!h.ogenAan || !h.modusAan) return null;
    if (!aantalKandidaten) return null;
    return s.intervalMs * h.intervalFactor;
  }

  /* ---------------- Het netwerk: briefjes zonder privégegevens ---------------- */

  /**
   * Een briefje voor de gedeelde kaart. Bewust zonder: foto, apparaat-ID, precieze tijd, precieze plek van de auto.
   * Positie van de PLEK (niet van de auto) en het uur, afgerond.
   */
  function maakBriefje(w, appVersie) {
    var p = w.plek || {};
    var b = {
      v: 1,
      soort: w.soort || p.soort || "anders",
      bevestigd: !!w.bevestigd,
      zeker: Math.round(w.zeker || 0),
      bron: p.bron || null,
      bronId: p.id || null,
      lat: typeof p.lat === "number" ? Math.round(p.lat * 1e4) / 1e4 : null,
      lon: typeof p.lon === "number" ? Math.round(p.lon * 1e4) / 1e4 : null,
      uur: new Date(Math.floor((w.tijd || Date.now()) / 3600000) * 3600000).toISOString().slice(0, 13),
      app: appVersie || "radar-ogen"
    };
    return b;
  }

  /** Een NIEUWE plek (staat nog niet op de kaart) — alleen een voorstel, nooit vanzelf live. */
  function maakVoorstel(positie, richting, soort, tijd) {
    return {
      v: 1, voorstel: true, soort: soort || "anders",
      // de auto-positie grof (±100 m) plus de kijkrichting in stappen van 15 graden: genoeg om te clusteren
      lat: Math.round(positie.lat * 1e3) / 1e3, lon: Math.round(positie.lon * 1e3) / 1e3,
      richting: richting === null || richting === undefined ? null : Math.round(richting / 15) * 15 % 360,
      uur: new Date(Math.floor((tijd || Date.now()) / 3600000) * 3600000).toISOString().slice(0, 13)
    };
  }

  /* ---------------- Bronnen samenvoegen ---------------- */

  function schoon(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9à-ÿ]+/g, " ").trim(); }

  function rceNr(p) {
    var r = p && p.feiten && p.feiten.rijksmonument;
    return r && r !== true ? String(r) : null;
  }

  /**
   * Dubbelen eruit: zelfde rijksmonumentnummer, zelfde Wikidata-ID, of zelfde-ish naam binnen 60 m.
   * Het Rijksmonumentenregister heeft de beste plek maar vaak geen naam; Wikidata/OSM leveren dan de naam
   * (gekoppeld via het monumentnummer). Wat daarna nog geen naam heeft, valt af. Feiten worden samengevoegd.
   */
  function voegSamen(lijsten) {
    var alles = [].concat.apply([], lijsten).filter(function (p) { return p && typeof p.lat === "number"; });
    var naamPerNr = {};
    alles.forEach(function (p) { var n = rceNr(p); if (n && p.naam && p.bron !== "rce") naamPerNr[n] = naamPerNr[n] || p; });
    alles = alles.map(function (p) {
      var n = rceNr(p);
      if (!p.naam && n && naamPerNr[n]) {
        var q = JSON.parse(JSON.stringify(p));
        q.naam = naamPerNr[n].naam;
        if (!q.soort || q.soort === "monument") q.soort = naamPerNr[n].soort || q.soort;
        return q;
      }
      return p;
    }).filter(function (p) { return p.naam; });
    alles.sort(function (a, b) { return (BRON_GEWICHT[b.bron] || 0) - (BRON_GEWICHT[a.bron] || 0); });
    var uit = [];
    for (var i = 0; i < alles.length; i++) {
      var p = alles[i], dubbel = null, nr = rceNr(p);
      for (var j = 0; j < uit.length; j++) {
        var q = uit[j];
        if ((nr && nr === rceNr(q)) || (p.wikidata && p.wikidata === q.wikidata) ||
          (afstand(p, q) < 60 && (schoon(p.naam) === schoon(q.naam) || schoon(q.naam).indexOf(schoon(p.naam)) >= 0 || schoon(p.naam).indexOf(schoon(q.naam)) >= 0))) {
          dubbel = q; break;
        }
      }
      if (dubbel) {
        dubbel.feiten = dubbel.feiten || {};
        var f = p.feiten || {};
        for (var k in f) if (f[k] && !dubbel.feiten[k]) dubbel.feiten[k] = f[k];
        if (!dubbel.wikidata && p.wikidata) dubbel.wikidata = p.wikidata;
        if ((!dubbel.soort || dubbel.soort === "monument") && p.soort && p.soort !== "monument") dubbel.soort = p.soort;
        dubbel.bronnen = (dubbel.bronnen || [dubbel.bron]).concat([p.bron]);
      } else {
        var kopie = JSON.parse(JSON.stringify(p));
        kopie.bronnen = [p.bron];
        uit.push(kopie);
      }
    }
    return uit;
  }

  /* ---------- Drie standen: kaart / licht / slim ---------- */
  // Beschrijvingen per soort voor het lichte beeldmodel (SigLIP2). De tekst-vectoren worden één keer
  // op de computer uitgerekend en met de app meegeleverd; de telefoon rekent alleen het beeld.
  var LICHT_ZINNEN = {
    molen: ["a photo of a Dutch windmill", "a windmill in the Netherlands"],
    kerk: ["a photo of a church", "a church tower in a Dutch village"],
    toren: ["a photo of a tower"],
    vuurtoren: ["a photo of a lighthouse"],
    brug: ["a photo of a bridge", "a small bridge over a canal"],
    sluis: ["a photo of a canal lock", "a sluice gate in a canal"],
    gemaal: ["a photo of a pumping station", "a brick pumping station by the water"],
    kasteel: ["a photo of a castle"],
    boerderij: ["a photo of a farmhouse", "a Frisian farm"],
    monument: ["a photo of a historic building"],
    standbeeld: ["a photo of a statue"],
    museum: ["a photo of a museum building"],
    haven: ["a photo of a harbour with boats"],
    huis: ["a photo of an old house", "a historic Dutch house"],
    stadhuis: ["a photo of a town hall"],
    poort: ["a photo of a gate"],
    station: ["a photo of a train station"],
    anders: ["a photo of a building"]
  };
  var ACHTERGROND_ZINNEN = ["a photo of a road", "a photo of a field", "a photo of the sky", "a photo of a car", "a photo of trees"];

  /**
   * Welke stand kan dit toestel aan? apparaat: {ramGB, android, slimTest (ms per beeld, of null), lichtTest (ms of null), keuze}
   * De meting wint van de lijst: een korte proef bij de eerste keer bepaalt het.
   */
  // De grens per stand: hoeveel milliseconden een beeld hoogstens mag duren.
  var GRENS_MS = { slim: 6000, licht: 1500 };
  function kiesStand(a) {
    a = a || {};
    if (a.keuze === "kaart") return "kaart";
    var kanSlim = a.ramGB >= 6 && a.android >= 12 && typeof a.slimTest === "number" && a.slimTest <= GRENS_MS.slim;
    var kanLicht = a.ramGB >= 3 && a.android >= 8 && typeof a.lichtTest === "number" && a.lichtTest <= GRENS_MS.licht;
    if (a.keuze === "slim" && kanSlim) return "slim";
    if (a.keuze === "licht" && kanLicht) return "licht";
    return kanSlim ? "slim" : kanLicht ? "licht" : "kaart";
  }

  /**
   * 398 (stap 6): TIJDENS HET DRAAIEN NAKIJKEN, nooit aannemen. De zelftest bij het aanzetten zegt welke
   * stand; maar een grafisch pad (GPU) dat bij de proef werkte kan later wegvallen (de app valt dan zelf
   * terug op de CPU), en een warme telefoon wordt trager. Na elke beurt:
   *  - pad: wat de app bij DIT antwoord meldde ("GPU" of "CPU"; null = weet niet). Wijkt het af van de
   *    meting, dan wordt de meting bijgewerkt: de statusregel zegt wat er echt gebeurt.
   *  - duren: de laatste beurten in ms. Is de middelste van de laatste vijf boven de grens van de
   *    stand, dan zakt de stand een trede (slim -> licht als dat kan, anders kaart; licht -> kaart).
   *    De gemeten tijd gaat in de meting, zodat kiesStand() de volgende keer hetzelfde zegt.
   * Geeft { meting, stand, veranderd, reden }. Nooit omhoog: dat doet alleen een nieuwe zelftest.
   */
  function controleerPad(meting, stand, pad, duren) {
    var m = Object.assign({}, meting || {}), uit = { meting: m, stand: stand, veranderd: false, reden: null };
    if (stand !== "slim" && stand !== "licht") return uit;
    var veld = stand === "slim" ? "slimPad" : "lichtPad";
    if ((pad === "GPU" || pad === "CPU") && m[veld] !== pad) { m[veld] = pad; uit.veranderd = true; uit.reden = "pad"; }
    var laatste = (duren || []).slice(-5);
    if (laatste.length >= 5) {
      var mid = laatste.slice().sort(function (a, b) { return a - b; })[2];
      if (mid > GRENS_MS[stand]) {
        m[stand === "slim" ? "slimTest" : "lichtTest"] = Math.round(mid);
        // Slim te traag: licht als de meting dat toelaat. Licht te traag: de lichtTest is nu te hoog, dus kaart.
        uit.stand = kiesStand({ ramGB: m.ramGB, android: m.android, slimTest: stand === "slim" ? mid : null, lichtTest: m.lichtTest });
        uit.veranderd = true; uit.reden = "te traag";
      }
    }
    return uit;
  }
  /**
   * 399 (stap 7): HET RICHTSCHERM. Hoe staat de telefoon in de houder? Uit de ZWAARTEKRACHT
   * (devicemotion, accelerationIncludingGravity: x rechts, y boven, z uit het scherm, in m/s2) en de
   * draaiing van het scherm (0, 90, 180, 270). Niet uit alpha/beta/gamma: rechtop (beta 90) lopen die
   * vast (gimbal lock) en is de scheefstand niet te lezen.
   *  rol: hoeveel graden de telefoon met de klok mee scheef staat (de horizonlijn draait er tegenin);
   *  kanteling: hoeveel graden de camera omlaag kijkt (negatief = naar de lucht).
   * Recht genoeg: hoogstens 6 graden scheef, en tussen 10 graden omhoog en 20 graden omlaag.
   * Geen meting = null: dan tekent het scherm de lijn gewoon in het midden en zegt dat het niet meet.
   */
  var RICHT = { rol: 6, omhoog: 10, omlaag: 20 };
  function richtStand(g, schermHoek) {
    if (!g || typeof g.x !== "number" || typeof g.y !== "number" || typeof g.z !== "number") return null;
    if (Math.abs(g.x) + Math.abs(g.y) + Math.abs(g.z) < 3) return null;   // geen zwaartekracht = geen meting
    var a = ((schermHoek || 0) % 360) * Math.PI / 180;
    var op = g.y * Math.cos(a) + g.x * Math.sin(a), rechts = g.x * Math.cos(a) - g.y * Math.sin(a);
    var rol = Math.atan2(-rechts, op) * 180 / Math.PI, kanteling = Math.atan2(g.z, op) * 180 / Math.PI;
    var uit = { rol: Math.round(rol * 10) / 10, kanteling: Math.round(kanteling * 10) / 10, goed: false, zin: "" };
    if (op < 2) { uit.zin = "Zet de telefoon rechtop in de houder."; return uit; }
    if (rol > RICHT.rol) uit.zin = "Scheef. Draai de telefoon iets naar links.";
    else if (rol < -RICHT.rol) uit.zin = "Scheef. Draai de telefoon iets naar rechts.";
    // Bovenkant naar je toe = het scherm kijkt omlaag = de camera (achterop) kijkt omhoog, en andersom.
    else if (kanteling < -RICHT.omhoog) uit.zin = "De camera kijkt naar de lucht. Kantel de bovenkant iets van je af.";
    else if (kanteling > RICHT.omlaag) uit.zin = "De camera kijkt naar de grond. Kantel de bovenkant iets naar je toe.";
    else { uit.goed = true; uit.zin = "Recht. De gele lijn ligt op de horizon."; }
    return uit;
  }

  /**
   * 400 (stap 8): DE MEETSTAND. Alleen in de beheerstand (De eigenaar eigen telefoon); de chauffeur ziet
   * en hoort er niets van. Tijden per beeld bij de start en na 10, 30 en 60 minuten, de vertraging van
   * een losse foto, en kleine uitsneden van BEKENDE borden (uit de bordenlijst van het trekkernet).
   * Een uitsnede is het bord met wat rand eromheen, hoogstens 160 bij 160 beeldpunten en nooit meer dan
   * een tiende van het beeld -- nooit een heel beeld.
   */
  var MEET = { momenten: [0, 10, 30, 60], banden: [30, 60, 100], bordM: 0.6, cameraM: 1.3, bordHoogteM: 2.2,
    minPx: 32, maxPx: 160, maxUitsneden: 300, minAfstand: 15, maxAfstand: 120 };
  /** Welk meetmoment is nu aan de beurt (het eerste dat gehaald is en nog niet gemeten), of null. */
  function meetMomentNu(minuten, gehad) {
    for (var i = 0; i < MEET.momenten.length; i++) { var m = MEET.momenten[i]; if (minuten >= m && !(gehad && gehad[m])) return m; }
    return null;
  }
  function mediaan(lijst) {
    var l = (lijst || []).filter(function (x) { return typeof x === "number" && isFinite(x); }).sort(function (a, b) { return a - b; });
    if (!l.length) return null;
    return l.length % 2 ? l[(l.length - 1) / 2] : (l[l.length / 2 - 1] + l[l.length / 2]) / 2;
  }
  /**
   * Staat bord [lat x 1e5, lon x 1e5, code, richting] in beeld, vanaf pos {lat, lon} met koers (graden)?
   * beeld {w, h} in beeldpunten, hoek = de horizontale beeldhoek. Geeft {afstand, x, y, px, band, vak:
   * {sx, sy, s}} of null. px = de VERWACHTE breedte van het bord (0,6 m) in beeldpunten, uit de afstand.
   * band = de eerste afstandsband (30/60/100 m) waar het bord binnen valt: een uitsnede per bord per band.
   */
  function bordInBeeld(pos, koers, bord, beeld, hoek) {
    if (!pos || typeof koers !== "number" || !bord || !beeld || !beeld.w || !beeld.h) return null;
    var lat = bord[0] / 1e5, lon = bord[1] / 1e5;
    var dy = (lat - pos.lat) * 110540, dx = (lon - pos.lon) * 111320 * Math.cos(pos.lat * Math.PI / 180);
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < MEET.minAfstand || d > MEET.maxAfstand) return null;
    var peil = (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360;
    var delta = ((peil - koers + 540) % 360) - 180, half = (hoek || 60) / 2;
    if (Math.abs(delta) > half * 0.9) return null;
    var f = (beeld.w / 2) / Math.tan(half * Math.PI / 180);
    var x = beeld.w / 2 + Math.tan(delta * Math.PI / 180) * f;
    var y = beeld.h / 2 - ((MEET.bordHoogteM - MEET.cameraM) / d) * f;
    var px = MEET.bordM / d * f;
    var grens = Math.floor(Math.min(MEET.maxPx, Math.sqrt(beeld.w * beeld.h / 10)));
    var sz = Math.max(MEET.minPx, Math.min(grens, Math.round(px * 3)));
    var sx = Math.max(0, Math.min(beeld.w - sz, Math.round(x - sz / 2))), sy = Math.max(0, Math.min(beeld.h - sz, Math.round(y - sz / 2)));
    var band = null;
    for (var i = 0; i < MEET.banden.length; i++) if (d <= MEET.banden[i]) { band = MEET.banden[i]; break; }
    return { afstand: Math.round(d), x: Math.round(x), y: Math.round(y), px: Math.round(px * 10) / 10, band: band, vak: { sx: sx, sy: sy, s: sz } };
  }
  /**
   * 428 (stap 31): BEVESTIG EEN VERWACHT BORD, IN STILTE. De bekende borden die nu in beeld zouden moeten staan
   * (bordInBeeld), met een sleutel die een nieuwe bordenlijst overleeft (plek + code, niet het volgnummer).
   * Uit: [{sleutel, code, afstand}] -- dichtstbijzijnde eerst.
   */
  function bordenInZicht(pos, koers, borden, beeld, hoek) {
    var uit = [];
    if (!pos || typeof koers !== "number" || !borden) return uit;
    var la = Math.round(pos.lat * 1e5), lo = Math.round(pos.lon * 1e5);
    for (var i = 0; i < borden.length; i++) {
      var bd = borden[i];
      if (Math.abs(bd[0] - la) > 150 || Math.abs(bd[1] - lo) > 250) continue;   // ruim 150 m: snel overslaan
      var b = bordInBeeld(pos, koers, bd, beeld, hoek);
      if (b) uit.push({ sleutel: bd[0] + "," + bd[1] + "," + bd[2], code: String(bd[2]), afstand: b.afstand });
    }
    return uit.sort(function (a, b) { return a.afstand - b.afstand; });
  }
  /**
   * Een stempel als de herkenner (na 3 van 5) een soort ziet die bij een bord hoort dat de laatste STEMPEL_MS in
   * beeld stond. Dezelfde SOORT telt (C1-Zone is C1); een ander bord niet. Een bord dat niet op de lijst staat geeft
   * GEEN stempel: dat is stap 32, en daar zegt de herkenner nog niets over.
   * recent: [{sleutel, code, afstand, t}], gezien: klasse, nu: ms. Uit: de stempel {sleutel, code} of null.
   */
  var STEMPEL_MS = 5000;
  function stempelVoor(klasse, recent, nu) {
    var soort = String(klasse || "").split("-")[0], best = null;
    (recent || []).forEach(function (r) {
      if (nu - r.t > STEMPEL_MS || String(r.code).split("-")[0] !== soort) return;
      if (!best || r.afstand < best.afstand) best = r;
    });
    return best ? { sleutel: best.sleutel, code: best.code } : null;
  }
  /** Het stempelboek: per bord de laatste DAG dat hij gezien is (geen tijdstip, 85). Hoogstens STEMPEL_MAX borden. */
  var STEMPEL_MAX = 2000;
  function stempel(boek, s, dag) {
    var b = {}, k;
    for (k in (boek || {})) if (Object.prototype.hasOwnProperty.call(boek, k)) b[k] = boek[k];
    if (!s) return b;
    delete b[s.sleutel];
    b[s.sleutel] = dag;   // achteraan: het oudste staat vooraan en valt er als eerste af
    var sleutels = Object.keys(b);
    for (var i = 0; i < sleutels.length - STEMPEL_MAX; i++) delete b[sleutels[i]];
    return b;
  }
  /**
   * 429 (stap 32): VALSE ALARMEN PER UUR. Een onverwacht bord = de herkenner telt (3 van 5) een bord dat NIET bij een
   * verwacht bord hoort. Zonder nagekeken waarheid tellen we elk onverwacht bord als vals alarm: een bovengrens, en dus
   * de voorzichtige kant. Alleen met een bordenlijst geteld: zonder lijst is elk bord onverwacht en zegt het niets.
   * De persoonlijke waarschuwing mag pas aan na minstens ALARM.minUren kijken (zonder pauzes) EN minder dan
   * ALARM.maxPerUur onverwachte borden per uur. Daarvoor zwijgt hij.
   */
  var ALARM = { minUren: 5, maxPerUur: 1 };
  function alarmBij(a, soort, waarde) {
    var u = { seconden: +(a && a.seconden) || 0, onverwacht: +(a && a.onverwacht) || 0 };
    if (soort === "kijk") u.seconden += Math.max(0, Math.min(10, +waarde || 0));   // hoogstens 10 s per stap: een gat telt niet als kijken
    if (soort === "onverwacht") u.onverwacht += 1;
    return u;
  }
  function alarmPerUur(a) { var h = (+(a && a.seconden) || 0) / 3600; return h > 0 ? (+(a && a.onverwacht) || 0) / h : null; }
  function waarschuwingMag(a) {
    var h = (+(a && a.seconden) || 0) / 3600, p = alarmPerUur(a);
    return h >= ALARM.minUren && p !== null && p < ALARM.maxPerUur;
  }
  /**
   * 430 (stap 33): UITSNEDEN, NOOIT HELE BEELDEN, EN ALLEEN VIA WIFI. Een uitsnede mag alleen weg als hij een JPEG is
   * van hoogstens UITSNEDE_MAX x UITSNEDE_MAX beeldpunten EN hoogstens een tiende van het camerabeeld (dezelfde grens als
   * de meetstand, 400). Versturen alleen als de telefoon ZEGT dat hij op wifi zit; onbekend = niet.
   * verzendPakket() is de ENE poort: wat er niet door mag, valt eruit -- er komt nooit een heel beeld in.
   */
  var UITSNEDE_MAX = 160;
  function veiligeUitsnede(u, beeld) {
    if (!u || !/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(String(u.beeld))) return false;
    var w = +u.w, h = +u.h;
    if (!(w > 0 && h > 0 && w <= UITSNEDE_MAX && h <= UITSNEDE_MAX)) return false;
    return !!(beeld && beeld.w > 0 && beeld.h > 0 && w * h <= beeld.w * beeld.h / 10);
  }
  function magVersturen(verbinding) { return !!(verbinding && verbinding.type === "wifi"); }
  function verzendPakket(uitsneden, verbinding) {
    if (!magVersturen(verbinding)) return [];
    return (uitsneden || []).filter(function (u) { return veiligeUitsnede(u, u && u.camera); })
      .map(function (u) { return { code: String(u.code || ""), onverwacht: !!u.onverwacht, w: u.w, h: u.h, beeld: u.beeld }; });
  }
  /**
   * 441 (stap 44, het deel zonder nieuwe Android-code): EEN GETAL OP EEN BORD, GELEZEN DOOR EEN TEKSTLEZER. Welke
   * tekstlezer (en of die in de app mag) ligt bij De eigenaar; deze regels gelden voor elke lezer. Alleen een getal dat bij
   * dat soort bord GELOOFWAARDIG is telt, met de eenheid die op zo'n bord hoort. De uitkomst heet altijd "gelezen, niet
   * zeker" en is een waarneming: hij maakt de route alleen voorzichtiger (stap 1), nooit ruimer.
   *   C19 hoogte (m), C18 breedte (m), C17 lengte (m), C20 aslast (t), C21 totaalgewicht (t), A1 snelheid (km/u).
   */
  var GETAL_GRENZEN = { C17: [4, 30, "m"], C18: [1.5, 4, "m"], C19: [1.5, 5, "m"], C20: [1, 20, "t"], C21: [1, 60, "t"], A1: [5, 130, "km/u"] };
  function getalOpBord(code, tekst) {
    var g = GETAL_GRENZEN[String(code || "").split("-")[0]];
    if (!g || typeof tekst !== "string") return null;
    var t = tekst.replace(/\s+/g, " ").trim(), m = /(\d{1,3})(?:[.,](\d{1,2}))?\s*(m|t|km\/?u|km\/h)?/i.exec(t);
    if (!m) return null;
    if (/\d{4,}/.test(t)) return null;                              // een jaartal of telefoonnummer: geen bordgetal
    var w = parseFloat(m[1] + (m[2] ? "." + m[2] : ""));
    var eenheid = m[3] ? (/^km/i.test(m[3]) ? "km/u" : m[3].toLowerCase()) : null;
    if (eenheid && eenheid !== g[2]) return null;                    // een andere eenheid dan op zo'n bord hoort
    if (!(w >= g[0] && w <= g[1])) return null;
    if (g[2] === "km/u" && w % 5 !== 0) return null;                // een snelheidsbord staat in stappen van 5
    return { waarde: w, eenheid: g[2], zin: "gelezen, niet zeker" };
  }
  function esc(t) { return String(t === null || t === undefined ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  /** Het meetverslag als een losse HTML-pagina. verslag: wat bewaard is; uitsneden: [{code, afstand, px, band, minuut, beeld}]. */
  function meetVerslagHtml(verslag, uitsneden, alarm) {
    var v = verslag || {}, u = uitsneden || [];
    var rij = function (c) { return "<tr>" + c.map(function (x) { return "<td>" + esc(x) + "</td>"; }).join("") + "</tr>"; };
    var ms = function (x) { return typeof x === "number" ? Math.round(x) + " ms" : "niet gemeten"; };
    var h = ["<!doctype html><html lang=\"nl\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">",
      "<title>Meetverslag Radar-ogen</title><style>body{font:16px/1.4 system-ui,sans-serif;margin:16px;background:#fff;color:#111}",
      "table{border-collapse:collapse;margin:8px 0}td,th{border:1px solid #bbb;padding:4px 8px;text-align:left}",
      ".u{display:inline-block;margin:4px;text-align:center;font-size:12px}.u img{display:block;max-width:160px}</style></head><body>",
      "<h1>Meetverslag Radar-ogen</h1>",
      "<p>Rit van " + esc(v.dag || "onbekende dag") + ". Stand: " + esc(v.stand || "onbekend") + ". Bordenlijst: "
        + (typeof v.bordenlijst === "number" ? esc(v.bordenlijst) + " borden" : "nog niet op deze telefoon (komt met de volgende bouw van het trekkernet)") + ".</p>",
      "<h2>Tijd per beeld</h2><table><tr><th>Na</th><th>Tijd per beeld (middelste van de laatste vijf)</th><th>Beelden</th><th>Rekenpad</th><th>Losse foto</th></tr>"];
    (v.momenten || []).forEach(function (m) { h.push(rij([m.minuut + " min", ms(m.mediaanMs), m.n, m.pad || "onbekend", m.fotoMs === "geen" ? "kan niet op deze telefoon" : ms(m.fotoMs)])); });
    if (!(v.momenten || []).length) h.push("<tr><td colspan=\"5\">Nog geen meting.</td></tr>");
    h.push("</table><h2>Uitsneden van bekende borden (" + u.length + ")</h2>");
    h.push("<p>De bordgrootte is VERWACHT uit de afstand (een bord van 0,6 m), niet gemeten in het beeld.</p><table><tr><th>Band</th><th>Uitsneden</th><th>Verwachte bordbreedte</th></tr>");
    MEET.banden.forEach(function (b) {
      var in_ = u.filter(function (x) { return x.band === b; });
      h.push(rij([b + " m", in_.length, in_.length ? Math.round(mediaan(in_.map(function (x) { return x.px; }))) + " beeldpunten" : "-"]));
    });
    h.push("</table>");
    // 429: de valse alarmen van de herkenner (stap 32)
    var a = alarm || { seconden: 0, onverwacht: 0 }, pu = alarmPerUur(a);
    h.push("<h2>Herkenner: onverwachte borden</h2><table>");
    h.push(rij(["Gekeken (zonder pauzes)", (Math.round(a.seconden / 360) / 10).toString().replace(".", ",") + " uur"]));
    h.push(rij(["Onverwachte borden (geteld als vals alarm)", a.onverwacht]));
    h.push(rij(["Per uur", pu === null ? "-" : (Math.round(pu * 10) / 10).toString().replace(".", ",")]));
    h.push(rij(["Waarschuwing voor onverwachte borden", waarschuwingMag(a) ? "mag aan (onder " + ALARM.maxPerUur + " per uur, na " + ALARM.minUren + " uur)" : "uit (eerst " + ALARM.minUren + " uur meten, en onder " + ALARM.maxPerUur + " per uur)"]));
    h.push("</table>");
    u.forEach(function (x) {
      var src = /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(String(x.beeld)) ? x.beeld : "";
      // 431: een uitsnede van de herkenner draagt de uitslag van het nalezen (of "wacht").
      var bij = x.herkenner ? (x.onverwacht ? "onverwacht" : "verwacht") + " · nalezen: " + (x.nalees ? x.nalees.uitslag : "wacht") : esc(x.afstand) + " m · " + esc(x.px) + " px";
      h.push("<span class=\"u\">" + (src ? "<img alt=\"\" src=\"" + src + "\">" : "") + esc(x.code) + " · " + (x.herkenner ? esc(bij) : bij) + "</span>");
    });
    h.push("</body></html>");
    return h.join("");
  }

  /** Snel of langzaam, voor de statusregel: GPU = snel, CPU = langzamer, anders niets. */
  function padWoord(meting, stand) {
    var p = meting && (stand === "slim" ? meting.slimPad : stand === "licht" ? meting.lichtPad : null);
    return p === "GPU" ? "snel" : p === "CPU" ? "langzaam" : null;
  }

  function cosinus(a, b) {
    var s = 0, na = 0, nb = 0;
    for (var i = 0; i < a.length; i++) { s += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
    return na && nb ? s / Math.sqrt(na * nb) : 0;
  }

  /**
   * Lichte stand: vergelijk de beeldvector met de soorten van de kandidaten (en de achtergrond).
   * beeld: vector; kand: uit kandidaten(); tekstVectoren: {soort: [vectoren]}, achtergrond: [vectoren];
   * vorige: het besluit van het vorige beeld (of null). Twee keer achter elkaar dezelfde winnaar = gezien.
   */
  function lichtBesluit(beeld, kand, tekstVectoren, achtergrond, vorige, opties) {
    opties = opties || {};
    var marge = opties.marge || 0.02, kaartGewicht = opties.kaartGewicht || 0.3;
    var achter = Math.max.apply(null, (achtergrond || []).map(function (v) { return cosinus(beeld, v); }).concat([-1]));
    var rij = kand.slice(0, 5).map(function (k) {
      var soort = k.plek.soort && tekstVectoren[k.plek.soort] ? k.plek.soort : "anders";
      var beeldScore = Math.max.apply(null, (tekstVectoren[soort] || []).map(function (v) { return cosinus(beeld, v); }).concat([-1]));
      return { k: k, beeld: beeldScore, totaal: beeldScore + kaartGewicht * 0.1 * (k.score || 0) };
    }).sort(function (a, b) { return b.totaal - a.totaal; });
    if (!rij.length) return { gezien: null, kandidaat: null, reden: "geen kandidaten" };
    var best = rij[0], tweede = rij[1];
    if (best.beeld <= achter) return { gezien: null, kandidaat: null, reden: "achtergrond wint" };
    // zelfde soort op twee plekken: dan beslist de kaart, mits het beeld de soort ziet
    if (tweede && tweede.k.plek.soort !== best.k.plek.soort && best.totaal - tweede.totaal < marge)
      return { gezien: null, kandidaat: null, reden: "te dicht bij elkaar" };
    var id = best.k.plek.id || best.k.plek.naam;
    if (!vorige || vorige.kandidaat !== id) return { gezien: null, kandidaat: id, reden: "eerst nog een keer zien" };
    return { gezien: best.k, kandidaat: id, reden: "twee keer gezien" };
  }

  /* ---------------- 387: de bordenstand (besluit 3, docs/ontwerp-radar-bordenstand.md) ----------------
   * Alleen in de stand "slim" en alleen als de gebruiker hem zelf aanzet (standaard UIT). De camera-AI
   * LEEST een verbodsbord met onderbord; de CODE controleert (zelfde regel als 367: wat te tellen valt,
   * telt de code). Een gelezen bord is nooit meteen waarheid: het wordt een briefje, de server zet het
   * op de beheerpagina, en pas na goedkeuren gaat het met de hand in tools/trekker/correcties.json.
   */
  var BORD_CODES = ["C1", "C6", "C8", "C9", "C12"];
  var BORD_MIN_ZEKER = 60;
  var BORD_MAX_ONDER = 40;

  function bordVraag() {
    return "Je kijkt door de voorruit van een auto in Nederland. Staat hier een verbodsbord " + BORD_CODES.join(", ") +
      " met een onderbord? Geef de code en de letterlijke tekst van het onderbord. " +
      "Let NIET op mensen of kentekens. Antwoord alleen met JSON: " +
      "{\"bord\":\"C12\" of \"geen\",\"onder\":\"tekst van het onderbord of leeg\",\"zeker\":0-100}";
  }

  /** De onderbordtekst: kleine letters, alleen a-z 0-9 . , - en spatie, hoogstens 40 tekens. */
  function schoonOnder(s) {
    if (typeof s !== "string") return "";
    var t = s.normalize ? s.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : s;
    t = t.toLowerCase().replace(/[^a-z0-9.,\- ]+/g, " ").replace(/\s+/g, " ").trim();
    return t.slice(0, BORD_MAX_ONDER).trim();
  }

  /** De code uit de vaste lijst, of null. "c 12", "C-12" en "c12" worden C12; "C13" niet. */
  function schoonBordCode(c) {
    var t = String(c === null || c === undefined ? "" : c).toUpperCase().replace(/[\s\-.]/g, "");
    return BORD_CODES.indexOf(t) >= 0 ? t : null;
  }

  /** Lees het antwoord over een bord. null = niets dat weg mag (geen bord, onbekende code, te onzeker). */
  function leesBordAntwoord(tekst, minZeker) {
    minZeker = minZeker === undefined ? BORD_MIN_ZEKER : minZeker;
    if (!tekst || typeof tekst !== "string") return null;
    var m = tekst.match(/\{[\s\S]*?\}/);
    if (!m) return null;
    var j;
    try { j = JSON.parse(m[0]); } catch (e) { return null; }
    var code = schoonBordCode(j.bord);
    var zeker = Math.max(0, Math.min(100, Math.round(Number(j.zeker) || 0)));
    if (!code || zeker < minZeker) return null;
    return { code: code, onder: schoonOnder(j.onder), zeker: zeker };
  }

  /** Het briefje: alleen tekst. Geen foto, geen toestel, geen tijd op de minuut, de plek op ~100 m. */
  function maakBordBriefje(b, positie, richting, tijd) {
    return {
      v: 1, bord: true, app: "radar", code: b.code, onder: schoonOnder(b.onder),
      lat: Math.round(positie.lat * 1e3) / 1e3, lon: Math.round(positie.lon * 1e3) / 1e3,
      richting: typeof richting === "number" && !isNaN(richting) ? Math.round(richting / 15) * 15 % 360 : null,
      zeker: Math.round(b.zeker),
      uur: new Date(Math.floor((tijd || Date.now()) / 3600000) * 3600000).toISOString().slice(0, 13)
    };
  }

  /** Hetzelfde bord (code + tekst) binnen 200 m en 10 minuten maar een keer. */
  function maakBordGeheugen(opties) {
    opties = opties || {};
    var straal = opties.straalM || 200, rust = opties.rustMs || 10 * 60 * 1000, lijst = [];
    return {
      mag: function (b, positie, nu) {
        lijst = lijst.filter(function (x) { return nu - x.t < rust; });
        return !lijst.some(function (x) { return x.code === b.code && x.onder === schoonOnder(b.onder) && afstand(x.p, positie) < straal; });
      },
      zeg: function (b, positie, nu) { lijst.push({ code: b.code, onder: schoonOnder(b.onder), p: { lat: positie.lat, lon: positie.lon }, t: nu }); }
    };
  }

  // ---------- 409: HET KIJKVENSTER (De eigenaar, 12 oktober) ----------
  // "Waarom zie je geen camerabeeld, hoe weet je dan dat hij de borden leest?" Bij stilstand mag je
  // het beeld zien; tijdens het rijden nooit. En de regel zegt EERLIJK wat er gebeurt: leest deze
  // telefoon nu borden of niet. Stilstand = een BEKENDE snelheid van hoogstens 1,5 m/s (zoals typen,
  // 97/405). Onbekend telt als rijden: liever geen beeld dan beeld onderweg.
  var KIJK_STIL = 1.5;
  var KIJK_TEKST = {
    nl: { leestNiet: "Ik lees nu nog geen borden.", niets: "Nog niets gezien.", laatst: "Laatst gezien: bord {0}, {1} geleden.",
      sec: "{0} seconden", min: "{0} minuten", een: "Vandaag 1 bord gezien.", veel: "Vandaag {0} borden gezien." },
    de: { leestNiet: "Ich lese noch keine Schilder.", niets: "Noch nichts gesehen.", laatst: "Zuletzt gesehen: Schild {0}, vor {1}.",
      sec: "{0} Sekunden", min: "{0} Minuten", een: "Heute 1 Schild gesehen.", veel: "Heute {0} Schilder gesehen." },
    en: { leestNiet: "I am not reading road signs yet.", niets: "Nothing seen yet.", laatst: "Last seen: sign {0}, {1} ago.",
      sec: "{0} seconds", min: "{0} minutes", een: "Today 1 sign seen.", veel: "Today {0} signs seen." }
  };
  function vul(s) { var a = arguments; return String(s).replace(/\{(\d)\}/g, function (_, i) { return a[+i + 1]; }); }
  function stilStaan(v) { return typeof v === "number" && isFinite(v) && v >= 0 && v <= KIJK_STIL; }
  /** {leest, laatst: {naam, t} | null, vandaag: n, nu} -> {regel, teller}. Leest hij niet, dan geen teller. */
  function kijkStatus(o, taal) {
    var T = KIJK_TEKST[taal] || KIJK_TEKST.nl;
    o = o || {};
    if (!o.leest) return { regel: T.leestNiet, teller: "" };
    var n = Math.max(0, o.vandaag | 0), teller = n === 1 ? T.een : vul(T.veel, n);
    if (!o.laatst || !o.laatst.naam) return { regel: T.niets, teller: teller };
    var s = Math.max(0, Math.round(((o.nu || Date.now()) - o.laatst.t) / 1000));
    return { regel: vul(T.laatst, o.laatst.naam, s < 120 ? vul(T.sec, s) : vul(T.min, Math.floor(s / 60))), teller: teller };
  }

  return {
    afstand: afstand, peiling: peiling, hoekVerschil: hoekVerschil, rdNaarWgs84: rdNaarWgs84,
    kiesRichting: kiesRichting, kijkkegel: kijkkegel, kandidaten: kandidaten, kantVan: kantVan,
    bouwVraag: bouwVraag, leesAntwoord: leesAntwoord, maakZin: maakZin, maakVerteller: maakVerteller, kiesDichtbij: kiesDichtbij,
    STANDEN: STANDEN, SOORTEN: SOORTEN, hitte: hitte, volgendeKijk: volgendeKijk,
    maakBriefje: maakBriefje, maakVoorstel: maakVoorstel, voegSamen: voegSamen,
    LICHT_ZINNEN: LICHT_ZINNEN, ACHTERGROND_ZINNEN: ACHTERGROND_ZINNEN, kiesStand: kiesStand, GRENS_MS: GRENS_MS, controleerPad: controleerPad, padWoord: padWoord, RICHT: RICHT, richtStand: richtStand, MEET: MEET, meetMomentNu: meetMomentNu, mediaan: mediaan, bordInBeeld: bordInBeeld, bordenInZicht: bordenInZicht, stempelVoor: stempelVoor, stempel: stempel, GETAL_GRENZEN: GETAL_GRENZEN, getalOpBord: getalOpBord, UITSNEDE_MAX: UITSNEDE_MAX, veiligeUitsnede: veiligeUitsnede, magVersturen: magVersturen, verzendPakket: verzendPakket, ALARM: ALARM, alarmBij: alarmBij, alarmPerUur: alarmPerUur, waarschuwingMag: waarschuwingMag, STEMPEL_MS: STEMPEL_MS, STEMPEL_MAX: STEMPEL_MAX, meetVerslagHtml: meetVerslagHtml, cosinus: cosinus, lichtBesluit: lichtBesluit,
    BORD_CODES: BORD_CODES, BORD_MIN_ZEKER: BORD_MIN_ZEKER, bordVraag: bordVraag, schoonOnder: schoonOnder,
    schoonBordCode: schoonBordCode, leesBordAntwoord: leesBordAntwoord, maakBordBriefje: maakBordBriefje, maakBordGeheugen: maakBordGeheugen,
    KIJK_STIL: KIJK_STIL, KIJK_TEKST: KIJK_TEKST, stilStaan: stilStaan, kijkStatus: kijkStatus
  };
});
