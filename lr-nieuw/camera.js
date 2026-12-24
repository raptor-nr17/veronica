// Luisterroute (proef): de camera-ogen. Dit bestand REKENT alleen: sta je stil of rijd je, welke plekken met een naam liggen in je kijkrichting,
// en waar op het beeld hoort hun naam. De regels voor kijken en richting zijn die van de gewone gids (radarkern.js, bij het bouwen gekopieerd uit
// public/radar-ogen). Hier geen beeld, geen netwerk, geen opslag, geen scherm: de camera zelf zit in app.js.
//
// Eerlijk: in deze app zit geen herkenner. De camera laat zien wat er voor je ligt; de NAMEN komen van de kaart.
(function (wortel) {
  'use strict';
  var R = wortel.RadarOgenKern || (typeof require === 'function' ? require('../public/radar-ogen/radar-ogen-kern.js') : null);

  var VERS_MS = 20000;        // ouder dan dit weten we niet meer of je stilstaat: dan geen beeld
  var KIJK_MAX_MS = 180000;   // een beeld dat je vergeet gaat na drie minuten vanzelf dicht: een browser kan de warmte niet meten
  var ANKER_MS = 6000;        // geeft de telefoon geen snelheid, dan meten we over minstens zes tellen: over een tel is elke rimpel van de plek "rijden"
  var WEG_M = 15;             // ... behalve als je zeker een eind weg bent
  var NAUW_M = 100;           // is je plek vager dan dit, dan zeggen we niets over wat er voor je ligt

  // spoor = { punten: [{ lat, lon, t }], v: snelheid of null, t: tijdstip van de laatste plek }. Geeft het nieuwe spoor.
  function volg(spoor, plek, nu) {
    var p = ((spoor && spoor.punten) || []).filter(function (x) { return nu - x.t <= VERS_MS && nu >= x.t; }), v = null;
    if (typeof plek.snelheid === 'number' && isFinite(plek.snelheid) && plek.snelheid >= 0) v = plek.snelheid;
    else {
      p.forEach(function (x) {
        var s = (nu - x.t) / 1000, m = R.afstand(x, plek);
        if (s < 0.5) return;
        if (s * 1000 >= ANKER_MS || m > Math.max(WEG_M, plek.nauwkeurig || 0)) v = Math.max(v === null ? 0 : v, m / s);
      });
    }
    p.push({ lat: plek.lat, lon: plek.lon, t: nu });
    return { punten: p, v: v, t: nu, plek: { lat: plek.lat, lon: plek.lon, nauwkeurig: plek.nauwkeurig } };
  }
  // 'stil', 'rijdt' of 'onbekend'. Alleen bij een BEKENDE stilstand mag er beeld zijn.
  function stand(spoor, nu) {
    if (!spoor || typeof spoor.v !== 'number' || nu - spoor.t > VERS_MS) return 'onbekend';
    return R.stilStaan(spoor.v) ? 'stil' : 'rijdt';
  }

  // De plekken met een naam: de plekken van de gids en de rijksmonumenten uit lagen.json. Dezelfde plek uit twee bronnen wordt er een.
  // stops: [{ id, naam, lat, lon, verhaal }], monumenten: [[lon5, lat5, nummer, naam?]]
  function plekken(stops, monumenten) {
    return R.voegSamen([
      (stops || []).map(function (s) { return { id: s.id, naam: s.naam, lat: s.lat, lon: s.lon, bron: 'eigen', verhaalId: s.verhaal ? s.id : null, feiten: {} }; }),
      (monumenten || []).filter(function (m) { return m[3]; }).map(function (m) { return { id: 'rce:' + m[2], naam: m[3], lat: m[1] / 1e5, lon: m[0] / 1e5, bron: 'rce', feiten: { rijksmonument: String(m[2]) } }; })
    ]);
  }
  // Wat ligt er in je kijkrichting? `koers` is de kant die je het laatst op ging: sta je stil in een houder, dan kijk je nog steeds die kant op. Het kompas
  // gebruiken we niet: in een auto wijst het vaak verkeerd, en rechtop in een houder ook. Nog geen koers = geen namen.
  // -> { richting, lijst: [{ plek, afstand, hoek, kant }], dicht: de dichtste ongeveer recht voor je, of null }
  function zicht(alle, spoor, koers) {
    if (!spoor || !spoor.plek || spoor.plek.nauwkeurig > NAUW_M) return { richting: null, lijst: [], dicht: null };
    var r = typeof koers === 'number' && isFinite(koers) ? koers : null;
    var kegel = R.kijkkegel((spoor.v || 0) * 3.6), l = R.kandidaten(alle, spoor.plek, r, kegel, 4);
    return { richting: r, lijst: l, dicht: R.kiesDichtbij(l, kegel, true) };
  }
  // Waar op het beeld: van links naar rechts volgens de hoek (een telefoon ziet ongeveer zestig graden), de verste het hoogst. In procenten.
  var BEELDHOEK = 60;
  function labels(lijst) {
    return lijst.slice().sort(function (a, b) { return b.afstand - a.afstand; }).map(function (k, i) {
      return { id: k.plek.id, naam: k.plek.naam, meter: Math.max(10, Math.round(k.afstand / 10) * 10), x: Math.max(20, Math.min(80, 50 + k.hoek / BEELDHOEK * 100)), y: 6 + i * 23 };
    });
  }
  var LEEG = 'Ik ken hier geen plek met een naam.', GEEN_KANT = 'Ik weet nog niet welke kant je op kijkt.';
  function regel(z) { return z.richting === null ? GEEN_KANT : z.dicht || z.lijst[0] ? R.maakZin(z.dicht || z.lijst[0]) : LEEG; }

  var C = { VERS_MS: VERS_MS, KIJK_MAX_MS: KIJK_MAX_MS, NAUW_M: NAUW_M, volg: volg, stand: stand, plekken: plekken, zicht: zicht, labels: labels, regel: regel, zin: function (k) { return R.maakZin(k); },
    verteller: function () { return R.maakVerteller({ rustZinMs: 60000 }); }, BORDEN: R.kijkStatus({ leest: false }, 'nl').regel, LEEG: LEEG, GEEN_KANT: GEEN_KANT };
  if (typeof module === 'object' && module.exports) module.exports = C; else wortel.LRCamera = C;
})(this);
