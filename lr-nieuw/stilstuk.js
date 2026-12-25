// Luisterroute (proef): stille stukken op een VASTE route (678/637). Rekent alleen: geen scherm, geen klok, geen opslag, geen toeval.
//   Tussen twee verhalen van een vaste route is het soms een uur stil, terwijl er verhalen van andere routes langs dezelfde weg liggen. Dit bestand
//   kiest welke daarvan er in zo'n stil stuk klinken. De verhalen van de route zelf gaan altijd voor, en houden hun plek en hun volgorde.
//   Verder: past een verhaal nog voor het volgende, en ben je er al ruim voorbij?
(function (wortel) {
  'use strict';
  var K = wortel.LRKern || (typeof require === 'function' ? require('./kern.js') : null);
  var O = wortel.LROnderweg || (typeof require === 'function' ? require('./onderweg.js') : null);

  // Hoe ver zo'n plek hoogstens van de getekende lijn ligt: de afstand van "Vertel onderweg", maar nooit verder dan een plek naast je weg mag liggen
  // (LRKern.NAAST_MAX_M, dezelfde grens als bij "Van ... naar ..."). De veerpont staat er niet in: die heeft een eigen lijst.
  var LANGS_M = { lopen: 100, fiets: 150, auto: 150, boot: 150 };
  // Op de boot klinkt alleen wat vanaf het water klopt. Met de hand gekozen, door elk verhaal te lezen dat langs een vaarroute ligt (24 dec): dus niet
  // de gevels in een straat, een plein in Workum, of een hut waar je naartoe moet lopen. Een verhaal dat hier niet staat klinkt op het water niet.
  var VANAF_WATER = ['w1-syl2#1', 'w1-syl2#2', 'f3-slotmeer#2', 'ns-lemsterpoort#0', 'b1-kanaal2#1', 'ns-windmotor-molkwerum#0', 'f1-molkbocht#1', 'w1-skar#2', 'w4-halifax#1', 'ns-woudsend#0', 'ns-woudsend#1',
    'ns-prinses-margrietsluis#0', 'ns-oosthem#0', 'ns-tjerkwerd#0', 'ns-parrega#0',
    'ns-morra-gifsumak#0', 'ns-rijstervaart#0', 'ns-wolsumerketting#0', 'ns-vuurtoren-workum#0', 'ns-mauritiuskerk-ijlst#0', 'ns-ee-sloten#0'];
  var RUST_NA_S = 10, RUST_VOOR_S = 25;   // na een verhaal even stil; en klaar voordat een verhaal van de route zelf begint
  var ZELFDE_PLEK_M = 150, PER_PLEK = 2;  // hoogstens twee verhalen op dezelfde plek, net als overal

  // Hoe lang een verhaal ongeveer duurt, in tellen.
  function duurS(tekst) { return Math.max(4, String(tekst || '').length / 13 + 1); }
  function som(l) { return l.reduce(function (n, x) { return n + x; }, 0); }

  // De plek op de lijn tussen `van` en `tot` meter die het dichtst bij p ligt. null = de lijn komt daar niet.
  function bijStuk(lijn, cum, p, van, tot) {
    var kx = 111320 * Math.cos(p.lat * Math.PI / 180), ky = 110574, beste = null;
    for (var i = 0; i < lijn.length - 1; i++) {
      if (cum[i + 1] < van || cum[i] > tot) continue;
      var ax = (lijn[i].lon - p.lon) * kx, ay = (lijn[i].lat - p.lat) * ky, dx = (lijn[i + 1].lon - lijn[i].lon) * kx, dy = (lijn[i + 1].lat - lijn[i].lat) * ky, l2 = dx * dx + dy * dy, t = l2 > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
      var m = cum[i] + t * (cum[i + 1] - cum[i]);
      if (m < van || m > tot) continue;
      var d = Math.sqrt(Math.pow(ax + t * dx, 2) + Math.pow(ay + t * dy, 2));
      if (!beste || d < beste.afstand) beste = { meter: m, afstand: d };
    }
    return beste;
  }

  // De stille stukken: [[van, tot]] in meters, van het eind van een verhaal tot het begin van het volgende. verhalen = [{ meter, duurS }] op volgorde.
  function gaten(verhalen, totaalM, ms) {
    var uit = [], van = 0;
    verhalen.forEach(function (x) { if (x.meter > van) uit.push([van, x.meter]); van = Math.max(van, x.meter + x.duurS * ms); });
    if (totaalM > van) uit.push([van, totaalM]);
    return uit;
  }
  function langsteStilte(verhalen, totaalM, ms) { return gaten(verhalen, totaalM, ms).reduce(function (n, g) { return Math.max(n, (g[1] - g[0]) / ms / 60); }, 0); }

  /**
   * Welke verhalen van onderweg erbij? invoer = {
   *   lijn, cum, voertuig, ms (hoe hard je ongeveer gaat),
   *   eigen: [{ id, meter, lat, lon, verhalen: [{ k, tekst }] }]     de plekken van de route zelf, met wat je er deze keer echt hoort
   *   alleen: [k, ...]                                              alle verhalen van de route, ook wat deze keer niet klinkt
   *   kandidaten: [{ id, lat, lon, verhalen: [{ k, tekst }] }]       de andere plekken, met wat er mag klinken
   *   zelfde: [[k, k], ...] }                                        verhalen die hetzelfde vertellen
   * -> [{ id, meter, naastLijn, verhalen: [k] }] op volgorde. Alleen in een stuk dat stiller is dan O.STIL_MIN.
   */
  function kies(invoer) {
    var straal = LANGS_M[invoer.voertuig], ms = invoer.ms, uit = [], gehad = {}, grens = O.STIL_MIN[invoer.voertuig];
    if (!straal || !(ms > 0) || !grens || invoer.lijn.length < 2) return uit;
    function noteer(k) { gehad[k] = 1; (invoer.zelfde || []).forEach(function (g) { if (g.indexOf(k) >= 0) g.forEach(function (q) { gehad[q] = 1; }); }); }
    (invoer.alleen || []).forEach(noteer);
    var eigen = invoer.eigen.filter(function (x) { return x.verhalen.length; }).map(function (x) {
      x.verhalen.forEach(function (v) { noteer(v.k); });
      return { meter: x.meter, lat: x.lat, lon: x.lon, n: x.verhalen.length, duurS: som(x.verhalen.map(function (v) { return duurS(v.tekst); })) };
    }).sort(function (a, b) { return a.meter - b.meter; });
    var klinkt = eigen.slice();   // alles wat er klinkt, voor "hoogstens twee per plek"
    function alHier(p) { return som(klinkt.filter(function (x) { return K.afstandM(x, p) <= ZELFDE_PLEK_M; }).map(function (x) { return x.n; })); }
    gaten(eigen, invoer.cum[invoer.cum.length - 1], ms).forEach(function (g) {
      if ((g[1] - g[0]) / ms / 60 < grens) return;
      var vrijVan = g[0] + RUST_NA_S * ms, tot = g[1] - RUST_VOOR_S * ms;
      invoer.kandidaten.map(function (p) { var b = bijStuk(invoer.lijn, invoer.cum, p, vrijVan, tot); return b && b.afstand <= straal ? { p: p, meter: b.meter, naastLijn: b.afstand } : null; })
        .filter(Boolean).sort(function (a, b) { return a.meter - b.meter || a.naastLijn - b.naastLijn; }).forEach(function (x) {
          if (x.meter < vrijVan) return;
          var plaats = PER_PLEK - alHier(x.p), eind = x.meter, ks = [];
          x.p.verhalen.forEach(function (v) {
            if (ks.length >= plaats || gehad[v.k] || (invoer.voertuig === 'boot' && VANAF_WATER.indexOf(v.k) < 0)) return;
            var e = eind + duurS(v.tekst) * ms;
            if (e > tot) return;
            ks.push(v.k); noteer(v.k); eind = e;
          });
          if (!ks.length) return;
          uit.push({ id: x.p.id, meter: x.meter, naastLijn: x.naastLijn, verhalen: ks });
          klinkt.push({ meter: x.meter, lat: x.p.lat, lon: x.p.lon, n: ks.length, duurS: (eind - x.meter) / ms });
          vrijVan = eind + RUST_NA_S * ms;
        });
    });
    return uit;
  }

  // ---- Onderweg. Mag een verhaal van onderweg NU beginnen? Alleen als het klaar is voor het volgende verhaal van de route zelf begint.
  function past(tekst, tempo, totEigenM, ms) { return !(totEigenM < (duurS(tekst) / (tempo || 1) + RUST_VOOR_S) * ms); }

  // Ben je een plek al ruim voorbij? 0 = nee, 1 = ja (dan zegt de gids eerst dat je er net was), 2 = te ver (dan vertelt hij het niet meer).
  // Gerekend in tijd, met een ondergrens in meters: twee tellen in de auto is te voet een halve minuut.
  var VOORBIJ = { s: 60, m: 150 }, KWIJT = { s: 300, m: 700 };
  function voorbij(meterVoorbij, ms) {
    var v = ms > 0 ? ms : 1;
    return meterVoorbij > Math.max(KWIJT.m, KWIJT.s * v) ? 2 : meterVoorbij > Math.max(VOORBIJ.m, VOORBIJ.s * v) ? 1 : 0;
  }

  // Vlak voor een afslag begint er geen verhaal: dan hoor je een woord en dan de afslag. `rustS` = over hoeveel tellen de volgende afslag gezegd wordt
  // (LRAfslag.rustS), `wachtS` = hoe lang dit verhaal al wacht. Nooit langer dan WACHT_MAX_S: in een dorp vol bochten zou het anders nooit komen.
  var BEGIN_RUST_S = 6, WACHT_MAX_S = 40;
  function beginNu(rustS, wachtS) { return !(rustS < BEGIN_RUST_S) || wachtS >= WACHT_MAX_S; }

  // Hoe ver nog, na het laatste verhaal: in minuten, afgerond zoals je het zegt. 0 = niet de moeite van zeggen (korter dan een kwartier).
  function nogMinuten(meter, ms) {
    var m = ms > 0 ? meter / ms / 60 : 0;
    return m < 15 ? 0 : m < 60 ? Math.round(m / 5) * 5 : Math.round(m / 15) * 15;
  }

  var api = { LANGS_M: LANGS_M, VANAF_WATER: VANAF_WATER, RUST_NA_S: RUST_NA_S, RUST_VOOR_S: RUST_VOOR_S, ZELFDE_PLEK_M: ZELFDE_PLEK_M, PER_PLEK: PER_PLEK, duurS: duurS, bijStuk: bijStuk, gaten: gaten, langsteStilte: langsteStilte, kies: kies, past: past,
    voorbij: voorbij, BEGIN_RUST_S: BEGIN_RUST_S, WACHT_MAX_S: WACHT_MAX_S, beginNu: beginNu, nogMinuten: nogMinuten };
  if (typeof module === 'object' && module.exports) module.exports = api; else wortel.LRStil = api;
})(this);
