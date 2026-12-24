// Luisterroute (proef): waar wil je over horen (678/579)? Onderwerpen en bronnen aan of uit, een verhaal overslaan, en wat je inspreekt
// schoonmaken tot een zoekterm. Rekent alleen: geen scherm, geen opslag, geen netwerk, geen microfoon.
(function (root) {
  'use strict';
  var ONDERWERPEN = [
    { id: 'geschiedenis', naam: 'Geschiedenis' }, { id: 'gebouwen', naam: 'Monumenten en gebouwen' }, { id: 'natuur', naam: 'Natuur' },
    { id: 'water', naam: 'Water en scheepvaart' }, { id: 'sagen', naam: 'Sagen en oude verhalen' }, { id: 'geloof', naam: 'Geloof en kerk' },
    { id: 'oorlog', naam: 'Oorlog' }, { id: 'rampen', naam: 'Stormen en rampen' }, { id: 'boerenleven', naam: 'Boerenleven' },
    { id: 'mensen', naam: 'Bijzondere mensen' }, { id: 'eten', naam: 'Eten en streekproducten' }, { id: 'weetjes', naam: 'Weetjes' }];
  var BRONNEN = [
    { id: 'wikipedia', naam: 'Wikipedia', re: /(^|\/\/|\.)wikipedia\.org/i }, { id: 'boeken', naam: 'Boeken (DBNL)', re: /(^|\/\/|\.)dbnl\.org/i },
    { id: 'register', naam: 'Het monumentenregister', re: /monumentenregister|cultureelerfgoed\.nl/i }, { id: 'streek', naam: 'Musea, dorpen en kenners', re: null }];
  function bronSoort(b) { return BRONNEN.filter(function (x) { return !x.re || x.re.test(String(b)); })[0].id; }
  function bronSoorten(v) { var u = []; ((v && v.bron) || []).forEach(function (b) { var s = bronSoort(b); if (u.indexOf(s) < 0) u.push(s); }); return u; }
  // Een verhaal klinkt zolang MINSTENS EEN van zijn onderwerpen aan staat en minstens een van zijn bronnen. Zet je Oorlog uit, dan hoor je
  // een verhaal over een kerk dat ook over de oorlog gaat dus nog wel. `uit` = { onderwerpen: [...], bronnen: [...] }.
  function hoort(v, uit) {
    var o = (v && v.onderwerpen) || [], b = bronSoorten(v), u = uit || {};
    var aan = function (l, weg) { return !l.length || l.some(function (x) { return (weg || []).indexOf(x) < 0; }); };
    return aan(o, u.onderwerpen) && aan(b, u.bronnen);
  }
  // Wat er in de opslag stond: alleen namen die bestaan.
  function schoonUit(x) {
    var goed = function (l, lijst) { return Array.isArray(l) ? lijst.map(function (y) { return y.id; }).filter(function (id) { return l.indexOf(id) >= 0; }) : []; };
    return { onderwerpen: goed(x && x.onderwerpen, ONDERWERPEN), bronnen: goed(x && x.bronnen, BRONNEN) };
  }
  // De lijst voor het scherm: alleen wat er is, met het aantal verhalen. `verhalen` = elk verhaal een keer.
  function tel(verhalen) {
    var o = {}, b = {};
    (verhalen || []).forEach(function (v) { (v.onderwerpen || []).forEach(function (x) { o[x] = (o[x] || 0) + 1; }); bronSoorten(v).forEach(function (x) { b[x] = (b[x] || 0) + 1; }); });
    var maak = function (lijst, t) { return lijst.filter(function (x) { return t[x.id]; }).map(function (x) { return { id: x.id, naam: x.naam, n: t[x.id] }; }); };
    return { onderwerpen: maak(ONDERWERPEN, o), bronnen: maak(BRONNEN, b) };
  }
  // Wat je zei wordt een zoekterm: "breng me naar de Voorstraat 5 in Stavoren." -> "de Voorstraat 5 in Stavoren". Alleen de aanloop en het
  // leesteken aan het eind gaan eraf; aan de naam zelf komen we niet.
  var AANLOOP = /^(?:h(?:e|é|a)llo |hoi |h(?:e|é)y )?(?:(?:ik (?:wil|moet|ga)(?: graag)?|breng (?:me|mij)|ga|rijd|rij|fiets|loop|navigeer|route|zoek|start)(?: me| mij)?(?: (?:een )?route)? ?)?naar\s+/i;
  function schoonGesproken(t) {
    var s = String(t || '').replace(/\s+/g, ' ').trim().replace(/[.!?,;:]+$/, '');
    var u = s.replace(AANLOOP, '').replace(/ (?:alsjeblieft|graag)$/i, '').trim();
    if (u === s) u = s.replace(/^zoek\s+/i, '');
    return u || s;
  }
  // 678/603: "naar huis" of "naar mijn werk" is een plek die je zelf bewaarde, net als een andere naam uit Mijn plekken. Geeft de plek, of null; `mist` =
  // je vroeg om Thuis of Werk, maar die staat er nog niet.
  function eigenPlek(t, plekken) {
    var k = String(t || '').toLowerCase().replace(/^(?:naar|mijn|m'n|het) /, '').replace(/^(?:mijn|m'n|het) /, ''), naam = /^(?:t?huis|naar huis)$/.test(k) ? 'thuis' : k === 'werk' ? 'werk' : k;
    var p = (plekken || []).filter(function (x) { return x && String(x.naam).toLowerCase() === naam; })[0];
    return p ? { plek: p } : naam === 'thuis' || naam === 'werk' ? { mist: naam === 'thuis' ? 'Thuis' : 'Werk' } : null;
  }
  // Waarom het inspreken niet lukte: de code van de browser wordt een gewone zin.
  function spraakFout(code) {
    return code === 'not-allowed' || code === 'service-not-allowed' ? 'De microfoon mag niet van je telefoon. Je kunt ook typen.'
      : code === 'no-speech' ? 'Ik hoorde niets. Tik nog eens op de microfoon.'
        : code === 'network' ? 'Inspreken heeft internet nodig. Je kunt ook typen.'
          : code === 'audio-capture' ? 'Ik vind geen microfoon. Je kunt ook typen.' : 'Ik verstond je niet. Probeer het nog eens, of typ het.';
  }
  var api = { ONDERWERPEN: ONDERWERPEN, BRONNEN: BRONNEN, bronSoort: bronSoort, bronSoorten: bronSoorten, hoort: hoort, schoonUit: schoonUit, tel: tel, schoonGesproken: schoonGesproken, eigenPlek: eigenPlek, spraakFout: spraakFout };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LRLuisterkeuze = api;
})(typeof window !== 'undefined' ? window : globalThis);
