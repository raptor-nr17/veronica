// De Grote Haven (678/184): EEN spel waarin Havenbaas, de Vissers van Stavoren, Havenschat en Stormhaven samenkomen.
// De haven van Havenbaas is de kern (een opbouwspel dat doorloopt, zoals een mijn met schachten en een lift). De andere spellen
// zijn ONDERDELEN van die haven: elk opent bij een haven verder, en wat je daar haalt (sterren, levels) maakt de haven blijvend
// sterker. Pure functies: geen DOM, geen klok, geen toeval. De pagina geeft een lezer van de opslag mee.
//
// Eerlijk spelen (zelfde regels als Havenbaas): elke bonus staat vooraf op het scherm, met hoe je hem haalt; niets is te koop met
// echt geld; een bonus kan nooit omlaag (sterren blijven staan); en elk onderdeel is ook los te spelen zonder de grote haven.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.GroteHavenKern = maak();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // stat: wat het onderdeel sterker maakt (vangst, prijs, opslag, markt -- dezelfde namen als `extra` in havenbaas-kern.js).
  // opent: de haven (index in HavenbaasKern.HAVENS) waarbij het onderdeel opengaat. perPunt: bonus per ster of gehaald level.
  var ONDERDELEN = [
    { id: 'visgronden', naam: 'De visgronden', icoon: '🐟', spel: 'Vissers van Stavoren', pad: '../vissen/index.html',
      sleutel: 'vissen_voortgang', soort: 'sterren', max: 15 * 3, opent: 1, stat: 'vangst', perPunt: 0.01,
      uitleg: 'Bescherm je visgronden. Elke ster laat al je boten een procent meer vangen.' },
    { id: 'schatkamer', naam: 'De schatkamer', icoon: '💎', spel: 'Havenschat', pad: '../drie/index.html',
      sleutel: 'drie_voortgang', soort: 'sterren', max: 20 * 3, opent: 2, stat: 'prijs', perPunt: 0.0075,
      uitleg: 'Zoek de schatten van de haven. Elke ster maakt je vis driekwart procent meer waard.' },
    { id: 'stormdijk', naam: 'De stormdijk', icoon: '🌊', spel: 'Stormhaven', pad: '../spel/index.html',
      sleutel: 'stormhaven_voortgang', oud: 'stormhaven_gehaald', soort: 'sterren', max: 30 * 3, opent: 3, stat: 'opslag', perPunt: 0.01,
      uitleg: 'Houd de storm buiten de haven. Elke ster geeft je koelhuis een procent meer ruimte.' },
    { id: 'havenplein', naam: 'Het havenplein', icoon: '🏘️', spel: 'Stormhaven: de haven', pad: '../spel/haven-kaart.html',
      sleutel: 'stormhaven_haven_gehaald', soort: 'levels', max: 30, opent: 4, stat: 'markt', perPunt: 0.015,
      uitleg: 'Bouw het plein met kraampjes en zaken. Elk gehaald level laat de afslag anderhalve procent meer verkopen.' },
  ];
  var STATS = { vangst: 'vangst', prijs: 'visprijs', opslag: 'opslag', markt: 'verkoop' };
  var MAX_EXTRA = 1;   // nooit meer dan het dubbele, ook niet als er ooit levels bijkomen

  function json(tekst) { try { var v = JSON.parse(tekst || 'null'); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } }
  // Hoeveel punten een onderdeel heeft. lees(sleutel) geeft de ruwe tekst uit de opslag (of null).
  function punten(o, lees) {
    if (o.soort === 'levels') {
      var lijst = json(lees(o.sleutel)), gezien = {};
      if (!Array.isArray(lijst)) return 0;
      lijst.forEach(function (n) { if (Number.isInteger(n) && n > 0) gezien[n] = 1; });
      return Math.min(o.max, Object.keys(gezien).length);
    }
    var v = json(lees(o.sleutel)) || {}, ster = {};
    if (Array.isArray(v)) v = {};
    Object.keys(v).forEach(function (id) { var n = v[id]; if (typeof n === 'number' && isFinite(n) && n > 0) ster[id] = Math.min(3, Math.floor(n)); });
    if (o.oud) {   // het oude formaat van Stormhaven: een lijst gehaalde levels = een ster elk
      var oud = json(lees(o.oud));
      if (Array.isArray(oud)) oud.forEach(function (id) { if (typeof id === 'string' && !ster[id]) ster[id] = 1; });
    }
    var t = 0; Object.keys(ster).forEach(function (id) { t += ster[id]; });
    return Math.min(o.max, t);
  }
  function open(o, havenNr) { return typeof havenNr === 'number' && havenNr >= o.opent; }
  function bonus(o, p) { return Math.min(MAX_EXTRA, p * o.perPunt); }
  // De stand van alle onderdelen, voor het scherm. Een dicht onderdeel telt nog niet mee (zijn sterren blijven wel bewaard).
  function overzicht(havenNr, lees) {
    return ONDERDELEN.map(function (o) {
      var p = punten(o, lees), isOpen = open(o, havenNr);
      return { id: o.id, naam: o.naam, icoon: o.icoon, spel: o.spel, pad: o.pad, uitleg: o.uitleg, stat: o.stat, statNaam: STATS[o.stat],
        opent: o.opent, open: isOpen, punten: p, max: o.max, soort: o.soort, bonus: isOpen ? bonus(o, p) : 0, wachtend: isOpen ? 0 : bonus(o, p) };
    });
  }
  // De bonus voor de kern: { vangst, prijs, opslag, markt }, elk 0..MAX_EXTRA.
  function extra(havenNr, lees) {
    var e = { vangst: 0, prijs: 0, opslag: 0, markt: 0 };
    overzicht(havenNr, lees).forEach(function (r) { e[r.stat] = Math.min(MAX_EXTRA, e[r.stat] + r.bonus); });
    return e;
  }
  function procent(x) { return Math.round(x * 1000) / 10; }

  return { ONDERDELEN: ONDERDELEN, STATS: STATS, MAX_EXTRA: MAX_EXTRA, punten: punten, open: open, bonus: bonus,
    overzicht: overzicht, extra: extra, procent: procent };
});
