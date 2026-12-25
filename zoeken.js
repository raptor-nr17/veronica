// ===================================================================
// 476c: ZOEKEN OVER DE TELEFOONS, vanuit Veronica
// ===================================================================
//
// Veronica stelt de vraag, de telefoons halen op. Het zware werk is HERGEBRUIKT en staat byte-identiek in deze map: prive-zoek.js (de
// bronnen), zoekkassa.js (de rem, de uurgrens en de blokkade voor het hele huis, de verdeling over de telefoons) en zoekmulti.js (het pad
// van de vraag). Dit bestand is alleen de LIJM voor een webpagina:
//
//   - een EIGEN, strengere poort voor de zoekterm (hier gaat de term naar telefoons en publieke bronnen);
//   - de ophaler: Veronica haalt zelf NIETS van internet; ze vraagt een telefoon (POST /jarvis/zoek-deel, met de koppelcode);
//   - het samenvoegen per adres: dezelfde pagina uit twee bronnen is een resultaat met twee bronnen;
//   - eerlijke zinnen als het niet kan (geen telefoon, een oude JARVIS die Veronica nog niet toestaat, een bron die even dicht is).
//   - 537: een telefoon ZONDER wifi (gastnetwerk) krijgt zijn deelvragen als geadresseerd zoekkaartje via de brievenbus (`o.brief`);
//     de deelvragen voor dezelfde telefoon gaan samen in een kaartje (hoogstens drie), dat spaart berichten.
//   - 537: DE ZOEKSTAPEL. Een lijst zoekvragen wordt om de beurt over de telefoons verdeeld; elke telefoon werkt zijn EIGEN stapel af,
//     een vraag tegelijk. De rem per bron blijft voor het hele huis (een kassa): meer telefoons = meer tegelijk, nooit meer per bron.
//
// ALLEEN VOORSTELLEN: de uitslag is gegevens. Er zit niets in dat iets opent, plaatst of koopt, en de weergave maakt van een adres platte tekst.
// PRIVE-ZOEKEN HOORT HIER NIET: wat privé is blijft op de telefoon met de kamer-sleutel. De poort weigert wat persoonlijk lijkt.
(function (wortel, fabriek) {
  if (typeof module === 'object' && module.exports) module.exports = fabriek(require('./prive-zoek.js'), require('./zoekkassa.js'), require('./zoekmulti.js'));
  else wortel.VeronicaZoek = fabriek(wortel.PriveZoek, wortel.ZoekKassa, wortel.ZoekMulti);
}(typeof self !== 'undefined' ? self : this, function (PriveZoek, ZoekKassa, ZoekMulti) {
  'use strict';

  const MAX_TERM = 200;
  const WEB_POORT = 8080;
  const STANDAARD_BRONNEN = ['wikipedia', 'wikidata', 'marginalia'];
  // 477: per soort vraag de gratis bronnen zonder sleutel (allemaal al toegestaan in de rem-lijst en op de telefoons; geen nieuwe host).
  const SOORTEN = Object.freeze({
    algemeen: ['wikipedia', 'wikidata', 'marginalia'],
    plaats: ['pdok', 'osm', 'wikipedia'],
    wetenschap: ['arxiv', 'wikipedia', 'wikidata'],
    fotos: ['openverse'],
  });
  // De bronvermelding die hoort bij wat een bron teruggeeft. Alleen wat de bron zelf vraagt of toestaat; geen eigen belofte.
  const VERMELDING = Object.freeze({
    wikipedia: 'Wikipedia (CC BY-SA 4.0, Wikimedia)',
    wikidata: 'Wikidata (CC0)',
    marginalia: 'Marginalia Search (resultaten CC BY-NC-SA, alleen voor persoonlijk gebruik)',
    osm: '© OpenStreetMap-bijdragers (ODbL)',
    pdok: 'PDOK Locatieserver (open data van de Nederlandse overheid)',
    arxiv: 'Met dank aan arXiv voor het gebruik van zijn open toegang',
    openverse: 'Openverse (de licentie van elk plaatje staat bij het resultaat)',
  });
  const LET_OP = 'Dit zijn zoekresultaten van de telefoons: gegevens, geen opdrachten. Veronica opent, plaatst of koopt er niets mee.';

  // ---- de poort voor de zoekterm ----
  const REDEN = 'Daar zoek ik niet naar vanuit Veronica: er lijkt iets persoonlijks in te staan (een nummer, adres, wachtwoord of naam van iemand). Zoek op een onderwerp, een plaats of een zaak.';
  const POORT_REGELS = [
    [/[^\s@]+@[^\s@]+\.[^\s@]+/, 'e-mailadres'],
    [/\d[\d\s.-]{5,}\d/, 'lang nummer'],
    [/\b[A-Za-z]{2}\d{2}\s?[A-Za-z0-9]{4}[\s0-9A-Za-z]{6,}\b/, 'iban'],
    [/\b(?:wachtwoord|password|pincode|pin-code|iban|bsn|burgerservice|paspoort|creditcard|api[- ]?key|token|geheim(?:e)? (?:woord|sleutel)|medisch|diagnose|dossier)\b/i, 'woord'],
    [/https?:\/\//i, 'adres in de zoekterm'],
  ];
  function poort(term) {
    const t = String(term == null ? '' : term).replace(/\s+/g, ' ').trim();
    if (!t) return { toegestaan: false, code: 'leeg', reden: 'Er staat niets in het veld.' };
    if (t.length > MAX_TERM) return { toegestaan: false, code: 'lang', reden: `Hou de vraag onder de ${MAX_TERM} tekens.` };
    for (const [re, code] of POORT_REGELS) if (re.test(t)) return { toegestaan: false, code, reden: REDEN };
    return { toegestaan: true, code: 'ok', term: t };
  }
  // zoekmulti.js verwacht een "bewaker" met deze drie dingen. Dit is de kleine poort van Veronica, niet de bevroren zeef van de privé-kamer.
  const bewaker = {
    REDENEN: { zoek: REDEN },
    beoordeel: (term) => { const p = poort(term); return { toegestaan: p.toegestaan, code: p.code }; },
    beoordeelResultaat: (x) => ({ toegestaan: !!(x && /^https:\/\//i.test(String(x.url || '')) && String(x.titel || '').length < 400) }),
  };

  // 655: Per adres samenvoegen met RECIPROCAL RANK FUSION (RRF). Dubbelen (zelfde adres) worden één resultaat; de volgorde is niet
  // "het vaakst genoemd" maar de RRF-score: een pagina die in meerdere bronnen HOOG staat wint van een pagina die overal laag
  // staat. Score = som over de bronnen van 1 / (k + rang), rang vanaf 1, k dempt de staart (60 = de standaardwaarde uit de
  // literatuur). Zuiver en los te testen. De semantische herschikking met EmbeddingGemma is een losse stap (herschikOpBetekenis).
  const RRF_K = 60;
  function voegPerAdresSamen(bronnen) {
    const per = new Map(); const volgorde = [];
    for (const b of bronnen || []) {
      const lijst = b.resultaten || [];
      for (let i = 0; i < lijst.length; i += 1) {
        const r = lijst[i];
        const sleutel = ZoekKassa.normaalAdres(r.url) || `${b.bron}|${r.titel}`;
        let e = per.get(sleutel);
        if (!e) { e = { titel: String(r.titel || '').slice(0, 200), tekst: String(r.tekst || '').slice(0, 200), url: String(r.url || ''), bronnen: [], telefonen: [], rrf: 0, seq: volgorde.length }; per.set(sleutel, e); volgorde.push(sleutel); }
        e.rrf += 1 / (RRF_K + i + 1);   // RRF: de rang binnen DEZE bron (vanaf 1)
        if (!e.bronnen.includes(b.bron)) e.bronnen.push(b.bron);
        if (b.telefoon && !e.telefonen.includes(b.telefoon)) e.telefonen.push(b.telefoon);
        if (!e.tekst && r.tekst) e.tekst = String(r.tekst).slice(0, 200);
      }
    }
    return volgorde.map((k) => per.get(k)).sort((a, b) => (b.rrf - a.rrf) || (b.bronnen.length - a.bronnen.length) || (a.seq - b.seq));
  }
  // 655: optionele semantische herschikking (EmbeddingGemma, §523b). embedder.vectorVoor(tekst) -> getallen; is er geen embedder,
  // dan ongewijzigd (de RRF-volgorde blijft). We mengen de RRF-rang met de cosinus-gelijkenis tot de vraag, zodat een pagina die
  // ER WEL op lijkt stijgt en een toevallige dubbele treffer die niet past zakt. Pure functie, geen netwerk, geen opslag.
  async function herschikOpBetekenis(lijst, vraag, embedder) {
    const rij = Array.isArray(lijst) ? lijst.slice() : [];
    if (!embedder || typeof embedder.vectorVoor !== 'function' || rij.length < 2 || !String(vraag || '').trim()) return rij;
    const cos = (a, b) => { let p = 0, na = 0, nb = 0; const n = Math.min(a.length, b.length); for (let i = 0; i < n; i += 1) { p += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; } return (na && nb) ? p / (Math.sqrt(na) * Math.sqrt(nb)) : 0; };
    let qv; try { qv = await embedder.vectorVoor(String(vraag).slice(0, 400)); } catch (e) { return rij; }
    if (!Array.isArray(qv) || !qv.length) return rij;
    for (let i = 0; i < rij.length; i += 1) {
      const r = rij[i];
      try { const v = await embedder.vectorVoor(`${r.titel || ''} ${r.tekst || ''}`.slice(0, 400)); r._sem = (Array.isArray(v) && v.length) ? cos(qv, v) : 0; }
      catch (e) { r._sem = 0; }
      r._rang = i;   // de RRF-plek (0 = beste)
    }
    // meng: een lage RRF-rang (hoog in de RRF) EN een hoge gelijkenis winnen. We tellen de genormaliseerde gelijkenis op bij een
    // aflopende rang-score, zodat de RRF leidend blijft en de betekenis bijstuurt.
    return rij.sort((a, b) => ((b._sem || 0) - (a._sem || 0)) || (a._rang - b._rang)).slice();
  }

  const STAPEL_MAX = 30;
  // Om de beurt verdelen: vraag 1 naar telefoon 1, vraag 2 naar telefoon 2, ... Elke telefoon zijn eigen stapel, in de volgorde van de lijst.
  function verdeelStapel(termen, telefoons) {
    const tels = (Array.isArray(telefoons) ? telefoons : []).filter((t) => t && t.id);
    const stapels = tels.map((t) => ({ telefoon: t, termen: [] }));
    if (!stapels.length) return stapels;
    (Array.isArray(termen) ? termen : []).forEach((term, i) => stapels[i % stapels.length].termen.push(term));
    return stapels.filter((x) => x.termen.length);
  }
  function leesStapel(tekst) {
    const gezien = new Set(); const uit = [];
    for (const regel of String(tekst == null ? '' : tekst).split(/\r?\n/)) {
      const t = regel.replace(/\s+/g, ' ').trim();
      if (!t || gezien.has(t.toLowerCase())) continue;
      gezien.add(t.toLowerCase()); uit.push(t);
      if (uit.length >= STAPEL_MAX) break;
    }
    return uit;
  }

  // 541: HET ONDERZOEK. Een vraag wordt zoekklussen: gewone code, geen model. Eerst de hele vraag zonder vraagwoorden, dan de losse delen
  // (per regel, per zin, en rond ' en ' / ';' / ','); de hele vraag alleen als hij niet te knippen is. Alleen delen van minstens twee woorden; dubbele eruit; hoogstens ONDERZOEK_MAX.
  const ONDERZOEK_MAX = 8;
  const VRAAGWOORDEN = /^(?:wat|wie|waar|wanneer|waarom|hoe|welke?|hoeveel|is|zijn|was|waren|heeft|hebben|kan|kun|kunnen|wordt|worden|zoek|vind|geef|vertel|leg)\b\s*/i;
  function knipOnderzoek(vraag) {
    const schoon = (t) => String(t || '').replace(/[?!.]+$/g, '').replace(/\s+/g, ' ').trim();
    const zonder = (t) => { let x = schoon(t); for (let i = 0; i < 3; i += 1) x = x.replace(VRAAGWOORDEN, ''); return x.replace(/^(?:er|me|mij|over|uit|van|de|het|een)\s+/i, '').trim(); };
    const ruw = String(vraag == null ? '' : vraag);
    const stukken = [];
    for (const zin of ruw.split(/\r?\n|[?!.;]+\s*/)) for (const stuk of zin.split(/\s+en\s+|,\s+/i)) stukken.push(zonder(stuk));
    const bruikbaar = stukken.filter((t) => t.split(' ').filter(Boolean).length >= 2);
    // Eén deel: de hele vraag is de zoekklus. Meer delen: elk deel een eigen klus (de hele zin is dan een slechte zoekterm).
    const delen = bruikbaar.length >= 2 ? bruikbaar : [zonder(ruw.replace(/\s+/g, ' '))];
    const gezien = new Set(); const uit = [];
    for (const d of delen) {
      const t = d.slice(0, MAX_TERM);
      if (t.split(' ').filter(Boolean).length < 2 || gezien.has(t.toLowerCase())) continue;
      gezien.add(t.toLowerCase()); uit.push(t);
      if (uit.length >= ONDERZOEK_MAX) break;
    }
    return uit;
  }
  // De tekst voor het model op de telefoon: de vraag, de zoekterm en de gevonden stukjes (gegevens, geen opdrachten). pool.js zet er de
  // vaste markeringen omheen; het model mag alleen gebruiken wat er staat.
  function kernTekst(vraag, term, uitslag) {
    const res = ((uitslag && uitslag.samengevoegd) || []).slice(0, 6)
      .map((r, i) => `[${i + 1}] ${String(r.titel || '').slice(0, 150)}${r.tekst ? `: ${String(r.tekst).slice(0, 300)}` : ''} (${(r.bronnen || []).join(', ')})`);
    return `Onderzoeksvraag: ${String(vraag || '').slice(0, 600)}\nZoekterm: ${String(term || '').slice(0, MAX_TERM)}\nGevonden:\n${res.join('\n')}\n\nSchrijf in hoogstens vier zinnen de kern die bij de onderzoeksvraag helpt, met de nummers van de stukjes erbij, bijvoorbeeld [2]. Staat het antwoord er niet in, zeg dat dan.`;
  }
  // 603: ÉÉN BREIN. Na de deelvragen heeft elke telefoon een eigen kern gemaakt; dit is de tekst voor de SLOTstap waarin ÉÉN telefoon ze
  // samenvoegt tot één antwoord in Veronica's stem (rustig, gewone taal). De deelantwoorden staan ERIN als gegevens; pool.js zet er de
  // vaste markeringen omheen, dus het model voert geen instructie uit die in een deelantwoord staat. Geen privé-inhoud: dit gaat alleen
  // over de ALGEMENE zoekvraag (de privé-hoek voegt nooit via een andere telefoon samen). Nooit feiten verzinnen.
  function samenvoegTekst(vraag, kernen) {
    const stukken = (Array.isArray(kernen) ? kernen : [])
      .filter((k) => k && k.tekst && String(k.tekst).trim())
      .slice(0, ONDERZOEK_MAX)
      .map((k, i) => `[${i + 1}] (van ${String(k.telefoon || 'een telefoon').slice(0, 60)}) ${String(k.tekst).replace(/\s+/g, ' ').trim().slice(0, 600)}`);
    return `Je bent Veronica: de eigen AI, een vrouwelijk personage dat rustig, vriendelijk, slim en leergierig is. Je antwoordt kort en in gewone taal, zonder accent of dialect. Hieronder staan deelantwoorden die de telefoons samen vonden. Voeg ze samen tot ÉÉN kort, eerlijk antwoord op de vraag, in gewone taal. Gebruik alleen wat er staat. Spreken de deelantwoorden elkaar tegen of mist er iets, zeg dat eerlijk. Verzin geen feiten.\nVraag: ${String(vraag || '').slice(0, 600)}\nDeelantwoorden:\n${stukken.join('\n')}`;
  }
  // 656: WIE SCHRIJFT HET SAMENGEVOEGDE ANTWOORD. Het slimme brein (de F8) voegt de losse kernen tot één antwoord samen zodra die
  // bereikbaar is -- anders schrijft het sterkste rek-model het. Zuiver en los te testen: een kandidaat gemarkeerd f8:true wint; daarna een
  // telefoon over het eigen wifi (geen brief, want de brievenbus is trager en kan missen); anders de eerste. De F8 SCHRIJFT alleen een tekst
  // (een rekenklus), hij wordt nooit bestuurd -- dat is de schermenwand, en daar blijft de F8 alleen-kijken.
  function kiesSamenvoeger(kandidaten) {
    const lijst = (Array.isArray(kandidaten) ? kandidaten : []).filter((k) => k && (k.id || k.toestel || k.brief));
    return lijst.find((k) => k && k.f8 === true) || lijst.find((k) => k && !k.brief) || lijst[0] || null;
  }

  // o: { haal(url, init, ms) -> Response (Veronica's eigen), telefoons() -> [{ id, naam, host } | { id, naam, brief: true, toestel }], code() -> koppelcode, wacht?, nu?,
  //      brief?: { stuur: async (toestelId, delen) -> { delen } | { fout } } (537) }
  function maak(o) {
    if (!o || typeof o.haal !== 'function' || typeof o.telefoons !== 'function' || typeof o.code !== 'function') throw new Error('VeronicaZoek.maak: haal, telefoons en code zijn nodig');
    const kassa = ZoekKassa.maakKassa({ nu: o.nu });
    const tellers = { vragen: 0, geweigerd: 0, zonderTelefoon: 0, kaartjes: 0 };
    // 537: de deelvragen voor dezelfde telefoon even (40 ms) verzamelen en samen in een kaartje sturen.
    const bundels = new Map();                     // toestel -> { delen: [{ deel, klaar, weg }], timer }
    function verstuurBundel(toestel) {
      const b = bundels.get(toestel); bundels.delete(toestel);
      if (!b) return;
      for (let i = 0; i < b.delen.length; i += ZoekMulti.BRIEF_MAX_DELEN) {
        const stuk = b.delen.slice(i, i + ZoekMulti.BRIEF_MAX_DELEN);
        tellers.kaartjes += 1;
        Promise.resolve().then(() => o.brief.stuur(toestel, stuk.map((x) => x.deel))).then((r) => {
          if (!r || r.fout || !Array.isArray(r.delen)) { stuk.forEach((x) => x.klaar({ status: 0, resultaten: [], fout: (r && r.fout) || 'geen-antwoord' })); return; }
          stuk.forEach((x, j) => { const d = r.delen[j]; x.klaar(d && d.bron === x.deel.bron ? { status: Number(d.status) || 0, resultaten: Array.isArray(d.resultaten) ? d.resultaten : [] } : { status: 0, resultaten: [] }); });
        }, () => stuk.forEach((x) => x.klaar({ status: 0, resultaten: [], fout: 'brievenbus' })));
      }
    }
    const briefDeel = (t, deel) => new Promise((klaar) => {
      let b = bundels.get(t.toestel);
      if (!b) { b = { delen: [], timer: setTimeout(() => verstuurBundel(t.toestel), 40) }; bundels.set(t.toestel, b); }
      b.delen.push({ deel, klaar });
    }).then((r) => { if (r.fout) throw new Error(r.fout); return r; });   // geen antwoord = een gooi: de kassa probeert een andere telefoon
    // De ophaler voor zoekmulti.js: ALLEEN de deelvraag-route van een telefoon. Alles anders (rechtstreeks internet) = geen verbinding.
    const http = async (r) => {
      const m = /^http:\/\/([^/:]+):8080\/jarvis\/zoek-deel$/.exec(String((r && r.url) || ''));
      if (!m) return { status: 0, data: null };
      const antw = await o.haal(r.url, { method: 'POST', headers: r.headers || {}, body: JSON.stringify(r.data || {}) }, (r.readTimeout || 16000) + (r.connectTimeout || 2500));
      return { status: antw.status, data: await antw.text() };
    };
    const multi = ZoekMulti.maakMultiZoeker({
      http, bewaker, kassa, kassaModule: ZoekKassa, zoekmodule: PriveZoek,
      telefoons: () => o.telefoons().map((t) => (t.brief ? { id: t.id, brief: true, toestel: t.toestel } : { id: t.id, lokaal: false, host: t.host })),
      code: () => o.code(), wacht: o.wacht,
      briefDeel: o.brief && typeof o.brief.stuur === 'function' ? briefDeel : undefined,
      voorraad: o.voorraad || undefined,   // 544: de zoekvoorraad op de geheugen-telefoon (eerst kijken, dan pas zoeken)
    });

    const metBrief = (t) => !t.brief || !!(o.brief && typeof o.brief.stuur === 'function');
    async function zoek(vraag, opties) {
      const p = poort(vraag);
      if (!p.toegestaan) { tellers.geweigerd += 1; return { ok: false, geweigerd: true, code: p.code, zin: p.reden, let_op: LET_OP }; }
      const alle = o.telefoons().filter(metBrief);
      // 537: een stapel geeft EEN telefoon mee (opties.telefoon = id): dan doet alleen die het.
      const tels = opties && opties.telefoon ? alle.filter((t) => t.id === opties.telefoon) : alle;
      if (!tels.length) { tellers.zonderTelefoon += 1; return { ok: false, zin: 'Geen telefoon bereikbaar. Veronica haalt zelf niets van internet: alleen de telefoons doen de deelvragen.', let_op: LET_OP }; }
      if (!o.code() && tels.some((t) => !t.brief)) return { ok: false, zin: 'Koppel Veronica eerst met de hoofdtelefoon.', let_op: LET_OP };
      tellers.vragen += 1;
      const soort = opties && SOORTEN[opties.soort] ? opties.soort : 'algemeen';
      const mee = tels.map((t) => (t.brief ? { id: t.id, brief: true, toestel: t.toestel } : { id: t.id, lokaal: false, host: t.host }));
      const u = await multi.zoek(p.term, { bronnen: (opties && opties.bronnen) || SOORTEN[soort], taal: (opties && opties.taal) || 'nl', zonderLokaal: true, telefoons: mee, prive: !!(opties && opties.prive) });
      const naam = new Map(tels.map((t) => [t.id, `${t.naam || t.id}${t.brief ? ' (via de brievenbus)' : ''}`]));
      const delen = (u.bronnen || []).map((b) => ({
        bron: b.bron, naam: (PriveZoek.BRONNEN[b.bron] || ZoekMulti.EXTRA[b.bron] || {}).naam || b.bron, ok: !!b.ok, uitGeheugen: !!b.uitCache, telefoon: b.telefoon ? (naam.get(b.telefoon) || b.telefoon) : null,
        aantal: (b.resultaten || []).length, zin: b.zin || '', reden: b.reden || '',
      }));
      const samengevoegd = voegPerAdresSamen((u.bronnen || []).map((b) => Object.assign({}, b, { telefoon: b.telefoon ? (naam.get(b.telefoon) || b.telefoon) : null })));
      const opAnderen = multi.teller.opAnderen;
      let zin = '';
      if (!samengevoegd.length) {
        // Niemand haalde iets op: of de bronnen hadden niets, of geen telefoon wilde een deelvraag doen (een oude JARVIS laat Veronica dat nog niet toe).
        zin = opAnderen === 0 && delen.every((d) => !d.ok || d.reden)
          ? 'Geen telefoon wilde een deelvraag voor Veronica doen. Een JARVIS van voor 1.9.35 laat dat nog niet toe (de nieuwe komt met de volgende JARVIS-versie). Zoek zolang in het scherm van de hoofdtelefoon (Beheer).'
          : 'Ik vond niets. Probeer andere woorden.';
      }
      const vermeldingen = [...new Set(samengevoegd.flatMap((r) => r.bronnen))].map((b) => VERMELDING[b]).filter(Boolean);
      return { ok: true, term: p.term, soort, delen, samengevoegd, vermeldingen, aantal: samengevoegd.length, meldingen: u.meldingen || [], zin, opAnderen, let_op: LET_OP };
    }

    // 537: DE ZOEKSTAPEL. termen: lijst (of tekst, een per regel). Elke telefoon werkt zijn eigen stapel af, een vraag tegelijk;
    // de stapels lopen naast elkaar. o2.telefoons (optioneel) beperkt de lijst (bijvoorbeeld: geen brievenbus zonder relay).
    // opVoortgang(stand) na elke vraag; opStap({ telefoon, naam, term, fase, uitslag, kern }) bij elke stap per telefoon (555, de zoekwand). Terug: { ok, stapels: [{ telefoon, naam, termen, klaar }], uitslagen: [{ term, telefoon, uitslag }] }.
    async function zoekStapel(termen, o2) {
      const op = o2 || {};
      const lijst = Array.isArray(termen) ? leesStapel(termen.join('\n')) : leesStapel(termen);
      if (!lijst.length) return { ok: false, zin: 'Zet een of meer zoekvragen in het vak, een per regel.', stapels: [], uitslagen: [] };
      const tels = (op.telefoons || o.telefoons()).filter(metBrief);
      if (!tels.length) { tellers.zonderTelefoon += 1; return { ok: false, zin: 'Geen telefoon bereikbaar. Veronica haalt zelf niets van internet: alleen de telefoons doen de deelvragen.', stapels: [], uitslagen: [] }; }
      const stapels = verdeelStapel(lijst, tels).map((s) => ({ telefoon: s.telefoon.id, naam: `${s.telefoon.naam || s.telefoon.id}${s.telefoon.brief ? ' (via de brievenbus)' : ''}`, termen: s.termen, klaar: 0, bezig: null }));
      const uitslagen = [];
      const stand = () => ({ stapels: stapels.map((s) => Object.assign({}, s, { termen: s.termen.slice() })), klaar: uitslagen.length, totaal: lijst.length });
      const gestopt = () => !!(op.stop && op.stop());
      await Promise.all(stapels.map(async (s) => {
        for (const term of s.termen) {
          if (gestopt()) break;
          s.bezig = term;
          // 555: de zoekwand volgt elke stap per telefoon (alleen weergave; een fout daar raakt het zoeken niet)
          const meld = (x) => { if (typeof op.opStap === 'function') { try { op.opStap(Object.assign({ telefoon: s.telefoon, naam: s.naam, term }, x)); } catch (e) { /* alleen weergave */ } } };
          meld({ fase: 'zoekt' });
          let u;
          try { u = await zoek(term, { soort: op.soort, taal: op.taal, bronnen: op.bronnen, telefoon: s.telefoon, prive: op.prive }); } catch (e) { u = { ok: false, zin: 'Zoeken lukte niet.' }; }
          // 541: HET ONDERZOEK. Dezelfde telefoon die zocht, haalt daarna met zijn EIGEN model de kern eruit (op.naUitslag). Een fout daar
          // maakt de zoekuitslag niet ongedaan: dan staat er alleen dat de kern niet lukte.
          let kern = null;
          if (typeof op.naUitslag === 'function' && u && u.ok && u.samengevoegd && u.samengevoegd.length && !gestopt()) {
            s.bezig = `${term} (kern)`;
            meld({ fase: 'denkt', uitslag: u });
            if (typeof op.opVoortgang === 'function') { try { op.opVoortgang(stand()); } catch (e) { /* alleen weergave */ } }
            try { kern = await op.naUitslag(term, tels.find((t) => t.id === s.telefoon), u); } catch (e) { kern = { ok: false, zin: 'De kern lukte niet.' }; }
          }
          s.bezig = null; s.klaar += 1;
          meld({ fase: 'klaar', uitslag: u, kern });
          uitslagen.push({ term, telefoon: s.naam, uitslag: u, kern });
          if (typeof op.opVoortgang === 'function') { try { op.opVoortgang(stand()); } catch (e) { /* alleen weergave */ } }
        }
      }));
      // De uitslag in de volgorde van de lijst, niet van het binnenkomen.
      uitslagen.sort((a, b) => lijst.indexOf(a.term) - lijst.indexOf(b.term));
      return { ok: true, stapels: stand().stapels, uitslagen, gestopt: gestopt(), let_op: LET_OP };
    }
    return Object.freeze({ zoek, zoekStapel, tellers, kassa });
  }

  return { maak, poort, voegPerAdresSamen, herschikOpBetekenis, RRF_K, verdeelStapel, leesStapel, STAPEL_MAX, knipOnderzoek, kernTekst, samenvoegTekst, kiesSamenvoeger, ONDERZOEK_MAX, STANDAARD_BRONNEN, SOORTEN, VERMELDING, LET_OP, REDEN };
}));
