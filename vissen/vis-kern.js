// Vissers van Stavoren (678/159): het tweede spel op de kern van Stormhaven (public/spel/spel-kern.js, maakKern). Geen golven maar
// vis: scholen zwemmen van het meer naar de haven, en jij zet vissers langs het water die ze vangen. Elke visser kan twee keer
// verbeteren (een hengelaar krijgt dan meer hengels tegelijk), en een hengelaar vist met aas: een vis die van dat aas houdt, bijt beter.
// Een vis die de haven haalt kost een kans. Alles is hier GEGEVENS; de regels (geen toeval, geen klok) staan in de kern.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak(require('../spel/spel-kern.js'));
  else wortel.VisKern = maak(wortel.SpelKern);
})(typeof self !== 'undefined' ? self : this, function (SpelKern) {
  'use strict';
  // De vissers. Elke waarde is een rij van drie: niveau 1, 2 en 3. kost[0] = neerzetten, kost[1] en kost[2] = verbeteren.
  var TORENS = {
    hengel: { naam: 'Hengelaar', icoon: '🎣', soort: 'enkel', kost: [50, 60, 90], bereik: [2.5, 2.8, 3.1], schade: [6, 8, 11], herlaad: [0.8, 0.75, 0.7],
      doelen: [1, 2, 3], aas: true, uitleg: 'Vist met een hengel op de verste vis. Verbeteren geeft een tweede en een derde hengel. Kies zijn aas.' },
    net: { naam: 'Netvisser', icoon: '🥅', soort: 'vlak', kost: [80, 80, 120], bereik: [2.2, 2.4, 2.7], schade: [10, 16, 24], herlaad: [1.6, 1.45, 1.3],
      straal: [0.9, 1.1, 1.3], rem: [0.4, 0.5, 0.6], remDuur: 1.2, nietBaas: true,
      uitleg: 'Gooit een net: vangt alles rond de plek waar het valt en houdt ze even vast. Een grote baasvis scheurt erdoor.' },
    harpoen: { naam: 'Harpoenier', icoon: '🔱', soort: 'enkel', kost: [90, 90, 130], bereik: [2.7, 3.0, 3.3], schade: [20, 32, 48], herlaad: [1.7, 1.55, 1.4],
      doorPantser: true, uitleg: 'Een harpoen gaat dwars door de schubben. Langzaam, maar raak, ook bij de dikste vis.' },
    fuik: { naam: 'Fuik', icoon: '🪤', soort: 'aura', kost: [70, 70, 100], bereik: [1.6, 1.8, 2.0], schade: [5, 8, 13], herlaad: [0, 0, 0],
      uitleg: 'Een fuik in het water: elke vis die langs zwemt raakt de hele tijd een beetje kracht kwijt.' },
    aalscholver: { naam: 'Aalscholver', icoon: '🐦', soort: 'keten', kost: [100, 100, 150], bereik: [2.8, 3.1, 3.4], schade: [10, 16, 24], herlaad: [1.3, 1.15, 1.0],
      keten: [3, 4, 5], ketenBereik: 1.5, uitleg: 'Een getemde aalscholver duikt van vis naar vis, door de schubben heen.' },
    lamp: { naam: 'Vislamp', icoon: '🏮', soort: 'enkel', kost: [60, 60, 90], bereik: [2.6, 2.9, 3.3], schade: [3, 5, 8], herlaad: [0.9, 0.8, 0.7],
      ziet: true, uitleg: 'Een lamp boven het water: in zijn licht zien alle vissers ook de meerval in de diepte.' },
    afslag: { naam: 'Visafslag', icoon: '🏪', soort: 'inkomen', kost: [90, 80, 110], bereik: [0, 0, 0], schade: [0, 0, 0], herlaad: [0, 0, 0],
      inkomen: [15, 25, 40], uitleg: 'Vangt zelf niets, maar verkoopt de vangst: na elke ronde munten. Hoe eerder gebouwd, hoe meer hij opbrengt.' },
  };
  var TOREN_VOLGORDE = ['hengel', 'net', 'harpoen', 'fuik', 'aalscholver', 'lamp', 'afslag'];

  // Het aas. `lust` bij een vis = van welk aas hij houdt.
  var AAS = ['worm', 'mais', 'kunstaas'];
  var AAS_NAAM = { worm: 'Worm', mais: 'Maïs', kunstaas: 'Kunstaas' };
  var AAS_ICOON = { worm: '🪱', mais: '🌽', kunstaas: '🪝' };

  // De vissen. hp is een factor op de kracht van de groep; levens = hoeveel kansen hij kost als hij de haven haalt.
  var VIJANDEN = {
    voorn: { naam: 'Voorn', hp: 1, snelheid: 1.0, pantser: 0, beloning: 5, levens: 1, kleur: '#c9d6df', lust: ['worm', 'mais'] },
    baars: { naam: 'Baars', hp: 0.6, snelheid: 1.7, pantser: 0, beloning: 4, levens: 1, kleur: '#9bbf5a', lust: ['worm', 'kunstaas'] },
    brasem: { naam: 'Brasem', hp: 3, snelheid: 0.65, pantser: 3, beloning: 12, levens: 2, kleur: '#b8a774', lust: ['mais'] },
    spiering: { naam: 'Spiering', hp: 0.25, snelheid: 1.3, pantser: 0, beloning: 1, levens: 1, kleur: '#e5eef4', klein: true, lust: ['worm'] },
    karper: { naam: 'Karper', hp: 2.2, snelheid: 0.8, pantser: 5, beloning: 10, levens: 2, kleur: '#d49a3a', remImmuun: true, lust: ['mais'] },
    meerval: { naam: 'Meerval', hp: 1.2, snelheid: 1.0, pantser: 0, beloning: 8, levens: 1, kleur: '#5a5f6a', verborgen: true, lust: ['worm'] },
    school: { naam: 'Haringschool', hp: 1.4, snelheid: 1.0, pantser: 1, beloning: 6, levens: 1, kleur: '#a9c7d8', splitst: { soort: 'spiering', aantal: 3, hp: 0.4 }, lust: ['worm'] },
    paling: { naam: 'Paling', hp: 0.9, snelheid: 1.5, pantser: 0, beloning: 7, levens: 1, kleur: '#6b5a3a', ontwijk: 3, lust: ['worm'] },
    snoek: { naam: 'Snoek', hp: 2.6, snelheid: 1.2, pantser: 2, beloning: 11, levens: 2, kleur: '#7d9a4a', lust: ['kunstaas'] },
    grotesnoek: { naam: 'De grote snoek', hp: 28, snelheid: 0.5, pantser: 4, beloning: 110, levens: 5, kleur: '#4f6b2a', baas: true, lust: ['kunstaas'],
      roept: { soort: 'baars', aantal: 2, elke: 4, hp: 0.5 } },
    reuzenmeerval: { naam: 'De reuzenmeerval', hp: 32, snelheid: 0.45, pantser: 3, beloning: 130, levens: 6, kleur: '#30343c', baas: true, verborgen: true,
      herstel: 0.02, lust: ['worm'] },
    oudekarper: { naam: 'De oude karper', hp: 45, snelheid: 0.4, pantser: 7, beloning: 160, levens: 8, kleur: '#b0782a', baas: true, remImmuun: true,
      lust: ['mais'], roept: { soort: 'brasem', aantal: 1, elke: 6, hp: 0.4 } },
  };
  var VIJAND_UITLEG = {
    voorn: 'gewoon, bijt op worm en maïs', baars: 'snel, bijt op worm en kunstaas', brasem: 'traag en dik, bijt op maïs',
    spiering: 'kleine zwermen', karper: 'dikke schubben, laat zich niet vasthouden, bijt op maïs',
    meerval: 'zwemt diep: alleen te zien in het licht van een vislamp', school: 'valt uiteen in spieringen',
    paling: 'glibberig: glipt bij elke derde poging weg', snoek: 'schubben, bijt alleen op kunstaas',
    grotesnoek: 'roept baarzen te hulp, bijt op kunstaas', reuzenmeerval: 'onzichtbaar zonder lamp, herstelt zich onderweg',
    oudekarper: 'dikste schubben, roept brasems',
  };

  // De hulpmiddelen: tik op het water waar het moet (de bel werkt overal).
  var WAPENS = {
    voerbal: { naam: 'Voerbal', icoon: '🍞', effect: 'rem', laad: 45, eerst: 15, straal: 1.5, rem: 0.7, duur: 6,
      uitleg: 'Zes seconden lang blijven de vissen op die plek hangen om het voer. Werkt op alles.' },
    sleepnet: { naam: 'Sleepnet', icoon: '🕸️', effect: 'klap', laad: 35, eerst: 10, straal: 1.6, schade: 60,
      uitleg: 'Een groot sleepnet door het water op een plek naar keuze: een flinke vangst, ook bij dikke schubben.' },
    bel: { naam: 'Vissersbel', icoon: '🔔', effect: 'snel', laad: 50, eerst: 20, duur: 8, factor: 2, direct: true,
      uitleg: 'Acht seconden lang vissen alle vissers twee keer zo snel.' },
  };

  var VIS = {
    TORENS: TORENS, TOREN_VOLGORDE: TOREN_VOLGORDE, VIJANDEN: VIJANDEN, VIJAND_UITLEG: VIJAND_UITLEG, WAPENS: WAPENS, AAS: AAS, AAS_BONUS: 1.6,
    BONUS_NA_GOLF: 25,
    BOT_VOLGORDE: ['hengel', 'net', 'lamp', 'harpoen', 'afslag', 'hengel', 'aalscholver', 'fuik', 'net', 'hengel', 'harpoen', 'aalscholver', 'fuik', 'hengel'],
    TEKST: { opPad: 'daar zwemmen de vissen', bezet: 'daar staat al een visser', alleenTijdensGolf: 'alleen tijdens een ronde' },
    EINDELOOS: { mix: ['voorn', 'baars', 'brasem', 'spiering', 'paling', 'meerval', 'karper', 'school', 'snoek'], zwerm: 'spiering',
      bazen: ['grotesnoek', 'reuzenmeerval', 'oudekarper'], gewoon: 'voorn', naam: 'De eindeloze vistrek',
      intro: 'De vis blijft komen. Elke vijfde ronde zwemt er een reuzenvis mee. Hoeveel rondes houd je vol? Je beste score blijft op dit toestel.',
      zinnen: ['Weer een school op weg.', 'Het water kolkt van de vis.', 'De trek gaat door.', 'Nog meer vis.'],
      baasZin: 'Een reuzenvis zwemt mee. Houd vol.' },
  };

  var kern = SpelKern.maakKern(VIS);
  kern.AAS_NAAM = AAS_NAAM; kern.AAS_ICOON = AAS_ICOON; kern.GEGEVENS = VIS;
  return kern;
});
