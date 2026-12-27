// Luisterroute (proef): jouw spullen (678/580). Bewaarde routes, je ritten, je plekken, een route delen (link, QR) en een
// GPX-bestand lezen of maken. Rekent alleen: geen scherm, geen opslag, geen netwerk. Alles wat van buiten komt (een link, een
// bestand, wat er in de opslag stond) gaat eerst door schoonRoute(): klopt het niet, dan is het er niet.
//
// Een route in het klein: { naam, vervoer, l: lijn (ingepakt), p: [[id, meter, naam, lat, lon]], a: [[meter, soort, straat]] }.
// De verhalen gaan er NOOIT in mee: alleen het nummer van de plek. De tekst komt uit de lijst van de gids zelf.
(function (wortel) {
  'use strict';
  var K = typeof module === 'object' && module.exports ? require('./kern.js') : wortel.LRKern;
  var VERVOER = ['wandelen', 'fietsen', 'auto', 'varen'], SOORTEN = ['links', 'rechts', 'flauw links', 'flauw rechts', 'rechtdoor', 'afrit', 'keer', 'kijk', 'rotonde1', 'rotonde2', 'rotonde3', 'rotonde4', 'rotonde5', 'rotonde6', 'rotonde9'];
  var MAX = { routes: 30, ritten: 40, plekken: 50, laatst: 3, punten: 4000, naam: 60, km: 400, link: 12000, qr: 1200, gpx: 8e6, plekkenInRoute: 80, afslagen: 400 };
  var EIGEN_RE = /^(via-|tussenstop)/, RIT_MIN_M = 200, HERVAT_S = 4 * 3600;

  // ---- de lijn inpakken: het bekende "polyline"-formaat, vijf cijfers achter de komma (een meter)
  function getal(n) { var v = n < 0 ? ~(n << 1) : n << 1, uit = ''; while (v >= 32) { uit += String.fromCharCode((32 | (v & 31)) + 63); v >>>= 5; } return uit + String.fromCharCode(v + 63); }
  function pak(lijn) {
    var la = 0, lo = 0, uit = '';
    lijn.forEach(function (p) { var a = Math.round(p.lat * 1e5), o = Math.round(p.lon * 1e5); uit += getal(a - la) + getal(o - lo); la = a; lo = o; });
    return uit;
  }
  function pakUit(t) {
    var i = 0, la = 0, lo = 0, uit = [];
    function lees() { var b, s = 0, r = 0; do { b = t.charCodeAt(i++) - 63; if (!(b >= 0 && b < 64) || s > 30) return null; r |= (b & 31) << s; s += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; }
    while (i < t.length) { var a = lees(), o = lees(); if (a == null || o == null) return null; la += a; lo += o; uit.push({ lat: la / 1e5, lon: lo / 1e5 }); }
    return uit;
  }

  // ---- minder punten, zonder dat een plek of een afslag van zijn plaats raakt: de vaste meters worden punten van de lijn
  function opMeter(lijn, cum, m) {
    if (m <= 0) return lijn[0];
    for (var i = 1; i < cum.length; i++) if (cum[i] >= m) {
      var d = cum[i] - cum[i - 1], f = d ? (m - cum[i - 1]) / d : 0, a = lijn[i - 1], b = lijn[i];
      return { lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (b.lon - a.lon) * f };
    }
    return lijn[lijn.length - 1];
  }
  function dunner(p, tol) {   // Douglas-Peucker, zonder zichzelf aan te roepen (een lang bestand)
    if (p.length < 3) return p.slice();
    var houd = [], stapel = [[0, p.length - 1]], cl = Math.cos(p[0].lat * Math.PI / 180) * 111320, i;
    houd[0] = houd[p.length - 1] = true;
    while (stapel.length) {
      var s = stapel.pop(), a = p[s[0]], b = p[s[1]], bx = (b.lon - a.lon) * cl, by = (b.lat - a.lat) * 110540, l2 = bx * bx + by * by, ver = 0, bij = -1;
      for (i = s[0] + 1; i < s[1]; i++) {
        var x = (p[i].lon - a.lon) * cl, y = (p[i].lat - a.lat) * 110540, f = l2 ? Math.max(0, Math.min(1, (x * bx + y * by) / l2)) : 0, d = Math.hypot(x - f * bx, y - f * by);
        if (d > ver) { ver = d; bij = i; }
      }
      if (ver > tol) { houd[bij] = true; stapel.push([s[0], bij], [bij, s[1]]); }
    }
    return p.filter(function (_, j) { return houd[j]; });
  }
  function rond(p) { return { lat: Math.round(p.lat * 1e5) / 1e5, lon: Math.round(p.lon * 1e5) / 1e5 }; }
  // -> { lijn, cum, naar(m) }: naar() zegt waar een vaste meter in de nieuwe lijn ligt
  function krimp(lijn, cum, meters, tol) {
    var tot = cum[cum.length - 1], vast = [0, tot].concat(meters.map(function (m) { return Math.max(0, Math.min(tot, m)); })).sort(function (a, b) { return a - b; }).filter(function (m, i, l) { return !i || m > l[i - 1]; });
    var uit = [], index = {}, j = 0;
    vast.forEach(function (m, k) {
      if (!k) { uit.push(rond(lijn[0])); index[m] = 0; return; }
      var stuk = [opMeter(lijn, cum, vast[k - 1])];
      while (j < cum.length && cum[j] <= vast[k - 1]) j++;
      for (; j < cum.length && cum[j] < m; j++) stuk.push(lijn[j]);
      stuk.push(opMeter(lijn, cum, m));
      dunner(stuk, tol).slice(1).forEach(function (p) { uit.push(rond(p)); });
      index[m] = uit.length - 1;
    });
    var c = K.cumulatief(uit);
    return { lijn: uit, cum: c, naar: function (m) { return Math.round(c[index[Math.max(0, Math.min(tot, m))]]); } };
  }

  // ---- een route maken en controleren
  function schoonNaam(t) { return String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX.naam).trim(); }
  function maak(r) {   // r = { naam, vervoer, lijn, cum, stops, sm, afslagen }
    // 678/635: een tussenstop houdt de naam die je koos
    var af = (r.afslagen || []).filter(function (a) { return a.soort !== 'aankomst'; }), m = r.sm.map(function (x) { return x.meter; });
    af.forEach(function (a) { m.push(a.opMeter); if (a.totMeter != null) m.push(a.totMeter); });
    var k = krimp(r.lijn, r.cum, m, 4);
    return { v: 1, naam: schoonNaam(r.naam) || 'Mijn route', vervoer: r.vervoer, l: pak(k.lijn),
      p: r.sm.map(function (x) { var s = r.stops.filter(function (q) { return q.id === x.id; })[0]; return [x.id, k.naar(x.meter), schoonNaam((s.tussen && s.adres) || s.naam), Math.round(s.lat * 1e5) / 1e5, Math.round(s.lon * 1e5) / 1e5]; }),
      a: af.map(function (a) { return a.totMeter != null ? [k.naar(a.opMeter), a.soort, '', k.naar(a.totMeter)] : [k.naar(a.opMeter), a.soort, a.straat || (a.pad ? '\u0001' + a.pad : '')]; }) };
  }
  function plek(la, lo) { return typeof la === 'number' && typeof lo === 'number' && la >= -90 && la <= 90 && lo >= -180 && lo <= 180; }
  // null = geen bruikbare route. Anders { naam, vervoer, lijn, cum, km, plekken: [{ id, meter, naam, lat, lon }], afslagen }
  function schoonRoute(x) {
    if (!x || typeof x !== 'object' || VERVOER.indexOf(x.vervoer) < 0 || typeof x.l !== 'string' || x.l.length > 60000) return null;
    var lijn = pakUit(x.l);
    if (!lijn || lijn.length < 2 || lijn.length > MAX.punten || !lijn.every(function (p) { return plek(p.lat, p.lon); })) return null;
    var cum = K.cumulatief(lijn), tot = cum[cum.length - 1];
    if (!(tot >= 50 && tot <= MAX.km * 1000)) return null;
    var gezien = {}, p = (Array.isArray(x.p) ? x.p : []).slice(0, MAX.plekkenInRoute).filter(function (q) {
      if (!Array.isArray(q) || typeof q[0] !== 'string' || !/^[\w-]{1,60}$/.test(q[0]) || gezien[q[0]] || !(q[1] >= 0 && q[1] <= tot + 50) || !plek(q[3], q[4])) return false;
      gezien[q[0]] = 1; return true;
    }).map(function (q) { return { id: q[0], meter: Math.min(q[1], tot), naam: schoonNaam(q[2]) || 'Plek', lat: q[3], lon: q[4] }; }).sort(function (a, b) { return a.meter - b.meter; });
    var a = (Array.isArray(x.a) ? x.a : []).slice(0, MAX.afslagen).filter(function (q) { return Array.isArray(q) && q[0] >= 0 && q[0] <= tot + 50 && SOORTEN.indexOf(q[1]) >= 0; }).map(function (q) {
      if (q[1] === 'kijk') return q[3] > q[0] ? { opMeter: q[0], totMeter: q[3], soort: 'kijk', straat: '', pad: '' } : null;
      var s = String(q[2] == null ? '' : q[2]), pad = s.charAt(0) === '\u0001';
      return { opMeter: q[0], soort: q[1], straat: pad ? '' : schoonNaam(s), pad: pad ? schoonNaam(s.slice(1)) : '' };
    }).filter(Boolean).sort(function (q, w) { return q.opMeter - w.opMeter; });
    return { naam: schoonNaam(x.naam) || 'Mijn route', vervoer: x.vervoer, lijn: lijn, cum: cum, km: tot / 1000, plekken: p, afslagen: a };
  }

  // ---- delen. Alles staat achter het hekje: dat gaat nooit naar een server.
  function b64(t) { var u = unescape(encodeURIComponent(t)); return (typeof btoa === 'function' ? btoa(u) : Buffer.from(u, 'latin1').toString('base64')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function onb64(t) { var s = t.replace(/-/g, '+').replace(/_/g, '/'); try { return decodeURIComponent(escape(typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('latin1'))); } catch (e) { return null; } }
  // Voor de QR-code een lichtere vorm: de lijn iets grover en zonder straatnamen, anders worden de blokjes te klein om te scannen.
  function licht(route) {
    var r = schoonRoute(route), k = krimp(r.lijn, r.cum, [].concat(r.plekken.map(function (p) { return p.meter; }), r.afslagen.map(function (a) { return a.opMeter; }), r.afslagen.map(function (a) { return a.totMeter || 0; })), 12);
    return { naam: route.naam, vervoer: route.vervoer, l: pak(k.lijn), p: r.plekken.map(function (p) { return [p.id, k.naar(p.meter), p.naam]; }), a: r.afslagen.map(function (a) { return a.totMeter ? [k.naar(a.opMeter), a.soort, '', k.naar(a.totMeter)] : [k.naar(a.opMeter), a.soort, '']; }) };
  }
  function link(basis, wat) {
    if (wat.code) return basis + '#route=' + wat.code;   // 678/635: een vaste route heeft een korte link met zijn nummer
    if (wat.slug) return basis + '#r=' + wat.slug;
    // Zo kort als het kan, dan past hij in een QR-code: een plek uit de gids is alleen zijn nummer en zijn meter; alleen een punt
    // dat je zelf koos draagt een naam. Een afslag is meter, soort (een cijfer) en straat.
    var r = wat.route, los = function (t) { return String(t).replace(/[,;]/g, ' '); };
    return basis + '#rit=' + b64([1, schoonNaam(r.naam), VERVOER.indexOf(r.vervoer), r.p.map(function (p) { return [p[0], p[1]].concat(EIGEN_RE.test(p[0]) ? [los(p[2])] : []).join(','); }).join(';'),
      r.a.map(function (a) { return [a[0], SOORTEN.indexOf(a[1])].concat(a[3] != null ? [a[3]] : a[2] ? [los(a[2])] : []).join(','); }).join(';'), r.l].join('\n'));
  }
  // -> { code } | { slug } | { route } | { stuk: true } (een link die niet klopt) | null (geen deellink)
  function leesLink(hash) {
    var h = String(hash || ''), m = /^#r=([a-z0-9-]{1,80})$/.exec(h);
    if (m) return { slug: m[1] };
    if (/^#route=/.test(h)) { m = /^#route=([A-Za-z0-9]{1,8})$/.exec(h); return m ? { code: m[1].toUpperCase() } : { stuk: true }; }
    m = /^#rit=(.*)$/.exec(h);
    if (!m) return null;
    if (m[1].length > MAX.link || !/^[\w-]+$/.test(m[1])) return { stuk: true };
    var x = String(onb64(m[1]) || '').split('\n'), lijn = x.length === 6 && x[0] === '1' ? pakUit(x[5]) : null;
    if (!lijn || lijn.length < 2 || lijn.length > MAX.punten) return { stuk: true };
    var cum = K.cumulatief(lijn), stukken = function (t) { return t ? t.split(';').slice(0, MAX.afslagen).map(function (q) { return q.split(','); }) : []; };
    var r = { v: 1, naam: schoonNaam(x[1]) || 'Mijn route', vervoer: VERVOER[x[2]], l: x[5],
      p: stukken(x[3]).map(function (q) { var o = opMeter(lijn, cum, Number(q[1]) || 0); return [q[0], Number(q[1]), q[2] || '', o.lat, o.lon]; }),
      a: stukken(x[4]).map(function (q) { var soort = SOORTEN[q[1]]; return soort === 'kijk' ? [Number(q[0]), soort, '', Number(q[2])] : [Number(q[0]), soort, q[2] || '']; }) };
    return r && schoonRoute(r) ? { route: r } : { stuk: true };
  }

  // ---- GPX
  function xml(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function onXml(t) { return t.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(Number(n)); }).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); }
  function gpx(naam, lijn, plekken) {
    return '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Luisterroute" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>' + xml(naam) + '</name></metadata>\n'
      + (plekken || []).map(function (p) { return '<wpt lat="' + p.lat + '" lon="' + p.lon + '"><name>' + xml(p.naam) + '</name></wpt>\n'; }).join('')
      + '<trk><name>' + xml(naam) + '</name><trkseg>\n' + lijn.map(function (p) { return '<trkpt lat="' + p.lat.toFixed(6) + '" lon="' + p.lon.toFixed(6) + '"/>'; }).join('\n') + '\n</trkseg></trk>\n</gpx>\n';
  }
  // -> { naam, lijn, cum, dunner: true als er punten weg zijn } of { fout: zin }
  var GPX_FOUT = { groot: 'Dit bestand is te groot. Kies een kleiner bestand.', leeg: 'In dit bestand vind ik geen route. Kies een GPX-bestand.', ver: 'Deze route is langer dan ' + MAX.km + ' kilometer. Dat kan hier niet.', kort: 'Deze route is te kort.' };
  function leesGpx(tekst, bestand) {
    var t = String(tekst || '');
    if (t.length > MAX.gpx) return { fout: GPX_FOUT.groot };
    if (!/<gpx[\s>]/i.test(t)) return { fout: GPX_FOUT.leeg };
    var punten = [], re = /<(trkpt|rtept)\b([^>]*)>/gi, m, soort = /<trkpt\b/i.test(t) ? 'trkpt' : 'rtept';
    while ((m = re.exec(t))) {
      if (m[1].toLowerCase() !== soort) continue;
      var la = /\blat\s*=\s*["']([-\d.eE]+)["']/.exec(m[2]), lo = /\blon\s*=\s*["']([-\d.eE]+)["']/.exec(m[2]), p = la && lo ? { lat: Number(la[1]), lon: Number(lo[1]) } : null;
      if (!p || !plek(p.lat, p.lon)) continue;
      var v = punten[punten.length - 1];
      if (!v || v.lat !== p.lat || v.lon !== p.lon) punten.push(p);
    }
    if (punten.length < 2) return { fout: GPX_FOUT.leeg };
    var n = punten.length, tol = 3, uit = dunner(punten, tol);
    while (uit.length > MAX.punten) { tol *= 1.6; uit = dunner(punten, tol); }
    uit = uit.map(rond);
    var cum = K.cumulatief(uit), tot = cum[cum.length - 1];
    if (tot > MAX.km * 1000) return { fout: GPX_FOUT.ver };
    if (tot < 100) return { fout: GPX_FOUT.kort };
    var nm = /<(?:trk|rte)\b[^>]*>\s*(?:<(?!name|trkseg|rtept)[^>]*>[^<]*<\/[^>]*>\s*)*<name[^>]*>([\s\S]*?)<\/name>/i.exec(t) || /<name[^>]*>([\s\S]*?)<\/name>/i.exec(t.split(/<(?:wpt|trk|rte)\b/i)[0]);
    return { naam: schoonNaam(nm ? onXml(nm[1]) : '') || schoonNaam(String(bestand || '').replace(/\.gpx$/i, '')) || 'Mijn route', lijn: uit, cum: cum, dunner: tol > 3, punten: n };
  }
  function bestandsnaam(naam) { return (String(naam).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'route').slice(0, 60) + '.gpx'; }

  // ---- de rit: hoe hard je gemiddeld gaat, hoe ver je kwam en hoe laat je er bent
  // `m` = { meter, s, t, plek, lijn }. Een plek telt als je minstens tien meter verder bent en de telefoon het goed weet.
  function meet(m, q, nuMs) {
    m = m || { meter: 0, s: 0, lijn: [] };
    if (typeof q.nauwkeurig === 'number' && q.nauwkeurig > 50) return m;
    if (!m.plek) { m.plek = q; m.t = nuMs; m.lijn.push({ lat: q.lat, lon: q.lon }); return m; }
    var d = K.afstandM(m.plek, q), dt = (nuMs - m.t) / 1000;
    if (d < 10) { if (dt > 20) m.t = nuMs; return m; }   // stilstaan telt niet mee in je tempo
    if (dt <= 0 || d / dt > 70) { m.plek = q; m.t = nuMs; return m; }   // een sprong van de telefoon
    m.meter += d; m.s += dt; m.plek = q; m.t = nuMs;
    if (m.lijn.length < 20000) m.lijn.push({ lat: q.lat, lon: q.lon });
    return m;
  }
  function tempo(m, gewoon) { return m && m.s >= 60 && m.meter >= 100 ? m.meter / m.s : gewoon; }
  function klok(ms) { var d = new Date(ms); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function aankomst(restM, m, gewoon, nuMs) {
    var v = tempo(m, gewoon);
    if (!(restM > 50) || !(v > 0)) return '';
    return 'Nog ' + K.afstandTekst(restM).replace('op ', '') + ', rond ' + klok(nuMs + restM / v * 1000) + '.';
  }
  function kmu(ms) { return typeof ms === 'number' && ms >= 0 && ms < 70 ? Math.round(ms * 3.6) + ' km/u' : ''; }

  // ---- lijsten in de opslag: het nieuwste voorop, dezelfde een keer, en nooit meer dan het maximum
  function erbij(lijst, x, sleutel, max) { return [x].concat((lijst || []).filter(function (y) { return y[sleutel] !== x[sleutel]; })).slice(0, max); }
  function plekLink(basis, p) { return basis + '#pin=' + p.lat.toFixed(5) + ',' + p.lon.toFixed(5) + '&naam=' + encodeURIComponent(schoonNaam(p.naam)); }   // dezelfde vorm als de gewone trekkerroute
  function schoonRoutes(l) { return (Array.isArray(l) ? l : []).filter(function (x) { return x && typeof x.id === 'string' && (typeof x.code === 'string' ? /^[A-Z0-9]{2,5}$/.test(x.code) : !!schoonRoute(x)); }).slice(0, MAX.routes); }
  function schoonRitten(l) {
    return (Array.isArray(l) ? l : []).filter(function (x) { return x && x.t > 0 && x.m >= 0 && x.s >= 0 && typeof x.l === 'string' && (pakUit(x.l) || []).length > 1; })
      .map(function (x) { return { t: x.t, m: x.m, s: x.s, naam: schoonNaam(x.naam), voertuig: String(x.voertuig || ''), l: x.l, h: (Array.isArray(x.h) ? x.h : []).map(schoonNaam).filter(Boolean).slice(0, 40), k: x.k }; }).slice(0, MAX.ritten);
  }
  function schoonPlekken(l, max) { return (Array.isArray(l) ? l : []).filter(function (x) { return x && plek(x.lat, x.lon) && schoonNaam(x.naam); }).map(function (x) { return { naam: schoonNaam(x.naam), lat: x.lat, lon: x.lon }; }).slice(0, max || MAX.plekken); }
  // 678/621: je laatste plek. Hoogstens zeven dagen geldig; de klok komt van buiten.
  var PLEK_OUD_MS = 7 * 86400000;
  function laatstePlek(x, nuMs) {
    if (!x || !plek(x.lat, x.lon) || !(x.t > 0) || nuMs - x.t > PLEK_OUD_MS || x.t - nuMs > 60000) return null;
    return { lat: x.lat, lon: x.lon, t: x.t };
  }
  function wanneer(t, nuMs) {
    var a = new Date(t), b = new Date(nuMs), uur = a.getHours();
    var dagen = Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
    return (dagen <= 0 ? 'vandaag ' : dagen === 1 ? 'gisteren ' : dagen + ' dagen geleden, ') + uur + ' uur';
  }
  // 678/621: "#naar=<tekst>" achter het hekje: de tekst komt alleen in het zoekveld. Schoongemaakt en hoogstens 80 tekens.
  function leesNaar(hash) {
    var m = /^#naar=(.*)$/.exec(String(hash || ''));
    if (!m) return null;
    var t = m[1].slice(0, 600).replace(/\+/g, ' ');
    try { t = decodeURIComponent(t); } catch (e) { return ''; }
    return t.replace(/[\u0000-\u001f\u007f\u2028\u2029<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80).trim();
  }
  function maakRit(m, beginMs, nuMs, naam, voertuig, gehoord) {
    if (!m || m.meter < RIT_MIN_M || m.lijn.length < 2) return null;
    var l = dunner(m.lijn, 6); if (l.length > 1500) l = dunner(m.lijn, 25);
    return { t: beginMs, m: Math.round(m.meter), s: Math.round((nuMs - beginMs) / 1000), naam: schoonNaam(naam), voertuig: voertuig, l: pak(l), h: gehoord };
  }
  function duur(s) { var min = Math.max(1, Math.round(s / 60)); return min < 60 ? min + (min === 1 ? ' minuut' : ' minuten') : Math.floor(min / 60) + ' uur' + (min % 60 ? ' en ' + min % 60 + (min % 60 === 1 ? ' minuut' : ' minuten') : ''); }
  // Een rit die nog liep toen de pagina dichtging: vier uur lang kun je verder.
  function hervat(x, nuMs) {
    if (!x || !(x.t > 0) || nuMs - x.t > HERVAT_S * 1000 || nuMs < x.t - 60000 || !(x.voortgang >= 0)) return null;
    if (typeof x.code === 'string' ? !/^[A-Z0-9]{2,5}$/.test(x.code) : !schoonRoute(x.route)) return null;
    return { t: x.t, code: x.code, route: x.route, voortgang: x.voortgang, begin: x.begin > 0 ? x.begin : x.t, naam: schoonNaam(x.naam), gehad: (Array.isArray(x.gehad) ? x.gehad : []).filter(function (i) { return typeof i === 'string'; }), klok: x.klok, vragen: x.vragen, om: x.om === true && typeof x.code === 'string', wacht: x.wacht };   // wat er in `klok` staat kijkt klok.js na
  }
  // ---- 678/625: onthouden verhalen en het stuk van een vaste route dat je al deed. Alles blijft op dit toestel.
  var STER_RE = /^[\w-]{1,60}#\d{1,3}$/, STER_MAX = 200, SPRONG_M = 300, STUKKEN_MAX = 60;
  function schoonSterren(l) { return (Array.isArray(l) ? l : []).filter(function (k, i, a) { return typeof k === 'string' && STER_RE.test(k) && a.indexOf(k) === i; }).slice(0, STER_MAX); }
  function sterAanUit(l, k) { var s = schoonSterren(l); return s.indexOf(k) >= 0 ? s.filter(function (x) { return x !== k; }) : schoonSterren([k].concat(s)); }
  // stukken = [[van, tot]] in meters langs de route. Een sprong van meer dan 300 m telt niet als gelopen.
  function schoonStukken(l, tot) {
    var max = tot > 0 ? tot : MAX.km * 1000, uit = [];
    (Array.isArray(l) ? l : []).forEach(function (s) { if (Array.isArray(s) && s[0] >= 0 && s[1] > s[0] && s[0] < max) uit.push([Math.round(s[0]), Math.round(Math.min(max, s[1]))]); });
    uit.sort(function (a, b) { return a[0] - b[0]; });
    return uit.reduce(function (n, s) { var v = n[n.length - 1]; if (v && s[0] <= v[1] + 30) v[1] = Math.max(v[1], s[1]); else n.push(s); return n; }, []).slice(0, STUKKEN_MAX);
  }
  function stukErbij(l, van, tot) {
    if (!(van >= 0 && tot >= 0) || Math.abs(tot - van) > SPRONG_M || van === tot) return schoonStukken(l);
    return schoonStukken((l || []).concat([[Math.min(van, tot), Math.max(van, tot)]]));
  }
  function stukkenMeter(l) { return (l || []).reduce(function (n, s) { return n + s[1] - s[0]; }, 0); }
  var S = { leesNaar: leesNaar, laatstePlek: laatstePlek, wanneer: wanneer, PLEK_OUD_MS: PLEK_OUD_MS, pak: pak, pakUit: pakUit, dunner: dunner, krimp: krimp, maak: maak, schoonRoute: schoonRoute, link: link, licht: licht, leesLink: leesLink, gpx: gpx, leesGpx: leesGpx, bestandsnaam: bestandsnaam,
    meet: meet, tempo: tempo, aankomst: aankomst, kmu: kmu, klok: klok, erbij: erbij, schoonRoutes: schoonRoutes, schoonRitten: schoonRitten, schoonPlekken: schoonPlekken, plekLink: plekLink, maakRit: maakRit, duur: duur, hervat: hervat,
    schoonNaam: schoonNaam, schoonSterren: schoonSterren, sterAanUit: sterAanUit, schoonStukken: schoonStukken, stukErbij: stukErbij, stukkenMeter: stukkenMeter, STER_MAX: STER_MAX, MAX: MAX, GPX_FOUT: GPX_FOUT, VERVOER: VERVOER, SOORTEN: SOORTEN, RIT_MIN_M: RIT_MIN_M };
  if (typeof module === 'object' && module.exports) module.exports = S; else wortel.LRSpullen = S;
})(this);
