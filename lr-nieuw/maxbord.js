// Luisterroute (proef), 678/627: het bord met de maximumsnelheid op het rijscherm, voor de auto EN de scooter. Rekent alleen: geen scherm, geen klok, geen netwerk.
//   scooter: hoe hard dit voertuig hier mag volgens de wet (de planner weet het): dat is zeker.
//   auto, en een weg waar het langzamer moet: de snelheid die in het wegennet staat (randen.v, uit de Wegkenmerkendatabase). Die kan verouderd zijn, en een
//   tijdelijk bord kent hij niet: daarom heet hij "ongeveer". Staat er niets in het net, dan is er geen bord. We raden nooit.
// Er klinkt nooit een waarschuwing.
(function (wortel) {
  'use strict';
  var KAN = [15, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130];   // andere getallen zijn een fout in de gegevens
  function opVak(T, net, e, soort) {
    var v = net.randen.v ? Number(net.randen.v[e]) : 0, s = T.maxSnelheid(net, e, soort), wet = s ? s.kmu : 0;
    if (KAN.indexOf(v) < 0) v = 0;
    if (wet && !(v && v < wet)) return { kmu: wet, zeker: true };
    return v ? { kmu: v, zeker: false } : { kmu: 0, zeker: false };
  }
  // Waar de grens verandert, langs de lijn: [{ opMeter, kmu, zeker }]; kmu 0 = dat weten we niet. delen = [{ randen: [{ e }], beginM, eindM }] zoals de benen van een rit;
  // zonder eindM tellen de meters van de wegvakken gewoon door.
  function grenzen(T, net, delen, soort) {
    var uit = [], einde = 0;
    (delen || []).forEach(function (d) {
      var tot = d.randen.reduce(function (m, x) { return m + net.randen.m[x.e]; }, 0), begin = d.beginM == null ? einde : d.beginM, f = d.eindM == null || !tot ? 1 : (d.eindM - begin) / tot, m = 0;
      d.randen.forEach(function (x) {
        var g = opVak(T, net, x.e, soort), vorig = uit[uit.length - 1];
        if (!vorig || vorig.kmu !== g.kmu || vorig.zeker !== g.zeker) uit.push({ opMeter: begin + m * f, kmu: g.kmu, zeker: g.zeker });
        m += net.randen.m[x.e];
      });
      einde = begin + m * f;
    });
    return uit;
  }
  // Wat er nu geldt, of null als we het niet weten.
  function bij(lijst, voortgang) { var uit = null; (lijst || []).forEach(function (g) { if (g.opMeter <= voortgang + 5) uit = g; }); return uit && uit.kmu ? uit : null; }
  // Te hard, alleen op het scherm: twee metingen achter elkaar meer dan 3 erboven, en alleen als we de grens zeker weten. n = hoe vaak achter elkaar.
  function teHard(n, kmu, grens) { return grens && grens.zeker && typeof kmu === 'number' && kmu > grens.kmu + 3 ? (n || 0) + 1 : 0; }
  var U = { opVak: opVak, grenzen: grenzen, bij: bij, teHard: teHard, HARD_NA: 2 };
  if (typeof module === 'object' && module.exports) module.exports = U; else wortel.LRMaxbord = U;
})(this);
