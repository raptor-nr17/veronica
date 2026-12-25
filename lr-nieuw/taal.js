// Luisterroute (proef): de taal van de app (678/578). EEN laag bovenop alles: de rest van de app maakt Nederlandse zinnen, deze laag zet
// ze om. In het Nederlands doet hij niets. Rekent alleen: geen scherm, geen opslag, geen netwerk (de tabel krijgt hij mee).
//
// De tabel (inhoud/taal.txt, bij het bouwen taal.json) heeft regels [nederlands, duits, engels]. In een regel mag staan:
//   {#a}  een getal (in het Engels wordt 1,5 vanzelf 1.5)
//   {a}   iets dat blijft zoals het is: een naam, een straat, een adres
//   {!a}  een stukje dat zelf ook in de tabel moet staan ("linksaf"); staat het er niet, dan past de regel niet
//   {?a}  een stukje dat vertaald wordt als dat kan, en anders blijft ("Stavoren", maar ook "Punt 2")
// Een zin die niet in de tabel past blijft Nederlands: nooit een lege plek, nooit een halve zin.
(function (root) {
  'use strict';
  var TALEN = [{ id: 'nl', naam: 'Nederlands', stem: 'nl-NL' }, { id: 'de', naam: 'Deutsch', stem: 'de-DE' }, { id: 'en', naam: 'English', stem: 'en-GB' }];
  var GETAL = '(\\d+(?:[.,]\\d+)*(?:[-\\u2013]\\d+(?:[.,]\\d+)*)?)';
  function een(id) { return TALEN.filter(function (t) { return t.id === id; })[0] || null; }
  // De taal om mee te beginnen. Wie al koos houdt zijn keuze. Een nieuwe bezoeker krijgt de taal van zijn telefoon als de app die kent,
  // en anders Engels. Wie de app al in het Nederlands gebruikte (`kende`) houdt het Nederlands.
  function begin(bewaard, talen, kende) {
    if (een(bewaard)) return bewaard;
    if (kende) return 'nl';
    var l = [].concat(talen || []).map(function (t) { return String(t || '').slice(0, 2).toLowerCase(); }).filter(Boolean);
    for (var i = 0; i < l.length; i++) { if (een(l[i])) return l[i]; if (l[i] === 'fy') return 'nl'; }
    return l.length ? 'en' : 'nl';
  }
  function maak(rijen, taal) {
    var kol = taal === 'de' ? 1 : taal === 'en' ? 2 : 0, vast = {}, vormen = [], klaar = {}, aantal = 0;
    if (!kol) return { taal: 'nl', zin: function (s) { return s; }, past: function (s) { return s; } };
    (rijen || []).forEach(function (r) {
      if (!r[0] || !r[kol]) return;
      if (r[0].indexOf('{') < 0) { vast[r[0]] = r[kol]; return; }
      var namen = [], re = '', kaal = 0;
      r[0].split(/(\{[#!?]?\w+\})/).forEach(function (d) {
        var m = /^\{([#!?]?)(\w+)\}$/.exec(d);
        if (!m) { re += d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); kaal += d.length; return; }
        namen.push({ soort: m[1], naam: m[2] }); re += m[1] === '#' ? GETAL : '(.+?)';
      });
      // 678/629: een regel als "{a}. Verder op het brommerpad." is voor een straatnaam vooraan, niet voor een hele zin
      vormen.push({ kop: /^\{\??\w+\}\. /.test(r[0]), re: new RegExp('^' + re + '$'), namen: namen, uit: r[kol], kaal: kaal, getallen: namen.filter(function (n) { return n.soort === '#'; }).length });
    });
    // de regel met de meeste vaste letters eerst; bij gelijk de regel met de meeste getallen: die zegt het meest precies wat hij is
    vormen.sort(function (a, b) { return b.kaal - a.kaal || b.getallen - a.getallen; });
    // 678/626: de punt van "Burg. Kuperusplein" is geen eind van een zin
    var SOORT_VOOR = /^(?:Trekker|Snorfiets|Bromfiets|Speed pedelec|E-step): (?=[A-Z])/;   // 678/682: de dubbele punt in zo'n ritnaam is geen eind van een zin
    // 678/682: "In 1 Kilometer", niet "In 1 Kilometern" (en niet "1 kilometres"); 1,1 blijft meervoud
    function enkel(u) { return u.replace(taal === 'de' ? /(^|[^\d.,])1 Kilometern\b/g : /(^|[^\d.,])1 kilometres\b/g, function (_, v) { return v + (taal === 'de' ? '1 Kilometer' : '1 kilometre'); }); }
    var AFKORT = /\b(?:Burg|Prof|Ing|Ir|Dr|Drs|Ds|Mr|Jhr|Mgr|St|Kon|Chr|Joh|Johs|Jac|Nic|Gen|Gebr|Mej|Past|Pres|Ind|Abr)\.\s(?=[A-Z])/gi;
    // Een hele zin of een los stukje: de vertaling, of null.
    function past(s, diep) {
      if (Object.prototype.hasOwnProperty.call(vast, s)) return vast[s];
      if ((diep || 0) > 4) return null;
      for (var i = 0; i < vormen.length; i++) {
        var v = vormen[i], m = v.re.exec(s);
        if (!m) continue;
        var w = {}, goed = true;
        for (var j = 0; j < v.namen.length && goed; j++) {
          var n = v.namen[j], x = m[j + 1];
          // een naam loopt nooit over het eind van een zin heen ("... verhalen in. Je hoort ze"): dan is het een andere regel
          if (n.soort !== '#' && /(?:[A-Za-z][a-z]|\))[.!?:]\s/.test(x.replace(AFKORT, '').replace(SOORT_VOOR, ''))) { goed = false; break; }
          if (v.kop && !j && past(x + '.', (diep || 0) + 1) !== null) { goed = false; break; }
          if (n.soort === '#') w[n.naam] = taal === 'en' ? x.replace(/,/g, '.') : x;
          else if (n.soort === '') w[n.naam] = x;
          else { var y = past(x, (diep || 0) + 1); if (y === null && n.soort === '!') goed = false; else w[n.naam] = y === null ? x : y; }
        }
        if (goed) return v.uit.replace(/\{(\w+)\}/g, function (_, k) { return w[k] === undefined ? '' : w[k]; });
      }
      return null;
    }
    // Meer zinnen achter elkaar: eerst het geheel, dan zin voor zin. Staat er ook maar een deel in de tabel, dan wordt dat deel vertaald.
    function zin(s) {
      var t = String(s == null ? '' : s), kern = t.trim();
      if (!/[A-Za-z]{2}/.test(kern)) return t;
      if (Object.prototype.hasOwnProperty.call(klaar, kern)) return t.replace(kern, function () { return klaar[kern]; });
      var plat = kern.replace(/\s+/g, ' '), uit = past(plat), d;
      if (uit === null) {
        d = plat.split(/ (?=[A-Z"\u201c0-9])/);
        // de langste reeks stukken die samen in de tabel past, van links naar rechts
        var op = [], i = 0;
        while (i < d.length) {
          var k = d.length, z = null;
          for (; k > i; k--) { var deel = d.slice(i, k).join(' '); if ((k === d.length || /[.!?:]$/.test(deel)) && (z = past(deel)) !== null) break; }
          if (z !== null) { op.push(z); i = k; } else {
            var e = i + 1; while (e < d.length && !/[.!?:]$/.test(d[e - 1])) e++;
            op.push(d.slice(i, e).join(' ')); i = e;
          }
        }
        uit = op.join(' ');
      }
      uit = enkel(uit);
      if (aantal++ < 4000) klaar[kern] = uit;
      return t.replace(kern, function () { return uit; });
    }
    return { taal: taal, zin: zin, past: function (s) { return past(String(s).trim().replace(/\s+/g, ' ')); } };
  }
  // De tekst van een verhaal in een taal: { tekst, taal }. Is er geen goedgekeurde vertaling, dan blijft het Nederlands.
  function verhaal(v, taal) {
    var x = v && v.talen && v.talen[taal];
    return x ? { tekst: x, taal: taal } : { tekst: (v && v.tekst) || '', taal: 'nl' };
  }
  var api = { TALEN: TALEN, een: een, begin: begin, maak: maak, verhaal: verhaal };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LRTaal = api;
})(typeof window !== 'undefined' ? window : globalThis);
