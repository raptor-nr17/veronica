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
      .replace(/\b(eh|ehm|uh|uhm|euh)\b/g, ' ').replace(/\s+/g, ' ').trim()   // 678/759: haperen telt niet
      .replace(/^((he|hey|hoi|hallo|ok|oke)\s+)?((veronica|jarvis)\b\s*)?/, '').replace(/\s+(veronica|jarvis)$/, '')
      .replace(/\bstop ?al ?les\b/, 'stop alles');   // 678/759: zo schrijft de verstaander het soms aan elkaar
  }
  // 678/766: bij twijfel stoppen. Iets ervoor of erachter ("het wordt heet stop alles", "Ho, stop alles, er brandt iets") stopt ook.
  // Niet: woorden doorgeven (noteer, zeg tegen ...), ernaar vragen, of "niet" vlak bij de opdracht zelf.
  const CITEER = /^(noteer|onthoud|schrijf|zoek|(zeg|vraag) (tegen|aan|dat))\b/;
  const VRAGEND = /^(wat|hoe|wanneer) (doet|doen|is|betekent|gebeurt|werkt|als)\b|^waarom (stop|doet|is|zou|werkt|gebeurt)\b/;
  const NIET_STOP = /\b(niet|geen|nooit) (de |het )?(stop alles|alles stop|alles stoppen|noodstop)\b|\bstop (niet|nooit) alles\b|\b(stop alles|alles stop|alles stoppen|stop met alles|noodstop) (niet|nooit)( doen)?$/;
  const BEVEL = '(stop alles|alles stop|stop met alles|stop alle telefoons)';   // de gebiedende vorm; "alles stoppen" is te vaak gewone praat
  const kaalVan = (t) => t.replace(TUSSEN, ' ').replace(/\s+/g, ' ').trim();
  // hoogstens vijf woorden, en het begint of eindigt op de opdracht ("stop nu alles" telt ook)
  function kort(t) {
    if (!t || t.split(' ').length > 5 || ANDERS.test(t)) return false;
    if (/\balles uit nu\b/.test(t)) return true;
    const kaal = kaalVan(t);
    return BEGIN.test(kaal) || EIND.test(kaal);
  }
  function isStopAlles(tekst) {
    const t = schoon(tekst);
    if (!t) return false;
    if (kort(t)) return true;
    if (CITEER.test(t)) return false;
    // een los zinsdeel ("..., stop alles, ..." of "... en stop alles")
    const delen = String(tekst).split(/[.,!?;:]+/).map(schoon).filter(Boolean);
    if (delen.length > 1 && delen.some((d) => kort(d) && !VRAGEND.test(d)) && !VRAGEND.test(t)) return true;
    if (delen.length > 1 && delen.slice(1).some((d) => kort(d))) return true;   // "Wat doet hij nou? Stop alles!"
    if (t.split(/\ben (?:dan )?/).length > 1 && t.split(/\ben (?:dan )?/).some((d) => new RegExp(`^${BEVEL}$`).test(kaalVan(d.trim())))) return true;
    if (t.split(' ').length > 10 || VRAGEND.test(t) || NIET_STOP.test(t)) return false;
    const kaal = kaalVan(t);
    return new RegExp(`\\b${BEVEL}$`).test(kaal) || new RegExp(`^${BEVEL}(?! (wat|dat|die|van|met|behalve|tot)\\b)`).test(kaal);
  }
  // 678/766: over "stop alles" praten is geen opdracht, dus ook geen "noodstop, ja of nee?". Alleen als het duidelijk is.
  function geenStop(tekst) {
    const t = schoon(tekst);
    return !!t && !isStopAlles(tekst) && (VRAGEND.test(t) || (NIET_STOP.test(t) && !/^(nee|ja|ho)\b/.test(t)));
  }
  // alleen zwijgen
  // 678/759: ook haperend en beleefd ("eh, stil maar", "stop stop", "genoeg, je kunt nu stil zijn"). Alleen de HELE zin.
  function isStil(tekst) {
    const t = schoon(tekst).replace(/\b(nou|nu|even|maar|hoor|toch|alsjeblieft|graag)\b/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b([a-z]+)( \1\b)+/g, '$1');
    return /^(stop|genoeg|(genoeg )?stil|wees stil|zwijg|houd? op|houd? je mond|(genoeg )?je (kunt|mag) stil zijn)$/.test(t);
  }
  return { isStopAlles, isStil, geenStop };
}));
