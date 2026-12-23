// Luisterroute (proef): de trekker-ingang. Rekent alleen: geen scherm, geen netwerk, geen opslag, geen toeval, geen klok.
// ALLE regels over waar een trekker mag rijden komen van de trekkerplanner (T, dezelfde als de gewone trekkerroute): hier
// staat geen eigen regel. Geen verhalen, geen plekken, geen reclame. We beloven nergens dat een route goed is: de borden gaan voor.
(function (wortel) {
  'use strict';
  var K = typeof module === 'object' && module.exports ? require('./kern.js') : wortel.LRKern;
  var PROEF_ZIN = 'Proefversie. Let zelf op de borden. Borden gaan altijd voor.';
  // De keuzes op het scherm. Breder dan 3,00 meter vraagt een ontheffing: dat kan de gewone trekkerroute, de proef niet.
  var KEUZES = {
    breedte: [2, 2.25, 2.55, 2.75, 3],
    hoogte: [2.5, 3, 3.5, 4],
    lengte: [6, 9, 12, 15, 18.75],
    gewicht: [0, 5, 10, 20, 30, 40, 50]      // 0 = weet ik niet
  };
  // Zonder keuze: de grootste maten die zonder ontheffing mogen. Dat is de voorzichtige kant.
  var STANDAARD = { breedte: 3, hoogte: 4, lengte: 12, gewicht: 0, kenteken: false, onzeker: false };

  function profiel(k) {
    k = Object.assign({}, STANDAARD, k || {});
    return { breedte: Number(k.breedte), hoogte: Number(k.hoogte), lengte: Number(k.lengte), gewicht: Number(k.gewicht) || 0,
      snelheid: k.kenteken ? 40 : 25, kenteken: k.kenteken ? 'ja' : 'nee', ontheffing: false, metOnzeker: !!k.onzeker };
  }
  function weiger(zin, extra) { return Object.assign({ geweigerd: true, uitleg: zin, meldingen: [PROEF_ZIN] }, extra || {}); }
  function been(T, net, p, a, b) {
    var u = T.plan(net, p, 'trekker', [a.lat, a.lon], [b.lat, b.lon]);
    if (!u || !u.route) return { fout: (u && u.fout) || 'Rekenen lukte niet. Probeer het nog een keer.', alleenMetOnzeker: !!(u && u.alleenMetOnzeker) };
    var r = u.route;
    return { route: r, meters: r.km * 1000, minuten: r.minuten, controle: r.controle || T.controleerRoute(net, r, p),
      lijn: T.routeLijn(r, net).punten.map(function (q) { return { lat: q[1], lon: q[0] }; }),
      aanwijzingen: T.aanwijzingen(r, net, 'trekker'), gemeenten: T.gemeentenOpRoute(net, r) || [] };
  }
  function km(m) { return (Math.round(m / 100) / 10).toFixed(1).replace('.', ',').replace(',0', '') + ' km'; }
  function tijd(min) {
    var u = Math.floor(min / 60), m = min % 60, mt = m === 1 ? '1 minuut' : m + ' minuten';
    return !u ? mt : u + ' uur' + (m ? ' en ' + mt : '');
  }
  function getal(x) { return String(Math.round(x * 100) / 100).replace('.', ','); }
  // invoer: { van: {lat,lon}, naar: {lat,lon}, terug: true/false, keuze: { breedte, hoogte, lengte, gewicht, kenteken, onzeker } }
  function reis(T, net, invoer) {
    if (!T || !net) return weiger('Het wegennet voor de trekker is er nu niet.');
    if (!invoer || !invoer.van || !invoer.naar) return weiger('Kies eerst waar je begint en waar je heen wilt.');
    if (K.afstandM(invoer.van, invoer.naar) < 50) return weiger('Begin en eind zijn dezelfde plaats. Kies een andere plaats.');
    var p = profiel(invoer.keuze), benen = [been(T, net, p, invoer.van, invoer.naar)];
    if (benen[0].fout) return weiger(benen[0].fout, { alleenMetOnzeker: benen[0].alleenMetOnzeker });
    if (invoer.terug) {
      benen.push(been(T, net, p, invoer.naar, invoer.van));
      if (benen[1].fout) return weiger('Heen kan ik rekenen, maar terug niet: ' + benen[1].fout, { alleenMetOnzeker: benen[1].alleenMetOnzeker });
    }
    var lijn = [], stukken = [], randen = [], aanw = [], letOp = [], gemeenten = [], meters = 0, minuten = 0, onzekerM = 0, onbekendM = 0;
    benen.forEach(function (b) {
      b.lijn.forEach(function (q) { if (!lijn.length || K.afstandM(lijn[lijn.length - 1], q) > 1) lijn.push(q); });
      stukken.push({ weg: true, lijn: b.lijn });
      b.aanwijzingen.forEach(function (a) { aanw.push(Object.assign({}, a, { opMeter: a.opMeter + meters })); });
      b.controle.letOp.forEach(function (x) { letOp.push(x); });
      b.gemeenten.forEach(function (g) { if (gemeenten.indexOf(g) < 0) gemeenten.push(g); });
      b.route.stukken.forEach(function (s) { randen.push({ e: s.e, r: s.r }); });
      onzekerM += b.controle.onzekerM || 0; onbekendM += b.controle.breedteOnbekendM || 0;
      meters += b.meters; minuten += b.minuten;
    });
    var zeker = T.zekerProcent(net, randen), min = Math.ceil(minuten - 1e-9);
    var meld = [PROEF_ZIN, 'Van deze route is ' + zeker + ' procent zeker: daar is de regel bekend.'];
    if (onzekerM > 0) meld.push('Er liggen onzekere stukken op, samen ' + km(onzekerM) + '. Let daar extra op de borden.');
    else if (!p.metOnzeker) meld.push('Onzekere wegen heb ik vermeden.');
    [['gewicht', 'het gewicht', ' ton'], ['aslast', 'de aslast', ' ton per as']].forEach(function (s) {
      var l = letOp.filter(function (x) { return x.soort === s[0]; });
      if (l.length) meld.push('Onderweg staat ' + l.length + ' keer een grens voor ' + s[1] + '. De laagste is ' + getal(Math.min.apply(null, l.map(function (x) { return x.waarde; }))) + s[2] + '. Kijk zelf of je daaronder blijft.');
    });
    var smal = letOp.filter(function (x) { return x.soort === 'smal'; });
    if (smal.length) meld.push(smal.length + (smal.length === 1 ? ' stuk weg is' : ' stukken weg zijn') + ' smaller dan je trekker. Het smalste is ' + getal(Math.min.apply(null, smal.map(function (x) { return x.waarde; }))) + ' meter.');
    if (onbekendM > 100) meld.push('Van ' + km(onbekendM) + ' weet ik de breedte van de weg niet.');
    meld.push('Met de lengte rekent de planner niet.');
    T.controleerProfiel(p).forEach(function (z) { meld.push(z); });
    return { geweigerd: false, meters: Math.round(meters), minuten: min, zeker: zeker, onzekerM: Math.round(onzekerM), kmu: p.snelheid,
      uitleg: km(meters) + ', ongeveer ' + tijd(min) + (invoer.terug ? ' (heen en terug).' : '.') + ' Gerekend met ' + p.snelheid + ' km per uur.',
      meldingen: meld, gemeenten: gemeenten, lijn: lijn, cum: K.cumulatief(lijn), stukken: stukken, randen: randen, aanwijzingen: aanw, terug: !!invoer.terug };
  }
  // De eerstvolgende aanwijzing na `voortgang` meter langs de lijn: { aanwijzing, meter (afstand ernaartoe), nr } of null.
  function volgende(aanwijzingen, voortgang) {
    for (var i = 0; i < aanwijzingen.length; i++) {
      if (aanwijzingen[i].opMeter >= voortgang - 5) return { aanwijzing: aanwijzingen[i], meter: Math.max(0, aanwijzingen[i].opMeter - voortgang), nr: i };
    }
    return null;
  }

  var U = { reis: reis, profiel: profiel, volgende: volgende, PROEF_ZIN: PROEF_ZIN, KEUZES: KEUZES, STANDAARD: STANDAARD, ZEG_OP_M: 200 };
  if (typeof module === 'object' && module.exports) module.exports = U; else wortel.LRTrekker = U;
})(this);
