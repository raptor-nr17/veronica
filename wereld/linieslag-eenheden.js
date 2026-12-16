// linieslag-eenheden.js -- 678/433 (15 dec, eigenaar: "veel meer soorten eenheden om op te stellen, per tijdperk en per leger, met per
// eenheid eigen kracht, zwakte, moraal, bereik en snelheid, zoals de bronnen die geven"). DE CATALOGUS van Linieslag.
//
// Een gevecht noemt een eenheid met `soortId` (bijvoorbeeld 'kurassier'); de kern neemt de getallen hieronder over en de waarden van het
// gevecht zelf gaan er altijd overheen. Een eenheid ZONDER soortId rekent precies zoals voor 678/433.
//
// EERLIJK OVER DE GETALLEN (onderzoek: docs/linieslag-onderzoek.md, deel "Soorten eenheden"):
//  - `bron: true` = het getal staat in een bron: musket gericht 50-100 m en op een linie tot ca. 175 m, 2-3 schoten per minuut;
//    getrokken geweer 2-3 schoten per minuut en 140-275 m; 6-ponder kogel effectief 550-725 m, schroot tot ca. 320-410 m, ca. 2 kogels
//    of 3 keer schroot per minuut; mars Frans 76/100/120 en Brits 75/108 passen per minuut.
//  - al het andere (hoe sterk een kurassier is tegen een huzaar, hoe ver een officier zijn mannen steunt) is een SPELKEUZE die de
//    beschrijving in de bronnen volgt, geen getal uit een bron. Dat staat er dan ook bij (`spelkeuze`).
//  - een wig voor ruiters staat er NIET in: daar is voor 1700-1815 geen bewijs voor gevonden.
(function (wortel) {
  'use strict';
  // basis: inf (linie), licht (lichte troepen), cav (ruiters), kan (geschut), staf (officieren, vaandel, bagage: vechten niet)
  // loop/storm: maal de snelheid van de basis; vuur/mik: meters; laad: seconden; raak: kans per schutter; melee: kracht van dichtbij;
  // kwets: hoe hard musketvuur hem raakt (1 = gewoon); kracht: schade per kanon (1 = een 6-ponder); boog: schiet in een boog (houwitser).
  const SOORTEN = {
    // ---- voetvolk ----
    linie:     { basis: 'inf', naam: 'Linie-infanterie', sterk: 'Veel musketten tegelijk', zwak: 'Kwetsbaar in de flank', tijd: [1690, 1815] },
    musketier: { basis: 'inf', naam: 'Musketiers', sterk: 'Veel musketten tegelijk', zwak: 'Kwetsbaar in de flank', tijd: [1700, 1815] },
    grenadier: { basis: 'inf', naam: 'Grenadiers', melee: 1.4, moraal: 100, sterk: 'Sterk met de bajonet', zwak: 'Weinig, dus duur', tijd: [1690, 1815] },
    garde:     { basis: 'inf', naam: 'Garde', melee: 1.5, moraal: 110, vuur: 1.1, sterk: 'Breekt bijna nooit', zwak: 'Heel duur', spelkeuze: 'moraal', tijd: [1690, 1815] },
    militie:   { basis: 'inf', naam: 'Militie', melee: 0.55, moraal: 80, vuur: 0.8, sterk: 'Goedkoop, goed achter dekking', zwak: 'Breekt snel in het open veld', tijd: [1690, 1815] },
    landwehr:  { basis: 'inf', naam: 'Landwehr', melee: 0.7, moraal: 85, vuur: 0.85, sterk: 'Goedkoop en talrijk', zwak: 'Minder geoefend', tijd: [1813, 1815] },
    marinier:  { basis: 'inf', naam: 'Mariniers', moraal: 95, sterk: 'Geoefend', zwak: 'Weinig', tijd: [1700, 1815] },
    hooglander:{ basis: 'inf', naam: 'Hooglanders', melee: 1.2, moraal: 100, sterk: 'Taai in het gevecht', zwak: 'Kwetsbaar in de flank', tijd: [1740, 1815] },
    // ---- lichte troepen ----
    licht:     { basis: 'licht', naam: 'Lichte infanterie', sterk: 'Snel, mikt goed', zwak: 'Zwak tegen ruiters', tijd: [1740, 1815] },
    voltigeur: { basis: 'licht', naam: 'Voltigeurs', loop: 1.15, sterk: 'Heel snel', zwak: 'Zwak tegen ruiters', tijd: [1804, 1815] },
    schutter:  { basis: 'licht', naam: 'Schutters (getrokken geweer)', vuurM: 275, mik: 180, laad: 34, raak: 0.12, melee: 0.4, kwets: 0.6, bron: 'bereik 140-275 m, 2-3 schoten per minuut', sterk: 'Raakt van ver', zwak: 'Geen bajonet, laadt langzaam', tijd: [1740, 1815] },
    jager:     { basis: 'licht', naam: 'Jagers (getrokken geweer)', vuurM: 275, mik: 180, laad: 34, raak: 0.12, melee: 0.6, kwets: 0.6, bron: 'bereik 140-275 m, 2-3 schoten per minuut', sterk: 'Raakt van ver', zwak: 'Laadt langzaam', tijd: [1740, 1815] },
    genie:     { basis: 'licht', naam: 'Genie (sappeurs)', melee: 0.8, vuur: 0.5, genie: true, sterk: 'Hakt hekken en verhakkingen weg', zwak: 'Weinig vuur', spelkeuze: 'hoe snel', tijd: [1690, 1815] },
    // ---- ruiters ----
    zwaar:     { basis: 'cav', naam: 'Zware ruiters', melee: 1.2, sterk: 'Harde aanval', zwak: 'Niet tegen een carré', tijd: [1690, 1790] },
    kurassier: { basis: 'cav', naam: 'Kurassiers', melee: 1.4, loop: 0.9, sterk: 'Borstharnas, harde aanval', zwak: 'Paarden snel moe', spelkeuze: 'het harnas telt alleen in het handgemeen (tegen kogels hielp het weinig)', tijd: [1690, 1815] },
    gardecav:  { basis: 'cav', naam: 'Gardecavalerie', melee: 1.45, moraal: 110, sterk: 'De beste ruiters', zwak: 'Heel duur', tijd: [1690, 1815] },
    dragonder: { basis: 'cav', naam: 'Dragonders', melee: 1.0, sterk: 'Alleskunner', zwak: 'Minder hard dan kurassiers', tijd: [1690, 1815] },
    huzaar:    { basis: 'cav', naam: 'Huzaren', melee: 0.8, loop: 1.15, storm: 1.1, sterk: 'Snel, achter de vijand', zwak: 'Licht in het gevecht', tijd: [1690, 1815] },
    lansier:   { basis: 'cav', naam: 'Lansiers', melee: 1.15, sterk: 'Lange lans', zwak: 'Kwetsbaar als het dringt', tijd: [1800, 1815] },
    lichtcav:  { basis: 'cav', naam: 'Lichte ruiters', melee: 0.85, loop: 1.1, sterk: 'Snel', zwak: 'Licht in het gevecht', tijd: [1740, 1815] },
    kozak:     { basis: 'cav', naam: 'Kozakken', melee: 0.7, loop: 1.2, moraal: 85, sterk: 'Snel en wendbaar', zwak: 'Niet voor een frontaanval', tijd: [1700, 1815] },
    verkenner: { basis: 'cav', naam: 'Verkenners', melee: 0.5, loop: 1.3, moraal: 80, sterk: 'Het snelst', zwak: 'Zwak in het gevecht', tijd: [1690, 1815] },
    // ---- geschut ----
    veldkanon: { basis: 'kan', naam: 'Veldkanon (6-ponder)', bron: 'kogel 550-725 m effectief, schroot tot ca. 360 m', sterk: 'Raakt van ver', zwak: 'Traag, kwetsbaar van dichtbij', tijd: [1690, 1815] },
    licht3:    { basis: 'kan', naam: 'Licht stuk (3- of 4-ponder)', vuurM: 700, kracht: 0.6, loop: 1.6, sterk: 'Licht, gaat mee', zwak: 'Minder schade', spelkeuze: 'schade', tijd: [1740, 1815] },
    zwaar12:   { basis: 'kan', naam: 'Zwaar kanon (12-ponder)', vuurM: 1100, kracht: 1.5, loop: 0.6, sterk: 'Raakt het hardst en het verst', zwak: 'Heel traag', spelkeuze: 'bereik en schade', tijd: [1690, 1815] },
    houwitser: { basis: 'kan', naam: 'Houwitser', kracht: 0.9, boog: true, sterk: 'Schiet over muren en heuvels', zwak: 'Minder precies', spelkeuze: 'hoeveel dekking het scheelt', tijd: [1690, 1815] },
    mortier:   { basis: 'kan', naam: 'Mortier', kracht: 0.8, boog: true, loop: 0.3, sterk: 'Schiet over muren', zwak: 'Staat bijna stil', tijd: [1690, 1790] },
    paardart:  { basis: 'kan', naam: 'Rijdende artillerie', loop: 3.2, kracht: 0.8, sterk: 'Rijdt mee met de ruiters', zwak: 'Lichter geschut', tijd: [1760, 1815] },
    // ---- staf: vecht niet, maar helpt (of kan verloren gaan) ----
    officier:  { basis: 'staf', naam: 'Bevelhebber en staf', aura: 160, moraal: 100, sterk: 'Wie dichtbij staat houdt het langer vol', zwak: 'Valt hij, dan schrikken de mannen', spelkeuze: 'hoe ver en hoeveel', tijd: [1690, 1815] },
    vaandel:   { basis: 'staf', naam: 'Vaandel en tamboers', aura: 110, vaandel: true, moraal: 95, sterk: 'Iedereen ziet waar de lijn staat', zwak: 'Verloren vaandel = grote schrik', spelkeuze: 'hoe ver en hoeveel', tijd: [1690, 1815] },
    bagage:    { basis: 'staf', naam: 'Bagage en munitiewagens', bagage: true, loop: 0, moraal: 60, sterk: 'Je voorraad', zwak: 'Wordt hij genomen, dan zakt de moed', spelkeuze: 'het effect', tijd: [1690, 1815] },
  };
  // de opstellingen, met waar ze voor dienden (alleen wat in de bronnen staat; een wig voor ruiters is NIET gevonden)
  const OPSTELLINGEN = {
    linie2:    { naam: 'Linie (2 rijen)', goed: 'Veel vuur', slecht: 'Draait traag', wanneer: 'Brits in Amerika (vanaf ca. 1776) en Brits 1815' },
    linie3:    { naam: 'Linie (3 rijen)', goed: 'Stevig en veel vuur', slecht: 'De derde rij vuurt slecht', wanneer: 'De gewone regel rond 1745 en Frans 1805-1815' },
    colonne:   { naam: 'Colonne', goed: 'Snel vooruit, hard met de bajonet', slecht: 'Weinig vuur, groot doel', wanneer: 'Vooral Frans 1792-1815' },
    carre:     { naam: 'Carré', goed: 'Ruiters komen er niet in', slecht: 'Een groot doel voor kanonnen', wanneer: 'Vooral 1800-1815 (Austerlitz, Waterloo)' },
    verspreid: { naam: 'Verspreid', goed: 'Klein doel, mikt rustig', slecht: 'Weerloos tegen ruiters', wanneer: 'Lichte troepen 1775-1815' },
  };
  function soort(id) { return SOORTEN[id] || null; }
  const LinieEenheden = { SOORTEN, OPSTELLINGEN, soort };
  if (typeof module !== 'undefined' && module.exports) module.exports = LinieEenheden;
  else wortel.LinieEenheden = LinieEenheden;
})(typeof window !== 'undefined' ? window : globalThis);
