// Stormhaven, de proefspeler voor de levels (678/177). Pure functies, geen DOM, geen klok, geen toeval. Wordt gebruikt door
// tools/stormhaven/vaste-levels.js (die de levels keurt) en door check_haven_levels.js. De pagina gebruikt alleen kiesHengel (Auto, 678/359).
//
// Twee spelers:
//   - de OPLETTER tikt met een reactietijd (een hengel tegelijk, de waardevolste beet eerst), schiet een vuurpijl, legt vast bij storm,
//     brengt oude vis naar de afslag en koopt een toren, een boei of een zaak als het mag en het past;
//   - de NIETSDOENER tikt niets en koopt niets: alleen de visser, de boten en de kraam werken vanzelf.
// Een level is goed als de opletter het haalt binnen MAX_S, en de nietsdoener het NIET haalt binnen TE_MAKKELIJK_S.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak(require('./economie.js'), require('./kant.js'), require('./toeristen.js'), require('./storm.js'), require('./rivalen.js'), require('./restaurants.js'), require('./recepten.js'));
  else wortel.StormProef = maak(wortel.StormEconomie, wortel.StormKant, wortel.StormToeristen, wortel.StormStorm, wortel.StormRivalen, wortel.StormRestaurants, wortel.StormRecepten);
})(typeof self !== 'undefined' ? self : this, function (E, K, T, S, R, Z, RC) {
  'use strict';
  var MAX_S = 720, TE_MAKKELIJK_S = 90, MIN_S = 60, DT = 0.25, REACTIE = 0.7;

  function kiesHengel(v, eco, w) {
    var mag = function (h) { return !(w && w.storm && K.PLEKKEN[h.plek].boot); };
    var waarde = function (h) { return K.perVangst(v, h.plek) * E.GOEDEREN[K.PLEKKEN[h.plek].vis].prijs / ((w.plek && w.plek[h.plek]) || 1); };
    var best = -1, bw = -1;
    v.hengels.forEach(function (h, i) { if (mag(h) && h.fase === 'beet' && waarde(h) > bw) { bw = waarde(h); best = i; } });
    if (best >= 0) return best;
    v.hengels.forEach(function (h, i) { if (mag(h) && h.fase === 'klaar') { var x = waarde(h) - K.wachtTijd(v, h) / 100; if (x > bw) { bw = x; best = i; } } });
    return best;
  }
  // Speel een level. o.actief: de opletter (anders de nietsdoener). Geeft { gehaald, tijd, teller }.
  function speel(level, o) {
    o = o || {};
    var sta = RC.beginStand(level), r = level.recept, wacht = 0, max = o.max || MAX_S, ver = level.doel.soort === 'verdediging';
    for (var s = 0; s < max; s += DT) {
      var w = RC.weer(level, sta);
      if (o.actief) {
        wacht += DT; if (wacht >= REACTIE) { var i = kiesHengel(sta.v, sta.eco, w); if (i >= 0) { K.tik(sta.v, sta.eco, i, w); wacht = 0; } }
        if (RC.mag(level, 'vuurpijl') && R.hier(sta.rs).length && !sta.rs.pijl) R.vuurpijl(sta.rs, sta.eco);
        if (sta.st.fase === 'waarschuwing') S.legVast(sta.st);
        if (!sta.rs.toren && sta.ids.indexOf(R.TOREN.vanaf) >= 0 && sta.eco.munten >= R.TOREN.prijs && (ver || r.rivaal !== 'geen')) R.bouwToren(sta.rs, sta.eco, sta.ids);
        if (!ver && r.rivaal !== 'geen') { var vak = R.RIVALEN[r.rivaal].vak; if (!R.boeiReden(sta.rs, sta.eco, vak, sta.ids)) R.legBoei(sta.rs, sta.eco, vak, sta.ids); }
        if (RC.mag(level, 'zaken')) Object.keys(Z.ZAKEN).forEach(function (z) { if (!Z.magKopen(sta.rz, sta.eco, z, sta.ids) && Z.ZAKEN[z].prijs <= sta.eco.munten / 2) Z.koop(sta.rz, sta.eco, z, sta.ids); });
        if (RC.mag(level, 'afslag') && level.doel.soort !== 'vangst') Object.keys(E.GOEDEREN).forEach(function (g) { var l = sta.eco.voorraad[g]; if (E.GOEDEREN[g].soort === 'vis' && g !== 'ringvis' && l.length && l[0].leeftijd > 0.55 * E.GOEDEREN[g].houdbaar) K.afslag(sta.eco, g); });
        if (sta.eco.munten > 20 && E.aantal(sta.eco, 'shirtVrouwtje') < 2) T.drukShirts(sta.eco, 3);
      }
      RC.stap(level, sta, DT); sta.eco.gebeurtenissen = [];
      if (RC.af(level, sta)) return { gehaald: true, tijd: s + DT, teller: sta.teller };
    }
    return { gehaald: false, tijd: null, teller: sta.teller };
  }
  // De keuring: onmogelijk (bestaat niet, of de opletter haalt het niet), te makkelijk (de nietsdoener haalt het), of goed, met de tijd.
  function keur(level) {
    if (level.onmogelijk) return { ok: false, reden: level.onmogelijk };
    var a = speel(level, { actief: true });
    if (!a.gehaald) return { ok: false, reden: 'onmogelijk: de opletter haalt het niet binnen ' + MAX_S + ' s (' + a.teller + ' van ' + level.doel.n + ')' };
    if (a.tijd < MIN_S) return { ok: false, reden: 'te makkelijk: binnen ' + MIN_S + ' s', tijd: a.tijd };
    var n = speel(level, { actief: false, max: TE_MAKKELIJK_S });
    if (n.gehaald) return { ok: false, reden: 'te makkelijk: ook zonder iets te doen' };
    return { ok: true, tijd: a.tijd };
  }
  return { MAX_S: MAX_S, MIN_S: MIN_S, TE_MAKKELIJK_S: TE_MAKKELIJK_S, speel: speel, keur: keur, kiesHengel: kiesHengel };   // 678/359: kiesHengel ook voor Auto op de pagina
});
