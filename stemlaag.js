// stemlaag.js -- 678/390 (13 dec, eigenaar: "een stemlaag waarbij de lokale AI uit gesproken Nederlands zelf begrijpt wat ik wil en het
// juiste apparaat de juiste actie laat doen ... zonder dat ik een knop of menu nodig heb"). Uitleg: docs/stemlaag.md.
// DE OPDRACHTENTABEL: een kleine, vaste lijst met acties per apparaat. Eerst de vaste herkenning; past die niet en gaat de zin over een
// apparaat, dan kiest de lokale AI een actie UIT DEZE TABEL (JSON). Wat niet in de tabel staat wordt weggegooid. De AI voert nooit zelf
// iets uit: dat doet de app met een knop die er al was. Puur rekenen: geen netwerk, geen opslag, geen klok.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak(require('./stopalles.js'));
  else wortel.Stemlaag = maak(wortel.StopAlles);
}(typeof self !== 'undefined' ? self : this, function (SA) {
  'use strict';
  const ROLLEN = ['brein', 'bibliothecaris', 'verdeler', 'controle'];
  const STEKKERS = ['lader', 'ventilator'];
  const STANDEN = ['aan', 'uit', 'automatisch'];
  const ARTEMIS = ['start', 'stop', 'status'];

  // vraag: 'nee' = meteen doen; 'ja' = eerst ja of nee met de stem (breekt iets af of is niet zomaar terug te draaien).
  // args: per parameter de toegestane waarden (een lijst) of 'tekst' / 'telefoon' (vrij, maar wel gecontroleerd).
  const ACTIES = [
    { id: 'stop-alles', apparaat: 'alles', uitleg: 'alles meteen pauzeren', testzin: 'Stop alles.', vraag: 'nee', args: {},
      vast: { exec: (t) => (SA.isStopAlles(t) ? [t] : null) } },   // 678/648d: de ene regel van stopalles.js; het losse woord "noodstop" vraagt eerst ja (645)
    { id: 'pantser-aan', apparaat: 'pantser', uitleg: 'het pantser aanzetten (de telefoons gaan werken)', testzin: 'Zet het pantser aan.', vraag: 'nee', args: {},
      vast: /^(zet )?(het )?(pantser|rek) aan( zetten)?$/ },
    { id: 'pantser-uit', apparaat: 'pantser', uitleg: 'het pantser uitzetten (de telefoons rusten)', testzin: 'Zet het pantser uit.', vraag: 'nee', args: {},
      vast: /^(zet )?(het )?(pantser|rek) uit( zetten)?$/ },
    { id: 'stand', apparaat: 'pantser', uitleg: 'vertellen hoe het rek ervoor staat', testzin: 'Hoe staat het rek ervoor?', vraag: 'nee', args: {},
      vast: /^(hoe staat|hoe gaat het met|wat is de stand van) (het )?(rek|pantser|de telefoons)( ervoor| erbij)?$/ },
    { id: 'wek', apparaat: 'telefoons', uitleg: 'de telefoons wakker maken en oproepen', testzin: 'Maak de telefoons wakker.', vraag: 'nee', args: {},
      vast: /^(maak|wek) (de |alle )?telefoons( wakker)?$|^roep (de |alle )?telefoons op$/ },
    { id: 'herstart-rol', apparaat: 'rol', uitleg: 'een rol opnieuw starten', testzin: 'Start het brein opnieuw.', vraag: 'ja', args: { rol: ROLLEN },
      vast: /^(herstart|start) (het |de )?(brein|bibliothecaris|verdeler|controle)( opnieuw)?$/, uit: (m) => ({ rol: m[3] }) },
    { id: 'stekker', apparaat: 'stekker', uitleg: 'de lader of de ventilator aan, uit of automatisch', testzin: 'Zet de ventilator aan.', vraag: 'nee',
      args: { stekker: STEKKERS, stand: STANDEN },
      vast: /^(zet |doe )?(de )?(lader|ventilator) (aan|uit|automatisch|op automatisch)$/, uit: (m) => ({ stekker: m[3], stand: m[4].replace('op ', '') }) },
    { id: 'jarvis-aan', apparaat: 'jarvis', uitleg: 'JARVIS aanzetten op een telefoon', testzin: 'Zet JARVIS aan op de Cat.', vraag: 'nee', args: { telefoon: 'telefoon' },
      vast: /^(zet )?jarvis aan op (de |het )?(.+)$/, uit: (m) => ({ telefoon: m[3] }) },
    { id: 'artemis', apparaat: 'artemis', uitleg: 'ARTEMIS starten, stoppen of de status geven', testzin: 'Start ARTEMIS.', vraag: 'alleen-stop', args: { doe: ARTEMIS },
      vast: /^(start|stop) artemis$|^(status|stand) (van )?artemis$|^artemis (starten|stoppen|status)$/,
      uit: (m) => ({ doe: /stop/.test(m[0]) ? 'stop' : /start/.test(m[0]) ? 'start' : 'status' }) },
    { id: 'bots-stand', apparaat: 'bots', uitleg: 'vertellen hoe de papieren bots ervoor staan', testzin: 'Hoe staan de bots?', vraag: 'nee', args: {},
      vast: /^(hoe staan|hoe gaat het met|stand van) (de )?(bots|trader|handelsbots)( ervoor)?$/ },
    { id: 'logboek', apparaat: 'veronica', uitleg: 'het logboek van de stem voorlezen', testzin: 'Lees het logboek voor.', vraag: 'nee', args: {},
      vast: /^(lees )?(het |mijn )?logboek( voor| voorlezen)?$|^wat heb je gedaan$/ },
    { id: 'claude', apparaat: 'claude', uitleg: 'een opdracht doorgeven aan Claude Code', testzin: 'Zeg tegen Claude: maak de tests groen.', vraag: 'nee', args: { tekst: 'tekst' },
      vast: /^(zeg (tegen|aan) claude|vraag (aan )?claude|claude moet)\s*(dat\s+)?(.+)$/, uit: (m) => ({ tekst: m[5] }) },
  ];
  const PER_ID = Object.fromEntries(ACTIES.map((a) => [a.id, a]));

  // NOOIT met de stem: wachtwoorden, codes, betalen, bestellen, bankzaken. Letterlijke regel van de eigenaar.
  const GEVOELIG = /\b(wachtwoord|wachtwoorden|password|pincode|pin code|pin|inlogcode|inloggen|log in|verificatiecode|toegangscode|code van de bank|iban|rekeningnummer|creditcard|bankpas|betaal|betalen|betaling|overmaken|overboeken|tikkie|ideal|koop|kopen|bestel|bestellen|bankzaken|seed ?phrase|herstelzin|api ?sleutel|apisleutel|token|euro|euros|eur|geld)\b|\bmaak\b.*\bover\b(?!.*\b(telefoon|telefoons|pantser|rek|stekker|lader|ventilator)\b)/;

  // Woorden die laten zien dat een zin over een apparaat gaat: alleen dan vragen we de AI (anders is het een gewone vraag).
  const APPARAATWOORD = /\b(pantser|rek|telefoon|telefoons|stekker|lader|ventilator|artemis|jarvis|veronica|bot|bots|trader|claude|brein|bibliothecaris|verdeler|controle|logboek|console)\b/;

  function schoon(tekst) {
    return String(tekst || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[.,!?;:"]/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/^(he|hey|hoi|hallo|ok|oke)?\s*(veronica|jarvis)\b\s*/, '').replace(/^(wil je|kun je|kan je|graag|alsjeblieft)\s+/, '')
      .replace(/\s+(alsjeblieft|graag|even)$/, '').replace(/\s+even\s+/g, ' ').trim();
  }
  function gevoelig(tekst) { return GEVOELIG.test(schoon(tekst)); }

  // De vaste herkenning -> { id, args, bron: 'vast' } of null.
  function vast(tekst) {
    const t = schoon(tekst);
    if (!t) return null;
    for (const a of ACTIES) {
      const m = a.vast.exec(t);
      if (m) { const args = a.uit ? a.uit(m) : {}; const k = controleer({ id: a.id, args }); if (k) return Object.assign(k, { bron: 'vast' }); }
    }
    return null;
  }
  // 678/648b: RUIM BEGRIJPEN naast de strenge regels. Vulwoorden eruit; apparaat en stand mogen ergens in een korte zin staan. Alleen voor
  // acties die niets stuk maken (pantser, stekker, stand, wek, bots, logboek). Een vraag, een ontkenning of een opdracht aan iets anders doet niets.
  const VULWOORD = /\b(maar|eens|nu|dan|toch|gewoon|even|hoor|mag|kan|moet|wil|kun je|kan je|wil je|ik|graag|alsjeblieft)\b/g;
  const VRAAGBEGIN = /^(is|staat|staan|ging|gaat|was|waren|doet|doen|werkt|komt|heb|heeft|zijn|waarom|wat|hoe|hoeveel|wanneer|waar|wie|welke)\b/;
  const NIET_VOOR_ONS = /^(noteer|onthoud|zeg|vraag|zoek|schrijf|stel)\b|\b(niet|geen|nooit|als|claude|waarom|wanneer)\b/;
  function los(tekst) {
    const t = schoon(tekst).replace(VULWOORD, ' ').replace(/\s+/g, ' ').trim();
    if (!t || t.split(' ').length > 9) return null;
    const doe = (id, args) => ({ id, args: args || {} });
    // de vragen die we zelf beantwoorden
    if (/^(hoe (staan|staat|is|zijn|warm zijn|warm is|gaat het met)|wat is de stand van) .*\b(rek|pantser|telefoons)\b( ervoor| erbij)?$/.test(t)) return doe('stand');
    if (/^(wat doen|hoe staan|hoe gaat het met|status van|stand van) (de )?(bots|trader|handelsbots)( ervoor)?$/.test(t)) return doe('bots-stand');
    if (NIET_VOOR_ONS.test(t) || VRAAGBEGIN.test(t)) return null;
    if (/\blees\b.*\blogboek\b/.test(t)) return doe('logboek');
    if (/\b(wek|wakker|roep)\b/.test(t) && /\btelefoons\b/.test(t)) return doe('wek');
    // de stand staat achteraan ("... mag aan", "doe het rek uit"): zo is "haal het uit het rek" geen opdracht
    const m = /\b(aan|uit|automatisch|aanzetten|uitzetten)( zetten| doen)?$/.exec(t);
    if (!m || (t.match(/\b(aan|uit|automatisch|aanzetten|uitzetten)\b/g) || []).length !== 1) return null;
    const stand = m[1].replace('zetten', '');
    const stekkers = STEKKERS.filter((x) => new RegExp(`\\b${x}\\b`).test(t));
    if (stekkers.length) return stekkers.length === 1 ? doe('stekker', { stekker: stekkers[0], stand }) : null;
    if (/\b(pantser|rek)\b/.test(t) && stand !== 'automatisch') return doe(`pantser-${stand}`);
    return null;
  }
  // Mag een actie met deze argumenten? -> een schone actie of null. Elke parameter moet in de tabel staan en een toegestane waarde hebben.
  function controleer(x) {
    if (!x || typeof x !== 'object') return null;
    const a = PER_ID[String(x.id || '')];
    if (!a) return null;
    const args = {}; const in_ = x.args && typeof x.args === 'object' ? x.args : {};
    for (const [k, mag] of Object.entries(a.args)) {
      let v = in_[k];
      if (typeof v !== 'string') return null;
      v = v.toLowerCase().trim().slice(0, mag === 'tekst' ? 2000 : 40);
      if (Array.isArray(mag)) { if (!mag.includes(v)) return null; }
      else if (mag === 'telefoon') { if (!/^[a-z0-9 ._-]{1,40}$/.test(v)) return null; }
      else if (mag === 'tekst') { v = String(in_[k]).trim().slice(0, 2000); if (!v) return null; }
      args[k] = v;
    }
    for (const k of Object.keys(in_)) if (!(k in a.args)) return null;   // een onbekende parameter = verdacht, weg
    return { id: a.id, args };
  }
  // 678/648b: de AI alleen nog als er echt een apparaatwoord staat en het geen vraag is (een vraag gaat meteen naar het brein).
  function kandidaat(tekst) { const t = schoon(tekst); return !!t && APPARAATWOORD.test(t) && !VRAAGBEGIN.test(t); }

  // De vraag aan de lokale AI: alleen de tabel, alleen JSON terug.
  function aiVraagTekst(tekst) {
    const lijst = ACTIES.map((a) => {
      const p = Object.entries(a.args).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join('|') : v === 'tekst' ? 'vrije tekst' : 'naam van een telefoon'}`).join(', ');
      return `- ${a.id}: ${a.uitleg}${p ? ` (${p})` : ''}. Voorbeeld: "${a.testzin}"`;
    }).join('\n');
    return 'Je zet een gesproken Nederlandse zin om naar EEN actie uit deze lijst, of naar "geen" als de zin een gewone vraag is.\n'
      + `Acties:\n${lijst}\n`
      + 'Antwoord ALLEEN met JSON op een regel: {"actie":"<id of geen>","args":{...},"zeker":<0 tot 1>}. Verzin geen actie die niet in de lijst staat.\n'
      + `Zin: "${String(tekst || '').slice(0, 300)}"`;
  }
  // Het antwoord van de AI -> { id, args, zeker, bron: 'ai' }, { id: 'geen' } of null (onbruikbaar).
  function uitAI(antwoord) {
    const s = String(antwoord || '');
    const m = /\{[\s\S]*\}/.exec(s);
    if (!m) return null;
    let d; try { d = JSON.parse(m[0]); } catch (e) { return null; }
    if (!d || typeof d !== 'object') return null;
    if (d.actie === 'geen') return { id: 'geen' };
    const k = controleer({ id: d.actie, args: d.args || {} });
    if (!k) return null;
    const zeker = typeof d.zeker === 'number' && d.zeker >= 0 && d.zeker <= 1 ? d.zeker : 0;
    return Object.assign(k, { zeker, bron: 'ai' });
  }
  // Moet er eerst ja of nee gevraagd worden?
  function moetVragen(x) {
    const a = PER_ID[x && x.id]; if (!a) return true;
    if (a.vraag === 'ja') return true;
    if (a.vraag === 'alleen-stop' && x.args && x.args.doe === 'stop') return true;
    if (x.bron === 'ai' && !(x.zeker >= 0.8)) return true;
    return false;
  }
  function omschrijf(x) {
    const a = x.args || {};
    switch (x.id) {
      case 'stop-alles': return 'alles stoppen';
      case 'pantser-aan': return 'het pantser aanzetten';
      case 'pantser-uit': return 'het pantser uitzetten';
      case 'stand': return 'vertellen hoe het rek ervoor staat';
      case 'wek': return 'de telefoons wakker maken';
      case 'herstart-rol': return `de rol ${a.rol} opnieuw starten`;
      case 'stekker': return `de ${a.stekker} ${a.stand === 'automatisch' ? 'op automatisch zetten' : `${a.stand}zetten`}`;
      case 'jarvis-aan': return `JARVIS aanzetten op ${a.telefoon}`;
      case 'artemis': return a.doe === 'status' ? 'de status van ARTEMIS geven' : `ARTEMIS ${a.doe === 'start' ? 'starten' : 'stoppen'}`;
      case 'bots-stand': return 'vertellen hoe de bots ervoor staan';
      case 'logboek': return 'het logboek voorlezen';
      case 'claude': return 'een opdracht doorgeven aan Claude Code';
      default: return x.id;
    }
  }
  function vraagZin(x) { return `Bedoelt u: ${omschrijf(x)}?`; }
  const WEIGER_ZIN = 'Dat doe ik niet met de stem: wachtwoorden, codes, betalen en bankzaken gaan nooit via spraak. Doe dat zelf op het scherm.';
  // Een regel voor het logboek (alleen wat nodig is; een Claude-tekst ingekort).
  function logRegel(t, zin, x, uitkomst) {
    const args = Object.assign({}, (x && x.args) || {}); if (args.tekst) args.tekst = String(args.tekst).slice(0, 80);
    return { t, zin: String(zin || '').slice(0, 160), actie: x ? x.id : null, args, bron: x ? x.bron || null : null, uitkomst: String(uitkomst || '').slice(0, 160) };
  }
  function logZin(r) {
    const tijd = new Date(r.t); const hh = String(tijd.getHours()).padStart(2, '0'); const mm = String(tijd.getMinutes()).padStart(2, '0');
    return `Om ${hh}:${mm}: ${r.actie ? omschrijf({ id: r.actie, args: r.args }) : 'niets'}${r.bron === 'ai' ? ' (begrepen door de lokale AI)' : ''}. ${r.uitkomst}`.trim();
  }
  // Het hele besluit, zonder de AI: -> { soort: 'weiger' | 'stop' | 'actie' | 'ai' | 'vraag-gewoon', actie? }
  function plan(tekst) {
    if (gevoelig(tekst)) return { soort: 'weiger' };
    const l = vast(tekst) ? null : los(tekst);
    const v = vast(tekst) || (l && Object.assign(controleer(l), { bron: 'vast' }));
    if (v && v.id === 'stop-alles') return { soort: 'stop', actie: v };
    if (v) return { soort: 'actie', actie: v };
    if (kandidaat(tekst)) return { soort: 'ai' };
    return { soort: 'vraag-gewoon' };
  }
  return { ACTIES, PER_ID, ROLLEN, GEVOELIG, schoon, gevoelig, vast, los, controleer, kandidaat, aiVraagTekst, uitAI, moetVragen, omschrijf, vraagZin, WEIGER_ZIN, logRegel, logZin, plan };
}));
