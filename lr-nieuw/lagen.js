// Luisterroute (proef): de kaartlagen (678/598). Natuurgebieden, vaarwegen met boeien en rijksmonumenten in Friesland, uit EEN bestand dat met de app
// meegaat (lagen.json, gemaakt door tools/luisterroute-nieuw/lagen.js uit open gegevens van het Rijk). Rekent en tekent op een doek dat hij krijgt: geen
// netwerk, geen opslag, geen kaart van zichzelf. Elke laag heeft zijn eigen VORM, niet alleen een kleur.
(function (root) {
  'use strict';
  var E5 = 1e5, MAAT = 256;
  // Vanaf welke zoom je iets ziet: eerder is het een vlek.
  var VANAF = { natuur: 8, water: 11, boeien: 13, monumenten: 14 };
  var LAGEN = ['natuur', 'water', 'monumenten'];
  function uitpakken(l) { var x = 0, y = 0, uit = new Int32Array(l.length); for (var i = 0; i < l.length; i += 2) { x += l[i]; y += l[i + 1]; uit[i] = x; uit[i + 1] = y; } return uit; }
  function doos(ringen) {
    var d = [1e9, 1e9, -1e9, -1e9];
    ringen.forEach(function (r) { for (var i = 0; i < r.length; i += 2) { d[0] = Math.min(d[0], r[i]); d[1] = Math.min(d[1], r[i + 1]); d[2] = Math.max(d[2], r[i]); d[3] = Math.max(d[3], r[i + 1]); } });
    return d;
  }
  // Het bestand een keer klaarzetten: lijnen uitgepakt, met hun doos erbij (dan hoeft een tegel alleen te bekijken wat erin ligt).
  function open(d) {
    var vorm = function (rij) { var l = rij[1].map(uitpakken); return { naam: rij[0], lijnen: l, doos: doos(l) }; };
    return { natuur: d.natuur.map(vorm), water: d.water.map(vorm), boeien: d.boeien, monumenten: d.monumenten, bronnen: d.bronnen };
  }
  function raakt(d, v) { return d[0] <= v[2] && d[2] >= v[0] && d[1] <= v[3] && d[3] >= v[1]; }
  // In welk natuurgebied ligt dit punt? Oneven aantal randen links van je = erin (zo tellen gaten vanzelf goed).
  function natuurBij(lagen, p) {
    var x = p.lon * E5, y = p.lat * E5;
    return lagen.natuur.filter(function (n) {
      if (x < n.doos[0] || x > n.doos[2] || y < n.doos[1] || y > n.doos[3]) return false;
      var binnen = false;
      n.lijnen.forEach(function (r) {
        for (var i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
          if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) binnen = !binnen;
        }
      });
      return binnen;
    }).map(function (n) { return n.naam; });
  }
  // De eerste plek in een lijst die op x gesorteerd is waar x >= grens.
  function eersteVanaf(lijst, x) { var a = 0, b = lijst.length; while (a < b) { var m = (a + b) >> 1; if (lijst[m][0] < x) a = m + 1; else b = m; } return a; }
  function monumentenBij(lagen, p, meter, hoogstens) {
    var cl = Math.cos(p.lat * Math.PI / 180), dx = meter / (1.1132 * cl), x = p.lon * E5, y = p.lat * E5, uit = [];
    for (var i = eersteVanaf(lagen.monumenten, x - dx); i < lagen.monumenten.length && lagen.monumenten[i][0] <= x + dx; i++) {
      var m = lagen.monumenten[i], ver = Math.sqrt(Math.pow((m[0] - x) * cl, 2) + Math.pow(m[1] - y, 2)) * 1.1132;
      if (ver <= meter) uit.push({ nummer: m[2], naam: m[3] || '', meter: Math.round(ver), lat: m[1] / E5, lon: m[0] / E5 });
    }
    // Een naam gaat voor een nummer: daar heb je iets aan. Dan de dichtste.
    return uit.sort(function (a, b) { return (b.naam ? 1 : 0) - (a.naam ? 1 : 0) || a.meter - b.meter || a.nummer - b.nummer; }).slice(0, hoogstens);
  }
  // Van graden naar punten op de tegel (de gewone webkaart).
  function opTegel(z, tx, ty) {
    var n = Math.pow(2, z) * MAAT, ox = tx * MAAT, oy = ty * MAAT;
    return {
      x: function (lon5) { return (lon5 / E5 + 180) / 360 * n - ox; },
      y: function (lat5) { var s = Math.sin(lat5 / E5 * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n - oy; },
    };
  }
  function tegelVak(z, tx, ty, rand) {
    var n = Math.pow(2, z), r = rand / MAAT, lon = function (t) { return (t / n * 360 - 180) * E5; }, lat = function (t) { return Math.atan(Math.sinh(Math.PI * (1 - 2 * t / n))) * 180 / Math.PI * E5; };
    return [lon(tx - r), lat(ty + 1 + r), lon(tx + 1 + r), lat(ty - r)];
  }
  var KLEUR = {
    dag: { natuur: '#1B6B34', vlak: 'rgba(27, 107, 52, 0.16)', water: '#0B5FA5', rand: '#fff', r: '#C62828', g: '#1B7F3B', y: '#F2C200', z: '#F2C200', a: '#777', mon: '#0B3D5C' },
    nacht: { natuur: '#8FE3A8', vlak: 'rgba(143, 227, 168, 0.14)', water: '#8CC8FF', rand: '#0F171D', r: '#FF8A80', g: '#8FE3A8', y: '#FFE066', z: '#FFE066', a: '#ccc', mon: '#9CCBEA' }
  };
  function streep(g, l, t) { g.beginPath(); for (var i = 0; i < l.length; i += 2) { var x = t.x(l[i]), y = t.y(l[i + 1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); } }
  function boei(g, x, y, soort, k, m) {
    var vorm = soort.charAt(1); g.beginPath();
    if (vorm === 's') g.rect(x - m, y - m, 2 * m, 2 * m);                                            // stomp: een vierkant
    else if (vorm === 'p') { g.moveTo(x, y - 1.3 * m); g.lineTo(x + 1.2 * m, y + m); g.lineTo(x - 1.2 * m, y + m); g.closePath(); }   // spits: een driehoek
    else g.rect(x - 0.45 * m, y - 1.5 * m, 0.9 * m, 3 * m);                                          // spar: een stokje
    g.fillStyle = k[soort.charAt(0)] || k.a; g.fill(); g.lineWidth = 1.5; g.strokeStyle = k.rand; g.stroke();
  }
  // Een tegel van de kaart tekenen. `aan` = { natuur, water, monumenten }. Geeft terug hoeveel dingen erop staan (voor de toets).
  function teken(g, lagen, z, tx, ty, aan, nacht) {
    var k = nacht ? KLEUR.nacht : KLEUR.dag, t = opTegel(z, tx, ty), v = tegelVak(z, tx, ty, 14), n = 0, i;
    g.lineJoin = 'round'; g.lineCap = 'butt';
    if (aan.natuur && z >= VANAF.natuur) lagen.natuur.forEach(function (q) {
      if (!raakt(q.doos, v)) return;
      n++; g.beginPath();
      q.lijnen.forEach(function (l) { for (var i = 0; i < l.length; i += 2) { var x = t.x(l[i]), y = t.y(l[i + 1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); });
      g.fillStyle = k.vlak; g.fill('evenodd'); g.setLineDash([10, 6]); g.lineWidth = 2.5; g.strokeStyle = k.natuur; g.stroke(); g.setLineDash([]);
    });
    if (aan.water && z >= VANAF.water) lagen.water.forEach(function (q) {
      if (!raakt(q.doos, v)) return;
      n++; q.lijnen.forEach(function (l) { streep(g, l, t); g.setLineDash([4, 5]); g.lineWidth = 3; g.strokeStyle = k.water; g.stroke(); g.setLineDash([]); });
    });
    if (aan.water && z >= VANAF.boeien) for (i = eersteVanaf(lagen.boeien, v[0]); i < lagen.boeien.length && lagen.boeien[i][0] <= v[2]; i++) {
      var b = lagen.boeien[i]; if (b[1] >= v[1] && b[1] <= v[3]) { n++; boei(g, t.x(b[0]), t.y(b[1]), b[2], k, z >= 15 ? 6 : 4.5); }
    }
    if (aan.monumenten && z >= VANAF.monumenten) for (i = eersteVanaf(lagen.monumenten, v[0]); i < lagen.monumenten.length && lagen.monumenten[i][0] <= v[2]; i++) {
      var m = lagen.monumenten[i]; if (m[1] < v[1] || m[1] > v[3]) continue;
      var x = t.x(m[0]), y = t.y(m[1]), s = z >= 16 ? 8 : 5.5; n++;
      g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.closePath(); g.fillStyle = k.mon; g.fill(); g.lineWidth = 1.5; g.strokeStyle = k.rand; g.stroke();
    }
    return n;
  }
  // Wanneer gaat de zon hier onder, of als hij onder is: wanneer komt hij op? `isDag` is die van de trekkerroute. Per minuut kijken, hoogstens een etmaal.
  function zon(isDag, p, ms) {
    var dag = isDag(p.lat, p.lon, ms), stap = 60000, i;
    for (i = 1; i <= 1440; i++) if (isDag(p.lat, p.lon, ms + i * stap) !== dag) return { onder: dag, ms: ms + i * stap };
    return null;
  }
  var api = { VANAF: VANAF, LAGEN: LAGEN, open: open, natuurBij: natuurBij, monumentenBij: monumentenBij, teken: teken, tegelVak: tegelVak, zon: zon, uitpakken: uitpakken };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LRLagen = api;
})(typeof window !== 'undefined' ? window : globalThis);
