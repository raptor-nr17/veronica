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

  // 678/636, richten: hoe staat de telefoon in de houder? Uit de zwaartekracht (dezelfde regel als de gewone gids). Een iPhone geeft de zwaartekracht
  // andersom: wijst "boven" sterk naar beneden, dan draaien we hem om (een telefoon op zijn kop in een houder komt niet voor). null = geen meting.
  function richt(g, schermHoek) {
    var u = R.richtStand(g, schermHoek); if (!u) return null;
    var a = ((schermHoek || 0) % 360) * Math.PI / 180;
    if (g.y * Math.cos(a) + g.x * Math.sin(a) < -4) u = R.richtStand({ x: -g.x, y: -g.y, z: -g.z }, schermHoek);
    var woord = u.goed ? 'Recht' : u.rol > R.RICHT.rol ? 'Scheef naar rechts' : u.rol < -R.RICHT.rol ? 'Scheef naar links' : u.zin === ZET_OP ? 'Niet rechtop'
      : u.kanteling < 0 ? 'Te veel omhoog' : 'Te veel omlaag';
    return { recht: u.goed, woord: woord, teken: u.goed ? '✓' : u.rol > R.RICHT.rol ? '↺' : u.rol < -R.RICHT.rol ? '↻' : '✕', zin: u.goed ? 'De lijn ligt op de horizon.' : u.zin, rol: u.rol, kanteling: u.kanteling };
  }
  var ZET_OP = 'Zet de telefoon rechtop in de houder.';

  // De plekken met een naam: de plekken van de gids en de rijksmonumenten uit lagen.json. Dezelfde plek uit twee bronnen wordt er een.
  // stops: [{ id, naam, lat, lon, verhaal }], monumenten: [[lon5, lat5, nummer, naam?]]
  function plekken(stops, monumenten) {
    return R.voegSamen([
      (stops || []).map(function (s) { return { id: s.id, naam: s.naam, lat: s.lat, lon: s.lon, bron: 'eigen', verhaalId: s.verhaal ? s.id : null, feiten: {} }; }),
      (monumenten || []).filter(function (m) { return m[3]; }).map(function (m) { return { id: 'rce:' + m[2], naam: m[3], lat: m[1] / 1e5, lon: m[0] / 1e5, bron: 'rce', feiten: { rijksmonument: String(m[2]) } }; })
    ]);
  }
  // 678/636: plekken uit de open kaart (voorzieningen.json). Alleen wat je van buiten ziet en een naam heeft. Niet: toilet, kraan, pomp, laadpaal, AED, visplek.
  var ZICHTBAAR = ['eten', 'supermarkt', 'tanken', 'fietsmaker', 'apotheek', 'kringloop', 'speeltuin'], VAK = 0.001;
  // Een plek die de gids of het register al noemt (binnen zestig meter, dezelfde naam) komt er niet nog eens bij.
  function metKaart(alle, data) {
    var vak = {}, schoon = function (n) { return String(n).toLowerCase().replace(/[^a-z0-9\u00e0-\u00ff]+/g, ''); };
    var sleutel = function (lat, lon) { return Math.round(lat / VAK) + ':' + Math.round(lon / VAK / 2); };
    var zet = function (p) { var k = sleutel(p.lat, p.lon); (vak[k] || (vak[k] = [])).push(p); };
    var dubbel = function (p) {
      var i = Math.round(p.lat / VAK), j = Math.round(p.lon / VAK / 2), n = schoon(p.naam), di, dj;
      for (di = -1; di <= 1; di++) for (dj = -1; dj <= 1; dj++) if ((vak[(i + di) + ':' + (j + dj)] || []).some(function (q) { var m = schoon(q.naam); return R.afstand(p, q) < 60 && (m.indexOf(n) >= 0 || n.indexOf(m) >= 0); })) return true;
      return false;
    };
    var uit = alle.slice(); alle.forEach(zet);
    ZICHTBAAR.forEach(function (s) {
      ((data && data.soorten && data.soorten[s]) || []).forEach(function (q) {
        if (!q[2]) return;
        var p = { id: 'osm:' + q[0] + ',' + q[1], naam: q[2], lat: q[1] / 1e5, lon: q[0] / 1e5, bron: 'osm', feiten: {} };
        if (!dubbel(p)) { uit.push(p); zet(p); }
      });
    });
    return uit;
  }

  // Wat ligt er in je kijkrichting? `koers` is de kant die je het laatst op ging: sta je stil in een houder, dan kijk je nog steeds die kant op. Het kompas
  // gebruiken we niet: in een auto wijst het vaak verkeerd, en rechtop in een houder ook. Nog geen koers = geen namen.
  // -> { richting, lijst: [{ plek, afstand, hoek, kant }], dicht: de dichtste ongeveer recht voor je, of null }
  function zicht(alle, spoor, koers) {
    if (!spoor || !spoor.plek || spoor.plek.nauwkeurig > NAUW_M) return { richting: null, lijst: [], dicht: null };
    var r = typeof koers === 'number' && isFinite(koers) ? koers : null;
    var kegel = R.kijkkegel((spoor.v || 0) * 3.6), k4 = R.kandidaten(alle, spoor.plek, r, kegel, alle.length);
    // eerst de gids en de rijksmonumenten, dan pas winkels en eetplekken: die mogen een kerk niet uit de lijst duwen
    var l = k4.filter(function (k) { return k.plek.bron !== 'osm'; }).concat(k4.filter(function (k) { return k.plek.bron === 'osm'; })).slice(0, MAX_LIJST);
    // hardop noemen we alleen de gids en de rijksmonumenten; een winkel of eetplek uit de kaart staat alleen op het scherm
    return { richting: r, lijst: l, dicht: R.kiesDichtbij(l.filter(function (k) { return k.plek.bron !== 'osm'; }), kegel, true) };
  }
  // Waar op het beeld: van links naar rechts volgens de hoek (een telefoon ziet ongeveer zestig graden), de verste het hoogst. In procenten.
  var BEELDHOEK = 60, MAX_LIJST = 5, MAX_NAMEN = 4;
  function labels(lijst) {
    return lijst.slice(0, MAX_NAMEN).sort(function (a, b) { return b.afstand - a.afstand; }).map(function (k, i) {
      return { id: k.plek.id, naam: k.plek.naam, meter: meters(k.afstand), x: Math.max(20, Math.min(80, 50 + k.hoek / BEELDHOEK * 100)), y: 6 + i * 23 };
    });
  }
  function meters(m) { return Math.max(10, Math.round(m / 10) * 10); }
  // De lijst "In je kijkrichting": hoogstens vijf, de dichtste eerst, met aan welke kant en waar we het vandaan hebben.
  var BRON_WOORD = { eigen: 'uit de gids', rce: 'rijksmonument', osm: 'uit de kaart' };
  // Een monument dat vlak bij een plek van de gids ligt en hetzelfde lange woord in zijn naam heeft ("Oude stadhuis", "voormalig stadhuis") staat er een keer.
  function zelfdeGebouw(a, b) {
    var woorden = String(b.naam).toLowerCase().split(/[^a-z\u00e0-\u00ff]+/);
    return R.afstand(a, b) < 40 && String(a.naam).toLowerCase().split(/[^a-z\u00e0-\u00ff]+/).some(function (w) { return w.length >= 7 && w !== 'stavoren' && woorden.indexOf(w) >= 0; });
  }
  function lijst(z) {
    var gids = z.lijst.filter(function (k) { return k.plek.bron === 'eigen'; });
    return z.lijst.filter(function (k) { return k.plek.bron !== 'rce' || !gids.some(function (g) { return zelfdeGebouw(g.plek, k.plek); }); }).slice(0, MAX_LIJST).sort(function (a, b) { return a.afstand - b.afstand; }).map(function (k) {
      return { id: k.plek.id, naam: k.plek.naam, kant: Math.abs(k.hoek) <= 10 ? 'recht voor je' : k.hoek < 0 ? 'links' : 'rechts', meter: meters(k.afstand), bron: BRON_WOORD[k.plek.bron] || BRON_WOORD.osm };
    });
  }
  // De proefrit: vaste plekken in Stavoren uit het eigen bestand. Je "staat" er negentig meter ten zuiden van en kijkt naar het noorden.
  var PROEF = ['ns-stadhuis-stavoren', 'b1-stav', 'w2-frisosluis', 'ns-peilschaalhuis', 'f1-vuur'], PROEF_M = 90;
  function proefPunten(alle) {
    return PROEF.map(function (id) { return alle.filter(function (p) { return p.id === id; })[0]; }).filter(Boolean).map(function (p) {
      return { id: p.id, naam: p.naam, koers: 0, spoor: { plek: { lat: p.lat - PROEF_M / 111320, lon: p.lon, nauwkeurig: 5 }, v: 0, t: 0, punten: [] } };
    });
  }
  var LEEG = 'Ik ken hier geen plek met een naam.', GEEN_KANT = 'Ik weet nog niet welke kant je op kijkt.';
  function regel(z) { return z.richting === null ? GEEN_KANT : z.dicht || z.lijst[0] ? R.maakZin(z.dicht || z.lijst[0]) : LEEG; }

  var C = { VERS_MS: VERS_MS, KIJK_MAX_MS: KIJK_MAX_MS, NAUW_M: NAUW_M, volg: volg, stand: stand, plekken: plekken, zicht: zicht, labels: labels, regel: regel, richt: richt, metKaart: metKaart, lijst: lijst, proefPunten: proefPunten, PROEF: PROEF, zin: function (k) { return R.maakZin(k); },
    verteller: function () { return R.maakVerteller({ rustZinMs: 60000 }); }, BORDEN: R.kijkStatus({ leest: false }, 'nl').regel, LEEG: LEEG, GEEN_KANT: GEEN_KANT };
  if (typeof module === 'object' && module.exports) module.exports = C; else wortel.LRCamera = C;
})(this);
