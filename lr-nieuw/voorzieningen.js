// Luisterroute (proef): soorten plekken voor een tussenstop (678/606). Rekent alleen: geen netwerk, geen opslag, geen klok. De lijst zelf staat in
// voorzieningen.json (OpenStreetMap, ODbL), gemaakt door tools/luisterroute-nieuw/voorzieningen.js. Je plek gaat dus nergens heen.
(function (root) {
  'use strict';
  // `zeg` = woorden waarmee je ernaar kunt zoeken of vragen
  var SOORTEN = [
    { id: 'eten', naam: 'Eten en drinken', geen: 'Ik ken hier geen plek om te eten of te drinken.', zeg: ['eten', 'drinken', 'restaurant', 'cafe', 'café', 'koffie', 'snackbar', 'ijs', 'food', 'coffee', 'essen', 'kaffee'] },
    { id: 'toilet', naam: 'Toilet', geen: 'Ik ken hier geen toilet in de buurt.', zeg: ['toilet', 'wc', 'plassen', 'toilette', 'klo', 'restroom'] },
    { id: 'supermarkt', naam: 'Supermarkt', geen: 'Ik ken hier geen supermarkt in de buurt.', zeg: ['supermarkt', 'boodschappen', 'supermarket', 'winkel'] },
    { id: 'tanken', naam: 'Tanken', geen: 'Ik ken hier geen tankstation in de buurt.', zeg: ['tanken', 'tankstation', 'benzine', 'pomp', 'benzinepomp', 'tankstelle', 'petrol', 'petrol station', 'gas station'] },
    { id: 'laden', naam: 'Opladen', geen: 'Ik ken hier geen laadpaal in de buurt.', zeg: ['laden', 'opladen', 'laadpaal', 'charging', 'aufladen', 'ladestation'] },
    { id: 'water', naam: 'Drinkwater', geen: 'Ik ken hier geen plek met drinkwater.', zeg: ['water', 'drinkwater', 'tappunt', 'trinkwasser', 'drinking water'] },
    { id: 'fietsmaker', naam: 'Fietsenmaker', geen: 'Ik ken hier geen fietsenmaker in de buurt.', zeg: ['fietsenmaker', 'fietsmaker', 'fietswinkel', 'lekke band', 'fahrradladen', 'bike shop'] },
    { id: 'pomp', naam: 'Fietspomp', geen: 'Ik ken hier geen fietspomp in de buurt.', zeg: ['fietspomp', 'pomp', 'luftpumpe', 'bike pump'] },
    { id: 'speeltuin', naam: 'Speeltuin', geen: 'Ik ken hier geen speeltuin in de buurt.', zeg: ['speeltuin', 'spelen', 'spielplatz', 'playground'] },
    { id: 'apotheek', naam: 'Apotheek', geen: 'Ik ken hier geen apotheek in de buurt.', zeg: ['apotheek', 'apotheke', 'pharmacy'] },
    { id: 'aed', naam: 'AED', geen: 'Ik ken hier geen AED in de buurt.', zeg: ['aed', 'defibrillator'] },
    { id: 'kringloop', naam: 'Kringloop', geen: 'Ik ken hier geen kringloopwinkel in de buurt.', zeg: ['kringloop', 'kringloopwinkel', 'second hand', 'gebrauchtwaren'] },
    { id: 'visstek', naam: 'Visplek', geen: 'Ik ken hier geen visplek in de buurt.', zeg: ['visplek', 'visstek', 'vissen', 'angeln', 'fishing'] }
  ];
  // Wat bij welk voertuig hoort, het handigste eerst. Hoe ver we kijken (hemelsbreed, vanaf waar je bent).
  var BIJ = { wandelen: ['toilet', 'eten', 'water', 'supermarkt', 'speeltuin', 'apotheek', 'aed', 'kringloop', 'visstek'],
    fietsen: ['toilet', 'eten', 'fietsmaker', 'pomp', 'water', 'supermarkt', 'speeltuin', 'apotheek', 'aed', 'kringloop', 'visstek'],
    auto: ['tanken', 'laden', 'toilet', 'eten', 'supermarkt', 'speeltuin', 'apotheek', 'aed', 'kringloop', 'visstek'] };
  var KIJK_M = { wandelen: 3500, fietsen: 10000, auto: 30000 }, PROEF = 6, TOON = 3, VER_WEEG = 0.25;   // vier minuten verder doorrijden telt even zwaar als een minuut omrijden
  function een(id) { return SOORTEN.filter(function (s) { return s.id === id; })[0] || null; }
  function voor(vervoer) { return (BIJ[vervoer] || []).map(een); }
  // "toilet" of "ik zoek een wc" -> de soort; een adres of plaatsnaam ("Waterstraat", "Laden 3") blijft een adres
  function soortVan(tekst, vervoer) {
    var t = String(tekst || '').toLowerCase().replace(/[.,!?]/g, '').replace(/\s+/g, ' ').trim().replace(/^(ik zoek|ik wil|zoek|waar is|is er|dichtstbijzijnde|naar)\s+/, '').replace(/^(een|de|het|naar)\s+/, '').trim();
    return voor(vervoer).filter(function (s) { return s.naam.toLowerCase() === t || s.zeg.indexOf(t) >= 0; })[0] || null;
  }
  // Hoe ver ligt een punt van de lijn die nog komt, en hoe ver is dat punt van de lijn? Plat gerekend: over een paar kilometer klopt dat.
  function bijLijn(p, lijn) {
    var kx = 111320 * Math.cos(p.lat * Math.PI / 180), ky = 110574, best = { ver: Infinity, op: 0 }, op = 0;
    if (lijn.length === 1) return { ver: Math.hypot((lijn[0].lon - p.lon) * kx, (lijn[0].lat - p.lat) * ky), op: 0 };
    for (var i = 1; i < lijn.length; i++) {
      var ax = (lijn[i - 1].lon - p.lon) * kx, ay = (lijn[i - 1].lat - p.lat) * ky, dx = (lijn[i].lon - lijn[i - 1].lon) * kx, dy = (lijn[i].lat - lijn[i - 1].lat) * ky, l2 = dx * dx + dy * dy;
      var t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0, d = Math.hypot(ax + dx * t, ay + dy * t), l = Math.sqrt(l2);
      if (d < best.ver) best = { ver: d, op: op + l * t };
      op += l;
    }
    return best;
  }
  // De plekken die het meest voor de hand liggen: weinig om, en niet te ver vooruit. De app rekent daarna per plek de echte weg uit.
  function kies(data, soort, hier, lijn, vervoer) {
    var rij = (data && data.soorten && data.soorten[soort]) || [], ver = KIJK_M[vervoer] || 0, weg = [{ lat: hier.lat, lon: hier.lon }].concat(lijn || []), kx = 111320 * Math.cos(hier.lat * Math.PI / 180), uit = [];
    rij.forEach(function (q) {
      var p = { lat: q[1] / 1e5, lon: q[0] / 1e5, naam: q[2] || '', klanten: q[3] === 'k' };
      if (Math.hypot((p.lon - hier.lon) * kx, (p.lat - hier.lat) * 110574) > ver) return;
      var b = bijLijn(p, weg); p.gok = 2.6 * b.ver + VER_WEEG * b.op; uit.push(p);
    });
    return uit.sort(function (a, b) { return a.gok - b.gok; }).slice(0, PROEF);
  }
  // Na het uitrekenen: `omMin` = hoeveel minuten om, `stopMin` = over hoeveel minuten je er bent. Weinig om is fijn, maar een toilet om de hoek gaat voor een
  // toilet over acht kilometer.
  function top(lijst) {
    return lijst.slice().sort(function (a, b) { return (a.omMin + VER_WEEG * a.stopMin) - (b.omMin + VER_WEEG * b.stopMin); }).slice(0, TOON);
  }
  // 678/607: welke vaste flitspalen en trajectcontroles staan er langs deze lijn, en op welke meter? Een paal telt binnen 35 meter van de lijn (welke kant hij
  // op kijkt weten we niet: dan zeggen we hem); een traject alleen als je het in zijn eigen richting inrijdt.
  var PAAL_M = 35, ZEG_S = 15, ZEG_MIN_M = 350, ZEG_MAX_M = 800, TE_LAAT_M = 60;
  function flitsers(data, lijn) {
    var f = data && data.flits, uit = [];
    if (!f || !lijn || lijn.length < 2) return uit;
    function op(x, y) { return bijLijn({ lat: y / 1e5, lon: x / 1e5 }, lijn); }
    (f.palen || []).forEach(function (p) { var b = op(p[0], p[1]); if (b.ver <= PAAL_M) uit.push({ m: b.op, max: p[2], soort: 'paal' }); });
    (f.traject || []).forEach(function (t) { var a = op(t[0], t[1]), b = op(t[2], t[3]); if (a.ver <= PAAL_M && b.ver <= PAAL_M && b.op > a.op) uit.push({ m: a.op, max: t[4], soort: 'traject' }); });
    uit.sort(function (a, b) { return a.m - b.m; });
    // twee palen vlak bij elkaar (elke rijrichting een) zijn een melding
    uit = uit.filter(function (x, i) { return !i || x.m - uit[i - 1].m > 200 || x.soort !== uit[i - 1].soort; });
    uit.forEach(function (x, i) { x.nr = i; });
    return uit;
  }
  // Wat moet er nu gezegd worden? Vijftien tellen ervoor (nooit korter dan 350 meter, nooit verder dan 800). Te dichtbij: dan is het te laat.
  function flitsNu(lijst, voortgang, ms, gehad) {
    var ver = Math.min(ZEG_MAX_M, Math.max(ZEG_MIN_M, ZEG_S * (ms || 0)));
    return (lijst || []).filter(function (x) { var d = x.m - voortgang; return !gehad[x.nr] && d <= ver && d > TE_LAAT_M; })[0] || null;
  }
  function flitsZin(x, voortgang) {
    var d = Math.round((x.m - voortgang) / 50) * 50;
    return (x.soort === 'traject' ? 'Over ' + d + ' meter begint een trajectcontrole.' : 'Over ' + d + ' meter staat een vaste flitspaal.') + (x.max ? ' Je mag daar ' + x.max + '.' : '');
  }
  var api = { flitsers: flitsers, flitsNu: flitsNu, flitsZin: flitsZin, ZEG_MIN_M: ZEG_MIN_M, TE_LAAT_M: TE_LAAT_M, SOORTEN: SOORTEN, BIJ: BIJ, KIJK_M: KIJK_M, PROEF: PROEF, TOON: TOON, een: een, voor: voor, soortVan: soortVan, bijLijn: bijLijn, kies: kies, top: top };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LRVoorziening = api;
})(typeof window !== 'undefined' ? window : this);
