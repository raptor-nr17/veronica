// Luisterroute (proef), 678/631: het wegennet van Friesland in vakken, voor een rondje met de fiets of de auto. Een rondje heeft maar een paar vakken nodig;
// het hele net ophalen en uitpakken duurde op een gewone laptop seconden. Rekent alleen: geen scherm, geen netwerk, geen opslag.
// Elk wegvak draagt zijn nummer in het hele net (`nr`) en staat in het vak van zijn begin EN dat van zijn eind. Samenvoegen zet ze op dat nummer: daardoor is een
// uitsnede uit de vakken precies dezelfde als een uitsnede uit het hele net, en dus ook elk rondje.
(function (root) {
  'use strict';
  var LT = root.LRLoop || require('./looptegels.js'), MAX_DEEL = 0.5;
  function pad(index, s) { return 'rij/' + index.stempel + '/' + s + '.json'; }
  // De vakken voor een vierkant van `km` om deze plek. Is dat meer dan de helft van alles (twee uur met de auto), dan niets: neem dan het hele net.
  function nodig(index, p, km) {
    if (!index || !p) return [];
    var l = LT.nodig(index, [p], km); return l.length > Object.keys(index.vakken).length * MAX_DEEL ? [] : l;
  }
  function voegSamen(index, vakken, laag) {
    // 678/632: per wegvak (op zijn nummer in het hele net) uit welk vak hij komt en waar hij daar staat. Zo staan ze meteen op volgorde, zonder te sorteren.
    var kol = Object.keys(vakken[0].randen), net = Object.assign({}, index.kop, { namen: {}, knopen: { x: [], y: [] }, randen: {} }), hoog = 0, hoogK = 0, n = 0, i, e, q;
    vakken.forEach(function (t) {
      if (t.stempel !== index.stempel) throw new Error('vakken van twee verschillende dagen');
      Object.keys(t.namen).forEach(function (x) { net.namen[x] = t.namen[x]; });
      for (e = 0; e < t.nr.length; e++) if (t.nr[e] > hoog) hoog = t.nr[e];
      for (e = 0; e < t.kn.length; e++) if (t.kn[e] > hoogK) hoogK = t.kn[e];
    });
    var uit = new Uint8Array(hoog + 1), waar = new Int32Array(hoog + 1), om = new Int32Array(hoogK + 1).fill(-1);
    vakken.forEach(function (t, v) { for (e = 0; e < t.nr.length; e++) if (!uit[t.nr[e]]) { uit[t.nr[e]] = v + 1; waar[t.nr[e]] = e; n++; } });
    var nr = new Int32Array(n), van = new Uint8Array(n), op = new Int32Array(n);
    for (i = 0, q = 0; i <= hoog; i++) if (uit[i]) { nr[q] = i; van[q] = uit[i] - 1; op[q++] = waar[i]; }
    function knoop(t, k) { var g = t.kn[k]; if (om[g] < 0) { om[g] = net.knopen.x.length; net.knopen.x.push(t.x[k]); net.knopen.y.push(t.y[k]); } return om[g]; }
    kol.forEach(function (c) {
      var bron = vakken.map(function (t) { return t.randen[c]; }), d = net.randen[c] = new Array(n);
      if (c !== 'a' && c !== 'b') for (i = 0; i < n; i++) d[i] = bron[van[i]][op[i]];
    });
    for (i = 0; i < n; i++) { var t = vakken[van[i]]; net.randen.a[i] = knoop(t, t.randen.a[op[i]]); net.randen.b[i] = knoop(t, t.randen.b[op[i]]); }
    // de laag voor de fiets (een eigen bestand van OpenStreetMap): alleen als hij bij precies dit wegennet hoort
    if (laag && laag.vinger === index.vinger && laag.wegvakken === index.wegvakken) {
      try {
        var b = atob(laag.b64), lf = new Uint8Array(n);
        if (b.length === index.wegvakken) { for (i = 0; i < n; i++) lf[i] = b.charCodeAt(nr[i]); net.randen.lf = lf; net.naamsvermelding = laag.naamsvermelding; }
      } catch (e2) { /* dan zonder: het scherm zegt dat we niet weten of een weg druk is */ }
    }
    return net;
  }
  // ---- 678/632: het HELE net als getallen in plaats van als tekst (rij/net-fryslan.bin.gz, bij het bouwen gemaakt uit net-fryslan.json.gz, met precies dezelfde
  // wegvakken in dezelfde volgorde). De telefoon hoeft het niet te lezen en om te zetten: elke kolom ligt al klaar. Erbij: `d` (de straat heet dijk) en `ro` (het
  // wegvak is een rotonde), die de app anders zelf uitzoekt. Voorin staat een kopje: de lengte, dan tekst met waar elke kolom begint.
  var HEEL = 'rij/net-fryslan.bin.gz', SOORT = { u1: Uint8Array, i2: Int16Array, i4: Int32Array };
  function leesHeel(buf) {
    var lang = new DataView(buf).getUint32(0, true), kop = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, lang))), kol = {}, i, j;
    if (kop.v !== 1) throw new Error('een ander formaat');
    kop.kolommen.forEach(function (k) { kol[k[0]] = new SOORT[k[1]](buf, k[2], k[3]); });
    var net = kop.net, n = kol['randen.a'].length, id = new Array(n), g = new Array(n), leeg = [], gl = kol.gl, gv = kol.gv, p = 0;
    net.knopen = { x: kol['knopen.x'], y: kol['knopen.y'] }; net.randen = {};
    kop.randen.forEach(function (c) { net.randen[c] = kol['randen.' + c]; });
    for (i = 0; i < n; i++) {   // het nummer van een wegvak is tekst, zoals in het net zelf; de vorm is een rijtje per wegvak
      id[i] = String(kol.id[i]);
      if (!gl[i]) { g[i] = leeg; continue; }
      var l = new Array(gl[i] * 2); for (j = 0; j < l.length; j++) l[j] = gv[p++]; g[i] = l;
    }
    net.randen.id = id; net.randen.g = g;
    return { net: net, vinger: kop.vinger };
  }
  var api = { nodig: nodig, pad: pad, voegSamen: voegSamen, HEEL: HEEL, leesHeel: leesHeel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LRRij = api;
})(typeof window !== 'undefined' ? window : globalThis);
