// Luisterroute (proef): een ANDERE ROUTE (678/623). Je hebt een route van A naar B en wilt een andere weg. Rekent alleen: geen scherm, geen
// opslag, geen netwerk, geen toeval. Er gaat niets naar buiten.
//
// Wat een ANDERE weg is staat hier en nergens anders: minstens NAAST_M meter naast je route (het fietspad naast dezelfde weg telt dus niet als
// anders), over minstens ANDERS_DEEL van zijn lengte, en hoogstens LANGER keer zo lang als je route. Bestaat zo'n weg niet, dan is er geen andere
// route. Wegen wegen we zoals maat.js dat doet; wat al onder je route ligt telt zwaarder mee. Nergens zeggen we dat een weg mooi of beter is.
(function (wortel) {
  'use strict';
  var node = typeof module === 'object' && module.exports;
  var K = node ? require('./kern.js') : wortel.LRKern, M = node ? require('./maat.js') : wortel.LRMaat;
  var NAAST_M = 60, STAP_M = 20, ANDERS_DEEL = 0.4, TOTAAL_DEEL = 0.3, LANGER = 1.3;
  // Lopen en fiets: een andere weg gaat hoogstens zoveel meer langs een drukke weg dan je route: DRUK_M meter, of dit deel van zijn lengte.
  var DRUK_M = 1000, DRUK_DEEL = 0.1;
  // [hoe zwaar we wegen zoals maat.js, hoe zwaar je eigen route telt, hoe zwaar een drukke weg telt (fiets)]; `snel` = de kortste of snelste weg was gekozen
  var POGING = [[1, 2], [1, 4], [1, 3, 3], [0.5, 2], [0.5, 4], [0, 2], [0, 4]], POGING_SNEL = [[0, 1.5], [0, 2], [0, 4], [0, 2, 3]];
  var MIDDEN = [0.15, 0.3];   // trekker en scooter: zoveel van het begin en van het eind blijft zoals het was

  // ---- ligt een punt naast een lijn? De lijn in stapjes, in hokjes van een graad-duizendste.
  function maakVak(lijnen) {
    var vak = new Map(), C = 1000, eerst = lijnen[0] && lijnen[0][0], cl = Math.cos(((eerst && eerst.lat) || 53) * Math.PI / 180), B = 110540, L = 111320 * cl;
    // 678/632: een getal per vakje in plaats van een tekst, en een rand om alles heen: wat daar buiten ligt hoeven we niet op te zoeken
    var rand = [Infinity, -Infinity, Infinity, -Infinity];
    function zet(la, lo) {
      var x = Math.floor(la * C), y = Math.floor(lo * C), s = x * 1e6 + y, v = vak.get(s); if (v) v.push(la, lo); else vak.set(s, [la, lo]);
      if (x < rand[0]) rand[0] = x; if (x > rand[1]) rand[1] = x; if (y < rand[2]) rand[2] = y; if (y > rand[3]) rand[3] = y;
    }
    lijnen.forEach(function (l) {
      for (var i = 1; i < l.length; i++) {
        var a = l[i - 1], b = l[i], n = Math.max(1, Math.ceil(K.afstandM(a, b) / STAP_M));
        for (var j = 0; j <= n; j++) zet(a.lat + (b.lat - a.lat) * j / n, a.lon + (b.lon - a.lon) * j / n);
      }
    });
    return function (la, lo) {
      var x = Math.floor(la * C), y = Math.floor(lo * C);
      if (x < rand[0] - 1 || x > rand[1] + 1 || y < rand[2] - 1 || y > rand[3] + 1) return false;
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) {
        var v = vak.get((x + dx) * 1e6 + y + dy); if (!v) continue;
        for (var i = 0; i < v.length; i += 2) { var p = (v[i] - la) * B, q = (v[i + 1] - lo) * L; if (p * p + q * q <= NAAST_M * NAAST_M) return true; }
      }
      return false;
    };
  }
  // Hoeveel meter van een lijn NIET naast de andere ligt.
  function andersM(lijn, bij) {
    var m = 0;
    for (var i = 1; i < lijn.length; i++) {
      var a = lijn[i - 1], b = lijn[i], d = K.afstandM(a, b), n = Math.max(1, Math.ceil(d / STAP_M));
      for (var j = 0; j < n; j++) { var f = (j + 0.5) / n; if (!bij(a.lat + (b.lat - a.lat) * f, a.lon + (b.lon - a.lon) * f)) m += d / n; }
    }
    return m;
  }
  function meters(lijn) { return lijn.length > 1 ? K.cumulatief(lijn).pop() : 0; }
  // Alle wegvakken die helemaal naast de lijn liggen: de weg zelf, het fietspad ernaast, de rijbaan aan de overkant.
  function vakkenNaast(T, net, bij) {
    var r = net.randen, k = net.knopen, uit = {}, n = r.a.length, weet = new Uint8Array(k.x.length);   // 678/632: een kruispunt een keer opzoeken, niet voor elke weg die er uitkomt
    function naast(q) { return (weet[q] || (weet[q] = bij(k.y[q] / 1e5, k.x[q] / 1e5) ? 1 : 2)) === 1; }
    for (var e = 0; e < n; e++) {
      if (!naast(r.a[e]) || !naast(r.b[e])) continue;
      var l = T.lijnVan(net, e, 'h').map(function (q) { return { lat: q[1], lon: q[0] }; });
      if (andersM(l, bij) < 1) uit[e] = 1;
    }
    return uit;
  }

  // ---- een stuk weg uit zijn wegvakken: { van, naar, randen, lijn, meters, minuten }
  function deelVan(T, net, randen, vervoer) {
    var lijn = [], m = 0, min = 0, r = net.randen;
    randen.forEach(function (s) {
      m += r.m[s.e];
      if (vervoer === 'auto') min += r.m[s.e] / 1000 / M.T_AUTO[Math.max(0, Math.min(7, r.c[s.e]))] * 60;
      T.lijnVan(net, s.e, s.r).forEach(function (q) { var p = { lat: q[1], lon: q[0] }; if (!lijn.length || K.afstandM(lijn[lijn.length - 1], p) > 1) lijn.push(p); });
    });
    if (vervoer !== 'auto') min = m / 1000 / M.VERVOER[vervoer].kmu * 60;
    return { van: lijn[0], naar: lijn[lijn.length - 1], randen: randen, lijn: lijn, meters: m, minuten: min };
  }
  // Je route in delen, zoals hij nu is: elk been een deel. Onderweg (`hier` = de plek van je telefoon aan de weg, op ditzelfde net) begint het
  // eerste deel daar; ligt die plek niet op je been, dan rekent de wijzer dat stuk opnieuw.
  function delenVan(T, wijzer, benen, vervoer, hier, voortgang) {
    var net = wijzer.net, r = net.randen, k = net.knopen, uit = [];
    benen.forEach(function (b) {
      if (!b.randen || !b.randen.length || (hier && b.eindM <= voortgang + 50)) return;
      var randen = b.randen;
      if (hier && !uit.length) {
        var tot = randen.reduce(function (m, s) { return m + r.m[s.e]; }, 0) || 1, m = 0, beste = null;
        randen.forEach(function (s, i) {
          var a = s.r === 'h' ? r.a[s.e] : r.b[s.e], bij = b.beginM + m / tot * (b.eindM - b.beginM), ver = Math.abs(bij - voortgang);
          if (K.afstandM({ lat: k.y[a] / 1e5, lon: k.x[a] / 1e5 }, hier) < 3 && (!beste || ver < beste.ver)) beste = { i: i, ver: ver };
          m += r.m[s.e];
        });
        if (beste) randen = randen.slice(beste.i);
        else { var laatste = deelVan(T, net, randen, vervoer), w = wijzer.opnieuw(hier, laatste.naar); if (!w || !w.randen.length) return; randen = w.randen; }
      }
      uit.push(deelVan(T, net, randen, vervoer));
    });
    return uit;
  }

  // ---- zoeken. `delen` = delenVan(). Geeft null (er is geen echte andere weg) of
  // { delen, lijn, meters, minuten, anders (0..1), oud: { delen, meters, minuten } }.
  function drukM(net, randen) { return druk(net, randen) || 0; }
  function druk(net, randen) {   // meters langs een drukke weg; null = dat weten we op dit net niet
    var r = net.randen;
    if (M.isLoopnet(net)) return randen.reduce(function (m, s) { return m + (r.dr[s.e] === 3 ? r.m[s.e] : 0); }, 0);
    var l = M.langs(net, randen); return l ? l.drukM : null;
  }
  // Voor de auto, de trekker en de scooter: een doorgaande weg van het Rijk of de provincie (dezelfde grens als LRMaat.langsDruk), niet het fietspad ernaast.
  function grootM(net, randen) { var r = net.randen; return randen.reduce(function (m, s) { return m + (r.c[s.e] <= 3 && !(r.f[s.e] & 16384) ? r.m[s.e] : 0); }, 0); }
  function zoekDeel(T, wijzer, deel, vervoer, snel, naast, bijOud, bijNieuw) {
    var auto = vervoer === 'auto', beste = null, vorige = {};
    (snel ? POGING_SNEL : POGING).forEach(function (p) {
      var w = wijzer.weg(deel.van, deel.naar, { toeristisch: p[0], vermijd: naast, zwaar: p[1], druk: p[2], geenSnelweg: auto && !snel });
      if (!w || !w.randen.length) return;
      var naam = w.randen.length + '/' + Math.round(w.meters); if (vorige[naam]) return; vorige[naam] = 1;
      var x = deelVan(T, wijzer.net, w.randen, vervoer), langer = Math.max(x.meters / Math.max(1, deel.meters), auto ? x.minuten / Math.max(1e-6, deel.minuten) : 0);
      if (langer > LANGER) return;
      var lang = Math.max(1, meters(x.lijn)); x.andersM = andersM(x.lijn, bijOud); x.deel = x.andersM / lang;
      if (x.deel < ANDERS_DEEL) return;
      var dubbel = bijNieuw ? 1 - andersM(x.lijn, bijNieuw) / lang : 0, erbij = (drukM(wijzer.net, x.randen) - drukM(wijzer.net, deel.randen)) / lang;
      if (erbij * lang > DRUK_M && erbij > DRUK_DEEL) return;
      x.score = x.deel - 1.5 * Math.max(0, langer - 1) - Math.max(0, erbij) - 0.5 * dubbel;
      if (!beste || x.score > beste.score + 1e-9) beste = x;
    });
    return beste;
  }
  function som(delen, welk) { return delen.reduce(function (m, d) { return m + d[welk]; }, 0); }
  function plak(delen) {
    var lijn = [];
    delen.forEach(function (d) { d.lijn.forEach(function (q) { if (!lijn.length || K.afstandM(lijn[lijn.length - 1], q) > 1) lijn.push(q); }); });
    return lijn;
  }
  function zoek(T, wijzer, delen, vervoer, snel) {
    if (!T || !wijzer || !wijzer.weg || !delen.length || !M.VERVOER[vervoer]) return null;
    var bijOud = maakVak(delen.map(function (d) { return d.lijn; })), naast = vakkenNaast(T, wijzer.net, bijOud), nieuw = [], gevonden = 0, anders = 0;
    delen.forEach(function (d) {
      var x = zoekDeel(T, wijzer, d, vervoer, snel, naast, bijOud, nieuw.length ? maakVak(nieuw.map(function (q) { return q.lijn; })) : null);
      if (x) { gevonden++; anders += x.andersM; }
      nieuw.push(x || d);
    });
    var lijn = plak(nieuw);
    if (!gevonden || anders / Math.max(1, meters(lijn)) < TOTAAL_DEEL) return null;
    return { delen: nieuw, lijn: lijn, meters: som(nieuw, 'meters'), minuten: som(nieuw, 'minuten'), anders: anders / meters(lijn), naast: naast, oud: { delen: delen, meters: som(delen, 'meters'), minuten: som(delen, 'minuten') } };
  }
  // De reis van LRMaat.vanNaar, met deze delen in plaats van de oude. De zin met "de toeristische weg" hoort daar niet bij: alleen de getallen.
  function reisVan(u, x) {
    var b = benen(x.delen), heen = x.delen.slice(0, u.terug ? -1 : undefined), knik = b[heen.length - 1].eindM, cum = K.cumulatief(x.lijn), keer = 0, uit;
    while (keer < cum.length - 1 && cum[keer] < knik - 0.5) keer++;
    uit = Object.assign({}, u, { anders: true, lijn: x.lijn, cum: cum, stukken: x.delen.map(function (d) { return { weg: true, lijn: d.lijn }; }), benen: b, keer: keer,
      meters: Math.round(x.meters), minuten: Math.ceil(x.minuten - 1e-9), via: b.slice(0, heen.length - 1).map(function (q) { return Math.round(q.eindM); }) });
    uit.uitleg = M.km(uit.meters) + ', ongeveer ' + M.tijd(uit.minuten) + (u.terug ? ' (heen en terug).' : '.') + ' Dit is de andere route.';
    return uit;
  }
  // Ga je straks van deze route af, dan brengt de wijzer je liever terug op DEZE route dan op de oude: wat naast de oude lag en niet op de nieuwe telt
  // nog steeds zwaarder. `w` = de wijzer van de rit; na een tussenstop (`zelfde`) blijft dat zo.
  function wijzerMet(w, oudNaast, delen) {
    var straf = {}, houd = {};
    alleRanden(delen).forEach(function (s) { houd[s.e] = 1; });
    Object.keys(oudNaast).forEach(function (e) { if (!houd[e]) straf[e] = 1; });
    return metStraf(w, straf);
  }
  function metStraf(w, straf) {
    return Object.assign({}, w, { straf: straf,
      opnieuw: function (a, b) { var x = w.weg(a, b, { toeristisch: w.snel ? 0 : 1, vermijd: straf, zwaar: 2, geenSnelweg: !w.snel }) || w.weg(a, b, {}); return x ? { lijn: x.lijn, randen: x.randen } : null; },
      zelfde: function (net, graf) { var z = w.zelfde(net, graf); return z && metStraf(z, straf); } });
  }

  // ---- de trekker en de scooter. De regels zijn van de planner en die verandert hier niet: we halen in een KOPIE van het net het middenstuk van je
  // route weg en laten de planner opnieuw rekenen. Zo mag er nooit iets wat eerst niet mocht. `u` = de uitkomst van LRTrekker.reis, `vraag` = de vraag.
  // Geeft null of { u: de nieuwe uitkomst, anders }.
  function zoekTrekker(T, TR, net, u, vraag, voortgang) {
    if (!net || !net.randen.id || !u || u.geweigerd) return null;
    var tot = u.cum[u.cum.length - 1], oud = [], v = voortgang || 0, beste = null;
    function stuk(a, b) { return u.lijn.filter(function (_, i) { return u.cum[i] >= a - 0.5 && u.cum[i] <= b + 0.5; }); }
    var stukken = (u.terug && u.heenM > v + 50 ? [[v, u.heenM], [u.heenM, tot]] : [[v, tot]]), bijOud = maakVak([stuk(v, tot)]), rest = tot - v;
    if (stuk(v, tot).length < 2) return null;
    for (var i = 0; i < MIDDEN.length && !beste; i++) {
      var midden = stukken.map(function (s) { var d = (s[1] - s[0]) * MIDDEN[i]; return stuk(s[0] + d, s[1] - d); }).filter(function (l) { return l.length > 1; });
      if (!midden.length) continue;
      var weg = Object.keys(vakkenNaast(T, net, maakVak(midden))).map(function (e) { return { wvk: net.randen.id[e] }; });
      if (!weg.length) continue;
      var n = vraag(TR.zonderWegen(net, weg)); if (!n || n.geweigerd) continue;
      var deel = andersM(n.lijn, bijOud) / Math.max(1, meters(n.lijn));
      // we rekenen op een kopie: de nummers van de wegvakken gelden daar, dus dat net gaat mee
      if (deel >= ANDERS_DEEL && n.meters <= rest * LANGER && n.minuten <= Math.max(1, u.minuten * rest / tot) * LANGER && (n.veren || []).length <= (u.veren || []).length) beste = { u: n, net: TR.zonderWegen(net, weg), anders: deel };
    }
    return beste;
  }
  function alleRanden(delen) { return [].concat.apply([], delen.map(function (d) { return d.randen; })); }
  // De vergelijking in een zin. Alleen getallen, geen oordeel.
  function verschilZin(nieuwM, nieuwMin, oudM, oudMin) {
    var m = nieuwM - oudM, t = Math.round(nieuwMin) - Math.round(oudMin), ver = Math.abs(m) >= 100, lang = Math.abs(t) >= 1;
    if (!ver && !lang) return 'De andere route is ongeveer even lang.';
    var a = ver ? M.km(Math.abs(m)) + (m > 0 ? ' langer' : ' korter') : 'even lang', b = lang ? M.tijd(Math.abs(t)) + (t > 0 ? ' langer' : ' korter') : '';
    return 'De andere route is ' + a + (b ? ' en duurt ' + b : ' en duurt even lang') + '.';
  }
  // De benen voor de afslagen: elk deel met zijn plek langs de hele lijn.
  function benen(delen) { var m = 0, begin; return delen.map(function (d) { begin = m; m += meters(d.lijn); return { randen: d.randen, beginM: begin, eindM: m }; }); }

  var A = { reisVan: reisVan, wijzerMet: wijzerMet, metStraf: metStraf, verschilZin: verschilZin, grootM: grootM, zoek: zoek, zoekTrekker: zoekTrekker, delenVan: delenVan, deelVan: deelVan, benen: benen, plak: plak, druk: druk, alleRanden: alleRanden, maakVak: maakVak, andersM: andersM, vakkenNaast: vakkenNaast,
    NAAST_M: NAAST_M, ANDERS_DEEL: ANDERS_DEEL, TOTAAL_DEEL: TOTAAL_DEEL, LANGER: LANGER, MIDDEN: MIDDEN };
  if (node) module.exports = A; else wortel.LRAnders = A;
})(this);
