// Stormhaven, de economie (678/163, stap 1 van de opdracht van 2 december). Pure functies, geen DOM, geen klok en geen toeval: de kern van
// het spel geeft de verstreken tijd door. Zo is elke stand na te rekenen en kan een proefspeler de balans keuren.
//
// Wat hier staat: munten, voorraad (per partij, met de leeftijd), prijzen en populariteit. Nog NIET: vangen (stap 2), toeristen en kraampjes
// (stap 3), het maken van T-shirts (stap 4) en de storm (stap 5) -- alleen de haak die de storm straks gebruikt (`schade`).
// Klein begonnen: EEN vissoort en EEN T-shirt.
//   - vis bederft snel en levert veel op: de waarde zakt met de leeftijd, en na `houdbaar` seconden is hij bedorven (weg, niets waard);
//   - een T-shirt bederft niet en levert minder op.
// Populariteit (10..100) maakt alles duurder of goedkoper, maar NOOIT nul: de bodem is POP_MIN (eigenaar: "nooit tot nul").
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.StormEconomie = maak();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var GOEDEREN = {
    haring: { naam: 'Haring', soort: 'vis', icoon: '🐟', prijs: 12, houdbaar: 180, versVanaf: 60,
      uitleg: 'Vers gevangen haring: veel waard, maar na drie minuten bedorven.' },
    // 678/166: de vissen van de kant en de jol (IJsselmeer). Elke stap op de route geeft een nieuwe vis die meer oplevert.
    baars: { naam: 'Baars', soort: 'vis', icoon: '🐟', prijs: 5, houdbaar: 180, versVanaf: 60, uitleg: 'Baars van de kade: de eerste vis.' },
    brasem: { naam: 'Brasem', soort: 'vis', icoon: '🐟', prijs: 7, houdbaar: 180, versVanaf: 60, uitleg: 'Brasem van het havenhoofd.' },
    paling: { naam: 'Paling', soort: 'vis', icoon: '🐍', prijs: 12, houdbaar: 240, versVanaf: 80, uitleg: 'Paling uit de rietkant: houdt het iets langer.' },
    snoekbaars: { naam: 'Snoekbaars', soort: 'vis', icoon: '🐟', prijs: 18, houdbaar: 180, versVanaf: 60, uitleg: 'Snoekbaars uit het diepe water, alleen als je ver genoeg werpt.' },
    spiering: { naam: 'Spiering', soort: 'vis', icoon: '🐟', prijs: 9, houdbaar: 150, versVanaf: 50, uitleg: 'Spiering van het open IJsselmeer: klein, maar de jol vangt er veel.' },
    // 678/167: de vissen van de uitgebouwde jol (Waddenzee en Noordzee). Tong bijt alleen in het donker: die vang je met de lamp.
    schol: { naam: 'Schol', soort: 'vis', icoon: '🐟', prijs: 14, houdbaar: 180, versVanaf: 60, uitleg: 'Schol uit de diepe geul van de Waddenzee.' },
    garnaal: { naam: 'Garnaal', soort: 'vis', icoon: '🦐', prijs: 8, houdbaar: 120, versVanaf: 40, uitleg: 'Garnalen van de wadplaat: snel bedorven zonder koeling.' },
    makreel: { naam: 'Makreel', soort: 'vis', icoon: '🐟', prijs: 16, houdbaar: 180, versVanaf: 60, uitleg: 'Makreel van de Noordzee-kust.' },
    zeebaars: { naam: 'Zeebaars', soort: 'vis', icoon: '🐟', prijs: 24, houdbaar: 180, versVanaf: 60, uitleg: 'Zeebaars uit de trog: de sonar vindt hem.' },
    tong: { naam: 'Tong', soort: 'vis', icoon: '🐟', prijs: 32, houdbaar: 180, versVanaf: 60, uitleg: 'Tong bijt alleen in het donker: met de lamp vis je erop.' },
    // 678/169: de vis van de grotere boten, en de legende
    bot: { naam: 'Bot', soort: 'vis', icoon: '🐟', prijs: 10, houdbaar: 180, versVanaf: 60, uitleg: 'Bot uit de wadgeulen.' },
    schar: { naam: 'Schar', soort: 'vis', icoon: '🐟', prijs: 12, houdbaar: 180, versVanaf: 60, uitleg: 'Schar van de kustbanken.' },
    wijting: { naam: 'Wijting', soort: 'vis', icoon: '🐟', prijs: 14, houdbaar: 180, versVanaf: 60, uitleg: 'Wijting van de buitengronden.' },
    tarbot: { naam: 'Tarbot', soort: 'vis', icoon: '🐟', prijs: 40, houdbaar: 180, versVanaf: 60, uitleg: 'Tarbot: de duurste platvis.' },
    kabeljauw: { naam: 'Kabeljauw', soort: 'vis', icoon: '🐟', prijs: 30, houdbaar: 180, versVanaf: 60, uitleg: 'Kabeljauw van de Doggersbank.' },
    schelvis: { naam: 'Schelvis', soort: 'vis', icoon: '🐟', prijs: 28, houdbaar: 180, versVanaf: 60, uitleg: 'Schelvis uit de diepe Noordzee.' },
    ringvis: { naam: 'Ringvis', soort: 'vis', icoon: '💍', prijs: 600, houdbaar: 900, versVanaf: 600, uitleg: 'Een vis met een ring in zijn buik, zoals in de sage van het Vrouwtje van Stavoren. Zeldzaam.' },
    // 678/175: wat de kibbelingtent en de rokerij maken (restaurants.js). `bereid` = niet van de boot, maar uit een zaak aan de haven.
    kibbeling: { naam: 'Kibbeling', soort: 'vis', bereid: true, icoon: '🍤', prijs: 11, houdbaar: 150, versVanaf: 60, uitleg: 'Warme kibbeling uit de kibbelingtent.' },
    gerooktePaling: { naam: 'Gerookte paling', soort: 'vis', bereid: true, icoon: '🔥', prijs: 22, houdbaar: 1200, versVanaf: 800, uitleg: 'Paling uit de rokerij: meer waard, en blijft lang goed.' },
    gerookteMakreel: { naam: 'Gerookte makreel', soort: 'vis', bereid: true, icoon: '🔥', prijs: 26, houdbaar: 1200, versVanaf: 800, uitleg: 'Makreel uit de rokerij: meer waard, en blijft lang goed.' },
    // 678/176: de gerechten van de andere vier zaken
    garnalenkroket: { naam: 'Garnalenkroket', soort: 'vis', bereid: true, icoon: '🦐', prijs: 14, houdbaar: 180, versVanaf: 60, uitleg: 'Garnalenkroketten uit het schelpdierenhuis.' },
    visschotel: { naam: 'Visschotel', soort: 'vis', bereid: true, icoon: '🍽️', prijs: 40, houdbaar: 150, versVanaf: 60, uitleg: 'Een visschotel uit het visrestaurant.' },
    hollandseNieuwe: { naam: 'Hollandse Nieuwe', soort: 'vis', bereid: true, icoon: '🐟', prijs: 22, houdbaar: 240, versVanaf: 80, uitleg: 'Hollandse Nieuwe van de haringkar.' },
    stavorenMenu: { naam: 'Stavoren-menu', soort: 'vis', bereid: true, icoon: '⭐', prijs: 120, houdbaar: 200, versVanaf: 80, uitleg: 'Kibbeling, gerookte vis en een visschotel op een bord.' },
    shirtVrouwtje: { naam: 'T-shirt Vrouwtje van Stavoren', soort: 'shirt', icoon: '👕', prijs: 5, houdbaar: Infinity,
      uitleg: 'Een T-shirt met het Vrouwtje van Stavoren erop. Bederft nooit, levert minder op.' },
  };
  var POP_MIN = 10, POP_MAX = 100, POP_START = 50;
  var POP_PER_VERKOOP = 0.5;      // een tevreden klant maakt de haven iets bekender
  var POP_TERUG_PER_S = 0.02;     // populariteit kruipt vanzelf terug naar het midden (na een storm komt het weer goed)

  function nieuw(munten) {
    var v = {}; Object.keys(GOEDEREN).forEach(function (g) { v[g] = []; });
    return { munten: munten == null ? 100 : munten, voorraad: v, populariteit: POP_START, verdiend: 0, verkocht: {}, bedorven: {}, gebeurtenissen: [] };
  }
  function klem(x, a, b) { return Math.max(a, Math.min(b, x)); }

  // Hoeveel een stuk waard is, nu: de basisprijs, keer de versheid (vis), keer de populariteit (0,6 bij 10 .. 1,5 bij 100). Hele munten.
  function versheid(goed, leeftijd) {
    var g = GOEDEREN[goed];
    if (g.houdbaar === Infinity) return 1;
    if (leeftijd >= g.houdbaar) return 0;
    if (leeftijd <= g.versVanaf) return 1;
    return 1 - 0.7 * (leeftijd - g.versVanaf) / (g.houdbaar - g.versVanaf);   // van vers (1) naar net-niet-bedorven (0,3)
  }
  function popFactor(s) { return 0.5 + s.populariteit / 100; }
  function prijs(s, goed, leeftijd) {
    var v = versheid(goed, leeftijd || 0); if (v <= 0) return 0;
    var b = (s.bonus && s.bonus[goed]) || 1;   // 678/176: een verbeterd gerecht is meer waard
    return Math.max(1, Math.round(GOEDEREN[goed].prijs * b * v * popFactor(s)));
  }
  function aantal(s, goed) { return (s.voorraad[goed] || []).reduce(function (t, p) { return t + p.n; }, 0); }

  // Voorraad erbij (een nieuwe partij, leeftijd nul)
  function voegToe(s, goed, n) {
    if (!GOEDEREN[goed] || !(n > 0)) return false;
    var lijst = s.voorraad[goed], laatste = lijst[lijst.length - 1];
    if (laatste && laatste.leeftijd === 0) laatste.n += n; else lijst.push({ n: n, leeftijd: 0 });
    return true;
  }
  // EEN stuk verkopen: altijd het oudste eerst (dan bederft er het minst). Geeft de opbrengst, of 0 als er niets is.
  function verkoopEen(s, goed) {
    var lijst = s.voorraad[goed]; if (!lijst || !lijst.length) return 0;
    var p = lijst[0], m = prijs(s, goed, p.leeftijd);
    p.n--; if (p.n <= 0) lijst.shift();
    s.munten += m; s.verdiend += m; s.verkocht[goed] = (s.verkocht[goed] || 0) + 1;
    s.populariteit = klem(s.populariteit + POP_PER_VERKOOP, POP_MIN, POP_MAX);
    s.gebeurtenissen.push({ soort: 'verkocht', goed: goed, munten: m });
    return m;
  }
  // 678/175: EEN stuk uit de voorraad halen zonder te verkopen (voor een zaak die er iets anders van maakt). Het oudste eerst. Geeft de
  // leeftijd van dat stuk, of -1 als er niets was.
  function neemEen(s, goed) {
    var lijst = s.voorraad[goed]; if (!lijst || !lijst.length) return -1;
    var p = lijst[0], oud = p.leeftijd; p.n--; if (p.n <= 0) lijst.shift();
    return oud;
  }
  function betaal(s, bedrag) {
    if (!(bedrag >= 0) || s.munten < bedrag) return false;
    s.munten -= bedrag; return true;
  }
  // De tijd: alles wordt ouder; bedorven vis verdwijnt (en telt als bedorven); populariteit kruipt naar het midden.
  function stap(s, dt) {
    Object.keys(s.voorraad).forEach(function (g) {
      var lijst = s.voorraad[g], h = GOEDEREN[g].houdbaar;
      var k = (s.koel && s.koel[g]) || 1;   // 678/167: gekoelde vis (het ruim van de jol) wordt trager oud
      lijst.forEach(function (p) { p.leeftijd += dt * k; });
      while (lijst.length && lijst[0].leeftijd >= h) {
        var weg = lijst.shift(); s.bedorven[g] = (s.bedorven[g] || 0) + weg.n;
        s.gebeurtenissen.push({ soort: 'bedorven', goed: g, n: weg.n });
      }
    });
    var doel = POP_START, d = POP_TERUG_PER_S * dt;
    if (s.populariteit < doel) s.populariteit = Math.min(doel, s.populariteit + d);
    else if (s.populariteit > doel) s.populariteit = Math.max(doel, s.populariteit - d * 0.25);   // boven het midden zakt hij trager
  }
  // De haak voor de storm (stap 5): schade verlaagt de populariteit, maar nooit onder de bodem. mate 0..1.
  function schade(s, mate) {
    var m = klem(mate || 0, 0, 1), voor = s.populariteit;
    s.populariteit = klem(s.populariteit - 40 * m, POP_MIN, POP_MAX);
    s.gebeurtenissen.push({ soort: 'schade', van: voor, naar: s.populariteit });
    return voor - s.populariteit;
  }

  return { GOEDEREN: GOEDEREN, POP_MIN: POP_MIN, POP_MAX: POP_MAX, POP_START: POP_START,
    nieuw: nieuw, versheid: versheid, prijs: prijs, aantal: aantal, voegToe: voegToe, verkoopEen: verkoopEen, neemEen: neemEen, betaal: betaal, stap: stap, schade: schade };
});
