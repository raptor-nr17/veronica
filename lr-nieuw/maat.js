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
  var KORTER_DEEL = 0.8;      // onder dit deel van je tijd zegt de uitleg waarom het rondje korter is
  var BIJ_DE_WEG_M = 150;      // verder van een weg waar je mag komen: dan is de plek met dit vervoer niet te bereiken

  function verhaalVan(p) {
    return (p.verhalen || []).filter(function (v) { return v.status === 'goedgekeurd'; })[0] || null;
  }
  // De verhalen van een plek klinken na elkaar (678/554), hoogstens twee per rit (678/575): de tijd die je er staat telt de
  // twee langste.
  function blijfMinuten(p) {
    var w = (p.verhalen || []).filter(function (v) { return v.status === 'goedgekeurd'; }).map(function (v) { return v.woorden; })
      .sort(function (a, b) { return b - a; }).slice(0, K.PER_BEZOEK).reduce(function (n, x) { return n + x; }, 0);
    return w ? w / WOORDEN_PER_MINUUT + ERBIJ_MIN : NAAM_MIN;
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
    volgorde.forEach(function (p) { m += af(vorig, p); blijf += invoer.blijf ? invoer.blijf(p) : blijfMinuten(p); vorig = p; });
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
  // 678/632: hoeveel korter omdraaien maakt weten we uit de vier stukjes aan de randen en het stuk ertussen, heen en terug; alleen wat korter lijkt rekenen we na.
  function korter(invoer, volgorde) {
    var af = invoer.afstand || hemelsbreed, beste = volgorde, m = reken(invoer, beste).meters, beter = true, rij, heen, terug;
    function meet() {
      rij = [invoer.start].concat(beste, [invoer.start]); heen = [0]; terug = [0];
      for (var k = 1; k < rij.length; k++) { heen.push(heen[k - 1] + af(rij[k - 1], rij[k])); terug.push(terug[k - 1] + af(rij[k], rij[k - 1])); }
    }
    meet();
    while (beter) {
      beter = false;
      for (var i = 0; i < beste.length - 1; i++) {
        for (var j = i + 1; j < beste.length; j++) {
          var p = i + 1, q = j + 1, scheelt = af(rij[p - 1], rij[q]) + terug[q] - terug[p] + af(rij[p], rij[q + 1]) - (heen[q + 1] - heen[p - 1]);
          if (scheelt > -0.5 + 1e-3) continue;
          var kans = beste.slice(0, i).concat(beste.slice(i, j + 1).reverse(), beste.slice(j + 1));
          var mk = reken(invoer, kans).meters;
          if (mk < m - 0.5) { beste = kans; m = mk; beter = true; meet(); }
        }
      }
    }
    return beste;
  }
  // Zolang er iets bij past: de plek die het meeste oplevert per extra minuut, op de beste plaats in het rondje.
  // 678/632: elke plaats in het rondje schatten we eerst (alleen de twee stukjes weg die erbij komen en het ene dat vervalt). Alleen wat het beste kan worden
  // rekenen we helemaal uit, zoals altijd: de keuze is dezelfde, met een paar sommen in plaats van duizenden.
  function vulAan(invoer, volgorde, kandidaten, maxErbij) {
    var af = invoer.afstand || hemelsbreed, blijf = invoer.blijf || blijfMinuten, perM = 1 / 1000 / VERVOER[invoer.vervoer].kmu * 60, SPELING = 1e-6;
    var punten = kandidaten.map(function (p) { return score(p, invoer.themas); }), blijft = kandidaten.map(blijf);
    for (;;) {
      var nu = reken(invoer, volgorde).minuten, beste = null, rij = [invoer.start].concat(volgorde, [invoer.start]), n = volgorde.length, stuk = [];
      for (var j = 0; j <= n; j++) stuk.push(n ? af(rij[j], rij[j + 1]) : 0);
      kandidaten.forEach(function (p, nr) {
        if (volgorde.indexOf(p) >= 0) return;
        for (var i = 0; i <= n; i++) {
          var ruw = (af(rij[i], p) + af(p, rij[i + 1]) - stuk[i]) * perM + blijft[nr];
          if (nu + ruw > invoer.minuten + SPELING || ruw > maxErbij + SPELING || (beste && punten[nr] / Math.max(NAAM_MIN, ruw) < beste.w - SPELING)) continue;
          var kans = volgorde.slice(0, i).concat([p], volgorde.slice(i));
          var t = reken(invoer, kans).minuten, erbij = t - nu;
          if (t > invoer.minuten || erbij > maxErbij) continue;
          var w = punten[nr] / Math.max(NAAM_MIN, erbij);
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
    // Veel korter dan de tijd die je koos? Dan zeggen we waarom (de reden komt uit de keuze zelf, niet uit een gok).
    if (n && r.minuten < invoer.minuten * KORTER_DEEL) {
      zin += ' Korter dan je vroeg (' + Math.ceil(r.minuten - 1e-9) + ' van de ' + invoer.minuten + ' minuten): '
        + (n === invoer.plekken.length ? 'alle plekken zitten er al in.'
          : invoer.themas && invoer.themas.length && raak === invoer.plekken.filter(function (p) { return past(p, invoer.themas); }).length
            ? 'alle plekken die bij je keuze passen zitten er al in. Een andere plek gaat alleen mee als hij bijna op je weg ligt.'
            : 'een plek erbij past niet meer in je tijd.');
    }
    if (n && n === invoer.plekken.length) zin += ' Meer plekken zijn er nu niet.';
    return { plekken: volgorde.map(function (p) { return p.id; }), minuten: Math.ceil(r.minuten - 1e-9), meters: Math.round(r.meters), uitleg: zin };
  }
  // 678/631: tijdens het kiezen vragen we steeds dezelfde afstanden en blijftijden: elke reken we een keer uit.
  function onthoud(invoer) {
    var af = invoer.afstand || hemelsbreed, van = new Map(), bl = new Map();
    invoer.afstand = function (a, b) { var l = van.get(a), d; if (!l) van.set(a, l = new Map()); d = l.get(b); if (d === undefined) l.set(b, d = af(a, b)); return d; };
    invoer.blijf = function (p) { var d = bl.get(p); if (d === undefined) bl.set(p, d = blijfMinuten(p)); return d; };
  }
  function kies(invoer) {
    var fout = mis(invoer);
    if (fout) return weiger(fout);
    // 678/617b: een plek met `geenDoel` klinkt als je er langs komt, maar we kiezen er geen route om
    invoer = Object.assign({}, invoer, { plekken: invoer.plekken.filter(function (p) { return !p.geenDoel; }) });
    onthoud(invoer);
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
  function wegwijzer(T, net, vervoer, klaar) {
    var graf = T && net && VERVOER[vervoer] ? Object.assign({}, klaar || grafVan(T, net, VERVOER[vervoer].soort)) : null, kaal = graf;
    if (graf && vervoer === 'wandelen') graf.lopen = true;   // 678/623: wie loopt hoort niets over een rotonde
    // Met de laag voor de fiets: liever het fietsnetwerk, liever niet langs een drukke weg. De meters blijven de echte meters.
    if (graf && vervoer === 'fietsen' && net.randen.lf) graf = Object.assign({}, graf, { kost: Float64Array.from(graf.kost, function (x, j) { return x * weegFactor(net, graf.rand[j], vervoer); }) });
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
      return (benen[s] = { weg: true, meters: r.km * 1000, lijn: l, randen: r.stukken.map(function (x) { return { e: x.e, r: x.r }; }) });
    }
    function lus(a, b, niet, totM) {
      var ka = knoop(a), kb = knoop(b); if (!ka || !kb || ka.meter > BIJ_DE_WEG_M || kb.meter > BIJ_DE_WEG_M) return null;
      var st = lusZoek(graf, ka.knoop, kb.knoop, function (j) { return graf.kost[j]; }, niet, totM); if (!st) return null;
      var l = T.routeLijn({ stukken: st }, net).punten.map(function (q) { return { lat: q[1], lon: q[0] }; });
      return l.length ? { weg: true, lijn: l, randen: st } : null;
    }
    // 678/566: dezelfde twee punten, maar een wegvak dat het rondje al gebruikte telt `zwaar` keer zo lang. Zo komt er een
    // andere weg terug als die er is. De meters zijn de echte meters (de planner telt de lengte van elk wegvak, niet de kosten).
    function anders(a, b, gebruikt, zwaar) {
      var ka = knoop(a), kb = knoop(b);
      if (!graf || !ka || !kb || ka.meter > BIJ_DE_WEG_M || kb.meter > BIJ_DE_WEG_M) return null;
      var kost = new Float64Array(graf.kost.length);
      for (var j = 0; j < kost.length; j++) kost[j] = graf.kost[j] * (gebruikt[graf.rand[j]] ? zwaar : 1);
      var r = T.kortsteNet(Object.assign({}, graf, { kost: kost }), ka.knoop, kb.knoop);
      if (!r) return null;
      var l = T.routeLijn(r, net).punten.map(function (q) { return { lat: q[1], lon: q[0] }; });
      if (!l.length) return null;
      return { weg: true, meters: r.km * 1000, lijn: l, randen: r.stukken.map(function (x) { return { e: x.e, r: x.r }; }) };
    }
    return {
      been: been,
      anders: anders,
      net: net,
      graf: graf,
      kaal: kaal,   // de graaf van de planner zelf, zonder onze weging
      T: T, zelfde: function (n2, g2) { return wegwijzer(T, n2, vervoer, g2); },   // 678/569: dezelfde soort wijzer op een ander net
      // 678/562: de weg van waar je bent naar een punt verderop (van de route af). null = daar is geen weg.
      opnieuw: function (a, b, niet, totM) { var x = graf ? (niet ? lus(a, b, niet, totM) : been(a, b)) : null; return x && x.weg ? { lijn: x.lijn, randen: x.randen } : null; },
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
  // 678/566: `opties.ruimteM` = de meters die nog in je tijd passen. Daarmee zoekt elk stuk liever een weg die het rondje nog
  // niet gebruikte (eerst drie keer zo zwaar, dan twee, dan anderhalf). Zonder ruimte is het rondje de kortste weg, zoals altijd.
  var ANDERS = [3, 2, 1.5];
  function rondje(wijzer, start, plekken, opties) {
    var lijn = [], stukken = [], eind = [], begin = [], wegen = [], vorig = start;
    var ruimte = opties && opties.ruimteM > 0 ? opties.ruimteM : 0, gebruikt = {}, extra = 0;
    // met de laag voor de fiets is de gewone weg niet altijd de kortste: dan kan een andere weg terug ook even lang of korter zijn
    var met = !!(wijzer.net && wijzer.net.randen.lf), twee = function (w) { return w.randen.reduce(function (m, x) { return m + (gebruikt[x.e] ? wijzer.net.randen.m[x.e] : 0); }, 0); };
    plekken.concat([start]).forEach(function (p) {
      var b = wijzer.been(vorig, p);
      if (ruimte > 0 && b.weg && wijzer.anders && b.randen.some(function (x) { return gebruikt[x.e]; })) {
        for (var z = 0; z < ANDERS.length; z++) {
          var kans = wijzer.anders(vorig, p, gebruikt, ANDERS[z]);
          if (!kans || (kans.meters - b.meters <= 0.5 && !(met && twee(kans) < twee(b) - 1))) break;   // geen andere weg, of de straf verandert niets
          if (extra + kans.meters - b.meters <= ruimte) { extra += kans.meters - b.meters; b = kans; break; }
        }
      }
      if (b.weg) b.randen.forEach(function (x) { gebruikt[x.e] = 1; });
      begin.push(Math.max(0, lijn.length - 1)); wegen.push(b.weg ? b.randen : null);
      if (lijn.length && b.lijn.length && K.afstandM(lijn[lijn.length - 1], b.lijn[0]) > 1) lijn.push(b.lijn[0]);
      b.lijn.forEach(function (q, i) { if (!lijn.length || i || K.afstandM(lijn[lijn.length - 1], q) > 1) lijn.push(q); });
      stukken.push({ weg: b.weg, lijn: b.lijn });
      eind.push(lijn.length - 1); vorig = p;
    });
    if (lijn.length === 1) lijn.push({ lat: lijn[0].lat, lon: lijn[0].lon });   // alleen de plek waar je al staat
    var cum = K.cumulatief(lijn);
    var sm = plekken.map(function (p, i) { return { id: p.id, meter: cum[eind[i]], naastLijn: K.afstandM(p, lijn[eind[i]]) }; });
    // 678/562: de stukken weg met hun plek langs de lijn, voor de afslagen (LRAfslag.vanBenen)
    var benen = wegen.map(function (w, i) { return { randen: w, beginM: cum[begin[i]], eindM: cum[eind[i]] }; });
    return { lijn: lijn, cum: cum, sm: sm, stukken: stukken, benen: benen, extraM: extra, dubbelDeel: dubbelDeel(wijzer.net, wegen) };
  }
  // Welk deel van de weg je twee keer (of vaker) rijdt, in meters gerekend: 1 = alles heen en terug over dezelfde weg.
  function dubbelDeel(net, wegen) {
    if (!net) return 0;
    var tel = {}, tot = 0, dub = 0;
    wegen.forEach(function (w) { (w || []).forEach(function (x) { tel[x.e] = (tel[x.e] || 0) + 1; }); });
    Object.keys(tel).forEach(function (e) { var m = net.randen.m[e] * tel[e]; tot += m; if (tel[e] > 1) dub += m; });
    return tot > 0 ? dub / tot : 0;
  }
  // De meters die nog in de gekozen tijd passen, en de tijd en afstand van het rondje zoals het geworden is. EEN getal
  // voor het scherm: de keuze (`u`, van kies) plus wat de andere weg terug erbij deed.
  function ruimteM(minuten, u, vervoer) { return Math.max(0, minuten - u.minuten) / 60 * VERVOER[vervoer].kmu * 1000; }
  function rondjeTijd(u, r, vervoer) {
    var extra = r && r.extraM > 0 ? r.extraM : 0;
    return { minuten: u.minuten + Math.ceil(extra / 1000 / VERVOER[vervoer].kmu * 60 - 1e-9), meters: u.meters + Math.round(r && r.extraM < 0 ? r.extraM : extra) };
  }
  var DUBBEL_ZEG = 0.5;
  function dubbelZin(deel) {
    if (!(deel >= DUBBEL_ZEG)) return '';
    return deel >= 0.9 ? 'Je gaat heen en terug over dezelfde weg. Een andere weg terug is er niet, of past niet in je tijd.'
      : 'Voor een groot deel ga je heen en terug over dezelfde weg (ongeveer ' + Math.round(deel * 10) * 10 + ' procent). Een andere weg terug is er niet, of past niet in je tijd.';
  }

  // ---- "Van ... naar ...": de toeristische weg tussen twee plaatsen, met of zonder terugweg. Alles op het toestel.
  // WAT WE WEGEN staat hier en nergens anders. Zonder de laag voor de fiets komt het alleen uit de open gegevens in het net (Nationaal Wegenbestand,
  // Wegkenmerkendatabase, dorpskernen uit OpenStreetMap): de klasse van de weg, of het een fietspad is, de breedte, of de
  // straatnaam op "dijk" of "dyk" eindigt, en of het wegvak in een dorpskern ligt. Een getal onder 1 = liever, boven 1 =
  // liever niet. Water en uitzicht staan NIET in het net en wegen dus niet mee: we zeggen nergens dat een weg mooi is.
  var WEEG = {
    fiets: { fietspad: 0.8, klasse: [2, 2, 2, 2, 1.4, 1.1, 1, 1], smal: 0.9, dijk: 0.8, dorp: 0.9 },
    auto: { klasse: [Infinity, 3, 2, 2, 1.2, 1, 1, 1], smal: 1, dijk: 0.8, dorp: 1 },
    // De fiets op een net MET de laag (metLaag, kolom `lf`): het fietsnetwerk voor, de drukke weg achter. Gekozen door meten op 44 ritten.
    fietsLaag: { vrij: 0.8, naast: 1.5, op: 3, klasse: [2, 2, 2, 2, 1.4, 1.1, 1, 1], net: 0.6, natuur: 0.9, smal: 0.9, dijk: 0.8, dorp: 0.9 }
  };
  // 678/632: lichter dan dit wegen we een wegvak nooit (alles wat licht maakt tegelijk). Uit de tabel zelf, dus een ander gewicht gaat vanzelf mee.
  function lichtst(w, meer) { return [w.smal, w.dijk, w.dorp].concat(meer || []).reduce(function (a, f) { return a * Math.min(1, f); }, Math.min.apply(null, w.klasse.concat([w.fietspad, w.vrij, w.naast].filter(function (f) { return f > 0; })))); }
  var LAAGST = { auto: lichtst(WEEG.auto), fietsen: Math.min(lichtst(WEEG.fiets), lichtst(WEEG.fietsLaag, [WEEG.fietsLaag.net, WEEG.fietsLaag.natuur])) };
  var SMAL_CM = 450;           // een rijbaan tot 4,5 meter breed noemen we smal (een rustige landweg)
  var OMWEG_GRENS = 1.5;       // de toeristische weg is hoogstens de helft langer dan de kortste
  var STERKTES = [1, 0.5, 0.25, 0];                                    // past het niet binnen de grens: minder zwaar wegen
  var TERUG = [[1, 3], [0.5, 3], [0.5, 2], [0.25, 2], [0.25, 1.5], [0, 1.5], [0, 1]];   // [sterkte, hoe zwaar een stuk van de heenweg telt]
  // 678/621: past dit voertuig bij zo'n afstand? Alleen een zin en een knop; er verandert niets vanzelf.
  var TE_VER = { wandelen: { m: 15000, kmu: 4.5, naar: 'fietsen', werkwoord: 'lopen' }, fietsen: { m: 60000, kmu: 15, naar: 'auto', werkwoord: 'fietsen' } };
  function teVer(vervoer, meters, minuten) {
    var x = TE_VER[vervoer];
    if (!x || !(meters > x.m)) return null;
    var uur = Math.max(1, Math.round(minuten > 0 ? minuten / 60 : meters / 1000 / x.kmu));
    return { naar: x.naar, uur: uur, zin: 'Dat is ' + Math.round(meters / 1000) + ' kilometer ' + x.werkwoord + ', ongeveer ' + uur + ' uur.' };
  }
  var LOOP_MAX_KM = 15;        // verder lopen (een kant op) stellen we niet voor
  var FP = 16384;              // de vlag "fiets-/brommerpad" van het net

  // ---- Kosten per meter voor wie loopt. Onder 1 = liever, boven 1 = liever niet. Begin; bijstellen met proefroutes.
  var LOOPKOSTEN = {
    route: 0.5,            // hoort bij een wandelroute die op de kaart staat
    padNatuur: 0.55,       // een pad door natuur of langs water
    pad: 0.7,              // een ander pad, een karrenspoor of een rustige landweg
    straat: 1.0,           // een dorpsstraat of een stoep
    fietspad: 1.1,         // mag, maar je deelt het met fietsers
    fietspadNatuur: 0.9,
    doorgaand: 1.3,        // een doorgaande weg met een stoep, of in het dorp
    druk: 8.0,             // (was 4 tot 678/610) een weg van 60 of harder zonder pad ernaast
    routeDruk: 8.0,        // (was 2) een wandelroute die over zo'n weg gaat blijft een drukke weg
    onbekend: 2.0,         // keer zoveel: we weten niet of je er mag komen
    eigenKeuze: 0.6,       // keer zoveel voor een pad dat jij zelf aanwees
    liefstVerhard: 2.0     // keer zoveel voor een onverhard stuk, als je om verhard vroeg
  };
  var LSOORT = { PAD: 1, SPOOR: 2, FIETSPAD: 3, LANDWEG: 6, DOORGAAND: 7, TRAP: 8 }, LBIT = { NATUUR: 1, WATER: 2, ROUTE: 4, ONBEKEND: 8, DIJK: 32 };
  function isLoopnet(net) { return !!(net && net.randen && net.randen.s && net.randen.p && net.randen.dr); }
  function loopFactor(net, e, keuzes) {
    var r = net.randen, s = r.s[e], p = r.p[e], pad = s === LSOORT.PAD || s === LSOORT.SPOOR || s === LSOORT.TRAP, groen = !!(p & (LBIT.NATUUR | LBIT.WATER | LBIT.DIJK)), f;
    if (r.dr[e] === 3) f = p & LBIT.ROUTE ? LOOPKOSTEN.routeDruk : LOOPKOSTEN.druk;
    else if (p & LBIT.ROUTE) f = LOOPKOSTEN.route;
    else if (pad) f = groen ? LOOPKOSTEN.padNatuur : LOOPKOSTEN.pad;
    else if (s === LSOORT.LANDWEG) f = LOOPKOSTEN.pad;
    else if (s === LSOORT.FIETSPAD) f = groen ? LOOPKOSTEN.fietspadNatuur : LOOPKOSTEN.fietspad;
    else if (s === LSOORT.DOORGAAND) f = LOOPKOSTEN.doorgaand;
    else f = LOOPKOSTEN.straat;
    if (p & LBIT.ONBEKEND) f *= LOOPKOSTEN.onbekend;
    if (keuzes && keuzes.verhard && r.o && r.o[e] === 2) f *= LOOPKOSTEN.liefstVerhard;
    if (r.eigen && r.eigen[e]) f *= LOOPKOSTEN.eigenKeuze;
    return f;
  }
  function weegFactor(net, e, vervoer) {
    if (vervoer === 'wandelen' && isLoopnet(net)) return loopFactor(net, e);
    if (vervoer === 'fietsen' && net.randen.lf) return laagFactor(net, e);
    var r = net.randen, w = vervoer === 'auto' ? WEEG.auto : WEEG.fiets, pad = !!(r.f[e] & FP);
    var f = pad && w.fietspad ? w.fietspad : w.klasse[Math.max(0, Math.min(7, r.c[e]))];
    if (!pad && r.sm && r.sm[e] > 0 && r.sm[e] <= SMAL_CM) f *= w.smal;
    if (r.d && r.d[e]) f *= w.dijk;
    if (r.k && r.k[e] >= 130) f *= w.dorp;
    return f;
  }
  // ---- 678/614: de laag voor de fiets: per wegvak een byte met bits uit OpenStreetMap, in een EIGEN bestand (laag-fiets.json, ODbL; gemaakt door
  // tools/luisterroute-nieuw/fietslaag.js). Hier leggen we hem in het geheugen naast het net, als kolom `lf` in een kopie.
  var LAAG = { NET: 1, NAAST: 2, OP: 4, NATUUR: 8, WATER: 16, DIJK: 32 };
  // De vingerafdruk van een net: de nummers van de wegvakken, of (een uitsnede heeft die niet) hun knooppunten en meters, in volgorde.
  // 678/632: bij het hele net staat hij in het bestand zelf (kenVinger): dan hoeft de telefoon hem niet uit te rekenen. Alleen voor precies dat net.
  var VINGERS = new WeakMap();
  function kenVinger(net, v) { VINGERS.set(net, v); return net; }
  function netVinger(net) {
    if (VINGERS.has(net)) return VINGERS.get(net);
    var r = net.randen, h = 2166136261;
    function erbij(s) { for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } }
    function getal(g) {   // 678/631: hetzelfde als erbij(String(g)), maar zonder er tekst van te maken
      if (!(g >= 0) || g > 2147483647 || g !== (g | 0)) { erbij(String(g)); return; }
      var d = 1; while (g / d >= 10) d *= 10;
      for (; d >= 1; d /= 10) h = Math.imul(h ^ (48 + ((g / d) | 0) % 10), 16777619);
    }
    for (var e = 0; e < r.a.length; e++) if (r.id) getal(r.id[e]); else erbij(r.a[e] + ',' + r.b[e] + ',' + r.m[e] + ';');
    return h >>> 0;
  }
  // Een kopie van het net met de laag erbij, of null als de laag niet bij PRECIES dit net hoort. Dan rekenen we zonder.
  function metLaag(net, laag) {
    var n = net && net.randen ? net.randen.a.length : 0, lf = new Uint8Array(n), t;
    if (!n || !laag || laag.wegvakken !== n || laag.vinger !== netVinger(net)) return null;
    try { t = atob(laag.b64); } catch (e) { return null; }
    if (t.length !== n) return null;
    for (var i = 0; i < n; i++) lf[i] = t.charCodeAt(i);
    return Object.assign({}, net, { naamsvermelding: laag.naamsvermelding, randen: Object.assign({}, net.randen, { lf: lf }) });
  }
  function laagFactor(net, e) {
    var r = net.randen, b = r.lf[e], w = WEEG.fietsLaag, pad = !!(r.f[e] & FP), f;
    if (pad) f = b & LAAG.NAAST ? w.naast : w.vrij;
    else {
      f = w.klasse[Math.max(0, Math.min(7, r.c[e]))];
      if (b & LAAG.OP) f = Math.max(f, w.op); else if (r.sm && r.sm[e] > 0 && r.sm[e] <= SMAL_CM) f *= w.smal;
    }
    if (b & LAAG.NET) f *= w.net;
    if (b & LAAG.NATUUR) f *= w.natuur;
    if ((r.d && r.d[e]) || (b & LAAG.DIJK)) f *= w.dijk;
    if (r.k && r.k[e] >= 130) f *= w.dorp;
    return f;
  }
  // Langs een drukke weg: een fietspad er pal naast, de rijbaan zelf, of een doorgaande weg van het Rijk of de provincie waar geen fietspad ligt.
  function langsDruk(net, e) { var r = net.randen; return !!(r.lf[e] & (LAAG.NAAST | LAAG.OP)) || (!(r.f[e] & FP) && r.c[e] <= 3); }
  // Waar een rit over gaat, in meters. null = de laag is er niet, dan weten we het niet.
  function langs(net, randen) {
    if (!net || !net.randen.lf) return null;
    var r = net.randen, u = { meters: 0, netM: 0, drukM: 0, natuurM: 0, dijkM: 0 };
    (randen || []).forEach(function (x) {
      var m = r.m[x.e], b = r.lf[x.e];
      u.meters += m;
      if (b & LAAG.NET) u.netM += m;
      if (langsDruk(net, x.e)) u.drukM += m;
      if (b & LAAG.NATUUR) u.natuurM += m;
      if ((r.d && r.d[x.e]) || (b & LAAG.DIJK)) u.dijkM += m;
    });
    return u;
  }
  // De zinnen daarbij, elk apart. Alleen meters uit de gegevens, nooit een oordeel. `snel` = je koos de kortste weg: dan alleen de drukke weg.
  var LANGS_ZEG_M = 200;
  function maatZin(m) { return m >= 950 ? km(m) : Math.max(50, Math.round(m / 50) * 50) + ' meter'; }
  function langsZinnen(l, snel) {
    if (!l || !(l.meters > 0)) return [];
    var z = [l.drukM >= LANGS_ZEG_M ? maatZin(l.drukM) + ' gaat langs een drukke weg.' : l.drukM >= 50 ? 'Je rijdt bijna nergens langs een drukke weg.' : 'Je rijdt nergens langs een drukke weg.'];
    if (snel) return z;
    z.push(Math.round(l.netM / l.meters * 100) + ' procent gaat over het fietsnetwerk (de bordjes met knooppunten).');
    if (l.natuurM >= LANGS_ZEG_M) z.push(maatZin(l.natuurM) + ' gaat door natuur.');
    if (l.dijkM >= LANGS_ZEG_M) z.push(maatZin(l.dijkM) + ' gaat over een dijk, of over een weg die zo heet.');
    return z;
  }
  // 678/611: een rondje vanaf elke plek rekent op een UITSNEDE van het grote net: elk wegvak met een eind binnen `km` van het begin, in een kopie met eigen
  // nummers voor de knopen. Het grote net zelf verandert niet.
  function uitsnede(net, p, km) {
    var r = net.randen, k = net.knopen, dy = km / 111.32 * 1e5, dx = dy / Math.cos(p.lat * Math.PI / 180), x0 = p.lon * 1e5, y0 = p.lat * 1e5, kol = Object.keys(r), kies = [], e, i;
    var om = new Int32Array(k.x.length).fill(-1), kn = { x: [], y: [] }, rn = {};
    function binnen(q) { return Math.abs(k.x[q] - x0) <= dx && Math.abs(k.y[q] - y0) <= dy; }
    function knoop(q) { if (om[q] < 0) { om[q] = kn.x.length; kn.x.push(k.x[q]); kn.y.push(k.y[q]); } return om[q]; }
    for (e = 0, i = r.a.length; e < i; e++) if (binnen(r.a[e]) || binnen(r.b[e])) kies.push(e);
    kol.forEach(function (c) { var s = r[c], d = rn[c] = new Array(kies.length), kn2 = c === 'a' || c === 'b'; if (kn2) for (i = 0; i < kies.length; i++) d[i] = knoop(s[kies[i]]); else for (i = 0; i < kies.length; i++) d[i] = s[kies[i]]; });
    return Object.assign({}, net, { knopen: kn, randen: rn });
  }
  function bereikKm(vervoer, minuten) { return minuten * (vervoer === 'auto' ? 50 : VERVOER[vervoer].kmu) / 60 / 2 + 2; }
  // ---- 678/632: HET NET EN ZIJN GRAAF BLIJVEN LIGGEN. De graaf van de planner (wie mag waar) rekenen we een keer uit per net. Wie een wegvak knipt of
  // dichtzet verandert maar een paar wegvakken: `graafMet` neemt de rest over en laat de planner alleen die paar opnieuw bekijken. Er komt precies dezelfde graaf uit
  // als de planner voor het hele nieuwe net zou maken (check_lr_nieuw_snel vergelijkt ze).
  var GRAFEN = new WeakMap(), DIJKNET = new WeakMap();
  function grafVan(T, net, soort) {
    var l = GRAFEN.get(net); if (!l || l.T !== T) GRAFEN.set(net, l = { T: T });
    return l[soort] || (l[soort] = T.grafVanNet(net, {}, soort));
  }
  // `graf` is de graaf van het net ervoor; `anders` = de wegvakken die in `net2` nieuw of veranderd zijn. Wegvakken en knopen komen er alleen achteraan bij.
  function graafMet(T, graf, net2, anders) {
    var r2 = net2.randen, n2 = net2.knopen.x.length, n = graf.n, is = {}, om = {}, terug = [], mini = { randen: {}, knopen: { x: [], y: [] } }, bij = {}, weg = 0, i, j, u;
    anders = anders.filter(function (e) { return !is[e] && (is[e] = 1); }).sort(function (a, b) { return a - b; });
    function knoop(q) { if (om[q] === undefined) { om[q] = terug.length; terug.push(q); mini.knopen.x.push(net2.knopen.x[q]); mini.knopen.y.push(net2.knopen.y[q]); } return om[q]; }
    Object.keys(r2).forEach(function (c) { mini.randen[c] = anders.map(function (e) { return c === 'a' || c === 'b' ? knoop(r2[c][e]) : r2[c][e]; }); });
    ['kom', 'gemeenten'].forEach(function (k) { if (net2[k] !== undefined) mini[k] = net2[k]; });
    var gm = T.grafVanNet(mini, {}, graf.soort);
    function lijst(q) { return bij[q] || (bij[q] = []); }
    for (i = 0; i < gm.n; i++) for (j = gm.begin[i]; j < gm.begin[i + 1]; j++) lijst(terug[i]).push({ naar: terug[gm.naar[j]], rand: anders[gm.rand[j]], terug: gm.terug[j], kost: gm.kost[j] });
    // de oude bogen van die wegvakken vallen weg: ze staan bij de knopen waar het wegvak in het OUDE net op uitkwam
    var r1 = graf.net.randen, n1 = r1.a.length;
    anders.forEach(function (e) { if (e < n1) { lijst(r1.a[e]); lijst(r1.b[e]); } });
    var raak = Object.keys(bij).map(Number).sort(function (a, b) { return a - b; });
    raak.forEach(function (q) {
      var oud = [], z;
      if (q < n) for (z = graf.begin[q]; z < graf.begin[q + 1]; z++) if (is[graf.rand[z]]) weg++; else oud.push({ naar: graf.naar[z], rand: graf.rand[z], terug: graf.terug[z], kost: graf.kost[z] });
      bij[q] = oud.concat(bij[q]).sort(function (a, b) { return a.rand - b.rand || a.terug - b.terug; });
    });
    var m2 = graf.rand.length - weg + gm.rand.length, begin = new Int32Array(n2 + 1), naar = new Int32Array(m2), rand = new Int32Array(m2), terugV = new Uint8Array(m2), kost = new Float64Array(m2), p = 0, van = 0;
    function neem(tot) {   // de knopen van `van` tot `tot` zoals ze waren
      var eind = Math.min(tot, n), a, b; if (van >= eind) { for (; van < tot; van++) begin[van] = p; return; }
      a = graf.begin[van]; b = graf.begin[eind]; naar.set(graf.naar.subarray(a, b), p); rand.set(graf.rand.subarray(a, b), p); terugV.set(graf.terug.subarray(a, b), p); kost.set(graf.kost.subarray(a, b), p);
      for (i = van; i < eind; i++) begin[i] = graf.begin[i] - a + p; p += b - a; van = eind; for (; van < tot; van++) begin[van] = p;
    }
    raak.forEach(function (q) { neem(q); begin[q] = p; bij[q].forEach(function (x) { naar[p] = x.naar; rand[p] = x.rand; terugV[p] = x.terug; kost[p++] = x.kost; }); van = q + 1; });
    neem(n2); begin[n2] = p; u = Object.assign({}, graf, { net: net2, begin: begin, naar: naar, rand: rand, terug: terugV, kost: kost, n: n2 });
    return u;
  }
  // welke wegvakken je met dit vervoer mag gebruiken, met plaats voor `erbij` nieuwe
  function magVan(graf, erbij) { var m = new Uint8Array(graf.net.randen.a.length + (erbij || 0)), l = graf.rand; for (var j = 0; j < l.length; j++) m[l[j]] = 1; return m; }
  // De kortste weg op zo'n graaf, op dezelfde manier als kortsteNet van de planner (dezelfde weg, ook als er twee even lang zijn), maar de prijs van een wegvak
  // vragen we pas als we er langs komen (`prijs(boog)`). Dan hoeft hij niet eerst voor heel Friesland uitgerekend te worden. Geeft de bogen, of null.
  // `laagst` (mag weg) = zo licht wegen we een wegvak hoogstens, als deel van `basis`. Dan zoekt hij naar het doel toe: elke knoop telt mee met wat er hemelsbreed
  // op zijn minst nog bij komt. Dat is nooit te veel (de goedkoopste meter van dit net, uitgerekend uit elk wegvak), dus de weg blijft de kortste.
  function zoeker(graf, basis, vervoer) {   // `vervoer` = onthoud de laagste prijs per meter bij dit net (678/866)
    var kx = graf.net.knopen.x, ky = graf.net.knopen.y, plat = 0, minst = -1, hv = new Float64Array(graf.n);
    function recht(a, b) { var dx = (kx[a] - kx[b]) * plat, dy = ky[a] - ky[b]; return Math.sqrt(dx * dx + dy * dy); }
    function goedkoopst() {
      var i, j, q, d; plat = Math.cos((graf.n ? ky[0] : 0) / 1e5 * Math.PI / 180); minst = vervoer ? laagsteVan(graf.net, vervoer) : -1;
      if (minst >= 0) return;
      minst = Infinity;
      for (i = 0; i < graf.n; i++) for (j = graf.begin[i]; j < graf.begin[i + 1]; j++) { d = recht(i, graf.naar[j]); if (d > 0 && (q = basis(j) / d) < minst) minst = q; }
      minst = minst < Infinity ? minst * (1 - 1e-9) : 0;
      if (vervoer) { q = LAAGSTE.get(graf.net) || {}; q[vervoer] = minst; LAAGSTE.set(graf.net, q); }
    }
    var n = graf.n, dist = new Float64Array(n), merk = new Int32Array(n), vorig = new Int32Array(n), ronde = 0, hk = new Float64Array(4096), hn = new Int32Array(4096), hl = 0;
    function duw(d, x) {
      if (hl === hk.length) { var g1 = new Float64Array(hl * 2), g2 = new Int32Array(hl * 2); g1.set(hk); g2.set(hn); hk = g1; hn = g2; }
      var i = hl++;
      while (i > 0) { var o = (i - 1) >> 1; if (hk[o] <= d) break; hk[i] = hk[o]; hn[i] = hn[o]; i = o; }
      hk[i] = d; hn[i] = x;
    }
    return function (van, naar, prijs, laagst) {
      var begin = graf.begin, buur = graf.naar, r = graf.net.randen, j, v, i, a, per = 0;
      if (laagst > 0 && basis) { if (minst < 0) goedkoopst(); per = minst * laagst; }
      ronde++; hl = 0; merk[van] = ronde; dist[van] = 0; vorig[van] = -1; hv[van] = per ? recht(van, naar) : 0; duw(per * hv[van], van);
      while (hl) {
        var d = hk[0], u = hn[0], ld = hk[--hl], lx = hn[hl];
        for (i = 0; ;) { a = 2 * i + 1; if (a >= hl) break; if (a + 1 < hl && hk[a + 1] < hk[a]) a++; if (hk[a] >= ld) break; hk[i] = hk[a]; hn[i] = hn[a]; i = a; }
        hk[i] = ld; hn[i] = lx;
        if (u === naar) break;
        var du = dist[u]; if (d > (per ? du + per * hv[u] : du)) continue;
        for (j = begin[u]; j < begin[u + 1]; j++) {
          v = buur[j]; var nd = du + prijs(j);
          if (nd < (merk[v] === ronde ? dist[v] : Infinity)) {
            if (per && merk[v] !== ronde) hv[v] = recht(v, naar);
            merk[v] = ronde; dist[v] = nd; vorig[v] = j; duw(per ? nd + per * hv[v] : nd, v);
          }
        }
      }
      if (merk[naar] !== ronde) return null;
      var uit = [], x = naar; while (x !== van) { j = vorig[x]; uit.push({ e: graf.rand[j], r: graf.terug[j] ? 't' : 'h' }); x = graf.terug[j] ? r.b[graf.rand[j]] : r.a[graf.rand[j]]; }
      return uit.reverse();
    };
  }
  // 678/838: een rondje en over dezelfde weg terug. Hier telt niet de knoop maar de boog (wegvak plus richting): je mag dus nog eens over een
  // knooppunt. Alleen HET BEGIN is beperkt (niet over `niet`, de weg achter je), en nergens keer je om op hetzelfde wegvak. `totM` = zo ver zoeken we hoogstens.
  function lusZoek(graf, van, naar, prijs, niet, totM) {
    var r = graf.net.randen, m = graf.rand.length, dist = new Map(), vorig = new Map(), meter = new Map(), heap = [], i, j, k;
    function duw(d, x) { var p = heap.push([d, x]) - 1, o; while (p && heap[o = (p - 1) >> 1][0] > d) { heap[p] = heap[o]; p = o; } heap[p] = [d, x]; }
    function pak() { var uit = heap[0], l = heap.pop(), p = 0, c; if (heap.length) { while ((c = 2 * p + 1) < heap.length) { if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= l[0]) break; heap[p] = heap[c]; p = c; } heap[p] = l; } return uit; }
    function neem(j, d, w, v) { if (d < (dist.has(j) ? dist.get(j) : Infinity) && w <= totM) { dist.set(j, d); meter.set(j, w); vorig.set(j, v); duw(d, j); } }
    if (van === naar || !m) return null;
    for (i = graf.begin[van]; i < graf.begin[van + 1]; i++) if (!niet[graf.rand[i]]) neem(i, prijs(i), r.m[graf.rand[i]], -1);
    while (heap.length) {
      var x = pak(); j = x[1]; if (x[0] > dist.get(j)) continue;
      if (graf.naar[j] === naar) { var uit = []; for (; j >= 0; j = vorig.get(j)) uit.push({ e: graf.rand[j], r: graf.terug[j] ? 't' : 'h' }); return uit.reverse(); }
      for (k = graf.begin[graf.naar[j]]; k < graf.begin[graf.naar[j] + 1]; k++) if (graf.rand[k] !== graf.rand[j]) neem(k, x[0] + prijs(k), meter.get(j) + r.m[graf.rand[k]], j);
    }
    return null;
  }
  // De wijzer voor een reis: `weg(a, b, opties)` geeft de weg van a naar b, of null als er geen weg is.
  // opties: { toeristisch: 0..1 (hoe zwaar we wegen), vermijd: { wegvak: 1 }, zwaar: getal, geenSnelweg: true, druk: getal (alleen fiets met de laag:
  // een drukke weg telt nog zoveel keer zwaarder) }.
  // `klaar` = de graaf van dit net, als die er al is (graafMet).
  function reiswijzer(T, net, vervoer, klaar) {
    if (!T || !net || !VERVOER[vervoer]) return null;
    inHokken(net);   // 678/831: een weg terug vraagt tientallen keren "op welke weg is dit"; zonder hokken liep hij daarvoor steeds heel Friesland na. Kopieen erven ze
    var graf = Object.assign({}, klaar || grafVan(T, net, VERVOER[vervoer].soort)), r = net.randen, auto = vervoer === 'auto'; if (vervoer === 'wandelen') graf.lopen = true;
    var knopen = {}, gehad = {}, kortste = null, factor = new Float64Array(r.a.length).fill(NaN), rand = graf.rand, kost = graf.kost;
    // De gewone kosten: voor de auto de minuten van de planner, voor fiets en voet de meters (de snelheid is overal gelijk).
    function basis(j) { return auto ? kost[j] : r.m[rand[j]]; }
    function weegt(e) { var f = factor[e]; return f === f ? f : (factor[e] = weegFactor(net, e, vervoer)); }
    function knoop(p) {
      var s = p.lat + ',' + p.lon; if (knopen[s] !== undefined) return knopen[s];
      var k = T.dichtsteKnoopNet(graf, p.lat, p.lon); return (knopen[s] = k && k.meter <= VER_VAN_WEG_M ? k.knoop : -1);
    }
    function weg(a, b, opties) {
      opties = opties || {};
      var ka = knoop(a), kb = knoop(b);
      if (ka < 0 || kb < 0) return null;
      var st = opties.toeristisch || 0, vermijd = opties.vermijd || null, straf = opties.straf || null, zwaar = opties.zwaar || 1, druk = opties.druk > 1 && r.lf ? opties.druk : 0;
      var niet = opties.niet || null, dicht = st > 0 || !!opties.geenSnelweg, naam = vermijd || straf || niet ? '' : [ka, kb, st, dicht ? 1 : 0, dicht ? druk : 0].join(' ');   // een autosnelweg hoort nooit bij de toeristische weg, hoe licht we ook wegen
      if (gehad[naam]) return Object.assign({}, gehad[naam]);   // dezelfde vraag, dezelfde weg (Mooi en Snel vergelijken allebei met de kortste)
      function prijs(j) {
        var e = rand[j], w = weegt(e), f = w === Infinity ? (dicht ? Infinity : 1) : 1 + (w - 1) * st;
        return basis(j) * f * (vermijd && vermijd[e] ? zwaar : 1) * (druk && langsDruk(net, e) ? druk : 1) * (straf ? straf(e, graf.terug[j]) : 1);
      }
      kortste = kortste || zoeker(graf, basis, vervoer);
      var stukken = niet ? lusZoek(graf, ka, kb, prijs, niet, opties.totM) : kortste(ka, kb, dicht || vermijd || straf ? prijs : basis, LAAGST[vervoer] ? 1 + (Math.min(1, LAAGST[vervoer]) - 1) * st : 0);
      if (!stukken) return null;
      var u = { stukken: stukken };
      var meters = 0, minuten = 0, randen = [], snelweg = false;
      u.stukken.forEach(function (s) {
        meters += r.m[s.e]; randen.push({ e: s.e, r: s.r });
        if (auto) minuten += r.m[s.e] / 1000 / T_AUTO[Math.max(0, Math.min(7, r.c[s.e]))] * 60;
        if (r.c[s.e] === 0) snelweg = true;
      });
      if (!auto) minuten = meters / 1000 / VERVOER[vervoer].kmu * 60;
      var lijn = T.routeLijn(u, net).punten.map(function (q) { return { lat: q[1], lon: q[0] }; });
      if (!lijn.length) lijn = [{ lat: net.knopen.y[ka] / 1e5, lon: net.knopen.x[ka] / 1e5 }];
      var uit = { meters: meters, minuten: minuten, lijn: lijn, randen: randen, snelweg: snelweg };
      if (naam) gehad[naam] = uit;
      return Object.assign({}, uit);
    }
    return { weg: weg, vervoer: vervoer, net: net, graf: graf, T: T, zelfde: function (n2, g2) { return reiswijzer(T, n2, vervoer, g2); },
      // 678/562: van de route af: weer de toeristische weg, nooit de snelweg
      opnieuw: function (a, b, niet, totM) { var x = weg(a, b, { toeristisch: 1, geenSnelweg: true, niet: niet, totM: totM }); return x ? { lijn: x.lijn, randen: x.randen } : null; } };
  }
  var T_AUTO = [100, 100, 80, 80, 60, 60, 30, 30];   // dezelfde snelheden per wegklasse als de planner (autoSnelheid)
  var VER_VAN_WEG_M = 400;                            // verder van een weg: dan kennen we daar geen weg

  // ---- 678/567: een EIGEN plek (een adres, of waar je nu bent) als begin of eind van een reis. Het wegennet is voor een reis
  // niet in stukjes geknipt: het dichtstbijzijnde knooppunt ligt op een lange weg soms een kilometer van je adres. Daarom
  // knippen we het wegvak waar de plek aan ligt daar in tweeen -- in een KOPIE van het net, alleen voor deze reis. Het net
  // zelf verandert nooit. `mag[e]` = dit wegvak mag je met dit vervoer gebruiken (uit de graaf van de planner).
  var HANG_KNOOP_M = 12;       // zo dicht bij een eind van het wegvak: dan is dat knooppunt de plek
  var GRAAD5_M = 1.1132;       // een honderdduizendste graad noord-zuid, in meters
  function dichtsteWegvak(net, mag, p, ver) {   // `ver` = zo ver kijken we hoogstens (standaard VER_VAN_WEG_M)
    var r = net.randen, k = net.knopen, x0 = p.lon * 1e5, y0 = p.lat * 1e5, cl = Math.cos(p.lat * Math.PI / 180);
    var beste = null, bd = ver || VER_VAN_WEG_M, lijst = HOKKEN.has(net) ? uitHok(HOKKEN.get(net), x0, y0, bd / GRAAD5_M + 2, cl, r.a.length) : null;
    for (var nr = 0, hoeveel = lijst ? lijst.length : r.a.length; nr < hoeveel; nr++) {
      var e = lijst ? lijst[nr] : nr;
      if (mag && !mag[e]) continue;
      var a = r.a[e], ax = (k.x[a] - x0) * cl, ay = k.y[a] - y0;
      if (Math.sqrt(ax * ax + ay * ay) * GRAAD5_M - r.m[e] * 1.05 - 5 > bd) continue;   // dit wegvak kan niet dichterbij komen
      var g = r.g[e] || [], px = k.x[a], py = k.y[a], n = g.length / 2 + 1;
      for (var i = 1; i <= n; i++) {
        var qx = i < n ? px + g[2 * i - 2] : k.x[r.b[e]], qy = i < n ? py + g[2 * i - 1] : k.y[r.b[e]];
        var sx = (px - x0) * cl, sy = py - y0, vx = (qx - px) * cl, vy = qy - py, l2 = vx * vx + vy * vy;
        var t = l2 ? Math.max(0, Math.min(1, -(sx * vx + sy * vy) / l2)) : 0;
        var dx = sx + t * vx, dy = sy + t * vy, d = Math.sqrt(dx * dx + dy * dy) * GRAAD5_M;
        if (d < bd) { bd = d; beste = { e: e, meter: d, i: i, x: Math.round(px + t * (qx - px)), y: Math.round(py + t * (qy - py)) }; }
        px = qx; py = qy;
      }
    }
    return beste;
  }
  // 678/632: wie tientallen plekken aan hetzelfde net hangt (een rondje) legt eerst alle wegvakken in hokken van ongeveer een kilometer: dan kijken we per plek alleen in de hokken
  // eromheen, van laag nummer naar hoog, zoals anders. Een wegvak dat geknipt wordt blijft binnen zijn hok; wat er daarna bij komt bekijken we altijd.
  var HOKKEN = new WeakMap(), HOK = 1000;   // honderdduizendsten van een graad
  function inHokken(net) {
    if (HOKKEN.has(net)) return net;
    var r = net.randen, kx = net.knopen.x, ky = net.knopen.y, n = r.a.length, rand = [new Int32Array(n), new Int32Array(n), new Int32Array(n), new Int32Array(n)], w = Infinity, o = -Infinity, z = Infinity, h = -Infinity, e, i, x, y;
    for (e = 0; e < n; e++) {
      var px = kx[r.a[e]], py = ky[r.a[e]], x0 = px, x1 = px, y0 = py, y1 = py, g = r.g[e] || [];
      for (i = 0; i <= g.length; i += 2) {
        if (i < g.length) { px += g[i]; py += g[i + 1]; } else { px = kx[r.b[e]]; py = ky[r.b[e]]; }
        if (px < x0) x0 = px; else if (px > x1) x1 = px;
        if (py < y0) y0 = py; else if (py > y1) y1 = py;
      }
      x0 = rand[0][e] = Math.floor(x0 / HOK); x1 = rand[1][e] = Math.floor(x1 / HOK); y0 = rand[2][e] = Math.floor(y0 / HOK); y1 = rand[3][e] = Math.floor(y1 / HOK);
      if (x0 < w) w = x0; if (x1 > o) o = x1; if (y0 < z) z = y0; if (y1 > h) h = y1;
    }
    var breed = n ? o - w + 1 : 0, hoog = n ? h - z + 1 : 0, begin = new Int32Array(breed * hoog + 1);
    for (e = 0; e < n; e++) for (x = rand[0][e]; x <= rand[1][e]; x++) for (y = rand[2][e]; y <= rand[3][e]; y++) begin[(x - w) * hoog + y - z + 1]++;
    for (i = 0; i < breed * hoog; i++) begin[i + 1] += begin[i];
    var vul = begin.slice(), lijst = new Int32Array(begin[breed * hoog]);
    for (e = 0; e < n; e++) for (x = rand[0][e]; x <= rand[1][e]; x++) for (y = rand[2][e]; y <= rand[3][e]; y++) lijst[vul[(x - w) * hoog + y - z]++] = e;
    HOKKEN.set(net, { n: n, w: w, z: z, breed: breed, hoog: hoog, begin: begin, lijst: lijst });
    return net;
  }
  function uitHok(h, x0, y0, ver, cl, nu) {
    var gezien = {}, uit = [], x, y, i, dx = ver / cl;
    for (x = Math.max(0, Math.floor((x0 - dx) / HOK) - h.w); x <= Math.min(h.breed - 1, Math.floor((x0 + dx) / HOK) - h.w); x++) for (y = Math.max(0, Math.floor((y0 - ver) / HOK) - h.z); y <= Math.min(h.hoog - 1, Math.floor((y0 + ver) / HOK) - h.z); y++) {
      for (i = h.begin[x * h.hoog + y]; i < h.begin[x * h.hoog + y + 1]; i++) if (!gezien[h.lijst[i]]) { gezien[h.lijst[i]] = 1; uit.push(h.lijst[i]); }
    }
    uit.sort(function (a, b) { return a - b; });
    for (i = h.n; i < nu; i++) uit.push(i);
    return uit;
  }
  // Een kolom met een waarde erbij: een nieuwe rij, of (`eigen`) dezelfde rij als dat kan. 678/632: een rij getallen in een keer gekopieerd.
  function erachter(v, x, eigen) {
    if (ArrayBuffer.isView(v)) { var u = new v.constructor(v.length + 1); u.set(v); u[v.length] = x; return u; }
    if (eigen) { v.push(x); return v; }
    var l = v.slice(); l.push(x); return l;
  }
  // Geeft { net, knoop, meter, geknipt } of null (geen weg binnen VER_VAN_WEG_M). `net` is het net zelf als de plek bij een
  // knooppunt ligt, anders een kopie met een knooppunt en een wegvak erbij. Het nieuwe wegvak krijgt het hoogste nummer.
  // `eigen` = dit net is al een kopie van wie het vraagt: dan knippen we erin, in plaats van weer een hele kopie te maken (678/631).
  // `hoogstens` = verder van een weg dan dit: dan knippen we niet.
  function hangAan(net, mag, p, eigen, hoogstens) {
    var w = dichtsteWegvak(net, mag, p, Math.max(hoogstens || 0, VER_VAN_WEG_M));
    if (!w || w.meter > hoogstens) return null;
    var r = net.randen, k = net.knopen, e = w.e, a = r.a[e], b = r.b[e], cl = Math.cos(p.lat * Math.PI / 180);
    function tot(x, y, x2, y2) { var dx = (x - x2) * cl, dy = y - y2; return Math.sqrt(dx * dx + dy * dy) * GRAAD5_M; }
    if (tot(k.x[a], k.y[a], w.x, w.y) <= HANG_KNOOP_M) return { net: net, knoop: a, meter: w.meter, geknipt: false };
    if (tot(k.x[b], k.y[b], w.x, w.y) <= HANG_KNOOP_M) return { net: net, knoop: b, meter: w.meter, geknipt: false };
    var g = r.g[e] || [], n = g.length / 2 + 1, px = k.x[a], py = k.y[a], voor = 0, na = 0;
    // de lengte voor en na de knip, langs de vorm van het wegvak: daarmee verdelen we de meters van het wegvak
    for (var i = 1; i <= n; i++) {
      var qx = i < n ? px + g[2 * i - 2] : k.x[b], qy = i < n ? py + g[2 * i - 1] : k.y[b];
      if (i < w.i) voor += tot(px, py, qx, qy);
      else if (i > w.i) na += tot(px, py, qx, qy);
      else { voor += tot(px, py, w.x, w.y); na += tot(w.x, w.y, qx, qy); }
      if (i === w.i) var kx = qx, ky = qy;   // het punt van het wegvak net na de knip
      px = qx; py = qy;
    }
    var k2 = eigen ? k : {}, r2 = eigen ? r : {}, mb = r.m[e], nieuw = k.x.length, e2 = r.a.length;
    k2.x = erachter(k.x, w.x, eigen); k2.y = erachter(k.y, w.y, eigen);
    Object.keys(r).forEach(function (v) { r2[v] = erachter(r[v], r[v][e], eigen); });
    var m1 = voor + na > 0 ? Math.round(mb * voor / (voor + na)) : 0;
    r2.b[e] = nieuw; r2.g[e] = g.slice(0, 2 * (w.i - 1)); r2.m[e] = m1;
    r2.a[e2] = nieuw; r2.b[e2] = b; r2.m[e2] = mb - m1;
    r2.g[e2] = w.i < n ? [kx - w.x, ky - w.y].concat(g.slice(2 * w.i)) : [];
    var uit = eigen ? net : Object.assign({}, net, { knopen: k2, randen: r2 });
    if (HOKKEN.has(net)) HOKKEN.set(uit, HOKKEN.get(net));
    return { net: uit, knoop: nieuw, meter: w.meter, geknipt: true, wegvak: e, erbij: e2 };
  }
  // Het hele wegennet van Friesland draagt de dijknaam niet als veld: die leiden we af uit de straatnaam, met dezelfde regel
  // als de uitsnede voor Stavoren tot Sneek. Een kopie; het net zelf blijft zoals het is.
  var DIJK_RE = /(dijk|dyk)$/i;
  function metDijk(net) {
    if (!net || !net.randen || net.randen.d || !net.randen.n) return net;
    if (DIJKNET.has(net)) return DIJKNET.get(net);
    var r = net.randen, d = new Array(r.a.length), namen = net.namen || [], ja = {};
    for (var e = 0; e < d.length; e++) { var nr = r.n[e]; if (ja[nr] == null) ja[nr] = DIJK_RE.test(String(namen[nr] || '').trim()) ? 1 : 0; d[e] = ja[nr]; }
    var uit = Object.assign({}, net, { randen: Object.assign({}, r, { d: d }) }); DIJKNET.set(net, uit); return uit;
  }
  // Een reis met eigen plekken. `plekken` = [{lat,lon}, ...] in de volgorde van de reis. Geeft { wijzer, plekken } met de plek
  // van elk aangehangen knooppunt (daar begint of eindigt de lijn), of { geweigerd: nummer } als die plek te ver van een weg ligt.
  function reisMet(T, net, vervoer, plekken) {
    if (!T || !net || !VERVOER[vervoer]) return null;
    var met = metDijk(net), graf = grafVan(T, met, VERVOER[vervoer].soort), h = hangAlle(met, graf, plekken);
    if (h.geweigerd != null) return h;
    return { wijzer: reiswijzer(T, h.net, vervoer, h.knips.length ? graafMet(T, graf, h.net, h.anders) : graf), plekken: h.punten };
  }
  // Alle plekken aan het net, in volgorde. Geeft { net, punten, knips: [{ e, e2 }], anders: [wegvak] } of { geweigerd: nummer }.
  function hangAlle(net, graf, plekken, ver) {
    var mag = magVan(graf, plekken.length), knips = [], punten = [], anders = [];
    for (var i = 0; i < plekken.length; i++) {
      var h = hangAan(net, mag, plekken[i], false, ver);
      if (!h) return { geweigerd: i };
      if (h.geknipt) { net = h.net; mag[h.erbij] = 1; knips.push({ e: h.wegvak, e2: h.erbij }); anders.push(h.wegvak, h.erbij); }
      punten.push({ lat: net.knopen.y[h.knoop] / 1e5, lon: net.knopen.x[h.knoop] / 1e5, meter: Math.round(h.meter) });
    }
    return { net: net, punten: punten, knips: knips, anders: anders };
  }
  // 678/569: plekken erbij op het net van een rit die AL LOOPT (waar je nu bent, en je tussenstop). Elk dichtstbijzijnd wegvak
  // wordt geknipt in een KOPIE van het net; er komt een wijzer van dezelfde soort op dat net. `benen` zet de wegvakken van de
  // rit die al liep om naar het nieuwe net: een geknipt wegvak is daar twee wegvakken, in de rijrichting.
  // Geeft { wijzer, punten: [{ lat, lon, meter }], benen(benen) }, of { geweigerd: nummer } als een plek te ver van een weg ligt.
  function metPlekken(wijzer, plekken, ver) {   // `ver` = zo ver van een weg mag een plek hoogstens liggen (678/767; standaard VER_VAN_WEG_M)
    if (!wijzer || !wijzer.net || !wijzer.graf || !wijzer.zelfde) return null;
    var h = hangAlle(wijzer.net, wijzer.graf, plekken, ver), knips = h.knips, punten = h.punten;
    if (h.geweigerd != null) return h;
    function om(randen) {
      knips.forEach(function (k) {
        var uit = [];
        randen.forEach(function (s) {
          if (s.e !== k.e) uit.push(s);
          else if (s.r === 'h') uit.push({ e: k.e, r: 'h' }, { e: k.e2, r: 'h' });
          else uit.push({ e: k.e2, r: 't' }, { e: k.e, r: 't' });
        });
        randen = uit;
      });
      return randen;
    }
    return { wijzer: knips.length ? wijzer.zelfde(h.net, wijzer.T ? graafMet(wijzer.T, wijzer.kaal || wijzer.graf, h.net, h.anders) : null) : wijzer, punten: punten, van: plekken[0], geknipt: knips.length,
      benen: function (benen) { return (benen || []).map(function (b) { return b.randen && knips.length ? Object.assign({}, b, { randen: om(b.randen) }) : b; }); } };
  }
  // ---- 678/629: VERDER VANAF WAAR JE BENT, IN JE RIJRICHTING. Een nieuwe route begon op het volgende kruispunt en liep vaak terug, zonder dat te zeggen.
  // Nu hangt je eigen plek aan de weg, en gaat de route liever vooruit: omkeren alleen als vooruit niet kan, of zoveel meter langer is.
  var KEER_LIEVER_M = { wandelen: 150, fietsen: 600, auto: 3000, trekker: 4000 }, ACHTER_GRADEN = 100;
  // De wegvakken aan het knooppunt op plek `p` die tegen je rijrichting in weglopen.
  function achterJou(T, graf, p, koers, grens) {
    var net = graf.net, k = net.knopen, x = Math.round(p.lon * 1e5), y = Math.round(p.lat * 1e5), uit = [], n = -1, i;
    for (i = graf.n - 1; i >= 0 && n < 0; i--) if (k.x[i] === x && k.y[i] === y) n = i;
    if (n < 0) return uit;
    for (i = graf.begin[n]; i < graf.begin[n + 1]; i++) {
      var l = T.lijnVan(net, graf.rand[i], graf.terug[i] ? 't' : 'h').map(function (q) { return { lat: q[1], lon: q[0] }; });
      if (tegen(l, koers, grens)) uit.push(graf.rand[i]);
    }
    return uit;
  }
  function achterJouOp(T, net, profiel, soort, p, koers) { return achterJou(T, T.grafVanNet(net, profiel, soort), p, koers); }
  // Loopt deze lijn in het begin (de eerste twintig meter) tegen je richting in?
  function tegen(lijn, koers, grens) { return scheef(lijn, koers) > (grens || ACHTER_GRADEN); }
  // 678/811: hang je aan een kruising waar je op staat of net voorbij bent, dan haal je de zijweg daar niet meer (die bocht is ook niet gezegd): alleen wat ongeveer jouw kant op gaat is nog vooruit. `h` = metPlekken(...)
  var NET_VOORBIJ_M = 4, VOORUIT_GRADEN = 45;
  function grensBij(h, koers) { var p = h.van; return p && h.punten[0].meter < 13 && (K.afstandM(p, h.punten[0]) <= NET_VOORBIJ_M || scheef([p, h.punten[0]], koers) > 90) ? VOORUIT_GRADEN : ACHTER_GRADEN; }
  // hoeveel graden wijkt het begin van deze lijn af van je koers (0 = jouw kant op, 180 = tegen je in)
  function scheef(lijn, koers) {
    var a = lijn[0], m = 0, i = 1;
    for (; i < lijn.length; i++) { m += K.afstandM(lijn[i - 1], lijn[i]); if (m >= 20) break; }
    var b = lijn[Math.min(i, lijn.length - 1)];
    if (!b || K.afstandM(a, b) < 3) return 0;
    var d = Math.abs(Math.atan2((b.lon - a.lon) * Math.cos(a.lat * Math.PI / 180), b.lat - a.lat) * 180 / Math.PI - koers) % 360;
    return d > 180 ? 360 - d : d;
  }
  // 678/767: rijd je op een autosnelweg? Geeft het punt op de rijbaan die JOUW kant op gaat, of null. Een telefoon zit er zo vijftien meter naast, en
  // dan ligt de andere rijbaan dichterbij: vandaar moet elke weg eerst omkeren, en dat kan daar niet. Zonder koers weten we de rijbaan niet.
  var MEE_GRADEN = 45;   // schuiner dan dit: je rijdt er overheen of eronderdoor
  function snelwegBij(T, net, p, koers, ver) {
    var r = net.randen, k = net.knopen, x0 = p.lon * 1e5, y0 = p.lat * 1e5, cl = Math.cos(p.lat * Math.PI / 180), beste = null;
    if (!r.c || typeof koers !== 'number') return null;
    for (var e = 0; e < r.a.length; e++) {
      if (r.c[e] !== 0) continue;
      var a = r.a[e], dx = (k.x[a] - x0) * cl, dy = k.y[a] - y0;
      if (Math.sqrt(dx * dx + dy * dy) * GRAAD5_M > r.m[e] * 1.05 + ver + 5) continue;
      var l = T.lijnVan(net, e, 'h').map(function (q) { return { lat: q[1], lon: q[0] }; }), o = K.opLijn(l, K.cumulatief(l), p);
      if (o.afstand > ver || (beste && o.afstand >= beste.meter) || scheef(l.slice(o.i, o.i + 2), koers) > MEE_GRADEN) continue;
      var u = l[o.i], v = l[o.i + 1], m = K.afstandM(u, v), f = m ? Math.max(0, Math.min(1, (o.meter - langM(l.slice(0, o.i + 1))) / m)) : 0;
      beste = { lat: u.lat + (v.lat - u.lat) * f, lon: u.lon + (v.lon - u.lon) * f, meter: o.afstand };
    }
    return beste;
  }
  function langM(lijn) { var m = 0; for (var i = 1; i < lijn.length; i++) m += K.afstandM(lijn[i - 1], lijn[i]); return m; }
  // Een kopie van het net waarin die wegvakken dicht zijn. De nummers van de wegvakken blijven gelijk.
  var OUDER = new WeakMap(), LAAGSTE = new WeakMap();
  function laagsteVan(net, vervoer) { for (; net; net = OUDER.get(net)) { var l = LAAGSTE.get(net); if (l && l[vervoer] !== undefined) return l[vervoer]; } return -1; }
  function metDicht(net, dicht) {
    var f = Array.prototype.slice.call(net.randen.f); dicht.forEach(function (e) { f[e] = 0; });
    var uit = Object.assign({}, net, { randen: Object.assign({}, net.randen, { f: f, fe: net.randen.fe || net.randen.f }) });
    // 678/866: dezelfde wegen op dezelfde plek, dus dezelfde hokken; en er valt alleen iets af, dus de laagste prijs per meter van het net ervoor klopt hier ook als ondergrens
    if (HOKKEN.has(net)) HOKKEN.set(uit, HOKKEN.get(net));
    OUDER.set(uit, net);
    return uit;
  }
  // 678/790: een wijzer die een route kent: over dat wegvak TEGEN de route in telt zwaarder. `kant(net, e)` = 1 (heen over het wegvak is tegen de route in), -1 (terug), 0 (geen van beide).
  // Zo sluit een weg terug aan in de rijrichting. Verboden is het niet: is er geen andere weg, dan toch.
  var TEGEN_KEER = 5;
  function metRoute(w, kant) {
    var straf = function (e, terug) { var k = kant(w.net, e); return k && (k > 0) === !terug ? TEGEN_KEER : 1; };
    // de wijzer van een rondje (wegwijzer) kent geen losse weging: die krijgt een graaf waar het al in zit. `kaal` blijft zonder, anders telt het bij een ander net dubbel
    var zwaar = null;
    if (!w.weg && w.graf && w.zelfde) {
      var g = w.kaal || w.graf, kost = new Float64Array(g.kost.length); for (var j = 0; j < kost.length; j++) kost[j] = g.kost[j] * straf(g.rand[j], g.terug[j]);
      zwaar = w.zelfde(w.net, Object.assign({}, g, { kost: kost }));
    }
    return Object.assign({}, w, {
      opnieuw: function (a, b, niet, totM) { if (!w.weg) return (zwaar || w).opnieuw(a, b, niet, totM); var x = w.weg(a, b, Object.assign(w.snel ? {} : { toeristisch: 1, geenSnelweg: true }, { straf: straf, niet: niet, totM: totM })); return x ? { lijn: x.lijn, randen: x.randen } : null; },
      tegenM: function (randen, net) { net = net || w.net; return randen.reduce(function (m, s) { var k = kant(net, s.e); return m + (k && (k > 0) === (s.r === 'h') ? net.randen.m[s.e] : 0); }, 0); },
      zelfde: function (n2, g2) { var z = w.zelfde(n2, g2); return z && metRoute(z, kant); } });
  }
  // Waar keer je niet? 2 = waar hard gereden wordt: de planner rekent er met 80 of meer (678/790), of een doorgaande weg waar geen fietser op mag (678/816). 1 = eenrichting, ook een losse
  // rijbaan, of een rotonde. 0 = hier mag het. Wie loopt keert overal, behalve op de grootste wegen. `fe` = de vlaggen van voor metDicht.
  function keerSoort(net, e, vervoer) {
    var r = net.randen, c = r.c ? r.c[e] : 9, f = (r.fe || r.f)[e], auto = vervoer === 'auto', kanten = auto ? 12 : 768;
    if (c <= (auto ? 3 : 1) || (auto && c === 4 && !(f & 768))) return 2;
    return vervoer !== 'wandelen' && ((r.ro && r.ro[e]) || (f & kanten) !== kanten) ? 1 : 0;
  }
  function nietKeren(net, e, vervoer) { return keerSoort(net, e, vervoer) > 0; }
  // 678/811: hoeveel meter mag je nog rechtdoor voordat keren verboden is? 0 of minder = nu al niet, Infinity = voorlopig wel. Niet de weg die je straks neemt telt, maar waar je NU rijdt.
  var KEER_RUIM_M = { auto: 100, fietsen: 30, wandelen: 10 }, KEER_KRAP_M = 25, HARD_ZOEK_M = 600;
  // 678/867: je plek is nooit precies. Ligt er vlak bij je een weg van 80 of meer die dezelfde kant op loopt, dan kun je ook DAAR rijden, al ligt de straat ernaast iets dichterbij: dan nooit
  // "Keer om". Alleen voor de auto: fietsen en lopen doe je juist vaak op het pad naast zo'n weg.
  var HARD_NAAST_M = 30, HARD_NAAST_GRADEN = 35;
  function hardNaast(T, graf, p, koers) {
    var net = graf.net, r = net.randen, mag = magVan(graf), x0 = p.lon * 1e5, y0 = p.lat * 1e5, h = HOKKEN.get(inHokken(net));
    return uitHok(h, x0, y0, HARD_NAAST_M / GRAAD5_M + 2, Math.cos(p.lat * Math.PI / 180), r.a.length).some(function (e) {
      if (!mag[e] || keerSoort(net, e, 'auto') !== 2) return false;
      var l = lijnBij(T, net, e, 'h'), o = K.opLijn(l, K.cumulatief(l), p); if (o.afstand > HARD_NAAST_M) return false;
      var d = scheef(l.slice(o.i, o.i + 2), koers); return Math.min(d, 180 - d) <= HARD_NAAST_GRADEN;
    });
  }
  function keerTot(T, graf, p, koers, vervoer, echt) {   // `echt` = kijk ook naar een harde weg vlak ernaast (hardNaast)
    var net = graf.net, r = net.randen, w = dichtsteWegvak(net, magVan(graf), p, 60), gehad = {}, uit = Infinity, m, n, i;
    if (!w) return Infinity;
    if (nietKeren(net, w.e, vervoer)) return 0;
    if (typeof koers !== 'number') return Infinity;
    if (echt && vervoer === 'auto' && hardNaast(T, graf, p, koers)) return 0;
    var l = lijnBij(T, net, w.e, 'h'), o = K.opLijn(l, K.cumulatief(l), p), heen = scheef(l.slice(o.i, o.i + 2), koers) <= 90;
    n = heen ? r.b[w.e] : r.a[w.e]; m = heen ? r.m[w.e] - o.meter : o.meter; koers = richtingVan(heen ? l.slice(-2) : [l[1], l[0]]);
    while (m < HARD_ZOEK_M && !gehad[n]) {
      gehad[n] = 1; var recht = null;
      for (i = graf.begin[n]; i < graf.begin[n + 1]; i++) { var x = lijnBij(T, net, graf.rand[i], graf.terug[i] ? 't' : 'h'), s = scheef(x, koers); if (s <= 150 && (!recht || s < recht.s)) recht = { i: i, s: s, l: x }; }
      if (!recht) break;
      var k = keerSoort(net, graf.rand[recht.i], vervoer); if (k) uit = Math.min(uit, m - (k === 2 ? KEER_RUIM_M[vervoer] : KEER_KRAP_M)); if (k === 2) break;
      m += r.m[graf.rand[recht.i]]; n = graf.naar[recht.i]; koers = richtingVan(recht.l.slice(-2));
    }
    return uit;
  }
  // 678/816: mag je keren op meter `op` van deze weg? Ook het stuk ervoor telt: daar staat al "Nu keer om" op het scherm.
  var KEER_VOOR_M = { auto: 40, fietsen: 20, wandelen: 5 };
  function keerPlek(T, graf, lijn, op, vervoer) {
    var c = K.cumulatief(lijn), mag = magVan(graf);
    function punt(m) { var i = 1; m = Math.max(0, m); while (i < c.length - 1 && c[i] < m) i++; var f = Math.min(1, (m - c[i - 1]) / Math.max(1e-9, c[i] - c[i - 1])); return { lat: lijn[i - 1].lat + (lijn[i].lat - lijn[i - 1].lat) * f, lon: lijn[i - 1].lon + (lijn[i].lon - lijn[i - 1].lon) * f }; }
    for (var t = 5; t <= KEER_VOOR_M[vervoer] && t < op; t += 5) { var w = dichtsteWegvak(graf.net, mag, punt(op - t), 60); if (w && nietKeren(graf.net, w.e, vervoer)) return false; }
    return keerTot(T, graf, punt(op - 3), richtingVan([punt(op - 12), punt(op - 3)]), vervoer, true) > 0;   // ook hier `echt`: op zo'n plek toont het scherm geen "Keer om", dus plannen we er ook geen
  }
  function lijnBij(T, net, e, r) { return T.lijnVan(net, e, r).map(function (q) { return { lat: q[1], lon: q[0] }; }); }
  // 678/811: waar je op de route komt mag je ook niet hoeven keren als dat een weg van 80 of meer is. Dan is de weg erheen dicht vanaf de kant waar de route verder gaat (`koers`):
  // je kunt er alleen nog in de goede richting op komen. `h` = metPlekken(wijzer, [je plek, het punt op de route]).
  function goedeKant(T, h, koers, vervoer) {
    var w = h.wijzer, voor = achterJou(T, w.graf, h.punten[1], (koers + 180) % 360);
    if (!voor.some(function (e) { return nietKeren(w.net, e, vervoer); })) return h;
    var n = metDicht(w.net, voor); return { wijzer: w.zelfde(n, graafMet(T, w.kaal || w.graf, n, voor)), punten: h.punten, van: h.van, vol: w.graf };   // `vol` = alle wegen: wat dicht is ligt er nog wel
  }
  // 678/816: dezelfde plekken, maar over wegvak `e` mag de weg niet meer (daar zou je keren waar het niet mag)
  function zonderVak(T, h, e) { var w = h.wijzer, n = metDicht(w.net, [e]); return { wijzer: w.zelfde(n, graafMet(T, w.kaal || w.graf, n, [e])), punten: h.punten, van: h.van, vol: h.vol || w.graf }; }
  // Mag je niet keren, dan vooruit. Kan dat zonder grote omweg, dan zo; anders de eerstvolgende zijweg in, en daar keren (`uitM` = de meter waar je keert).
  function zonderKeren(T, h, koers, naar, vervoer, extra, grens) {
    var w = h.wijzer, van = h.punten[0], dicht = achterJou(T, w.graf, van, koers, grens), n2, w2, b, z;
    if (!dicht.length) return null;
    n2 = metDicht(w.net, dicht); w2 = w.zelfde(n2, w.T ? graafMet(T, w.kaal || w.graf, n2, dicht) : null); b = w2 && w2.opnieuw(van, naar);
    if (b && (K.afstandM(b.lijn[0], van) > 5 || tegen(b.lijn, koers, grens))) b = null;
    z = zijwegIn(T, w, w2, van, naar, vervoer, koers, h.vol || w.graf);
    if (b && (!z || langM(b.lijn) + extra(b) <= langM(z.lijn) + extra(z) + 1000)) z = { lijn: b.lijn, randen: b.randen, keer: false };
    return rondTerug(w, van, naar, dicht, koers, grens, extra, vervoer, z) || z;
  }
  // 678/838: `metDicht` hierboven sluit de weg achter je in BEIDE richtingen: een rondje om de rotonde en over dezelfde weg terug kon zo niet. Hier mag dat wel. Alleen als het
  // duidelijk korter is dan `z` (wat we anders zouden doen). Niets dicht in het net, alleen niet meteen achteruit: dus nergens "Keer om".
  var RONDJE_WINT_M = { auto: 500, fietsen: 250, wandelen: 100 }, RONDJE_VER_M = 15000;
  function rondTerug(w, van, naar, dicht, koers, grens, extra, vervoer, z) {
    var wint = RONDJE_WINT_M[vervoer], nu = z ? langM(z.lijn) + extra(z) : Infinity, niet = {}, u;
    if (nu <= wint) return null;
    dicht.forEach(function (e) { niet[e] = 1; });
    u = w.opnieuw(van, naar, niet, Math.min(RONDJE_VER_M, z ? nu - wint : Infinity));
    if (!u || K.afstandM(u.lijn[0], van) > 5 || tegen(u.lijn, koers, grens) || (z && langM(u.lijn) + extra(u) > nu - wint)) return null;
    return { lijn: u.lijn, randen: u.randen, keer: false };
  }
  var ZIJWEG_MIN_M = 40;   // korter is het een stukje van het kruispunt zelf (678/811: hij liet je keren op de kruising, zestien meter verder)
  var ZIJWEG_IN_M = 70, ZIJWEG_VER_M = 15000;
  function zijwegIn(T, w, w2, van, naar, vervoer, kijk, vol) {
    if (!w2) return null;
    var g = w2.graf, net = g.net, r = net.randen, k = net.knopen, x = Math.round(van.lon * 1e5), y = Math.round(van.lat * 1e5), n = -1, i, ver = 0, gehad = {}, koers = kijk;
    for (i = g.n - 1; i >= 0 && n < 0; i--) if (k.x[i] === x && k.y[i] === y) n = i;
    while (n >= 0 && ver < ZIJWEG_VER_M && !gehad[n]) {
      gehad[n] = 1; var recht = null, zij = null;
      for (i = g.begin[n]; i < g.begin[n + 1]; i++) {
        var e = g.rand[i], l = T.lijnVan(net, e, g.terug[i] ? 't' : 'h').map(function (q) { return { lat: q[1], lon: q[0] }; }), s = scheef(l, koers), o = { e: e, r: g.terug[i] ? 't' : 'h', naar: g.naar[i], lijn: l, s: s };
        if (s > 150) continue;
        var terugMag = false; for (var j = g.begin[o.naar]; j < g.begin[o.naar + 1]; j++) if (g.rand[j] === e) terugMag = true;
        if (ver > 0 && terugMag && r.m[e] > ZIJWEG_MIN_M && !nietKeren(net, e, vervoer) && keerPlek(T, vol, l, Math.min(ZIJWEG_IN_M, r.m[e]), vervoer)) { if (!zij || s < zij.s) zij = o; }
        else if (!recht || s < recht.s) recht = o;   // je eigen weg, of een klein stukje ertussen (een kruispunt): verder
      }
      if (zij) {
        var c = K.cumulatief(zij.lijn), m = Math.min(ZIJWEG_IN_M, c[c.length - 1]), q = 1; while (q < c.length - 1 && c[q] < m) q++;
        var f = (m - c[q - 1]) / Math.max(1e-9, c[q] - c[q - 1]), a = zij.lijn[q - 1], b = zij.lijn[q], h = metPlekken(w, [{ lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (b.lon - a.lon) * f }, van, naar], 60), dicht, n3, w3, u, t;
        if (!h || h.geweigerd != null) return null;
        dicht = achterJou(T, h.wijzer.graf, h.punten[1], kijk); n3 = metDicht(h.wijzer.net, dicht); w3 = h.wijzer.zelfde(n3, graafMet(T, h.wijzer.graf, n3, dicht));
        u = w3 && w3.opnieuw(h.punten[1], h.punten[0]); t = h.wijzer.opnieuw(h.punten[0], h.punten[2]); if (!u || !t || langM(u.lijn) > ZIJWEG_VER_M) return null;
        return { lijn: u.lijn.concat(t.lijn.slice(1)), randen: u.randen.concat(t.randen), benen: [{ randen: u.randen, beginM: 0 }, { randen: t.randen, beginM: langM(u.lijn) }], uitM: langM(u.lijn), keer: false, net: h.wijzer.net, graf: h.wijzer.graf };
      }
      if (!recht) return null;
      ver += r.m[recht.e]; n = recht.naar; koers = richtingVan(recht.lijn.slice(-2));
    }
    return null;
  }
  function richtingVan(l) { var a = l[0], b = l[l.length - 1]; return (Math.atan2((b.lon - a.lon) * Math.cos(a.lat * Math.PI / 180), b.lat - a.lat) * 180 / Math.PI + 360) % 360; }
  // `h` = metPlekken(wijzer, [je plek]). Geeft { lijn, randen, keer } of null. keer = de route begint achter je. `extra(weg)` (678/790) = hoeveel meter slechter dan zijn lengte.
  function verderVan(T, h, koers, naar, vervoer, extra, liefstNiet) {   // `liefstNiet` (678/861): je keerde eerder niet: dan als het kan vooruit, ook waar keren mag
    var grens = typeof koers === 'number' ? grensBij(h, koers) : 0;
    // niets ligt vooruit op die kruising (je staat er dwars op): dan telt alleen wat echt achter je ligt
    return verderMet(T, h, koers, naar, vervoer, extra, grens, liefstNiet) || (grens === VOORUIT_GRADEN ? verderMet(T, h, koers, naar, vervoer, extra, ACHTER_GRADEN, liefstNiet) : null) || koersMis(T, h, naar, vervoer);
  }
  // 678/816: sta je op een weg met een rijrichting, mag je er niet keren, en gaat de weg terug daar tegen je koers in? Zo kan je er niet rijden: dan klopt je koers niet (je staat stil, of rijdt net weg).
  // Dan de weg terug in de goede rijrichting, zonder "Keer om". Hetzelfde als op de snelweg. Anders kreeg je in het centrum van Bolsward helemaal niets.
  function koersMis(T, h, naar, vervoer) {
    var g = h.vol || h.wijzer.graf, w = dichtsteWegvak(g.net, magVan(g), h.van, 60), a = w && keerSoort(g.net, w.e, vervoer) === 1 && h.wijzer.opnieuw(h.punten[0], naar);
    return a && a.randen.length && keerSoort(h.wijzer.net, a.randen[0].e, vervoer) === 1 ? { lijn: a.lijn, randen: a.randen, keer: false } : null;
  }
  function verderMet(T, h, koers, naar, vervoer, extra, grens, liefstNiet) {
    extra = extra || function () { return 0; };
    var w = h.wijzer, van = h.punten[0], a = w.opnieuw(van, naar);
    if (!a) return null;
    if (!grens || !tegen(a.lijn, koers, grens)) return { lijn: a.lijn, randen: a.randen, keer: false };
    var achter = tegen(a.lijn, koers) || K.afstandM(h.van, van) > NET_VOORBIJ_M, ruim = K.afstandM(h.van, van) > NET_VOORBIJ_M,
      eerst = achter && !ruim ? 0 : ((richtingVan(a.lijn.slice(0, 2)) - (achter ? richtingVan([h.van, van]) : koers) + 540) % 360) - 180;   // de bocht op de kruising waar je op staat, of waar je na het keren weer komt: die zeggen we
    var na = keerTot(T, h.vol || w.graf, h.van, koers, vervoer, true), snelweg = !!w.net.randen.c && w.net.randen.c[a.randen[0].e] === 0;
    if (achter && na <= 0 && !snelweg) return zonderKeren(T, h, koers, naar, vervoer, extra, grens);   // 678/811: verboden, geen strafpunten
    var vooruit = achter && liefstNiet && !snelweg && zonderKeren(T, h, koers, naar, vervoer, extra, grens); if (vooruit) return vooruit;
    var dicht = achterJou(T, w.graf, van, koers, grens), n2 = dicht.length ? metDicht(w.net, dicht) : null, w2 = n2 ? w.zelfde(n2, w.T ? graafMet(T, w.kaal || w.graf, n2, dicht) : null) : null, b = w2 && w2.opnieuw(van, naar);
    // 678/767: is de weg achter je dicht en is er geen andere, dan pakt de planner het dichtste punt waar je wel weg kunt: soms een heel andere weg (onder de snelweg door). Die telt niet
    if (b && K.afstandM(b.lijn[0], van) <= 5 && !tegen(b.lijn, koers, grens) && langM(b.lijn) + extra(b) <= langM(a.lijn) + extra(a) + KEER_LIEVER_M[vervoer]) return { lijn: b.lijn, randen: b.randen, keer: false };
    return !achter ? { lijn: a.lijn, randen: a.randen, keer: false, eerst: eerst } : { lijn: a.lijn, randen: a.randen, keer: true, eerst: eerst, keerTotM: na };   // na zoveel meter rechtdoor mag het niet meer
  }
  // Hetzelfde voor de trekker en de scooter: het net met jouw plek als knooppunt erin. null = te ver van een weg waar je mag komen.
  function netVanHier(T, net, profiel, soort, p) {
    var h = hangAan(net, magVan(T.grafVanNet(net, profiel, soort)), p);
    return h ? { net: h.net, plek: { lat: h.net.knopen.y[h.knoop] / 1e5, lon: h.net.knopen.x[h.knoop] / 1e5 }, meter: h.meter } : null;
  }
  // De weg langs een tussenstop: van waar je bent naar de stop, en van de stop naar het punt waar je de route weer oppakt.
  // Twee stukken die op elkaar aansluiten; `stopM` is waar de stop langs die lijn ligt. null = er is geen weg.
  function viaStop(wijzer, vervoer, hier, stop, verder) {
    var a = wijzer && wijzer.opnieuw(hier, stop), b = a && wijzer.opnieuw(stop, verder);
    if (!a || !b) return null;
    function lang(l) { var m = 0; for (var i = 1; i < l.length; i++) m += K.afstandM(l[i - 1], l[i]); return m; }
    var ma = lang(a.lijn), mb = lang(b.lijn), lijn = a.lijn.slice(), r = wijzer.net.randen, minuten = 0;
    b.lijn.forEach(function (q) { if (K.afstandM(lijn[lijn.length - 1], q) > 1) lijn.push(q); });
    // de auto: de snelheid per soort weg, zoals de reis zelf; lopen en fietsen: overal even snel
    if (vervoer === 'auto' && r.c) a.randen.concat(b.randen).forEach(function (s) { minuten += r.m[s.e] / 1000 / T_AUTO[Math.max(0, Math.min(7, r.c[s.e]))] * 60; });
    else minuten = (ma + mb) / 1000 / VERVOER[vervoer].kmu * 60;
    return { lijn: lijn, randen: a.randen.concat(b.randen), delen: [{ randen: a.randen, meters: ma }, { randen: b.randen, meters: mb }], meters: ma + mb, minuten: minuten, stopM: ma };
  }
  // Ligt een plek ruim binnen het vak van een uitsnede? Dan kan de reis op dat kleine net; anders is het grote net nodig.
  var VAK_RAND = 0.02;   // ruim een kilometer van de rand: dichter bij de rand kan de beste weg het vak verlaten
  // `rand`: de wandelkaart heeft een kleinere rand (een halve kilometer): een rondje blijft vanzelf op de kaart.
  var LOOP_RAND = 0.005;
  function inVak(vak, p, rand) {
    var d = rand == null ? VAK_RAND : rand;
    return !!(vak && p && p.lat >= vak.zuid + d && p.lat <= vak.noord - d && p.lon >= vak.west + d && p.lon <= vak.oost - d);
  }

  var DRUKKER = [2, 4, 8];
  // Een been (heen of terug): de toeristische weg binnen de grens. `pogingen` = [[sterkte, zwaar], ...], de eerste die past telt.
  function been(wijzer, a, b, pogingen, vermijd) {   // `pogingen` null = Snel: de snelste weg, zonder omweg
    // `snelst` is de echte kortste of snelste weg (voor de auto mag die over de snelweg): daarmee vergelijken we op het scherm.
    // `kort` is de kortste weg ZONDER snelweg: daar meten we de grens aan, en die nemen we als niets binnen de grens past.
    var auto = wijzer.vervoer === 'auto', snelst = wijzer.weg(a, b, {}), kort = auto ? wijzer.weg(a, b, { geenSnelweg: true }) : snelst;
    if (!snelst || !kort) return null;
    if (!pogingen) return { weg: snelst, kort: kort, snelst: snelst, sterkte: 0 };
    var maat = auto ? 'minuten' : 'meters', gekozen = null, sterkte = 0;
    for (var i = 0; i < pogingen.length && !gekozen; i++) {
      var w = wijzer.weg(a, b, { toeristisch: pogingen[i][0], vermijd: vermijd, zwaar: pogingen[i][1], geenSnelweg: true });
      if (w && w[maat] <= kort[maat] * OMWEG_GRENS + 1e-9) { gekozen = w; sterkte = pogingen[i][0]; }
    }
    if (!gekozen) gekozen = kort;
    // Met de laag gaat de fiets nooit meer langs een drukke weg dan de kortste weg doet: anders telt die weg nog zwaarder, zolang het binnen de grens past.
    if (wijzer.vervoer === 'fietsen' && wijzer.net.randen.lf) {
      var druk = function (x) { return langs(wijzer.net, x.randen).drukM; }, mag = Math.max(LANGS_ZEG_M, druk(snelst)), nu = druk(gekozen);
      for (var d = 0; d < DRUKKER.length && nu > mag; d++) {
        var z = wijzer.weg(a, b, { toeristisch: 1, vermijd: vermijd, zwaar: 1.5, druk: DRUKKER[d], geenSnelweg: true });
        if (z && z.meters <= kort.meters * OMWEG_GRENS + 1e-9 && druk(z) < nu) { gekozen = z; sterkte = 1; nu = druk(z); }
      }
    }
    return { weg: gekozen, kort: kort, snelst: snelst, sterkte: sterkte };
  }
  // 678/592: kies je Snel, dan is er geen omweg: de kortste weg (lopen, fiets) of de snelste (auto, ook over de snelweg). Van de
  // route af hoort daar dezelfde keuze bij: `snelleWijzer` rekent dan ook opnieuw over de kortste weg, ook na een tussenstop.
  function snelleWijzer(w) {
    return Object.assign({}, w, { snel: true, gewoon: w,
      opnieuw: function (a, b, niet, totM) { var x = w.weg(a, b, { niet: niet, totM: totM }); return x ? { lijn: x.lijn, randen: x.randen } : null; },
      zelfde: function (n2, g2) { var z = w.zelfde(n2, g2); return z && snelleWijzer(z); } });
  }
  var VIA_MAX = 3;             // hoogstens drie punten onderweg
  // Stukken achter elkaar tot een heenweg: de meters, de minuten, de wegvakken en de lijn (`knik` = waar elk stuk ophoudt).
  function plak(delen) {
    function som(welk) {
      var u = { meters: 0, minuten: 0, lijn: [], randen: [], snelweg: false, knik: [] };
      delen.forEach(function (d) {
        var w = d[welk];
        u.meters += w.meters; u.minuten += w.minuten; u.snelweg = u.snelweg || w.snelweg; u.randen = u.randen.concat(w.randen);
        w.lijn.forEach(function (q) { if (!u.lijn.length || K.afstandM(u.lijn[u.lijn.length - 1], q) > 1) u.lijn.push(q); });
        u.knik.push(u.lijn.length - 1);
      });
      return u;
    }
    return { weg: som('weg'), kort: som('kort'), snelst: som('snelst'), sterkte: Math.min.apply(null, delen.map(function (d) { return d.sterkte; })), delen: delen };
  }
  function geweigerdReis(zin, voorstel) { return { geweigerd: true, uitleg: zin, voorstel: voorstel || [] }; }
  // invoer: { van: {lat,lon}, naar: {lat,lon}, vervoer, terug: true/false, snel: true/false }. Geeft getallen en vaste zinnen, nooit tekst over
  // een plek. `wijzers` = { wandelen, fietsen, auto } van reiswijzer().
  function vanNaar(wijzers, invoer) {
    if (invoer.vervoer === 'boot') return geweigerdReis('Varen kan hier niet: een vaarroute rekenen we nooit zelf uit.');
    var wijzer = wijzers && wijzers[invoer.vervoer];
    if (!wijzer) return geweigerdReis('Dit vervoer ken ik niet.');
    if (!invoer.van || !invoer.naar) return geweigerdReis('Kies eerst waar je begint en waar je heen wilt.');
    if (K.afstandM(invoer.van, invoer.naar) < 50) return geweigerdReis('Begin en eind zijn dezelfde plaats. Kies een andere plaats, of kies Een rondje.');
    // 678/568: punten onderweg (`via`, in de volgorde van de reis): de heenweg gaat in stukken van punt naar punt. Terug ga
    // je zonder die punten, over een andere weg als dat kan.
    var punten = [invoer.van].concat(invoer.via || [], [invoer.naar]), delen = [], sterktes = invoer.snel ? null : STERKTES.map(function (s) { return [s, 1]; });
    if (punten.length - 2 > VIA_MAX) return geweigerdReis('Je kunt hoogstens ' + VIA_MAX + ' punten onderweg kiezen.');
    for (var di = 0; di < punten.length - 1; di++) {
      var deel = been(wijzer, punten[di], punten[di + 1], sterktes, null);
      if (!deel) return geweigerdReis(punten.length > 2 ? 'Langs je punten onderweg ken ik met dit vervoer geen weg.' : 'Tussen deze twee plaatsen ken ik met dit vervoer geen weg.');
      delen.push(deel);
    }
    var heen = delen.length === 1 ? delen[0] : plak(delen);
    if (invoer.vervoer === 'wandelen' && heen.snelst.meters > LOOP_MAX_KM * 1000) {
      var teVer = geweigerdReis('Dat is ongeveer ' + Math.round(heen.snelst.meters / 1000) + ' kilometer lopen, een kant op. Dat is te ver. Neem de fiets of de auto.', ['fietsen', 'auto']);
      teVer.verM = heen.snelst.meters;   // 678/621: het scherm zet er een knop bij
      return teVer;
    }
    var benen = [heen], terug = null;
    if (invoer.terug) {
      var gehad = {};
      heen.weg.randen.forEach(function (x) { gehad[x.e] = 1; });
      terug = been(wijzer, invoer.naar, invoer.van, invoer.snel ? null : TERUG, gehad);
      if (!terug) return geweigerdReis('Heen kan ik rekenen, maar terug ken ik met dit vervoer geen weg.');
      var samen = 0;
      terug.weg.randen.forEach(function (x) { if (gehad[x.e]) samen += wijzer.net.randen.m[x.e]; });
      terug.zelfde = terug.weg.meters ? samen / terug.weg.meters : 0;
      benen.push(terug);
    }
    var lijn = [], stukken = [], meters = 0, minuten = 0, kortM = 0, kortMin = 0, keer = -1;
    benen.forEach(function (b, i) {
      b.weg.lijn.forEach(function (q) { if (!lijn.length || K.afstandM(lijn[lijn.length - 1], q) > 1) lijn.push(q); });
      if (i === 0) keer = lijn.length - 1;
      stukken.push({ weg: true, lijn: b.weg.lijn });
      meters += b.weg.meters; minuten += b.weg.minuten; kortM += b.snelst.meters; kortMin += b.snelst.minuten;
    });
    function kant(b) {
      return { meters: Math.round(b.weg.meters), minuten: Math.ceil(b.weg.minuten - 1e-9), kortsteMeters: Math.round(b.snelst.meters),
        kortsteMinuten: Math.ceil(b.snelst.minuten - 1e-9), basisMeters: Math.round(b.kort.meters), basisMinuten: Math.ceil(b.kort.minuten - 1e-9),
        sterkte: b.sterkte, randen: b.weg.randen };
    }
    var uit = { geweigerd: false, vervoer: invoer.vervoer, meters: Math.round(meters), minuten: Math.ceil(minuten - 1e-9),
      kortsteMeters: Math.round(kortM), kortsteMinuten: Math.ceil(kortMin - 1e-9), grens: OMWEG_GRENS,
      heen: kant(heen), terug: terug ? kant(terug) : null, lijn: lijn, cum: K.cumulatief(lijn), keer: keer, stukken: stukken };
    // 678/562: de stukken weg met hun plek langs de lijn, voor de afslagen (LRAfslag.vanBenen)
    // Met punten onderweg is elk stuk een eigen been: bij een punt kun je omkeren, en dat hoort de afslag te zeggen.
    var grens = heen.delen ? heen.weg.knik : [keer];
    uit.benen = (heen.delen || [heen]).map(function (d, i) { return { randen: d.weg.randen, beginM: i ? uit.cum[grens[i - 1]] : 0, eindM: uit.cum[grens[i]] }; });
    uit.via = grens.slice(0, -1).map(function (i) { return Math.round(uit.cum[i]); });   // waar je punten langs de lijn liggen
    if (terug) uit.benen.push({ randen: terug.weg.randen, beginM: uit.cum[keer], eindM: uit.cum[uit.cum.length - 1] });
    if (terug) uit.terug.zelfde = Math.round(terug.zelfde * 100) / 100;
    uit.snel = !!invoer.snel; uit.snelweg = benen.some(function (b) { return b.weg.snelweg; });
    uit.uitleg = reisZin(uit);
    uit.langs = invoer.vervoer === 'fietsen' ? langs(wijzer.net, [].concat.apply([], benen.map(function (b) { return b.weg.randen; }))) : null;
    return uit;
  }
  function km(m) { return (Math.round(m / 100) / 10).toFixed(1).replace('.', ',').replace(',0', '') + ' km'; }
  function tijd(min) {
    var u = Math.floor(min / 60), m = min % 60, mt = m === 1 ? '1 minuut' : m + ' minuten';
    return !u ? mt : u + ' uur' + (m ? ' en ' + mt : '');
  }
  function reisZin(u) {
    var extraM = u.meters - u.kortsteMeters, extraMin = u.minuten - u.kortsteMinuten, snelst = u.vervoer === 'auto' ? 'snelste' : 'kortste';
    var langs = u.via && u.via.length ? (u.via.length === 1 ? ' langs je punt' : ' langs je punten') : '';   // 678/568: we vergelijken met de kortste weg langs dezelfde punten
    var z = km(u.meters) + ', ongeveer ' + tijd(u.minuten) + (u.terug ? ' (heen en terug).' : '.');
    if (u.snel) { /* dit IS de snelste weg: niets om mee te vergelijken */ }
    else if (extraM >= 100) z += ' Dat is ' + km(extraM) + (extraMin >= 1 ? ' en ' + tijd(extraMin) : '') + ' langer dan de ' + snelst + ' weg' + langs + '.';
    else if (extraMin >= 1) z += ' Dat is ' + tijd(extraMin) + ' langer dan de ' + snelst + ' weg' + langs + '.';
    else z += ' Dat is ook de ' + snelst + ' weg' + langs + '.';
    if (u.terug && u.snel) z += ' Terug ga je over de ' + snelst + ' weg.';
    else if (u.terug) z += u.terug.zelfde < 0.5 ? ' Terug ga je voor het grootste deel over een andere weg.' : ' Terug ga je grotendeels over dezelfde weg: een andere weg zou te ver om zijn.';
    return z;
  }

  // De plekken LANGS de lijn van een reis, in de volgorde waarin je ze tegenkomt. Een plek met `altijd` telt altijd (een
  // plaats, en een plek buiten Stavoren: daar kennen we geen onderwerpen), een plek met een goedgekeurd verhaal ook; een
  // andere plek alleen als hij bij je keuze past. Alleen nummers en meters, geen tekst.
  var BEGIN_M = 1600;   // iets verder dan opLijn vanaf het begin vooruit kijkt (1500 meter)
  function langsLijn(lijn, cum, plekken, themas) {
    // 678/632: eerst grof: ligt de plek ergens bij een stuk van de lijn (vakken van 40 punten, met ruimte)? Alleen in die stukken zoeken we precies. Bij het begin telt
    // de hele lijn: daar kiest opLijn bij heen en terug met opzet het eerste stuk.
    var vakken = [], ruim = K.NAAST_MAX_M / 1000 / 111 * 1.2, i, j;
    for (i = 0; i < lijn.length - 1 || !i; i += 40) {
      var v = [90, -90, 180, -180];
      for (j = i; j < lijn.length && j <= i + 40; j++) { var q = lijn[j]; v[0] = Math.min(v[0], q.lat); v[1] = Math.max(v[1], q.lat); v[2] = Math.min(v[2], q.lon); v[3] = Math.max(v[3], q.lon); }
      v.lijn = lijn.slice(i, i + 41); v.cum = cum.slice(i, i + 41); v.begin = v.cum[0] <= BEGIN_M; vakken.push(v);
    }
    return plekken.map(function (p) {
      var rl = ruim / Math.cos(p.lat * Math.PI / 180), beste = null, o;
      var bij = vakken.filter(function (v) { return p.lat >= v[0] - ruim && p.lat <= v[1] + ruim && p.lon >= v[2] - rl && p.lon <= v[3] + rl; });
      if (bij.some(function (v) { return v.begin; })) beste = K.opLijn(lijn, cum, p);
      else bij.forEach(function (v) { o = K.opLijn(v.lijn, v.cum, p); if (o && (!beste || o.afstand < beste.afstand)) beste = o; });
      return beste && { p: p, meter: beste.meter, afstand: beste.afstand };
    }).filter(Boolean)
      .filter(function (x) { return x.afstand <= K.NAAST_MAX_M && (x.p.altijd || verhaalVan(x.p) || past(x.p, themas)); })
      .sort(function (a, b) { return a.meter - b.meter; })
      .map(function (x) { return { id: x.p.id, meter: x.meter, naastLijn: x.afstand }; });
  }

  // 678/712: EEN REIS NAAR EEN PLAATS EINDIGT MET EEN VERHAAL VAN DIE PLAATS. Alleen voor het eindpunt kijken we verder dan NAAST_MAX_M van de lijn.
  var EIND_STRAAL_M = 1500, EIND_VOOR_M = 100;
  function heeftNaam(tekst, plaats) {   // staat de plaatsnaam er als heel woord in? "Martinikerk in Bolsward" wel, "Sneekerpad" niet
    return !!plaats && new RegExp('(^|[^A-Za-zÀ-ÿ])' + plaats.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^A-Za-zÀ-ÿ])').test(tekst || '');
  }
  // Welke plaats is een eigen adres of punt? kernen = [[naam, lat, lon]]. Staat er een woonplaats bij het adres, dan telt alleen die; een
  // punt zonder plaats in zijn naam hoort bij de dichtstbijzijnde kern, als die hoogstens EIND_STRAAL_M ver is. Anders null.
  function doelPlaats(kernen, punt, naam) {
    var delen = String(naam || '').split(',').map(function (x) { return x.replace(/^\s*\d{4}\s?[A-Z]{2}\b/, '').trim(); });
    var ver = function (k) { return K.afstandM(punt, { lat: k[1], lon: k[2] }); };
    var bij = (kernen || []).filter(function (k) { return delen.length > 1 ? delen.indexOf(k[0]) >= 0 : heeftNaam(delen[0], k[0]); });
    if (!bij.length && delen.length === 1) bij = (kernen || []).filter(function (k) { return ver(k) <= EIND_STRAAL_M; });
    bij.sort(function (a, b) { return ver(a) - ver(b); });
    return bij.length && ver(bij[0]) <= 2 * EIND_STRAAL_M ? bij[0][0] : null;
  }
  // De plekken met een verhaal van die plaats, vlak bij het eindpunt, de dichtstbijzijnde eerst.
  function eindKeuze(plekken, plaats, punt) {
    return plekken.filter(function (p) { return !p.plaats && !p.geenDoel && p.verhalen.length && heeftNaam(p.naam, plaats) && K.afstandM(punt, p) <= EIND_STRAAL_M; })
      .sort(function (a, b) { return K.afstandM(punt, a) - K.afstandM(punt, b); });
  }

  var M = { heeftNaam: heeftNaam, doelPlaats: doelPlaats, eindKeuze: eindKeuze, EIND_STRAAL_M: EIND_STRAAL_M, EIND_VOOR_M: EIND_VOOR_M, kies: kies, controleer: controleer, kiesMet: kiesMet, reken: reken, verhaalVan: verhaalVan, past: past,
    wegwijzer: wegwijzer, snelleWijzer: snelleWijzer, rondje: rondje, ruimteM: ruimteM, rondjeTijd: rondjeTijd, dubbelZin: dubbelZin, dubbelDeel: dubbelDeel, ANDERS: ANDERS, hangAan: hangAan, dichtsteWegvak: dichtsteWegvak, metDijk: metDijk, reisMet: reisMet, grafVan: grafVan, inHokken: inHokken, graafMet: graafMet, metPlekken: metPlekken, viaStop: viaStop, KEER_LIEVER_M: KEER_LIEVER_M, achterJou: achterJou, achterJouOp: achterJouOp, tegen: tegen, scheef: scheef, snelwegBij: snelwegBij, langM: langM, metDicht: metDicht, verderVan: verderVan, zonderKeren: zonderKeren, nietKeren: nietKeren, zonderVak: zonderVak, keerTot: keerTot, keerPlek: keerPlek, goedeKant: goedeKant, metRoute: metRoute, netVanHier: netVanHier, km: km, tijd: tijd, inVak: inVak, VIA_MAX: VIA_MAX, HANG_KNOOP_M: HANG_KNOOP_M, VER_VAN_WEG_M: VER_VAN_WEG_M, reiswijzer: reiswijzer, vanNaar: vanNaar, langsLijn: langsLijn, weegFactor: weegFactor, loopFactor: loopFactor, isLoopnet: isLoopnet, T_AUTO: T_AUTO, uitsnede: uitsnede, bereikKm: bereikKm, LOOPKOSTEN: LOOPKOSTEN, LOOP_RAND: LOOP_RAND, WEEG: WEEG, LAAG: LAAG, netVinger: netVinger, kenVinger: kenVinger, metLaag: metLaag, langs: langs, langsDruk: langsDruk, langsZinnen: langsZinnen, teVer: teVer,
    OMWEG_GRENS: OMWEG_GRENS, LOOP_MAX_KM: LOOP_MAX_KM, SMAL_CM: SMAL_CM, TIJDEN: TIJDEN, THEMAS: THEMAS, VERVOER: VERVOER, BIJ_DE_WEG_M: BIJ_DE_WEG_M };
  if (typeof module === 'object' && module.exports) module.exports = M; else wortel.LRMaat = M;
})(this);
