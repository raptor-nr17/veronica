// Luisterroute (proef): de kiezer voor "Route op maat". Rekent alleen: geen scherm, geen netwerk, geen opslag, geen toeval,
// geen klok. Hij geeft NOOIT tekst over een plek terug, alleen nummers van plekken en getallen.
(function (wortel) {
  'use strict';
  var K = typeof module === 'object' && module.exports ? require('./kern.js') : wortel.LRKern;
  var TIJDEN = [30, 60, 90, 120];
  var THEMAS = ['haven', 'oorlog', 'natuur', 'geschiedenis'];
  // `soort` is hoe de planner het vervoer noemt. "lev" volgt daar precies de regels van de fiets; wandelen heeft nog geen
  // eigen net en gebruikt in de proef dat van de fiets.
  var VERVOER = {
    wandelen: { kmu: 4.5, soort: 'lev' },
    fietsen: { kmu: 15, soort: 'lev' },
    auto: { kmu: 30, soort: 'auto' }
  };
  var WOORDEN_PER_MINUUT = 150, ERBIJ_MIN = 1, NAAM_MIN = 0.5, OMWEG = 1.3;
  var SCORE_THEMA = 10, SCORE_VERHAAL = 10, SCORE_LICHT = 1;
  var TUSSENDOOR_MIN = 1;      // een plek die niet bij je keuze past gaat alleen mee als hij hoogstens zoveel tijd kost
  var BIJ_DE_WEG_M = 150;      // verder van een weg waar je mag komen: dan is de plek met dit vervoer niet te bereiken

  function verhaalVan(p) {
    return (p.verhalen || []).filter(function (v) { return v.status === 'goedgekeurd'; })[0] || null;
  }
  function blijfMinuten(p) {
    var v = verhaalVan(p);
    return v ? v.woorden / WOORDEN_PER_MINUUT + ERBIJ_MIN : NAAM_MIN;
  }
  function past(p, themas) {
    return !themas || !themas.length || (p.themas || []).some(function (t) { return themas.indexOf(t) >= 0; });
  }
  function score(p, themas) {
    var s = (past(p, themas) ? SCORE_THEMA : 0) + (verhaalVan(p) ? SCORE_VERHAAL : 0);
    return s || SCORE_LICHT;
  }
  function hemelsbreed(a, b) { return K.afstandM(a, b) * OMWEG; }
  // De tijd en de meters van een rondje start -> plekken -> start. Heen en terug kan verschillen (eenrichting).
  function reken(invoer, volgorde) {
    var af = invoer.afstand || hemelsbreed, m = 0, blijf = 0, vorig = invoer.start;
    volgorde.forEach(function (p) { m += af(vorig, p); blijf += blijfMinuten(p); vorig = p; });
    if (volgorde.length) m += af(vorig, invoer.start);
    return { meters: m, minuten: m / 1000 / VERVOER[invoer.vervoer].kmu * 60 + blijf };
  }
  function weiger(zin) { return { plekken: [], minuten: 0, meters: 0, uitleg: zin, geweigerd: true }; }
  function mis(invoer) {
    if (invoer.vervoer === 'boot') return 'Varen kan hier niet: een vaarroute rekenen we nooit zelf uit.';
    if (!Object.prototype.hasOwnProperty.call(VERVOER, invoer.vervoer)) return 'Dit vervoer ken ik niet.';
    if (!(invoer.minuten > 0)) return 'Kies eerst hoeveel tijd je hebt.';
    if (!invoer.start) return 'Kies eerst waar je begint.';
    return '';
  }
  // 2-opt: draai een stuk van het rondje om zolang het daar korter van wordt.
  function korter(invoer, volgorde) {
    var beste = volgorde, m = reken(invoer, beste).meters, beter = true;
    while (beter) {
      beter = false;
      for (var i = 0; i < beste.length - 1; i++) {
        for (var j = i + 1; j < beste.length; j++) {
          var kans = beste.slice(0, i).concat(beste.slice(i, j + 1).reverse(), beste.slice(j + 1));
          var mk = reken(invoer, kans).meters;
          if (mk < m - 0.5) { beste = kans; m = mk; beter = true; }
        }
      }
    }
    return beste;
  }
  // Zolang er iets bij past: de plek die het meeste oplevert per extra minuut, op de beste plaats in het rondje.
  function vulAan(invoer, volgorde, kandidaten, maxErbij) {
    for (;;) {
      var nu = reken(invoer, volgorde).minuten, beste = null;
      kandidaten.forEach(function (p) {
        if (volgorde.indexOf(p) >= 0) return;
        for (var i = 0; i <= volgorde.length; i++) {
          var kans = volgorde.slice(0, i).concat([p], volgorde.slice(i));
          var t = reken(invoer, kans).minuten, erbij = t - nu;
          if (t > invoer.minuten || erbij > maxErbij) continue;
          var w = score(p, invoer.themas) / Math.max(NAAM_MIN, erbij);
          if (!beste || w > beste.w + 1e-9) beste = { w: w, volgorde: kans };
        }
      });
      if (!beste) return volgorde;
      volgorde = korter(invoer, beste.volgorde);
    }
  }
  function uitkomst(invoer, volgorde) {
    var r = reken(invoer, volgorde), n = volgorde.length;
    var raak = volgorde.filter(function (p) { return past(p, invoer.themas); }).length;
    var zin = !n ? 'In deze tijd past geen enkele plek.' : n === 1 ? '1 plek.' : n + ' plekken.';
    if (n && invoer.themas && invoer.themas.length) zin += raak ? ' ' + raak + (raak === 1 ? ' past' : ' passen') + ' bij je keuze.' : ' In deze tijd haal je geen plek die bij je keuze past. Dit zijn andere plekken.';
    if (n && n === invoer.plekken.length) zin += ' Meer plekken zijn er nu niet.';
    return { plekken: volgorde.map(function (p) { return p.id; }), minuten: Math.ceil(r.minuten - 1e-9), meters: Math.round(r.meters), uitleg: zin };
  }
  function kies(invoer) {
    var fout = mis(invoer);
    if (fout) return weiger(fout);
    var zwaar = invoer.plekken.filter(function (p) { return score(p, invoer.themas) > SCORE_LICHT; });
    var licht = invoer.plekken.filter(function (p) { return zwaar.indexOf(p) < 0; });
    var v = vulAan(invoer, [], zwaar, Infinity);
    // De gretige regel kan zich verkijken: zonder keuze beginnen levert soms een rondje op met MEER plekken die passen. Dan
    // telt dat rondje (zonder de rest erin).
    if (invoer.themas && invoer.themas.length) {
      var los = vulAan(Object.assign({}, invoer, { themas: [] }), [], invoer.plekken, Infinity).filter(function (p) { return zwaar.indexOf(p) >= 0; });
      var v2 = vulAan(invoer, korter(invoer, los), zwaar, Infinity);
      var tel = function (l) { return l.reduce(function (n, p) { return n + score(p, invoer.themas); }, 0); };
      if (tel(v2) > tel(v)) v = v2;
    }
    // Past er in deze tijd niets dat je leuk vindt, dan liever een rondje langs andere plekken (en dat zeggen) dan bijna niets.
    var raak = v.some(function (p) { return past(p, invoer.themas); });
    v = vulAan(invoer, v, licht, raak ? TUSSENDOOR_MIN : Infinity);
    // Sta je al op een plek, dan komt die eerst (als het rondje er niet langer van wordt).
    var af = invoer.afstand || hemelsbreed;
    var hier = v.filter(function (p) { return af(invoer.start, p) < K.STOP_M; });
    var kans = hier.concat(v.filter(function (p) { return hier.indexOf(p) < 0; }));
    if (reken(invoer, kans).meters <= reken(invoer, v).meters + 0.5) v = kans;
    return uitkomst(invoer, v);
  }

  // Een voorstel van BUITEN. Alleen de nummers tellen; wat er verder in staat wordt nooit gelezen.
  function controleer(voorstel, invoer) {
    var fout = mis(invoer);
    if (fout) return { goed: false, reden: fout };
    var ids = voorstel && voorstel.plekken;
    if (!Array.isArray(ids) || !ids.length) return { goed: false, reden: 'geen plekken' };
    var volgorde = [], gezien = [];
    for (var i = 0; i < ids.length; i++) {
      var p = invoer.plekken.filter(function (x) { return x.id === ids[i]; })[0];
      if (!p) return { goed: false, reden: 'een plek staat niet op de lijst' };
      if (gezien.indexOf(p.id) >= 0) return { goed: false, reden: 'een plek staat er dubbel in' };
      gezien.push(p.id); volgorde.push(p);
    }
    if (reken(invoer, volgorde).minuten > invoer.minuten) return { goed: false, reden: 'de route duurt te lang' };
    return { goed: true, volgorde: volgorde };
  }
  function kiesMet(voorstelFn, invoer) {
    var c = { goed: false }, u;
    try { c = controleer(voorstelFn(invoer), invoer); } catch (e) { c = { goed: false }; }
    u = c.goed ? uitkomst(invoer, c.volgorde) : kies(invoer);
    u.bron = c.goed ? 'voorstel' : 'regel';
    return u;
  }

  // ---- De weg ertussen, met de planner van de trekkerroute (T) op de uitsnede van het wegennet (net). Alles op het toestel.
  // Zonder planner of net, of als er geen weg is: een rechte lijn (`weg: false`), en de app zegt dat eerlijk.
  function wegwijzer(T, net, vervoer) {
    var graf = T && net && VERVOER[vervoer] ? T.grafVanNet(net, {}, VERVOER[vervoer].soort) : null;
    var knopen = {}, benen = {};
    function sleutel(p) { return p.lat + ',' + p.lon; }
    function knoop(p) {
      var s = sleutel(p);
      if (!(s in knopen)) knopen[s] = graf ? T.dichtsteKnoopNet(graf, p.lat, p.lon) : null;
      return knopen[s];
    }
    function been(a, b) {
      var s = sleutel(a) + '>' + sleutel(b);
      if (benen[s]) return benen[s];
      var ka = knoop(a), kb = knoop(b);
      var r = ka && kb && ka.meter <= BIJ_DE_WEG_M && kb.meter <= BIJ_DE_WEG_M ? T.kortsteNet(graf, ka.knoop, kb.knoop) : null;
      if (!r) return (benen[s] = { weg: false, meters: hemelsbreed(a, b), lijn: [{ lat: a.lat, lon: a.lon }, { lat: b.lat, lon: b.lon }] });
      var l = T.routeLijn(r, net).punten.map(function (q) { return { lat: q[1], lon: q[0] }; });
      if (!l.length) l = [{ lat: net.knopen.y[ka.knoop] / 1e5, lon: net.knopen.x[ka.knoop] / 1e5 }];
      return (benen[s] = { weg: true, meters: r.km * 1000, lijn: l });
    }
    return {
      been: been,
      afstand: function (a, b) { return been(a, b).meters; },
      // De plekken die je met dit vervoer over de weg haalt. Zonder net weten we dat niet: dan allemaal.
      bereikbaar: function (start, plekken) {
        if (!graf) return plekken.slice();
        var ks = knoop(start);
        if (!ks || ks.meter > BIJ_DE_WEG_M) return plekken.filter(function (p) { var k = knoop(p); return k && k.meter <= BIJ_DE_WEG_M; });
        return plekken.filter(function (p) { return been(start, p).weg && been(p, start).weg; });
      }
    };
  }
  // Het hele rondje als een lijn om af te spelen: { lijn, cum, sm, stukken: [{ weg, lijn }] }. `sm` heeft dezelfde vorm als
  // LRKern.stopMeters: waar elke plek langs de lijn ligt (het eind van zijn been).
  function rondje(wijzer, start, plekken) {
    var lijn = [], stukken = [], eind = [], vorig = start;
    plekken.concat([start]).forEach(function (p) {
      var b = wijzer.been(vorig, p);
      if (lijn.length && b.lijn.length && K.afstandM(lijn[lijn.length - 1], b.lijn[0]) > 1) lijn.push(b.lijn[0]);
      b.lijn.forEach(function (q, i) { if (!lijn.length || i || K.afstandM(lijn[lijn.length - 1], q) > 1) lijn.push(q); });
      stukken.push({ weg: b.weg, lijn: b.lijn });
      eind.push(lijn.length - 1); vorig = p;
    });
    if (lijn.length === 1) lijn.push({ lat: lijn[0].lat, lon: lijn[0].lon });   // alleen de plek waar je al staat
    var cum = K.cumulatief(lijn);
    var sm = plekken.map(function (p, i) { return { id: p.id, meter: cum[eind[i]], naastLijn: K.afstandM(p, lijn[eind[i]]) }; });
    return { lijn: lijn, cum: cum, sm: sm, stukken: stukken };
  }

  var M = { kies: kies, controleer: controleer, kiesMet: kiesMet, reken: reken, verhaalVan: verhaalVan, past: past,
    wegwijzer: wegwijzer, rondje: rondje, TIJDEN: TIJDEN, THEMAS: THEMAS, VERVOER: VERVOER, BIJ_DE_WEG_M: BIJ_DE_WEG_M };
  if (typeof module === 'object' && module.exports) module.exports = M; else wortel.LRMaat = M;
})(this);
