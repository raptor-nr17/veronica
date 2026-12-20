// europa/deel9.js -- Havenoorlog Europa, DEEL 9: ALIENS EN RUIMTE (8 missies). Alleen gegevens; de motor rekent en tekent.
// Verhaal: het ritme blijkt een stem van boven. Het Bewind was een tussenstation; wat echt roept is een schip dat al sinds de oude tijd boven
// de Zuiderzee hangt. De missies lopen langs de oren van Europa: radiotelescopen, controlecentra en een raketbasis. Nieuwe stemmen:
// Dr. Ria (sterrenkundige, Dwingeloo), Bas (technicus, Westerbork), Eline (ingenieur, Noordwijk), Kurt (vluchtleider, Darmstadt),
// Dr. Patel (hoofd, Jodrell Bank), Sigrid (raketbouwer, Kiruna), Pablo (waarnemer, Teide), de oude Vrouwtje-gids Trijn (Stavoren).
// Vier keuzes: H1 (Dwingeloo), H2 (Noordwijk), H3 (Jodrell Bank), H4 (Kiruna). Alle feiten komen uit eigen kennis en zijn niet online nagekeken.
(function () {
  'use strict';
  const E = window.EUROPA_DELEN; if (!E) return;
  const V = (volk) => (o) => Object.assign({ leger: 'land', volk }, o);
  const AL = V('alien'), NLV = V('nl'), DEV = V('de'), UKV = V('uk'), SEV = V('se'), ESV = V('es');
  const K = {};

  K['e-nl-dwingeloo'] = { naam: 'Dwingeloo', tekst: 'een heide met een grote witte schotel die naar de hemel kijkt, bos rondom en een zandweg', MX: 56, MZ: 34, bomen: 40, nacht: true,
    basis: [[-42, 0], [30, 6]],
    velden: [[-52, -22], [-38, -24], [-24, -22], [-52, 22], [-38, 24], [-24, 22], [-12, -10], [-12, 12], [8, -22], [8, 24], [42, -18]],
    wal: [[-4, -26, -1, -8], [-4, 8, -1, 26]], weg: [[-56, -1, 30, 0.2]], bos: [[44, 26, 54, 32]],
    hoog: [[0, 0, 4, 'Grote schotel', 'toren'], [20, -12, 3, 'Meetmast', 'toren']] };
  K['e-nl-westerbork'] = { naam: 'Westerbork', tekst: 'een lange rij schotels op een rechte lijn door de weilanden, een kale vlakte en lage bosjes', MX: 60, MZ: 34, bomen: 16, nacht: true,
    basis: [[-46, 4], [34, -4]],
    velden: [[-56, -22], [-42, -24], [-28, -22], [-56, 24], [-42, 26], [-28, 24], [-14, -12], [-14, 14], [8, -24], [8, 24], [48, 20]],
    wal: [[-4, -10, -1, 10]], steeg: [[-24, 2, -8, 4]], weg: [[-58, 5, 34, 6.2]], bos: [[48, -34, 58, -28]],
    hoog: [[-2, -14, 3, 'Schotel', 'toren'], [-2, 14, 3, 'Schotel', 'toren']] };
  K['e-nl-noordwijk'] = { naam: 'Noordwijk', tekst: 'een duinrand met een groot testcentrum voor ruimtevaartuigen, grote hallen en een strook strand', MX: 56, MZ: 34, bomen: 18,
    basis: [[-42, 6], [30, -6]],
    velden: [[-52, -24], [-38, -26], [-24, -24], [-52, 24], [-38, 26], [-24, 24], [-12, -12], [-12, 16], [8, -24], [8, 24], [42, 18]],
    water: [[48, -36, 58, 36]], dijk: [[46, -36, 48, 36]], wal: [[-2, -8, 2, 8]], weg: [[-56, 7, 30, 8.2]], bos: [[-56, -36, -46, -28]],
    hoog: [[8, 0, 4, 'Testhal', 'toren'], [-20, 8, 3, 'Antennemast', 'toren']] };
  K['e-de-darmstadt'] = { naam: 'Darmstadt', tekst: 'een stad met een controlekamer vol schermen, lage kantoren, brede lanen en een park met hoge bomen', MX: 56, MZ: 34, bomen: 24,
    basis: [[-42, -6], [32, 8]],
    velden: [[-52, -24], [-38, -26], [-24, -22], [-52, 14], [-38, 18], [-24, 14], [-12, -12], [-12, 24], [8, -24], [10, 26], [44, -16]],
    wal: [[-4, 0, 0, 20]], steeg: [[-22, -2, -6, 0]], weg: [[-56, -5, 32, -4]], bos: [[44, 24, 54, 32]],
    hoog: [[8, 6, 4, 'Controletoren', 'toren'], [-18, -14, 3, 'Schotelmast', 'toren']] };
  K['e-uk-jodrell'] = { naam: 'Jodrell Bank', tekst: 'een groene vlakte met een gigantische schotel op een draaiende voet, heggen en een smal landweggetje', MX: 58, MZ: 34, bomen: 20, nacht: true,
    basis: [[-44, 8], [32, -4]],
    velden: [[-54, -22], [-40, -24], [-26, -22], [-54, 26], [-40, 28], [-26, 24], [-12, -12], [-12, 18], [8, -24], [8, 26], [46, 20]],
    wal: [[-4, -14, 0, 4]], steeg: [[-22, 4, -6, 6]], weg: [[-58, 9, 32, 10.2]], bos: [[46, -34, 56, -28]],
    hoog: [[6, -6, 5, 'Lovell-schotel', 'toren'], [-24, 2, 3, 'Controlehuis', 'toren']] };
  K['e-se-kiruna'] = { naam: 'Kiruna', tekst: 'een sneeuwvlakte ver boven de poolcirkel met een lanceerplaats voor raketten, dennenbos en een groen noorderlicht', MX: 58, MZ: 36, bomen: 50, nacht: true,
    basis: [[-44, 0], [32, 8]],
    velden: [[-54, -24], [-40, -26], [-26, -24], [-54, 24], [-40, 26], [-26, 24], [-12, -12], [-12, 14], [8, -24], [8, 24], [46, -18]],
    wal: [[-4, -26, 0, -6], [-4, 8, 0, 28]], steeg: [[-4, -4, 10, -2]], weg: [[-58, -1, 32, 0.2]], bos: [[46, 26, 56, 34]],
    hoog: [[10, 2, 4, 'Lanceertoren', 'toren'], [-20, -10, 3, 'Radarmast', 'toren']] };
  K['e-es-teide'] = { naam: 'Teide', tekst: 'een kale berghelling hoog boven de wolken met witte koepels van sterrenwachten, rotsen en dun gras', MX: 56, MZ: 34, bomen: 6, nacht: true,
    basis: [[-42, 4], [30, -8]],
    velden: [[-52, -22], [-38, -24], [-24, -22], [-52, 24], [-38, 26], [-24, 24], [-12, -10], [-12, 16], [8, -22], [8, 24], [42, 18]],
    wal: [[-4, -4, 0, 12]], steeg: [[-22, 4, -6, 6]], weg: [[-56, 5, 30, 6.2]], bos: [[44, -34, 54, -28]],
    hoog: [[10, -2, 4, 'Zonnekoepel', 'toren'], [-18, -12, 3, 'Sterrenkoepel', 'toren']] };
  K['e-nl-stavoren'] = { naam: 'Stavoren', tekst: 'een klein havenstadje aan een groot meer, een dijk met een steen voor het Vrouwtje en een enorm schip dat stil in de lucht hangt', MX: 60, MZ: 36, bomen: 10, nacht: true,
    basis: [[-46, 4], [28, -8], [34, 18]],
    velden: [[-56, -24], [-42, -26], [-28, -24], [-56, 24], [-42, 26], [-28, 24], [-14, -12], [-14, 16], [6, -26], [8, 26], [22, 4]],
    water: [[44, -36, 58, 36]], dijk: [[42, -36, 44, 36]], wal: [[-4, -12, 0, 8]], steeg: [[-22, 2, -6, 4]], weg: [[-58, 5, 30, 6.2]], bos: [[-58, -36, -48, -30]],
    hoog: [[4, -2, 5, 'Schip boven de haven', 'toren'], [-30, 14, 3, 'Vuurtoren', 'toren']] };

  // ---------- de missies ----------
  const M = [];
  const antw = (k) => k.H1 === 'antwoord', plan = (k) => k.H2 === 'delen', schotel = (k) => k.H3 === 'draai', licht = (k) => k.H4 === 'licht';
  const EK = [['soldaat', 4], ['tank', 1]];
  const M0 = (naam, o) => Object.assign({ naam, geld: 1400, moeilijk: 'makkelijk', silo: false }, o);

  M.push(M0('Dwingeloo', { kaart: 'e-nl-dwingeloo', vij: [AL({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -32, -4], [0, 'toren', -32, 4]],
    echt: 'De radiotelescoop bij Dwingeloo (1956) had een schotel van 25 meter en was kort de grootste ter wereld. Hij kijkt naar het radiolicht van sterren en sterrenstelsels. Het gebouw is nu een monument.',
    tekst: 'Een witte schotel op de heide, midden in de nacht. Dr. Ria vangt een ritme op dat niet van de aarde komt. Ze kan antwoorden met dezelfde tel, of zwijgen. Het Bewind staat al aan de rand. Neem de heide en houd de schotel.',
    terug: () => 'Lemmer is vrij en de pompen draaien. Maar het ritme blijft: het komt niet uit een fabriek, het komt van boven.',
    keuze: { id: 'H1', vraag: 'Dr. Ria kan het ritme terugsturen: dan weet wat er roept dat je luistert, maar het kan ook oplettender worden. Of ze zwijgt en luistert alleen. Wat kies je?', opties: [
      { w: 'antwoord', label: 'Stuur het ritme terug', gevolg: 'De schotel draait en zendt. Ria zegt dat ze nog nooit zo lang zonder adem zat.' },
      { w: 'luister', label: 'Zwijg en luister', gevolg: 'De schotel blijft stil. Ria zegt dat luisteren het enige is waar ze echt goed in is.' }] },
    stappen: [{ t: 10, wie: 'Ria', tekst: 'Dr. Ria, sterrenkundige. Sinds mijn zevende kijk ik naar de hemel. Vannacht kijkt hij voor het eerst terug.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme klopt van recht boven ons, elke tien seconden. Het Bewind was nooit de bron, Bosma. Het was een luidspreker.' },
      { t: 15, als: antw, wie: 'Ria', tekst: 'Ik heb het teruggestuurd. Nu wacht ik. Ik hoor mijn hart in mijn oren.' }],
    gebeurt: [
      { t: 60, als: antw, soort: 'melding', zeg: { wie: 'Ria', tekst: 'Er komt iets terug. Het is geen woord, het is een tel.' } },
      { t: 100, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de heide! Een groep met een tank erbij.' } },
      { t: 190, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: (k) => k.H1 === 'antwoord' ? 'De schotel in Dwingeloo heeft geantwoord. Ria zegt dat de hemel nu weet dat iemand luistert, en dat ze er niet zeker van is dat dat goed is.' : 'De schotel in Dwingeloo blijft stil. Ria noteert elke tel in een schrift en zegt dat stilte een soort antwoord is.' }));

  M.push(M0('Westerbork', { kaart: 'e-nl-westerbork', vij: [AL({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, 0], [0, 'toren', -34, 8]],
    echt: 'Bij Westerbork staan veertien radioschotels van elk 25 meter op een rechte lijn van ongeveer anderhalve kilometer (in gebruik sinds 1970). Samen werken ze als een enkele, enorme schotel.',
    tekst: 'Veertien schotels op een rij, als een ketting naar de sterren. Bas, technicus, kan ze samen richten. Ze horen het ritme nu van alle kanten. Houd de rij en sluit de bron.',
    terug: (k) => 'Dwingeloo is vrij.' + (antw(k) ? ' Het antwoord is verzonden en de hemel zwijgt niet meer.' : ' Ria luistert nog.') + ' Naar een rij schotels in de weilanden.',
    stappen: [{ t: 10, wie: 'Bas', tekst: 'Bas, technicus. Veertien schotels, een enkel oor. Ik weet precies waar elke bout zit, en ze zijn allemaal gericht op hetzelfde punt.' },
      { t: 130, wie: 'Pim', tekst: 'Een rij schotels op een draad. Ik zeg: als ze aanvallen, komen ze in een rij.' },
      { t: 250, wie: 'Tjits', tekst: 'Het ritme wordt steeds dikker, alsof er iets dichterbij komt.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-14, -18], [14, -18]] },
      { t: 100, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Langs de rij! Een groep met een tank erbij.' } },
      { t: 180, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 270, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Westerbork is vrij. Bas richt de veertien schotels op de leegte en zegt dat de stilte tussen twee tellen precies lang genoeg is om iets te horen.' }));

  M.push(M0('Noordwijk', { kaart: 'e-nl-noordwijk', vij: [AL({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -32, 4], [0, 'toren', -32, 10]],
    echt: 'In Noordwijk staat het grootste technische centrum van de Europese ruimtevaartorganisatie ESA (ESTEC), sinds ongeveer 1965. Satellieten worden er getest in een grote hal, op trilplaten en in een vacuumkamer.',
    tekst: 'Het centrum waar Europa zijn satellieten test. Eline, ingenieur, heeft de plannen van wat er boven hangt. Deel je ze met iedereen, of houd je ze geheim? Het Bewind komt langs het strand. Houd de hal.',
    terug: () => 'Westerbork is vrij. Westwaarts naar de duinen, naar de plek waar satellieten worden getest.',
    keuze: { id: 'H2', vraag: 'Eline heeft de meetgegevens van het schip. Als je ze deelt met alle landen, weet iedereen wat er komt. Als je ze geheim houdt, ben je niet afhankelijk van anderen. Wat kies je?', opties: [
      { w: 'delen', label: 'Deel de gegevens', gevolg: 'De gegevens gaan naar alle hoofdsteden. Eline zegt dat ze nu niet alleen meer aan het rekenen zijn.' },
      { w: 'geheim', label: 'Houd ze geheim', gevolg: 'De gegevens blijven in de kluis. Eline zegt dat geheimen zwaarder wegen dan ze lijken.' }] },
    stappen: [{ t: 10, wie: 'Eline', tekst: 'Eline, ingenieur. Elke satelliet gaat hier eerst door de trilplaat. Wat er boven hangt, is nooit getest, en het klinkt alsof het dat weet.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme komt nu van meerdere plekken tegelijk. Het komt dichterbij.' },
      { t: 15, als: plan, wie: 'Eline', tekst: 'Alle hoofdsteden hebben de gegevens. Er komen berichten binnen van mensen die zelf nooit durfden te bellen.' }],
    gebeurt: [
      { t: 30, als: plan, soort: 'kolom', van: [-58, 0], kinds: [['soldaat', 4], ['raket', 2], ['jeep', 1]], wat: 'Hulp uit de hoofdsteden' },
      { t: 100, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over het strand! Een groep met een tank erbij.' } },
      { t: 190, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: (k) => k.H2 === 'delen' ? 'De gegevens van Noordwijk zijn gedeeld. Eline zegt dat een geheim dat iedereen kent het veiligste geheim is.' : 'De gegevens van Noordwijk liggen in de kluis. Eline zegt dat ze elke nacht denkt aan wat ze nog niet vertelde.' }));

  M.push(M0('Darmstadt', { kaart: 'e-de-darmstadt', vij: [AL({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, -6], [0, 'toren', -34, 0]],
    echt: 'In Darmstadt zit het controlecentrum van ESA (ESOC, sinds 1967), waar de satellieten en sondes van Europa worden bestuurd. De controlekamer heeft een groot scherm met de banen van alle toestellen.',
    tekst: 'Een controlekamer met een muur van schermen. Kurt, vluchtleider, ziet een lijn die niet bij een satelliet hoort. Hij kan het schip volgen. Het Bewind wil de kamer. Houd de toren en volg de lijn.',
    terug: (k) => 'Noordwijk is vrij.' + (plan(k) ? ' De gegevens zijn gedeeld.' : ' De gegevens zijn geheim.') + ' Zuidoostwaarts naar de controlekamer van Europa.',
    stappen: [{ t: 10, wie: 'Kurt', tekst: 'Kurt, vluchtleider. Eenentwintig jaar stuurde ik toestellen door het donker. Dit is het eerste wat terug stuurt.' },
      { t: 130, wie: 'Pim', tekst: 'Een zaal vol schermen. Ik zeg: de tank buiten is het enige wat ik snap.' },
      { t: 250, wie: 'Tjits', tekst: 'De lijn op het scherm wordt steeds scherper. Het schip beweegt, heel langzaam, naar het noordwesten.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-14, 18], [14, 18]] },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 190, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over het park! Een groep met een tank erbij.' } },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Darmstadt is vrij. Kurt tekent de baan van het schip op het grote scherm en zegt dat het naar het noordwesten wijst, naar een haven die hij niet kent.' }));

  M.push(M0('Jodrell Bank', { kaart: 'e-uk-jodrell', geld: 1600, vij: [AL({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, 6], [0, 'toren', -34, 12]],
    echt: 'Jodrell Bank in het noordwesten van Engeland heeft de Lovell-telescoop (1957), een schotel van 76 meter op een draaiende voet. Het is een van de grootste draaibare radiotelescopen ter wereld en staat sinds 2019 op de werelderfgoedlijst.',
    tekst: 'Een schotel zo groot als een stadion, op een voet die draait. Dr. Patel kan hem op het schip richten en dan zien wat het doet, of hem juist wegdraaien zodat het schip niet merkt dat jullie kijken. Het Bewind sluit de weg af. Houd de schotel.',
    terug: () => 'Darmstadt is vrij. Naar Engeland, naar de grootste schotel van het continent.',
    keuze: { id: 'H3', vraag: 'Dr. Patel kan de schotel op het schip richten, zodat je het ziet, maar dan ziet het schip ook jou. Of ze draait hem weg en kijkt alleen met de kleine schotels. Wat kies je?', opties: [
      { w: 'draai', label: 'Richt de grote schotel', gevolg: 'De schotel draait langzaam omhoog. Patel zegt dat ze nog nooit zoveel gewicht zo zacht zag bewegen.' },
      { w: 'weg', label: 'Draai hem weg', gevolg: 'De schotel kijkt naar de grond. Patel zegt dat wegkijken ook een manier is van opletten.' }] },
    stappen: [{ t: 10, wie: 'Patel', tekst: 'Dr. Patel. De telescoop is ouder dan ik, en hij heeft al meer gezien dan ik ooit zal begrijpen. Vannacht kijkt er iets terug.' },
      { t: 130, wie: 'Tjits', tekst: 'Het ritme ruikt naar metaal. Het schip is boven Nederland gestopt, bijna stil.' },
      { t: 15, als: schotel, wie: 'Patel', tekst: 'We zien het. Het is groter dan een stad, en het heeft geen enkel licht aan.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-14, -16], [14, -16]] },
      { t: 100, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de weilanden! Een groep met een tank erbij.' } },
      { t: 190, soort: 'rooftocht', kinds: [['jeep', 3]] },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: (k) => k.H3 === 'draai' ? 'De grote schotel bij Jodrell Bank heeft het schip gezien. Patel zegt dat ze nu weet hoe klein ze is, en dat dat een geschenk is.' : 'De grote schotel bij Jodrell Bank kijkt naar de grond. Patel zegt dat het schip nog steeds niet weet wie er kijkt.' }));

  M.push(M0('Kiruna', { kaart: 'e-se-kiruna', geld: 1500, vij: [AL({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, -4], [0, 'toren', -34, 4]],
    echt: 'Bij Kiruna in Zweeds Lapland ligt Esrange (sinds 1966), een lanceerplaats voor onderzoeksraketten en ballonnen. Het noorderlicht is er in de winter bijna elke nacht te zien. In deze streek vriest het ruim dertig graden.',
    tekst: 'Een sneeuwvlakte met een lanceertoren onder het noorderlicht. Sigrid, raketbouwer, heeft een raket klaarstaan met een lamp aan boord: een boodschap voor het schip. Lanceer je hem met licht, of laat je hem staan? Het Bewind komt door het bos. Houd de toren.',
    terug: (k) => 'Jodrell Bank is vrij.' + (schotel(k) ? ' De schotel heeft het schip gezien.' : ' De schotel kijkt weg.') + ' Noordwaarts, onder het noorderlicht.',
    keuze: { id: 'H4', vraag: 'Sigrid kan de raket lanceren met een felle lamp: dan weet het schip waar je bent, maar jullie ook waar het naar kijkt. Of ze houdt de raket klaar en wacht. Wat kies je?', opties: [
      { w: 'licht', label: 'Lanceer de raket', gevolg: 'De raket gaat omhoog en laat een lange lichtstreep achter. Sigrid zegt dat het mooi is, en een tikje dom.' },
      { w: 'wacht', label: 'Wacht', gevolg: 'De raket blijft staan. Sigrid zegt dat een raket in rust het eerlijkste is wat er bestaat.' }] },
    stappen: [{ t: 10, wie: 'Sigrid', tekst: 'Sigrid, raketbouwer. Het is dertig graden onder nul. Mijn handen doen pijn, maar mijn raket doet het.' },
      { t: 130, wie: 'Pim', tekst: 'Het noorderlicht beweegt mee met het ritme. Ik wil niet weten waarom.' },
      { t: 15, als: licht, wie: 'Sigrid', tekst: 'Hij is weg. Nu kijken we of er iets terugkijkt.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-12, -18], [12, -18]] },
      { t: 100, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Uit het bos! Een groep met een tank erbij.' } },
      { t: 180, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 270, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: (k) => k.H4 === 'licht' ? 'De raket van Kiruna is gelanceerd. Sigrid zegt dat een lichtstreep een boodschap is, ook als niemand weet wat er staat.' : 'De raket van Kiruna wacht nog. Sigrid zegt dat een goede lancering weet wanneer ze niet nodig is.' }));

  M.push(M0('Teide', { kaart: 'e-es-teide', vij: [AL({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -32, 4], [0, 'toren', -32, 10]],
    echt: 'Het Teide-observatorium op Tenerife ligt op ongeveer 2400 meter hoogte, boven de wolken. De lucht is er zo helder en droog dat er zonnetelescopen en sterrenwachten staan. De Teide zelf is de hoogste berg van Spanje.',
    tekst: 'Een berghelling boven de wolken met witte koepels. Pablo, waarnemer, ziet het schip schuiven. Het Bewind heeft de weg afgesloten. Houd de koepels en volg het schip tot het eindpunt.',
    terug: (k) => 'Kiruna is vrij.' + (licht(k) ? ' De lichtstreep is nog te zien.' : ' De raket wacht.') + ' Zuidwaarts, naar de helderste lucht van Europa.',
    stappen: [{ t: 10, wie: 'Pablo', tekst: 'Pablo, waarnemer. Hier boven is de lucht zo helder dat je het eind van de wereld ziet, en vannacht begint hij te bewegen.' },
      { t: 130, wie: 'Tjits', tekst: 'Het schip zakt. Het gaat naar het noorden, naar het water. Naar een haven.' },
      { t: 250, wie: 'Verheul', tekst: 'Een kennisgeving. Het peil, Bosma, wordt niet gemeten met sterren. Het wacht al op u.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-14, -16], [14, -16]] },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 190, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de rotsen! Een groep met een tank erbij.' } },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Teide is vrij. Pablo zet zijn kijker neer en zegt dat het schip naar het noorden wijst, naar een haven aan een groot meer.' }));

  M.push(M0('Stavoren', { kaart: 'e-nl-stavoren', geld: 1800, silo: true, vij: [AL({ geld: 450, moe: 'licht' }), NLV({ geld: 350, silo: false, moe: 'licht' })],
    start: [[0, 'toren', -36, 4], [0, 'toren', -36, 10]],
    echt: 'Stavoren is een klein havenstadje aan het IJsselmeer en was in de middeleeuwen een rijke handelsstad. Het verhaal van het Vrouwtje van Stavoren is een sage: een rijke vrouw wier schepen vergingen. Het beeld van het Vrouwtje staat op de dijk.',
    tekst: 'De cirkel is rond. Boven het kleine havenstadje hangt het schip, en Trijn, de oude gids van het Vrouwtje, wacht bij het beeld. Het Bewind en de gasten van boven staan samen op de dijk. Houd de haven en breek het ritme.',
    terug: (k) => 'Teide is vrij.' + (antw(k) ? ' Het antwoord uit Dwingeloo is aangekomen.' : '') + (plan(k) ? ' De hoofdsteden staan achter je.' : '') + ' Naar het stadje waar het begon, en waar het eindigt.',
    stappen: [{ t: 10, wie: 'Trijn', tekst: 'Trijn. Ik vertel het verhaal van het Vrouwtje al zestig jaar. Het gaat over hebzucht en over een schip dat te laat thuiskwam. Dit schip komt niet te laat, het komt precies op tijd.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme is nu een enkele toon. Elke golf van het meer klopt mee. Dit is de bron, Bosma.' },
      { t: 250, wie: 'Verheul', tekst: 'Een laatste kennisgeving. U hebt Europa doorkruist, Bosma, en het peil was de hele tijd boven uw hoofd. Ik beloof u niets, maar ik sta aan uw kant.' }],
    gebeurt: [
      { t: 5, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-20, 20], [-20, 6]] },
      { t: 100, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de dijk! Een groep met een tank erbij.' } },
      { t: 170, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['jeep', 3]], van: [52, -26] },
      { t: 240, soort: 'rooftocht', kinds: [['jeep', 3]] },
      { t: 310, soort: 'hinderlaag', kinds: [['soldaat', 5], ['raket', 2]], afstand: 10 }],
    journaal: () => 'Stavoren is vrij en het schip is stil. Trijn staat bij het beeld van het Vrouwtje en zegt dat sommige verhalen pas klaar zijn als ze in het echt zijn gebeurd.' }));

  E.registreer({ deel: 9, titel: 'Aliens en Ruimte', kaarten: K, missies: M, opKeuzes(k) { E.keuzes = k; } });
})();
