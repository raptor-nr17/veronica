// Stormhaven, de rivalen (678/172). Pure functies, geen DOM, geen klok, geen toeval: de pagina geeft de verstreken tijd door.
//
// Klein begonnen, zoals de eigenaar vroeg: EEN rivaal en EEN visvak. Ouwe Sjoerd vaart op vaste momenten (in de SPEELTIJD, nooit terwijl je
// weg bent) naar de diepe geul en vist daar mee: zolang hij er ligt, bijt de schol in jouw vak half zo vaak. Twee antwoorden, en geen van
// beide doet iemand kwaad:
//   - een VUURPIJL (een tik, gratis, even opladen): hij schrikt en vaart weg. Alleen schrik: geen schade, geen boete, niets kapot;
//   - een BOEI (een keer kopen): het vak is van jou, en hij laat het voortaan met rust.
// Hij pakt nooit munten of vis af; het enige wat hij doet is dat de vis in jouw vak trager bijt zolang hij er ligt.
//
// 678/173: meer vakken, elk met een eigen rivaal (de wadplaat, de trog, en bij de dijk een botter van een ander), en de SEINRAKET-TOREN:
// een keer bouwen, en hij schiet zelf een seinraket naar een rivaal die een vak in vaart. Op een vak voor een schip (de dijk) vangt je
// boot daar minder zolang de rivaal er ligt, in plaats van dat de vis trager bijt.
//
// 678/174: een vak kan je KWIJTRAKEN aan een rivaal die je steeds ongestoord laat vissen (terugkopen kan altijd, met korting), en op de
// Doggersbank komt de eerste BAAS: de Visbaron, die pas na drie keer schrikken wegvaart.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.StormRivalen = maak();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // Een vak hoort bij een plek van de route (kant.js) en gaat open met die stap.
  var VAKKEN = {
    geul:        { naam: 'De diepe geul',  plek: 'geul',        vanaf: 'motor',   boei: 2000 },
    wad:         { naam: 'De wadplaat',    plek: 'wad',         vanaf: 'ruim',    boei: 3500 },
    trog:        { naam: 'De trog',        plek: 'trog',        vanaf: 'sonar',   boei: 7000 },
    zuiderzee:   { naam: 'Het IJsselmeer bij de dijk', plek: 'zuiderzee', vanaf: 'botter', boei: 15000 },
    doggersbank: { naam: 'De Doggersbank', plek: 'doggersbank', vanaf: 'trawler', boei: 60000 },
  };
  var RIVALEN = {
    sjoerd: { naam: 'Ouwe Sjoerd', vak: 'geul', eerste: 120, elke: 240, blijft: 90, wachtFactor: 2,
      zinnen: ['Ouwe Sjoerd vaart je geul in. Zolang hij er ligt bijt je schol half zo vaak.', 'Daar is Ouwe Sjoerd weer, in jouw geul.'] },
    gerrit: { naam: 'Gerrit Garnaal', vak: 'wad', eerste: 150, elke: 270, blijft: 90, wachtFactor: 2,
      zinnen: ['Gerrit Garnaal sleept zijn netje over jouw wadplaat.', 'Gerrit Garnaal is terug op de wadplaat.'] },
    jansen: { naam: 'De gebroeders Jansen', vak: 'trog', eerste: 180, elke: 300, blijft: 100, wachtFactor: 2,
      zinnen: ['De gebroeders Jansen hebben jouw trog ook gevonden, met hun eigen sonar.', 'Daar liggen de gebroeders Jansen weer boven de trog.'] },
    tjitske: { naam: 'Tjitske van de Lemmer', vak: 'zuiderzee', eerste: 200, elke: 330, blijft: 110, wachtFactor: 1.6,
      zinnen: ['Tjitske van de Lemmer vist met haar botter bij jouw dijk. Je botter vangt daar minder.', 'Tjitske van de Lemmer ligt weer bij de dijk.'] },
    // 678/174: de eerste baas. Een vuurpijl is voor hem niet genoeg: pas na `schrik` keer schrikt hij echt (vuurpijl of toren), hij legt
    // nooit zelf een boei, en je boei mag pas in zijn vak als je hem `boeiNa` keer hebt weggejaagd. Ook hij pakt niets af.
    visbaron: { naam: 'De Visbaron', vak: 'doggersbank', eerste: 240, elke: 360, blijft: 150, wachtFactor: 1.6, baas: true, schrik: 3, boeiNa: 2,
      zinnen: ['De Visbaron komt met zijn grote trawler naar de Doggersbank. Eén vuurpijl is voor hem niet genoeg: hij schrikt pas na drie.',
        'Daar is de Visbaron weer, op de Doggersbank.'] },
  };
  var PIJL_OPLADEN_S = 30;     // na een vuurpijl even wachten voor de volgende
  // De seinraket-toren (678/173): een keer bouwen, en hij schiet zelf een seinraket naar elke rivaal die een vak in vaart, na TOREN.na
  // seconden (en daarna weer, tot hij weg is: een baas heeft er meer nodig). Ook dat is alleen schrik.
  var TOREN = { naam: 'Seinraket-toren', prijs: 9000, vanaf: 'ruim', na: 10 };
  // 678/174: een vak KWIJTRAKEN. Laat je een rivaal KWIJT_NA keer ongestoord vissen tot hij vanzelf weggaat, dan legt hij zijn eigen boei:
  // het vak is van hem, en de vis daar bijt voorgoed wat trager (KWIJT_FACTOR) -- tot je het terugkoopt. Dat kan altijd, met korting
  // (TERUG_KORTING), want hij wil er wel vanaf. Alleen in de speeltijd: wegblijven kost niets. Een baas legt nooit een boei.
  var KWIJT_NA = 3, KWIJT_FACTOR = 1.4, TERUG_KORTING = 0.75;

  function nieuwR() { return { klok: 0, nr: 0, hier: 0, weg: 0, ongestoord: 0, schrik: 0, sinds: 0 }; }
  function nieuw() { var r = { boeien: {}, pijl: 0, riv: {}, toren: false, van: {} }; Object.keys(RIVALEN).forEach(function (k) { r.riv[k] = nieuwR(); }); return r; }
  function vakOpen(open, vak) { return open.indexOf(VAKKEN[vak].vanaf) >= 0; }
  function moment(d, nr) { return d.eerste + nr * d.elke; }
  function vanWie(rs, vak) { return (rs.van || {})[vak] || null; }   // de rivaal die het vak heeft ingepikt, of null

  // Een schrik (vuurpijl of toren). Een gewone rivaal vaart meteen weg; een baas pas na `schrik` keer.
  function schrik(rs, eco, k, door) {
    var d = RIVALEN[k], r = rs.riv[k];
    r.schrik = (r.schrik || 0) + 1; r.ongestoord = 0;
    if (r.schrik < (d.schrik || 1)) { eco.gebeurtenissen.push({ soort: 'rivaal-schrik', rivaal: k, door: door, nog: d.schrik - r.schrik }); return false; }
    r.hier = 0; r.weg++; r.schrik = 0; eco.gebeurtenissen.push({ soort: 'rivaal-weg', rivaal: k, door: door });
    return true;
  }

  // dt seconden. `open` = de ids van de route die je al hebt (kant.js), zodat een rivaal pas komt als het vak er is.
  function stap(rs, eco, dt, open) {
    rs.pijl = Math.max(0, rs.pijl - dt); if (!rs.van) rs.van = {};
    Object.keys(RIVALEN).forEach(function (k) {
      var d = RIVALEN[k], r = rs.riv[k] || (rs.riv[k] = nieuwR());
      if (!vakOpen(open, d.vak) || rs.boeien[d.vak] || rs.van[d.vak]) { if (r.hier > 0) { r.hier = 0; eco.gebeurtenissen.push({ soort: 'rivaal-weg', rivaal: k, door: 'boei' }); } return; }
      r.klok += dt;
      if (r.hier > 0) {
        r.hier -= dt; r.sinds = (r.sinds || 0) + dt;
        if (rs.toren && r.sinds >= TOREN.na) { r.sinds = 0; if (schrik(rs, eco, k, 'toren')) return; }
        if (r.hier <= 1e-9) {
          r.hier = 0; r.schrik = 0; r.ongestoord = (r.ongestoord || 0) + 1;
          eco.gebeurtenissen.push({ soort: 'rivaal-weg', rivaal: k, door: 'zelf' });
          if (!d.baas && r.ongestoord >= KWIJT_NA) { rs.van[d.vak] = k; r.ongestoord = 0; eco.gebeurtenissen.push({ soort: 'vak-kwijt', rivaal: k, vak: d.vak }); }
        }
      } else if (r.klok >= moment(d, r.nr)) {
        r.hier = d.blijft; r.sinds = 0; r.schrik = 0; eco.gebeurtenissen.push({ soort: 'rivaal', rivaal: k, vak: d.vak, baas: !!d.baas, zin: d.zinnen[r.nr % d.zinnen.length] }); r.nr++;
        if (r.klok >= moment(d, r.nr)) r.klok = moment(d, r.nr) - 1;   // nooit twee bezoeken achter elkaar
      }
    });
  }
  function hier(rs) { return Object.keys(RIVALEN).filter(function (k) { return rs.riv[k] && rs.riv[k].hier > 0; }); }
  // De vuurpijl: alleen als er iemand in een vak ligt en de pijl opgeladen is. Hij schrikt (en vaart weg) -- verder niets.
  function vuurpijl(rs, eco) {
    var wie = hier(rs); if (!wie.length || rs.pijl > 0) return { ok: false, reden: wie.length ? 'de vuurpijl laadt nog op' : 'er ligt niemand in je vak' };
    var weg = wie.filter(function (k) { return schrik(rs, eco, k, 'vuurpijl'); });
    rs.pijl = PIJL_OPLADEN_S; return { ok: true, weg: weg };
  }
  // Wat een boei in dit vak nu kost: gewoon, of met korting als de rivaal het vak heeft ingepikt.
  function boeiPrijs(rs, vak) { var d = VAKKEN[vak]; return vanWie(rs, vak) ? Math.round(d.boei * TERUG_KORTING) : d.boei; }
  // Mag er nu een boei? (een baas eerst `boeiNa` keer wegjagen)
  function boeiReden(rs, eco, vak, open) {
    var d = VAKKEN[vak]; if (!d) return 'onbekend vak';
    if (!vakOpen(open, vak)) return 'dit vak heb je nog niet';
    if (rs.boeien[vak]) return 'hier ligt al je boei';
    var baas = Object.keys(RIVALEN).filter(function (k) { return RIVALEN[k].vak === vak && RIVALEN[k].boeiNa; })[0];
    if (baas && (rs.riv[baas].weg || 0) < RIVALEN[baas].boeiNa) return 'jaag ' + RIVALEN[baas].naam.replace(/^De /, 'de ') + ' eerst ' + RIVALEN[baas].boeiNa + ' keer weg';
    if (!(eco.munten >= boeiPrijs(rs, vak))) return 'te weinig munten';
    return null;
  }
  // Een boei kopen: het vak is van jou (ook terug van een rivaal, met korting). Een keer per vak.
  function legBoei(rs, eco, vak, open) {
    var reden = boeiReden(rs, eco, vak, open); if (reden) return { ok: false, reden: reden };
    var prijs = boeiPrijs(rs, vak), terug = vanWie(rs, vak);
    eco.munten -= prijs; rs.boeien[vak] = true; if (rs.van) delete rs.van[vak];
    eco.gebeurtenissen.push({ soort: 'boei', vak: vak, prijs: prijs, terug: terug });
    return { ok: true, prijs: prijs };
  }
  // De seinraket-toren bouwen: een keer, pas als je hem hebt vrijgespeeld.
  function bouwToren(rs, eco, open) {
    if (rs.toren) return { ok: false, reden: 'de toren staat er al' };
    if (open.indexOf(TOREN.vanaf) < 0) return { ok: false, reden: 'nog niet' };
    if (!(eco.munten >= TOREN.prijs)) return { ok: false, reden: 'te weinig munten' };
    eco.munten -= TOREN.prijs; rs.toren = true; eco.gebeurtenissen.push({ soort: 'toren', prijs: TOREN.prijs });
    return { ok: true };
  }
  // Hoeveel trager de vis bijt op een plek (1 = gewoon). Voor kant.js, via het weer. Een ingepikt vak telt altijd mee.
  function plekWacht(rs) {
    var w = {};
    Object.keys(rs.van || {}).forEach(function (vak) { var p = VAKKEN[vak].plek; w[p] = Math.max(w[p] || 1, KWIJT_FACTOR); });
    hier(rs).forEach(function (k) { var d = RIVALEN[k], p = VAKKEN[d.vak].plek; w[p] = Math.max(w[p] || 1, d.wachtFactor); });
    return w;
  }
  return { VAKKEN: VAKKEN, RIVALEN: RIVALEN, PIJL_OPLADEN_S: PIJL_OPLADEN_S, TOREN: TOREN, KWIJT_NA: KWIJT_NA, KWIJT_FACTOR: KWIJT_FACTOR, TERUG_KORTING: TERUG_KORTING,
    bouwToren: bouwToren, vanWie: vanWie, boeiPrijs: boeiPrijs, boeiReden: boeiReden, nieuw: nieuw, stap: stap, hier: hier, vuurpijl: vuurpijl, legBoei: legBoei, plekWacht: plekWacht };
});
