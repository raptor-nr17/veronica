// europa/deel3.js -- Havenoorlog Europa, DEEL 3: BELGIE EN LUXEMBURG (12 missies). Alleen gegevens; de motor rekent en tekent.
// Zelfde opzet als Deel 2: per missie wat er echt ligt (echt), de kaart (nagetekend naar de plek), een uitdaging uit het landschap en het
// verhaal (briefing, terugblik, radio, keuze, Havenjournaal) plus de levende laag (extra.js): golven, patrouilles, kolommen, beschermen.
//
// Verhaal: het Bewind trekt zich terug naar het zuiden en laat bevelen achter op "Bureau Peil". Het ritme van de vlakke stem
// (drie lang, een kort) blijft opduiken; in Luxemburg vinden Bosma en Tjits waar het vandaan komt. Nieuwe stemmen: Margot Peeters (Brugge),
// Marcel (de hoornblazer van Ieper), Jef Maes (havenloods Antwerpen), Mevrouw Aerts (ambtenaar van het Bewind), Agnes Dupont (verzet, Namen).
// Vier keuzes (B1 t/m B4) werken door binnen dit deel; N1 t/m N4 uit Deel 2 klinken hier door.
(function () {
  'use strict';
  const E = window.EUROPA_DELEN; if (!E) return;
  const BEWIND = (o) => Object.assign({ leger: 'land', volk: 'be' }, o);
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

  // 1 Terneuzen: de Westerschelde in het noorden, het kanaal Gent-Terneuzen met de sluis als enige oversteek, polders aan beide kanten
  const TG = [[1, 9]];
  K['e-be-terneuzen'] = { naam: 'Terneuzen', tekst: 'de Westerschelde, het kanaal naar Gent met zijn sluis en vlakke polders met rechte wegen', MX: 52, MZ: 28, bomen: 24,
    basis: [[-38, 6], [36, 6]],
    velden: [[-44, 18], [-30, 16], [-20, 10], [-30, -6], [-14, 18], [44, 16], [30, 16], [22, 8], [40, -8], [24, -10]],
    water: [[-52, -28, 52, -20]].concat(sloot(false, -17, 28, 7, 6, TG)),
    dijk: [[-52, -20, 52, -17]], brug: brugAt(false, 7, TG), weg: [[-52, 12.5, 52, 13.5]], bos: [[-50, -14, -40, -10], [40, 20, 50, 26]],
    hoog: [[7, -6, 3, 'Sluizencomplex', 'toren'], [-20, -14, 2.5, 'Havenkraan', 'toren']] };

  // 2 Brugge: de reien als een ovaal om het centrum met vier poorten, het Belfort op de Markt, smalle straatjes binnen
  K['e-be-brugge'] = { naam: 'Brugge', tekst: 'een ovaal van reien met vier poorten, het Belfort op de Markt en smalle straatjes binnen', MX: 48, MZ: 30, bomen: 30,
    basis: [[-40, 0], [6, 0]],
    velden: [[-40, -14], [-40, 14], [-30, 22], [-30, -22], [-14, -27], [40, 10], [40, -10], [26, -26], [26, 26]],
    water: boog(0, 0, 22, 3, 0, 360, [[175, 185], [85, 95], [-5, 5], [265, 275]]),
    steeg: [[-12, 6, 12, 8], [-12, -8, 12, -6]], weg: [[-48, -1, -24, 1]], bos: [[-46, 24, -36, 28]], brug: [[-22, 0], [0, 22], [22, 0], [0, -22]],
    hoog: [[0, -4, 3.5, 'Belfort', 'toren'], [-12, 14, 2.5, 'Minnewater', 'toren']] };

  // 3 De kust bij Oostende: de zee, een strand met getij, duinen, kustbatterijen en bunkers; de kusttram loopt erlangs
  K['e-be-kust'] = { naam: 'Oostende en de kust', tekst: 'de Noordzee, een strand met getij, een rij duinen en oude betonnen bunkers', MX: 56, MZ: 28, bomen: 20,
    basis: [[8, 0], [-24, 12], [34, -18]],
    velden: [[20, 10], [14, -14], [2, 18], [-6, -10], [30, 6], [40, 16], [-12, -4]],
    water: [[-56, -28, -34, 28]], getij: [[-34, -28, -30, 28]], dijk: [[-30, -28, -26, 28]],
    wal: [[-20, -6, -17, -3], [-18, 18, -15, 21]], weg: [[-24, -24, 56, -22.8]], bos: [[44, 4, 54, 10]],
    hoog: [[-22, -2, 2.5, 'Kustbatterij', 'toren'], [-14, 22, 2.5, 'Kursaal', 'toren'], [12, -24, 2.5, 'Mercator', 'toren']] };

  // 4 Ieper: vlak land, de gracht van de oude vesting, de Lakenhalle en de Menenpoort; klaprozen
  const IG = [[-8, 4]];
  K['e-be-ieper'] = { naam: 'Ieper', tekst: 'vlak land, de oude vestinggracht, de Lakenhalle en de Menenpoort', MX: 50, MZ: 30, bomen: 20,
    basis: [[-40, 10], [34, -12]],
    velden: [[-46, 22], [-30, 22], [-24, 10], [-30, -8], [-44, -6], [44, 8], [30, 12], [26, -4], [44, -20], [22, -22]],
    water: sloot(false, -30, 30, 13.5, 3, IG), brug: brugAt(false, 13.5, IG), weg: [[-50, 0.5, 50, 1.7]], bos: [[-8, 22, 4, 28], [36, 22, 46, 28]],
    hoog: [[22, -2, 3, 'Menenpoort', 'toren'], [4, 6, 3, 'Lakenhalle', 'toren']] };

  // 5 Gent: de Leie en de Schelde komen samen; het Gravensteen, het Belfort en de Graslei; twee overgangen
  K['e-be-gent'] = { naam: 'Gent', tekst: 'de Leie en de Schelde die samenkomen, het Gravensteen, het Belfort en drie torens op een rij', MX: 52, MZ: 32, bomen: 24,
    basis: [[-40, 16], [-40, -20], [34, 6]],
    velden: [[-46, 26], [-30, 26], [-20, 12], [-12, 22], [-46, 4], [-30, -24], [-16, -14], [-48, -10], [44, 16], [26, 22], [16, 6], [44, -12], [28, -20], [14, -8]],
    water: [].concat(sloot(true, -52, 0, -4, 5, [[-44, -36]]), sloot(false, -4, 32, 0, 5, [[8, 13]])),
    brug: [[-40, -4], [0, 10.5]], steeg: [[-16, 4, -8, 6]], bos: [[30, -30, 46, -26]],
    hoog: [[-12, -8, 3, 'Gravensteen', 'toren'], [8, 4, 3.5, 'Belfort', 'toren'], [-4, 14, 3, 'Sint-Baafs', 'toren']] };

  // 6 Antwerpen: de brede Schelde met twee tunnels, havendokken aan beide kanten; marine tegen de wal
  const AGP = [[-3, 5]];
  K['e-be-antwerpen'] = { naam: 'Antwerpen', tekst: 'de brede Schelde, havendokken, de kathedraaltoren en de tunnel onder de rivier', MX: 60, MZ: 38, bomen: 14,
    basis: [[-40, -16], [42, 16]],
    velden: [[-52, -28], [-36, -30], [-16, -28], [4, -26], [24, -28], [44, -24], [56, -12], [36, 24], [56, 22], [28, 30], [12, 30]],
    water: [].concat(sloot(true, -60, 60, 0, 14, AGP.concat([[26, 32]])), [[-30, -14, -12, -8], [8, 14, 24, 22]]),
    brug: brugAt(true, 0, AGP).concat(brugAt(true, 0, [[26, 32]])), weg: [[-60, -33, 60, -31.8]], bos: [[-58, -34, -48, -32]],
    hoog: [[-20, -10, 3.5, 'Onze-Lieve-Vrouwekathedraal', 'toren'], [-6, -9, 2.5, 'Het Steen', 'toren'], [14, -12, 3, 'MAS', 'toren']] };

  // 7 Mechelen: de Dijle splitst zich in drie armen over de weg; de Sint-Romboutstoren en de beiaardschool
  const MG1 = [[-1.8, 1.8]];
  K['e-be-mechelen'] = { naam: 'Mechelen', tekst: 'de armen van de Dijle over de weg naar de Grote Markt, de Sint-Romboutstoren en de beiaardschool', MX: 56, MZ: 26, bomen: 32,
    basis: [[-46, 14], [14, -18]],
    velden: [[-50, 2], [-38, -18], [-36, 20], [-34, 6], [2, 14], [10, -6], [-8, -6], [-48, -8], [-44, 12]],
    water: [].concat(sloot(false, -26, 26, -26, 2.4, MG1), sloot(false, -26, 26, -4, 2.4, MG1), sloot(false, -26, 26, 20, 3, MG1)),
    brug: brugAt(false, -26, MG1).concat(brugAt(false, -4, MG1), brugAt(false, 20, MG1)), weg: [[-56, -1, 52, 1]],
    hoog: [[-12, -10, 3.5, 'Sint-Romboutstoren', 'toren'], [30, 9, 2.5, 'Beiaardschool', 'toren']] };

  // 8 Brussel: de Kleine Ring (vijfhoek) om het centrum, de Grote Markt erbinnen, de Atomium buiten
  const BR_L = [[9, 16]], BR_R = [[-19, -12]];
  K['e-be-brussel'] = { naam: 'Brussel', tekst: 'de Kleine Ring om de oude stad, de Grote Markt in het midden en de Atomium aan de rand', MX: 60, MZ: 40, bomen: 24,
    basis: [[-50, 26], [0, 0], [46, -28]],
    velden: [[-54, 0], [-54, -20], [-30, 36], [-10, 34], [14, 34], [34, 34], [52, 30], [54, 6], [-12, -12], [12, 12], [10, -14], [40, -34], [54, -20], [28, -18]],
    water: [].concat(sloot(true, -24, 24, -24, 2.4, [[-4, 4]]), sloot(true, -24, 24, 24, 2.4, [[-4, 4]]), sloot(false, -24, 24, -24, 2.4, BR_L), sloot(false, -24, 24, 24, 2.4, BR_R)),
    brug: brugAt(false, -24, BR_L).concat(brugAt(false, 24, BR_R)), steeg: [[-16, -4, -8, 4], [8, -8, 16, -4]], weg: [[-60, 36.5, 60, 37.5]], bos: [[-58, 12, -50, 18]],
    hoog: [[0, -6, 3, 'Stadhuis', 'toren'], [-18, -12, 3, 'Justitiepaleis', 'toren'], [56, -34, 3.5, 'Atomium', 'toren']] };

  // 9 Waterloo: de heuvelrug van Mont-Saint-Jean, twee ommuurde boerderijen, korenvelden en de heuvel met de leeuw
  K['e-be-waterloo'] = { naam: 'Waterloo', tekst: 'een lage heuvelrug, twee ommuurde boerderijen, korenvelden en de heuvel met de leeuw', MX: 54, MZ: 32, bomen: 24,
    basis: [[6, -2], [-36, 22], [34, 24]],
    velden: [[-20, -16], [-4, -22], [20, -20], [40, -8], [-40, -4], [-30, -26], [46, -24], [0, -12]],
    water: [[44, 8, 48, 12]], dijk: [[-30, -6, 40, 2]], wal: [[-24, -2, -18, 4], [22, -8, 27, -4]], weg: [[-54, 14, 54, 15.2]], bos: [[-52, -30, -40, -24], [30, 6, 44, 10]],
    hoog: [[38, -18, 4, 'Leeuwenheuvel', 'toren'], [-21, 1, 2, 'Hougoumont', 'toren']] };

  // 10 Namen: de Maas en de Sambre komen samen onder de citadel op de rots; steile dalwanden
  const NMG1 = [[-6, 0]], NMG2 = [[14, 22]];
  K['e-be-namen'] = { naam: 'Namen', tekst: 'de Maas in een diep dal, de citadel op de rots en smalle straten langs de rivier', MX: 56, MZ: 32, bomen: 40,
    basis: [[-44, 12], [42, -14], [40, 20]],
    velden: [[-50, 24], [-34, 26], [-24, 18], [-30, 0], [-48, -10], [-20, -12], [44, 4], [28, 10], [50, 30], [52, -28], [30, -26]],
    water: sloot(false, -32, 32, 0, 8, NMG1.concat(NMG2)),
    wal: [[-56, -32, -48, -20]], dijk: [[14, -24, 34, -6]], steeg: [[-26, 4, -10, 6], [-26, -6, -10, -4]], brug: brugAt(false, 0, NMG1.concat(NMG2)), bos: [[-56, 28, -46, 32], [46, 26, 54, 32]],
    hoog: [[24, -14, 4, 'Citadel', 'toren'], [-14, -26, 3, 'Rots aan de Maas', 'toren']] };

  // 11 Bastogne: een bosrijk plateau in de winterschemering, een marktplein, ruines en het stervormige gedenkteken
  K['e-be-bastogne'] = { naam: 'Bastogne en de Ardennen', tekst: 'een bosrijk plateau in de winterschemering, een marktplein en het stervormige gedenkteken', MX: 50, MZ: 34, bomen: 70, nacht: true,
    basis: [[0, 0], [-36, 22], [38, -20]],
    velden: [[-24, -12], [-14, 14], [14, -12], [22, 10], [-40, 4], [40, 6], [-6, -24], [6, 26], [-26, 6]],
    water: [[-30, -10, -14, -8.6]], wal: [[-10, -8, -6, -4], [8, 6, 12, 10]],
    bos: [[-48, -32, -30, -24], [-48, 20, -34, 30], [30, -32, 48, -26], [20, 18, 46, 30], [-20, -34, -4, -28], [8, 24, 22, 30]], weg: [[-50, 14, 50, 15.2]],
    hoog: [[6, -14, 3.5, 'Gedenkteken', 'toren'], [0, 10, 3, 'Marktplein', 'toren']] };

  // 12 Luxemburg: de Alzette en de Pétrusse in diepe dalen, de Bock met zijn casematten, de Adolphebrug
  const LG_A = [[-4, 2], [18, 24]], LG_P = [[-46, -38]];
  K['e-lu-luxemburg'] = { naam: 'Luxemburg', tekst: 'twee diepe riviervalleien, de Bock met zijn gangen in de rots en de Adolphebrug', MX: 60, MZ: 38, bomen: 36,
    basis: [[-48, -18], [-42, 20], [42, 10]],
    velden: [[-54, -30], [-34, -30], [-20, -18], [-40, -8], [-18, -6], [-14, -30], [-54, 30], [-30, 30], [-14, 20], [-52, 12], [50, -10], [30, -22], [46, 28], [26, 26], [24, 0]],
    water: [].concat(sloot(false, -38, 38, 6, 5, LG_A), sloot(true, -60, 6, 4, 3, LG_P)),
    dijk: [[-14, -14, 0, 0]], wal: [[-12, -14, -9, -12]], brug: brugAt(false, 6, LG_A).concat(brugAt(true, 4, LG_P)), weg: [[-60, -35, 6, -33.8]], bos: [[-60, 32, -50, 38], [48, -36, 58, -30]],
    hoog: [[-8, -4, 4, 'Bock', 'toren'], [-26, 0, 2.5, 'Adolphebrug', 'toren']] };

  // ---------- de missies ----------
  const M = [];
  const KZ = (k, dflt) => (E.keuzes && E.keuzes[k]) || dflt;
  const roelofs = (k) => k.N4 === 'mee', durk = (k) => k.N3 === 'mee', brand = (k) => k.N1 === 'mee', lies = (k) => k.N2 === 'mee';
  const haven = (k) => k.B1 === 'open', lees = (k) => k.B2 === 'lees', op = (k) => k.B3 === 'op', agnes = (k) => k.B4 === 'mee';

  M.push({ naam: 'Terneuzen', kaart: 'e-be-terneuzen', geld: 1200, moeilijk: 'makkelijk', silo: false, vij: [BEWIND({ geld: 350, moe: 'licht' })],
    start: [[0, 'toren', -32, 4], [0, 'toren', -32, 10]],
    echt: 'Terneuzen ligt aan de Westerschelde, bij de ingang van het kanaal Gent-Terneuzen (1827), dat zeeschepen tot in Gent brengt. Zeeuws-Vlaanderen is een stuk Nederland dat alleen over land aan Belgie vastzit.',
    tekst: 'Je staat aan de grens. Het kanaal naar Gent heeft een sluis als enige oversteek, en het Bewind zit aan de overkant. Bouw torens bij de sluis en neem hun kamp.',
    terug: (k) => 'Nederland is vrij. De Schelde loopt door naar het zuiden, en het Bewind trekt zich terug achter de grens.' + (roelofs(k) ? ' Roelofs kijkt over het water: "Hetzelfde peil, andere kant."' : ''),
    stappen: [{ t: 8, wie: 'Pim', tekst: 'Pim Kuiper, nog steeds voor je uit. Dit is Belgie, bijna. Je ruikt het aan de friet. Let op: de sluis is hun enige weg, en ook de jouwe.' },
      { t: 70, wie: 'Tjits', tekst: 'Ik hoor dat ritme weer. Drie lang, een kort. Het komt uit het zuiden, en het wordt sterker naarmate we het land in gaan.' },
      { t: 12, als: roelofs, wie: 'Roelofs', tekst: 'Hier loopt de Westerschelde het land in. Wie de sluis heeft, heeft het kanaal, en wie het kanaal heeft, heeft Gent.' },
      { t: 20, als: durk, doe: 'hulp', hulp: [['soldaat', 3], ['raket', 2]], wat: 'Durks mariniers steken over', zeg: { wie: 'Durk', tekst: 'Mariniers voor jou, Bosma. We zijn hier eerder geweest, met een boot. Nu met laarzen.' } }],
    gebeurt: [
      { t: 40, soort: 'kolom', van: [-52, 6], kinds: [['soldaat', 3]], wat: 'Dijkwachters komen aan', zeg: { wie: 'Pim', tekst: 'Dijkwachters uit Zeeland! Ze kwamen met de veerboot en zijn al kwijt wat ze meebrachten.' } },
      { t: 140, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 260, soort: 'golf', kinds: [['soldaat', 4], ['tank', 1]], zeg: { wie: 'Tjits', tekst: 'Over de sluis! Eerst een groepje, daarna iets zwaars. Bewaak de brug.' } }],
    journaal: () => 'Terneuzen heeft de grens weer open. De douane heeft niets aan te geven, behalve de kaas.' });

  M.push({ naam: 'Brugge', kaart: 'e-be-brugge', geld: 0, moeilijk: 'makkelijk', silo: false, doel: 'commando', vij: [BEWIND({ geld: 100, soort: 's', moe: 'licht' })],
    echt: 'Brugge is een middeleeuwse stad: de reien (grachten) ontstonden uit het Zwin, het Belfort torent boven de Markt (rond 83 meter, 366 treden), en het Minnewater en het Begijnhof liggen in het zuiden. Sinds 2000 werelderfgoed.',
    tekst: 'Geen basis, alleen je ploeg. Het Bewind zit in het hart van de stad, achter het ovaal van de reien en vier poorten. Margot Peeters, archivaris, kent de weg langs de grachten. Sloop hun hoofdkwartier bij het Belfort.',
    terug: () => 'Terneuzen is vrij. De weg naar Gent loopt langs Brugge, en daar zit het Bewind in een museumstad zonder gewone tanks.',
    troep: [['sluip', 3], ['soldaat', 8], ['raket', 5], ['jeep', 2], ['mortier', 1]],
    start: [[1, 'toren', -16, 0], [1, 'toren', 0, 16], [1, 'toren', 16, 0]],
    stappen: [{ t: 8, wie: 'Margot', tekst: 'Margot Peeters, archivaris. Ik kantklos in de ochtend en lees de bevelen van het Bewind in de middag. Ze schrijven mooi, maar ze rijmen niet.' },
      { t: 90, wie: 'Margot', tekst: 'De poorten hebben alleen een rooster. Een kleine groep kan eronderdoor, een tank niet. Neem de noordpoort, daar kijkt niemand.' },
      { t: 200, wie: 'Tjits', tekst: 'Margot, wat zeggen die bevelen? Er staat een nummer op: "Peil 7". Het ritme zit in de nummers, drie lang, een kort.' },
      { t: 15, als: brand, wie: 'Brand', tekst: 'Dit is een van hun archiefposten. Er staat een nummerreeks op de achterkant van de dossiers. Dat zijn geen datums.' }],
    gebeurt: [
      { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-14, -6], [-14, 8]] },
      { t: 3, soort: 'patrouille', kinds: [['jeep', 1], ['soldaat', 2]], punten: [[12, -10], [12, 10]] },
      { t: 120, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 8, wat: 'Hinderlaag bij de rei!', zeg: { wie: 'Margot', tekst: 'Terug! Dat is de Spiegelrei, daar staat altijd iemand. Ik hoop dat jullie goed kunnen zwemmen.' } },
      { t: 220, soort: 'golf', kinds: [['soldaat', 4]], naar: 'leger', zeg: { wie: 'Pim', tekst: 'Alarm! Ze hebben je gezien. Een groep rent langs de reien naar je toe.' } }],
    journaal: () => 'Brugge heeft een toerist verloren. Een gids heeft hem gevonden, en zijn portemonnee ook.' });

  M.push({ naam: 'Oostende en de kust', kaart: 'e-be-kust', geld: 1300, moeilijk: 'makkelijk', silo: false, doel: 'fort', fortS: 360, vij: [BEWIND({ leger: 'marine', geld: 600, soort: 'svb' }), BEWIND({ geld: 450 })],
    start: [[0, 'toren', 2, -4], [0, 'toren', 2, 6]],
    echt: 'De Belgische kust is zo\'n zestig kilometer lang, met de kusttram als langste tramlijn ter wereld. In Oostende liggen het Kursaal en het driemastschip Mercator; in de duinen staan nog bunkers van de Duitse kustverdediging uit de Tweede Wereldoorlog.',
    tekst: 'Het Bewind landt vanaf zee en dringt vanaf de duinen op. De bunkers in de duinen geven dekking, en wie op het duin staat schiet verder. Houd de stad zes minuten, tot de veerboot vol is.',
    terug: (k) => 'Brugge is vrij. Nu de kust, waar de zee de weg in en uit het land bepaalt.' + (roelofs(k) ? ' Roelofs kent het getij hier: "Over een kwartier staat het strand onder water."' : ''),
    stappen: [{ t: 8, wie: 'Pim', tekst: 'De kust. Een tram, een strand, een pier en niemand die weet wat er achter de duinen ligt. Ik rij nergens heen: ik blijf bij de bunker.' },
      { t: 150, wie: 'Tjits', tekst: 'Een vloot voor de pier! Ze willen het strand op.' },
      { t: 330, wie: 'Tjits', tekst: 'Nog dertig seconden, dan is de veerboot vertrokken.' },
      { t: 60, als: durk, wie: 'Durk', tekst: 'Ik heb een boot voor de kust. Ik schiet niet op de pier, tenzij ze eerst schieten.' }],
    gebeurt: [
      { t: 60, soort: 'golf', kinds: [['soldaat', 5]], van: [-26, 12], zeg: { wie: 'Pim', tekst: 'Eerste groep, vanuit de duinen. Ze komen over het strand.' } },
      { t: 130, soort: 'kolom', van: [56, 0], kinds: [['soldaat', 3], ['jeep', 1]], wat: 'Kusttram brengt hulp', zeg: { wie: 'Tjits', tekst: 'De kusttram! Hij brengt vrijwilligers uit De Panne. Hij is te laat, zoals altijd, maar hij komt.' } },
      { t: 190, soort: 'golf', kinds: [['soldaat', 4], ['tank', 2]], van: [-26, 12] },
      { t: 260, soort: 'golf', team: 2, kinds: [['jeep', 3], ['soldaat', 3]] },
      { t: 320, soort: 'hinderlaag', kinds: [['raket', 2], ['soldaat', 3]], afstand: 9 }],
    journaal: () => 'De kusttram is nog niet aangekomen. De mensen op het perron zeggen dat dat normaal is.' });

  M.push({ naam: 'Ieper', kaart: 'e-be-ieper', geld: 1200, moeilijk: 'makkelijk', silo: false, vij: [BEWIND({ geld: 400, moe: 'licht' })],
    extra: { soort: 'bereik', naar: [22, -2], r: 6, klaar: 'Gewonnen! Marcel staat onder de Menenpoort en blaast de Last Post. Ieper luistert.' },
    start: [[0, 'toren', -34, 6], [0, 'toren', -34, 14]],
    echt: 'Ieper werd in de Eerste Wereldoorlog bijna geheel verwoest en daarna opnieuw opgebouwd, ook de Lakenhalle (dertiende eeuw). Onder de Menenpoort (1927) wordt elke avond om acht uur de Last Post geblazen, sinds 1928, om de gevallenen te herdenken.',
    tekst: 'Twee wegen naar de overwinning: sloop hun kamp, of breng Marcel, de hoornblazer, naar de Menenpoort aan de overkant van de gracht, voor de Last Post van acht uur. Sneuvelt Marcel, dan is het verloren.',
    terug: () => 'De kust is gehouden. In Ieper wacht een stad die zichzelf een eeuw geleden opnieuw heeft opgebouwd.',
    stappen: [{ t: 8, wie: 'Marcel', tekst: 'Marcel. Ik blaas de Last Post. Elke avond om acht uur, onder de poort, sinds mijn grootvader. Brengt u mij erheen, dan blaas ik. Dat is de afspraak.' },
      { t: 90, wie: 'Pim', tekst: 'Flat land. Geen heuvel, niets. Alleen een gracht in het midden, en daarachter de poort. Ik zeg: houd de brug.' },
      { t: 200, wie: 'Tjits', tekst: 'Hier zijn mensen nog stil als ze langs de poort lopen. Dat zegt genoeg over dit land.' }],
    gebeurt: [
      { t: 3, soort: 'vip', kind: 'jeep', van: [-28, 2], sterk: 20, naam: 'Marcel' },
      { t: 120, soort: 'golf', kinds: [['soldaat', 3], ['jeep', 1]], naar: [-6, 0] },
      { t: 220, soort: 'rooftocht', kinds: [['jeep', 1]] },
      { t: 330, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 9 }],
    journaal: () => 'Om acht uur klonk de Last Post in Ieper, zoals elke avond. Het Bewind stond erbij en zweeg. Dat is nieuw.' });

  M.push({ naam: 'Gent', kaart: 'e-be-gent', geld: 1300, moeilijk: 'makkelijk', silo: false, vij: [BEWIND({ geld: 400, moe: 'licht' }), BEWIND({ geld: 300, moe: 'licht' })],
    start: [[0, 'toren', -34, 12], [0, 'toren', -34, 20], [0, 'toren', -26, 14]],
    echt: 'Gent ligt waar de Leie en de Schelde samenkomen: het Gravensteen (rond 1180), de Graslei en Korenlei langs het water, het Belfort en de Sint-Baafskathedraal met het Lam Gods van Van Eyck.',
    tekst: 'Twee kampen van het Bewind: een ten noorden van de Leie en een in het oosten achter de Schelde. Neem ze na elkaar. De drie torens in het midden geven overzicht.',
    terug: (k) => 'Ieper is vrij. Gent heeft het water, en wie het water heeft, kan ook de stad sluiten.' + (brand(k) ? ' Brand wijst de oversteek bij de Leie aan.' : ''),
    stappen: [{ t: 10, wie: 'Pim', tekst: 'Gent! Drie torens op een rij, een kasteel in de stad en een rivier die niet weet welke kant hij op moet. Ik ben verliefd.' },
      { t: 120, wie: 'Margot', tekst: 'Ik heb een nicht hier. Ze zegt dat het Bewind in het Gravensteen zijn papieren opbergt. Een kasteel voor kantoorwerk, dat verzin je niet.' },
      { t: 15, als: lies, wie: 'Lies', tekst: 'Lies de Haan. Ik luister mee op de zender van het Bewind: ze praten over een "Peil-bevel 9". Het ritme zit er weer in.' }],
    gebeurt: [
      { t: 100, soort: 'golf', kinds: [['soldaat', 5], ['jeep', 1]], naar: [-30, 8], zeg: { wie: 'Tjits', tekst: 'Over de Leie! Vanaf het noorden. De kleine brug bij de Graslei.' } },
      { t: 170, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['raket', 2]] },
      { t: 130, soort: 'kolom', van: [-52, 30], kinds: [['soldaat', 4], ['raket', 1]], wat: 'Stadgenoten komen aan' },
      { t: 260, soort: 'hinderlaag', kinds: [['soldaat', 4], ['tank', 1]], afstand: 9 }],
    journaal: () => 'In Gent hebben ze het Lam Gods nog even laten hangen. Het kijkt, zoals altijd, de andere kant op.' });

  M.push({ naam: 'Antwerpen', kaart: 'e-be-antwerpen', geld: 1500, moeilijk: 'makkelijk', silo: true, vij: [BEWIND({ leger: 'marine', geld: 500, soort: 'svb' })],
    start: [[0, 'toren', -34, -8], [0, 'toren', -44, -8], [0, 'toren', -32, -20]],
    echt: 'Antwerpen: de Onze-Lieve-Vrouwekathedraal met een toren van zo\'n 123 meter, het Centraal Station (1905), het Steen aan de kade, het MAS (2011) en de Sint-Annatunnel (1933) onder de Schelde. De haven is een van de grootste van Europa.',
    tekst: 'De Schelde is breed en de enige oversteek is de tunnel. Het Bewind vaart op de rivier en houdt de dokken. Bouw een Scheepswerf en neem de oevers. Wat je met de haven doet, bepaal je na afloop.',
    terug: (k) => 'Gent is van ons.' + (roelofs(k) ? ' Roelofs is er weer bij: "Dit is de Schelde, helemaal tot hier. Ik wist het."' : '') + (durk(k) ? ' Durk meldt zich met zijn schepen.' : ''),
    stappen: [{ t: 10, wie: 'Jef', tekst: 'Jef Maes, havenloods. Veertig jaar op deze rivier, en nu is ze van een ander. Ik loods u, dan loods ik haar terug.' },
      { t: 100, wie: 'Jef', tekst: 'De Schelde heeft hier een vloed van vier meter. Een schip dat te vroeg komt, zit vast. Een schip dat te laat komt ook.' },
      { t: 200, wie: 'Verheul', tekst: 'Een kennisgeving, vanuit Maastricht: de haven van Antwerpen is van essentieel belang voor het peil. Wij verzoeken u de dokken niet te openen.' },
      { t: 15, als: roelofs, wie: 'Roelofs', tekst: 'Ik heb de peilschaal hier gezien. De rivier staat hoger dan het mag. Dat betekent dat iemand iets heeft dicht gezet.' }],
    keuze: { id: 'B1', vraag: 'Jef Maes kan de sluizen van het Antwerpse dok bedienen. Zet je de haven open voor handel, of sluit je haar voor het Bewind?', opties: [
      { w: 'open', label: 'Zet de haven open', gevolg: 'De dokken draaien weer. Jef zegt dat een haven die werkt de beste verdediging is.' },
      { w: 'dicht', label: 'Sluit de haven', gevolg: 'De sluizen gaan dicht. Het Bewind krijgt geen aanvoer meer, maar de kades zijn stil.' }] },
    gebeurt: [
      { t: 40, soort: 'kolom', van: [-60, -20], kinds: [['soldaat', 4], ['busje', 1]], wat: 'Havenwerkers komen aan', zeg: { wie: 'Jef', tekst: 'Mijn jongens van de dokken. Ze kennen elke kraan en elke sluis. Ze hebben alleen geen wapens: dus laat ze achter je lopen.' } },
      { t: 150, soort: 'rooftocht', kinds: [['jeep', 3]] },
      { t: 240, soort: 'golf', kinds: [['soldaat', 6], ['tank', 2]], van: [42, 16], zeg: { wie: 'Pim', tekst: 'Over de tunnel! Ze hebben een hele colonne. Hou de tunnelmond in de gaten.' } },
      { t: 330, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 2]], afstand: 9 }],
    journaal: (k) => k.B1 === 'open' ? 'De haven van Antwerpen draait. Jef Maes loodst de eerste boot zelf, en zegt dat hij dat niet verlernd is.' : 'De haven van Antwerpen is dicht. De kranen staan stil als reuzen die op iets wachten.' });

  M.push({ naam: 'Mechelen', kaart: 'e-be-mechelen', geld: 1000, moeilijk: 'makkelijk', silo: false, doel: 'konvooi', vij: [BEWIND({ geld: 450 })],
    echt: 'Mechelen is de stad van de beiaard: de Koninklijke Beiaardschool (1922) leidt klokkenspelers uit de hele wereld op, en de Sint-Romboutstoren is bijna 97 meter hoog. De Dijle stroomt in meerdere armen door de stad.',
    tekst: 'Een konvooi van klokken voor de beiaard moet naar de Grote Markt: drie van de vijf wagens moeten aankomen. Op de weg liggen drie bruggen over de Dijle, en bij elke brug staat een toren van het Bewind.',
    terug: (k) => 'Antwerpen is vrij.' + (k.B1 === 'open' ? ' De haven betaalt: de klokken kwamen per schip.' : ' De haven ligt stil, maar de klokken staan al op de kade.'),
    konvooi: { lading: 'klokken', plaats: 'Mechelen', n: 6, nodig: 3, start: 140, van: [-52, 0], pad: [[-30, 0], [-8, 0], [18, 0], [44, 0]] },
    start: [[1, 'toren', -24, -4], [1, 'toren', -2, 4], [1, 'toren', 22, -4], [0, 'soldaat', -30, -2], [0, 'raket', -31, 2], [0, 'soldaat', -10, 2.5], [0, 'raket', -11.5, 2.5], [0, 'jeep', 16, 2.5]],
    stappen: [{ t: 10, wie: 'Tjits', tekst: 'Het konvooi vertrekt over vijftig seconden. Er zit een klok van twaalf ton in de derde wagen. Zorg dat de bruggen vrij zijn.' },
      { t: 80, wie: 'Jef', tekst: 'Een beiaard speel je met je vuisten. Een klok die breekt, kun je niet repareren. Rij voorzichtig.' },
      { t: 200, wie: 'Pim', tekst: 'Een klok zingt als je er tegenaan rijdt. Ik heb het gehoord. Doe het niet.' }],
    gebeurt: [
      { t: 100, soort: 'kolom', van: [-52, 0], kinds: [['soldaat', 4]], naar: [-30, 0], wat: 'Klokkenmakers lopen mee' },
      { t: 130, soort: 'rooftocht', kinds: [['jeep', 2]] },
      { t: 210, soort: 'golf', kinds: [['jeep', 3], ['soldaat', 3]], van: [14, -18], naar: [-6, 0] },
      { t: 280, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 2]], afstand: 10 }],
    journaal: () => 'In Mechelen luiden de klokken weer. Een toerist vroeg naar de dienstregeling. Er is geen dienstregeling, er is alleen een carillon.' });

  M.push({ naam: 'Brussel', kaart: 'e-be-brussel', geld: 1400, moeilijk: 'normaal', silo: true, vij: [BEWIND({ geld: 400, moe: 'licht' }), BEWIND({ geld: 300, silo: false, moe: 'licht' })],
    start: [[0, 'toren', -44, 22], [0, 'toren', -44, 30], [0, 'toren', -36, 28]],
    echt: 'De Kleine Ring is een vijfhoek van wegen op de plek van de oude stadsmuur. Binnen ligt de Grote Markt met het stadhuis (toren van zo\'n 96 meter); de Zenne werd tussen 1867 en 1871 overwelfd. Buiten de ring staat de Atomium (1958), negen bollen die een ijzerkristal uitbeelden.',
    tekst: 'Twee kampen: het hoofdkwartier van het Bewind midden in de oude stad, achter een ring van water, en een tweede bij de Atomium. De Kleine Ring heeft poorten op vier plekken. Je Raketsilo helpt.',
    terug: (k) => 'Mechelen heeft zijn klokken.' + (k.B1 === 'open' ? ' De haven van Antwerpen betaalt: je begint met meer munten.' : ' Zonder aanvoer uit de haven is het Bewind hier zwakker.') + (lies(k) ? ' Lies heeft het zendritme van de Atomium opgevangen.' : ''),
    stappen: [{ t: 10, wie: 'Pim', tekst: 'Brussel. De hoofdstad van twee landen en geen van beide weet wie de baas is. Dat is mijn soort stad.' },
      { t: 80, wie: 'Margot', tekst: 'Dit is Bureau Peil. Hier komen alle bevelen binnen, en ze staan allemaal op papier. Ik moet er even bij.' },
      { t: 150, als: lees, wie: 'Aerts', tekst: 'Mevrouw Aerts, Bureau Peil. U hebt mijn kantoor ingenomen. Ik geef u de dossiers: het zuiden is niet wat u denkt. Het is een apparaat.' },
      { t: 220, wie: 'Verheul', tekst: 'Een kennisgeving, vanuit Maastricht: de Atomium is een beschermd monument. Wij verzoeken u er geen bol uit te schieten.' },
      { t: 12, als: (k) => k.B1 === 'open', doe: 'hulp', hulp: [['oogster', 1], ['soldaat', 4]], wat: 'De haven van Antwerpen betaalt', zeg: { wie: 'Jef', tekst: 'Een Turfsteker en wat jongens van de dokken. De haven draait, dus ik kan het missen.' } }],
    keuze: { id: 'B2', vraag: 'In het kantoor van Bureau Peil zit mevrouw Aerts, ambtenaar van het Bewind. Ze biedt aan alle dossiers te geven als je haar laat gaan. Wat doe je?', opties: [
      { w: 'lees', label: 'Neem de dossiers, houd haar vast', gevolg: 'Aerts blijft. De dossiers wijzen een paar plekken aan waar het Bewind zich nog verschanst.' },
      { w: 'vrij', label: 'Laat haar gaan', gevolg: 'Aerts loopt weg, de dossiers onder haar arm. Ze draait zich nog even om: "U ziet me terug. Ik heb u iets te zeggen."' }] },
    gebeurt: [
      { t: 120, soort: 'golf', kinds: [['soldaat', 3], ['raket', 1]], zeg: { wie: 'Tjits', tekst: 'Over de Kleine Ring! De poort in het zuidwesten.' } },
      { t: 220, soort: 'golf', team: 2, kinds: [['soldaat', 3], ['jeep', 1]], als: (k) => k.B1 !== 'dicht' },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 10 },
      { t: 160, soort: 'kolom', van: [-60, 0], kinds: [['soldaat', 3], ['jeep', 1]], wat: 'Brusselaars komen helpen' }],
    journaal: (k) => k.B2 === 'lees' ? 'Mevrouw Aerts zit aan een bureau in Brussel. Zij heeft de dossiers voor een keer niet verzonden maar uitgelegd.' : 'Mevrouw Aerts is vrij en onderweg. Ze liet een briefje achter: "Zoek Namen."' });

  M.push({ naam: 'Waterloo', kaart: 'e-be-waterloo', geld: 1300, moeilijk: 'makkelijk', silo: false, doel: 'fort', fortS: 330, vij: [BEWIND({ geld: 500 }), BEWIND({ geld: 450 })],
    start: [[0, 'toren', 2, -6], [0, 'toren', 10, -6], [0, 'toren', 6, 4]],
    echt: 'Op 18 juni 1815 werd hier de laatste slag van Napoleon gestreden, op een lage heuvelrug tussen de boerderijen Hougoumont en La Haye Sainte. De Leeuwenheuvel, een kunstmatige heuvel van zo\'n veertig meter met een leeuw erop, werd in de jaren 1820 opgeworpen.',
    tekst: 'Een lage heuvelrug met twee ommuurde boerderijen. Het Bewind komt van beide kanten, over de korenvelden. Wie op de rug staat, schiet verder, en de muren van de boerderijen geven dekking. Houd de rug vijf en een half minuut.',
    terug: (k) => 'Brussel is vrij.' + (k.B2 === 'lees' ? ' De dossiers van Aerts melden dat het Bewind hier van twee kanten aanvalt.' : ' Aerts is weg, maar haar briefje wijst naar het zuiden.'),
    stappen: [{ t: 10, wie: 'Pim', tekst: 'Waterloo. Hier is iemand ooit beroemd verloren. Ik zeg: de rug houden en niet te veel lef tonen.' },
      { t: 70, als: lees, wie: 'Tjits', tekst: 'Uit de dossiers: ze komen met twee groepen, uit het zuidwesten en het zuidoosten. De eerste komt om kwart over drie, bij de boerderij.' },
      { t: 160, wie: 'Margot', tekst: 'In mijn archief ligt het dagboek van een soldaat uit 1815. Hij schrijft dat het vooral modder was. Dat is hier niet veranderd.' },
      { t: 290, wie: 'Tjits', tekst: 'Een groep geeft zich over! Ze leggen hun wapens neer op de heuvel.' }],
    keuze: { id: 'B3', vraag: 'Een compagnie van het Bewind legt de wapens neer op de heuvel. Ze willen zich bij je aansluiten. Wat doe je?', opties: [
      { w: 'op', label: 'Neem ze op', gevolg: 'De compagnie loopt mee. Ze kennen de wegen en de bunkers van het zuiden.' },
      { w: 'weg', label: 'Stuur ze naar huis', gevolg: 'Ze lopen terug naar hun dorp. Ze beloven niet meer te vechten.' }] },
    gebeurt: [
      { t: 70, soort: 'golf', kinds: [['soldaat', 6]], zeg: { wie: 'Tjits', tekst: 'Eerste golf, uit het zuidwesten, naar Hougoumont.' } },
      { t: 130, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['raket', 2]], zeg: { wie: 'Pim', tekst: 'Tweede groep, uit het oosten. Ze komen langs La Haye Sainte.' } },
      { t: 200, soort: 'golf', kinds: [['tank', 2], ['soldaat', 4]] },
      { t: 260, soort: 'golf', team: 2, kinds: [['jeep', 3], ['soldaat', 3]] },
      { t: 160, soort: 'kolom', van: [-54, 0], kinds: [['soldaat', 4]], wat: 'Boeren komen aanlopen' }],
    journaal: (k) => k.B3 === 'op' ? 'Een compagnie van het Bewind liep over naar de bevrijders. De leeuw op de heuvel keek er niet van op.' : 'De compagnie liep naar huis. De boer bij Hougoumont rekende uit wat de schade aan de akker was.' });

  M.push({ naam: 'Namen', kaart: 'e-be-namen', geld: 1400, moeilijk: 'makkelijk', silo: false, vij: [BEWIND({ geld: 350, moe: 'licht' }), BEWIND({ geld: 300, moe: 'licht' })],
    extra: { soort: 'bescherm' },
    start: [[0, 'toren', -38, 8], [0, 'toren', -38, 16], [0, 'toren', -30, 12]],
    echt: 'Namen ligt waar de Sambre in de Maas stroomt, onder een citadel op een rots die al sinds de middeleeuwen bewaakt werd. De Maas stroomt hier in een diep dal met steile wanden; de weg langs de rivier is smal.',
    tekst: 'Een diep dal met een rivier in het midden. Het Bewind zit in de citadel op de rots en op de oostoever. Agnes Dupont, van het verzet, blijft bij je hoofdkwartier: houd haar heel, anders is het verloren.',
    terug: (k) => 'Waterloo hield stand.' + (op(k) ? ' De overgelopen compagnie kent de oevers van de Maas.' : '') + (k.B2 === 'vrij' ? ' Aerts liet weten: zoek Agnes Dupont in Namen.' : ''),
    stappen: [{ t: 10, wie: 'Agnes', tekst: 'Agnes Dupont, verzet. Wij zitten al drie jaar in de grotten onder de citadel. Wij weten waar het Bewind zijn papieren bewaart. Rij met mij mee.' },
      { t: 100, wie: 'Pim', tekst: 'Een dal. Geen uitweg naar links of rechts, alleen vooruit en achteruit. Ik rij liever in de polder.' },
      { t: 200, wie: 'Agnes', tekst: 'Het ritme dat jullie horen komt niet uit de citadel. Het komt van verder. Ik hoor het ook, maar alleen als de wind uit het zuiden komt.' },
      { t: 16, als: op, doe: 'hulp', hulp: [['soldaat', 4], ['raket', 2]], wat: 'De overgelopen compagnie helpt', zeg: { wie: 'Tjits', tekst: 'De compagnie van Waterloo staat achter je. Ze zeggen dat ze de weg kennen.' } }],
    keuze: { id: 'B4', vraag: 'Agnes en haar verzet kennen de Ardennen. Gaan ze mee naar het zuiden, of houden ze de grotten bij Namen?', opties: [
      { w: 'mee', label: 'Agnes gaat mee naar het zuiden', gevolg: 'Agnes pakt haar tas. "Dan houden de grotten het alleen maar even zonder ons."' },
      { w: 'blijft', label: 'Agnes houdt de grotten', gevolg: 'Agnes blijft. "Iemand moet de papieren bewaken. En de kaas."' }] },
    gebeurt: [
      { t: 3, soort: 'vip', kind: 'jeep', van: [-40, 10], sterk: 20, naam: 'Agnes' },
      { t: 130, soort: 'golf', kinds: [['soldaat', 3]], zeg: { wie: 'Tjits', tekst: 'Over de brug bij Jambes! Dat is hun eerste golf.' } },
      { t: 220, soort: 'golf', team: 2, kinds: [['soldaat', 3], ['raket', 1]], schaal: false },
      { t: 300, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 9 }],
    journaal: (k) => k.B4 === 'mee' ? 'Namen is vrij. Agnes Dupont gaat mee naar het zuiden en neemt haar kaart van de grotten mee.' : 'Namen is vrij. Agnes Dupont houdt de grotten, en zegt dat ze die ook vrij houdt van toeristen.' });

  M.push({ naam: 'Bastogne en de Ardennen', kaart: 'e-be-bastogne', geld: 1400, moeilijk: 'normaal', silo: false, doel: 'fort', fortS: 420, vij: [BEWIND({ geld: 400 }), BEWIND({ geld: 400 })],
    start: [[0, 'toren', -6, -4], [0, 'toren', 6, -4], [0, 'toren', 0, 8]],
    echt: 'Bastogne ligt op een bosrijk plateau in de Ardennen. In de winter van 1944 werd het stadje omsingeld tijdens de Slag om de Ardennen. Het Mardasson-gedenkteken (1950) heeft de vorm van een vijfpuntige ster.',
    tekst: 'Een winterse schemering op een plateau met bos. Het Bewind komt van twee kanten door de bomen. In het bos is dekking; op het plein niet. Houd het stadje zeven minuten, tot de dageraad.',
    terug: (k) => 'Namen is vrij. De weg zuidwaarts loopt door de Ardennen.' + (agnes(k) ? ' Agnes kent de paden door het bos.' : '') + (k.B3 === 'op' ? ' De overgelopen compagnie wijst de weg.' : ''),
    stappen: [{ t: 10, wie: 'Pim', tekst: 'Een bos. Sneeuw, bijna. Ik zie geen vijand en dat is precies wat me bang maakt.' },
      { t: 120, wie: 'Tjits', tekst: 'Het ritme is hier zo sterk dat ik het in mijn tanden voel. Drie lang, een kort. Het komt van onder de grond.' },
      { t: 400, wie: 'Tjits', tekst: 'Nog twintig seconden tot de dageraad. Ze trekken zich al terug!' },
      { t: 15, als: agnes, doe: 'hulp', hulp: [['soldaat', 4], ['sluip', 2], ['raket', 2]], wat: 'Het verzet komt uit het bos', zeg: { wie: 'Agnes', tekst: 'Mijn mensen, uit het bos. Ze kennen elk pad, en ze zijn niet bang voor de schemer.' } }],
    gebeurt: [
      { t: 70, soort: 'golf', kinds: [['soldaat', 4]], schaal: false, zeg: { wie: 'Pim', tekst: 'Eerste groep, uit het noordoosten. Door de bomen.' } },
      { t: 150, soort: 'golf', team: 2, kinds: [['soldaat', 3], ['raket', 1]], schaal: false },
      { t: 230, soort: 'golf', kinds: [['tank', 1], ['soldaat', 3]], schaal: false },
      { t: 310, soort: 'golf', team: 2, kinds: [['jeep', 2], ['soldaat', 2]], schaal: false },
      { t: 360, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 8 }],
    journaal: () => 'Bastogne heeft de nacht doorstaan. Bij zonsopgang stond er een bord op het plein: "Dit is geen restaurant, maar we hebben wel soep."' });

  M.push({ naam: 'Luxemburg', kaart: 'e-lu-luxemburg', geld: 1600, moeilijk: 'makkelijk', silo: true, vij: [BEWIND({ volk: 'lu', geld: 450, silo: false, moe: 'licht', soort: 's' }), BEWIND({ volk: 'lu', geld: 350, silo: false, moe: 'licht', soort: 's' })],
    start: [[0, 'toren', -42, -12], [0, 'toren', -42, -22]],
    echt: 'Luxemburg-stad ligt boven twee diepe valleien, die van de Alzette en de Pétrusse. De Bock-casematten zijn gangen van kilometers in de rots (werelderfgoed sinds 1994); de Adolphebrug (1903) overspant de Pétrusse in een grote boog.',
    tekst: 'De laatste stad van dit deel. De stad ligt op een rots tussen twee ravijnen met een brug als enige oversteek. Onder de Bock loopt een netwerk van gangen: daar zit de bron van het ritme. Neem de stad, dan de rots.',
    terug: (k) => 'Bastogne hield de nacht.' + (agnes(k) ? ' Agnes en haar verzet staan aan de rand van de stad.' : ' Agnes stuurt haar groeten uit Namen.') + (k.B2 === 'vrij' ? ' Aerts wacht aan de poort met iets te vertellen.' : ''),
    stappen: [{ t: 10, wie: 'Pim', tekst: 'Luxemburg. Een heel land dat in een stad past. Ik snap het meteen: alles is hier hoog en alles is hier diep.' },
      { t: 110, wie: 'Tjits', tekst: 'Het ritme is hier dicht bij. Drie lang, een kort. Het komt uit de rots, onder de Bock.' },
      { t: 250, wie: 'Verheul', tekst: 'Een laatste kennisgeving. U bent gekomen om te zoeken wat u niet wilt vinden. Het is geen persoon, Bosma. Het is het peil zelf.' },
      { t: 15, als: agnes, doe: 'hulp', hulp: [['soldaat', 4], ['jeep', 2], ['raket', 3]], wat: 'Agnes en haar verzet komen', zeg: { wie: 'Agnes', tekst: 'Mijn mensen, uit de Ardennen. We kennen de gangen onder de Bock. Er zijn er meer dan op de kaart.' } },
      { t: 150, als: (k) => k.B2 === 'vrij', wie: 'Aerts', tekst: 'Bosma, ik heb u iets te zeggen: de instructies komen niet uit een kantoor. Ze komen uit de rots, van een band. Die draait al veel te lang.' },
      { t: 320, wie: 'Tjits', tekst: 'Ik zie een deur in de rots! Daarachter staat iets dat tikt. Het is niet de vijand. Het is een machine.' }],
    gebeurt: [
      { t: 5, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-20, -26], [-20, -6]] },
      { t: 100, soort: 'golf', kinds: [['soldaat', 5], ['tank', 1]], zeg: { wie: 'Pim', tekst: 'Eerste groep, vanaf de Adolphebrug. Ze komen in een rij, ik tel er acht.' } },
      { t: 170, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['jeep', 3]], van: [42, 10] },
      { t: 240, soort: 'rooftocht', kinds: [['jeep', 3]] },
      { t: 310, soort: 'hinderlaag', kinds: [['soldaat', 5], ['raket', 2]], afstand: 10, zeg: { wie: 'Pim', tekst: 'Bij de Bock! Uit de gangen! Zij kennen die rots beter dan wij.' } }],
    journaal: () => 'Luxemburg is vrij. In de rots onder de Bock draait een oud apparaat dat drie lang en een kort tikt. Niemand weet wie het heeft aangezet.' });

  E.registreer({ deel: 3, titel: 'Belgie en Luxemburg', kaarten: K, missies: M, opKeuzes(k) { E.keuzes = k; } });
})();
