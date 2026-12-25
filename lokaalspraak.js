// ===================================================================
// DE SPRAAKDIENST OP DEZE COMPUTER (verstaan, praten en wakker worden). De dienst zelf staat in spraak/ (Python, in de Linux-omgeving);
// dit is de klant, voor Veronica en voor de extensie. Uitleg: docs/spraak-lokaal.md.
//  - alleen adressen op deze computer zelf: de console geeft /spraak/ door, of 127.0.0.1;
//  - de code komt uit de sleutel die deze pagina al heeft (HMAC); de extensie krijgt een eigen code in haar eigen map;
//  - lukt het niet, dan null of false: de aanroeper gaat door met wat er al was (het luistermodel in de browser, de stem van dit apparaat).
// Geen opslag, geen DOM, geen microfoon. Wat er gezegd is komt nergens terecht.
// Afspraak: geen merk, persoon of plaats in dit bestand (het gaat mee naar de openbare Veronica-site).
(function (wortel, fabriek) {
  if (typeof module === 'object' && module.exports) module.exports = fabriek();
  else wortel.LokaalSpraak = fabriek();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const ADRESSEN = ['http://penguin.linux.test:8765/spraak/', 'http://127.0.0.1:8771/spraak/'];
  const ADRES_RE = /^http:\/\/(penguin\.linux\.test|127\.0\.0\.1|localhost):\d{2,5}\/spraak\/$/;
  const CODE_RE = /^[0-9a-f]{32}$/;
  const OPNIEUW_MS = 45 * 1000, OUD_MS = 60 * 1000;   // 699: vanaf 45 s opnieuw vragen; ouder dan 60 s = bij een zin ernaast kijken
  const RUST_NA_FOUT_MS = 60 * 1000;    // na een fout een minuut niet proberen: anders wacht elke zin erop
  const VOL_RUST_MS = 10 * 60 * 1000;   // te weinig geheugen: tien minuten de browser laten luisteren
  // 678/648c: VERSTA_KOUD_MS als de modellen nog niet geladen zijn (na een kwartier rust duurt dat ongeveer 16 s).
  const VERSTA_KOUD_MS = 25000;
  const VERSTA_MS = 8000, ZEG_MS = 6000, STAND_MS = 2500;

  async function leidCode(sleutel, voor, subtle) {
    const s = String(sleutel || '').trim().toLowerCase();
    const c = subtle || (typeof crypto !== 'undefined' ? crypto.subtle : null);
    if (!CODE_RE.test(s) || !c || (voor !== 'veronica' && voor !== 'extensie')) return '';
    const enc = new TextEncoder();
    const k = await c.importKey('raw', enc.encode(s), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const h = new Uint8Array(await c.sign('HMAC', k, enc.encode(`spraakdienst-1-${voor}`)));
    return Array.from(h, (x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32);
  }

  // Een antwoord in stukjes die elk vlot klaar zijn: de eerste zin klinkt terwijl de volgende gemaakt wordt.
  function zinnen(tekst, max) {
    const grens = max || 220; const uit = [];
    const t = String(tekst == null ? '' : tekst).replace(/\s+/g, ' ').trim();
    for (const z of t.match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?](?=\S)[^.!?]*)*[.!?]*/g) || []) {
      let r = z.trim();
      while (r.length > grens) {
        const p = Math.max(r.lastIndexOf(', ', grens), r.lastIndexOf('; ', grens));
        const q = p > 40 ? p + 1 : (r.lastIndexOf(' ', grens) > 40 ? r.lastIndexOf(' ', grens) : grens);
        uit.push(r.slice(0, q).trim()); r = r.slice(q).trim();
      }
      if (/[a-z0-9]/i.test(r)) uit.push(r);
    }
    return uit;
  }

  // 678/708: VOORLEZEN PER ZIN terwijl het antwoord nog binnenkomt. voeg(tekstTotNu) geeft wat er nu bij kan (alleen afgemaakte zinnen,
  // niet in "3.5" of "bv."; de eerste niet te kort), klaar(eind) de rest. Is het eind anders dan wat al klonk, dan zegt ze dat.
  const AFKORTING = /(^|[\s(])(bv|bijv|o\.a|d\.w\.z|nr|ca|dhr|mevr|dr|enz|incl|excl|t\.o\.v|m\.a\.w|[a-z]|\d{1,2})\.$/i;
  function meelezer(opties) {
    const o = Object.assign({ min: 25, max: 600 }, opties || {});
    let n = 0, gezegd = '';
    const uit = (stuk) => stuk.slice(0, Math.max(0, o.max - n)).trim();
    return {
      voeg(tot) {
        const t = String(tot || ''); if (n >= o.max || !t.startsWith(gezegd)) return '';
        const re = /[.!?:](?=\s)/g; re.lastIndex = n; let m, eind = n;
        while ((m = re.exec(t))) if (m[0] !== '.' || !AFKORTING.test(t.slice(0, m.index + 1))) eind = m.index + 1;
        if (eind <= n || (!n && eind < o.min)) return '';
        const z = uit(t.slice(n, eind)); n = eind; gezegd = t.slice(0, eind); return z;
      },
      klaar(eind) {
        const t = String(eind || '');
        if (!n) return uit(t);
        if (t.startsWith(gezegd.trim())) return uit(t.slice(gezegd.trim().length));
        return `Ik verbeter dat. ${t}`.slice(0, o.max);
      },
    };
  }

  const isWav = (b) => { const u = new Uint8Array(b, 0, Math.min(12, b.byteLength)); return b.byteLength > 44 && u[0] === 0x52 && u[1] === 0x49 && u[2] === 0x46 && u[3] === 0x46; };

  // o: { fetch, nu, code() -> Promise<string>, adressen, opties(url) }
  function maakKlant(o) {
    const adressen = (o.adressen || ADRESSEN).filter((a) => ADRES_RE.test(a));
    const St = { adres: '', stand: null, t: 0, rustTot: 0, volTot: 0, reden: 'nog niet gekeken' };
    async function vraag(adres, wat, lijf, soort, ms) {
      const code = await o.code();
      if (!CODE_RE.test(code || '')) { St.reden = 'geen code'; return null; }
      const ab = new AbortController(); const k = setTimeout(() => ab.abort(), ms);
      try {
        return await o.fetch(`${adres}${wat}`, Object.assign({ method: 'POST', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ab.signal,
          headers: { Authorization: `Bearer ${code}`, 'Content-Type': soort }, body: lijf }, o.opties ? o.opties(adres) : {}));
      } finally { clearTimeout(k); }
    }
    // Is de dienst er? Hoogstens een keer per minuut, en alleen op deze computer.
    async function kijk(nuMeteen) {
      const t = o.nu();
      if (!nuMeteen && (t < St.rustTot || (St.stand && t - St.t < OPNIEUW_MS))) return St.stand;
      for (const a of St.adres ? [St.adres].concat(adressen.filter((x) => x !== St.adres)) : adressen) {
        try {
          const r = await vraag(a, 'stand', '{}', 'application/json', STAND_MS);
          if (r === null) return null;
          if (!r.ok) { St.reden = r.status === 401 ? 'verkeerde code' : r.status === 404 ? 'nog niet geinstalleerd' : `antwoord ${r.status}`; continue; }
          const d = await r.json();
          if (d && d.er) { St.adres = a; St.stand = d; St.t = o.nu(); St.rustTot = 0; St.reden = ''; return d; }
        } catch (e) { if (!St.reden || St.reden === 'nog niet gekeken') St.reden = 'geen verbinding'; }
      }
      St.stand = null; St.rustTot = o.nu() + RUST_NA_FOUT_MS;
      return null;
    }
    // 678/699: een OUD antwoord is geen "weg". De minuuttik komt soms te vroeg of te laat (tabblad achteraan); toen viel het oor een
    // kwart van de tijd weg. Weg is hij pas als een vraag mislukt (mis, kijk); versta en zeg kijken bij een oude stand ernaast.
    const kanOor = () => !!(St.stand && St.stand.er.verstaan === true && o.nu() >= St.volTot);
    const kanStem = () => !!(St.stand && St.stand.er.stem === true);
    const bijOud = () => { if (St.stand && o.nu() - St.t >= OUD_MS) kijk(true).catch(() => {}); };   // ernaast: de zin (misschien "stop alles") wacht niet
    const mis = (wat) => { St.stand = null; St.rustTot = o.nu() + RUST_NA_FOUT_MS; St.reden = wat; };
    // -> { tekst, ms, wek } of null (dan de volgende weg)
    async function versta(wav, metWek) {
      if (!kanOor()) return null;
      bijOud();
      const geluid = new Blob([wav], { type: 'audio/wav' }); const pad = metWek ? 'versta?wek=1' : 'versta';
      const koud = o.koudMs || VERSTA_KOUD_MS;
      try {
        const geladen = !!(St.stand.geladen && St.stand.geladen.verstaan === true);
        let r;
        try { r = await vraag(St.adres, pad, geluid, 'audio/wav', geladen ? (o.verstaMs || VERSTA_MS) : koud); }
        catch (e) {   // 678/648c: afgebroken (hij sliep toch): laden en dezelfde opname EEN keer opnieuw
          const w = await vraag(St.adres, 'warm', '{}', 'application/json', koud);
          if (!w || !w.ok) throw e;
          r = await vraag(St.adres, pad, geluid, 'audio/wav', koud);
        }
        if (!r) return null;
        if (r.status === 507) { St.volTot = o.nu() + VOL_RUST_MS; St.reden = 'te weinig geheugen'; return null; }
        if (r.status === 400) return { tekst: '', ms: 0, wek: null };
        if (!r.ok) { mis(`antwoord ${r.status}`); return null; }
        const d = await r.json();
        if (!d || typeof d.tekst !== 'string') return null;
        St.t = o.nu();
        return { tekst: d.tekst.slice(0, 2000), ms: Number(d.ms) || 0, wek: d.wek && typeof d.wek.naam === 'string' ? d.wek : null };
      } catch (e) { mis('geen verbinding'); return null; }
    }
    // -> ArrayBuffer (WAV) of null
    async function zeg(tekst, tempo) {
      if (!kanStem()) return null;
      bijOud();
      try {
        const r = await vraag(St.adres, 'zeg', JSON.stringify({ tekst: String(tekst).slice(0, 1200), tempo: Number(tempo) || 1 }), 'application/json', ZEG_MS);
        if (!r || !r.ok) { if (r) mis(`antwoord ${r.status}`); return null; }
        const b = await r.arrayBuffer();
        if (!isWav(b)) return null;
        St.t = o.nu();
        return b;
      } catch (e) { mis('geen verbinding'); return null; }
    }
    // De kleine vragen (warm, zinnen, uitslag, microfoon, proef-weg) en een zin van de proef.
    async function doe(wat, lijf, ms) {
      const a = St.adres || adressen[0]; const geluid = lijf && typeof lijf !== 'string' && !(lijf.constructor === Object);
      try {
        const r = await vraag(a, wat, geluid ? lijf : JSON.stringify(lijf || {}), geluid ? 'audio/wav' : 'application/json', ms || 20000);
        return r && r.ok ? await r.json() : null;
      } catch (e) { return null; }
    }
    return { kijk, kanOor, kanStem, versta, zeg, doe, get stand() { return St.stand; }, get reden() { return St.reden; }, get adres() { return St.adres; } };
  }

  // De zin die Veronica verder verwerkt: hoorde het wekmodel de naam die de tekst mist, dan staat hij er nu goed voor.
  function metNaam(r) {
    if (!r) return '';
    if (r.wek && r.wek.bron === 'geluid') return `${r.wek.naam}, ${String(r.wek.rest || '').trim()}`.replace(/,\s*$/, '');
    return r.tekst;
  }

  // De uitslag van de twintig zinnen, in gewone taal. Nooit "klaar" zolang de norm niet gehaald is.
  // 678/648i: extra = { begrepen, van, ms_langste } -- wat ze ervan begreep, en de tijd van "uitgepraat" tot "de tekst staat er".
  function uitslagZinnen(u, extra) {
    if (!u || !u.dienst) return ['Er is nog niets ingesproken.'];
    const s = (ms) => `${(Number(ms) / 1000).toFixed(1).replace('.', ',')} s`;
    const d = u.dienst; const uit = [];
    uit.push(`Deze computer verstond ${d.goed} van de ${u.totaal} zinnen goed (${String(d.woordfouten).replace('.', ',')}% van de woorden fout), langste wachttijd ${s(d.ms_langste)}.`);
    let allesGoed = true;
    if (extra && extra.van) {
      const begrepen = extra.begrepen >= 18, snel = extra.ms_langste > 0 && extra.ms_langste <= 1500;
      uit.push(`${begrepen ? '✔' : '✘'} Begrepen: ${extra.begrepen} van de ${extra.van}.`);
      uit.push(`${snel ? '✔ Snel genoeg: ja' : '✘ Snel genoeg: nee'} (langste ${s(extra.ms_langste)} van uitgepraat tot tekst${extra.koud ? '; de eerste zin telt niet mee, het model moest nog laden' : ''}).`);
      allesGoed = begrepen && snel;
    }
    if (u.browser) uit.push(`Het luistermodel in de browser: ${u.browser.goed} van de ${u.browser.zinnen} goed (${String(u.browser.woordfouten).replace('.', ',')}% fout)${u.browser.ms_langste ? `, langste wachttijd ${s(u.browser.ms_langste)}` : ''}.`);
    if (u.wakker && u.wakker.van) uit.push(`Wakker geworden van de naam: ${u.wakker.goed} van de ${u.wakker.van} keer.`);
    if (!u.klaar) uit.push(`Nog niet af: ${d.zinnen} van de ${u.totaal} zinnen zijn ingesproken.`);
    else uit.push(u.norm && allesGoed ? '✔ De norm is gehaald (minstens 18 van de 20, binnen anderhalve seconde).' : '✘ De norm is nog niet gehaald (minstens 18 van de 20, binnen anderhalve seconde).');
    const c = u.computer;
    if (c && c.geheugen_mb) uit.push(`Deze computer: ${c.kernen} rekenkernen, ${(c.geheugen_mb / 1024).toFixed(1).replace('.', ',')} GB geheugen voor Linux, nu ${c.vrij_mb} MB vrij; de spraak gebruikt ${c.dienst_mb} MB.`);
    return uit;
  }

  return { ADRESSEN, ADRES_RE, RUST_NA_FOUT_MS, VOL_RUST_MS, leidCode, zinnen, meelezer, maakKlant, metNaam, uitslagZinnen };
}));
