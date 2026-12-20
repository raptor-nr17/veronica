// europa/deel1-doelen.js -- de keuze "doelstijl" voor Deel 1 (Friesland): KLASSIEK (alle vijandelijke bases slopen, zoals het was) of
// AFWISSELEND (per missie een ander doel: burgers evacueren, een brug of plek houden, een haven veroveren, een konvooi begeleiden).
// In afwisselende stijl wint ook het slopen van de vijandelijke basis nog altijd; het nieuwe doel is een tweede, vaak snellere weg.
// De keuze staat in localStorage 'europa-stijl' en wordt op de startpagina (opmars.html) gevraagd.
(function () {
  'use strict';
  const E = window.EUROPA_DELEN; if (!E) return;
  const gol = (t, kinds, extra) => Object.assign({ t, soort: 'golf', kinds }, extra || {});
  // per missie van Deel 1 (op naam): wat verandert er in de afwisselende stijl
  E.ALT = {
    'Stavoren': { tekst: ' NIEUW DOEL: acht dorpelingen vluchten vanaf het Vrouwtje naar de kade; breng er zes naar de kade en houd ze daar een minuut veilig tot de boot komt.', extra: { soort: 'evacueer', wacht: 60 },
      gebeurt: [{ t: 4, soort: 'evacueer', n: 8, nodig: 6, van: [-20, 11], naar: [-6, -13], r: 5, wat: 'Dorpelingen vluchten', zeg: { wie: 'Tjits', tekst: 'Dorpelingen! Acht mensen lopen naar de kade. Het Bewind komt eraan: houd ze heel.' } }, gol(50, [['soldaat', 4]], { naar: [-6, -13] }), gol(110, [['soldaat', 4], ['jeep', 1]], { naar: [-6, -13] }), gol(170, [['soldaat', 3], ['raket', 1]], { naar: [-6, -13] })] },
    'Hindeloopen': { tekst: ' NIEUW DOEL: neem de drie havenkades en houd ze een minuut.', doel: 'terpen', terpS: 60, postNaam: 'Havenkades', postWin: 'Gewonnen! De havenkades zijn van jou.', kaartPosten: [[-14, -14], [2, 8], [22, -10]],
      gebeurt: [gol(90, [['soldaat', 3]]), gol(180, [['soldaat', 4], ['jeep', 1]])] },
    'Workum': { tekst: ' NIEUW DOEL: houd de brug over de vaart drie minuten tegen het Bewind.', extra: { soort: 'houd', punt: [17.5, 0], r: 8, s: 180, naam: 'De brug' },
      gebeurt: [gol(50, [['soldaat', 3]], { naar: [17.5, 0] }), gol(110, [['soldaat', 4], ['raket', 1]], { naar: [17.5, 0] }), gol(170, [['jeep', 2], ['soldaat', 3]], { naar: [17.5, 0] })] },
    'IJlst en het Sneekermeer': { tekst: ' NIEUW DOEL: neem de drie havenplaatsen rond het meer en houd ze een minuut.', doel: 'terpen', terpS: 60, postNaam: 'Havens', postWin: 'Gewonnen! De havens rond het meer zijn van jou.', kaartPosten: [[-8, 24], [22, 24], [8, -24]],
      gebeurt: [gol(100, [['soldaat', 3]]), gol(200, [['soldaat', 4], ['jeep', 1]])] },
    'Harlingen': { tekst: ' NIEUW DOEL: neem de drie havenkades van Harlingen en houd ze een minuut.', doel: 'terpen', terpS: 60, postNaam: 'Havenkades', postWin: 'Gewonnen! Harlingen is van jou.', kaartPosten: [[16, -12], [16, 12], [-34, -10]],
      gebeurt: [gol(90, [['soldaat', 3]]), gol(190, [['soldaat', 4], ['tank', 1]])] },
    'Dokkum': { tekst: ' NIEUW DOEL: breng minstens vijf van de acht burgers naar de veerboot in het noorden en houd ze daar een minuut veilig.', extra: { soort: 'evacueer', wacht: 60 },
      gebeurt: [{ t: 4, soort: 'evacueer', n: 8, nodig: 5, van: [0, 14], naar: [0, -26], r: 6, wat: 'Burgers vluchten', zeg: { wie: 'Bauke', tekst: 'De burgers van Dokkum moeten weg voor het donker. De veerboot ligt in het noorden. Loop mee.' } }, gol(50, [['soldaat', 4]], { naar: [0, -24] }), gol(110, [['soldaat', 4], ['jeep', 1]], { naar: [0, -24] }), gol(170, [['soldaat', 3], ['raket', 1]], { naar: [0, -24] })] },
    'Leeuwarden': { tekst: ' NIEUW DOEL: houd de Oldehove drie minuten.', extra: { soort: 'houd', punt: [-10, -12], r: 9, s: 180, naam: 'De Oldehove' },
      gebeurt: [gol(60, [['soldaat', 4]], { naar: [-10, -12] }), gol(130, [['soldaat', 4], ['raket', 2]], { naar: [-10, -12] }), gol(200, [['tank', 1], ['soldaat', 4]], { naar: [-10, -12] })] },
    'Kornwerderzand': { tekst: ' NIEUW DOEL: begeleid het voorraadkonvooi over de dijk; drie van de zes wagens moeten aankomen.', doel: 'konvooi', konvooi: { lading: 'voorraden', plaats: 'Kornwerderzand', n: 6, nodig: 3, start: 120, van: [58, 0], pad: [[40, 0], [20, 0], [0, 0], [-14, 0]] },
      gebeurt: [gol(100, [['jeep', 2]], { naar: [10, 0] }), gol(200, [['soldaat', 3]], { naar: [0, 0] })] }
  };
  E.stijl = function () { try { return localStorage.getItem('europa-stijl') === 'afwisselend' ? 'afwisselend' : 'klassiek'; } catch (e) { return 'klassiek'; } };
  // door laden.js aangeroepen wanneer de stijl 'afwisselend' is
  E.pasAlt = function (KAARTEN, EUROPA) {
    for (const m of EUROPA) {
      const a = E.ALT[m.naam]; if (!a || m.deel) continue;
      if (a.tekst) m.tekst += a.tekst;
      if (a.doel) m.doel = a.doel;
      if (a.terpS) m.terpS = a.terpS; if (a.postNaam) m.postNaam = a.postNaam; if (a.postWin) m.postWin = a.postWin;
      if (a.konvooi) { m.konvooi = a.konvooi; delete m.fortS; }
      if (a.kaartPosten && KAARTEN[m.kaart]) KAARTEN[m.kaart].posten = a.kaartPosten;
      if (a.extra) m.extra = a.extra;
      if (a.gebeurt) m.gebeurt = (m.gebeurt || []).concat(a.gebeurt);
    }
  };
})();
