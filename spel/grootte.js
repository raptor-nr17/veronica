// 678/431 (15 dec, eigenaar: "de knoppen en de tekst in de spellen zijn te klein, ik kan ze niet lezen").
// DE GEDEELDE INSTELLING GROOTTE voor de spellen (Havenoorlog, Europa, Linieslag, en elk nieuw spel dat hem wil):
//  - drie standen: normaal (de oude maat, voor wie meer kaart wil zien), groot en extra groot; GROOT is de standaard;
//  - de keuze wordt onthouden op dit toestel (localStorage "spel_grootte") en geldt voor alle spellen tegelijk;
//  - de stand staat op <html data-grootte="normaal|groot|extra">; elk spel kiest zelf in zijn CSS wat er groter wordt
//    (meestal met zoom op de INHOUD van een vast vak, nooit op het vak zelf: anders schuift ook de plek op het scherm mee);
//  - de keuzeknop: drie grote knoppen met een letter A die steeds groter wordt, het woord eronder en een vinkje bij de gekozen
//    stand. Het verschil zit in VORM en tekst, nooit alleen in kleur (de eigenaar is een beetje kleurenblind).
// Dit bestand rekent niets en tekent niets in het spel zelf; het spel luistert naar het event "grootte" als het iets moet herberekenen.
(function () {
  'use strict';
  const SL = 'spel_grootte';
  const STANDEN = ['normaal', 'groot', 'extra'];
  const NAAM = { normaal: 'Normaal', groot: 'Groot', extra: 'Extra groot' };
  const STD = 'groot';
  const CSS = `
.grootteKeus { display:flex; flex-direction:column; gap:8px; margin:12px 0; }
.grootteKeus .gkKop { font:800 22px/1.25 system-ui,sans-serif; letter-spacing:0; }
.grootteKeus .gkRij { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px; }
.grootteKeus button { display:flex; flex-direction:column; align-items:center; justify-content:flex-end; gap:2px; min-height:88px; padding:8px 4px;
  border-radius:14px; border:3px solid #94a3b8; background:#1e293b; color:#fff; font:700 18px/1.15 system-ui,sans-serif; letter-spacing:0;
  cursor:pointer; position:relative; -webkit-tap-highlight-color:transparent; touch-action:manipulation; }
.grootteKeus button .gkA { font-weight:900; line-height:1; }
.grootteKeus button[data-stand="normaal"] .gkA { font-size:24px; }
.grootteKeus button[data-stand="groot"] .gkA { font-size:34px; }
.grootteKeus button[data-stand="extra"] .gkA { font-size:44px; }
.grootteKeus button[aria-pressed="true"] { border:4px solid #fde047; background:#1d4ed8; }
.grootteKeus button[aria-pressed="true"]::before { content:'\\2714'; position:absolute; top:4px; right:8px; font:900 22px/1 system-ui,sans-serif; color:#fde047; }
`;
  function css() { if (document.getElementById('grootteCss')) return; const s = document.createElement('style'); s.id = 'grootteCss'; s.textContent = CSS; (document.head || document.documentElement).appendChild(s); }
  function geldig(s) { return STANDEN.includes(s) ? s : STD; }
  // zonder eigen keuze: groot. (window.__spelGrootteStandaard is alleen voor de testhulp: oudere checks krijgen daar de oude maat.)
  function stand() { let s = null; try { s = localStorage.getItem(SL); } catch (e) { /* geen opslag */ } return geldig(s || window.__spelGrootteStandaard); }
  // normaal = de oude maat: dan zet het spel niets extra. groot en extra groot krijgen data-groter, waar de CSS van elk spel aan hangt.
  function pasToe(s) { s = geldig(s); const h = document.documentElement; h.dataset.grootte = s; if (s === 'normaal') delete h.dataset.groter; else h.dataset.groter = '1'; }
  function zet(s) {
    s = geldig(s); try { localStorage.setItem(SL, s); } catch (e) { /* zonder opslag: alleen deze keer */ }
    pasToe(s);
    document.querySelectorAll('.grootteKeus button[data-stand]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.stand === s ? 'true' : 'false'));
    try { window.dispatchEvent(new CustomEvent('grootte', { detail: s })); } catch (e) { /* oude browser */ }
    return s;
  }
  // de keuzeknop: in een menu of pauzescherm. kop = de tekst erboven (mag leeg).
  function knop(houder, kop) {
    css(); const w = document.createElement('div'); w.className = 'grootteKeus'; w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'Grootte van letters en knoppen');
    if (kop !== '') { const k = document.createElement('div'); k.className = 'gkKop'; k.textContent = kop || 'Grootte van letters en knoppen'; w.appendChild(k); }
    const rij = document.createElement('div'); rij.className = 'gkRij'; w.appendChild(rij);
    const nu = stand();
    for (const s of STANDEN) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.stand = s; b.setAttribute('aria-pressed', s === nu ? 'true' : 'false');
      b.innerHTML = '<span class="gkA" aria-hidden="true">A</span><span class="gkN"></span>'; b.querySelector('.gkN').textContent = NAAM[s];
      b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); zet(s); });
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      rij.appendChild(b);
    }
    if (houder) houder.appendChild(w);
    return w;
  }
  pasToe(stand());   // meteen, voor het eerste beeld: geen sprong in grootte na het laden
  window.Grootte = { stand, zet, knop, STANDEN: STANDEN.slice(), NAAM: Object.assign({}, NAAM), STD };
})();
