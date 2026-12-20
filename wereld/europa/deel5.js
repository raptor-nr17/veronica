// europa/deel5.js -- Havenoorlog Europa, DEEL 5: FRANKRIJK EN ZUID-EUROPA (14 missies). Alleen gegevens; de motor rekent en tekent.
// Verhaal: na Kopenhagen wijst de signaalkaart naar het zuidwesten. Het ritme van "het peil" komt nu uit oude zendmasten op torens en
// kerken. Nieuwe stemmen: Camille Roux (journaliste, Lille), Pere Gaspard (monnik, Mont-Saint-Michel), Maelle Kerran (kaperskapitein,
// Saint-Malo), Ines Navarro (havenmeester, Barcelona), Luca Bianchi (stadsgids, Rome). Vier keuzes: D1 (Parijs), D2 (Bordeaux),
// D3 (Marseille), D4 (Rome). Alle feiten komen uit eigen kennis en zijn niet online nagekeken.
(function () {
  'use strict';
  const E = window.EUROPA_DELEN; if (!E) return;
  const FR = (o) => Object.assign({ leger: 'land', volk: 'fr' }, o), ES = (o) => Object.assign({ leger: 'land', volk: 'es' }, o), IT = (o) => Object.assign({ leger: 'land', volk: 'it' }, o);
  const rond = (v) => Math.round(v * 10) / 10;
  function boog(cx, cz, r, br, van, tot, gaten) {
    const uit = [], d = Math.max(3, Math.round(br * 0.9 / r * 57.3));
    for (let a = van; a <= tot + 0.001; a += d) {
      if ((gaten || []).some(([g1, g2]) => [a, a - 360, a + 360].some((h) => h >= g1 && h <= g2))) continue;   // A7 (678/482): 360 graden is 0 graden; zonder dit lag er water midden in een gat (Münster)
      const x = cx + r * Math.cos(a * Math.PI / 180), z = cz + r * Math.sin(a * Math.PI / 180);
      uit.push([rond(x - br / 2), rond(z - br / 2), rond(x + br / 2), rond(z + br / 2)]);
    }
    return uit;
  }
  function sloot(h, a, b, c, br, gaten) {
    const uit = []; let van = a;
    for (const [g1, g2] of (gaten || []).concat([[b, b]]).sort((p, q) => p[0] - q[0])) {
      if (g1 > van) uit.push(h ? [van, c - br / 2, g1, c + br / 2] : [c - br / 2, van, c + br / 2, g1]);
      van = Math.max(van, g2);
    }
    return uit;
  }
  const brugAt = (h, c, gaten) => gaten.map(([g1, g2]) => h ? [(g1 + g2) / 2, c] : [c, (g1 + g2) / 2]);
  const K = {};

  // 1 Lille: de Deule, een vestingster, de Beurs en het plein
  const L1 = [[-6, 4]];
  K['e-fr-lille'] = { naam: 'Rijsel', tekst: 'een kanaal door de stad, een grote vestingster in het noorden en een plein met een koopmansbeurs van baksteen', MX: 52, MZ: 30, bomen: 20,
    basis: [[-40, -10], [30, 10]],
    velden: [[-46, -22], [-34, -24], [-46, 6], [-30, 10], [-30, -8], [-22, 20], [-4, -22], [8, -16], [24, -22], [42, -12], [44, 22], [14, 22]],
    water: sloot(false, -30, 30, -14, 4, L1), brug: brugAt(false, -14, L1), wal: [[16, -6, 20, -2]], weg: [[-52, -12, 52, -11]], bos: [[-52, 24, -42, 30]],
    hoog: [[4, 4, 3, 'Beurs', 'toren'], [24, -6, 3, 'Vestingtoren', 'toren']] };

  // 2 Reims: de kathedraal, kalkkelders onder de grond (commando)
  K['e-fr-reims'] = { naam: 'Reims', tekst: 'een kathedraal van lichte steen met honderden beelden en kalkgangen onder de stad waar champagne rijpt', MX: 48, MZ: 30, bomen: 26,
    basis: [[-38, 10], [22, -10]],
    velden: [[-44, -14], [-44, 22], [-26, -22], [-10, 22], [6, 20], [30, 18], [38, -20], [10, -22]],
    steeg: [[-8, -4, 10, -2], [-8, 2, 10, 4]], wal: [[-4, 8, -1, 11]], weg: [[-48, 0, 48, 1.2]], bos: [[-48, 24, -38, 30], [38, 20, 46, 28]],
    hoog: [[6, 0, 4, 'Kathedraal', 'toren'], [-14, -8, 2.5, 'Kalkkelder', 'toren']] };

  // 3 Parijs: de Seine met drie bruggen, de Eiffeltoren, Notre-Dame op een eilandje
  const P3 = [[-30, -22], [-6, 6], [26, 36]];
  K['e-fr-parijs'] = { naam: 'Parijs', tekst: 'de Seine met drie bruggen, een ijzeren toren van driehonderd meter, een kathedraal op een eilandje en rechte lanen', MX: 60, MZ: 36, bomen: 20,
    basis: [[-46, -16], [40, 20], [-30, 24]],
    velden: [[-54, -30], [-38, -26], [-22, -24], [-6, -24], [10, -26], [28, -24], [46, -22], [-52, -8], [-14, -10], [44, -8], [-50, 28]],
    water: sloot(true, -60, 60, 4, 8, P3), brug: brugAt(true, 4, P3), dijk: [[-60, 8, 60, 9]], weg: [[-60, -14, 60, -12.8]], bos: [[-60, 30, -52, 36]],
    hoog: [[20, -14, 4, 'IJzeren Toren', 'toren'], [-2, 12, 3, 'Notre-Dame', 'toren']] };

  // 4 Orleans: de Loire, een brug, een stad die een maagd verdedigde
  const O4 = [[-6, 4]];
  K['e-fr-orleans'] = { naam: 'Orléans', tekst: 'de brede Loire met een enkele brug, een stadspoort en een kathedraal waar een boerenmeisje ooit de belegering brak', MX: 56, MZ: 30, bomen: 22,
    basis: [[-38, -12], [24, 14]],
    velden: [[-48, -24], [-34, -22], [-20, -20], [-6, -24], [8, -20], [26, -22], [44, -14], [-44, -4], [-26, -6], [40, 22]],
    water: sloot(true, -56, 56, 2, 8, O4), brug: brugAt(true, 2, O4), dijk: [[-56, -2, 56, -0.6]], weg: [[-56, -10, 56, -9]], bos: [[-56, 24, -46, 30]],
    hoog: [[-8, 14, 3, 'Kathedraal', 'toren'], [0, -8, 2.5, 'Standbeeld', 'toren']] };

  // 5 Saint-Malo: een ommuurde havenstad aan zee, enorm getij
  K['e-fr-saintmalo'] = { naam: 'Saint-Malo', tekst: 'een ommuurde havenstad aan zee met een van de grootste getijverschillen van Europa en forten op eilandjes voor de kust', MX: 60, MZ: 36, bomen: 16,
    basis: [[-40, -12], [30, 10]],
    velden: [[-52, -26], [-36, -26], [-20, -22], [-4, -24], [12, -22], [28, -20], [46, -22], [-50, 2], [-26, 4], [-10, 0], [44, 4]],
    water: [[-60, 22, 60, 36]], getij: [[-60, 18, 60, 22]], dijk: [[-60, 16, 60, 18]], wal: [[-14, 6, -10, 10], [10, 6, 14, 10]], weg: [[-60, -10, 60, -8.8]], bos: [[-60, -36, -52, -30]],
    hoog: [[-2, 8, 3, 'Stadsmuur', 'toren'], [18, 14, 2.5, 'Fort op het eiland', 'toren']] };

  // 6 Mont-Saint-Michel: een rots in de baai, een abdij bovenop, het getij komt snel
  K['e-fr-montsaintmichel'] = { naam: 'Mont-Saint-Michel', tekst: 'een rots in een baai met een abdij bovenop, een dam naar het vasteland en een zee die twee keer per dag komt en gaat', MX: 54, MZ: 34, bomen: 14,
    basis: [[-30, -8], [30, -12]],
    velden: [[-46, -20], [-40, 8], [-26, -24], [-14, 0], [0, -22], [18, -6], [14, -24], [40, 0], [44, -22]],
    water: [[-54, 18, 54, 34]], getij: [[-54, 14, 54, 18]], dijk: [[-54, 12, 54, 14]], wal: [[-4, 4, 4, 10]], weg: [[-54, -4, 54, -2.8]], bos: [[-54, -34, -44, -28]],
    hoog: [[0, 7, 4, 'Abdij', 'toren'], [-18, 8, 2.5, 'Dam', 'toren']] };

  // 7 Bordeaux: de Garonne, de kades met wijn, de steenbrug
  const B7 = [[-6, 2], [20, 28]];
  K['e-fr-bordeaux'] = { naam: 'Bordeaux', tekst: 'de brede Garonne met een brug van steen, brede kades vol wijnhandelaars en een plein met een beurs', MX: 56, MZ: 34, bomen: 24,
    basis: [[-40, -10], [14, 10]],
    velden: [[-52, -26], [-38, -24], [-24, -26], [-48, 4], [-34, 12], [-22, 22], [-48, 24], [-14, -12], [30, -22], [46, -10], [42, 20]],
    water: sloot(false, -34, 34, 0, 10, B7), brug: brugAt(false, 0, B7), dijk: [[-9, -34, -6, 34]], weg: [[-56, -1, -9, 0.2]], bos: [[44, -34, 54, -28]],
    hoog: [[-16, 8, 3, 'Beurs', 'toren'], [-12, -14, 2.5, 'Wijnkade', 'toren']] };

  // 8 Lyon: twee rivieren die samenvloeien, een heuvel met een basiliek, overdekte gangen
  const LA = [[-8, 0]], LB = [[10, 20]];
  K['e-fr-lyon'] = { naam: 'Lyon', tekst: 'twee rivieren die samenvloeien, een heuvel met een witte basiliek en overdekte gangen door de huizen van de oude stad', MX: 56, MZ: 34, bomen: 22,
    basis: [[-44, -14], [34, 8]],
    velden: [[-52, -26], [-38, -28], [-26, -24], [-52, 4], [-40, 12], [-30, 20], [-48, 26], [-36, 2], [-12, -18], [-4, 14], [44, -16]],
    water: sloot(false, -34, 34, -16, 4, LA).concat(sloot(false, -34, 34, 14, 4, LB)), brug: brugAt(false, -16, LA).concat(brugAt(false, 14, LB)), dijk: [[-56, 14, -42, 30]], steeg: [[-34, -6, -22, -4], [-34, 0, -22, 2]], weg: [[-56, -11, -20, -10]], bos: [[44, 24, 54, 32]],
    hoog: [[-44, 22, 4, 'Basiliek', 'toren'], [-4, 0, 2.5, 'Samenvloeiing', 'toren']] };

  // 9 Marseille: de oude haven, een witte kerk hoog op de heuvel, zeekant in het zuiden
  K['e-fr-marseille'] = { naam: 'Marseille', tekst: 'een kleine oude haven, een witte kerk hoog op een heuvel en een kustlijn met steile rotsbaaien', MX: 60, MZ: 36, bomen: 14,
    basis: [[-40, -10], [30, 10]],
    velden: [[-52, -26], [-36, -26], [-20, -24], [-4, -24], [12, -22], [28, -22], [46, -24], [-50, 4], [-26, 6], [-8, 0], [44, 0]],
    water: [[-60, 20, 60, 36], [-4, 8, 10, 20]], dijk: [[-52, -6, -30, 10]], weg: [[-60, -10, 60, -8.8]], bos: [[-60, -36, -50, -30]],
    hoog: [[-14, 8, 3.5, 'Witte Kerk', 'toren'], [20, 14, 2.5, 'Eilandfort', 'toren']] };

  // 10 Pyreneeen: een bergpas, het konvooi door de kloof
  K['e-es-pas'] = { naam: 'Pyreneeën', tekst: 'een smalle bergpas tussen rotsen, een dal met een beek en een oude weg die al duizend jaar dezelfde kant op loopt', MX: 56, MZ: 34, bomen: 40,
    basis: [[-46, 0], [48, 6]],
    velden: [[-36, -8], [-24, 8], [-14, -8], [-4, 8], [8, -8], [20, 8], [28, -8]],
    wal: [[-56, 14, 56, 34], [-56, -34, 56, -14]], weg: [[-56, -0.6, 56, 0.6]], bos: [[-50, 8, -38, 12], [26, -12, 38, -8]],
    hoog: [[0, -12, 3, 'Pashoogte', 'toren'], [-30, 12, 2.5, 'Kapel', 'toren']] };

  // 11 Barcelona: de haven, de onvoltooide kerk, een brede laan, een heuvel in het zuiden
  K['e-es-barcelona'] = { naam: 'Barcelona', tekst: 'een haven aan de zee, een kerk die al ruim honderd jaar wordt gebouwd, een brede laan en een heuvel met een burcht', MX: 60, MZ: 36, bomen: 18,
    basis: [[-40, 0], [34, 14]],
    velden: [[-52, -26], [-38, -26], [-22, -24], [-6, -26], [10, -24], [26, -24], [44, -22], [-50, 14], [-30, 18], [-12, 14], [46, 2]],
    water: [[-60, 24, 60, 36]], dijk: [[-60, 22, 60, 24]], wal: [[-52, -12, -40, -8]], weg: [[-60, -1, 60, 1]], bos: [[-60, -36, -50, -30]],
    hoog: [[0, -6, 4, 'Onvoltooide Kerk', 'toren'], [-32, -18, 3, 'Burcht', 'toren']] };

  // 12 Toledo: een stad op een rots, bijna omringd door een rivierlus
  K['e-es-toledo'] = { naam: 'Toledo', tekst: 'een stad op een rots, bijna helemaal omringd door een lus van de rivier, met een burcht bovenop en een brug aan elke kant', MX: 56, MZ: 34, bomen: 20,
    basis: [[40, -10], [-4, 2]],
    velden: [[46, 12], [28, -26], [28, 26], [48, -24], [40, -4], [16, -33], [16, 33], [44, 28], [36, 16], [50, -8]],
    water: boog(0, 0, 20, 5, 25, 335, [[170, 190]]), brug: [[-20, 0]], dijk: [[-6, -4, 6, 4]], steeg: [[-12, -4, 12, -2]], weg: [[30, -1, 56, 0.2]], bos: [[44, 24, 54, 32]],
    hoog: [[0, 0, 4, 'Burcht', 'toren'], [-22, 4, 2.5, 'Brug', 'toren']] };

  // 13 Rome: de Tiber, een brug met engelen, de Arena, de koepel van de kerk
  const R13 = [[-10, -2], [14, 22]];
  K['e-it-rome'] = { naam: 'Rome', tekst: 'een gele rivier met bruggen vol standbeelden, een ronde ruine van een arena, een koepelkerk en zeven heuvels', MX: 58, MZ: 34, bomen: 22,
    basis: [[-44, -14], [38, 14], [-34, 24]],
    velden: [[-52, -28], [-38, -26], [-22, -24], [-52, 6], [-42, 14], [-26, 10], [-12, -14], [-14, 24], [-8, 6], [26, -22], [44, -10]],
    water: sloot(false, -34, 34, 0, 6, R13), brug: brugAt(false, 0, R13), dijk: [[3, -34, 5, 34]], weg: [[-58, -9, -4, -8]], bos: [[44, 24, 56, 32]],
    hoog: [[-18, -2, 4, 'Arena', 'toren'], [14, 8, 3.5, 'Koepelkerk', 'toren']] };

  // 14 Venetie: een lagune, een groot kanaal, eilandjes en bruggen
  const V14 = [[-22, -14], [10, 20]];
  K['e-it-venetie'] = { naam: 'Venetië', tekst: 'een lagune met honderd eilandjes, een groot kanaal met een houten brug en pleinen die naar het water kijken', MX: 60, MZ: 36, bomen: 10,
    basis: [[-44, -14], [30, 12], [36, -18]],
    velden: [[-52, -28], [-38, -26], [-24, -24], [-8, -26], [8, -24], [24, -26], [-50, -6], [-30, -10], [-12, -12], [44, -26], [-20, 16]],
    water: sloot(true, -60, 60, 0, 5, V14).concat([[-60, 24, 60, 36]]), brug: brugAt(true, 0, V14), dijk: [[-60, 22, 60, 24]], weg: [[-60, -16, 60, -15]], bos: [],
    hoog: [[-4, 10, 4, 'Glokketoren', 'toren'], [16, -8, 3, 'Rialto-brug', 'toren']] };

  // ---------- de missies ----------
  const M = [];
  const baken = (k) => k.D1 === 'baken', vloot = (k) => k.D2 === 'vloot', vrij = (k) => k.D3 === 'vrij', gang = (k) => k.D4 === 'gangen';
  const EK = [['soldaat', 4], ['tank', 1]];
  const bijDe = (naam, o) => Object.assign({ naam, geld: 1400, moeilijk: 'makkelijk', silo: false }, o);

  M.push(bijDe('Rijsel', { kaart: 'e-fr-lille', vij: [FR({ geld: 350, moe: 'licht' })],
    start: [[0, 'toren', -30, -8], [0, 'toren', -30, -14]],
    echt: 'Rijsel (Lille) was eeuwenlang een grensstad. De Vieille Bourse (1652) is een koopmansbeurs van baksteen en steen met een binnenplaats vol boekenkramen; de citadel (rond 1670) is een vestingster die nog altijd bijna intact is.',
    tekst: 'Je bent in Frankrijk. Het Bewind heeft de brug over het kanaal en de vestingster bezet. Neem de brug, houd de baksteenstraten en sloop hun kamp. Camille Roux, journaliste, schrijft mee en kent de stad.',
    terug: () => 'Kopenhagen is vrij. De signaalkaart wijst naar het zuidwesten, naar Frankrijk, waar het ritme uit oude zendmasten op kerken komt.',
    stappen: [{ t: 8, wie: 'Camille', tekst: 'Camille Roux, journaliste. Ik schrijf over wat er gebeurt, maar nu ook mee. Rijsel kent geen rust: een stad die altijd een grens was.' },
      { t: 90, wie: 'Pim', tekst: 'Een vestingster. Zes punten, en op elke punt een bastion. Ik zeg: wie hier verdedigt, heeft het makkelijk. Wie aanvalt, niet.' },
      { t: 220, wie: 'Tjits', tekst: 'Het ritme komt van de Beurs. Het Bewind heeft een zender op het dak van een boekenmarkt gezet. Dat is geen toeval.' }],
    gebeurt: [
      { t: 90, soort: 'kolom', van: [-52, -10], kinds: [['soldaat', 3], ['raket', 1]], wat: 'Rijselse vrijwilligers' },
      { t: 150, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 240, soort: 'golf', kinds: EK, zeg: { wie: 'Camille', tekst: 'Over het kanaal! Ik schrijf mee: een groep met een tank. Zorg dat ik het niet verkeerd opschrijf.' } }],
    journaal: () => 'Rijsel heeft de Beurs terug. Op de binnenplaats staan de boekenkramen alweer open, en de eerste klant is een soldaat.' }));

  M.push(bijDe('Reims', { kaart: 'e-fr-reims', geld: 0, doel: 'commando', vij: [FR({ geld: 100, soort: 's', moe: 'licht' })],
    echt: 'De kathedraal van Reims (dertiende eeuw) was eeuwenlang de plaats waar Franse koningen werden gekroond. Onder de stad ligt een netwerk van kalkgangen, oude steengroeven waar nu champagne rijpt, tientallen meters diep en kilometers lang.',
    tekst: 'Geen basis, alleen je ploeg. Het Bewind heeft zich verscholen in de kalkgangen onder de kathedraal. Camille kent de ingang. Sloop hun hoofdkwartier tussen de pilaren, zonder de beelden van de kathedraal te raken.',
    terug: () => 'Rijsel is vrij. De volgende mast staat op een kathedraal waar koningen gekroond werden.',
    troep: [['sluip', 3], ['soldaat', 8], ['raket', 5], ['jeep', 2], ['mortier', 1]],
    start: [[1, 'toren', -10, -6], [1, 'toren', 8, -6], [1, 'toren', 20, -8]],
    stappen: [{ t: 8, wie: 'Camille', tekst: 'De kelders zijn koud en lopen kilometers. Wie ze kent, kan zonder licht lopen. Ik ken ze van een interview: hou je aan mijn voeten.' },
      { t: 90, wie: 'Pim', tekst: 'Flessen tot aan het plafond. Ik zeg: ze zijn kostbaarder dan het Bewind. Raak ze niet aan.' },
      { t: 200, wie: 'Tjits', tekst: 'De zender staat in de kalkgang, tussen de flessen. Het ritme klinkt hier als een hartslag.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-18, -12], [-18, 0]] },
      { t: 3, soort: 'patrouille', kinds: [['jeep', 1], ['soldaat', 2]], punten: [[16, -14], [16, -2]] },
      { t: 120, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 8, wat: 'Hinderlaag in de kelder!' },
      { t: 220, soort: 'golf', kinds: [['soldaat', 4]], naar: 'leger', zeg: { wie: 'Pim', tekst: 'Alarm! Een groep rent door de gang naar je toe.' } }],
    journaal: () => 'Reims is vrij. In de kelder rijpt de champagne weer rustig verder, alsof er niets is gebeurd.' }));

  M.push(bijDe('Parijs', { kaart: 'e-fr-parijs', geld: 1700, silo: true, vij: [FR({ geld: 450, silo: false, moe: 'licht', soort: 's' }), FR({ geld: 350, silo: false, moe: 'licht', soort: 's' })],
    start: [[0, 'toren', -38, -14], [0, 'toren', -38, -22]],
    echt: 'Parijs ligt aan de Seine, met op het Ile de la Cite de kathedraal Notre-Dame (begonnen in 1163). De IJzeren Toren (1889) is ongeveer driehonderd meter hoog en was ooit bedoeld als tijdelijk bouwwerk voor een wereldtentoonstelling.',
    tekst: 'De hoofdstad: de Seine met drie bruggen, twee kampen van het Bewind en een toren die ver over de stad kijkt. Camille wil de toren aan laten zetten als baken, maar dan ziet ook het Bewind je. Neem de bruggen, dan de kampen.',
    terug: () => 'Reims is vrij. De signaalmasten leiden nu in een rechte lijn naar de hoofdstad, naar de hoogste toren van het land.',
    keuze: { id: 'D1', vraag: 'Camille kan het licht van de IJzeren Toren als baken laten branden: hulp uit het zuiden vindt je dan, maar het Bewind ook. Zet je het baken aan, of blijft de stad donker?', opties: [
      { w: 'baken', label: 'Baken aan', gevolg: 'Het licht draait over de stad. Hulp uit het zuiden komt, en de vijand weet ook waar je bent.' },
      { w: 'donker', label: 'Blijf donker', gevolg: 'De stad blijft stil en onzichtbaar. Camille zegt dat het stilte is, geen afwezigheid.' }] },
    stappen: [{ t: 10, wie: 'Camille', tekst: 'Parijs. Ik ben hier geboren en toch is dit een stad die je steeds opnieuw ontdekt. Alles hier heeft een lijn: een laan, een rivier, een toren.' },
      { t: 110, wie: 'Pim', tekst: 'De toren is van ijzer en heeft nooit moeten blijven staan. Ik zeg: soms is tijdelijk gewoon het begin van alles.' },
      { t: 250, wie: 'Verheul', tekst: 'Een kennisgeving, uit een kamer waar ik niet meer woon. Het peil kent ook Parijs. Het bereikt alles wat naar beneden loopt.' },
      { t: 15, als: baken, wie: 'Camille', tekst: 'Het baken brandt. Het is het mooiste dat ik ooit heb gezien en ik hoop dat het niet het laatste is.' }],
    gebeurt: [
      { t: 15, als: baken, soort: 'kolom', van: [-56, -8], kinds: [['soldaat', 4], ['raket', 2], ['jeep', 1]], wat: 'Hulp uit het zuiden' },
      { t: 100, soort: 'golf', kinds: [['soldaat', 5], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Vanaf de laan! Ze komen in een rij, ik tel er negen.' } },
      { t: 170, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['jeep', 3]], van: [50, 26] },
      { t: 240, soort: 'rooftocht', kinds: [['jeep', 3]] },
      { t: 310, soort: 'hinderlaag', kinds: [['soldaat', 5], ['raket', 2]], afstand: 10 }],
    journaal: (k) => k.D1 === 'baken' ? 'De Parijse toren draait zijn licht over de stad. Camille schrijft dat het tien minuten lang de hele wereld was.' : 'Parijs blijft donker. Camille schrijft dat het nog nooit zo stil was, en dat ze het mooi vond.' }));

  M.push(bijDe('Orléans', { kaart: 'e-fr-orleans', doel: 'fort', fortS: 330, vij: [FR({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -30, -10], [0, 'toren', -30, -4]],
    echt: 'Orleans werd in 1429 door een jong boerenmeisje, Jeanne d\'Arc, bevrijd van een Engelse belegering; de stad vierde dat sindsdien elk jaar. De Loire is hier breed en loopt door een vlak land, en de oude brug is de enige directe weg.',
    tekst: 'Een enkele brug over de Loire en het Bewind vlak erachter. Houd de stad ruim vijf minuten, tot de hulp uit het zuiden er is. De dijk langs de rivier geeft dekking, en wie erop staat schiet verder.',
    terug: (k) => 'Parijs is vrij.' + (k.D1 === 'baken' ? ' Het baken brandde: hulp uit het zuiden is hier alvast onderweg.' : ' De stad bleef donker: je staat hier alleen.') + ' Naar de Loire.',
    stappen: [{ t: 8, wie: 'Camille', tekst: 'Orleans herdenkt elk jaar een meisje dat de stad redde. Het Bewind heeft dat niet gelezen, anders waren ze niet gekomen.' },
      { t: 110, wie: 'Tjits', tekst: 'Een mast op de kathedraal. Het ritme loopt over de Loire alsof het water een draad is.' },
      { t: 280, wie: 'Pim', tekst: 'Nog een halve minuut, dan is de hulp er. Hou de brug.' }],
    gebeurt: [
      { t: 70, soort: 'golf', kinds: [['soldaat', 4]], schaal: false, zeg: { wie: 'Pim', tekst: 'Eerste groep, over de brug. Laat ze niet door.' } },
      { t: 150, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 220, soort: 'golf', kinds: [['tank', 1], ['soldaat', 3]], schaal: false },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 8 }],
    journaal: () => 'Orleans houdt de brug. Een oude vrouw zegt dat ze dat in haar leven niet voor mogelijk hield, en nu ook weer wel.' }));

  M.push(bijDe('Saint-Malo', { kaart: 'e-fr-saintmalo', vij: [FR({ leger: 'marine', geld: 450, moe: 'licht', soort: 'svb' })],
    start: [[0, 'toren', -30, -10], [0, 'toren', -30, -2]],
    echt: 'Saint-Malo is een ommuurde havenstad aan het Kanaal. Het getijverschil is hier een van de grootste van Europa, tot ongeveer twaalf meter. Eeuwenlang voeren kapers (gemachtigde zeerovers) vanuit deze stad uit.',
    tekst: 'Een stad achter een stenen muur, met een zee die twee keer per dag veel hoger of lager staat. Maelle Kerran, kaperskapitein, kent het getij. Het Bewind heeft schepen voor de haven. Houd de muur, bouw torens aan het water.',
    terug: (k) => 'Orleans is vrij.' + (k.D1 === 'baken' ? ' Het baken van Parijs trok schepen naar het westen.' : ' Parijs bleef donker: de schepen van het Bewind zijn nog zoekende.') + ' Naar de kust.',
    stappen: [{ t: 8, wie: 'Maelle', tekst: 'Maelle Kerran, kaperskapitein. Ik heb de zee mijn hele leven. Het getij komt over een uur, en wie dan nog op het strand is, heeft geen schip meer.' },
      { t: 120, wie: 'Tjits', tekst: 'Er staat een mast op het fort in zee. Het ritme komt over het water. Dat betekent dat het Bewind ook per schip komt.' },
      { t: 240, wie: 'Maelle', tekst: 'Hoog water. Kijk naar de muur, en bid dat de poort dicht is.' }],
    gebeurt: [
      { t: 90, soort: 'kolom', van: [-56, -12], kinds: [['soldaat', 3], ['raket', 1]], wat: 'Maelles bemanning' },
      { t: 160, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 230, soort: 'golf', kinds: [['soldaat', 4], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Over de kade! Een groep met een tank erbij.' } },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 4]], afstand: 9 }],
    journaal: () => 'Saint-Malo houdt zijn muur. Maelle zegt dat een stad zonder kapers saai is, maar dat een stad met kapers pas echt leeft.' }));

  M.push(bijDe('Mont-Saint-Michel', { kaart: 'e-fr-montsaintmichel', doel: 'fort', fortS: 360, vij: [FR({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -22, -4], [0, 'toren', -22, -10]],
    echt: 'Mont-Saint-Michel is een rotseiland in een baai aan de Normandische kust, met een abdij die in de achtste eeuw is begonnen en tot ver in de middeleeuwen werd uitgebreid. Bij vloed staat het eiland in zee; het getij komt er snel en laag.',
    tekst: 'Een rots in een baai met een abdij erop, en een dijk naar het land. Pere Gaspard, monnik, kent de paden over het wad. Houd het eiland ruim zes minuten, tot de veerboot vol is. De rots geeft dekking en je schiet er verder.',
    terug: () => 'Saint-Malo houdt zijn muur. Verder langs de kust, naar een rots die door de zee wordt omarmd.',
    stappen: [{ t: 8, wie: 'Gaspard', tekst: 'Pere Gaspard. Ik leef op een rots waar de zee dagelijks komt. Als je wil weten wanneer iets belangrijk is, wacht dan op de vloed.' },
      { t: 130, wie: 'Tjits', tekst: 'Een mast in de toren van de abdij. Het ritme klinkt als een klok die niet wil stoppen.' },
      { t: 300, wie: 'Tjits', tekst: 'Nog dertig seconden, dan vertrekt de veerboot.' }],
    gebeurt: [
      { t: 70, soort: 'golf', kinds: [['soldaat', 4]], van: [-30, -22], schaal: false, zeg: { wie: 'Pim', tekst: 'Eerste groep, over het wad. Ze zijn klein en snel.' } },
      { t: 150, soort: 'kolom', van: [-52, -4], kinds: [['soldaat', 3], ['jeep', 1]], wat: 'Pelgrims komen te hulp' },
      { t: 230, soort: 'golf', kinds: [['tank', 1], ['soldaat', 3]], schaal: false },
      { t: 320, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 8 }],
    journaal: () => 'De rots houdt stand. Gaspard zegt dat de vloed dit jaar op tijd kwam, en dat dat het enige was waar hij zeker van was.' }));

  M.push(bijDe('Bordeaux', { kaart: 'e-fr-bordeaux', geld: 1500, vij: [FR({ leger: 'marine', geld: 450, moe: 'licht', soort: 'svb' })],
    start: [[0, 'toren', -30, -8], [0, 'toren', -30, 0]],
    echt: 'Bordeaux ligt aan de Garonne en is wereldberoemd om zijn wijn. De Pont de Pierre (1822) was jarenlang de enige brug over de rivier. De brede kades en het plein met de Beurs zijn uit de achttiende eeuw.',
    tekst: 'De brede Garonne, een brug van steen en kades vol wijnhandelaars. Het Bewind heeft schepen op de rivier. Je kunt de handelsvloot oproepen, maar dan ziet het Bewind ook waar jij vandaan komt. Hou de kade en neem hun werf.',
    terug: (k) => 'Mont-Saint-Michel hield stand.' + (k.D1 === 'baken' ? ' Het baken van Parijs hielp een vloot naar de Garonne.' : '') + ' Zuidwaarts naar de wijnrivier.',
    keuze: { id: 'D2', vraag: 'De wijnhandelaars van Bordeaux hebben een vloot van schepen. Roep je die op voor de strijd, of houd je ze stil in de haven?', opties: [
      { w: 'vloot', label: 'Roep de vloot op', gevolg: 'De handelsschepen varen mee. Het scheelt aan de kade, maar de wijn moet wachten.' },
      { w: 'stil', label: 'Houd ze in de haven', gevolg: 'De schepen blijven veilig. Een handelaar zegt dat geduld ook een soort wijn is.' }] },
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Een rivier met een eigen kleur, bruin als een kop thee. Ik zeg: je kunt hier niet drinken, maar je kunt er wel mee handelen.' },
      { t: 110, wie: 'Tjits', tekst: 'De mast staat op een wijnkasteel aan de overkant. Het ritme klinkt als een vat dat rolt.' },
      { t: 15, als: vloot, wie: 'Pim', tekst: 'De schepen komen aan, vol mannen met een glas in de ene hand en een riem in de andere. Ik zeg: het zijn de beste soort.' }],
    gebeurt: [
      { t: 15, als: vloot, soort: 'kolom', van: [-56, 4], kinds: [['soldaat', 4], ['raket', 1], ['jeep', 1]], wat: 'De wijnvloot komt aan' },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 200, soort: 'golf', kinds: [['soldaat', 4], ['tank', 1]], van: [48, 10], zeg: { wie: 'Pim', tekst: 'Over de brug! Een groep met een tank erbij.' } },
      { t: 290, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: (k) => k.D2 === 'vloot' ? 'Bordeaux roept zijn vloot. Een handelaar zegt dat de wijn dit jaar zout smaakt, maar dat het de moeite waard was.' : 'Bordeaux houdt de schepen thuis. Een handelaar zegt dat de wijn dit jaar een rustige is.' }));

  M.push(bijDe('Lyon', { kaart: 'e-fr-lyon', vij: [FR({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, -10], [0, 'toren', -34, -18]],
    echt: 'Lyon ligt waar de Rhone en de Saone samenvloeien. De oude stad heeft traboules: overdekte gangen die dwars door huizen en binnenplaatsen lopen en ooit de zijdeweverijen met elkaar verbonden. Op de heuvel staat een witte basiliek.',
    tekst: 'Twee rivieren en een heuvel met een basiliek. De traboules tussen de huizen zijn te smal voor voertuigen, maar prima voor soldaten. Het Bewind zit voorbij beide bruggen. Neem de bruggen, dan het kamp.',
    terug: (k) => 'Bordeaux is vrij.' + (k.D2 === 'vloot' ? ' De wijnvloot vaart mee naar Lyon.' : ' De schepen blijven in Bordeaux.') + ' Oostwaarts, langs de rivieren.',
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Twee rivieren die elkaar vinden, en een stad die het zo knap verbergt dat je haar pas ziet als je er middenin staat.' },
      { t: 110, wie: 'Tjits', tekst: 'Er staat een mast op de basiliek. Het ritme klinkt over beide rivieren, links en rechts, even sterk.' },
      { t: 220, wie: 'Verheul', tekst: 'Een kennisgeving. De zijde van Lyon was ooit de rijkdom van het land. Het peil weegt zwaarder dan zijde, Bosma.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-14, -26], [-14, -8]] },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 190, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de brug! Een groep met een tank erbij.' } },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Lyon is vrij. Een zijdeweefster zegt dat de gangen door de huizen nog nooit zo vol zijn geweest.' }));

  M.push(bijDe('Marseille', { kaart: 'e-fr-marseille', geld: 1500, vij: [FR({ leger: 'marine', geld: 450, moe: 'licht', soort: 'svb' })],
    start: [[0, 'toren', -30, -8], [0, 'toren', -30, 0]],
    echt: 'Marseille is de oudste stad van Frankrijk, rond 600 voor Christus gesticht door Griekse zeelui. De Vieux-Port is een smalle haven, de witte kerk Notre-Dame de la Garde kijkt vanaf een heuvel over de stad, en in de baai ligt het fort van Chateau d\'If.',
    tekst: 'Een haven in een baai met een witte kerk hoog erboven. Het Bewind heeft schepen in het bekken en houdt gevangenen op een eiland. Je kunt ze bevrijden of laten zitten. Hou de kade en neem hun werf.',
    terug: () => 'Lyon is vrij. De signaalmasten gaan naar de zee, naar een stad die altijd naar de overkant keek.',
    keuze: { id: 'D3', vraag: 'Op een eiland voor de haven zitten gevangenen van het Bewind. Bevrijd je ze nu, of laat je ze zitten tot de haven vrij is?', opties: [
      { w: 'vrij', label: 'Bevrijd ze nu', gevolg: 'Een reddingsploeg vaart uit. De gevangenen komen vrij en vechten mee, maar het kost tijd en een boot.' },
      { w: 'later', label: 'Laat ze nog even zitten', gevolg: 'De haven eerst, dan het eiland. De gevangenen wachten, en een stem uit de cel zegt dat het begrijpelijk is.' }] },
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Een stad met een zee die al drieduizend jaar hetzelfde doet: komen, gaan, handel brengen. Ik hou van deze plek.' },
      { t: 120, wie: 'Tjits', tekst: 'De mast staat op de witte kerk. Het ritme is hier helder: drie lang, een kort, en dan een lange stilte.' },
      { t: 15, als: vrij, wie: 'Pim', tekst: 'De gevangenen zijn vrij! Ze komen het water uit en zoeken een wapen. Ik zeg: geef ze een.' }],
    gebeurt: [
      { t: 25, als: vrij, soort: 'kolom', van: [-56, -2], kinds: [['soldaat', 4], ['sluip', 2]], wat: 'De gevangenen komen aan' },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 200, soort: 'golf', kinds: [['soldaat', 4], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Over de kade! Een groep met een tank erbij.' } },
      { t: 290, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: (k) => k.D3 === 'vrij' ? 'Marseille is vrij en de gevangenen ook. Een van hen zegt dat de zee nog nooit zo mooi was.' : 'Marseille is vrij, de gevangenen volgen. Een stem uit het eiland zegt dat het niet erg is om even te wachten.' }));

  M.push(bijDe('Pyreneeën', { kaart: 'e-es-pas', geld: 1000, doel: 'konvooi', vij: [ES({ geld: 250, moe: 'licht' })],
    echt: 'In de Pyreneeen ligt de bergpas van Roncesvalles, waar volgens het heldendicht in 778 de achterhoede van Karel de Grote in een hinderlaag werd verslagen. Roland blies zijn hoorn, maar de hulp kwam te laat. Door passen als deze reizen sinds eeuwen pelgrims naar het westen.',
    tekst: 'Een konvooi met brood en wol moet door de bergpas: drie van de zes wagens moeten aankomen. Het dal is smal en het Bewind houdt de hoogte. Houd de rotsen vrij en laat de wagens niet alleen.',
    terug: (k) => 'Marseille is vrij.' + (k.D3 === 'vrij' ? ' De bevrijde gevangenen lopen mee.' : ' De gevangenen volgen later.') + ' Het signaal gaat over de bergen heen.',
    konvooi: { lading: 'wol', plaats: 'de pas', n: 6, nodig: 3, start: 140, van: [-52, 0], pad: [[-30, 0], [-8, 0], [10, 0], [26, 0]] },
    start: [[1, 'toren', 36, 11], [1, 'toren', 38, -11], [0, 'soldaat', -30, -2], [0, 'raket', -31, 2], [0, 'soldaat', -10, 2.5], [0, 'raket', -11.5, 2.5], [0, 'jeep', 16, 2.5]],
    stappen: [{ t: 10, wie: 'Tjits', tekst: 'Het konvooi vertrekt over vijftig seconden. In de pas is er maar een weg, en het Bewind kent hem ook.' },
      { t: 90, wie: 'Pim', tekst: 'Mijn grootmoeder vertelde over een hoornblazer die te vroeg blies. Hier geloof ik het voor het eerst.' },
      { t: 210, wie: 'Marcel', tekst: 'Ik hoor een hoorn. Niet de mijne. Een oude, van een held die te laat werd gehoord. Hou het konvooi bij elkaar.' }],
    gebeurt: [
      { t: 60, soort: 'kolom', van: [-56, 8], kinds: [['soldaat', 3], ['jeep', 1]], wat: 'Pelgrims komen te hulp' },
      { t: 200, soort: 'golf', kinds: [['soldaat', 4], ['jeep', 1]], zeg: { wie: 'Tjits', tekst: 'Ze komen van de pashoogte, naar de wagens. Houd de kloof vrij.' } },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 9 }],
    journaal: () => 'De wol is door de pas. In de kapel bovenaan stond een hoorn aan de muur, die een pelgrim even mocht aanraken.' }));

  M.push(bijDe('Barcelona', { kaart: 'e-es-barcelona', geld: 1500, vij: [ES({ leger: 'marine', geld: 450, moe: 'licht', soort: 'svb' })],
    start: [[0, 'toren', -30, -6], [0, 'toren', -30, 4]],
    echt: 'Barcelona ligt aan de Middellandse Zee. De Sagrada Familia is in 1882 begonnen en wordt nog steeds gebouwd. De stad heeft een brede laan (de Rambla) en de heuvel Montjuic met een burcht boven de haven.',
    tekst: 'Een haven aan zee, een kerk die nog steeds wordt gebouwd en een heuvel met een burcht. Ines Navarro, havenmeester, kent elke kade. Het Bewind heeft schepen aan zee. Hou de kade, neem de werf en de heuvel.',
    terug: () => 'De pas is door. Spanje ligt voor je, en de zee ook: een stad die altijd naar de overkant keek.',
    stappen: [{ t: 8, wie: 'Ines', tekst: 'Ines Navarro, havenmeester. Ik ken elke kade en elke kraan. De stad is nog niet af, en dat is precies waarom ik hier blijf.' },
      { t: 110, wie: 'Tjits', tekst: 'Er staat een mast op een toren van de kerk. Het ritme klinkt over de hele haven. Het klinkt bijna als een lied.' },
      { t: 240, wie: 'Ines', tekst: 'Kijk, de bouwkranen staan stil. Zelfs de stad zelf luistert mee.' }],
    gebeurt: [
      { t: 90, soort: 'kolom', van: [-56, 4], kinds: [['soldaat', 4], ['raket', 1]], wat: 'Havenarbeiders komen' },
      { t: 150, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 230, soort: 'golf', kinds: [['soldaat', 4], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Over de laan! Een groep met een tank erbij.' } },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Barcelona heeft zijn haven terug. Ines zegt dat de kerk dit jaar misschien een toren verder is, maar dat ze dat niet haast.' }));

  M.push(bijDe('Toledo', { kaart: 'e-es-toledo', geld: 1300, vij: [ES({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', 30, -6], [0, 'toren', 30, -14]],
    echt: 'Toledo ligt op een rots, bijna helemaal omringd door een lus van de rivier de Taag, met slechts een smalle landengte. In de middeleeuwen leefden hier christenen, moslims en joden naast elkaar; de stad staat bekend om haar staal en zwaarden.',
    tekst: 'Een stad op een rots, bijna omringd door een rivierlus, met een burcht bovenop. Het Bewind zit binnen en houdt de westbrug. Je komt langs een smalle landtong in het oosten. Neem de landtong, dan de steegjes en de burcht.',
    terug: () => 'Barcelona is vrij. Het signaal wijst naar het binnenland, naar een stad die wordt omarmd door een rivier.',
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Een rivier die de stad omhelst, maar zo, dat je de uitgang alleen langs een smalle strook vindt. Ik zeg: wie deze stad verdedigt, hoeft alleen die strook te bewaken.' },
      { t: 110, wie: 'Tjits', tekst: 'De mast staat op de burcht, en hij is nieuw. Het Bewind heeft hem erbovenop gezet, tussen de torens van drie godsdiensten.' },
      { t: 220, wie: 'Verheul', tekst: 'Een kennisgeving. Drie culturen, een stad, en een peil dat alles gelijkmaakt. Ik raad u aan om niet door de steeg te gaan, Bosma.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-6, -8], [-6, 8]] },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 190, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de landtong! Een groep met een tank erbij.' } },
      { t: 270, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Toledo is vrij. Een smid zegt dat hij de zwaarden van zijn grootvader nog heeft, en dat hij ze dit jaar niet nodig had.' }));

  M.push(bijDe('Rome', { kaart: 'e-it-rome', geld: 1700, silo: true, vij: [IT({ geld: 450, silo: false, moe: 'licht', soort: 's' }), IT({ geld: 350, silo: false, moe: 'licht', soort: 's' })],
    start: [[0, 'toren', -36, -12], [0, 'toren', -36, -20]],
    echt: 'Rome ligt aan de Tiber. Het Colosseum (voltooid in het jaar 80) bood plaats aan tienduizenden toeschouwers; het Pantheon (rond 125) heeft een koepel die eeuwenlang de grootste ter wereld was. Onder de stad loopt een stelsel van gangen en catacomben.',
    tekst: 'Zeven heuvels, een gele rivier met bruggen en een stad die alles al eens heeft meegemaakt. Luca Bianchi, stadsgids, kent de gangen onder de grond. Twee kampen van het Bewind liggen aan weerszijden. Neem de bruggen, dan de kampen.',
    terug: () => 'Toledo is vrij. Over de zee naar Italie: het signaal komt uit het hart van een stad die veel heeft overleefd.',
    keuze: { id: 'D4', vraag: 'Luca Bianchi kent de gangen onder Rome. Open je ze voor een verrassingsaanval van onderen, of bewaak je de poorten en houd je het boven de grond?', opties: [
      { w: 'gangen', label: 'Open de gangen', gevolg: 'Soldaten komen van onderen naar boven. Luca zegt dat hij het hart van de stad aan je laat zien.' },
      { w: 'poorten', label: 'Bewaak de poorten', gevolg: 'Je houdt het boven de grond. Luca zegt dat de ondergrond heilig is, en dat hij het begrijpt.' }] },
    stappen: [{ t: 10, wie: 'Luca', tekst: 'Luca Bianchi, stadsgids. Ik loop hier al dertig jaar rond met toeristen die denken dat Rome klaar is. Het is nog niet af.' },
      { t: 110, wie: 'Pim', tekst: 'Een stad zo oud dat elke steen een eigen mening heeft. Ik zeg: houd je hoofd erbij.' },
      { t: 250, wie: 'Verheul', tekst: 'Een laatste kennisgeving. Alle wegen leiden naar Rome, Bosma, en het peil heeft geen weg nodig.' },
      { t: 15, als: gang, wie: 'Luca', tekst: 'De gangen zijn open. Mijn mensen komen van beneden. Ze weten waar ze zijn, en het Bewind niet.' }],
    gebeurt: [
      { t: 15, als: gang, soort: 'kolom', van: [-56, -10], kinds: [['soldaat', 5], ['sluip', 2], ['raket', 2]], wat: 'Soldaten uit de gangen' },
      { t: 100, soort: 'golf', kinds: [['soldaat', 5], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Over de brug! Een groep met een tank erbij.' } },
      { t: 170, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['jeep', 3]], van: [-52, 30] },
      { t: 240, soort: 'rooftocht', kinds: [['jeep', 3]] },
      { t: 310, soort: 'hinderlaag', kinds: [['soldaat', 5], ['raket', 2]], afstand: 10 }],
    journaal: (k) => k.D4 === 'gangen' ? 'Rome ziet zijn gangen weer open. Luca zegt dat hij ze nog nooit zo druk heeft gezien.' : 'Rome houdt zijn gangen dicht. Luca zegt dat de oudste stad het langst weet te zwijgen.' }));

  M.push(bijDe('Venetië', { kaart: 'e-it-venetie', geld: 1800, silo: true, vij: [IT({ leger: 'marine', geld: 450, silo: false, moe: 'licht', soort: 'svb' }), IT({ geld: 350, silo: false, moe: 'licht', soort: 's' })],
    start: [[0, 'toren', -36, -12], [0, 'toren', -36, -22]],
    echt: 'Venetie ligt in een lagune met ongeveer honderdtwintig eilandjes, verbonden door ruim vierhonderd bruggen. Het Canal Grande is de hoofdweg; de Rialtobrug (1591) is de oudste brug over dat kanaal. Het plein Sint-Marcus ligt vaak onder water bij hoogwater.',
    tekst: 'De laatste stad van dit deel: een lagune vol eilandjes, een groot kanaal met bruggen en twee kampen van het Bewind, een aan het water en een op het land. Neem de bruggen en de pleinen, dan de kampen.',
    terug: (k) => 'Rome is vrij.' + (k.D4 === 'gangen' ? ' De gangen onder de stad lopen tot aan de kust.' : ' Luca blijft bij zijn poorten.') + ' Het signaal gaat nu over water.',
    stappen: [{ t: 10, wie: 'Pim', tekst: 'Venetie. Geen auto, geen weg, alleen water en bruggen. Ik zeg: eindelijk een stad die doet wat ze zegt.' },
      { t: 110, wie: 'Tjits', tekst: 'De mast staat op de glokketoren. Het ritme komt over de hele lagune, van alle kanten tegelijk. Het Bewind zit dichtbij zijn bron.' },
      { t: 260, wie: 'Verheul', tekst: 'Een laatste kennisgeving voor dit deel. Het water stijgt, Bosma. Dat is het enige peil dat telt.' }],
    gebeurt: [
      { t: 5, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-20, -24], [-20, -10]] },
      { t: 100, soort: 'golf', kinds: [['soldaat', 5], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Over de brug! Ze komen in een rij, ik tel er acht.' } },
      { t: 170, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['jeep', 3]], van: [50, -26] },
      { t: 240, soort: 'rooftocht', kinds: [['jeep', 3]] },
      { t: 310, soort: 'hinderlaag', kinds: [['soldaat', 5], ['raket', 2]], afstand: 10 }],
    journaal: () => 'Venetie is vrij. Op het plein staat een laagje water, en een duif loopt er rustig doorheen.' }));

  E.registreer({ deel: 5, titel: 'Frankrijk en Zuid-Europa', kaarten: K, missies: M, opKeuzes(k) { E.keuzes = k; } });
})();
