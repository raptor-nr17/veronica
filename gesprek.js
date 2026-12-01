// gesprek.js -- 678/153 (1 dec, eigenaar: "een gesprekscherm in Veronica waarmee ik met het lokale brein kan praten, met het antwoord woord
// voor woord in beeld"). Dit bestand REKENT alleen: het leest de stroom van de console (/brein/chat met stroom: true) en zet de berichten
// klaar. Geen DOM, geen opslag, geen eigen adres: de vraag gaat met de fetch van Veronica naar het adres dat Veronica geeft (ARTEMIS op deze
// computer), dus ook langs Vol lokaal en de LNA-regels.
//
// De stroom van de console: regels "data: {...}" met een lege regel ertussen.
//   {"d": "stukje"}                      -- een stukje zichtbare tekst (het denkblok heeft de console er al uit gehaald)
//   {"eind": 200, "antwoord": {...}}     -- het slotbericht: het DEFINITIEVE antwoord na alle nacontroles (herhaling, opzoeken, vertalen,
//                                           de code-controle). Wijkt het af van wat er stroomde, dan vervangt het de stroom ("verbeterd").
// Kwam er geen stroom (de console antwoordde in een keer: de rekenhulp, de verdeler, een invaller, of een oude console), dan is het
// gewoon JSON -- dan staat het antwoord er in een keer, en dat zeggen we niet anders dan het is.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.Gesprek = maak();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const MAX_BEURTEN = 8, MAX_TEKENS = 3000;

  function lezer() {
    let rest = '';
    return {
      voeg(brok) {
        rest += String(brok);
        const blokken = rest.split(/\r?\n\r?\n/);
        rest = blokken.pop();
        const uit = [];
        for (const b of blokken) {
          for (const r of b.split(/\r?\n/)) {
            const m = /^data:\s?(.*)$/.exec(r);
            if (!m) continue;
            try { const d = JSON.parse(m[1]); if (d && typeof d === 'object') uit.push(d); } catch (e) { /* half bericht: overslaan */ }
          }
        }
        return uit;
      },
    };
  }

  // De berichten voor het brein: de rol, de laatste beurten (hoogstens acht, samen hoogstens 3000 tekens: een kleine telefoon sluit grote
  // verzoeken af) en de nieuwe vraag. Zelfde grenzen als breinVraag in veronica.js.
  function berichten(rol, geschiedenis, vraag) {
    const g = (Array.isArray(geschiedenis) ? geschiedenis : []).filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').slice(-MAX_BEURTEN);
    while (g.length && g.reduce((n, m) => n + m.content.length, 0) > MAX_TEKENS) g.shift();
    return [{ role: 'system', content: String(rol || '') }].concat(g, [{ role: 'user', content: String(vraag || '').slice(0, 4000) }]);
  }

  // Het denkblok mag nooit in beeld (ook niet als de console het niet wegfilterde).
  const zonderDenken = (t) => String(t || '').replace(/<think>[\s\S]*?<\/think>/g, '').replace(/<think>[\s\S]*$/, '').trim();

  // vraag({ fetch, url, lijf, signal, opStuk }) -> { tekst, gestroomd, verbeterd, antwoord, status }
  //   opStuk(tekstTotNu, stukje) wordt aangeroepen bij elk stukje dat binnenkomt.
  async function vraag(o) {
    const r = await o.fetch(o.url, Object.assign({ method: 'POST', cache: 'no-store', signal: o.signal, headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(Object.assign({}, o.lijf, { stroom: true })) }, o.extra || {}));
    const soort = String((r.headers && r.headers.get && r.headers.get('content-type')) || '');
    if (!/event-stream/.test(soort) || !r.body || !r.body.getReader) {
      let a = {}; try { a = await r.json(); } catch (e) { a = {}; }
      return { tekst: r.ok ? zonderDenken(a.tekst) : '', gestroomd: false, verbeterd: false, antwoord: a, status: r.status };
    }
    const lees = r.body.getReader(), dec = new TextDecoder(), l = lezer();
    let gestroomd = '', slot = null;
    for (;;) {
      const { value, done } = await lees.read();
      if (done) break;
      for (const ev of l.voeg(dec.decode(value, { stream: true }))) {
        if (typeof ev.d === 'string' && ev.d) { gestroomd += ev.d; if (o.opStuk) o.opStuk(zonderDenken(gestroomd), ev.d); }
        if (typeof ev.eind === 'number') slot = ev;
      }
    }
    for (const ev of l.voeg(dec.decode() + '\n\n')) if (typeof ev.eind === 'number') slot = ev;
    const a = (slot && slot.antwoord && typeof slot.antwoord === 'object') ? slot.antwoord : {};
    const status = slot ? slot.eind : 0;
    const eind = status === 200 ? zonderDenken(a.tekst) : '';
    const tekst = eind || (status ? '' : zonderDenken(gestroomd));   // zonder slotbericht (de verbinding brak): wat er stroomde, eerlijk als "afgebroken"
    const verbeterd = !!(eind && zonderDenken(gestroomd) && eind !== zonderDenken(gestroomd));
    return { tekst, gestroomd: true, verbeterd, antwoord: a, status, afgebroken: !slot };
  }

  return { lezer, berichten, vraag, zonderDenken, MAX_BEURTEN, MAX_TEKENS };
});
