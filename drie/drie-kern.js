// Havenschat (678/160): drie op een rij, met een eigen thema (de haven van Stavoren) en eigen tekeningen. Pure functies, geen DOM,
// geen toevalsgenerator van de browser en geen klok: elk level draagt een zaad, en dezelfde zetten geven hetzelfde spel. Zo kan level-check.js een level
// zelf uitspelen en kan een test het hele spel in node draaien.
//
// Het bord: vakjes met een stuk (een van zes soorten) en soms ijs eronder. Wissel twee buren; drie of meer op een rij verdwijnen, de
// rest valt naar beneden en van boven komen nieuwe stukken. Vier op een rij maakt een NET (ruimt een hele rij of kolom), een hoek of
// een T maakt een VUURTOREN (ruimt alles eromheen), vijf op een rij maakt een DRAAIKOLK (ruimt elk stuk van de soort waarmee je hem wisselt).
// Een level heeft doelen (zoveel stukken van een soort, en al het ijs weg) en een beperkt aantal zetten.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.DrieKern = maak();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var SOORTEN = ['vis', 'anker', 'schelp', 'zeester', 'boei', 'roer'];
  var NAMEN = { vis: 'Vis', anker: 'Anker', schelp: 'Schelp', zeester: 'Zeester', boei: 'Boei', roer: 'Roer', ijs: 'IJs' };
  var PUNTEN = { stuk: 10, net: 60, vuurtoren: 80, draaikolk: 150, ijs: 20 };

  // mulberry32: een vaste reeks uit een zaad (geen toevalsgenerator van de browser)
  function volgende(s) {
    s.zaad = (s.zaad + 0x6D2B79F5) | 0;
    var t = s.zaad;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function nieuwStuk(s) { return { t: s.soorten[Math.floor(volgende(s) * s.soorten.length)], s: null }; }
  function kopie(o) { return JSON.parse(JSON.stringify(o)); }
  function binnen(s, x, y) { return x >= 0 && y >= 0 && x < s.breedte && y < s.hoogte && !(s.gat && s.gat[y] && s.gat[y][x]); }

  function nieuwSpel(level) {
    var s = { level: level, breedte: level.breedte, hoogte: level.hoogte, zaad: level.zaad | 0, soorten: SOORTEN.slice(0, level.soorten || 5),
      raster: [], ijs: [], gat: level.gat || null, zetten: level.zetten, score: 0, status: 'spelen', gebeurtenissen: [], verzameld: {}, combo: 0 };
    s.soorten.forEach(function (t) { s.verzameld[t] = 0; }); s.verzameld.ijs = 0;
    for (var y = 0; y < s.hoogte; y++) {
      s.raster.push([]); s.ijs.push([]);
      for (var x = 0; x < s.breedte; x++) {
        s.ijs[y].push(level.ijs && level.ijs[y] ? (level.ijs[y][x] | 0) : 0);
        if (!binnen(s, x, y)) { s.raster[y].push(null); continue; }
        var st, poging = 0;
        do { st = nieuwStuk(s); poging++; } while (poging < 30 && ((x >= 2 && s.raster[y][x - 1] && s.raster[y][x - 2] && s.raster[y][x - 1].t === st.t && s.raster[y][x - 2].t === st.t) ||
          (y >= 2 && s.raster[y - 1][x] && s.raster[y - 2][x] && s.raster[y - 1][x].t === st.t && s.raster[y - 2][x].t === st.t)));
        s.raster[y].push(st);
      }
    }
    if (!geldigeZetten(s).length) schud(s);
    return s;
  }

  function ijsOver(s) { var n = 0; s.ijs.forEach(function (r) { r.forEach(function (v) { n += v; }); }); return n; }

  // Hoeveel er nog moet. Een doel { soort: n }; 'ijs' = al het ijs.
  function doelStand(s) {
    var d = s.level.doelen || {}, uit = {};
    Object.keys(d).forEach(function (k) { uit[k] = k === 'ijs' ? ijsOver(s) : Math.max(0, d[k] - (s.verzameld[k] || 0)); });
    return uit;
  }
  function doelGehaald(s) { var d = doelStand(s); return Object.keys(d).every(function (k) { return d[k] === 0; }); }

  // Alle rijen van drie of meer (horizontaal en verticaal), als lijsten van [x,y].
  function rijen(s) {
    var uit = [], x, y, n, t;
    for (y = 0; y < s.hoogte; y++) for (x = 0; x < s.breedte;) {
      t = s.raster[y][x] && s.raster[y][x].t; n = 1;
      while (t && x + n < s.breedte && s.raster[y][x + n] && s.raster[y][x + n].t === t) n++;
      if (t && n >= 3) { var r = []; for (var i = 0; i < n; i++) r.push([x + i, y]); uit.push({ r: r, richting: 'h' }); }
      x += n;
    }
    for (x = 0; x < s.breedte; x++) for (y = 0; y < s.hoogte;) {
      t = s.raster[y][x] && s.raster[y][x].t; n = 1;
      while (t && y + n < s.hoogte && s.raster[y + n][x] && s.raster[y + n][x].t === t) n++;
      if (t && n >= 3) { var k = []; for (var j = 0; j < n; j++) k.push([x, y + j]); uit.push({ r: k, richting: 'v' }); }
      y += n;
    }
    return uit;
  }

  function buren(x1, y1, x2, y2) { return Math.abs(x1 - x2) + Math.abs(y1 - y2) === 1; }
  function wissel(s, x1, y1, x2, y2) { var a = s.raster[y1][x1]; s.raster[y1][x1] = s.raster[y2][x2]; s.raster[y2][x2] = a; }

  function geldigeZetten(s) {
    var uit = [];
    for (var y = 0; y < s.hoogte; y++) for (var x = 0; x < s.breedte; x++) {
      [[1, 0], [0, 1]].forEach(function (d) {
        var x2 = x + d[0], y2 = y + d[1];
        if (!binnen(s, x, y) || !binnen(s, x2, y2)) return;
        var a = s.raster[y][x], b = s.raster[y2][x2];
        if (!a || !b) return;
        if ((a.s === 'draaikolk' || b.s === 'draaikolk') || (a.s && b.s)) { uit.push([x, y, x2, y2]); return; }
        wissel(s, x, y, x2, y2); var r = rijen(s).length; wissel(s, x, y, x2, y2);
        if (r) uit.push([x, y, x2, y2]);
      });
    }
    return uit;
  }

  // Schudden als er geen zet meer is: dezelfde stukken, een andere plek (vast, uit het zaad), tot er een zet is zonder kant-en-klare rij.
  function schud(s) {
    for (var poging = 0; poging < 50; poging++) {
      var stukken = [], plekken = [];
      for (var y = 0; y < s.hoogte; y++) for (var x = 0; x < s.breedte; x++) if (s.raster[y][x]) { stukken.push(s.raster[y][x]); plekken.push([x, y]); }
      for (var i = stukken.length - 1; i > 0; i--) { var j = Math.floor(volgende(s) * (i + 1)), t = stukken[i]; stukken[i] = stukken[j]; stukken[j] = t; }
      plekken.forEach(function (p, k) { s.raster[p[1]][p[0]] = stukken[k]; });
      if (!rijen(s).length && geldigeZetten(s).length) { s.gebeurtenissen.push({ soort: 'geschud' }); return true; }
    }
    // het lukt niet met deze stukken: nieuwe stukken (kan alleen bij een heel klein bord)
    for (var yy = 0; yy < s.hoogte; yy++) for (var xx = 0; xx < s.breedte; xx++) if (s.raster[yy][xx]) s.raster[yy][xx] = nieuwStuk(s);
    s.gebeurtenissen.push({ soort: 'geschud' });
    return false;
  }

  // Ruim een set vakjes op (met kettingreacties van bijzondere stukken), tel doelen en punten.
  function ruimOp(s, weg, maakBijzonder) {
    var gezien = {}, lijst = [], i;
    function zet(x, y) { var k = x + ',' + y; if (gezien[k] || !binnen(s, x, y) || !s.raster[y][x]) return; gezien[k] = 1; lijst.push([x, y]); }
    weg.forEach(function (p) { zet(p[0], p[1]); });
    for (i = 0; i < lijst.length; i++) {
      var p = lijst[i], st = s.raster[p[1]][p[0]];
      if (!st || !st.s) continue;
      if (maakBijzonder && maakBijzonder.some(function (m) { return m.x === p[0] && m.y === p[1]; })) continue;
      s.gebeurtenissen.push({ soort: 'bijzonder', wat: st.s, x: p[0], y: p[1] });
      s.score += PUNTEN[st.s] || 0;
      if (st.s === 'net') { for (var q = 0; q < Math.max(s.breedte, s.hoogte); q++) { if (st.r === 'h') zet(q, p[1]); else zet(p[0], q); } }
      else if (st.s === 'vuurtoren') { for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) zet(p[0] + dx, p[1] + dy); }
      else if (st.s === 'draaikolk') { var doel = st.doel || st.t; for (var y = 0; y < s.hoogte; y++) for (var x = 0; x < s.breedte; x++) if (s.raster[y][x] && s.raster[y][x].t === doel) zet(x, y); }
    }
    var mult = 1 + s.combo * 0.5;
    lijst.forEach(function (p) {
      var st = s.raster[p[1]][p[0]];
      // ook waar het nieuwe bijzondere stuk komt telt het oude stuk mee en smelt het ijs (anders blijft ijs onder een net liggen)
      s.verzameld[st.t] = (s.verzameld[st.t] || 0) + 1;
      s.score += Math.round(PUNTEN.stuk * mult);
      if (s.ijs[p[1]][p[0]] > 0) { s.ijs[p[1]][p[0]]--; s.verzameld.ijs++; s.score += PUNTEN.ijs; s.gebeurtenissen.push({ soort: 'ijs', x: p[0], y: p[1] }); }
      s.raster[p[1]][p[0]] = null;
    });
    (maakBijzonder || []).forEach(function (m) {
      s.raster[m.y][m.x] = { t: m.t, s: m.s, r: m.r || null };
      s.gebeurtenissen.push({ soort: 'nieuw-bijzonder', wat: m.s, x: m.x, y: m.y });
    });
    s.gebeurtenissen.push({ soort: 'weg', vakjes: lijst.filter(function (p) { return !s.raster[p[1]][p[0]]; }), combo: s.combo });
    return lijst.length;
  }

  // Laat vallen en vul van boven aan (gaten in het bord slaan we over).
  function val(s) {
    for (var x = 0; x < s.breedte; x++) {
      var kol = [];
      for (var y = s.hoogte - 1; y >= 0; y--) if (binnen(s, x, y) && s.raster[y][x]) kol.push(s.raster[y][x]);
      var k = 0;
      for (var yy = s.hoogte - 1; yy >= 0; yy--) {
        if (!binnen(s, x, yy)) continue;
        s.raster[yy][x] = k < kol.length ? kol[k++] : nieuwStuk(s);
      }
    }
  }

  // Uit de rijen: welke bijzondere stukken ontstaan, en waar (bij de zet zelf als die erin ligt, anders in het midden).
  function bijzondereUit(s, rs, zetPlek) {
    var uit = [], tel = {};
    rs.forEach(function (r) { r.r.forEach(function (p) { tel[p] = (tel[p] || 0) + 1; }); });
    rs.forEach(function (r) {
      var plek = null;
      if (zetPlek) r.r.forEach(function (p) { if (zetPlek.some(function (z) { return z[0] === p[0] && z[1] === p[1]; })) plek = p; });
      if (!plek) plek = r.r[Math.floor(r.r.length / 2)];
      var kruis = r.r.filter(function (p) { return tel[p] > 1; })[0];
      var t = s.raster[r.r[0][1]][r.r[0][0]].t;
      if (r.r.length >= 5) uit.push({ x: plek[0], y: plek[1], t: t, s: 'draaikolk' });
      else if (kruis && !uit.some(function (u) { return u.x === kruis[0] && u.y === kruis[1]; })) uit.push({ x: kruis[0], y: kruis[1], t: t, s: 'vuurtoren' });
      else if (r.r.length === 4) uit.push({ x: plek[0], y: plek[1], t: t, s: 'net', r: r.richting === 'h' ? 'v' : 'h' });
    });
    return uit;
  }

  function oplossen(s, zetPlek) {
    s.combo = 0;
    for (var ronde = 0; ronde < 60; ronde++) {
      var rs = rijen(s);
      if (!rs.length) break;
      var weg = []; rs.forEach(function (r) { weg = weg.concat(r.r); });
      ruimOp(s, weg, bijzondereUit(s, rs, ronde === 0 ? zetPlek : null));
      val(s); s.combo++;
      s.gebeurtenissen.push({ soort: 'val', raster: kopie(s.raster) });
    }
  }

  // Een zet: wissel (x1,y1) met (x2,y2). Alleen buren, alleen als er iets gebeurt.
  function zet(s, x1, y1, x2, y2) {
    if (s.status !== 'spelen') return { ok: false, reden: 'het spel is voorbij' };
    if (!binnen(s, x1, y1) || !binnen(s, x2, y2) || !buren(x1, y1, x2, y2)) return { ok: false, reden: 'alleen twee buren' };
    var a = s.raster[y1][x1], b = s.raster[y2][x2];
    wissel(s, x1, y1, x2, y2);
    s.gebeurtenissen.push({ soort: 'wissel', van: [x1, y1], naar: [x2, y2] });
    s.combo = 0;
    if (a.s === 'draaikolk' || b.s === 'draaikolk') {
      var kolk = a.s === 'draaikolk' ? { p: [x2, y2], ander: b } : { p: [x1, y1], ander: a };
      var st = s.raster[kolk.p[1]][kolk.p[0]];
      if (kolk.ander.s === 'draaikolk') { var alles = []; for (var y = 0; y < s.hoogte; y++) for (var x = 0; x < s.breedte; x++) alles.push([x, y]); ruimOp(s, alles); }
      else { st.doel = kolk.ander.t; ruimOp(s, [kolk.p, kolk.ander.s ? [kolk.p[0] === x1 && kolk.p[1] === y1 ? x2 : x1, kolk.p[0] === x1 && kolk.p[1] === y1 ? y2 : y1] : kolk.p]); }
      val(s); s.gebeurtenissen.push({ soort: 'val', raster: kopie(s.raster) }); s.combo = 1;
      oplossenVerder(s);
    } else if (a.s && b.s) {
      ruimOp(s, [[x1, y1], [x2, y2]]); val(s); s.gebeurtenissen.push({ soort: 'val', raster: kopie(s.raster) }); s.combo = 1;
      oplossenVerder(s);
    } else {
      if (!rijen(s).length) { wissel(s, x1, y1, x2, y2); s.gebeurtenissen.push({ soort: 'terug', van: [x1, y1], naar: [x2, y2] }); return { ok: false, reden: 'dat geeft geen rij van drie' }; }
      oplossen(s, [[x1, y1], [x2, y2]]);
    }
    s.zetten--;
    na(s);
    return { ok: true };
  }
  function oplossenVerder(s) { var c = s.combo; oplossen(s, null); s.combo = Math.max(c, s.combo); }

  function na(s) {
    if (doelGehaald(s)) { s.status = 'gewonnen'; s.score += s.zetten * 50; s.gebeurtenissen.push({ soort: 'gewonnen', sterren: sterren(s), over: s.zetten }); return; }
    if (s.zetten <= 0) { s.status = 'verloren'; s.gebeurtenissen.push({ soort: 'verloren' }); return; }
    if (!geldigeZetten(s).length) schud(s);
  }

  function sterren(s) {
    if (s.status !== 'gewonnen') return 0;
    var g = s.level.sterren || [0, 0, 0];
    return s.score >= g[2] ? 3 : s.score >= g[1] ? 2 : 1;
  }

  // De proefspeler: probeert elke zet op een kopie en kiest wat het meest voor de doelen doet (dan punten). `lui` = de eerste zet die kan.
  function waardeer(s, voor) {
    var d0 = doelStand(voor), d1 = doelStand(s), w = 0;
    Object.keys(d0).forEach(function (k) { w += (d0[k] - d1[k]) * 100; });
    if (s.status === 'gewonnen') w += 1e6;
    return w + (s.score - voor.score);
  }
  function besteZet(s) {
    var best = null, bw = -Infinity;
    geldigeZetten(s).forEach(function (z) {
      var k = kopie(s); k.gebeurtenissen = [];
      if (!zet(k, z[0], z[1], z[2], z[3]).ok) return;
      var w = waardeer(k, s);
      if (w > bw) { bw = w; best = z; }
    });
    return best;
  }
  function speelBot(level, opties) {
    opties = opties || {};
    var s = nieuwSpel(kopie(level)), veilig = 0;
    while (s.status === 'spelen' && veilig++ < 400) {
      var z = opties.lui ? geldigeZetten(s)[0] : besteZet(s);
      if (!z) break;
      zet(s, z[0], z[1], z[2], z[3]); s.gebeurtenissen.length = 0;
    }
    return { status: s.status, score: s.score, zetten: s.zetten, sterren: sterren(s), stand: doelStand(s) };
  }

  return { SOORTEN: SOORTEN, NAMEN: NAMEN, PUNTEN: PUNTEN, nieuwSpel: nieuwSpel, zet: zet, rijen: rijen, geldigeZetten: geldigeZetten, schud: schud,
    doelStand: doelStand, doelGehaald: doelGehaald, sterren: sterren, besteZet: besteZet, speelBot: speelBot, binnen: binnen, buren: buren };
});
