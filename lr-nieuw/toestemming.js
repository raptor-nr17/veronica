// Luisterroute (proef), 678/627: je zei nee, of de browser zegt nee: hoe zet je je plek, je microfoon of je camera weer aan? Rekent alleen: geen scherm en geen
// klok. Het scherm geeft de naam van de browser mee. Een onderdeel voor alle drie, en nooit een venster: het staat onder de zin die zegt wat er mis is.
// De app kan dit niet zelf aanzetten; dat mag alleen de eigenaar van de telefoon.
(function (wortel) {
  'use strict';
  var WAT = {
    plek: { kop: 'Zo zet je je plek aan', naam: 'Locatie', van: 'je plek' },
    microfoon: { kop: 'Zo zet je de microfoon aan', naam: 'Microfoon', van: 'de microfoon' },
    camera: { kop: 'Zo zet je de camera aan', naam: 'Camera', van: 'de camera' },
    precies: { kop: 'Zo zet je precieze locatie aan', naam: 'Precieze locatie', van: 'je precieze plek' }
  };
  // Een iPad zegt dat hij een Mac is, maar een Mac heeft geen scherm om op te tikken.
  function toestel(naam, vingers) {
    var n = String(naam || '');
    return /iPhone|iPad|iPod/.test(n) || (/Macintosh/.test(n) && vingers > 1) ? 'iphone' : /Android/.test(n) ? 'android' : 'computer';
  }
  // 678/703: "precieze locatie" staat ergens anders dan de toestemming zelf: bij de instellingen van de telefoon.
  var PRECIES = { iphone: ['Open Instellingen van je iPhone.', 'Tik op Privacy en beveiliging, dan Locatievoorzieningen, en kies je browser.', 'Zet Exacte locatie aan.'],
    android: ['Open Instellingen van je telefoon.', 'Tik op Apps, kies je browser, dan Machtigingen en Locatie.', 'Zet de precieze locatie aan.'],
    computer: ['Een computer weet zijn plek vaak niet precies.', 'Neem onderweg je telefoon mee.'] };
  function stappen(wat, op) {
    if (wat === 'precies') return PRECIES[op] || PRECIES.computer;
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
