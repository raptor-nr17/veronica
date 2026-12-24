// Luisterroute (proef), 678/627: je zei nee, of de browser zegt nee: hoe zet je je plek, je microfoon of je camera weer aan? Rekent alleen: geen scherm en geen
// klok. Het scherm geeft de naam van de browser mee. Een onderdeel voor alle drie, en nooit een venster: het staat onder de zin die zegt wat er mis is.
// De app kan dit niet zelf aanzetten; dat mag alleen de eigenaar van de telefoon.
(function (wortel) {
  'use strict';
  var WAT = {
    plek: { kop: 'Zo zet je je plek aan', naam: 'Locatie', van: 'je plek' },
    microfoon: { kop: 'Zo zet je de microfoon aan', naam: 'Microfoon', van: 'de microfoon' },
    camera: { kop: 'Zo zet je de camera aan', naam: 'Camera', van: 'de camera' }
  };
  // Een iPad zegt dat hij een Mac is, maar een Mac heeft geen scherm om op te tikken.
  function toestel(naam, vingers) {
    var n = String(naam || '');
    return /iPhone|iPad|iPod/.test(n) || (/Macintosh/.test(n) && vingers > 1) ? 'iphone' : /Android/.test(n) ? 'android' : 'computer';
  }
  function stappen(wat, op) {
    var w = WAT[wat];
    return op === 'iphone' ? ['Tik op het teken links in de adresbalk.', 'Kies Website-instellingen.', 'Zet ' + w.naam + ' op Sta toe.']
      : op === 'android' ? ['Tik op het teken links naast het adres.', 'Tik op Machtigingen.', 'Zet ' + w.naam + ' aan.']
        : ['Klik op het teken naast het adres.', 'Zet ' + w.naam + ' aan.'];
  }
  function nogNiet(wat, op) { return 'Lukt het niet? Kijk in de instellingen van je ' + (op === 'computer' ? 'computer' : 'telefoon') + ' of je browser ' + WAT[wat].van + ' mag gebruiken.'; }
  // Zei iemand nee, of ging er iets anders mis (geen ontvangst, geen camera)? Alleen bij nee helpt deze uitleg. Weten we het niet, dan tonen we hem.
  function geweigerd(wat, fout) {
    if (wat === 'plek') return !fout || fout.code === undefined || fout.code === 1;
    if (wat === 'microfoon') return fout === 'not-allowed' || fout === 'service-not-allowed';
    return !!fout && (fout.name === 'NotAllowedError' || fout.name === 'SecurityError');
  }
  var api = { WAT: WAT, toestel: toestel, stappen: stappen, nogNiet: nogNiet, geweigerd: geweigerd };
  if (typeof module === 'object' && module.exports) module.exports = api;
  wortel.LRToestemming = api;
})(typeof window !== 'undefined' ? window : globalThis);
