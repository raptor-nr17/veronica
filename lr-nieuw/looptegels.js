// Luisterroute (proef), 678/610: het wandelnet van heel Friesland in vakken van ruim vijf kilometer. De app haalt alleen de vakken op die je nodig hebt
// en legt ze in het geheugen aan elkaar. Rekent alleen: geen scherm, geen netwerk, geen opslag.
// Een wegvak hoort bij EEN vak (dat van zijn begin). Een knoop die in meer vakken voorkomt draagt zijn eigen nummer; samenvoegen gaat op dat nummer, NOOIT
// op de plek: twee punten op dezelfde plek zijn soms een hek dat dicht is.
(function (root) {
  'use strict';
  var KM_PER_GRAAD = 111.32;
  function sleutel(index, p) { return Math.floor(p.lat / index.dLat) + '_' + Math.floor(p.lon / index.dLon); }
  // Welke vakken raken de rechthoek om deze plekken, `km` ruimer? Alleen vakken die bestaan (op zee is er geen).
  function nodig(index, plekken, km) {
    var la = plekken.map(function (p) { return p.lat; }), lo = plekken.map(function (p) { return p.lon; }), uit = [];
    var z = Math.min.apply(null, la), n = Math.max.apply(null, la), w = Math.min.apply(null, lo), o = Math.max.apply(null, lo), dy = km / KM_PER_GRAAD, dx = dy / Math.cos((z + n) / 2 * Math.PI / 180);
    for (var y = Math.floor((z - dy) / index.dLat); y <= Math.floor((n + dy) / index.dLat); y++) for (var x = Math.floor((w - dx) / index.dLon); x <= Math.floor((o + dx) / index.dLon); x++) if (index.vakken[y + '_' + x]) uit.push(y + '_' + x);
    return uit;
  }
  // Kennen we de wegen bij deze plek? Ook als het vak zelf leeg is en de weg net over de rand begint (de haven van Laaksum).
  function dekt(index, p) { return !!(index && p && nodig(index, [p], 1).length); }
  function pad(index, s) { return 'loop/' + index.stempel + '/' + s + '.json'; }
  // Hoe ver een wandeling van `minuten` hoogstens van het begin komt (heen en terug, 4,5 km per uur), met een halve kilometer erbij.
  function bereikKm(minuten) { return minuten * 0.075 / 2 + 0.5; }
  function voegSamen(vakken) {
    var net = { v: 1, soort: 'loopnet', kom: false, stempel: vakken[0].stempel, naamsvermelding: vakken[0].naamsvermelding, licentie: vakken[0].licentie, namen: [], paden: [], kp: {}, knopen: { x: [], y: [] }, randen: {} };
    var kol = Object.keys(vakken[0].randen), gedeeld = {}, naamNr = {}, padNr = {};
    kol.forEach(function (c) { net.randen[c] = []; });
    vakken.forEach(function (t) {
      if (t.stempel !== vakken[0].stempel) throw new Error('vakken van twee verschillende dagen');
      var n = t.knopen.x.length, om = new Int32Array(n).fill(-1), i, r = t.randen, m = r.a.length;
      for (i = 0; i < t.rand.length; i += 2) if (gedeeld[t.rand[i + 1]] !== undefined) om[t.rand[i]] = gedeeld[t.rand[i + 1]];
      for (i = 0; i < n; i++) if (om[i] < 0) { om[i] = net.knopen.x.length; net.knopen.x.push(t.knopen.x[i]); net.knopen.y.push(t.knopen.y[i]); }
      for (i = 0; i < t.rand.length; i += 2) gedeeld[t.rand[i + 1]] = om[t.rand[i]];
      for (i = 0; i < t.kp.length; i += 2) net.kp[om[t.kp[i]]] = t.kp[i + 1];
      function erbij(lijst, op, s) { var k = '=' + s; if (op[k] === undefined) { op[k] = lijst.length; lijst.push(s); } return op[k]; }
      var nm = t.namen.map(function (s) { return erbij(net.namen, naamNr, s); }), pd = [0].concat(t.paden.map(function (s) { return erbij(net.paden, padNr, s) + 1; }));
      kol.forEach(function (c) {
        var d = net.randen[c], s = r[c], e;
        if (c === 'a' || c === 'b') for (e = 0; e < m; e++) d.push(om[s[e]]);
        else if (c === 'n') for (e = 0; e < m; e++) d.push(nm[s[e]]);
        else if (c === 'rp') for (e = 0; e < m; e++) d.push(pd[s[e]]);
        else for (e = 0; e < m; e++) d.push(s[e]);
      });
    });
    return net;
  }
  var api = { nodig: nodig, dekt: dekt, pad: pad, bereikKm: bereikKm, voegSamen: voegSamen, sleutel: sleutel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LRLoop = api;
})(typeof window !== 'undefined' ? window : globalThis);
