// Stormhaven, de route van de speler (678/166). Pure functies, geen DOM, geen klok, geen toeval: de pagina geeft de verstreken tijd door.
//
// De route, zoals de eigenaar hem beschreef (2 december): je begint als visser langs de kant met EEN hengel; dan een tweede hengel, een
// hengelsteun voor drie en verder werpen; dan een tweede visser die op een eigen stek met meerdere hengels vist, zodat de kant vanzelf
// draait; dan de Staverse jol met een hengel. Elke stap geeft een nieuwe plek, een nieuwe vis en meer geld. (Uitbouwen van de jol en de
// grotere boten zijn de volgende stappen.)
//
// Vangen gaat in drie stappen, per hengel: UITWERPEN (een tik), wachten op de BEET (een vaste reeks wachttijden per plek), en BINNENDRAAIEN
// (een tik). Mis je de beet, dan zwemt de vis weg -- verder niets, geen straf. Zelf spelen levert altijd meer op dan de visser: die vangt
// minder per minuut, kost loon, en terwijl je weg bent werkt hij op halve snelheid en hoogstens drie uur.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak(require('./economie.js'));
  else wortel.StormKant = maak(wortel.StormEconomie);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';
  // De plekken. `wacht` = de vaste reeks seconden tot de beet (de hengel loopt hem rond). Waar ze op de kaart liggen staat in wereld.js.
  var PLEKKEN = {
    kade:       { naam: 'De kade',        vis: 'baars',      wacht: [3, 4, 2.5, 4.5, 3.5] },
    havenhoofd: { naam: 'Het havenhoofd', vis: 'brasem',     wacht: [4, 5, 3.5, 5.5, 4.5] },
    rietkant:   { naam: 'De rietkant',    vis: 'paling',     wacht: [6, 7, 5, 8, 6.5] },
    diep:       { naam: 'Diep water',     vis: 'snoekbaars', wacht: [7, 8, 6.5, 9, 7.5] },
    steiger:    { naam: 'De steiger',     vis: null,         wacht: null },   // de visser: een mengsel
    open:       { naam: 'Open IJsselmeer', vis: 'spiering',  wacht: [2, 2.5, 1.5, 3, 2],   n: 3, boot: true },   // een school: drie per keer
    // 678/167: de uitgebouwde jol. `boot` = vanaf de jol (het ruim en de sonar werken hier).
    geul:       { naam: 'De diepe geul',    vis: 'schol',     wacht: [4, 5, 3.5, 5.5, 4.5], boot: true, n: 2 },
    wad:        { naam: 'De wadplaat',      vis: 'garnaal',   wacht: [2.5, 3, 2, 3.5, 2.5], n: 3, boot: true },
    kust:       { naam: 'De Noordzee-kust', vis: 'makreel',   wacht: [4, 4.5, 3.5, 5, 4],   n: 2, boot: true },
    open2:      { naam: 'Open IJsselmeer',  vis: 'spiering',  wacht: [2.5, 2, 3, 1.5, 2],   n: 3, boot: true },
    trog:       { naam: 'De trog',          vis: 'zeebaars',  wacht: [6, 7, 5.5, 7.5, 6.5], n: 2, boot: true },
    nacht:      { naam: 'De wadplaat bij nacht', vis: 'tong', wacht: [6, 7, 5, 8, 6.5],     n: 2, boot: true },
    // 678/169: de visgronden van de grotere boten (`schip`: daar vist een boot met bemanning, geen hengel van de speler)
    zuiderzee:  { naam: 'Het IJsselmeer bij de Zuiderzeedijk', vis: 'haring', boot: true, schip: true },
    wadgeul:    { naam: 'De wadgeulen',       vis: 'bot',       boot: true, schip: true },
    kustbank:   { naam: 'De kustbanken',      vis: 'schar',     boot: true, schip: true },
    buitengrond:{ naam: 'De buitengronden',   vis: 'wijting',   boot: true, schip: true },
    platvisgrond:{ naam: 'De platvisgronden', vis: 'tarbot',    boot: true, schip: true },
    doggersbank:{ naam: 'De Doggersbank',     vis: 'kabeljauw', boot: true, schip: true },
    diepzeegrond:{ naam: 'De diepe Noordzee', vis: 'schelvis',  boot: true, schip: true },
  };
  // De route. Een stap kan pas als de vorige gekocht is; elke stap opent een plek met een nieuwe vis.
  var ROUTE = [
    { id: 'start',     naam: 'Een hengel aan de kade',       kost: 0,   opent: 'kade',       uitleg: 'Je begint met een hengel op de kade. Werp uit, wacht op de beet en draai binnen.' },
    { id: 'hengel2',   naam: 'Tweede hengel',                kost: 20,  opent: 'havenhoofd', uitleg: 'Een tweede hengel, op het havenhoofd: daar zit brasem.' },
    { id: 'steun',     naam: 'Hengelsteun voor drie',        kost: 100, opent: 'rietkant',   uitleg: 'Een steun voor drie hengels; de derde ligt in de rietkant, waar paling zit.' },
    { id: 'verwerpen', naam: 'Langere hengel: verder werpen', kost: 300, opent: 'diep',      uitleg: 'Met een langere hengel haal je het diepe water: snoekbaars.' },
    { id: 'visser',    naam: 'Tweede visser aannemen',       kost: 650, opent: 'steiger',    uitleg: 'Een visser met drie hengels op de steiger. Hij vist vanzelf, ook als je weg bent, en krijgt loon.' },
    { id: 'jol',       naam: 'De Staverse jol',              kost: 1400, opent: 'open',       uitleg: 'Je eerste boot, met een hengel. Op het open IJsselmeer vang je snel spiering.' },
    // 678/167: de jol uitbouwen. Elke stap een nieuwe plek met een nieuwe vis, en de jol wordt zelf beter.
    { id: 'motor',     naam: 'Een motor op de jol',          kost: 2600, opent: 'geul',       uitleg: 'Met een motor haal je de Waddenzee: in de diepe geul zit schol.' },
    { id: 'ruim',      naam: 'Meer ruim en koeling',         kost: 4200, opent: 'wad',        uitleg: 'Een groter ruim: twee vissen extra per vangst vanaf de jol. De koeling houdt die vis twee keer zo lang vers. Op de wadplaat zitten garnalen.' },
    { id: 'hengels',   naam: 'Twee hengels erbij op de jol', kost: 6400, opent: 'kust',       extra: ['open2'], uitleg: 'Twee hengels erbij: een op de Noordzee-kust (makreel) en een tweede op het open IJsselmeer.' },
    { id: 'sonar',     naam: 'Een sonar',                    kost: 9500, opent: 'trog',       uitleg: 'De sonar ziet de vis: vanaf de jol bijt hij sneller. In de trog vind je zeebaars.' },
    { id: 'lamp',      naam: 'Een lamp voor de nacht',       kost: 14000, opent: 'nacht',     uitleg: 'Tong bijt alleen in het donker. Met de lamp vis je er bij nacht op, op de wadplaat.' },
    // 678/169: de grotere boten, tot het eindschip. Een boot vaart pas uit met zijn volle bemanning (zie BOTEN).
    { id: 'botter',    naam: 'Een botter',          kost: 20000,  opent: 'zuiderzee',    boot: 'botter',    uitleg: 'Een houten botter met een sleepnet. Hij vaart pas uit met een schipper en een matroos aan boord.' },
    { id: 'kwak',      naam: 'Een kwak',            kost: 36000,  opent: 'wadgeul',      boot: 'kwak',      uitleg: 'Een ondiepe kwak voor de wadgeulen: bot. Schipper en twee matrozen.' },
    { id: 'garnalenkotter', naam: 'Een garnalenkotter', kost: 60000, opent: 'kustbank', boot: 'garnalenkotter', uitleg: 'Een kotter met een motor: daar hoort een werktuigkundige bij. Op de kustbanken vist hij schar.' },
    { id: 'eurokotter', naam: 'Een eurokotter',     kost: 95000,  opent: 'buitengrond',  boot: 'eurokotter', uitleg: 'Een grotere kotter, met een stuurman erbij. Hij haalt wijting van de buitengronden.' },
    { id: 'boomkor',   naam: 'Een boomkorkotter',   kost: 150000, opent: 'platvisgrond', boot: 'boomkor',   uitleg: 'Met twee bomen vist hij over de bodem: tarbot, de duurste platvis.' },
    { id: 'trawler',   naam: 'Een trawler',         kost: 230000, opent: 'doggersbank',  boot: 'trawler',   uitleg: 'Een trawler voor de Doggersbank: kabeljauw. Een volle bemanning van zes.' },
    { id: 'vrouwe',    naam: 'De Vrouwe van Stavoren', kost: 350000, opent: 'diepzeegrond', boot: 'vrouwe', uitleg: 'Het eindschip, naar het rijke vrouwtje uit de sage. Schelvis uit de diepe Noordzee, en af en toe een vis met een ring in zijn buik.' },
  ];
  var BEET_GEDULD = 6;            // zo lang blijft een vis aan de haak voordat hij wegzwemt (geen straf)
  var VISSER = { hengels: 3, perMinuut: 5, mengsel: ['baars', 'brasem', 'paling'], loonPerMinuut: 8 };
  var WEG_FACTOR = 0.5, WEG_MAX_S = 3 * 3600;   // terwijl je weg bent: halve snelheid, hoogstens drie uur
  var AFSLAG_FACTOR = 0.5;                       // de visafslag koopt alles, maar betaalt de helft
  var RUIM_EXTRA = 2, KOEL_FACTOR = 0.5, SONAR_FACTOR = 0.7;   // 678/167: wat ruim, koeling en sonar doen (alleen vanaf de jol)
  // 678/169: de bemanning. aannemen = eenmalig `kost`, daarna `loon` per minuut zolang de boot vaart.
  var PERSONEEL = {
    schipper:        { naam: 'Schipper',        kost: 2500, loon: 60, uitleg: 'Voert het bevel. Zonder schipper vaart geen boot uit.' },
    matroos:         { naam: 'Matroos',         kost: 1200, loon: 30, uitleg: 'Haalt de netten binnen.' },
    werktuigkundige: { naam: 'Werktuigkundige', kost: 2000, loon: 45, uitleg: 'Houdt de motor draaiende.' },
    stuurman:        { naam: 'Stuurman',        kost: 2200, loon: 50, uitleg: 'Navigeert als de schipper slaapt; een grote boot vaart dag en nacht.' },
  };
  // De boten: wie er verplicht aan boord moet, hoeveel vis per minuut als hij vaart, en om de hoeveel seconden hij binnenkomt bij de afslag.
  // perMinuut is zo gekozen dat een boot zich in ongeveer tien minuten terugverdient (gemeten met de proefspeler, check_haven).
  var BOTEN = {
    botter:         { naam: 'Botter',            perMinuut: 400,  reis: 40, bemanning: { schipper: 1, matroos: 1 } },
    kwak:           { naam: 'Kwak',              perMinuut: 820,  reis: 45, bemanning: { schipper: 1, matroos: 2 } },
    garnalenkotter: { naam: 'Garnalenkotter',    perMinuut: 1100, reis: 50, bemanning: { schipper: 1, matroos: 1, werktuigkundige: 1 } },
    eurokotter:     { naam: 'Eurokotter',        perMinuut: 1500, reis: 55, bemanning: { schipper: 1, stuurman: 1, matroos: 2, werktuigkundige: 1 } },
    boomkor:        { naam: 'Boomkorkotter',     perMinuut: 800,  reis: 60, bemanning: { schipper: 1, stuurman: 1, matroos: 2, werktuigkundige: 1 } },
    trawler:        { naam: 'Trawler',           perMinuut: 1600, reis: 70, bemanning: { schipper: 1, stuurman: 1, matroos: 3, werktuigkundige: 1 } },
    vrouwe:         { naam: 'De Vrouwe van Stavoren', perMinuut: 2600, reis: 80, bemanning: { schipper: 1, stuurman: 1, matroos: 4, werktuigkundige: 2 }, ringElke: 6 },
  };

  var START_MUNTEN = 10;   // genoeg voor een paar T-shirts; de eerste upgrade komt binnen een halve minuut
  function nieuw() { return { stap: 0, hengels: [hengel('kade', 0)], visser: null, nr: 0, gevangen: {}, los: 0, jol: {}, boten: [] }; }
  function heeft(v, id) { return ROUTE.slice(0, v.stap + 1).some(function (r) { return r.id === id; }); }
  // Hoeveel vis een vangst op deze plek oplevert (de school, en het ruim van de jol)
  function perVangst(v, plek) { var p = PLEKKEN[plek]; return (p.n || 1) + (p.boot && heeft(v, 'ruim') ? RUIM_EXTRA : 0); }
  function wachtTijd(v, h) { var p = PLEKKEN[h.plek]; return p.wacht[h.nr % p.wacht.length] * (p.boot && heeft(v, 'sonar') ? SONAR_FACTOR : 1); }
  function hengel(plek, nr) { return { plek: plek, fase: 'klaar', t: 0, nr: nr }; }
  function plekkenOpen(v) { var l = []; ROUTE.slice(0, v.stap + 1).forEach(function (r) { l.push(r.opent); (r.extra || []).forEach(function (x) { l.push(x); }); }); return l; }
  function volgende(v) { return ROUTE[v.stap + 1] || null; }

  // 678/169: de bemanning van een boot. tekort = per rol hoeveel er nog bij moeten; een boot zonder tekort vaart.
  function tekort(b) {
    var nodig = BOTEN[b.soort].bemanning, t = {};
    Object.keys(nodig).forEach(function (r) { var n = nodig[r] - ((b.crew || {})[r] || 0); if (n > 0) t[r] = n; });
    return t;
  }
  function vaart(b) { return Object.keys(tekort(b)).length === 0 && !b.stil; }
  function loonPerMinuut(b) { var l = 0; Object.keys(b.crew || {}).forEach(function (r) { l += PERSONEEL[r].loon * b.crew[r]; }); return l; }
  function neemAan(v, eco, i, rol) {
    var b = (v.boten || [])[i]; if (!b) return { ok: false, reden: 'onbekende boot' };
    if (!PERSONEEL[rol]) return { ok: false, reden: 'onbekende rol' };
    if (!tekort(b)[rol]) return { ok: false, reden: 'deze boot heeft genoeg ' + PERSONEEL[rol].naam.toLowerCase() + 's' };
    if (!E.betaal(eco, PERSONEEL[rol].kost)) return { ok: false, reden: 'te weinig munten' };
    b.crew[rol] = (b.crew[rol] || 0) + 1;
    eco.gebeurtenissen.push({ soort: 'aangenomen', rol: rol, boot: b.soort, prijs: PERSONEEL[rol].kost, vaart: vaart(b) });
    return { ok: true, prijs: PERSONEEL[rol].kost, vaart: vaart(b) };
  }

  function magKopen(v, eco) {
    var r = volgende(v); if (!r) return 'de route van de kant is af';
    var stil = (v.boten || []).filter(function (b) { return Object.keys(tekort(b)).length; })[0];
    if (stil) return 'maak eerst de bemanning van de ' + BOTEN[stil.soort].naam.toLowerCase() + ' compleet';
    if (eco.munten < r.kost) return 'te weinig munten';
    return null;
  }
  function koopVolgende(v, eco) {
    var reden = magKopen(v, eco); if (reden) return { ok: false, reden: reden };
    var r = volgende(v); E.betaal(eco, r.kost); v.stap++;
    if (r.id === 'visser') v.visser = { breuk: 0, rij: 0, loonBreuk: 0, gevangen: 0 };
    else if (r.boot) { v.boten = v.boten || []; v.boten.push({ soort: r.boot, plek: r.opent, crew: {}, breuk: 0, lading: 0, reisT: 0, reizen: 0, loonBreuk: 0, gevangen: 0 }); }
    else { v.hengels.push(hengel(r.opent, v.hengels.length)); (r.extra || []).forEach(function (x) { v.hengels.push(hengel(x, v.hengels.length)); }); }
    if (r.id === 'ruim') { eco.koel = eco.koel || {}; Object.keys(PLEKKEN).forEach(function (k) { if (PLEKKEN[k].boot && PLEKKEN[k].vis) eco.koel[PLEKKEN[k].vis] = KOEL_FACTOR; }); }
    eco.gebeurtenissen.push({ soort: 'route', stap: r.id, prijs: r.kost, plek: r.opent });
    return { ok: true, stap: r.id, prijs: r.kost };
  }

  // De twee tikken. Geeft wat er gebeurde, zodat de pagina een spatje, een munt of een geluidje kan laten zien.
  // `weer` (678/171, uit storm.js via de pagina): { storm: waait het, wacht: factor op de wachttijd, plek: factor per plek (678/172, een
  // rivaal in je vak, uit rivalen.js) }. Zonder weer: gewoon weer.
  function tik(v, eco, i, weer) {
    var h = v.hengels[i]; if (!h) return null;
    var p = PLEKKEN[h.plek];
    if (weer && weer.storm && p.boot) return { soort: 'storm', plek: h.plek };   // met storm blijft de jol binnen
    if (h.fase === 'klaar') { h.fase = 'wacht'; h.t = wachtTijd(v, h) * ((weer && weer.wacht) || 1) * ((weer && weer.plek && weer.plek[h.plek]) || 1); h.nr++; return { soort: 'uitgeworpen', plek: h.plek }; }
    if (h.fase === 'beet') {
      h.fase = 'klaar'; h.t = 0;
      var n = perVangst(v, h.plek);
      E.voegToe(eco, p.vis, n); v.gevangen[p.vis] = (v.gevangen[p.vis] || 0) + n;
      eco.gebeurtenissen.push({ soort: 'gevangen', goed: p.vis, n: n, plek: h.plek });
      return { soort: 'gevangen', goed: p.vis, n: n, waarde: n * E.prijs(eco, p.vis, 0), plek: h.plek };
    }
    return { soort: 'wacht' };   // te vroeg getikt: niets aan de hand
  }

  // dt seconden: de dobbers, de visser en zijn loon
  function stap(v, eco, dt, weer) {
    var storm = !!(weer && weer.storm);
    v.hengels.forEach(function (h) {
      if (storm && PLEKKEN[h.plek].boot) return;   // de jol ligt binnen: zijn hengels staan stil tot de storm voorbij is
      if (h.fase === 'wacht') { h.t -= dt; if (h.t <= 1e-9) { h.fase = 'beet'; h.t = BEET_GEDULD; eco.gebeurtenissen.push({ soort: 'beet', plek: h.plek }); } }
      else if (h.fase === 'beet') { h.t -= dt; if (h.t <= 1e-9) { h.fase = 'klaar'; h.t = 0; v.los++; eco.gebeurtenissen.push({ soort: 'los', plek: h.plek }); } }
    });
    if (v.visser) visserWerkt(v, eco, dt, 1, true);
    if (!storm) (v.boten || []).forEach(function (b) { bootVaart(b, eco, dt, 1 / ((weer && weer.plek && weer.plek[b.plek]) || 1)); });   // 678/173: een rivaal op zijn visgrond: minder vangst   // met storm blijven de boten in de haven (en de bemanning aan wal, zonder loon)
  }
  // 678/169: een boot met volle bemanning vist; om de `reis` seconden komt hij binnen en verkoopt zijn lading aan de afslag (de helft van
  // de prijs, zoals elke lading aan de afslag). Loon wordt per minuut betaald; kan dat niet, dan blijft hij liggen (geen schuld, geen straf).
  function bootVaart(b, eco, dt, factor) {
    // een grote tijdstap (terugkomen, een trage telefoon) in stukjes, anders telt een boot maar een reis per stap
    if (dt > 5) { var som = { n: 0, munten: 0, ring: 0 }; for (var t = 0; t < dt - 1e-9; t += 5) { var u = bootVaart(b, eco, Math.min(5, dt - t), factor); som.n += u.n; som.munten += u.munten; som.ring += u.ring; } return som; }
    var d = BOTEN[b.soort], p = PLEKKEN[b.plek], uit = { n: 0, munten: 0, ring: 0 };
    if (Object.keys(tekort(b)).length) return uit;
    b.loonBreuk += loonPerMinuut(b) * dt / 60;
    var loon = Math.floor(b.loonBreuk + 1e-9);
    if (loon > 0) {
      if (eco.munten < loon) { b.stil = true; b.loonBreuk = Math.min(b.loonBreuk, loon); return uit; }
      eco.munten -= loon; b.loonBreuk -= loon;
    }
    b.stil = false;
    b.lading += d.perMinuut * factor * dt / 60;
    b.reisT += dt;
    if (b.reisT >= d.reis - 1e-9) {
      b.reisT -= d.reis; b.reizen++;
      var n = Math.floor(b.lading + 1e-9); b.lading -= n;
      if (n > 0) {
        var m = n * Math.max(1, Math.floor(E.prijs(eco, p.vis, 0) * AFSLAG_FACTOR));
        eco.munten += m; eco.verdiend += m; b.gevangen += n; uit.n = n; uit.munten = m;
        eco.gebeurtenissen.push({ soort: 'binnen', boot: b.soort, goed: p.vis, n: n, munten: m });
      }
      if (d.ringElke && b.reizen % d.ringElke === 0) {   // de legende: een vis met een ring, voor de kraam (een toerist betaalt er goed voor)
        E.voegToe(eco, 'ringvis', 1); uit.ring = 1; eco.gebeurtenissen.push({ soort: 'ringvis', boot: b.soort });
      }
    }
    return uit;
  }
  // De visser: alleen als het loon betaald kan worden. Kan het niet, dan wacht hij (geen schuld, geen straf).
  function visserWerkt(v, eco, dt, factor, inVoorraad) {
    var w = v.visser, n = 0, munten = 0;
    w.loonBreuk += VISSER.loonPerMinuut * dt / 60;
    var loon = Math.floor(w.loonBreuk + 1e-9);
    if (loon > 0) { if (eco.munten < loon) { w.loonBreuk = Math.min(w.loonBreuk, loon); return { n: 0, munten: 0, betaald: false }; } eco.munten -= loon; w.loonBreuk -= loon; }
    w.breuk += VISSER.perMinuut * factor * dt / 60;
    while (w.breuk >= 1 - 1e-9) {
      w.breuk -= 1; var goed = VISSER.mengsel[w.rij++ % VISSER.mengsel.length]; n++; w.gevangen++;
      if (inVoorraad) { E.voegToe(eco, goed, 1); eco.gebeurtenissen.push({ soort: 'gevangen', goed: goed, n: 1, plek: 'steiger' }); }
      else munten += Math.max(1, Math.floor(E.prijs(eco, goed, 0) * AFSLAG_FACTOR));   // wat binnenkwam terwijl je weg was: meteen naar de afslag
    }
    if (munten) { eco.munten += munten; eco.verdiend += munten; }
    return { n: n, munten: munten, loon: loon, betaald: true };
  }
  // Wat de visser verdiende terwijl je weg was: hoogstens drie uur, op halve snelheid, alleen het netto bedrag. Geen straf voor wegblijven.
  function terwijlWeg(v, eco, sec) {
    var varend = (v.boten || []).filter(function (b) { return !Object.keys(tekort(b)).length; });
    if ((!v.visser && !varend.length) || !(sec > 0)) return { n: 0, munten: 0, sec: 0 };
    var s = Math.min(sec, WEG_MAX_S), voor = eco.munten, n = 0;
    for (var t = 0; t < s; t += 60) {
      var d = Math.min(60, s - t);
      if (v.visser) n += visserWerkt(v, eco, d, WEG_FACTOR, false).n;
      varend.forEach(function (b) { n += bootVaart(b, eco, d, WEG_FACTOR).n; });   // 678/169: alleen bemande boten, op halve snelheid
    }
    return { n: n, munten: eco.munten - voor, sec: s };
  }
  // De visafslag: koopt een hele soort in een keer, voor de helft van de prijs. Zo bederft er niets als er even geen toeristen zijn.
  function afslag(eco, goed) {
    var lijst = eco.voorraad[goed], m = 0, n = 0; if (!lijst || E.GOEDEREN[goed].soort !== 'vis') return { n: 0, munten: 0 };
    lijst.forEach(function (p) { var st = E.prijs(eco, goed, p.leeftijd); m += p.n * Math.max(st ? 1 : 0, Math.floor(st * AFSLAG_FACTOR)); n += p.n; });
    eco.voorraad[goed] = []; eco.munten += m; eco.verdiend += m;
    eco.gebeurtenissen.push({ soort: 'afslag', goed: goed, n: n, munten: m });
    return { n: n, munten: m };
  }
  return { PERSONEEL: PERSONEEL, BOTEN: BOTEN, tekort: tekort, vaart: vaart, loonPerMinuut: loonPerMinuut, neemAan: neemAan, RUIM_EXTRA: RUIM_EXTRA, KOEL_FACTOR: KOEL_FACTOR, SONAR_FACTOR: SONAR_FACTOR, heeft: heeft, perVangst: perVangst, wachtTijd: wachtTijd, START_MUNTEN: START_MUNTEN, PLEKKEN: PLEKKEN, ROUTE: ROUTE, VISSER: VISSER, BEET_GEDULD: BEET_GEDULD, WEG_MAX_S: WEG_MAX_S, WEG_FACTOR: WEG_FACTOR, AFSLAG_FACTOR: AFSLAG_FACTOR,
    nieuw: nieuw, plekkenOpen: plekkenOpen, volgende: volgende, magKopen: magKopen, koopVolgende: koopVolgende, tik: tik, stap: stap, terwijlWeg: terwijlWeg, afslag: afslag };
});
