// 678/315 (eigenaar, 10 dec: "de versie waar je alles moet bouwen vanaf het begin en dat je de muntjes op je rug stapelt"):
// VROUWEZAND VANAF NUL, de hoofdversie. Een lege haven, een hengel, en een vakje met gele strepen. Wat je pakt draag je op je rug;
// munten liggen als stapel bij de kraam en springen op je rug; je betaalt door op een geel vakje te gaan staan. Elk gebouwd vakje
// laat het volgende verschijnen (nooit alles tegelijk). Vaste recepten (A + B = C), een kaartje per gebouw, later een arbeider per
// plek die het dragen overneemt, en als einde de ring van het Vrouwtje.
// ALLEEN REKENEN: geen klok, geen toeval, geen scherm, geen adres. De pagina (nul.html) tekent en geeft de tijdstap en de loopkant.
(function (wortel) {
  'use strict';
  var B = 82, H = 60;
  var T = { WATER: 0, GRAS: 1, KADE: 2, STEIGER: 3, BOS: 4, AKKER: 5, WEIDE: 6, RAND: 7, WEG: 8, KLINKER: 9, ZAND: 10 };
  // 678/386 (eigenaar, 13 dec: "je ziet alleen dingen heen en weer scheuren"): RUSTIGER. Wie loopt, rijdt of vaart gaat 40% trager
  // (TEMPO), en neemt daarom meer mee (x1,75), en een gebouw houdt meer voorraad (x1,5), zodat het dorp ongeveer even hard groeit. Na het afleveren rust hij even (RUST_S).
  // Jijzelf (LOOPSNEL) loopt even snel als altijd: dat is jouw tempo, niet dat van het dorp.
  var TEMPO = 0.6, RUST_S = 1.2;
  var LOOPSNEL = 4.4, GEEF_S = 0.11, PAK_S = 0.11, WERKER_SNEL = 3.0 * TEMPO, WERKER_DRAAGT = 7, KAR_DRAAGT = 11, KAR_VANAF = 22, DRAAG_BEGIN = 5, WERKER_WACHT = 18;
  // 678/316 (levering 2): voertuigen, een manager per zone, de kas, Auto met een grens, en wat er gebeurt terwijl je weg bent
  var DRAAGT = { voet: WERKER_DRAAGT, kar: KAR_DRAAGT, heftruck: 11, vrachtwagen: 18 }, RIJDT = { voet: WERKER_SNEL, kar: WERKER_SNEL, heftruck: 4.2 * TEMPO, vrachtwagen: 5.5 * TEMPO };
  var BAK_MANAGER = 4, MGR_SNEL = 3.4 * TEMPO, MGR_VANAF = 20, AUTO_GRENZEN = [0, 200, 1000, 5000], WEG_MAX = 7200, WEG_STAP = 0.2, WEG_DEEL = 0.25;
  var BOOT_MAX = 3, BOOT_VIS_S = 2.2, KRAT_MAX = 20, REIS_S = 22, REIZEN_RING = 3, HANDEL = 1200, GIFT = 10;

  // ---- wat je kunt dragen ----
  // KLEURENBLIND (eigenaar, 10 dec): niets is alleen aan kleur te herkennen. Elk ding heeft een eigen plaatje EN een eigen vorm in 3D
  // (vorm); gerookte vis is dezelfde vis met een rookteken erbij (merk), niet een vis in een andere kleur.
  var ITEMS = {
    vis: { naam: 'Vis', ik: '🐟', vorm: 'vis' }, hout: { naam: 'Hout', ik: '🪵', vorm: 'stam' }, rookvis: { naam: 'Gerookte vis', ik: '🐟', merk: '≋', vorm: 'vis-aan-stok' },
    graan: { naam: 'Graan', ik: '🌾', vorm: 'schoof' }, meel: { naam: 'Meel', ik: '🍚', vorm: 'zak' }, brood: { naam: 'Brood', ik: '🍞', vorm: 'brood' },
    wol: { naam: 'Wol', ik: '🧶', vorm: 'bolletjes' }, stof: { naam: 'Stof', ik: '🧵', vorm: 'lap' }, ring: { naam: 'De ring', ik: '💍', vorm: 'ring' },
    melk: { naam: 'Melk', ik: '🥛', vorm: 'kan' }, kaas: { naam: 'Kaas', ik: '🧀', vorm: 'wiel' }, mest: { naam: 'Mest', ik: '🟤', merk: '≈', vorm: 'hoop' },
  };
  // wat een winkel ervan maakt (alleen voor het kaartje): de kraam verkoopt, de winkel maakt er een T-shirt van
  var PRODUCT = { munten: { naam: 'Munten', ik: '🪙' }, broodje: { naam: 'Broodje vis', ik: '🥪' }, tshirt: { naam: 'T-shirt Stavoren', ik: '👕' },
    boot: { naam: 'Boot', ik: '⛵' }, handel: { naam: 'Handel', ik: '🚢' } };

  // ---- DE ZEVEN ZONES (ontwerp van 10 dec). De haven is open; elke volgende ligt in de mist tot je het vakje bij het hek betaalt. ----
  // De maten komen van het poppetje (1 P = een poppetje breed, ruim een halve tegel): een hoofdweg van 4 P, om elk gebouw 2 P vrij,
  // voor elke deur een pleintje van 4 bij 4 P, tussen twee gebouwen minstens 5 P, en hoogstens veertig procent bebouwd.
  var ZONES = {
    haven: { nr: 1, x0: 28, y0: 26, x1: 53, y1: 46, open: true, naam: 'De haven', grond: 'KLINKER' },
    bos: { nr: 2, x0: 4, y0: 12, x1: 27, y1: 40, naam: 'Het bos', grond: 'BOS' },
    land: { nr: 3, x0: 54, y0: 12, x1: 77, y1: 40, naam: 'Het land', grond: 'GRAS' },
    dorp: { nr: 4, x0: 28, y0: 3, x1: 53, y1: 25, naam: 'Het dorp', grond: 'WEIDE' },
    werf: { nr: 5, x0: 4, y0: 41, x1: 27, y1: 46, naam: 'De werf', grond: 'ZAND' },
    kade: { nr: 6, x0: 54, y0: 41, x1: 77, y1: 46, naam: 'De handelskade', grond: 'KADE' },
    vrouwtje: { nr: 7, x0: 40, y0: 47, x1: 42, y1: 56, naam: 'Het Vrouwtje', grond: 'KADE' },
  };
  var WEGEN = [{ x0: 4, y0: 34, x1: 77, y1: 36 }, { x0: 40, y0: 4, x1: 42, y1: 46 }];   // de hoofdwegen: drie tegels breed
  var STEIGER = { x0: 32, y0: 47, x1: 33, y1: 50 };
  // ---- waar je iets haalt: de steiger (vis), bomen (hout), graan en schapen (wol). Voorraad groeit terug. ----
  var BRONNEN = [{ id: 'steiger', item: 'vis', x: 33, y: 50.4, max: 1e9, groei: 0, pakS: 0.75, zone: 'haven' }];
  [[9, 20], [13, 18], [17, 21], [8, 25], [12, 24], [16, 26], [10, 30], [15, 30]].forEach(function (p, i) { BRONNEN.push({ id: 'boom' + i, item: 'hout', x: p[0] + 0.5, y: p[1] + 0.5, max: 3, groei: 0.25, pakS: 0.45, zone: 'bos' }); });
  [[71, 30], [74, 32], [72, 33]].forEach(function (p, i) { BRONNEN.push({ id: 'bosje' + i, item: 'hout', x: p[0] + 0.5, y: p[1] + 0.5, max: 3, groei: 0.2, pakS: 0.45, zone: 'land' }); });
  [[62, 18], [66, 18], [70, 18], [62, 22], [66, 22], [70, 22], [62, 26], [66, 26], [70, 26]].forEach(function (p, i) { BRONNEN.push({ id: 'graan' + i, item: 'graan', x: p[0] + 0.5, y: p[1] + 0.5, max: 4, groei: 0.22, pakS: 0.35, zone: 'land' }); });
  [[31, 8], [34, 7], [36, 10], [32, 12], [35, 13]].forEach(function (p, i) { BRONNEN.push({ id: 'schaap' + i, item: 'wol', x: p[0] + 0.5, y: p[1] + 0.5, max: 2, groei: 0.12, pakS: 0.5, zone: 'weide' }); });

  // 678/322: DE BOERDERIJ. Koeien geven melk (zone 'koeienwei', in Het land); wie melkt laat mest achter (zie oogst()): die mest wordt in de
  // boerderij weer graan. Niets gaat verloren op het land.
  [[63, 13], [66, 14], [69, 13], [72, 14]].forEach(function (p, i) { BRONNEN.push({ id: 'koe' + i, item: 'melk', x: p[0] + 0.5, y: p[1] + 0.5, max: 3, groei: 0.12, pakS: 0.5, zone: 'koeienwei' }); });
  [[60, 17], [74, 17]].forEach(function (p, i) { BRONNEN.push({ id: 'mest' + i, item: 'mest', x: p[0] + 0.5, y: p[1] + 0.5, max: 3, groei: 0.04, pakS: 0.4, zone: 'koeienwei' }); });
  var MEST_PER_MELK = 0.5;

  // ---- de gebouwen. soort: winkel (verkoopt, munten op een stapel), maker (A + B = C), werf (maakt boten), schip (handel), beeld ----
  // doet: hoogstens zes woorden. De verhaalzin staat bij het vakje (LIJN) en komt op het kaartje van het gebouw ERVOOR.
  var STATIONS = {
    kraam: { naam: 'Viskraam', model: 'kraam', soort: 'winkel', zone: 'haven', x: 35, y: 38, w: 3, h: 2, koopt: { vis: 3, rookvis: 24, kaas: 60 }, bak: 10, tijd: 1.0, uit: 'munten', doet: 'Verkoopt je vis voor munten' },
    rokerij: { naam: 'Rokerij', model: 'rokerij', soort: 'maker', zone: 'bos', x: 21, y: 29, w: 3, h: 2, in: { vis: 1, hout: 1 }, uit: 'rookvis', bak: 8, tijd: 2.4, doet: 'Rookt vis boven hout' },
    molen: { naam: 'Molen', model: 'molen', soort: 'maker', zone: 'land', x: 58, y: 29, w: 2, h: 2, in: { graan: 1 }, uit: 'meel', bak: 8, tijd: 1.8, doet: 'Maalt graan tot meel' },
    bakkerij: { naam: 'Bakkerij', model: 'bakkerij', soort: 'maker', zone: 'land', x: 64, y: 30, w: 3, h: 2, in: { meel: 1, hout: 1 }, uit: 'brood', bak: 8, tijd: 2.6, doet: 'Bakt brood van meel' },
    weverij: { naam: 'Weverij', model: 'weverij', soort: 'maker', zone: 'dorp', x: 46, y: 16, w: 3, h: 2, in: { wol: 1 }, uit: 'stof', bak: 8, tijd: 2.0, doet: 'Weeft stof van wol' },
    winkel: { naam: 'Souvenirwinkel', model: 'winkel', soort: 'winkel', zone: 'dorp', x: 46, y: 8, w: 3, h: 2, koopt: { stof: 85 }, bak: 8, tijd: 2.2, uit: 'tshirt', doet: 'Verkoopt T-shirts van Stavoren' },
    kaasmakerij: { naam: 'Kaasmakerij', model: 'kaasmakerij', soort: 'maker', zone: 'land', x: 56, y: 14, w: 3, h: 2, in: { melk: 2 }, uit: 'kaas', bak: 8, tijd: 2.6, doet: 'Maakt kaas van melk' },
    boerderij: { naam: 'Boerderij', model: 'boerderij', soort: 'maker', zone: 'land', x: 57, y: 20, w: 3, h: 2, in: { mest: 1 }, uit: 'graan', bak: 8, tijd: 2.2, doet: 'Mest wordt weer graan' },
    werf: { naam: 'Werf', model: 'werf', soort: 'werf', zone: 'werf', x: 14, y: 42, w: 4, h: 2, in: { hout: 4, stof: 2 }, uit: 'boot', bak: 8, tijd: 6, doet: 'Bouwt boten die vis vangen', pad: { x: 28, y: 44, w: 2, h: 2 } },
    schip: { naam: 'Handelsschip', model: 'schip', soort: 'schip', zone: 'kade', x: 62, y: 47, w: 4, h: 2, in: { rookvis: 6, graan: 6, kaas: 6 }, uit: 'handel', bak: 8, tijd: REIS_S, doet: 'Vaart uit met jouw lading',
      voor: { x: 64, y: 46.2 }, pad: { x: 52, y: 44, w: 2, h: 2 }, stapel: { x: 66.6, y: 45.6 } },
    beeld: { naam: 'Het Vrouwtje', model: 'beeld', soort: 'beeld', zone: 'vrouwtje', x: 41, y: 55, w: 1, h: 1, in: { ring: 1 }, uit: null, bak: 1, doet: 'Wacht op haar ring', vast: true, voor: { x: 41.5, y: 54.2 } },
  };
  for (var bid in STATIONS) if (STATIONS[bid].bak > 1) STATIONS[bid].bak = Math.round(STATIONS[bid].bak * 1.5);   // 678/386: meer voorraad, dus minder heen en weer
  var BROOD_PRIJS = 100;   // brood + gerookte vis = een broodje vis (alleen met de uitbreiding "broodjes")
  function voorVan(id) { var d = STATIONS[id]; return d.voor || { x: d.x + d.w / 2, y: d.y + d.h + 0.75 }; }
  function stapelVan(id) { var d = STATIONS[id]; return d.stapel || { x: d.x + d.w + 0.8, y: d.y + d.h + 0.1 }; }
  var START = { x: 36.5, y: 44.5 }, GIFT_PLEK = { x: 38.6, y: 43.2 }, STEIGER_ZIN = 'De zee geeft. Begin met vissen.';

  // ---- HET VERHAAL VAN STAVOREN (eigenaar, 10 dec: "maak hier een prachtig verhaal van, uit de historie van Friesland") ----
  // Een rode draad door de zeven zones: het Vrouwtje gooide graan en haar ring in zee, de haven verzandde, en JIJ maakt goed wat zij
  // fout deed. Een vaste verteller (de oude visser bij de steiger) zegt per zone een of twee korte zinnen; het spel staat daarbij
  // nooit stil. Per zone ligt er EEN voorwerp met een stukje verhaal; bij elk staat of het een sage is of echt gebeurd.
  var VERTELLER = { naam: 'De oude visser', ik: '🧓', x: 34.6, y: 46.3 };
  var HOOFDSTUK = {
    haven: { nr: 1, titel: 'De verzande haven', zin: ['Het Vrouwtje gooide haar ring in zee.', 'Toen liep de haven dicht. Laat hem weer leven.'] },
    bos: { nr: 2, titel: 'Het Rode Klif', zin: ['Hier vochten de Friezen in 1345 voor hun vrijheid.', 'Zoek de grote steen.'] },
    land: { nr: 3, titel: 'Het vrouwenkoren', zin: ['Op dit zand groeit koren met lege aren.', 'Laat hier weer echt graan groeien.'] },
    dorp: { nr: 4, titel: 'De oudste stad', zin: ['Stavoren is de oudste stad van Friesland.', 'Maak het dorp af. Dan krijg je stadsrechten.'] },
    werf: { nr: 5, titel: 'Koene schippers', zin: ['De Friezen waren de beste zeelieden.', 'Bouw hier je eerste boot.'] },
    kade: { nr: 6, titel: 'De Hanze', zin: ['Je schip vaart naar de Oostzee.', 'Het komt terug met graan.'] },
    vrouwtje: { nr: 7, titel: 'De ring', zin: ['Er zat een gouden ring in een vis!', 'Breng hem naar het Vrouwtje.'] },
  };
  // soort: 'sage' (een oud verhaal) of 'echt' (geschiedenis). als: wanneer het voorwerp er ligt (leeg = zodra de zone open is).
  var VOORWERPEN = [
    { id: 'stoeptegel', zone: 'haven', naam: 'Gouden stoeptegel', ik: '🟨', x: 49.5, y: 31.5, soort: 'sage', tekst: ['Stavoren was zo rijk.', 'De stoepen waren van goud, zegt men.'] },
    { id: 'steen', zone: 'bos', naam: 'De steen van Warns', ik: '🪨', x: 19.5, y: 16.5, soort: 'echt', vast: true, tekst: ['Leaver dea as slaef.', 'Liever dood dan slaaf: de Friezen bleven vrij, in 1345.'] },
    { id: 'aar', zone: 'land', naam: 'Lege korenaar', ik: '🌾', x: 74.5, y: 16.5, soort: 'sage', tekst: ['Waar het graan in zee viel, kwam een zandbank.', 'Daar groeit koren zonder korrel.'] },
    { id: 'klok', zone: 'dorp', naam: 'De kloosterklok', ik: '🔔', x: 50.5, y: 19.5, soort: 'echt', als: 'weverij', tekst: ['Bij Stavoren stond het klooster van Sint Odulf.', 'Het water nam het mee. De klok is van dit spel.'] },
    { id: 'kompas', zone: 'werf', naam: 'Scheepskompas', ik: '🧭', x: 10.5, y: 44.5, soort: 'echt', tekst: ['Friese schippers voeren heel ver.', 'Tot in de Oostzee.'] },
    { id: 'zegel', zone: 'kade', naam: 'Hanzezegel', ik: '📜', x: 58.5, y: 44.5, soort: 'echt', als: 'reis', tekst: ['Stavoren was een Hanzestad.', 'Kooplieden uit veel steden hielpen elkaar.'] },
    { id: 'ring', zone: 'vrouwtje', naam: 'De ring', ik: '💍', soort: 'sage', als: 'ring', tekst: ['Zo min als deze ring terugkomt, word ik arm, zei ze.', 'De ring kwam terug, in een vis.'] },
  ];
  var SOORT_NAAM = { sage: 'Sage', echt: 'Echt gebeurd' }, SLOTZIN = 'Wie deelt, wordt rijk.';
  // De stad van de speler. Het wapen (opgezocht, niet verzonnen): doorsneden, boven goud en onder rood, met twee abtsstaven (van Sint
  // Odulf) in verwisselde kleuren, onderaan met een gouden lint gebonden. De vlag: vier even hoge banen, rood en geel (1962).
  var STAD = { naam: 'Stavoren', rood: '#c8102e', geel: '#f6c700', vlag: ['rood', 'geel', 'rood', 'geel'], wapen: { boven: 'geel', onder: 'rood', staven: 2, lint: 'geel' } };
  var HANZE_PLEK = { x: 60.4, y: 45.6 }, HANZE_GRAAN = 6, HANZE_MAX = 12;
  function ligtEr(s, v) {   // ligt dit voorwerp er nu (en is het nog niet gevonden)
    if (s.vond[v.id] || v.x === undefined || !zoneOpen(s, v.zone)) return false;
    if (v.als === 'reis') return s.schip.reizen >= 1; if (v.als) return !!s.klaar[v.als];
    return true;
  }
  function voorwerpen(s) { return VOORWERPEN.filter(function (v) { return ligtEr(s, v); }); }
  function vertel(s, zone) { if (HOOFDSTUK[zone] && !s.verteld[zone]) { s.verteld[zone] = true; meld(s, { soort: 'hoofdstuk', zone: zone }); } }
  function vind(s, id) { if (!s.vond[id]) { s.vond[id] = true; meld(s, { soort: 'vond', id: id }); } }
  // de keuze van het Vrouwtje, nu aan jou: het schip komt terug met graan. Er is een goed antwoord: neem het aan (en bak er brood van).
  function kiesGraan(s) { if (s.hanze.keus !== 1) return false; s.hanze.keus = 2; meld(s, { soort: 'gekozen' }); return true; }

  // ---- DE VAKJES. De hoofdlijn: een voor een, het volgende verschijnt pas als het vorige betaald is. ----
  // bouwt: een gebouw; opent: een zone (of de schapenwei); tas: draagvermogen; werker: een arbeider bij dat gebouw; extra: een uitbreiding
  var LIJN = [
    { id: 'kraam', bouwt: 'kraam', prijs: 10, zin: 'De eerste klanten staan al te wachten.' },
    { id: 'tas1', tas: 8, prijs: 25, x: 45, y: 40, w: 2, h: 2, naam: 'Draagmand', doet: 'Draag meer op je rug', zin: 'Je rug is klein. Met een mand draag je meer.' },
    { id: 'bos', opent: 'bos', prijs: 40, x: 28, y: 34.5, w: 2, h: 2, naam: 'Het bos', doet: 'Hier hak je hout', zin: 'Zonder hout geen vuur en geen boten.' },
    { id: 'rokerij', bouwt: 'rokerij', prijs: 90, zin: 'Verse vis bederft. Rook hem, dan kan hij mee op het schip.' },
    { id: 'w-kraam', werker: 'kraam', prijs: 130, zin: 'Jij hebt meer te doen. Een visser vist voor de kraam.' },
    { id: 'land', opent: 'land', prijs: 220, x: 52, y: 34.5, w: 2, h: 2, naam: 'Het land', doet: 'Hier groeit graan', zin: 'Het dorp wil ook brood op tafel.' },
    { id: 'molen', bouwt: 'molen', prijs: 320, zin: 'De wind doet het zware werk.' },
    { id: 'bakkerij', bouwt: 'bakkerij', prijs: 480, zin: 'De oven brandt op jouw hout.' },
    { id: 'dorp', opent: 'dorp', prijs: 450, x: 40.5, y: 26, w: 2, h: 2, naam: 'Het dorp', doet: 'Hier komen de bezoekers', zin: 'Het dorp groeit. Er komen toeristen.' },
    { id: 'broodjes', extra: 'broodjes', prijs: 500, x: 32.6, y: 38.2, w: 1.6, h: 1.6, naam: 'Broodje vis', doet: 'Brood met vis verkoopt beter', zin: 'Toeristen betalen graag meer voor een broodje.' },
    { id: 'weide', opent: 'weide', prijs: 600, x: 37, y: 15, w: 2, h: 2, naam: 'De schapenwei', doet: 'Schapen geven wol', zin: 'Het is koud op zee. Er is wol nodig.' },
    { id: 'weverij', bouwt: 'weverij', prijs: 800, zin: 'Van stof maak je kleren en zeilen.' },
    { id: 'winkel', bouwt: 'winkel', prijs: 1000, zin: 'Wie hier geweest is, wil iets mee naar huis.' },
    { id: 'koeien', opent: 'koeienwei', prijs: 800, x: 61.2, y: 12.4, w: 2, h: 2, naam: 'De koeienwei', doet: 'Koeien geven melk', zin: 'Friese koeien geven de beste melk.' },
    { id: 'kaasmakerij', bouwt: 'kaasmakerij', prijs: 900, zin: 'Van melk maak je kaas. Kaas gaat mee op het schip.' },
    { id: 'boerderij', bouwt: 'boerderij', prijs: 1000, zin: 'Niets gaat verloren op het land.' },
    { id: 'werf', bouwt: 'werf', opent: 'werf', prijs: 1400, zin: 'Met een boot kom je bij de grote vis.' },
    { id: 'schip', bouwt: 'schip', opent: 'kade', prijs: 2000, zin: 'Het schip vaart uit en komt terug met goud.' },   // de schipper zegt straks: met iets beters dan goud
    { id: 'vrouwtje', opent: 'vrouwtje', prijs: 1000, x: 40.5, y: 44.6, w: 2, h: 2, naam: 'Het Vrouwtje', doet: 'Haar beeld op het havenhoofd', zin: 'Breng de ring terug en het dorp viert feest.' },
  ];
  // Zijvakjes: arbeiders en grotere manden. Ze komen als het vakje "na" gebouwd is; er staan er hoogstens twee tegelijk.
  // 678/318 (eigenaar: "ieder dingetje moet je een medewerker kunnen kopen die het voor je doet"): bij elke soort bron een
  // medewerker die daar voor je WERKT -- een hengelaar op de steiger, een houthakker in het bos, een maaier op het graanveld, een
  // scheerder in de wei. Wat hij oogst legt hij in zijn KRAT bij de bron; daar pak jij het (of een drager) in een keer op.
  var OOGST_DRAAGT = 7, KRAT_BRON = 12, OOGST_SNEL = 3.0 * TEMPO, HENGEL_S = 2.0, KRAT_GENOEG = 3;
  var ZIJ = [
    { id: 'o-vis', oogst: 'steiger', prijs: 60, na: 'tas1', x: 33.2, y: 43.4, sta: { x: 32.4, y: 49.4 }, krat: { x: 32.4, y: 50.4 }, naam: 'Hengelaar', doet: 'Vist voor jou', wie: 'Sietse' },
    { id: 'o-hout', oogst: 'bos', prijs: 150, na: 'rokerij', x: 14.5, y: 31.6, krat: { x: 11.2, y: 32.5 }, naam: 'Houthakker', doet: 'Hakt hout voor jou', wie: 'Tjeerd' },
    { id: 'w-rokerij', werker: 'rokerij', prijs: 200, na: 'land' },
    { id: 'tas2', tas: 12, prijs: 300, na: 'molen', x: 45, y: 40, w: 2, h: 2, naam: 'Grote mand', doet: 'Draag nog meer' },
    { id: 'o-graan', oogst: 'graanveld', prijs: 400, na: 'molen', x: 68.3, y: 27.9, krat: { x: 65.2, y: 28.4 }, naam: 'Maaier', doet: 'Maait graan voor jou', wie: 'Jikke' },
    { id: 'w-molen', werker: 'molen', prijs: 350, na: 'bakkerij' },
    { id: 'w-bakkerij', werker: 'bakkerij', prijs: 450, na: 'broodjes' },
    { id: 'o-wol', oogst: 'wei', prijs: 700, na: 'weverij', x: 30.6, y: 14.8, krat: { x: 32.2, y: 15.4 }, naam: 'Scheerder', doet: 'Scheert schapen voor jou', wie: 'Fedde' },
    { id: 'w-weverij', werker: 'weverij', prijs: 800, na: 'winkel' },
    { id: 'tas3', tas: 18, prijs: 900, na: 'winkel', x: 45, y: 40, w: 2, h: 2, naam: 'Reuzenmand', doet: 'Draag het meest' },
    { id: 'w-winkel', werker: 'winkel', prijs: 1000, na: 'werf' },
    { id: 'w-werf', werker: 'werf', prijs: 1200, na: 'schip' },
    { id: 'w-schip', werker: 'schip', prijs: 1400, na: 'schip' },
    { id: 'o-melk', oogst: 'koeienwei', prijs: 900, na: 'kaasmakerij', x: 69.2, y: 16.2, krat: { x: 65.6, y: 16.4 }, naam: 'Melker', doet: 'Melkt koeien voor jou', wie: 'Hindrik' },
    { id: 'w-kaasmakerij', werker: 'kaasmakerij', prijs: 1100, na: 'kaasmakerij' },
    { id: 'w-boerderij', werker: 'boerderij', prijs: 1200, na: 'boerderij' },
  ];
  var WERKER_NAAM = { kraam: 'Visser', rokerij: 'Roker', molen: 'Molenaarsknecht', bakkerij: 'Bakkersknecht', weverij: 'Wever', winkel: 'Winkelhulp', werf: 'Sjouwer', schip: 'Stuwadoor', kaasmakerij: 'Kaasmaker', boerderij: 'Boer' };
  // 678/318: elke medewerker heeft een NAAM en een BEROEP boven zijn hoofd (korte woorden: de eigenaar leest liever weinig).
  // Friese voornamen, verzonnen voor dit spel; niemand is naar een echt mens genoemd.
  var WERKER_WIE = { kraam: 'Sjoerd', rokerij: 'Hylke', molen: 'Wiebe', bakkerij: 'Froukje', weverij: 'Tjitske', winkel: 'Anke', werf: 'Douwe', schip: 'Jelle', kaasmakerij: 'Pieter', boerderij: 'Lieuwe' };
  var WERKER_KORT = { kraam: 'Visser', rokerij: 'Roker', molen: 'Molenaar', bakkerij: 'Bakker', weverij: 'Wever', winkel: 'Verkoper', werf: 'Sjouwer', schip: 'Lader', kaasmakerij: 'Kaasmaker', boerderij: 'Boer' };
  var MGR_WIE = { haven: 'Rixt', bos: 'Gerben', land: 'Sytske', dorp: 'Auke', werf: 'Bauke', kade: 'Nynke' };
  // elke soort bron heeft een naam en een bordje op de grond (waar je staat als je erheen loopt)
  var BRONPLEK = [
    { id: 'steiger', naam: 'Steiger', item: 'vis', zone: 'haven', x: 33.0, y: 46.4 },
    { id: 'bos', naam: 'Bos', item: 'hout', zone: 'bos', x: 12.5, y: 32.5 },
    { id: 'graanveld', naam: 'Graanveld', item: 'graan', zone: 'land', x: 66.5, y: 28.4 },
    { id: 'bosje', naam: 'Bosje', item: 'hout', zone: 'land', x: 75.5, y: 30.5 },
    { id: 'wei', naam: 'Schapenwei', item: 'wol', zone: 'weide', x: 33.5, y: 15.4 },
    { id: 'koeienwei', naam: 'Koeienwei', item: 'melk', zone: 'koeienwei', x: 67.5, y: 16.0 },
    { id: 'mesthoop', naam: 'Mesthoop', item: 'mest', zone: 'koeienwei', x: 63.0, y: 17.6 },
  ];
  function bronPlek(b) { var id = b.id === 'steiger' ? 'steiger' : /^boom/.test(b.id) ? 'bos' : /^bosje/.test(b.id) ? 'bosje' : /^graan/.test(b.id) ? 'graanveld' : /^koe/.test(b.id) ? 'koeienwei' : /^mest/.test(b.id) ? 'mesthoop' : 'wei'; for (var i = 0; i < BRONPLEK.length; i++) if (BRONPLEK[i].id === id) return BRONPLEK[i]; return null; }
  // DE MANAGERS (levering 2): per zone een. Hij geeft de arbeiders van zijn zone een wagen (een vorkheftruck dichtbij, een
  // vrachtwagen ver weg), maakt de voorraad groter, en draagt de munten van de winkels in zijn zone naar de KAS op het havenplein.
  // Een eigen rij: er staat hoogstens EEN managervakje tegelijk, en pas als het vakje "na" gebouwd is.
  var MGR = [
    { id: 'm-haven', manager: 'haven', prijs: 700, na: 'dorp', x: 30.5, y: 30 },
    { id: 'm-bos', manager: 'bos', prijs: 900, na: 'weverij', x: 23, y: 24 },
    { id: 'm-land', manager: 'land', prijs: 1100, na: 'winkel', x: 56.5, y: 24 },
    { id: 'm-dorp', manager: 'dorp', prijs: 1300, na: 'werf', x: 44.5, y: 21 },
    { id: 'm-werf', manager: 'werf', prijs: 1500, na: 'schip', x: 21, y: 42.5 },
    { id: 'm-kade', manager: 'kade', prijs: 1700, na: 'schip', x: 70, y: 42.5 },
  ];
  var KAS = { x: 44.0, y: 43.4 };
  // ---- DE BOOT MET BEMANNING (levering 3, 678/319). Elke boot van de werf ligt aan de wal, met een loopplank. Hij vaart pas met
  // een KAPITEIN en minstens een MATROOS; die koop je op een vakje bij de ligplaats (een eigen rij: hoogstens een tegelijk). Alles
  // gebeurt aan boord: de matrozen vissen op het dek, de vangst ligt op het dek, en thuis dragen ze hem over de plank naar het krat.
  // Jij kiest de VISGROND (op de waterkaart) en per matroos de VISMETHODE. Kiezen kost niets; het gaat erom wat bij elkaar past. ----
  var BOOT_TEMPO = 0.75, BOOT_SNEL = 4.4 * BOOT_TEMPO, RUIM = 24, VIST_MAX_S = 40, LOS_DRAAGT = 7, LOS_SNEL = 3.0 * TEMPO, MAT_MAX = 2;
  var DRAAI_M = 1.6;
  var LIGPLEK = [{ x: 29.3, y: 48.3 }, { x: 25.2, y: 48.3 }, { x: 21.1, y: 48.3 }];
  var BOOTNAAM = ['De Meeuw', 'De Zeester', 'De Noordster'];
  // de visgronden: dichtbij is weinig, ver is veel -- met het goede vistuig. plek: waar boot nul vist; elke volgende boot ligt ernaast.
  var VISGROND = [
    { id: 'kust', naam: 'Kust', ik: '🏖', x: 26.0, y: 51.8, dx: -4.2, via: [] },
    { id: 'zand', naam: 'Vrouwezand', ik: '🏝', x: 18.0, y: 56.8, dx: 4.0, via: [] },
    { id: 'zee', naam: 'Zuiderzee', ik: '🌊', x: 50.0, y: 55.5, dx: 4.0, via: [{ x: 37.0, y: 58.4 }, { x: 45.5, y: 58.4 }] },
  ];
  var GROND = {}; VISGROND.forEach(function (g) { GROND[g.id] = g; });
  // de vijf vismethoden: wat een matroos per tel vangt, per visgrond. Nul = dat tuig werkt daar niet.
  var METHODE = {
    hengel: { naam: 'Hengel', ik: '🎣', vangst: { kust: 0.2, zand: 0.2, zee: 0.2 } },
    fuik: { naam: 'Fuik', ik: '🪤', vangst: { kust: 0.5, zand: 0.15, zee: 0 } },
    staand: { naam: 'Staand net', ik: '🥅', vangst: { kust: 0.3, zand: 0.45, zee: 0.5 } },
    zegen: { naam: 'Zegen', ik: '⭕', vangst: { kust: 0.15, zand: 0.8, zee: 0.9 } },
    sleep: { naam: 'Sleepnet', ik: '🔻', vangst: { kust: 0, zand: 0.4, zee: 2.0 } },
  };
  var METHODEN = ['hengel', 'fuik', 'staand', 'zegen', 'sleep'];
  // hoe goed past dit tuig hier: 0 (werkt niet) tot 4 vissen. Dat staat als plaatjes op de kaart van de boot.
  function vissen(m, g) { var v = METHODE[m] && GROND[g] ? METHODE[m].vangst[g] : 0; return v <= 0 ? 0 : v < 0.25 ? 1 : v < 0.5 ? 2 : v < 1 ? 3 : 4; }
  var BEM_WIE = ['Bouwe', 'Jelmer', 'Sjoukje', 'Ids', 'Oene', 'Hidde', 'Wytse', 'Rein', 'Minke'];
  var BEM = [];
  LIGPLEK.forEach(function (l, i) {
    var basis = [300, 500, 800][i];
    [['kap', 'Kapitein', 'Vaart de boot voor jou', basis], ['m1', 'Matroos', 'Vist aan boord', Math.round(basis * 0.6)], ['m2', 'Matroos', 'Vist aan boord', Math.round(basis * 0.8)]].forEach(function (r, j) {
      BEM.push({ id: 'b' + (i + 1) + '-' + r[0], bem: r[0] === 'kap' ? 'kap' : 'mat', boot: i, prijs: r[3], naam: r[1], doet: r[2], wie: BEM_WIE[i * 3 + j], x: l.x - 0.75, y: 44.85, w: 1.5, h: 1.5 });
    });
  });
  function heeftWinkel(zone) { for (var id in STATIONS) if (STATIONS[id].zone === zone && (STATIONS[id].soort === 'winkel' || STATIONS[id].soort === 'schip')) return true; return false; }
  MGR.forEach(function (p) { p.w = 1.5; p.h = 1.5; p.naam = 'Manager'; p.doet = heeftWinkel(p.manager) ? 'Geeft wagens en haalt munten' : 'Geeft wagens en meer voorraad'; });
  var ALLE = LIJN.concat(ZIJ, MGR, BEM), PAD = {}, OOGST_VAN = {};
  ALLE.forEach(function (p) {
    if (p.oogst) { p.w = 1.5; p.h = 1.5; OOGST_VAN[p.oogst] = p; }
    if (p.bouwt) { var d = STATIONS[p.bouwt], r = d.pad || d; p.x = r.x; p.y = r.y; p.w = r.w; p.h = r.h; p.naam = d.naam; p.doet = d.doet; }
    if (p.werker) { var q = STATIONS[p.werker], v = voorVan(p.werker); p.x = v.x - q.w / 2 - 1.7; p.y = v.y - 0.75; p.w = 1.5; p.h = 1.5; p.naam = WERKER_NAAM[p.werker]; p.doet = 'Draagt voor de ' + q.naam.toLowerCase(); }
    PAD[p.id] = p;
  });

  // ---- 678/320: MEER WERKERS OP ELKE PLEK (eigenaar, 10 dec: "overal een paar meer werkers kunnen kopen zodat je processen kunt versnellen").
  // Elke plek met een eerste werker krijgt tot VIER werkers; elke volgende kost 1,6 keer de vorige (idle-spellen: een vaste factor per
  // aankoop). Naast meer handen twee verbeteringen in drie stappen: SNELLER (lopen sneller) en STERKER (draagt meer). Ze komen pas
  // vanaf de tweede werker. De plekken zijn UITGEREKEND en vast (tegen gebouwen, bronnen en andere vakjes aan; de test loopt ze af).
  var TEAM_MAX = 4, TEAM_FACTOR = 1.6, TRAP_MAX = 3, SNEL_PER_TRAP = 0.25, STERK_PER_TRAP = 2, FLES_N = 8;
  var EXTRA_PLEK = {"kraam":[[31.3,40],[31.3,42],[35.3,42],[30.8,38],[32.8,36.5],[29.3,40],[34.8,36],[29.3,42],[31.3,44]],"rokerij":[[17.3,31],[19.3,33],[18.8,29],[17.3,33],[21.3,33],[16.8,29],[19.3,27],[19.3,35],[17.3,35]],"molen":[[54.3,31],[56.3,33],[55.8,29],[54.3,33],[58.3,33],[53.8,29],[52.3,31],[56.3,27],[56.3,35]],"bakkerij":[[60.3,32],[62.3,34],[61.8,30],[60.3,34],[64.3,34],[62.3,28],[62.3,36],[60.3,36],[64.3,36]],"weverij":[[42.3,18],[43.8,16],[42.8,20],[46.3,20],[41.8,16],[40.3,18],[44.3,14],[40.8,20],[42.8,22]],"winkel":[[42.3,10],[44.3,12],[43.8,8],[42.3,12],[46.3,12],[41.8,8],[40.3,10],[44.3,6],[40.3,12]],"werf":[[10.3,44],[11.8,42],[9.8,42],[8.3,44],[12.3,40],[10.3,40],[14.3,40],[7.8,42],[17.3,44.5]],"schip":[[58.3,45.45],[60.3,43.45],[58.3,43.45],[62.3,43.45],[56.3,45.45],[60.3,41.45],[56.3,43.45],[58.3,41.45],[62.3,41.45]]};
  var TEAM_WIE = { kraam: ['Pyt', 'Gooitzen', 'Eelke'], rokerij: ['Sjirk', 'Wobbe', 'Durk'], molen: ['Tsjerk', 'Lolke', 'Hessel'], bakkerij: ['Jouke', 'Marijke', 'Aukje'], weverij: ['Trijntje', 'Antsje', 'Ale'], winkel: ['Sybren', 'Klaas', 'Folkert'], werf: ['Egbert', 'Reinder', 'Tialda'], schip: ['Wietske', 'Geartsje', 'Ulbe'] };
  var EXTRA_STATIONS = Object.keys(EXTRA_PLEK), EXTRA = [];
  EXTRA_STATIONS.forEach(function (id) {
    var basis = PAD['w-' + id].prijs, beroep = WERKER_NAAM[id], pl = EXTRA_PLEK[id], j, k;
    for (j = 2; j <= TEAM_MAX; j++) EXTRA.push({ id: 'x' + j + '-' + id, meer: j, station: id, prijs: Math.round(basis * Math.pow(TEAM_FACTOR, j - 1)), x: pl[j - 2][0], y: pl[j - 2][1], w: 1.5, h: 1.5, naam: beroep + ' ' + j, doet: 'Nog een ' + beroep.toLowerCase(), wie: TEAM_WIE[id][j - 2] });
    for (k = 1; k <= TRAP_MAX; k++) EXTRA.push({ id: 's' + k + '-' + id, snel: k, station: id, prijs: Math.round(basis * 1.4 * Math.pow(1.7, k - 1)), x: pl[2 + k][0], y: pl[2 + k][1], w: 1.5, h: 1.5, naam: 'Sneller ' + k, doet: beroep + ' loopt sneller' });
    for (k = 1; k <= TRAP_MAX; k++) EXTRA.push({ id: 't' + k + '-' + id, sterk: k, station: id, prijs: Math.round(basis * 1.4 * Math.pow(1.7, k - 1)), x: pl[5 + k][0], y: pl[5 + k][1], w: 1.5, h: 1.5, naam: 'Sterker ' + k, doet: beroep + ' draagt meer' });
  });
  EXTRA.forEach(function (p) { PAD[p.id] = p; }); ALLE = ALLE.concat(EXTRA);

  // ---- de kaart (vast): water in het zuiden, de kade, en per zone een eigen grond (steen, zand, gras), met de hoofdwegen erdoor ----
  function inZ(z, x, y) { return x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1; }
  function zoneVan(x, y) { for (var k in ZONES) if (inZ(ZONES[k], x, y)) return k; return null; }
  var TEGELS = (function () {
    var t = new Uint8Array(B * H);
    for (var y = 0; y < H; y++) for (var x = 0; x < B; x++) {
      var z = zoneVan(x, y), v = y >= 47 ? T.WATER : T.RAND;
      if (z) { v = T[ZONES[z].grond]; if (y >= 44 && y <= 46 && z !== 'werf') v = T.KADE; }
      if (inZ(STEIGER, x, y)) v = T.STEIGER;
      if (z && z !== 'vrouwtje') WEGEN.forEach(function (w) { if (inZ(w, x, y) && y < 44) v = T.WEG; });
      t[y * B + x] = v;
    }
    return t;
  })();
  function tegel(x, y) { return x < 0 || y < 0 || x >= B || y >= H ? T.RAND : TEGELS[y * B + x]; }

  // ---- een nieuwe stand: niets gebouwd, een hengel, tien munten op de grond als begin ----
  function nieuw() {
    var s = { v: 1, tijd: 0, speler: { x: START.x, y: START.y, richting: -Math.PI / 2, loopt: 0 }, munten: 0, rug: [], draag: DRAAG_BEGIN,
      betaald: {}, klaar: {}, st: {}, bron: BRONNEN.map(function (b) { return b.max; }), gift: GIFT,
      boten: 0, krat: 0, schip: { fase: 'laden', t: 0, reizen: 0 }, ring: 0, einde: null, extra: {},
      vond: {}, verteld: {}, hanze: { keus: 0, graan: 0 }, stad: false, kas: 0, mgr: {}, auto: { aan: false, grens: 0 }, film: { n: 0, vanaf: 0 }, oogst: {}, vloot: [],
      klok: { geef: 0, pak: 0 }, tellers: { verkocht: 0, verdiend: 0, gebouwd: 0, gedragen: 0 }, nieuws: [] };
    Object.keys(STATIONS).forEach(function (id) { s.st[id] = { bak: {}, uit: 0, munten: 0, klok: 0, werker: null, team: [], snel: 0, sterk: 0 }; });
    return s;
  }
  function staat(s, id) { return !!STATIONS[id] && (STATIONS[id].vast || !!s.klaar[id]); }
  function zoneOpen(s, z) { return ZONES[z] ? (!!ZONES[z].open || !!s.klaar[z]) : !!s.klaar[z]; }
  function meld(s, o) { if (s.nieuws.length < 80) s.nieuws.push(o); }

  // ---- welke vakjes zie je nu: het eerstvolgende van de hoofdlijn, en hoogstens twee zijvakjes ----
  function hoofdPad(s) { for (var i = 0; i < LIJN.length; i++) if (!s.klaar[LIJN[i].id]) return LIJN[i]; return null; }
  function zijPads(s) { var uit = []; for (var i = 0; i < ZIJ.length && uit.length < 2; i++) { var p = ZIJ[i]; if (!s.klaar[p.id] && s.klaar[p.na] && !bezetPlek(p, uit)) uit.push(p); } return uit; }
  function bezetPlek(p, lijst) { return lijst.some(function (q) { return q.x === p.x && q.y === p.y; }); }
  function mgrPads(s) { for (var i = 0; i < MGR.length; i++) if (!s.klaar[MGR[i].id] && s.klaar[MGR[i].na]) return [MGR[i]]; return []; }
  // de bemanning heeft een eigen rij: hoogstens EEN vakje tegelijk, en alleen voor een boot die er ligt
  function bemPads(s) { for (var i = 0; i < BEM.length; i++) if (!s.klaar[BEM[i].id] && BEM[i].boot < s.boten) return [BEM[i]]; return []; }
  // meer werkers en verbeteringen: bij elke plek met een eerste werker het volgende vakje (tot vier werkers; verbeteringen vanaf de tweede)
  function meerPads(s) {
    var uit = [];
    EXTRA_STATIONS.forEach(function (id) {
      var q = s.st[id]; if (!q.werker || !staat(s, id)) return;
      var n = q.team.length + 1; if (n < TEAM_MAX) uit.push(PAD['x' + (n + 1) + '-' + id]);
      if (n >= 2) { if (q.snel < TRAP_MAX) uit.push(PAD['s' + (q.snel + 1) + '-' + id]); if (q.sterk < TRAP_MAX) uit.push(PAD['t' + (q.sterk + 1) + '-' + id]); }
    });
    return uit;
  }
  // DE FLESSENHALS: waar iets zich opstapelt en niemand het ophaalt (een stapel van minstens FLES_N met een gebouw dat het nog kan hebben),
  // helpt een extra werker. Geeft per gebouw wat zich opstapelt.
  function flesHals(s) {
    var uit = {}, st = stapels(s);
    EXTRA_STATIONS.forEach(function (id) {
      var q = s.st[id]; if (!q.werker || !staat(s, id)) return;
      var d = STATIONS[id], wil = Object.keys(d.in || d.koopt).concat(id === 'kraam' && s.extra.broodjes ? ['brood'] : []), best = null;
      st.forEach(function (x) { if (x.id === 'ring' || wil.indexOf(x.item) < 0 || x.n < FLES_N || neemtAan(s, id, x.item) < 1) return; if (!best || x.n > best.n) best = { item: x.item, n: Math.floor(x.n), stapel: x.id }; });
      if (best) uit[id] = best;
    });
    return uit;
  }
  function flesPads(s) { var f = flesHals(s); return meerPads(s).filter(function (p) { return !!f[p.station]; }); }
  function pads(s) { var h = hoofdPad(s), l = zijPads(s).filter(function (p) { return !h || p.x !== h.x || p.y !== h.y; }); return (h ? [h] : []).concat(l, mgrPads(s), bemPads(s), meerPads(s)); }
  function manager(s, zone) { return !!s.klaar['m-' + zone]; }
  // hoeveel er in de bak van een gebouw past: met een manager in de zone vier meer
  function bakVan(s, id) { var d = STATIONS[id]; return d.bak + (s.st[id] ? STERK_PER_TRAP * 2 * (s.st[id].sterk || 0) : 0) + (manager(s, d.zone) && (d.soort === 'maker' || d.soort === 'winkel' || d.soort === 'werf') ? BAK_MANAGER : 0); }
  function rest(s, p) { return Math.max(0, p.prijs - (s.betaald[p.id] || 0)); }
  function schim(s) {   // wat er NA het vakje van nu komt: de plek en het gebouw, als schim
    var h = hoofdPad(s); if (!h) return null; var i = LIJN.indexOf(h); return LIJN[i + 1] || null;
  }

  // ---- lopen ----
  function inRecht(x, y, r, m) { m = m || 0; return x >= r.x - m && x <= r.x + r.w + m && y >= r.y - m && y <= r.y + r.h + m; }
  function kanLopen(s, x, y) {
    var tx = Math.floor(x), ty = Math.floor(y), t = tegel(tx, ty);
    if (t === T.WATER || t === T.RAND) return false;
    if (t !== T.STEIGER) { var z = zoneVan(tx, ty); if (!z || !zoneOpen(s, z)) return false; }
    else if (!inZ(STEIGER, tx, ty)) return false;
    for (var id in STATIONS) { var d = STATIONS[id]; if (d.soort !== 'schip' && staat(s, id) && inRecht(x, y, d, 0.02)) return false; }
    return true;
  }
  function beweeg(s, dt, inv) {
    var p = s.speler, dx = inv ? +inv.dx || 0 : 0, dy = inv ? +inv.dy || 0 : 0, l = Math.sqrt(dx * dx + dy * dy);
    if (!(l > 0.05)) { p.loopt = 0; return; }
    if (l > 1) { dx /= l; dy /= l; }
    var nx = p.x + dx * LOOPSNEL * dt, ny = p.y + dy * LOOPSNEL * dt, r = 0.28, bewoog = false;
    function vrij(x, y) { return kanLopen(s, x - r, y - r) && kanLopen(s, x + r, y - r) && kanLopen(s, x - r, y + r) && kanLopen(s, x + r, y + r); }
    if (vrij(nx, p.y)) { p.x = nx; bewoog = true; }
    if (vrij(p.x, ny)) { p.y = ny; bewoog = true; }
    p.richting = Math.atan2(dy, dx); p.loopt = bewoog ? 1 : 0;
  }

  // ---- wie kan wat gebruiken ----
  function neemtAan(s, id, item) {   // neemt gebouw id dit ding aan, en hoeveel plek is er nog
    if (!staat(s, id)) return 0;
    var d = STATIONS[id], b = s.st[id].bak[item] || 0, max = 0;
    if (d.soort === 'winkel') { if (d.koopt[item] !== undefined || (id === 'kraam' && item === 'brood' && s.extra.broodjes)) max = bakVan(s, id); }
    else if (d.soort === 'beeld') max = item === 'ring' && s.ring === 2 ? 1 : 0;
    else if (d.soort === 'schip') max = d.in[item] !== undefined && s.schip.fase === 'laden' ? d.in[item] : 0;
    else if (d.soort === 'werf') max = d.in[item] !== undefined && s.boten < BOOT_MAX ? bakVan(s, id) : 0;
    else if (d.in[item] !== undefined) max = bakVan(s, id);
    return Math.max(0, max - b);
  }
  function ruimteVoor(s, item) { var n = 0, iemand = false; for (var id in STATIONS) { var r = neemtAan(s, id, item); n += r; if (r > 0 || gebruikt(s, id, item)) iemand = true; } return { n: n, iemand: iemand }; }
  function gebruikt(s, id, item) { var d = STATIONS[id]; return staat(s, id) && ((d.in && d.in[item] !== undefined) || (d.koopt && d.koopt[item] !== undefined)); }
  function opRug(s, item) { var n = 0; for (var i = 0; i < s.rug.length; i++) if (s.rug[i] === item) n++; return n; }
  // mag je er nog een pakken? Nooit meer dan er ergens in kan (dan loop je niet vast met een volle rug); wat nog NERGENS in kan
  // (het gebouw staat er nog niet) pak je tot de helft van je rug, zodat er altijd plek blijft voor vis.
  function magPakken(s, item) {
    if (item === 'ring') return true;   // de ring past altijd, ook op een volle rug (anders sta je er voor altijd naast)
    if (s.rug.length >= s.draag) return false;
    var r = ruimteVoor(s, item), heb = opRug(s, item);
    return r.iemand ? heb < r.n : heb < Math.floor(s.draag / 2);
  }
  function afstand(a, x, y) { var dx = a.x - x, dy = a.y - y; return Math.sqrt(dx * dx + dy * dy); }

  // ---- wat de speler doet door ergens te STAAN: betalen, munten pakken, afgeven, oppakken ----
  function spelerHandel(s, dt, inv) {
    var p = s.speler, i, bewaar = inv && inv.bewaar > 0 && s.klaar.kraam ? inv.bewaar : 0;   // de eerste kraam mag altijd: zonder kraam verdien je niets
    // 1. op een geel vakje: de munten vliegen van je rug het vakje in en het bedrag telt af
    var pl = pads(s);
    for (i = 0; i < pl.length; i++) {
      var pd = pl[i], r = rest(s, pd);
      if (r <= 0 || !inRecht(p.x, p.y, pd, 0.1) || s.munten < 1) continue;
      var n = Math.min(r, Math.floor(s.munten), Math.max(1, Math.ceil(Math.max(14, pd.prijs / 1.6) * dt)));
      if (bewaar) { n = Math.min(n, Math.floor(s.munten) + Math.floor(s.kas) - bewaar); if (n < 1) continue; }   // Auto: wat jij wilt bewaren blijft liggen
      s.munten -= n; s.betaald[pd.id] = (s.betaald[pd.id] || 0) + n; meld(s, { soort: 'betaal', pad: pd.id, n: n });
      if (rest(s, pd) <= 0) bouw(s, pd);
      break;
    }
    // 1b. een voorwerp van het verhaal: loop erheen en je hebt het (het kost niets en houdt niets tegen)
    for (i = 0; i < VOORWERPEN.length; i++) { var vw = VOORWERPEN[i]; if (ligtEr(s, vw) && afstand(vw, p.x, p.y) < 1.5) vind(s, vw.id); }
    // 2. munten op de grond springen op je rug
    hopen(s).forEach(function (h) {
      if (h.n < 1 || afstand(h, p.x, p.y) > 1.35) return;
      var k = Math.min(Math.floor(h.n), Math.max(1, Math.ceil(Math.max(30, h.n * 4) * dt)));
      if (h.id === 'gift') s.gift -= k; else if (h.id === 'kas') s.kas -= k; else s.st[h.id].munten -= k;
      s.munten += k; meld(s, { soort: 'munt', van: h.id, n: k, x: h.x, y: h.y });
    });
    // 3. afgeven: sta je voor een gebouw, dan valt wat het aanneemt een voor een van je rug in de bak
    s.klok.geef -= dt;
    if (s.klok.geef <= 0 && s.rug.length) {
      for (var id in STATIONS) {
        if (!staat(s, id) || afstand(voorVan(id), p.x, p.y) > 1.55) continue;
        var gaf = false;
        for (i = s.rug.length - 1; i >= 0; i--) {
          var it = s.rug[i]; if (neemtAan(s, id, it) < 1) continue;
          s.rug.splice(i, 1); s.st[id].bak[it] = (s.st[id].bak[it] || 0) + 1; s.klok.geef = GEEF_S; s.tellers.gedragen++; gaf = true;
          meld(s, { soort: 'geef', item: it, naar: id });
          if (id === 'beeld') { s.ring = 3; s.einde = s.tijd; meld(s, { soort: 'einde' }); }
          break;
        }
        if (gaf) break;
      }
    }
    // 4. oppakken: wat een gebouw gemaakt heeft, de vis uit het krat van de boten, de ring; en anders van de bron waar je staat
    s.klok.pak -= dt;
    if (s.klok.pak > 0) return;
    var st = stapels(s);
    for (i = 0; i < st.length; i++) {
      var h = st[i]; if (h.n < 1 || afstand(h, p.x, p.y) > 1.3 || !magPakken(s, h.item)) continue;
      if (h.id === 'ring') { s.ring = 2; vind(s, 'ring'); } else neemStapel(s, h.id, 1);
      s.rug.push(h.item); s.klok.pak = PAK_S; meld(s, { soort: 'pak', item: h.item, x: h.x, y: h.y }); return;
    }
    for (i = 0; i < BRONNEN.length; i++) {
      var b = BRONNEN[i]; if (s.bron[i] < 1 || !zoneOpen(s, b.zone) || afstand(b, p.x, p.y) > 1.3 || !magPakken(s, b.item)) continue;
      if (b.groei) s.bron[i] -= 1; s.rug.push(b.item); s.klok.pak = b.pakS; meld(s, { soort: 'pak', item: b.item, x: b.x, y: b.y, bron: b.id }); return;
    }
  }
  // de muntstapels op de grond: het begingeschenk, en bij elke winkel wat er verkocht is (bij het schip: de handel)
  function hopen(s) {
    var uit = []; if (s.gift >= 1) uit.push({ id: 'gift', x: GIFT_PLEK.x, y: GIFT_PLEK.y, n: s.gift });
    if (s.kas >= 1) uit.push({ id: 'kas', x: KAS.x, y: KAS.y, n: s.kas });
    for (var id in STATIONS) if (staat(s, id) && s.st[id].munten >= 1) { var q = stapelVan(id); uit.push({ id: id, x: q.x, y: q.y, n: s.st[id].munten }); }
    return uit;
  }
  // de stapels spullen die je kunt oppakken: wat een maker af heeft, het viskrat van de boten, de ring op de kade
  function stapels(s) {
    var uit = [];
    for (var id in STATIONS) { var d = STATIONS[id]; if (d.soort === 'maker' && staat(s, id) && s.st[id].uit >= 1) { var q = stapelVan(id); uit.push({ id: id, item: d.uit, x: q.x, y: q.y, n: s.st[id].uit }); } }
    if (s.krat >= 1) uit.push({ id: 'krat', item: 'vis', x: KRAT.x, y: KRAT.y, n: s.krat });
    for (var k in s.oogst) if (s.oogst[k].krat >= 1) { var ov = OOGST_VAN[k]; uit.push({ id: 'o:' + k, item: plekVan(k).item, x: ov.krat.x, y: ov.krat.y, n: s.oogst[k].krat, bronkrat: true }); }
    if (s.hanze.keus === 2 && s.hanze.graan >= 1) uit.push({ id: 'hanze', item: 'graan', x: HANZE_PLEK.x, y: HANZE_PLEK.y, n: s.hanze.graan });
    if (s.ring === 1) uit.push({ id: 'ring', item: 'ring', x: RINGPLEK.x, y: RINGPLEK.y, n: 1 });
    return uit;
  }
  function neemStapel(s, id, n) { if (id.slice(0, 2) === 'o:') s.oogst[id.slice(2)].krat -= n; else if (id === 'krat') s.krat -= n; else if (id === 'hanze') s.hanze.graan -= n; else s.st[id].uit -= n; }
  // de ring ligt in een vis bij het viskrat op de kade, naast de oude visser (later: een matroos vangt hem aan boord)
  var KRAT = { x: 30.5, y: 45.4 }, RINGPLEK = { x: 36.4, y: 45.6 };

  var BELONING = 0.15;
  function nieuweWerker() { return { fase: 'kies', t: 0, duur: 0, item: null, n: 0, vx: 0, vy: 0, res: 0 }; }
  function werkLijst(s, id) { var q = s.st[id]; return q.werker ? [q.werker].concat(q.team) : []; }
  function bouw(s, pd, herbouw) {
    s.klaar[pd.id] = true; s.tellers.gebouwd++;
    if (pd.opent) s.klaar[pd.opent] = true;
    if (pd.bouwt) { s.klaar[pd.bouwt] = true; var v = voorVan(pd.bouwt), d = STATIONS[pd.bouwt]; if (inRecht(s.speler.x, s.speler.y, d, 0.3)) { s.speler.x = v.x; s.speler.y = v.y; } }
    if (pd.tas) s.draag = Math.max(s.draag, pd.tas);
    if (pd.werker) s.st[pd.werker].werker = nieuweWerker();
    if (pd.meer) s.st[pd.station].team.push(nieuweWerker());
    if (pd.snel) s.st[pd.station].snel = pd.snel;
    if (pd.sterk) s.st[pd.station].sterk = pd.sterk;
    if (pd.extra) s.extra[pd.extra] = true;
    if (pd.manager) s.mgr[pd.manager] = { fase: 'rust', t: 0, duur: 0, n: 0, bij: null };
    if (pd.oogst) s.oogst[pd.oogst] = { fase: 'rust', t: 0, duur: 0, werkS: 0, n: 0, bron: -1, krat: 0 };
    if (pd.bem && s.vloot[pd.boot]) { if (pd.bem === 'kap') s.vloot[pd.boot].kap = true; else if (s.vloot[pd.boot].mat.length < MAT_MAX) s.vloot[pd.boot].mat.push('hengel'); }
    meld(s, { soort: 'gebouwd', pad: pd.id });
    // 678/324: een stap van de hoofdlijn af = een beloning (vliegende munten op de pagina). Klein, zodat de balans blijft.
    if (!herbouw && pd.prijs > 0 && LIJN.indexOf(pd) >= 0) { var bel = Math.round(pd.prijs * BELONING); s.munten += bel; meld(s, { soort: 'beloning', pad: pd.id, n: bel }); }
    if (pd.opent && pd.opent !== 'vrouwtje') vertel(s, pd.opent);   // hoofdstuk zeven begint pas als de ring er is
    if (pd.id === 'winkel' && !s.stad) { s.stad = true; meld(s, { soort: 'stad' }); }   // het dorp is af: Stavoren krijgt stadsrechten
  }

  // ---- 678/318: EEN MEDEWERKER VOOR EEN FILMPJE (eigenaar: "ik wil nog een poppetje kunnen kopen voor een reclame").
  // Naast betalen met munten: kijk een filmpje en de medewerker komt. Alleen op een tik van de speler -- Auto doet dit nooit.
  // De eerlijke grens: EEN medewerker per filmpje, en daarna FILM_WACHT_S speeltijd wachten (de kern kent geen klok: speltijd).
  // Wat je al op het vakje betaald had krijg je terug. De pagina meldt dat het filmpje helemaal gekeken is; de kern beloont alleen.
  var FILM_WACHT_S = 600;
  function isMedewerker(pd) { return !!pd && (!!pd.werker || !!pd.manager || !!pd.oogst || !!pd.bem || pd.meer === TEAM_MAX); }   // de vierde werker van een plek ook via een filmpje
  function filmWacht(s) { return Math.max(0, s.film.vanaf - s.tijd); }
  function filmVakjes(s) { return pads(s).filter(function (pd) { return isMedewerker(pd) && rest(s, pd) > 0; }); }   // de vakjes waar een filmpje kan
  function filmKan(s, id) { return filmWacht(s) <= 0 && filmVakjes(s).some(function (pd) { return pd.id === id; }); }
  function filmBeloon(s, id) {   // alleen aanroepen als het filmpje helemaal gekeken is
    if (!filmKan(s, id)) return false; var pd = PAD[id], terug = Math.floor(s.betaald[id] || 0);
    if (terug > 0) s.munten += terug;
    s.betaald[id] = pd.prijs; s.film.n++; s.film.vanaf = s.tijd + FILM_WACHT_S; meld(s, { soort: 'film', pad: id, terug: terug }); bouw(s, pd, true);
    return true;
  }

  // ---- de gebouwen werken ----
  function stations(s, dt) {
    for (var id in STATIONS) {
      if (!staat(s, id)) continue;
      var d = STATIONS[id], q = s.st[id], k;
      if (d.soort === 'winkel') {
        var wat = null, prijs = 0;
        if (id === 'kraam' && s.extra.broodjes && q.bak.brood >= 1 && q.bak.rookvis >= 1) { wat = 'broodje'; prijs = BROOD_PRIJS; }
        else { for (k in d.koopt) if (q.bak[k] >= 1 && d.koopt[k] > prijs) { wat = k; prijs = d.koopt[k]; } }
        if (!wat) { q.klok = 0; continue; }
        q.klok += dt; if (q.klok < d.tijd) continue; q.klok = 0;
        if (wat === 'broodje') { q.bak.brood--; q.bak.rookvis--; } else q.bak[wat]--;
        q.munten += prijs; s.tellers.verkocht++; s.tellers.verdiend += prijs; meld(s, { soort: 'verkocht', bij: id, wat: wat, n: prijs });
      } else if (d.soort === 'maker' || d.soort === 'werf') {
        var kan = d.soort === 'werf' ? s.boten < BOOT_MAX : q.uit < bakVan(s, id);
        for (k in d.in) if (!(q.bak[k] >= d.in[k])) kan = false;
        if (!kan) { q.klok = 0; continue; }
        q.klok += dt; if (q.klok < d.tijd) continue; q.klok = 0;
        for (k in d.in) q.bak[k] -= d.in[k];
        if (d.soort === 'werf') { s.boten++; s.vloot.push(nieuweBoot()); meld(s, { soort: 'boot', n: s.boten }); } else { q.uit++; meld(s, { soort: 'gemaakt', bij: id, item: d.uit }); }
      } else if (d.soort === 'schip') {
        if (s.schip.fase === 'laden') {
          var vol = true; for (k in d.in) if (!(q.bak[k] >= d.in[k])) vol = false;
          if (vol) { for (k in d.in) q.bak[k] = 0; s.schip.fase = 'weg'; s.schip.t = 0; meld(s, { soort: 'vaart' }); }
        } else {
          s.schip.t += dt;
          if (s.schip.t >= REIS_S) {
            s.schip.fase = 'laden'; s.schip.t = 0; s.schip.reizen++; q.munten += HANDEL; s.tellers.verdiend += HANDEL; meld(s, { soort: 'terug', n: HANDEL, reis: s.schip.reizen });
            s.hanze.graan = Math.min(HANZE_MAX, s.hanze.graan + HANZE_GRAAN);
            if (s.hanze.keus === 0) { s.hanze.keus = 1; meld(s, { soort: 'keus' }); }
          }
        }
      }
    }
    if (s.ring === 0 && s.schip.reizen >= REIZEN_RING && s.hanze.keus === 2) { s.ring = 1; meld(s, { soort: 'ring' }); vertel(s, 'vrouwtje'); }
    // de bronnen groeien terug; de boten vullen het krat op de kade
    for (var i = 0; i < BRONNEN.length; i++) if (BRONNEN[i].groei && s.bron[i] < BRONNEN[i].max) s.bron[i] = Math.min(BRONNEN[i].max, s.bron[i] + BRONNEN[i].groei * dt);
  }

  // ---- de vloot ----
  function nieuweBoot() { return { kap: false, mat: [], grond: 'kust', naar: 'kust', fase: 'kade', t: 0, duur: 0, ruim: 0, los: 0, lt: 0, ld: 0, n: 0 }; }
  function grondPlek(i, g) { var q = GROND[g]; return { x: q.x + q.dx * i, y: q.y }; }
  // de vaarweg van de ligplaats naar de visgrond: eerst recht van de wal af, dan (voor de Zuiderzee) om de pier heen
  function vaarweg(i, g) { var l = LIGPLEK[i], q = GROND[g]; return [{ x: l.x, y: l.y }, { x: l.x, y: q.via.length ? 52.6 : 50.4 }].concat(q.via, [grondPlek(i, g)]); }
  function wegLengte(w) { var n = 0; for (var i = 1; i < w.length; i++) n += Math.hypot(w[i].x - w[i - 1].x, w[i].y - w[i - 1].y); return n; }
  function opWeg(w, f) {
    var tot = wegLengte(w), doel = Math.max(0, Math.min(1, f)) * tot, n = 0;
    for (var i = 1; i < w.length; i++) { var d = Math.hypot(w[i].x - w[i - 1].x, w[i].y - w[i - 1].y); if (n + d >= doel || i === w.length - 1) { var k = d > 0 ? Math.min(1, (doel - n) / d) : 0; return { x: w[i - 1].x + (w[i].x - w[i - 1].x) * k, y: w[i - 1].y + (w[i].y - w[i - 1].y) * k, richting: Math.atan2(w[i].y - w[i - 1].y, w[i].x - w[i - 1].x) }; } n += d; }
    return { x: w[0].x, y: w[0].y, richting: 0 };
  }
  function vangstPerTel(b, g) { var n = 0; b.mat.forEach(function (m) { n += METHODE[m].vangst[g]; }); return n; }
  // waarom vaart hij niet: geen kapitein, geen matroos, of geen van de matrozen heeft tuig dat op die visgrond werkt
  function bootMist(s, i) { var b = s.vloot[i]; if (!b) return null; return !b.kap ? 'kapitein' : !b.mat.length ? 'matroos' : vangstPerTel(b, b.grond) <= 0 ? 'tuig' : null; }
  // lossen: van de plank over de wal naar het viskrat op de kade
  function losWeg(i) { var l = LIGPLEK[i]; return [{ x: l.x - 0.2, y: 46.55 }, { x: KRAT.x - 0.85, y: 46.55 }, { x: KRAT.x - 0.85, y: 46.0 }]; }
  // VOORRANG: de vaarwegen kruisen elkaar. Een boot wacht even als hij een lagere nummer die vaart of vist te dicht nadert (nooit
  // een boot aan de kade: die kan lang blijven liggen). Alleen voor een LAGER nummer, dus er zijn nooit twee die op elkaar wachten.
  var VOORRANG_M = 2.4;
  function geefVoorrang(s, i) {
    var p = bootPos(s, i);
    for (var j = 0; j < i; j++) { var f = s.vloot[j].fase; if (f !== 'uit' && f !== 'vist' && f !== 'terug') continue; var q = bootPos(s, j); if (Math.hypot(p.x - q.x, p.y - q.y) < VOORRANG_M) return true; }
    return false;
  }
  // 678/386: hoeveel deze boot nu opschuift: gewoon verder; stil als verder varen hem dichter bij een boot met voorrang brengt; en
  // ACHTERUIT als die boot toch op hem afkomt en achteruit de afstand groter maakt (geven is ook ruimte maken)
  function voorrangStap(s, i, dt) {
    var b = s.vloot[i], t0 = b.t, p = bootPos(s, i), stap = dt, kan = true, nood = false;
    function op(t) { b.t = Math.max(0, Math.min(b.duur, t)); var q = bootPos(s, i); b.t = t0; return q; }
    var voor = op(t0 + 0.3), achter = op(t0 - 0.3);
    for (var j = 0; j < i; j++) { var f = s.vloot[j].fase; if (f !== 'uit' && f !== 'vist' && f !== 'terug') continue; var q = bootPos(s, j), d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d >= VOORRANG_M || Math.hypot(voor.x - q.x, voor.y - q.y) > d) continue;
      stap = 0; if (d < VOORRANG_M * 0.85) nood = true; if (Math.hypot(achter.x - q.x, achter.y - q.y) <= d) kan = false; }
    return stap === 0 && nood && kan ? -Math.min(dt, t0) : stap;
  }
  function vloot(s, dt) {
    for (var i = 0; i < s.vloot.length; i++) {
      var b = s.vloot[i];
      if (b.fase === 'kade') {
        if (b.ruim >= 1) { b.fase = 'lost'; b.los = 0; continue; }
        if (bootMist(s, i)) continue;
        b.naar = b.grond; b.duur = wegLengte(vaarweg(i, b.naar)) / BOOT_SNEL; b.t = 0; b.fase = 'uit'; meld(s, { soort: 'bootuit', boot: i, grond: b.naar });
      } else if (b.fase === 'uit') { b.t += voorrangStap(s, i, dt); if (b.t >= b.duur) { b.t = 0; b.fase = 'vist'; } }
      else if (b.fase === 'vist') {
        b.t += dt; b.ruim = Math.min(RUIM, b.ruim + vangstPerTel(b, b.naar) * dt);
        if (b.ruim >= RUIM || b.t >= VIST_MAX_S) { b.t = 0; b.fase = 'terug'; }
      } else if (b.fase === 'terug') { b.t += voorrangStap(s, i, dt); if (b.t >= b.duur) { b.t = 0; b.fase = 'kade'; meld(s, { soort: 'bootterug', boot: i, n: Math.floor(b.ruim) }); } }
      else if (b.fase === 'lost') {
        if (b.los === 0) {   // een nieuwe ronde: elke matroos (en anders de kapitein) pakt een krat van het dek
          var n = Math.min(LOS_DRAAGT * Math.max(1, b.mat.length), Math.floor(b.ruim));
          if (n < 1) { b.fase = 'kade'; continue; }   // een halve vis blijft in het ruim voor de volgende reis: er gaat niets verloren
          if (KRAT_MAX - Math.floor(s.krat) < 1) continue;   // het krat op de kade is vol: wachten aan boord
          b.ruim -= n; b.n = n; b.los = 1; b.lt = 0; b.ld = Math.max(1.6, 2 * wegLengte(losWeg(i)) / LOS_SNEL);
        }
        b.lt += dt;
        if (b.los === 1 && b.lt >= b.ld / 2) {   // bij het krat: leg erin wat erin past; de rest houdt hij vast tot er plek is
          var past = Math.min(b.n, KRAT_MAX - Math.floor(s.krat));
          if (past >= 1) { s.krat += past; b.n -= past; meld(s, { soort: 'bootlos', boot: i, n: past }); }
          if (b.n > 0) b.lt = b.ld / 2; else b.los = 2;
        }
        if (b.los === 2 && b.lt >= b.ld) { b.los = 0; b.lt = 0; }
      }
    }
  }
  // waar de boot is en wat je aan boord ziet. dek: de kapitein en de matrozen, elk met zijn tuig; wal: wie er met een krat over de wal loopt
  function bootPos(s, i) {
    var b = s.vloot[i]; if (!b) return null; var l = LIGPLEK[i], p = { x: l.x, y: l.y, richting: 0 }, vaart = b.fase === 'uit' || b.fase === 'terug';
    if (vaart) { var w = vaarweg(i, b.naar), f = b.duur > 0 ? Math.min(1, b.t / b.duur) : 1; p = opWeg(w, b.fase === 'uit' ? f : 1 - f); if (b.fase === 'terug') p.richting += Math.PI;
      // bij de ligplaats draait hij rustig bij: langs de wal, nooit met de boeg of het hek over de kade
      var dl = Math.hypot(p.x - l.x, p.y - l.y); if (dl < DRAAI_M) p.richting = Math.atan2(Math.sin(p.richting), Math.cos(p.richting)) * dl / DRAAI_M; }
    else if (b.fase === 'vist') { var g = grondPlek(i, b.naar); p = { x: g.x, y: g.y, richting: 0 }; }
    var wal = [];
    if (b.fase === 'lost' && b.los > 0) {
      var lw = losWeg(i), fl = Math.min(1, b.lt / (b.ld / 2)), heen = b.los === 1, dragers = Math.max(1, b.mat.length), per = Math.ceil(b.n / dragers);
      for (var j = 0; j < dragers; j++) { var fj = heen ? Math.max(0, fl - j * 0.08) : Math.min(1, 2 - Math.min(2, b.lt / (b.ld / 2)) + j * 0.08), q = opWeg(lw, fj); wal.push({ x: q.x, y: q.y, richting: heen ? q.richting : q.richting + Math.PI, n: heen ? Math.max(0, Math.min(per, b.n - j * per)) : 0, loopt: !(heen && fj >= 1 && b.n > 0) }); }
    }
    return { x: p.x, y: p.y, richting: p.richting, fase: b.fase, vaart: vaart, vist: b.fase === 'vist', grond: b.fase === 'kade' || b.fase === 'lost' ? b.grond : b.naar, ruim: Math.floor(b.ruim), kap: b.kap, mat: b.mat.slice(), wal: wal, plank: !vaart && b.fase !== 'vist', mist: bootMist(s, i) };
  }
  // de keuzes van de speler: de visgrond van een boot (geldt vanaf de volgende reis), en het tuig van een matroos
  function zetGrond(s, i, g) { var b = s.vloot[i]; if (!b || !GROND[g]) return false; b.grond = g; return true; }
  function zetMethode(s, i, j, m) { var b = s.vloot[i]; if (!b || !METHODE[m] || j !== Math.floor(j) || j < 0 || j >= b.mat.length) return false; b.mat[j] = m; return true; }
  // de kaart van een boot: naam, wie er aan boord is, waar hij vist, en hoe goed elk tuig daar past (0 tot 4 vissen)
  function bootKaart(s, i) {
    var b = s.vloot[i]; if (!b) return null;
    return { boot: i, naam: BOOTNAAM[i], fase: b.fase, grond: b.grond, naar: b.naar, ruim: Math.floor(b.ruim), ruimMax: RUIM, mist: bootMist(s, i),
      kap: b.kap ? { naam: BEM[i * 3].wie } : null,
      mat: b.mat.map(function (m, j) { return { naam: BEM[i * 3 + 1 + j].wie, methode: m, vissen: vissen(m, b.grond) }; }),
      gronden: VISGROND.map(function (g) { return { id: g.id, naam: g.naam, ik: g.ik, gekozen: g.id === b.grond, tel: Math.round(wegLengte(vaarweg(i, g.id)) / BOOT_SNEL) }; }),
      methoden: METHODEN.map(function (m) { return { id: m, naam: METHODE[m].naam, ik: METHODE[m].ik, vissen: vissen(m, b.grond) }; }) };
  }

  // ---- waar haal je iets: een stapel die klaarligt, anders de bron, anders het gebouw dat het maakt (en wat DAT mist) ----
  function maakt(item) { for (var id in STATIONS) if (STATIONS[id].soort === 'maker' && STATIONS[id].uit === item) return id; return null; }
  function haal(s, item, diep) {
    var i, st = stapels(s);
    for (i = 0; i < st.length; i++) if (st[i].item === item && st[i].n >= (st[i].bronkrat ? KRAT_GENOEG : 1)) return { x: st[i].x, y: st[i].y, item: item, stapel: st[i].id };
    var best = null;
    for (i = 0; i < BRONNEN.length; i++) { var b = BRONNEN[i]; if (b.item !== item || !zoneOpen(s, b.zone)) continue; if (!best || s.bron[i] > best.v) best = { x: b.x, y: b.y, item: item, bron: i, v: s.bron[i] }; }
    if (best && s.bron[best.bron] < 1) for (i = 0; i < st.length; i++) if (st[i].item === item && st[i].n >= 1) return { x: st[i].x, y: st[i].y, item: item, stapel: st[i].id };   // de bron is leeg: dan het krat, ook voor een
    if (best) return best;
    var m = maakt(item); if (!m || !staat(s, m) || (diep || 0) > 4) return null;
    var d = STATIONS[m], q = s.st[m];
    for (var k in d.in) if (!(q.bak[k] >= d.in[k])) { if (opRug(s, k) > 0) { var v = voorVan(m); return { x: v.x, y: v.y, item: k, breng: m }; } return haal(s, k, (diep || 0) + 1); }
    var v2 = voorVan(m); return { x: v2.x, y: v2.y, item: item, wacht: m };
  }

  // ---- de weg van A naar B over tegels waar je kunt lopen (voor de arbeiders en voor de stippen van de gele pijl) ----
  var routeCache = {}, routeStand = '';
  function looptegel(s, d) {   // de dichtste tegel bij een punt waar je kunt staan
    if (kanLopen(s, d.x, d.y)) return { x: d.x, y: d.y };
    var b = null;
    for (var yy = -2; yy <= 2; yy++) for (var xx = -2; xx <= 2; xx++) { var px = Math.floor(d.x) + xx + 0.5, py = Math.floor(d.y) + yy + 0.5; if (!kanLopen(s, px, py)) continue; var dd = (px - d.x) * (px - d.x) + (py - d.y) * (py - d.y); if (!b || dd < b.dd) b = { x: px, y: py, dd: dd }; }
    return b ? { x: b.x, y: b.y } : null;
  }
  function route(s, van, naar) {   // een lijst punten (tegelmiddens) van "van" naar "naar"; null als er geen weg is
    var st = Object.keys(s.klaar).length + ''; if (st !== routeStand) { routeStand = st; routeCache = {}; }
    var a = looptegel(s, van), b = looptegel(s, naar); if (!a || !b) return null;
    var sx = Math.floor(a.x), sy = Math.floor(a.y), tx = Math.floor(b.x), ty = Math.floor(b.y), sl = sx + ',' + sy + '>' + tx + ',' + ty;
    if (routeCache[sl] !== undefined) return routeCache[sl];
    var v = new Int32Array(B * H), rij = [ty * B + tx], uit = null; for (var q = 0; q < v.length; q++) v[q] = -1; v[rij[0]] = rij[0];
    for (var k = 0; k < rij.length; k++) {
      var c = rij[k], cx = c % B, cy = (c - cx) / B; if (cx === sx && cy === sy) break;
      for (var r = 0; r < 4; r++) { var nx = cx + (r === 0 ? 1 : r === 1 ? -1 : 0), ny = cy + (r === 2 ? 1 : r === 3 ? -1 : 0), n = ny * B + nx; if (nx < 0 || ny < 0 || nx >= B || ny >= H || v[n] >= 0 || !kanLopen(s, nx + 0.5, ny + 0.5)) continue; v[n] = c; rij.push(n); }
    }
    var c2 = sy * B + sx;
    if (v[c2] >= 0) { uit = [{ x: sx + 0.5, y: sy + 0.5 }]; for (var i = 0; i < B * H && v[c2] !== c2; i++) { c2 = v[c2]; uit.push({ x: (c2 % B) + 0.5, y: Math.floor(c2 / B) + 0.5 }); } }
    routeCache[sl] = uit; return uit;
  }
  function routeLengte(r) { return r ? Math.max(1, r.length - 1) : 0; }
  function opRoute(r, f) {   // het punt op fractie f van de route, en de kijkrichting daar
    if (!r || r.length < 2) return r && r[0] ? { x: r[0].x, y: r[0].y, richting: 0 } : null;
    var p = Math.max(0, Math.min(1, f)) * (r.length - 1), i = Math.min(r.length - 2, Math.floor(p)), g = p - i, a = r[i], b = r[i + 1];
    return { x: a.x + (b.x - a.x) * g, y: a.y + (b.y - a.y) * g, richting: Math.atan2(b.y - a.y, b.x - a.x) };
  }

  // ---- de arbeiders: per gebouw een die haalt wat het gebouw nodig heeft. Hij loopt echt over de weg heen en terug, alleen als er
  // iets te dragen is; ver weg neemt hij een handkar (dan draagt hij meer). Wat hij draagt zie je (de pagina tekent de stapel). ----
  function werkers(s, dt) {
    for (var id in STATIONS) {
      if (!staat(s, id)) continue;
      var lijst = werkLijst(s, id);
      for (var wj = 0; wj < lijst.length; wj++) werkEen(s, id, lijst[wj], lijst, dt);
    }
  }
  // wat de ANDERE werkers van dit gebouw al onderweg hebben (of hebben gereserveerd): daar is dus geen plek meer voor
  function onderweg(lijst, w, it) { var n = 0; lijst.forEach(function (x) { if (x !== w && x.item === it) { if (x.fase === 'terug') n += x.n; else if (x.fase === 'heen') n += x.res || 0; } }); return n; }
  // wat de anderen al van een stapel of een bron halen
  function gereserveerd(lijst, w) { var r = {}; lijst.forEach(function (x) { if (x !== w && x.fase === 'heen' && x.res > 0) { var k = (x.stapel ? 's' + x.stapel : 'b' + x.bron) + '|' + x.item; r[k] = (r[k] || 0) + x.res; } }); return r; }
  function werkEen(s, id, w, lijst, dt) {
    var tempo = 1 + SNEL_PER_TRAP * s.st[id].snel, extraDraag = STERK_PER_TRAP * s.st[id].sterk;
    var d = STATIONS[id], q = s.st[id], v = voorVan(id);
    if (w.fase === 'kies') {
      if (w.pauze > 0) { w.pauze -= dt; return; }   // 678/386: even uitblazen na het afleveren
      var wil = Object.keys(d.in || d.koopt).concat(id === 'kraam' && s.extra.broodjes ? ['brood'] : []), beste = null;
      wil.forEach(function (it) {
        var plek = neemtAan(s, id, it) - onderweg(lijst, w, it); if (plek < 1) return;
        var h = werkHaal(s, it, gereserveerd(lijst, w)); if (!h) return;
        var vol = (q.bak[it] || 0) / Math.max(1, (d.in && d.in[it]) || 1);
        if (!beste || vol < beste.vol) beste = { it: it, h: h, vol: vol };
      });
      if (!beste) return;
      var r = route(s, v, beste.h); if (!r) return;
      w.item = beste.it; w.vx = beste.h.x; w.vy = beste.h.y; w.bron = beste.h.bron === undefined ? -1 : beste.h.bron; w.stapel = beste.h.stapel || null; w.lang = routeLengte(r);
      w.voertuig = voertuigVoor(s, id, w.lang); w.kar = !!w.voertuig; w.duur = Math.max(0.6, w.lang / (RIJDT[w.voertuig || 'voet'] * tempo)); w.res = Math.max(0, Math.min(DRAAGT[w.voertuig || 'voet'] + extraDraag, neemtAan(s, id, beste.it) - onderweg(lijst, w, beste.it))); w.t = 0; w.n = 0; w.fase = 'heen';
    } else if (w.fase === 'heen') {
      w.t += dt; if (w.t < w.duur) return;
      // hij laadt wat er in zijn wagen (of op zijn rug) past en wat het gebouw nog kan hebben: van het hele veld, of van de stapel
      var wil2 = Math.max(0, Math.min(DRAAGT[w.voertuig || 'voet'] + extraDraag, neemtAan(s, id, w.item) - onderweg(lijst, w, w.item))), n = 0;
      if (w.bron >= 0) n = oogst(s, w.bron, wil2);
      else { var ligt = stapels(s).filter(function (x) { return x.id === w.stapel && x.item === w.item; })[0]; n = ligt ? Math.min(wil2, Math.floor(ligt.n)) : 0; if (n > 0) neemStapel(s, w.stapel, n); }
      // niets te halen: hij wacht even bij de stapel (anders loopt hij een lange weg voor niets en pakt een ander het weg)
      if (n < 1 && (w.wacht = (w.wacht || 0) + dt) < WERKER_WACHT) return;
      w.wacht = 0; w.n = Math.max(0, n); w.res = 0; w.t = 0; w.fase = 'terug';
    } else {
      w.t += dt; if (w.t < w.duur) return;
      if (w.n > 0) { q.bak[w.item] = (q.bak[w.item] || 0) + Math.min(w.n, neemtAan(s, id, w.item)); meld(s, { soort: 'werker', bij: id, item: w.item, n: w.n }); }
      w.n = 0; w.fase = 'kies'; w.pauze = RUST_S;
    }

  }
  // welk voertuig: te voet dichtbij, een handkar ver weg; met een manager in de zone een vorkheftruck dichtbij en een vrachtwagen ver weg
  function voertuigVoor(s, id, lang) { var ver = lang >= KAR_VANAF; return manager(s, STATIONS[id].zone) ? (ver ? 'vrachtwagen' : 'heftruck') : (ver ? 'kar' : null); }
  // oogsten: van de bron waar hij staat, en dan van de andere van dezelfde soort in die zone (een boom geeft maar drie stammen)
  function oogst(s, bi, n) {
    var b = BRONNEN[bi], kreeg = 0; if (!b.groei) return Math.max(0, n);
    var lijst = [bi]; for (var i = 0; i < BRONNEN.length; i++) if (i !== bi && BRONNEN[i].item === b.item && BRONNEN[i].zone === b.zone) lijst.push(i);
    lijst.forEach(function (k) { var m = Math.min(n - kreeg, Math.floor(s.bron[k])); if (m > 0) { s.bron[k] -= m; kreeg += m; } });
    if (b.item === 'melk' && kreeg > 0) mestErbij(s, kreeg * MEST_PER_MELK);   // de kringloop: melken geeft mest
    return kreeg;
  }
  function mestErbij(s, n) {   // de mest valt op de mesthopen (de leegste eerst); een hoop is vol bij zijn maximum
    for (var i = 0; i < BRONNEN.length && n > 0; i++) if (BRONNEN[i].item === 'mest') { var kan = Math.max(0, BRONNEN[i].max - s.bron[i]), m = Math.min(kan, n); s.bron[i] += m; n -= m; }
  }
  function werkHaal(s, item, res) {
    res = res || {};   // waar een arbeider dit haalt: een stapel met voorraad, anders de bron met de meeste voorraad
    var st = stapels(s), i;
    for (i = 0; i < st.length; i++) if (st[i].item === item && st[i].n - (res['s' + st[i].id + '|' + item] || 0) >= (st[i].bronkrat ? OOGST_DRAAGT : 1) && st[i].id !== 'ring') return { x: st[i].x, y: st[i].y, stapel: st[i].id, voorraad: st[i].n };
    var best = null;
    for (i = 0; i < BRONNEN.length; i++) { var b = BRONNEN[i]; var vrij = s.bron[i] - (res['b' + i + '|' + item] || 0); if (b.item !== item || !zoneOpen(s, b.zone) || vrij < 1) continue; if (!best || vrij > best.voorraad) best = { x: b.x, y: b.y, bron: i, voorraad: vrij }; }
    return best;
  }
  function werkerPos(s, id, jj) {   // waar de arbeider nu loopt, wat hij draagt, en of hij een kar heeft. Hij houdt rechts. jj: welke van het gebouw (0 = de eerste)
    jj = jj || 0; var w = jj ? s.st[id].team[jj - 1] : s.st[id].werker; if (!w || !staat(s, id)) return null; var v = voorVan(id);
    if (w.fase === 'kies') return { x: v.x - 1.0 - 0.55 * jj, y: v.y + 0.3, loopt: false, item: null, n: 0, richting: -Math.PI / 2, kar: false, voertuig: null, rust: true, doet: w.pauze > 0 ? 'lost' : 'rust' };
    var r = route(s, v, { x: w.vx, y: w.vy }), f = Math.min(1, w.t / w.duur), p = opRoute(r, w.fase === 'heen' ? f : 1 - f);
    if (!p) return { x: v.x - 1.0 - 0.55 * jj, y: v.y + 0.3, loopt: false, item: null, n: 0, richting: -Math.PI / 2, kar: false, voertuig: null, rust: true };
    var ri = w.fase === 'heen' ? p.richting : p.richting + Math.PI;
    // een eigen baan: een wagen rijdt vlak rechts van het midden, wie loopt houdt de rand. Nooit meer dan een halve tegel opzij:
    // dan blijft hij op zijn tegel (op de steiger van twee breed loopt niemand over het water).
    var baan = (w.voertuig ? [0.2, 0.05, 0.3, 0.12] : [0.42, 0.22, 0.32, 0.12])[jj];
    return { x: p.x - Math.sin(ri) * baan, y: p.y + Math.cos(ri) * baan, loopt: !(w.fase === 'heen' && f >= 1), wacht: w.fase === 'heen' && f >= 1, doet: w.fase === 'terug' ? 'brengt' : (f >= 1 ? 'wacht' : 'haalt'), wil: w.item, item: w.fase === 'terug' ? w.item : null, n: w.fase === 'terug' ? w.n : 0, richting: ri, kar: !!w.voertuig, voertuig: w.voertuig || null, rust: false };
  }

  // ---- DE BRONMEDEWERKERS (678/318). De hengelaar staat op de steiger en vangt om de twee tellen een vis. De anderen lopen van hun
  // krat naar de volste boom (halm, schaap), werken daar even, en dragen het terug. Zit het krat vol, dan rust hij. ----
  function plekVan(k) { for (var i = 0; i < BRONPLEK.length; i++) if (BRONPLEK[i].id === k) return BRONPLEK[i]; return null; }
  function oogsters(s, dt) {
    for (var k in s.oogst) {
      var o = s.oogst[k], def = OOGST_VAN[k], bp = plekVan(k), vol = o.krat >= KRAT_BRON;
      if (def.sta) { if (vol) { o.t = 0; continue; } o.t += dt; if (o.t >= HENGEL_S) { o.t -= HENGEL_S; o.krat = Math.min(KRAT_BRON, o.krat + 1); meld(s, { soort: 'oogst', bij: k, item: bp.item, n: 1 }); } continue; }
      if (o.fase === 'rust') {
        if (vol) continue; var best = -1;
        for (var i = 0; i < BRONNEN.length; i++) if (bronPlek(BRONNEN[i]) === bp && s.bron[i] >= 1 && (best < 0 || s.bron[i] > s.bron[best])) best = i;
        if (best < 0) continue; var r = route(s, def.krat, BRONNEN[best]); if (!r) continue;
        o.bron = best; o.duur = Math.max(0.5, routeLengte(r) / OOGST_SNEL); o.t = 0; o.n = 0; o.fase = 'heen';
      } else if (o.fase === 'heen') {
        o.t += dt; if (o.t < o.duur) continue;
        o.n = oogst(s, o.bron, Math.max(0, Math.min(OOGST_DRAAGT, KRAT_BRON - Math.floor(o.krat)))); o.werkS = Math.max(0.6, o.n * BRONNEN[o.bron].pakS * 1.5); o.t = 0; o.fase = 'werk';
      } else if (o.fase === 'werk') { o.t += dt; if (o.t >= o.werkS) { o.t = 0; o.fase = 'terug'; } }
      else { o.t += dt; if (o.t < o.duur) continue; o.krat = Math.min(KRAT_BRON, o.krat + o.n); if (o.n > 0) meld(s, { soort: 'oogst', bij: k, item: bp.item, n: o.n }); o.n = 0; o.fase = 'rust'; }
    }
  }
  function oogsterPos(s, k) {   // waar hij is, wat hij draagt, en of hij aan het werk is (hengelen, hakken, maaien, scheren)
    var o = s.oogst[k]; if (!o) return null; var def = OOGST_VAN[k], bp = plekVan(k);
    if (def.sta) return { x: def.sta.x, y: def.sta.y, richting: Math.PI / 2, loopt: false, werkt: o.krat < KRAT_BRON, item: bp.item, n: 0, rust: o.krat >= KRAT_BRON };
    var thuis = { x: def.krat.x + 0.9, y: def.krat.y, richting: Math.PI / 2, loopt: false, werkt: false, item: bp.item, n: 0, rust: true };
    if (o.fase === 'rust' || o.bron < 0) return thuis;
    var b = BRONNEN[o.bron], r = route(s, def.krat, b); if (!r) return thuis;
    if (o.fase === 'werk') { var e = r[r.length - 1]; return { x: e.x, y: e.y, richting: Math.atan2(b.y - e.y, b.x - e.x) || 0, loopt: false, werkt: true, item: bp.item, n: 0, rust: false }; }
    var f = Math.min(1, o.t / o.duur), p = opRoute(r, o.fase === 'heen' ? f : 1 - f), ri = o.fase === 'heen' ? p.richting : p.richting + Math.PI;
    return { x: p.x - Math.sin(ri) * 0.3, y: p.y + Math.cos(ri) * 0.3, richting: ri, loopt: true, werkt: false, item: bp.item, n: o.fase === 'terug' ? o.n : 0, rust: false };
  }
  // DRAAIT DEZE ZONE VANZELF? Ja als alles wat erin staat een medewerker heeft: elk gebouw zijn arbeider, elke bron zijn
  // medewerker, en de zone zijn manager. Dan hoef jij er niets meer te doen.
  function zoneVanzelf(s, zone) {
    if (!zoneOpen(s, zone)) return false; var iets = false, id;
    for (id in STATIONS) if (STATIONS[id].zone === zone && WERKER_WIE[id]) { if (!staat(s, id) || !s.st[id].werker) return false; iets = true; }
    for (var k in OOGST_VAN) { var bz = plekVan(k).zone === 'weide' ? 'dorp' : plekVan(k).zone === 'koeienwei' ? 'land' : plekVan(k).zone; if (bz === zone) { if (!s.oogst[k]) return false; iets = true; } }
    if (zone === 'werf') for (var i = 0; i < s.vloot.length; i++) { if (!s.vloot[i].kap || s.vloot[i].mat.length < MAT_MAX) return false; iets = true; }   // elke boot die er ligt heeft zijn hele bemanning
    if (MGR_WIE[zone]) { if (!manager(s, zone)) return false; iets = true; }
    return iets;
  }

  // ---- DE MANAGERS: hij loopt van zijn plek naar de winkel met de meeste munten, draagt ze naar de kas, en loopt terug ----
  function mgrPlek(zone) { var p = PAD['m-' + zone]; return { x: p.x + p.w / 2, y: p.y + p.h / 2 }; }
  function mgrBeen(s, m, van, naar, fase) { var r = route(s, van, naar); if (!r) return false; m.ax = van.x; m.ay = van.y; m.bx = naar.x; m.by = naar.y; m.duur = Math.max(0.6, routeLengte(r) / MGR_SNEL); m.t = 0; m.fase = fase; return true; }
  function managers(s, dt) {
    for (var z in s.mgr) {
      var m = s.mgr[z];
      if (m.fase === 'rust') {
        var beste = null; for (var id in STATIONS) if (STATIONS[id].zone === z && staat(s, id) && s.st[id].munten >= MGR_VANAF && (!beste || s.st[id].munten > s.st[beste].munten)) beste = id;
        if (beste && mgrBeen(s, m, mgrPlek(z), stapelVan(beste), 'heen')) m.bij = beste;
        continue;
      }
      m.t += dt; if (m.t < m.duur) continue;
      if (m.fase === 'heen') {
        m.n = Math.floor(s.st[m.bij].munten); s.st[m.bij].munten -= m.n; if (m.n > 0) meld(s, { soort: 'mgrpak', zone: z, bij: m.bij, n: m.n });
        if (!mgrBeen(s, m, stapelVan(m.bij), m.n > 0 ? KAS : mgrPlek(z), m.n > 0 ? 'breng' : 'terug')) { s.kas += m.n; m.n = 0; m.fase = 'rust'; }
      } else if (m.fase === 'breng') {
        s.kas += m.n; meld(s, { soort: 'kas', zone: z, n: m.n }); m.n = 0;
        if (!mgrBeen(s, m, KAS, mgrPlek(z), 'terug')) m.fase = 'rust';
      } else m.fase = 'rust';
    }
  }
  function managerPos(s, zone) {   // waar de manager van een zone nu is, en hoeveel munten hij draagt
    var m = s.mgr[zone]; if (!m) return null; var pl = mgrPlek(zone);
    if (m.fase === 'rust') return { x: pl.x, y: pl.y, loopt: false, n: 0, richting: Math.PI / 2, rust: true };
    var r = route(s, { x: m.ax, y: m.ay }, { x: m.bx, y: m.by }), p = opRoute(r, Math.min(1, m.t / m.duur));
    if (!p) return { x: pl.x, y: pl.y, loopt: false, n: 0, richting: Math.PI / 2, rust: true };
    return { x: p.x - Math.sin(p.richting) * 0.42, y: p.y + Math.cos(p.richting) * 0.42, loopt: true, n: m.fase === 'breng' ? m.n : 0, richting: p.richting, rust: false };
  }

  // ---- AUTO MET EEN GRENS (678/317: EEN knop, zoals in de oude wereld). Staat Auto aan, dan speelt het poppetje zelf (hij volgt
  // de gele pijl: vissen, dragen, verkopen, het volgende vakje betalen), en zodra er managers zijn betaalt ook de kas zelf vakjes.
  // Altijd blijft liggen wat JIJ wilt bewaren: de grens telt over al je munten samen (op je rug en in de kas). De kas betaalt een
  // vakje alleen in zijn geheel. Sleept de speler zelf, dan zet de pagina Auto uit. ----
  function kanAuto(s) { return Object.keys(s.mgr).length > 0; }   // is er een kas (een manager die hem vult)
  function zetAuto(s, aan, grens) {
    if (grens !== undefined && AUTO_GRENZEN.indexOf(grens) >= 0) s.auto.grens = grens;
    if (aan !== undefined) s.auto.aan = !!aan;
    return s.auto;
  }
  // wat het poppetje doet als Auto aan staat: naar de gele pijl lopen (over de weg), en bij de schipper het graan aannemen
  function autoInvoer(s) {
    var inv = { dx: 0, dy: 0, bewaar: s.auto.grens }, d = doel(s, { bewaar: s.auto.grens }), p = s.speler; if (!d) return inv;
    var a = afstand(d, p.x, p.y);
    if (d.wat === 'keus') { if (a < 1.4) { kiesGraan(s); return inv; } }
    if (a > 0.3) { var r = route(s, p, d), naar = r && r.length > 1 ? r[1] : looptegel(s, d) || d, l = afstand(naar, p.x, p.y) || 1; inv.dx = (naar.x - p.x) / l; inv.dy = (naar.y - p.y) / l; }
    return inv;
  }
  // een extra werker koopt Auto alleen bij een flessenhals, en nooit ten koste van de hoofdlijn
  function autoBouw(s) {
    if (!s.auto.aan) return;
    var vrij = Math.min(Math.floor(s.kas), Math.floor(s.kas) + Math.floor(s.munten) - s.auto.grens); if (vrij < 1) return;
    var l = pads(s), fl = null, hp0 = hoofdPad(s), hr = hp0 ? rest(s, hp0) : 0;
    for (var i = 0; i < l.length; i++) { var r = rest(s, l[i]); if (r < 1 || r > vrij) continue;
      if (l[i].station) { fl = fl || flesHals(s); if (!fl[l[i].station] || vrij < r + hr) continue; }
      s.kas -= r; s.betaald[l[i].id] = (s.betaald[l[i].id] || 0) + r; meld(s, { soort: 'autobetaal', pad: l[i].id, n: r }); bouw(s, l[i], true); /* Auto uit de kas: geen beloning */ return; }
  }

  // ---- TOERISTEN: zodra het dorp open is lopen er bezoekers tussen de kraam, de winkels en de steiger. Alleen om te zien. ----
  function toeristen(s) { return !s.klaar.dorp ? 0 : Math.min(8, 2 + (s.extra.broodjes ? 1 : 0) + (s.klaar.weverij ? 1 : 0) + (s.stad ? 2 : 0) + (s.einde !== null ? 2 : 0)); }
  function toeristPlekken(s) { var l = [voorVan('kraam'), { x: 41.5, y: 20.5 }, { x: 33.5, y: 46.4 }]; if (staat(s, 'winkel')) l.push(voorVan('winkel')); if (staat(s, 'weverij')) l.push(voorVan('weverij')); if (staat(s, 'bakkerij')) l.push(voorVan('bakkerij')); return l; }
  function toeristPos(s, i) {
    if (i >= toeristen(s)) return null;
    var pl = toeristPlekken(s), a = pl[i % pl.length], b = pl[(i * 2 + 1) % pl.length]; if (a === b) b = pl[(i + 1) % pl.length];
    var r = route(s, a, b); if (!r || r.length < 2) return null;
    var lang = routeLengte(r), om = (s.tijd * 1.5 / lang + i * 0.37) % 2, heen = om < 1, p = opRoute(r, heen ? om : 2 - om), ri = heen ? p.richting : p.richting + Math.PI;
    return { x: p.x - Math.sin(ri) * 0.45, y: p.y + Math.cos(ri) * 0.45, richting: ri, loopt: true };
  }

  // ---- TERWIJL JE WEG WAS: alles werkt door (de arbeiders, de winkels, de managers, Auto), jij staat stil. De pagina zegt hoe
  // lang je weg was; de kern kent geen klok. Zonder de baas gaat het op een kwart van het tempo, en hoogstens twee uur telt (anders
  // speelt het spel zichzelf uit terwijl je slaapt). Geeft terug wat er verdiend is en wat Auto betaald en gebouwd heeft. ----
  function stapWeg(s, sec) {
    sec = Math.max(0, Math.min(WEG_MAX, +sec || 0));
    var v0 = s.tellers.verdiend, n = Math.floor(sec * WEG_DEEL / WEG_STAP), bouwde = [], hoofdstuk = null;
    for (var i = 0; i < n; i++) {
      s.tijd += WEG_STAP; stations(s, WEG_STAP); werkers(s, WEG_STAP); oogsters(s, WEG_STAP); vloot(s, WEG_STAP); managers(s, WEG_STAP); autoBouw(s);
      if (s.nieuws.length) { s.nieuws.forEach(function (e) { if (e.soort === 'autobetaal') bouwde.push({ pad: e.pad, n: e.n, naam: PAD[e.pad].naam }); else if (e.soort === 'hoofdstuk') hoofdstuk = e; }); s.nieuws = []; }
    }
    if (hoofdstuk) s.nieuws.push(hoofdstuk);   // het laatste hoofdstuk dat begon terwijl je weg was, hoor je alsnog
    var uitgaf = 0; bouwde.forEach(function (b) { uitgaf += b.n; });
    return { sec: sec, gewerkt: n * WEG_STAP, verdiend: s.tellers.verdiend - v0, bouwde: bouwde, uitgaf: uitgaf, kas: Math.floor(s.kas) };
  }

  // ---- de tijdstap ----
  function stap(s, dt, inv) {
    dt = Math.max(0, Math.min(0.5, +dt || 0));
    var n = Math.max(1, Math.ceil(dt / 0.05)), d = dt / n;
    if (!s.verteld.haven) vertel(s, 'haven');
    for (var i = 0; i < n; i++) { s.tijd += d; beweeg(s, d, inv); spelerHandel(s, d, inv); stations(s, d); werkers(s, d); oogsters(s, d); vloot(s, d); managers(s, d); autoBouw(s); }
  }
  function gooiWeg(s) { if (!s.rug.length) return null; var it = s.rug[s.rug.length - 1]; if (it === 'ring') return null; s.rug.pop(); return it; }

  // ---- DE GELE PIJL: wat doe je nu. Wie de pijl volgt, speelt het spel uit (de proefspeler in de test doet precies dat). ----
  function midden(p) { return { x: p.x + p.w / 2, y: p.y + p.h / 2 }; }
  function doel(s, o) {
    if (s.einde !== null) return null;
    var p = s.speler, i, bw = o && o.bewaar > 0 && s.klaar.kraam ? o.bewaar : 0, over = Math.floor(s.munten) + Math.floor(s.kas) - bw;   // over: wat je mag uitgeven
    if (s.ring === 2) { var vb = voorVan('beeld'); return { x: vb.x, y: vb.y, wat: 'ring', ik: '💍' }; }
    if (s.ring === 1) return { x: RINGPLEK.x, y: RINGPLEK.y, wat: 'ring', ik: '💍' };
    if (s.hanze.keus === 1) return { x: HANZE_PLEK.x, y: HANZE_PLEK.y, wat: 'keus', ik: '🌾' };
    var h = hoofdPad(s), zij = zijPads(s).concat(mgrPads(s), bemPads(s)), hp = hopen(s), liggend = 0;
    hp.forEach(function (x) { liggend += x.n; });
    if (h && s.munten >= rest(s, h) && over >= rest(s, h)) { var m = midden(h); return { x: m.x, y: m.y, wat: 'betaal', pad: h.id, ik: '🪙' }; }
    for (i = 0; i < zij.length; i++) if (s.munten >= rest(s, zij[i]) && over >= rest(s, zij[i])) { var mz = midden(zij[i]); return { x: mz.x, y: mz.y, wat: 'betaal', pad: zij[i].id, ik: '🪙' }; }
    // een flessenhals oplossen met een extra werker: alleen met geld over naast het volgende vakje van de hoofdlijn
    var hr = h ? rest(s, h) : 0, fp = flesPads(s);
    for (i = 0; i < fp.length; i++) if (s.munten >= rest(s, fp[i]) + hr && over >= rest(s, fp[i]) + hr) { var mf = midden(fp[i]); return { x: mf.x, y: mf.y, wat: 'betaal', pad: fp[i].id, ik: '🪙' }; }
    // munten die klaarliggen: pak ze als het (samen met wat je hebt) genoeg is, of als het een flinke stapel is
    var doelRest = h ? rest(s, h) : zij.length ? rest(s, zij[0]) : 1e9;
    if (liggend >= 1 && (s.munten + liggend >= doelRest + bw || liggend >= 12 || !s.klaar.kraam)) { var gr = hp.sort(function (a, b) { return b.n - a.n; })[0]; return { x: gr.x, y: gr.y, wat: 'munten', ik: '🪙' }; }
    // nog aan het vullen bij een bron: blijf staan tot je rug vol is
    for (i = 0; i < BRONNEN.length; i++) { var b = BRONNEN[i]; if (zoneOpen(s, b.zone) && s.bron[i] >= 1 && afstand(b, p.x, p.y) < 1.3 && magPakken(s, b.item) && nuttig(s, b.item)) return { x: b.x, y: b.y, wat: 'pak', item: b.item, ik: ITEMS[b.item].ik }; }
    // iets op je rug: breng het waar het het meeste oplevert en waar plek is
    var beste = null;
    for (i = s.rug.length - 1; i >= 0; i--) {
      var it = s.rug[i];
      VOLGORDE.forEach(function (id, rang) { if (neemtAan(s, id, it) >= 1 && (!beste || rang < beste.rang)) beste = { id: id, rang: rang, item: it }; });
    }
    // 678/483: GEMAAKTE waar op je rug (gerookte vis, meel, brood) gaat eerst weg zodra het een halve rug is. Anders brengt de wijzer
    // steeds het hout naar de rokerij, haalt nieuw hout, en rijdt de gerookte vis eeuwig mee (gespeeld: drie minuten op nul munten)
    var waar = {}; s.rug.forEach(function (it) { if (maakt(it)) waar[it] = (waar[it] || 0) + 1; });
    for (var wi in waar) {
      if (waar[wi] < Math.ceil(s.draag / 2)) continue;
      var wn = null; VOLGORDE.forEach(function (id) { if (!wn && id !== maakt(wi) && neemtAan(s, id, wi) >= 1) wn = id; });
      if (wn) { var vw = voorVan(wn); return { x: vw.x, y: vw.y, wat: 'breng', naar: wn, item: wi, ik: ITEMS[wi].ik }; }
    }
    if (beste && (s.rug.length >= s.draag || !kanMeer(s))) { var v = voorVan(beste.id); return { x: v.x, y: v.y, wat: 'breng', naar: beste.id, item: beste.item, ik: ITEMS[beste.item].ik }; }
    var w = wens(s); if (w) return w;
    if (beste) { var v3 = voorVan(beste.id); return { x: v3.x, y: v3.y, wat: 'breng', naar: beste.id, item: beste.item, ik: ITEMS[beste.item].ik }; }
    if (liggend >= 1) { var g2 = hp[0]; return { x: g2.x, y: g2.y, wat: 'munten', ik: '🪙' }; }
    return null;
  }
  // de volgorde waarin gebouwen iets van je rug krijgen (en waarin je voor ze gaat halen): wat het meeste oplevert eerst
  var VOLGORDE = ['beeld', 'schip', 'werf', 'winkel', 'weverij', 'kaasmakerij', 'bakkerij', 'boerderij', 'molen', 'rokerij', 'kraam'];
  function nuttig(s, item) { var r = ruimteVoor(s, item); return r.iemand && r.n > opRug(s, item); }
  function kanMeer(s) { return s.rug.length < s.draag && !!wens(s, true); }
  // wat ga je halen: voor het gebouw dat het meeste oplevert en nog iets mist
  function wens(s, alleenHalen) {
    for (var i = 0; i < VOLGORDE.length; i++) {
      var id = VOLGORDE[i]; if (!staat(s, id) || id === 'beeld') continue;
      // 678/483: ligt er bij een maker al een volle rug klaar (of is zijn stapel vol), dan eerst AFHALEN: hem nog meer voeren is
      // rondlopen zonder munten (gespeeld: de rokerij met tien gerookte vis klaar, en de wijzer bleef 'Pak vis' zeggen)
      if (STATIONS[id].soort === 'maker' && s.st[id].uit >= Math.min(bakVan(s, id), Math.max(2, s.draag))) continue;
      var d = STATIONS[id], lijst = Object.keys(d.in || d.koopt).concat(id === 'kraam' && s.extra.broodjes ? ['brood'] : []);
      // het ding waar de bak het leegst van is eerst (dan blijft een recept met twee dingen in evenwicht)
      lijst.sort(function (a, b) { return ((s.st[id].bak[a] || 0) + opRug(s, a)) - ((s.st[id].bak[b] || 0) + opRug(s, b)); });
      for (var k = 0; k < lijst.length; k++) {
        var it = lijst[k]; if (id === 'kraam' && it === 'vis' && s.klaar.rokerij && VOLGORDE.some(function (x) { return x !== 'kraam' && staat(s, x) && x !== 'beeld' && kanIets(s, x); })) continue;
        if (neemtAan(s, id, it) - opRug(s, it) < 1 || !magPakken(s, it)) continue;
        var h = haal(s, it); if (!h || h.wacht || (alleenHalen && h.breng)) continue;
        if (h.breng) return { x: h.x, y: h.y, wat: 'breng', naar: h.breng, item: h.item, ik: ITEMS[h.item].ik };
        if (h.bron !== undefined && s.bron[h.bron] < 1) continue;
        return { x: h.x, y: h.y, wat: 'pak', item: h.item, voor: id, ik: ITEMS[h.item].ik };
      }
    }
    return null;
  }
  function kanIets(s, id) { var d = STATIONS[id], l = Object.keys(d.in || d.koopt); return l.some(function (it) { if (neemtAan(s, id, it) - opRug(s, it) < 1) return false; var h = haal(s, it); return !!h && !h.wacht && !(h.bron !== undefined && s.bron[h.bron] < 1); }); }

  // ---- 678/318: NAMEN EN LIJNEN. Bij de gele looplijn staat de NAAM van waar hij heen gaat; tussen plekken die bij elkaar horen
  // (steiger en kraam, bos en rokerij) ligt een vaste lijn op de grond. De pagina tekent; de kern zegt alleen wat waar hoort. ----
  function doelNaam(s, d) {
    if (!d) return null; var i;
    if (d.wat === 'betaal') return PAD[d.pad] ? kaart(s, d.pad).naam : null;
    if (d.wat === 'breng') return STATIONS[d.naar].naam;
    if (d.wat === 'keus') return 'Schipper';
    if (d.wat === 'ring') return s.ring === 2 ? STATIONS.beeld.naam : 'De ring';
    if (d.wat === 'munten') { var hp = hopen(s); for (i = 0; i < hp.length; i++) if (afstand(hp[i], d.x, d.y) < 0.2) return hp[i].id === 'kas' ? 'Kas' : hp[i].id === 'gift' ? 'Munten' : STATIONS[hp[i].id].naam; return 'Munten'; }
    for (i = 0; i < BRONNEN.length; i++) if (afstand(BRONNEN[i], d.x, d.y) < 0.2) return bronPlek(BRONNEN[i]).naam;
    var st = stapels(s); for (i = 0; i < st.length; i++) if (afstand(st[i], d.x, d.y) < 0.2) return st[i].bronkrat ? plekVan(st[i].id.slice(2)).naam : st[i].id === 'krat' ? 'Viskrat' : st[i].id === 'hanze' ? 'Schipper' : st[i].id === 'ring' ? 'De ring' : STATIONS[st[i].id].naam;
    for (var id in STATIONS) if (staat(s, id) && afstand(voorVan(id), d.x, d.y) < 0.2) return STATIONS[id].naam;
    return null;
  }
  // de vaste lijnen: voor elk gebouw dat er staat, van waar zijn spullen vandaan komen (een bron of een ander gebouw) naar zijn deur
  function lijnen(s) {
    var uit = [];
    for (var id in STATIONS) {
      if (!staat(s, id) || id === 'beeld') continue; var d = STATIONS[id], v = voorVan(id);
      Object.keys(d.in || d.koopt).concat(id === 'kraam' && s.extra.broodjes ? ['brood'] : []).forEach(function (it) {
        var m = maakt(it), van = null;
        if (m && staat(s, m)) { var q = stapelVan(m); van = { x: q.x, y: q.y, naam: STATIONS[m].naam }; }
        if (!van) {   // een bron: de dichtste soort die open is (ook als er een maker is die het niet staat: graan komt van het veld OF uit de boerderij)
          BRONPLEK.forEach(function (bp) { if (bp.item !== it || !zoneOpen(s, bp.zone)) return; var a = afstand(bp, v.x, v.y); if (!van || a < van.a) van = { x: bp.x, y: bp.y, naam: bp.naam, a: a }; });
        }
        if (van) uit.push({ id: van.naam + '>' + id + ':' + it, item: it, van: { x: van.x, y: van.y, naam: van.naam }, naar: { x: v.x, y: v.y, naam: d.naam, id: id } });
      });
    }
    return uit;
  }
  // 678/321 (eigenaar: "ik zie een boerderij maar hoe staat dat in verbinding met de rest"): WAAR GAAT HET HEEN. Alles wordt
  // afgeleid uit de recepten (in/koopt) en de bronnen -- er is geen tweede lijst die stuk kan gaan. De kraam neemt ook brood aan
  // zodra de uitbreiding "broodjes" er is.
  // 678/323: de HIERNA-PIJL: een van acht pijlen die zegt welke kant het product op gaat (noord is boven op de kaart)
  function pijlVan(a, b) { var h = Math.atan2(b.y - a.y, b.x - a.x), k = Math.round(h / (Math.PI / 4)); return ['➡', '↘', '⬇', '↙', '⬅', '↖', '⬆', '↗'][((k % 8) + 8) % 8]; }
  function isGebruiker(id, item, s) { var d = STATIONS[id]; return !!d && id !== 'beeld' && ((d.in && d.in[item]) || (d.koopt && d.koopt[item]) || (id === 'kraam' && item === 'brood' && (!s || s.extra.broodjes))) ? true : false; }
  function gebruikers(item, s) { var uit = []; for (var id in STATIONS) if (isGebruiker(id, item, s)) uit.push(id); return uit; }
  function bronnenVan(item) { return BRONPLEK.filter(function (bp) { return bp.item === item; }); }
  // het schema van het boekje: elke verbinding "van A naar B, met dit", en of beide kanten er al staan
  function schema(s) {
    var uit = [];
    Object.keys(ITEMS).forEach(function (it) {
      if (it === 'ring') return;
      var van = [], m = maakt(it);
      if (m) van.push({ id: m, naam: STATIONS[m].naam, soort: 'gebouw', heb: staat(s, m) });
      if (!m || it === 'graan') bronnenVan(it).forEach(function (bp) { van.push({ id: bp.id, naam: bp.naam, soort: 'bron', heb: zoneOpen(s, bp.zone) }); });
      gebruikers(it, s).forEach(function (g) { van.forEach(function (v) { uit.push({ id: v.id + '>' + g + ':' + it, item: it, zone: STATIONS[g].zone, van: v, naar: { id: g, naam: STATIONS[g].naam, soort: 'gebouw', heb: staat(s, g) } }); }); });
    });
    return uit;
  }
  // wie werkt hier: de naam en het beroep van de arbeider van een gebouw, of van de manager van een zone
  // (een gebouw en een zone kunnen hetzelfde heten -- de werf -- dus je zegt erbij of je de manager bedoelt)
  function wie(id, manager) { if (manager) return MGR_WIE[id] ? { naam: MGR_WIE[id], beroep: 'Manager' } : null; return WERKER_WIE[id] ? { naam: WERKER_WIE[id], beroep: WERKER_KORT[id] } : null; }
  function wieVan(pd) { return !pd ? null : pd.meer ? { naam: pd.wie, beroep: WERKER_NAAM[pd.station] } : pd.oogst || pd.bem ? { naam: pd.wie, beroep: pd.naam } : pd.manager ? wie(pd.manager, true) : pd.werker ? wie(pd.werker) : null; }
  // de namen die op de grond staan: elk gebouw dat er staat, elk vakje dat er ligt, en elke bron in een zone die open is
  function namen(s) {
    var uit = [], id;
    for (id in STATIONS) if (staat(s, id)) { var d = STATIONS[id], v = voorVan(id); uit.push({ id: id, soort: 'gebouw', naam: d.naam, x: d.voor ? v.x : d.x + d.w / 2, y: d.voor ? v.y - 0.9 : d.y + d.h + 1.75 }); }
    pads(s).forEach(function (pd) { uit.push({ id: pd.id, soort: 'vakje', naam: kaart(s, pd.id).naam, x: pd.x + pd.w / 2, y: pd.y + pd.h + 0.5 }); });
    BRONPLEK.forEach(function (bp) { if (zoneOpen(s, bp.zone)) uit.push({ id: bp.id, soort: 'bron', naam: bp.naam, item: bp.item, x: bp.x, y: bp.y }); });
    return uit;
  }

  // ---- HET KAARTJE van een gebouw of een vakje: drie vaste regels ----
  // 1 doet (hoogstens zes woorden), 2 nodig: A + B = C als plaatjes, 3 hierna: het volgende gebouw (als schim) met een verhaalzin.
  // mist: wat er nu ontbreekt en waar je het haalt (de pagina wijst er met een pijl heen).
  function recept(s, id) {
    var d = STATIONS[id]; if (!d) return null;
    if (d.soort === 'winkel') {
      if (id === 'kraam' && s.extra.broodjes) return { in: ['brood', 'rookvis'], uit: 'broodje', munten: BROOD_PRIJS };
      if (id === 'kraam') return s.klaar.rokerij ? { in: ['rookvis'], uit: 'munten', munten: d.koopt.rookvis } : { in: ['vis'], uit: 'munten', munten: d.koopt.vis };
      return { in: Object.keys(d.koopt), uit: d.uit, munten: d.koopt[Object.keys(d.koopt)[0]] };
    }
    return { in: Object.keys(d.in || {}), uit: d.uit, aantal: d.in };
  }
  function kaart(s, id) {
    var pd = PAD[id], sid = STATIONS[id] ? id : pd && pd.bouwt, d = sid ? STATIONS[sid] : null, uit;
    if (!d && !pd) return null;
    uit = { id: id, naam: d ? d.naam : pd.naam, doet: d ? d.doet : pd.doet, staat: d ? staat(s, sid) : !!s.klaar[id], prijs: pd && !s.klaar[pd.id] ? rest(s, pd) : null, nodig: null, mist: [], hierna: null };
    if (d && d.soort !== 'beeld') uit.nodig = recept(s, sid);
    if (d && d.soort === 'beeld') uit.nodig = { in: ['ring'], uit: null };
    if (pd && pd.opent && !d) { var bz = BRONNEN.filter(function (b) { return b.zone === pd.opent; })[0]; if (bz) uit.nodig = { in: [], uit: bz.item }; }
    if (d && staat(s, sid) && uit.nodig) uit.nodig.in.forEach(function (it) {
      if ((s.st[sid].bak[it] || 0) >= 1 || opRug(s, it) > 0) return;
      var h = it === 'ring' ? (s.ring === 1 ? RINGPLEK : null) : haal(s, it);
      uit.mist.push({ item: it, ik: ITEMS[it].ik, naam: ITEMS[it].naam, waar: h ? { x: h.x, y: h.y } : null, via: h && (h.wacht || h.breng) ? STATIONS[h.wacht || h.breng].naam : null });
    });
    // gaat naar: wie dit product aanneemt (een gebouw maakt het, een bronvakje opent het)
    uit.gaat = [];
    var itm = d && d.uit && ITEMS[d.uit] ? d.uit : (pd && pd.opent && !d) ? (function () { var bb = BRONNEN.filter(function (q) { return q.zone === pd.opent; })[0]; return bb ? bb.item : null; })() : null;
    var van0 = d ? voorVan(sid) : pd && pd.x !== undefined ? { x: pd.x, y: pd.y } : null;
    if (itm) gebruikers(itm, s).forEach(function (g) { var v = voorVan(g); uit.gaat.push({ id: g, naam: STATIONS[g].naam, item: itm, ik: ITEMS[itm].ik, x: v.x, y: v.y, staat: staat(s, g), pijl: van0 ? pijlVan(van0, v) : '➜' }); });
    // hierna: het eerstvolgende vakje van de hoofdlijn dat er nog niet staat (na dit gebouw)
    var i = -1; LIJN.forEach(function (p, n) { if (p.id === id || p.bouwt === sid) i = n; });
    var na = null; for (var k = Math.max(0, i + 1); k < LIJN.length; k++) if (!s.klaar[LIJN[k].id]) { na = LIJN[k]; break; }
    if (na) uit.hierna = { id: na.id, naam: na.naam, zin: na.zin, soort: na.bouwt ? STATIONS[na.bouwt].model : na.opent ? 'zone' : na.werker ? 'werker' : na.tas ? 'mand' : 'extra' };
    else if (s.einde === null) uit.hierna = { id: 'ring', naam: 'De ring', soort: 'ring', zin: 'Er zit een ring in een vis. Breng hem naar het Vrouwtje.' };
    return uit;
  }

  // ---- 678/324: WAT NU. Altijd EEN duidelijke opdracht bovenaan (met WAAROM en WAT DAARNA), plus de twee stappen erna. Alles volgt de LIJN
  // en doel(): geen eigen lijst die stuk kan gaan. Korte zinnen, hoogstens vijf woorden per opdracht.
  function lijnTekst(p) {
    if (p.bouwt) return 'Bouw ' + (STATIONS[p.bouwt].naam.toLowerCase());
    if (p.opent) return 'Open ' + (p.naam || p.opent).toLowerCase();
    if (p.tas) return 'Koop een draagmand';
    if (p.werker) return 'Huur hulp: ' + STATIONS[p.werker].naam.toLowerCase();
    if (p.oogst) return 'Huur een ' + (p.naam || 'helper').toLowerCase();
    return p.naam ? 'Koop: ' + p.naam.toLowerCase() : 'Koop dit vakje';
  }
  function lijnIk(p) { return p.bouwt ? (STATIONS[p.bouwt].ik || '🏠') : p.opent ? '🌳' : p.tas ? '🎒' : p.werker || p.oogst || p.bem ? '🧑' : '⭐'; }
  // ---- 678/386: TWEE MENSEN MET EEN NAAM EN EEN GEZICHT geven je de doelen, met een reden. De boer voor het land, het bos en het
  // dorp; de havenmeester voor de haven, de kade, de werf en het Vrouwtje. Is een doel af, dan bedankt iemand uit het dorp je.
  // Het zijn verzonnen mensen (geen geschiedenis); de zinnen zijn kort (hoogstens tien woorden).
  var MENSEN = { boer: { id: 'boer', naam: 'Boer Sjoerd', ik: '👨‍🌾' }, haven: { id: 'haven', naam: 'Havenmeester Tjitske', ik: '⚓' } };
  var MENS_VAN_ZONE = { haven: 'haven', kade: 'haven', werf: 'haven', vrouwtje: 'haven', bos: 'boer', land: 'boer', dorp: 'boer', weide: 'boer', koeienwei: 'boer' };
  var VRAAG = { kraam: 'De vissers willen hun vangst kwijt.', rokerij: 'Gerookte vis blijft langer goed. De kraam vraagt erom.',
    molen: 'De bakker heeft meel nodig voor zaterdag.', bakkerij: 'Het dorp wil zondag vers brood.', weverij: 'De schapen zitten vol wol.',
    winkel: 'Er komen toeristen. Die willen een aandenken.', kaasmakerij: 'De koeien geven meer melk dan wij drinken.',
    boerderij: 'Er ligt mest. Daar groeit graan van.', werf: 'De haven wil een eigen boot.', schip: 'Het schip uit Hindeloopen komt vanavond.' };
  var DANK = { kraam: ['🧑', 'Een dorpeling', 'Verse vis aan de haven!'], rokerij: ['🧔', 'De visser', 'Nu blijft mijn vis lang goed.'],
    molen: ['👨‍🍳', 'De bakker', 'Meel! Zaterdag is er brood.'], bakkerij: ['👧', 'Een kind', 'Het ruikt naar vers brood!'],
    weverij: ['👵', 'De wever', 'Van wol maak ik mooie stof.'], winkel: ['🧳', 'Een toerist', 'Wat een mooi shirt!'],
    kaasmakerij: ['🧑', 'Een buurvrouw', 'Kaas uit eigen dorp, heerlijk.'], boerderij: ['🧑‍🌾', 'De knecht', 'Van mest maken we graan.'],
    werf: ['🔨', 'De timmerman', 'Onze eerste eigen boot!'], schip: ['🧑‍✈️', 'De schipper', 'Vanavond vaar ik met volle ruimen.'] };
  function mensVoor(x, y) { var z = zoneVan(x, y); return MENSEN[MENS_VAN_ZONE[z] || 'haven']; }
  function dank(padId) {   // wie bedankt je als dit vakje af is (of null)
    var pd = PAD[padId]; if (!pd) return null;
    if (pd.bouwt && DANK[pd.bouwt]) return { ik: DANK[pd.bouwt][0], naam: DANK[pd.bouwt][1], zin: DANK[pd.bouwt][2] };
    if (pd.opent) return { ik: '🧑', naam: 'Een dorpeling', zin: 'Er is weer een stuk van het dorp open!' };
    if (pd.werker || pd.oogst || pd.bem) return { ik: '🧑', naam: 'Je nieuwe hulp', zin: 'Ik ga meteen aan het werk.' };
    return null;
  }
  function opdrachten(s, o) {
    if (s.einde !== null) return [];
    var uit = [], d = doel(s, o), h = hoofdPad(s), volg = [];
    for (var k = 0; k < LIJN.length && volg.length < 3; k++) if (!s.klaar[LIJN[k].id]) volg.push(LIJN[k]);
    var daarna = volg[1] ? lijnTekst(volg[1]) : 'Breng de ring terug';
    if (d) {
      var t = '', ik = d.ik || '⭐', waarom = '', pd = d.pad ? (LIJN.concat(ZIJ).filter(function (q) { return q.id === d.pad; })[0] || null) : null;
      if (d.wat === 'betaal') { t = pd ? lijnTekst(pd) : 'Betaal het vakje'; waarom = (pd && pd.zin) || 'Zo kom je verder.'; ik = pd ? lijnIk(pd) : ik; }
      else if (d.wat === 'munten') { t = 'Pak de munten'; waarom = 'Met munten betaal je het volgende vakje.'; }
      else if (d.wat === 'pak') { t = 'Pak ' + ITEMS[d.item].naam.toLowerCase(); waarom = 'Je hebt het nodig: ' + (gebruikers(d.item, s).length ? STATIONS[gebruikers(d.item, s)[0]].naam.toLowerCase() + ' wil het hebben.' : 'het wordt straks verkocht.'); }
      else if (d.wat === 'breng') { t = 'Breng ' + ITEMS[d.item].naam.toLowerCase() + ' naar ' + STATIONS[d.naar].naam.toLowerCase(); waarom = 'Daar wordt het iets waard.'; }
      else if (d.wat === 'keus') { t = 'Kies: neem het graan'; waarom = 'De schipper wil dat je kiest.'; }
      else if (d.wat === 'ring') { t = 'Breng de ring terug'; waarom = 'Het Vrouwtje wacht op haar ring.'; }
      else { t = 'Ga naar de pijl'; waarom = 'Daar is werk.'; }
      var mens = mensVoor(d.x, d.y), vraag = pd && pd.bouwt && VRAAG[pd.bouwt] ? VRAAG[pd.bouwt] : waarom;
      uit.push({ id: 'nu', nu: true, ik: ik, tekst: t, waarom: waarom, vraag: vraag, heeftVraag: vraag !== waarom, wie: mens.id, daarna: 'Daarna: ' + daarna.toLowerCase() + '.', x: d.x, y: d.y });
    }
    volg.forEach(function (p, n) {
      if (uit.length >= 3) return; if (n === 0 && uit.length && uit[0].tekst === lijnTekst(p)) return;
      var m = midden(p), mens2 = mensVoor(m.x, m.y); uit.push({ id: p.id, nu: false, wie: mens2.id, heeftVraag: !!(p.bouwt && VRAAG[p.bouwt]), vraag: p.bouwt && VRAAG[p.bouwt] ? VRAAG[p.bouwt] : (p.zin || p.doet || ''), model: p.bouwt ? STATIONS[p.bouwt].model : null, ik: lijnIk(p), tekst: lijnTekst(p) + (p.prijs ? ' (' + rest(s, p) + ')' : ''), waarom: p.zin || p.doet || '', daarna: volg[n + 1] ? 'Daarna: ' + lijnTekst(volg[n + 1]).toLowerCase() + '.' : '', x: m.x, y: m.y });
    });
    return uit.slice(0, 3);
  }

  // ---- bewaren en laden: alles wordt nagekeken, een kapotte stand wordt een nieuw begin ----
  function bewaarbaar(s) {
    var st = {}; Object.keys(STATIONS).forEach(function (id) { var q = s.st[id]; st[id] = { bak: q.bak, uit: q.uit, munten: q.munten, werker: !!q.werker }; });
    return { v: 1, tijd: s.tijd, speler: { x: s.speler.x, y: s.speler.y }, munten: s.munten, rug: s.rug.slice(), draag: s.draag, betaald: s.betaald, klaar: s.klaar, st: st,
      bron: s.bron.slice(), gift: s.gift, boten: s.boten, krat: s.krat, schip: s.schip, ring: s.ring, einde: s.einde, extra: s.extra, tellers: s.tellers, vond: s.vond, verteld: s.verteld, hanze: s.hanze,
      kas: s.kas + Object.keys(s.mgr).reduce(function (n, z) { return n + (s.mgr[z].n || 0); }, 0), auto: { aan: s.auto.aan, grens: s.auto.grens }, film: { n: s.film.n, vanaf: s.film.vanaf },
      vloot: s.vloot.map(function (b) { return { grond: b.grond, mat: b.mat.slice(), ruim: Math.min(RUIM, Math.floor(b.ruim + b.n)) }; }),
      oogst: Object.keys(s.oogst).reduce(function (u, k) { u[k] = Math.min(KRAT_BRON, Math.floor(s.oogst[k].krat + s.oogst[k].n)); return u; }, {}) };   // wat een manager draagt telt bij de kas
  }
  function extraKan(s, p) { var q = s.st[p.station]; if (!q || !q.werker || !staat(s, p.station)) return false; return p.meer ? q.team.length === p.meer - 2 : q.team.length >= 1 && (p.snel ? q.snel === p.snel - 1 : q.sterk === p.sterk - 1); }
  function getal(v, min, max, anders) { return typeof v === 'number' && isFinite(v) ? Math.max(min, Math.min(max, v)) : anders; }
  function laad(o) {
    var s = nieuw(); if (!o || typeof o !== 'object' || o.v !== 1) return s;
    try {
      s.tijd = getal(o.tijd, 0, 1e9, 0); s.munten = Math.floor(getal(o.munten, 0, 1e9, 0)); s.gift = Math.floor(getal(o.gift, 0, GIFT, 0));
      // de hoofdlijn is een rij: een vakje telt alleen als alle vakjes ervoor ook betaald zijn
      var heel = true;
      LIJN.forEach(function (p) { if (heel && o.klaar && o.klaar[p.id] === true) bouw(s, p, true); else heel = false; });
      ZIJ.concat(MGR).forEach(function (p) { if (o.klaar && o.klaar[p.id] === true && s.klaar[p.na]) bouw(s, p, true); });
      // de boten en hun bemanning: een bemanningslid telt alleen als zijn boot er ligt en iedereen voor hem er ook is
      s.boten = staat(s, 'werf') ? Math.floor(getal(o.boten, 0, BOOT_MAX, 0)) : 0; s.vloot = []; for (var bi = 0; bi < s.boten; bi++) s.vloot.push(nieuweBoot());
      var rij = true; BEM.forEach(function (p) { if (rij && o.klaar && o.klaar[p.id] === true && p.boot < s.boten) bouw(s, p, true); else if (p.boot < s.boten) rij = false; });
      EXTRA.forEach(function (p) { if (o.klaar && o.klaar[p.id] === true && extraKan(s, p)) bouw(s, p, true); });   // meer werkers: in volgorde, en alleen met de eerste werker erbij
      if (Array.isArray(o.vloot)) s.vloot.forEach(function (b, i2) {
        var q = o.vloot[i2]; if (!q || typeof q !== 'object') return;
        if (GROND[q.grond]) b.grond = b.naar = q.grond;
        if (Array.isArray(q.mat)) b.mat = b.mat.map(function (m, j) { return METHODE[q.mat[j]] ? q.mat[j] : m; });
        b.ruim = b.kap && b.mat.length ? Math.floor(getal(q.ruim, 0, RUIM, 0)) : 0;   // zonder bemanning is er niet gevist: dus ook geen vangst
      });
      s.tellers.gebouwd = 0; s.nieuws = []; s.stad = !!s.klaar.winkel;
      ALLE.forEach(function (p) { if (!s.klaar[p.id] && o.betaald) { var b = Math.floor(getal(o.betaald[p.id], 0, p.prijs - 1, 0)); if (b > 0) s.betaald[p.id] = b; } });
      if (Array.isArray(o.rug)) o.rug.forEach(function (it) { if (ITEMS[it] && it !== 'ring' && s.rug.length < s.draag) s.rug.push(it); });
      Object.keys(STATIONS).forEach(function (id) {
        var q = o.st && o.st[id], d = STATIONS[id]; if (!q || !staat(s, id)) return;
        if (q.bak && typeof q.bak === 'object') Object.keys(ITEMS).forEach(function (it) { var n = Math.floor(getal(q.bak[it], 0, 99, 0)); if (n > 0 && (gebruikt(s, id, it) || (id === 'kraam' && it === 'brood'))) s.st[id].bak[it] = Math.min(n, bakVan(s, id)); });
        s.st[id].uit = Math.floor(getal(q.uit, 0, bakVan(s, id), 0)); s.st[id].munten = Math.floor(getal(q.munten, 0, 1e9, 0));
      });
      if (Array.isArray(o.bron)) s.bron = s.bron.map(function (v, i) { return getal(o.bron[i], 0, BRONNEN[i].max, v); });
      s.krat = s.boten ? getal(o.krat, 0, KRAT_MAX, 0) : 0;
      if (staat(s, 'schip') && o.schip) { s.schip.reizen = Math.floor(getal(o.schip.reizen, 0, 1e6, 0)); s.schip.fase = o.schip.fase === 'weg' ? 'weg' : 'laden'; s.schip.t = getal(o.schip.t, 0, REIS_S, 0); }
      if (s.schip.reizen >= 1 && o.hanze && typeof o.hanze === 'object') { s.hanze.keus = Math.max(1, Math.floor(getal(o.hanze.keus, 0, 2, 1))); s.hanze.graan = Math.floor(getal(o.hanze.graan, 0, HANZE_MAX, 0)); }
      else if (s.schip.reizen >= 1) s.hanze.keus = 1;
      // het verhaal: een hoofdstuk van een open zone is verteld (anders begint een oude stand met het begin van het verhaal)
      Object.keys(HOOFDSTUK).forEach(function (z) { if (z !== 'vrouwtje' && zoneOpen(s, z) && (z !== 'haven' || s.tijd > 0)) s.verteld[z] = true; });
      VOORWERPEN.forEach(function (v) { if (o.vond && o.vond[v.id] === true && v.x !== undefined && zoneOpen(s, v.zone) && (!v.als || (v.als === 'reis' ? s.schip.reizen >= 1 : !!s.klaar[v.als]))) s.vond[v.id] = true; });
      var ring = Math.floor(getal(o.ring, 0, 3, 0));
      if (s.schip.reizen >= REIZEN_RING && s.hanze.keus === 2) { s.ring = ring === 3 ? 3 : ring === 2 ? 2 : 1; s.verteld.vrouwtje = true; if (s.ring >= 2) s.vond.ring = true; if (s.ring === 2) s.rug.push('ring'); if (s.ring === 3) s.einde = getal(o.einde, 0, 1e9, s.tijd); }
      if (s.ring !== 3) s.st.beeld.bak = {};   // de ring staat pas bij het beeld als het spel uit is
      if (o.speler && kanLopen(s, getal(o.speler.x, 0, B, -1), getal(o.speler.y, 0, H, -1))) { s.speler.x = o.speler.x; s.speler.y = o.speler.y; }
      if (kanAuto(s)) s.kas = Math.floor(getal(o.kas, 0, 1e9, 0));
      if (o.auto && typeof o.auto === 'object') zetAuto(s, o.auto.aan === true, o.auto.grens);
      if (o.oogst && typeof o.oogst === 'object') Object.keys(s.oogst).forEach(function (k) { s.oogst[k].krat = Math.floor(getal(o.oogst[k], 0, KRAT_BRON, 0)); });
      if (o.film && typeof o.film === 'object') { s.film.n = Math.floor(getal(o.film.n, 0, 1e6, 0)); s.film.vanaf = getal(o.film.vanaf, 0, s.tijd + FILM_WACHT_S, 0); }   // nooit langer wachten dan de regel
      if (o.tellers && typeof o.tellers === 'object') Object.keys(s.tellers).forEach(function (k) { s.tellers[k] = Math.floor(getal(o.tellers[k], 0, 1e12, 0)); });
    } catch (e) { return nieuw(); }
    s.nieuws = [];
    return s;
  }
  // de eindkaart: wat je hebt opgebouwd, als plaatjes met een getal
  function eindStand(s) {
    var w = 0; Object.keys(STATIONS).forEach(function (id) { if (s.st[id].werker) w++; });
    return [{ ik: '🏠', n: LIJN.filter(function (p) { return p.bouwt && s.klaar[p.id]; }).length }, { ik: '🧑', n: w }, { ik: '⛵', n: s.boten }, { ik: '🚢', n: s.schip.reizen }, { ik: '🪙', n: Math.floor(s.tellers.verdiend) }];
  }

  // het boekje "Het verhaal van Stavoren": de zeven voorwerpen (gevonden of nog niet), elk met zijn stukje verhaal en of het een
  // sage is of echt gebeurd; en het schild van de stad (kleurt in bij de stadsrechten)
  function boek(s) {
    return { bladen: VOORWERPEN.map(function (v) { var z = ZONES[v.zone]; return { id: v.id, zone: z.nr, plek: z.naam, gevonden: !!s.vond[v.id], naam: v.naam, ik: v.ik, soort: v.soort, soortNaam: SOORT_NAAM[v.soort], tekst: v.tekst.slice() }; }),
      gevonden: VOORWERPEN.filter(function (v) { return s.vond[v.id]; }).length, totaal: VOORWERPEN.length, stad: { naam: STAD.naam, rechten: !!s.stad } };
  }

  var api = { MGR: MGR, KAS: KAS, AUTO_GRENZEN: AUTO_GRENZEN, WEG_MAX: WEG_MAX, WEG_DEEL: WEG_DEEL, DRAAGT: DRAAGT, RIJDT: RIJDT, mgrPads: mgrPads, manager: manager, bakVan: bakVan, managerPos: managerPos, kanAuto: kanAuto, zetAuto: zetAuto, autoInvoer: autoInvoer,
    MENSEN: MENSEN, dank: dank, TEMPO: TEMPO, RUST_S: RUST_S,
    toeristen: toeristen, toeristPos: toeristPos, stapWeg: stapWeg, voertuigVoor: voertuigVoor, VERTELLER: VERTELLER, HOOFDSTUK: HOOFDSTUK, VOORWERPEN: VOORWERPEN, SOORT_NAAM: SOORT_NAAM, SLOTZIN: SLOTZIN, STAD: STAD, HANZE_PLEK: HANZE_PLEK,
    voorwerpen: voorwerpen, opdrachten: opdrachten, BELONING: BELONING, oogst: oogst, maakt: maakt, kiesGraan: kiesGraan, boek: boek, B: B, H: H, T: T, ITEMS: ITEMS, PRODUCT: PRODUCT, ZONES: ZONES, BRONNEN: BRONNEN, STATIONS: STATIONS, LIJN: LIJN, ZIJ: ZIJ, PAD: PAD, VOLGORDE: VOLGORDE,
    KRAT: KRAT, RINGPLEK: RINGPLEK, START: START, GIFT_PLEK: GIFT_PLEK, STEIGER: STEIGER, STEIGER_ZIN: STEIGER_ZIN, WEGEN: WEGEN, route: route, looptegel: looptegel, GETAL: { TEMPO: TEMPO, WERKER_DRAAGT: WERKER_DRAAGT, OOGST_DRAAGT: OOGST_DRAAGT, LOS_DRAAGT: LOS_DRAAGT, LOOPSNEL: LOOPSNEL, DRAAG_BEGIN: DRAAG_BEGIN, BOOT_MAX: BOOT_MAX, REIS_S: REIS_S, REIZEN_RING: REIZEN_RING, HANDEL: HANDEL, GIFT: GIFT, BROOD_PRIJS: BROOD_PRIJS, WERKER_DRAAGT: WERKER_DRAAGT, KAR_DRAAGT: KAR_DRAAGT, KAR_VANAF: KAR_VANAF },
    tegel: tegel, zoneVan: zoneVan, zoneOpen: zoneOpen, nieuw: nieuw, staat: staat, stap: stap, kanLopen: kanLopen, pads: pads, hoofdPad: hoofdPad, zijPads: zijPads, rest: rest, schim: schim,
    hopen: hopen, stapels: stapels, voorVan: voorVan, stapelVan: stapelVan, neemtAan: neemtAan, magPakken: magPakken, opRug: opRug, haal: haal, werkerPos: werkerPos, gooiWeg: gooiWeg,
    doel: doel, kaart: kaart, recept: recept, bewaarbaar: bewaarbaar, laad: laad, eindStand: eindStand,
    WERKER_NAAM: WERKER_NAAM, EXTRA: EXTRA, TEAM_MAX: TEAM_MAX, TRAP_MAX: TRAP_MAX, TEAM_FACTOR: TEAM_FACTOR, FLES_N: FLES_N, SNEL_PER_TRAP: SNEL_PER_TRAP, STERK_PER_TRAP: STERK_PER_TRAP, meerPads: meerPads, flesHals: flesHals, flesPads: flesPads, werkLijst: werkLijst,
    BEM: BEM, LIGPLEK: LIGPLEK, BOOTNAAM: BOOTNAAM, VISGROND: VISGROND, METHODE: METHODE, METHODEN: METHODEN, RUIM: RUIM, MAT_MAX: MAT_MAX, vissen: vissen, bemPads: bemPads, bootPos: bootPos, bootKaart: bootKaart, bootMist: bootMist,
    zetGrond: zetGrond, zetMethode: zetMethode, vaarweg: vaarweg, losWeg: losWeg, grondPlek: grondPlek,
    OOGST_VAN: OOGST_VAN, KRAT_BRON: KRAT_BRON, oogsterPos: oogsterPos, zoneVanzelf: zoneVanzelf, plekVan: plekVan,
    FILM_WACHT_S: FILM_WACHT_S, isMedewerker: isMedewerker, filmWacht: filmWacht, filmVakjes: filmVakjes, filmKan: filmKan, filmBeloon: filmBeloon,
    BRONPLEK: BRONPLEK, WERKER_WIE: WERKER_WIE, WERKER_KORT: WERKER_KORT, MGR_WIE: MGR_WIE, bronPlek: bronPlek, doelNaam: doelNaam, lijnen: lijnen, gebruikers: gebruikers, schema: schema, wie: wie, wieVan: wieVan, namen: namen };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else wortel.NulKern = api;
})(this);
