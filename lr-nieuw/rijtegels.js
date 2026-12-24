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
    var rij = [], kol = Object.keys(vakken[0].randen), net = Object.assign({}, index.kop, { namen: {}, knopen: { x: [], y: [] }, randen: {} }), om = {}, gehad = {}, i, z;
    vakken.forEach(function (t) {
      if (t.stempel !== index.stempel) throw new Error('vakken van twee verschillende dagen');
      Object.keys(t.namen).forEach(function (n) { net.namen[n] = t.namen[n]; });
      for (var e = 0; e < t.nr.length; e++) if (!gehad[t.nr[e]]) { gehad[t.nr[e]] = 1; rij.push({ nr: t.nr[e], t: t, e: e }); }
    });
    rij.sort(function (a, b) { return a.nr - b.nr; });
    function knoop(t, q) { var g = t.kn[q]; if (om[g] === undefined) { om[g] = net.knopen.x.length; net.knopen.x.push(t.x[q]); net.knopen.y.push(t.y[q]); } return om[g]; }
    kol.forEach(function (c) { net.randen[c] = new Array(rij.length); });
    for (i = 0; i < rij.length; i++) for (z = 0; z < kol.length; z++) { var c = kol[z], w = rij[i].t.randen[c][rij[i].e]; net.randen[c][i] = c === 'a' || c === 'b' ? knoop(rij[i].t, w) : w; }
    // de laag voor de fiets (een eigen bestand van OpenStreetMap): alleen als hij bij precies dit wegennet hoort
    if (laag && laag.vinger === index.vinger && laag.wegvakken === index.wegvakken) {
      try {
        var b = atob(laag.b64), lf = new Uint8Array(rij.length);
        if (b.length === index.wegvakken) { for (i = 0; i < rij.length; i++) lf[i] = b.charCodeAt(rij[i].nr); net.randen.lf = lf; net.naamsvermelding = laag.naamsvermelding; }
      } catch (e2) { /* dan zonder: het scherm zegt dat we niet weten of een weg druk is */ }
    }
    return net;
  }
  var api = { nodig: nodig, pad: pad, voegSamen: voegSamen };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LRRij = api;
})(typeof window !== 'undefined' ? window : globalThis);
