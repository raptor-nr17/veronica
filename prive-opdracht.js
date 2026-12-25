// ===================================================================
// 678/653f: DE ZOEKOPDRACHT VAN DE PRIVÉ-HOEK -- welke telefoon, welke zoekmachine, welke woorden. Geen scherm, netwerk of opslag.
// ===================================================================
//
// De eigenaar zegt of typt wat hij gezocht wil hebben. De code leest gewone zinnen zelf; alleen als dat niet lukt mag het lokale
// brein er een lijstje van maken. Alles gaat door dezelfde nakijk (keur): de telefoon staat op de lijst en is nooit de F8, de machine
// staat op de vaste lijst, Google alleen als hij het woord zelf zegt, en elk zoekwoord staat in zijn eigen zin.
(function (wortel, fabriek) {
  if (typeof module === 'object' && module.exports) module.exports = fabriek();
  else wortel.PriveOpdracht = fabriek();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MACHINES = Object.freeze({ duckduckgo: 'DuckDuckGo', startpage: 'Startpage', qwant: 'Qwant', wikipedia: 'Wikipedia', openstreetmap: 'OpenStreetMap', google: 'Google' });
  const MACHINES_VERDELEN = Object.freeze(['duckduckgo', 'startpage', 'qwant', 'wikipedia', 'openstreetmap']);   // Google nooit vanzelf
  const GOOGLE_ZIN = 'Google ziet deze zoekopdracht dan.';
  const BROWSER_ZIN = 'De browser van de telefoon onthoudt deze zoekopdracht wel.';
  const BRON_ZIN = 'Je zoekwoorden gaan wel naar de bron, bijvoorbeeld Wikipedia. De rest van je vraag en je geheugen niet.';
  const MAX_WOORDEN = 200;
  // Zo klinken (of typt men) de namen. De laatste zeven staan NIET op de lijst: die herkennen we om het eerlijk te kunnen weigeren.
  const NAMEN = [['duckduckgo', 'duckduckgo'], ['duck duck go', 'duckduckgo'], ['duck duckgo', 'duckduckgo'], ['startpage', 'startpage'], ['start page', 'startpage'],
    ['qwant', 'qwant'], ['kwant', 'qwant'], ['wikipedia', 'wikipedia'], ['wiki', 'wikipedia'], ['openstreetmap', 'openstreetmap'], ['open street map', 'openstreetmap'], ['open streetmap', 'openstreetmap'],
    ['google', 'google'], ['googel', 'google'], ['bing', '!Bing'], ['yahoo', '!Yahoo'], ['yandex', '!Yandex'], ['brave', '!Brave'], ['ecosia', '!Ecosia'], ['mojeek', '!Mojeek'], ['baidu', '!Baidu']]
    .map(([n, m]) => [n.split(' '), m]);
  const VOORZETSEL = new Set(['op', 'in', 'met', 'via', 'bij']);
  const VERB = new Set(['zoek', 'zoekt', 'googel']);
  const VERB_ELDERS = new Set(['zoeken', 'opzoeken', 'googelen', 'googlen', 'opgezocht']);   // andere zinsbouw: dat leest het brein
  const VULSEL = new Set(['en', 'dan', 'nu', 'ok', 'oke', 'hey', 'he', 'veronica', 'ook', 'jij', 'de', 'op', 'daarna', 'verder', 'alsjeblieft', 'telefoon']);
  const VERWIJS = new Set(['', 'dit', 'dat', 'hetzelfde', 'dit woord', 'deze woorden', 'dezelfde woorden']);

  const plat = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '');
  const schoon = (t) => String(t === undefined || t === null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim();

  function woordenVan(zin) {
    const uit = [];
    for (const raw of schoon(zin).slice(0, 1000).split(' ').filter(Boolean)) {
      const t = { raw, n: plat(raw), komma: /,$/.test(raw), punt: /[.;!?]$/.test(raw) };
      const v = uit[uit.length - 1];
      // spraak maakt van "S10" soms "s 10"
      if (v && /^[a-z]$/.test(v.n) && /^\d{1,3}$/.test(t.n) && !v.komma && !v.punt) { v.raw += t.raw; v.n += t.n; v.komma = t.komma; v.punt = t.punt; continue; }
      if (t.n) uit.push(t); else if (v) { v.komma = v.komma || /,/.test(raw); v.punt = v.punt || /[.;!?]/.test(raw); }
    }
    return uit;
  }

  const isF8 = (t) => !!t && (t.f8 === true || t.dagelijks === true || /(^|[^a-z])f8([^a-z]|$)/i.test(String(t.naam || '')));

  // Per telefoon de manieren om hem te noemen: de hele naam, of een deel dat bij geen andere telefoon hoort.
  function namenVan(telefoons) {
    const lijst = (Array.isArray(telefoons) ? telefoons : []).filter((t) => t && t.id && t.naam);
    // een telefoon mag ook andere namen hebben (t.ook, bijvoorbeeld het typenummer)
    const alle = lijst.map((t) => [t.naam].concat(Array.isArray(t.ook) ? t.ook : []).map((n) => woordenVan(n).map((w) => w.n)).filter((w) => w.length));
    const delen = alle.map((x) => [...new Set([].concat(...x))]);
    const uit = [];
    lijst.forEach((t, i) => {
      for (const naam of alle[i]) { uit.push({ t, w: naam }); if (naam.length > 1) uit.push({ t, w: [naam.join('')] }); }
      for (const d of delen[i]) {
        if (delen[i].length < 2 || (d.length < 3 && !/\d/.test(d)) || /^(telefoon|rektelefoon|een)$/.test(d)) continue;
        if (delen.filter((x) => x.includes(d)).length === 1) uit.push({ t, w: [d] });
      }
    });
    return uit.sort((a, b) => b.w.length - a.w.length);
  }
  const past = (tok, i, w) => w.every((x, k) => tok[i + k] && tok[i + k].n === x);
  function machineOp(tok, i) {
    for (const [w, m] of NAMEN) if (past(tok, i, w)) return { m, len: w.length };
    return null;
  }
  // "op [de] <machine>" vanaf i
  function machineZin(tok, i) {
    if (!tok[i] || !VOORZETSEL.has(tok[i].n)) return null;
    const d = tok[i + 1] && tok[i + 1].n === 'de' ? 2 : 1;
    const m = machineOp(tok, i + d);
    return m ? { m: m.m, len: d + m.len } : null;
  }
  // "op alle telefoons", "allemaal", "elk met een andere zoekmachine"
  function alleZin(tok, i) {
    const rest = tok.slice(i, i + 8).map((x) => x.n).join(' ');
    const m = /^(?:(?:op|met|in) )?(?:verschillende|meerdere|alle|allerlei) (?:zoekmachines|machines)\b|^(?:(?:op|met) )?(?:alle|elke|iedere) (?:telefoons?|rektelefoons?|schermen)\b|^(?:op )?allemaal\b|^(?:elk|ieder|allemaal) (?:met|op) een andere (?:zoekmachine|machine)\b/.exec(rest);
    return m ? m[0].split(' ').length : 0;
  }
  function noemingen(tok, namen) {
    const uit = [];
    for (let i = 0; i < tok.length; i++) {
      const n = namen.find((x) => past(tok, i, x.w));
      if (n) { uit.push({ i, len: n.w.length, t: n.t }); i += n.w.length - 1; }
    }
    return uit;
  }
  // Staat deze noeming aan het BEGIN van een opdracht ("cat zoek ...", "cat, op qwant ...") of aan het eind ("... op de cat")?
  function soortNoeming(tok, m) {
    let j = m.i + m.len;
    while (tok[j] && ['nu', 'dan', 'jij', 'ook'].includes(tok[j].n)) j++;
    if (tok[j] && (VERB.has(tok[j].n) || machineZin(tok, j))) {
      const voor = tok[m.i - 1] && tok[m.i - 1].n === 'de' ? tok[m.i - 2] : tok[m.i - 1];
      if (!(voor && voor.n === 'op')) return 'begin';
    }
    const k = tok[m.i - 1] && tok[m.i - 1].n === 'de' ? m.i - 2 : m.i - 1;
    const na = tok[m.i + m.len];
    if (tok[k] && tok[k].n === 'op' && (!na || tok[m.i + m.len - 1].punt || tok[m.i + m.len - 1].komma || ['en', 'naar'].includes(na.n) || machineZin(tok, m.i + m.len))) return 'eind';
    return '';
  }

  function lezing(zin, telefoons) {
    const tok = woordenVan(zin);
    const noem = noemingen(tok, namenVan(telefoons));
    noem.forEach((m) => { m.soort = soortNoeming(tok, m); });
    // "cat en s10 zoek ..." : de eerste hoort bij dezelfde opdracht
    for (let k = noem.length - 2; k >= 0; k--) {
      const a = noem[k]; const b = noem[k + 1];
      const tussen = tok.slice(a.i + a.len, b.i).map((x) => x.n);
      if (b.soort && !a.soort && tussen.every((x) => x === 'en' || x === 'de' || x === 'op')) { a.soort = b.soort; a.plak = true; }
    }
    return { tok, noem };
  }

  const FOTO = /^(fotos?|plaatjes|afbeeldingen)$/;
  const FOTO_VOOR = /^(?:naar )?(?:(?:een|wat|de) )?(?:foto(?:['’]?s)?|plaatjes|afbeeldingen)(?: van)?(?=\s|$)\s*/i;
  const GEWOON = /(?:^|\s)(?:in|met) (?:de )?(?:gewone browser|chrome)(?=[\s.,!?]|$)/i;

  function isOpdracht(zin, telefoons) {
    const { tok, noem } = lezing(zin, telefoons);
    // "zoek naar ..." en "zoek foto's ..." zijn ook zonder telefoon of machine voor de telefoons; "zoek eens op ..." niet
    let i = tok.findIndex((x) => !VULSEL.has(x.n));
    if (i >= 0 && VERB.has(tok[i].n)) {
      do { i++; } while (tok[i] && ['eens', 'even', 'ook', 'maar', 'nu'].includes(tok[i].n));
      if (tok[i] && (tok[i].n === 'naar' || FOTO.test(tok[i].n))) return true;
    }
    if (!tok.some((x) => VERB.has(x.n) || VERB_ELDERS.has(x.n))) return false;
    return noem.some((m) => m.soort) || tok.some((x, i) => machineZin(tok, i) || alleZin(tok, i) || x.n === 'telefoons');
  }

  // De zin in stukken: bij een punt, voor een telefoon die een opdracht krijgt, en voor "en zoek op <machine>".
  function stukken(tok, noem) {
    const knip = new Set([0]);
    tok.forEach((x, i) => { if (x.punt) knip.add(i + 1); });
    noem.forEach((m, k) => {
      if (m.soort !== 'begin') return;
      const vorige = noem[k - 1];
      if (vorige && vorige.plak) return;
      knip.add(tok[m.i - 1] && tok[m.i - 1].n === 'de' ? m.i - 1 : m.i);
    });
    tok.forEach((x, i) => {
      if (!VERB.has(x.n)) return;
      let j = i - 1;
      if (tok[j] && tok[j].n === 'dan') j--;
      if (tok[j] && tok[j].n === 'en' && !noem.some((m) => m.i + m.len === j)) knip.add(j);
    });
    const k = [...knip].filter((i) => i < tok.length).sort((a, b) => a - b);
    return k.map((i, n) => [i, n + 1 < k.length ? k[n + 1] : tok.length]);
  }

  // Een stuk: { telefoons: [], alle, machine, vreemd, onbekend, woorden } of null (niet begrepen) of 'leeg'.
  function leesStuk(tok, noem, van, tot) {
    const hier = noem.filter((m) => m.soort && m.i >= van && m.i < tot);
    const bezet = new Set();
    for (const m of hier) {
      for (let i = m.i; i < m.i + m.len; i++) bezet.add(i);
      if (tok[m.i - 1] && tok[m.i - 1].n === 'de') bezet.add(m.i - 1);
      const op = tok[m.i - 1] && tok[m.i - 1].n === 'de' ? m.i - 2 : m.i - 1;
      if (op >= van && tok[op] && (tok[op].n === 'op' || tok[op].n === 'en')) bezet.add(op);
    }
    const uit = { telefoons: hier.map((m) => m.t), alle: false, machine: null, woorden: '' };
    let werkwoord = -1; let tweede = false;
    for (let i = van; i < tot; i++) {
      if (bezet.has(i)) continue;
      if (VERB_ELDERS.has(tok[i].n)) return null;
      if (VERB.has(tok[i].n)) { if (werkwoord < 0) werkwoord = i; else tweede = true; }
    }
    // machine en "alle telefoons" mogen overal in het stuk staan
    for (let i = van; i < tot; i++) {
      if (bezet.has(i)) continue;
      const a = alleZin(tok, i);
      if (a) { uit.alle = true; for (let k = 0; k < a; k++) bezet.add(i + k); continue; }
      const m = machineZin(tok, i);
      if (m) { if (uit.machine) return null; uit.machine = m.m; for (let k = 0; k < m.len; k++) bezet.add(i + k); }
    }
    const vrij = (a, b) => { const r = []; for (let i = a; i < b; i++) if (!bezet.has(i)) r.push(tok[i]); return r; };
    if (werkwoord < 0) return vrij(van, tot).every((x) => VULSEL.has(x.n)) && !uit.telefoons.length && !uit.machine && !uit.alle ? 'leeg' : null;
    if (tweede) return null;
    const voor = vrij(van, werkwoord).filter((x) => !VULSEL.has(x.n));
    if (voor.length) {
      if (voor.length > 2 || uit.telefoons.length || voor.some((x) => ['ik', 'je', 'wil', 'kun', 'kan', 'wanneer', 'niet'].includes(x.n))) return null;
      uit.onbekend = voor.map((x) => x.raw.replace(/[.,;:!?]+$/, '')).join(' ');
    }
    let na = vrij(werkwoord + 1, tot);
    while (na.length && ['eens', 'even', 'ook', 'maar', 'nu', 'naar'].includes(na[0].n)) na = na.slice(1);
    while (na.length && ['en', 'op'].includes(na[na.length - 1].n)) na = na.slice(0, -1);
    uit.woorden = na.map((x) => x.raw).join(' ').replace(/[.,;:!?]+$/, '').trim();
    return uit;
  }

  const weiger = (naam, reden) => ({ naam: String(naam || ''), reden });
  const antwoord = (opdrachten, geweigerd, laatste, reden) => ({
    ok: opdrachten.length > 0, opdrachten, geweigerd, laatste,
    reden: reden || (opdrachten.length ? '' : (geweigerd[0] ? geweigerd[0].reden : 'Ik begreep niet wat ik moest zoeken.')),
  });
  const eenOpdracht = (t, machine, woorden) => ({ telefoon: t.id, naam: t.naam, machine, machineNaam: MACHINES[machine], woorden, google: machine === 'google' });

  // DE NAKIJK, voor wat de code las EN voor wat het brein zei. lijst: [{ telefoon (naam of id), machine, woorden }].
  function keur(lijst, zin, telefoons, opties) {
    const o = opties || {};
    const tok = woordenVan(zin);
    const namen = namenVan(telefoons);
    const eigen = new Set(tok.map((x) => x.n));
    if (tok.some((x) => ['dit', 'dat', 'hetzelfde', 'dezelfde'].includes(x.n))) for (const w of woordenVan(o.laatste || '')) eigen.add(w.n);
    const googleGenoemd = tok.some((x) => /^(google|googel|googelen|googlen)$/.test(x.n));
    const uit = []; const nee = []; const gehad = new Set(); let laatste = o.laatste || '';
    for (const r of (Array.isArray(lijst) ? lijst : []).slice(0, 20)) {
      const gevraagd = woordenVan(r && r.telefoon).map((x) => x.n);
      const t = (telefoons || []).find((x) => x.id === (r && r.telefoon)) || ((namen.find((x) => x.w.join('') === gevraagd.join('')) || {}).t);
      const naam = t ? t.naam : schoon(r && r.telefoon).slice(0, 40);
      if (isF8(t) || (!t && /^f8$/.test(gevraagd.join('')))) { nee.push(weiger(naam, `De F8 doet nooit mee (${naam}).`)); continue; }
      if (!t) { nee.push(weiger(naam, `Ik ken geen telefoon "${naam}".`)); continue; }
      if (gehad.has(t.id)) { nee.push(weiger(naam, `${naam} had al een opdracht.`)); continue; }
      const mt = woordenVan(r.machine);
      const gevonden = mt.length ? machineOp(mt, 0) : null;
      const machine = gevonden && gevonden.len === mt.length ? gevonden.m : null;
      if (!machine || !MACHINES[machine]) { nee.push(weiger(naam, `${schoon(r.machine).slice(0, 30) || 'Die zoekmachine'} staat niet op de lijst.`)); continue; }
      if (machine === 'google' && !googleGenoemd) { nee.push(weiger(naam, 'Google alleen als je het woord zelf zegt.')); continue; }
      let woorden = schoon(r.woorden).replace(/^[!:\s]+/, '').slice(0, MAX_WOORDEN);
      // "in de gewone browser" en "foto's van" horen niet bij de zoekwoorden
      const gewoon = GEWOON.test(schoon(zin));
      if (gewoon) woorden = woorden.replace(GEWOON, ' ').trim().replace(/^naar\s+/i, '');
      let foto = tok.some((x) => FOTO.test(x.n));
      if (FOTO_VOOR.test(woorden)) woorden = woorden.replace(FOTO_VOOR, '').trim();
      else if (foto && woordenVan(woorden).some((x) => FOTO.test(x.n))) foto = false;   // dan is het een gewoon woord in de vraag
      if (foto && machine === 'openstreetmap') { nee.push(weiger(naam, 'OpenStreetMap heeft geen foto\'s.')); continue; }
      const w = woordenVan(woorden);
      if (!w.length) { nee.push(weiger(naam, 'Waarnaar moet ik zoeken?')); continue; }
      const vreemd = w.filter((x) => !eigen.has(x.n));
      if (vreemd.length) { nee.push(weiger(naam, `"${vreemd[0].raw}" staat niet in je zin.`)); continue; }
      gehad.add(t.id); laatste = woorden;
      uit.push(Object.assign(eenOpdracht(t, machine, woorden), { foto, gewoon }));
    }
    return antwoord(uit, nee, laatste);
  }

  // De code leest de zin zelf. snapNiet = dit mag het brein proberen.
  function lees(zin, telefoons, opties) {
    const o = opties || {};
    const { tok, noem } = lezing(zin, telefoons);
    const niet = Object.assign(antwoord([], [], o.laatste || '', 'Ik begreep niet wat ik moest zoeken.'), { snapNiet: true });
    const delen = [];
    for (const [van, tot] of stukken(tok, noem)) {
      const d = leesStuk(tok, noem, van, tot);
      if (!d) return niet;
      if (d !== 'leeg') delen.push(d);
    }
    if (!delen.length) return niet;
    const vrij = (telefoons || []).filter((t) => t && t.id && !isF8(t));
    const genoemd = new Set([].concat(...delen.map((d) => d.telefoons.map((t) => t.id))));
    const lijst = []; const nee = []; const gebruikt = new Set();
    let beurt = 0;
    const metFoto = tok.some((x) => FOTO.test(x.n));
    if (metFoto) gebruikt.add('openstreetmap');   // die heeft geen foto's
    const volgende = () => {
      if (metFoto && MACHINES_VERDELEN.every((m) => gebruikt.has(m))) return MACHINES_VERDELEN[beurt++ % 4];
      for (let k = 0; k < MACHINES_VERDELEN.length; k++) {
        const m = MACHINES_VERDELEN[(beurt + k) % MACHINES_VERDELEN.length];
        if (!gebruikt.has(m)) { beurt += k + 1; return m; }
      }
      return MACHINES_VERDELEN[beurt++ % MACHINES_VERDELEN.length];
    };
    delen.forEach((d) => { if (d.machine) gebruikt.add(d.machine); });
    for (const d of delen) {
      if (d.onbekend) { nee.push(weiger(d.onbekend, `Ik ken geen telefoon "${d.onbekend}".`)); continue; }
      let woorden = d.woorden;
      if (VERWIJS.has(woorden.toLowerCase())) woorden = o.laatste || '';
      if (!woorden) { nee.push(weiger('', 'Waarnaar moet ik zoeken?')); continue; }
      let wie = d.telefoons;
      if (!wie.length) {
        const over = vrij.filter((t) => !genoemd.has(t.id));
        wie = d.alle || !d.machine ? over : over.slice(0, 1);
        wie.forEach((t) => genoemd.add(t.id));
      }
      if (!wie.length) nee.push(weiger('', 'Er is geen vrije telefoon op de lijst.'));
      for (const t of wie) {
        const m = d.machine || volgende();
        if (m.startsWith('!')) { nee.push(weiger(t.naam, `${m.slice(1)} staat niet op de lijst.`)); continue; }
        lijst.push({ telefoon: t.id, machine: m, woorden });
      }
    }
    const gekeurd = keur(lijst, zin, telefoons, o);
    return antwoord(gekeurd.opdrachten, nee.concat(gekeurd.geweigerd), gekeurd.laatste);
  }

  // 678/653i: VERDER STUREN. Alleen korte, hele zinnen uit deze vaste lijst; alles wat erbuiten valt is geen stuuropdracht.
  const STUREN = [['verder', /^(scroll|scrol)( verder| door| naar beneden| omlaag)?$|^verder scrollen$/], ['terug', /^(ga )?terug$/],
    ['thuis', /^((ga )?naar )?home$/], ['eerste', /^open eerste( uitslag| resultaat| link)?$/], ['groot', /^maak (groot|groter)$/],
    ['wis', /^(wis|wissen)( focus)?$|^maak( focus)? leeg$/], ['focus', /^zet focus klaar$/],
    // 678/654b: een app uit de vaste lijst (de camera niet), en voorlezen wat er staat
    ['app-focus', /^open (firefox( focus)?|focus)$/], ['app-instellingen', /^open instellingen$/], ['app-klok', /^open klok$/], ['app-rekenmachine', /^open rekenmachine$/],
    ['app-nee', /^open (?!eerste)[a-z0-9 ]+$/], ['lees', /^lees( voor)? wat( er)? staat( voor)?$|^wat staat( er)?$/]];
  const STUURVULSEL = new Set(['en', 'de', 'het', 'op', 'bij', 'nu', 'even', 'maar', 'alsjeblieft', 'alle', 'allemaal', 'alles', 'telefoons', 'telefoon', 'schermen', 'scherm']);
  function leesSturing(zin, telefoons) {
    const tok = woordenVan(zin);
    if (!tok.length || tok.length > 12) return null;
    const noem = noemingen(tok, namenVan(telefoons));
    const weg = new Set();
    for (const m of noem) for (let i = m.i; i < m.i + m.len; i++) weg.add(i);
    const rest = tok.filter((x, i) => !weg.has(i) && !STUURVULSEL.has(x.n) && x.n !== 'f8').map((x) => x.n).join(' ');
    const doe = (STUREN.find(([, re]) => re.test(rest)) || [])[0];
    if (!doe) return null;
    const f8 = tok.some((x) => x.n === 'f8') || noem.some((m) => isF8(m.t));
    const wie = noem.map((m) => m.t).filter((t) => !isF8(t)).map((t) => t.id);
    const allen = !noem.length && !f8;
    const alle = tok.some((x) => ['alle', 'allemaal', 'alles', 'telefoons', 'schermen'].includes(x.n));
    if (doe === 'wis' && !(alle || noem.length || f8 || tok.some((x) => x.n === 'focus'))) return null;
    if (doe === 'groot' && !noem.length && !f8) return null;
    if ((doe === 'lees' && !noem.length && !f8) || (doe.startsWith('app-') && !noem.length && !f8 && !alle)) return null;
    return { doe, telefoons: allen ? (telefoons || []).filter((t) => t && t.id && !isF8(t)).map((t) => t.id) : [...new Set(wie)], f8,
      gericht: noem.length > 0 || f8 || alle || doe === 'wis' || doe === 'focus' };
  }

  // Voor het brein, als de code de zin niet begrijpt. Alleen de namen en de vaste lijst; geen geheugen, geen adressen.
  function breinSysteem(telefoons) {
    const namen = (telefoons || []).filter((t) => t && !isF8(t)).map((t) => schoon(t.naam).slice(0, 40));
    return ['Je maakt van een zin van de eigenaar een lijstje zoekopdrachten. Schrijf alleen regels in deze vorm, verder niets:',
      'TEL: <telefoon> | <zoekmachine> | <zoekwoorden>',
      `Telefoons: ${namen.join(', ')}.`,
      `Zoekmachines: ${MACHINES_VERDELEN.map((m) => MACHINES[m]).join(', ')}. Google alleen als de eigenaar dat woord zelf zegt.`,
      'Gebruik als zoekwoorden alleen woorden die letterlijk in zijn zin staan. Verzin niets. Noemt hij geen telefoon of zoekmachine, verdeel dan zelf.'].join('\n');
  }
  function leesBrein(tekst) {
    const uit = [];
    for (const r of String(tekst || '').split('\n')) {
      const m = /^\s*[-*]?\s*TEL\s*:\s*([^|]+)\|([^|]+)\|(.+)$/i.exec(r);
      if (m) uit.push({ telefoon: m[1].trim(), machine: m[2].trim(), woorden: m[3].trim() });
    }
    return uit;
  }

  return Object.freeze({ MACHINES, MACHINES_VERDELEN, GOOGLE_ZIN, BROWSER_ZIN, BRON_ZIN, isF8, woordenVan, namenVan, noemingen, isOpdracht, lees, keur, leesSturing, breinSysteem, leesBrein });
}));
