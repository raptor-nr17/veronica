// Stormhaven, de storm (678/171). Pure functies, geen DOM, geen klok, geen toeval: de pagina geeft de verstreken tijd door.
//
// Een storm komt pas als je een boot hebt (de jol), en daarna op vaste momenten in de SPEELTIJD -- nooit terwijl je weg bent, dus wegblijven
// kost niets. Eerst een waarschuwing ("er komt storm"): leg je dan alles vast (een tik, gratis), dan is de schade de helft. Tijdens de storm
// varen de boten niet, vist niemand op het water en komen er geen toeristen. Na de storm bijt de vis een minuut lang sneller.
// De schade is ALLEEN minder bekendheid, via de haak in economie.js -- en die komt nooit onder de bodem (POP_MIN) en kruipt vanzelf terug.
// Geen munten kwijt, geen boot kapot, geen vis weg.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak(require('./economie.js'));
  else wortel.StormStorm = maak(wortel.StormEconomie);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';
  var EERSTE_S = 300;          // de eerste storm: vijf minuten speeltijd nadat je de jol hebt
  var ELKE_S = 600;            // daarna om de tien minuten speeltijd
  var WAARSCHUW_S = 45;        // zo lang van tevoren zie je hem aankomen
  var DUUR_S = 40;             // zo lang duurt hij
  var NA_S = 60;               // daarna bijt de vis sneller
  var NA_FACTOR = 0.5;         // wachttijd tot de beet, na de storm
  var VAST_FACTOR = 0.5;       // vastgelegd = de helft van de schade
  var KRACHT = [0.3, 0.45, 0.35, 0.6, 0.5, 0.4, 0.7, 0.5];   // een vaste reeks, geen toeval (schade = kracht x 40 bekendheid)
  var VANAF = 'jol';           // de stap van de route waarna er storm kan komen

  function nieuw() { return { klok: 0, nr: 0, fase: 'rustig', t: 0, vast: false, kracht: 0, na: 0, laatste: null }; }
  function volgendeMoment(st) { return EERSTE_S + st.nr * ELKE_S; }
  function kracht(nr) { return KRACHT[nr % KRACHT.length]; }

  // dt seconden. `actief` = mag er storm komen (de pagina geeft door of de jol er al is). Geeft de fase terug.
  function stap(st, eco, dt, actief) {
    if (st.na > 0) st.na = Math.max(0, st.na - dt);
    if (!actief) return st.fase;
    st.klok += dt;
    if (st.fase === 'rustig' && st.klok >= volgendeMoment(st) - WAARSCHUW_S) {
      st.fase = 'waarschuwing'; st.t = volgendeMoment(st) - st.klok; st.vast = false; st.kracht = kracht(st.nr);
      eco.gebeurtenissen.push({ soort: 'storm-op-komst', nr: st.nr, kracht: st.kracht, over: st.t });
    } else if (st.fase === 'waarschuwing') {
      st.t -= dt;
      if (st.t <= 1e-9) { st.fase = 'storm'; st.t = DUUR_S; eco.gebeurtenissen.push({ soort: 'storm', nr: st.nr, vast: st.vast }); }
    } else if (st.fase === 'storm') {
      st.t -= dt;
      if (st.t <= 1e-9) {
        var mate = st.kracht * (st.vast ? VAST_FACTOR : 1), verlies = E.schade(eco, mate);
        st.laatste = { nr: st.nr, vast: st.vast, verlies: verlies };
        eco.gebeurtenissen.push({ soort: 'storm-voorbij', nr: st.nr, vast: st.vast, verlies: verlies });
        st.fase = 'rustig'; st.t = 0; st.nr++; st.na = NA_S; st.vast = false;
        if (st.klok >= volgendeMoment(st) - WAARSCHUW_S) st.klok = volgendeMoment(st) - WAARSCHUW_S - 1;   // nooit twee stormen achter elkaar
      }
    }
    return st.fase;
  }
  // Alles vastleggen: alleen tijdens de waarschuwing (of de storm zelf, dan helpt het nog), gratis, een keer per storm.
  function legVast(st) {
    if ((st.fase !== 'waarschuwing' && st.fase !== 'storm') || st.vast) return false;
    st.vast = true; return true;
  }
  function stormt(st) { return !!st && st.fase === 'storm'; }
  function wachtFactor(st) { return st && st.na > 0 ? NA_FACTOR : 1; }

  return { EERSTE_S: EERSTE_S, ELKE_S: ELKE_S, WAARSCHUW_S: WAARSCHUW_S, DUUR_S: DUUR_S, NA_S: NA_S, NA_FACTOR: NA_FACTOR, VAST_FACTOR: VAST_FACTOR,
    KRACHT: KRACHT, VANAF: VANAF, nieuw: nieuw, stap: stap, legVast: legVast, stormt: stormt, wachtFactor: wachtFactor, volgendeMoment: volgendeMoment };
});
