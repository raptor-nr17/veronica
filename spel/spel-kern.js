// Stormhaven: de spelregels (678/151, uitgebreid in 678/154). Pure functies, geen DOM, geen Math.random en geen klok: dezelfde level +
// dezelfde zetten = hetzelfde spel. Daardoor kan level-check.js een level ZELF spelen en kan een test het hele spel in node draaien.
//
// Rooster: vakjes. De vaargeul (pad) loopt van de bovenrand (het meer) naar de onderrand (de haven). Een vijand schuift langs het pad;
// haalt hij het einde, dan kost dat ankers (levens). Torens staan op vakjes die geen pad zijn en kunnen twee keer verbeterd worden.
// Daarnaast drie wapens met een eigen laadtijd: de bliksemslag, de zandzakken en het noodsignaal (678/158).
// 678/158: acht torens (ook Visnetten en de Visafslag, die geld verdient), dertien vijanden waarvan vier bazen, en de eindeloze storm.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.SpelKern = maak();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TICK = 0.1; // seconden per stap; vast, anders is een proefspel niet herhaalbaar
  var MAX_NIVEAU = 3;
  var VERKOOP_DEEL = 0.7;
  // 678/159: de spelregels zijn EEN kern voor meer spellen (Stormhaven, het vissersspel): maakKern(D) krijgt de torens, vijanden en
  // wapens van een spel. Hieronder eerst de gegevens van Stormhaven; de kern zelf staat in maakKern.

  // De torens. Elke waarde is een rij van drie: niveau 1, 2 en 3. kost[0] = bouwen, kost[1] en kost[2] = de verbeteringen.
  //   soort  enkel  = een doel, de verste
  //          vlak   = een doel, schade in een straal rond de inslag
  //          keten  = een doel en daarna springt het naar de dichtstbijzijnde volgende (negeert pantser)
  //          duw    = iedereen in bereik een stuk terug langs het pad
  //          aura   = iedereen in bereik, elke tik een beetje (schade per seconde)
  //          inkomen = schiet niet, verdient na elke golf munten (678/158)
  var TORENS = {
    vuurtoren: { naam: 'Vuurtoren', icoon: '🗼', soort: 'enkel', kost: [50, 60, 90], bereik: [2.6, 2.9, 3.3], schade: [7, 12, 20], herlaad: [0.8, 0.7, 0.6],
      ziet: true, uitleg: 'Een lichtbundel op de verste golf. Ziet ook golven in de mist (en laat die zien aan de andere torens).' },
    dijkwerker: { naam: 'Dijkwerker', icoon: '🧱', soort: 'enkel', kost: [40, 50, 70], bereik: [1.9, 2.1, 2.4], schade: [2, 3, 5], herlaad: [1.0, 0.9, 0.8],
      rem: [0.45, 0.55, 0.65], remDuur: 1.5, uitleg: 'Remt een golf af. Werkt niet op ijsschotsen.' },
    kanon: { naam: 'Scheepskanon', icoon: '💣', soort: 'vlak', kost: [80, 80, 120], bereik: [2.4, 2.6, 2.9], schade: [14, 22, 34], herlaad: [1.6, 1.45, 1.3],
      straal: [0.9, 1.1, 1.3], uitleg: 'Een kogel met een plons: raakt alles rond de inslag. Ziet niets in de mist.' },
    molen: { naam: 'Windmolen', icoon: '🌬️', soort: 'duw', kost: [70, 70, 100], bereik: [2.0, 2.2, 2.5], schade: [1, 2, 3], herlaad: [2.2, 2.0, 1.8],
      duw: [0.6, 0.8, 1.0], uitleg: 'Blaast alle golven in bereik een stuk terug. Een baas maar half zo ver.' },
    bliksem: { naam: 'Stormvanger', icoon: '⚡', soort: 'keten', kost: [100, 100, 150], bereik: [2.8, 3.1, 3.4], schade: [10, 16, 24], herlaad: [1.3, 1.15, 1.0],
      keten: [3, 4, 5], ketenBereik: 1.5, uitleg: 'Bliksem die van golf naar golf springt en dwars door pantser gaat.' },
    gemaal: { naam: 'Gemaal', icoon: '⚙️', soort: 'aura', kost: [90, 90, 130], bereik: [1.6, 1.8, 2.0], schade: [6, 10, 16], herlaad: [0, 0, 0],
      uitleg: 'Pompt het water weg: elke golf in de buurt verliest kracht, de hele tijd.' },
    // 678/158
    netten: { naam: 'Visnetten', icoon: '🕸️', soort: 'enkel', kost: [60, 60, 90], bereik: [1.8, 2.0, 2.3], schade: [1, 2, 3], herlaad: [1.8, 1.6, 1.4],
      rem: [0.85, 0.9, 0.95], remDuur: 1.2, nietBaas: true, uitleg: 'Houdt een golf even bijna stil in de netten. Werkt niet op ijsschotsen en bazen.' },
    visafslag: { naam: 'Visafslag', icoon: '🐟', soort: 'inkomen', kost: [90, 80, 110], bereik: [0, 0, 0], schade: [0, 0, 0], herlaad: [0, 0, 0],
      inkomen: [15, 25, 40], uitleg: 'Schiet niet, maar verdient na elke gebroken golf munten. Hoe eerder gebouwd, hoe meer hij opbrengt.' },
  };
  var TOREN_VOLGORDE = ['vuurtoren', 'dijkwerker', 'kanon', 'molen', 'bliksem', 'gemaal', 'netten', 'visafslag'];

  // De vijanden. hp is een factor op de kracht van de groep; levens = wat hij kost als hij de haven haalt.
  var VIJANDEN = {
    golf: { naam: 'Stormgolf', hp: 1, snelheid: 1.0, pantser: 0, beloning: 5, levens: 1, kleur: '#ffffff' },
    schuimkop: { naam: 'Schuimkop', hp: 0.5, snelheid: 1.8, pantser: 0, beloning: 4, levens: 1, kleur: '#d9f3ff' },
    vloedgolf: { naam: 'Vloedgolf', hp: 3, snelheid: 0.65, pantser: 3, beloning: 12, levens: 2, kleur: '#7cc4ef' },
    druppels: { naam: 'Spatwater', hp: 0.25, snelheid: 1.3, pantser: 0, beloning: 1, levens: 1, kleur: '#bde7ff', klein: true },
    ijsschots: { naam: 'IJsschots', hp: 2, snelheid: 0.8, pantser: 5, beloning: 10, levens: 2, kleur: '#e8fbff', remImmuun: true },
    mist: { naam: 'Mistbank', hp: 1, snelheid: 1.1, pantser: 0, beloning: 8, levens: 1, kleur: '#c9ced6', verborgen: true },
    breker: { naam: 'Brekende golf', hp: 1.4, snelheid: 1.0, pantser: 1, beloning: 6, levens: 1, kleur: '#9fd8ff', splitst: { soort: 'schuimkop', aantal: 2, hp: 0.4 } },
    stormkoning: { naam: 'Stormkoning', hp: 25, snelheid: 0.5, pantser: 4, beloning: 100, levens: 5, kleur: '#5b6cff', baas: true,
      roept: { soort: 'schuimkop', aantal: 2, elke: 4, hp: 0.5 } },
    springvloed: { naam: 'Springvloed', hp: 40, snelheid: 0.4, pantser: 6, beloning: 150, levens: 8, kleur: '#2f5fd0', baas: true, remImmuun: true, herstel: 0.02 },
    // 678/158
    windhoos: { naam: 'Windhoos', hp: 0.8, snelheid: 1.6, pantser: 0, beloning: 7, levens: 1, kleur: '#b8f0e0', ontwijk: 3 },
    slijkstroom: { naam: 'Slijkstroom', hp: 3.5, snelheid: 0.7, pantser: 2, beloning: 14, levens: 2, kleur: '#8a7a5a', heelt: { straal: 1.3, deel: 0.03 } },
    mistreus: { naam: 'Mistreus', hp: 30, snelheid: 0.45, pantser: 3, beloning: 120, levens: 6, kleur: '#8a93a6', baas: true, verborgen: true,
      roept: { soort: 'mist', aantal: 2, elke: 5, hp: 0.5 } },
    ijskoning: { naam: 'IJskoning', hp: 45, snelheid: 0.4, pantser: 7, beloning: 160, levens: 8, kleur: '#bfefff', baas: true, remImmuun: true,
      roept: { soort: 'ijsschots', aantal: 1, elke: 6, hp: 0.4 } },
  };
  // De bijzonderheden in gewone taal, voor de intro van een level (678/158).
  var VIJAND_UITLEG = {
    golf: 'gewoon', schuimkop: 'snel', vloedgolf: 'traag, met pantser', druppels: 'kleine zwermen', ijsschots: 'pantser, laat zich niet remmen',
    mist: 'alleen te zien in het licht van een vuurtoren', breker: 'valt uiteen in schuimkoppen', stormkoning: 'roept schuimkoppen te hulp',
    springvloed: 'herstelt zich onderweg', windhoos: 'ontwijkt elk derde schot', slijkstroom: 'herstelt de golven om zich heen',
    mistreus: 'onzichtbaar zonder vuurtoren, roept mistbanken', ijskoning: 'dik pantser, roept ijsschotsen',
  };

  // De wapens: tik op het veld waar het moet. laad = laadtijd in seconden; klaar na `eerst` seconden in een level.
  var WAPENS = {
    bliksemslag: { naam: 'Bliksemslag', icoon: '🌩️', effect: 'klap', laad: 35, eerst: 10, straal: 1.6, schade: 60, uitleg: 'Een flinke klap op een plek naar keuze, dwars door pantser.' },
    zandzakken: { naam: 'Zandzakken', icoon: '🛟', effect: 'rem', laad: 45, eerst: 15, straal: 1.5, rem: 0.7, duur: 6, uitleg: 'Zes seconden lang komt er bijna niets door op die plek. Werkt op alles.' },
    noodsignaal: { naam: 'Noodsignaal', icoon: '🎆', effect: 'snel', laad: 50, eerst: 20, duur: 8, factor: 2, direct: true, uitleg: 'Acht seconden lang laden alle torens twee keer zo snel.' },
  };

  var BONUS_NA_GOLF = 25;
  // 678/158: zonder de twee nieuwe torens is de volgorde precies die van 678/154 (de oude levels blijven even zwaar).
  var BOT_VOLGORDE = ['vuurtoren', 'kanon', 'dijkwerker', 'visafslag', 'vuurtoren', 'bliksem', 'netten', 'gemaal', 'kanon', 'molen', 'vuurtoren', 'bliksem', 'kanon', 'gemaal'];
  var EINDELOOS = { mix: ['golf', 'schuimkop', 'vloedgolf', 'druppels', 'windhoos', 'mist', 'ijsschots', 'breker', 'slijkstroom'], zwerm: 'druppels',
    bazen: ['stormkoning', 'mistreus', 'ijskoning', 'springvloed'], gewoon: 'golf', naam: 'De eindeloze storm',
    intro: 'De storm stopt niet meer. Elke vijfde golf komt een baas. Hoe ver kom je? Je beste score blijft op dit toestel.',
    zinnen: ['De storm houdt aan.', 'De wind draait weer.', 'Het water stijgt verder.', 'Nog harder nu.'], baasZin: 'Een baas komt eraan. Houd stand.' };
  var STORM = { TORENS: TORENS, TOREN_VOLGORDE: TOREN_VOLGORDE, VIJANDEN: VIJANDEN, VIJAND_UITLEG: VIJAND_UITLEG, WAPENS: WAPENS,
    BONUS_NA_GOLF: BONUS_NA_GOLF, BOT_VOLGORDE: BOT_VOLGORDE, EINDELOOS: EINDELOOS };

  function maakKern(D) {
  var TORENS = D.TORENS, TOREN_VOLGORDE = D.TOREN_VOLGORDE, VIJANDEN = D.VIJANDEN, VIJAND_UITLEG = D.VIJAND_UITLEG || {}, WAPENS = D.WAPENS;
  var BONUS_NA_GOLF = D.BONUS_NA_GOLF || 25, BOT_VOLGORDE = D.BOT_VOLGORDE || TOREN_VOLGORDE, AAS = D.AAS || null, AAS_BONUS = D.AAS_BONUS || 1.6;
  var TEKST = D.TEKST || {}; // 678/159: zinnen die per spel anders heten (de standaard is Stormhaven)
  var T_PAD = TEKST.opPad || 'daar stroomt de golf', T_BEZET = TEKST.bezet || 'daar staat al een toren', T_GOLF = TEKST.alleenTijdensGolf || 'alleen tijdens een golf';

  function kopie(o) { return JSON.parse(JSON.stringify(o)); }

  // Oude golven ({aantal, hp, snelheid, tussen}) en nieuwe ({groepen: [...]}) worden hier dezelfde vorm: een rij groepen.
  function groepenVan(g) {
    if (g && Array.isArray(g.groepen)) return g.groepen;
    return [{ soort: 'golf', aantal: g.aantal, hp: g.hp, tussen: g.tussen, snelheid: g.snelheid }];
  }

  function nieuwSpel(level) {
    var bezet = {};
    level.pad.forEach(function (p) { bezet[p[0] + ',' + p[1]] = 'pad'; });
    var lengte = level.pad.length - 1;
    return {
      level: level, breedte: level.breedte, hoogte: level.hoogte, pad: level.pad, lengte: lengte,
      munten: level.startMunten, levens: level.levens, maxLevens: level.levens,
      golf: 0, status: 'bouwen',          // bouwen | golf | gewonnen | verloren
      torens: [], vijanden: [], bezet: bezet, rij: [], volgnr: 0, torenNr: 0,
      tijd: 0, golfTijd: 0, gebeurtenissen: [], zand: [],
      wapens: maakWapens(), snelTot: 0,
      gedood: 0, gelekt: 0, verdiend: 0,
    };
  }

  function maakWapens() { var w = {}; Object.keys(WAPENS).forEach(function (k) { w[k] = { klaar: WAPENS[k].eerst }; }); return w; }

  function torenToegestaan(s, soort) {
    var lijst = s.level.torens;
    return !Array.isArray(lijst) || lijst.indexOf(soort) >= 0;
  }

  function magBouwen(s, x, y, soort) {
    var t = TORENS[soort];
    if (!t) return 'onbekende toren';
    if (!torenToegestaan(s, soort)) return 'deze toren is hier nog niet te bouwen';
    if (s.status === 'gewonnen' || s.status === 'verloren') return 'het spel is voorbij';
    if (x < 0 || y < 0 || x >= s.breedte || y >= s.hoogte || x !== Math.floor(x) || y !== Math.floor(y)) return 'buiten het veld';
    if (s.bezet[x + ',' + y]) return s.bezet[x + ',' + y] === 'pad' ? T_PAD : T_BEZET;
    if (s.munten < t.kost[0]) return 'te weinig munten';
    return null;
  }

  function bouw(s, x, y, soort) {
    var reden = magBouwen(s, x, y, soort);
    if (reden) return { ok: false, reden: reden };
    var t = TORENS[soort];
    s.munten -= t.kost[0];
    s.bezet[x + ',' + y] = 'toren';
    var toren = { id: ++s.torenNr, x: x, y: y, soort: soort, niveau: 1, klaar: 0, besteed: t.kost[0] };
    if (t.aas && AAS) toren.aas = AAS[0];   // 678/159: een visser met een hengel begint met het eerste aas
    s.torens.push(toren);
    s.gebeurtenissen.push({ soort: 'gebouwd', toren: soort, x: x, y: y });
    return { ok: true, toren: toren };
  }

  function torenOp(s, x, y) {
    for (var i = 0; i < s.torens.length; i++) if (s.torens[i].x === x && s.torens[i].y === y) return s.torens[i];
    return null;
  }

  // 678/159: het aas van een visser wisselen (gratis, ook tijdens een ronde). Een vis die van dat aas houdt, bijt beter.
  function zetAas(s, x, y, aas) {
    var t = torenOp(s, x, y);
    if (!t) return { ok: false, reden: 'daar staat geen visser' };
    if (!TORENS[t.soort].aas || !AAS || AAS.indexOf(aas) < 0) return { ok: false, reden: 'dit aas past hier niet' };
    t.aas = aas; s.gebeurtenissen.push({ soort: 'aas', x: x, y: y, aas: aas });
    return { ok: true };
  }
  function aasF(t, e) { var l = VIJANDEN[e.soort].lust; return t.aas && l && l.indexOf(t.aas) >= 0 ? AAS_BONUS : 1; }

  function verbeterKost(t) { return t.niveau >= MAX_NIVEAU ? null : TORENS[t.soort].kost[t.niveau]; }

  function verbeter(s, x, y) {
    var t = torenOp(s, x, y);
    if (!t) return { ok: false, reden: 'daar staat geen toren' };
    if (s.status === 'gewonnen' || s.status === 'verloren') return { ok: false, reden: 'het spel is voorbij' };
    var k = verbeterKost(t);
    if (k === null) return { ok: false, reden: 'deze toren is al op het hoogste niveau' };
    if (s.munten < k) return { ok: false, reden: 'te weinig munten' };
    s.munten -= k; t.niveau += 1; t.besteed += k;
    s.gebeurtenissen.push({ soort: 'verbeterd', toren: t.soort, x: x, y: y, niveau: t.niveau });
    return { ok: true, toren: t };
  }

  function verkoopWaarde(t) { return Math.floor(t.besteed * VERKOOP_DEEL); }

  function verkoop(s, x, y) {
    var t = torenOp(s, x, y);
    if (!t) return { ok: false, reden: 'daar staat geen toren' };
    if (s.status === 'gewonnen' || s.status === 'verloren') return { ok: false, reden: 'het spel is voorbij' };
    var w = verkoopWaarde(t);
    s.munten += w; s.torens.splice(s.torens.indexOf(t), 1); delete s.bezet[x + ',' + y];
    s.gebeurtenissen.push({ soort: 'verkocht', toren: t.soort, x: x, y: y, munten: w });
    return { ok: true, munten: w };
  }

  // De rij van een golf: wie wanneer (seconden na de start) binnenkomt. Groepen na elkaar, met een korte adempauze ertussen.
  function maakRij(g) {
    var rij = [], t = 0;
    groepenVan(g).forEach(function (gr, i) {
      if (i > 0) t += (typeof gr.vertraging === 'number' ? gr.vertraging : 1.5);
      for (var n = 0; n < gr.aantal; n++) {
        rij.push({ t: t, soort: gr.soort || 'golf', hp: gr.hp, snelheid: gr.snelheid || 1 });
        t += gr.tussen;
      }
    });
    return rij;
  }

  function startGolf(s) {
    if (s.status !== 'bouwen') return false;
    var g = s.level.golven[s.golf];
    if (!g) return false;
    s.golf += 1;
    s.status = 'golf';
    s.golfTijd = 0;
    s.rij = maakRij(g);
    var baas = groepenVan(g).filter(function (gr) { return VIJANDEN[gr.soort] && VIJANDEN[gr.soort].baas; }).map(function (gr) { return gr.soort; });
    s.gebeurtenissen.push({ soort: 'golf', nr: s.golf, tekst: g.tekst || '', baas: baas[0] || null });
    return true;
  }

  // Positie in vakjes langs het pad (afstand 0 = midden van het eerste vak).
  function plek(s, afstand) {
    var n = s.pad.length - 1;
    if (afstand <= 0) return { x: s.pad[0][0], y: s.pad[0][1] };
    if (afstand >= n) return { x: s.pad[n][0], y: s.pad[n][1] };
    var i = Math.floor(afstand), f = afstand - i;
    return { x: s.pad[i][0] + (s.pad[i + 1][0] - s.pad[i][0]) * f, y: s.pad[i][1] + (s.pad[i + 1][1] - s.pad[i][1]) * f };
  }

  function nieuweVijand(s, soort, hp, snelheidFactor, afstand) {
    var v = VIJANDEN[soort] || VIJANDEN.golf;
    var max = Math.max(1, Math.round(hp * v.hp));
    var e = { id: ++s.volgnr, soort: soort, afstand: afstand || 0, hp: max, maxHp: max, snelheid: v.snelheid * (snelheidFactor || 1),
      remTot: 0, rem: 0, roepT: 0 };
    s.vijanden.push(e);
    if (v.baas) s.gebeurtenissen.push({ soort: 'baas', vijand: soort, id: e.id });
    return e;
  }

  function afstand2(a, x, y) { var dx = a.x - x, dy = a.y - y; return dx * dx + dy * dy; }

  // Een vijand in de mist is alleen te raken als een vuurtoren hem in zijn licht heeft.
  function zichtbaar(s, e, p) {
    if (!VIJANDEN[e.soort].verborgen) return true;
    for (var i = 0; i < s.torens.length; i++) {
      var t = s.torens[i], d = TORENS[t.soort];
      if (d.ziet && afstand2(p, t.x, t.y) <= d.bereik[t.niveau - 1] * d.bereik[t.niveau - 1]) return true;
    }
    return false;
  }

  function raak(s, e, schade, doorPantser) {
    var v = VIJANDEN[e.soort];
    if (v.ontwijk) { e.raakN = (e.raakN || 0) + 1; if (e.raakN % v.ontwijk === 0) { s.gebeurtenissen.push({ soort: 'ontweken', id: e.id }); return 0; } }
    var echt = doorPantser ? schade : Math.max(1, schade - (v.pantser || 0));
    e.hp -= echt;
    return echt;
  }

  function remAf(s, e, rem, duur) {
    if (VIJANDEN[e.soort].remImmuun) return false;
    e.rem = Math.max(e.rem && s.tijd < e.remTot ? e.rem : 0, rem); e.remTot = s.tijd + duur;
    return true;
  }

  function stapEen(s) {
    if (s.status !== 'golf') return;
    s.tijd += TICK; s.golfTijd += TICK;
    var i, j, e, p, v;
    // binnenkomen
    while (s.rij.length && s.rij[0].t <= s.golfTijd + 1e-9) {
      var r = s.rij.shift();
      nieuweVijand(s, r.soort, r.hp, r.snelheid, 0);
    }
    // wapens laden
    for (var w in s.wapens) if (s.wapens[w].klaar > 0) s.wapens[w].klaar = Math.max(0, s.wapens[w].klaar - TICK);
    s.zand = s.zand.filter(function (z) { return z.tot > s.tijd; });
    // bewegen (en bazen die hulp roepen, herstellen)
    var eind = s.lengte;
    for (i = s.vijanden.length - 1; i >= 0; i--) {
      e = s.vijanden[i]; v = VIJANDEN[e.soort];
      var f = s.tijd < e.remTot ? (1 - e.rem) : 1;
      p = plek(s, e.afstand);
      for (j = 0; j < s.zand.length; j++) if (afstand2(p, s.zand[j].x, s.zand[j].y) <= s.zand[j].straal * s.zand[j].straal) f = Math.min(f, 1 - s.zand[j].rem);
      e.afstand += e.snelheid * f * TICK;
      if (v.herstel) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * v.herstel * TICK);
      if (v.roept) {
        e.roepT += TICK;
        if (e.roepT >= v.roept.elke) {
          e.roepT = 0;
          for (j = 0; j < v.roept.aantal; j++) nieuweVijand(s, v.roept.soort, Math.max(1, Math.round(e.maxHp / v.hp * v.roept.hp / VIJANDEN[v.roept.soort].hp)), 1, Math.max(0, e.afstand - 0.3 * (j + 1)));
          s.gebeurtenissen.push({ soort: 'roept', id: e.id });
        }
      }
      if (e.afstand >= eind) {
        s.vijanden.splice(i, 1);
        s.levens -= v.levens; s.gelekt += 1;
        s.gebeurtenissen.push({ soort: 'lek', levens: Math.max(0, s.levens), vijand: e.soort });
      }
    }
    if (s.levens <= 0) { s.levens = 0; s.status = 'verloren'; s.gebeurtenissen.push({ soort: 'verloren' }); return; }
    // de posities van deze tik, een keer
    var pos = {};
    for (i = 0; i < s.vijanden.length; i++) { e = s.vijanden[i]; pos[e.id] = plek(s, e.afstand); }
    // 678/158: een slijkstroom herstelt de golven om zich heen (niet zichzelf)
    for (i = 0; i < s.vijanden.length; i++) {
      var hl = VIJANDEN[s.vijanden[i].soort].heelt; if (!hl) continue;
      for (j = 0; j < s.vijanden.length; j++) {
        e = s.vijanden[j];
        if (j !== i && afstand2(pos[e.id], pos[s.vijanden[i].id].x, pos[s.vijanden[i].id].y) <= hl.straal * hl.straal) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * hl.deel * TICK);
      }
    }
    // de torens (het noodsignaal laat ze sneller laden)
    var laadF = s.tijd < s.snelTot ? (s.snelFactor || 2) : 1;
    for (var k = 0; k < s.torens.length; k++) {
      var t = s.torens[k], d = TORENS[t.soort], n = t.niveau - 1, br = d.bereik[n], br2 = br * br;
      if (d.soort === 'inkomen') continue;
      if (d.soort === 'aura') {
        var raakte = false;
        for (i = 0; i < s.vijanden.length; i++) {
          e = s.vijanden[i];
          if (afstand2(pos[e.id], t.x, t.y) <= br2 && zichtbaar(s, e, pos[e.id])) { e.hp -= d.schade[n] * TICK; raakte = true; }
        }
        t.actief = raakte;
        continue;
      }
      t.klaar -= TICK * laadF;
      if (t.klaar > 1e-9) continue;
      if (d.soort === 'duw') {
        var geraakt = [];
        for (i = 0; i < s.vijanden.length; i++) {
          e = s.vijanden[i];
          if (afstand2(pos[e.id], t.x, t.y) <= br2 && zichtbaar(s, e, pos[e.id])) geraakt.push(e);
        }
        if (!geraakt.length) continue;
        t.klaar = d.herlaad[n];
        geraakt.forEach(function (x) { raak(s, x, d.schade[n], false); x.afstand = Math.max(0, x.afstand - d.duw[n] * (VIJANDEN[x.soort].baas ? 0.5 : 1)); });
        s.gebeurtenissen.push({ soort: 'schot', toren: t.soort, van: [t.x, t.y], naar: geraakt.map(function (x) { return x.id; }) });
        continue;
      }
      // een doel: de verste die te zien is
      var doel = null;
      for (i = 0; i < s.vijanden.length; i++) {
        e = s.vijanden[i];
        if (afstand2(pos[e.id], t.x, t.y) <= br2 && (!doel || e.afstand > doel.afstand) && zichtbaar(s, e, pos[e.id])) doel = e;
      }
      if (!doel) continue;
      t.klaar = d.herlaad[n];
      if (d.soort === 'enkel') {
        // 678/159: `doelen` = meer hengels tegelijk (de verste N); `doorPantser` = een harpoen
        var doelenLijst = [doel];
        if (d.doelen && d.doelen[n] > 1) {
          doelenLijst = s.vijanden.filter(function (x) { return afstand2(pos[x.id], t.x, t.y) <= br2 && zichtbaar(s, x, pos[x.id]); })
            .sort(function (a, b) { return (b.afstand - a.afstand) || (a.id - b.id); }).slice(0, d.doelen[n]);
        }
        doelenLijst.forEach(function (x) {
          raak(s, x, d.schade[n] * aasF(t, x), !!d.doorPantser);
          if (d.rem && !(d.nietBaas && VIJANDEN[x.soort].baas)) remAf(s, x, d.rem[n], d.remDuur);
        });
        s.gebeurtenissen.push({ soort: 'schot', toren: t.soort, van: [t.x, t.y], naar: doelenLijst.map(function (x) { return x.id; }) });
      } else if (d.soort === 'vlak') {
        var midden = pos[doel.id], st = d.straal[n], wie = [];
        for (i = 0; i < s.vijanden.length; i++) {
          e = s.vijanden[i];
          if (afstand2(pos[e.id], midden.x, midden.y) <= st * st && zichtbaar(s, e, pos[e.id])) {
            raak(s, e, d.schade[n] * aasF(t, e), false); wie.push(e.id);
            if (d.rem && !(d.nietBaas && VIJANDEN[e.soort].baas)) remAf(s, e, d.rem[n], d.remDuur);   // 678/159: een net houdt ook vast
          }
        }
        s.gebeurtenissen.push({ soort: 'schot', toren: t.soort, van: [t.x, t.y], naar: wie, plek: [midden.x, midden.y], straal: st });
      } else if (d.soort === 'keten') {
        var keten = [doel], nu = doel;
        while (keten.length < d.keten[n]) {
          var volgende = null, best = Infinity;
          for (i = 0; i < s.vijanden.length; i++) {
            e = s.vijanden[i];
            if (keten.indexOf(e) >= 0 || !zichtbaar(s, e, pos[e.id])) continue;
            var a = afstand2(pos[e.id], pos[nu.id].x, pos[nu.id].y);
            if (a <= d.ketenBereik * d.ketenBereik && a < best) { best = a; volgende = e; }
          }
          if (!volgende) break;
          keten.push(volgende); nu = volgende;
        }
        keten.forEach(function (x) { raak(s, x, d.schade[n] * aasF(t, x), true); });
        s.gebeurtenissen.push({ soort: 'schot', toren: t.soort, van: [t.x, t.y], naar: keten.map(function (x) { return x.id; }) });
      }
    }
    opruimen(s, pos);
    golfKlaar(s);
  }

  function opruimen(s, pos) {
    for (var m = s.vijanden.length - 1; m >= 0; m--) {
      var e = s.vijanden[m];
      if (e.hp > 0) continue;
      var v = VIJANDEN[e.soort], p = (pos && pos[e.id]) || plek(s, e.afstand);
      s.vijanden.splice(m, 1);
      s.munten += v.beloning; s.gedood += 1;
      s.gebeurtenissen.push({ soort: 'gebroken', vijand: e.soort, x: p.x, y: p.y, munten: v.beloning, baas: !!v.baas });
      if (v.splitst) {
        for (var q = 0; q < v.splitst.aantal; q++) nieuweVijand(s, v.splitst.soort, Math.max(1, Math.round(e.maxHp / v.hp * v.splitst.hp / VIJANDEN[v.splitst.soort].hp)), 1, Math.max(0, e.afstand - 0.25 * q));
      }
    }
  }

  function golfKlaar(s) {
    if (s.status !== 'golf' || s.rij.length || s.vijanden.length) return;
    if (s.golf >= s.level.golven.length) {
      s.status = 'gewonnen';
      s.gebeurtenissen.push({ soort: 'gewonnen', sterren: sterren(s) });
    } else {
      // 678/158: de Visafslag verdient na elke gebroken golf (alleen tussen twee golven: na de laatste is er niets meer te kopen)
      var inkomen = 0;
      s.torens.forEach(function (t) { var d = TORENS[t.soort]; if (d.inkomen) inkomen += d.inkomen[t.niveau - 1]; });
      s.status = 'bouwen'; s.munten += BONUS_NA_GOLF + inkomen; s.verdiend += inkomen;
      s.gebeurtenissen.push({ soort: 'rust', nr: s.golf, bonus: BONUS_NA_GOLF, inkomen: inkomen });
    }
  }

  // Een wapen gebruiken op (x, y) in vakjes. Alleen tijdens een golf, en alleen als het geladen is.
  function gebruik(s, wapen, x, y) {
    var w = WAPENS[wapen];
    if (!w) return { ok: false, reden: 'onbekend wapen' };
    if (s.status !== 'golf') return { ok: false, reden: T_GOLF };
    if (s.wapens[wapen].klaar > 1e-9) return { ok: false, reden: 'nog aan het laden' };
    if (!w.direct && !(x >= -0.5 && y >= -0.5 && x <= s.breedte - 0.5 && y <= s.hoogte - 0.5)) return { ok: false, reden: 'buiten het veld' };
    s.wapens[wapen].klaar = w.laad;
    if (w.effect === 'snel') {
      s.snelTot = s.tijd + w.duur; s.snelFactor = w.factor;
      s.gebeurtenissen.push({ soort: 'wapen', wapen: wapen, duur: w.duur });
    } else if (w.effect === 'klap') {
      var wie = [];
      for (var i = 0; i < s.vijanden.length; i++) {
        var e = s.vijanden[i], p = plek(s, e.afstand);
        if (afstand2(p, x, y) <= w.straal * w.straal) { raak(s, e, w.schade, true); wie.push(e.id); }
      }
      s.gebeurtenissen.push({ soort: 'wapen', wapen: wapen, x: x, y: y, straal: w.straal, naar: wie });
      opruimen(s, null); golfKlaar(s);
    } else {
      s.zand.push({ x: x, y: y, straal: w.straal, rem: w.rem, tot: s.tijd + w.duur });
      s.gebeurtenissen.push({ soort: 'wapen', wapen: wapen, x: x, y: y, straal: w.straal, duur: w.duur });
    }
    return { ok: true };
  }

  // Doe zoveel vaste stappen als in `seconden` passen.
  function stap(s, seconden) {
    var n = Math.max(0, Math.round(seconden / TICK));
    for (var i = 0; i < n && s.status === 'golf'; i++) stapEen(s);
    return n;
  }

  function sterren(s) {
    if (s.status !== 'gewonnen' && s.levens <= 0) return 0;
    var deel = s.levens / s.maxLevens;
    return deel >= 0.9 ? 3 : deel >= 0.5 ? 2 : 1;
  }

  // Hoeveel padvakjes een toren op (x, y) raakt -- de proefspeler en de bouwtip gebruiken dezelfde maat.
  function dekking(s, x, y, soort, niveau) {
    var r = TORENS[soort].bereik[(niveau || 1) - 1], n = 0;
    for (var i = 0; i < s.pad.length; i++) {
      var dx = s.pad[i][0] - x, dy = s.pad[i][1] - y;
      if (dx * dx + dy * dy <= r * r) n++;
    }
    return n;
  }

  function besteVak(s, soort) {
    var best = null;
    if (TORENS[soort].soort === 'inkomen') {   // 678/158: een Visafslag schiet niet: zet hem waar hij geen goed torenvak inneemt
      for (var yy = 0; yy < s.hoogte; yy++) for (var xx = 0; xx < s.breedte; xx++) {
        if (s.bezet[xx + ',' + yy]) continue;
        var dd = dekking(s, xx, yy, TOREN_VOLGORDE[0]);
        if (!best || dd < best.d) best = { x: xx, y: yy, d: dd };
      }
      return best;
    }
    for (var y = 0; y < s.hoogte; y++) for (var x = 0; x < s.breedte; x++) {
      if (s.bezet[x + ',' + y]) continue;
      var d = dekking(s, x, y, soort);
      // bij gelijkspel: dichter bij de haven (daar komt elke golf langs, ook als hij eerder niet sneuvelde)
      if (!best || d > best.d || (d === best.d && y > best.y)) best = { x: x, y: y, d: d };
    }
    return best && best.d > 0 ? best : null;
  }

  // Een eenvoudige speler voor het proefspel. `maxTorens` begrenst hoeveel hij bouwt (de luie speler = 1). Hij bouwt in een vaste
  // volgorde (wat de level toestaat) en verbetert daarna de toren die het meest pad dekt.
  // 678/351: `reserve` = munten die de speler altijd houdt (Auto maakt de kas nooit leeg); de proefspeler geeft niets mee = 0.
  function botBouw(s, max, reserve) {
    var vrij = function () { return s.munten - (reserve || 0); };
    for (var veilig = 0; veilig < 60; veilig++) {
      var gedaan = false;
      if (s.torens.length < max) {
        var volg = BOT_VOLGORDE.filter(function (x) { return torenToegestaan(s, x); });
        var soort = volg[s.torens.length % volg.length];
        if (soort && vrij() >= TORENS[soort].kost[0]) {
          var v = besteVak(s, soort);
          var gb = v && bouw(s, v.x, v.y, soort);
          if (gb && gb.ok) { gedaan = true; if (gb.toren.aas) gb.toren.aas = besteAas(s); }
        }
        if (!gedaan && soort && vrij() < TORENS[soort].kost[0] && s.torens.length < 10) break;   // sparen voor de volgende toren
      }
      if (!gedaan && max > 1) {
        var kand = s.torens.filter(function (t) { return verbeterKost(t) !== null && verbeterKost(t) <= vrij(); })
          .sort(function (a, b) { return (a.niveau - b.niveau) || (dekking(s, b.x, b.y, b.soort) - dekking(s, a.x, a.y, a.soort)) || (a.id - b.id); });
        if (kand.length && verbeter(s, kand[0].x, kand[0].y).ok) gedaan = true;
      }
      if (!gedaan) break;
    }
  }

  // 678/159: het aas waar de meeste vissen van dit level van houden (gewogen naar aantal)
  function besteAas(s) {
    var tel = {};
    s.level.golven.forEach(function (g) { groepenVan(g).forEach(function (gr) { (VIJANDEN[gr.soort].lust || []).forEach(function (a) { tel[a] = (tel[a] || 0) + gr.aantal; }); }); });
    var best = AAS[0];
    AAS.forEach(function (a) { if ((tel[a] || 0) > (tel[best] || 0)) best = a; });
    return best;
  }

  function speelBot(level, opties) {
    opties = opties || {};
    var max = opties.maxTorens == null ? Infinity : opties.maxTorens, geenBouw = !!opties.geenBouw;
    var s = nieuwSpel(kopie(level)), veilig = 0;
    while (s.status !== 'gewonnen' && s.status !== 'verloren' && veilig++ < 2000) {
      if (s.status === 'bouwen') {
        if (!geenBouw) botBouw(s, max);
        startGolf(s);
      }
      stap(s, 60);
      s.gebeurtenissen.length = 0;
    }
    return { status: s.status, levens: s.levens, torens: s.torens.length, golf: s.golf, tijd: Math.round(s.tijd), sterren: s.status === 'gewonnen' ? sterren(s) : 0 };
  }

  // ---- 678/158: de eindeloze storm. Een vast level met golven die zonder einde zwaarder worden; geen toeval (dezelfde golf n is altijd
  // dezelfde golf). Wie verliest heeft een score: het aantal gebroken golven. Het pad maakt de beller (level-check.js, maakPad).
  var E = D.EINDELOOS, EINDELOOS_MIX = E.mix, EINDELOOS_BAZEN = E.bazen;
  function eindelozeGolf(nr) {   // nr vanaf 1
    var kracht = Math.round(10 * Math.pow(1.13, nr - 1) + nr * 2);
    var a = EINDELOOS_MIX[(nr - 1) % EINDELOOS_MIX.length], b = EINDELOOS_MIX[(nr * 4 + 1) % EINDELOOS_MIX.length];
    var groepen = [{ soort: E.gewoon, aantal: 8 + Math.min(16, nr), hp: kracht, tussen: Math.max(0.35, 0.9 - nr * 0.015) }];
    if (nr >= 2) groepen.push({ soort: a, aantal: 4 + Math.min(14, Math.floor(nr / 2)) * (a === E.zwerm ? 3 : 1), hp: kracht, tussen: a === E.zwerm ? 0.18 : 0.7 });
    if (nr >= 4 && b !== a) groepen.push({ soort: b, aantal: 3 + Math.min(10, Math.floor(nr / 3)), hp: kracht, tussen: 0.8 });
    if (nr % 5 === 0) groepen.push({ soort: EINDELOOS_BAZEN[(nr / 5 - 1) % EINDELOOS_BAZEN.length], aantal: 1, hp: Math.round(kracht * 0.9), tussen: 1, vertraging: 2 });
    return { tekst: nr % 5 === 0 ? E.baasZin : E.zinnen[nr % E.zinnen.length], groepen: groepen };   // geen cijfers: de poort weigert ze in tekst
  }
  function eindeloosLevel(pad, golven) {
    var l = { id: 'eindeloos', naam: E.naam, eindeloos: true, breedte: 12, hoogte: 18, pad: pad, startMunten: 400, levens: 20,
      torens: TOREN_VOLGORDE.slice(), golven: [], bron: 'vast', intro: E.intro };
    for (var i = 1; i <= (golven || 100); i++) l.golven.push(eindelozeGolf(i));
    return l;
  }

  return { TICK: TICK, TORENS: TORENS, VIJAND_UITLEG: VIJAND_UITLEG, eindelozeGolf: eindelozeGolf, eindeloosLevel: eindeloosLevel, AAS: AAS, zetAas: zetAas, TOREN_VOLGORDE: TOREN_VOLGORDE, VIJANDEN: VIJANDEN, WAPENS: WAPENS, BONUS_NA_GOLF: BONUS_NA_GOLF, MAX_NIVEAU: MAX_NIVEAU,
    nieuwSpel: nieuwSpel, magBouwen: magBouwen, bouw: bouw, torenOp: torenOp, verbeter: verbeter, verbeterKost: verbeterKost, verkoop: verkoop,
    verkoopWaarde: verkoopWaarde, startGolf: startGolf, stap: stap, plek: plek, gebruik: gebruik, sterren: sterren, zichtbaar: zichtbaar,
    groepenVan: groepenVan, torenToegestaan: torenToegestaan, dekking: dekking, besteVak: besteVak, speelBot: speelBot,
    autoBouw: function (s, reserve) { var n = s.torens.length + s.torens.reduce(function (a, t) { return a + t.niveau; }, 0); botBouw(s, Infinity, reserve); return s.torens.length + s.torens.reduce(function (a, t) { return a + t.niveau; }, 0) - n; } };
  }   // einde maakKern

  var kern = maakKern(STORM);
  kern.maakKern = maakKern;
  return kern;
});
