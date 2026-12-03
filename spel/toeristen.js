// Stormhaven, toeristen en de kraam (678/166). Pure functies, geen DOM, geen klok en geen toeval: toeristen komen in een vast tempo (sneller
// bij een hogere populariteit en een grotere haven), en wat ze willen en willen betalen volgt een vaste reeks. EEN kraam, die vis en het
// T-shirt van het Vrouwtje van Stavoren verkoopt, en sinds 678/170 vijf soorten gasten die met de haven meegroeien.
//
// Eerlijk en rustig: een toerist die niet geholpen wordt loopt gewoon verder (geen straf, alleen iets minder bekendheid); de prijs kies je
// zelf in drie standen; het gezichtje zegt vooraf wat de klant ervan vindt. Geen aftelklok.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak(require('./economie.js'));
  else wortel.StormToeristen = maak(wortel.StormEconomie);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';
  // De vijf soorten gasten (678/170). Elke soort komt pas als de haven groot genoeg is (`vanaf` = de stap van de route in kant.js), en wil
  // iets anders: zo verandert de kraam mee met je haven. wil: een vaste reeks ('vis', 'shirt' of 'ring'); budget: factor op de gewone prijs,
  // ook een vaste reeks; neemt: hoeveel stuks per bezoek; smaak: welke vis ('best' = wat nu het meest oplevert, 'goedkoop', of 'fijn' =
  // alleen vis vanaf FIJN_PRIJS).
  var SOORTEN = {
    dagjesmens:  { naam: 'Dagjesmens',  icoon: '🧍', kleur: '#e0a96d', vanaf: 0,  wil: ['vis', 'vis', 'shirt', 'vis', 'shirt'], geduld: 40, budget: [1.0, 1.25, 0.9, 1.4, 1.1], neemt: 1, smaak: 'best' },
    fietser:     { naam: 'Fietser',     icoon: '🚲', kleur: '#7fb069', vanaf: 2,  wil: ['vis'],                 geduld: 20, budget: [0.95, 1.0, 0.9, 1.05],    neemt: 1, smaak: 'goedkoop' },
    gezin:       { naam: 'Gezin',       icoon: '👨‍👩‍👧', kleur: '#f6c85f', vanaf: 4,  wil: ['shirt', 'vis', 'shirt'], geduld: 30, budget: [1.1, 1.0, 1.2],           neemt: 3, smaak: 'best' },
    fijnproever: { naam: 'Fijnproever', icoon: '🎩', kleur: '#9b5de5', vanaf: 6,  wil: ['vis'],                 geduld: 60, budget: [1.3, 1.5, 1.4, 1.6],      neemt: 1, smaak: 'fijn' },
    verzamelaar: { naam: 'Verzamelaar', icoon: '🧳', kleur: '#e76f51', vanaf: 11, wil: ['ring', 'shirt'],       geduld: 90, budget: [1.5, 1.4],                neemt: 2, smaak: 'best' },
  };
  // In welke volgorde ze aankomen (vast, geen toeval). Een soort die nog niet komt wordt overgeslagen; de dagjesmens komt altijd.
  var VOLGORDE = ['dagjesmens', 'fietser', 'dagjesmens', 'gezin', 'fijnproever', 'dagjesmens', 'verzamelaar', 'fietser', 'gezin', 'fijnproever'];
  var FIJN_PRIJS = 14;
  var KRAAM = { naam: 'Viskraam', per: 2, rij: 6 };   // een klant per twee seconden, hoogstens zes in de rij
  var STANDEN = { laag: 0.85, normaal: 1, hoog: 1.25 };
  var KOMST_S = 8;            // seconden tussen twee toeristen bij populariteit 50 en een kleine haven
  var POP_WEG = 1;
  var SHIRT_INKOOP = 2;       // wat een T-shirt kost om te laten drukken (verkoopt voor 5)

  function nieuw() { return { stap: 0, bekend: ['dagjesmens'], stand: 'normaal', rij: [], bezig: 0, klok: 0, volgende: 0, nr: 0, tevreden: 0, weg: 0, drukte: 1 }; }
  function gezicht(budgetFactor, prijsFactor) {   // 😊 ruim binnen budget, 🙂 binnen budget, 😕 net erboven (koopt nog), 😞 te duur
    var r = prijsFactor / budgetFactor;
    return r <= 0.9 ? '😊' : r <= 1 ? '🙂' : r <= 1.15 ? '😕' : '😞';
  }
  function koopt(g) { return g !== '😞'; }
  function komst(t, eco) { return KOMST_S * 50 / Math.max(E.POP_MIN, eco.populariteit) / Math.max(1, t.drukte); }
  // Wat de kraam deze klant geeft. Vis: volgens de smaak van de soort (vers gaat voor, want de prijs zakt met de leeftijd). Ring: de ringvis,
  // en is die er niet, dan een T-shirt.
  function kies(eco, wil, smaak) {
    if (wil === 'ring') return (eco.voorraad.ringvis && eco.voorraad.ringvis.length) ? 'ringvis' : kies(eco, 'shirt');
    var beste = null, besteP = 0;
    Object.keys(E.GOEDEREN).forEach(function (g) {
      var d = E.GOEDEREN[g]; if ((wil === 'shirt') !== (d.soort === 'shirt')) return;
      if (g === 'ringvis' && wil !== 'ring') return;   // de ringvis is voor de verzamelaar
      if (smaak === 'fijn' && d.prijs < FIJN_PRIJS) return;
      var lijst = eco.voorraad[g]; if (!lijst || !lijst.length) return;
      var p = E.prijs(eco, g, lijst[0].leeftijd); if (!(p > 0)) return;
      if (beste === null || (smaak === 'goedkoop' ? p < besteP : p > besteP)) { beste = g; besteP = p; }
    });
    return beste;
  }
  function soortOpen(t, s) { return (t.stap || 0) >= SOORTEN[s].vanaf; }
  function volgendeSoort(t, nr) {
    for (var k = 0; k < VOLGORDE.length; k++) { var s = VOLGORDE[(nr + k) % VOLGORDE.length]; if (soortOpen(t, s)) return s; }
    return 'dagjesmens';
  }
  // `weer` (678/171): met storm komt er niemand bij; wie al in de rij staat schuilt bij de kraam en wordt gewoon geholpen.
  function stap(t, eco, dt, weer) {
    t.klok += dt;
    if (weer && weer.storm) { t.volgende = Math.max(t.volgende, t.klok + komst(t, eco)); t.rij.forEach(function (x) { x.sinds += dt; }); }   // en wie schuilt, loopt niet weg
    if (!t.bekend) t.bekend = ['dagjesmens'];
    Object.keys(SOORTEN).forEach(function (s) {   // een nieuwe soort gast: een keer melden
      if (soortOpen(t, s) && t.bekend.indexOf(s) < 0) { t.bekend.push(s); eco.gebeurtenissen.push({ soort: 'nieuwe-gast', gast: s, naam: SOORTEN[s].naam }); }
    });
    while (t.klok >= t.volgende) {
      var nr = t.nr++, sn = volgendeSoort(t, nr), s = SOORTEN[sn];
      var toerist = { nr: nr, soort: sn, wil: s.wil[nr % s.wil.length], budget: s.budget[nr % s.budget.length], sinds: t.volgende };
      toerist.gezicht = gezicht(toerist.budget, STANDEN[t.stand]);
      if (t.rij.length < KRAAM.rij) { t.rij.push(toerist); eco.gebeurtenissen.push({ soort: 'toerist', nr: nr, gezicht: toerist.gezicht, wil: toerist.wil }); }
      else { t.weg++; eco.populariteit = Math.max(E.POP_MIN, eco.populariteit - POP_WEG); eco.gebeurtenissen.push({ soort: 'rij-vol', nr: nr }); }
      t.volgende += komst(t, eco);
    }
    t.rij = t.rij.filter(function (x) {
      if (t.klok - x.sinds <= SOORTEN[x.soort].geduld) return true;
      t.weg++; eco.populariteit = Math.max(E.POP_MIN, eco.populariteit - POP_WEG); eco.gebeurtenissen.push({ soort: 'weggelopen', nr: x.nr });
      return false;
    });
    t.bezig = Math.max(0, t.bezig - dt);
    while (t.bezig <= 1e-9 && t.rij.length) {
      // de eerste in de rij die iets wil wat er is (wie wacht op iets wat er niet is, houdt de rest niet op)
      var i = -1, goed = null;
      for (var j = 0; j < t.rij.length; j++) {
        t.rij[j].gezicht = gezicht(t.rij[j].budget, STANDEN[t.stand]);   // de speler kan de prijs intussen veranderd hebben
        if (!koopt(t.rij[j].gezicht)) { var x = t.rij.splice(j, 1)[0]; j--; t.weg++; eco.gebeurtenissen.push({ soort: 'te-duur', nr: x.nr }); continue; }
        goed = kies(eco, t.rij[j].wil, SOORTEN[t.rij[j].soort].smaak); if (goed) { i = j; break; }
      }
      if (i < 0) break;
      var eerste = t.rij.splice(i, 1)[0], sk = SOORTEN[eerste.soort], voor = eco.munten, stuks = 0, g2 = goed;
      // een gezin of een verzamelaar neemt meer dan een stuk mee (zolang er iets is dat bij zijn wens past)
      while (g2 && stuks < sk.neemt) {
        var v0 = eco.munten; E.verkoopEen(eco, g2); stuks++;
        var extra = Math.round((eco.munten - v0) * (STANDEN[t.stand] - 1)); eco.munten += extra; eco.verdiend += extra;
        g2 = kies(eco, sk.wil[(eerste.nr + stuks) % sk.wil.length], sk.smaak);
      }
      t.tevreden++; t.bezig = KRAAM.per * stuks / Math.max(1, t.drukte);   // een grotere haven heeft een drukkere kraam
      eco.gebeurtenissen.push({ soort: 'klant', nr: eerste.nr, gast: eerste.soort, goed: goed, stuks: stuks, munten: eco.munten - voor });
    }
  }
  function zetStand(t, stand) { if (!STANDEN[stand]) return false; t.stand = stand; return true; }
  // T-shirts laten drukken: per stuk SHIRT_INKOOP munten
  function drukShirts(eco, n) {
    if (!(n > 0) || !E.betaal(eco, n * SHIRT_INKOOP)) return false;
    E.voegToe(eco, 'shirtVrouwtje', n); eco.gebeurtenissen.push({ soort: 'shirts', n: n }); return true;
  }
  return { SOORTEN: SOORTEN, VOLGORDE: VOLGORDE, FIJN_PRIJS: FIJN_PRIJS, volgendeSoort: volgendeSoort, soortOpen: soortOpen, KRAAM: KRAAM, STANDEN: STANDEN, SHIRT_INKOOP: SHIRT_INKOOP, nieuw: nieuw, gezicht: gezicht, stap: stap, zetStand: zetStand,
    komst: komst, kies: kies, drukShirts: drukShirts };
});
