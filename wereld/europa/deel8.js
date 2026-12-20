// europa/deel8.js -- Havenoorlog Europa, DEEL 8: MACHINES (10 missies). Alleen gegevens; de motor rekent en tekent.
// Verhaal: het echo-ritme blijkt niet meer van mensen te komen. Het Bewind heeft fabrieken, havens en gemalen omgebouwd tot
// machines die zichzelf laten draaien. Nieuwe stemmen: Sanne (ingenieur, Eindhoven), Joerg (bandwerker, Wolfsburg), Ilse (mijnwerkersdochter, Essen),
// Marco (testrijder, Turijn), Astrid (werfwerker, Goteborg), Henk (hoogovenwerker, IJmuiden), Fatma (kraanmachinist, Maasvlakte),
// Aline (natuurkundige, Geneve), Wim (stoker, Cruquius), Tjalling (machinist, Lemmer). Vier keuzes: G1 (Eindhoven), G2 (Wolfsburg),
// G3 (Maasvlakte), G4 (Cruquius). Alle feiten komen uit eigen kennis en zijn niet online nagekeken.
(function () {
  'use strict';
  const E = window.EUROPA_DELEN; if (!E) return;
  const V = (volk) => (o) => Object.assign({ leger: 'land', volk }, o);
  const NLV = V('nl'), DEV = V('de'), ITV = V('it'), SEV = V('se'), MA = V('mach'), FRV = V('fr');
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

  K['e-nl-eindhoven'] = { naam: 'Eindhoven', tekst: 'een oud fabrieksterrein met hoge hallen, een gebouw dat op een vliegende schotel lijkt en brede lanen', MX: 56, MZ: 34, bomen: 16,
    basis: [[-42, 0], [30, 8]],
    velden: [[-52, -22], [-38, -24], [-24, -22], [-52, 22], [-38, 24], [-24, 22], [-12, -10], [-12, 12], [8, -22], [8, 24], [40, -20]],
    wal: [[-6, -30, -3, -6], [-6, 6, -3, 30]], steeg: [[-6, -4, 10, -2]], weg: [[-56, -1, 30, 0.2]], bos: [[44, 26, 54, 32]],
    hoog: [[-10, 0, 4, 'Lichtfabriek', 'toren'], [18, -12, 3, 'Schotelgebouw', 'toren']] };
  K['e-de-wolfsburg'] = { naam: 'Wolfsburg', tekst: 'een enorme autofabriek met vier schoorstenen, een kanaal langs de hallen en stalen torens vol nieuwe auto\'s', MX: 58, MZ: 34, bomen: 14,
    basis: [[-44, 4], [34, -6]],
    velden: [[-54, -20], [-40, -24], [-26, -22], [-54, 22], [-40, 26], [-26, 24], [-14, -12], [-14, 14], [10, -24], [10, 24], [44, 18]],
    water: sloot(true, -60, 60, 31, 4, [[-8, 2]]), brug: brugAt(true, 31, [[-8, 2]]), wal: [[0, -30, 3, -10]], weg: [[-58, 3, 30, 4.2]], bos: [[46, -34, 56, -28]],
    hoog: [[2, -6, 4, 'Schoorsteen', 'toren'], [-22, 4, 3, 'Autotoren', 'toren']] };
  K['e-de-essen'] = { naam: 'Essen', tekst: 'een steenkoolmijn met een groen-wit hijstoren, rails en kokerijen, nu omringd door groen', MX: 56, MZ: 34, bomen: 24,
    basis: [[-44, -10], [32, 10]],
    velden: [[-52, -26], [-38, -28], [-24, -26], [-52, 10], [-38, 14], [-24, 12], [-12, -12], [-12, 20], [10, -24], [14, 26], [44, -16]],
    wal: [[-4, -4, 0, 14]], steeg: [[-20, -2, -6, 0]], weg: [[-56, -9, 30, -8]], bos: [[44, 26, 54, 32], [-56, 28, -46, 34]],
    hoog: [[8, 4, 4, 'Hijstoren', 'toren'], [-8, -18, 3, 'Kokerij', 'toren']] };
  K['e-it-turijn'] = { naam: 'Turijn', tekst: 'een lange fabriek met een testbaan op het dak, brede lanen en de bergen aan de horizon', MX: 58, MZ: 34, bomen: 14,
    basis: [[-44, 6], [34, -4]],
    velden: [[-54, -22], [-40, -24], [-26, -22], [-54, 24], [-40, 26], [-26, 22], [-12, -14], [-12, 16], [8, -24], [8, 24], [46, 20]],
    wal: [[-2, -8, 2, 12]], steeg: [[-22, -2, -8, 0]], weg: [[-58, 5, 34, 6.2]], bos: [[46, -34, 56, -28]],
    hoog: [[4, 14, 4, 'Dakbaan', 'toren'], [-18, -10, 3, 'Fabrieksklok', 'toren']] };
  K['e-se-goteborg'] = { naam: 'Goteborg', tekst: 'een brede rivier met scheepswerven, kranen en eilandjes, rotsen aan de kust en een havenmond naar zee', MX: 60, MZ: 36, bomen: 14,
    basis: [[-44, 8], [26, 14], [20, -20]],
    velden: [[-54, -22], [-40, -26], [-26, -22], [-54, 26], [-40, 28], [-26, 24], [-14, -10], [-14, 18], [0, -24], [8, 26], [28, -28]],
    water: [[36, -36, 46, 36]], dijk: [[34, -36, 36, 36]], wal: [[-4, -4, 0, 8]], weg: [[-58, 9, 34, 10.2]], bos: [[-58, -36, -48, -28]],
    hoog: [[8, 2, 4, 'Werfkraan', 'toren'], [-26, 2, 3, 'Havenlicht', 'toren']] };
  K['e-nl-ijmuiden'] = { naam: 'IJmuiden', tekst: 'een staalfabriek met hoge ovens, een sluizencomplex naar zee en duinen met een vuurtoren', MX: 56, MZ: 34, bomen: 18,
    basis: [[-42, 6], [32, -8]],
    velden: [[-52, -24], [-38, -26], [-24, -24], [-52, 24], [-38, 26], [-24, 24], [-12, -12], [-12, 16], [10, -24], [10, 24], [44, 18]],
    water: sloot(false, -34, 34, 4, 8, [[-8, 2]]), brug: brugAt(false, 4, [[-8, 2]]), dijk: [[-38, -34, 38, -33]], weg: [[-56, 7, -10, 8.2]], bos: [[44, -34, 54, -28]],
    hoog: [[14, -2, 4, 'Hoogoven', 'toren'], [-30, 14, 3, 'Vuurtoren', 'toren']] };
  K['e-nl-maasvlakte'] = { naam: 'Maasvlakte', tekst: 'een gigantische haven met containerkranen in rijen, stapels gekleurde dozen en voertuigen die zonder bestuurder rijden', MX: 60, MZ: 36, bomen: 8,
    basis: [[-46, 4], [36, -8]],
    velden: [[-54, -24], [-40, -26], [-26, -24], [-54, 24], [-40, 26], [-26, 24], [-14, -14], [-14, 16], [8, -26], [8, 26], [48, 20]],
    water: sloot(true, -60, 60, 32, 6, [[-10, 0]]), brug: brugAt(true, 32, [[-10, 0]]), wal: [[-4, -16, 0, -4], [-4, 8, 0, 20]], weg: [[-58, 5, 36, 6.2]],
    hoog: [[2, -22, 4, 'Containerkraan', 'toren'], [-22, 10, 3, 'Kraan', 'toren']] };
  K['e-ch-geneve'] = { naam: 'Geneve', tekst: 'een meer met een hoge waterfontein, een lege vlakte boven een enorme ronde tunnel en bergen in het zuiden', MX: 58, MZ: 34, bomen: 16,
    basis: [[-40, 0], [30, 0]],
    velden: [[-50, -22], [-36, -24], [-22, -22], [-50, 22], [-36, 24], [-22, 22], [-12, -10], [-12, 12], [10, -22], [10, 22], [44, 20]],
    water: [[-58, 30, 58, 36]], wal: [[-6, -12, -3, -3], [-6, 3, -3, 12]], steeg: [[-6, -2, 6, 2]], weg: [[-56, -1, 30, 0.2]], bos: [[44, -34, 56, -26]],
    hoog: [[0, 0, 5, 'Ringtoren', 'toren'], [20, -14, 3, 'Meettoren', 'toren']] };
  K['e-nl-cruquius'] = { naam: 'Cruquius', tekst: 'een oud stoomgemaal met een hoog ketelhuis aan een brede vaart, lage dijken en weilanden vol sloten', MX: 56, MZ: 32, bomen: 20,
    basis: [[-42, -8], [30, 10]],
    velden: [[-52, -24], [-38, -22], [-24, -24], [-52, 12], [-38, 20], [-24, 16], [-12, -10], [-12, 20], [10, -22], [8, 26], [44, -14]],
    water: sloot(true, -60, 60, 0, 6, [[-12, -4], [22, 28]]), brug: brugAt(true, 0, [[-12, -4], [22, 28]]), dijk: [[-60, -3, 60, -2]], weg: [[-56, -9, -14, -8]], bos: [[44, 24, 54, 30]],
    hoog: [[-2, 6, 3, 'Ketelhuis', 'toren'], [14, -10, 3, 'Schoorsteen', 'toren']] };
  K['e-nl-lemmer'] = { naam: 'Lemmer', tekst: 'een gemaal met een groot ketelhuis aan het water, een sluis en een vlakke streek met slootjes tot de horizon', MX: 58, MZ: 34, bomen: 12,
    basis: [[-44, 10], [30, -4], [36, 18]],
    velden: [[-54, -22], [-40, -24], [-26, -20], [-54, 26], [-40, 28], [-26, 26], [-12, -4], [-26, 8], [-24, -6], [-28, 18], [48, -22]],
    water: sloot(false, -34, 34, 14, 8, [[-8, 2]]).concat(sloot(false, -34, 34, -14, 6, [[-10, 0]])), brug: brugAt(false, 14, [[-8, 2]]).concat(brugAt(false, -14, [[-10, 0]])), dijk: [[-34, -3, -33, 3]], weg: [[-56, 11, -10, 12.2]], bos: [[44, 26, 56, 32]],
    hoog: [[16, 2, 4, 'Ketelhuis', 'toren'], [-20, 18, 3, 'Schoorsteen', 'toren']] };

  // ---------- de missies ----------
  const M = [];
  const stil = (k) => k.G1 === 'stop', band = (k) => k.G2 === 'band', kranen = (k) => k.G3 === 'kranen', molens = (k) => k.G4 === 'molens';
  const EK = [['soldaat', 4], ['tank', 1]];
  const M0 = (naam, o) => Object.assign({ naam, geld: 1400, moeilijk: 'makkelijk', silo: false }, o);

  M.push(M0('Eindhoven', { kaart: 'e-nl-eindhoven', vij: [MA({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -32, -4], [0, 'toren', -32, 4]],
    echt: 'Eindhoven groeide door Philips, dat in 1891 als lampenfabriek begon. Het Evoluon (1966) is een gebouw dat op een vliegende schotel lijkt. Op het oude fabrieksterrein zitten nu ontwerpers en kunstenaars.',
    tekst: 'Het Bewind heeft de oude lichtfabriek omgebouwd tot een machine die zichzelf laat draaien. Sanne, ingenieur, kent het gebouw. Zet je de stroom stil of laat je de machines draaien, zodat je ze kunt volgen? Neem de hallen en sloop de kern.',
    terug: () => 'Istanboel is vrij. Europa ademt weer, maar het ritme klinkt nog: nu uit hallen waar niemand meer werkt.',
    keuze: { id: 'G1', vraag: 'Sanne kan de stroom naar de fabriek afsnijden: dan staan de machines stil, maar de straten ook. Of ze kan de machines laten draaien zodat je ze kunt volgen. Wat kies je?', opties: [
      { w: 'stop', label: 'Snijd de stroom af', gevolg: 'De hallen worden donker. Sanne zegt dat ze nog nooit zo veel stilte in dit gebouw hoorde.' },
      { w: 'draai', label: 'Laat de machines draaien', gevolg: 'De machines zoemen door. Sanne tekent een kaart van waar ze naartoe rijden.' }] },
    stappen: [{ t: 10, wie: 'Sanne', tekst: 'Sanne, ingenieur. Ik werkte hier. Elke machine heeft een nummer, en elk nummer klopt vannacht op een andere deur.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme zit in de machines zelf. Ze tikken op elkaar, als een grote klok.' },
      { t: 15, als: stil, wie: 'Sanne', tekst: 'De stroom is eraf. Wat nu nog beweegt, loopt op eigen accu en heeft maar een paar minuten.' },
      { t: 15, als: (k) => !stil(k), wie: 'Sanne', tekst: 'Ik volg ze op mijn kaart. Dit is waar ze heen willen.' }],
    gebeurt: [
      { t: 60, als: (k) => !stil(k), soort: 'melding', zeg: { wie: 'Sanne', tekst: 'Machines onderweg, vanuit het oosten. Ik tel er acht.' } },
      { t: 110, soort: 'golf', kinds: [['soldaat', 4], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Een groep met een tank erbij, over de laan.' } },
      { t: 190, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: (k) => k.G1 === 'stop' ? 'De fabriek in Eindhoven staat stil. Sanne zegt dat een stille machine ook een soort antwoord is.' : 'De machines in Eindhoven draaien nog. Sanne houdt haar kaart bij en zegt dat ze eindelijk weet wat ze willen.' }));

  M.push(M0('Wolfsburg', { kaart: 'e-de-wolfsburg', vij: [MA({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, 0], [0, 'toren', -34, 8]],
    echt: 'Wolfsburg is in 1938 gebouwd naast een autofabriek, die tot de grootste ter wereld hoort. De fabriek heeft vier hoge schoorstenen en een eigen kanaal. Elke dag verlaten er duizenden auto\'s de band.',
    tekst: 'Een stad die rond een fabriek werd gebouwd. De band loopt nog, zonder mensen, en de nieuwste machines komen eraf. Joerg, bandwerker, kan de band laten doorlopen of stilzetten. Beide hebben gevolgen. Neem de hallen en het kanaal.',
    terug: (k) => 'Eindhoven is vrij.' + (k.G1 === 'stop' ? ' De stilte hielp.' : ' De kaart van Sanne wijst oostwaarts.') + ' Naar een stad die rond een fabriek is gebouwd.',
    keuze: { id: 'G2', vraag: 'Joerg kan de band laten doorlopen, zodat je de machines ziet verschijnen, of hij zet de band stil en jullie bouwen je eigen kolonne van wat er al af is. Wat kies je?', opties: [
      { w: 'band', label: 'Laat de band lopen', gevolg: 'De band loopt door. Joerg zegt dat hij elke machine herkent die van de lijn komt.' },
      { w: 'sloop', label: 'Zet de band stil', gevolg: 'De band stopt. Joerg zegt dat hij dit al dertig jaar wilde en nooit durfde.' }] },
    stappen: [{ t: 10, wie: 'Joerg', tekst: 'Joerg, bandwerker. Dertig jaar stond ik hier. Het was een goede baan, tot de machines begonnen te fluisteren.' },
      { t: 130, wie: 'Pim', tekst: 'Vier schoorstenen. Ik zeg: als ze rook gaven, wist ik waar het kamp was.' },
      { t: 250, wie: 'Tjits', tekst: 'Het ritme komt uit de lijn zelf, elke tien seconden. Die tel gaat over de hele fabriek.' }],
    gebeurt: [
      { t: 30, als: band, soort: 'kolom', van: [58, 0], kinds: [['jeep', 2], ['soldaat', 3]], wat: 'Wagens van de band' },
      { t: 100, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Vanuit de hal! Een groep met een tank erbij.' } },
      { t: 180, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 270, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: (k) => k.G2 === 'band' ? 'De band in Wolfsburg loopt nog. Joerg zegt dat hij zich schaamde voor zijn nieuwsgierigheid, en dat het gewoon een mooie band is.' : 'De band in Wolfsburg staat stil. Joerg legt zijn handschoenen op het hek en zegt dat dit zijn pensioen is.' }));

  M.push(M0('Essen', { kaart: 'e-de-essen', vij: [DEV({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, -10], [0, 'toren', -34, -4]],
    echt: 'Zeche Zollverein in Essen was een van de grootste steenkoolmijnen van Europa. Schacht XII (1932) heeft een bekende hijstoren. De mijn sloot in 1986, de kokerij in 1993; sinds 2001 staat het terrein op de werelderfgoedlijst.',
    tekst: 'Een mijn die niet meer draait, met een hijstoren die nog overeind staat. Ilse, dochter van een mijnwerker, kent de schacht. Het Bewind gebruikt de tunnels als verbinding. Houd de toren en sluit de schacht.',
    terug: () => 'Wolfsburg is vrij. Westwaarts, naar een mijn die de wereld nog altijd door de ramen van het erfgoed bekijkt.',
    stappen: [{ t: 10, wie: 'Ilse', tekst: 'Ilse. Mijn vader werkte onder de grond. Hij zei altijd dat de toren boven ons stond als een vinger: let op.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme klopt van beneden, door de rails. Ze gebruiken de tunnels als een draad.' },
      { t: 250, wie: 'Pim', tekst: 'De toren is hoog genoeg om ver te zien. Dat is mijn plek.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-12, -18], [12, -18]] },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 180, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de rails! Een groep met een tank erbij.' } },
      { t: 270, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Essen is vrij. Ilse staat onder de toren en zegt dat de mijn nog nooit zo stil was, en dat haar vader het zou begrijpen.' }));

  M.push(M0('Turijn', { kaart: 'e-it-turijn', vij: [ITV({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, 4], [0, 'toren', -34, 10]],
    echt: 'De Lingotto-fabriek in Turijn (1923) is een lange fabriek waar de auto\'s vijf verdiepingen omhoog werden gebouwd en op het dak werden getest. De dakbaan heeft een bocht met een hellende rand. Tegenwoordig zit er een winkelcentrum en een hotel.',
    tekst: 'Een fabriek met een testbaan op het dak. Marco, testrijder, reed er als jongen. Het Bewind laat machines over de baan rijden. Neem de baan en de hal eronder.',
    terug: () => 'Essen is vrij. Zuidwaarts over de bergen, naar een fabriek met een baan op het dak.',
    stappen: [{ t: 10, wie: 'Marco', tekst: 'Marco, testrijder. Ik reed boven op het dak, boven de stad. Het voelde alsof de wereld onder me kantelde.' },
      { t: 130, wie: 'Pim', tekst: 'Een baan op het dak! Als ze erover rijden, zien ze alles.' },
      { t: 250, wie: 'Tjits', tekst: 'Het ritme komt van boven, uit de bocht. Elke ronde dezelfde tel.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-14, -16], [14, -16]] },
      { t: 110, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Van boven! Een groep met een tank erbij.' } },
      { t: 190, soort: 'rooftocht', kinds: [['jeep', 3]] },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Turijn is vrij. Marco rijdt in zijn eentje een ronde op het dak en zegt dat de bocht nog net zo hoog staat als vroeger.' }));

  M.push(M0('Goteborg', { kaart: 'e-se-goteborg', geld: 1600, vij: [SEV({ leger: 'marine', geld: 450, silo: false, moe: 'licht', soort: 'svb' }), SEV({ geld: 350, silo: false, moe: 'licht', soort: 's' })],
    start: [[0, 'toren', -34, 6], [0, 'toren', -34, 12]],
    echt: 'Goteborg ligt aan de Gota alv, dicht bij de zee. De stad had grote scheepswerven en in 1927 begon er een autofabrikant. Schepen worden er nog gebouwd en gerepareerd, en de haven is de grootste van Scandinavie.',
    tekst: 'Een rivier met werven, kranen en schepen. Astrid, werfwerker, kent elke kade. Het Bewind heeft schepen op het water en een kamp aan de oever. Neem de kade en haal ze van het water.',
    terug: () => 'Turijn is vrij. Noordwaarts, over de zee, naar een rivier vol werven.',
    stappen: [{ t: 10, wie: 'Astrid', tekst: 'Astrid, werfwerker. Wij bouwden schepen die nog altijd varen. Nu bouwt het Bewind er machines in die zelf kiezen waar ze heen gaan.' },
      { t: 120, wie: 'Tjits', tekst: 'Schepen zonder bemanning op de rivier. Het ritme klinkt in de romp.' },
      { t: 250, wie: 'Verheul', tekst: 'Een kennisgeving. Een schip dat zichzelf stuurt, Bosma, heeft nog altijd een kade nodig.' }],
    gebeurt: [
      { t: 5, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-20, 14], [-20, 0]] },
      { t: 100, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de kade! Een groep met een tank erbij.' } },
      { t: 180, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 270, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 10 }],
    journaal: () => 'Goteborg is vrij. Astrid tikt tegen de romp van een schip dat op de helling ligt en zegt dat het weer klinkt als staal.' }));

  M.push(M0('IJmuiden', { kaart: 'e-nl-ijmuiden', vij: [NLV({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -32, 4], [0, 'toren', -32, 10]],
    echt: 'IJmuiden heeft sinds 1918 een staalfabriek, de Hoogovens, en een groot sluizencomplex naar de Noordzee. De Noordersluis (1930) was lang de grootste ter wereld. Naast de duinen staat een vuurtoren.',
    tekst: 'Een staalfabriek met hoge ovens, een sluis naar zee en duinen. Henk, hoogovenwerker, loopt hier al veertig jaar rond. Het Bewind heeft de ovens op stoom. Neem de ovens en sluit de sluis.',
    terug: () => 'Goteborg is vrij. Over de Noordzee, naar het staal van het westen.',
    stappen: [{ t: 10, wie: 'Henk', tekst: 'Henk, hoogovenwerker. De oven brandt al honderd jaar. Ik weet nog hoe warm de muren waren.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme klopt in de oven zelf. Elke slag een tel. Het is het meest regelmatige wat ik ooit hoorde.' },
      { t: 250, wie: 'Pim', tekst: 'Een ovenhal met een dak van glas. Mijn ogen worden er koud van.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-14, 18], [14, 18]] },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 190, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de sluis! Een groep met een tank erbij.' } },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 1]], afstand: 9 }],
    journaal: () => 'IJmuiden is vrij. De oven brandt nog, zegt Henk, en voor het eerst weet hij waarom.' }));

  M.push(M0('Maasvlakte', { kaart: 'e-nl-maasvlakte', geld: 1600, vij: [MA({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -36, 4], [0, 'toren', -36, 10]],
    echt: 'De haven van Rotterdam, met de Maasvlakte, is de grootste van Europa. In 2013 werd de Tweede Maasvlakte geopend. Op de nieuwste terminals rijden containers op voertuigen zonder bestuurder, en kranen worden op afstand bediend.',
    tekst: 'Een haven zonder haast en zonder mensen: kranen die op afstand draaien en voertuigen die zelf rijden. Fatma, kraanmachinist, heeft de sleutels. Zet je de kranen aan voor jouw kant, of leg je ze plat om het Bewind de weg te versperren? Neem de terminal.',
    terug: (k) => 'IJmuiden is vrij.' + (k.G2 === 'band' ? ' De band van Wolfsburg loopt nog.' : '') + ' Zuidwaarts, naar de grootste haven van Europa.',
    keuze: { id: 'G3', vraag: 'Fatma kan de kranen voor jouw kant laten draaien, zodat je lading kunt verplaatsen, of ze legt de kranen plat, zodat het Bewind de terminal niet meer in komt. Wat kies je?', opties: [
      { w: 'kranen', label: 'Zet de kranen aan', gevolg: 'De kranen komen in beweging. Fatma stuurt ze met twee vingers, zoals ze dat al dertig jaar deed.' },
      { w: 'plat', label: 'Leg de kranen plat', gevolg: 'De kranen zakken. Fatma zegt dat een kraan in rust het mooiste is wat een haven heeft.' }] },
    stappen: [{ t: 10, wie: 'Fatma', tekst: 'Fatma, kraanmachinist. Ik zat veertig meter hoog. Nu zit ik hier met mijn voeten op de grond en dat voelt verkeerd.' },
      { t: 130, wie: 'Pim', tekst: 'Voertuigen zonder bestuurder. Ik zeg: een voertuig dat nergens heen wil, is veiliger dan een dat overal heen wil.' },
      { t: 250, wie: 'Tjits', tekst: 'Het ritme klinkt uit de kranen, elke arm een tel. Het is een danszaal voor machines.' },
      { t: 15, als: kranen, wie: 'Fatma', tekst: 'Ze draaien. Ik leg de containers waar jij ze nodig hebt.' }],
    gebeurt: [
      { t: 30, als: kranen, soort: 'kolom', van: [-60, 0], kinds: [['soldaat', 4], ['raket', 2]], wat: 'Versterking van de kade' },
      { t: 110, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Zonder bestuurder! Een groep met een tank erbij.' } },
      { t: 190, soort: 'rooftocht', kinds: [['jeep', 3]] },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 10 }],
    journaal: (k) => k.G3 === 'kranen' ? 'De kranen op de Maasvlakte draaien weer. Fatma zegt dat de haven niet leeg is als er iemand boven zit.' : 'De kranen op de Maasvlakte liggen plat. Fatma zegt dat dit de eerste keer in tien jaar is dat ze de lucht ziet zonder iets ertussen.' }));

  M.push(M0('Geneve', { kaart: 'e-ch-geneve', doel: 'fort', fortS: 360, vij: [FRV({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -30, -4], [0, 'toren', -30, 4]],
    echt: 'Bij Geneve ligt het CERN-laboratorium. De grote deeltjesversneller (LHC) is een ring van 27 kilometer omtrek, ongeveer honderd meter onder de grond, en draait sinds 2008. In 2012 werd er het Higgs-deeltje aangetoond.',
    tekst: 'Een lege vlakte boven een enorme ronde tunnel. Dr. Aline, natuurkundige, houdt de controlekamer. Het Bewind wil de ring overnemen. Houd de ringtoren ruim zes minuten, tot de hulp er is.',
    terug: () => 'Maasvlakte is vrij. Zuidwaarts, naar de ring onder de grond.',
    stappen: [{ t: 10, wie: 'Aline', tekst: 'Aline, natuurkundige. De ring is de grootste machine die mensen ooit bouwden. Ik wil niet dat hij als wapen wordt gebruikt.' },
      { t: 130, wie: 'Tjits', tekst: 'Het ritme zit in de ring, elke rondje precies een tel. Het Bewind wil hem als klok gebruiken.' },
      { t: 300, wie: 'Aline', tekst: 'Nog dertig seconden, dan is de hulp er.' }],
    gebeurt: [
      { t: 70, soort: 'golf', kinds: [['soldaat', 4]], schaal: false, zeg: { wie: 'Pim', tekst: 'Eerste groep, vanuit het oosten. Over de vlakte.' } },
      { t: 150, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 230, soort: 'golf', kinds: [['tank', 1], ['soldaat', 3]], schaal: false },
      { t: 320, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 8 }],
    journaal: () => 'De ring bij Geneve is van ons. Aline zegt dat de grootste machine ter wereld nu stil is, en dat dat zelden is voorgekomen.' }));

  M.push(M0('Cruquius', { kaart: 'e-nl-cruquius', vij: [NLV({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -32, -10], [0, 'toren', -32, -4]],
    echt: 'Het Cruquiusgemaal bij Haarlem (1849) pompte de Haarlemmermeer droog met een van de grootste stoommachines die ooit zijn gebouwd. Het gebouw is nu een museum. De machine staat er nog, met zijn grote balken boven de vloer.',
    tekst: 'Een oud stoomgemaal aan een brede vaart. Wim, stoker, kent de grote machine van binnen. Het Bewind wil hem als zender gebruiken. Laat Wim de pompen draaien om het signaal te verstoren, of zet ze vast en bouw er een dam voor? Neem de dijken.',
    terug: (k) => 'Geneve is vrij.' + (k.G3 === 'kranen' ? ' De kranen van de Maasvlakte draaien.' : ' De kranen van de Maasvlakte liggen plat.') + ' Terug naar de lage landen, naar het oude gemaal.',
    keuze: { id: 'G4', vraag: 'Wim kan de pompen laten draaien: ze verstoren het signaal van het Bewind, maar het gemaal kan dan niet meer worden verplaatst. Of hij zet ze vast en je bouwt een dam in de vaart. Wat kies je?', opties: [
      { w: 'molens', label: 'Laat de pompen draaien', gevolg: 'De grote balken gaan op en neer. Wim zegt dat dit het mooiste geluid is dat hij kent.' },
      { w: 'dam', label: 'Zet ze vast en bouw de dam', gevolg: 'De machine staat stil. Wim zegt dat hij hem nooit eerder vast zag, en dat het hem pijn doet.' }] },
    stappen: [{ t: 10, wie: 'Wim', tekst: 'Wim, stoker. De machine staat hier al bijna twee eeuwen. Hij draait niet voor geld, maar voor droge voeten.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme klinkt tussen de pompen, van de een naar de ander. Als ze gaan draaien, valt het uit elkaar.' },
      { t: 15, als: molens, wie: 'Wim', tekst: 'Ze draaien. Elke slag gaat tegen hun ritme in.' },
      { t: 250, wie: 'Pim', tekst: 'Een balk die op en neer gaat als een slapende reus. Ik zeg: een pomp is de eerste echte machine.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-12, -18], [12, -18]] },
      { t: 100, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Langs de dijk! Een groep met een tank erbij.' } },
      { t: 180, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 270, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: (k) => k.G4 === 'molens' ? 'De pompen bij Cruquius draaien. Wim zegt dat water niet weet wie er wint, en dat dat de eerlijkste kracht is.' : 'De machine bij Cruquius staat vast. Wim zegt dat hij wacht, en dat wachten ook een kunst is.' }));

  M.push(M0('Lemmer', { kaart: 'e-nl-lemmer', geld: 1800, silo: true, vij: [MA({ geld: 450, moe: 'licht' }), NLV({ geld: 350, silo: false, moe: 'licht' })],
    start: [[0, 'toren', -34, 8], [0, 'toren', -34, 14]],
    echt: 'Het Woudagemaal bij Lemmer werd in 1920 geopend en is het grootste stoomgemaal ter wereld dat nog in gebruik is. Het houdt Friesland droog. Het staat sinds 1998 op de werelderfgoedlijst en draait nog altijd op stoom.',
    tekst: 'Het laatste gemaal, het grootste stoomgemaal dat nog draait. Tjalling, machinist, heeft het ketelhuis in zijn handen. Het Bewind wil de pompen overnemen en Friesland laten overstromen. Houd het ketelhuis en breek het ritme.',
    terug: (k) => 'Cruquius is vrij.' + (k.G4 === 'molens' ? ' De pompen draaien nog.' : ' De machine staat vast.') + ' Naar het gemaal waar het allemaal begon.',
    stappen: [{ t: 10, wie: 'Tjalling', tekst: 'Tjalling, machinist. Ik stook de ketels. Het is warm, het is stil, het is mijn werk, en niemand mag het van me afpakken.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme zit in de pomp. Elke zuigslag een tel. Dit is waar het begon, Bosma. Hier klopt het echt.' },
      { t: 250, wie: 'Verheul', tekst: 'Een laatste kennisgeving voor de machines. Het peil, Bosma, wacht al tijden. Ik zeg niets meer.' }],
    gebeurt: [
      { t: 5, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-20, 20], [-20, 6]] },
      { t: 100, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de sluis! Een groep met een tank erbij.' } },
      { t: 170, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['jeep', 3]], van: [52, -26] },
      { t: 240, soort: 'rooftocht', kinds: [['jeep', 3]] },
      { t: 310, soort: 'hinderlaag', kinds: [['soldaat', 5], ['raket', 2]], afstand: 10 }],
    journaal: () => 'Lemmer is vrij. De pompen draaien op stoom en Friesland blijft droog. Tjalling zegt dat dit is wat een machine hoort te doen.' }));

  E.registreer({ deel: 8, titel: 'Machines', kaarten: K, missies: M, opKeuzes(k) { E.keuzes = k; } });
})();
