// Luisterroute (proef), 678/623: JE EIGEN KLOK. Hoe lang ben je onderweg, en na hoeveel minuten was je bij elke stop. Alleen voor lopen en fietsen, en alleen als
// je hem zelf aanzet. Geen ranglijst, geen beste tijd, geen haast, en niets wordt hardop gezegd. Rekent alleen: geen scherm, geen opslag, geen netwerk;
// hoe laat het nu is (`nu`, in duizendsten) geeft app.js mee. De tijd is een SOM VAN STUKKEN: gaat de app even dicht, dan telt die tijd niet mee.
(function (root) {
  'use strict';
  var VOERTUIGEN = ['lopen', 'fiets'], MAX_TUSSEN = 60, MAX_MS = 24 * 3600000, MAX_NAAM = 80;
  function kan(voertuig) { return VOERTUIGEN.indexOf(voertuig) >= 0; }
  // k = { ms: wat er al op stond, sinds: wanneer hij weer ging lopen (null = hij staat stil), tussen: [{ id, naam, ms }] }
  function begin(nu, oud) { var x = schoon(oud); return { ms: x ? x.ms : 0, sinds: nu, tussen: x ? x.tussen : [] }; }
  function totaal(k, nu) { return !k ? 0 : Math.min(MAX_MS, k.ms + (k.sinds === null ? 0 : Math.max(0, nu - k.sinds))); }
  function stop(k, nu) { return k ? { ms: totaal(k, nu), sinds: null, tussen: k.tussen } : null; }
  // Je bent bij een stop. Elke stop telt een keer: kom je er nog eens langs, dan blijft de eerste tijd staan.
  function bij(k, id, naam, nu) {
    if (!k || k.sinds === null || !naam || k.tussen.length >= MAX_TUSSEN || k.tussen.some(function (t) { return t.id === id; })) return k;
    k.tussen.push({ id: String(id), naam: String(naam).slice(0, MAX_NAAM), ms: totaal(k, nu) });
    return k;
  }
  function laatste(k) { return k && k.tussen.length ? k.tussen[k.tussen.length - 1] : null; }
  // Wat er in de opslag stond kan van alles zijn. null = geen klok.
  function schoon(x) {
    if (!x || !(x.ms >= 0) || x.ms > MAX_MS) return null;
    var vorig = 0, t = (Array.isArray(x.tussen) ? x.tussen : []).filter(function (q) {
      if (!q || typeof q.naam !== 'string' || !q.naam || !(q.ms >= vorig) || q.ms > x.ms) return false; vorig = q.ms; return true;
    }).slice(0, MAX_TUSSEN).map(function (q) { return { id: String(q.id || ''), naam: q.naam.slice(0, MAX_NAAM), ms: q.ms }; });
    return { ms: x.ms, sinds: null, tussen: t };
  }
  // Om te bewaren: de stand van nu, zonder begintijd.
  function pak(k, nu) { var x = stop(k, nu); return x ? { ms: Math.round(x.ms), tussen: x.tussen.map(function (t) { return { id: t.id, naam: t.naam, ms: Math.round(t.ms) }; }) } : undefined; }
  var api = { VOERTUIGEN: VOERTUIGEN, MAX_TUSSEN: MAX_TUSSEN, kan: kan, begin: begin, totaal: totaal, stop: stop, bij: bij, laatste: laatste, schoon: schoon, pak: pak };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LRKlok = api;
})(typeof window !== 'undefined' ? window : globalThis);
