// Stormhaven, de wereld van tegels (678/166). Pure functies, geen DOM, geen klok, geen toeval.
//
// De kaart is een raster van losse tegels (sleutel "x,y" -> soort). Je begint klein: een stuk kade met water ervoor. Elke stap op de route
// ROLT een nieuw stuk kaart uit (kade, havenhoofd, rietkant, diep water, steiger, open water); de kaart wordt daardoor groter dan het scherm
// en de camera volgt de visser. Een nieuw stuk kaart erbij = een regel in STUKKEN; een nieuw soort tegel = een regel in SOORTEN.
// Regel: een stuk dat uitrolt overschrijft NOOIT een tegel die er al ligt (wat je hebt, blijft zoals het is).
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.StormWereld = maak();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TEGEL = 40;   // pixels per tegel in de wereld (de camera schaalt niet: een tegel is altijd goed te raken)
  var SOORTEN = {
    water:  { naam: 'Water',        land: false, kleur: '#1c6a94' },
    diep:   { naam: 'Diep water',   land: false, kleur: '#155577' },
    open:   { naam: 'Open water',   land: false, kleur: '#11476a' },
    kade:   { naam: 'Kade',         land: true,  kleur: '#8a8f93' },
    straat: { naam: 'Straat',       land: true,  kleur: '#a89f8c' },
    steen:  { naam: 'Havenhoofd',   land: true,  kleur: '#9a9488' },
    riet:   { naam: 'Riet',         land: true,  kleur: '#2f6b2a' },
    hout:   { naam: 'Steiger',      land: true,  kleur: '#7b5a3a' },
    // 678/167: de Waddenzee en de Noordzee
    geul:     { naam: 'Diepe geul',  land: false, kleur: '#164f63' },
    wadzee:   { naam: 'Waddenzee',   land: false, kleur: '#2a7286' },
    wadplaat: { naam: 'Wadplaat',    land: true,  kleur: '#c8b78a' },
    noordzee: { naam: 'Noordzee',    land: false, kleur: '#123e5c' },
    diepzee:  { naam: 'Diepe zee',   land: false, kleur: '#0d3049' },
    licht:    { naam: 'Lichtbaken',  land: true,  kleur: '#d9d2c3' },
    oceaan:   { naam: 'Diepe Noordzee', land: false, kleur: '#0a2538' },   // 678/169
  };
  // Een rechthoek tegels van een soort
  function blok(x0, y0, x1, y1, soort) { var r = []; for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) r.push([x, y, soort]); return r; }
  // De stukken, per stap van de route (kant.js ROUTE). Volgorde binnen een stuk telt: wat eerst komt, ligt er (zie de regel bovenaan).
  var STUKKEN = {
    start:     [].concat(blok(0, 8, 7, 8, 'kade'), blok(0, 9, 7, 9, 'straat'), blok(0, 5, 7, 7, 'water')),
    hengel2:   [].concat(blok(9, 5, 9, 7, 'steen'), blok(8, 8, 10, 8, 'kade'), blok(8, 9, 10, 9, 'straat'), blok(8, 5, 10, 7, 'water')),
    steun:     [].concat(blok(-4, 4, -3, 7, 'riet'), blok(-4, 8, -1, 8, 'riet'), blok(-4, 9, -1, 9, 'straat'), blok(-2, 4, -1, 7, 'water')),
    verwerpen: [].concat(blok(-4, 1, 10, 3, 'diep'), blok(-1, 4, 10, 4, 'diep'), blok(-4, 4, -3, 4, 'riet')),
    visser:    [].concat(blok(13, 5, 13, 7, 'hout'), blok(11, 8, 15, 8, 'kade'), blok(11, 9, 15, 9, 'straat'), blok(11, 1, 15, 7, 'water')),
    jol:       [].concat(blok(-4, -5, 15, 0, 'open'), blok(16, -5, 19, 9, 'open')),
    // 678/167: de uitbouw van de jol. Eerst wat er moet liggen, dan het water eromheen (de eerste wint).
    motor:     [].concat(blok(20, -5, 25, 9, 'geul')),
    ruim:      [].concat(blok(27, 3, 30, 6, 'wadplaat'), blok(26, -5, 31, 9, 'wadzee')),
    hengels:   [].concat(blok(-4, -11, 31, -6, 'noordzee')),
    sonar:     [].concat(blok(-4, -17, 31, -12, 'diepzee')),
    lamp:      [].concat(blok(32, 4, 32, 4, 'licht'), blok(32, -5, 35, 9, 'wadzee')),
    // 678/169: de grotere boten varen steeds verder weg
    botter:    [].concat(blok(-14, -5, -5, 9, 'open')),
    kwak:      [].concat(blok(36, -5, 41, 9, 'wadzee')),
    garnalenkotter: [].concat(blok(-4, -23, 35, -18, 'noordzee')),
    eurokotter: [].concat(blok(36, -23, 45, -6, 'noordzee')),
    boomkor:   [].concat(blok(-4, -29, 45, -24, 'diepzee')),
    trawler:   [].concat(blok(-14, -35, 45, -30, 'diepzee')),
    vrouwe:    [].concat(blok(-14, -41, 45, -36, 'oceaan')),
  };
  // Waar elke plek ligt: de dobber (op water) en waar je staat (op land, of in de jol)
  var PLEKKEN = {
    kade:       { dobber: [3, 6],  staan: [3, 8] },
    havenhoofd: { dobber: [10, 5], staan: [9, 5] },
    rietkant:   { dobber: [-2, 5], staan: [-3, 5] },
    diep:       { dobber: [4, 2],  staan: [4, 8] },     // verder werpen vanaf de kade
    steiger:    { dobber: [12, 4], staan: [13, 5] },
    open:       { dobber: [9, -3], staan: [8, -2], boot: true },
    geul:       { dobber: [23, 0], staan: [22, 1], boot: true },
    wad:        { dobber: [28, 2], staan: [27, 1], boot: true },
    kust:       { dobber: [10, -9], staan: [11, -8], boot: true },
    open2:      { dobber: [5, -3], staan: [6, -2], boot: true },
    trog:       { dobber: [14, -15], staan: [15, -14], boot: true },
    nacht:      { dobber: [34, 6], staan: [33, 7], boot: true },
    // 678/169: waar de grote boten vissen (net = dobber, boot = staan); `schip` = een boot met bemanning, niet de jol van de speler
    zuiderzee:  { dobber: [-10, 0], staan: [-9, 1], boot: true, schip: true },
    wadgeul:    { dobber: [38, 2], staan: [39, 3], boot: true, schip: true },
    kustbank:   { dobber: [5, -21], staan: [6, -20], boot: true, schip: true },
    buitengrond:{ dobber: [40, -15], staan: [41, -14], boot: true, schip: true },
    platvisgrond:{ dobber: [20, -27], staan: [21, -26], boot: true, schip: true },
    doggersbank:{ dobber: [0, -33], staan: [1, -32], boot: true, schip: true },
    diepzeegrond:{ dobber: [15, -39], staan: [16, -38], boot: true, schip: true },
  };
  var KRAAM = [6, 9];          // de kraam staat op de straat achter de kade
  var BEGIN = [3, 8];          // daar staat de visser bij de start

  function sleutel(x, y) { return x + ',' + y; }
  function nieuw() { var w = { tegels: {}, stukken: [] }; rolUit(w, 'start'); return w; }
  // Een stuk uitrollen. Geeft de nieuwe tegels terug (voor een animatie), of [] als het er al lag.
  function rolUit(w, stuk) {
    if (!STUKKEN[stuk] || w.stukken.indexOf(stuk) >= 0) return [];
    var nieuwe = [];
    STUKKEN[stuk].forEach(function (t) { var k = sleutel(t[0], t[1]); if (!w.tegels[k]) { w.tegels[k] = t[2]; nieuwe.push(t); } });
    w.stukken.push(stuk);
    return nieuwe;
  }
  // De wereld bij een stand van de route: alle stukken tot en met deze stap (zo is een bewaarde stand altijd te herbouwen)
  function voorRoute(routeIds) { var w = nieuw(); routeIds.forEach(function (id) { rolUit(w, id); }); return w; }
  function soort(w, x, y) { return w.tegels[sleutel(x, y)] || null; }
  function grenzen(w) {
    var g = null;
    Object.keys(w.tegels).forEach(function (k) {
      var d = k.split(','), x = +d[0], y = +d[1];
      if (!g) g = { x0: x, y0: y, x1: x, y1: y };
      g.x0 = Math.min(g.x0, x); g.y0 = Math.min(g.y0, y); g.x1 = Math.max(g.x1, x); g.y1 = Math.max(g.y1, y);
    });
    return { x: g.x0 * TEGEL, y: g.y0 * TEGEL, w: (g.x1 - g.x0 + 1) * TEGEL, h: (g.y1 - g.y0 + 1) * TEGEL };
  }
  // Het midden van een tegel in wereldpixels
  function px(t) { return [(t[0] + 0.5) * TEGEL, (t[1] + 0.5) * TEGEL]; }
  // De camera: de linkerbovenhoek van wat je ziet. Volgt het doel (de visser) in het midden, maar nooit voorbij de rand van de kaart;
  // is de kaart kleiner dan het scherm, dan staat hij in het midden.
  function camera(w, doel, schermB, schermH) {
    var g = grenzen(w);
    function as(d, s, begin, lengte) { return lengte <= s ? begin - (s - lengte) / 2 : Math.max(begin, Math.min(begin + lengte - s, d - s / 2)); }
    return [as(doel[0], schermB, g.x, g.w), as(doel[1], schermH, g.y, g.h)];
  }
  // Mag de visser hier lopen? (land; de jol is een boot en hoort bij zijn plek)
  function begaanbaar(w, x, y) { var s = soort(w, x, y); return !!s && SOORTEN[s].land; }
  return { TEGEL: TEGEL, SOORTEN: SOORTEN, STUKKEN: STUKKEN, PLEKKEN: PLEKKEN, KRAAM: KRAAM, BEGIN: BEGIN,
    nieuw: nieuw, rolUit: rolUit, voorRoute: voorRoute, soort: soort, grenzen: grenzen, px: px, camera: camera, begaanbaar: begaanbaar };
});
