// Stormhaven, de receptenmotor voor de levels (678/177). Pure functies, geen DOM, geen klok, geen toeval.
//
// Zoals de eigenaar het beschreef: een level is een RECEPT van zeven onderdelen -- water, seizoen, dag of nacht, rivaal, storm, beperking en
// doel -- samen 5 x 4 x 2 x 6 x 2 x 5 x 4 = 9600 combinaties. De CODE stelt het recept samen (hier), de AI schrijft alleen de tekst erbij
// (later, op het rek), en de PROEFSPELER keurt af wat te makkelijk of onmogelijk is (tools/stormhaven/vaste-levels.js met haven-proef.js).
// Uit het doel en de rivaal volgt de soort level: vangstlevel, verkooplevel, verdedigingslevel, dorpsmarkt, baasgevecht of legendelevel.
//
// Een level speelt op de gewone haven (dezelfde regels als het vrije spel), alleen met een vaste beginstand: de route staat al op de stap
// van het water, en die kun je in het level niet verder kopen. Er is GEEN aftelklok: een level is af als het doel gehaald is.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak(require('./economie.js'), require('./kant.js'), require('./toeristen.js'), require('./storm.js'), require('./rivalen.js'), require('./restaurants.js'));
  else wortel.StormRecepten = maak(wortel.StormEconomie, wortel.StormKant, wortel.StormToeristen, wortel.StormStorm, wortel.StormRivalen, wortel.StormRestaurants);
})(typeof self !== 'undefined' ? self : this, function (E, K, T, S, R, Z) {
  'use strict';
  var DIM = {
    water: ['kant', 'ijsselmeer', 'wad', 'kust', 'noordzee'],
    seizoen: ['lente', 'zomer', 'herfst', 'winter'],
    tijd: ['dag', 'nacht'],
    rivaal: ['geen', 'sjoerd', 'gerrit', 'jansen', 'tjitske', 'visbaron'],
    storm: ['nee', 'ja'],
    beperking: ['geen', 'geenAfslag', 'geenVuurpijl', 'prijsLaag', 'geenZaken'],
    doel: ['vangst', 'verkoop', 'verdediging', 'markt'],
  };
  var VOLGORDE = ['water', 'seizoen', 'tijd', 'rivaal', 'storm', 'beperking', 'doel'];
  var AANTAL = VOLGORDE.reduce(function (t, k) { return t * DIM[k].length; }, 1);   // 9600

  // Elk water: tot welke stap van de route het level al gebouwd is, met welke munten je begint, de vis van dat water en de maat van het doel.
  var WATER = {
    kant:       { naam: 'Aan de kant',            stap: 'visser',  munten: 80,    vis: 'snoekbaars', boot: null,     maat: 1, vangst: 1 },
    ijsselmeer: { naam: 'Het IJsselmeer',         stap: 'motor',   munten: 400,   vis: 'schol',      boot: null,     maat: 2, vangst: 2 },
    wad:        { naam: 'De Waddenzee',           stap: 'ruim',    munten: 800,   vis: 'garnaal',    boot: null,     maat: 3, vangst: 5 },
    kust:       { naam: 'De Noordzee-kust',       stap: 'sonar',   munten: 1500,  vis: 'zeebaars',   boot: null,     maat: 4, vangst: 3 },
    noordzee:   { naam: 'De diepe Noordzee',      stap: 'vrouwe',  munten: 20000, vis: 'ringvis',    boot: 'vrouwe', maat: 12, vangst: 1 },
  };
  var SEIZOEN = {   // factor op de wachttijd per plek (onder 1 = bijt sneller)
    lente:  { naam: 'lente',  plek: { havenhoofd: 0.8, open: 0.8 } },
    zomer:  { naam: 'zomer',  plek: { rietkant: 0.8, kust: 0.8 } },
    herfst: { naam: 'herfst', plek: { diep: 0.8, geul: 0.8, trog: 0.8 } },
    winter: { naam: 'winter', plek: { kade: 1.4, havenhoofd: 1.4, rietkant: 1.6, open: 0.7 } },
  };
  var NACHT = { plek: { kade: 1.3, havenhoofd: 1.3, nacht: 0.8 }, dag: { nacht: 3 }, drukte: 0.6 };   // 's nachts minder toeristen; tong bijt alleen goed in het donker
  var BEPERKING = {
    geen: 'Geen beperking.', geenAfslag: 'De visafslag is dicht.', geenVuurpijl: 'Er zijn geen vuurpijlen.',
    prijsLaag: 'De kraam verkoopt alleen voor de lage prijs.', geenZaken: 'Je kunt geen zaken kopen of verbeteren.',
  };
  // De maat van een doel, per water keer `maat`.
  var DOEL = { vangst: 30, verkoop: 600, verdediging: 2, markt: 25 };

  function recept(nr) {
    nr = ((Math.floor(nr) % AANTAL) + AANTAL) % AANTAL;
    var r = { nr: nr }, rest = nr;
    for (var i = VOLGORDE.length - 1; i >= 0; i--) { var k = VOLGORDE[i], n = DIM[k].length; r[k] = DIM[k][rest % n]; rest = Math.floor(rest / n); }
    return r;
  }
  function nummer(r) { return VOLGORDE.reduce(function (t, k) { return t * DIM[k].length + DIM[k].indexOf(r[k]); }, 0); }
  function routeI(id) { for (var i = 0; i < K.ROUTE.length; i++) if (K.ROUTE[i].id === id) return i; return -1; }
  function idsTot(stap) { return K.ROUTE.slice(0, routeI(stap) + 1).map(function (x) { return x.id; }); }

  // Kan dit recept bestaan? (de proefspeler hoeft dit niet eens te proberen). Geeft een reden of null.
  function onmogelijk(r) {
    var w = WATER[r.water];
    if (r.rivaal !== 'geen') { var vak = R.VAKKEN[R.RIVALEN[r.rivaal].vak]; if (routeI(vak.vanaf) > routeI(w.stap)) return 'deze rivaal vist niet op dit water'; }
    if (r.doel === 'verdediging' && r.rivaal === 'geen') return 'verdedigen zonder rivaal kan niet';
    if (r.doel === 'markt' && r.beperking === 'geenZaken') return 'een dorpsmarkt zonder zaken kan niet';
    if (r.doel === 'verdediging' && r.beperking === 'geenVuurpijl' && r.water !== 'noordzee' && routeI(R.TOREN.vanaf) > routeI(w.stap)) return 'zonder vuurpijl en zonder toren kun je niemand wegjagen';
    return null;
  }
  function soortLevel(r) {
    if (r.doel === 'verdediging') return r.rivaal === 'visbaron' ? 'baasgevecht' : 'verdedigingslevel';
    if (r.doel === 'vangst') return r.water === 'noordzee' ? 'legendelevel' : 'vangstlevel';
    return r.doel === 'markt' ? 'dorpsmarkt' : 'verkooplevel';
  }
  var SOORT_NAAM = { vangstlevel: 'Vangst', verkooplevel: 'Verkoop', verdedigingslevel: 'Verdediging', dorpsmarkt: 'Dorpsmarkt', baasgevecht: 'Baasgevecht', legendelevel: 'Legende' };

  // Het level zelf: het recept plus wat je moet halen en hoe het weer is. De tekst is een sjabloon; de AI mag hem later mooier maken.
  function bouw(nr, schaal) {
    var r = recept(nr), w = WATER[r.water], soort = soortLevel(r), f = schaal || 1;
    var doel = { soort: r.doel };
    if (r.doel === 'vangst') { doel.goed = w.vis; doel.n = w.vis === 'ringvis' ? 1 : Math.max(5, Math.round(DOEL.vangst * w.vangst * f)); }
    else if (r.doel === 'verkoop') doel.n = Math.round(DOEL.verkoop * w.maat * f);
    else if (r.doel === 'verdediging') doel.n = DOEL.verdediging;
    else doel.n = Math.max(5, Math.round(DOEL.markt * f));
    var plek = {}, zet = function (m) { Object.keys(m).forEach(function (p) { plek[p] = (plek[p] || 1) * m[p]; }); };
    zet(SEIZOEN[r.seizoen].plek); zet(r.tijd === 'nacht' ? NACHT.plek : NACHT.dag);
    return { nr: r.nr, recept: r, soort: soort, naam: SOORT_NAAM[soort] + ': ' + w.naam, doel: doel, plek: plek,
      drukte: r.tijd === 'nacht' ? NACHT.drukte : 1, onmogelijk: onmogelijk(r), tekst: tekst(r, doel) };
  }
  function doelTekst(doel) {
    if (doel.soort === 'vangst') return doel.goed === 'ringvis' ? 'Vang de ringvis uit de sage.' : 'Vang ' + doel.n + ' ' + E.GOEDEREN[doel.goed].naam.toLowerCase() + '.';
    if (doel.soort === 'verkoop') return 'Verdien ' + doel.n + ' munten aan de kraam.';
    if (doel.soort === 'verdediging') return 'Jaag de rivaal ' + doel.n + ' keer weg.';
    return 'Verkoop ' + doel.n + ' gerechten op de dorpsmarkt.';
  }
  function tekst(r, doel) {
    var t = WATER[r.water].naam + ', ' + SEIZOEN[r.seizoen].naam + ', ' + (r.tijd === 'nacht' ? 'bij nacht' : 'overdag') + '. ' + doelTekst(doel);
    if (r.rivaal !== 'geen') t += ' ' + R.RIVALEN[r.rivaal].naam + ' vist in de buurt.';
    if (r.storm === 'ja') t += ' Er is storm voorspeld.';
    if (r.beperking !== 'geen') t += ' ' + BEPERKING[r.beperking];
    return t;
  }

  // De beginstand van een level: de gewone stand van de haven, opgebouwd tot de stap van het water.
  function beginStand(level) {
    var r = level.recept, w = WATER[r.water], eco = E.nieuw(10 * 1000 * 1000), v = K.nieuw(), t = T.nieuw(), st = S.nieuw(), rs = R.nieuw(), rz = Z.nieuw();
    while (K.volgende(v) && routeI(K.volgende(v).id) <= routeI(w.stap)) {
      K.koopVolgende(v, eco); var i = (v.boten || []).length - 1;
      if (i >= 0) Object.keys(K.tekort(v.boten[i])).forEach(function (rol) { while (K.tekort(v.boten[i])[rol]) K.neemAan(v, eco, i, rol); });
    }
    if (w.boot) v.boten = v.boten.filter(function (b) { return b.soort === w.boot; });   // op de diepe Noordzee alleen het eindschip
    eco.munten = w.munten; eco.verdiend = 0; eco.gebeurtenissen = [];
    var ids = idsTot(w.stap);
    // alleen de rivaal van dit recept: de andere vakken zijn van jou
    Object.keys(R.VAKKEN).forEach(function (k) { if (r.rivaal === 'geen' || R.RIVALEN[r.rivaal].vak !== k) rs.boeien[k] = true; });
    if (r.rivaal !== 'geen') rs.riv[r.rivaal].klok = R.RIVALEN[r.rivaal].eerste - 30;   // hij komt na een halve minuut
    if (r.doel === 'markt') ['kibbeling', 'rokerij'].forEach(function (z) { if (ids.indexOf(Z.ZAKEN[z].vanaf) >= 0) rz.zaken[z] = { breuk: 0, gemaakt: 0, niveau: 0 }; });
    if (r.storm === 'ja') st.klok = S.EERSTE_S - S.WAARSCHUW_S - 60;   // de storm komt na een minuut
    t.stap = v.stap; t.bekend = Object.keys(T.SOORTEN); t.drukte = (1 + 0.4 * v.stap) * level.drukte;
    if (r.beperking === 'prijsLaag') t.stand = 'laag';
    return { eco: eco, v: v, t: t, st: st, rs: rs, rz: rz, ids: ids, teller: 0 };
  }
  // Mag de speler dit in dit level? (de knoppen van de pagina en de proefspeler vragen het hier)
  function mag(level, wat) {
    var b = level.recept.beperking;
    if (wat === 'route') return false;   // in een level koop je de route niet verder
    if (wat === 'afslag') return b !== 'geenAfslag';
    if (wat === 'vuurpijl') return b !== 'geenVuurpijl';
    if (wat === 'prijs') return b !== 'prijsLaag';
    if (wat === 'zaken') return b !== 'geenZaken';
    if (wat === 'boei') return level.doel.soort !== 'verdediging';   // met een boei zou de rivaal nooit meer komen
    return true;
  }
  // Het doel tellen, uit de gebeurtenissen van een tik. Geeft de nieuwe stand van de teller.
  function tel(level, teller, gebeurtenissen) {
    var d = level.doel;
    gebeurtenissen.forEach(function (g) {
      if (d.soort === 'vangst') { if (d.goed === 'ringvis' ? g.soort === 'ringvis' : ((g.soort === 'gevangen' || g.soort === 'binnen') && g.goed === d.goed)) teller += d.goed === 'ringvis' ? 1 : g.n; }
      else if (d.soort === 'verkoop') { if (g.soort === 'klant') teller += g.munten; }
      else if (d.soort === 'verdediging') { if (g.soort === 'rivaal-weg' && (g.door === 'vuurpijl' || g.door === 'toren')) teller += 1; }
      else if (g.soort === 'klant' && E.GOEDEREN[g.goed] && E.GOEDEREN[g.goed].bereid) teller += g.stuks || 1;
    });
    return teller;
  }
  function weer(level, sta) { var p = R.plekWacht(sta.rs), m = Object.assign({}, level.plek); Object.keys(p).forEach(function (k) { m[k] = (m[k] || 1) * p[k]; }); return { storm: S.stormt(sta.st), wacht: S.wachtFactor(sta.st), plek: m }; }
  // Een tik van het level: dezelfde volgorde als het vrije spel. Geeft de nieuwe gebeurtenissen (en telt het doel).
  function stap(level, sta, dt) {
    var w = weer(level, sta), r = level.recept;
    K.stap(sta.v, sta.eco, dt, w); T.stap(sta.t, sta.eco, dt, w);
    S.stap(sta.st, sta.eco, dt, r.storm === 'ja');
    if (!w.storm) R.stap(sta.rs, sta.eco, dt, sta.ids);
    Z.stap(sta.rz, sta.eco, dt); E.stap(sta.eco, dt);
    // alles wat er sinds de vorige keer gebeurde telt een keer (ook een tik van de speler tussen twee stappen in)
    var g = sta.eco.gebeurtenissen.filter(function (x) { return !x.geteld; }); g.forEach(function (x) { x.geteld = true; });
    sta.teller = tel(level, sta.teller, g);
    return g;
  }
  function af(level, sta) { return sta.teller >= level.doel.n; }

  return { DIM: DIM, VOLGORDE: VOLGORDE, AANTAL: AANTAL, WATER: WATER, SEIZOEN: SEIZOEN, BEPERKING: BEPERKING, DOEL: DOEL,
    recept: recept, nummer: nummer, onmogelijk: onmogelijk, soortLevel: soortLevel, bouw: bouw, doelTekst: doelTekst, beginStand: beginStand,
    mag: mag, tel: tel, weer: weer, stap: stap, af: af, idsTot: idsTot };
});
