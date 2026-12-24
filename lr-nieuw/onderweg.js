/* Luisterroute nieuw: onderweg (678/564). Dit bestand REKENT alleen: welke kant je op gaat, hoe de kaart draait, hoe ver hij
 * inzoomt, en wanneer het zwarte scherm weer open gaat. Het scherm, de kaart en het wakker houden staan in app.js.
 * Geen netwerk, geen opslag, geen klok, geen toeval.
 */
(function (wortel) {
  'use strict';
  var K = wortel.LRKern || (typeof require === 'function' ? require('./kern.js') : null);

  // Hoe ver de kaart inzoomt zodra hij je volgt. Lopend zie je de straat, in de auto het stuk dat eraan komt.
  var ZOOM = { lopen: 17, fiets: 16, auto: 15, boot: 14, ov: 15, scooter: 16, trekker: 15 };
  function zoom(voertuig, dichtbij) { return (ZOOM[voertuig] || 16) + stapje(dichtbij); }
  // 678/609: wie de kaart liever dichterbij of verder heeft: een hele zoomstap. In procenten zoals de rijzoom het wil: 200 is een stap dichterbij.
  var DICHT = { verder: 50, gewoon: 100, dichterbij: 200 };
  function schuif(dichtbij) { return DICHT[dichtbij] || 100; }
  function stapje(dichtbij) { return Math.round(Math.log(schuif(dichtbij)) / Math.LN2 - Math.log(100) / Math.LN2); }
  // 678/609: hoe lang het stil blijft tot het volgende verhaal, in hele minuten; 0 = niet de moeite van zeggen. De grens per voertuig is die van de gewone
  // gids: te voet negen en een halve minuut, op de fiets zes, in de auto vier, op het water zeven.
  var STIL_MIN = { lopen: 9.5, fiets: 6, auto: 4, boot: 7, ov: 4 };
  var BOOT_MS = 3.3;   // een motorboot, zo'n twaalf kilometer per uur
  function stilteMin(meter, snelheidMs, voertuig) {
    var m = snelheidMs > 0 ? meter / snelheidMs / 60 : 0, grens = STIL_MIN[voertuig];
    return grens && m >= grens ? Math.round(m) : 0;
  }

  // Draait de kaart mee met je rijrichting? Wie stuurt (fiets, auto, scooter, trekker) wil vooruit boven hebben. Lopend en op
  // het water staat het noorden boven: je staat vaak stil en dan zegt de telefoon niets over je richting.
  var DRAAIT = { lopen: false, fiets: true, auto: true, boot: false, ov: false, scooter: true, trekker: true };
  // `keuze` = wat de gebruiker zelf koos ('aan' of 'uit'); niets gekozen = de goede stand voor dit voertuig.
  function draait(voertuig, keuze) { return keuze === 'aan' ? true : keuze === 'uit' ? false : !!DRAAIT[voertuig]; }

  // Je richting komt uit je VERPLAATSING: pas na KOERS_M meter weten we welke kant je op gaat. Sta je stil of schuifelt de
  // plek een paar meter heen en weer, dan blijft de richting wat hij was (de kaart tolt niet rond op een bankje).
  // Een plek die slechter is dan NAUWKEURIG_M meter zegt niets over je richting.
  var KOERS_M = 8, NAUWKEURIG_M = 30, STIL_MS = 0.5;
  function peiling(a, b) {
    var f1 = a.lat * Math.PI / 180, f2 = b.lat * Math.PI / 180, dl = (b.lon - a.lon) * Math.PI / 180;
    var y = Math.sin(dl) * Math.cos(f2), x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }
  // stand = { van: {lat, lon} | null, koers: graden | null }. Geeft de nieuwe stand terug.
  function koers(stand, plek) {
    var s = { van: stand && stand.van ? stand.van : null, koers: stand && typeof stand.koers === 'number' ? stand.koers : null };
    if (!plek || typeof plek.lat !== 'number' || typeof plek.lon !== 'number') return s;
    if (typeof plek.nauwkeurig === 'number' && plek.nauwkeurig > NAUWKEURIG_M) return s;
    if (!s.van) { s.van = { lat: plek.lat, lon: plek.lon }; return s; }
    // 678/573: wie stilstaat (de telefoon zegt het zelf) draait niet; en een stukje dat kleiner is dan de onzekerheid van de
    // plek zegt niets. Daarvoor tolde de kaart rond terwijl je op een bankje zat.
    if (typeof plek.snelheid === 'number' && plek.snelheid < STIL_MS) return s;
    var genoeg = Math.max(KOERS_M, typeof plek.snelheid === 'number' ? 0 : plek.nauwkeurig > 0 ? plek.nauwkeurig : 0);
    if (K.afstandM(s.van, plek) < genoeg) return s;
    s.koers = peiling(s.van, plek);
    s.van = { lat: plek.lat, lon: plek.lon };
    return s;
  }
  // De hoek waarover de kaart gedraaid staat loopt DOOR (van 350 naar 10 graden is twintig graden verder, niet 340 terug):
  // zo draait de kaart altijd de korte kant op.
  function draaiNaar(hoek, doel) {
    var h = typeof hoek === 'number' ? hoek : 0;
    return h + ((((doel - h) % 360) + 540) % 360 - 180);
  }

  // De kaart draait in een vierkant dat groter is dan het vak, zodat er bij geen enkele hoek een lege punt in beeld komt.
  // Jij staat op twee derde van de hoogte: je ziet meer van wat voor je ligt. Geeft de maat en de plek van dat vierkant.
  var JIJ_OP = 0.66;
  // 678/594: SCHUIN KIJKEN. De kaart helt achterover om het punt waar jij staat (dezelfde hoek en kijkafstand als de gewone gids): jij blijft dus
  // staan waar je stond, en bovenin zie je verder vooruit. Bovenin past daardoor MEER land; het vak moet dat dekken, anders zijn er witte hoeken.
  var KANTEL = 25, KIJK = 2.5;
  // Welk punt van de kaart (vanaf jou, y naar beneden) zie je op dit punt van het scherm?
  function opKaart(x, y, hoog) {
    var p = KIJK * hoog, r = KANTEL * Math.PI / 180, v = y * p / (p * Math.cos(r) + y * Math.sin(r)), s = p / (p - v * Math.sin(r));
    return { x: x / s, y: v };
  }
  function vakMaat(breed, hoog, schuin) {
    var jx = breed / 2, jy = hoog * JIJ_OP;
    var straal = Math.sqrt(jx * jx + jy * jy);
    if (schuin) [[jx, -jy], [jx, hoog - jy]].forEach(function (h) { var q = opKaart(h[0], h[1], hoog); straal = Math.max(straal, Math.sqrt(q.x * q.x + q.y * q.y)); });
    var zijde = 2 * Math.ceil(straal) + 2;
    return { zijde: zijde, links: Math.round(jx - zijde / 2), boven: Math.round(jy - zijde / 2), jijX: jx, jijY: jy };
  }

  // Het zwarte scherm (telefoon in je zak) gaat alleen open als je het rondje bijna helemaal naar rechts schuift. Een tik of
  // een veeg in je broekzak doet niets.
  var SCHUIF_DEEL = 0.85;
  function schuifKlaar(x, ruimte) { return ruimte > 0 && x / ruimte >= SCHUIF_DEEL; }

  // ---- 678/596: VERTEL ONDERWEG, zonder route. Hoe dichtbij een plek moet zijn voor zijn verhaal: te voet sta je erbij, in de auto ben je er in een
  // paar tellen voorbij, op het water ligt het aan de wal.
  var VRIJ_M = { lopen: 100, fiets: 200, auto: 300, boot: 500 };
  var VRIJ_NAUW_M = 100;      // is de plek van de telefoon vager dan dit, dan zeggen we niets over "hier"
  var VRIJ_VER_M = 15000;     // verder weg: hier in de buurt is nog niets
  var VRIJ_KWIJT_M = 1500;    // een verhaal dat nog wacht terwijl je al zo ver weg bent, laten we los (en het mag later weer)
  // plekken: [{ id, lat, lon }] met een verhaal; gehad: { id: ... }; meter en kant komen van buiten (kern.js en afslag.js).
  // -> { hier: [ids, de dichtste eerst], dichtst: { id, meter } of null, over: aantal dat je nog niet hoorde }
  function vrijKijk(plekken, plek, gehad, voertuig, meter) {
    var l = plekken.filter(function (p) { return !gehad[p.id]; }).map(function (p) { return { id: p.id, meter: meter(plek, p) }; })
      .sort(function (a, b) { return a.meter - b.meter; });
    var goed = !(plek.nauwkeurig > VRIJ_NAUW_M), m = VRIJ_M[voertuig] || VRIJ_M.lopen;
    var hier = goed ? l.filter(function (x) { return x.meter <= m; }).map(function (x) { return x.id; }) : [];
    return { hier: hier, dichtst: l.filter(function (x) { return hier.indexOf(x.id) < 0; })[0] || null, over: l.length };
  }

  // Wat we eerlijk over het scherm zeggen. `stand`: 'aan' (blijft aan), 'uit' (zelf uitgezet), 'kan-niet' (deze browser kan het niet).
  var SCHERM_ZIN = {
    aan: 'Het scherm blijft aan.',
    uit: 'Het scherm kan uitgaan. Dan stopt de gids.',
    'kan-niet': 'Let op: het scherm aanhouden lukt hier niet. Gaat het scherm uit, dan stopt de gids.'
  };

  // ---- 678/634: HET RIJSCHERM.
  // De startzin: kort, een keer per rit, met de naam van de route. Bij "Vertel onderweg" is er geen route: dan alleen de groet.
  function startZin(naam) { return naam ? 'We gaan op pad: ' + naam + '.' : 'We gaan op pad.'; }
  // Hoe lang de telefoon doet over "spreek dit" tot er echt geluid is. We houden de laatste vijf metingen en nemen de middelste; een afslag
  // wordt zoveel eerder gezegd. Zonder genoeg metingen: niets. Nooit meer dan twee tellen.
  var METING_MIN = 2, METING_N = 5, VERTRAGING_MAX_S = 2, METING_GEK_MS = 5000;
  function metingErbij(lijst, ms) { var l = lijst || []; return ms >= 0 && ms <= METING_GEK_MS ? l.concat([ms]).slice(-METING_N) : l; }
  function vertragingS(lijst) {
    if (!lijst || lijst.length < METING_MIN) return 0;
    var s = lijst.slice().sort(function (a, b) { return a - b; }), h = s.length >> 1, mid = s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
    return Math.min(VERTRAGING_MAX_S, Math.max(0, mid / 1000));
  }
  // Zoveel meter rijd je nog tussen "zeg het" en "je hoort het".
  function eerderM(lijst, snelheidMs) { return snelheidMs > 0 ? vertragingS(lijst) * Math.min(snelheidMs, 45) : 0; }
  // "Vertel onderweg": welke plekken met een verhaal liggen voor je? Hoogstens VOOR_MAX binnen VOOR_M, de dichtste eerst. Voor je = binnen een
  // kwartslag van je richting; weten we die nog niet, dan tellen alle kanten.
  var VOOR_M = 3000, VOOR_MAX = 4;
  function vooruit(plekken, plek, richting, gehad, meter) {
    return plekken.filter(function (p) { return !gehad[p.id]; }).map(function (p) { return { p: p, id: p.id, meter: meter(plek, p) }; })
      .filter(function (x) { return x.meter <= VOOR_M && (typeof richting !== 'number' || Math.abs(draaiNaar(richting, peiling(plek, x.p)) - richting) <= 90); })
      .sort(function (a, b) { return a.meter - b.meter; }).slice(0, VOOR_MAX);
  }

  var O = { startZin: startZin, METING_MIN: METING_MIN, VERTRAGING_MAX_S: VERTRAGING_MAX_S, metingErbij: metingErbij, vertragingS: vertragingS, eerderM: eerderM, VOOR_M: VOOR_M, VOOR_MAX: VOOR_MAX, vooruit: vooruit, ZOOM: ZOOM, zoom: zoom, schuif: schuif, stilteMin: stilteMin, BOOT_MS: BOOT_MS, STIL_MIN: STIL_MIN, DRAAIT: DRAAIT, draait: draait, KOERS_M: KOERS_M, NAUWKEURIG_M: NAUWKEURIG_M, koers: koers, peiling: peiling,
    draaiNaar: draaiNaar, JIJ_OP: JIJ_OP, vakMaat: vakMaat, KANTEL: KANTEL, KIJK: KIJK, opKaart: opKaart, VRIJ_M: VRIJ_M, VRIJ_VER_M: VRIJ_VER_M, VRIJ_KWIJT_M: VRIJ_KWIJT_M, vrijKijk: vrijKijk, SCHUIF_DEEL: SCHUIF_DEEL, schuifKlaar: schuifKlaar, SCHERM_ZIN: SCHERM_ZIN };
  if (typeof module === 'object' && module.exports) module.exports = O; else wortel.LROnderweg = O;
})(this);
