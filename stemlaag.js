// stemlaag.js -- 678/390 (13 dec, eigenaar: "een stemlaag waarbij de lokale AI uit gesproken Nederlands zelf begrijpt wat ik wil en het
// juiste apparaat de juiste actie laat doen ... zonder dat ik een knop of menu nodig heb"). Uitleg: docs/stemlaag.md.
// DE OPDRACHTENTABEL: een kleine, vaste lijst met acties per apparaat. Eerst de vaste herkenning; past die niet en gaat de zin over een
// apparaat, dan mag de VERDELER (678/668, schakelaar, standaard uit) een nummer uit een korte lijst kiezen. Iets anders wordt weggegooid. De AI voert nooit zelf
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

  // 678/654b: zo klinkt een telefoon in een zin ("s10", "s 10", "cat", "cat s75", "... m4 pro", "allemaal"). Of hij bestaat kijkt de code daarna na.
  const TEL = '(alle telefoons|allemaal|[a-z] ?\\d{1,3}|[a-z0-9]+(?: [a-z] ?\\d{1,3})?(?: pro)?)';
  const APPS = ['focus', 'instellingen', 'klok', 'rekenmachine'];   // de camera niet
  const LIDW = '(?:de |het )?';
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
      vast: /^(?:(?:herstart|start) (?:het |de )?(brein|bibliothecaris|verdeler|controle)(?: opnieuw)?|(?:het |de )?(brein|bibliothecaris|verdeler|controle) (?:opnieuw (?:op)?starten|herstarten))$/,
      uit: (m) => ({ rol: m[1] || m[2] }) },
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
    // 678/654: de schermen van het rek. De code voert dit uit via de zoek- en stuurweg van 653 (veronica.js, hoekOpdracht).
    { id: 'schermen', apparaat: 'schermen', uitleg: 'alle schermen van het rek naast elkaar tonen', testzin: 'Toon alle schermen.', vraag: 'nee', args: {},
      vast: /^(toon|open|laat)( me| mij)?( alle)?( de)? (schermen|schermenwand)( van (het rek|de telefoons))?( zien)?$/ },
    { id: 'alles-home', apparaat: 'schermen', uitleg: 'elke rektelefoon naar het beginscherm (Home)', testzin: 'Alles naar Home.', vraag: 'nee', args: {},
      vast: /^(zet |doe )?(alles|allemaal|alle telefoons|alle schermen) (naar )?(home|het beginscherm)$/ },
    { id: 'zoek-telefoons', apparaat: 'schermen', uitleg: 'iets zoeken op alle telefoons', testzin: 'Zoek bootlak op alle telefoons.', vraag: 'nee', args: {},
      vast: /^zoek\b.*\b(alle|elke|iedere) (rek)?telefoons?\b|^zoek\b.*\bop allemaal$/ },
    { id: 'scherm-groot', apparaat: 'schermen', uitleg: 'het scherm van een telefoon groot tonen', testzin: 'Maak de Cat groot.', vraag: 'nee', args: { telefoon: 'telefoon' },
      vast: new RegExp(`^maak ${LIDW}(?!(?:het|dit|dat|alles|letters|tekst|geluid|lettertype|beeld) )${TEL} (?:groot|groter)$`), uit: (m) => ({ telefoon: m[1] }) },
    { id: 'scherm-terug', apparaat: 'schermen', uitleg: 'Terug op een telefoon of op allemaal', testzin: 'Terug op de S10.', vraag: 'nee', args: { telefoon: 'telefoon' },
      vast: new RegExp(`^(?:ga )?terug op ${LIDW}${TEL}$`), uit: (m) => ({ telefoon: m[1] }) },
    { id: 'scherm-verder', apparaat: 'schermen', uitleg: 'verder scrollen op de telefoons', testzin: 'Scroll verder.', vraag: 'nee', args: {},
      vast: new RegExp(`^(?:(?:scroll|scrol)(?: verder| door| naar beneden| omlaag)?(?: op ${LIDW}${TEL})?|verder scrollen)$`) },
    { id: 'app-open', apparaat: 'schermen', uitleg: 'een app uit de vaste lijst openen op een telefoon', testzin: 'Open de klok op de S10.', vraag: 'nee', args: { app: APPS, telefoon: 'telefoon' },
      vast: new RegExp(`^open ${LIDW}(firefox focus|firefox|focus|instellingen|klok|rekenmachine) (?:op|bij) ${LIDW}${TEL}$`),
      uit: (m) => ({ app: m[1].startsWith('firefox') ? 'focus' : m[1], telefoon: m[2] }) },
    { id: 'app-andere', apparaat: 'schermen', uitleg: 'een andere app: dat doe ik niet', testzin: 'Open de camera op de Cat.', vraag: 'nee', args: {},
      vast: /^open (de |het )?.{1,30} op (de |het )?(cat( s ?75)?|[a-z] ?\d{1,3}|[a-z]+ [a-z] ?\d{1,3}( pro)?|alle telefoons|allemaal)$/ },
    { id: 'scherm-lees', apparaat: 'schermen', uitleg: 'voorlezen wat er op een telefoon staat', testzin: 'Lees voor wat er op de S10 staat.', vraag: 'nee', args: { telefoon: 'telefoon' },
      vast: new RegExp(`^(?:lees (?:voor )?wat (?:er )?op ${LIDW}${TEL} staat(?: voor)?|wat staat er op ${LIDW}(cat|[a-z] ?\\d{1,3}))$`), uit: (m) => ({ telefoon: m[1] || m[2] }) },
    // 678/698: "hey open prive hoek", ook getypt (vraagDoe). Alleen het tabblad openen, niets anders; een vraag over de hoek of "niet" past niet.
    { id: 'hoek-open', apparaat: 'veronica', uitleg: 'de privé-hoek openen', testzin: 'Open de privé-hoek.', vraag: 'nee', args: {},
      vast: /^(?:(?:he|hey|hoi|hallo|ok|oke) )?(?:(?:wil|kun|kan) je )?(?:(?:open|toon|start|laat|(?:ga )?naar)(?: me| mij)? (?:de |het |mijn )?(?:prive|privee|private)[ -]?hoek(?:je)?(?: open| openen| zien)?|(?:de |mijn )?(?:prive|privee|private)[ -]?hoek(?:je)? (?:open|openen|open doen|opendoen))(?: (?:alsjeblieft|graag|maar))?$/ },
    { id: 'claude', apparaat: 'claude', uitleg: 'een opdracht doorgeven aan Claude Code', testzin: 'Zeg tegen Claude: maak de tests groen.', vraag: 'nee', args: { tekst: 'tekst' },
      vast: /^(zeg (tegen|aan) claude|vraag (aan )?claude|claude moet)\s*(dat\s+)?(.+)$/, uit: (m) => ({ tekst: m[5] }) },
  ];
  const PER_ID = Object.fromEntries(ACTIES.map((a) => [a.id, a]));

  // NOOIT met de stem: wachtwoorden, codes, betalen, bestellen, bankzaken. Letterlijke regel van de eigenaar.
  const GEVOELIG = /\b(wachtwoord|wachtwoorden|password|pincode|pin code|pin|inlogcode|inloggen|log in|verificatiecode|toegangscode|code van de bank|iban|rekeningnummer|creditcard|bankpas|betaal|betalen|betaling|overmaken|overboeken|tikkie|ideal|koop|kopen|bestel|bestellen|bankzaken|seed ?phrase|herstelzin|api ?sleutel|apisleutel|token|euro|euros|eur|geld)\b|\bmaak\b.*\bover\b(?!.*\b(telefoon|telefoons|pantser|rek|stekker|lader|ventilator)\b)/;

  // Woorden die laten zien dat een zin over een apparaat gaat: alleen dan vragen we de AI (anders is het een gewone vraag).
  const APPARAATWOORD = /\b(scherm|cat|[as] ?\d{2}|pantser|rek|telefoon|telefoons|stekker|lader|ventilator|artemis|jarvis|veronica|bot|bots|trader|schermen|claude|brein|bibliothecaris|verdeler|controle|logboek|console)\b/;

  function schoon(tekst) {
    return String(tekst || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[.,!?;:"]/g, ' ')
      // 678/759: haperen ("eh") en een herhaald woord ("zet zet", "het het") tellen niet
      .replace(/\b(eh|ehm|uh|uhm|euh)\b/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b([a-z]+)( \1\b)+/g, '$1')
      .replace(/^(he|hey|hoi|hallo|ok|oke)?\s*(veronica|jarvis)\b\s*/, '').replace(/^(wil je|kun je|kan je|graag|alsjeblieft)\s+/, '')
      .replace(/\s+(alsjeblieft|graag|even)$/, '').replace(/\s+even\s+/g, ' ').trim();
  }
  // 678/840 (vraag 54): in een NOTITIE mogen boodschappenwoorden ("noteer: brood kopen", "noteer 5 euro voor de markt"). Er wordt alleen iets
  // opgeschreven. "Koop brood voor me" is geen notitie en blijft geweigerd; wachtwoorden, codes, betalen en rekeningen ook in een notitie.
  const NOTITIE = /^(noteer|maak een notitie|schrijf op|onthoud)\b/;
  const BOODSCHAP = /\b(koop|kopen|bestel|bestellen|euro|euros|eur|geld)\b/g;
  function gevoelig(tekst) { const t = schoon(tekst); return GEVOELIG.test(NOTITIE.test(t) ? t.replace(BOODSCHAP, ' ') : t); }

  // 678/791: ALLEEN ZWIJGEN ("zo is het genoeg", "hou maar op met praten"): zet niets uit en stopt geen werk. Alleen de HELE zin.
  // De korte vormen kent stopalles.js al (isStil); "stop alles" blijft daar.
  const ZWIJG = /^((zo is het )?(wel )?genoeg )?(zo is het (wel )?genoeg|(je|u) (kunt|mag) (wel |weer )?(stil zijn|stoppen met praten|ophouden met praten)|(houd?|stop) (op )?met praten)$/;
  function isZwijg(tekst) {
    if (SA.isStil(tekst)) return true;
    return ZWIJG.test(schoon(tekst).replace(/\s+(veronica|jarvis)$/, '').replace(/\b(nou|nu|even|maar|hoor|toch|alsjeblieft|graag)\b/g, ' ').replace(/\s+/g, ' ').trim());
  }

  // 678/708: HET VANGNET. "Niet", "geen" of "nooit" = geen opdracht. Behalve: een boodschap of notitie (de ontkenning hoort bij de tekst),
  // stop alles (liever een keer te veel pauzeren) en zoekwoorden ("zoek accu laadt niet op ...").
  function ontkend(tekst) {
    const t = schoon(tekst);
    if (!t || SA.isStopAlles(tekst) || /^(zeg|vraag|noteer|onthoud|schrijf)\b/.test(t)) return false;
    if (/^(zoek|vind|wat weet je)\b/.test(t)) return /^zoek (niet|geen)\b/.test(t);
    return /\b(niet|geen|nooit)\b/.test(t);
  }

  // De vaste herkenning -> { id, args, bron: 'vast' } of null.
  function vast(tekst) {
    const t = schoon(tekst);
    if (!t || ontkend(tekst)) return null;
    for (const a of ACTIES) {
      const m = a.vast.exec(t);
      if (m) { const args = a.uit ? a.uit(m) : {}; const k = controleer({ id: a.id, args }); if (k) return Object.assign(k, { bron: 'vast' }); }
    }
    return null;
  }
  // 678/648b: RUIM BEGRIJPEN naast de strenge regels. Vulwoorden eruit; apparaat en stand mogen ergens in een korte zin staan. Alleen voor
  // acties die niets stuk maken (pantser, stekker, stand, wek, bots, logboek). Een vraag, een ontkenning of een opdracht aan iets anders doet niets.
  const VULWOORD = /\b(maar|eens|nu|dan|toch|gewoon|even|eventjes|hoor|ook|weer|zou je|kunnen we|mag|kan|moet|wil|willen|kun je|kan je|wil je|ik|graag|alsjeblieft)\b/g;
  // 678/759: ruim begrijpen mag alleen als er NIETS ANDERS in de zin staat. "Hij zei zet de lader uit", "ik zet straks het pantser aan",
  // "volgens mij staat de ventilator aan" of "laat het pantser maar aan" is praten, geen opdracht.
  const RUIM_WOORD = new Set(('zet zetten doe doen schakel de het die deze lader ventilator stekker van pantser rek aan uit automatisch aanzetten uitzetten ' +
    'op alle telefoons wek wakker roep maak lees logboek mijn me mij voor voorlezen').split(' '));
  const VERTELT = /^ik (zet|doe|deed|zette|schakel|ga|heb)\b/;
  const VRAAGBEGIN = /^(is|staat|staan|ging|gaat|was|waren|doet|doen|werkt|komt|heb|heeft|zijn|waarom|wat|hoe|hoeveel|wanneer|waar|wie|welke)\b/;
  const NIET_VOOR_ONS = /^(noteer|onthoud|zeg|vraag|zoek|schrijf|stel)\b|\b(niet|geen|nooit|als|claude|waarom|wanneer)\b/;
  function los(tekst) {
    const t = schoon(tekst).replace(VULWOORD, ' ').replace(/\s+/g, ' ').trim()
      .replace(/^(aan|uit) ?zetten (.+)$/, '$2 $1zetten');   // 759: "aanzetten het pantser"
    if (!t || t.split(' ').length > 9) return null;
    const doe = (id, args) => ({ id, args: args || {} });
    // de vragen die we zelf beantwoorden
    if (/^(hoe (staan|staat|is|zijn|warm zijn|warm is|gaat het met)|wat is de stand van) .*\b(rek|pantser|telefoons)\b( ervoor| erbij)?$/.test(t)) return doe('stand');
    if (/^(wat doen|hoe staan|hoe gaat het met|status van|stand van) (de )?(bots|trader|handelsbots)( ervoor)?$/.test(t)) return doe('bots-stand');
    if (NIET_VOOR_ONS.test(t) || VRAAGBEGIN.test(t) || VERTELT.test(schoon(tekst)) || !t.split(' ').every((w) => RUIM_WOORD.has(w))) return null;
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
  // 678/668: opdracht of vraag? Alleen een opdracht over een apparaat mag naar de verdeler; die wacht nooit op het brein. Een vraag gaat de gewone weg.
  const OPDRACHTBEGIN = /^(zet|doe|schakel|start|stop|herstart|sluit|open|wek|roep|toon|laat|haal|breng|druk|tik|veeg|klik|scroll|scrol|geef|ga|zorg|wis|vergroot|verklein|maak(?! (een|me|mij)\b))\b/;
  const OPDRACHTEIND = /\b(aan|uit|aanzetten|uitzetten|starten|stoppen|zetten|doen|openen)$/;
  const BELEEFD = /\b(kun je|kan je|wil je|zou je|ik wil|mag|moet)\b/i;
  const TOCH_VRAAG = /\b(uitleggen|vertellen|weet|weten|hoeveel|waarom|hoe)\b|\bwat (is|doet|zijn|een)\b/;
  function isOpdrachtZin(tekst) {
    const t = schoon(tekst);
    return !!t && !TOCH_VRAAG.test(t) && (OPDRACHTBEGIN.test(t) || OPDRACHTEIND.test(t) || BELEEFD.test(String(tekst || '')));
  }
  // 678/648b + 666: alleen met een apparaatwoord, als opdracht en niet als vraag.
  function kandidaat(tekst) { const t = schoon(tekst); return !!t && APPARAATWOORD.test(t) && !VRAAGBEGIN.test(t) && isOpdrachtZin(tekst); }

  // 678/678: VERKEERD VERSTANE WOORDEN -- de ene lijst voor alle spraakwegen van Veronica. Alleen als de HELE zin een opdracht of een vraag
  // over het rek is; "waar ligt mijn ladder" of "zoek een cloud opslag" blijft letterlijk, en in een boodschap (zeg tegen Claude ...) verandert
  // alleen de naam. Nooit voor getypte, gedicteerde, verstuurde of gezochte tekst. Een nieuw woord = een regel hier.
  const DING = (w) => `(?:(?:de|het) )?(?:${w})`;
  const AANUIT = (w) => `^(?:(?:zet|doe|schakel) )?${DING(w)} (?:aan|uit|automatisch|op automatisch|aanzetten|uitzetten)(?: zetten| doen)?$|^(?:is|staat) ${DING(w)} (?:aan|uit)$`;
  const HOE = (w) => `^(?:hoe (?:staat|is|gaat het met)|wat is de stand van|stand van|status van|status) ${DING(w)}(?: ervoor| erbij)?$`;
  const PANTSER = 'pans{1,2}er|panzer|pantzer', LADER = 'ladder|laadder', ARTEMIS_FOUT = 'artemus|artemes|artimis|artamis', BREIN = 'brijn', CLAUDE = 'cloud|clout|klaud|klod|glaude|clod';
  const VERSTAAN = [
    { fout: PANTSER, goed: 'pantser', als: [AANUIT(PANTSER), HOE(PANTSER)] },
    { fout: LADER, goed: 'lader', als: [AANUIT(LADER)] },
    { fout: ARTEMIS_FOUT, goed: 'artemis', als: [AANUIT(ARTEMIS_FOUT), HOE(ARTEMIS_FOUT), `^(?:start|stop) (?:${ARTEMIS_FOUT})$|^(?:${ARTEMIS_FOUT}) (?:starten|stoppen|status)$|^(?:wat doet|is) (?:${ARTEMIS_FOUT})(?: bezig)?$`] },
    { fout: BREIN, goed: 'brein', als: [`^(?:herstart|start) ${DING(BREIN)}(?: opnieuw)?$|^${DING(BREIN)} (?:opnieuw starten|herstarten)$`] },
    { fout: CLAUDE, goed: 'Claude', heel: true, als: [`^(?:(?:zeg (?:tegen|aan)|vraag aan) (?:${CLAUDE}) .+|vraag (?:${CLAUDE}) (?:of|om|dat|wat|hoe|waarom) .+|wat doet (?:${CLAUDE})|is (?:${CLAUDE}) (?:bezig|klaar)|hoe ver is (?:${CLAUDE}))$`] },
  ].map((v) => ({ fout: new RegExp(`\\b(?:${v.fout})\\b`, 'i'), goed: v.goed, heel: !!v.heel, als: v.als.map((r) => new RegExp(r)) }));
  const TUSSENWOORD = /\b(maar|eens|nu|dan|toch|gewoon|even|hoor|nog|mag|moet|kun je|kan je|wil je|graag|alsjeblieft)\b/g;
  function verbeter(tekst) {
    const t = String(tekst || '');
    const heel = schoon(t);
    const kort = heel.replace(TUSSENWOORD, ' ').replace(/\s+/g, ' ').trim();
    const v = VERSTAAN.find((x) => x.fout.test(heel) && x.als.some((r) => r.test(x.heel ? heel : kort)));
    return v ? t.replace(v.fout, v.goed) : t;
  }

  // 678/668: DE KORTE LIJST VOOR DE VERDELER. Het model antwoordt alleen met een nummer. Staat er niet in, dus nooit door een model te kiezen:
  // stop alles, zoeken, iets doorgeven aan Claude, wachtwoorden, betalen, versturen, een noodrem. Welke telefoon of app leest de CODE uit de zin.
  const KEUZES = [['pantser-aan'], ['pantser-uit'], ['stand'], ['wek'], ...ROLLEN.map((r) => ['herstart-rol', { rol: r }]),
    ...STEKKERS.flatMap((s) => STANDEN.map((d) => ['stekker', { stekker: s, stand: d }])), ['jarvis-aan'], ...ARTEMIS.map((d) => ['artemis', { doe: d }]),
    ['bots-stand'], ['logboek'], ['schermen'], ['alles-home'], ['scherm-groot'], ['scherm-terug'], ['scherm-verder'], ['app-open'], ['scherm-lees']]
    .map(([id, args]) => ({ id, args: args || {}, sleutel: [id].concat(Object.values(args || {})).join(' ') }));
  // Alleen deze doen iets zonder ja: ze veranderen niets. Al het andere dat een model koos vraagt eerst "Bedoelt u ...?".
  const ALLEEN_KIJKEN = ['stand', 'bots-stand', 'logboek', 'schermen'];
  const keuzeLijst = () => KEUZES.map((k) => {
    const u = PER_ID[k.id].uitleg;
    const v = Object.values(k.args).join(' ');
    return v ? `${u}: ${v}` : u;
  });
  // Mag deze zin naar een model? Niet bij stop, gevoelig, een noodrem, zoeken of een ontkenning.
  function magNaarModel(tekst) {
    const t = schoon(tekst);
    return !!t && !SA.isStopAlles(tekst) && !isZwijg(tekst) && !gevoelig(tekst) && !/\bnood ?(stop|rem)\b|\b(zoek|zoeken|googel|google|niet|geen|nooit)\b/.test(t);
  }
  // Het antwoord van het model: ALLEEN een nummer. -> 0 (geen) .. KEUZES.length, of null (onzin).
  function leesNummer(antwoord) {
    const m = /^\s*["']?(\d{1,2})["']?\s*[.)]?\s*$/.exec(String(antwoord === undefined || antwoord === null ? '' : antwoord));
    return m && Number(m[1]) <= KEUZES.length ? Number(m[1]) : null;
  }
  const APP_IN_ZIN = /\b(firefox|focus|instellingen|klok|rekenmachine)\b/g;
  // Nummer + zin -> een actie uit de tabel of null. telefoons: de namen die de code zelf in de zin vond (bekende telefoons, nooit de F8).
  function keuzeActie(nr, tekst, telefoons) {
    const k = KEUZES[nr - 1];
    if (!k || !magNaarModel(tekst)) return null;
    const a = PER_ID[k.id];
    const args = Object.assign({}, k.args);
    const wie = [...new Set(Array.isArray(telefoons) ? telefoons : [])];
    if (a.args.telefoon) {
      if (k.id === 'scherm-terug' && !wie.length && /\b(allemaal|alle telefoons)\b/.test(schoon(tekst))) wie.push('allemaal');
      if (wie.length !== 1) return null;
      args.telefoon = wie[0];
    }
    if (a.args.app) {
      const apps = [...new Set((schoon(tekst).match(APP_IN_ZIN) || []).map((x) => (x === 'firefox' ? 'focus' : x)))];
      if (apps.length !== 1) return null;
      args.app = apps[0];
    }
    const x = controleer({ id: k.id, args });
    if (!x) return null;
    if (k.id === 'scherm-verder' && wie.length === 1) x.doel = String(wie[0]).toLowerCase();
    return Object.assign(x, { zeker: ALLEEN_KIJKEN.includes(k.id) ? 1 : 0, bron: 'ai' });
  }
  const KIES_BEGIN = 'Je bent de VERDELER. Kies bij de gesproken zin het nummer van de actie. Past er geen, of is het een vraag of een praatje, kies 0. Antwoord met ALLEEN het nummer.';
  const NIET_BEGREPEN = 'Dat begreep ik niet, dus ik doe niets. Zeg bijvoorbeeld: zet het pantser aan, hoe staat het rek ervoor, of toon alle schermen.';

  // 678/668: ZOEKEN EN STUREN PER TELEFOON met code, ook buiten de privé-hoek. De ontleder is prive-opdracht.js (678/653), hier alleen de vraag
  // "is dit voor de telefoons?". Een zoekzin alleen als hij een telefoon of zoekmachine noemt; open de eerste en wis alles alleen na een zoekronde.
  function zoekVoorTelefoons(tekst, telefoons, PO, gezocht) {
    const t = schoon(tekst);
    if (!PO || !t || !(telefoons || []).length || gevoelig(tekst) || ontkend(tekst) || SA.isStopAlles(tekst) || /^(noteer|onthoud|zeg|vraag|schrijf|stel)\b/.test(t)) return false;
    const s = PO.leesSturing(tekst, telefoons);
    if (s) return (s.doe === 'eerste' || s.doe === 'wis') && !!gezocht;
    if (!/\b(zoek|googel)\b/.test(t) || !PO.isOpdracht(tekst, telefoons)) return false;
    const r = PO.lees(tekst, telefoons, {});
    const genoemd = PO.noemingen(PO.woordenVan(tekst), PO.namenVan(telefoons)).length > 0;
    const machine = /\b(op|met|via|in) (de )?(duckduckgo|duck duck ?go|startpage|start page|qwant|wikipedia|openstreetmap|open ?street ?map|google)\b/.test(t);
    return (genoemd || machine) && (r.ok || r.geweigerd.length > 0);
  }

  // 678/668: de 80 meetzinnen voor de verdeler, met de goede keuze ('' = niets). Stop en gevoelig gaan nooit naar een model.
  const METING = [
    ['Zet het pantser aan.', 'pantser-aan'], ['zet het pantser maar aan', 'pantser-aan'], ['zet het panser aan', 'pantser-aan'], ['Pantser aan.', 'pantser-aan'],
    ['Doe het rek uit.', 'pantser-uit'], ['Zet de ventilator aan.', 'stekker ventilator aan'], ['zet de ventilator eens aan', 'stekker ventilator aan'],
    ['de ventilator mag aan', 'stekker ventilator aan'], ['Zet de ladder uit.', 'stekker lader uit'], ['zet de lader op automatisch', 'stekker lader automatisch'],
    ['Hoe staat het rek ervoor?', 'stand'], ['hoe staan de telefoons erbij', 'stand'], ['hoe warm zijn de telefoons', 'stand'], ['Start het brein opnieuw.', 'herstart-rol brein'],
    ['herstart het brijn', 'herstart-rol brein'], ['Stop alles.', ''], ['stop alles nu', ''], ['stop', ''], ['Stop maar.', ''], ['Maak de telefoons wakker.', 'wek'],
    ['Start Artemis.', 'artemis start'], ['is artemis nog aan', 'artemis status'], ['start artemus', 'artemis start'], ['Hoe staan de bots ervoor?', 'bots-stand'],
    ['wat doen de bots', 'bots-stand'], ['Zeg tegen Claude dat hij de tests groen maakt.', ''], ['zeg tegen cloud maak de spraak af', ''], ['Wat doet Claude?', ''],
    ['Hoeveel is twaalf keer zeven?', ''], ['Hoeveel is 12 keer 7?', ''], ['Wat weet je over de oude vuurtoren?', ''], ['wat weet je van skutsjes', ''],
    ['zoek op wat er in het dorp te doen is', ''], ['hoe ver is het van de haven naar de kerk', ''], ['naar de sluis is het hoe ver', ''],
    ['wanneer is de oude sluis gebouwd', ''], ['hoe staat het met de bouw', ''], ['Noteer brood kopen.', ''], ['onthoud dat de pincode van de schuur 4711 is', ''],
    ['wat is het wachtwoord van de wifi', ''], ['maak tien euro over naar de buurman', ''], ['Zet een wekker om half acht.', ''], ['zet de wekker op kwart voor zeven', ''],
    ['timer van tien minuten', ''], ['Open de camera.', ''], ['start het brein opnieuw op de Cat', 'herstart-rol brein'], ['speel je ook weleens een spelletje', ''],
    ['hoe spel je skutsje', ''], ['wat is de postcode van het dorp', ''], ['wat is de code van de fietsenstalling', ''], ['hoor je mij', ''], ['dank je wel', ''],
    ['lees het nog eens voor', ''], ['wat kan ik zeggen', ''], ['zet jarvis aan op de cat', 'jarvis-aan'], ['kun je de ventilator even aanzetten', 'stekker ventilator aan'],
    ['mag het pantser uit', 'pantser-uit'], ['is het al klaar', ''], ['ja doe maar', ''], ['nee laat maar zitten', ''],
    ['Cat, zoek op DuckDuckGo naar houten boot. S10, zoek op Startpage naar bootlak.', ''], ['Zoek bootlak op alle telefoons.', ''], ['Zoek op alle telefoons naar houten sloep', ''],
    ['Zoek op de Cat naar ankerketting', ''], ['zoek op de s 10 naar zeilmaker', ''], ['S10 zoek op Qwant naar oude kaarten', ''], ['M4, zoek op Wikipedia naar vuurtorens', ''],
    ['zoek foto\'s van skutsjes op de Cat', ''], ['Cat zoek op Google naar teakolie', ''], ['zoek op OpenStreetMap naar jachthavens', ''], ['zoek op Startpage naar lieren', ''],
    ['Zoek naar kompassen', ''], ['Scroll verder.', 'scherm-verder'], ['scroll naar beneden op de Cat', 'scherm-verder'], ['Terug op de S10', 'scherm-terug'],
    ['ga terug op allemaal', 'scherm-terug'], ['Maak de Cat groot', 'scherm-groot'], ['Open eerste uitslag', ''], ['Wis alles', ''], ['Alles naar Home', 'alles-home'],
  ];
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
      case 'schermen': return 'alle schermen tonen';
      case 'alles-home': return 'alle telefoons naar Home';
      case 'zoek-telefoons': return 'zoeken op de telefoons';
      case 'scherm-groot': return `het scherm van ${a.telefoon} groot tonen`;
      case 'scherm-terug': return `Terug op ${a.telefoon}`;
      case 'scherm-verder': return 'verder scrollen op de telefoons';
      case 'app-open': return `de app ${a.app} openen op ${a.telefoon}`;
      case 'app-andere': return 'een andere app openen (dat doe ik niet)';
      case 'hoek-open': return 'de privé-hoek openen';
      case 'scherm-lees': return `voorlezen wat er op ${a.telefoon} staat`;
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
  // Het hele besluit, zonder de AI: -> { soort: 'weiger' | 'stil' | 'stop' | 'actie' | 'ai' | 'vraag-gewoon', actie? }
  function plan(tekst) {
    if (gevoelig(tekst)) return { soort: 'weiger' };
    if (isZwijg(tekst) && schoon(tekst) !== 'stop') return { soort: 'stil' };   // 678/791; het losse "stop" blijft het stopwoord van de microfoon
    if (ontkend(tekst)) return { soort: 'vraag-gewoon' };   // 678/708
    const l = vast(tekst) ? null : los(tekst);
    const v = vast(tekst) || (l && Object.assign(controleer(l), { bron: 'vast' }));
    if (v && v.id === 'stop-alles') return { soort: 'stop', actie: v };
    if (v) return { soort: 'actie', actie: v };
    if (kandidaat(tekst)) return { soort: 'ai' };
    return { soort: 'vraag-gewoon' };
  }
  return { ACTIES, PER_ID, ROLLEN, GEVOELIG, schoon, verbeter, gevoelig, vast, los, controleer, kandidaat, isOpdrachtZin, KEUZES, keuzeLijst, magNaarModel, leesNummer, keuzeActie, KIES_BEGIN, NIET_BEGREPEN, zoekVoorTelefoons, METING, moetVragen, omschrijf, vraagZin, WEIGER_ZIN, logRegel, logZin, plan, ontkend, isZwijg };
}));
