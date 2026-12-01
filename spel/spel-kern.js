// Stormhaven: de spelregels (678/151). Pure functies, geen DOM en geen Math.random: dezelfde level + dezelfde zetten =
// hetzelfde spel. Daardoor kan level-check.js een level ZELF spelen en kan een test het hele spel in node draaien.
//
// Rooster: vakjes, de vaargeul (pad) is een rij vakjes van de rand naar de haven. Een stormgolf schuift langs het pad;
// haalt hij het einde, dan kost dat een leven. Torens staan op vakjes die geen pad zijn.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.SpelKern = maak();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TICK = 0.1; // seconden per stap; vast, anders is een proefspel niet herhaalbaar

  // De twee torens. Bereik in vakjes, herlaad in seconden.
  var TORENS = {
    vuurtoren: { naam: 'Vuurtoren', kost: 50, bereik: 2.6, schade: 7, herlaad: 0.8, rem: 0, remDuur: 0 },
    dijkwerker: { naam: 'Dijkwerker', kost: 40, bereik: 1.9, schade: 2, herlaad: 1.0, rem: 0.5, remDuur: 1.5 },
  };
  var BELONING_PER_GOLF = 5;   // per stormgolf die het niet haalt
  var BONUS_NA_GOLF = 25;      // na elke afgeslagen golf

  function kopie(o) { return JSON.parse(JSON.stringify(o)); }

  function nieuwSpel(level) {
    var bezet = {};
    level.pad.forEach(function (p) { bezet[p[0] + ',' + p[1]] = 'pad'; });
    return {
      level: level, breedte: level.breedte, hoogte: level.hoogte, pad: level.pad,
      munten: level.startMunten, levens: level.levens, maxLevens: level.levens,
      golf: 0,                 // aantal begonnen golven
      status: 'bouwen',        // bouwen | golf | gewonnen | verloren
      torens: [], golven: [], bezet: bezet,
      wacht: [],               // nog te sturen golven in deze golf: {over, hp, snelheid, tussen}
      volgende: 0, tijd: 0, gebeurtenissen: [], volgnr: 0,
    };
  }

  function magBouwen(s, x, y, soort) {
    var t = TORENS[soort];
    if (!t) return 'onbekende toren';
    if (s.status === 'gewonnen' || s.status === 'verloren') return 'het spel is voorbij';
    if (x < 0 || y < 0 || x >= s.breedte || y >= s.hoogte || x !== Math.floor(x) || y !== Math.floor(y)) return 'buiten het veld';
    if (s.bezet[x + ',' + y]) return s.bezet[x + ',' + y] === 'pad' ? 'daar stroomt de golf' : 'daar staat al een toren';
    if (s.munten < t.kost) return 'te weinig munten';
    return null;
  }

  function bouw(s, x, y, soort) {
    var reden = magBouwen(s, x, y, soort);
    if (reden) return { ok: false, reden: reden };
    var t = TORENS[soort];
    s.munten -= t.kost;
    s.bezet[x + ',' + y] = 'toren';
    s.torens.push({ x: x, y: y, soort: soort, klaar: 0 });
    s.gebeurtenissen.push({ soort: 'gebouwd', toren: soort, x: x, y: y });
    return { ok: true };
  }

  function startGolf(s) {
    if (s.status !== 'bouwen') return false;
    var g = s.level.golven[s.golf];
    if (!g) return false;
    s.golf += 1;
    s.status = 'golf';
    s.wacht = { over: g.aantal, hp: g.hp, snelheid: g.snelheid, tussen: g.tussen };
    s.volgende = 0;
    s.gebeurtenissen.push({ soort: 'golf', nr: s.golf, tekst: g.tekst || '' });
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

  function stapEen(s) {
    if (s.status !== 'golf') return;
    s.tijd += TICK;
    // nieuwe golven loslaten
    if (s.wacht.over > 0) {
      s.volgende -= TICK;
      if (s.volgende <= 1e-9) {
        s.golven.push({ id: ++s.volgnr, afstand: 0, hp: s.wacht.hp, maxHp: s.wacht.hp, snelheid: s.wacht.snelheid, remTot: 0, rem: 0 });
        s.wacht.over -= 1;
        s.volgende = s.wacht.tussen;
      }
    }
    // bewegen
    var eind = s.pad.length - 1;
    for (var i = s.golven.length - 1; i >= 0; i--) {
      var g = s.golven[i];
      var v = g.snelheid * (s.tijd < g.remTot ? (1 - g.rem) : 1);
      g.afstand += v * TICK;
      if (g.afstand >= eind) {
        s.golven.splice(i, 1);
        s.levens -= 1;
        s.gebeurtenissen.push({ soort: 'lek', levens: s.levens });
      }
    }
    if (s.levens <= 0) { s.levens = 0; s.status = 'verloren'; s.gebeurtenissen.push({ soort: 'verloren' }); return; }
    // schieten: elke toren op de golf die het verst is binnen zijn bereik
    for (var k = 0; k < s.torens.length; k++) {
      var t = s.torens[k], d = TORENS[t.soort];
      t.klaar -= TICK;
      if (t.klaar > 1e-9) continue;
      var doel = null;
      for (var j = 0; j < s.golven.length; j++) {
        var p = plek(s, s.golven[j].afstand), dx = p.x - t.x, dy = p.y - t.y;
        if (dx * dx + dy * dy <= d.bereik * d.bereik && (!doel || s.golven[j].afstand > doel.afstand)) doel = s.golven[j];
      }
      if (!doel) continue;
      t.klaar = d.herlaad;
      doel.hp -= d.schade;
      if (d.rem) { doel.rem = Math.max(doel.rem, d.rem); doel.remTot = s.tijd + d.remDuur; }
      s.gebeurtenissen.push({ soort: 'schot', toren: t.soort, van: [t.x, t.y], naar: doel.id });
    }
    for (var m = s.golven.length - 1; m >= 0; m--) {
      if (s.golven[m].hp <= 0) {
        s.golven.splice(m, 1);
        s.munten += BELONING_PER_GOLF;
        s.gebeurtenissen.push({ soort: 'gebroken' });
      }
    }
    // golf voorbij?
    if (s.wacht.over === 0 && s.golven.length === 0) {
      if (s.golf >= s.level.golven.length) { s.status = 'gewonnen'; s.gebeurtenissen.push({ soort: 'gewonnen' }); }
      else { s.status = 'bouwen'; s.munten += BONUS_NA_GOLF; s.gebeurtenissen.push({ soort: 'rust', nr: s.golf }); }
    }
  }

  // Doe zoveel vaste stappen als in `seconden` passen. Geeft de stappen terug (handig voor een test).
  function stap(s, seconden) {
    var n = Math.max(0, Math.round(seconden / TICK));
    for (var i = 0; i < n && s.status === 'golf'; i++) stapEen(s);
    return n;
  }

  // Vakjes waarvandaan een toren de meeste padvakjes raakt -- de bot en de "tip" in het spel gebruiken dezelfde maat.
  function dekking(s, x, y, soort) {
    var r = TORENS[soort].bereik, n = 0;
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
      if (!best || d > best.d) best = { x: x, y: y, d: d };
    }
    return best && best.d > 0 ? best : null;
  }

  // Een eenvoudige speler voor het proefspel. `maxTorens` begrenst hoeveel hij bouwt (de luie bot = 1).
  function speelBot(level, opties) {
    opties = opties || {};
    var max = opties.maxTorens == null ? Infinity : opties.maxTorens, geenBouw = !!opties.geenBouw;
    var s = nieuwSpel(kopie(level)), veilig = 0;
    while (s.status !== 'gewonnen' && s.status !== 'verloren' && veilig++ < 1000) {
      if (s.status === 'bouwen') {
        while (!geenBouw && s.torens.length < max) {
          // om de drie torens een dijkwerker, verder vuurtorens
          var soort = (s.torens.length % 3 === 2) ? 'dijkwerker' : 'vuurtoren';
          if (s.munten < TORENS[soort].kost) break;
          var v = besteVak(s, soort);
          if (!v || !bouw(s, v.x, v.y, soort).ok) break;
        }
        startGolf(s);
      }
      stap(s, 60);
    }
    return { status: s.status, levens: s.levens, torens: s.torens.length, golf: s.golf, tijd: Math.round(s.tijd) };
  }

  return { TICK: TICK, TORENS: TORENS, BELONING_PER_GOLF: BELONING_PER_GOLF, BONUS_NA_GOLF: BONUS_NA_GOLF,
    nieuwSpel: nieuwSpel, magBouwen: magBouwen, bouw: bouw, startGolf: startGolf, stap: stap, plek: plek,
    dekking: dekking, besteVak: besteVak, speelBot: speelBot };
});
