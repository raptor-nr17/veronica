// Luisterroute (proef): de trekker-ingang. Rekent alleen: geen scherm, geen netwerk, geen opslag, geen toeval, geen klok.
// ALLE regels over waar een trekker mag rijden komen van de trekkerplanner (T, dezelfde als de gewone trekkerroute): hier
// staat geen eigen regel. Geen verhalen, geen plekken, geen reclame. We beloven nergens dat een route goed is: de borden gaan voor.
(function (wortel) {
  'use strict';
  var K = typeof module === 'object' && module.exports ? require('./kern.js') : wortel.LRKern;
  var PROEF_ZIN = 'Proefversie. Let zelf op de borden. Borden gaan altijd voor.';
  var VERTREK_MAX_M = 1500, VERTREK_VER = 'Je vertrek ligt te ver van een weg in dit wegennet.';   // dezelfde grens als de planner voor de bestemming
  // De keuzes op het scherm. Breder dan 3,00 meter vraagt een ontheffing: dat kan de gewone trekkerroute, de proef niet.
  var KEUZES = {
    breedte: [2, 2.25, 2.55, 2.75, 3],
    hoogte: [2.5, 3, 3.5, 4],
    lengte: [6, 9, 12, 15, 18.75],
    gewicht: [0, 5, 10, 20, 30, 40, 50]      // 0 = weet ik niet
  };
  // Zonder keuze: de grootste maten die zonder ontheffing mogen. Dat is de voorzichtige kant.
  var STANDAARD = { breedte: 3, hoogte: 4, lengte: 12, gewicht: 0, kenteken: false, onzeker: false };

  function profiel(k) {
    k = Object.assign({}, STANDAARD, k || {});
    return { breedte: Number(k.breedte), hoogte: Number(k.hoogte), lengte: Number(k.lengte), gewicht: Number(k.gewicht) || 0,
      snelheid: k.kenteken ? 40 : 25, kenteken: k.kenteken ? 'ja' : 'nee', ontheffing: false, metOnzeker: !!k.onzeker };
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
  // De zin voor de stem. De planner zet een lidwoord voor de straat ("de De Munnik op"); welk lidwoord goed is weten we niet.
  function zin(T, a, meter) { return T.zin(a, meter).replace(/, de ([^.]+?) op\./, ', $1.'); }
  function been(T, net, p, a, b) {
    var u = T.plan(net, p, 'trekker', [a.lat, a.lon], [b.lat, b.lon]);
    if (!u || !u.route) return { fout: (u && u.fout) || 'Rekenen lukte niet. Probeer het nog een keer.', alleenMetOnzeker: !!(u && u.alleenMetOnzeker) };
    var r = u.route, lijn = T.routeLijn(r, net).punten.map(function (q) { return { lat: q[1], lon: q[0] }; });
    // 678/558: de planner weigert een BESTEMMING die ver van een weg ligt, maar een vertrek niet: wie midden op het water of
    // buiten Friesland begint, kreeg stil een route vanaf de dichtstbijzijnde kade. Dezelfde grens, nu ook voor het vertrek.
    if (lijn.length && K.afstandM(a, lijn[0]) > VERTREK_MAX_M) return { fout: VERTREK_VER };
    return { route: r, meters: r.km * 1000, minuten: r.minuten, controle: r.controle || T.controleerRoute(net, r, p), lijn: lijn,
      aanwijzingen: opDeLijn(T, net, r, T.aanwijzingen(r, net, 'trekker')), gemeenten: T.gemeentenOpRoute(net, r) || [] };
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
  function leesZoek(j, term) {
    var docs = (j && j.response && Array.isArray(j.response.docs) && j.response.docs) || [], uit = [];
    docs = docs.filter(function (d) { return d && (!d.provinciecode || d.provinciecode === FRIES.code); })
      .map(function (d, i) { return { d: d, i: i, p: term ? past(d.weergavenaam, term) : 0 }; })
      .sort(function (a, b) { return b.p - a.p || a.i - b.i; }).map(function (x) { return x.d; });
    docs.forEach(function (d) {
      var m = /^POINT\((-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)\)$/.exec(String((d && d.centroide_ll) || '')), naam = String((d && d.weergavenaam) || '').slice(0, 120);
      // "Sneek, Súdwest-Fryslân, Fryslân" is gewoon Sneek; en dezelfde straat staat er per postcode nog een keer in
      naam = naam.replace(/^([^,]+), [^,]+, Fryslân$/, '$1');
      var kaal = /^[^,]*\d/.test(naam) ? naam : naam.replace(/, \d{4}[A-Z]{2} /, ', ');
      if (!m || !naam || uit.length >= 5 || uit.some(function (x) { return x.naam === kaal; })) return;
      if (Number(m[2]) < FRIES.zuid || Number(m[2]) > FRIES.noord || Number(m[1]) < FRIES.west || Number(m[1]) > FRIES.oost) return;
      uit.push({ naam: kaal, lat: Number(m[2]), lon: Number(m[1]) });
    });
    return uit;
  }
  // invoer: { van: {lat,lon}, naar: {lat,lon}, terug: true/false, keuze: { breedte, hoogte, lengte, gewicht, kenteken, onzeker } }
  function reis(T, net, invoer) {
    if (!T || !net) return weiger('Het wegennet voor de trekker is er nu niet.');
    if (!invoer || !invoer.van || !invoer.naar) return weiger('Kies eerst waar je begint en waar je heen wilt.');
    if (K.afstandM(invoer.van, invoer.naar) < 50) return weiger('Begin en eind zijn dezelfde plaats. Kies een andere plaats.');
    var p = profiel(invoer.keuze), benen = [been(T, net, p, invoer.van, invoer.naar)];
    if (benen[0].fout) return weiger(benen[0].fout, { alleenMetOnzeker: benen[0].alleenMetOnzeker });
    if (invoer.terug) {
      benen.push(been(T, net, p, invoer.naar, invoer.terugNaar || invoer.van));   // 678/559: na een nieuwe route onderweg blijft het eind het oude begin
      if (benen[1].fout) return weiger('Heen kan ik rekenen, maar terug niet: ' + benen[1].fout, { alleenMetOnzeker: benen[1].alleenMetOnzeker });
    }
    var lijn = [], stukken = [], randen = [], aanw = [], letOp = [], gemeenten = [], meters = 0, minuten = 0, onzekerM = 0, onbekendM = 0, heenPunten = 0;
    benen.forEach(function (b, nr) {
      var begin = lijn.length ? K.cumulatief(lijn).pop() : 0;   // waar dit stuk op de hele lijn begint
      b.lijn.forEach(function (q) { if (!lijn.length || K.afstandM(lijn[lijn.length - 1], q) > 1) lijn.push(q); });
      if (!nr) heenPunten = lijn.length;
      stukken.push({ weg: true, lijn: b.lijn });
      b.aanwijzingen.forEach(function (a) { aanw.push(Object.assign({}, a, { opMeter: Math.round(a.opMeter + begin) })); });
      b.controle.letOp.forEach(function (x) { letOp.push(x); });
      b.gemeenten.forEach(function (g) { if (gemeenten.indexOf(g) < 0) gemeenten.push(g); });
      b.route.stukken.forEach(function (s) { randen.push({ e: s.e, r: s.r }); });
      onzekerM += b.controle.onzekerM || 0; onbekendM += b.controle.breedteOnbekendM || 0;
      meters += b.meters; minuten += b.minuten;
    });
    var zeker = T.zekerProcent(net, randen), min = Math.ceil(minuten - 1e-9);
    var meld = [PROEF_ZIN, 'Van deze route is ' + zeker + ' procent zeker: daar is de regel bekend.'];
    var boot = veren(net, randen);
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
    meld.push('Met de lengte rekent de planner niet.');
    T.controleerProfiel(p).forEach(function (z) { meld.push(z); });
    var cum = K.cumulatief(lijn), punt = function (q) { return q ? { lat: q.lat, lon: q.lon } : null; };
    return { geweigerd: false, meters: Math.round(meters), minuten: min, zeker: zeker, onzekerM: Math.round(onzekerM), kmu: p.snelheid,
      uitleg: km(meters) + ', ongeveer ' + tijd(min) + (invoer.terug ? ' (heen en terug).' : '.') + ' Gerekend met ' + p.snelheid + ' km per uur.',
      meldingen: meld, veren: boot, gemeenten: gemeenten, lijn: lijn, cum: cum, stukken: stukken, randen: randen, aanwijzingen: aanw, terug: !!invoer.terug,
      // 678/559: wat een nieuwe route onderweg nodig heeft: waar de reis heen ging, met welke maten, en waar de heenweg ophoudt
      heenM: heenPunten ? cum[heenPunten - 1] : 0,
      invoer: { van: punt(invoer.van), naar: punt(invoer.naar), terug: !!invoer.terug, terugNaar: punt(invoer.terugNaar), keuze: Object.assign({}, invoer.keuze || {}) } };
  }
  // ---- 678/559: VAN DE ROUTE AF. Dezelfde regel als de gewone trekkerroute: twee keer achter elkaar van de route af met een
  // goede plek (hoogstens 30 meter onzeker), en hoogstens eens per tien seconden. Lukte het niet, dan pas na een halve minuut
  // weer. Een vage plek telt niet en begint het tellen opnieuw. Hier zit geen klok: `nu` komt van de app.
  var OPNIEUW = { KEREN: 2, NAUWKEURIG_M: 30, WACHT_MS: 10000, WACHT_NA_MIS_MS: 30000, BIJ_DOEL_M: 50, ZELFDE_M: 15 };
  var OPNIEUW_ZIN = 'Je bent van de route af. Ik reken opnieuw.', BIJ_DOEL_ZIN = 'Je bent vlak bij je bestemming.', HIER_VER = 'Je bent te ver van een weg in dit wegennet.';
  // stand = { af, laatst, mis }: de app bewaart hem. Geeft { stand, opnieuw }.
  function afTel(stand, vanRoute, nauwkeurig, nu) {
    var s = { af: (stand && stand.af) || 0, laatst: stand && typeof stand.laatst === 'number' ? stand.laatst : null, mis: !!(stand && stand.mis) };
    if (!vanRoute) { s.af = 0; s.mis = false; return { stand: s, opnieuw: false }; }
    if (!(typeof nauwkeurig === 'number' && nauwkeurig >= 0 && nauwkeurig <= OPNIEUW.NAUWKEURIG_M)) { s.af = 0; return { stand: s, opnieuw: false }; }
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
    var u = terugweg ? reis(T, net, { van: hier, naar: eind, terug: false, keuze: i.keuze })
      : reis(T, net, { van: hier, naar: i.naar, terug: !!i.terug, terugNaar: eind, keuze: i.keuze });
    if (u.geweigerd) { if (u.uitleg === VERTREK_VER) u.uitleg = HIER_VER; return u; }
    u.terugweg = terugweg;
    u.zelfde = Math.abs(u.meters - oud.meters) <= OPNIEUW.ZELFDE_M && K.afstandM(u.lijn[0], oud.lijn[0]) <= OPNIEUW.ZELFDE_M;
    u.uitleg = 'Nieuwe route vanaf waar je nu bent: nog ' + km(u.meters) + ', ongeveer ' + tijd(u.minuten) + '.';
    return u;
  }
  // De eerstvolgende aanwijzing na `voortgang` meter langs de lijn: { aanwijzing, meter (afstand ernaartoe), nr } of null.
  function volgende(aanwijzingen, voortgang) {
    for (var i = 0; i < aanwijzingen.length; i++) {
      if (aanwijzingen[i].opMeter >= voortgang - 5) return { aanwijzing: aanwijzingen[i], meter: Math.max(0, aanwijzingen[i].opMeter - voortgang), nr: i };
    }
    return null;
  }

  var U = { reis: reis, profiel: profiel, volgende: volgende, afTel: afTel, naPoging: naPoging, opnieuw: opnieuw, OPNIEUW: OPNIEUW, OPNIEUW_ZIN: OPNIEUW_ZIN, BIJ_DOEL_ZIN: BIJ_DOEL_ZIN, HIER_VER: HIER_VER, veren: veren, zoekUrl: zoekUrl, zin: zin, opDeLijn: opDeLijn, leesZoek: leesZoek, PROEF_ZIN: PROEF_ZIN, VERTREK_MAX_M: VERTREK_MAX_M, VERTREK_VER: VERTREK_VER, KEUZES: KEUZES, STANDAARD: STANDAARD, ZEG_OP_M: 200, NU_OP_M: 40 };
  if (typeof module === 'object' && module.exports) module.exports = U; else wortel.LRTrekker = U;
})(this);
