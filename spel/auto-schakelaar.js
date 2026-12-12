// 678/337 (11-12 dec, eigenaar: "iedere game moet auto play hebben ... een schakelaar" en "ik zie geen auto play knop").
// DE GEDEELDE AUTO-SCHAKELAAR voor elk spel van de speelhal. Overal hetzelfde:
//  - zelfde PLEK (rechtsboven in het spel), zelfde PICTOGRAM (een robotje) en het woord "Auto" ernaast;
//  - een echte schuif: UIT = knopje links met een kruisje, AAN = knopje rechts met een vinkje, en het woord AAN of UIT erbij.
//    Het verschil zit in VORM en tekst, nooit alleen in kleur (de eigenaar is een beetje kleurenblind);
//  - ook op het STARTMENU (AutoSchakelaar.menu), zodat je voor het starten al kiest dat het spel zichzelf speelt;
//  - de stand wordt per spel onthouden (localStorage "auto_<spel>"), ook na sluiten;
//  - zelf ingrijpen zet Auto NIET uit: alleen een tik op de schakelaar doet dat.
// Het spel zelf beslist WAT Auto doet (verstandig spelen, de kas nooit leeg); dit onderdeel is alleen de schakelaar.
(function () {
  'use strict';
  const CSS = `
.autoSch { display:inline-flex; align-items:center; gap:10px; min-height:52px; padding:6px 12px 6px 8px; border-radius:30px;
  background:#0f172a; color:#fff; border:3px solid #e2e8f0; font:800 20px system-ui,sans-serif; cursor:pointer; user-select:none;
  -webkit-tap-highlight-color:transparent; box-shadow:0 2px 10px rgba(0,0,0,.45); touch-action:manipulation; }
.autoSch .aIc { width:30px; height:30px; flex:none; }
.autoSch .aBaan { position:relative; width:64px; height:34px; border-radius:17px; background:#475569; flex:none; transition:background .15s; }
.autoSch .aKnop { position:absolute; top:3px; left:3px; width:28px; height:28px; border-radius:50%; background:#fff; color:#0f172a;
  display:flex; align-items:center; justify-content:center; font:900 20px/1 system-ui,sans-serif; transition:left .15s; }
.autoSch.aan { background:#1d4ed8; border-color:#fde047; }
.autoSch.aan .aBaan { background:#fde047; }
.autoSch.aan .aKnop { left:33px; }
.autoSch .aStand { min-width:42px; text-align:left; }
.autoSch.vast { position:fixed; top:calc(max(8px, env(safe-area-inset-top)) + var(--autoZak, 0px)); right:max(8px, env(safe-area-inset-right)); z-index:9000; }
.autoSch.menu { font-size:24px; min-height:64px; padding:8px 16px 8px 10px; margin:10px 0; }
.autoSch.menu .aBaan { width:76px; height:40px; border-radius:20px; } .autoSch.menu .aKnop { width:34px; height:34px; }
.autoSch.menu.aan .aKnop { left:39px; }
.autoSchUitleg { font:600 16px system-ui,sans-serif; color:inherit; opacity:.85; margin:-4px 0 8px; }
`;
  const ICOON = '<svg class="aIc" viewBox="0 0 34 34" aria-hidden="true"><rect x="6" y="10" width="22" height="16" rx="4" fill="#e2e8f0"/>' +
    '<circle cx="13" cy="17" r="2.6" fill="#0f172a"/><circle cx="21" cy="17" r="2.6" fill="#0f172a"/><path d="M13 22h8" stroke="#0f172a" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M17 10V5" stroke="#e2e8f0" stroke-width="2.4"/><circle cx="17" cy="4" r="2.4" fill="#e2e8f0"/></svg>';
  const spellen = {};
  function css() { if (document.getElementById('autoSchCss')) return; const s = document.createElement('style'); s.id = 'autoSchCss'; s.textContent = CSS; document.head.appendChild(s); }
  function sleutel(spel) { return 'auto_' + spel; }
  function lees(spel) { try { return localStorage.getItem(sleutel(spel)) === '1'; } catch (e) { return false; } }
  function bewaar(spel, aan) { try { localStorage.setItem(sleutel(spel), aan ? '1' : '0'); } catch (e) { /* zonder opslag: alleen deze keer */ } }
  function teken(b, aan) {
    b.classList.toggle('aan', aan);
    b.setAttribute('aria-checked', aan ? 'true' : 'false'); b.setAttribute('aria-pressed', aan ? 'true' : 'false');
    b.querySelector('.aKnop').textContent = aan ? '✓' : '✕';
    b.querySelector('.aStand').textContent = aan ? 'AAN' : 'UIT';
    b.title = aan ? 'Auto staat AAN: het spel speelt zichzelf. Tik om uit te zetten.' : 'Auto staat UIT. Tik om het spel zichzelf te laten spelen.';
  }
  function knop(spel, soort, bestaand, tekenId) {
    css();
    const b = bestaand || document.createElement('button');
    b.type = 'button'; b.classList.add('autoSch', soort); b.setAttribute('role', 'switch'); b.dataset.autoSpel = spel; b.onclick = null;
    b.innerHTML = ICOON + '<span class="aNaam">Auto</span><span class="aBaan"><span class="aKnop"' + (tekenId ? ' id="' + tekenId + '"' : '') + '></span></span><span class="aStand"></span>';
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); zet(spel, !lees(spel)); });
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    teken(b, lees(spel));
    return b;
  }
  function zet(spel, aan) {
    aan = !!aan; const was = lees(spel); bewaar(spel, aan);
    document.querySelectorAll('.autoSch').forEach((b) => { if (b.dataset.autoSpel === spel) teken(b, aan); });
    const s = spellen[spel]; if (s && s.bijWissel && was !== aan) { try { s.bijWissel(aan); } catch (e) { /* een fout in het spel breekt de schakelaar niet */ } }
    return aan;
  }
  // de schakelaar IN het spel (rechtsboven, vast). opties.bijWissel(aan) zet Auto in het spel echt aan of uit.
  function maak(spel, opties) {
    const o = opties || {}; spellen[spel] = { bijWissel: o.bijWissel };
    // o.knop: een bestaande Auto-knop van het spel wordt DEZE schakelaar (zelfde id, dus bestaande tests en verwijzingen blijven kloppen)
    let b = document.querySelector('.autoSch.vast[data-auto-spel="' + spel + '"]');
    if (!b) { b = knop(spel, 'vast', o.knop, o.tekenId); (o.ouder || document.body).appendChild(b); }
    if (o.begin !== false && lees(spel) && o.bijWissel) { try { o.bijWissel(true); } catch (e) { /* idem */ } }
    return { aan: () => lees(spel), zet: (a) => zet(spel, a), knop: b, toon: (ja) => { b.style.display = ja === false ? 'none' : ''; } };
  }
  // dezelfde schakelaar op het STARTMENU (in een container), met een korte regel uitleg eronder
  function menu(ouder, spel, uitleg) {
    const b = knop(spel, 'menu'); ouder.appendChild(b);
    const p = document.createElement('div'); p.className = 'autoSchUitleg'; p.textContent = uitleg || 'Aan: het spel speelt zichzelf. Je kunt altijd zelf meespelen.';
    ouder.appendChild(p); return b;
  }
  // de stand alleen TONEN en onthouden, zonder het spel opnieuw te roepen (als het spel zelf Auto omzette, bv. met een eigen knop)
  function toonStand(spel, aan) { bewaar(spel, !!aan); document.querySelectorAll('.autoSch').forEach((b) => { if (b.dataset.autoSpel === spel) teken(b, !!aan); }); }
  window.AutoSchakelaar = { maak, menu, zet, toonStand, aan: lees };
})();
