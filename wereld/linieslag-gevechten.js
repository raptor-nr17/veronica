// linieslag-gevechten.js -- 678/426: de gevechten van Linieslag, met de feiten en hun bronnen.
// REGELS (docs/rechten-havenoorlog.md): alleen controleerbare feiten, in EIGEN woorden; waar de bronnen verschillen staat de
// bandbreedte erbij; het spel vult nooit een getal in dat niet gevonden is zonder dat te zeggen. Het onderzoek met alle bronnen:
// docs/linieslag-onderzoek.md. De kaart is een VEREENVOUDIGING van het echte terrein (zelf getekend), geen nagetekende kaart.
// Het aantal eenheden per soort en hun plek bij de tegenstander zijn een spelkeuze die de bronnen volgt waar die iets zeggen.
(function (wortel) {
  'use strict';
  const GEVECHTEN = [
    {
      id: 'bunkerhill', naam: 'Bunker Hill', jaar: 1775, datum: '17 juni 1775', regio: 'Amerika', plaats: 'Charlestown, tegenover Boston',
      starttijd: '15:00', maxTijd: 3 * 3600, tijdschaal: 18,
      veld: { W: 100, H: 70, meterPerEenheid: 12, tussen: 0.6 },
      schaal: { manPerFiguur: 20, stukkenPerModel: 1, uitleg: 'Eén poppetje is 20 man. Eén kanon is één echt kanon.' },
      kanten: [
        {
          naam: 'Britten', kleur: '#9a2f27', rol: 'aanval', bevelhebber: 'William Howe', budget: 103,
          zone: { x0: 30, x1: 92, z0: 1, z1: 18 },
          uitleg: 'Je landt op de punt van het schiereiland en moet de schans op de heuvel innemen.',
          eenheden: [
            { id: 'inf', soort: 'inf', naam: 'Bataljon', figuren: 15, max: 6, kosten: 10, moraal: 95, melee: 1 },
            { id: 'gren', soort: 'inf', naam: 'Grenadiers', figuren: 15, max: 2, kosten: 12, moraal: 100, melee: 1.4 },
            { id: 'licht', soort: 'licht', naam: 'Lichte infanterie', figuren: 12, max: 2, kosten: 9, moraal: 95, melee: 0.8 },
            { id: 'kan', soort: 'kan', naam: 'Veldkanon', figuren: 1, max: 2, kosten: 10, moraal: 90, melee: 0.3 },
          ],
          historisch: [
            { type: 'licht', x: 86, z: 12, a: 0, files: 6, naam: 'Lichte infanterie (strand)' },
            { type: 'gren', x: 74, z: 13, a: -0.15, files: 8 },
            { type: 'gren', x: 64, z: 13, a: -0.3, files: 8 },
            { type: 'inf', x: 54, z: 12, a: -0.4, files: 8 },
            { type: 'inf', x: 44, z: 12, a: -0.2, files: 8 },
            { type: 'inf', x: 36, z: 12, a: 0, files: 8 },
            { type: 'inf', x: 58, z: 6, a: -0.3, files: 8 },
            { type: 'inf', x: 46, z: 5, a: -0.2, files: 8 },
            { type: 'kan', x: 70, z: 6, a: -0.5 },
            { type: 'kan', x: 76, z: 6, a: -0.3 },
          ],
        },
        {
          naam: 'Kolonisten', kleur: '#465d7a', rol: 'verdediging', bevelhebber: 'William Prescott', budget: 64,
          zone: { x0: 20, x1: 95, z0: 38, z1: 66 },
          uitleg: 'Je houdt de schans en het hek. Je kruit is beperkt: wacht tot de vijand dichtbij is.',
          eenheden: [
            { id: 'mil', soort: 'inf', naam: 'Militie', figuren: 16, max: 5, kosten: 9, moraal: 85, melee: 0.55, kruit: 15, vuur: 2.2 },
            { id: 'sch', soort: 'licht', naam: 'Schutters', figuren: 12, max: 2, kosten: 9, moraal: 85, melee: 0.5, kruit: 15, vuur: 2.2 },
            { id: 'kan', soort: 'kan', naam: 'Kanon', figuren: 1, max: 2, kosten: 8, moraal: 80, melee: 0.3, kruit: 8 },
          ],
          historisch: [
            { type: 'mil', x: 45, z: 45, a: Math.PI, files: 6, naam: 'Militie in de schans' },
            { type: 'mil', x: 55, z: 44.5, a: Math.PI, files: 8, naam: 'Militie bij de borstwering' },
            { type: 'mil', x: 70, z: 45.5, a: Math.PI, files: 8, naam: 'Militie achter het hek' },
            { type: 'mil', x: 81, z: 47, a: Math.PI, files: 8, naam: 'Militie achter het hek' },
            { type: 'sch', x: 91, z: 46.5, a: Math.PI, files: 6, naam: 'Schutters bij de muur' },
            { type: 'kan', x: 61, z: 47, a: Math.PI },
            { type: 'kan', x: 64, z: 47, a: Math.PI },
          ],
        },
      ],
      terrein: [
        { soort: 'rivier', naam: 'Charles River', punten: [[2, -2], [2, 72]], breed: 7 },
        { soort: 'rivier', naam: 'Mystic River', punten: [[99, -2], [99, 72]], breed: 6 },
        { soort: 'heuvel', naam: "Breed's Hill", x: 46, z: 46, r: 15, h: 3.2 },
        { soort: 'heuvel', naam: 'Bunker Hill', x: 55, z: 63, r: 13, h: 4.5 },
        { soort: 'heuvel', naam: "Moulton's Hill", x: 72, z: 6, r: 7, h: 1.4 },
        { soort: 'schans', naam: 'de schans', x: 45, z: 46, w: 7, d: 7 },
        { soort: 'muur', naam: 'de borstwering', punten: [[48.5, 44], [60, 43]] },
        { soort: 'hek', naam: 'het railhek met hooi', punten: [[62, 43], [88, 45]] },
        { soort: 'muur', naam: 'de stenen muur op het strand', punten: [[88, 45], [95, 45]] },
        { soort: 'dorp', naam: 'Charlestown (in brand)', x: 18, z: 30, r: 9, brand: true },
        { soort: 'label', naam: "Moulton's Point (landing)", x: 72, z: 2 },
        { soort: 'label', naam: 'Charlestown Neck', x: 60, z: 69 },
      ],
      doel: { x: 45, z: 46, r: 6, naam: 'de schans' },
      briefing: [
        'Charlestown, 17 juni 1775. In de nacht hebben kolonisten uit New England een schans gegraven op Breed\'s Hill, tegenover Boston.',
        'Het Britse leger zet troepen over naar de punt van het schiereiland en valt aan. De kolonisten hebben weinig kruit en bijna geen bajonetten.',
      ],
      feiten: {
        sterkte: ['Britten: ca. 2.200 tot 2.400 soldaten en mariniers (sommige tellingen tot 3.000).', 'Kolonisten: ca. 1.400 tot 1.800 man direct in het gevecht (sommige tellingen tot 2.200).', 'Geen ruiters aan beide kanten. Kanonnen bij de kolonisten: 2 tot 4. Het aantal Britse veldkanonnen is niet gevonden; het spel geeft er 2.'],
        verliezen: ['Britten: 1.054 (226 doden, 828 gewonden).', 'Kolonisten: ca. 410 tot 450 (de bronnen verschillen).'],
        uitkomst: 'De Britten namen de schans bij de derde aanval, toen de verdedigers geen kruit meer hadden. Ze wonnen het schiereiland, maar tegen een hoge prijs.',
        spel: 'In het spel: Britten 2.340 man (117 poppetjes) en 2 veldkanonnen, kolonisten 1.520 man (76 poppetjes) en 2 kanonnen. De verdeling over de eenheden is een spelkeuze.',
        bronnen: ['nps.gov (The Battle of Bunker Hill)', 'battlefields.org (Bunker Hill)', 'history.com (Battle of Bunker Hill)', 'ebsco.com (Battle of Bunker Hill)', 'encyclopedia.com (Bunker Hill, Battle of)'],
      },
    },
    {
      id: 'blenheim', naam: 'Blenheim', jaar: 1704, datum: '13 augustus 1704', regio: 'Europa', plaats: 'Blindheim aan de Donau, Beieren',
      starttijd: '12:30', maxTijd: 7 * 3600, tijdschaal: 45,
      veld: { W: 150, H: 100, meterPerEenheid: 33, tussen: 0.6 },
      schaal: { manPerFiguur: 100, stukkenPerModel: 10, uitleg: 'Eén poppetje is 100 man. Eén kanon is 10 echte kanonnen. Het slagveld is ingekort.' },
      kanten: [
        {
          naam: 'Geallieerden', kleur: '#9a2f27', rol: 'aanval', bevelhebber: 'Marlborough en Eugenius', budget: 290,
          zone: { x0: 12, x1: 146, z0: 3, z1: 34 },
          uitleg: 'Steek de Nebel over en breek het centrum van de vijand open. De dorpen zijn sterk bezet.',
          eenheden: [
            { id: 'inf', soort: 'inf', naam: 'Brigade voetvolk', figuren: 30, max: 13, kosten: 10, moraal: 95, melee: 1 },
            { id: 'cav', soort: 'cav', naam: 'Brigade ruiters', figuren: 20, max: 12, kosten: 12, moraal: 95, melee: 1 },
            { id: 'kan', soort: 'kan', naam: 'Batterij', figuren: 1, max: 8, kosten: 8, moraal: 90, melee: 0.3 },
          ],
          historisch: [
            { type: 'inf', x: 22, z: 30, a: 0, naam: 'Voetvolk tegen Blindheim' }, { type: 'inf', x: 33, z: 30, a: 0 }, { type: 'inf', x: 22, z: 23, a: 0 }, { type: 'inf', x: 33, z: 23, a: 0 },
            { type: 'cav', x: 45, z: 30, a: 0 }, { type: 'cav', x: 57, z: 30, a: 0 }, { type: 'cav', x: 69, z: 30, a: 0 }, { type: 'cav', x: 81, z: 30, a: 0 },
            { type: 'inf', x: 45, z: 23, a: 0 }, { type: 'inf', x: 57, z: 23, a: 0 }, { type: 'inf', x: 69, z: 23, a: 0 }, { type: 'inf', x: 81, z: 23, a: 0 },
            { type: 'cav', x: 50, z: 15, a: 0 }, { type: 'cav', x: 64, z: 15, a: 0 },
            { type: 'inf', x: 100, z: 30, a: 0, naam: 'Voetvolk onder Eugenius' }, { type: 'inf', x: 112, z: 30, a: 0 }, { type: 'inf', x: 124, z: 30, a: 0 },
            { type: 'cav', x: 104, z: 22, a: 0 }, { type: 'cav', x: 118, z: 22, a: 0 }, { type: 'cav', x: 132, z: 22, a: 0 }, { type: 'cav', x: 92, z: 22, a: 0 },
            { type: 'kan', x: 30, z: 17, a: 0 }, { type: 'kan', x: 40, z: 15, a: 0 }, { type: 'kan', x: 75, z: 15, a: 0 }, { type: 'kan', x: 88, z: 15, a: 0 },
            { type: 'kan', x: 108, z: 14, a: 0 }, { type: 'kan', x: 120, z: 14, a: 0 }, { type: 'kan', x: 56, z: 8, a: 0 },
          ],
        },
        {
          naam: 'Frans-Beierse leger', kleur: '#55698a', rol: 'verdediging', bevelhebber: 'Tallard, Marsin en de keurvorst', budget: 324,
          zone: { x0: 10, x1: 148, z0: 56, z1: 97 },
          uitleg: 'Houd de linie achter de Nebel tot de avond. Blindheim, Oberglau en Lutzingen zijn je steunpunten.',
          eenheden: [
            { id: 'inf', soort: 'inf', naam: 'Brigade voetvolk', figuren: 30, max: 14, kosten: 10, moraal: 95, melee: 1 },
            { id: 'cav', soort: 'cav', naam: 'Brigade ruiters', figuren: 20, max: 12, kosten: 12, moraal: 95, melee: 1 },
            { id: 'kan', soort: 'kan', naam: 'Batterij', figuren: 1, max: 9, kosten: 8, moraal: 90, melee: 0.3 },
          ],
          historisch: [
            { type: 'inf', x: 18, z: 64, a: Math.PI, naam: 'Voetvolk in Blindheim' }, { type: 'inf', x: 27, z: 64, a: Math.PI, naam: 'Voetvolk in Blindheim' },
            { type: 'inf', x: 18, z: 72, a: Math.PI, naam: 'Voetvolk in Blindheim' }, { type: 'inf', x: 27, z: 72, a: Math.PI, naam: 'Voetvolk in Blindheim' },
            { type: 'cav', x: 42, z: 66, a: Math.PI }, { type: 'cav', x: 54, z: 66, a: Math.PI }, { type: 'cav', x: 42, z: 76, a: Math.PI }, { type: 'cav', x: 54, z: 76, a: Math.PI },
            { type: 'inf', x: 70, z: 64, a: Math.PI, naam: 'Voetvolk in Oberglau' }, { type: 'inf', x: 80, z: 64, a: Math.PI, naam: 'Voetvolk in Oberglau' },
            { type: 'cav', x: 92, z: 66, a: Math.PI }, { type: 'cav', x: 104, z: 66, a: Math.PI }, { type: 'cav', x: 98, z: 76, a: Math.PI },
            { type: 'inf', x: 120, z: 66, a: Math.PI, naam: 'Voetvolk bij Lutzingen' }, { type: 'inf', x: 130, z: 66, a: Math.PI, naam: 'Voetvolk bij Lutzingen' },
            { type: 'inf', x: 140, z: 70, a: Math.PI }, { type: 'inf', x: 112, z: 72, a: Math.PI }, { type: 'inf', x: 66, z: 79, a: Math.PI }, { type: 'inf', x: 80, z: 78, a: Math.PI },
            { type: 'cav', x: 116, z: 84, a: Math.PI }, { type: 'cav', x: 132, z: 84, a: Math.PI }, { type: 'cav', x: 66, z: 88, a: Math.PI }, { type: 'cav', x: 90, z: 88, a: Math.PI },
            { type: 'kan', x: 23, z: 60, a: Math.PI }, { type: 'kan', x: 48, z: 60, a: Math.PI }, { type: 'kan', x: 75, z: 59, a: Math.PI }, { type: 'kan', x: 98, z: 60, a: Math.PI },
            { type: 'kan', x: 125, z: 60, a: Math.PI }, { type: 'kan', x: 138, z: 62, a: Math.PI }, { type: 'kan', x: 60, z: 70, a: Math.PI },
            { type: 'kan', x: 110, z: 62, a: Math.PI }, { type: 'kan', x: 33, z: 78, a: Math.PI },
          ],
        },
      ],
      terrein: [
        { soort: 'rivier', naam: 'Donau', punten: [[3, -2], [5, 50], [3, 102]], breed: 8 },
        { soort: 'moeras', naam: 'de Nebel', punten: [[8, 46], [40, 47], [75, 45], [110, 47], [150, 46]], breed: 6 },
        { soort: 'dorp', naam: 'Blindheim', x: 22, z: 68, r: 9 },
        { soort: 'dorp', naam: 'Oberglau', x: 75, z: 64, r: 7 },
        { soort: 'dorp', naam: 'Lutzingen', x: 125, z: 70, r: 7 },
        { soort: 'dorp', naam: 'Unterglau', x: 60, z: 40, r: 4 },
        { soort: 'bos', naam: 'bos', x: 142, z: 86, r: 9 }, { soort: 'bos', naam: 'bos', x: 132, z: 95, r: 7 },
        { soort: 'heuvel', naam: 'heuvels', x: 140, z: 90, r: 16, h: 4 },
        { soort: 'heuvel', naam: '', x: 60, z: 8, r: 12, h: 1.5 },
        { soort: 'label', naam: 'Höchstädt (achter de linie)', x: 30, z: 98 },
      ],
      doel: { x: 50, z: 84, r: 10, naam: 'het centrum achter de Nebel' },
      briefing: [
        'Blindheim, 13 augustus 1704. Het Frans-Beierse leger staat achter een moerassig beekje, de Nebel, met drie dorpen als steunpunten.',
        'De Geallieerden onder Marlborough en Eugenius vallen aan. Wie het open midden in handen krijgt, wint de slag.',
      ],
      feiten: {
        sterkte: ['Geallieerden: ca. 52.000 tot 56.000 man, 66 kanonnen.', 'Frans-Beiers leger: ca. 56.000 tot ten minste 60.000 man (69 bataljons en 128 eskadrons), ca. 90 kanonnen. Enkele oudere auteurs noemen meer.'],
        verliezen: ['Geallieerden: ca. 12.000 doden en gewonden.', 'Frans-Beiers leger: ca. 13.000 tot 20.000 doden en gewonden, plus ca. 14.000 gevangenen. Tallard werd gevangengenomen.'],
        uitkomst: 'Marlborough brak met zijn ruiters door het open midden. De troepen in Blindheim raakten ingesloten en gaven zich over. Een grote geallieerde overwinning.',
        spel: 'In het spel: Geallieerden 53.000 man (530 poppetjes) en 7 batterijen, Frans-Beiers leger 58.000 man (580 poppetjes) en 9 batterijen. Hoe het voetvolk en de ruiters verdeeld waren is niet gevonden; de verdeling is een benadering.',
        bronnen: ['nam.ac.uk (Battle of Blenheim)', 'historynet.com (Blenheim 1704)', 'newworldencyclopedia.org (Battle of Blenheim)', 'battlepedia.co.uk (Battle of Blenheim 1704)'],
      },
    },
  ];
  // de gevechten die nog komen (in het menu zichtbaar, nog niet te spelen)
  const LATER = [
    { naam: 'Saratoga', jaar: 1777, regio: 'Amerika' }, { naam: 'Yorktown', jaar: 1781, regio: 'Amerika' },
    { naam: 'Ramillies', jaar: 1706, regio: 'Europa' }, { naam: 'Fontenoy', jaar: 1745, regio: 'Europa' },
    { naam: 'Austerlitz', jaar: 1805, regio: 'Europa' }, { naam: 'Waterloo', jaar: 1815, regio: 'Europa' },
  ];
  const uit = { GEVECHTEN, LATER };
  if (typeof module !== 'undefined' && module.exports) module.exports = uit;
  else wortel.LinieGevechten = uit;
})(typeof window !== 'undefined' ? window : globalThis);
