// Stormhaven: de spelregels (678/151, uitgebreid in 678/154). Pure functies, geen DOM, geen Math.random en geen klok: dezelfde level +
// dezelfde zetten = hetzelfde spel. Daardoor kan level-check.js een level ZELF spelen en kan een test het hele spel in node draaien.
//
// Rooster: vakjes. De vaargeul (pad) loopt van de bovenrand (het meer) naar de onderrand (de haven). Een vijand schuift langs het pad;
// haalt hij het einde, dan kost dat ankers (levens). Torens staan op vakjes die geen pad zijn en kunnen twee keer verbeterd worden.
// Daarnaast twee wapens met een eigen laadtijd: de bliksemslag en de zandzakken.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.SpelKern = maak();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TICK = 0.1; // seconden per stap; vast, anders is een proefspel niet herhaalbaar
  var MAX_NIVEAU = 3;
  var VERKOOP_DEEL = 0.7;

  // De torens. Elke waarde is een rij van drie: niveau 1, 2 en 3. kost[0] = bouwen, kost[1] en kost[2] = de verbeteringen.
  //   soort  enkel  = een doel, de verste
  //          vlak   = een doel, schade in een straal rond de inslag
  //          keten  = een doel en daarna springt het naar de dichtstbijzijnde volgende (negeert pantser)
  //          duw    = iedereen in bereik een stuk terug langs het pad
  //          aura   = iedereen in bereik, elke tik een beetje (schade per seconde)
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
  };
  var TOREN_VOLGORDE = ['vuurtoren', 'dijkwerker', 'kanon', 'molen', 'bliksem', 'gemaal'];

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
  };

  // De wapens: tik op het veld waar het moet. laad = laadtijd in seconden; klaar na `eerst` seconden in een level.
  var WAPENS = {
    bliksemslag: { naam: 'Bliksemslag', icoon: '🌩️', laad: 35, eerst: 10, straal: 1.6, schade: 60, uitleg: 'Een flinke klap op een plek naar keuze, dwars door pantser.' },
    zandzakken: { naam: 'Zandzakken', icoon: '🛟', laad: 45, eerst: 15, straal: 1.5, rem: 0.7, duur: 6, uitleg: 'Zes seconden lang komt er bijna niets door op die plek. Werkt op alles.' },
  };

  var BONUS_NA_GOLF = 25;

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
      wapens: { bliksemslag: { klaar: WAPENS.bliksemslag.eerst }, zandzakken: { klaar: WAPENS.zandzakken.eerst } },
      gedood: 0, gelekt: 0,
    };
  }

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
    if (s.bezet[x + ',' + y]) return s.bezet[x + ',' + y] === 'pad' ? 'daar stroomt de golf' : 'daar staat al een toren';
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
    s.torens.push(toren);
    s.gebeurtenissen.push({ soort: 'gebouwd', toren: soort, x: x, y: y });
    return { ok: true, toren: toren };
  }

  function torenOp(s, x, y) {
    for (var i = 0; i < s.torens.length; i++) if (s.torens[i].x === x && s.torens[i].y === y) return s.torens[i];
    return null;
  }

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
    // de torens
    for (var k = 0; k < s.torens.length; k++) {
      var t = s.torens[k], d = TORENS[t.soort], n = t.niveau - 1, br = d.bereik[n], br2 = br * br;
      if (d.soort === 'aura') {
        var raakte = false;
        for (i = 0; i < s.vijanden.length; i++) {
          e = s.vijanden[i];
          if (afstand2(pos[e.id], t.x, t.y) <= br2 && zichtbaar(s, e, pos[e.id])) { e.hp -= d.schade[n] * TICK; raakte = true; }
        }
        t.actief = raakte;
        continue;
      }
      t.klaar -= TICK;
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
        raak(s, doel, d.schade[n], false);
        if (d.rem) remAf(s, doel, d.rem[n], d.remDuur);
        s.gebeurtenissen.push({ soort: 'schot', toren: t.soort, van: [t.x, t.y], naar: [doel.id] });
      } else if (d.soort === 'vlak') {
        var midden = pos[doel.id], st = d.straal[n], wie = [];
        for (i = 0; i < s.vijanden.length; i++) {
          e = s.vijanden[i];
          if (afstand2(pos[e.id], midden.x, midden.y) <= st * st && zichtbaar(s, e, pos[e.id])) { raak(s, e, d.schade[n], false); wie.push(e.id); }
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
        keten.forEach(function (x) { raak(s, x, d.schade[n], true); });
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
      s.status = 'bouwen'; s.munten += BONUS_NA_GOLF;
      s.gebeurtenissen.push({ soort: 'rust', nr: s.golf, bonus: BONUS_NA_GOLF });
    }
  }

  // Een wapen gebruiken op (x, y) in vakjes. Alleen tijdens een golf, en alleen als het geladen is.
  function gebruik(s, wapen, x, y) {
    var w = WAPENS[wapen];
    if (!w) return { ok: false, reden: 'onbekend wapen' };
    if (s.status !== 'golf') return { ok: false, reden: 'alleen tijdens een golf' };
    if (s.wapens[wapen].klaar > 1e-9) return { ok: false, reden: 'nog aan het laden' };
    if (!(x >= -0.5 && y >= -0.5 && x <= s.breedte - 0.5 && y <= s.hoogte - 0.5)) return { ok: false, reden: 'buiten het veld' };
    s.wapens[wapen].klaar = w.laad;
    if (wapen === 'bliksemslag') {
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
  var BOT_VOLGORDE = ['vuurtoren', 'kanon', 'dijkwerker', 'vuurtoren', 'bliksem', 'gemaal', 'kanon', 'molen', 'vuurtoren', 'bliksem', 'kanon', 'gemaal'];
  function botBouw(s, max) {
    for (var veilig = 0; veilig < 60; veilig++) {
      var gedaan = false;
      if (s.torens.length < max) {
        var volg = BOT_VOLGORDE.filter(function (x) { return torenToegestaan(s, x); });
        var soort = volg[s.torens.length % volg.length];
        if (soort && s.munten >= TORENS[soort].kost[0]) {
          var v = besteVak(s, soort);
          if (v && bouw(s, v.x, v.y, soort).ok) gedaan = true;
        }
        if (!gedaan && soort && s.munten < TORENS[soort].kost[0] && s.torens.length < 10) break;   // sparen voor de volgende toren
      }
      if (!gedaan && max > 1) {
        var kand = s.torens.filter(function (t) { return verbeterKost(t) !== null && verbeterKost(t) <= s.munten; })
          .sort(function (a, b) { return (a.niveau - b.niveau) || (dekking(s, b.x, b.y, b.soort) - dekking(s, a.x, a.y, a.soort)) || (a.id - b.id); });
        if (kand.length && verbeter(s, kand[0].x, kand[0].y).ok) gedaan = true;
      }
      if (!gedaan) break;
    }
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

  return { TICK: TICK, TORENS: TORENS, TOREN_VOLGORDE: TOREN_VOLGORDE, VIJANDEN: VIJANDEN, WAPENS: WAPENS, BONUS_NA_GOLF: BONUS_NA_GOLF, MAX_NIVEAU: MAX_NIVEAU,
    nieuwSpel: nieuwSpel, magBouwen: magBouwen, bouw: bouw, torenOp: torenOp, verbeter: verbeter, verbeterKost: verbeterKost, verkoop: verkoop,
    verkoopWaarde: verkoopWaarde, startGolf: startGolf, stap: stap, plek: plek, gebruik: gebruik, sterren: sterren, zichtbaar: zichtbaar,
    groepenVan: groepenVan, torenToegestaan: torenToegestaan, dekking: dekking, besteVak: besteVak, speelBot: speelBot };
});
