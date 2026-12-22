// spel/geluid-mixer.js -- NIET verwarren met spel/geluid.js (het geluid van Stormhaven en de andere spellen, window.SpelGeluid).
// 678/343 (12 dec, eigenaar): GELUID voor de speelhal, Havenoorlog eerst. Alleen EIGEN geluid, nooit iets uit een bestaand spel.
// Alles wordt hier zelf gemaakt met Web Audio (geen geluidsbestanden, dus ook geen honderden KB te laden):
//  - effecten in LAGEN: een klap (kort ruisje), een dreun (lage toon die zakt) en een staart (gedempte ruis die uitsterft);
//  - een MIXER met vaste categorieen (omroep, wapen, ontploffing, knop, muziek), elk een eigen vast volume en een grens op
//    hoeveel geluiden tegelijk mogen klinken; links/rechts volgt de plek op het scherm; wat buiten beeld gebeurt is stil;
//  - MUZIEK: een korte lus met ritme die voller wordt naarmate er meer gevochten wordt (zet het spel met Geluid.spanning());
//    678/364: met een EIGEN schakelaar "Muziek" (localStorage "<spel>_muziek").
//    678/371 (eigenaar 18:27: "ik word misselijk van de toon soms"): STANDAARD UIT tot je hem zelf aanzet, en zachter en lager:
//    geen zaagtand of blokgolf meer, geen hoge ruistik, en de muziek gaat door een laagdoorlaat van 1200 Hz. Muziek uit = de effecten blijven.
//  - een OMROEPSTEM: voorgebakken bestanden uit spel/omroep/<id>.mp3 (Piper op het rek, offline te spelen). Zolang een bestand er
//    niet is, leest de browserstem (nl-NL) de zin voor, met een rem zodat het nooit gaat ratelen;
//  - een GELUID-schakelaar naast de Auto-schakelaar, zelfde vorm (luidspreker met golfjes = AAN, luidspreker met kruisje = UIT),
//    onthouden per spel (localStorage "<spel>_geluid", zelfde vorm als de andere spellen). Standaard AAN.
// Geluid start pas na de eerste tik van de speler (regel van de browsers).
(function () {
  'use strict';
  const CAT = {
    omroep: { vol: 0.9, max: 1 }, wapen: { vol: 0.32, max: 6 }, ontploffing: { vol: 0.55, max: 3 }, knop: { vol: 0.35, max: 2 }, muziek: { vol: 0.08, max: 1 },
  };
  let ctx = null, hoofd = null, spelNu = '', aanNu = true, ruis = null, muziek = null, spanning = 0, muziekNu = false;
  const bus = {}, bezig = {};
  for (const k in CAT) bezig[k] = 0;

  function lees(spel) { try { const v = localStorage.getItem(spel + '_geluid'); return v !== '0' && v !== 'uit'; } catch (e) { return true; } }
  function leesMuziek(spel) { try { const v = localStorage.getItem(spel + '_muziek'); return v === 'aan' || v === '1'; } catch (e) { return false; } }   // 678/371: zonder keuze UIT
  function bewaarMuziek(spel, aan) { try { localStorage.setItem(spel + '_muziek', aan ? 'aan' : 'uit'); } catch (e) { /* alleen deze keer */ } }
  function bewaar(spel, aan) { try { localStorage.setItem(spel + '_geluid', aan ? 'aan' : 'uit'); } catch (e) { /* alleen deze keer */ } }

  function start() {
    if (ctx || !aanNu) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    hoofd = ctx.createGain(); hoofd.gain.value = 1; hoofd.connect(ctx.destination);
    for (const k in CAT) { bus[k] = ctx.createGain(); bus[k].gain.value = CAT[k].vol; bus[k].connect(hoofd); }
    // 678/371: de muziek door een laagdoorlaat, zodat er nooit een hoge, schelle toon doorheen komt
    { const lf = ctx.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 1200; lf.Q.value = 0.5; bus.muziek.disconnect(); bus.muziek.connect(lf); lf.connect(hoofd); }
    // een seconde witte ruis, eenmalig, voor klap en staart
    ruis = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = ruis.getChannelData(0); let z = 12345;
    for (let i = 0; i < d.length; i++) { z = (z * 1103515245 + 12345) & 0x7fffffff; d[i] = z / 0x3fffffff - 1; }
    return ctx;
  }
  function wek() { const c = start(); if (c && c.state === 'suspended') c.resume().catch(() => {}); if (c && aanNu && muziekNu && muziek === null) muziekStart(); }
  ['pointerdown', 'keydown', 'touchstart'].forEach((t) => window.addEventListener(t, wek, { capture: true, passive: true }));

  // een geluid mag het mengpaneel in als het geluid aan staat, de categorie niet vol zit, en (behalve de omroep) het in beeld is
  function mag(cat, o) {
    if (!aanNu || !ctx || ctx.state !== 'running') return false;
    if (cat !== 'omroep' && cat !== 'muziek' && o && o.x != null && (o.x < -0.05 || o.x > 1.05 || o.y < -0.05 || o.y > 1.05)) return false;
    return bezig[cat] < CAT[cat].max;
  }
  // 678/522: o.vol (0..1, hoe hard: veraf zachter), o.dempen (Hz: veraf hoor je alleen de dreun) en o.later (s: het geluid komt na de flits)
  // zijn alle drie vrij te laten; zonder ze klinkt alles zoals altijd (Havenoorlog geeft ze niet mee)
  function kanaal(cat, o, duur) {
    const later = o && o.later > 0 ? Math.min(2, o.later) : 0;
    bezig[cat]++; setTimeout(() => { bezig[cat] = Math.max(0, bezig[cat] - 1); }, (duur + later) * 1000 + 50);
    const g = ctx.createGain(); let uit = g;
    if (o && o.vol != null) g.gain.value = Math.max(0, Math.min(1, +o.vol || 0));
    if (o && o.dempen > 0) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(200, Math.min(20000, o.dempen)); f.Q.value = 0.5; uit.connect(f); uit = f; }
    if (ctx.createStereoPanner && o && o.x != null) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.x * 2 - 1)) * 0.8; uit.connect(p); uit = p; }
    uit.connect(bus[cat]); return g;
  }
  function klap(naar, t, hard, hoog, duur) {
    const s = ctx.createBufferSource(); s.buffer = ruis; const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hoog;
    const g = ctx.createGain(); g.gain.setValueAtTime(hard, t); g.gain.exponentialRampToValueAtTime(0.001, t + duur);
    s.connect(f); f.connect(g); g.connect(naar); s.start(t, Math.random() * 0.5, duur + 0.02);
  }
  function dreun(naar, t, hard, van, tot, duur) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(van, t); o.frequency.exponentialRampToValueAtTime(tot, t + duur);
    const g = ctx.createGain(); g.gain.setValueAtTime(hard, t); g.gain.exponentialRampToValueAtTime(0.001, t + duur);
    o.connect(g); g.connect(naar); o.start(t); o.stop(t + duur + 0.02);
  }
  function staart(naar, t, hard, laag, duur) {
    const s = ctx.createBufferSource(); s.buffer = ruis; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(laag, t); f.frequency.exponentialRampToValueAtTime(120, t + duur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(hard, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + duur);
    s.connect(f); f.connect(g); g.connect(naar); s.start(t); s.stop(t + duur + 0.02);
  }
  function toon(naar, t, freq, duur, hard, vorm) {
    const o = ctx.createOscillator(); o.type = vorm || 'triangle'; o.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(hard, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + duur);
    o.connect(g); g.connect(naar); o.start(t); o.stop(t + duur + 0.02);
  }

  // de effecten, elk opgebouwd uit lagen
  const EFFECT = {
    schot: { cat: 'wapen', duur: 0.15, maak: (n, t) => { klap(n, t, 0.8, 1800, 0.06); dreun(n, t, 0.35, 220, 90, 0.1); } },
    zwaar: { cat: 'wapen', duur: 0.35, maak: (n, t) => { klap(n, t, 0.9, 900, 0.08); dreun(n, t, 0.7, 120, 45, 0.3); staart(n, t + 0.02, 0.25, 1400, 0.3); } },
    plof: { cat: 'wapen', duur: 0.4, maak: (n, t) => { dreun(n, t, 0.9, 160, 55, 0.3); klap(n, t, 0.5, 700, 0.05); } },   // 678/369: de mortier vuurt af (hol, laag)
    // 678/373: de aliens -- laag en zacht, geen schelle tonen: een sis (ruis door een laagdoorlaat), een beet (korte doffe klap) en een ei dat kraakt
    sis: { cat: 'wapen', duur: 0.35, maak: (n, t) => { staart(n, t, 0.35, 1800, 0.32); } },
    beet: { cat: 'wapen', duur: 0.15, maak: (n, t) => { dreun(n, t, 0.5, 220, 90, 0.1); } },
    // 678/376: de machines -- een servo (lage zoem die even stijgt) en een metalen stap (korte doffe klik), niet schel
    servo: { cat: 'wapen', duur: 0.3, maak: (n, t) => { dreun(n, t, 0.35, 140, 210, 0.25); } },
    staal: { cat: 'wapen', duur: 0.12, maak: (n, t) => { klap(n, t, 0.25, 900, 0.03); dreun(n, t, 0.3, 160, 110, 0.08); } },
    kraak: { cat: 'wapen', duur: 0.25, maak: (n, t) => { klap(n, t, 0.3, 600, 0.05); dreun(n, t + 0.05, 0.4, 180, 70, 0.15); } },
    // 678/522 (Linieslag): een salvo is geen een knal maar een ratel van tientallen geweren die net niet tegelijk afgaan, met een rollende staart;
    // een kanon een zware dreun met een lange nagalm en een zachte echo
    salvo: { cat: 'wapen', duur: 0.95, maak: (n, t) => { for (let i = 0; i < 11; i++) klap(n, t + i * 0.021 + ((i * 7) % 5) * 0.004, 0.32 + ((i * 3) % 4) * 0.07, 1400 + ((i * 5) % 6) * 160, 0.05);
      dreun(n, t, 0.45, 210, 70, 0.22); staart(n, t + 0.05, 0.28, 900, 0.85); } },
    kanon: { cat: 'ontploffing', duur: 1.9, maak: (n, t) => { klap(n, t, 0.95, 650, 0.09); dreun(n, t, 1, 95, 30, 0.85); staart(n, t + 0.04, 0.55, 1300, 1.5); dreun(n, t + 0.38, 0.28, 75, 32, 0.7); } },
    raket: { cat: 'wapen', duur: 0.5, maak: (n, t) => { staart(n, t, 0.45, 3000, 0.45); dreun(n, t, 0.25, 400, 160, 0.4); } },
    knal: { cat: 'ontploffing', duur: 0.9, maak: (n, t) => { klap(n, t, 1, 500, 0.1); dreun(n, t, 0.9, 90, 32, 0.6); staart(n, t + 0.04, 0.5, 2200, 0.85); } },
    groot: { cat: 'ontploffing', duur: 1.8, maak: (n, t) => { klap(n, t, 1, 300, 0.15); dreun(n, t, 1, 70, 22, 1.2); staart(n, t + 0.05, 0.8, 1800, 1.7); } },
    klik: { cat: 'knop', duur: 0.08, maak: (n, t) => { toon(n, t, 880, 0.06, 0.4, 'square'); } },
    klaar: { cat: 'knop', duur: 0.4, maak: (n, t) => { toon(n, t, 660, 0.15, 0.5); toon(n, t + 0.12, 990, 0.25, 0.5); } },
    alarm: { cat: 'knop', duur: 0.8, maak: (n, t) => { for (let i = 0; i < 3; i++) toon(n, t + i * 0.22, i % 2 ? 520 : 700, 0.18, 0.45, 'square'); } },
  };
  // speel(id, { x, y }) -- x en y van 0 tot 1 over het scherm; zonder x/y klinkt het in het midden
  function speel(id, o) {
    const E = EFFECT[id]; if (!E || !mag(E.cat, o)) return false;
    const n = kanaal(E.cat, o, E.duur); E.maak(n, ctx.currentTime + 0.005 + (o && o.later > 0 ? Math.min(2, o.later) : 0)); return true;
  }

  // ---------- muziek: een korte lus van twee maten, die laag voor laag voller wordt met de spanning ----------
  const BAS = [55, 55, 65.4, 49], ARP = [110, 130.8, 164.8, 196, 164.8, 130.8, 123.5, 146.8];   // 678/371: een octaaf lager
  function muziekStart() {
    if (!ctx || muziek) return; const tempo = 0.25; let tel = 0, volgende = ctx.currentTime + 0.1;
    muziek = setInterval(() => {
      if (!aanNu || !ctx || ctx.state !== 'running') { volgende = ctx ? ctx.currentTime + 0.1 : 0; return; }
      while (volgende < ctx.currentTime + 0.4) {
        const n = bus.muziek, stap = tel % 16;
        if (stap % 4 === 0) toon(n, volgende, BAS[(tel >> 4) % 4], 0.5, 0.5, 'triangle');
        if (spanning > 0.25 && stap % 8 === 0) dreun(n, volgende, 0.5, 100, 50, 0.2);
        if (spanning > 0.6 && stap % 2 === 0) toon(n, volgende, ARP[stap % 8], 0.18, 0.14, 'sine');
        tel++; volgende += tempo * (spanning > 0.6 ? 0.8 : 1);
      }
    }, 100);
  }
  function muziekStop() { if (muziek) { clearInterval(muziek); muziek = null; } if (bus.muziek && ctx) { bus.muziek.gain.cancelScheduledValues(ctx.currentTime); bus.muziek.gain.setValueAtTime(0, ctx.currentTime); } }
  function zetMuziek(aan) {
    muziekNu = !!aan; if (spelNu) bewaarMuziek(spelNu, muziekNu);
    if (!muziekNu) muziekStop(); else { if (bus.muziek && ctx) bus.muziek.gain.setValueAtTime(CAT.muziek.vol, ctx.currentTime); wek(); }
    document.querySelectorAll('.muziekSch').forEach(tekenMuziek); return muziekNu;
  }
  function zetSpanning(v) { spanning = Math.max(0, Math.min(1, +v || 0)); }

  // ---------- omroep: voorgebakken bestand, anders de browserstem, nooit twee tegelijk ----------
  // 678/350: ALLEEN de ids hieronder hebben een bestand. Vroeger probeerde de mixer bij elke omroep eerst <id>.mp3, en zolang die
  // bestanden er niet zijn gaf dat een 404 in de console bij elke melding. Komen de Piper-bestanden er, dan zet de maker hun id hier.
  const OMROEP_KLAAR = [];
  const bestanden = {}; let omroepTot = 0;
  function omroep(id, tekst) {
    if (!aanNu) return false; const nu = Date.now(); if (nu < omroepTot) return false; omroepTot = nu + 2500;
    const pad = (window.GELUID_OMROEP_MAP || '../spel/omroep/') + id + '.mp3';
    const valTerug = () => { try { if (!window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(tekst); u.lang = 'nl-NL'; u.rate = 1.05; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); } catch (e) { /* geen stem */ } };
    if (bestanden[id] === false || !OMROEP_KLAAR.includes(id)) { valTerug(); return true; }
    try { const a = bestanden[id] || new Audio(pad); bestanden[id] = a; a.volume = CAT.omroep.vol; a.currentTime = 0; a.play().catch(() => { bestanden[id] = false; valTerug(); }); a.onerror = () => { bestanden[id] = false; valTerug(); }; }
    catch (e) { bestanden[id] = false; valTerug(); }
    return true;
  }

  // ---------- de schakelaar ----------
  const CSS = `
.geluidSch { display:inline-flex; align-items:center; gap:8px; min-height:52px; padding:6px 12px 6px 8px; border-radius:30px; background:#0f172a; color:#fff;
  border:3px solid #e2e8f0; font:800 20px system-ui,sans-serif; cursor:pointer; user-select:none; -webkit-tap-highlight-color:transparent;
  box-shadow:0 2px 10px rgba(0,0,0,.45); touch-action:manipulation; }
.geluidSch svg { width:30px; height:30px; flex:none; }
.geluidSch .aBaan { position:relative; width:64px; height:34px; border-radius:17px; background:#475569; flex:none; }
.geluidSch .aKnop { position:absolute; top:3px; left:3px; width:28px; height:28px; border-radius:50%; background:#fff; color:#0f172a; display:flex; align-items:center; justify-content:center; font:900 20px/1 system-ui,sans-serif; transition:left .15s; }
.geluidSch.aan { background:#1d4ed8; border-color:#fde047; } .geluidSch.aan .aBaan { background:#fde047; } .geluidSch.aan .aKnop { left:33px; }
.geluidSch .aStand { min-width:42px; }
.geluidSch.vast { position:fixed; z-index:9000; }
`;
  const SPREKER = '<path d="M5 12h6l8-6v22l-8-6H5z" fill="#e2e8f0"/>';
  const GOLF = '<path d="M23 11c2 2 2 10 0 12M27 8c4 4 4 14 0 18" stroke="#e2e8f0" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
  const KRUIS = '<path d="M23 12l8 10M31 12l-8 10" stroke="#e2e8f0" stroke-width="2.8" stroke-linecap="round"/>';
  const NOOT = '<path d="M13 7l14-3v17" stroke="#e2e8f0" stroke-width="2.6" fill="none" stroke-linejoin="round"/><path d="M13 7v18" stroke="#e2e8f0" stroke-width="2.6"/><ellipse cx="9.5" cy="25" rx="4" ry="3.2" fill="#e2e8f0"/><ellipse cx="23.5" cy="21" rx="4" ry="3.2" fill="#e2e8f0"/>';
  let knopEl = null, muziekEl = null;
  function tekenMuziek(b) {
    if (!b) return; b.classList.toggle('aan', muziekNu); b.setAttribute('aria-checked', muziekNu ? 'true' : 'false');
    b.querySelector('svg').innerHTML = NOOT + (muziekNu ? '' : KRUIS);
    b.querySelector('.aKnop').textContent = muziekNu ? '✓' : '✕'; b.querySelector('.aStand').textContent = muziekNu ? 'AAN' : 'UIT';
    b.title = muziekNu ? 'Muziek staat AAN. Tik om haar uit te zetten (de effecten blijven).' : 'Muziek staat UIT. Tik om haar aan te zetten.';
  }
  function maakMuziekKnop(vast) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'geluidSch muziekSch' + (vast ? ' vast' : ''); b.setAttribute('role', 'switch'); b.setAttribute('aria-label', 'Muziek');
    b.innerHTML = '<svg viewBox="0 0 34 34" aria-hidden="true"></svg><span class="aBaan"><span class="aKnop"></span></span><span class="aStand"></span>';
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); zetMuziek(!muziekNu); speel('klik'); });
    b.addEventListener('pointerdown', (e) => e.stopPropagation()); tekenMuziek(b); return b;
  }
  function maakGeluidKnop(vast) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'geluidSch' + (vast ? ' vast' : ''); b.setAttribute('role', 'switch'); b.setAttribute('aria-label', 'Geluid');
    b.innerHTML = '<svg viewBox="0 0 34 34" aria-hidden="true"></svg><span class="aBaan"><span class="aKnop"></span></span><span class="aStand"></span>';
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); zet(!aanNu); if (aanNu) speel('klik'); });
    b.addEventListener('pointerdown', (e) => e.stopPropagation()); teken(b); return b;
  }
  // 678/364: Geluid en Muziek naast elkaar in een menu (niet vast in een hoek), voor het startscherm van een spel
  function menu(ouder, spel) {
    if (spel && !spelNu) { spelNu = spel; aanNu = lees(spel); muziekNu = leesMuziek(spel); }
    if (!document.getElementById('geluidSchCss')) { const s = document.createElement('style'); s.id = 'geluidSchCss'; s.textContent = CSS; document.head.appendChild(s); }
    const r = document.createElement('div'); r.className = 'geluidMenuRij'; r.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;margin:8px 0';
    r.appendChild(maakGeluidKnop(false)); r.appendChild(maakMuziekKnop(false)); ouder.appendChild(r); return r;
  }
  function teken(b) {
    if (!b) return; b.classList.toggle('aan', aanNu); b.setAttribute('aria-checked', aanNu ? 'true' : 'false');
    b.querySelector('svg').innerHTML = SPREKER + (aanNu ? GOLF : KRUIS);
    b.querySelector('.aKnop').textContent = aanNu ? '✓' : '✕'; b.querySelector('.aStand').textContent = aanNu ? 'AAN' : 'UIT';
    b.title = aanNu ? 'Geluid staat AAN. Tik om het uit te zetten.' : 'Geluid staat UIT. Tik om het aan te zetten.';
  }
  function zet(aan) {
    aanNu = !!aan; if (spelNu) bewaar(spelNu, aanNu);
    if (!aanNu) { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* niets */ } if (hoofd) hoofd.gain.value = 0; }
    else { if (hoofd) hoofd.gain.value = 1; wek(); }
    document.querySelectorAll('.geluidSch').forEach(teken); return aanNu;
  }
  // de schakelaar komt NAAST de Auto-schakelaar: op een breed scherm links ervan, op een smal scherm (onder 700) eronder.
  // Het spel leest --geluidBreed en --geluidHoog om zijn eigen balk opzij te schuiven.
  function plaats() {
    if (!knopEl) return; const a = document.querySelector('.autoSch.vast'), st = document.documentElement.style;
    const smal = innerWidth < 700, aw = a && a.offsetWidth ? a.offsetWidth : 0, ah = a && a.offsetHeight ? a.offsetHeight : 52;
    const top = a ? a.getBoundingClientRect().top : 8;
    if (smal) { knopEl.style.top = (top + ah + 8) + 'px'; knopEl.style.right = 'max(8px, env(safe-area-inset-right))'; st.setProperty('--geluidBreed', '0px'); st.setProperty('--geluidHoog', (knopEl.offsetHeight + 8) + 'px'); }
    else { knopEl.style.top = top + 'px'; knopEl.style.right = 'calc(max(8px, env(safe-area-inset-right)) + ' + (aw + 10) + 'px)'; st.setProperty('--geluidBreed', (knopEl.offsetWidth + 10) + 'px'); st.setProperty('--geluidHoog', '0px'); }
    if (muziekEl) {   // 678/364: de muziekknop naast de geluidknop (breed: links ervan; smal: eronder)
      const mz = muziekEl.style.display !== 'none' && muziekEl.offsetWidth;
      if (smal) { muziekEl.style.top = (top + ah + 8 + knopEl.offsetHeight + 8) + 'px'; muziekEl.style.right = 'max(8px, env(safe-area-inset-right))'; if (mz) st.setProperty('--geluidHoog', (knopEl.offsetHeight + muziekEl.offsetHeight + 16) + 'px'); }
      else { muziekEl.style.top = top + 'px'; muziekEl.style.right = 'calc(max(8px, env(safe-area-inset-right)) + ' + (aw + 10 + knopEl.offsetWidth + 10) + 'px)'; if (mz) st.setProperty('--geluidBreed', (knopEl.offsetWidth + muziekEl.offsetWidth + 20) + 'px'); }
    }
  }
  function maak(spel, o) {
    spelNu = spel; aanNu = lees(spel); muziekNu = leesMuziek(spel);
    if (!document.getElementById('geluidSchCss')) { const s = document.createElement('style'); s.id = 'geluidSchCss'; s.textContent = CSS; document.head.appendChild(s); }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'geluidSch vast'; b.setAttribute('role', 'switch'); b.setAttribute('aria-label', 'Geluid');
    b.innerHTML = '<svg viewBox="0 0 34 34" aria-hidden="true"></svg><span class="aBaan"><span class="aKnop"></span></span><span class="aStand"></span>';
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); zet(!aanNu); if (aanNu) speel('klik'); });
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    ((o && o.ouder) || document.body).appendChild(b); knopEl = b; teken(b);
    if (o && o.muziek) { muziekEl = maakMuziekKnop(true); ((o && o.ouder) || document.body).appendChild(muziekEl); }
    plaats();
    window.addEventListener('resize', plaats); setTimeout(plaats, 50);
    return { knop: b, muziekKnop: muziekEl, plaats, toon: (ja) => { b.style.display = ja === false ? 'none' : ''; if (muziekEl) muziekEl.style.display = ja === false ? 'none' : ''; plaats(); } };
  }

  window.Geluid = { OMROEP_KLAAR, maak, menu, zet, zetMuziek, muziekAan: () => muziekNu, aan: () => aanNu, speel, omroep, spanning: zetSpanning, plaats, CAT, _stand: () => ({ ctx: ctx ? ctx.state : null, bezig: Object.assign({}, bezig), spanning, muziek: !!muziek }) };
})();
