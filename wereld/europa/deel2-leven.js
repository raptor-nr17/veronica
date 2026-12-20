// europa/deel2-leven.js -- Deel 2 verrijkt: per missie een eigen doel-twist, personages op de radio, lopende groepjes en
// rijdende voertuigen (hulp die je ziet aankomen), patrouilles en een vijand die zich aanpast aan jouw leger.
// Alleen gegevens; de motor en de kaarten blijven zoals ze zijn. De hulpmiddelen staan in extra.js.
//
// De nieuwe stemmen in Deel 2:
//   Pim Kuiper   -- verkenner met een jeep en een mening over alles; praat te snel, heeft meestal gelijk
//   Sjoerd Zijlstra -- sluiswachter van de Stevinsluizen, spreekt in korte zinnen
//   Aaltje Bakker -- kaaskoopvrouw uit Alkmaar, die elke kaas bij zijn voornaam kent
//   Lies de Haan -- Amsterdamse radiomaakster; zij laat de stem van "het peil" horen
//   Teun de Molenaar -- molenaar uit de Zaan, wil niets liever dan zijn molen aan
//   Ibrahim Yilmaz -- havenwerker uit Rotterdam
//   Majoor Van Dijk -- Nijmeegse officier die de Waalbrug uit zijn hoofd kent
(function () {
  'use strict';
  const E = window.EUROPA_DELEN; if (!E) return;
  E.verrijk(2, function (missies) {
    const per = (naam, o) => {
      const m = missies.find((x) => x.naam === naam); if (!m) throw new Error('deel2-leven: missie ' + naam + ' bestaat niet');
      if (o.gebeurt) m.gebeurt = (m.gebeurt || []).concat(o.gebeurt);
      if (o.extra) m.extra = o.extra;
      if (o.stappen) m.stappen = (m.stappen || []).concat(o.stappen);
      if (o.tekst) m.tekst += ' ' + o.tekst;
    };
    const L = (n) => n;   // leesbaarheid

    per('Den Oever', {
      tekst: 'Houd de dijk: wie de Stevinsluizen heeft, bepaalt wie er doorheen komt. Let op de jeeps van het Bewind: die jagen op je turfstekers.',
      gebeurt: [
        { t: 45, soort: 'kolom', van: [52, -13], kinds: [['soldaat', 4], ['raket', 2]], wat: 'Dijkwachters komen aan',
          zeg: { wie: 'Sjoerd', tekst: 'Sjoerd Zijlstra, sluiswachter. Ik stuur de dijkwachters. Ze kennen elke paal. Niet zeuren, gewoon doen.' } },
        { t: 150, soort: 'rooftocht', kinds: [['jeep', 3]], zeg: { wie: 'Pim', tekst: 'Pim hier! Drie jeeps langs de dijk, richting je turfstekers. Ze rijden als verhuizers: veel te hard en zonder plan!' } },
        { t: 270, soort: 'golf', kinds: [['soldaat', 5], ['tank', 2]], zeg: { wie: 'Tjits', tekst: 'Een colonne uit de polder. Twee pantserwagens voorop. Ze komen over de dijk, dus ze kunnen niet uitwijken.' } }],
      stappen: [
        { t: 6, wie: 'Pim', tekst: 'Pim Kuiper, verkenner. Ik rij voor je uit. Waar water is, ben ik al geweest. Waar tanks zijn, ga ik daar liever niet heen.' },
        { t: 110, wie: 'Sjoerd', tekst: 'De sluizen zijn dik. Staal houdt water tegen. Tanks ook, zolang jij erachter staat.' },
        { t: 330, wie: 'Bosma', tekst: 'Holland. Dit is nog maar het begin van het land dat onder de zee ligt. Tjits, luister naar die stem.' }] });

    per('Enkhuizen', {
      tekst: 'In de stad zwerven patrouilles. Wie zijn leger in de steegjes laat staan, loopt in een hinderlaag.',
      gebeurt: [
        { t: 5, soort: 'patrouille', kinds: [['jeep', 2], ['soldaat', 2]], punten: [[12, 14], [-8, 16]] },
        { t: 95, soort: 'hinderlaag', kinds: [['soldaat', 3], ['tank', 1]], afstand: 8, wat: 'Hinderlaag!', zeg: { wie: 'Pim', tekst: 'Hinderlaag! Achter de pakhuizen, drie soldaten en een pantserwagen. Ik zei het toch!' } },
        { t: 220, soort: 'kolom', van: [-48, 24], kinds: [['soldaat', 3], ['jeep', 2]], wat: 'Museumvrijwilligers komen',
          zeg: { wie: 'Tjits', tekst: 'Vrijwilligers van het museum! Ze komen met jeeps die ouder zijn dan ik. Ze rijden nog.' } },
        { t: 310, soort: 'golf', kinds: [['soldaat', 4], ['raket', 2], ['tank', 2]], van: [40, 10], naar: 'leger', zeg: { wie: 'Pim', tekst: 'Ze komen over de Houtribdijk. Het hele leger. Dit is hun grote poging.' } }],
      stappen: [
        { t: 60, wie: 'Pim', tekst: 'Mooie stad. Mooie haven. Het is wel jammer van die gasten die er rondlopen alsof ze de eigenaar zijn.' },
        { t: 180, wie: 'Roelofs', tekst: 'Enkhuizen heeft zijn eigen sluis in de oude haven. Wie de sluis houdt, houdt het peil in de stad.' }] });

    per('Medemblik', {
      tekst: 'Ze komen in golven, van beide kanten. Wie de muren goed bezet houdt, kan een golf opvangen voordat de volgende er is.',
      gebeurt: [
        { t: 60, soort: 'golf', kinds: [['soldaat', 6]], zeg: { wie: 'Tjits', tekst: 'Eerste golf! Zes soldaten, over het land. Gewone infanterie.' } },
        { t: 120, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['raket', 2]], zeg: { wie: 'Pim', tekst: 'Een tweede groep vanaf het meer. Ze komen over de steiger naar de poort.' } },
        { t: 100, soort: 'kolom', van: [0, 26], kinds: [['soldaat', 3]], wat: 'Stadgenoten komen aan', zeg: { wie: 'Tjits', tekst: 'Mensen uit Medemblik komen je helpen. Ze brengen niet veel mee, maar ze kennen de poort.' } },
        { t: 190, soort: 'golf', kinds: [['tank', 2], ['soldaat', 4]], zeg: { wie: 'Roelofs', tekst: 'Pantserwagens bij de gracht. De muur houdt ze tegen, maar ze willen om de zuidpoort heen.' } },
        { t: 250, soort: 'golf', team: 2, kinds: [['jeep', 4]], zeg: { wie: 'Pim', tekst: 'Vier jeeps, hard en vooral snel. De laatste ronde, ze gokken op de poort!' } }],
      stappen: [{ t: 8, wie: 'Pim', tekst: 'Een kasteel. Ik hou van een kasteel: het is een muur met een dak. Blijf achter de muur, dan lukt dit.' }] });

    per('Alkmaar', {
      tekst: 'Aaltje Bakker, de kaaskoopvrouw, loopt zelf mee met de kaasdragers. Ze laat niemand haar kazen kwijtraken.',
      gebeurt: [
        { t: 100, soort: 'kolom', van: [-50, 0], kinds: [['soldaat', 4]], naar: [-24, 0], wat: 'Kaasdragers lopen mee',
          zeg: { wie: 'Aaltje', tekst: 'Aaltje Bakker. Ik loop voor de wagens uit met de kaasdragers. Een kaas in een gracht is een zonde, jongen.' } },
        { t: 130, soort: 'rooftocht', kinds: [['jeep', 2]], zeg: { wie: 'Pim', tekst: 'Jeeps van het Bewind bij de achterste wagens! Ze willen de kaas, ik zweer het.' } },
        { t: 210, soort: 'golf', kinds: [['jeep', 3], ['soldaat', 3]], van: [8, -18], naar: [-6, 0], zeg: { wie: 'Tjits', tekst: 'Ze rijden recht naar het midden van het konvooi! Bij de tweede brug!' } },
        { t: 290, soort: 'hinderlaag', kinds: [['soldaat', 3], ['raket', 2]], afstand: 10, wat: 'Hinderlaag bij de brug' }],
      stappen: [
        { t: 85, wie: 'Aaltje', tekst: 'De Edammer is stevig, de Goudse is zacht en de oude Beemster is de beste. Waag het niet daar tegenaan te rijden.' },
        { t: 240, wie: 'Aaltje', tekst: 'Nog twee bruggen, jongen. De kaasmarkt begint over een uur, en dan moet de Waag vol staan.' }] });

    per('Zaanse Schans', {
      extra: { soort: 'bereik', naar: [12, -1], r: 6, klaar: 'Gewonnen! Teun heeft de molen aan de overkant aangezet: de hele Zaan is weer wakker.' },
      tekst: 'Twee wegen naar de overwinning: sloop hun kamp, of breng Teun de Molenaar naar de molen aan de overkant van de brug en zet hem aan. Verliest Teun het leven, dan heb je verloren.',
      gebeurt: [
        { t: 3, soort: 'vip', kind: 'jeep', van: [-30, -4], sterk: 20, naam: 'Teun', zeg: { wie: 'Teun', tekst: 'Teun de Molenaar. Breng me naar de molen over de brug, dan zet ik hem aan, en dan draait er weer een heel dorp.' } },
        { t: 150, soort: 'golf', kinds: [['jeep', 1], ['soldaat', 3]], naar: [-10, 0], zeg: { wie: 'Tjits', tekst: 'Een groep komt over de plank naar de molens. Ze zoeken Teun.' } },
        { t: 240, soort: 'rooftocht', kinds: [['jeep', 1]], zeg: { wie: 'Pim', tekst: 'Jeeps over de brug! Ze zoeken je turfstekers en je molenaar. Houd hem achter je soldaten.' } },
        { t: 330, soort: 'hinderlaag', kinds: [['soldaat', 3]], afstand: 9 }],
      stappen: [{ t: 70, wie: 'Teun', tekst: 'Een molen heeft geen motor. Alleen wind. Dat is het mooie: je hebt geen benzine nodig, alleen geduld.' }] });

    per('Amsterdam', {
      tekst: 'Lies de Haan, de radiomaakster, blijft bij je hoofdkwartier en bedient de zender. Houd haar heel, anders is het verloren.',
      extra: { soort: 'bescherm' },
      gebeurt: [
        { t: 4, soort: 'vip', kind: 'jeep', van: [-46, 22], sterk: 3, naam: 'Lies de Haan', zeg: { wie: 'Lies', tekst: 'Lies de Haan, radio. Ik ken deze stad op de seconde. Hou me heel, en ik zorg dat de hele stad meeluistert.' } },
        { t: 130, soort: 'golf', kinds: [['soldaat', 5], ['raket', 2]], zeg: { wie: 'Tjits', tekst: 'Over de Singel! Ze komen over de bruggen. Meer dan je denkt.' } },
        { t: 200, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['jeep', 2]], zeg: { wie: 'Lies', tekst: 'Het IJ-front beweegt. Ze zijn daar te weinig, maar ze zijn snel.' } },
        { t: 290, soort: 'hinderlaag', kinds: [['soldaat', 4], ['tank', 2]], afstand: 10, zeg: { wie: 'Pim', tekst: 'Bij de Prinsengracht! Achter de gevels! Ik zag ze niet, ik rook ze.' } },
        { t: 380, soort: 'kolom', van: [-60, 12], kinds: [['soldaat', 4], ['jeep', 2]], wat: 'Amsterdammers komen' }],
      stappen: [
        { t: 100, wie: 'Lies', tekst: 'Wacht. Er zit iets in de lijn. Die vlakke stem, "het peil". Hij begint steeds opnieuw, precies op het hele uur.' },
        { t: 250, wie: 'Lies', tekst: 'Op de band staat geen mens. Alleen een kloppend ritme, drie keer lang, één keer kort, als een sluis.' }] });

    per('Haarlemmermeer', {
      tekst: 'De boeren hebben zich gemeld: ze rijden met hun eigen trekkers.',
      gebeurt: [
        { t: 60, soort: 'kolom', van: [-52, 0], kinds: [['busje', 1], ['soldaat', 2]], wat: 'Boeren komen met een bus',
          zeg: { wie: 'Pim', tekst: 'Boeren uit de polder! Een bus en een paar mensen. Ze hebben de trekker meegenomen, voor de zekerheid.' } },
        { t: 240, soort: 'kolom', van: [-52, 12], kinds: [['jeep', 2], ['soldaat', 2]], wat: 'Brandweer sluit zich aan' },
        { t: 330, soort: 'melding', wat: 'Capsules vallen', zeg: { wie: 'Tjits', tekst: 'Boven de Ringvaart! Ik zie ze vallen, rode vonken. Ze landen over drie minuten, houd je torens klaar.' } },
        { t: 420, soort: 'golf', kinds: [['soldaat', 6], ['raket', 2]], naar: 'leger' }],
      stappen: [{ t: 45, wie: 'Pim', tekst: 'Een polder. Geen boom, geen heuvel, geen huis. Maar wel veel hemel, en dat is precies het probleem.' }] });

    per('Scheveningen en Den Haag', {
      tekst: 'Vijf golven landen vanaf zee. De strandwachters helpen mee.',
      gebeurt: [
        { t: 60, soort: 'golf', kinds: [['soldaat', 6]], van: [-40, 10], naar: 'leger' },
        { t: 90, soort: 'kolom', van: [48, -20], kinds: [['soldaat', 4], ['raket', 2]], wat: 'Strandwachters komen' },
        { t: 140, soort: 'golf', kinds: [['soldaat', 6], ['tank', 2]], van: [-40, 6], zeg: { wie: 'Tjits', tekst: 'Een landingsboot! Zes soldaten en twee pantserwagens, op het strand bij de pier.' } },
        { t: 220, soort: 'golf', kinds: [['raket', 3], ['jeep', 3]], van: [-40, -10], zeg: { wie: 'Pim', tekst: 'Jeeps over het zand! Ze gokken op snelheid. Hou de duinen bezet.' } },
        { t: 300, soort: 'golf', kinds: [['tank', 3], ['soldaat', 8]], van: [-40, 2], zeg: { wie: 'Roelofs', tekst: 'De laatste en zwaarste. Als je deze houdt, vertrekt de regering. Houd de poort!' } }],
      stappen: [{ t: 60, wie: 'Pim', tekst: 'Het strand is mooi en alles wat het strand op komt is lastig. Ik zeg: schiet vanuit de duinen.' }] });

    per('Rotterdam', {
      tekst: 'Ibrahim Yilmaz en zijn havenwerkers helpen mee: ze kennen elke kade.',
      gebeurt: [
        { t: 40, soort: 'kolom', van: [-60, -20], kinds: [['soldaat', 4], ['busje', 1]], wat: 'Havenwerkers komen', zeg: { wie: 'Ibrahim', tekst: 'Ibrahim Yilmaz, haven. Ik kom met mijn ploeg en een bus. We kennen elke kade en elke kraan, hoor.' } },
        { t: 150, soort: 'rooftocht', kinds: [['jeep', 3]], zeg: { wie: 'Pim', tekst: 'Over de Erasmusbrug! Drie jeeps, ze zoeken je turfstekers. Zet er soldaten bij!' } },
        { t: 250, soort: 'golf', kinds: [['soldaat', 6], ['tank', 2]], van: [44, 14], zeg: { wie: 'Ibrahim', tekst: 'Ze steken de Willemsbrug over. Daar gaat altijd alles mis: te smal voor wat ze hebben.' } },
        { t: 340, soort: 'hinderlaag', kinds: [['soldaat', 4], ['raket', 2]], afstand: 9 }],
      stappen: [{ t: 130, wie: 'Ibrahim', tekst: 'Een container is tien ton. Zo kun je een brug dichtzetten zonder een schot te lossen. Zeg ik maar.' }] });

    per('Kinderdijk', {
      tekst: 'Molenaars helpen mee en patrouilles van het Bewind lopen heen en weer op de dijk.',
      gebeurt: [
        { t: 5, soort: 'patrouille', kinds: [['jeep', 2]], punten: [[20, -16], [44, -14]] },
        { t: 70, soort: 'kolom', van: [-52, 20], kinds: [['soldaat', 4], ['raket', 1]], wat: 'Molenaars komen' },
        { t: 160, soort: 'golf', kinds: [['soldaat', 5], ['tank', 1]], zeg: { wie: 'Tjits', tekst: 'Over de dijk! Ze volgen de molenrij. Ze zijn niet snel, maar ze zijn veel.' } },
        { t: 230, soort: 'rooftocht', kinds: [['jeep', 3]], zeg: { wie: 'Pim', tekst: 'Jeeps door de boezem. Ze zoeken je turfstekers, zoals altijd. Wie niet leert, jaagt.' } }],
      stappen: [{ t: 150, wie: 'Teun', tekst: 'Negentien molens, en die draaien nog allemaal. Er zijn mensen die zeggen dat dat toeval is. Die kennen mijn collega niet.' }] });

    per('Oosterscheldekering', {
      tekst: 'De storm komt naderbij. Het Bewind valt aan van twee kanten tegelijk, in vijf golven.',
      gebeurt: [
        { t: 60, soort: 'golf', kinds: [['soldaat', 4]], schaal: false, zeg: { wie: 'Tjits', tekst: 'Eerste golf, van het westen langs de kering. Ik tel zes.' } },
        { t: 140, soort: 'golf', team: 2, kinds: [['soldaat', 3], ['raket', 1]], schaal: false, zeg: { wie: 'Pim', tekst: 'En van het oosten! Ze doen het tegelijk, om je te splitsen.' } },
        { t: 200, soort: 'golf', kinds: [['tank', 1], ['soldaat', 3]] },
        { t: 270, soort: 'golf', team: 2, kinds: [['jeep', 2], ['soldaat', 3]] },
        { t: 340, soort: 'golf', kinds: [['tank', 1], ['soldaat', 4]], zeg: { wie: 'Roelofs', tekst: 'De schuiven zakken. Nog één golf, de zwaarste. Houd het eiland.' } },
        { t: 300, soort: 'melding', wat: 'De storm barst los', zeg: { wie: 'Roelofs', tekst: 'Het water stijgt. Het is hier altijd zo geweest, daarom staat de kering er ook. Houd vol.' } }],
      stappen: [{ t: 90, wie: 'Pim', tekst: 'Negen kilometer beton, en wij staan op het enige stuk waar je kunt staan. Zo moet het.' }] });

    per('Utrecht', {
      tekst: 'In de stad lopen patrouilles. Wie in beweging blijft, ontloopt ze.',
      gebeurt: [
        { t: 3, soort: 'patrouille', kinds: [['soldaat', 3]], punten: [[-6, -12], [-6, 12]] },
        { t: 3, soort: 'patrouille', kinds: [['jeep', 1], ['soldaat', 2]], punten: [[8, -10], [8, 10]] },
        { t: 200, soort: 'golf', kinds: [['soldaat', 4]], naar: 'leger', zeg: { wie: 'Pim', tekst: 'Alarm! Ze hebben je gezien. Een groep rent naar je toe, vlak langs de werf.' } }],
      stappen: [{ t: 40, wie: 'Pim', tekst: 'Een commando. Stil zijn, snel zijn, en vooral nergens met een tank doorheen. Ik rij natuurlijk gewoon door.' }] });

    per('Nijmegen', {
      tekst: 'Twee legers die elkaar niet vertrouwen: val ze na elkaar aan.',
      gebeurt: [
        { t: 100, soort: 'golf', kinds: [['soldaat', 5], ['jeep', 2]], zeg: { wie: 'Van Dijk', tekst: 'Majoor Van Dijk. De Waalbrug bewaak ik uit mijn hoofd. Ze komen via de oostzijde, daar is hij het smalst.' } },
        { t: 160, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['raket', 2]] },
        { t: 130, soort: 'kolom', van: [-56, 30], kinds: [['soldaat', 6], ['raket', 2]], wat: 'Vierdaagse-lopers komen', zeg: { wie: 'Tjits', tekst: 'De Vierdaagse! Honderden mensen met blaren en een vlag. Ze lopen graag, dus laat ze maar komen.' } },
        { t: 240, soort: 'hinderlaag', kinds: [['soldaat', 4], ['tank', 2]], afstand: 10 }],
      stappen: [{ t: 80, wie: 'Van Dijk', tekst: 'Een brug heeft twee kanten, en wie op een kant zit, moet de andere kant verzinnen. Dat is mijn vak.' }] });

    per('Maastricht', {
      tekst: 'Verheul zit in het fort. Op de steegjes en de berg zijn patrouilles.',
      gebeurt: [
        { t: 5, soort: 'patrouille', team: 1, kinds: [['soldaat', 3]], punten: [[-20, -6], [-20, 12]] },
        { t: 100, soort: 'golf', kinds: [['soldaat', 5], ['tank', 1]], zeg: { wie: 'Tjits', tekst: 'Eerste groep, van de oude stad. Geen haast, maar ze komen.' } },
        { t: 180, soort: 'golf', team: 2, kinds: [['soldaat', 4], ['jeep', 3]], van: [24, 28] },
        { t: 240, soort: 'rooftocht', kinds: [['jeep', 3]] },
        { t: 320, soort: 'hinderlaag', kinds: [['soldaat', 5], ['raket', 2]], afstand: 10, zeg: { wie: 'Pim', tekst: 'Bij de Helpoort! Daar komen ze door de muur. Ik wist het, ik wist het!' } }],
      stappen: [
        { t: 70, wie: 'Pim', tekst: 'Maastricht. De laatste stad. Daarachter zit Belgie, en daar kan ik echt niet voor instaan.' },
        { t: 300, wie: 'Lies', tekst: 'De stem uit mijn zender hoor ik hier ook. Zelfde ritme, drie keer lang, één keer kort. Het komt uit het zuiden.' }] });
  });
})();
