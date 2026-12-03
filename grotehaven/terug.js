// 678/184: de weg terug naar De Grote Haven. Elk onderdeel (vissen, Havenschat, Stormhaven) is ook los te spelen; alleen wie vanuit
// de grote haven kwam (?vanuit=grotehaven, onthouden voor dit tabblad) krijgt bovenaan een knop terug. Niets anders verandert.
(function () {
  'use strict';
  var SLEUTEL = 'grotehaven_vanuit';
  var script = document.currentScript, doel;
  try { doel = new URL('index.html', script && script.src ? script.src : location.href).href; } catch (e) { return; }
  var vanuit = false;
  try {
    if (/[?&]vanuit=grotehaven(&|$)/.test(location.search)) sessionStorage.setItem(SLEUTEL, '1');
    vanuit = sessionStorage.getItem(SLEUTEL) === '1';
  } catch (e) { vanuit = /[?&]vanuit=grotehaven(&|$)/.test(location.search); }
  if (!vanuit) return;
  // twee plekken: bovenaan in de kop (tijdens het spelen), en bovenaan de levelkaart (die ligt over de kop heen)
  function zet() {
    var kop = document.querySelector('header');
    if (kop && !document.getElementById('grotehavenTerug')) {
      var a = document.createElement('a');
      a.id = 'grotehavenTerug'; a.href = doel; a.textContent = '🏠';
      a.setAttribute('aria-label', 'Terug naar De Grote Haven'); a.title = 'Terug naar De Grote Haven';
      a.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-width:48px;min-height:48px;border-radius:10px;' +
        'background:#f2b632;color:#1d1606;font-size:22px;text-decoration:none;flex:0 0 auto;';
      kop.insertBefore(a, kop.firstChild);
    }
    var kaart = document.querySelector('#kaartScherm .kaart');
    if (kaart && !document.getElementById('grotehavenTerugKaart')) {
      var k = document.createElement('a');
      k.id = 'grotehavenTerugKaart'; k.href = doel; k.textContent = '🏠 Terug naar De Grote Haven';
      k.style.cssText = 'display:block;text-align:center;min-height:52px;line-height:52px;border-radius:12px;background:#f2b632;color:#1d1606;' +
        'font-weight:700;text-decoration:none;margin-bottom:10px;';
      kaart.insertBefore(k, kaart.firstChild);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', zet); else zet();
})();
