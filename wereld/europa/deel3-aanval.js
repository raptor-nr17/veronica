// europa/deel3-aanval.js -- Deel 3: het Bewind valt in drie missies gecombineerd aan (alles op een afgesproken moment), met flanken.
// Gegevens voor de lagen in extra.js en leer.js; de motor blijft zoals hij is.
(function () {
  'use strict';
  const E = window.EUROPA_DELEN; if (!E) return;
  E.verrijk(3, function (missies) {
    const per = (naam, gebeurt) => { const m = missies.find((x) => x.naam === naam); if (!m) throw new Error('deel3-aanval: missie ' + naam + ' bestaat niet'); m.gebeurt = (m.gebeurt || []).concat(gebeurt); };
    // Waterloo: de brede linie in het midden, steun erachter, en twee flanken die tegelijk komen
    per('Waterloo', [{ t: 150, soort: 'gezamenlijk', uur: 45, kinds: [['soldaat', 6], ['tank', 2], ['mortier', 1]], kanten: [[20, 20], [20, -20]], wat: 'Ze verzamelen aan de kant',
      zeg: { wie: 'Tjits', tekst: 'Ze staan stil. Dat is geen goed teken, dat is een afspraak. Straks komen ze van twee kanten tegelijk.' } }]);
    // Antwerpen: de haven; een snelle groep van de kade, steun vanaf het water
    per('Antwerpen', [{ t: 200, soort: 'gezamenlijk', uur: 40, kinds: [['soldaat', 5], ['tank', 2], ['heli', 1]], wat: 'Alles tegelijk op komst',
      zeg: { wie: 'Jef Maes', tekst: 'In de haven weet je het aan de kranen: als alles stilvalt komt er iets groots.' } }]);
    // Namen: verzet in het eng; flanken door het dal
    per('Namen', [{ t: 170, soort: 'gezamenlijk', uur: 35, kinds: [['soldaat', 5], ['jeep', 2]], kanten: [[22, 14], [22, -14]], wat: 'Ze komen van twee kanten' }]);
  });
})();
