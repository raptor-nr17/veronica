// spraakopdrachten.js -- 678/327 (11 dec, eigenaar: "met de stem alles kunnen aansturen ... maak de lijst uitbreidbaar").
// DE ENE LIJST met wat je tegen Veronica of JARVIS kunt zeggen. Byte-gelijk in tools/veronica en in JARVIS (www/): dezelfde zin doet
// op beide hetzelfde. Een nieuwe wens = EEN regel in OPDRACHTEN (een id, woorden die hem herkennen, een korte uitleg voor "wat kun je")
// en een afhandeling in de app die hem uitvoert. Wat niet herkend wordt is een gewone vraag (naar het brein, of eerst lokaal zoeken).
// Puur rekenen: geen netwerk, geen opslag, geen klok.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.Spraakopdrachten = maak();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const ROLLEN = ['brein', 'bibliothecaris', 'verdeler', 'controle'];
  // Volgorde = voorrang: de eerste die past wint. `arg` haalt wat erachter staat (de zoekterm, de notitie, de rol, de naam).
  const OPDRACHTEN = [
    { id: 'help', uitleg: 'zeggen wat je tegen me kunt zeggen',
      woorden: /^(wat kun je|wat kan je|welke opdrachten|help|hulp|wat kan ik (zeggen|vragen))\b/ },
    { id: 'pantser', uitleg: 'hoe het pantser erbij staat',
      woorden: /\b(hoe staat|hoe gaat het met|stand van|hoe is)\b.*\b(pantser|rek|telefoons)\b|^(pantser|status|stand)$/ },
    { id: 'bouw', uitleg: 'wat er met de bouw aan de hand is',
      woorden: /\b(hoe staat|wat is er met|hoe gaat het met|stand van)\b.*\bbouw\b|^(de )?bouw$/ },
    { id: 'herstart-rol', uitleg: 'een rol opnieuw starten, bijvoorbeeld "start het brein opnieuw"',
      woorden: /\b(herstart|start .* opnieuw|opnieuw starten)\b/, arg: (t) => ROLLEN.find((r) => t.includes(r)) || '' },
    { id: 'wek', uitleg: 'de telefoons wakker maken of oproepen',
      woorden: /\b(wek|maak .* wakker|roep .* op|oproepen)\b/, arg: (t) => (/\b(?:wek|maak)\s+(.+?)(?:\s+wakker)?$/.exec(t) || [])[1] || '' },
    { id: 'toevoegen', uitleg: 'een telefoon aan het pantser toevoegen',
      woorden: /\b(voeg|zet)\b.*\b(toe|erbij)\b.*\b(pantser|rek)\b|\bnieuwe telefoon\b/ },
    { id: 'notitie', uitleg: 'een notitie maken, bijvoorbeeld "noteer: brood kopen"',
      woorden: /^(noteer|maak een notitie|schrijf op|onthoud)\b/, arg: (t) => t.replace(/^(noteer|maak een notitie|schrijf op|onthoud)\b\s*(dat\s+)?/, '').trim() },
    { id: 'voorlees', uitleg: 'het laatste antwoord nog eens voorlezen',
      woorden: /^(lees (het |dat )?(nog eens |opnieuw )?voor|herhaal( dat)?|nog een keer|zeg (het|dat) nog eens)$/ },
    { id: 'zoek', uitleg: 'lokaal zoeken, bijvoorbeeld "zoek de vuurtoren"',
      woorden: /^(zoek( op| naar)?|wat weet je (over|van)|vind)\b/, arg: (t) => t.replace(/^(zoek( op| naar)?|wat weet je (over|van)|vind)\b\s*/, '').trim() },
    { id: 'stil', uitleg: 'stil zijn (stoppen met praten)',
      woorden: /^(stil|stop|hou je mond|zwijg|genoeg|klaar)$/ },
  ];
  function schoon(tekst) {
    return String(tekst || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[.,!?;:]/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/^(he|hey|hoi|hallo|ok|oke)?\s*(veronica|jarvis)\b\s*/, '').trim();
  }
  // -> { id, arg, tekst } of null (= een gewone vraag)
  function herken(tekst) {
    const t = schoon(tekst);
    if (!t) return null;
    for (const o of OPDRACHTEN) {
      if (o.woorden.test(t)) return { id: o.id, arg: o.arg ? o.arg(t) : '', tekst: t };
    }
    return null;
  }
  // "Wat kun je?": een korte, voorleesbare zin.
  function hulpZin() {
    const l = OPDRACHTEN.filter((o) => o.id !== 'help').map((o) => o.uitleg);
    return `Je kunt me vragen: ${l.slice(0, -1).join(', ')} en ${l[l.length - 1]}. En verder alles wat je wilt weten.`;
  }
  return { OPDRACHTEN, ROLLEN, herken, hulpZin, schoon };
}));
