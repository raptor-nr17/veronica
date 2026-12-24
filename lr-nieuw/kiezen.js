// Luisterroute (proef), 678/633: zoeken en kiezen. Rekent alleen: geen scherm, geen opslag, geen netwerk, geen klok.
//   - een eigen lengte voor een rondje (1 tot 60 kilometer)
//   - een coordinaat als zoekterm (er gaat niets naar buiten)
//   - eerlijke zinnen bij huisnummer en postcode die de adressendienst niet kent
//   - per zoekresultaat een klein, zelfgetekend plaatje met het soort als woord
//   - welke maten de route echt meerekent
//   - de melding "hier mag ik juist wel": die wordt bewaard, verder gebeurt er niets
(function (root) {
  'use strict';
  var KM_MIN = 1, KM_MAX = 60, KM_BEGIN = 10;
  // Wat iemand typte als getal: een heel aantal van 1 tot 60. 0 = niets (dan telt de tijd weer). Meer dan 60 wordt 60.
  function eigenKm(t) {
    var s = String(t == null ? '' : t).trim().replace(',', '.');
    var n = /^\d{1,4}(\.\d*)?$/.test(s) ? Math.round(Number(s)) : 0;
    return n < KM_MIN ? 0 : Math.min(KM_MAX, n);
  }
  // De knoppen min en plus: een kilometer erbij of eraf; was er nog niets, dan beginnen we op 10.
  function kmStap(nu, stap) { return nu ? Math.max(KM_MIN, Math.min(KM_MAX, nu + stap)) : KM_BEGIN; }

  // "53.2012, 5.7999" en "53,2012 5,7999". Twee getallen, allebei met minstens twee cijfers achter de komma: dat is nooit een adres.
  var COORD = /^\(?\s*(\d{1,3})[.,](\d{2,})\s*°?\s*[Nn]?(?:\s*[,;\/]\s*|\s+)(\d{1,3})[.,](\d{2,})\s*°?\s*[EeOo]?\s*\)?$/;
  function coordinaat(term) {
    var m = COORD.exec(String(term || '').trim());
    return m ? { lat: Number(m[1] + '.' + m[2]), lon: Number(m[3] + '.' + m[4]) } : null;
  }
  function puntNaam(p) { var g = function (x) { return x.toFixed(4).replace('.', ','); }; return 'Punt ' + g(p.lat) + ' / ' + g(p.lon); }
  var BUITEN_ZIN = 'Dat punt ligt buiten Friesland. Ik ken alleen Friesland.';
  var GEEN_BEREIK_ZIN = 'Geen bereik. Zoeken van een adres lukt nu niet. Kies een plaats uit de lijst.';

  function woorden(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(Boolean); }
  function alleIn(a, b) { return a.length > 0 && a.every(function (x) { return b.indexOf(x) >= 0; }); }
  // Het antwoord van de adressendienst naast wat er getypt is. Geeft { docs, zin }: welke regels we tonen en wat we erbij zeggen.
  function kijk(j, term) {
    var docs = (j && j.response && Array.isArray(j.response.docs) && j.response.docs) || [];
    var naam = function (d) { return String((d && d.weergavenaam) || ''); };
    var t = String(term || ''), pc = /(?:^|\D)([1-9]\d{3})\s?([A-Za-z]{2})(?![A-Za-z])/.exec(t);
    if (pc) {
      var code = pc[1] + pc[2].toUpperCase();
      if (!docs.some(function (d) { return naam(d).replace(/\s/g, '').toUpperCase().indexOf(code) >= 0; })) {
        return { docs: [], zin: 'Niets gevonden in Friesland. Postcode ' + pc[1] + ' ' + pc[2].toUpperCase() + ' ken ik niet.' };
      }
      return { docs: docs, zin: '' };
    }
    var m = /^(.*[A-Za-z\u00c0-\u024f]\.?)\s+(\d{1,5})(?![\d])/.exec(t.trim());
    if (!m) return { docs: docs, zin: '' };
    var nr = m[2], getypt = woorden(t), nrRe = new RegExp('^' + nr + '[a-z]?$');
    var straat = docs.filter(function (d) { return !/^[^,]+, [^,]+, Fryslân$/.test(naam(d)) && alleIn(woorden(naam(d).split(',')[0].replace(/\s+\d+\s*[A-Za-z]?(-\w+)?$/, '')), getypt); });
    if (!straat.length || straat.some(function (d) { return woorden(naam(d).split(',')[0]).some(function (w) { return nrRe.test(w); }); })) return { docs: docs, zin: '' };
    var kaal = straat.filter(function (d) { return !/\d/.test(naam(d).split(',')[0]); });
    return { docs: kaal.length ? kaal : straat, zin: 'Huisnummer ' + nr + ' ken ik niet. De straat wel.' };
  }

  // De plaatjes zijn zelf getekend: lijnen in de kleur van de tekst, elk een eigen vorm. Het woord staat er altijd bij.
  var P = function (d) { return '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var PLAATJE = {
    adres: P('<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>'),
    straat: P('<path d="M8 3L4 21M16 3l4 18M12 4v3M12 11v3M12 18v3"/>'),
    plaats: P('<path d="M3 21V9l5-4 5 4v12M13 21v-9h8v9M2 21h20M7 12h2M7 16h2M16 16h2"/>'),
    winkel: P('<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/>'),
    eten: P('<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 2-4 6-3 10h3"/>'),
    verhaal: P('<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>'),
    monument: P('<path d="M10 4l2-2 2 2 1 14H9zM6 21h12M8 18h8"/>'),
    museum: P('<path d="M3 9l9-6 9 6zM5 11v7M10 11v7M14 11v7M19 11v7M3 21h18"/>'),
    camping: P('<path d="M12 4L3 20h18zM12 4l-2-2M12 4l2-2M12 12l-4 8M12 12l4 8"/>'),
    hotel: P('<path d="M3 6v15M3 16h18v5M21 16v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="12" r="2"/>'),
    halte: P('<circle cx="12" cy="8" r="6"/><path d="M10 11V5h3a2 2 0 0 1 0 4h-3M12 14v8M8 22h8"/>'),
    plek: P('<path d="M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'),
    eigen: P('<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.7l6.2-.9z"/>'),
    eerder: P('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>'),
    punt: P('<circle cx="12" cy="12" r="4"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>')
  };
  var BIJ_WOORD = { 'Adres': 'adres', 'Straat': 'straat', 'Plaats': 'plaats', 'Plek met een verhaal': 'verhaal', 'Plek': 'plek', 'Eetplek': 'eten', 'Supermarkt': 'winkel', 'Tanken': 'winkel',
    'Fietsenmaker': 'winkel', 'Apotheek': 'winkel', 'Kringloop': 'winkel', 'Speeltuin': 'plek', 'Visplek': 'plek', 'Rijksmonument': 'monument', 'Eigen plek': 'eigen', 'Eerder gekozen': 'eerder',
    'Museum': 'museum', 'Camping': 'camping', 'Hotel': 'hotel', 'Halte': 'halte', 'Coördinaat': 'punt' };
  // Welk soort en welk plaatje. `soort` komt uit de eigen lijst. Een adres van de adressendienst heeft geen soort: dan zegt de vorm van
  // de naam het (een huisnummer, een straat met een plaats erachter, of alleen een plaats). Heet een kale plek zelf museum, camping,
  // hotel of halte, dan zeggen we dat: het staat in zijn naam.
  function soortVan(p) {
    var woord = p.soort, naam = String(p.naam || '');
    if (!woord) woord = /^[^,]*\d/.test(naam) ? 'Adres' : naam.indexOf(',') < 0 ? 'Plaats' : 'Straat';
    else if (woord === 'Plek') { var m = /(?:^|[^a-z])(museum|camping|hotel|halte)(?![a-z])/i.exec(naam); if (m) woord = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase(); }
    var id = BIJ_WOORD[woord] || 'plek';
    return { woord: woord, id: id, svg: PLAATJE[id] };
  }

  // Welke maten rekent de route echt mee? Uit de regels van de planner (teKrap en controleerRoute) en uit wat het wegennet kent
  // (`m` = matenInNet). `scooter`: die planner rekent niet met maten.
  function matenRegels(m, scooter) {
    if (scooter) return ['Bij een scooter reken ik niet met maten.', 'Ik kijk per weg of je er met jouw scooter mag rijden.'];
    if (!m) return ['Ik kijk even in het wegennet.'];
    var regel = function (aantal, ja, nee) { return aantal ? ja : nee; };
    return [
      regel(m.hoogte, 'Hoogte telt mee. Ben je te hoog, dan rijd ik er niet langs.', 'Hoogte: daar ken ik nog geen grenzen van.'),
      regel(m.breedte, 'Breedte telt mee. Ben je te breed voor een bord, dan rijd ik er niet langs.', 'Breedte: daar ken ik nog geen borden van.'),
      regel(m.lengte, 'Lengte telt mee. Ben je te lang, dan rijd ik er niet langs.', 'Lengte: daar ken ik nog geen grenzen van.'),
      regel(m.gewicht, 'Gewicht telt mee als je het kiest. Kies je "Weet ik niet", dan waarschuw ik alleen.', 'Gewicht: daar ken ik nog geen grenzen van.'),
      'Aslast en smalle wegen: daar rijd ik wel langs. Ik waarschuw alleen.',
      'Ik houd 10 centimeter over in de hoogte en 20 in de breedte.',
      'Van de meeste wegen ken ik geen grens. Let zelf op de borden.'
    ];
  }

  // "Hier mag ik juist wel": bewaard als { wvk, tot }, niets anders. Niets in de app leest dit om een weg open te zetten.
  var WEL_DAGEN = 90, WEL_MAX = 100;
  function welErbij(lijst, wvk, nu) { return schoonWel(lijst, nu).filter(function (x) { return x.wvk !== String(wvk); }).concat([{ wvk: String(wvk), tot: nu + WEL_DAGEN * 86400000 }]).slice(-WEL_MAX); }
  function schoonWel(lijst, nu) {
    return (Array.isArray(lijst) ? lijst : []).filter(function (x) { return x && /^\d{1,15}$/.test(String(x.wvk)) && x.tot > nu && x.tot <= nu + (WEL_DAGEN + 1) * 86400000; })
      .map(function (x) { return { wvk: String(x.wvk), tot: x.tot }; }).slice(-WEL_MAX);
  }

  var api = { KM_MIN: KM_MIN, KM_MAX: KM_MAX, KM_BEGIN: KM_BEGIN, eigenKm: eigenKm, kmStap: kmStap, coordinaat: coordinaat, puntNaam: puntNaam, BUITEN_ZIN: BUITEN_ZIN, GEEN_BEREIK_ZIN: GEEN_BEREIK_ZIN,
    kijk: kijk, PLAATJE: PLAATJE, soortVan: soortVan, matenRegels: matenRegels, welErbij: welErbij, schoonWel: schoonWel, WEL_DAGEN: WEL_DAGEN };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LRKiezen = api;
})(typeof window !== 'undefined' ? window : globalThis);
