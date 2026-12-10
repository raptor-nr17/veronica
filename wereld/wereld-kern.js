// Vrouwezand (678/185): de open wereld rond Stavoren. EEN wereld waarin alles samenkomt: lopen, varen, vissen, schatkisten
// (Havenschat als puzzel in de kist), een eigen vloot die vanzelf vist (het idee van Havenbaas), en stormen die de dijk raken
// (het idee van Stormhaven). Pure functies: geen DOM, geen klok, geen toeval. De wereld wordt uit een vast zaad gemaakt, dus is
// hij op elk toestel en bij elke start precies hetzelfde. De pagina geeft de verstreken tijd mee (stap) en tekent.
//
// Eerlijk spelen: reclame ALLEEN als de speler er zelf om vraagt (678/193: een filmpje voor munten, nooit ongevraagd), niets te koop
// met echt geld, geen tijdsdruk: een storm neemt nooit iets af (hij maakt
// alleen de vloot trager tot je de dijk herstelt), en wie weg was krijgt hoogstens acht uur aan opbrengst, zonder straf.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.WereldKern = maak();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var B = 160, H = 120, ZAAD = 1876;
  var T = { DIEP: 0, ONDIEP: 1, ZAND: 2, GRAS: 3, BOS: 4, AKKER: 5, WEG: 6, KADE: 7, HUIS: 8, DIJK: 9 };
  var LOOP = [0, 0, 1, 1, 1, 1, 1, 1, 0, 1];   // per tegelsoort: kun je erop lopen
  var VAAR = [1, 1, 0, 0, 0, 0, 0, 0, 0, 0];   // en erop varen
  var VIS = {
    spiering: { naam: 'Spiering', waarde: 1 }, baars: { naam: 'Baars', waarde: 2 },
    snoekbaars: { naam: 'Snoekbaars', waarde: 4 }, paling: { naam: 'Paling', waarde: 7 },
  };
  var VISSOORTEN = ['spiering', 'baars', 'snoekbaars', 'paling'];
  // Wat er op de werf te koop is. Elk ding heeft niveaus; de prijs staat vooraf op het scherm.
  var WERF = {
    net: { naam: 'Groter net', uitleg: 'Meer vis per worp.', waarden: [2, 3, 4, 6, 8], prijzen: [60, 180, 500, 1400] },
    ruim: { naam: 'Groter ruim', uitleg: 'Meer vis mee in je jol.', waarden: [10, 20, 35, 60, 100], prijzen: [80, 220, 600, 1600] },
    motor: { naam: 'Buitenboordmotor', uitleg: 'Je jol vaart sneller.', waarden: [4.5, 5.5, 6.5, 7.5], prijzen: [100, 300, 900] },
    koelhuis: { naam: 'Koelhuis', uitleg: 'Je vloot kan meer bewaren in de haven.', waarden: [200, 500, 1200, 3000, 8000], prijzen: [150, 400, 1100, 3000] },
  };
  // 678/187: HET BEDRIJF. Je begint met een hengel aan de kade. Meer hengels koop je erbij; een visser die je aanneemt vist met een vrije
  // hengel voor jou (jij houdt er zelf een vast). Daarna boten: elke boot heeft eigen plekken, en per boot koop je hengels en personeel.
  // Een hengel zonder visser vangt niets, en een visser zonder hengel ook niet: wat telt is het kleinste van de twee.
  var WAL = { hengelMax: 4, hengelPrijzen: [25, 80, 200], visserPrijzen: [40, 110, 260], perS: 0.12 };
  var BOOT = {
    sloep: { naam: 'Sloep', plekken: 2, prijs: 150, factor: 1 },
    kotter: { naam: 'Kotter', plekken: 4, prijs: 600, factor: 1.4 },
    trawler: { naam: 'Trawler', plekken: 6, prijs: 1800, factor: 2 },
  };
  // 678/240 (eigenaar, 6 dec: "de boten kun je aanklikken en de poppetjes zie je allemaal op de boten en kun je per persoon aanklikken"):
  // de maat van een boot en de plek van elke opvarende staan HIER, zodat de tekening en het aantikken dezelfde plek gebruiken.
  var BOOTMAAT = { sloep: 1.5, kotter: 2.1, trawler: 2.7 };
  var NAMEN = ['Sjoerd', 'Wiebe', 'Hylke', 'Douwe', 'Jelle', 'Tjitske', 'Anke', 'Sietske', 'Fokje', 'Hidde', 'Ruurd', 'Baukje', 'Gerrit', 'Lieuwe', 'Aukje', 'Teake'];
  function dekLokaal(soort, i) {   // i = -1 de kapitein in het stuurhuis; anders zitplek i langs de kant (in de boot, voor de schaal)
    if (i < 0) return { x: -0.25, y: 0 };
    var pl = (BOOT[soort] || BOOT.kotter).plekken, per = Math.ceil(pl / 2), kant = i % 2 ? 1 : -1, r = Math.floor(i / 2);
    return { x: per === 1 ? 0.25 : 0.04 + r * (0.46 / (per - 1)), y: kant * 0.165, kant: kant };
  }
  function opvarenden(w, s, n) {   // wie er op boot n is, met de plek op de kaart; leeg als de boot geen bemanning heeft
    var b = s.boten[n]; if (!b || bemand(b) < 1) return [];
    var k = kotterPositie(w, s, n, s.tijd), m = BOOTMAAT[b.soort] || 1, c = Math.cos(k.richting), sn = Math.sin(k.richting), uit = [];
    for (var i = -1; i < bemand(b); i++) {
      var l = dekLokaal(b.soort, i), nm = NAMEN[Math.floor(hash(n, i + 1, 61) * NAMEN.length) % NAMEN.length];
      uit.push({ id: 'bem-' + n + '-' + (i + 1), boot: n, plek: i, kapitein: i < 0, naam: nm, x: k.x + m * (l.x * c - l.y * sn), y: k.y + m * (l.x * sn + l.y * c) });
    }
    return uit;
  }
  // 678/250 (eigenaar, 6 dec: "ik wil ieder bemanningslid wat zien doen aan boord"). Zoals op een echte vissersboot heeft iedereen een
  // vaste taak aan dek: de dekbaas bedient het tuig, de sorteerder sorteert, de ijsmeester ijst het ruim, de netboeter maakt het net
  // heel, en de dekknechten helpen waar het moet. Wat hij NU doet hangt af van zijn taak en van waar de boot is.
  var DEKROL = ['dekbaas', 'sorteerder', 'ijsmeester', 'netboeter', 'dekknecht', 'dekknecht'];
  var DEKWERK = {
    dekbaas: { uit: 'Maakt lijnen klaar', terug: 'Haalt lijnen binnen', lossen: 'Lost de kratten', binnen: 'Rolt touw op' },
    sorteerder: { uit: 'Zet aas klaar', vist: 'Sorteert de vangst', terug: 'Sorteert de vangst', lossen: 'Draagt een krat', binnen: 'Spoelt het dek' },
    ijsmeester: { uit: 'Schept ijs klaar', vist: 'Ijst het ruim', terug: 'Ijst het ruim', lossen: 'Telt de kratten', binnen: 'Rust uit' },
    netboeter: { uit: 'Boet het net', terug: 'Boet het net', lossen: 'Draagt een krat', binnen: 'Boet het net' },
    dekknecht: { uit: 'Boent het dek', terug: 'Strip de vis', lossen: 'Draagt een krat', binnen: 'Eet een broodje' },
  };
  function dekrol(plek) { return DEKROL[Math.max(0, plek) % DEKROL.length]; }
  function bezigheid(w, s, n, kapitein, plek) {   // wat een opvarende NU doet, in hoogstens drie woorden
    var k = kotterPositie(w, s, n, s.tijd), m = methodeVan(s.boten[n]);
    if (kapitein) return { uit: 'Stuurt uit', vist: 'Zoekt vis', terug: 'Stuurt naar huis', lossen: 'Meert af', binnen: 'Rust uit' }[k.fase] || 'Rust uit';
    var r = dekrol(plek || 0), d = DEKWERK[r];
    if (k.fase === 'vist' && !d.vist) return { hengel: 'Vist met hengel', beug: 'Zet de beug', net: 'Haalt net in' }[m];
    return d[k.fase] || 'Rust uit';
  }
  // 678/250: wat er gevangen is, per visser en per boot. De kern telt wat er echt in het krat komt (dus na de grens van het koelhuis),
  // verdeeld naar wie het ving. Zo kan elke visser zeggen hoeveel hij al binnenhaalde.
  function vangstDelen(s) {
    var wal = walPerS(s), eig = s.werk.eigen ? WAL.perS * kadeFactor(s) : 0, schip = s.werk.schipper ? WERK.schipper.perS * waarde(null, s, 'net') : 0, mul = (s.werk.timmerman ? 1 + WERK.timmerman.bonus : 1) * (heldActief(s, 'schipper') ? 2 : 1) * (feestIs(s, 'storm') ? 1.5 : 1);
    var wf = windF(s);
    return { wal: wal, eigen: eig + schip, boten: s.boten.map(function (b) { return bootPerS(b) * bootTuigFactor(s) * mul * wf; }) };
  }
  function telVangst(s, erbij) {
    if (!(erbij > 0)) return; var d = vangstDelen(s), tot = d.wal + d.eigen; d.boten.forEach(function (x) { tot += x; }); if (!(tot > 0)) return;
    s.vangst.wal += erbij * d.wal / tot; s.vangst.eigen += erbij * d.eigen / tot;
    d.boten.forEach(function (x, i) { s.vangst.boten[i] = (s.vangst.boten[i] || 0) + erbij * x / tot; });
  }
  function visserVangst(s, wie, n) {   // wie: 'kade' (n = welke kadevisser) of 'boot' (n = welke boot): wat EEN visser ving, afgerond
    if (wie === 'kade') return Math.floor(s.vangst.wal / Math.max(1, walBemand(s)));
    if (wie === 'eigen') return Math.floor(s.vangst.eigen);
    var b = s.boten[n]; return b ? Math.floor((s.vangst.boten[n] || 0) / Math.max(1, bemand(b))) : 0;
  }
  // 678/205 (eigenaar, 4 dec 13:18: "dat je de manieren van vissen kan kiezen"): per boot een vismanier. De hengel heeft elke boot;
  // een beug (lange lijn met haken) en een sleepnet koop je een keer per boot, daarna kies je vrij. Een sloep kan geen net slepen.
  var METHODEN = {
    hengel: { naam: 'Hengel', ik: '🎣', factor: 1, prijs: 0, minPlekken: 0 },
    beug: { naam: 'Beug', ik: '🪝', factor: 1.3, prijs: 220, minPlekken: 0 },
    net: { naam: 'Sleepnet', ik: '🕸', factor: 1.7, prijs: 650, minPlekken: 4 },
  };
  var METHODE_VOLGORDE = ['hengel', 'beug', 'net'];
  // 678/191 (eigenaar, 4 dec: "bij ieder dingetje moet je een vakje zien waar je een arbeider kan plaatsen; ik koop een visser maar die doet
  // niks"). DE KETEN: vangen (kade en boten) -> brengen (de drager) -> verkopen (de verkoper op de afslag). De visser ving wel, maar zijn
  // vangst lag onzichtbaar in het koelhuis tot je hem ophaalde. Nu ligt de vangst in een krat aan de kade (s.kas), brengt een drager hem naar
  // de afslag (s.markt) en maakt een verkoper er munten van -- elk met een eigen vakje op de plek zelf, en een eigen niveau. Zonder drager
  // of verkoper doe je dat stuk zelf (ophalen bij de havenmeester). De traagste plek bepaalt hoeveel je verdient.
  var WERK = {
    drager: { naam: 'Drager', prijs: 30, perS: [0.5, 1, 2, 4, 8, 16, 32], prijzen: [90, 250, 700, 1900, 5000, 13000] },
    verkoper: { naam: 'Verkoper', prijs: 45, perS: [0.5, 1, 2, 4, 8, 16, 32], prijzen: [90, 250, 700, 1900, 5000, 13000] },
    timmerman: { naam: 'Timmerman', prijs: 250, bonus: 0.25 },
    // 678/193 (eigenaar, 4 dec: "alle taken in de game moeten gemanaged kunnen worden"): ook wat tot nu toe alleen handwerk was krijgt een
    // vakje. De hulpvisser vist met JOUW eerste hengel, de schipper vist met je jol, de dijkwerker herstelt de dijk na een storm en de
    // schatzoeker opent (langzaam, met een ster) de kisten die je al gezien hebt. De kist met de ring blijft van jou: dat is het verhaal.
    eigen: { naam: 'Hulpvisser', prijs: 50 },
    schipper: { naam: 'Schipper', prijs: 120, perS: 0.05 },
    dijkwerker: { naam: 'Dijkwerker', prijs: 150, elkeS: 20 },
    schatzoeker: { naam: 'Schatzoeker', prijs: 400, elkeS: 120 },
    // 678/241 (eigenaar, 6 dec: "alle dingen moeten met personeel volledig geautomatiseerd worden, zodat het op een gegeven moment
    // helemaal vanzelf gaat en je steeds verder de wereld in bouwt"). De stuurman stuurt het handelsschip uit en lost de lading; de
    // bedrijfsleider zet de munten aan het werk: hij maakt wat er al staat sneller en vult lege plekken aan de kade en op de boten.
    // NIEUWE dingen (een boot, een gebied, een nieuwe stap, het schip) koopt hij NOOIT: de wereld in bouwen blijft van de speler.
    stuurman: { naam: 'Stuurman', prijs: 900 },
    bedrijfsleider: { naam: 'Bedrijfsleider', prijs: 1500, elkeS: 6, reserve: 0.25 },
    // 678/198 (idee 3): de rokerij. De roker haalt vis van de afslag en rookt hem; gerookte vis is twee keer zoveel waard.
    // 678/200 (idee 4): de viskraam. De pont uit Enkhuizen brengt toeristen; die kopen vis bij de kraam, voor meer dan op de afslag.
    kraam: { naam: 'Viskraam', prijs: 200, perS: [0.5, 1, 2, 4, 8, 16, 32], prijzen: [300, 800, 2100, 5600, 15000, 40000], waarde: 3 },
    // 678/200 (idee 5): de sluiswachter schut de jachten vanzelf; zonder hem doe je het zelf met een tik.
    sluis: { naam: 'Sluiswachter', prijs: 600 },
    roker: { naam: 'Roker', prijs: 300, perS: [0.5, 1, 2, 4, 8, 16, 32], prijzen: [400, 1000, 2600, 7000, 18000, 48000], waarde: 2 },
    // 678/204 (idee 7): nieuwe gebieden. Eerst de Morra: een palingvisser zet fuiken in het binnenmeer (paling is veel waard). Daarna
    // Enkhuizen: een haringbuis vaart over het meer en verkoopt daar. Elk gebied vangt en verkoopt zelf, los van de keten in het dorp.
    fuik: { naam: 'Palingvisser', prijs: 1500, perS: [0.1, 0.2, 0.4, 0.8, 1.6, 3.2, 6.4], prijzen: [2000, 5000, 13000, 34000, 90000, 240000], waarde: 7 },
    buis: { naam: 'Haringbuis', prijs: 8000, perS: [0.5, 1, 2, 4, 8, 16, 32], prijzen: [10000, 26000, 68000, 180000, 470000, 1200000], waarde: 5 },
  };
  // 678/263: wat iemand DOET, in hoogstens vier woorden; staat bovenaan het wolkje als je hem aantikt (ketens en bedrijven hebben hun eigen 'wat')
  var WAT = { kade: 'Vist aan de kade', boot: 'Vist op het meer', drager: 'Brengt vis naar afslag', verkoper: 'Verkoopt de vis', timmerman: 'Repareert de boten',
    eigen: 'Vist met jouw hengel', schipper: 'Vist met een jol', dijkwerker: 'Maakt de dijk', schatzoeker: 'Opent de kisten', stuurman: 'Vaart met de lading',
    bedrijfsleider: 'Koopt verbeteringen voor jou', handel: 'Vaart met de lading', kraam: 'Verkoopt aan toeristen', sluis: 'Laat boten door',
    roker: 'Rookt de vis', fuik: 'Vangt paling', buis: 'Vist op haring' };
  var NIVEAU_WERK = ['drager', 'verkoper', 'roker', 'kraam', 'fuik', 'buis'];
  var GEBIEDEN = ['fuik', 'buis'];   // de volgorde: Enkhuizen pas na de Morra
  var PONT = { elkeS: 90, toeristen: [3, 5, 8, 12, 18, 26, 40], max: 60 };   // 678/200: elke anderhalve minuut de pont
  var SLUIS = { elkeS: 60, max: 5, geld: 25, wachterS: 15 };              // 678/200: elke minuut een jacht, hoogstens vijf wachten   // de plekken met niveaus (sneller maken)
  // 678/209 (eigenaar, 4 dec: "het moet gedetailleerder, je ziet het verwerkingsproces niet; mijn ogen moeten het proces langer kunnen
  // volgen, met vrachtwagens die het naar de klanten brengen" -- en daarna: "ook een boerderij of een stad"). DE KETENS. Elke keten is een
  // rij stapjes, elk met een eigen plek, een eigen poppetje en een eigen niveau, en aan het eind een wagen die echt over de weg naar een
  // klant rijdt. Zo gaat het in het echt (FAO, visveiling Urk): aanlanden, sorteren op soort en maat, schoonmaken en ontweien, fileren,
  // op ijs, inpakken, de koelcel, en een koelwagen naar de klant. De koude keten mag niet breken: wat nog niet op ijs ligt BEDERFT, en
  // bedorven vis is alleen nog de afslagprijs waard -- nooit minder, je verliest nooit iets wat je zonder de keten ook had.
  // Spanning zonder straf: een trage plek laat een rij wachten (en die bederft), een warme dag laat sneller bederven, een bestelling heeft
  // een tijd (op tijd = fooi, te laat = de gewone prijs), en een storm laat de wagens langzamer rijden. Alles uit de speltijd, geen toeval.
  var KETEN_PERS = [0.5, 1, 2, 4, 8, 16, 32], KETEN_PRIJS = [1.2, 3, 8, 20, 55, 150];
  var OPSLAG_MAX = [40, 100, 250, 600, 1500, 4000, 10000], RIJ_MAX = 120, BEDERF_S = 240, LAAD_S = 3, LOS_S = 3;
  var KETENS = [
    { id: 'vis', naam: 'Visfabriek', product: 'vis', ik: '🐟', nodig: 'Eerst een verkoper', open: function (s) { return s.werk.verkoper > 0 || s.tellers.verdiend >= ZELF.ketenVanaf; },
      stappen: [
        { id: 'sorteer', naam: 'Sorteerder', wat: 'Op soort en maat', ik: '🗂', prijs: 800, waarde: 1.2, bederf: 1, plek: [14, 1] },
        { id: 'spoel', naam: 'Spoeler', wat: 'Schoon en ontweid', ik: '💧', prijs: 1300, waarde: 1.5, bederf: 1, plek: [16, 1] },
        { id: 'fileer', naam: 'Fileerder', wat: 'Fileren', ik: '🔪', prijs: 2000, waarde: 2.2, bederf: 1, plek: [18, 1] },
        { id: 'ijs', naam: 'IJsmeester', wat: 'Op ijs: koud', ik: '🧊', prijs: 3000, waarde: 2.5, bederf: 0, koud: true, plek: [20, 1] },
        { id: 'inpak', naam: 'Inpakker', wat: 'In dozen', ik: '📦', prijs: 4200, waarde: 2.9, bederf: 0, koud: true, plek: [23, 1] },
        { id: 'koelcel', naam: 'Koelcel', wat: 'Koud bewaren', ik: '❄', prijs: 5500, waarde: 3, bederf: 0, koud: true, opslag: true, woord: 'Bouw', plek: [26, 1] },
      ],
      wagen: { naam: 'Koelwagen', ik: '🚚', prijs: 7500, waarde: 4, bederf: 0, koud: true, plek: [29, 1], depot: [29, 0], cap: [8, 16, 32, 64, 128, 256, 512], snel: [3, 3.5, 4, 4.5, 5, 5.5, 6] } },
    { id: 'zuivel', naam: 'Boerderij', product: 'kaas', ik: '🧀', nodig: 'Eerst een sorteerder', open: function (s) { return s.ketens.vis.n[0] > 0 || zelfGedaan(s, 'vis-sorteer') >= ZELF.opent; },
      stappen: [
        { id: 'melk', naam: 'Melker', wat: 'Melkt de koeien', ik: '🐄', prijs: 1500, waarde: 1.5, bederf: 1.5, bron: 0.6, plek: [42, 3] },
        { id: 'koeler', naam: 'Melkkoeler', wat: 'Melk koud', ik: '🥛', prijs: 2200, waarde: 1.8, bederf: 0, koud: true, woord: 'Bouw', plek: [40, 3] },
        { id: 'kaas', naam: 'Kaasmaker', wat: 'Melk wordt kaas', ik: '🧀', prijs: 3200, waarde: 3, bederf: 0, plek: [38, 3] },
        { id: 'pakhuis', naam: 'Kaaspakhuis', wat: 'Kaas rijpt', ik: '🏚', prijs: 4500, waarde: 3.5, bederf: 0, opslag: true, woord: 'Bouw', plek: [35, 3] },
      ],
      wagen: { naam: 'Melkwagen', ik: '🚛', prijs: 6500, waarde: 5, bederf: 0, plek: [32, 3], depot: [30, 3], cap: [6, 12, 24, 48, 96, 192, 384], snel: [3, 3.5, 4, 4.5, 5, 5.5, 6] } },
    { id: 'graan', naam: 'Akker en molen', product: 'brood', ik: '🍞', nodig: 'Eerst een melker', open: function (s) { return s.ketens.zuivel.n[0] > 0 || zelfGedaan(s, 'zuivel-melk') >= ZELF.opent; },
      stappen: [
        { id: 'maai', naam: 'Maaier', wat: 'Oogst het graan', ik: '🌾', prijs: 2500, waarde: 1.2, bederf: 0, bron: 0.6, plek: [26, -6] },
        { id: 'molen', naam: 'Molenaar', wat: 'Graan wordt meel', ik: '⚙', prijs: 3500, waarde: 1.8, bederf: 0, plek: [37, -17] },
        { id: 'bak', naam: 'Bakker', wat: 'Meel wordt brood', ik: '🍞', prijs: 5000, waarde: 3.5, bederf: 0.5, plek: [32, -12] },
      ],
      // brood is vers: ook in de kar bederft het een beetje. Haast!
      wagen: { naam: 'Broodkar', ik: '🛒', prijs: 7000, waarde: 4.5, bederf: 0.5, plek: [32, -10], depot: [30, -10], cap: [8, 16, 32, 64, 128, 256, 512], snel: [3, 3.5, 4, 4.5, 5, 5.5, 6] } },
  ];
  // de klanten langs de weg: ze plaatsen bestellingen. weg = het punt op de weg waar de wagen stopt (vanaf het dorp gerekend)
  var KLANTEN = [
    { id: 'restaurant', naam: 'Het restaurant', ik: '🍽', wil: ['vis', 'kaas'], weg: [21, 8] },
    { id: 'herberg', naam: 'De herberg', ik: '🍺', wil: ['brood', 'kaas', 'vis'], weg: [12, -10] },
    { id: 'groothandel', naam: 'De groothandel', ik: '🏭', wil: ['vis', 'kaas', 'brood'], weg: [30, -44] },
  ];
  // DE STAD. Stavoren groeit als de inwoners krijgen wat ze willen: eerst alleen vis, later brood, dan kaas. Elk product heeft een wijk
  // waar de wagen het brengt. Tevreden inwoners worden er meer, en meer inwoners betalen meer huur. Ontevreden = de stad groeit niet;
  // er gaat nooit iemand weg.
  var WIJKEN = [
    { id: 'haven', naam: 'De havenbuurt', wil: 'vis', weg: [8, 4] },
    { id: 'markt', naam: 'Het marktplein', wil: 'brood', weg: [12, 0] },
    { id: 'kerk', naam: 'De kerkbuurt', wil: 'kaas', weg: [16, -4] },
  ];
  var STAD = { start: 30, max: 2000, eet: 0.004, voorraadMax: 300, groei: 0.0015, tevredenS: 30,
    niveaus: [
      { naam: 'Vissersdorp', wil: ['vis'], vanaf: 0, huur: 0.01 },
      { naam: 'Marktstad', wil: ['vis', 'brood'], vanaf: 80, huur: 0.015 },
      { naam: 'Handelsstad', wil: ['vis', 'brood', 'kaas'], vanaf: 200, huur: 0.02 },
      { naam: 'Hanzestad', wil: ['vis', 'brood', 'kaas'], vanaf: 450, huur: 0.03 },
    ] };
  var WARM = { elkeS: 1500, vanaf: 900, duur: 200 }, MARKTDAG = { elkeS: 1200, vanaf: 800, duur: 150 };
  // 678/268 (eigenaar: "ga ook door met de game"): meer weer, en alleen weer dat HELPT. Regen is koel (wat niet koel ligt bederft half zo
  // snel), wind uit zee laat de boten meer vangen. Uit dezelfde speeltijd als de warme dag, op een ander stuk van de ronde, dus nooit
  // tegelijk met warm. Nooit straf: zonder dit weer gaat alles gewoon zoals het ging.
  var REGEN = { elkeS: 1500, vanaf: 300, duur: 200 }, WIND = { elkeS: 1500, vanaf: 1200, duur: 150, boten: 1.2 };
  var BESTEL = { tussenS: 40, naFout: 30, tijd: 90, fooi: 0.5, bonus: 1.5 };
  var EXTRA_WERK = ['eigen', 'schipper', 'dijkwerker', 'schatzoeker', 'stuurman', 'bedrijfsleider'];   // 678/241: de laatste twee erbij
  // 678/253 (eigenaar, 6 dec: "een vliegveld, een botenbedrijf dat boten verkoopt, daardoor heb je verkeersbegeleiders nodig; alles moet
  // uitgebreid kunnen worden in de toekomst" -- en daarna: trekkers en boerderijen, havenpolitie, leger, brandweer, reiniging,
  // groenvoorziening, een supermarkt, een voetbalclub, een schaatsbaan en cafes). DE BEDRIJVEN. Een bedrijf is een rij rollen; elke rol
  // een vakje met niveaus, in volgorde open. Een rol die VERDIENT maakt ook iets wat de stad nodig heeft (BEHOEFTEN: drukte op de weg,
  // op het water, in de lucht, veiligheid, brandgevaar, afval, groen, grensbewaking). Een rol die DEKT neemt dat weg. Is er meer nodig
  // dan gedekt, dan verdient wie die behoefte maakt naar verhouding minder -- zoals de dienstgebouwen in een stadsbouwspel: politie,
  // brandweer, vuilnis en parken dekken wat de stad nodig heeft. Nooit straf: je verliest niets wat je had, je groeit alleen trager.
  // UITBREIDEN = EEN REGEL: een nieuw bedrijf in BEDRIJVEN (rollen met maakt of dekt), een nieuwe behoefte in BEHOEFTEN. De plek komt
  // vanzelf (vlak bij `plek`, vanaf het dorp), de pagina tekent elk bedrijf met zijn ik-teken, en de check loopt elk bedrijf af.
  var BEHOEFTEN = {
    weg: { naam: 'Verkeer op de weg', ik: '🚦', tekort: 'File' },
    water: { naam: 'Verkeer op het water', ik: '⚓', tekort: 'Druk op het water' },
    lucht: { naam: 'Verkeer in de lucht', ik: '🗼', tekort: 'Wachten in de lucht' },
    veilig: { naam: 'Veiligheid', ik: '👮', tekort: 'Onrustig' },
    brand: { naam: 'Brandveiligheid', ik: '🚒', tekort: 'Brandgevaar' },
    afval: { naam: 'Afval', ik: '🗑', tekort: 'Vuil op straat' },
    groen: { naam: 'Groen', ik: '🌳', tekort: 'Gras te lang' },
    grens: { naam: 'Grensbewaking', ik: '🎖', tekort: 'Rij bij de douane' },
  };
  var BEHOEFTE_VRIJ = 1, BEHOEFTE_DEKT = 2;   // een niveau van elke behoefte kan de stad zelf aan; een dienst dekt twee per niveau
  var BEDRIJVEN = [
    { id: 'loon', naam: 'Loonbedrijf', ik: '🚜', nodig: 'Eerst een maaier', plek: [52, 14], open: function (s) { return s.ketens.graan.n[0] > 0 || zelfGedaan(s, 'graan-maai') >= ZELF.opent; },
      rollen: [
        { id: 'trekker', naam: 'Trekkerchauffeur', wat: 'Ploegt de akkers', ik: '🚜', prijs: 4000, waarde: 9, maakt: ['weg'], woord: 'Koop trekker' },
        { id: 'combine', naam: 'Combinechauffeur', wat: 'Oogst voor de boer', ik: '🌾', prijs: 6000, waarde: 13, maakt: ['weg'], woord: 'Koop combine' },
        { id: 'mest', naam: 'Mestrijder', wat: 'Rijdt mest uit', ik: '💩', prijs: 5000, waarde: 11, maakt: ['weg', 'groen'] },
      ] },
    { id: 'verkeer', naam: 'Verkeersdienst', ik: '🚦', dienst: 'weg', plek: [46, 2], rollen: [
        { id: 'regelaar', naam: 'Verkeersregelaar', wat: 'Regelt de weg', ik: '🚦', prijs: 2500, dekt: 'weg' },
        { id: 'brug', naam: 'Brugwachter', wat: 'Draait de brug', ik: '🌉', prijs: 4000, dekt: 'weg' },
      ] },
    { id: 'boten', naam: 'Botenbouwer', ik: '⛵', nodig: 'Eerst een timmerman', bijWerf: true, plek: [0, 0], open: function (s) { return s.werk.timmerman > 0; },
      rollen: [
        { id: 'bouwer', naam: 'Scheepsbouwer', wat: 'Bouwt sloepen', ik: '🪚', prijs: 3500, waarde: 8, maakt: ['water', 'brand'] },
        { id: 'verkoper', naam: 'Botenverkoper', wat: 'Verkoopt boten', ik: '⛵', prijs: 5000, waarde: 12, maakt: ['water', 'grens'] },
      ] },
    { id: 'havenleiding', naam: 'Havenverkeersleiding', ik: '⚓', dienst: 'water', bijWerf: true, plek: [0, 0], rollen: [
        { id: 'leider', naam: 'Havenverkeersleider', wat: 'Regelt het water', ik: '⚓', prijs: 3000, dekt: 'water' },
        { id: 'loods', naam: 'Loods', wat: 'Brengt schepen binnen', ik: '🧭', prijs: 4500, dekt: 'water' },
      ] },
    { id: 'vlieg', naam: 'Vliegveld', ik: '✈', nodig: 'Eerst een botenverkoper', plek: [40, 5], open: function (s) { return s.bedrijven.boten.n[1] > 0; },
      rollen: [
        { id: 'grond', naam: 'Grondpersoneel', wat: 'Laadt de vracht', ik: '🧳', prijs: 7000, waarde: 16, maakt: ['lucht', 'grens'] },
        { id: 'piloot', vis: true, naam: 'Piloot', wat: 'Vliegt toeristen', ik: '✈', prijs: 12000, waarde: 27, maakt: ['lucht', 'brand'], woord: 'Koop vliegtuig' },
      ] },
    { id: 'toren', naam: 'Luchtverkeersleiding', ik: '🗼', dienst: 'lucht', plek: [36, 5], rollen: [
        { id: 'leider', naam: 'Luchtverkeersleider', wat: 'Regelt de lucht', ik: '🗼', prijs: 6000, dekt: 'lucht', woord: 'Bouw toren' },
      ] },
    { id: 'super', naam: 'Supermarkt', ik: '🛒', nodig: 'Eerst meer inwoners', plek: [56, 5], open: function (s) { return s.stad.inwoners >= 60 || s.tellers.verdiend >= 5000; },
      rollen: [
        { id: 'kassa', vis: true, naam: 'Caissiere', wat: 'Zit achter de kassa', ik: '🛒', prijs: 3000, waarde: 7, maakt: ['afval', 'veilig'] },
        { id: 'vakken', naam: 'Vakkenvuller', wat: 'Vult de schappen', ik: '📦', prijs: 3500, waarde: 8, maakt: ['afval', 'weg'] },
      ] },
    { id: 'cafe', naam: 'Cafes', ik: '🍺', nodig: 'Eerst een supermarkt', plek: [62, 5], open: function (s) { return s.bedrijven.super.n[0] > 0; },
      rollen: [
        { id: 'tapper', vis: true, naam: 'Barman', wat: 'Tapt bier', ik: '🍺', prijs: 3000, waarde: 7, maakt: ['afval', 'veilig'] },
        { id: 'kok', vis: true, naam: 'Kok', wat: 'Bakt kibbeling', ik: '🍳', prijs: 4000, waarde: 9, maakt: ['brand', 'afval'] },
        { id: 'terras', naam: 'Terras', wat: 'Zon op het terras', ik: '☀', prijs: 5000, waarde: 11, maakt: ['afval', 'groen'], woord: 'Bouw terras' },
      ] },
    { id: 'voetbal', naam: 'Voetbalclub', ik: '⚽', nodig: 'Eerst een cafe', plek: [56, 11], open: function (s) { return s.bedrijven.cafe.n[0] > 0; },
      rollen: [
        { id: 'trainer', naam: 'Trainer', wat: 'Traint het elftal', ik: '⚽', prijs: 6000, waarde: 13, maakt: ['groen'] },
        { id: 'kantine', vis: true, naam: 'Kantine', wat: 'Wedstrijddag', ik: '🌭', prijs: 7000, waarde: 15, maakt: ['weg', 'veilig', 'afval'] },
      ] },
    { id: 'schaats', naam: 'Schaatsbaan', ik: '⛸', nodig: 'Eerst een voetbalclub', plek: [66, 14], open: function (s) { return s.bedrijven.voetbal.n[0] > 0; },
      rollen: [
        { id: 'veger', naam: 'Baanveger', wat: 'Veegt het ijs', ik: '🧹', prijs: 7000, waarde: 15, maakt: ['groen'] },
        { id: 'koek', vis: true, naam: 'Koek en zopie', wat: 'Warme chocolademelk', ik: '☕', prijs: 8000, waarde: 17, maakt: ['afval', 'veilig'] },
      ] },
    { id: 'politie', naam: 'Havenpolitie', ik: '👮', dienst: 'veilig', plek: [52, -6], rollen: [
        { id: 'agent', naam: 'Agent', wat: 'Loopt zijn ronde', ik: '👮', prijs: 2500, dekt: 'veilig' },
        { id: 'boot', naam: 'Politieboot', wat: 'Vaart over de haven', ik: '🚤', prijs: 5000, dekt: 'veilig', woord: 'Koop boot' },
      ] },
    { id: 'brandweer', naam: 'Brandweer', ik: '🚒', dienst: 'brand', plek: [56, -6], rollen: [
        { id: 'man', naam: 'Brandweerman', wat: 'Staat paraat', ik: '🧑‍🚒', prijs: 3000, dekt: 'brand' },
        { id: 'wagen', naam: 'Brandweerwagen', wat: 'Rukt uit', ik: '🚒', prijs: 6000, dekt: 'brand', woord: 'Koop wagen' },
      ] },
    { id: 'reiniging', naam: 'Reiniging', ik: '🗑', dienst: 'afval', plek: [60, -6], rollen: [
        { id: 'vuilnis', naam: 'Vuilnisman', wat: 'Haalt het afval op', ik: '🗑', prijs: 2000, dekt: 'afval' },
        { id: 'veeg', naam: 'Veegwagen', wat: 'Veegt de straten', ik: '🧹', prijs: 4000, dekt: 'afval', woord: 'Koop veegwagen' },
      ] },
    { id: 'groen', naam: 'Groenvoorziening', ik: '🌳', dienst: 'groen', plek: [52, -9], rollen: [
        { id: 'hovenier', naam: 'Hovenier', wat: 'Maait en snoeit', ik: '🌳', prijs: 2000, dekt: 'groen' },
        { id: 'plant', naam: 'Boomplanter', wat: 'Plant bomen', ik: '🌱', prijs: 3500, dekt: 'groen' },
      ] },
    { id: 'leger', naam: 'Kazerne', ik: '🎖', dienst: 'grens', plek: [57, -9], rollen: [
        { id: 'marechaussee', naam: 'Marechaussee', wat: 'Bewaakt de grens', ik: '🎖', prijs: 5000, dekt: 'grens' },
        { id: 'genie', naam: 'Genie', wat: 'Zandzakken bij storm', ik: '🪖', prijs: 8000, dekt: 'grens' },
      ] },
  ];
  // 678/193: de beloonde reclame. De speler KIEST er zelf voor (een knop), en krijgt dan munten: vijftig, of twee minuten opbrengst van
  // zijn keten als dat meer is. Daarna even niet (speltijd, geen klok). De kern toont niets: hij beloont alleen als de pagina zegt dat
  // het filmpje helemaal gekeken is.
  var RECLAME = { munten: 50, wachtS: 45, ketenS: 120 };
  // 678/198 (idee 1 en 2): twee filmpjes erbij, allebei op eigen keuze. Wie terugkomt kan zijn opbrengst van terwijl hij weg was
  // verdubbelen (een keer per terugkomst), en een filmpje geeft een uur (speltijd) dubbele opbrengst van het hele bedrijf.
  var DUBBEL_S = 3600;
  // 678/198 (idee 8): het verhaal van het Vrouwtje, na de kist met de ring. Ze gooide haar ring in zee; hij kwam terug in een vis.
  // De ringvis zit vast in de zoveelste vis die je zelf vangt (uit de hash, geen toeval). Met de ring terug verdient alles een tiende meer.
  var SAGE = [
    { id: 'beeld', titel: 'Bekijk het beeld', beloning: 50 },
    { id: 'vis', titel: 'Vang de ringvis', beloning: 300 },
    { id: 'terug', titel: 'Breng de ring terug', beloning: 500 },
  ];
  var RING_BONUS = 1.1;
  // 678/199 (idee 6): het handelsschip. Je koopt het een keer en stuurt het weg, zoals de schippers van het Vrouwtje naar Danzig. Het
  // komt terug met lading die meer waard is dan je inzet. De reis telt door terwijl je weg bent (tot de acht uur van wegGeweest).
  var HANDEL = { prijs: 2500, reizen: { kort: { s: 1800, inzet: 300, terug: 600, naam: 'Kort', tijd: '30m' }, lang: { s: 14400, inzet: 1500, terug: 4500, naam: 'Lang', tijd: '4u' } } };
  // 678/199 (idee 12): de dagklus van de havenmeester. Welke klus het is komt uit het nummer van de dag; dat nummer geeft de PAGINA
  // (de datum), de kern rekent alleen. Een klus telt wat je vanaf het begin van de dag doet.
  var DAGKLUSSEN = [
    { id: 'vang', titel: 'Vang vis', teller: 'gevangen', n: [10, 20, 35] },
    { id: 'verkoop', titel: 'Verkoop vis', teller: 'verkocht', n: [15, 30, 50] },
    { id: 'verdien', titel: 'Verdien munten', teller: 'verdiend', n: [300, 900, 2500] },
    { id: 'net', titel: 'Vis met het net', teller: 'net', n: [10, 25, 45] },
  ];
  var DAG_BELONING = [150, 300, 600];
  // 678/232: de bekers. Een mijlpaal die je haalt licht op als icoon; hoogstens vier woorden erbij. Alles komt uit de stand zelf, er
  // telt niets extra mee. Alleen welke bekers al GEMELD zijn wordt bewaard, zodat elke beker een keer klinkt.
  function heeftKeten(s) { return KETENS.some(function (d) { var st = s.ketens[d.id]; return st && st.n.some(function (x) { return x > 0; }); }); }
  var BEKERS = [
    { id: 'vis100', ik: '🐟', label: 'Honderd vis', klaar: function (s) { return s.tellers.gevangen >= 100; } },
    { id: 'vis1000', ik: '🐠', label: 'Duizend vis', klaar: function (s) { return s.tellers.gevangen >= 1000; } },
    { id: 'munt1k', ik: '🪙', label: 'Duizend munten', klaar: function (s) { return s.tellers.verdiend >= 1000; } },
    { id: 'munt10k', ik: '💰', label: 'Tienduizend munten', klaar: function (s) { return s.tellers.verdiend >= 10000; } },
    { id: 'munt100k', ik: '👑', label: 'Honderdduizend munten', klaar: function (s) { return s.tellers.verdiend >= 100000; } },
    { id: 'boot1', ik: '⛵', label: 'Eerste boot', klaar: function (s) { return s.boten.length >= 1; } },
    { id: 'boot5', ik: '🚢', label: 'Vijf boten', klaar: function (s) { return s.boten.length >= 5; } },
    { id: 'keten', ik: '🏭', label: 'Eerste keten', klaar: heeftKeten },
    { id: 'stad1', ik: '🏘️', label: 'Marktstad', klaar: function (s) { return s.stad.niveau >= 1; } },
    { id: 'stad3', ik: '🏰', label: 'Hanzestad', klaar: function (s) { return s.stad.niveau >= 3; } },
    { id: 'kist5', ik: '🧰', label: 'Vijf schatten', klaar: function (s) { return Object.keys(s.kisten).length >= 5; } },
    { id: 'storm', ik: '⛈️', label: 'Storm doorstaan', klaar: function (s) { return s.stormen >= 1; } },
  ];
  var BOOTSOORTEN = ['sloep', 'kotter', 'trawler'], BOOT_MAX = 8, BOOT_PER_S = 0.15;
  var WEG_MAX_S = 8 * 3600;       // wie weg was krijgt hoogstens acht uur
  var PLEK_MAX = 8, PLEK_HERSTEL_S = 6;
  var STORM_DUUR = 40, STORM_TUSSEN = 900;
  var LOOP_SNEL = 4, BOS_REM = 0.7;

  // ---- ruis (vast zaad, alleen rekenen) ----
  function hash(x, y, z) {
    var h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function ruis(x, y, z) {
    var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    var u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    var a = hash(xi, yi, z), b = hash(xi + 1, yi, z), c = hash(xi, yi + 1, z), d = hash(xi + 1, yi + 1, z);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, z) { var t = 0, a = 0.5, f = 1; for (var i = 0; i < 4; i++) { t += a * ruis(x * f, y * f, z + i * 17); f *= 2; a *= 0.5; } return t / 0.9375; }

  // ---- de vaste geografie ----
  // 678/258 (eigenaar: "bewaar alle 2 de kaarten, dan kun je er meer levels van maken"): TWEE KAARTEN, uit dezelfde code.
  //  - 'stavoren' (678/256, de standaard): zoals het echte Stavoren -- de kaap, de sluis met het kanaal naar de Morra, de
  //    jachthaven, het station met het spoor, en wegwijzers naar wat buiten de kaart ligt.
  //  - 'fantasie' (de kaart van 678/185 tot 678/255): een rechte kust met een bult bij het dorp, de Morra in het noordoosten.
  // Een nieuwe kaart = een regel in KAARTEN (de kust, de Morra, en of de echte dingen erbij komen). wereld(naam) maakt hem.
  var KAARTEN = {
    // DE KUST VAN HET ECHTE STAVOREN. Stavoren is een kaap die naar het westen het IJsselmeer in steekt: ten noorden loopt de
    // kust naar het noordnoordoosten (Noorderdijk, richting Molkwerum), ten zuiden naar het zuidoosten (Suderstrand, richting het
    // Rode Klif en Laaxum). Bron: de wegen van Rijkswaterstaat in public/trekker/net/fryslan.json.gz (Noorderweg en Noorderdijk
    // lopen naar het NNO, Zuiderweg naar het ZO). De kaart is niet op schaal: de kaap is de vorm, niet de meter. De Morra ligt
    // landinwaarts aan het einde van het kanaal (de Warnser Feart) dat bij de Johan Frisosluis begint; op de echte kaart ~6 km.
    stavoren: { naam: 'Stavoren', echt: true, meer: { x: 147, y: 83, r: 7 },
      kust: function (y) { var d = y - 60, kaap = d < 0 ? -d * 0.42 : d * 0.5; return 62 + kaap * (1 - Math.exp(-Math.abs(d) / 14)) + (fbm(0.5, y / 20, ZAAD) - 0.5) * 7; } },
    fantasie: { naam: 'Fantasie', echt: false, meer: { x: 128, y: 32, r: 7 },
      kust: function (y) { return 70 + (fbm(0.5, y / 20, ZAAD) - 0.5) * 16 - 9 * Math.exp(-Math.pow((y - 60) / 16, 2)); } },
  };
  var KAART_STANDAARD = 'stavoren', GEO = KAARTEN[KAART_STANDAARD];
  function kust(y) { return GEO.kust(y); }
  var DORP_Y = 60, DORP_X = Math.round(kust(DORP_Y));   // wordt per kaart opnieuw gezet in zetKaart()
  var EILANDEN = [
    { id: 'noord', naam: 'Het Noordereiland', x: 32, y: 22, r: 9, bos: true },
    { id: 'zuid', naam: 'Het Zuidereiland', x: 30, y: 98, r: 6.5, bos: true },
    { id: 'klein', naam: 'Het Meeuweneiland', x: 14, y: 60, r: 3.5 },
    { id: 'vrouwezand', naam: 'Het Vrouwezand', x: DORP_X - 17, y: DORP_Y + 3, r: 2.6, zand: true },
  ];
  var MEER = GEO.meer;   // een binnenmeer (de Morra), met riet: alleen om te zien; per kaart
  function zetKaart(naam) {   // de kaart waar de vaste geografie (kust, dorp, Morra, eilanden) vanaf nu over gaat
    GEO = KAARTEN[naam] || KAARTEN[KAART_STANDAARD]; MEER = GEO.meer; DORP_X = Math.round(kust(DORP_Y));
    EILANDEN[3].x = DORP_X - 17; return GEO;
  }
  // Hoogte boven het water: positief = land. Gebruikt voor de tegels EN voor het zachte tekenen van de kust.
  function hoogteKust(x, y) { return (x - kust(y)) / 4 + (fbm(x / 9, y / 9, ZAAD + 1) - 0.5) * 1.2; }
  function hoogteEiland(x, y) {
    var h = -9, e;
    for (var i = 0; i < EILANDEN.length; i++) {
      e = EILANDEN[i];
      var d = Math.sqrt((x - e.x) * (x - e.x) + (y - e.y) * (y - e.y));
      var hi = (e.r - d) / 2.5 + (fbm(x / 5, y / 5, ZAAD + 9 + i) - 0.5) * 0.9;
      if (hi > h) h = hi;
    }
    return h;
  }
  function hoogte(x, y) {
    var h = Math.max(hoogteKust(x, y), hoogteEiland(x, y));
    var dm = Math.sqrt((x - MEER.x) * (x - MEER.x) + (y - MEER.y) * (y - MEER.y));
    var hm = (dm - MEER.r) / 2.2 + (fbm(x / 4, y / 4, ZAAD + 21) - 0.5) * 0.8;
    if (hm < h) h = hm;
    return h;
  }
  function bosWaarde(x, y) { return fbm(x / 7, y / 7, ZAAD + 3); }
  function akkerWaarde(x, y) { return fbm(x / 15, y / 15, ZAAD + 4); }

  var wereldCache = {}, laatsteKaart = KAART_STANDAARD;
  function wereld(naam) {
    naam = KAARTEN[naam] ? naam : (naam === undefined ? laatsteKaart : KAART_STANDAARD); laatsteKaart = naam;
    zetKaart(naam);   // ook bij een kaart uit het geheugen: hoogte() en kust() gaan over de kaart die je nu speelt
    if (wereldCache[naam]) return wereldCache[naam];
    var tegels = new Uint8Array(B * H), dorp = new Uint8Array(B * H), gebouwId = new Int16Array(B * H).fill(-1);
    var i, x, y;
    function zet(x, y, t) { if (x >= 0 && y >= 0 && x < B && y < H) tegels[y * B + x] = t; }
    function zand(x, y) { var e = EILANDEN[3], dx = x + 0.5 - e.x, dy = y + 0.5 - e.y; return dx * dx + dy * dy < e.r * e.r; }
    for (y = 0; y < H; y++) for (x = 0; x < B; x++) {
      var cx = x + 0.5, cy = y + 0.5, h = hoogte(cx, cy), t;
      if (h < -1.2) t = T.DIEP;
      else if (h < 0) t = T.ONDIEP;
      else if (h < 0.45) t = T.ZAND;
      else {
        var hk = hoogteKust(cx, cy), he = hoogteEiland(cx, cy);
        if (hk >= he && hk < 1.15 && x < 100) t = T.DIJK;
        else if (bosWaarde(cx, cy) > 0.6) t = T.BOS;
        else if (hk >= he && akkerWaarde(cx, cy) > 0.56) t = T.AKKER;
        else t = T.GRAS;
      }
      if (zand(x, y) && t !== T.DIEP) t = T.ZAND;
      tegels[y * B + x] = t;
    }
    // ---- het dorp Stavoren ----
    var VX = DORP_X, VY = DORP_Y, gebouwen = [];
    for (y = VY - 11; y <= VY + 11; y++) for (x = VX - 6; x <= VX + 21; x++) {
      var rx = x - VX, ry = y - VY;
      if (rx >= 0) { dorp[y * B + x] = 1; zet(x, y, T.GRAS); }
    }
    for (y = VY - 2; y <= VY + 2; y++) for (x = VX - 8; x <= VX + 9; x++) { zet(x, y, T.ONDIEP); dorp[y * B + x] = 1; }   // de haven
    for (x = VX - 5; x <= VX + 10; x++) { zet(x, VY - 3, T.KADE); zet(x, VY + 3, T.KADE); dorp[(VY - 3) * B + x] = 1; dorp[(VY + 3) * B + x] = 1; }
    for (y = VY - 2; y <= VY + 2; y++) zet(VX + 10, y, T.KADE);
    for (x = VX - 10; x < VX - 5; x++) for (y = VY - 4; y <= VY + 4; y++) if (tegels[y * B + x] !== T.DIEP) { zet(x, y, T.ONDIEP); }
    for (x = VX; x <= VX + 21; x++) { zet(x, VY - 4, T.WEG); zet(x, VY + 4, T.WEG); }
    for (y = VY - 11; y <= VY + 11; y++) { zet(VX + 12, y, T.WEG); zet(VX + 21, y, T.WEG); }
    for (x = VX + 11; x < B; x++) zet(x, VY, T.WEG);                     // de weg het land in
    for (y = 2; y < H - 2; y++) if (tegels[y * B + VX + 30] !== T.ONDIEP && tegels[y * B + VX + 30] !== T.DIEP) zet(VX + 30, y, T.WEG);   // en een noord-zuidweg
    function gebouw(soort, x0, y0, w, h, naam) {
      var id = gebouwen.length; gebouwen.push({ id: id, soort: soort, x: x0, y: y0, w: w, h: h, naam: naam || null });
      for (var yy = y0; yy < y0 + h; yy++) for (var xx = x0; xx < x0 + w; xx++) { zet(xx, yy, T.HUIS); gebouwId[yy * B + xx] = id; }
      return id;
    }
    gebouw('afslag', VX + 3, VY + 5, 4, 2, 'De afslag');
    gebouw('werf', VX + 8, VY + 5, 3, 2, 'De werf');
    gebouw('havenmeester', VX + 3, VY - 6, 3, 2, 'De havenmeester');
    gebouw('kerk', VX + 14, VY - 10, 3, 4, 'De kerk');
    // ---- 678/256: zoals het echte Stavoren ----
    // Ten zuiden van de stad: de Johan Frisosluis aan de kust, met daarachter het kanaal (de Warnser Feart) naar de Morra, en onder
    // de sluis de jachthaven (de Buitenhaven). De sluisdeuren zijn kade: vissersboten varen het kanaal niet in, lopen kan erover.
    var KY = VY + 19, kx0 = -1, sluisGat = null, station = null, spoor = [];
    if (GEO.echt) {
    for (x = 0; x < B; x++) if (LOOP[tegels[KY * B + x]] === 1) { kx0 = x; break; }
    if (kx0 > 0) {
      var kx1 = Math.floor(MEER.x - MEER.r + 2);   // het kanaal eindigt in de Morra
      for (x = kx0; x < kx1; x++) for (y = KY; y <= KY + 1; y++) {
        if (tegels[y * B + x] === T.WEG) continue;   // waar een weg kruist: een brug
        zet(x, y, x < kx0 + 2 ? T.KADE : T.ONDIEP);
      }
      for (y = KY - 1; y <= KY + 2; y++) for (x = kx0 - 2; x < kx0; x++) if (!LOOP[tegels[y * B + x]]) zet(x, y, T.ONDIEP);   // de voorhaven
      for (y = KY - 1; y <= KY + 2; y += 3) for (x = kx0; x < kx0 + 5; x++) zet(x, y, T.KADE);   // de sluiskolk heeft kades
      sluisGat = { x: kx0, y: KY };
      // de jachthaven: een kom aan open water, met steigers erin, zuidelijk van de sluis
      var jy = KY + 4, jx = -1; for (x = 0; x < B; x++) if (LOOP[tegels[jy * B + x]] === 1) { jx = x; break; }
      if (jx > 0) {
        for (y = jy; y <= jy + 3; y++) for (x = jx; x < jx + 5; x++) zet(x, y, T.ONDIEP);
        for (x = jx; x < jx + 6; x++) { zet(x, jy - 1, T.KADE); zet(x, jy + 4, T.KADE); }
        for (y = jy - 1; y <= jy + 4; y++) zet(jx + 5, y, T.KADE);
        for (y = jy; y <= jy + 2; y += 2) zet(jx + 2, y, T.KADE);
      }
      gebouw('sluishuis', kx0 + 1, KY - 3, 2, 2, 'De Johan Frisosluis');
    }
    // Ten noorden van de stad het station, met het spoor naar het oosten (de lijn naar Leeuwarden). Het spoor wordt alleen getekend:
    // lopen mag eroverheen, het is geen muur.
    station = gebouw('station', VX + 9, VY - 11, 3, 2, 'Het station');
    for (x = VX + 12; x < B; x++) spoor.push({ x: x, y: VY - 10 });
    }
    // Wegwijzers aan de rand naar wat buiten de kaart ligt.
    var wegwijzers = !GEO.echt ? [] : [
      { naam: 'Warns', x: B - 3, y: VY - 1, pijl: 'oost' },
      { naam: 'Molkwerum', x: VX + 31, y: 3, pijl: 'noord' },
      { naam: 'Laaxum', x: VX + 31, y: H - 4, pijl: 'zuid' },
      { naam: 'Enkhuizen', x: VX - 9, y: VY - 2, pijl: 'west' },
    ];
    // de vuurtoren op het noorderhavenhoofd, en de molen tussen de akkers
    var toren = gebouw('vuurtoren', VX - 5, VY - 3, 1, 1, 'De vuurtoren');
    var molenX = VX + 34, molenY = VY - 18;
    for (y = molenY - 2; y <= molenY + 2; y++) for (x = molenX - 2; x <= molenX + 2; x++) zet(x, y, T.GRAS);
    var molen = gebouw('molen', molenX, molenY, 1, 1, 'De molen');
    // het baken midden op het Noordereiland
    var ne = EILANDEN[0];
    for (y = ne.y - 1; y <= ne.y + 1; y++) for (x = ne.x - 1; x <= ne.x + 1; x++) zet(x, y, T.GRAS);
    var baken = gebouw('baken', ne.x, ne.y, 1, 1, 'Het baken');

    // ---- plekken waar je iets doet ----
    var POI = [
      { id: 'havenmeester', naam: 'De havenmeester', x: VX + 4, y: VY - 4, gebouw: 2 },
      { id: 'afslag', naam: 'De afslag', x: VX + 5, y: VY + 4, gebouw: 0 },
      { id: 'werf', naam: 'De werf', x: VX + 9, y: VY + 4, gebouw: 1 },
      { id: 'beeld', naam: 'Het Vrouwtje', x: VX + 1, y: VY - 3 },
      { id: 'vuurtoren', naam: 'De vuurtoren', x: VX - 4, y: VY - 3, gebouw: toren },
      { id: 'molen', naam: 'De molen', x: molenX, y: molenY + 1, gebouw: molen },
      { id: 'eiland', naam: 'Het baken op het Noordereiland', x: ne.x, y: ne.y + 1, gebouw: baken },
    ];
    var start = { x: VX + 2 + 0.5, y: VY + 4 + 0.5 }, bootStart = { x: VX + 2 + 0.5, y: VY + 2 + 0.5 }, havenMond = { x: VX - 9 + 0.5, y: VY + 0.5 };

    // ---- bereikbaarheid: het meer (vanaf de haven) en het land (lopend vanaf de kade of vanaf het meer) ----
    function lb(x, y) { return x >= 0 && y >= 0 && x < B && y < H && LOOP[tegels[y * B + x]] === 1; }
    function vb(x, y) { return x >= 0 && y >= 0 && x < B && y < H && VAAR[tegels[y * B + x]] === 1; }
    var meer = new Uint8Array(B * H), land = new Uint8Array(B * H), afstand = new Int32Array(B * H).fill(-1);
    function vul(mask, sx, sy, mag) {
      var rij = [sy * B + sx]; mask[sy * B + sx] = 1;
      for (var k = 0; k < rij.length; k++) {
        var p = rij[k], px = p % B, py = (p - px) / B;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          var nx = px + d[0], ny = py + d[1];
          if (mag(nx, ny) && !mask[ny * B + nx]) { mask[ny * B + nx] = 1; rij.push(ny * B + nx); }
        });
      }
    }
    vul(meer, Math.floor(havenMond.x), Math.floor(havenMond.y), vb);
    var zaden = [Math.floor(start.y) * B + Math.floor(start.x)];
    for (i = 0; i < B * H; i++) if (meer[i]) {
      var mx = i % B, my = (i - mx) / B;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { if (lb(mx + d[0], my + d[1])) zaden.push((my + d[1]) * B + mx + d[0]); });
    }
    zaden.forEach(function (p) { if (!land[p]) vul(land, p % B, (p - p % B) / B, lb); });
    // afstand vanaf de start (lopen + varen), voor de volgorde van de schatkisten
    (function () {
      var s0 = Math.floor(start.y) * B + Math.floor(start.x), rij = [s0]; afstand[s0] = 0;
      for (var k = 0; k < rij.length; k++) {
        var p = rij[k], px = p % B, py = (p - px) / B;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          var nx = px + d[0], ny = py + d[1], q = ny * B + nx;
          if (nx < 0 || ny < 0 || nx >= B || ny >= H || afstand[q] >= 0) return;
          if (!land[q] && !meer[q]) return;
          afstand[q] = afstand[p] + 1; rij.push(q);
        });
      }
    })();

    // ---- schatkisten: twintig, verspreid, elk met een puzzel uit Havenschat ----
    function eilandVan(x, y) {
      for (var k = 0; k < EILANDEN.length; k++) { var e = EILANDEN[k]; if ((x - e.x) * (x - e.x) + (y - e.y) * (y - e.y) < (e.r + 2) * (e.r + 2)) return e.id; }
      return null;
    }
    var kisten = [], bezet = [];
    function ver(x, y, lijst, min) { for (var k = 0; k < lijst.length; k++) if (Math.abs(lijst[k].x - x) + Math.abs(lijst[k].y - y) < min) return false; return true; }
    function vrijeTegel(x, y) {
      if (!land[y * B + x] || dorp[y * B + x]) return false;
      var t = tegels[y * B + x]; if (t === T.WEG || t === T.DIJK) return false;
      for (var k = 0; k < POI.length; k++) if (Math.abs(POI[k].x - x) + Math.abs(POI[k].y - y) < 3) return false;
      return true;
    }
    // de ring van het Vrouwtje ligt op het Vrouwezand
    var vz = EILANDEN[3];
    var ringPlek = null;
    for (y = Math.floor(vz.y) - 3; y <= vz.y + 3 && !ringPlek; y++) for (x = Math.floor(vz.x) - 3; x <= vz.x + 3; x++) if (land[y * B + x] && tegels[y * B + x] === T.ZAND) { ringPlek = { x: x, y: y }; break; }
    var kandidaten = [];
    for (i = 0; i < B * H; i++) { x = i % B; y = (i - x) / B; if (vrijeTegel(x, y)) kandidaten.push({ x: x, y: y, h: hash(x, y, ZAAD + 33), e: eilandVan(x, y) }); }
    kandidaten.sort(function (a, b) { return a.h - b.h; });
    var eisen = { noord: 2, zuid: 1, klein: 1 }, gekozen = [];
    kandidaten.forEach(function (k) {
      if (k.e && eisen[k.e] && ver(k.x, k.y, gekozen, 5) && (!ringPlek || ver(k.x, k.y, [ringPlek], 4))) { eisen[k.e]--; gekozen.push(k); }
    });
    kandidaten.forEach(function (k) {
      if (gekozen.length >= 19 || k.e || k.x < DORP_X - 2) return;
      if (afstand[k.y * B + k.x] < 6) return;
      if (ver(k.x, k.y, gekozen, 12)) gekozen.push(k);
    });
    gekozen.sort(function (a, b) { return afstand[a.y * B + a.x] - afstand[b.y * B + b.x]; });
    gekozen.forEach(function (k, n) { kisten.push({ id: 'k' + (n + 1), x: k.x, y: k.y, level: n, ring: false, eiland: k.e }); });
    if (ringPlek) kisten.push({ id: 'ring', x: ringPlek.x, y: ringPlek.y, level: 19, ring: true, eiland: 'vrouwezand' });

    // ---- visplekken op het meer ----
    var plekken = [];
    var water = [];
    for (i = 0; i < B * H; i++) if (meer[i] && !dorp[i]) { x = i % B; y = (i - x) / B; water.push({ x: x, y: y, h: hash(x, y, ZAAD + 55) }); }
    water.sort(function (a, b) { return a.h - b.h; });
    water.forEach(function (w) {
      if (plekken.length >= 12) return;
      var dm = Math.abs(w.x - havenMond.x) + Math.abs(w.y - havenMond.y);
      if (dm < 7 || w.x < 2 || w.y < 2 || w.x > B - 3 || w.y > H - 3) return;
      if (!ver(w.x, w.y, plekken, 13)) return;
      var soort = dm < 22 ? (plekken.length % 2 ? 'spiering' : 'baars') : dm < 45 ? 'snoekbaars' : 'paling';
      plekken.push({ id: 'p' + (plekken.length + 1), x: w.x, y: w.y, soort: soort });
    });
    // de kotters varen in een rechte lijn heen en weer: alleen plekken met open water ertussen
    function vrijWater(a, b) {
      var n = Math.ceil(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) * 2);
      for (var k = 0; k <= n; k++) { var px = Math.floor(a.x + (b.x + 0.5 - a.x) * k / n), py = Math.floor(a.y + (b.y + 0.5 - a.y) * k / n); if (!vb(px, py)) return false; }
      return true;
    }
    var kotterPlekken = plekken.filter(function (p) { return vrijWater(havenMond, p); });
    if (!kotterPlekken.length) kotterPlekken = [{ x: Math.floor(havenMond.x) - 6, y: Math.floor(havenMond.y) }];

    // ---- plekken in de dijk die bij een storm kunnen bezwijken ----
    var bressen = [], dijk = [];
    for (i = 0; i < B * H; i++) if (tegels[i] === T.DIJK && land[i]) { x = i % B; y = (i - x) / B; dijk.push({ x: x, y: y, h: hash(x, y, ZAAD + 77) }); }
    dijk.sort(function (a, b) { return a.h - b.h; });
    dijk.forEach(function (d) { if (bressen.length < 8 && ver(d.x, d.y, bressen, 9) && Math.abs(d.y - DORP_Y) > 12) bressen.push({ id: 'b' + (bressen.length + 1), x: d.x, y: d.y }); });

    wereldCache[naam] = {
      kaart: naam, kaartNaam: GEO.naam,
      B: B, H: H, T: T, tegels: tegels, dorp: dorp, gebouwId: gebouwId, gebouwen: gebouwen, pois: POI, kisten: kisten, plekken: plekken,
      kotterPlekken: kotterPlekken, bressen: bressen, eilanden: EILANDEN, meerMask: meer, landMask: land, start: start, bootStart: bootStart,
      havenMond: havenMond, dorpX: DORP_X, dorpY: DORP_Y, binnenmeer: MEER,
      sluisGat: sluisGat, station: station, spoor: spoor, wegwijzers: wegwijzers,   // 678/256
    };
    return wereldCache[naam];
  }

  function tegel(w, x, y) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= B || y >= H) return T.DIEP; return w.tegels[y * B + x]; }
  function kanLopen(w, x, y) { x = Math.floor(x); y = Math.floor(y); return x >= 0 && y >= 0 && x < B && y < H && LOOP[w.tegels[y * B + x]] === 1 && !(w.bezet && w.bezet[y * B + x]); }   // 678/278: een gebouw staat in de weg
  function kanVaren(w, x, y) { x = Math.floor(x); y = Math.floor(y); return x >= 0 && y >= 0 && x < B && y < H && w.meerMask[y * B + x] === 1; }

  // ---- de opdrachten: een verhaal over het Vrouwtje van Stavoren ----
  var OPDRACHTEN = [
    { id: 'havenmeester', wie: '⚓', reden: 'Je bent net aangekomen', titel: 'Ga naar de havenmeester', tekst: 'Je bent net in Stavoren. De havenmeester heeft een hengel voor je.',
      klaar: function (s) { return !!s.bezocht.havenmeester; }, plek: function (w) { return poi(w, 'havenmeester'); }, beloning: 10 },
    { id: 'hengel', wie: '⚓', reden: 'Eerst zelf vis vangen', titel: 'Vang drie vissen', tekst: 'Ga aan het water staan en gooi je hengel uit. Wacht op beet en haal op.',
      stap: function (s) { return { nu: s.tellers.gevangen, max: 3 }; }, klaar: function (s) { return s.tellers.gevangen >= 3; }, plek: function (w) { return steigers(w)[0]; }, beloning: 0 },
    { id: 'afslag', wie: '⚓', reden: 'Vis brengt munten op', titel: 'Verkoop je vis', tekst: 'Breng je vis naar de afslag. Daar krijg je munten.',
      stap: function (s) { return { nu: s.tellers.verkocht, max: 3 }; }, klaar: function (s) { return s.tellers.verkocht >= 3; }, plek: function (w) { return poi(w, 'afslag'); }, beloning: 15 },
    { id: 'visser', wie: '⚓', reden: 'Vissen kost veel tijd', titel: 'Zet een visser aan de kade', tekst: 'Loop naar het lege vakje aan de kade. Zet er een arbeider in.',
      klaar: function (s) { return s.wal.vissers >= 1; }, plek: function (w) { return werkplekPos(w, 'kade-1'); }, beloning: 10 },
    { id: 'drager', wie: '🧑', reden: 'Het krat raakt vol', titel: 'Zet een drager neer', tekst: 'De drager brengt de vis naar de afslag.',
      klaar: function (s) { return s.werk.drager >= 1; }, plek: function (w) { return werkplekPos(w, 'drager'); }, beloning: 0 },
    { id: 'verkoper', wie: '📦', reden: 'Afslag ligt vol vis', titel: 'Zet een verkoper neer', tekst: 'De verkoper maakt er munten van. Vanzelf.',
      klaar: function (s) { return s.werk.verkoper >= 1; }, plek: function (w) { return werkplekPos(w, 'verkoper'); }, beloning: 20 },
    { id: 'jol', wie: '⚓', reden: 'Vis op het meer', titel: 'Stap in je jol', tekst: 'Je jol ligt in de haven. Loop erheen en stap in.',
      klaar: function (s) { return !!s.tellers.instappen; }, plek: function (w, s) { return s.boot; }, beloning: 0 },
    { id: 'vangst', wie: '⚓', reden: 'Kringen betekenen vis', titel: 'Vis met je net', tekst: 'Vaar naar de kringen in het water en gooi je net uit. Vang er vijf.',
      stap: function (s) { return { nu: s.tellers.net, max: 5 }; }, klaar: function (s) { return s.tellers.net >= 5; }, plek: function (w, s) { return dichtsteBij(s, w.plekken); }, beloning: 10 },
    { id: 'boot', wie: '⚓', reden: 'Meer vis, minder werk', titel: 'Koop een boot', tekst: 'Op de werf koop je een boot. Die vist vanzelf, ook als je weg bent.',
      klaar: function (s) { return s.boten.length >= 1; }, plek: function (w) { return poi(w, 'werf'); }, beloning: 0 },
    { id: 'bemanning', wie: '🚢', reden: 'De boot vist weinig', titel: 'Meer hengels op je boot', tekst: 'Koop op de werf een hengel en een visser erbij voor je boot.',
      klaar: function (s) { return s.boten.some(function (b) { return bemand(b) >= 2; }); }, plek: function (w) { return poi(w, 'werf'); }, beloning: 20 },
    // 678/306 (eigenaar, 9 dec: "elk volgend huis moet een reden hebben"): DE BOUWSTAPPEN. Een dorpeling noemt een probleem (reden),
    // het gebouw lost het op, en wat er dan in het dorp verandert brengt het volgende probleem. Na de boot: je vissers wonen nergens.
    { id: 'huis', wie: '🧑', reden: 'Vissers hebben geen huis', bouw: 'huis', titel: 'Bouw een huis', tekst: 'Je vissers slapen op de kade. Tik op het gras bij het dorp en bouw een huis. Daar wonen ze, en ze betalen huur.',
      klaar: function (s) { return bouwAantal(s, 'huis') >= 1; }, plek: function (w, s) { return bouwPlekVoor(w, s, 'huis'); }, beloning: 20 },
    { id: 'kantoor', wie: '🏠', reden: 'Huur ophalen kost tijd', bouw: 'kantoor', titel: 'Bouw een kantoor', tekst: 'De huur blijft in het huis liggen tot jij hem ophaalt. Een kantoor met een manager haalt de huur vanzelf op.',
      klaar: function (s) { return bouwAantal(s, 'kantoor') >= 1; }, plek: function (w, s) { return bouwPlekVoor(w, s, 'kantoor'); }, beloning: 30 },
    { id: 'zone', wie: '⚓', reden: 'Het dorp wil groeien', bouw: 'huis', titel: 'Vul zone 1', tekst: 'Zet nog meer huizen in zone 1. Met vier gebouwen is de zone af en gaat zone 2 open. Dan kun je ook een pakhuis bouwen.',
      stap: function (s) { return { nu: Math.min(ZONE_KLAAR, inZone(s, 0).length), max: ZONE_KLAAR }; }, klaar: function (s) { return zoneAf(s, 0); }, plek: function (w, s) { return bouwPlekVoor(w, s, 'huis'); }, beloning: 40 },
    { id: 'pakhuis', wie: '📦', reden: 'De kratten zijn vol', bouw: 'pakhuis', titel: 'Bouw een pakhuis', tekst: 'Er wonen nu veel vissers en ze vangen veel. Het krat aan de kade is te klein. Een pakhuis maakt het krat groter.',
      klaar: function (s) { return bouwAantal(s, 'pakhuis') >= 1; }, plek: function (w, s) { return bouwPlekVoor(w, s, 'pakhuis'); }, beloning: 50 },
    { id: 'beeld', wie: '👵', reden: 'Ken het oude verhaal', titel: 'Groet het Vrouwtje', tekst: 'Op de noordkade staat het beeld van het Vrouwtje van Stavoren. Ga eens kijken: zij kijkt uit over het Vrouwezand.',
      klaar: function (s) { return !!s.bezocht.beeld; }, plek: function (w) { return poi(w, 'beeld'); }, beloning: 15 },
    { id: 'kist', wie: '👵', reden: 'Er liggen oude kisten', titel: 'Open je eerste schatkist', tekst: 'Overal rond Stavoren liggen kisten van vroeger. Elke kist heeft een slot: los de puzzel op en hij gaat open.',
      klaar: function (s) { return aantal(s.kisten) >= 1; }, plek: function (w, s) { return volgendeKist(w, s); }, beloning: 0 },
    { id: 'vuurtoren', wie: '⚓', reden: 'Zie het hele meer', titel: 'Klim op de vuurtoren', tekst: 'Loop over het noorderhavenhoofd naar de vuurtoren. Van boven zie je het hele meer.',
      klaar: function (s) { return !!s.bezocht.vuurtoren; }, plek: function (w) { return poi(w, 'vuurtoren'); }, beloning: 25 },
    { id: 'eiland', wie: '🔦', reden: 'Baken in het noorden', titel: 'Vaar naar het Noordereiland', tekst: 'Vanaf de vuurtoren zag je in het noorden een eiland met een baken. Vaar erheen en leg aan.',
      klaar: function (s) { return !!s.bezocht.eiland; }, plek: function (w) { return poi(w, 'eiland'); }, beloning: 40 },
    { id: 'dijk', wie: '⚓', reden: 'Er komt storm aan', titel: 'Herstel de dijk', tekst: 'Er komt een storm aan. Daarna lekt de dijk: zoek de plek waar het water erdoor komt en herstel hem.',
      klaar: function (s) { return s.tellers.hersteld >= 1; }, plek: function (w, s) { var b = openBres(w, s); return b || poi(w, 'havenmeester'); }, beloning: 30 },
    { id: 'molen', wie: '👵', reden: 'De molenaar weet meer', titel: 'Bezoek de molen', tekst: 'De molenaar weet waar de oude kisten liggen. Loop de weg het land in naar de molen tussen de akkers.',
      klaar: function (s) { return !!s.bezocht.molen; }, plek: function (w) { return poi(w, 'molen'); }, beloning: 30 },
    { id: 'schatten', wie: '🌾', reden: 'Hij weet de kisten', titel: 'Vind vijf schatten', tekst: 'De molenaar heeft je verteld waar de kisten liggen. Open er in totaal vijf.',
      stap: function (s) { return { nu: aantal(s.kisten), max: 5 }; }, klaar: function (s) { return aantal(s.kisten) >= 5; }, plek: function (w, s) { return volgendeKist(w, s); }, beloning: 60 },
    { id: 'ring', wie: '👵', reden: 'Ring van het Vrouwtje', titel: 'De ring van het Vrouwtje', tekst: 'Lang geleden gooide het rijke Vrouwtje van Stavoren haar ring in zee. Er groeide een zandbank voor de haven: het Vrouwezand. Daar ligt een kist. Vaar erheen.',
      klaar: function (s) { return !!s.kisten.ring; }, plek: function (w) { return kist(w, 'ring'); }, beloning: 150 },
    // 678/308 (eigenaar, 10 dec: "maak de game af"): HET EINDE. Het verhaal van de ring (de sage van 678/198: het beeld, de ringvis,
    // de ring terug) is nu een stap van de hoofdlijn, zodat de doelregel je naar het slot brengt. Is de ring terug, dan komt de
    // eindkaart; daarna speel je gewoon verder (alle schatten is een extra).
    { id: 'terug', wie: '👵', reden: 'Breng de ring terug', titel: 'Het verhaal van de ring', tekst: 'Het Vrouwtje gooide haar ring in zee, en hij kwam terug in een vis. Kijk bij haar beeld, vang de ringvis en breng de ring terug.',
      stap: function (s) { return { nu: Math.min(s.sage.stap, SAGE.length), max: SAGE.length }; }, klaar: function (s) { return sageKlaar(s); },
      plek: function (w, s) { var g = sage(w, s); return g && g.id === 'vis' ? steigers(w)[0] : poi(w, 'beeld'); }, beloning: 0 },
    { id: 'alles', wie: '👵', reden: 'Nog meer schatten', titel: 'Alle schatten van Stavoren', tekst: 'Je hebt de ring gevonden. Er liggen nog meer kisten rond het meer en op de eilanden. Vind ze allemaal.',
      stap: function (s, w) { return { nu: aantal(s.kisten), max: w.kisten.length }; }, klaar: function (s, w) { return aantal(s.kisten) >= w.kisten.length; }, plek: function (w, s) { return volgendeKist(w, s); }, beloning: 300 },
  ];
  // de volgorde van voor 678/306: een oude bewaarde stand telde zijn opdracht als nummer in DEZE lijst
  var OPDRACHTEN_OUD = ['havenmeester', 'hengel', 'afslag', 'visser', 'drager', 'verkoper', 'jol', 'vangst', 'boot', 'bemanning', 'beeld', 'kist', 'vuurtoren', 'eiland', 'dijk', 'molen', 'schatten', 'ring', 'alles'];
  function aantal(o) { return Object.keys(o).length; }
  function poi(w, id) { for (var i = 0; i < w.pois.length; i++) if (w.pois[i].id === id) return w.pois[i]; return null; }
  function kist(w, id) { for (var i = 0; i < w.kisten.length; i++) if (w.kisten[i].id === id) return w.kisten[i]; return null; }
  function dichtsteBij(s, lijst) {
    var best = null, bd = 1e9;
    lijst.forEach(function (p) { var d = Math.abs(p.x + 0.5 - s.speler.x) + Math.abs(p.y + 0.5 - s.speler.y); if (d < bd) { bd = d; best = p; } });
    return best;
  }
  function volgendeKist(w, s) {
    var dicht = w.kisten.filter(function (k) { return !s.kisten[k.id] && !k.ring; });
    if (!dicht.length) dicht = w.kisten.filter(function (k) { return !s.kisten[k.id]; });
    return dicht.length ? dicht[0] : null;
  }
  function openBres(w, s) { for (var i = 0; i < w.bressen.length; i++) if (s.bressen[w.bressen[i].id]) return w.bressen[i]; return null; }

  // ---- de stand ----
  function nieuw(w) {
    w = w || wereld();
    var s = {
      versie: 1, tijd: 0, speler: { x: w.start.x, y: w.start.y, richting: 0, inBoot: false, loopt: 0 }, boot: { x: w.bootStart.x, y: w.bootStart.y, richting: Math.PI },
      munten: 0, ruim: { spiering: 0, baars: 0, snoekbaars: 0, paling: 0 }, niveau: { net: 0, ruim: 0, motor: 0, koelhuis: 0 }, wal: { hengels: 1, vissers: 0 }, boten: [], kas: 0,
      werk: { drager: 0, verkoper: 0, timmerman: 0, eigen: 0, schipper: 0, dijkwerker: 0, schatzoeker: 0, stuurman: 0, bedrijfsleider: 0, roker: 0, kraam: 0, sluis: 0, fuik: 0, buis: 0 }, markt: 0, rest: 0, gerookt: 0,
      wegBonus: 0, dubbelTot: 0, sage: { stap: 0, vanaf: 0 }, kraam: { toeristen: 0, klok: 0 }, sluis: { wacht: 0, klok: 0, schut: 0 }, helden: { kaart: { schipper: 0, sjouwer: 0, koopvrouw: 0 }, tot: { schipper: 0, sjouwer: 0, koopvrouw: 0 } }, handel: { schip: 0, reis: null, rest: 0 }, dag: { nr: -1, start: {}, klaar: false }, feestGehaald: null, seizoen: { n: 0, start: 0 },
      werkKlok: { dijk: 0, schat: 0 }, leider: { klok: 0, uit: false, laatst: null, n: 0 }, reclame: { n: 0, vanaf: 0 }, ketens: nieuweKetens(), bedrijven: nieuweBedrijven(), havens: nieuweHavens(), auto: { aan: false, klok: 0, n: 0, laatst: null, tot: 0 }, stad: nieuweStad(), zelf: { n: {}, klaar: {} }, tuig: nieuwTuig(), boek: nieuwBoek(), vangst: { wal: 0, eigen: 0, boten: [] },
      kisten: {}, bressen: {}, bouw: [], bekers: [], spellen: { sudoku: 0, doolhof: 0, stok: 0 }, tekeningen: 0, opdracht: 0, bezocht: {}, tellers: { gevangen: 0, verkocht: 0, instappen: 0, hersteld: 0, verdiend: 0, worpen: 0, net: 0, keten: 0, huur: 0 },   // 678/306: huur ging verloren bij het laden
      voorraad: w.plekken.map(function () { return PLEK_MAX; }), herstelKlok: w.plekken.map(function () { return 0; }),
      stormen: 0, volgendeStorm: null, stormTot: null, gezien: new Uint8Array(B * H), meldingen: [],
      einde: null,   // 678/308: de speeltijd waarop je de ring terugbracht (null = nog niet)
    };
    ontdek(w, s, s.speler.x, s.speler.y, 7);
    bezetZet(w, s);   // 678/278: een nieuwe stand heeft nog niets gebouwd
    return s;
  }
  function ontdek(w, s, x, y, r) {
    var x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(B - 1, Math.floor(x + r)), y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(H - 1, Math.floor(y + r));
    for (var yy = y0; yy <= y1; yy++) for (var xx = x0; xx <= x1; xx++) if ((xx + 0.5 - x) * (xx + 0.5 - x) + (yy + 0.5 - y) * (yy + 0.5 - y) <= r * r) s.gezien[yy * B + xx] = 1;
  }
  function ontdekt(s) { var n = 0; for (var i = 0; i < s.gezien.length; i++) n += s.gezien[i]; return n / s.gezien.length; }
  function meld(s, tekst, soort) { s.meldingen.push({ tekst: tekst, soort: soort || 'info' }); if (s.meldingen.length > 20) s.meldingen.shift(); }

  function waarde(w, s, k) { return WERF[k].waarden[Math.min(s.niveau[k], WERF[k].waarden.length - 1)]; }
  function netGrootte(w, s) { return waarde(w, s, 'net'); }
  function ruimMax(w, s) { return waarde(w, s, 'ruim'); }
  function kasMax(w, s) { return waarde(w, s, 'koelhuis') * pakhuisFactor(s); }   // 678/278: een pakhuis geeft het krat meer ruimte
  function inRuim(s) { var n = 0; VISSOORTEN.forEach(function (k) { n += s.ruim[k]; }); return n; }
  function ruimWaarde(s) { var n = 0; VISSOORTEN.forEach(function (k) { n += s.ruim[k] * VIS[k].waarde; }); return n; }
  function snelheid(w, s) {
    if (s.speler.inBoot) return waarde(w, s, 'motor');
    return LOOP_SNEL * (tegel(w, s.speler.x, s.speler.y) === T.BOS ? BOS_REM : 1);
  }
  function openBressen(s) { return Object.keys(s.bressen).length; }
  function bemand(b) { return Math.min(b.hengels, b.personeel); }
  function methodeVan(b) { return METHODEN[b.methode] ? b.methode : 'hengel'; }
  function bootPerS(b) { return bemand(b) * BOOT_PER_S * BOOT[b.soort].factor * METHODEN[methodeVan(b)].factor; }
  // 678/205: de vismanier van boot i. Prijs = null als hij al van de boot is (of niet kan: een sloep sleept geen net).
  function methodeKan(s, i, m) { var b = s.boten[i], d = METHODEN[m]; return !!b && !!d && BOOT[b.soort].plekken >= d.minPlekken; }
  function methodeHeeft(s, i, m) { var b = s.boten[i]; return !!b && (m === 'hengel' || (b.netten || []).indexOf(m) >= 0); }
  function methodePrijs(s, i, m) { var b = s.boten[i]; if (!methodeKan(s, i, m) || methodeHeeft(s, i, m)) return null; return Math.round(METHODEN[m].prijs * BOOT[b.soort].factor); }
  function kiesMethode(w, s, i, m) {
    if (!methodeKan(s, i, m)) return false; var b = s.boten[i];
    if (!methodeHeeft(s, i, m)) { var pr = methodePrijs(s, i, m); if (s.munten < pr) return false; s.munten -= pr; b.netten = (b.netten || []).concat([m]); }
    if (m === 'hengel') delete b.methode; else b.methode = m; controleer(w, s); return true;
  }
  // ---- 678/244 (eigenaar, 6 dec: "zo veel mogelijk up te graden dat het nooit af voelt; de visser kan beter aas gebruiken of ander
  // gereedschap aan zijn hengel, of iets anders dan een hengel; en ik wil zien waar iedereen mee vist"). DE UITRUSTING van de kade:
  // vijf rijen met een vaste ladder (vistuig, aas, haak, lijn, dobber) en een zesde zonder einde (vakmanschap: de prijs groeit met een vaste
  // factor, de opbrengst lineair -- het bekende patroon van idle-spellen, zodat er altijd een volgende stap is). Alles geldt voor jou EN je
  // vissers aan de kade; aas en haak koop je centraal in, dus die helpen ook de boten (half). Wat iemand vasthoudt, zie je op de kaart.
  var TUIG = {
    tuig: { naam: 'Vistuig', ik: '🎣', standen: ['Bamboestok', 'Werphengel', 'Molenhengel', 'Zetlijn', 'Kruisnet', 'Staand net'], f: [1, 1.25, 1.55, 1.9, 2.35, 2.9], prijzen: [60, 180, 520, 1500, 4300] },
    aas: { naam: 'Aas', ik: '🪱', standen: ['Brood', 'Worm', 'Maden', 'Zager', 'Spinner', 'Levend aas'], f: [1, 1.15, 1.3, 1.5, 1.75, 2.05], prijzen: [40, 130, 380, 1100, 3200], zeldzaam: [0, 0.03, 0.06, 0.1, 0.14, 0.18] },
    haak: { naam: 'Haak', ik: '🪝', standen: ['IJzerdraad', 'Stalen haak', 'Scherpe haak', 'Weerhaak', 'Dubbele haak'], f: [1, 1.1, 1.22, 1.36, 1.52], prijzen: [50, 160, 480, 1400] },
    lijn: { naam: 'Lijn', ik: '🧵', standen: ['Touwtje', 'Nylon', 'Fluorcarbon', 'Gevlochten'], f: [1, 1.12, 1.26, 1.42], prijzen: [70, 240, 750] },
    dobber: { naam: 'Dobber', ik: '🔴', standen: ['Kurk', 'Ganzenveer', 'Balsa', 'Glimdobber'], f: [1, 1.08, 1.18, 1.3], prijzen: [45, 150, 480] },
  };
  var TUIG_VOLGORDE = ['tuig', 'aas', 'haak', 'lijn', 'dobber'];
  var VAK = { naam: 'Vakmanschap', ik: '⭐', basis: 200, groei: 1.17, per: 0.06 };   // geen einde: prijs x1,17 per stap, opbrengst +6% per stap
  function nieuwTuig() { return { tuig: 0, aas: 0, haak: 0, lijn: 0, dobber: 0, vak: 0 }; }
  function tuigStand(s, k) { var d = TUIG[k]; return d ? d.standen[Math.min(s.tuig[k], d.standen.length - 1)] : null; }
  function tuigPrijs(s, k) {
    if (k === 'vak') return Math.round(VAK.basis * Math.pow(VAK.groei, s.tuig.vak));
    var d = TUIG[k]; if (!d) return null; var p = d.prijzen[s.tuig[k]]; return p === undefined ? null : p;
  }
  function koopTuig(w, s, k) { var p = tuigPrijs(s, k); if (p === null || s.munten < p) return false; s.munten -= p; s.tuig[k]++; controleer(w, s); return true; }
  function tuigF(s, k) { var d = TUIG[k]; return d.f[Math.min(s.tuig[k], d.f.length - 1)]; }
  function vakF(s) { return 1 + VAK.per * s.tuig.vak; }
  // 678/245: HET VISBOEK. Elke soort die je zelf vangt telt; een ster bij 1, 10, 100, 1000 ... (een macht van tien, dus nooit vol), en elke
  // ster geeft de kade 3% meer vis. Het boek blijft bij een nieuw seizoen: het is wat je ooit gevangen hebt.
  var BOEK = { per: 0.03 };
  function nieuwBoek() { var b = {}; VISSOORTEN.forEach(function (k) { b[k] = 0; }); return b; }
  function boekSterren(n) { return n >= 1 ? Math.floor(Math.log(n) / Math.LN10 + 1e-9) + 1 : 0; }
  function boekVolgende(n) { return Math.pow(10, boekSterren(n)); }   // bij hoeveel vangsten de volgende ster komt
  function boekF(s) { var n = 0; VISSOORTEN.forEach(function (k) { n += boekSterren(s.boek[k]); }); return 1 + BOEK.per * n; }
  function kadeFactor(s) { var f = vakF(s) * boekF(s); TUIG_VOLGORDE.forEach(function (k) { f *= tuigF(s, k); }); return f; }   // de kade: alles telt
  function bootTuigFactor(s) { return (1 + (tuigF(s, 'aas') * tuigF(s, 'haak') - 1) * 0.5) * vakF(s); }   // de boten: aas en haak half; 678/248: vakmanschap heel
  function vistMet(s) { return tuigStand(s, 'tuig') + ' · ' + tuigStand(s, 'aas'); }   // wat je vissers vasthouden, in hoogstens vier woorden
  function walBemand(s) { return Math.min(s.wal.vissers, s.wal.hengels - 1); }   // een hengel houd je zelf vast
  function walPerS(s) { return walBemand(s) * WAL.perS * kadeFactor(s); }
  function eigenPerS(s) { return (s.werk.eigen ? WAL.perS * kadeFactor(s) : 0) + (s.werk.schipper ? WERK.schipper.perS * waarde(null, s, 'net') : 0); }   // 678/193: je eigen hengel en je jol
  function kaalPerS(s) { var n = 0; s.boten.forEach(function (b) { n += bootPerS(b) * bootTuigFactor(s); }); return walPerS(s) + eigenPerS(s) + n * windF(s) * (s.werk.timmerman ? 1 + WERK.timmerman.bonus : 1) * (heldActief(s, 'schipper') ? 2 : 1) * (feestIs(s, 'storm') ? 1.5 : 1); }
  // ---- 678/191: de werkplekken (vakjes) ----
  function werkplekkenVast(w) {   // waar de vakjes liggen: vast uit de kaart, een keer uitgerekend
    if (w.werkplek) return w.werkplek;
    var st = steigers(w), bezet = st.map(function (q) { return { x: q.x, y: q.y }; });
    function vrij(x, y, min) {
      if (!kanLopen(w, x, y)) return false; var t = tegel(w, x + 0.5, y + 0.5); if (t === T.HUIS) return false;
      for (var i = 0; i < w.pois.length; i++) if (afstand2(w.pois[i], x + 0.5, y + 0.5) < 2.2) return false;
      for (var k = 0; k < w.kisten.length; k++) if (afstand2(w.kisten[k], x + 0.5, y + 0.5) < 2) return false;
      if (Math.abs(x + 0.5 - w.bootStart.x) + Math.abs(y + 0.5 - w.bootStart.y) < 3) return false;
      return bezet.every(function (b) { return Math.abs(b.x - x) + Math.abs(b.y - y) >= (min || 2); });
    }
    function bij(px, py) {   // de dichtste vrije tegel rond een punt
      for (var r = 2; r <= 9; r++) { var beste = null, bd = 1e9;
        for (var y = py - r; y <= py + r; y++) for (var x = px - r; x <= px + r; x++) {
          if (Math.max(Math.abs(x - px), Math.abs(y - py)) !== r || !vrij(x, y)) continue;
          var d = Math.abs(x - px) + Math.abs(y - py) + Math.abs(x - st[0].x) * 0.01 + Math.abs(y - st[0].y) * 0.011; if (d < bd) { bd = d; beste = { x: x, y: y }; } }
        if (beste) { bezet.push(beste); return beste; } }
      var nood = { x: px, y: py }; bezet.push(nood); return nood;
    }
    var af = poi(w, 'afslag'), wf = poi(w, 'werf'), uit = { kade: st.slice(1) };
    uit.verkoper = bij(af.x, af.y); uit.drager = bij(Math.round((af.x + st[0].x) / 2), Math.round((af.y + st[0].y) / 2)); uit.timmerman = bij(wf.x, wf.y);
    // een ligplaats per boot: kade met water ernaast, weg van de vakjes hierboven
    var sx = st[0].x, sy = st[0].y, lijst = [];
    for (var y = sy - 24; y <= sy + 24; y++) for (var x = sx - 24; x <= sx + 24; x++) {
      if (tegel(w, x + 0.5, y + 0.5) !== T.KADE || !vrij(x, y, 2)) continue;
      if (![[0, -1], [0, 1], [-1, 0], [1, 0]].some(function (q) { return isWaterTegel(w, x + q[0], y + q[1]) && w.meerMask[(y + q[1]) * B + x + q[0]]; })) continue;   // 678/256: aan bevaarbaar water, niet in de sluiskolk
      lijst.push({ x: x, y: y, a: Math.abs(x - sx) + Math.abs(y - sy) });
    }
    lijst.sort(function (a, b) { return a.a - b.a || a.y - b.y || a.x - b.x; });
    uit.boten = [];
    lijst.forEach(function (q) { if (uit.boten.length < BOOT_MAX && vrij(q.x, q.y, 2)) { uit.boten.push({ x: q.x, y: q.y }); bezet.push(q); } });
    // 678/193: de vier nieuwe vakjes komen NA de oude, zodat geen bestaand vakje van plek verandert
    var hm = poi(w, 'havenmeester'), bl = poi(w, 'beeld');
    uit.eigen = bij(st[0].x, st[0].y); uit.schipper = bij(Math.floor(w.bootStart.x), Math.floor(w.bootStart.y));
    uit.dijkwerker = bij(hm.x, hm.y); uit.schatzoeker = bij(bl.x, bl.y);
    uit.roker = bij(af.x, af.y);   // 678/198: na alle andere, zodat er niets verschuift
    // 678/199: de ligplaats van het handelsschip: een vrije kade aan het water, anders een plek bij de havenmeester
    // het schip is groot: er moet open water naast liggen (twee tegels diep en drie breed), en de plek mag geen vakje raken
    function ruimWater(x, y, d) { for (var k = 1; k <= 2; k++) for (var l = -1; l <= 1; l++) if (!isWaterTegel(w, x + d[0] * k + d[1] * l, y + d[1] * k + d[0] * l)) return false; return true; }
    uit.handel = null;
    for (var hr = 2; hr <= 30 && !uit.handel; hr++) for (var hy = sy - hr; hy <= sy + hr && !uit.handel; hy++) for (var hx = sx - hr; hx <= sx + hr && !uit.handel; hx++) {
      if (Math.max(Math.abs(hx - sx), Math.abs(hy - sy)) !== hr || !vrij(hx, hy, 3)) continue;
      var hd = [[0, -1], [0, 1], [-1, 0], [1, 0]].filter(function (q) { return ruimWater(hx, hy, q); })[0];
      if (hd) { uit.handel = { x: hx, y: hy, water: hd }; bezet.push(uit.handel); }
    }
    if (!uit.handel) uit.handel = bij(hm.x, hm.y);
    // 678/200: de viskraam bij het begin van de kade, de sluis aan het water bij de havenmond
    uit.kraam = bij(Math.floor(w.start.x), Math.floor(w.start.y) + 2);
    // 678/256: de sluiswachter staat bij de echte sluis (de Johan Frisosluis, zuid van de stad); zonder sluis bij de havenmond
    var mx = Math.floor(w.sluisGat ? w.sluisGat.x + 2 : w.havenMond.x), my = Math.floor(w.sluisGat ? w.sluisGat.y : w.havenMond.y); uit.sluis = null;
    for (var sr = 0; sr <= 16 && !uit.sluis; sr++) for (var sy2 = my - sr; sy2 <= my + sr && !uit.sluis; sy2++) for (var sx2 = mx - sr; sx2 <= mx + sr && !uit.sluis; sx2++) {
      if (Math.max(Math.abs(sx2 - mx), Math.abs(sy2 - my)) !== sr || !vrij(sx2, sy2, 2)) continue;
      var sd = [[0, -1], [0, 1], [-1, 0], [1, 0]].filter(function (q) { return isWaterTegel(w, sx2 + q[0], sy2 + q[1]) && isWaterTegel(w, sx2 + 2 * q[0], sy2 + 2 * q[1]); })[0];
      if (sd) { uit.sluis = { x: sx2, y: sy2, water: sd }; bezet.push(uit.sluis); }
    }
    if (!uit.sluis) uit.sluis = bij(mx, my);
    // 678/204: de palingvisser aan de oever van de Morra, de haringbuis aan open water bij de havenmond (richting Enkhuizen)
    function aanWater(cx, cy, rmax, diep) {
      for (var ar = 0; ar <= rmax; ar++) for (var ay = cy - ar; ay <= cy + ar; ay++) for (var ax = cx - ar; ax <= cx + ar; ax++) {
        if (Math.max(Math.abs(ax - cx), Math.abs(ay - cy)) !== ar || !vrij(ax, ay, 2)) continue;
        var ad = [[0, -1], [0, 1], [-1, 0], [1, 0]].filter(function (q) { for (var k = 1; k <= diep; k++) if (!isWaterTegel(w, ax + q[0] * k, ay + q[1] * k)) return false; return true; })[0];
        if (ad) { var u = { x: ax, y: ay, water: ad }; bezet.push(u); return u; }
      }
      return null;
    }
    var mr = w.binnenmeer; uit.fuik = aanWater(mr.x, mr.y, 14, 1) || bij(mr.x, mr.y);   // 678/258: de Morra van DEZE kaart
    var hx = Math.floor(w.havenMond.x), hy = Math.floor(w.havenMond.y);   // 678/256: de buis vaart vanaf de havenmond naar Enkhuizen, niet vanaf de sluis
    uit.buis = aanWater(hx, hy, 24, 3) || bij(hx, hy);
    // 678/209: de ketens, na alle andere vakjes (er verschuift niets). Precies op hun plek als die vrij is, anders er vlak naast.
    var dp = dorpXY(w);
    KETENS.forEach(function (d) {
      d.stappen.concat([d.wagen]).forEach(function (sd, i) {
        var px = dp.x + sd.plek[0], py = dp.y + sd.plek[1], q = vrij(px, py, 2) ? { x: px, y: py } : null;
        if (q) bezet.push(q); else q = bij(px, py);
        uit[d.id + '-' + (i < d.stappen.length ? sd.id : 'wagen')] = q;
      });
    });
    // 678/241: de stuurman bij het handelsschip, de bedrijfsleider bij de havenmeester -- na alle andere, er verschuift niets
    uit.stuurman = bij(uit.handel.x, uit.handel.y); uit.bedrijfsleider = bij(hm.x, hm.y);
    // 678/253: de bedrijven, na alles (er verschuift niets). Elke rol twee tegels naast de vorige, precies als dat vrij is, anders vlakbij.
    BEDRIJVEN.forEach(function (b) { var ax = b.bijWerf ? wf.x : dp.x + b.plek[0], ay = b.bijWerf ? wf.y : dp.y + b.plek[1];
      b.rollen.forEach(function (r, i) { var px = ax + i * 2, py = ay, q = vrij(px, py, 2) ? { x: px, y: py } : null;
        if (q) bezet.push(q); else q = bij(px, py); uit[b.id + '-' + r.id] = q; }); });
    w.werkplek = uit; return uit;
  }
  function kostKade(s, k) {   // wat het kost om vakje k aan de kade te vullen (hengel erbij als die er nog niet is), of null
    if (s.wal.vissers !== k - 1 || k > WAL.hengelMax - 1) return null;
    var pv = WAL.visserPrijzen[s.wal.vissers]; if (pv === undefined) return null;
    if (s.wal.hengels > k) return pv;
    var ph = WAL.hengelPrijzen[s.wal.hengels - 1]; return ph === undefined ? null : ph + pv;
  }
  function kostBoot(s, i) {   // de volgende arbeider op boot i (met zijn hengel als die er nog niet is), of null als de boot vol is
    var b = s.boten[i]; if (!b) return null; var d = BOOT[b.soort];
    if (b.personeel < b.hengels) return prijsBootDeel(s, i, 'personeel');
    if (b.hengels >= d.plekken) return null;
    return Math.round(50 * b.hengels * d.factor) + Math.round(70 * b.personeel * d.factor);
  }
  function werkplekken(w, s) {
    var v = werkplekkenVast(w), uit = [];
    v.kade.forEach(function (q, n) { var k = n + 1; uit.push({ id: 'kade-' + k, soort: 'kade', naam: 'Visser', x: q.x, y: q.y, vakken: 1, bezet: s.wal.vissers >= k && s.wal.hengels > k ? 1 : 0, prijs: kostKade(s, k), beter: null, niveau: 0 }); });
    NIVEAU_WERK.forEach(function (k) { var n = s.werk[k]; if (k === 'roker' || k === 'kraam' || GEBIEDEN.indexOf(k) >= 0) return;
      uit.push({ id: k, soort: k, naam: WERK[k].naam, x: v[k].x, y: v[k].y, vakken: 1, bezet: n ? 1 : 0, prijs: n ? null : WERK[k].prijs, niveau: n, beter: n && WERK[k].prijzen[n - 1] !== undefined ? WERK[k].prijzen[n - 1] : null, perS: n ? WERK[k].perS[n - 1] : 0 }); });
    uit.push({ id: 'timmerman', soort: 'timmerman', naam: WERK.timmerman.naam, x: v.timmerman.x, y: v.timmerman.y, vakken: 1, bezet: s.werk.timmerman ? 1 : 0, prijs: s.werk.timmerman ? null : WERK.timmerman.prijs, beter: null, niveau: 0 });
    s.boten.forEach(function (b, i) { var q = v.boten[i]; if (!q) return;
      uit.push({ id: 'boot-' + i, soort: 'boot', naam: BOOT[b.soort].naam, x: q.x, y: q.y, vakken: BOOT[b.soort].plekken, bezet: bemand(b), prijs: kostBoot(s, i), beter: null, niveau: 0, boot: i }); });
    EXTRA_WERK.forEach(function (k) { var dk = k === 'stuurman' && !s.handel.schip;   // 678/241: een stuurman zonder schip heeft niets te doen
      uit.push({ id: k, soort: k, naam: WERK[k].naam, x: v[k].x, y: v[k].y, vakken: 1, bezet: s.werk[k] ? 1 : 0, prijs: s.werk[k] || dk ? null : WERK[k].prijs, dicht: dk, nodig: dk ? 'Eerst een handelsschip' : null, beter: null, niveau: 0 }); });
    var nr = s.werk.roker;   // 678/198: de rokerij, met niveaus zoals de drager
    uit.push({ id: 'handel', soort: 'handel', naam: 'Handelsschip', x: v.handel.x, y: v.handel.y, water: v.handel.water || null, vakken: 1, bezet: s.handel.schip, prijs: s.handel.schip ? null : HANDEL.prijs, beter: null, niveau: 0 });
    var nk = s.werk.kraam;   // 678/200
    uit.push({ id: 'kraam', soort: 'kraam', naam: WERK.kraam.naam, x: v.kraam.x, y: v.kraam.y, vakken: 1, bezet: nk ? 1 : 0, prijs: nk ? null : WERK.kraam.prijs, niveau: nk, beter: nk && WERK.kraam.prijzen[nk - 1] !== undefined ? WERK.kraam.prijzen[nk - 1] : null, perS: nk ? WERK.kraam.perS[nk - 1] : 0 });
    uit.push({ id: 'sluis', soort: 'sluis', naam: 'De sluis', x: v.sluis.x, y: v.sluis.y, water: v.sluis.water || null, vakken: 1, bezet: s.werk.sluis ? 1 : 0, prijs: s.werk.sluis ? null : WERK.sluis.prijs, beter: null, niveau: 0 });
    uit.push({ id: 'roker', soort: 'roker', naam: WERK.roker.naam, x: v.roker.x, y: v.roker.y, vakken: 1, bezet: nr ? 1 : 0, prijs: nr ? null : WERK.roker.prijs, niveau: nr, beter: nr && WERK.roker.prijzen[nr - 1] !== undefined ? WERK.roker.prijzen[nr - 1] : null, perS: nr ? WERK.roker.perS[nr - 1] : 0 });
    GEBIEDEN.forEach(function (k, i) {   // 678/204: een gebied gaat pas open als het vorige er is
      var n = s.werk[k], open = i === 0 || s.werk[GEBIEDEN[i - 1]] > 0 || zelfGedaan(s, GEBIEDEN[i - 1]) >= ZELF.opent;
      uit.push({ id: k, soort: k, naam: WERK[k].naam, x: v[k].x, y: v[k].y, water: v[k].water || null, vakken: 1, bezet: n ? 1 : 0, prijs: n || !open ? null : WERK[k].prijs, dicht: !open, niveau: n, beter: n && WERK[k].prijzen[n - 1] !== undefined ? WERK[k].prijzen[n - 1] : null, perS: n ? WERK[k].perS[n - 1] : 0 });
    });
    KETENS.forEach(function (d) {   // 678/209: elke stap van elke keten een vakje, in volgorde open
      var st = s.ketens[d.id];
      d.stappen.concat([d.wagen]).forEach(function (sd, i) {
        var id = d.id + '-' + (i < d.stappen.length ? sd.id : 'wagen'), n = st.n[i], open = stapOpen(s, d, i), pz = stapPrijzen(sd.prijs);
        uit.push({ id: id, soort: 'keten', keten: d.id, stap: i, wagen: i === d.stappen.length, naam: sd.naam, wat: sd.wat || 'Naar de klant', ik: sd.ik, woord: sd.woord || (i === d.stappen.length ? 'Koop wagen' : null),
          x: v[id].x, y: v[id].y, vakken: 1, bezet: n ? 1 : 0, prijs: n || !open ? null : sd.prijs, dicht: !open, nodig: i === 0 ? d.nodig : 'Eerst: ' + d.stappen[i - 1].naam.toLowerCase(),
          niveau: n, beter: n && pz[n - 1] !== undefined ? pz[n - 1] : null, perS: i < d.stappen.length ? stapPerS(d, i, n) : 0 });
      });
    });
    BEDRIJVEN.forEach(function (b) {   // 678/253
      var st = s.bedrijven[b.id];
      b.rollen.forEach(function (r, i) {
        var id = b.id + '-' + r.id, n = st.n[i], open = rolOpen(s, b, i), pz = rolPrijzen(r);
        uit.push({ id: id, soort: 'bedrijf', bedrijf: b.id, rol: i, naam: r.naam, wat: r.wat, ik: r.ik, woord: r.woord || null, dekt: r.dekt || null, maakt: r.maakt || [],
          x: v[id].x, y: v[id].y, vakken: 1, bezet: n ? 1 : 0, prijs: n || !open ? null : r.prijs, dicht: !open,
          nodig: i === 0 ? (b.nodig || 'Nog niet nodig') : 'Eerst: ' + b.rollen[i - 1].naam.toLowerCase(),
          niveau: n, beter: n && pz[n - 1] !== undefined ? pz[n - 1] : null, perS: rolPerS(r, n) });
      });
    });
    uit.forEach(function (q) { if (!q.wat && WAT[q.soort]) q.wat = WAT[q.soort]; });   // 678/263
    return uit;
  }
  function gebiedPerS(s) { var m = 0; GEBIEDEN.forEach(function (k) { if (s.werk[k]) m += WERK[k].perS[s.werk[k] - 1] * WERK[k].waarde; }); return m; }   // munten per seconde, zonder factor
  // ---- 678/253: de bedrijven rekenen ----
  var BEDRIJF_VIS = { per: 0.5, prijs: 2 };   // wie een keuken of kantine heeft, koopt vis op de afslag: per niveau-stap, voor twee keer de afslagprijs
  function bedrijfDef(id) { for (var i = 0; i < BEDRIJVEN.length; i++) if (BEDRIJVEN[i].id === id) return BEDRIJVEN[i]; return null; }
  function nieuwBedrijf(b) { var n = b.rollen.length; return { n: new Array(n).fill(0), stuks: new Array(n).fill(0), vis: 0 }; }
  function nieuweBedrijven() { var o = {}; BEDRIJVEN.forEach(function (b) { o[b.id] = nieuwBedrijf(b); }); return o; }
  // 678/284: een bedrijfsrol wordt per niveau ongeveer 3,5 keer duurder (was ~2,6) terwijl hij 2 keer zoveel oplevert: de
  // terugverdientijd groeit dan ~1,75 per niveau in plaats van 1,2. Het eerste niveau kost hetzelfde, dus openen gaat even snel.
  var ROL_PRIJS = [1.2, 4.2, 14.7, 51, 180, 630];
  function rolPrijzen(r) { return ROL_PRIJS.map(function (f) { return Math.round(r.prijs * f); }); }
  function rolPerS(r, n) { return n && r.waarde ? KETEN_PERS[n - 1] * r.waarde : 0; }   // munten per seconde, zonder tekort en zonder factor
  function behoefteStand(s) {   // per behoefte: hoeveel er nodig is, hoeveel gedekt, en wat dat betekent (f = 1 is genoeg)
    var o = {}; Object.keys(BEHOEFTEN).forEach(function (k) { o[k] = { druk: 0, kan: BEHOEFTE_VRIJ, f: 1, tekort: false }; });
    BEDRIJVEN.forEach(function (b) { var st = s.bedrijven[b.id]; b.rollen.forEach(function (r, i) { var n = st.n[i]; if (!n) return;
      (r.maakt || []).forEach(function (k) { o[k].druk += n; }); if (r.dekt) o[r.dekt].kan += BEHOEFTE_DEKT * n; }); });
    Object.keys(o).forEach(function (k) { var q = o[k]; q.f = q.druk <= q.kan ? 1 : q.kan / q.druk; q.tekort = q.f < 1; });
    return o;
  }
  function rolF(r, bs) { var f = 1; (r.maakt || []).forEach(function (k) { f = Math.min(f, bs[k].f); }); return f; }
  function bedrijfOpen(s, b) { var st = s.bedrijven[b.id]; if (st.n[0] > 0) return true; return b.dienst ? behoefteStand(s)[b.dienst].druk > 0 : b.open(s); }
  function rolOpen(s, b, i) { return i === 0 ? bedrijfOpen(s, b) : s.bedrijven[b.id].n[i - 1] > 0 || zelfGedaan(s, b.id + '-' + b.rollen[i - 1].id) >= 1; }
  function bedrijfPerS(s) { var bs = behoefteStand(s), m = 0; BEDRIJVEN.forEach(function (b) { b.rollen.forEach(function (r, i) { m += rolPerS(r, s.bedrijven[b.id].n[i]) * rolF(r, bs); }); }); return m; }
  function bedrijvenTik(s, dt, f) {
    var bs = behoefteStand(s);
    BEDRIJVEN.forEach(function (b) { var st = s.bedrijven[b.id]; b.rollen.forEach(function (r, i) { var n = st.n[i]; if (!n) return;
      if (r.waarde) { var rf = rolF(r, bs); s.rest += rolPerS(r, n) * rf * dt * f; st.stuks[i] += KETEN_PERS[n - 1] * rf * dt; }
      if (r.vis) { var v = Math.min(s.markt, KETEN_PERS[n - 1] * BEDRIJF_VIS.per * dt); if (v > 0) { s.markt -= v; st.vis += v; s.rest += v * BEDRIJF_VIS.prijs * f; } }
    }); });
  }
  function bedrijfStand(s, id) { var b = bedrijfDef(id), st = s.bedrijven[id], bs = behoefteStand(s);
    return { bedrijf: b, n: st.n.slice(), stuks: st.stuks.map(Math.floor), vis: Math.floor(st.vis), open: bedrijfOpen(s, b),
      tekort: b.rollen.reduce(function (a, r, i) { (r.maakt || []).forEach(function (k) { if (st.n[i] && bs[k].tekort && a.indexOf(k) < 0) a.push(k); }); return a; }, []) }; }
  // ---- 678/260 (eigenaar, 6 dec: "misschien iets dat je er een haven naast kan kopen met weer grotere schepen, meer opbrengst"; en
  // "de wereld moet steeds groter worden voor de echte die-hards die niet afhaken"). DE HAVENS. Langs de kust koop je de ene haven na de
  // andere. Elke haven heeft een eigen, groter schip; elk schip verdient voor jou, ook als je weg bent. Alle havens gebruiken dezelfde
  // munten (geen tweede soort geld, dat leest en rekent lastig). Een havenmeester koopt in zijn haven zelf schepen bij, zodat je maar
  // een haven tegelijk hoeft te besturen. Daarna de havensterren: elke ster geeft voor altijd 2% meer, op alles, en je hoeft nooit
  // opnieuw te beginnen. Startwaarden uit het onderzoek (havens-onderzoek.md): haven = 25 keer het eerste schip ervan, een schip in de
  // volgende haven kost tien keer zoveel en verdient zeven keer zoveel, elk volgend schip in dezelfde haven 15% duurder, en bij 10, 25
  // en 50 schepen verdubbelt de opbrengst. Geen aftelklok, geen storm die iets afpakt, geen filmpje nodig.
  // UITBREIDEN = EEN REGEL in HAVENS (de volgorde is de volgorde waarin ze te koop komen).
  var HAVENS = [
    { id: 'hindeloopen', naam: 'Hindeloopen', schip: 'Schokker', ik: '⛵' },
    { id: 'workum', naam: 'Workum', schip: 'Boomkorkotter', ik: '🚤' },
    { id: 'makkum', naam: 'Makkum', schip: 'Vrachtschip', ik: '🛳️' },
    { id: 'lemmer', naam: 'Lemmer', schip: 'Veerboot', ik: '⛴️' },
    { id: 'urk', naam: 'Urk', schip: 'Grote kotter', ik: '🚢' },
    { id: 'enkhuizen', naam: 'Enkhuizen', schip: 'Klipper', ik: '⛵' },
    { id: 'harlingen', naam: 'Harlingen', schip: 'Zeetrawler', ik: '🚢' },
  ];
  var HAVEN = { schipPrijs: 2000, schipPerS: 4, stapPrijs: 10, stapPerS: 7, havenMaal: 25, duurder: 1.15, max: 50, mijlpalen: [10, 25, 50],
    meesterMaal: 2, meesterElkeS: 5, meesterReserve: 0.5, sterBasis: 1e6, sterBonus: 0.02, sterMax: 999 };
  function havenDef(id) { for (var i = 0; i < HAVENS.length; i++) if (HAVENS[i].id === id) return i; return -1; }
  function nieuweHavens() { var o = { sterren: 0, klok: 0 }; HAVENS.forEach(function (h) { o[h.id] = { open: false, schepen: 0, meester: false }; }); return o; }
  function havenPrijs(s, id) { var k = havenDef(id); if (k < 0 || s.havens[id].open) return null; if (k > 0 && !s.havens[HAVENS[k - 1].id].open) return null;
    return Math.round(HAVEN.schipPrijs * HAVEN.havenMaal * Math.pow(HAVEN.stapPrijs, k)); }
  function schipPrijs(s, id) { var k = havenDef(id), h = s.havens[id]; if (k < 0 || !h.open || h.schepen >= HAVEN.max) return null;
    return Math.round(HAVEN.schipPrijs * Math.pow(HAVEN.stapPrijs, k) * Math.pow(HAVEN.duurder, h.schepen)); }
  function meesterPrijs(s, id) { var h = s.havens[id]; return !h || !h.open || h.meester ? null : Math.round(havenBasisPrijs(id) * HAVEN.meesterMaal); }
  function havenBasisPrijs(id) { return HAVEN.schipPrijs * HAVEN.havenMaal * Math.pow(HAVEN.stapPrijs, havenDef(id)); }
  function mijlpaalMaal(n) { var m = 1; HAVEN.mijlpalen.forEach(function (g) { if (n >= g) m *= 2; }); return m; }
  function havenPerS(s, id) { var k = havenDef(id), h = s.havens[id]; if (k < 0 || !h.open || !h.schepen) return 0;   // munten per seconde, zonder factor
    return h.schepen * HAVEN.schipPerS * Math.pow(HAVEN.stapPerS, k) * mijlpaalMaal(h.schepen); }
  function havensPerS(s) { var m = 0; HAVENS.forEach(function (h) { m += havenPerS(s, h.id); }); return m; }
  function havensOpen(s) { return HAVENS.filter(function (h) { return s.havens[h.id].open; }).length; }
  function sterPrijs(s) { return havensOpen(s) < 1 || s.havens.sterren >= HAVEN.sterMax ? null : Math.round(HAVEN.sterBasis * Math.pow(s.havens.sterren + 1, 3)); }
  function sterFactor(s) { return 1 + HAVEN.sterBonus * s.havens.sterren; }
  function volgendeHaven(s) { for (var i = 0; i < HAVENS.length; i++) if (!s.havens[HAVENS[i].id].open) return HAVENS[i]; return null; }
  function koopHaven(w, s, id) { var p = havenPrijs(s, id); if (p === null || s.munten < p) return false;
    s.munten -= p; s.havens[id].open = true; s.havens[id].schepen = 1; meld(s, HAVENS[havenDef(id)].ik + ' Nieuwe haven: ' + HAVENS[havenDef(id)].naam + '!', 'nieuw'); controleer(w, s); return true; }
  function koopSchip(w, s, id) { var p = schipPrijs(s, id); if (p === null || s.munten < p) return false; s.munten -= p; s.havens[id].schepen++;
    if (HAVEN.mijlpalen.indexOf(s.havens[id].schepen) >= 0) meld(s, '⭐ ' + HAVENS[havenDef(id)].naam + ': dubbele opbrengst!', 'nieuw'); controleer(w, s); return true; }
  function koopMeester(w, s, id) { var p = meesterPrijs(s, id); if (p === null || s.munten < p) return false; s.munten -= p; s.havens[id].meester = true; controleer(w, s); return true; }
  function koopSter(w, s) { var p = sterPrijs(s); if (p === null || s.munten < p) return false; s.munten -= p; s.havens.sterren++; meld(s, '🌟 Havenster ' + s.havens.sterren + '!', 'nieuw'); controleer(w, s); return true; }
  function havensTik(w, s, dt, f) {
    s.rest += havensPerS(s) * dt * f;
    s.havens.klok += dt; if (s.havens.klok < HAVEN.meesterElkeS) return; s.havens.klok = 0;   // de havenmeesters: elk het goedkoopste schip in zijn haven, met een buffer
    HAVENS.forEach(function (h) { var st = s.havens[h.id]; if (!st.meester) return; var p = schipPrijs(s, h.id);
      if (p !== null && s.munten * (1 - HAVEN.meesterReserve) >= p) { s.munten -= p; st.schepen++; } });
  }
  function havenStand(s) {
    return { sterren: s.havens.sterren, sterPrijs: sterPrijs(s), sterFactor: sterFactor(s), perS: havensPerS(s), volgende: volgendeHaven(s) ? volgendeHaven(s).id : null,
      havens: HAVENS.map(function (h) { var st = s.havens[h.id]; return { id: h.id, naam: h.naam, schip: h.schip, ik: h.ik, open: st.open, schepen: st.schepen, meester: st.meester,
        prijs: havenPrijs(s, h.id), schipPrijs: schipPrijs(s, h.id), meesterPrijs: meesterPrijs(s, h.id), perS: havenPerS(s, h.id), maal: mijlpaalMaal(st.schepen) }; }) };
  }
  // een pad te voet (voor wie vis komt halen): over alles waar je kunt lopen, een keer uitgerekend
  function loopPad(w, van, naar) {
    if (!w._lopen) Object.defineProperty(w, '_lopen', { value: {}, enumerable: false });
    var sl = van.x + ',' + van.y + '>' + naar.x + ',' + naar.y; if (w._lopen[sl]) return w._lopen[sl];
    var vorig = new Int32Array(B * H).fill(-1), a = van.y * B + van.x, z = naar.y * B + naar.x, rij = [a], eind = -1; vorig[a] = a;
    for (var k = 0; k < rij.length && rij.length < 40000; k++) { var c = rij[k]; if (c === z) { eind = c; break; } var cx = c % B, cy = (c - cx) / B;
      for (var d = 0; d < 4; d++) { var nx = cx + (d === 0) - (d === 1), ny = cy + (d === 2) - (d === 3), nn = ny * B + nx;
        if (nx < 0 || ny < 0 || nx >= B || ny >= H || vorig[nn] >= 0 || !kanLopen(w, nx, ny)) continue; vorig[nn] = c; rij.push(nn); } }
    var pad = [];
    if (eind < 0) pad = [{ x: van.x + 0.5, y: van.y + 0.5 }, { x: naar.x + 0.5, y: naar.y + 0.5 }];
    else { for (var q = eind; q !== vorig[q]; q = vorig[q]) pad.push({ x: q % B + 0.5, y: Math.floor(q / B) + 0.5 }); pad.push({ x: van.x + 0.5, y: van.y + 0.5 }); pad.reverse(); }
    w._lopen[sl] = pad; return pad;
  }
  // ---- 678/254 (eigenaar, 6 dec: "maak er een knop auto-build in voor de mensen die vastlopen"). AUTO-BOUW: een schakelaar. Staat hij
  // aan, dan koopt het spel elke paar seconden zelf de verstandigste volgende stap, in deze volgorde: (1) een dienst waar de stad tekort
  // heeft (daar wacht hij op, ook als iets anders goedkoper is), (2) de plek waar een keten vastloopt, (3) het goedkoopste nieuwe vakje,
  // (4) de goedkoopste verbetering. Alleen vakjes: geen reizen, geen boten, geen tuig -- en nooit meer dan je hebt. Uit = niets.
  var AUTO = { elkeS: 3, filmS: 1800 };   // 678/263: na een filmpje speelt het spel een half uur speeltijd zelf
  function autoKeuze(w, s) {
    var l = werkplekken(w, s), bs = behoefteStand(s), kn = knelpunten(w, s), uit = [];
    function kies(lijst, wat) { lijst.sort(function (a, b) { return a.k - b.k || (a.p.id < b.p.id ? -1 : 1); }); return lijst.length ? { id: lijst[0].p.id, wat: wat, prijs: lijst[0].k, naam: lijst[0].p.naam } : null; }
    var nood = l.filter(function (p) { return p.dekt && bs[p.dekt].tekort; });
    var a = kies(nood.filter(function (p) { return p.prijs !== null; }).map(function (p) { return { p: p, k: p.prijs }; }), 'plaats')
      || kies(nood.filter(function (p) { return p.beter !== null; }).map(function (p) { return { p: p, k: p.beter }; }), 'beter');
    if (a) return Object.assign(a, { wacht: true });   // (1): hier wordt op gespaard
    var v = volgendeHaven(s), vp = v ? havenPrijs(s, v.id) : null;   // 678/260: de volgende haven, als het dorp af is en hij binnen tien minuten opbrengst ligt
    if (vp !== null && BEDRIJVEN.every(function (b) { return bedrijfOpen(s, b); }) && vp <= ketenPerS(w, s).perS * 600) return { id: v.id, wat: 'haven', prijs: vp, naam: v.naam, wacht: true };
    var k = kies(l.filter(function (p) { return kn.indexOf(p.id) >= 0 && p.beter !== null && p.beter <= s.munten; }).map(function (p) { return { p: p, k: p.beter }; }), 'beter');
    if (k) return k;
    return kies(l.filter(function (p) { return p.prijs !== null && p.prijs <= s.munten; }).map(function (p) { return { p: p, k: p.prijs }; }), 'plaats')
      || kies(l.filter(function (p) { return p.beter !== null && p.beter <= s.munten; }).map(function (p) { return { p: p, k: p.beter }; }), 'beter')
      || havenKeuze(s);   // 678/260: daarna de havens
  }
  // 678/260: wat Auto in de havens koopt als er verder niets te kopen valt: de volgende haven, een schip, een havenmeester of een ster
  // (het goedkoopste dat nu kan). Zo groeit de wereld ook met Auto aan door.
  function havenKeuze(s) {
    var l = [], v = volgendeHaven(s);
    if (v && havenPrijs(s, v.id) !== null) l.push({ id: v.id, wat: 'haven', prijs: havenPrijs(s, v.id), naam: v.naam });
    HAVENS.forEach(function (h) { var p = schipPrijs(s, h.id), m = meesterPrijs(s, h.id);
      if (p !== null) l.push({ id: h.id, wat: 'schip', prijs: p, naam: h.schip }); if (m !== null) l.push({ id: h.id, wat: 'meester', prijs: m, naam: 'Havenmeester' }); });
    if (sterPrijs(s) !== null) l.push({ id: 'ster', wat: 'ster', prijs: sterPrijs(s), naam: 'Havenster' });
    l = l.filter(function (c) { return c.prijs <= s.munten; }).sort(function (a, b) { return a.prijs - b.prijs || (a.id < b.id ? -1 : 1); });
    return l[0] || null;
  }
  function autoZet(s, aan) { s.auto.aan = !!aan; s.auto.klok = 0; if (!aan) s.auto.tot = 0; return s.auto.aan; }
  // 678/263 (eigenaar: "eerst de reclame, dan gaat het auto spelen aan"): na een uitgekeken filmpje een half uur speeltijd vanzelf
  function autoFilm(s) { autoZet(s, true); s.auto.tot = s.tijd + AUTO.filmS; return true; }
  function autoRest(s) { return s.auto.aan && s.auto.tot > 0 ? Math.max(0, s.auto.tot - s.tijd) : 0; }
  function autoTik(w, s, dt) {
    if (!s.auto.aan) return null; if (s.auto.tot > 0 && s.tijd >= s.auto.tot) { autoZet(s, false); meld(s, '🤖 Auto is klaar', 'info'); return null; } s.auto.klok += dt; if (s.auto.klok < AUTO.elkeS) return null; s.auto.klok = 0;
    var c = autoKeuze(w, s); if (!c || c.prijs > s.munten) return autoSpeel(w, s);
    var ok = c.wat === 'plaats' ? plaats(w, s, c.id) : c.wat === 'beter' ? verbeter(w, s, c.id) : c.wat === 'haven' ? koopHaven(w, s, c.id)
      : c.wat === 'schip' ? koopSchip(w, s, c.id) : c.wat === 'meester' ? koopMeester(w, s, c.id) : koopSter(w, s); if (!ok) return null;
    s.auto.n++; s.auto.laatst = { id: c.id, naam: c.naam, prijs: c.prijs, wat: c.wat }; return s.auto.laatst;
  }
  // 678/255: AUTO SPEELT OOK. Is er te weinig geld om te bouwen, dan doet hij zelf het werk dat geld oplevert (een vakje zelf doen,
  // schutten), net als een speler. Zo loopt niemand vast, ook niet met nul munten. Alleen wat de speler zelf ook mag; nooit een kist.
  function autoSpeel(w, s) {
    if (Math.floor(s.sluis.wacht) >= 1) { var g = schut(w, s); if (g > 0) { s.auto.n++; s.auto.laatst = { id: 'sluis', naam: 'Sluis', prijs: 0, wat: 'speel', munten: g }; return s.auto.laatst; } }
    var l = werkplekken(w, s);
    for (var i = 0; i < l.length; i++) {
      var p = l[i]; if (p.dicht) continue;
      var z = zelfPlek(w, s, p.id); if (!z || !z.bron || zelfRust(s, p.id) > 0) continue;
      var r = zelfWerk(w, s, p.id); if (!r.ok) continue;
      s.auto.n++; s.auto.laatst = { id: p.id, naam: p.naam, prijs: 0, wat: 'speel', munten: r.munten }; return s.auto.laatst;
    }
    return null;
  }
  function werkplek(w, s, id) { var l = werkplekken(w, s); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function werkplekPos(w, id) {
    var v = werkplekkenVast(w), m = /^kade-(\d)$/.exec(id);
    if (m) return v.kade[+m[1] - 1] || steigers(w)[0];
    return v[id] || null;
  }
  function plaats(w, s, id) {   // een arbeider in een leeg vakje: betalen en hij werkt
    var p = werkplek(w, s, id); if (!p || p.prijs === null || s.munten < p.prijs) return false;
    var dichtVoor = KETENS.filter(function (d) { return !s.ketens[d.id].n[0] && !d.open(s); });   // 678/214
    var dichtB = BEDRIJVEN.filter(function (b) { return !bedrijfOpen(s, b); });   // 678/253
    if (p.soort === 'kade') { var k = +id.slice(5); if (s.wal.hengels <= k) s.wal.hengels++; s.wal.vissers++; }
    else if (p.soort === 'handel') s.handel.schip = 1;
    else if (p.soort === 'boot') { var b = s.boten[p.boot]; if (b.personeel < b.hengels) b.personeel++; else { b.hengels++; b.personeel = b.hengels; } }
    else if (p.soort === 'keten') { s.ketens[p.keten].n[p.stap] = 1; if (p.wagen) s.ketens[p.keten].bestKlok = s.tijd + 10; }
    else if (p.soort === 'bedrijf') s.bedrijven[p.bedrijf].n[p.rol] = 1;   // 678/253
    else s.werk[id] = 1;
    s.munten -= p.prijs; controleer(w, s);
    // 678/214: gaat er door deze plaatsing een nieuwe keten open, dan zegt het spel dat (een keer: daarna is hij open)
    dichtVoor.forEach(function (d) { if (d.open(s)) meld(s, d.ik + ' Nieuw: ' + d.naam.toLowerCase() + '!', 'nieuw'); });
    dichtB.forEach(function (b) { if (bedrijfOpen(s, b)) meld(s, b.ik + ' ' + (b.dienst ? 'Nodig: ' : 'Nieuw: ') + b.naam.toLowerCase() + '!', 'nieuw'); });
    return true;
  }
  function verbeter(w, s, id) {   // de drager of de verkoper een niveau sneller
    var p = werkplek(w, s, id); if (!p || p.beter === null || s.munten < p.beter) return false;
    s.munten -= p.beter; if (p.soort === 'keten') s.ketens[p.keten].n[p.stap]++; else if (p.soort === 'bedrijf') s.bedrijven[p.bedrijf].n[p.rol]++; else s.werk[id]++; controleer(w, s); return true;
  }
  // 678/198: wat een munt waard is: dubbel tijdens een uur na het filmpje, een tiende meer met de ring van het Vrouwtje terug
  function factor(s, metDubbel) { return (metDubbel && s.tijd < s.dubbelTot ? 2 : 1) * (sageKlaar(s) ? RING_BONUS : 1) * (feestIs(s, 'haring') ? 1.5 : 1) * seizoenFactor(s) * sterFactor(s) * winkelFactor(s); }
  function ketenPerS(w, s) {   // wat de keten per seconde oplevert (in munten), en welke plek de traagste is
    var v = vlootPerS(w, s), d = dragerPerS(s), k = verkoperPerS(s);
    var r = s.werk.roker ? WERK.roker.perS[s.werk.roker - 1] : 0, u = Math.min(v, d, k), m = (u + Math.min(u, r) * (WERK.roker.waarde - 1)) * factor(s, true);
    m += gebiedPerS(s) * factor(s, true);   // 678/204
    m += ketenPerSExtra(s) * factor(s, true);   // 678/209
    m += bedrijfPerS(s) * factor(s, true);   // 678/253
    m += havensPerS(s) * factor(s, true);   // 678/260
    return { vangen: v, brengen: d, verkopen: k, roken: r, gebied: gebiedPerS(s), perS: m, traagste: v <= 0 ? 'vangen' : d <= u ? 'drager' : k <= u ? 'verkoper' : 'vangen' };
  }
  function keten(w, s, dt, f) {
    var max = kasMax(w, s), m, g, a;
    var kas0 = s.kas; s.kas = Math.min(max, s.kas + vlootPerS(w, s) * dt); telVangst(s, s.kas - kas0);   // 678/250: wie ving wat
    if (s.werk.drager) { m = Math.max(0, Math.min(s.kas, dragerPerS(s) * dt, max - s.markt - s.gerookt)); s.kas -= m; s.markt += m; }
    if (s.werk.roker) { m = Math.min(s.markt, WERK.roker.perS[s.werk.roker - 1] * dt); s.markt -= m; s.gerookt += m; }
    // 678/243: de pont komt altijd, ook zonder kraam: dan verkoop je zelf aan de toeristen
    s.kraam.klok += dt; var pn = 0; while (s.kraam.klok >= PONT.elkeS) { s.kraam.klok -= PONT.elkeS; pn++; }
    if (pn) s.kraam.toeristen = Math.min(PONT.max, s.kraam.toeristen + pn * PONT.toeristen[Math.max(0, s.werk.kraam - 1)]);
    if (s.werk.kraam) {   // 678/200: de pont brengt toeristen; de kraam verkoopt hun vis van de afslag
      m = Math.min(s.kraam.toeristen, s.markt, WERK.kraam.perS[s.werk.kraam - 1] * dt); s.markt -= m; s.kraam.toeristen -= m; s.rest += m * WERK.kraam.waarde * (f || 1);
      g = Math.floor(s.rest); if (g > 0 && !s.werk.verkoper) { s.rest -= g; s.munten += g; s.tellers.verdiend += g; s.tellers.keten += g; }
    }
    // 678/200: de sluis. Elke minuut een jacht; de sluiswachter schut ze vanzelf, anders wachten ze (hoogstens vijf) op jou.
    s.sluis.klok += dt * (feestIs(s, 'skutsje') ? 2 : 1); while (s.sluis.klok >= SLUIS.elkeS) { s.sluis.klok -= SLUIS.elkeS; s.sluis.wacht = Math.min(SLUIS.max, s.sluis.wacht + 1); }
    if (s.werk.sluis && s.sluis.wacht >= 1) { s.sluis.schut += dt; while (s.sluis.schut >= SLUIS.wachterS && s.sluis.wacht >= 1) { s.sluis.schut -= SLUIS.wachterS; s.sluis.wacht--; s.rest += SLUIS.geld * (f || 1); } }
    else s.sluis.schut = 0;
    s.rest += gebiedPerS(s) * dt * (f || 1);   // 678/204: de Morra en Enkhuizen verkopen zelf
    ketensTik(w, s, dt, f || 1);   // 678/209: de ketens en de stad
    bedrijvenTik(s, dt, f || 1);   // 678/253: de bedrijven, en wie er vis komt halen
    havensTik(w, s, dt, f || 1);   // 678/260: de andere havens
    if (!s.werk.verkoper) { g = Math.floor(s.rest); if (g > 0) { s.rest -= g; s.munten += g; s.tellers.verdiend += g; s.tellers.keten += g; } }
    if (s.werk.verkoper) {
      var kan = verkoperPerS(s) * dt;
      a = Math.min(s.gerookt, kan); s.gerookt -= a; m = Math.min(s.markt, kan - a); s.markt -= m;   // gerookte vis gaat eerst
      s.rest += (m + a * WERK.roker.waarde) * (f || 1); g = Math.floor(s.rest);
      if (g > 0) { s.rest -= g; s.munten += g; s.tellers.verdiend += g; s.tellers.keten += g; }
    }
  }
  // ---- 678/209: de ketens rekenen ----
  function ketenDef(id) { for (var i = 0; i < KETENS.length; i++) if (KETENS[i].id === id) return KETENS[i]; return null; }
  function nieuweKeten(d) { var n = d.stappen.length; return { n: new Array(n + 1).fill(0), b: new Array(n).fill(0), v: new Array(n).fill(1), w: { fase: 'thuis', t: 0, lading: 0, v: 1, naar: null, rit: 0 }, best: null, bestKlok: 0, nr: 0, op: 0, laat: 0, dozen: 0 }; }
  function nieuweKetens() { var o = {}; KETENS.forEach(function (d) { o[d.id] = nieuweKeten(d); }); return o; }
  function nieuweStad() { return { inwoners: STAD.start, niveau: 0, voorraad: { vis: 0, brood: 0, kaas: 0 }, tevreden: 0 }; }
  function warmIs(s) { var t = s.tijd % WARM.elkeS; return s.tijd >= WARM.elkeS && t >= WARM.vanaf && t < WARM.vanaf + WARM.duur; }
  function regenIs(s) { var t = s.tijd % REGEN.elkeS; return s.tijd >= REGEN.elkeS && t >= REGEN.vanaf && t < REGEN.vanaf + REGEN.duur; }
  function windIs(s) { var t = s.tijd % WIND.elkeS; return s.tijd >= WIND.elkeS && s.stormTot === null && t >= WIND.vanaf && t < WIND.vanaf + WIND.duur; }
  function windF(s) { return windIs(s) ? WIND.boten : 1; }
  function bederfF(s) { return warmIs(s) ? 2 : regenIs(s) ? 0.5 : 1; }   // de ENE plek die zegt hoe snel het weer iets laat bederven
  function marktdagIs(s) { var t = s.tijd % MARKTDAG.elkeS; return t >= MARKTDAG.vanaf && t < MARKTDAG.vanaf + MARKTDAG.duur; }
  function stapPerS(d, i, lvl) { if (!lvl) return 0; var sd = d.stappen[i], p = KETEN_PERS[lvl - 1] * (sd.bron || 1); return sd.opslag ? p * 4 : p; }
  function rijMax(d, i, lvl) { return d.stappen[i].opslag ? OPSLAG_MAX[Math.max(0, lvl - 1)] : RIJ_MAX; }
  function waardeVan(waarde, v) { return 1 + (waarde - 1) * Math.max(0, Math.min(1, v)); }   // bedorven = de gewone prijs, nooit minder
  function stapOpen(s, d, i) { var st = s.ketens[d.id]; return i === 0 ? d.open(s) : st.n[i - 1] > 0 || zelfGedaan(s, d.id + '-' + d.stappen[i - 1].id) >= 1; }   // 678/243: wie het vorige zelf deed, mag door
  function stapPrijzen(p) { return KETEN_PRIJS.map(function (f) { return Math.round(p * f / 10) * 10; }); }
  function dorpXY(w) { var af = poi(w, 'afslag'); return { x: af.x - 5, y: af.y - 4 }; }
  // de wegpunten: klanten en wijken. Een punt dat niet op de weg ligt schuift naar de dichtste weg.
  function opWeg(w, px, py) {
    for (var r = 0; r <= 8; r++) for (var y = py - r; y <= py + r; y++) for (var x = px - r; x <= px + r; x++) {
      if (Math.max(Math.abs(x - px), Math.abs(y - py)) !== r) continue; if (tegel(w, x + 0.5, y + 0.5) === T.WEG) return { x: x, y: y };
    }
    return { x: px, y: py };
  }
  function bestemmingen(w) {
    if (w._best) return w._best;
    var o = dorpXY(w), uit = {};
    KLANTEN.forEach(function (k) { var p = opWeg(w, o.x + k.weg[0], o.y + k.weg[1]); uit[k.id] = { id: k.id, soort: 'klant', naam: k.naam, ik: k.ik, x: p.x, y: p.y }; });
    WIJKEN.forEach(function (k) { var p = opWeg(w, o.x + k.weg[0], o.y + k.weg[1]); uit['wijk-' + k.id] = { id: 'wijk-' + k.id, soort: 'wijk', naam: k.naam, wil: k.wil, x: p.x, y: p.y }; });
    KETENS.forEach(function (d) { var p = opWeg(w, o.x + d.wagen.depot[0], o.y + d.wagen.depot[1]); uit['depot-' + d.id] = { id: 'depot-' + d.id, soort: 'depot', x: p.x, y: p.y }; });
    Object.defineProperty(w, '_best', { value: uit, enumerable: false }); return uit;
  }
  // het pad van de wagen over de weg (en de kade), van zijn depot naar een bestemming: een keer uitgerekend per wereld
  function wagenPad(w, keten, naar) {
    if (!w._paden) Object.defineProperty(w, '_paden', { value: {}, enumerable: false });
    var sl = keten + '>' + naar; if (w._paden[sl]) return w._paden[sl];
    var b = bestemmingen(w), a = b['depot-' + keten], z = b[naar], van = new Int32Array(B * H).fill(-1), rij = [a.y * B + a.x], eind = -1;
    van[rij[0]] = rij[0];
    for (var k = 0; k < rij.length; k++) {
      var c = rij[k], cx = c % B, cy = (c - cx) / B; if (cx === z.x && cy === z.y) { eind = c; break; }
      for (var d = 0; d < 4; d++) { var nx = cx + (d === 0) - (d === 1), ny = cy + (d === 2) - (d === 3), n = ny * B + nx;
        if (nx < 0 || ny < 0 || nx >= B || ny >= H || van[n] >= 0) continue; var t = w.tegels[n]; if (t !== T.WEG && t !== T.KADE) continue; van[n] = c; rij.push(n); }
    }
    var pad = [];
    if (eind < 0) pad = [{ x: a.x + 0.5, y: a.y + 0.5 }, { x: z.x + 0.5, y: z.y + 0.5 }];
    else { for (var q = eind; q !== van[q]; q = van[q]) pad.push({ x: q % B + 0.5, y: Math.floor(q / B) + 0.5 }); pad.push({ x: a.x + 0.5, y: a.y + 0.5 }); pad.reverse(); }
    w._paden[sl] = pad; return pad;
  }
  function padLengte(pad) { var l = 0; for (var i = 1; i < pad.length; i++) l += Math.hypot(pad[i].x - pad[i - 1].x, pad[i].y - pad[i - 1].y); return l; }
  function ritS(w, s, d, naar) { var st = s.ketens[d.id], lvl = Math.max(1, st.n[d.stappen.length]); return padLengte(wagenPad(w, d.id, naar)) / d.wagen.snel[lvl - 1] * (s.stormTot !== null ? 1.6 : 1); }
  function klantPlek(w, id) {   // het winkeltje naast het stoppunt: een tegel naast de weg die geen weg, water of huis is
    var b = bestemmingen(w)[id], bestT = null;
    [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]].some(function (q) { var t = tegel(w, b.x + q[0] + 0.5, b.y + q[1] + 0.5); if (LOOP[t] && t !== T.WEG && t !== T.KADE) { bestT = { x: b.x + q[0], y: b.y + q[1] }; return true; } return false; });
    return bestT || { x: b.x, y: b.y };
  }
  function wijkVoor(product) { for (var i = 0; i < WIJKEN.length; i++) if (WIJKEN[i].wil === product) return 'wijk-' + WIJKEN[i].id; return 'wijk-haven'; }
  function klantDef(id) { for (var i = 0; i < KLANTEN.length; i++) if (KLANTEN[i].id === id) return KLANTEN[i]; return null; }
  // waar de wagen naartoe gaat: een open bestelling eerst, anders de wijk in de stad die dit product wil
  function kiesDoel(s, d) { var st = s.ketens[d.id]; return st.best ? st.best.klant : wijkVoor(d.product); }
  function bestelling(w, s, d) {   // een nieuwe bestelling, of de oude die verloopt
    var st = s.ketens[d.id], n = d.stappen.length, lvl = st.n[n];
    if (!lvl) { st.best = null; return; }
    if (st.best && s.tijd > st.best.tot) {
      if (!(st.w.naar === st.best.klant && st.w.fase !== 'thuis' && st.w.fase !== 'laden' && st.w.fase !== 'terug')) {   // een wagen die onderweg is mag hem nog halen
        meld(s, klantDef(st.best.klant).naam + ' kon niet langer wachten. Volgende keer beter!', 'gemist'); st.laat++; st.best = null; st.bestKlok = s.tijd + BESTEL.naFout;
      }
    }
    if (!st.best && s.tijd >= st.bestKlok) {
      st.nr++; var kl = KLANTEN.filter(function (k) { return k.wil.indexOf(d.product) >= 0; }), kk = kl[Math.floor(hash(st.nr, d.id.length * 7, 3) * kl.length) % kl.length];
      var aantal = Math.max(3, Math.round(d.wagen.cap[lvl - 1] * (0.5 + hash(st.nr, 11, d.id.length) * 0.8))) * (marktdagIs(s) ? 2 : 1);
      st.best = { klant: kk.id, n: aantal, geleverd: 0, tot: Math.round(s.tijd + BESTEL.tijd + 2.5 * ritS(w, s, d, kk.id) + aantal / Math.max(0.1, stapPerS(d, n - 1, st.n[n - 1]))), nr: st.nr };
      meld(s, kk.ik + ' ' + kk.naam + ' wil ' + aantal + ' ' + d.ik, 'bestel');   // 678/223: eigen soort, de pagina laat een belletje horen
    }
  }
  function lever(w, s, d, f) {   // de wagen is bij zijn doel: betalen, en de stad krijgt zijn voorraad
    var st = s.ketens[d.id], wg = st.w, m = wg.lading, pr = waardeVan(d.wagen.waarde, wg.v), geld = 0;
    if (m <= 0) return;
    if (st.best && wg.naar === st.best.klant) {
      var a = Math.min(m, st.best.n - st.best.geleverd); geld += a * pr * BESTEL.bonus; m -= a; st.best.geleverd += a;
      if (st.best.geleverd >= st.best.n) {
        var fooi = Math.round(st.best.n * d.wagen.waarde * BESTEL.fooi * (marktdagIs(s) ? 2 : 1));
        if (s.tijd <= st.best.tot) { geld += fooi; st.op++; meld(s, 'Op tijd bij ' + klantDef(st.best.klant).naam.toLowerCase() + '! Fooi +' + Math.round(fooi * f), 'opdracht'); }
        else { st.laat++; meld(s, 'Te laat, maar ' + klantDef(st.best.klant).naam.toLowerCase() + ' betaalt gewoon.', 'info'); }
        st.best = null; st.bestKlok = s.tijd + BESTEL.tussenS * (marktdagIs(s) ? 0.4 : 1);
      }
    }
    if (m > 0 && wg.naar.indexOf('wijk-') === 0) { s.stad.voorraad[d.product] = Math.min(STAD.voorraadMax, s.stad.voorraad[d.product] + m); }
    geld += m * pr; s.rest += geld * f; st.dozen += wg.lading; wg.lading = 0;
    st.lev = (st.lev || 0) + 1; st.levGeld = Math.round(geld * f); st.levNaar = wg.naar;   // 678/216: alleen voor het oog, de pagina zet "+N" boven de klant
  }
  function wagenTik(w, s, d, dt, f) {
    var st = s.ketens[d.id], wg = st.w, n = d.stappen.length, last = n - 1, lvl = st.n[n], veilig = 0;
    while (dt > 1e-9 && veilig++ < 20) {
      if (wg.fase === 'thuis') { if (st.b[last] < 1) return; wg.fase = 'laden'; wg.t = LAAD_S; wg.naar = kiesDoel(s, d); }
      var h = Math.min(dt, wg.t); wg.t -= h; dt -= h;
      if (d.wagen.bederf && wg.lading > 0) wg.v = Math.max(0, wg.v - d.wagen.bederf * bederfF(s) * h / BEDERF_S);
      if (wg.t > 1e-9) return;
      if (wg.fase === 'laden') { var m = Math.min(d.wagen.cap[lvl - 1], Math.floor(st.b[last])); if (m < 1) { wg.fase = 'thuis'; continue; }
        st.b[last] -= m; wg.lading = m; wg.v = st.v[last]; wg.naar = kiesDoel(s, d); wg.rit = ritS(w, s, d, wg.naar); wg.fase = 'heen'; wg.t = wg.rit; }
      else if (wg.fase === 'heen') { wg.fase = 'lossen'; wg.t = LOS_S; }
      else if (wg.fase === 'lossen') { lever(w, s, d, f); wg.fase = 'terug'; wg.t = wg.rit; }
      else { wg.fase = 'thuis'; wg.t = 0; wg.naar = null; }
    }
  }
  function ketenTik(w, s, d, dt, f) {
    var st = s.ketens[d.id], n = d.stappen.length, warm = bederfF(s), i, sd;
    if (st.n[n]) { bestelling(w, s, d); wagenTik(w, s, d, dt, f); }
    for (i = n - 1; i >= 0; i--) {
      if (!st.n[i]) continue; sd = d.stappen[i];
      var bron = i === 0 ? (sd.bron ? 1e9 : s.markt) : st.b[i - 1], m = Math.max(0, Math.min(stapPerS(d, i, st.n[i]) * dt, rijMax(d, i, st.n[i]) - st.b[i], bron));
      if (m <= 0) continue;
      var vin = i === 0 ? 1 : st.v[i - 1];
      if (i === 0) { if (!sd.bron) s.markt -= m; } else st.b[i - 1] -= m;
      st.v[i] = (st.b[i] * st.v[i] + m * vin) / (st.b[i] + m); st.b[i] += m;
    }
    for (i = 0; i < n; i++) { sd = d.stappen[i]; if (sd.bederf && st.b[i] > 0) st.v[i] = Math.max(0, st.v[i] - sd.bederf * warm * dt / BEDERF_S); if (st.b[i] < 1e-6) { st.b[i] = 0; st.v[i] = 1; } }
    if (!st.n[n]) {   // nog geen wagen: de laatste plek verkoopt aan de deur
      var last = -1; for (i = 0; i < n; i++) if (st.n[i]) last = i;
      if (last >= 0) { var e = Math.min(st.b[last], stapPerS(d, last, st.n[last]) * dt); st.b[last] -= e; s.rest += e * waardeVan(d.stappen[last].waarde, st.v[last]) * f; }
    }
  }
  function stadTik(s, dt, f) {
    var sd = s.stad, nv = STAD.niveaus[sd.niveau], som = 0;
    nv.wil.forEach(function (p) { var nodig = sd.inwoners * STAD.eet * dt, a = Math.min(sd.voorraad[p], nodig); sd.voorraad[p] -= a; som += nodig > 0 ? a / nodig : 1; });
    sd.tevreden += (som / nv.wil.length - sd.tevreden) * Math.min(1, dt / STAD.tevredenS);
    s.rest += sd.inwoners * nv.huur * sd.tevreden * dt * f;
    if (sd.tevreden > 0.75 && sd.inwoners < STAD.max) sd.inwoners = Math.min(STAD.max, sd.inwoners + sd.inwoners * STAD.groei * dt);
    var volgend = STAD.niveaus[sd.niveau + 1];
    if (volgend && sd.inwoners >= volgend.vanaf) {
      sd.niveau++; var nieuw = volgend.wil.filter(function (p) { return nv.wil.indexOf(p) < 0; });
      meld(s, 'Stavoren groeit: nu een ' + volgend.naam.toLowerCase() + '!' + (nieuw.length ? ' De inwoners willen ook ' + nieuw.join(' en ') + '.' : ''), 'opdracht');
    }
  }
  function ketensTik(w, s, dt, f) {
    var warmVoor = warmIs(s), regenVoor = regenIs(s), windVoor = windIs(s), marktVoor = marktdagIs(s), actief = KETENS.some(function (d) { return s.ketens[d.id].n[0] > 0; });
    while (dt > 1e-9) { var h = Math.min(1, dt); dt -= h; KETENS.forEach(function (d) { ketenTik(w, s, d, h, f); }); stadTik(s, h, f); }
    if (actief && !warmVoor && warmIs(s)) meld(s, '☀ Een warme dag: wat niet koel ligt bederft twee keer zo snel.', 'storm');
    if (actief && !marktVoor && marktdagIs(s)) meld(s, '🎪 Marktdag! Grote bestellingen, dubbele fooi.', 'nieuw');
    if (actief && !regenVoor && regenIs(s)) meld(s, '🌧 Regen: koel weer, de vis blijft langer vers.', 'nieuw');
    if (s.boten.length && !windVoor && windIs(s)) meld(s, '💨 Wind uit zee: de boten vangen meer.', 'nieuw');
  }
  function knelpunten(w, s) {   // 678/224: staat de opslag van een stap vol, dan is de stap erna te traag -- dat vakje moet sneller
    var uit = [];
    KETENS.forEach(function (d) {
      var st = s.ketens[d.id], n = d.stappen.length;
      for (var i = 0; i < n; i++) {
        if (!st.n[i] || !st.n[i + 1] || st.b[i] < rijMax(d, i, st.n[i]) - 0.5) continue;
        var id = d.id + '-' + (i + 1 < n ? d.stappen[i + 1].id : 'wagen'), p = werkplek(w, s, id);
        if (p && p.beter !== null) { uit.push(id); break; }   // een per keten: de eerste die vastloopt
      }
    });
    return uit;
  }
  function ketenPerSExtra(s) {   // wat de ketens en de stad ongeveer per seconde opleveren (voor de beloning van een filmpje)
    var m = 0;
    KETENS.forEach(function (d) { var st = s.ketens[d.id], n = d.stappen.length, u = 1e9, laatst = -1;
      for (var i = 0; i < n; i++) if (st.n[i]) { u = Math.min(u, stapPerS(d, i, st.n[i])); laatst = i; }
      if (laatst >= 0) m += u * ((st.n[n] ? d.wagen.waarde : d.stappen[laatst].waarde) - (d.stappen[0].bron ? 0 : 1)); });
    return m + s.stad.inwoners * STAD.niveaus[s.stad.niveau].huur * s.stad.tevreden;
  }
  // waar wagen k nu is (alleen voor het oog), langs zijn pad
  function wagenPositie(w, s, id) {
    var d = ketenDef(id), st = s.ketens[id], wg = st.w, b = bestemmingen(w), dep = b['depot-' + id];
    if (!st.n[d.stappen.length]) return null;
    if (wg.fase === 'thuis' || wg.fase === 'laden' || !wg.naar) return { x: dep.x + 0.5, y: dep.y + 0.5, richting: 0, lading: wg.fase === 'laden' ? 1 - wg.t / LAAD_S : 0, fase: wg.fase, naar: wg.naar };
    var pad = wagenPad(w, id, wg.naar), L = padLengte(pad), g;
    if (wg.fase === 'lossen') g = 1; else if (wg.fase === 'heen') g = 1 - wg.t / Math.max(0.01, wg.rit); else g = wg.t / Math.max(0.01, wg.rit);
    var doel = g * L, i = 1;
    for (; i < pad.length; i++) { var l = Math.hypot(pad[i].x - pad[i - 1].x, pad[i].y - pad[i - 1].y); if (doel <= l || i === pad.length - 1) break; doel -= l; }
    var p = pad[Math.max(0, i - 1)], q = pad[Math.min(pad.length - 1, i)], ll = Math.max(0.001, Math.hypot(q.x - p.x, q.y - p.y)), a = Math.min(1, doel / ll), r = Math.atan2(q.y - p.y, q.x - p.x);
    // 678/241 (eigenaar: "vrachtwagens schuiven opzij, laat hem echt rijden"): vlak voor een hoek draait hij al mee, zodat hij de bocht
    // neemt in plaats van van richting te springen. Alleen voor het oog.
    var BOCHT = 0.45;
    if (pad[i + 1] && ll - doel < BOCHT) { var r2 = Math.atan2(pad[i + 1].y - q.y, pad[i + 1].x - q.x), dr = Math.atan2(Math.sin(r2 - r), Math.cos(r2 - r)); r += dr * 0.5 * (1 - (ll - doel) / BOCHT); }
    else if (i > 1 && doel < BOCHT) { var r0 = Math.atan2(p.y - pad[i - 2].y, p.x - pad[i - 2].x), d0 = Math.atan2(Math.sin(r - r0), Math.cos(r - r0)); r -= d0 * 0.5 * (1 - doel / BOCHT); }
    return { x: p.x + (q.x - p.x) * a, y: p.y + (q.y - p.y) * a, richting: wg.fase === 'terug' ? r + Math.PI : r, lading: wg.fase === 'terug' ? 0 : wg.lading, fase: wg.fase, naar: wg.naar };
  }
  function ketenStand(s, id) {   // voor de pagina en de wolkjes: per stap wat er wacht en hoe vers het is
    var d = ketenDef(id), st = s.ketens[id];
    return { keten: d, n: st.n.slice(), b: st.b.slice(), v: st.v.slice(), wagen: Object.assign({}, st.w), best: st.best ? Object.assign({}, st.best, { over: Math.max(0, st.best.tot - s.tijd) }) : null, op: st.op, laat: st.laat };
  }
  function stadStand(s) { var sd = s.stad, nv = STAD.niveaus[sd.niveau]; return { naam: nv.naam, niveau: sd.niveau, inwoners: Math.floor(sd.inwoners), tevreden: sd.tevreden, wil: nv.wil.slice(), voorraad: Object.assign({}, sd.voorraad), volgende: STAD.niveaus[sd.niveau + 1] || null }; }
  // ---- 678/201: bijzondere arbeiders uit de schatkisten. Een kaart zet je zelf in; tien minuten werkt hij twee keer zo hard. ----
  var HELDEN = [
    { id: 'schipper', naam: 'Oude schipper', icoon: '🧓', wat: 'Boten x2' },
    { id: 'sjouwer', naam: 'Sterke sjouwer', icoon: '💪', wat: 'Drager x2' },
    { id: 'koopvrouw', naam: 'Koopvrouw', icoon: '👒', wat: 'Verkoop x2' },
  ];
  var HELD_S = 600, HELD_MAX = 9;
  function heldVanKist(w, id) { for (var i = 0; i < w.kisten.length; i++) if (w.kisten[i].id === id) return HELDEN[i % HELDEN.length].id; return HELDEN[0].id; }
  function geefHeld(w, s, id) { var h = heldVanKist(w, id); if (s.helden.kaart[h] >= HELD_MAX) return null; s.helden.kaart[h]++; return h; }
  function heldActief(s, h) { return s.tijd < (s.helden.tot[h] || 0); }
  function heldOver(s, h) { return Math.max(0, (s.helden.tot[h] || 0) - s.tijd); }
  function heldInzet(s, h) {
    if (!s.helden.kaart[h] || heldActief(s, h)) return false;
    s.helden.kaart[h]--; s.helden.tot[h] = s.tijd + HELD_S; return true;
  }
  function dragerPerS(s) { return s.werk.drager ? WERK.drager.perS[s.werk.drager - 1] * (heldActief(s, 'sjouwer') ? 2 : 1) : 0; }
  function verkoperPerS(s) { return s.werk.verkoper ? WERK.verkoper.perS[s.werk.verkoper - 1] * (heldActief(s, 'koopvrouw') ? 2 : 1) : 0; }
  // ---- 678/198: het verhaal van het Vrouwtje ----
  function sageKlaar(s) { return s.sage.stap >= SAGE.length; }
  function sageActief(s) { return !!s.kisten.ring && !sageKlaar(s); }
  function ringvisNa(s) { return 6 + Math.floor(hash(s.sage.vanaf, 41, 9) * 10); }   // de zoveelste eigen vangst, vast
  function sage(w, s) {
    if (!sageActief(s)) return null;
    var st = SAGE[s.sage.stap], b = poi(w, 'beeld');
    return { stap: s.sage.stap, van: SAGE.length, id: st.id, titel: st.titel, plek: st.id === 'vis' ? null : { x: b.x + 0.5, y: b.y + 0.5 } };
  }
  function sageVerder(w, s) {
    var st = SAGE[s.sage.stap]; s.munten += st.beloning; s.tellers.verdiend += st.beloning; s.sage.stap++; s.sage.vanaf = s.tellers.gevangen;
    meld(s, 'Gelukt: ' + st.titel + ' (+' + st.beloning + ')', 'opdracht');
    if (sageKlaar(s)) meld(s, 'De ring is terug. Alles brengt meer op.', 'opdracht'); else meld(s, 'Nieuw: ' + SAGE[s.sage.stap].titel, 'nieuw');
    if (sageKlaar(s) && s.einde === null) { s.einde = s.tijd; meld(s, 'De ring is terug', 'einde'); }   // 678/308: het einde van het verhaal
    controleer(w, s);
  }
  function sageVangst(w, s) {   // na elke vis die je ZELF vangt
    if (!sageActief(s) || SAGE[s.sage.stap].id !== 'vis') return false;
    if (s.tellers.gevangen < s.sage.vanaf + ringvisNa(s)) return false;
    meld(s, 'In de vis zit een ring!', 'opdracht'); sageVerder(w, s); return true;
  }
  function sageBezoek(w, s, id) {
    if (id !== 'beeld' || !sageActief(s)) return false;
    var st = SAGE[s.sage.stap].id; if (st !== 'beeld' && st !== 'terug') return false;
    sageVerder(w, s); return true;
  }
  function plaatsWoord(soort, p) { if (p && p.woord) return p.woord; return soort === 'handel' ? 'Koop schip' : soort === 'buis' ? 'Koop buis' : soort === 'sluis' ? 'Zet wachter' : 'Zet arbeider'; }
  // ---- 678/243 (eigenaar, 6 dec: "je moet alle klussen zelf kunnen uitvoeren, anders kun je geen geld genereren vanaf de start").
  // Elk vakje zonder arbeider heeft "Doe het zelf": een handje werk (vijf stuks), daarna even uitrusten. Zo verdien je vanaf de eerste
  // minuut aan elke plek, en een arbeider neemt het later over. Wat al zelf kon (vissen, ophalen, schutten, de dijk, kisten, het
  // schip uitsturen) blijft zoals het was. Geen klok en geen toeval: de rust gaat op speltijd.
  var ZELF = { n: 5, wachtS: 3, wagenN: 8, gebiedS: 25, opent: 3, ketenVanaf: 150 };
  function zelfGedaan(s, id) { return (s.zelf && s.zelf.n[id]) || 0; }
  function zelfVis(s) { return Math.floor(s.markt + s.kas) + inRuim(s); }   // vis die je zelf kunt pakken: afslag, krat, je eigen ruim
  function pakVis(s, n) {   // haal n vis weg: eerst de afslag, dan het krat, dan je eigen ruim
    var a = Math.min(n, Math.floor(s.markt)); s.markt -= a; n -= a; var g = a;
    a = Math.min(n, Math.floor(s.kas)); s.kas -= a; n -= a; g += a;
    VISSOORTEN.forEach(function (k) { var b = Math.min(n, s.ruim[k]); s.ruim[k] -= b; n -= b; g += b; });
    return g;
  }
  function laatsteVol(st) { for (var i = st.b.length - 1; i >= 0; i--) if (st.b[i] >= 1) return i; return -1; }
  // wat "Doe het zelf" hier zou doen: null = hier niet (er staat al iemand, of zelf kan het al op een andere manier)
  function zelfPlek(w, s, id) {
    var p = werkplek(w, s, id); if (!p || p.bezet || p.dicht) return null;
    if (p.soort === 'roker') return { bron: zelfVis(s) >= 1, leeg: 'Geen vis' };
    if (p.soort === 'kraam') return { bron: zelfVis(s) >= 1 && s.kraam.toeristen >= 1, leeg: zelfVis(s) < 1 ? 'Geen vis' : 'Wacht op de pont' };
    if (GEBIEDEN.indexOf(p.soort) >= 0) return { bron: true, rust: ZELF.gebiedS };
    if (p.soort === 'bedrijf') return bedrijfDef(p.bedrijf).rollen[p.rol].waarde ? { bron: true, rust: ZELF.gebiedS } : null;   // 678/253: een dienst doe je niet zelf
    if (p.soort === 'keten') {
      var d = ketenDef(p.keten), st = s.ketens[p.keten];
      if (p.wagen) return { bron: laatsteVol(st) >= 0, leeg: 'Nog niets klaar' };
      var sd = d.stappen[p.stap], bron = p.stap === 0 ? (sd.bron ? 1e9 : zelfVis(s)) : st.b[p.stap - 1];
      return { bron: bron >= 1 && st.b[p.stap] < rijMax(d, p.stap, 1) - 1, leeg: p.stap === 0 ? 'Geen vis' : 'Eerst: ' + d.stappen[p.stap - 1].naam.toLowerCase() };
    }
    return null;
  }
  function zelfRust(s, id) { return Math.max(0, ((s.zelf && s.zelf.klaar[id]) || 0) - s.tijd); }
  function zelfWerk(w, s, id) {
    var z = zelfPlek(w, s, id); if (!z || !z.bron || zelfRust(s, id) > 0) return { ok: false };
    var p = werkplek(w, s, id), m = 0, geld = 0, f = factor(s, true), dichtVoor = KETENS.filter(function (d) { return !d.open(s); });
    if (p.soort === 'roker') { m = pakVis(s, ZELF.n); s.gerookt += m; }
    else if (p.soort === 'kraam') { m = pakVis(s, Math.min(ZELF.n, Math.floor(s.kraam.toeristen))); s.kraam.toeristen -= m; geld = m * WERK.kraam.waarde; }
    // 678/284: zelf doen op een gebied of bedrijf levert na de eerste keer de helft op (eerst 25 s inkomen, daarna 12). Het
    // opent nog steeds de volgende stap, maar het is geen geldmachine meer die het vissen aan het begin overschaduwt.
    else if (GEBIEDEN.indexOf(p.soort) >= 0) { m = 1; geld = WERK[p.soort].perS[0] * ZELF.gebiedS * WERK[p.soort].waarde * Math.pow(0.5, Math.min(1, zelfGedaan(s, id))); }
    else if (p.soort === 'bedrijf') { m = 1; geld = rolPerS(bedrijfDef(p.bedrijf).rollen[p.rol], 1) * ZELF.gebiedS * Math.pow(0.5, Math.min(1, zelfGedaan(s, id))); }
    else if (p.soort === 'keten') {
      var d = ketenDef(p.keten), st = s.ketens[p.keten];
      if (p.wagen) {   // breng zelf wat er het verst klaar is, naar de stad: aan de deur verkocht, en de stad krijgt zijn voorraad
        var j = laatsteVol(st); m = Math.min(ZELF.wagenN, Math.floor(st.b[j])); st.b[j] -= m;
        geld = m * waardeVan(j === d.stappen.length - 1 ? d.wagen.waarde : d.stappen[j].waarde, st.v[j]);   // van de laatste stap: wat de wagen ook krijgt
        s.stad.voorraad[d.product] = Math.min(STAD.voorraadMax, s.stad.voorraad[d.product] + m);
        if (st.b[j] < 1e-6) { st.b[j] = 0; st.v[j] = 1; }
      } else {
        var i = p.stap, sd = d.stappen[i], vin = 1, kan = Math.floor(Math.min(ZELF.n, rijMax(d, i, 1) - st.b[i]));
        if (i === 0) m = sd.bron ? kan : pakVis(s, kan); else { m = Math.min(kan, Math.floor(st.b[i - 1])); vin = st.v[i - 1]; st.b[i - 1] -= m; if (st.b[i - 1] < 1e-6) { st.b[i - 1] = 0; st.v[i - 1] = 1; } }
        if (m > 0) { st.v[i] = (st.b[i] * st.v[i] + m * vin) / (st.b[i] + m); st.b[i] += m; }
      }
    }
    if (m <= 0) return { ok: false };
    s.zelf.n[id] = zelfGedaan(s, id) + 1; s.zelf.klaar[id] = s.tijd + (z.rust || ZELF.wachtS);
    var munt = Math.round(geld * f); if (munt > 0) { s.munten += munt; s.tellers.verdiend += munt; }
    dichtVoor.forEach(function (d) { if (d.open(s)) meld(s, d.ik + ' Nieuw: ' + d.naam.toLowerCase() + '!', 'nieuw'); });
    controleer(w, s); return { ok: true, munten: munt, n: m };
  }
  // ---- 678/200: zelf schutten ----
  function schut(w, s) {
    var n = Math.floor(s.sluis.wacht); if (n < 1) return 0;
    var m = Math.round(n * SLUIS.geld * factor(s, true)); s.sluis.wacht -= n; s.munten += m; s.tellers.verdiend += m; controleer(w, s); return m;
  }
  // ---- 678/199: het handelsschip ----
  function handelStand(s) { return { schip: !!s.handel.schip, reis: s.handel.reis, rest: Math.max(0, s.handel.rest), terug: !!s.handel.reis && s.handel.rest <= 0, lading: s.handel.reis ? HANDEL.reizen[s.handel.reis].terug : 0 }; }
  function stuurSchip(w, s, soort) {
    var r = HANDEL.reizen[soort]; if (!r || !s.handel.schip || s.handel.reis || s.munten < r.inzet) return false;
    s.munten -= r.inzet; s.handel.reis = soort; s.handel.rest = r.s; meld(s, 'Het schip vaart uit.', 'info'); return true;
  }
  function haalLading(w, s) {
    if (!s.handel.reis || s.handel.rest > 0) return 0;
    var m = Math.round(HANDEL.reizen[s.handel.reis].terug * factor(s, false)); s.handel.reis = null; s.handel.rest = 0;
    s.munten += m; s.tellers.verdiend += m; controleer(w, s); return m;
  }
  function handelTijd(s, dt) { if (s.handel.reis && s.handel.rest > 0) { s.handel.rest = Math.max(0, s.handel.rest - dt); if (s.handel.rest <= 0) meld(s, 'Het handelsschip is terug!', 'opdracht'); } }
  // ---- 678/199: de dagklus ----
  function dagBegin(s, nr) {   // nr = het nummer van de dag, van de pagina
    nr = Math.floor(+nr); if (!isFinite(nr) || nr === s.dag.nr) return false;
    s.dag = { nr: nr, start: {}, klaar: false }; DAGKLUSSEN.forEach(function (k) { s.dag.start[k.teller] = s.tellers[k.teller]; }); return true;
  }
  function dagKlus(s) {
    if (s.dag.nr < 0) return null;
    var k = DAGKLUSSEN[Math.floor(hash(s.dag.nr, 71, 3) * DAGKLUSSEN.length)], i = Math.floor(hash(s.dag.nr, 73, 5) * 3), n = k.n[i];
    var nu = Math.max(0, Math.min(n, s.tellers[k.teller] - (s.dag.start[k.teller] || 0)));
    return { id: k.id, titel: k.titel, n: n, nu: Math.floor(nu), af: nu >= n, klaar: s.dag.klaar, beloning: DAG_BELONING[i] };
  }
  function dagHaal(w, s) {
    var d = dagKlus(s); if (!d || !d.af || d.klaar) return 0;
    s.dag.klaar = true; s.munten += d.beloning; s.tellers.verdiend += d.beloning; meld(s, 'Klus gedaan: +' + d.beloning, 'opdracht'); controleer(w, s); return d.beloning;
  }
  // ---- 678/202: de weekendfeesten. Vrijdag, zaterdag en zondag van de speler; om de beurt een van de drie. ----
  var FEESTEN = [
    { id: 'haring', naam: 'Haringweek', ik: '🐟', wat: 'Vis x1,5' },
    { id: 'skutsje', naam: 'Skutsjerace', ik: '⛵', wat: 'Dubbel zoveel jachten' },
    { id: 'storm', naam: 'Stormnacht', ik: '🌩', wat: 'Boten x1,5' },
  ];
  var FEEST_PRIJS = 500;
  function feestWeek(nr) { var wd = ((nr + 4) % 7 + 7) % 7; return wd === 5 || wd === 6 || wd === 0 ? Math.floor((nr - 1) / 7) : null; }   // dag 0 was een donderdag
  function feest(s) {
    if (!s.dag || s.dag.nr < 0) return null; var wk = feestWeek(s.dag.nr); if (wk === null) return null;
    var f = FEESTEN[((wk % FEESTEN.length) + FEESTEN.length) % FEESTEN.length];
    return { id: f.id, naam: f.naam, ik: f.ik, wat: f.wat, week: wk, prijs: s.feestGehaald === wk ? 0 : FEEST_PRIJS };
  }
  function feestIs(s, id) { var f = feest(s); return !!f && f.id === id; }
  function feestHaal(w, s) {
    var f = feest(s); if (!f || !f.prijs) return 0;
    s.feestGehaald = f.week; s.munten += f.prijs; s.tellers.verdiend += f.prijs; meld(s, f.naam + ': +' + f.prijs, 'opdracht'); controleer(w, s); return f.prijs;
  }
  // ---- 678/203: een nieuw seizoen. Verkoop alles en begin opnieuw; daarna verdient alles meer. Kisten, verhaal en arbeiders blijven. ----
  var SEIZOEN = { nodig: 1000000, groei: 4, bonus: 0.5 };   // 678/284: pas als het dorp grotendeels af is (was 25.000)
  function seizoenNodig(s) { return SEIZOEN.nodig * Math.pow(SEIZOEN.groei, s.seizoen.n); }
  function seizoenVoortgang(s) { return Math.max(0, Math.min(1, (s.tellers.verdiend - s.seizoen.start) / seizoenNodig(s))); }
  function seizoenKan(s) { return seizoenVoortgang(s) >= 1; }
  function seizoenFactor(s) { return 1 + SEIZOEN.bonus * s.seizoen.n; }
  function nieuwSeizoen(w, s) {   // alleen na een "ja" van de speler (de pagina vraagt het eerst)
    if (!seizoenKan(s)) return false;
    s.seizoen.n++; s.seizoen.start = s.tellers.verdiend;
    s.munten = 0; s.wal = { hengels: 1, vissers: 0 }; s.boten = []; s.vangst.boten = []; s.kas = 0; s.markt = 0; s.gerookt = 0; s.rest = 0;
    Object.keys(s.werk).forEach(function (k) { s.werk[k] = 0; }); Object.keys(s.niveau).forEach(function (k) { s.niveau[k] = 0; });
    var over = inRuim(s) - ruimMax(w, s); if (over > 0) VISSOORTEN.forEach(function (k) { var a = Math.min(over, s.ruim[k]); s.ruim[k] -= a; over -= a; });
    s.handel = { schip: 0, reis: null, rest: 0 }; s.kraam = { toeristen: 0, klok: 0 }; s.sluis = { wacht: 0, klok: 0, schut: 0 }; s.werkKlok = { dijk: 0, schat: 0 }; s.leider = { klok: 0, uit: false, laatst: null, n: 0 }; s.ketens = nieuweKetens(); s.bedrijven = nieuweBedrijven(); s.tuig = Object.assign(nieuwTuig(), { vak: s.tuig.vak });   // 678/209: de stad blijft staan; 678/244: je vakmanschap ook
    meld(s, 'Seizoen ' + (s.seizoen.n + 1) + '! Alles x' + String(seizoenFactor(s)).replace('.', ','), 'opdracht'); return true;
  }
  // ---- 678/198: de filmpjes voor wie terugkomt en voor een dubbel uur ----
  function wegVerdubbel(w, s) { var m = Math.floor(s.wegBonus); if (m <= 0) return 0; s.wegBonus = 0; s.munten += m; s.tellers.verdiend += m; controleer(w, s); return m; }
  function dubbelKan(s) { return reclameKan(s) && s.tijd >= s.dubbelTot; }
  function dubbelOver(s) { return Math.max(0, s.dubbelTot - s.tijd); }
  function dubbelStart(w, s) {   // alleen aanroepen als het filmpje helemaal gekeken is
    if (!dubbelKan(s)) return false;
    s.dubbelTot = s.tijd + DUBBEL_S; s.reclame.n++; s.reclame.vanaf = s.tijd + RECLAME.wachtS; return true;
  }
  // 678/193: de dijkwerker en de schatzoeker doen hun werk op speltijd. Geen toeval: de eerste open bres, de eerste geziene kist.
  // 678/241: de stuurman. Ligt het schip stil, dan vaart hij uit (de lange reis als je die drie keer kunt betalen, anders de korte);
  // is het schip terug, dan lost hij de lading. Hij laat altijd genoeg over: nooit meer inzet dan een derde van je munten.
  function stuurmanTik(w, s) {
    if (!s.werk.stuurman || !s.handel.schip) return;
    if (s.handel.reis && s.handel.rest <= 0) { var m = haalLading(w, s); if (m > 0) meld(s, 'De stuurman loste de lading: +' + m, 'info'); return; }
    if (s.handel.reis) return;
    var r = s.munten >= HANDEL.reizen.lang.inzet * 3 ? 'lang' : s.munten >= HANDEL.reizen.kort.inzet * 3 ? 'kort' : null;
    if (r) stuurSchip(w, s, r);
  }
  // 678/241: de bedrijfsleider. Elke paar seconden koopt hij het GOEDKOOPSTE dat hij mag kopen: een plek sneller maken, of een lege plek aan
  // de kade of op een boot vullen. Hij houdt een kwart van je munten achter de hand. Nieuwe dingen koopt hij nooit (zie WERK).
  function leiderKeuze(w, s) {
    var beste = null, mag = s.munten * (1 - WERK.bedrijfsleider.reserve);
    werkplekken(w, s).forEach(function (p) {
      if (p.dicht) return;
      var c = null, k = null;
      if (p.beter !== null && p.bezet) { c = p.beter; k = 'beter'; }
      else if (p.prijs !== null && (p.soort === 'kade' || p.soort === 'boot')) { c = p.prijs; k = 'plaats'; }
      if (c !== null && c <= mag && (!beste || c < beste.prijs)) beste = { id: p.id, k: k, prijs: c, naam: p.naam };
    });
    // 678/249: het vistuig hoort er ook bij -- dat is "sneller maken" van wat er al staat, geen nieuw ding
    TUIG_VOLGORDE.concat(['vak']).forEach(function (k) { var c = tuigPrijs(s, k); if (c !== null && c <= mag && (!beste || c < beste.prijs)) beste = { id: k, k: 'tuig', prijs: c, naam: k === 'vak' ? VAK.naam : TUIG[k].naam }; });
    return beste;
  }
  function leiderTik(w, s, dt) {
    if (!s.werk.bedrijfsleider || s.leider.uit) { s.leider.klok = 0; return; }
    s.leider.klok += dt;
    while (s.leider.klok >= WERK.bedrijfsleider.elkeS) {
      s.leider.klok -= WERK.bedrijfsleider.elkeS;
      var b = leiderKeuze(w, s); if (!b) { s.leider.klok = 0; return; }
      if (b.k === 'tuig' ? koopTuig(w, s, b.id) : b.k === 'beter' ? verbeter(w, s, b.id) : plaats(w, s, b.id)) { s.leider.laatst = { id: b.id, naam: b.naam, prijs: b.prijs, t: s.tijd }; s.leider.n++; }
      else { s.leider.klok = 0; return; }
    }
  }
  function managers(w, s, dt) {
    var b, k, i;
    stuurmanTik(w, s); leiderTik(w, s, dt);
    if (s.werk.dijkwerker && openBressen(s)) {
      s.werkKlok.dijk += dt;
      if (s.werkKlok.dijk >= WERK.dijkwerker.elkeS) { s.werkKlok.dijk = 0; b = openBres(w, s); if (b) { delete s.bressen[b.id]; s.tellers.hersteld++; meld(s, 'De dijkwerker heeft de dijk hersteld.', 'info'); controleer(w, s); } }
    } else s.werkKlok.dijk = 0;
    if (s.werk.schatzoeker) {
      k = null; for (i = 0; i < w.kisten.length; i++) { var q = w.kisten[i]; if (!q.ring && !s.kisten[q.id] && s.gezien[q.y * B + q.x]) { k = q; break; } }
      if (k) {
        s.werkKlok.schat += dt;
        if (s.werkKlok.schat >= WERK.schatzoeker.elkeS) { s.werkKlok.schat = 0; var m = kistBeloning(k, 1); s.kisten[k.id] = 1; s.munten += m; s.tellers.verdiend += m; meld(s, 'De schatzoeker vond een kist: +' + m, 'opdracht'); geefHeld(w, s, k.id); controleer(w, s); }
      } else s.werkKlok.schat = 0;
    }
  }
  function reclameBeloning(w, s) { return Math.max(RECLAME.munten, Math.round(ketenPerS(w, s).perS * RECLAME.ketenS)); }
  function reclameKan(s) { return s.tijd >= s.reclame.vanaf; }
  function reclameBeloon(w, s) {   // alleen aanroepen als het filmpje helemaal gekeken is
    if (!reclameKan(s)) return 0;
    var m = reclameBeloning(w, s); s.munten += m; s.tellers.verdiend += m; s.reclame.n++; s.reclame.vanaf = s.tijd + RECLAME.wachtS;
    controleer(w, s); return m;
  }
  // 678/193 (eigenaar: "alle taken en plekken moet je op de plek zelf kunnen aantikken, dan komt er een pop-up op het punt omhoog met
  // opties"). De kern zegt WAT je kunt aantikken en WELKE opties daar horen; je hoeft er niet te staan.
  var TIK_POIS = ['havenmeester', 'afslag', 'werf'];
  var PRODUCT_IK = { vis: '🐟', brood: '🍞', kaas: '🧀' };
  function tijdTekst(sec) { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }
  // ---- 678/278 (eigenaar: "ieder huisje zelf kunnen plaatsen; in de wolkjes zie je wat je weer kan bouwen als je iets compleet hebt,
  // en zo bouw je per zone verder steeds een stukje open; ieder poppetje aangestuurd door een manager"). BOUWEN PER ZONE.
  // - De bouwgrond is verdeeld in ZONES van 12x12 tegels, vanaf het dorp naar buiten (de dichtste eerst). Zone 1 is open.
  // - Tik op lege grond in een open zone en je kiest wat je daar zet (de wolk toont ALLE soorten: wat kan, wat te duur is en wat nog op slot zit).
  // - Een zone is AF met een kantoor en nog drie gebouwen; dan gaat de volgende zone open en komt er een nieuwe soort gebouw bij.
  // - Een huis spaart huur in zijn eigen pot. Zonder MANAGER (het kantoor van die zone) haal je die zelf op en staat de bewoner te wachten;
  //   met een kantoor brengt de bewoner het geld zelf naar de manager.
  // - Een gebouw staat in de weg (je loopt er niet doorheen), maar alleen als alles wat bereikbaar was dat ook blijft (een flood fill).
  var ZONE_MAAT = 12, ZONE_MAX = 6, ZONE_KLAAR = 4, POT_S = 180;
  var BOUW = {
    huis: { ik: '🏠', naam: 'Huis', w: 2, h: 2, vanaf: 0, basis: 80, groei: 1.32, uitleg: 'Huur' },
    kantoor: { ik: '🧑‍💼', naam: 'Kantoor', w: 2, h: 2, vanaf: 0, basis: 250, groei: 2.5, uitleg: 'Manager' },
    pakhuis: { ik: '📦', naam: 'Pakhuis', w: 3, h: 2, vanaf: 1, basis: 600, groei: 1.6, uitleg: 'Krat +25%' },
    winkel: { ik: '🛒', naam: 'Winkel', w: 2, h: 2, vanaf: 2, basis: 1500, groei: 1.6, uitleg: 'Alles +5%' },
  };
  var BOUW_VOLGORDE = ['huis', 'kantoor', 'pakhuis', 'winkel'], VASTE_DOELEN = ['werkplek', 'poi', 'klus', 'stad', 'klant'];
  function zones(w) {   // vast per kaart: cellen met genoeg gras, de dichtste bij het dorp eerst
    if (w.zones) return w.zones;
    var l = [], hm = w.start, cx, cy, x, y;   // vanaf waar je begint
    for (cy = 0; cy * ZONE_MAAT < H; cy++) for (cx = 0; cx * ZONE_MAAT < B; cx++) {
      var n = 0; for (y = cy * ZONE_MAAT; y < Math.min(H, cy * ZONE_MAAT + ZONE_MAAT); y++) for (x = cx * ZONE_MAAT; x < Math.min(B, cx * ZONE_MAAT + ZONE_MAAT); x++) if (w.tegels[y * B + x] === T.GRAS && w.landMask[y * B + x]) n++;
      if (n >= 30) l.push({ cx: cx, cy: cy, x: cx * ZONE_MAAT, y: cy * ZONE_MAAT, w: ZONE_MAAT, h: ZONE_MAAT, d: Math.hypot(cx * ZONE_MAAT + 6 - hm.x, cy * ZONE_MAAT + 6 - hm.y) });
    }
    l.sort(function (a, b) { return a.d - b.d || a.cy - b.cy || a.cx - b.cx; });
    w.zones = l.slice(0, ZONE_MAX).map(function (z, i) { return { nr: i, x: z.x, y: z.y, w: z.w, h: z.h }; });
    return w.zones;
  }
  function zoneVan(w, x, y) { var l = zones(w); for (var i = 0; i < l.length; i++) if (x >= l[i].x && x < l[i].x + l[i].w && y >= l[i].y && y < l[i].y + l[i].h) return i; return -1; }
  function inZone(s, z) { return s.bouw.filter(function (b) { return b.z === z; }); }
  function zoneAf(s, z) { var l = inZone(s, z); return l.length >= ZONE_KLAAR && l.some(function (b) { return b.soort === 'kantoor'; }); }
  function zonesOpen(w, s) { var n = 1, l = zones(w); while (n < l.length && zoneAf(s, n - 1)) n++; return Math.min(n, l.length); }
  function zonesAf(w, s) { var n = 0; while (n < zones(w).length && zoneAf(s, n)) n++; return n; }
  function heeftManager(s, z) { return s.bouw.some(function (b) { return b.soort === 'kantoor' && b.z === z; }); }
  function bouwAantal(s, soort) { return s.bouw.filter(function (b) { return b.soort === soort; }).length; }
  function bouwPrijs(w, s, soort, z) { var d = BOUW[soort]; return Math.round(d.basis * Math.pow(d.groei, soort === 'kantoor' ? Math.max(0, z) : bouwAantal(s, soort))); }
  function huurVan(s, i) {   // de huur van het i-de gebouw: een huis verdient zijn prijs terug in een kwartier (vast uit de volgorde)
    var b = s.bouw[i]; if (!b || b.soort !== 'huis') return 0; var n = 0; for (var k = 0; k < i; k++) if (s.bouw[k].soort === 'huis') n++;
    // 678/284 (onderzoek geldtempo): het eerste huis verdient zich in een kwartier terug, elk volgend huis 10% trager. Zo blijft
    // bouwen lonen, maar wordt het geen motor die elk uur 55 keer groeit.
    return Math.round(BOUW.huis.basis * Math.pow(BOUW.huis.groei, n)) / (900 * Math.pow(HUUR_TRAGER, n));
  }
  var HUUR_TRAGER = 1.1;
  function huurPerS(s) { var t = 0; for (var i = 0; i < s.bouw.length; i++) t += huurVan(s, i); return t; }
  function pakhuisFactor(s) { return 1 + 0.25 * bouwAantal(s, 'pakhuis'); }
  function winkelFactor(s) { return 1 + 0.05 * bouwAantal(s, 'winkel'); }
  function plekAnker(soort, X, Y) { var d = BOUW[soort]; return { x: X - Math.floor((d.w - 1) / 2), y: Y - Math.floor((d.h - 1) / 2) }; }
  function bezetMasker(w, s, extra) {
    var m = new Uint8Array(B * H);
    s.bouw.concat(extra ? [extra] : []).forEach(function (b) { var d = BOUW[b.soort]; for (var y = b.y; y < b.y + d.h; y++) for (var x = b.x; x < b.x + d.w; x++) m[y * B + x] = 1; });
    return m;
  }
  function bezetZet(w, s) { w.bezet = s.bouw.length ? bezetMasker(w, s) : null; }
  function bereikTelling(w, m) {   // hoeveel loopbare landtegels vanaf het begin te bereiken zijn, met dit masker als muren
    var zien = new Uint8Array(B * H), st = Math.floor(w.start.y) * B + Math.floor(w.start.x), rij = [st], n = 0; zien[st] = 1;
    for (var k = 0; k < rij.length; k++) { var c = rij[k], cx = c % B, cy = (c - cx) / B; n++;
      for (var d = 0; d < 4; d++) { var nx = cx + (d === 0) - (d === 1), ny = cy + (d === 2) - (d === 3), q = ny * B + nx;
        if (nx < 0 || ny < 0 || nx >= B || ny >= H || zien[q] || m[q] || LOOP[w.tegels[q]] !== 1) continue; zien[q] = 1; rij.push(q); } }
    return n;
  }
  // waarom iets hier (niet) kan: null = het kan. Alles behalve het geld (dat zegt de knop zelf).
  function bouwReden(w, s, soort, x, y) {
    var d = BOUW[soort]; if (!d) return 'onbekend';
    // de wolk vraagt dit elk beeld opnieuw: onthouden per stand van de gebouwen, de open zones en de tegel waar jij staat
    var sl = s.bouw.map(function (b) { return b.soort[0] + b.x + ',' + b.y; }).join(';') + '|' + Math.floor(s.speler.x) + ',' + Math.floor(s.speler.y);
    if (!w.redenMemo || w.redenMemo.sl !== sl) w.redenMemo = { sl: sl, r: {} };
    var k = soort + ':' + x + ',' + y; if (w.redenMemo.r[k] === undefined) w.redenMemo.r[k] = bouwRedenNu(w, s, soort, x, y);
    return w.redenMemo.r[k];
  }
  function bouwRedenNu(w, s, soort, x, y) {
    var d = BOUW[soort];
    var z = zoneVan(w, x, y); if (z < 0) return 'geen bouwgrond'; if (z >= zonesOpen(w, s)) return 'zone dicht';
    if (d.vanaf > zonesAf(w, s)) return 'nog op slot';
    if (soort === 'kantoor' && heeftManager(s, z)) return 'al een kantoor';
    var m = bezetMasker(w, s), ds = doelen(w, s), xx, yy;
    for (yy = y; yy < y + d.h; yy++) for (xx = x; xx < x + d.w; xx++) {
      if (xx < 0 || yy < 0 || xx >= B || yy >= H || zoneVan(w, xx, yy) !== z) return 'past niet';
      var i = yy * B + xx; if (w.tegels[i] !== T.GRAS || !w.landMask[i] || m[i]) return 'past niet';
      if (Math.floor(s.speler.x) === xx && Math.floor(s.speler.y) === yy) return 'jij staat hier';
    }
    var spoor = (w.spoor || []).some(function (p) { return p.x >= x - 1 && p.x <= x + d.w && p.y >= y - 1 && p.y <= y + d.h; }); if (spoor) return 'past niet';
    if (w.kisten.some(function (k) { return k.x >= x - 1 && k.x <= x + d.w && k.y >= y - 1 && k.y <= y + d.h; })) return 'past niet';
    if (ds.some(function (q) { return VASTE_DOELEN.indexOf(q.soort) >= 0 && q.x > x - 0.3 && q.x < x + d.w + 0.3 && q.y > y - 0.3 && q.y < y + d.h + 0.6; })) return 'te dichtbij';   // alleen wat stil staat
    // nooit iets afsluiten: wat bereikbaar was, blijft bereikbaar
    // onthouden per stand van de gebouwen: de wolk vraagt dit elk beeld opnieuw
    var sl = s.bouw.map(function (b) { return b.soort[0] + b.x + ',' + b.y; }).join(';') + '|' + w.tegels.length;
    if (!w.bereikMemo || w.bereikMemo.sl !== sl) w.bereikMemo = { sl: sl, nu: bereikTelling(w, m), plek: {} };
    var pk = soort + ':' + x + ',' + y;
    if (w.bereikMemo.plek[pk] === undefined) w.bereikMemo.plek[pk] = bereikTelling(w, bezetMasker(w, s, { soort: soort, x: x, y: y })) === w.bereikMemo.nu - d.w * d.h;
    if (!w.bereikMemo.plek[pk]) return 'sluit iets af';
    return null;
  }
  function bouwHier(w, s, soort, X, Y) {
    var a = plekAnker(soort, X, Y), r = bouwReden(w, s, soort, a.x, a.y); if (r) return false;
    var z = zoneVan(w, a.x, a.y), p = bouwPrijs(w, s, soort, z), teken = s.tekeningen > 0; if (!teken && s.munten < p) return false;
    var voor = zonesOpen(w, s);
    if (teken) s.tekeningen--; else s.munten -= p;   // 678/304: een tekening gaat eerst
    s.bouw.push({ soort: soort, x: a.x, y: a.y, z: z, pot: 0 }); bezetZet(w, s);
    if (zonesOpen(w, s) > voor) meld(s, '🔓 Zone ' + zonesOpen(w, s) + ' is open!', 'nieuw');
    controleer(w, s);   // 678/306: een bouwstap is meteen af
    return true;
  }
  function bouwTik(w, s, dt) {   // huur in de pot; met een manager in die zone gaat hij meteen naar je munten
    var f = factor(s, true);
    for (var i = 0; i < s.bouw.length; i++) {
      var b = s.bouw[i], h = huurVan(s, i); if (!h) continue;
      b.pot = Math.min(h * POT_S, b.pot + h * dt * f);
      if (heeftManager(s, b.z) && b.pot >= 1) { var g = Math.floor(b.pot); b.pot -= g; s.munten += g; s.tellers.verdiend += g; s.tellers.huur = (s.tellers.huur || 0) + g; }
    }
  }
  function haalHuur(w, s, i) { var b = s.bouw[i]; if (!b) return 0; var g = Math.floor(b.pot); if (g < 1) return 0; b.pot -= g; s.munten += g; s.tellers.verdiend += g; s.tellers.huur = (s.tellers.huur || 0) + g; return g; }
  // een tik op grond zonder doel: een bouwplek in een open zone, of een zone die nog dicht is
  function bouwDoelBij(w, s, x, y) {
    var X = Math.floor(x), Y = Math.floor(y); if (X < 0 || Y < 0 || X >= B || Y >= H) return null;
    var z = zoneVan(w, X, Y); if (z < 0 || w.tegels[Y * B + X] !== T.GRAS) return null;
    return doel(w, s, (z < zonesOpen(w, s) ? 'plek-' : 'zone-') + X + '-' + Y);
  }
  function volgendeSoort(w, s) { var af = zonesAf(w, s); for (var i = 0; i < BOUW_VOLGORDE.length; i++) if (BOUW[BOUW_VOLGORDE[i]].vanaf > af) return BOUW_VOLGORDE[i]; return null; }
  // ---- 678/306 (eigenaar, 9 dec: "bij ieder huisje een uitleg: wat je bouwt, waarvoor, wat het doet en wat je ermee bereikt").
  // DE KAARTJES. Elk gebouw en elk vakje heeft er een: vier regels, elk met een vast plaatje en hoogstens vier woorden (dyslexie: geen
  // alinea). Wat = wat het is; waarom = het probleem dat het oplost; doet = wat het doet; levert = wat je ermee bereikt.
  var KAART_IK = ['🏷', '❗', '⚙', '🎁'];
  var KAART = {
    huis: ['Huis voor een visser', 'Vissers hebben geen huis', 'Spaart huur op', 'Huur in munten'],
    kantoor: ['Kantoor met een manager', 'Huur ophalen kost tijd', 'Haalt de huur op', 'Munten komen vanzelf'],
    pakhuis: ['Opslag voor vis', 'De kratten zijn vol', 'Groter krat aan kade', 'Krat +25%'],
    winkel: ['Winkel voor het dorp', 'Dorp wil boodschappen doen', 'Mensen geven meer uit', 'Alles +5%'],
    kade: ['Visser aan de kade', 'Vissen kost veel tijd', 'Vist aan de kade', 'Vis in het krat'],
    boot: ['Visser op je boot', 'Meer vis nodig', 'Vist op het meer', 'Vis in het krat'],
    drager: ['Drager met een kar', 'Het krat raakt vol', 'Brengt vis naar afslag', 'Vis op de afslag'],
    verkoper: ['Verkoper op de afslag', 'Afslag ligt vol vis', 'Verkoopt de vis', 'Munten, vanzelf'],
    timmerman: ['Timmerman op de werf', 'Boten slijten op zee', 'Repareert de boten', 'Alle vangst +25%'],
    eigen: ['Hulp voor jouw hengel', 'Jouw hengel ligt stil', 'Vist met jouw hengel', 'Vis in het krat'],
    schipper: ['Schipper voor je jol', 'Je jol ligt stil', 'Vist met een jol', 'Vis in het krat'],
    dijkwerker: ['Werker op de dijk', 'Storm maakt lekken', 'Maakt de dijk', 'Dijk blijft heel'],
    schatzoeker: ['Zoeker van schatten', 'Kisten liggen te wachten', 'Opent de kisten', 'Schatten en munten'],
    stuurman: ['Stuurman op het schip', 'Het schip ligt stil', 'Vaart met de lading', 'Munten uit de handel'],
    handel: ['Handelsschip', 'Vis moet ver weg', 'Vaart met de lading', 'Munten uit de handel'],
    bedrijfsleider: ['Baas van het bedrijf', 'Jij kunt niet alles', 'Koopt verbeteringen voor jou', 'Alles gaat vanzelf'],
    kraam: ['Viskraam aan de kade', 'Toeristen willen vis', 'Verkoopt aan toeristen', 'Meer munten per vis'],
    sluis: ['Wachter bij de sluis', 'Jachten willen erdoor', 'Laat boten door', 'Sluisgeld in munten'],
    roker: ['Rokerij voor vis', 'Gerookte vis brengt meer', 'Rookt de vis', 'Vis twee keer waard'],
    fuik: ['Palingvisser in de Morra', 'Paling is veel waard', 'Vangt paling', 'Dure paling, meer munten'],
    buis: ['Haringbuis naar Enkhuizen', 'Enkhuizen wil haring', 'Vist op haring', 'Munten uit Enkhuizen'],
  };
  var PRODUCT_NAAM = { vis: 'vis', kaas: 'kaas', brood: 'brood' };
  function kaartRegels(l) { return l.map(function (t, i) { return { ik: KAART_IK[i], t: t }; }); }
  // wat je nu het best bouwt: wat de opdracht vraagt, anders een huis
  function bouwWens(w, s) { var o = opdracht(s); return o && o.bouw ? o.bouw : 'huis'; }
  function huurVolgendHuis(s) { var n = bouwAantal(s, 'huis'); return Math.round(BOUW.huis.basis * Math.pow(BOUW.huis.groei, n)) / (900 * Math.pow(HUUR_TRAGER, n)); }
  // ---- 678/308: wat een gebouw OPLEVERT, als een kort getal in de bouwwolk (uit het onderzoek van 678/306: Islanders laat de opbrengst
  // zien voor je bouwt). Hoogstens twee woorden, zodat het label met naam en prijs onder de vier blijft.
  function bouwLevert(w, s, soort) {
    if (soort === 'huis') return '+' + Math.max(1, Math.round(huurVolgendHuis(s) * 60)) + '/m';
    if (soort === 'kantoor') return 'vanzelf';
    if (soort === 'pakhuis') return 'krat +25%';
    if (soort === 'winkel') return 'alles +5%';
    return '';
  }
  // ---- 678/308: HET PROBLEEM IN DE WERELD. Een bouwstap noemt een probleem; dat zie je nu ook op de plek zelf, als een bolletje met
  // een plaatje (geen tekst): je vissers slapen op de kade, de huur blijft in het huis liggen, het krat loopt over. Alleen zolang die
  // opdracht loopt en het probleem echt bestaat. null = niets te zien.
  function probleem(w, s) {
    var o = opdracht(s); if (!o) return null;
    var st = steigers(w), k0 = st[0];
    if (o.id === 'huis' && bouwAantal(s, 'huis') < 1 && s.wal.vissers >= 1) { var q = st[1 % st.length]; return { id: 'huis', ik: '💤', x: q.x + 0.5, y: q.y + 0.3 }; }
    if (o.id === 'kantoor') { for (var i = 0; i < s.bouw.length; i++) { var b = s.bouw[i]; if (b.soort === 'huis' && b.pot >= 1 && !heeftManager(s, b.z)) return { id: 'kantoor', ik: '💰', x: b.x + 1, y: b.y + 0.2 }; } return null; }
    if (o.id === 'pakhuis' && k0) return { id: 'pakhuis', ik: '📦', x: k0.x + 1.5, y: k0.y + 0.9 };
    if (o.id === 'drager' && k0 && s.kas >= 1) return { id: 'drager', ik: '🐟', x: k0.x + 1.5, y: k0.y + 0.9 };
    if (o.id === 'verkoper' && s.markt >= 1) { var vk = werkplekPos(w, 'verkoper'); return { id: 'verkoper', ik: '🐟', x: vk.x + 1.3, y: vk.y + 0.3 }; }
    return null;
  }
  // ---- 678/308: DE EINDKAART. Wat je hebt opgebouwd, als plaatjes met een getal (geen zinnen). Alleen rekenen.
  function eindStand(w, s) {
    var min = Math.max(1, Math.round((s.einde !== null ? s.einde : s.tijd) / 60));
    return [
      { ik: '🐟', n: s.tellers.gevangen + Math.floor(s.vangst ? s.vangst.wal + s.vangst.eigen + s.vangst.boten.reduce(function (a, b) { return a + (b || 0); }, 0) : 0) },
      { ik: '🪙', n: Math.floor(s.tellers.verdiend) },
      { ik: '⛵', n: s.boten.length },
      { ik: '🏠', n: s.bouw.length },
      { ik: '🧰', n: aantal(s.kisten), van: w.kisten.length },
      { ik: '🏆', n: s.bekers.length, van: BEKERS.length },
      { ik: '⏱', n: min, eenheid: 'min' },
    ];
  }
  function kaart(w, s, id) {
    var d = doel(w, s, id); if (!d) return null;
    var sl = d.soort === 'bouw' ? (s.bouw[d.bouw] || {}).soort : d.soort === 'bouwplek' ? bouwWens(w, s) : null;
    if (sl && KAART[sl]) {
      var r = KAART[sl].slice();
      if (sl === 'huis') { var h = d.soort === 'bouw' ? huurVan(s, d.bouw) : huurVolgendHuis(s); r[3] = '+' + Math.max(1, Math.round(h * 60)) + ' munten per minuut'; }
      return { sleutel: sl, ik: BOUW[sl].ik, naam: BOUW[sl].naam, regels: kaartRegels(r) };
    }
    if (d.soort !== 'werkplek') return null;
    var p = werkplek(w, s, id); if (!p) return null;
    if (p.soort === 'keten') {   // een stap van een keten: de klanten willen het product
      var kd = KETENS.filter(function (k) { return k.id === p.keten; })[0], st = p.wagen ? kd.wagen : kd.stappen[p.stap];
      return { sleutel: 'keten-' + p.keten + '-' + p.stap, ik: st.ik, naam: st.naam, regels: kaartRegels([st.naam, 'Klanten willen ' + PRODUCT_NAAM[kd.product], p.wagen ? 'Rijdt naar de klant' : st.wat,
        p.wagen ? 'Munten van de klant' : st.koud ? 'Blijft koud en vers' : st.opslag ? 'Meer plek, minder wachten' : 'Product meer waard']) };
    }
    if (p.soort === 'bedrijf') {   // een rol van een bedrijf: hij lost een behoefte van de stad op, of hij verdient
      var bh = p.dekt ? BEHOEFTEN[p.dekt] : null;
      return { sleutel: 'bedrijf-' + p.bedrijf + '-' + p.rol, ik: p.ik, naam: p.naam, regels: kaartRegels([p.naam, bh ? bh.tekort : 'Werk voor de stad', p.wat,
        bh ? 'De stad groeit sneller' : 'Munten per minuut']) };
    }
    var ks = p.soort === 'kade' ? 'kade' : p.soort; if (!KAART[ks]) return null;
    return { sleutel: ks, ik: p.ik || '🧑', naam: p.naam || WERK[ks] && WERK[ks].naam || ks, regels: kaartRegels(KAART[ks]) };
  }
  // 678/306: waar je het gevraagde gebouw kunt neerzetten (voor de gele pijl): het eerste stuk gras in een open zone waar het past
  function bouwPlekVoor(w, s, soort) {
    var sl = soort + '|' + s.bouw.map(function (b) { return b.soort[0] + b.x + ',' + b.y; }).join(';') + '|' + zonesOpen(w, s);
    if (w.bouwPlekMemo && w.bouwPlekMemo.sl === sl) return w.bouwPlekMemo.p;
    var p = null, l = zones(w), open = zonesOpen(w, s), d = BOUW[soort];
    for (var z = 0; z < open && !p; z++) for (var y = l[z].y; y < l[z].y + l[z].h && !p; y++) for (var x = l[z].x; x < l[z].x + l[z].w && !p; x++)
      if (!bouwRedenNu(w, s, soort, x, y)) p = { x: x + Math.floor((d.w - 1) / 2), y: y + Math.floor((d.h - 1) / 2) };
    w.bouwPlekMemo = { sl: sl, p: p };
    return p;
  }
  function zoneStand(w, s) {
    var open = zonesOpen(w, s);
    return zones(w).map(function (z, i) { var l = s.bouw.filter(function (b) { return b.z === i; }); return { nr: i, x: z.x, y: z.y, w: z.w, h: z.h, open: i < open, af: zoneAf(s, i), aantal: l.length, kantoor: heeftManager(s, i) }; });
  }
  // 678/294 (punt 9, stap 3 van de 3D-lijst): HET BEELDMODEL. maakBeeld zegt zonder scherm wat er te zien is: elk ding met een vast id,
  // een soort en een plek (in tegels). Wat je kunt aantikken draagt aantik: true, en doelen() is precies die deellijst -- zo kunnen
  // wat je ziet en wat je aantikt nooit uit elkaar lopen. Wat alleen voor het oog beweegt (trein, vliegtuig, meeuwen) blijft in de pagina.
  function maakBeeld(w, s) {
    var uit = werkplekken(w, s).map(function (p) { return { id: p.id, soort: 'werkplek', naam: p.naam, x: p.x + 0.5, y: p.y + 0.5 }; });
    w.pois.forEach(function (q) { uit.push({ id: 'poi-' + q.id, soort: 'poi', naam: q.naam, x: q.x + 0.5, y: q.y + 0.5 }); });   // 678/195: elke plek, niet alleen de drie van 193
    // 678/194: ook een lek in de dijk en een kist die je al zag tik je aan: daar zet je de dijkwerker of de schatzoeker aan het werk
    w.bressen.forEach(function (b) { if (s.bressen[b.id]) uit.push({ id: 'bres-' + b.id, soort: 'klus', werk: 'dijkwerker', naam: 'Lek in de dijk', x: b.x + 0.5, y: b.y + 0.5 }); });
    w.kisten.forEach(function (k) { if (!k.ring && !s.kisten[k.id] && s.gezien[k.y * B + k.x]) uit.push({ id: 'kist-' + k.id, soort: 'klus', werk: 'schatzoeker', naam: 'Schatkist', x: k.x + 0.5, y: k.y + 0.5 }); });
    // 678/209: de stad (op het marktplein) en de klanten langs de weg
    var bs = bestemmingen(w), mk = bs['wijk-markt'];
    uit.push({ id: 'stad', soort: 'stad', naam: 'Stavoren', x: mk.x + 0.5, y: mk.y + 0.5 });
    KLANTEN.forEach(function (k) { var q = klantPlek(w, k.id); uit.push({ id: 'klant-' + k.id, soort: 'klant', klantId: k.id, naam: k.naam, x: q.x + 0.5, y: q.y + 0.5 }); });
    // 678/240: elke boot met bemanning, en elke opvarende apart (de kapitein en de vissers aan dek)
    s.boten.forEach(function (b, n) {
      if (bemand(b) < 1) return; var k = kotterPositie(w, s, n, s.tijd);
      uit.push({ id: 'vaart-' + n, soort: 'vaart', boot: n, naam: BOOT[b.soort].naam + ' ' + (n + 1), x: k.x + 0.3, y: k.y - 0.35 * (BOOTMAAT[b.soort] || 1) });
      opvarenden(w, s, n).forEach(function (p) { uit.push({ id: p.id, soort: 'bemanning', boot: n, plek: p.plek, kapitein: p.kapitein, naam: p.naam, x: p.x, y: p.y + 0.25, klein: true }); });
    });
    s.bouw.forEach(function (b, i) { var d = BOUW[b.soort]; uit.push({ id: 'bouw-' + i, soort: 'bouw', bouw: i, naam: d.naam, x: b.x + d.w / 2, y: b.y + d.h - 0.4 }); });   // 678/278
    uit.forEach(function (d) { d.aantik = true; });
    // en wat je ziet maar niet aantikt: de gebouwen van het dorp, jijzelf, de jol, een boot zonder bemanning, en de kist met de ring
    w.gebouwen.forEach(function (g, i) { uit.push({ id: 'gebouw-' + i, soort: 'gebouw', naam: g.soort || 'huis', x: g.x + g.w / 2, y: g.y + g.h, w: g.w, h: g.h, aantik: false }); });
    uit.push({ id: 'ik', soort: 'speler', naam: 'Jij', x: s.speler.x, y: s.speler.y, aantik: false });
    if (!s.speler.inBoot) uit.push({ id: 'jol', soort: 'jol', naam: 'De jol', x: s.boot.x, y: s.boot.y, aantik: false });
    s.boten.forEach(function (b, n) { if (bemand(b) >= 1) return; var k = kotterPositie(w, s, n, s.tijd); uit.push({ id: 'vloot-' + n, soort: 'boot', boot: n, naam: BOOT[b.soort].naam + ' ' + (n + 1), x: k.x, y: k.y, aantik: false }); });
    w.kisten.forEach(function (k) { if (k.ring && !s.kisten[k.id] && s.gezien[k.y * B + k.x]) uit.push({ id: 'kist-' + k.id, soort: 'ring', naam: 'Zware kist', x: k.x + 0.5, y: k.y + 0.5, aantik: false }); });
    return uit;
  }
  function doelen(w, s) {   // wat je kunt aantikken: het deel van het beeld met aantik (678/294)
    return maakBeeld(w, s).filter(function (d) { return d.aantik; }).map(function (d) { var o = {}; for (var k in d) if (k !== 'aantik') o[k] = d[k]; return o; });
  }
  function doel(w, s, id) {
    var m = /^(plek|zone)-(\d+)-(\d+)$/.exec(id);   // 678/278: een stuk grond is geen vast doel; het bestaat zolang het gras in een zone is
    if (m) { var X = +m[2], Y = +m[3], z = zoneVan(w, X, Y); if (z < 0 || X >= B || Y >= H || w.tegels[Y * B + X] !== T.GRAS || (m[1] === 'plek') !== (z < zonesOpen(w, s))) return null;
      return { id: id, soort: m[1] === 'plek' ? 'bouwplek' : 'zone', zone: z, X: X, Y: Y, naam: m[1] === 'plek' ? 'Bouwgrond' : 'Zone ' + (z + 1), x: X + 0.5, y: Y + 0.5 }; }
    var l = doelen(w, s); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function doelBij(w, s, x, y) {   // het dichtste doel bij een punt op de kaart (in tegels), of null
    var beste = null, bd = 1.3 * 1.3, klein = null, kd = 0.28 * 0.28, l = doelen(w, s);
    l.forEach(function (d) { var dd = (d.x - x) * (d.x - x) + (d.y - 0.25 - y) * (d.y - 0.25 - y); if (dd < bd) { bd = dd; beste = d; } if (d.klein && dd < kd) { kd = dd; klein = d; } });
    return klein || beste;   // 678/240: een opvarende is klein; tik je er vlak op, dan is hij het, ook als het midden van iets groters dichterbij ligt
  }
  function opties(w, s, id) {
    var d = doel(w, s, id), uit = [], krap = false, ligt = Math.floor(s.kas + s.markt + s.gerookt * WERK.roker.waarde);
    if (!d) return uit;
    function haal() { if (ligt >= 1) uit.push({ k: 'haal', ik: '💰', label: 'Haal op · ' + ligt, uit: false }); }
    if (d.soort === 'werkplek') {
      var p = werkplek(w, s, id), zp = zelfPlek(w, s, id);
      if (p.prijs !== null) { uit.push({ k: 'plaats', ik: p.soort === 'handel' || p.soort === 'buis' ? '⛵' : '🧑', label: plaatsWoord(p.soort, p) + ' · ' + p.prijs, uit: s.munten < p.prijs }); krap = krap || s.munten < p.prijs; }
      if (zp) uit.push(zelfRust(s, id) > 0 ? { k: 'zelf', ik: '✋', label: 'Even uitrusten', uit: true } : { k: 'zelf', ik: '✋', label: zp.bron ? 'Doe het zelf' : zp.leeg, uit: !zp.bron });   // 678/243: zonder arbeider doe je het zelf
      if (p.beter !== null) { uit.push({ k: 'beter', ik: '⬆', label: 'Sneller · ' + p.beter, uit: s.munten < p.beter }); krap = krap || s.munten < p.beter; }
      if (['kade', 'boot', 'drager', 'verkoper', 'eigen', 'schipper', 'roker'].indexOf(p.soort) >= 0) haal();
      if (p.soort === 'sluis' && Math.floor(s.sluis.wacht) >= 1 && !s.werk.sluis) uit.unshift({ k: 'schut', ik: '⛵', label: 'Schut · +' + Math.round(Math.floor(s.sluis.wacht) * SLUIS.geld * factor(s, true)), uit: false });   // 678/200
      if (p.dicht) uit.push({ k: 'klaar', ik: '🔒', label: p.nodig || 'Eerst de Morra', uit: true });
      if (p.soort === 'bedrijfsleider' && s.werk.bedrijfsleider) {   // 678/241: wat hij als laatste kocht, en hem even stilzetten
        var ll = s.leider.laatst; if (ll) uit.push({ k: 'klaar', ik: '⬆', label: ll.naam + ' · ' + ll.prijs, uit: true });
        uit.push({ k: 'leider', ik: s.leider.uit ? '▶' : '⏸', label: s.leider.uit ? 'Ga weer door' : 'Even niets kopen', uit: false });
      }
      if (p.soort === 'stuurman' && s.werk.stuurman) uit.push({ k: 'klaar', ik: '⛵', label: s.handel.reis ? 'Onderweg · ' + Math.ceil(Math.max(0, s.handel.rest) / 60) + 'm' : 'Vaart zo uit', uit: true });   // 678/204
      if (p.soort === 'keten' && p.bezet) {   // 678/209: wat er wacht, hoe vers het is, en waar de wagen is
        var kd = ketenDef(p.keten), ks = s.ketens[p.keten];
        if (!p.wagen) {
          uit.push({ k: 'klaar', ik: '⏳', label: 'Wacht · ' + Math.floor(ks.b[p.stap]), uit: true });
          if (kd.stappen[p.stap].bederf) uit.push({ k: 'klaar', ik: ks.v[p.stap] > 0.6 ? '🟢' : ks.v[p.stap] > 0.3 ? '🟡' : '🟤', label: 'Vers · ' + Math.round(ks.v[p.stap] * 100) + '%', uit: true });
          else if (kd.stappen[p.stap].koud) uit.push({ k: 'klaar', ik: '❄', label: 'Koud', uit: true });
        } else {
          // 678/212: rijdt de wagen, dan is dit vakje een knop "Kijk": de camera rijdt mee tot hij thuis is (of jij loopt)
          var wfase = { thuis: 'Wacht op lading', laden: 'Laden', heen: 'Onderweg', lossen: 'Lossen', terug: 'Terug' }[ks.w.fase];
          if (ks.w.fase === 'heen' || ks.w.fase === 'lossen' || ks.w.fase === 'terug') uit.push({ k: 'kijk', ik: '👀', label: wfase + ' · Kijk', uit: false });
          else uit.push({ k: 'klaar', ik: kd.wagen.ik, label: wfase, uit: true });
          if (ks.best) { var kb = klantDef(ks.best.klant); uit.push({ k: 'klaar', ik: kb.ik, label: (ks.best.n - ks.best.geleverd) + ' ' + kd.ik + ' · ' + tijdTekst(ks.best.tot - s.tijd), uit: true }); }
        }
        if (ks.op + ks.laat > 0 && uit.length + (krap ? 1 : 0) < 4) uit.push({ k: 'klaar', ik: '✅', label: ks.op + ' · ⏰ ' + ks.laat, uit: true });   // 678/222: op tijd en te laat, alleen cijfers; nooit een vijfde regel
      }
      if (p.soort === 'bedrijf' && p.bezet && uit.length < 4) {   // 678/253: wat er mankeert, en wat een dienst dekt -- hoogstens vier regels
        var bstand = behoefteStand(s), mank = (p.maakt || []).filter(function (k) { return bstand[k].tekort; })[0];
        if (mank) uit.push({ k: 'klaar', ik: BEHOEFTEN[mank].ik, label: BEHOEFTEN[mank].tekort + ' · ' + Math.round(bstand[mank].f * 100) + '%', uit: true });
        else if (p.dekt) uit.push({ k: 'klaar', ik: BEHOEFTEN[p.dekt].ik, label: 'Gedekt · ' + Math.min(bstand[p.dekt].druk, bstand[p.dekt].kan) + '/' + bstand[p.dekt].druk, uit: true });
        else if (s.bedrijven[p.bedrijf].vis >= 1 && uit.length < 4) uit.push({ k: 'klaar', ik: '🐟', label: 'Kocht vis · ' + Math.floor(s.bedrijven[p.bedrijf].vis), uit: true });
      }
      if ((p.soort === 'kade' || p.soort === 'eigen') && p.bezet && uit.length < 3) uit.push({ k: 'klaar', ik: '🐟', label: 'Ving · ' + visserVangst(s, p.soort === 'kade' ? 'kade' : 'eigen'), uit: true });   // 678/250
      if ((p.soort === 'kade' || p.soort === 'eigen') && p.bezet && uit.length < 4) uit.push({ k: 'tuig', ik: TUIG.tuig.ik, label: 'Vist met · ' + tuigStand(s, 'tuig'), uit: false });   // 678/244
      if (p.soort === 'boot') { var bm = METHODEN[methodeVan(s.boten[p.boot])]; uit.push({ k: 'methode', ik: bm.ik, label: 'Vismanier · ' + bm.naam, uit: false }); }   // 678/205
      if (p.soort === 'kraam' && s.werk.kraam) uit.push({ k: 'klaar', ik: '🧳', label: 'Toeristen · ' + Math.floor(s.kraam.toeristen), uit: true });
      if (p.soort === 'handel' && s.handel.schip) {   // 678/199
        var hs = handelStand(s);
        if (hs.terug) uit.push({ k: 'lading', ik: '📦', label: 'Lading · +' + Math.round(hs.lading * factor(s, false)), uit: false });
        else if (hs.reis) uit.push({ k: 'klaar', ik: '⛵', label: 'Onderweg · ' + Math.ceil(hs.rest / 60) + 'm', uit: true });
        else Object.keys(HANDEL.reizen).forEach(function (r) { var rr = HANDEL.reizen[r]; uit.push({ k: 'reis-' + r, ik: '⛵', label: rr.naam + ' ' + rr.tijd + ' · ' + rr.inzet, uit: s.munten < rr.inzet }); krap = krap || s.munten < rr.inzet; });
      }
      if (p.prijs === null && p.beter === null && !uit.length) uit.push({ k: 'klaar', ik: '✓', label: 'Werkt', uit: true });
    } else if (d.soort === 'klus') {
      var pk = werkplek(w, s, d.werk);
      if (pk.prijs !== null) { uit.push({ k: 'plaats', ik: '🧑', label: 'Zet ' + pk.naam.toLowerCase() + ' · ' + pk.prijs, uit: s.munten < pk.prijs }); krap = s.munten < pk.prijs; }
      else uit.push({ k: 'klaar', ik: '✓', label: 'Hij komt eraan', uit: true });
    } else if (id === 'poi-havenmeester') {
      var fe = feest(s); if (fe && fe.prijs) uit.push({ k: 'feest', ik: fe.ik, label: 'Feestprijs · +' + fe.prijs, uit: false });   // 678/202
      var dk = dagKlus(s);   // 678/199: de dagklus
      if (dk && !dk.klaar) uit.push(dk.af ? { k: 'dag', ik: '📋', label: 'Klus · +' + dk.beloning, uit: false } : { k: 'klaar', ik: '📋', label: dk.titel + ' · ' + dk.nu + '/' + dk.n, uit: true });
      haal();
      if (!s.speler.inBoot && Math.abs(s.boot.x - w.bootStart.x) + Math.abs(s.boot.y - w.bootStart.y) > 4) uit.push({ k: 'jol', ik: '⛵', label: 'Jol terug', uit: false });
      if (!uit.some(function (x) { return !x.uit; })) uit.push({ k: 'klaar', ik: '✓', label: 'Niets te halen', uit: true });
    } else if (id === 'poi-afslag') {
      uit.push({ k: 'verkoop', ik: '🐟', label: 'Verkoop · ' + ruimWaarde(s), uit: inRuim(s) < 1 }); haal();
    } else if (d.soort === 'stad') {   // 678/209: hoe het met de stad gaat
      var sd = stadStand(s);
      uit.push({ k: 'klaar', ik: '🏘', label: sd.naam + ' · ' + sd.inwoners, uit: true });
      uit.push({ k: 'klaar', ik: sd.tevreden > 0.75 ? '😊' : sd.tevreden > 0.3 ? '😐' : '😟', label: 'Tevreden · ' + Math.round(sd.tevreden * 100) + '%', uit: true });
      uit.push({ k: 'klaar', ik: '📦', label: sd.wil.map(function (pr) { return PRODUCT_IK[pr] + Math.floor(sd.voorraad[pr]); }).join(' '), uit: true });
      // 678/213: het volgende doel van de stad (naam en inwoners), en wat hij er dan NIEUW bij wil; boven de Hanzestad niets meer
      if (sd.volgende) uit.push({ k: 'klaar', ik: '🎯', label: sd.volgende.naam + ' · ' + sd.volgende.vanaf + sd.volgende.wil.filter(function (pr) { return sd.wil.indexOf(pr) < 0; }).map(function (pr) { return ' ' + PRODUCT_IK[pr]; }).join(''), uit: true });
    } else if (d.soort === 'klant') {
      var kn = []; KETENS.forEach(function (kd2) { var b2 = s.ketens[kd2.id].best; if (b2 && b2.klant === d.klantId) kn.push({ k: 'klaar', ik: kd2.ik, label: (b2.n - b2.geleverd) + ' · ' + tijdTekst(b2.tot - s.tijd), uit: true }); });
      uit = uit.concat(kn.length ? kn : [{ k: 'klaar', ik: '💤', label: 'Geen bestelling', uit: true }]);
    } else if (d.soort === 'vaart') {   // 678/240: de boot zelf
      var vb = s.boten[d.boot], vk = kotterPositie(w, s, d.boot, s.tijd), vm = METHODEN[methodeVan(vb)];
      uit.push({ k: 'volg', ik: '👀', label: 'Kijk mee', uit: false });
      uit.push({ k: 'klaar', ik: '🧑', label: (bemand(vb) + 1) + ' aan boord', uit: true });
      uit.push({ k: 'klaar', ik: vm.ik, label: { haven: 'In de haven', lossen: 'Lost vis', uit: 'Vaart uit', vist: vm.naam, terug: 'Komt terug', binnen: 'In de haven' }[vk.fase], uit: true });
      uit.push({ k: 'klaar', ik: '📦', label: 'Ruim · ' + Math.round(vk.lading * 10) * 10 + '%', uit: true });
    } else if (d.soort === 'bemanning') {   // 678/240: een opvarende: wie hij is, wat hij doet en wat hij vangt
      var bb = s.boten[d.boot];
      uit.push({ k: 'klaar', ik: d.kapitein ? '🧢' : '🧑', label: (d.kapitein ? 'Kapitein' : 'Visser') + ' · ' + BOOT[bb.soort].naam + ' ' + (d.boot + 1), uit: true });
      uit.push({ k: 'klaar', ik: '💬', label: bezigheid(w, s, d.boot, d.kapitein, d.plek), uit: true });
      if (!d.kapitein) uit.push({ k: 'klaar', ik: '🐟', label: visserVangst(s, 'boot', d.boot) + ' · ' + (Math.round(bootPerS(bb) * bootTuigFactor(s) / bemand(bb) * 600) / 10).toString().replace('.', ',') + '/min', uit: true });   // 678/250: wat hij al ving, en hoe snel
      uit.push({ k: 'volg', ik: '👀', label: 'Kijk mee', uit: false });
    } else if (d.soort === 'bouwplek') {   // 678/278: ALLE soorten staan in de wolk: wat kan, wat te duur is, en wat nog op slot zit
      BOUW_VOLGORDE.forEach(function (so) {
        var bd = BOUW[so], a = plekAnker(so, d.X, d.Y), r = bouwReden(w, s, so, a.x, a.y), pr = bouwPrijs(w, s, so, d.zone);
        if (r === 'nog op slot') uit.push({ k: 'klaar', ik: '🔒', label: bd.naam + ' · zone ' + bd.vanaf + ' af', uit: true });
        else if (r) uit.push({ k: 'klaar', ik: bd.ik, label: bd.naam + ' · ' + r, uit: true });
        else if (s.tekeningen > 0) uit.push({ k: 'bouw-' + so, ik: '📜', label: bd.naam + ' · tekening · ' + bouwLevert(w, s, so), uit: false });   // 678/304
        else uit.push({ k: 'bouw-' + so, ik: bd.ik, label: bd.naam + ' · ' + pr + ' · ' + bouwLevert(w, s, so), uit: s.munten < pr });   // 678/308: met wat het oplevert
      });
    } else if (d.soort === 'zone') {
      uit.push({ k: 'klaar', ik: '🔒', label: 'Eerst zone ' + d.zone + ' af', uit: true });
      uit.push({ k: 'klaar', ik: '🧑‍💼', label: 'Kantoor + 3 gebouwen', uit: true });
    } else if (d.soort === 'bouw') {   // een gebouw: wat het doet, en wat je daarna kunt bouwen
      var bw = s.bouw[d.bouw], bdef = BOUW[bw.soort], zi = bw.z, hz = heeftManager(s, zi);
      if (bw.soort === 'huis') {
        uit.push({ k: 'klaar', ik: '🪙', label: 'Huur · ' + (Math.round(huurVan(s, d.bouw) * 600) / 10).toString().replace('.', ',') + '/min', uit: true });
        if (hz) uit.push({ k: 'klaar', ik: '🧑‍💼', label: 'Manager haalt op', uit: true });
        else uit.push({ k: 'huur', ik: '💰', label: 'Haal op · ' + Math.floor(bw.pot), uit: bw.pot < 1 });
      } else if (bw.soort === 'kantoor') uit.push({ k: 'klaar', ik: '🧑‍💼', label: 'Manager van zone ' + (zi + 1), uit: true });
      else uit.push({ k: 'klaar', ik: bdef.ik, label: bdef.uitleg, uit: true });
      var zl = inZone(s, zi).length, vs = volgendeSoort(w, s);
      if (!zoneAf(s, zi)) uit.push({ k: 'klaar', ik: '🏗', label: 'Zone ' + (zi + 1) + ' · ' + Math.min(zl, ZONE_KLAAR) + '/' + ZONE_KLAAR + (hz ? '' : ' +kantoor'), uit: true });
      else if (zonesOpen(w, s) < zones(w).length || vs) uit.push({ k: 'klaar', ik: '🔓', label: vs ? 'Nieuw: ' + BOUW[vs].naam : 'Zone ' + zonesOpen(w, s) + ' open', uit: true });
    } else if (id === 'poi-werf') {
      uit.push({ k: 'werf', ik: '🔨', label: 'Open de werf', uit: false });
      var sv = seizoenVoortgang(s);   // 678/203
      if (sv >= 1) uit.push({ k: 'seizoen', ik: '🌅', label: 'Nieuw seizoen', uit: false }); else if (sv >= 0.5) uit.push({ k: 'klaar', ik: '🌅', label: 'Seizoen · ' + Math.floor(sv * 100) + '%', uit: true });
    }
    // 678/195: een plek waar je zelf heen moet (een kist, de vuurtoren, de molen...) wijst de gele pijl je, als je er nog niet bent
    if ((d.soort === 'klus' || (d.soort === 'poi' && TIK_POIS.indexOf(id.slice(4)) < 0)) && (s.speler.inBoot || afstand2(d, s.speler.x + 0.5, s.speler.y + 0.5) > 3))
      uit.push({ k: 'weg', ik: '➡️', label: 'Wijs de weg', uit: false });
    if (!uit.length) uit.push({ k: 'klaar', ik: '✓', label: 'Je bent er', uit: true });
    // te weinig munten (of niets te verkopen)? Dan mag je zelf kiezen voor een filmpje.
    if (krap || (id === 'poi-afslag' && inRuim(s) < 1)) uit.push({ k: 'reclame', ik: '🎬', label: 'Filmpje · +' + reclameBeloning(w, s), uit: !reclameKan(s) });
    return uit;
  }
  function kies(w, s, id, k) {   // voer een optie uit; 'werf' en 'reclame' doet de pagina (een scherm), de kern zegt alleen dat het mag
    var o = null; opties(w, s, id).forEach(function (x) { if (x.k === k) o = x; });
    if (!o || o.uit) return { ok: false };
    if (k === 'plaats') { var dk = doel(w, s, id); return { ok: plaats(w, s, dk && dk.soort === 'klus' ? dk.werk : id) }; }
    if (k === 'beter') return { ok: verbeter(w, s, id) };
    if (k.indexOf('bouw-') === 0) { var dh = doel(w, s, id); return { ok: !!dh && dh.soort === 'bouwplek' && bouwHier(w, s, k.slice(5), dh.X, dh.Y) }; }   // 678/278
    if (k === 'huur') { var dh2 = doel(w, s, id), mh = dh2 ? haalHuur(w, s, dh2.bouw) : 0; return { ok: mh > 0, munten: mh }; }
    if (k === 'zelf') return zelfWerk(w, s, id);   // 678/243
    if (k === 'haal') { var m = haalKas(w, s); return { ok: m > 0, munten: m }; }
    if (k === 'leider') { if (!s.werk.bedrijfsleider) return { ok: false }; s.leider.uit = !s.leider.uit; return { ok: true }; }   // 678/241
    if (k === 'verkoop') { var v = verkoop(w, s); return { ok: v > 0, munten: v }; }
    if (k === 'jol') return { ok: haalBoot(w, s) };
    if (k === 'volg') { var dv = doel(w, s, id); return { ok: !!dv, pagina: 'volg', boot: dv.boot }; }   // 678/240: de pagina laat de camera meevaren
    if (k === 'schut') { var mz = schut(w, s); return { ok: mz > 0, munten: mz }; }
    if (k === 'lading') { var ml = haalLading(w, s); return { ok: ml > 0, munten: ml }; }
    if (k === 'feest') { var mf = feestHaal(w, s); return { ok: mf > 0, munten: mf }; }
    if (k === 'dag') { var md = dagHaal(w, s); return { ok: md > 0, munten: md }; }
    if (k.indexOf('reis-') === 0) return { ok: stuurSchip(w, s, k.slice(5)) };
    if (k === 'werf' || k === 'reclame' || k === 'seizoen') return { ok: true, pagina: k };
    if (k === 'methode') { var pm = werkplek(w, s, id); return { ok: true, pagina: 'methode', boot: pm.boot }; }
    if (k === 'kijk') { var pk = werkplek(w, s, id); return pk && pk.soort === 'keten' && pk.wagen && wagenPositie(w, s, pk.keten) ? { ok: true, pagina: 'kijk', keten: pk.keten } : { ok: false }; }   // 678/212
    if (k === 'tuig') return { ok: true, pagina: 'tuig' };   // 678/244
    if (k === 'weg') { var dw = doel(w, s, id); return { ok: true, pagina: 'weg', x: dw.x, y: dw.y }; }
    return { ok: false };
  }
  function vlootPerS(w, s) { return kaalPerS(s) * (1 - Math.min(0.5, 0.25 * openBressen(s))); }
  // de prijzen: null = niet (meer) te koop
  function prijsWal(s, wat) {
    if (wat === 'hengel') { var p = WAL.hengelPrijzen[s.wal.hengels - 1]; return p === undefined ? null : p; }
    if (wat === 'visser') { if (s.wal.vissers >= s.wal.hengels - 1) return null; var q = WAL.visserPrijzen[s.wal.vissers]; return q === undefined ? null : q; }
    return null;
  }
  function prijsBoot(s, soort) { return !BOOT[soort] || s.boten.length >= BOOT_MAX ? null : Math.round(BOOT[soort].prijs * Math.pow(1.25, s.boten.length)); }
  function prijsBootDeel(s, i, wat) {
    var b = s.boten[i]; if (!b) return null; var d = BOOT[b.soort];
    if (wat === 'hengel') return b.hengels >= d.plekken ? null : Math.round(50 * b.hengels * d.factor);
    if (wat === 'personeel') return b.personeel >= d.plekken ? null : Math.round(70 * b.personeel * d.factor);
    return null;
  }
  function betaal(w, s, p) { if (p === null || s.munten < p) return false; s.munten -= p; return true; }
  function koopWal(w, s, wat) { if (!betaal(w, s, prijsWal(s, wat))) return false; if (wat === 'hengel') s.wal.hengels++; else s.wal.vissers++; controleer(w, s); return true; }
  // een nieuwe boot komt met een hengel en een schipper: hij vist meteen
  function koopBoot(w, s, soort) { if (!betaal(w, s, prijsBoot(s, soort))) return false; s.boten.push({ soort: soort, hengels: 1, personeel: 1 }); controleer(w, s); return true; }
  function koopBootDeel(w, s, i, wat) { if (!betaal(w, s, prijsBootDeel(s, i, wat))) return false; if (wat === 'hengel') s.boten[i].hengels++; else s.boten[i].personeel++; controleer(w, s); return true; }
  function prijs(w, s, k) {
    if (!WERF[k]) return null;
    var p = WERF[k].prijzen[s.niveau[k]];
    return p === undefined ? null : p;
  }

  // ---- bewegen ----
  var STRAAL = 0.28;
  function vrij(w, s, x, y) {
    var r = s.speler.inBoot ? 0.34 : STRAAL, f = s.speler.inBoot ? kanVaren : kanLopen;
    return f(w, x - r, y - r) && f(w, x + r, y - r) && f(w, x - r, y + r) && f(w, x + r, y + r);
  }
  // dx, dy: richting (hoeft niet genormaliseerd), dt in seconden. Botsen gaat per as, zo glij je langs een muur.
  function beweeg(w, s, dx, dy, dt) {
    var l = Math.sqrt(dx * dx + dy * dy);
    if (l < 0.01 || !(dt > 0)) { s.speler.loopt = 0; return false; }
    if (l > 1) { dx /= l; dy /= l; }
    dt = Math.min(dt, 0.25);
    var v = snelheid(w, s) * dt, p = s.speler, bewogen = false;
    var nx = p.x + dx * v; if (vrij(w, s, nx, p.y)) { p.x = nx; bewogen = true; }
    var ny = p.y + dy * v; if (vrij(w, s, p.x, ny)) { p.y = ny; bewogen = true; }
    p.richting = Math.atan2(dy, dx); p.loopt = bewogen ? Math.min(1, l) : 0;
    if (p.inBoot) { s.boot.x = p.x; s.boot.y = p.y; s.boot.richting = p.richting; }
    ontdek(w, s, p.x, p.y, p.inBoot ? 8 : 6.5);
    return bewogen;
  }

  // ---- wat kun je hier doen? (de grote knop) ----
  function afstand2(a, x, y) { var dx = a.x + 0.5 - x, dy = a.y + 0.5 - y; return Math.sqrt(dx * dx + dy * dy); }
  function watHier(w, s) {
    var p = s.speler, i, d;
    if (p.inBoot) {
      var beste = null, bd = 2.4;
      w.plekken.forEach(function (pl, n) { var dd = afstand2(pl, p.x, p.y); if (dd < bd) { bd = dd; beste = n; } });
      if (beste !== null) {
        if (inRuim(s) >= ruimMax(w, s)) return { soort: 'vol', label: 'Ruim vol', uit: true, tekst: 'Je ruim is vol. Verkoop je vis bij de afslag.' };
        if (s.voorraad[beste] < 1) return { soort: 'leeg', label: 'Even wachten', uit: true, tekst: 'Hier is de vis even op. Hij komt vanzelf terug.' };
        return { soort: 'vis', label: 'Gooi net uit', plek: beste };
      }
      var wal = aanWal(w, s);
      if (wal) return { soort: 'uitstappen', label: 'Aan wal', x: wal.x, y: wal.y };
      return null;
    }
    for (i = 0; i < w.kisten.length; i++) { var k = w.kisten[i]; if (!s.kisten[k.id] && afstand2(k, p.x, p.y) < 1.5) return { soort: 'kist', label: k.ring ? 'Open de kist' : 'Open de kist', kist: k.id }; }
    for (i = 0; i < w.bressen.length; i++) { var b = w.bressen[i]; if (s.bressen[b.id] && afstand2(b, p.x, p.y) < 1.7) return { soort: 'bres', label: 'Herstel de dijk', bres: b.id }; }
    // 678/191: sta je bij een vakje, dan zet de gele knop er een arbeider in (of maakt hem sneller)
    var wp = werkplekken(w, s), wb = null, wd = 1.05;
    for (i = 0; i < wp.length; i++) { if (wp[i].prijs === null && wp[i].beter === null) continue; var ad = afstand2(wp[i], p.x, p.y); if (ad < wd) { wd = ad; wb = wp[i]; } }
    if (wb && wb.prijs !== null && s.munten < wb.prijs) { var zw = zelfPlek(w, s, wb.id); if (zw && zw.bron && zelfRust(s, wb.id) <= 0) return { soort: 'zelf', label: 'Doe het zelf', plek: wb.id }; }   // 678/243
    if (wb && wb.prijs !== null) return { soort: 'werkplek', label: plaatsWoord(wb.soort, wb) + ' · ' + wb.prijs, plek: wb.id, uit: s.munten < wb.prijs, tekst: 'Nog ' + (wb.prijs - Math.floor(s.munten)) + ' munten sparen.' };
    if (wb) return { soort: 'werkbeter', label: 'Sneller · ' + wb.beter, plek: wb.id, uit: s.munten < wb.beter, tekst: 'Nog ' + (wb.beter - Math.floor(s.munten)) + ' munten sparen.' };
    for (i = 0; i < w.pois.length; i++) { var q = w.pois[i]; if (afstand2(q, p.x, p.y) < 1.6) return { soort: 'poi', label: POI_LABEL[q.id] || q.naam, poi: q.id }; }
    d = Math.sqrt((s.boot.x - p.x) * (s.boot.x - p.x) + (s.boot.y - p.y) * (s.boot.y - p.y));
    if (d < 1.9) return { soort: 'instappen', label: 'Stap in' };
    var hw = hengelWater(w, s);
    if (hw) {
      if (inRuim(s) >= ruimMax(w, s)) return { soort: 'vol', label: 'Emmer vol', uit: true, tekst: 'Vol. Verkoop je vis.' };
      return { soort: 'hengel', label: 'Gooi hengel uit', x: hw.x, y: hw.y };
    }
    return null;
  }
  // sta je aan het water, dan kun je je hengel uitgooien: het dichtste water binnen bereik
  function isWaterTegel(w, x, y) { if (x < 0 || y < 0 || x >= B || y >= H) return false; var t = w.tegels[y * B + x]; return t === T.DIEP || t === T.ONDIEP; }
  function hengelWater(w, s) {
    var p = s.speler; if (p.inBoot) return null;
    var best = null, bd = 9, px = Math.floor(p.x), py = Math.floor(p.y);
    for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
      if (!isWaterTegel(w, px + dx, py + dy)) continue;
      var x = px + dx + 0.5, y = py + dy + 0.5, d = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y);
      if (d < bd && d < 3.3) { bd = d; best = { x: x, y: y }; }
    }
    return best;
  }
  // gooi uit: het antwoord zegt hoe lang het duurt tot je beet hebt (vast uit het nummer van de worp; de kern kent geen klok en geen toeval)
  function werp(w, s) {
    var a = watHier(w, s); if (!a || a.soort !== 'hengel') return null;
    s.tellers.worpen++;
    return { wacht: (1.2 + hash(s.tellers.worpen, 7, 3) * 2.2) / tuigF(s, 'dobber') / Math.sqrt(tuigF(s, 'aas')), x: a.x, y: a.y };   // 678/244: dobber en aas: sneller beet
  }
  // haal op: een vis aan de haak. Welke, hangt af van de worp.
  function haalOp(w, s) {
    var a = watHier(w, s); if (!a || a.soort !== 'hengel') return null;
    // 678/244: beter aas trekt zeldzamere vis; met een zetlijn of een net haal je er meer tegelijk op (zolang je ruim het houdt)
    var h = Math.min(0.999, hash(s.tellers.worpen, 11, 5) + TUIG.aas.zeldzaam[Math.min(s.tuig.aas, TUIG.aas.zeldzaam.length - 1)]), soort = h < 0.55 ? 'spiering' : h < 0.85 ? 'baars' : h < 0.97 ? 'snoekbaars' : 'paling';
    var n = Math.max(1, Math.min(1 + (s.tuig.tuig >= 3 ? 1 : 0) + (s.tuig.tuig >= 5 ? 1 : 0), ruimMax(w, s) - inRuim(s)));
    var sterVoor = boekSterren(s.boek[soort]);
    s.ruim[soort] += n; s.tellers.gevangen += n; s.boek[soort] += n;
    if (boekSterren(s.boek[soort]) > sterVoor) meld(s, '📖 ' + VIS[soort].naam + ': ster ' + boekSterren(s.boek[soort]) + '!', 'opdracht');   // 678/245
    var ring = sageVangst(w, s);
    controleer(w, s); return { soort: soort, n: n, ring: ring };
  }
  // de plekken aan de kade waar je (en je vissers) staan te vissen: kade met water ernaast, dicht bij het begin
  function steigers(w) {
    if (w.steigers) return w.steigers;
    var lijst = [], sx = Math.floor(w.start.x), sy = Math.floor(w.start.y);
    for (var y = sy - 12; y <= sy + 12; y++) for (var x = sx - 12; x <= sx + 12; x++) {
      if (!kanLopen(w, x, y) || tegel(w, x + 0.5, y + 0.5) !== T.KADE) continue;
      var d = [[0, -1], [0, 1], [-1, 0], [1, 0]].filter(function (q) { return isWaterTegel(w, x + q[0], y + q[1]); })[0];
      // niet pal naast de ligplaats van je jol: daar zegt de knop 'Stap in'
      if (d && Math.abs(x + 0.5 - w.bootStart.x) + Math.abs(y + 0.5 - w.bootStart.y) >= 3) lijst.push({ x: x, y: y, wx: x + d[0], wy: y + d[1], a: Math.abs(x - sx) + Math.abs(y - sy) });
    }
    lijst.sort(function (a, b) { return a.a - b.a || a.y - b.y || a.x - b.x; });
    var uit = [];
    lijst.forEach(function (q) { if (uit.length < WAL.hengelMax && uit.every(function (u) { return Math.abs(u.x - q.x) + Math.abs(u.y - q.y) >= 2; })) uit.push(q); });
    if (!uit.length) uit.push({ x: sx, y: sy, wx: sx, wy: sy - 1, a: 0 });
    w.steigers = uit; return uit;
  }
  var POI_LABEL = { havenmeester: 'Havenmeester', afslag: 'Verkoop vis', werf: 'Werf', beeld: 'Bekijk', vuurtoren: 'Klim op', molen: 'Molenaar', eiland: 'Baken' };
  function aanWal(w, s) {
    var p = s.speler, best = null, bd = 9;
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      var tx = Math.floor(p.x + dx * 0.9), ty = Math.floor(p.y + dy * 0.9);
      if (!kanLopen(w, tx, ty)) continue;
      var x = tx + 0.5, y = ty + 0.5, d = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y);
      if (d < bd && d < 2.3) { bd = d; best = { x: x, y: y }; }
    }
    return best;
  }

  // ---- de handelingen ----
  function instappen(w, s) {
    var p = s.speler, d = Math.sqrt((s.boot.x - p.x) * (s.boot.x - p.x) + (s.boot.y - p.y) * (s.boot.y - p.y));
    if (p.inBoot || d >= 1.9) return false;
    p.inBoot = true; p.x = s.boot.x; p.y = s.boot.y; s.tellers.instappen++;
    controleer(w, s); return true;
  }
  function uitstappen(w, s) {
    var wal = s.speler.inBoot && aanWal(w, s);
    if (!wal) return false;
    s.boot.x = s.speler.x; s.boot.y = s.speler.y;
    s.speler.inBoot = false; s.speler.x = wal.x; s.speler.y = wal.y;
    controleer(w, s); return true;
  }
  function vissen(w, s) {
    var a = watHier(w, s); if (!a || a.soort !== 'vis') return 0;
    var pl = w.plekken[a.plek], n = Math.min(netGrootte(w, s), Math.floor(s.voorraad[a.plek]), ruimMax(w, s) - inRuim(s));
    if (n <= 0) return 0;
    s.voorraad[a.plek] -= n; s.ruim[pl.soort] += n; s.tellers.gevangen += n; s.tellers.net += n;
    sageVangst(w, s);
    controleer(w, s); return n;
  }
  function verkoop(w, s) {
    var n = inRuim(s), m = ruimWaarde(s);
    if (!n) return 0;
    VISSOORTEN.forEach(function (k) { s.ruim[k] = 0; });
    s.munten += m; s.tellers.verkocht += n; s.tellers.verdiend += m;
    controleer(w, s); return m;
  }
  function haalKas(w, s) {
    var rook = Math.floor(s.gerookt), m = Math.floor(s.kas + s.markt) + rook * WERK.roker.waarde; if (m <= 0) return 0;
    var gewoon = m - rook * WERK.roker.waarde, uitKas = Math.min(s.kas, gewoon); s.kas -= uitKas; s.markt = Math.max(0, s.markt - (gewoon - uitKas)); s.gerookt -= rook;
    s.munten += m; s.tellers.verdiend += m; controleer(w, s); return m;
  }
  function haalBoot(w, s) { if (s.speler.inBoot) return false; s.boot.x = w.bootStart.x; s.boot.y = w.bootStart.y; return true; }
  function koop(w, s, k) {
    if (!WERF[k]) return false;
    var p = prijs(w, s, k); if (p === null || s.munten < p) return false;
    s.munten -= p;
    s.niveau[k]++;
    controleer(w, s); return true;
  }
  function bezoek(w, s, id) {
    var q = poi(w, id); if (!q) return false;
    if (afstand2(q, s.speler.x, s.speler.y) >= 1.6 || s.speler.inBoot) return false;
    var eerst = !s.bezocht[id]; s.bezocht[id] = true;
    sageBezoek(w, s, id);
    if (id === 'vuurtoren' && eerst) ontdek(w, s, q.x + 0.5, q.y + 0.5, 32);
    if (id === 'molen' && eerst) w.kisten.forEach(function (k) { if (!k.ring) ontdek(w, s, k.x + 0.5, k.y + 0.5, 2.5); });
    controleer(w, s); return eerst;
  }
  // 678/207: een kist is MAKKELIJKER dan het level van Havenschat waar hij uit komt (een goede puzzelaar kreeg hem niet open).
  // Lagere doelen, veel meer zetten, minder ijs, en de eerste kisten met een kleur minder. Elke poging een ander bord (ander zaad).
  // Gemeten met drie proefspelers (check_wereld): de eerste kisten haalt zelfs wie zomaar schuift.
  function kistPuzzel(level, k, poging) {
    var l = JSON.parse(JSON.stringify(level)), ring = !!(k && k.ring), n = ring ? 19 : Math.max(0, (k && k.level) | 0);
    var t = Math.min(1, n / 18), d = ring ? 0.4 : 0.2 + 0.2 * t, ijsElke = ring ? 2 : 4, i = 0;
    Object.keys(l.doelen || {}).forEach(function (s) { if (s !== 'ijs') l.doelen[s] = Math.max(3, Math.round(l.doelen[s] * d)); });
    if (l.ijs) {   // minder ijs, een laag, en liefst niet op de rand (daar komt een rij het moeilijkst)
      var H = l.ijs.length, Bq = l.hoogte && l.ijs[0] ? l.ijs[0].length : 0, binnen = 0;
      var rand = function (x, y) { return x === 0 || y === 0 || x === Bq - 1 || y === H - 1; };
      l.ijs.forEach(function (r, y) { r.forEach(function (v, x) { if (v > 0 && !rand(x, y)) binnen++; }); });
      l.ijs = l.ijs.map(function (r, y) { return r.map(function (v, x) { return v > 0 && (!binnen || !rand(x, y)) ? ((i++ % ijsElke) === 0 ? 1 : 0) : 0; }); });
    }
    l.zetten = Math.round(l.zetten * (ring ? 2 : 2.5 - 0.5 * t)) + (n < 5 ? 15 : 10) + (l.ijs ? 20 : 0);
    l.zetten = Math.max(l.zetten, l.ijs ? (n >= 12 ? 70 : 55) : 35);
    if (n < 5) l.soorten = Math.min(l.soorten || 5, 4);
    if (Array.isArray(l.sterren)) l.sterren = l.sterren.map(function (g) { return Math.round(g * d); });
    l.zaad = ((l.zaad | 0) + (Math.max(0, poging | 0)) * 7919) | 0;
    return l;
  }
  function kistBeloning(k, sterren) { return Math.round((40 + 20 * k.level) * (0.75 + 0.25 * Math.max(1, Math.min(3, sterren)))); }
  // De pagina speelt de puzzel; is hij gehaald, dan gaat de kist open. Een kist gaat maar een keer open.
  function kistOpen(w, s, id, sterren) {
    var k = kist(w, id); if (!k || s.kisten[id]) return 0;
    if (afstand2(k, s.speler.x, s.speler.y) >= 1.5 || s.speler.inBoot) return 0;
    var st = Math.max(1, Math.min(3, Math.floor(sterren) || 1)), m = kistBeloning(k, st);
    s.kisten[id] = st; s.munten += m; s.tellers.verdiend += m;
    if (!k.ring && geefHeld(w, s, id)) meld(s, 'Arbeider gevonden!', 'held');
    controleer(w, s); return m;
  }
  // 678/304: DE SPELLETJES (sudoku, doolhof, trek de juiste stok). De puzzels zelf staan in spelletjes.js; hier alleen de stand
  // en de beloning. Elk level betaalt EEN keer en alleen op volgorde: het level waar je bent (s.spellen[soort]). Een verkeerde
  // stok of een fout vakje kost nooit iets: je probeert hetzelfde level gewoon opnieuw.
  // DE BOUWTEKENING (eigenaar, 9 dec: "maak die puzzels een optie om het volgende huis te bouwen, voor de mensen die puzzels haten"):
  // een gehaalde puzzel geeft een tekening (📜), en met een tekening bouw je het volgende gebouw zonder munten. Wie niet puzzelt,
  // betaalt gewoon -- puzzelen is een tweede weg, nooit de enige.
  var SPEL_SOORTEN = ['sudoku', 'doolhof', 'stok'], TEKENING_MAX = 99;
  var SPEL_BASIS = { sudoku: 45, doolhof: 35, stok: 40 };
  function spelBeloning(s, soort, nr) { return Math.round(Math.min(900, SPEL_BASIS[soort] + 15 * Math.max(0, nr | 0)) * factor(s, true)); }
  function spelGehaald(s, soort, nr) {
    if (SPEL_SOORTEN.indexOf(soort) < 0 || nr !== s.spellen[soort]) return 0;
    var m = spelBeloning(s, soort, nr);
    s.spellen[soort]++; s.munten += m; s.tellers.verdiend += m; s.tekeningen = Math.min(TEKENING_MAX, s.tekeningen + 1);
    return m;
  }
  function herstel(w, s, id) {
    var b = null; w.bressen.forEach(function (x) { if (x.id === id) b = x; });
    if (!b || !s.bressen[id] || s.speler.inBoot || afstand2(b, s.speler.x, s.speler.y) >= 1.7) return false;
    delete s.bressen[id]; s.tellers.hersteld++; s.munten += 15; s.tellers.verdiend += 15;
    controleer(w, s); return true;
  }

  // ---- opdrachten nalopen ----
  // 678/315 (meting op de Chromebook: een stand met 577.000 munten kreeg "Ga naar de havenmeester"): wie al veel verdiend heeft
  // (Auto bouwde door terwijl de speler de eerste opdrachten nooit deed) begint niet met het doel van een nieuwe speler. De
  // leeropdrachten worden dan stil overgeslagen, zonder beloning.
  var LEER_OPDRACHTEN = ['havenmeester', 'hengel', 'afslag', 'visser', 'drager', 'verkoper', 'jol', 'vangst', 'boot', 'bemanning'], GEVORDERD_VANAF = 50000;
  function controleer(w, s) {
    while (s.opdracht < OPDRACHTEN.length && s.tellers.verdiend >= GEVORDERD_VANAF && LEER_OPDRACHTEN.indexOf(OPDRACHTEN[s.opdracht].id) >= 0 && !OPDRACHTEN[s.opdracht].klaar(s, w)) s.opdracht++;
    while (s.opdracht < OPDRACHTEN.length && OPDRACHTEN[s.opdracht].klaar(s, w)) {
      var o = OPDRACHTEN[s.opdracht];
      s.munten += o.beloning; s.tellers.verdiend += o.beloning;
      meld(s, 'Gelukt: ' + o.titel + (o.beloning ? ' (+' + o.beloning + ')' : ''), 'opdracht');
      s.opdracht++;
      if (s.opdracht < OPDRACHTEN.length) meld(s, 'Nieuw: ' + OPDRACHTEN[s.opdracht].titel, 'nieuw');
      else meld(s, 'Alle opdrachten gedaan. De wereld blijft van jou.', 'opdracht');
    }
    // de stormen beginnen pas als je aan de dijk toe bent
    var dijkNr = indexVan('dijk');
    if (s.opdracht >= dijkNr && s.volgendeStorm === null && s.stormTot === null) s.volgendeStorm = s.tijd + 20;
  }
  // 678/235: meer bekers in een stap (na een lange tijd weg, of een grote verkoop) = EEN melding en EEN geluid, niet een stapel
  function bekersNa(s) {
    var nieuw = [];
    for (var i = 0; i < BEKERS.length; i++) { var b = BEKERS[i]; if (s.bekers.indexOf(b.id) < 0 && b.klaar(s)) { s.bekers.push(b.id); nieuw.push(b); } }
    if (nieuw.length === 1) meld(s, nieuw[0].ik + ' ' + nieuw[0].label, 'beker');
    else if (nieuw.length > 1) meld(s, '🏆 ' + nieuw.length + ' bekers', 'beker');
  }
  function bekers(s) { return BEKERS.map(function (b) { return { id: b.id, ik: b.ik, label: b.label, gehaald: s.bekers.indexOf(b.id) >= 0 }; }); }
  function indexVan(id) { for (var i = 0; i < OPDRACHTEN.length; i++) if (OPDRACHTEN[i].id === id) return i; return -1; }
  function opdracht(s) { return OPDRACHTEN[s.opdracht] || null; }
  function opdrachtPlek(w, s) { var o = opdracht(s); return o ? o.plek(w, s) : null; }

  // ---- de tijd loopt ----
  function stap(w, s, dt) {
    if (!(dt > 0)) return;
    dt = Math.min(dt, 5);
    s.tijd += dt;
    bekersNa(s);
    for (var i = 0; i < w.plekken.length; i++) if (s.voorraad[i] < PLEK_MAX) s.voorraad[i] = Math.min(PLEK_MAX, s.voorraad[i] + dt / PLEK_HERSTEL_S);
    var mv = s.munten; keten(w, s, dt, factor(s, true)); bouwTik(w, s, dt); managers(w, s, dt); autoTik(w, s, dt); handelTijd(s, dt); if (s.munten !== mv) controleer(w, s);
    if (s.stormTot === null && s.volgendeStorm !== null && s.tijd >= s.volgendeStorm) {
      s.stormTot = s.tijd + STORM_DUUR; s.volgendeStorm = null; meld(s, 'Er steekt een storm op!', 'storm');
    } else if (s.stormTot !== null && s.tijd >= s.stormTot) {
      s.stormTot = null; s.stormen++; s.volgendeStorm = s.tijd + STORM_TUSSEN;
      // twee plekken in de dijk bezwijken, vast gekozen uit het stormnummer
      var heel = w.bressen.filter(function (b) { return !s.bressen[b.id]; }).sort(function (a, b) { return hash(s.stormen, a.x, a.y) - hash(s.stormen, b.x, b.y); });
      heel.slice(0, 2).forEach(function (b) { s.bressen[b.id] = s.stormen; });
      if (heel.length) meld(s, 'De storm is voorbij. De dijk lekt: herstel hem.', 'storm');
    }
  }
  function storm(s) {
    if (s.stormTot === null) return 0;
    var over = s.stormTot - s.tijd, sinds = STORM_DUUR - over;
    return Math.max(0, Math.min(1, sinds / 6, over / 6));
  }
  // Wie weg was: de vloot heeft doorgevist (in het koelhuis, tot het vol is), de vis komt terug. Geen storm terwijl je weg bent.
  function wegGeweest(w, s, sec) {
    sec = Math.max(0, Math.min(WEG_MAX_S, +sec || 0));
    var voor = s.kas + s.markt + s.gerookt * WERK.roker.waarde, mv = s.munten, over = sec, f = factor(s, false);   // geen dubbel uur terwijl je weg bent
    var tot = s.helden.tot; s.helden.tot = {};   // 678/201: geen arbeider-bonus terwijl je weg bent, maar zijn tijd loopt wel af
    while (over > 0) { var st = Math.min(30, over); keten(w, s, st, f); over -= st; }   // de hele keten werkt door: vangen, brengen, verkopen
    HELDEN.forEach(function (h) { s.helden.tot[h.id] = (tot[h.id] || 0) - s.tijd > sec ? tot[h.id] - sec : 0; });
    if (s.munten !== mv) controleer(w, s);
    for (var i = 0; i < s.voorraad.length; i++) s.voorraad[i] = Math.min(PLEK_MAX, s.voorraad[i] + sec / PLEK_HERSTEL_S);
    handelTijd(s, sec);   // 678/199: het handelsschip vaart door
    var kas = Math.floor(s.kas + s.markt + s.gerookt * WERK.roker.waarde) - Math.floor(voor), munten = s.munten - mv;
    s.wegBonus = Math.max(0, munten) + Math.max(0, kas);   // 678/198: wat je met een filmpje kunt verdubbelen (alleen deze terugkomst)
    return { seconden: sec, kas: kas, munten: munten, bonus: s.wegBonus };
  }
  // Waar een kotter nu is (alleen voor het oog): heen naar zijn plek, even vissen, en terug. t = de speeltijd.
  // Waar boot n is (alleen voor het oog). 678/205 (eigenaar: "dat ze echt in de haven komen met vis aan boord"): de boot ligt aan
  // zijn eigen ligplaats in de haven, vaart door de havenmond naar zijn visplek, vist (het ruim loopt vol), vaart terug en lost aan
  // de kade. Een boot zonder bemanning blijft liggen. t = de speeltijd. lading = 0..1 (hoe vol het ruim zichtbaar is).
  var VAART = { periode: 150, lossen: 0.08, uit: 0.32, vissen: 0.62, terug: 0.9 };
  // Elke boot een eigen ligplaats: het dichtste water bij zijn vakje dat nog niet door een eerdere boot bezet is (een kopie per wereld).
  function ligplaats(w, n) {
    if (!w._lig) {
      var v = werkplekkenVast(w), bezet = {}, lig = [];
      Object.defineProperty(w, '_lig', { value: lig, enumerable: false });
      for (var i = 0; i < BOOT_MAX; i++) {
        var q = v.boten[i] || v.boten[i % Math.max(1, v.boten.length)] || { x: Math.floor(w.havenMond.x), y: Math.floor(w.havenMond.y) };
        var beste = null, bd = 1e9;
        for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
          var x = q.x + dx, y = q.y + dy; if (!isWaterTegel(w, x, y) || bezet[x + ',' + y]) continue;
          var d = dx * dx + dy * dy; if (d < bd) { bd = d; beste = { x: x + 0.5, y: y + 0.5 }; }
        }
        if (beste) bezet[(beste.x - 0.5) + ',' + (beste.y - 0.5)] = 1;
        lig.push(beste || { x: w.havenMond.x, y: w.havenMond.y });
      }
    }
    return w._lig[n % BOOT_MAX];
  }
  function kotterPositie(w, s, n, t) {
    var doel = w.kotterPlekken[n % w.kotterPlekken.length], a = w.havenMond, l = ligplaats(w, n);
    var bx = doel.x + 0.5 + Math.cos(n * 2.1) * 1.2, by = doel.y + 0.5 + Math.sin(n * 2.1) * 1.2;
    function lijn(p, q, g) { return { x: p.x + (q.x - p.x) * g, y: p.y + (q.y - p.y) * g, r: Math.atan2(q.y - p.y, q.x - p.x) }; }
    function langs(g, heen) {   // ligplaats -> havenmond -> visplek (heen), of andersom
      var d1 = Math.hypot(a.x - l.x, a.y - l.y), d2 = Math.hypot(bx - a.x, by - a.y), k = d1 / Math.max(0.01, d1 + d2), z;
      if (heen) z = g < k ? lijn(l, a, g / k) : lijn(a, { x: bx, y: by }, (g - k) / (1 - k));
      else z = g < 1 - k ? lijn({ x: bx, y: by }, a, g / (1 - k)) : lijn(a, l, (g - (1 - k)) / k);
      return z;
    }
    var b = s.boten[n];
    if (!b || bemand(b) < 1) return { x: l.x, y: l.y, richting: Math.PI, vist: false, fase: 'haven', lading: 0 };
    var f = ((t + n * 37) % VAART.periode) / VAART.periode, z, fase, lading;
    if (f < VAART.lossen) { z = { x: l.x, y: l.y, r: Math.PI }; fase = 'lossen'; lading = 1 - f / VAART.lossen; }
    else if (f < VAART.uit) { z = langs((f - VAART.lossen) / (VAART.uit - VAART.lossen), true); fase = 'uit'; lading = 0; }
    else if (f < VAART.vissen) { var h = (f - VAART.uit) / (VAART.vissen - VAART.uit); var hh = h * Math.PI * 2; z = { x: bx + Math.cos(hh) * 1.1, y: by + Math.sin(hh) * 1.1, r: hh + Math.PI / 2 }; fase = 'vist'; lading = h; }
    else if (f < VAART.terug) { z = langs((f - VAART.vissen) / (VAART.terug - VAART.vissen), false); fase = 'terug'; lading = 1; }
    else { z = { x: l.x, y: l.y, r: Math.PI }; fase = 'binnen'; lading = 1; }
    return { x: z.x, y: z.y, richting: z.r, vist: fase === 'vist', fase: fase, lading: lading };
  }


  // ---- bewaren ----
  function hexVan(g) {
    var uit = '', b = 0;
    for (var i = 0; i < g.length; i += 4) { b = (g[i] ? 8 : 0) | (g[i + 1] ? 4 : 0) | (g[i + 2] ? 2 : 0) | (g[i + 3] ? 1 : 0); uit += b.toString(16); }
    return uit;
  }
  function uitHex(t, g) {
    if (typeof t !== 'string') return;
    for (var i = 0; i < t.length && i * 4 < g.length; i++) { var b = parseInt(t[i], 16) || 0; g[i * 4] = b >> 3 & 1; g[i * 4 + 1] = b >> 2 & 1; g[i * 4 + 2] = b >> 1 & 1; g[i * 4 + 3] = b & 1; }
  }
  function bewaarbaar(w, s) {
    return { versie: 1, tijd: s.tijd, speler: { x: s.speler.x, y: s.speler.y, inBoot: s.speler.inBoot }, boot: { x: s.boot.x, y: s.boot.y },
      munten: s.munten, ruim: s.ruim, niveau: s.niveau, wal: s.wal, boten: s.boten, kas: s.kas, werk: s.werk, markt: s.markt, rest: s.rest, werkKlok: s.werkKlok, leider: { uit: s.leider.uit, n: s.leider.n }, reclame: s.reclame, kisten: s.kisten, spellen: s.spellen, tekeningen: s.tekeningen, bressen: s.bressen, bouw: s.bouw.map(function (b) { return { soort: b.soort, x: b.x, y: b.y, pot: b.pot }; }), bekers: s.bekers,
      gerookt: s.gerookt, dubbelTot: s.dubbelTot, sage: s.sage, handel: s.handel, dag: s.dag, feestGehaald: s.feestGehaald, seizoen: s.seizoen, kraam: s.kraam, sluis: s.sluis, helden: s.helden, ketens: s.ketens, bedrijven: s.bedrijven, havens: s.havens, auto: { aan: s.auto.aan, n: s.auto.n, tot: s.auto.tot || 0 }, stad: s.stad, zelf: s.zelf.n, tuig: s.tuig, boek: s.boek, vangst: s.vangst,
      opdracht: s.opdracht, opdrachtId: OPDRACHTEN[s.opdracht] ? OPDRACHTEN[s.opdracht].id : 'klaar', bezocht: s.bezocht, tellers: s.tellers, voorraad: s.voorraad, stormen: s.stormen,
      volgendeStorm: s.volgendeStorm, stormTot: s.stormTot, gezien: hexVan(s.gezien), einde: s.einde };
  }
  function getal(v, min, max, std) { return typeof v === 'number' && isFinite(v) ? Math.max(min, Math.min(max, v)) : std; }
  // Alles wat binnenkomt wordt nagekeken; wat niet klopt valt terug op de beginstand.
  function laad(w, o) {
    w = w || wereld();
    var s = nieuw(w);
    if (!o || typeof o !== 'object' || o.versie !== 1) return s;
    s.tijd = getal(o.tijd, 0, 1e9, 0);
    s.munten = Math.floor(getal(o.munten, 0, 1e12, 0)); s.kas = getal(o.kas, 0, 1e9, 0);
    if (Array.isArray(o.bouw)) {   // 678/278: elk gebouw gaat opnieuw door dezelfde regels als bij het bouwen; wat niet klopt valt weg
      var sp = s.speler; s.speler = { x: -9, y: -9 };
      o.bouw.slice(0, 120).forEach(function (b) { if (!b || !BOUW[b.soort] || typeof b.x !== 'number' || typeof b.y !== 'number' || b.x !== Math.floor(b.x) || b.y !== Math.floor(b.y)) return;
        if (bouwReden(w, s, b.soort, b.x, b.y)) return; var z = zoneVan(w, b.x, b.y);
        s.bouw.push({ soort: b.soort, x: b.x, y: b.y, z: z, pot: 0 }); var h = huurVan(s, s.bouw.length - 1); s.bouw[s.bouw.length - 1].pot = getal(b.pot, 0, h * POT_S, 0); });
      s.speler = sp; bezetZet(w, s);
    }
    if (o.wal && typeof o.wal === 'object') { s.wal.hengels = Math.floor(getal(o.wal.hengels, 1, WAL.hengelMax, 1)); s.wal.vissers = Math.floor(getal(o.wal.vissers, 0, s.wal.hengels - 1, 0)); }
    if (Array.isArray(o.boten)) o.boten.slice(0, BOOT_MAX).forEach(function (b) {
      if (!b || !BOOT[b.soort]) return; var pl = BOOT[b.soort].plekken;
      var nb = { soort: b.soort, hengels: Math.floor(getal(b.hengels, 1, pl, 1)), personeel: Math.floor(getal(b.personeel, 1, pl, 1)) };
      if (Array.isArray(b.netten)) { var nt = b.netten.filter(function (m, k, a) { return METHODEN[m] && m !== 'hengel' && pl >= METHODEN[m].minPlekken && a.indexOf(m) === k; }); if (nt.length) nb.netten = nt; }
      if (b.methode && (nb.netten || []).indexOf(b.methode) >= 0) nb.methode = b.methode;   // 678/205: alleen een vismanier die de boot heeft
      s.boten.push(nb);
    });
    // een stand van voor het bedrijf: elke kotter van toen is nu een kotter met drie hengels en drie man (ongeveer dezelfde opbrengst)
    else if (typeof o.kotters === 'number') for (var kn = 0; kn < Math.floor(getal(o.kotters, 0, BOOT_MAX, 0)); kn++) s.boten.push({ soort: 'kotter', hengels: 3, personeel: 3 });
    if (o.niveau && typeof o.niveau === 'object') Object.keys(s.niveau).forEach(function (k) { s.niveau[k] = Math.floor(getal(o.niveau[k], 0, WERF[k].prijzen.length, 0)); });
    if (o.ruim && typeof o.ruim === 'object') VISSOORTEN.forEach(function (k) { s.ruim[k] = Math.floor(getal(o.ruim[k], 0, 1e6, 0)); });
    var over = inRuim(s) - ruimMax(w, s); if (over > 0) VISSOORTEN.forEach(function (k) { var a = Math.min(over, s.ruim[k]); s.ruim[k] -= a; over -= a; });
    s.kas = Math.min(s.kas, kasMax(w, s));
    if (o.werk && typeof o.werk === 'object') { NIVEAU_WERK.forEach(function (k) { s.werk[k] = Math.floor(getal(o.werk[k], 0, WERK[k].perS.length, 0)); }); s.werk.timmerman = o.werk.timmerman ? 1 : 0; s.werk.sluis = o.werk.sluis ? 1 : 0; EXTRA_WERK.forEach(function (k) { s.werk[k] = o.werk[k] ? 1 : 0; }); }
    if (o.leider && typeof o.leider === 'object') { s.leider.uit = !!o.leider.uit; s.leider.n = Math.floor(getal(o.leider.n, 0, 1e9, 0)); }   // 678/241
    if (o.werkKlok && typeof o.werkKlok === 'object') { s.werkKlok.dijk = getal(o.werkKlok.dijk, 0, 1e6, 0); s.werkKlok.schat = getal(o.werkKlok.schat, 0, 1e6, 0); }
    if (o.reclame && typeof o.reclame === 'object') { s.reclame.n = Math.floor(getal(o.reclame.n, 0, 1e9, 0)); s.reclame.vanaf = getal(o.reclame.vanaf, 0, s.tijd + RECLAME.wachtS, 0); }
    s.markt = getal(o.markt, 0, kasMax(w, s), 0); s.rest = getal(o.rest, 0, 1, 0);
    s.gerookt = getal(o.gerookt, 0, kasMax(w, s), 0); s.dubbelTot = getal(o.dubbelTot, 0, s.tijd + DUBBEL_S, 0);
    if (o.kraam && typeof o.kraam === 'object') { s.kraam.toeristen = getal(o.kraam.toeristen, 0, PONT.max, 0); s.kraam.klok = getal(o.kraam.klok, 0, PONT.elkeS, 0); }
    if (o.sluis && typeof o.sluis === 'object') { s.sluis.wacht = getal(o.sluis.wacht, 0, SLUIS.max, 0); s.sluis.klok = getal(o.sluis.klok, 0, SLUIS.elkeS, 0); s.sluis.schut = getal(o.sluis.schut, 0, SLUIS.wachterS, 0); }
    if (o.handel && typeof o.handel === 'object') { s.handel.schip = o.handel.schip ? 1 : 0; s.handel.reis = s.handel.schip && HANDEL.reizen[o.handel.reis] ? o.handel.reis : null; s.handel.rest = s.handel.reis ? getal(o.handel.rest, 0, HANDEL.reizen[s.handel.reis].s, 0) : 0; }
    if (o.dag && typeof o.dag === 'object' && typeof o.dag.nr === 'number' && isFinite(o.dag.nr) && o.dag.nr >= 0) {
      s.dag.nr = Math.floor(o.dag.nr); s.dag.klaar = o.dag.klaar === true;
      DAGKLUSSEN.forEach(function (k) { s.dag.start[k.teller] = Math.floor(getal(o.dag.start && o.dag.start[k.teller], 0, 1e12, 0)); });
    }
    if (typeof o.feestGehaald === 'number' && isFinite(o.feestGehaald)) s.feestGehaald = Math.floor(o.feestGehaald);
    if (o.spellen && typeof o.spellen === 'object') SPEL_SOORTEN.forEach(function (k) { s.spellen[k] = Math.floor(getal(o.spellen[k], 0, 1e6, 0)); });   // 678/304
    s.tekeningen = Math.floor(getal(o.tekeningen, 0, TEKENING_MAX, 0));
    if (o.helden && typeof o.helden === 'object') HELDEN.forEach(function (h) { s.helden.kaart[h.id] = Math.floor(getal(o.helden.kaart && o.helden.kaart[h.id], 0, HELD_MAX, 0)); s.helden.tot[h.id] = getal(o.helden.tot && o.helden.tot[h.id], 0, s.tijd + HELD_S, 0); });
    if (o.auto && typeof o.auto === 'object') { s.auto.aan = o.auto.aan === true; s.auto.n = Math.floor(getal(o.auto.n, 0, 1e9, 0)); s.auto.tot = getal(o.auto.tot, 0, 1e12, 0); }   // 678/254
    if (o.havens && typeof o.havens === 'object') {   // 678/260: nagekeken, een haven alleen open als de vorige open is
      s.havens.sterren = Math.floor(getal(o.havens.sterren, 0, HAVEN.sterMax, 0));
      s.havens.klok = getal(o.havens.klok, 0, HAVEN.meesterElkeS, 0);
      HAVENS.forEach(function (h, k) { var x = o.havens[h.id], st = s.havens[h.id]; if (!x || typeof x !== 'object' || x.open !== true) return; if (k > 0 && !s.havens[HAVENS[k - 1].id].open) return;
        st.open = true; st.schepen = Math.floor(getal(x.schepen, 1, HAVEN.max, 1)); st.meester = x.meester === true; });
      if (!havensOpen(s)) s.havens.sterren = 0;
    }
    if (o.bedrijven && typeof o.bedrijven === 'object') BEDRIJVEN.forEach(function (b) {   // 678/253: nagekeken, de rollen op volgorde
      var k = o.bedrijven[b.id], st = s.bedrijven[b.id]; if (!k || typeof k !== 'object') return;
      for (var i = 0; i < b.rollen.length; i++) { var lv = Math.floor(getal(k.n && k.n[i], 0, KETEN_PERS.length, 0)); if (i > 0 && !st.n[i - 1]) lv = 0; st.n[i] = lv; st.stuks[i] = getal(k.stuks && k.stuks[i], 0, 1e12, 0); }
      st.vis = getal(k.vis, 0, 1e12, 0);
    });
    if (o.ketens && typeof o.ketens === 'object') KETENS.forEach(function (d) {   // 678/209: alles nagekeken, de stappen alleen op volgorde
      var k = o.ketens[d.id], st = s.ketens[d.id], n = d.stappen.length; if (!k || typeof k !== 'object') return;
      for (var i = 0; i <= n; i++) { var lv = Math.floor(getal(k.n && k.n[i], 0, KETEN_PERS.length, 0)); if (i > 0 && !st.n[i - 1]) lv = 0; st.n[i] = lv; }
      for (i = 0; i < n; i++) { st.b[i] = getal(k.b && k.b[i], 0, rijMax(d, i, st.n[i] || 1), 0); st.v[i] = getal(k.v && k.v[i], 0, 1, 1); }
      var kw = k.w || {};
      if (st.n[n] && ['thuis', 'laden', 'heen', 'lossen', 'terug'].indexOf(kw.fase) >= 0 && (kw.naar === null || bestemmingen(w)[kw.naar])) {
        st.w = { fase: kw.fase, t: getal(kw.t, 0, 1e4, 0), lading: Math.floor(getal(kw.lading, 0, d.wagen.cap[st.n[n] - 1], 0)), v: getal(kw.v, 0, 1, 1), naar: kw.naar || null, rit: getal(kw.rit, 0, 1e4, 0) };
        if (st.w.fase !== 'thuis' && !st.w.naar) st.w = nieuweKeten(d).w;
      }
      var kb = k.best;
      if (st.n[n] && kb && typeof kb === 'object' && klantDef(kb.klant) && klantDef(kb.klant).wil.indexOf(d.product) >= 0)
        st.best = { klant: kb.klant, n: Math.floor(getal(kb.n, 1, 1e5, 1)), geleverd: Math.floor(getal(kb.geleverd, 0, 1e5, 0)), tot: getal(kb.tot, 0, s.tijd + 1e4, s.tijd), nr: Math.floor(getal(kb.nr, 0, 1e9, 0)) };
      st.bestKlok = getal(k.bestKlok, 0, s.tijd + 1e4, 0); st.nr = Math.floor(getal(k.nr, 0, 1e9, 0));
      ['op', 'laat', 'dozen'].forEach(function (x) { st[x] = Math.floor(getal(k[x], 0, 1e12, 0)); });
    });
    if (o.stad && typeof o.stad === 'object') {
      s.stad.inwoners = getal(o.stad.inwoners, STAD.start, STAD.max, STAD.start); s.stad.tevreden = getal(o.stad.tevreden, 0, 1, 0);
      s.stad.niveau = 0; while (STAD.niveaus[s.stad.niveau + 1] && s.stad.inwoners >= STAD.niveaus[s.stad.niveau + 1].vanaf) s.stad.niveau++;
      Object.keys(s.stad.voorraad).forEach(function (p) { s.stad.voorraad[p] = getal(o.stad.voorraad && o.stad.voorraad[p], 0, STAD.voorraadMax, 0); });
    }
    if (o.zelf && typeof o.zelf === 'object') Object.keys(o.zelf).forEach(function (k) { if (/^[a-z0-9-]{1,30}$/.test(k)) s.zelf.n[k] = Math.floor(getal(o.zelf[k], 0, 1e9, 0)); });   // 678/243
    if (o.tuig && typeof o.tuig === 'object') { TUIG_VOLGORDE.forEach(function (k) { s.tuig[k] = Math.floor(getal(o.tuig[k], 0, TUIG[k].prijzen.length, 0)); }); s.tuig.vak = Math.floor(getal(o.tuig.vak, 0, 1e4, 0)); }   // 678/244
    if (o.boek && typeof o.boek === 'object') VISSOORTEN.forEach(function (k) { s.boek[k] = Math.floor(getal(o.boek[k], 0, 1e12, 0)); });   // 678/245
    if (o.vangst && typeof o.vangst === 'object') { s.vangst.wal = getal(o.vangst.wal, 0, 1e15, 0); s.vangst.eigen = getal(o.vangst.eigen, 0, 1e15, 0); if (Array.isArray(o.vangst.boten)) s.vangst.boten = o.vangst.boten.slice(0, s.boten.length).map(function (x) { return getal(x, 0, 1e15, 0); }); }   // 678/250
    if (o.sage && typeof o.sage === 'object') { s.sage.stap = Math.floor(getal(o.sage.stap, 0, SAGE.length, 0)); s.sage.vanaf = Math.floor(getal(o.sage.vanaf, 0, 1e12, 0)); }
    if (o.kisten && typeof o.kisten === 'object') w.kisten.forEach(function (k) { var v = o.kisten[k.id]; if (typeof v === 'number' && v >= 1) s.kisten[k.id] = Math.min(3, Math.floor(v)); });
    // 678/308: het einde. Een oude stand die de ring al terugbracht (toen bestond de eindkaart nog niet) krijgt het einde stil mee.
    s.einde = typeof o.einde === 'number' && isFinite(o.einde) ? getal(o.einde, 0, 1e12, 0) : sageKlaar(s) && s.kisten.ring ? s.tijd : null;
    if (o.bressen && typeof o.bressen === 'object') w.bressen.forEach(function (b) { var v = o.bressen[b.id]; if (typeof v === 'number') s.bressen[b.id] = v; });
    if (o.bezocht && typeof o.bezocht === 'object') w.pois.forEach(function (q) { if (o.bezocht[q.id] === true) s.bezocht[q.id] = true; });
    if (o.tellers && typeof o.tellers === 'object') Object.keys(s.tellers).forEach(function (k) { s.tellers[k] = Math.floor(getal(o.tellers[k], 0, 1e12, 0)); });
    if (o.seizoen && typeof o.seizoen === 'object') { s.seizoen.n = Math.floor(getal(o.seizoen.n, 0, 50, 0)); s.seizoen.start = Math.floor(getal(o.seizoen.start, 0, s.tellers.verdiend, 0)); }
    // 678/306: de opdracht reist mee als id (de lijst kreeg er stappen bij); een oude stand telde zijn nummer in de oude lijst
    var oid = typeof o.opdrachtId === 'string' ? o.opdrachtId : null, onr = Math.floor(getal(o.opdracht, 0, OPDRACHTEN_OUD.length, 0));
    if (oid !== 'klaar' && indexVan(oid) < 0) oid = onr >= OPDRACHTEN_OUD.length ? 'klaar' : OPDRACHTEN_OUD[onr];
    s.opdracht = oid === 'klaar' ? OPDRACHTEN.length : indexVan(oid);
    if (oid === 'alles' && s.kisten.ring && !sageKlaar(s)) s.opdracht = indexVan('terug');   // 678/308: het verhaal van de ring kwam ervoor; wie daar nog niet klaar mee was, krijgt het in de doelregel
    if (Array.isArray(o.voorraad)) s.voorraad = s.voorraad.map(function (v, i) { return getal(o.voorraad[i], 0, PLEK_MAX, v); });
    s.stormen = Math.floor(getal(o.stormen, 0, 1e6, 0));
    s.volgendeStorm = typeof o.volgendeStorm === 'number' && isFinite(o.volgendeStorm) ? o.volgendeStorm : null;
    s.stormTot = typeof o.stormTot === 'number' && isFinite(o.stormTot) ? o.stormTot : null;
    uitHex(o.gezien, s.gezien);
    // 678/232: een oude stand zonder bekers krijgt alles wat al gehaald is stil mee, anders klinken er bij het laden tien tegelijk
    if (Array.isArray(o.bekers)) o.bekers.forEach(function (id) { if (BEKERS.some(function (b) { return b.id === id; }) && s.bekers.indexOf(id) < 0) s.bekers.push(id); });
    else BEKERS.forEach(function (b) { if (b.klaar(s)) s.bekers.push(b.id); });
    if (o.boot && kanVaren(w, o.boot.x, o.boot.y)) { s.boot.x = o.boot.x; s.boot.y = o.boot.y; }
    if (o.speler) {
      var inBoot = o.speler.inBoot === true;
      if (inBoot && kanVaren(w, o.speler.x, o.speler.y)) { s.speler.inBoot = true; s.speler.x = o.speler.x; s.speler.y = o.speler.y; s.boot.x = o.speler.x; s.boot.y = o.speler.y; }
      else if (!inBoot && kanLopen(w, o.speler.x, o.speler.y)) { s.speler.x = o.speler.x; s.speler.y = o.speler.y; }
    }
    controleer(w, s);
    s.meldingen = [];
    return s;
  }

  return {
    B: B, H: H, T: T, LOOP: LOOP, VAAR: VAAR, VIS: VIS, VISSOORTEN: VISSOORTEN, WERF: WERF, OPDRACHTEN: OPDRACHTEN, WAL: WAL, BOOT: BOOT, BOOTSOORTEN: BOOTSOORTEN, BOOT_MAX: BOOT_MAX,
    DEKROL: DEKROL, DEKWERK: DEKWERK, dekrol: dekrol, visserVangst: visserVangst, vangstDelen: vangstDelen,
    BOEK: BOEK, boekSterren: boekSterren, boekVolgende: boekVolgende, boekF: boekF,
    TUIG: TUIG, TUIG_VOLGORDE: TUIG_VOLGORDE, VAK: VAK, tuigStand: tuigStand, tuigPrijs: tuigPrijs, koopTuig: koopTuig, kadeFactor: kadeFactor, bootTuigFactor: bootTuigFactor, vistMet: vistMet, vakF: vakF,
    METHODEN: METHODEN, METHODE_VOLGORDE: METHODE_VOLGORDE, methodeVan: methodeVan, methodeKan: methodeKan, methodeHeeft: methodeHeeft, methodePrijs: methodePrijs, kiesMethode: kiesMethode, ligplaats: ligplaats, VAART: VAART,
    bemand: bemand, bootPerS: bootPerS, walBemand: walBemand, walPerS: walPerS, prijsWal: prijsWal, prijsBoot: prijsBoot, prijsBootDeel: prijsBootDeel,
    koopWal: koopWal, koopBoot: koopBoot, koopBootDeel: koopBootDeel, hengelWater: hengelWater, werp: werp, haalOp: haalOp, steigers: steigers,
    WEG_MAX_S: WEG_MAX_S, PLEK_MAX: PLEK_MAX, STORM_DUUR: STORM_DUUR, STORM_TUSSEN: STORM_TUSSEN,
    wereld: wereld, KAARTEN: Object.keys(KAARTEN), KAART_STANDAARD: KAART_STANDAARD, kaartNaam: function (n) { return (KAARTEN[n] || KAARTEN[KAART_STANDAARD]).naam; }, hoogte: hoogte, bosWaarde: bosWaarde, akkerWaarde: akkerWaarde, hash: hash, ruis: ruis, fbm: fbm,
    tegel: tegel, kanLopen: kanLopen, kanVaren: kanVaren, nieuw: nieuw, ontdek: ontdek, ontdekt: ontdekt,
    netGrootte: netGrootte, ruimMax: ruimMax, kasMax: kasMax, inRuim: inRuim, ruimWaarde: ruimWaarde, snelheid: snelheid,
    vlootPerS: vlootPerS, prijs: prijs, beweeg: beweeg, watHier: watHier, instappen: instappen, uitstappen: uitstappen, vissen: vissen,
    verkoop: verkoop, haalKas: haalKas, haalBoot: haalBoot, koop: koop, bezoek: bezoek, kistOpen: kistOpen, kistPuzzel: kistPuzzel, SPEL_SOORTEN: SPEL_SOORTEN, TEKENING_MAX: TEKENING_MAX, spelBeloning: spelBeloning, spelGehaald: spelGehaald, kistBeloning: kistBeloning, GEBIEDEN: GEBIEDEN, gebiedPerS: gebiedPerS, SEIZOEN: SEIZOEN, seizoenNodig: seizoenNodig, seizoenVoortgang: seizoenVoortgang, seizoenKan: seizoenKan, seizoenFactor: seizoenFactor, nieuwSeizoen: nieuwSeizoen, FEESTEN: FEESTEN, FEEST_PRIJS: FEEST_PRIJS, feest: feest, feestIs: feestIs, feestHaal: feestHaal, HELDEN: HELDEN, HELD_S: HELD_S, HELD_MAX: HELD_MAX, heldVanKist: heldVanKist, heldActief: heldActief, heldOver: heldOver, heldInzet: heldInzet,
    herstel: herstel, controleer: controleer, opdracht: opdracht, opdrachtPlek: opdrachtPlek, stap: stap, storm: storm,
    WERK: WERK, werkplekken: werkplekken, werkplek: werkplek, werkplekPos: werkplekPos, plaats: plaats, verbeter: verbeter, ketenPerS: ketenPerS, knelpunten: knelpunten, BEKERS: BEKERS, bekers: bekers, bekersNa: bekersNa,
    RECLAME: RECLAME, EXTRA_WERK: EXTRA_WERK, BEDRIJVEN: BEDRIJVEN, BEHOEFTEN: BEHOEFTEN, behoefteStand: behoefteStand, bedrijfPerS: bedrijfPerS, bedrijfStand: bedrijfStand, bedrijfOpen: bedrijfOpen, loopPad: loopPad, BEDRIJF_VIS: BEDRIJF_VIS, AUTO: AUTO, HAVENS: HAVENS, HAVEN: HAVEN, havenStand: havenStand, havenPrijs: havenPrijs, schipPrijs: schipPrijs, meesterPrijs: meesterPrijs, sterPrijs: sterPrijs, sterFactor: sterFactor, havensPerS: havensPerS, havenPerS: havenPerS, koopHaven: koopHaven, koopSchip: koopSchip, koopMeester: koopMeester, koopSter: koopSter, volgendeHaven: volgendeHaven, autoKeuze: autoKeuze, autoZet: autoZet, autoFilm: autoFilm, autoRest: autoRest, autoTik: autoTik, leiderKeuze: leiderKeuze, reclameBeloning: reclameBeloning, reclameKan: reclameKan, reclameBeloon: reclameBeloon,
    KAART: KAART, KAART_IK: KAART_IK, kaart: kaart, bouwPlekVoor: bouwPlekVoor, bouwWens: bouwWens, OPDRACHTEN_OUD: OPDRACHTEN_OUD,   // 678/306
    bouwLevert: bouwLevert, probleem: probleem, eindStand: eindStand,   // 678/308
    BOUW: BOUW, BOUW_VOLGORDE: BOUW_VOLGORDE, ZONE_KLAAR: ZONE_KLAAR, POT_S: POT_S, zones: zones, zoneVan: zoneVan, zonesOpen: zonesOpen, zonesAf: zonesAf, zoneStand: zoneStand, heeftManager: heeftManager, bouwPrijs: bouwPrijs, bouwReden: bouwReden, bouwHier: bouwHier, plekAnker: plekAnker, bouwDoelBij: bouwDoelBij, huurVan: huurVan, huurPerS: huurPerS, haalHuur: haalHuur, pakhuisFactor: pakhuisFactor, winkelFactor: winkelFactor, volgendeSoort: volgendeSoort,   // 678/278
    doelen: doelen, maakBeeld: maakBeeld, doel: doel, doelBij: doelBij, opties: opties, kies: kies,
    DUBBEL_S: DUBBEL_S, SAGE: SAGE, RING_BONUS: RING_BONUS, wegVerdubbel: wegVerdubbel, dubbelKan: dubbelKan, dubbelOver: dubbelOver, dubbelStart: dubbelStart,
    sage: sage, sageKlaar: sageKlaar, ringvisNa: ringvisNa, factor: factor,
    PONT: PONT, SLUIS: SLUIS, schut: schut,
    ZELF: ZELF, zelfPlek: zelfPlek, zelfWerk: zelfWerk, zelfRust: zelfRust, zelfGedaan: zelfGedaan,
    HANDEL: HANDEL, handelStand: handelStand, stuurSchip: stuurSchip, haalLading: haalLading, DAGKLUSSEN: DAGKLUSSEN, DAG_BELONING: DAG_BELONING, dagBegin: dagBegin, dagKlus: dagKlus, dagHaal: dagHaal,
    KETENS: KETENS, KLANTEN: KLANTEN, WIJKEN: WIJKEN, STAD: STAD, WARM: WARM, MARKTDAG: MARKTDAG, BESTEL: BESTEL, BEDERF_S: BEDERF_S, PRODUCT_IK: PRODUCT_IK,
    ketenStand: ketenStand, stadStand: stadStand, wagenPositie: wagenPositie, wagenPad: wagenPad, bestemmingen: bestemmingen, klantPlek: klantPlek, warmIs: warmIs, regenIs: regenIs, windIs: windIs, windF: windF, bederfF: bederfF, REGEN: REGEN, WIND: WIND, marktdagIs: marktdagIs, waardeVan: waardeVan, stapPerS: stapPerS, ritS: ritS, tijdTekst: tijdTekst,
    BOOTMAAT: BOOTMAAT, NAMEN: NAMEN, dekLokaal: dekLokaal, opvarenden: opvarenden, bezigheid: bezigheid,
    wegGeweest: wegGeweest, kotterPositie: kotterPositie, openBressen: openBressen, openBres: openBres, bewaarbaar: bewaarbaar, laad: laad, poi: poi, kist: kist,
  };
});
