// europa/deel4.js -- Havenoorlog Europa, DEEL 4: DUITSLAND EN DENEMARKEN (16 missies). Alleen gegevens; de motor rekent en tekent.
// Zelfde opzet als Deel 2 en 3: wat er echt ligt (echt), een kaart naar de plek, een uitdaging uit het landschap, verhaal (briefing, terugblik,
// radio, keuze, journaal) en de levende laag (extra.js, leer.js).
//
// Verhaal: onder de Bock draaide een machine die het ritme van "het peil" tikte (drie lang, een kort). Tjits vindt in Luxemburg een
// kaart met masten: het signaal wordt doorgegeven naar het noorden, mast na mast, tot aan de Sont. Verheul zendt zijn laatste
// kennisgevingen. Nieuwe stemmen: Elsbeth Kramer (veerbaas op de Rijn), Jorg Behrens (kanaalmeester Kiel), Mette Holm (huisarts in Ribe),
// Anders Skov (scheepsbouwer, Roskilde), Ingrid Moller (radiomaakster, Kopenhagen). Vier keuzes: C1 (Keulen), C2 (Hamburg), C3 (Kiel), C4 (Roskilde).
(function () {
  'use strict';
  const E = window.EUROPA_DELEN; if (!E) return;
  const DE = (o) => Object.assign({ leger: 'land', volk: 'de' }, o), DK = (o) => Object.assign({ leger: 'land', volk: 'dk' }, o);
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

  // 1 Trier: de Moezel met de Romeinse brug, de Porta Nigra, wijnheuvels op de noordoever
  const T1 = [[-6, 2], [26, 34]];
  K['e-de-trier'] = { naam: 'Trier', tekst: 'de Moezel met een Romeinse brug, de zwarte Porta Nigra en wijnheuvels aan de oever', MX: 52, MZ: 30, bomen: 24,
    basis: [[-40, -14], [34, 16]],
    velden: [[-46, -24], [-34, -22], [-22, -14], [-44, -6], [-12, -22], [6, -16], [20, -20], [40, -18], [-36, 16], [-14, 20], [6, 22]],
    water: sloot(true, -52, 52, 2, 6, T1), brug: brugAt(true, 2, T1), dijk: [[-52, 10, -34, 24]], weg: [[-52, -9, 52, -8]], bos: [[-52, -30, -44, -26], [44, 22, 52, 30]],
    hoog: [[0, 12, 3, 'Porta Nigra', 'toren'], [-20, -6, 2.5, 'Romeinse brug', 'toren']] };

  // 2 Aken: een stad zonder rivier; een ring van straten rond de Dom, smalle steegjes, warme bronnen
  K['e-de-aken'] = { naam: 'Aken', tekst: 'een ringstad rond de Dom van Karel de Grote, smalle straten in het midden en bronnen die altijd warm zijn', MX: 48, MZ: 30, bomen: 26,
    basis: [[-38, 0], [36, -4]],
    velden: [[-44, -16], [-44, 16], [-30, -22], [-30, 22], [-18, -12], [-18, 14], [40, 14], [40, -18], [26, 20], [24, -22]],
    steeg: [[-8, -6, 8, -4], [-8, 4, 8, 6]], wal: [[-4, -12, -1, -9], [2, 9, 5, 12]], weg: [[-48, -1, 48, 1]], bos: [[-48, 22, -38, 28], [40, 24, 46, 28]],
    hoog: [[0, 0, 4, 'Dom', 'toren'], [10, 8, 2.5, 'Raadhuis', 'toren']] };

  // 3 Keulen: de brede Rijn met twee bruggen, de Dom met zijn twee torens
  const KG = [[-4, 2], [18, 24]];
  K['e-de-keulen'] = { naam: 'Keulen', tekst: 'de brede Rijn met twee bruggen, de Dom met twee spitse torens en rijen huizen langs de kade', MX: 56, MZ: 34, bomen: 24,
    basis: [[-42, -10], [40, 12]],
    velden: [[-52, -26], [-38, -24], [-24, -20], [-50, 2], [-36, 12], [-22, 18], [-12, -6], [26, -18], [44, -12], [22, 26], [50, 24]],
    water: sloot(false, -34, 34, 0, 8, KG), brug: brugAt(false, 0, KG), dijk: [[-6, -34, -4, 34]], weg: [[-56, -1, -8, 0.4]], bos: [[-56, 28, -46, 34], [46, -34, 56, -28]],
    hoog: [[-14, 6, 4, 'Dom', 'toren'], [0, -14, 3, 'Hohenzollernbrug', 'toren']] };

  // 4 Duisburg: de grootste binnenhaven; de Rijn, een havenbekken en kranen
  K['e-de-duisburg'] = { naam: 'Duisburg', tekst: 'de Rijn, een enorm havenbekken en rijen kranen; het staal en de kolen die hier ooit werden verscheept', MX: 60, MZ: 36, bomen: 16,
    basis: [[-42, -10], [38, -8]],
    velden: [[-52, -26], [-36, -26], [-20, -24], [-48, 6], [-30, 10], [-14, 12], [-6, -12], [0, -24], [44, -24], [52, 6], [40, 12]],
    water: [[8, -16, 30, -4]].concat(sloot(true, -60, 60, 26, 8, [[-8, 0]])), brug: brugAt(true, 26, [[-8, 0]]), dijk: [[-60, 22, 60, 23]], weg: [[-60, 0, 8, 1.2]], bos: [[-60, 30, -50, 36]],
    hoog: [[-20, 0, 3, 'Landschaftspark', 'toren'], [4, -8, 3, 'Havenkraan', 'toren']] };

  // 5 Munster: de gracht als een ring om de oude stad, een meer in het westen, fietsen overal
  K['e-de-munster'] = { naam: 'Münster', tekst: 'een ring van water rond de oude stad, boogstraten op de Prinzipalmarkt, een meer en fietsen overal', MX: 56, MZ: 32, bomen: 28,
    basis: [[-42, -8], [34, -14]],
    velden: [[-40, -22], [-24, -26], [-6, -28], [12, -28], [28, -24], [44, -12], [40, 10], [24, 24], [-8, 26], [-26, 22]],
    water: boog(0, 0, 18, 3, 0, 360, [[165, 195], [-15, 15]]).concat([[-48, 6, -34, 18]]), brug: [[-18, 0], [18, 0]], steeg: [[-10, -6, 10, -4]], weg: [[-56, -1, 56, 1]], bos: [[-56, 26, -48, 32]],
    hoog: [[0, 4, 3.5, 'Prinzipalmarkt', 'toren'], [-14, -6, 2.5, 'Lambertikerk', 'toren']] };

  // 6 Bremen: de Wezer, een standbeeld op het plein, smalle Bottcherstrasse
  const BG = [[-4, 6], [30, 38]];
  K['e-de-bremen'] = { naam: 'Bremen', tekst: 'de Wezer met twee bruggen, het raadhuis met de Roland op het plein en een smalle straat van baksteen', MX: 52, MZ: 30, bomen: 22,
    basis: [[-42, -14], [34, 16]],
    velden: [[-48, -24], [-34, -26], [-20, -22], [-8, -24], [8, -24], [24, -22], [46, -24], [-44, -6], [-30, 12], [-10, 20], [14, 24]],
    water: sloot(true, -52, 52, 0, 8, BG), brug: brugAt(true, 0, BG), steeg: [[-14, -14, -2, -12], [-14, -10, -2, -8]], weg: [[-52, -9, 52, -8]], bos: [[-52, 22, -44, 28]],
    hoog: [[0, 10, 2.5, 'Roland', 'toren'], [-12, 8, 3, 'Dom', 'toren']] };

  // 7 Hamburg: de Elbe met het havenfront, het blok kanalen van de Speicherstadt, de Elbphilharmonie
  K['e-de-hamburg'] = { naam: 'Hamburg', tekst: 'de brede Elbe met havenkranen, de bakstenen pakhuizen aan smalle vaarten en een glazen concertgebouw op de kade', MX: 60, MZ: 34, bomen: 16,
    basis: [[-42, 14], [30, -10]],
    velden: [[-52, 24], [-36, 28], [-22, 22], [-6, 24], [12, 26], [30, 26], [48, 22], [-50, 4], [10, 6], [44, 6], [22, -6]],
    water: [[-60, -30, 60, -18], [-20, -18, -17, 2], [-8, -18, -5, 2]], dijk: [[-60, -18, 60, -16]], weg: [[-60, 12, 60, 13.2]], bos: [[44, 28, 58, 34]],
    hoog: [[-14, -6, 3, 'Speicherstadt', 'toren'], [8, -12, 3.5, 'Elbphilharmonie', 'toren']] };

  // 8 Kiel: de fjord in het oosten, het kanaal, de sluizen
  K['e-de-kiel'] = { naam: 'Kiel', tekst: 'een lange fjord met kades, het kanaal naar de Noordzee met zijn sluizen en schepen voor de wal', MX: 56, MZ: 32, bomen: 22,
    basis: [[-34, 6], [26, 10], [26, -18]],
    velden: [[-44, 20], [-44, -14], [-26, -18], [-24, 24], [-8, -8], [-8, 18], [8, 24], [10, -22], [22, 26]],
    water: [[34, -32, 56, 32], [-56, -28, -20, -25]], dijk: [[30, -32, 34, 32]], weg: [[-56, 12, 30, 13.2]], bos: [[-56, 24, -48, 32], [40, -32, 52, -26]],
    hoog: [[2, 2, 3, 'Sluizen', 'toren'], [-22, -2, 2.5, 'Raadhuistoren', 'toren']] };

  // 9 Lubeck: de oude stad op een eiland in de Trave, een poort met twee torens
  K['e-de-lubeck'] = { naam: 'Lübeck', tekst: 'een stad op een eiland in de rivier, de dikke poort met twee torens en zeven spitse kerktorens', MX: 56, MZ: 34, bomen: 22,
    basis: [[-44, -4], [8, 2]],
    velden: [[-50, -22], [-36, -28], [-34, 22], [-48, 14], [-12, -31], [-12, 31], [-52, 0], [-40, -12], [-30, 6], [-36, 30]],
    water: boog(0, 0, 24, 4, 0, 360, [[175, 185], [-5, 5]]), brug: [[-24, 0], [24, 0]], steeg: [[-10, -4, 12, -2]], weg: [[-56, -1, -26, 0.6]], bos: [[44, 22, 54, 30]],
    hoog: [[-20, 0, 3, 'Holstentor', 'toren'], [6, -6, 3.5, 'Marienkerk', 'toren']] };

  // 10 Flensburg: een smalle fjord, heuvels, de grens
  K['e-de-flensburg'] = { naam: 'Flensburg', tekst: 'een smalle fjord die diep het land in loopt, steile heuvels en een grens die je bijna kunt ruiken', MX: 56, MZ: 32, bomen: 28,
    basis: [[-40, -10], [36, 6]],
    velden: [[-50, -24], [-36, -22], [-22, -20], [-8, -18], [-48, 2], [-34, 6], [-20, 8], [16, -22], [28, -10], [46, -4], [44, 18], [26, 20]],
    water: [[-56, 18, 10, 32]], dijk: [[10, -30, 56, -14]], weg: [[-56, 12, 10, 13.2]], bos: [[14, 20, 24, 30], [46, 24, 56, 32]],
    hoog: [[-24, 14, 3, 'Havenpunt', 'toren'], [32, -20, 3, 'Heuvelrug', 'toren']] };

  // 11 Ribe: de Waddenzee met getij, een dijk, een oude stad met een kathedraal
  K['e-dk-ribe'] = { naam: 'Ribe', tekst: 'de Waddenzee met getij, een dijk en een lage oude stad met een domkerk die ver over het land te zien is', MX: 56, MZ: 34, bomen: 16,
    basis: [[-16, 10], [32, -10]],
    velden: [[-20, 24], [-10, -22], [4, 26], [12, -6], [22, 22], [34, 16], [46, 6], [42, -20], [-14, -6], [20, -24]],
    water: [[-56, -34, -38, 34]], getij: [[-38, -34, -32, 34]], dijk: [[-32, -34, -28, 34]], weg: [[-28, 0, 56, 1.2]], bos: [[44, 24, 54, 32]],
    hoog: [[0, 0, 3, 'Domkerk', 'toren'], [-22, -10, 2, 'Dijkwachtpost', 'toren']] };

  // 12 Aarhus: de baai in het oosten, de beek door de stad, een regenboog op een dak
  K['e-dk-aarhus'] = { naam: 'Aarhus', tekst: 'een baai in het oosten, een beek door de stad, een stadsmuseum van oude huisjes en een regenboogpad op een dak', MX: 56, MZ: 32, bomen: 24,
    basis: [[-40, -12], [26, 12]],
    velden: [[-50, -26], [-38, -22], [-24, -26], [-48, 6], [-30, 20], [-22, 2], [2, -24], [14, -12], [8, 26], [34, -22], [30, -8]],
    water: [[44, -32, 56, 32]].concat(sloot(false, -32, 30, -10, 4, [[-6, 4]])), brug: brugAt(false, -10, [[-6, 4]]), dijk: [[40, -32, 44, 32]], weg: [[-56, -10, -12, -9]], bos: [[-56, 26, -46, 32], [26, -32, 40, -26]],
    hoog: [[14, 2, 3, 'Regenboogmuseum', 'toren'], [-2, 18, 2.5, 'Stadsmuseum', 'toren']] };

  // 13 Odense: een stadje aan een beek, de geboorteplaats van de sprookjesverteller
  K['e-dk-odense'] = { naam: 'Odense', tekst: 'een sprookjesstadje aan een smalle beek, kleine gele huisjes en een geboortehuis dat een museum is', MX: 50, MZ: 30, bomen: 28,
    basis: [[-40, 10], [28, -12]],
    velden: [[-46, 22], [-30, 24], [-14, 22], [10, 24], [34, 22], [-40, -14], [-22, -20], [2, -24], [40, -26]],
    water: sloot(true, -50, 50, 0, 4, [[-2, 4]]), brug: brugAt(true, 0, [[-2, 4]]), steeg: [[-12, 6, 6, 8], [-12, 12, 6, 14]], weg: [[-50, 17, 50, 18.2]], bos: [[40, 20, 50, 28]],
    hoog: [[-4, 10, 2.5, 'Geboortehuis', 'toren'], [14, 14, 3, 'Domkerk', 'toren']] };

  // 14 Roskilde: de fjord, het scheepsmuseum met de gevonden Vikingschepen, de kathedraal
  K['e-dk-roskilde'] = { naam: 'Roskilde', tekst: 'een fjord die de stad opent naar zee, een scheepsmuseum met gevonden schepen en een kathedraal met koperen torens', MX: 56, MZ: 34, bomen: 24,
    basis: [[-40, -10], [30, 10]],
    velden: [[-50, -26], [-36, -24], [-22, -22], [-8, -24], [8, -26], [24, -24], [40, -22], [-48, 2], [-30, 6], [-12, 4], [14, -6], [50, 0]],
    water: [[-56, 20, 56, 34]], dijk: [[-56, 18, 56, 20]], weg: [[-56, 0, 56, 1.2]], bos: [[-56, -34, -46, -28], [44, -34, 54, -28]],
    hoog: [[-4, 6, 3, 'Domkerk', 'toren'], [10, 16, 2.5, 'Vikingschepen', 'toren']] };

  // 15 Helsingor: het fort op de kaap, de Sont (de zee in het oosten) en Zweden aan de overkant
  K['e-dk-helsingor'] = { naam: 'Helsingør', tekst: 'een fort op een kaap aan de smalle Sont, de zee in het oosten met Zweden aan de overkant en kleine kades', MX: 54, MZ: 34, bomen: 18,
    basis: [[-38, 4], [20, -12]],
    velden: [[-46, 20], [-46, -16], [-30, -24], [-30, 26], [-18, 4], [-8, 22], [-6, -20], [8, -4], [10, 22], [20, 14]],
    water: [[32, -34, 54, 34]], wal: [[24, -6, 30, 6]], dijk: [[30, -34, 32, 34]], weg: [[-54, 12, 30, 13.2]], bos: [[-54, -34, -44, -26]],
    hoog: [[26, 0, 3.5, 'Kasteel Kronborg', 'toren'], [-10, 10, 2.5, 'Kloosterkerk', 'toren']] };

  // 16 Kopenhagen: kanalen, Nyhavn, het kasteel op het eiland, de beeldjes aan de kade
  const KB = [[-24, -16], [16, 26]];
  K['e-dk-kopenhagen'] = { naam: 'Kopenhagen', tekst: 'kanalen die de stad opdelen, kleurige huizen langs een haven, een kasteel op een eilandje en een beeldje op een rots', MX: 60, MZ: 36, bomen: 22,
    basis: [[-44, -14], [36, 20], [-30, 24]],
    velden: [[-52, -28], [-36, -26], [-20, -22], [-4, -24], [14, -22], [32, -24], [50, -20], [-50, -6], [-12, -8], [44, -6], [48, 28]],
    water: sloot(true, -60, 60, 8, 5, KB).concat([[22, 8, 26, 34]]), brug: brugAt(true, 8, KB), dijk: [[-60, 10, 60, 11]], weg: [[-60, -9, 60, -7.8]], bos: [[-60, -36, -52, -30]],
    hoog: [[-8, 16, 3.5, 'Pretpark', 'toren'], [18, -2, 2.5, 'Beeldje op de rots', 'toren'], [30, 14, 3, 'Kasteeleiland', 'toren']] };

  // ---------- de missies ----------
  const M = [];
  const roelofs = (k) => k.N4 === 'mee', agnes = (k) => k.B4 === 'mee', veer = (k) => k.C1 === 'veer', sluit = (k) => k.C2 === 'sluit', dicht = (k) => k.C3 === 'dicht', bouw = (k) => k.C4 === 'bouw';
  const EK = [['soldaat', 4], ['tank', 1]];

  M.push({ naam: 'Trier', kaart: 'e-de-trier', geld: 1400, moeilijk: 'makkelijk', silo: false, vij: [DE({ geld: 350, moe: 'licht' })],
    start: [[0, 'toren', -30, -10], [0, 'toren', -30, -18]],
    echt: 'Trier is de oudste stad van Duitsland: de Porta Nigra (rond het jaar 170) is een Romeinse stadspoort van grote zandsteenblokken, en de Romeinse brug over de Moezel draagt nog steeds pijlers uit die tijd. Rond de stad groeit wijn op de steile oevers.',
    tekst: 'Je bent de grens over. Het Bewind heeft de Romeinse brug bezet en zit achter de zwarte poort. Neem de brug, houd de hoogte aan de oever en sloop hun kamp. De wijnheuvels geven wie erop staat extra bereik.',
    terug: (k) => 'Luxemburg is vrij. Onder de Bock hing een kaart met masten die naar het noorden loopt. De eerste staat bij de Moezel.' + (agnes(k) ? ' Agnes blijft achter om de gangen te bewaken.' : ''),
    stappen: [{ t: 8, wie: 'Tjits', tekst: 'De kaart onder de Bock noemt een mast bij de Moezel. Het ritme loopt van mast naar mast: drie lang, een kort. We volgen het noordwaarts.' },
      { t: 80, wie: 'Pim', tekst: 'Een Romeinse brug. Twee duizend jaar oud en hij houdt het nog. Ik zeg: houd hem, dan houdt hij jou.' },
      { t: 15, als: roelofs, wie: 'Roelofs', tekst: 'De Moezel heeft een eigen peil, en dat liegt niet. Als het zakt, weet je dat iemand een sluis dichthoudt.' }],
    gebeurt: [
      { t: 90, soort: 'kolom', van: [-52, -14], kinds: [['soldaat', 3], ['raket', 1]], wat: 'Wijnboeren komen te hulp', zeg: { wie: 'Pim', tekst: 'Wijnboeren van de oever! Met hun eigen geweren en een fles voor na afloop.' } },
      { t: 150, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 240, soort: 'golf', kinds: EK, zeg: { wie: 'Tjits', tekst: 'Over de brug! Een groep met een tank erachter. Houd de oever.' } }],
    journaal: () => 'Trier heeft zijn poort terug. De Porta Nigra staat er zwart en tevreden bij, en een wijnboer zegt dat hij haar al kende.' });

  M.push({ naam: 'Aken', kaart: 'e-de-aken', geld: 1300, moeilijk: 'makkelijk', silo: false, vij: [DE({ geld: 350, moe: 'licht' })],
    start: [[0, 'toren', -28, 0], [0, 'toren', -28, -8]],
    echt: 'Aken ligt bij het punt waar Duitsland, Belgie en Nederland samenkomen. In de Dom, in het jaar 800 door Karel de Grote gebouwd, werden eeuwenlang koningen gekroond. De warme bronnen van de stad waren al bij de Romeinen beroemd.',
    tekst: 'Een ringstad met de Dom in het midden. De steegjes binnen zijn te smal voor zware voertuigen; wie het midden wil, gaat te voet. Het Bewind heeft de ring bezet. Neem de ring, dan de Dom.',
    terug: (k) => 'Trier is vrij. De mast daar wees naar het noorden, naar een stad waar drie landen elkaar raken.',
    stappen: [{ t: 8, wie: 'Tjits', tekst: 'Een stad van drie landen. Het ritme klinkt hier dubbel, alsof er twee masten zijn. Dat is onhandig als je moet kiezen.' },
      { t: 100, wie: 'Pim', tekst: 'Smalle steegjes. Mijn jeep past, mijn goede humeur niet. Stuur de soldaten maar naar binnen.' },
      { t: 220, wie: 'Verheul', tekst: 'Een kennisgeving. U staat in de stad van een keizer. Het peil kent geen keizers, Bosma.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-14, -12], [14, -12]] },
      { t: 100, soort: 'golf', kinds: [['soldaat', 5]], zeg: { wie: 'Pim', tekst: 'Vanuit de ring, links. Een rij soldaten, niets bijzonders.' } },
      { t: 190, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 2]], afstand: 9, wat: 'Hinderlaag in de steeg!' },
      { t: 280, soort: 'golf', team: 1, kinds: EK }],
    journaal: () => 'Aken is vrij. Op de Domtrap zit een jongen die zegt dat de kaart van drie landen hier eigenlijk op een bierviltje past.' });

  M.push({ naam: 'Keulen', kaart: 'e-de-keulen', geld: 1500, moeilijk: 'makkelijk', silo: false, vij: [DE({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -26, -6], [0, 'toren', -26, 8]],
    echt: 'De Dom van Keulen is begonnen in 1248 en pas in 1880 afgebouwd; de twee torens zijn zo\'n 157 meter hoog. De Rijn is hier ongeveer 400 meter breed, met bruggen waar de treinen over de kade rijden.',
    tekst: 'De brede Rijn deelt de stad in tweeen, en het Bewind zit op beide oevers. Twee bruggen zijn de enige weg. Elsbeth Kramer vaart een veerboot en biedt hulp aan, maar vraagt wat jij wilt: de veerboten laten varen, of de brug laten staan.',
    terug: () => 'Aken is vrij. Het ritme loopt langs het water: de volgende mast staat aan de Rijn, bij een Dom die zeshonderd jaar werd gebouwd.',
    keuze: { id: 'C1', vraag: 'Elsbeth Kramer heeft een veerdienst over de Rijn en kent de strekdammen. Laat je haar veren varen, of laat je de oude brug staan en sluit je de oever?', opties: [
      { w: 'veer', label: 'Laat haar veren varen', gevolg: 'Haar veerboten steken troepen over. Het werkt, maar het Bewind ziet ze ook aankomen.' },
      { w: 'brug', label: 'Houd de brug', gevolg: 'De brug blijft de enige weg. Elsbeth gromt, maar zij kent de oever het best.' }] },
    stappen: [{ t: 8, wie: 'Elsbeth', tekst: 'Elsbeth Kramer, veerbaas. Veertig jaar over de Rijn, en nog nooit dezelfde kant op gevaren. De rivier heeft een eigen peil, dat weet ik.' },
      { t: 90, wie: 'Elsbeth', tekst: 'Drie torens in de rivier, twee bruggen, een stad die een Dom van zeshonderd jaar heeft. Als je iets te verliezen hebt, verlies het niet hier.' },
      { t: 220, wie: 'Tjits', tekst: 'Er staat een mast op de overkant, onder de brug. Het ritme klopt weer. Drie lang, een kort.' }],
    gebeurt: [
      { t: 60, soort: 'kolom', van: [-56, -10], kinds: [['soldaat', 3], ['jeep', 1]], wat: 'Rijnschippers komen aan', zeg: { wie: 'Elsbeth', tekst: 'Mijn schippers! Ze komen over de weg, want het water heeft vandaag haast.' } },
      { t: 140, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 220, soort: 'golf', kinds: EK, van: [44, 10], zeg: { wie: 'Pim', tekst: 'Over de brug, hier komen ze. Een groep met een tank erbij.' } },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 2]], afstand: 9 }],
    journaal: (k) => veer(k) ? 'Keulen heeft weer veren op de Rijn. Elsbeth zegt dat dat de enige echte manier is om de overkant te bereiken.' : 'De brug van Keulen staat nog. Elsbeth zegt dat dat ook een manier is.' });

  M.push({ naam: 'Duisburg', kaart: 'e-de-duisburg', geld: 1500, moeilijk: 'makkelijk', silo: false, vij: [DE({ leger: 'marine', geld: 450, moe: 'licht', soort: 'svb' })],
    start: [[0, 'toren', -28, -10], [0, 'toren', -28, 4]],
    echt: 'Duisburg heeft de grootste binnenhaven van Europa, waar de Rijn en de Ruhr samenkomen. Het staal, de kolen en het graan gingen hier decennialang aan boord. Tussen de oude hoogovens ligt nu een park met verlichte staalconstructies.',
    tekst: 'De haven van de Ruhr: een bekken van water, kranen en pakhuizen. Het Bewind heeft er schepen liggen, die vanaf het bekken je kust beschieten. Houd de kade, bouw torens aan het water en neem hun werf.',
    terug: (k) => 'Keulen is vrij.' + (k.C1 === 'veer' ? ' Elsbeths veerboten brengen mariniers naar Duisburg: een versterking aan de kade.' : ' De oude brug blijft staan: je mist de veren, maar het Bewind kent de route niet.'),
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Een haven met kranen groot als kerken. Ik vind het heerlijk. Ik zou hier nooit werken, maar ik zou het gewoon aan iedereen laten zien.' },
      { t: 120, wie: 'Tjits', tekst: 'Er liggen drie schepen in het bekken. Ze kijken naar je kust. Zet iets zwaars aan het water, voor ze beginnen.' },
      { t: 15, als: veer, wie: 'Elsbeth', tekst: 'Mijn veerboot is er, met mensen die weten hoe je een kade vasthoudt. Ik ga weer terug, ik moet de overkant op.' }],
    gebeurt: [
      { t: 15, als: veer, soort: 'kolom', van: [-60, 0], kinds: [['soldaat', 4], ['raket', 2]], wat: 'Mariniers van de veerboot' },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 200, soort: 'golf', kinds: [['soldaat', 4], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Over de kade! Een groep met een tank erbij. Hou de brug in de gaten.' } },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 4]], afstand: 9 }],
    journaal: (k) => k.C1 === 'brug' ? 'Duisburg heeft de haven terug, zonder veren. Een kraanmachinist zegt dat hij de hele tijd stil is blijven zitten.' : 'Duisburg heeft de haven terug. Een kraanmachinist zegt dat hij de hele tijd in zijn hokje is blijven zitten en dat het stil was.' });

  M.push({ naam: 'Münster', kaart: 'e-de-munster', geld: 1000, moeilijk: 'makkelijk', silo: false, doel: 'konvooi', vij: [DE({ geld: 300, moe: 'licht' })],
    echt: 'Munster werd in 1945 zwaar beschadigd maar opnieuw opgebouwd naar het oude stratenplan, met de boogstraten van de Prinzipalmarkt. De stad staat bekend om haar fietsen: er zijn er ongeveer een per inwoner, en meer dan op de meeste plaatsen.',
    tekst: 'Een konvooi van fietskarren met brood en post moet naar het plein: drie van de zes moeten aankomen. De grachtring heeft twee bruggen, en bij elke staat een toren van het Bewind. Houd de bruggen vrij.',
    terug: () => 'Duisburg is vrij. Verder het land in, naar een stad van water en fietsen, waar een mast onder een toren staat.',
    konvooi: { lading: 'brood', plaats: 'Münster', n: 6, nodig: 3, start: 140, van: [-52, 0], pad: [[-30, 0], [-8, 0], [18, 0], [44, 0]] },
    start: [[1, 'toren', -24, -14], [1, 'toren', 24, -14], [0, 'soldaat', -30, -2], [0, 'raket', -31, 2], [0, 'soldaat', -10, 2.5], [0, 'raket', -11.5, 2.5], [0, 'jeep', 16, 2.5]],
    stappen: [{ t: 10, wie: 'Tjits', tekst: 'Het konvooi vertrekt over vijftig seconden. Fietskarren zijn traag, maar ze hebben het brood bij zich. Hou de bruggen vrij.' },
      { t: 90, wie: 'Pim', tekst: 'Fietsers! Honderden. Het Bewind snapt het niet: elke fiets is een tegenstander die al weg is.' },
      { t: 210, wie: 'Verheul', tekst: 'Een kennisgeving. De fiets is een voertuig zonder motor. Het Bewind verzoekt u het niet te begeleiden.' }],
    gebeurt: [
      { t: 60, soort: 'kolom', van: [-56, 8], kinds: [['soldaat', 3], ['jeep', 1]], wat: 'Studenten komen te hulp' },
      { t: 200, soort: 'golf', kinds: [['soldaat', 4], ['jeep', 1]], zeg: { wie: 'Tjits', tekst: 'Ze komen uit het noorden, naar de bruggen. Houd het plein vrij.' } },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 9 }],
    journaal: () => 'Het brood is aangekomen. Op de Prinzipalmarkt stond een rij fietsers te klappen, en geen enkele op slot.' });

  M.push({ naam: 'Bremen', kaart: 'e-de-bremen', geld: 1400, moeilijk: 'makkelijk', silo: false, vij: [DE({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -30, -12], [0, 'toren', -30, -20]],
    echt: 'Bremen ligt aan de Wezer. Voor het raadhuis staat het standbeeld van Roland (1404), ruim vijf meter hoog, een teken van de vrijheid van de stad. Bij de Bottcherstrasse staan huizen van baksteen uit de jaren twintig, smal en met een gebogen gevel.',
    tekst: 'De Wezer deelt de stad met twee bruggen, en het Bewind staat op de noordoever. Het plein en de Roland liggen tussen jou en de kade. Neem de bruggen, trek langs de smalle straat en sloop hun kamp aan de overkant.',
    terug: () => 'Munster heeft zijn brood. Verder noordwaarts, over de vlakte, naar een stad aan de Wezer.',
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Een standbeeld van een reus met een zwaard. De stad zegt dat hij haar vrijheid bewaakt. Ik zeg: hij is niet bepaald lichtgewicht.' },
      { t: 100, wie: 'Tjits', tekst: 'De mast staat boven het raadhuis. Het ritme is sterker. Drie lang, een kort, en nu ook een zwakke klik erachter.' },
      { t: 200, wie: 'Pim', tekst: 'In de smalle straat past geen enkele tank. Voor soldaten juist ideaal.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-6, 16], [20, 16]] },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 190, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de brug! Een groep met een tank erbij.' } },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Bremen heeft zijn Roland nog. Die stond al die tijd op het plein en deed alsof hij niets zag.' });

  M.push({ naam: 'Hamburg', kaart: 'e-de-hamburg', geld: 1500, moeilijk: 'makkelijk', silo: false, vij: [DE({ leger: 'marine', geld: 450, moe: 'licht', soort: 'svb' })],
    start: [[0, 'toren', -30, 12], [0, 'toren', -30, 4]],
    echt: 'Hamburg is de tweede stad van Duitsland met een van de grootste havens van Europa. De Speicherstadt is een blok van bakstenen pakhuizen aan smalle vaarten. In februari 1962 brak een stormvloed door de dijken; meer dan driehonderd mensen verdronken. Sindsdien zijn de dijken hoger.',
    tekst: 'De Elbe, breed als een zee, met havenkranen en pakhuizen. Het Bewind heeft schepen in de haven en dreigt de kering te sluiten. Jorg Behrens beheert de kering en vraagt wat jij wilt: sluiten of openhouden.',
    terug: () => 'Bremen is vrij. De mast wijst nu naar de rivier: de Elbe, de stad met de grootste kranen van het noorden.',
    keuze: { id: 'C2', vraag: 'De stormvloedkering van Hamburg kan de Elbe afsluiten. Sluit je de kering zodat het Bewind de haven niet meer in kan, of laat je hem open voor de handel?', opties: [
      { w: 'sluit', label: 'Sluit de kering', gevolg: 'Het Bewind raakt vast in de haven, maar de stad zit droog op de handel. Jorg zegt dat het eerlijk is.' },
      { w: 'open', label: 'Laat de haven open', gevolg: 'De schepen kunnen in en uit, voor jou en voor hen. Jorg zegt dat een open haven het beste werkt.' }] },
    stappen: [{ t: 8, wie: 'Jorg', tekst: 'Jorg Behrens, kanaalmeester. Ik beheer de kering en het kanaal verder noordelijk. In 1962 verloren we de stad half. Dat gebeurt niet nog een keer.' },
      { t: 110, wie: 'Pim', tekst: 'Havenkranen, soms vijftig meter hoog. Hamburg bestaat uit ijzer, baksteen en water, en het mooie is dat het allemaal blijft staan.' },
      { t: 220, wie: 'Tjits', tekst: 'Er staan nu twee masten in de haven. Het ritme is hier dubbel zo sterk. Het Bewind is dichtbij zijn bron.' }],
    gebeurt: [
      { t: 90, soort: 'kolom', van: [-60, 14], kinds: [['soldaat', 4], ['raket', 1]], wat: 'Havenarbeiders komen' },
      { t: 150, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 220, soort: 'golf', kinds: [['soldaat', 5], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Vanaf de kade! Een groep met een tank. Hou de rij pakhuizen in de gaten.' } },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 2]], afstand: 9 }],
    journaal: (k) => k.C2 === 'sluit' ? 'De kering van Hamburg is dicht. Jorg zegt dat de Elbe altijd wel een weg vindt, en dat hij hier de sleutel heeft.' : 'De haven van Hamburg blijft open. Jorg zegt dat een haven die dicht zit, aan niemand meer iets te geven heeft.' });

  M.push({ naam: 'Kiel', kaart: 'e-de-kiel', geld: 1300, moeilijk: 'makkelijk', silo: false, doel: 'fort', fortS: 330, vij: [DE({ leger: 'marine', geld: 450, moe: 'licht', soort: 'svb' }), DE({ geld: 350, moe: 'licht' })],
    start: [[0, 'toren', -26, 8], [0, 'toren', -26, 16]],
    echt: 'Kiel ligt aan een lange fjord van de Oostzee. Het Noordoostzeekanaal, in 1895 geopend, verbindt de Noordzee met de Oostzee en is het drukste kunstmatige kanaal ter wereld; het scheelt schepen de lange omweg om Denemarken.',
    tekst: 'Het Bewind landt vanaf de fjord en trekt vanuit het zuiden op. Houd Kiel tot de veerboot vol is: ruim vijf minuten. Jorg heeft de sluizen bij de hand en vraagt: de kanaalsluizen dichthouden, of de schepen doorlaten.',
    terug: (k) => 'Hamburg is vrij.' + (k.C2 === 'sluit' ? ' De kering is dicht: het Bewind raakt aan de kade vast.' : ' De haven blijft open: de schepen varen vrij.') + ' Noordwaarts naar het kanaal.',
    keuze: { id: 'C3', vraag: 'Jorg Behrens kan de sluizen van het Noordoostzeekanaal sluiten. Zet je de sluizen dicht tegen het Bewind, of laat je de schepen door?', opties: [
      { w: 'dicht', label: 'Sluizen dicht', gevolg: 'Het Bewind raakt vast in de kanaalmond. Jorg zegt dat hij het zelf niet had durven doen.' },
      { w: 'door', label: 'Laat ze door', gevolg: 'De schepen varen voorbij. Jorg zegt dat het niet de hele vloot is, en dat hij het niet leuk vindt.' }] },
    stappen: [{ t: 8, wie: 'Jorg', tekst: 'Het kanaal, honderd kilometer water tussen twee zeeen. De sluizen zijn het enige slot. Zeg het maar.' },
      { t: 110, wie: 'Tjits', tekst: 'Een vloot in de fjord. Ze komen aan land bij de kades. Hou de sluizen in het oog.' },
      { t: 280, wie: 'Tjits', tekst: 'Nog dertig seconden, dan vertrekt de veerboot.' }],
    gebeurt: [
      { t: 70, soort: 'golf', kinds: [['soldaat', 4]], schaal: false, zeg: { wie: 'Pim', tekst: 'Eerste groep, vanuit het zuiden. Langs de kade.' } },
      { t: 150, soort: 'golf', team: 2, kinds: [['soldaat', 3], ['raket', 1]], schaal: false },
      { t: 210, als: (k) => k.C3 === 'door', soort: 'golf', kinds: [['jeep', 2], ['soldaat', 2]], schaal: false, wat: 'Schepen leggen aan' },
      { t: 270, soort: 'golf', kinds: [['tank', 1], ['soldaat', 3]], schaal: false }],
    journaal: (k) => dicht(k) ? 'Kiel houdt het kanaal dicht. Jorg zegt dat een slot niet uit geweld bestaat, maar uit geduld.' : 'Kiel liet de schepen door. Jorg zegt dat de rest van het kanaal van de Oostzee is, voor zolang het duurt.' });

  M.push({ naam: 'Lübeck', kaart: 'e-de-lubeck', geld: 1500, moeilijk: 'makkelijk', silo: false, vij: [DE({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, -4], [0, 'toren', -34, 4]],
    echt: 'Lubeck was eeuwenlang de koningin van de Hanze, het handelsverbond van noordelijke steden. De oude stad ligt op een eiland in de Trave; het Holstentor (1478) is een dikke poort met twee ronde torens, en zeven spitse kerktorens bepalen de skyline.',
    tekst: 'De stad ligt op een eiland met twee bruggen. Het Bewind zit binnen, achter de poort met twee torens. Neem de westbrug, dan het midden. Wie de torens bezet heeft, ziet de hele rivier.',
    terug: (k) => 'Kiel is vrij.' + (dicht(k) ? ' De kanaalmond is dicht: het Bewind is hier zwakker.' : ' De schepen zijn voorbij: het Bewind heeft hier extra mensen.') + ' Naar de Hanzestad.',
    stappen: [{ t: 8, wie: 'Pim', tekst: 'De Hanze. Een verbond van kooplui die een leger niet nodig hadden. Ik zeg: dat was slim, en erg lastig om te kopieren.' },
      { t: 110, wie: 'Tjits', tekst: 'Het ritme is hier bijna luid. De mast staat op de Marienkerk. Zo hoog heeft het Bewind nog nergens gestaan.' },
      { t: 15, als: dicht, wie: 'Jorg', tekst: 'Ik heb de sluizen van Kiel dichtgehouden. Deze stad krijgt minder aanvoer. Ik hoop dat dat de moeite waard is.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-6, -10], [-6, 12]] },
      { t: 90, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 190, soort: 'golf', kinds: [['soldaat', 4], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Over de westbrug! Een groep met een tank erbij.' } },
      { t: 270, als: (k) => k.C3 === 'door', soort: 'golf', kinds: [['jeep', 2], ['soldaat', 3]], wat: 'Extra aanvoer uit Kiel' }],
    journaal: () => 'Lubeck is vrij. Op het Holstentor staat in grote letters een tekst die zegt: eendracht binnen, vrede buiten.' });

  M.push({ naam: 'Flensburg', kaart: 'e-de-flensburg', geld: 1400, moeilijk: 'makkelijk', silo: false, vij: [DE({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -30, -10], [0, 'toren', -30, -2]],
    echt: 'Flensburg ligt aan het eind van een smalle fjord, vlak bij de grens met Denemarken. De stad is een mengeling van twee culturen; er zijn Deense scholen en kerken, en in de oude haven rook je vroeger de rum.',
    tekst: 'De laatste stad voor de grens. De fjord loopt diep het land in en laat maar een smalle strook over. Op de heuvels in het oosten schiet wie erop staat verder. Neem de heuvels, dan de haven en het kamp.',
    terug: () => 'Lubeck is vrij. Het signaal wijst naar het noorden, naar de grens waar het land van taal verandert.',
    stappen: [{ t: 8, wie: 'Tjits', tekst: 'Hierna komt de grens. Het ritme loopt erdoorheen alsof het niets voorstelt. Het Bewind kent geen grenzen, dus ik ook niet.' },
      { t: 100, wie: 'Pim', tekst: 'Je kunt deze fjord bijna in een lange stap oversteken, maar niemand doet het. Ik zeg: dat zegt iets over de mensen hier.' },
      { t: 220, wie: 'Verheul', tekst: 'Een kennisgeving. De grens is een lijn op papier, Bosma. Het peil staat aan beide kanten even hoog.' }],
    gebeurt: [
      { t: 80, soort: 'kolom', van: [-56, -10], kinds: [['soldaat', 3], ['raket', 1]], wat: 'Grensbewoners komen te hulp' },
      { t: 140, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 220, soort: 'golf', kinds: [['soldaat', 4], ['tank', 1]], van: [50, -10], zeg: { wie: 'Pim', tekst: 'Van de heuvel! Hou de heuvel in de gaten, daar zit je zwakke plek.' } },
      { t: 290, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Flensburg ligt weer open. Op de kade staat een bord in twee talen: welkom en velkommen.' });

  M.push({ naam: 'Ribe', kaart: 'e-dk-ribe', geld: 1400, moeilijk: 'makkelijk', silo: false, vij: [DK({ geld: 350, moe: 'licht' })],
    start: [[0, 'toren', -6, 10], [0, 'toren', -6, 18]],
    echt: 'Ribe in Denemarken geldt als een van de oudste steden van het land, met een handelsplaats uit de achtste eeuw. Het Waddenland erachter heeft getij, en de dijk beschermt de lage stad tegen stormvloed. De domkerk is uit de twaalfde eeuw.',
    tekst: 'Een lage oude stad aan het Waddenland, met een dijk, getij en een domkerk die ver zichtbaar is. Het Bewind komt vanuit het oosten. Mette Holm, huisarts, kent elk pad door het natte land. Op het duin schiet je verder.',
    terug: () => 'Flensburg is vrij. Voorbij de grens ligt Denemarken, een land van dijken, wind en getij.',
    stappen: [{ t: 8, wie: 'Mette', tekst: 'Mette Holm, huisarts. Mijn praktijk is de halve provincie. Mijn mensen weten waar de paden door het wad lopen, en dat is genoeg.' },
      { t: 100, wie: 'Tjits', tekst: 'Een nieuw land. Het ritme klinkt hier zachter, maar het klopt nog steeds. Het is bijna alsof het hier geleerd is.' },
      { t: 220, wie: 'Mette', tekst: 'Het getij komt over een uur. Wie dan op het wad staat, staat in de zee. Blijf op de dijk.' }],
    gebeurt: [
      { t: 90, soort: 'kolom', van: [-4, 28], kinds: [['soldaat', 3], ['sluip', 1]], wat: 'Mettes mensen komen' },
      { t: 160, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 240, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Vanuit het oosten, over de dijk. Een groep met een tank.' } },
      { t: 310, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 9 }],
    journaal: () => 'Ribe blijft aan de wind. Mette zegt dat er twee soorten mensen zijn: die weten hoe het getij loopt en die het nog gaan leren.' });

  M.push({ naam: 'Aarhus', kaart: 'e-dk-aarhus', geld: 1500, moeilijk: 'makkelijk', silo: false, vij: [DK({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -30, -12], [0, 'toren', -30, -4]],
    echt: 'Aarhus, de tweede stad van Denemarken, ligt aan een baai. Het museum ARoS heeft op het dak een rond regenboogpad waar je rondom de stad kunt kijken; de Gamle By is een openluchtmuseum met huizen uit verschillende eeuwen.',
    tekst: 'Een baai in het oosten, een beek door de stad en een museum met een regenboog op het dak. Het Bewind heeft de beek bezet. Neem de brug, bouw torens bij het museum en sloop hun kamp aan de baai.',
    terug: () => 'Ribe is vrij. Verder noordwaarts over de heide, naar een stad aan het water.',
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Een regenboog op een dak. Ik hoor dat je er rondjes op kunt lopen en dat de hele stad dan in een andere kleur is. Ik zeg: eerst even de vijand weg.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme is hier uit het museum. Er staat een antenne op het dak, tussen de kleuren. Hij valt bijna op.' },
      { t: 240, wie: 'Mette', tekst: 'Mijn mensen van Ribe zijn onderweg. Zij zijn geen soldaten, maar ze kennen een gewonde als ze hem zien.' }],
    gebeurt: [
      { t: 80, soort: 'kolom', van: [-56, -12], kinds: [['soldaat', 4], ['raket', 1]], wat: 'Havenwerkers komen' },
      { t: 150, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 230, soort: 'golf', kinds: [['soldaat', 5], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Over de brug! Een groep met een tank erbij.' } },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Aarhus heeft zijn regenboog terug. Een museumbewaker zegt dat hij nooit heeft opgehouden hem aan te zetten.' });

  M.push({ naam: 'Odense', kaart: 'e-dk-odense', geld: 0, moeilijk: 'makkelijk', silo: false, doel: 'commando', vij: [DK({ geld: 100, soort: 's', moe: 'licht' })],
    echt: 'Odense is de geboortestad van de sprookjesverteller Hans Christian Andersen (1805); zijn geboortehuis is een museum. De stad ligt aan een kleine beek met gele en rode huisjes.',
    tekst: 'Geen basis, alleen je ploeg. Het Bewind zit in een gele huizenrij ten zuiden van de beek, bij het geboortehuis van de verteller. Mette kent de achterafstraatjes. Sloop hun hoofdkwartier, zonder het museum te raken.',
    terug: () => 'Aarhus is vrij. De volgende stad is een sprookjesstad, en daar werkt alleen een kleine ploeg.',
    troep: [['sluip', 3], ['soldaat', 8], ['raket', 5], ['jeep', 2], ['mortier', 1]],
    start: [[1, 'toren', -12, -8], [1, 'toren', 6, -8], [1, 'toren', 20, -10]],
    stappen: [{ t: 8, wie: 'Mette', tekst: 'Ik loop voorop. In deze straten ben ik als kind geboren. Elke steeg heeft een achterdeur, en elke achterdeur een verhaal.' },
      { t: 90, wie: 'Pim', tekst: 'Een geboortehuis met een uithangbord. Het Bewind heeft er een kaarsenfabriek van gemaakt. Dat vind ik niet netjes.' },
      { t: 200, wie: 'Tjits', tekst: 'Hier is de volgende mast. Hij staat op het dak van het museum. Het ritme klinkt nu als een lied.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-18, -14], [-18, -2]] },
      { t: 3, soort: 'patrouille', kinds: [['jeep', 1], ['soldaat', 2]], punten: [[14, -14], [14, -4]] },
      { t: 120, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 8, wat: 'Hinderlaag bij de beek!' },
      { t: 220, soort: 'golf', kinds: [['soldaat', 4]], naar: 'leger', zeg: { wie: 'Pim', tekst: 'Alarm! Een groep rent langs de beek naar je toe.' } }],
    journaal: () => 'Odense is vrij. Een gids zegt dat het geboortehuis nog heel is, en dat er een vlinder op de deur zat.' });

  M.push({ naam: 'Roskilde', kaart: 'e-dk-roskilde', geld: 1500, moeilijk: 'makkelijk', silo: false, vij: [DK({ leger: 'marine', geld: 450, moe: 'licht', soort: 'svb' })],
    start: [[0, 'toren', -30, -8], [0, 'toren', -30, 2]],
    echt: 'Roskilde ligt aan een fjord. In 1962 werden in het water vijf gezonken Vikingschepen gevonden, rond het jaar 1070 hier met stenen gevuld om de vaargeul te sluiten; ze staan nu in een museum. De domkerk (UNESCO) is de begraafplaats van de Deense koningen.',
    tekst: 'Een fjord met een scheepsmuseum en een kathedraal. Het Bewind heeft schepen in de fjord en landt aan de kade. Anders Skov bouwt Vikingschepen na en biedt er een aan: bouwen of bewaren. Hou de kade.',
    terug: () => 'Odense is vrij. Oostwaarts naar de fjord, waar het water honderd schepen heeft gezien.',
    keuze: { id: 'C4', vraag: 'Anders Skov heeft een bijna afgebouwd Vikingschip in de werf. Maak je het af voor de strijd, of bewaar je het in het museum?', opties: [
      { w: 'bouw', label: 'Maak het schip af', gevolg: 'Het schip vaart mee. Anders zegt dat het aan een echt schip niet te zien is, tot het zinkt.' },
      { w: 'houd', label: 'Bewaar het', gevolg: 'Het schip blijft in het museum. Anders zegt dat een schip dat varen kan, ook nog een keer voor de rest mag.' }] },
    stappen: [{ t: 8, wie: 'Anders', tekst: 'Anders Skov. Ik bouw schepen na met de handen en het hout van een boom. Een boot die over twee weken af is, is een jaar te vroeg klaar.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme komt hier uit het water. Er staat een mast op de kade, tussen de schepen. Hij valt tussen de masten niet op.' },
      { t: 15, als: bouw, wie: 'Anders', tekst: 'Het schip is af. Ik laat het vandaag nog proefvaren. Als het blijft drijven, mag het mee.' }],
    gebeurt: [
      { t: 90, soort: 'kolom', van: [-56, -4], kinds: [['soldaat', 4], ['raket', 1]], wat: 'Werfvrijwilligers komen' },
      { t: 15, als: bouw, soort: 'kolom', van: [-56, 4], kinds: [['soldaat', 3], ['jeep', 1]], wat: 'Het Vikingschip komt aan' },
      { t: 160, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 230, soort: 'golf', kinds: [['soldaat', 4], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Over de kade! Een groep met een tank erbij.' } },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 4]], afstand: 9 }],
    journaal: (k) => bouw(k) ? 'Roskilde ziet een Vikingschip varen. Anders zegt dat het geen kunst is: het hout deed het werk.' : 'Roskilde bewaart zijn schip. Anders zegt dat het veilig is, en dat veilig ook een manier is.' });

  M.push({ naam: 'Helsingør', kaart: 'e-dk-helsingor', geld: 1300, moeilijk: 'makkelijk', silo: false, doel: 'fort', fortS: 360, vij: [DK({ leger: 'marine', geld: 450, moe: 'licht', soort: 'svb' })],
    start: [[0, 'toren', -26, 6], [0, 'toren', -26, 14]],
    echt: 'Kronborg in Helsingor is het kasteel dat Shakespeare in Hamlet "Elsinore" noemde. Het staat op een kaap aan de Sont, op die plek maar vier kilometer breed; vanaf de kade zie je Zweden. Eeuwenlang betaalden schepen hier tol.',
    tekst: 'Het kasteel op de kaap, de Sont in het oosten en het Bewind voor de kust. Houd Helsingor ruim zes minuten, tot de veerboot vol is. De wal van het kasteel geeft dekking en je schiet er verder.',
    terug: (k) => 'Roskilde is vrij.' + (k.C4 === 'bouw' ? ' Het Vikingschip vaart mee.' : ' Het schip blijft in het museum.') + ' De Sont ligt voor je: nog een stap naar het einde.',
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Het kasteel van Hamlet. Ik ken het toneelstuk niet, maar ik hoor dat er iemand praatte tegen een geest. Dat past hier, zo wazig als de Sont.' },
      { t: 130, wie: 'Tjits', tekst: 'Een vloot in de Sont. Ze willen aan land bij de kaap.' },
      { t: 300, wie: 'Tjits', tekst: 'Nog dertig seconden, dan vertrekt de veerboot.' },
      { t: 60, als: bouw, wie: 'Anders', tekst: 'Mijn schip ligt voor de kust. Het is geen oorlogsschip, maar het houdt de vijand even bezig.' }],
    gebeurt: [
      { t: 70, soort: 'golf', kinds: [['soldaat', 4]], van: [-28, -20], schaal: false, zeg: { wie: 'Pim', tekst: 'Eerste groep, vanuit het zuiden. Hij komt langs de kust.' } },
      { t: 150, soort: 'kolom', van: [-54, 4], kinds: [['soldaat', 3], ['jeep', 1]], wat: 'Veerbootmensen komen' },
      { t: 230, soort: 'golf', kinds: [['tank', 1], ['soldaat', 3]], schaal: false },
      { t: 320, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 8 }],
    journaal: () => 'Helsingor houdt het kasteel. Een gids zegt dat de geest van Hamlet toch maar niet is gekomen.' });

  M.push({ naam: 'Kopenhagen', kaart: 'e-dk-kopenhagen', geld: 1700, moeilijk: 'makkelijk', silo: true, vij: [DK({ geld: 450, silo: false, moe: 'licht', soort: 's' }), DK({ geld: 350, silo: false, moe: 'licht', soort: 's' })],
    start: [[0, 'toren', -36, -12], [0, 'toren', -36, -22]],
    echt: 'Kopenhagen is de hoofdstad van Denemarken, op eilanden aan de Sont. De Nyhavn heeft kleurige huizen langs een smalle haven; op de rotsen langs het water zit sinds 1913 het beeld van de Kleine Zeemeermin. Het pretpark Tivoli is geopend in 1843.',
    tekst: 'De laatste stad van dit deel: kanalen delen haar in eilanden, en elk eiland heeft een brug. Twee kampen van het Bewind liggen aan weerszijden. Ingrid Moller zendt vanuit het centrum. Neem de bruggen, dan de kampen.',
    terug: (k) => 'Helsingor houdt de Sont.' + (k.C4 === 'bouw' ? ' Anders zeilt het Vikingschip hierheen.' : ' Anders blijft bij zijn schip in Roskilde.') + ' Dit is het einde van de weg noordwaarts.',
    stappen: [{ t: 10, wie: 'Ingrid', tekst: 'Ingrid Moller, radiomaakster. Ik zend elke avond om zeven. Het Bewind liet me een uur gaan toen ze mijn zender vonden, en dat vond ik teleurstellend.' },
      { t: 110, wie: 'Tjits', tekst: 'Het ritme is hier ongelooflijk dicht. De laatste mast staat op het dak van een pretpark. Er zit een lichtje in.' },
      { t: 250, wie: 'Verheul', tekst: 'Een laatste kennisgeving voor dit deel. Het peil kent geen noorden meer, Bosma. Het kent alleen u.' },
      { t: 15, als: agnes, wie: 'Agnes', tekst: 'Ik heb een bericht van Namen. De gangen onder de Bock houden. Zeg tegen Tjits dat de band echt van ons is.' }],
    gebeurt: [
      { t: 5, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-20, -26], [-20, -10]] },
      { t: 100, soort: 'golf', kinds: [['soldaat', 5], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Vanuit het pretpark! Ze komen in een rij, ik tel er negen.' } },
      { t: 170, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['jeep', 3]], van: [48, 28] },
      { t: 240, soort: 'rooftocht', kinds: [['jeep', 3]] },
      { t: 310, soort: 'hinderlaag', kinds: [['soldaat', 5], ['raket', 2]], afstand: 10 }],
    journaal: () => 'Kopenhagen is vrij. De Kleine Zeemeermin zit nog op haar rots en kijkt naar het water, alsof er niets is gebeurd.' });

  E.registreer({ deel: 4, titel: 'Duitsland en Denemarken', kaarten: K, missies: M, opKeuzes(k) { E.keuzes = k; } });
})();
