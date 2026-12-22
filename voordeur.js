// voordeur.js -- G2 stap 6 (16 dec): de ENE regel voor de stand van het beginscherm, op elk toestel hetzelfde.
// JARVIS (het lichtje van het stem-scherm) en Veronica (de levende vorm) vragen allebei deze regel; elk geeft de feiten die hij
// kent, en wat hij niet kent laat hij weg (geen feit = niet waar). Volgorde: praten gaat voor luisteren, luisteren voor denken,
// denken voor bezig, en een probleem (ook: uitgezet) alleen als er verder niets gebeurt. Puur rekenen: geen DOM, geen klok, geen netwerk.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.Voordeur = maak();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const STANDEN = ['praat', 'luistert', 'denkt', 'bezig', 'probleem', 'rust'];
  // feiten: { praat, luistert, denkt, bezig, probleem, uit } -- alleen true telt
  function stand(f) {
    f = f || {};
    if (f.praat === true) return 'praat';
    if (f.luistert === true) return 'luistert';
    if (f.denkt === true) return 'denkt';
    if (f.bezig === true) return 'bezig';
    if (f.uit === true || f.probleem === true) return 'probleem';
    return 'rust';
  }
  const UIT_ZIN = 'Ik sta uit. Zeg niets; tik op Meer om me aan te zetten.';
  // De zin onder het licht. o: { uit, wekwoord, denktTekst } -- een app met een eigen statuszin gebruikt die voor de rest.
  function zin(st, o) {
    o = o || {};
    if (o.uit === true) return UIT_ZIN;
    if (st === 'praat') return '';
    if (st === 'luistert') return 'Ik luister…';
    if (st === 'denkt') return typeof o.denktTekst === 'string' ? o.denktTekst : 'Ik denk na…';
    return o.wekwoord === true ? 'Zeg "JARVIS" of tik op het licht.' : 'Tik op het licht om te praten.';
  }
  return { STANDEN, stand, zin, UIT_ZIN };
}));
