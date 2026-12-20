// europa/deel2.js -- Havenoorlog Europa, DEEL 2: NEDERLAND (14 missies). Alleen gegevens: de motor (oorlog.html) rekent en tekent.
// Per missie vier dingen, in deze volgorde (docs/europa-deel2.md): wat er echt ligt (echt), de kaart, de uitdaging uit het
// landschap en het verhaal (briefing, terugblik, radio, keuze, Havenjournaal). De kaarten zijn NAGETEKEND naar de plek:
// dezelfde indeling, geen kaartgegevens van anderen. Rechthoeken zijn [x1, z1, x2, z2] in kaarteenheden (noord boven = -z).
//
// Het verhaal van dit deel: het Bewind heeft in Holland een Landvoogd gezet, Casper Verheul, die alles "op peil" wil brengen.
// Dijkgraaf Annemarie Roelofs van het waterschap helpt Bosma. Tjits vangt onderweg berichten op in een vlakke, vriendelijke
// stem die ze kent van de haven van Stavoren ("het peil", niet "de haven") -- die draad loopt door alle delen heen.
// Vier keuzes (N1 t/m N4) werken door in latere missies van dit deel en in deel 3 (de Schelde).
(function () {
  'use strict';
  const E = window.EUROPA_DELEN; if (!E) return;
  const BEWIND = (o) => Object.assign({ leger: 'land', volk: 'nl' }, o);
  const rond = (v) => Math.round(v * 10) / 10;

  // ---------- bouwstenen voor kaarten ----------
  // een boog van water (of wal) als rij overlappende vierkantjes; gaten = [[van, tot]] in graden waar een brug ligt
  function boog(cx, cz, r, br, van, tot, gaten, stap) {
    const uit = [], d = stap || Math.max(3, Math.round(br * 0.9 / r * 57.3));
    for (let a = van; a <= tot + 0.001; a += d) {
      if ((gaten || []).some(([g1, g2]) => [a, a - 360, a + 360].some((h) => h >= g1 && h <= g2))) continue;   // A7 (678/482): 360 graden is 0 graden; zonder dit lag er water midden in een gat (Münster)
      const x = cx + r * Math.cos(a * Math.PI / 180), z = cz + r * Math.sin(a * Math.PI / 180);
      uit.push([rond(x - br / 2), rond(z - br / 2), rond(x + br / 2), rond(z + br / 2)]);
    }
    return uit;
  }
  // een lijn water met gaten (bruggen); h = horizontaal (van x1 tot x2 op hoogte z), v = verticaal
  function sloot(h, a, b, c, br, gaten) {
    const uit = []; let van = a;
    for (const [g1, g2] of (gaten || []).concat([[b, b]]).sort((p, q) => p[0] - q[0])) {
      if (g1 > van) uit.push(h ? [van, c - br / 2, g1, c + br / 2] : [c - br / 2, van, c + br / 2, g1]);
      van = Math.max(van, g2);
    }
    return uit;
  }
  const brugAt = (h, c, gaten) => gaten.map(([g1, g2]) => h ? [(g1 + g2) / 2, c] : [c, (g1 + g2) / 2]);

  // ---------- de kaarten ----------
  const K = {};

  // 1 Den Oever: de Afsluitdijk loopt het land op; de Stevinsluizen zijn de enige doorgang
  K['e-nl-oever'] = { naam: 'Den Oever', tekst: 'het zuidelijke eind van de Afsluitdijk, met de Stevinsluizen en de polder erachter', MX: 52, MZ: 26, bomen: 30,
    basis: [[44, -13], [-38, -13]],
    velden: [[36, -13], [24, -13], [-26, -13], [-14, -13], [-44, -11], [-20, -10]],
    water: [[-52, -26, 52, -18], [10, -8, 52, 26], [-3, -18, 3, -14.5], [-3, -11.5, 3, -8]].concat(sloot(true, -50, -8, -3, 1.6, [[-30, -27]]), sloot(true, -50, -8, 22, 1.6, [[-30, -27]])),
    dijk: [[-52, -18, -4, -8], [4, -18, 52, -8]], brug: [[0, -13]], bos: [[-44, 12, -36, 14], [-14, 22, -4, 24]],
    hoog: [[0, -6, 3, 'Stevinsluizen', 'toren']] };

  // 2 Enkhuizen: havenstad met de Drommedaris, water aan de noordkant, Oude Haven en Buitenhaven als vingers in de stad
  K['e-nl-enkhuizen'] = { naam: 'Enkhuizen', tekst: 'een havenstad aan het IJsselmeer: de Drommedaris, havens als vingers in de stad', MX: 48, MZ: 28, bomen: 40,
    basis: [[-34, 10], [26, -12]],
    velden: [[-42, 22], [-24, 20], [-6, 18], [12, 16], [30, 6], [40, 10], [10, -4], [-16, 6], [44, -14]],
    water: [[-48, -28, 48, -20], [-6, -20, 6, 2], [14, -20, 20, -4], [-34, -20, -26, 2], [-42, -2, -26, 2]],
    steeg: [[-22, 8, -14, 10], [-4, 8, 4, 10], [-14, 12, -6, 14], [22, 4, 30, 6]], dijk: [[24, -20, 48, -17]],
    hoog: [[-9, -14, 3, 'Drommedaris', 'toren']], bos: [[-44, -2, -36, 0]] };

  // 3 Medemblik: Kasteel Radboud met gracht, muren en een poort aan de zuidkant; water in het oosten
  K['e-nl-medemblik'] = { naam: 'Medemblik', tekst: 'Kasteel Radboud met muren en gracht, de haven en het meer', MX: 42, MZ: 28, bomen: 30,
    basis: [[0, 0], [-30, 18], [28, -18]],
    velden: [[-24, -8], [-24, 10], [10, 22], [-8, -22], [-34, -22], [22, 20]],
    water: [[-18, -15, 18, -13], [-18, 13, -3, 15], [3, 13, 18, 15], [-18, -13, -16, 13], [16, -13, 18, 13], [34, -28, 42, 28]],
    wal: [[-14, -11, 14, -9.5], [-14, 9.5, -2.5, 11], [2.5, 9.5, 14, 11], [-14, -9.5, -12.5, 9.5], [12.5, -9.5, 14, 9.5]],
    brug: [[0, 14]], hoog: [[-13, -10, 2.5, 'Kasteeltoren', 'toren'], [13, 10, 2.5, 'Kasteeltoren', 'toren']] };

  // 4 Alkmaar: drie grachten en een kanaal kruisen de weg naar de Waag; een brug per gracht
  const AG = [[-1.8, 1.8]];
  K['e-nl-alkmaar'] = { naam: 'Alkmaar', tekst: 'grachten die de weg naar de Waag doorsnijden, met een brug per gracht', MX: 52, MZ: 26, bomen: 36,
    basis: [[-44, 14], [8, -18]],
    velden: [[-48, 2], [-36, -18], [-34, 20], [-30, 6], [4, 14], [14, -6], [-2, -4], [-46, -8], [-42, 12]],
    water: [].concat(sloot(false, -26, 26, -24, 2.4, AG), sloot(false, -26, 26, -6, 2.4, AG), sloot(false, -26, 26, 22, 4, AG)),
    brug: brugAt(false, -24, AG).concat(brugAt(false, -6, AG), brugAt(false, 22, AG)), weg: [[-52, -1, 48, 1]],
    hoog: [[44, -7, 3, 'De Waag', 'toren'], [14, 9, 3, 'Laurenskerk', 'toren']] };

  // 5 Zaanse Schans: de Zaan met een brug, molens op de oevers, sloten met planken in de polder
  const ZG = [[-3, 3]];
  K['e-nl-zaan'] = { naam: 'Zaanse Schans', tekst: 'de Zaan met een brug, molens op de oever en sloten vol planken', MX: 46, MZ: 28, bomen: 40,
    basis: [[-34, -6], [36, 8]],
    velden: [[-44, -18], [-44, 10], [-24, 14], [-22, -20], [-14, 0], [24, 10], [44, 12], [30, 13], [20, 14]],
    water: [].concat(sloot(false, -28, 28, 1, 10, ZG), sloot(true, 14, 46, -12, 1.2, [[28, 31]]), sloot(true, 14, 46, 2.5, 1.2, [[28, 31]]), sloot(true, 14, 46, 17, 1.2, [[28, 31]])),
    brug: brugAt(false, 1, ZG).concat([[29.5, -12], [29.5, 2.5], [29.5, 17]]), bos: [[-30, -26, -16, -24]],
    hoog: [[-10, -14, 2.2, 'Molen', 'toren'], [-10, 10, 2.2, 'Molen', 'toren'], [10, -16, 2.2, 'Molen', 'toren'], [10, -6, 2.2, 'Molen', 'toren'], [10, 6, 2.2, 'Molen', 'toren'], [10, 16, 2.2, 'Molen', 'toren']] };

  // 6 Amsterdam: de grachtengordel (vier halve ringen om de Dam), het IJ in het noorden, de Amstel van zuid naar noord
  const GC = [0, -26];
  const ring = (r, g) => boog(GC[0], GC[1], r, 2.6, 0, 180, g).concat(sloot(false, -33, GC[1], -r, 2.6, []), sloot(false, -33, GC[1], r, 2.6, []));
  K['e-nl-amsterdam'] = { naam: 'Amsterdam', tekst: 'de grachtengordel: halve ringen water om de stad, het IJ erboven en de Amstel erdoorheen', MX: 60, MZ: 40, bomen: 40,
    basis: [[-48, 26], [2, -26], [46, -28]],
    velden: [[-54, 12], [-40, 36], [-20, 30], [-30, 8], [24, 30], [42, 6], [54, 34], [14, 10], [-8, 20], [30, -8], [-20, 4], [-52, -20]],
    water: [[-60, -40, 60, -33]].concat(ring(12, [[84, 96], [30, 38]]), ring(18, [[60, 70], [110, 120]]), ring(24, [[84, 96], [150, 158]]), ring(30, [[40, 48], [130, 138]]), sloot(false, -4, 40, 8, 2.6, [[15, 18]])),
    brug: [[8, 16.5]], steeg: [[-10, -14, -4, -10], [4, -8, 10, -4], [-6, 0, 0, 3]], bos: [[-58, -2, -44, 0]],
    hoog: [[-27, -6, 3, 'Westertoren', 'toren'], [2, -13, 3, 'Nieuwe Kerk', 'toren']] };

  // 7 Haarlemmermeer: de drooggelegde meer, vier meter onder zeeniveau; Ringvaart, rechte sloten, geen enkele schuilplek
  K['e-nl-haarlemmermeer'] = { naam: 'Haarlemmermeer', tekst: 'een kale polder onder zeeniveau, rechte sloten, de Ringvaart en een vliegveld', MX: 52, MZ: 36, bomen: 6,
    basis: [[-38, 0], [36, 4]],
    velden: [[-42, -22], [-42, 22], [-24, -10], [-24, 12], [-4, -24], [-4, 26], [14, -20], [14, 22], [46, -22], [46, 26], [6, 2]],
    water: [[-52, -36, -48, 36], [-52, -36, 52, -32]].concat(sloot(false, -32, 32, -12, 1.4, [[-5, 5]]), []),
    weg: [[18, -1, 52, 1], [30, -14, 32, 14]], brug: [[-12, 0]],
    hoog: [[-22, -28, 2.5, 'Gemaal Cruquius', 'toren'], [28, -8, 2.5, 'Verkeerstoren', 'toren']] };

  // 8 Scheveningen en Den Haag: zee, strand dat met het tij komt en gaat, duinen, de Hofvijver
  K['e-nl-scheveningen'] = { naam: 'Scheveningen en Den Haag', tekst: 'de Noordzee, een strand met getij, de duinen en de Hofvijver bij het Binnenhof', MX: 48, MZ: 30, bomen: 50,
    basis: [[14, 10], [-42, 21]],
    velden: [[-18, 22], [-8, 26], [28, 22], [40, 8], [26, -6], [24, -22], [-14, 20], [44, -22], [-30, 8]],
    water: [[-48, -30, -36, 14], [4, -6, 16, 2]],
    getij: [[-36, -30, -28, 14]], dijk: [[-28, -30, -22, 14], [-28, 14, -22, 30]],
    bos: [[-18, -26, -6, -18], [20, -26, 34, -20]], steeg: [[22, 0, 30, 2]],
    hoog: [[-14, 0, 3, 'Kurhaus', 'toren'], [20, -14, 3, 'Vredespaleis', 'toren']] };

  // 9 Rotterdam: de Nieuwe Maas, twee bruggen, de haven aan de zuidkant; marine tegen de wal
  const RG1 = [[-9, -5]], RG2 = [[22, 26]];
  K['e-nl-rotterdam'] = { naam: 'Rotterdam', tekst: 'de brede Nieuwe Maas met de Erasmusbrug en de Willemsbrug, havens aan de zuidkant', MX: 60, MZ: 38, bomen: 20,
    basis: [[-42, -14], [44, 14]],
    velden: [[-50, -28], [-30, -26], [-10, -24], [10, -26], [30, -24], [50, -14], [20, 22], [30, 30], [50, 28], [36, 22], [56, 14]],
    water: [].concat(sloot(true, -60, 60, 0, 12, RG1.concat(RG2)), [[-30, 6, -10, 12], [-30, 14, -10, 20], [6, 12, 16, 18]]),
    brug: brugAt(true, 0, RG1).concat(brugAt(true, 0, RG2)), bos: [[-56, -34, -44, -32]],
    hoog: [[-30, -14, 3.5, 'Euromast', 'toren'], [-7, -8, 3, 'Erasmusbrug', 'toren']] };

  // 10 Kinderdijk: twee boezems met molens op de dijk; één doorgang door elke boezem
  K['e-nl-kinderdijk'] = { naam: 'Kinderdijk', tekst: 'de boezems met negentien molens op de dijk, de rivier de Lek erachter', MX: 52, MZ: 30, bomen: 30,
    basis: [[-42, 18], [42, -18]],
    velden: [[-30, 20], [-16, 22], [-6, 18], [14, 18], [30, 20], [50, 16], [20, -20], [-4, -22], [46, -14], [30, -24], [8, -16]],
    water: [].concat(sloot(true, -52, 52, -6.5, 3, [[10, 20]]), sloot(true, -52, 52, 9.5, 3, [[-27, -17]])).concat([[-52, 24, 52, 30]]),
    brug: [[15, -6.5], [-22, 9.5]],
    hoog: [-44, -32, -20, -8, 4, 16, 28, 40].map((x) => [x, -10.5, 2.2, 'Molen', 'toren']).concat([-40, -28, -16, 0, 12, 24, 36].map((x) => [x, 13.5, 2.2, 'Molen', 'toren'])) };

  // 11 Oosterscheldekering: negen kilometer pijlers, Neeltje Jans als eiland in het midden; wad met tij aan de west- en oostkant
  K['e-nl-kering'] = { naam: 'Oosterscheldekering', tekst: 'een kering van negen kilometer met een eiland in het midden en wad dat met het tij komt en gaat', MX: 64, MZ: 24, bomen: 16,
    basis: [[0, 0], [-56, -2], [56, -2]],
    velden: [[-8, -14], [8, 14], [-10, 12], [10, -12], [0, 20], [0, -20], [-40, 0], [40, 0]],
    water: [[-64, 2, -16, 24], [16, 2, 64, 24], [-40, -24, -16, -6], [16, -24, 64, -6]],
    getij: [[-64, -24, -40, -6]], dijk: [[-64, -6, -16, 2], [16, -6, 64, 2]], bos: [[-8, -4, 8, -2]],
    hoog: [[-30, -2, 2.5, 'Pijler', 'toren'], [30, -2, 2.5, 'Pijler', 'toren'], [0, -18, 3, 'Neeltje Jans', 'toren']] };

  // 12 Utrecht: de Oudegracht met werven (smalle paden langs het water), de Domtoren, een singel om het centrum
  K['e-nl-utrecht'] = { naam: 'Utrecht', tekst: 'de Oudegracht met werven, smalle straatjes en de hoge Domtoren', MX: 44, MZ: 30, bomen: 20,
    basis: [[-34, 0], [24, 0]],
    velden: [[-38, -20], [-38, 20], [-20, -22], [-20, 22], [42, -22]],
    water: [].concat(sloot(false, -30, 30, -2, 3, [[-12, -9], [8, 11]]), sloot(true, 8, 40, -17, 1.6, [[22, 26]]), sloot(true, 8, 40, 17, 1.6, [[22, 26]]), sloot(false, -17, -3, 9, 1.6, []), sloot(false, 3, 17, 9, 1.6, []), sloot(false, -17, 17, 40, 1.6, [])),
    steeg: [[-6, -30, -4.5, 30], [-0, -30, 1.5, 30]], wal: [[12, -12, 18, -5], [12, 5, 18, 12], [30, -12, 36, -5], [30, 5, 36, 12]],
    brug: [[-2, -10.5], [-2, 9.5], [24, -17], [24, 17]], bos: [[-44, -2, -38, 2]],
    hoog: [[20, -6, 4, 'Domtoren', 'toren']] };

  // 13 Nijmegen: de Waal met twee bruggen, de stuwwal (heuvelrug) met het Belvédère, vlak rivierenland daarachter
  const NG1 = [[-16, -12]], NG2 = [[20, 24]];
  K['e-nl-nijmegen'] = { naam: 'Nijmegen', tekst: 'de brede Waal met twee bruggen, de heuvelrug van de stad en het vlakke land aan de overkant', MX: 56, MZ: 34, bomen: 40,
    basis: [[-42, 24], [30, -24], [-44, -26]],
    velden: [[-50, 8], [-46, 30], [-24, 28], [-6, 22], [10, 30], [40, 26], [50, 8], [-40, -28], [-12, -26], [8, -14], [50, -20], [-20, -18]],
    water: sloot(true, -56, 56, -6, 10, NG1.concat(NG2)),
    dijk: [[-34, 8, 8, 16], [8, 10, 20, 14]], brug: brugAt(true, -6, NG1).concat(brugAt(true, -6, NG2)), bos: [[-50, 14, -36, 20], [-30, -16, -14, -14]],
    hoog: [[-6, 12, 3.5, 'Belvédère', 'toren'], [-2, -14, 2.5, 'Brugkop', 'toren']] };

  // 14 Maastricht: de Maas met twee bruggen, de oude binnenstad met steegjes, de Hoge Fronten (wallen) en de Sint-Pietersberg
  const MG = [[-3, 6], [14, 21]];
  K['e-nl-maastricht'] = { naam: 'Maastricht', tekst: 'de Maas met de Sint Servaasbrug, oude straatjes, vestingwallen en de berg met zijn grotten', MX: 60, MZ: 34, bomen: 40,
    basis: [[-52, -6], [40, 8], [24, 28]],
    velden: [[-54, 20], [-54, -22], [-30, -4], [-26, 20], [-14, -2], [16, -24], [54, -22], [52, 26], [34, -6], [-34, 6]],
    water: sloot(false, -34, 34, 2, 6, MG),
    wal: [[-44, -22, -42, -9], [-44, 12, -42, 24], [-30, 28, -18, 29.5]], steeg: [[-30, -8, -12, -6], [-30, 4, -14, 6], [-24, 12, -12, 14]],
    dijk: [[0, 22, 60, 34], [26, -2, 60, 4]], brug: brugAt(false, 2, MG), bos: [[40, -30, 56, -26]],
    hoog: [[-18, 0, 3, 'Sint-Servaas', 'toren'], [30, 24, 3.5, 'Fort Sint Pieter', 'toren'], [-6, -10, 2.5, 'Helpoort', 'toren']] };

  // ---------- de missies ----------
  const M = [];
  const KZ = (k, dflt) => (E.keuzes && E.keuzes[k]) || dflt;
  // N1 Medemblik: de gevangen officier. N2 Amsterdam: de zender. N3 Rotterdam: Durk. N4 Kering: Roelofs.
  const brand = (k) => KZ('N1') === 'mee';       // luitenant Brand loopt met je mee
  const zender = (k) => KZ('N2') === 'uit';      // de Westertoren-zender is uitgeschakeld
  const durk = (k) => KZ('N3') === 'mee';        // Durk gaat mee naar Zeeland
  const roelofs = (k) => KZ('N4') === 'mee';     // Roelofs gaat mee naar de Schelde

  M.push({ naam: 'Den Oever', kaart: 'e-nl-oever', geld: 1100, moeilijk: 'makkelijk', silo: false, vij: [BEWIND({ geld: 220, moe: 'licht' })],
    start: [[0, 'toren', 36, -12], [0, 'toren', 30, -14]],
    echt: 'Waar de Afsluitdijk het land op loopt: de Stevinsluizen (1932), en daarachter de Wieringermeer, een polder die pas in 1930 droogviel.',
    tekst: 'Je staat voor het eerst in Holland. De dijk is smal en de Stevinsluizen zijn de enige doorgang: daar passen maar een paar mensen tegelijk. Wie de sluizen houdt, houdt de dijk. Sloop het kamp van het Bewind aan de andere kant van de sluizen.',
    terug: () => 'Kornwerderzand is van ons. Aan het eind van de dijk ligt Holland, en daar wacht het Bewind.',
    stappen: [{ t: 15, wie: 'Tjits', tekst: 'Bosma, ik vang iets raars op. Een vlakke, vriendelijke stem die het over "het peil" heeft. Ik ken die stem.' },
      { t: 70, wie: 'Bauke', tekst: 'Die sluizen hebben meer staal dan het dorp bij elkaar. Laat ze niet in hun handen vallen.' },
      { t: 200, wie: 'Verheul', tekst: 'Een kennisgeving van Landvoogd Verheul: u bevindt zich buiten het peil. Wij verzoeken u vriendelijk terug te keren.' }],
    journaal: () => 'De Stevinsluizen hebben weer eens een invasie overleefd. Ze vragen of het de volgende keer een afspraak kan zijn.' });

  M.push({ naam: 'Enkhuizen', kaart: 'e-nl-enkhuizen', geld: 1000, moeilijk: 'makkelijk', silo: false, vij: [BEWIND({ leger: 'marine', geld: 500, soort: 'svb' })],
    echt: 'Een havenstad aan het IJsselmeer, met de Drommedaris (1540) als poort naar het water, het Zuiderzeemuseum en de Houtribdijk naar Lelystad.',
    tekst: 'Het Bewind komt met schepen. Bouw een Scheepswerf, anders zit je vast in de stad. De Drommedaris staat hoog bij de haven: wie daar zit, ziet de schepen komen. De steegjes zijn voor soldaten en jeeps, niet voor tanks.',
    terug: () => 'Den Oever is vrij. Nu langs het water naar het zuiden.',
    stappen: [{ t: 30, wie: 'Tjits', tekst: 'Schepen! Het Bewind heeft hier een vloot. Ik dacht dat die er alleen voor de mooie foto stond.' },
      { t: 120, wie: 'Bauke', tekst: 'Op het water win je met meer dan een boot. Of met een toren aan de kant.' }],
    journaal: () => 'Enkhuizen meldt een stevig ontbijt voor de bevrijders. Het ontbijt is intussen opgegeten.' });

  M.push({ naam: 'Medemblik', kaart: 'e-nl-medemblik', geld: 1300, moeilijk: 'makkelijk', silo: false, doel: 'fort', fortS: 300, vij: [BEWIND({ geld: 500 }), BEWIND({ leger: 'marine', geld: 500, soort: 'svb' })],
    echt: 'Kasteel Radboud (rond 1288) met muren en een gracht, vlak bij de haven; vroeger vertrok hier de stoomtram naar Hoorn.',
    tekst: 'Je zit in het kasteel. De muren houden tanks buiten, maar de poort aan de zuidkant is de zwakke plek. Houd het kasteel vijf minuten, dan trekken ze zich terug. Het Bewind komt over land én over het water.',
    terug: () => 'Enkhuizen is vrij. Het Bewind wil het kasteel, omdat iedereen er naartoe vlucht.',
    stappen: [{ t: 20, wie: 'Roelofs', tekst: 'Dijkgraaf Roelofs. Ik ken dit kasteel: de gracht staat hoog. Houd de poort, de rest houdt zichzelf.' },
      { t: 140, wie: 'Tjits', tekst: 'Ze sturen ook boten. Van het meer af, en over het land.' },
      { t: 280, wie: 'Tjits', tekst: 'Nog twintig seconden. Ze trekken zich al terug!' }],
    keuze: { id: 'N1', vraag: 'In een kerker zat een luitenant van het Bewind, Brand. Hij zegt dat hij wil praten. Wat doe je?', opties: [
      { w: 'mee', label: 'Neem hem mee', gevolg: 'Brand loopt mee. Hij weet waar de sluizen van Holland bediend worden.' },
      { w: 'terug', label: 'Stuur hem terug', gevolg: 'Brand loopt weg, naar zijn eigen mensen. Hij kijkt nog even om.' }] },
    journaal: (k) => k.N1 === 'mee' ? 'Luitenant Brand is overgelopen. Het Bewind noemt dat "een administratieve vergissing".' : 'Luitenant Brand is teruggestuurd. Het Bewind zegt dat het hem niet kent.' });

  M.push({ naam: 'Alkmaar', kaart: 'e-nl-alkmaar', geld: 1000, moeilijk: 'makkelijk', silo: false, doel: 'konvooi', vij: [BEWIND({ geld: 450 })],
    echt: 'Elke vrijdag in de zomer is hier de kaasmarkt op het Waagplein, bij de Waag; kaasdragers sjouwen de kazen op berries. Grachten en het Noord-Hollandsch Kanaal omringen de stad.',
    tekst: 'Het kaasconvooi moet naar de Waag voor de markt. Op de weg liggen drie bruggen en bij elke brug staat een toren van het Bewind. Vier van de zes busjes moeten aankomen. Stuur eerst je soldaten vooruit.',
    terug: (k) => 'Medemblik hield stand.' + (k.N1 === 'mee' ? ' Brand loopt met je mee en wijst de zwakke bruggen aan.' : ''),
    konvooi: { lading: 'kaas', plaats: 'Alkmaar', n: 6, nodig: 4, start: 150, van: [-50, 0], pad: [[-24, 0], [-6, 0], [22, 0], [44, 0]] },
    start: [[1, 'toren', -22, -4], [1, 'toren', -4, 4], [1, 'toren', 25, -4], [0, 'soldaat', -28, -2], [0, 'raket', -29, 2], [0, 'soldaat', -9, 2.5], [0, 'raket', -10.5, 2.5], [0, 'jeep', 19, 2.5]],
    stappen: [{ t: 10, wie: 'Tjits', tekst: 'Het konvooi vertrekt over vijftig seconden. Zorg dat de bruggen vrij zijn.' },
      { t: 60, wie: 'Bauke', tekst: 'Een kaas van elf kilo is ook een wapen. Zeg ik alleen maar.' },
      { t: 15, als: (k) => k.N1 === 'mee', wie: 'Brand', tekst: 'De toren bij de tweede brug heeft geen zicht op zijn rechterkant. Ga daar langs.' }],
    journaal: () => 'Alkmaar heeft zijn kaasmarkt. De kaas heeft niets gezegd, maar kijkt tevreden.' });

  M.push({ naam: 'Zaanse Schans', kaart: 'e-nl-zaan', geld: 1100, moeilijk: 'makkelijk', silo: false, vij: [BEWIND({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -24, -10], [0, 'toren', -24, 2]],
    echt: 'De Zaanstreek had in de achttiende eeuw honderden windmolens: de eerste industrie van Nederland. Groene houten huizen, De Kat, De Zoeker, en de brede Zaan.',
    tekst: 'Molens zijn hier de hoogste punten. Wie bij een molen staat, schiet verder: zet er soldaten bij. De Zaan heeft een brug en de sloten in de polder hebben maar een plank. Neem hun kamp in.',
    terug: () => 'Alkmaar heeft de kaas. Nu de molens van de Zaan, waar vroeger heel Europa zijn verf en olie haalde.',
    stappen: [{ t: 30, wie: 'Bauke', tekst: 'Ik zag een molen die ik zelf had kunnen bouwen. Hij staat er al driehonderd jaar. Zo hoort het.' },
      { t: 120, wie: 'Tjits', tekst: 'Zes molens, twee aan onze kant. De rest is hun uitkijk.' }],
    journaal: () => 'De molens van de Zaan draaien weer. Ze zeggen dat ze nooit zijn gestopt. Ze hebben alleen even naar de wind gekeken.' });

  M.push({ naam: 'Amsterdam', kaart: 'e-nl-amsterdam', geld: 1300, moeilijk: 'normaal', silo: true, vij: [BEWIND({ geld: 600 }), BEWIND({ leger: 'marine', geld: 500, soort: 'svb' })],
    echt: 'De grachtengordel uit de zeventiende eeuw: Singel, Herengracht, Keizersgracht en Prinsengracht in halve ringen om de Dam, met het IJ erboven en de Amstel erdoorheen. Westertoren: 87 meter.',
    tekst: 'Het hoofdkwartier van het Bewind in de stad zit achter vier grachten. De Westertoren is het hoogste punt van de wijk en zendt voor hen. Het Bewind heeft ook schepen op het IJ en de grachten. Je Raketsilo helpt.',
    terug: (k) => 'De molens zijn van ons.' + (k.N1 === 'mee' ? ' Brand weet dat de zender op de Westertoren hun hele netwerk draagt.' : ''),
    stappen: [{ t: 25, wie: 'Roelofs', tekst: 'Amsterdam staat onder het peil. Alles wat hier staat, staat op palen. Schiet voorzichtig.' },
      { t: 90, wie: 'Tjits', tekst: 'Er staat een zender op de Westertoren. Die stem komt daarvandaan.' },
      { t: 220, wie: 'Verheul', tekst: 'Een kennisgeving: de grachtengordel is een beschermd stadsgezicht. Wij verzoeken u geen gat in het stadsgezicht te schieten.' }],
    keuze: { id: 'N2', vraag: 'De zender op de Westertoren is van jou. Het Bewind praat erover met zijn hele netwerk. Wat doe je?', opties: [
      { w: 'uit', label: 'Zet de zender uit', gevolg: 'De zender zwijgt. Het Bewind in heel Holland is even doof en blind.' },
      { w: 'mee', label: 'Luister mee', gevolg: 'Tjits luistert af. Zij weet nu waar de volgende bevelen vandaan komen.' }] },
    journaal: (k) => k.N2 === 'uit' ? 'De Westertoren zwijgt. Amsterdammers merken het niet: ze praten zelf al genoeg.' : 'Er wordt in Amsterdam meegeluisterd. De zender weet dat nog niet.' });

  M.push({ naam: 'Haarlemmermeer', kaart: 'e-nl-haarlemmermeer', geld: 1300, moeilijk: 'makkelijk', silo: false, vij: [BEWIND({ leger: 'ruimte', geld: 350, soort: 'svl', moe: 'licht', wacht: 400 })],
    start: [[0, 'toren', -30, -5], [0, 'toren', -30, 5], [0, 'toren', -26, 0]],
    echt: 'Het Haarlemmermeer was een groot meer tot de stoomgemalen het tussen 1849 en 1852 leegpompten (Cruquius, Leeghwater, Lijnden). De polder ligt vier meter onder zeeniveau, met de Ringvaart eromheen en Schiphol in het midden.',
    tekst: 'Een kale, vlakke polder: geen bos, geen heuvel, geen schuilplek. Het Bewind heeft springpakken en valcapsules uit de oude loodsen van de Ruimtedienst gehaald, en die komen uit de lucht. Bouw Torens: die schieten ook omhoog.',
    terug: (k) => 'Amsterdam is vrij.' + (k.N2 === 'uit' ? ' Zonder de zender weten ze hier niet precies waar je bent.' : ' Dankzij het afluisteren weet Tjits waar ze aanvallen.'),
    stappen: [{ t: 25, wie: 'Tjits', tekst: 'Dit land lag vroeger onder water. Het is nog steeds het laagste punt van de streek. Dat voelt raar.' },
      { t: 80, wie: 'Bauke', tekst: 'Zonder dekking moet je zorgen dat zij eerst moeten bewegen. Wie rent, verliest.' },
      { t: 15, als: zender, wie: 'Roelofs', tekst: 'Zonder hun zender raken ze de weg kwijt. Dat scheelt je een golf.' },
      { t: 15, als: (k) => k.N2 === 'mee', wie: 'Tjits', tekst: 'Ik hoor ze plannen: capsules, vlak boven de Ringvaart. Zet je torens aan die kant.' }],
    journaal: () => 'Schiphol meldt vertraging. De reden is op dit moment niet te geven, en dat is nieuw.' });

  M.push({ naam: 'Scheveningen en Den Haag', kaart: 'e-nl-scheveningen', geld: 1300, moeilijk: 'makkelijk', silo: false, doel: 'fort', fortS: 360, vij: [BEWIND({ leger: 'marine', geld: 700, soort: 'svb' })],
    echt: 'Den Haag: het Binnenhof, de Hofvijver en het Vredespaleis. Scheveningen: het strand, de pier en het Kurhaus (1885), met duinen eromheen.',
    tekst: 'Het Bewind landt vanaf zee. Bij eb ligt het strand open, bij vloed staat het onder water. De duinen zijn hoog: wie daar staat, schiet verder. Houd de stad zes minuten, tot de regering heeft kunnen vertrekken.',
    terug: () => 'Haarlemmermeer is gewonnen. De Staten moeten weg uit Den Haag voordat de kust valt.',
    stappen: [{ t: 20, wie: 'Roelofs', tekst: 'Eb en vloed zijn hier niet te omzeilen. Ik heb het getij in mijn hoofd: het water komt over een kwartier.' },
      { t: 150, wie: 'Tjits', tekst: 'Schepen voor de pier! Ze willen het strand op.' },
      { t: 330, wie: 'Tjits', tekst: 'Nog dertig seconden, dan is de laatste auto vertrokken.' }],
    journaal: () => 'Den Haag meldt: de Hofvijver is nog steeds nat. Er wordt een onderzoek ingesteld.' });

  M.push({ naam: 'Rotterdam', kaart: 'e-nl-rotterdam', geld: 1400, moeilijk: 'makkelijk', silo: true, vij: [BEWIND({ leger: 'marine', geld: 500, soort: 'svb' })],
    start: [[0, 'toren', -38, -8], [0, 'toren', -46, -8], [0, 'toren', -34, -18]],
    echt: 'De Nieuwe Maas, bijna driehonderd meter breed, met de Erasmusbrug (1996) en de Willemsbrug. Aan de zuidkant: Kop van Zuid en de havens. Euromast: 185 meter.',
    tekst: 'De Maas is breed, en de enige weg naar de overkant zijn twee bruggen. Het Bewind heeft de Marine geleend en vaart op de rivier. Bouw een Scheepswerf en neem de bruggen. De Euromast is het hoogste punt.',
    terug: () => 'Den Haag is veilig. In Rotterdam zit het leger dat de rivier heeft.',
    stappen: [{ t: 20, wie: 'Tjits', tekst: 'Ik hoor Durk op de radio! Hij is hier, op een van die schepen. Hij leeft!' },
      { t: 90, wie: 'Durk', tekst: 'Tjitske, hou je mond en luister. Ze hebben de brug. Wij hebben de rivier. Als jullie de brug nemen, neem ik de rivier.' },
      { t: 200, wie: 'Verheul', tekst: 'Een kennisgeving: de haven van Rotterdam is van essentieel belang voor het peil. Wij verzoeken u niet te schieten op de Maas.' }],
    keuze: { id: 'N3', vraag: 'Durk zegt dat hij met zijn schepen mee kan naar Zeeland, maar dan is de haven van Rotterdam onbewaakt. Wat doe je?', opties: [
      { w: 'mee', label: 'Durk gaat mee naar Zeeland', gevolg: 'Durk vaart mee. Tjits praat er de hele avond over.' },
      { w: 'blijft', label: 'Durk bewaakt de haven', gevolg: 'Durk blijft. De haven blijft in handen van wie er werkt, en de kas wordt gevuld.' }] },
    journaal: (k) => k.N3 === 'mee' ? 'Durk vaart met de bevrijders mee. Tjits heeft de radio een uur lang niet losgelaten.' : 'Durk bewaakt de haven van Rotterdam. Hij zegt dat hij de scheepsrekeningen ook wel eens wil zien.' });

  M.push({ naam: 'Kinderdijk', kaart: 'e-nl-kinderdijk', geld: 1300, moeilijk: 'makkelijk', silo: false, vij: [BEWIND({ geld: 400, soort: 'svl', moe: 'licht' })],
    start: [[0, 'toren', -34, 12], [0, 'toren', -46, 10], [0, 'toren', -30, 18]],
    echt: 'Negentien windmolens uit 1738 en 1740 pompen het water van de Alblasserwaard naar de rivier de Lek, via een boezem. Een werelderfgoed.',
    tekst: 'Twee boezems, vijftien molens en maar één brug over elke boezem; de bruggen liggen schuin tegenover elkaar. Wie een molen heeft, ziet en schiet verder. Het Bewind zit aan de overkant. Houd je kant van de dijk.',
    terug: (k) => 'Rotterdam is van ons.' + (k.N3 === 'blijft' ? ' De haven levert: je begint met meer munten.' : ' Durk is mee, en zijn schepen liggen aan de rivier.'),
    stappen: [{ t: 30, wie: 'Bauke', tekst: 'Een molen draait zonder dat iemand hem aanzet. Dat is mijn soort machine.' },
      { t: 100, wie: 'Roelofs', tekst: 'Dit is de boezem. Dat hoge water is het hele punt: de polder ligt eronder. Schiet niet op een dijk.' },
      { t: 12, als: (k) => k.N3 === 'blijft', doe: 'hulp', hulp: [['oogster', 1], ['soldaat', 3]], wat: 'De havenmensen van Rotterdam sturen hulp', zeg: { wie: 'Durk', tekst: 'De havenmensen sturen je een Turfsteker en wat soldaten. Kleine aanbetaling.' } }],
    journaal: () => 'De molens van Kinderdijk draaien. Een Bewindsofficier wilde er een arresteren. De molen wist van niets.' });

  M.push({ naam: 'Oosterscheldekering', kaart: 'e-nl-kering', geld: 1400, moeilijk: 'normaal', silo: true, doel: 'fort', fortS: 420, vij: [BEWIND({ geld: 400, moe: 'licht' }), BEWIND({ leger: 'marine', geld: 400, moe: 'licht', soort: 'svb' })],
    start: [[0, 'toren', -8, -2], [0, 'toren', 8, -2], [0, 'toren', 0, 8]],
    echt: 'De Oosterscheldekering (1986): negen kilometer lang, vijfenzestig pijlers met tweeënzestig stalen schuiven, gebouwd na de ramp van 1953. Het eiland Neeltje Jans ligt in het midden; de Roggenplaat is zandplaat die met het tij droogvalt.',
    tekst: 'Een storm trekt op. De kering is negen kilometer smal en loopt van twee kanten naar je eiland: het Bewind komt van beide kanten tegelijk. Houd het eiland zeven minuten, dan gaan de schuiven dicht. Wie de pijlers heeft, schiet ver.',
    terug: (k) => 'Kinderdijk is van ons.' + (k.N3 === 'mee' ? ' Durk legt zijn schepen aan de zuidkant.' : '') + ' Verheul wil de kering in zijn handen, omdat wie de kering heeft, de Randstad heeft.',
    stappen: [{ t: 15, wie: 'Roelofs', tekst: 'De storm trekt aan. Over zeven minuten gaan de schuiven dicht. Houd het eiland tot dan.' },
      { t: 180, wie: 'Verheul', tekst: 'Een kennisgeving, vriendelijk bedoeld: wij zullen de kering zelf sluiten. Wij verzoeken u dit niet te beletten.' },
      { t: 380, wie: 'Tjits', tekst: 'Nog veertig seconden. De schuiven zakken al. Houd vol!' },
      { t: 20, als: durk, doe: 'hulp', hulp: [['soldaat', 4], ['raket', 3], ['jeep', 2]], wat: 'Durk stuurt mariniers over de dijk', zeg: { wie: 'Durk', tekst: 'Mariniers voor jou, Bosma. Die komen over de dijk. Het schip kan het water niet op.' } }],
    keuze: { id: 'N4', vraag: 'Roelofs vraagt: de Schelde loopt door tot Antwerpen en ze zijn daar slecht beschermd. Gaat haar team mee?', opties: [
      { w: 'mee', label: 'Roelofs gaat mee', gevolg: 'Roelofs pakt haar laarzen. "Water is overal hetzelfde," zegt ze.' },
      { w: 'blijft', label: 'Roelofs houdt de dijken', gevolg: 'Roelofs blijft, op haar eigen dijk. "Iemand moet het peil bewaken," zegt ze.' }] },
    journaal: (k) => k.N4 === 'mee' ? 'De schuiven gingen dicht. Roelofs gaat mee naar de Schelde.' : 'De schuiven gingen dicht. Roelofs blijft bij haar dijken.' });

  M.push({ naam: 'Utrecht', kaart: 'e-nl-utrecht', geld: 0, moeilijk: 'makkelijk', silo: false, doel: 'commando', vij: [BEWIND({ geld: 100, soort: 's', moe: 'licht' })],
    echt: 'De Domtoren (112 meter) is de hoogste kerktoren van het land; het schip van de kerk stortte in 1674 in tijdens een storm, daarom ligt de Domtoren los van de kerk. De Oudegracht heeft werven: lage paden langs het water, onder het straatniveau.',
    tekst: 'Geen basis, alleen je ploeg. Het hoofdkwartier van het Bewind zit bij de Domtoren, achter de singel en een muur van huizen. Kom binnen via de werven langs de Oudegracht: tanks kunnen daar niet door, soldaten en een mortier wel.',
    terug: () => 'De Kering is gehouden. Nu het hart van het land, en een klus voor een klein team.',
    troep: [['sluip', 3], ['soldaat', 8], ['raket', 6], ['jeep', 2], ['mortier', 1]],
    start: [[1, 'toren', 22, -2], [1, 'toren', 14, 8]],
    stappen: [{ t: 20, wie: 'Tjits', tekst: 'Er is een werf aan elke kant van het water. Ze zijn smal, en zij zijn niet de enigen die er langs kunnen.' },
      { t: 100, als: (k) => k.N1 === 'mee', wie: 'Brand', tekst: 'Het hoofdkwartier is binnen drie minuten te leeg als je de wacht bij de poort uitschakelt.' },
      { t: 150, wie: 'Bauke', tekst: 'Een toren die je alleen van bovenaf ziet. Hij ziet jou ook.' }],
    journaal: () => 'De Dom staat nog en de Domtoren is nog hoog. Er is een gat in een muur dat er morgen een deur van maakt.' });

  M.push({ naam: 'Nijmegen', kaart: 'e-nl-nijmegen', geld: 1300, moeilijk: 'normaal', silo: false, vij: [BEWIND({ geld: 500 }), BEWIND({ geld: 400 })],
    start: [[0, 'toren', -36, 18], [0, 'toren', -30, 28], [0, 'toren', -46, 16]],
    echt: 'Nijmegen is een van de oudste steden van het land; de Waal is hier zeker driehonderd meter breed. De Waalbrug (1936) en de Prins Willem-Alexanderbrug (2013) zijn de twee oversteken. De stad ligt op een stuwwal: een heuvelrug uit de ijstijd, met het Belvédère erop.',
    tekst: 'Twee legers van het Bewind, aan twee bruggen. De heuvelrug aan jouw kant is hoog: wie daar staat, schiet ver over de rivier. Neem de bruggen en sloop ze allebei. Ze vertrouwen elkaar niet.',
    terug: (k) => 'Utrecht is vrij.' + (k.N2 === 'mee' ? ' Dankzij het afluisteren weet Tjits waar de bruggen bewaakt worden.' : ''),
    stappen: [{ t: 30, wie: 'Tjits', tekst: 'Zij praten niet met elkaar. Het zijn twee kampen en dat zie je aan de manier waarop ze de bruggen verdelen.' },
      { t: 120, wie: 'Bauke', tekst: 'Ik kijk naar die brug en zie alleen rekenwerk. Zo\'n brug houdt niet van een tank erop.' }],
    journaal: () => 'In Nijmegen lopen duizenden mensen mee in de Vierdaagse, maar dit jaar niet. Dit jaar lopen ze ergens anders.' });

  M.push({ naam: 'Maastricht', kaart: 'e-nl-maastricht', geld: 1600, moeilijk: 'makkelijk', silo: true, vij: [BEWIND({ geld: 450, silo: false, moe: 'licht', soort: 's' }), BEWIND({ geld: 350, silo: false, moe: 'licht', soort: 's' })],
    start: [[0, 'toren', -46, -2], [0, 'toren', -46, -10]],
    echt: 'De Sint Servaasbrug over de Maas (dertiende eeuw, de oudste brug van het land), de Helpoort (dertiende eeuw), het Vrijthof, de vestingwallen en de Sint-Pietersberg met een netwerk van grotten en Fort Sint Pieter. De zuidelijkste grote stad van Nederland.',
    tekst: 'Landvoogd Verheul zit hier zelf, in Fort Sint Pieter op de berg. Het Bewind heeft de oude stad vol gezet en de Maas heeft maar twee bruggen. Neem de stad, dan de berg. Dit is de laatste stad van Nederland.',
    terug: (k) => 'Nijmegen is vrij.' + (k.N4 === 'mee' ? ' Roelofs en haar team wachten aan de Maas.' : ' Roelofs stuurt haar laatste dijkwachters.'),
    stappen: [{ t: 20, wie: 'Roelofs', tekst: 'De Maas komt uit het zuiden. Daar liggen de laatste sluizen van Nederland. Wie ze heeft, heeft het peil.' },
      { t: 120, wie: 'Verheul', tekst: 'Een laatste kennisgeving, Bosma. Het peil wordt niet door mij bepaald, maar door iets dat ouder is dan ik. U zult het zien.' },
      { t: 260, als: (k) => k.N1 === 'mee', wie: 'Brand', tekst: 'Verheul heeft zijn bevelen niet zelf geschreven. Ze komen van ver. Uit het zuiden, uit het buitenland.' },
      { t: 15, als: (k) => k.N4 === 'mee', doe: 'hulp', hulp: [['soldaat', 4], ['jeep', 2], ['raket', 3]], wat: 'Roelofs stuurt dijkwachters', zeg: { wie: 'Roelofs', tekst: 'Dijkwachters voor jou. Ze kennen elk poortje van de stad.' } }],
    journaal: () => 'Maastricht is vrij en Nederland ook. De laatste kennisgeving van Verheul is niet beantwoord.' });

  // ---------- ronde 2: landschapsdetail (wegen, bosjes, herkenningspunten) ----------
  const MET = (id, o) => { for (const k of Object.keys(o)) K[id][k] = (K[id][k] || []).concat(o[k]); };
  MET('e-nl-oever', { weg: [[-52, -13.6, 52, -12.4]], bos: [[-30, 12, -18, 16], [20, 18, 34, 22]] });
  MET('e-nl-enkhuizen', { weg: [[-48, 12.5, 48, 13.5]], bos: [[30, 14, 44, 20]] });
  MET('e-nl-medemblik', { weg: [[-42, 20.5, 42, 21.5], [-1, 15, 1, 28]], bos: [[-40, -26, -30, -20], [22, 4, 30, 10]] });
  MET('e-nl-zaan', { weg: [[-46, -20, 46, -19]], bos: [[30, -28, 44, -24]] });
  MET('e-nl-scheveningen', { weg: [[-20, -1, 48, 1]], bos: [[30, 10, 44, 16]] });
  MET('e-nl-amsterdam', { weg: [[-60, 30, 60, 31.5], [-1, -14, 1, 40]] });
  MET('e-nl-rotterdam', { weg: [[-60, -32, 60, -30.5], [-60, 30, 60, 31.5]], bos: [[-20, 26, -8, 34]] });
  MET('e-nl-kinderdijk', { weg: [[-52, 1, 52, 2.4], [-52, -2, 52, -0.8]], bos: [[10, 24, 24, 28]] });
  MET('e-nl-kering', { weg: [[-64, -3.2, 64, -1.8]] });
  MET('e-nl-utrecht', { weg: [[-44, 22, 44, 23.2]], bos: [[30, 22, 42, 28]] });
  MET('e-nl-nijmegen', { weg: [[-56, 18.5, 56, 19.8]], bos: [[20, 22, 34, 28]] });
  MET('e-nl-maastricht', { weg: [[-60, 12, -34, 13.2]], bos: [[-60, 26, -48, 32]] });

  E.registreer({ deel: 2, titel: 'Nederland', kaarten: K, missies: M, opKeuzes(k) { E.keuzes = k; } });
})();
