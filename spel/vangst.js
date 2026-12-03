// Stormhaven, de vangst (678/164, stap 2 van de economie). Pure functies, geen DOM, geen klok, geen toeval: vis komt in vaste tempo's binnen
// (per hengel en per boot), en een breukdeel wordt bewaard tot er een hele vis is. De vis gaat de voorraad van de economie in (economie.js),
// met leeftijd nul: daar begint het bederven.
// Klein begonnen: EEN vissoort (haring), twee hengels en EEN boot. De ring-vis (zeldzaam) en meer soorten komen later.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak(require('./economie.js'));
  else wortel.StormVangst = maak(wortel.StormEconomie);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';
  // per stuk: hoeveel haring per minuut, en wat het kost. Een bamboehengel heb je al; een volgende kost wel geld.
  var GEREI = {
    bamboe: { naam: 'Bamboehengel', soort: 'hengel', icoon: '🎣', kost: 40,  perMinuut: 3, uitleg: 'Een eenvoudige hengel: drie haring per minuut. De eerste heb je al.' },
    carbon: { naam: 'Carbonhengel', soort: 'hengel', icoon: '🎣', kost: 120, perMinuut: 6, uitleg: 'Een betere hengel: zes haring per minuut.' },
    roeiboot: { naam: 'Roeiboot',   soort: 'boot',   icoon: '🚣', kost: 300, perMinuut: 10, uitleg: 'Een roeiboot met netten: tien haring per minuut.' },
  };
  var MAX_HENGELS = 4, MAX_BOTEN = 3;   // zoveel plekken heeft de kade; meer komt met het visgebied (later)
  var GROEI = 1.35;                      // elk volgend exemplaar van hetzelfde gerei kost zoveel keer meer

  function nieuw() { return { gerei: { bamboe: 1, carbon: 0, roeiboot: 0 }, breuk: 0, gevangen: 0 }; }
  function aantalSoort(v, soort) { return Object.keys(GEREI).reduce(function (t, k) { return t + (GEREI[k].soort === soort ? v.gerei[k] : 0); }, 0); }
  function perMinuut(v) { return Object.keys(GEREI).reduce(function (t, k) { return t + GEREI[k].perMinuut * v.gerei[k]; }, 0); }
  function prijs(v, ding) { var g = GEREI[ding]; return Math.ceil(g.kost * Math.pow(GROEI, v.gerei[ding] - (ding === 'bamboe' ? 1 : 0))); }
  function magKopen(v, eco, ding) {
    var g = GEREI[ding]; if (!g) return 'onbekend';
    if (g.soort === 'hengel' && aantalSoort(v, 'hengel') >= MAX_HENGELS && !teVervangen(v, ding)) return 'de kade heeft geen plek meer voor een hengel';
    if (g.soort === 'boot' && aantalSoort(v, 'boot') >= MAX_BOTEN) return 'er is geen ligplaats meer vrij';
    if (eco.munten < prijs(v, ding)) return 'te weinig munten';
    return null;
  }
  // Een betere hengel op een volle kade vervangt de slechtste die je hebt (die gaat weg, zonder geld terug -- dat staat er vooraf bij)
  function teVervangen(v, ding) {
    var g = GEREI[ding]; if (g.soort !== 'hengel') return null;
    var slechtste = null;
    Object.keys(GEREI).forEach(function (k) { if (GEREI[k].soort === 'hengel' && v.gerei[k] > 0 && GEREI[k].perMinuut < g.perMinuut && (!slechtste || GEREI[k].perMinuut < GEREI[slechtste].perMinuut)) slechtste = k; });
    return slechtste;
  }
  function koop(v, eco, ding) {
    var r = magKopen(v, eco, ding); if (r) return { ok: false, reden: r };
    var p = prijs(v, ding), weg = null;
    if (GEREI[ding].soort === 'hengel' && aantalSoort(v, 'hengel') >= MAX_HENGELS) { weg = teVervangen(v, ding); v.gerei[weg]--; }
    E.betaal(eco, p); v.gerei[ding]++;
    eco.gebeurtenissen.push({ soort: 'gerei', ding: ding, prijs: p, vervangt: weg });
    return { ok: true, prijs: p, vervangt: weg };
  }
  // dt seconden vissen: hele vissen naar de voorraad, het breukdeel bewaard
  function stap(v, eco, dt) {
    v.breuk += perMinuut(v) * dt / 60;
    var n = Math.floor(v.breuk + 1e-9);
    if (n > 0) { v.breuk -= n; v.gevangen += n; E.voegToe(eco, 'haring', n); eco.gebeurtenissen.push({ soort: 'gevangen', goed: 'haring', n: n }); }
    return n;
  }
  return { GEREI: GEREI, MAX_HENGELS: MAX_HENGELS, MAX_BOTEN: MAX_BOTEN, teVervangen: teVervangen, nieuw: nieuw, perMinuut: perMinuut, prijs: prijs, magKopen: magKopen, koop: koop, stap: stap, aantalSoort: aantalSoort };
});
