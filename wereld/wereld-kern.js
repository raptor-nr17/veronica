// Vrouwezand (678/185): de open wereld rond Stavoren. EEN wereld waarin alles samenkomt: lopen, varen, vissen, schatkisten
// (Havenschat als puzzel in de kist), een eigen vloot die vanzelf vist (het idee van Havenbaas), en stormen die de dijk raken
// (het idee van Stormhaven). Pure functies: geen DOM, geen klok, geen toeval. De wereld wordt uit een vast zaad gemaakt, dus is
// hij op elk toestel en bij elke start precies hetzelfde. De pagina geeft de verstreken tijd mee (stap) en tekent.
//
// Eerlijk spelen: reclame ALLEEN als de speler er zelf om vraagt (678/193: een filmpje voor munten, nooit ongevraagd), niets te koop
// met echt geld, geen tijdsdruk: een storm neemt nooit iets af (hij maakt
// alleen de vloot trager tot je de dijk herstelt), en wie weg was krijgt hoogstens acht uur aan opbrengst, zonder straf.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.WereldKern = maak();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var B = 160, H = 120, ZAAD = 1876;
  var T = { DIEP: 0, ONDIEP: 1, ZAND: 2, GRAS: 3, BOS: 4, AKKER: 5, WEG: 6, KADE: 7, HUIS: 8, DIJK: 9 };
  var LOOP = [0, 0, 1, 1, 1, 1, 1, 1, 0, 1];   // per tegelsoort: kun je erop lopen
  var VAAR = [1, 1, 0, 0, 0, 0, 0, 0, 0, 0];   // en erop varen
  var VIS = {
    spiering: { naam: 'Spiering', waarde: 1 }, baars: { naam: 'Baars', waarde: 2 },
    snoekbaars: { naam: 'Snoekbaars', waarde: 4 }, paling: { naam: 'Paling', waarde: 7 },
  };
  var VISSOORTEN = ['spiering', 'baars', 'snoekbaars', 'paling'];
  // Wat er op de werf te koop is. Elk ding heeft niveaus; de prijs staat vooraf op het scherm.
  var WERF = {
    net: { naam: 'Groter net', uitleg: 'Meer vis per worp.', waarden: [2, 3, 4, 6, 8], prijzen: [60, 180, 500, 1400] },
    ruim: { naam: 'Groter ruim', uitleg: 'Meer vis mee in je jol.', waarden: [10, 20, 35, 60, 100], prijzen: [80, 220, 600, 1600] },
    motor: { naam: 'Buitenboordmotor', uitleg: 'Je jol vaart sneller.', waarden: [4.5, 5.5, 6.5, 7.5], prijzen: [100, 300, 900] },
    koelhuis: { naam: 'Koelhuis', uitleg: 'Je vloot kan meer bewaren in de haven.', waarden: [200, 500, 1200, 3000, 8000], prijzen: [150, 400, 1100, 3000] },
  };
  // 678/187: HET BEDRIJF. Je begint met een hengel aan de kade. Meer hengels koop je erbij; een visser die je aanneemt vist met een vrije
  // hengel voor jou (jij houdt er zelf een vast). Daarna boten: elke boot heeft eigen plekken, en per boot koop je hengels en personeel.
  // Een hengel zonder visser vangt niets, en een visser zonder hengel ook niet: wat telt is het kleinste van de twee.
  var WAL = { hengelMax: 4, hengelPrijzen: [25, 80, 200], visserPrijzen: [40, 110, 260], perS: 0.12 };
  var BOOT = {
    sloep: { naam: 'Sloep', plekken: 2, prijs: 150, factor: 1 },
    kotter: { naam: 'Kotter', plekken: 4, prijs: 600, factor: 1.4 },
    trawler: { naam: 'Trawler', plekken: 6, prijs: 1800, factor: 2 },
  };
  // 678/191 (eigenaar, 4 dec: "bij ieder dingetje moet je een vakje zien waar je een arbeider kan plaatsen; ik koop een visser maar die doet
  // niks"). DE KETEN: vangen (kade en boten) -> brengen (de drager) -> verkopen (de verkoper op de afslag). De visser ving wel, maar zijn
  // vangst lag onzichtbaar in het koelhuis tot je hem ophaalde. Nu ligt de vangst in een krat aan de kade (s.kas), brengt een drager hem naar
  // de afslag (s.markt) en maakt een verkoper er munten van -- elk met een eigen vakje op de plek zelf, en een eigen niveau. Zonder drager
  // of verkoper doe je dat stuk zelf (ophalen bij de havenmeester). De traagste plek bepaalt hoeveel je verdient.
  var WERK = {
    drager: { naam: 'Drager', prijs: 30, perS: [0.5, 1, 2, 4, 8, 16, 32], prijzen: [90, 250, 700, 1900, 5000, 13000] },
    verkoper: { naam: 'Verkoper', prijs: 45, perS: [0.5, 1, 2, 4, 8, 16, 32], prijzen: [90, 250, 700, 1900, 5000, 13000] },
    timmerman: { naam: 'Timmerman', prijs: 250, bonus: 0.25 },
    // 678/193 (eigenaar, 4 dec: "alle taken in de game moeten gemanaged kunnen worden"): ook wat tot nu toe alleen handwerk was krijgt een
    // vakje. De hulpvisser vist met JOUW eerste hengel, de schipper vist met je jol, de dijkwerker herstelt de dijk na een storm en de
    // schatzoeker opent (langzaam, met een ster) de kisten die je al gezien hebt. De kist met de ring blijft van jou: dat is het verhaal.
    eigen: { naam: 'Hulpvisser', prijs: 50 },
    schipper: { naam: 'Schipper', prijs: 120, perS: 0.05 },
    dijkwerker: { naam: 'Dijkwerker', prijs: 150, elkeS: 20 },
    schatzoeker: { naam: 'Schatzoeker', prijs: 400, elkeS: 120 },
  };
  var EXTRA_WERK = ['eigen', 'schipper', 'dijkwerker', 'schatzoeker'];
  // 678/193: de beloonde reclame. De speler KIEST er zelf voor (een knop), en krijgt dan munten: vijftig, of twee minuten opbrengst van
  // zijn keten als dat meer is. Daarna even niet (speltijd, geen klok). De kern toont niets: hij beloont alleen als de pagina zegt dat
  // het filmpje helemaal gekeken is.
  var RECLAME = { munten: 50, wachtS: 45, ketenS: 120 };
  var BOOTSOORTEN = ['sloep', 'kotter', 'trawler'], BOOT_MAX = 8, BOOT_PER_S = 0.15;
  var WEG_MAX_S = 8 * 3600;       // wie weg was krijgt hoogstens acht uur
  var PLEK_MAX = 8, PLEK_HERSTEL_S = 6;
  var STORM_DUUR = 40, STORM_TUSSEN = 900;
  var LOOP_SNEL = 4, BOS_REM = 0.7;

  // ---- ruis (vast zaad, alleen rekenen) ----
  function hash(x, y, z) {
    var h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function ruis(x, y, z) {
    var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    var u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    var a = hash(xi, yi, z), b = hash(xi + 1, yi, z), c = hash(xi, yi + 1, z), d = hash(xi + 1, yi + 1, z);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, z) { var t = 0, a = 0.5, f = 1; for (var i = 0; i < 4; i++) { t += a * ruis(x * f, y * f, z + i * 17); f *= 2; a *= 0.5; } return t / 0.9375; }

  // ---- de vaste geografie ----
  function kust(y) { return 70 + (fbm(0.5, y / 20, ZAAD) - 0.5) * 16 - 9 * Math.exp(-Math.pow((y - 60) / 16, 2)); }
  var DORP_Y = 60, DORP_X = Math.round(kust(DORP_Y));
  var EILANDEN = [
    { id: 'noord', naam: 'Het Noordereiland', x: 32, y: 22, r: 9, bos: true },
    { id: 'zuid', naam: 'Het Zuidereiland', x: 30, y: 98, r: 6.5, bos: true },
    { id: 'klein', naam: 'Het Meeuweneiland', x: 14, y: 60, r: 3.5 },
    { id: 'vrouwezand', naam: 'Het Vrouwezand', x: DORP_X - 17, y: DORP_Y + 3, r: 2.6, zand: true },
  ];
  var MEER = { x: 128, y: 32, r: 7 };   // een binnenmeer (de Morra), met riet: alleen om te zien
  // Hoogte boven het water: positief = land. Gebruikt voor de tegels EN voor het zachte tekenen van de kust.
  function hoogteKust(x, y) { return (x - kust(y)) / 4 + (fbm(x / 9, y / 9, ZAAD + 1) - 0.5) * 1.2; }
  function hoogteEiland(x, y) {
    var h = -9, e;
    for (var i = 0; i < EILANDEN.length; i++) {
      e = EILANDEN[i];
      var d = Math.sqrt((x - e.x) * (x - e.x) + (y - e.y) * (y - e.y));
      var hi = (e.r - d) / 2.5 + (fbm(x / 5, y / 5, ZAAD + 9 + i) - 0.5) * 0.9;
      if (hi > h) h = hi;
    }
    return h;
  }
  function hoogte(x, y) {
    var h = Math.max(hoogteKust(x, y), hoogteEiland(x, y));
    var dm = Math.sqrt((x - MEER.x) * (x - MEER.x) + (y - MEER.y) * (y - MEER.y));
    var hm = (dm - MEER.r) / 2.2 + (fbm(x / 4, y / 4, ZAAD + 21) - 0.5) * 0.8;
    if (hm < h) h = hm;
    return h;
  }
  function bosWaarde(x, y) { return fbm(x / 7, y / 7, ZAAD + 3); }
  function akkerWaarde(x, y) { return fbm(x / 15, y / 15, ZAAD + 4); }

  var wereldCache = null;
  function wereld() {
    if (wereldCache) return wereldCache;
    var tegels = new Uint8Array(B * H), dorp = new Uint8Array(B * H), gebouwId = new Int16Array(B * H).fill(-1);
    var i, x, y;
    function zet(x, y, t) { if (x >= 0 && y >= 0 && x < B && y < H) tegels[y * B + x] = t; }
    function zand(x, y) { var e = EILANDEN[3], dx = x + 0.5 - e.x, dy = y + 0.5 - e.y; return dx * dx + dy * dy < e.r * e.r; }
    for (y = 0; y < H; y++) for (x = 0; x < B; x++) {
      var cx = x + 0.5, cy = y + 0.5, h = hoogte(cx, cy), t;
      if (h < -1.2) t = T.DIEP;
      else if (h < 0) t = T.ONDIEP;
      else if (h < 0.45) t = T.ZAND;
      else {
        var hk = hoogteKust(cx, cy), he = hoogteEiland(cx, cy);
        if (hk >= he && hk < 1.15 && x < 100) t = T.DIJK;
        else if (bosWaarde(cx, cy) > 0.6) t = T.BOS;
        else if (hk >= he && akkerWaarde(cx, cy) > 0.56) t = T.AKKER;
        else t = T.GRAS;
      }
      if (zand(x, y) && t !== T.DIEP) t = T.ZAND;
      tegels[y * B + x] = t;
    }
    // ---- het dorp Stavoren ----
    var VX = DORP_X, VY = DORP_Y, gebouwen = [];
    for (y = VY - 11; y <= VY + 11; y++) for (x = VX - 6; x <= VX + 21; x++) {
      var rx = x - VX, ry = y - VY;
      if (rx >= 0) { dorp[y * B + x] = 1; zet(x, y, T.GRAS); }
    }
    for (y = VY - 2; y <= VY + 2; y++) for (x = VX - 8; x <= VX + 9; x++) { zet(x, y, T.ONDIEP); dorp[y * B + x] = 1; }   // de haven
    for (x = VX - 5; x <= VX + 10; x++) { zet(x, VY - 3, T.KADE); zet(x, VY + 3, T.KADE); dorp[(VY - 3) * B + x] = 1; dorp[(VY + 3) * B + x] = 1; }
    for (y = VY - 2; y <= VY + 2; y++) zet(VX + 10, y, T.KADE);
    for (x = VX - 10; x < VX - 5; x++) for (y = VY - 4; y <= VY + 4; y++) if (tegels[y * B + x] !== T.DIEP) { zet(x, y, T.ONDIEP); }
    for (x = VX; x <= VX + 21; x++) { zet(x, VY - 4, T.WEG); zet(x, VY + 4, T.WEG); }
    for (y = VY - 11; y <= VY + 11; y++) { zet(VX + 12, y, T.WEG); zet(VX + 21, y, T.WEG); }
    for (x = VX + 11; x < B; x++) zet(x, VY, T.WEG);                     // de weg het land in
    for (y = 2; y < H - 2; y++) if (tegels[y * B + VX + 30] !== T.ONDIEP && tegels[y * B + VX + 30] !== T.DIEP) zet(VX + 30, y, T.WEG);   // en een noord-zuidweg
    function gebouw(soort, x0, y0, w, h, naam) {
      var id = gebouwen.length; gebouwen.push({ id: id, soort: soort, x: x0, y: y0, w: w, h: h, naam: naam || null });
      for (var yy = y0; yy < y0 + h; yy++) for (var xx = x0; xx < x0 + w; xx++) { zet(xx, yy, T.HUIS); gebouwId[yy * B + xx] = id; }
      return id;
    }
    gebouw('afslag', VX + 3, VY + 5, 4, 2, 'De afslag');
    gebouw('werf', VX + 8, VY + 5, 3, 2, 'De werf');
    gebouw('havenmeester', VX + 3, VY - 6, 3, 2, 'De havenmeester');
    gebouw('kerk', VX + 14, VY - 10, 3, 4, 'De kerk');
    [[0, 5], [13, 5], [16, 5], [0, -6], [7, -6], [13, -6], [16, -6], [0, 8], [3, 8], [7, 8], [13, 8], [16, 8], [0, -9], [3, -9], [7, -9],
      [17, -10], [10, 8], [10, -9]].forEach(function (p) {
      var ok = true;
      for (var yy = 0; yy < 2; yy++) for (var xx = 0; xx < 2; xx++) if (tegels[(VY + p[1] + yy) * B + VX + p[0] + xx] !== T.GRAS) ok = false;
      if (ok) gebouw('huis', VX + p[0], VY + p[1], 2, 2);
    });
    // de vuurtoren op het noorderhavenhoofd, en de molen tussen de akkers
    var toren = gebouw('vuurtoren', VX - 5, VY - 3, 1, 1, 'De vuurtoren');
    var molenX = VX + 34, molenY = VY - 18;
    for (y = molenY - 2; y <= molenY + 2; y++) for (x = molenX - 2; x <= molenX + 2; x++) zet(x, y, T.GRAS);
    var molen = gebouw('molen', molenX, molenY, 1, 1, 'De molen');
    // het baken midden op het Noordereiland
    var ne = EILANDEN[0];
    for (y = ne.y - 1; y <= ne.y + 1; y++) for (x = ne.x - 1; x <= ne.x + 1; x++) zet(x, y, T.GRAS);
    var baken = gebouw('baken', ne.x, ne.y, 1, 1, 'Het baken');

    // ---- plekken waar je iets doet ----
    var POI = [
      { id: 'havenmeester', naam: 'De havenmeester', x: VX + 4, y: VY - 4, gebouw: 2 },
      { id: 'afslag', naam: 'De afslag', x: VX + 5, y: VY + 4, gebouw: 0 },
      { id: 'werf', naam: 'De werf', x: VX + 9, y: VY + 4, gebouw: 1 },
      { id: 'beeld', naam: 'Het Vrouwtje', x: VX + 1, y: VY - 3 },
      { id: 'vuurtoren', naam: 'De vuurtoren', x: VX - 4, y: VY - 3, gebouw: toren },
      { id: 'molen', naam: 'De molen', x: molenX, y: molenY + 1, gebouw: molen },
      { id: 'eiland', naam: 'Het baken op het Noordereiland', x: ne.x, y: ne.y + 1, gebouw: baken },
    ];
    var start = { x: VX + 2 + 0.5, y: VY + 4 + 0.5 }, bootStart = { x: VX + 2 + 0.5, y: VY + 2 + 0.5 }, havenMond = { x: VX - 9 + 0.5, y: VY + 0.5 };

    // ---- bereikbaarheid: het meer (vanaf de haven) en het land (lopend vanaf de kade of vanaf het meer) ----
    function lb(x, y) { return x >= 0 && y >= 0 && x < B && y < H && LOOP[tegels[y * B + x]] === 1; }
    function vb(x, y) { return x >= 0 && y >= 0 && x < B && y < H && VAAR[tegels[y * B + x]] === 1; }
    var meer = new Uint8Array(B * H), land = new Uint8Array(B * H), afstand = new Int32Array(B * H).fill(-1);
    function vul(mask, sx, sy, mag) {
      var rij = [sy * B + sx]; mask[sy * B + sx] = 1;
      for (var k = 0; k < rij.length; k++) {
        var p = rij[k], px = p % B, py = (p - px) / B;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          var nx = px + d[0], ny = py + d[1];
          if (mag(nx, ny) && !mask[ny * B + nx]) { mask[ny * B + nx] = 1; rij.push(ny * B + nx); }
        });
      }
    }
    vul(meer, Math.floor(havenMond.x), Math.floor(havenMond.y), vb);
    var zaden = [Math.floor(start.y) * B + Math.floor(start.x)];
    for (i = 0; i < B * H; i++) if (meer[i]) {
      var mx = i % B, my = (i - mx) / B;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { if (lb(mx + d[0], my + d[1])) zaden.push((my + d[1]) * B + mx + d[0]); });
    }
    zaden.forEach(function (p) { if (!land[p]) vul(land, p % B, (p - p % B) / B, lb); });
    // afstand vanaf de start (lopen + varen), voor de volgorde van de schatkisten
    (function () {
      var s0 = Math.floor(start.y) * B + Math.floor(start.x), rij = [s0]; afstand[s0] = 0;
      for (var k = 0; k < rij.length; k++) {
        var p = rij[k], px = p % B, py = (p - px) / B;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          var nx = px + d[0], ny = py + d[1], q = ny * B + nx;
          if (nx < 0 || ny < 0 || nx >= B || ny >= H || afstand[q] >= 0) return;
          if (!land[q] && !meer[q]) return;
          afstand[q] = afstand[p] + 1; rij.push(q);
        });
      }
    })();

    // ---- schatkisten: twintig, verspreid, elk met een puzzel uit Havenschat ----
    function eilandVan(x, y) {
      for (var k = 0; k < EILANDEN.length; k++) { var e = EILANDEN[k]; if ((x - e.x) * (x - e.x) + (y - e.y) * (y - e.y) < (e.r + 2) * (e.r + 2)) return e.id; }
      return null;
    }
    var kisten = [], bezet = [];
    function ver(x, y, lijst, min) { for (var k = 0; k < lijst.length; k++) if (Math.abs(lijst[k].x - x) + Math.abs(lijst[k].y - y) < min) return false; return true; }
    function vrijeTegel(x, y) {
      if (!land[y * B + x] || dorp[y * B + x]) return false;
      var t = tegels[y * B + x]; if (t === T.WEG || t === T.DIJK) return false;
      for (var k = 0; k < POI.length; k++) if (Math.abs(POI[k].x - x) + Math.abs(POI[k].y - y) < 3) return false;
      return true;
    }
    // de ring van het Vrouwtje ligt op het Vrouwezand
    var vz = EILANDEN[3];
    var ringPlek = null;
    for (y = Math.floor(vz.y) - 3; y <= vz.y + 3 && !ringPlek; y++) for (x = Math.floor(vz.x) - 3; x <= vz.x + 3; x++) if (land[y * B + x] && tegels[y * B + x] === T.ZAND) { ringPlek = { x: x, y: y }; break; }
    var kandidaten = [];
    for (i = 0; i < B * H; i++) { x = i % B; y = (i - x) / B; if (vrijeTegel(x, y)) kandidaten.push({ x: x, y: y, h: hash(x, y, ZAAD + 33), e: eilandVan(x, y) }); }
    kandidaten.sort(function (a, b) { return a.h - b.h; });
    var eisen = { noord: 2, zuid: 1, klein: 1 }, gekozen = [];
    kandidaten.forEach(function (k) {
      if (k.e && eisen[k.e] && ver(k.x, k.y, gekozen, 5) && (!ringPlek || ver(k.x, k.y, [ringPlek], 4))) { eisen[k.e]--; gekozen.push(k); }
    });
    kandidaten.forEach(function (k) {
      if (gekozen.length >= 19 || k.e || k.x < DORP_X - 2) return;
      if (afstand[k.y * B + k.x] < 6) return;
      if (ver(k.x, k.y, gekozen, 12)) gekozen.push(k);
    });
    gekozen.sort(function (a, b) { return afstand[a.y * B + a.x] - afstand[b.y * B + b.x]; });
    gekozen.forEach(function (k, n) { kisten.push({ id: 'k' + (n + 1), x: k.x, y: k.y, level: n, ring: false, eiland: k.e }); });
    if (ringPlek) kisten.push({ id: 'ring', x: ringPlek.x, y: ringPlek.y, level: 19, ring: true, eiland: 'vrouwezand' });

    // ---- visplekken op het meer ----
    var plekken = [];
    var water = [];
    for (i = 0; i < B * H; i++) if (meer[i] && !dorp[i]) { x = i % B; y = (i - x) / B; water.push({ x: x, y: y, h: hash(x, y, ZAAD + 55) }); }
    water.sort(function (a, b) { return a.h - b.h; });
    water.forEach(function (w) {
      if (plekken.length >= 12) return;
      var dm = Math.abs(w.x - havenMond.x) + Math.abs(w.y - havenMond.y);
      if (dm < 7 || w.x < 2 || w.y < 2 || w.x > B - 3 || w.y > H - 3) return;
      if (!ver(w.x, w.y, plekken, 13)) return;
      var soort = dm < 22 ? (plekken.length % 2 ? 'spiering' : 'baars') : dm < 45 ? 'snoekbaars' : 'paling';
      plekken.push({ id: 'p' + (plekken.length + 1), x: w.x, y: w.y, soort: soort });
    });
    // de kotters varen in een rechte lijn heen en weer: alleen plekken met open water ertussen
    function vrijWater(a, b) {
      var n = Math.ceil(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) * 2);
      for (var k = 0; k <= n; k++) { var px = Math.floor(a.x + (b.x + 0.5 - a.x) * k / n), py = Math.floor(a.y + (b.y + 0.5 - a.y) * k / n); if (!vb(px, py)) return false; }
      return true;
    }
    var kotterPlekken = plekken.filter(function (p) { return vrijWater(havenMond, p); });
    if (!kotterPlekken.length) kotterPlekken = [{ x: Math.floor(havenMond.x) - 6, y: Math.floor(havenMond.y) }];

    // ---- plekken in de dijk die bij een storm kunnen bezwijken ----
    var bressen = [], dijk = [];
    for (i = 0; i < B * H; i++) if (tegels[i] === T.DIJK && land[i]) { x = i % B; y = (i - x) / B; dijk.push({ x: x, y: y, h: hash(x, y, ZAAD + 77) }); }
    dijk.sort(function (a, b) { return a.h - b.h; });
    dijk.forEach(function (d) { if (bressen.length < 8 && ver(d.x, d.y, bressen, 9) && Math.abs(d.y - DORP_Y) > 12) bressen.push({ id: 'b' + (bressen.length + 1), x: d.x, y: d.y }); });

    wereldCache = {
      B: B, H: H, T: T, tegels: tegels, dorp: dorp, gebouwId: gebouwId, gebouwen: gebouwen, pois: POI, kisten: kisten, plekken: plekken,
      kotterPlekken: kotterPlekken, bressen: bressen, eilanden: EILANDEN, meerMask: meer, landMask: land, start: start, bootStart: bootStart,
      havenMond: havenMond, dorpX: DORP_X, dorpY: DORP_Y, binnenmeer: MEER,
    };
    return wereldCache;
  }

  function tegel(w, x, y) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= B || y >= H) return T.DIEP; return w.tegels[y * B + x]; }
  function kanLopen(w, x, y) { x = Math.floor(x); y = Math.floor(y); return x >= 0 && y >= 0 && x < B && y < H && LOOP[w.tegels[y * B + x]] === 1; }
  function kanVaren(w, x, y) { x = Math.floor(x); y = Math.floor(y); return x >= 0 && y >= 0 && x < B && y < H && w.meerMask[y * B + x] === 1; }

  // ---- de opdrachten: een verhaal over het Vrouwtje van Stavoren ----
  var OPDRACHTEN = [
    { id: 'havenmeester', titel: 'Ga naar de havenmeester', tekst: 'Je bent net in Stavoren. De havenmeester heeft een hengel voor je.',
      klaar: function (s) { return !!s.bezocht.havenmeester; }, plek: function (w) { return poi(w, 'havenmeester'); }, beloning: 10 },
    { id: 'hengel', titel: 'Vang drie vissen', tekst: 'Ga aan het water staan en gooi je hengel uit. Wacht op beet en haal op.',
      klaar: function (s) { return s.tellers.gevangen >= 3; }, plek: function (w) { return steigers(w)[0]; }, beloning: 0 },
    { id: 'afslag', titel: 'Verkoop je vis', tekst: 'Breng je vis naar de afslag. Daar krijg je munten.',
      klaar: function (s) { return s.tellers.verkocht >= 3; }, plek: function (w) { return poi(w, 'afslag'); }, beloning: 15 },
    { id: 'visser', titel: 'Zet een visser aan de kade', tekst: 'Loop naar het lege vakje aan de kade. Zet er een arbeider in.',
      klaar: function (s) { return s.wal.vissers >= 1; }, plek: function (w) { return werkplekPos(w, 'kade-1'); }, beloning: 10 },
    { id: 'drager', titel: 'Zet een drager neer', tekst: 'De drager brengt de vis naar de afslag.',
      klaar: function (s) { return s.werk.drager >= 1; }, plek: function (w) { return werkplekPos(w, 'drager'); }, beloning: 0 },
    { id: 'verkoper', titel: 'Zet een verkoper neer', tekst: 'De verkoper maakt er munten van. Vanzelf.',
      klaar: function (s) { return s.werk.verkoper >= 1; }, plek: function (w) { return werkplekPos(w, 'verkoper'); }, beloning: 20 },
    { id: 'jol', titel: 'Stap in je jol', tekst: 'Je jol ligt in de haven. Loop erheen en stap in.',
      klaar: function (s) { return !!s.tellers.instappen; }, plek: function (w, s) { return s.boot; }, beloning: 0 },
    { id: 'vangst', titel: 'Vis met je net', tekst: 'Vaar naar de kringen in het water en gooi je net uit. Vang er vijf.',
      klaar: function (s) { return s.tellers.net >= 5; }, plek: function (w, s) { return dichtsteBij(s, w.plekken); }, beloning: 10 },
    { id: 'boot', titel: 'Koop een boot', tekst: 'Op de werf koop je een boot. Die vist vanzelf, ook als je weg bent.',
      klaar: function (s) { return s.boten.length >= 1; }, plek: function (w) { return poi(w, 'werf'); }, beloning: 0 },
    { id: 'bemanning', titel: 'Meer hengels op je boot', tekst: 'Koop op de werf een hengel en een visser erbij voor je boot.',
      klaar: function (s) { return s.boten.some(function (b) { return bemand(b) >= 2; }); }, plek: function (w) { return poi(w, 'werf'); }, beloning: 20 },
    { id: 'beeld', titel: 'Groet het Vrouwtje', tekst: 'Op de noordkade staat het beeld van het Vrouwtje van Stavoren. Ga eens kijken: zij kijkt uit over het Vrouwezand.',
      klaar: function (s) { return !!s.bezocht.beeld; }, plek: function (w) { return poi(w, 'beeld'); }, beloning: 15 },
    { id: 'kist', titel: 'Open je eerste schatkist', tekst: 'Overal rond Stavoren liggen kisten van vroeger. Elke kist heeft een slot: los de puzzel op en hij gaat open.',
      klaar: function (s) { return aantal(s.kisten) >= 1; }, plek: function (w, s) { return volgendeKist(w, s); }, beloning: 0 },
    { id: 'vuurtoren', titel: 'Klim op de vuurtoren', tekst: 'Loop over het noorderhavenhoofd naar de vuurtoren. Van boven zie je het hele meer.',
      klaar: function (s) { return !!s.bezocht.vuurtoren; }, plek: function (w) { return poi(w, 'vuurtoren'); }, beloning: 25 },
    { id: 'eiland', titel: 'Vaar naar het Noordereiland', tekst: 'Vanaf de vuurtoren zag je in het noorden een eiland met een baken. Vaar erheen en leg aan.',
      klaar: function (s) { return !!s.bezocht.eiland; }, plek: function (w) { return poi(w, 'eiland'); }, beloning: 40 },
    { id: 'dijk', titel: 'Herstel de dijk', tekst: 'Er komt een storm aan. Daarna lekt de dijk: zoek de plek waar het water erdoor komt en herstel hem.',
      klaar: function (s) { return s.tellers.hersteld >= 1; }, plek: function (w, s) { var b = openBres(w, s); return b || poi(w, 'havenmeester'); }, beloning: 30 },
    { id: 'molen', titel: 'Bezoek de molen', tekst: 'De molenaar weet waar de oude kisten liggen. Loop de weg het land in naar de molen tussen de akkers.',
      klaar: function (s) { return !!s.bezocht.molen; }, plek: function (w) { return poi(w, 'molen'); }, beloning: 30 },
    { id: 'schatten', titel: 'Vind vijf schatten', tekst: 'De molenaar heeft je verteld waar de kisten liggen. Open er in totaal vijf.',
      klaar: function (s) { return aantal(s.kisten) >= 5; }, plek: function (w, s) { return volgendeKist(w, s); }, beloning: 60 },
    { id: 'ring', titel: 'De ring van het Vrouwtje', tekst: 'Lang geleden gooide het rijke Vrouwtje van Stavoren haar ring in zee. Er groeide een zandbank voor de haven: het Vrouwezand. Daar ligt een kist. Vaar erheen.',
      klaar: function (s) { return !!s.kisten.ring; }, plek: function (w) { return kist(w, 'ring'); }, beloning: 150 },
    { id: 'alles', titel: 'Alle schatten van Stavoren', tekst: 'Je hebt de ring gevonden. Er liggen nog meer kisten rond het meer en op de eilanden. Vind ze allemaal.',
      klaar: function (s, w) { return aantal(s.kisten) >= w.kisten.length; }, plek: function (w, s) { return volgendeKist(w, s); }, beloning: 300 },
  ];
  function aantal(o) { return Object.keys(o).length; }
  function poi(w, id) { for (var i = 0; i < w.pois.length; i++) if (w.pois[i].id === id) return w.pois[i]; return null; }
  function kist(w, id) { for (var i = 0; i < w.kisten.length; i++) if (w.kisten[i].id === id) return w.kisten[i]; return null; }
  function dichtsteBij(s, lijst) {
    var best = null, bd = 1e9;
    lijst.forEach(function (p) { var d = Math.abs(p.x + 0.5 - s.speler.x) + Math.abs(p.y + 0.5 - s.speler.y); if (d < bd) { bd = d; best = p; } });
    return best;
  }
  function volgendeKist(w, s) {
    var dicht = w.kisten.filter(function (k) { return !s.kisten[k.id] && !k.ring; });
    if (!dicht.length) dicht = w.kisten.filter(function (k) { return !s.kisten[k.id]; });
    return dicht.length ? dicht[0] : null;
  }
  function openBres(w, s) { for (var i = 0; i < w.bressen.length; i++) if (s.bressen[w.bressen[i].id]) return w.bressen[i]; return null; }

  // ---- de stand ----
  function nieuw(w) {
    w = w || wereld();
    var s = {
      versie: 1, tijd: 0, speler: { x: w.start.x, y: w.start.y, richting: 0, inBoot: false, loopt: 0 }, boot: { x: w.bootStart.x, y: w.bootStart.y, richting: Math.PI },
      munten: 0, ruim: { spiering: 0, baars: 0, snoekbaars: 0, paling: 0 }, niveau: { net: 0, ruim: 0, motor: 0, koelhuis: 0 }, wal: { hengels: 1, vissers: 0 }, boten: [], kas: 0,
      werk: { drager: 0, verkoper: 0, timmerman: 0, eigen: 0, schipper: 0, dijkwerker: 0, schatzoeker: 0 }, markt: 0, rest: 0,
      werkKlok: { dijk: 0, schat: 0 }, reclame: { n: 0, vanaf: 0 },
      kisten: {}, bressen: {}, opdracht: 0, bezocht: {}, tellers: { gevangen: 0, verkocht: 0, instappen: 0, hersteld: 0, verdiend: 0, worpen: 0, net: 0, keten: 0 },
      voorraad: w.plekken.map(function () { return PLEK_MAX; }), herstelKlok: w.plekken.map(function () { return 0; }),
      stormen: 0, volgendeStorm: null, stormTot: null, gezien: new Uint8Array(B * H), meldingen: [],
    };
    ontdek(w, s, s.speler.x, s.speler.y, 7);
    return s;
  }
  function ontdek(w, s, x, y, r) {
    var x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(B - 1, Math.floor(x + r)), y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(H - 1, Math.floor(y + r));
    for (var yy = y0; yy <= y1; yy++) for (var xx = x0; xx <= x1; xx++) if ((xx + 0.5 - x) * (xx + 0.5 - x) + (yy + 0.5 - y) * (yy + 0.5 - y) <= r * r) s.gezien[yy * B + xx] = 1;
  }
  function ontdekt(s) { var n = 0; for (var i = 0; i < s.gezien.length; i++) n += s.gezien[i]; return n / s.gezien.length; }
  function meld(s, tekst, soort) { s.meldingen.push({ tekst: tekst, soort: soort || 'info' }); if (s.meldingen.length > 20) s.meldingen.shift(); }

  function waarde(w, s, k) { return WERF[k].waarden[Math.min(s.niveau[k], WERF[k].waarden.length - 1)]; }
  function netGrootte(w, s) { return waarde(w, s, 'net'); }
  function ruimMax(w, s) { return waarde(w, s, 'ruim'); }
  function kasMax(w, s) { return waarde(w, s, 'koelhuis'); }
  function inRuim(s) { var n = 0; VISSOORTEN.forEach(function (k) { n += s.ruim[k]; }); return n; }
  function ruimWaarde(s) { var n = 0; VISSOORTEN.forEach(function (k) { n += s.ruim[k] * VIS[k].waarde; }); return n; }
  function snelheid(w, s) {
    if (s.speler.inBoot) return waarde(w, s, 'motor');
    return LOOP_SNEL * (tegel(w, s.speler.x, s.speler.y) === T.BOS ? BOS_REM : 1);
  }
  function openBressen(s) { return Object.keys(s.bressen).length; }
  function bemand(b) { return Math.min(b.hengels, b.personeel); }
  function bootPerS(b) { return bemand(b) * BOOT_PER_S * BOOT[b.soort].factor; }
  function walBemand(s) { return Math.min(s.wal.vissers, s.wal.hengels - 1); }   // een hengel houd je zelf vast
  function walPerS(s) { return walBemand(s) * WAL.perS; }
  function eigenPerS(s) { return (s.werk.eigen ? WAL.perS : 0) + (s.werk.schipper ? WERK.schipper.perS * waarde(null, s, 'net') : 0); }   // 678/193: je eigen hengel en je jol
  function kaalPerS(s) { var n = 0; s.boten.forEach(function (b) { n += bootPerS(b); }); return walPerS(s) + eigenPerS(s) + n * (s.werk.timmerman ? 1 + WERK.timmerman.bonus : 1); }
  // ---- 678/191: de werkplekken (vakjes) ----
  function werkplekkenVast(w) {   // waar de vakjes liggen: vast uit de kaart, een keer uitgerekend
    if (w.werkplek) return w.werkplek;
    var st = steigers(w), bezet = st.map(function (q) { return { x: q.x, y: q.y }; });
    function vrij(x, y, min) {
      if (!kanLopen(w, x, y)) return false; var t = tegel(w, x + 0.5, y + 0.5); if (t === T.HUIS) return false;
      for (var i = 0; i < w.pois.length; i++) if (afstand2(w.pois[i], x + 0.5, y + 0.5) < 2.2) return false;
      for (var k = 0; k < w.kisten.length; k++) if (afstand2(w.kisten[k], x + 0.5, y + 0.5) < 2) return false;
      if (Math.abs(x + 0.5 - w.bootStart.x) + Math.abs(y + 0.5 - w.bootStart.y) < 3) return false;
      return bezet.every(function (b) { return Math.abs(b.x - x) + Math.abs(b.y - y) >= (min || 2); });
    }
    function bij(px, py) {   // de dichtste vrije tegel rond een punt
      for (var r = 2; r <= 9; r++) { var beste = null, bd = 1e9;
        for (var y = py - r; y <= py + r; y++) for (var x = px - r; x <= px + r; x++) {
          if (Math.max(Math.abs(x - px), Math.abs(y - py)) !== r || !vrij(x, y)) continue;
          var d = Math.abs(x - px) + Math.abs(y - py) + Math.abs(x - st[0].x) * 0.01 + Math.abs(y - st[0].y) * 0.011; if (d < bd) { bd = d; beste = { x: x, y: y }; } }
        if (beste) { bezet.push(beste); return beste; } }
      var nood = { x: px, y: py }; bezet.push(nood); return nood;
    }
    var af = poi(w, 'afslag'), wf = poi(w, 'werf'), uit = { kade: st.slice(1) };
    uit.verkoper = bij(af.x, af.y); uit.drager = bij(Math.round((af.x + st[0].x) / 2), Math.round((af.y + st[0].y) / 2)); uit.timmerman = bij(wf.x, wf.y);
    // een ligplaats per boot: kade met water ernaast, weg van de vakjes hierboven
    var sx = st[0].x, sy = st[0].y, lijst = [];
    for (var y = sy - 24; y <= sy + 24; y++) for (var x = sx - 24; x <= sx + 24; x++) {
      if (tegel(w, x + 0.5, y + 0.5) !== T.KADE || !vrij(x, y, 2)) continue;
      if (![[0, -1], [0, 1], [-1, 0], [1, 0]].some(function (q) { return isWaterTegel(w, x + q[0], y + q[1]); })) continue;
      lijst.push({ x: x, y: y, a: Math.abs(x - sx) + Math.abs(y - sy) });
    }
    lijst.sort(function (a, b) { return a.a - b.a || a.y - b.y || a.x - b.x; });
    uit.boten = [];
    lijst.forEach(function (q) { if (uit.boten.length < BOOT_MAX && vrij(q.x, q.y, 2)) { uit.boten.push({ x: q.x, y: q.y }); bezet.push(q); } });
    // 678/193: de vier nieuwe vakjes komen NA de oude, zodat geen bestaand vakje van plek verandert
    var hm = poi(w, 'havenmeester'), bl = poi(w, 'beeld');
    uit.eigen = bij(st[0].x, st[0].y); uit.schipper = bij(Math.floor(w.bootStart.x), Math.floor(w.bootStart.y));
    uit.dijkwerker = bij(hm.x, hm.y); uit.schatzoeker = bij(bl.x, bl.y);
    w.werkplek = uit; return uit;
  }
  function kostKade(s, k) {   // wat het kost om vakje k aan de kade te vullen (hengel erbij als die er nog niet is), of null
    if (s.wal.vissers !== k - 1 || k > WAL.hengelMax - 1) return null;
    var pv = WAL.visserPrijzen[s.wal.vissers]; if (pv === undefined) return null;
    if (s.wal.hengels > k) return pv;
    var ph = WAL.hengelPrijzen[s.wal.hengels - 1]; return ph === undefined ? null : ph + pv;
  }
  function kostBoot(s, i) {   // de volgende arbeider op boot i (met zijn hengel als die er nog niet is), of null als de boot vol is
    var b = s.boten[i]; if (!b) return null; var d = BOOT[b.soort];
    if (b.personeel < b.hengels) return prijsBootDeel(s, i, 'personeel');
    if (b.hengels >= d.plekken) return null;
    return Math.round(50 * b.hengels * d.factor) + Math.round(70 * b.personeel * d.factor);
  }
  function werkplekken(w, s) {
    var v = werkplekkenVast(w), uit = [];
    v.kade.forEach(function (q, n) { var k = n + 1; uit.push({ id: 'kade-' + k, soort: 'kade', naam: 'Visser', x: q.x, y: q.y, vakken: 1, bezet: s.wal.vissers >= k && s.wal.hengels > k ? 1 : 0, prijs: kostKade(s, k), beter: null, niveau: 0 }); });
    ['drager', 'verkoper'].forEach(function (k) { var n = s.werk[k];
      uit.push({ id: k, soort: k, naam: WERK[k].naam, x: v[k].x, y: v[k].y, vakken: 1, bezet: n ? 1 : 0, prijs: n ? null : WERK[k].prijs, niveau: n, beter: n && WERK[k].prijzen[n - 1] !== undefined ? WERK[k].prijzen[n - 1] : null, perS: n ? WERK[k].perS[n - 1] : 0 }); });
    uit.push({ id: 'timmerman', soort: 'timmerman', naam: WERK.timmerman.naam, x: v.timmerman.x, y: v.timmerman.y, vakken: 1, bezet: s.werk.timmerman ? 1 : 0, prijs: s.werk.timmerman ? null : WERK.timmerman.prijs, beter: null, niveau: 0 });
    s.boten.forEach(function (b, i) { var q = v.boten[i]; if (!q) return;
      uit.push({ id: 'boot-' + i, soort: 'boot', naam: BOOT[b.soort].naam, x: q.x, y: q.y, vakken: BOOT[b.soort].plekken, bezet: bemand(b), prijs: kostBoot(s, i), beter: null, niveau: 0, boot: i }); });
    EXTRA_WERK.forEach(function (k) { uit.push({ id: k, soort: k, naam: WERK[k].naam, x: v[k].x, y: v[k].y, vakken: 1, bezet: s.werk[k] ? 1 : 0, prijs: s.werk[k] ? null : WERK[k].prijs, beter: null, niveau: 0 }); });
    return uit;
  }
  function werkplek(w, s, id) { var l = werkplekken(w, s); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function werkplekPos(w, id) {
    var v = werkplekkenVast(w), m = /^kade-(\d)$/.exec(id);
    if (m) return v.kade[+m[1] - 1] || steigers(w)[0];
    return v[id] || null;
  }
  function plaats(w, s, id) {   // een arbeider in een leeg vakje: betalen en hij werkt
    var p = werkplek(w, s, id); if (!p || p.prijs === null || s.munten < p.prijs) return false;
    if (p.soort === 'kade') { var k = +id.slice(5); if (s.wal.hengels <= k) s.wal.hengels++; s.wal.vissers++; }
    else if (p.soort === 'boot') { var b = s.boten[p.boot]; if (b.personeel < b.hengels) b.personeel++; else { b.hengels++; b.personeel = b.hengels; } }
    else s.werk[id] = 1;
    s.munten -= p.prijs; controleer(w, s); return true;
  }
  function verbeter(w, s, id) {   // de drager of de verkoper een niveau sneller
    var p = werkplek(w, s, id); if (!p || p.beter === null || s.munten < p.beter) return false;
    s.munten -= p.beter; s.werk[id]++; controleer(w, s); return true;
  }
  function ketenPerS(w, s) {   // wat de keten per seconde oplevert, en welke plek de traagste is
    var v = vlootPerS(w, s), d = s.werk.drager ? WERK.drager.perS[s.werk.drager - 1] : 0, k = s.werk.verkoper ? WERK.verkoper.perS[s.werk.verkoper - 1] : 0;
    var m = Math.min(v, d, k);
    return { vangen: v, brengen: d, verkopen: k, perS: m, traagste: v <= 0 ? 'vangen' : d <= m ? 'drager' : k <= m ? 'verkoper' : 'vangen' };
  }
  function keten(w, s, dt) {
    var max = kasMax(w, s), m, g;
    s.kas = Math.min(max, s.kas + vlootPerS(w, s) * dt);
    if (s.werk.drager) { m = Math.max(0, Math.min(s.kas, WERK.drager.perS[s.werk.drager - 1] * dt, max - s.markt)); s.kas -= m; s.markt += m; }
    if (s.werk.verkoper) {
      m = Math.min(s.markt, WERK.verkoper.perS[s.werk.verkoper - 1] * dt); s.markt -= m; s.rest += m; g = Math.floor(s.rest);
      if (g > 0) { s.rest -= g; s.munten += g; s.tellers.verdiend += g; s.tellers.keten += g; }
    }
  }
  // 678/193: de dijkwerker en de schatzoeker doen hun werk op speltijd. Geen toeval: de eerste open bres, de eerste geziene kist.
  function managers(w, s, dt) {
    var b, k, i;
    if (s.werk.dijkwerker && openBressen(s)) {
      s.werkKlok.dijk += dt;
      if (s.werkKlok.dijk >= WERK.dijkwerker.elkeS) { s.werkKlok.dijk = 0; b = openBres(w, s); if (b) { delete s.bressen[b.id]; s.tellers.hersteld++; meld(s, 'De dijkwerker heeft de dijk hersteld.', 'info'); controleer(w, s); } }
    } else s.werkKlok.dijk = 0;
    if (s.werk.schatzoeker) {
      k = null; for (i = 0; i < w.kisten.length; i++) { var q = w.kisten[i]; if (!q.ring && !s.kisten[q.id] && s.gezien[q.y * B + q.x]) { k = q; break; } }
      if (k) {
        s.werkKlok.schat += dt;
        if (s.werkKlok.schat >= WERK.schatzoeker.elkeS) { s.werkKlok.schat = 0; var m = kistBeloning(k, 1); s.kisten[k.id] = 1; s.munten += m; s.tellers.verdiend += m; meld(s, 'De schatzoeker vond een kist: +' + m, 'opdracht'); controleer(w, s); }
      } else s.werkKlok.schat = 0;
    }
  }
  function reclameBeloning(w, s) { return Math.max(RECLAME.munten, Math.round(ketenPerS(w, s).perS * RECLAME.ketenS)); }
  function reclameKan(s) { return s.tijd >= s.reclame.vanaf; }
  function reclameBeloon(w, s) {   // alleen aanroepen als het filmpje helemaal gekeken is
    if (!reclameKan(s)) return 0;
    var m = reclameBeloning(w, s); s.munten += m; s.tellers.verdiend += m; s.reclame.n++; s.reclame.vanaf = s.tijd + RECLAME.wachtS;
    controleer(w, s); return m;
  }
  // 678/193 (eigenaar: "alle taken en plekken moet je op de plek zelf kunnen aantikken, dan komt er een pop-up op het punt omhoog met
  // opties"). De kern zegt WAT je kunt aantikken en WELKE opties daar horen; je hoeft er niet te staan.
  var TIK_POIS = ['havenmeester', 'afslag', 'werf'];
  function doelen(w, s) {
    var uit = werkplekken(w, s).map(function (p) { return { id: p.id, soort: 'werkplek', naam: p.naam, x: p.x + 0.5, y: p.y + 0.5 }; });
    w.pois.forEach(function (q) { uit.push({ id: 'poi-' + q.id, soort: 'poi', naam: q.naam, x: q.x + 0.5, y: q.y + 0.5 }); });   // 678/195: elke plek, niet alleen de drie van 193
    // 678/194: ook een lek in de dijk en een kist die je al zag tik je aan: daar zet je de dijkwerker of de schatzoeker aan het werk
    w.bressen.forEach(function (b) { if (s.bressen[b.id]) uit.push({ id: 'bres-' + b.id, soort: 'klus', werk: 'dijkwerker', naam: 'Lek in de dijk', x: b.x + 0.5, y: b.y + 0.5 }); });
    w.kisten.forEach(function (k) { if (!k.ring && !s.kisten[k.id] && s.gezien[k.y * B + k.x]) uit.push({ id: 'kist-' + k.id, soort: 'klus', werk: 'schatzoeker', naam: 'Schatkist', x: k.x + 0.5, y: k.y + 0.5 }); });
    return uit;
  }
  function doel(w, s, id) { var l = doelen(w, s); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function doelBij(w, s, x, y) {   // het dichtste doel bij een punt op de kaart (in tegels), of null
    var beste = null, bd = 1.3 * 1.3;
    doelen(w, s).forEach(function (d) { var dd = (d.x - x) * (d.x - x) + (d.y - 0.25 - y) * (d.y - 0.25 - y); if (dd < bd) { bd = dd; beste = d; } });
    return beste;
  }
  function opties(w, s, id) {
    var d = doel(w, s, id), uit = [], krap = false, ligt = Math.floor(s.kas + s.markt);
    if (!d) return uit;
    function haal() { if (ligt >= 1) uit.push({ k: 'haal', ik: '💰', label: 'Haal op · ' + ligt, uit: false }); }
    if (d.soort === 'werkplek') {
      var p = werkplek(w, s, id);
      if (p.prijs !== null) { uit.push({ k: 'plaats', ik: '🧑', label: 'Zet arbeider · ' + p.prijs, uit: s.munten < p.prijs }); krap = krap || s.munten < p.prijs; }
      if (p.beter !== null) { uit.push({ k: 'beter', ik: '⬆', label: 'Sneller · ' + p.beter, uit: s.munten < p.beter }); krap = krap || s.munten < p.beter; }
      if (['kade', 'boot', 'drager', 'verkoper', 'eigen', 'schipper'].indexOf(p.soort) >= 0) haal();
      if (p.prijs === null && p.beter === null && !uit.length) uit.push({ k: 'klaar', ik: '✓', label: 'Werkt', uit: true });
    } else if (d.soort === 'klus') {
      var pk = werkplek(w, s, d.werk);
      if (pk.prijs !== null) { uit.push({ k: 'plaats', ik: '🧑', label: 'Zet ' + pk.naam.toLowerCase() + ' · ' + pk.prijs, uit: s.munten < pk.prijs }); krap = s.munten < pk.prijs; }
      else uit.push({ k: 'klaar', ik: '✓', label: 'Hij komt eraan', uit: true });
    } else if (id === 'poi-havenmeester') {
      haal();
      if (!s.speler.inBoot && Math.abs(s.boot.x - w.bootStart.x) + Math.abs(s.boot.y - w.bootStart.y) > 4) uit.push({ k: 'jol', ik: '⛵', label: 'Jol terug', uit: false });
      if (!uit.length) uit.push({ k: 'klaar', ik: '✓', label: 'Niets te halen', uit: true });
    } else if (id === 'poi-afslag') {
      uit.push({ k: 'verkoop', ik: '🐟', label: 'Verkoop · ' + ruimWaarde(s), uit: inRuim(s) < 1 }); haal();
    } else if (id === 'poi-werf') uit.push({ k: 'werf', ik: '🔨', label: 'Open de werf', uit: false });
    // 678/195: een plek waar je zelf heen moet (een kist, de vuurtoren, de molen...) wijst de gele pijl je, als je er nog niet bent
    if ((d.soort === 'klus' || (d.soort === 'poi' && TIK_POIS.indexOf(id.slice(4)) < 0)) && (s.speler.inBoot || afstand2(d, s.speler.x + 0.5, s.speler.y + 0.5) > 3))
      uit.push({ k: 'weg', ik: '➡️', label: 'Wijs de weg', uit: false });
    if (!uit.length) uit.push({ k: 'klaar', ik: '✓', label: 'Je bent er', uit: true });
    // te weinig munten (of niets te verkopen)? Dan mag je zelf kiezen voor een filmpje.
    if (krap || (id === 'poi-afslag' && inRuim(s) < 1)) uit.push({ k: 'reclame', ik: '🎬', label: 'Filmpje · +' + reclameBeloning(w, s), uit: !reclameKan(s) });
    return uit;
  }
  function kies(w, s, id, k) {   // voer een optie uit; 'werf' en 'reclame' doet de pagina (een scherm), de kern zegt alleen dat het mag
    var o = null; opties(w, s, id).forEach(function (x) { if (x.k === k) o = x; });
    if (!o || o.uit) return { ok: false };
    if (k === 'plaats') { var dk = doel(w, s, id); return { ok: plaats(w, s, dk && dk.soort === 'klus' ? dk.werk : id) }; }
    if (k === 'beter') return { ok: verbeter(w, s, id) };
    if (k === 'haal') { var m = haalKas(w, s); return { ok: m > 0, munten: m }; }
    if (k === 'verkoop') { var v = verkoop(w, s); return { ok: v > 0, munten: v }; }
    if (k === 'jol') return { ok: haalBoot(w, s) };
    if (k === 'werf' || k === 'reclame') return { ok: true, pagina: k };
    if (k === 'weg') { var dw = doel(w, s, id); return { ok: true, pagina: 'weg', x: dw.x, y: dw.y }; }
    return { ok: false };
  }
  function vlootPerS(w, s) { return kaalPerS(s) * (1 - Math.min(0.5, 0.25 * openBressen(s))); }
  // de prijzen: null = niet (meer) te koop
  function prijsWal(s, wat) {
    if (wat === 'hengel') { var p = WAL.hengelPrijzen[s.wal.hengels - 1]; return p === undefined ? null : p; }
    if (wat === 'visser') { if (s.wal.vissers >= s.wal.hengels - 1) return null; var q = WAL.visserPrijzen[s.wal.vissers]; return q === undefined ? null : q; }
    return null;
  }
  function prijsBoot(s, soort) { return !BOOT[soort] || s.boten.length >= BOOT_MAX ? null : Math.round(BOOT[soort].prijs * Math.pow(1.25, s.boten.length)); }
  function prijsBootDeel(s, i, wat) {
    var b = s.boten[i]; if (!b) return null; var d = BOOT[b.soort];
    if (wat === 'hengel') return b.hengels >= d.plekken ? null : Math.round(50 * b.hengels * d.factor);
    if (wat === 'personeel') return b.personeel >= d.plekken ? null : Math.round(70 * b.personeel * d.factor);
    return null;
  }
  function betaal(w, s, p) { if (p === null || s.munten < p) return false; s.munten -= p; return true; }
  function koopWal(w, s, wat) { if (!betaal(w, s, prijsWal(s, wat))) return false; if (wat === 'hengel') s.wal.hengels++; else s.wal.vissers++; controleer(w, s); return true; }
  // een nieuwe boot komt met een hengel en een schipper: hij vist meteen
  function koopBoot(w, s, soort) { if (!betaal(w, s, prijsBoot(s, soort))) return false; s.boten.push({ soort: soort, hengels: 1, personeel: 1 }); controleer(w, s); return true; }
  function koopBootDeel(w, s, i, wat) { if (!betaal(w, s, prijsBootDeel(s, i, wat))) return false; if (wat === 'hengel') s.boten[i].hengels++; else s.boten[i].personeel++; controleer(w, s); return true; }
  function prijs(w, s, k) {
    if (!WERF[k]) return null;
    var p = WERF[k].prijzen[s.niveau[k]];
    return p === undefined ? null : p;
  }

  // ---- bewegen ----
  var STRAAL = 0.28;
  function vrij(w, s, x, y) {
    var r = s.speler.inBoot ? 0.34 : STRAAL, f = s.speler.inBoot ? kanVaren : kanLopen;
    return f(w, x - r, y - r) && f(w, x + r, y - r) && f(w, x - r, y + r) && f(w, x + r, y + r);
  }
  // dx, dy: richting (hoeft niet genormaliseerd), dt in seconden. Botsen gaat per as, zo glij je langs een muur.
  function beweeg(w, s, dx, dy, dt) {
    var l = Math.sqrt(dx * dx + dy * dy);
    if (l < 0.01 || !(dt > 0)) { s.speler.loopt = 0; return false; }
    if (l > 1) { dx /= l; dy /= l; }
    dt = Math.min(dt, 0.25);
    var v = snelheid(w, s) * dt, p = s.speler, bewogen = false;
    var nx = p.x + dx * v; if (vrij(w, s, nx, p.y)) { p.x = nx; bewogen = true; }
    var ny = p.y + dy * v; if (vrij(w, s, p.x, ny)) { p.y = ny; bewogen = true; }
    p.richting = Math.atan2(dy, dx); p.loopt = bewogen ? Math.min(1, l) : 0;
    if (p.inBoot) { s.boot.x = p.x; s.boot.y = p.y; s.boot.richting = p.richting; }
    ontdek(w, s, p.x, p.y, p.inBoot ? 8 : 6.5);
    return bewogen;
  }

  // ---- wat kun je hier doen? (de grote knop) ----
  function afstand2(a, x, y) { var dx = a.x + 0.5 - x, dy = a.y + 0.5 - y; return Math.sqrt(dx * dx + dy * dy); }
  function watHier(w, s) {
    var p = s.speler, i, d;
    if (p.inBoot) {
      var beste = null, bd = 2.4;
      w.plekken.forEach(function (pl, n) { var dd = afstand2(pl, p.x, p.y); if (dd < bd) { bd = dd; beste = n; } });
      if (beste !== null) {
        if (inRuim(s) >= ruimMax(w, s)) return { soort: 'vol', label: 'Ruim vol', uit: true, tekst: 'Je ruim is vol. Verkoop je vis bij de afslag.' };
        if (s.voorraad[beste] < 1) return { soort: 'leeg', label: 'Even wachten', uit: true, tekst: 'Hier is de vis even op. Hij komt vanzelf terug.' };
        return { soort: 'vis', label: 'Gooi net uit', plek: beste };
      }
      var wal = aanWal(w, s);
      if (wal) return { soort: 'uitstappen', label: 'Aan wal', x: wal.x, y: wal.y };
      return null;
    }
    for (i = 0; i < w.kisten.length; i++) { var k = w.kisten[i]; if (!s.kisten[k.id] && afstand2(k, p.x, p.y) < 1.5) return { soort: 'kist', label: k.ring ? 'Open de kist' : 'Open de kist', kist: k.id }; }
    for (i = 0; i < w.bressen.length; i++) { var b = w.bressen[i]; if (s.bressen[b.id] && afstand2(b, p.x, p.y) < 1.7) return { soort: 'bres', label: 'Herstel de dijk', bres: b.id }; }
    // 678/191: sta je bij een vakje, dan zet de gele knop er een arbeider in (of maakt hem sneller)
    var wp = werkplekken(w, s), wb = null, wd = 1.05;
    for (i = 0; i < wp.length; i++) { if (wp[i].prijs === null && wp[i].beter === null) continue; var ad = afstand2(wp[i], p.x, p.y); if (ad < wd) { wd = ad; wb = wp[i]; } }
    if (wb && wb.prijs !== null) return { soort: 'werkplek', label: 'Zet arbeider · ' + wb.prijs, plek: wb.id, uit: s.munten < wb.prijs, tekst: 'Nog ' + (wb.prijs - Math.floor(s.munten)) + ' munten sparen.' };
    if (wb) return { soort: 'werkbeter', label: 'Sneller · ' + wb.beter, plek: wb.id, uit: s.munten < wb.beter, tekst: 'Nog ' + (wb.beter - Math.floor(s.munten)) + ' munten sparen.' };
    for (i = 0; i < w.pois.length; i++) { var q = w.pois[i]; if (afstand2(q, p.x, p.y) < 1.6) return { soort: 'poi', label: POI_LABEL[q.id] || q.naam, poi: q.id }; }
    d = Math.sqrt((s.boot.x - p.x) * (s.boot.x - p.x) + (s.boot.y - p.y) * (s.boot.y - p.y));
    if (d < 1.9) return { soort: 'instappen', label: 'Stap in' };
    var hw = hengelWater(w, s);
    if (hw) {
      if (inRuim(s) >= ruimMax(w, s)) return { soort: 'vol', label: 'Emmer vol', uit: true, tekst: 'Vol. Verkoop je vis.' };
      return { soort: 'hengel', label: 'Gooi hengel uit', x: hw.x, y: hw.y };
    }
    return null;
  }
  // sta je aan het water, dan kun je je hengel uitgooien: het dichtste water binnen bereik
  function isWaterTegel(w, x, y) { if (x < 0 || y < 0 || x >= B || y >= H) return false; var t = w.tegels[y * B + x]; return t === T.DIEP || t === T.ONDIEP; }
  function hengelWater(w, s) {
    var p = s.speler; if (p.inBoot) return null;
    var best = null, bd = 9, px = Math.floor(p.x), py = Math.floor(p.y);
    for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
      if (!isWaterTegel(w, px + dx, py + dy)) continue;
      var x = px + dx + 0.5, y = py + dy + 0.5, d = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y);
      if (d < bd && d < 3.3) { bd = d; best = { x: x, y: y }; }
    }
    return best;
  }
  // gooi uit: het antwoord zegt hoe lang het duurt tot je beet hebt (vast uit het nummer van de worp; de kern kent geen klok en geen toeval)
  function werp(w, s) {
    var a = watHier(w, s); if (!a || a.soort !== 'hengel') return null;
    s.tellers.worpen++;
    return { wacht: 1.2 + hash(s.tellers.worpen, 7, 3) * 2.2, x: a.x, y: a.y };
  }
  // haal op: een vis aan de haak. Welke, hangt af van de worp.
  function haalOp(w, s) {
    var a = watHier(w, s); if (!a || a.soort !== 'hengel') return null;
    var h = hash(s.tellers.worpen, 11, 5), soort = h < 0.55 ? 'spiering' : h < 0.85 ? 'baars' : h < 0.97 ? 'snoekbaars' : 'paling';
    s.ruim[soort]++; s.tellers.gevangen++;
    controleer(w, s); return { soort: soort, n: 1 };
  }
  // de plekken aan de kade waar je (en je vissers) staan te vissen: kade met water ernaast, dicht bij het begin
  function steigers(w) {
    if (w.steigers) return w.steigers;
    var lijst = [], sx = Math.floor(w.start.x), sy = Math.floor(w.start.y);
    for (var y = sy - 12; y <= sy + 12; y++) for (var x = sx - 12; x <= sx + 12; x++) {
      if (!kanLopen(w, x, y) || tegel(w, x + 0.5, y + 0.5) !== T.KADE) continue;
      var d = [[0, -1], [0, 1], [-1, 0], [1, 0]].filter(function (q) { return isWaterTegel(w, x + q[0], y + q[1]); })[0];
      // niet pal naast de ligplaats van je jol: daar zegt de knop 'Stap in'
      if (d && Math.abs(x + 0.5 - w.bootStart.x) + Math.abs(y + 0.5 - w.bootStart.y) >= 3) lijst.push({ x: x, y: y, wx: x + d[0], wy: y + d[1], a: Math.abs(x - sx) + Math.abs(y - sy) });
    }
    lijst.sort(function (a, b) { return a.a - b.a || a.y - b.y || a.x - b.x; });
    var uit = [];
    lijst.forEach(function (q) { if (uit.length < WAL.hengelMax && uit.every(function (u) { return Math.abs(u.x - q.x) + Math.abs(u.y - q.y) >= 2; })) uit.push(q); });
    if (!uit.length) uit.push({ x: sx, y: sy, wx: sx, wy: sy - 1, a: 0 });
    w.steigers = uit; return uit;
  }
  var POI_LABEL = { havenmeester: 'Havenmeester', afslag: 'Verkoop vis', werf: 'Werf', beeld: 'Bekijk', vuurtoren: 'Klim op', molen: 'Molenaar', eiland: 'Baken' };
  function aanWal(w, s) {
    var p = s.speler, best = null, bd = 9;
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      var tx = Math.floor(p.x + dx * 0.9), ty = Math.floor(p.y + dy * 0.9);
      if (!kanLopen(w, tx, ty)) continue;
      var x = tx + 0.5, y = ty + 0.5, d = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y);
      if (d < bd && d < 2.3) { bd = d; best = { x: x, y: y }; }
    }
    return best;
  }

  // ---- de handelingen ----
  function instappen(w, s) {
    var p = s.speler, d = Math.sqrt((s.boot.x - p.x) * (s.boot.x - p.x) + (s.boot.y - p.y) * (s.boot.y - p.y));
    if (p.inBoot || d >= 1.9) return false;
    p.inBoot = true; p.x = s.boot.x; p.y = s.boot.y; s.tellers.instappen++;
    controleer(w, s); return true;
  }
  function uitstappen(w, s) {
    var wal = s.speler.inBoot && aanWal(w, s);
    if (!wal) return false;
    s.boot.x = s.speler.x; s.boot.y = s.speler.y;
    s.speler.inBoot = false; s.speler.x = wal.x; s.speler.y = wal.y;
    controleer(w, s); return true;
  }
  function vissen(w, s) {
    var a = watHier(w, s); if (!a || a.soort !== 'vis') return 0;
    var pl = w.plekken[a.plek], n = Math.min(netGrootte(w, s), Math.floor(s.voorraad[a.plek]), ruimMax(w, s) - inRuim(s));
    if (n <= 0) return 0;
    s.voorraad[a.plek] -= n; s.ruim[pl.soort] += n; s.tellers.gevangen += n; s.tellers.net += n;
    controleer(w, s); return n;
  }
  function verkoop(w, s) {
    var n = inRuim(s), m = ruimWaarde(s);
    if (!n) return 0;
    VISSOORTEN.forEach(function (k) { s.ruim[k] = 0; });
    s.munten += m; s.tellers.verkocht += n; s.tellers.verdiend += m;
    controleer(w, s); return m;
  }
  function haalKas(w, s) { var m = Math.floor(s.kas + s.markt); if (m <= 0) return 0; var uitKas = Math.min(s.kas, m); s.kas -= uitKas; s.markt = Math.max(0, s.markt - (m - uitKas)); s.munten += m; s.tellers.verdiend += m; controleer(w, s); return m; }
  function haalBoot(w, s) { if (s.speler.inBoot) return false; s.boot.x = w.bootStart.x; s.boot.y = w.bootStart.y; return true; }
  function koop(w, s, k) {
    if (!WERF[k]) return false;
    var p = prijs(w, s, k); if (p === null || s.munten < p) return false;
    s.munten -= p;
    s.niveau[k]++;
    controleer(w, s); return true;
  }
  function bezoek(w, s, id) {
    var q = poi(w, id); if (!q) return false;
    if (afstand2(q, s.speler.x, s.speler.y) >= 1.6 || s.speler.inBoot) return false;
    var eerst = !s.bezocht[id]; s.bezocht[id] = true;
    if (id === 'vuurtoren' && eerst) ontdek(w, s, q.x + 0.5, q.y + 0.5, 32);
    if (id === 'molen' && eerst) w.kisten.forEach(function (k) { if (!k.ring) ontdek(w, s, k.x + 0.5, k.y + 0.5, 2.5); });
    controleer(w, s); return eerst;
  }
  function kistBeloning(k, sterren) { return Math.round((40 + 20 * k.level) * (0.75 + 0.25 * Math.max(1, Math.min(3, sterren)))); }
  // De pagina speelt de puzzel; is hij gehaald, dan gaat de kist open. Een kist gaat maar een keer open.
  function kistOpen(w, s, id, sterren) {
    var k = kist(w, id); if (!k || s.kisten[id]) return 0;
    if (afstand2(k, s.speler.x, s.speler.y) >= 1.5 || s.speler.inBoot) return 0;
    var st = Math.max(1, Math.min(3, Math.floor(sterren) || 1)), m = kistBeloning(k, st);
    s.kisten[id] = st; s.munten += m; s.tellers.verdiend += m;
    controleer(w, s); return m;
  }
  function herstel(w, s, id) {
    var b = null; w.bressen.forEach(function (x) { if (x.id === id) b = x; });
    if (!b || !s.bressen[id] || s.speler.inBoot || afstand2(b, s.speler.x, s.speler.y) >= 1.7) return false;
    delete s.bressen[id]; s.tellers.hersteld++; s.munten += 15; s.tellers.verdiend += 15;
    controleer(w, s); return true;
  }

  // ---- opdrachten nalopen ----
  function controleer(w, s) {
    while (s.opdracht < OPDRACHTEN.length && OPDRACHTEN[s.opdracht].klaar(s, w)) {
      var o = OPDRACHTEN[s.opdracht];
      s.munten += o.beloning; s.tellers.verdiend += o.beloning;
      meld(s, 'Gelukt: ' + o.titel + (o.beloning ? ' (+' + o.beloning + ')' : ''), 'opdracht');
      s.opdracht++;
      if (s.opdracht < OPDRACHTEN.length) meld(s, 'Nieuw: ' + OPDRACHTEN[s.opdracht].titel, 'nieuw');
      else meld(s, 'Alle opdrachten gedaan. De wereld blijft van jou.', 'opdracht');
    }
    // de stormen beginnen pas als je aan de dijk toe bent
    var dijkNr = indexVan('dijk');
    if (s.opdracht >= dijkNr && s.volgendeStorm === null && s.stormTot === null) s.volgendeStorm = s.tijd + 20;
  }
  function indexVan(id) { for (var i = 0; i < OPDRACHTEN.length; i++) if (OPDRACHTEN[i].id === id) return i; return -1; }
  function opdracht(s) { return OPDRACHTEN[s.opdracht] || null; }
  function opdrachtPlek(w, s) { var o = opdracht(s); return o ? o.plek(w, s) : null; }

  // ---- de tijd loopt ----
  function stap(w, s, dt) {
    if (!(dt > 0)) return;
    dt = Math.min(dt, 5);
    s.tijd += dt;
    for (var i = 0; i < w.plekken.length; i++) if (s.voorraad[i] < PLEK_MAX) s.voorraad[i] = Math.min(PLEK_MAX, s.voorraad[i] + dt / PLEK_HERSTEL_S);
    var mv = s.munten; keten(w, s, dt); managers(w, s, dt); if (s.munten !== mv) controleer(w, s);
    if (s.stormTot === null && s.volgendeStorm !== null && s.tijd >= s.volgendeStorm) {
      s.stormTot = s.tijd + STORM_DUUR; s.volgendeStorm = null; meld(s, 'Er steekt een storm op!', 'storm');
    } else if (s.stormTot !== null && s.tijd >= s.stormTot) {
      s.stormTot = null; s.stormen++; s.volgendeStorm = s.tijd + STORM_TUSSEN;
      // twee plekken in de dijk bezwijken, vast gekozen uit het stormnummer
      var heel = w.bressen.filter(function (b) { return !s.bressen[b.id]; }).sort(function (a, b) { return hash(s.stormen, a.x, a.y) - hash(s.stormen, b.x, b.y); });
      heel.slice(0, 2).forEach(function (b) { s.bressen[b.id] = s.stormen; });
      if (heel.length) meld(s, 'De storm is voorbij. De dijk lekt: herstel hem.', 'storm');
    }
  }
  function storm(s) {
    if (s.stormTot === null) return 0;
    var over = s.stormTot - s.tijd, sinds = STORM_DUUR - over;
    return Math.max(0, Math.min(1, sinds / 6, over / 6));
  }
  // Wie weg was: de vloot heeft doorgevist (in het koelhuis, tot het vol is), de vis komt terug. Geen storm terwijl je weg bent.
  function wegGeweest(w, s, sec) {
    sec = Math.max(0, Math.min(WEG_MAX_S, +sec || 0));
    var voor = s.kas + s.markt, mv = s.munten, over = sec;
    while (over > 0) { var st = Math.min(30, over); keten(w, s, st); over -= st; }   // de hele keten werkt door: vangen, brengen, verkopen
    if (s.munten !== mv) controleer(w, s);
    for (var i = 0; i < s.voorraad.length; i++) s.voorraad[i] = Math.min(PLEK_MAX, s.voorraad[i] + sec / PLEK_HERSTEL_S);
    return { seconden: sec, kas: Math.floor(s.kas + s.markt) - Math.floor(voor), munten: s.munten - mv };
  }
  // Waar een kotter nu is (alleen voor het oog): heen naar zijn plek, even vissen, en terug. t = de speeltijd.
  function kotterPositie(w, s, n, t) {
    var doel = w.kotterPlekken[n % w.kotterPlekken.length], a = w.havenMond;
    var bx = doel.x + 0.5 + Math.cos(n * 2.1) * 1.2, by = doel.y + 0.5 + Math.sin(n * 2.1) * 1.2;
    var periode = 120, f = ((t + n * 37) % periode) / periode, x, y, r;
    if (f < 0.35) { var g = f / 0.35; x = a.x + (bx - a.x) * g; y = a.y + (by - a.y) * g; r = Math.atan2(by - a.y, bx - a.x); }
    else if (f < 0.65) { var h = (f - 0.35) / 0.3 * Math.PI * 2; x = bx + Math.cos(h) * 1.1; y = by + Math.sin(h) * 1.1; r = h + Math.PI / 2; }
    else { var k = (f - 0.65) / 0.35; x = bx + (a.x - bx) * k; y = by + (a.y - by) * k; r = Math.atan2(a.y - by, a.x - bx); }
    return { x: x, y: y, richting: r, vist: f >= 0.35 && f < 0.65 };
  }

  // ---- bewaren ----
  function hexVan(g) {
    var uit = '', b = 0;
    for (var i = 0; i < g.length; i += 4) { b = (g[i] ? 8 : 0) | (g[i + 1] ? 4 : 0) | (g[i + 2] ? 2 : 0) | (g[i + 3] ? 1 : 0); uit += b.toString(16); }
    return uit;
  }
  function uitHex(t, g) {
    if (typeof t !== 'string') return;
    for (var i = 0; i < t.length && i * 4 < g.length; i++) { var b = parseInt(t[i], 16) || 0; g[i * 4] = b >> 3 & 1; g[i * 4 + 1] = b >> 2 & 1; g[i * 4 + 2] = b >> 1 & 1; g[i * 4 + 3] = b & 1; }
  }
  function bewaarbaar(w, s) {
    return { versie: 1, tijd: s.tijd, speler: { x: s.speler.x, y: s.speler.y, inBoot: s.speler.inBoot }, boot: { x: s.boot.x, y: s.boot.y },
      munten: s.munten, ruim: s.ruim, niveau: s.niveau, wal: s.wal, boten: s.boten, kas: s.kas, werk: s.werk, markt: s.markt, rest: s.rest, werkKlok: s.werkKlok, reclame: s.reclame, kisten: s.kisten, bressen: s.bressen,
      opdracht: s.opdracht, bezocht: s.bezocht, tellers: s.tellers, voorraad: s.voorraad, stormen: s.stormen,
      volgendeStorm: s.volgendeStorm, stormTot: s.stormTot, gezien: hexVan(s.gezien) };
  }
  function getal(v, min, max, std) { return typeof v === 'number' && isFinite(v) ? Math.max(min, Math.min(max, v)) : std; }
  // Alles wat binnenkomt wordt nagekeken; wat niet klopt valt terug op de beginstand.
  function laad(w, o) {
    w = w || wereld();
    var s = nieuw(w);
    if (!o || typeof o !== 'object' || o.versie !== 1) return s;
    s.tijd = getal(o.tijd, 0, 1e9, 0);
    s.munten = Math.floor(getal(o.munten, 0, 1e12, 0)); s.kas = getal(o.kas, 0, 1e9, 0);
    if (o.wal && typeof o.wal === 'object') { s.wal.hengels = Math.floor(getal(o.wal.hengels, 1, WAL.hengelMax, 1)); s.wal.vissers = Math.floor(getal(o.wal.vissers, 0, s.wal.hengels - 1, 0)); }
    if (Array.isArray(o.boten)) o.boten.slice(0, BOOT_MAX).forEach(function (b) {
      if (!b || !BOOT[b.soort]) return; var pl = BOOT[b.soort].plekken;
      s.boten.push({ soort: b.soort, hengels: Math.floor(getal(b.hengels, 1, pl, 1)), personeel: Math.floor(getal(b.personeel, 1, pl, 1)) });
    });
    // een stand van voor het bedrijf: elke kotter van toen is nu een kotter met drie hengels en drie man (ongeveer dezelfde opbrengst)
    else if (typeof o.kotters === 'number') for (var kn = 0; kn < Math.floor(getal(o.kotters, 0, BOOT_MAX, 0)); kn++) s.boten.push({ soort: 'kotter', hengels: 3, personeel: 3 });
    if (o.niveau && typeof o.niveau === 'object') Object.keys(s.niveau).forEach(function (k) { s.niveau[k] = Math.floor(getal(o.niveau[k], 0, WERF[k].prijzen.length, 0)); });
    if (o.ruim && typeof o.ruim === 'object') VISSOORTEN.forEach(function (k) { s.ruim[k] = Math.floor(getal(o.ruim[k], 0, 1e6, 0)); });
    var over = inRuim(s) - ruimMax(w, s); if (over > 0) VISSOORTEN.forEach(function (k) { var a = Math.min(over, s.ruim[k]); s.ruim[k] -= a; over -= a; });
    s.kas = Math.min(s.kas, kasMax(w, s));
    if (o.werk && typeof o.werk === 'object') { ['drager', 'verkoper'].forEach(function (k) { s.werk[k] = Math.floor(getal(o.werk[k], 0, WERK[k].perS.length, 0)); }); s.werk.timmerman = o.werk.timmerman ? 1 : 0; EXTRA_WERK.forEach(function (k) { s.werk[k] = o.werk[k] ? 1 : 0; }); }
    if (o.werkKlok && typeof o.werkKlok === 'object') { s.werkKlok.dijk = getal(o.werkKlok.dijk, 0, 1e6, 0); s.werkKlok.schat = getal(o.werkKlok.schat, 0, 1e6, 0); }
    if (o.reclame && typeof o.reclame === 'object') { s.reclame.n = Math.floor(getal(o.reclame.n, 0, 1e9, 0)); s.reclame.vanaf = getal(o.reclame.vanaf, 0, s.tijd + RECLAME.wachtS, 0); }
    s.markt = getal(o.markt, 0, kasMax(w, s), 0); s.rest = getal(o.rest, 0, 1, 0);
    if (o.kisten && typeof o.kisten === 'object') w.kisten.forEach(function (k) { var v = o.kisten[k.id]; if (typeof v === 'number' && v >= 1) s.kisten[k.id] = Math.min(3, Math.floor(v)); });
    if (o.bressen && typeof o.bressen === 'object') w.bressen.forEach(function (b) { var v = o.bressen[b.id]; if (typeof v === 'number') s.bressen[b.id] = v; });
    if (o.bezocht && typeof o.bezocht === 'object') w.pois.forEach(function (q) { if (o.bezocht[q.id] === true) s.bezocht[q.id] = true; });
    if (o.tellers && typeof o.tellers === 'object') Object.keys(s.tellers).forEach(function (k) { s.tellers[k] = Math.floor(getal(o.tellers[k], 0, 1e12, 0)); });
    s.opdracht = Math.floor(getal(o.opdracht, 0, OPDRACHTEN.length, 0));
    if (Array.isArray(o.voorraad)) s.voorraad = s.voorraad.map(function (v, i) { return getal(o.voorraad[i], 0, PLEK_MAX, v); });
    s.stormen = Math.floor(getal(o.stormen, 0, 1e6, 0));
    s.volgendeStorm = typeof o.volgendeStorm === 'number' && isFinite(o.volgendeStorm) ? o.volgendeStorm : null;
    s.stormTot = typeof o.stormTot === 'number' && isFinite(o.stormTot) ? o.stormTot : null;
    uitHex(o.gezien, s.gezien);
    if (o.boot && kanVaren(w, o.boot.x, o.boot.y)) { s.boot.x = o.boot.x; s.boot.y = o.boot.y; }
    if (o.speler) {
      var inBoot = o.speler.inBoot === true;
      if (inBoot && kanVaren(w, o.speler.x, o.speler.y)) { s.speler.inBoot = true; s.speler.x = o.speler.x; s.speler.y = o.speler.y; s.boot.x = o.speler.x; s.boot.y = o.speler.y; }
      else if (!inBoot && kanLopen(w, o.speler.x, o.speler.y)) { s.speler.x = o.speler.x; s.speler.y = o.speler.y; }
    }
    controleer(w, s);
    s.meldingen = [];
    return s;
  }

  return {
    B: B, H: H, T: T, LOOP: LOOP, VAAR: VAAR, VIS: VIS, VISSOORTEN: VISSOORTEN, WERF: WERF, OPDRACHTEN: OPDRACHTEN, WAL: WAL, BOOT: BOOT, BOOTSOORTEN: BOOTSOORTEN, BOOT_MAX: BOOT_MAX,
    bemand: bemand, bootPerS: bootPerS, walBemand: walBemand, walPerS: walPerS, prijsWal: prijsWal, prijsBoot: prijsBoot, prijsBootDeel: prijsBootDeel,
    koopWal: koopWal, koopBoot: koopBoot, koopBootDeel: koopBootDeel, hengelWater: hengelWater, werp: werp, haalOp: haalOp, steigers: steigers,
    WEG_MAX_S: WEG_MAX_S, PLEK_MAX: PLEK_MAX, STORM_DUUR: STORM_DUUR, STORM_TUSSEN: STORM_TUSSEN,
    wereld: wereld, hoogte: hoogte, bosWaarde: bosWaarde, akkerWaarde: akkerWaarde, hash: hash, ruis: ruis, fbm: fbm,
    tegel: tegel, kanLopen: kanLopen, kanVaren: kanVaren, nieuw: nieuw, ontdek: ontdek, ontdekt: ontdekt,
    netGrootte: netGrootte, ruimMax: ruimMax, kasMax: kasMax, inRuim: inRuim, ruimWaarde: ruimWaarde, snelheid: snelheid,
    vlootPerS: vlootPerS, prijs: prijs, beweeg: beweeg, watHier: watHier, instappen: instappen, uitstappen: uitstappen, vissen: vissen,
    verkoop: verkoop, haalKas: haalKas, haalBoot: haalBoot, koop: koop, bezoek: bezoek, kistOpen: kistOpen, kistBeloning: kistBeloning,
    herstel: herstel, controleer: controleer, opdracht: opdracht, opdrachtPlek: opdrachtPlek, stap: stap, storm: storm,
    WERK: WERK, werkplekken: werkplekken, werkplek: werkplek, werkplekPos: werkplekPos, plaats: plaats, verbeter: verbeter, ketenPerS: ketenPerS,
    RECLAME: RECLAME, EXTRA_WERK: EXTRA_WERK, reclameBeloning: reclameBeloning, reclameKan: reclameKan, reclameBeloon: reclameBeloon,
    doelen: doelen, doel: doel, doelBij: doelBij, opties: opties, kies: kies,
    wegGeweest: wegGeweest, kotterPositie: kotterPositie, openBressen: openBressen, bewaarbaar: bewaarbaar, laad: laad, poi: poi, kist: kist,
  };
});
