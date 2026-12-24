// Luisterroute (proef), 678/627: een gesproken opdracht onderweg. Rekent alleen: van wat de browser verstond naar een van de vaste opdrachten. De HELE zin moet
// kloppen ("stop met de muziek" is geen "stop"); iets anders is geen opdracht, en dat zeggen we eerlijk. Er is er geen die een rit stopt of iets verstuurt.
(function (wortel) {
  'use strict';
  // Elke taal door elkaar: wie de app in het Duits heeft mag ook "stop" zeggen. Geen zin staat er twee keer in.
  var ZINNEN = {
    stil: ['stop', 'stoppen', 'stop maar', 'stil', 'wees stil', 'stil maar', 'hou op', 'houd op', 'hou je mond', 'stopp', 'halt', 'still', 'ruhe', 'sei still', 'hör auf', 'quiet', 'be quiet', 'silence', 'stop talking', 'stop met praten'],
    ander: ['ander verhaal', 'een ander verhaal', 'volgend verhaal', 'volgende verhaal', 'andere geschichte', 'eine andere geschichte', 'nächste geschichte', 'another story', 'other story', 'next story', 'a different story', 'different story'],
    nog: ['nog een keer', 'nog eens', 'nog een keertje', 'opnieuw', 'herhaal', 'zeg het nog een keer', 'noch einmal', 'nochmal', 'noch mal', 'wiederholen', 'again', 'once more', 'one more time', 'repeat', 'say it again', 'repeat that'],
    waar: ['waar ben ik', 'waar zijn we', 'waar ben ik nu', 'waar zijn we nu', 'wo bin ich', 'wo sind wir', 'wo bin ich jetzt', 'where am i', 'where are we', 'where am i now'],
    dit: ['wat is dit', 'wat is hier', 'wat is dat', 'wat zie ik', 'wat zie ik hier', 'was ist das', 'was ist hier', 'was ist das hier', 'what is this', 'whats this', 'what is that', 'whats that', 'what is here'],
    huis: ['naar huis', 'ga naar huis', 'ik wil naar huis', 'breng me naar huis', 'breng mij naar huis', 'thuis', 'nach hause', 'ich will nach hause', 'bring mich nach hause', 'go home', 'take me home', 'home', 'i want to go home'],
    rit: ['stop de rit', 'stop de route', 'beëindig de rit', 'rit stoppen', 'stopp die fahrt', 'fahrt beenden', 'stop the trip', 'end the trip']
  };
  function schoon(t) {
    return String(t || '').toLowerCase().replace(/['’`]/g, '').replace(/[.,!?;:]/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/^(?:h[eé]y?|hallo|hoi|ok|oké|okay) (?:gids |guide )?/, '').replace(/ (?:alsjeblieft|graag|bitte|please)$/, '').trim();
  }
  // `lijst` = wat de browser denkt te horen, de beste eerst. Geeft de naam van de opdracht, of null.
  function kies(lijst) {
    var uit = null;
    (Array.isArray(lijst) ? lijst : [lijst]).some(function (t) {
      var s = schoon(t);
      return !!s && Object.keys(ZINNEN).some(function (k) { if (ZINNEN[k].indexOf(s) >= 0) { uit = k; return true; } return false; });
    });
    return uit;
  }
  // "Wat is dit?": de dichtste plek met een naam, hoogstens `maxM` ver. afstand(a, b) in meters.
  function dichtst(plekken, hier, afstand, maxM) {
    var beste = null;
    (plekken || []).forEach(function (p) { var m = afstand(hier, p); if (m <= maxM && (!beste || m < beste.meter)) beste = { plek: p, meter: m }; });
    return beste;
  }
  var api = { ZINNEN: ZINNEN, DIT_M: 250, schoon: schoon, kies: kies, dichtst: dichtst };
  if (typeof module === 'object' && module.exports) module.exports = api;
  wortel.LROpdracht = api;
})(typeof window !== 'undefined' ? window : globalThis);
