// Luisterroute (proef): de rekenkern van het startscherm. Geen scherm, geen netwerk, geen opslag, geen klok -- los te toetsen.
(function (wortel) {
  'use strict';
  var R = 6371000;
  function afstandM(a, b) {
    var r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2)
      + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  // De plaats die het dichtst bij je is, met de afstand. Geen plaatsen = null.
  function dichtstbij(plek, plaatsen) {
    var beste = null;
    (plaatsen || []).forEach(function (p) {
      var m = afstandM(plek, p);
      if (!beste || m < beste.meter) beste = { plaats: p, meter: m };
    });
    return beste;
  }
  // "op 350 meter" / "op 2,4 km". Afgerond, zodat het geen schijnprecisie belooft.
  function afstandTekst(m) {
    if (!(m >= 0)) return '';
    if (m < 1000) return 'op ' + Math.max(10, Math.round(m / 10) * 10) + ' meter';
    var km = m / 1000;
    return 'op ' + (km < 10 ? km.toFixed(1).replace('.', ',') : String(Math.round(km))) + ' km';
  }
  // Een zin voor "Wat is hier?". Verder dan 30 km = we zeggen eerlijk dat de gids hier (nog) niets kent.
  var VER_WEG_M = 30000;
  function hierZin(beste) {
    if (!beste) return 'De gids kent nog geen plaatsen.';
    if (beste.meter > VER_WEG_M) return 'Hier kent de gids nog niets. De dichtstbijzijnde plaats is ' + beste.plaats.naam + ', ' + afstandTekst(beste.meter) + '.';
    if (beste.meter < 1000) return 'Je bent in of bij ' + beste.plaats.naam + '.';
    return 'Het dichtstbij is ' + beste.plaats.naam + ', ' + afstandTekst(beste.meter) + '.';
  }
  function verhalenTekst(n) { return n === 1 ? '1 verhaal' : n + ' verhalen'; }
  var LR = { afstandM: afstandM, dichtstbij: dichtstbij, afstandTekst: afstandTekst, hierZin: hierZin, verhalenTekst: verhalenTekst, VER_WEG_M: VER_WEG_M };
  if (typeof module === 'object' && module.exports) module.exports = LR; else wortel.LRKern = LR;
})(this);
