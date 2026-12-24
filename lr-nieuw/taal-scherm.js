// Luisterroute (proef): de taal op het scherm (678/578). Kijkt naar alles wat er op de pagina komt en zet het om met taal.js. De app
// zelf blijft Nederlandse zinnen maken. In het Nederlands staat deze laag stil. Wat `data-eigen` draagt (de tekst van een verhaal, de
// tekst van de maker) blijft altijd zoals het is.
(function () {
  'use strict';
  var T = window.LRTaal, SLEUTEL = 'lrnieuw_taal', ATTR = ['aria-label', 'placeholder', 'title', 'alt'];
  var nu = T.maak([], 'nl'), taal = 'nl', rijen = null, oog = null, knopen = new WeakMap(), titel = document.title, bijWissel = null;
  function lees(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function bewaar(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* dan alleen nu */ } }
  function mag(e) { return e && !e.closest('[data-eigen],script,style'); }
  // Wat er stond in het Nederlands, onthouden we per plek: bij een andere taal beginnen we daar weer.
  function zet(plek, naam, is, schrijf) {
    var h = knopen.get(plek); if (!h) knopen.set(plek, h = {});
    var x = h[naam], nl = x && x.uit === is ? x.nl : is, uit = nu.zin(nl);
    h[naam] = { nl: nl, uit: uit };
    if (uit !== is) schrijf(uit);
  }
  function tekst(n) { if (mag(n.parentElement)) zet(n, 't', n.data, function (s) { n.data = s; }); }
  function attr(e, a) { if (e.hasAttribute(a) && mag(e)) zet(e, a, e.getAttribute(a), function (s) { e.setAttribute(a, s); }); }
  function boom(n) {
    if (n.nodeType === 3) { tekst(n); return; }
    if (n.nodeType !== 1) return;
    ATTR.forEach(function (a) { attr(n, a); });
    for (var k = n.firstChild; k; k = k.nextSibling) boom(k);
  }
  function kijk(l) {
    l.forEach(function (m) {
      if (m.type === 'childList') m.addedNodes.forEach(boom);
      else if (m.type === 'characterData') tekst(m.target);
      else attr(m.target, m.attributeName);
    });
  }
  function toon() {
    document.documentElement.lang = taal;
    document.title = nu.zin(titel);
    boom(document.body);
    if (taal !== 'nl' && !oog) {
      oog = new MutationObserver(kijk);
      oog.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
    } else if (taal === 'nl' && oog) { oog.disconnect(); oog = null; }
    if (bijWissel) bijWissel(taal);
  }
  function haal() {
    if (rijen) return Promise.resolve(rijen);
    return fetch('taal.json').then(function (r) { if (!r.ok) throw new Error('taal'); return r.json(); }).then(function (l) { rijen = l; return l; });
  }
  // Lukt de woordenlijst niet, dan blijft de taal die er al stond: nooit een half vertaald scherm.
  function naar(id) {
    var klaar = function (l) { taal = id; nu = T.maak(l, id); toon(); return true; };
    if (id === 'nl') return Promise.resolve(klaar([]));
    return haal().then(klaar, function () { return false; });
  }
  function kies(id) { if (!T.een(id)) return Promise.resolve(false); return naar(id).then(function (goed) { if (goed) bewaar(SLEUTEL, id); return goed; }); }
  function begin(kende, wissel) {
    bijWissel = wissel;
    var id = T.begin(lees(SLEUTEL), navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language], kende);
    // De gevonden taal onthouden we ook: na het kiezen van een voertuig ben je geen nieuwe bezoeker meer, en dan zou hij Nederlands worden.
    return kies(id);
  }
  window.LRTaalScherm = { begin: begin, kies: kies, taal: function () { return taal; }, stem: function () { return T.een(taal).stem; }, zin: function (s) { return nu.zin(s); }, SLEUTEL: SLEUTEL };
}());
