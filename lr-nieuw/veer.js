// 678/585: de veerpont Stavoren - Enkhuizen. Dit bestand rekent alleen: hoe ver je bent, welk verhaal nu past en aan welke kant iets
// ligt. Geen net, geen opslag, geen klok (de app geeft de tijd mee). Er wordt geen vaarlijn uitgerekend: alleen de afstand tot de twee
// steigers telt.
(function (root) {
  'use strict';
  // De steigers: bij de stations, uit het adressenregister (Stationsweg in Stavoren, Stationsplein in Enkhuizen). Op zo'n driehonderd meter.
  var KADES = { stavoren: { naam: 'Stavoren', lat: 52.8864, lon: 5.3614 }, enkhuizen: { naam: 'Enkhuizen', lat: 52.6998, lon: 5.2888 } };
  var MINUTEN = 80, WEG_M = 600, AAN_M = 800, VER_M = 6000;
  function anders(doel) { return doel === 'enkhuizen' ? 'stavoren' : 'enkhuizen'; }
  function goedDoel(doel) { return !!KADES[doel] && Object.prototype.hasOwnProperty.call(KADES, doel); }
  function meter(a, b) {
    var r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r;
    return Math.sqrt(x * x + y * y) * 6371000;
  }
  var LENGTE = meter(KADES.stavoren, KADES.enkhuizen);
  // Hoe ver ben je? deel = 0 (net weg) tot 1 (er). null = je bent niet op deze overtocht.
  function voortgang(plek, doel) {
    if (!plek || !goedDoel(doel)) return null;
    var af = meter(KADES[anders(doel)], plek), nog = meter(plek, KADES[doel]);
    if (!isFinite(af) || !isFinite(nog) || af + nog - LENGTE > VER_M) return null;
    return { deel: af / (af + nog), vanafM: af, nogM: nog };
  }
  // Zonder plek gaat de gids verder op de tijd.
  function opTijd(minutenOnderweg) { var d = Math.max(0, Math.min(1, minutenOnderweg / MINUTEN)); return { deel: d, vanafM: d * LENGTE, nogM: (1 - d) * LENGTE, geschat: true }; }
  function minutenNog(v) { return Math.max(5, Math.round((1 - v.deel) * MINUTEN / 5) * 5); }
  // Bij het losgooien en het aanleggen is het stil: dan heb je je ogen en oren zelf nodig.
  function rust(v) { return v.vanafM < WEG_M || v.nogM < AAN_M; }
  function bijna(v) { return v.nogM < AAN_M; }
  function past(waar, v, doel) {
    var q = doel === 'enkhuizen' ? v.deel : 1 - v.deel;   // 0 = Stavoren, 1 = Enkhuizen
    return waar === 'overal' ? true : waar === 'vertrek-stavoren' ? q < 0.35 : waar === 'midden' ? q > 0.25 && q < 0.75 : waar === 'bij-enkhuizen' ? q > 0.65 : false;
  }
  // Welk verhaal nu? Eerst wat je het minst vaak hoorde, dan wat bij dit stuk water hoort, liefst niet twee keer achter elkaar hetzelfde
  // soort, en verder in een vaste volgorde die per overtocht opschuift (geen toeval: herladen geeft dezelfde keuze).
  function kies(verhalen, v, doel, stand) {
    stand = stand || {}; var nu = stand.nu || [], keer = stand.keer || {}, n = verhalen.length, beurt = stand.beurt || 0;
    var l = verhalen.map(function (x, i) { return { x: x, i: (i * 11 + beurt * 7) % (n || 1), k: keer[x.id] || 0 }; })
      .filter(function (y) { return past(y.x.waar, v, doel) && nu.indexOf(y.x.id) < 0 && !(stand.weg && stand.weg[y.x.id]); });
    l.sort(function (a, b) { return a.k - b.k || (a.x.waar === 'overal') - (b.x.waar === 'overal') || (a.x.soort === stand.soort) - (b.x.soort === stand.soort) || a.i - b.i; });
    return l.length ? l[0].x : null;
  }
  // De kant staat in het verhaal zoals je hem ziet als je van Stavoren naar Enkhuizen vaart. Dit is de ENE plek die hem omdraait.
  function kant(k, doel) {
    if (k !== 'bakboord' && k !== 'stuurboord') return '';
    var om = doel === 'stavoren', bak = (k === 'bakboord') !== om;
    return bak ? 'Aan bakboord. Dat is links als je naar voren kijkt.' : 'Aan stuurboord. Dat is rechts als je naar voren kijkt.';
  }
  // Wat bewaard is keuren we: alleen gewone tellers.
  function schoonKeer(x, ids) { var u = {}; ids.forEach(function (id) { var n = x && typeof x === 'object' ? Math.floor(Number(x[id])) : 0; if (n > 0 && n < 10000) u[id] = n; }); return u; }
  var U = { KADES: KADES, MINUTEN: MINUTEN, WEG_M: WEG_M, AAN_M: AAN_M, LENGTE: LENGTE, goedDoel: goedDoel, anders: anders, meter: meter, voortgang: voortgang, opTijd: opTijd, minutenNog: minutenNog, rust: rust, bijna: bijna, past: past, kies: kies, kant: kant, schoonKeer: schoonKeer };
  if (typeof module !== 'undefined' && module.exports) module.exports = U; else root.LRVeer = U;
})(typeof window !== 'undefined' ? window : globalThis);
