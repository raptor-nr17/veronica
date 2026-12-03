// Stormhaven, de restaurants (678/175-176). Pure functies, geen DOM, geen klok, geen toeval: de pagina geeft de verstreken tijd door.
//
// Zes zaken aan de haven, zoals de eigenaar ze noemde: haringkar, kibbelingtent, rokerij, schelpdierenhuis, visrestaurant en het
// Stavoren-menu. Ze werken vanzelf met de vis uit je voorraad en maken er een gerecht van dat meer oplevert:
//   - de kibbelingtent bakt goedkope witvis tot kibbeling;
//   - de rokerij rookt paling en makreel: gerookte vis is meer waard en HOUDT VEEL LANGER (eigenaar: "de rokerij maakt dat vis langer goed
//     blijft"), dus er bederft minder;
//   - de haringkar krijgt haring van je botter (een deel van de lading gaat niet naar de afslag maar naar de kar, tegen de afslagprijs) en
//     maakt er Hollandse Nieuwe van;
//   - het schelpdierenhuis maakt garnalenkroketten; het visrestaurant een visschotel van dure vis;
//   - het Stavoren-menu combineert drie gerechten (kibbeling, gerookte vis, een visschotel) tot het duurste bord van de haven.
// Een zaak pakt altijd de OUDSTE partij eerst (die zou het eerst bederven), en alleen als het gerecht meer waard is dan wat erin gaat --
// een zaak maakt je dus nooit armer. Geen loon, geen onderhoud: een keer kopen. Daarna kun je het GERECHT VERBETEREN (drie keer): elke
// verbetering maakt het gerecht 20% meer waard en de zaak sneller.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak(require('./economie.js'));
  else wortel.StormRestaurants = maak(wortel.StormEconomie);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';
  // van: invoer -> gerecht (een op een). menu: een gerecht uit een stuk van ELKE groep.
  var ZAKEN = {
    kibbeling: { naam: 'Kibbelingtent', icoon: '🍤', prijs: 500, vanaf: 'visser', perMinuut: 6, gerecht: 'kibbeling',
      van: { baars: 'kibbeling', brasem: 'kibbeling', spiering: 'kibbeling' },
      uitleg: 'Bakt goedkope witvis (baars, brasem, spiering) tot kibbeling. Kibbeling levert meer op dan de losse vis.' },
    rokerij: { naam: 'Rokerij', icoon: '🔥', prijs: 1000, vanaf: 'jol', perMinuut: 4, gerecht: 'gerooktePaling',
      van: { paling: 'gerooktePaling', makreel: 'gerookteMakreel' },
      uitleg: 'Rookt paling en makreel. Gerookte vis is meer waard en blijft veel langer goed: er bederft minder.' },
    schelpdier: { naam: 'Schelpdierenhuis', icoon: '🦐', prijs: 5000, vanaf: 'ruim', perMinuut: 6, gerecht: 'garnalenkroket',
      van: { garnaal: 'garnalenkroket' },
      uitleg: 'Maakt garnalenkroketten van de garnalen van de wadplaat.' },
    visrestaurant: { naam: 'Visrestaurant', icoon: '🍽️', prijs: 12000, vanaf: 'lamp', perMinuut: 3, gerecht: 'visschotel',
      van: { zeebaars: 'visschotel', tong: 'visschotel', snoekbaars: 'visschotel' },
      uitleg: 'Een echt restaurant: van zeebaars, tong of snoekbaars maakt de kok een visschotel.' },
    haringkar: { naam: 'Haringkar', icoon: '🐟', prijs: 25000, vanaf: 'botter', perMinuut: 8, gerecht: 'hollandseNieuwe', boot: { haring: 12 },
      van: { haring: 'hollandseNieuwe' },
      uitleg: 'Je botter brengt voortaan een deel van zijn haring naar de kar (tegen de afslagprijs), en de kar maakt er Hollandse Nieuwe van.' },
    menu: { naam: 'Stavoren-menu', icoon: '⭐', prijs: 120000, vanaf: 'trawler', perMinuut: 2, gerecht: 'stavorenMenu',
      menu: [['kibbeling'], ['gerooktePaling', 'gerookteMakreel'], ['visschotel']],
      uitleg: 'Het beste van de haven op een bord: kibbeling, gerookte vis en een visschotel. Het duurste gerecht van Stavoren.' },
  };
  var VERBETER = [{ factor: 1.2, prijs: 1 }, { factor: 1.44, prijs: 2.5 }, { factor: 1.728, prijs: 5 }];   // prijs = keer de prijs van de zaak
  var SNELLER = 0.25;   // elk niveau 25% sneller

  function nieuw() { return { zaken: {} }; }
  function open(ids, z) { return ids.indexOf(ZAKEN[z].vanaf) >= 0; }
  function magKopen(rz, eco, z, ids) {
    var d = ZAKEN[z]; if (!d) return 'onbekende zaak';
    if (rz.zaken[z]) return 'staat er al';
    if (!open(ids, z)) return 'nog niet';
    if (!(eco.munten >= d.prijs)) return 'te weinig munten';
    return null;
  }
  function koop(rz, eco, z, ids) {
    var reden = magKopen(rz, eco, z, ids); if (reden) return { ok: false, reden: reden };
    eco.munten -= ZAKEN[z].prijs; rz.zaken[z] = { breuk: 0, gemaakt: 0, niveau: 0 };
    eco.gebeurtenissen.push({ soort: 'zaak', zaak: z, prijs: ZAKEN[z].prijs });
    return { ok: true };
  }
  // Het gerecht verbeteren: hoogstens drie keer.
  function verbeterPrijs(rz, z) { var w = rz.zaken[z], n = w ? (w.niveau || 0) : 0; return n < VERBETER.length ? Math.round(ZAKEN[z].prijs * VERBETER[n].prijs) : null; }
  function verbeter(rz, eco, z) {
    var w = rz.zaken[z]; if (!w) return { ok: false, reden: 'eerst de zaak' };
    var p = verbeterPrijs(rz, z); if (p == null) return { ok: false, reden: 'al het beste gerecht' };
    if (!(eco.munten >= p)) return { ok: false, reden: 'te weinig munten' };
    eco.munten -= p; w.niveau = (w.niveau || 0) + 1; zetBonus(rz, eco);
    eco.gebeurtenissen.push({ soort: 'verbeterd', zaak: z, niveau: w.niveau, prijs: p });
    return { ok: true, niveau: w.niveau };
  }
  // De waarde van een gerecht volgt het niveau van zijn zaak (via economie.js: eco.bonus).
  function gerechten(z) { var d = ZAKEN[z], g = {}; if (d.van) Object.keys(d.van).forEach(function (k) { g[d.van[k]] = 1; }); if (d.menu) g[d.gerecht] = 1; return Object.keys(g); }
  function zetBonus(rz, eco) {
    eco.bonus = eco.bonus || {};
    Object.keys(rz.zaken).forEach(function (z) { var n = rz.zaken[z].niveau || 0; gerechten(z).forEach(function (g) { eco.bonus[g] = n ? VERBETER[n - 1].factor : 1; }); });
  }
  // Welke partij de zaak nu pakt: de oudste, en alleen als het gerecht meer waard is dan die vis nu nog is.
  function kiesPartij(eco, d) {
    var beste = null;
    Object.keys(d.van).forEach(function (g) {
      var lijst = eco.voorraad[g]; if (!lijst || !lijst.length) return;
      var oud = lijst[0].leeftijd; if (E.prijs(eco, d.van[g], 0) <= E.prijs(eco, g, oud)) return;
      if (!beste || oud > beste.oud) beste = { goed: g, oud: oud };
    });
    return beste;
  }
  // Het menu: uit elke groep het oudste stuk; alleen als het menu meer waard is dan de drie samen.
  function kiesMenu(eco, d) {
    var deel = [], waarde = 0;
    for (var i = 0; i < d.menu.length; i++) {
      var best = null; d.menu[i].forEach(function (g) { var l = eco.voorraad[g]; if (l && l.length && (!best || l[0].leeftijd > best.oud)) best = { goed: g, oud: l[0].leeftijd }; });
      if (!best) return null; deel.push(best.goed); waarde += E.prijs(eco, best.goed, best.oud);
    }
    return E.prijs(eco, d.gerecht, 0) > waarde ? deel : null;
  }
  // De haringkar: een deel van wat de botter binnenbrengt gaat naar de kar in plaats van naar de afslag (je betaalt de afslagprijs terug).
  function vanDeBoot(rz, eco) {
    Object.keys(rz.zaken).forEach(function (z) {
      var d = ZAKEN[z]; if (!d.boot) return;
      eco.gebeurtenissen.forEach(function (g) {
        if (g.soort !== 'binnen' || g[z] || !d.boot[g.goed] || !(g.n > 0)) return;
        g[z] = true;
        var k = Math.min(g.n, d.boot[g.goed]), per = g.munten / g.n, terug = Math.round(k * per);
        if (eco.munten < terug) return;   // nooit in de min
        eco.munten -= terug; eco.verdiend -= terug; E.voegToe(eco, g.goed, k);
        eco.gebeurtenissen.push({ soort: 'naar-zaak', zaak: z, goed: g.goed, n: k });
      });
    });
  }
  function stap(rz, eco, dt) {
    vanDeBoot(rz, eco);
    Object.keys(rz.zaken).forEach(function (z) {
      var d = ZAKEN[z], w = rz.zaken[z], snel = 1 + SNELLER * (w.niveau || 0);
      w.breuk = Math.min(w.breuk + d.perMinuut * snel * dt / 60, 3);   // niets te doen = niet opsparen (hoogstens een paar)
      while (w.breuk >= 1 - 1e-9) {
        if (d.menu) {
          var deel = kiesMenu(eco, d); if (!deel) break;
          deel.forEach(function (g) { E.neemEen(eco, g); }); E.voegToe(eco, d.gerecht, 1);
          eco.gebeurtenissen.push({ soort: 'gemaakt', zaak: z, van: deel.join('+'), goed: d.gerecht });
        } else {
          var p = kiesPartij(eco, d); if (!p) break;
          E.neemEen(eco, p.goed); E.voegToe(eco, d.van[p.goed], 1);
          eco.gebeurtenissen.push({ soort: 'gemaakt', zaak: z, van: p.goed, goed: d.van[p.goed] });
        }
        w.breuk -= 1; w.gemaakt++;
      }
    });
  }
  return { ZAKEN: ZAKEN, VERBETER: VERBETER, SNELLER: SNELLER, nieuw: nieuw, magKopen: magKopen, koop: koop, verbeter: verbeter, verbeterPrijs: verbeterPrijs,
    stap: stap, kiesPartij: kiesPartij, kiesMenu: kiesMenu, zetBonus: zetBonus, gerechten: gerechten };
});
