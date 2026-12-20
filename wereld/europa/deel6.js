// europa/deel6.js -- Havenoorlog Europa, DEEL 6: EILANDEN EN SCANDINAVIE (14 missies). Alleen gegevens; de motor rekent en tekent.
// Verhaal: het signaal springt over zee. In Engeland en Ierland staat het ritme op torens, op IJsland in het warme water, in
// Scandinavie op poolmasten. Aan de Noordkaap houdt het op. Nieuwe stemmen: Harriet Moss (sluiswachter Theems), Fergus MacLeod (doedelzakspeler),
// Siobhan Doyle (archivaris, Dublin), Sigrun (geoloog, IJsland), Ola (visser, Bergen), Astrid (veerschipper, Stockholm), Ilmari (bosbouwer, Finland),
// Eirik (poolgids, Tromso). Vier keuzes: E1 (Londen), E2 (Reykjavik), E3 (Stockholm), E4 (Tromso). Feiten uit eigen kennis, niet online nagekeken.
(function () {
  'use strict';
  const E = window.EUROPA_DELEN; if (!E) return;
  const UK = (o) => Object.assign({ leger: 'land', volk: 'uk' }, o), NO = (o) => Object.assign({ leger: 'land', volk: 'no' }, o), SE = (o) => Object.assign({ leger: 'land', volk: 'se' }, o), FI = (o) => Object.assign({ leger: 'land', volk: 'fi' }, o);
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

  K['e-uk-dover'] = { naam: 'Dover', tekst: 'witte krijtrotsen boven een smalle zee, een kasteel op de heuvel en een haven vol veerboten', MX: 58, MZ: 34, bomen: 14,
    basis: [[-40, -8], [32, 12]],
    velden: [[-52, -24], [-38, -22], [-24, -24], [-8, -22], [8, -24], [24, -22], [42, -20], [-50, 2], [-30, 6], [-10, 6], [40, 4]],
    water: [[-60, 22, 60, 36]], dijk: [[-60, 16, 60, 22]], weg: [[-60, -4, 60, -2.8]], bos: [[-60, -34, -52, -28]],
    hoog: [[10, 4, 3.5, 'Kasteel', 'toren'], [-14, 10, 2.5, 'Romeinse vuurtoren', 'toren']] };
  const TH = [[-30, -22], [0, 10], [30, 40]];
  K['e-uk-londen'] = { naam: 'Londen', tekst: 'een brede rivier met bruggen en een kering, een oude burcht, een klokkentoren en rijen baksteenhuizen', MX: 60, MZ: 36, bomen: 18,
    basis: [[-46, -16], [38, 20], [-30, 26]],
    velden: [[-54, -28], [-40, -26], [-24, -24], [-8, -26], [8, -24], [24, -26], [44, -24], [-50, -8], [-18, -10], [46, -10], [-44, 26]],
    water: sloot(true, -60, 60, 6, 8, TH), brug: brugAt(true, 6, TH), dijk: [[-60, 10, 60, 11]], weg: [[-60, -14, 60, -12.8]], bos: [[44, 28, 58, 34]],
    hoog: [[6, -6, 3.5, 'Tower Bridge', 'toren'], [-26, 16, 3, 'Klokkentoren', 'toren']] };
  K['e-uk-stonehenge'] = { naam: 'Stonehenge', tekst: 'een open vlakte met een cirkel van grote stenen en lage grafheuvels onder een brede hemel', MX: 56, MZ: 34, bomen: 8,
    basis: [[-40, 0], [30, 10]],
    velden: [[-48, -22], [-34, -20], [-34, 20], [-18, -26], [-18, 24], [14, -24], [20, 22], [40, -14], [46, 20], [-8, 18]],
    wal: [[-8, -1, -6, 1], [6, -1, 8, 1], [-1, -8, 1, -6], [-1, 6, 1, 8], [-6, -6, -4, -4], [4, 4, 6, 6], [-6, 4, -4, 6], [4, -6, 6, -4]],
    dijk: [[-20, -20, -8, -14], [14, 12, 26, 18]], weg: [[-56, -1, 56, 1]], bos: [[-56, 28, -46, 34]],
    hoog: [[0, 0, 3, 'Steencirkel', 'toren'], [-30, -8, 2, 'Grafheuvel', 'toren']] };
  K['e-uk-edinburgh'] = { naam: 'Edinburgh', tekst: 'een kasteel op een vulkanische rots, een lange steile straat vol steegjes en een park waar ooit een meer lag', MX: 56, MZ: 34, bomen: 20,
    basis: [[-42, 10], [34, -6]],
    velden: [[-50, -22], [-34, -24], [-20, -26], [-48, 24], [-30, 26], [-14, 20], [2, 24], [18, 22], [28, -24], [46, 16], [44, -22]],
    water: [[-28, -14, -14, -4]], dijk: [[-10, -6, 10, 6]], steeg: [[8, -3, 48, -1], [8, 2, 48, 4]], weg: [[-56, 14, 56, 15.2]], bos: [[-56, -34, -48, -28]],
    hoog: [[0, 0, 4, 'Kasteel', 'toren'], [44, 6, 2.5, 'Paleis', 'toren']] };
  const DU = [[-6, 6], [18, 26]];
  K['e-ie-dublin'] = { naam: 'Dublin', tekst: 'een brede rivier met bruggen, een oude universiteit met een boek van duizend jaar en rijen rode baksteenhuizen', MX: 56, MZ: 34, bomen: 20,
    basis: [[-44, -8], [46, 14]],
    velden: [[-52, -26], [-38, -24], [-24, -26], [-48, 8], [-32, 12], [-20, 22], [-44, 26], [-14, -10], [-10, 18], [26, -16], [34, 24]],
    water: sloot(false, -34, 34, 0, 6, DU), brug: brugAt(false, 0, DU), dijk: [[3, -34, 5, 34]], weg: [[-56, -1, -3, 0.2]], bos: [[44, -34, 54, -28]],
    hoog: [[-16, 6, 3, 'Universiteit', 'toren'], [14, -8, 2.5, 'Brug', 'toren']] };
  K['e-is-reykjavik'] = { naam: 'Reykjavik', tekst: 'een noordelijke kuststad met bonte daken, een kerk die op basaltzuilen lijkt en warme bronnen die dampen in de kou', MX: 60, MZ: 36, bomen: 6,
    basis: [[-40, -8], [30, 12]],
    velden: [[-52, -26], [-36, -26], [-20, -24], [-4, -24], [12, -22], [-50, 2], [-30, 6], [-10, 4], [44, -6], [46, 8], [30, -14]],
    water: [[-60, 22, 60, 36], [-20, -10, -10, -4]], wal: [[24, -34, 40, -22]], dijk: [[-60, 18, 60, 22]], weg: [[-60, -2, 60, -0.8]], bos: [],
    hoog: [[-6, 4, 4, 'Basaltkerk', 'toren'], [20, -8, 3, 'Warmwatertank', 'toren']] };
  K['e-no-bergen'] = { naam: 'Bergen', tekst: 'een haven met rijen houten kaden uit de tijd van de Hanze, zeven steile bergen en een fjord waar het altijd regent', MX: 56, MZ: 34, bomen: 40,
    basis: [[-42, 4], [30, 0]],
    velden: [[-50, -18], [-36, -16], [-22, -14], [-6, -18], [10, -16], [24, -20], [44, -16], [-48, 12], [-32, 14], [-14, 10], [40, 12]],
    water: [[-60, 20, 60, 36]], wal: [[-60, -34, 60, -26]], dijk: [[-10, -24, 20, -12]], steeg: [[-12, 12, 8, 14], [-12, 8, 8, 10]], weg: [[-60, 0, 60, 1.2]], bos: [[-60, 24, -50, 28]],
    hoog: [[-2, 16, 3, 'Houten kade', 'toren'], [30, -22, 2.5, 'Bergstation', 'toren']] };
  K['e-no-oslo'] = { naam: 'Oslo', tekst: 'een diepe fjord in het zuiden, een oude vesting aan het water en een skischans op een heuvel erboven', MX: 58, MZ: 34, bomen: 36,
    basis: [[-42, -6], [34, 4]],
    velden: [[-52, -22], [-38, -20], [-22, -16], [-6, -18], [10, -14], [26, -18], [44, -14], [-50, 8], [-30, 10], [-8, 6], [46, 12]],
    water: [[-60, 20, 60, 36]], wal: [[6, 10, 12, 16]], dijk: [[-30, -34, 30, -26]], weg: [[-60, 14, 60, 15.2]], bos: [[-60, 24, -52, 30]],
    hoog: [[9, 13, 3, 'Vesting', 'toren'], [-20, -30, 3.5, 'Skischans', 'toren']] };
  const ST = [[-30, -22], [0, 8], [28, 36]];
  K['e-se-stockholm'] = { naam: 'Stockholm', tekst: 'een stad op eilanden, bruggen over vaarten, een oude binnenstad met smalle straatjes en een stadhuis van rode baksteen', MX: 60, MZ: 36, bomen: 24,
    basis: [[-44, -16], [30, 22]],
    velden: [[-54, -28], [-40, -26], [-24, -24], [-8, -26], [8, -24], [24, -26], [44, -24], [-50, -4], [-30, -10], [-12, -8], [46, -6]],
    water: sloot(true, -60, 60, 8, 10, ST), brug: brugAt(true, 8, ST), steeg: [[-6, 14, 12, 16]], dijk: [[-60, 13, 60, 14]], weg: [[-60, -14, 60, -12.8]], bos: [[-60, 30, -52, 36]],
    hoog: [[2, 18, 3, 'Oude stad', 'toren'], [-20, -6, 3, 'Stadhuis', 'toren']] };
  K['e-se-visby'] = { naam: 'Visby', tekst: 'een Hanzestad op een eiland in de Oostzee, binnen een lange stenen muur met ronde torens en kerkruines', MX: 56, MZ: 34, bomen: 16,
    basis: [[-44, 0], [4, 2]],
    velden: [[-50, -22], [-36, -26], [-34, 22], [-50, 14], [-14, -30], [-10, 24], [-40, -10], [-30, 8], [16, -31], [18, 24]],
    water: [[-60, 28, 60, 36]], wal: boog(0, 0, 22, 3, 0, 360, [[160, 200], [-20, 20]]), dijk: [[-60, 26, 60, 28]], weg: [[-56, -1, -26, 0.6]], bos: [[44, -34, 54, -28]],
    hoog: [[-18, 0, 3, 'Stadspoort', 'toren'], [6, -6, 3, 'Kerkruine', 'toren']] };
  K['e-fi-helsinki'] = { naam: 'Helsinki', tekst: 'een stad aan de zee met een witte kathedraal boven een plein en een eilandfort tegenover de haven', MX: 58, MZ: 34, bomen: 24,
    basis: [[-40, -8], [28, 8]],
    velden: [[-52, -24], [-36, -24], [-20, -22], [-4, -22], [12, -22], [28, -22], [46, -20], [-50, 2], [-30, 4], [-10, 2], [44, 6]],
    water: [[-60, 18, 60, 36]], wal: [[-6, 12, 6, 16]], dijk: [[-60, 16, 60, 18]], weg: [[-60, -1, 60, 0.2]], bos: [[-60, -34, -50, -28]],
    hoog: [[-10, 4, 4, 'Witte Kathedraal', 'toren'], [0, 14, 2.5, 'Eilandfort', 'toren']] };
  const RO = [[-4, 4]];
  K['e-fi-rovaniemi'] = { naam: 'Rovaniemi', tekst: 'een stad bij de poolcirkel, een brede rivier, eindeloos bos en een schemering die niet echt donker wordt', MX: 56, MZ: 34, bomen: 70, nacht: true,
    basis: [[-42, -10], [30, 8]],
    velden: [[-50, -24], [-36, -26], [-22, -22], [-48, 8], [-34, 14], [-20, 22], [-48, 26], [-14, -8], [28, -22], [46, -10], [42, 22]],
    water: sloot(false, -34, 34, -4, 8, RO), brug: brugAt(false, -4, RO), bos: [[-56, -34, -40, -28], [-56, 28, -40, 34], [14, 14, 30, 24], [36, -34, 52, -26], [34, 28, 54, 34]], weg: [[-56, 0, -10, 1.2]],
    hoog: [[0, -12, 3, 'Poolcirkelpaal', 'toren'], [22, 0, 2.5, 'Dorp', 'toren']] };
  const TR = [[-6, 6]];
  K['e-no-tromso'] = { naam: 'Tromsø', tekst: 'een stad boven de poolcirkel op een eiland, een brug over de fjord en een kerk van gehoekte glasplaten onder een groen noorderlicht', MX: 56, MZ: 34, bomen: 16, nacht: true,
    basis: [[-44, -12], [12, 10]],
    velden: [[-50, -26], [-36, -26], [-22, -24], [-50, 4], [-34, 10], [-20, 6], [-48, 24], [-36, 28], [-10, -20], [26, -14], [34, 20]],
    water: sloot(false, -34, 34, 0, 10, TR), brug: brugAt(false, 0, TR), wal: [[-60, -34, -52, -28]], dijk: [[5, -34, 8, 34]], weg: [[-56, -1, -8, 0.2]], bos: [[44, 20, 54, 30]],
    hoog: [[14, -6, 4, 'IJszeekathedraal', 'toren'], [-24, 14, 2.5, 'Poolmuseum', 'toren']] };
  K['e-no-noordkaap'] = { naam: 'Noordkaap', tekst: 'een kale rots aan de rand van Europa, steile kliffen boven een zee waar de zon in de zomer niet ondergaat', MX: 60, MZ: 36, bomen: 4, nacht: true,
    basis: [[-44, -14], [34, 4], [-8, 10]],
    velden: [[-54, -28], [-38, -26], [-22, -24], [-6, -26], [10, -24], [26, -24], [44, -22], [-52, -2], [-30, -6], [-14, 2], [46, -4]],
    water: [[-60, 24, 60, 36]], dijk: [[-60, 18, 60, 24]], wal: [[18, -12, 24, -6]], weg: [[-60, -1, 60, 0.2]], bos: [],
    hoog: [[0, 2, 4, 'Wereldbol', 'toren'], [-24, 10, 2.5, 'Bezoekerscentrum', 'toren']] };

  // ---------- de missies ----------
  const M = [];
  const dicht = (k) => k.E1 === 'dicht', stoom = (k) => k.E2 === 'stoom', veer = (k) => k.E3 === 'veer', licht = (k) => k.E4 === 'licht';
  const EK = [['soldaat', 4], ['tank', 1]];
  const M0 = (naam, o) => Object.assign({ naam, geld: 1400, moeilijk: 'makkelijk', silo: false }, o);

  M.push(M0('Dover', { kaart: 'e-uk-dover', geld: 1500, vij: [UK({ leger: 'marine', geld: 450, moe: 'licht', soort: 'svb' })],
    start: [[0, 'toren', -30, -6], [0, 'toren', -30, 2]],
    echt: 'De krijtrotsen van Dover zijn tot ongeveer honderd meter hoog. Op de heuvel staat een kasteel, met daarbij een Romeinse vuurtoren (bijna tweeduizend jaar oud). Op het smalste punt is het Kanaal ongeveer dertig kilometer breed, en Dover is een van de drukste veerhavens van Europa.',
    tekst: 'Je bent over zee. Het Bewind heeft schepen voor de kust en wil de witte klif in handen. De klif geeft wie erop staat extra bereik. Bouw torens aan het water, houd de heuvel en neem hun werf.',
    terug: () => 'Venetie is vrij. Het signaal sprong over zee, naar de overkant van het Kanaal, naar de witte rotsen.',
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Witte rotsen. Ik had gedacht dat het een gedicht was, maar het is gewoon krijt. Ik zeg: het ziet er prachtig uit en het is lastig om op te klimmen.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme komt van de overkant, van de klif. Er staat een mast naast het kasteel, helemaal wit gespoten.' },
      { t: 240, wie: 'Pim', tekst: 'Schepen voor de kust! Ze schieten op de haven. Zet iets zwaars aan het water.' }],
    gebeurt: [
      { t: 90, soort: 'kolom', van: [-56, -4], kinds: [['soldaat', 3], ['raket', 1]], wat: 'Veerbootmensen komen' },
      { t: 160, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 230, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de weg naar het kasteel! Een groep met een tank erbij.' } },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 4]], afstand: 9 }],
    journaal: () => 'Dover is vrij. Een veerbootkapitein zegt dat hij zo lang niet over het Kanaal is geweest dat hij de overkant niet meer herkende.' }));

  M.push(M0('Londen', { kaart: 'e-uk-londen', geld: 1700, silo: true, vij: [UK({ geld: 450, silo: false, moe: 'licht', soort: 's' }), UK({ geld: 350, silo: false, moe: 'licht', soort: 's' })],
    start: [[0, 'toren', -38, -14], [0, 'toren', -38, -22]],
    echt: 'De Theems loopt dwars door Londen. De Tower Bridge (1894) heeft twee beweegbare delen voor schepen; de Tower of London (begonnen rond 1078) was een burcht, gevangenis en schatkamer. Stroomafwaarts ligt de Theemskering (1982), een stel grote beweegbare poorten tegen stormvloed.',
    tekst: 'De Theems met drie bruggen en twee kampen van het Bewind. Harriet Moss beheert de kering en vraagt: de kering dichtzetten tegen het Bewind, of open houden voor de handel. Neem de bruggen, dan de kampen.',
    terug: () => 'Dover is vrij. De weg loopt landinwaarts naar de rivier, naar een stad die altijd bij het water begon.',
    keuze: { id: 'E1', vraag: 'Harriet Moss kan de Theemskering sluiten. Zet je haar dicht tegen de schepen van het Bewind, of laat je hem open voor de handel?', opties: [
      { w: 'dicht', label: 'Zet de kering dicht', gevolg: 'De rivier is af. Het Bewind raakt stroomafwaarts vast, maar de handel moet wachten.' },
      { w: 'open', label: 'Laat hem open', gevolg: 'De rivier blijft open. Handel en vijand kunnen allebei door, en Harriet houdt haar ogen open.' }] },
    stappen: [{ t: 10, wie: 'Harriet', tekst: 'Harriet Moss, sluiswachter. Ik beheer de kering, en dat betekent dat ik elke dag naar de zee kijk en hoop dat ze niet komt.' },
      { t: 110, wie: 'Pim', tekst: 'De Tower Bridge gaat open voor schepen. Ik had me altijd voorgesteld dat het geluid iets heroisch zou hebben. Het klinkt als een grote deur.' },
      { t: 250, wie: 'Verheul', tekst: 'Een kennisgeving. U hebt het water overgestoken, Bosma. Het peil ook. Er is geen kant die droog blijft.' },
      { t: 15, als: dicht, wie: 'Harriet', tekst: 'De kering is dicht. De rivier staat stil. Voor het eerst in mijn leven hoor ik Londen echt.' }],
    gebeurt: [
      { t: 100, soort: 'golf', kinds: [['soldaat', 5], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Vanaf de brug! Ze komen in een rij, ik tel er negen.' } },
      { t: 170, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['jeep', 3]], van: [50, 30] },
      { t: 240, soort: 'rooftocht', kinds: [['jeep', 3]] },
      { t: 310, soort: 'hinderlaag', kinds: [['soldaat', 5], ['raket', 2]], afstand: 10 }],
    journaal: (k) => k.E1 === 'dicht' ? 'De Theemskering is dicht en Londen is stil. Harriet zegt dat de stad alleen op dit uur van de dag ontspannen is.' : 'De Theems blijft open. Harriet zegt dat een rivier die dichtgaat nooit helemaal terugkomt.' }));

  M.push(M0('Stonehenge', { kaart: 'e-uk-stonehenge', doel: 'fort', fortS: 300, vij: [UK({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -32, -4], [0, 'toren', -32, 4]],
    echt: 'Stonehenge is een cirkel van grote stenen op de vlakte van Salisbury, gebouwd in fasen tussen zo\'n 3000 en 2000 voor Christus. De grootste stenen wegen enkele tientallen tonnen. Waarom ze er staan weet niemand zeker; sommige stenen zijn over lange afstanden aangevoerd.',
    tekst: 'Een open vlakte met een cirkel van stenen en lage grafheuvels. Het Bewind komt vanuit het oosten. Houd de cirkel vijf minuten tot de zon op is. De stenen geven dekking en de grafheuvels extra bereik.',
    terug: (k) => 'Londen is vrij.' + (k.E1 === 'dicht' ? ' De kering zit dicht: het Bewind kon niet via de rivier.' : ' De rivier bleef open: het Bewind komt ook over land.') + ' Westwaarts, naar een vlakte met een oude cirkel.',
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Een cirkel van stenen die niemand heeft uitgelegd. Ik zeg: soms hoeft een verhaal niet af te zijn om waar te zijn.' },
      { t: 130, wie: 'Tjits', tekst: 'Het ritme komt uit de grond onder de cirkel. Geen mast, geen toren. Het is alsof de stenen zelf klinken.' },
      { t: 280, wie: 'Pim', tekst: 'Nog een halve minuut tot zonsopgang. Hou de cirkel.' }],
    gebeurt: [
      { t: 70, soort: 'golf', kinds: [['soldaat', 4]], schaal: false, zeg: { wie: 'Pim', tekst: 'Eerste groep, vanuit het oosten. Over de weg.' } },
      { t: 150, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 220, soort: 'golf', kinds: [['tank', 1], ['soldaat', 3]], schaal: false },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 8 }],
    journaal: () => 'De zon komt op over de steencirkel. Een gids zegt dat dit het eerste moment in vijf duizend jaar is dat hier iemand stilstond zonder reden.' }));

  M.push(M0('Edinburgh', { kaart: 'e-uk-edinburgh', vij: [UK({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, 8], [0, 'toren', -34, 14]],
    echt: 'Edinburgh heeft een kasteel op een rots van uitgedoofde vulkaan. De Royal Mile loopt van het kasteel naar het paleis Holyrood, met aan weerszijden smalle steegjes (closes). Op de plek van het huidige park lag vroeger een meer.',
    tekst: 'Het kasteel op zijn rots en de lange straat naar het paleis. De steegjes zijn te smal voor zware voertuigen. Fergus MacLeod, doedelzakspeler, kent elke steeg. Neem de rots, houd het park en sloop hun kamp.',
    terug: () => 'Stonehenge houdt stand. Naar het noorden, naar een stad op een rots.',
    stappen: [{ t: 8, wie: 'Fergus', tekst: 'Fergus MacLeod, doedelzakspeler. Ik loop elke ochtend de Mile op en speel. Het Bewind verstaat de muziek niet, maar de stad wel.' },
      { t: 110, wie: 'Pim', tekst: 'Een kasteel op een vulkaan. Ik zeg: de bouwers dachten vooruit. Een aanvaller moet omhoog en ziet zijn tegenstander van beneden.' },
      { t: 230, wie: 'Fergus', tekst: 'Hoor je dat? De doedelzak klinkt hier over de hele rots. Dat is geen toeval, dat is een trommel.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[8, 8], [30, 8]] },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 190, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de Mile! Een groep met een tank erbij.' } },
      { t: 270, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Edinburgh heeft zijn rots terug. Fergus speelt voor het kasteel, en een toerist klapt ongelovig.' }));

  M.push(M0('Dublin', { kaart: 'e-ie-dublin', geld: 1000, doel: 'konvooi', vij: [UK({ geld: 250, moe: 'licht' })],
    echt: 'In de bibliotheek van Trinity College in Dublin ligt het Book of Kells, een rijk versierd handschrift van de evangelien uit rond het jaar 800. De Liffey loopt door de stad met veel bruggen; de Ha\'penny Bridge (1816) was ooit een tolbrug.',
    tekst: 'Een konvooi met boeken en handschriften moet naar de universiteit: drie van de zes wagens moeten aankomen. De rivier heeft een enkele brug op het pad. Siobhan Doyle, archivaris, rijdt mee en kent de weg. Houd de brug vrij.',
    terug: () => 'Edinburgh is vrij. Over de zee naar Ierland, naar een stad aan een rivier met een boek van duizend jaar.',
    konvooi: { lading: 'boeken', plaats: 'Dublin', n: 6, nodig: 3, start: 140, van: [-52, 0], pad: [[-30, 0], [-8, 0], [12, 0], [26, 0]] },
    start: [[1, 'toren', 16, 12], [1, 'toren', -14, -12], [0, 'soldaat', -30, -2], [0, 'raket', -31, 2], [0, 'soldaat', -10, 2.5], [0, 'raket', -11.5, 2.5], [0, 'jeep', 16, 2.5]],
    stappen: [{ t: 10, wie: 'Siobhan', tekst: 'Siobhan Doyle, archivaris. Het Book of Kells is zo kostbaar dat niemand het mag aanraken. Gelukkig vervoeren we vandaag alleen de kopieen.' },
      { t: 90, wie: 'Pim', tekst: 'Een konvooi van boeken. Het ziet eruit als een begrafenis, tot je de kaften ziet. Ik zeg: verdedig het alsof het geld is.' },
      { t: 210, wie: 'Siobhan', tekst: 'Een boek dat verloren gaat, is voor altijd weg. Een brug die kapotgaat, wordt opnieuw gebouwd. Kies maar.' }],
    gebeurt: [
      { t: 60, soort: 'kolom', van: [-56, 8], kinds: [['soldaat', 3], ['jeep', 1]], wat: 'Studenten komen te hulp' },
      { t: 200, soort: 'golf', kinds: [['soldaat', 4], ['jeep', 1]], zeg: { wie: 'Tjits', tekst: 'Ze komen van de overkant, naar de brug. Houd de rivieroever vrij.' } },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 9 }],
    journaal: () => 'De boeken zijn in Trinity. Een student zegt dat hij ze nog nooit zo stil had zien liggen.' }));

  M.push(M0('Reykjavik', { kaart: 'e-is-reykjavik', geld: 1500, vij: [NO({ leger: 'marine', geld: 450, moe: 'licht', soort: 'svb' })],
    start: [[0, 'toren', -30, -6], [0, 'toren', -30, 2]],
    echt: 'Reykjavik is de hoofdstad van IJsland en een van de noordelijkste hoofdsteden ter wereld. Veel huizen worden met water uit de grond verwarmd. De Hallgrimskirkja (gebouwd tussen 1945 en 1986) heeft een gevel die op basaltzuilen lijkt.',
    tekst: 'Een stad aan de noordelijke zee met warme bronnen. Sigrun, geoloog, kan stoom naar de kade leiden als scherm voor het Bewind, maar dat maakt de grond onbetrouwbaar. Houd de kade, bouw torens aan het water en neem hun werf.',
    terug: () => 'Dublin is vrij. Het signaal liep over de Atlantische Oceaan naar een eiland vol vuur en ijs.',
    keuze: { id: 'E2', vraag: 'Sigrun kan een stoomscherm van warm bronwater over de kade leggen: het Bewind ziet je niet, maar jij ziet zelf ook minder. Doe je het, of blijf je in het helder?', opties: [
      { w: 'stoom', label: 'Leg het stoomscherm', gevolg: 'De kade verdwijnt in damp. Het Bewind schiet blind, maar je eigen mensen ook.' },
      { w: 'helder', label: 'Blijf in het helder', gevolg: 'Het zicht blijft vrij. Sigrun zegt dat de aarde hier niets verbergt.' }] },
    stappen: [{ t: 8, wie: 'Sigrun', tekst: 'Sigrun, geoloog. Deze stad staat op een vulkaan die slaapt. Je merkt het aan het water: het is altijd warm, ook als het buiten vriest.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme komt uit een warmwatertank op de heuvel. Het Bewind heeft de zender erin verstopt. Dat is slim, het water maskeert het.' },
      { t: 15, als: stoom, wie: 'Sigrun', tekst: 'Het scherm is aan. Je ziet niets meer van de kade, maar ze zien jou ook niet. Ik hoop dat dat genoeg is.' }],
    gebeurt: [
      { t: 90, soort: 'kolom', van: [-56, -4], kinds: [['soldaat', 3], ['raket', 1]], wat: 'Vissers komen te hulp' },
      { t: 160, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 230, soort: 'golf', kinds: [['soldaat', 4], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Over de kade! Een groep met een tank erbij.' } },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 4]], afstand: 9 }],
    journaal: (k) => k.E2 === 'stoom' ? 'Reykjavik verdween even in de stoom en kwam er onaangetast uit. Sigrun zegt dat de aarde het zelf zo wilde.' : 'Reykjavik bleef helder. Sigrun zegt dat een stad die niets te verbergen heeft, het makkelijkst te verdedigen is.' }));

  M.push(M0('Bergen', { kaart: 'e-no-bergen', vij: [NO({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -32, 2], [0, 'toren', -32, 8]],
    echt: 'Bergen was eeuwenlang de handelsstad van de Hanze in Noorwegen; de houten kaden van Bryggen zijn werelderfgoed. De stad ligt tussen zeven bergen en heeft ruim tweehonderd dagen regen per jaar.',
    tekst: 'Een haven met een rij houten kaden en steile bergen erachter. Ola, visser, kent elke vissteiger. De smalle gangen tussen de huizen zijn te smal voor voertuigen. Houd de kade, neem de heuvel en sloop hun kamp.',
    terug: (k) => 'Reykjavik is vrij.' + (k.E2 === 'stoom' ? ' Het stoomscherm trok mist naar de Noorse kust.' : ' De lucht boven de zee blijft helder.') + ' Door naar Noorwegen.',
    stappen: [{ t: 8, wie: 'Ola', tekst: 'Ola, visser. Ik ben hier geboren en het heeft nog nooit droog geweest. Als het ritme komt, komt het door de regen.' },
      { t: 110, wie: 'Pim', tekst: 'Houten kaden, honderden jaren oud, nooit afgebrand? Ik hoor dat ze dat vaker deden. Ik zeg: let op met vuur.' },
      { t: 230, wie: 'Tjits', tekst: 'Er staat een mast op de berg erboven. Hij hangt aan een kabel en je hoort hem zingen in de wind.' }],
    gebeurt: [
      { t: 80, soort: 'kolom', van: [-56, 6], kinds: [['soldaat', 3], ['raket', 1]], wat: 'Vissers komen te hulp' },
      { t: 150, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 220, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Vanaf de berg! Een groep met een tank erbij.' } },
      { t: 290, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Bergen heeft zijn kaden terug. Ola zegt dat het die ochtend voor het eerst in een week niet regende, en dat hij het niet vertrouwde.' }));

  M.push(M0('Oslo', { kaart: 'e-no-oslo', vij: [NO({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, -4], [0, 'toren', -34, 4]],
    echt: 'Oslo ligt aan het eind van een lange fjord. De vesting Akershus (rond 1300) bewaakt de haven. Boven de stad ligt de heuvel Holmenkollen met een grote skischans; de opera aan het water heeft een dak waar je overheen kunt lopen.',
    tekst: 'De fjord in het zuiden, een vesting aan het water en een heuvel met een skischans erboven. Het Bewind houdt de heuvel en de vesting. Wie de heuvel heeft, heeft het uitzicht. Neem de heuvel, dan de vesting.',
    terug: () => 'Bergen is vrij. Door de bergen naar de hoofdstad aan de fjord.',
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Een skischans in een stad. Nergens vliegen mensen zo hoog en zo vrijwillig. Ik zeg: houd de heuvel.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme komt van een vesting op de oever. Het Bewind zit achter dikke muren, maar hun mast steekt erbovenuit.' },
      { t: 230, wie: 'Verheul', tekst: 'Een kennisgeving. Het noorden is koud, Bosma, en het peil bevriest niet.' }],
    gebeurt: [
      { t: 90, soort: 'kolom', van: [-56, -6], kinds: [['soldaat', 3], ['sluip', 1]], wat: 'Skiers komen te hulp' },
      { t: 160, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 230, soort: 'golf', kinds: [['soldaat', 4], ['tank', 1]], van: [48, -10], zeg: { wie: 'Pim', tekst: 'Van de heuvel! Een groep met een tank erbij.' } },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Oslo is vrij. Op de schans staat een jongen met ski\'s die zegt dat hij vandaag niet gaat springen.' }));

  M.push(M0('Stockholm', { kaart: 'e-se-stockholm', geld: 1500, vij: [SE({ leger: 'marine', geld: 450, moe: 'licht', soort: 'svb' })],
    start: [[0, 'toren', -38, -12], [0, 'toren', -38, -20]],
    echt: 'Stockholm ligt op veertien eilanden, verbonden door ongeveer vijftig bruggen. In de Oostzee ervoor ligt de archipel van duizenden eilandjes. De oude binnenstad (Gamla Stan) heeft smalle steegjes, en het stadhuis (1923) is van rode baksteen.',
    tekst: 'Een stad op eilanden met bruggen en vaarten. Astrid, veerschipper, kan een veerdienst opzetten om troepen over te zetten, maar dan ziet het Bewind je. Het Bewind heeft schepen op het water. Hou de bruggen, bouw torens aan de kade.',
    terug: (k) => 'Oslo is vrij.' + (k.E2 === 'stoom' ? ' Het stoomscherm van IJsland hielp je door het noorden.' : '') + ' Oostwaarts naar de stad op de eilanden.',
    keuze: { id: 'E3', vraag: 'Astrid heeft een veerdienst die troepen over de eilanden kan zetten. Zet je de veren in, of laat je de bruggen het werk doen?', opties: [
      { w: 'veer', label: 'Zet de veren in', gevolg: 'De veren varen troepen over. Sneller, maar zichtbaar voor het Bewind.' },
      { w: 'brug', label: 'Houd het bij de bruggen', gevolg: 'De veren blijven aan de kade. Astrid zegt dat een brug een brug is en een veer een uitnodiging.' }] },
    stappen: [{ t: 10, wie: 'Astrid', tekst: 'Astrid, veerschipper. Ik ken elk eiland van de archipel bij naam, en ze kennen mij. Je moet de vaarroute leren, niet de kaart.' },
      { t: 110, wie: 'Pim', tekst: 'Veertien eilanden, vijftig bruggen. Wie de bruggen heeft, heeft de stad. Ik zeg: begin bij het stadhuis.' },
      { t: 250, wie: 'Tjits', tekst: 'De mast staat op het stadhuis. Het ritme is hier ingewikkelder: drie lang, een kort, en een tweede ritme eronder.' },
      { t: 15, als: veer, wie: 'Astrid', tekst: 'De veren zijn uit. Mijn vloot komt over het water. Het is een mooi gezicht.' }],
    gebeurt: [
      { t: 15, als: veer, soort: 'kolom', van: [-56, -10], kinds: [['soldaat', 4], ['raket', 2], ['jeep', 1]], wat: 'Veren zetten troepen over' },
      { t: 100, soort: 'golf', kinds: [['soldaat', 5], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Over de brug! Een groep met een tank erbij.' } },
      { t: 170, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: (k) => k.E3 === 'veer' ? 'Stockholm ziet zijn veren varen. Astrid zegt dat dit de dag was waarop de stad weer ademde.' : 'Stockholm houdt zijn bruggen. Astrid zegt dat de veren op een betere dag nog wel varen.' }));

  M.push(M0('Visby', { kaart: 'e-se-visby', vij: [SE({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -36, -6], [0, 'toren', -36, 6]],
    echt: 'Visby ligt op het eiland Gotland in de Oostzee. De stadsmuur uit de dertiende eeuw is ruim drie kilometer lang en heeft tientallen torens. Visby was een rijke Hanzestad; de ruines van kerken staan nog overal.',
    tekst: 'Een stad binnen een ronde stadsmuur op een eiland. Het Bewind houdt het binnenste en de poorten. De muur geeft dekking aan wie erachter staat. Neem de poort aan de westkant, dan het hart van de stad.',
    terug: (k) => 'Stockholm is vrij.' + (k.E3 === 'veer' ? ' De veren varen door naar het eiland.' : ' De bruggen blijven je route.') + ' Over zee, naar een eiland met een muur.',
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Een stad met een muur van zeven eeuwen en een poort, precies zoals in een boek. Ik zeg: iemand heeft al nagedacht over hoe je dit zou verdedigen.' },
      { t: 110, wie: 'Tjits', tekst: 'Het ritme komt uit een kerkruine. Het Bewind heeft een zender gezet waar geen dak meer is. Slim, niemand kijkt in een ruine.' },
      { t: 220, wie: 'Pim', tekst: 'De muur is hier hoger dan het lijkt. Wie erop staat, schiet verder.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-6, -10], [-6, 12]] },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 190, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de westpoort! Een groep met een tank erbij.' } },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Visby is vrij. Een gids zegt dat de kerkruines weer zonder dak staan, en dat dat ze goed past.' }));

  M.push(M0('Helsinki', { kaart: 'e-fi-helsinki', doel: 'fort', fortS: 330, vij: [FI({ leger: 'marine', geld: 450, moe: 'licht', soort: 'svb' })],
    start: [[0, 'toren', -30, -6], [0, 'toren', -30, 2]],
    echt: 'Helsinki heeft een witte kathedraal boven het Senaatsplein. Voor de kust ligt Suomenlinna, een vesting op eilandjes uit 1748 die de haven bewaakte. De stad ligt aan de Oostzee en is in de winter vaak omringd door ijs.',
    tekst: 'Een witte kathedraal boven een plein en een eilandfort tegenover de haven. Het Bewind landt vanaf zee. Houd de stad ruim vijf minuten tot de veerboot vol is. De kathedraal en het fort geven dekking.',
    terug: () => 'Visby is vrij. Over de Oostzee naar de Finse kust, naar een stad met een witte kathedraal.',
    stappen: [{ t: 8, wie: 'Ilmari', tekst: 'Ilmari, bosbouwer. Ik kom uit het bos, maar de stad is net zo goed mijn thuis. Alles hier is rustig, tot het niet meer rustig is.' },
      { t: 130, wie: 'Tjits', tekst: 'Een vloot voor het eilandfort. Ze willen de haven op.' },
      { t: 290, wie: 'Tjits', tekst: 'Nog dertig seconden, dan vertrekt de veerboot.' }],
    gebeurt: [
      { t: 70, soort: 'golf', kinds: [['soldaat', 4]], schaal: false, zeg: { wie: 'Pim', tekst: 'Eerste groep, vanuit het oosten. Langs de kade.' } },
      { t: 150, soort: 'kolom', van: [-56, -4], kinds: [['soldaat', 3], ['jeep', 1]], wat: 'Bosmensen komen aan' },
      { t: 230, soort: 'golf', kinds: [['tank', 1], ['soldaat', 3]], schaal: false },
      { t: 310, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 8 }],
    journaal: () => 'Helsinki houdt zijn plein. Ilmari zegt dat hij het wel zou missen, maar dat hij liever het bos heeft.' }));

  M.push(M0('Rovaniemi', { kaart: 'e-fi-rovaniemi', vij: [FI({ geld: 300, moe: 'licht' })],
    start: [[0, 'toren', -34, -8], [0, 'toren', -34, -2]],
    echt: 'Rovaniemi ligt bij de poolcirkel in Fins Lapland. De rivier de Kemijoki, een van de langste rivieren van Finland, stroomt er doorheen. In de zomer gaat de zon er weken niet onder, in de winter weken niet op; veel bos, weinig licht.',
    tekst: 'Een stad bij de poolcirkel, een brede rivier en eindeloos bos in het schemerlicht. Het Bewind zit voorbij de brug, tussen de bomen. Ilmari kent de paden. Het bos geeft dekking, maar de aanvaller ziet ook minder.',
    terug: () => 'Helsinki houdt stand. Noordwaarts door het bos, naar de poolcirkel.',
    stappen: [{ t: 8, wie: 'Ilmari', tekst: 'Ilmari, bosbouwer. In het bos is het stil als geen ander. Als je iets hoort, is het iemand anders.' },
      { t: 110, wie: 'Pim', tekst: 'Ik zie nauwelijks de hand voor ogen. Het is niet echt nacht, maar ook geen dag. Ik zeg: dat past bij het Bewind.' },
      { t: 220, wie: 'Tjits', tekst: 'Er staat een mast op een boomtop. Het Bewind heeft hem gecamoufleerd. Het ritme is hier heel zacht.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[14, -14], [14, 14]] },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 190, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Door het bos! Een groep met een tank erbij.' } },
      { t: 270, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 8 }],
    journaal: () => 'Rovaniemi is vrij. Een bosbouwer zegt dat de rivier nog hetzelfde zingt, en dat hij het niet erg vindt dat niemand het hoort.' }));

  M.push(M0('Tromsø', { kaart: 'e-no-tromso', geld: 1500, vij: [NO({ leger: 'marine', geld: 450, moe: 'licht', soort: 'svb' })],
    start: [[0, 'toren', -34, -10], [0, 'toren', -34, -2]],
    echt: 'Tromso ligt ver boven de poolcirkel, op een eiland met een brug naar het vasteland. De IJszeekathedraal (1965) heeft een gevel van scheve driehoekige glasplaten. In de winter zie je er het noorderlicht; in de zomer gaat de zon niet onder.',
    tekst: 'Een eiland-stad in het donker onder een groen noorderlicht. Eirik, poolgids, kan het licht inzetten als bakenlicht, maar dan ziet ook het Bewind je. Het Bewind heeft schepen in de fjord. Hou de brug, bouw torens aan de oever.',
    terug: (k) => 'Rovaniemi is vrij.' + (k.E3 === 'veer' ? ' De veren van Stockholm brachten je tot hier.' : '') + ' Verder naar het noorden, tot waar de poolnacht begint.',
    keuze: { id: 'E4', vraag: 'Eirik kan het noorderlicht als baken gebruiken: hulp ziet je van ver, maar het Bewind ook. Zet je het licht aan, of blijf je donker?', opties: [
      { w: 'licht', label: 'Zet het licht aan', gevolg: 'Het licht trekt hulp aan van ver, en ook de blikken van het Bewind.' },
      { w: 'donker', label: 'Blijf donker', gevolg: 'Je blijft onzichtbaar onder de sterren. Eirik zegt dat dat altijd zijn favoriete manier was.' }] },
    stappen: [{ t: 8, wie: 'Eirik', tekst: 'Eirik, poolgids. Ik breng toeristen naar het noorderlicht. Vandaag breng ik soldaten, en ze kijken nog steeds omhoog.' },
      { t: 110, wie: 'Pim', tekst: 'Groene lichten aan de hemel en een vijand op de brug. Ik zeg: niet omhoog kijken tijdens het schieten.' },
      { t: 250, wie: 'Tjits', tekst: 'De mast staat op de kathedraal. Het ritme loopt mee met het licht. Het is alsof de lucht erop danst.' },
      { t: 15, als: licht, wie: 'Eirik', tekst: 'Het licht is aan. Mijn vrienden uit het noorden zien het. Ze komen, misschien nog voor de ochtend.' }],
    gebeurt: [
      { t: 20, als: licht, soort: 'kolom', van: [-56, -2], kinds: [['soldaat', 4], ['raket', 2], ['jeep', 1]], wat: 'Hulp uit het noorden' },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 200, soort: 'golf', kinds: [['soldaat', 4], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Over de brug! Een groep met een tank erbij.' } },
      { t: 290, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: (k) => k.E4 === 'licht' ? 'Tromso ziet zijn licht aan. Eirik zegt dat het de mooiste nacht was die hij ooit meemaakte, en dat hij hem nooit had willen delen.' : 'Tromso blijft in het donker. Eirik zegt dat het noorderlicht het zonder toeschouwers ook prima doet.' }));

  M.push(M0('Noordkaap', { kaart: 'e-no-noordkaap', geld: 1800, silo: true, vij: [NO({ geld: 450, silo: false, moe: 'licht', soort: 's' }), NO({ geld: 350, silo: false, moe: 'licht', soort: 's' })],
    start: [[0, 'toren', -38, -12], [0, 'toren', -38, -20]],
    echt: 'De Noordkaap is een steile rots van ongeveer driehonderd meter hoog aan de Barentszzee, vaak gezien als het noordelijkste punt van Europa dat je met een auto kunt bereiken. Op de rots staat een stalen wereldbol als monument. In de zomer gaat de zon er niet onder.',
    tekst: 'Het einde van de weg, op een rots boven een zee waar de zon nauwelijks ondergaat. Het Bewind heeft twee kampen op het plateau. Dit is waar het signaal houdt op of begint. Neem het plateau, dan de kampen.',
    terug: (k) => 'Tromso is vrij.' + (k.E4 === 'licht' ? ' Het licht dat je aanstak, zie je hier nog branden.' : ' De nacht bleef stil.') + ' Dit is het noordelijkste punt: verder gaat het niet.',
    stappen: [{ t: 10, wie: 'Tjits', tekst: 'Het ritme komt van de rots. Het is niet nieuw: het is een echo, dat al eeuwen heen en weer gaat tussen hier en de Bock. Ik zeg: de bron is niet hier.' },
      { t: 120, wie: 'Pim', tekst: 'Een wereldbol van staal op een klif. Ik heb nooit gedacht dat de aarde zo klein kon lijken.' },
      { t: 260, wie: 'Verheul', tekst: 'Een laatste kennisgeving voor dit deel. U hebt het noorden bereikt, Bosma. Het peil heeft u hier niet gestuurd: u komt van het zuiden terug, en daar wacht het.' }],
    gebeurt: [
      { t: 5, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-20, -26], [-20, -10]] },
      { t: 100, soort: 'golf', kinds: [['soldaat', 5], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Over het plateau! Ze komen in een rij, ik tel er negen.' } },
      { t: 170, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['jeep', 3]], van: [50, 0] },
      { t: 240, soort: 'rooftocht', kinds: [['jeep', 3]] },
      { t: 310, soort: 'hinderlaag', kinds: [['soldaat', 5], ['raket', 2]], afstand: 10 }],
    journaal: () => 'De Noordkaap is vrij. De zon staat laag boven de zee en de wereldbol glinstert. Ver weg tikt iets drie lang en een kort.' }));

  E.registreer({ deel: 6, titel: 'Eilanden en Scandinavië', kaarten: K, missies: M, opKeuzes(k) { E.keuzes = k; } });
})();
