// ===================================================================
// VERONICA -- het commandostation (scherm en netwerk)
// ===================================================================
//
// Wat Veronica doet:
//  - LIVE MODUS (het startscherm): een tegel per vertrouwde telefoon, met wat die telefoon
//    NU doet en alle metingen. Elk getal draagt zijn bron en zijn leeftijd (kern.js).
//  - Een eigen WACHTRIJ (IndexedDB) die vragen verdeelt over de vertrouwde telefoons. Valt
//    er een uit, dan gaat zijn stukje terug in de wachtrij en pakt een ander het op.
//  - Pantser aan/uit, Vervang onderdeel, en een grote NOODSTOP.
//  - Ze praat RECHTSTREEKS met elke telefoon (CORS staat open in OlliteRT), niet via de
//    hoofdtelefoon. Chrome vraagt daar een keer toestemming voor (Local Network Access).
//
// Alles wat Veronica onthoudt (telefoons, codes, wachtrij, uitkomsten) staat ALLEEN in
// IndexedDB op deze computer. Er gaat niets naar internet.
(function () {
  'use strict';
  const K = window.VeronicaKern;
  const Pool = window.VeronicaPool;
  const $ = (id) => document.getElementById(id);
  // 526: BEVESTIGEN IN DE PAGINA, nooit window.confirm/alert/prompt. Een ingebouwd venster van de browser blokkeert de hele pagina
  // en is op afstand niet aan te klikken (een hulp die Veronica bedient viel er op 22 oktober over). Een vraag in de pagina wel.
  // vraagJa -> Promise<boolean>, vraagTekst -> Promise<string|null>. Een nieuwe vraag sluit een open vraag af met "nee".
  // 542: de AANDACHT staat op de VEILIGE knop ("Nee, laat staan"); wie per ongeluk op Enter drukt, verandert niets. De actieknop draagt
  // het gevolgwoord van de aanroeper ("Ja, wis alles"). Escape = nee. Alleen een tekstvraag zet de aandacht in het veld.
  // 678/699: stemvraag = geopend door een GESPROKEN opdracht. Alleen die mag met de stem bevestigd worden, en na wachtMs zonder antwoord
  // is hij nee. Een vraag van een tik (of getypt) wordt met de stem nooit bevestigd; "nee" mag altijd.
  const VraagV = { open: null, wachtMs: 15000 };
  function vraagVak(zin, jaTekst, invoer, stemvraag) {
    if (VraagV.open) VraagV.open();
    return new Promise((klaar) => {
      const vak = document.createElement('div');
      vak.id = 'vraagVak'; vak.setAttribute('role', 'dialog'); vak.setAttribute('aria-modal', 'true');
      const p = document.createElement('p'); p.textContent = zin;
      let veld = null;
      if (invoer) { veld = document.createElement('input'); veld.id = 'vraagVeld'; veld.autocomplete = 'off'; if (invoer.inputMode) veld.inputMode = invoer.inputMode; if (invoer.type === 'password') veld.type = 'password'; }
      const ja = document.createElement('button'); ja.id = 'vraagJa'; ja.textContent = jaTekst || 'Ja, doe het';
      const nee = document.createElement('button'); nee.id = 'vraagNee'; nee.textContent = 'Nee, laat staan';
      const rij = document.createElement('div'); rij.className = 'vraagKnoppen'; rij.append(ja, nee);
      vak.append(p); if (veld) vak.append(veld); vak.append(rij);
      let verloop = null;
      const sluit = (w) => { clearTimeout(verloop); VraagV.open = null; VraagV.stem = null; VraagV.stemJa = false; vak.remove(); klaar(w); };
      VraagV.open = () => sluit(invoer ? null : false);
      ja.addEventListener('click', () => sluit(invoer ? veld.value : true));
      nee.addEventListener('click', () => sluit(invoer ? null : false));
      if (veld) veld.addEventListener('keydown', (e) => { if (e.key === 'Enter') ja.click(); });
      vak.addEventListener('keydown', (e) => { if (e.key === 'Escape') nee.click(); });
      document.body.appendChild(vak);
      if (!invoer) {
        VraagV.stem = (w) => (w ? ja : nee).click(); VraagV.stemJa = !!stemvraag; VraagV.sinds = Date.now();
        if (stemvraag) {   // 699/708: nee na wachtMs STILTE van haar kant (voorlezen telt niet), en hoe dan ook na een minuut
          let stil = 0, al = 0; const stap = Math.min(250, VraagV.wachtMs);
          const tik = () => { al += stap; stil = stemPraatNu() ? 0 : stil + stap; if (stil >= VraagV.wachtMs || al >= 60000) sluit(false); else verloop = setTimeout(tik, stap); };
          verloop = setTimeout(tik, stap);
        }
        if (VraagV.bijOpen) { try { VraagV.bijOpen(zin, !!stemvraag); } catch (e) { /* alleen de stem */ } }   // 389
      }
      try { (veld || nee).focus(); } catch (e) { /* geen focus: niets aan de hand */ }
    });
  }
  const vraagJa = (zin, jaTekst, stemvraag) => vraagVak(zin, jaTekst, null, stemvraag);
  const vraagTekst = (zin, opties) => vraagVak(zin, (opties && opties.jaTekst) || 'OK', opties || {});
  // 483: VOL LOKAAL (schakelaar in de privé-hoek, standaard UIT). EEN poort voor elk verzoek van deze pagina: window.fetch zelf.
  // Aan = alleen de eigen telefoons en Veronica's eigen bestanden (K.magNaarBuiten); de rest wordt geweigerd voor hij vertrekt.
  const VOL_SLEUTEL = 'veronica-vol-lokaal';
  const VolL = { aan: (() => { try { return K.leesVolLokaal(localStorage.getItem(VOL_SLEUTEL)); } catch (e) { return false; } })(), geweigerd: 0 };
  const volLokaal = () => VolL.aan;
  // 1a (super-jarvis, Veronica offline): de ENE plek die ziet of internet werkt. Elke internet-fetch (geen privé-IP, niet de eigen
  // bestanden) die lukt zet NetStand.ok; een die faalt (netwerkfout) zet NetStand.foutSinds. Zo weet Veronica "thuis offline":
  // internet ligt eruit maar er is wel een rektelefoon op het huis-wifi. navigator.onLine is daarvoor te zwak (blijft true op een
  // wifi zonder internet), dus we gebruiken ECHTE uitkomsten. Alleen meten, de controle verandert niet.
  const NetStand = { ok: 0, foutSinds: 0 };
  const ThuisV = { offline: false };   // 1a: staat Veronica nu thuis-offline (internet eruit, wel een rektelefoon op het wifi)? 1b/1d gebruiken dit.
  const thuisOffline = () => ThuisV.offline === true;
  const internetHost = (url) => /^https?:\/\//i.test(url)
    && !/\/\/(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|localhost|penguin\.linux\.test)/i.test(url)
    && !url.startsWith(location.origin);
  const NtfyRemV = { post: { tot: 0, wacht: 30 * 60000 }, get: { tot: 0, wacht: 30 * 60000 } };   // 516: de rem op de brievenbus
  {
    const echt = window.fetch.bind(window);
    window.fetch = (u, o) => {
      const url = typeof u === 'string' ? u : (u && u.url) || String(u);
      if (!K.magNaarBuiten(url, { volLokaal: VolL.aan, basis: location.href })) {
        VolL.geweigerd += 1;
        return Promise.reject(new TypeError('Vol lokaal staat aan: niets gaat naar buiten.'));
      }
      // 516: DE REM OP DE BRIEVENBUS (zelfde regel als JARVIS): ntfy.sh geeft het hele huis hoogstens 250 berichten per dag. Na een
      // 429 hoort ntfy.sh een tijd niets meer van Veronica (versturen en ophalen elk apart), en dan een eerlijke 429 zonder verzoek.
      if (/^https:\/\/ntfy\.sh(\/|$)/.test(url)) {
        const kant = String((o && o.method) || 'GET').toUpperCase() === 'POST' ? 'post' : 'get';
        if (Date.now() < NtfyRemV[kant].tot) return Promise.resolve(new Response('', { status: 429 }));
        return echt(u, o).then((r) => {
          const k = NtfyRemV[kant];
          if (r.status === 429) {
            const sec = Number(r.headers && r.headers.get ? r.headers.get('Retry-After') : NaN);
            k.tot = Date.now() + Math.max(60000, Number.isFinite(sec) && sec > 0 ? Math.min(sec * 1000, 4 * 3600000) : k.wacht);
            k.wacht = Math.min(k.wacht * 2, 4 * 3600000);
          } else if (r.ok) { k.wacht = 30 * 60000; NetStand.ok = Date.now(); NetStand.foutSinds = 0; }   // 1a: ntfy antwoordde = internet werkt
          return r;
        });
      }
      if (internetHost(url)) {   // 1a: internet-uitkomst meten voor de thuis-modus (alleen observeren)
        return echt(u, o).then(
          (r) => { NetStand.ok = Date.now(); NetStand.foutSinds = 0; return r; },
          (e) => { if (!NetStand.foutSinds) NetStand.foutSinds = Date.now(); throw e; });
      }
      return echt(u, o);
    };
  }
  function el(tag, klasse, tekst) {
    const e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (tekst !== undefined) e.textContent = tekst;
    return e;
  }
  const nu = () => Date.now();

  // 568: VEILIGE PROEFSTAND voor de proefronde (PROEFRONDE.md). Met ?proef=1 of localStorage['veronica-proef']='1' gaat er NIETS
  // naar buiten: elke roep naar een telefoon (roepNaarId, roepOp) wordt alleen GEMELD en niet verstuurd, zodat Claude in Chrome
  // op de Chromebook elke knop kan aanklikken zonder echt iets te doen. Alles wat alleen de pagina tekent werkt wel echt.
  const Proef = {
    get aan() {
      try { if (new URLSearchParams(location.search).get('proef') === '1') return true; } catch (e) {}
      try { return localStorage.getItem('veronica-proef') === '1'; } catch (e) { return false; }
    },
    blokkeert(wat) { if (!this.aan) return false; try { meld(`Proefstand: ${wat || 'niet echt gedaan'} (niet verstuurd).`); } catch (e) {} return true; },
  };

  // 612: Veronica checkt zelf of al haar knoppen te raken zijn. Pure DOM-controle, KLIKT niets (verandert niets). Per data-proef-knop:
  // bestaat hij, is hij nu zichtbaar, en ligt hij dan ook echt bovenaan (elementFromPoint -- les van 99). Een knop in een gesloten
  // paneel is nu niet zichtbaar en telt NIET als fout; alleen een zichtbare knop die onder iets anders ligt is stuk.
  const ProefLijstV = { tekst: '' };
  function zelftestKnoppen() {
    const knoppen = (typeof document !== 'undefined' && document.querySelectorAll) ? [...document.querySelectorAll('[data-proef]')] : [];
    const stuk = []; let zichtbaar = 0; let verborgen = 0;
    // 678 (20 nov): de controle gaf VALS ALARM ("tab-live en meer-openen liggen onder iets anders"): een knop die buiten beeld gescrold was of
    // net onder de vaste kop zat, telde als onraakbaar. Nu schuift de controle elke knop eerst naar het midden van het scherm (in een keer, en
    // zet de pagina daarna terug waar hij stond -- je ziet er niets van) en kijkt dan pas wat er bovenop ligt.
    const sx = window.scrollX, sy = window.scrollY;
    const raak = (el) => {
      const b = el.getBoundingClientRect();
      const cx = Math.round(b.left + b.width / 2), cy = Math.round(b.top + b.height / 2);
      if (cx < 0 || cy < 0 || cx >= window.innerWidth || cy >= window.innerHeight) return null;   // buiten beeld: niet te zeggen
      const top = document.elementFromPoint(cx, cy);
      return !!(top && (top === el || el.contains(top) || top.contains(el)));
    };
    for (const el of knoppen) {
      const naam = el.getAttribute('data-proef') || '?';
      const r = el.getClientRects ? el.getClientRects() : [];
      if (!r || !r.length) { verborgen++; continue; }   // in een gesloten paneel: nu niet te zien, geen fout
      zichtbaar++;
      let ok = raak(el);
      if (ok !== true) { try { el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); } catch (e) { try { el.scrollIntoView(); } catch (x) { /* dan zoals hij staat */ } } ok = raak(el); }
      if (ok === false) stuk.push({ naam, reden: 'ligt onder iets anders' });
    }
    try { window.scrollTo(sx, sy); } catch (e) { /* laat staan */ }
    return { totaal: knoppen.length, zichtbaar, verborgen, stuk };
  }
  function zelftestKnoppenTekst() {
    const r = zelftestKnoppen();
    const kop = `${r.totaal} knoppen nagekeken: ${r.zichtbaar} staan nu open, ${r.verborgen} zitten in een gesloten paneel (die tellen niet mee).`;
    if (!r.stuk.length) return `UITSLAG: IN ORDE. Elke knop die nu open staat is te raken.\n${kop}`;
    return `UITSLAG: NIET IN ORDE. ${r.stuk.length} ${r.stuk.length === 1 ? 'knop is' : 'knoppen zijn'} open maar niet te raken (er ligt iets overheen):\n` + r.stuk.map((x) => `- ${x.naam}: ${x.reden}`).join('\n') + `\n${kop}`;
  }

  // ---- Opslag: IndexedDB, alleen op deze computer ----
  const Opslag = {
    db: null,
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((klaar, mis) => {
        const r = indexedDB.open('veronica', 1);
        r.onupgradeneeded = () => {
          const db = r.result;
          if (!db.objectStoreNames.contains('instellingen')) db.createObjectStore('instellingen');
          if (!db.objectStoreNames.contains('wachtrij')) db.createObjectStore('wachtrij', { keyPath: 'id' });
        };
        r.onsuccess = () => { this.db = r.result; klaar(this.db); };
        r.onerror = () => mis(r.error);
      });
    },
    async doe(winkel, modus, f) {
      const db = await this.open();
      return new Promise((klaar, mis) => {
        const tx = db.transaction(winkel, modus);
        const uit = f(tx.objectStore(winkel));
        tx.oncomplete = () => klaar(uit && 'result' in uit ? uit.result : undefined);
        tx.onerror = () => mis(tx.error);
      });
    },
    lees(sleutel) { return this.doe('instellingen', 'readonly', (s) => s.get(sleutel)); },
    schrijf(sleutel, waarde) { return this.doe('instellingen', 'readwrite', (s) => s.put(waarde, sleutel)); },
    alleTaken() { return this.doe('wachtrij', 'readonly', (s) => s.getAll()); },
    taak(t) { return this.doe('wachtrij', 'readwrite', (s) => s.put(t)); },
    weg(id) { return this.doe('wachtrij', 'readwrite', (s) => s.delete(id)); },
  };

  // ---- DE KLUIS (1.9.7): de leessleutel van de privé updateplek van JARVIS ----
  // Versleuteld in IndexedDB: AES-GCM met een sleutel die de browser zelf maakt en NIET kan
  // uitvoeren (extractable: false). Wie de opslag kopieert, heeft alleen versleutelde bytes.
  // Hij komt met de lijst van de baas (alleen met de code); Veronica gebruikt hem om te zien welke
  // JARVIS-versie de nieuwste is, en bewaart hem zodat hij er ook is als de baas opnieuw begint.
  const Kluis = {
    async sleutel() {
      let k = await Opslag.lees('kluis-sleutel');
      if (!k) {
        k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
        await Opslag.schrijf('kluis-sleutel', k);
      }
      return k;
    },
    async zet(naam, tekst) {
      if (!tekst) { await Opslag.schrijf(naam, null); return; }
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await this.sleutel(), new TextEncoder().encode(tekst));
      await Opslag.schrijf(naam, { iv, data });
    },
    async lees(naam) {
      const v = await Opslag.lees(naam);
      if (!v || !v.iv || !v.data) return null;
      try { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: v.iv }, await this.sleutel(), v.data)); } catch (e) { return null; }
    },
  };

  // ---- De toestand ----
  const S = {
    telefoons: [],          // [{ naam, adres, jarvis, kern, sleutel }]
    stekkers: [],           // [{ naam, ip, rol }] (alleen lezen)
    stekkersGevonden: [],   // [{ naam, ip, mac }] gevonden door JARVIS, nog niet vertrouwd (452b)
    stekkerScan: null,      // 463b: wat de laatste zoekronde van de baas deed
    stekkerMeting: {},      // ip -> { aan, watt, kwh, vandaag } (metingen met bron en tijd)
    kern: null, code: null, // de hoofdtelefoon (zijn JARVIS-adres) en zijn koppelcode
    actieveKern: null,      // wie ze NU volgt: de hoofdtelefoon, of de waarnemend baas als die weg is
    bekend: [],             // alle JARVIS-adressen die ze ooit hoorde (de vindladder), nieuwste eerst
    ntfy: null,             // { onderwerp, aan, stil } van de hoofdtelefoon (alleen met de code)
    kernGezien: 0,          // wanneer de hoofdtelefoon zelf voor het laatst antwoordde (thuis = lokaal melden)
    stilSinds: null,        // sinds wanneer er werk wacht zonder dat iemand het oppakt
    spraak: { aan: true, stem: '', tempo: 1, volume: 1 },   // voorlezen (speechSynthesis)
    eigenaar: null,         // hoe ze je aanspreekt (de naam uit JARVIS, of zelf ingevuld)
    wilWakker: false,       // scherm aan gevraagd: na slaapstand vraagt ze het zelf opnieuw
    metingen: {},           // adres -> { health: {...}, status: {...}, gezien, jarvisNietTot }
    staten: {},             // adres -> { bereikbaar, bezig, uitTot, vervangen, hitteStand, laatstGebruikt }
    kernActiviteit: {},
    postbusVers: null,      // 487: het nieuwste postbus-adres van de baas, ALLEEN in het geheugen
    samen: null,            // 485: { trede, voorstellen, kennisboek } van de baas
    afnemers: null,         // 485: wie gebruikt de rekenkracht (getallen)
    nalees: null,           // 483: { lijst, t, verstuurd } van de baas (concepten om na te lezen), of null
    nachtlog: [],           // 483: de nachtproef van de baas (regels van een kwartier), ook in de opslag van deze computer
    denkerPlan: null,       // 481: { telefoon, tekst, t } uit stand.json van de baas     // naam -> { tekst, label, t } (uit stand.json van de hoofdtelefoon)
    zonStroom: null,        // { rijen, staaf } (uit stand.json; Veronica rekent de zon niet zelf)
    karakter: 'hulpdienst', // haar karakter (kern.js: veronicaZin); 'zakelijk' = zonder
    taken: [],
    aan: false,
    bureau: true,           // Claude-bureau (de rekenbrug) aan/uit; standaard aan. Pantser moet daarnaast aan staan.
    snelheid: {},           // adres -> gemeten tokens per seconde (voortschrijdend)
    klusMs: {},             // adres -> hoe lang de laatste klus duurde
    snelheidProef: {},      // adres -> wanneer de korte snelheidstest voor het laatst liep
    beloften: new Map(),    // taakId -> { resolve, reject } (alleen Claude-klussen; nooit opgeslagen)
    rem: Pool.maakRem(() => Date.now()),
    tellers: { klussen: 0, gelukt: 0, mislukt: 0, verdrongen: 0, tokens: 0, ms: 0, soort: {} },
    stromen: new Map(),     // adres -> { ctrl, taakId, reden }
    live: {},               // adres -> tekst die nu binnenkomt (van Veronica's eigen werk)
    scherm: {},             // adres -> { code, url, aan }
    log: [],
    testUitslag: {},
    nulmeting: {},          // 462: adres -> { loopt, zin, uitslag }
    installQr: {},
    wakeLock: null,
  };
  const staat = (adres) => (S.staten[adres] = S.staten[adres] || {});
  const meet = (adres) => (S.metingen[adres] = S.metingen[adres] || {});
  function logRegel(zin) {
    S.log.unshift({ t: nu(), zin });
    S.log = S.log.slice(0, 50);
    tekenLog();
    if (typeof meld === 'function') meld(zin);   // 556: elke melding ook als EEN regel bovenin, die vanzelf weggaat
  }

  // ---- Netwerk: altijd met een tijdslimiet, en met targetAddressSpace voor Chrome ----
  async function haal(url, init, ms) {
    const ctrl = new AbortController();
    const klok = setTimeout(() => ctrl.abort(), ms || 3000);
    let r = null, fout = null;
    try {
      r = await fetch(url, Object.assign({ cache: 'no-store', signal: ctrl.signal }, K.lnaOpties(url), init || {}));
    } catch (e) { fout = e; } finally { clearTimeout(klok); }
    // 500: een ROEP die over het wifi niet aankwam (geen antwoord) gaat via de brievenbus naar diezelfde telefoon.
    // 514: eerst via de POSTBUS (een telefoon die wel antwoordt legt hem in de opdrachtenbak van de ander); de brievenbus is de terugval.
    if (fout && /\/jarvis\/roep$/.test(String(url)) && init && init.method === 'POST') {
      const pb = await roepViaPostbus(url, init.body);
      if (pb) return pb;
      const via = await roepViaBrievenbus(url, init.body);
      if (via) return via;
    }
    if (fout) throw fout;
    return r;
  }
  // ---- 500: DE HARTSLAG EN DE ROEP VIA DE BRIEVENBUS (hartslag.js, byte-gelijk met JARVIS) ----
  // HB: per toestel-id de laatste hartslag. Komt via dezelfde ene verbinding als de ledenbrief (ledenStroom).
  const HB = { per: {}, viaPost: 0 };
  // 638: een werker die nog een OUDE rij-code gebruikt (codeVinger wijkt af van die van de huidige code) wordt door een andere telefoon telkens
  // een minuut buitengezet. Veronica herstelt dat vanzelf via word-werker (alleenCode), hoogstens eens per kwartier per telefoon.
  const CodeHerstelV = { per: {}, vinger: '', vingerCode: '', MIN_MS: 15 * 60 * 1000 };
  const DagBaasV = {};   // 639: per toestel-id wanneer Veronica de dagelijkse telefoon (F8) voor het laatst uit de beheerder-stand haalde
  const GZ = { per: {} };   // 535: het laatste gezondheidsrapport per telefoon (toestel-id)
  const NtfyGeefV = { per: {}, mijn: null, mijnVan: '' };
  // 529: DE RELAY (tools/relay) als eerste weg. Het adres staat alleen hier (localStorage, geen geheim: wat erdoor gaat is versleuteld
  // met het geheime onderwerp); leeg = uit. Veronica geeft het via de brievenbus aan elke telefoon (roep 'relay'), haalt de hartslagen
  // er elke tien seconden op, en roept een telefoon die zegt dat hij de relay gebruikt eerst daarlangs. ntfy blijft de terugval.
  const MeetV = { boek: null };   // 529: het meetboek (stiltes, stops, meetuur), in de IndexedDB van Veronica
  // 548: LOKAAL NETWERK (Chrome 142+). Rechtstreeks naar een telefoon (http op het eigen wifi) vraagt Chrome eenmalig om
  // toestemming "Lokaal netwerk". Veronica LEEST die stand (navigator.permissions), toont hem op Live en vraagt hem alleen na een
  // tik op de knop (een echte poging naar een telefoon, zodat Chrome de vraag stelt). Geweigerd = niets rechtstreeks meer proberen:
  // alles loopt dan stil via de relay. Onbekend (een andere browser) = gewoon proberen.
  // 550: ALLEEN LOKAAL. Aan = niets naar Claude of een ander model buiten huis; alleen de Gemma's op de telefoons. Het Claude-bureau gaat
  // dicht (en kan niet open zolang dit aan staat), een klus van Claude wordt geweigerd, en wat lokaal niet lukt krijgt een eerlijke zin
  // in plaats van een weg naar buiten. Zoeken via de telefoons blijft (dat is geen model). Strenger = Vol lokaal (483).
  const AlleenL = { aan: (() => { try { return localStorage.getItem('veronica-alleen-lokaal') === '1'; } catch (e) { return false; } })() };
  const alleenLokaalZin = (wat) => `Alleen lokaal staat aan: ${wat} lukt nu niet op de telefoons in huis, en naar buiten gaat het niet. Zet Alleen lokaal uit als het toch moet.`;
  const LnaV = { stand: 'onbekend', gelezen: false };
  async function lnaLees() {
    if (LnaV.gelezen || !navigator.permissions || typeof navigator.permissions.query !== 'function') return LnaV.stand;
    LnaV.gelezen = true;
    for (const naam of ['local-network-access', 'local-network']) {
      try {
        const p = await navigator.permissions.query({ name: naam });
        LnaV.stand = p.state;
        p.onchange = () => { LnaV.stand = p.state; tekenLna(); if (p.state === 'granted') { for (const m of Object.values(S.metingen)) m.jarvisNietTot = 0; } };
        break;
      } catch (e) { /* deze naam kent de browser niet */ }
    }
    tekenLna();
    return LnaV.stand;
  }
  const lnaGeweigerd = () => LnaV.stand === 'denied';
  function tekenLna() {
    const r = $('lnaRegel'); const z = $('lnaZin'); const k = $('lnaKnop');
    if (!r || !z || !k) return;
    const zin = { granted: 'Lokaal netwerk: toegestaan. Ik praat rechtstreeks met de telefoons als dat lukt, anders via de relay.',
      prompt: 'Lokaal netwerk: nog niet gevraagd. Rechtstreeks is sneller; tik op de knop en kies Toestaan.',
      denied: 'Lokaal netwerk: geweigerd in Chrome. Alles loopt nu via de relay; dat werkt ook. Terugdraaien kan via het slotje links van het adres.' }[LnaV.stand];
    // toegestaan = niets te melden (de regel kost dan alleen ruimte); de verbindingskleur per tegel zegt de rest
    r.hidden = !zin || LnaV.stand === 'granted' || $('scherm-live').hidden; z.textContent = zin || ''; k.hidden = LnaV.stand !== 'prompt';
  }
  async function lnaVraag() {
    const t = S.telefoons.find((x) => x && x.jarvis);
    if (!t) { LnaV.stand = LnaV.stand || 'onbekend'; return false; }
    try { await haal(`${t.jarvis}/jarvis/status`, {}, 8000); } catch (e) { /* de vraag van Chrome is wat telt */ }
    LnaV.gelezen = false; await lnaLees();
    if (LnaV.stand === 'granted') { for (const m of Object.values(S.metingen)) m.jarvisNietTot = 0; meetRonde(); }
    return LnaV.stand === 'granted';
  }
  const RelayV = { adres: '', sinds: '', bezig: false, wachtTot: 0, fouten: 0, open: false, laatst: 0, gegeven: {}, GEEF_MS: 30 * 60 * 1000 };
  try { RelayV.adres = (window.Hartslag && window.Hartslag.relayGeldig(localStorage.getItem('veronica-relay'))) || ''; } catch (e) { RelayV.adres = ''; }   // 508: wie kreeg wanneer de brievenbus van Veronica (zie geefNtfy)
  // 525: de wens "maak werker" per toestel-id (zie werkerWensTik)
  const WensV = { per: (() => { try { return JSON.parse(localStorage.getItem('veronica-werker-wens') || '{}') || {}; } catch (e) { return {}; } })(), code: {} };
  function bewaarWens() { try { localStorage.setItem('veronica-werker-wens', JSON.stringify(WensV.per)); } catch (e) { /* alleen voor nu */ } }
  function hartslagVoorAdres(adres) {
    let host = '';
    try { host = new URL(adres).hostname; } catch (e) { return null; }
    let beste = null;
    for (const h of Object.values(HB.per)) if (h && Array.isArray(h.adressen) && h.adressen.includes(host) && (!beste || h.t > beste.t)) beste = h;
    if (beste) return beste;
    const lid = LB.brief && LB.brief.leden.find((l) => l.host === host);
    return lid && lid.id && HB.per[lid.id] ? HB.per[lid.id] : (lid && lid.id ? { id: lid.id, naam: lid.naam } : null);
  }
  async function roepViaBrievenbus(url, lijf) {
    const o = S.ntfy && S.ntfy.onderwerp;
    if (!o || !S.code || !window.Hartslag || volLokaal() || thuisOffline()) return null;   // 1d: in de thuis-modus nooit via relay/brievenbus -- die hebben internet nodig en de telefoons zijn hier over het wifi te bereiken
    let d;
    try { d = JSON.parse(String(lijf || '{}')); } catch (e) { return null; }
    const h = hartslagVoorAdres(url);
    const naar = h && h.id ? h.id : (window.Hartslag.VOOR_IEDEREEN.includes(d.soort) ? '*' : null);
    if (!naar) return null;
    const viaRelay = await roepViaRelay(o, Object.assign({}, d, { naar }), naar);   // 529: eerst de relay als de telefoon die gebruikt
    if (!viaRelay) {
      const v = await window.Hartslag.roepVerzoek(o, Object.assign({}, d, { naar }), S.code, nu());
      if (!v) return null;
      try {
        const r = await fetch(v.url, { method: 'POST', body: v.data, cache: 'no-store' });
        if (!r.ok) return null;
      } catch (e) { return null; }
    }
    HB.viaPost += 1;
    logRegel(viaRelay ? `Over het wifi kwam ${d.soort} niet aan bij ${h && h.naam ? h.naam : 'de telefoons'}; ik legde het op de relay. De telefoon haalt het binnen een halve minuut op.`
      : `Over het wifi kwam ${d.soort} niet aan bij ${h && h.naam ? h.naam : 'de telefoons'}; ik legde het in de brievenbus. De telefoon haalt het binnen een minuut op.`);
    const antwoord = { ok: true, brievenbus: true, relay: viaRelay, zin: viaRelay ? 'Via de relay: de telefoon haalt het binnen een halve minuut op.' : 'Via de brievenbus: de telefoon haalt het binnen een minuut op.' };
    return { ok: true, status: 202, brievenbus: true, json: async () => antwoord, text: async () => JSON.stringify(antwoord) };
  }
  // ---- 514: DE POSTBUS ALS ONTMOETINGSPLEK (ontmoet.js, byte-gelijk met JARVIS) ----
  // Veronica leest de postbus NIET zelf (geen CORS op de opslag, 483): ze ziet de plekken via een telefoon die ze wel bereikt (zijn
  // stand.json, achter de code) en laat een roep voor een telefoon die ze niet bereikt door die telefoon in de opdrachtenbak leggen
  // (roep 'doorgeef'). Alleen in het geheugen; geen adres van de postbus.
  const OM = { per: {}, door: {}, t: 0 };   // per toestel-id: zijn hart; door: via welke telefoon (adres) en wanneer
  function neemOntmoetOver(o, adres) {
    if (!o || typeof o !== 'object' || !window.Ontmoet || !Array.isArray(o.harten)) return;
    const tijd = nu();
    for (const ruw of o.harten.slice(0, window.Ontmoet.AANTAL)) {
      const h = window.Ontmoet.leesHart(Object.assign({}, ruw, { v: 1 }));
      if (!h || h.soort !== 'jarvis') continue;
      const oud = OM.per[h.id];
      if (!oud || oud.t <= h.t) OM.per[h.id] = h;
      OM.door[h.id] = { adres, t: tijd };
    }
    OM.t = tijd;
  }
  function ontmoetVoorAdres(adres) {
    let host = '';
    try { host = new URL(adres).hostname; } catch (e) { return null; }
    let beste = null;
    for (const h of Object.values(OM.per)) if (h.adressen.includes(host) && (!beste || h.t > beste.t)) beste = h;
    return beste;
  }
  // Een levend hart in de postbus voor deze telefoon (op id, anders op adres).
  function ontmoetLevend(t) {
    const h = (t && t.id && OM.per[t.id]) || (t ? ontmoetVoorAdres(t.adres) : null);
    return h && window.Ontmoet && window.Ontmoet.levend(h, nu()) ? h : null;
  }
  // Een roep voor toestel `naar` via een ANDERE telefoon die nu wel antwoordt en de ander in de postbus ziet.
  async function doorgeefNaarId(naar, roep) {
    if (!naar || !S.code || !roep || roep.soort === 'doorgeef' || !OM.per[naar] || volLokaal()) return false;
    const doel = OM.per[naar];
    const via = S.telefoons.filter((t) => t.jarvis && staat(t.adres).bereikbaar === true && t.id !== naar
      && !doel.adressen.some((a) => { try { return new URL(t.adres).hostname === a; } catch (e) { return false; } }));
    via.sort((a, b) => (OM.door[naar] && OM.door[naar].adres === b.adres ? 1 : 0) - (OM.door[naar] && OM.door[naar].adres === a.adres ? 1 : 0));
    for (const t of via.slice(0, 3)) {
      try {
        const r = await fetch(`${t.jarvis}/jarvis/roep`, Object.assign({ method: 'POST', headers: { 'X-Koppelcode': S.code }, cache: 'no-store',
          body: JSON.stringify({ soort: 'doorgeef', van: 'veronica', naar, roep: Object.assign({}, roep, { van: 'veronica' }) }) }, K.lnaOpties(t.jarvis)));
        if (r.ok) return true;
      } catch (e) { /* de volgende */ }
    }
    return false;
  }
  async function roepViaPostbus(url, lijf) {
    let d;
    try { d = JSON.parse(String(lijf || '{}')); } catch (e) { return null; }
    const h = ontmoetVoorAdres(url) || (() => { const x = hartslagVoorAdres(url); return x && x.id && OM.per[x.id] ? OM.per[x.id] : null; })();
    if (!h || !(await doorgeefNaarId(h.id, d))) return null;
    OM.viaPost = (OM.viaPost || 0) + 1;
    logRegel(`Over het wifi kwam ${d.soort} niet aan bij ${h.naam || 'de telefoon'}; een andere telefoon legde het in de postbus. Hij neemt het binnen drie minuten over.`);
    const antwoord = { ok: true, postbus: true, zin: 'Via de postbus: de telefoon neemt het binnen drie minuten over.' };
    return { ok: true, status: 202, postbus: true, json: async () => antwoord, text: async () => JSON.stringify(antwoord) };
  }
  function hartslagVers(t) {
    const h = (t && t.id && HB.per[t.id]) || (t ? hartslagVoorAdres(t.adres) : null);
    return !!(h && h.t && nu() - h.t <= K.HARTSLAG_VERS_MS);
  }
  // 638: ZELF DE OUDE RIJ-CODE HERSTELLEN. Een werker meldt in zijn hartslag een eenrichtings-vinger van zijn rij-code (codeVinger).
  // Wijkt die af van de vinger van de HUIDIGE code, dan heeft hij een oude code: een andere telefoon zet hem telkens een minuut buiten (552). Dan
  // stuurt Veronica die ENE telefoon een word-werker-roep met alleenCode (527 CODE_OVERNEMEN): de telefoon neemt de huidige code over
  // zonder dat zijn rol verandert. Alleen een REKTELEFOON (nooit de beheerder, die heeft de juiste code, en nooit de dagelijkse telefoon), met een geldige, afwijkende, niet-
  // lege vinger, hoogstens eens per kwartier. Lege vinger = oude JARVIS zonder dit veld: overslaan. Geen code = niets te vergelijken.
  async function codeHerstel(h) {
    if (!h || !h.id || !S.code || !window.Hartslag || !window.Hartslag.codeVinger || !S.ntfy || !S.ntfy.onderwerp) return;
    // 678 (15 nov): NIET meer overslaan op rol 'baas'. Een rektelefoon die alleen via de kabel gekoppeld is (onderwerp + relay, geen
    // rij-code) leidt zijn eigen rij van een en meldt rol 'baas' -- zo kon de proeftelefoon zijn stem en oor (sleutel = zijn rij-code) niet
    // laten nakijken. Alleen de BEHEERDER (voorkeur kern) en de dagelijkse telefoon blijven altijd met rust.
    // 678 (20 nov): een REKTELEFOON (een AI-rol in het rek, of ARTEMIS ziet hem aan de kabel) die een eigen rij leidt (voorkeur kern) hoort
    // ook de code van Veronica te hebben: drie rektelefoons stonden zo elk met een eigen code, en Veronica kon ze niets vragen.
    if (!h.codeVinger || h.dagelijks || (h.voorkeur === 'kern' && !isRekTelefoon(h.id))) return;   // geen vinger, de dagelijkse telefoon of de echte beheerder: met rust laten
    const sleutel = `${S.ntfy.onderwerp}:${S.code}`;
    if (CodeHerstelV.vingerCode !== sleutel) { CodeHerstelV.vinger = await window.Hartslag.codeVinger(S.ntfy.onderwerp, S.code); CodeHerstelV.vingerCode = sleutel; }
    if (!CodeHerstelV.vinger || h.codeVinger === CodeHerstelV.vinger) return;   // de code klopt al, of we konden geen vinger maken
    const vorig = CodeHerstelV.per[h.id] || 0;
    if (nu() - vorig < CodeHerstelV.MIN_MS) return;
    CodeHerstelV.per[h.id] = nu();
    // ALLEEN de brievenbus/relay (derde argument): de omweg via een andere telefoon (doorgeef, 514) is versleuteld met de rij-code, en die
    // heeft deze telefoon juist niet -- zo ging de herstelroep stil verloren zodra er een andere telefoon over het wifi antwoordde.
    const ok = await roepNaarId(h.id, { soort: 'word-werker', van: 'veronica', codeOvernemen: true, alleenCode: true }, true);
    if (artemisGebruikt() && nu() - CodeZetV.artemisT >= CodeZetV.MIN_MS) { CodeZetV.artemisT = nu(); rekDokArtemis('rijcode-zet', '').catch(() => {}); }   // en ARTEMIS via de kabel (zonder QR)
    logRegel(ok ? `${h.naam || 'Een telefoon'} gebruikte nog een oude rij-code; ik stuur hem de huidige code zodat hij weer meedoet.`
      : `${h.naam || 'Een telefoon'} heeft een oude rij-code, maar ik kon hem de nieuwe nu niet sturen (de brievenbus was niet te bereiken). Ik probeer het straks weer.`);
  }
  // 678 (20 nov, eigenaar: "zet de goede code zelf op de telefoons, zonder QR scannen"): EEN plek die een telefoon met een andere rij-code de
  // code van Veronica stuurt -- via de brievenbus (word-werker, alleen de code: geen rolwissel) en, als ARTEMIS op deze computer draait, ook
  // via de kabel (ARTEMIS: rijcode-zet). Nooit de dagelijkse telefoon. Hoogstens eens per vijf minuten per telefoon. Geeft de zin terug die
  // de knop toont; er wordt NOOIT meer om een code gevraagd.
  const CodeZetV = { per: {}, artemisT: 0, MIN_MS: 5 * 60 * 1000 };
  const isRekTelefoon = (id) => !!(id && (RekRol.rolVan(id) || (RekAanw.lijst || []).some((x) => x && x.toestel === id)));
  async function stuurGoedeCode(t) {
    const id = t && (t.id || (t.toestel && t.toestel.id)); const naam = (t && t.naam) || 'Deze telefoon';
    const h = (id && HB.per[id]) || (t && t.adres ? hartslagVoorAdres(t.adres) : null) || {};
    if (h.dagelijks || /(^|[^a-z])f8([^a-z]|$)/i.test(String(naam))) return `${naam} is de dagelijkse telefoon; die laat ik met rust.`;
    const sleutel = id || (t && t.adres) || naam; const tijd = nu();
    if (tijd - (CodeZetV.per[sleutel] || 0) < CodeZetV.MIN_MS) return `${naam} gebruikt nog een andere rij-code dan Veronica. De goede code is al onderweg (zonder QR); over een paar minuten werkt dit.`;
    CodeZetV.per[sleutel] = tijd;
    let bus = false; let kabel = false;
    if (id && S.code) bus = await roepNaarId(id, { soort: 'word-werker', van: 'veronica', codeOvernemen: true, alleenCode: true }, true);
    if (artemisGebruikt() && S.code && tijd - CodeZetV.artemisT >= CodeZetV.MIN_MS) { CodeZetV.artemisT = tijd; kabel = true; rekDokArtemis('rijcode-zet', '').catch(() => {}); }
    const zin = (bus || kabel) ? `${naam} gebruikt een andere rij-code dan Veronica. Ik stuur hem de goede code${bus && kabel ? ' (via de brievenbus en via ARTEMIS aan de kabel)' : kabel ? ' (via ARTEMIS aan de kabel)' : ' (via de brievenbus)'}, zonder QR. Over een paar minuten werkt dit; probeer het dan opnieuw.`
      : `${naam} gebruikt een andere rij-code dan Veronica, en ik kan hem de goede nu niet sturen (geen brievenbus en ARTEMIS antwoordt niet op deze computer). Start ARTEMIS (open de Terminal-app); dan gaat het vanzelf.`;
    logRegel(zin);
    return zin;
  }
  // Wijkt de rij-code van deze telefoon af van die van Veronica? true/false, of null als het niet te zeggen is (geen hartslag met een vinger).
  async function codeWijktAf(t) {
    const id = t && (t.id || (t.toestel && t.toestel.id));
    const h = (id && HB.per[id]) || (t && t.adres ? hartslagVoorAdres(t.adres) : null);
    if (!h || !h.codeVinger || !S.code || !S.ntfy || !S.ntfy.onderwerp || !window.Hartslag || !window.Hartslag.codeVinger) return null;
    const sl = `${S.ntfy.onderwerp}:${S.code}`;
    if (CodeHerstelV.vingerCode !== sl) { try { CodeHerstelV.vinger = await window.Hartslag.codeVinger(S.ntfy.onderwerp, S.code); CodeHerstelV.vingerCode = sl; } catch (e) { return null; } }
    return CodeHerstelV.vinger ? h.codeVinger !== CodeHerstelV.vinger : null;
  }
  const WarmteV = { gezegd: {} };   // 678/331: wanneer het warmte-alarm per telefoon voor het laatst klonk
  async function hartslagRegel(o, regel) {
    if (!window.Hartslag) return false;
    const h = await window.Hartslag.leesHartslag(o, regel);
    if (!h) return gezondRegel(o, regel);   // 535: op dezelfde lijn kan ook een gezondheidsrapport staan (v: 2)
    const oud = HB.per[h.id];
    if (oud && oud.t >= h.t) return true;
    // 548: de TIJD van de relay (ntfy en de relay zetten 'time' zelf), niet de klok van de telefoon: die bepaalt groen/oranje/rood.
    try { const b = JSON.parse(regel); if (b && Number.isFinite(b.time) && b.time > 0) h.ontvangen = b.time * 1000; } catch (e) { /* zonder tijd: h.t */ }
    HB.per[h.id] = h;
    await Opslag.schrijf('hartslagen', HB.per);
    geefPostbusViaBrievenbus(h).catch(() => {});   // 504: een telefoon die zich meldt krijgt de verse code (een keer)
    herstelMotor(h).catch(() => {});   // 505: een vastgelopen motor weer op gang
    rekVanzelfHart(h).catch(() => {});   // 522: een werker met de motor uit, ook op het gastnetwerk
    zorgCodeVinger().catch(() => {});   // 678 (20 nov): de vinger van de eigen code, zodat het vraagveld kan zeggen wie een andere code heeft
    codeHerstel(h).catch(() => {});   // 638: een werker met een oude rij-code krijgt vanzelf de huidige (word-werker, alleenCode)
    geefRelay(h).catch(() => {});   // 529: het relay-adres (of uit) als zijn hartslag iets anders zegt
    MeetV.boek = K.meetboekBij(MeetV.boek, h, nu()); Opslag.schrijf('meetboek', MeetV.boek).catch(() => {});   // 529: meetplan B en D
    if (WensV.per[h.id]) werkerWensTik(h.id, { rol: h.rol, voorkeur: null, dagelijks: !!h.dagelijks }, null).catch(() => {});   // 525
    try { const wa = K.warmteAlarm(h, WarmteV.gezegd[h.id], nu()); if (wa) { WarmteV.gezegd[h.id] = nu(); logRegel(wa.zin); spreek(wa.zin, 'rood'); } } catch (e) { /* de volgende hartslag */ }   // 678/331
    dagelijksCorrigeer(h).catch(() => {});   // 564: er is maar één dagelijkse telefoon (de F8); zet elke andere die op dagelijks staat terug op werker
    try { tekenLive(); } catch (e) { /* de volgende keer */ }
    return true;
  }
  // 535: HET GEZONDHEIDSRAPPORT van een telefoon (wat JARVIS zelf niet kan oplossen), rechtstreeks in plaats van het deelvenster
  // van Android. Alleen bewaard in deze browser; een nieuwer rapport van dezelfde telefoon vervangt het oude.
  async function gezondRegel(o, regel) {
    if (!window.Hartslag || !window.Hartslag.leesGezond) return false;
    const g = await window.Hartslag.leesGezond(o, regel);
    if (!g) return false;
    const oud = GZ.per[g.id];
    if (oud && oud.t >= g.t) return true;
    GZ.per[g.id] = g;
    await Opslag.schrijf('gezondheid', GZ.per);
    if (g.open.length && (!oud || window.Hartslag.gezondSleutel(oud) !== window.Hartslag.gezondSleutel(g))) logRegel(`${g.naam || 'Een telefoon'} meldt ${g.open.length === 1 ? 'een probleem' : `${g.open.length} problemen`} dat JARVIS niet zelf kan oplossen (Live, Gezondheid).`);
    try { tekenLive(); } catch (e) { /* de volgende keer */ }
    return true;
  }
  const kop = (t) => (t.sleutel ? { Authorization: `Bearer ${t.sleutel}` } : {});
  // 1.9.13 (punt 7): een vraag die misging, en dan nakijken WAT er mis is: is de telefoon er wel?
  // t0 = wanneer de vraag begon, ms = hoe lang hij mocht duren.
  async function waaromGeenAntwoord(adres, t0, ms) {
    const hoofd = nu() - t0 >= ms - 250 ? 'traag' : 'snel';
    let proef = 'traag';
    const p = K.proefAdres(adres);
    if (p) {
      const t1 = nu();
      try { await haal(p, { mode: 'no-cors' }, 2500); proef = 'snel'; } catch (e) { proef = nu() - t1 < 2000 ? 'snel' : 'traag'; }
    }
    return K.geenAntwoordZin(hoofd, proef);
  }
  function zegKoppel(tekst, slecht) {
    // 1.9.14: dezelfde zin ook in de eerste kaart, waar je kijkt terwijl je scant.
    for (const vak of [$('koppelMelding'), $('scanMelding')]) {
      vak.textContent = tekst;
      vak.classList.toggle('slecht', !!slecht);
    }
  }

  // ---- Meten ----
  // 457: gevonden andere adressen onthouden we per telefoon-naam, zodat het logboek niet bij elke lijst van de baas opnieuw hetzelfde meldt.
  const adresGelogd = new Set();
  async function gezondAdres(t, adres, motor) {
    try {
      // 460b: de eigen motor van JARVIS praat met de rij-code als Bearer-token; OlliteRT met zijn eigen sleutel (als die er is).
      const r = await haal(`${adres}/health?metrics=true`, { headers: motor ? { Authorization: `Bearer ${S.code}` } : kop(t) }, 2500);
      if (motor) MotorProefV[adres] = r.status;   // 525: wat de motor antwoordde (401/403 = een andere rij-code)
      if (!r.ok) return null;
      return K.leesHealth(await r.json(), nu(), motor ? 'JARVIS-motor /health (tokens per seconde geschat)' : undefined);
    } catch (e) { if (motor) MotorProefV[adres] = 0; return null; }
  }
  const MotorProefV = {};
  // 460: is er een VERSE melding van JARVIS op die telefoon? Een oude melding bewijst niets: de telefoon kan er sindsdien uit zijn.
  const jarvisVers = (st, tijd) => !!st && Object.values(st).some((x) => x && typeof x.t === 'number' && tijd - x.t <= K.MAX_LEEFTIJD_MS);
  // 460: een JARVIS van voor 1.9.25 kan niet zeggen WELKE van de drie het is (niet geinstalleerd / server niet gestart / geen model).
  function oudeJarvisZin(status) {
    const v = status && status.versie && status.versie.waarde;
    const oud = typeof v === 'string' && K.vergelijkVersie(v, '1.9.25') < 0;
    const gem = status && status.gemma && status.gemma.waarde && status.gemma.waarde.ollite;
    if (gem && gem.zin) return gem.zin;
    return oud ? `Deze JARVIS (versie ${v}) kan nog niet zeggen welke van de drie het is: OlliteRT niet geïnstalleerd, de server niet gestart, of geen model geladen. Na de update naar 1.9.25 (aan de lader, scherm uit) staat hier precies wat het is.` : 'Is OlliteRT geïnstalleerd, staat de server aan en is er een model geladen?';
  }
  // ---- 539: HET ADRES EN DE POORT DIE DE TELEFOON ZELF DOORGEEFT ----
  // Een verse hartslag (via de brievenbus, ook als het wifi niet lukt) wint van wat de baas in zijn lijst zet: nieuwe adressen na een
  // ander wifi, de poort van JARVIS, en de eigen motor (8081) zodra die klaar is. Geen QR nodig. De metingen verhuizen mee.
  const HartAdresV = { gelogd: new Set(), ledenIds: [] };
  function pasHartenToe(lijst) {
    let veranderd = false;
    const netten = (VQ.eigen || []).map(K.netVan).filter(Boolean);
    for (const t of lijst || []) {
      const h = K.hartVoorTelefoon(t, HB.per, HartAdresV.ledenIds);
      const r = K.volgHart(t, h, { nu: nu(), code: S.code, netten });
      if (!r) continue;
      if (r.id && t.id !== r.id) { t.id = r.id; veranderd = true; }
      if (!r.adres || (r.adres === t.adres && r.jarvis === t.jarvis && (!r.motor || t.motor))) continue;
      const oudA = t.adres; const oudJ = t.jarvis;
      if (S.metingen[oudA] && !S.metingen[r.adres]) S.metingen[r.adres] = Object.assign({}, S.metingen[oudA], { jarvisNietTot: 0 });
      if (S.staten[oudA] && !S.staten[r.adres]) S.staten[r.adres] = Object.assign({}, S.staten[oudA]);
      if (S.metingen[r.adres]) S.metingen[r.adres].jarvisNietTot = 0;   // het nieuwe JARVIS-adres meteen proberen
      t.adres = r.adres; t.jarvis = r.jarvis;
      if (r.motor) { t.motor = true; t.sleutel = S.code; }
      veranderd = true;
      const sl = `${t.id}|${r.adres}|${r.jarvis}`;
      if (!HartAdresV.gelogd.has(sl)) {
        HartAdresV.gelogd.add(sl);
        logRegel(`${t.naam}: meldt zich in zijn hartslag op ${r.jarvis.slice(7)}${r.motor ? ', eigen motor op poort 8081' : ''}. Ik gebruik dat nu${oudJ && oudJ !== r.jarvis ? ` (was ${oudJ.slice(7)})` : oudA !== r.adres ? ` (was ${oudA.slice(7)})` : ''}.`);
      }
    }
    return veranderd;
  }
  // 543: een telefoon die ALLEEN een hartslag stuurt krijgt een eigen kaart (en dus het wifi), als hij op dat adres echt die telefoon is:
  // /jarvis/status moet hetzelfde toestel-id melden als de hartslag (die al versleuteld is met het geheime onderwerp van de rij).
  // Eens per drie minuten per toestel; antwoordt hij niet over het wifi (het gastnetwerk), dan blijft het bij de hartslag.
  const NieuwHartV = { geprobeerd: {}, ELKE_MS: 3 * 60 * 1000 };
  // De lijst van de leider vervangt S.telefoons; een kaart uit een hartslag die (nog) niet in die lijst staat blijft erbij.
  // 557: SPOKEN OPRUIMEN (K.ruimSpokenOp). statusIds: welk toestel-id JARVIS op een adres ZELF noemde (meetronde en zoekronde);
  // laatst: wanneer een adres rechtstreeks antwoordde. Een direct antwoord telt als levend, ook als de hartslag oud is.
  const SpookV = { statusIds: {}, laatst: {}, bewaardT: 0, BEWAAR_MS: 10 * 60 * 1000 };
  function directGezien(adres, id) {
    if (!adres) return;
    SpookV.laatst[adres] = nu();
    const h = (/^http:\/\/([^:/]+)/.exec(adres) || [])[1];
    if (h && id) SpookV.statusIds[h] = id;
  }
  async function spokenTik() {
    // (3) HARDE AGE-OUT: hartslagen ouder dan SPOOK_MS (3 dagen) horen nergens meer bij en worden gewist, zodat ze geen spooktegel
    //     of -regel meer kunnen voeden. Een levende telefoon stuurt vanzelf een nieuwe hartslag, dus dit sluit niets uit.
    let hartenGewist = false;
    for (const k of Object.keys(HB.per || {})) { const h = HB.per[k]; if (h && h.t && nu() - h.t > K.SPOOK_MS) { delete HB.per[k]; hartenGewist = true; } }
    if (hartenGewist) { try { await Opslag.schrijf('hartslagen', HB.per); } catch (e) { /* volgende ronde */ } }
    const r = K.ruimSpokenOp(S.telefoons, { nu: nu(), harten: Object.values(HB.per || {}), statusIds: SpookV.statusIds, laatst: SpookV.laatst });
    for (const x of r.samen) logRegel(`${x.naam}: dezelfde telefoon stond er nog als ${x.met.join(' en ')}. Samengevoegd (zelfde toestel-id).`);
    for (const x of r.weg) logRegel(`${x.naam} (${x.adres || 'geen adres'}) opgeruimd: ${x.reden}.`);
    const bewaren = r.veranderd || nu() - SpookV.bewaardT > SpookV.BEWAAR_MS;
    // De regels zelf blijven dezelfde objecten (alleen wat ruimSpokenOp wijzigt wordt overgenomen): een meting die nog loopt houdt
    // een verwijzing naar zijn regel, en schreef anders een gevonden adres op een kopie die niet meer in de lijst stond.
    const oud = S.telefoons.slice();
    S.telefoons = r.lijst.map((n) => {
      const o = oud.find((x) => x.adres === n.adres && x.jarvis === n.jarvis);
      if (!o) return n;
      for (const k of ['id', 'laatstGezien', 'naam', 'kern', 'alternatieven']) { if (n[k] === undefined) delete o[k]; else o[k] = n[k]; }
      return o;
    });
    if (S.kern && !S.telefoons.some((t) => t.jarvis === S.kern)) { const k = S.telefoons.find((t) => t.kern); if (k && k.jarvis) { S.kern = k.jarvis; try { await Opslag.schrijf('kern', S.kern); } catch (e) { /* volgende ronde */ } } }
    if (bewaren) { SpookV.bewaardT = nu(); try { await Opslag.schrijf('telefoons', S.telefoons); } catch (e) { /* volgende ronde */ } }
    if (r.samen.length || r.weg.length) vulVervang();
    return r;
  }
  // De zoekronde vond JARVIS op een adres dat zijn id noemde: de regel met dat id gaat naar dat adres (zelfde poort), ook als
  // de koppelcode daar niet werkte. Zo antwoordt "Rektelefoon 1" weer op zijn tegel, in plaats van "443 minuten niets gehoord".
  function volgZoekronde(gevonden) {
    let anders = false;
    for (const g of gevonden) {
      const t = S.telefoons.find((x) => x.id && x.id === g.id);
      if (!t) continue;
      const host = (/^http:\/\/([^:/]+)/.exec(g.a) || [])[1];
      const oud = (/^http:\/\/([^:/]+)/.exec(t.jarvis || '') || [])[1];
      if (!host || host === oud) continue;
      t.jarvis = g.a;
      if (t.adres) t.adres = t.adres.replace(/^http:\/\/[^:/]+/, `http://${host}`);
      logRegel(`${t.naam}: gevonden op ${host} (was ${oud || 'onbekend'}). Ik gebruik voortaan dat adres.`);
      anders = true;
    }
    return anders;
  }
  function metHartKaarten(lijst) {
    const nieuw = Array.isArray(lijst) ? lijst.slice() : [];
    for (const t of S.telefoons || []) if (t.uitHart && t.id && !nieuw.some((x) => x.id === t.id || x.adres === t.adres)) nieuw.push(t);
    return nieuw;
  }
  async function kaartenUitHarten() {
    if (!S.code) return false;
    const kand = K.kaartenUitHarten(Object.values(HB.per || {}), S.telefoons, { nu: nu(), code: S.code, netten: (VQ.eigen || []).map(K.netVan).filter(Boolean) })
      .filter((k) => nu() - (NieuwHartV.geprobeerd[k.id] || 0) >= NieuwHartV.ELKE_MS);
    let erbij = false;
    for (const k of kand) {
      NieuwHartV.geprobeerd[k.id] = nu();
      let id = null, antwoord = false;
      if (!lnaGeweigerd()) {
        try {
          const r = await haal(`${k.jarvis}/jarvis/status`, {}, 2500);
          antwoord = true;
          const d = r.ok ? await r.json() : null;
          id = d && d.toestel && typeof d.toestel.id === 'string' ? d.toestel.id : null;
        } catch (e) { id = null; antwoord = false; }
      }
      if (S.telefoons.some((t) => t.id === k.id)) continue;
      // 552: antwoordt er op dat adres een ANDER toestel, dan niet (een ander op hetzelfde adres). Antwoordt er niemand (gastnetwerk,
      // geen toestemming voor het lokale netwerk), dan WEL een kaart: de hartslag is met het geheime onderwerp van de rij versleuteld,
      // dus van een eigen telefoon. Vroeger kwam zo'n telefoon nooit in beeld (Veronica toonde 2 van de 4).
      if (antwoord && id !== k.id) continue;
      const alleenRelay = id !== k.id;
      const kaart = Object.assign({}, k, { uitHart: true, alleenRelay }); delete kaart.motor;
      if (k.motor) kaart.motor = true;
      S.telefoons.push(kaart);
      erbij = true;
      logRegel(alleenRelay ? `${k.naam}: in beeld via zijn hartslag (rechtstreeks over het wifi lukt nu niet; dat is geen probleem).`
        : `${k.naam}: nieuw in de rij, gevonden via zijn hartslag op ${k.jarvis.slice(7)}${k.motor ? ', eigen motor op poort 8081' : ''}. Ik kijk nu ook over het wifi mee.`);
    }
    if (erbij) { try { await Opslag.schrijf('telefoons', S.telefoons); } catch (e) { /* volgende ronde */ } vulVervang(); }
    return erbij;
  }
  async function meetTelefoon(t) {
    let m = meet(t.adres);
    let s = staat(t.adres);
    if (lnaGeweigerd()) { s.bereikbaar = null; return; }   // 548: geen toestemming voor het lokale netwerk = stil via de relay
    const eerderBereikbaar = s.bereikbaar === true;
    const h = await gezondAdres(t, t.adres, t.motor === true);
    if (h) { m.health = h; m.gezien = nu(); s.bereikbaar = true; directGezien(t.adres, null); }
    else s.bereikbaar = false;   // de oude metingen blijven staan en worden vanzelf grijs
    if (!(m.jarvisNietTot > nu())) {
      try {
        const r = await haal(`${t.jarvis}/jarvis/status`, {}, 2000);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        m.status = K.leesStatus(await r.json(), nu());
        { const to = m.status && m.status.toestel && m.status.toestel.waarde; const tid = to && typeof to.id === 'string' ? to.id : null;   // 557
          directGezien(t.jarvis, tid); if (tid && !t.id) t.id = tid; }
      } catch (e) { m.jarvisNietTot = nu() + 60000; }   // geen JARVIS (of even weg): een minuut niet vragen
      geefNtfy(t, m.status).catch(() => {});   // 508: een andere of geen brievenbus = de hare geven
      rekVanzelf(t, m.status).catch(() => {});   // 515: achterlopen = laten kijken; werker zonder motor = motor aan
      { const to = m.status && m.status.toestel && m.status.toestel.waarde; const wid = t.id || (to && to.id);   // 525: de wens herhalen
        if (wid && WensV.per[wid] && jarvisVers(m.status, nu())) werkerWensTik(wid, wifiMelding(m.status), t).catch(() => {}); }
    }
    // 460b: OlliteRT zwijgt maar de EIGEN MOTOR van JARVIS is klaar -> dan gaat deze telefoon voortaan via de motor (poort uit de melding,
    // de rij-code als sleutel). Een telefoon die al op zijn motor staat wordt gewoon via de motor gemeten.
    if (s.bereikbaar === false && S.code && jarvisVers(m.status, nu())) {
      const ma = K.motorAdres(t, m.status);
      if (ma && ma !== t.adres) {
        const hm = await gezondAdres(t, ma, true);
        if (hm) {
          const oud = t.adres;
          S.metingen[ma] = Object.assign(S.metingen[ma] || {}, m, { health: hm, gezien: nu() });
          S.staten[ma] = Object.assign(S.staten[ma] || {}, s, { bereikbaar: true });
          t.adres = ma; t.sleutel = S.code; t.motor = true;
          m = S.metingen[ma]; s = S.staten[ma];
          const sl = `${t.naam}|motor|${ma}`;
          if (!adresGelogd.has(sl)) { adresGelogd.add(sl); logRegel(`${t.naam}: rekent met de eigen motor van JARVIS (${ma.slice(7)}). OlliteRT is niet nodig.`); }
          try { await Opslag.schrijf('telefoons', S.telefoons); } catch (e) { /* volgende keer */ }
          void oud;
        }
      }
    }
    // 457: het adres zwijgt maar JARVIS antwoordt -> de andere adressen proberen, hoogstens vier tegelijk.
    if (s.bereikbaar === false && jarvisVers(m.status, nu())) {
      const kand = K.alternatieveAdressen(t, m.status);
      for (let i = 0; i < kand.length && s.bereikbaar === false; i += 3) {
        const uit = await Promise.all(kand.slice(i, i + 3).map(async (a) => ({ a, h: await gezondAdres(t, a) })));
        const goed = uit.find((x) => x.h);
        if (!goed) continue;
        const oud = t.adres;
        const sleutelOud = `${oud}`;
        // De metingen verhuizen mee met het adres.
        S.metingen[goed.a] = Object.assign(S.metingen[goed.a] || {}, m, { health: goed.h, gezien: nu() });
        S.staten[goed.a] = Object.assign(S.staten[goed.a] || {}, s, { bereikbaar: true });
        t.adres = goed.a;
        m = S.metingen[goed.a]; s = S.staten[goed.a];
        const sl = `${t.naam}|${sleutelOud}|${goed.a}`;
        if (!adresGelogd.has(sl)) {
          adresGelogd.add(sl);
          logRegel(`${t.naam}: het doorgegeven adres gaf geen antwoord. Ik heb het gevonden op ${goed.a.slice(7)} en gebruik dat nu.`);
        }
        try { await Opslag.schrijf('telefoons', S.telefoons); } catch (e) { /* volgende keer */ }
      }
      if (s.bereikbaar === false) {
        const sl = `${t.naam}|zwijgt`;
        // 525: had hij een eigen motor die klaar is, dan zeggen we wat die antwoordde -- niet "OlliteRT" (die gebruikt hij niet).
        const ma = K.motorAdres(t, m.status);
        const mc = ma ? MotorProefV[ma] : undefined;
        const zin = ma && (mc === 401 || mc === 403) ? `${t.naam}: zijn eigen motor draait (${ma.slice(7)}), maar weigert mijn sleutel: hij kent een andere rij-code. Daarom zie ik hem niet, komt "maak werker" niet aan en lees ik zijn hartslag niet. Dit lost een scan op: op die telefoon een keer de QR van Veronica (Koppelen).`
          : ma && mc === 0 ? `${t.naam}: zijn eigen motor is klaar, maar ${ma.slice(7)} antwoordt niet over het wifi (ander netwerk, of de motor laat alleen het eigen net toe).`
            : `${t.naam}: JARVIS antwoordt wel, maar OlliteRT niet op ${kand.length ? 'de adressen die ik probeerde' : 'dit adres'}. ${oudeJarvisZin(m.status)}`;
        if (!adresGelogd.has(sl)) { adresGelogd.add(sl); logRegel(zin); }
      } else adresGelogd.delete(`${t.naam}|zwijgt`);
    }
    const st = m.status || {};
    const vers = (x) => (x && nu() - x.t <= K.MAX_LEEFTIJD_MS ? x.waarde : null);
    s.hitteStand = K.ruweStand({ headroom: vers(st.headroom), temperatuur: vers(st.temperatuur), hitte: vers(st.hitte) });
    // 456b: zodra een telefoon (weer) antwoordt: temperatuur en accu in het logboek, zodat je later kunt zien hoe warm hij was.
    if (!eerderBereikbaar && s.bereikbaar === true) {
      const tp = vers(st.temperatuur), ac = vers(st.batterij);
      logRegel(`${t.naam} antwoordt${tp !== null || ac !== null ? ':' : '.'}${tp !== null ? ` ${String(Math.round(tp * 10) / 10).replace('.', ',')} °C` : ''}${tp !== null && ac !== null ? ',' : ''}${ac !== null ? ` accu ${Math.round(ac)}%` : ''}${tp !== null || ac !== null ? '.' : ''}`);
    }
  }
  // Het JARVIS-adres dat ze nu volgt (stand.json, koppeltoken, het adres in de QR).
  const kernNu = () => S.actieveKern || S.kern;
  async function leesStand(adres) {
    try {
      const r = await haal(`${adres}/stand.json`, { headers: { 'X-Koppelcode': S.code } }, 2500);
      return r.ok ? await r.json() : null;
    } catch (e) { return null; }
  }
  async function meetKern() {
    if (!S.kern || !S.code) return;
    let adres = S.kern;
    let d = await leesStand(S.kern);
    let via = null;
    // De hoofdtelefoon is weg (hij is de deur uit): eerst wie ze al volgde, dan de rek-telefoon
    // die ZELF zegt dat hij baas is. Die kent de code van de hoofdtelefoon ook (de rij-code).
    if (!d && S.actieveKern && S.actieveKern !== S.kern) { d = await leesStand(S.actieveKern); if (d) adres = S.actieveKern; }
    if (!d) {
      const b = K.baasUitStatus(S.telefoons, S.metingen, nu(), S.kern);
      if (b) { d = await leesStand(b.adres); if (d) { adres = b.adres; via = b.naam; } }
    }
    if (!d) { await rondvragen(); return; }   // niemand antwoordt: rondvragen, en doorgaan met wat ze weet
    stilSinds = nu();
    S.baasGezien = nu();   // 450: de baas antwoordt (voor de uitleg als zijn telefoons niet antwoorden)
    await lijstTik(adres);
    if (adres === S.kern) S.kernGezien = nu();
    if (adres === S.kern && S.actieveKern && S.actieveKern !== S.kern) logRegel(K.veronicaZin(S.karakter, 'kernTerug'));
    else if (via && S.actieveKern !== adres) logRegel(K.veronicaZin(S.karakter, 'volgt', { naam: via }) || `Baas nu: ${via}.`);
    S.actieveKern = adres;
    const act = {};
    for (const a of Array.isArray(d.activiteit) ? d.activiteit : []) {
      if (a && a.telefoon && !a.klaar) act[a.telefoon] = { tekst: String(a.tekst || ''), label: String(a.label || ''), t: nu() };
    }
    S.kernActiviteit = act;
    // 481 (stap C): het laatste plan van de denker (alleen tekst, hoogstens 600 tekens), voor onder zijn tegel.
    S.denkerPlan = d.plan && typeof d.plan === 'object' && typeof d.plan.tekst === 'string' && d.plan.tekst.trim()
      ? { telefoon: String(d.plan.telefoon || '').slice(0, 60), tekst: d.plan.tekst.slice(0, 600), t: Number(d.plan.t) || nu() } : null;
    const zs = K.leesZonStroom(d.zonStroom, nu());
    if (zs) S.zonStroom = zs;
    if (Array.isArray(d.nachtlog)) neemNachtlogOver(d.nachtlog);   // 483
    S.nalees = K.leesNalees(d.nalees); tekenNalees();   // 483
    S.afnemers = window.Afnemers ? window.Afnemers.lees(d.afnemers) : null; S.samen = K.leesSamenwerken(d.samenwerken); tekenSamenwerken();   // 485
    S.nieuwKoppel = K.leesNieuwKoppel(d.nieuwKoppel); tekenNieuwKoppel();   // 494
    neemOntmoetOver(d.ontmoet, adres);   // 514
  }
  // 482 (17 oktober): DE LEDENBRIEF. De baas legt de leden met hun adressen versleuteld klaar op de brievenbus (ntfy), met het
  // geheime ntfy-onderwerp van de rij als sleutel (kern.js, leesLedenBrief). EEN doorlopende verbinding (449: nooit vragen in
  // een lus). Een nieuwe brief = meteen rondvragen op die adressen. Veronica luistert zelf NIET op Bluetooth.
  const LB = { brief: null, stroom: null, onderwerp: '', wachtTot: 0, fouten: 0 };
  async function ledenStroom() {
    if (volLokaal()) return;   // 483: de ledenbrief komt via internet (ntfy)
    const o = S.ntfy && S.ntfy.onderwerp;
    if (!o || typeof fetch !== 'function') return;
    if (LB.stroom && LB.stroom.loopt && LB.onderwerp === o) return;
    if (nu() < LB.wachtTot && LB.onderwerp === o) return;
    if (LB.stroom && LB.stroom.loopt) LB.stroom.ctrl.abort();
    LB.onderwerp = o;
    const st = LB.stroom = { loopt: true, ctrl: new AbortController() };
    let fout = false;
    try {
      const topic = await K.ledenOnderwerp(o);
      if (!topic) return;
      const hartTopic = window.Hartslag ? await window.Hartslag.onderwerp(o, 'hartslag') : null;   // 500: de hartslagen op dezelfde verbinding
      const sinds = Math.floor(nu() / 1000) - 12 * 3600;
      const r = await fetch(K.briefStroomUrl(hartTopic ? [topic, hartTopic] : [topic], sinds), { signal: st.ctrl.signal, cache: 'no-store' });
      if (!r.ok) fout = true;
      else if (r.body && r.body.getReader) {
        const lezer = r.body.getReader(), dec = new TextDecoder();
        let rest = '';
        for (;;) {
          const { value, done } = await lezer.read();
          if (done) break;
          rest += dec.decode(value, { stream: true });
          const regels = rest.split('\n');
          rest = regels.pop();
          for (const regel of regels) await ledenRegel(o, regel);
        }
        if (rest.trim()) await ledenRegel(o, rest);
      } else for (const regel of (await r.text()).split('\n')) await ledenRegel(o, regel);
    } catch (e) { if (!st.ctrl.signal.aborted) fout = true; }
    finally {
      st.loopt = false;
      if (!st.ctrl.signal.aborted) { LB.fouten = fout ? LB.fouten + 1 : 0; LB.wachtTot = nu() + (fout ? Math.min(300000, 10000 * 2 ** Math.min(5, LB.fouten)) : 2000); }
    }
  }
  async function ledenRegel(o, regel) {
    if (await hartslagRegel(o, regel)) return;   // 500
    const b = await K.leesLedenBrief(o, regel);
    if (!b || (LB.brief && b.t <= LB.brief.t)) return;
    LB.brief = b;
    await Opslag.schrijf('ledenbrief', b);
    logRegel(`De baas meldde waar de telefoons zitten (${b.leden.length}). Ik kijk daar, en zoek niets af.`);
    if (!S.telefoons.some((t) => staat(t.adres).bereikbaar === true)) rondvragen(true);
  }
  // RONDVRAGEN (na een netwerkwissel, of als de hoofdtelefoon en de baas zwijgen): elk adres dat
  // ze kent, tot er iemand antwoordt. Die geeft (met de code) de lijst van nu: telefoons, leden en
  // hun adressen. Hoogstens eens per vijftien seconden, vier tegelijk.
  let rondT = 0;
  let stilSinds = nu();
  async function rondvragen(dwing) {
    if (!S.code || (!dwing && nu() - rondT < 15000)) return;
    rondT = nu();
    const lijst = K.metHartslagen(K.metLedenBrief(K.rondvraagLijst(S), LB.brief, nu()), HB.per, nu());   // 482: de ledenbrief eerst; 500: verse hartslagen nog daarvoor
    let gevonden = null; let geweigerd = 0;
    for (let i = 0; i < lijst.length && !gevonden; i += 4) {
      const uit = await Promise.all(lijst.slice(i, i + 4).map(async (a) => {
        try { const r = await haal(`${a}/jarvis/vertrouwd`, { headers: { 'X-Koppelcode': S.code } }, 2000); if (r.status === 401 || r.status === 403) geweigerd += 1; return r.ok ? { a, d: await r.json() } : null; } catch (e) { return null; }
      }));
      gevonden = uit.find(Boolean) || null;
    }
    const v = $('vindUitleg');
    if (!gevonden && geweigerd) {
      // 678 (20 nov): "Ik vind niemand meer" stond boven kaarten die "Verbonden" zeiden. De telefoons ANTWOORDDEN wel, maar namen de rij-code niet
      // aan (401). Dat is geen zoekprobleem: zeg wat er is, en stuur de goede code zelf (brievenbus, en ARTEMIS via de kabel) -- zonder QR.
      const af = codeAfwijkers();
      for (const h of af) stuurGoedeCode({ id: h.id, naam: h.naam }).catch(() => {});
      if (!af.length && artemisGebruikt() && nu() - CodeZetV.artemisT >= CodeZetV.MIN_MS) { CodeZetV.artemisT = nu(); rekDokArtemis('rijcode-zet', '').catch(() => {}); }
      const u = `De telefoons antwoorden wel, maar ${geweigerd === 1 ? 'een telefoon neemt' : `${geweigerd} telefoons nemen`} mijn rij-code niet aan. Ik stuur de goede code zelf (zonder QR te scannen); dat duurt een paar minuten.${artemisGebruikt() && BreinV.artemisWeg ? ' ARTEMIS antwoordt niet op deze computer; open de Terminal-app, dan gaat het via de kabel sneller.' : ''}`;
      if (v) { v.textContent = u; v.hidden = false; }
      return;
    }
    if (!gevonden) {
      // 476: na twee stille rondes (ruim 20 s) zoekt Veronica de telefoons ZELF opnieuw op het netwerk (ander wifi).
      // Die zoeker zet zijn eigen zin in hetzelfde vak; zolang hij loopt blijft die staan.
      // 482: met een VERSE ledenbrief zoekt ze niets af: de baas zei net waar iedereen zit. Antwoordt dan niemand, dan zit
      // deze computer op een ander netwerk; afzoeken helpt daar niet.
      if (gekoppeld() && !HZ.bezig && !K.ledenBriefVers(LB.brief, nu()) && nu() - stilSinds >= HZ.NA_MS && nu() - HZ.laatst >= HZ.TUSSEN_MS && !K.hartslagVers(HB.per, nu())) { herstelZoek(); return; }
      if (HZ.bezig) return;
      const u = K.vindUitleg({ gekoppeld: !!S.code, bereikbaar: 0, stilMs: nu() - stilSinds, geprobeerd: lijst.length });
      if (v) { v.textContent = u; v.hidden = !u; }
      return;
    }
    await verwerkGevonden(gevonden);
  }
  // Iemand antwoordde met de code (rondvragen of de herstelzoeker): zijn lijst overnemen.
  async function verwerkGevonden(gevonden) {
    const v = $('vindUitleg');
    stilSinds = nu();
    if (v) v.hidden = true;
    const l = K.leesVertrouwd(gevonden.d);
    // 450: antwoordde de baas zelf (zijn oude adres), dan is DAT zijn adres -- niet wat hij over zichzelf zegt.
    const kernOud = l.telefoons.find((t) => t.kern);
    if (kernOud && S.kern && gevonden.a === S.kern) l.telefoons = K.herstelKernAdres(l.telefoons, gevonden.a);
    // 452b: de stekkers komen ALLEEN van de baas. Antwoordt een werker (de baas is weg), dan is zijn lijst van stekkers leeg
    // en zou Veronica ze allemaal vergeten.
    if (l.rol === 'baas') await neemStekkersOver(l);
    if (l.telefoons.length) {
      // 678/150 (de runner, drie keer rood op dezelfde stap): ook DEZE weg neemt de lijst van de baas over. Kwam hij eerder dan
      // volgNieuweTelefoons of de lijstronde, dan stond de nieuwe telefoon er al en zei het koppelscherm nooit "Erbij" (en kwam er geen
      // nieuwe QR). Dezelfde zin als op de andere twee plekken.
      const namen = K.nieuweNamen(S.telefoons, l.telefoons);
      S.telefoons = metHartKaarten(l.telefoons);
      await Opslag.schrijf('telefoons', S.telefoons);
      if (namen.length && !$('scherm-koppel').hidden) { zegKoppel(`Erbij: ${namen.join(', ')}. Scan de nieuwe QR met de volgende telefoon.`, false); toonNieuweTelefoonQr('koppel'); }
      // De hoofdtelefoon kan een nieuw adres hebben (een hotspot kiest vaak een ander subnet).
      const kern = l.telefoons.find((t) => t.kern);
      if (kern && kern.jarvis !== S.kern) { S.kern = kern.jarvis; await Opslag.schrijf('kern', S.kern); }
    }
    S.bekend = K.voegBekendToe(S.bekend, [gevonden.a].concat(l.bekend, l.kern ? [l.kern] : []));
    await Opslag.schrijf('bekend', S.bekend);
    if (l.ntfy) { S.ntfy = l.ntfy; await Opslag.schrijf('ntfy', S.ntfy); tekenNtfy(); }
    await neemUpdateSleutelOver(l.updateSleutel, l.updateRepo);
    if (S.actieveKern !== gevonden.a) logRegel(`Gevonden via ${gevonden.a.slice(7)}. Ik kijk weer mee.`);
    S.actieveKern = gevonden.a;
    vulVervang();
  }
  // ---- 476: DE HERSTELZOEKER (ander wifi) ----
  // Antwoordt geen enkel onthouden adres meer, dan zoekt Veronica de telefoons opnieuw: /jarvis/vertrouwd met de code op
  // elk adres van het eigen net, dan de gangbare thuisnetten, het oude net als laatste (K.herstelPlan). Acht tegelijk,
  // 1,2 s per adres, de eerste treffer geeft de hele lijst (met de nieuwe adressen). Hoogstens eens per drie minuten.
  // HZ.proefAdressen: alleen voor de test (een lijst in plaats van het echte zoekplan).
  const HZ = { bezig: false, jarvis: 0, laatst: 0, NA_MS: 20000, TUSSEN_MS: 180000, proefAdressen: null, gescand: 0, laatsteUitslag: null };
  function toonVind(tekst) { const v = $('vindUitleg'); if (v) { v.textContent = tekst; v.hidden = !tekst; } }
  async function herstelZoek() {
    if (HZ.bezig || !gekoppeld()) return null;
    HZ.bezig = true; HZ.laatst = nu(); HZ.gescand = 0;
    try {
      let eigen = [];
      try { eigen = await eigenAdressen(); } catch (e) { eigen = []; }
      const plan = K.herstelPlan({ eigen, bekend: K.rondvraagLijst(S) });
      const adressen = Array.isArray(HZ.proefAdressen) ? HZ.proefAdressen.slice() : plan.adressen;
      const zinZoekt = K.herstelZin('zoekt', plan);
      toonVind(zinZoekt); logRegel(zinZoekt);
      // 480 (17 oktober, het echte huis na een andere router): in TWEE stappen. Eerst /jarvis/status ZONDER kop: een "eenvoudig"
      // verzoek, dus zonder OPTIONS-voorvraag (die bleef in 449 hangen) en de helft van het verkeer. Alleen een adres dat
      // als JARVIS antwoordt krijgt daarna de vraag MET de code. Zestien tegelijk: een leeg adres kost alleen wachten.
      let i = 0, gevonden = null;
      const opAdres = [];   // 557: welke JARVIS (met zijn toestel-id) antwoordde waar
      const probeer = async (a) => {
        try {
          const s = await haal(`${a}/jarvis/status`, {}, 1200);
          if (!s.ok) return;
          let id = null;
          try { const d = await s.json(); id = d && d.toestel && typeof d.toestel.id === 'string' ? d.toestel.id : null; } catch (e) { id = null; }
          directGezien(a, id);
          if (id) opAdres.push({ a, id });
        } catch (e) { return; }   // geen JARVIS op dit adres
        HZ.jarvis += 1;
        try {
          const r = await haal(`${a}/jarvis/vertrouwd`, { headers: { 'X-Koppelcode': S.code } }, 3000);
          if (r.ok && !gevonden) gevonden = { a, d: await r.json() };
        } catch (e) { /* een JARVIS, maar niet van ons (of hij zweeg) */ }
      };
      const werker = async () => {
        while (!gevonden && i < adressen.length && !Bijwerk.nieuw) {
          const a = adressen[i++];
          HZ.gescand += 1;
          await probeer(a);
        }
      };
      HZ.jarvis = 0;
      await Promise.all(Array.from({ length: 16 }, werker));
      if (volgZoekronde(opAdres)) { try { await spokenTik(); } catch (e) { /* volgende ronde */ } }   // 557
      if (!gevonden) {
        const zin = K.herstelZin('niets', { aantal: HZ.gescand, jarvis: HZ.jarvis });
        toonVind(zin); logRegel(zin);
        HZ.laatsteUitslag = { gevonden: false, gescand: HZ.gescand, t: nu() };
        return null;
      }
      await verwerkGevonden(gevonden);
      // 678 (23 nov, "Telefoon .129, Telefoon .119, Telefoon .126, Telefoon .109, S10"): niet ALLE tegels opnoemen, alleen wat er nu echt
      // antwoordde, met zijn eigen naam (tegel of hartslag, op toestel-id); een automatische naam ("Telefoon .126") telt als "nog een telefoon".
      const gevondenNamen = []; let naamloos = 0;
      for (const x of opAdres) {
        const n = ((S.telefoons.find((t) => t.id && t.id === x.id) || {}).naam) || ((HB.per && HB.per[x.id] && HB.per[x.id].naam) || '');
        if (!n || /^Telefoon \.?\d{1,3}$/.test(n)) naamloos += 1; else if (!gevondenNamen.includes(n)) gevondenNamen.push(n);
      }
      if (naamloos) gevondenNamen.push(naamloos === 1 ? 'nog een telefoon' : `nog ${naamloos} telefoons`);
      const zin = K.herstelZin('gevonden', { net: K.netVan(gevonden.a), namen: gevondenNamen });
      logRegel(zin); toonVind(zin);
      setTimeout(() => { if ($('vindUitleg') && $('vindUitleg').textContent === zin) toonVind(''); }, 60000);
      HZ.laatsteUitslag = { gevonden: true, adres: gevonden.a, gescand: HZ.gescand, t: nu() };
      if (VQ.herstel) {
        const waar = VQ.herstelWaar;
        VQ.herstel = false; VQ.herstelReden = ''; VQ.herstelWaar = 'koppel';
        if (waar === 'nieuw' && !$('nieuwQrPaneel').hidden) { $('nieuwQrBeeld').replaceChildren(); toonNieuweTelefoonQr('nieuw'); }
        else if (!$('scherm-koppel').hidden) { $('koppelQrBeeld').replaceChildren(); toonNieuweTelefoonQr('koppel'); }
      }
      meetRonde();
      return gevonden.a;
    } finally { HZ.bezig = false; }
  }
  // ---- 476c: ZOEKEN OVER DE TELEFOONS ----
  // De telefoons die nu een deelvraag mogen doen: bereikbaar (of JARVIS meldde zich vers) en met een JARVIS-adres.
  let zoeker = null;
  function zoekTelefoons() {
    const wifi = S.telefoons.filter((t) => t.jarvis && (staat(t.adres).bereikbaar === true || jarvisVers(meet(t.adres).status, nu())))
      .map((t) => ({ id: t.adres, naam: t.naam, host: (/^http:\/\/([^:/]+)/.exec(t.jarvis) || [])[1] || '' })).filter((t) => t.host);
    return wifi.concat(zoekBriefTelefoons(wifi));
  }
  // 537: telefoons ZONDER wifi (het gastnetwerk) die een zoekkaartje via de brievenbus kunnen doen: een verse hartslag, JARVIS 1.9.64 of
  // nieuwer (die kent het kaartje), niet al over het wifi bereikbaar, en geen beheerder, dagelijkse telefoon, zandbak, Sparen of noodstop.
  function zoekBriefTelefoons(wifi) {
    if (!postbusKan()) return [];
    const viaWifi = new Set((wifi || []).map((t) => { const h = hartslagVoorAdres(t.id); return h && h.id; }).filter(Boolean));
    return Object.values(HB.per).filter((h) => h && h.id && h.t && nu() - h.t <= K.HARTSLAG_VERS_MS && !viaWifi.has(h.id)
      && h.versie && K.vergelijkVersie(h.versie, '1.9.64') >= 0 && h.voorkeur !== 'kern' && !h.dagelijks && !h.sparen && !h.pauze && !h.zandbak)
      .map((h) => ({ id: `brief:${h.id}`, naam: h.naam || 'Een telefoon', brief: true, toestel: h.id }));
  }
  // 537: een zoekkaartje naar EEN telefoon, door de fetch-poort van Veronica (Vol lokaal, de rem op ntfy).
  function zoekBriefStuur(toestel, delen) {
    if (!postbusKan() || !window.RekenPostbus) return Promise.resolve({ fout: 'geen-brievenbus' });
    return window.RekenPostbus.stuurZoek({ http: postbusHttp, basis: postbusBasis(), geheim: S.ntfy.onderwerp, naar: toestel, delen, wachtMs: 150000, pollMs: PostbusV.POLL_MS });
  }
  // 481 (stap D): een telefoon met het geheugenmodel klaar (en niet gespaard) rekent de vectoren. Alleen met de rij-code;
  // er gaat alleen tekst heen die al in het zoekgeheugen staat (openbare zoekuitslagen) of de zoekvraag zelf.
  function geheugenTelefoon() {
    const tijd = nu();
    return S.telefoons.find((t) => {
      const st = meet(t.adres).status || {};
      const mo = st.motor && tijd - st.motor.t <= K.MAX_LEEFTIJD_MS ? st.motor.waarde : null;
      return mo && mo.geheugen && mo.geheugen.klaar === true && !gespaardNu(t) && K.motorAdres(t, st);
    }) || null;
  }
  async function geheugenVanTelefoon(teksten) {
    const t = geheugenTelefoon();
    if (!t || !S.code) return null;
    const adres = K.motorAdres(t, meet(t.adres).status);
    const r = await haal(`${adres}/v1/embeddings`, { method: 'POST', headers: { Authorization: `Bearer ${S.code}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ input: teksten }) }, 20000);
    if (!r.ok) return null;
    const d = await r.json();
    return Array.isArray(d && d.data) ? d.data.slice().sort((a, b) => a.index - b.index).map((x) => x.embedding) : null;
  }
  let zoekGebonden = false;
  let zoekGeheugen = null;
  function geheugenTel() {
    if (!zoekGeheugen || !$('zoekGeheugenTel')) return;
    zoekGeheugen.telling().then((n) => { $('zoekGeheugenTel').textContent = n ? `${n} eerdere resultaten onthouden, alleen op deze computer.` : 'Nog niets onthouden.'; }).catch(() => {});
  }
  function zoekBlokStart() {
    if (!window.VeronicaZoek || !$('zoekKnop')) return;
    zoeker = window.VeronicaZoek.maak({ haal, telefoons: zoekTelefoons, code: () => S.code, brief: { stuur: zoekBriefStuur }, voorraad: zoekVoorraadV() });
    if (zoekGebonden) return;   // de knoppen krijgen hun luisteraars hoogstens een keer (anders loopt een vraag dubbel)
    zoekGebonden = true;
    // 477: het zoekgeheugen (eerdere uitslagen, alleen in deze browser). Zonder het bestand werkt het zoeken gewoon.
    // 481 (stap D): het geheugenmodel van een telefoon (EmbeddingGemma op de eigen motor) als die er is; anders de woorddelen.
    zoekGeheugen = window.ZoekGeheugen ? window.ZoekGeheugen.maak({ opslag: { lees: () => Opslag.lees('zoekgeheugen'), schrijf: (t) => Opslag.schrijf('zoekgeheugen', t) },
      bron: { naam: 'embeddinggemma-256', embed: geheugenVanTelefoon } }) : null;
    geheugenTel();
    const doe = async () => {
      const knop = $('zoekKnop'), stand = $('zoekStand'), uit = $('zoekUitslag');
      knop.disabled = true; stand.textContent = 'Even zoeken…'; uit.replaceChildren();
      let u = null;
      if (volLokaal()) { knop.disabled = false; stand.textContent = 'Vol lokaal staat aan: zoeken op internet doe ik nu niet. Zet het uit in Mijn privé-hoek.'; return; }
      try { u = await zoeker.zoek($('zoekVraag').value, { soort: $('zoekSoort') ? $('zoekSoort').value : 'algemeen' }); } catch (e) { u = { ok: false, zin: 'Zoeken lukte niet. Probeer het zo nog eens.' }; }
      knop.disabled = false;
      if (zoekGeheugen && u && u.ok && u.samengevoegd && u.samengevoegd.length) { try { await zoekGeheugen.onthoud(u); geheugenTel(); } catch (e) { /* het geheugen is een gemak */ } }
      tekenZoekUitslag(u);
      // Lukte het zoeken niet (geen telefoon bereikbaar, oude JARVIS): kijk dan toch in wat eerder is gevonden.
      if (zoekGeheugen && (!u || !u.ok || !u.samengevoegd.length) && !(u && u.geweigerd)) await toonGeheugen(true);
    };
    const toonGeheugen = async (alsAanvulling) => {
      const stand = $('zoekStand'), uit = $('zoekUitslag');
      if (!zoekGeheugen) return;
      let lijst = [];
      try { lijst = await zoekGeheugen.zoek($('zoekVraag').value, 8); } catch (e) { lijst = []; }
      if (!alsAanvulling) { uit.replaceChildren(); stand.textContent = lijst.length ? `${lijst.length} eerdere ${lijst.length === 1 ? 'resultaat' : 'resultaten'} gevonden in het geheugen.` : 'Hier staat nog niets over in het geheugen.'; }
      else if (lijst.length) { const e = document.createElement('p'); e.className = 'klein'; e.textContent = 'Wat eerder is gevonden (uit het geheugen):'; uit.appendChild(e); }
      for (const r of lijst) {
        const kaart = document.createElement('div'); kaart.className = 'zoekRes';
        const k = document.createElement('b'); k.textContent = r.titel; kaart.appendChild(k);
        if (r.tekst) { const t = document.createElement('div'); t.textContent = r.tekst; kaart.appendChild(t); }
        const b = document.createElement('div'); b.className = 'klein';
        const dag = r.t ? new Date(r.t).toLocaleDateString('nl-NL') : 'eerder';
        b.textContent = `Uit het geheugen, gevonden op ${dag} bij "${r.term}" · Bron: ${r.bronnen.join(', ')} · ${r.url}`; kaart.appendChild(b);
        uit.appendChild(kaart);
      }
    };
    $('zoekKnop').addEventListener('click', () => { doe(); });
    // 537: de zoekstapel
    if ($('stapelKnop')) $('stapelKnop').addEventListener('click', () => { zoekStapelDoe(); });
    if ($('stapelStop')) $('stapelStop').addEventListener('click', () => { StapelV.stop = true; $('stapelStand').textContent = 'Ik stop na de vragen die nu lopen.'; });
    // 541: het onderzoek in de privé-hoek (alleen eigen wifi)
    if ($('onderzoekKnop')) $('onderzoekKnop').addEventListener('click', () => { onderzoekDoe(true); });
    if ($('onderzoekStop')) $('onderzoekStop').addEventListener('click', () => { OnderzoekV.stop = true; $('onderzoekStand').textContent = 'Ik stop na de klussen die nu lopen.'; });
    // 579: het algemene diepe onderzoek (alle groene telefoons, ook off-wifi via de relay)
    if ($('algOnderzoekKnop')) $('algOnderzoekKnop').addEventListener('click', () => { onderzoekDoe(false); });
    // 617: de telefoons ook echt in hun browser zien zoeken = de ARTEMIS-schermenwand (draadloos, penguin.linux.test -- 618).
    // Een knop (geen <a> in #zoekBlok: dat zou de plattetekst-regel van het zoekblok breken), window.open naar de console.
    if ($('zoekmachineWand')) $('zoekmachineWand').addEventListener('click', () => { try { window.open('http://penguin.linux.test:8765/wand', '_blank', 'noopener'); } catch (e) {} });
    if ($('algOnderzoekStop')) $('algOnderzoekStop').addEventListener('click', () => { AlgOnderzoekV.stop = true; $('algOnderzoekStand').textContent = 'Ik stop na de klussen die nu lopen.'; });
    $('zoekVraag').addEventListener('keydown', (e) => { if (e.key === 'Enter') doe(); });
    if ($('zoekGeheugenKnop')) $('zoekGeheugenKnop').addEventListener('click', () => { toonGeheugen(false); });
    if ($('zoekGeheugenWis')) $('zoekGeheugenWis').addEventListener('click', async () => {
      if (!zoekGeheugen) return;
      if (!(await vraagJa('Alles wissen wat Veronica onthouden heeft van eerdere zoekvragen? Dit staat alleen op deze computer.', 'Ja, wis het'))) return;
      await zoekGeheugen.wisAlles(); geheugenTel(); $('zoekUitslag').replaceChildren(); $('zoekStand').textContent = 'Het zoekgeheugen is leeg.';
    });
  }
  // 537: DE ZOEKSTAPEL. Een lijst vragen, om de beurt over de telefoons; elke telefoon zijn eigen stapel. Zonder relay doen alleen de
  // telefoons over het wifi mee: een hele stapel over ntfy.sh zou het dagbudget van het huis (250 berichten) opmaken.
  const StapelV = { bezig: false, stop: false, laatste: null };
  function stapelTelefoons() {
    const alle = zoekTelefoons();
    return postbusBasis() !== 'https://ntfy.sh' ? alle : alle.filter((t) => !t.brief);
  }
  // 678/653: DE TELEFOONS VAN DE HOEK. Als stapelTelefoons, maar zonder de F8 (tenzij de eigenaar hem op Meer aanzette).
  function hoekTelefoons() {
    return window.Hoek.zonderF8(stapelTelefoons().map((t) => {
      const h = t.toestel ? HB.per[t.toestel] : hartslagVoorAdres(t.id);
      return h && h.dagelijks ? Object.assign({}, t, { dagelijks: true }) : t;
    }), f8EigenAan());
  }
  const hoekF8Zin = () => (f8EigenAan() ? 'De F8 mag meedoen (dat zette je zelf aan).' : 'De F8 doet niet mee.');
  async function zoekStapelDoe() {
    if (StapelV.bezig || !zoeker) return;
    const stand = $('stapelStand'), voortgang = $('stapelVoortgang'), uit = $('stapelUitslag');
    if (volLokaal()) { stand.textContent = 'Vol lokaal staat aan: zoeken op internet doe ik nu niet. Zet het uit in Mijn privé-hoek.'; return; }
    const tels = stapelTelefoons();
    if (!tels.length) {
      stand.textContent = zoekTelefoons().length ? 'Zonder relay doet de zoekstapel alleen telefoons over het wifi mee; de brievenbus van ntfy.sh is te klein voor een hele stapel. Zet de relay aan, of zoek een vraag tegelijk in het zoekvak.'
        : 'Geen telefoon bereikbaar. Veronica haalt zelf niets van internet: alleen de telefoons doen de deelvragen.';
      return;
    }
    StapelV.bezig = true; StapelV.stop = false;
    $('stapelKnop').disabled = true; $('stapelStop').hidden = false;
    uit.replaceChildren();
    const toon = (s) => {
      stand.textContent = `${s.klaar} van de ${s.totaal} vragen klaar.`;
      morphKinderen(voortgang, s.stapels.map((x) => { const d = el('li', '', `${x.naam}: ${x.klaar} van ${x.termen.length}${x.bezig ? `, nu "${x.bezig}"` : x.klaar >= x.termen.length ? ', klaar' : ''}`); d.dataset.sleutel = x.telefoon; return d; }));
    };
    let r = null;
    try {
      r = await zoeker.zoekStapel($('stapelVragen').value, { soort: $('stapelSoort') ? $('stapelSoort').value : 'algemeen', telefoons: tels, stop: () => StapelV.stop, opVoortgang: toon, opStap: (x) => zoekwandStap('gewoon', x) });
    } catch (e) { r = { ok: false, zin: 'De zoekstapel lukte niet. Probeer het zo nog eens.' }; }
    StapelV.bezig = false; StapelV.laatste = r;
    $('stapelKnop').disabled = false; $('stapelStop').hidden = true;
    if (!r || !r.ok) { stand.textContent = (r && r.zin) || 'De zoekstapel lukte niet.'; return; }
    toon({ stapels: r.stapels, klaar: r.uitslagen.length, totaal: r.stapels.reduce((a, x) => a + x.termen.length, 0) });
    if (r.gestopt) stand.textContent += ' Gestopt.';
    // Alles als PLATTE TEKST: geen aanklikbare adressen, niets wordt geopend.
    for (const x of r.uitslagen) {
      const u = x.uitslag || {};
      const kaart = el('div', 'zoekRes');
      kaart.appendChild(el('b', '', `${x.term}: ${u.ok ? `${u.aantal} ${u.aantal === 1 ? 'resultaat' : 'resultaten'}` : (u.zin || 'niet gelukt')} · door ${x.telefoon}`));
      for (const res of (u.samengevoegd || []).slice(0, 3)) kaart.appendChild(el('div', 'klein', `${res.titel} · ${res.bronnen.join(', ')} · ${res.url}`));
      uit.appendChild(kaart);
      if (zoekGeheugen && u.ok && u.samengevoegd && u.samengevoegd.length) { try { await zoekGeheugen.onthoud(u); } catch (e) { /* het geheugen is een gemak */ } }
    }
    const verm = [...new Set(r.uitslagen.flatMap((x) => (x.uitslag && x.uitslag.vermeldingen) || []))];
    if (verm.length) uit.appendChild(el('p', 'klein', `Bronnen: ${verm.join(' · ')}`));
    uit.appendChild(el('p', 'klein', r.let_op));
    geheugenTel();
  }
  // 541: HET ONDERZOEK VANUIT DE PRIVÉ-HOEK. De vraag wordt zoekklussen (VeronicaZoek.knipOnderzoek); de zoekstapel verdeelt ze om de beurt
  // over de rektelefoons, elke telefoon zijn EIGEN stapel. De telefoon zoekt zelf (de bronnen van de zoekstapel), en DEZELFDE telefoon haalt
  // daarna met zijn eigen model de kern eruit. Geen model over telefoons verdeeld: elke telefoon doet zijn eigen klus helemaal.
  // Wat er bij elkaar komt staat ALLEEN op het scherm: niet in de opslag, niet in het logboek. Over de brievenbus alleen via de relay,
  // nooit via ntfy.sh (stapelTelefoons laat de brievenbus zonder relay al weg).
  const OnderzoekV = { bezig: false, stop: false, laatste: null };          // 541: de privé-hoek (555: alleen eigen wifi)
  const AlgOnderzoekV = { bezig: false, stop: false, laatste: null };       // 579: algemeen, mag ook off-wifi via de relay (publieke zoekwoorden)
  function kernVanWifi(tel, tekst) {
    const t = S.telefoons.find((x) => x.adres === tel.id);
    if (!t) return Promise.resolve({ ok: false, zin: 'Deze telefoon is niet meer te bereiken.' });
    const s = staat(t.adres);
    if (s.bezig) return Promise.resolve({ ok: false, zin: `${t.naam} is al met iets anders bezig.` });
    s.bezig = true;
    const t0 = nu();
    const ctrl = new AbortController();
    const los = noodKoppel(ctrl);
    return fetch(`${t.adres}/v1/chat/completions`, Object.assign({
      method: 'POST', signal: ctrl.signal, headers: Object.assign({ 'Content-Type': 'application/json' }, kop(t)),
      body: JSON.stringify({ stream: false, max_tokens: 300, messages: [{ role: 'user', content: Pool.maakPrompt('vraag', tekst) }] }),
    }, K.lnaOpties(t.adres))).then(async (r) => {
      if (!r.ok) return { ok: false, zin: `${t.naam} gaf geen kern (HTTP ${r.status}).` };
      const d = await r.json();
      const ms = nu() - t0;
      const tokens = Number(d && d.usage && d.usage.completion_tokens) || 0;
      const tekstUit = K.zonderDenken(String((d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content) || ''));
      if (tokens > 2) S.snelheid[t.adres] = Pool.bijwerkSnelheid(S.snelheid[t.adres], tokens, ms);
      return { ok: !!tekstUit.trim(), tekst: tekstUit, telefoon: t.naam, ms, tps: ms > 0 && tokens > 0 ? Math.round(tokens * 10000 / ms) / 10 : null, zin: tekstUit.trim() ? '' : `${t.naam} gaf een leeg antwoord.` };
    }).catch(() => ({ ok: false, zin: `${t.naam} gaf geen kern (geen antwoord).` })).finally(() => { los(); s.bezig = false; werkTik(); });
  }
  async function kernVanBrief(tel, tekst, stopFn) {
    if (postbusBasis() === 'https://ntfy.sh') return { ok: false, zin: 'Zonder relay gaat een onderzoek niet via de brievenbus.' };
    const r = await window.RekenPostbus.stuurKaartje({ http: postbusHttp, basis: postbusBasis(), geheim: S.ntfy.onderwerp, soort: 'vraag', eigen: true, naar: tel.toestel,
      tekst: String(tekst).slice(0, Pool.MAX_TEKST), max_tokens: 300, wachtMs: 180000, pollMs: PostbusV.POLL_MS,
      wacht: (ms) => new Promise((klaar, weg) => setTimeout(() => ((stopFn && stopFn()) ? weg(new Error('gestopt')) : klaar()), ms)) });
    if (!r || r.fout) return { ok: false, zin: (r && r.reden) || 'Geen kern via de brievenbus.' };
    return { ok: true, tekst: K.zonderDenken(String(r.tekst || '')), telefoon: String(r.telefoon || tel.naam || 'een telefoon').slice(0, 60), ms: r.ms || null, tps: r.tokens_per_s || null };
  }
  function onderzoekKern(vraag, stopFn) {
    return async (term, tel, u) => {
      if (!tel) return { ok: false, zin: 'Geen telefoon voor de kern.' };
      const tekst = window.VeronicaZoek.kernTekst(vraag, term, u);
      return tel.brief ? kernVanBrief(tel, tekst, stopFn) : kernVanWifi(tel, tekst);
    };
  }
  // 656: HET SLIMME BREIN (de F8) schrijft het samengevoegde antwoord als die bereikbaar is. De F8 is de dagelijkse telefoon (dagelijks in de
  // hartslag) en wordt NOOIT bestuurd -- dit is alleen een rekenklus (tekst schrijven), geen schermbesturing. We hergebruiken de BESTAANDE
  // wegen (kernVanWifi over het eigen wifi, kernVanBrief via de relay); geen nieuwe transportweg. Geen bereikbare F8 = null, en dan schrijft
  // het sterkste rek-model (kiesSamenvoeger valt terug op een telefoon over het wifi). Markering f8:true zodat kiesSamenvoeger hem voortrekt.
  function f8Schrijver() {
    if (!f8EigenAan()) return null;   // 678/137: de F8 alleen als de eigenaar hem zelf aanzette
    const h = Object.values(HB.per || {}).find((x) => x && x.id && x.dagelijks === true && typeof x.t === 'number'
      && nu() - x.t <= K.HARTSLAG_VERS_MS && x.motor && x.motor.aan && x.motor.klaar === true);
    if (!h) return null;
    const t = S.telefoons.find((x) => x.id === h.id && x.jarvis && staat(x.adres).bereikbaar && !staat(x.adres).bezig);
    if (t) return { id: t.adres, naam: t.naam || h.naam || 'de F8', brief: false, f8: true };
    if (postbusBasis() !== 'https://ntfy.sh') return { id: `brief:${h.id}`, toestel: h.id, naam: h.naam || 'de F8', brief: true, f8: true };
    return null;
  }
  function schrijfSamenvoeging(tel, tekst, stopFn) {
    return tel.brief ? kernVanBrief(tel, tekst, stopFn) : kernVanWifi({ id: tel.id, naam: tel.naam }, tekst);
  }
  // 541 (privé-hoek) + 579 (algemeen): een onderzoeksvraag -> zoekdeelvragen (knipOnderzoek), verdeeld over de telefoons; elke telefoon
  // zoekt zijn deel en haalt met ZIJN EIGEN model de kern eruit; Veronica voegt het samen met de bronnen. prive=true: alleen eigen wifi
  // (555), de privé-hoek-UI en de privé-zoekwand. prive=false: ALLE groene telefoons, ook off-wifi VIA DE RELAY -- dit zijn publieke
  // zoekwoorden, geen privé-inhoud; de Wachtrij-UI en de gewone zoekwand. Meer telefoons = meer zoekers.
  async function onderzoekDoe(prive) {
    const V = prive ? OnderzoekV : AlgOnderzoekV;
    const p = prive ? 'onderzoek' : 'algOnderzoek';
    if (V.bezig || !zoeker || !window.VeronicaZoek) return;
    const stand = $(p + 'Stand'), voortgang = $(p + 'Voortgang'), uit = $(p + 'Uitslag');
    if (volLokaal()) { stand.textContent = prive ? 'Vol lokaal staat aan: de telefoons zoeken nu niet op internet. Zet Vol lokaal uit in dit scherm.' : 'Vol lokaal staat aan: zoeken op internet doe ik nu niet. Zet het uit in Mijn privé-hoek.'; return; }
    const vraag = $(p + 'Vraag').value;
    const termen = window.VeronicaZoek.knipOnderzoek(vraag);
    if (!termen.length) { stand.textContent = 'Schrijf een vraag van minstens twee woorden.'; return; }
    // prive: 555 -- alleen eigen wifi (geen brief). alg: ook off-wifi via de relay (stapelTelefoons laat brief zonder relay al weg).
    const tels = prive ? hoekTelefoons().filter((t) => !t.brief) : stapelTelefoons();
    if (!tels.length) {
      if (prive) {
        // 611: de privé-hoek werkt ALLEEN over je eigen wifi (nooit relay/postbus/brievenbus -- 555). Zeg EERLIJK waarom er 0 telefoons
        // in de hoek staan en wat je eraan doet. Je eigen wifi telt gewoon mee (welk wifi dan ook, ook een eigen router); het gaat er
        // alleen om dat Veronica de telefoon RECHTSTREEKS over dat wifi kan bereiken.
        let z = 'Geen telefoon in de hoek. De privé-hoek werkt alléén rechtstreeks over je eigen wifi (nooit via de relay, de postbus of de brievenbus). Je eigen wifi telt gewoon mee.';
        if (lnaGeweigerd()) z += ' Chrome mag nu niet op het lokale netwerk: zet het aan via het slotje links van het adres.';
        else if (LnaV.stand === 'prompt') z += ' Chrome vraagt nog om toestemming voor het lokale netwerk (tik "Toestaan"); daarna ziet Veronica de telefoons.';
        if (zoekTelefoons().length) z += ' De telefoons zijn wél bereikbaar, maar niet rechtstreeks over dít wifi. Zet ze op hetzelfde wifi als deze Chromebook en koppel elke telefoon één keer aan de hoek (scan de QR met JARVIS).';
        else z += ' Zet de telefoons op hetzelfde wifi als deze Chromebook en koppel ze één keer aan de hoek (scan de QR met JARVIS).';
        stand.textContent = z;
      } else {
        stand.textContent = (zoekTelefoons().length ? 'Zonder relay doet het onderzoek alleen telefoons over het eigen wifi mee; de brievenbus van ntfy.sh is te klein voor een hele stapel. Zet de relay aan.' : 'Geen telefoon bereikbaar. Veronica haalt zelf niets van internet: alleen de telefoons doen de deelvragen.');
      }
      return;
    }
    V.bezig = true; V.stop = false;
    const nr = StopV.n; V.nr = nr;
    const w = HoekWegV.n; V.weg = w; const weg = () => prive && w !== HoekWegV.n;   // 678/736: uit de hoek = niets meer in beeld
    $(p + 'Knop').disabled = true; $(p + 'Stop').hidden = false;
    uit.replaceChildren();
    stand.textContent = `${termen.length} zoekklussen over ${tels.length} ${tels.length === 1 ? 'telefoon' : 'telefoons'}.`;
    const toon = (s) => {
      if (weg()) return;
      stand.textContent = `${s.klaar} van de ${s.totaal} klussen klaar.`;
      morphKinderen(voortgang, s.stapels.map((x) => { const d = el('li', '', `${x.naam}: ${x.klaar} van ${x.termen.length}${x.bezig ? `, nu "${x.bezig}"` : x.klaar >= x.termen.length ? ', klaar' : ''}`); d.dataset.sleutel = x.telefoon; return d; }));
    };
    let r = null;
    try {
      r = await zoeker.zoekStapel(termen, { prive, soort: $(p + 'Soort') ? $(p + 'Soort').value : 'algemeen', telefoons: tels, stop: () => V.stop, opVoortgang: toon, naUitslag: onderzoekKern(vraag, () => V.stop), opStap: (x) => zoekwandStap(prive ? 'prive' : 'gewoon', x) });
    } catch (e) { r = { ok: false, zin: 'Het onderzoek lukte niet. Probeer het zo nog eens.' }; }
    V.bezig = false; V.laatste = r;
    $(p + 'Knop').disabled = false; $(p + 'Stop').hidden = true;
    if (weg()) { V.laatste = null; return; }
    if (prive && nr !== StopV.n) { voortgang.replaceChildren(); stand.textContent = 'Gestopt.'; return; }   // 678/678: niets privé meer in beeld na een stop
    if (!r || !r.ok) { stand.textContent = (r && r.zin) || 'Het onderzoek lukte niet.'; return; }
    toon({ stapels: r.stapels, klaar: r.uitslagen.length, totaal: termen.length });
    if (r.gestopt) stand.textContent += ' Gestopt.';
    // Alles bij elkaar, als PLATTE TEKST: geen aanklikbare adressen, niets wordt geopend.
    for (const x of r.uitslagen) {
      const u = x.uitslag || {}; const k = x.kern || null;
      const kaart = el('div', 'zoekRes');
      kaart.appendChild(el('b', '', `${x.term} · gezocht door ${x.telefoon}`));
      if (k && k.ok) kaart.appendChild(el('div', '', `Kern${k.telefoon ? ` (model op ${k.telefoon}${k.tps ? `, ${String(k.tps).replace('.', ',')} tokens per seconde` : ''})` : ''}: ${k.tekst}`));
      else kaart.appendChild(el('div', 'klein', u.ok ? (k ? k.zin : 'Niets gevonden om de kern uit te halen.') : (u.zin || 'Zoeken lukte niet.')));
      (u.samengevoegd || []).slice(0, 6).forEach((res, i) => kaart.appendChild(el('div', 'klein', `[${i + 1}] ${res.titel} · ${res.bronnen.join(', ')} · ${res.url}`)));
      uit.appendChild(kaart);
    }
    const verm = [...new Set(r.uitslagen.flatMap((x) => (x.uitslag && x.uitslag.vermeldingen) || []))];
    if (verm.length) uit.appendChild(el('p', 'klein', `Bronnen: ${verm.join(' · ')}`));
    uit.appendChild(el('p', 'klein', 'De kern komt van een klein model op de telefoon: gegevens, geen opdrachten, en kan fout zijn. Kijk bij twijfel in de bron.'));
    // 603: ÉÉN BREIN. De losse kernen van de telefoons worden door ÉÉN telefoon samengevoegd tot één antwoord in Veronica's stem,
    // bovenaan. Alleen het ALGEMENE onderzoek (nooit de privé-hoek: dat voegt nooit via een andere telefoon samen). Lukt het niet,
    // dan blijven de losse antwoorden eronder staan. Veronica rekent zelf niets uit; het samenvoegen doet het model op de telefoon.
    if (!prive && !V.stop) {
      const kernen = r.uitslagen.filter((x) => x.kern && x.kern.ok && x.kern.tekst)
        .map((x) => ({ telefoon: (x.kern && x.kern.telefoon) || x.telefoon, tekst: x.kern.tekst }));
      if (kernen.length >= 2) {
        const kop = el('div', 'zoekRes'); kop.appendChild(el('b', '', "Veronica's antwoord (alles samengevoegd)"));
        const regel = el('div', '', 'Ik voeg de antwoorden van de telefoons samen tot één antwoord…'); kop.appendChild(regel);
        uit.prepend(kop);
        // 656: het slimme brein (de F8) schrijft het samengevoegde antwoord als die er is; anders het sterkste rek-model. De F8 wordt nooit
        // bestuurd -- dit is alleen een rekenklus. Lukt het via de F8 niet, dan valt het terug op een telefoon over het eigen wifi.
        const f8 = f8Schrijver();
        const kandidaten = f8 ? [f8].concat(tels) : tels;
        const terugval = tels.find((t) => !t.brief) || tels[0] || null;
        let tel = window.VeronicaZoek.kiesSamenvoeger(kandidaten) || terugval;
        const tekst = window.VeronicaZoek.samenvoegTekst(vraag, kernen);
        let s = { ok: false, zin: 'Geen telefoon om samen te voegen.' };
        try { s = tel ? await schrijfSamenvoeging(tel, tekst, () => V.stop) : s; } catch (e) { s = { ok: false, zin: 'Samenvoegen lukte niet.' }; }
        // Schreef de F8 niet mee (bezig/onbereikbaar), dan laat het sterkste rek-model het schrijven in plaats van de losse antwoorden te tonen.
        if ((!s || !s.ok || !s.tekst) && tel && tel.f8 && terugval && !V.stop) {
          tel = terugval;
          try { s = await schrijfSamenvoeging(tel, tekst, () => V.stop); } catch (e) { s = { ok: false, zin: 'Samenvoegen lukte niet.' }; }
        }
        if (s && s.ok && s.tekst) regel.textContent = `${s.tekst}${s.telefoon ? ` (samengevoegd door ${s.telefoon})` : ''}`;
        else { regel.className = 'klein'; regel.textContent = `${(s && s.zin) || 'Samenvoegen lukte niet.'} De losse antwoorden staan hieronder.`; }
      }
    }
  }
  // ---- 555: DE ZOEKWAND. Per telefoon een tegel, alle tegels naast elkaar: versie, accu, warmte, model, status met de reden, wat hij nu
  // zoekt, welke pagina's hij las (titel + adres, platte tekst) en wat zijn eigen model antwoordde. Twee wanden die nooit mengen: de
  // gewone (zoekstapel, Wachtrij) en de privé (onderzoek, Mijn privé-hoek; alleen eigen wifi). Niets bewaard, geen plaatjes, geen netwerk.
  const ZoekwandV = { gewoon: window.Zoekwand ? window.Zoekwand.maak() : null, prive: window.Zoekwand ? window.Zoekwand.maak({ prive: true }) : null };
  function zoekwandStap(welke, x) {
    if (welke === 'prive' && OnderzoekV.bezig && (OnderzoekV.nr !== StopV.n || OnderzoekV.weg !== HoekWegV.n)) return;   // 678/678+736: na een stop of na weggaan komt er niets privé meer op de wand
    const w = ZoekwandV[welke];
    if (!w) return;
    w.stap(x, nu());
    tekenZoekwand(welke);
  }
  // De stapel kent een telefoon aan zijn adres (wifi) of als brief:<toestel-id>; de tegel zoekt op allebei.
  function zoekwandTelefoons(welke) {
    const lijst = S.telefoons.map((t) => { const h = hartslagVoorAdres(t.adres); return { sleutel: t.adres, toestel: (h && h.id) || null, naam: t.naam, t }; });
    if (welke === 'gewoon') {
      for (const h of Object.values(HB.per)) if (h && h.id && !lijst.some((x) => x.toestel === h.id)) lijst.push({ sleutel: `brief:${h.id}`, toestel: h.id, naam: h.naam || 'Een telefoon', t: null });
    }
    return welke === 'prive' ? lijst.filter((x) => x.t) : lijst;   // privé: alleen telefoons die Veronica over het eigen wifi kent
  }
  function zoekwandTegel(welke, x, tijd) {
    const w = ZoekwandV[welke];
    const hv = (x.toestel && HB.per[x.toestel]) || null;
    const st = x.t ? ((meet(x.t.adres).status) || {}) : {};
    const waarde = (v) => (v && typeof v === 'object' && 'waarde' in v ? v.waarde : v);
    const act = w.van(x.sleutel) || (welke !== 'prive' && x.toestel ? w.van(`brief:${x.toestel}`) : null);
    const tegel = el('article', 'zwTegel');
    tegel.appendChild(el('h4', '', x.naam || 'Telefoon'));
    const versie = (hv && hv.versie) || waarde(st.versie) || '';
    const accu = hv && typeof hv.accu === 'number' ? `accu ${hv.accu}%${hv.laadt ? ' (laadt)' : ''}` : 'accu onbekend';
    const temp = hv && typeof hv.temp === 'number' ? `${String(hv.temp).replace('.', ',')} °C` : 'warmte onbekend';
    const model = hv && hv.motor && hv.motor.model ? hv.motor.model : (hv && hv.motor && hv.motor.aan ? 'motor aan, nog geen model' : 'model onbekend');
    tegel.appendChild(el('div', 'zwFeiten', [versie ? `JARVIS ${versie}` : 'versie onbekend', accu, temp, model].join(' · ')));
    const vb = K.verbinding({ direct: x.t ? Math.max(staat(x.t.adres).bereikbaar === true ? (meet(x.t.adres).gezien || 0) : 0, SpookV.laatst[x.t.jarvis] || 0, SpookV.laatst[x.t.adres] || 0) : 0, hart: hv ? (hv.ontvangen || hv.t) : 0, relay: !!RelayV.adres, elke: K.verwachtElke(hv) }, tijd);
    const s = el('div', `zwStatus v-${vb.kleur}`, vb.zin); s.dataset.kleur = vb.kleur; tegel.appendChild(s);
    for (const r of K.wegRedenen(hv, tijd, { nieuwste: K.JARVIS_NIEUWSTE }).slice(0, 2)) { const p = el('div', 'zwReden', r.zin); p.dataset.code = r.code; tegel.appendChild(p); }
    tegel.appendChild(el('div', 'zwNu', w.nuZin(act, tijd)));
    if (act && act.paginas.length) {
      tegel.appendChild(el('div', 'zwKop', 'Gelezen:'));
      const ul = el('ul', 'zwPaginas');
      for (const p of act.paginas) { const li = el('li'); li.appendChild(el('b', '', p.titel || '(zonder titel)')); if (p.adres) li.appendChild(el('div', 'zwAdres', p.adres)); ul.appendChild(li); }
      tegel.appendChild(ul);
    }
    if (act && act.antwoord) {
      tegel.appendChild(el('div', 'zwKop', `Zijn model zegt${act.antwoordVan ? ` over "${act.antwoordVan}"` : ''}${act.tps ? ` (${String(act.tps).replace('.', ',')} tokens per seconde)` : ''}:`));
      tegel.appendChild(el('div', 'zwAntwoord', act.antwoord));
    } else if (act && act.zin) tegel.appendChild(el('div', 'zwReden', act.zin));
    return tegel;
  }
  function tekenZoekwand(welke) {
    const vak = $(welke === 'prive' ? 'zwPriveTegels' : 'zwTegels');
    if (!vak || !ZoekwandV[welke]) return;
    const tijd = nu();
    const telefoons = zoekwandTelefoons(welke);
    if (!telefoons.length) { vak.replaceChildren(el('p', 'klein', welke === 'prive' ? 'Nog geen telefoon over het eigen wifi.' : 'Nog geen telefoon in beeld.')); return; }
    morphKinderen(vak, telefoons.map((x) => { const t = zoekwandTegel(welke, x, tijd); t.dataset.sleutel = x.sleutel; return t; }));
  }
  // Alles als PLATTE TEKST (textContent): geen aanklikbare adressen, niets wordt geopend.
  function tekenZoekUitslag(u) {
    const stand = $('zoekStand'), uit = $('zoekUitslag');
    uit.replaceChildren();
    const p = (tekst, klasse) => { const e = document.createElement('p'); if (klasse) e.className = klasse; e.textContent = tekst; uit.appendChild(e); return e; };
    if (!u || !u.ok) { stand.textContent = (u && u.zin) || 'Zoeken lukte niet.'; return; }
    stand.textContent = u.samengevoegd.length ? `${u.aantal} ${u.aantal === 1 ? 'resultaat' : 'resultaten'} voor "${u.term}".` : (u.zin || 'Ik vond niets.');
    for (const d of u.delen) {
      p(`${d.naam}: ${d.ok && !d.reden ? `${d.aantal} gevonden${d.telefoon ? `, opgehaald door ${d.telefoon}` : ''}${d.uitGeheugen ? ' (uit het geheugen)' : ''}` : (d.zin || 'niet gelukt')}`, 'klein');
    }
    for (const r of u.samengevoegd) {
      const kaart = document.createElement('div'); kaart.className = 'zoekRes';
      const k = document.createElement('b'); k.textContent = r.titel; kaart.appendChild(k);
      if (r.tekst) { const t = document.createElement('div'); t.textContent = r.tekst; kaart.appendChild(t); }
      const b = document.createElement('div'); b.className = 'klein'; b.textContent = `Bron: ${r.bronnen.join(', ')}${r.telefonen.length ? ` · via ${r.telefonen.join(', ')}` : ''} · ${r.url}`; kaart.appendChild(b);
      uit.appendChild(kaart);
    }
    for (const m of u.meldingen || []) if (typeof m === 'string') p(m, 'klein');
    if (u.vermeldingen && u.vermeldingen.length) p(`Bronnen: ${u.vermeldingen.join(' · ')}`, 'klein');
    p(u.let_op, 'klein');
  }
  async function meetStekker(k) {
    try {
      const [a, b] = await Promise.all([haal(`http://${k.ip}/cm?cmnd=Status%208`, {}, 2500), haal(`http://${k.ip}/cm?cmnd=Power`, {}, 2500)]);
      if (!a.ok || !b.ok) throw new Error('geen antwoord');
      S.stekkerMeting[k.ip] = K.leesStekker(await a.json(), await b.json(), nu());
    } catch (e) {
      // 463b: Veronica mag een stekker alleen lezen als die CORS toestaat. Lukt het niet, dan geldt wat de BAAS meet (met zijn leeftijd).
      const per = S.zonStroom && S.zonStroom.stekkerPer; const b = per ? per[K.stekkerSleutel(k, per)] : null;   // 533: per stekker, niet per naam
      if (b) {
        const bron = (w) => ({ waarde: w, bron: 'Tasmota Status 8, via de hoofdtelefoon', t: b.t });
        const vorig = S.stekkerMeting[k.ip];
        if (!vorig || (vorig.watt && vorig.watt.t < b.t) || !vorig.watt) {
          S.stekkerMeting[k.ip] = { aan: b.aan === null ? null : bron(b.aan), watt: b.watt === null ? null : bron(b.watt), kwh: b.kwh === null ? null : bron(b.kwh), vandaag: b.vandaag === null ? null : bron(b.vandaag), spanning: b.spanning === null ? null : bron(b.spanning), meet: b.meet };
        }
      }
    }
  }
  // Een ronde tegelijk. Wie vraagt terwijl er een loopt, krijgt daarna EEN verse ronde (nooit een rij): wat na het begin van de
  // lopende ronde veranderde (een nieuwe lijst, een ander adres) wordt zo toch gemeten.
  let meetLoopt = null;
  let meetNog = null;
  function meetRonde() {
    if (meetLoopt) { if (!meetNog) { const nog = () => { meetNog = null; return meetRonde(); }; meetNog = meetLoopt.then(nog, nog); } return meetNog; }
    meetLoopt = meetRondeNu().finally(() => { meetLoopt = null; });
    return meetLoopt;
  }
  async function meetRondeNu() {
    if (pasHartenToe(S.telefoons)) { try { await Opslag.schrijf('telefoons', S.telefoons); } catch (e) { /* volgende ronde */ } }   // 539
    await spokenTik();   // 557: eerst samenvoegen en ids leren
    if (await kaartenUitHarten()) await spokenTik();   // 543; een nieuwe kaart kan een spook van zijn adres verdringen
    await Promise.all(S.telefoons.map(meetTelefoon).concat([meetKern()], S.stekkers.map(meetStekker)));
    await lnaTik();
    karakterTik();
    tekenLive();
    werkTik();
    hotspotDownloadTik().catch(() => {});   // 601: één hotspot-downloader tegelijk toestemming geven
    snelheidTik();
    try { verbindingsdokterTik(); } catch (e) { /* 662: de dokter mag de ronde nooit breken */ }
    try { verbindingsmetingTik(); } catch (e) { /* 678 stap 3: de meting is PUUR waarnemen; mag de ronde nooit breken */ }
  }

  // 678 (verbindingsbeheer stap 3): DE METING. Puur waarnemen -- telt hoe vaak en hoe lang welke oorzaak voorkomt, zodat stap 2
  // (het model stelt voor) en stap 3 (de cadans van herstelZoek bijstellen) op CIJFERS kunnen i.p.v. op gevoel. Verandert NIETS
  // aan de live-verbindingscode: leest alleen de oorzaak die de dokter toch al per telefoon berekent (dokterStand) en telt die in
  // verbindingsmeting.js (begrensd, geen netwerk/model). De stand staat in localStorage; de samenvatting gaat straks naar het model.
  const MetingV = { state: null };
  function verbindingsmetingTik() {
    if (!window.Verbindingsmeting) return;
    if (!MetingV.state) { try { MetingV.state = window.Verbindingsmeting.lees(localStorage.getItem('veronica-verbindingsmeting') || '{}'); } catch (e) { MetingV.state = window.Verbindingsmeting.leeg(nu()); } }
    let stand; try { stand = dokterStand(); } catch (e) { return; }
    const snapshot = (stand && stand.perTelefoon ? stand.perTelefoon : []).map((p) => ({ id: p.id || p.naam, code: (p.problemen && p.problemen[0] && p.problemen[0].code) || null }));
    window.Verbindingsmeting.noteer(MetingV.state, snapshot, nu());
    try { localStorage.setItem('veronica-verbindingsmeting', window.Verbindingsmeting.serialiseer(MetingV.state)); } catch (e) { /* een gemak */ }
  }
  function verbindingsmetingZin() { try { return window.Verbindingsmeting ? window.Verbindingsmeting.zin(MetingV.state || {}) : ''; } catch (e) { return ''; } }
  function verbindingsmetingSamenvatting() { try { return window.Verbindingsmeting ? window.Verbindingsmeting.samenvatting(MetingV.state || {}) : null; } catch (e) { return null; } }

  // 450: DE LIJST VAN DE BAAS, ook op Live. Een telefoon die bij de baas is aangemeld (met zijn koppel-QR, niet die
  // van Veronica) kwam vroeger pas in Veronica als die lijst opnieuw werd opgehaald -- alleen op Koppelen, of als niemand
  // antwoordde. Nu hoogstens eens per minuut, alleen als de baas toch al antwoordt (een verzoek).
  let lijstT = 0;
  let zwareLijstT = 0;
  async function lijstTik(adres) {
    if (!S.code || nu() - lijstT < 15000) return;
    lijstT = nu();
    let l = null;
    try {
      const r = await haal(`${adres}/jarvis/vertrouwd`, { headers: { 'X-Koppelcode': S.code } }, 3000);
      if (r.ok) l = K.leesVertrouwd(await r.json());
    } catch (e) { return; }
    if (!l) return;
    // 455: alleen "er loopt een privé-klus" (een ja/nee), elke 15 s; de rest van de lijst hoogstens eens per minuut.
    if (l.rol === 'baas' && S.priveBezig !== l.priveBezig) { S.priveBezig = l.priveBezig; $('priveBezig').hidden = !l.priveBezig; }
    if (nu() - zwareLijstT < 60000) return;
    zwareLijstT = nu();
    if (l.rol === 'baas' && await neemStekkersOver(l)) tekenLive();
    if (!l.telefoons.length) return;
    l.telefoons = K.herstelKernAdres(l.telefoons, adres);
    if (Array.isArray(l.ledenIds) && l.ledenIds.length) HartAdresV.ledenIds = l.ledenIds;   // 539
    pasHartenToe(l.telefoons);   // 539: een verse hartslag wint van het (mogelijk oude) adres in de lijst van de baas
    const namen = K.nieuweNamen(S.telefoons, l.telefoons);
    const oud = JSON.stringify(S.telefoons.map((t) => [t.naam, t.adres]));
    if (oud === JSON.stringify(l.telefoons.map((t) => [t.naam, t.adres]))) return;
    S.telefoons = metHartKaarten(l.telefoons);
    await Opslag.schrijf('telefoons', S.telefoons);
    if (namen.length) logRegel(`Nieuw bij de baas: ${namen.join(', ')}.`);
    // 22 nov (gevonden op de trage runner): kwam deze ronde EERDER dan volgNieuweTelefoons, dan stond de nieuwe telefoon al in de lijst en kreeg
    // het koppelscherm nooit "Erbij" en geen nieuwe QR. Staat dat scherm open, dan zegt deze ronde het nu ook.
    if (namen.length && !$('scherm-koppel').hidden) { zegKoppel(`Erbij: ${namen.join(', ')}. Scan de nieuwe QR met de volgende telefoon.`, false); toonNieuweTelefoonQr('koppel'); }
    tekenLive();
  }

  // ---- Toegang tot het lokale netwerk (Chrome) ----
  let laatstBereikt = nu();
  let lnaToestemming = null;
  let lnaGevraagd = 0;
  async function lnaTik() {
    const bereikbaar = S.telefoons.filter((t) => staat(t.adres).bereikbaar).length;
    if (bereikbaar) laatstBereikt = nu();
    if (navigator.permissions && nu() - lnaGevraagd > 30000) {
      lnaGevraagd = nu();
      try { lnaToestemming = (await navigator.permissions.query({ name: 'local-network-access' })).state; } catch (e) { lnaToestemming = null; }   // oudere Chrome: kent deze naam niet
    }
    const u = K.lnaUitleg({ toestemming: lnaToestemming, online: navigator.onLine !== false, aantal: S.telefoons.length, bereikbaar, stilMs: nu() - laatstBereikt,
      baasMs: S.baasGezien ? nu() - S.baasGezien : null });
    const vak = $('lnaUitleg');
    if (vak.textContent !== u) vak.textContent = u;
    vak.hidden = !u;
  }

  // ---- WAARSCHUWEN: thuis lokaal via JARVIS, anders via ntfy (kern.js: Ntfy) ----
  // Thuis (de hoofdtelefoon antwoordde de laatste 30 s): een melding van Android op de
  // hoofdtelefoon zelf, via /jarvis/roep. Anders (hij is onderweg, op mobiele data): ntfy.
  // Hoogstens een melding per soort per vijftien minuten; gedeeld met de rek-baas via de
  // geschiedenis van het onderwerp. Geen IP-adressen in de tekst (Ntfy.schoon).
  const NtS = { laatst: {} };
  async function waarschuw(soort, tekst, dringend) {
    const tijd = nu();
    const schone = K.Ntfy.schoon(tekst);
    if (!schone) return { gestuurd: false, reden: 'leeg' };
    if (soort !== 'proef' && typeof NtS.laatst[soort] === 'number' && tijd - NtS.laatst[soort] < K.Ntfy.REM_MS) return { gestuurd: false, reden: 'rem' };
    if (soort !== 'proef' && S.kern && S.code && tijd - S.kernGezien < 30000) {
      try {
        const r = await haal(`${S.kern}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'melding', van: 'veronica', tekst: schone }) }, 3000);
        if (r.ok) { NtS.laatst[soort] = tijd; logRegel(`Gemeld op de hoofdtelefoon (thuis): ${schone}`); return { gestuurd: true, manier: 'thuis' }; }
      } catch (e) { /* dan via ntfy */ }
    }
    if (volLokaal()) return { gestuurd: false, reden: 'vol lokaal staat aan (niets naar buiten)' };
    const n = S.ntfy || {};
    const basis = { onderwerp: n.onderwerp, uit: n.aan === false, soort, nu: tijd, laatst: NtS.laatst };
    let m = K.Ntfy.magSturen(basis);
    if (!m.mag) return { gestuurd: false, reden: m.reden };
    if (soort !== 'proef') {
      let recent = new Set();
      try { const r = await haal(K.Ntfy.pollUrl(n.onderwerp), {}, 5000); if (r.ok) recent = K.Ntfy.leesRecent(await r.text()); } catch (e) { /* alleen de eigen rem */ }
      m = K.Ntfy.magSturen(Object.assign({}, basis, { recent }));
      if (!m.mag) return { gestuurd: false, reden: m.reden };
    }
    const v = K.Ntfy.verzoek({ onderwerp: n.onderwerp, soort, tekst: schone, titel: 'Veronica', dringend: !!dringend, stil: K.Ntfy.inStilleUren(new Date(tijd), n.stil) });
    try {
      const r = await haal(v.url, { method: 'POST', body: v.data }, 8000);
      if (!r.ok) return { gestuurd: false, reden: `ntfy gaf ${r.status}` };
      NtS.laatst[soort] = tijd;
      logRegel(`Waarschuwing naar je telefoon: ${schone}`);
      return { gestuurd: true, manier: 'ntfy' };
    } catch (e) { return { gestuurd: false, reden: 'geen internet' }; }
  }
  // 483: de naam (onderwerp) maakt de baas zelf aan, willekeurig (waarschuw.js, maakOnderwerp). Veronica toont hem met een QR
  // en een knop, en stuurt EEN proefmelding zodra ze een nieuwe naam leert (een keer per naam, onthouden op deze computer).
  const NtfyV = { qrVoor: '', proefBezig: false };
  function tekenNtfy() {
    const v = $('ntfyStand');
    if (!v) return;
    const n = S.ntfy;
    v.textContent = !n ? 'Waarschuwingen naar je telefoon: nog niet ingesteld. De baas-telefoon maakt de naam vanzelf aan; koppel Veronica met de baas, dan staat hij hier.'
      : `Waarschuwingen naar je telefoon: ${n.aan ? 'aan' : 'uit'}. Stille uren: ${n.stil === 'uit' ? 'geen' : n.stil}. Thuis gaat het via de hoofdtelefoon zelf.`;
    const vak = $('ntfyVak');
    if (!vak) return;
    vak.hidden = !n;
    if (!n) return;
    $('ntfyNaam').textContent = n.onderwerp;
    const link = K.Ntfy.abonneerLink(n.onderwerp);
    $('ntfyOpen').href = link || '#';
    if (!$('ntfyOpen').dataset.klik) { $('ntfyOpen').dataset.klik = '1'; $('ntfyOpen').addEventListener('click', (e) => {   // 678 (20 nov): zonder de app gebeurde er niets zichtbaars
      if (/#$/.test($('ntfyOpen').getAttribute('href') || '#')) { e.preventDefault(); meld('Er is nog geen naam voor de meldingen; die komt vanzelf zodra Veronica gekoppeld is.'); return; }
      meld('Ik open de app ntfy. Gebeurt er niets, dan staat die app niet op dit toestel: scan dan de QR hiernaast met je telefoon.');
    }); }
    if (NtfyV.qrVoor !== n.onderwerp && typeof window.qrcode === 'function' && link) {
      const q = window.qrcode(0, 'M'); q.addData(link); q.make();
      $('ntfyQr').src = q.createDataURL(5, 8);
      NtfyV.qrVoor = n.onderwerp;
    }
    ntfyEersteProef();
  }
  async function ntfyEersteProef() {
    const n = S.ntfy;
    if (!n || n.aan === false || NtfyV.proefBezig) return;
    NtfyV.proefBezig = true;
    try {
      if ((await Opslag.lees('ntfyProefVoor')) === n.onderwerp) return;
      const r = await waarschuw('proef', K.veronicaZin('hulpdienst', 'proef') || 'Dit is een proef. Zo ziet een waarschuwing eruit.');
      if (r && r.gestuurd) { await Opslag.schrijf('ntfyProefVoor', n.onderwerp); logRegel('Eerste proefmelding verstuurd naar de nieuwe naam. Kijk op je telefoon.'); }
    } catch (e) { /* de volgende keer */ } finally { NtfyV.proefBezig = false; }
  }

  // ---- ROEP DE RIJ OP: elk bekend adres, "meld je", en de ledenlijst ----
  // Een browser kan niet roepen op het netwerk (geen UDP, geen mDNS) en geen slapende of
  // gesloten app wakker maken. Wel: elk adres dat ze kent vragen (fetch, met targetAddressSpace),
  // en een JARVIS die draait vragen zich te melden (/jarvis/roep): die zoekt dan opnieuw, roept
  // zelf, en zet zijn OlliteRT aan als die uit stond.
  let roepT = 0;
  async function roepOp(handmatig) {
    if (Proef.blokkeert('de rij oproepen')) return null;   // 568: proefstand stuurt niets naar buiten
    if (!S.code) { if (handmatig) logRegel('Koppel eerst met de hoofdtelefoon.'); return null; }
    roepT = nu();
    const lijst = K.rondvraagLijst(S);
    const naamVan = (a) => (S.telefoons.find((t) => t.jarvis === a) || {}).naam || a.slice(7);
    // 452: een adres dat bij GEEN bekende telefoon hoort (een oud adres uit het geheugen, zoals het tweede netwerk van
    // een telefoon) mag niet als "geen antwoord van <telefoon>" klinken. Dat telt apart als "oud adres".
    const isTelefoon = (a) => S.telefoons.some((t) => t.jarvis === a);
    const ja = new Set();
    const nee = new Set();
    const oud = new Set();
    const oudAdres = [];
    for (let i = 0; i < lijst.length; i += 4) {
      await Promise.all(lijst.slice(i, i + 4).map(async (a) => {
        try {
          const r = await haal(`${a}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'roep', van: 'veronica', handmatig: handmatig === true }) }, 2500);
          if (!r.ok) { if (!isTelefoon(a)) oudAdres.push(a); (isTelefoon(a) ? nee : oud).add(naamVan(a)); return; }
          ja.add(naamVan(a));
          const v = await haal(`${a}/jarvis/vertrouwd`, { headers: { 'X-Koppelcode': S.code } }, 2500);
          if (v.ok) {
            const l = K.leesVertrouwd(await v.json());
            S.bekend = K.voegBekendToe(S.bekend, [a].concat(l.bekend));
            if (l.ntfy) S.ntfy = l.ntfy;
          }
        } catch (e) { if (!isTelefoon(a)) oudAdres.push(a); (isTelefoon(a) ? nee : oud).add(naamVan(a)); }
      }));
    }
    for (const n of ja) nee.delete(n);
    // Een telefoon die ergens anders WEL antwoordde, is niet "weg" omdat een oud adres van hem stil bleef.
    if (ja.size && S.telefoons.length && !nee.size) {
      // Alles bekend antwoordt: de oude adressen uit het geheugen opruimen, dan kost het volgende roepen geen 2,5 s per stuk.
      S.bekend = S.bekend.filter((a) => !oudAdres.includes(a) || a === S.kern);
      oud.clear();
    }
    await Opslag.schrijf('bekend', S.bekend);
    if (S.ntfy) await Opslag.schrijf('ntfy', S.ntfy);
    const zin = `Rij opgeroepen: ${ja.size} ${ja.size === 1 ? 'meldde zich' : 'meldden zich'}${nee.size ? `; geen antwoord van ${[...nee].slice(0, 5).join(', ')}` : ''}${oud.size ? `; ${oud.size} oud adres${oud.size === 1 ? '' : 'sen'} uit het geheugen gaf geen antwoord (dat is meestal een tweede netwerk van een telefoon en niet erg)` : ''}.`;
    logRegel(zin);
    tekenNtfy();
    meetRonde();
    return { ja: [...ja], nee: [...nee] };
  }

  // 678/326 (11 dec, eigenaar: "kun je veronica lokaal bouwen in de rektelefoons"): VERONICA OP HET PANTSER. Komt deze pagina van een
  // rektelefoon (http://<telefoon>:8080/veronica/), dan koppelt ze zichzelf: de code komt van die telefoon (de pagina zat al achter de
  // koppelcode, een keer typen en een jaar onthouden) en die telefoon komt in de lijst. De rest van het pantser volgt zoals altijd uit de
  // lijst van de beheerder en de hartslagen. Op Pages (https) doet dit niets.
  function opPantser() { try { return location.protocol === 'http:' && /^\/veronica\//.test(location.pathname); } catch (e) { return false; } }
  async function zelfKoppelOpPantser() {
    if (!opPantser()) return false;
    const r = await fetch('/veronica/koppel.json', { cache: 'no-store', credentials: 'same-origin' });
    if (!r.ok) return false;
    const j = await r.json();
    const code = typeof j.code === 'string' && /^\d{4,12}$/.test(j.code) ? j.code : null;
    if (!code) return false;
    if (S.code !== code) { S.code = code; await Opslag.schrijf('code', S.code); }
    const host = location.hostname, jarvis = location.origin;
    if (!S.telefoons.some((x) => x.jarvis === jarvis || String(x.adres || '').includes(`//${host}:`))) {
      let id = null, naam = '';
      try { const s = await (await fetch('/jarvis/status', { cache: 'no-store' })).json(); id = s && s.toestel && typeof s.toestel.id === 'string' ? s.toestel.id : null; naam = String((s && (s.naam || (s.toestel && s.toestel.naam))) || '').slice(0, 40); } catch (e) { /* zonder id */ }
      S.telefoons.push({ id, naam: naam || `Telefoon ${host.split('.').pop()}`, adres: `http://${host}:8081`, jarvis, motor: true, uitPantser: true });
      await Opslag.schrijf('telefoons', S.telefoons);
      try { logRegel(`Ik draai op het pantser zelf (${host}); deze telefoon staat in de lijst en ik zoek de rest.`); } catch (e) { /* log later */ }
    }
    return true;
  }
  // ---- SPRAAK UIT: voorlezen (speechSynthesis, nl-NL) ----
  // Chrome laat een pagina pas praten na de eerste tik; wat daarvoor komt (de begroeting) wacht
  // tot dan. In de stille uren (dezelfde als ntfy) alleen een noodstop of ROOD.
  const Spr = { wacht: [], vraagId: null, noodstopT: 0, luistert: false, opname: null };
  // 645 (fase 1g): HANDENVRIJ LUISTEREN. Standaard UIT. Staat hij aan, dan luistert Veronica na haar antwoord vanzelf
  // opnieuw (luister -> antwoord -> spreek -> luister), tot een stopwoord ("stop", "klaar", ...), de knop, of de noodstop.
  // De lus hervat ALLEEN na een echt uitgesproken antwoord (hervatNa), nooit spontaan; de live-timing (barge-in) is bewust
  // niet gebouwd en wacht op de microfoonproef. Default uit = geen risico voor het huidige gedrag.
  const Hv = { aan: false, hervatNa: 0 };
  try { Hv.aan = localStorage.getItem('veronica-handenvrij') === 'aan'; } catch (e) { /* geen opslag */ }
  const kanSpreken = () => !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
  function stemmen() { return kanSpreken() ? window.speechSynthesis.getVoices().filter((v) => /^nl/i.test(v.lang)) : []; }
  // 678 (12 nov, eigenaar): de stem komt uiteindelijk VOLLEDIG LOKAAL (Piper op de Cat). Tot dan: Veronica spreekt met de browser ALLEEN met een stem die op deze computer
  // zelf draait (localService); een stem van Chrome die de tekst naar een server stuurt ("Google Nederlands") wordt NOOIT gebruikt, ook niet als standaard. Zijn er wel
  // Nederlandse stemmen maar geen enkele lokale, dan blijft ze stil (en zegt dat een keer) in plaats van tekst naar buiten te sturen.
  const lokaleStemmen = () => stemmen().filter((v) => v.localService !== false);
  const StemV = { gemeld: false, reden: '', internetMag() { try { return localStorage.getItem('veronica-stem-internet') === 'aan'; } catch (e) { return false; } } };
  // 678/325: DE STEM VAN HET REK. Piper op een rektelefoon (POST /zeg op 8082, Bearer = de rij-code). Alleen als de pagina over http draait
  // (Veronica op het rek zelf) of de telefoon https heeft: een https-pagina mag geen http-adres aanroepen. Faalt het, dan de stem van dit apparaat.
  const PiperV = { mis: 0, kanAdres() {
    const kand = S.telefoons.map((x) => x.adres).filter(Boolean);
    try { if (location.protocol === 'http:' && /^\d+\.\d+\.\d+\.\d+$|^localhost$/.test(location.hostname) && !kand.includes(location.hostname)) kand.unshift(location.hostname); } catch (e) { /* niets */ }
    return kand.map((a) => String(a).replace(/^https?:\/\//, '').replace(/:\d+.*$/, '')).filter((a) => /^[\w.-]+$/.test(a));
  }, kan() {
    if (!S.code || nu() - PiperV.mis < 5 * 60 * 1000) return false;
    return PiperV.hosts().length > 0;
  },
  // Op een http-pagina (Veronica op het rek zelf) proberen we de bekende telefoons. Op de gewone site (https) alleen de telefoon waarvan
  // /health net zei dat zijn stem klaarstaat (stemRekTik vraagt dat met lnaOpties): dan is de weg bewezen en wacht geen zin op een dode deur.
  hosts() {
    try {
      if (location.protocol === 'http:') return PiperV.kanAdres().slice(0, 4);
      const d = StemRekV.doel;
      return d && window.Stemrek && window.Stemrek.klaar(StemRekV.health, StemRekV.t, nu()) ? [d.basis.replace(/^http:\/\//, '').replace(/:\d+$/, '')] : [];
    } catch (e) { return []; }
  } };
  // ---- DE SPREEKBEURT: een zin tegelijk, de volgende wordt al gemaakt terwijl de eerste klinkt. stilNu() stopt alles meteen; pauze en
  // verder zijn voor het onderbreken. Voor de spraakdienst op deze computer en voor de stem van het rek.
  const BeurtV = { gen: 0, rij: Promise.resolve(), bezig: false, pauze: false, los: null, meet: [] };
  function speelEen(b, opBegon) {
    return new Promise((af) => {
      const url = URL.createObjectURL(b instanceof Blob ? b : new Blob([b], { type: 'audio/wav' }));
      const a = new Audio(url); PiperV.speler = a; a.volume = stemVolume();
      let gedaan = false;
      const klaar = (goed) => { if (gedaan) return; gedaan = true; BeurtV.los = null; URL.revokeObjectURL(url); af(goed); };
      BeurtV.los = () => klaar(true);
      a.onplaying = () => { if (opBegon) { opBegon(); opBegon = null; } };
      a.onended = () => klaar(true); a.onerror = () => klaar(false);
      if (BeurtV.pauze) return;                      // net onderbroken: stemVerder() start hem
      a.play().catch(() => { if (!BeurtV.pauze) klaar(false); });
    });
  }
  // -> { ok, rest }: rest = de zinnen die niet geklonken hebben (voor de volgende stem in de rij).
  function speelZinnen(tekst, geef, opBegon) {
    const gen = BeurtV.gen;
    const werk = BeurtV.rij.then(async () => {
      if (gen !== BeurtV.gen) return { ok: true, rest: '' };
      const zs = window.LokaalSpraak ? window.LokaalSpraak.zinnen(tekst) : [String(tekst)];
      const t0 = nu(); const vorm = $('veronicaVorm'); BeurtV.bezig = true;
      const begon = () => { BeurtV.meet.push(nu() - t0); if (BeurtV.meet.length > 50) BeurtV.meet.shift(); if (vorm) vorm.classList.add('praat'); if (opBegon) opBegon(); };
      try {
        let volgende = zs.length ? geef(zs[0]) : null;
        for (let i = 0; i < zs.length; i++) {
          const b = await volgende;
          if (gen !== BeurtV.gen) return { ok: true, rest: '' };
          if (!b) return { ok: false, rest: zs.slice(i).join(' ') };
          volgende = i + 1 < zs.length ? geef(zs[i + 1]) : null;
          if (volgende && volgende.catch) volgende.catch(() => null);
          if (!await speelEen(b, i === 0 ? begon : null)) return { ok: false, rest: zs.slice(i).join(' ') };
          if (gen !== BeurtV.gen) return { ok: true, rest: '' };
        }
        StemV.reden = ''; tekenStemReden();
        return { ok: true, rest: '' };
      } finally { BeurtV.bezig = false; BeurtV.pauze = false; PiperV.speler = null; if (vorm) vorm.classList.remove('praat'); AltijdV.stilTot = nu() + 800; }
    }).catch(() => (gen !== BeurtV.gen ? { ok: true, rest: '' } : { ok: false, rest: tekst }));
    BeurtV.rij = werk;
    return werk;
  }
  async function piperGeluid(zin) {
    for (const host of PiperV.goed ? [PiperV.goed].concat(PiperV.hosts().filter((h) => h !== PiperV.goed)) : PiperV.hosts()) {
      try {
        const url = `http://${host}:8082/zeg`;
        const r = await haal(url, { method: 'POST', headers: { 'Content-Type': 'text/plain', Authorization: `Bearer ${S.code}` }, body: JSON.stringify({ tekst: zin }) }, 20000);
        if (r && r.ok) { PiperV.goed = host; return await r.blob(); }
      } catch (e) { /* volgende telefoon */ }
    }
    PiperV.goed = ''; PiperV.mis = nu(); return null;
  }
  // DE SPRAAKDIENST OP DEZE COMPUTER (lokaalspraak.js): alleen als deze computer aan de console gekoppeld is.
  const LokV = { sleutel: '', code: '', klant: null };
  if (window.LokaalSpraak) {
    LokV.klant = window.LokaalSpraak.maakKlant({ fetch: (u, o) => fetch(u, o), nu, opties: (u) => K.lnaOpties(u),
      code: async () => { const k = breinSleutel(); if (k !== LokV.sleutel) { LokV.sleutel = k; LokV.code = await window.LokaalSpraak.leidCode(k, 'veronica'); } return LokV.code; } });
  }
  const lokOor = () => !!(LokV.klant && LokV.klant.kanOor());
  const lokStem = () => !!(LokV.klant && LokV.klant.kanStem());
  async function lokTik() { if (LokV.klant && artemisGebruikt() && breinSleutel()) await LokV.klant.kijk(); tekenLokaalSpraak(); }
  async function lokVersta(samples) {
    if (!lokOor()) return null;
    const r = await LokV.klant.versta(K.wavVan(samples, 16000), true);
    return r ? { tekst: window.LokaalSpraak.metNaam(r), via: 'deze computer', ms: r.ms } : null;
  }
  // ---- HET VAK "SPRAAK OP DEZE COMPUTER" (Meer): een knop. Nog niet klaargezet -> ophalen (na ja); klaar -> de proef van twintig zinnen.
  const LokUi = { bezig: '', zin: '', klok: 0, proef: null };
  function tekenLokaalSpraak() {
    const p = $('lokSpraakZin'), k = $('lokSpraakKnop'); if (!p || !k || !LokV.klant) return;
    const st = LokV.klant.stand; const gekoppeld = artemisGebruikt() && breinSleutel();
    let zin = '', knop = '';
    if (LokUi.bezig) { zin = LokUi.zin; knop = LokUi.bezig === 'proef' ? 'Stop de proef' : ''; }
    else if (!gekoppeld) zin = 'Dit werkt op de computer waar ARTEMIS draait. Open daar een keer de console en klik op "Open Veronica, gekoppeld aan het brein".';
    else if (st && st.er.verstaan && st.er.stem) { zin = lokOor() ? '✔ Klaar: ik versta je en praat op deze computer zelf. Er gaat geen geluid naar buiten.' : '⚠ Ik praat op deze computer, maar er is te weinig geheugen vrij om te verstaan. Zolang luistert de browser.'; knop = 'Doe de spraakproef (twintig zinnen)'; }
    else if (LokV.klant.reden === 'nog niet geinstalleerd') { zin = 'Nog niet klaargezet. Een tik haalt een half gigabyte op en zet alles vanzelf klaar.'; knop = 'Zet de spraak op deze computer'; }
    else zin = `De spraak op deze computer antwoordt niet (${LokV.klant.reden || 'even geduld'}). Ik probeer het elke minuut opnieuw; zolang doet de browser het.`;
    if (p.textContent !== zin) p.textContent = zin;
    k.hidden = !knop; if (knop && k.textContent !== knop) k.textContent = knop;
  }
  async function lokKnop() {
    if (LokUi.bezig === 'proef') { LokUi.stop = true; if (LokUi.proefAf) LokUi.proefAf(null); return; }
    if (LokUi.bezig || Proef.blokkeert('de spraak op deze computer')) return;
    if (LokV.klant.reden === 'nog niet geinstalleerd') return lokKlaarzetten();
    return spraakProef();
  }
  async function lokKlaarzetten() {
    if (!await vraagJa('De spraak op deze computer zetten? Hij haalt een half gigabyte op en gebruikt daarna ongeveer een gigabyte geheugen zolang je praat.', 'Ja, zet hem klaar')) return;
    LokUi.bezig = 'klaarzetten'; LokUi.zin = '⏳ Ik begin met ophalen...'; tekenLokaalSpraak();
    try {
      if (!await LokV.klant.doe('aan', {}, 20000)) { LokUi.zin = ''; meld('Het klaarzetten begon niet: ARTEMIS antwoordt niet of is nog een oude versie.'); return; }
      const tot = nu() + 45 * 60 * 1000;
      while (nu() < tot) {
        await new Promise((r) => setTimeout(r, LokUi.wachtMs || 5000));
        const st = await LokV.klant.kijk(true);
        if (st && st.er.verstaan && st.er.stem) { zegEnToon('Klaar. Ik versta je en praat nu op deze computer zelf.', 'proef'); return; }
        const v = await LokV.klant.doe('voortgang', {}, 5000); const z = v && String(v.zin || '');
        if (z && /^NEE/.test(z)) { meld(z.replace(/^NEE: /, 'Het lukte niet: ')); return; }
        LokUi.zin = `⏳ ${z && !/^=/.test(z) ? z : 'Ik ben bezig...'}`; tekenLokaalSpraak();
      }
      meld('Het klaarzetten duurt te lang. Tik zo nog eens: hij gaat verder waar hij was.');
    } finally { LokUi.bezig = ''; tekenLokaalSpraak(); }
  }
  // DE PROEF: na een tik vanzelf zin na zin. Lees de zin die er staat; stil zijn = de volgende. De opnames blijven op deze computer.
  async function proefZin(stroomV, wachtMs) {
    return new Promise((af) => {
      const vad = WekLuister.maakVad(); let gedaan = false;
      const klaar = (x) => { if (gedaan) return; gedaan = true; clearTimeout(k); stroomV.opStuk = null; LokUi.proefAf = null; af(x); };
      const k = setTimeout(() => klaar(null), wachtMs);
      LokUi.proefAf = klaar;
      stroomV.opStuk = (s) => { const u = vad.voeg(s); if (u.length) klaar(u[0]); };
    });
  }
  // 678/648i: WAT ZE ERVAN ZOU DOEN, droog (dezelfde volgorde als verwerkSpraak; er wordt niets uitgevoerd).
  function begrepenAls(gehoord) {
    if (WekLuister.voorClaude(gehoord)) return 'voor Claude';
    const goed = window.Stemlaag ? window.Stemlaag.verbeter(gehoord) : gehoord;
    const rest = WekLuister.naWekwoord(goed); const tekst = rest === null ? String(goed || '') : rest;
    if (window.StopAlles.isStopAlles(tekst)) return 'stop-alles';
    if (window.Stemlaag.isZwijg(tekst)) return 'stil';
    if (tweeOpdrachten(tekst)) return 'twee-opdrachten';
    const b = begrijpZin(tekst);
    if (window.Stemlaag && !['ja', 'nee', 'wand-aan', 'wand-uit', 'status', 'roep', 'noodstop'].includes(b.soort)) {
      const p = Stemlaag.plan(tekst);
      if (p.soort === 'weiger') return 'weiger';
      if (p.soort === 'actie') { const a = p.actie.args; return [p.actie.id, a.stekker, a.stand, a.rol, a.doe].filter(Boolean).join(' '); }
      if (p.soort === 'ai' && !(window.Spraakopdrachten && window.Spraakopdrachten.herken(tekst)) && !(window.Rekenhulp && window.Rekenhulp.reken(tekst)) && !(K.snelAntwoord && K.snelAntwoord(tekst, S.eigenaar))) return 'niet-begrepen';
    }
    if (window.Rekenhulp && window.Rekenhulp.reken(tekst)) return 'som';
    if (K.snelAntwoord && K.snelAntwoord(tekst, S.eigenaar)) return 'groet';
    const o = !['noodstop', 'ja', 'nee', 'wand-aan', 'wand-uit', 'status', 'roep'].includes(b.soort) && window.Spraakopdrachten ? window.Spraakopdrachten.herken(tekst) : null;
    return o ? o.id : b.soort;
  }
  async function spraakProef() {
    LokUi.bezig = 'proef'; LokUi.stop = false; LokUi.zin = '⏳ Ik maak me klaar...'; $('lokSpraakUit').replaceChildren(); tekenLokaalSpraak();
    let stroom = null, ctx = null; const vast = Spr.luistert;
    try {
      stilNu();
      const koud = !(LokV.klant.stand && LokV.klant.stand.geladen && LokV.klant.stand.geladen.verstaan);
      const meet = { begrepen: 0, van: 0, ms_langste: 0, koud };
      const z = await LokV.klant.doe('zinnen'); await LokV.klant.doe('warm', {}, 60000);
      if (!z || !Array.isArray(z.zinnen)) { meld('De proef kan nu niet: de spraak op deze computer antwoordt niet.'); return; }
      try { stroom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e) { meld(MIC_GEEN_TOEGANG); return; }
      Spr.luistert = true;                                   // het altijd-luisteren doet zolang niets
      ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume().catch(() => {});
      const V = { opStuk: null }; const bron = ctx.createMediaStreamSource(stroom); const proc = ctx.createScriptProcessor(4096, 1, 1); const stil = ctx.createGain(); stil.gain.value = 0;
      proc.onaudioprocess = (e) => { if (V.opStuk) V.opStuk(WekLuister.naar16k(e.inputBuffer.getChannelData(0), ctx.sampleRate)); };
      bron.connect(proc); proc.connect(stil); stil.connect(ctx.destination);
      const op = []; let n = 0, over = 0;
      for (const zin of z.zinnen) {
        if (LokUi.stop) break;
        n++;
        LokUi.zin = `Zin ${n} van ${z.zinnen.length}. Lees hardop: "${zin.tekst}"`; tekenLokaalSpraak();
        const u = await proefZin(V, LokUi.zinMs || 15000);
        if (LokUi.stop) break;
        if (!u) { if (++over >= 3) { meld('Ik hoorde drie keer niets. Kijk of de microfoon goed staat en begin dan opnieuw.'); break; } continue; }
        const t0 = nu();
        const r = await LokV.klant.doe(`proef?nr=${zin.nr}`, K.wavVan(u, 16000), 30000);
        op.push({ zin, u });
        // uitgepraat -> tekst: de stilte die de detectie afwacht (0,8 s) plus het verstaan
        if (r && !(koud && n === 1)) meet.ms_langste = Math.max(meet.ms_langste, nu() - t0 + 800);
        const als = r ? begrepenAls(r.dienst) : '';
        if (zin.doet) { meet.van++; if (als === zin.doet) meet.begrepen++; }
        const li = el('p', '', r ? `${r.goed ? '✔' : '✘'} ${zin.nr}. ${zin.tekst}${r.goed ? '' : ` -- ik hoorde: "${r.dienst}"`}` : `✘ ${zin.nr}. Hier kwam geen antwoord op.`);
        if (r && zin.doet) li.append(el('span', '', ` -- ${als === zin.doet ? '✔' : '✘'} begrepen als: ${als}`));
        $('lokSpraakUit').append(li);
      }
      // De vergelijking met het luistermodel in de browser gaat vanzelf, met dezelfde opnames.
      stroom.getTracks().forEach((x) => x.stop()); stroom = null;
      if (op.length && !LokUi.stop) {
        LokUi.zin = '⏳ Bedankt, je bent klaar. Ik vergelijk nu met het luistermodel in de browser...'; tekenLokaalSpraak();
        if (SttM.stand === 'geen' || SttM.stand === 'fout') await Promise.race([luisterModelLaden().catch(() => {}), new Promise((r) => setTimeout(r, 180000))]);
        if (SttM.stand === 'klaar') for (const o of op) {
          if (LokUi.stop) break;
          const t0 = nu(); const tekst = await transcribeerLokaal(o.u) || '';
          await LokV.klant.doe('proef-browser', { nr: o.zin.nr, tekst: tekst.slice(0, 400), ms: Math.round(nu() - t0) }, 10000);
        }
      }
      const uit = await LokV.klant.doe('uitslag'); const mic = await LokV.klant.doe('microfoon');
      const regels = window.LokaalSpraak.uitslagZinnen(uit, meet);
      if (BeurtV.meet.length) { const m = BeurtV.meet.slice().sort((a, b) => a - b); regels.push(`Mijn stem begon de laatste ${m.length} keer na hoogstens ${(m[m.length - 1] / 1000).toFixed(1).replace('.', ',')} s.`); }
      if (mic) regels.push(`Microfoon in Linux: ${mic.reden}.`);
      const vak = $('lokSpraakUit'); const sam = el('div', 'lokUitslag'); regels.forEach((r) => sam.append(el('p', '', r))); vak.prepend(sam);
      $('lokSpraakWis').hidden = false;
      if (uit && uit.dienst) spreek(`De proef is klaar. Ik verstond ${uit.dienst.goed} van de ${uit.totaal} zinnen goed, en begreep er ${meet.begrepen} van de ${meet.van}, snel genoeg: ${meet.ms_langste > 0 && meet.ms_langste <= 1500 ? 'ja' : 'nee'}.`, 'proef');
    } finally {
      if (stroom) stroom.getTracks().forEach((x) => x.stop());
      if (ctx) ctx.close().catch(() => {});
      Spr.luistert = vast; LokUi.bezig = ''; LokUi.stop = false; tekenLokaalSpraak();
    }
  }
  // DE LADDER VAN DE STEM: deze computer, dan het rek, dan de stem van de browser. Wat de ene niet zei, zegt de volgende.
  const kanLuid = () => kanSpreken() || lokStem() || PiperV.kan();
  async function spreekLadder(tekst, meld2) {
    let rest = tekst; const begon = meld2 ? () => meld2('begon') : null;
    if (lokStem()) { const r = await speelZinnen(rest, (z) => LokV.klant.zeg(z, S.spraak.tempo), begon); if (r.ok) { if (meld2) meld2('klaar'); return true; } rest = r.rest; }
    if (PiperV.kan()) { const r = await speelZinnen(rest, piperGeluid, begon); if (r.ok) { if (meld2) meld2('klaar'); return true; } rest = r.rest; }
    return spreekBrowser(rest, meld2);
  }
  // 678/358: ZEG EN WACHT. Voor de openingsgroet: eerst Piper op het rek, anders de eigen stem van dit apparaat. Geeft { begon, klaar }:
  // begon = er kwam echt geluid (dan mag de knop weg), klaar = de zin is uit (dan gaat de microfoon open). Nooit langer dan 12 s wachten.
  function zegWacht(tekst) {
    return new Promise((af) => {
      let begon = false, gedaan = false;
      const einde = () => { if (!gedaan) { gedaan = true; af({ begon, klaar: true }); } };
      setTimeout(() => { if (!gedaan) { gedaan = true; af({ begon, klaar: begon }); } }, 12000);
      const browser = () => {
        const ok = spreekBrowser(tekst, (w) => { if (w === 'begon') begon = true; else einde(); });
        if (!ok) { gedaan = true; af({ begon: false, klaar: false }); }
        else setTimeout(() => { if (!begon && !gedaan) { gedaan = true; af({ begon: false, klaar: false }); } }, 2500);
      };
      if (lokStem() || PiperV.kan()) {
        spreekLadder(tekst, (w) => { if (w === 'begon') begon = true; else einde(); }).then((ok) => { if (!ok && !gedaan) { gedaan = true; af({ begon, klaar: begon }); } });
        return;
      }
      browser();
    });
  }
  const GroetV = { gedaan: false, bezig: false };
  function isApp() {
    try { return !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; } catch (e) { return false; }
  }
  function tekenWie() {
    const p = $('praatWie'); if (!p) return;
    let w = null;
    try { w = K.wieAntwoordt(S.telefoons.map((t) => rekInvoer(t)), f8EigenAan()); } catch (e) { w = null; }
    const z = w ? w.zin : '';
    if (p.textContent !== z) p.textContent = z;
  }
  async function openingsGroet(doorTik) {
    if (GroetV.gedaan || GroetV.bezig) return;
    GroetV.bezig = true;
    const zin = K.OPENINGSGROET;
    $('veronicaZin').textContent = zin; GroetV.zinTot = Date.now() + 20000;
    tekenWie();
    let r = { begon: false, klaar: false };
    if (S.spraak.aan) r = await zegWacht(zin);
    GroetV.bezig = false;
    // Zonder tik (als app) en zonder geluid: de knop blijft staan, de eerste tik doet het alsnog.
    if (!doorTik && !r.begon) { $('praatTik').hidden = false; return; }
    GroetV.gedaan = true; $('praatTik').hidden = true;
    if (!r.begon) tekenStemReden();   // kon ze niet praten, dan staat eronder waarom (met een knop die het goed zet)
    GroetV.luisterd = (GroetV.luisterd || 0) + 1;
    if (AltijdV.aan && typeof WekLuister !== 'undefined') { await altijdStart(true); if (AltijdV.loopt) { WekLuister.gesprekOpen(AltijdV.stand, nu()); return; } }
    if (!Spr.luistert) luister(false);
  }
  function stemRedenNu() {
    if (!kanLuid()) return { zin: 'Deze browser kan niet praten.', knop: '' };
    if (!S.spraak.aan) return { zin: 'Mijn stem staat uit.', knop: 'Zet mijn stem aan', doe: () => { S.spraak.aan = true; bewaarSpraak().catch(() => {}); zegEnToon('Ik praat weer.', 'proef'); } };
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return { zin: 'De browser laat me pas praten na een tik.', knop: 'Tik hier, dan praat ik', doe: () => { const w = Spr.wacht.splice(0); if (w.length) w.forEach(([z, s]) => spreek(z, s)); else zegEnToon('Hallo, ik ben Veronica.', 'proef'); } };
    if (StemV.reden === 'internet') return { zin: 'Op deze computer is alleen een Nederlandse stem die via internet werkt.', knop: 'Gebruik die stem', doe: () => { try { localStorage.setItem('veronica-stem-internet', 'aan'); } catch (e) { /* alleen nu */ } StemV.reden = ''; zegEnToon('Zo kan ik praten.', 'proef'); } };
    const stil = !!(S.ntfy && K.Ntfy.inStilleUren(new Date(), S.ntfy.stil));
    if (stil) return { zin: 'Het is stil-tijd: ik praat alleen zacht als je mij hardop iets vraagt, of bij een noodgeval.', knop: '' };
    return null;
  }
  function tekenStemReden() {
    const p = $('stemReden'); if (!p) return;
    const r = stemRedenNu();
    if (!r) { if (!p.hidden) p.hidden = true; return; }
    const sleutel = r.zin + '|' + r.knop;
    if (p.dataset.sleutel !== sleutel) {
      p.dataset.sleutel = sleutel;
      const kn = r.knop ? el('button', '', r.knop) : null;
      if (kn) { kn.type = 'button'; kn.id = 'stemRedenKnop'; kn.addEventListener('click', () => { r.doe(); setTimeout(tekenStemReden, 100); }); }
      p.replaceChildren(el('span', '', `🔇 ${r.zin} `), ...(kn ? [kn] : []));
    }
    p.hidden = false;
  }
  // 678 (20 nov): zeggen EN laten zien -- voor knoppen die een zin laten horen. Kan de stem nu niet, dan staat erbij waarom.
  function zegEnToon(zin, soort) {
    const ok = spreek(zin, soort);
    meld(ok ? `Ik zeg: "${zin}"` : `Uitspreken kan nu niet (de stem staat uit, het is stil-tijd, of deze computer heeft geen eigen Nederlandse stem). De zin is: "${zin}"`);
    return ok;
  }
  // 678/842 (vraag 59): in de stille uren zwijgt ze uit zichzelf, maar vraagt iemand haar HARDOP iets, dan antwoordt ze zacht (drie minuten
  // lang). Een alarm klinkt gewoon hard. "Stil" sluit het meteen weer.
  const NachtV = { vraagT: 0, zacht: false };
  function stemVolume() { const v = Math.max(0, Math.min(1, S.spraak.volume)); return NachtV.zacht ? Math.min(v, 0.35) : v; }
  function spreek(zin, soort) {
    const tekst = String(zin || '').trim();
    if (!tekst || !kanLuid()) return false;
    const stil = !!(S.ntfy && K.Ntfy.inStilleUren(new Date(), S.ntfy.stil));
    if (!K.magSpreken({ aan: S.spraak.aan, stil, soort, gevraagd: nu() - NachtV.vraagT < 180000 })) return false;
    NachtV.zacht = stil && soort !== 'noodstop' && soort !== 'rood';
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) { Spr.wacht.push([tekst, soort]); return false; }
    // 678/325 (11 dec, eigenaar: "veronica praat niet"): EERST een lokale Nederlandse stem: de dienst op deze computer, dan het rek (Piper).
    if (lokStem() || PiperV.kan()) { spreekLadder(tekst.slice(0, 4000)).catch(() => {}); $('spraakZin').textContent = `🔊 ${tekst}`; return true; }
    return spreekBrowser(tekst);
  }
  // De stem van dit apparaat. Een Nederlandse stem die OP dit apparaat draait gaat voor; is er alleen een internetstem (Chrome op een
  // Chromebook), dan alleen na een tik van de eigenaar ("Gebruik die stem", onthouden). Zonder enige Nederlandse stem: de
  // standaardstem van het apparaat met nl-NL -- liever een stem met een accent dan zwijgen.
  function spreekBrowser(tekst, naKlaar) {
    if (!kanSpreken()) return false;
    const nlStemmen = stemmen(); const lok = lokaleStemmen();
    let stem = lok.find((v) => v.name === S.spraak.stem) || lok[0] || null;
    if (!stem && nlStemmen.length) {
      if (!StemV.internetMag()) { StemV.reden = 'internet'; tekenStemReden(); return false; }
      stem = nlStemmen.find((v) => v.name === S.spraak.stem) || nlStemmen[0];
    }
    StemV.reden = ''; tekenStemReden();
    const u = new window.SpeechSynthesisUtterance(tekst.slice(0, 600));
    u.lang = 'nl-NL';
    u.rate = S.spraak.tempo;
    u.volume = stemVolume();
    if (stem) try { u.voice = stem; } catch (e) { /* een stem die niet past: dan de standaardstem met nl-NL */ }
    // 563: de levende vorm beweegt mee zolang ze praat.
    const vorm = $('veronicaVorm');
    u.onstart = () => { if (vorm) vorm.classList.add('praat'); if (naKlaar) naKlaar('begon'); };
    const klaar = () => { if (vorm) vorm.classList.remove('praat'); if (naKlaar) naKlaar('klaar'); };
    u.onend = klaar; u.onerror = klaar;
    window.speechSynthesis.speak(u);
    $('spraakZin').textContent = `🔊 ${tekst}`;
    return true;
  }
  function statusNu() {
    const tijd = nu();
    // 678 (24 nov): dezelfde telling als de kop en het overzicht (rekStandenNu): in beeld = niet "weg", over dezelfde lijst telefoons
    const rs = rekStandenNu(tijd); const bereik = rs.inBeeld; const totaal = rs.totaal;
    const heet = S.telefoons.filter((t) => ['oranje', 'rood'].includes(staat(t.adres).hitteStand)).length;
    const warm = S.telefoons.map((t) => ({ naam: t.naam, d: meterStand(meet(t.adres), staat(t.adres), tijd, t) }))
      .filter((x) => x.d.temperatuur.waarde !== null && x.d.temperatuur.ms <= 60000).sort((a, b) => b.d.temperatuur.waarde - a.d.temperatuur.waarde)[0];
    const feiten = K.statusFeiten({ bereikbaar: bereik, totaal, warmste: warm ? { naam: warm.naam, temp: warm.d.temperatuur.waarde } : null,
      wacht: S.taken.filter((x) => x.status === 'wacht').length, heet });
    return { feiten, rustig: bereik === totaal && !heet };
  }
  async function bewaarSpraak() { await Opslag.schrijf('spraak', S.spraak); tekenSpraak(); }
  function tekenSpraak() {
    $('spraakKnop').textContent = `Spraak: ${S.spraak.aan ? 'aan' : 'uit'}`;
    $('spraakKnop').setAttribute('aria-pressed', String(S.spraak.aan));
    $('spraakVolume').value = String(S.spraak.volume);
    $('spraakTempo').value = String(S.spraak.tempo);
    const keus = $('stemKeus');
    const lijst = lokaleStemmen();
    const namen = lijst.map((v) => v.name).join('|');
    if (keus.dataset.namen !== namen) {
      keus.dataset.namen = namen;
      keus.replaceChildren(el('option', '', lijst.length ? 'Standaard Nederlandse stem' : 'Geen Nederlandse stem gevonden'), ...lijst.map((v) => { const o = el('option', '', v.name); o.value = v.name; return o; }));
      keus.firstChild.value = '';
    }
    keus.value = S.spraak.stem;
    $('eigenaarNaam').value = S.eigenaar || '';
    // 641: het luistermodel (Whisper op deze computer). Toon de stand; de knop verdwijnt als het klaar is of al ophaalt.
    if ($('luisterModelZin')) $('luisterModelZin').textContent = luisterModelZin();
    if ($('luisterModelKnop')) {
      const k = $('luisterModelKnop');
      const kan = typeof SttModel !== 'undefined' && SttM.stand !== 'klaar' && SttM.stand !== 'laden';
      k.hidden = !kan;
      k.textContent = SttM.stand === 'fout' ? 'Opnieuw: haal het luistermodel op' : 'Haal het luistermodel op';
    }
  }

  // ---- SPRAAK IN: luisteren (641: LOKAAL-EERST) ----
  // Eerst via de Gemma op een telefoon (OlliteRT /v1/audio/transcriptions, 16 kHz WAV, language=nl). Geen telefoon vrij?
  // Dan het LOKALE Whisper-model in Veronica zelf (stt-model.js) -- en als dat nog laadt of er nog niet is, halen/await we het
  // en tonen we de stand; we gaan NIET stiekem online via Google. Google (luisterViaChrome) vraagt eerst een ja, en komt alleen in beeld als de lokale
  // bibliotheek er helemaal niet is. Zo versta ik je ook zonder internet en zonder telefoon.
  async function luister(hey) {
    if (Spr.luistert) { if (Spr.opname) Spr.opname.stop(); return; }   // tweede tik = klaar met praten
    // 678/412: de knop reageert ALTIJD zichtbaar. Met altijd-luisteren aan opent een tik het gesprek (geen wekwoord nodig); in
    // stil-tijd luistert ze gewoon door, alleen hardop praten wacht -- dat staat er dan bij.
    if (AltijdV.loopt && AltijdV.aan) {
      try { if (AltijdV.ctx && AltijdV.ctx.state !== 'running') AltijdV.ctx.resume(); } catch (e) { /* hieronder */ }
      WekLuister.gesprekOpen(AltijdV.stand, nu());
      spreek(K.veronicaZin(S.karakter, 'luister'), 'luister');
      micStand('luistert', `🎤 Ik luister, zeg het maar.${stilTijdNu() ? ' ' + MIC_STIL : ''}`, Math.max(4000, (AltijdV.stand.gesprekTot || 0) - nu()));
      return null;
    }   // 389
    if (hey) spreek(K.veronicaZin(S.karakter, 'luister'), 'luister');
    const uitK = uitgeslotenDoorKeuze('veronica');
    const t = K.kiesTelefoon(S.telefoons.filter((x) => !uitK.includes(x.adres)), S.staten, nu());
    const lokaalKan = SttM.stand === 'klaar';
    const oorKan = oorRekKlaar();   // 678: het oor van het rek (Whisper op de telefoon met de rol brein)
    // 1b/641: NEEM EEN KEER OP en route. Eerst een telefoon-verstaander (OlliteRT, snel), anders de lokale Whisper in Veronica
    // zelf (geen telefoon, geen internet nodig). Zo luistert Veronica thuis-offline helemaal lokaal.
    const lokaalBeschikbaar = typeof SttModel !== 'undefined';
    // Is er NU iets om mee te verstaan -- een telefoon-verstaander of een KLAAR lokaal model? Neem dan op en route.
    if (lokOor() || oorKan || t || lokaalKan) {
      if (!(navigator.mediaDevices && window.MediaRecorder)) return luisterViaChrome();
      let samples = null;
      Spr.fout = '';
      const nr = StopV.n;   // 678/678: na een stop wordt de opname weggegooid
      try { SttM.wacht = false; samples = await naarMono16k(await neemOp(8000)); } catch (e) { if (!Spr.fout) Spr.fout = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'geen-toegang' : 'geen-mic'; samples = null; }
      if (nr !== StopV.n) { micStand('', ''); return null; }
      if (samples !== null) micStand('', '🎤 Even verstaan…');
      if (samples === null) { micStand(Spr.fout === 'geen-toegang' ? 'geen-toegang' : 'geen-mic', Spr.fout === 'geen-toegang' ? MIC_GEEN_TOEGANG : '🚫 Geen microfoon gevonden. Sluit er een aan en tik nog eens.'); return null; }
      { const l = await lokVersta(samples); if (nr !== StopV.n) return null; if (l) return verwerkSpraak(l.tekst, l.via); }
      if (oorKan) { const tekst = await oorRekVersta(K.wavVan(samples, 16000)); if (nr !== StopV.n) return null; if (tekst !== null) return verwerkSpraak(tekst, 'het oor van het rek'); }
      if (t) { const tekst = await transcribeer(t, K.wavVan(samples, 16000)); if (nr !== StopV.n) return null; if (tekst !== null) return verwerkSpraak(tekst, 'Gemma'); }
      if (lokaalKan) { const tekst = await transcribeerLokaal(samples); if (nr !== StopV.n) return null; if (tekst !== null) return verwerkSpraak(tekst, 'Whisper'); }
      // Opgenomen, maar telefoon/model gaf niets terug: val door naar de lokaal-eerst-melding hieronder.
    }
    // 641 (op verzoek van de eigenaar): GEEN telefoon vrij (en het model nog niet klaar)? De microfoon valt terug op het LOKALE Whisper-model,
    // NOOIT stiekem op Google. Is het model klaar, dan hadden we hierboven al lokaal verstaan; is het er nog niet of laadt het,
    // dan halen/await we het en tonen we DUIDELIJK de stand (klaar / laden X% / ophalen). Google (luisterViaChrome) komt alleen
    // in beeld als de lokale bibliotheek er helemaal niet is.
    if (lokaalBeschikbaar) {
      if (SttM.stand === 'geen' || SttM.stand === 'fout') luisterModelLaden().catch(() => {});
      micStand('wacht', `🎤 ${luisterModelStandZin()}`);
      toonLuisterModelStand();
      return null;
    }
    if (volLokaal() || thuisOffline()) { micStand('wacht', ''); $('spraakZin').textContent = 'Ik luister alleen lokaal, maar er is geen telefoon vrij en geen luistermodel op deze computer.'; return null; }
    return luisterViaChrome();
  }
  // 678/412: EEN plek die de microfoonknop zichtbaar zet. Stand in VORM en woord (kleurenblind): 👂 luistert, 🚫 geen toegang,
  // ⏳ wacht op het luistermodel, 🎤 rust. De zin staat in #spraakZin, die ook op het praatscherm te zien is.
  const MIC_STIL = 'Het is stil-tijd: ik antwoord zacht, en met tekst.';
  const MIC_GEEN_TOEGANG = '🚫 Geen toegang tot de microfoon. Klik op het slotje links van het adres, zet Microfoon op Toestaan, en tik nog eens.';
  function stilTijdNu() { try { return !!(S.ntfy && K.Ntfy.inStilleUren(new Date(), S.ntfy.stil)); } catch (e) { return false; } }
  function micStand(stand, zin, terugMs) {
    const k = $('micKnop'); if (!k) return;
    clearTimeout(Spr.micKlok);
    k.dataset.stand = stand || '';
    k.setAttribute('aria-pressed', String(stand === 'luistert'));
    k.textContent = stand === 'luistert' ? '👂' : stand === 'geen-toegang' || stand === 'geen-mic' ? '🚫' : stand === 'wacht' ? '⏳' : '🎤';
    k.setAttribute('aria-label', stand === 'luistert' ? 'Ik luister' : stand === 'geen-toegang' ? 'Geen toegang tot de microfoon' : 'Spreek een opdracht in');
    if (zin) $('spraakZin').textContent = zin;
    if (terugMs) Spr.micKlok = setTimeout(() => { if (!Spr.luistert) micStand('', ''); }, terugMs);
  }
  async function neemOp(maxMs) {   // -> Blob, of null als er intussen gestopt is
    let stroom; const nr = StopV.n;
    try { stroom = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) {
      Spr.fout = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'geen-toegang' : 'geen-mic'; throw e;
    }
    if (nr !== StopV.n) { stroom.getTracks().forEach((x) => x.stop()); return null; }
    const rec = new window.MediaRecorder(stroom);
    const stukken = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) stukken.push(e.data); };
    Spr.luistert = true; Spr.opname = rec;
    micStand('luistert', `🎤 Ik luister… (tik nog eens als je klaar bent)${stilTijdNu() ? ' ' + MIC_STIL : ''}`);
    const klaar = new Promise((r) => { rec.onstop = r; });
    rec.start();
    const klok = setTimeout(() => { if (rec.state !== 'inactive') rec.stop(); }, maxMs);
    await klaar;
    clearTimeout(klok);
    stroom.getTracks().forEach((x) => x.stop());
    Spr.luistert = false; Spr.opname = null;
    micStand('', '');
    if (nr !== StopV.n) return null;
    return new Blob(stukken, { type: rec.mimeType || 'audio/webm' });
  }
  // Opname -> 16 kHz mono (Float32). De telefoon-verstaander (OlliteRT) wil een WAV; de lokale Whisper (641) wil juist de
  // Float32-samples. Daarom één plek die de samples maakt, en naarWav bouwt er de WAV omheen.
  async function naarMono16k(blob) {
    if (!blob) return null;   // 678/678: de opname is weggegooid (stop)
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    ctx.close && ctx.close();
    const off = new window.OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * 16000)), 16000);
    const bron = off.createBufferSource();
    bron.buffer = buf; bron.connect(off.destination); bron.start();
    const uit = await off.startRendering();
    return uit.getChannelData(0);
  }
  async function naarWav(blob) { return K.wavVan(await naarMono16k(blob), 16000); }
  async function transcribeer(t, wav) {
    const fd = new FormData();
    fd.append('file', new Blob([wav], { type: 'audio/wav' }), 'spraak.wav');
    const m = meet(t.adres);
    fd.append('model', (m.health && m.health.model && m.health.model.waarde) || 'gemma');
    fd.append('language', 'nl');
    fd.append('response_format', 'json');
    try {
      const r = await haal(`${t.adres}/v1/audio/transcriptions`, { method: 'POST', headers: kop(t), body: fd }, 30000);
      if (!r.ok) return null;
      const d = await r.json();
      return typeof (d && d.text) === 'string' ? d.text : null;
    } catch (e) { return null; }
  }
  // 678/652: ALLEEN NA EEN TIK OP JA, elke keer opnieuw: Chrome stuurt het geluid meestal naar Google. Een gesproken ja telt hier niet, en
  // in Vol lokaal of thuis-offline komt de vraag niet eens. De privé-hoek komt hier nooit (hoekLuister).
  async function luisterViaChrome() {
    if (volLokaal() || thuisOffline()) { micStand('wacht', ''); $('spraakZin').textContent = 'Ik luister alleen lokaal, en dat kan nu niet op deze computer.'; return null; }
    const Herken = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Herken) { $('spraakZin').textContent = 'Luisteren kan hier niet: geen Gemma vrij en deze browser kent geen spraakherkenning.'; return null; }
    if (VraagV.open) return null;   // er staat al een vraag open: die niet wegdrukken
    const vraag = vraagJa('Ik kan je hier niet lokaal verstaan. Zal ik deze ene keer via Chrome luisteren? Je stem gaat dan naar Google.', 'Ja, deze keer via Google');
    VraagV.stem = null;
    if (!(await vraag)) { micStand('', ''); $('spraakZin').textContent = 'Goed, ik luister niet via Google. Typ je vraag maar.'; return null; }
    spreek(K.veronicaZin(S.karakter, 'online'), 'luister');
    $('spraakZin').textContent = '🎤 Ik luister via Google (online)…';
    return new Promise((klaar) => {
      // Altijd een einde: een resultaat, een fout, het einde van de herkenning, of na 12 s.
      let klaarAl = false;
      const eind = (w) => { if (klaarAl) return; klaarAl = true; clearTimeout(klok); klaar(w); };
      const niets = () => { $('spraakZin').textContent = 'Luisteren lukte niet. Tik nog eens op de microfoon.'; eind(null); };
      const klok = setTimeout(() => { try { h.abort && h.abort(); } catch (e) { /* al klaar */ } niets(); }, 12000);
      const h = new Herken();
      stopKoppel({ abort: () => { eind(null); try { h.abort(); } catch (e) { /* al dicht */ } } });
      h.lang = 'nl-NL'; h.interimResults = false; h.maxAlternatives = 1;
      h.onresult = (e) => { const tekst = e.results && e.results[0] && e.results[0][0] ? e.results[0][0].transcript : ''; if (!klaarAl) { klaarAl = true; clearTimeout(klok); klaar(verwerkSpraak(tekst, 'Google (online)')); } };
      h.onerror = niets;
      h.onend = () => { if (!klaarAl) niets(); };
      try { h.start(); } catch (e) { niets(); }
    });
  }
  // Wat er gezegd is: een vaste opdracht (zonder AI), of een vraag voor de rij.
  async function stopAllesNu(tekst) {
    Spr.noodstopT = 0; $('noodstopBevestig').hidden = true;
    if (VraagV.stem) VraagV.stem(false);   // een openstaande "weet u het zeker?" is daarmee nee
    stemLog(tekst, { id: 'stop-alles', args: {}, bron: 'vast' }, 'alles gepauzeerd');
    stilNu();
    await noodstop();
    return 'stem-stop-alles';
  }
  // 678/766: over "stop alles" praten ("stop alles niet", "wat doet stop alles") is een gewone vraag, geen "noodstop, ja of nee?".
  function begrijpZin(tekst) {
    const b = K.begrijp(tekst);
    return b.soort === 'noodstop' && window.StopAlles.geenStop(tekst) ? { soort: 'vraag', tekst: String(tekst || '').trim() } : b;
  }
  // 678/766: twee opdrachten in een zin. Liever eerlijk niets dan stil de helft. Een boodschap of zoekzin blijft heel.
  function tweeOpdrachten(tekst) {
    if (!window.Stemlaag || /^\W*(noteer|onthoud|schrijf|zeg|vraag|zoek)\b/i.test(tekst)) return false;
    const delen = String(tekst).split(/\s+en\s+(?:dan\s+)?/i);
    const is = (d) => window.Stemlaag.plan(d).soort === 'actie' || /^(wek|herstart-rol)$/.test(((window.Spraakopdrachten && window.Spraakopdrachten.herken(d)) || {}).id || '');
    return delen.length === 2 && delen.every(is);
  }
  async function verwerkSpraak(gehoord, via) {
    if (via !== 'vraagveld') NachtV.vraagT = nu();   // 678/842: hardop gevraagd = ze mag antwoorden, 's nachts zacht
    const tekst = window.Stemlaag ? window.Stemlaag.verbeter(gehoord) : gehoord;   // 678/678: "panser" en "ladder", alleen in een zin over het rek
    const b = begrijpZin(tekst);
    $('spraakZin').textContent = `🎤 ${via ? `(${via}) ` : ''}Ik hoorde: "${String(gehoord || '').slice(0, 120)}"`;
    const inHoek = !$('scherm-prive').hidden; HoekWegV.gehoord = inHoek;
    const zeg = (wat, d, soort) => spreek(K.veronicaZin(S.karakter, wat, Object.assign({ naam: S.eigenaar }, d || {})), soort || wat);
    // 678/648d: "STOP ALLES" GAAT VOOR ALLES: meteen, zonder vraag. Alleen "stop" of "stil" = zwijgen (niet als er op ja of nee gewacht wordt).
    if (window.StopAlles.isStopAlles(tekst)) return stopAllesNu(tekst);
    // 645: handenvrij -- een stopwoord ("stop", "klaar", ...) zet het handenvrij luisteren uit en hervat niet.
    // 678/840 (vraag 73): "genoeg" is alleen zwijgen; ze blijft luisteren, net als overal anders.
    if (Hv.aan && /^genoeg[.!]?$/i.test(String(tekst).trim())) { stilNu(); Hv.hervatNa = nu() + 900; return 'stil'; }
    if (Hv.aan && K.isStopwoord(tekst)) { zetHandenvrij(false, true); spreek('Goed, ik stop met luisteren.', 'luister'); return 'handenvrij-uit'; }
    // Een noodstop wacht op ja (vijftien seconden).
    if (Spr.noodstopT && nu() - Spr.noodstopT < 15000 && (b.soort === 'ja' || b.soort === 'nee')) {
      Spr.noodstopT = 0; $('noodstopBevestig').hidden = true;
      if (b.soort === 'ja') { await noodstop(); return 'noodstop'; }
      zeg('noodstopAf'); return 'noodstop-af';
    }
    if (window.Stemlaag.isZwijg(tekst) && !(Spr.noodstopT && nu() - Spr.noodstopT < 15000)) { stilNu(); return 'stil'; }
    // 678/736: in de privé-hoek gaat een gesproken "zoek ..." ALTIJD de privé-weg (nooit de rij, de relay, een bewaarplek of het logboek).
    if (inHoek && isZoekZin(tekst) && !(window.Stemlaag && window.Stemlaag.plan(tekst).soort === 'weiger')) {
      if (/google/i.test(String(via || ''))) { stemZeg('De telefoons bedien ik alleen als ik je op deze computer of je eigen rek versta. Via Google doe ik dat niet.'); return 'stem-telefoons-niet-via-google'; }
      if (/\bin (mijn|het) (logboek|geheugen|notities)\b/i.test(tekst)) { stemZeg('Dat zoek ik niet op internet. Open Meer en zoek daar in je logboek.'); return 'stem-zoek-eigen'; }
      stemTijd(performance.now(), 0);   // alleen getallen, voor "Vaste zin: ... keer"
      telStart({ id: 'zoek-telefoons', args: {}, bron: 'vast' }, tekst);
      return 'stem-zoek-telefoons';
    }
    if (tweeOpdrachten(tekst)) { stemZeg('Een opdracht tegelijk. Zeg ze na elkaar.'); return 'twee-opdrachten'; }
    // 678/654: een vaste zin over de schermen van het rek gaat voor alle andere herkenning ("status" of "wek" als zoekwoord).
    if (telefoonActie(tekst)) { const r = await stemlaagDoe(tekst, via); if (r) return r; }
    // 678/327: DE GEDEELDE LIJST SPRAAKOPDRACHTEN (spraakopdrachten.js, ook in JARVIS). Een noodstop, ja/nee, de wandstand, status en roep (die er al waren) blijven voorgaan.
    // 678/390: DE STEMLAAG (stemlaag.js): de opdrachtentabel per apparaat, stop alles, nooit wachtwoorden of betalen met de stem.
    if (window.Stemlaag && !['ja', 'nee', 'wand-aan', 'wand-uit', 'status', 'roep'].includes(b.soort) && (b.soort !== 'noodstop' || window.Stemlaag.plan(tekst).soort === 'stop')) { const r = await stemlaagDoe(tekst, via); if (r) return r; }   // wat Veronica al kende blijft voorgaan; "stop alles" stopt meteen, het losse "noodstop" vraagt eerst ja
    if (!['noodstop', 'ja', 'nee', 'wand-aan', 'wand-uit'].includes(b.soort) && rekenhulpDoe(tekst)) return 'rekenhulp';   // 678/329: een som meteen
    if (!['noodstop', 'ja', 'nee', 'wand-aan', 'wand-uit', 'status', 'roep'].includes(b.soort) && snelDoe(tekst)) return 'snel';   // 678/403: een groet meteen
    if (window.Spraakopdrachten && !(window.Stemlaag && window.Stemlaag.ontkend(tekst)) && !['noodstop', 'ja', 'nee', 'wand-aan', 'wand-uit', 'status', 'roep'].includes(b.soort)) {
      const o = window.Spraakopdrachten.herken(tekst);
      if (o) return voerOpdrachtUit(o);
    }
    switch (b.soort) {
      case 'leeg': case 'ja': case 'nee': zeg('nietVerstaan'); return 'niet-verstaan';
      case 'status': { const st = statusNu(); zeg('status', st); return 'status'; }
      case 'roep': { const r = await roepOp(true); zeg('roepOp', { ja: r ? r.ja.length : 0, nee: r ? r.nee.length : 0 }); return 'roep'; }
      case 'wand-aan': zetWand(true, 'knop'); zeg('wandAan'); return 'wand-aan';
      case 'wand-uit': zetWand(false); zeg('wandUit'); return 'wand-uit';
      case 'noodstop':
        Spr.noodstopT = nu();
        $('noodstopBevestig').hidden = false;
        setTimeout(() => { if (nu() - Spr.noodstopT >= 15000) $('noodstopBevestig').hidden = true; }, 15100);
        zeg('noodstopVraag', null, 'noodstop');
        return 'noodstop-vraag';
      default: return spraakVraag(b.tekst, zeg);
    }
  }
  // 678/648a: EEN GESPROKEN VRAAG GAAT DEZELFDE WEG ALS EEN GETYPTE (vraagDoe: brein, trap, en pas dan de rij). Alleen de soort `vraag`
  // komt hier, en vraagDoe stuurt die nooit terug naar verwerkSpraak (geen lus). We wachten hoogstens SPRAAK_WACHT_MS: een brein doet er
  // soms minuten over, en zolang verwerkSpraak loopt hoort de altijd-microfoon niets nieuws, ook geen "stop alles".
  const SPRAAK_WACHT_MS = 1500;
  async function spraakVraag(tekst, zeg) {
    const klaar = vraagDoe(tekst, { gesproken: true }).then((uit) => {
      if (uit === 'wachtrij') {   // op de rij: antwoordTik spreekt het antwoord uit (en hervat handenvrij), niet ook nog vraagStatusTik
        Spr.vraagId = HoofdV.vraagId; HoofdV.gesproken = true;
        if (!S.aan) { HoofdV.redenVan = HoofdV.vraagId; zeg('vraagWacht'); }
      } else if (Hv.aan) Hv.hervatNa = nu() + 900;   // het antwoord is al uitgesproken
    }).catch((e) => { meld('Er ging iets mis met je vraag. Probeer het nog eens.'); try { console.error(e); } catch (x) { /* niets */ } });
    await Promise.race([klaar, new Promise((k) => setTimeout(k, SPRAAK_WACHT_MS))]);
    return 'vraag';
  }
  // 678/327: WAT EEN SPRAAKOPDRACHT DOET. Elke tak gebruikt een knop die er al was; lukt iets niet, dan zegt ze hardop waarom en wat er nu
  // gebeurt (nooit stil). Alles lokaal: zoeken kijkt EERST in het geheugen van deze computer en het brein op het pantser, en pas daarna (en
  // alleen als er telefoons zijn) via de eigen zoekmachine van het pantser naar buiten -- nooit iets dat geld kost.
  async function voerOpdrachtUit(o) {
    const zegHet = (z) => { spreek(z, 'antwoord'); try { $('spraakZin').textContent = `🔊 ${z}`; } catch (e) { /* niets */ } HoofdV.voorlees = z; return z; };
    switch (o.id) {
      case 'help': zegHet(window.Spraakopdrachten.hulpZin()); return 'help';
      case 'pantser': { const st = statusNu(); zegHet(S.telefoons.length ? st.feiten : 'Er zit nog geen telefoon in het pantser. Open Veronica op een rektelefoon, of tik op Meer en dan op Koppelen.'); return 'pantser'; }
      case 'stil': stilNu(); return 'stil';
      case 'voorlees': {
        const z = String(HoofdV.voorlees || '').trim();
        if (!z) { zegHet('Ik heb nog niets om voor te lezen.'); return 'voorlees-leeg'; }
        spreek(z.slice(0, 600), 'antwoord'); return 'voorlees';
      }
      case 'notitie': {
        const z = String(o.arg || '').trim();
        if (!z) { zegHet('Wat moet ik noteren? Zeg bijvoorbeeld: noteer brood kopen.'); return 'notitie-leeg'; }
        let l = []; try { l = (await Opslag.lees('notities')) || []; } catch (e) { l = []; }
        l.push({ t: nu(), tekst: z.slice(0, 500) }); while (l.length > 200) l.shift();
        try { await Opslag.schrijf('notities', l); } catch (e) { zegHet('Dat lukte niet: ik kon de notitie niet bewaren op deze computer.'); return 'notitie-fout'; }
        zegHet(`Genoteerd: ${z}.`); return 'notitie';
      }
      case 'wek': {
        if (!S.telefoons.length) { zegHet('Er zit nog geen telefoon in het pantser om wakker te maken.'); return 'wek-leeg'; }
        const r = await roepOp(true);
        zegHet(r ? `Ik heb ze geroepen: ${r.ja.length} ${r.ja.length === 1 ? 'telefoon antwoordt' : 'telefoons antwoorden'}${r.nee.length ? `, ${r.nee.length} nog niet; ik probeer het straks weer` : ''}.` : 'Ik kon de telefoons nu niet roepen; ik probeer het bij de volgende ronde opnieuw.');
        return 'wek';
      }
      case 'toevoegen': toonScherm('koppel'); zegHet('Ik zet de koppel-QR klaar. Scan hem met JARVIS op de nieuwe telefoon; daarna gaat het vanzelf.'); return 'toevoegen';
      case 'herstart-rol': {
        const rol = o.arg;
        if (!rol) { zegHet(`Welke rol? Zeg bijvoorbeeld: start het brein opnieuw. De rollen zijn ${window.Spraakopdrachten.ROLLEN.join(', ')}.`); return 'herstart-leeg'; }
        // De beheerder op de computer (ARTEMIS) start een rol die niet antwoordt zelf opnieuw (de nakijkronde, elke tien minuten). Veronica
        // zet hem nooit hard uit: ze zegt eerlijk wat er gebeurt.
        zegHet(`Het ${rol} wordt door de beheerder nagekeken: antwoordt hij niet, dan start die hem binnen tien minuten vanzelf opnieuw. Zeg "hoe staat het pantser" om te horen hoe het ervoor staat.`);
        try { logRegel(`Gevraagd met de stem: de rol ${rol} opnieuw starten.`); } catch (e) { /* log later */ }
        return 'herstart-rol';
      }
      case 'bouw': {
        try {
          // De eigenaar komt uit het adres van de site zelf (<eigenaar>.github.io), nooit uit de code.
          const eig = /\.github\.io$/i.test(location.hostname) ? location.hostname.split('.')[0] : '';
          if (!eig) { zegHet('Het bouwverslag lees ik alleen op de site zelf. Het pantser werkt gewoon door.'); return 'bouw'; }
          const ab = new AbortController(); const k = setTimeout(() => ab.abort(), 6000);
          const r = await fetch(`https://raw.githubusercontent.com/${eig}/veronica/status/werk.md`, { cache: 'no-store', signal: ab.signal }); clearTimeout(k);
          const tx = r.ok ? await r.text() : '';
          const regel = (tx.split('\n').find((x) => /^- \*\*/.test(x)) || '').replace(/\*\*/g, '').replace(/^- /, '').replace(/`/g, '').slice(0, 400);
          zegHet(regel ? `Het laatste over de bouw: ${regel}` : 'Ik kon niets over de bouw vinden.');
        } catch (e) { zegHet('Ik kan nu niet bij het bouwverslag: er is geen internet. Het pantser werkt gewoon door.'); }
        return 'bouw';
      }
      case 'zoek': return zoekMetStem(o.arg);
      default: return 'onbekend';
    }
  }
  // 678/327: LOKAAL ZOEKEN MET DE STEM. 1) het geheugen van deze computer (eerdere zoekresultaten), 2) het brein op het pantser (met de
  // bibliotheek), 3) pas dan de eigen zoekmachine via de telefoons. Het antwoord gaat hardop, met waar het vandaan komt.
  async function zoekMetStem(vraag) {
    const q = String(vraag || '').trim();
    const zegHet = (z) => { spreek(z, 'antwoord'); try { $('spraakZin').textContent = `🔊 ${z}`; } catch (e) { /* niets */ } HoofdV.voorlees = z; };
    if (!q) { zegHet('Wat moet ik zoeken? Zeg bijvoorbeeld: zoek de vuurtoren.'); return 'zoek-leeg'; }
    try {
      if (!zoekGeheugen && window.ZoekGeheugen) zoekGeheugen = window.ZoekGeheugen.maak({ opslag: { lees: () => Opslag.lees('zoekgeheugen'), schrijf: (t2) => Opslag.schrijf('zoekgeheugen', t2) } });
      const l = zoekGeheugen ? await zoekGeheugen.zoek(q, 1) : [];
      if (l && l[0]) { zegHet(`${String(l[0].tekst || l[0].titel || '').slice(0, 300)} Dat komt uit het geheugen van deze computer${l[0].url ? `, oorspronkelijk van ${String(l[0].url).replace(/^https?:\/\//, '').split('/')[0]}` : ''}.`); return 'zoek-geheugen'; }
    } catch (e) { /* door naar het brein */ }
    try {
      const b = await breinVraag(`Wat weet je over: ${q}? Antwoord kort in het Nederlands en zeg waar het vandaan komt.`, false);
      if (b && b.tekst) { zegHet(`${String(b.tekst).slice(0, 500)} Dat komt van het brein op het pantser.`); return 'zoek-brein'; }
    } catch (e) { /* door naar de telefoons */ }
    if (zoeker && S.telefoons.length) {
      zegHet('In het geheugen en bij het brein vond ik niets; ik laat de telefoons zoeken met de eigen zoekmachine. Dat duurt even.');
      try { const v = $('zoekVraag'); if (v) { v.value = q; const k = $('zoekKnop'); if (k) k.click(); } } catch (e) { /* niets */ }
      return 'zoek-telefoons';
    }
    zegHet('Ik vond niets over ' + q + ': niet in het geheugen, het brein antwoordde niet en er zijn geen telefoons om verder te zoeken.');
    return 'zoek-niets';
  }
  // Het antwoord op een gesproken vraag: letterlijk wat de Gemma zei, zonder karakter.
  function antwoordTik() {
    if (!Spr.vraagId) return;
    const taak = S.taken.find((x) => x.id === Spr.vraagId);
    if (!taak || (taak.status !== 'klaar' && taak.status !== 'fout')) return;
    Spr.vraagId = null;
    if (taak.status === 'klaar' && taak.uitkomst) spreek(String(taak.uitkomst).replace(/[#*_`>]+/g, ' ').slice(0, 600), 'antwoord');
    // 645: handenvrij -- na dit antwoord weer luisteren (zodra de stem vrij is). Alleen hier gezet, dus nooit spontaan.
    if (Hv.aan && !(Spr.noodstopT && nu() - Spr.noodstopT < 15000)) Hv.hervatNa = nu() + 900;
  }
  // 645: zet handenvrij aan/uit (bewaard), toon het, en start de lus met een luisterbeurt als hij AAN gaat.
  function zetHandenvrij(aan, stil) {
    Hv.aan = !!aan; Hv.hervatNa = 0;
    try { localStorage.setItem('veronica-handenvrij', Hv.aan ? 'aan' : 'uit'); } catch (e) { /* geen opslag */ }
    const k = $('handenvrijKnop'); if (k) { k.textContent = `Handenvrij luisteren: ${Hv.aan ? 'aan' : 'uit'}`; k.setAttribute('aria-pressed', String(Hv.aan)); }
    const z = $('handenvrijZin'); if (z) z.textContent = Hv.aan ? 'Ik luister na elk antwoord vanzelf opnieuw. Zeg "stop" of "klaar" om te stoppen.' : '';
    if (Hv.aan && !stil) luister().catch(() => {});   // de knop-tik is het gebaar waarmee de microfoon mag
  }
  // 678/327: OPENEN IS PRATEN. Bij het openen luistert Veronica meteen -- maar ALLEEN als de microfoon al eerder is toegestaan (geen
  // toestemmingsvraag zonder tik), niet in de proefstand en niet met 'veronica-open-luister' = 'uit'. Een keer per opening.
  async function openLuister() {
    try { if (localStorage.getItem('veronica-open-luister') === 'uit') return false; } catch (e) { /* geen opslag */ }
    if (Proef.aan || !navigator.permissions || typeof navigator.permissions.query !== 'function' || !navigator.mediaDevices) return false;
    let st = '';
    try { st = (await navigator.permissions.query({ name: 'microphone' })).state; } catch (e) { return false; }
    if (st !== 'granted') return false;
    S.openGeluisterd = nu();
    if (AltijdV.aan && typeof WekLuister !== 'undefined') { await altijdStart(false); if (AltijdV.loopt) { WekLuister.gesprekOpen(AltijdV.stand, nu()); return true; } }   // 389
    luister(true).catch(() => {});
    return true;
  }
  // 645: de lus hervat zodra het antwoord echt is uitgesproken (stem vrij) en er niet al geluisterd wordt.


  // ---- 678/390: DE STEMLAAG (eigenaar, 13 dec: "de lokale AI begrijpt uit gesproken Nederlands zelf wat ik wil en laat het juiste apparaat
  // de juiste actie doen"). Uitleg: docs/stemlaag.md. stemlaag.js rekent; hier alleen het uitvoeren, ELKE tak met een knop die er al was.
  // Het logboek blijft op deze computer ('veronica-stemlog', de laatste 200) en is voor te lezen met "lees het logboek voor".
  const StemlaagV = { log: [], tijden: [], kiesMs: 3000, verdeler: false };
  try { StemlaagV.tijden = JSON.parse(localStorage.getItem('veronica-stemtijden') || '[]') || []; } catch (e) { StemlaagV.tijden = []; }
  try { StemlaagV.log = JSON.parse(localStorage.getItem('veronica-stemlog') || '[]') || []; } catch (e) { StemlaagV.log = []; }
  function stemLog(zin, x, uitkomst) {
    StemlaagV.log.push(Stemlaag.logRegel(nu(), zin, x, uitkomst));
    while (StemlaagV.log.length > 200) StemlaagV.log.shift();
    try { localStorage.setItem('veronica-stemlog', JSON.stringify(StemlaagV.log)); } catch (e) { /* alleen nu */ }
  }
  const stemZeg = (z) => { spreek(z, 'antwoord'); try { $('spraakZin').textContent = `🔊 ${z}`; } catch (e) { /* niets */ } HoofdV.voorlees = z; return z; };
  // 678/668: KIEZEN MET CODE, ANDERS DE VERDELER, NOOIT HET BREIN. De verdeler (de verdeeltelefoon) krijgt de korte lijst en zegt alleen een
  // nummer, binnen StemlaagV.kiesMs. Hij staat UIT tot de meting op het rek goed is. Dan zegt ze meteen dat ze het niet begreep.
  try { StemlaagV.verdeler = localStorage.getItem('veronica-verdeler') === 'aan'; } catch (e) { StemlaagV.verdeler = false; }
  async function verdelerVraag(tekst, ms) {
    const lijst = Stemlaag.keuzeLijst();
    if (typeof StemlaagV.aiVraag === 'function') return StemlaagV.aiVraag(tekst, lijst);   // de haak is alleen voor de test
    if (!artemisGebruikt() || !(S.code || breinSleutel())) return null;
    const url = ARTEMIS_ADRES + 'rol/proef';
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), ms);
    try {
      const r = await fetch(url, Object.assign({ method: 'POST', cache: 'no-store', signal: ab.signal, headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ code: S.code || '', sleutel: breinSleutel(), rol: 'kies', begin: Stemlaag.KIES_BEGIN, lijst, vraag: String(tekst).slice(0, 300), ms }) }, K.lnaOpties(url)));
      if (!r.ok) return null;
      const d = await r.json();
      return typeof d.nr === 'string' ? d.nr : null;
    } catch (e) { return null; } finally { clearTimeout(klok); }
  }
  // de telefoons die de zin noemt, gezocht door de code (nooit door het model); de F8 telt niet
  async function telefoonsInZin(tekst) {
    const O = window.PriveOpdracht; if (!O) return [];
    if (!opdrachtTelefoons().length && artemisGebruikt()) await Promise.race([artemisRekKijk().catch(() => {}), new Promise((k) => setTimeout(k, 1500))]);
    const tels = opdrachtTelefoons().concat(S.telefoons.filter((t) => t && t.naam).map((t) => ({ id: t.id || t.adres, naam: t.naam })));
    const uniek = tels.filter((t, i) => tels.findIndex((x) => String(x.naam).toLowerCase() === String(t.naam).toLowerCase()) === i);
    return O.noemingen(O.woordenVan(tekst), O.namenVan(uniek)).filter((m) => !O.isF8(m.t)).map((m) => m.t.naam);
  }
  async function stemlaagKies(tekst) {
    if (!StemlaagV.verdeler || !Stemlaag.magNaarModel(tekst)) return null;
    let klok = null;
    const antwoord = await Promise.race([verdelerVraag(tekst, StemlaagV.kiesMs).catch(() => null), new Promise((ok) => { klok = setTimeout(() => ok(null), StemlaagV.kiesMs); })]);
    clearTimeout(klok);
    const nr = Stemlaag.leesNummer(antwoord);
    return nr ? Stemlaag.keuzeActie(nr, tekst, await telefoonsInZin(tekst)) : null;
  }
  // Van zin tot keuze, alleen getallen: [ms, weg] met weg 0 = vaste zin, 1 = de verdeler, 2 = niet begrepen.
  function stemTijd(t0, weg) {
    StemlaagV.tijden.push([Math.round(performance.now() - t0), weg]);
    while (StemlaagV.tijden.length > 200) StemlaagV.tijden.shift();
    try { localStorage.setItem('veronica-stemtijden', JSON.stringify(StemlaagV.tijden)); } catch (e) { /* alleen nu */ }
  }
  const middenVan = (l) => (l.length ? l.slice().sort((a, b) => a - b)[Math.floor(l.length / 2)] : 0);
  function stemTijdenZin() {
    return [[0, 'Vaste zin'], [1, 'Verdeler'], [2, 'Niet begrepen']].map(([w, naam]) => {
      const l = StemlaagV.tijden.filter((x) => x[1] === w).map((x) => x[0]);
      return l.length ? `${naam}: ${l.length} keer, midden ${middenVan(l)} ms, langste ${Math.max(...l)} ms.` : `${naam}: nog niet gemeten.`;
    }).join(' ');
  }
  // DE METING: de 80 zinnen langs de verdeler. Er wordt NIETS uitgevoerd; alleen getallen komen eruit en blijven bewaard.
  async function verdelerMeting(toon) {
    const uit = { van: 0, goed: 0, fout: 0, niets: 0, code: 0, opTijd: 0, ms: [] };
    const zinnen = Stemlaag.METING.filter(([z]) => Stemlaag.magNaarModel(z) || /\b(zoek|zoeken|googel|google)\b/i.test(z) && !Stemlaag.gevoelig(z));
    uit.code = Stemlaag.METING.length - zinnen.length;
    await verdelerVraag(Stemlaag.METING[0][0], 90000).catch(() => null);   // eerst warm: de lijst leest hij een keer
    for (const [zin, goed] of zinnen) {
      const t0 = performance.now();
      const nr = Stemlaag.leesNummer(await verdelerVraag(zin, 20000).catch(() => null));
      const ms = Math.round(performance.now() - t0);
      uit.van++; uit.ms.push(ms); if (ms <= StemlaagV.kiesMs) uit.opTijd++;
      const koos = nr ? Stemlaag.KEUZES[nr - 1].sleutel : '';
      if (nr === null) uit.niets++; else if (koos === goed) uit.goed++; else if (koos) uit.fout++; else uit.niets++;
      if (toon) toon(`Meten: zin ${uit.van} van ${zinnen.length}...`);
    }
    const r = { van: uit.van, goed: uit.goed, fout: uit.fout, niets: uit.niets, code: uit.code, opTijd: uit.opTijd, midden: middenVan(uit.ms), langste: Math.max(0, ...uit.ms) };
    try { localStorage.setItem('veronica-verdelermeting', JSON.stringify(r)); } catch (e) { /* alleen nu */ }
    return r;
  }
  const verdelerZin = (r) => `Verdeler: ${r.goed} van ${r.van} goed, ${r.fout} verkeerd gekozen, ${r.niets} niet gekozen. Op tijd: ${r.opTijd} van ${r.van}. Midden ${r.midden} ms, langste ${r.langste} ms. ${r.code} zinnen beslist de code zelf.`;
  function tekenVerdeler() {
    const k = $('verdelerKnop'); if (!k) return;
    k.textContent = `Verdeler kiest mee: ${StemlaagV.verdeler ? 'aan' : 'uit'}`; k.setAttribute('aria-pressed', String(StemlaagV.verdeler));
  }
  function zetVerdeler(aan) {
    StemlaagV.verdeler = !!aan;
    try { localStorage.setItem('veronica-verdeler', aan ? 'aan' : 'uit'); } catch (e) { /* alleen nu */ }
    tekenVerdeler();
  }
  async function stemlaagDoe(tekst, via) {
    const t0 = performance.now();
    const nr = StopV.n;   // 678/699: na een stop voert niets van deze zin meer iets uit
    const p = Stemlaag.plan(tekst);
    // zoekwoorden komen nooit in het logboek
    if (p.soort === 'weiger') { stemLog(/\b(zoek|telefoons?|schermen)\b/i.test(tekst) ? '' : tekst, null, 'geweigerd: gevoelig'); stemZeg(Stemlaag.WEIGER_ZIN); return 'stem-weiger'; }
    if (p.soort === 'stop') { stemTijd(t0, 0); return stopAllesNu(tekst); }   // 699: een en dezelfde stop
    let x = p.soort === 'actie' ? p.actie : telefoonActie(tekst);
    if (!x) {
      if (p.soort !== 'ai') return null;
      // wat de code al kent wacht nergens op: de gedeelde lijst, een som, een groet
      if (window.Spraakopdrachten && window.Spraakopdrachten.herken(tekst)) return null;
      if ((window.Rekenhulp && window.Rekenhulp.reken(tekst)) || (K.snelAntwoord && K.snelAntwoord(tekst, S.eigenaar))) return null;
      const ack = setTimeout(() => spreek('Ik kijk even.', 'luister'), ACK_MS);
      let af; const gestopt = new Promise((k) => { af = k; }); const los = stopKoppel({ abort: () => af(null) });   // 708: een stop wacht niet op de verdeler
      try { x = await Promise.race([stemlaagKies(tekst), gestopt]); } finally { clearTimeout(ack); los(); }
      if (nr !== StopV.n) return 'gestopt';
      if (!x) { stemTijd(t0, 2); stemLog('', null, 'niet begrepen'); stemZeg(Stemlaag.NIET_BEGREPEN); return 'stem-niet-begrepen'; }
    }
    stemTijd(t0, x.bron === 'ai' ? 1 : 0);
    const voorTelefoons = Stemlaag.PER_ID[x.id].apparaat === 'schermen';
    // 678/652+654: de telefoons alleen als de stem op eigen apparaten verstaan is
    if (voorTelefoons && /google/i.test(String(via || ''))) { stemZeg('De telefoons bedien ik alleen als ik je op deze computer of je eigen rek versta. Via Google doe ik dat niet.'); return 'stem-telefoons-niet-via-google'; }
    if (Stemlaag.moetVragen(x)) {
      if (!(AltijdV.loopt && AltijdV.aan)) spreek(Stemlaag.vraagZin(x), 'luister');   // luistert ze al, dan leest vraagVak hem zelf voor (met "Zeg ja of nee")
      const ok = await vraagJa(Stemlaag.vraagZin(x), 'Ja, doe het', via !== 'vraagveld');   // 699: getypt = alleen tikken
      if (nr !== StopV.n) { stemLog(voorTelefoons ? '' : tekst, x, 'niet gedaan (gestopt)'); return 'gestopt'; }
      if (!ok) { stemLog(voorTelefoons ? '' : tekst, x, 'niet gedaan (nee)'); stemZeg('Goed, ik laat het staan.'); return 'stem-nee'; }
    }
    let uitkomst = '';
    try { uitkomst = await stemlaagVoerUit(x, tekst); } catch (e) { uitkomst = 'Dat lukte niet.'; stemZeg(uitkomst); }
    stemLog(voorTelefoons ? '' : tekst, x, uitkomst);
    return `stem-${x.id}`;
  }
  function telefoonOpNaam(naam) {
    const n = String(naam || '').toLowerCase().trim();
    if (!n) return null;
    const kand = [];
    for (const t of S.telefoons) kand.push({ naam: String(t.naam || ''), id: t.id || (hartslagVoorAdres(t.adres) || {}).id || null });
    for (const h of Object.values(HB.per || {})) if (h && h.id) kand.push({ naam: String(h.naam || ''), id: h.id });
    const raak = kand.filter((k) => k.id && k.naam && k.naam.toLowerCase().includes(n));
    const ids = [...new Set(raak.map((k) => k.id))];
    return ids.length === 1 ? raak.find((k) => k.id === ids[0]) : ids.length > 1 ? { dubbel: true } : null;
  }
  async function stemlaagVoerUit(x, zin) {
    const a = x.args || {};
    switch (x.id) {
      case 'schermen': case 'alles-home': case 'zoek-telefoons': return telStart(x, zin);
      case 'scherm-groot': case 'scherm-terug': case 'scherm-verder': case 'app-open': case 'app-andere': case 'scherm-lees': return telStart(x, zin);
      case 'pantser-aan': zetPantser(true); return stemZeg('Het pantser staat aan: de telefoons gaan aan het werk.');
      case 'pantser-uit': zetPantser(false); return stemZeg('Het pantser staat uit: de telefoons rusten.');
      case 'stand': await voerOpdrachtUit({ id: 'pantser', arg: '' }); return 'stand voorgelezen';
      case 'wek': await voerOpdrachtUit({ id: 'wek', arg: '' }); return 'telefoons geroepen';
      case 'herstart-rol': await voerOpdrachtUit({ id: 'herstart-rol', arg: a.rol }); return `rol ${a.rol}: aan de beheerder gevraagd`;
      case 'stekker': {
        const rol = a.stekker === 'lader' ? 'laden' : 'ventilator';
        const st = (S.stekkers || []).find((s) => s && s.rol === rol);
        if (!st) return stemZeg(`Ik ken nog geen ${a.stekker}-stekker. Koppel hem eerst; daarna kan het met de stem.`);
        await kiesHand(K.stekkerSleutel(st), a.stand === 'automatisch' ? 'auto' : a.stand);
        return stemZeg(`De ${a.stekker} staat ${a.stand === 'automatisch' ? 'op automatisch' : a.stand}: doorgegeven aan de beheerder.`);
      }
      case 'jarvis-aan': {
        const t = telefoonOpNaam(a.telefoon);
        if (!t) return stemZeg(`Ik ken geen telefoon die ${a.telefoon} heet.`);
        if (t.dubbel) return stemZeg(`Er zijn meer telefoons met ${a.telefoon} in de naam. Zeg de hele naam.`);
        const ok = await roepNaarId(t.id, { soort: 'jarvis-aan', van: 'veronica' }, true);
        return stemZeg(ok ? `Ik heb JARVIS op ${t.naam} gevraagd aan te gaan.` : `${t.naam} kreeg de vraag niet; ik probeer het later opnieuw.`);
      }
      case 'artemis': {
        if (!artemisGebruikt()) return stemZeg('ARTEMIS draait niet op deze computer, dus dat kan ik hier niet.');
        const nr = StopV.n; const draait = await artemisKijk();
        if (nr !== StopV.n) return 'gestopt';
        if (a.doe === 'status') return stemZeg(draait ? 'De console van ARTEMIS draait.' : 'De console van ARTEMIS antwoordt niet. Meestal staat Linux uit: open een keer Bestanden en dan Linux-bestanden.');
        if (!draait) return stemZeg('De console van ARTEMIS antwoordt niet, dus ik kan hem niet bedienen.');
        // 678/699: een POST met gewone cors (no-cors stuurt Origin null en dan weigert de console); alleen start en stop neemt ze van ons aan
        let aangenomen = false;
        try { aangenomen = !!(await fetch(`${ARTEMIS_ADRES}doe?cmd=${a.doe}`, Object.assign({ method: 'POST', mode: 'cors', cache: 'no-store' }, K.lnaOpties(ARTEMIS_ADRES)))).ok; } catch (e) { aangenomen = false; }
        if (!aangenomen) return stemZeg('De console nam de opdracht niet aan.');
        return stemZeg(`Ik heb ARTEMIS gevraagd te ${a.doe === 'start' ? 'starten' : 'stoppen'}. Zeg "status van ARTEMIS" om te horen of het lukte.`);
      }
      case 'bots-stand': {
        try { window.open('bots.html', '_blank', 'noopener'); } catch (e) { /* geen nieuw tabblad */ }
        return stemZeg('Ik open de botspagina: daar staat de stand van de papieren bots. Voorlezen komt in een volgende versie.');
      }
      case 'logboek': {
        const l = StemlaagV.log.slice(-5);
        if (!l.length) return stemZeg('Het logboek is nog leeg.');
        return stemZeg(l.map((r) => Stemlaag.logZin(r)).join(' '));
      }
      case 'hoek-open': toonScherm('prive'); return stemZeg('De privé-hoek staat open.');   // 678/698: hetzelfde als het tabblad
      case 'claude':
        return stemZeg('Zeg het rechtstreeks tegen de Chromebook: "Claude", en dan wat hij moet doen. De extensie Spraak voor Claude luistert daar zelf. De weg vanaf een andere telefoon komt nog.');
      default: return stemZeg('Die opdracht ken ik nog niet.');
    }
  }
  // 678/708: VOORSTEL UIT stekkerstem.js -> vragen -> na ja langs dezelfde weg als de opdrachtentabel. Niet afgewacht: de microfoon blijft vrij.
  function stekkerVoorstel(v, zin, stemvraag) {
    const x = { id: 'stekker', args: { stekker: v.doel === 'laden' ? 'lader' : 'ventilator', stand: v.actie }, bron: 'vast' };
    const vraag = window.Stekkerstem.bevestigZin(v); const nr = StopV.n;
    if (!(AltijdV.loopt && AltijdV.aan)) spreek(vraag, 'luister');   // luistert ze al, dan leest vraagVak hem zelf voor
    vraagJa(vraag, 'Ja, doe het', stemvraag).then(async (ok) => {
      if (nr !== StopV.n) return;
      if (!ok) { stemLog(zin, x, 'niet gedaan (nee)'); stemZeg('Goed, ik laat het staan.'); return; }
      stemLog(zin, x, await stemlaagVoerUit(x, zin));
    }).catch(() => stemZeg('Dat lukte niet.'));
    return 'stekker-vraag';
  }
  // ---- 678/654: DE SCHERMEN VAN HET REK MET DE STEM, ook buiten de privé-hoek. Alles gaat via hoekOpdracht (653): dezelfde nakijk,
  // dezelfde poort in ARTEMIS. In beeld per telefoon een teken EN een woord. Zoekwoorden en voorgelezen tekst alleen op het scherm.
  const TelV = { bezig: false, leestTot: 0 };
  function telefoonActie(tekst) {
    const v = window.Stemlaag && Stemlaag.vast(tekst);
    if (v) return Stemlaag.PER_ID[v.id].apparaat === 'schermen' ? v : null;
    // 678/668: "Cat, zoek op Qwant naar ..." ook buiten de hoek: de code van 653 leest het (opdrachtTelefoons is leeg zonder ARTEMIS)
    return window.Stemlaag && artemisGebruikt() && Stemlaag.zoekVoorTelefoons(tekst, opdrachtTelefoons(), window.PriveOpdracht, OpdrV.gezocht) ? { id: 'zoek-telefoons', args: {}, bron: 'vast' } : null;
  }
  function telPaneel(regels) {
    const p = $('telUitslag'); if (!p) return;
    $('telUitslagLijst').replaceChildren(...regels.map((r) => el('li', '', r)));
    p.hidden = !regels.length;
  }
  // hardop alleen namen en een woord, nooit de zoekwoorden
  function telSamen(regels) {
    const uit = [];
    for (const r of regels) { const m = /^(✅|⏭️|❌) ([^:]{1,40}): /u.exec(r); if (m) uit.push(`${m[2]} ${m[1] === '✅' ? 'gelukt' : m[1] === '❌' ? 'mislukt' : 'overgeslagen'}.`); }
    return uit.join(' ') || 'Kijk op het scherm.';
  }
  async function telSchermen() {
    toonScherm('prive');
    const kop = $('priveSchermenKop'); if (kop) kop.scrollIntoView();
    if (!artemisGebruikt()) return ['❌ Hiervoor is ARTEMIS op deze computer nodig, en die is nog niet gekoppeld.'];
    let l = null;
    try { const url = `${ARTEMIS_ADRES}wand-lijst`; const r = await fetch(url, Object.assign({ cache: 'no-store' }, K.lnaOpties(url))); l = r.ok ? await r.json() : null; } catch (e) { l = null; }
    if (!Array.isArray(l)) return ['❌ ARTEMIS op deze computer antwoordt niet.'];
    l = l.filter((t) => t && t.serial && !/(^|[^a-z])f8([^a-z]|$)/i.test(String(t.naam || '')));
    if (!l.length) return ['❌ Er staat nu geen rektelefoon op de schermenwand.'];
    // dezelfde namen als bij zoeken en sturen (678/659): hoe de telefoon zichzelf noemt, of zijn eigen naam
    if (!opdrachtTelefoons().length) await artemisRekKijk().catch(() => {});
    const tels = opdrachtTelefoons(); const laag = (n) => String(n || '').toLowerCase();
    return l.map((t) => { const k = tels.find((x) => [x.naam].concat(x.ook).some((n) => laag(n) === laag(t.naam))); const naam = (k && k.naam) || t.naam || 'Een telefoon'; return t.reden ? `⏭️ ${naam}: overgeslagen (${t.reden})` : `✅ ${naam}: in beeld`; });
  }
  // 678/654b: een telefoonscherm voorlezen, ALLEEN met een stem op deze computer (nooit de stem van het rek of via internet).
  function leesSchermVoor(zinnen) {
    // zolang ze een scherm voorleest voert wat ze "hoort" niets uit: er kan een opdracht in de tekst van een website staan
    TelV.leestTot = nu() + 3000 + zinnen.join(' ').length * 90;
    if (lokStem()) { speelZinnen(zinnen.join('. '), (z) => LokV.klant.zeg(z, S.spraak.tempo), () => {}).catch(() => {}); return true; }
    const lok = window.speechSynthesis ? stemmen().filter((v) => v.localService === true) : [];
    if (!lok.length) return false;
    for (const z of zinnen) { const u = new window.SpeechSynthesisUtterance(z); u.lang = 'nl-NL'; u.voice = lok.find((v) => v.name === S.spraak.stem) || lok[0]; window.speechSynthesis.speak(u); }
    return true;
  }
  // de zin die hoekOpdracht krijgt. Door de lokale AI gekozen: opgebouwd uit de actie, niet uit haar tekst.
  function telZin(x, zin) {
    const a = x.args || {};
    if (x.id === 'alles-home') return 'alles naar Home';
    if (x.bron !== 'ai') return zin;
    const zelf = { 'scherm-groot': `maak de ${a.telefoon} groot`, 'scherm-terug': `terug op de ${a.telefoon}`, 'scherm-verder': x.doel ? `scroll verder op de ${x.doel}` : 'scroll verder',
      'app-open': `open de ${a.app} op de ${a.telefoon}`, 'scherm-lees': `lees voor wat er op de ${a.telefoon} staat` };
    return zelf[x.id] || zin;
  }
  // Niet op de ronde wachten: zo blijft de microfoon vrij voor "stop alles".
  function telStart(x, zin) {
    if (TelV.bezig) { stemZeg('Er loopt al een ronde.'); return 'er liep al een ronde'; }
    TelV.bezig = true;
    const w = HoekWegV.n;   // 678/736
    telPaneel(['⏳ Bezig...']);
    (async () => {
      let regels = null; let gelezen = false; const nr = StopV.n;
      try {
        if (x.id === 'schermen') regels = await telSchermen();
        else if (x.id === 'app-andere') regels = ['⏭️ Die app staat niet op de lijst. Wel: Firefox Focus, Instellingen, klok en rekenmachine.'];
        else {
          // groot maken kan pas als de tegels op de wand staan
          if (x.id === 'scherm-groot') { toonScherm('prive'); for (let i = 0; i < 30 && !PriveSchermV.tegels.size; i++) await new Promise((k) => setTimeout(k, 200)); }
          const r = nr !== StopV.n ? {} : (await hoekOpdracht(telZin(x, zin), { zonderBrein: true, voortgang: (z) => { if (nr === StopV.n && w === HoekWegV.n) telPaneel([`⏳ ${z}`]); } })) || {}; regels = r.regels; gelezen = !!r.lees;
        }
      } catch (e) { regels = null; } finally { TelV.bezig = false; }
      if (w !== HoekWegV.n) { telPaneel([]); return; }   // 678/736: intussen uit de hoek
      regels = nr !== StopV.n ? ['⛔ Gestopt.'] : regels || ['❌ Dat lukte niet.'];
      telPaneel(regels);
      if (!gelezen && !regels.some((r) => r.startsWith('⛔'))) stemZeg(telSamen(regels));
    })();
    return 'voor de telefoons';
  }
  // ---- 678/389: ALTIJD LUISTEREN, ZONDER KNOP (eigenaar, 13 dec: "volledig autonoom spraak, zonder pushen van knoppen") ----
  // De microfoon blijft open; de spraakdetectie (wekluister.js) knipt er losse zinnen uit. Een zin telt alleen met "Veronica" of
  // "Jarvis" ervoor, of binnen 30 s na een antwoord of de groet. Verstaan gebeurt LOKAAL (Whisper in deze browser), anders op de
  // eigen telefoons -- nooit via Google. Tijdens het praten luistert ze alleen naar haar naam en naar "stop" (onderbreken).
  const AltijdV = { aan: true, loopt: false, start: false, stand: null, vad: null, ctx: null, stroom: null, rij: [], bezig: false, reden: '', stilTot: 0, gehoord: 0, log: [] };
  try { AltijdV.aan = localStorage.getItem('veronica-altijd') !== 'uit'; } catch (e) { /* geen opslag */ }
  // Een ja/nee-vraag wordt voorgelezen en mag met de stem beantwoord worden (vraagVak roept dit aan).
  VraagV.bijOpen = (zin, stemvraag) => {
    if (!AltijdV.loopt || !AltijdV.aan) return;
    spreek(`${zin} ${stemvraag ? 'Zeg ja of nee.' : 'Tik op ja of nee.'}`, 'luister');
    if (stemvraag) WekLuister.gesprekOpen(AltijdV.stand, nu());
  };
  function stemPraatNu() {
    const ss = window.speechSynthesis; const v = $('veronicaVorm');
    return !!((ss && (ss.speaking || ss.pending)) || PiperV.speler || BeurtV.bezig || (v && v.classList.contains('praat')) || nu() < AltijdV.stilTot);
  }
  function stilNu() {
    TelV.leestTot = 0; NachtV.vraagT = 0;
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* geen stem */ }
    BeurtV.gen++; BeurtV.pauze = false;              // ook de zinnen die nog komen
    try { const a = PiperV.speler; if (a) a.pause(); if (BeurtV.los) BeurtV.los(); } catch (e) { /* al stil */ }
    clearTimeout(AltijdV.verderKlok);
  }
  // ERDOORHEEN PRATEN: meteen zwijgen (pauze) zodra iemand praat; pas daarna wordt duidelijk of het voor haar was. Zo niet, dan praat ze
  // verder waar ze gebleven was. Blijft het oordeel uit, dan ook, na tweeënhalve seconde.
  function stemPauze() {
    AltijdV.gepauzeerd = nu(); BeurtV.pauze = BeurtV.bezig;
    try { if (PiperV.speler) PiperV.speler.pause(); } catch (e) { /* al stil */ }
    try { if (window.speechSynthesis && window.speechSynthesis.speaking) window.speechSynthesis.pause(); } catch (e) { /* geen stem */ }
    clearTimeout(AltijdV.verderKlok); AltijdV.verderKlok = setTimeout(() => { if (AltijdV.vad && AltijdV.vad.spreekt()) { AltijdV.verderKlok = setTimeout(() => stemVerder(true), 6000); return; } stemVerder(true); }, 2500);
  }
  function stemVerder(vals) {
    if (!AltijdV.gepauzeerd) return;
    AltijdV.gepauzeerd = 0; BeurtV.pauze = false; clearTimeout(AltijdV.verderKlok);
    if (vals && AltijdV.breek) AltijdV.breek.vals();
    try { if (PiperV.speler) PiperV.speler.play().catch(() => { if (BeurtV.los) BeurtV.los(); }); } catch (e) { /* al klaar */ }
    try { if (window.speechSynthesis && window.speechSynthesis.paused) window.speechSynthesis.resume(); } catch (e) { /* geen stem */ }
  }
  async function verstaSamples(samples) {
    const lok = await lokVersta(samples); if (lok) return lok;   // de spraakdienst op deze computer: het beste oor, en niets gaat het huis uit
    if (SttM.stand === 'klaar') { const t = await transcribeerLokaal(samples); if (t !== null) return { tekst: t, via: 'Whisper' }; }
    if (oorRekKlaar()) { const t = await oorRekVersta(K.wavVan(samples, 16000)); if (t !== null) return { tekst: t, via: 'het oor van het rek' }; }
    const uitK = uitgeslotenDoorKeuze('veronica');
    const tel = K.kiesTelefoon(S.telefoons.filter((x) => !uitK.includes(x.adres)), S.staten, nu());
    if (tel) { const t = await transcribeer(tel, K.wavVan(samples, 16000)); if (t !== null) return { tekst: t, via: 'Gemma' }; }
    if (typeof SttModel !== 'undefined' && (SttM.stand === 'geen' || SttM.stand === 'fout')) luisterModelLaden().catch(() => {});
    return null;
  }
  function altijdRij(samples) {
    AltijdV.log.push({ t: nu(), ms: Math.round(samples.length / 16) }); if (AltijdV.log.length > 12) AltijdV.log.shift();
    if (AltijdV.rij.length >= 2) AltijdV.rij.shift();   // liever een oude zin laten vallen dan achterlopen
    // 678/699+708: wanneer de klank BEGON (niet wanneer het verstaan begint, en niet wanneer het stuk af was): een ja van voor de vraag telt
    // niet. De opname (wekluister.js) zet 1,3 s stilte en voorloop om de klank heen; een stuk is dus zoveel eerder begonnen.
    samples.gehoordOm = nu() - Math.max(0, samples.length / 16 - 1300);
    AltijdV.rij.push(samples);
    if (!AltijdV.bezig) altijdVolgende();
  }
  async function altijdVolgende() {
    AltijdV.bezig = true;
    try {
      while (AltijdV.rij.length) await altijdVerwerk(AltijdV.rij.shift());
    } finally { AltijdV.bezig = false; }
  }
  // 678/699: VERSTAAN EN DOEN ZIJN TWEE RIJEN. De rij hierboven wacht alleen op het verstaan; wat er gedaan moet worden loopt hier, na
  // elkaar. Zo wordt "stop alles" en het ja of nee altijd gehoord, ook terwijl een opdracht zelf op dat antwoord wacht.
  // Nooit twee tegelijk (dan kan er dubbel geschakeld worden). Hangt er een al een minuut, dan komt de nieuwe er niet achter: ze zegt het.
  function altijdDoe(fn) {
    if (AltijdV.bezigSinds && nu() - AltijdV.bezigSinds > 60000) { stemZeg('Ik ben nog met de vorige opdracht bezig. Zeg stop alles om die af te breken.'); return; }
    const nr = StopV.n;
    AltijdV.doen = (AltijdV.doen || Promise.resolve()).then(async () => {
      if (nr !== StopV.n) return;
      AltijdV.bezigSinds = nu();
      try { await fn(); } finally { if (nr === StopV.n) AltijdV.bezigSinds = 0; }
    }).catch((e) => { meld('Er ging iets mis met je opdracht. Probeer het nog eens.'); try { console.error(e); } catch (x) { /* niets */ } });
  }
  async function altijdVerwerk(samples) {
    let voorHaar = false;
    try { await altijdBeslis(samples, () => { voorHaar = true; }); } finally { if (!voorHaar) stemVerder(true); }
  }
  // stopZe(): wat er gezegd werd was voor haar; dan gaat ze niet verder met haar oude zin.
  async function altijdBeslis(samples, stopZe) {
    const gehoordOm = samples.gehoordOm || nu();   // 699: een antwoord telt alleen voor een vraag die er toen al stond
    const praatte = stemPraatNu();
    const nr = StopV.n;
    const oorVoor = oorNu();   // 766: voor het verstaan; verstaSamples start bij geen oor het laden, en dan zou ze altijd "opstarten" zeggen
    const hadOor = !['geen', 'laden'].includes(oorVoor);
    const r = await verstaSamples(samples);
    if (!r) {   // 678/648c: nooit stil kwijt; hoogstens eens per minuut, anders praat ze tegen de radio
      // 678/766: geen oor: zeggen dat ze het niet kan verstaan, hoogstens eens per tien minuten. Alleen na echte spraak (1 s of meer).
      if (!praatte && !hadOor && samples.length / 16 - 1300 >= 1000 && nu() - (AltijdV.geenOorT || -600000) >= 600000) {
        AltijdV.geenOorT = nu();
        zegUitZichzelf(oorVoor === 'laden' ? 'Ik ben nog aan het opstarten. Zeg het zo nog eens.' : 'Ik hoor dat er gepraat wordt, maar ik kan het niet verstaan. Open Linux en tik op ARTEMIS.');
        return;
      }
      if (hadOor && !praatte && nu() - (AltijdV.nietVerstaanT || 0) >= 60000) {
        AltijdV.nietVerstaanT = nu(); const z = 'Ik verstond u niet, zeg het nog eens.';
        $('spraakZin').textContent = `🔊 ${z}`; spreek(z, 'luister');
      }
      return;
    }
    AltijdV.gehoord++;
    const tekst = String(r.tekst || '').trim();
    const leest = praatte && nu() < TelV.leestTot;
    const hoek = !$('scherm-prive').hidden;
    AltijdV.log.push({ t: nu(), tekst: leest ? '(tijdens voorlezen)' : telefoonActie(tekst) || (hoek && isZoekZin(tekst)) ? '(voor de telefoons)' : tekst.slice(0, 80), via: r.via, praatte, hoek });
    const wek = WekLuister.naWekwoord(tekst);
    // 678/648d: eerst "stop alles": zonder wekwoord, ook terwijl ze praat, ook als er een vraag openstaat.
    if (window.StopAlles.isStopAlles(wek === null ? tekst : wek)) { stopZe(); AltijdV.gepauzeerd = 0; stopAllesNu(tekst).catch((e) => { stemZeg('Let op, stoppen is niet gelukt. Gebruik de knop NOODSTOP.'); try { console.error(e); } catch (x) { /* niets */ } }); return; }   // 699: niet op de telefoons wachten
    if (nr !== StopV.n) return;
    // Staat er een ja/nee-vraag open ("Weet u het zeker?"), dan beantwoordt een gesproken nee hem altijd, en een ja alleen als de vraag
    // door een gesproken opdracht kwam (699). Ja niet terwijl ze de vraag nog voorleest (dan hoort ze zichzelf); een los "nee" dan wel.
    // Een vraag met een invulveld (code, wachtwoord) gaat NOOIT met de stem.
    if (VraagV.stem) {
      const zin = wek === null ? tekst : wek;
      let a = WekLuister.jaNee(zin);
      if (a === true && (praatte || !VraagV.stemJa || gehoordOm < VraagV.sinds)) a = null;
      if (a === false && praatte && !/^(nee|neen|nee laat maar|laat maar)\W*$/i.test(zin)) a = null;
      if (a !== null) {
        stopZe(); if (praatte) stilNu();
        const st = VraagV.stem; st(a); spreek(a ? 'Goed, ik doe het.' : 'Goed, ik laat het staan.', 'luister'); WekLuister.gesprekOpen(AltijdV.stand, nu()); return;
      }
    }
    // 678/791: "genoeg, je kunt nu stil zijn" terwijl ze praat, ook zonder naam: alleen zwijgen.
    if ((praatte || leest) && !K.isStopwoord(wek === null ? tekst : wek) && window.Stemlaag.isZwijg(wek === null ? tekst : wek)) { stopZe(); AltijdV.gepauzeerd = 0; if (AltijdV.breek) AltijdV.breek.echt(); stilNu(); return; }
    // Tijdens haar eigen zin: alleen haar naam of "stop" telt. Anders hoort ze haar eigen stem terug.
    if (praatte && wek === null && !K.isStopwoord(tekst)) return;
    if (leest && !K.isStopwoord(wek === null ? tekst : wek)) return;   // 678/654b
    if (K.isStopwoord(wek === null ? tekst : wek) && (praatte || nu() < AltijdV.stand.gesprekTot || wek !== null)) {
      const stuk = (wek === null ? tekst : wek).toLowerCase();
      stopZe(); AltijdV.gepauzeerd = 0; if (AltijdV.breek) AltijdV.breek.echt(); stilNu(); WekLuister.gesprekDicht(AltijdV.stand);
      if (/luister/.test(stuk)) { zetAltijd(false); spreek('Goed, ik luister niet meer. Tik op een knop als u me weer nodig hebt.', 'luister'); return; }
      $('spraakZin').textContent = 'Goed. Zeg "Veronica" als u me weer nodig hebt.';
      return;
    }
    if (VraagV.stem && wek === null) return;   // 699: zolang er een vraag staat is losse praat zonder haar naam niets
    const b = WekLuister.besluit(AltijdV.stand, tekst, nu());
    if (b.doe === 'niets') return;
    stopZe(); AltijdV.gepauzeerd = 0;
    if (praatte) { if (AltijdV.breek) AltijdV.breek.echt(); stilNu(); }   // onderbreken: zij zwijgt, u praat
    if (b.doe === 'ja') { spreek('Ja?', 'luister'); WekLuister.gesprekOpen(AltijdV.stand, nu()); return; }
    if (window.Stemlaag.isZwijg(b.tekst) && !(Spr.noodstopT && nu() - Spr.noodstopT < 15000)) { stilNu(); return; }   // 699: zwijgen wacht ook niet
    altijdDoe(async () => { try { await verwerkSpraak(b.tekst, r.via); } finally { WekLuister.gesprekOpen(AltijdV.stand, nu()); } });
  }
  function altijdStart(doorTik) {
    if (AltijdV.start) return AltijdV.belofte;   // al bezig: wacht op dezelfde start
    AltijdV.belofte = altijdStartEcht(doorTik);
    return AltijdV.belofte;
  }
  async function altijdStartEcht(doorTik) {
    if (!AltijdV.aan || AltijdV.loopt) return;
    if (typeof WekLuister === 'undefined' || !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { AltijdV.reden = 'kan-niet'; return; }
    AltijdV.start = true;
    try { await altijdStartBinnen(doorTik); } finally { AltijdV.start = false; tekenAltijd(); }
  }
  async function altijdStartBinnen(doorTik) {
    if (!doorTik) {
      // Zonder tik alleen als de microfoon al eerder is toegestaan: nooit een toestemmingsvraag uit het niets.
      let st = 'prompt';
      try { st = (await navigator.permissions.query({ name: 'microphone' })).state; } catch (e) { st = 'prompt'; }
      if (st !== 'granted') { AltijdV.reden = st === 'denied' ? 'geweigerd' : 'toestemming'; return; }
    }
    try {
      const stroom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const bron = ctx.createMediaStreamSource(stroom);
      const proc = ctx.createScriptProcessor(4096, 1, 1);
      const stil = ctx.createGain(); stil.gain.value = 0;
      AltijdV.vad = WekLuister.maakVad(); AltijdV.breek = WekLuister.maakOnderbreker(); AltijdV.stand = AltijdV.stand || WekLuister.nieuw();
      proc.onaudioprocess = (e) => {
        AltijdV.blokT = nu();   // 678/648g: zolang er blokken komen leeft de microfoon
        if (Spr.luistert || !AltijdV.aan) return;   // een gewone opname (micKnop) gaat voor
        const s = WekLuister.naar16k(e.inputBuffer.getChannelData(0), ctx.sampleRate);
        if (AltijdV.breek.voeg(s, stemPraatNu() && !AltijdV.gepauzeerd)) stemPauze();   // binnen een halve seconde stil
        for (const u of AltijdV.vad.voeg(s)) altijdRij(u);
        if (AltijdV.vad.spreekt()) altijdWarm();
      };
      bron.connect(proc); proc.connect(stil); stil.connect(ctx.destination);
      try { await ctx.resume(); } catch (e) { /* hieronder */ }
      AltijdV.ctx = ctx; AltijdV.stroom = stroom; AltijdV.loopt = true; AltijdV.blokT = nu();
      for (const x of stroom.getTracks()) x.addEventListener('ended', () => { altijdBewaak().catch(() => {}); });
      AltijdV.reden = ctx.state === 'running' ? '' : 'tik';
      await lokTik().catch(() => {});
      if (lokOor()) LokV.klant.doe('warm', {}, 60000).catch(() => {});   // het oor op deze computer: alvast laden, en geen tweede model in de browser
      else if (SttM.stand === 'geen' || SttM.stand === 'fout') luisterModelLaden().catch(() => {});
    } catch (e) {
      AltijdV.reden = e && e.name === 'NotAllowedError' ? 'geweigerd' : 'geen-mic';
    }
  }
  // 678/648c: hoort ze iemand beginnen terwijl het model van de spraakdienst slaapt, dan alvast laden (hoogstens eens per halve minuut).
  function altijdWarm() {
    const k = LokV.klant; const st = k && k.stand;
    if (!lokOor() || !st || (st.geladen && st.geladen.verstaan) || nu() - (AltijdV.warmT || 0) < 30000) return;
    AltijdV.warmT = nu(); k.doe('warm', {}, 60000).catch(() => {});
  }
  // 678/648c: welk oor is er NU: 'computer', 'browser', 'rek', 'telefoon', 'laden' (komt eraan) of 'geen'.
  function oorNu() {
    if (lokOor()) return 'computer';
    if (SttM.stand === 'klaar') return 'browser';
    if (oorRekKlaar()) return 'rek';
    const uitK = uitgeslotenDoorKeuze('veronica');
    if (K.kiesTelefoon(S.telefoons.filter((x) => !uitK.includes(x.adres)), S.staten, nu())) return 'telefoon';
    return SttM.stand === 'laden' ? 'laden' : 'geen';
  }
  // 678/648g: DE MICROFOON BEWAKEN (slaapstand, een andere app). Weg = een keer opnieuw starten; binnen een minuut weer weg = zeggen.
  async function altijdBewaak() {
    if (!AltijdV.aan || !AltijdV.loopt || AltijdV.start || AltijdV.kijkt) return;
    AltijdV.kijkt = true;
    try {
      const ctx = AltijdV.ctx; const sporen = AltijdV.stroom ? AltijdV.stroom.getTracks() : [];
      if (ctx && ctx.state !== 'running' && !AltijdV.reden) { try { await Promise.race([ctx.resume(), new Promise((k) => setTimeout(k, 1000))]); } catch (e) { /* hieronder */ } }
      const weg = !sporen.length || sporen.some((x) => x.readyState === 'ended') || (!AltijdV.reden && (!ctx || ctx.state !== 'running' || nu() - AltijdV.blokT > 20000));
      if (!weg) return;
      altijdStop();
      if (nu() - (AltijdV.herstartT || 0) >= 60000) { AltijdV.herstartT = nu(); await altijdStart(false); }
      else AltijdV.reden = 'weg';
    } finally { AltijdV.kijkt = false; tekenAltijd(); }
  }
  function altijdStop() {
    try { if (AltijdV.stroom) AltijdV.stroom.getTracks().forEach((x) => x.stop()); } catch (e) { /* al dicht */ }
    try { if (AltijdV.ctx) AltijdV.ctx.close(); } catch (e) { /* al dicht */ }
    AltijdV.stroom = null; AltijdV.ctx = null; AltijdV.loopt = false; AltijdV.rij = []; if (AltijdV.vad) AltijdV.vad.wis();
  }
  function zetAltijd(aan) {
    AltijdV.aan = !!aan;
    try { localStorage.setItem('veronica-altijd', AltijdV.aan ? 'aan' : 'uit'); } catch (e) { /* alleen nu */ }
    if (AltijdV.aan) altijdStart(true); else altijdStop();
    tekenAltijd();
  }
  function altijdZin() {
    if (!AltijdV.aan) return 'Altijd luisteren staat uit.';
    if (typeof WekLuister === 'undefined' || AltijdV.reden === 'kan-niet') return 'Deze browser kan niet altijd luisteren.';
    if (AltijdV.reden === 'geweigerd') return 'De microfoon is geweigerd. Zet hem aan bij het slotje naast het adres.';
    if (AltijdV.reden === 'geen-mic') return 'Ik vind geen microfoon.';
    if (AltijdV.reden === 'toestemming') return 'Tik een keer ergens op deze pagina, dan vraag ik eenmalig de microfoon.';
    if (AltijdV.reden === 'tik') return 'Tik een keer ergens op deze pagina; daarna luister ik vanzelf.';
    if (AltijdV.reden === 'weg') return 'De microfoon viel weg. Tik op de luisterstand, dan luister ik weer.';
    if (!AltijdV.loopt) return 'Ik zet de microfoon aan…';
    const oor = oorNu();
    if (oor === 'geen') return 'Ik kan u nu niet verstaan: er is geen luistermodel en geen telefoon. Kijk bij Meer.';
    const lokaal = oor === 'computer' || oor === 'browser' ? 'ik versta u op deze computer' : oor === 'laden' ? 'ik haal het luistermodel nog op' : 'het rek verstaat u';
    return `Ik luister: zeg "Veronica" (of "Jarvis") en dan wat u wilt; ${lokaal}. Zeg "stop" om mij te onderbreken.`;
  }
  function tekenAltijd() {
    const k = $('altijdKnop'); if (k) { k.textContent = `Altijd luisteren: ${AltijdV.aan ? 'aan' : 'uit'}`; k.setAttribute('aria-pressed', String(AltijdV.aan)); }
    const z = $('altijdZin'); const zin = altijdZin(); if (z && z.textContent !== zin) z.textContent = zin;
    tekenLuisterStand();
  }
  // 678/400: de luisterstand op het EERSTE scherm (de eigenaar zag alleen "Antwoord van ..." en geen teken dat ze luisterde).
  // Een korte zin en, als er iets te doen is, wat een tik doet. Uit dezelfde bron als altijdZin: AltijdV.
  function luisterStand() {
    if (!AltijdV.aan) return { stand: 'actie', zin: '🎤 Luisteren staat uit. Tik hier om het aan te zetten.', doe: 'aan' };
    if (AltijdV.reden === 'kan-niet') return { stand: 'nee', zin: '🎤 Deze browser kan niet luisteren. Typ uw vraag hieronder.', doe: '' };
    if (AltijdV.reden === 'geweigerd') return { stand: 'nee', zin: '🎤 De microfoon is geweigerd. Klik op het slotje links van het adres, zet Microfoon op Toestaan, en tik dan hier.', doe: 'opnieuw' };
    if (AltijdV.reden === 'geen-mic') return { stand: 'nee', zin: '🎤 Ik vind geen microfoon. Sluit er een aan en tik dan hier.', doe: 'opnieuw' };
    if (AltijdV.reden === 'toestemming' || AltijdV.reden === 'tik') return { stand: 'actie', zin: '🎤 Tik hier een keer, dan luister ik (de browser wil eerst een tik).', doe: 'start' };
    if (AltijdV.reden === 'weg') return { stand: 'nee', zin: '🎤 De microfoon viel weg. Tik hier, dan luister ik weer.', doe: 'opnieuw' };
    if (!AltijdV.loopt) return { stand: 'nog', zin: '🎤 Ik zet de microfoon aan…', doe: 'start' };
    const oor = oorNu();
    if (oor === 'geen') return { stand: 'nee', zin: '🎤 Ik kan u nu niet verstaan. Tik hier voor Meer.', doe: 'meer' };
    const versta = oor === 'laden' ? ' (het luistermodel komt nog binnen)' : '';
    return { stand: 'aan', zin: `Ik luister. Zeg "Veronica" of tik op 🎤, en dan uw vraag${versta}.${stilTijdNu() ? ' ' + MIC_STIL : ''}`, doe: '' };
  }
  function tekenLuisterStand() {
    const b = $('luisterStand'); if (!b) return; const l = luisterStand();
    if (b.textContent !== l.zin) b.textContent = l.zin; if (b.dataset.stand !== l.stand) b.dataset.stand = l.stand; b.dataset.doe = l.doe;
    b.setAttribute('aria-label', l.zin);
  }
  function luisterStandTik() {
    const doe = ($('luisterStand') || {}).dataset ? $('luisterStand').dataset.doe : '';
    if (doe === 'meer') toonScherm('meer');
    else if (doe === 'aan') zetAltijd(true);
    else if (doe === 'opnieuw') { AltijdV.reden = ''; altijdStop(); altijdStart(true); }
    else if (doe === 'start') altijdEersteTik();
    tekenLuisterStand();
  }
  // De eerste tik waar dan ook op de pagina mag de microfoon openen en het geluid wekken (zo wil de browser het).
  function altijdEersteTik(e) {
    if (AltijdV.ctx && AltijdV.ctx.state !== 'running') AltijdV.ctx.resume().then(() => { AltijdV.reden = ''; tekenAltijd(); }).catch(() => {});
    if (AltijdV.aan && !AltijdV.loopt) altijdStart(true);
    if (!e || e.type !== 'keydown') zelfTest().catch(() => {});
  }
  // 678/766: uit zichzelf praten (niemand vroeg iets): altijd de zin op het scherm, maar hardop nooit in de stille uren (zonder
  // instelling 23:00-07:00). De knop "spraak uit" geldt ook (magSpreken).
  function zegUitZichzelf(zin) {
    $('spraakZin').textContent = `🔊 ${zin}`;
    if (!K.Ntfy.inStilleUren(new Date(), (S.ntfy && S.ntfy.stil) || '23:00-07:00')) spreek(zin, 'luister');
  }
  // 678/766: de zelftest, een keer per opening: de EERSTE reden die niet klopt, anders "Ik luister."
  function zelfTestZin() {
    if (AltijdV.reden === 'kan-niet') return 'Deze browser kan niet luisteren.';
    if (AltijdV.reden === 'geweigerd') return 'De microfoon is geweigerd. Zet hem aan bij het slotje naast het adres.';
    if (AltijdV.reden === 'geen-mic') return 'Ik vind geen microfoon.';
    if (!AltijdV.loopt || AltijdV.reden) return '';   // nog geen antwoord van de browser: niets beweren
    const oor = oorNu();
    if (oor === 'laden') return 'Ik ben nog aan het opstarten. Zeg het zo nog eens.';
    if (oor !== 'geen') return 'Ik luister.';
    if (!LokV.klant || !artemisGebruikt() || !breinSleutel()) return 'Ik kan je niet verstaan: ik ben niet gekoppeld aan de spraak op deze computer. Open Linux en tik op ARTEMIS.';
    return 'Ik kan je niet verstaan: de spraak op deze computer antwoordt niet. Open Linux en tik op ARTEMIS.';
  }
  async function zelfTest() {
    if (AltijdV.getest || !AltijdV.aan) return;
    AltijdV.getest = true;
    await AltijdV.belofte;
    const zin = AltijdV.aan ? zelfTestZin() : '';
    if (!zin || Spr.luistert || VraagV.stem || stemPraatNu() || (Spr.noodstopT && nu() - Spr.noodstopT < 15000)) return;
    if (zin !== 'Ik luister.') AltijdV.geenOorT = nu();
    zegUitZichzelf(zin);
  }
  function handenvrijTik() {
    if (!Hv.aan || !Hv.hervatNa || Spr.luistert) return;
    if (AltijdV.loopt) { Hv.hervatNa = 0; WekLuister.gesprekOpen(AltijdV.stand, nu()); return; }   // 389: de altijd-microfoon luistert al
    if (Spr.noodstopT && nu() - Spr.noodstopT < 15000) return;   // een noodstop-vraag loopt: niet hervatten
    const ss = window.speechSynthesis;
    if (ss && (ss.speaking || ss.pending)) return;               // het antwoord wordt nog uitgesproken
    if (nu() < Hv.hervatNa) return;
    Hv.hervatNa = 0;
    luister().catch(() => {});
  }

  // 678/400: WELKE VERSIE. De site zet versie.json neer (nooit uit de cache, zie sw.js). Is daar een nieuwere Veronica, dan eerst
  // het gewone bijwerken; staat er na een minuut nog steeds de oude, dan hard verversen: de service worker weg, de app-cache weg
  // (de twee grote modelcaches blijven staan) en herladen. Komt deze Veronica van een telefoon (de JARVIS-app serveert een eigen
  // kopie), dan zegt ze dat: die kopie is zo oud als de JARVIS op die telefoon.
  const VersieV = { site: null, gekeken: 0, oudSinds: 0, hard: false, vanTelefoon: false };
  const vergelijkVersie = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };
  async function versieKijk() {
    VersieV.vanTelefoon = location.protocol === 'http:' && /\/veronica\//.test(location.pathname) && !/^(localhost|127\.)/.test(location.hostname);
    let v = null;
    try { const r = await fetch('./versie.json?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) v = (await r.json()).versie; } catch (e) { v = null; }
    VersieV.gekeken = nu(); if (v && /^\d+\.\d+\.\d+$/.test(v)) VersieV.site = v;
    const ouder = VersieV.site && vergelijkVersie(K.VERONICA_VERSIE, VersieV.site) < 0;
    if (ouder && !VersieV.vanTelefoon) {
      if (!VersieV.oudSinds) { VersieV.oudSinds = nu(); try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) reg.update(); } catch (e) { /* later */ } }
      else if (nu() - VersieV.oudSinds > 60000 && S.stromen.size === 0) hardVerversen('vanzelf');
    } else VersieV.oudSinds = 0;
    tekenVersieStand();
  }
  async function hardVerversen(door) {
    if (VersieV.hard) return; VersieV.hard = true;
    logRegel(`Ik ververs Veronica naar de nieuwste versie (${door === 'vanzelf' ? 'vanzelf' : 'na een tik'}).`);
    try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) { /* door */ }
    try { for (const k of await caches.keys()) if (k !== 'veronica-betekenis' && k !== 'veronica-luister') await caches.delete(k); } catch (e) { /* door */ }
    location.reload();
  }
  function versieZin() {
    const mijn = K.VERONICA_VERSIE;
    if (VersieV.vanTelefoon) return `Veronica ${mijn}, van een telefoon in het rek. Die kopie is zo oud als de JARVIS daar; de nieuwste staat op de site (uw bladwijzer).`;
    if (!VersieV.site) return `Veronica ${mijn}`;
    const c = vergelijkVersie(mijn, VersieV.site);
    if (c < 0) return `Veronica ${mijn}. Er staat een nieuwere klaar (${VersieV.site}); ik ververs zodra het rustig is.`;
    return `Veronica ${mijn}, de nieuwste.`;
  }
  function tekenVersieStand() {
    const z = $('versieZin'); if (!z) return; const zin = versieZin(); if (z.textContent !== zin) z.textContent = zin;
    const k = $('versieNu'); if (k) k.hidden = !(VersieV.site && vergelijkVersie(K.VERONICA_VERSIE, VersieV.site) < 0 && !VersieV.vanTelefoon);
  }
  // ---- Wat Veronica zegt (kern.js: veronicaZin) ----
  // Alleen bij een VERANDERING: een telefoon valt weg of komt terug, wordt te warm of weer koel.
  // De eerste meting is de beginstand en geen nieuws.
  function karakterTik() {
    const tijd = nu();
    const ventAan = S.stekkers.some((k) => k.rol === 'ventilator' && S.stekkerMeting[k.ip] && S.stekkerMeting[k.ip].aan
      && S.stekkerMeting[k.ip].aan.waarde === true && tijd - S.stekkerMeting[k.ip].aan.t <= K.MAX_LEEFTIJD_MS);
    for (const t of S.telefoons) {
      const s = staat(t.adres);
      const b = !!s.bereikbaar;
      if (s.vorigB === undefined) s.vorigB = b;
      else if (b !== s.vorigB) {
        s.vorigB = b;
        const anderen = S.telefoons.filter((x) => x !== t && staat(x.adres).bereikbaar && !staat(x.adres).vervangen).length;
        const zin = K.veronicaZin(S.karakter, b ? 'terug' : 'weg', { naam: t.naam, anderen });
        logRegel(zin);
        // De hoofdtelefoon die de deur uit gaat is geen nieuws voor de man die hem bij zich heeft.
        if (!b && !t.kern) { waarschuw('weg', K.veronicaZin('hulpdienst', 'weg', { naam: t.naam, anderen })); spreek(zin, 'weg'); }
      }
      const heet = s.hitteStand === 'oranje' || s.hitteStand === 'rood';
      if (s.vorigHeet === undefined) s.vorigHeet = heet;
      else if (heet !== s.vorigHeet) {
        s.vorigHeet = heet;
        const st = meet(t.adres).status || {};
        const temp = st.temperatuur && tijd - st.temperatuur.t <= K.MAX_LEEFTIJD_MS ? st.temperatuur.waarde : null;
        logRegel(K.veronicaZin(S.karakter, heet ? 'heet' : 'koel', { naam: t.naam, temperatuur: temp, stand: s.hitteStand, ventilator: ventAan }));
        if (heet) {
          waarschuw('heet', K.veronicaZin('hulpdienst', 'heet', { naam: t.naam, temperatuur: temp, stand: s.hitteStand, ventilator: ventAan }), s.hitteStand === 'rood');
          spreek(K.veronicaZin(S.karakter, 'heet', { naam: t.naam, temperatuur: temp, stand: s.hitteStand, ventilator: ventAan }), s.hitteStand === 'rood' ? 'rood' : 'heet');
        }
      }
      // Accu laag en hij laadt niet (alleen een verse meting telt).
      const st2 = meet(t.adres).status || {};
      const vers = (x) => (x && tijd - x.t <= K.MAX_LEEFTIJD_MS ? x.waarde : null);
      const pct = vers(st2.batterij);
      const laag = typeof pct === 'number' && pct <= 15 && vers(st2.laadt) === false;
      if (s.vorigLaag === undefined) s.vorigLaag = laag;
      else if (laag !== s.vorigLaag) {
        s.vorigLaag = laag;
        if (laag) { logRegel(K.veronicaZin(S.karakter, 'accu', { naam: t.naam, procent: pct })); waarschuw('accu', K.veronicaZin('hulpdienst', 'accu', { naam: t.naam, procent: pct })); }
      }
    }
    // De rij ligt stil: er wacht werk, het pantser staat aan, en niemand pakt het op.
    const wacht = S.taken.some((x) => x.status === 'wacht');
    const bezig = S.taken.some((x) => x.status === 'bezig');
    if (!S.aan || !wacht || bezig) S.stilSinds = null;
    else if (S.stilSinds === null) S.stilSinds = tijd;
    else if (tijd - S.stilSinds >= 10 * 60 * 1000) { S.stilSinds = tijd; logRegel(K.veronicaZin(S.karakter, 'stil')); waarschuw('stil', K.veronicaZin('hulpdienst', 'stil')); }
    const rustig = S.telefoons.length && S.telefoons.every((t) => staat(t.adres).bereikbaar && !['oranje', 'rood'].includes(staat(t.adres).hitteStand));
    $('veronicaZegt').textContent = rustig ? K.veronicaZin(S.karakter, 'rustig') : (S.log[0] ? S.log[0].zin : '');
  }
  async function wisselKarakter() {
    S.karakter = S.karakter === 'zakelijk' ? 'hulpdienst' : 'zakelijk';
    await Opslag.schrijf('karakter', S.karakter);
    tekenKarakter();
    karakterTik();
  }
  function tekenKarakter() {
    $('karakterKnop').textContent = `Karakter: ${S.karakter === 'zakelijk' ? 'zakelijk' : 'aan'}`;
    $('karakterKnop').setAttribute('aria-pressed', String(S.karakter !== 'zakelijk'));
  }

  // ---- Live modus: een tegel per telefoon ----
  const RIJEN = [
    ['Model', (m) => m.health && m.health.model],
    ['Versneller', (m) => m.health && m.health.versneller],
    ['Bezig', (m) => m.health && m.health.bezig, (v) => (v ? 'ja' : 'nee')],
    ['Snelheid', (m) => m.health && m.health.tps, (v) => `${String(Math.round(v * 10) / 10).replace('.', ',')} tok/s`],
    ['Piek', (m) => m.health && m.health.tpsPiek, (v) => `${String(Math.round(v * 10) / 10).replace('.', ',')} tok/s`],
    ['Benutting', (m) => m.health && m.health.benutting, (v) => `${v}% (geen echte CPU/GPU-%)`],
    ['Context', (m) => m.health && m.health.context, (v) => `${Math.round(v)}% vol`],
    ['Batterij', (m) => m.status && m.status.batterij, (v) => `${v}%`],
    ['Laadt', (m) => m.status && m.status.laadt, (v) => (v ? 'ja' : 'nee')],
    ['Temperatuur', (m) => m.status && m.status.temperatuur, (v) => `${String(Math.round(v * 10) / 10).replace('.', ',')} °C`],
    ['Hittestand', (m) => m.status && m.status.hitte, (v) => K.hitteNaam(v)],
    ['Headroom', (m) => m.status && m.status.headroom, (v) => String(v).replace('.', ',')],
    ['Stroomstand', (m) => m.status && m.status.stroom],
    ['Mag rekenen', (m) => m.status && m.status.magRekenen, (v) => (v ? 'ja' : 'nee')],
  ];
  const KLEUR = { groen: '#2fbf71', geel: '#e6c229', oranje: '#f08a24', rood: '#e5484d' };
  // ---- De meters (meters.js, hetzelfde bestand als in JARVIS) ----
  // Snelheid en benutting uit OlliteRT, temperatuur en batterij uit JARVIS op die telefoon.
  // Rekent hij niet, dan is de snelheid echt 0. Geen meting = grijze meter met "geen meting".
  const Mt = window.Meters;
  function meterStand(m, s, tijd, t) {
    const h = m.health || {}; const st = m.status || {};
    const vers = (x) => (x ? tijd - x.t : null);
    const tps = h.tps ? { waarde: h.bezig && h.bezig.waarde === false ? 0 : h.tps.waarde, ms: vers(h.tps) } : { waarde: null, ms: null };
    let temperatuur = st.temperatuur ? { waarde: st.temperatuur.waarde, ms: vers(st.temperatuur), stand: s.hitteStand || 'groen' } : { waarde: null, ms: null, stand: 'groen' };
    let batterij = st.batterij ? { waarde: st.batterij.waarde, ms: vers(st.batterij), laadt: st.laadt ? st.laadt.waarde === true : false } : { waarde: null, ms: null, laadt: false };
    // 539: geen (verse) meting over het wifi? Dan wat de telefoon zelf in zijn hartslag zette (via de brievenbus), met de leeftijd daarvan.
    const hm = t ? K.hartMeting(K.hartVoorTelefoon(t, HB.per, HartAdresV.ledenIds), tijd) : null;
    if (hm) {
      const oud = (x) => x.waarde === null || x.ms === null || x.ms > K.MAX_LEEFTIJD_MS;
      if (hm.temp !== null && oud(temperatuur)) temperatuur = { waarde: hm.temp, ms: tijd - hm.t, stand: s.hitteStand || K.ruweStand({ temperatuur: hm.temp }) || 'groen', bron: 'brievenbus' };
      if (hm.accu !== null && oud(batterij)) batterij = { waarde: hm.accu, ms: tijd - hm.t, laadt: hm.laadt, bron: 'brievenbus' };
    }
    return { snelheid: tps, benutting: h.benutting ? { waarde: h.benutting.waarde, ms: vers(h.benutting) } : { waarde: null, ms: null }, temperatuur, batterij };
  }
  function meterRij(t, m, s, tijd) {
    const d = meterStand(m, s, tijd, t);
    const OUD = K.MAX_LEEFTIJD_MS;
    const vak = (soort, svg, wat, ms) => {
      const v = el('div', `vMeter v-${soort}`);
      const h = document.createElement('div');
      h.innerHTML = svg;      // alleen uit meters.js: getallen en vaste woorden, door schoon()
      v.append(h.firstChild, el('div', 'vWat', wat), el('div', 'vOud', ms === null ? 'geen meting' : Mt.leeftijd(ms)));
      return v;
    };
    const rij = el('div', 'vMeters');
    rij.append(
      vak('snelheid', Mt.meter({ waarde: d.snelheid.waarde, max: 30, eenheid: 'tok/s', decimalen: 1, oud: d.snelheid.ms > OUD, kleur: 'blauw' }), 'Snelheid', d.snelheid.waarde === null ? null : d.snelheid.ms),
      vak('benutting', Mt.meter({ waarde: d.benutting.waarde, max: 100, eenheid: '%', oud: d.benutting.ms > OUD, kleur: 'groen' }), 'Benutting', d.benutting.waarde === null ? null : d.benutting.ms),
      vak('temperatuur', Mt.thermometer({ temp: d.temperatuur.waarde, stand: d.temperatuur.stand, oud: d.temperatuur.ms > OUD }), 'Temperatuur', d.temperatuur.waarde === null ? null : d.temperatuur.ms),
      vak('batterij', Mt.batterij({ procent: d.batterij.waarde, laadt: d.batterij.laadt, oud: d.batterij.ms > OUD }), 'Batterij', d.batterij.waarde === null ? null : d.batterij.ms),
    );
    const accu = S.zonStroom && S.zonStroom.accuPer ? S.zonStroom.accuPer[t.naam] : null;
    const wrap = el('div', 'vMeterVak');
    wrap.append(rij, el('div', `vAccu${!accu || /^Nog aan het leren/.test(accu) ? ' leert' : ''}`,
      accu ? `🔋 ${/^Nog aan het leren/.test(accu) ? 'Accu: leert nog' : accu.replace(/^Nog ca\. (.+?) rekenen op de accu.*$/, 'Nog $1 op de accu')}` : '🔋 Accu: geen meting'));
    return wrap;
  }
  // De samenvatting bovenaan de Live modus.
  // ---- BIJWERKEN OP DE PLEK (1.9.4) ----
  // Vroeger werd elke 2 s alles vervangen (replaceChildren): opengeklapte "Alle getallen" klapten
  // dicht en een schermbeeld laadde opnieuw, de pagina werd even korter en de scrollpositie sprong
  // terug. Nu blijft elk element staan; alleen tekst, attributen en wat er echt anders is,
  // veranderen. Kinderen met een sleutel (data-adres, data-ip, data-samen) worden op sleutel
  // gekoppeld, de rest op volgorde. Een opengeklapt <details> blijft open.
  const SLEUTELS = ['adres', 'ip', 'samen', 'sleutel'];
  const sleutelVan = (n) => { if (n.nodeType !== 1) return null; for (const k of SLEUTELS) if (n.dataset && n.dataset[k]) return `${k}:${n.dataset[k]}`; return null; };
  function morph(oud, nieuw) {
    if (oud.nodeType !== nieuw.nodeType || oud.nodeName !== nieuw.nodeName) { oud.replaceWith(nieuw); return nieuw; }
    if (oud.nodeType === 3) { if (oud.nodeValue !== nieuw.nodeValue) oud.nodeValue = nieuw.nodeValue; return oud; }
    if (oud.nodeType !== 1) return oud;
    for (const a of [...oud.attributes]) if (!nieuw.hasAttribute(a.name) && !(oud.nodeName === 'DETAILS' && a.name === 'open')) oud.removeAttribute(a.name);
    for (const a of [...nieuw.attributes]) if (oud.getAttribute(a.name) !== a.value) oud.setAttribute(a.name, a.value);
    morphKinderen(oud, [...nieuw.childNodes]);
    return oud;
  }
  function morphKinderen(vak, nieuwe) {
    const oude = [...vak.childNodes];
    const opSleutel = new Map();
    for (const n of oude) { const k = sleutelVan(n); if (k) opSleutel.set(k, n); }
    const gebruikt = new Set();
    let vrij = 0;
    const plek = [];
    for (const n of nieuwe) {
      const k = sleutelVan(n);
      let oud = k ? opSleutel.get(k) : null;
      if (!k) { while (vrij < oude.length && (sleutelVan(oude[vrij]) || gebruikt.has(oude[vrij]))) vrij++; oud = vrij < oude.length ? oude[vrij++] : null; }
      if (oud) { gebruikt.add(oud); plek.push(morph(oud, n)); } else plek.push(n);
    }
    for (const n of oude) if (!gebruikt.has(n) && n.parentNode === vak) n.remove();
    // In de juiste volgorde zetten; een knoop die al op zijn plek staat, blijft staan.
    plek.forEach((n, i) => { if (vak.childNodes[i] !== n) vak.insertBefore(n, vak.childNodes[i] || null); });
  }
  // En voor de zekerheid: de scrollpositie houden, wat er ook gebeurt.
  function metScroll(fn) {
    const x = window.scrollX; const y = window.scrollY;
    fn();
    if (window.scrollY !== y) window.scrollTo(x, y);
  }

  // 1.9.14 (stap a): het rek, per rektelefoon temperatuur en accu, en of de ventilator genoeg koelt.
  function tekenRek(st) {
    const rustPer = (S.zonStroom && S.zonStroom.rustPer) || {};
    const o = K.rekOverzicht(st.map((x) => ({ naam: x.t.naam, plek: x.t.plek, temp: x.d.temperatuur.waarde, tempMs: x.d.temperatuur.ms,
      accu: x.d.batterij.waarde, accuMs: x.d.batterij.ms, laadt: x.d.batterij.laadt, rust: rustPer[x.t.naam],
      versie: ((meet(x.t.adres).status || {}).versie || {}).waarde })), 60000);
    const blok = $('rekBlok');
    blok.hidden = !o;
    if (!o) return;
    blok.className = o.stand;
    $('rekZin').textContent = o.zin;
    morphKinderen($('rekRegels'), o.regels.map((r) => { const li = el('li', `rek-${r.stand}`, r.tekst); li.dataset.sleutel = r.naam; return li; }));
    tekenReserve();
  }
  // 1.9.14: DE RESERVE-SCHUIF. Wat de baas zegt geldt (S.zonStroom.reserve); net getikt = de keuze tot de baas
  // het bevestigt. Veronica stuurt alleen het verzoek (/jarvis/roep, met de code); de baas zet het en geeft het
  // aan de rektelefoons door.
  const ResV = { gekozen: null, t: 0 };
  // 1.9.15: de handknop van een stekker, net getikt (tot de baas het bevestigt, of twee minuten).
  const HandV = { gekozen: {}, t: {} };
  // 533: per SLEUTEL (K.stekkerSleutel). Het verzoek draagt naam, rol en (als de baas hem kent) het id: JARVIS 1.9.64 zoekt op id,
  // dan op naam + rol; een oudere JARVIS alleen op naam.
  const stekkerVoor = (sleutel) => S.stekkers.find((x) => K.stekkerSleutels(x).includes(sleutel)) || null;
  async function kiesHand(sleutel, stand) {
    if (!S.code || !['auto', 'aan', 'uit'].includes(stand)) return;
    const st = stekkerVoor(sleutel);
    if (!st) return;
    const naam = st.naam;
    const lijf = { soort: 'stekker', naam, rol: st.rol, stand, van: 'veronica' };
    if (st.id) lijf.id = st.id;
    HandV.gekozen[sleutel] = stand; HandV.t[sleutel] = nu();
    tekenLive();
    const nr = StopV.n;
    try {
      const a = await haal(`${kernNu()}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify(lijf) }, 3000);
      if (!a.ok) throw new Error(String(a.status));
      logRegel(`${naam}: ${stand === 'auto' ? 'automatisch' : `met de hand ${stand}`} doorgegeven aan de baas.`);
    } catch (e) {
      if (nr !== StopV.n) { delete HandV.gekozen[sleutel]; tekenLive(); return; }   // 678/699: na een stop niet alsnog langs een andere weg
      // 529: op het gastnetwerk komt het wifi niet aan: dan via de brievenbus naar de beheerder (die schakelt de stekker zelf)
      const baas = Object.values(HB.per).filter((x) => x && x.rol === 'baas').sort((a, b) => b.t - a.t)[0];
      if (baas && await roepNaarId(baas.id, lijf, true)) {
        logRegel(`${naam}: ${stand === 'auto' ? 'automatisch' : `met de hand ${stand}`} via de brievenbus aan de beheerder doorgegeven.`);
        return;
      }
      delete HandV.gekozen[sleutel];
      logRegel(`${naam}: de handknop kon niet naar de baas (geen antwoord). Probeer het zo nog eens.`);
      tekenLive();
    }
  }
  function ruimHandOp() {
    for (const sl of Object.keys(HandV.gekozen)) {
      const vanBaas = S.zonStroom && S.zonStroom.handPer ? S.zonStroom.handPer[sl] : null;
      if (vanBaas === HandV.gekozen[sl] || nu() - HandV.t[sl] > 120000) delete HandV.gekozen[sl];
    }
  }
  function reserveNu() {
    const vanBaas = S.zonStroom && K.RESERVES.includes(S.zonStroom.reserve) ? S.zonStroom.reserve : null;
    if (ResV.gekozen !== null && (vanBaas === ResV.gekozen || nu() - ResV.t > 120000)) ResV.gekozen = null;
    return ResV.gekozen !== null ? ResV.gekozen : vanBaas !== null ? vanBaas : 50;
  }
  function tekenReserve() {
    const r = reserveNu();
    document.querySelectorAll('#reserveSchuif [data-reserve]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.reserve) === r)));
    const wacht = ResV.gekozen !== null ? ' (doorgegeven, de baas neemt het over)' : '';
    $('reserveZin').textContent = `${K.reserveZin(r)}${wacht}${S.zonStroom && S.zonStroom.geenZon ? ' Vandaag geen zon: wie rust, blijft rusten.' : ''}`;
  }
  async function kiesReserve(r) {
    if (!K.RESERVES.includes(r) || !S.code) return;
    ResV.gekozen = r; ResV.t = nu();
    tekenReserve();
    try {
      const a = await haal(`${kernNu()}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'reserve', waarde: r, van: 'veronica' }) }, 3000);
      if (!a.ok) throw new Error(String(a.status));
      logRegel(`Reserve ${r}% doorgegeven aan de baas.`);
    } catch (e) {
      ResV.gekozen = null;
      logRegel('De reserve kon niet naar de baas: geen antwoord. Probeer het zo nog eens.');
      tekenReserve();
    }
  }
  function tekenSamen(tijd) {
    const OUD = 60000;
    const st = S.telefoons.map((t) => ({ t, d: meterStand(meet(t.adres), staat(t.adres), tijd, t) }));
    const snel = st.filter((x) => x.d.snelheid.waarde !== null && x.d.snelheid.ms <= OUD);
    const warm = st.filter((x) => x.d.temperatuur.waarde !== null && x.d.temperatuur.ms <= OUD).sort((a, b) => b.d.temperatuur.waarde - a.d.temperatuur.waarde)[0];
    const bereik = S.telefoons.filter((t) => staat(t.adres).bereikbaar).length;
    // 502: een telefoon die via de brievenbus een verse hartslag gaf LEEFT, ook als het wifi hem niet bij Veronica brengt.
    const viaPost = S.telefoons.filter((t) => !staat(t.adres).bereikbaar && !ontmoetLevend(t) && hartslagVers(t)).length;
    const viaPb = S.telefoons.filter((t) => !staat(t.adres).bereikbaar && ontmoetLevend(t)).length;   // 514: levend in de postbus
    const stek = S.stekkers.map((k) => { const m = S.stekkerMeting[k.ip] || {}; return { naam: k.naam, aan: m.aan && tijd - m.aan.t <= OUD ? m.aan.waarde : null }; });
    const z = S.zonStroom && S.zonStroom.zon;
    const duur = (ms) => { const mm = Math.round(ms / 60000); return mm >= 60 ? `${Math.floor(mm / 60)} u ${mm % 60} min` : `${mm} min`; };
    const tegel = (icoon, getal, wat, sleutel) => { const v = el('div', 'vSamen'); v.dataset.samen = sleutel; v.append(el('div', 'vIcoon', icoon), el('div', 'vGetal', getal), el('div', 'vWat2', wat)); return v; };
    tekenRek(st);
    morphKinderen($('vSamen'), [
      tegel('📱', String(S.telefoons.length), viaPost || viaPb ? `telefoons · ${bereik + viaPost + viaPb} leven (${[bereik ? `${bereik} rechtstreeks` : '', viaPb ? `${viaPb} via de postbus` : '', viaPost ? `${viaPost} via de brievenbus` : ''].filter(Boolean).join(', ')})` : `telefoons · ${bereik} bereikbaar`, 'telefoons'),
      tegel('⚡', snel.length ? String(Math.round(snel.reduce((a, x) => a + x.d.snelheid.waarde, 0) * 10) / 10).replace('.', ',') : 'geen meting', 'tokens/s samen', 'snelheid'),
      tegel('🌡️', warm ? `${String(Math.round(warm.d.temperatuur.waarde * 10) / 10).replace('.', ',')} °C` : 'geen meting', warm ? `warmste: ${warm.t.naam}` : 'warmste telefoon', 'warmste'),
      tegel('🔌', stek.length ? stek.map((x) => (x.aan === true ? 'aan' : x.aan === false ? 'uit' : '?')).join(' · ') : 'geen', stek.length ? stek.map((x) => x.naam).join(' · ') : 'geen stekker', 'stekkers'),
      tegel('☀️', !z ? 'onbekend' : z.geen ? 'geen zon' : z.open ? 'open' : 'dicht', !z || z.geen ? 'zonvenster' : z.open ? `zonvenster · nog ${duur(z.nogMs || 0)}` : (z.totOpenMs ? `zonvenster · opent over ${duur(z.totOpenMs)}` : 'zonvenster'), 'zon'),
    ]);
  }
  // 1.9.21 (451): DE BAAS WISSELEN MET EEN KNOP. Eerst de nieuwe baas roepen ('word-baas'); antwoordt die niet, dan
  // verandert er niets. Daarna de oude ('word-werker'). Beide met de code van de rij: een werker laat die ook binnen.
  // De nieuwe baas neemt die code over als zijn eigen code, dus Veronica hoeft niets opnieuw te koppelen.
  // 456b: "Ruim op" -- JARVIS wist ALLEEN zijn eigen dubbele modelkopie op die telefoon (nooit een app, nooit het laatste exemplaar).
  async function ruimGemmaOp(t) {
    if (!S.code || !t || !t.jarvis) return;
    const gm = (meet(t.adres).status || {}).gemma;
    const g = gm && gm.waarde;
    if (!g || !g.kanOpruimen) return;
    if (!(await vraagJa(`${t.naam}: de dubbele kopie van het model wissen (${String(Math.round(g.opruimbaarMb / 100) / 10).replace('.', ',')} GB)? Alleen de kopie in JARVIS. Je Gemma-apps blijven staan.`, 'Ja, wis de kopie'))) return;
    let ok = false;
    try { ok = (await haal(`${t.jarvis}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'ruim-gemma-op', van: 'veronica' }) }, 3000)).ok; } catch (e) { ok = false; }
    logRegel(ok ? `${t.naam}: opruimen gevraagd. Binnen een halve minuut staat hier het resultaat.` : `${t.naam} antwoordt niet. Er is niets gewist.`);
    (meet(t.adres)).jarvisNietTot = 0;
  }
  // 458: "Open OlliteRT" -- JARVIS op die telefoon opent de app. Lukt dat niet (Android), dan zegt JARVIS dat in zijn eigen logboek.
  async function startOlliteVanuitVeronica(t) {
    if (!S.code || !t || !t.jarvis) return;
    let ok = false;
    try { ok = (await haal(`${t.jarvis}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'start-ollite', van: 'veronica' }) }, 3000)).ok; } catch (e) { ok = false; }
    logRegel(ok ? `${t.naam}: gevraagd om OlliteRT te openen. Over een halve minuut zie je hier of de server aan staat.` : `${t.naam} antwoordt niet. Er is niets gevraagd.`);
    (meet(t.adres)).jarvisNietTot = 0;
  }
  // 460b: de eigen motor aan of uit zetten op die telefoon. Er opent daar GEEN venster (de eenmalige toestemming voor 'batterij onbeperkt' vraagt de telefoon alleen als je hem zelf aanzet).
  function motorKandidaten() {
    const tijd = nu();
    return S.telefoons.filter((t) => { const ps = poolStaat(t); return !ps.vervangen && K.motorKandidaat(t, meet(t.adres).status, { laadt: ps.laadt, modelGeladen: ps.modelGeladen }, tijd); });
  }
  async function motorAlleAan() {
    const kand = motorKandidaten();
    if (!kand.length) return 0;
    logRegel(`Eigen motor aanzetten op ${kand.map((t) => t.naam).join(', ')}. Het model komt er alleen op wifi en aan de lader; op de tegel zie je de voortgang.`);
    for (const t of kand) await motorVanuitVeronica(t, true);
    tekenLive();
    return kand.length;
  }
  async function motorVanuitVeronica(t, aan) {
    if (!S.code || !t || !t.jarvis) return;
    let ok = false;
    try { ok = (await haal(`${t.jarvis}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: aan ? 'motor-aan' : 'motor-uit', van: 'veronica' }) }, 3000)).ok; } catch (e) { ok = false; }
    logRegel(ok ? `${t.naam}: eigen motor ${aan ? 'aangezet' : 'uitgezet'}. ${aan ? 'Het model komt er alleen op wifi en aan de lader; hier zie je de voortgang.' : ''}`.trim() : `${t.naam} antwoordt niet. Er is niets veranderd.`);
    (meet(t.adres)).jarvisNietTot = 0;
  }
  // 458: TEST DEZE TELEFOON -- een korte vraag, het antwoord en de tijd. Niet tijdens werk van de pool op die telefoon.
  async function testTelefoon(t) {
    const s = staat(t.adres);
    if (s.bezig) { S.testUitslag[t.adres] = { zin: 'Test: deze telefoon is nu bezig. Probeer het zo nog eens.' }; tekenLive(); return; }
    s.bezig = true;
    S.testUitslag[t.adres] = { zin: 'Test loopt...' }; tekenLive();
    const ctrl = new AbortController();
    const klok = setTimeout(() => ctrl.abort(), 30000);
    const los = noodKoppel(ctrl);
    const beurt = NoodV.n;
    const t0 = nu();
    let zin;
    try {
      const model = modelNaamVan(meet(t.adres));
      const r = await fetch(`${t.adres}/v1/chat/completions`, Object.assign({
        method: 'POST', signal: ctrl.signal, headers: Object.assign({ 'Content-Type': 'application/json' }, kop(t)),
        body: JSON.stringify({ model: model || undefined, stream: false, max_tokens: 20, temperature: 0, messages: [{ role: 'user', content: 'Zeg alleen het woord: klaar.' }] }),
      }, K.lnaOpties(t.adres)));
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      const tekst = String(d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 80);
      const sec = String(Math.round((nu() - t0) / 100) / 10).replace('.', ',');
      zin = tekst ? `Test gelukt in ${sec} seconden. Antwoord: "${tekst}".` : `Test: de telefoon antwoordde na ${sec} seconden, maar zonder tekst. Is er een model geladen?`;
    } catch (e) {
      const snel = nu() - t0 < 4000;
      zin = ctrl.signal.aborted ? 'Test mislukt: na 30 seconden nog geen antwoord. Het model laadt misschien nog, of de telefoon is te traag.'
        : snel ? (t.motor ? 'Test mislukt: de eigen motor weigert de verbinding. Is het model al geladen?' : 'Test mislukt: OlliteRT weigert de verbinding. Staat de server aan op die telefoon?') : (t.motor ? 'Test mislukt: geen antwoord van de eigen motor.' : 'Test mislukt: geen antwoord van OlliteRT.');
    } finally { clearTimeout(klok); los(); s.bezig = false; }
    if (beurt !== NoodV.n) zin = 'Test gestopt door de noodstop.';
    // 678 (20 nov): mislukt de test en heeft deze telefoon een andere rij-code dan Veronica, dan is DAT de reden (de motor weigert de sleutel
    // en zet Veronica een minuut buiten): zeg dat, en stuur hem de goede code.
    if (/^Test mislukt/.test(zin) && (await codeWijktAf(t)) === true) zin = `Test mislukt: ${await stuurGoedeCode(t)}`;
    S.testUitslag[t.adres] = { zin };
    logRegel(`${t.naam}: ${zin}`);
    tekenLive();
  }
  // 462: DE NULMETING -- twintig minuten per telefoon (nulmeting.js). Tien vragen, elke minuut accu en temperatuur, en een eigen noodstop.
  // De telefoon is al die tijd "bezig": de pool geeft hem geen werk. Blijf op dit tabblad; sluiten of herladen breekt de meting af.
  const NulS = { stop: false, versnel: 1 };       // versnel: ALLEEN voor de test (een minuut duurt dan 60000 x versnel ms)
  async function startNulmeting(t) {
    const Nm = window.Nulmeting;
    if (!Nm || !t) return;
    const s = staat(t.adres);
    const nul = S.nulmeting[t.adres] = S.nulmeting[t.adres] || {};
    if (nul.loopt) { nul.zin = 'Nulmeting: loopt al.'; tekenLive(); return; }
    if (s.bezig || !s.bereikbaar) { nul.zin = 'Nulmeting: deze telefoon is nu niet vrij of niet bereikbaar. Probeer het zo nog eens.'; tekenLive(); return; }
    if (!(await vraagJa(`${t.naam} twintig minuten meten? Hij krijgt in die tijd geen ander werk. Laat hem aan de lader liggen en laat dit tabblad open.`, 'Ja, meet hem'))) return;
    NulS.stop = false; nul.loopt = true; nul.uitslag = null; nul.zin = 'Nulmeting loopt: nog ongeveer twintig minuten.';
    s.bezig = true; tekenLive();
    const begin = nu();
    const io = {
      wacht: (ms) => new Promise((r) => setTimeout(r, ms * NulS.versnel)),
      status: async () => {
        const st = meet(t.adres).status || {};
        const vers2 = (v) => (v && nu() - v.t <= K.MAX_LEEFTIJD_MS ? v.waarde : null);
        return { temp: vers2(st.temperatuur), accu: vers2(st.batterij), laadt: vers2(st.laadt) === true };
      },
      vraag: async (v) => {
        const ctrl = new AbortController();
        const klok = setTimeout(() => ctrl.abort(), 120000);
        const los = noodKoppel(ctrl);
        const t0 = nu();
        try {
          const model = modelNaamVan(meet(t.adres));
          const r = await fetch(`${t.adres}/v1/chat/completions`, Object.assign({
            method: 'POST', signal: ctrl.signal, headers: Object.assign({ 'Content-Type': 'application/json' }, kop(t)),
            body: JSON.stringify({ model: model || undefined, stream: false, max_tokens: v.max_tokens, temperature: 0, messages: [{ role: 'user', content: v.prompt }] }),
          }, K.lnaOpties(t.adres)));
          if (!r.ok) return { ok: false };
          const d = await r.json();
          const tekst = String(d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content || '').trim();
          if (!tekst) return { ok: false };
          const gemeld = d && d.usage && Number(d.usage.completion_tokens);
          return { ok: true, ms: Math.max(1, nu() - t0), tokens: gemeld > 0 ? gemeld : Math.max(1, Math.ceil(tekst.length / 4)) };   // zonder opgave van de telefoon: vier tekens tellen als een token
        } catch (e) { return { ok: false }; } finally { clearTimeout(klok); los(); }
      },
    };
    try {
      const metingen = await Nm.voerUit(io, { stop: () => NulS.stop });
      const uitslag = Nm.beoordeel(metingen);
      nul.uitslag = uitslag;
      nul.zin = `Nulmeting ${uitslag.ok ? 'geslaagd' : 'niet geslaagd'}: ${uitslag.redenen.join(' ')} Past bij: ${uitslag.advies.toUpperCase()}.`;
      logRegel(`${t.naam}: ${nul.zin}`);
    } catch (e) {
      nul.zin = 'Nulmeting: er ging iets mis. Er is niets veranderd op de telefoon.';
      logRegel(`${t.naam}: ${nul.zin}`);
    } finally { nul.loopt = false; s.bezig = false; nul.minuten = Math.round((nu() - begin) / 60000); tekenLive(); }
  }
  async function maakBaas(t) {
    if (!S.code || !t || !t.jarvis || t.kern) return;
    if (!(await vraagJa(`${t.naam} de baas maken?`, 'Ja, maak de baas'))) return;
    const oud = S.telefoons.find((x) => x.kern) || null;
    let ok = false;
    try {
      const r = await haal(`${t.jarvis}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'word-baas', van: 'veronica' }) }, 3000);
      ok = r.ok;
      if (r.status === 401 || r.status === 403) { meld(`${await stuurGoedeCode(t)} ${oud ? `${oud.naam} blijft tot dan de baas.` : ''}`.trim()); return; }
    } catch (e) { ok = false; }
    if (!ok) { const z = `${t.naam} antwoordt niet. ${oud ? `${oud.naam} blijft de baas.` : 'Er verandert niets.'}`; logRegel(z); meld(z); return; }
    if (oud && oud.jarvis) {
      try { await haal(`${oud.jarvis}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'word-werker', baas: t.naam, van: 'veronica' }) }, 3000); } catch (e) { /* de verkeersleider regelt het ook */ }
    }
    S.telefoons = K.wisselKern(S.telefoons, t.adres);
    S.kern = t.jarvis;
    await Opslag.schrijf('telefoons', S.telefoons);
    await Opslag.schrijf('kern', S.kern);
    logRegel(`${t.naam} is nu de baas.${oud ? ` ${oud.naam} doet mee als werker.` : ''}`);
    tekenLive();
    tekenKoppelStand();
  }
  // ---- 556: DE TEGEL IN HET KORT. Bovenaan alleen: naam, kleur met de reden in woorden, EEN regel (accu, warmte, model, wat hij doet,
  // snelheid, slimheid, laatste kopie) en de knoppen voor wat een mens moet beslissen. Alles wat er verder op stond staat eronder achter
  // "Meer over deze telefoon" (niets is weg). Het modelkaartje van 553 staat in die korte regel.
  // 678 (23 nov): boven blijft alleen de kop, de STAND en de korte feiten; de verbindingsregel en de redenen staan onder "Meer over deze telefoon"
  // (ze zeggen hetzelfde als de stand, maar in meer woorden -- zo staan er nooit twee antwoorden boven elkaar).
  const TEGEL_BOVEN = ['tKop', 'tStand', 'tBijwerkStap', 'tKort'];
  // De knoppen die een mens moet beslissen (en die dus boven blijven); alle andere knoppen (testen, meten, instellen) staan onder Meer.
  const TEGEL_BESLIS = ['bijwerkNu', 'rekWerker', 'versAdres', 'versPlak', 'versPlakKnop', 'versQr', 'maakWerker', 'noodstopOp'];
  // 556b: EEN ZIN UITLEG, DE REST ACHTER EEN "?". Een vaste uitlegalinea (p.eerlijk zonder id, alleen tekst) laat zijn eerste zin
  // staan; de rest staat in een dichtgeklapt vak met een vraagteken. Er verdwijnt niets: het vak gaat met een tik open. Alinea's met
  // een id schrijft de code zelf (die blijven heel), en een korte alinea blijft zoals hij is.
  function uitlegInkorten(wortel) {
    for (const p of wortel.querySelectorAll('section[id^="scherm-"] p.eerlijk:not([id])')) {
      if (p.dataset.ingekort || [...p.childNodes].some((n) => n.nodeType !== 3)) continue;
      const tekst = p.textContent.replace(/\s+/g, ' ').trim();
      const m = /^(.{20,}?[.!?])\s+(?=[A-Z"(])/.exec(tekst);
      if (!m || tekst.length - m[1].length < 60) continue;
      p.dataset.ingekort = '1';
      p.textContent = `${m[1]} `;
      const d = el('details', 'uitlegMeer');
      const sm = el('summary', '', '?'); sm.setAttribute('aria-label', 'Meer uitleg');
      d.append(sm, document.createTextNode(tekst.slice(m[1].length).trim()));
      p.appendChild(d);
    }
  }
  function vereenvoudigTegel(tegel, t, tijd) {
    const hv = (t.id && HB.per[t.id]) || hartslagVoorAdres(t.adres);
    const m = meet(t.adres);
    // 678 (23 nov): dezelfde bronnen als de stand -- zonder hartslag het model en de warmte van ARTEMIS (anders stond er "geen model" onder "Werkt als het brein")
    const ar = artemisRij(t.id || (hv && hv.id));
    const model = modelNaamVan(m) || (hv && hv.motor && hv.motor.model) || (ar && ar.rolModel) || '';
    let slim = null;
    if (window.Trap && window.Slimheid && model) {
      const k = window.Trap.kaartje({ id: t.adres, naam: t.naam, model, kleur: 'groen', slimModel: window.Slimheid.modelNaam(model) }, SlimV.cache || []);
      const w = Object.values(k.slim).filter((v) => typeof v === 'number');
      if (w.length) slim = w.reduce((a, b) => a + b, 0) / w.length;
    }
    const tps = hv && hv.gids && hv.gids.laatst && hv.gids.laatst.tps > 0 ? hv.gids.laatst.tps : hv && hv.motor && hv.motor.tps > 0 ? hv.motor.tps : (typeof S.snelheid[t.adres] === 'number' ? S.snelheid[t.adres] : null);
    const bezig = staat(t.adres).bezig || S.taken.some((x) => x.status === 'bezig' && x.telefoon === t.naam);
    const doet = bezig ? 'rekent nu' : (hv && hv.pauze ? 'staat uit' : hv && hv.sparen ? 'spaart' : hv && hv.dagelijks ? 'dagelijkse telefoon, rust' : (hv && hv.werk) || '');
    // 678 (24 nov, schermafbeelding 18:03): "Start op" met een model en tokens per seconde ernaast spreekt zichzelf tegen. Model en snelheid
    // alleen als de stand van deze telefoon (rekoverzicht.js) "werkt" zegt; anders zijn het oude meldingen.
    // Vast en voorspelbaar (geen flip-flop tussen twee rondes): alleen weg als er GEEN gemeten model is, de rol niet klaar is, en de telefoon zelf
    // in zijn hartslag zegt dat zijn motor niet klaar is.
    const werkt = !(!modelNaamVan(m) && !(ar && ar.rolKlaar) && hv && hv.motor && hv.motor.klaar === false);
    const kort = el('div', 'tKort', K.tegelKort({ accu: hv && typeof hv.accu === 'number' ? hv.accu : null, laadt: !!(hv && hv.laadt), temp: hv && typeof hv.temp === 'number' ? hv.temp : (ar && typeof ar.temp === 'number' ? ar.temp : null),
      model: werkt ? model : '', doet, tps: werkt ? tps : null, slim, geheugen: !!(hv && hv.geheugen), kopieT: KluisV.laatst ? KluisV.laatst.t : null }, tijd));
    const vb = tegel.querySelector('.tVerbinding');
    if (vb && vb.nextSibling) tegel.insertBefore(kort, vb.nextSibling); else tegel.appendChild(kort);
    // 556b: de stekkers in de tegel van de beheerder (die schakelt ze); de handknop blijft op Meer
    const sk = t.kern ? K.stekkerKort(S.stekkers, S.stekkerMeting, tijd) : '';
    if (sk) { const r = el('div', 'tKort tStekkers', sk); kort.after(r); }
    const meer = el('details', 'tMeer');
    meer.dataset.sleutel = 'meer';
    meer.appendChild(el('summary', '', 'Meer over deze telefoon'));
    for (const c of [...tegel.children]) {
      if (c === kort || TEGEL_BOVEN.some((k) => c.classList.contains(k))) continue;
      if (TEGEL_BESLIS.some((k) => (c.dataset && k in c.dataset) || c.querySelector(`[data-${k.replace(/[A-Z]/g, (x) => `-${x.toLowerCase()}`)}]`))) continue;   // een beslissing blijft boven
      meer.appendChild(c);
    }
    if (meer.children.length > 1) tegel.appendChild(meer);
  }
  function tekenLive() {
    const vak = $('tegels');
    $('leeg').hidden = S.telefoons.length > 0;
    { let br = false; try { br = BreinV.antwoordt; } catch (e) { br = false; }   // 678: met een brein dat antwoordt is "nog geen telefoons" geen reden om niets te doen
      const z = br ? 'Nog geen telefoons gekoppeld, maar het brein antwoordt: typ je vraag in het vraagveld.' : 'Nog geen telefoons. Tik op Meer en dan op Koppelen.';
      if ($('leeg').textContent !== z) $('leeg').textContent = z; }
    const n = S.telefoons.filter((t) => staat(t.adres).bereikbaar && !staat(t.adres).vervangen).length;
    const ps = pantserStand();
    { const rs = rekStandenNu(); const regel = window.Rekoverzicht ? String(ps.regel).replace(/\d+ van \d+ klaar/, `${rs.werkt} van ${rs.totaal} klaar`) : ps.regel;   // 678 (24 nov): dezelfde telling als het overzicht
      $('pantserZin').textContent = `${regel}${S.aan ? ` · wachtrij ${S.taken.filter((x) => x.status === 'wacht').length}` : ''}`; }
    morphKinderen($('pantserHelp'), S.aan ? ps.helpen.map((h) => { const d = el('div', 'pantserHelpRegel', h.zin); d.dataset.sleutel = h.adres; return d; }) : []);
    tekenRekAanwezig(); try { tekenRekOverzicht(); } catch (e) { /* het overzicht mag Live nooit breken */ } artemisRekKijk().catch(() => {}); artemisZelfrondeKijk().catch(() => {});
    {
      // 484: ALLES KOPPELEN. Met Pantser aan: de telefoons die de eigen motor kunnen draaien maar hem nog niet aan hebben, met EEN tik.
      const kand = motorKandidaten();
      const k = $('motorAlleKnop');
      k.hidden = !S.aan || !kand.length;
      k.textContent = `Zet de eigen motor aan op ${kand.length === 1 ? kand[0].naam : `${kand.length} telefoons (${kand.map((t) => t.naam).join(', ')})`}`;
    }
    {
      // 522: WIE REKENT NU, bovenaan Live (ook na "Dit is de baas": dan zie je meteen of de werkers echt meerekenen).
      const w = K.wieRekent(Object.values(HB.per || {}), nu(), bekendeTelefoons(), lijnenPerId());
      $('wieRekentKop').textContent = w.kop;
      // 1a (super-jarvis, Veronica offline): thuis-modus herkennen en tonen. Internet eruit + een rektelefoon op het wifi = alles lokaal.
      {
        const bk = S.telefoons.filter((t) => staat(t.adres).bereikbaar === true).length;
        const tm = K.thuisModus({ bereikbaar: bk, internetFoutSinds: NetStand.foutSinds, online: navigator.onLine, nu: nu() });
        ThuisV.offline = tm.offline;
        if ($('thuisModus')) { $('thuisModus').textContent = tm.zin; $('thuisModus').hidden = !tm.offline; }
      }
      // 634 (1.9.82 B): de beheerder-ronde -- assemble is de gewone stand. ALLEEN TONEN wie meedoet en wie even pauzeert en
      // waarom; de ECHTE ronde (motor-aan roepen + het kennisboek) draait op de geheugen-telefoon (de Cat). De roepen lopen hier
      // al via rekVanzelfHart, dus Veronica roept hier NIET nog eens (dat zou dubbel zijn). laatstMs: null => altijd verse stand.
      if ($('beheerrondeZin') && window.Beheerronde) {
        const bh = Object.values(HB.per || {});
        const f8 = bh.find((h) => h && h.dagelijks === true);
        const bu = Beheerronde.ronde({ harten: bh, nu: nu(), laatstMs: null,
          f8Id: f8 ? f8.id : null, f8Mag: f8PoortNu().mag,
          f8Thuis: !!(f8 && f8.locatie && (f8.locatie.soort === 'hoofd' || f8.locatie.soort === 'hotspot')) });
        const bz = Beheerronde.zin(bu);
        $('beheerrondeZin').textContent = bz;
        $('beheerrondeZin').hidden = !bz;
      }
      // 524: de korte samenvatting van het gidswerk, uit de hartslagen (ook zonder wifi)
      const g = K.gidsSamenvatting(Object.values(HB.per || {}), nu());
      $('gidsSamen').textContent = g.kop;
      $('gidsSamen').hidden = !g.kop;
      // 529: EEN samenvatting van het meten (B: stiltes en stops, D: het meetuur)
      const gz = K.gezondSamenvatting(Object.values(GZ.per || {}), nu());   // 535
      $('gezondSamen').textContent = gz.kop ? `${gz.kop}. ${gz.regels.map((x) => x.zin).join(' ')}` : '';
      $('gezondSamen').hidden = !gz.kop;
      const ms = K.meetSamenvatting(MeetV.boek, nu());
      $('meetSamen').textContent = ms.kop ? `${ms.kop}. ${ms.regels.map((x) => x.zin).join('. ')}.` : '';
      $('meetSamen').hidden = !ms.kop;
      // 522d: wie geen verse hartslag heeft staat eronder, met de knop Maak werker (wat hij nu is weten we dan niet).
      const oudRegels = w.oud.map((r) => {
        // 525: antwoordt hij wel over het wifi, dan zeggen we wat hij daar meldt (en of "maak werker" nog loopt)
        const tw = telefoonMetId(r.id);
        const wu = tw ? K.wifiUitleg(meet(tw.adres).status, NtfyGeefV.mijn, nu()) : null;
        const wens = WensV.per[r.id] ? ` "Maak werker" loopt nog (sinds ${new Date(WensV.per[r.id].t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}); ik herhaal het tot hij het meldt.` : '';
        const d = el('li', 'rekentNee', `${r.naam}: ${r.zin}${wu ? `; ${wu}` : ''}.${wens}${regelExtra(r)}`);
        d.dataset.sleutel = `oud|${r.id}`;
        const k = el('button', '', 'Maak werker (rektelefoon)'); k.dataset.maakWerker = r.id; d.append(' ', k);
        const w = el('button', '', 'Wek met de lader'); w.dataset.wekLader = r.id; d.append(' ', w);   // 529
        return d;
      });
      // 537: WIE DOET WAT, kort, met het tempo per telefoon (wifi-meting van Veronica, anders uit de hartslag; alleen gemeten).
      if ($('wieDoetWatLijst') && window.Takenverdeling) {
        const tempo = {};
        for (const r of w.regels) if (r.tps > 0) tempo[r.naam] = r.tps;
        for (const t of S.telefoons) { const ps = poolStaat(t); if (ps && ps.tps > 0) tempo[t.naam] = ps.tps; }
        const wd = K.wieDoetWat(Takenverdeling.verdeel(takenTelefoons(), leesTakenKeuzes()).telefoons, tempo);
        morphKinderen($('wieDoetWatLijst'), wd.map((r) => { const d = el('li', r.doet.length ? 'rekentJa' : 'rekentNee', r.zin); d.dataset.sleutel = `wdw|${r.naam}`; return d; }));
        $('wieDoetWat').hidden = !wd.length;
      }
      morphKinderen($('wieRekentLijst'), oudRegels.concat(w.regels.map((r) => {
        const ls = GeheugenV.id && r.id === GeheugenV.id ? langStand() : null;   // 547: Fenna's lange geheugen op deze telefoon
        const d = el('li', r.rekent ? 'rekentJa' : 'rekentNee', `${r.naam} (${r.rol}): ${r.zin}${regelExtra(r)}${ls ? `. ${ls.zin}` : ''}${ls && HB.per[r.id] && typeof HB.per[r.id].kaartje === 'number' ? `. SD-kaartje: ${String(HB.per[r.id].kaartje).replace('.', ',')} GB vrij` : ''}`);   // 551
        // 544: de geheugen-telefoon aanwijzen (of weer vanzelf laten kiezen). Alleen bij een telefoon met genoeg vrije ruimte.
        const gh = HB.per[r.id]; const gKan = !!(window.GeheugenTel && gh && window.GeheugenTel.kanBewaren(gh, nu()));
        const gStand = GeheugenV.gekozen === r.id ? 'g' : (gKan ? 'k' : '');
        d.dataset.sleutel = `${r.id}|${r.pauze ? 'p' : ''}|${r.magWerker ? 'w' : ''}|${r.meetbaar ? 'm' : ''}|${gStand}|${RekRol.rolVan(r.id)}`;
        // 678: de AI-rol van deze telefoon (Rekrollen), zichtbaar en met EEN tik te wisselen (brein, bibliothecaris, verdeler, ... of geen)
        { const rl = RekRol.rolVan(r.id); const k = el('button', '', `AI-rol: ${rl || 'geen'} (wissel)`); k.dataset.rolWissel = r.id; d.append(' ', k); }
        if (gStand === 'g') { const k = el('button', '', 'Geheugen-telefoon weer vanzelf'); k.dataset.geheugenKies = ''; d.append(' ', k); }
        else if (gStand === 'k' && GeheugenV.id !== r.id) { const k = el('button', '', 'Maak dit de geheugen-telefoon'); k.dataset.geheugenKies = r.id; d.append(' ', k); }
        if (r.pauze) { const k = el('button', '', 'Noodstop opheffen'); k.dataset.noodstopOp = r.id; d.append(' ', k); }   // 522
        if (r.magWerker) { const k = el('button', '', 'Maak werker (rektelefoon)'); k.dataset.maakWerker = r.id; d.append(' ', k); }   // 522c
        if (r.meetbaar) { const k = el('button', '', 'Meetuur'); k.dataset.meetuur = r.id; d.append(' ', k); }   // 529: meetplan D
        return d;
      })));
    }
    $('bureauKnop').textContent = `Claude-bureau: ${S.bureau ? 'aan' : 'uit'}`;
    $('bureauKnop').setAttribute('aria-pressed', String(S.bureau));
    $('bureauZin').textContent = S.bureau ? `${S.tellers.klussen} ${S.tellers.klussen === 1 ? 'klus' : 'klussen'}${S.tellers.ms > 0 && S.tellers.tokens > 0 ? ` · ±${Math.round(S.tellers.tokens * 1000 / S.tellers.ms * 10) / 10} tokens/s` : ''}` : '';
    const tijd = nu();
    metScroll(() => morphKinderen(vak, zichtbareTelefoons().map((t) => {
      const m = meet(t.adres);
      const s = staat(t.adres);
      // De PRESTATIEKAART, zoals op de telefoon: naam, rol, vier meters, de accu. Is de nieuwste
      // meting ouder dan 10 s, dan wordt de hele kaart grijs, met hoe oud.
      const oud = K.oudZin(K.jongsteMeting(m), tijd);
      const tegel = el('section', `tegel${oud ? ' oud' : ''}`);
      tegel.dataset.adres = t.adres;
      if (s.hitteStand && !oud) tegel.style.borderColor = KLEUR[s.hitteStand];
      const kopRij = el('div', 'tKop');
      // 502: een adres is geen bewijs van verbonden. Antwoordt hij niet over het wifi, dan staat er "laatst bekend adres".
      // (502: een adres is geen bewijs; "laatst bekend adres" blijft staan -- de stand eronder zegt langs welke weg hij WEL in beeld is)
      kopRij.append(el('h2', '', t.naam), el('span', 'tAdres', staat(t.adres).bereikbaar ? t.adres.replace('http://', '') : `laatst bekend adres ${t.adres.replace('http://', '')}`));
      // (3) VERGEET DEZE TELEFOON: een kruisje om een spooktegel meteen weg te halen. Komt de telefoon terug met een eigen
      //     hartslag, dan verschijnt hij vanzelf weer -- dus dit sluit niets uit, het ruimt alleen op.
      const vergeetKnop = el('button', 'tVergeet', '✕');
      vergeetKnop.dataset.vergeet = t.adres;
      vergeetKnop.title = 'Vergeet deze telefoon';
      vergeetKnop.setAttribute('aria-label', `Vergeet ${t.naam}`);
      kopRij.appendChild(vergeetKnop);
      tegel.appendChild(kopRij);
      {
        // 490: EEN regel overzicht: versie, motor, model %, bezig of rustig (alleen verse meldingen).
        const vers = (x) => (x && tijd - x.t <= K.MAX_LEEFTIJD_MS ? x.waarde : null);
        const st = m.status || {};
        const hb = vers(m.health && m.health.bezig);
        const bezig = s.bezig || S.taken.some((x) => x.status === 'bezig' && x.telefoon === t.naam) || hb === true ? true
          : (s.bereikbaar && (hb === false || vers(st.versie) !== null) ? false : null);
        const ov = K.overzicht({ bereikbaar: s.bereikbaar === false ? false : undefined,
          versie: vers(st.versie), nieuwste: K.nieuwsteVersie(S.telefoons.map((y) => ((meet(y.adres).status || {}).versie || {}).waarde)),
          motor: vers(st.motor), bezig, dagelijks: vers(st.dagelijks) });
        tegel.appendChild(el('div', 'tOverzicht', ov.tekst));
        // 548: de verbinding in een kleur, met de reden (de relay is de vaste route, het wifi een versnelling)
        const hv = (t.id && HB.per[t.id]) || hartslagVoorAdres(t.adres);
        const stT = st.versie && typeof st.versie.t === 'number' ? st.versie.t : 0;
        const vb = K.verbinding({ direct: Math.max(s.bereikbaar === true ? (m.gezien || 0) : 0, jarvisVers(st, tijd) ? stT : 0, SpookV.laatst[t.jarvis] || 0, SpookV.laatst[t.adres] || 0), hart: hv ? (hv.ontvangen || hv.t) : 0,
          relay: !!RelayV.adres, adres: t.jarvis || t.adres, hartAdressen: hv && Array.isArray(hv.adressen) ? hv.adressen : [], elke: K.verwachtElke(hv),
          artemis: artemisZiet(t.id || (hv && hv.id)) }, tijd);
        // 678 (23 nov): GRIJS alleen als de telefoon zelf niet te horen is. Antwoordt hij NU langs een andere weg (een verse hartslag, ARTEMIS, of zijn
        // JARVIS op een ander adres dan de motor) maar is er geen verse meting van zijn motor, dan staat de reden erbij ("Wacht: accu onder 50%") --
        // een grijze tegel met "Verbonden" erin sprak zichzelf tegen. Zegt het adres van de kaart zelf "geen antwoord" en is er geen andere weg, dan
        // blijft hij grijs (wens van 1.9.3).
        const vers2 = (v) => !!(v && tijd - v < 120000);
        const andereWeg = !!artemisZiet(t.id || (hv && hv.id)) || vers2(hv && (hv.ontvangen || hv.t)) || (t.jarvis && t.jarvis !== t.adres && vers2(SpookV.laatst[t.jarvis]));
        if (vb.kleur !== 'rood' && (s.bereikbaar !== false || andereWeg)) tegel.classList.remove('oud');
        // 678 (23 nov): DE STAND bovenaan de kaart (werkt / start op / accu laag / weg / rust), uit dezelfde invoer als de kopregel
        if (window.Rekoverzicht) { const sb = standBlok(rekInvoer(t, tijd)); kopRij.after(sb.el); tegel.dataset.stand = sb.stand; if (sb.stand !== 'weg') tegel.classList.remove('oud'); }
        const vr = el('div', `tVerbinding v-${vb.kleur}`, vb.zin);
        vr.dataset.kleur = vb.kleur;
        tegel.appendChild(vr);
        // 552: de echte reden als een telefoon wegvalt (of dreigt weg te vallen), uit zijn eigen hartslag
        const weg = K.wegRedenen(hv, tijd, { nieuwste: K.JARVIS_NIEUWSTE }).filter((r) => r.code !== 'oud' || !K.bijwerkRegel(hv, K.JARVIS_NIEUWSTE));   // 556: niet twee keer over de versie
        if (weg.length) { const w = el('div', 'tWeg'); for (const r of weg.slice(0, 3)) { const p = el('div', '', r.zin); p.dataset.code = r.code; w.appendChild(p); } tegel.appendChild(w); }
        // 554: bijwerken, uit de hartslag: wat de telefoon zegt, en een knop "Werk nu bij" (vanaf JARVIS 1.9.69)
        const bw = K.bijwerkRegel(hv, K.JARVIS_NIEUWSTE);
        if (bw) {
          const v = el('div', 'tBijwerkStap', bw.zin); v.dataset.code = bw.code; tegel.appendChild(v);
          if (bw.knop && hv.id) { const b = el('button', '', 'Werk nu bij'); b.dataset.bijwerkNu = hv.id; tegel.appendChild(b); }
        }
        // 567: zelfherstel -- wat JARVIS vanzelf goedzette (rol/dagelijks). Zo ziet de eigenaar dat het rechtgetrokken is
        // zonder zelf in instellingen te hoeven zoeken.
        const hr = K.herstelRegel(hv);
        if (hr) { const v = el('div', 'tHerstel', hr); tegel.appendChild(v); }
        // 678/302: Hey Jarvis -- luistert hij, het eerste woord, de wachtrij voor Claude; en de knop aan/uit (een mens beslist)
        const hj = K.heyRegel(hv);
        if (hj) {
          const v = el('div', 'tHey', hj.zin); tegel.appendChild(v);
          if (hj.knop && hv.id) { const b = el('button', '', hj.knop === 'aan' ? 'Hey Jarvis aan' : 'Hey Jarvis uit'); b.dataset.heyZet = `${hj.knop}:${hv.id}`; tegel.appendChild(b); }
        }
        // 570: WAAR de telefoon staat (plek herkend aan SSID/net), uit de hartslag
        const lr = K.locatieRegel(hv);
        if (lr) { const v = el('div', 'tLocatie', lr); tegel.appendChild(v); }
        // 572: het dagbudget van het gastnetwerk (± MB vandaag, dagplafond), uit de hartslag
        const gr = K.gastbudgetRegel(hv);
        if (gr) { const v = el('div', 'tGastbudget', gr); tegel.appendChild(v); }
      }
      if (window.Hartslag) {
        // 500: wat de telefoon ZELF via de brievenbus meldde (ook als het wifi hem niet bij Veronica brengt): laatst gezien,
        // versie, adres, en waarom hij niet antwoordt; plus motor, model, tempo en warmte.
        const h = (t.id && HB.per[t.id]) || hartslagVoorAdres(t.adres);
        const echt = h && h.t ? h : null;
        // 508: JARVIS die vers antwoordt op /jarvis/status IS over het wifi bereikbaar, ook als zijn model (nog) zwijgt
        const wifiJ = jarvisVers(meet(t.adres).status, tijd);
        const bb = ((meet(t.adres).status || {}).brievenbus || {}).waarde || null;
        // 678 (20 nov, "28 uur weg en 3 seconden geleden tegelijk"): antwoordt de telefoon NU rechtstreeks over het wifi, dan is een oude hartslag
        // geen "al lang niets gehoord". Dan staat er wat waar is: hij antwoordt, alleen zijn hartslag via de brievenbus is oud.
        const antwNu = s.bereikbaar === true || wifiJ;
        const hartOud = !!(echt && tijd - echt.t > 3 * window.Hartslag.VERS_MS);
        tegel.appendChild(el('div', 'tHartslag', antwNu && hartOud
          ? `Antwoordt nu rechtstreeks over het wifi${echt.versie ? ` · JARVIS ${echt.versie}` : ''}. Alleen zijn hartslag via de brievenbus is oud (${window.Hartslag.minutenZin(tijd - echt.t)}); dat is geen storing zolang hij zo antwoordt.`
          : window.Hartslag.diagnose(echt, { antwoordt: antwNu ? true : (s.bereikbaar === false ? false : null), uitleg: K.brievenbusUitleg(bb, NtfyGeefV.mijn) }, tijd)));
        if (echt) tegel.appendChild(el('div', 'tMotorRegel', window.Hartslag.motorZin(echt)));
        if (echt && window.Hartslag.lijnZin && window.Hartslag.lijnZin(echt)) tegel.appendChild(el('div', 'tLijnen', window.Hartslag.lijnZin(echt)));   // 520
        // 501: de motor-instellingen die nu gelden, in gewone taal, en een knop om ze voor deze telefoon aan te passen
        if (echt && echt.instel && window.MotorInstel) {
          const i = echt.instel;
          tegel.appendChild(el('div', 'tInstel', window.MotorInstel.zin(i, i.geladen ? { draden: i.dradenToegepast, temperatuur: i.temperatuurToegepast } : {})));
        }
        if (echt && echt.id && !echt.dagelijks) { const b = el('button', '', 'Motor instellen'); b.dataset.instelId = echt.id; b.dataset.instelAdres = t.adres; tegel.appendChild(b); }
      }
      tegel.appendChild(el('div', 'tRol', K.rolZin(t, m.status, tijd)));
      // 452: welke JARVIS draait er, en loopt hij achter? Alleen als de telefoon zijn versie vers meldde.
      const vz = m.status && m.status.versie && tijd - m.status.versie.t <= K.MAX_LEEFTIJD_MS
        ? K.versieZin(m.status.versie.waarde, K.nieuwsteVersie(S.telefoons.map((x) => ((meet(x.adres).status || {}).versie || {}).waarde)), m.status.rol && m.status.rol.waarde) : null;
      if (vz) tegel.appendChild(el('div', `tVersie${vz.achter ? ' achter' : ''}`, vz.tekst));
      {
        // 515: de telefoon zegt ZELF waarom hij (nog) niet bijwerkt (bijvoorbeeld: Android wacht op een tik op Installeren).
        const stap = m.status && m.status.bijwerkStap && tijd - m.status.bijwerkStap.t <= K.MAX_LEEFTIJD_MS ? m.status.bijwerkStap.waarde : null;
        if (stap && vz && vz.achter) tegel.appendChild(el('div', 'tBron', `De telefoon zegt: ${stap}`));
        // 515: beheerder die als dagelijkse telefoon rust: een knop om hem te laten meerekenen (een tik, nooit vanzelf).
        if (K.rekWerkerKnop(m.status, tijd)) {
          const b = el('button', '', 'Laat meerekenen (maak werker)');
          b.dataset.rekWerker = t.adres;
          const rust = m.status && m.status.dagelijks && tijd - m.status.dagelijks.t <= K.MAX_LEEFTIJD_MS && m.status.dagelijks.waarde === 'rust';
          tegel.appendChild(el('div', 'tBron', rust
            ? 'Deze telefoon is beheerder en rust daarom (dagelijkse telefoon): geen motor, geen werk. Is dit een rektelefoon, tik dan hieronder.'
            : 'Deze telefoon meldt zich als beheerder en rekent daardoor niet mee. Is dit een rektelefoon, maak hem dan werker (gaat via de brievenbus, ook bij een oudere JARVIS).'));
          tegel.appendChild(b);
        }
      }
      {
        // 487: zit hij vast op een oude versie (verlopen postbus-adres)? Dan een tik (nieuwe JARVIS) of een QR (oude JARVIS).
        const fout = m.status && m.status.bijwerkFout && tijd - m.status.bijwerkFout.t <= K.MAX_LEEFTIJD_MS ? m.status.bijwerkFout.waarde : null;
        const h = vz && vz.achter ? K.bijwerkHulp(m.status.versie.waarde, K.nieuwsteVersie(S.telefoons.map((x) => ((meet(x.adres).status || {}).versie || {}).waarde)), fout) : null;
        if (h) {
          const vak = el('div', 'tBijwerk');
          vak.appendChild(el('div', '', h.zin));
          if (!K.adresVers(S.postbusVers, tijd)) {
            // 488: geen of een VERLOPEN adres bij de baas. Geen dode QR tonen: een verse code plakken (uit de mail).
            vak.appendChild(el('div', 'tBron', S.postbusVers
              ? 'Ook het adres van de baas is verlopen. Plak hier de verse code uit de mail (begint met LRWERK1).'
              : 'Veronica heeft nog geen geldig adres. Plak hier de verse code uit de mail (begint met LRWERK1).'));
            const veld = el('textarea', 'tPlak'); veld.rows = 2; veld.placeholder = 'LRWERK1 …'; veld.dataset.versPlak = '1'; vak.appendChild(veld);
            const b = el('button', '', 'Gebruik deze code'); b.dataset.versPlakKnop = t.adres; vak.appendChild(b);
          }
          else if (h.tik) { const b = el('button', '', 'Geef een vers adres'); b.dataset.versAdres = t.adres; vak.appendChild(b); }
          else { const b = el('button', '', 'Toon de QR'); b.dataset.versQr = t.adres; vak.appendChild(b); }
          tegel.appendChild(vak);
        }
      }
      {
        // 492: DE ZELFTEST van de telefoon: een regel met de samenvatting, de punten eronder, en een knop om hem nu te laten kijken.
        const zt = m.status && m.status.zelftest && m.status.zelftest.waarde;
        const vak = el('div', 'tZelftest');
        const sv = zt ? Zelftest.samenvatting(zt) : null;
        const uur = zt ? new Date(zt.t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) : '';
        vak.appendChild(el('div', 'tZelftestKop', sv ? `Zelftest (${uur}): ${sv}` : 'Zelftest: nog geen uitslag van deze telefoon.'));
        if (zt) {
          const lijst = el('details', 'tZelftestLijst');
          if (Zelftest.regels(zt).some((r) => r.uitslag === 'nee')) lijst.open = true;
          lijst.appendChild(el('summary', '', 'Alle punten'));
          for (const r of Zelftest.regels(zt)) lijst.appendChild(el('div', `zt-${r.uitslag}`, `${r.uitslag === 'ok' ? '✓' : r.uitslag === 'nee' ? '✗' : '·'} ${r.titel}: ${r.zin}`));
          vak.appendChild(lijst);
        }
        if (t.jarvis && S.code) { const b = el('button', '', 'Zelftest nu'); b.dataset.zelftest = t.adres; vak.appendChild(b); }
        tegel.appendChild(vak);
      }
      {
        // 496: de zandbak (veilig browsen). Alleen een werker; de beheerder nooit.
        const st = m.status || {};
        const isWerker = !t.kern && st.rol && tijd - st.rol.t <= K.MAX_LEEFTIJD_MS && st.rol.waarde === 'werker' && !(st.dagelijks && st.dagelijks.waarde);
        if (zandbakNu(t)) {
          const vak = el('div', 'tZandbak', '🧪 Zandbak voor veilig browsen. Doet niet mee, kent geen sleutel van het systeem. ');
          const b = el('button', '', 'Zandbak klaar'); b.dataset.zandbak = t.adres; b.dataset.zandbakDoe = 'klaar'; vak.appendChild(b);
          tegel.appendChild(vak);
        } else if (isWerker && t.jarvis && S.code) {
          const vak = el('div', 'tZandbak');
          const b = el('button', '', 'Maak zandbak'); b.dataset.zandbak = t.adres; b.dataset.zandbakDoe = 'maak'; vak.appendChild(b);
          tegel.appendChild(vak);
        }
      }
      // 481: geheugen en Android-versie (alleen als de telefoon ze vers meldde).
      { const cp = m.status && m.status.capaciteit && tijd - m.status.capaciteit.t <= K.MAX_LEEFTIJD_MS ? K.toestelZin(m.status.capaciteit.waarde) : null; if (cp) tegel.appendChild(el('div', 'tToestel', cp)); }
      {
        const ps = poolStaat(t);
        const klasseNaam = { zwaar: 'ZWAAR', midden: 'MIDDEN', licht: 'LICHT', 'te-oud': 'TE OUD VOOR MODEL' }[ps.klasse];
        const snel = ps.tps ? `±${String(Math.round(ps.tps * 10) / 10).replace('.', ',')} tokens/s` : 'snelheid nog niet gemeten';
        const model = ps.klasse === 'te-oud' ? ps.klasseReden : `${ps.model || 'nog geen model'}${ps.aanbevolenModel && ps.model && !ps.model.toUpperCase().includes(ps.aanbevolenModel) ? ` (aanbevolen: ${ps.aanbevolenModel})` : ''}`;
        tegel.appendChild(el('div', `tKlasse k-${ps.klasse}`, `${klasseNaam} · ${model} · ${snel} · ${ps.bezig ? 'bezig' : 'vrij'}`));
      }
      {
        // 456b: dubbele Gemma-apps of modelkopieen op deze telefoon (de zin komt van JARVIS en wordt alleen als TEKST getoond).
        const gm = m.status && m.status.gemma && tijd - m.status.gemma.t <= K.MAX_LEEFTIJD_MS ? m.status.gemma.waarde : null;
        if (gm && gm.melding) tegel.appendChild(el('div', 'tGemma', gm.melding));
      }
      {
        // 460b: de eigen motor van JARVIS (fase, voortgang, tokens/s). De zin maakt Veronica zelf uit een vaste fase en getallen.
        const mo = m.status && m.status.motor && tijd - m.status.motor.t <= K.MAX_LEEFTIJD_MS ? m.status.motor.waarde : null;
        const mz = K.motorZin(mo);
        if (mz) tegel.appendChild(el('div', 'tGemma', mz));
        // 468: klaar voor de eigen motor? Alleen zolang hij niet al draait; de zin zegt wat er nog moet gebeuren.
        if (!mo || !mo.klaar) {
          const ps = poolStaat(t);
          const capM = m.status && m.status.capaciteit && tijd - m.status.capaciteit.t <= K.MAX_LEEFTIJD_MS ? m.status.capaciteit.waarde : null;
          // Pas als de telefoon zijn getallen gemeld heeft: anders springt de tegel van hoogte zodra ze binnenkomen (scrolregel 1.9.4).
          if (capM) {
            const mk = K.motorKlaarZin(capM, { laadt: ps.laadt, modelGeladen: ps.modelGeladen });
            tegel.appendChild(el('div', `tMotorKlaar${mk.klaar ? ' klaar' : mk.kan ? '' : ' kanNiet'}`, mk.tekst));
          }
        }
      }
      {
        // 457: de AI-kern (alleen getallen; de zin maakt Veronica zelf).
        const ak = m.status && m.status.aikern && tijd - m.status.aikern.t <= K.MAX_LEEFTIJD_MS ? m.status.aikern.waarde : null;
        const zin = K.kernZin(ak);
        if (zin) tegel.appendChild(el('div', 'tGemma', zin));
      }
      tegel.appendChild(meterRij(t, m, s, tijd));
      // 458: weet JARVIS op die telefoon wat er met OlliteRT is, dan zegt Veronica dat, in plaats van "geen antwoord".
      const olGm = m.status && m.status.gemma && tijd - m.status.gemma.t <= K.MAX_LEEFTIJD_MS ? m.status.gemma.waarde : null;
      // 557: een telefoon op de eigen motor (8081) krijgt nooit een zin over OlliteRT.
      const opMotor = t.motor === true || /:8081$/.test(String(t.adres || '')) || !!(m.status && m.status.motor && m.status.motor.waarde && m.status.motor.waarde.klaar)
        || !!(((t.id && HB.per[t.id]) || {}).motor && (HB.per[t.id].motor.klaar || HB.per[t.id].motor.aan));
      const olZin = !opMotor && olGm && olGm.ollite && !['klaar', 'onbekend', 'niet-nodig'].includes(olGm.ollite.toestand) ? olGm.ollite.zin : null;
      const jarvisOnbekendeReden = !s.bereikbaar && !olZin && jarvisVers(m.status, tijd) ? (opMotor ? 'JARVIS antwoordt rechtstreeks over het wifi; de eigen motor (poort 8081) nog niet.' : `JARVIS antwoordt wel, maar OlliteRT niet. ${oudeJarvisZin(m.status)}`) : null;
      const hsT = (() => { const h = (t.id && HB.per[t.id]) || hartslagVoorAdres(t.adres); return h && h.t ? h.t : 0; })();
      const jarvisWifi = jarvisVers(m.status, tijd);   // 508: JARVIS antwoordt over het wifi; alleen het model (nog) niet
      const omH = ontmoetLevend(t);   // 514: levend in de postbus (gezien via een telefoon die wel antwoordt)
      const nietHier = !s.bereikbaar && jarvisWifi ? 'JARVIS antwoordt over het wifi; het model nog niet'
        : !s.bereikbaar && omH ? `geen directe wifi-verbinding · via de postbus · laatst gezien ${window.Hartslag ? window.Hartslag.minutenZin(tijd - omH.t) : ''}`
          : !s.bereikbaar && hsT ? `geen directe wifi-verbinding · laatst gezien ${window.Hartslag ? window.Hartslag.minutenZin(tijd - hsT) : ''} via de brievenbus` : null;   // 502/503
      const bereik = s.vervangen ? 'vervangen: krijgt geen werk' : s.bereikbaar && !oud ? 'bereikbaar · rechtstreeks' : (!s.bereikbaar && olZin ? olZin : (jarvisOnbekendeReden || nietHier || `${s.bereikbaar ? '' : 'geen antwoord · '}${oud}`));
      const installeerKans = !opMotor && !s.bereikbaar && (!olGm || !olGm.ollite || olGm.ollite.toestand === 'niet-geinstalleerd' || olGm.ollite.toestand === 'onbekend');
      tegel.appendChild(el('div', `tBereik${s.bereikbaar && !oud ? '' : ' oud'}`, bereik));
      // De taak, en de tekst die NU binnenkomt (eigen werk, of wat de hoofdtelefoon meldt).
      const eigen = S.stromen.get(t.adres);
      const taak = eigen ? S.taken.find((x) => x.id === eigen.taakId) : null;
      const kernAct = S.kernActiviteit[t.naam];
      let taakZin = 'wacht';
      let live = '';
      let liveBron = '';
      if (taak && taak.claude) { taakZin = `Claude-klus (${taak.soort})`; }
      else if (taak) { taakZin = `Veronica: ${taak.tekst.slice(0, 60)}`; live = S.live[t.adres] || ''; liveBron = 'eigen stroom van deze telefoon'; }
      else if (kernAct) { taakZin = `hoofdtelefoon: ${kernAct.label}`; live = kernAct.tekst; liveBron = `stand.json van de hoofdtelefoon · ${K.leeftijdZin(tijd - kernAct.t)}`; }
      else if (m.health && m.health.bezig && m.health.bezig.waarde && tijd - m.health.bezig.t <= K.MAX_LEEFTIJD_MS) taakZin = 'rekent (voor iets buiten Veronica)';
      tegel.appendChild(el('div', 'tTaak', taakZin));
      const lv = el('pre', 'tLive', live.slice(-600));
      lv.hidden = !live;
      tegel.appendChild(lv);
      if (live) tegel.appendChild(el('div', 'tBron', liveBron));
      // 481 (stap C): het PLAN van de denker apart (ingeklapt), los van het antwoord. Alleen onder de telefoon die het maakte.
      if (S.denkerPlan && S.denkerPlan.telefoon === t.naam && tijd - S.denkerPlan.t <= 60 * 60 * 1000) {
        const pl = el('details', 'tPlan');
        pl.appendChild(el('summary', '', `Plan (${K.leeftijdZin(tijd - S.denkerPlan.t)})`));
        pl.appendChild(el('pre', 'tPlanTekst', S.denkerPlan.tekst));
        tegel.appendChild(pl);
      }
      // Alle getallen (met bron) staan eronder, ingeklapt: de meters zijn het hoofdbeeld.
      const meer = el('details', 'tMeer');
      meer.appendChild(el('summary', '', 'Alle getallen'));
      const dl = el('dl', 'tCijfers');
      for (const [label, haalM, opmaak] of RIJEN) {
        const v = K.vakje(haalM(m) || null, tijd, opmaak);
        const dd = el('dd', v.onbekend ? 'onbekend' : (v.oud ? 'oud' : ''));
        dd.appendChild(el('span', 'waarde', v.tekst));
        if (v.bron) dd.appendChild(el('span', 'bron', v.bron));
        dl.append(el('dt', '', label), dd);
      }
      meer.appendChild(dl);
      tegel.appendChild(meer);
      // Scherm meekijken (alleen telefoons met JARVIS, met hun eigen code). (#150) NOOIT de F8 / dagelijkse telefoon.
      const sch = S.scherm[t.adres] || {};
      const knoppen = el('div', 'tKnoppen');
      if (magScherm(t)) {
        const kb = el('button', 'klein-knop', sch.aan ? 'Scherm meekijken: aan' : 'Scherm meekijken: uit');
        kb.dataset.actie = 'scherm';
        knoppen.appendChild(kb);
      }
      if (s.vervangen) { const w = el('button', 'klein-knop', 'Weer erbij'); w.dataset.actie = 'weer'; knoppen.appendChild(w); }
      // 1.9.21 (451): van baas wisselen. Koppelen regelt het vanzelf (de eerste telefoon is de baas); dit is voor later.
      if (t.jarvis && !t.kern) { const b = el('button', 'klein-knop', 'Maak dit de baas'); b.dataset.actie = 'baas'; knoppen.appendChild(b); }
      {
        const gm = m.status && m.status.gemma && tijd - m.status.gemma.t <= K.MAX_LEEFTIJD_MS ? m.status.gemma.waarde : null;
        if (t.jarvis && gm && gm.kanOpruimen) { const b = el('button', 'klein-knop', 'Ruim op'); b.dataset.actie = 'ruim'; b.title = 'Wist alleen de dubbele kopie van het model in JARVIS zelf'; knoppen.appendChild(b); }
      }
      {
        const gm2 = m.status && m.status.gemma && tijd - m.status.gemma.t <= K.MAX_LEEFTIJD_MS ? m.status.gemma.waarde : null;
        if (t.jarvis && gm2 && gm2.ollite && gm2.ollite.kanStarten) { const b = el('button', 'klein-knop', 'Open OlliteRT'); b.dataset.actie = 'olliteStart'; b.title = 'JARVIS opent de OlliteRT-app op die telefoon. De server aanzetten doe je daar zelf, tenzij OlliteRT hem vanzelf start.'; knoppen.appendChild(b); }
        if (installeerKans && t.jarvis) { const ib = el('button', 'klein-knop', S.installQr[t.adres] ? 'OlliteRT installeren: verberg' : 'OlliteRT installeren'); ib.dataset.actie = 'installeer'; ib.title = 'Laat een QR zien naar de officiële pagina van OlliteRT. Jij downloadt zelf; Veronica en JARVIS downloaden niets.'; knoppen.appendChild(ib); }
        {
          const mo = m.status && m.status.motor && tijd - m.status.motor.t <= K.MAX_LEEFTIJD_MS ? m.status.motor.waarde : null;
          if (t.jarvis && mo && mo.fase !== 'te-oud') {
            const mb = el('button', 'klein-knop', mo.aan ? 'Eigen motor: uit' : 'Eigen motor: aan');
            mb.dataset.actie = 'motor'; mb.dataset.aan = mo.aan ? '0' : '1';
            mb.title = mo.aan ? 'Zet de eigen motor van JARVIS op die telefoon uit' : 'JARVIS op die telefoon haalt het model binnen (alleen op wifi en aan de lader, ca. 2,6 GB) en rekent dan zelf';
            knoppen.appendChild(mb);
          }
        }
        const tb = el('button', 'klein-knop', 'Test deze telefoon'); tb.dataset.actie = 'test'; tb.title = 'Stuurt een korte vraag en laat het antwoord en de tijd zien'; knoppen.appendChild(tb);
        const nb = el('button', 'klein-knop', S.nulmeting[t.adres] && S.nulmeting[t.adres].loopt ? 'Nulmeting loopt...' : 'Nulmeting (20 min)'); nb.dataset.actie = 'nulmeting'; nb.title = 'Meet twintig minuten wat deze telefoon echt kan: snelheid, warmte en accu. Een keer per telefoon.'; knoppen.appendChild(nb);
      }
      tegel.appendChild(knoppen);
      if (S.testUitslag[t.adres]) tegel.appendChild(el('div', 'tBron', S.testUitslag[t.adres].zin));
      if (S.nulmeting[t.adres] && S.nulmeting[t.adres].zin) tegel.appendChild(el('div', 'tBron', S.nulmeting[t.adres].zin));
      if (S.installQr[t.adres] && window.qrcode) {
        // 460: een QR naar de OFFICIELE pagina van OlliteRT. Geen download, geen eigen kopie: jij scant, kiest de nieuwste versie en installeert zelf.
        const blok = el('div', 'tInstall');
        const vak = el('div', 'qr-vak');
        const q = window.qrcode(0, 'M'); q.addData(K.OLLITERT_PAGINA); q.make();
        vak.innerHTML = q.createSvgTag(5, 12);   // alleen uit de QR-bibliotheek: vierkantjes, geen tekst van buiten
        const svg = vak.querySelector('svg');
        if (svg) { svg.classList.add('qr-plaatje'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'QR-code naar de officiële pagina van OlliteRT'); }
        blok.appendChild(vak);
        blok.appendChild(el('div', 'tBron', `Scan met ${t.naam}. Dit is de officiële pagina van OlliteRT (gratis, Apache 2.0): ${K.OLLITERT_PAGINA}. Download daar het nieuwste .apk-bestand, installeer het, open OlliteRT, download een Gemma-model en tik Start Server. Zet in OlliteRT ook Start on Boot aan en de batterij op Onbeperkt.`));
        tegel.appendChild(blok);
      }
      if (sch.aan) {
        const img = el('img', 'tScherm');
        img.alt = `Scherm van ${t.naam}`;
        if (sch.url) img.src = sch.url;
        tegel.appendChild(img);
        tegel.appendChild(el('div', 'tBron', sch.zin || ''));
      } else if (sch.zin) tegel.appendChild(el('div', 'tBron', sch.zin));   // 678 (20 nov): waarom meekijken niet aanging (bv. een andere rij-code) staat op de kaart zelf
      vereenvoudigTegel(tegel, t, tijd);   // 556
      // 678 (20 nov): elke knop op een telefoonkaart heeft een NAAM voor een schermlezer: wat hij doet EN bij welke telefoon (er staan vier
      // dezelfde knoppen onder elkaar). De zichtbare tekst blijft zoals hij is.
      for (const b of tegel.querySelectorAll('button')) { if (!b.getAttribute('aria-label')) { const wat = (b.textContent || '').trim() || (b.title || '').trim() || 'Knop'; b.setAttribute('aria-label', `${wat}: ${t.naam}`); } }
      return tegel;
    })));
    // De stekkers: aan/uit, watt en kWh, elk met bron en leeftijd, en (1.9.15) de handknop.
    ruimHandOp();
    metScroll(() => morphKinderen($('stekkerTegels'), S.stekkers.map((k) => {
      const m = S.stekkerMeting[k.ip] || {};
      const tegel = el('section', 'tegel stekker');
      tegel.dataset.ip = k.ip;
      tegel.appendChild(el('h2', '', `${k.naam} · ${k.rol === 'laden' ? 'lader' : k.rol === 'meter' ? 'meter' : 'ventilator'}`));
      const dl = el('dl', 'tCijfers');
      for (const [label, x, opmaak] of [['Aan', m.aan, (v) => (v ? 'aan' : 'uit')], ['Vermogen', m.watt, (v) => `${Math.round(v)} W`],
        ['Spanning', m.spanning, (v) => `${Math.round(v)} V`], ['Totaal', m.kwh, (v) => `${String(Math.round(v * 100) / 100).replace('.', ',')} kWh`], ['Vandaag', m.vandaag, (v) => `${String(Math.round(v * 100) / 100).replace('.', ',')} kWh`]]) {
        const v = K.vakje(x || null, tijd, opmaak);
        const dd = el('dd', v.onbekend ? 'onbekend' : (v.oud ? 'oud' : ''));
        dd.appendChild(el('span', 'waarde', v.tekst));
        if (v.bron) dd.appendChild(el('span', 'bron', v.bron));
        dl.append(el('dt', '', label), dd);
      }
      tegel.appendChild(dl);
      if (m.meet === false) tegel.appendChild(el('div', 'tBron', 'Deze stekker meet niet (geen energie in Tasmota Status 8).'));
      // 463b: de rol zetten (lader, meter of ventilator). De baas doet het; een meter schakelt nooit.
      const rolRij = el('div', 'tKnoppen vRol');
      for (const [rol, tekst] of [['laden', 'Lader'], ['meter', 'Meter'], ['ventilator', 'Ventilator']]) {
        const b = el('button', `vRol-${rol}`, tekst);
        b.dataset.rolNaam = K.stekkerSleutels(k)[0]; b.dataset.nieuweRol = rol;
        b.setAttribute('aria-pressed', String(k.rol === rol));
        rolRij.appendChild(b);
      }
      tegel.appendChild(rolRij);
      if (k.rol === 'meter') { tegel.appendChild(el('div', 'tBron', 'Meter: alleen lezen. Deze stekker schakelt nooit.')); return tegel; }
      // 1.9.15: DE HANDKNOP. Automatisch, Aan of Uit; met de hand gaat altijd voor. Veronica stuurt het verzoek naar
      // de baas (/jarvis/roep, met de code); de baas schakelt. De stand hier is wat de baas zegt.
      const handPer = (S.zonStroom && S.zonStroom.handPer) || {};
      const sleutel = K.stekkerSleutel(k, handPer);
      const hand = HandV.gekozen[sleutel] || handPer[sleutel] || null;
      const rij = el('div', 'tKnoppen vHand');
      for (const [stand, tekst] of [['auto', 'Automatisch'], ['aan', 'Aan'], ['uit', 'Uit']]) {
        const b = el('button', `vHand-${stand}`, tekst);
        b.dataset.hand = stand;
        b.dataset.stekker = sleutel;
        b.setAttribute('aria-pressed', String(hand === stand));
        rij.appendChild(b);
      }
      tegel.appendChild(rij);
      tegel.appendChild(el('div', 'tBron', hand === null ? 'Handknop: onbekend (de baas meldt het nog niet).'
        : hand === 'auto' ? (k.rol === 'laden' ? "Automatisch: in de zonuren aan, daarbuiten uit; zakt een telefoon onder de reserve, dan toch aan." : 'Automatisch: aan vanaf 35 °C, uit als alles 33 °C of koeler is.')
          : `Met de hand ${hand}: dat gaat voor, tot je Automatisch kiest.${HandV.gekozen[sleutel] ? ' (doorgegeven)' : ''}`));
      // 533: twee stekkers met dezelfde naam: een JARVIS van voor 1.9.64 schakelt dan de EERSTE met die naam. Eerlijk zeggen, met de uitweg.
      if (K.dubbeleStekkerNamen(S.stekkers).includes(k.naam)) tegel.appendChild(el('div', 'tBron', `Twee stekkers heten "${k.naam}". De handknop kan dan de verkeerde raken. Geef ze in Tasmota elk een eigen naam (Configuration, Other, Friendly Name); vanaf de volgende JARVIS hoeft dat niet meer.`));
      return tegel;
    })));
    $('stekkerKop').hidden = !S.stekkers.length;
    tekenStekkerNieuw();
    tekenSamen(tijd);
    tekenZonStroom(tijd);
    tekenVerbruik(tijd);
    tekenWachtrij();
    tekenTakenverdeling(false);
    if (!$('scherm-wachtrij').hidden) tekenZoekwand('gewoon');   // 555: de zoekwand ververst met de rest (alleen als je hem ziet)
    if (!$('scherm-prive').hidden) tekenZoekwand('prive');
  }

  // 452b: NIEUWE STEKKERS. JARVIS (de baas) zoekt zelf Tasmota-stekkers op het wifi; hier staat wat hij vond, met twee
  // knoppen. Veronica zoekt NIET zelf (een webpagina kan geen mDNS en mag het lokale netwerk niet afzoeken).
  function tekenStekkerNieuw() {
    const heeft = (rol) => S.stekkers.some((k) => k.rol === rol);
    const mist = [heeft('ventilator') ? null : 'de ventilator', heeft('laden') ? null : 'de lader'].filter(Boolean);
    const kaarten = S.stekkersGevonden.map((g) => {
      const t = el('section', 'tegel stekker nieuw');
      t.dataset.sleutel = g.mac;
      t.append(el('h2', '', `🔌 Nieuwe stekker: ${g.naam}`), el('div', 'tRol', `Gevonden op het wifi (…${g.ip.split('.').pop()}). Wat doet hij?`));
      const rij = el('div', 'tKnoppen');
      for (const [rol, tekst] of [['ventilator', 'Dit is de ventilator'], ['laden', 'Dit is de lader'], ['meter', 'Dit is de meter']]) {
        const b = el('button', 'klein-knop', tekst);
        b.dataset.mac = g.mac; b.dataset.stekkerRol = rol;
        rij.appendChild(b);
      }
      t.appendChild(rij);
      return t;
    });
    const hint = (!kaarten.length && S.code && mist.length)
      ? [(() => { const p = el('p', 'eerlijk', `Nog geen stekker voor ${mist.join(' en ')}. Zet een Tasmota-stekker in het stopcontact en op je wifi (2,4 GHz): JARVIS zoekt hem zelf, en hij verschijnt dan hier met twee knoppen.`); p.dataset.sleutel = 'hint'; return p; })()] : [];
    morphKinderen($('stekkerNieuw'), kaarten.concat(hint));
    // 463b: het beheer-blokje (zoek nu, adres toevoegen, wat er gescand is) staat er zodra Veronica gekoppeld is.
    $('stekkerBeheer').hidden = !S.code;
    $('stekkerScanZin').textContent = K.scanZin(S.stekkerScan);
  }

  // 483: de schakelaar en de balk. De balk staat bovenaan op ELK scherm zolang Vol lokaal aan staat.
  function zetVolLokaal(aan) {
    VolL.aan = !!aan;
    try { localStorage.setItem(VOL_SLEUTEL, VolL.aan ? '1' : '0'); } catch (e) { /* alleen voor nu */ }
    logRegel(VolL.aan ? 'Vol lokaal AAN: niets gaat naar buiten, alleen je eigen telefoons.' : 'Vol lokaal UIT: meldingen, zoeken en de postbus mogen weer.');
    tekenVolLokaal();
  }
  function tekenVolLokaal() {
    const balk = $('volLokaalBalk');
    if (balk) balk.hidden = !VolL.aan;
    const knop = $('volLokaalKnop');
    if (knop) { knop.textContent = `Vol lokaal: ${VolL.aan ? 'AAN' : 'UIT'}`; knop.setAttribute('aria-pressed', String(VolL.aan)); }
    const zin = $('volLokaalZin');
    if (zin) zin.textContent = VolL.aan
      ? 'AAN. Veronica praat alleen met je eigen telefoons (hun eigen motor). Geen meldingen via internet, geen zoeken, geen Claude, geen postbus, geen Google.'
      : 'UIT. Meldingen (ntfy), zoeken via de telefoons, het Claude-bureau en de postbus mogen naar buiten.';
  }
  document.addEventListener('click', (e) => { if (e.target && e.target.id === 'volLokaalKnop') zetVolLokaal(!VolL.aan); });

  // 487: EEN VERS POSTBUS-ADRES voor een telefoon die vastzit. Alleen in het geheugen van deze pagina (nooit in de opslag of een
  // logboek). Nieuwe JARVIS: een roep 'postbus' met de code (een tik). Oude JARVIS: de QR "LRWERK1 <adres>", een keer scannen.
  function neemPostbusVers(a) {
    const x = K.leesPostbusAdres(a);
    if (x && K.adresGetekend(x) > K.adresGetekend(S.postbusVers || '')) { S.postbusVers = x; try { if (VastV.apk || VastV.klok) tekenVast(); } catch (e) { /* nog niet geladen */ } }
  }
  async function geefVersAdres(adres) {
    const t = S.telefoons.find((x) => x.adres === adres);
    if (!t || !t.jarvis || !S.code || !K.adresVers(S.postbusVers)) return false;
    let ok = false;
    try { ok = (await haal(`${t.jarvis}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'postbus', van: 'veronica', adres: S.postbusVers }) }, 3000)).ok; } catch (e) { ok = false; }
    logRegel(ok ? `${t.naam}: vers postbus-adres gegeven. Hij kijkt nu zelf of er een nieuwe versie is.` : `${t.naam} antwoordt niet. Probeer het zo nog eens.`);
    return ok;
  }
  // 488: een geplakte verse code (uit de mail). Alleen in het geheugen, net als het adres van de baas.
  function plakVersCode(veld) {
    const a = K.leesPlakCode(veld && veld.value);
    if (!a || !K.adresVers(a)) { logRegel(a ? 'Deze code is ook al verlopen. Vraag een nieuwe.' : 'Dat is geen koppelcode. Hij begint met LRWERK1.'); return false; }
    neemPostbusVers(a);
    if (veld) veld.value = '';
    logRegel('Verse code ontvangen. Tik nu bij de telefoon op de knop.');
    try { tekenLive(); } catch (e) { /* de volgende ronde tekent */ }
    return true;
  }
  function toonVersQr(adres) {
    const t = S.telefoons.find((x) => x.adres === adres);
    if (!K.adresVers(S.postbusVers)) return false;
    const tekst = K.postbusQrTekst(S.postbusVers);
    const vak = $('versQrPaneel');
    if (!t || !tekst || !vak || typeof window.qrcode !== 'function') return false;
    const q = window.qrcode(0, 'M'); q.addData(tekst); q.make();
    $('versQrBeeld').src = q.createDataURL(6, 16);
    $('versQrNaam').textContent = t.naam;
    vak.hidden = false;
    return true;
  }
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('button[data-vers-adres],button[data-vers-qr]') : null;
    const pk = e.target && e.target.closest ? e.target.closest('button[data-vers-plak-knop]') : null;
    if (pk) plakVersCode(pk.parentNode.querySelector('textarea[data-vers-plak]'));
    if (b && b.dataset.versAdres) geefVersAdres(b.dataset.versAdres).catch(() => {});
    else if (b && b.dataset.versQr) toonVersQr(b.dataset.versQr);
    if (e.target && e.target.id === 'versQrSluit') { $('versQrPaneel').hidden = true; $('versQrBeeld').removeAttribute('src'); }
  });

  // ---- 504: TELEFOON ZIT VAST (gastnetwerk, oude JARVIS met een verlopen postbus-adres). De mail "JARVIS weer bijwerken" plakken:
  // de downloadlink van jarvis.apk en de koppelcode komen als QR op Koppelen, met tot wanneer ze gelden. ALLEEN in het geheugen
  // (Veronica is openbaar; een ondertekend adres hoort nergens bewaard). Veronica kan zelf GEEN nieuwe link maken: de sleutel
  // daarvoor staat alleen op de server. Wel neemt ze een nieuwer adres van de baas vanzelf over (neemPostbusVers), en stuurt ze de
  // code via de brievenbus naar elke telefoon die zich meldt, een keer per telefoon per adres.
  const VastV = { apk: null, gestuurd: {}, klok: null };
  function qrPlaatje(img, tekst) {
    if (!img || !tekst || typeof window.qrcode !== 'function') return false;
    try { const q = window.qrcode(0, 'L'); q.addData(tekst); q.make(); img.src = q.createDataURL(5, 16); return true; } catch (e) { return false; }
  }
  function tekenVast() {
    const t = nu();
    const apkGoed = VastV.apk && K.nogGeldig(VastV.apk, t);
    if (VastV.apk && !apkGoed) VastV.apk = null;
    const code = K.adresVers(S.postbusVers, t) && K.nogGeldig(S.postbusVers, t) ? S.postbusVers : null;
    const ab = $('vastApkBlok'), cb = $('vastCodeBlok');
    if (ab) {
      ab.hidden = !(apkGoed && qrPlaatje($('vastApkQr'), VastV.apk));
      if (ab.hidden) { if ($('vastApkQr')) $('vastApkQr').removeAttribute('src'); }
      else $('vastApkTijd').textContent = `Deze downloadlink werkt tot ${K.totZin(K.geldigTot(VastV.apk))}. Hij haalt altijd de nieuwste JARVIS.`;
    }
    if (cb) {
      cb.hidden = !(code && qrPlaatje($('vastCodeQr'), K.postbusQrTekst(code)));
      if (cb.hidden) { if ($('vastCodeQr')) $('vastCodeQr').removeAttribute('src'); }
      else $('vastCodeTijd').textContent = `Deze koppelcode werkt tot ${K.totZin(K.geldigTot(code))}.`;
    }
    const st = $('vastStand');
    if (st && (VastV.apk || code)) st.textContent = 'Klaar. Scan per telefoon de eerste QR met de camera.';
    else if (st && st.dataset.geweest) st.textContent = 'De link uit de mail is verlopen. Vraag een nieuwe mail.';
    return !!(apkGoed || code);
  }
  function plakMail(tekst) {
    const m = K.leesMail(tekst);
    const t = nu();
    const st = $('vastStand');
    if (m.code && K.adresVers(m.code, t)) neemPostbusVers(m.code);
    if (m.apk && K.nogGeldig(m.apk, t) && (!VastV.apk || K.adresGetekend(m.apk) > K.adresGetekend(VastV.apk))) VastV.apk = m.apk;
    if ($('mailPlak')) $('mailPlak').value = '';
    if (!m.apk && !m.code) { if (st) st.textContent = 'Ik vond geen downloadlink en geen koppelcode in deze tekst. Plak de hele mail.'; return false; }
    if (st) st.dataset.geweest = '1';
    const goed = tekenVast();
    if (!goed && st) st.textContent = 'De link en de code uit deze mail zijn al verlopen. Vraag een nieuwe mail.';
    if (goed) { Object.keys(HB.per).forEach((id) => geefPostbusViaBrievenbus(HB.per[id]).catch(() => {})); }
    if (!VastV.klok) VastV.klok = setInterval(tekenVast, 60000);
    try { if (goed) $('kaartVast').scrollIntoView({ block: 'start' }); } catch (e) { /* geen scherm */ }
    return goed;
  }
  // 508: GEEN HARTSLAG TERWIJL JARVIS WEL ANTWOORDT. Een telefoon die de beheerder niet ziet (gastnetwerk) maakt als waarnemend baas
  // een EIGEN brievenbus-onderwerp; een telefoon die voor de brievenbus gekoppeld werd kent er geen. Dan gaat zijn hartslag ergens heen
  // waar Veronica niet luistert. JARVIS 1.9.48 meldt een vingerafdruk; wijkt die af (of is er geen), dan geeft Veronica EEN keer per
  // half uur haar onderwerp, met de code, over het wifi (roep 'ntfy'). Het onderwerp zelf staat nooit open in /jarvis/status.
  // 515: REK VANZELF (kern.js rekBesluit). Staat standaard AAN (opdracht van de eigenaar, 20 oktober: "rekenkracht delen laten
  // werken"); de knop op Live zet hem uit. De rem per telefoon staat in deze browser (alleen tijden, geen sleutel), zodat een
  // herlaadbeurt de telefoons niet opnieuw bestookt.
  const RekV = { per: (() => { try { return JSON.parse(localStorage.getItem('veronica-rek-rem') || '{}') || {}; } catch (e) { return {}; } })() };
  const rekAan = () => { try { return localStorage.getItem('veronica-rek-vanzelf') !== 'uit'; } catch (e) { return true; } };
  async function rekVanzelf(t, st) {
    if (!rekAan() || !t || !t.jarvis || !S.code || !st || volLokaal()) return [];
    const tijd = nu();
    const sleutel = t.id || t.adres;
    const eerder = RekV.per[sleutel] || {};
    const nieuwste = K.nieuwsteVersie(S.telefoons.map((x) => { const v = (meet(x.adres).status || {}).versie; return v && v.waarde; }));
    const besluit = K.rekBesluit(st, tijd, eerder, nieuwste).filter((b) => !(b.wat === 'motor' && breinHoudtMotorUit(t.id)));   // 678: niet op de brein-telefoon
    const gedaan = [];
    for (const b of besluit) {
      eerder[b.wat] = tijd;   // ook als het misgaat: de rem geldt, anders elke meting opnieuw
      let ok = false; let code = 0;
      try { const r = await haal(`${t.jarvis}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify(b.roep) }, 3000); ok = r.ok; code = r.status; } catch (e) { ok = false; }
      if (ok) gedaan.push(b.wat);
      const waarom = code === 401 || code === 403 ? 'deze telefoon kent de code van de rij niet (een keer de QR van Veronica scannen op die telefoon lost dat op)' : 'geen antwoord';
      const versieZin = (st.versie || {}).waarde || '?';
      logRegel(b.wat === 'kijk'
        ? (ok ? `${t.naam} loopt achter (${versieZin}); ik vroeg hem nu te kijken of er een nieuwe versie is.` : `${t.naam} loopt achter, maar de vraag om te kijken kwam niet aan: ${waarom}.`)
        : b.wat === 'bijwerk'
        ? (ok ? `${t.naam} loopt achter (${versieZin}); ik vroeg hem zichzelf bij te werken (desnoods via de serverlink).` : `${t.naam} loopt achter, maar de vraag om bij te werken kwam niet aan: ${waarom}.`)
        : (ok ? `${t.naam} is werker en zijn eigen motor stond uit; ik zette hem aan. Het model komt vanzelf binnen (wifi en lader).` : `${t.naam}: motor aanzetten kwam niet aan: ${waarom}.`));
    }
    if (besluit.length) {
      RekV.per[sleutel] = eerder;
      try { localStorage.setItem('veronica-rek-rem', JSON.stringify(RekV.per)); } catch (e) { /* alleen voor nu */ }
    }
    return gedaan;
  }
  // 522: Rek vanzelf UIT EEN HARTSLAG, via de brievenbus (roepNaarId). Zelfde knop, zelfde rem (per toestel-id).
  async function rekVanzelfHart(h) {
    if (!rekAan() || !h || !h.id || !S.code || volLokaal()) return false;
    const tijd = nu();
    const eerder = RekV.per[h.id] || {};
    const besluit = K.rekBesluitHart(h, tijd, eerder).filter((b) => !(b.wat === 'motor' && breinHoudtMotorUit(h.id)));   // 673 / 678: niet op de brein-telefoon
    if (!besluit.length) return false;
    let iets = false;
    for (const b of besluit) {
      eerder[b.wat] = tijd;   // ook als het misgaat: de rem geldt, anders elke hartslag opnieuw
      RekV.per[h.id] = eerder;
      try { localStorage.setItem('veronica-rek-rem', JSON.stringify(RekV.per)); } catch (e) { /* alleen voor nu */ }
      const ok = await roepNaarId(h.id, b.roep);
      if (ok) iets = true;
      logRegel(b.wat === 'bijwerk'
        ? (ok ? `${h.naam || 'Een telefoon'} loopt achter (${h.versie || '?'}); ik vroeg hem via de brievenbus zichzelf bij te werken (desnoods via de serverlink).`
          : `${h.naam || 'Een telefoon'}: bijwerken kwam niet aan (de brievenbus was niet te bereiken). Ik probeer het later.`)
        : (ok ? `${h.naam || 'Een telefoon'} is werker en zijn eigen motor stond uit; ik zette hem aan via de brievenbus. Het model komt vanzelf binnen (wifi en lader).`
          : `${h.naam || 'Een telefoon'}: motor aanzetten kwam niet aan (de brievenbus was niet te bereiken). Ik probeer het later.`));
      if (!ok) { eerder[b.wat] = 0; try { localStorage.setItem('veronica-rek-rem', JSON.stringify(RekV.per)); } catch (e) { /* alleen voor nu */ } }
    }
    return iets;
  }
  // 601: de modeldownload mag op de F8-HOTSPOT (Vodafone, metered), nooit op het gastnet. JARVIS herkent de hotspot aan de
  // wifi-naam (§570) en laat daar de metered-blokkade vallen -- maar alleen met een VERSE toestemming van Veronica, en Veronica
  // geeft die aan EEN telefoon tegelijk (K.kiesHotspotDownloader). Zo loopt niet het hele gezin tegelijk de bundel leeg.
  const HotspotV = { laatst: 0 };
  async function hotspotDownloadTik() {
    if (!rekAan() || !S.code || volLokaal()) return false;
    if (nu() - HotspotV.laatst < 10 * 60 * 1000) return false;   // hoogstens eens per 10 min een (ver)nieuwing van de toestemming
    const id = K.kiesHotspotDownloader(Object.values(HB.per || {}), nu());
    if (!id) return false;
    HotspotV.laatst = nu();
    const h = HB.per[id];
    const ok = await roepNaarId(id, { soort: 'model-download', van: 'veronica' });
    logRegel(ok ? `${(h && h.naam) || 'Een telefoon'} mag het model nu via de F8-hotspot downloaden (Vodafone); één telefoon tegelijk.`
      : `${(h && h.naam) || 'Een telefoon'}: toestemming voor de hotspot-download kwam niet aan (de brievenbus was niet te bereiken). Ik probeer het later.`);
    return ok;
  }
  // 522: NOODSTOP OPHEFFEN. Een tik van een mens hier; de telefoon (die verder uit blijft) luistert alleen naar deze roep, met de
  // rij-code, via de brievenbus. Hij zet daarna zichzelf weer aan en meldt dat in zijn volgende hartslag.
  async function noodstopOpheffen(id) {
    const h = HB.per[id];
    if (!h || !S.code) return false;
    const ok = await roepNaarId(id, { soort: 'jarvis-aan', van: 'veronica' }, true);
    logRegel(ok ? `${h.naam || 'Een telefoon'}: noodstop opheffen staat in de brievenbus. Hij leest hem binnen enkele minuten en gaat dan weer aan.`
      : `${h.naam || 'Een telefoon'}: noodstop opheffen kwam niet aan (de brievenbus was niet te bereiken). Probeer het zo nog eens.`);
    return ok;
  }
  document.addEventListener('click', (e) => { const b = e.target; if (b && b.dataset && b.dataset.noodstopOp) noodstopOpheffen(b.dataset.noodstopOp); });
  // 522c: MAAK WERKER, uit de hartslag (ook op het gastnetwerk). Een tik van een mens; JARVIS zet zichzelf dan VAST op werker
  // (jarvis-rek-vast), rust niet meer als dagelijkse telefoon en zet zijn eigen motor aan.
  // 522d: ook ZONDER verse hartslag (of zonder hartslag): de naam komt dan uit de ledenbrief of de postbus. Eerst bevestigen,
  // want een werker rust nooit meer als dagelijkse telefoon.
  // 529: per toestel-id wanneer Veronica hem het laatst ZELF zag over het wifi (een meting van zijn status) en in de postbus (zijn
  // hart, via een telefoon die ze wel bereikt). De hartslag zelf staat in HB.per en gaat apart mee.
  function lijnenPerId() {
    const uit = {};
    for (const t of S.telefoons) {
      const id = t.id || (meet(t.adres).status && meet(t.adres).status.toestel && meet(t.adres).status.toestel.waarde && meet(t.adres).status.toestel.waarde.id);
      if (!id) continue;
      const g = Math.max(meet(t.adres).gezien || 0, SpookV.laatst[t.jarvis] || 0, SpookV.laatst[t.adres] || 0);   // 557: ook JARVIS en de zoekronde
      if (g > 0 && (!uit[id] || !uit[id].wifi || g > uit[id].wifi)) uit[id] = Object.assign(uit[id] || {}, { wifi: g });
    }
    for (const [a, g] of Object.entries(SpookV.laatst)) {   // 557: een telefoon die de zoekronde vond, ook zonder regel
      const id = SpookV.statusIds[(/^http:\/\/([^:/]+)/.exec(a) || [])[1]];
      if (id && (!uit[id] || !uit[id].wifi || g > uit[id].wifi)) uit[id] = Object.assign(uit[id] || {}, { wifi: g });
    }
    for (const [id, h] of Object.entries(OM.per)) if (h && typeof h.t === 'number') uit[id] = Object.assign(uit[id] || {}, { postbus: h.t });
    return uit;
  }
  // 529: wat er achter een regel van Wie rekent nu komt: wanneer en langs welke weg gezien, en of hij stil lag (de waakhond).
  function regelExtra(r) {
    const delen = [r.gezien, r.slaap, r.stop, r.meet].filter(Boolean);
    return delen.length ? ` (${delen.join('; ')})` : '';
  }
  function bekendeTelefoons() {
    const uit = [];
    for (const l of (LB.brief && Array.isArray(LB.brief.leden) ? LB.brief.leden : [])) if (l && l.id) uit.push({ id: l.id, naam: l.naam });
    for (const h of Object.values(OM.per || {})) if (h && h.id) uit.push({ id: h.id, naam: h.naam });
    return uit;
  }
  async function maakWerkerViaHart(id, bevestigd) {
    const h = HB.per[id] || bekendeTelefoons().find((b) => b.id === id) || (id ? { id } : null);
    if (!h || !S.code) return false;
    if (!bevestigd) {
      let ja = false;
      try { ja = await vraagJa(`${h.naam || 'Deze telefoon'} wordt een werker (rektelefoon): hij rekent mee en rust niet meer als dagelijkse telefoon. Staat JARVIS daar uit (noodstop), dan gaat hij weer aan. Nooit doen bij de telefoon die je zelf elke dag gebruikt. Doorgaan?`, 'Ja, maak werker'); } catch (e) { ja = false; }
      if (!ja) return false;
    }
    // Eerst jarvis-aan (een JARVIS in de noodstop leest alleen die), dan word-werker in DEZELFDE brievenbus erachter: zo komen ze
    // in deze volgorde binnen. Een JARVIS die niet uit staat laat jarvis-aan gewoon liggen.
    // 525: de wens blijft staan tot de telefoon zelf "werker" meldt; antwoordt hij over het wifi, dan gaat het eerst die kant op.
    WensV.per[id] = { t: nu(), naam: h.naam || '', wifi: 0, bus: 0 };
    bewaarWens();
    const t = telefoonMetId(id);
    if (t && await werkerWensWifi(t, id)) return true;
    await roepNaarId(id, { soort: 'jarvis-aan', van: 'veronica' }, true);
    // 596: codeOvernemen -> een rektelefoon met een OUDE rij-code neemt via de brievenbus de huidige code over (hartslag.js:339,
    // §527). Zonder dit weigerde de telefoon de roep (andere code) en kwam "maak werker" nooit aan -- de echte oorzaak van
    // "geen antwoord van Rektelefoon 1/2" terwijl de hartslag (die geen code gebruikt) wél binnenkwam. Alleen op de brievenbus/relay
    // (met het ntfy-onderwerp versleuteld), na de klik van een mens.
    const ok = (await roepNaarId(id, { soort: 'word-werker', van: 'veronica', codeOvernemen: true }, true)) || (await roepNaarId(id, { soort: 'word-werker', van: 'veronica', codeOvernemen: true }));
    if (ok && WensV.per[id]) { WensV.per[id].bus = nu(); bewaarWens(); }   // 678 (20 nov): de wens kan tijdens het wachten al vervuld en gewist zijn (gaf een TypeError)
    logRegel(ok ? `${h.naam || 'Een telefoon'}: "maak werker" is onderweg. Hij neemt het over zodra hij de brievenbus leest, zet zijn motor aan en meldt het in zijn volgende hartslag. Ik blijf het een dag lang herhalen tot hij het meldt.`
      : `${h.naam || 'Een telefoon'}: "maak werker" kwam nu niet aan (de brievenbus was niet te bereiken). Ik probeer het vanzelf opnieuw.`);
    return ok;
  }
  // 525: DE WENS "MAAK WERKER" (kern.werkerWensStap). Alleen gezet door de klik met bevestiging hierboven; hier alleen herhaald.
  function telefoonMetId(id) {
    return S.telefoons.find((x) => x.jarvis && (x.id === id || (() => { const st = meet(x.adres).status || {}; const to = st.toestel && st.toestel.waarde; return !!(to && to.id === id); })()));
  }
  const wifiMelding = (st) => { const v = (k) => (st && st[k] ? st[k].waarde : null); return st ? { rol: v('rol'), voorkeur: v('voorkeur'), dagelijks: !!v('dagelijks') } : null; };
  function wensAfronden(id, stap) {
    const w = WensV.per[id];
    if (!w || (stap !== 'klaar' && stap !== 'verlopen')) return false;
    delete WensV.per[id]; bewaarWens();
    logRegel(stap === 'klaar' ? `${w.naam || 'De telefoon'} meldt zich nu als werker. Zijn eigen motor gaat vanzelf aan; het model komt binnen op wifi en aan de lader.`
      : `${w.naam || 'De telefoon'}: "maak werker" kwam in een dag niet aan. Ik stop met herhalen; klik nog eens op Maak werker om het opnieuw te proberen.`);
    return true;
  }
  // Over het wifi: eerst jarvis-aan (een JARVIS in de noodstop leest alleen die), dan word-werker. true = de telefoon nam het aan.
  async function werkerWensWifi(t, id) {
    const w = WensV.per[id];
    if (!w || !t || !t.jarvis || !S.code) return false;
    w.wifi = nu(); bewaarWens();
    const roep = async (r) => { try { const a = await haal(`${t.jarvis}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify(r) }, 3000); return a.status; } catch (e) { return 0; } };
    await roep({ soort: 'jarvis-aan', van: 'veronica' });
    const code = await roep({ soort: 'word-werker', van: 'veronica' });
    if (code >= 200 && code < 300) { logRegel(`${w.naam || t.naam}: "maak werker" is over het wifi aangekomen. Zijn motor gaat zo vanzelf aan.`); return true; }
    if ((code === 401 || code === 403) && WensV.code[id] !== code) {
      WensV.code[id] = code;
      logRegel(`${w.naam || t.naam} antwoordt over het wifi, maar kent de code van de rij niet; daardoor komt "maak werker" niet aan en stuurt hij geen hartslag die ik kan lezen. Dit lost alleen een scan op: op die telefoon een keer de QR van Veronica (Koppelen).`);
    }
    return false;
  }
  async function werkerWensTik(id, melding, t) {
    const via = t && t.jarvis ? 'wifi' : 'bus';
    const stap = K.werkerWensStap(WensV.per[id], melding, nu(), via);
    if (wensAfronden(id, stap) || stap !== 'stuur') return;
    if (via === 'wifi') { await werkerWensWifi(t, id); return; }
    WensV.per[id].bus = nu(); bewaarWens();
    await roepNaarId(id, { soort: 'jarvis-aan', van: 'veronica' }, true);
    await roepNaarId(id, { soort: 'word-werker', van: 'veronica' }, true);
  }
  document.addEventListener('click', (e) => { const b = e.target; if (b && b.dataset && b.dataset.maakWerker) maakWerkerViaHart(b.dataset.maakWerker); });
  document.addEventListener('click', (e) => { const b = e.target; if (b && b.dataset && 'geheugenKies' in b.dataset) kiesGeheugen(b.dataset.geheugenKies || null).catch(() => {}); });   // 544
  document.addEventListener('click', (e) => { const b = e.target; if (b && b.dataset && b.dataset.meetuur) meetuurVraag(b.dataset.meetuur); if (b && b.dataset && b.dataset.wekLader) wekMetLader(b.dataset.wekLader); });   // 529
  // 529: MEETPLAN D. Een uur lang meet de telefoon zelf tempo, warmte en accu; de samenvatting komt in de hartslag.
  async function meetuurVraag(id) {
    const h = HB.per[id];
    const ja = await vraagJa(`${h && h.naam ? h.naam : 'Deze telefoon'} een uur laten meten: elke drie minuten een vraag aan zijn eigen motor, met de warmte en de accu. Hij stopt zelf bij 45 graden of een lege accu.`, 'Ja, start het meetuur');
    if (!ja) return false;
    const ok = await roepNaarId(id, { soort: 'meetuur', minuten: 60, van: 'veronica' });
    logRegel(ok ? `${h && h.naam ? h.naam : 'De telefoon'} begint aan een meetuur (zodra hij de roep ophaalt). Over een uur staat de uitslag onder Meten.` : 'Het meetuur kon niet weg (geen brievenbus of geen code).');
    return ok;
  }
  // 529: EEN STILLE TELEFOON WEKKEN MET ZIJN LADER. Aan de lader laat Android een app niet slapen. Veronica vraagt de beheerder (die de
  // stekkers schakelt) de lader van die telefoon een uur aan te zetten; daarna weer automatisch (of eerder als een telefoon warm wordt).
  // Eerst over het wifi, anders via de brievenbus. Een beheerder van voor 1.9.63 kent deze roep niet.
  async function wekMetLader(id) {
    const h = HB.per[id];
    const naam = h && h.naam ? h.naam : 'de telefoon';
    const roep = { soort: 'wek-lader', id, minuten: 60, van: 'veronica' };
    let ok = false;
    const kern = kernNu();
    if (kern && S.code) { try { ok = (await haal(`${kern}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify(roep) }, 3000)).ok; } catch (e) { ok = false; } }
    if (!ok) {
      const baas = Object.values(HB.per).filter((x) => x && x.rol === 'baas' && x.id !== id).sort((a, b) => b.t - a.t)[0];
      if (baas) ok = await roepNaarId(baas.id, roep, true);
      if (!baas) { logRegel(`Ik ken geen beheerder die de stekkers schakelt; ${naam} kan ik zo niet wekken.`); return false; }
    }
    logRegel(ok ? `De beheerder zet de lader van ${naam} een uur aan (eerst over het wifi, anders via de brievenbus). Aan de lader slaapt hij niet; zijn hartslag hoort binnen een paar minuten terug te komen.` : `De vraag om ${naam} te wekken kon niet weg.`);
    return ok;
  }
  // De knop "Laat meerekenen" bij een telefoon die beheerder is en als dagelijkse telefoon rust: hij wordt werker ('word-werker',
  // met de code), en rekent daarna mee. Een tik van een mens, nooit vanzelf (495).
  async function rekWerkerMaken(adres) {
    const t = S.telefoons.find((x) => x.adres === adres);
    if (!t || !t.jarvis || !S.code) return false;
    let ok = false; let code = 0; let via = '';
    try { const r = await haal(`${t.jarvis}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'word-werker', van: 'veronica' }) }, 3000); ok = r.ok; code = r.status; via = r.brievenbus ? 'brievenbus' : r.postbus ? 'postbus' : ''; } catch (e) { ok = false; }
    // 516: ging de roep via de brievenbus of de postbus, dan is hij nog NIET werker: hij haalt het pas op (en de rol op de tegel
    // verandert pas als hij dat zelf meldt). Niet "is nu werker" zeggen als het nog onderweg is.
    if (ok && via) { logRegel(`${t.naam} antwoordt niet over het wifi; "maak werker" ligt in de ${via}. Hij neemt het over zodra hij die leest (binnen enkele minuten, als de brievenbus niet vol is).`); return true; }
    // 596: lukt het over het wifi niet (geen antwoord of een verkeerde rij-code), val dan terug op de brievenbus MET codeOvernemen
    // (maakWerkerViaHart): zo neemt een rektelefoon met een oude code de huidige over -- geen QR-scan meer nodig.
    if (!ok && t.id) {
      logRegel(`${t.naam} antwoordt niet goed over het wifi${code === 401 || code === 403 ? ' (oude rij-code)' : ''}; ik stuur "maak werker" via de brievenbus (hij neemt de code vanzelf over).`);
      return maakWerkerViaHart(t.id, true);
    }
    logRegel(ok ? `${t.naam} is nu werker en rekent mee. Zijn eigen motor gaat zo vanzelf aan.`
      : `${t.naam} antwoordt niet en heeft geen toestel-id; probeer het zo nog eens of scan de QR van Veronica op die telefoon.`);
    if (ok) { delete (RekV.per[t.id || t.adres] || {}).motor; }
    return ok;
  }
  // 554: "Werk nu bij": de telefoon haalt de nieuwe JARVIS op en zet een melding (een tik daarop, dan Bijwerken). Eerst over het
  // wifi als hij daar antwoordt, anders via de postbus of de brievenbus op zijn toestel-id. Een tik van een mens.
  // 678/302: Hey Jarvis aan of uit op een telefoon (roep 'hey', alleen van Veronica). Luisteren gebeurt daarna nog steeds alleen aan de lader.
  async function heyZet(waarde) {
    const m = /^(aan|uit):(.+)$/.exec(String(waarde || ''));
    if (!m) return false;   // de proefstand houdt roepNaarId zelf tegen (568)
    const aan = m[1] === 'aan'; const id = m[2];
    const t = S.telefoons.find((x) => x.id === id || (x.toestel && x.toestel.id === id));
    const naam = (t && t.naam) || 'De telefoon';
    const ok = await roepNaarId(id, { soort: 'hey', aan, van: 'veronica' });
    logRegel(ok ? `${naam}: Hey Jarvis gaat ${aan ? 'AAN (hij luistert alleen aan de lader)' : 'uit'}. De tegel laat het zien bij de volgende hartslag.`
      : `${naam} is nu niet te bereiken; Hey Jarvis is niet omgezet. Probeer het zo nog eens.`);
    return ok;
  }
  async function bijwerkNuVoor(id) {
    if (!id || !S.code) return false;
    const t = S.telefoons.find((x) => x.id === id || (x.toestel && x.toestel.id === id));
    const naam = (t && t.naam) || 'De telefoon';
    let ok = false;
    if (t && t.jarvis) {
      try { const r = await haal(`${t.jarvis}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'bijwerk-nu', van: 'veronica' }) }, 3000); ok = r.ok; } catch (e) { ok = false; }
    }
    if (!ok) ok = await roepNaarId(id, { soort: 'bijwerk-nu', van: 'veronica' });
    logRegel(ok ? `${naam}: werk nu bij is gevraagd. Hij haalt de nieuwe versie op en zet een melding; tik daar op de telefoon op en daarna op Bijwerken. De stap staat zo op de tegel.`
      : `${naam} is nu niet te bereiken (geen wifi, geen relay en geen brievenbus). Probeer het zo nog eens.`);
    return ok;
  }
  document.addEventListener('keydown', (e) => {   // 555: Esc = de zoekwand terug van volledig scherm
    if (e.key === 'Escape' && document.body.classList.contains('zoekwandGroot')) { const k = $(document.body.dataset.zoekwand === 'prive' ? 'zwPriveGrootKnop' : 'zwGrootKnop'); if (k) k.click(); }
  });
  document.addEventListener('click', (e) => {
    const b = e.target;
    if (b && (b.id === 'zwGrootKnop' || b.id === 'zwPriveGrootKnop')) {   // 555: de wand over het hele scherm van de Chromebook (Esc of nog een tik = terug)
      const groot = !document.body.classList.contains('zoekwandGroot');
      document.body.classList.toggle('zoekwandGroot', groot);
      document.body.dataset.zoekwand = b.id === 'zwPriveGrootKnop' ? 'prive' : 'gewoon';
      // de vaste kop (met de NOODSTOP) blijft erboven te raken: de wand begint eronder
      const kopEl = document.querySelector('header');
      document.documentElement.style.setProperty('--kopHoogte', `${kopEl ? Math.ceil(kopEl.getBoundingClientRect().height) : 0}px`);
      for (const id of ['zwGrootKnop', 'zwPriveGrootKnop']) if ($(id)) $(id).textContent = groot ? 'Terug' : 'Volledig scherm';
      if (groot) volScherm(); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
    if (b && b.dataset && b.dataset.rekWerker) rekWerkerMaken(b.dataset.rekWerker);
    if (b && b.dataset && b.dataset.bijwerkNu) bijwerkNuVoor(b.dataset.bijwerkNu);
    if (b && b.dataset && b.dataset.heyZet) heyZet(b.dataset.heyZet);   // 678/302
    if (b && b.dataset && b.dataset.vergeet) vergeetTelefoon(b.dataset.vergeet).catch(() => {});   // (3)
    if (b && b.id === 'rekVanzelfKnop') {
      try { localStorage.setItem('veronica-rek-vanzelf', rekAan() ? 'uit' : 'aan'); } catch (x) { /* alleen voor nu */ }
      b.textContent = `Rek vanzelf: ${rekAan() ? 'aan' : 'uit'}`;
      tekenRekKnop();
      logRegel(rekAan() ? 'Rek vanzelf staat aan: telefoons die achterlopen kijken naar een nieuwe versie, werkers krijgen hun motor aan.' : 'Rek vanzelf staat uit.');
    }
  });
  if ($('rekVanzelfKnop')) $('rekVanzelfKnop').textContent = `Rek vanzelf: ${rekAan() ? 'aan' : 'uit'}`;
  // 559: Rek vanzelf gaat vanzelf: de knop staat er ALLEEN als hij uit staat (een keer uitgezet = de weg terug blijft te zien)
  // 560: DRAAIT DE CONSOLE? Alleen een blik op de eigen computer, alleen als Meer opengaat (een tik van een mens), zonder inhoud
  // te lezen (no-cors) en zonder iets te sturen. ARTEMIS zelf bestuurt alleen de rektelefoons op zijn eigen lijst.
  // 581: de console is VERHUISD van 8000 naar 8765 -- ARTEMIS wil 8000 zelf. Dit adres kijkt naar ONZE console (8765).
  const ARTEMIS_ADRES = 'http://penguin.linux.test:8765/';
  // Pas kijken nadat iemand op deze computer de console een keer opende (dan staat ARTEMIS er): wie het niet gebruikt, krijgt geen
  // enkel verzoek naar localhost.
  const artemisGebruikt = () => { try { return localStorage.getItem('veronica-artemis') === '1'; } catch (e) { return false; } };
  document.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('#artemisConsole')) { try { localStorage.setItem('veronica-artemis', '1'); } catch (x) { /* alleen voor nu */ } } }, true);
  async function artemisKijk() {
    const r = $('artemisRegel'); if (!r) return null;
    if (!artemisGebruikt()) { r.textContent = 'ARTEMIS: nog niet gebruikt op deze computer. Installeer hem een keer (de ene regel uit de uitleg), daarna draait de console vanzelf; open hem hieronder.'; return null; }
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 2500);
    let draait = false;
    try { await fetch(ARTEMIS_ADRES, { mode: 'no-cors', cache: 'no-store', signal: ab.signal }); draait = true; } catch (e) { draait = false; } finally { clearTimeout(klok); }
    r.textContent = draait ? 'De console draait: open hem en gebruik de knoppen (Start, Stop, Status, Zoek telefoons, Bijwerken). Claude kan dat ook.'
      : 'De console is niet te bereiken. Hij hoort vanzelf te draaien; meestal staat Linux uit: na een herstart van de Chromebook start ChromeOS Linux niet vanzelf. Open dan één keer Bestanden > Linux-bestanden (of de Terminal); de console en ARTEMIS starten daarna zelf. Helpt dat niet, installeer ARTEMIS dan opnieuw (de ene regel).';
    return draait;
  }
  // 678 (punt 22): de telefoonlijst toont per rektelefoon of hij AANWEZIG is (wat ARTEMIS via kabel/wifi/Tailscale ziet, dus niet alleen de
  // hartslag) en of hij in het pantser zit. Alleen LEZEN van de console (/rek.json). "Aanwezig" is niet "klaar": klaar zegt alleen de
  // telefoon zelf; een ARTEMIS-toestel wordt aan een Veronica-telefoon gekoppeld ALLEEN via een naam die de eigenaar zelf gaf.
  const RekAanw = { lijst: [], t: 0, bezig: false, loopt: null, okT: 0, fout: 0, HOUD_MS: 10 * 60 * 1000 };
  // 678 (23 nov, schermafbeelding van 18:08): ziet ARTEMIS dit toestel (op toestel-id) nu via adb? Dan is hij niet "weg", ook als JARVIS zich
  // niet meldt. Terug een korte zin voor de tegel ("via Tailscale (adb), het brein klaar"), of '' als ARTEMIS hem niet (vers) ziet.
  // 678 (23 nov, het nieuwe overzicht): de ARTEMIS-rij van dit toestel (op toestel-id), of null.
  function artemisRij(id) {
    if (!id || !RekAanw.okT || Date.now() - RekAanw.okT > RekAanw.HOUD_MS) return null;
    return (RekAanw.lijst || []).find((x) => x && x.toestel === id) || null;
  }
  // 678 (23 nov): DE INVOER VOOR DE STAND (rekoverzicht.js) van een telefoon -- hier komen de drie bronnen EEN keer samen: in beeld (wifi,
  // hartslag of ARTEMIS), de rol (ARTEMIS) en accu/warmte/motor (de hartslag). Elke kaart en de kopregel gebruiken alleen dit.
  function rekInvoer(t, tijd) {
    const nuT = typeof tijd === 'number' ? tijd : nu();
    const hv = (t && t.id && HB.per[t.id]) || (t && t.adres ? hartslagVoorAdres(t.adres) : null) || null;
    const id = (t && t.id) || (hv && hv.id) || null;
    const a = artemisRij(id);
    const vers = (v) => !!(v && nuT - v < 3 * 60 * 1000);
    // Zegt het adres van de kaart NU uitdrukkelijk "geen antwoord", dan telt een ouder rechtstreeks antwoord op datzelfde adres niet meer (wens van
    // 1.9.3: een telefoon die wegvalt wordt grijs); zijn JARVIS op een ANDER adres dan de motor wel.
    const nuNee = !!(t && t.adres && staat(t.adres).bereikbaar === false);
    const direct = !!(t && ((t.adres && staat(t.adres).bereikbaar === true) || (t.jarvis && t.jarvis !== t.adres && vers(SpookV.laatst[t.jarvis])) || (!nuNee && (vers(SpookV.laatst[t.jarvis]) || vers(SpookV.laatst[t.adres])))));
    const hartT = hv ? (hv.ontvangen || hv.t || 0) : 0;
    const hartVers = !!(hartT && nuT - hartT <= K.HARTSLAG_VERS_MS);
    const motor = hv && hv.motor && typeof hv.motor === 'object' ? hv.motor : {};
    const tps = hv && hv.gids && hv.gids.laatst && hv.gids.laatst.tps > 0 ? hv.gids.laatst.tps : (motor.tps > 0 ? motor.tps : (t && typeof S.snelheid[t.adres] === 'number' ? S.snelheid[t.adres] : null));
    return {
      naam: t && t.naam, rol: a ? a.rol : null, rolKlaar: !!(a && a.rolKlaar), rolModel: a ? a.rolModel : null, artemis: artemisZiet(id), surf: !!(a && a.surf),
      direct, hartVers, accu: hartVers && typeof hv.accu === 'number' ? hv.accu : null, laadt: !!(hartVers && hv.laadt), temp: hartVers && typeof hv.temp === 'number' ? hv.temp : (a ? a.temp : null),
      motor: hartVers ? { aan: !!motor.aan, klaar: !!motor.klaar, fase: motor.fase, pct: typeof motor.pct === 'number' ? motor.pct : (typeof motor.procent === 'number' ? motor.procent : null), model: motor.model || '' } : {},
      tps: hartVers ? tps : null, werk: hartVers ? (hv.werk || '') : '', dagelijks: !!(hv && hv.dagelijks), pauze: !!(hartVers && hv.pauze),
      laatsteAccu: hv && typeof hv.accu === 'number' ? hv.accu : null, laatsteLaadt: !!(hv && hv.laadt),
      // 678 (24 nov): DEZELFDE vraag als de pantser-regel ("klaar" = antwoordt rechtstreeks met een geladen model). Zonder dit telde de kop
      // "0 van 3" terwijl de pantser-regel er 3 klaar zag (check_rekenbrug).
      poolKlaar: (() => { try { if (!t || !t.adres) return false; const st = {}; st[t.adres] = poolStaat(t); return Pool.pantserRegel([t], st, true).klaar === 1; } catch (e) { return false; } })(),
    };
  }
  function standBlok(x) {
    const st = window.Rekoverzicht.stand(x);
    const d = el('div', `tStand k-${st.kleur}`);
    d.dataset.stand = st.stand;
    d.append(el('span', 'tStandLabel', st.label), el('span', 'tStandZin', st.zin));
    const w = window.Rekoverzicht.waar(x);   // alleen LANGS WELKE WEG; accu, warmte en model staan EEN keer, in de korte regel eronder
    if (w && st.stand !== 'weg') d.appendChild(el('span', 'tStandZin tFeiten', `In beeld ${w}.`));
    return { el: d, stand: st.stand };
  }
  function artemisZiet(id) {
    if (!id || !RekAanw.okT || Date.now() - RekAanw.okT > RekAanw.HOUD_MS) return '';
    const a = (RekAanw.lijst || []).find((x) => x && x.toestel === id);
    if (!a) return '';
    const via = { kabel: 'via de kabel', wifi: 'via wifi (adb)', tailscale: 'via Tailscale (adb)' }[a.via] || 'via adb';
    const rol = { brein: 'het brein', controle: 'de controle', verdeler: 'de verdeler', bibliothecaris: 'de bibliothecaris' }[a.rol] || '';
    return `${via}${rol ? `, ${rol}${a.rolKlaar ? ' klaar' : ''}` : ''}`;
  }
  const rekNamen = () => { try { return window.Rekaanwezig.namen(localStorage.getItem(window.Rekaanwezig.SLEUTEL)); } catch (e) { return {}; } };
  const rekKoel = () => { try { return window.Rekaanwezig.gekoeld(localStorage.getItem(window.Rekaanwezig.KOEL_SLEUTEL)); } catch (e) { return {}; } };
  function rekBekend() {
    const ps = pantserStand(); const hm = new Map((ps.helpen || []).map((h) => [h.naam, h.reden]));
    // 678: ook het toestel-id mee, zodat een ARTEMIS-toestel op IDENTITEIT aan deze telefoon hangt (niet op IP of naam)
    return S.telefoons.map((t) => { const m = meet(t.adres).status; const mid = m && m.toestel && m.toestel.waarde && m.toestel.waarde.id;
      return { naam: t.naam, id: t.id || mid || null, klaar: !!S.aan && !hm.has(t.naam), reden: hm.get(t.naam) || (S.aan ? '' : 'het pantser staat uit') }; });
  }
  // 678 (23 nov): HET OVERZICHT. De kopregel ("Rek: 3 werken · 1 start op") uit dezelfde standen als de kaarten, en een kaart voor elke telefoon
  // die ALLEEN ARTEMIS ziet (een rol op het rek, maar JARVIS meldt zich niet bij Veronica) -- zo heeft elke telefoon precies EEN kaart.
  // 678 (24 nov, schermafbeelding van 18:03: "1 van 6 klaar" in de kop, "1 van 7 bereikbaar" in de begroeting, en een telefoon twee keer).
  // EEN LIJST TELEFOONS voor alles wat telt of tekent: dubbelen eruit -- hetzelfde toestel-id (K.ontdubbelTelefoons: wie antwoordt blijft), en
  // een regel ZONDER id met dezelfde naam als een regel MET id (een oud adres van hetzelfde toestel).
  function zichtbareTelefoons() {
    const een = K.ontdubbelTelefoons(S.telefoons, (x) => staat(x.adres).bereikbaar === true, (x) => { const h = x.id && HB.per[x.id]; return (h && h.adressen) || []; });
    const metId = new Set(een.filter((t) => t && t.id).map((t) => String(t.naam || '').toLowerCase()));
    return een.filter((t) => t && (t.id || !metId.has(String(t.naam || '').toLowerCase())));
  }
  // DE STAND VAN HET REK, uit rekoverzicht.js: de kop, de begroeting en het overzicht tellen alle drie HIERUIT -- nooit meer drie getallen.
  function rekStandenNu(tijd) {
    const nuT = typeof tijd === 'number' ? tijd : nu();
    const R = window.Rekoverzicht;
    const lijst = R ? zichtbareTelefoons().filter((t) => !(staat(t.adres).vervangen)).map((t) => R.stand(rekInvoer(t, nuT)).stand) : [];
    if (R && window.Rekaanwezig && RekAanw.okT && nuT - RekAanw.okT <= RekAanw.HOUD_MS) {
      for (const r of window.Rekaanwezig.rijen(RekAanw.lijst, rekNamen(), rekBekend(), rekKoel())) {
        if (r.toestel && S.telefoons.some((t) => t.id === r.toestel)) continue;
        if (!r.rol && !r.toestel) continue;
        const ruw = (RekAanw.lijst || []).find((x) => x.sleutel === r.sleutel) || {};
        lijst.push(R.stand({ naam: r.naam, rol: ruw.rol || null, rolKlaar: !!ruw.rolKlaar, rolModel: ruw.rolModel || null, surf: !!ruw.surf, artemis: 'via adb', direct: false, hartVers: false }).stand);
      }
    }
    return { standen: lijst, totaal: lijst.length, werkt: lijst.filter((x) => x === 'werkt').length, inBeeld: lijst.filter((x) => x !== 'weg').length };
  }
  function tekenRekOverzicht(tijd) {
    if (!window.Rekoverzicht || !$('rekKop')) return;
    const R = window.Rekoverzicht; const nuT = typeof tijd === 'number' ? tijd : nu();
    const standen = zichtbareTelefoons().filter((t) => !(staat(t.adres).vervangen)).map((t) => R.stand(rekInvoer(t, nuT)));
    const extra = [];
    if (window.Rekaanwezig && RekAanw.okT && nuT - RekAanw.okT <= RekAanw.HOUD_MS) {
      const rijen = window.Rekaanwezig.rijen(RekAanw.lijst, rekNamen(), rekBekend(), rekKoel());
      for (const r of rijen) {
        if (r.toestel && S.telefoons.some((t) => t.id === r.toestel)) continue;   // die heeft al een kaart
        if (!r.rol && !r.toestel) continue;   // een toestel zonder rol en zonder JARVIS: alleen onder Nakijken
        const ruw = (RekAanw.lijst || []).find((x) => x.sleutel === r.sleutel) || {};
        const x = { naam: r.naam, rol: ruw.rol || null, rolKlaar: !!ruw.rolKlaar, rolModel: ruw.rolModel || null, surf: !!ruw.surf, artemis: artemisZiet(ruw.toestel) || ({ kabel: 'via de kabel', wifi: 'via wifi (adb)', tailscale: 'via Tailscale (adb)' }[ruw.via] || 'via adb'),
          direct: false, hartVers: false, temp: typeof ruw.temp === 'number' ? ruw.temp : null };
        const sb = standBlok(x); standen.push({ stand: sb.stand });
        const tegel = el('section', 'tegel rekAlleenArtemis');
        tegel.dataset.sleutel = r.sleutel; tegel.dataset.stand = sb.stand;
        const kop = el('div', 'tKop'); kop.append(el('h2', '', r.naam), el('span', 'tAdres', 'alleen via ARTEMIS'));
        tegel.append(kop, sb.el);
        extra.push(tegel);
      }
    }
    morphKinderen($('rekExtra'), extra);
    const k = R.kop(standen);
    $('rekKop').hidden = !k;
    if ($('rekKop').textContent !== k) $('rekKop').textContent = k;
  }
  function tekenRekAanwezig() {
    const vak = $('rekAanwezig'); if (!vak || !window.Rekaanwezig) return;
    const r = window.Rekaanwezig.rijen(RekAanw.lijst, rekNamen(), rekBekend(), rekKoel());
    // ARTEMIS hoort op deze computer te draaien maar antwoordt (twee keer achter elkaar) niet: dat staat er, met wat eraan te doen is
    const weg = artemisGebruikt() && RekAanw.fout >= 2;
    const wegZin = !weg ? '' : `ARTEMIS antwoordt nu niet op deze computer${RekAanw.okT ? ` (laatst om ${new Date(RekAanw.okT).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })})` : ''}, dus het brein en de andere rollen van het rek ${r.length ? 'staan hier met hun laatste stand' : 'zijn nu niet te zien'}. Meestal staat Linux uit: open één keer de Terminal-app, dan start ARTEMIS vanzelf.`;
    vak.hidden = !r.length && !weg;
    if (!r.length && !weg) { vak.textContent = ''; return; }
    morphKinderen(vak, (weg ? [(() => { const d = el('div', 'pantserHelpRegel', wegZin); d.dataset.sleutel = 'artemis-weg|' + wegZin; d.id = 'artemisWegRegel'; return d; })()] : []).concat(!r.length ? [] : [(() => { const d = el('div', 'pantserHelpRegel', window.Rekaanwezig.samenvatting(r, pantserStand())); d.dataset.sleutel = 'samenvatting'; return d; })()].concat(r.map((x) => {
      const d = el('div', 'pantserHelpRegel', x.zin); d.dataset.sleutel = `${x.sleutel}|${x.zin}`;
      const k = el('button', '', x.benoemd ? 'Andere naam' : 'Geef een naam'); k.dataset.rekNaam = x.sleutel; k.dataset.rekModel = x.model; d.append(' ', k);
      const kk = el('button', '', x.gekoeld ? 'Ligt niet op de cooler' : 'Ligt op de cooler'); kk.dataset.rekKoel = x.sleutel; kk.dataset.rekKoelNu = x.gekoeld ? '1' : '0'; d.append(' ', kk);   // 678: een menselijke keuze
      return d;
    }))));
  }
  // 678 (21 nov, eigenaar: "het brein schrijft zelf het korte standverslag ... en verzamelt de echte besluiten voor de eigenaar in een lijstje in
  // Veronica"). ARTEMIS levert beide op /besluiten.json (alleen lezen). Op Live: het korte verslag (wie het schreef: het brein of de code) en de
  // besluiten die echt een mens vragen. Geen knoppen (de knoppenregel): het lijstje zegt wat er moet gebeuren; ARTEMIS haalt een regel zelf weg
  // zodra het opgelost is. Leeg = niets te zien.
  const BesluitV = { t: 0, lijst: [], verslag: null };
  // 678 (22 nov): DE PAUZELIJST VAN DE NIEUWSREM NAAR DE TELEFOONS. ARTEMIS maakt hem (alleen papierhandel, alleen kopen); Veronica geeft
  // hem door met een roep 'nieuwsrem', alleen bij een verandering of na zes uur, en nooit aan de dagelijkse telefoon. Pas na een gelukte roep
  // onthouden. De roep zelf is de gewone weg (roepNaarId, met de rij-code); de telefoon neemt hem alleen van Veronica aan.
  const RemV = { sig: '', t: 0, roep: (id, r) => roepNaarId(id, r) };
  async function nieuwsremDoorgeven(n, tijd) {
    if (!n || !Array.isArray(n.pauze)) return 0;
    const t = typeof tijd === 'number' ? tijd : Date.now();
    const l = n.pauze.filter((x) => x && /^[A-Z0-9]{1,12}$/.test(String(x.symbool || '')) && Number(x.tot) > t).slice(0, 50)
      .map((x) => ({ symbool: String(x.symbool), categorie: String(x.categorie || '').slice(0, 20), tot: Math.min(Number(x.tot), t + 2 * 86400000) }));
    const sig = l.map((x) => x.symbool + ':' + x.categorie).join(',');
    if (sig === RemV.sig && t - RemV.t < 6 * 3600000) return 0;
    const ids = Object.values(HB.per || {}).filter((h) => h && h.id && !h.dagelijks).map((h) => h.id);
    let gelukt = 0;
    for (const id of ids) { try { if (await RemV.roep(id, { soort: 'nieuwsrem', van: 'veronica', pauze: l })) gelukt++; } catch (e) { /* de volgende keer */ } }
    if (gelukt) { RemV.sig = sig; RemV.t = t; }
    return gelukt;
  }
  async function besluitenKijk(tijd) {
    const t = typeof tijd === 'number' ? tijd : Date.now();
    if (!artemisGebruikt() || volLokaal() || t - BesluitV.t < 60000) return;
    BesluitV.t = t;
    const url = ARTEMIS_ADRES + 'besluiten.json';
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 8000);
    try {
      const r = await fetch(url, Object.assign({ cache: 'no-store', signal: ab.signal }, K.lnaOpties(url)));
      if (!r.ok) return;
      const d = await r.json();
      BesluitV.lijst = (Array.isArray(d.besluiten) ? d.besluiten : []).filter((x) => x && typeof x.tekst === 'string' && x.tekst.trim()).slice(0, 20);
      BesluitV.verslag = d.verslag && typeof d.verslag.tekst === 'string' && d.verslag.tekst.trim() ? d.verslag : null;
      if (d.nieuwsrem) nieuwsremDoorgeven(d.nieuwsrem, t).catch(() => {});   // 678 (22 nov)
    } catch (e) { /* de vorige stand blijft staan */ } finally { clearTimeout(klok); }
    tekenBesluiten();
  }
  function tekenBesluiten() {
    const vak = $('rekBesluiten'); if (!vak) return;
    const v = BesluitV.verslag; const l = BesluitV.lijst;
    vak.hidden = !v && !l.length;
    $('rekKortVerslag').textContent = v ? `Het rek: ${v.tekst.slice(0, 600)} (${v.bron === 'brein' ? 'geschreven door het brein, getallen uit de code' : 'geschreven door de code'})` : '';
    $('rekBesluitKop').textContent = l.length ? `${l.length === 1 ? 'Een besluit wacht' : `${l.length} besluiten wachten`} op jou:` : '';
    const ul = $('rekBesluitLijst'); ul.replaceChildren();
    for (const x of l) { const li = document.createElement('li'); li.textContent = x.tekst.slice(0, 300); ul.appendChild(li); }   // platte tekst
  }
  // 678/102 (27 nov, eigenaar): DE F8 IN HET REK, alleen onder strenge voorwaarden. ARTEMIS (de waakhond) zegt op /f8.json of de F8 mag
  // (aan de lader, bij het rek, koel genoeg); Veronica rekent dezelfde regel (f8poort.js) op haar eigen hartslagen na. ALLEEN als beide ja
  // zeggen en het oordeel van ARTEMIS vers is (hoogstens drie minuten), doet de F8 mee aan werk dat vanzelf loopt. Komt hij van de lader of
  // wordt hij te warm, dan zegt een van beide nee en gaat er geen nieuw werk meer naartoe. Nooit baas, nooit bestuurd, nooit adb.
  const F8PoortV = { artemis: null, vorig: false };
  async function f8PoortKijk() {
    const url = ARTEMIS_ADRES + 'f8.json';
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 5000);
    try {
      const r = await fetch(url, Object.assign({ cache: 'no-store', signal: ab.signal }, K.lnaOpties(url)));
      const d = r.ok ? await r.json() : null;
      F8PoortV.artemis = d && typeof d === 'object' ? { mag: d.mag === true, reden: String(d.reden || '').slice(0, 160), t: Number(d.t) || 0 } : null;
    } catch (e) { F8PoortV.artemis = null; } finally { clearTimeout(klok); }
  }
  // 678/137 (29 nov, eigenaar: "de F8 hoort niet bij het rek en mag alleen meedoen als ik dat persoonlijk wil"). EEN schakelaar, standaard
  // UIT, alleen door de eigenaar aan te zetten (Meer, "De F8 mag meedoen"). Uit = de F8 doet nergens mee: niet als gast-brein in de trap of
  // de slimheidsmeting, niet als samenvoeger, en zijn adres gaat niet naar de console. De rektelefoons moeten het zonder hem kunnen.
  function f8EigenAan() { try { return localStorage.getItem('veronica-f8-aan') === 'aan'; } catch (e) { return false; } }
  window.__f8EigenAan = f8EigenAan;
  function f8PoortNu() {
    const a = F8PoortV.artemis;
    if (!a || !a.t || Date.now() - a.t > 3 * 60 * 1000) return { mag: false, reden: 'ARTEMIS heeft de F8 niet net nagekeken' };
    if (!a.mag) return { mag: false, reden: a.reden || 'ARTEMIS zegt nee' };
    const harten = Object.values(HB.per || {});
    const f8 = harten.find((h) => h && h.dagelijks === true);
    const eigen = window.F8Poort ? window.F8Poort.beoordeel(f8, harten, F8PoortV.vorig, Date.now()) : { mag: false, reden: 'de F8-regel is niet geladen' };
    F8PoortV.vorig = eigen.mag;
    return eigen.mag ? { mag: true, reden: a.reden } : eigen;
  }
  // 678/136 (29 nov, eigenaar: "niveaus van slimheid, en Veronica zegt welk niveau actief is"). ARTEMIS zegt op /overname.json welk niveau er
  // nu is (vol model, klein model, of alleen vaste regels en het geheugen) en welke rollen een opvolger waarneemt. Alleen LEZEN, alleen rolnamen;
  // een oordeel ouder dan vijf minuten toont Veronica niet (dan weet ze het niet).
  const NiveauV = { d: null };
  async function overnameKijk() {
    const url = ARTEMIS_ADRES + 'overname.json';
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 5000);
    try {
      const r = await fetch(url, Object.assign({ cache: 'no-store', signal: ab.signal }, K.lnaOpties(url)));
      const d = r.ok ? await r.json() : null;
      NiveauV.d = d && ['vol', 'klein', 'regels'].includes(d.niveau) ? { niveau: d.niveau, zin: String(d.zin || '').slice(0, 160), t: Number(d.t) || 0, rollen: d.rollen && typeof d.rollen === 'object' ? d.rollen : {} } : null;
    } catch (e) { NiveauV.d = null; } finally { clearTimeout(klok); }
    tekenNiveau();
  }
  function niveauZin(d, nu) {
    if (!d || !d.t || nu - d.t > 5 * 60 * 1000) return '';
    const naam = { vol: 'vol model', klein: 'klein model', regels: 'alleen vaste regels en het geheugen' }[d.niveau];
    const waar = Object.keys(d.rollen || {}).filter((r) => d.rollen[r] && d.rollen[r].stand === 'waargenomen');
    return `Niveau van slimheid: ${naam}. ${d.zin}${waar.length ? ` (${waar.join(' en ')} wordt waargenomen door een opvolger)` : ''}`;
  }
  function tekenNiveau() { const el = $('rekNiveau'); if (!el) return; const z = niveauZin(NiveauV.d, Date.now()); el.textContent = z; el.hidden = !z; }
  window.__niveauZin = niveauZin;
  async function artemisRekKijk() {
    if (!artemisGebruikt() || !window.Rekaanwezig || volLokaal()) return;
    if (RekAanw.bezig) { await RekAanw.loopt; return; }   // 678/778: er loopt al een vraag: op dat antwoord wachten (eerst leek de lijst dan leeg)
    if (Date.now() - RekAanw.t < 15000) return;
    RekAanw.bezig = true; RekAanw.t = Date.now(); const stopNu = StopV.n; let klaar; RekAanw.loopt = new Promise((k) => { klaar = k; });
    const url = ARTEMIS_ADRES + 'rek.json';
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 15000);   // 678: de console leest per toestel de batterijtemperatuur (adb), dat kost even
    try {
      const resp = await fetch(url, Object.assign({ cache: 'no-store', signal: ab.signal }, K.lnaOpties(url)));
      // 678 (20 nov, "Pantser wisselt tussen 4 van 5 klaar en 0 van 4 klaar", en de brein-telefoon verdween uit de lijst): EEN gemiste vraag aan
      // ARTEMIS gooide de hele lijst met rollen weg. Nu blijft de laatste lijst tien minuten staan; pas daarna is hij leeg, en dan staat er
      // met zoveel woorden dat ARTEMIS niet antwoordt.
      if (resp.ok) { RekAanw.lijst = window.Rekaanwezig.lees(await resp.text()); RekAanw.okT = Date.now(); RekAanw.fout = 0; }
      else { RekAanw.fout = (RekAanw.fout || 0) + 1; if (Date.now() - (RekAanw.okT || 0) > RekAanw.HOUD_MS) RekAanw.lijst = []; }
    } catch (e) { RekAanw.fout = (RekAanw.fout || 0) + 1; if (Date.now() - (RekAanw.okT || 0) > RekAanw.HOUD_MS) RekAanw.lijst = []; } finally { clearTimeout(klok); RekAanw.bezig = false; klaar(); }
    await f8PoortKijk();   // 678/102: het oordeel van de F8-poort van ARTEMIS, op hetzelfde moment
    await overnameKijk();   // 678/136: het niveau van slimheid
    rekRollenVanzelf();
    await rekTegelsBijwerken();
    tekenRekAanwezig();
    if (StopV.n === stopNu) filmKijk().catch(() => {});   // 678/870; na een noodstop halverwege gaat er niets meer naar ARTEMIS
    besluitenKijk().catch(() => {});
  }
  // 678 (18 nov, eigenaar: "Telefoon .109 en .27 staan er nog met oude adressen"): de tegels bijwerken met wat ARTEMIS weet -- een automatische
  // naam wordt de naam van de rol, en een automatische tegel die aan niets meer hangt (geen rol, geen hartslag, een dag geen antwoord) gaat weg.
  // Alleen lokaal; er gaat niets naar een telefoon. Nooit de beheerder, nooit de dagelijkse telefoon.
  async function rekTegelsBijwerken() {
    if (!window.Rekaanwezig || typeof window.Rekaanwezig.tegelsBijwerken !== 'function') return;
    const st = poolStaten();
    const versIds = Object.values(HB.per || {}).filter((h) => h && h.id && h.t && nu() - h.t <= 10 * 60 * 1000).map((h) => h.id);
    const r = window.Rekaanwezig.tegelsBijwerken(S.telefoons.map((t) => Object.assign({}, t, { dagelijks: !!(st[t.adres] || {}).dagelijks })), RekAanw.lijst,
      { nu: nu(), versIds, laatst: SpookV.laatst });
    if (!r.namen.length && !r.weg.length) return;
    for (const n of r.namen) { const t = S.telefoons.find((x) => x.adres === n.adres); if (t) { logRegel(`${t.naam} heet nu ${n.naam} (de rol die ARTEMIS hem gaf).`); t.naam = n.naam; } }
    for (const w of r.weg) logRegel(`${w.naam} opgeruimd: ${w.reden}.`);
    S.telefoons = S.telefoons.filter((t) => !r.weg.some((w) => w.adres === t.adres));
    try { await Opslag.schrijf('telefoons', S.telefoons); } catch (e) { /* volgende ronde */ }
    vulVervang();
  }
  // 678 (14 nov): DE ZELFRONDE van ARTEMIS -- wat Cowork vroeger met de hand nakeek (draait ARTEMIS, bijwerken, melden, werkt Claude door,
  // komt Cowork nog, bewaker). Alleen LEZEN van de console (/zelfronde.json), op hetzelfde moment als /rek.json; de regels maakt Zelfronde.
  const ZelfR = { t: 0, bezig: false };
  async function artemisZelfrondeKijk() {
    if (!artemisGebruikt() || ZelfR.bezig || !window.Zelfronde || volLokaal()) return;
    if (Date.now() - ZelfR.t < 15000) return;
    ZelfR.bezig = true; ZelfR.t = Date.now();
    const url = ARTEMIS_ADRES + 'zelfronde.json';
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 5000);
    let z = null;
    try { const resp = await fetch(url, Object.assign({ cache: 'no-store', signal: ab.signal }, K.lnaOpties(url))); z = resp.ok ? window.Zelfronde.lees(await resp.text()) : null; }
    catch (e) { z = null; } finally { clearTimeout(klok); ZelfR.bezig = false; }
    const vak = $('zelfronde'); if (!vak) return;
    const r = window.Zelfronde.regels(z, Date.now());
    vak.hidden = !r.length;
    morphKinderen(vak, r.map((zin, i) => { const d = el('div', 'pantserHelpRegel', zin); d.dataset.sleutel = `${i}|${zin}`; return d; }));
  }
  // 678 (13 nov): DE ROLLEN VANZELF. Een telefoon die ARTEMIS ziet (met zijn JARVIS-toestel-id) en nog geen rol heeft, krijgt de rol uit de gemeten tabel op zijn
  // modelnummer (Rekrollen.vulVanzelf). Een rol die de eigenaar zelf koos blijft altijd staan; dit vult alleen lege rollen. Lokaal; niets gaat naar de telefoon.
  function rekRollenVanzelf() {
    if (!window.Rekrollen || typeof window.Rekrollen.vulVanzelf !== 'function') return [];
    let gezet = [];
    try {
      const r = window.Rekrollen.vulVanzelf(localStorage.getItem(RekRol.s), (RekAanw.lijst || []).map((x) => ({ toestel: x.toestel, model: x.model })));
      gezet = r.gezet;
      if (gezet.length) localStorage.setItem(RekRol.s, JSON.stringify(r.opslag));
    } catch (e) { return []; }
    for (const g of gezet) logRegel(`AI-rol ${g.rol} vanzelf gezet (op het modelnummer dat ARTEMIS van de telefoon las); wissel hem in "Wie rekent nu" als je iets anders wilt.`);
    return gezet;
  }
  document.addEventListener('click', (e) => {
    const k = e.target && e.target.closest && e.target.closest('[data-rek-koel]'); if (!k || !window.Rekaanwezig) return;
    try { localStorage.setItem(window.Rekaanwezig.KOEL_SLEUTEL, JSON.stringify(window.Rekaanwezig.zetGekoeld(rekKoel(), k.dataset.rekKoel, k.dataset.rekKoelNu !== '1'))); } catch (x) { /* alleen voor nu */ }
    tekenRekAanwezig();
  });
  document.addEventListener('click', async (e) => {
    const k = e.target && e.target.closest && e.target.closest('[data-rek-naam]'); if (!k || !window.Rekaanwezig) return;
    const sleutel = k.dataset.rekNaam;
    const nm = await vraagTekst(`Welke naam krijgt dit toestel (${k.dataset.rekModel})? Gebruik dezelfde naam als een telefoon uit de lijst om hem eraan te koppelen.`, { jaTekst: 'Bewaar' });
    if (nm == null) return;
    try { localStorage.setItem(window.Rekaanwezig.SLEUTEL, JSON.stringify(window.Rekaanwezig.zetNaam(rekNamen(), sleutel, nm))); } catch (x) { /* alleen voor nu */ }
    tekenRekAanwezig();
  });
  // 592b: ARTEMIS denkt lokaal op een TELEFOON (OlliteRT, poort 8000), nooit op deze Chromebook (1,6 GB vrij + traag). De
  // F8/gast-brein besturen we nooit via adb, dus de console vindt zijn adres niet zelf -- Veronica kent het wel: alleen het
  // gast-brein stuurt een gast-blok in de hartslag. We geven zijn :8000/v1-adres door aan de console (POST /lokaal-zet). De
  // console neemt ALLEEN een LAN-adres aan, leest zelf /v1/models en houdt Gemini als terugval. Geen rauw IP in de bron: het
  // adres komt uit de hartslag.
  const OLLITE_POORT = 8000;
  function gastBreinAdres() {
    if (!f8EigenAan()) return null;   // 678/137
    const vers = Object.values(HB.per || {}).filter((h) => h && h.t && nu() - h.t <= K.HARTSLAG_VERS_MS);
    for (const h of vers.sort((a, b) => b.t - a.t)) {
      if (!h.gast || h.gast.mag !== true) continue;   // alleen het gast-brein (de F8), en alleen als het nu mag meerekenen
      const ip = (Array.isArray(h.adressen) ? h.adressen : []).find((a) => K.isThuisNet(String(a)));
      if (ip) return { ip, naam: h.naam || 'Het gast-brein' };
    }
    return null;
  }
  async function lokaalZet() {
    const r = $('artemisLokaalRegel'); if (!r) return null;
    if (!artemisGebruikt()) { r.textContent = ''; return null; }
    // 678 (24 nov, eigenaar): "de F8 alleen erbij als ik zelf met het lokale model wil praten". ARTEMIS denkt VANZELF (planner, beheer),
    // dus het gast-brein (de F8) wordt hier NOOIT meer als denkmodel doorgegeven -- ook niet als het zich meldt. ARTEMIS denkt met het
    // brein van het rek. Praten met de F8 gaat via het hoofdveld (de trap), alleen als jij iets vraagt.
    r.textContent = BreinV.antwoordt ? `Lokaal model: het brein draait op ${BreinV.telefoon || 'de brein-telefoon'}${BreinV.model ? ` (${BreinV.model.replace(/\.gguf$/, '')})` : ''}, via ARTEMIS.` : 'Lokaal model: het brein van het rek antwoordt nu niet. ARTEMIS probeert het vanzelf opnieuw te starten.';
    return null;
  }
  // 623c: het relay-ONDERWERP (jv+30, dat Veronica met de code van de rij al kent) EN het relay-ADRES in EEN POST aan de ARTEMIS-
  // console geven, zodat de eigenaar NIETS hoeft te plakken. Zonder het onderwerp kan ARTEMIS de relay-lijst niet lezen (de topic
  // is sha256(onderwerp) en de inhoud is ermee versleuteld). Alleen op deze computer (penguin.linux.test), alleen als de console
  // hier al gebruikt wordt, en alleen als Veronica het onderwerp echt heeft. Stil: de console toont zelf zijn bevestiging.
  async function relayZet() {
    if (!artemisGebruikt()) return null;
    const o = (S.ntfy && S.ntfy.onderwerp) || '';
    const a = RelayV.adres || '';
    // 678 (15 nov): ook de RIJ-CODE, zodat ARTEMIS de stem en het oor (poort 8082) en de motor kan lezen zonder dat iemand iets plakt.
    // Alleen naar de console op DEZE computer (artemisGebruikt); de console bewaart hem 600 en geeft hem nooit terug.
    const c = /^[A-Za-z0-9_-]{6,128}$/.test(String(S.code || '')) ? String(S.code) : '';
    // 678 (15 nov): welke telefoon het BREIN is (de rol in Veronica), zodat ARTEMIS daar llama-server kan starten. Alleen een toestel-id.
    const b = breinToestel();
    if (!o && !a && !c && !b) return null;
    const body = []; if (o) body.push('onderwerp=' + encodeURIComponent(o)); if (a) body.push('relay=' + encodeURIComponent(a)); if (c) body.push('code=' + encodeURIComponent(c)); if (b) body.push('brein=' + encodeURIComponent(b));
    const url = ARTEMIS_ADRES + 'relay-zet';
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 8000);
    try {
      const resp = await fetch(url, Object.assign({ method: 'POST', cache: 'no-store', signal: ab.signal,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.join('&') }, K.lnaOpties(url)));
      const reg = $('artemisLokaalRegel');
      if (reg && resp.ok) reg.textContent = ((await resp.text()).trim() + ' ' + (reg.textContent || '')).trim();
      return resp.ok;
    } catch (e) { return false; } finally { clearTimeout(klok); }
  }
  function tekenRekKnop() { if ($('rekVanzelfKnop')) $('rekVanzelfKnop').hidden = rekAan(); }

  // 564: ÉÉN dagelijkse telefoon. De eigenaar wijst zijn telefoon aan (het toestel-id in veronica-dagelijks-id, standaard leeg). Een
  // telefoon die op dagelijks staat maar NIET die id is (een werker die per ongeluk beheerder+dagelijks was) krijgt de roep
  // 'dagelijks' -- die zet hem terug op werker -- en Veronica meldt dat in één regel. Een werker stuurt zelf nooit iets naar buiten hiervoor.
  const dagelijksId = () => { try { return localStorage.getItem('veronica-dagelijks-id') || ''; } catch (e) { return ''; } };
  async function dagelijksCorrigeer(h) {
    if (!h || !h.id) return;
    const mag = dagelijksId();
    if (!mag) return;   // 678/390: niemand aangewezen = niets corrigeren (anders verloor de F8 zijn stand)
    const isAangewezen = String(h.id) === String(mag);
    // 639: een telefoon doet alleen mee als hij OF zelf zegt dagelijks te zijn, OF door Veronica als dagelijkse telefoon is aangewezen
    // (die laatste kan nog rol:'baas' melden omdat hij het zelf nog niet weet -- juist dan moet Veronica hem terugzetten).
    if (!h.dagelijks && !isAangewezen) return;
    if (isAangewezen) {
      // 639: dit IS de aangewezen dagelijkse telefoon (de F8). Meldt hij TOCH dat hij beheerder is (voorkeur 'kern' of rol 'baas',
      // omdat hij ooit de baas was), dan zag Veronica "de F8 is nu de baas". De F8 is NOOIT de baas (546/637). Stuur hem de roep
      // 'dagelijks' opnieuw: JARVIS 1.9.83+ haalt dan zijn beheerder-stand weg (zelfherstel), zodat een rektelefoon de hoofdtelefoon
      // wordt. Hoogstens eens per kwartier; een oudere F8 negeert de beheerder-strip (die moet eerst bijgewerkt worden).
      const beheerder = h.voorkeur === 'kern' || h.rol === 'baas';
      if (!beheerder) return;
      const vorig = DagBaasV[h.id] || 0;
      if (nu() - vorig < 15 * 60 * 1000) return;
      DagBaasV[h.id] = nu();
      const ok = await roepNaarId(h.id, { soort: 'dagelijks', van: 'veronica', id: mag });
      if (ok) { const naam = K.naamVan ? K.naamVan(h) : (h.naam || 'Een telefoon'); logRegel(`${naam} stond nog als beheerder terwijl hij de dagelijkse telefoon is; ik zet hem terug zodat een rektelefoon de hoofdtelefoon wordt.`); }
      return;
    }
    const ok = await roepNaarId(h.id, { soort: 'dagelijks', van: 'veronica', id: mag });
    if (ok) { const naam = K.naamVan ? K.naamVan(h) : (h.naam || 'Een telefoon'); meld(`${naam} stond op "dagelijkse telefoon"; teruggezet op werker (de dagelijkse telefoon is de F8).`); logRegel(`${naam}: dagelijks -> werker (maar één dagelijkse telefoon).`); }
  }

  // 562: de eigen SearXNG. Het adres staat alleen in deze browser (leeg = uit); Veronica draait OP de Chromebook, dus kan zij
  // http://127.0.0.1:8888/stats?format=json lezen en tonen welke zoekmachines blokkeren. Alleen een PRIVÉ adres mag (SearxBron).
  const searxBasis = () => { try { return localStorage.getItem('veronica-searxng') || ''; } catch (e) { return ''; } };
  async function searxKijk() {
    const r = $('searxRegel'); const bl = $('searxBlokkeert'); if (!r) return null;
    const S2 = window.SearxBron;
    const basis = searxBasis();
    if (!basis || !S2) { r.textContent = 'Eigen zoekmachine (SearXNG): nog geen adres ingesteld.'; if (bl) bl.textContent = ''; return null; }
    if (!S2.basisSchoon(basis)) { r.textContent = 'Dat adres kan niet: een eigen SearXNG hoort op een privé-adres (127.0.0.1, je eigen wifi of Tailscale).'; if (bl) bl.textContent = ''; return null; }
    const adres = S2.statsAdres(basis);
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 2500);
    try {
      const resp = await fetch(adres, { cache: 'no-store', signal: ab.signal });
      const json = await resp.json();
      const blok = S2.blokkerende(json);
      r.textContent = 'Eigen zoekmachine (SearXNG) draait. De telefoons gebruiken hem als eerste bron (als ze hem via Tailscale kunnen bereiken).';
      if (bl) bl.textContent = blok.length ? `Zoekmachines die nu blokkeren: ${blok.map((x) => `${x.naam} (${x.reden})`).join(', ')}.` : 'Geen zoekmachine blokkeert nu.';
      return true;
    } catch (e) {
      r.textContent = 'Eigen zoekmachine (SearXNG): ingesteld, maar niet te bereiken. Draait hij? In de Linux-terminal: "artemis-rek searxng".';
      if (bl) bl.textContent = '';
      return false;
    } finally { clearTimeout(klok); }
  }
  async function geefNtfy(t, st) {
    const b = st && st.brievenbus && st.brievenbus.waarde;
    const o = S.ntfy && S.ntfy.onderwerp;
    if (!b || !o || !S.code || !t || !t.jarvis || !window.Hartslag) return false;
    if (NtfyGeefV.mijnVan !== o) { NtfyGeefV.mijn = await window.Hartslag.vinger(o); NtfyGeefV.mijnVan = o; }
    if (b.onderwerp && b.vinger === NtfyGeefV.mijn) return false;
    if (nu() - (NtfyGeefV.per[t.adres] || 0) < 30 * 60000) return false;
    NtfyGeefV.per[t.adres] = nu();
    let ok = false;
    try {
      ok = (await haal(`${t.jarvis}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code },
        body: JSON.stringify({ soort: 'ntfy', van: 'veronica', ntfy: { onderwerp: o, aan: S.ntfy.aan !== false, stil: S.ntfy.stil } }) }, 3000)).ok;
    } catch (e) { ok = false; }
    if (ok) logRegel(`${t.naam} ${b.onderwerp ? 'gebruikte een andere brievenbus' : 'kende de brievenbus nog niet'}; ik gaf hem de mijne. Zijn hartslag komt nu bij mij aan.`);
    return ok;
  }
  // Een roep naar EEN telefoon (op zijn id) via de brievenbus. true = afgeleverd bij ntfy.
  // 522: alleenBrievenbus = niet via de postbus van een andere telefoon (een uitgezette JARVIS leest alleen de brievenbus).
  async function roepNaarId(id, roep, alleenBrievenbus) {
    if (Proef.blokkeert(`roep ${roep && roep.soort ? roep.soort : ''} naar een telefoon`)) return false;   // 568: proefstand stuurt niets
    if (!alleenBrievenbus && await doorgeefNaarId(id, roep)) return true;   // 514: eerst de postbus via een telefoon die wel antwoordt
    const o = S.ntfy && S.ntfy.onderwerp;
    if (!id || !o || !S.code || !window.Hartslag || volLokaal()) return false;
    if (await roepViaRelay(o, Object.assign({}, roep, { naar: id }), id)) return true;   // 529
    const v = await window.Hartslag.roepVerzoek(o, Object.assign({}, roep, { naar: id }), S.code, nu());
    if (!v) return false;
    try { return (await fetch(v.url, { method: 'POST', body: v.data, cache: 'no-store' })).ok; } catch (e) { return false; }
  }
  // 529: een roep via de relay, ALLEEN als die telefoon in zijn laatste hartslag zegt dat hij de relay gebruikt (anders leest hij
  // daar niet). true = de relay nam hem aan; false = gewoon de brievenbus nemen.
  async function roepViaRelay(o, roep, id) {
    const h = id && HB.per[id];
    if (!RelayV.adres || !h || h.relay !== true || !S.code || volLokaal() || roep.soort === 'relay') return false;
    const v = await window.Hartslag.roepVerzoek(o, roep, S.code, nu(), undefined, RelayV.adres);
    if (!v) return false;
    try { return (await fetch(v.url, { method: 'POST', body: v.data, cache: 'no-store' })).ok; } catch (e) { return false; }
  }
  // 529: het relay-adres naar een telefoon (via de brievenbus of het wifi), hoogstens eens per half uur per telefoon en alleen als
  // zijn hartslag zegt dat hij het nog niet (of nog wel, na uitzetten) gebruikt.
  async function geefRelay(h) {
    if (!h || !h.id || volLokaal()) return false;
    const wil = !!RelayV.adres;
    if (h.relay === wil) return false;
    const vorig = RelayV.gegeven[h.id];
    if (vorig && vorig.adres === RelayV.adres && nu() - vorig.t < RelayV.GEEF_MS) return false;
    RelayV.gegeven[h.id] = { adres: RelayV.adres, t: nu() };
    const ok = await roepNaarId(h.id, { soort: 'relay', van: 'veronica', adres: RelayV.adres }, true);
    if (ok) logRegel(wil ? `${h.naam || 'Een telefoon'} kreeg het adres van de relay; zijn hartslag en mijn roep gaan daarna eerst daarlangs.` : `${h.naam || 'Een telefoon'} hoorde dat de relay uit staat.`);
    return ok;
  }
  // 529: DE HARTSLAGEN VAN DE RELAY ophalen, elke vijftien seconden (548), met fetch (geen WebSocket: die valt buiten de poort van Local
  // Network Access en de vaste regel van Veronica is "alleen fetch"). Vijftien seconden is ruim binnen het gratis dagbudget van de relay
  // (5.760 verzoeken per dag). Een fout = even wachten (10 s tot 5 min); de brievenbus-stroom loopt er gewoon naast.
  async function relayStroom() {
    const o = S.ntfy && S.ntfy.onderwerp;
    if (!RelayV.adres || !o || volLokaal() || !window.Hartslag || RelayV.bezig || nu() < RelayV.wachtTot) return;
    RelayV.bezig = true;
    try {
      const topic = await window.Hartslag.onderwerp(o, 'hartslag');
      if (!topic) return;
      let r = null;
      try { r = await fetch(window.Hartslag.pollUrl(topic, RelayV.sinds || '3h', RelayV.adres), { cache: 'no-store' }); } catch (e) { r = null; }
      if (!r || !r.ok) { RelayV.open = false; RelayV.fouten += 1; RelayV.wachtTot = nu() + Math.min(300000, 10000 * 2 ** Math.min(5, RelayV.fouten)); return; }
      RelayV.open = true; RelayV.fouten = 0; RelayV.laatst = nu();
      for (const regel of (await r.text()).split('\n')) {
        if (!regel.trim()) continue;
        try { const m = JSON.parse(regel); if (m && typeof m.id === 'string' && /^[A-Za-z0-9]{1,20}$/.test(m.id)) RelayV.sinds = m.id; } catch (e) { continue; }
        await hartslagRegel(o, regel);
      }
    } finally { RelayV.bezig = false; }
  }
  // 667e: ARTEMIS-meldingen (bv. "telefoon klaargezet") op het eigen 'melding'-topic van de relay. ARTEMIS kan de console niet naar
  // buiten tonen (de extensie blokkeert lokale adressen), dus stuurt hij de uitkomst versleuteld naar de relay; Veronica leest hem
  // met DEZELFDE crypto (soort 'melding') en toont de laatste regel. Zelfde poort/gate als relayStroom (relay-adres + onderwerp).
  const ArtemisV = { sinds: '', bezig: false, laatsteT: 0, regel: '' };
  async function artemisMeldStroom() {
    const o = S.ntfy && S.ntfy.onderwerp;
    if (!RelayV.adres || !o || volLokaal() || !window.Hartslag || !window.Hartslag.leesMelding || ArtemisV.bezig) return;
    ArtemisV.bezig = true;
    try {
      const topic = await window.Hartslag.onderwerp(o, 'melding');
      if (!topic) return;
      let r = null;
      try { r = await fetch(window.Hartslag.pollUrl(topic, ArtemisV.sinds || '6h', RelayV.adres), { cache: 'no-store' }); } catch (e) { r = null; }
      if (!r || !r.ok) return;
      for (const regel of (await r.text()).split('\n')) {
        if (!regel.trim()) continue;
        try { const m = JSON.parse(regel); if (m && typeof m.id === 'string' && /^[A-Za-z0-9]{1,20}$/.test(m.id)) ArtemisV.sinds = m.id; } catch (e) { /* door */ }
        const d = await window.Hartslag.leesMelding(o, regel);
        if (d && d.tekst && d.t > ArtemisV.laatsteT) {
          ArtemisV.laatsteT = d.t; ArtemisV.regel = d.tekst;
          try { if (typeof meld === 'function') meld('ARTEMIS: ' + d.tekst); } catch (e) { /* alleen tonen */ }
          // 678/344: een melding over het pantser (een rol die naar een andere telefoon ging, of terug) zegt ze ook hardop -- alleen een verse
          if (/^Pantser: /.test(d.tekst) && Date.now() - d.t * (d.t < 1e12 ? 1000 : 1) < 15 * 60000) { try { spreek(d.tekst.slice(9), 'melding'); } catch (e) { /* alleen tonen */ } }
        }
      }
    } finally { ArtemisV.bezig = false; }
  }
  // ---- 624: HET PLOEGBORD (team-laag) -- Veronica = lid 'lokale-ai' ----
  // Veronica leest de ploeg-topic van de relay (eigen topic, zelfde versleuteling als de hartslag), vouwt de gebeurtenissen in tot
  // EEN bord (ploegpost.vouwIn) en toont de openstaande voorstellen met een keur-knop. Veronica kan zelf een deeltaak GEVEN. De
  // ongevaarlijke soorten keuren zichzelf goed (ploeg.js); alleen 'besturen' wacht op een tik hier. Niets gaat via het wifi of de
  // brievenbus -- alleen de relay, en alleen als die aanstaat.
  const PloegV = { bord: null, bezig: false };
  async function ploegStroom() {
    const o = S.ntfy && S.ntfy.onderwerp;
    if (!RelayV.adres || !o || volLokaal() || !window.Hartslag || !window.Ploegpost || PloegV.bezig) return;
    PloegV.bezig = true;
    try {
      const topic = await window.Hartslag.onderwerp(o, 'ploeg');
      if (!topic) return;
      let r = null;
      try { r = await fetch(window.Hartslag.pollUrl(topic, '3h', RelayV.adres), Object.assign({ cache: 'no-store' }, K.lnaOpties ? K.lnaOpties(RelayV.adres) : {})); } catch (e) { r = null; }
      if (!r || !r.ok) return;
      const evs = [];
      for (const regel of (await r.text()).split('\n')) {
        if (!regel.trim()) continue;
        const ev = await window.Hartslag.leesPloeg(o, regel);
        if (ev) evs.push(ev);
      }
      PloegV.bord = window.Ploegpost.vouwIn(evs, Date.now());
      tekenPloeg();
    } finally { PloegV.bezig = false; }
  }
  async function ploegPost(ev) {
    const o = S.ntfy && S.ntfy.onderwerp;
    if (!RelayV.adres || !o || !ev || !window.Hartslag) return false;
    const v = await window.Hartslag.ploegVerzoek(o, ev, undefined, RelayV.adres);
    if (!v) return false;
    try { const r = await fetch(v.url, Object.assign({ method: 'POST', body: v.data, headers: { 'Content-Type': 'application/json' } }, K.lnaOpties ? K.lnaOpties(v.url) : {})); return !!(r && r.ok); } catch (e) { return false; }
  }
  async function ploegGeef(naar, wat, soort) {
    if (!window.Ploegpost) return false;
    const ev = window.Ploegpost.gebeurtenis('geef', { van: 'lokale-ai', naar, wat, soort }, Date.now());
    const ok = !!ev && await ploegPost(ev);
    if (ok) setTimeout(() => ploegStroom().catch(() => {}), 900);
    return ok;
  }
  async function ploegKeur(id, besluit) {
    if (!window.Ploegpost) return false;
    const ev = window.Ploegpost.gebeurtenis('keur', { id: String(id), besluit: besluit === true }, Date.now());
    const ok = !!ev && await ploegPost(ev);
    if (ok) setTimeout(() => ploegStroom().catch(() => {}), 900);
    return ok;
  }
  const PLOEG_NAAM = { 'lokale-ai': 'Veronica', artemis: 'ARTEMIS', claude: 'Claude' };
  function ploegBlokEl() {
    let b = $('ploegBlok');
    if (b) return b;
    const waar = $('wieRekent'); if (!waar) return null;
    b = el('div'); b.id = 'ploegBlok'; b.hidden = true;
    b.appendChild(el('h3', '', 'Wie doet wat (team)'));
    const vs = el('div'); vs.id = 'ploegVoorstellen'; b.appendChild(vs);
    const td = el('ul', 'wieRekentLijst'); td.id = 'ploegTeDoen'; b.appendChild(td);
    waar.appendChild(b);
    b.addEventListener('click', (e) => {
      const kn = e.target && e.target.closest ? e.target.closest('button[data-ploegkeur]') : null;
      if (!kn || kn.disabled) return;
      const id = kn.dataset.ploegid; const goed = kn.dataset.ploegkeur === 'goed';
      kn.disabled = true;
      const regel = kn.closest('[data-vid]') ? kn.closest('[data-vid]').querySelector('.klein') : null;
      if (regel) regel.textContent = 'Bezig...';
      ploegKeur(id, goed).then((ok) => { if (regel) regel.textContent = ok ? (goed ? 'Goedgekeurd.' : 'Afgewezen.') : 'Kon niet keuren (relay?).'; if (!ok) kn.disabled = false; });
    });
    return b;
  }
  function tekenPloeg() {
    const b = ploegBlokEl(); if (!b) return;
    const bord = PloegV.bord; const nuT = Date.now();
    const open = (bord && window.Ploeg) ? window.Ploeg.openVoorstellen(bord, nuT) : [];
    const status = (bord && window.Ploeg) ? window.Ploeg.status(bord, nuT) : null;
    const bezig = status ? window.Ploeg.LEDEN.reduce((n, l) => n + (status[l] ? status[l].length : 0), 0) : 0;
    b.hidden = !bord || (!open.length && !bezig);
    if (b.hidden) return;
    // De openstaande voorstellen, elk met een keur-knop (alleen 'besturen'/'voorstel' komen hier -- de rest keurde zichzelf goed).
    const vak = $('ploegVoorstellen');
    const ids = new Set(open.map((v) => v.id));
    for (const k of [...vak.querySelectorAll('[data-vid]')]) if (!ids.has(k.dataset.vid)) k.remove();
    const er = new Set([...vak.querySelectorAll('[data-vid]')].map((k) => k.dataset.vid));
    for (const v of open) {
      if (er.has(v.id)) continue;
      const kaart = el('div', 'zsPaneel'); kaart.dataset.vid = v.id;
      kaart.appendChild(el('p', '', `${PLOEG_NAAM[v.van] || v.van} vraagt ${PLOEG_NAAM[v.naar] || v.naar}: ${v.wat || '(zonder omschrijving)'} (${v.soort})`));
      const ja = el('button', '', 'Goedkeuren'); ja.dataset.ploegkeur = 'goed'; ja.dataset.ploegid = v.id;
      const nee = el('button', 'tweede', 'Afwijzen'); nee.dataset.ploegkeur = 'af'; nee.dataset.ploegid = v.id;
      kaart.append(ja, nee, el('p', 'klein'));
      vak.appendChild(kaart);
    }
    // Wat er nu loopt of goedgekeurd klaarstaat, per lid.
    const regels = [];
    for (const lid of window.Ploeg.LEDEN) {
      const td = (window.Ploeg.teDoen(bord, lid, nuT) || []);
      for (const t of td) regels.push(el('li', 'rekentJa', `${PLOEG_NAAM[lid] || lid}: ${t.wat || t.soort} (van ${PLOEG_NAAM[t.van] || t.van})`));
    }
    if (typeof morphKinderen === 'function') morphKinderen($('ploegTeDoen'), regels); else { $('ploegTeDoen').textContent = ''; regels.forEach((r) => $('ploegTeDoen').appendChild(r)); }
  }
  async function zetRelayAdres(invoer) {
    const ruw = String(invoer || '').trim();
    const a = ruw ? (window.Hartslag && window.Hartslag.relayGeldig(ruw)) : '';
    if (ruw && !a) return { ok: false, zin: 'Dat adres kan niet: alleen https en eindigend op workers.dev (het adres dat de uitrol van de relay geeft).' };
    RelayV.adres = a || '';
    try { if (a) localStorage.setItem('veronica-relay', a); else localStorage.removeItem('veronica-relay'); } catch (e) { /* alleen voor nu */ }
    RelayV.gegeven = {}; RelayV.wachtTot = 0; RelayV.fouten = 0; RelayV.sinds = ''; RelayV.open = false;
    relayStroom().catch(() => {});
    let n = 0;
    for (const h of Object.values(HB.per)) if (h && h.id && await geefRelay(h)) n += 1;
    return { ok: true, zin: a ? `Relay aan. ${n ? `${n} ${n === 1 ? 'telefoon kreeg' : 'telefoons kregen'} het adres` : 'De telefoons krijgen het adres bij hun volgende hartslag'}; een JARVIS van voor 1.9.63 kent de relay nog niet en blijft de brievenbus gebruiken.` : 'Relay uit: alles gaat weer via de brievenbus.' };
  }
  const POSTBUS_RETRY_MS = 3 * 60 * 1000;   // 627: opnieuw proberen na drie minuten
  const POSTBUS_MAX = 5;                     // hoogstens vijf keer per adres (de ntfy-rem van 516 beschermt het dagbudget)
  async function geefPostbusViaBrievenbus(h) {
    const a = S.postbusVers;
    if (!h || !h.id || !K.adresVers(a) || !K.nogGeldig(a)) return false;
    // 627: NIET één keer en dan nooit meer. Een eerste levering kan stilletjes mislukken (Android zette de telefoon net stil, of de
    // directe-wifi-roep kwam aan maar JARVIS werd gepauzeerd voor hij hem verwerkte). Daarom bij HETZELFDE adres hoogstens
    // POSTBUS_MAX keer, met POSTBUS_RETRY_MS ertussen -- zodat de telefoon, zodra hij wakker blíjft, de code vanzelf krijgt zonder
    // nog een scan. Een nieuw adres begint opnieuw. Twee roepen vlak na elkaar blijven dus één roep (de tijdpoort).
    const v = VastV.gestuurd[h.id];
    if (v && v.adres === a && (v.n >= POSTBUS_MAX || (nu() - v.t) < POSTBUS_RETRY_MS)) return false;
    if (!(await roepNaarId(h.id, { soort: 'postbus', adres: a }))) return false;
    const n = (v && v.adres === a ? v.n : 0) + 1;
    VastV.gestuurd[h.id] = { adres: a, t: nu(), n };
    logRegel(`${h.naam || 'Een telefoon'} kreeg de verse koppelcode via de brievenbus${n > 1 ? ` (poging ${n})` : ''}. Hij kijkt nu zelf of er een nieuwe versie is.`);
    return true;
  }
  // 505: EEN MOTOR DIE VASTLIEP ZELF WEER OP GANG. JARVIS 1.9.47 probeert een mislukte download vanzelf opnieuw, maar een model dat
  // niet LAADT blijft op "fout" staan tot de motor uit en weer aan gaat. Ziet Veronica dat in een verse hartslag, dan stuurt ze
  // EEN roep "motor-aan" (die zet de motor opnieuw aan en wist de fout), hoogstens eens per drie uur per telefoon. Niet bij de
  // dagelijkse telefoon, niet als de motor uit staat (dan koos een mens of de telefoon zelf), en niet bij "te oud".
  const MotorHerstelV = { per: {}, ELKE_MS: 3 * 3600 * 1000 };
  function motorHerstelNodig(h, t) {
    const m = h && h.motor;
    if (!h || !h.id || h.dagelijks || !m || !m.aan || m.klaar || m.teOud || m.fase !== 'fout') return false;
    if (!h.t || (t || nu()) - h.t > K.HARTSLAG_VERS_MS) return false;
    return (t || nu()) - (MotorHerstelV.per[h.id] || 0) >= MotorHerstelV.ELKE_MS;
  }
  async function herstelMotor(h) {
    if (!motorHerstelNodig(h)) return false;
    if (breinHoudtMotorUit(h.id)) return false;   // 678/622: op de brein-telefoon rekent de eigen motor niet naast het brein
    MotorHerstelV.per[h.id] = nu();
    const ok = await roepNaarId(h.id, { soort: 'motor-aan', van: 'veronica' });
    logRegel(ok ? `${h.naam || 'Een telefoon'}: de eigen motor liep vast; ik heb hem opnieuw aangezet (via de brievenbus).`
      : `${h.naam || 'Een telefoon'}: de eigen motor liep vast, maar de brievenbus was niet te bereiken. Ik probeer het later.`);
    if (!ok) MotorHerstelV.per[h.id] = 0;
    return ok;
  }
  document.addEventListener('click', (e) => { if (e.target && e.target.id === 'mailPlakKnop') plakMail(($('mailPlak') || {}).value); });

  // ---- 501: DE MOTOR-INSTELLINGEN OP AFSTAND (motorinstel.js, byte-gelijk met JARVIS). Een paneel buiten de tegels (die worden
  // steeds opnieuw getekend). Bewaren = EEN roep 'motor-instel' met de code; lukt het wifi niet, dan gaat hij via de brievenbus (haal).
  // De dagelijkse telefoon krijgt hier geen knop: zijn eigen harde regels (495) gaan altijd voor.
  const InstV = { id: '', adres: '' };
  // 678 (stap 4): de ROL per telefoon vastleggen (window.Rekrollen -> opslag jarvis-rek-rollen, lokaal zoals de SSID->plek-tabel).
  // Alleen hier bewaard en getoond; ARTEMIS koppelt de rol per serienummer aan het toestel. "Gemeten wint van de gok": regel()
  // toont de passendheid (welk model de klasse trekt) met de gemeten tg128 ernaast -- geen verzonnen drempel.
  const RekRol = {
    s: (window.Rekrollen && window.Rekrollen.SLEUTEL) || 'jarvis-rek-rollen',
    lees() { try { return window.Rekrollen ? window.Rekrollen.lees(localStorage.getItem(this.s)) : {}; } catch (e) { return {}; } },
    rolVan(id) { try { return (window.Rekrollen && window.Rekrollen.rolVan(this.lees(), id)) || ''; } catch (e) { return ''; } },
    zet(id, rol) { try { if (!window.Rekrollen) return; localStorage.setItem(this.s, JSON.stringify(window.Rekrollen.zet(this.lees(), id, rol || null))); } catch (e) { /* alleen lokaal */ } },
    regel(id, cap, tps) { try { const r = this.rolVan(id); return (r && window.Rekrollen) ? window.Rekrollen.regel(r, cap || '', { tps: tps }) : 'geen rol gekozen'; } catch (e) { return ''; } },
  };
  function rolTps(h) { return h && h.motor && typeof h.motor.tps === 'number' ? h.motor.tps : undefined; }
  function openInstel(id, adres) {
    const h = HB.per[id];
    if (!h || !window.MotorInstel) return false;
    InstV.id = id; InstV.adres = adres;
    const i = window.MotorInstel.schoon(h.instel || {}, {});
    $('instelNaam').textContent = h.naam || 'deze telefoon';
    $('instelModel').value = i.model; $('instelGpu').checked = i.gpu; $('instelDraden').value = i.draden; $('instelContext').value = i.context;
    $('instelTemp').value = i.temp; $('instelDenk').value = i.denk; $('instelAccu').value = i.accuMin; $('instelWarmte').value = i.tempMax; $('instelLader').checked = i.alleenLader;
    $('instelStand').textContent = window.MotorInstel.zin(h.instel ? i : null);
    if ($('instelRol')) { $('instelRol').value = RekRol.rolVan(id); $('instelRolStand').textContent = RekRol.regel(id, h.klasse, rolTps(h)); }
    $('instelPaneel').hidden = false;
    return true;
  }
  function instelUitPaneel() {
    const n = (id) => Number($(id).value);
    return { model: $('instelModel').value, gpu: $('instelGpu').checked, draden: n('instelDraden'), context: n('instelContext'), temp: n('instelTemp'), denk: n('instelDenk'),
      accuMin: n('instelAccu'), tempMax: n('instelWarmte'), alleenLader: $('instelLader').checked };
  }
  async function stuurInstel(standaard) {
    const t = S.telefoons.find((x) => x.adres === InstV.adres);
    const doel = t && t.jarvis ? t.jarvis : InstV.adres;
    if (!S.code || !doel) { $('instelStand').textContent = 'Nog niet gekoppeld.'; return false; }
    const lijf = standaard ? { soort: 'motor-instel', standaard: true, van: 'veronica' } : { soort: 'motor-instel', instel: window.MotorInstel.schoon(instelUitPaneel(), {}), van: 'veronica' };
    let r = null;
    // 505: over het wifi alleen als de telefoon daar nu antwoordt; anders (gastnetwerk, oud adres) meteen via de brievenbus, op
    // zijn toestel-id. Zo hangt het niet aan een adres dat niets meer zegt.
    if (staat(InstV.adres).bereikbaar) {
      try { r = await haal(`${doel}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify(lijf) }, 3000); } catch (e) { r = null; }
    }
    if (!(r && r.ok) && InstV.id && await roepNaarId(InstV.id, lijf)) r = { ok: true, brievenbus: true };
    $('instelStand').textContent = r && r.ok ? (r.brievenbus ? 'Verstuurd via de brievenbus: de telefoon neemt het binnen een minuut over. Bij de volgende hartslag zie je het op de tegel.'
      : 'Verstuurd. Bij de volgende hartslag zie je het op de tegel.') : 'Dit kwam niet aan (geen wifi en geen brievenbus). Probeer het straks nog eens.';
    if (r && r.ok) logRegel(`Motor-instellingen ${standaard ? 'terug naar standaard' : 'verstuurd'} (${(HB.per[InstV.id] || {}).naam || 'telefoon'}).`);
    return !!(r && r.ok);
  }
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('button[data-instel-id]') : null;
    if (b) openInstel(b.dataset.instelId, b.dataset.instelAdres);
    const id = e.target && e.target.id;
    if (id === 'instelBewaar') stuurInstel(false).catch(() => {});
    if (id === 'instelStandaard') stuurInstel(true).catch(() => {});
    if (id === 'instelSluit') $('instelPaneel').hidden = true;
  });
  // 678: de AI-rol van een telefoon wisselen met een tik in de lijst "Wie rekent nu": geen -> volgende rol -> ... -> geen (lokaal vastgelegd, niets gaat naar de telefoon).
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-rol-wissel]') : null;
    if (!b || !window.Rekrollen) return;
    const id = b.dataset.rolWissel; const lijst = [''].concat(window.Rekrollen.namen());
    const nu_ = RekRol.rolVan(id); const volgende = lijst[(lijst.indexOf(nu_) + 1) % lijst.length];
    RekRol.zet(id, volgende);
    const h = HB.per[id] || {}; logRegel(`Rol ${volgende || 'gewist'} voor ${h.naam || 'telefoon'} (lokaal vastgelegd).`);
    tekenLive();
  });
  // 678 (stap 4): de rol opslaan zodra je 'm kiest (lokaal; los van de roep-gebaseerde "Bewaar").
  document.addEventListener('change', (e) => {
    if (!e.target || e.target.id !== 'instelRol') return;
    RekRol.zet(InstV.id, e.target.value);
    const h = HB.per[InstV.id] || {};
    $('instelRolStand').textContent = RekRol.regel(InstV.id, h.klasse, rolTps(h));
    logRegel(`Rol ${e.target.value || 'gewist'} voor ${h.naam || 'telefoon'} (lokaal vastgelegd).`);
  });

  // 492: "Zelftest nu": EEN roep 'zelftest' met de code. De telefoon kijkt alleen; de uitslag komt met de volgende meting.
  // 496: DE ZANDBAK (Veilig browsen, docs/veilig-browsen.md). Veronica onthoudt alleen WELKE telefoon de zandbak is (het adres, in
  // deze browser). Aanwijzen = EEN roep 'zandbak' met de code; de telefoon wist daarna zelf al zijn sleutels. Nooit de beheerder.
  const Zandbak = {
    SLEUTEL: 'veronica-zandbak',
    lijst() { try { const l = JSON.parse(localStorage.getItem(this.SLEUTEL) || '[]'); return Array.isArray(l) ? l.filter((a) => typeof a === 'string').slice(0, 8) : []; } catch (e) { return []; } },
    zet(l) { try { localStorage.setItem(this.SLEUTEL, JSON.stringify(l.slice(0, 8))); } catch (e) { /* alleen voor nu */ } },
  };
  async function maakZandbak(adres) {
    const t = S.telefoons.find((x) => x.adres === adres);
    if (!t || !t.jarvis || !S.code) return false;
    const st = meet(t.adres).status || {};
    if (t.kern || (st.rol && st.rol.waarde === 'baas') || (st.dagelijks && st.dagelijks.waarde)) { logRegel(`${t.naam} is een beheerder en wordt geen zandbak.`); return false; }
    let ok = false;
    try { ok = (await haal(`${t.jarvis}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'zandbak', van: 'veronica' }) }, 3000)).ok; } catch (e) { ok = false; }
    if (ok) { Zandbak.zet(Zandbak.lijst().filter((a) => a !== adres).concat([adres])); }
    logRegel(ok ? `${t.naam} is nu de zandbak. Hij doet niet meer mee en heeft alle sleutels van het systeem gewist.` : `${t.naam} antwoordt niet. Probeer het zo nog eens.`);
    tekenLive();
    return ok;
  }
  function zandbakKlaar(adres) {
    Zandbak.zet(Zandbak.lijst().filter((a) => a !== adres));
    logRegel('Zandbak uit de lijst. Tik op die telefoon in JARVIS op "Zandbak wissen"; daarna vraagt hij zelf om weer mee te doen.');
    tekenLive();
  }
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('button[data-zandbak]') : null;
    if (!b) return;
    if (b.dataset.zandbakDoe === 'maak') { const id = b.dataset.zandbak; vraagJa('Deze telefoon als zandbak gebruiken? Hij stopt met rekenen en wist alle sleutels van het systeem.', 'Ja, maak zandbak').then((ja) => { if (ja) maakZandbak(id).catch(() => {}); }); }
    else zandbakKlaar(b.dataset.zandbak);
  });
  // 497: OPSLAG OP KAARTJE (kaartje.js). Alleen niet-gevoelige kopieën; de koppelcode, het ntfy-onderwerp en het postbus-adres staan
  // in de lijst `verboden`, en de privé-hoek heeft hier geen knop. Een status-tik vraagt nooit om toestemming (dat kan alleen na een tik).
  const KaartjeL = window.Kaartje ? window.Kaartje.maak() : null;
  const kaartjeVerboden = () => [S.code, S.ntfy && S.ntfy.onderwerp, S.postbusVers, VastV.apk].filter((x) => typeof x === 'string' && x);
  function kaartjeGegevens(soort) {
    if (soort === 'logboek') return { soort, regels: S.log.map((x) => ({ t: x.t, zin: x.zin })) };
    if (soort === 'nachtproef') return { soort, regels: S.nachtlog };
    if (soort === 'overzicht') {
      const tijd = nu();
      return { soort, t: tijd, telefoons: S.telefoons.map((t) => ({ naam: t.naam, rol: K.rolZin(t, meet(t.adres).status, tijd) })), afnemers: S.afnemers };
    }
    if (soort === 'vertalingen') return { soort, concepten: S.nalees && Array.isArray(S.nalees.lijst) ? S.nalees.lijst.map((x) => ({ taakId: x.taakId, soort: x.soort, taal: x.taal, naam: x.naam, bron: x.bron, concept: x.concept })) : [] };
    return null;
  }
  // 522: wat intern bewaard werd toen het kaartje er niet was, verhuist vanzelf zodra het terug is.
  async function kaartjeTerug() {
    if (!KaartjeL || typeof KaartjeL.verhuisIntern !== 'function') return 0;
    const r = await KaartjeL.verhuisIntern();
    if (r.verhuisd) logRegel(`Het kaartje is terug: ${r.verhuisd} ${r.verhuisd === 1 ? 'bestand' : 'bestanden'} van intern naar het kaartje gezet.`);
    return r.verhuisd;
  }
  async function tekenKaartje() {
    if (!KaartjeL || !$('kaartjeStatus')) return;
    const st = await KaartjeL.status();
    if (st === 'aanwezig') await kaartjeTerug().catch(() => 0);
    $('kaartjeStatus').textContent = window.Kaartje.STATUSZIN[st] || st;
    try { $('kaartjeRuimte').textContent = window.Kaartje.ruimteZin(await KaartjeL.ruimte()); } catch (e) { $('kaartjeRuimte').textContent = ''; }
    if ($('kaartjeKast')) $('kaartjeKast').textContent = KastV.zin;
    $('kaartjeToestemming').hidden = st !== 'toestemming-nodig';
    $('kaartjeKies').hidden = st === 'geen-api';
    $('kaartjeBewaar').hidden = st !== 'aanwezig';
    const l = st === 'aanwezig' ? await KaartjeL.lijst() : { namen: [] };
    $('kaartjeLijst').replaceChildren(...l.namen.slice(0, 20).map((n) => el('li', '', n)));
  }
  const kaartjeZin = (r) => (r.ok ? '' : window.Kaartje.FOUTZIN[r.fout] || 'Dat lukte niet.');
  document.addEventListener('click', async (e) => {
    const t = e.target;
    if (!t || !KaartjeL) return;
    if (t.id === 'kaartjeKies') { const r = await KaartjeL.kies(); $('kaartjeMelding').textContent = r.ok ? 'Map gekozen.' : kaartjeZin(r); await tekenKaartje(); }
    else if (t.id === 'kaartjeToestemming') { const r = await KaartjeL.vraagToestemming(); $('kaartjeMelding').textContent = r.ok ? 'Toestemming gegeven.' : kaartjeZin(r); await tekenKaartje(); }
    else if (t.id === 'kaartjeKijk') { await tekenKaartje(); $('kaartjeMelding').textContent = `Opnieuw gekeken om ${new Date().toLocaleTimeString('nl-NL')}: de stand in dit vak is van nu.`; }
    else if (t.dataset && t.dataset.kaartje) {
      const r = await KaartjeL.schrijf(t.dataset.kaartje, kaartjeGegevens(t.dataset.kaartje), kaartjeVerboden(), nu());
      $('kaartjeMelding').textContent = r.ok ? (r.plek === 'kaartje' ? `Bewaard op het kaartje: ${r.naam}.` : `Bewaard (intern): ${r.naam}. ${r.zin || ''}`.trim()) : kaartjeZin(r);
      await tekenKaartje();
    }
  });
  setTimeout(() => { tekenKaartje().catch(() => {}); }, 1500);
  // 498: NUL HANDELINGEN. Is de toestemming verlopen, dan vraagt Veronica hem bij de EERSTVOLGENDE tik ergens op de pagina (een
  // browser vraagt het alleen na een tik); een geinstalleerde Veronica krijgt hem zo meestal blijvend.
  document.addEventListener('pointerdown', () => {
    if (!KaartjeL) return;
    KaartjeL.status().then((st) => { if (st === 'toestemming-nodig') return KaartjeL.vraagToestemming().then(() => tekenKaartje()); return null; }).catch(() => {});
  }, { capture: true });
  // 498: elke dag vanzelf een kopie van het logboek en de nachtproef (op het kaartje, of intern als het er niet is).
  const KAARTJE_DAG = 'veronica-kaartje-dag';
  async function kaartjeDagTik() {
    if (!KaartjeL) return;
    const vandaag = new Date(nu()).toISOString().slice(0, 10);
    let laatste = null;
    try { laatste = localStorage.getItem(KAARTJE_DAG); } catch (e) { laatste = null; }
    await kaartjeTerug().catch(() => 0);   // 522
    if (laatste === vandaag) return;
    const a = await KaartjeL.schrijf('logboek', kaartjeGegevens('logboek'), kaartjeVerboden(), nu());
    if (S.nachtlog.length) await KaartjeL.schrijf('nachtproef', kaartjeGegevens('nachtproef'), kaartjeVerboden(), nu());
    if (a.ok) { try { localStorage.setItem(KAARTJE_DAG, vandaag); } catch (e) { /* morgen opnieuw */ } }
  }
  // 498: DE UITDEELKAST. Telefoons kunnen het kaartje niet zelf lezen; Veronica deelt uit over het EIGEN wifi (poort 8080, met de
  // code). Een model dat een werker vraagt: van het kaartje naar die telefoon, of eerst van een telefoon die hem al heeft naar het
  // kaartje. Wat een telefoon aanbiedt (een logboek): naar het kaartje (of intern), daarna mag de telefoon zijn kopie wissen.
  // Een ding tegelijk. Grote bestanden ALLEEN met het kaartje; geen server, geen postbus, geen internet.
  const KastV = { bezig: false, zin: '' };
  const kastVan = (t) => { const k = (meet(t.adres).status || {}).kast; return k && k.waarde && nu() - k.t <= K.MAX_LEEFTIJD_MS * 6 ? k.waarde : null; };
  async function kastTik() {
    if (!KaartjeL || KastV.bezig || !S.code) return;
    KastV.bezig = true;
    try {
      const kaartje = await KaartjeL.status() === 'aanwezig';
      for (const t of S.telefoons) {
        const k = kastVan(t);
        // 503: de kast werkt ALLEEN als Veronica de telefoon direct over het wifi bereikt. Op een gastnetwerk niet: dan zeggen we dat,
        // en een model haalt de telefoon gewoon zelf (op wifi, aan de lader). Logboeken blijven dan op de telefoon.
        if (!k && !staat(t.adres).bereikbaar && hartslagVers(t)) { KastV.zin = `Geen directe wifi-verbinding met ${t.naam}: de kast slaat hem over. Een model haalt hij zelf (wifi en lader); zijn logboeken blijven op de telefoon.`; continue; }
        if (!k || !t.jarvis || zandbakNu(t)) continue;
        // 1. het aanbod (klein: een logboek): naar het kaartje of intern, dan "klaar".
        for (const a of k.aanbod) {
          if (a.bytes > 20e6) continue;
          let tekst = null;
          try { const res = await haal(`${t.jarvis}/jarvis/kast/uit/${encodeURIComponent(a.naam)}`, { headers: { 'X-Koppelcode': S.code } }, 30000); if (res.ok) tekst = await res.text(); } catch (e) { tekst = null; }
          if (tekst === null) { KastV.zin = `Geen directe wifi-verbinding met ${t.naam}; de kast probeert het later. Een model haalt hij zelf.`; continue; }
          const w = await KaartjeL.schrijf('jarvis-logboek', tekst, kaartjeVerboden(), nu(), S.telefoons.indexOf(t) + 1);
          if (w.ok) { try { await haal(`${t.jarvis}/jarvis/kast/klaar?naam=${encodeURIComponent(a.naam)}`, { method: 'POST', headers: { 'X-Koppelcode': S.code } }, 5000); } catch (e) { /* volgende keer */ } }
          KastV.zin = w.ok ? `Logboek van ${t.naam} bewaard (${w.plek === 'kaartje' ? 'op het kaartje' : 'intern'}).` : kaartjeZin(w);
        }
        // 2. een model dat deze telefoon vraagt.
        for (const v of k.vraag) {
          if (!kaartje) { KastV.zin = `${t.naam} zoekt een model; zonder kaartje haalt hij het zelf.`; continue; }
          if (!(await KaartjeL.kastHeeft(v.naam, v.bytes))) {
            const bron = S.telefoons.find((x) => x !== t && x.jarvis && (kastVan(x) || { heeft: [] }).heeft.some((h) => h.naam === v.naam && h.sha256 === v.sha256));
            if (!bron) { KastV.zin = `${t.naam} zoekt een model dat nog niemand in huis heeft; hij haalt het zelf.`; continue; }
            KastV.zin = `Het model van ${bron.naam} gaat naar het kaartje (${window.Kaartje.grootte(v.bytes)}).`;
            let res = null;
            try { res = await haal(`${bron.jarvis}/jarvis/kast/uit/${encodeURIComponent(v.naam)}`, { headers: { 'X-Koppelcode': S.code } }, 60 * 60 * 1000); } catch (e) { res = null; }
            if (!res || !res.ok || !res.body) { KastV.zin = `${bron.naam} gaf het model niet; later nog eens.`; continue; }
            const w = await KaartjeL.kastSchrijfStroom(v.naam, res.body, v.bytes);
            if (!w.ok) { KastV.zin = kaartjeZin(w); continue; }
          }
          const f = await KaartjeL.kastBestand(v.naam);
          if (!f) continue;
          KastV.zin = `Het model gaat van het kaartje naar ${t.naam} (${window.Kaartje.grootte(v.bytes)}).`;
          let ok = false;
          try { const res = await haal(`${t.jarvis}/jarvis/kast/in?soort=model&naam=${encodeURIComponent(v.naam)}&sha256=${v.sha256}`, { method: 'POST', headers: { 'X-Koppelcode': S.code, 'Content-Type': 'application/octet-stream' }, body: f }, 60 * 60 * 1000); ok = res.ok; } catch (e) { ok = false; }
          KastV.zin = ok ? `${t.naam} heeft het model van het kaartje gekregen; hij rekent het zelf na.` : `Geen directe wifi-verbinding met ${t.naam}: het model gaat niet via de kast. Hij haalt het zelf (wifi en lader).`;
          logRegel(KastV.zin);
        }
      }
    } finally { KastV.bezig = false; tekenKaartje().catch(() => {}); }
  }
  // ---- 544 (Klus B): DE GEHEUGEN-TELEFOON (geheugentel.js) ----
  // Welke rektelefoon het is, rekent Veronica met DEZELFDE regel uit als de telefoons zelf (uit de verse hartslagen). Een mens kan er
  // een aanwijzen (de knop bij de tegel); leeg = weer vanzelf. Veronica:
  //  - toont het in een zin op Live;
  //  - laat het ALGEMENE zoeken eerst in zijn zoekvoorraad kijken (zoekVoorraadV; privé-zoeken nooit);
  //  - zet het geheugen van Mijn-AI erop, alleen VERSLEUTELD met de sleutel van de hoek (privepost.js), alleen over het wifi;
  //  - zet er elke nacht (2-5 uur) een kopie van op het kaartje, opnieuw versleuteld met een sleutel die alleen in deze browser staat
  //    (niet uit te lezen; terugzetten kan dus alleen hier). Modelbestanden gaan naar de kast op het kaartje, als ze er nog niet zijn.
  const GeheugenV = { id: null, gekozen: (() => { try { return localStorage.getItem('veronica-geheugen-gekozen') || null; } catch (e) { return null; } })(), nachtDag: (() => { try { return localStorage.getItem('veronica-geheugen-nacht') || ''; } catch (e) { return ''; } })(), zin: '', bezig: false };
  function geheugenHarten() { return Object.values(HB.per).filter((h) => h && h.t && nu() - h.t <= K.HARTSLAG_VERS_MS); }
  function geheugenNu() {
    if (!window.GeheugenTel) return null;
    const harten = geheugenHarten();
    GeheugenV.id = window.GeheugenTel.kies(harten, { nu: nu(), gekozen: GeheugenV.gekozen, huidige: GeheugenV.id });
    // Een telefoon die zelf zegt dat hij het is (hartslag geheugen: true) wint van onze berekening als die anders uitkomt: hij heeft de
    // bewaarplek open, en daar staat het.
    const zegtZelf = harten.find((h) => h.geheugen === true);
    if (zegtZelf) GeheugenV.id = zegtZelf.id;
    GeheugenV.zin = window.GeheugenTel.zin(GeheugenV.id, harten, null);
    const tel = GeheugenV.id ? S.telefoons.find((t) => t.id === GeheugenV.id || (meet(t.adres).status && meet(t.adres).status.toestel && meet(t.adres).status.toestel.id === GeheugenV.id)) : null;
    return { id: GeheugenV.id, tel: tel && tel.jarvis && staat(tel.adres).bereikbaar ? tel : null, harten };
  }
  function tekenGeheugen() {
    const p = $('geheugenZin');
    if (!p || !window.GeheugenTel) return;
    const g = geheugenNu();
    const harten = g ? g.harten : [];
    p.hidden = !harten.length;
    p.textContent = GeheugenV.zin + (GeheugenV.gekozen ? ' (gekozen)' : '') + (g && g.id && !g.tel ? ' Geen directe wifi-verbinding: de kopie op het kaartje en de zoekvoorraad wachten.' : '');
  }
  async function kiesGeheugen(id) {
    GeheugenV.gekozen = id || null;
    try { if (id) localStorage.setItem('veronica-geheugen-gekozen', id); else localStorage.removeItem('veronica-geheugen-gekozen'); } catch (e) { /* alleen voor nu */ }
    for (const t of S.telefoons) if (t.id) roepNaarId(t.id, { soort: 'geheugen-kies', id: id || '' });
    logRegel(id ? 'De geheugen-telefoon is nu een keuze. De telefoons nemen het over bij hun volgende ronde.' : 'De geheugen-telefoon wordt weer vanzelf gekozen.');
    tekenGeheugen();
  }
  function zoekVoorraadV() {
    const G = window.GeheugenTel;
    if (!G) return null;
    const adres = (bron, term, taal) => { const g = geheugenNu(); return g && g.tel && S.code ? `${g.tel.jarvis}/jarvis/kast/bewaar/zoekcache/${G.zoekNaam(`${bron}:${taal}`, term)}` : null; };
    return {
      lees: async (bron, term, taal) => {
        const url = adres(bron, term, taal);
        if (!url || volLokaal()) return null;
        const r = await haal(url, { headers: { 'X-Koppelcode': S.code } }, 4000);
        if (!r.ok) return null;
        const d = await r.json();
        return d && nu() - Number(d.t) <= G.ZOEK_GELDIG_MS && Array.isArray(d.resultaten) ? d : null;
      },
      schrijf: async (bron, term, taal, resultaten) => {
        const url = adres(bron, term, taal);
        if (!url || volLokaal()) return;
        await haal(url, { method: 'POST', headers: { 'X-Koppelcode': S.code, 'Content-Type': 'application/json' }, body: JSON.stringify({ bron, taal, t: nu(), resultaten }) }, 6000);
      },
    };
  }
  // De sleutel van de nachtkopie: AES-GCM, gemaakt in deze browser, NIET uit te lezen (extractable: false), bewaard in de eigen
  // database van de hoek. Hij verlaat deze Chromebook nooit.
  async function nachtSleutel() {
    let k = null;
    try { k = await PriveOpslag.lees('nachtkopie-sleutel'); } catch (e) { k = null; }
    if (k) return k;
    k = await window.crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await PriveOpslag.schrijf('nachtkopie-sleutel', k);
    return k;
  }
  async function versleutelVoorKaartje(bytes) {
    const k = await nachtSleutel();
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, bytes));
    const uit = new Uint8Array(6 + 12 + ct.length);
    uit.set(new TextEncoder().encode('VNK1:\n'), 0); uit.set(iv, 6); uit.set(ct, 18);
    return uit;
  }
  // Het geheugen van Mijn-AI naar de geheugen-telefoon: versleuteld met de sleutel van de hoek (dezelfde als "Praat met de rij").
  // Zonder gekoppelde hoek, zonder wifi of met Vol lokaal: niets.
  async function priveGeheugenNaarTelefoon(tel) {
    if (volLokaal() || typeof PrivePost === 'undefined' || !window.PriveHoek) return 'overgeslagen';
    await laadPriveMotorSleutel();
    if (!PriveMotorSleutel.waarde) return 'geen-sleutel';
    if (PrivePostV.van !== PriveMotorSleutel.waarde) { PrivePostV.post = await PrivePost.afleiden(PriveMotorSleutel.waarde); PrivePostV.van = PriveMotorSleutel.waarde; }
    let inhoud = null;
    try { const st = await PriveOpslag.lees('store'); inhoud = st ? JSON.stringify(window.PriveHoek.leesStore(st)) : null; } catch (e) { inhoud = null; }
    if (!inhoud) return 'leeg';
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, PrivePostV.post.sleutel, new TextEncoder().encode(inhoud)));
    const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
    const lijf = `${window.GeheugenTel.VERSLEUTELD_MERK}${b64(iv)}.${b64(ct)}`;
    const r = await haal(`${tel.jarvis}/jarvis/kast/bewaar/geheugen/mijn-ai.enc`, { method: 'POST', headers: { 'X-Koppelcode': S.code, 'Content-Type': 'application/octet-stream' }, body: lijf }, 30000);
    return r.ok ? 'bewaard' : 'mislukt';
  }
  async function geheugenNachtTik(dwing) {
    if (!window.GeheugenTel || GeheugenV.bezig || !S.code || !KaartjeL) return null;
    const wanneer = window.GeheugenTel.nachtKopieNu(nu(), GeheugenV.nachtDag);
    if (!dwing && !wanneer.nu) return null;
    const g = geheugenNu();
    if (!g || !g.tel) return null;
    GeheugenV.bezig = true;
    const tel = g.tel; let aantal = 0; let mis = 0;
    try {
      const prive = await priveGeheugenNaarTelefoon(tel).catch(() => 'mislukt');
      const r = await haal(`${tel.jarvis}/jarvis/kast/bewaard`, { headers: { 'X-Koppelcode': S.code } }, 8000);
      if (!r.ok) return null;
      const lijst = await r.json();
      const kaartje = await KaartjeL.status() === 'aanwezig';
      for (const soort of ['geheugen', 'kennisboek', 'zoekcache', 'modellen']) {
        for (const b of (Array.isArray(lijst && lijst[soort]) ? lijst[soort] : [])) {
          if (!window.GeheugenTel.goedeNaam(b.naam)) continue;
          if (soort === 'modellen') {
            // Een model is groot: alleen naar de kast op het kaartje, en alleen als het er nog niet staat. Het blijft wat het was
            // (openbaar en nagerekend met zijn sha256); de telefoon die hem nodig heeft rekent hem zelf na.
            if (!kaartje || await KaartjeL.kastHeeft(b.naam, b.bytes)) continue;
            const res = await haal(`${tel.jarvis}/jarvis/kast/bewaar/modellen/${encodeURIComponent(b.naam)}`, { headers: { 'X-Koppelcode': S.code } }, 60 * 60 * 1000).catch(() => null);
            const w = res && res.ok && res.body ? await KaartjeL.kastSchrijfStroom(b.naam, res.body, b.bytes) : { ok: false };
            if (w.ok) aantal += 1; else mis += 1;
            continue;
          }
          if (!kaartje || b.bytes > window.GeheugenTel.SOORTEN[soort].max) continue;
          const res = await haal(`${tel.jarvis}/jarvis/kast/bewaar/${soort}/${encodeURIComponent(b.naam)}`, { headers: { 'X-Koppelcode': S.code } }, 5 * 60 * 1000).catch(() => null);
          if (!res || !res.ok) { mis += 1; continue; }
          const dicht = await versleutelVoorKaartje(new Uint8Array(await res.arrayBuffer()));
          const naam = `nacht-${soort}-${b.naam}.vnk`;
          const w = await KaartjeL.kastSchrijfStroom(naam, new Blob([dicht]).stream(), dicht.length);
          if (w.ok) aantal += 1; else mis += 1;
        }
      }
      GeheugenV.nachtDag = wanneer.dag;
      try { localStorage.setItem('veronica-geheugen-nacht', wanneer.dag); } catch (e) { /* dan morgen opnieuw */ }
      const zin = !kaartje ? `De geheugen-telefoon is nagekeken; zonder kaartje is er geen nachtkopie gemaakt.`
        : `Nachtkopie van de geheugen-telefoon: ${aantal} bestand${aantal === 1 ? '' : 'en'} versleuteld op het kaartje${mis ? `, ${mis} lukte niet (volgende nacht opnieuw)` : ''}.${prive === 'bewaard' ? ' Het geheugen van Mijn-AI staat versleuteld op de geheugen-telefoon.' : ''}`;
      logRegel(zin);
      return { aantal, mis, prive };
    } finally { GeheugenV.bezig = false; }
  }
  setInterval(() => { kaartjeDagTik().catch(() => {}); kastTik().catch(() => {}); geheugenNachtTik().catch(() => {}); kluisNachtTik().catch(() => {}); tekenGeheugen(); }, 2 * 60 * 1000);
  setTimeout(() => { kaartjeDagTik().catch(() => {}); }, 20 * 1000);
  async function vraagZelftest(adres) {
    const t = S.telefoons.find((x) => x.adres === adres);
    if (!t || !t.jarvis || !S.code) return false;
    let ok = false;
    try { ok = (await haal(`${t.jarvis}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'zelftest', van: 'veronica' }) }, 3000)).ok; } catch (e) { ok = false; }
    logRegel(ok ? `${t.naam} doet de zelftest. Over een halve minuut staat de uitslag op de tegel.` : `${t.naam} antwoordt niet. Probeer het zo nog eens.`);
    return ok;
  }
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('button[data-zelftest]') : null;
    if (b) vraagZelftest(b.dataset.zelftest).catch(() => {});
  });

  // 485: SAMENWERKEN op trede 1. De voorstellen van de AI-kern op de baas; een tik stuurt EEN oordeel (/jarvis/roep, soort 'voorstel',
  // met de code). Goedkeuren legt het alleen vast: er wordt niets vanzelf uitgevoerd (dat is trede 2, en die staat dicht).
  const SamenV = { verstuurd: {} };
  const TOKENPRIJS_SLEUTEL = 'veronica-tokenprijs';
  function leesTokenprijsOpslag() { try { return localStorage.getItem(TOKENPRIJS_SLEUTEL); } catch (e) { return null; } }
  function tekenSamenwerken() {
    const blok = $('samenBlok');
    if (!blok) return;
    const s = S.samen;
    blok.hidden = !s && !S.afnemers;
    if (blok.hidden) return;
    $('samenTrede').textContent = s ? K.TREDE_ZIN[s.trede] : '';
    $('samenAfnemers').textContent = S.afnemers && window.Afnemers ? window.Afnemers.zin(S.afnemers) : '';
    // 495: LOKAAL EERST -- hoeveel er op de Gemma's in huis gedaan is, en wat dat ongeveer scheelt (prijs: zelf instellen).
    $('samenLokaal').textContent = S.afnemers && window.Afnemers ? window.Afnemers.bespaardZin(S.afnemers, K.leesTokenprijs(leesTokenprijsOpslag())) : '';
    const tpv = $('tokenprijsVeld');
    if (tpv && document.activeElement !== tpv) tpv.value = String(K.leesTokenprijs(leesTokenprijsOpslag())).replace('.', ',');
    $('samenKennis').textContent = s && s.kennisboek !== null ? `Kennisboek: ${s.kennisboek} ${s.kennisboek === 1 ? 'regel' : 'regels'} (de vaste woorden en regels die elke telefoon meekrijgt).` : '';
    const lijst = (s ? s.voorstellen : []).filter((v) => !SamenV.verstuurd[v.id]);
    const vak = $('samenLijst');
    const nieuw = new Set(lijst.map((v) => v.id));
    for (const k of [...vak.querySelectorAll('[data-voorstel]')]) if (!nieuw.has(k.dataset.voorstel)) k.remove();
    const er = new Set([...vak.querySelectorAll('[data-voorstel]')].map((k) => k.dataset.voorstel));
    for (const v of lijst) {
      if (er.has(v.id)) continue;
      const kaart = el('div', 'zsPaneel'); kaart.dataset.voorstel = v.id;
      kaart.appendChild(el('h3', '', `Voorstel van ${v.klant}: ${v.titel || '(zonder titel)'}`));
      kaart.appendChild(el('p', '', v.tekst));
      const ja = el('button', '', 'Goedkeuren'); ja.dataset.samen = 'goed';
      const nee = el('button', '', 'Afwijzen'); nee.dataset.samen = 'af';
      kaart.append(ja, nee, el('p', 'klein'));
      vak.appendChild(kaart);
    }
    if (!lijst.length && !vak.querySelector('.samenLeeg')) vak.appendChild(el('p', 'tBron samenLeeg', 'Geen voorstellen die op jou wachten.'));
    if (lijst.length) for (const x of [...vak.querySelectorAll('.samenLeeg')]) x.remove();
  }
  // 494: EEN NIEUWE TELEFOON TOELATEN vanaf de Chromebook. De nieuwe telefoon vroeg het zelf via Bluetooth; hier staat dezelfde vraag
  // als op de baas, met het getal. "Laat toe" = EEN roep 'nieuw-koppel' met de code; de baas geeft dan pas het koppelpakket.
  const NkV = { verstuurd: {} };
  function tekenNieuwKoppel() {
    const vak = $('nieuwKoppelBlok');
    if (!vak) return;
    const lijst = (S.nieuwKoppel || []).filter((w) => !NkV.verstuurd[w.id]);
    vak.hidden = !lijst.length;
    morphKinderen($('nieuwKoppelLijst'), lijst.map((w) => {
      const k = el('div', 'nkKaart');
      k.dataset.nk = w.id;
      k.appendChild(el('p', '', `${w.wie} wil meedoen. Staat op die telefoon het getal ${w.getal}? Dan: Laat toe.`));
      const ja = el('button', '', 'Laat toe'); ja.dataset.nkBesluit = 'ja';
      const nee = el('button', 'tweede', 'Niet'); nee.dataset.nkBesluit = 'nee';
      k.append(ja, nee, el('p', 'klein', ''));
      return k;
    }));
  }
  async function stuurNieuwKoppel(kaart, besluit) {
    const id = kaart.dataset.nk;
    const zin = kaart.querySelector('p.klein');
    const kern = kernNu();
    if (!kern || !S.code) { zin.textContent = 'Geen baas-telefoon bereikbaar. Tik op de baas zelf op OK.'; return; }
    zin.textContent = 'Even...';
    try {
      const r = await haal(`${kern}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'nieuw-koppel', van: 'veronica', id, besluit }) }, 4000);
      if (!r.ok) { zin.textContent = `De baas-telefoon gaf ${r.status}. Probeer het nog eens.`; return; }
      NkV.verstuurd[id] = besluit;
      logRegel(besluit === 'ja' ? 'Nieuwe telefoon toegelaten. Hij koppelt nu zelf en richt zich in.' : 'Nieuwe telefoon niet toegelaten.');
      tekenNieuwKoppel();
    } catch (e) { zin.textContent = 'De baas-telefoon antwoordt niet. Tik op de baas zelf op OK.'; }
  }
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('button[data-nk-besluit]') : null;
    if (b) stuurNieuwKoppel(b.closest('[data-nk]'), b.dataset.nkBesluit).catch(() => {});
  });
  async function stuurVoorstelOordeel(kaart, besluit) {
    const id = kaart.dataset.voorstel;
    const zin = kaart.querySelector('p.klein');
    const kern = kernNu();
    if (!kern || !S.code) { zin.textContent = 'Geen baas-telefoon bereikbaar. Probeer het straks nog eens.'; return; }
    zin.textContent = 'Even...';
    try {
      const r = await haal(`${kern}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'voorstel', van: 'veronica', id, besluit }) }, 4000);
      if (!r.ok) { zin.textContent = `De baas-telefoon gaf ${r.status}. Probeer het nog eens.`; return; }
      SamenV.verstuurd[id] = besluit;
      logRegel(`Voorstel ${besluit === 'goed' ? 'goedgekeurd' : 'afgewezen'}. Er wordt niets vanzelf uitgevoerd.`);
      kaart.remove();
      tekenSamenwerken();
    } catch (e) { zin.textContent = 'De baas-telefoon antwoordt niet. Probeer het straks nog eens.'; }
  }
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('button[data-samen]') : null;
    if (b) stuurVoorstelOordeel(b.closest('[data-voorstel]'), b.dataset.samen);
  });

  // 483: NALEZEN. De baas leest de concepten uit de postbus (stand.json, achter de code); een tik hier stuurt EEN oordeel naar de
  // baas (/jarvis/roep, soort 'oordeel', met de code). De baas legt het in de brievenbus; de server beslist als hij wakker is.
  const NaleesV = { verstuurd: {} };
  const SOORT_NAAM = { vertaal: 'Vertaling', keuring: 'Tekstkeuring', bord: 'Bordfoto', buurtpin: 'Buurtpin' };
  const TAAL_NAAM = { en: 'Engels', de: 'Duits' };
  function tekenNalees() {
    const blok = $('naleesBlok');
    if (!blok) return;
    const n = S.nalees;
    blok.hidden = !n;
    if (!n) return;
    const lijst = n.lijst.filter((x) => !NaleesV.verstuurd[x.taakId]);
    $('naleesZin').textContent = lijst.length ? `${lijst.length} ${lijst.length === 1 ? 'concept wacht' : 'concepten wachten'} op jou.`
      : `Niets om na te lezen.${n.verstuurd ? ` ${n.verstuurd} ${n.verstuurd === 1 ? 'oordeel ligt' : 'oordelen liggen'} klaar voor de server.` : ''}`;
    const vak = $('naleesLijst');
    const open = new Set([...vak.querySelectorAll('[data-taak]')].map((k) => k.dataset.taak));
    const nieuw = new Set(lijst.map((x) => x.taakId));
    for (const k of [...vak.querySelectorAll('[data-taak]')]) if (!nieuw.has(k.dataset.taak)) k.remove();
    for (const x of lijst) {
      if (open.has(x.taakId)) continue;   // een kaart waar je misschien in typt, laten staan
      const kaart = el('div', 'zsPaneel'); kaart.dataset.taak = x.taakId;
      kaart.appendChild(el('h3', '', `${SOORT_NAAM[x.soort] || x.soort}${x.taal ? ` naar het ${TAAL_NAAM[x.taal]}` : ''}: ${x.naam}`));
      const bron = el('details'); bron.appendChild(el('summary', '', 'De Nederlandse tekst')); bron.appendChild(el('p', '', x.bron)); kaart.appendChild(bron);
      if (x.soort === 'vertaal') { const t = el('textarea'); t.rows = 6; t.style.width = '100%'; t.value = x.concept; t.dataset.tekst = '1'; kaart.appendChild(t); }
      else kaart.appendChild(el('pre', '', x.concept));
      if (x.meldingen.length) kaart.appendChild(el('p', 'eerlijk', `Controle: ${x.meldingen.join('; ')}`));
      // 678 (21 nov, stap 16): de keuring PER ZIN -- een getal of naam die niet in de Nederlandse tekst staat. Beslist niets; jij keurt.
      if (window.Zinskeuring && x.bron && x.concept) { const kz = window.Zinskeuring.samenvatting(window.Zinskeuring.keur(x.bron, x.concept)); if (kz) kaart.appendChild(el('p', 'eerlijk', kz)); }
      kaart.appendChild(el('p', 'tBron', `Gemaakt door ${x.telefoon || 'een telefoon'}.`));
      const goed = el('button', '', 'Goedkeuren'); goed.dataset.nalees = 'goed';
      const af = el('button', '', 'Afkeuren'); af.dataset.nalees = 'af';
      kaart.append(goed, af, el('p', 'klein'));
      vak.appendChild(kaart);
    }
  }
  async function stuurNaleesOordeel(kaart, besluit) {
    const id = kaart.dataset.taak;
    const x = S.nalees && S.nalees.lijst.find((y) => y.taakId === id);
    const zin = kaart.querySelector('p.klein');
    if (!x) { zin.textContent = 'Dit concept staat niet meer in de lijst.'; return; }
    if (volLokaal()) { zin.textContent = 'Vol lokaal staat aan: een oordeel gaat via de postbus naar buiten. Zet het eerst uit in Mijn privé-hoek.'; return; }
    const kern = kernNu();
    if (!kern || !S.code) { zin.textContent = 'Geen baas-telefoon bereikbaar. Probeer het straks nog eens.'; return; }
    const veld = kaart.querySelector('[data-tekst]');
    const lijf = { soort: 'oordeel', van: 'veronica', taakId: id, besluit };
    if (besluit === 'goed' && veld && veld.value.trim() !== x.concept.trim()) {
      if (new TextEncoder().encode(veld.value).length > 1500) { zin.textContent = 'Je wijziging is te lang om via de telefoon te sturen. Keur goed zonder wijziging, of wijzig op de beheerpagina.'; return; }
      lijf.tekst = veld.value;
    }
    zin.textContent = 'Even...';
    try {
      const r = await haal(`${kern}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify(lijf) }, 4000);
      if (!r.ok) { zin.textContent = `De baas-telefoon gaf ${r.status}. Probeer het nog eens.`; return; }
      NaleesV.verstuurd[id] = besluit;
      logRegel(`${besluit === 'goed' ? 'Goedgekeurd' : 'Afgekeurd'}: ${x.naam}. De baas legt het in de postbus.`);
      kaart.remove();
      tekenNalees();
    } catch (e) { zin.textContent = 'De baas-telefoon antwoordt niet. Probeer het straks nog eens.'; }
  }
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('button[data-nalees]') : null;
    if (b) stuurNaleesOordeel(b.closest('[data-taak]'), b.dataset.nalees);
  });

  // 483: DE NACHTPROEF. De baas schrijft elk kwartier een regel (nachtlog.js); deze computer bewaart ze een week en toont
  // de laatste twaalf uur. Alleen wat de telefoons maten: een vraagteken is "niet gemeten", nooit nul.
  const NACHT_MAX = 7 * 24 * 4;
  function neemNachtlogOver(lijst) {
    if (!window.Nachtlog) return;
    const voor = S.nachtlog.length ? S.nachtlog[S.nachtlog.length - 1].t : 0;
    S.nachtlog = window.Nachtlog.leesLijst(S.nachtlog.concat(lijst), NACHT_MAX);
    const na = S.nachtlog.length ? S.nachtlog[S.nachtlog.length - 1].t : 0;
    if (na !== voor) { Opslag.schrijf('nachtlog', S.nachtlog).catch(() => {}); tekenNachtlog(); }
  }
  function tekenNachtlog() {
    const blok = $('nachtBlok');
    if (!blok || !window.Nachtlog) return;
    const tijd = nu();
    const recent = S.nachtlog.filter((r) => tijd - r.t <= 12 * 60 * 60 * 1000);
    blok.hidden = !S.nachtlog.length;
    if (blok.hidden) return;
    const klok = (t) => new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
    const laatste = S.nachtlog[S.nachtlog.length - 1];
    $('nachtZin').textContent = recent.length
      ? `${recent.length} metingen in de laatste 12 uur. Laatste om ${klok(laatste.t)}${tijd - laatste.t > 30 * 60 * 1000 ? ` (${K.leeftijdZin(tijd - laatste.t)}: de baas schrijft nu niet)` : ''}.`
      : `Geen metingen in de laatste 12 uur. De laatste was om ${klok(laatste.t)}.`;
    const tabel = $('nachtTabel');
    tabel.replaceChildren();
    const namen = [];
    for (const r of recent) for (const t of r.telefoons) if (!namen.includes(t.naam)) namen.push(t.naam);
    const kop = el('tr');
    kop.appendChild(el('th', '', 'Tijd'));
    for (const n of namen) kop.appendChild(el('th', '', n));
    tabel.appendChild(kop);
    for (const r of recent.slice().reverse()) {
      const rij = el('tr');
      rij.appendChild(el('td', '', klok(r.t)));
      for (const n of namen) { const t = r.telefoons.find((x) => x.naam === n); rij.appendChild(el('td', '', t ? window.Nachtlog.zin(t) : '-')); }
      tabel.appendChild(rij);
    }
  }

  // 467: verbruik en kosten van de meter-stekker, met een tarief dat de mens zelf instelt (alleen in deze browser).
  const TARIEF_SLEUTEL = 'veronica-tarief';
  function leesTariefOpslag() { try { return localStorage.getItem(TARIEF_SLEUTEL); } catch (e) { return null; } }
  function tekenVerbruik(tijd) {
    const meter = S.stekkers.find((k) => k.rol === 'meter');
    const blok = $('verbruikBlok');
    blok.hidden = !meter;
    tekenVerslag();
    tekenNachtlog();
    if (!meter) return;
    const veld = $('tariefVeld');
    if (document.activeElement !== veld) veld.value = String(K.leesTarief(leesTariefOpslag())).replace('.', ',');
    const m = S.stekkerMeting[meter.ip] || {};
    if (m.meet === false) { $('verbruikRegel').textContent = 'Deze stekker meet niet (geen energie in Tasmota Status 8).'; return; }
    const w = (x) => (x && typeof x.waarde === 'number' ? x.waarde : null);
    const eerste = [m.watt, m.vandaag, m.kwh].find(Boolean);
    const bron = eerste ? K.vakje(eerste, tijd) : null;
    $('verbruikRegel').textContent = K.verbruikRegel({ watt: w(m.watt), vandaag: w(m.vandaag), kwh: w(m.kwh) }, leesTariefOpslag())
      + (bron ? ` Bron: ${bron.bron}${bron.oud ? ' (oude meting)' : ''}.` : '');
  }
  // 478: het verbruiksverslag (dagboek in deze browser; zie verslag.js).
  let dagboek = null;
  let verslagBezig = false;
  async function tekenVerslag() {
    const blok = $('verslagBlok');
    if (!blok || !window.Verslag || verslagBezig) return;
    verslagBezig = true;
    try {
      if (!dagboek) dagboek = window.Verslag.maakDagboek({ opslag: { lees: () => Opslag.lees('verbruiksdagboek'), schrijf: (t) => Opslag.schrijf('verbruiksdagboek', t) } });
      const meter = S.stekkers.find((k) => k.rol === 'meter');
      if (meter) {
        const m = S.stekkerMeting[meter.ip] || {};
        const w = (x) => (x && typeof x.waarde === 'number' ? x.waarde : null);
        const sf = S.zonStroom && S.zonStroom.staaf && S.zonStroom.staaf.waarde;
        await dagboek.noteer({ kwh: w(m.kwh), vandaag: w(m.vandaag), zon: sf && typeof sf.zon === 'number' ? sf.zon : null, buiten: sf && typeof sf.buiten === 'number' ? sf.buiten : null });
      }
      const dagen = (await dagboek.aantalDagen()) > 0;
      blok.hidden = !meter && !dagen;
      if (blok.hidden) return;
      const v = await dagboek.verslag(Number($('verslagDagen').value) || 7, leesTariefOpslag());
      $('verslagTekst').textContent = v.tekst;
    } catch (e) { /* het verslag is een gemak */ } finally { verslagBezig = false; }
  }
  document.addEventListener('change', (e) => { if (e.target && e.target.id === 'verslagDagen') tekenVerslag(); });
  document.addEventListener('click', async (e) => {
    const id = e.target && e.target.id;
    if (id === 'verslagKopieer') {
      let gelukt = false;
      try { await Promise.race([navigator.clipboard.writeText($('verslagTekst').textContent), new Promise((_, mis) => setTimeout(() => mis(new Error('te lang')), 2500))]); gelukt = true; } catch (x) { gelukt = false; }
      $('verslagMelding').textContent = gelukt ? 'Gekopieerd. Je kunt het nu plakken in een bericht of mail.' : 'Kopieren lukte niet. Selecteer de tekst van het verslag en kopieer met Ctrl+C.';
    } else if (id === 'nachtWis') {
      if (!(await vraagJa('De nachtproef op deze computer wissen? De baas houdt zijn eigen regels.', 'Ja, wis het'))) return;
      S.nachtlog = []; await Opslag.schrijf('nachtlog', []); tekenNachtlog();
    } else if (id === 'verslagWis') {
      if (!dagboek || !(await vraagJa('Het hele verbruiksdagboek wissen? Dit staat alleen op deze computer.', 'Ja, wis het'))) return;
      await dagboek.wisAlles(); $('verslagMelding').textContent = 'Het dagboek is leeg.'; tekenVerslag();
    }
  });
  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'tokenprijsVeld') {   // 495
      try { localStorage.setItem(TOKENPRIJS_SLEUTEL, String(K.leesTokenprijs(e.target.value))); } catch (x) { /* alleen voor nu */ }
      tekenSamenwerken();
    }
    if (e.target && e.target.id === 'tariefVeld') {
      try { localStorage.setItem(TARIEF_SLEUTEL, String(K.leesTarief(e.target.value))); } catch (x) { /* alleen voor nu */ }
      tekenVerbruik(nu());
    }
  });

  // 538: DE STEMPROEF (stemproef.js). De bestanden komen uit een map op deze computer en spelen af via een object-adres in de
  // browser; er gaat niets over het netwerk. De letters staan na elke keer laden opnieuw door elkaar; de keuzes (op naam van de
  // stem) staan in de opslag van deze browser, per proef.
  const SP = { proef: null, blind: null, stand: null, bestanden: new Map(), adressen: [] };
  function spWillekeur() { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; }
  function spOpruimen() { for (const u of SP.adressen) { try { URL.revokeObjectURL(u); } catch (x) { /* al weg */ } } SP.adressen = []; }
  async function stemproefLaad(lijst) {
    const st = $('stemproefStand');
    spOpruimen(); SP.proef = null; SP.blind = null; SP.bestanden = new Map();
    // Alleen de bestanden direct in de gekozen map (geen submappen).
    for (const f of Array.from(lijst || [])) {
      const rel = String(f.webkitRelativePath || f.name);
      if (rel.split('/').length <= 2) SP.bestanden.set(f.name, f);
    }
    const lijstBestand = SP.bestanden.get('stemproef.json');
    if (!lijstBestand) { st.textContent = 'In deze map staat geen stemproef.json.'; tekenStemproef(); return false; }
    const r = window.Stemproef.leesProef(await lijstBestand.text(), [...SP.bestanden.keys()]);
    if (r.fout) { st.textContent = r.fout; tekenStemproef(); return false; }
    SP.proef = r.proef;
    SP.blind = window.Stemproef.maakBlind(SP.proef, spWillekeur);
    let bewaard = null;
    try { bewaard = await Opslag.lees('stemproef'); } catch (x) { bewaard = null; }
    SP.stand = window.Stemproef.geldigeStand(bewaard, SP.proef);
    st.textContent = `${SP.proef.verhalen.length} verhalen, de stemmen staan door elkaar. Luister en tik bij elk verhaal de beste aan.`;
    tekenStemproef();
    return true;
  }
  function tekenStemproef() {
    const doos = $('stemproefLijst');
    if (!doos) return;
    doos.replaceChildren();
    const uit = $('stemproefUitslag');
    if (!SP.proef) { uit.hidden = true; $('stemproefKopieer').hidden = true; $('stemproefOpnieuw').hidden = true; return; }
    const klaar = window.Stemproef.klaar(SP.stand, SP.proef);
    for (const v of SP.blind) {
      const vak = document.createElement('div'); vak.className = 'zsPaneel'; vak.dataset.spVerhaal = v.id;
      const kop = document.createElement('h3'); kop.textContent = v.titel; vak.append(kop);
      if (v.tekst) { const p = document.createElement('p'); p.className = 'klein'; p.textContent = v.tekst; vak.append(p); }
      for (const k of v.keuzes) {
        const rij = document.createElement('div'); rij.className = 'spRij';
        const naam = document.createElement('b'); naam.textContent = klaar ? `Stem ${k.letter} (${k.stem})` : `Stem ${k.letter}`;
        const geluid = document.createElement('audio'); geluid.controls = true; geluid.preload = 'none';
        const u = URL.createObjectURL(SP.bestanden.get(k.bestand)); SP.adressen.push(u); geluid.src = u;
        const knop = document.createElement('button'); knop.type = 'button'; knop.textContent = 'Deze is het best';
        knop.dataset.spVerhaal = v.id; knop.dataset.spLetter = k.letter;
        knop.setAttribute('aria-pressed', SP.stand.keuzes[v.id] === k.stem ? 'true' : 'false');
        rij.append(naam, geluid, knop); vak.append(rij);
      }
      doos.append(vak);
    }
    uit.textContent = window.Stemproef.uitslagTekst(SP.stand, SP.proef);
    uit.hidden = !klaar; $('stemproefKopieer').hidden = !klaar; $('stemproefOpnieuw').hidden = false;
  }
  async function stemproefKies(verhaalId, letter) {
    if (!SP.proef) return;
    const voor = window.Stemproef.klaar(SP.stand, SP.proef);
    SP.stand = window.Stemproef.kies(SP.stand, SP.blind, verhaalId, letter);
    try { await Opslag.schrijf('stemproef', SP.stand); } catch (x) { /* alleen voor nu */ }
    if (!voor && window.Stemproef.klaar(SP.stand, SP.proef)) $('stemproefStand').textContent = 'Klaar. Hieronder zie je welke stem welke was.';
    tekenStemproef();
  }
  document.addEventListener('change', (e) => { if (e.target && e.target.id === 'stemproefMap') stemproefLaad(e.target.files); });
  document.addEventListener('click', async (e) => {
    const t = e.target;
    if (!t) return;
    if (t.dataset && t.dataset.spLetter) { stemproefKies(t.dataset.spVerhaal, t.dataset.spLetter); return; }
    if (t.id === 'stemproefOpnieuw') {
      if (!SP.proef || !(await vraagJa('De keuzes van deze stemproef wissen en opnieuw kiezen?', 'Ja, opnieuw'))) return;
      SP.stand = window.Stemproef.nieuweStand(SP.proef);
      SP.blind = window.Stemproef.maakBlind(SP.proef, spWillekeur);
      try { await Opslag.schrijf('stemproef', SP.stand); } catch (x) { /* alleen voor nu */ }
      $('stemproefStand').textContent = 'De stemmen staan opnieuw door elkaar.';
      tekenStemproef();
    } else if (t.id === 'stemproefKopieer') {
      let gelukt = false;
      try { await Promise.race([navigator.clipboard.writeText($('stemproefUitslag').textContent), new Promise((_, mis) => setTimeout(() => mis(new Error('te lang')), 2500))]); gelukt = true; } catch (x) { gelukt = false; }
      $('stemproefStand').textContent = gelukt ? 'Uitslag gekopieerd.' : 'Kopieren lukte niet. Selecteer de uitslag en kopieer met Ctrl+C.';
    }
  });

  // 469: WIE DOET WAT. De keuzes van de eigenaar (alleen uitsluiten) staan in deze browser; de regels staan in takenverdeling.js.
  const TAKEN_SLEUTEL = 'veronica-taken';
  function leesTakenKeuzes() { try { return Takenverdeling.schoonKeuzes(JSON.parse(localStorage.getItem(TAKEN_SLEUTEL) || '{}'), S.telefoons.map((t) => t.adres)); } catch (e) { return {}; } }
  function bewaarTakenKeuzes(k) { try { localStorage.setItem(TAKEN_SLEUTEL, JSON.stringify(Takenverdeling.schoonKeuzes(k, S.telefoons.map((t) => t.adres)))); } catch (e) { /* alleen voor nu */ } }
  function takenTelefoons() {
    const tijd = nu();
    const lijst = K.ontdubbelTelefoons(S.telefoons, (t) => !!staat(t.adres).bereikbaar, (t) => { const h = t.id && HB.per[t.id]; return h && Array.isArray(h.adressen) ? h.adressen : []; });   // 533
    return lijst.map((t) => {
      const ps = poolStaat(t);
      const m = meet(t.adres);
      const mo = m.status && m.status.motor && tijd - m.status.motor.t <= K.MAX_LEEFTIJD_MS ? m.status.motor.waarde : null;
      const rol = m.status && m.status.rol && tijd - m.status.rol.t <= K.MAX_LEEFTIJD_MS ? m.status.rol.waarde : null;
      const cp = m.status && m.status.capaciteit && tijd - m.status.capaciteit.t <= K.MAX_LEEFTIJD_MS ? m.status.capaciteit.waarde : null;
      // 505: geen wifi maar wel een verse hartslag = via de brievenbus. Wat de wifi-meting niet weet, komt dan uit de hartslag.
      const h = hartslagVers(t) ? ((t.id && HB.per[t.id]) || hartslagVoorAdres(t.adres)) : null;
      const brief = !!h && !staat(t.adres).bereikbaar;   // zelfde vraag als de kop van Live (1249)
      const hm = brief && h.motor ? h.motor : null;
      return { naam: t.naam, adres: t.adres, kern: !!t.kern, rol: rol || (brief ? h.rol : null), klasse: ps.klasse, klasseReden: ps.klasseReden, modelGeladen: ps.modelGeladen, motorKlaar: !!((mo && mo.klaar) || (hm && hm.klaar)), bereikbaar: brief ? false : ps.bereikbaar, viaBrievenbus: brief, vervangen: ps.vervangen, hitteStand: ps.hitteStand, rust: ps.rust, magRekenen: ps.magRekenen,
        vraagViaBrief: !!(brief && h.versie && K.vergelijkVersie(h.versie, '1.9.64') >= 0),   // 534
        gespaard: schuifNu(t) || !!(h && h.sparen), dagelijks: dagelijksRustNu(t) || !!(h && h.dagelijks), geheugenKlaar: !!(mo && mo.geheugen && mo.geheugen.klaar), sdk: cp && typeof cp.sdk === 'number' ? cp.sdk : null };   // 481 / 652: dagelijks+gespaard uit de VERSE hartslag, niet alleen via de brievenbus -- een F8 op wifi meldde dagelijks in de hartslag maar werd toch in de pantser-noemer geteld ("1 van 4")
    });
  }
  // 481: gespaard = de schuif Sparen op de telefoon zelf (alleen een verse melding telt). Veronica geeft hem dan niets.
  // 495: de dagelijkse telefoon die rust telt hier net zo: Veronica geeft hem niets.
  function schuifNu(t) { const g = (meet(t.adres).status || {}).gespaard; return !!(g && g.waarde === true && nu() - g.t <= K.MAX_LEEFTIJD_MS); }
  function dagelijksRustNu(t) { const g = (meet(t.adres).status || {}).dagelijks; return !!(g && g.waarde === 'rust' && nu() - g.t <= K.MAX_LEEFTIJD_MS); }
  // Ook als hij "meedoen" meldt: Veronica stuurt hem niets. Alleen de rij op de beheerder-telefoon zelf mag hem inzetten, en dan
  // pas als er geen werker vrij is (rij.js, zetBeheerder).
  function dagelijksNu(t) { const g = (meet(t.adres).status || {}).dagelijks; return !!(g && g.waarde && nu() - g.t <= K.MAX_LEEFTIJD_MS); }
  // 496: de zandbak (veilig browsen) krijgt ook nooit werk: in de lijst van deze computer, of zelf gemeld.
  function zandbakNu(t) { const g = (meet(t.adres).status || {}).zandbak; return Zandbak.lijst().includes(t.adres) || !!(g && g.waarde === true); }
  function gespaardNu(t) { return schuifNu(t) || dagelijksNu(t) || zandbakNu(t); }
  const uitgeslotenDoorKeuze = (soort) => Takenverdeling.uitgeslotenVoor(S.telefoons, leesTakenKeuzes(), soort)
    .concat(S.telefoons.filter((t) => gespaardNu(t)).map((t) => t.adres));
  let takenHandtekening = '';
  function tekenTakenverdeling(forceer) {
    const vak = $('takenVerdeling');
    if (!vak || ($('scherm-wachtrij').hidden && !forceer)) return;
    const keuzes = leesTakenKeuzes();
    const r = Takenverdeling.verdeel(takenTelefoons(), keuzes);
    const hand = JSON.stringify([r, S.nalees && Array.isArray(S.nalees.lijst) ? S.nalees.lijst.map((x) => [x.taakId, x.telefoon, x.duurMs]) : null]);   // 515: ook de proef
    if (hand === takenHandtekening && !forceer) return;
    takenHandtekening = hand;
    const delen = [];
    if (!r.telefoons.length) delen.push(el('p', 'eerlijk', 'Nog geen telefoons gekoppeld.'));
    for (const t of r.telefoons) {
      const kaart = el('section', 'tegel taakTegel');
      kaart.appendChild(el('h2', '', `${t.naam}${t.rol === 'baas' ? (K.rolNaam(t) === 'beheerder' ? ' · 🛠 Beheerder' : ' · Werker, leidt de rij even') : t.rol === 'werker' ? ' · Werker' : ''}${t.klasse ? ` · ${t.klasse === 'te-oud' ? 'te oud voor model' : t.klasse}` : ''}`));
      if (t.taak) kaart.appendChild(el('div', `taakRol rol-${t.taak.rol}`, `Rol: ${t.taak.naam}`));   // 481
      for (const regel of t.regels) {
        const rij = el('div', `taakRegel ${regel.mag ? 'mag' : 'magNiet'}`);
        if (!regel.vast || Takenverdeling.KIESBAAR.includes(regel.soort)) {
          const lab = el('label', 'taakSchakel');
          const box = document.createElement('input'); box.type = 'checkbox';
          box.checked = Takenverdeling.magVan(keuzes, t.adres, regel.soort);
          box.dataset.adres = t.adres; box.dataset.soort = regel.soort;
          lab.appendChild(box); lab.appendChild(el('span', '', regel.naam));
          rij.appendChild(lab);
        } else rij.appendChild(el('span', 'taakNaam', regel.naam));
        rij.appendChild(el('span', 'taakUitleg', `${regel.mag ? 'ja' : 'nee'} · ${regel.reden}`));
        kaart.appendChild(rij);
      }
      delen.push(kaart);
    }
    // 515: WIE DEED WAT. De proefverhalen (concepten in de postbus) per telefoon, met de tijd per verhaal als de telefoon die meldt,
    // en het tempo van zijn eigen motor. Alleen wat er staat; geen concept = nog niets gedaan.
    {
      const tempo = {};
      for (const t of S.telefoons) {
        const mo = (meet(t.adres).status || {}).motor;
        if (mo && mo.waarde && nu() - mo.t <= K.MAX_LEEFTIJD_MS && mo.waarde.tokensPerSeconde > 0) tempo[t.naam] = mo.waarde.tokensPerSeconde;
      }
      // 522d: op het gastnetwerk komt het tempo alleen uit de hartslag (de gemeten proefzin, anders het tempo van de motor).
      for (const h of Object.values(HB.per || {})) {
        const m = h && h.motor;
        const tps = m && ((m.proef && m.proef.ok && Number(m.proef.tps)) || Number(m.tps)) || 0;
        if (h && h.naam && tps > 0 && !tempo[h.naam]) tempo[h.naam] = tps;
      }
      // 524: het tempo van ECHT werk (het laatste gelukte stuk) wint van de proefzin
      const gs = K.gidsSamenvatting(Object.values(HB.per || {}), nu());
      Object.assign(tempo, gs.tempo);
      const proef = K.proefPerTelefoon(S.nalees, tempo);
      const blok = el('section', 'tegel taakTegel');
      blok.dataset.proef = '1';
      blok.appendChild(el('h2', '', 'Wie deed wat (de verhalen van de gids)'));
      // 524: de concepten-lijst komt alleen over het wifi; de hartslag zegt het ook op het gastnetwerk
      if (gs.kop) blok.appendChild(el('p', '', gs.kop));
      for (const r of gs.regels) blok.appendChild(el('div', 'taakRegel mag', r.zin));
      if (!proef.length && !gs.regels.length) blok.appendChild(el('p', 'eerlijk', 'Nog geen verhaal klaar. Een telefoon begint vanzelf zodra zijn eigen motor een model heeft en hij aan de lader ligt.'));
      for (const p of proef) blok.appendChild(el('div', 'taakRegel mag', p.zin));
      delen.push(blok);
    }
    const sam = el('div', 'taakSamen');
    for (const z of r.samenvatting) sam.appendChild(el('div', '', z));
    delen.push(sam);
    for (const w of r.waarschuwingen) delen.push(el('p', 'eerlijk waarschuwing', w));
    vak.replaceChildren(...delen);
  }
  document.addEventListener('change', (e) => {
    const b = e.target;
    if (!b || !b.dataset || !b.dataset.soort || !b.dataset.adres || !Takenverdeling.KIESBAAR.includes(b.dataset.soort)) return;
    const k = leesTakenKeuzes();
    k[b.dataset.adres] = Object.assign({}, k[b.dataset.adres]);
    if (b.checked) delete k[b.dataset.adres][b.dataset.soort]; else k[b.dataset.adres][b.dataset.soort] = false;
    bewaarTakenKeuzes(k);
    logRegel(`${(S.telefoons.find((t) => t.adres === b.dataset.adres) || {}).naam || b.dataset.adres}: ${b.dataset.soort === 'claude' ? 'Claude-klussen' : 'vragen van Veronica'} ${b.checked ? 'weer aan' : 'uitgezet'}.`);
    tekenTakenverdeling(true);
  });

  // ZON EN STROOM: wat de hoofdtelefoon meldt, met bron en leeftijd. Nooit zelf gerekend.
  const kwhZin = (x) => `${String(Math.round(x * 100) / 100).replace('.', ',')} kWh`;
  function tekenZonStroom(tijd) {
    const vak = $('zonStroom');
    const zs = S.zonStroom;
    if (!zs) { morphKinderen(vak, [el('p', 'eerlijk', 'Zon en stroom: onbekend. Dat komt van de hoofdtelefoon (koppelen met de code).')]); return; }
    const dl = el('dl', 'tCijfers');
    for (const r of zs.rijen) {
      const v = K.vakje(r.m, tijd);
      const dd = el('dd', v.onbekend ? 'onbekend' : (v.oud ? 'oud' : ''));
      dd.appendChild(el('span', 'waarde', v.tekst));
      if (v.bron) dd.appendChild(el('span', 'bron', v.bron));
      dl.append(el('dt', '', r.label), dd);
    }
    const delen = [dl];
    const v = K.vakje(zs.staaf, tijd, (x) => `Vandaag laden: ${kwhZin(x.zon)} in het zonvenster, ${kwhZin(x.buiten)} erbuiten${x.onbekend ? `, ${kwhZin(x.onbekend)} onbekend` : ''}`);
    if (zs.staaf) {
      const x = zs.staaf.waarde;
      const tot = x.zon + x.buiten + x.onbekend;
      const balk = el('div', `zsBalk${v.oud ? ' oud' : ''}`);
      for (const [k, kl] of [['zon', 'zsZon'], ['buiten', 'zsBuiten'], ['onbekend', 'zsOnbekend']]) {
        const b = el('span', kl);
        b.style.width = `${tot > 0 ? Math.round((x[k] / tot) * 100) : 0}%`;
        balk.appendChild(b);
      }
      delen.push(balk);
    }
    const st = el('div', `zsStaaf${v.oud ? ' oud' : ''}`, v.onbekend ? 'Dagstaaf: onbekend' : v.tekst);
    if (v.bron) st.appendChild(el('span', 'bron', ` · ${v.bron}`));
    delen.push(st);
    metScroll(() => morphKinderen(vak, delen));
  }

  // ---- ZELF BIJWERKEN: altijd de nieuwste Veronica ----
  // De service worker kijkt bij elke start, elk half uur en als je terugkomt naar het scherm of er
  // een nieuwe versie op GitHub Pages staat. Is die er, dan neemt hij het meteen over; de pagina
  // herlaadt ZODRA er niets loopt (de wachtrij staat in IndexedDB en blijft gewoon staan).
  // 678 (19 nov, 05:25: een open tabblad bleef hangen na een nieuwe versie). Het wachten op "het lopende werk" had GEEN grens: een klus
  // naar een telefoon die stil viel (de verbinding open, maar niets meer) hield S.stromen voor altijd gevuld, het tabblad herlaadde nooit
  // en het zoeken naar telefoons bleef op pauze (Bijwerk.nieuw). Nu: hoogstens BIJWERK_MAX_MS wachten; daarna gaat het lopende werk
  // terug in de wachtrij (eigen vragen staan in IndexedDB; een Claude-klus krijgt een eerlijke uitslag) en herlaadt de pagina.
  const Bijwerk = { wacht: false, nieuw: false, sinds: 0, nieuwSinds: 0 };
  const BIJWERK_MAX_MS = 120000;
  function herlaadAlsRustig() {
    if (S.stromen.size === 0) { location.reload(); return; }
    if (!Bijwerk.wacht) { Bijwerk.wacht = true; Bijwerk.sinds = nu(); }
    logRegel('Er staat een nieuwe Veronica klaar. Ik herlaad zodra het lopende werk klaar is, en anders over hoogstens twee minuten.');
  }
  // de tik van het bijwerken (elke 5 s): rustig = herladen; te lang gewacht = het lopende werk netjes stoppen en dan herladen
  function bijwerkTik() {
    if (Bijwerk.nieuw && !Bijwerk.wacht && Bijwerk.nieuwSinds && nu() - Bijwerk.nieuwSinds > 10 * 60 * 1000) Bijwerk.nieuw = false;   // nooit overgenomen: niet eeuwig op pauze
    if (!Bijwerk.wacht) return;
    if (S.stromen.size === 0) { location.reload(); return; }
    if (nu() - Bijwerk.sinds > BIJWERK_MAX_MS) {
      for (const st of S.stromen.values()) { st.reden = 'bijwerken'; try { st.ctrl.abort(); } catch (e) { /* al weg */ } }
      Bijwerk.sinds = nu() - BIJWERK_MAX_MS + 3000;   // de afgebroken klussen krijgen 3 s om netjes terug te gaan; daarna herladen
      setTimeout(() => location.reload(), 3000);
    }
  }
  function zelfBijwerken() {
    if (!navigator.serviceWorker) return;   // geen service worker (gewone http-pagina): dan ook geen bijwerken
    let eerder = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      const kijk = () => { try { reg.update(); } catch (e) { /* offline: later */ } };
      // Een nieuwe versie neemt pas over als de oude even NIETS doet. Het zoeken naar een telefoon (honderden
      // verzoeken) houdt hem anders eindeloos bezig: dan pauzeert het zoeken (zoekRonde) tot de herlaadbeurt.
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (!navigator.serviceWorker.controller || !w) return;
        Bijwerk.nieuw = true; Bijwerk.nieuwSinds = nu();
        w.addEventListener('statechange', () => { if (w.state === 'redundant') Bijwerk.nieuw = false; });   // mislukt: gewoon verder zoeken
      });
      setInterval(kijk, 30 * 60 * 1000);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kijk(); });
    }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // De eerste keer (nog geen versie) is geen update.
      if (!eerder) { eerder = true; return; }
      herlaadAlsRustig();
    });
    setInterval(bijwerkTik, 5000);
  }

  // ---- Scherm meekijken: ongeveer een beeld per seconde, met de code van DIE telefoon ----
  // (#150) NOOIT de F8 / dagelijkse telefoon: dat is de eigen telefoon van de eigenaar, geen rektelefoon. We kijken alleen het REK mee.
  // Herkenning aan de hartslag (dagelijks), de status, of de naam (F8). Onbekend = toegestaan (een gewone rektelefoon).
  function magScherm(t) {
    if (!t || !t.jarvis) return false;
    const h = (t.id && HB.per[t.id]) || hartslagVoorAdres(t.adres);
    if (h && h.dagelijks === true) return false;
    const st = meet(t.adres).status || {};
    if (st.dagelijks && nu() - st.dagelijks.t <= K.MAX_LEEFTIJD_MS && st.dagelijks.waarde) return false;
    if (/(^|[^a-z])f8([^a-z]|$)/i.test(String(t.naam || ''))) return false;
    return true;
  }
  async function schermWissel(t) {
    const sch = S.scherm[t.adres] = S.scherm[t.adres] || {};
    if (sch.aan) { sch.aan = false; if (sch.url) URL.revokeObjectURL(sch.url); sch.url = null; if (sch.vorigUrl) URL.revokeObjectURL(sch.vorigUrl); sch.vorigUrl = null; tekenLive(); return; }
    if (!magScherm(t)) { meld('De F8 (dagelijkse telefoon) kijken we nooit mee; alleen de rektelefoons.'); return; }
    // 678 (20 nov): NOOIT meer om een code vragen. De code van een rektelefoon IS de rij-code van Veronica; wijkt hij af, dan stuurt
    // Veronica (en ARTEMIS via de kabel) hem de goede, en zegt dat hier.
    if (!S.code) { meld('Veronica is nog niet aan de rij gekoppeld; meekijken kan daarna vanzelf.'); return; }
    if ((await codeWijktAf(t)) === true) { sch.zin = await stuurGoedeCode(t); meld(sch.zin); tekenLive(); return; }
    sch.code = S.code; sch.zin = '';
    sch.aan = true;
    tekenLive();
  }
  // (#150) Alle rekschermen in één tik meekijken (of uit): alleen de niet-F8 telefoons met JARVIS en een bekende code.
  async function alleSchermen(aan) {
    for (const t of S.telefoons) {
      if (!magScherm(t)) continue;
      const sch = S.scherm[t.adres] = S.scherm[t.adres] || {};
      if (aan && !sch.aan) await schermWissel(t);
      else if (!aan && sch.aan) { sch.aan = false; if (sch.url) URL.revokeObjectURL(sch.url); sch.url = null; if (sch.vorigUrl) URL.revokeObjectURL(sch.vorigUrl); sch.vorigUrl = null; }
    }
    tekenLive();
  }
  async function schermTik() {
    for (const t of S.telefoons) {
      const sch = S.scherm[t.adres];
      if (!sch || !sch.aan) continue;
      if (!magScherm(t)) { sch.aan = false; if (sch.url) URL.revokeObjectURL(sch.url); sch.url = null; if (sch.vorigUrl) URL.revokeObjectURL(sch.vorigUrl); sch.vorigUrl = null; continue; }   // (#150) nooit de F8
      try {
        const r = await haal(`${t.jarvis}/jarvis/scherm.jpg`, { headers: { 'X-Koppelcode': sch.code } }, 2000);
        if (r.status === 401) { sch.aan = false; sch.code = null; sch.zin = await stuurGoedeCode(t); meld(sch.zin); continue; }
        if (!r.ok) { sch.zin = 'Scherm meekijken staat uit op de telefoon (of geen nieuw beeld).'; continue; }
        const blob = await r.blob();
        // 640: NIET de huidige objectURL meteen intrekken -- het live <img> in de wand wijst er nog naar, en elke extra tekenLive
        // (een tik doet er meerdere) tussen intrekken en het volgende beeld maakte de tegel ZWART ("valt bij een tik weg naar zwart").
        // Trek daarom één beurt achter: de url van twee beurten terug staat niet meer in beeld en mag weg; de huidige en de vorige
        // blijven geldig. Mislukt een beurt (geen nieuw beeld), dan houden we het laatste goede beeld (sch.url blijft staan).
        if (sch.vorigUrl) URL.revokeObjectURL(sch.vorigUrl);
        sch.vorigUrl = sch.url;
        sch.url = URL.createObjectURL(blob);
        sch.zin = `JARVIS /jarvis/scherm.jpg · ${K.klokZin(nu())}`;
      } catch (e) { sch.zin = 'Geen beeld (telefoon niet bereikbaar).'; }
    }
    if (S.telefoons.some((t) => S.scherm[t.adres] && S.scherm[t.adres].aan)) tekenLive();
  }

  // ---- De rekenpool: wat de verkeersagent (pool.js) per telefoon moet weten ----
  const modelNaamVan = (m) => (m.health && m.health.model && nu() - m.health.model.t <= K.MAX_LEEFTIJD_MS ? m.health.model.waarde : null);
  function poolStaat(t) {
    const s = staat(t.adres);
    const m = meet(t.adres);
    const vers = (x) => x && nu() - x.t <= K.MAX_LEEFTIJD_MS;
    const modelNaam = modelNaamVan(m);
    const st = m.status || {};
    const rustPer = (S.zonStroom && S.zonStroom.rustPer) || {};
    const tps = S.snelheid[t.adres] || (m.health && m.health.tps && vers(m.health.tps) && m.health.tps.waarde > 0 ? m.health.tps.waarde : undefined);
    const cap = st.capaciteit && vers(st.capaciteit) && st.capaciteit.waarde ? st.capaciteit.waarde : {};
    const c = Pool.capaciteit({ ramGb: cap.ramGb, sdk: cap.sdk, arm64: cap.arm64, vrijGb: cap.vrijGb, tps, modelGeladen: modelNaam ? true : undefined, model: modelNaam });
    return {
      bereikbaar: s.bereikbaar, bezig: s.bezig, vervangen: s.vervangen, uitTot: s.uitTot, hitteStand: s.hitteStand, laatstGebruikt: s.laatstGebruikt,
      rust: rustPer[t.naam] ? true : undefined,
      // 481: een gespaarde telefoon (de schuif op de telefoon) telt als "mag niet rekenen": de pool geeft hem niets.
      magRekenen: (st.magRekenen && vers(st.magRekenen) && st.magRekenen.waarde === false) || gespaardNu(t) ? false : undefined,
      modelGeladen: m.health && m.health.model && vers(m.health.model) ? !!modelNaam : undefined,
      klasse: c.klasse, klasseReden: c.reden, aanbevolenModel: c.model, model: modelNaam,
      tps,
      laadt: st.laadt && vers(st.laadt) ? st.laadt.waarde : undefined,
      inGebruik: st.inGebruik && vers(st.inGebruik) ? st.inGebruik.waarde : undefined,
      kernMeerekenen: st.kernMeerekenen && vers(st.kernMeerekenen) ? st.kernMeerekenen.waarde === true : undefined,
    };
  }
  const poolStaten = () => { const u = {}; for (const t of S.telefoons) u[t.adres] = poolStaat(t); return u; };
  // 678 (18 nov): MET DE ROLLEN VAN ARTEMIS. Op het rek draait ARTEMIS de modellen (brein, controle, verdeler, bibliothecaris); zo'n telefoon is
  // klaar als zijn rol klaar is, ook als JARVIS er niet antwoordt of het wifi een gastnetwerk is. Zonder lijst van ARTEMIS: zoals altijd.
  const pantserStand = () => {
    const st = poolStaten();
    const ps = Pool.pantserRegel(S.telefoons, st, S.aan);
    if (!window.Rekaanwezig || typeof window.Rekaanwezig.metRollen !== 'function') return ps;
    return window.Rekaanwezig.metRollen(ps, S.telefoons.map((t) => ({ naam: t.naam, adres: t.adres, id: t.id || null, dagelijks: !!(st[t.adres] || {}).dagelijks })), RekAanw.lijst, S.aan);
  };

  // Een korte snelheidstest per telefoon (een klein verzoek van ~24 tokens): zo weet de verdeler de klasse en de tijdslimiet.
  // Alleen als de telefoon vrij en bereikbaar is, hoogstens eens per tien minuten, en nooit tegelijk met werk.
  async function meetSnelheid(t) {
    const s = staat(t.adres);
    if (s.bezig || !s.bereikbaar || s.vervangen || nu() - (S.snelheidProef[t.adres] || 0) < 10 * 60 * 1000) return;
    if (poolStaat(t).klasse === 'te-oud') return;                // te oud voor een model: ook geen speedtest
    S.snelheidProef[t.adres] = nu();
    s.bezig = true;
    const ctrl = new AbortController();
    const klok = setTimeout(() => ctrl.abort(), 20000);
    const los = noodKoppel(ctrl);
    const beurt = NoodV.n;
    const t0 = nu();
    let stukjes = 0;
    try {
      const model = modelNaamVan(meet(t.adres));
      const r = await fetch(`${t.adres}/v1/chat/completions`, Object.assign({
        method: 'POST', signal: ctrl.signal, headers: Object.assign({ 'Content-Type': 'application/json' }, kop(t)),
        body: JSON.stringify({ model: model || undefined, stream: true, max_tokens: 24, temperature: 0, messages: [{ role: 'user', content: 'Tel van een tot twintig, met komma\'s ertussen.' }] }),
      }, K.lnaOpties(t.adres)));
      if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}`);
      const lezer = K.maakSseLezer();
      const rd = r.body.getReader();
      const dec = new TextDecoder();
      let eerste = null;
      for (;;) {
        const { value, done } = await rd.read();
        if (done) break;
        const n = lezer.voeg(dec.decode(value, { stream: true })).length;
        if (n && eerste === null) eerste = nu();
        stukjes += n;
      }
      // De eerste stukjes tellen niet mee: het model "wordt wakker". Gemeten vanaf het eerste stukje.
      if (stukjes > 3 && eerste !== null && nu() > eerste) S.snelheid[t.adres] = Pool.bijwerkSnelheid(S.snelheid[t.adres], stukjes - 1, nu() - eerste);
    } catch (e) { /* geen meting: de klasse blijft op RAM en model staan */ } finally {
      clearTimeout(klok);
      los();
      if (beurt !== NoodV.n) delete S.snelheidProef[t.adres];   // door de noodstop afgebroken: straks opnieuw meten
      s.bezig = false;
      tekenLive();
      werkTik();
    }
  }
  function snelheidTik() { if (S.aan) for (const t of S.telefoons) meetSnelheid(t); }


  // ---- De wachtrij ----
  const nieuwId = () => `v${Date.now().toString(36)}${Math.floor(Math.random() * 1e9).toString(36)}`;
  async function voegTakenToe(tekst, soort) {
    const regels = String(tekst || '').split('\n').map((r) => r.trim()).filter(Boolean).slice(0, 100);
    const stem = soort === 'stem';
    const gemaakt = [];
    for (const r of regels) {
      // 541: een STEMKLUS (een verhaal per regel) gaat nooit als vraag naar een model; hij wacht op een telefoon die `kan: ['stem']` meldt.
      const taak = { id: nieuwId(), tekst: r.slice(0, stem ? Pool.STEM_MAX_TEKST : 20000), status: 'wacht', pogingen: 0, sinds: nu(), telefoon: null, uitkomst: null };
      if (stem) taak.soort = 'stem';
      // 636: een GESPREKSVRAAG aan Veronica (gesprek:true) laat werkTik de mond kiezen: NIET de lichte motor (het kleinste model
      // geeft onzin in een gesprek en doet alleen sorteerklussen), wel een capabele mond-telefoon, met de geheugen-telefoon als
      // reserve. Geen hard gewicht: zijn er alleen lichte/ongemeten telefoons, dan gaat de vraag daar wel heen.
      else taak.gesprek = true;
      S.taken.push(taak);
      gemaakt.push(taak);
      await Opslag.taak(taak);
    }
    logRegel(`${regels.length} ${stem ? (regels.length === 1 ? 'stemklus' : 'stemklussen') : (regels.length === 1 ? 'vraag' : 'vragen')} in de wachtrij.`);
    tekenWachtrij();
    werkTik();
    return gemaakt;
  }
  // 636: het adres van de geheugen-telefoon uit de hartslagen -- gebruikt om haar als RESERVE-mond te houden (een andere mond eerst).
  function geheugenAdres() {
    const h = Object.values(HB.per || {}).find((x) => x && x.geheugen === true);
    if (!h) return null;
    const t = S.telefoons.find((x) => x.toestel && String(x.toestel.id) === String(h.id));
    return t ? t.adres : null;
  }
  function werkTik() {
    if (!S.aan) return;
    for (;;) {
      const staten = poolStaten();
      const wachtend = Pool.wachtrijVolgorde(S.taken);
      if (!wachtend.length) return;
      // De eerste klus waar een telefoon voor vrij is. Een zware klus die nog wacht houdt de lichte klussen daarachter niet op.
      let gedaan = false;
      for (const taak of wachtend) {
        if (taak.soort === 'stem') continue;                       // 541: nooit naar de chat van een model; zie stemTik()
        // 469: telefoons die de eigenaar voor deze soort heeft uitgezet (alleen uitsluiten; pool.js beslist de rest).
        for (const a of uitgeslotenDoorKeuze(taak.claude ? 'claude' : 'veronica')) if (!(taak.uitgesloten = taak.uitgesloten || []).includes(a)) taak.uitgesloten.push(a);
        // 636: een gespreksvraag gaat via Pool.kiesMond naar de mond (een capabele telefoon, nooit de lichte motor; de geheugen-
        // telefoon als reserve; bezig = wacht liever dan onzin). Een gewone klus (sorteren e.d.) gaat via de normale kiesTelefoon,
        // dus die mag wél naar de lichte motor.
        const t = taak.gesprek
          ? Pool.kiesMond(S.telefoons, staten, taak, nu(), { geheugenAdres: geheugenAdres() })
          : Pool.kiesTelefoon(S.telefoons, staten, taak, nu());
        if (t) { draai(taak, t); gedaan = true; break; }
      }
      if (gedaan) continue;
      // 532: GEEN ENKELE telefoon over het wifi te bereiken (het gastnetwerk): een Claude-klus gaat als versleuteld kaartje via de
      // brievenbus. De telefoons halen die zelf op (rekenpostbus.js, al sinds JARVIS 1.9.24). Zodra er WEL een telefoon over het wifi
      // is, gaat het weer rechtstreeks: dat is sneller.
      if (!S.telefoons.some((t) => staten[t.adres] && staten[t.adres].bereikbaar === true) && postbusKan()) {
        const k = wachtend.find((x) => x.claude && x.ruw);
        if (k) { postbusDraai(k); continue; }
        // 534: een eigen vraag ook, EEN tegelijk (zuinig met de brievenbus), en alleen als elke telefoon die zich meldt hem kent.
        const v = !PostbusV.vraagBezig && postbusVraagKan() ? wachtend.find((x) => !x.claude && x.soort !== 'stem' && !(x.volgendeBrief > nu())) : null;
        if (v) { postbusVraag(v); continue; }
      }
      stemTik(wachtend);
      // Niemand vrij voor de belangrijkste klus: mag een LAGERE voorrang worden afgebroken? Die klus gaat dan opnieuw de wachtrij in.
      const lopend = [...S.stromen.entries()].map(([adres, st]) => ({ adres, voorrang: Pool.rangVan(S.taken.find((x) => x.id === st.taakId)), sinds: st.sinds || 0 }));
      const eerste = wachtend.find((x) => x.soort !== 'stem');   // 541: een wachtende stemklus verdringt nooit een lopende klus
      const weg = eerste ? Pool.verdring(eerste, lopend, S.telefoons, staten, nu()) : null;
      if (weg) { const st = S.stromen.get(weg); st.reden = 'verdrongen'; st.ctrl.abort(); }
      return;
    }
  }
  const StroomV = { stilMs: 120000 };   // 678 (19 nov): zo lang mag een telefoon midden in een klus niets sturen (de test zet hem korter)
  async function draai(taak, t) {
    const s = staat(t.adres);
    s.bezig = true;
    s.laatstGebruikt = nu();
    taak.status = 'bezig';
    taak.telefoon = t.naam;
    if (!taak.claude) Opslag.taak(taak);            // Claude-klussen staan NIET in de opslag van deze browser
    const ctrl = new AbortController();
    const stroom = { ctrl, taakId: taak.id, reden: null, sinds: nu() };
    S.stromen.set(t.adres, stroom);
    if (!taak.claude) S.live[t.adres] = '';
    tekenLive();
    const m = meet(t.adres);
    const model = m.health && m.health.model ? m.health.model.waarde : undefined;
    const t0 = nu();
    let stukjes = 0;
    // Te langzaam? Dan gaat de klus naar de volgende telefoon (zie de tijdslimiet in pool.js).
    const limiet = Pool.tijdslimiet(taak.max_tokens || 600, S.snelheid[t.adres]);
    const klok = taak.claude ? setTimeout(() => { stroom.reden = 'traag'; ctrl.abort(); }, limiet) : null;
    // 678 (19 nov): een telefoon die STIL valt (de verbinding open, maar niets meer) mag een klus niet eeuwig vasthouden: twee minuten
    // geen enkel stukje = afbreken, en het werk gaat naar een ander. Elk stukje zet de klok terug.
    let stilKlok = null;
    const wekStil = () => { if (stilKlok) clearTimeout(stilKlok); stilKlok = setTimeout(() => { if (!stroom.reden) stroom.reden = 'stil'; ctrl.abort(); }, StroomV.stilMs); };
    wekStil();
    try {
      const r = await fetch(`${t.adres}/v1/chat/completions`, Object.assign({
        method: 'POST', signal: ctrl.signal,
        headers: Object.assign({ 'Content-Type': 'application/json' }, kop(t)),
        body: JSON.stringify({ model, stream: true, max_tokens: taak.max_tokens || 600, messages: [{ role: 'user', content: taak.taalHerkans && window.Fenna ? window.Fenna.metHerkans(taak.tekst) : taak.tekst }] }),
      }, K.lnaOpties(t.adres)));
      if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}`);
      const lezer = K.maakSseLezer();
      const rd = r.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { value, done } = await rd.read();
        if (done) break;
        wekStil();
        const n = lezer.voeg(dec.decode(value, { stream: true })).length;
        stukjes += n;
        // De tekst die binnenkomt is van Veronica's eigen werk; die van Claude-klussen laat ze NIET op het scherm zien.
        if (n && !taak.claude) { S.live[t.adres] = K.zonderDenken(lezer.tekst()); tekenLive(); }
      }
      const ms = nu() - t0;
      taak.status = 'klaar';
      taak.uitkomst = K.zonderDenken(lezer.tekst());
      // 636: FILTER OP ELK ANTWOORDPAD. Een gespreksvraag gaat door Veronica's persona-filter (fenna.js): te lang wordt
      // ingekort en de vorm genormaliseerd, zodat elk antwoord als Veronica klinkt, op welke telefoon het ook rekende.
      // 678 stap 9: de taalcontrole -- Engels of een verzonnen gevoel = EEN keer terug in de wachtrij met de herkansregel erbij.
      if (taak.gesprek && !taak.taalHerkans && window.Fenna && typeof window.Fenna.taalHerkans === 'function' && window.Fenna.taalHerkans(taak.tekst, taak.uitkomst)) {
        taak.taalHerkans = true; taak.status = 'wacht'; taak.telefoon = null; taak.uitkomst = null;
        logRegel(`Taalcontrole: het antwoord van ${t.naam} was niet in goed Nederlands; de vraag gaat een keer opnieuw.`);
        return;
      }
      if (taak.gesprek && window.Fenna && typeof window.Fenna.filter === 'function') {
        try { const f = window.Fenna.filter(taak.uitkomst); if (f && f.tekst) taak.uitkomst = f.tekst; } catch (e) { /* laat de ruwe tekst staan */ }
      }
      taak.klaar = nu();
      if (stukjes > 2) S.snelheid[t.adres] = Pool.bijwerkSnelheid(S.snelheid[t.adres], stukjes, ms);
      S.klusMs[t.adres] = ms;
      S.tellers.klussen += 1; S.tellers.gelukt += 1; S.tellers.tokens += stukjes; S.tellers.ms += ms;
      if (taak.claude) {
        S.tellers.soort[taak.soort] = (S.tellers.soort[taak.soort] || 0) + 1;
        const b = S.beloften.get(taak.id);
        if (b) { S.beloften.delete(taak.id); b.resolve(Pool.maakResultaat(taak, t.naam, taak.uitkomst, ms, stukjes, nu())); }
        taak.tekst = ''; taak.uitkomst = '';                                    // niets van Claude's inhoud blijft liggen
        logRegel(`Claude-klus (${taak.soort}) klaar op ${t.naam}: ${Math.round(ms / 100) / 10} s`);   // GEEN inhoud in het logboek
      } else logRegel(`${t.naam} is klaar: ${taak.tekst.slice(0, 40)}`);
    } catch (fout) {
      if (taak.status === 'fout') return;        // een Claude-klus die al is afgehandeld (deadline, stop, noodstop): niets terugzetten
      // Uitgevallen, vervangen, verdrongen, te traag of noodstop: het stukje gaat terug in de wachtrij.
      taak.status = 'wacht';
      taak.telefoon = null;
      if (stroom.reden === 'noodstop') { /* blijft wachten tot het pantser weer aan gaat */ }
      else if (stroom.reden === 'bijwerken') { if (taak.claude) afgebroken(taak, 'bijwerken', 'Veronica werd bijgewerkt; stuur de klus opnieuw.'); }   // eigen vragen staan in de opslag en gaan na het herladen verder
      else if (stroom.reden === 'stil') {
        taak.pogingen += 1; s.uitTot = nu() + 30000;
        (taak.uitgesloten = taak.uitgesloten || []).push(t.adres);
        logRegel(`${t.naam} stuurde twee minuten niets meer. Het werk gaat naar een ander.`);
        if (!S.telefoons.some((x) => !taak.uitgesloten.includes(x.adres))) afgebroken(taak, 'stil', 'Geen telefoon gaf antwoord op deze klus.');
      }
      else if (stroom.reden === 'vervangen') logRegel(`Onderdeel vervangen: ${t.naam}. Het werk gaat naar een ander.`);
      else if (stroom.reden === 'verdrongen') { S.tellers.verdrongen += 1; logRegel(`${t.naam}: een klus met lagere voorrang is opnieuw in de wachtrij gezet voor een met hogere voorrang.`); }
      else if (stroom.reden === 'traag') {
        (taak.uitgesloten = taak.uitgesloten || []).push(t.adres);
        taak.pogingen += 1;
        logRegel(`${t.naam} was te langzaam voor deze klus. Hij gaat naar een andere telefoon.`);
        if (!S.telefoons.some((x) => !taak.uitgesloten.includes(x.adres))) afgebroken(taak, 'tijd', 'Alle telefoons waren te langzaam voor deze klus.');
      } else {
        taak.pogingen += 1;
        s.uitTot = nu() + 30000;
        logRegel(`${t.naam} viel uit (${(fout && fout.message) || 'geen antwoord'}). Het werk gaat naar een ander.`);
        if (taak.pogingen >= 3) { afgebroken(taak, 'mislukt', 'Drie keer mislukt.'); }
      }
      if (taak.status === 'wacht' && taak.pogingen >= 3) afgebroken(taak, 'mislukt', 'Drie keer mislukt.');
    } finally {
      if (klok) clearTimeout(klok);
      if (stilKlok) clearTimeout(stilKlok);
      s.bezig = false;
      S.stromen.delete(t.adres);
      if (!taak.claude) S.live[t.adres] = '';
      if (!taak.claude) await Opslag.taak(taak);
      tekenLive();
      werkTik();
    }
  }
  // Een klus die niet meer verder kan: de gebruiker (of Claude) krijgt een eerlijke uitslag.
  function afgebroken(taak, fout, reden) {
    taak.status = 'fout';
    // 550: met Alleen lokaal zegt de uitslag eerlijk dat het niet naar buiten gaat (behalve bij een stop door een mens)
    taak.uitkomst = AlleenL.aan && !taak.claude && !['noodstop', 'pantser-uit'].includes(fout) ? `${reden} ${alleenLokaalZin('deze vraag')}` : reden;
    if (taak.claude) {
      S.tellers.mislukt += 1;
      const b = S.beloften.get(taak.id);
      if (b) { S.beloften.delete(taak.id); b.reject({ fout, reden, let_op: Pool.LET_OP }); }
      taak.tekst = '';
    }
  }
  function tekenWachtrij() {
    const lijst = $('takenLijst');
    S.taken = S.taken.filter((x) => !(x.claude && (x.status === 'klaar' || x.status === 'fout')));       // Claude-klussen blijven niet staan
    morphKinderen(lijst, S.taken.slice().reverse().slice(0, 50).map((x) => {
      const d = el('div', `taak ${x.status}`);
      d.dataset.id = x.id;
      d.appendChild(el('div', 'taakKop', `${x.status === 'klaar' ? '✓' : x.status === 'bezig' ? '…' : x.status === 'fout' ? '✗' : '·'} ${x.claude ? `Claude-klus (${x.soort})` : `${x.soort === 'stem' ? 'Stemklus: ' : ''}${x.tekst.slice(0, 80)}`}${x.telefoon ? ` (${x.telefoon})` : ''}`));
      if (x.soort === 'stem' && x.status === 'wacht' && !x.uitkomst) d.appendChild(el('div', 'taakUit', stemTelefoon() ? 'Wacht op zijn beurt.' : 'Wacht op een telefoon die stemmen kan maken. Dat kan nog geen enkele telefoon.'));
      if (x.uitkomst && !x.claude) d.appendChild(el('div', 'taakUit', x.uitkomst));
      return d;
    }));
  }


  // ---- De REKENBRUG: Claude (Cowork in Chrome, of een script in de Veronica-tab) stuurt kleine klussen naar de telefoons ----
  //
  // window.rekenbrug.taak({ soort, tekst, max_tokens, opties }) -> belofte met { id, soort, telefoon, tekst, ms, tokens, tokens_per_s, let_op }.
  // Alleen de vaste klussoorten (pool.js). Het antwoord is DATA van een klein model: het veld let_op zegt dat. Privé-kamer-klussen gaan hier NOOIT
  // doorheen (de kamer staat in JARVIS en kent deze brug niet). Voorrang 2: de eigen vragen van de eigenaar en de privé-kamer gaan voor.
  function brugTaak(inv) {
    if (volLokaal()) return Promise.reject({ fout: 'vol-lokaal', reden: 'Vol lokaal staat aan in Veronica: geen klussen van of voor Claude.', let_op: Pool.LET_OP });
    if (AlleenL.aan) return Promise.reject({ fout: 'alleen-lokaal', reden: 'Alleen lokaal staat aan in Veronica: er gaat niets naar Claude.', let_op: Pool.LET_OP });   // 550
    if (!S.bureau) return Promise.reject({ fout: 'bureau-uit', reden: 'Het Claude-bureau staat uit in Veronica.', let_op: Pool.LET_OP });
    if (!S.aan) return Promise.reject({ fout: 'pantser-uit', reden: 'Pantser staat uit. Zet in Veronica Pantser aan.', let_op: Pool.LET_OP });
    const v = Pool.valideer(inv);
    if (!v.ok) return Promise.reject({ fout: 'ongeldig', reden: v.reden, let_op: Pool.LET_OP });
    if (!S.rem.mag(v.soort)) return Promise.reject({ fout: 'rem', reden: `Te veel klussen van de soort ${v.soort} dit uur (hoogstens ${Pool.SOORTEN[v.soort].limiet}).`, let_op: Pool.LET_OP });
    S.rem.tel(v.soort);
    const id = nieuwId();
    // Een eigen deadline: een klus die zo lang niets oplevert krijgt een eerlijke tijdsuitslag (nooit eeuwig wachten).
    const wacht = Math.min(Number(inv && inv.wacht_s) > 0 ? Number(inv.wacht_s) * 1000 : 180000, 600000);
    const taak = {
      id, claude: true, soort: v.soort, tekst: Pool.maakPrompt(v.soort, v.tekst, v.opties), max_tokens: v.max_tokens, gewicht: v.gewicht, maat: undefined,
      voorrang: Pool.VOORRANG.claude, status: 'wacht', pogingen: 0, sinds: nu(), telefoon: null, uitkomst: null, uitgesloten: [],
      // 532: de klus zoals Claude hem gaf, voor de weg via de brievenbus (de telefoon maakt de prompt dan zelf, met dezelfde pool.js).
      ruw: { soort: v.soort, tekst: v.tekst, opties: v.opties }, deadline: nu() + wacht,
    };
    return new Promise((resolve, reject) => {
      S.beloften.set(id, { resolve, reject });
      S.taken.push(taak);
      setTimeout(() => {
        if (S.beloften.has(id) && (taak.status === 'wacht' || taak.status === 'bezig')) {
          const st = [...S.stromen.entries()].find(([, x]) => x.taakId === id);
          if (st) { st[1].reden = 'tijd'; st[1].ctrl.abort(); }
          afgebroken(taak, 'tijd', 'De klus duurde te lang.');
          tekenWachtrij();
        }
      }, wacht);
      tekenWachtrij();
      werkTik();
    });
  }
  // ---- 532: CLAUDE-KLUSSEN VIA DE BRIEVENBUS (als geen telefoon over het wifi te bereiken is) ----
  //
  // Dezelfde kaartjes als `tools/claude-postbus/stuur.mjs` (rekenpostbus.js, byte-gelijk met JARVIS): AES-GCM met een sleutel uit het
  // geheime ntfy-onderwerp, en de telefoon die het kaartje pakt stuurt het antwoord versleuteld terug. Alles gaat door de fetch-poort van
  // Veronica (Vol lokaal, de rem op ntfy). Langzamer dan het wifi: een telefoon kijkt eens per anderhalve minuut.
  const PostbusV = { verstuurd: 0, klaar: 0, mislukt: 0, POLL_MS: 10000, vraagBezig: false };
  async function postbusHttp(v) {
    try {
      const r = await fetch(v.url, { method: v.method || 'GET', headers: v.headers || {}, body: v.method === 'POST' ? v.data : undefined });
      return { status: r.status, data: await r.text() };
    } catch (e) { return { status: 0, data: '' }; }
  }
  // De relay pas als ELKE telefoon die zich meldt hem voor kaartjes leest (JARVIS 1.9.64); tot dan ntfy.sh, dat lezen ze allemaal al.
  function postbusBasis() {
    const harten = Object.values(HB.per).filter((h) => h && h.t && nu() - h.t <= K.HARTSLAG_VERS_MS);
    const allemaal = harten.length > 0 && harten.every((h) => h.versie && K.vergelijkVersie(h.versie, '1.9.64') >= 0);
    return RelayV.adres && allemaal ? RelayV.adres.replace(/\/+$/, '') : 'https://ntfy.sh';
  }
  // Kan het? Een geheim (het ntfy-onderwerp), de code, en minstens een telefoon die zich via de brievenbus meldt.
  function postbusKan() {
    if (!window.RekenPostbus || !S.ntfy || !S.ntfy.onderwerp || S.ntfy.aan === false || volLokaal() || thuisOffline()) return false;   // 1d: thuis-modus rekent alleen over direct wifi, nooit via de brievenbus
    return Object.values(HB.per).some((h) => h && h.t && nu() - h.t <= K.HARTSLAG_VERS_MS);
  }
  async function postbusDraai(taak) {
    taak.status = 'bezig';
    taak.telefoon = 'via de brievenbus';
    PostbusV.verstuurd += 1;
    tekenWachtrij();
    const ruw = taak.ruw; taak.ruw = null;                                     // niets van Claude's inhoud blijft langer liggen dan nodig
    try {
      const r = await window.RekenPostbus.stuurKaartje({
        // 678/663: al afgebroken (noodstop, stop) voor het kaartje op de post ging? Dan gaat het niet meer.
        http: (v) => (v.method === 'POST' && !S.beloften.has(taak.id) ? Promise.resolve({ status: 0, data: '' }) : postbusHttp(v)),
        basis: postbusBasis(), geheim: S.ntfy.onderwerp, id: taak.id,
        soort: ruw.soort, tekst: ruw.tekst, opties: ruw.opties, max_tokens: taak.max_tokens,
        wachtMs: Math.max(30000, (taak.deadline || nu() + 180000) - nu() - 2000), pollMs: PostbusV.POLL_MS,
        // Afgebroken (tijd, stop)? Dan niet langer de brievenbus bekijken: dat spaart verzoeken aan ntfy.
        wacht: (ms) => new Promise((klaar, weg) => setTimeout(() => (S.beloften.has(taak.id) ? klaar() : weg(new Error('afgebroken'))), ms)),
      });
      if (!S.beloften.has(taak.id)) return;                                     // al afgebroken (tijd, stop)
      if (r && !r.fout) {
        taak.status = 'klaar'; taak.klaar = nu();
        PostbusV.klaar += 1;
        S.tellers.klussen += 1; S.tellers.gelukt += 1;
        S.tellers.soort[taak.soort] = (S.tellers.soort[taak.soort] || 0) + 1;
        const b = S.beloften.get(taak.id);
        S.beloften.delete(taak.id);
        b.resolve(Object.assign({}, r, { via: 'brievenbus' }));
        taak.tekst = '';
      } else {
        PostbusV.mislukt += 1;
        afgebroken(taak, r && r.fout === 'geen-antwoord' ? 'tijd' : ((r && r.fout) || 'mislukt'), (r && r.reden) || 'De telefoon kon de klus niet afmaken.');
      }
    } catch (e) {
      PostbusV.mislukt += 1;
      if (S.beloften.has(taak.id)) afgebroken(taak, 'mislukt', 'De brievenbus nam het kaartje niet aan.');
    } finally { tekenWachtrij(); }
  }
  // 534: VRAGEN VAN VERONICA VIA DE BRIEVENBUS. Dezelfde kaartjes, met de eigen soort `vraag` (pool.EIGEN_SOORTEN) en `eigen: true`.
  // Alleen als ELKE telefoon die zich met een verse hartslag meldt JARVIS 1.9.64 of nieuwer heeft: een oudere kent de soort niet.
  // Geen antwoord: de vraag blijft staan en gaat over vijf minuten opnieuw; na drie keer een eerlijke uitslag.
  function postbusVraagKan() {
    if (!postbusKan()) return false;
    const harten = Object.values(HB.per).filter((h) => h && h.t && nu() - h.t <= K.HARTSLAG_VERS_MS);
    return harten.length > 0 && harten.every((h) => h.versie && K.vergelijkVersie(h.versie, '1.9.64') >= 0);
  }
  async function postbusVraag(taak) {
    PostbusV.vraagBezig = true;
    taak.status = 'bezig';
    taak.telefoon = 'via de brievenbus';
    PostbusV.verstuurd += 1;
    Opslag.taak(taak);
    tekenWachtrij();
    try {
      const r = await window.RekenPostbus.stuurKaartje({
        http: postbusHttp, basis: postbusBasis(), geheim: S.ntfy.onderwerp, id: taak.id, soort: 'vraag', eigen: true,
        tekst: String(taak.tekst || '').slice(0, Pool.MAX_TEKST), max_tokens: 600, wachtMs: 180000, pollMs: PostbusV.POLL_MS,
        // Pantser uit of noodstop: niet langer de brievenbus bekijken.
        wacht: (ms) => new Promise((klaar, weg) => setTimeout(() => (S.aan ? klaar() : weg(new Error('gestopt'))), ms)),
      });
      if (r && !r.fout) {
        taak.status = 'klaar'; taak.klaar = nu();
        taak.uitkomst = K.zonderDenken(String(r.tekst || ''));
        taak.telefoon = `${String(r.telefoon || 'een telefoon').slice(0, 60)}, via de brievenbus`;
        PostbusV.klaar += 1;
        S.tellers.klussen += 1; S.tellers.gelukt += 1;
        logRegel(`${String(r.telefoon || 'Een telefoon').slice(0, 60)} is klaar (via de brievenbus): ${taak.tekst.slice(0, 40)}`);
      } else {
        PostbusV.mislukt += 1;
        taak.pogingen = (taak.pogingen || 0) + 1;
        if (taak.pogingen >= 3) { taak.status = 'fout'; taak.uitkomst = 'Geen telefoon heeft geantwoord via de brievenbus (drie keer geprobeerd).'; }
        else { taak.status = 'wacht'; taak.telefoon = null; taak.volgendeBrief = nu() + 300000; }
      }
    } catch (e) {
      PostbusV.mislukt += 1;
      taak.status = 'wacht'; taak.telefoon = null; taak.volgendeBrief = nu() + 300000;
    } finally {
      PostbusV.vraagBezig = false;
      await Opslag.taak(taak);
      tekenWachtrij();
      werkTik();
    }
  }
  // 541: DE STEMKLUS. Alleen naar een telefoon die in een verse hartslag `kan: ['stem']` meldt (nu nog geen enkele), EEN tegelijk, gericht
  // aan die telefoon (zijn eigen stapel). Tot zo'n telefoon er is wacht de klus en zegt de wachtrij dat eerlijk.
  function stemTelefoon() {
    return Object.values(HB.per).find((h) => h && h.id && h.t && nu() - h.t <= K.HARTSLAG_VERS_MS && Array.isArray(h.kan) && h.kan.includes('stem')
      && h.voorkeur !== 'kern' && !h.dagelijks && !h.sparen && !h.pauze && !h.zandbak) || null;
  }
  async function stemTik(wachtend) {
    if (PostbusV.stemBezig || !postbusKan()) return;
    const taak = (wachtend || []).find((x) => x.soort === 'stem' && !(x.volgendeBrief > nu()));
    const h = taak ? stemTelefoon() : null;
    if (!h) return;
    PostbusV.stemBezig = true;
    taak.status = 'bezig'; taak.telefoon = `${h.naam || 'een telefoon'}, via de brievenbus`;
    await Opslag.taak(taak); tekenWachtrij();
    try {
      const r = await window.RekenPostbus.stuurKaartje({ http: postbusHttp, basis: postbusBasis(), geheim: S.ntfy.onderwerp, id: taak.id, soort: 'stem', eigen: true, naar: h.id,
        tekst: taak.tekst, wachtMs: 600000, pollMs: PostbusV.POLL_MS });
      if (r && !r.fout) { taak.status = 'klaar'; taak.klaar = nu(); taak.uitkomst = `Klaar op ${String(r.telefoon || h.naam || 'een telefoon').slice(0, 60)}${r.duurMs ? `, ${Math.round(r.duurMs / 1000)} s geluid` : ''}.`; }
      else { taak.status = 'wacht'; taak.telefoon = null; taak.volgendeBrief = nu() + 600000; taak.uitkomst = (r && r.reden) || 'Geen antwoord; ik probeer het later opnieuw.'; }
    } catch (e) { taak.status = 'wacht'; taak.telefoon = null; taak.volgendeBrief = nu() + 600000; }
    finally { PostbusV.stemBezig = false; await Opslag.taak(taak); tekenWachtrij(); }
  }
  function brugStatus() {
    const ps = pantserStand();
    const staten = poolStaten();
    return {
      versie: 1, bureau: S.bureau, pantser: S.aan, regel: ps.regel, klaar: ps.klaar, totaal: ps.totaal, klussenTegelijk: ps.tegelijk,
      telefoons: S.telefoons.map((t) => ({ naam: t.naam, klasse: staten[t.adres].klasse, model: staten[t.adres].model || null, tokens_per_s: staten[t.adres].tps || null, bezig: !!staten[t.adres].bezig, klaar: Pool.pantserRegel([t], staten, true).klaar === 1, laatste_klus_ms: S.klusMs[t.adres] || null })),
      wachtrij: S.taken.filter((x) => x.claude && x.status === 'wacht').length,
      bezig: S.taken.filter((x) => x.claude && x.status === 'bezig').length,
      tellers: JSON.parse(JSON.stringify(S.tellers)),
      soorten: Object.keys(Pool.SOORTEN),
      brievenbus: { kan: postbusKan(), verstuurd: PostbusV.verstuurd, klaar: PostbusV.klaar, mislukt: PostbusV.mislukt },
      let_op: Pool.LET_OP,
    };
  }
  function brugStop() {
    let n = 0;
    for (const x of S.taken) if (x.claude && (x.status === 'wacht' || x.status === 'bezig')) { afgebroken(x, 'gestopt', 'Gestopt via rekenbrug.stop().'); n += 1; }
    for (const st of S.stromen.values()) { const x = S.taken.find((k) => k.id === st.taakId); if (x && x.claude) { st.reden = 'gestopt'; st.ctrl.abort(); } }
    tekenWachtrij();
    return n;
  }
  function zetBureau(aan) {
    if (aan && AlleenL.aan) { logRegel('Alleen lokaal staat aan: het Claude-bureau blijft dicht. Zet eerst Alleen lokaal uit.'); aan = false; }   // 550
    S.bureau = !!aan;
    Opslag.schrijf('bureau', S.bureau).catch(() => {});
    if (!S.bureau) brugStop();
    logRegel(S.bureau ? 'Claude-bureau aan.' : 'Claude-bureau uit: klussen van Claude worden geweigerd.');
    tekenLive();
  }
  window.rekenbrug = Object.freeze({ taak: brugTaak, status: brugStatus, stop: brugStop, versie: 1 });

  // ---- Pantser, Vervang onderdeel, NOODSTOP ----
  // 456: de ene knop. De baas (JARVIS) opent of sluit zijn rekenpool (het OpenAI-adres); dit hoeft niet te lukken om hier te werken.
  async function pantserNaarBaas(aan) {
    if (!S.code || !kernNu()) return;
    try { await haal(`${kernNu()}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'pantser', aan: !!aan, van: 'veronica' }) }, 3000); } catch (e) { /* de baas is er niet: Veronica rekent zelf door */ }
  }
  function zetPantser(aan) {
    S.aan = !!aan;
    if (!aan) stopHoekRonde();                     // 678/653h
    try { localStorage.setItem('veronica-pantser', S.aan ? 'aan' : 'uit'); } catch (e) {}   // 595/596: de keuze overleeft een herlaadbeurt/zelf-update
    pantserNaarBaas(S.aan);
    $('pantserKnop').textContent = S.aan ? 'Pantser aan' : 'Pantser uit';
    $('pantserKnop').setAttribute('aria-pressed', String(S.aan));
    logRegel(S.aan ? 'Pantser aan: de telefoons worden opgeroepen en de wachtrij loopt.' : 'Pantser uit: geen nieuwe klussen; de telefoons rusten.');
    if (S.aan) {
      // Een knop: de baas roept alle telefoons op (ze melden zich zelf aan), dan meten we en testen we de snelheid.
      roepOp(true).then(() => meetRonde()).then(() => snelheidTik()).catch(() => {});
    } else {
      // Wat nog wacht op een telefoon krijgt een eerlijke uitslag; wat al loopt maakt zijn klus af, daarna rust de telefoon.
      for (const x of S.taken) if (x.claude && x.status === 'wacht') afgebroken(x, 'pantser-uit', 'Pantser staat uit.');
    }
    tekenLive();
    werkTik();
  }
  function vervang(adres) {
    const t = S.telefoons.find((x) => x.adres === adres);
    if (!t) return;
    staat(adres).vervangen = true;
    const st = S.stromen.get(adres);
    if (st) { st.reden = 'vervangen'; st.ctrl.abort(); } else logRegel(`Onderdeel vervangen: ${t.naam} krijgt geen werk meer.`);
    tekenLive();
  }
  // (3) VERGEET DEZE TELEFOON. Haalt een spooktegel meteen weg: uit de lijst, de (stale) hartslag weg zodat kaartenUitHarten hem
  // niet terugzet, en zijn adressen uit de bekende adressen. Dit sluit niets uit -- een telefoon die weer een eigen hartslag
  // stuurt, verschijnt vanzelf opnieuw. Een gekozen beheerder (kern) vergeten we niet per ongeluk; dat vraagt altijd eerst.
  async function vergeetTelefoon(adres) {
    const t = S.telefoons.find((x) => x.adres === adres);
    if (!t) return;
    const naam = t.naam || 'deze telefoon';
    const ja = await vraagJa(`"${naam}" uit de lijst halen? Stuurt hij weer een eigen hartslag, dan komt hij vanzelf terug.`);
    if (!ja) return;
    const id = t.id || null;
    const host = (/^http:\/\/([^:/]+)/.exec(t.jarvis || t.adres || '') || [])[1] || null;
    S.telefoons = S.telefoons.filter((x) => x !== t);
    // de bijbehorende hartslag(en) weg: op toestel-id, en anders op het adres dat deze tegel droeg
    for (const k of Object.keys(HB.per || {})) {
      const h = HB.per[k];
      if (!h) continue;
      if ((id && h.id === id) || (host && Array.isArray(h.adressen) && h.adressen.includes(host))) delete HB.per[k];
    }
    // uit de bekende adressen zodat het vinden hem niet meteen weer oppakt
    const weg = new Set([t.jarvis, t.adres].concat(t.alternatieven || []).filter(Boolean));
    if (Array.isArray(S.bekend)) S.bekend = S.bekend.filter((a) => !weg.has(a));
    try { await Opslag.schrijf('telefoons', S.telefoons); await Opslag.schrijf('hartslagen', HB.per); await Opslag.schrijf('bekend', S.bekend); } catch (e) { /* volgende ronde */ }
    logRegel(`${naam} uit de lijst gehaald. Met een eigen hartslag komt hij vanzelf terug.`);
    meld(`${naam} is uit de lijst gehaald.`);
    tekenLive();
  }
  // 678/663: ELK verzoek aan een model buiten de wachtrij om (snelheidsproef, test, meting, kern) meldt zich hier; de noodstop breekt ze
  // allemaal af. `n` telt de noodstops: wie ervoor begon en erna verder wil, ziet dat en stuurt niets meer.
  const NoodV = { n: 0, open: new Set() };
  function noodKoppel(ctrl) { NoodV.open.add(ctrl); return () => NoodV.open.delete(ctrl); }
  // 678/678: DE STOP VOOR DE PRIVÉ-HOEK, DE MICROFOON EN HET VOORLEZEN -- bij NOODSTOP, "stop alles" en Alles uit. `n` telt de stops: wie
  // ervoor begon, ziet dat na elk wachten en doet niets meer met wat terugkomt. `open` = wat meteen af te breken is (iets met abort()).
  const StopV = { n: 0, open: new Set() };
  function stopKoppel(iets) { StopV.open.add(iets); return () => StopV.open.delete(iets); }
  // Een verzoek dat de stop afbreekt, ook terwijl het antwoord nog binnenkomt (daarom wordt het hier helemaal gelezen).
  async function priveFetch(url, opties) {
    const ab = new AbortController(); const los = stopKoppel(ab);
    const buiten = opties && opties.signal; const door = () => ab.abort();
    if (buiten) { if (buiten.aborted) ab.abort(); else buiten.addEventListener('abort', door, { once: true }); }
    try {
      const r = await fetch(url, Object.assign({}, opties, { signal: ab.signal }));
      const lijf = await r.arrayBuffer();
      return new Response([204, 205, 304].includes(r.status) ? null : lijf, { status: r.status, headers: r.headers });
    } finally { los(); if (buiten) buiten.removeEventListener('abort', door); }
  }
  function stopAlDatLoopt() {
    StopV.n += 1;
    for (const x of [...StopV.open]) { try { x.abort(); } catch (e) { /* al klaar */ } }
    StopV.open.clear();
    stilNu();                                      // het voorlezen
    Spr.wacht = [];                                // zinnen die nog op een eerste tik wachtten
    if (Spr.opname) { try { Spr.opname.stop(); } catch (e) { /* al dicht */ } }   // de microfoon; neemOp gooit de opname weg
    if (LokUi.bezig === 'proef') { LokUi.stop = true; if (LokUi.proefAf) LokUi.proefAf(null); }
    AltijdV.rij = []; if (AltijdV.vad) AltijdV.vad.wis();   // wat al opgevangen was, voert niets meer uit (luisteren zelf blijft: "stop alles")
    AltijdV.doen = Promise.resolve(); AltijdV.bezigSinds = 0;   // 678/699: ook wat nog op zijn beurt wachtte
    if (VraagV.open) VraagV.open();                // elke open vraag, ook van een tik, is daarmee nee
    if (Hv.aan) zetHandenvrij(false, true);        // handenvrij zou de microfoon vanzelf weer openen
    const liep = OpdrV.bezig;
    stopHoekRonde();                               // 678/653h: ook een lopende zoekronde over de telefoons
    hoekLeeg();                                    // 678/736: velden en uitslagen leeg; wat op de telefoon open staat blijft open
    const open = liep || openNamen().length > 0 ? ["⛔ Gestopt. Wat open staat blijft staan. Zeg 'wis alles' om te wissen."] : [];
    if (SurfV.bezig && !OpdrV.bezig) surfPost({ actie: 'stop' }).catch(() => {});
    const teWissen = OpdrV.nogWissen.size;
    stopWisNogmaals();
    if (PriveUi) PriveUi.stop(open.concat(teWissen ? ['⏭️ Nog niet helemaal gewist. Ik probeer het niet meer vanzelf; zeg nog eens "wis alles".'] : []));
  }
  // 678/708 (bij 678/707): "STOP ALLES" LEGT OOK HET HELE REK STIL (ARTEMIS), tot iemand zelf op Hervat tikt. Met haal(), niet met surfPost: een
  // tweede stop mag dit verzoek niet afbreken. Een oude ARTEMIS kent alles-stop niet (400): dan de oude 'stop', en eerlijk zeggen wat dat is.
  const REKSTIL_SLEUTEL = 'veronica-rek-stil';
  const rekStilKnop = (aan) => { try { if (aan) localStorage.setItem(REKSTIL_SLEUTEL, '1'); else localStorage.removeItem(REKSTIL_SLEUTEL); } catch (e) { /* alleen nu */ } $('rekHervat').hidden = !aan; };
  async function rekSurf(actie) {   // -> { status, ok }; status 0 = geen antwoord
    const url = ARTEMIS_ADRES + 'surf';
    const r = await haal(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ code: S.code || '', sleutel: breinSleutel(), actie }) }, 35000).catch(() => null);
    if (!r) return { status: 0, ok: false };
    let d = null; try { d = await r.json(); } catch (e) { d = null; }
    return { status: r.status, ok: r.ok && !!d && d.ok !== false };
  }
  // 678/870: DE FILMSTAND. Een rektelefoon is even alleen camera. ARTEMIS doet het werk (weg /surf); hier de knoppen, en de telefoon krijgt ook van
  // Veronica geen rekenwerk: dezelfde vlag als bij "vervangen". De keuzelijst komt van ARTEMIS (de dagelijkse telefoon staat daar nooit in).
  const FilmV = { t: 0, bezig: false };
  function filmKeuzes() {
    const k = $('filmKeus'); const oud = k.value;
    const l = (RekAanw.lijst || []).filter((x) => x && x.sleutel);
    k.replaceChildren(...[{ sleutel: '', model: l.length ? 'Kies een telefoon' : 'Geen telefoon in beeld (doet ARTEMIS het?)' }].concat(l).map((x) => { const o = el('option', '', x.noem || x.model); o.value = x.sleutel; return o; }));
    k.value = l.some((x) => x.sleutel === oud) ? oud : '';
  }
  function filmMerk(d) {   // welke telefoon krijgt nu geen werk; en na het filmen doet hij weer mee
    const f = d && d.aan && d.toestel ? telefoonMetId(d.toestel) : null;
    for (const t of S.telefoons) {
      const s = staat(t.adres);
      if (f && t.adres === f.adres) { if (!s.filmt) { s.filmt = true; s.filmtAl = !!s.vervangen; vervang(t.adres); } }
      else if (s.filmt) { s.filmt = false; if (!s.filmtAl) s.vervangen = false; tekenLive(); }
    }
  }
  async function filmKijk() {   // hoogstens eens per minuut, en alleen na het lezen van de lijst van ARTEMIS
    if (!artemisGebruikt() || !(S.code || breinSleutel())) return;
    filmKeuzes();
    if (Date.now() - FilmV.t < 60000 || FilmV.bezig) return;
    // de telefoon in de filmstand staat niet in de lijst van ARTEMIS: mist er geen, dan valt er niets te vragen
    if (!S.telefoons.some((x) => staat(x.adres).filmt || (x.jarvis && x.id && !(RekAanw.lijst || []).some((y) => y.toestel === x.id)))) return;
    FilmV.t = Date.now(); const d = await surfPost({ actie: 'film-wie' }, 5000);
    if (d && typeof d.aan === 'boolean') filmMerk(d);   // geen antwoord: niets veranderen
  }
  async function filmDoe(actie) {
    const z = $('filmZin'); const tel = $('filmKeus').value;
    if (FilmV.bezig) return;
    if (actie === 'film-aan' && !tel) { z.textContent = 'Kies eerst een telefoon in de lijst.'; return; }
    FilmV.bezig = true; z.textContent = 'Bezig. Dit kan een minuut duren.';
    try {
      const d = await surfPost(Object.assign({ actie }, actie === 'film-aan' ? { telefoon: tel } : {}), 430000);
      z.textContent = d.zin || (d.fout === 'Onbekende actie.' ? 'ARTEMIS is nog oud en kent de filmstand niet.' : d.fout) || 'ARTEMIS gaf geen antwoord. Druk op Hoe ver is het.';
      if (actie !== 'film-stand') { const w = await surfPost({ actie: 'film-wie' }, 5000); if (w && typeof w.aan === 'boolean') filmMerk(w); } else if (typeof d.aan === 'boolean') filmMerk(d);
    } finally { FilmV.bezig = false; }
  }
  window.__filmMerk = filmMerk;
  const rekMeld = (zin) => { $('spraakZin').textContent = `🔊 ${zin}`; logRegel(zin); spreek(zin, 'noodstop'); };
  async function rekAllesStop() {
    if (!artemisGebruikt() || !(S.code || breinSleutel())) return;
    const r = await rekSurf('alles-stop');
    if (r.ok) { rekStilKnop(true); return; }
    if (r.status === 400) {
      await rekSurf('stop');
      rekMeld('Let op, het rek is niet helemaal stil. ARTEMIS is nog oud en kan alleen de schermen stoppen.');
      return;
    }
    rekStilKnop(true);   // misschien is het toch aangekomen: dan moet Hervat er zijn
    rekMeld(r.status ? 'Let op, het rek is niet helemaal stil. ARTEMIS kon niet alles stoppen.' : 'Let op, het rek is misschien niet helemaal stil. ARTEMIS antwoordde niet.');
  }
  async function rekAllesHervat() {   // alleen door een tik, nooit vanzelf en nooit met de stem
    const k = $('rekHervat'); k.disabled = true;
    try {
      const r = await rekSurf('alles-hervat');
      if (r.ok) { rekStilKnop(false); rekMeld('Goed, het rek mag weer werken.'); }
      else rekMeld('Hervatten is niet gelukt. Het rek staat nog stil. Probeer het nog eens, of druk op Hervat op de schermenwand.');
    } finally { k.disabled = false; }
  }
  async function noodstop() {
    S.aan = false;
    NulS.stop = true;                              // 462: ook een lopende nulmeting stopt
    avStop();                                       // 549: ook Avengers assemble stopt (geen laatkomers meer)
    SlimV.stop = true;                              // 550: ook een lopende slimheidsmeting
    TrapV.stop = true;                              // 553: ook de trap van klein naar groot
    if (ZoekwandV.prive) ZoekwandV.prive.wis();     // 555: de privé-zoekwand is meteen leeg
    stopAlDatLoopt();                              // 678/678: de privé-hoek, de microfoon en het voorlezen
    rekAllesStop().catch(() => {});                // 708: ook het rek; niet op de telefoons hieronder wachten
    NoodV.n += 1;
    for (const c of NoodV.open) c.abort();
    NoodV.open.clear();
    StapelV.stop = true; OnderzoekV.stop = true; AlgOnderzoekV.stop = true;   // 678/663: ook de zoekstapel en het onderzoek
    if (GesprekV.ab) GesprekV.ab.abort();
    $('pantserKnop').textContent = 'Pantser uit';
    $('pantserKnop').setAttribute('aria-pressed', 'false');
    for (const st of S.stromen.values()) { st.reden = 'noodstop'; st.ctrl.abort(); }
    for (const x of S.taken) if (x.claude && (x.status === 'wacht' || x.status === 'bezig')) afgebroken(x, 'noodstop', 'NOODSTOP in Veronica.');
    try { localStorage.setItem('veronica-pantser', 'uit'); } catch (e) {}   // 595/596: na een noodstop blijft het pantser ook na herladen uit
    pantserNaarBaas(false);                       // ook de rekenpool van de baas dicht
    logRegel(K.veronicaZin(S.karakter, 'noodstop'));
    spreek(K.veronicaZin(S.karakter, 'noodstop'), 'noodstop');
    waarschuw('noodstop', K.veronicaZin('hulpdienst', 'noodstop'), true);
    const uitslag = await Promise.all(S.telefoons.map(async (t) => {
      try {
        const r = await haal(`${t.adres}/v1/server/stop`, { method: 'POST', headers: kop(t) }, 3000);
        return r.ok ? `${t.naam}: gestopt` : r.status === 404 ? `${t.naam}: kon niet (REST API Integration staat uit)` : `${t.naam}: kon niet (${r.status})`;
      } catch (e) { return `${t.naam}: geen antwoord`; }
    }));
    for (const z of uitslag) logRegel(z);
    const nietGestopt = uitslag.filter((z) => !/: gestopt$/.test(z));
    if (nietGestopt.length) {   // 678/699: niet alleen in het logboek
      const zin = `Let op, niet overal gestopt. ${nietGestopt.join('. ')}.`;
      $('spraakZin').textContent = `🔊 ${zin}`; spreek(zin, 'noodstop');
    }
    logRegel('Weer aanzetten: op elke telefoon OlliteRT openen en Start Server tikken.');
    tekenLive();
  }

  // 452b: de stekkers van de baas overnemen, ELKE keer dat Veronica de lijst leest (niet alleen bij het koppelen):
  // een stekker die later wordt toegevoegd of gevonden moet vanzelf verschijnen. true = er veranderde iets.
  async function neemStekkersOver(l) {
    const nieuw = l.stekkers || [];
    const gevonden = l.stekkersGevonden || [];
    // 463b: een nieuwe zoekronde van de baas komt als logregel in Veronica (wat er gescand is).
    const sc = l.stekkerScan || null;
    if (sc && (!S.stekkerScan || sc.leeftijdMs < S.stekkerScan.leeftijdMs)) logRegel(K.scanZin(sc));
    S.stekkerScan = sc || S.stekkerScan;
    const veranderd = JSON.stringify(nieuw) !== JSON.stringify(S.stekkers) || JSON.stringify(gevonden) !== JSON.stringify(S.stekkersGevonden);
    if (!veranderd) return false;
    S.stekkers = nieuw;
    S.stekkersGevonden = gevonden;
    await Opslag.schrijf('stekkers', S.stekkers);
    return true;
  }
  // 452b: "Dit is de ventilator" / "Dit is de lader". Veronica stuurt alleen de keuze (mac + rol, met de code); de baas
  // zoekt de stekker in wat hij zelf vond en vertrouwt hem. Een onbekende mac doet niets.
  // 463b: "Zoek nu", "Stekker toevoegen op adres" en de rol van een bestaande stekker. Alles gaat via de baas (met de code).
  async function stekkerRoep(lijf, goed, fout) {
    if (!S.code) { logRegel('Dit kan pas na het koppelen met de hoofdtelefoon.'); return false; }
    try {
      const a = await haal(`${kernNu()}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify(Object.assign({ van: 'veronica' }, lijf)) }, 5000);
      if (!a.ok) throw new Error(String(a.status));
      logRegel(goed);
      return true;
    } catch (e) { logRegel(fout); return false; }
  }
  const zoekStekkersNu = () => stekkerRoep({ soort: 'stekker-zoek' }, 'Zoek nu doorgegeven aan de baas. Binnen een minuut staat hier wat hij vond.', 'Het zoeken kon niet naar de baas (geen antwoord). Probeer het zo nog eens.');
  async function voegStekkerOpAdresToe(ip, rol) {
    const schoon = String(ip || '').trim();
    const m = /^(\d{1,3}(?:\.\d{1,3}){3})$/.exec(schoon);
    if (!m || !K.isEigenNet(m[1])) { logRegel('Dat adres hoort niet bij je eigen wifi. Kijk het adres na in je router of in de Tasmota-pagina.'); return; }
    if (!['laden', 'meter', 'ventilator'].includes(rol)) return;
    await stekkerRoep({ soort: 'stekker-adres', ip: m[1], rol }, `Stekker op ${m[1]} doorgegeven aan de baas als ${rol === 'laden' ? 'lader' : rol === 'meter' ? 'meter' : 'ventilator'}. Hij kijkt of het Tasmota is en voegt hem toe.`, `Het adres ${m[1]} kon niet naar de baas (geen antwoord). Probeer het zo nog eens.`);
  }
  // 533: de knop draagt de sleutel van de stekker; het verzoek naam, huidige rol en (als bekend) id, zodat JARVIS 1.9.64 de goede kiest.
  const kiesStekkerNieuweRol = (sleutel, rol) => { const st = stekkerVoor(sleutel); if (!st) return; const naam = st.naam; return stekkerRoep(Object.assign({ soort: 'stekker-rol', naam, huidigeRol: st.rol, rol }, st.id ? { id: st.id } : {}), `${naam}: nieuwe rol (${rol === 'laden' ? 'lader' : rol === 'meter' ? 'meter' : 'ventilator'}) doorgegeven aan de baas.`, `${naam}: de nieuwe rol kon niet naar de baas. Probeer het zo nog eens.`); };
  async function kiesStekkerRol(mac, rol) {
    if (!S.code || !['ventilator', 'laden', 'meter'].includes(rol) || !/^[0-9A-F:]{12,17}$/.test(mac)) return;
    const g = S.stekkersGevonden.find((x) => x.mac === mac);
    try {
      const a = await haal(`${kernNu()}/jarvis/roep`, { method: 'POST', headers: { 'X-Koppelcode': S.code }, body: JSON.stringify({ soort: 'stekker-kies', mac, rol, van: 'veronica' }) }, 4000);
      if (!a.ok) throw new Error(String(a.status));
      S.stekkersGevonden = S.stekkersGevonden.filter((x) => x.mac !== mac);
      logRegel(`${g ? g.naam : 'Stekker'}: doorgegeven aan de baas als ${rol === 'laden' ? 'lader' : rol === 'meter' ? 'meter' : 'ventilator'}. Binnen een minuut staat hij bij de stekkers.`);
    } catch (e) {
      logRegel('De keuze kon niet naar de baas (geen antwoord). Probeer het zo nog eens.');
    }
    tekenLive();
  }

  // ---- Koppelen: de vertrouwde lijst EEN keer overnemen van de hoofdtelefoon ----
  async function bewaarLijst(l) {
    if (l.kern) l.telefoons = K.herstelKernAdres(l.telefoons, l.kern);   // 450: het adres dat antwoordde
    if (Array.isArray(l.ledenIds) && l.ledenIds.length) HartAdresV.ledenIds = l.ledenIds;   // 539
    pasHartenToe(l.telefoons);
    S.telefoons = metHartKaarten(l.telefoons);
    await neemStekkersOver(l);
    if (l.kern) S.kern = l.kern;
    if (l.code) S.code = l.code;
    S.bekend = K.voegBekendToe(S.bekend, [l.kern].concat(l.alt || [], l.bekend || [], l.telefoons.map((t) => t.jarvis)));
    await Opslag.schrijf('bekend', S.bekend);
    if (l.ntfy) { S.ntfy = l.ntfy; await Opslag.schrijf('ntfy', S.ntfy); tekenNtfy(); ledenStroom(); }
    if (l.nieuweTelefoon) { S.download = l.nieuweTelefoon; await Opslag.schrijf('download', S.download); }
    neemPostbusVers(l.postbusAdres);   // 487: alleen in het geheugen
    await neemUpdateSleutelOver(l.updateSleutel, l.updateRepo);
    if (l.eigenaar && !S.eigenaarZelf) { S.eigenaar = l.eigenaar; await Opslag.schrijf('eigenaar', S.eigenaar); }
    await Opslag.schrijf('telefoons', S.telefoons);
    await Opslag.schrijf('kern', S.kern);
    await Opslag.schrijf('code', S.code);
    tekenKoppelStand();
    logRegel(`${S.telefoons.length} vertrouwde ${S.telefoons.length === 1 ? 'telefoon' : 'telefoons'} overgenomen.`);
    tekenLive();
    meetRonde();
  }
  async function koppelMetCode() {
    const kern = K.normaalAdres($('kernAdres').value, K.JARVIS_POORT);
    const code = String($('kernCode').value || '').replace(/\D/g, '');
    const vak = $('koppelMelding');
    if (!kern) { vak.textContent = 'Dat adres ken ik niet. Typ het adres dat de hoofdtelefoon bij Apparaten, Veronica toont.'; return; }
    if (!/^\d{6}$/.test(code)) { vak.textContent = 'De code is zes cijfers.'; return; }
    vak.textContent = 'Even kijken…';
    const t0 = nu();
    try {
      const r = await haal(`${kern}/jarvis/vertrouwd`, { headers: { 'X-Koppelcode': code } }, 4000);
      if (r.status === 401) { vak.textContent = 'Die code klopt niet.'; return; }
      if (r.status === 429) { vak.textContent = 'Te vaak een foute code. Wacht een minuut.'; return; }
      if (!r.ok) { vak.textContent = `De hoofdtelefoon gaf ${r.status}. Is JARVIS daar 1.9.0 of nieuwer?`; return; }
      const l = K.leesVertrouwd(await r.json());
      l.kern = kern; l.code = code;
      if (!l.telefoons.length) { vak.textContent = 'Er staan nog geen vertrouwde telefoons op de hoofdtelefoon.'; return; }
      await bewaarLijst(l);
      vak.textContent = `Klaar: ${l.telefoons.length} ${l.telefoons.length === 1 ? 'telefoon' : 'telefoons'}.`;
      toonScherm('live');
    } catch (e) {
      zegKoppel(await waaromGeenAntwoord(kern, t0, 4000), true);
    }
  }
  async function koppelMetQrTekst(tekst) {
    let l = K.leesQr(tekst);
    if (l && l.token) l = await koppelMetToken(l);
    if (!l || !l.telefoons.length) { if (!$('koppelMelding').textContent || /Even/.test($('koppelMelding').textContent)) $('koppelMelding').textContent = 'Dat is geen QR van JARVIS voor Veronica.'; return false; }
    await bewaarLijst(l);
    zegKoppel(`Klaar: ${l.telefoons.length} ${l.telefoons.length === 1 ? 'telefoon' : 'telefoons'}.`, false);
    toonScherm('live');
    return true;
  }
  // Het eenmalige token uit de QR terugsturen; dan komen de code en de lijst EEN keer mee.
  async function koppelMetToken(q) {
    const vak = $('koppelMelding');
    vak.textContent = 'Even…';
    // Eerst het adres uit de QR, dan de andere adressen erin (hetzelfde toestel op het andere netwerk).
    for (const adres of [q.kern].concat(q.alt || [])) {
      const t0 = nu();
      try {
        const r = await haal(`${adres}/jarvis/koppel`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t: q.token, ik: { soort: 'veronica' } }) }, 5000);
        if (r.status === 403 || r.status === 429) { zegKoppel('Deze QR is verlopen of al gebruikt. Tik in JARVIS op "Nieuwe koppelcode voor Veronica" en scan opnieuw.', true); return null; }
        if (!r.ok) { vak.textContent = `De hoofdtelefoon gaf ${r.status}.`; return null; }
        const l = K.leesPakket(await r.json());
        if (!l) { vak.textContent = 'Het antwoord klopt niet.'; return null; }
        l.kern = adres;
        l.alt = (q.alt || []).concat(q.kern);
        return l;
      } catch (e) { if (adres === q.kern) q.eersteDuur = nu() - t0; /* dit adres niet: het volgende */ }
    }
    zegKoppel(await waaromGeenAntwoord(q.kern, nu() - (q.eersteDuur || 0), 5000), true);
    return null;
  }
  // ---- 1.9.14: VERONICA TOONT ZELF DE QR (12 oktober: "Veronica moet een QR code laten zien") ----
  // Niet gekoppeld: meteen een grote QR met een EENMALIGE sleutel (vijf minuten, een keer). JARVIS scant hem en
  // vertrouwt de sleutel op zijn eigen server. Veronica zoekt de telefoon dan zelf: haar eigen adres (een
  // WebRTC-kandidaat) en de adressen in hetzelfde net op poort 8080, een paar tegelijk. Ze stuurt NOOIT de sleutel,
  // alleen een bewijs (HMAC), en het antwoord komt versleuteld terug. Lukt het eigen adres niet: een veld voor het
  // adres van de telefoon. De code staat nooit in de QR.
  const VQ = { sleutel: null, vorige: null, tot: 0, klok: null, zoekt: false, eigen: undefined, extra: [], zoekKlok: null, briefSinds: 0, briefLaatst: 0, briefBezig: false, briefGezien: new Set(), briefEerst: 0, briefFouten: 0, briefStand: null, stroom: null, zelfZoeken: false,
    // 449: wat Veronica ziet, voor het blok "Wat zie ik" (een schermfoto zegt dan alles).
    diag: { kandidaten: [], eigenBron: null, briefLaatst: 0, poging: null, gescand: 0 } };
  // 1.9.17: ALLE kandidaten verzamelen (niet de eerste), en alleen echte thuisnetten houden: op een Chromebook is
  // de eerste vaak 100.115.92.x, het interne net van ChromeOS (de eerste echte proef, 13 oktober).
  // 449 (het echte huis, 13 oktober): de kandidaten komen niet altijd allemaal in een ronde (de ene keer wel
  // 192.168.68.x, de andere keer niet). Nu tot drie rondes, ALLE kandidaten samen, en het laatst gevonden thuisnet
  // ONTHOUDEN voor als het een keer niet lukt.
  const EIGEN_SLEUTEL = 'veronica.eigenNet';
  function iceRonde(ms) {
    return new Promise((klaar) => {
      let pc = null, klaarGemeld = false;
      const regels = [];
      const eind = () => { if (klaarGemeld) return; klaarGemeld = true; try { if (pc) pc.close(); } catch (e) { /* al dicht */ } klaar(regels); };
      const wacht = setTimeout(eind, ms);
      try {
        pc = new RTCPeerConnection({ iceServers: [] });
        pc.createDataChannel('veronica');
        pc.onicecandidate = (e) => { if (e && e.candidate) regels.push(e.candidate.candidate); else { clearTimeout(wacht); eind(); } };
        pc.createOffer().then((o) => pc.setLocalDescription(o)).catch(() => { clearTimeout(wacht); eind(); });
      } catch (e) { clearTimeout(wacht); eind(); }
    });
  }
  async function eigenAdressen() {
    const regels = [];
    for (let ronde = 0; ronde < 3; ronde++) {
      regels.push(...await iceRonde(3500));
      if (K.thuisAdressenUitKandidaten(regels).length) break;
    }
    VQ.diag.kandidaten = Array.from(new Set(regels.map((r) => (/ ([0-9a-f.:]+|[0-9a-z-]+\.local) \d+ typ/i.exec(r) || [])[1]).filter(Boolean)));
    let uit = K.thuisAdressenUitKandidaten(regels);
    VQ.diag.eigenBron = uit.length ? 'gevonden' : null;
    if (uit.length) {
      try { localStorage.setItem(EIGEN_SLEUTEL, JSON.stringify({ t: Date.now(), adressen: uit })); } catch (e) { /* alleen voor nu */ }
    } else {
      try {
        const o = JSON.parse(localStorage.getItem(EIGEN_SLEUTEL) || 'null');
        if (o && Array.isArray(o.adressen)) { uit = o.adressen.filter((a) => K.isThuisNet(String(a))); if (uit.length) VQ.diag.eigenBron = 'onthouden'; }
      } catch (e) { /* niets onthouden */ }
    }
    return uit;
  }
  // 476: de baas is weg (ander wifi): de QR van Veronica zelf in de kaart, met de reden erbij, en zelf zoeken.
  function herstelQr(reden, waar) {
    VQ.herstel = true;
    VQ.herstelWaar = waar === 'nieuw' ? 'nieuw' : 'koppel';   // 480: ook in het paneel "QR voor een nieuwe telefoon"
    if (VQ.herstelWaar === 'nieuw') $('nieuwQrPaneel').hidden = false;
    VQ.herstelReden = `Ik kan de baas niet bereiken. ${String(reden || '').trim()} Ander wifi? Scan deze QR met de BAAS-telefoon (JARVIS, Koppel met Veronica): dan geeft hij zijn nieuwe adres door. Net bijgewerkt? Open JARVIS dan eerst een keer op de telefoon. Ondertussen zoek ik zelf op het netwerk.`.replace(/\s+/g, ' ');
    tekenVeronicaQr(herstelVak());
    logRegel('Koppelen: de baas antwoordt niet; ik toon de QR van Veronica zelf en zoek de telefoons opnieuw.');
    zoekTelefoon();
    herstelZoek();
  }
  // 513 (19 oktober): DE RIJBRIEF (kern.js, rijBriefVerzoek). Bij elke nieuwe QR legt Veronica haar brievenbus en de code van de
  // rij versleuteld klaar onder een onderwerp dat alleen de scanner van DEZE QR kent. Zo begint een vers geinstalleerde telefoon
  // geen eigen brievenbus meer, en wordt hij werker als er al een baas is. Een keer per QR; zonder brievenbus niets.
  async function legRijBrief(s) {
    const o = S.ntfy && S.ntfy.onderwerp;
    if (!o || volLokaal()) return false;
    const baas = (S.telefoons || []).find((t) => t.adres === S.kern);
    try {
      const v = await K.rijBriefVerzoek(s, { onderwerp: o, code: S.code, werker: gekoppeld(), baasNaam: baas ? baas.naam : '' }, Date.now());
      if (!v) return false;
      const r = await fetch(v.url, { method: v.method, headers: v.headers, body: v.data });
      return r.ok;
    } catch (e) { return false; }
  }
  const herstelVak = () => $(VQ.herstelWaar === 'nieuw' ? 'nieuwQrBeeld' : 'koppelQrBeeld');
  function tekenVeronicaQr(doel) {
    VQ.vorige = VQ.sleutel;
    VQ.sleutel = K.nieuweSleutel();
    VQ.tot = nu() + K.VERONICA_QR_MS;
    legRijBrief(VQ.sleutel);   // 513: wie deze QR scant, krijgt haar brievenbus en de rij (via de brievenbus, zonder wifi)
    if (!VQ.vorige) VQ.briefSinds = Math.floor(Date.now() / 1000) - 60;
    const vak = doel || (VQ.herstel ? herstelVak() : $('veronicaQrBeeld')), tekst = K.veronicaQrTekst(VQ.sleutel);
    if (typeof window.qrcode !== 'function') { vak.textContent = 'De QR-maker ontbreekt. Herlaad Veronica (Ctrl+Shift+R).'; return; }
    const q = window.qrcode(0, 'M');
    q.addData(tekst);
    q.make();
    vak.innerHTML = q.createSvgTag(10, 16);   // alleen uit de QR-bibliotheek: vierkantjes, geen tekst van buiten
    const svg = vak.querySelector('svg');
    if (svg) { svg.classList.add('qr-plaatje'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'QR-code: scan mij met JARVIS'); }
    clearInterval(VQ.klok);
    const zet = () => {
      if (gekoppeld() && !VQ.herstel) { clearInterval(VQ.klok); return; }
      const rest = Math.max(0, Math.ceil((VQ.tot - nu()) / 1000));
      const tel = `Nog ${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')} geldig. Werkt een keer.`;
      // 476: in de herstelstand staat de reden erbij, in het vak van de koppelkaart.
      if (VQ.herstel) $(VQ.herstelWaar === 'nieuw' ? 'nieuwQrTijd' : 'koppelQrTijd').textContent = `${VQ.herstelReden} ${tel}`;
      else $('veronicaQrTijd').textContent = tel;
      if (!rest) tekenVeronicaQr();   // vanzelf een nieuwe
    };
    zet();
    VQ.klok = setInterval(zet, 1000);
  }
  // Een adres proberen met een sleutel: het bewijs erheen, het versleutelde antwoord openen.
  async function probeerVeronica(adres, s) {
    const n = K.nieuweSleutel();
    const p = await K.veronicaBewijs(s, n);
    // 449: text/plain = een "eenvoudig" verzoek, ZONDER OPTIONS-voorvraag. Die voorvraag bleef in het echte huis
    // hangen (pending) en hield de zoekronde op. JARVIS leest het lijf toch zonder naar het soort te kijken.
    const r = await haal(`${adres}/jarvis/veronica`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ n, p }) }, VQ.briefGezien.has(adres) ? 4000 : 1500);
    if (r.status !== 200) return { status: r.status };
    const d = await r.json();
    const l = K.leesPakket(JSON.parse(await K.veronicaOpen(s, d.iv, d.data)));
    if (!l) return { status: 'onleesbaar' };
    l.kern = adres;
    return { lijst: l };
  }
  async function zoekRonde(adressen) {
    let i = 0, gevonden = null;
    const werker = async () => {
      while (!gevonden && !Bijwerk.nieuw && (VQ.extra.length || i < adressen.length)) {
        const adres = VQ.extra.length ? VQ.extra.shift() : adressen[i++];   // een ingevuld adres gaat voor
        const belangrijk = VQ.briefGezien.has(adres) || adres === K.normaalAdres($('veronicaAdres').value, K.JARVIS_POORT);
        VQ.diag.gescand += 1;
        try {
          let u = await probeerVeronica(adres, VQ.sleutel);
          // Net een nieuwe QR, en de telefoon kent de vorige nog: die mag ook (een keer, dezelfde vijf minuten).
          if (u.status === 403 && VQ.vorige) u = await probeerVeronica(adres, VQ.vorige);
          if (u.lijst) gevonden = u.lijst;
          if (belangrijk) VQ.diag.poging = { adres, t: nu(), uitkomst: u.lijst ? 'gekoppeld' : `antwoord ${u.status}` };
        } catch (e) {
          /* geen telefoon op dit adres */
          if (belangrijk) VQ.diag.poging = { adres, t: nu(), uitkomst: e && e.name === 'AbortError' ? 'geen antwoord (te lang gewacht)' : 'geen verbinding (netwerkfout)' };
        }
      }
    };
    await Promise.all(Array.from({ length: 6 }, werker));   // 449: hoogstens zes tegelijk (Chrome heeft een grens)
    return gevonden;
  }
  // DE BRIEVENBUS (13 oktober): na de scan legt JARVIS zijn adres versleuteld klaar (kern.js, leesBrief).
  // 449: EEN doorlopende verbinding voor de huidige en de vorige sleutel samen, in plaats van elke vier seconden een
  // vraag. Met vragen kreeg Veronica in het echte huis na een paar minuten "429" van ntfy.sh (ongeveer twaalf vragen
  // per minuut per internetadres), noemde dat "niet te bereiken", en de telefoon -- zelfde internetadres -- kon zijn
  // eigen brief er niet meer in kwijt. Nu: een verbinding per vijf minuten (bij een nieuwe QR). Een 429 heet "druk".
  function briefStroom() {
    if (!VQ.sleutel) return;
    const sleutels = [VQ.sleutel, VQ.vorige].filter(Boolean);
    const sleutelTekst = sleutels.join('|');
    const oud = VQ.stroom;
    if (oud && oud.sleutelTekst === sleutelTekst && (oud.loopt || nu() < oud.wachtTot)) return;
    if (oud && oud.loopt) oud.ctrl.abort();
    const st = VQ.stroom = { sleutelTekst, loopt: true, ctrl: new AbortController(), wachtTot: 0 };
    (async () => {
      let fout = null;
      try {
        const onderwerpen = await Promise.all(sleutels.map((x) => K.briefOnderwerp(x)));
        const r = await fetch(K.briefStroomUrl(onderwerpen, VQ.briefSinds), { signal: st.ctrl.signal, cache: 'no-store' });
        if (r.status === 429) fout = 'druk';
        else if (!r.ok) fout = 'weg';
        else {
          VQ.briefStand = 'verbonden'; VQ.briefFouten = 0;
          if (r.body && r.body.getReader) {
            const lezer = r.body.getReader(), dec = new TextDecoder();
            let rest = '';
            for (;;) {
              const { value, done } = await lezer.read();
              if (done) break;
              rest += dec.decode(value, { stream: true });
              const regels = rest.split('\n');
              rest = regels.pop();
              for (const regel of regels) await briefRegel(regel, sleutels);
            }
            if (rest.trim()) await briefRegel(rest, sleutels);
          } else {
            for (const regel of (await r.text()).split('\n')) await briefRegel(regel, sleutels);
          }
        }
      } catch (e) { if (!st.ctrl.signal.aborted) fout = 'weg'; }
      st.loopt = false;
      if (st.ctrl.signal.aborted) return;
      if (fout === 'druk') { VQ.briefStand = 'druk'; st.wachtTot = nu() + 30000; }
      else if (fout) { VQ.briefFouten += 1; VQ.briefStand = 'weg'; st.wachtTot = nu() + 10000; }
      else st.wachtTot = nu() + 1000;   // de verbinding ging dicht (zelden bij ntfy): over een seconde weer open
    })();
  }
  function stopBriefStroom() { if (VQ.stroom && VQ.stroom.loopt) VQ.stroom.ctrl.abort(); VQ.stroom = null; }
  async function briefRegel(regel, sleutels) {
    let m;
    try { m = JSON.parse(regel); } catch (e) { return; }
    if (!m || (m.event && m.event !== 'message')) return;   // open/keepalive: geen brief
    VQ.diag.briefLaatst = nu();
    for (const s of sleutels) {
      for (const a of await K.leesBrief(s, regel)) {
        if (VQ.briefGezien.has(a)) continue;
        VQ.briefGezien.add(a);
        VQ.extra.unshift(a);
        if (!VQ.briefEerst) VQ.briefEerst = nu();
      }
    }
  }
  // 13 oktober: de zin onder de QR komt uit EEN plek (kern.js, koppelStand), voor elke manier van vastlopen.
  function toonZoekStand(begin) {
    const st = K.koppelStand({ msSinds: nu() - begin, plan: VQ.plan, briefAdressen: [...VQ.briefGezien], briefMsSinds: VQ.briefEerst ? nu() - VQ.briefEerst : 0,
      briefFouten: VQ.briefFouten, briefStand: VQ.briefStand, zelfZoeken: !!VQ.zelfZoeken, eigenNetten: (VQ.eigen || []).map(K.netVan), online: navigator.onLine !== false, toestemming: lnaToestemming });
    tekenDiag();
    const vak = $('veronicaZoekStand');
    if (vak.textContent !== st.zin) vak.textContent = st.zin;
    $('veronicaAdresBlok').hidden = !st.adresVeld;
  }
  // 449: "Wat zie ik" -- alles wat Veronica weet, zonder geheimen (geen sleutel, geen inhoud van de brief).
  const klokTijd = (t) => (t ? new Date(t).toLocaleTimeString('nl-NL') : 'nog niets');
  function tekenDiag() {
    const vak = $('koppelDiagLijst');
    if (!vak) return;
    const d = VQ.diag, p = d.poging;
    const rijen = [
      ['Eigen adressen', (VQ.eigen && VQ.eigen.length ? VQ.eigen.join(', ') : 'geen thuisadres gevonden') + (d.eigenBron === 'onthouden' ? ' (onthouden van vorige keer)' : '')],
      ['Alle kandidaten', d.kandidaten.length ? d.kandidaten.join(', ') : 'geen'],
      ['Brievenbus', { verbonden: 'verbonden', druk: 'te druk (429), wacht even', weg: 'niet bereikbaar' }[VQ.briefStand] || 'nog niet verbonden'],
      ['Laatste bericht van de brievenbus', klokTijd(d.briefLaatst)],
      ['Adres dat de telefoon doorgaf', VQ.briefGezien.size ? [...VQ.briefGezien].map((a) => a.replace('http://', '')).join(', ') : 'nog geen'],
      ['Laatste verbindingspoging', p ? `${p.adres.replace('http://', '')}: ${p.uitkomst} (${klokTijd(p.t)})` : 'nog geen'],
      ['Adressen geprobeerd', String(d.gescand)],
    ];
    const sleutel = JSON.stringify(rijen);
    if (vak.dataset.stand === sleutel) return;
    vak.dataset.stand = sleutel;
    vak.replaceChildren(...rijen.flatMap((r) => [el('dt', '', r[0]), el('dd', '', r[1])]));   // alleen tekst, nooit html
  }
  // 449 (het echte huis, 13 oktober, gemeten door Cowork): Veronica zocht ZELF honderden adressen af terwijl de QR er
  // stond. Die hingen allemaal (adressen die niet bestaan), Chrome heeft een grens aan gelijktijdige verbindingen, en
  // daardoor kwam de brievenbus niet meer door -- "ntfy.sh is nu niet te bereiken". Nu, in deze volgorde:
  //  1. eerst het eigen adres, voordat er iets anders loopt;
  //  2. dan ALLEEN de brievenbus;
  //  3. komt er een adres binnen: alleen DAT adres (en een ingevuld adres);
  //  4. blind zoeken alleen na de knop "Zoek zelf", hoogstens zes tegelijk, het eigen net eerst.
  async function zoekTelefoon() {
    if (VQ.zoekt) return;
    VQ.zoekt = true;
    try {
      if (VQ.eigen === undefined || !VQ.eigen.length) VQ.eigen = await eigenAdressen();
      const begin = nu();
      VQ.extra = []; VQ.briefEerst = 0; VQ.briefFouten = 0; VQ.plan = null;
      briefStroom();
      let laatsteVeld = null;
      VQ.zoekKlok = setInterval(() => {
        briefStroom();
        if (!gekoppeld() && !VQ.herstel) toonZoekStand(begin);
        const v = K.normaalAdres($('veronicaAdres').value, K.JARVIS_POORT);
        if (v && v !== laatsteVeld) { laatsteVeld = v; VQ.extra.push(v); }
      }, 1000);
      while ((!gekoppeld() || VQ.herstel) && !$('scherm-koppel').hidden) {
        const veld = K.normaalAdres($('veronicaAdres').value, K.JARVIS_POORT);
        const plan = K.zoekPlan(VQ.eigen, S.bekend);
        if (veld) laatsteVeld = veld;
        VQ.plan = plan;
        // Wat er IS: een ingevuld adres en het adres uit de brief. Pas na "Zoek zelf" de rest.
        const voor = (veld ? [veld] : []).concat([...VQ.briefGezien]).filter((a, i, l) => l.indexOf(a) === i);
        const adressen = VQ.zelfZoeken ? voor.concat(plan.adressen.filter((a) => !voor.includes(a))) : voor;
        if (!VQ.herstel) toonZoekStand(begin);
        const l = adressen.length || VQ.extra.length ? await zoekRonde(adressen) : null;
        if (l) {
          const herstel = VQ.herstel;
          VQ.vorige = null; VQ.sleutel = null; VQ.herstel = false; VQ.herstelReden = ''; clearInterval(VQ.klok);
          await bewaarLijst(l);
          if (herstel) { logRegel('De baas gaf via de QR zijn nieuwe adres door. Ik kijk weer mee.'); $('koppelQrBeeld').replaceChildren(); $('koppelQrTijd').textContent = ''; }
          $('veronicaZoekStand').textContent = '';
          zegKoppel(`Klaar: ${l.telefoons.length} ${l.telefoons.length === 1 ? 'telefoon' : 'telefoons'}. Scan deze QR met de volgende telefoon.`, false);
          logRegel('Gekoppeld vanaf de QR van Veronica.');
          toonScherm('koppel');
          return;
        }
        await slaap(adressen.length ? 3000 : 1000);
      }
    } finally { VQ.zoekt = false; clearInterval(VQ.zoekKlok); stopBriefStroom(); }
  }
  const slaap = (ms) => new Promise((z) => setTimeout(z, ms));
  function startVeronicaQr() {
    if (gekoppeld() && !VQ.herstel) return;
    if (!VQ.sleutel || nu() >= VQ.tot) tekenVeronicaQr();
    zoekTelefoon();
  }

  // VERONICA LAAT EEN QR ZIEN voor een nieuwe telefoon: eenmalig, vijf minuten. Daarvoor vraagt
  // ze met de code een token bij de hoofdtelefoon; de code zelf staat NIET in de QR.
  // 1.9.6: OOK OP HET SCHERM KOPPELEN, meteen zichtbaar (daar stond eerst alleen een scan-knop).
  // Dezelfde functie tekent in het grote paneel (knop bovenaan) of in het vak op Koppelen.
  let qrKlok = null;
  async function toonNieuweTelefoonQr(waar) {
    const opKoppel = waar === 'koppel';
    const vak = $(opKoppel ? 'koppelQrBeeld' : 'nieuwQrBeeld');
    const tijd = $(opKoppel ? 'koppelQrTijd' : 'nieuwQrTijd');
    if (!opKoppel) $('nieuwQrPaneel').hidden = false;
    vak.textContent = 'Even… ik vraag de baas om een koppelcode.';
    tijd.textContent = '';
    if (!S.kern || !S.code) {
      vak.textContent = opKoppel
        ? 'Eerst Veronica koppelen: scan de QR van Veronica met JARVIS.'
        : 'Koppel Veronica eerst met de hoofdtelefoon (Koppelen).';
      return;
    }
    // 476: NOOIT op "Even..." blijven staan. Komt er binnen acht seconden niets, dan de terugval: de QR van Veronica zelf.
    let klaar = false;
    const wachter = setTimeout(() => { if (!klaar) herstelQr('De baas antwoordde niet binnen acht seconden.', opKoppel ? 'koppel' : 'nieuw'); }, 8000);
    let t = null, waarom = null;
    const t0 = nu();
    try {
      const r = await haal(`${kernNu()}/jarvis/koppeltoken`, { method: 'POST', headers: { 'X-Koppelcode': S.code } }, 4000);
      if (r.ok) t = (await r.json()).t;
    } catch (e) { t = null; try { waarom = await waaromGeenAntwoord(kernNu(), t0, 4000); } catch (x) { waarom = null; } }
    klaar = true;
    clearTimeout(wachter);
    const tekst = K.koppelQrTekst(kernNu(), t);
    if (typeof window.qrcode !== 'function') { vak.textContent = 'De QR-maker ontbreekt. Herlaad Veronica (Ctrl+Shift+R).'; return; }
    if (!tekst) {
      // 476: de baas is niet te bereiken (ander wifi?). Dan de QR van Veronica zelf: de baas scant hem en geeft zijn
      // nieuwe adres door (brievenbus), en Veronica zoekt ondertussen zelf. Een kaart zonder QR helpt niemand.
      // 480: OOK in het paneel bovenaan. "Nu geen QR" liet de eigenaar met lege handen staan: koppelen was helemaal dicht.
      herstelQr(waarom || 'De hoofdtelefoon gaf geen koppelcode.', opKoppel ? 'koppel' : 'nieuw');
      return;
    }
    VQ.herstel = false; VQ.herstelReden = '';
    const q = window.qrcode(0, 'M');
    q.addData(tekst);
    q.make();
    vak.innerHTML = q.createSvgTag(8, 16);   // alleen uit de QR-bibliotheek: vierkantjes, geen tekst van buiten
    const svg = vak.querySelector('svg');
    if (svg) { svg.classList.add('qr-plaatje'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'QR-code voor een nieuwe telefoon'); }
    const tot = nu() + 5 * 60 * 1000;
    clearInterval(qrKlok);
    const zet = () => {
      const rest = Math.max(0, Math.ceil((tot - nu()) / 1000));
      tijd.textContent = rest > 0 ? `Nog ${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')} geldig. Werkt een keer.` : 'Verlopen. Tik nog eens voor een nieuwe.';
      if (!rest) { vak.replaceChildren(); clearInterval(qrKlok); }
    };
    zet();
    qrKlok = setInterval(zet, 1000);
    logRegel('QR voor een nieuwe telefoon getoond (vijf minuten, een keer).');
  }
  // 1.9.12: TWEE LEZERS. De ingebouwde van Chrome (BarcodeDetector) bestaat alleen op ChromeOS, macOS
  // en Android. Daarbuiten -- of als hij faalt -- leest jsQR het beeld zelf. Vroeger stond er dan
  // "Deze browser kan hier geen QR lezen", en daarmee kon je Veronica niet koppelen.
  function maakQrLezer(video) {
    let ingebouwd = null;
    try { if ('BarcodeDetector' in window) ingebouwd = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { ingebouwd = null; }
    const doek = document.createElement('canvas');
    return async function lees() {
      if (ingebouwd) {
        try { const c = await ingebouwd.detect(video); return c.length ? c[0].rawValue : null; } catch (e) { ingebouwd = null; }
      }
      if (typeof window.jsQR !== 'function') return null;
      const w = video.videoWidth, h = video.videoHeight;
      if (!w || !h) return null;
      doek.width = w; doek.height = h;
      const x = doek.getContext('2d', { willReadFrequently: true });
      x.drawImage(video, 0, 0, w, h);
      const r = window.jsQR(x.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
      return r ? r.data : null;
    };
  }
  async function scanQr() {
    const vak = $('koppelMelding');
    if ((!('BarcodeDetector' in window) && typeof window.jsQR !== 'function') || !navigator.mediaDevices) { vak.textContent = 'Deze browser kan hier geen QR lezen. Gebruik het adres en de code.'; return; }
    let stroom;
    try { stroom = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch (e) { vak.textContent = 'Geen camera (of geen toestemming). Klik links van het adres op het slotje en zet Camera op Toestaan, of gebruik het adres en de code.'; return; }
    const video = $('qrVideo');
    video.hidden = false;
    video.srcObject = stroom;
    await video.play();
    vak.textContent = 'Houd de QR van JARVIS voor de camera.';
    const lees = maakQrLezer(video);
    const stop = () => { stroom.getTracks().forEach((x) => x.stop()); video.hidden = true; };
    const eind = nu() + 60000;
    // 1.9.13 (punt 6): ELKE GELEZEN QR MAAR EEN KEER VERSTUREN. De QR blijft in beeld, en elke 300 ms
    // werd hetzelfde eenmalige token opnieuw gestuurd; was het eerste al aangekomen, dan zei de tweede
    // "verlopen of al gebruikt". Een nieuwe QR (JARVIS: Nieuwe koppelcode) wordt wel weer gelezen.
    const gestuurd = new Set();
    while (nu() < eind) {
      try {
        const tekst = await lees();
        if (tekst && !gestuurd.has(tekst)) {
          gestuurd.add(tekst);
          if (await koppelMetQrTekst(tekst)) { stop(); return; }
        }
      } catch (e) { /* volgende beeld */ }
      await new Promise((r) => setTimeout(r, 300));
    }
    stop();
    vak.textContent = 'Geen QR gezien. Houd de QR stil en dichterbij, of gebruik het adres en de code.';
  }

  // ---- DE WANDSTAND: alleen de prestatiekaarten, groot, volledig scherm ----
  // Met de knop, of VANZELF na twee minuten zonder muis of toetsen op het Live-scherm (de
  // thuispost naast het rek). Echt volledig scherm mag een browser alleen na een tik of toets;
  // die eerste tik doet het dan. "← Terug" (of Esc) gaat terug.
  const Wand = { aan: false, auto: true, stilT: nu() };
  function volScherm() {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  }
  function zetWand(aan, waarom) {
    Wand.aan = !!aan;
    document.body.classList.toggle('wand', Wand.aan);
    $('wandKnop').setAttribute('aria-pressed', String(Wand.aan));
    if (Wand.aan) {
      toonScherm('live');
      if (waarom === 'knop') volScherm();
      vraagWakker();
      logRegel(waarom === 'vanzelf' ? 'Wandstand: twee minuten niets aangeraakt.' : 'Wandstand aan.');
    } else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    tekenWand();
  }
  function tekenWand() {
    if (!Wand.aan) return;
    $('wandKlok').textContent = K.klokZin(nu()).slice(0, 5);
    $('wandZin').textContent = $('veronicaZegt').textContent || $('pantserZin').textContent;
  }
  async function wisselWandAuto() {
    Wand.auto = !Wand.auto;
    await Opslag.schrijf('wandAuto', Wand.auto);
    $('wandAutoKnop').textContent = `Wandstand vanzelf: ${Wand.auto ? 'aan' : 'uit'}`;
    $('wandAutoKnop').setAttribute('aria-pressed', String(Wand.auto));
  }
  function wandTik() {
    if (Wand.aan) { tekenWand(); return; }
    if (Wand.auto && S.telefoons.length && !$('scherm-live').hidden && $('nieuwQrPaneel').hidden && nu() - Wand.stilT >= 120000) zetWand(true, 'vanzelf');
  }

  // ---- Wakker blijven, volledig scherm ----
  async function wakker() {
    if (S.wakeLock || S.wilWakker) {
      try { localStorage.setItem('veronica-wakker-rek', 'uit'); } catch (e) { /* alleen voor nu */ }   // 678 (20 nov): de knop wint van "vanzelf aan voor het rek"
      S.wilWakker = false; await Opslag.schrijf('wakker', false);
      if (S.wakeLock) { try { await S.wakeLock.release(); } catch (e) { /* al los */ } }
      S.wakeLock = null; tekenWakker(); return;
    }
    try { localStorage.removeItem('veronica-wakker-rek'); } catch (e) { /* alleen voor nu */ }
    S.wilWakker = true; await Opslag.schrijf('wakker', true);
    await vraagWakker();
  }
  // Het scherm aan houden. Na een slaapstand of een herstart laat Chrome het slot los; zolang je
  // het gevraagd hebt, vraagt Veronica het zelf opnieuw zodra ze weer zichtbaar is.
  async function vraagWakker() {
    if (!S.wilWakker || S.wakeLock) { tekenWakker(); return; }
    if (!('wakeLock' in navigator)) { $('wakkerZin').textContent = 'Deze browser kan het scherm niet aan houden. Zet slapen uit in de instellingen van de Chromebook.'; return; }
    try {
      S.wakeLock = await navigator.wakeLock.request('screen');
      S.wakeLock.addEventListener('release', () => { S.wakeLock = null; tekenWakker(); });
    } catch (e) { S.wakeLock = null; }
    tekenWakker();
  }
  function tekenWakker() {
    $('wakkerKnop').textContent = S.wakeLock ? 'Scherm blijft aan' : (S.wilWakker ? 'Scherm aan (wacht op Chrome)' : 'Houd het scherm aan');
    $('wakkerKnop').setAttribute('aria-pressed', String(!!S.wakeLock));
  }
  function tekenLog() {
    const v = $('log');
    if (v) metScroll(() => morphKinderen(v, S.log.slice(0, 12).map((x) => el('div', '', `${K.klokZin(x.t)} · ${x.zin}`))));
  }
  // ---- De updateplek van JARVIS (1.9.7) ----
  // Geen sleutel = een zin, geen fout. Met sleutel: hoogstens eens per uur, alleen als je op
  // Koppelen kijkt, de nieuwste versie navragen (een verzoek naar api.github.com).
  const UpdV = { gekoppeld: false, nieuwste: null, gevraagd: 0 };
  async function neemUpdateSleutelOver(t, repo) {
    if (repo && repo !== S.updateRepo) { S.updateRepo = repo; await Opslag.schrijf('updateRepo', repo); }
    const geldig = K.leesUpdateSleutel(t);
    if (!geldig || geldig === await Kluis.lees('updateSleutel')) return;
    await Kluis.zet('updateSleutel', geldig);
    UpdV.gekoppeld = true;
    logRegel('Updateplek van JARVIS gekoppeld (van de baas).');
    tekenUpdatePlek();
  }
  async function tekenUpdatePlek() {
    const vak = $('updatePlekStand');
    if (!vak) return;
    const t = await Kluis.lees('updateSleutel');
    UpdV.gekoppeld = !!t;
    if (!t) { vak.textContent = 'Updateplek van JARVIS: niet gekoppeld. Die komt vanzelf mee als Veronica gekoppeld is met een baas die hem heeft.'; return; }
    vak.textContent = `Updateplek van JARVIS: gekoppeld.${UpdV.nieuwste ? ` Nieuwste versie: ${UpdV.nieuwste}.` : ''}`;
    if (nu() - UpdV.gevraagd < 60 * 60 * 1000 || !S.updateRepo) return;
    UpdV.gevraagd = nu();
    try {
      const r = await fetch(`https://api.github.com/repos/${S.updateRepo}/releases/latest`, { headers: { Authorization: `Bearer ${t}`, Accept: 'application/vnd.github+json' } });
      if (!r.ok) return;
      const j = await r.json();
      const v = /^v?(\d+\.\d+\.\d+)$/.exec(String(j.tag_name || ''));
      if (v) { UpdV.nieuwste = v[1]; vak.textContent = `Updateplek van JARVIS: gekoppeld. Nieuwste versie: ${v[1]}.`; }
    } catch (e) { /* geen internet: geen getal */ }
  }

  // 1.9.13: WAT ER TE ZIEN IS HANGT AF VAN OF VERONICA AL GEKOPPELD IS.
  //  - niet gekoppeld: geen knop "QR voor een nieuwe telefoon" bovenaan (die gaf een wit, doodlopend
  //    scherm zonder QR, en daar liep het op 11 oktober op vast); op Koppelen ALLEEN "Veronica
  //    koppelen", bovenaan, met de grote scanknop;
  //  - wel gekoppeld: de knop bovenaan, en op Koppelen eerst de QR voor een nieuwe telefoon.
  function gekoppeld() { return !!(S.kern && S.code); }
  function tekenKoppelStand() {
    const ja = gekoppeld();
    $('nieuwQrKnop').hidden = !ja;
    $('nieuwBlok').hidden = !ja;
    $('zelfQr').hidden = ja;   // 1.9.14: dezelfde kaart; zonder koppeling de QR van Veronica zelf
    $('gekoppeldTeller').textContent = ja ? K.gekoppeldZin(S.telefoons) : '';
    tekenDownload();
  }
  // 1.9.14: KAART 2, "JARVIS op een nieuwe telefoon zetten". De link komt van JARVIS (de ondertekende link uit
  // de postbus, privé, hoogstens zeven dagen). Geen link of verlopen = geen QR, en een eerlijke zin.
  function tekenDownload() {
    const vak = $('downloadQrBeeld'), stand = $('downloadStand');
    const d = S.download, vast = d && d.vast ? d.vast : null, verlopen = !vast && !!(d && d.tot && Date.parse(d.tot) < nu());
    const link = vast || (d && d.apk);
    if (!d || verlopen || typeof window.qrcode !== 'function') {
      vak.replaceChildren();
      vak.hidden = true;
      stand.textContent = !gekoppeld() ? 'Deze QR komt zodra Veronica een telefoon kent: de link komt van JARVIS.'
        : verlopen ? 'De downloadlink is verlopen. Open JARVIS op de baas-telefoon even: dan komt er vanzelf een nieuwe.'
          : !d ? 'Nog geen downloadlink. Koppel JARVIS eerst aan de postbus (scan in JARVIS de code van de beheerpagina); dan komt hij hier vanzelf.'
            : 'De QR-maker ontbreekt. Herlaad Veronica (Ctrl+Shift+R).';
      return;
    }
    if (vak.dataset.apk !== link) {
      const q = window.qrcode(0, 'L');
      q.addData(link);
      q.make();
      vak.innerHTML = q.createSvgTag(4, 16);   // alleen uit de QR-bibliotheek: vierkantjes, geen tekst van buiten
      const svg = vak.querySelector('svg');
      if (svg) { svg.classList.add('qr-plaatje'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'QR-code: JARVIS downloaden'); }
      vak.dataset.apk = link;
    }
    vak.hidden = false;
    // 499: de vaste link verloopt niet. Na het installeren vraagt JARVIS zelf om mee te doen (Bluetooth); dan is "Laat toe" genoeg.
    if (vast) { stand.textContent = 'Deze link verloopt niet en geeft altijd de nieuwste JARVIS. Na het installeren JARVIS openen; daarna is "Laat toe" genoeg. Alleen voor je eigen telefoons: deel hem niet.'; return; }
    stand.textContent = `${d.tot ? `Deze link werkt tot ${new Date(d.tot).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' })}. ` : ''}Alleen voor je eigen telefoons: deel hem niet.`;
  }
  // 1.9.14: MEERDERE TELEFOONS ACHTER ELKAAR. Zolang Koppelen open staat kijkt Veronica elke vijf seconden bij
  // de baas of er een telefoon bij is gekomen. Zo ja: de naam in de teller, en meteen een verse QR (de oude is
  // gebruikt). Alleen op dit scherm, dus geen doorlopend verkeer.
  let volgKlok = null;
  async function volgNieuweTelefoons() {
    if ($('scherm-koppel').hidden || !gekoppeld()) { clearInterval(volgKlok); volgKlok = null; return; }
    let l = null;
    try {
      const r = await haal(`${kernNu()}/jarvis/vertrouwd`, { headers: { 'X-Koppelcode': S.code } }, 3000);
      if (r.ok) l = K.leesVertrouwd(await r.json());
    } catch (e) { return; }
    if (!l) return;
    l.telefoons = K.herstelKernAdres(l.telefoons, kernNu());   // 450
    if (l.nieuweTelefoon && (!S.download || S.download.apk !== l.nieuweTelefoon.apk || S.download.vast !== l.nieuweTelefoon.vast)) { S.download = l.nieuweTelefoon; await Opslag.schrijf('download', S.download); }
    neemPostbusVers(l.postbusAdres);   // 487: alleen in het geheugen
    const namen = l.telefoons.length ? K.nieuweNamen(S.telefoons, l.telefoons) : [];
    if (namen.length) {
      S.telefoons = metHartKaarten(l.telefoons);
      await Opslag.schrijf('telefoons', S.telefoons);
      zegKoppel(`Erbij: ${namen.join(', ')}. Scan de nieuwe QR met de volgende telefoon.`, false);
      logRegel(`Gekoppeld: ${namen.join(', ')}.`);
      tekenLive();
      toonNieuweTelefoonQr('koppel');
    }
    tekenKoppelStand();
  }
  function startVolgen() {
    if (volgKlok || !gekoppeld()) return;
    volgKlok = setInterval(volgNieuweTelefoons, 5000);
  }
  function toonScherm(naam) {
    const wasHoek = !$('scherm-prive').hidden;
    document.body.classList.toggle('simpel', naam === 'praat');   // 678/329: het praatscherm (alleen spreekknop, veld en antwoord)
    for (const s of ['live', 'wachtrij', 'koppel', 'prive', 'meer', 'gesprek']) { $(`scherm-${s}`).hidden = s !== naam; const t = $(s === 'meer' ? 'meerKnop' : `tab-${s}`); if (t) t.setAttribute('aria-pressed', String(s === naam)); }   // 556: Meer is een eigen scherm
    if ($('hoofdKnoppen')) $('hoofdKnoppen').hidden = naam !== 'live' && naam !== 'praat';
    if (naam === 'gesprek') gesprekStand().catch(() => {});   // 678/153
    if (naam === 'meer') tekenLokaalKeus();   // 549: de grote knoppen en de LNA-regel alleen op Live (Koppelen houdt zijn QR in beeld)
    if ($('lnaRegel')) tekenLna();
    if (naam !== 'prive' && PriveUi && PriveUi.open) PriveUi.dicht();   // 466: de hoek gaat dicht zodra je weggaat
    if (naam === 'prive' && PriveUi) PriveUi.teken();
    if (wasHoek && naam !== 'prive') hoekWeg();   // 678/736: dicht = weg
    if (naam === 'prive') priveSchermenStart(); else priveSchermenStop();   // 678/155: de schermen van het rek, alleen zolang je in de hoek bent
    if (naam === 'prive') { priveRekTeken(); PriveRekV.tik = PriveRekV.tik || setInterval(() => { if (!$('scherm-prive').hidden) priveRekTeken(); }, 5000); }   // 659: de rektelefoons op het tabblad zelf, uit de hartslag
    // 1.9.6: op Koppelen staat de QR voor een nieuwe telefoon er meteen (geen extra tik).
    if (naam === 'wachtrij') { tekenTakenverdeling(true); tekenZoekwand('gewoon'); }
    if (naam !== 'prive') surfSchermenStop();   // 678/100: de live schermen van de telefoons gaan dicht en leeg zodra je de hoek verlaat
    if (naam !== 'prive' && ZoekwandV.prive) { ZoekwandV.prive.wis(); if ($('zwPriveTegels')) $('zwPriveTegels').replaceChildren(); }   // 555: de privé-wand gaat leeg zodra je de hoek verlaat
    if (naam === 'prive') tekenZoekwand('prive');
    if (naam === 'prive' && !wasHoek) nogOpenZeg();
    if (naam === 'koppel') tekenKoppelStand();
    if (naam === 'koppel' && gekoppeld() && !$('koppelQrBeeld').querySelector('svg')) toonNieuweTelefoonQr('koppel');
    if (naam === 'koppel' && (!gekoppeld() || VQ.herstel)) startVeronicaQr();   // 1.9.14; 476: ook in de herstelstand
    if (naam === 'koppel' && gekoppeld()) startVolgen();
    if (naam === 'koppel') tekenUpdatePlek();
  }

  // ---- Start ----

  // ---- 523: ZOEKEN OP BETEKENIS IN DE PRIVÉ-HOEK (prive-betekenis.js) ----
  // De rekenlaag rekent; een betekenismodel (BetekenisM.embedder) komt er pas bij als het LOKAAL klaarstaat, en tot dan rekenen de
  // woorddelen. Dit stuk raakt geen netwerk en bewaart niets.
  const BetekenisM = { embedder: null, naam: '', stand: 'geen', procent: 0, prefixVraag: null, prefixStuk: null };
  // 523b: EmbeddingGemma in de browser (betekenis-model.js). Alleen na een tik ophalen (of als het eerder al eens gehaald is: dan
  // komt het uit de opslag van de browser). Het ophalen gaat door de ene poort van Veronica, dus Vol lokaal houdt het tegen.
  const BETEKENIS_SLEUTEL = 'veronica-betekenis-model';
  const BETEKENIS_CACHE = 'veronica-betekenis';   // 523c: de service worker laat deze staan bij een nieuwe versie
  async function betekenisModelLaden() {
    if (typeof BetekenisModel === 'undefined' || BetekenisM.stand === 'laden' || BetekenisM.stand === 'klaar') return BetekenisM.stand;
    if (volLokaal()) { BetekenisM.stand = 'lokaal'; return BetekenisM.stand; }
    BetekenisM.stand = 'laden'; BetekenisM.procent = 0;
    try {
      // 523c: eerst het kaartje (de kast), anders de opslag van de browser.
      let browser = null;
      try { browser = typeof caches !== 'undefined' ? await caches.open(BETEKENIS_CACHE) : null; } catch (e) { browser = null; }
      const cache = BetekenisModel.kaartjeCache(KaartjeL, browser);
      const m = await BetekenisModel.laad({ importeer: (pad) => import(pad), opVoortgang: (p) => { BetekenisM.procent = p; }, cache });
      Object.assign(BetekenisM, { embedder: m.embedder, naam: m.naam, stand: 'klaar', prefixVraag: BetekenisModel.PREFIX_VRAAG, prefixStuk: BetekenisModel.PREFIX_STUK });
      try { localStorage.setItem(BETEKENIS_SLEUTEL, '1'); } catch (e) { /* dan de volgende keer weer een tik */ }
    } catch (e) { BetekenisM.stand = volLokaal() ? 'lokaal' : 'fout'; }
    return BetekenisM.stand;
  }

  // 641 (super-jarvis, fase 1b, keuze c): WHISPER IN DE BROWSER (stt-model.js). Zelfde patroon als het betekenismodel: alleen via
  // de ENE poort ophalen (Vol lokaal houdt het tegen), de browser/het kaartje bewaren het, daarna versta ik ook zonder internet.
  // Geen telefoon nodig; nooit Google. Zo luistert Veronica thuis-offline helemaal lokaal.
  const SttM = { verstaander: null, naam: '', stand: 'geen', procent: 0, wacht: false };
  const STT_SLEUTEL = 'veronica-luister-model';
  const STT_CACHE = 'veronica-luister';   // de service worker laat deze cache staan bij een nieuwe versie
  async function luisterModelLaden() {
    if (typeof SttModel === 'undefined' || SttM.stand === 'laden' || SttM.stand === 'klaar') return SttM.stand;
    if (volLokaal()) { SttM.stand = 'lokaal'; luisterModelUiVernieuw(); return SttM.stand; }
    SttM.stand = 'laden'; SttM.procent = 0; luisterModelUiVernieuw();
    try {
      let browser = null;
      try { browser = typeof caches !== 'undefined' ? await caches.open(STT_CACHE) : null; } catch (e) { browser = null; }
      const cache = SttModel.kaartjeCache(KaartjeL, browser);
      const m = await SttModel.laad({ importeer: (pad) => import(pad), opVoortgang: (p) => { SttM.procent = Math.max(0, Math.min(100, Math.round(Number(p) || 0))); luisterModelUiVernieuw(); }   /* 678 (20 nov): nooit meer dan 100% (er stond 103%) */, cache });
      Object.assign(SttM, { verstaander: m.verstaander, naam: m.naam, stand: 'klaar' });
      try { localStorage.setItem(STT_SLEUTEL, '1'); } catch (e) { /* dan de volgende keer weer een tik */ }
    } catch (e) { SttM.stand = volLokaal() ? 'lokaal' : 'fout'; }
    luisterModelUiVernieuw();
    return SttM.stand;
  }
  // De opname (Float32 @16k) lokaal omzetten in tekst. Geen audio of tekst verlaat de pagina.
  async function transcribeerLokaal(samples) {
    if (SttM.stand !== 'klaar' || !SttM.verstaander) return null;
    try { const tekst = await SttM.verstaander(samples); return tekst || null; } catch (e) { return null; }
  }
  function luisterModelZin() { return typeof SttModel === 'undefined' ? '' : SttModel.zin(SttM.stand, SttM.stand === 'laden' && SttM.procent ? `${SttM.procent}%` : ''); }
  // 641: de stand van het luistermodel LIVE tonen -- in Meer (#luisterModelZin) altijd, en op de microfoon-regel (#spraakZin)
  // alleen als iemand op de microfoon wacht (SttM.wacht), zodat het percentage meeloopt zonder iets anders te overschrijven.
  function luisterModelUiVernieuw() {
    try {
      if ($('luisterModelZin')) $('luisterModelZin').textContent = luisterModelZin();
      if ($('luisterModelKnop')) { const k = $('luisterModelKnop'); k.hidden = !(typeof SttModel !== 'undefined' && SttM.stand !== 'klaar' && SttM.stand !== 'laden'); }
      if (SttM.wacht && $('spraakZin')) $('spraakZin').textContent = `🎤 ${luisterModelStandZin()}`;
    } catch (e) { /* alleen een scherm */ }
  }
  // De zin bij een microfoon-tik als er (nog) niet lokaal verstaan kan worden. Nooit "via Google": lokaal-eerst (641, op verzoek van de eigenaar).
  function luisterModelStandZin() {
    const s = SttM.stand;
    const pct = s === 'laden' && SttM.procent ? ` (${SttM.procent}%)` : '';
    if (s === 'klaar') return 'Ik verstond je niet goed — zeg het nog eens, ik luister lokaal.';
    if (s === 'laden') return `Ik haal het luistermodel op${pct}. Zodra het klaar is versta ik je lokaal, ook zonder internet. Probeer het zo nog eens.`;
    if (s === 'lokaal') return 'Vol lokaal staat aan: ik luister niet via Google. Wacht tot het luistermodel klaar is, of zet Vol lokaal uit.';
    if (s === 'fout') return 'Het luistermodel kon niet worden opgehaald. Ik probeer het opnieuw; kijk anders even of er internet is.';
    return 'Ik heb geen telefoon vrij en nog geen luistermodel. Ik haal het luistermodel eenmalig op; probeer het zo nog eens.';
  }
  function toonLuisterModelStand() { SttM.wacht = true; luisterModelUiVernieuw(); }
  function priveBetekenisLaag() {
    if (typeof PriveBetekenis === 'undefined') return null;
    let laag = null; let met;
    const huidig = () => {
      if (!laag || met !== BetekenisM.embedder) {
        met = BetekenisM.embedder;
        laag = PriveBetekenis.maak(met ? { embedder: met, embedderNaam: BetekenisM.naam, prefixVraag: BetekenisM.prefixVraag || undefined, prefixStuk: BetekenisM.prefixStuk || undefined } : {});
      }
      return laag;
    };
    const model = typeof BetekenisModel === 'undefined' ? null : {
      stand: () => BetekenisM.stand,
      zin: () => BetekenisModel.zin(BetekenisM.stand, BetekenisM.stand === 'laden' && BetekenisM.procent ? `${BetekenisM.procent}%` : ''),
      laad: () => betekenisModelLaden(),
    };
    // Eerder al eens gehaald: dan laadt het bij de eerste zoekvraag vanzelf uit de opslag van de browser (geen tweede tik).
    const eerder = () => { try { return localStorage.getItem(BETEKENIS_SLEUTEL) === '1'; } catch (e) { return false; } };
    const zoek = async (store, vraag, n) => {
      if (model && BetekenisM.stand === 'geen' && eerder()) await betekenisModelLaden();
      return huidig().zoek(store, vraag, n);
    };
    return { zoek, methode: () => huidig().methode(), model };
  }

  // ---- 470: DE WEG VAN DE PRIVÉ-HOEK NAAR EEN MODEL (prive-model.js) ----
  // Het enige stukje rond de hoek dat het netwerk aanraakt, en alleen naar het lokale adres dat de eigenaar in de hoek koos,
  // met de schakelaar aan. Standaard uit. De regels en de test: prive-model.js, check_prive_model.js.
  function priveModelLaag() {
    if (typeof PriveModel === 'undefined' || typeof PriveHoek === 'undefined') return null;
    return PriveModel.maak({
      fetch: priveFetch, nu, isLokaal: PriveHoek.isLokaalAdres,
      instellingen: () => (PriveUi && PriveUi.store ? PriveUi.store.instellingen : null),
      inHoek: (adres) => { const r = priveRijen().find((x) => x.adres === adres || x.motorAdres === adres); return r ? r.priveSleutel === true : null; },
      sleutel: () => PriveMotorSleutel.waarde,   // 481: de eigen privé-sleutel van deze Chromebook (nooit de rij-code)
    });
  }
  // ---- 536: PRAAT MET DE RIJ (privepost.js) ----
  // Net als priveModelLaag BUITEN het blok van de hoek: dit is het netwerkstuk. Alleen de RELAY (nooit ntfy.sh), alleen met de
  // privé-sleutel van deze Chromebook, alleen als minstens een verse hartslag zegt dat die telefoon de privé-post leest (privePost).
  // Vol lokaal = niets. Niets van de vraag of het antwoord komt in logRegel of de opslag.
  const PrivePostV = { post: null, van: null };
  function priveRijLaag() {
    if (typeof PrivePost === 'undefined' || !window.RekenPostbus) return null;
    const stand = () => {
      if (volLokaal()) return { klaar: false, reden: 'Vol lokaal staat aan: er gaat niets naar buiten.' };
      if (!PrivePost.basisGeldig(RelayV.adres)) return { klaar: false, reden: 'de relay staat niet aan (Instellingen, Relay). Via de brievenbus gaat privé-inhoud nooit.' };
      if (!PriveMotorSleutel.waarde) return { klaar: false, reden: 'er is nog geen telefoon aan de hoek gekoppeld. Toon hieronder de QR en scan hem met JARVIS op een rektelefoon.' };
      const harten = Object.values(HB.per).filter((h) => h && h.t && nu() - h.t <= K.HARTSLAG_VERS_MS);
      if (!harten.some((h) => h.privePost === true)) return { klaar: false, reden: 'nog geen rektelefoon meldt dat hij aan de hoek gekoppeld is (JARVIS 1.9.64, en de QR van de hoek gescand).' };
      return { klaar: true, reden: '' };
    };
    const vraag = async (tekst, o) => {
      const st = stand();
      if (!st.klaar) return { ok: false, zin: st.reden };
      if (PrivePostV.van !== PriveMotorSleutel.waarde) { PrivePostV.post = await PrivePost.afleiden(PriveMotorSleutel.waarde); PrivePostV.van = PriveMotorSleutel.waarde; }
      // 678/678: na een stop niet verder sturen en niet meer kijken (wat al in de relay ligt, is niet terug te halen)
      const nr = StopV.n; const gestopt = () => new Error('gestopt');
      const wacht = (ms) => new Promise((klaar, weg) => {
        if (nr !== StopV.n) { weg(gestopt()); return; }
        const klok = setTimeout(() => { los(); klaar(); }, ms);
        const los = stopKoppel({ abort: () => { clearTimeout(klok); weg(gestopt()); } });
      });
      const http = (x) => (nr !== StopV.n ? Promise.reject(gestopt()) : postbusHttp(x));
      try {
        return await PrivePost.stuurVraag({ rp: window.RekenPostbus, http, basis: RelayV.adres, post: PrivePostV.post, vraag: tekst, systeem: o && o.systeem, wachtMs: 150000, pollMs: 4000, wacht });
      } catch (e) { if (nr !== StopV.n) return { ok: false, zin: 'Gestopt.' }; throw e; }
    };
    return { stand, vraag };
  }
  // ---- 678 (19 nov): HET BREIN IN DE PRIVÉ-HOEK (prive-brein.js) ----
  // Net als priveModelLaag en priveRijLaag BUITEN het blok van de hoek: dit is het netwerkstuk. De vraag gaat ALLEEN naar ARTEMIS op deze
  // computer (/brein/chat, met prive: true). ARTEMIS stuurt hem alleen naar telefoons aan de kabel of op het eigen wifi -- niet via
  // Tailscale -- zoekt in die stand NIET op internet en zet er niets van in het fout-dagboek. Hier: niets in logRegel, niets bewaard.
  // De knoppen gaan alleen over het eigen wifi (nooit de postbus, de brievenbus of de relay); Stop, NOODSTOP en Alles uit vragen eerst.
  function priveBreinTelefoons() {
    const H = window.Hoek; const brId = BreinV.toestel || breinToestel();
    return S.telefoons.map((t) => {
      const hv = (t.id && HB.per[t.id]) || hartslagVoorAdres(t.adres) || null;
      const naam = t.naam || (hv && hv.naam) || 'Een telefoon';
      const dag = !!(hv && hv.dagelijks);
      const f8 = /(^|[^a-z])f8([^a-z]|$)/i.test(String(naam));
      return { id: t.id || t.adres, naam, rol: t.id ? RekRol.rolVan(t.id) : '', direct: staat(t.adres).bereikbaar === true,
        magBesturen: !f8 && !dag && (!H || H.aiMagBesturen({ naam, dagelijks: dag })), brein: !!(t.id && brId && t.id === brId) };
    });
  }
  // ---- 678/155 (1 dec, eigenaar: "in de privé-hoek altijd de hele schermen van alle rektelefoons zien, groot en volledig, ook als een
  // telefoon op slot staat; laat bij elke telefoon zien of hij op slot staat") ----
  // De lijst en de beelden komen van de schermenwand van ARTEMIS op deze computer (/wand-lijst, /wand-foto): nooit de F8, alleen de lijst,
  // geen beeld bij een gevoelige of persoonlijke app op de voorgrond. Staat een scherm uit, dan wekt ARTEMIS het (alleen wekken, nooit
  // ontgrendelen of een code typen), zodat er het hele vergrendelscherm staat. Alleen in het geheugen (blob-adressen), alleen zolang de hoek
  // open is, en weg zodra je hem verlaat.
  const PriveSchermV = { tegels: new Map(), tik: null, lijst: [], lijstT: 0, beurt: 0 };
  function slotZin(t) {
    const u = t && t.scherm === 'uit' ? ' · het scherm stond uit, ARTEMIS maakt het wakker' : '';
    const s = t && t.slot;
    return s === 'open' ? '🔓 open' + u : s === 'veeg' ? '🔒 op slot (zonder code)' + u
      : s === 'code' ? '🔒 op slot met een code: ontgrendel hem een keer zelf' + u : 'slot: onbekend' + u;
  }
  function priveSchermenStop() {
    if (PriveSchermV.tik) clearTimeout(PriveSchermV.tik); PriveSchermV.tik = null;
    for (const t of PriveSchermV.tegels.values()) if (t.url) URL.revokeObjectURL(t.url);
    PriveSchermV.tegels.clear(); PriveSchermV.lijst = []; PriveSchermV.lijstT = 0;
    const w = $('priveSchermen'); if (w) w.replaceChildren();
  }
  async function priveSchermenRonde() {
    PriveSchermV.tik = null;
    const wand = $('priveSchermen'), stand = $('priveSchermenStand');
    if (!wand || $('scherm-prive').hidden) { priveSchermenStop(); return; }
    if (!artemisGebruikt()) { if (stand) stand.textContent = 'De schermen komen van ARTEMIS op deze computer, en die is hier nog niet gekoppeld. Open de ARTEMIS-console een keer, dan staan ze hier vanzelf.'; return; }
    if (nu() - PriveSchermV.lijstT > 15000) {
      let l = null;
      try { const url = `${ARTEMIS_ADRES}wand-lijst`; const r = await fetch(url, Object.assign({ cache: 'no-store' }, K.lnaOpties(url))); l = r.ok ? await r.json() : null; } catch (e) { l = null; }
      if ($('scherm-prive').hidden) { priveSchermenStop(); return; }
      if (Array.isArray(l)) { PriveSchermV.lijst = l.filter((t) => t && t.serial && !/(^|[^a-z])f8([^a-z]|$)/i.test(String(t.naam || ''))); PriveSchermV.lijstT = nu(); }
      else if (stand) stand.textContent = 'ARTEMIS op deze computer antwoordt niet; zodra hij er weer is, staan de schermen hier.';
      const nuS = new Set(PriveSchermV.lijst.map((t) => t.serial));
      for (const [s, tg] of PriveSchermV.tegels) if (!nuS.has(s)) { if (tg.url) URL.revokeObjectURL(tg.url); tg.fig.remove(); PriveSchermV.tegels.delete(s); }
    }
    const lijst = PriveSchermV.lijst;
    if (stand && lijst.length) stand.textContent = `${lijst.length} ${lijst.length === 1 ? 'rektelefoon' : 'rektelefoons'}, het hele scherm, elke paar seconden vers. Op slot staat erbij; de dagelijkse telefoon staat er nooit bij.`;
    else if (stand && PriveSchermV.lijstT) stand.textContent = 'Er staat nu geen rektelefoon op de schermenwand (kabel, wifi of Tailscale).';
    for (const t of lijst) {
      let tg = PriveSchermV.tegels.get(t.serial);
      if (!tg) {
        const fig = el('figure', ''); const img = document.createElement('img'); img.alt = `Het scherm van ${t.naam || 'een rektelefoon'}`;
        const cap = document.createElement('figcaption'); fig.appendChild(img); fig.appendChild(cap); wand.appendChild(fig);
        tg = { fig, img, cap, url: null }; PriveSchermV.tegels.set(t.serial, tg);
      }
      const f = t.reden ? { reden: t.reden } : await surfSchermFoto(t.serial);
      if ($('scherm-prive').hidden) { priveSchermenStop(); return; }
      const sz = slotZin(t);
      tg.cap.replaceChildren(document.createTextNode(`${t.naam || 'Rektelefoon'} · `), el('span', t.slot === 'open' ? 'slotOpen' : 'slotDicht', sz));
      if (f.blob) { const u = URL.createObjectURL(f.blob); if (tg.url) URL.revokeObjectURL(tg.url); tg.url = u; tg.img.src = u; tg.img.hidden = false; }
      else { if (tg.url) URL.revokeObjectURL(tg.url); tg.url = null; tg.img.removeAttribute('src'); tg.img.hidden = true; tg.cap.appendChild(document.createTextNode(` · ${f.reden}`)); }
    }
    PriveSchermV.tik = setTimeout(priveSchermenRonde, 2000);
  }
  function priveSchermenStart() { if (!PriveSchermV.tik) PriveSchermV.tik = setTimeout(priveSchermenRonde, 0); }

  function priveRekSchermen(aan) {
    const f = $('priveRekWandFrame'); if (!f) return false;
    if (aan) { f.src = 'schermwand.html'; f.hidden = false; f.style.height = '70vh'; if ($('priveRekSchermKnop')) $('priveRekSchermKnop').textContent = 'Verberg de live schermen'; }
    else { f.src = 'about:blank'; f.hidden = true; f.style.height = '0'; if ($('priveRekSchermKnop')) $('priveRekSchermKnop').textContent = 'Toon de live schermen'; }
    return true;
  }
  // De eigen motor van EEN telefoon aan of uit, ALLEEN over het eigen wifi (geen haal(): die valt bij geen antwoord terug op de postbus
  // en de brievenbus). Niets in logRegel.
  async function priveMotor(t, aan) {
    if (!S.code || !t || !t.jarvis || staat(t.adres).bereikbaar !== true) return null;
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 4000);
    try {
      const url = `${t.jarvis}/jarvis/roep`;
      const r = await fetch(url, Object.assign({ method: 'POST', cache: 'no-store', signal: ab.signal, headers: { 'X-Koppelcode': S.code },
        body: JSON.stringify({ soort: aan ? 'motor-aan' : 'motor-uit', van: 'veronica' }) }, K.lnaOpties(url)));
      return r.ok;
    } catch (e) { return false; } finally { clearTimeout(klok); }
  }
  // ---- 678 (23 nov, eigenaar): DE SURFTELEFOON (netwerkstuk, buiten het blok van de hoek) ----
  // Alleen naar ARTEMIS op deze computer (/surf, met de rij-code of de brein-sleutel). Elke wens en elke zoekterm gaat EERST door de vaste
  // bewaker (prive-bewaker.js, dezelfde regels als in de privé-kamer van JARVIS: nooit minderjarigen, nooit echte personen); ARTEMIS kijkt
  // daarna nog een keer. De AI (het brein) maakt van de wens hoogstens drie zoektermen; antwoordt het brein niet (bijvoorbeeld omdat het via
  // Tailscale hangt en dan privé niet meedoet), dan is de wens zelf de zoekterm. Niets in logRegel, niets bewaard.
  const SurfV = { bezig: false };
  async function surfPost(lijf, ms) {
    const url = ARTEMIS_ADRES + 'surf';
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), ms || 120000);
    try {
      const r = await priveFetch(url, Object.assign({ method: 'POST', cache: 'no-store', signal: ab.signal, headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(Object.assign({ code: S.code || '', sleutel: breinSleutel() }, lijf)) }, K.lnaOpties(url)));
      let d = null; try { d = await r.json(); } catch (e) { d = null; }
      return r.ok ? (d || {}) : { fout: String((d && d.fout) || `HTTP ${r.status}`).slice(0, 200) };
    } catch (e) { return { fout: 'ARTEMIS antwoordde niet op deze computer.' }; } finally { clearTimeout(klok); }
  }
  function surfTermen(antwoord, wens) {
    const B = window.PriveBewaker;
    const ruw = String(antwoord || '').split(/\n|;/).map((x) => x.replace(/^[\s\-*\d.)]+/, '').replace(/["']/g, '').trim()).filter((x) => x && x.length <= 80);
    const uit = [];
    for (const x of ruw.concat([wens])) {
      if (uit.length >= 3) break;
      if (B && B.beoordeel(x, 'foto').toegestaan && !uit.some((y) => y.toLowerCase() === x.toLowerCase())) uit.push(x);
    }
    return uit;
  }
  // 678/754: de Surftelefoon en een fotovraag gaan dezelfde weg als elke andere zoekopdracht uit de hoek: per telefoon Firefox Focus (/surf
  // "opdracht"). Dus noodstop, "stop alles", upload, zeef, vaste lijst en F8 gelden, en bij weggaan uit de hoek wordt er gewist. Nooit de gewone
  // browser: staat Focus er niet op, dan gaat er niets open.
  // Een beurt tegelijk met de andere hoek-opdrachten. doe(gestopt) loopt alleen als het mag; anders komt de reden terug als { nee }.
  async function surfBeurt(doe) {
    const nr = StopV.n; const h = HoekWegV.n;
    if (OpdrV.weg) await OpdrV.weg;   // eerst klaar met wissen, anders wist dat de nieuwe zoekopdracht
    if (nr !== StopV.n || h !== HoekWegV.n) return { nee: 'Gestopt.' };
    if (OpdrV.bezig) return { nee: 'Er loopt al een ronde.' };
    if (!artemisGebruikt()) return { nee: NIET_GEKOPPELD_ZIN };
    if (volLokaal()) return { nee: 'Vol lokaal staat aan: zoeken op internet doe ik nu niet.' };
    OpdrV.bezig = true;
    const beurt = OpdrV.beurt;
    try { return await doe(() => beurt !== OpdrV.beurt || nr !== StopV.n || h !== HoekWegV.n); } finally { wisHoekRonde(); OpdrV.bezig = false; }
  }
  // Foto's: elke telefoon uit tels dezelfde woorden, elk bij een andere machine uit de vaste lijst (OpenStreetMap heeft geen foto's).
  async function surfRonde(tels, woorden, eerste, gestopt) {
    const V = window.PriveVerdeel; const B = window.PriveBewaker;
    const machines = window.PriveOpdracht.MACHINES_VERDELEN.filter((x) => x !== 'openstreetmap');
    const bewaker = { beoordeel: (w) => { const b = B.beoordeel(w, 'foto'); return b && b.toegestaan === true ? b : { toegestaan: false, reden: ZEEF_ZIN }; }, beoordeelResultaat: B.beoordeelResultaat };
    const lijst = tels.slice(0, 8).map((t, i) => ({ telefoon: t.id, machine: machines[(eerste + i) % machines.length], woorden }));
    const r = V.verdeel(`zoek foto's van ${woorden}`, tels, { bewaker, lijst });
    if (!r.ok) return { regels: [`❌ ${r.reden}`], geopend: [], slot: '' };
    for (const d of r.delen) d.gewoon = false;   // nooit de gewone browser, ook niet als die woorden in de vraag staan
    OpdrV.ronde = r;
    const naam = (id) => (tels.find((t) => t.id === id) || {}).naam || 'Een telefoon';
    // vast: een andere telefoon neemt hier niets over (elke telefoon heeft al zijn eigen deel; de surftelefoon is er maar een)
    const uit = await hoekZoekRonde(r, { gestopt, naam, hoek: true, vast: true, voortgang: () => {} });
    if (uit && uit.geopend.length) OpdrV.gezocht = true;   // "wis alles" en "scroll verder" werken daarna ook
    return uit;
  }
  async function surfZoek(wens) {
    const B = window.PriveBewaker; const h = HoekWegV.n; const zin = (z) => { if (h === HoekWegV.n && $('surfZin')) $('surfZin').textContent = z; return z; };
    if (!B) return zin('De bewaker is niet geladen; ik zoek niets.');
    if (SurfV.bezig) return zin('Er loopt al een zoekopdracht.');
    const w = String(wens || '').trim().slice(0, 200);
    const b = B.beoordeel(w, 'foto');
    if (!b.toegestaan) return zin(`Dat zoek ik niet. ${b.reden || ''}`.trim());
    SurfV.bezig = true;
    const nr = StopV.n;
    try {
      let antwoord = '';
      const laag = priveBreinLaag();
      if (laag && laag.stand().klaar) {
        zin('De lokale AI maakt zoektermen...');
        const r = await laag.vraag(`Maak van deze wens hoogstens drie korte zoektermen voor een fotozoekmachine, een per regel, en verder niets: ${w}`, {});
        if (r && r.ok) antwoord = r.antwoord;
      }
      if (nr !== StopV.n || h !== HoekWegV.n) return zin('Gestopt.');
      const termen = surfTermen(antwoord, w);
      if (!termen.length) return zin('Geen zoekterm kwam door de bewaker; ik zoek niets.');
      const u = await surfBeurt(async (gestopt) => {
        zin('Op de surftelefoon openen...');
        let surf;
        for (let i = 0; i < 2 && !surf; i++) {   // net aangezet: de lijst van nu; liep er al een vraag van daarvoor, dan nog een keer (678/778)
          RekAanw.t = 0; await artemisRekKijk().catch(() => {});
          if (gestopt()) return { nee: 'Gestopt.' };
          surf = (window.Rekaanwezig.lees(RekAanw.lijst).find((x) => x.surf) || {}).sleutel;
        }
        const tel = window.Hoek.zonderF8(opdrachtTelefoons()).find((t) => t.id === surf);
        if (!tel) return { nee: 'De surftelefoon is niet in beeld. Tik Surftelefoon aan. Er is niets gezocht.' };
        const open = []; let regels = [];
        for (let i = 0; i < termen.length; i++) {   // na elkaar: het is een telefoon
          const uit = await surfRonde([tel], termen[i], i, gestopt);
          if (!uit || gestopt()) return { nee: 'Gestopt.' };
          if (!uit.geopend.length) { regels = uit.regels; break; }   // Focus mist, noodstop, upload: niet nog eens proberen
          open.push(termen[i]);
        }
        return { open, regels };
      });
      if (u.nee) return zin(u.nee);
      const kop = u.open.length ? `Geopend op de surftelefoon (${u.open.length}): ${u.open.join(' · ')}${antwoord ? '' : ' · zonder AI (het brein deed privé niet mee)'}. ${window.PriveOpdracht.BRON_ZIN}` : '';
      return zin([kop].concat(u.regels).filter(Boolean).join(' '));
    } finally { SurfV.bezig = false; }
  }
  async function surfSchakel(aan) {
    if ($('surfZin')) $('surfZin').textContent = aan ? 'Surftelefoon aanzetten...' : 'Surftelefoon uitzetten...';
    const d = await surfPost({ actie: aan ? 'aan' : 'uit' });
    if ($('surfZin')) $('surfZin').textContent = d.fout ? `Lukte niet: ${d.fout}` : (d.zin || (aan ? 'Surftelefoon aan.' : 'Surftelefoon uit.'));
    return !d.fout;
  }
  // ---- 678/100 (25 nov) en 678/754: een vraag om FOTO'S in de gezamenlijke zoekbalk ----
  // Die gaat niet naar de tekstbronnen (Wikipedia, Marginalia hebben geen beelden) maar naar Firefox Focus op ELKE telefoon (surfRonde; ARTEMIS:
  // nooit de F8, alleen de lijst, geen gevoelige of persoonlijke app op de voorgrond). Eerst de vaste bewaker hier, dan de zeef van ARTEMIS. De
  // live schermen komen naast elkaar in dit vak, als schermfoto's van de schermenwand van ARTEMIS op deze computer: alleen in het geheugen (een
  // blob-adres), nooit bewaard, nooit in een logboek, en weg zodra je de hoek verlaat. Niets van dit alles gaat over de relay of de postbus.
  const FOTO_WOORDEN = /\b(foto'?s?|fotootjes?|plaatjes?|afbeeldingen?|beelden|images?|pics?|pictures?|photos?|bilder|wallpapers?)\b/i;
  function fotoWens(vraag) {
    const v = String(vraag || '').trim();
    if (!FOTO_WOORDEN.test(v)) return null;
    const term = v.replace(/^\s*(zoek|zoeken|toon|laat\s+zien|geef|vind)\s+(naar|me|mij|eens)?\s*/i, '').replace(new RegExp(FOTO_WOORDEN.source, 'ig'), ' ')
      .replace(/\b(van|met|een|wat|op)\s*$/i, '').replace(/\s+/g, ' ').trim().replace(/^(van|met|over)\s+/i, '');
    return term || v;
  }
  const SurfSchermV = { tegels: new Map(), tik: null, tot: 0 };
  function surfSchermenStop() {
    if (SurfSchermV.tik) clearTimeout(SurfSchermV.tik); SurfSchermV.tik = null;
    for (const t of SurfSchermV.tegels.values()) if (t.url) URL.revokeObjectURL(t.url);
    SurfSchermV.tegels.clear();
    const w = $('surfSchermen'); if (w) w.replaceChildren();
  }
  async function surfSchermFoto(serial) {
    const url = `${ARTEMIS_ADRES}wand-foto?serial=${encodeURIComponent(serial)}`;
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 8000);
    try {
      const r = await fetch(url, Object.assign({ cache: 'no-store', signal: ab.signal }, K.lnaOpties(url)));
      if (!r.ok) return { reden: String(await r.text()).replace(/^GEWEIGERD\s*/, '').slice(0, 160) || 'geen beeld' };
      return { blob: await r.blob() };
    } catch (e) { return { reden: 'geen beeld (ARTEMIS antwoordde niet)' }; } finally { clearTimeout(klok); }
  }
  async function surfSchermenRonde() {
    SurfSchermV.tik = null;
    const wand = $('surfSchermen');
    if (!wand || $('scherm-prive').hidden || Date.now() > SurfSchermV.tot) { surfSchermenStop(); return; }
    let lijst = [];
    try { const url = `${ARTEMIS_ADRES}wand-lijst`; const r = await fetch(url, Object.assign({ cache: 'no-store' }, K.lnaOpties(url))); lijst = r.ok ? await r.json() : []; } catch (e) { lijst = []; }
    if (!Array.isArray(lijst)) lijst = [];
    for (const t of lijst) {
      if (!t || !t.serial) continue;
      let tg = SurfSchermV.tegels.get(t.serial);
      if (!tg) {
        const fig = el('figure', 'surfScherm'); const img = document.createElement('img'); img.alt = `Live scherm van ${t.naam || 'een telefoon'}`;
        const cap = el('figcaption', 'klein', t.naam || 'telefoon'); fig.appendChild(img); fig.appendChild(cap); wand.appendChild(fig);
        tg = { fig, img, cap, url: null }; SurfSchermV.tegels.set(t.serial, tg);
      }
      const f = t.reden ? { reden: t.reden } : await surfSchermFoto(t.serial);
      if ($('scherm-prive').hidden) { surfSchermenStop(); return; }
      if (f.blob) { const u = URL.createObjectURL(f.blob); if (tg.url) URL.revokeObjectURL(tg.url); tg.url = u; tg.img.src = u; tg.img.hidden = false; tg.cap.textContent = t.naam || 'telefoon'; }
      else { if (tg.url) URL.revokeObjectURL(tg.url); tg.url = null; tg.img.removeAttribute('src'); tg.img.hidden = true; tg.cap.textContent = `${t.naam || 'telefoon'}: ${f.reden}`; }
    }
    SurfSchermV.tik = setTimeout(surfSchermenRonde, 1500);
  }
  function surfSchermenStart(minuten) {
    SurfSchermV.tot = Date.now() + (minuten || 15) * 60000;
    if (!SurfSchermV.tik) SurfSchermV.tik = setTimeout(surfSchermenRonde, 0);
  }
  async function surfAlle(vraag, term) {
    const stand = $('priveRekZoekStand'); const uit = $('priveRekZoekUitslag');
    const B = window.PriveBewaker;
    if (!B) { stand.textContent = 'De bewaker is niet geladen; ik zoek niets.'; return; }
    for (const x of [vraag, term]) { const b = B.beoordeel(x, 'foto'); if (!b.toegestaan) { stand.textContent = `Dat zoek ik niet. ${b.reden || ''}`.trim(); return; } }
    if (SurfV.bezig) { stand.textContent = 'Er loopt al een zoekopdracht.'; return; }
    SurfV.bezig = true;
    const h = HoekWegV.n;
    try {
      const u = await surfBeurt(async (gestopt) => {
        stand.textContent = 'Een vraag om foto\'s: de telefoons zoeken die in Firefox Focus. Bezig...'; uit.replaceChildren();
        if (!opdrachtTelefoons().length) await artemisRekKijk().catch(() => {});
        if (gestopt()) return { nee: 'Gestopt.' };
        const tels = window.Hoek.zonderF8(opdrachtTelefoons());
        if (!tels.length) return { nee: `${GEEN_TELEFOON_ZIN} Er is niets verstuurd.` };
        const r = await surfRonde(tels, term, 0, gestopt);
        return !r || gestopt() ? { nee: 'Gestopt.' } : r;
      });
      if (h !== HoekWegV.n) return;   // 678/736
      uit.replaceChildren();
      if (u.nee) { stand.textContent = u.nee; return; }
      for (const regel of u.regels) uit.appendChild(el('div', 'zoekRes', regel));
      const n = u.geopend.length;
      stand.textContent = n
        ? `Gezocht op ${n} ${n === 1 ? 'telefoon' : 'telefoons'}; hun schermen staan hieronder naast elkaar. ${window.PriveOpdracht.BRON_ZIN}`
        : 'Er is op geen telefoon iets geopend; hieronder staat waarom.';
      if (!$('surfSchermen')) { const w = el('div', 'surfSchermen'); w.id = 'surfSchermen'; w.setAttribute('role', 'region'); w.setAttribute('aria-label', 'Live schermen van de telefoons'); uit.after(w); }
      if (n) surfSchermenStart(15);
    } finally { SurfV.bezig = false; }
  }
  function priveBreinLaag() {
    if (typeof PriveBrein === 'undefined') return null;
    const stand = () => {
      if (!artemisGebruikt()) return { klaar: false, reden: 'ARTEMIS is op deze computer nog niet gekoppeld.' };
      if (!(S.code || breinSleutel())) return { klaar: false, reden: 'Veronica is nog niet aan het brein gekoppeld (de knop "Open Veronica, gekoppeld aan het brein" in de ARTEMIS-console).' };
      if (!(BreinV.antwoordt || BreinV.stand === 'klaar')) return { klaar: false, reden: 'het brein antwoordt nu niet.' };
      return { klaar: true, reden: '', telefoon: BreinV.telefoon };
    };
    const vraag = async (tekst, o) => {
      const opt = o || {};
      const tels = priveBreinTelefoons();
      const messages = [{ role: 'system', content: PriveBrein.systeem(tels) + (opt.systeem ? `\n\n${opt.systeem}` : '') }]
        .concat((Array.isArray(opt.beurten) ? opt.beurten : []).slice(-6), [{ role: 'user', content: String(tekst).slice(0, 4000) }]);
      const url = ARTEMIS_ADRES + 'brein/chat';
      const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 200000);
      try {
        const r = await priveFetch(url, Object.assign({ method: 'POST', cache: 'no-store', signal: ab.signal, headers: { 'Content-Type': 'text/plain' },
          body: JSON.stringify({ code: S.code || '', sleutel: breinSleutel(), messages, max_tokens: 400, prive: true }) }, K.lnaOpties(url)));
        let d = null; try { d = await r.json(); } catch (e) { d = null; }
        if (!r.ok) return { ok: false, zin: `Het brein antwoordde niet: ${String((d && d.fout) || `HTTP ${r.status}`).slice(0, 200)}` };
        const lk = PriveBrein.leesKnop(K.zonderDenken(String((d && d.tekst) || '')));
        const actie = lk.knop ? PriveBrein.besluit(lk.knop, tekst, tels) : null;
        const cid = /^[0-9a-f]{16}$/.test(String(d.controle_id || '')) ? String(d.controle_id) : '';
        return { ok: true, antwoord: lk.tekst, actie, controleId: cid, tps: typeof d.tps === 'number' ? d.tps : null, telefoon: BreinV.telefoon };
      } catch (e) { return { ok: false, zin: 'Het brein gaf geen antwoord binnen de tijd.' }; } finally { clearTimeout(klok); }
    };
    // het oordeel van de controle-telefoon (alleen als die aan de kabel of op het eigen wifi zit; anders gaf ARTEMIS geen id)
    const controle = async (cid) => {
      const eind = nu() + 180000; const nr = StopV.n;
      while (cid && nu() < eind) {
        await new Promise((k) => setTimeout(k, 3000));
        if (nr !== StopV.n) return '';
        let d = null;
        // 678 (19 nov): elk verzoek naar ARTEMIS met een tijdgrens -- een console die niet antwoordt mag niets eeuwig laten wachten
        const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 8000);
        try { const url = ARTEMIS_ADRES + 'brein/controle?id=' + cid; const r = await priveFetch(url, Object.assign({ cache: 'no-store', signal: ab.signal }, K.lnaOpties(url))); d = r.ok ? await r.json() : null; } catch (e) { d = null; } finally { clearTimeout(klok); }
        if (d && !d.bekend) return '';
        if (d && d.klaar) { const c = controleUit(d.controle); return c ? controleRegel(c).replace(/^ · /, '') : 'de controle gaf geen oordeel'; }
      }
      return '';
    };
    const doe = async (a) => {
      if (!a) return '';
      if (a.doe === 'niets') return a.zin;
      if (a.knop === 'zoek') {
        if (!$('priveRekZoekVraag')) return 'De zoekbalk staat niet op dit scherm.';
        $('priveRekZoekVraag').value = a.arg; await priveRekZoek();
        return `Gezocht met de telefoons op "${a.arg}": ${$('priveRekZoekStand').textContent || 'klaar'} De uitslag staat bij de gezamenlijke zoekbalk.`;
      }
      if (a.knop === 'telefoon_aan' || a.knop === 'telefoon_uit') {
        const aan = a.knop === 'telefoon_aan';
        const t = S.telefoons.find((x) => (x.id || x.adres) === a.telefoon);
        const ok = await priveMotor(t, aan);
        if (ok === null) return `${a.naam} is nu niet over je eigen wifi te bereiken. Via internet stuur ik niets, dus er is niets veranderd.`;
        return ok ? `${a.naam}: eigen motor ${aan ? 'aangezet' : 'uitgezet'}.` : `${a.naam} antwoordde niet. Er is niets veranderd.`;
      }
      if (a.knop === 'schermen_toon' || a.knop === 'schermen_verberg') {
        const aan = a.knop === 'schermen_toon';
        return priveRekSchermen(aan) ? (aan ? 'De live schermen staan open (bij de telefoons in de hoek).' : 'De live schermen zijn verborgen.') : 'De live schermen staan niet op dit scherm.';
      }
      if (a.knop === 'stop') {
        if (!(await vraagJa(a.zin, 'Ja, stop'))) return 'Niet gestopt: je zei nee.';
        if (S.aan) zetPantser(false);
        return 'Gestopt: het pantser staat uit.';
      }
      if (a.knop === 'noodstop') {
        if (!(await vraagJa(a.zin, 'Ja, NOODSTOP'))) return 'Geen noodstop: je zei nee.';
        await noodstop();
        return 'NOODSTOP gegeven.';
      }
      if (a.knop === 'alles_uit') {
        const n = await hoekAllesUit();   // vraagt zelf eerst, met het aantal telefoons
        return n ? `Alles uit: ${n} ${n === 1 ? 'motor' : 'motoren'} uitgezet. Er is niets gewist.` : 'Er is niets uitgezet.';
      }
      return 'Die knop ken ik niet; ik heb niets gedaan.';
    };
    // 678/653h: een losse vraag aan het brein: alleen deze twee teksten, geen knoppen, geheugen, karakter of eerdere beurten.
    const los = async (systeem, tekst) => {
      const url = ARTEMIS_ADRES + 'brein/chat';
      const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 90000);
      try {
        const r = await priveFetch(url, Object.assign({ method: 'POST', cache: 'no-store', signal: ab.signal, headers: { 'Content-Type': 'text/plain' },
          body: JSON.stringify({ code: S.code || '', sleutel: breinSleutel(), messages: [{ role: 'system', content: String(systeem) }, { role: 'user', content: String(tekst).slice(0, 4000) }], max_tokens: 300, prive: true }) }, K.lnaOpties(url)));
        const d = r.ok ? await r.json() : null;
        return d ? K.zonderDenken(String(d.tekst || '')) : '';
      } catch (e) { return ''; } finally { clearTimeout(klok); }
    };
    return { stand, vraag, controle, doe, los };
  }
  // 481 (stap F): DE PRIVÉ-SLEUTEL VAN DEZE CHROMEBOOK voor de eigen motor van een telefoon. 32 hex uit crypto.getRandomValues, bewaard
  // in de eigen database van de hoek (veronica-prive), NOOIT in localStorage, een logboek of een verzoek naar iets anders dan een
  // gekoppelde telefoon. 678/653: EEN sleutel voor het hele rek -- de QR is steeds dezelfde, elke telefoon scant hem een keer. Een
  // nieuwe sleutel is een aparte knop met een vraag vooraf (dan moet elke telefoon opnieuw scannen).
  const PriveMotorSleutel = { waarde: null, laden: null };
  function laadPriveMotorSleutel() {
    // Een belofte, geen vlag: wie tijdens het lezen komt, wacht mee (anders maakte een snelle tik een nieuwe sleutel over de oude heen).
    if (!PriveMotorSleutel.laden) {
      PriveMotorSleutel.laden = PriveOpslag.lees('motor-sleutel').then((w) => { if (typeof w === 'string' && /^[0-9a-f]{32}$/.test(w)) PriveMotorSleutel.waarde = w; return true; })
        .catch(() => { PriveMotorSleutel.laden = null; return false; });
    }
    return PriveMotorSleutel.laden;
  }
  function priveQr(s) {
    const tekst = PriveModel.qrTekst(s);
    if (typeof window.qrcode !== 'function' || !tekst) return { zin: 'De QR-maker ontbreekt. Herlaad Veronica (Ctrl+Shift+R).' };
    const q = window.qrcode(0, 'M'); q.addData(tekst); q.make();
    return { beeld: q.createDataURL(8, 16) };
  }
  async function nieuweMotorSleutel() {
    const b = new Uint8Array(16); window.crypto.getRandomValues(b);
    const s = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    try { await PriveOpslag.schrijf('motor-sleutel', s); } catch (e) { return { zin: 'De sleutel kon niet bewaard worden in deze browser.' }; }
    PriveMotorSleutel.waarde = s;
    return priveQr(s);
  }
  const SLEUTEL_ONLEESBAAR = { zin: 'De sleutel van de hoek kon niet gelezen worden. Er is niets veranderd; herlaad Veronica en probeer het nog eens.' };
  async function maakPriveKoppelQr() {
    if (!(await laadPriveMotorSleutel())) return SLEUTEL_ONLEESBAAR;
    return PriveMotorSleutel.waarde ? priveQr(PriveMotorSleutel.waarde) : nieuweMotorSleutel();
  }
  async function nieuwePriveKoppelQr() {
    if (!(await laadPriveMotorSleutel())) return SLEUTEL_ONLEESBAAR;
    if (PriveMotorSleutel.waarde && !(await vraagJa('Een nieuwe sleutel maken? Elke telefoon die nu aan de hoek gekoppeld is, moet dan opnieuw scannen.', 'Ja, maak een nieuwe sleutel'))) {
      return { zin: 'De oude sleutel blijft. Er is niets veranderd.' };
    }
    return nieuweMotorSleutel();
  }

  // ---- 678/653h+i: DE ZOEKOPDRACHT PER TELEFOON (prive-opdracht.js) ----
  // Netwerkstuk, buiten het blok van de hoek. De zin wordt hier gelezen en nagekeken; alleen als dat niet lukt vraagt hij het lokale
  // brein, met dezelfde nakijk. Daarna gaat per telefoon alleen de naam van de machine en de woorden naar ARTEMIS op deze computer
  // (/surf). Gewone gegevens erin en eruit ({ regels }), zodat het scherm er los van staat. Niets in logRegel, niets bewaard.
  const OpdrV = { bezig: false, beurt: 0, laatste: '', gezocht: false, nogWissen: new Set(), wisTik: null, meld: null, ronde: null,
    open: new Map(), weg: null, stopBelofte: null, verzoek: null };

  // ---- 678/736: DICHT = WEG. Uit de hoek (of hij gaat vanzelf dicht): velden en uitslagen leeg, en Focus wissen op de telefoons die nog
  // iets open hebben. Lukt dat niet, dan staat bij de volgende keer erbij welke telefoon. Alleen de NAAM wordt bewaard, nooit woorden.
  const HoekWegV = { n: 0, gehoord: false };
  const OPEN_SLEUTEL = 'veronica-hoek-open';
  function openNamen() {
    try { const l = JSON.parse(localStorage.getItem(OPEN_SLEUTEL) || '[]'); return Array.isArray(l) ? l.filter((x) => typeof x === 'string') : []; } catch (e) { return []; }
  }
  function openBewaar(l) { try { if (l.length) localStorage.setItem(OPEN_SLEUTEL, JSON.stringify(l.slice(-12))); else localStorage.removeItem(OPEN_SLEUTEL); } catch (e) { /* alleen nu */ } }
  function openMerk(sleutel, naam) { OpdrV.open.set(sleutel, naam); openBewaar(openNamen().filter((x) => x !== naam).concat(naam)); }
  function openGewist(sleutel) { const naam = OpdrV.open.get(sleutel) || opdrachtNaam(sleutel); OpdrV.open.delete(sleutel); openBewaar(openNamen().filter((x) => x !== naam)); }
  function nogOpenZeg() {
    const n = openNamen();
    if (n.length && PriveUi && !OpdrV.weg) PriveUi.zeg(`⏳ ${n.join(', ')} ${n.length === 1 ? 'heeft' : 'hebben'} nog iets open. Zeg 'wis alles' om te wissen.`);
  }
  function hoekLeeg() {
    for (const id of ['priveRekZoekVraag', 'surfWens', 'onderzoekVraag']) if ($(id)) $(id).value = '';
    for (const id of ['priveRekZoekStand', 'priveRekZoekUitslag', 'surfZin', 'onderzoekStand', 'onderzoekVoortgang', 'onderzoekUitslag', 'priveRekSchermStand', 'zwPriveTegels']) if ($(id)) $(id).replaceChildren();
    surfSchermenStop();
    telPaneel([]);
    OnderzoekV.laatste = null; if (OnderzoekV.bezig) OnderzoekV.stop = true;
    if (ZoekwandV.prive) ZoekwandV.prive.wis();
    if (HoekWegV.gehoord) { $('spraakZin').textContent = ''; HoekWegV.gehoord = false; }
    for (const x of AltijdV.log) if (x.hoek) x.tekst = '';
    OpdrV.laatste = '';
  }
  // Eerst wachten tot een lopende ronde gestopt is, dan pas wissen (anders gaat er na het wissen nog iets open).
  async function wisBijWeg(sleutels) {
    const nr = StopV.n;
    await OpdrV.stopBelofte;
    await Promise.race([OpdrV.verzoek, new Promise((k) => setTimeout(k, 50000))]);
    if (nr !== StopV.n) return;   // "stop alles": dan blijft het juist open
    const d = await surfPost({ actie: 'stuur', wat: 'wis', sleutels: sleutels.slice(0, 8) }, 60000);
    for (const x of Array.isArray(d.telefoons) ? d.telefoons : []) if (x.uitslag === 'gelukt' || /staat hier niet op/.test(x.reden)) openGewist(x.sleutel);
  }
  function hoekWeg() {
    HoekWegV.n += 1;
    hoekLeeg();
    if ($('priveRekWandFrame') && !$('priveRekWandFrame').hidden) priveRekSchermen(false);
    stopWisNogmaals();
    const namen = openNamen();
    for (const t of window.Hoek.zonderF8(opdrachtTelefoons())) if (namen.includes(t.naam) && !OpdrV.open.has(t.id)) OpdrV.open.set(t.id, t.naam);
    const sleutels = [...OpdrV.open.keys()];
    if (!sleutels.length || !artemisGebruikt() || OpdrV.weg) return;
    OpdrV.weg = wisBijWeg(sleutels).finally(() => { OpdrV.weg = null; if (!$('scherm-prive').hidden) nogOpenZeg(); });
  }
  // Begint de zin met "zoek" (eventueel na "Veronica" of de naam van een telefoon)?
  const ZOEK_VOORAF = new Set(['hey', 'he', 'ok', 'oke', 'veronica', 'jarvis', 'en', 'nu', 'dan', 'alsjeblieft', 'op', 'de', 'even', 'eens']);
  function isZoekZin(zin) {
    const O = window.PriveOpdracht; if (!O) return false;
    const tok = O.woordenVan(zin);
    const noemd = new Set();
    for (const m of O.noemingen(tok, O.namenVan(opdrachtTelefoons()))) for (let i = m.i; i < m.i + m.len; i++) noemd.add(i);
    const eerste = tok.find((x, i) => !noemd.has(i) && !ZOEK_VOORAF.has(x.n));
    return !!eerste && /^(zoek|zoekt|zoeken|googel|googelen|opzoeken)$/.test(eerste.n);
  }
  const UITSLAG_TEKEN = { geopend: '✅', gelukt: '✅', klaar: '✅', wacht: '⏳', overgeslagen: '⏭️', mislukt: '❌' };
  // 678/736: een fout is een gewone zin met wat je kunt doen. De woorden komen nooit in zo'n zin.
  const NOODSTOP_ZIN = 'De noodstop staat aan. Druk op Hervat als je verder wilt.';
  const ZEEF_ZIN = 'Dat zoek ik niet.';
  const NIET_GEKOPPELD_ZIN = 'Open een keer de ARTEMIS-console. Er is niets gezocht.';
  const GEEN_TELEFOON_ZIN = 'Geen telefoon in beeld. Kijk of hij aan staat en op je wifi zit.';
  const FOUT_ZINNEN = [
    [/Focus staat hier niet op/, 'Firefox Focus staat hier niet op. Tik Zet Focus klaar.'],
    [/browser ging niet open|vergrendeld|op slot/, 'de browser ging niet open. Is hij vergrendeld?'],
    [/(gevoelige|persoonlijke) app/, 'overgeslagen, er staat een gevoelige app voor.'],
    [/deze telefoon uploadt/, 'overgeslagen, hij uploadt een video.'],
    [/cookie|robot/, 'kijk zelf even op de wand. Ik tik niets aan.'],
  ];
  function uitslagRegel(x, naam, erbij) {
    const teken = UITSLAG_TEKEN[x.uitslag] || '❓'; const n = naam(x.sleutel); const bij = erbij ? erbij(x.sleutel) : '';
    const reden = String(x.reden || '');
    if (x.uitslag === 'overgeslagen' || x.uitslag === 'mislukt') {
      if (/noodstop/.test(reden)) return `${teken} ${NOODSTOP_ZIN}`;
      if (/zeef weigert/.test(reden)) return `${teken} ${n}: overgeslagen. ${ZEEF_ZIN}`;
      const f = FOUT_ZINNEN.find(([re]) => re.test(reden));
      if (f) return `${teken} ${n}: ${f[1]}${bij}`;
      if (erbij && /antwoordt niet/.test(reden)) return `${teken} ${n}: ik weet niet of het open ging. Kijk op de wand.${bij}`;
    }
    return `${teken} ${n}: ${x.uitslag}${reden ? ` (${reden})` : ''}${bij}`;
  }
  const uitslagRegels = (d, naam, erbij) => [...new Set((Array.isArray(d.telefoons) ? d.telefoons : []).map((x) => uitslagRegel(x, naam, erbij)))];
  const opdrachtNaam = (id) => (opdrachtTelefoons().find((t) => t.id === id) || {}).naam || 'Een telefoon';
  // 678/653j: wie bij "wis alles" niet bereikbaar was, wordt alsnog gewist zodra hij terug is, zolang de hoek open is.
  async function wisNogmaals() {
    OpdrV.wisTik = null;
    if ($('scherm-prive').hidden || !OpdrV.nogWissen.size) return;
    if (!OpdrV.bezig) {
      const d = await surfPost({ actie: 'stuur', wat: 'wis', sleutels: [...OpdrV.nogWissen] });
      const gelukt = (Array.isArray(d.telefoons) ? d.telefoons : []).filter((x) => x.uitslag === 'gelukt' && OpdrV.nogWissen.delete(x.sleutel));
      for (const x of gelukt) openGewist(x.sleutel);
      if (gelukt.length && OpdrV.meld) OpdrV.meld(gelukt.map((x) => `✅ ${opdrachtNaam(x.sleutel)}: alsnog gewist.`));
    }
    if (OpdrV.nogWissen.size && !OpdrV.wisTik) OpdrV.wisTik = setTimeout(wisNogmaals, window.__WIS_MS || 20000);
  }
  function stopWisNogmaals() { if (OpdrV.wisTik) clearTimeout(OpdrV.wisTik); OpdrV.wisTik = null; OpdrV.nogWissen.clear(); }
  // "maak de Cat groot": de tegel van die telefoon op de wand hieronder over de hele breedte.
  function wandGroot(id) {
    const t = opdrachtTelefoons().find((x) => x.id === id);
    const namen = t ? [t.naam].concat(t.ook).map((n) => String(n).toLowerCase()) : [];
    let gevonden = null;
    for (const [serial, tg] of PriveSchermV.tegels) {
      const w = PriveSchermV.lijst.find((x) => x.serial === serial);
      if (w && namen.includes(String(w.naam || '').toLowerCase())) gevonden = tg;
    }
    if (!gevonden) return false;
    for (const tg of PriveSchermV.tegels.values()) tg.fig.style.gridColumn = tg === gevonden ? '1 / -1' : '';
    gevonden.fig.scrollIntoView({ block: 'nearest' });
    return true;
  }
  // "Zet Focus klaar": ARTEMIS doet een telefoon tegelijk; eerst een proef, de rest pas na zijn ja.
  async function focusKlaar() {
    if (OpdrV.bezig) return { regels: ['⏭️ Er loopt al een ronde.'] };
    if (!artemisGebruikt()) return { regels: ['❌ Hiervoor is ARTEMIS op deze computer nodig.'] };
    OpdrV.bezig = true;
    const beurt = OpdrV.beurt;
    try {
      if (!opdrachtTelefoons().length) await artemisRekKijk().catch(() => {});
      if (beurt !== OpdrV.beurt) return { regels: ['⛔ Gestopt.'] };
      const tels = window.Hoek.zonderF8(opdrachtTelefoons());
      if (!tels.length) return { regels: ['❌ ARTEMIS ziet nu geen rektelefoon.'] };
      const d = await surfPost({ actie: 'focus', sleutels: tels.map((t) => t.id) }, 910000);
      if (beurt !== OpdrV.beurt) return { regels: ['⛔ Gestopt.'] };
      return { regels: d.fout ? [`❌ Niet gelukt: ${d.fout}`] : uitslagRegels(d, opdrachtNaam) };
    } finally { OpdrV.bezig = false; }
  }
  async function focusGezien() {
    const d = await surfPost({ actie: 'focus-ja' });
    return { regels: [d.fout ? `❌ Niet gelukt: ${d.fout}` : `✅ ${d.zin || 'Genoteerd.'}`] };
  }
  function opdrachtTelefoons() {
    if (!window.Rekaanwezig) return [];
    const eigen = rekNamen();   // 678/659: een eigen naam wint; anders hoe de telefoon zichzelf noemt (ARTEMIS leest dat)
    return window.Rekaanwezig.lees(RekAanw.lijst).map((x) => {
      const h = (x.toestel && HB.per[x.toestel]) || null;
      const t = x.toestel ? S.telefoons.find((y) => y.id === x.toestel) : null;
      const namen = [eigen[x.sleutel], t && t.naam, h && h.naam, x.noem && (x.noem === x.model ? `${x.merk} ${x.noem}`.trim() : x.noem), x.model, x.noem && `${x.merk} ${x.noem}`.trim()].filter(Boolean);
      return { id: x.sleutel, naam: namen[0], ook: namen.slice(1), dagelijks: !!(h && h.dagelijks) };
    });
  }
  // Is dit iets voor de telefoons? Dan gaat het NIET naar het brein, het model of de rij.
  function isHoekOpdracht(zin) {
    const O = window.PriveOpdracht;
    if (!O) return false;
    if (window.StopAlles && window.StopAlles.isStopAlles(zin)) return true;
    if ((telefoonActie(zin) || {}).id === 'schermen') return true;
    const tels = opdrachtTelefoons();
    if (O.isOpdracht(zin, tels)) return true;
    const s = O.leesSturing(zin, tels);
    return !!s && (s.gericht || OpdrV.gezocht);
  }
  function stopHoekRonde() {
    OpdrV.beurt += 1;
    if (OpdrV.bezig) OpdrV.stopBelofte = surfPost({ actie: 'stop' }).catch(() => {});
    wisHoekRonde();
  }
  // 678/689: de ronde van prive-verdeel.js bestaat alleen zolang er gezocht wordt; daarna (en bij stop) is hij leeg.
  function wisHoekRonde() { if (OpdrV.ronde) window.PriveVerdeel.stop(OpdrV.ronde); OpdrV.ronde = null; }
  // Stuurt de delen van de ronde naar ARTEMIS. Komt een telefoon niet verder, dan krijgt een andere dat deel (hooguit een keer). Met een
  // deel (een telefoon) is er geen overnemen, geen klokje en geen extra regel. Noemde hij de telefoons zelf (of "alle telefoons"), dan
  // blijft het bij die.
  async function hoekZoekRonde(ronde, o) {
    const V = window.PriveVerdeel; const B = window.PriveBewaker; const O = window.PriveOpdracht;
    const samen = ronde.delen.length > 1;
    const regels = []; const geopend = []; let delen = ronde.delen.slice(); let gelukt = false;
    const stand = () => {
      if (!samen || o.gestopt()) return;
      const s = V.samenvoegen(ronde); const weg = ronde.delen.filter((d) => d.status === 'wacht').length;
      o.voortgang(`${ronde.delen.length} telefoons zoeken, ${s.gelukt.length} klaar${weg ? `, ${weg} uit beeld` : ''}.`);
    };
    // teken van leven: de reklijst van ARTEMIS, alleen zolang de hoek open is
    const klok = samen ? setInterval(async () => {
      if (o.gestopt() || $('scherm-prive').hidden) return;
      await artemisRekKijk().catch(() => {});
      if (o.gestopt() || RekAanw.fout) return;
      const er = new Set(opdrachtTelefoons().map((t) => t.id));
      let anders = false;
      for (const d of (ronde.delen || []).filter((x) => x.status === 'bezig')) {
        if (er.has(d.telefoon)) V.teken(ronde, d.telefoon, Date.now()); else { V.gevallen(ronde, d.telefoon, 'niet meer in beeld'); anders = true; }
      }
      if (anders) stand();
    }, window.__KLOK_MS || 5000) : null;
    // 678/695: onderweg vragen wie al klaar is. Alleen 'geopend' telt meteen; een mislukking beslist pas met de reden uit het antwoord.
    let vraagt = null;   // de delen waar het lopende antwoord over gaat
    let leest = false;
    const peil = samen ? setInterval(async () => {
      const nu = vraagt;
      if (!nu || leest || o.gestopt()) return;
      leest = true;
      const d = await surfPost({ actie: 'stand' }, 5000);
      leest = false;
      if (nu !== vraagt || o.gestopt()) return;
      let anders = false;
      for (const x of (Array.isArray(d.telefoons) ? d.telefoons : []).filter((y) => y && y.uitslag === 'geopend')) {
        const deel = nu.find((y) => y.telefoon === x.sleutel);
        if (deel && deel.status !== 'klaar' && V.meld(ronde, deel.nr, x.sleutel, { ok: true }, Date.now(), B)) anders = true;
      }
      if (anders) stand();
    }, window.__KLOK_MS || 2000) : null;
    try {
      while (delen.length) {
        V.begin(ronde, Date.now()); stand();
        const stuur = V.opdrachten(ronde, delen);
        // de gegevens van nu: een deel kan later van telefoon wisselen
        const info = new Map(delen.map((d) => [d.telefoon, { nr: d.nr, foto: d.foto, machine: d.machine, machineNaam: d.machineNaam, woorden: d.woorden, gewoon: d.gewoon, google: d.google }]));
        vraagt = delen;
        // 678/736: vanaf nu kan er iets open staan (ook als er tussendoor gestopt wordt); Focus onthoudt het tot er gewist is
        const nieuw = new Set();
        if (o.hoek) for (const x of stuur) if (!x.gewoon && !OpdrV.open.has(x.sleutel)) { nieuw.add(x.sleutel); openMerk(x.sleutel, o.naam(x.sleutel)); }
        OpdrV.verzoek = surfPost({ actie: 'opdracht', opdrachten: stuur });
        const d = await OpdrV.verzoek;
        vraagt = null;
        if (o.gestopt()) return null;
        if (d.fout) {   // niet bekend of de pagina's open gingen: eerst zelf kijken, niet meteen overnemen
          if (/^Niet gekoppeld/.test(d.fout)) { for (const id of nieuw) openGewist(id); regels.push(`❌ ${NIET_GEKOPPELD_ZIN}`); break; }
          regels.push(`❌ Niet gelukt: ${d.fout}`);
          regels.push(samen ? 'Kijk op de wand wat er al open is.' : 'Ik weet niet of het open ging. Kijk op de wand.');
          break;
        }
        for (const x of Array.isArray(d.telefoons) ? d.telefoons : []) if (x && x.uitslag !== 'geopend' && nieuw.has(x.sleutel) && !/antwoordt niet/.test(x.reden || '')) openGewist(x.sleutel);
        gelukt = true;
        const gezien = new Set();
        const uit = (Array.isArray(d.telefoons) ? d.telefoons : []).filter((x) => x && !gezien.has(x.sleutel) && gezien.add(x.sleutel));
        const bij = (id) => { const x = info.get(id); return x ? ` · ${x.foto && x.machine === 'wikipedia' ? 'Wikimedia Commons' : x.machineNaam}${x.foto ? " (foto's)" : ''}: "${x.woorden}"` : ''; };
        regels.push(...uitslagRegels({ telefoons: uit }, o.naam, bij));
        for (const x of uit) {
          const i = info.get(x.sleutel); if (!i) continue;
          if (x.uitslag === 'geopend') geopend.push(i);
          // de noodstop, "gestopt", de zeef en de vaste lijst: daar gaat geen andere telefoon omheen
          V.meld(ronde, i.nr, x.sleutel, { ok: x.uitslag === 'geopend', reden: x.reden, resultaten: x.resultaten,
            geblokkeerd: /noodstop|^gestopt$|zeef weigert|zoekmachine staat niet/.test(x.reden || '') }, Date.now(), B);
        }
        if (!samen || o.vast || uit.some((x) => /noodstop|^gestopt$/.test(x.reden || ''))) break;
        const was = new Map(ronde.delen.map((x) => [x.nr, { naam: x.naam, reden: x.reden }]));
        delen = V.overnemen(ronde, opdrachtTelefoons(), Date.now());
        for (const x of delen) { const w = was.get(x.nr); regels.push(`⏳ ${w.naam}: viel weg (${w.reden || 'te lang stil'}). ${x.naam} neemt dat over.`); }
      }
    } finally { if (klok) clearInterval(klok); if (peil) clearInterval(peil); }
    let slot = '';
    if (samen && gelukt) {
      const s = V.samenvoegen(ronde); const niet = s.mislukt.length;
      slot = `${ronde.delen.length} telefoons zoeken, ${s.gelukt.length} klaar${niet ? `, ${niet} niet gelukt` : ''}${s.bezig.length ? `, ${s.bezig.length} zonder uitslag: kijk op de wand` : ''}.`;
    }
    return { regels, geopend, gelukt, slot };
  }
  function wisHoekOpdracht() { stopHoekRonde(); stopWisNogmaals(); OpdrV.laatste = ''; OpdrV.gezocht = false; }
  async function hoekOpdracht(zin, opties) {
    const O = window.PriveOpdracht; const B = window.PriveBewaker;
    if (window.StopAlles && window.StopAlles.isStopAlles(zin)) { await stopAllesNu(zin); return { regels: ['⛔ Alles gestopt.'] }; }
    if ((telefoonActie(zin) || {}).id === 'schermen') return { regels: await telSchermen() };
    if (!B) return { regels: ['❌ De bewaker is niet geladen; ik doe niets.'] };
    const hoek = !$('scherm-prive').hidden;
    if (hoek && PriveUi) PriveUi.raak();
    if (OpdrV.weg) await OpdrV.weg;   // 678/736: eerst klaar met wissen, anders wist dat de nieuwe zoekopdracht
    if (OpdrV.bezig) return { regels: ['⏭️ Er loopt al een ronde.'] };
    if (!artemisGebruikt()) return { regels: [`❌ ${NIET_GEKOPPELD_ZIN}`] };
    OpdrV.bezig = true;
    const beurt = OpdrV.beurt;
    const gestopt = () => beurt !== OpdrV.beurt;
    try {
      if (!opdrachtTelefoons().length) await artemisRekKijk().catch(() => {});
      if (gestopt()) return { regels: ['⛔ Gestopt.'] };
      const tels = opdrachtTelefoons();
      if (!tels.length) return { regels: [`❌ ${GEEN_TELEFOON_ZIN}`] };
      const naam = (id) => (tels.find((t) => t.id === id) || {}).naam || 'Een telefoon';
      const uitslag = (d, erbij) => uitslagRegels(d, naam, erbij);
      const s = O.leesSturing(zin, tels);
      if (s && s.doe === 'focus') { OpdrV.bezig = false; return await focusKlaar(); }
      // 678/654: een vaste schermzin met een telefoon die er niet is, wordt nooit een zoekopdracht
      const ta = telefoonActie(zin);
      if (!s && ta && ta.id !== 'zoek-telefoons') return { regels: ['❌ Die telefoon zie ik nu niet.'] };
      if (s) {
        const regels = s.f8 ? ['⏭️ De F8 doet nooit mee.'] : [];
        if (s.doe === 'app-nee') return { regels: regels.concat('⏭️ Die app staat niet op de lijst. Wel: Firefox Focus, Instellingen, klok en rekenmachine.') };
        if (!s.telefoons.length) return { regels: regels.length ? regels : ['❌ Die telefoon zie ik nu niet.'] };
        if (s.doe === 'groot') { priveSchermenStart(); return { regels: regels.concat(s.telefoons.map((id) => (wandGroot(id) ? `✅ ${naam(id)}: groot` : `❌ ${naam(id)}: staat nu niet op de wand`))) }; }
        if (s.doe === 'wis') { stopWisNogmaals(); OpdrV.laatste = ''; }
        if (s.doe === 'lees') {
          // alleen op het scherm en met een stem op deze computer; niets bewaren, niets in een logboek
          if (s.telefoons.length > 1) return { regels: ['⏭️ Voorlezen kan van een telefoon tegelijk. Zeg welke.'] };
          const d = await surfPost({ actie: 'lees', sleutels: s.telefoons }, 90000);
          if (gestopt()) return { regels: ['⛔ Gestopt.'] };
          const u = (Array.isArray(d.telefoons) ? d.telefoons : [])[0];
          const tekst = u && u.uitslag === 'gelukt' ? String(d.tekst || '').split('\n').map((x) => x.trim()).filter(Boolean) : [];
          if (d.fout) return { regels: regels.concat(`❌ Niet gelukt: ${d.fout}`) };
          if (!tekst.length) return { regels: regels.concat(u && u.uitslag === 'gelukt' ? [`❌ ${naam(u.sleutel)}: er staat geen tekst op het scherm`] : uitslag(d)) };
          const stem = leesSchermVoor(tekst);
          return { lees: true, regels: regels.concat(`✅ ${naam(u.sleutel)}: gelezen`, tekst, stem ? [] : ['Er is op deze computer geen eigen Nederlandse stem. Lees het hier.']) };
        }
        const d = await surfPost({ actie: 'stuur', wat: s.doe, sleutels: s.telefoons });
        if (gestopt()) return { regels: ['⛔ Gestopt.'] };
        if (s.doe === 'wis') {
          const gedaan = new Set((Array.isArray(d.telefoons) ? d.telefoons : []).filter((x) => x.uitslag === 'gelukt' || /staat hier niet op/.test(x.reden)).map((x) => x.sleutel));
          for (const id of s.telefoons) if (!gedaan.has(id)) OpdrV.nogWissen.add(id); else openGewist(id);
          if (OpdrV.nogWissen.size) { regels.push('⏳ Wat niet gewist is, probeer ik opnieuw zolang de hoek open is.'); if (!OpdrV.wisTik) OpdrV.wisTik = setTimeout(wisNogmaals, window.__WIS_MS || 20000); }
        }
        return { regels: regels.concat(d.fout ? [`❌ Niet gelukt: ${d.fout}`] : uitslag(d)) };
      }
      if (volLokaal()) return { regels: ['⏭️ Vol lokaal staat aan: de telefoons zoeken nu niet op internet.'] };
      // 678/689: prive-verdeel.js leest en kijkt na (ook de vaste bewaker, elke zoekopdracht), en knipt losse delen
      const V = window.PriveVerdeel;
      // 678/736: weigert de bewaker, dan alleen "Dat zoek ik niet." (nooit de woorden terug)
      const bw = { beoordeel: (w, s2) => { const b = B.beoordeel(w, s2); return b && b.toegestaan === true ? b : { toegestaan: false, reden: ZEEF_ZIN }; }, beoordeelResultaat: B.beoordeelResultaat };
      let r = V.verdeel(zin, tels, { bewaker: bw, laatste: OpdrV.laatste });
      if (!r.ok && r.snapNiet && !(opties && opties.zonderBrein)) {   // 678/668: een gesproken opdracht wacht niet op het brein
        const laag = priveBreinLaag();
        if (laag && laag.stand().klaar) {
          const tekst = await laag.los(O.breinSysteem(tels), zin);
          if (gestopt()) return { regels: ['⛔ Gestopt.'] };
          r = V.verdeel(zin, tels, { bewaker: bw, laatste: OpdrV.laatste, lijst: O.leesBrein(tekst) });
        }
      }
      const regels = r.geweigerd.map((x) => `⏭️ ${x.naam ? `${x.naam}: ` : ''}overgeslagen${x.reden === ZEEF_ZIN ? `. ${ZEEF_ZIN}` : ` (${x.reden})`}`);
      if (!r.ok) return { regels: regels.length ? regels : [`❌ ${r.reden}`] };
      OpdrV.ronde = r;
      const laatste = r.laatste;
      const uit = await hoekZoekRonde(r, { gestopt, naam, hoek, // zelf genoemd (bij naam, of "alle telefoons")
        vast: /\b(alle (rek)?(telefoons|schermen)|allemaal)\b/i.test(zin) || O.noemingen(O.woordenVan(zin), O.namenVan(tels)).length > 0,
        voortgang: (z) => { if (opties && opties.voortgang) opties.voortgang(z); } });
      if (!uit || gestopt()) return { regels: ['⛔ Gestopt.'] };
      if (!uit.gelukt) return { regels: regels.concat(uit.regels) };
      OpdrV.laatste = laatste; OpdrV.gezocht = true;
      regels.push(...uit.regels);
      if (uit.geopend.length) {
        regels.push(O.BRON_ZIN);
        if (uit.geopend.some((x) => x.gewoon)) regels.push(O.BROWSER_ZIN);
        if (uit.geopend.some((x) => x.google)) regels.push(O.GOOGLE_ZIN);
        priveSchermenStart();   // de schermen naast elkaar
      }
      if (uit.slot) regels.push(uit.slot);
      return { regels };
    } finally { wisHoekRonde(); OpdrV.bezig = false; }
  }

  // ---- 545 (Klus C): FENNA PRAAT, en de meting per telefoon ----
  // Erin: hoekLuister (alleen eigen apparaten), een keer per tik op de microfoon. Eruit: speechSynthesis, hoogstens twee zinnen, per
  // zin voorgelezen zodra hij er is. Er wordt NIETS opgenomen of bewaard; de tijd tot het eerste woord is alleen een getal.
  const FennaV = { eersteWoordMs: null, klussen: new Map() };
  // 678/652: DE PRIVÉ-HOEK VERSTAAT ALLEEN OP EIGEN APPARATEN: de spraakdienst op deze computer, het luistermodel in deze browser, of
  // het oor van het rek (eigen wifi). NOOIT de spraakherkenning van de browser: die stuurt het geluid meestal naar Google. Is er niets
  // lokaals klaar, dan gaat de microfoon niet eens open. Geeft { tekst, via, zin }; zin = wat de hoek laat zien als er geen tekst is.
  const HOEK_GEEN_OOR = 'Ik kan je hier nu niet lokaal verstaan. Er is niets opgenomen en er ging niets naar buiten. Typ je vraag, of zet de spraak op deze computer klaar (scherm Meer).';
  async function hoekLuister() {
    const nr = StopV.n; const gestopt = { tekst: '', zin: 'Gestopt. Wat je zei is weggegooid.' };
    if (Spr.luistert) { if (Spr.opname) Spr.opname.stop(); return { tekst: '', zin: 'De microfoon was al bezig. Tik nog eens.' }; }
    if (!lokOor()) await lokTik().catch(() => {});
    if (!lokOor() && SttM.stand !== 'klaar' && !oorRekKlaar()) {
      return { tekst: '', zin: SttM.stand === 'laden' ? `Het luistermodel wordt nog opgehaald${SttM.procent ? ` (${SttM.procent}%)` : ''}. Daarna versta ik je op deze computer. Er is niets opgenomen.` : HOEK_GEEN_OOR };
    }
    if (!(navigator.mediaDevices && window.MediaRecorder)) return { tekst: '', zin: 'Deze browser kan niet zelf opnemen. Typ je vraag. Er ging niets naar buiten.' };
    let samples = null; Spr.fout = '';
    try { samples = await naarMono16k(await neemOp(15000)); } catch (e) { return { tekst: '', zin: Spr.fout === 'geen-toegang' ? MIC_GEEN_TOEGANG : '🚫 De opname lukte niet. Kijk of er een microfoon aangesloten is en tik nog eens.' }; }
    const uit = (tekst, via) => ({ tekst: window.Stemlaag.verbeter(String(tekst || '').trim()), via, zin: 'Ik heb niets verstaan. Tik nog eens.' });
    if (nr !== StopV.n) return gestopt;
    { const l = await lokVersta(samples); if (nr !== StopV.n) return gestopt; if (l) return uit(l.tekst, l.via); }
    { const t = await transcribeerLokaal(samples); if (nr !== StopV.n) return gestopt; if (t !== null) return uit(t, 'het luistermodel op deze computer'); }
    if (oorRekKlaar()) { const t = await oorRekVersta(K.wavVan(samples, 16000)); if (nr !== StopV.n) return gestopt; if (t !== null) return uit(t, 'het oor van het rek'); }
    return { tekst: '', zin: 'Het verstaan lukte niet op je eigen apparaten. Er ging niets naar buiten. Tik nog eens, of typ je vraag.' };
  }
  // start = het moment dat de vraag verstuurd werd; de meting loopt tot het eerste gesproken woord.
  // 678 (14 nov): DE STEM VAN HET REK (stemrek.js). De bibliothecaris leest voor als zijn stem klaarstaat (/health elke ~2 min, alleen
  // over het eigen wifi, met de rij-code); anders, of als het misgaat, de lokale stem van deze computer. Nooit voor de privé-hoek.
  const StemRekV = { doel: null, health: null, t: 0, bezig: false };
  async function stemRekTik() {
    if (!window.Stemrek || StemRekV.bezig || !S.code) return;
    const doel = window.Stemrek.kies(S.telefoons, (id) => RekRol.rolVan(id));
    StemRekV.doel = doel;
    if (!doel || nu() - StemRekV.t < 2 * 60 * 1000) return;
    StemRekV.bezig = true;
    try {
      const r = await haal(`${doel.basis}/health`, { headers: { Authorization: `Bearer ${S.code}` } }, 4000);
      StemRekV.health = r && r.ok ? await r.json().catch(() => null) : null;
    } catch (e) { StemRekV.health = null; } finally { StemRekV.t = nu(); StemRekV.bezig = false; }
  }
  // 678 (14 nov): HET OOR VAN HET REK. De telefoon met de rol brein verstaat een opname (POST /luister op 8082) zodra zijn /health
  // "oor: klaar" zegt -- dezelfde regels als de stem: alleen een privé-adres, met de rij-code, elke ~2 min kijken. Mislukt het, dan
  // valt luister() terug op wat er al was (de Gemma op een telefoon, dan het lokale model op deze computer).
  const OorRekV = { doel: null, health: null, t: 0, bezig: false };
  async function oorRekTik() {
    if (!window.Stemrek || typeof window.Stemrek.kiesOor !== 'function' || OorRekV.bezig || !S.code) return;
    const doel = window.Stemrek.kiesOor(S.telefoons, (id) => RekRol.rolVan(id));
    OorRekV.doel = doel;
    if (!doel || nu() - OorRekV.t < 2 * 60 * 1000) return;
    OorRekV.bezig = true;
    try {
      const r = await haal(`${doel.basis}/health`, { headers: { Authorization: `Bearer ${S.code}` } }, 4000);
      OorRekV.health = r && r.ok ? await r.json().catch(() => null) : null;
    } catch (e) { OorRekV.health = null; } finally { OorRekV.t = nu(); OorRekV.bezig = false; }
  }
  function oorRekKlaar() { return !!(window.Stemrek && OorRekV.doel && S.code && window.Stemrek.oorKlaar(OorRekV.health, OorRekV.t, nu())); }
  // oorRekVersta(wav): de verstane tekst, '' bij niets verstaan, of null bij een fout (dan het volgende pad).
  async function oorRekVersta(wav) {
    const d = OorRekV.doel;
    if (!oorRekKlaar() || !window.Stemrek.wavPast(wav)) return null;
    try {
      const r = await haal(`${d.basis}/luister`, { method: 'POST', headers: { Authorization: `Bearer ${S.code}`, 'Content-Type': 'audio/wav' }, body: new Blob([wav], { type: 'audio/wav' }) }, 30000);
      if (!r || !r.ok) { OorRekV.health = null; return null; }
      const tekst = window.Stemrek.leesVersta(await r.json().catch(() => null));
      if (tekst === null) OorRekV.health = null;
      return tekst;
    } catch (e) { OorRekV.health = null; return null; }
  }
  async function stemRekSpreek(tekst, profielIn) {
    const d = StemRekV.doel;
    if (!window.Stemrek || !d || !S.code || !window.Stemrek.mag(profielIn) || !window.Stemrek.klaar(StemRekV.health, StemRekV.t, nu())) return false;
    const gen = BeurtV.gen;   // 678/678: is er intussen gezwegen, dan speelt dit niet meer (true = niemand anders hoeft het te zeggen)
    try {
      const r = await haal(`${d.basis}/zeg`, { method: 'POST', headers: { Authorization: `Bearer ${S.code}`, 'Content-Type': 'application/json' }, body: window.Stemrek.zegLijf(tekst) }, 15000);
      if (!r || !r.ok) return gen !== BeurtV.gen;
      const geluid = await r.arrayBuffer();
      if (gen !== BeurtV.gen) return true;
      if (geluid.byteLength <= 44) return false;   // 678/708: alleen een wav-kop of niets: dan zegt een andere stem het
      const url = URL.createObjectURL(new Blob([geluid], { type: 'audio/wav' }));
      const a = new Audio(url); PiperV.speler = a;
      if (window.Stemprofiel) { const pf = window.Stemprofiel.profiel(profielIn && profielIn.rol, profielIn && profielIn.stemming); a.playbackRate = (Number(S.spraak.tempo) || 1) * pf.speed; }
      let begon = false; a.onplaying = () => { begon = true; };
      await new Promise((klaar) => { a.onended = klaar; a.onerror = klaar; BeurtV.los = klaar; a.play().catch(klaar); });
      if (PiperV.speler === a) PiperV.speler = null;
      BeurtV.los = null;
      URL.revokeObjectURL(url);
      return begon || gen !== BeurtV.gen;   // 708: kapot geluid of geweigerd afspelen is niet "gezegd"
    } catch (e) { return gen !== BeurtV.gen; }
  }
  function fennaSpreek(antwoord, start, telefoon, profielIn) {
    if (telefoon) fennaTel(telefoon, nu());
    // de spraakdienst op DEZE computer: de tekst gaat nergens heen, dus dit mag ook in de privé-hoek
    if (lokStem()) {
      return speelZinnen(window.Fenna ? window.Fenna.voorTeLezen(antwoord).join(' ') : String(antwoord || ''), (z) => LokV.klant.zeg(z, S.spraak.tempo),
        () => { FennaV.eersteWoordMs = Math.max(0, nu() - (Number(start) || nu())); tekenFennaMeting(); })
        .then((r) => (r.ok ? undefined : fennaSpreekLokaal(r.rest, start, profielIn)));
    }
    if (window.Stemrek && StemRekV.doel && window.Stemrek.mag(profielIn) && window.Stemrek.klaar(StemRekV.health, StemRekV.t, nu())) {
      return stemRekSpreek(window.Fenna ? window.Fenna.voorTeLezen(antwoord).join(' ') : String(antwoord || ''), profielIn)
        .then((ok) => { if (ok) { FennaV.eersteWoordMs = Math.max(0, nu() - (Number(start) || nu())); tekenFennaMeting(); return undefined; } StemRekV.health = null; return fennaSpreekLokaal(antwoord, start, profielIn); });
    }
    return fennaSpreekLokaal(antwoord, start, profielIn);
  }
  function fennaSpreekLokaal(antwoord, start, profielIn) {
    const zinnen = window.Fenna ? window.Fenna.voorTeLezen(antwoord) : [String(antwoord || '')];
    // 678/708: geen enkele stem = nooit alleen stil: de zin staat er, met de reden (uit de privé-hoek zonder de tekst zelf)
    const stom = () => { $('spraakZin').textContent = /^(gewoon|butler)$/.test(String(profielIn && profielIn.rol)) ? `Ik kan nu niet praten. Dit wilde ik zeggen: ${zinnen.join(' ').slice(0, 600)}` : 'Ik kan nu niet praten.'; return Promise.resolve(); };
    if (!zinnen.length) return Promise.resolve();
    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance === 'undefined') return stom();
    // 678: ook in de privé-hoek ALLEEN een lokale stem (nooit een stem die de tekst via internet laat maken)
    if (!stemmen().some((v) => v.localService === true)) stom();
    const lok = stemmen().filter((v) => v.localService === true); if (!lok.length) return Promise.resolve();   // 652: ook geen stem zolang de lijst leeg is
    return new Promise((klaar) => {
      zinnen.forEach((z, i) => {
        const u = new window.SpeechSynthesisUtterance(z); u.lang = 'nl-NL'; const lv = lok.find((v) => v.name === S.spraak.stem) || lok[0]; if (lv) u.voice = lv;
        // 678: de stem van de rol (butler of privé-hoek met zijn stemming) = tempo en toonhoogte van DEZELFDE lokale stem (stemprofiel.js)
        if (window.Stemprofiel) { const pf = window.Stemprofiel.profiel(profielIn && profielIn.rol, profielIn && profielIn.stemming); u.rate = (Number(S.spraak.tempo) || 1) * pf.speed; u.pitch = pf.pitch; }
        if (i === 0) u.onstart = () => { FennaV.eersteWoordMs = Math.max(0, nu() - (Number(start) || nu())); tekenFennaMeting(); };
        if (i === zinnen.length - 1) u.onend = () => klaar();
        window.speechSynthesis.speak(u);
      });
    });
  }
  function fennaTel(naam, t) {
    if (!naam) return;
    const l = (FennaV.klussen.get(naam) || []).filter((x) => t - x <= 3600 * 1000);
    l.push(t); FennaV.klussen.set(naam, l.slice(-500));
  }
  // De meting: per telefoon met een verse hartslag het tempo (het laatste echte werk, anders de motor) en de klussen van het laatste
  // uur die Veronica zelf zag terugkomen.
  function fennaMeting(t, harten) {
    const uit = [];
    for (const h of (Array.isArray(harten) ? harten : [])) {
      if (!h || !h.naam || typeof h.t !== 'number' || t - h.t > K.HARTSLAG_VERS_MS) continue;
      const gl = h.gids && h.gids.laatst && h.gids.laatst.ok && Number(h.gids.laatst.tps) > 0 ? Number(h.gids.laatst.tps) : 0;
      const tps = gl || (h.motor && h.motor.klaar && Number(h.motor.tps) > 0 ? Number(h.motor.tps) : null);
      uit.push({ naam: h.naam, tps: tps ? Math.round(tps * 10) / 10 : null, klussenUur: (FennaV.klussen.get(h.naam) || []).filter((x) => t - x <= 3600 * 1000).length });
    }
    return uit;
  }
  function tekenFennaMeting() {
    const lijst = document.getElementById('fennaMeting'); const blok = document.getElementById('fennaMetingBlok');
    if (!lijst || !blok) return;
    const m = fennaMeting(nu(), Object.values(HB.per));
    blok.hidden = !m.length;
    const regels = m.map((r) => { const li = el('li', '', `${r.naam}: ${r.tps ? `ongeveer ${String(r.tps).replace('.', ',')} tokens per seconde` : 'tempo nog niet gemeten'}, ${r.klussenUur} ${r.klussenUur === 1 ? 'klus' : 'klussen'} in het laatste uur`); li.dataset.sleutel = `fm|${r.naam}|${r.tps}|${r.klussenUur}`; return li; });
    if (FennaV.eersteWoordMs !== null) { const li = el('li', '', `Veronica: eerste woord na ${String(Math.round(FennaV.eersteWoordMs / 100) / 10).replace('.', ',')} seconden`); li.dataset.sleutel = `fm|eerste|${FennaV.eersteWoordMs}`; regels.push(li); }
    morphKinderen(lijst, regels);
  }
  setInterval(() => { try { tekenFennaMeting(); } catch (e) { /* de volgende keer */ } }, 30000);

  // ---- 547: FENNA'S LANGE GEHEUGEN op de geheugen-telefoon (fenna-geheugen.js) ----
  // Alleen over het EIGEN wifi naar die ene telefoon (/jarvis/kast/bewaar/geheugen/fenna-lang.enc, met de rij-code), alleen VERSLEUTELD
  // met de sleutel van de privé-hoek (dezelfde als het geheugen van Mijn-AI), nooit via de relay of de brievenbus, en niet met Vol lokaal.
  // De laatste kopie en de wachtrij staan in de eigen database van de hoek (veronica-prive); de wachtrij gaat naar de telefoon zodra hij er is.
  const LangV = { geheugen: null, bron: 'geen', t: 0, bezig: null };
  const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const vanB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function langSleutel() {
    await laadPriveMotorSleutel();
    if (!PriveMotorSleutel.waarde || typeof PrivePost === 'undefined') return null;
    if (PrivePostV.van !== PriveMotorSleutel.waarde) { PrivePostV.post = await PrivePost.afleiden(PriveMotorSleutel.waarde); PrivePostV.van = PriveMotorSleutel.waarde; }
    return PrivePostV.post && PrivePostV.post.sleutel;
  }
  async function langDicht(obj, k) {
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(obj))));
    return `${window.GeheugenTel.VERSLEUTELD_MERK}${b64(iv)}.${b64(ct)}`;
  }
  async function langOpen(tekst, k) {
    const m = /^VPHG1:([A-Za-z0-9+/=]+)\.([A-Za-z0-9+/=]+)$/.exec(String(tekst || '').trim());
    if (!m) return null;
    try { return JSON.parse(new TextDecoder().decode(await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv: vanB64(m[1]) }, k, vanB64(m[2])))); } catch (e) { return null; }
  }
  const langLees = async (s) => { try { return await PriveOpslag.lees(s); } catch (e) { return null; } };
  const langBewaar = async (s, w) => { try { await PriveOpslag.schrijf(s, w); } catch (e) { /* alleen voor nu */ } };
  // De wachtrij wijzigen gaat om de beurt: twee schrijvers tegelijk lazen anders dezelfde oude rij, en de laatste won.
  let langBeurt = Promise.resolve();
  const langRij = (f) => { langBeurt = langBeurt.then(async () => { const l = await langLees('fenna-lang-wachtrij'); await langBewaar('fenna-lang-wachtrij', f(Array.isArray(l) ? l : [])); }).catch(() => {}); return langBeurt; };
  // tel = { jarvis } (de geheugen-telefoon); zonder: die van geheugenNu().
  async function fennaLangLaad(tel) {
    if (!window.FennaGeheugen || !window.GeheugenTel) return null;
    if (LangV.bezig) return LangV.bezig;
    LangV.bezig = (async () => {
      const F = window.FennaGeheugen;
      const t = tel || (geheugenNu() || {}).tel;
      const rij = (await langLees('fenna-lang-wachtrij')) || [];
      const k = await langSleutel();
      if (t && t.jarvis && k && S.code && !volLokaal()) {
        const url = `${t.jarvis}/jarvis/kast/bewaar/geheugen/${F.BESTAND}`;
        try {
          const r = await haal(url, { headers: { 'X-Koppelcode': S.code } }, 8000);
          let basis = null;
          if (r.ok) basis = await langOpen(await r.text(), k);
          if (r.ok && !basis) throw new Error('niet te openen');   // een bestand dat we niet kunnen lezen overschrijven we NIET
          if (r.ok || r.status === 404) {
            let g = F.pasToe(basis || F.leeg(), rij);
            if (rij.length) {
              g.t = nu();
              const w = await haal(url, { method: 'POST', headers: { 'X-Koppelcode': S.code, 'Content-Type': 'application/octet-stream' }, body: await langDicht(g, k) }, 15000);
              if (w.ok) await langRij((l) => { const weg = new Set(rij.map((o) => JSON.stringify(o))); return l.filter((o) => !weg.has(JSON.stringify(o))); });   // 25 dec: alleen wat er nu op staat gaat eruit
              else throw new Error('niet bewaard');
            }
            Object.assign(LangV, { geheugen: g, bron: 'telefoon', t: nu() });
            await langBewaar('fenna-lang-kopie', g);
            return g;
          }
        } catch (e) { /* dan de kopie */ }
      }
      const kopie = await langLees('fenna-lang-kopie');
      const g = F.pasToe(kopie || F.leeg(), rij);
      Object.assign(LangV, { geheugen: g, bron: kopie || rij.length ? 'kopie' : 'geen', t: nu() });
      return g;
    })();
    try { return await LangV.bezig; } finally { LangV.bezig = null; }
  }
  // Een wijziging: eerst in de wachtrij (dan gaat er nooit iets verloren), dan meteen proberen.
  async function fennaLangSchrijf(op, tel) {
    if (!window.FennaGeheugen) return null;
    await langRij((l) => window.FennaGeheugen.wachtrijErbij(l, op));
    while (LangV.bezig) { try { await LangV.bezig; } catch (e) { /* dan zelf lezen */ } }   // 25 dec: die lezing begon voor deze regel er stond; wacht en lees opnieuw
    return fennaLangLaad(tel);
  }
  function langStand() {
    const F = window.FennaGeheugen;
    return LangV.geheugen && F ? { geheugen: LangV.geheugen, bron: LangV.bron, tellingen: F.tellingen(LangV.geheugen), zin: F.zin(F.tellingen(LangV.geheugen), LangV.bron) } : null;
  }

  // ---- 466: MIJN PRIVÉ-HOEK ----
  // Eigen database in deze browser; geen netwerk. De inhoud (prive-hoek.js / prive-hoek-ui.js) komt nooit in logRegel, ntfy of een telefoon.
  const PriveOpslag = (() => {
    let db = null;
    const open = () => db ? Promise.resolve(db) : new Promise((klaar, mis) => { const r = indexedDB.open('veronica-prive', 1); r.onupgradeneeded = () => r.result.createObjectStore('hoek'); r.onsuccess = () => { db = r.result; klaar(db); }; r.onerror = () => mis(r.error); });
    const doe = async (modus, f) => { const d = await open(); return new Promise((klaar, mis) => { const tx = d.transaction('hoek', modus); const u = f(tx.objectStore('hoek')); tx.oncomplete = () => klaar(u && 'result' in u ? u.result : undefined); tx.onerror = () => mis(tx.error); }); };
    return { lees: (k) => doe('readonly', (s) => s.get(k)), schrijf: (k, w) => doe('readwrite', (s) => s.put(w, k)), wis: (k) => doe('readwrite', (s) => s.delete(k)) };
  })();
  const priveRijen = () => S.telefoons.map((t) => {
    const m = meet(t.adres); const st = m.status || {};
    const vers = (x) => x && nu() - x.t <= K.MAX_LEEFTIJD_MS;
    const ps = poolStaat(t);
    const bereikbaar = !!(st.versie && vers(st.versie));
    return {
      naam: t.naam,
      adres: t.adres,
      motorAdres: K.motorAdres(t, st),
      priveSleutel: st.priveSleutel && vers(st.priveSleutel) ? st.priveSleutel.waarde : null,
      versie: st.versie && vers(st.versie) ? st.versie.waarde : 'onbekend',
      accu: st.batterij && vers(st.batterij) && st.batterij.waarde !== null ? `${Math.round(st.batterij.waarde)}%${st.laadt && vers(st.laadt) && st.laadt.waarde ? ' (laadt)' : ''}` : 'onbekend',
      temp: st.temperatuur && vers(st.temperatuur) && st.temperatuur.waarde !== null ? `${String(Math.round(st.temperatuur.waarde * 10) / 10).replace('.', ',')} °C` : 'onbekend',
      model: !bereikbaar && !ps.model ? 'onbekend' : ps.model ? `ja (${ps.model})` : 'nee',
    };
  });
  const priveVerbruik = () => S.stekkers.filter((k) => k.rol === 'meter').map((k) => {
    const m = S.stekkerMeting[k.ip] || {}; const tijd = nu();
    if (m.meet === false) return { naam: k.naam, tekst: 'deze stekker meet niet', bron: 'Tasmota Status 8' };
    const w = K.vakje(m.watt || null, tijd, (v) => `${Math.round(v)} W`);
    const sp = K.vakje(m.spanning || null, tijd, (v) => `${Math.round(v)} V`);
    const tot = K.vakje(m.kwh || null, tijd, (v) => `totaal ${String(Math.round(v * 100) / 100).replace('.', ',')} kWh`);
    const vd = K.vakje(m.vandaag || null, tijd, (v) => `vandaag ${String(Math.round(v * 100) / 100).replace('.', ',')} kWh`);
    const delen = [w, sp, tot, vd].filter((x) => !x.onbekend);
    return { naam: k.naam, tekst: delen.length ? delen.map((x) => x.tekst).join(' · ') : 'onbekend', bron: delen.length ? delen[0].bron : 'nog niet gemeten' };
  });
  let PriveUi = null;
  function startPriveHoek() {
    if (typeof PriveHoek === 'undefined' || typeof PriveHoekUI === 'undefined') return;
    PriveUi = PriveHoekUI.maak(PriveHoek, {
      doc: document, nu, opslag: PriveOpslag, crypto: window.crypto,
      rijen: priveRijen, verbruik: priveVerbruik,
      noodstopKern: () => { for (const t of S.telefoons) { const a = (meet(t.adres).status || {}).aikern; if (a && a.waarde && nu() - a.t <= K.MAX_LEEFTIJD_MS) return a.waarde.noodstop === true; } return null; },
      noodstop: () => noodstop(), stopNr: () => StopV.n, stop: () => { if (S.aan) $('pantserKnop').click(); }, pantserAan: () => S.aan === true,
      bevestig: (zin) => vraagJa(zin, 'Ja, wis alles'),   // 526: in de pagina, nooit window.confirm
      koppelQr: maakPriveKoppelQr,   // 481: de telefoon koppelen aan de hoek (QR met de privé-sleutel)
      nieuweSleutel: nieuwePriveKoppelQr,   // 678/653: apart, met een vraag vooraf
      betekenis: priveBetekenisLaag(),   // 523: zoeken op betekenis (rekenen, geen netwerk; het model komt van buiten dit blok)
      rij: priveRijLaag(),   // 536: Praat met de rij (via de relay; zie hierboven)
      luister: hoekLuister, luisterKlaar: () => { if (Spr.opname) Spr.opname.stop(); }, spreek: fennaSpreek, telKlus: (tel) => fennaTel(tel, nu()),   // 545: Fenna praat
      lang: { laad: () => fennaLangLaad(), schrijf: (op) => fennaLangSchrijf(op), stand: langStand },   // 547: het lange geheugen op de geheugen-telefoon
      weg: () => { if (!$('scherm-prive').hidden) hoekWeg(); },   // 678/736: de hoek ging vanzelf dicht
      opdracht: { is: isHoekOpdracht, zoek: isZoekZin, doe: hoekOpdracht, wis: wisHoekOpdracht, focus: focusKlaar, focusGezien,
        namen: () => window.Hoek.zonderF8(opdrachtTelefoons()).map((t) => t.naam), meld: (f) => { OpdrV.meld = f; } },   // 678/653h: zoeken per telefoon, en sturen
      brein: priveBreinLaag(),   // 678 (19 nov): praten met het brein via ARTEMIS, met de knoppen van de hoek (zie hierboven)
      model: priveModelLaag(),   // 470: zie hierboven (buiten dit blok: het is het ENIGE stukje van de hoek dat het netwerk aanraakt)
      downloadBestand: (naam, tekst) => {
        // 498: de VERSLEUTELDE back-up van de privé-hoek gaat naar het kaartje als dat er is (soort 'backup' laat alleen die vorm door).
        // 522: zonder kaartje intern (versleuteld); zodra het kaartje terug is gaat hij er vanzelf heen (verhuisIntern).
        if (KaartjeL && /^prive-hoek-/.test(naam)) { KaartjeL.schrijf('backup', tekst, kaartjeVerboden(), nu()).catch(() => {}); }   // stil: dit blok schrijft nooit in het logboek
        const b = new Blob([tekst], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = naam; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); },
    });
    laadPriveMotorSleutel();
    PriveUi.start($('priveHoek')).catch(() => { $('priveHoek').textContent = 'De privé-hoek kon niet worden geladen in deze browser.'; });
    setInterval(() => PriveUi.tik(), 30000);
  }

  async function start() {
    try {
      S.telefoons = (await Opslag.lees('telefoons')) || [];
      S.stekkers = (await Opslag.lees('stekkers')) || [];
      S.kern = (await Opslag.lees('kern')) || null;
      // 450: een eerder bewaarde lijst met de baas op een fout adres (10.x): meteen goedzetten op het adres van de baas.
      if (S.kern) S.telefoons = K.herstelKernAdres(S.telefoons, S.kern);
      S.code = (await Opslag.lees('code')) || null;
      try { await zelfKoppelOpPantser(); } catch (e) { /* gewoon verder, zoals op Pages */ }   // 678/326
      S.download = K.leesNieuweTelefoon(await Opslag.lees('download'));
      tekenKoppelStand();
      S.updateRepo = (await Opslag.lees('updateRepo')) || null;
      S.bekend = (await Opslag.lees('bekend')) || [];
      S.ntfy = K.leesNtfy(await Opslag.lees('ntfy'));
      try { const mb = await Opslag.lees('meetboek'); if (mb && mb.per) MeetV.boek = mb; } catch (e) { /* leeg boek */ }   // 529
      { const b = await Opslag.lees('ledenbrief'); if (b && Array.isArray(b.leden)) LB.brief = b; }   // 482
      { const hs = await Opslag.lees('hartslagen'); if (hs && typeof hs === 'object') HB.per = hs; }   // 500
      { const gz = await Opslag.lees('gezondheid'); if (gz && typeof gz === 'object') GZ.per = gz; }   // 535
      if (window.Nachtlog) S.nachtlog = window.Nachtlog.leesLijst(await Opslag.lees('nachtlog'), NACHT_MAX);   // 483
      Wand.auto = (await Opslag.lees('wandAuto')) !== false;
      S.spraak = Object.assign(S.spraak, (await Opslag.lees('spraak')) || {});
      S.eigenaar = K.leesEigenaar(await Opslag.lees('eigenaar'));
      S.eigenaarZelf = (await Opslag.lees('eigenaarZelf')) === true;
      S.karakter = (await Opslag.lees('karakter')) === 'zakelijk' ? 'zakelijk' : 'hulpdienst';
      S.wilWakker = (await Opslag.lees('wakker')) === true;
      S.bureau = !AlleenL.aan && (await Opslag.lees('bureau')) !== false;   // 550: met Alleen lokaal blijft het bureau dicht, ook na herladen
      // 636: pantser STANDAARD AAN (de eigenaar wil alle telefoons altijd actief en helpend). Alleen een expliciete 'uit' zet
      // hem uit; onbekend of 'aan' = aan. De keuze overleeft een herlaadbeurt (localStorage, synchroon/betrouwbaar).
      try { S.aan = localStorage.getItem('veronica-pantser') !== 'uit'; } catch (e) { S.aan = true; }
      S.taken = ((await Opslag.alleTaken()) || []).sort((a, b) => a.sinds - b.sinds);
      // Wat bezig was toen Veronica dichtging, gaat terug in de wachtrij.
      for (const x of S.taken) if (x.status === 'bezig') { x.status = 'wacht'; x.telefoon = null; await Opslag.taak(x); }
    } catch (e) { logRegel('De opslag van deze browser is niet te lezen.'); }
    $('pantserKnop').addEventListener('click', () => zetPantser(!S.aan));
    // 595: de knoptekst en de hervatting bij het laden -- stond het pantser aan, dan gaat het na een herlaadbeurt vanzelf weer aan.
    $('pantserKnop').textContent = S.aan ? 'Pantser aan' : 'Pantser uit';
    $('pantserKnop').setAttribute('aria-pressed', String(S.aan));
    if (S.aan) { werkTik(); roepOp(true).then(() => meetRonde()).then(() => snelheidTik()).catch(() => {}); }
    $('motorAlleKnop').addEventListener('click', () => { motorAlleAan().catch(() => {}); });
    $('bureauKnop').addEventListener('click', () => zetBureau(!S.bureau));
    $('noodstop').addEventListener('click', noodstop);
    $('rekHervat').addEventListener('click', () => rekAllesHervat());
    for (const [k, a] of [['filmAan', 'film-aan'], ['filmKlaar', 'film-klaar'], ['filmHoever', 'film-stand'], ['filmUit', 'film-uit']]) $(k).addEventListener('click', () => { filmDoe(a).catch(() => {}); });   // 678/870
    try { $('rekHervat').hidden = localStorage.getItem(REKSTIL_SLEUTEL) !== '1'; } catch (e) { /* dan blijft hij weg */ }
    $('vervangKnop').addEventListener('click', () => { const a = $('vervangKeus').value; if (a) vervang(a); else meld('Kies eerst in de lijst ernaast welke telefoon je vervangt.'); });
    $('wakkerKnop').addEventListener('click', wakker);
    $('volKnop').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); });
    $('koppelKnop').addEventListener('click', koppelMetCode);
    $('qrKnop').addEventListener('click', scanQr);
    $('karakterKnop').addEventListener('click', wisselKarakter);
    $('roepKnop').addEventListener('click', () => roepOp(true));
    $('wandKnop').addEventListener('click', () => zetWand(!Wand.aan, 'knop'));
    // (#150) Alle rekschermen in één tik meekijken (of uit). Nooit de F8. De knoptekst volgt de stand.
    if ($('alleSchermenKnop')) $('alleSchermenKnop').addEventListener('click', async () => {
      const aanNu = S.telefoons.some((t) => magScherm(t) && S.scherm[t.adres] && S.scherm[t.adres].aan);
      await alleSchermen(!aanNu);
      const nog = S.telefoons.some((t) => magScherm(t) && S.scherm[t.adres] && S.scherm[t.adres].aan);
      $('alleSchermenKnop').textContent = nog ? '📺 Rekschermen meekijken: aan' : '📺 Alle rekschermen meekijken';
      $('alleSchermenKnop').setAttribute('aria-pressed', String(nog));
    });
    // 568: de proefronde-lijst tonen (PROEFRONDE.md, zelfde bron op Pages). Alleen tekst; geen knop verstuurt iets.
    $('proefrondeKnop').addEventListener('click', async () => {
      const vak = $('proefrondeVak'); const uit = $('proefrondeTekst');
      vak.hidden = !vak.hidden;
      if (!vak.hidden && uit) {
        // 678 (20 nov): een duidelijke uitkomst bovenaan -- de snelle controle van nu -- en erbij wat dit is: de LIJST waarmee elke knop
        // wordt nagekeken, geen test die zelf loopt.
        const kop = `${zelftestKnoppenTekst().split('\n')[0]}\nHieronder staat de lijst waarmee elke knop een voor een wordt nagekeken (een lijst om af te vinken; hij loopt niet zelf).\n\n`;
        if (!ProefLijstV.tekst) {
          try { ProefLijstV.tekst = await (await fetch('PROEFRONDE.md', { cache: 'no-store' })).text(); }
          catch (e) { ProefLijstV.tekst = ''; }
        }
        uit.textContent = kop + (ProefLijstV.tekst || 'De proeflijst staat in PROEFRONDE.md (kon hem nu niet laden).');
      }
    });
    // 612: Veronica checkt zelf of al haar knoppen te raken zijn. Dit KLIKT niets echt aan (verandert niets); het kijkt per
    // data-proef-knop of hij bestaat en, als hij nu zichtbaar is, of hij ook ECHT te raken is (elementFromPoint, de les van 99:
    // een knop kan open staan maar onder iets anders liggen -- dan "tik ik erop en er gebeurt niets"). Een knop in een gesloten
    // paneel telt niet als fout (die is nu gewoon niet open). De beheerder draait dit ook in de veilige proefstand.
    $('zelftestKnop').addEventListener('click', () => {
      const vak = $('zelftestVak'); const uit = $('zelftestTekst');
      vak.hidden = !vak.hidden;
      if (!vak.hidden && uit) uit.textContent = zelftestKnoppenTekst();
    });
    // 612: Veronica checkt ook VANZELF, kort na het laden, of er een zichtbare knop onder iets anders ligt (de 99-fout). Alleen
    // kijken, niets klikken; is er iets stuk, dan één eerlijke melding. Zo komt zo'n fout boven zonder dat iemand het hoeft te merken.
    try { setTimeout(() => { try { const r = zelftestKnoppen(); if (r.stuk.length) meld(`Let op: ${r.stuk.length} knop(pen) liggen onder iets anders en zijn niet te raken (${r.stuk.map((x) => x.naam).join(', ')}). Kijk bij "Veronica checkt zichzelf".`); } catch (e) {} }, 5000); } catch (e) {}
    // De knoppen op de tegels: een luisteraar voor allemaal (de tegels blijven staan, de
    // telefoon wordt bij de tik opgezocht).
    $('tegels').addEventListener('click', (e) => {
      const knop = e.target && e.target.closest ? e.target.closest('button[data-actie]') : null;
      const tegel = knop ? knop.closest('.tegel') : null;
      const t = tegel ? S.telefoons.find((x) => x.adres === tegel.dataset.adres) : null;
      if (!t) return;
      if (knop.dataset.actie === 'scherm') schermWissel(t);
      if (knop.dataset.actie === 'baas') maakBaas(t);
      if (knop.dataset.actie === 'ruim') ruimGemmaOp(t);
      if (knop.dataset.actie === 'test') testTelefoon(t);
      if (knop.dataset.actie === 'nulmeting') startNulmeting(t);
      if (knop.dataset.actie === 'installeer') { S.installQr[t.adres] = !S.installQr[t.adres]; tekenLive(); }
      if (knop.dataset.actie === 'olliteStart') startOlliteVanuitVeronica(t);
      if (knop.dataset.actie === 'motor') motorVanuitVeronica(t, knop.dataset.aan === '1');
      if (knop.dataset.actie === 'weer') { staat(t.adres).vervangen = false; logRegel(`${t.naam} doet weer mee.`); tekenLive(); werkTik(); }
    });
    $('wandUit').addEventListener('click', (e) => { e.stopPropagation(); Wand.stilT = nu(); zetWand(false); });
    $('wandAutoKnop').addEventListener('click', wisselWandAuto);
    $('micKnop').addEventListener('click', () => luister(false));
    $('telUitslagDicht').addEventListener('click', () => telPaneel([]));
    $('heyKnop').addEventListener('click', () => {   // 678 (20 nov): zonder microfoon gebeurde er niets zichtbaars
      if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && !(window.SpeechRecognition || window.webkitSpeechRecognition)) { meld('Deze browser heeft geen microfoon of geeft er geen toegang toe; typ je vraag in het vraagveld.'); return; }
      meld('Ik luister… (zeg je vraag; tik nog eens om te stoppen)');
      luister(true);
    });
    $('noodstopBevestig').addEventListener('click', () => { Spr.noodstopT = 0; $('noodstopBevestig').hidden = true; noodstop(); });
    $('spraakKnop').addEventListener('click', () => { S.spraak.aan = !S.spraak.aan; if (!S.spraak.aan) stilNu(); bewaarSpraak(); });
    $('spraakVolume').addEventListener('input', () => { S.spraak.volume = Math.max(0, Math.min(1, Number($('spraakVolume').value) || 0)); bewaarSpraak(); });
    $('spraakTempo').addEventListener('change', () => { S.spraak.tempo = Number($('spraakTempo').value) || 1; bewaarSpraak(); });
    $('stemKeus').addEventListener('change', () => { S.spraak.stem = $('stemKeus').value; bewaarSpraak(); });
    // 678 (20 nov): een knop die alleen iets ZEGT deed in beeld niets. De zin staat er nu ook, en als uitspreken niet kan staat erbij waarom.
    tekenVerdeler();
    if ($('verdelerKnop')) $('verdelerKnop').addEventListener('click', () => zetVerdeler(!StemlaagV.verdeler));
    if ($('verdelerMeet')) $('verdelerMeet').addEventListener('click', async () => {
      const k = $('verdelerMeet'); const p = $('verdelerUit'); k.disabled = true;
      try { const r = await verdelerMeting((z) => { p.textContent = z; }); p.textContent = `${verdelerZin(r)} Van zin tot keuze tot nu toe: ${stemTijdenZin()}`; }
      finally { k.disabled = false; }
    });
    $('spraakProef').addEventListener('click', () => { const st = statusNu(); const zin = K.veronicaZin(S.karakter, 'status', Object.assign({ naam: S.eigenaar }, st)); zegEnToon(zin, 'proef'); });
    $('eigenaarNaam').addEventListener('change', async () => {
      S.eigenaar = K.leesEigenaar($('eigenaarNaam').value);
      S.eigenaarZelf = !!S.eigenaar;
      await Opslag.schrijf('eigenaar', S.eigenaar); await Opslag.schrijf('eigenaarZelf', S.eigenaarZelf);
    });
    if (kanSpreken()) window.speechSynthesis.onvoiceschanged = tekenSpraak;
    // Wat moest wachten op de eerste tik (de begroeting), komt nu.
    document.addEventListener('pointerdown', () => { const w = Spr.wacht.splice(0); setTimeout(() => { w.forEach(([z, s]) => spreek(z, s)); tekenStemReden(); }, 50); }, { once: true });
    setInterval(tekenStemReden, 2000); setTimeout(tekenStemReden, 300);
    // Wie iets aanraakt, is er: de klok voor "vanzelf" begint opnieuw. In de wandstand maakt de
    // eerste tik het scherm echt vol (dat mag een browser alleen na een tik).
    // Ook scrollen telt als "er is iemand": anders springt de wandstand aan tijdens het lezen.
    window.addEventListener('scroll', () => { Wand.stilT = nu(); }, { passive: true });
    document.addEventListener('touchmove', () => { Wand.stilT = nu(); }, { passive: true });
    for (const soort of ['pointerdown', 'keydown', 'wheel']) {
      document.addEventListener(soort, (e) => {
        Wand.stilT = nu();
        if (Wand.aan && soort === 'pointerdown' && !(e.target && e.target.id === 'wandUit')) volScherm();
      }, { passive: true });
    }
    // 449: de noodweg, uitdrukkelijk. De brievenbus blijft gewoon open en houdt voorrang (hoogstens zes tegelijk).
    $('zoekZelfKnop').addEventListener('click', () => {
      VQ.zelfZoeken = true;
      $('zoekZelfKnop').disabled = true;
      $('zoekZelfKnop').textContent = 'Ik zoek zelf op het wifi...';
    });
    $('veronicaVersie').textContent = `Veronica ${K.VERONICA_VERSIE}`;
    $('ntfyKopieer').addEventListener('click', async () => {
      const naam = S.ntfy && S.ntfy.onderwerp;
      let gelukt = false;
      try { if (naam) { await Promise.race([navigator.clipboard.writeText(naam), new Promise((_, mis) => setTimeout(() => mis(new Error('te lang')), 2500))]); gelukt = true; } } catch (x) { gelukt = false; }
      $('ntfyKopieerZin').textContent = gelukt ? 'Gekopieerd. Plak de naam in ntfy bij Abonneren.' : 'Kopieren lukte niet. Selecteer de naam en kopieer met Ctrl+C.';
    });
    // 529: het adres van de relay (leeg = uit)
    if ($('relayAdres')) {
      $('relayAdres').value = RelayV.adres;
      $('relayZin').textContent = RelayV.adres ? 'Relay aan: de hartslag en de roep gaan eerst daarlangs, de brievenbus is de terugval.' : 'Relay uit. Het adres komt uit de uitrol van de relay (eindigt op workers.dev).';
      $('relayBewaar').addEventListener('click', async () => {
        const u = await zetRelayAdres($('relayAdres').value);
        $('relayZin').textContent = u.zin;
        if (u.ok) logRegel(u.zin);
      });
    }
    $('ntfyProef').addEventListener('click', async () => {
      const r = await waarschuw('proef', K.veronicaZin('hulpdienst', 'proef'));
      logRegel(r.gestuurd ? 'Proefmelding verstuurd. Kijk op je telefoon.' : `Proefmelding niet verstuurd: ${r.reden}.`);
    });
    $('nieuwQrKnop').addEventListener('click', () => { if (gekoppeld()) toonNieuweTelefoonQr('paneel'); else toonScherm('koppel'); });
    $('koppelQrNieuw').addEventListener('click', () => toonNieuweTelefoonQr('koppel'));
    $('stekkerNieuw').addEventListener('click', (e) => {   // 452b: ventilator of lader
      const b = e.target && e.target.closest ? e.target.closest('button[data-mac]') : null;
      if (b) kiesStekkerRol(b.dataset.mac, b.dataset.stekkerRol);
    });
    $('stekkerZoekNu').addEventListener('click', () => zoekStekkersNu());   // 463b
    document.querySelectorAll('#stekkerBeheer [data-adresrol]').forEach((b) => b.addEventListener('click', () => voegStekkerOpAdresToe($('stekkerAdres').value, b.dataset.adresrol)));
    $('stekkerTegels').addEventListener('click', (e) => {   // 463b: de rol van een stekker
      const b = e.target && e.target.closest ? e.target.closest('button[data-nieuwe-rol]') : null;
      if (b && b.getAttribute('aria-pressed') !== 'true') kiesStekkerNieuweRol(b.dataset.rolNaam, b.dataset.nieuweRol);
    });
    $('stekkerTegels').addEventListener('click', (e) => {   // 1.9.15: de handknop
      const b = e.target && e.target.closest ? e.target.closest('button[data-hand]') : null;
      if (b) kiesHand(b.dataset.stekker, b.dataset.hand);
    });
    document.querySelectorAll('#reserveSchuif [data-reserve]').forEach((b) => b.addEventListener('click', () => kiesReserve(Number(b.dataset.reserve))));   // 1.9.14
    $('nieuwQrSluit').addEventListener('click', () => { $('nieuwQrPaneel').hidden = true; clearInterval(qrKlok); $('nieuwQrBeeld').replaceChildren(); });
    $('qrPlakKnop').addEventListener('click', () => koppelMetQrTekst($('qrTekst').value));
    $('taakKnop').addEventListener('click', () => { voegTakenToe($('taakTekst').value, $('taakSoort') ? $('taakSoort').value : 'vraag'); $('taakTekst').value = ''; });
    for (const s of ['live', 'wachtrij', 'koppel', 'prive', 'gesprek']) $(`tab-${s}`).addEventListener('click', () => toonScherm(s));
    $('tab-praat').addEventListener('click', () => toonScherm('praat'));   // 678/329: terug naar het praatscherm
    $('gesprekStuur').addEventListener('click', () => { gesprekStuur().catch(() => {}); });   // 678/153
    $('gesprekStop').addEventListener('click', () => { if (GesprekV.ab) GesprekV.ab.abort(); });
    $('gesprekNieuw').addEventListener('click', () => { if (GesprekV.ab) GesprekV.ab.abort(); GesprekV.geschiedenis = []; $('gesprekLijst').textContent = ''; $('gesprekVeld').focus(); });
    $('gesprekVeld').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); gesprekStuur().catch(() => {}); } });
    // De Live modus is het startscherm -- behalve als Veronica nog nergens mee gekoppeld is: dan meteen de QR (1.9.14).
    startPriveHoek();
    toonScherm(gekoppeld() ? 'live' : 'koppel');
    tekenKarakter();
    tekenNtfy();
    tekenVolLokaal();   // 483
    tekenSpraak();
    $('wandAutoKnop').textContent = `Wandstand vanzelf: ${Wand.auto ? 'aan' : 'uit'}`;
    $('wandAutoKnop').setAttribute('aria-pressed', String(Wand.auto));
    vraagWakker();
    tekenLive();
    vulVervang();
    meetRonde();
    // Elke 2 s met het scherm aan, elke 10 s als het verborgen is.
    let laatst = 0;
    setInterval(() => {
      const wacht = document.visibilityState === 'visible' ? 2000 : 10000;
      if (nu() - laatst >= wacht) { laatst = nu(); meetRonde(); vulVervang(); }
      // Automatisch de rij oproepen: elke tien minuten (en meteen als het wifi terug is).
      if (S.code && nu() - roepT > 10 * 60 * 1000) roepOp(false);
    }, 1000);
    zoekBlokStart();
    ledenStroom();   // 482: de ledenbrief van de baas (een verbinding; opnieuw na een fout, met wachten)
    setInterval(() => { ledenStroom(); }, 30000);
    lnaLees().catch(() => {});   // 548
    $('lnaKnop').addEventListener('click', () => {   // 678 (20 nov): na de klik staat er wat Chrome antwoordde (er gebeurde niets zichtbaars)
      meld('Ik vraag Chrome om toestemming voor het lokale netwerk…');
      lnaVraag().then((ok) => meld(ok ? 'Lokaal netwerk is toegestaan: ik praat rechtstreeks met de telefoons.'
        : LnaV.stand === 'denied' ? 'Chrome weigert het lokale netwerk. Zet het aan via het slotje links van het adres (Lokaal netwerk: toestaan).'
        : 'Chrome stelde geen vraag: deze browser kent die toestemming niet, of er is nog geen telefoon met JARVIS bekend. Er verandert niets.')).catch(() => {});
    });
    $('avengersKnop').addEventListener('click', () => { avOpen().catch(() => {}); });   // 549
    hoofdschermStart();   // 556
    if (!breinKoppelUitAdres()) breinTik().catch(() => {});   // 678: het brein meteen proberen, niet pas na een minuut
    for (const id of ['alleenLokaalKnop', 'alleenLokaalHoekKnop']) $(id).addEventListener('click', () => zetAlleenLokaal(!AlleenL.aan));   // 550
    if (AlleenL.aan && S.bureau) zetBureau(false);
    tekenAlleenLokaal();
    $('meetFennaKnop').addEventListener('click', () => { meetFennaNu({ metF8: true }).catch(() => {}); });
    { const fv = $('f8EigenAan'); if (fv) { fv.checked = f8EigenAan(); fv.addEventListener('change', () => { try { if (fv.checked) localStorage.setItem('veronica-f8-aan', 'aan'); else localStorage.removeItem('veronica-f8-aan'); } catch (e) { /* geen opslag: blijft uit */ } meld(fv.checked ? 'De F8 mag nu meedoen (je zette het zelf aan).' : 'De F8 doet niet meer mee; de rektelefoons doen het zelf.'); }); } }   // 678/137
    $('kluisKnop').addEventListener('click', () => { kluisHalen({ handmatig: true }).catch(() => {}); });   // 551
    tekenKluis().catch(() => {});
    $('meetFennaStop').addEventListener('click', () => { SlimV.stop = true; });
    $('trapKnop').addEventListener('click', () => { trapDoe().catch(() => {}); });   // 553
    $('trapStop').addEventListener('click', () => { TrapV.stop = true; });
    (async () => { try { const k = await PriveOpslag.lees('fenna-lang-kopie'); if (k && Array.isArray(k.metingen)) SlimV.cache = k.metingen.slice(-200); } catch (e) { /* geen kopie */ } tekenSlim(); })();
    $('avJa').addEventListener('click', () => { avAssemble().catch(() => {}); });
    $('avNee').addEventListener('click', () => { $('avengersPaneel').hidden = true; });
    // 678 (20 nov): na "Sluit dit paneel" bleef de grote knop op Stop staan terwijl er niets liep. Loopt er geen klus (geen modus, geen trap), dan
    // is bij elkaar roepen daarmee voorbij en staat de knop weer op Start; loopt er wel een, dan loopt die door en zegt Veronica dat.
    $('avSluit').addEventListener('click', () => {
      $('avengersPaneel').hidden = true;
      if (!AvV.modus && !TrapV.bezig) AvV.actief = false;
      else meld('Het paneel is dicht; de klus loopt door. Met de knop Stop stop je hem.');
      tekenStatusRegel();
    });
    $('avModiLijst').addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('[data-av-modus]'); if (b) avKies(b.dataset.avModus).catch(() => {}); });
    setInterval(() => { avTik().catch(() => {}); }, 30000);
    setInterval(() => { relayStroom().catch(() => {}); }, 15000);   // 529/548: de relay, elke 15 s (doet niets zonder adres)
    relayStroom().catch(() => {});
    setInterval(() => { artemisMeldStroom().catch(() => {}); }, 30000);   // 667e: ARTEMIS-meldingen (klaarzet-uitkomst) van de relay, elke 30 s
    artemisMeldStroom().catch(() => {});
    setInterval(() => { ploegStroom().catch(() => {}); }, 15000);   // 624: het team-ploegbord, zelfde cadans (doet niets zonder relay-adres)
    ploegStroom().catch(() => {});
    setInterval(schermTik, 1000);
    setInterval(wandTik, 1000);
    setInterval(() => { antwoordTik(); handenvrijTik(); }, 1000);
    if ($('handenvrijKnop')) { zetHandenvrij(Hv.aan, true); $('handenvrijKnop').addEventListener('click', () => zetHandenvrij(!Hv.aan)); }
    // 678/389: altijd luisteren. Zonder tik alleen als de microfoon al is toegestaan; anders doet de eerste tik ergens het.
    if ($('altijdKnop')) $('altijdKnop').addEventListener('click', (e) => { e.stopPropagation(); zetAltijd(!AltijdV.aan); });
    document.addEventListener('pointerdown', altijdEersteTik, true); document.addEventListener('keydown', altijdEersteTik, true);
    tekenAltijd(); setInterval(tekenAltijd, 2000);
    $('luisterStand').addEventListener('click', luisterStandTik);   // 678/400
    $('versieNu').addEventListener('click', () => hardVerversen('tik'));
    versieKijk(); setInterval(versieKijk, 10 * 60 * 1000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && nu() - VersieV.gekeken > 60000) versieKijk(); });
    if (AltijdV.aan) setTimeout(() => altijdStart(false), 300);
    // 678/358: DE OPENINGSGROET vervangt de oude begroeting met de stand. Een browser laat pas geluid toe na een tik: dan de grote knop.
    // Als app op het beginscherm proberen we het meteen; lukt het niet, dan blijft de knop staan.
    $('praatTik').addEventListener('click', () => openingsGroet(true));
    tekenWie(); setInterval(tekenWie, 5000);
    if (isApp()) setTimeout(() => openingsGroet(false), 600);
    else $('praatTik').hidden = false;
    // VANZELF WEER VERBINDEN na een slaapstand of als het wifi terug is: alles staat in de opslag
    // van de browser (telefoons, code, wachtrij), dus ze hoeft alleen meteen weer te kijken.
    const weerWakker = () => {
      for (const m of Object.values(S.metingen)) m.jarvisNietTot = 0;
      rondT = 0;   // een ander netwerk: meteen rondvragen mag
      laatst = nu(); meetRonde(); vraagWakker();
      RelayV.wachtTot = 0; relayStroom().catch(() => {});   // 548: meteen meten, ook langs de relay
    };
    window.addEventListener('online', () => { roepT = 0; try { merkNetwissel(); } catch (e) { /* 665 */ } weerWakker(); });
    window.addEventListener('pageshow', weerWakker);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') weerWakker(); });
    if ('serviceWorker' in navigator) zelfBijwerken();
    uitlegInkorten(document);   // 556b
    hoekAansluiten();   // 558
    priveRekAansluiten();   // 659: het rek op het privé-hoek-tabblad zelf
    // 678/329: bij het openen het PRAATSCHERM (tenzij de eigenaar het uitzette: veronica-simpel = uit). "☰ Meer" brengt alles terug.
    try { if ((localStorage.getItem('veronica-simpel') || window.__veronicaSimpelStandaard) !== 'uit' && !Wand.aan) toonScherm('praat'); } catch (e) { /* geen opslag: zoals altijd */ }
    S.klaar = true;   // 553: het opstarten is klaar (opslag gelezen, knoppen aangesloten); browsertests wachten hierop
    openLuister().catch(() => {});   // 678/327
  }
  function vulVervang() {
    const keus = $('vervangKeus');
    const voor = keus.value;
    keus.replaceChildren(el('option', '', 'Kies een onderdeel'), ...S.telefoons.map((t) => { const o = el('option', '', t.naam); o.value = t.adres; return o; }));
    keus.firstChild.value = '';
    keus.value = voor;
  }



  // ===================================================================
  // 551: DE KLUIS. Fenna's lange geheugen van de geheugen-telefoon (de werkplek) als versleutelde kopie op het kaartje (de kluis).
  // Een richting: telefoon -> kaartje; alleen als de telefoon zelf antwoordt (een kopie in deze browser telt niet: bij verschil wint de
  // telefoon). Het wachtwoord komt van de eigenaar (een keer per tabblad), wordt nergens bewaard; de sleutel leeft alleen in dit tabblad.
  // Na het schrijven: teruglezen, openen en narekenen. Zeven dagen en vier weken bewaard (fenna-kluis.js bewaren()). 's Nachts vanzelf
  // zolang het tabblad open is; mislukt er iets, dan staat dat in het logboek en hier, in gewone woorden.
  // ===================================================================
  const KluisV = { sl: null, bezig: false, nachtDag: (() => { try { return localStorage.getItem('veronica-kluis-nacht') || ''; } catch (e) { return ''; } })(), laatst: null };
  async function kluisSleutel(vraag) {
    if (KluisV.sl) return KluisV.sl;
    if (!vraag) return null;
    const w = await vraagTekst('Het wachtwoord voor de kluis (uit je wachtwoordkluis). Het wordt nergens bewaard; zonder dit wachtwoord is de kopie niet te openen.', { type: 'password', jaTekst: 'Gebruik dit wachtwoord' });
    if (!w) return null;
    try { KluisV.sl = await window.FennaKluis.sleutel(w); } catch (e) { $('kluisStand').textContent = 'Dat wachtwoord is te kort (minstens acht tekens).'; return null; }
    return KluisV.sl;
  }
  async function kluisHalen(o) {
    const opt = o || {};
    const stand = $('kluisStand');
    const zeg = (z, fout) => { if (stand) stand.textContent = z; if (fout) logRegel(`Kluis: ${z}`); return { ok: !fout, zin: z }; };
    if (KluisV.bezig || !window.FennaKluis || !window.FennaGeheugen) return zeg('Er loopt al een kopie.');
    KluisV.bezig = true;
    try {
      const sl = await kluisSleutel(opt.handmatig);
      if (!sl) return zeg(opt.handmatig ? 'Geen wachtwoord: er is niets gemaakt.' : 'De nachtkopie wacht op het wachtwoord (een keer per tabblad, met "Back-up halen").', !opt.handmatig);
      let st = await KaartjeL.status();
      if (st !== 'aanwezig' && opt.handmatig) { const r = st === 'geen-toestemming' ? await KaartjeL.vraagToestemming() : await KaartjeL.kies(); st = await KaartjeL.status(); void r; }
      if (st !== 'aanwezig') return zeg('Het kaartje is er niet (of Veronica mag er niet bij). Tik op "Back-up halen" om het te kiezen of toestemming te geven.', true);
      const tel = opt.tel || (geheugenNu() || {}).tel;
      if (!tel) return zeg('Er is (nog) geen geheugen-telefoon. De kluis maakt alleen een kopie van wat daar staat.', true);
      LangV.geheugen = null;
      const g = await fennaLangLaad(tel);
      if (!g || LangV.bron !== 'telefoon') return zeg('De geheugen-telefoon antwoordde niet. Ik maak geen kopie van de kopie in deze browser: de telefoon is de bron.', true);
      const bestanden = window.FennaGeheugen.naarBestanden(g);
      const naam = window.FennaKluis.naam(nu());
      const tekst = await window.FennaKluis.sluit(bestanden, sl, nu());
      const w = await KaartjeL.kastSchrijfStroom(naam, new Blob([tekst]).stream(), new TextEncoder().encode(tekst).length);
      if (!w.ok) return zeg('Schrijven op het kaartje lukte niet. Er is niets kapot; de volgende keer opnieuw.', true);
      // teruglezen, openen en narekenen
      const f = await KaartjeL.kastBestand(naam);
      const terug = f ? await window.FennaKluis.open(await f.text(), sl) : null;
      const c = await window.FennaKluis.controleer(terug, bestanden);
      if (!c.ok) return zeg(`Teruglezen klopte niet (${c.fouten.join(', ')}). De kopie van vandaag is niet te vertrouwen; morgen opnieuw.`, true);
      // bewaren: zeven dagen en vier weken
      const b = window.FennaKluis.bewaren(await KaartjeL.kastLijst());
      for (const n of b.weg) await KaartjeL.kastWis(n);
      KluisV.laatst = { naam, t: nu() };
      const n = window.FennaGeheugen.tellingen(g);
      const z = `Kopie ${naam} staat versleuteld op het kaartje en is nagerekend (${n.feiten} feiten, ${n.samenvattingen} samenvattingen). ${b.houden.length} ${b.houden.length === 1 ? 'kopie' : 'kopieen'} bewaard${b.weg.length ? `, ${b.weg.length} oude weggegooid` : ''}.`;
      logRegel(`Kluis: ${z}`);
      await tekenKluis();
      return zeg(z);
    } finally { KluisV.bezig = false; }
  }
  async function kluisNachtTik() {
    if (!window.FennaKluis || !KluisV.sl) return null;
    const w = window.FennaKluis.nachtNu(nu(), KluisV.nachtDag);
    if (!w.nu) return null;
    KluisV.nachtDag = w.dag;
    try { localStorage.setItem('veronica-kluis-nacht', w.dag); } catch (e) { /* dan morgen opnieuw */ }
    return kluisHalen({ handmatig: false });
  }
  async function tekenKluis() {
    const l = $('kluisLijst');
    if (!l) return;
    const namen = (await KaartjeL.kastLijst().catch(() => [])).slice().reverse();
    morphKinderen(l, namen.map((n) => { const li = el('li', '', n); li.dataset.sleutel = n; return li; }));
  }

  // ===================================================================
  // 553: DE TRAP, VAN KLEIN NAAR GROOT. trap.js rekent (modelkaartje, begintrede, verdeling, controle, F8-reden); hier de telefoons,
  // de vragen en wat je ziet. Elk stukje gaat naar een telefoon met het model dat hij al geladen heeft: nooit een tweede model laden.
  // De weg naar een telefoon is de bestaande: het wifi (slimVraag), de relay met een gericht kaartje (kernVanBrief), of het gast-brein.
  // ===================================================================
  const TrapV = { bezig: false, stop: false, rijen: [], f8: [], kaartjes: [], uit: null, stand: '', vraag: null };   // vraag: alleen voor de test
  function trapTelefoons() {
    const T = window.Trap;
    const tijd = nu();
    const metingen = SlimV.cache || [];
    const slimModel = (m) => (window.Slimheid ? window.Slimheid.modelNaam(m) : null);
    const tpsUit = (h) => (h && h.gids && h.gids.laatst && h.gids.laatst.tps > 0 ? h.gids.laatst.tps : h && h.motor && h.motor.tps > 0 ? h.motor.tps : null);
    const lijst = [];
    for (const t of zoekTelefoons()) {
      const h = t.brief ? HB.per[t.toestel] : ((S.telefoons.find((x) => x.adres === t.id) || {}).id && HB.per[(S.telefoons.find((x) => x.adres === t.id) || {}).id]) || hartslagVoorAdres(t.id) || null;
      if (h && (h.sparen || h.dagelijks || h.pauze || h.zandbak)) continue;
      const tel = t.brief ? null : S.telefoons.find((x) => x.adres === t.id);
      if (!t.brief && (!tel || staat(tel.adres).vervangen)) continue;
      const model = (tel && modelNaamVan(meet(tel.adres))) || (h && h.motor && h.motor.model) || '';
      const kleur = t.brief ? K.verbinding({ hart: h ? (h.ontvangen || h.t) : 0, relay: !!RelayV.adres, elke: K.verwachtElke(h) }, tijd).kleur : 'groen';
      const kaart = T.kaartje({ id: t.id, naam: t.naam, model, soort: h && h.motor && h.motor.soort, ram: h && h.ram, tps: tpsUit(h), temp: h && h.temp, kleur,
        reden: kleur === 'groen' ? '' : 'geen verse hartslag', slimModel: slimModel(model) }, metingen);
      lijst.push({ kaart, weg: t.brief ? { soort: 'brief', toestel: t.toestel, naam: t.naam } : { soort: 'wifi', t: tel } });
    }
    const g = slimTelefoons().gast;
    if (g) lijst.push({ kaart: T.kaartje({ id: g.adres, naam: g.naam, gast: true, model: g.model, kleur: 'groen', slimModel: slimModel(g.model) }, metingen), weg: { soort: 'wifi', t: g } });
    return lijst;
  }
  async function trapVraag(e, tekst) {
    if (TrapV.vraag) return TrapV.vraag(e.kaart, tekst);
    if (e.weg.soort === 'brief') { const r = await kernVanBrief({ toestel: e.weg.toestel, naam: e.weg.naam }, tekst); return r && r.ok ? r.tekst : ''; }
    return K.zonderDenken(await slimVraag(e.weg.t, [{ role: 'user', content: tekst }], 400));
  }
  // 678 (lokale AI op het rek): DE TRAP PER VRAAG (cascade.js). Veronica levert de telefoons, de rollen en de uitvoerders; de volgorde (geheugen,
  // regels, verdeler, model, F8, Gemini) en de controle zitten in de pure module. Het logboek (antwoordlog.js) bewaart ALLEEN getallen -- nooit
  // een vraag of een antwoord -- in de opslag van deze browser. Gemini is hier uit (geminiToegestaan false) tot de eigenaar het aanzet.
  const CascadeV = { sleutel: 'veronica-antwoordlog', log: null, laatste: null };
  function cascadeLog() {
    if (CascadeV.log) return CascadeV.log;
    try { CascadeV.log = window.Antwoordlog ? window.Antwoordlog.lees(localStorage.getItem(CascadeV.sleutel)) : []; } catch (e) { CascadeV.log = []; }
    return CascadeV.log;
  }
  function cascadeBewaar(records) {
    if (!window.Antwoordlog) return;
    CascadeV.log = window.Antwoordlog.lees(cascadeLog().concat(records || []));
    try { localStorage.setItem(CascadeV.sleutel, JSON.stringify(CascadeV.log)); } catch (e) { /* alleen in het geheugen */ }
  }
  const backendWoord = (b) => { const t = String(b || '').toLowerCase(); return t.indexOf('gpu') >= 0 ? 'gpu' : t.indexOf('cpu') >= 0 ? 'cpu' : 'onbekend'; };
  async function cascadeVraag(tekst, opties) {
    const C = window.Cascade; if (!C || !window.Antwoordlog) return null;
    const o = opties || {};
    const lijst = trapTelefoons();
    // De koppeling met ARTEMIS gaat ALLEEN via een naam die de eigenaar zelf gaf (de hartslag draagt geen toesteltype): dan komen de batterijtemperatuur
    // (ARTEMIS leest die via adb) en "ligt op de cooler" mee. Zonder koppeling: de temperatuur uit de hartslag en NIET gekoeld (voorzichtig).
    const arRijen = window.Rekaanwezig ? window.Rekaanwezig.rijen(RekAanw.lijst, rekNamen(), [], rekKoel()) : [];
    // 678: kaart.id is het ADRES (of "brief:<toestel>"); de rollen (Rekrollen) en de hartslagen (HB.per) hangen aan het TOESTEL-id. Zonder deze vertaling vond de trap
    // nooit een rol en dus nooit een telefoon (gevonden door check_hoofdveld_eind).
    const toestelIdVan = (e) => { const w = e.weg || {}; if (w.soort === 'brief') return w.toestel; const t = w.t || S.telefoons.find((x) => x.adres === e.kaart.id); return (t && t.id) || ((hartslagVoorAdres(e.kaart.id) || {}).id) || e.kaart.id; };
    const rek = lijst.filter((e) => !e.kaart.gast).map((e) => {
      const tid = toestelIdVan(e);
      const h = HB.per[tid] || {};
      const ar = arRijen.find((x) => x.benoemd && String(x.naam).toLowerCase() === String(e.kaart.naam).toLowerCase());
      const temp = ar && ar.temp != null ? ar.temp : (typeof h.temp === 'number' ? h.temp : null);
      return { id: e.kaart.id, naam: e.kaart.naam, klaar: e.kaart.status === 'groen', rol: RekRol.rolVan(tid) || null, temp: temp, gekoeld: !!(ar && ar.gekoeld),
        model: String((h.motor && (h.motor.model || h.motor.modelNaam)) || ''), backend: backendWoord(h.motor && h.motor.backend), gevraagd: h.instel && h.instel.gpu === true ? 'gpu' : 'cpu' };
    });
    const gast = lijst.find((e) => e.kaart.gast);
    const beurt = NoodV.n;   // 678/663: na een noodstop gaat er geen herkansing of volgende trede meer naar een telefoon
    const vraagTel = async (e, q) => (beurt !== NoodV.n ? '' : trapVraag(e, q));
    const vraagAan0 = async (e, q) => { const t0 = Date.now(); const antwoord = await vraagTel(e, q); return { antwoord, ms: Date.now() - t0, tokens: null }; };
    // 678 stap 9 (14 nov): DE TAALCONTROLE. Engels of een verzonnen gevoel = EEN keer opnieuw vragen met een korte regel erbij (fenna.js
    // taalHerkans); het tweede antwoord geldt, ook als het nog niet perfect is (geen lus). Geen inhoud in het logboek.
    const vraagAan = async (e, q) => {
      const m = await vraagAan0(e, q);
      const h = window.Fenna && typeof window.Fenna.taalHerkans === 'function' && typeof q === 'string' ? window.Fenna.taalHerkans(q, m.antwoord) : null;
      if (!h) return m;
      const m2 = await vraagAan0(e, window.Fenna.metHerkans(q));
      logRegel(`Taalcontrole: het antwoord was niet goed (${h.redenen.join(', ')}); een keer opnieuw gevraagd.`);
      return String(m2.antwoord || '').trim() ? Object.assign(m2, { ms: m.ms + m2.ms, taalHerkans: h.redenen }) : m;
    };
    const uitv = {
      regels: async (q) => { const r = window.Stekkerstem && window.Stekkerstem.herken(q); return r ? { antwoord: window.Stekkerstem.bevestigZin(r), actie: { doel: r.doel, actie: r.actie } } : null; },
      model: async (t, q) => { const e = lijst.find((x) => x.kaart.id === t.id); if (!e) return { fout: 'telefoon niet in de lijst' }; const m = await vraagAan(e, q); return Object.assign(m, { backend: t.backend }); },
      f8: async (q) => (gast ? vraagAan(gast, q) : { fout: 'geen F8' }),
      rechter: async (t, q, a) => { const e = lijst.find((x) => x.kaart.id === t.id); if (!e || !window.Keurmeester) return { fout: 'geen rechter' }; return { oordeel: await vraagTel(e, window.Keurmeester.rechterPrompt(q, a)) }; },
      // 678 punt 3: de verdeler is een heel klein model; zijn JSON wordt STRENG gelezen (aanroep.js). Ongeldig na een nieuwe poging = gewone code, nooit blind uitvoeren.
      verdeel: async (q, tel) => { const e = lijst.find((x) => x.kaart.id === tel.id); if (!e || !window.Aanroep) return { fout: 'geen verdeler' };
        const r = await window.Aanroep.verdeel(q, (prompt) => vraagTel(e, prompt)); return r.omhoog ? { fout: r.fout } : r; },
    };
    const ctx = { prive: o.prive === true, volLokaal: volLokaal(), geminiToegestaan: false, haast: o.haast !== false, dubbel: o.dubbel === true, tweedeControle: o.tweedeControle === true, keurmeester: o.keurmeester !== false,
      f8: { beschikbaar: !!gast && gast.kaart.status === 'groen' }, telefoons: rek, log: cascadeLog(), nu: Date.now() };
    const r = await C.route(tekst, ctx, uitv);
    cascadeBewaar(r.records);
    CascadeV.laatste = r;
    if (r.alarm) meld(r.alarm.zin);
    return r;
  }
  function trapKaartjesTeken() {
    const lijst = trapTelefoons();
    TrapV.kaartjes = lijst.map((x) => x.kaart);
    morphKinderen($('trapKaartjes'), TrapV.kaartjes.map((k) => { const li = el('li', k.status === 'groen' ? 'rekentJa' : 'rekentNee', window.Trap.kaartjeZin(k)); li.dataset.sleutel = k.id; return li; }));
    return lijst;
  }
  function tekenTrap() {
    $('trapStand').textContent = TrapV.stand;
    const tabel = $('trapLive');
    const kop = el('tr'); for (const k of ['Stukje', 'Telefoon', 'Model', 'Wat']) kop.appendChild(el('th', '', k));
    const rijen = TrapV.rijen.map((r) => { const tr = el('tr', r.status === 'klaar' ? 'rekentJa' : (r.status === 'niet gelukt' ? 'rekentNee' : '')); for (const v of [String(r.nr) + (r.dubbel ? ' (dubbel)' : ''), r.telefoon || '-', r.trede || '-', r.status + (r.reden ? `: ${r.reden}` : '') + (r.door && r.door.length ? ` (eerst: ${r.door.join('; ')})` : '')]) tr.appendChild(el('td', '', v)); return tr; });
    tabel.replaceChildren(...(rijen.length ? [kop].concat(rijen) : []));
    $('trapF8').replaceChildren(...TrapV.f8.map((x) => el('li', '', `${x.nr === 'samen' ? 'Samenvoegen' : `Stukje ${x.nr}`}: de F8 ingezet omdat ${x.reden}.`)));
    $('trapUit').textContent = TrapV.uit ? `${TrapV.uit.tekst}\n\n(${TrapV.uit.door}${TrapV.uit.gecontroleerd === true ? ', eindcontrole: klopt' : TrapV.uit.gecontroleerd === false ? ', eindcontrole: NIET goedgekeurd -- lees kritisch' : ''})` : '';
    $('trapStop').hidden = !TrapV.bezig;
    $('trapKnop').disabled = TrapV.bezig;
  }
  async function trapDoe(opties) {
    const T = window.Trap;
    if (TrapV.bezig || !T) return null;
    const o = opties || {};
    // 556: het vraagveld geeft het doel mee; de soort bepaalt Fenna zelf (T.raadSoort), "belangrijk" is weg (dubbel gaat vanzelf bij een mislukte controle)
    const doel = String(o.doel != null ? o.doel : $('trapDoel').value).trim();
    const soort = o.soort || (typeof T.raadSoort === 'function' ? T.raadSoort(doel) : $('trapSoort').value);
    const belangrijk = o.belangrijk === true;
    TrapV.soort = soort;
    const zeg = (z) => { TrapV.stand = z; tekenTrap(); return null; };
    if (!S.aan) return zeg('Zet eerst het pantser aan (of tik Avengers assemble): zonder pantser krijgen de telefoons geen werk.');
    const stukken = T.knip(doel);
    if (!stukken.length) return zeg('Schrijf eerst een doel.');
    const tel = trapKaartjesTeken();
    const kaartjes = TrapV.kaartjes;
    if (!kaartjes.some((k) => k.status === 'groen')) return zeg('Geen telefoon doet nu mee (geen wifi, geen verse hartslag, of ze sparen). De reden staat bij elke telefoon.');
    TrapV.bezig = true; TrapV.stop = false; TrapV.rijen = []; TrapV.f8 = []; TrapV.uit = null;
    const entry = (k) => tel.find((x) => x.kaart.id === k.id);
    const rij = {};
    const ketting = new Map();
    // EEN telefoon doet EEN stukje tegelijk: per telefoon een rij (zijn model blijft geladen, er komt geen tweede bij).
    const opTel = (id, fn) => { const p = (ketting.get(id) || Promise.resolve()).then(fn, fn); ketting.set(id, p.catch(() => null)); return p; };
    const f8Log = (nr, reden) => { TrapV.f8.push({ nr, reden: T.F8_REDEN[reden] || reden }); tekenTrap(); };
    try {
      const p = T.plan(stukken, kaartjes, { soort, belangrijk });
      const groen = kaartjes.filter((k) => k.status === 'groen').length;
      zeg(`${stukken.length} ${stukken.length === 1 ? 'stukje' : 'stukjes'} over ${groen} ${groen === 1 ? 'telefoon' : 'telefoons'}. Begint op ${p.begin.trede}: ${p.begin.reden}.`);
      const probeer = async (stuk, k, row) => {
        row.telefoon = k.naam; row.trede = k.trede; row.status = 'bezig'; tekenTrap();
        rij[k.id] = (rij[k.id] || 0) + 1;
        let ant = '';
        try { ant = await opTel(k.id, () => (TrapV.stop ? '' : trapVraag(entry(k), T.opdracht(soort, doel, stuk, stukken.length)))); } finally { rij[k.id] -= 1; }
        const c = T.controle(soort, stuk.tekst, ant);
        row.status = c.ok ? 'klaar' : 'controle niet gehaald'; row.reden = c.ok ? '' : c.reden; tekenTrap();
        return { ok: c.ok, reden: c.reden, antwoord: ant, k };
      };
      const eersteGoede = (pogingen) => new Promise((klaar) => {
        let open = pogingen.length; let laatste = null;
        for (const q of pogingen) q.then((r) => { laatste = r; open -= 1; if (r.ok) klaar(r); else if (!open) klaar(laatste); }, () => { open -= 1; if (!open) klaar(laatste || { ok: false, reden: 'geen antwoord', k: null }); });
      });
      const doeStuk = async (tw) => {
        const stuk = stukken.find((s) => s.nr === tw.nr);
        const row = { nr: stuk.nr, telefoon: '', trede: tw.trede, status: 'wacht', reden: '' };
        TrapV.rijen.push(row);
        if (!tw.telefoon) { row.status = 'niet gelukt'; row.reden = 'geen telefoon vrij'; tekenTrap(); return null; }
        if (tw.f8Reden) f8Log(stuk.nr, tw.f8Reden);
        const pogingen = [probeer(stuk, tw.telefoon, row)];
        if (tw.dubbel) { const row2 = { nr: stuk.nr, dubbel: true, telefoon: '', trede: tw.trede, status: 'wacht', reden: '' }; TrapV.rijen.push(row2); pogingen.push(probeer(stuk, tw.dubbel, row2)); }
        let r = await eersteGoede(pogingen);
        const gedaan = [tw.telefoon.id].concat(tw.dubbel ? [tw.dubbel.id] : []);
        let trede = tw.telefoon.trede;
        const trede0 = (x) => (x && x.k ? x.k.trede : trede);
        while (!r.ok && !TrapV.stop) {
          const volgend = T.volgende(trede);
          const keuze = volgend ? T.kies(volgend, kaartjes, rij, { nietDeze: gedaan, doorgeschoven: true, soort, maxRij: Infinity }) : null;
          if (!keuze) break;
          if (keuze.f8Reden) f8Log(stuk.nr, keuze.f8Reden);
          gedaan.push(keuze.telefoon.id); trede = keuze.telefoon.trede;
          // 556: haalde een stukje de controle niet, dan gaat het vanzelf DUBBEL verder: ook naar een tweede telefoon van dezelfde
          // trede (nooit de F8 dubbel), en het eerste goede antwoord wint.
          const tweede = keuze.f8Reden ? null : T.kies(trede, kaartjes, rij, { nietDeze: gedaan, doorgeschoven: true, soort, maxRij: Infinity });
          const tw2 = tweede && !tweede.f8Reden && tweede.telefoon && tweede.telefoon.trede === trede ? tweede.telefoon : null;
          row.door = (row.door || []).concat(`${r.reden} op ${r.k ? r.k.naam : 'een telefoon'} (${trede0(r)}), door naar ${keuze.telefoon.trede} op ${keuze.telefoon.naam}${tw2 ? ` en tegelijk ${tw2.naam}` : ''}`);
          if (tw2) {
            gedaan.push(tw2.id);
            const row2 = { nr: stuk.nr, dubbel: true, telefoon: '', trede, status: 'wacht', reden: '' }; TrapV.rijen.push(row2);
            r = await eersteGoede([probeer(stuk, keuze.telefoon, row), probeer(stuk, tw2, row2)]);
          } else r = await probeer(stuk, keuze.telefoon, row);
        }
        if (!r.ok) { row.status = 'niet gelukt'; row.reden = TrapV.stop ? 'gestopt' : `${r.reden || 'geen antwoord'}; ook het grootste model haalde de controle niet`; tekenTrap(); return null; }
        return { nr: stuk.nr, antwoord: K.zonderDenken(String(r.antwoord || '')).trim(), door: r.k ? r.k.naam : '' };
      };
      const delen = (await Promise.all(p.toewijzing.map(doeStuk))).filter(Boolean);
      if (TrapV.stop) return zeg('Gestopt. Wat al klaar was staat in de tabel.');
      if (!delen.length) return zeg('Geen enkel stukje haalde de controle. Niets samengevoegd; probeer een kleiner of duidelijker doel.');
      if (stukken.length === 1) { TrapV.uit = { tekst: delen[0].antwoord, door: `door ${delen[0].door}`, gecontroleerd: null }; return zeg('Klaar: een stukje, dus niets samen te voegen.'); }
      const sv = T.samenvoeger(kaartjes);
      if (!sv) { TrapV.uit = { tekst: delen.map((d) => `${d.nr}. ${d.antwoord}`).join('\n'), door: 'niet samengevoegd: geen telefoon vrij', gecontroleerd: null }; return zeg('De delen staan eronder; samenvoegen lukte niet (geen telefoon vrij).'); }
      if (sv.f8Reden) f8Log('samen', sv.f8Reden);
      zeg(`${delen.length} van de ${stukken.length} stukjes klaar. ${sv.telefoon.naam} voegt samen en controleert het eindantwoord.`);
      const eind = String(await opTel(sv.telefoon.id, () => trapVraag(entry(sv.telefoon), T.samenvoegOpdracht(soort, doel, delen))) || '').trim();
      if (TrapV.stop) return zeg('Gestopt. Wat al klaar was staat in de tabel.');
      const c = T.controle(soort, doel, eind);
      let gecontroleerd = null;
      if (c.ok && window.Slimheid) {
        const n = await opTel(sv.telefoon.id, () => trapVraag(entry(sv.telefoon), `Klopt dit eindantwoord met de deelantwoorden, zonder iets te verzinnen? Antwoord alleen JA of NEE.\nDeelantwoorden:\n${delen.map((d) => `${d.nr}. ${d.antwoord}`).join('\n').slice(0, 3000)}\nEindantwoord:\n${eind.slice(0, 1500)}`));
        gecontroleerd = window.Slimheid.leesNakijk(n);
      }
      TrapV.uit = c.ok ? { tekst: eind, door: `samengevoegd door ${sv.telefoon.naam}`, gecontroleerd }
        : { tekst: delen.map((d) => `${d.nr}. ${d.antwoord}`).join('\n'), door: `samenvoegen haalde de controle niet (${c.reden}); dit zijn de losse delen`, gecontroleerd: null };
      try { await fennaLangSchrijf({ op: 'gebeurtenis', dag: new Date(nu()).toISOString().slice(0, 10), tekst: `Samen van klein naar groot: ${stukken.length} stukjes over ${groen} telefoons${TrapV.f8.length ? `, de F8 ${TrapV.f8.length} keer` : ', zonder de F8'}.` }); } catch (e) { /* de wachtrij van 547 */ }
      return zeg(`Klaar: ${delen.length} van de ${stukken.length} stukjes${TrapV.f8.length ? `; de F8 ${TrapV.f8.length} keer ingezet (de reden staat eronder)` : '; de F8 was niet nodig'}.`);
    } finally { TrapV.bezig = false; tekenTrap(); }
  }
  // ---- 550: ALLEEN LOKAAL, de schakelaar (bovenaan en in de privé-hoek) ----
  function tekenAlleenLokaal() {
    const tekst = `Alleen lokaal: ${AlleenL.aan ? 'AAN' : 'uit'}`;
    for (const id of ['alleenLokaalKnop', 'alleenLokaalHoekKnop']) { const b = $(id); if (b) { b.textContent = tekst; b.setAttribute('aria-pressed', String(AlleenL.aan)); } }
    const balk = $('alleenLokaalBalk'); if (balk) balk.hidden = !AlleenL.aan;
    const bk = $('bureauKnop'); if (bk) { bk.disabled = AlleenL.aan; bk.title = AlleenL.aan ? 'Alleen lokaal staat aan: het Claude-bureau blijft dicht.' : 'Mag Claude kleine klussen naar de telefoons sturen?'; }
  }
  function zetAlleenLokaal(aan) {
    AlleenL.aan = !!aan;
    try { if (AlleenL.aan) localStorage.setItem('veronica-alleen-lokaal', '1'); else localStorage.removeItem('veronica-alleen-lokaal'); } catch (e) { /* alleen voor nu */ }
    if (AlleenL.aan && S.bureau) zetBureau(false);
    logRegel(AlleenL.aan ? 'Alleen lokaal aan: niets gaat naar Claude of een ander model buiten huis. Alleen de Gemma\'s op de telefoons.' : 'Alleen lokaal uit. Het Claude-bureau zet je zelf weer aan als je dat wilt.');
    tekenAlleenLokaal();
  }

  // ===================================================================
  // 550: DE SLIMHEIDSMETER. "Meet Veronica nu": de vaste proef van slimheid.js op een telefoon die over het wifi antwoordt, het nakijken door
  // een TWEEDE telefoon, en als het gast-brein mag ook dezelfde proef op het grote model (vergelijking). Elke meting gaat naar het lange
  // geheugen op de geheugen-telefoon (op 'meting': alleen getallen, geen antwoorden). De telefoon die gemeten wordt krijgt intussen geen
  // ander werk. De NOODSTOP stopt de meting.
  // ===================================================================
  const SlimV = { bezig: false, stop: false, cache: [], vraag: null };
  async function slimVraag(t, messages, maxTokens) {
    if (SlimV.vraag) return SlimV.vraag(t, messages, maxTokens);   // alleen voor de test
    const ctrl = new AbortController();
    const klok = setTimeout(() => ctrl.abort(), 120000);
    const los = noodKoppel(ctrl);
    try {
      const model = t.gast ? undefined : modelNaamVan(meet(t.adres));
      const r = await fetch(`${t.adres}/v1/chat/completions`, Object.assign({
        method: 'POST', signal: ctrl.signal, headers: Object.assign({ 'Content-Type': 'application/json' }, kop(t)),
        body: JSON.stringify({ model: model || undefined, stream: false, max_tokens: maxTokens, temperature: 0, messages }),
      }, K.lnaOpties(t.adres)));
      if (!r.ok) return '';
      const d = await r.json();
      return String(d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content || '');
    } catch (e) { return ''; } finally { clearTimeout(klok); los(); }
  }
  function slimTelefoons() {
    const eigen = S.telefoons.filter((t) => staat(t.adres).bereikbaar === true && !staat(t.adres).vervangen);
    let gast = null;
    for (const h of (f8EigenAan() ? Object.values(HB.per) : [])) {   // 678/137: zonder de schakelaar van de eigenaar geen gast-brein
      if (!h || !h.gast || h.gast.mag !== true || nu() - (h.ontvangen || h.t) > 15 * 60 * 1000) continue;
      const host = String((h.adressen || [])[0] || '').replace(/^https?:\/\//, '').split(':')[0];
      if (host) gast = { naam: `${h.naam || 'Gast-brein'} (gast-brein)`, adres: `http://${host}:8000`, gast: true, versie: h.versie || '', model: (h.motor && h.motor.model) || 'E4B' };
    }
    return { eigen, gast };
  }
  async function slimMeetEen(t, nakijker, voortgang) {
    const Sl = window.Slimheid;
    const uitslagen = [];
    for (const v of Sl.VRAGEN) {
      if (SlimV.stop) return null;
      voortgang(`${t.naam}: vraag ${uitslagen.length + 1} van ${Sl.VRAGEN.length} (${(Sl.GROEPEN.find((g) => g.id === v.groep) || {}).titel || v.groep})`);
      const msg = Sl.berichten(v, window.Fenna);
      const antwoord = await slimVraag(t, msg, 220);
      const auto = Sl.beoordeelAuto(v, antwoord, msg.map((m) => m.content).join('\n'));
      let nakijk = null;
      if (v.nakijk && nakijker && antwoord.trim() && !SlimV.stop) nakijk = Sl.leesNakijk(await slimVraag(nakijker, [{ role: 'user', content: Sl.nakijkVraag(v, antwoord) }], 8));
      uitslagen.push({ id: v.id, auto, nakijk });
    }
    if (SlimV.stop) return null;   // gestopt tijdens de laatste vraag: een half antwoord is geen meting
    const st = (meet(t.adres) || {}).status || {};
    const h = (t.id && HB.per[t.id]) || hartslagVoorAdres(t.adres) || {};
    const versie = t.versie || (st.versie && st.versie.waarde) || h.versie || '';
    const model = t.gast ? t.model : (modelNaamVan(meet(t.adres)) || (h.motor && h.motor.model) || '');
    return Sl.meting({ dag: new Date(nu()).toISOString().slice(0, 10), t: nu(), telefoon: t.naam, model, versie, nakijker: nakijker ? nakijker.naam : '', score: Sl.score(uitslagen) });
  }
  async function meetFennaNu(opties) {
    if (SlimV.bezig || !window.Slimheid) return [];
    // 678 (24 nov, eigenaar): de F8 (gast-brein) alleen als de eigenaar ZELF meet (de knop); de nachtelijke meting gaat vanzelf en dus zonder F8.
    const sl = slimTelefoons(); const eigen = sl.eigen; const gast = opties && opties.metF8 === true ? sl.gast : null;
    const stand = $('slimStand');
    if (!eigen.length && !gast) { stand.textContent = 'Geen telefoon met een model die over het wifi antwoordt. Meten gaat alleen rechtstreeks (niet via de brievenbus).'; return []; }
    SlimV.bezig = true; SlimV.stop = false;
    $('meetFennaKnop').disabled = true; $('meetFennaStop').hidden = false;
    const klaar = [];
    const doelen = (eigen.length ? [eigen[0]] : []).concat(gast ? [gast] : []);
    try {
      for (const t of doelen) {
        const nakijker = eigen.find((x) => x !== t && x.adres !== t.adres) || (t.gast ? eigen[0] : gast) || null;
        const s = t.gast ? null : staat(t.adres);
        if (s) s.bezig = true;
        let m;
        try { m = await slimMeetEen(t, nakijker, (z) => { stand.textContent = z; }); } finally { if (s) s.bezig = false; }
        if (!m) { stand.textContent = 'Meting gestopt. Er is niets bewaard.'; break; }
        klaar.push(m);
        SlimV.cache = SlimV.cache.concat([m]).slice(-200);
        try { await fennaLangSchrijf(m); } catch (e) { /* de wachtrij van 547 */ }
        logRegel(`Slimheid van Veronica op ${m.telefoon} (${m.model}): ${m.totaal === null ? 'niets beoordeeld' : `${m.totaal} van de 100`}${m.nietNagekeken ? `, ${m.nietNagekeken} niet nagekeken (geen tweede telefoon)` : ''}.`);
      }
      if (klaar.length) stand.textContent = klaar.map((m) => `${m.telefoon} (${m.model}): ${m.totaal === null ? '-' : m.totaal}`).join(' · ');
    } finally {
      SlimV.bezig = false;
      $('meetFennaKnop').disabled = false; $('meetFennaStop').hidden = true;
      tekenSlim();
    }
    return klaar;
  }
  function slimMetingen() {
    const g = LangV.geheugen && Array.isArray(LangV.geheugen.metingen) ? LangV.geheugen.metingen : [];
    const alle = g.concat(SlimV.cache.filter((m) => !g.some((x) => x.t === m.t && x.telefoon === m.telefoon)));
    return alle.filter((m) => m && m.t).sort((a, b) => a.t - b.t);
  }
  function tekenSlim() {
    const Sl = window.Slimheid;
    const tabel = $('slimTabel'); const graf = $('slimGrafiek');
    if (!Sl || !tabel || !graf) return;
    const ms = slimMetingen();
    tabel.replaceChildren();
    if (!ms.length) { graf.replaceChildren(el('p', 'tBron', 'Nog geen meting. Tik op "Meet Veronica nu".')); return; }
    const kop = el('tr');
    for (const k of ['Datum', 'Telefoon', 'Model', 'JARVIS'].concat(Sl.GROEPEN.map((g) => g.titel), ['Totaal', 'Niet nagekeken'])) kop.appendChild(el('th', '', k));
    tabel.appendChild(kop);
    for (const m of ms.slice().reverse().slice(0, 30)) {
      const r = el('tr');
      const pr = (v) => { const p = Sl.procent(v); return p === null ? '-' : `${p}%`; };
      for (const c of [m.dag, m.telefoon, m.model, m.versie || '-'].concat(Sl.GROEPEN.map((g) => pr(m.groepen && m.groepen[g.id])), [m.totaal === null ? '-' : String(m.totaal), String(m.nietNagekeken || 0)])) r.appendChild(el('td', '', c));
      tabel.appendChild(r);
    }
    // 678 stap 11: zakte het totaal bij de laatste modelwissel van een telefoon meer dan 10 punten (buiten de ruis), dan is die wissel
    // teruggedraaid -- hier zichtbaar. beoordeelWissel is de regel; dit toont alleen de laatste wissel per telefoon die erop afviel.
    const wisselWaarschuwingen = [];
    const perTel = new Map();
    for (const m of ms) if (typeof m.totaal === 'number') { const a = perTel.get(m.telefoon) || []; a.push(m); perTel.set(m.telefoon, a); }
    for (const [tel, reeks] of perTel) {
      const j = reeks.length - 1;
      if (j >= 1 && reeks[j].model && reeks[j - 1].model && reeks[j].model !== reeks[j - 1].model) {
        const w = Sl.beoordeelWissel(reeks[j - 1], reeks[j]);
        if (w.mag === false) wisselWaarschuwingen.push(el('p', 'tBron', `${tel}: modelwissel teruggedraaid — ${w.reden}.`));
      }
    }
    // De lijn over de tijd: per telefoon en model een reeks van het totaal (0-100). Alleen wat gemeten is.
    const reeksen = new Map();
    for (const m of ms) if (typeof m.totaal === 'number') { const k = `${m.telefoon} · ${m.model}`; if (!reeksen.has(k)) reeksen.set(k, []); reeksen.get(k).push(m); }
    const B = 360; const H = 140; const t0 = ms[0].t; const t1 = Math.max(ms[ms.length - 1].t, t0 + 1);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${B} ${H + 20}`); svg.setAttribute('width', String(B)); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `Totaal per meting, ${reeksen.size} ${reeksen.size === 1 ? 'reeks' : 'reeksen'}`);
    const lijn = (x1, y1, x2, y2, s) => { const l = document.createElementNS(ns, 'line'); for (const [a, b] of [['x1', x1], ['y1', y1], ['x2', x2], ['y2', y2]]) l.setAttribute(a, String(b)); l.setAttribute('stroke', 'currentColor'); l.setAttribute('stroke-opacity', s); svg.appendChild(l); };
    lijn(30, H, B - 10, H, '0.5'); lijn(30, 10, 30, H, '0.5');
    const strepen = ['', '6 4', '2 3', '10 3 2 3'];
    let i = 0;
    for (const [naam, l] of reeksen) {
      const pts = l.map((m) => `${30 + ((m.t - t0) / (t1 - t0)) * (B - 50)},${H - (m.totaal / 100) * (H - 10)}`).join(' ');
      const p = document.createElementNS(ns, 'polyline');
      p.setAttribute('points', l.length === 1 ? `${pts} ${pts}` : pts); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '2');
      if (strepen[i % strepen.length]) p.setAttribute('stroke-dasharray', strepen[i % strepen.length]);
      const titel = document.createElementNS(ns, 'title'); titel.textContent = `${naam}: ${l.map((m) => m.totaal).join(', ')}`; p.appendChild(titel);
      svg.appendChild(p);
      const tx = document.createElementNS(ns, 'text'); tx.setAttribute('x', '34'); tx.setAttribute('y', String(H + 16)); tx.setAttribute('font-size', '11'); tx.setAttribute('fill', 'currentColor');
      tx.setAttribute('dx', String(i * 170)); tx.textContent = `${strepen[i % strepen.length] ? '- -' : '──'} ${naam}`; svg.appendChild(tx);
      i += 1;
    }
    graf.replaceChildren(svg, ...wisselWaarschuwingen);
  }
  // ===================================================================
  // 549: AVENGERS ASSEMBLE. EEN knop: eerst zien wie meedoet en wie niet (met de reden), dan een tik, dan roepen met de BESTAANDE
  // "Roep de rij op" (roepOp) en de eigen motor aan waar dat de stap is (roepNaarId, motor-aan). Daarna een modus uit de lijst van
  // avengers.js; elke modus gebruikt bestaande knoppen (Pantser aan, het zoekblok, Samenwerken). Een nieuwe modus = een regel in
  // avengers.js EN een handler hier in AvV.handlers. Telefoons die later aanwezig worden doen vanzelf mee (avTik), nieuwe telefoons
  // pas na "Laat toe". De NOODSTOP zet alles stil, ook dit.
  // ===================================================================
  const AvV = { actief: false, modus: null, ids: [], laatste: null, bezig: false, handlers: {}, roep: (id, r) => roepNaarId(id, r) };   // roep: de bestaande weg (wifi, postbus, relay, brievenbus)
  function avStatusPlat(st, tijd) {
    const v = (x) => (x && typeof x.t === 'number' && tijd - x.t <= K.MAX_LEEFTIJD_MS ? x.waarde : null);
    return { versie: v(st.versie), dagelijks: v(st.dagelijks), voorkeur: v(st.voorkeur), motor: v(st.motor), sparen: v(st.gespaard), zandbak: v(st.zandbak) };
  }
  function avLeden() {
    const tijd = nu();
    const leden = [];
    const ids = new Set();
    for (const t of S.telefoons) {
      const st = meet(t.adres).status || {};
      const to = st.toestel && st.toestel.waarde;
      const id = t.id || (to && to.id) || null;
      const h = (id && HB.per[id]) || hartslagVoorAdres(t.adres) || null;
      const lidId = id || (h && h.id) || t.adres;
      if (ids.has(lidId)) continue;
      ids.add(lidId); if (h && h.id) ids.add(h.id);
      leden.push({ id: lidId, naam: t.naam || (h && h.naam), hart: h, wifi: jarvisVers(st, tijd), status: avStatusPlat(st, tijd) });
    }
    for (const h of Object.values(HB.per)) if (h && h.id && !ids.has(h.id)) { ids.add(h.id); leden.push({ id: h.id, naam: h.naam, hart: h, wifi: false }); }
    return leden;
  }
  function avVoorschouw() {
    const G = window.GastBrein;
    return window.Avengers.voorschouw(avLeden(), S.nieuwKoppel || [], nu(), G ? G.ZINNEN : {});
  }
  function tekenAvengers() {
    const v = AvV.laatste;
    if (!v || !window.Avengers) return;
    $('avZin').textContent = AvV.actief ? `Bij elkaar. ${window.Avengers.samenvatting(v)}` : window.Avengers.samenvatting(v);
    morphKinderen($('avLijst'), v.lijst.map((x) => { const li = el('li', x.mee ? 'avMee' : 'avNiet', `${x.naam}: ${x.reden}`); li.dataset.sleutel = x.id || x.naam; return li; }));
    morphKinderen($('avNieuw'), v.nieuw.map((x) => { const li = el('li', 'avNiet', `${x.naam}: ${x.reden}`); li.dataset.sleutel = `n-${x.id}`; return li; }));
    $('avBevestig').hidden = AvV.actief;
    $('avModi').hidden = !AvV.actief;
    if (AvV.actief) {
      morphKinderen($('avModiLijst'), window.Avengers.MODI.map((m) => {
        const n = window.Avengers.inModus(m.id, v.lijst).length;
        const b = el('button', AvV.modus === m.id ? '' : 'tweede', `${m.titel} (${n} ${n === 1 ? 'telefoon' : 'telefoons'})`);
        b.appendChild(el('span', 'avUitleg', `${m.uitleg}${m.effect === 'voorstel' ? ' Alles is een voorstel tot jij keurt.' : ''}`));
        b.dataset.avModus = m.id; b.dataset.sleutel = m.id;
        b.setAttribute('aria-pressed', String(AvV.modus === m.id));
        return b;
      }));
    }
  }
  async function avOpen() {
    if (!window.Avengers) return;
    $('avengersPaneel').hidden = false;
    $('avZin').textContent = 'Even kijken wie er is...';
    try { await kaartenUitHarten(); } catch (e) { /* de lijst van nu */ }
    AvV.laatste = avVoorschouw();
    tekenAvengers();
    // 636: ASSEMBLE IS DE GEWONE STAND. Geen aparte "Ja, roep ze bij elkaar"-tik meer: het paneel roept de rij meteen bij elkaar
    // (pantser staat standaard aan, dus dit bevestigt alleen). De eigenaar wil alle telefoons altijd actief en helpen.
    if (!AvV.actief) await avAssemble().catch(() => {});
  }
  async function avAssemble() {
    if (AvV.bezig || !window.Avengers) return null;
    AvV.bezig = true;
    try {
      $('avStand').textContent = 'De rij wordt opgeroepen...';
      await roepOp(true).catch(() => null);   // de bestaande knop "Roep de rij op"
      const v = avVoorschouw();
      let aan = 0;
      for (const x of v.lijst) if (x.mee && x.id && x.stappen.includes('motor-aan') && await AvV.roep(x.id, { soort: 'motor-aan', van: 'veronica' })) aan += 1;
      AvV.laatste = v;
      AvV.actief = true;
      AvV.ids = v.lijst.filter((x) => x.mee).map((x) => x.id);
      const zin = `Avengers assemble: ${window.Avengers.samenvatting(v)}${aan ? ` Eigen motor aangezet op ${aan}.` : ''} Kies wat ze gaan doen.`;
      logRegel(zin);
      $('avStand').textContent = zin;
      tekenAvengers();
      return v;
    } finally { AvV.bezig = false; }
  }
  AvV.handlers.rekenkracht = () => {
    if (!S.aan) zetPantser(true);   // de bestaande knop "Pantser aan"
    return 'Pantser staat aan: de wachtrij loopt over de telefoons die meedoen. Zware klussen gaan eerst naar het gast-brein als dat mag.';
  };
  AvV.handlers.zoekmachines = () => {
    toonScherm('wachtrij');
    const z = $('zoekBlok'); if (z && z.scrollIntoView) z.scrollIntoView({ block: 'start' });
    return 'Typ je vraag in het zoekblok: "Verdeel en zoek" geeft elke telefoon zijn eigen deel. Veronica haalt zelf niets van internet, en de uitslag blijft in deze browser. '
      + 'De schermenwand (alle telefoons naast elkaar) draait draadloos via ARTEMIS: open hem op de console (penguin.linux.test:8765). Kijken mag altijd; tikken pas na een aparte aan-knop.';
  };
  AvV.handlers.trap = () => {   // 553
    if (!S.aan) zetPantser(true);
    toonScherm('live');
    const b = $('trapBlok'); if (b && b.scrollIntoView) b.scrollIntoView({ block: 'start' });
    try { trapKaartjesTeken(); } catch (e) { /* de volgende keer */ }
    return 'Schrijf je doel bij "Samen van klein naar groot". Alle telefoons doen tegelijk een stukje; de F8 alleen als het niet anders kan.';
  };
  AvV.handlers.opdrachten = () => {
    toonScherm('live');
    const b = $('samenBlok'); if (b) { b.hidden = false; try { tekenSamenwerken(); } catch (e) { /* de volgende keer */ } if (b.scrollIntoView) b.scrollIntoView({ block: 'start' }); }
    return 'De voorstellen van de AI-kern staan bij Samenwerken. Jij keurt; goedkeuren voert niets uit in de echte wereld.';
  };
  async function avKies(id) {
    const m = window.Avengers && window.Avengers.modus(id);
    const h = AvV.handlers[id];
    if (!m || !h || !AvV.actief) return null;
    AvV.modus = id;
    const zin = h();
    $('avStand').textContent = `${m.titel}: ${zin}`;
    logRegel(`Avengers: modus ${m.titel}.`);
    tekenAvengers();
    // Het lange geheugen van Fenna groeit mee: EEN regel (wat en wie, geen inhoud), versleuteld naar de geheugen-telefoon.
    try { await fennaLangSchrijf(window.Avengers.gebeurtenis(new Date(nu()).toISOString().slice(0, 10), id, AvV.laatste ? AvV.laatste.lijst : [])); } catch (e) { /* de wachtrij van 547 */ }
    return zin;
  }
  // Wie NA de knop aanwezig wordt en mee kan, doet vanzelf mee (zelfde regels; de motor gaat aan als dat de stap is).
  async function avTik() {
    if (!AvV.actief || AvV.bezig || !window.Avengers) return [];
    const v = avVoorschouw();
    const laat = window.Avengers.laatkomers(AvV.ids, v.lijst);
    for (const x of laat) {
      AvV.ids.push(x.id);
      if (x.stappen.includes('motor-aan')) await AvV.roep(x.id, { soort: 'motor-aan', van: 'veronica' });
      logRegel(`Avengers: ${x.naam} sloot aan (${x.reden})`);
    }
    AvV.laatste = v;
    if (!$('avengersPaneel').hidden) tekenAvengers();
    return laat;
  }
  function avStop() { AvV.actief = false; AvV.modus = null; if (AvV.laatste) tekenAvengers(); }
  // ===================================================================
  // 556: HET HOOFDSCHERM VAN ZES DINGEN. Een statusregel, de tegels, een vraagveld met microfoon, Start/Stop, de NOODSTOP en Meer.
  // De knoppenregel: een knop bestaat alleen als een mens iets moet beslissen dat de machine niet zelf kan. De rest gaat vanzelf of
  // staat achter Meer; er is niets weggegooid (de oude knoppen staan op het scherm Meer).
  // ===================================================================
  const HoofdV = { meldH: null, wakkerVanzelf: false, vraagId: null, gesproken: false, sinds: 0, voorlees: '' };
  // Meldingen: EEN regel bovenin die na acht seconden vanzelf weggaat. Nooit een pop-up.
  function meld(zin) {
    const m = $('meldRegel');
    if (!m || !zin) return;
    m.textContent = String(zin).replace(/\s+/g, ' ').slice(0, 220);
    m.hidden = false;
    clearTimeout(HoofdV.meldH);
    HoofdV.meldH = setTimeout(() => { m.hidden = true; }, 8000);
  }
  // De statusregel: wat Veronica zelf zegt, anders wat het pantser zegt, in een zin.
  function statusZin() {
    // 678: zonder gekoppelde telefoons, maar met een brein dat antwoordt, is DAT wat telt (het pantser van 0 telefoons zegt niets)
    let br = null; try { br = BreinV.antwoordt ? BreinV : null; } catch (e) { br = null; }
    if (!S.telefoons.length && br) return `Het brein antwoordt${br.telefoon ? ` (${br.telefoon})` : ''}: typ je vraag in het vraagveld.`;
    const z = (($('pantserZin') && $('pantserZin').textContent) || '').trim() || (($('veronicaZegt') && $('veronicaZegt').textContent) || '').trim();   // het pantser eerst; meldingen staan in de meldregel
    if (z) return z;
    return S.telefoons.length ? 'Alles rustig.' : 'Nog geen telefoons. Tik op Meer en dan op Koppelen.';
  }
  // 563: Veronica als levende vorm. De stand (rustig/bezig/probleem) uit de bestaande toestand; de zin eronder is dezelfde statusZin.
  function vormStand() {
    try {
      // G2: dezelfde regel als het lichtje van JARVIS (de voordeur in de kern); Veronica kent hier alleen bezig en probleem.
      const bezig = !!((window.AvV && AvV.actief) || (window.TrapV && TrapV.bezig) || S.taken.some((t) => t.status === 'bezig'));
      const sn = bezig ? null : statusNu();
      return Voordeur.stand({ bezig, probleem: !!(sn && !sn.rustig) });
    } catch (e) { /* onbekend = rust */ }
    return 'rust';
  }
  function tekenVorm() {
    const v = $('veronicaVorm'); if (!v) return;
    const stand = vormStand();
    if (v.dataset.stand !== stand) v.dataset.stand = stand;
    // 678/361: de begroeting blijft de zin onder de vorm tot ze is uitgesproken (plus acht seconden); daarna weer de stand.
    try { if (GroetV.bezig || (GroetV.zinTot && Date.now() < GroetV.zinTot)) return; } catch (e) { /* nog niet klaar */ }
    const z = $('veronicaZegt').textContent || statusZin();
    if ($('veronicaZin').textContent !== z) $('veronicaZin').textContent = z;
  }
  function tekenStatusRegel() {
    tekenVorm();
    const r = $('statusRegel'); if (r && r.textContent !== statusZin()) r.textContent = statusZin();
    const k = $('startStopKnop');
    if (k) { const aan = !!(AvV.actief || TrapV.bezig); const t = aan ? 'Stop' : 'Start'; if (k.textContent !== t) k.textContent = t; k.setAttribute('aria-pressed', String(aan)); }
    wakkerVanzelf();
  }
  // Start = Avengers assemble (eerst zie je wie meedoet); Stop = alles wat loopt netjes stoppen (geen noodstop).
  function startStop() {
    if (AvV.actief || TrapV.bezig) { TrapV.stop = true; avStop(); meld('Gestopt. De telefoons maken af wat ze aan het doen waren en nemen geen nieuw werk.'); tekenStatusRegel(); return 'stop'; }
    avOpen().catch(() => {}); return 'start';
  }
  // Het scherm blijft vanzelf aan zolang er een klus loopt (en mag daarna weer slapen, tenzij je het zelf vroeg).
  // 678 (20 nov, de computer van het rek viel twee keer in slaap en het hele rek stond stil): draait ARTEMIS op DEZE computer, dan hangt het rek
  // eraan -- dan houdt Veronica het scherm aan zolang ze open en zichtbaar is (tenzij de eigenaar dat met de knop uitzette). Na een slaap of
  // een verborgen tabblad laat Chrome het slot los; zodra Veronica weer zichtbaar is vraagt ze het opnieuw (dat gebeurde eerst niet).
  const wakkerVoorRek = () => { try { return artemisGebruikt() && localStorage.getItem('veronica-wakker-rek') !== 'uit'; } catch (e) { return false; } };
  function wakkerVanzelf() {
    const rek = wakkerVoorRek();
    const bezig = !!(rek || TrapV.bezig || AvV.actief || OnderzoekV.bezig || StapelV.bezig || S.taken.some((t) => t.status === 'bezig'));
    if (rek !== HoofdV.wakkerRek) { HoofdV.wakkerRek = rek; const z = $('wakkerZin'); if (z && rek) z.textContent = 'Het scherm blijft vanzelf aan zolang Veronica open en zichtbaar is: het rek draait via deze computer en staat stil als hij slaapt. Met de klep dicht, of met Veronica niet vooraan, slaapt de computer toch -- zet dan in de instellingen van de computer slapen uit aan de lader.'; }
    if (bezig && !S.wakeLock && !HoofdV.wakkerVanzelf && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      HoofdV.wakkerVanzelf = true;
      navigator.wakeLock.request('screen').then((w) => { S.wakeLock = w; w.addEventListener('release', () => { S.wakeLock = null; HoofdV.wakkerVanzelf = false; tekenWakker(); }); tekenWakker(); }).catch(() => { HoofdV.wakkerVanzelf = false; });
    } else if (!bezig && HoofdV.wakkerVanzelf && !S.wilWakker && S.wakeLock) {
      HoofdV.wakkerVanzelf = false;
      S.wakeLock.release().catch(() => {});
    }
  }
  // De driestandenkeuze (achter Meer): Normaal / Alleen lokaal / Vol lokaal, in plaats van twee losse schakelaars op twee plekken.
  function lokaalStand() { return volLokaal() ? 'vol' : AlleenL.aan ? 'alleen' : 'normaal'; }
  const LOKAAL_ZIN = {
    normaal: 'Normaal: de telefoons rekenen, en het Claude-bureau, de brievenbus en zoeken op internet mogen.',
    alleen: 'Alleen lokaal: niets naar Claude of een ander model buiten huis. Zoeken en de brievenbus mogen nog.',
    vol: 'Vol lokaal: niets gaat naar buiten. Alleen je eigen telefoons.',
  };
  function tekenLokaalKeus() {
    const st = lokaalStand();
    for (const b of document.querySelectorAll('#lokaalKeus [data-lokaal]')) b.setAttribute('aria-checked', String(b.dataset.lokaal === st));
    if ($('lokaalZin')) $('lokaalZin').textContent = LOKAAL_ZIN[st];
  }
  function zetLokaalStand(st) {
    if (!LOKAAL_ZIN[st]) return false;
    if (st === lokaalStand()) meld(`Dit staat al zo: ${LOKAAL_ZIN[st]}`);   // 678 (20 nov): een klik op de stand die al aan staat deed niets zichtbaars
    if (st !== lokaalStand()) {
      if (st === 'vol') { if (!VolL.aan) zetVolLokaal(true); if (!AlleenL.aan) zetAlleenLokaal(true); }
      else if (st === 'alleen') { if (VolL.aan) zetVolLokaal(false); if (!AlleenL.aan) zetAlleenLokaal(true); }
      else { if (VolL.aan) zetVolLokaal(false); if (AlleenL.aan) zetAlleenLokaal(false); }
    }
    tekenLokaalKeus();
    return true;
  }
  // HET VRAAGVELD. Een opdracht die Veronica kent (status, noodstop, wandstand, ...) doet ze meteen. Al het andere gaat naar Fenna: met het
  // pantser aan en een groene telefoon knipt ze het in stukjes over de telefoons (de trap van 553, zij kiest de soort klus zelf en stuurt
  // dubbel als de controle faalt); anders wordt het een gewone klus in de wachtrij.
  // 678/329: een gewone som (12 keer 7) antwoordt de code meteen en exact; hardop en in beeld. Geen som = false.
  const ACK_MS = Number(window.__veronicaAckMs) || 800, ACK_LANG_MS = Number(window.__veronicaAckLangMs) || 12000;   // de haken zijn alleen voor de test
  function snelDoe(t) {
    const z = K.snelAntwoord(t);
    if (!z) return false;
    HoofdV.vraagId = null; HoofdV.trap = { zin: `Antwoord (meteen, van mij zelf): ${z}`, soort: 'klaar', tekst: z }; HoofdV.voorlees = z; vraagStatusTik();
    spreek(z, 'antwoord');
    return true;
  }
  function rekenhulpDoe(t) {
    const r = window.Rekenhulp ? window.Rekenhulp.reken(t) : null;
    if (!r) return false;
    HoofdV.vraagId = null; HoofdV.trap = { zin: `Antwoord (uitgerekend door de code): ${r.zin}`, soort: 'klaar', tekst: r.zin }; HoofdV.voorlees = r.zin; vraagStatusTik();
    spreek(r.zin, 'antwoord');
    return true;
  }
  // 653 (HOOGSTE PRIO, veldwerk Cowork): een VRAAG in het hoofdveld gaat ALTIJD naar het gewone antwoordpad. Vroeger werd elke
  // vraag naar de trap ("klein-naar-groot") gestuurd zodra het pantser aan stond én een trap-kaartje groen was -- maar de trap
  // toont niets in het hoofdveld, dus "Hoeveel is 12 keer 7?" gaf geen antwoord en niets in beeld. De trap blijft bestaan, maar
  // alleen via zijn EIGEN veld (#trapDoel) en knop (#trapKnop); het hoofdveld antwoordt gewoon (één telefoon) met zichtbare stand.
  // 678 (12 nov, op verzoek van de eigenaar: de kortste weg naar een werkende lokale AI): een vraag gaat EERST door de trap (geheugen met bron, regels als voorstel,
  // verdeler, de rektelefoons per rol, de keurmeester) en het antwoord verschijnt ZICHTBAAR in dit veld (dat was de reden van 653: de trap toonde niets). Geeft de
  // trap geen antwoord (geen telefoon vrij, of niets dat de controle haalt), dan valt hij terug op het gewone antwoordpad hieronder -- er gaat dus nooit een vraag verloren.
  async function vraagDoe(tekst, opties) {
    const t = String(tekst || '').trim();
    if (!t) { meld('Typ of zeg eerst wat je wilt.'); return 'leeg'; }
    if (window.StopAlles.isStopAlles(t)) return verwerkSpraak(t, 'vraagveld');   // 678/648d
    if (window.Stemlaag && (Stemlaag.vast(t) || {}).id === 'hoek-open') return stemlaagDoe(t, 'vraagveld');   // 678/698: getypt opent de hoek ook meteen, zonder model
    if (rekenhulpDoe(t)) return 'rekenhulp';   // 678/329: een som rekent de code meteen uit, zonder telefoon
    if (snelDoe(t)) return 'snel';   // 678/403: een groet of "hoor je me?" beantwoordt ze zelf, meteen
    // 678 (15 nov): een vraag over het rek ("wat is er mis met het rek?", "waarom valt de S10 weg?") gaat naar de REKDOKTER (rekdokter.js).
    if (window.Rekdokter && window.Rekdokter.isRekVraag(t, rekDokNamen())) return rekDokterDoe(t);
    // 678/708: een korte, duidelijke stekkerzin die de opdrachtentabel niet ving ("doe de koeling uit"): eerst vragen, na ja echt schakelen
    const sk = window.Stekkerstem && t.split(/\s+/).length <= 8 && window.Stekkerstem.herken(t);
    if (sk && sk.zeker && K.begrijp(t).soort === 'vraag') return stekkerVoorstel(sk, t, !!(opties && opties.gesproken));
    // de vaste soorten (noodstop, status, ja/nee, ...) gaan voor de nieuwe opdrachten van 678/327
    const b = begrijpZin(t);
    if (b && b.soort && b.soort !== 'taak' && !['leeg', 'ja', 'nee'].includes(b.soort) && b.soort !== 'vraag') return verwerkSpraak(t, 'vraagveld');
    if (window.Spraakopdrachten && !(window.Stemlaag && Stemlaag.ontkend(t))) { const o = window.Spraakopdrachten.herken(t); if (o && o.id !== 'stil') return voerOpdrachtUit(o); }   // 678/327
    const nr = StopV.n;   // 678/708: wat bij een stop nog onderweg was, gaat daarna nergens meer heen
    if (!(opties && opties.zonderTrap)) {
      // 678/403: METEEN LATEN WETEN dat ze ermee bezig is (de eigenaar zag 25 s alleen een stilstaande regel): na 0,8 s hardop
      // "Ik kijk even.", en na 12 s nog eens dat ze er nog mee bezig is. Komt het antwoord eerder, dan zegt ze niets van dit alles.
      const bezigNu = () => !!(HoofdV.trap && HoofdV.trap.soort === 'bezig');
      const ackT = setTimeout(() => { if (bezigNu()) { HoofdV.ack = nu(); spreek('Ik kijk even.', 'luister'); } }, ACK_MS);
      const langT = setTimeout(() => { if (bezigNu()) spreek('Het duurt even, ik ben er nog mee bezig.', 'luister'); }, ACK_LANG_MS);
      let c = null; try { c = await hoofdTrap(t); } finally { clearTimeout(ackT); clearTimeout(langT); }
      if (nr !== StopV.n) { HoofdV.trap = null; vraagStatusTik(); return 'gestopt'; }
      if (c) return c;
    }
    HoofdV.trap = null;
    const gemaakt = await voegTakenToe(t);
    // 643: volg deze getypte vraag als een gesproken vraag -- Veronica spreekt straks het antwoord uit, laat het zien, en
    // zegt onderweg ZICHTBAAR wat er gebeurt (bezig op welke telefoon, of een eerlijke reden als geen telefoon hem oppakt).
    const eerste = (gemaakt && gemaakt[0]) || null;
    if (eerste) { HoofdV.vraagId = eerste.id; HoofdV.gesproken = false; HoofdV.sinds = nu(); }
    vraagStatusTik();
    return 'wachtrij';
  }
  // ===================================================================
  // 678 (15 nov, eigenaar: "de lokale AI moet de problemen managen"): DE REKDOKTER. De diagnose is gewone code (rekdokter.js) uit wat
  // Veronica al weet: de hartslag van elke telefoon, de verbinding, de redenen van kern.wegRedenen, de vinger van de rij-code, de versie en
  // de stops van Android. De lokale AI (een rektelefoon) schrijft de uitleg en kiest per probleem hoogstens een actie uit de vaste lijst; de
  // code leest dat streng, anders geldt het antwoord van de code. Er gebeurt NIETS tot een mens op "Doe het" tikt, en elke actie is een knop
  // die Veronica al had (roepNaarId, maakWerkerViaHart, bijwerkNuVoor, roepOp). De haak RekDokV.model is voor de test.
  const RekDokV = { laatste: null, bezig: false, vinger: '', vingerVan: '', gemeld: {}, model: null, MODEL_MS: 45000, ARTEMIS_RONDES: 80, ARTEMIS_WACHT_MS: 3000 };
  const rekDokNamen = () => [...new Set(Object.values(HB.per || {}).map((h) => h && h.naam).concat(S.telefoons.map((x) => x.naam)).filter((n) => typeof n === 'string' && n.trim().length >= 2))];
  async function rekDokFeiten() {
    const tijd = nu();
    if (window.Hartslag && typeof window.Hartslag.codeVinger === 'function' && S.ntfy && S.ntfy.onderwerp && S.code) {
      const van = `${S.ntfy.onderwerp}:${S.code}`;
      if (RekDokV.vingerVan !== van) { try { RekDokV.vinger = await window.Hartslag.codeVinger(S.ntfy.onderwerp, S.code); } catch (e) { RekDokV.vinger = ''; } RekDokV.vingerVan = van; }
    }
    const lijst = [];
    for (const h of Object.values(HB.per || {})) {
      if (!h || !h.id || !h.t || tijd - (h.ontvangen || h.t) > 24 * 3600 * 1000) continue;   // een dag niets = niet meer in de rij
      const crashes = (Array.isArray(h.stops) ? h.stops : []).filter((x) => x && (x.reden === 4 || x.reden === 5) && tijd - x.t <= 24 * 3600 * 1000).length;
      lijst.push({
        id: h.id, naam: h.naam || '', voorkeur: h.voorkeur || '', dagelijks: !!h.dagelijks, rek: isRekTelefoon(h.id),
        verbinding: K.verbinding({ hart: h.ontvangen || h.t, relay: !!RelayV.adres, elke: K.verwachtElke(h) }, tijd),
        redenen: K.wegRedenen(h, tijd),
        codeOud: !!(RekDokV.vinger && h.codeVinger && h.codeVinger !== RekDokV.vinger),
        versie: h.versie || '', nieuwste: K.JARVIS_NIEUWSTE, versieOud: !!(h.versie && K.vergelijkVersie(h.versie, K.JARVIS_NIEUWSTE) < 0),
        crashes,
      });
    }
    return lijst;
  }
  // Het model: een groene rektelefoon, het brein eerst. Geen antwoord binnen MODEL_MS = geen model (dan het antwoord van de code).
  async function rekDokModel(prompt) {
    if (RekDokV.model) return RekDokV.model(prompt);
    if (BreinV.antwoordt) { const b = await breinVraag(prompt, false); if (b) return { tekst: b.tekst, naam: `het brein${BreinV.telefoon ? ` op ${BreinV.telefoon}` : ''}` }; }
    const lijst = trapTelefoons().filter((e) => e.kaart && e.kaart.status === 'groen' && !e.kaart.gast);
    const tid = (e) => { const w = e.weg || {}; if (w.soort === 'brief') return w.toestel; return (w.t && w.t.id) || ((hartslagVoorAdres(e.kaart.id) || {}).id) || ''; };
    const rang = (e) => ({ brein: 0, bibliothecaris: 1, helper: 2 }[RekRol.rolVan(tid(e))] ?? 3);
    const e = lijst.filter((x) => RekRol.rolVan(tid(x)) !== 'verdeler').sort((a, b) => rang(a) - rang(b))[0];
    if (!e) return null;
    let klok = null;
    try {
      const tekst = await Promise.race([trapVraag(e, prompt), new Promise((klaar) => { klok = setTimeout(() => klaar(null), RekDokV.MODEL_MS); })]);
      return typeof tekst === 'string' && tekst.trim() ? { tekst, naam: e.kaart.naam || 'een rektelefoon' } : null;
    } catch (x) { return null; } finally { clearTimeout(klok); }
  }
  async function rekDokterDoe(vraag) {
    if (RekDokV.bezig) { meld('De rekdokter is nog bezig met de vorige vraag.'); return 'rekdokter'; }
    RekDokV.bezig = true;
    HoofdV.vraagId = null; HoofdV.trap = { zin: 'Ik kijk de rektelefoons na…', soort: 'bezig' }; vraagStatusTik();
    try {
      const tel = await rekDokFeiten();
      const problemen = window.Rekdokter.diagnose(tel, { artemis: artemisGebruikt() && !!S.code, artemisLijst: RekAanw.lijst });
      let uitleg = null; let doe = []; let bron = 'gewone code';
      if (problemen.length) {
        const m = await rekDokModel(window.Rekdokter.maakPrompt(vraag, problemen));
        const a = m ? window.Rekdokter.leesAntwoord(K.zonderDenken(m.tekst), problemen) : null;
        if (a) { uitleg = a.uitleg; doe = a.doe; bron = `lokaal, ${m.naam}`; }
        else if (m) logRegel('Rekdokter: het antwoord van het model haalde de controle niet (een actie of een getal klopte niet); ik geef het antwoord van de code.');
      }
      if (!uitleg) uitleg = window.Rekdokter.codeAntwoord(problemen, tel.length);
      RekDokV.laatste = { problemen, uitleg, doe, bron, t: nu(), gedaan: {} };
      HoofdV.trap = { zin: `Rekdokter (${bron}): ${uitleg}`, soort: 'klaar' }; vraagStatusTik();
      tekenRekDok();
      spreek(uitleg.replace(/[#*_`>]+/g, ' ').slice(0, 600), 'antwoord');
    } catch (e) {
      HoofdV.trap = { zin: 'De rekdokter kon het rek nu niet nakijken. Probeer het zo nog eens.', soort: 'fout' }; vraagStatusTik();
    } finally { RekDokV.bezig = false; }
    return 'rekdokter';
  }
  function tekenRekDok() {
    const vak = $('rekDokter'); if (!vak) return;
    const l = RekDokV.laatste;
    const p = l ? l.problemen.filter((x) => x.ernst >= 1) : [];
    vak.hidden = !l || !p.length;
    if (vak.hidden) { vak.replaceChildren(); return; }
    const kinderen = [el('p', 'rekDokKop', `Wat ik zag (${l.bron}):`)];
    for (const x of p.slice(0, 10)) {
      const li = el('div', `rekDokProbleem ernst${x.ernst}`);
      li.appendChild(el('p', 'rekDokZin', x.zin));
      const voorgesteld = (l.doe.find((d) => d.probleem === x.id) || {}).actie || '';
      if (l.gedaan[x.id]) li.appendChild(el('p', 'rekDokGedaan', l.gedaan[x.id]));
      else for (const a of x.acties) {
        const b = el('button', a === voorgesteld ? 'rekDokKnop voorgesteld' : 'rekDokKnop', `${window.Rekdokter.ACTIES[a].label}${a === voorgesteld ? ' (voorgesteld)' : ''}`);
        b.type = 'button'; b.dataset.rekdokProbleem = x.id; b.dataset.rekdokActie = a; b.dataset.proef = 'rekdok-actie';
        b.title = window.Rekdokter.ACTIES[a].wat;
        li.appendChild(b);
      }
      kinderen.push(li);
    }
    vak.replaceChildren(...kinderen);
  }
  // De uitvoering: alleen een actie die bij DIT probleem staat (opnieuw nagekeken), via de knop die Veronica al had.
  async function rekDokActie(probleemId, actie) {
    const l = RekDokV.laatste; if (!l) return false;
    const x = l.problemen.find((y) => y.id === probleemId);
    if (!x || x.acties.indexOf(actie) === -1 || !window.Rekdokter.ACTIES[actie]) return false;
    const h = HB.per[x.telefoon] || { id: x.telefoon, naam: x.naam };
    if (!window.Rekdokter.magActie(actie, { voorkeur: h.voorkeur, dagelijks: !!h.dagelijks, rek: isRekTelefoon(h.id) })) return false;   // de rol kan sinds de diagnose veranderd zijn
    let ok = false;
    if (actie === 'code-herstel') ok = await roepNaarId(x.telefoon, { soort: 'word-werker', van: 'veronica', codeOvernemen: true, alleenCode: true }, true);   // alleen de brievenbus: de omweg via een andere telefoon kan hij met zijn oude code niet lezen
    else if (actie === 'jarvis-aan') ok = await roepNaarId(x.telefoon, { soort: 'jarvis-aan', van: 'veronica' }, true);
    else if (actie === 'motor-herstel') ok = await roepNaarId(x.telefoon, { soort: 'motor-aan', van: 'veronica' });
    else if (actie === 'bijwerk-nu') ok = await bijwerkNuVoor(x.telefoon);
    else if (actie === 'maak-werker') ok = await maakWerkerViaHart(x.telefoon);
    else if (actie === 'rij-oproepen') { await roepOp(true); ok = true; }
    else if (window.Rekdokter.ACTIES[actie].artemis) {
      if (window.Rekdokter.ACTIES[actie].bevestig) {
        let ja = false; try { ja = await vraagJa(`${window.Rekdokter.ACTIES[actie].wat}. Doorgaan?`, 'Ja, doe het'); } catch (e) { ja = false; }
        if (!ja) { tekenRekDok(); return false; }
      }
      const r = await rekDokArtemis(window.Rekdokter.ACTIES[actie].artemis, x.id);
      ok = r !== null;
      if (ok) { l.gedaan[x.id] = `ARTEMIS: ${r}`; logRegel(`Rekdokter: ${x.naam} -- ${window.Rekdokter.ACTIES[actie].label}: uitgevoerd door ARTEMIS.`); tekenRekDok(); return true; }
    }
    l.gedaan[x.id] = ok ? `Gedaan: ${window.Rekdokter.ACTIES[actie].wat}. Het effect zie je in de volgende hartslag (binnen een paar minuten).` : 'Dat kwam nu niet aan (geen wifi, relay of brievenbus). Probeer het zo nog eens.';
    logRegel(`Rekdokter: ${x.naam} -- ${window.Rekdokter.ACTIES[actie].label}: ${ok ? 'verstuurd' : 'niet aangekomen'}.`);
    tekenRekDok();
    return ok;
  }
  // Een ARTEMIS-handeling: POST /rekdok met de rij-code, dan elke 3 s de uitslag lezen tot hij klaar is (hoogstens 4 min). De laatste
  // regels komen terug (wat ARTEMIS per telefoon zei); null = ARTEMIS niet te bereiken of de code klopte niet.
  async function rekDokArtemis(cmd, probleemId) {
    if (!artemisGebruikt() || !S.code) return null;
    const post = async (pad) => {
      const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 8000);
      try {
        const url = ARTEMIS_ADRES + pad;
        return await fetch(url, Object.assign({ method: 'POST', cache: 'no-store', signal: ab.signal, headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `code=${encodeURIComponent(S.code)}&actie=${encodeURIComponent(cmd)}` }, K.lnaOpties(url)));
      } catch (e) { return null; } finally { clearTimeout(klok); }
    };
    const r = await post('rekdok');
    if (!r || !r.ok) return null;
    const l = RekDokV.laatste;
    for (let i = 0; i < RekDokV.ARTEMIS_RONDES; i++) {
      if (l && probleemId) { l.gedaan[probleemId] = `ARTEMIS is bezig (${(i + 1) * 3} s)…`; tekenRekDok(); }
      await new Promise((klaar) => setTimeout(klaar, RekDokV.ARTEMIS_WACHT_MS));
      const u = await post('rekdok-uitslag');
      let d = null; try { d = u && u.ok ? await u.json() : null; } catch (e) { d = null; }
      if (d && !d.bezig) return String(d.tekst || '').trim().split('\n').filter(Boolean).slice(-6).join(' ').slice(0, 900) || '(klaar, geen uitvoer)';
    }
    return 'ARTEMIS is nog bezig; kijk straks in de console bij Log.';
  }
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-rekdok-actie]') : null;
    if (b) { b.disabled = true; rekDokActie(b.dataset.rekdokProbleem, b.dataset.rekdokActie).catch(() => {}); }
  });
  // Elke minuut: de regel onder het vraagveld, en EEN melding als er een nieuw ernstig probleem bij komt (niet elke minuut opnieuw).
  async function rekDokTik() {
    if (!window.Rekdokter || RekDokV.bezig) return;
    const tel = await rekDokFeiten();
    const p = window.Rekdokter.diagnose(tel, { artemis: artemisGebruikt() && !!S.code, artemisLijst: RekAanw.lijst });
    const r = $('rekDokRegel'); if (r) { const z = window.Rekdokter.regel(p, tel.length); r.textContent = z; r.hidden = !z; }
    const nuErnstig = {};
    for (const x of p.filter((y) => y.ernst >= 3)) {
      const k = `${x.telefoon}:${x.soort}`; nuErnstig[k] = true;
      if (!RekDokV.gemeld[k]) meld(`Rekdokter: ${x.zin.split(/(?<=[.!?])\s/)[0]} Typ "wat is er mis met het rek?" voor een voorstel.`);
    }
    RekDokV.gemeld = nuErnstig;
  }

  // ===================================================================
  // 678 (15 nov): HET BREIN -- een telefoon waar je naartoe typt. ARTEMIS draait op de telefoon met de rol brein llama-server (Gemma 4 E2B)
  // en geeft Veronica een adres op deze computer (/brein/chat, met de rij-code; via adb, dus los van het wifi). Veronica houdt een korte
  // geschiedenis bij (de laatste vier beurten, hoogstens 3000 tekens: grote verzoeken sluit een kleine telefoon af) en doet de taalcontrole.
  const BreinV = { stand: '', antwoordt: false, telefoon: '', toestel: '', vrijMb: null, model: '', t: 0, bezig: false, geschiedenis: [], laatsteTps: null,
    ROL: 'Je bent Veronica, de hulp van de eigenaar. Antwoord altijd in het Nederlands, kort (hoogstens drie zinnen tenzij om meer gevraagd wordt) en eerlijk. Verzin niets: weet je het niet, zeg dat.' };
  // 678 (15 nov): draait het brein (llama-server) op deze telefoon, dan blijft zijn eigen LiteRT-motor UIT: die laadt ook een model en het geheugen
  // is voor het brein. ARTEMIS zette hem uit; Veronica zet hem dan niet vanzelf weer aan (Rek vanzelf). Een mens kan het altijd nog zelf.
  function breinHoudtMotorUit(id) { return !!(id && BreinV.toestel && id === BreinV.toestel && (BreinV.stand === 'klaar' || BreinV.antwoordt)); }
  function breinToestel() {
    try { const o = window.Rekrollen ? window.Rekrollen.lees(localStorage.getItem(RekRol.s)) : {}; return Object.keys(o).find((id) => o[id] === 'brein' && /^[a-z0-9]{12,40}$/.test(id)) || ''; } catch (e) { return ''; }
  }
  async function breinTik() {
    if (!artemisGebruikt() || BreinV.bezig || volLokaal()) { BreinV.antwoordt = false; return; }
    const url = ARTEMIS_ADRES + 'brein/status';
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 6000);
    try {
      const r = await fetch(url, Object.assign({ cache: 'no-store', signal: ab.signal }, K.lnaOpties(url)));
      const d = r.ok ? await r.json() : {};
      BreinV.stand = String(d.stand || ''); BreinV.antwoordt = d.antwoordt === true; BreinV.toestel = /^[a-z0-9]{12,40}$/.test(String(d.toestel || '')) ? String(d.toestel) : '';
      BreinV.vrijMb = typeof d.vrij_mb === 'number' ? d.vrij_mb : null; BreinV.telefoon = String(d.telefoon || '').slice(0, 40); BreinV.model = String(d.model || '').slice(0, 80);
      BreinV.artemisWeg = false;
    } catch (e) { BreinV.antwoordt = false; BreinV.artemisWeg = true; } finally { clearTimeout(klok); BreinV.t = nu(); }   // 678 (20 nov): geen verbinding = ARTEMIS zelf antwoordt niet (dat zeggen we hardop)
  }
  // breinVraag(vraag, metGeschiedenis): { tekst, tps, ms } of null.
  // 678 (15 nov, 19:45): Veronica zonder code aan het brein. De knop "Open Veronica, gekoppeld aan het brein" in de ARTEMIS-console opent deze
  // pagina met #artemis-brein=<sleutel> (een hekje gaat nooit naar een server). Die sleutel bewaren, het hekje weghalen, en meteen kijken.
  const breinSleutel = () => { try { const k = localStorage.getItem('veronica-brein-sleutel') || ''; return /^[0-9a-f]{32}$/.test(k) ? k : ''; } catch (e) { return ''; } };
  function breinKoppelUitAdres() {
    const m = /^#artemis-brein=([0-9a-f]{32})$/.exec(location.hash || '');
    if (!m) return false;
    try { localStorage.setItem('veronica-brein-sleutel', m[1]); localStorage.setItem('veronica-artemis', '1'); } catch (e) { /* alleen voor nu */ }
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
    meld('Gekoppeld aan het brein op deze computer. Typ je vraag in het vraagveld.');
    breinTik().then(() => vraagStatusTik()).catch(() => {});
    return true;
  }
  const controleUit = (x) => (x && typeof x === 'object' && ['klopt', 'twijfel', 'onduidelijk'].includes(x.oordeel)
    ? Object.assign({ oordeel: x.oordeel, zin: String(x.zin || '').slice(0, 240), model: String(x.model || '').slice(0, 60) },
      x.oordeel === 'twijfel' && typeof x.verbeterd === 'string' && x.verbeterd.trim() ? { verbeterd: K.zonderDenken(x.verbeterd).trim().slice(0, 1200) } : {}) : null);
  const controleRegel = (c) => (!c ? '' : c.oordeel === 'klopt' ? ` · nagekeken door de controle${c.model ? ` (${c.model})` : ''}: klopt`
    : c.oordeel === 'twijfel' ? ` · LET OP, de controle${c.model ? ` (${c.model})` : ''} twijfelt: ${c.zin || 'geen reden gegeven'}`
      // 678 (17 nov): bij twijfel liet ARTEMIS het brein het antwoord verbeteren; dat verbeterde antwoord komt eronder, als voorstel
      + (c.verbeterd ? ` · het brein verbeterde zijn antwoord: ${c.verbeterd}` : '') : ' · de controle gaf geen duidelijk oordeel');
  // 678 (16 nov): het oordeel van de controle-telefoon komt NA het antwoord (ARTEMIS rekent het op de achtergrond); elke 3 s kijken, hoogstens 3 minuten.
  // Alleen bijwerken als hetzelfde antwoord nog in beeld staat.
  async function controleVolg(cid, tekst, basisZin) {
    const eind = nu() + 180000;
    while (nu() < eind) {
      await new Promise((k) => setTimeout(k, 3000));
      if (!HoofdV.trap || HoofdV.trap.tekst !== tekst) return null;
      let d = null;
      try { const url = ARTEMIS_ADRES + 'brein/controle?id=' + cid; const r = await fetch(url, Object.assign({ cache: 'no-store' }, K.lnaOpties(url))); d = r.ok ? await r.json() : null; } catch (e) { d = null; }
      if (d && !d.bekend) return null;
      if (d && d.klaar) {
        const c = controleUit(d.controle);
        if (HoofdV.trap && HoofdV.trap.tekst === tekst) { HoofdV.trap = { zin: basisZin + (c ? controleRegel(c) : ' · de controle gaf geen oordeel'), soort: c && c.oordeel === 'twijfel' ? 'fout' : 'klaar', tekst }; vraagStatusTik(); }
        return c;
      }
    }
    return null;
  }
  // 678/179: antwoordt geen enkel model, dan stuurt ARTEMIS met de 503 een antwoord uit het geheugen van het brein mee (de kennisbank, geen
  // model). Veronica bewaart het een minuut en laat het pas zien als ook de trap (de rektelefoons zelf) niets opleverde.
  async function geheugenUit(r) {
    try { const d = await r.json(); const g = typeof d.geheugen === 'string' ? d.geheugen.trim().slice(0, 1500) : ''; return g ? { tekst: g, t: nu() } : null; } catch (e) { return null; }
  }
  function geheugenVers() { const g = BreinV.geheugen; return g && nu() - g.t < 60000 ? g.tekst : ''; }
  async function breinVraag(vraag, metGeschiedenis) {
    if (!artemisGebruikt() || !(S.code || breinSleutel())) return null;
    const gesch = metGeschiedenis ? BreinV.geschiedenis.slice(-8) : [];
    while (gesch.reduce((n, m) => n + m.content.length, 0) > 3000) gesch.shift();
    const messages = [{ role: 'system', content: BreinV.ROL }].concat(gesch, [{ role: 'user', content: String(vraag).slice(0, 4000) }]);
    const url = ARTEMIS_ADRES + 'brein/chat';
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 190000);
    const los = noodKoppel(ab);
    try {
      const r = await fetch(url, Object.assign({ method: 'POST', cache: 'no-store', signal: ab.signal, headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ code: S.code || '', sleutel: breinSleutel(), messages, max_tokens: 400 }) }, K.lnaOpties(url)));
      if (!r.ok) { if (r.status === 503) { BreinV.antwoordt = false; BreinV.geheugen = await geheugenUit(r); } return null; }
      const d = await r.json();
      const tekst = K.zonderDenken(String(d.tekst || '')).trim();
      const c = controleUit(d.controle);
      const cid = /^[0-9a-f]{16}$/.test(String(d.controle_id || '')) ? String(d.controle_id) : '';
      return tekst ? { tekst, tps: typeof d.tps === 'number' ? d.tps : null, ms: Number(d.ms) || 0, controle: c, controleId: cid, bron: ['verdeler', 'verdeler-model', 'controle-model'].includes(d.bron) ? d.bron : 'brein', model: String(d.model || '').slice(0, 60),
        invaller: ['weg', 'bezig'].includes(d.invaller) ? d.invaller : '' } : null;
    } catch (e) { return null; } finally { clearTimeout(klok); los(); }
  }
  // 678/329 (11 dec, foutrapport: "Ik denk na... (brein op SM-G973F)" bleef staan; die telefoon had geen model). DE WACHTER: het brein krijgt
  // BREIN_EERSTE_MS om te BEGINNEN met schrijven (de stroom van /brein/chat); komt er niets, dan zegt Veronica hardop waarom, slaat ze het brein
  // twee minuten over en vraagt ze de telefoons die wel klaar zijn. Onderweg staan de telefoon en de seconden in beeld, nooit een stilstaande zin.
  const BREIN_EERSTE_MS = Number(window.__veronicaBreinEersteMs) || 20000, BREIN_TOTAAL_MS = 240000, BREIN_OVERSLAAN_MS = 120000;   // de haak is alleen voor de test
  function bezigZin(wie, sinds) { const s = Math.round((nu() - sinds) / 1000); return `Ik denk na… (${wie}${s >= 2 ? `, ${s} s` : ''})`; }
  function bezigKlok(wie) {
    const sinds = nu();
    HoofdV.trap = { zin: bezigZin(wie, sinds), soort: 'bezig' }; vraagStatusTik();
    const k = setInterval(() => { if (HoofdV.trap && HoofdV.trap.soort === 'bezig') { HoofdV.trap.zin = bezigZin(wie, sinds); vraagStatusTik(); } else clearInterval(k); }, 1000);
    return () => clearInterval(k);
  }
  async function breinVraagStroom(vraag, meer) {   // -> zoals breinVraag, of { geenBegin: true } als het brein binnen 20 s niets schreef
    if (!artemisGebruikt() || !(S.code || breinSleutel()) || !window.Gesprek) return breinVraag(vraag, true);
    const gesch = BreinV.geschiedenis.slice(-8);
    const url = ARTEMIS_ADRES + 'brein/chat';
    const ab = new AbortController(); let begon = false, geenBegin = false;
    const wachter = setTimeout(() => { if (!begon) { geenBegin = true; ab.abort(); } }, BREIN_EERSTE_MS);
    const klok = setTimeout(() => ab.abort(), BREIN_TOTAAL_MS);
    let r = null, deel = '';
    const los = noodKoppel(ab); const beurt = NoodV.n;
    try {
      r = await window.Gesprek.vraag({ fetch: (u, o) => fetch(u, o), url, signal: ab.signal, extra: K.lnaOpties(url),
        lijf: { code: S.code || '', sleutel: breinSleutel(), messages: window.Gesprek.berichten(BreinV.ROL, gesch, String(vraag).slice(0, 4000)), max_tokens: 400, mens: true },   // 678/487: de eigenaar praat (de aanwezig-teller van de wingman)
        opStuk: (tot) => { begon = true; deel = tot; if (meer && beurt === NoodV.n) meer(tot); } });
    } catch (e) { r = null; } finally { clearTimeout(wachter); clearTimeout(klok); los(); }
    if (beurt !== NoodV.n) return null;
    if (geenBegin) return { geenBegin: true };
    if (!r || !r.tekst) {
      if (r && r.status === 503) { BreinV.antwoordt = false; const g = r.antwoord && typeof r.antwoord.geheugen === 'string' ? r.antwoord.geheugen.trim().slice(0, 1500) : ''; BreinV.geheugen = g ? { tekst: g, t: nu() } : null; }
      if (deel) return { tekst: K.zonderDenken(deel).trim(), tps: null, ms: 0, controle: null, controleId: '', bron: 'brein', model: '', invaller: '' };
      return null;
    }
    const d = r.antwoord || {};
    return { tekst: K.zonderDenken(String(r.tekst)).trim(), tps: typeof d.tps === 'number' ? d.tps : null, ms: Number(d.ms) || 0, controle: controleUit(d.controle),
      controleId: /^[0-9a-f]{16}$/.test(String(d.controle_id || '')) ? String(d.controle_id) : '',
      bron: ['verdeler', 'verdeler-model', 'controle-model', 'rekenhulp'].includes(d.bron) ? d.bron : 'brein', model: String(d.model || '').slice(0, 80),
      invaller: ['weg', 'bezig'].includes(d.invaller) ? d.invaller : '' };
  }
  async function breinHoofd(t) {
    HoofdV.vraagId = null;
    if (BreinV.overslaanTot && nu() < BreinV.overslaanTot) return null;   // 678/329: het brein antwoordde net niet; meteen de telefoons die klaar zijn
    const wie = `brein${BreinV.telefoon ? ` op ${BreinV.telefoon}` : ''}`;
    const stopKlok = bezigKlok(wie);
    BreinV.bezig = true;
    const beurt = NoodV.n;
    try {
      // 678/708: elke afgemaakte zin meteen hardop. Na "stil" of een stop (BeurtV.gen) komt er niets meer achteraan.
      const lees = window.LokaalSpraak.meelezer(); const gen = BeurtV.gen;
      const hardop = (z) => { const s = z.replace(/[#*_`>]+/g, ' ').trim(); if (s && gen === BeurtV.gen) spreek(s, 'antwoord'); };
      let a = await breinVraagStroom(t, (tot) => hardop(lees.voeg(tot)));
      if (beurt !== NoodV.n) { HoofdV.trap = null; vraagStatusTik(); return 'gestopt'; }
      if (a && a.geenBegin) {
        BreinV.overslaanTot = nu() + BREIN_OVERSLAAN_MS;
        const z = `Het ${wie} geeft binnen twintig seconden geen antwoord. Ik vraag het aan een andere telefoon.`;
        spreek(z, 'antwoord'); try { logRegel(z); } catch (e) { /* later */ }
        return null;
      }
      // de taalcontrole (stap 9): Engels of een verzonnen gevoel = EEN keer opnieuw met de regel erbij
      if (a && window.Fenna && typeof window.Fenna.taalHerkans === 'function' && window.Fenna.taalHerkans(t, a.tekst)) {
        const b = await breinVraag(window.Fenna.metHerkans(t), true);
        if (b) a = b;
        if (beurt !== NoodV.n) { HoofdV.trap = null; vraagStatusTik(); return 'gestopt'; }
      }
      if (!a) { HoofdV.trap = null; vraagStatusTik(); return null; }
      BreinV.geschiedenis.push({ role: 'user', content: t.slice(0, 1500) }, { role: 'assistant', content: a.tekst.slice(0, 1500) });
      BreinV.geschiedenis = BreinV.geschiedenis.slice(-8);
      BreinV.laatsteTps = a.tps;
      const snel = a.tps ? `, ${String(Math.round(a.tps * 10) / 10).replace('.', ',')} tok/s` : '';
      // 678 (15 nov): het oordeel van de controle-telefoon (een ander model) komt ERBIJ; bij twijfel zegt Veronica dat eerlijk
      // 678 (17 nov): DE INVALLER -- het brein was weg of bezig; dan zegt Veronica eerlijk WIE antwoordde en waarom
      const waarom = a.invaller === 'weg' ? ', want het brein antwoordt nu niet' : a.invaller === 'bezig' ? ', want het brein was bezig met een andere vraag' : '';
      const basis = a.bron === 'verdeler' ? `Antwoord (de verdeler, exact uitgerekend, geen model): ${a.tekst}`
        : a.bron === 'verdeler-model' ? `Antwoord (de verdeler, klein model${a.model ? ` ${a.model}` : ''}${snel}${waarom}): ${a.tekst}`
        : a.bron === 'controle-model' ? `Antwoord (de controle-telefoon viel in${a.model ? `, ${a.model}` : ''}${snel}${waarom}): ${a.tekst}`
        : `Antwoord (brein${BreinV.telefoon ? ` op ${BreinV.telefoon}` : ''}${snel}): ${a.tekst}`;
      const wacht = !a.controle && a.controleId ? ' · de controle kijkt het na…' : '';
      HoofdV.trap = { zin: basis + controleRegel(a.controle) + wacht, soort: a.controle && a.controle.oordeel === 'twijfel' ? 'fout' : 'klaar', tekst: a.tekst }; vraagStatusTik();
      if (!a.controle && a.controleId) controleVolg(a.controleId, a.tekst, basis).catch(() => {});
      hardop(lees.klaar(a.tekst));
      return 'brein';
    } finally { BreinV.bezig = false; stopKlok(); }
  }

  // ===================================================================
  // 678/153 (1 dec, eigenaar: "een gesprekscherm in Veronica waarmee ik met het lokale brein kan praten, met het antwoord woord voor woord in
  // beeld"). Dezelfde weg als breinVraag (ARTEMIS op deze computer, /brein/chat, de rij-code of de brein-sleutel), maar met stroom: true: de
  // console stuurt elk stukje door zodra het brein het schrijft. Het rekenwerk staat in gesprek.js; hier alleen het scherm. Het gesprek leeft
  // alleen in het geheugen van deze pagina (GesprekV.geschiedenis) -- niets in een logboek, in de opslag of op een telefoon.
  const GesprekV = { geschiedenis: [], bezig: false, ab: null };
  function gesprekBericht(soort, tekst) {
    const b = document.createElement('div'); b.className = 'gBericht ' + (soort === 'ik' ? 'gIk' : 'gBrein');
    const t = document.createElement('span'); t.className = 'gTekst'; t.textContent = tekst || ''; b.appendChild(t);
    const v = document.createElement('small'); v.className = 'gVoet'; b.appendChild(v);
    $('gesprekLijst').appendChild(b); $('gesprekLijst').scrollTop = $('gesprekLijst').scrollHeight;
    return { b, t, v };
  }
  async function gesprekStand() {
    const z = $('gesprekStand'); if (!z) return;
    if (!artemisGebruikt()) { z.textContent = 'Het brein bereik je via ARTEMIS op deze computer, en die is hier nog niet gekoppeld. Open de ARTEMIS-console en klik "Open Veronica, gekoppeld aan het brein".'; return; }
    if (!(S.code || breinSleutel())) { z.textContent = 'Nog niet gekoppeld aan het brein: klik in de ARTEMIS-console op "Open Veronica, gekoppeld aan het brein".'; return; }
    if (nu() - BreinV.t > 20000 && !BreinV.bezig) await breinTik();
    z.textContent = BreinV.antwoordt ? `Het brein antwoordt${BreinV.telefoon ? ` (op ${BreinV.telefoon}` : ''}${BreinV.model ? `${BreinV.telefoon ? ', ' : ' ('}${BreinV.model}` : ''}${BreinV.telefoon || BreinV.model ? ')' : ''}. Typ je vraag hieronder.`
      : BreinV.artemisWeg ? 'ARTEMIS op deze computer antwoordt niet (staat de Linux-omgeving aan?). Je vraag kan dan niet naar het brein.'
      : 'Het brein antwoordt nu niet. Je kunt toch iets vragen: dan valt de controle- of de verdeler-telefoon in, en dat staat bij het antwoord.';
  }
  function gesprekVoet(a, r) {
    const d = [];
    const wie = a.bron === 'verdeler' ? 'de verdeler (exact uitgerekend, geen model)' : a.bron === 'rekenhulp' ? 'de rekenhulp (de som uitgerekend door de code)'
      : a.bron === 'verdeler-model' ? 'de verdeler-telefoon viel in' : a.bron === 'controle-model' ? 'de controle-telefoon viel in'
      : /^code/.test(String(a.bron || '')) ? 'de code' : `het brein${BreinV.telefoon ? ` op ${BreinV.telefoon}` : ''}`;
    d.push(wie + (a.model ? ` (${String(a.model).slice(0, 60)})` : ''));
    if (typeof a.tps === 'number') d.push(String(Math.round(a.tps * 10) / 10).replace('.', ',') + ' tok/s');
    if (a.invaller === 'weg') d.push('het brein antwoordde niet'); else if (a.invaller === 'bezig') d.push('het brein was bezig');
    if (r.verbeterd) d.push('na het nakijken verbeterd: dit is het definitieve antwoord');
    if (!r.gestroomd && r.tekst) d.push('in een keer');
    if (a.herhaling) d.push(a.herhaling === 'afgekapt' ? 'een herhaling afgekapt' : 'opnieuw gevraagd (het herhaalde zich)');
    if (a.bron === undefined && r.afgebroken) d.push('de verbinding brak af');
    return d.join(' · ');
  }
  async function gesprekStuur() {
    const veld = $('gesprekVeld'); const vraag = String(veld.value || '').trim();
    if (!vraag || GesprekV.bezig) return;
    if (!artemisGebruikt() || !(S.code || breinSleutel())) { await gesprekStand(); return; }
    veld.value = ''; gesprekBericht('ik', vraag);
    const a = gesprekBericht('brein', ''); a.b.classList.add('gBezig'); a.v.textContent = 'het brein leest je vraag…';
    GesprekV.bezig = true; GesprekV.ab = new AbortController(); $('gesprekStop').hidden = false; $('gesprekStuur').disabled = true;
    const klok = setTimeout(() => GesprekV.ab.abort(), 420000);
    const url = ARTEMIS_ADRES + 'brein/chat';
    let r = null, gestopt = false;
    try {
      r = await window.Gesprek.vraag({ fetch: (u, o) => fetch(u, o), url, signal: GesprekV.ab.signal, extra: K.lnaOpties(url),
        lijf: { code: S.code || '', sleutel: breinSleutel(), messages: window.Gesprek.berichten(BreinV.ROL, GesprekV.geschiedenis, vraag), max_tokens: 600, mens: true },   // 678/487
        opStuk: (tot) => { a.t.textContent = tot; a.v.textContent = 'het brein schrijft…'; $('gesprekLijst').scrollTop = $('gesprekLijst').scrollHeight; } });
    } catch (e) { gestopt = e && e.name === 'AbortError'; r = null; }
    finally { clearTimeout(klok); GesprekV.bezig = false; GesprekV.ab = null; $('gesprekStop').hidden = true; $('gesprekStuur').disabled = false; a.b.classList.remove('gBezig'); }
    if (gestopt) { a.v.textContent = a.t.textContent ? 'gestopt' : 'gestopt voordat het brein iets schreef'; return; }
    if (!r || !r.tekst) {
      // 678/179: het brein antwoordt niet en er viel geen telefoon in -- dan eerst de trap (de rektelefoons zelf), en pas daarna het geheugen
      if (r && r.status === 503) {
        a.v.textContent = 'het brein antwoordt niet; ik vraag het de rektelefoons zelf…';
        let c = null; try { c = await CascadeV.vraag(vraag, { haast: true }); } catch (e) { c = null; }
        const ct = c && typeof c.antwoord === 'string' ? c.antwoord.trim() : '';
        const g = r.antwoord && typeof r.antwoord.geheugen === 'string' ? r.antwoord.geheugen.trim().slice(0, 1500) : '';
        if (ct || g) {
          a.t.textContent = ct || g;
          a.v.textContent = ct ? 'het brein antwoordde niet · een rektelefoon gaf antwoord' + (c.bron === 'geheugen' ? ' (uit het geheugen)' : '') : 'het brein antwoordde niet · uit het geheugen van het brein, geen model';
          GesprekV.geschiedenis.push({ role: 'user', content: vraag.slice(0, 1500) }, { role: 'assistant', content: (ct || g).slice(0, 1500) });
          GesprekV.geschiedenis = GesprekV.geschiedenis.slice(-window.Gesprek.MAX_BEURTEN);
          const vs = c && c.voorstel && c.voorstel.actie;   // 678/708: "Klopt dat?" krijgt ook echt een vraag
          if (vs && vs.doel && vs.actie) stekkerVoorstel(vs, vraag, false);
          return;
        }
      }
      const fout = r && r.antwoord && typeof r.antwoord.fout === 'string' ? r.antwoord.fout.slice(0, 300) : '';
      a.v.textContent = fout || (r && r.status === 403 ? 'Niet gekoppeld: open Veronica via de knop in de ARTEMIS-console.' : 'Geen antwoord gekregen (staat ARTEMIS aan?).');
      if (!a.t.textContent) a.b.classList.add('gLeeg');
      return;
    }
    a.t.textContent = r.tekst; a.v.textContent = gesprekVoet(r.antwoord || {}, r);
    GesprekV.geschiedenis.push({ role: 'user', content: vraag.slice(0, 1500) }, { role: 'assistant', content: r.tekst.slice(0, 1500) });
    GesprekV.geschiedenis = GesprekV.geschiedenis.slice(-window.Gesprek.MAX_BEURTEN);
    if (typeof r.antwoord.tps === 'number') BreinV.laatsteTps = r.antwoord.tps;
    // het oordeel van de controle-telefoon komt erbij als het er is (ARTEMIS rekent het op de achtergrond)
    const c = controleUit(r.antwoord.controle);
    const basisVoet = a.v.textContent;
    if (c) a.v.textContent = basisVoet + controleRegel(c);
    const cid = /^[0-9a-f]{16}$/.test(String(r.antwoord.controle_id || '')) ? String(r.antwoord.controle_id) : '';
    $('gesprekLijst').scrollTop = $('gesprekLijst').scrollHeight;
    if (!c && cid) {   // het oordeel komt later: elke 3 s kijken, hoogstens 3 minuten (zoals controleVolg op het hoofdscherm)
      a.v.textContent = basisVoet + ' · de controle kijkt het na…';
      const eind = nu() + 180000;
      while (nu() < eind && a.b.isConnected) {
        await new Promise((k) => setTimeout(k, 3000));
        let d = null;
        try { const u = ARTEMIS_ADRES + 'brein/controle?id=' + cid; const rr = await fetch(u, Object.assign({ cache: 'no-store' }, K.lnaOpties(u))); d = rr.ok ? await rr.json() : null; } catch (e) { d = null; }
        if (d && !d.bekend) { a.v.textContent = basisVoet; return; }
        if (d && d.klaar) { const c2 = controleUit(d.controle); a.v.textContent = basisVoet + (c2 ? controleRegel(c2) : ' · de controle gaf geen oordeel'); return; }
      }
      a.v.textContent = basisVoet;
    }
  }

  // 678: het hoofdveld door de trap. CascadeV.vraag is een haak (de test zet hem om); standaard cascadeVraag. Schakelaar: localStorage 'veronica-trap-hoofd' = 'uit'.
  CascadeV.vraag = (t, o) => cascadeVraag(t, o);
  async function hoofdTrap(t) {
    // 678 (15 nov, eigenaar: "begin met een enkele telefoon waar ik naartoe kan typen"): antwoordt het BREIN (llama-server op de brein-telefoon,
    // via ARTEMIS), dan gaat de vraag daar eerst heen. Lukt dat niet, dan de trap zoals altijd -- er gaat nooit een vraag verloren.
    if (BreinV.antwoordt) { const b = await breinHoofd(t); if (b) return b; }
    let uit = false; try { uit = localStorage.getItem('veronica-trap-hoofd') === 'uit'; } catch (e) { /* aan */ }
    if (uit || !window.Cascade || !window.Antwoordlog) return null;
    HoofdV.vraagId = null;
    const stopTrapKlok = bezigKlok('de telefoons die klaar zijn');
    let r = null;
    try { r = await CascadeV.vraag(t, { haast: true }); } catch (e) { r = null; } finally { stopTrapKlok(); }
    const a = r && typeof r.antwoord === 'string' ? r.antwoord.trim() : '';
    if (a && ['geheugen', 'regels', 'model', 'f8'].includes(r.bron)) {
      const wie = r.telefoon ? ((S.telefoons.find((x) => x.id === r.telefoon) || {}).naam || 'een telefoon') : '';
      const label = r.bron === 'geheugen' ? 'uit mijn geheugen' : r.bron === 'regels' ? 'voorstel, er is niets uitgevoerd' : r.bron === 'f8' ? 'groot brein, lokaal' : `lokaal, ${wie}`;
      HoofdV.trap = { zin: `Antwoord (${label}): ${a}`, soort: 'klaar', tekst: a }; vraagStatusTik();
      spreek(a.replace(/[#*_`>]+/g, ' ').slice(0, 600), 'antwoord');
      return 'trap';
    }
    const g = geheugenVers();   // 678/179: het laatste vangnet -- het geheugen van het brein, eerlijk benoemd
    if (g) { BreinV.geheugen = null; HoofdV.trap = { zin: `Antwoord (uit het geheugen van het brein, geen model): ${g}`, soort: 'klaar', tekst: g }; vraagStatusTik(); spreek(g.slice(0, 600), 'antwoord'); return 'geheugen'; }
    HoofdV.trap = null; vraagStatusTik();
    return null;
  }
  // 643: de zichtbare levensloop van de getypte vraag: bezig -> antwoord (ook uitgesproken) -> of een eerlijke reden.
  function vraagStatusReden() {
    const staten = poolStaten();
    const uit = uitgeslotenDoorKeuze('veronica');
    let bereikbaar = 0, capabel = 0, vrij = 0, bezig = 0, rust = 0, licht = 0; const uitgeslotenNamen = [];
    for (const t of S.telefoons) {
      const s = staten[t.adres] || {};
      if (s.bereikbaar === true) bereikbaar += 1; else continue;
      if (s.klasse === 'licht') { licht += 1; continue; }
      if (s.klasse === 'te-oud') continue;
      capabel += 1;
      if (uit.includes(t.adres)) { uitgeslotenNamen.push(t.naam); continue; }
      if (s.rust === true || s.magRekenen === false) { rust += 1; continue; }
      if (s.bezig) { bezig += 1; continue; }
      if (s.hitteStand === 'oranje' || s.hitteStand === 'rood' || s.vervangen) continue;
      vrij += 1;
    }
    const levend = Object.values((typeof HB !== 'undefined' && HB.per) || {}).filter((h) => h && typeof h.t === 'number' && nu() - h.t < 5 * 60 * 1000).length;   // 678/440
    return K.vraagWachtReden({ telefoons: S.telefoons.length, bereikbaar, capabel, vrij, bezig, rust, uitgesloten: uitgeslotenNamen, lichtAlleen: capabel === 0 && licht > 0,
      levend, brein: { stand: BreinV.stand, artemisWeg: !!BreinV.artemisWeg } });
  }
  // 678 (15 nov, eigenaar: "gewoon de tekst, en een play-knopje"): bij elk antwoord een knop die het voorleest via de Chromebook zelf.
  // Het antwoord staat altijd als tekst; automatisch voorlezen (spreek) mag daarnaast, de knop werkt ook als de stem uit staat.
  function voorleesZet(tekst) {
    const k = $('voorleesKnop'); if (!k) return;
    const t = String(tekst || '').trim();
    if (t !== HoofdV.voorlees) { HoofdV.voorlees = t; if (!(window.speechSynthesis && window.speechSynthesis.speaking)) k.textContent = '▶ Lees voor'; }
    if (k.hidden !== !t) k.hidden = !t;
  }
  function leesVoor(tekst) {
    const k = $('voorleesKnop'); const ss = window.speechSynthesis;
    if (!kanSpreken()) { $('spraakZin').textContent = 'Deze browser kan niet voorlezen.'; return false; }
    if (ss.speaking || ss.pending) { ss.cancel(); if (k) k.textContent = '▶ Lees voor'; return false; }   // nog eens klikken = stoppen
    const lok = StemV.internetMag() && !lokaleStemmen().length ? stemmen() : lokaleStemmen();
    if (!lok.length && stemmen().length) { StemV.reden = 'internet'; tekenStemReden(); $('spraakZin').textContent = 'Er is op deze computer alleen een Nederlandse stem die via internet werkt. Tik op "Gebruik die stem" als dat mag.'; return false; }
    const zinnen = window.Fenna && typeof window.Fenna.voorTeLezen === 'function' ? window.Fenna.voorTeLezen(tekst) : [String(tekst || '')];
    const stem = lok.find((v) => v.name === S.spraak.stem) || lok[0];
    const vorm = $('veronicaVorm');
    zinnen.filter((z) => String(z).trim()).forEach((z, i, alle) => {
      const u = new window.SpeechSynthesisUtterance(String(z).replace(/[#*_`>]+/g, ' ').slice(0, 600));
      u.lang = 'nl-NL'; u.rate = S.spraak.tempo; u.volume = S.spraak.volume; if (stem) u.voice = stem;
      if (i === 0) u.onstart = () => { if (vorm) vorm.classList.add('praat'); if (k) k.textContent = '■ Stop'; };
      if (i === alle.length - 1) { const klaar = () => { if (vorm) vorm.classList.remove('praat'); if (k) k.textContent = '▶ Lees voor'; }; u.onend = klaar; u.onerror = klaar; }
      ss.speak(u);
    });
    return true;
  }
  // 678 (20 nov, eigenaar: "de vraag gaf geen antwoord en ook geen foutmelding"): WAAROM KOMT ER GEEN ANTWOORD? Twee dingen die Veronica zelf
  // kan zien: ARTEMIS (het brein) antwoordt niet op deze computer, en telefoons met een andere rij-code (die nemen haar vraag niet aan). De zin
  // komt in het vraagveld zodra een vraag langer dan twaalf seconden wacht; de telefoons met een andere code krijgen meteen de goede (zonder QR).
  function codeAfwijkers() {
    const v = CodeHerstelV.vinger; if (!v) return [];
    const tijd = nu(); const uit = [];
    for (const h of Object.values(HB.per || {})) {
      if (!h || !h.id || !h.codeVinger || h.dagelijks || h.codeVinger === v) continue;
      if (tijd - (h.ontvangen || h.t || 0) > 24 * 3600 * 1000) continue;
      if (h.voorkeur === 'kern' && !isRekTelefoon(h.id)) continue;
      uit.push(h);
    }
    return uit;
  }
  async function zorgCodeVinger() {
    if (!S.code || !S.ntfy || !S.ntfy.onderwerp || !window.Hartslag || !window.Hartslag.codeVinger) return;
    const sl = `${S.ntfy.onderwerp}:${S.code}`;
    if (CodeHerstelV.vingerCode !== sl) { try { CodeHerstelV.vinger = await window.Hartslag.codeVinger(S.ntfy.onderwerp, S.code); CodeHerstelV.vingerCode = sl; } catch (e) { /* de volgende keer */ } }
  }
  function vraagHindernis() {
    const delen = [];
    const af = codeAfwijkers();
    if (af.length) {
      const namen = af.map((h) => h.naam || 'een telefoon'); const lijst = namen.length === 1 ? namen[0] : `${namen.slice(0, -1).join(', ')} en ${namen[namen.length - 1]}`;
      delen.push(`${lijst} ${af.length === 1 ? 'gebruikt' : 'gebruiken'} een andere rij-code dan Veronica en ${af.length === 1 ? 'neemt' : 'nemen'} mijn vraag daarom niet aan. Ik stuur de goede code zelf (zonder QR); dat duurt een paar minuten.`);
      for (const h of af) stuurGoedeCode({ id: h.id, naam: h.naam }).catch(() => {});
    }
    if (artemisGebruikt() && BreinV.artemisWeg && !BreinV.antwoordt) delen.push('ARTEMIS antwoordt niet op deze computer, dus het brein is niet te bereiken. Meestal staat Linux uit: open één keer de Terminal-app, dan start ARTEMIS vanzelf.');
    return delen.join(' ');
  }
  function vraagStatusTik() {
    const p = $('vraagStatus');
    if (!p) return;
    voorleesZet(HoofdV.trap ? (HoofdV.trap.tekst || '') : (() => { const tk = HoofdV.vraagId && S.taken.find((x) => x.id === HoofdV.vraagId); return tk && tk.status === 'klaar' ? String(tk.uitkomst || '') : ''; })());
    // 678/329: op het praatscherm alleen het ANTWOORD zelf, zonder uitleg ervoor (minder leeswerk); "bezig" en een reden blijven heel
    const simpelZin = (z, kaal) => (document.body.classList.contains('simpel') && kaal ? kaal : z);
    if (HoofdV.trap) { const z = simpelZin(HoofdV.trap.zin, HoofdV.trap.soort === 'klaar' ? HoofdV.trap.tekst : ''); if (p.textContent !== z) p.textContent = z; p.className = HoofdV.trap.soort; p.hidden = false; return; }   // 678: de trap antwoordt in dit veld
    if (!HoofdV.vraagId) { if (!p.hidden) { p.hidden = true; p.className = ''; } return; }
    const taak = S.taken.find((x) => x.id === HoofdV.vraagId);
    const zet = (zin, soort) => { if (p.textContent !== zin) p.textContent = zin; p.className = soort || ''; p.hidden = false; };
    if (!taak) { HoofdV.vraagId = null; p.hidden = true; return; }
    if (taak.status === 'klaar') {
      const a = String(taak.uitkomst || '').trim();
      zet(a ? simpelZin(`Antwoord (${taak.telefoon || 'een telefoon'}): ${a}`, a) : 'Klaar, maar er kwam geen tekst terug.', 'klaar');
      if (!HoofdV.gesproken && a) { HoofdV.gesproken = true; spreek(a.replace(/[#*_`>]+/g, ' ').slice(0, 600), 'antwoord'); }
      return;
    }
    if (taak.status === 'fout') { zet(`Dat lukte niet: ${String(taak.uitkomst || 'onbekende reden')}`, 'fout'); return; }
    const wacht = Math.round((nu() - HoofdV.sinds) / 1000);
    const hind = wacht >= 12 ? vraagHindernis() : '';   // 678 (20 nov): na twaalf seconden zonder antwoord zeggen WAT er in de weg zit
    if (taak.status === 'bezig') { zet(hind ? `Nog geen antwoord na ${wacht} seconden. ${hind}` : `Ik denk na over je vraag… (${taak.telefoon || 'een telefoon'})${wacht >= 30 ? ` -- al ${wacht} seconden; een telefoon doet er soms een minuut over.` : ''}`, hind ? 'fout' : 'bezig'); return; }
    // nog in de wachtrij: na een korte tijd zeggen WAAROM als niemand hem oppakt
    zet(nu() - HoofdV.sinds < 3500 ? 'Je vraag staat klaar; ik zoek een telefoon…' : (hind ? `Nog geen antwoord na ${wacht} seconden. ${hind}` : vraagStatusReden()), hind ? 'fout' : 'bezig');
    if (nu() - HoofdV.sinds >= 3500 && HoofdV.redenVan !== HoofdV.vraagId) { HoofdV.redenVan = HoofdV.vraagId; spreek(String(hind || vraagStatusReden()).slice(0, 300), 'antwoord'); }   // 678/325: ze zwijgt nooit stil
  }
  function hoofdschermStart() {
    $('meerKnop').addEventListener('click', () => { toonScherm($('scherm-meer').hidden ? 'meer' : 'live'); if (!$('scherm-meer').hidden) { artemisKijk().then((d) => { if (d) { lokaalZet().catch(() => {}); relayZet().catch(() => {}); } }).catch(() => {}); searxKijk().catch(() => {}); lokTik().catch(() => {}); } });
    if ($('searxAdres')) {
      try { $('searxAdres').value = searxBasis(); } catch (e) { /* leeg */ }
      $('searxAdres').addEventListener('change', () => {
        const v = $('searxAdres').value.trim();
        try { if (v) localStorage.setItem('veronica-searxng', v); else localStorage.removeItem('veronica-searxng'); } catch (e) { /* alleen voor nu */ }
        searxKijk().catch(() => {});
      });
    }
    $('startStopKnop').addEventListener('click', () => startStop());
    if ($('voorleesKnop')) $('voorleesKnop').addEventListener('click', () => leesVoor(HoofdV.voorlees));
    if ($('veronicaVorm')) $('veronicaVorm').addEventListener('click', () => luister(true));   // 563: tik op Veronica = luisteren (zoals Hé Veronica)
    if ($('stemProefKnop')) $('stemProefKnop').addEventListener('click', () => {   // 563: stemproef -- een zin in Veronica's stijl met de gekozen stem
      const stem = $('stemKeus').value || '';
      S.spraak.stem = stem; bewaarSpraak().catch(() => {});
      stilNu();
      zegEnToon('Is goed, ik regel het. De Cat is weer koel.', 'proef');
    });
    // 641: het luistermodel (Whisper) ophalen op een tik. Daarna versta ik ook zonder internet en zonder telefoon.
    if ($('lokSpraakKnop')) $('lokSpraakKnop').addEventListener('click', () => { lokKnop().catch(() => { LokUi.bezig = ''; tekenLokaalSpraak(); }); });
    if ($('lokSpraakWis')) $('lokSpraakWis').addEventListener('click', async () => { if (Proef.blokkeert('mijn opnames wissen')) return; if (await LokV.klant.doe('proef-weg')) { $('lokSpraakUit').replaceChildren(); $('lokSpraakWis').hidden = true; meld('Je opnames zijn gewist.'); } });
    if ($('luisterModelKnop')) $('luisterModelKnop').addEventListener('click', async () => {
      tekenSpraak();                                   // meteen "wordt opgehaald" tonen
      await luisterModelLaden();
      tekenSpraak();
    });
    const doe = () => { const v = $('hoofdVraag'); const tk = v.value; v.value = ''; vraagDoe(tk).catch((e) => { meld('Er ging iets mis met je vraag. Probeer het nog eens.'); try { console.error(e); } catch (x) {} }); };
    $('vraagKnop').addEventListener('click', doe);
    $('hoofdVraag').addEventListener('keydown', (e) => { if (e.key === 'Enter') doe(); });
    for (const b of document.querySelectorAll('#lokaalKeus [data-lokaal]')) b.addEventListener('click', () => zetLokaalStand(b.dataset.lokaal));
    // Wat vanzelf gaat heeft geen knop meer (de knoppen blijven op Meer bestaan voor wie ze zoekt, maar staan daar verborgen).
    for (const id of ['roepKnop', 'wakkerKnop']) if ($(id)) $(id).hidden = true;
    tekenRekKnop();
    tekenLokaalKeus();
    tekenStatusRegel();
    setInterval(() => { tekenStatusRegel(); vraagStatusTik(); }, 1000);
    setInterval(() => { altijdBewaak().catch(() => {}); }, 5000);   // 678/648g
    setInterval(() => { vanzelfTik().catch(() => {}); }, 60 * 1000);   // wat vanzelf gaat, elke minuut
    setTimeout(() => { vanzelfTik().catch(() => {}); }, 20 * 1000);
  }
  // ---- 556: WAT VANZELF GAAT (elke minuut). Elke stap zegt het in EEN regel bovenin (meld via logRegel), nooit een vraag.
  // (1) Is er een rektelefoon (werker) gekoppeld? Een verse hartslag die zich NIET als beheerder meldt.
  function erIsRektelefoon() {
    const t = nu();
    // Een rektelefoon is een WERKER (ook eentje die de rij even leidt). Nooit een beheerder, de dagelijkse telefoon of het
    // gast-brein (de F8): die horen niet vanzelf het pantser aan te zetten. 639: rolNaam noemt de F8 nu "dagelijkse telefoon"
    // i.p.v. "beheerder" -- zonder deze positieve lijst telde die ten onrechte als rektelefoon.
    const isRek = (h) => { const r = K.rolNaam(h); return r === 'werker' || r === 'werker, leidt de rij even'; };
    return Object.values(HB.per || {}).some((h) => h && h.t && t - h.t <= K.HARTSLAG_VERS_MS && isRek(h));
  }
  // De bewaarde keuze: 'aan' / 'uit' (een mens of de noodstop) / null (nooit beslist -> pantser mag vanzelf aan).
  function pantserKeuze() { try { return localStorage.getItem('veronica-pantser'); } catch (e) { return null; } }

  // ---- 678 (21 nov, 21-punten stap 0): HET DAGRAPPORT, tussen 08:00 en 12:00 NL, EEN keer per dag. De CODE telt (Dagrapport.samenvatting
  // uit de verse hartslagen: bereikbaar, motor aan, warmste, laagste accu, gidswerk); er staat nooit een verzonnen getal in. Nooit de dagelijkse
  // telefoon. Het gaat als EEN melding (waarschuw: de hoofdtelefoon thuis, anders ntfy; Vol lokaal = niets naar buiten). Uit te zetten met
  // localStorage 'veronica-dagrapport' = 'uit'. Zonder hartslagen geen rapport (niets te melden is niet "alles goed").
  // vraagModel: het lokale brein (via ARTEMIS op deze computer, nooit naar buiten) schrijft EEN alinea met {plekhouders}; de code vult de
  // getallen in (Dagrapport.rapport). Een rauw getal in de modeltekst, of geen antwoord = de kale code-zin. Een haak, zodat de test hem zet.
  const DagRapV = { SLEUTEL: 'veronica-dagrapport-dag', VAN: 8, TOT: 12, laatst: '', vraagModel: (p) => breinVraag(p, false) };
  function nlDagUur(t) {
    const p = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t));
    const g = (k) => (p.find((x) => x.type === k) || {}).value;
    return { dag: `${g('year')}-${g('month')}-${g('day')}`, uur: Number(g('hour')) };
  }
  function dagrapportTelefoons(per, tijd) {
    return Object.values(per || {}).filter((h) => h && h.id && typeof h.t === 'number' && tijd - h.t <= 24 * 3600 * 1000 && h.dagelijks !== true)
      .map((h) => {
        const vers = tijd - h.t <= K.HARTSLAG_VERS_MS; const m = h.motor || {}; const g = h.gids || {};
        return { naam: h.naam || 'een telefoon', bereikbaar: vers, motorAan: vers && m.aan === true && m.klaar !== false,
          temp: vers && typeof h.temp === 'number' ? h.temp : null, accu: vers && typeof h.accu === 'number' ? h.accu : null,
          gidsKlaar: typeof g.klaar === 'number' ? g.klaar : null, gidsAfgekeurd: typeof g.afgekeurd === 'number' ? g.afgekeurd : null };
      });
  }
  async function dagrapportTik(tijd, per) {
    const t = typeof tijd === 'number' ? tijd : nu();
    try { if (localStorage.getItem('veronica-dagrapport') === 'uit') return null; } catch (e) { /* standaard aan */ }
    if (typeof window.Dagrapport !== 'object' || !window.Dagrapport) return null;
    const { dag, uur } = nlDagUur(t);
    if (uur < DagRapV.VAN || uur >= DagRapV.TOT) return null;
    let gedaan = ''; try { gedaan = localStorage.getItem(DagRapV.SLEUTEL) || ''; } catch (e) { /* dan vandaag */ }
    if (gedaan === dag) return null;
    const tel = dagrapportTelefoons(per || HB.per, t);
    if (!tel.length) return null;
    try { localStorage.setItem(DagRapV.SLEUTEL, dag); } catch (e) { /* hoogstens een tweede keer */ }
    const sam = window.Dagrapport.samenvatting(tel, { datum: dag, nu: t });
    let alinea = '';
    try { const m = await DagRapV.vraagModel(window.Dagrapport.maakPrompt(sam)); alinea = (m && typeof m.tekst === 'string') ? m.tekst : ''; } catch (e) { alinea = ''; }
    const r = window.Dagrapport.rapport(sam, alinea);
    DagRapV.laatst = r.tekst;
    logRegel(`Dagrapport: ${r.tekst}`);
    let w = null; try { w = await waarschuw('dagrapport', `Dagrapport ${r.tekst}`, false); } catch (e) { w = { gestuurd: false, reden: 'fout' }; }
    return { tekst: r.tekst, bron: r.bron, gestuurd: w };
  }

  // 678 (21 nov): ARTEMIS start SearXNG zelf op deze computer (eigenaar: ja). Staat er nog geen adres, dan kijkt Veronica eens per half uur of hij
  // op 127.0.0.1:8888 antwoordt, en zet het adres dan zelf. Een adres dat de eigenaar zette (of wiste met 'uit') blijft staan.
  const SearxAutoV = { t: 0, ADRES: 'http://127.0.0.1:8888' };
  async function searxVanzelf(tijd) {
    const t = typeof tijd === 'number' ? tijd : nu();
    if (searxBasis() || !artemisGebruikt() || t - SearxAutoV.t < 30 * 60 * 1000) return false;
    try { if (localStorage.getItem('veronica-searxng-auto') === 'uit') return false; } catch (e) { /* standaard aan */ }
    SearxAutoV.t = t;
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 3000);
    try {
      const r = await fetch(SearxAutoV.ADRES + '/stats?format=json', { cache: 'no-store', signal: ab.signal });
      if (!r.ok) return false;
      localStorage.setItem('veronica-searxng', SearxAutoV.ADRES);
      logRegel('Je eigen zoekmachine (SearXNG) draait op deze computer; Veronica gebruikt hem nu ook in de privé-hoek.');
      return true;
    } catch (e) { return false; } finally { clearTimeout(klok); }
  }

  async function vanzelfTik() {
    const tijd = nu();
    dagrapportTik(tijd).catch(() => {});
    searxVanzelf(tijd).catch(() => {});
    // 0. (1) Pantser gaat VANZELF aan zodra er een rektelefoon gekoppeld is, zodat de knop op Meer bijna nooit nodig is.
    //    Een expliciete 'uit' (de knop of de noodstop schrijven 'uit') wint altijd: dan blijft het uit tot een mens het weer
    //    aanzet. Nooit beslist = aan bij de eerste werker.
    if (!S.aan && pantserKeuze() !== 'uit' && erIsRektelefoon()) {
      logRegel('Er is een rektelefoon gekoppeld: Veronica zet het pantser vanzelf aan.');
      zetPantser(true);
    }
    // 1. Onderdeel vanzelf vervangen (te warm of bijna leeg) en weer terug.
    for (const t of S.telefoons) {
      const h = (t.id && HB.per[t.id]) || hartslagVoorAdres(t.adres);
      const s = staat(t.adres);
      const b = K.vervangBesluit(h, tijd, { vervangen: !!s.vervangen, vanzelf: !!s.vanzelfVervangen });
      if (b && b.doe === 'vervang') { s.vanzelfVervangen = true; vervang(t.adres); logRegel(`Onderdeel vanzelf vervangen: ${t.naam} is ${b.zin}.`); }
      else if (b && b.doe === 'terug' && !s.filmt) { s.vervangen = false; s.vanzelfVervangen = false; logRegel(`${t.naam} is ${b.zin}.`); tekenLive(); }
    }
    // 1b. 678 (14 nov): stem en oor volgen de rol (Rekrollen.spraakTeSturen): de bibliothecaris zet de stem aan, het brein het oor. Alleen
    //     bij een verandering, alleen naar een telefoon met een verse hartslag en JARVIS 1.9.95+, en pas als gestuurd onthouden als de roep aankwam.
    // 678 (14 nov, eigenaar): GEEN risico op crashende telefoons -- de stem/het oor (native sherpa-onnx) gaan pas vanzelf aan na een goede
    // proef op de proeftelefoon. Tot dan staat dit UIT; aanzetten = localStorage 'veronica-spraak-vanzelf' = 'aan' (een bewuste keuze).
    // 678 (15 nov): na de vrijgave (Rekrollen.SPRAAK_VRIJ) gaat het vanzelf, alleen op de geteste versie of nieuwer; 'uit' houdt het tegen.
    let spraakVanzelf = false; try { const keuze = localStorage.getItem('veronica-spraak-vanzelf'); spraakVanzelf = window.Rekrollen && typeof window.Rekrollen.spraakVanzelfAan === 'function' ? window.Rekrollen.spraakVanzelfAan(keuze) : keuze === 'aan'; } catch (e) { spraakVanzelf = false; }
    if (spraakVanzelf && window.Rekrollen && typeof window.Rekrollen.spraakTeSturen === 'function' && S.code) {
      let gestuurd = {};
      try { gestuurd = JSON.parse(localStorage.getItem('veronica-spraak-gestuurd') || '{}') || {}; } catch (e) { gestuurd = {}; }
      const harten = Object.entries(HB.per || {}).filter(([, h]) => h && h.t && tijd - h.t <= K.HARTSLAG_VERS_MS).map(([id, h]) => ({ toestel: id, versie: h.versie, dagelijks: !!h.dagelijks }));
      for (const x of window.Rekrollen.spraakTeSturen(localStorage.getItem(RekRol.s), gestuurd, harten)) {
        const ok = await roepNaarId(x.toestel, { soort: 'spraak', van: 'veronica', stem: x.stem, oor: x.oor }, true);
        if (!ok) continue;
        gestuurd[x.toestel] = x.sleutel;
        try { localStorage.setItem('veronica-spraak-gestuurd', JSON.stringify(gestuurd)); } catch (e) { /* alleen voor nu */ }
        const h = HB.per[x.toestel];
        logRegel(`${(h && h.naam) || 'Een telefoon'} (${x.rol}): ${x.stem ? 'de stem gaat aan' : x.oor ? 'het oor gaat aan' : 'stem en oor gaan uit'}. Het model komt binnen op wifi en aan de lader.`);
      }
    }
    // 1c. 678 (14 nov, eigenaar): het geheugen van de vier staat op de kaart van de bibliothecaris. Zolang geen mens een geheugen-telefoon
    //     koos, wijst Veronica die telefoon EEN keer aan (dezelfde roep als de knop; JARVIS kent hem sinds 544).
    if (window.Rekrollen && typeof window.Rekrollen.geheugenVoorRol === 'function' && S.code && typeof kiesGeheugen === 'function') {
      const harten = Object.entries(HB.per || {}).filter(([, h]) => h && h.t && tijd - h.t <= K.HARTSLAG_VERS_MS).map(([id, h]) => ({ toestel: id, dagelijks: !!h.dagelijks }));
      const gid = window.Rekrollen.geheugenVoorRol(localStorage.getItem(RekRol.s), harten, GeheugenV.gekozen);
      if (gid) { await kiesGeheugen(gid); logRegel('Het geheugen van de rektelefoons staat voortaan op de kaart van de bibliothecaris (keuze van de eigenaar).'); }
    }
    // 1d. 678: staat de stem van de bibliothecaris klaar? (alleen lezen, /health met de rij-code)
    try { await stemRekTik(); } catch (e) { /* volgende minuut */ }
    try { await oorRekTik(); } catch (e) { /* volgende minuut */ }
    try { await lokTik(); } catch (e) { /* volgende minuut */ }
    try { await breinTik(); } catch (e) { /* volgende minuut */ }   // 678: antwoordt het brein (via ARTEMIS)?
    try { await rekDokTik(); } catch (e) { /* volgende minuut */ }   // 678: de rekdokter kijkt elke minuut mee (alleen lezen)
    // 2. Het kaartje: elke minuut kijken (was de knop "Kijk opnieuw").
    if (typeof tekenKaartje === 'function') { try { await tekenKaartje(); } catch (e) { /* volgende minuut */ } }
    // 3. Fenna meten: elke nacht, en na een nieuwe versie of een ander model. De score staat daarna in de tegel.
    const modellen = S.telefoons.map((t) => modelNaamVan(meet(t.adres)) || '').filter(Boolean).sort().join(',');
    const hand = `${K.JARVIS_NIEUWSTE}|${modellen}`;
    let vorige = ''; let nacht = '';
    try { vorige = localStorage.getItem('veronica-slim-hand') || ''; nacht = localStorage.getItem('veronica-slim-nacht') || ''; } catch (e) { /* alleen voor nu */ }
    const m = K.slimMeetBesluit({ nu: tijd, handtekening: modellen ? hand : '', vorigeHandtekening: vorige, nachtDag: nacht });
    if (m.meet && !SlimV.bezig && S.aan && slimTelefoons().eigen.length) {
      try { localStorage.setItem('veronica-slim-hand', hand); localStorage.setItem('veronica-slim-nacht', m.dag); } catch (e) { /* alleen voor nu */ }
      logRegel(`Veronica wordt vanzelf gemeten (${m.reden}).`);
      await meetFennaNu({ metF8: f8PoortNu().mag });   // 678/102: de F8 alleen als de F8-poort ja zegt
    }
    // 4. Het betekenismodel EEN keer vanzelf ophalen (via de fetch-poort; niet bij Vol lokaal).
    let gehaald = '';
    try { gehaald = localStorage.getItem('veronica-betekenis-vanzelf') || ''; } catch (e) { /* alleen voor nu */ }
    if (!gehaald && !volLokaal() && BetekenisM.stand !== 'klaar' && BetekenisM.stand !== 'laden') {
      try { localStorage.setItem('veronica-betekenis-vanzelf', String(tijd)); } catch (e) { /* alleen voor nu */ }
      betekenisModelLaden().then((st) => { if (st === 'klaar') logRegel('Het betekenismodel is opgehaald: zoeken op betekenis werkt nu.'); }).catch(() => {});
    }
    // 5. Het LUISTERMODEL (Whisper, 641) ook EEN keer vanzelf ophalen zolang er internet is -- maar PAS als het betekenismodel niet
    //    meer aan het downloaden is, zodat een gastnetwerk nooit twee grote downloads tegelijk krijgt (verstandige weg, §113).
    let sttGehaald = '';
    try { sttGehaald = localStorage.getItem('veronica-luister-vanzelf') || ''; } catch (e) { /* alleen voor nu */ }
    if (!sttGehaald && !volLokaal() && typeof SttModel !== 'undefined' && SttM.stand !== 'klaar' && SttM.stand !== 'laden'
      && (BetekenisM.stand === 'klaar' || BetekenisM.stand === 'fout' || BetekenisM.stand === 'lokaal' || BetekenisM.stand === 'geen' && typeof BetekenisModel === 'undefined')) {
      try { localStorage.setItem('veronica-luister-vanzelf', String(tijd)); } catch (e) { /* alleen voor nu */ }
      luisterModelLaden().then((st) => { if (st === 'klaar') logRegel('Het luistermodel is opgehaald: ik versta je nu ook zonder internet.'); }).catch(() => {});
    }
  }
  // ===================================================================
  // 558: DE PRIVÉ-HOEK ALS HELE PAGINA (index.html#hoek), aangesloten. De regels staan in hoek.js; hier alleen tekenen en de knoppen
  // die er al waren: NOODSTOP (noodstop), Stop (het pantser uit), Alles uit (motor-uit per telefoon, met bevestiging en het aantal),
  // Vol lokaal, het zoeken van de zoekstapel (alleen de aangevinkte bronnen) en de motorinstellingen (model wisselen op een bezige
  // telefoon vraagt eerst bevestiging). Geen nieuwe weg naar buiten, niets in het logboek dat uit de hoek komt.
  // ===================================================================
  const HoekV = { open: false, vinkjes: null, tik: null, aiHelpt: null };
  // 657: AI HELPT (standaard UIT). Aan = de lokale AI kiest zelf per telefoon de zoekbron (Hoek.aiPlan), zet de zoekbalk aan het werk
  // en laat de F8 samenvatten -- alles zichtbaar; de eigenaar kan altijd overnemen (zet de schakelaar uit = de eigen vinkjes terug).
  function hoekAiHelpt() {
    if (HoekV.aiHelpt === null) { try { HoekV.aiHelpt = localStorage.getItem('veronica-hoek-ai-helpt') === 'aan'; } catch (e) { HoekV.aiHelpt = false; } }
    return HoekV.aiHelpt;
  }
  function zetHoekAiHelpt(aan) {
    HoekV.aiHelpt = !!aan;
    try { localStorage.setItem('veronica-hoek-ai-helpt', aan ? 'aan' : 'uit'); } catch (e) { /* alleen voor nu */ }
  }
  // De bronnen die de AI nu echt kan kiezen: een bron zonder bereik valt af (Mojeek zonder sleutel, SearXNG zonder adres).
  function hoekAiBeschikbaar(bron) {
    try { if (zoeker && zoeker.kassa) return zoeker.kassa.stand(bron).stand !== 'uit'; } catch (e) { /* onbekend = toegestaan */ }
    return true;
  }
  function hoekVinkjes() {
    if (HoekV.vinkjes) return HoekV.vinkjes;
    let v = null;
    try { v = JSON.parse(localStorage.getItem('veronica-hoek-bronnen') || 'null'); } catch (e) { v = null; }
    HoekV.vinkjes = Array.isArray(v) ? v.filter((b) => window.Hoek.BRONNEN_ALGEMEEN.includes(b)) : window.Hoek.BRONNEN_ALGEMEEN.slice();
    return HoekV.vinkjes;
  }
  function hoekKaarten() {
    const bezig = (id) => S.taken.some((x) => x.status === 'bezig' && (HB.per[id] || {}).naam === x.telefoon);
    return window.Hoek.kaarten(Object.values(HB.per || {}), nu(), { rolNaam: K.rolNaam, versMs: K.HARTSLAG_VERS_MS, bezig,
      tps: (h) => (h.gids && h.gids.laatst && h.gids.laatst.tps) || (h.motor && h.motor.tps) || null });
  }
  function tekenHoek() {
    if (!HoekV.open || !window.Hoek) return;
    const H = window.Hoek;
    const kaarten = hoekKaarten();
    const bereikbaar = kaarten.filter((k) => k.vers).length;
    $('hoekStatus').textContent = H.statusZin({ volLokaal: volLokaal(), pantser: !!S.aan, totaal: kaarten.length, bereikbaar });
    $('hoekVolLokaal').textContent = `Vol lokaal: ${volLokaal() ? 'AAN' : 'UIT'}`;
    $('hoekVolLokaal').setAttribute('aria-pressed', String(volLokaal()));
    if (HoekV.railPlek) HoekV.railPlek();
    morphKinderen($('hoekWand'), kaarten.length ? kaarten.map((k) => {
      const d = el('div', `hoekKaart stand-${k.stand}`);
      d.dataset.sleutel = k.id;
      d.append(el('h3', '', k.naam), el('p', 'hoekWoord', `${k.teken} ${k.woord}${k.rol ? ` · ${k.rol}` : ''}`), el('p', 'klein', H.kaartRegel(k)));
      return d;
    }) : [el('p', 'eerlijk', 'Nog geen telefoon met een hartslag.')]);
    morphKinderen($('hoekModellen'), kaarten.length ? H.modelRegels(kaarten).map((m) => {
      const d = el('div', 'hoekKaart');
      d.dataset.sleutel = m.id;
      d.append(el('p', '', m.zin));
      const b = el('button', '', 'Model wisselen'); b.type = 'button'; b.dataset.hoekModel = m.id;
      d.appendChild(b);
      return d;
    }) : [el('p', 'eerlijk', 'Nog geen telefoon met een hartslag.')]);
    const soort = $('hoekZoekSoort').value;
    const tels = zoekTelefoons().length;
    const vink = hoekVinkjes();
    // 657: de AI-helpt-schakelaar en, als die aan staat, het plan (welke telefoon welke zoekmachine krijgt). De eigen vinkjes gaan dan op
    // slot -- de AI kiest. Zet de schakelaar uit om zelf te kiezen.
    const aiAan = hoekAiHelpt();
    if ($('hoekAiHelpt')) { $('hoekAiHelpt').textContent = `AI helpt: ${aiAan ? 'AAN' : 'UIT'}`; $('hoekAiHelpt').setAttribute('aria-pressed', String(aiAan)); }
    if ($('hoekAiPlan')) {
      if (aiAan) {
        const plan = H.aiPlan(hoekTelefoons(), hoekAiBeschikbaar, { metF8: f8EigenAan() });
        $('hoekAiPlan').textContent = plan.length ? `De AI kiest: ${H.aiPlanZin(plan)}. ${hoekF8Zin()} Je kunt altijd overnemen.` : 'AI helpt staat aan, maar er is nog geen telefoon in de hoek om mee te zoeken.';
      } else { $('hoekAiPlan').textContent = ''; }
    }
    morphKinderen($('hoekBronnen'), H.bronnenLijst((b) => { try { return zoeker && zoeker.kassa ? zoeker.kassa.stand(b).stand : 'ok'; } catch (e) { return 'ok'; } }, tels, soort).map((b) => {
      const l = el('label', 'hoekBron');
      l.dataset.sleutel = b.bron;
      const c = document.createElement('input'); c.type = 'checkbox'; c.dataset.hoekBron = b.bron;
      c.checked = soort === 'fotos' ? true : vink.includes(b.bron); c.disabled = soort === 'fotos' || aiAan;
      l.append(c, document.createTextNode(` ${b.naam} · ${b.teken} ${b.woord}`));
      return l;
    }));
    if (!$('hoekPriveZoek').childNodes.length) $('hoekPriveZoek').append(el('p', 'eerlijk', 'Privé zoeken gaat alleen over je eigen wifi, in de privé-hoek (Meer, onderzoek met de telefoons). Hier gaat er niets privé naar buiten.'));
    if (!$('hoekMijn').childNodes.length) { const a = document.createElement('a'); a.href = '#'; a.textContent = 'Naar de privé-hoek (back-up, wissen, je kern en karakter)'; a.addEventListener('click', (e) => { e.preventDefault(); location.hash = ''; setTimeout(() => { const t = $('tab-prive'); if (t) t.click(); }, 0); }); $('hoekMijn').appendChild(a); }
  }
  // 678 (schermenwand in de privé-hoek, docs/privehoek-schermenwand.md): bovenaan de hoek het live beeld van de SCHERM-TELEFOON via de relay.
  // De mount is er, de BRON nog niet: er bestaat geen telefoon die een schermbeeld naar de relay zet (dat is het JARVIS-endpoint
  // /jarvis/scherm, een APK-wijziging). Zolang hoekWandTelefoons() leeg is, staat er alleen een zin met de reden en gaat er NIETS naar
  // buiten (geen fetch, geen XHR) -- dat houdt het privé-contract van check_prive_scherm intact. Zodra de bron er is, sluit hij HIER
  // aan (de lijst + een `ontsleutel` met de van de privé-sleutel afgeleide sleutel, nooit de rij-code); de rest staat klaar.
  const HoekWand = { handvat: null };
  function hoekWandTelefoons() { return []; }   // [{ naam, tailscale?, wifi?, relay?, schermOnderwerp }] -- nog geen telefoon levert dit
  function hoekWandStop() {
    if (HoekWand.handvat && HoekWand.handvat.stop) { try { HoekWand.handvat.stop(); } catch (e) { /* weg is weg */ } }
    HoekWand.handvat = null;
    const c = $('hoekSchermenwand'); if (c) { while (c.firstChild) c.removeChild(c.firstChild); }
  }
  function hoekWandMount() {
    hoekWandStop();
    const c = $('hoekSchermenwand'); if (!c || !window.Schermenwand) return;
    const tel = hoekWandTelefoons();
    if (!tel.length) { c.appendChild(el('p', 'klein', 'Het live scherm van de scherm-telefoon staat hier zodra er een scherm-telefoon gekoppeld is die zijn scherm doorgeeft. Nu staat er nog geen, dus er wordt niets opgehaald.')); return; }
    HoekWand.handvat = window.Schermenwand.mount(c, { telefoons: tel, relayBasis: RelayV.adres || '', origin: location.origin });
  }
  function hoekVolgHash() {
    const aan = location.hash === '#hoek';
    if (aan === HoekV.open) return;
    HoekV.open = aan;
    $('hoekPagina').hidden = !aan;
    document.body.classList.toggle('hoekModus', aan);
    if (HoekV.tik) { clearInterval(HoekV.tik); HoekV.tik = null; }
    if (aan) { tekenHoek(); HoekV.tik = setInterval(tekenHoek, 5000); }
    if (aan) hoekWandMount(); else hoekWandStop();   // 678: de privé-wand is leeg zodra je de hoek verlaat
  }
  async function hoekAllesUit() {
    const aan = Object.values(HB.per || {}).filter((h) => h && h.id && h.t && nu() - h.t <= K.HARTSLAG_VERS_MS && h.motor && h.motor.aan);
    if (!aan.length) { stopAlDatLoopt(); meld('Er staat geen enkele motor aan.'); return 0; }
    if (!(await vraagJa(window.Hoek.allesUitVraag(aan.length), 'Ja, zet ze uit'))) return 0;
    stopAlDatLoopt();   // 678/678: wat nog liep mag daarna niets meer aanzetten
    let n = 0;
    for (const h of aan) {
      const t = S.telefoons.find((x) => x.id === h.id);
      if (t && t.jarvis && staat(t.adres).bereikbaar) { await motorVanuitVeronica(t, false); n += 1; }
      else if (await roepNaarId(h.id, { soort: 'motor-uit', van: 'veronica' })) n += 1;
    }
    meld(`${n} van ${aan.length} motoren uitgezet. Er is niets gewist.`);
    return n;
  }
  // null = geen eigen SearXNG ingesteld (of geen privé-adres); anders { ok, res: [{titel, tekst, url}] } of { ok: false, zin }.
  async function hoekSearx(vraag) {
    const S2 = window.SearxBron; const u = S2 && searxBasis() ? S2.zoekAdres(searxBasis(), vraag, 'nl') : null;
    if (!u || volLokaal()) return null;
    const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 15000);
    try {
      const resp = await fetch(u, { cache: 'no-store', signal: ab.signal });
      if (!resp.ok) return { ok: false, zin: `Je eigen zoekmachine gaf ${resp.status}.` };
      return { ok: true, res: S2.leesResultaten(await resp.json(), 5) };
    } catch (e) { return { ok: false, zin: 'Je eigen zoekmachine (SearXNG) antwoordde niet. Draait hij?' }; } finally { clearTimeout(klok); }
  }
  function hoekSearxToon(uit, sx) {
    const k = el('div', 'zoekRes');
    k.appendChild(el('b', '', sx.ok ? `Eigen zoekmachine (SearXNG): ${sx.res.length} ${sx.res.length === 1 ? 'resultaat' : 'resultaten'}` : sx.zin));
    if (sx.ok) sx.res.forEach((x, i) => k.appendChild(el('div', 'klein', `[S${i + 1}] ${x.titel}${x.tekst ? ` · ${x.tekst}` : ''} · ${x.url}`)));   // platte tekst
    uit.appendChild(k);
  }
  async function hoekZoek() {
    if (!zoeker) return;
    const vraag = $('hoekZoekVraag').value.trim();
    const soort = $('hoekZoekSoort').value;
    // 657: AI helpt aan = de AI kiest de bronnen zelf (de vier vaste, geen DDG, een bron zonder bereik valt af); uit = de eigen vinkjes.
    const bronnen = (hoekAiHelpt() && soort !== 'fotos') ? window.Hoek.aiBronnenBeschikbaar(hoekAiBeschikbaar) : window.Hoek.gekozenBronnen(hoekVinkjes(), soort);
    const stand = $('hoekZoekStand'); const uit = $('hoekZoekUitslag');
    if (!vraag) { stand.textContent = 'Typ eerst een zoekvraag.'; return; }
    if (volLokaal()) { stand.textContent = 'Vol lokaal staat aan: zoeken op internet doe ik nu niet.'; return; }
    if (!bronnen.length) { stand.textContent = 'Geen bron aangevinkt, dus ik vraag niets.'; return; }
    const tels = hoekTelefoons();
    // 678 (21 nov, eigenaar: "de privé-zoekhoek met SearXNG lokaal"): staat er een EIGEN SearXNG op een privé-adres (op deze computer of het
    // eigen wifi), dan zoekt die mee als extra bron -- ook als er geen telefoon bereikbaar is. Veronica praat dan alleen met die eigen machine;
    // het internet benadert SearXNG zelf. Platte tekst, genummerd, en een bron zonder privé-adres wordt niet eens gevraagd (SearxBron).
    const searx = hoekSearx(vraag);
    if (!tels.length) {
      const sx = await searx;
      if (!sx) { stand.textContent = 'Geen telefoon bereikbaar en geen eigen zoekmachine. Veronica haalt zelf niets van internet: alleen de telefoons of je eigen SearXNG zoeken.'; return; }
      uit.replaceChildren(); hoekSearxToon(uit, sx);
      stand.textContent = sx.ok ? 'Gezocht met je eigen zoekmachine (geen telefoon bereikbaar).' : sx.zin;
      return;
    }
    stand.textContent = 'Bezig...';
    let r = null;
    const nr = StopV.n; const gestopt = () => nr !== StopV.n;   // 678/678
    // 656: de gezamenlijke zoekbalk VOEGT SAMEN -- elke telefoon doet een deelvraag (RRF per adres, §655) en haalt met zijn eigen model de
    // kern eruit; daarna schrijft de F8 (als die er is) één antwoord met bronnummers. naUitslag laat elke telefoon zijn kern maken.
    try { r = await zoeker.zoekStapel(vraag, { soort, bronnen, telefoons: tels, stop: gestopt, naUitslag: onderzoekKern(vraag, gestopt), opStap: (x) => { if (!gestopt()) zoekwandStap('gewoon', x); } }); } catch (e) { r = null; }
    if (gestopt()) { uit.replaceChildren(); stand.textContent = 'Gestopt.'; return; }
    uit.replaceChildren();
    const sxNa = await searx; if (sxNa) hoekSearxToon(uit, sxNa);
    if (!r || !r.ok) { stand.textContent = (r && r.zin) || 'Zoeken lukte niet.'; return; }
    stand.textContent = `${r.uitslagen.length} ${r.uitslagen.length === 1 ? 'vraag' : 'vragen'} klaar.`;
    for (const x of r.uitslagen) {
      const u = x.uitslag || {}; const k2 = x.kern || null;
      const k = el('div', 'zoekRes');
      k.appendChild(el('b', '', `${x.term}: ${u.ok ? `${u.aantal} ${u.aantal === 1 ? 'resultaat' : 'resultaten'}` : (u.zin || 'niet gelukt')} · door ${x.telefoon}`));
      if (k2 && k2.ok && k2.tekst) k.appendChild(el('div', '', `Kern${k2.telefoon ? ` (model op ${k2.telefoon})` : ''}: ${k2.tekst}`));
      (u.samengevoegd || []).slice(0, 5).forEach((res, i) => k.appendChild(el('div', 'klein', `[${i + 1}] ${res.titel} · ${res.bronnen.join(', ')} · ${res.url}`)));   // platte tekst, genummerd
      uit.appendChild(k);
    }
    // 656: ÉÉN antwoord bovenaan, met bronnummers, geschreven door de F8 als die bereikbaar is (anders het sterkste rek-model). De F8
    // SCHRIJFT alleen (rekenklus) -- hij wordt nooit bestuurd. Lukt de F8 niet, dan valt het terug op een telefoon over het eigen wifi.
    const kernen = r.uitslagen.filter((x) => x.kern && x.kern.ok && x.kern.tekst).map((x) => ({ telefoon: (x.kern && x.kern.telefoon) || x.telefoon, tekst: x.kern.tekst }));
    if (kernen.length >= 2) {
      const kop = el('div', 'zoekRes'); kop.appendChild(el('b', '', "Veronica's antwoord (alles samengevoegd, met bronnummers)"));
      const regel = el('div', '', 'Ik laat het slimme brein de antwoorden samenvoegen tot één antwoord…'); kop.appendChild(regel);
      uit.prepend(kop);
      const f8 = f8Schrijver();
      const kandidaten = f8 ? [f8].concat(tels) : tels;
      const terugval = tels.find((t) => !t.brief) || tels[0] || null;
      let tel = window.VeronicaZoek.kiesSamenvoeger(kandidaten) || terugval;
      const tekst = window.VeronicaZoek.samenvoegTekst(vraag, kernen);
      let s = { ok: false, zin: 'Geen telefoon om samen te voegen.' };
      try { s = tel && !gestopt() ? await schrijfSamenvoeging(tel, tekst, gestopt) : s; } catch (e) { s = { ok: false, zin: 'Samenvoegen lukte niet.' }; }
      if ((!s || !s.ok || !s.tekst) && tel && tel.f8 && terugval && !gestopt()) { tel = terugval; try { s = await schrijfSamenvoeging(tel, tekst, gestopt); } catch (e) { s = { ok: false, zin: 'Samenvoegen lukte niet.' }; } }
      if (gestopt()) regel.textContent = 'Gestopt.';
      else if (s && s.ok && s.tekst) regel.textContent = `${s.tekst}${s.telefoon ? ` (samengevoegd door ${s.telefoon})` : ''}`;
      else { regel.className = 'klein'; regel.textContent = `${(s && s.zin) || 'Samenvoegen lukte niet.'} De losse antwoorden staan hieronder.`; }
    }
  }
  function hoekAansluiten() {
    if (!$('hoekPagina') || !window.Hoek) return;
    $('hoekNoodstop').addEventListener('click', () => { noodstop(); tekenHoek(); });
    $('hoekStop').addEventListener('click', () => { if (S.aan) zetPantser(false); tekenHoek(); });
    $('hoekAllesUit').addEventListener('click', () => { hoekAllesUit().then(tekenHoek); });
    $('hoekVolLokaal').addEventListener('click', () => { zetVolLokaal(!volLokaal()); tekenHoek(); });
    $('hoekTerug').addEventListener('click', () => { location.hash = ''; });
    $('hoekZoekKnop').addEventListener('click', () => { hoekZoek(); });
    if ($('hoekAiHelpt')) $('hoekAiHelpt').addEventListener('click', () => { zetHoekAiHelpt(!hoekAiHelpt()); tekenHoek(); });
    $('hoekZoekSoort').addEventListener('change', tekenHoek);
    $('hoekBronnen').addEventListener('change', (e) => {
      const b = e.target && e.target.dataset && e.target.dataset.hoekBron;
      if (!b) return;
      const v = new Set(hoekVinkjes());
      if (e.target.checked) v.add(b); else v.delete(b);
      HoekV.vinkjes = window.Hoek.BRONNEN_ALGEMEEN.filter((x) => v.has(x));
      try { localStorage.setItem('veronica-hoek-bronnen', JSON.stringify(HoekV.vinkjes)); } catch (e2) { /* alleen voor nu */ }
    });
    $('hoekModellen').addEventListener('click', async (e) => {
      const id = e.target && e.target.dataset && e.target.dataset.hoekModel;
      if (!id) return;
      const k = hoekKaarten().find((x) => x.id === id);
      const v = window.Hoek.modelWisselVraag(k);
      if (v && !(await vraagJa(v, 'Ja, wissel toch'))) return;
      const t = S.telefoons.find((x) => x.id === id);
      openInstel(id, t ? t.adres : '');
    });
    $('hoekRail').addEventListener('click', (e) => {
      const z = e.target && e.target.dataset && e.target.dataset.hoekZone;
      if (!z) return;
      for (const b of $('hoekRail').querySelectorAll('button')) b.setAttribute('aria-current', String(b.dataset.hoekZone === z));
      const sec = $(`hoekZone-${z}`) || $('hoekVeilig');
      if (sec && sec.scrollIntoView) sec.scrollIntoView({ block: 'start' });
      // 678 (20 nov): stond de zone al in beeld, dan gebeurde er niets zichtbaars. Nu licht de gekozen zone even op.
      if (sec) { for (const x of document.querySelectorAll('.hoekZoneNu')) x.classList.remove('hoekZoneNu'); sec.classList.add('hoekZoneNu'); setTimeout(() => sec.classList.remove('hoekZoneNu'), 2500); }
    });
    // 678 (20 nov): de zoneknoppen (links, vast) lagen ONDER de vaste kop zodra de statuszin daar over twee regels liep: niet te raken. De
    // rij begint nu altijd net onder de kop (gemeten), en de zones schuiven er niet meer achter.
    const hoekRailPlek = () => {
      const kop = $('hoekVeilig'); const rail = $('hoekRail'); if (!kop || !rail) return;
      const breed = window.matchMedia ? !window.matchMedia('(max-width: 899px)').matches : true;
      const h = Math.ceil(kop.getBoundingClientRect().height);
      rail.style.top = breed && h ? `${h + 8}px` : '';
      document.documentElement.style.setProperty('--hoekKop', `${h}px`);
    };
    HoekV.railPlek = hoekRailPlek;
    try { if (window.ResizeObserver) new ResizeObserver(hoekRailPlek).observe($('hoekVeilig')); } catch (e) { /* dan bij elke tekenbeurt */ }
    window.addEventListener('resize', hoekRailPlek);
    window.addEventListener('hashchange', hoekVolgHash);
    hoekVolgHash();
  }

  // ===================================================================
  // 659: HET REK OP HET PRIVÉ-HOEK-TABBLAD ZELF. De rektelefoons komen VANZELF in de hoek: ze komen uit de hartslag (HB.per), dus ook op
  // het gastnetwerk waar ze niet rechtstreeks over het wifi te bereiken zijn. Bovenaan hun scherm/status, daaronder per telefoon de
  // zoekbron en het model, de gezamenlijke zoekbalk en de schakelaar "AI helpt". De live VIDEO is de schermenwand (USB, op de Chromebook).
  // De F8 en een bank-/kluis-telefoon zijn ALLEEN KIJKEN (aiMagBesturen); besturen gaat nooit vanzelf en nooit zonder een ja.
  // ===================================================================
  const PriveRekV = { tik: null, bron: null };
  function priveRekBron() {
    if (PriveRekV.bron) return PriveRekV.bron;
    try { PriveRekV.bron = JSON.parse(localStorage.getItem('veronica-rek-bron') || '{}') || {}; } catch (e) { PriveRekV.bron = {}; }
    return PriveRekV.bron;
  }
  function zetPriveRekBron(id, bron) {
    const m = priveRekBron(); m[id] = bron;
    try { localStorage.setItem('veronica-rek-bron', JSON.stringify(m)); } catch (e) { /* alleen voor nu */ }
  }
  function priveRekTeken() {
    if (!$('priveRek') || !window.Hoek) return;
    const H = window.Hoek;
    const aiAan = hoekAiHelpt();
    // 659b (Cowork-fix): de hoek leest de telefoons NET ALS Live -- uit S.telefoons ∪ HB.per, met de ECHTE verbindingsstatus
    // (staat(adres).bereikbaar over het eigen wifi) EN de hartslag. Zo telt een F8 die rechtstreeks over wifi verbonden is óók als
    // "in de hoek", precies zoals op Live (eerder las de hoek alleen de hartslag en zei dan "geen hartslag").
    const tijd = nu();
    // ÉÉN telefoon = één regel: dedupe op toestel-id. Een telefoon in S.telefoons (die Veronica over het wifi kent) en dezelfde in de
    // hartslag (HB.per) is dezelfde telefoon -- nooit dubbel.
    const perId = new Map();
    for (const t of S.telefoons) {
      const hv = (t.id && HB.per[t.id]) || hartslagVoorAdres(t.adres) || null;
      perId.set(t.id || t.adres, { naam: t.naam, adres: t.adres, hv, t });
    }
    for (const h of Object.values(HB.per || {})) {
      if (h && h.id && !perId.has(h.id) && !S.telefoons.some((t) => t.id === h.id)) perId.set(h.id, { naam: h.naam || 'Een telefoon', adres: null, hv: h, t: null });
    }
    const lijst = [...perId.values()];
    const bron = priveRekBron();
    let live = 0;
    const tegels = lijst.map((x) => {
      const sleutel = (x.hv && x.hv.id) || x.adres || x.naam;
      const hv = x.hv;
      const direct = x.adres ? staat(x.adres).bereikbaar === true : false;
      const bezigNu = x.adres ? staat(x.adres).bezig === true : false;
      const versHart = !!(hv && typeof hv.t === 'number' && tijd - hv.t <= K.HARTSLAG_VERS_MS);
      const aan = direct || versHart;
      if (aan) live += 1;
      const m = hv && hv.motor && typeof hv.motor === 'object' ? hv.motor : null;
      const model = (m && m.model) || null;
      const woord = direct ? (bezigNu ? '⚙️ rekent nu' : '✅ verbonden over wifi')
        : versHart ? (m && m.aan ? (m.klaar ? '✅ klaar' : '⏳ laadt model') : '⏻ motor uit')
          : '❓ geen hartslag';
      const naam = x.naam || (hv && hv.naam) || 'Een telefoon';
      const f8 = /(^|[^a-z])f8([^a-z]|$)/i.test(String(naam));
      const mag = H.aiMagBesturen({ id: sleutel, naam, dagelijks: !!(hv && hv.dagelijks) });
      const regel = [
        hv && typeof hv.accu === 'number' ? `accu ${hv.accu}%${hv.laadt ? ' (laadt)' : ''}` : 'accu onbekend',
        hv && typeof hv.temp === 'number' ? `${String(hv.temp).replace('.', ',')} °C` : 'warmte onbekend',
      ].join(' · ');
      const d = el('div', `hoekKaart stand-${aan ? 'klaar' : 'stil'}`); d.dataset.sleutel = sleutel;
      d.append(el('h3', '', `${naam}${(f8 || !mag) ? ' · alleen kijken' : ''}`), el('p', 'hoekWoord', woord), el('p', 'klein', regel));
      const kb = el('div', 'klein');
      const sel = document.createElement('select'); sel.dataset.rekBron = sleutel; sel.disabled = aiAan;
      for (const b of H.AI_BRONNEN) { const o = document.createElement('option'); o.value = b; o.textContent = H.AI_BRON_NAAM[b] || b; if ((bron[sleutel] || 'wikipedia') === b) o.selected = true; sel.appendChild(o); }
      kb.append(document.createTextNode('Zoekbron: '), sel);
      d.appendChild(kb);
      const mdl = el('p', 'klein', `Model: ${model || 'onbekend'}`);
      if (!f8 && x.adres) { const mb = document.createElement('button'); mb.type = 'button'; mb.textContent = 'Model wisselen'; mb.dataset.rekModel = x.adres; mdl.append(' ', mb); }
      d.appendChild(mdl);
      return d;
    });
    if ($('priveRekStatus')) $('priveRekStatus').textContent = lijst.length
      ? `${live} van ${lijst.length} ${lijst.length === 1 ? 'telefoon' : 'telefoons'} van het rek bereikbaar · AI helpt ${aiAan ? 'AAN' : 'UIT'}`   // 678 (20 nov): "in de hoek" betekende hier iets anders dan drie regels lager (een privé-sleutel); nu zegt elke teller wat hij telt
      : 'Nog geen telefoon in beeld. Zodra een rektelefoon verschijnt (wifi of hartslag), staat hij hier vanzelf.';
    morphKinderen($('priveRekWand'), tegels.length ? tegels : [el('p', 'eerlijk', 'Nog geen telefoon in beeld.')]);
    if ($('priveRekAiHelpt')) { $('priveRekAiHelpt').textContent = `AI helpt: ${aiAan ? 'AAN' : 'UIT'}`; $('priveRekAiHelpt').setAttribute('aria-pressed', String(aiAan)); }
    if ($('priveRekAiPlan')) {
      const plan = aiAan ? H.aiPlan(priveRekTelefoons(), hoekAiBeschikbaar, { metF8: f8EigenAan() }) : [];
      $('priveRekAiPlan').textContent = aiAan ? (plan.length ? `De AI kiest: ${H.aiPlanZin(plan)}. ${hoekF8Zin()} Je kunt altijd overnemen.` : 'AI helpt staat aan, maar er is nog geen telefoon in de hoek om mee te zoeken.') : '';
    }
  }
  // 678/726: de gezamenlijke zoekbalk gaat net als het privé-onderzoek alleen over het eigen wifi: nooit een brief-telefoon (relay of ntfy).
  const priveRekTelefoons = () => hoekTelefoons().filter((t) => !t.brief);
  async function priveRekZoek() {
    if (!zoeker) return;
    const vraag = $('priveRekZoekVraag').value.trim();
    const stand = $('priveRekZoekStand'); const uit = $('priveRekZoekUitslag');
    if (!vraag) { stand.textContent = 'Typ eerst een zoekvraag.'; return; }
    if (volLokaal()) { stand.textContent = 'Vol lokaal staat aan: zoeken op internet doe ik nu niet.'; return; }
    const foto = fotoWens(vraag);   // 678/100: foto's = de browser van elke telefoon, met de schermen naast elkaar
    if (foto) { await surfAlle(vraag, foto); return; }
    const tels = priveRekTelefoons();
    if (!tels.length) { uit.replaceChildren(); stand.textContent = hoekTelefoons().length ? 'Ik zoek in de hoek alleen over je eigen wifi. Er is niets verstuurd.' : `${GEEN_TELEFOON_ZIN} Er is niets verstuurd.`; return; }
    // AI helpt aan = de AI kiest de bronnen (de vier vaste, geen DDG); uit = de per-telefoon gekozen zoekbronnen, anders alles.
    const bronMap = priveRekBron();
    const gekozen = [...new Set(Object.values(bronMap).filter(Boolean))];   // de gekozen zoekmachines; de stapel verdeelt ze over de telefoons
    const bronnen = hoekAiHelpt() ? window.Hoek.aiBronnenBeschikbaar(hoekAiBeschikbaar) : (gekozen.length ? gekozen : window.Hoek.AI_BRONNEN.filter(hoekAiBeschikbaar));
    stand.textContent = 'Bezig...';
    let r = null;
    const nr = StopV.n; const w = HoekWegV.n; const gestopt = () => nr !== StopV.n || w !== HoekWegV.n;   // 678/678, 678/736
    try { r = await zoeker.zoekStapel(vraag, { prive: true, bronnen, telefoons: tels, stop: gestopt, naUitslag: onderzoekKern(vraag, gestopt), opStap: (x) => { if (!gestopt()) zoekwandStap('prive', x); } }); } catch (e) { r = null; }
    if (w !== HoekWegV.n) return;   // 678/736: uit de hoek: niets meer in beeld
    if (gestopt()) { uit.replaceChildren(); stand.textContent = 'Gestopt.'; return; }
    uit.replaceChildren();
    if (!r || !r.ok) { stand.textContent = (r && r.zin) || 'Zoeken lukte niet.'; return; }
    stand.textContent = `${r.uitslagen.length} ${r.uitslagen.length === 1 ? 'vraag' : 'vragen'} klaar.`;
    // 678 (20 nov, "0 resultaten" zonder uitleg): komt er nergens iets terug, dan staat erbij WAAROM dat het meest waarschijnlijk is -- een telefoon
    // met een andere rij-code neemt de zoekvraag niet aan (en krijgt dan meteen de goede code), anders gaven de bronnen zelf niets.
    if (!r.uitslagen.some((x) => x.uitslag && x.uitslag.ok && x.uitslag.aantal > 0)) {
      const hind = vraagHindernis();
      stand.textContent = hind ? `Geen resultaten: ${hind}` : 'Geen resultaten: de telefoons kregen van geen enkele bron iets terug op deze woorden. Probeer het met andere woorden, of kijk of de telefoons internet hebben.';
    }
    for (const x of r.uitslagen) {
      const u = x.uitslag || {}; const k2 = x.kern || null;
      const kaart = el('div', 'zoekRes');
      kaart.appendChild(el('b', '', `${x.term}: ${u.ok ? `${u.aantal} ${u.aantal === 1 ? 'resultaat' : 'resultaten'}` : (u.zin || 'niet gelukt')} · door ${x.telefoon}`));
      if (k2 && k2.ok && k2.tekst) kaart.appendChild(el('div', '', `Kern${k2.telefoon ? ` (model op ${k2.telefoon})` : ''}: ${k2.tekst}`));
      (u.samengevoegd || []).slice(0, 5).forEach((res, i) => kaart.appendChild(el('div', 'klein', `[${i + 1}] ${res.titel} · ${res.bronnen.join(', ')} · ${res.url}`)));
      uit.appendChild(kaart);
    }
    // één antwoord bovenaan met bronnummers, geschreven door de F8 als die er is (656).
    const kernen = r.uitslagen.filter((x) => x.kern && x.kern.ok && x.kern.tekst).map((x) => ({ telefoon: (x.kern && x.kern.telefoon) || x.telefoon, tekst: x.kern.tekst }));
    if (kernen.length >= 2) {
      const kop = el('div', 'zoekRes'); kop.appendChild(el('b', '', "Veronica's antwoord (alles samengevoegd, met bronnummers)"));
      const regel = el('div', '', 'Ik laat het slimme brein de antwoorden samenvoegen…'); kop.appendChild(regel); uit.prepend(kop);
      const f8 = f8Schrijver(); const kandidaten = f8 && !f8.brief ? [f8].concat(tels) : tels;
      const terugval = tels[0] || null;
      let tel = window.VeronicaZoek.kiesSamenvoeger(kandidaten) || terugval;
      const tekst = window.VeronicaZoek.samenvoegTekst(vraag, kernen);
      let s = { ok: false, zin: 'Geen telefoon om samen te voegen.' };
      try { s = tel && !gestopt() ? await schrijfSamenvoeging(tel, tekst, gestopt) : s; } catch (e) { s = { ok: false, zin: 'Samenvoegen lukte niet.' }; }
      if ((!s || !s.ok || !s.tekst) && tel && tel.f8 && terugval && !gestopt()) { tel = terugval; try { s = await schrijfSamenvoeging(tel, tekst, gestopt); } catch (e) { s = { ok: false, zin: 'Samenvoegen lukte niet.' }; } }
      if (gestopt()) regel.textContent = 'Gestopt.';
      else if (s && s.ok && s.tekst) regel.textContent = `${s.tekst}${s.telefoon ? ` (samengevoegd door ${s.telefoon})` : ''}`;
      else { regel.className = 'klein'; regel.textContent = `${(s && s.zin) || 'Samenvoegen lukte niet.'} De losse antwoorden staan hieronder.`; }
    }
  }
  function priveRekAansluiten() {
    if (!$('priveRek')) return;
    for (const soort of ['input', 'click', 'keydown']) $('scherm-prive').addEventListener(soort, () => { if (PriveUi) PriveUi.raak(); });   // 678/736: bezig = niet vanzelf dicht
    $('priveRekZoekKnop').addEventListener('click', () => { priveRekZoek(); });
    $('priveRekAiHelpt').addEventListener('click', () => { zetHoekAiHelpt(!hoekAiHelpt()); priveRekTeken(); });
    $('priveRekWand').addEventListener('change', (e) => { const id = e.target && e.target.dataset && e.target.dataset.rekBron; if (id) zetPriveRekBron(id, e.target.value); });
    $('priveRekWand').addEventListener('click', (e) => {
      const adres = e.target && e.target.dataset && e.target.dataset.rekModel; if (!adres) return;
      const t = S.telefoons.find((x) => x.adres === adres); openInstel(t ? t.id : adres, adres);
    });
    if ($('surfAan')) $('surfAan').addEventListener('click', () => { surfSchakel(true); });
    if ($('surfUit')) $('surfUit').addEventListener('click', () => { surfSchakel(false); });
    if ($('surfZoek')) $('surfZoek').addEventListener('click', () => { surfZoek($('surfWens').value); });
    if ($('surfWens')) $('surfWens').addEventListener('keydown', (e) => { if (e.key === 'Enter') surfZoek($('surfWens').value); });
    if ($('priveRekSchermKnop')) $('priveRekSchermKnop').addEventListener('click', () => {
      const f = $('priveRekWandFrame'); if (!f) return;
      const open = f.hidden; priveRekSchermen(open);
      // 678 (20 nov, "de wand blijft leeg"): de rektelefoons hangen aan ARTEMIS (adb), dus Chrome ziet ze hier niet via USB. Dat staat er nu bij.
      if ($('priveRekSchermStand')) $('priveRekSchermStand').textContent = !open ? '' : artemisGebruikt()
        ? 'Dit vak blijft leeg voor de rektelefoons: die hangen aan ARTEMIS. Hun schermen staan in de schermenwand van het rek (de knop "Open de schermenwand van het rek"). "Telefoon toevoegen" in dit vak werkt alleen voor een telefoon die met een eigen kabel rechtstreeks aan deze computer hangt.'
        : 'Tik in het vak op "Telefoon toevoegen" en kies de telefoon die met de kabel aan deze computer hangt.';
    });
    if ($('priveRekArtemisWand')) {
      $('priveRekArtemisWand').hidden = !artemisGebruikt();
      $('priveRekArtemisWand').addEventListener('click', async () => {
        const st = $('priveRekSchermStand');
        const ab = new AbortController(); const klok = setTimeout(() => ab.abort(), 2500);
        let draait = false;
        try { await fetch(ARTEMIS_ADRES, { mode: 'no-cors', cache: 'no-store', signal: ab.signal }); draait = true; } catch (e) { draait = false; } finally { clearTimeout(klok); }
        if (!draait) { if (st) st.textContent = 'ARTEMIS antwoordt niet op deze computer, dus de schermenwand van het rek is nu niet te openen. Meestal staat Linux uit: open één keer de Terminal-app, dan start ARTEMIS vanzelf.'; return; }
        try { window.open(ARTEMIS_ADRES + 'wand', '_blank', 'noopener'); } catch (e) { /* de zin hieronder zegt waar hij staat */ }
        if (st) st.textContent = 'De schermenwand van het rek is geopend in een nieuw tabblad (kijken en bedienen; nooit de dagelijkse telefoon, nooit bank- of kluis-apps).';
      });
    }
  }

  // ===================================================================
  // 662: DE VERBINDINGSDOKTER, aangesloten op de leider-kant. Elke meetronde (~elke minuut) kijkt hij per telefoon, lost de bekende dingen
  // zelf op met de BESTAANDE veilige functies (herstelZoek, bijwerkNuVoor -- dezelfde die de app toch al gebruikt), schrijft elke oplossing
  // in het kennisboek, en toont ÉÉN regel op Live als er echt een tik of kabel van de eigenaar nodig is. verbindingsdokter.js is het brein.
  // ===================================================================
  // 665: netwisselTot = tot wanneer we een wifi-wissel als "vers" behandelen (dan zoekt de dokter de telefoons VANZELF opnieuw en
  // vraagt hij NOOIT om een kabel). laatsteNet = de /24('s) van ons eigen wifi de vorige ronde, om een wissel te merken.
  const DokterV = { gefixt: {}, regel: '', netwisselTot: 0, laatsteNet: null };
  const NETWISSEL_VENSTER_MS = 300000;   // vijf minuten na een wissel "net nieuw"
  // Merkt een wifi-wissel aan de /24 van ons eigen wifi (VQ.eigen). De vorige /24 staat in localStorage, zodat een wissel die
  // samenvalt met een herlaadbeurt (Chromebook dichtklappen -> verhuizen -> openen) OOK gemerkt wordt: na het openen is de /24
  // anders dan die van de vorige plek. Alleen een ECHT andere, niet-lege /24 opent het venster; geen /24 bekend = niets doen
  // (geen vals venster bij het opstarten of in een test zonder thuisadres).
  function merkNetwissel() {
    let fp = '';
    try { fp = (VQ.eigen || []).map(K.netVan).filter(Boolean).sort().join(','); } catch (e) { fp = ''; }
    if (!fp) return;
    if (DokterV.laatsteNet === null) { try { DokterV.laatsteNet = localStorage.getItem('veronica-laatste-net'); } catch (e) { /* geen opslag */ } }
    if (DokterV.laatsteNet && fp !== DokterV.laatsteNet) DokterV.netwisselTot = nu() + NETWISSEL_VENSTER_MS;
    DokterV.laatsteNet = fp;
    try { localStorage.setItem('veronica-laatste-net', fp); } catch (e) { /* geen opslag */ }
  }
  function dokterInputs() {
    const tijd = nu();
    const perId = new Map();
    for (const t of S.telefoons) { const hv = (t.id && HB.per[t.id]) || hartslagVoorAdres(t.adres) || null; perId.set(t.id || t.adres, { t, hv, naam: t.naam, adres: t.adres, id: t.id }); }
    for (const h of Object.values(HB.per || {})) if (h && h.id && !perId.has(h.id) && !S.telefoons.some((t) => t.id === h.id)) perId.set(h.id, { t: null, hv: h, naam: h.naam || 'Een telefoon', adres: null, id: h.id });
    return [...perId.values()].map((x) => {
      const hv = x.hv;
      // 678 (23 nov): ook een JARVIS die net rechtstreeks antwoordde (zoekronde, SpookV) telt als direct -- de tegel deed dat al, de dokter niet
      const recentDirect = (a) => !!(a && SpookV.laatst[a] && tijd - SpookV.laatst[a] < 3 * 60 * 1000);
      const direct = (x.adres ? staat(x.adres).bereikbaar === true : false) || recentDirect(x.t && x.t.jarvis) || recentDirect(x.adres);
      const versHart = !!(hv && typeof hv.t === 'number' && tijd - hv.t <= K.HARTSLAG_VERS_MS);
      // "recent levend" = het laatst over het wifi gezien in het laatste half uur (meet(adres).gezien). Alleen dan is "stil" een echt
      // probleem; een telefoon die normaal weg is (bij de schoonouders) mag niet gaan zeuren om een kabel.
      const gezien = x.adres ? (meet(x.adres).gezien || 0) : 0;
      const recentLevend = direct || versHart || (gezien && tijd - gezien < 1800000);
      // 678 (23 nov): ziet ARTEMIS hem via adb, dan geeft hij WEL teken van leven (ook als JARVIS zich niet meldt) -- niet "open JARVIS" roepen
      const artemis = !!artemisZiet(x.id || (hv && hv.id));
      return { id: x.id, naam: x.naam, adres: x.adres, gekoppeld: !!x.t, direct, versHart, artemis, versie: hv && hv.versie, recentLevend: recentLevend || artemis };
    });
  }
  function dokterStand() {
    if (!window.VerbindingsDokter) return { perTelefoon: [], regel: '' };
    const D = window.VerbindingsDokter;
    const nieuwste = K.JARVIS_NIEUWSTE;
    const wifiGewisseld = nu() < DokterV.netwisselTot;   // 665: net gewisseld -> zelf opnieuw zoeken, geen kabel vragen
    const inputs = dokterInputs();
    const perTelefoon = inputs.map((inp) => {
      let problemen = D.diagnose(inp, { nieuwste, wifiGewisseld });
      // een mensregel (tik/kabel) alleen voor een GEKOPPELDE telefoon die recent nog leefde -- anders geen gezeur
      if (!inp.gekoppeld || !inp.recentLevend) problemen = problemen.filter((p) => p.ernst !== 'mens');
      return { naam: inp.naam, id: inp.id, direct: inp.direct, problemen };
    });
    // 666: fleet-stand voor de ene regel. gekoppeld = telefoons die bij de rij horen; bereikbaar = nu direct of met een verse
    // hartslag. Alles gekoppeld maar niets bereikbaar (typisch vlak na een verhuizing) -> de dokter geeft tóch een regel.
    const gekoppeld = inputs.filter((i) => i.gekoppeld).length;
    const bereikbaar = inputs.filter((i) => i.direct || i.versHart || i.artemis).length;
    const nietsBereikbaar = gekoppeld > 0 && bereikbaar === 0;
    // 666: kan Veronica de telefoons überhaupt HOREN? De brievenbus én de relay lopen over het geheime ntfy-onderwerp, los van het
    // wifi. Geen onderwerp -> op geen enkel netwerk te horen; "Vol lokaal" aan -> ik mag niet naar buiten. Dat moet de regel eerlijk zeggen.
    let luisterReden = '';
    try { if (volLokaal()) luisterReden = 'vol-lokaal'; else if (!(S.ntfy && S.ntfy.onderwerp)) luisterReden = 'geen-onderwerp'; } catch (e) { luisterReden = ''; }
    // 667: welke GEKOPPELDE telefoons ontbreken nu (geen directe verbinding en geen verse hartslag)? Zo kan de dokter ze bij naam
    // noemen als een deel wel terug is -- precies het geval na een verhuizing waar één telefoon zich al meldt en de rest nog niet.
    const ontbrekend = inputs.filter((i) => i.gekoppeld && !(i.direct || i.versHart || i.artemis)).map((i) => i.naam).filter(Boolean);
    return { perTelefoon, nietsBereikbaar, gekoppeld, bereikbaar, ontbrekend, regel: D.eenRegelVoorEigenaar(perTelefoon, { gekoppeld, bereikbaar, wifiGewisseld, luisterReden, ontbrekend }) };
  }
  function dokterKennis(regel) {
    try { const l = JSON.parse(localStorage.getItem('veronica-kennisboek') || '[]'); l.push(regel); localStorage.setItem('veronica-kennisboek', JSON.stringify(l.slice(-60))); } catch (e) { /* een gemak */ }
    if (typeof fennaLangSchrijf === 'function') { try { fennaLangSchrijf('kennis', { tekst: regel.zin }).catch(() => {}); } catch (e) { /* best effort */ } }
  }
  let dokterZoekT = 0;
  function verbindingsdokterTik() {
    if (!window.VerbindingsDokter || !$('dokterRegel')) return;
    const D = window.VerbindingsDokter;
    merkNetwissel();   // 665: een ander eigen /24 dan vorige ronde opent het wifi-wissel-venster (zelf zoeken, geen kabel vragen)
    const stand = dokterStand();
    // de bekende, VEILIGE fixes zelf aanzetten (dezelfde die de app toch al doet) + in het kennisboek schrijven, één keer per telefoon+code
    let herstelNodig = false;
    for (const p of stand.perTelefoon) {
      for (const d of p.problemen) {
        if (d.ernst !== 'auto') continue;
        const sleutel = `${p.id}|${d.code}`;
        if (DokterV.gefixt[sleutel] && nu() - DokterV.gefixt[sleutel] < 600000) continue;   // niet vaker dan eens per 10 min
        DokterV.gefixt[sleutel] = nu();
        dokterKennis(D.kennisregel(p.naam, d.fix, nu()));
        if (d.fix === 'bijwerken-klaarzetten' && p.id) { try { bijwerkNuVoor(p.id); } catch (e) { /* app doet dit toch al */ } }
        if (d.fix === 'postbus-opnieuw' || d.code === 'wifi-gewisseld' || d.code === 'mobiel-adres') herstelNodig = true;
      }
    }
    // 666: zolang er NIETS bereikbaar is (bv. vlak na een verhuizing, ook als het 5-minuten-venster van de wifi-wissel al dicht is),
    // blijft de dokter de telefoons zelf opnieuw zoeken op de gangbare thuisnetten -- zo vindt hij ze zodra ze op het nieuwe wifi komen.
    if (stand.nietsBereikbaar) herstelNodig = true;
    // 667: net van wifi gewisseld EN nog niet alles terug -> VAKER zoeken (elke 45 s i.p.v. 3 min). Zo vindt Veronica een telefoon
    // die net op het nieuwe wifi komt binnen een minuut rechtstreeks op haar eigen /24 (het directe pad, los van de JARVIS-versie
    // of de relay), in plaats van er tot drie minuten op te wachten. Alleen tijdens het wissel-venster, dus geen onnodig geroffel.
    const netGewisseld = nu() < DokterV.netwisselTot;
    if (netGewisseld && stand.bereikbaar < stand.gekoppeld) herstelNodig = true;
    const zoekInterval = (netGewisseld && stand.bereikbaar < stand.gekoppeld) ? 45000 : 180000;
    if (herstelNodig && nu() - dokterZoekT > zoekInterval) { dokterZoekT = nu(); try { herstelZoek(); } catch (e) { /* app doet dit toch al */ } }
    DokterV.regel = stand.regel;
    const el2 = $('dokterRegel');
    el2.hidden = !stand.regel;
    el2.textContent = stand.regel || '';
  }

  window.__veronica = { NachtV, stemVolume, hoekOpdracht, isHoekOpdracht, OpdrV, hoekLuister, luisterViaChrome, begrepenAls, altijdBewaak, oorNu, altijdWarm, LokV, LokUi, BeurtV, PiperV, StemRekV, lokTik, lokKnop, stemPauze, stemVerder, spreekLadder, tekenLokaalSpraak, snelDoe, vraagDoe, verwerkSpraak, HoofdV, VersieV, versieKijk, hardVerversen, versieZin, luisterStand, tekenLuisterStand, luisterStandTik, altijdEersteTik, zelfTest, zelfTestZin, StemlaagV, stemlaagDoe, stemlaagVoerUit, stemlaagKies, verdelerMeting, stemTijdenZin, zetVerdeler, telefoonActie, AltijdV, altijdStart, altijdStop, zetAltijd, altijdVerwerk, altijdRij, VraagV, verstaSamples, stilNu, stemPraatNu, GroetV, openingsGroet, tekenWie, zegWacht, PriveSchermV, priveSchermenRonde, slotZin, GesprekV, gesprekStuur, gesprekStand, F8PoortV, f8PoortNu, f8PoortKijk, fotoWens, surfAlle, SurfSchermV, surfSchermenStop, zichtbareTelefoons, rekStandenNu, SurfV, surfZoek, surfSchakel, surfTermen, surfPost, tekenRekOverzicht, rekInvoer, artemisRij, artemisZiet, BesluitV, RemV, nieuwsremDoorgeven, besluitenKijk, tekenBesluiten, SearxAutoV, searxVanzelf, hoekSearx, hoekSearxToon, DagRapV, dagrapportTik, dagrapportTelefoons, nlDagUur, Bijwerk, bijwerkTik, herlaadAlsRustig, StroomV, draai, priveBreinLaag, priveBreinTelefoons, priveMotor, priveRekSchermen, controleVolg, controleRegel, breinSleutel, breinKoppelUitAdres, leesVoor, voorleesZet, BreinV, breinHoudtMotorUit, rekVanzelfHart, breinTik, breinVraag, breinHoofd, hoofdTrap, geheugenVers, breinToestel, RekDokV, rekDokArtemis, rekDokFeiten, rekDokterDoe, rekDokActie, rekDokTik, tekenRekDok, rekRollenVanzelf, OorRekV, oorRekTik, oorRekKlaar, oorRekVersta, CascadeV, cascadeVraag, cascadeLog, HoekWand, hoekWandMount, hoekWandStop, RekAanw, tekenRekAanwezig, artemisRekKijk, rekTegelsBijwerken, Proef, priveRekTeken, priveRekZoek, PriveRekV, dokterStand, verbindingsdokterTik, DokterV, verbindingsmetingTik, verbindingsmetingZin, verbindingsmetingSamenvatting, MetingV, Slimmeet: (typeof window !== 'undefined' ? window.Slimmeet : null), zelftestKnoppen, zelftestKnoppenTekst, artemisKijk, lokaalZet, relayZet, gastBreinAdres, searxKijk, searxBasis, tekenRekKnop, tekenVorm, vormStand, HoekV, tekenHoek, hoekAllesUit, hoekZoek, hoekVolgHash, SpookV, spokenTik, volgZoekronde, directGezien, vanzelfTik, vereenvoudigTegel, HoofdV, meld, statusZin, tekenStatusRegel, lokaalStand, zetLokaalStand, tekenLokaalKeus, vraagDoe, vraagStatusTik, vraagStatusReden, HoofdVraag: HoofdV, startStop, ZoekwandV, zoekwandStap, tekenZoekwand, bijwerkNuVoor, heyZet, TrapV, trapDoe, trapTelefoons, trapKaartjesTeken, tekenTrap, KluisV, kluisHalen, kluisNachtTik, kluisSleutel, tekenKluis, AlleenL, zetAlleenLokaal, tekenAlleenLokaal, alleenLokaalZin, SlimV, slimVraag, slimTelefoons, meetFennaNu, slimMetingen, tekenSlim, AvV, avOpen, avAssemble, avKies, avTik, avStop, avVoorschouw, avLeden, tekenAvengers, LnaV, lnaLees, lnaVraag, tekenLna, lnaGeweigerd, LangV, fennaLangLaad, fennaLangSchrijf, langStand, FennaV, fennaSpreek, fennaTel, fennaMeting, tekenFennaMeting, GeheugenV, geheugenNu, kiesGeheugen, geheugenNachtTik, stemproefLaad, SP, kaartenUitHarten, NieuwHartV, onderzoekDoe, OnderzoekV, kernVanWifi, kernVanBrief, stemTik, stemTelefoon, PrivePostV, priveRijLaag, PriveMotorSleutel, PriveUiNu: () => PriveUi, GZ, gezondRegel, meetStekker, kiesStekkerNieuweRol, postbusVraag, postbusVraagKan, PostbusV, postbusDraai, postbusKan, postbusBasis, MeetV, meetuurVraag, wekMetLader, kiesHand, RelayV, roepViaRelay, geefRelay, relayStroom, artemisMeldStroom, ArtemisV, zetRelayAdres, PloegV, ploegStroom, ploegGeef, ploegKeur, tekenPloeg, lijnenPerId, regelExtra, vraagJa, vraagTekst, WensV, betekenisModelLaden, maakWerkerViaHart, BetekenisM, priveBetekenisLaag, kaartjeTerug, noodstopOpheffen, rekVanzelfHart, hotspotDownloadTik, HotspotV, NtfyRemV, RekV, rekVanzelf, rekWerkerMaken, rekAan, OM, neemOntmoetOver, ontmoetLevend, doorgeefNaarId, roepViaPostbus, legRijBrief, NtfyGeefV, geefNtfy, MotorHerstelV, motorHerstelNodig, herstelMotor, roepNaarId, VastV, plakMail, tekenVast, geefPostbusViaBrievenbus, InstV, openInstel, stuurInstel, instelUitPaneel, HB, hartslagRegel, roepViaBrievenbus, hartslagVoorAdres, HartAdresV, pasHartenToe, meterStand, KastV, kastTik, kaartjeDagTik, KaartjeL, kaartjeGegevens, kaartjeVerboden, tekenKaartje, Zandbak, maakZandbak, zandbakKlaar, tekenNieuwKoppel, stuurNieuwKoppel, NkV, vraagZelftest, plakVersCode, neemPostbusVers, geefVersAdres, toonVersQr, SamenV, tekenSamenwerken, stuurVoorstelOordeel, motorKandidaten, motorAlleAan, VolL, zetVolLokaal, tekenVolLokaal, volLokaal, NaleesV, tekenNalees, stuurNaleesOordeel, NtfyV, tekenNtfy, ntfyEersteProef, neemNachtlogOver, tekenNachtlog, LB, ledenStroom, ledenRegel, tekenVerslag, tekenVerbruik, zoekBlokStart, zoekGeheugenNu: () => zoekGeheugen, zoekTelefoons, zoekBriefTelefoons, zoekBriefStuur, StapelV, zoekStapelDoe, stapelTelefoons, tekenZoekUitslag, HZ, herstelZoek, verwerkGevonden, VQ, herstelQr, zetStilSinds: (t) => { stilSinds = t; }, NulS, startNulmeting, nulmetingUitslag: (adres) => (S.nulmeting[adres] || {}).uitslag || null, motorVanuitVeronica, poolStaat, poolStaten, pantserStand, meetSnelheid, zetBureau, brugTaak, magScherm, alleSchermen, schermWissel, schermTik, S_scherm: () => S.scherm, Kluis, UpdV, neemUpdateSleutelOver, tekenUpdatePlek, Spr, spreek, luister, micStand, stilTijdNu, verwerkSpraak, transcribeer, naarWav, naarMono16k, SttM, luisterModelLaden, luisterModelZin, transcribeerLokaal, statusNu, antwoordTik, handenvrijTik, zetHandenvrij, Hv, tekenSpraak, Wand, zetWand, wandTik, roepOp, waarschuw, NtS, rondvragen, kernNu, meetKern, vraagWakker, wisselKarakter, S, K, meetRonde, werkTik, thuisOffline, ThuisV, NetStand, zetPantser, vervang, vergeetTelefoon, noodstop, voegTakenToe, koppelMetQrTekst, bewaarLijst, Opslag, tekenLive, testTelefoon, tekenTakenverdeling, takenTelefoons, leesTakenKeuzes };
  Object.defineProperty(window.__veronica, 'PriveUi', { get: () => PriveUi });   // 466: voor de test
  start();
}());
