// De Havenkas (678/357): EEN potje havenmunten voor ALLE spellen van het spelportaal. Zo voegt de bundel echt iets toe:
// wat je in het ene spel haalt, helpt je in het andere.
//
// VERDIENEN gaat alleen door te spelen. Het saldo wordt AFGELEID uit de voortgang die elk spel al bewaart (sterren,
// gehaalde levels, gewonnen missies, bereikte havens) -- er is geen tweede teller die uit de pas kan lopen, en een munt
// kan nooit "kwijt" raken doordat een spel zijn eigen stand anders schrijft. Alleen het UITGEVEN staat in een eigen sleutel.
//
// UITGEVEN: een spel vraagt `neem(spel, n)` aan het begin van een level of wedstrijd en krijgt een startbonus. Hoogstens
// `MAX_PER_KEER` per keer, zodat een volle kas een level niet wegspeelt. Niets is te koop met echt geld, en het saldo kan
// nooit onder nul.
//
// Pure functies; de pagina geeft een lezer en schrijver van de opslag mee (standaard localStorage). Geen klok, geen toeval.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.Havenkas = maak();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var UIT = 'havenkas_uit';
  // Wie een spel opnieuw begint (portaal: "Nieuw spel") houdt wat hij al verdiende: het hoogste per spel staat hier. Opnieuw
  // dezelfde sterren halen levert daarom niets extra op -- pas wie verder komt dan eerst, verdient bij.
  var HOOGSTE = 'havenkas_hoogste';
  var MAX_PER_KEER = 5;
  // Hoe je verdient, per spel. `soort`: sterren = een object {id: aantal sterren}; levels = een lijst gehaalde nummers;
  // getal = een enkel getal in de sleutel; havens = havenbaas_stand.haven.
  var BRONNEN = [
    { spel: 'stormhaven', sleutel: 'stormhaven_voortgang', soort: 'sterren', per: 1, uitleg: 'een munt per ster in Stormhaven' },
    { spel: 'vissers', sleutel: 'vissen_voortgang', soort: 'sterren', per: 1, uitleg: 'een munt per ster bij de Vissers' },
    { spel: 'havenschat', sleutel: 'drie_voortgang', soort: 'sterren', per: 1, uitleg: 'een munt per ster in Havenschat' },
    { spel: 'stormhaven-haven', sleutel: 'stormhaven_haven_gehaald', soort: 'levels', per: 2, uitleg: 'twee munten per havenlevel' },
    { spel: 'havenoorlog', sleutel: 'oorlog-missie', soort: 'getal', per: 3, uitleg: 'drie munten per gewonnen missie' },
    { spel: 'havenbaas', sleutel: 'havenbaas_stand', soort: 'havens', per: 4, uitleg: 'vier munten per nieuwe haven' },
  ];
  // Wat een munt waard is in een spel (startbonus). Een spel dat hier niet staat, kan niets nemen.
  var WAARDE = {
    stormhaven: { per: 20, eenheid: 'munten' },
    vissers: { per: 20, eenheid: 'munten' },
    havenoorlog: { per: 100, eenheid: 'munten' },
  };

  function json(t) { try { return JSON.parse(t || 'null'); } catch (e) { return null; } }
  function heel(n) { return typeof n === 'number' && isFinite(n) && n > 0 ? Math.floor(n) : 0; }

  function punten(b, lees) {
    var ruw = lees(b.sleutel);
    if (b.soort === 'getal') return heel(parseInt(ruw, 10));
    var v = json(ruw);
    if (b.soort === 'levels') {
      if (!Array.isArray(v)) return 0;
      var gezien = {}; v.forEach(function (n) { if (Number.isInteger(n) && n > 0) gezien[n] = 1; });
      return Object.keys(gezien).length;
    }
    if (b.soort === 'havens') return v && typeof v === 'object' ? heel(v.haven) : 0;
    if (!v || typeof v !== 'object' || Array.isArray(v)) return 0;
    var t = 0; Object.keys(v).forEach(function (id) { t += Math.min(3, heel(v[id])); });
    return t;
  }

  function standaardLees(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function standaardSchrijf(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* zonder opslag geen kas */ } }

  // Per bron wat je verdiende, voor het scherm van het portaal.
  function hoogste(lees) { var v = json(lees(HOOGSTE)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  function overzicht(lees) {
    lees = lees || standaardLees;
    var h = hoogste(lees);
    return BRONNEN.map(function (b) {
      var p = punten(b, lees);
      return { spel: b.spel, uitleg: b.uitleg, punten: p, munten: Math.max(p * b.per, heel(h[b.spel])) };
    });
  }
  // Leg vast wat een spel tot nu toe opleverde, voordat zijn voortgang gewist wordt. Zonder spel: alle spellen.
  function bevries(spel, lees, schrijf) {
    lees = lees || standaardLees; schrijf = schrijf || standaardSchrijf;
    var h = hoogste(lees);
    overzicht(lees).forEach(function (r) { if (!spel || r.spel === spel) h[r.spel] = r.munten; });
    schrijf(HOOGSTE, JSON.stringify(h));
  }
  function verdiend(lees) { return overzicht(lees).reduce(function (t, r) { return t + r.munten; }, 0); }
  function uitgegeven(lees) { return heel(parseInt((lees || standaardLees)(UIT), 10)); }
  function saldo(lees) { return Math.max(0, verdiend(lees) - uitgegeven(lees)); }

  // Hoeveel munten een spel NU zou kunnen nemen (0 als het spel niets kan nemen).
  function kanNemen(spel, lees) { return WAARDE[spel] ? Math.min(MAX_PER_KEER, saldo(lees)) : 0; }

  // Neem n munten voor een startbonus. Geeft { munten, bonus, eenheid } terug: hoeveel er echt af gingen, en wat het
  // spel erbij geeft. Nooit meer dan het saldo, nooit meer dan MAX_PER_KEER.
  function neem(spel, n, lees, schrijf) {
    lees = lees || standaardLees; schrijf = schrijf || standaardSchrijf;
    var w = WAARDE[spel];
    var m = w ? Math.max(0, Math.min(heel(n), kanNemen(spel, lees))) : 0;
    if (m) schrijf(UIT, String(uitgegeven(lees) + m));
    return { munten: m, bonus: w ? m * w.per : 0, eenheid: w ? w.eenheid : '' };
  }

  return { UIT: UIT, HOOGSTE: HOOGSTE, bevries: bevries, MAX_PER_KEER: MAX_PER_KEER, BRONNEN: BRONNEN, WAARDE: WAARDE, punten: punten, overzicht: overzicht,
    verdiend: verdiend, uitgegeven: uitgegeven, saldo: saldo, kanNemen: kanNemen, neem: neem };
});
