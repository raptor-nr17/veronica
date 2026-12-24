// Luisterroute (proef), 678/616: wat we vooraf klaarzetten, en of dat nu mag. Rekent alleen: geen scherm, geen netwerk, geen opslag.
// app.js haalt op en bewaart; sw.js gebruikt dezelfde lijst voor "Download voor onderweg".
(function (root) {
  'use strict';
  // Het wegennet per voertuig. DE ENE PLEK: komt er een bestand bij (een laag voor de fiets), dan alleen hier een regel.
  var NETTEN = {
    fiets: ['rij/net-fryslan.bin.gz', 'laag-fiets.json', 'rotondes.json'],
    auto: ['rij/net-fryslan.bin.gz', 'rotondes.json'],
    trekker: ['rij/net-fryslan.bin.gz', 'rotondes.json'],
    scooter: ['rij/net-fryslan.bin.gz', 'rotondes.json']
  };
  // Alle bestanden van hierboven, elk een keer: die gaan mee met "Download voor onderweg".
  function netBestanden() {
    var uit = [];
    Object.keys(NETTEN).forEach(function (v) { NETTEN[v].forEach(function (b) { if (uit.indexOf(b) < 0) uit.push(b); }); });
    return uit;
  }
  // Een vak van het wandelnet: loop/<jjjj-mm-dd>/<getal>_<getal>.json, of van het wegennet (678/631): rij/<stempel>/<getal>_<getal>.json. Iets anders nemen we niet aan.
  var VAK = /^(?:loop\/\d{4}-\d{2}-\d{2}|rij\/[0-9a-f]{12})\/\d+_\d+\.json$/;
  function isVak(pad) { return typeof pad === 'string' && VAK.test(pad); }
  function schoneVakken(lijst) { return Array.isArray(lijst) ? lijst.filter(function (p, i) { return isVak(p) && lijst.indexOf(p) === i; }) : []; }
  // Wat de browser zelf zegt: '' = niets bijzonders.
  function spaart(o) {
    if (o.saveData === true || o.minderData === true) return 'databesparing';
    return o.effectiveType === '2g' || o.effectiveType === 'slow-2g' ? 'traag' : '';
  }
  // keuze: wat de gebruiker ZELF koos ('aan', 'uit' of niets). Zelf aan wint van de browser; een rit gaat altijd voor.
  function mag(o, keuze) {
    var nee = function (reden) { return { mag: false, reden: reden }; };
    if (o.ritLoopt) return nee('rit');
    if (keuze === 'uit') return nee('uit');
    if (keuze !== 'aan' && spaart(o)) return nee(spaart(o));
    if (o.zichtbaar === false) return nee('weg');
    return { mag: true, reden: '' };
  }
  // De bestanden voor dit voertuig. Lopen: alleen de vakken rond je begin, zo ver als je in die tijd komt.
  // Fiets en auto: eerst de vakken om je begin (678/631; `rij` = hun index, `km` = hoe ver je komt), dan het hele net voor "Van ... naar ...".
  function wat(voertuig, index, begin, minuten, rij, km) {
    if (voertuig !== 'lopen') {
      var heel = (Object.prototype.hasOwnProperty.call(NETTEN, voertuig) ? NETTEN[voertuig] : []).slice(), RT = root.LRRij || require('./rijtegels.js');
      if (!rij || !begin || (voertuig !== 'fiets' && voertuig !== 'auto')) return heel;
      return RT.nodig(rij, begin, km).map(function (s) { return RT.pad(rij, s); }).concat(heel.slice(1), heel.slice(0, 1));
    }
    if (!index || !begin) return [];
    var LT = root.LRLoop || require('./looptegels.js');
    return LT.nodig(index, [begin], LT.bereikKm(minuten)).map(function (s) { return LT.pad(index, s); });
  }
  var api = { NETTEN: NETTEN, netBestanden: netBestanden, isVak: isVak, schoneVakken: schoneVakken, spaart: spaart, mag: mag, wat: wat };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LRVoorladen = api;
})(typeof window !== 'undefined' ? window : globalThis);
