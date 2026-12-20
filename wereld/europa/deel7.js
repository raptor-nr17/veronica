// europa/deel7.js -- Havenoorlog Europa, DEEL 7: OOST-EUROPA EN DE BALKAN (12 missies). Alleen gegevens; de motor rekent en tekent.
// Verhaal: na de Noordkaap draait het signaal om: het echo-ritme komt nu van de oostkant, door steden die ooit door een muur gescheiden
// waren. Nieuwe stemmen: Greta Hahn (stadsgids, Berlijn), Jakub (hoornblazer van Krakau), Lena Nowak (schrijfster, Warschau),
// Mihaly (veerman, Boedapest), Dragana (ingenieur, Belgrado), Nikos (gids, Athene), Deniz (veerschipper, Istanboel). Vier keuzes: F1 (Berlijn),
// F2 (Krakau), F3 (Belgrado), F4 (Dubrovnik). Alle feiten komen uit eigen kennis en zijn niet online nagekeken.
(function () {
  'use strict';
  const E = window.EUROPA_DELEN; if (!E) return;
  const V = (volk) => (o) => Object.assign({ leger: 'land', volk }, o);
  const DE = V('de'), PL = V('pl'), HU = V('hu'), RO = V('ro'), BK = V('bk'), GR = V('gr'), TR = V('tr');
  function sloot(h, a, b, c, br, gaten) {
    const uit = []; let van = a;
    for (const [g1, g2] of (gaten || []).concat([[b, b]]).sort((p, q) => p[0] - q[0])) {
      if (g1 > van) uit.push(h ? [van, c - br / 2, g1, c + br / 2] : [c - br / 2, van, c + br / 2, g1]);
      van = Math.max(van, g2);
    }
    return uit;
  }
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
  const brugAt = (h, c, gaten) => gaten.map(([g1, g2]) => h ? [(g1 + g2) / 2, c] : [c, (g1 + g2) / 2]);
  const K = {};

  K['e-de-berlijn'] = { naam: 'Berlijn', tekst: 'een rivier met bruggen, een poort met een wagen erop, een hoge tv-toren en een kale strook waar ooit een muur stond', MX: 56, MZ: 34, bomen: 20,
    basis: [[-42, -12], [34, 14]],
    velden: [[-52, -26], [-38, -24], [-24, -26], [-8, -24], [-50, -4], [-34, -10], [-20, -8], [-46, -16], [-10, -12], [0, -22], [-30, -20]],
    water: sloot(true, -56, 56, 2, 6, [[-6, 4], [24, 32]]), brug: brugAt(true, 2, [[-6, 4], [24, 32]]), wal: [[9, -34, 11, -10], [9, -4, 11, 8], [9, 16, 11, 34]], weg: [[-56, -14, 8, -13]], bos: [[-56, 28, -48, 34]],
    hoog: [[-4, -8, 3.5, 'Poort', 'toren'], [26, -14, 4, 'Tv-toren', 'toren']] };
  K['e-de-praag'] = { naam: 'Praag', tekst: 'een rivier met een stenen brug vol standbeelden, een burcht op een heuvel en een klok die elk uur beweegt', MX: 54, MZ: 32, bomen: 22,
    basis: [[-42, -14], [32, 10]],
    velden: [[-50, -24], [-36, -22], [-22, -24], [-8, -22], [-48, -4], [-36, 8], [-24, 14], [-44, 24], [-14, 26], [20, -22], [44, -12]],
    water: sloot(false, -32, 32, 2, 8, [[2, 12], [22, 30]]), brug: brugAt(false, 2, [[2, 12], [22, 30]]), dijk: [[-34, 8, -20, 22]], steeg: [[-14, -6, -6, -4]], weg: [[-54, -12, -4, -11]], bos: [[-54, 24, -46, 30]],
    hoog: [[-26, 14, 4, 'Burcht', 'toren'], [4, -2, 3, 'Klokkentoren', 'toren']] };
  K['e-at-wenen'] = { naam: 'Wenen', tekst: 'een brede rivier in het noorden, een ring van paleizen rond de binnenstad en een kathedraal met een gekleurd dak', MX: 56, MZ: 34, bomen: 20,
    basis: [[-44, -8], [26, -12]],
    velden: [[-52, -24], [-38, -26], [-22, -24], [-6, -26], [10, -26], [28, -26], [46, -22], [-50, 6], [-30, 10], [-10, 12], [44, 8]],
    water: sloot(true, -60, 60, 26, 10, [[-8, 2]]), brug: brugAt(true, 26, [[-8, 2]]), steeg: [[-10, -4, 12, -2], [-10, 2, 12, 4]], dijk: [[-60, 20, 60, 21]], weg: [[-56, -1, 56, 0.2]], bos: [[44, 22, 54, 28]],
    hoog: [[0, 0, 4, 'Kathedraal', 'toren'], [-20, 6, 3, 'Keizerlijke burcht', 'toren']] };
  K['e-pl-krakau'] = { naam: 'Krakau', tekst: 'een heuvel met een koningsburcht aan de rivier, een enorm marktplein en een kerktoren met een hoornblazer', MX: 56, MZ: 32, bomen: 20,
    basis: [[-44, 0], [14, 18]],
    velden: [[-52, -22], [-38, -24], [-24, -26], [-52, 20], [-38, 24], [-24, 22], [-10, -14], [-10, 14], [12, -22], [2, 24], [48, -12]],
    water: sloot(false, -32, 32, 26, 6, [[-8, 16]]), brug: brugAt(false, 26, [[-8, 16]]), dijk: [[14, -14, 22, -2]], steeg: [[-12, -8, 6, -6], [-12, 4, 6, 6]], weg: [[-56, -1, 14, 0.2]], bos: [[44, -32, 54, -26]],
    hoog: [[-3, 0, 4, 'Hoornblazerstoren', 'toren'], [18, -8, 3.5, 'Koningsburcht', 'toren']] };
  K['e-pl-warschau'] = { naam: 'Warschau', tekst: 'een brede rivier aan de oostkant, een oude binnenstad die na de oorlog steen voor steen is herbouwd en een hoge toren uit de jaren vijftig', MX: 56, MZ: 34, bomen: 22,
    basis: [[-40, 0], [20, -12]],
    velden: [[-50, -22], [-36, -26], [-22, -24], [-8, -24], [6, -26], [-50, 14], [-36, 22], [-20, 24], [-6, 18], [10, 20], [26, 22]],
    water: [[36, -34, 44, 34]], dijk: [[34, -34, 36, 34]], wal: [[-8, -8, -3, -4]], steeg: [[-16, 6, 4, 8]], weg: [[-56, -1, 34, 0.2]], bos: [[-56, -34, -46, -28]],
    hoog: [[6, 8, 3, 'Oude stad', 'toren'], [-18, -6, 4, 'Hoge toren', 'toren']] };
  K['e-hu-boedapest'] = { naam: 'Boedapest', tekst: 'een brede rivier tussen een heuvelige oude stad en een vlakke nieuwe stad, een kettingbrug en een parlement aan het water', MX: 56, MZ: 34, bomen: 20,
    basis: [[-44, 10], [36, -8]],
    velden: [[-52, -22], [-38, -24], [-24, -26], [-52, 26], [-38, 28], [-24, 22], [-14, 4], [-14, -12], [-24, 0], [24, -22], [44, 20]],
    water: sloot(false, -34, 34, 0, 10, [[-6, 2], [22, 30]]).concat([[-34, 12, -24, 18]]), brug: brugAt(false, 0, [[-6, 2], [22, 30]]), dijk: [[-52, -34, -22, -10]], weg: [[-56, 7, -6, 8.2]], bos: [[44, -34, 54, -28]],
    hoog: [[-30, -14, 4, 'Burcht', 'toren'], [14, -6, 3.5, 'Parlement', 'toren']] };
  K['e-rs-belgrado'] = { naam: 'Belgrado', tekst: 'een vesting op een rots waar twee rivieren samenkomen, een oude stad op de oever en brede bruggen', MX: 56, MZ: 34, bomen: 20,
    basis: [[-44, 12], [34, -4]],
    velden: [[-52, 26], [-38, 24], [-24, 28], [-52, 6], [-38, 8], [-20, 14], [-8, 22], [-30, -22], [-12, 16], [-4, 6], [30, -22]],
    water: sloot(true, -60, 0, -6, 6, [[-30, -22]]).concat(sloot(false, -34, 34, 4, 8, [[8, 18]])), brug: brugAt(true, -6, [[-30, -22]]).concat(brugAt(false, 4, [[8, 18]])), dijk: [[-14, -2, -4, 10]], weg: [[-56, 18, 0, 19.2]], bos: [[44, 22, 54, 30]],
    hoog: [[-10, 4, 4, 'Vesting', 'toren'], [-30, -12, 2.5, 'Brug', 'toren']] };
  K['e-ro-boekarest'] = { naam: 'Boekarest', tekst: 'brede lanen, een enorm paleis dat de helft van de stad lijkt te beslaan en een rivier met een lage oever', MX: 56, MZ: 34, bomen: 18,
    basis: [[-42, 0], [34, -6]],
    velden: [[-52, -22], [-38, -24], [-22, -26], [-6, -24], [10, -26], [26, -26], [44, -22], [-50, 12], [-34, 8], [-18, 10], [46, 10]],
    water: sloot(true, -56, 56, 22, 4, [[-8, 0]]), brug: brugAt(true, 22, [[-8, 0]]), wal: [[8, 6, 16, 12]], weg: [[-56, -1, 56, 0.2]], bos: [[-56, 28, -46, 34]],
    hoog: [[12, 9, 4, 'Parlementspaleis', 'toren'], [-20, -10, 2.5, 'Boulevardpoort', 'toren']] };
  K['e-ba-sarajevo'] = { naam: 'Sarajevo', tekst: 'een smalle vallei tussen hoge bergen, een kleine rivier met stenen bruggen en een markt met koperen bakjes', MX: 56, MZ: 34, bomen: 40,
    basis: [[-46, 8], [46, 6]],
    velden: [[-36, 6], [-24, 10], [-14, 6], [-4, 10], [8, 6], [20, 10], [32, 6], [-44, 12], [38, 12]],
    water: sloot(true, -56, 56, -4, 3, [[-30, -22], [0, 8], [28, 36]]), brug: brugAt(true, -4, [[-30, -22], [0, 8], [28, 36]]), wal: [[-56, 16, 56, 34], [-56, -34, 56, -16]], weg: [[-56, 3, 56, 4.2]], bos: [[-50, 12, -38, 14]],
    hoog: [[-2, 8, 3, 'Markt', 'toren'], [20, -8, 2.5, 'Stenen brug', 'toren']] };
  K['e-hr-dubrovnik'] = { naam: 'Dubrovnik', tekst: 'een kleine stad in een muur van steen aan een blauwe zee, een lange hoofdstraat en rode daken', MX: 56, MZ: 34, bomen: 14,
    basis: [[-44, -10], [10, -2]],
    velden: [[-52, -26], [-38, -26], [-22, -28], [-6, -30], [14, -30], [30, -26], [46, -26], [-50, 8], [-34, 10], [40, 6], [46, -8]],
    water: [[-60, 24, 60, 36]], wal: boog(10, -2, 16, 3, 0, 360, [[-20, 20], [160, 200]]), dijk: [[-60, 20, 60, 24]], steeg: [[2, -3, 18, -1]], weg: [[-56, -11, -10, -9.8]], bos: [[-60, -36, -52, -30]],
    hoog: [[10, -2, 3, 'Klokkentoren', 'toren'], [26, 8, 2.5, 'Havenfort', 'toren']] };
  K['e-gr-athene'] = { naam: 'Athene', tekst: 'een droge vlakte met rotsachtige heuvels, een tempel op een hoge rots en olijfbomen langs stoffige wegen', MX: 56, MZ: 34, bomen: 14,
    basis: [[-42, 10], [30, -10]],
    velden: [[-52, -22], [-38, -24], [-22, -26], [-6, -26], [10, -28], [26, -26], [44, -24], [-50, 26], [-30, 26], [-12, 22], [44, 14]],
    dijk: [[-8, -8, 8, 4]], wal: [[-22, -4, -18, -1], [12, 4, 16, 8]], weg: [[-56, 7, 56, 8.2]], bos: [[-56, 14, -44, 20], [36, 20, 52, 28]],
    hoog: [[0, -2, 4, 'Tempelrots', 'toren'], [-30, -12, 2.5, 'Markt', 'toren']] };
  K['e-tr-istanboel'] = { naam: 'Istanboel', tekst: 'een zeestraat tussen twee werelddelen met een brug, een gouden baai, een grote koepelkerk en dichte straten', MX: 60, MZ: 36, bomen: 16,
    basis: [[-44, 12], [14, 10], [38, -18]],
    velden: [[-54, 28], [-38, 26], [-22, 24], [-52, 6], [-38, 8], [-24, 10], [-12, 22], [-14, 18], [-30, -22], [-46, -14], [28, -22]],
    water: sloot(false, -36, 36, 0, 14, [[-6, 6]]).concat(sloot(true, -60, -7, -8, 5, [[-30, -24]])), brug: brugAt(false, 0, [[-6, 6]]).concat(brugAt(true, -8, [[-30, -24]])), dijk: [[7, -36, 9, 36]], weg: [[-56, 15, -10, 16.2]], bos: [[44, 26, 56, 34]],
    hoog: [[-34, 16, 4, 'Koepelkerk', 'toren'], [26, 14, 3, 'Brugtoren', 'toren']] };

  // ---------- de missies ----------
  const M = [];
  const poort = (k) => k.F1 === 'open', hoorn = (k) => k.F2 === 'blaas', brug = (k) => k.F3 === 'bouw', ketting = (k) => k.F4 === 'ketting';
  const EK = [['soldaat', 4], ['tank', 1]];
  const M0 = (naam, o) => Object.assign({ naam, geld: 1400, moeilijk: 'makkelijk', silo: false }, o);

  M.push(M0('Berlijn', { kaart: 'e-de-berlijn', geld: 1600, vij: [DE({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -30, -10], [0, 'toren', -30, -16]],
    echt: 'Berlijn was van 1961 tot 1989 door een muur in tweeen gedeeld. De Brandenburger Tor (1791) stond bijna dertig jaar in een afgesloten strook. De tv-toren (1969) is ruim 360 meter hoog. Tegenwoordig is de stad vol bruggen en parken.',
    tekst: 'Een stad die ooit door een muur werd gedeeld. De strook midden op de kaart is een muur met drie poorten; het Bewind zit aan de andere kant. Greta Hahn, stadsgids, kent elke doorgang. Open of sluit je de poort? Neem de bruggen en sloop hun kamp.',
    terug: () => 'De Noordkaap is vrij. Het signaal draait: de echo komt nu uit het oosten, uit een stad die eens in twee delen lag.',
    keuze: { id: 'F1', vraag: 'Greta Hahn kan de middelste poort van de muur openen: dan komt hulp uit het oosten, maar het Bewind ook. Open je de poort, of houd je haar dicht?', opties: [
      { w: 'open', label: 'Open de poort', gevolg: 'De poort gaat open. Hulp uit het oosten stroomt binnen, en het Bewind ziet een gat in je lijn.' },
      { w: 'dicht', label: 'Houd haar dicht', gevolg: 'De muur blijft. Greta zegt dat ze die muur nooit meer zag en dat ze het niet verwachtte van zichzelf.' }] },
    stappen: [{ t: 10, wie: 'Greta', tekst: 'Greta Hahn, stadsgids. Mijn grootmoeder woonde aan de verkeerde kant van de muur. Ik loop hier zodat niemand vergeet waar de grens liep.' },
      { t: 110, wie: 'Pim', tekst: 'Een poort met een wagen erop. Een tv-toren die tot in de wolken steekt. Ik hou niet van torens, maar ik wil hier wel op.' },
      { t: 250, wie: 'Tjits', tekst: 'Het ritme komt uit de tv-toren. Het Bewind zendt het in alle richtingen tegelijk. Dat is het gevaarlijkste.' },
      { t: 15, als: poort, wie: 'Greta', tekst: 'De poort is open. Mijn familie komt eraan, met wat ze kunnen dragen. Het is geen leger, maar het is veel.' }],
    gebeurt: [
      { t: 20, als: poort, soort: 'kolom', van: [56, 0], kinds: [['soldaat', 4], ['raket', 2], ['jeep', 1]], wat: 'Hulp door de poort' },
      { t: 100, soort: 'golf', kinds: [['soldaat', 5], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Door de poort! Een groep met een tank erbij.' } },
      { t: 170, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: (k) => k.F1 === 'open' ? 'De poort in Berlijn staat open. Greta zegt dat het de eerste keer is dat ze de wind van de andere kant voelde.' : 'De poort in Berlijn blijft dicht. Greta zegt dat sommige muren een tweede dienst bewijzen als je ze niet meer nodig hebt.' }));

  M.push(M0('Praag', { kaart: 'e-de-praag', vij: [DE({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -32, -12], [0, 'toren', -32, -6]],
    echt: 'Praag ligt aan de Moldau. De Karelsbrug (begonnen in 1357) is een stenen brug met dertig beelden. De burcht is een van de grootste kasteelcomplexen ter wereld, en de astronomische klok in het stadhuis (1410) beweegt elk uur.',
    tekst: 'Een stenen brug met standbeelden, een burcht op een heuvel en een klok die het uur slaat. Het Bewind houdt de burcht. De brug is de enige weg, en de heuvel geeft wie erop staat extra bereik.',
    terug: (k) => 'Berlijn is vrij.' + (k.F1 === 'open' ? ' Hulp uit het oosten komt met je mee.' : ' De muur bleef dicht.') + ' Zuidoostwaarts naar de gouden stad aan de Moldau.',
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Dertig beelden op een brug. Ik zeg: als ze konden praten, zouden ze nu allemaal tegelijk schreeuwen.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme komt van de klok. Elk uur, wanneer de beelden bewegen, klinkt het ritme erdoorheen.' },
      { t: 240, wie: 'Verheul', tekst: 'Een kennisgeving. Een klok wordt niet gestopt door een leger, Bosma. Het peil is geduldiger dan tijd.' }],
    gebeurt: [
      { t: 90, soort: 'kolom', van: [-56, -10], kinds: [['soldaat', 3], ['raket', 1]], wat: 'Studenten komen te hulp' },
      { t: 160, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 230, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de brug! Een groep met een tank erbij.' } },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Praag heeft de brug terug. De klok slaat op de minuut en een toerist kijkt voor het eerst echt omhoog.' }));

  M.push(M0('Wenen', { kaart: 'e-at-wenen', vij: [DE({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, -4], [0, 'toren', -34, 4]],
    echt: 'Wenen ligt aan de Donau. De Ringstrasse (rond 1860) omringt de oude binnenstad met paleizen en theaters. De Stephansdom heeft een dak met kleurige tegels in een zigzagpatroon, en de Hofburg was eeuwenlang de burcht van de keizers.',
    tekst: 'Een ring van paleizen rond een kathedraal met een kleurig dak, en een rivier in het noorden. De steegjes in het midden zijn te smal voor tanks. Het Bewind zit achter de ring. Neem de ring, dan het hart.',
    terug: () => 'Praag is vrij. Langs de Donau naar een stad van paleizen en kathedralen.',
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Een stad met een ring rond het midden, als een hoed. Ik zeg: wie het midden wil, moet eerst de rand over.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme zit in de klokken van de kathedraal. Het Bewind laat ze mee-luiden op een tel die je alleen hoort als je het weet.' },
      { t: 230, wie: 'Pim', tekst: 'In de steegjes past geen tank. Dat is mijn kans, en de hunne ook.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-14, -12], [14, -12]] },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 190, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de ring! Een groep met een tank erbij.' } },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Wenen is vrij. De kathedraal luidt, en voor het eerst klinkt het gewoon als klokken.' }));

  M.push(M0('Krakau', { kaart: 'e-pl-krakau', vij: [PL({ geld: 300, moe: 'licht' })],
    start: [[0, 'toren', -34, -6], [0, 'toren', -34, 4]],
    echt: 'Krakau heeft een van de grootste middeleeuwse marktpleinen van Europa. Elk uur klinkt vanaf een kerktoren een trompetsignaal (de hejnal) dat midden in een noot stopt, ter herinnering aan een wachter die volgens de overlevering werd getroffen door een pijl. Op de Wawel-heuvel staat de koningsburcht.',
    tekst: 'Een groot plein met een toren waar elk uur een hoorn klinkt, en een koningsburcht op een heuvel. Jakub blaast die hoorn. Het Bewind wil hem stilleggen. Blaas hij het signaal, dan roept hij hulp. Neem het plein en de burcht.',
    terug: (k) => 'Wenen is vrij.' + (k.F1 === 'open' ? ' Hulp uit het oosten loopt mee naar Polen.' : '') + ' Noordoostwaarts naar het plein met de hoorn.',
    keuze: { id: 'F2', vraag: 'Jakub kan zijn hoorn blazen vanaf de toren: de hele stad en de buurt hoort het en komt helpen, maar het Bewind weet ook waar je bent. Blaast hij, of blijft hij stil?', opties: [
      { w: 'blaas', label: 'Laat hem blazen', gevolg: 'Het signaal klinkt over het plein. Hulp komt uit de omgeving, en het Bewind richt zijn vuur erop.' },
      { w: 'stil', label: 'Blijf stil', gevolg: 'De toren blijft stil. Jakub zegt dat de stilte voor een hoorn ook een soort lied is.' }] },
    stappen: [{ t: 8, wie: 'Jakub', tekst: 'Jakub, hoornblazer. Elk uur blaas ik het signaal en elk uur stop ik midden in een noot. Het is geen grap, het is een eed.' },
      { t: 120, wie: 'Marcel', tekst: 'Een hoornblazer, ver van huis. Ik herken hem aan zijn ademhaling. Hij blaast niet om het geluid, maar om wie het hoort.' },
      { t: 15, als: hoorn, wie: 'Jakub', tekst: 'Ik blaas! Het klinkt over het hele plein. Wie het hoort weet dat de stad nog wakker is.' }],
    gebeurt: [
      { t: 25, als: hoorn, soort: 'kolom', van: [-56, 12], kinds: [['soldaat', 4], ['raket', 2], ['jeep', 1]], wat: 'De stad komt helpen' },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 190, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de rivier! Een groep met een tank erbij.' } },
      { t: 290, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: (k) => k.F2 === 'blaas' ? 'Het signaal van Krakau klinkt. Jakub houdt midden in de noot op, zoals altijd, en de stad wacht op de rest.' : 'Krakau blijft stil. Jakub zegt dat zelfs de zwijgende hoorn nog een hoorn is.' }));

  M.push(M0('Warschau', { kaart: 'e-pl-warschau', doel: 'fort', fortS: 360, vij: [PL({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -30, -6], [0, 'toren', -30, 4]],
    echt: 'Warschau werd in de Tweede Wereldoorlog voor het grootste deel verwoest; de oude binnenstad is daarna steen voor steen herbouwd en staat op de werelderfgoedlijst. De Wisla loopt door de stad, en het Paleis van Cultuur (1955) is een hoge toren in het midden.',
    tekst: 'Een stad die al eens volledig is herbouwd. Het Bewind valt aan over de brede Wisla. Lena Nowak, schrijfster, doet verslag. Houd de oude stad ruim zes minuten, tot de hulp er is. De muren van de oude stad geven dekking.',
    terug: () => 'Krakau staat. Noordwaarts naar een stad die opnieuw is opgebouwd.',
    stappen: [{ t: 8, wie: 'Lena', tekst: 'Lena Nowak, schrijfster. Ik schrijf op wat ik zie. Vandaag is het simpel: een stad die niet wil zakken. Herbouwd, en nu opnieuw bedreigd.' },
      { t: 130, wie: 'Tjits', tekst: 'Een vloot op de rivier. Ze komen over het water, vanuit het oosten.' },
      { t: 300, wie: 'Tjits', tekst: 'Nog dertig seconden, dan is de hulp er.' }],
    gebeurt: [
      { t: 70, soort: 'golf', kinds: [['soldaat', 4]], schaal: false, zeg: { wie: 'Pim', tekst: 'Eerste groep, vanuit het oosten. Over de dijk.' } },
      { t: 150, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 230, soort: 'golf', kinds: [['tank', 1], ['soldaat', 3]], schaal: false },
      { t: 320, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 8 }],
    journaal: () => 'Warschau houdt zijn oude stad. Lena schrijft dat de stenen niet ouder zijn dan zeventig jaar en toch als vanouds klinken.' }));

  M.push(M0('Boedapest', { kaart: 'e-hu-boedapest', vij: [HU({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, 6], [0, 'toren', -34, 14]],
    echt: 'Boedapest ligt aan weerszijden van de Donau: Buda op de heuvels in het westen en Pest op de vlakte in het oosten. De Kettingbrug (1849) was de eerste vaste brug over de rivier. Het stadsdeel heeft warme baden uit de Romeinse en Turkse tijd.',
    tekst: 'Een rivier tussen een heuvelige oude stad en een vlakke nieuwe stad. Mihaly, veerman, kent de stroming. Er zijn twee bruggen, de Kettingbrug en een zuidelijke. Neem de Kettingbrug, dan de vlakte. De heuvel geeft extra bereik.',
    terug: (k) => 'Warschau houdt stand.' + (k.F2 === 'blaas' ? ' Het signaal van Krakau klinkt nog door.' : '') + ' Langs de rivier naar het zuiden, naar twee steden die een rivier delen.',
    stappen: [{ t: 8, wie: 'Mihaly', tekst: 'Mihaly, veerman. Twee steden, een rivier. De brug bindt ze, ik breng de rest. Zeg maar waar naartoe.' },
      { t: 120, wie: 'Pim', tekst: 'Een parlement dat eruitziet als een kerk en een kerk die eruitziet als een parlement. Ik zeg: het ligt er maar aan wie er staat.' },
      { t: 240, wie: 'Tjits', tekst: 'Het ritme komt uit een badhuis. Het Bewind heeft een zender in het warme water gezet. Dat dempt het geluid.' }],
    gebeurt: [
      { t: 90, soort: 'kolom', van: [-56, 8], kinds: [['soldaat', 3], ['raket', 1]], wat: 'Veerlui komen te hulp' },
      { t: 160, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 230, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de Kettingbrug! Een groep met een tank erbij.' } },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Boedapest heeft zijn bruggen. Mihaly zegt dat een rivier zonder veerman pas echt eenzaam is.' }));

  M.push(M0('Belgrado', { kaart: 'e-rs-belgrado', vij: [BK({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, 10], [0, 'toren', -34, 16]],
    echt: 'Belgrado ligt waar de Sava in de Donau stroomt. De vesting Kalemegdan op de rots erboven was al in de oudheid een legerplaats en is eeuwenlang door verschillende rijken gebruikt. De stad is vaak herbouwd.',
    tekst: 'Een vesting op een rots boven twee samenkomende rivieren. Dragana, ingenieur, wil een pontonbrug over de Donau slaan om troepen over te zetten, maar dat vraagt tijd. Neem de brug over de Sava, bouw of laat de ponton.',
    terug: (k) => 'Boedapest is vrij.' + (k.F2 === 'blaas' ? ' De hoorn van Krakau klinkt nog.' : '') + ' Verder stroomafwaarts, naar de vesting waar twee rivieren samenkomen.',
    keuze: { id: 'F3', vraag: 'Dragana kan een pontonbrug over de Donau bouwen: dan steken troepen sneller over, maar het kost minuten en het Bewind ziet het. Bouw je de ponton, of laat je hem?', opties: [
      { w: 'bouw', label: 'Bouw de ponton', gevolg: 'De brug komt er. Troepen steken over, en het Bewind schiet erop.' },
      { w: 'laat', label: 'Laat de ponton', gevolg: 'De bestaande brug moet het doen. Dragana zegt dat een brug zonder haast ook een brug is.' }] },
    stappen: [{ t: 8, wie: 'Dragana', tekst: 'Dragana, ingenieur. Ik bouw bruggen. Elke rivier is een uitdaging, en deze twee samen zijn een examen.' },
      { t: 120, wie: 'Tjits', tekst: 'De mast staat op de vesting, boven de samenvloeiing. Het Bewind laat het ritme hier op beide rivieren tegelijk uitgaan.' },
      { t: 15, als: brug, wie: 'Dragana', tekst: 'De ponton ligt! Troepen kunnen erover. Het is geen mooie brug, maar het is een brug.' }],
    gebeurt: [
      { t: 25, als: brug, soort: 'kolom', van: [-56, 12], kinds: [['soldaat', 4], ['raket', 2], ['jeep', 1]], wat: 'Troepen over de ponton' },
      { t: 100, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 190, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de Donau! Een groep met een tank erbij.' } },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: (k) => k.F3 === 'bouw' ? 'Belgrado heeft een nieuwe ponton. Dragana zegt dat hij schommelt, maar houdt.' : 'Belgrado houdt het bij de oude brug. Dragana zegt dat een goede ingenieur weet wanneer niet te bouwen.' }));

  M.push(M0('Boekarest', { kaart: 'e-ro-boekarest', vij: [RO({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -32, -4], [0, 'toren', -32, 4]],
    echt: 'Boekarest heeft het Paleis van het Parlement (opgeleverd in de jaren negentig), een van de zwaarste en grootste gebouwen ter wereld. De stad heeft brede lanen uit de twintigste eeuw en een kleine rivier, de Dambovita, in een kanaal.',
    tekst: 'Brede lanen, een groot paleis in het midden en een kleine rivier in het noorden. Het Bewind heeft zich in het paleis verschanst. Neem de lanen, dan het plein, dan het paleis. De muren geven dekking.',
    terug: (k) => 'Belgrado is vrij.' + (k.F3 === 'bouw' ? ' De ponton bleef liggen.' : '') + ' Oostwaarts naar een stad met een enorm paleis.',
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Een paleis van duizend kamers. Ik zeg: wie hier slaapt, hoort nooit wie er aanklopt.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme komt uit het paleis zelf. Het Bewind heeft zich in een gebouw gezet dat te groot is om te bewaken.' },
      { t: 240, wie: 'Pim', tekst: 'Brede lanen. Geen dekking, behalve de huizen aan de zijkant. Houd de rand vast.' }],
    gebeurt: [
      { t: 90, soort: 'kolom', van: [-56, 8], kinds: [['soldaat', 3], ['raket', 1]], wat: 'Burgers komen te hulp' },
      { t: 160, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 230, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de laan! Een groep met een tank erbij.' } },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 4]], afstand: 9 }],
    journaal: () => 'Boekarest heeft zijn paleis terug. Een bewaker zegt dat hij er nog steeds verdwaalt, en dat dat niet aan het Bewind lag.' }));

  M.push(M0('Sarajevo', { kaart: 'e-ba-sarajevo', geld: 1000, doel: 'konvooi', vij: [BK({ geld: 250, moe: 'licht' })],
    echt: 'Sarajevo ligt in een smalle vallei langs de Miljacka, omringd door bergen. De oude markt (Bascarsija) heeft kleine ambachtswinkels met koperwerk. De stad heeft een lange geschiedenis van culturen die naast elkaar leven, en is vaak ingesloten geweest.',
    tekst: 'Een konvooi met medicijnen en brood moet door de vallei naar het centrum: drie van de zes wagens moeten aankomen. Het dal is smal, de wegen liggen onder de bergen en het Bewind bewaakt de bruggen. Houd de weg vrij.',
    terug: () => 'Boekarest is vrij. Westwaarts, over de bergen naar een vallei waar de stad ingesloten ligt.',
    konvooi: { lading: 'medicijnen', plaats: 'Sarajevo', n: 6, nodig: 3, start: 140, van: [-52, 8], pad: [[-30, 8], [-8, 8], [10, 8], [26, 8]] },
    start: [[1, 'toren', 36, 12], [1, 'toren', 40, 0], [0, 'soldaat', -30, 4], [0, 'raket', -31, 8], [0, 'soldaat', -10, 10], [0, 'raket', -11.5, 10], [0, 'jeep', 16, 10]],
    stappen: [{ t: 10, wie: 'Tjits', tekst: 'Het konvooi vertrekt over vijftig seconden. In de vallei is er maar een weg, en elke brug is een knelpunt.' },
      { t: 90, wie: 'Pim', tekst: 'Een stad omringd door bergen, met maar een uitweg. Dit is de moeilijkste route van het deel.' },
      { t: 210, wie: 'Verheul', tekst: 'Een kennisgeving. Het peil volgt de vallei, Bosma. Het zakt altijd naar de laagste plek.' }],
    gebeurt: [
      { t: 60, soort: 'kolom', van: [-56, 4], kinds: [['soldaat', 3], ['jeep', 1]], wat: 'Bergbewoners komen te hulp' },
      { t: 200, soort: 'golf', kinds: [['soldaat', 4], ['jeep', 1]], zeg: { wie: 'Tjits', tekst: 'Ze komen van de helling, naar de wagens. Houd de weg vrij.' } },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 9 }],
    journaal: () => 'De medicijnen zijn aangekomen. Een verpleegster zegt dat ze nog nooit zo blij was met een kist.' }));

  M.push(M0('Dubrovnik', { kaart: 'e-hr-dubrovnik', vij: [BK({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, -8], [0, 'toren', -34, -2]],
    echt: 'Dubrovnik is een ommuurde havenstad aan de Adriatische Zee. De stadsmuren zijn ruim twee kilometer lang en nog heel; de hoofdstraat, de Stradun, loopt dwars door de stad. In de middeleeuwen kon de haven met een ketting worden afgesloten.',
    tekst: 'Een kleine stad achter een ronde muur aan een blauwe zee. Het Bewind houdt de stad zelf. De haven kan met een ketting worden afgesloten, maar dat stopt ook je eigen schepen. Neem de poort aan de westkant, dan het plein.',
    terug: (k) => 'Sarajevo is bereikt. Door de bergen naar de zee, naar een stad die altijd naar het water keek.',
    keuze: { id: 'F4', vraag: 'De havenketting van Dubrovnik kan de haven afsluiten: het Bewind komt niet meer binnen, maar jouw eigen boten ook niet. Sluit je de ketting, of laat je hem los?', opties: [
      { w: 'ketting', label: 'Sluit de ketting', gevolg: 'De haven is dicht. Het Bewind zit vast, en de vissers moeten wachten.' },
      { w: 'los', label: 'Laat hem los', gevolg: 'De haven blijft open. Handel en vijand kunnen allebei door.' }] },
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Een stad in een muur, met de zee ervoor. Ik hoor dat de ketting nog hangt. Ik zeg: soms is het oudste slot het beste.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme klinkt door de hele haven. Het komt van een toren in de muur, waar ooit de wacht stond.' },
      { t: 15, als: ketting, wie: 'Pim', tekst: 'De ketting zit dicht! Niemand komt de haven in of uit. Ik zeg: dat is wat een muur hoort te doen.' }],
    gebeurt: [
      { t: 90, soort: 'kolom', van: [-56, -6], kinds: [['soldaat', 3], ['raket', 1]], wat: 'Vissers komen te hulp' },
      { t: 160, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 220, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de westpoort! Een groep met een tank erbij.' } },
      { t: 290, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 1]], afstand: 9 }],
    journaal: (k) => k.F4 === 'ketting' ? 'Dubrovnik heeft zijn ketting dicht. Een visser zegt dat de zee nog nooit zo stil was.' : 'Dubrovnik houdt zijn haven open. Een visser zegt dat de zee van iedereen is, ook van het Bewind.' }));

  M.push(M0('Athene', { kaart: 'e-gr-athene', vij: [GR({ geld: 400, moe: 'licht' })],
    start: [[0, 'toren', -34, 8], [0, 'toren', -34, 14]],
    echt: 'Athene heeft op een hoge rots de Akropolis, met de Parthenon, een tempel uit de vijfde eeuw voor Christus. De stad is een van de oudste van Europa en werd in de oudheid de bakermat van het bestuur door burgers.',
    tekst: 'Een droge vlakte met een rotsachtige heuvel en een tempel erbovenop. Nikos, gids, kent de paden. Het Bewind houdt de heuvel. Wie de heuvel heeft, schiet verder. Neem de heuvel, dan de rest.',
    terug: (k) => 'Dubrovnik is vrij.' + (k.F4 === 'ketting' ? ' De ketting bleef dicht.' : '') + ' Zuidwaarts, over zee, naar een stad op een rots.',
    stappen: [{ t: 8, wie: 'Nikos', tekst: 'Nikos, gids. Ik breng toeristen naar de rots. Vandaag breng ik soldaten, en ze kijken allemaal naar boven, net als de toeristen.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme komt van boven, uit de zuilen. Het Bewind heeft zijn zender in een tempel gezet. Dat is gewoon brutaal.' },
      { t: 240, wie: 'Pim', tekst: 'Wie de rots heeft, ziet alles. Houd haar vast.' }],
    gebeurt: [
      { t: 90, soort: 'kolom', van: [-56, 12], kinds: [['soldaat', 3], ['raket', 1]], wat: 'Gidsen komen te hulp' },
      { t: 160, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 230, soort: 'golf', kinds: EK, zeg: { wie: 'Pim', tekst: 'Over de weg naar de rots! Een groep met een tank erbij.' } },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 1]], afstand: 9 }],
    journaal: () => 'Athene heeft zijn rots terug. Nikos zegt dat de zuilen er nog steeds staan, en dat hij ze nooit eerder zo aandachtig bekeek.' }));

  M.push(M0('Istanboel', { kaart: 'e-tr-istanboel', geld: 1800, silo: true, vij: [TR({ leger: 'marine', geld: 450, silo: false, moe: 'licht', soort: 'svb' }), TR({ geld: 350, silo: false, moe: 'licht', soort: 's' })],
    start: [[0, 'toren', -38, 10], [0, 'toren', -38, 18]],
    echt: 'Istanboel ligt aan weerszijden van de Bosporus, de zeestraat tussen Europa en Azie. De Hagia Sophia (537) was eeuwenlang de grootste kerk ter wereld; de Gouden Hoorn is een smalle baai aan de Europese kant. Over de Bosporus liggen enkele grote bruggen.',
    tekst: 'De laatste stad van Europa: een zeestraat met een brug, een gouden baai en een grote koepelkerk. Deniz, veerschipper, vaart ze alle drie. Het Bewind heeft schepen op het water en een kamp aan de overkant. Neem de bruggen, dan de kampen.',
    terug: () => 'Athene is vrij. Over de zee naar de poort van twee werelddelen.',
    stappen: [{ t: 10, wie: 'Deniz', tekst: 'Deniz, veerschipper. Elke dag steek ik van Europa naar Azie en terug. Ik snap niet waarom iemand hier ooit ruzie over zou maken.' },
      { t: 110, wie: 'Tjits', tekst: 'Het ritme klinkt van twee kanten, vanuit Europa en vanuit Azie. Het is geen echo meer, het is een tweeklank.' },
      { t: 250, wie: 'Verheul', tekst: 'Een laatste kennisgeving voor Europa. U hebt een continent doorkruist, Bosma. Het peil wacht al eeuwen aan de overkant.' }],
    gebeurt: [
      { t: 5, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-20, 24], [-20, 10]] },
      { t: 100, soort: 'golf', kinds: [['soldaat', 5], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Over de brug! Ze komen in een rij, ik tel er negen.' } },
      { t: 170, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['jeep', 3]], van: [52, -26] },
      { t: 240, soort: 'rooftocht', kinds: [['jeep', 3]] },
      { t: 310, soort: 'hinderlaag', kinds: [['soldaat', 5], ['raket', 2]], afstand: 10 }],
    journaal: () => 'Istanboel is vrij. Op de brug staat Deniz en kijkt naar twee continenten tegelijk, en zegt dat het uitzicht niet is veranderd.' }));

  E.registreer({ deel: 7, titel: 'Oost-Europa en de Balkan', kaarten: K, missies: M, opKeuzes(k) { E.keuzes = k; } });
})();
