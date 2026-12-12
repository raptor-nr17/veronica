// Havenbaas (678/168): een rustig opbouwspel in de sfeer van een haven en visserij. Pure functies, geen DOM, geen klok en geen toeval: de
// pagina geeft de verstreken tijd door (dt in seconden). Zo is elke stand na te rekenen en kan een test het hele spel afspelen.
//
// Eerlijk spelen, vastgelegd (eigenaar, 2 december: "geen trucs die spelers misleiden of onder druk zetten"):
// - geen aftelklokken, geen "nog maar even", geen kunstmatige schaarste, geen loterij of kist met een verrassing, geen dagelijkse straf;
// - alles wat je koopt kost alleen munten uit het spel, nooit echt geld; de prijs staat er altijd vooraf bij;
// - terwijl je weg bent verdien je door (hoogstens acht uur), en het spel zegt eerlijk hoeveel en waarom niet meer;
// - een filmpje voor een boost is ALTIJD een eigen keuze van de speler, en het spel werkt net zo goed zonder.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.HavenbaasKern = maak();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // Wat je kunt bouwen. basis = de eerste prijs; elke volgende kost `groei` keer zoveel (rond naar boven).
  //   vangst: kilo vis per seconde per stuk; tik: extra kilo per tik; markt: hoeveel kilo per seconde de afslag verkoopt;
  //   opslag: hoeveel kilo er in het koelhuis past; ligplaats: hoeveel boten er kunnen liggen.
  var DINGEN = {
    hengel:   { naam: 'Hengel',        icoon: '🎣', basis: 15,     groei: 1.15, tik: 1,       uitleg: 'Elke tik vangt een kilo meer.' },
    roeiboot: { naam: 'Roeiboot',      icoon: '🚣', basis: 50,     groei: 1.15, vangst: 0.5, boot: true, uitleg: 'Vist zelf: een halve kilo per seconde.' },
    net:      { naam: 'Net',           icoon: '🕸️', basis: 120,    groei: 1.18, netBonus: 0.1, uitleg: 'Elke boot vangt tien procent meer.' },
    kotter:   { naam: 'Kotter',        icoon: '⛵', basis: 600,    groei: 1.15, vangst: 4,   boot: true, uitleg: 'Een echte vissersboot: vier kilo per seconde.' },
    afslag:   { naam: 'Afslagkraam',   icoon: '🏪', basis: 200,    groei: 1.17, markt: 3,    uitleg: 'Verkoopt drie kilo per seconde voor je.' },
    koelhuis: { naam: 'Koelhuis',      icoon: '🧊', basis: 300,    groei: 1.25, opslag: 500, uitleg: 'Vijfhonderd kilo meer opslag.' },
    steiger:  { naam: 'Steiger',       icoon: '🪵', basis: 400,    groei: 1.6,  ligplaats: 4, uitleg: 'Ruimte voor vier boten meer.' },
    trawler:  { naam: 'Trawler',       icoon: '🚢', basis: 9000,   groei: 1.15, vangst: 40,  boot: true, uitleg: 'Een grote trawler: veertig kilo per seconde.' },
    visveiling: { naam: 'Visveiling',  icoon: '🔨', basis: 7000,   groei: 1.2,  markt: 40, prijsBonus: 0.05, uitleg: 'Verkoopt veertig kilo per seconde, en vis brengt vijf procent meer op.' },
  };
  var VOLGORDE = ['hengel', 'roeiboot', 'net', 'afslag', 'koelhuis', 'steiger', 'kotter', 'visveiling', 'trawler'];
  var VIS_PRIJS = 1;           // munten per kilo
  var START_OPSLAG = 200, START_LIGPLAATS = 2, TIK_BASIS = 1;
  var WEG_MAX_S = 8 * 3600;    // terwijl je weg bent: hoogstens acht uur doorverdienen
  var BOOST_S = 300, BOOST_FACTOR = 2;   // de vrijwillige boost: vijf minuten dubbele vangst

  // De havens: elk een "level" met een doel. Tussen twee havens is er een rustpunt (daar mag reclame, nergens anders).
  var HAVENS = [
    { naam: 'Een steigertje', doel: { verdiend: 600 },     zin: 'Een paar palen in het water en een hengel. Zo begon het.' },
    { naam: 'Het vissersdorp', doel: { boten: 10 },          zin: 'Een handvol boten aan de kade. De afslag draait.' },
    { naam: 'De oude haven',  doel: { verdiend: 150000 },    zin: 'Kotters, netten en een echte afslag.' },
    { naam: 'De grote haven', doel: { boten: 45 },          zin: 'De haven is vol. Trawlers varen af en aan.' },
    { naam: 'De vissershaven van het meer', doel: { verdiend: 40000000 }, zin: 'Je haven is bekend aan het hele meer.' },
  ];

  function nieuw() {
    var aantal = {}; VOLGORDE.forEach(function (k) { aantal[k] = 0; });
    return { vis: 0, munten: 20, verdiend: 0, gevangen: 0, aantal: aantal, haven: 0, boostOver: 0, tikken: 0, gebeurtenissen: [] };
  }
  function prijs(s, ding, n) {   // de prijs van het volgende exemplaar (of van n stuks samen)
    var d = DINGEN[ding], k = s.aantal[ding] || 0, som = 0;
    for (var i = 0; i < (n || 1); i++) som += Math.ceil(d.basis * Math.pow(d.groei, k + i));
    return som;
  }
  function som(s, veld) { var t = 0; VOLGORDE.forEach(function (k) { t += (DINGEN[k][veld] || 0) * s.aantal[k]; }); return t; }
  function boten(s) { var t = 0; VOLGORDE.forEach(function (k) { if (DINGEN[k].boot) t += s.aantal[k]; }); return t; }
  function ligplaatsen(s) { return START_LIGPLAATS + som(s, 'ligplaats'); }
  // 678/184: `s.extra` is de bonus die De Grote Haven uit de andere spellen meegeeft ({vangst, prijs, opslag, markt}, elk 0..1).
  // Zonder extra (Havenbaas los) verandert er niets. Hij wordt nooit bewaard en nooit uit een bewaarde stand gelezen: de grote
  // haven rekent hem elke keer opnieuw uit de voortgang van de andere spellen.
  function ex(s, k) { var v = s.extra && s.extra[k]; return typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(1, v)) : 0; }
  function opslag(s) { return Math.floor((START_OPSLAG + som(s, 'opslag')) * (1 + ex(s, 'opslag'))); }
  function vangstPerS(s) { return som(s, 'vangst') * (1 + som(s, 'netBonus')) * (1 + ex(s, 'vangst')) * (s.boostOver > 0 ? BOOST_FACTOR : 1); }
  function marktPerS(s) { return som(s, 'markt') * (1 + ex(s, 'markt')); }
  function visPrijs(s) { return VIS_PRIJS * (1 + som(s, 'prijsBonus')) * (1 + ex(s, 'prijs')); }
  function perTik(s) { return TIK_BASIS + som(s, 'tik'); }

  function magKopen(s, ding) {
    var d = DINGEN[ding]; if (!d) return 'onbekend';
    if (!zichtbaar(s, ding)) return 'nog niet beschikbaar';
    if (d.boot && boten(s) >= ligplaatsen(s)) return 'geen ligplaats vrij: bouw eerst een steiger';
    if (s.munten < prijs(s, ding)) return 'te weinig munten';
    return null;
  }
  // Wat er al te zien is: steeds een ding verder dan wat je al hebt of bijna kunt betalen (geen verrassingen, wel een overzicht)
  function zichtbaar(s, ding) {
    var i = VOLGORDE.indexOf(ding); if (i <= 1) return true;
    var vorige = VOLGORDE[i - 1];
    return s.aantal[vorige] > 0 || s.aantal[ding] > 0 || s.verdiend >= DINGEN[ding].basis / 2;
  }
  function koop(s, ding) {
    var r = magKopen(s, ding); if (r) return { ok: false, reden: r };
    var p = prijs(s, ding); s.munten -= p; s.aantal[ding]++;
    s.gebeurtenissen.push({ soort: 'gekocht', ding: ding, prijs: p });
    return { ok: true, prijs: p };
  }
  function tik(s) {
    var plek = opslag(s) - s.vis; var n = Math.max(0, Math.min(perTik(s), plek));
    s.vis += n; s.gevangen += n; s.tikken++;
    s.gebeurtenissen.push({ soort: 'tik', vis: n, vol: n < perTik(s) });
    return n;
  }
  // Met de hand verkopen (alles wat in het koelhuis ligt)
  function verkoop(s) {
    var m = Math.floor(s.vis * visPrijs(s)); s.munten += m; s.verdiend += m; s.vis = 0;
    s.gebeurtenissen.push({ soort: 'verkocht', munten: m }); kijkHaven(s);
    return m;
  }
  // De tijd laten lopen: dt seconden (de pagina geeft kleine stapjes; voor "weg geweest" een grote, die hier in stukjes gaat)
  function stap(s, dt) {
    var rest = Math.max(0, dt);
    while (rest > 1e-9) {
      var d = Math.min(1, rest); rest -= d;
      var vang = vangstPerS(s) * d;
      s.vis = Math.min(opslag(s), s.vis + vang); s.gevangen += vang;
      var verk = Math.min(s.vis, marktPerS(s) * d);
      s.vis -= verk; var m = verk * visPrijs(s); s.munten += m; s.verdiend += m;
      if (s.boostOver > 0) s.boostOver = Math.max(0, s.boostOver - d);
    }
    kijkHaven(s);
  }
  function kijkHaven(s) {
    var h = HAVENS[s.haven]; if (!h || s.havenKlaar) return;
    var ok = (h.doel.verdiend == null || s.verdiend >= h.doel.verdiend) && (h.doel.boten == null || boten(s) >= h.doel.boten);
    if (ok) { s.havenKlaar = true; s.gebeurtenissen.push({ soort: 'haven', nr: s.haven }); }
  }
  // Naar de volgende haven: alleen als het doel gehaald is. Je houdt alles; het is een rustpunt, geen herstart.
  function volgendeHaven(s) {
    if (!s.havenKlaar || s.haven >= HAVENS.length - 1) return false;
    s.haven++; s.havenKlaar = false; kijkHaven(s); return true;
  }
  // Weg geweest: hoogstens WEG_MAX_S, en de boost loopt niet door (die is alleen voor wie speelt)
  function wegGeweest(s, seconden) {
    var t = Math.max(0, Math.min(WEG_MAX_S, seconden || 0)), voor = s.verdiend, vVoor = s.gevangen, b = s.boostOver;
    s.boostOver = 0; stap(s, t); s.boostOver = b;
    return { seconden: t, afgekapt: (seconden || 0) > WEG_MAX_S, munten: Math.floor(s.verdiend - voor), vis: Math.floor(s.gevangen - vVoor) };
  }
  // De vrijwillige boost (na een filmpje dat de speler zelf koos): vijf minuten dubbele vangst. Stapelt niet op tot iets oneindigs.
  function boost(s) { s.boostOver = BOOST_S; s.gebeurtenissen.push({ soort: 'boost', duur: BOOST_S }); return true; }

  // 678/359: AUTO (de gedeelde Auto-schakelaar van de speelhal). Een stap tegelijk, verstandig, en de kas nooit leeg: Auto koopt
  // alleen iets als er daarna nog minstens een kwart van de munten over is (AUTO_HOUD). Geeft terug wat er gebeurde (of null),
  // met een korte zin voor in beeld. Geen klok en geen toeval: dezelfde stand geeft dezelfde keuze.
  var AUTO_HOUD = 0.25;
  function autoKiesKoop(s) {
    var kan = function (k) { return !magKopen(s, k) && prijs(s, k) <= s.munten * (1 - AUTO_HOUD); };
    var goedkoopste = function (lijst) { var best = null; lijst.forEach(function (k) { if (kan(k) && (best == null || prijs(s, k) < prijs(s, best))) best = k; }); return best; };
    // 1. de markt houdt de vangst niet bij: eerst verkopen (afslag of veiling)
    if (vangstPerS(s) > 0 && marktPerS(s) < vangstPerS(s)) { var m = goedkoopste(['afslag', 'visveiling']); if (m) return m; }
    // 2. het koelhuis is bijna vol en de markt is klein: meer opslag
    if (s.vis >= opslag(s) * 0.8 && marktPerS(s) < vangstPerS(s) && kan('koelhuis')) return 'koelhuis';
    // 3. geen ligplaats meer: een steiger
    if (boten(s) >= ligplaatsen(s)) return kan('steiger') ? 'steiger' : null;
    // 4. een net zodra er een paar boten zijn (maakt alle boten beter)
    if (boten(s) >= 3 && s.aantal.net < boten(s) / 3 && kan('net')) return 'net';
    // 5. de boot met de meeste vis per munt
    var best = null, bw = 0;
    ['roeiboot', 'kotter', 'trawler'].forEach(function (k) { if (kan(k)) { var w = DINGEN[k].vangst / prijs(s, k); if (w > bw) { bw = w; best = k; } } });
    if (best) return best;
    // 6. zonder boten: een betere hengel
    if (boten(s) === 0 && kan('hengel')) return 'hengel';
    return null;
  }
  function autoStap(s) {
    var k = autoKiesKoop(s);
    if (k) { var r = koop(s, k); if (r.ok) return { doe: 'koop', ding: k, zin: 'Auto bouwt: ' + DINGEN[k].naam }; }
    if (s.vis > 0 && (marktPerS(s) === 0 || s.vis >= opslag(s) * 0.9)) { var m = verkoop(s); if (m) return { doe: 'verkoop', munten: m, zin: 'Auto verkoopt de vis' }; }
    if (vangstPerS(s) < perTik(s) && s.vis < opslag(s)) { var n = tik(s); if (n) return { doe: 'tik', vis: n, zin: 'Auto vist' }; }
    return null;
  }

  function bewaarbaar(s) { var c = JSON.parse(JSON.stringify(s)); c.gebeurtenissen = []; delete c.extra; return c; }
  function laad(o) {
    var s = nieuw(); if (!o || typeof o !== 'object') return s;
    ['vis', 'munten', 'verdiend', 'gevangen', 'haven', 'boostOver', 'tikken'].forEach(function (k) { if (typeof o[k] === 'number' && isFinite(o[k]) && o[k] >= 0) s[k] = o[k]; });
    if (o.aantal) VOLGORDE.forEach(function (k) { var n = o.aantal[k]; if (Number.isInteger(n) && n >= 0 && n < 100000) s.aantal[k] = n; });
    s.haven = Math.min(HAVENS.length - 1, Math.floor(s.haven)); s.havenKlaar = o.havenKlaar === true;
    s.vis = Math.min(s.vis, opslag(s));
    return s;
  }

  return { DINGEN: DINGEN, VOLGORDE: VOLGORDE, HAVENS: HAVENS, WEG_MAX_S: WEG_MAX_S, BOOST_S: BOOST_S, BOOST_FACTOR: BOOST_FACTOR,
    nieuw: nieuw, prijs: prijs, boten: boten, ligplaatsen: ligplaatsen, opslag: opslag, vangstPerS: vangstPerS, marktPerS: marktPerS,
    visPrijs: visPrijs, perTik: perTik, magKopen: magKopen, zichtbaar: zichtbaar, koop: koop, tik: tik, verkoop: verkoop, stap: stap,
    autoStap: autoStap, AUTO_HOUD: AUTO_HOUD, volgendeHaven: volgendeHaven, wegGeweest: wegGeweest, boost: boost, bewaarbaar: bewaarbaar, laad: laad };
});
