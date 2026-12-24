// stopalles.js -- 678/648d (stuk 4): DE ENE REGEL voor "stop alles" met de stem. "Stop alles" pauzeert altijd meteen, zonder vraag en
// zonder wekwoord. Alleen zwijgen ("stop", "stil") is iets anders: dat zet niets uit. Puur rekenen: geen netwerk, opslag of klok.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.StopAlles = maak();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const KERN = '(stop alles|alles stop|alles stoppen|stop met alles|stop alle telefoons|alles uit nu)';
  const BEGIN = new RegExp(`^${KERN}\\b`), EIND = new RegExp(`\\b${KERN}$`);
  // wie zo begint, vraagt ernaar, ontkent het of geeft de woorden door: geen noodstop
  const ANDERS = /^(noteer|onthoud|schrijf|zoek|zeg|vraag|wat|hoe|waarom|wanneer|moet|is|als|niet)\b|\b(niet|geen|nooit)\b/;
  const TUSSEN = /\b(nu|maar|nee|even|hoor|toch|ook|meteen|direct|alsjeblieft)\b/g;
  function schoon(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.,!?;:"]/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/^((he|hey|hoi|hallo|ok|oke)\s+)?((veronica|jarvis)\b\s*)?/, '').replace(/\s+(veronica|jarvis)$/, '');
  }
  // hoogstens vijf woorden, en het begint of eindigt op de opdracht ("stop nu alles" telt ook)
  function isStopAlles(tekst) {
    const t = schoon(tekst);
    if (!t || t.split(' ').length > 5) return false;
    if (/\balles uit nu\b/.test(t)) return !ANDERS.test(t);
    const kaal = t.replace(TUSSEN, ' ').replace(/\s+/g, ' ').trim();
    return !ANDERS.test(t) && (BEGIN.test(kaal) || EIND.test(kaal));
  }
  // alleen zwijgen
  function isStil(tekst) { return /^(stop|stop maar|genoeg|genoeg stil maar|stil|stil maar|wees stil|zwijg|hou op|houd op)$/.test(schoon(tekst)); }
  return { isStopAlles, isStil };
}));
