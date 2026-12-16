// 678/434 (16 dec, eigenaar: "bescherm mijn werk"): DE COPYRIGHTREGEL, op een plek. Klein onderaan het startscherm van de spellen.
// Alle rechten voorbehouden: geen open-sourcelicentie (zie LICENSE op de site). Onderdelen van derden houden hun eigen licentie
// (three.js: wereld/vendor/three-LICENSE.txt, de zeegeluiden: spel/zee/LICENTIES.md). De naam staat hier EEN keer.
(function () {
  'use strict';
  var JAAR = 2026, HOUDER = 'raptor-nr17';
  var REGEL = '© ' + JAAR + ' ' + HOUDER + '. Alle rechten voorbehouden. Niet kopiëren of hergebruiken zonder toestemming.';
  function maak() { var p = document.createElement('p'); p.className = 'rechtenregel'; p.setAttribute('data-rechten', ''); p.textContent = REGEL; stijl(p); return p; }
  function stijl(p) { p.style.cssText = 'font:400 13px/1.4 system-ui,sans-serif;color:inherit;opacity:.75;margin:18px 0 4px;text-align:center'; }
  // Zet de regel onderaan een element (een menu dat in JavaScript wordt gebouwd).
  function zet(el) { if (!el) return null; var p = maak(); el.appendChild(p); return p; }
  // Vul elk vast <p data-rechten> in de pagina.
  function vul() { var l = document.querySelectorAll('[data-rechten]'); for (var i = 0; i < l.length; i++) { l[i].textContent = REGEL; if (!l[i].className) l[i].className = 'rechtenregel'; stijl(l[i]); } }
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vul); else vul(); }
  var R = { REGEL: REGEL, JAAR: JAAR, HOUDER: HOUDER, zet: zet, vul: vul };
  if (typeof window !== 'undefined') window.Rechten = R;
  if (typeof module !== 'undefined') module.exports = R;
})();
