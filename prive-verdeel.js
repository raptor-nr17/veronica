// ===================================================================
// 678/683 (stuk 653c): EEN ZOEKVRAAG VERDELEN OVER DE TELEFOONS IN DE HOEK. Alleen rekenen: geen scherm, netwerk, opslag of klok.
// ===================================================================
//
// Een RONDE is een object van de aanroeper. Deze code houdt zelf niets vast. De tijd (nu, in milliseconden) komt van de aanroeper.
//   verdeel -> begin -> (teken / meld / gevallen / overnemen)* -> samenvoegen ; stop = alles leeg.
// Lezen en nakijken van de zin doet prive-opdracht.js (die moet eerder geladen zijn). Geen zoekwoord in een logboek of foutmelding.
// stop() maakt ook leeg wat deze functies eerder teruggaven. Wat de aanroeper zelf overnam (een tekst, een kopie) moet hij zelf wissen.
(function (wortel, fabriek) {
  if (typeof module === 'object' && module.exports) module.exports = fabriek(require('./prive-opdracht.js'));
  else wortel.PriveVerdeel = fabriek(wortel.PriveOpdracht);
}(typeof self !== 'undefined' ? self : this, function (O) {
  'use strict';

  const STIL_MS = 90000;
  const MAX_DELEN = 4;          // zoveel losse delen hoogstens
  const MAX_OPDRACHTEN = 8;     // zoveel telefoons neemt ARTEMIS hoogstens aan
  const MAX_RESULTATEN = 20;    // per deel
  const BEGIN = /^\s*(?:(?:hey|ok|oke|veronica)[ ,]+)*zoek(?:\s+(?:eens|even|ook|nu|maar))*\s+/i;
  // Alleen wat hij duidelijk los zegt: een puntkomma, "en zoek ...", "en ook naar ...", "en daarnaast naar ...". Een gewone "en" niet.
  const SCHEIDING = /\s*;\s*|(?:,?\s+en\s+(?:dan\s+)?|[.!?]\s+)(?:zoek(?:\s+(?:ook|daarnaast|tevens))?|(?:ook|daarnaast|tevens)(?=\s+(?:naar|van)\s))\s+/i;
  // Noemt hij een telefoon, machine of "alle telefoons", dan wordt er niet geknipt.
  const GENOEMD = /\b(duck ?duck ?go|start ?page|qwant|kwant|wikipedia|wiki|open ?street ?map|google|googel|bing|yahoo|yandex|brave|ecosia|mojeek|baidu|f8|(rek)?telefoons?|schermen|(zoek)?machines?|allemaal)\b/i;
  const BLOKKADE = /cookie|robot|captcha|blokk|geblokkeerd|429|ongebruikelijk/i;
  const VOLGSPOOR = /^(utm_.*|fbclid|gclid|msclkid)$/i;

  const tekstVan = (x, max) => (typeof x === 'string' || typeof x === 'number' ? String(x).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max || 200) : '');
  const telefoonLijst = (t) => (Array.isArray(t) ? t : []).filter((x) => x && typeof x.id === 'string' && x.id && typeof x.naam === 'string' && x.naam);
  const loopt = (r) => !!r && typeof r === 'object' && r.gestopt === false && Array.isArray(r.delen);

  // Alles met inhoud wordt hier opgeschreven, zodat stop() het leeg kan maken, ook als de aanroeper het nog vasthoudt.
  const merk = (r, x) => { r.gemaakt.push(x); return x; };

  function nieuweRonde() {
    const r = { gestopt: false, ok: false, snapNiet: false, geknipt: false, reden: '', laatste: '' };
    Object.defineProperty(r, 'gemaakt', { value: [], configurable: true });
    for (const k of ['delen', 'geweigerd', 'meldingen', 'weg', 'dicht']) r[k] = merk(r, []);
    return r;
  }
  function magZoeken(bewaker, woorden) {
    try {
      const b = bewaker.beoordeel(woorden, 'zoek');
      return b && b.toegestaan === true ? '' : tekstVan(b && b.reden) || 'Dat zoek ik niet.';
    } catch (e) { return 'De bewaker kon dit niet nakijken.'; }
  }

  // De losse delen van een vraag waarin hij niets noemt, of null.
  function losseDelen(zin, telefoons) {
    const m = BEGIN.exec(zin);
    if (!m || GENOEMD.test(zin) || O.noemingen(O.woordenVan(zin), O.namenVan(telefoons)).length) return null;
    const foto = /(^|\s)(foto(['’]?s)?|plaatjes|afbeeldingen)(\s|$)/i.test(zin);
    const rest = zin.slice(m[0].length);
    const delen = rest.split(SCHEIDING).map((d) => {
      let w = d.replace(/^(?:(?:eens|even|ook)\s+)*(?:naar\s+)?/i, '').replace(/(\s+alsjeblieft)?[\s.,;:!?]*$/i, '').trim();
      if (foto) w = w.replace(/^van\s+/i, '');
      return w;
    });
    if (delen.length < 2 || delen.length > MAX_DELEN || delen.some((d) => !O.woordenVan(d).length)) return null;
    return { delen, heel: rest.replace(/^naar\s+/i, ''), foto };
  }

  // opties: { bewaker (verplicht), laatste, lijst (het lijstje van het lokale brein: [{telefoon, machine, woorden}]) }
  function verdeel(zin, telefoons, opties) {
    const o = opties || {};
    const r = nieuweRonde();
    const z = typeof zin === 'string' ? zin.slice(0, 1000) : '';
    const tels = telefoonLijst(telefoons);
    const laatste = tekstVan(o.laatste);
    const weiger = (naam, reden) => r.geweigerd.push(merk(r, { naam: tekstVan(naam, 40), reden }));
    if (!o.bewaker || typeof o.bewaker.beoordeel !== 'function') { r.reden = 'De bewaker is niet geladen; ik doe niets.'; return r; }

    let gekeurd = null;
    const vrij = tels.filter((t) => !O.isF8(t));
    const los = Array.isArray(o.lijst) ? null : losseDelen(z, tels);
    if (los) {
      // eerst de hele vraag: wat samen niet mag, mag ook niet in stukken
      const nee = magZoeken(o.bewaker, los.heel);
      if (nee) { weiger('', nee); r.reden = nee; return r; }
      const delen = los.delen.filter((d) => { const n = magZoeken(o.bewaker, d); if (n) weiger('', n); return !n; });
      if (!delen.length) { r.reden = r.geweigerd[0].reden; return r; }
      if (delen.length <= vrij.length) {
        const machines = O.MACHINES_VERDELEN.filter((x) => !(los.foto && x === 'openstreetmap'));
        const lijst = vrij.slice(0, MAX_OPDRACHTEN).map((t, i) => ({ telefoon: t.id, machine: machines[i % machines.length], woorden: delen[i % delen.length] }));
        gekeurd = O.keur(lijst, z, tels, { laatste });
        r.geknipt = gekeurd.ok;
        if (gekeurd.ok) gekeurd.laatste = los.heel;
      }
    }
    if (!gekeurd) {
      gekeurd = Array.isArray(o.lijst)
        ? O.keur(o.lijst.map((x) => ({ telefoon: tekstVan(x && x.telefoon, 80), machine: tekstVan(x && x.machine, 40), woorden: tekstVan(x && x.woorden) })), z, tels, { laatste })
        : O.lees(z, tels, { laatste });
    }
    r.snapNiet = gekeurd.snapNiet === true;
    for (const g of gekeurd.geweigerd) weiger(g.naam, g.reden);
    for (const x of gekeurd.opdrachten) {
      if (r.delen.length >= MAX_OPDRACHTEN) break;
      const nee = magZoeken(o.bewaker, x.woorden);
      if (nee) { weiger(x.naam, nee); continue; }
      r.delen.push(merk(r, { nr: r.delen.length + 1, telefoon: x.telefoon, naam: x.naam, machine: x.machine, machineNaam: x.machineNaam, woorden: x.woorden,
        foto: x.foto === true, gewoon: x.gewoon === true, google: x.machine === 'google', status: 'bezig', reden: '', gezien: null, overgenomen: 0, telaat: false, resultaten: merk(r, []) }));
    }
    r.ok = r.delen.length > 0;
    r.laatste = r.ok ? gekeurd.laatste : laatste;
    if (!r.ok) r.reden = (r.geweigerd[0] && r.geweigerd[0].reden) || gekeurd.reden || 'Ik begreep niet wat ik moest zoeken.';
    if (r.ok) r.meldingen.push(O.BRON_ZIN);
    if (r.delen.some((d) => d.gewoon)) r.meldingen.push(O.BROWSER_ZIN);
    if (r.delen.some((d) => d.google)) r.meldingen.push(O.GOOGLE_ZIN);
    return r;
  }

  const voorArtemis = (d) => ({ sleutel: d.telefoon, machine: d.machine, woorden: d.woorden, foto: d.foto, gewoon: d.gewoon });
  // Wat er naar ARTEMIS moet. Na overnemen: geef de lijst van overnemen mee als tweede.
  function opdrachten(r, delen) {
    if (!loopt(r)) return [];
    const lijst = Array.isArray(delen) ? delen : r.delen.filter((d) => d.status === 'bezig');
    return merk(r, lijst.filter((d) => d && d.status === 'bezig').map((d) => merk(r, voorArtemis(d))));
  }

  const tijd = (nu) => (Number.isFinite(nu) ? nu : null);
  function begin(r, nu) {
    if (!loopt(r)) return;
    for (const d of r.delen) if (d.status === 'bezig') d.gezien = tijd(nu);
  }
  function teken(r, telefoon, nu) {
    if (!loopt(r) || tijd(nu) === null) return;
    for (const d of r.delen) if (d.telefoon === telefoon && d.status === 'bezig') d.gezien = nu;
  }
  function laatVallen(r, id) { if (!r.weg.includes(id)) r.weg.push(id); }
  function wacht(d, reden, telaat) { d.status = 'wacht'; d.reden = reden; d.telaat = telaat; }
  // De telefoon stopte (kabel los, dicht, uit): zijn werk wacht op een ander.
  function gevallen(r, telefoon, reden) {
    if (!loopt(r) || typeof telefoon !== 'string' || !telefoon) return;
    laatVallen(r, telefoon);
    for (const d of r.delen) if (d.telefoon === telefoon && d.status === 'bezig') wacht(d, tekstVan(reden) || 'de telefoon stopte', true);
  }

  function schoonResultaat(x, bewaker) {
    if (!x || typeof x !== 'object' || typeof x.url !== 'string' || x.url.length > 2000) return null;
    let u;
    try { u = new URL(x.url); } catch (e) { return null; }
    if ((u.protocol !== 'https:' && u.protocol !== 'http:') || u.username || u.password) return null;
    const uit = { titel: tekstVan(x.titel, 200), tekst: tekstVan(x.tekst, 300), url: u.href };
    if (bewaker && typeof bewaker.beoordeelResultaat === 'function') {
      try { if (bewaker.beoordeelResultaat(uit).toegestaan !== true) return null; } catch (e) { return null; }
    }
    return uit;
  }

  // uitslag: { ok, resultaten: [{titel, tekst, url}], reden, geblokkeerd }. Geeft false als het niet meetelt (laat, dubbel, gestopt).
  function meld(r, nr, telefoon, uitslag, nu, bewaker) {
    if (!loopt(r)) return false;
    const d = r.delen.find((x) => x.nr === nr);
    const u = uitslag && typeof uitslag === 'object' ? uitslag : null;
    if (!d || !u || d.telefoon !== telefoon) return false;
    // een stille telefoon die toch nog antwoordt telt alleen zolang niemand zijn werk heeft
    if (d.status !== 'bezig' && !(d.status === 'wacht' && d.telaat && u.ok === true)) return false;
    d.gezien = tijd(nu);
    if (u.ok === true) {
      d.status = 'klaar'; d.reden = '';
      r.weg.splice(0, r.weg.length, ...r.weg.filter((id) => id !== telefoon));
      for (const x of (Array.isArray(u.resultaten) ? u.resultaten : []).slice(0, MAX_RESULTATEN)) {
        const s = schoonResultaat(x, bewaker);
        if (s) d.resultaten.push(merk(r, s));
      }
      return true;
    }
    const reden = tekstVan(u.reden) || 'het lukte niet';
    if (u.geblokkeerd === true || BLOKKADE.test(reden)) {
      // niet via een andere telefoon proberen: dat zou de blokkade omzeilen
      d.status = 'mislukt'; d.reden = reden;
      if (!r.dicht.includes(d.machine)) r.dicht.push(d.machine);
    } else { laatVallen(r, telefoon); wacht(d, reden, false); }
    return true;
  }

  // Geeft de delen die nu een andere telefoon kregen. Die moet de aanroeper daarna openen.
  function overnemen(r, telefoons, nu, opties) {
    if (!loopt(r)) return [];
    const stil = opties && Number.isFinite(opties.stilMs) && opties.stilMs > 0 ? opties.stilMs : STIL_MS;
    if (tijd(nu) !== null) {
      for (const d of r.delen) {
        if (d.status === 'bezig' && d.gezien !== null && nu - d.gezien > stil) { laatVallen(r, d.telefoon); wacht(d, 'te lang stil', true); }
      }
    }
    const tels = telefoonLijst(telefoons).filter((t) => !O.isF8(t));
    const uit = merk(r, []);
    for (const d of r.delen) {
      if (d.status !== 'wacht') continue;
      if (r.dicht.includes(d.machine)) { d.status = 'mislukt'; d.reden += '; de bron blokkeerde, dus niet via een andere telefoon'; continue; }
      if (d.overgenomen >= 1) { d.status = 'mislukt'; d.reden += '; al een keer overgenomen'; continue; }
      const vrij = tels.filter((t) => t.id !== d.telefoon && !r.weg.includes(t.id) && !r.delen.some((x) => x.telefoon === t.id && x.status === 'bezig'));
      // liefst een telefoon die nog niets op zijn scherm heeft staan
      const t = vrij.find((x) => !r.delen.some((y) => y.telefoon === x.id)) || vrij[0];
      if (!t) continue;
      Object.assign(d, { telefoon: t.id, naam: t.naam, status: 'bezig', reden: '', telaat: false, gezien: tijd(nu), overgenomen: d.overgenomen + 1 });
      uit.push(d);
    }
    return uit;
  }

  const klaar = (r) => !loopt(r) || r.delen.every((d) => d.status === 'klaar' || d.status === 'mislukt');

  function adresSleutel(adres) {
    const u = new URL(adres);
    for (const k of [...u.searchParams.keys()]) if (VOLGSPOOR.test(k)) u.searchParams.delete(k);
    return `${u.hostname.replace(/^www\./, '')}:${u.port}${u.pathname.replace(/\/+$/, '')}${u.search}${/^#[!/]/.test(u.hash) ? u.hash : ''}`;
  }

  // { gestopt, resultaten: [{titel, tekst, url, gevonden: [{telefoon, machine}]}], gelukt, mislukt, bezig, zinnen }
  function samenvoegen(r) {
    if (!loopt(r)) return { gestopt: !!(r && r.gestopt === true), resultaten: [], gelukt: [], mislukt: [], bezig: [], zinnen: [] };
    const uit = merk(r, { gestopt: false });
    for (const k of ['resultaten', 'gelukt', 'mislukt', 'bezig', 'zinnen']) uit[k] = merk(r, []);
    const perAdres = new Map();
    // 'wacht' telt als niet gelukt: het mislukte en niemand nam het (nog) over
    for (const d of r.delen) {
      const wie = { telefoon: d.naam, machine: d.foto && d.machine === 'wikipedia' ? 'Wikimedia Commons' : d.machineNaam };
      const naam = `${wie.telefoon} (${wie.machine})`;
      if (d.status === 'klaar') { uit.gelukt.push(merk(r, Object.assign({}, wie))); uit.zinnen.push(`✅ Gelukt: ${naam}`); }
      else if (d.status === 'mislukt' || d.status === 'wacht') { uit.mislukt.push(merk(r, Object.assign({ reden: d.reden }, wie))); uit.zinnen.push(`❌ Niet gelukt: ${naam}: ${d.reden}`); }
      else { uit.bezig.push(merk(r, Object.assign({}, wie))); uit.zinnen.push(`⏳ Nog niet klaar: ${naam}`); }
      for (const x of d.resultaten) {
        const sleutel = adresSleutel(x.url);
        let al = perAdres.get(sleutel);
        if (!al) {
          al = merk(r, { titel: x.titel, tekst: x.tekst, url: x.url, gevonden: merk(r, []) });
          perAdres.set(sleutel, al); uit.resultaten.push(al);
        } else if (x.url.startsWith('https:')) al.url = x.url;
        if (!al.gevonden.some((g) => g.telefoon === wie.telefoon && g.machine === wie.machine)) al.gevonden.push(merk(r, Object.assign({}, wie)));
      }
    }
    perAdres.clear();
    uit.resultaten.sort((a, b) => b.gevonden.length - a.gevonden.length);   // wat het vaakst gevonden is staat bovenaan
    for (const g of r.geweigerd) uit.zinnen.push(`⏭️ ${g.naam ? `${g.naam}: ` : ''}overgeslagen (${g.reden})`);
    if (!uit.resultaten.length) {
      if (uit.gelukt.length) uit.zinnen.push('Ik heb geen adressen om samen te voegen: kijk op de wand.');
      else if (!uit.bezig.length) uit.zinnen.push('Niets gevonden.');
    }
    return uit;
  }

  // STOP ALLES: geen vraag en geen uitkomst blijft. Er blijft alleen over dat er gestopt is.
  function stop(r) {
    if (!r || typeof r !== 'object' || !Array.isArray(r.gemaakt)) return;
    for (const x of r.gemaakt) {
      if (Array.isArray(x)) x.length = 0;
      else for (const k of Object.keys(x)) delete x[k];
    }
    for (const k of Reflect.ownKeys(r)) delete r[k];
    r.gestopt = true;
  }

  return Object.freeze({ STIL_MS, MAX_DELEN, verdeel, opdrachten, begin, teken, gevallen, meld, overnemen, klaar, samenvoegen, stop });
}));
