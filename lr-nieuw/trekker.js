// Luisterroute (proef): de trekker-ingang. Rekent alleen: geen scherm, geen netwerk, geen opslag, geen toeval, geen klok.
// ALLE regels over waar een trekker mag rijden komen van de trekkerplanner (T, dezelfde als de gewone trekkerroute): hier
// staat geen eigen regel. Geen verhalen, geen plekken, geen reclame. We beloven nergens dat een route goed is: de borden gaan voor.
(function (wortel) {
  'use strict';
  var K = typeof module === 'object' && module.exports ? require('./kern.js') : wortel.LRKern;
  var A = typeof module === 'object' && module.exports ? require('./afslag.js') : wortel.LRAfslag;
  var MB = typeof module === 'object' && module.exports ? require('./maxbord.js') : wortel.LRMaxbord;   // hoe hard je op dit stuk mag
  var PROEF_ZIN = 'Proefversie. Let zelf op de borden. Borden gaan altijd voor.';
  var VERTREK_MAX_M = 1500, VERTREK_VER = 'Je vertrek ligt te ver van een weg in dit wegennet.';   // dezelfde grens als de planner voor de bestemming
  // De keuzes op het scherm. Breder dan 3,00 meter vraagt een ontheffing en rijden zonder lading; of het dan mag, beslist de planner.
  var KEUZES = {
    breedte: [2, 2.25, 2.55, 2.75, 3, 3.25, 3.5],
    hoogte: [2.5, 3, 3.5, 4],
    lengte: [6, 9, 12, 15, 18.75],
    gewicht: [0, 5, 10, 20, 30, 40, 50]      // 0 = weet ik niet
  };
  // Zonder keuze: de grootste maten die zonder ontheffing mogen. Dat is de voorzichtige kant.
  var STANDAARD = { breedte: 3, hoogte: 4, lengte: 12, gewicht: 0, kenteken: false, onzeker: false };

  // 678/583: DE SCOOTER gaat door dezelfde planner en dezelfde schermen. Wie waar mag en hoe hard, zegt de planner (T.SCOOTER, uit
  // de verkeerstypen van de overheid); hier staan alleen de woorden voor de keuze.
  var SCOOTERS = [
    { id: 'snorfiets', woord: 'Snorfiets', onder: 'Blauw plaatje', de: 'een snorfiets' },
    { id: 'bromfiets', woord: 'Bromfiets', onder: 'Geel plaatje', de: 'een bromfiets' },
    { id: 'speedpedelec', woord: 'Speed pedelec', onder: 'Telt als bromfiets', de: 'een speed pedelec' },
    { id: 'lev', woord: 'E-step', onder: 'Goedgekeurd door de RDW', de: 'een e-step' }
  ];
  function scooter(soort) { return SCOOTERS.filter(function (x) { return x.id === soort; })[0] || null; }
  // De zin bij de overgang van rijbaan naar pad, los van de bocht ("Verder op het fietspad.").
  function wisselZin(T, a) { return a && a.wissel ? T.wisselZin(a) : ''; }

  // 678/584: zes voorbeelden van wat er achter of aan de trekker hangt, met dezelfde maten als de gewone trekkerroute. Pas je een maat aan, dan
  // onthoudt de app die bij dat voorbeeld.
  var COMBIS = [
    { id: 'los', naam: 'Trekker alleen', p: { breedte: 2.55, hoogte: 3.2, lengte: 6, aanhanger: 'geen' } },
    { id: 'kipper', naam: 'Met kipper', p: { breedte: 2.55, hoogte: 3.5, lengte: 14, aanhanger: 'geel' } },
    { id: 'tank', naam: 'Met mesttank', p: { breedte: 2.55, hoogte: 3.6, lengte: 14, aanhanger: 'geel' } },
    { id: 'opraap', naam: 'Met opraapwagen', p: { breedte: 2.55, hoogte: 4, lengte: 16, aanhanger: 'geel' } },
    { id: 'maaier', naam: 'Met maaier of schudder', p: { breedte: 3, hoogte: 3.8, lengte: 9, aanhanger: 'geen' } },
    { id: 'spuit', naam: 'Met veldspuit', p: { breedte: 3, hoogte: 3.8, lengte: 10, aanhanger: 'geen' } }
  ];
  var COMBI_VELDEN = ['breedte', 'hoogte', 'lengte', 'aanhanger'], AANHANGERS = ['geen', 'geel', 'wit'];
  function combi(id) { return COMBIS.filter(function (c) { return c.id === id; })[0] || null; }
  // Wat bewaard is, keuren we: alleen getallen die kunnen, en alleen woorden die we kennen. Lading en "ook onzekere wegen" bewaren we nooit.
  function schoonTrekker(x) {
    x = x || {};
    var n = function (v, van, tot, std) { v = Number(v); return v >= van && v <= tot ? v : std; };
    var uit = { breedte: n(x.breedte, 1, 3.5, STANDAARD.breedte), hoogte: n(x.hoogte, 1, 4, STANDAARD.hoogte), lengte: n(x.lengte, 2, 18.75, STANDAARD.lengte), gewicht: n(x.gewicht, 0, 60, 0),
      kenteken: x.kenteken === true, aanhanger: AANHANGERS.indexOf(x.aanhanger) >= 0 ? x.aanhanger : 'geen', ontheffing: x.ontheffing === true, combi: combi(x.combi) ? x.combi : '', combis: {} };
    COMBIS.forEach(function (c) {
      var e = x.combis && x.combis[c.id], k = {}; if (!e) return;
      ['breedte', 'hoogte', 'lengte'].forEach(function (v) { if (e[v] != null && n(e[v], 1, 18.75, null) != null) k[v] = Number(e[v]); }); if (AANHANGERS.indexOf(e.aanhanger) >= 0) k.aanhanger = e.aanhanger;
      if (Object.keys(k).length) uit.combis[c.id] = k;
    });
    if (x.kentekenWeet === true && !uit.kenteken) uit.kentekenWeet = true;   // 678/625: 'Weet ik niet' rekent als geen kenteken
    return uit;
  }
  function combiMaten(id, eigen) { var c = combi(id); return c ? Object.assign({}, c.p, eigen || {}) : null; }

  function profiel(k) {
    k = Object.assign({}, STANDAARD, k || {});
    var extra = {}; if (k.lading === true || k.lading === false) extra.lading = k.lading; if (k.aanhanger === 'geel' || k.aanhanger === 'wit') extra.aanhanger = k.aanhanger;
    return Object.assign({ breedte: Number(k.breedte), hoogte: Number(k.hoogte), lengte: Number(k.lengte), gewicht: Number(k.gewicht) || 0,
      snelheid: k.kenteken ? 40 : 25, kenteken: k.kenteken ? 'ja' : 'nee', ontheffing: k.ontheffing === true, metOnzeker: !!k.onzeker }, extra);
  }
  function weiger(zin, extra) { return Object.assign({ geweigerd: true, uitleg: zin, meldingen: [PROEF_ZIN] }, extra || {}); }
  // 678/573: de planner telt de meters uit het wegenbestand, de app meet je voortgang langs de GETEKENDE lijn. Die twee
  // schelen een halve procent: op een lange rit stond een bocht honderden meters verkeerd en werd "Je bent er" nooit gezegd.
  // Daarom ligt elke aanwijzing hier op de lijn zelf: per wegvak omgerekend.
  function opDeLijn(T, net, route, aanw) {
    var P = [0], L = [0];
    (route.stukken || []).forEach(function (s) {
      var l = T.lijnVan(net, s.e, s.r), m = 0;
      for (var i = 1; i < l.length; i++) m += K.afstandM({ lat: l[i - 1][1], lon: l[i - 1][0] }, { lat: l[i][1], lon: l[i][0] });
      P.push(P[P.length - 1] + net.randen.m[s.e]); L.push(L[L.length - 1] + m);
    });
    return aanw.map(function (a) {
      var i = 1;
      while (i < P.length - 1 && P[i] < a.opMeter - 0.5) i++;
      var d = P[i] - P[i - 1], t = d > 0 ? Math.max(0, Math.min(1, (a.opMeter - P[i - 1]) / d)) : 0;
      return Object.assign({}, a, { opMeter: Math.round(L[i - 1] + t * (L[i] - L[i - 1])) });
    });
  }
  // 678/850: "Nr" staat zo in het wegenbestand, maar het is geen straatnaam. Dan zeggen we alleen de kant,
  // en bij rechtdoor niets: die zin kwam er alleen om de naam.
  function zonderNr(l) { return l.filter(function (a) { return !(A.geenNaam(a.straat) && a.soort === 'rechtdoor' && !a.wissel && !a.alleenTrekker); }).map(function (a) { return A.geenNaam(a.straat) ? Object.assign({}, a, { straat: '' }) : a; }); }
  // 678/623: op een rotonde telt de app de afslagen (LRAfslag.rotondes, uit de gegevens van het net). De aanwijzingen die de planner op die rotonde gaf
  // worden dan een zin. Draagt zo'n aanwijzing iets extra's (een pad waar de scooter op of af moet, een weg alleen voor de trekker), dan blijft alles
  // zoals de planner het zei.
  function metRotondes(T, net, route, aanw, soort) {
    var st = route.stukken || [], kr = A.rotondes(T, net, st, soort); if (!kr.length) return aanw;
    var L = [0]; st.forEach(function (s) { var l = T.lijnVan(net, s.e, s.r), m = 0; for (var i = 1; i < l.length; i++) m += K.afstandM({ lat: l[i - 1][1], lon: l[i - 1][0] }, { lat: l[i][1], lon: l[i][0] }); L.push(L[L.length - 1] + m); });
    kr.forEach(function (k) {
      var van = L[k.van], tot = L[k.tot], op = function (a) { return a.opMeter >= van - 3 && a.opMeter <= tot + 3; }, hier = aanw.filter(op);
      if (hier.some(function (a) { return a.wissel || a.alleenTrekker || a.soort === 'aankomst' || a.soort === 'keer'; })) return;
      var naam = function (e) { return A.naamVan(net, e); }, na = naam(st[k.tot].e);
      aanw = aanw.filter(function (a) { return !op(a); }).concat([{ opMeter: Math.round(van), soort: 'rotonde' + k.nr, straat: na && na !== naam(st[k.van - 1].e) ? na : '', kringM: Math.round(tot - van) }]).sort(function (a, b) { return a.opMeter - b.opMeter; });
    });
    return aanw;
  }
  // De zin voor de stem. De planner zet een lidwoord voor de straat ("de De Munnik op"); welk lidwoord goed is weten we niet.
  function zin(T, a, meter) { if (A.rotondeNr(a.soort)) return A.zin(a, meter, 'auto'); return T.zin(a, meter).replace(/, de ([^.]+?) op\./, ', $1.'); }
  // ---- 678/593: WAT JE ONDERWEG HOORT over de weg voor je: een stuk waarvan we niet weten of je er mag, een smal stuk, een grens voor
  // gewicht of aslast, een lang stuk zonder bekende breedte, en waarom de route om rijdt. Alles komt van de planner (dezelfde regels als de
  // gewone trekkerroute); hier staan alleen de zinnen, zonder belofte. `van`, `tot` en `keuze` liggen op de lijn zelf (opDeLijn).
  var SMAL_M = 3, ONBEKEND_MIN_M = 200, MELD_VOORUIT_S = 30, MELD_KEUZE_S = 10;
  var MELD_ZIN = {
    onzeker: 'Let op, onzeker stuk. Ik weet niet of een trekker hier mag rijden. Kijk naar de borden.',
    breedte: 'Van dit stuk weet ik de breedte niet. Kijk zelf of je past.',
    om: { verbod: 'Ik rijd hier om. Rechtdoor mag een trekker niet.', hoogte: 'Ik rijd hier om. Verderop is het te laag voor jouw trekker.', breedte: 'Ik rijd hier om. Verderop is het te smal voor jouw trekker.',
      lengte: 'Ik rijd hier om. Verderop is jouw trekker te lang.', gewicht: 'Ik rijd hier om. Verderop is jouw trekker te zwaar.', alleen40: 'Ik rijd hier om. Rechtdoor mag alleen een trekker die 40 rijdt.',
      onzeker: 'Ik rijd hier om. Van rechtdoor weet ik niet of een trekker er mag.', bestemming: 'Ik rijd hier om. Rechtdoor is alleen voor bestemmingsverkeer.' }
  };
  var OM_EEN_M = 1000;
  function meldPunten(T, net, route, p, controle) {
    var r = net.randen, uit = [], m = 0, open = {}, om = null;
    function vak(soort, l, tekst) {   // aansluitende stukken met dezelfde zin zijn een melding
      var o = open[soort];
      if (o && o.tekst === tekst) { o.tot = m + l; return; }
      open[soort] = { soort: soort, van: m, tot: m + l, tekst: tekst }; uit.push(open[soort]);
    }
    (route.stukken || []).forEach(function (s, i) {
      var l = r.m[s.e], sm = r.sm ? r.sm[s.e] / 100 : 0, d = T.rechtdoorDicht(net, route, i, p);
      if (T.isOnzeker(net, s.e)) vak('onzeker', l, MELD_ZIN.onzeker); else open.onzeker = null;
      if (sm && (sm < SMAL_M || sm < p.breedte)) vak('smal', l, 'Smal stuk. De weg is hier ongeveer ' + getal(Math.round(sm * 10) / 10) + ' meter breed.'); else open.smal = null;
      if (!sm && !(r.w && r.w[s.e])) vak('breedte', l, MELD_ZIN.breedte); else open.breedte = null;
      // 678/637: ligt er binnen OM_EEN_M nog een kruising waar je om dezelfde reden niet rechtdoor kunt, dan is het dezelfde omweg: een keer zeggen
      if (d && MELD_ZIN.om[d.reden]) { if (!om || om.tekst !== MELD_ZIN.om[d.reden] || m - om.laatst > OM_EEN_M) uit.push(om = { soort: 'om', van: m, tot: m, tekst: MELD_ZIN.om[d.reden] }); om.laatst = m; }
      m += l;
    });
    ((controle && controle.letOp) || []).forEach(function (x) {
      if (x.soort === 'gewicht') uit.push({ soort: 'gewicht', van: x.van, tot: x.tot, tekst: 'Een brug of weg met een grens van ' + getal(x.waarde) + ' ton. Kijk zelf of je daaronder blijft.' });
      if (x.soort === 'aslast') uit.push({ soort: 'aslast', van: x.van, tot: x.tot, tekst: 'Een grens van ' + getal(x.waarde) + ' ton per as. Kijk zelf of je daaronder blijft.' });
    });
    // twee borden met dezelfde grens vlak na elkaar (een brug bestaat vaak uit meer wegvakken) zijn een melding
    var vorig = {}; uit = uit.sort(function (x, y) { return x.van - y.van; }).filter(function (x) {
      var o = vorig[x.soort]; if (x.soort !== 'om' && o && o.tekst === x.tekst && x.van - o.tot < 200) { o.tot = Math.max(o.tot, x.tot); return false; }
      vorig[x.soort] = x; return true;
    });
    var keuzes = T.keuzeKnopen(net, route, p);
    uit = uit.filter(function (x) { return x.soort !== 'breedte' || x.tot - x.van >= ONBEKEND_MIN_M; });
    uit.forEach(function (x) { x.keuze = x.soort === 'om' || x.soort === 'breedte' ? null : T.laatsteKeuzeVoor(keuzes, x.van); });
    if (uit.length) uit.forEach(function (x) { delete x.laatst; });
    var rij = []; uit.forEach(function (x) { rij.push({ opMeter: x.van }, { opMeter: x.tot }, { opMeter: x.keuze || 0 }); });
    var op = opDeLijn(T, net, route, rij);
    return uit.map(function (x, i) { return Object.assign(x, { van: op[3 * i].opMeter, tot: op[3 * i + 1].opMeter, keuze: x.keuze == null ? null : op[3 * i + 2].opMeter }); }).sort(function (a, b) { return a.van - b.van; });
  }
  // Vanaf welke meter je hem hoort: een halve minuut ervoor, maar altijd voor het laatste kruispunt waar je nog een andere weg kunt nemen.
  function meldVanaf(x, ms) {
    if (x.soort === 'breedte') return x.van;                                  // "van dit stuk": als je er bent
    if (x.soort === 'om') return x.van - Math.max(150, MELD_VOORUIT_S * ms);
    var g = x.van - Math.max(60, MELD_VOORUIT_S * ms);
    return x.keuze == null ? g : Math.min(g, x.keuze - Math.max(50, MELD_KEUZE_S * ms));
  }
  // Welke melding nu: `gehad` = { nummer: 1 } (komt terug, bijgewerkt). Een stuk dat al voorbij is wordt stil afgevinkt.
  function meldNu(punten, voortgang, ms, gehad) {
    var g = Object.assign({}, gehad || {}), nu = null;
    (punten || []).forEach(function (x, i) {
      if (g[i]) return;
      if (voortgang > x.tot + 5) { g[i] = 1; return; }
      if (!nu && voortgang >= meldVanaf(x, ms)) nu = { nr: i, tekst: x.tekst, soort: x.soort };
    });
    return { gehad: g, melding: nu };
  }
  function been(T, net, p, a, b, soort) {
    soort = soort || 'trekker';
    var u = T.plan(net, p, soort, [a.lat, a.lon], [b.lat, b.lon]);
    if (!u || !u.route) return { fout: (u && u.fout) || 'Rekenen lukte niet. Probeer het nog een keer.', alleenMetOnzeker: !!(u && u.alleenMetOnzeker) };
    var r = u.route, lijn = T.routeLijn(r, net).punten.map(function (q) { return { lat: q[1], lon: q[0] }; });
    // 678/558: de planner weigert een BESTEMMING die ver van een weg ligt, maar een vertrek niet: wie midden op het water of
    // buiten Friesland begint, kreeg stil een route vanaf de dichtstbijzijnde kade. Dezelfde grens, nu ook voor het vertrek.
    if (lijn.length && K.afstandM(a, lijn[0]) > VERTREK_MAX_M) return { fout: VERTREK_VER };
    var con = r.controle || T.controleerRoute(net, r, p);
    return { route: r, meters: r.km * 1000, paden: paden(T, net, r), punten: soort === 'trekker' ? meldPunten(T, net, r, p, con) : [], minuten: r.minuten, controle: con, lijn: lijn,
      aanwijzingen: metRotondes(T, net, r, opDeLijn(T, net, r, zonderNr(T.aanwijzingen(r, net, soort))), soort), grenzen: opDeLijn(T, net, r, soort === 'trekker' ? [] : MB.grenzen(T, net, [{ randen: r.stukken }], soort)), wegen: wegen(T, net, r, soort), gemeenten: T.gemeentenOpRoute(net, r) || [] };
  }
  // 678/627: over welke weg je rijdt, langs de lijn: [{ opMeter, straat, alleen }], alleen waar het verandert. `alleen` = auto's mogen er niet, de trekker wel; dat zegt de
  // planner (isAlleenTrekker, uit de gegevens van de overheid). We zeggen nooit dat een weg mag.
  var KORT_M = 25;
  function wegen(T, net, route, soort) {
    var m = 0, uit = [];
    route.stukken.forEach(function (s) {
      var straat = A.naamVan(net, s.e), alleen = soort === 'trekker' && !!T.isAlleenTrekker(net, s), v = uit[uit.length - 1];
      if (!v || v.straat !== straat || v.alleen !== alleen) uit.push({ opMeter: m, straat: straat, alleen: alleen });
      m += net.randen.m[s.e];
    });
    // een paar meter op een kruising is geen stuk: dat zou alleen flitsen op het scherm
    uit.forEach(function (w, i) {
      if (!w.alleen || (i && uit[i - 1].alleen)) return;
      var j = i; while (j < uit.length && uit[j].alleen) j++;
      if ((j < uit.length ? uit[j].opMeter : m) - w.opMeter < KORT_M) for (; i < j; i++) uit[i].alleen = false;
    });
    return opDeLijn(T, net, route, uit);
  }
  function wegNu(lijst, voortgang) { var uit = null; (lijst || []).forEach(function (w) { if (w.opMeter <= voortgang + 5) uit = w; }); return uit; }
  // Hoeveel stukken met alleen landbouwverkeer er op de route liggen, en hoe lang samen. Een andere straatnaam halverwege is hetzelfde stuk.
  function alleenStukken(lijst, eind) {
    var aantal = 0, meter = 0, vorig = false;
    (lijst || []).forEach(function (w, i) { if (w.alleen) { if (!vorig) aantal++; meter += (i + 1 < lijst.length ? lijst[i + 1].opMeter : eind) - w.opMeter; } vorig = w.alleen; });
    return { aantal: aantal, meter: Math.round(meter) };
  }
  // Waar de route vandaan komt, in korte zinnen: alleen wat dit wegennet zelf als bron noemt.
  var BRON_ZIN = [[/Nationaal Wegenbestand/, 'Alle wegen: Nationaal Wegenbestand van Rijkswaterstaat.'], [/Wegkenmerkendatabase/, 'Wie waar mag rijden: Wegkenmerkendatabase van Rijkswaterstaat.'],
    [/Landbouwverkeer/, 'Wegen voor landbouwverkeer: provincie Fryslân.'], [/NDW/, 'Verkeersborden: NDW.'], [/OpenStreetMap/, 'Dorpen en scholen: OpenStreetMap-bijdragers.']];
  function bronnen(net) {
    var l = (net && net.bronnen) || [], uit = BRON_ZIN.filter(function (b) { return l.some(function (x) { return b[0].test(x); }); }).map(function (b) { return b[1]; });
    if (uit.length && datumZin(net)) uit.push(datumZin(net));
    return uit;
  }
  // De rit is klaar: je bent bij het eind (15 meter), of je staat stil vlak ervoor (30 meter, twee keer achter elkaar). n = hoe vaak je er al stond.
  var ER = { BIJ_M: 15, STIL_M: 30, STIL_MS: 1, KEREN: 2 };
  function erBen(n, rest, ms, vanRoute) {
    if (vanRoute || !(rest <= ER.STIL_M)) return { n: 0, er: false };
    var s = typeof ms === 'number' && ms < ER.STIL_MS ? (n || 0) + 1 : 0;
    return { n: s, er: rest <= ER.BIJ_M || s >= ER.KEREN };
  }
  // 678/625: de stukken over een fietspad of brommerpad, als eigen lijnen voor de kaart. Aansluitende stukken zijn een lijn.
  function paden(T, net, route) {
    var uit = [], open = null;
    route.stukken.forEach(function (s) {
      var soort = T.padSoort(net, s.e);
      if (soort === 'rijbaan') { open = null; return; }
      var l = T.lijnVan(net, s.e, s.r).map(function (q) { return { lat: q[1], lon: q[0] }; });
      if (!open) { open = []; uit.push(open); }
      l.forEach(function (q) { open.push(q); });
    });
    return uit;
  }
  // 678/625: welke maten het wegennet kent en dus meetelt. Uit de gegevens zelf, niet uit een vaste zin.
  function matenZin(T, net) {
    var m = T.matenInNet(net);
    return 'Het wegennet kent een grens voor hoogte op ' + m.hoogte + ' stukken weg, voor breedte op ' + m.breedte + ', voor lengte op ' + m.lengte + ' en voor gewicht op ' + m.gewicht + '. Die tellen mee. Van de meeste wegen staat er geen grens in.';
  }
  function datumZin(net) { var d = K.maandTekst(net && net.gemaakt); return d ? 'Het wegennet is van ' + d + '.' : ''; }
  // 678/625: is de weg over onzekere stukken korter? Alleen om te vertellen: die gaat nooit vanzelf aan.
  var ONZEKER_WINST_M = 500;
  function metOnzeker(T, net, p, van, naar, meters) {
    var q = Object.assign({}, p, { metOnzeker: true }), u = T.plan(net, q, 'trekker', [van.lat, van.lon], [naar.lat, naar.lon]);
    if (!u || !u.route) return '';
    var winst = meters - u.route.km * 1000, con = u.route.controle || T.controleerRoute(net, u.route, q), oz = con.onzekerM || 0;
    if (winst < ONZEKER_WINST_M || oz < 1) return '';
    return 'Over onzekere wegen is de heenweg ' + km(winst) + ' korter, met ' + km(Math.max(100, oz)) + ' onzeker stuk. Die zet ik niet vanzelf aan.';
  }
  function km(m) { return (Math.round(m / 100) / 10).toFixed(1).replace('.', ',').replace(',0', '') + ' km'; }
  function tijd(min) {
    var u = Math.floor(min / 60), m = min % 60, mt = m === 1 ? '1 minuut' : m + ' minuten';
    return !u ? mt : u + ' uur' + (m ? ' en ' + mt : '');
  }
  function getal(x) { return String(Math.round(x * 100) / 100).replace('.', ','); }
  // 678/556: een veerboot staat in het wegenbestand als een gewoon wegvak ("Harlingen - West-Terschel", wegklasse 7) en de
  // planner rekent hem als weg. Wij zeggen het erbij: of een trekker mee mag en wanneer de boot vaart, weten we niet.
  function veren(net, randen) {
    var uit = [], r = net.randen, namen = net.namen || [];
    (randen || []).forEach(function (x) {
      var n = r.n ? namen[r.n[x.e]] : '';
      if (n && r.c[x.e] === 7 && /\S - \S/.test(n) && uit.indexOf(n) < 0) uit.push(n);
    });
    return uit;
  }
  // Zoeken naar een plaats of adres: de Locatieserver van PDOK (open, van de overheid), dezelfde vraag als de gewone
  // trekkerroute. Hier staan alleen het adres en het lezen van het antwoord; het netwerk zit in app.js. Alleen de zoekterm
  // gaat erheen: geen plek, geen maten, geen route.
  var ZOEK = 'https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?rows=20&fl=weergavenaam,centroide_ll,provinciecode&fq=provinciecode:PV21&fq=type:(adres%20OR%20weg%20OR%20woonplaats%20OR%20postcode)&q=';
  function zoekUrl(term) { var q = String(term || '').trim().slice(0, 80); return q ? ZOEK + encodeURIComponent(q) : null; }
  // 678/573: alleen plekken in Friesland (code PV21 bij de adressendienst): het wegennet houdt daar op. De vraag beperkt het
  // al; hier zeven we nog een keer op de code en op de plek. Wat het best past bij wat je typte staat bovenaan: een adres met
  // meer van jouw woorden erin gaat voor.
  var FRIES = { code: 'PV21', zuid: 52.75, noord: 53.6, west: 4.75, oost: 6.5 };
  function woorden(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(Boolean); }
  function past(naam, term) {
    var n = woorden(naam);
    return woorden(term).filter(function (w) { return n.indexOf(w) >= 0; }).length;
  }
  function leesZoek(j, term, bij) {
    var docs = (j && j.response && Array.isArray(j.response.docs) && j.response.docs) || [], uit = [];
    docs = docs.filter(function (d) { return d && (!d.provinciecode || d.provinciecode === FRIES.code); })
      .map(function (d, i) { return { d: d, i: i, p: term ? past(d.weergavenaam, term) : 0 }; })
      .sort(function (a, b) { return b.p - a.p || a.i - b.i; }).map(function (x) { return x.d; });
    docs.forEach(function (d) {
      var m = /^POINT\((-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)\)$/.exec(String((d && d.centroide_ll) || '')), naam = String((d && d.weergavenaam) || '').slice(0, 120);
      // "Sneek, Súdwest-Fryslân, Fryslân" is gewoon Sneek; en dezelfde straat staat er per postcode nog een keer in
      naam = naam.replace(/^([^,]+), [^,]+, Fryslân$/, '$1');
      var kaal = /^[^,]*\d/.test(naam) ? naam : naam.replace(/, \d{4}[A-Z]{2} /, ', ');
      if (!m || !naam || (!bij && uit.length >= 5) || uit.some(function (x) { return x.naam === kaal; })) return;
      if (Number(m[2]) < FRIES.zuid || Number(m[2]) > FRIES.noord || Number(m[1]) < FRIES.west || Number(m[1]) > FRIES.oost) return;
      uit.push({ naam: kaal, lat: Number(m[2]), lon: Number(m[1]) });
    });
    if (!bij) return uit;
    // 678/627: in de buurt eerst. Wat je typte telt het zwaarst (de meeste woorden, en dan de naam zonder iets erbij: "Voorstraat" gaat voor "Voorstraat 1");
    // is dat gelijk, dan het dichtstbij. Herkennen we geen woord, dan blijft de volgorde van de adressendienst.
    var tw = woorden(term);
    uit.forEach(function (x, i) { x.i = i; x.ver = K.afstandM(bij, x); x.p = past(x.naam, term); x.extra = woorden(x.naam.split(',')[0]).filter(function (w) { return tw.indexOf(w) < 0; }).length; });
    return uit.sort(function (a, b) { return b.p - a.p || (a.p ? a.extra - b.extra || a.ver - b.ver : 0) || a.i - b.i; }).slice(0, 5)
      .map(function (x) { return { naam: x.naam, lat: x.lat, lon: x.lon, ver: x.ver }; });
  }
  // ---- 678/632: HET ROOSTER VAN DE PLANNER. De planner zoekt het wegvak bij een plek in vakjes ("welke wegvakken komen door dit vakje") en maakt die lijst een
  // keer per wegennet, over heel Friesland. Dat duurde op een trage Chromebook twee seconden. Wij leggen hem dezelfde lijst alvast klaar, uit getallen in plaats van
  // teksten: dezelfde vakjes, dezelfde wegvakken, dezelfde volgorde (check_lr_nieuw_snel vergelijkt ze). Hij wordt pas gemaakt als de planner erom vraagt.
  var VAKJE = { LAT: 0.002, LON: 0.003 };
  function metRooster(net) {
    if (!net || !net.randen || typeof Proxy !== 'function' || Object.getOwnPropertyDescriptor(net, '_rooster')) return net;
    Object.defineProperty(net, '_rooster', { enumerable: false, configurable: true, get: function () {
      var v = rooster(net); Object.defineProperty(net, '_rooster', { value: v, enumerable: false, configurable: true }); return v;
    } });
    return net;
  }
  function rooster(net) {
    var r = net.randen, ra = r.a, rb = r.b, rg = r.g, kx = net.knopen.x, ky = net.knopen.y, n = ra.length, X0 = new Int32Array(n), X1 = new Int32Array(n), Y0 = new Int32Array(n), Y1 = new Int32Array(n), klaar = {}, e, i;
    for (e = 0; e < n; e++) {   // de rand om elk wegvak, in honderdduizendsten van een graad
      var x = kx[ra[e]], y = ky[ra[e]], x0 = x, x1 = x, y0 = y, y1 = y, g = rg[e], l = g.length, bx = kx[rb[e]], by = ky[rb[e]];
      for (i = 0; i < l; i += 2) { x += g[i]; y += g[i + 1]; if (x < x0) x0 = x; else if (x > x1) x1 = x; if (y < y0) y0 = y; else if (y > y1) y1 = y; }
      if (bx < x0) x0 = bx; else if (bx > x1) x1 = bx;
      if (by < y0) y0 = by; else if (by > y1) y1 = by;
      X0[e] = x0; X1[e] = x1; Y0[e] = y0; Y1[e] = y1;
    }
    function hok(v, maat) { return Math.floor(v / 1e5 / maat); }   // dezelfde som als de planner
    var kolommen = {};
    function kolom(a) {   // alle wegvakken in een strook van zuid naar noord
      var w = a * VAKJE.LON * 1e5 - 2, o = (a + 1) * VAKJE.LON * 1e5 + 2, uit = [];
      for (var e = 0; e < n; e++) if (X1[e] >= w && X0[e] <= o && hok(X0[e], VAKJE.LON) <= a && hok(X1[e], VAKJE.LON) >= a) uit.push(e);   // eerst ruim, dan met de som van de planner
      return uit;
    }
    return new Proxy(klaar, { get: function (_, naam) {   // een vakje zoeken we pas als de planner het vraagt, en daarna onthouden we het
      if (typeof naam !== 'string' || Object.prototype.hasOwnProperty.call(klaar, naam)) return klaar[naam];
      var m = /^(-?\d+):(-?\d+)$/.exec(naam); if (!m) return undefined;
      var b = Number(m[2]), uit = (kolommen[m[1]] = kolommen[m[1]] || kolom(Number(m[1]))).filter(function (e) { return hok(Y0[e], VAKJE.LAT) <= b && hok(Y1[e], VAKJE.LAT) >= b; });
      return (klaar[naam] = uit.length ? uit : undefined);
    } });
  }
  // invoer: { van: {lat,lon}, naar: {lat,lon}, terug: true/false, keuze: { breedte, hoogte, lengte, gewicht, kenteken, onzeker } }
  function reis(T, net, invoer) {
    var sc = invoer && invoer.keuze && scooter(invoer.keuze.soort), soort = sc ? sc.id : 'trekker';
    if (!T || !net) return weiger(sc ? 'Het wegennet is er nu niet.' : 'Het wegennet voor de trekker is er nu niet.');
    if (!invoer || !invoer.van || !invoer.naar) return weiger('Kies eerst waar je begint en waar je heen wilt.');
    if (K.afstandM(invoer.van, invoer.naar) < 50) return weiger('Begin en eind zijn dezelfde plaats. Kies een andere plaats.');
    metRooster(net);
    var p = profiel(invoer.keuze), benen = [been(T, net, p, invoer.van, invoer.naar, soort)];
    if (benen[0].fout) return weiger(benen[0].fout, { alleenMetOnzeker: benen[0].alleenMetOnzeker });
    if (invoer.terug) {
      benen.push(been(T, net, p, invoer.naar, invoer.terugNaar || invoer.van, soort));   // 678/559: na een nieuwe route onderweg blijft het eind het oude begin
      if (benen[1].fout) return weiger('Heen kan ik rekenen, maar terug niet: ' + benen[1].fout, { alleenMetOnzeker: benen[1].alleenMetOnzeker });
    }
    var lijn = [], stukken = [], padLijnen = [], randen = [], aanw = [], grens = [], letOp = [], gemeenten = [], punten = [], straten = [], meters = 0, minuten = 0, onzekerM = 0, onbekendM = 0, heenPunten = 0;
    benen.forEach(function (b, nr) {
      var begin = lijn.length ? K.cumulatief(lijn).pop() : 0;   // waar dit stuk op de hele lijn begint
      b.lijn.forEach(function (q) { if (!lijn.length || K.afstandM(lijn[lijn.length - 1], q) > 1) lijn.push(q); });
      if (!nr) heenPunten = lijn.length;
      stukken.push({ weg: true, lijn: b.lijn });
      b.paden.forEach(function (l) { padLijnen.push(l); });
      b.aanwijzingen.forEach(function (a) { aanw.push(Object.assign({}, a, { opMeter: Math.round(a.opMeter + begin) })); });
      b.grenzen.forEach(function (g) { grens.push({ opMeter: Math.round(g.opMeter + begin), kmu: g.kmu, zeker: g.zeker }); });
      b.wegen.forEach(function (w) { straten.push({ opMeter: Math.round(w.opMeter + begin), straat: w.straat, alleen: w.alleen }); });
      b.punten.forEach(function (x) { punten.push(Object.assign({}, x, { van: Math.round(x.van + begin), tot: Math.round(x.tot + begin), keuze: x.keuze == null ? null : Math.round(x.keuze + begin) })); });
      b.controle.letOp.forEach(function (x) { letOp.push(x); });
      b.gemeenten.forEach(function (g) { if (gemeenten.indexOf(g) < 0) gemeenten.push(g); });
      b.route.stukken.forEach(function (s) { randen.push({ e: s.e, r: s.r }); });
      onzekerM += b.controle.onzekerM || 0; onbekendM += b.controle.breedteOnbekendM || 0;
      meters += b.meters; minuten += b.minuten;
    });
    var min = Math.ceil(minuten - 1e-9);
    if (sc) {
      var padM = randen.reduce(function (n, x) { return n + (T.padSoort(net, x.e) !== 'rijbaan' ? net.randen.m[x.e] : 0); }, 0);
      var bootS = veren(net, randen), meldS = [PROEF_ZIN, 'Ik reken met de verkeersregels van de overheid per weg. Weet ik van een fietspad de regel niet, dan stuur ik je er niet over.'];
      if (sc.id === 'lev') meldS.splice(1, 0, 'Alleen een e-step die de RDW heeft goedgekeurd mag de weg op.');
      if (bootS.length) meldS.splice(1, 0, 'Let op: deze route gaat met een veerboot over het water (' + bootS.join(', ') + '). Of je scooter mee mag en wanneer de boot vaart, weet ik niet. De reistijd klopt daar niet.');
      if (padM >= 100) meldS.push('Ongeveer ' + km(padM) + ' gaat over een fietspad of brommerpad.', 'Op de kaart is dat een onderbroken lijn.');
      if (datumZin(net)) meldS.push(datumZin(net));
      var top = T.SCOOTER[sc.id].kmu;
      return klaar(invoer, { zeker: null, onzekerM: 0, kmu: top, soort: sc.id, padM: Math.round(padM), grenzen: grens, meldingen: meldS, veren: bootS,
        uitleg: km(meters) + ', ongeveer ' + tijd(min) + (invoer.terug ? ' (heen en terug).' : '.') + ' Voor ' + sc.de + ', hoogstens ' + top + ' km per uur.' });
    }
    function klaar(inv, extra) {
      var c = K.cumulatief(lijn), pt = function (q) { return q ? { lat: q.lat, lon: q.lon } : null; };
      return Object.assign({ geweigerd: false, meters: Math.round(meters), minuten: min, gemeenten: gemeenten, lijn: lijn, cum: c, stukken: stukken, paden: padLijnen, randen: randen, aanwijzingen: aanw, wegen: straten, punten: punten, terug: !!inv.terug,
        heenM: heenPunten ? c[heenPunten - 1] : 0,   // 678/559: waar de heenweg ophoudt, en hieronder waar de reis heen ging en met welke keuze
        invoer: { van: pt(inv.van), naar: pt(inv.naar), terug: !!inv.terug, terugNaar: pt(inv.terugNaar), later: !!inv.later, keuze: Object.assign({}, inv.keuze || {}) } }, extra);
    }
    var zeker = T.zekerProcent(net, randen), boot = veren(net, randen);
    // 678/632: twee zinnen vragen elk een hele route extra (hoeveel korter met de auto, en over onzekere wegen). Met `later` staat de route er eerst zonder die twee;
    // `vulAan` geeft daarna precies de lijst die je anders meteen had gekregen.
    function zinnen(alles) {
      var meld = [PROEF_ZIN, 'Van ' + zeker + ' procent van deze route ken ik de regels. Dat is geen belofte: een bord gaat altijd voor.'];
      var lb = alleenStukken(straten, lijn.length ? K.cumulatief(lijn).pop() : 0);
      var ver = km(Math.max(100, lb.meter));
      if (lb.aantal) meld.push(lb.aantal === 1 ? 'Er is 1 stuk alleen voor landbouwverkeer, ' + ver + '. Kijk ook daar naar de borden.' : 'Er zijn ' + lb.aantal + ' stukken alleen voor landbouwverkeer, samen ' + ver + '. Kijk ook daar naar de borden.');
      // 678/584: hoeveel verder dan de auto, alleen voor de heenweg. Rekent de planner geen autoroute, dan zeggen we niets.
      var auto = !alles ? null : T.plan(net, {}, 'auto', [invoer.van.lat, invoer.van.lon], [invoer.naar.lat, invoer.naar.lon]), extraM = auto && auto.route ? T.vergelijking(net, benen[0].route, auto.route).extraKm * 1000 : 0;
      if (extraM >= 500) meld.push('Met de auto is het ' + km(extraM) + ' korter' + (invoer.terug ? ', alleen heen gerekend.' : '.'));
      if (p.breedte > T.MATEN.breedte && p.ontheffing) meld.push(gemeenten.length ? 'Deze route gaat door: ' + gemeenten.join(', ') + '. Kijk of je ontheffing daar overal geldt.' : 'Kijk zelf of je ontheffing op de hele route geldt.');
      if (boot.length) meld.splice(1, 0, 'Let op: deze route gaat met een veerboot over het water (' + boot.join(', ') + '). Of een trekker mee mag en wanneer de boot vaart, weet ik niet. De reistijd klopt daar niet.');
      if (onzekerM > 0) meld.push('Er liggen onzekere stukken op, samen ' + km(onzekerM) + '. Let daar extra op de borden.');
      else if (!p.metOnzeker) meld.push('Onzekere wegen heb ik vermeden.');
      [['gewicht', 'het gewicht', ' ton'], ['aslast', 'de aslast', ' ton per as']].forEach(function (s) {
        var l = letOp.filter(function (x) { return x.soort === s[0]; });
        if (l.length) meld.push('Onderweg staat ' + l.length + ' keer een grens voor ' + s[1] + '. De laagste is ' + getal(Math.min.apply(null, l.map(function (x) { return x.waarde; }))) + s[2] + '. Kijk zelf of je daaronder blijft.');
      });
      var smal = letOp.filter(function (x) { return x.soort === 'smal'; });
      if (smal.length) meld.push(smal.length + (smal.length === 1 ? ' stuk weg is' : ' stukken weg zijn') + ' smaller dan je trekker. Het smalste is ' + getal(Math.min.apply(null, smal.map(function (x) { return x.waarde; }))) + ' meter.');
      if (onbekendM > 100) meld.push('Van ' + km(onbekendM) + ' weet ik de breedte van de weg niet.');
      meld.push(matenZin(T, net));
      if (datumZin(net)) meld.push(datumZin(net));
      var oz = p.metOnzeker || !alles ? '' : metOnzeker(T, net, p, invoer.van, invoer.naar, benen[0].meters); if (oz) meld.push(oz);
      T.controleerProfiel(p).forEach(function (z) { meld.push(z); });
      return meld;
    }
    return klaar(invoer, { vulAan: invoer.later ? function () { return zinnen(true); } : null, zeker: zeker, onzekerM: Math.round(onzekerM), kmu: p.snelheid, soort: 'trekker', meldingen: zinnen(!invoer.later), veren: boot,
      uitleg: km(meters) + ', ongeveer ' + tijd(min) + (invoer.terug ? ' (heen en terug).' : '.') + ' Gerekend met ' + p.snelheid + ' km per uur.' });
  }
  // ---- 678/559: VAN DE ROUTE AF. Dezelfde regel als de gewone trekkerroute: twee keer achter elkaar van de route af met een
  // goede plek (hoogstens 30 meter onzeker), en hoogstens eens per tien seconden. Lukte het niet, dan pas na een halve minuut
  // weer. Een vage plek telt niet en begint het tellen opnieuw. Hier zit geen klok: `nu` komt van de app.
  var OPNIEUW = { KEREN: 2, NAUWKEURIG_M: 30, WACHT_MS: 10000, WACHT_NA_MIS_MS: 30000, BIJ_DOEL_M: 50, ZELFDE_M: 15 };
  var OPNIEUW_ZIN = 'Je bent van de route af. Ik reken opnieuw.', BIJ_DOEL_ZIN = 'Je bent vlak bij je bestemming.', HIER_VER = 'Je bent te ver van een weg in dit wegennet.';
  // stand = { af, laatst, mis }: de app bewaart hem. Geeft { stand, opnieuw }.
  // 678/741: `maxM` = hoe onzeker de plek mag zijn (in een rijdende auto is 30 meter te streng)
  function afTel(stand, vanRoute, nauwkeurig, nu, maxM) {
    var s = { af: (stand && stand.af) || 0, laatst: stand && typeof stand.laatst === 'number' ? stand.laatst : null, mis: !!(stand && stand.mis) };
    if (!vanRoute) { s.af = 0; s.mis = false; return { stand: s, opnieuw: false }; }
    if (!(typeof nauwkeurig === 'number' && nauwkeurig >= 0 && nauwkeurig <= (maxM || OPNIEUW.NAUWKEURIG_M))) { s.af = 0; return { stand: s, opnieuw: false }; }
    s.af++;
    var wacht = s.mis ? OPNIEUW.WACHT_NA_MIS_MS : OPNIEUW.WACHT_MS;
    return { stand: s, opnieuw: s.af >= OPNIEUW.KEREN && (s.laatst === null || nu - s.laatst >= wacht) };
  }
  function naPoging(stand, nu, gelukt) { return { af: 0, laatst: nu, mis: !gelukt }; }
  // Een nieuwe reis vanaf waar je nu bent, naar hetzelfde eind, met dezelfde maten en dezelfde keuze voor onzekere wegen.
  // Bij heen en terug: op de heenweg eerst naar je bestemming en dan terug naar het oude begin; op de terugweg alleen terug.
  // Alle regels komen weer van de planner (via reis); hier staat geen eigen regel. `zelfde` = de planner geeft de weg die je
  // al had (je bent nog niet bij de lijn): dan hoeft de app niets te veranderen en niets te zeggen.
  function opnieuw(T, net, oud, plek, voortgang) {
    var i = oud && oud.invoer;
    if (!i || !i.naar || !plek) return weiger('Rekenen lukte niet. Probeer het nog een keer.');
    var eind = i.terugNaar || i.van, terugweg = !!i.terug && ((voortgang || 0) >= oud.heenM - 30 || K.afstandM(plek, i.naar) < OPNIEUW.BIJ_DOEL_M);
    var doel = terugweg ? eind : i.naar;
    if (K.afstandM(plek, doel) < OPNIEUW.BIJ_DOEL_M) return weiger(BIJ_DOEL_ZIN);   // er komt geen stuk meer achteraan
    var hier = { lat: plek.lat, lon: plek.lon };
    var u = terugweg ? reis(T, net, { van: hier, naar: eind, terug: false, later: i.later, keuze: i.keuze })
      : reis(T, net, { van: hier, naar: i.naar, terug: !!i.terug, terugNaar: eind, later: i.later, keuze: i.keuze });
    if (u.geweigerd) { if (u.uitleg === VERTREK_VER) u.uitleg = HIER_VER; return u; }
    u.terugweg = terugweg;
    u.zelfde = Math.abs(u.meters - oud.meters) <= OPNIEUW.ZELFDE_M && K.afstandM(u.lijn[0], oud.lijn[0]) <= OPNIEUW.ZELFDE_M;
    u.uitleg = 'Nieuwe route vanaf waar je nu bent: nog ' + km(u.meters) + ', ongeveer ' + tijd(u.minuten) + '.';
    return u;
  }
  // 678/629: hetzelfde, maar vanaf je EIGEN plek op de weg en liever vooruit dan omkeren. `M` = LRMaat (die hangt een plek aan een weg). Geeft
  // { u, net, keer }: de wegvaknummers van `u` horen bij DIT net. Lukt het ophangen niet, dan de oude weg (vanaf het volgende kruispunt).
  function vanHier(T, M, net, oud, plek, voortgang, koers) {
    var i = oud && oud.invoer, soort = i && i.keuze && scooter(i.keuze.soort) ? i.keuze.soort : 'trekker', p = i && profiel(i.keuze);
    var h = i && plek ? M.netVanHier(T, net, p, soort, plek) : null, a = h && h.meter <= HANG_MAX_M ? opnieuw(T, h.net, oud, h.plek, voortgang) : null;
    if (!a || a.geweigerd) return { u: opnieuw(T, net, oud, plek, voortgang), net: net, keer: false };
    if (typeof koers !== 'number' || !M.tegen(a.lijn, koers)) return { u: a, net: h.net, keer: false };
    var dicht = M.achterJouOp(T, h.net, p, soort, h.plek, koers), b = dicht.length ? opnieuw(T, M.metDicht(h.net, dicht), oud, h.plek, voortgang) : null;
    if (b && !b.geweigerd && !M.tegen(b.lijn, koers) && b.meters <= a.meters + M.KEER_LIEVER_M[soort === 'trekker' ? 'trekker' : 'fietsen']) return { u: b, net: h.net, keer: false };
    return { u: a, net: h.net, keer: true };
  }
  var HANG_MAX_M = 60;   // verder van een weg waar je mag komen: dan sta je er niet op
  // ---- 678/603: HIER KAN IK NIET DOOR. De chauffeur zegt het zelf; dat wegvak gaat uit een KOPIE van het wegennet (nooit iets erbij), voor zo lang
  // als de gewone trekkerroute dat ook doet (dicht: drie dagen; niet mogen of niet passen: negentig dagen). Alleen op dit toestel.
  var WEG_WAT = { mag: { trekker: 'trekker-verboden', scooter: 'scooter-verboden' }, dicht: { trekker: 'weg-dicht', scooter: 'weg-dicht' }, smal: { trekker: 'te-smal' } }, VOOR_STAAN_M = 15, WEG_MAX = 200;
  function wegMelding(T, wat, soort, id, nu) { var m = WEG_WAT[wat]; m = m && m[scooter(soort) ? 'scooter' : 'trekker']; return m ? T.eigenWaarschuwing(m, id, nu) : null; }
  // wat er bewaard staat, nagekeken: alleen een nummer en een einddatum die nog komt
  function schoonWegen(l, nu) {
    return (Array.isArray(l) ? l : []).filter(function (x) { return x && /^\d{1,15}$/.test(String(x.wvk)) && x.tot > nu && x.tot <= nu + 91 * 86400000; })
      .map(function (x) { return { wvk: String(x.wvk), tot: x.tot }; }).slice(-WEG_MAX);
  }
  function zonderWegen(net, lijst) {
    var weg = {}, r = net.randen, n = r.a.length, houd = [], uit = {}, i;
    (lijst || []).forEach(function (x) { weg[x.wvk] = 1; });
    for (i = 0; i < n; i++) if (!weg[r.id[i]]) houd.push(i);
    if (houd.length === n) return net;
    Object.keys(r).forEach(function (k) { uit[k] = r[k] && r[k].length === n ? houd.map(function (j) { return r[k][j]; }) : r[k]; });
    return Object.assign({}, net, { randen: uit });
  }
  // Het wegvak waar je op staat, of het volgende als je er vlak voor staat. `begin` = waar het op je route begint.
  function wegBij(T, net, u, voortgang) {
    var m = u.voorM || 0, laatste = null, uit = null;
    u.randen.some(function (x) {
      var l = T.lijnVan(net, x.e, x.r).map(function (q) { return { lat: q[1], lon: q[0] }; }), d = K.cumulatief(l).pop();
      laatste = { e: x.e, id: net.randen.id[x.e], begin: l[0], van: m, vorig: laatste && laatste.id }; m += d;
      if (m > voortgang + VOOR_STAAN_M) { uit = laatste; return true; }
      return false;
    });
    return uit || laatste;
  }
  // Een andere weg vanaf het begin van dat wegvak. `keer` = je moet eerst omdraaien.
  function andersom(T, net, oud, bij, hier, voortgang) {
    var n = opnieuw(T, zonderWegen(net, [{ wvk: bij.id }]), oud, bij.begin, voortgang);
    if (n.geweigerd) return n;
    n.net = zonderWegen(net, [{ wvk: bij.id }]);
    n.keer = K.afstandM(hier, bij.begin) > 40 || (n.randen.length > 0 && n.net.randen.id[n.randen[0].e] === bij.vorig);
    // Sta je al een eind op het dichte stuk, dan hoort de weg terug naar het begin ervan bij de route. Anders ben je "van de route af" terwijl je
    // doet wat er gezegd is, en rekent de app opnieuw vanaf de verkeerde kant van de afsluiting.
    var d = voortgang - bij.van, L = oud.cum;
    if (d > 5) {
      var weg = [{ lat: hier.lat, lon: hier.lon }];
      for (var i = L.length - 1; i >= 0; i--) if (L[i] < voortgang - 1 && L[i] > bij.van + 1) weg.push(oud.lijn[i]);
      weg.push(n.lijn[0]);
      var v = K.cumulatief(weg).pop(), op = function (x) { return x == null ? x : x + Math.round(v); };
      n.lijn = weg.slice(0, -1).concat(n.lijn); n.cum = K.cumulatief(n.lijn); n.voorM = v; n.heenM = n.heenM ? n.heenM + v : 0; n.meters += Math.round(v);
      n.stukken = [{ weg: true, lijn: weg }].concat(n.stukken);
      n.aanwijzingen = n.aanwijzingen.map(function (a) { return Object.assign({}, a, { opMeter: op(a.opMeter) }); });
      if (n.grenzen) n.grenzen = n.grenzen.map(function (g) { return { opMeter: op(g.opMeter), kmu: g.kmu, zeker: g.zeker }; });
      n.wegen = [{ opMeter: 0, straat: '', alleen: false }].concat(n.wegen.map(function (w) { return Object.assign({}, w, { opMeter: op(w.opMeter) }); }));
      n.punten = n.punten.map(function (x) { return Object.assign({}, x, { van: op(x.van), tot: op(x.tot), keuze: op(x.keuze) }); });
    }
    return n;
  }
  // De eerstvolgende aanwijzing na `voortgang` meter langs de lijn: { aanwijzing, meter (afstand ernaartoe), nr } of null.
  function volgende(aanwijzingen, voortgang) {
    for (var i = 0; i < aanwijzingen.length; i++) {
      if (aanwijzingen[i].opMeter + (aanwijzingen[i].kringM || 0) >= voortgang - 5) return { aanwijzing: aanwijzingen[i], meter: Math.max(0, aanwijzingen[i].opMeter - voortgang), nr: i };
    }
    return null;
  }

  var U = { metRooster: metRooster, vanHier: vanHier, wegen: wegen, wegNu: wegNu, alleenStukken: alleenStukken, bronnen: bronnen, erBen: erBen, wegMelding: wegMelding, schoonWegen: schoonWegen, zonderWegen: zonderWegen, wegBij: wegBij, andersom: andersom, meldNu: meldNu, meldVanaf: meldVanaf, COMBIS: COMBIS, COMBI_VELDEN: COMBI_VELDEN, AANHANGERS: AANHANGERS, combi: combi, combiMaten: combiMaten, schoonTrekker: schoonTrekker, SCOOTERS: SCOOTERS, scooter: scooter, wisselZin: wisselZin, reis: reis, matenZin: matenZin, datumZin: datumZin, profiel: profiel, volgende: volgende, afTel: afTel, naPoging: naPoging, opnieuw: opnieuw, OPNIEUW: OPNIEUW, OPNIEUW_ZIN: OPNIEUW_ZIN, BIJ_DOEL_ZIN: BIJ_DOEL_ZIN, HIER_VER: HIER_VER, veren: veren, zoekUrl: zoekUrl, zin: zin, opDeLijn: opDeLijn, leesZoek: leesZoek, PROEF_ZIN: PROEF_ZIN, VERTREK_MAX_M: VERTREK_MAX_M, VERTREK_VER: VERTREK_VER, KEUZES: KEUZES, STANDAARD: STANDAARD, ZEG_OP_M: 200, NU_OP_M: 40 };
  U.meldPunten = meldPunten;
  if (typeof module === 'object' && module.exports) module.exports = U; else wortel.LRTrekker = U;
})(this);
