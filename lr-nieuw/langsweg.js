// Luisterroute (proef): wat er onderweg nog bij hoort (678/624). Rekent alleen: geen netwerk, geen opslag, geen klok, geen scherm. app.js tekent en praat.
//   de kaart laadt niet; je bent van de route af (de balk); "Straks: ..."; een toilet of eetplek vlakbij; zoeken op naam in de eigen lijsten.
(function (root) {
  'use strict';
  function meter(a, b) { return Math.hypot((a.lon - b.lon) * 111320 * Math.cos(a.lat * Math.PI / 180), (a.lat - b.lat) * 110574); }

  // ---- De kaart. Er is iets mis als er stukken mislukten en er geen een lukte, of als er na twaalf tellen nog niets is.
  var KAART_WACHT_MS = 12000;
  function kaartMis(st) { return !st.lukt && (st.mis > 0 || st.bezigMs >= KAART_WACHT_MS); }

  // ---- De balk als je van de route af bent. weg = 'zoekt' (de app rekent een nieuwe route uit), 'mis' (dat lukte niet), 'terug' (een vaste route:
  // die verandert nooit), 'nieuw' (de nieuwe route is er) of 'keer' (678/629: de route ligt achter je). `zin` = waar de route ligt (LRAfslag.terug).
  var AF_NA = 2;   // pas na twee plekken achter elkaar: een plek kan een keer verspringen
  function afBalk(weg, zin) {
    if (weg === 'nieuw') return { teken: 'goed', kop: 'Nieuwe route', doet: ['Je gaat verder vanaf waar je bent.'] };
    if (weg === 'keer') return { teken: 'keer', kop: 'Keer om als het kan', doet: ['De route ligt achter je.', zin] };
    if (weg === 'zoekt') return { teken: 'zoekt', kop: 'Je bent van de route af', doet: ['Ik zoek een nieuwe route.'] };
    return { teken: 'pijl', kop: 'Je bent van de route af', doet: [weg === 'mis' ? 'Een nieuwe route lukt hier niet.' : 'Ga terug naar de route.', zin] };
  }

  // ---- "Straks: ...". Alleen het eerstvolgende verhaal, een keer, en in dit stuk ervoor: niet te vroeg, en niet zo laat dat het verhaal er al is.
  var STRAKS_M = { lopen: [60, 200], fiets: [100, 400], auto: [300, 1200], boot: [120, 500], ov: [400, 1500] };
  // sm = [{ id, meter }] van de stops MET een verhaal dat nu mag klinken
  function straks(sm, voortgang, voertuig, gezegd) {
    var g = STRAKS_M[voertuig], eerst = null;
    if (!g) return null;
    sm.forEach(function (x) { if (x.meter > voortgang && (!eerst || x.meter < eerst.meter)) eerst = x; });
    if (!eerst || gezegd[eerst.id]) return null;
    var m = eerst.meter - voortgang;
    return m >= g[0] && m <= g[1] ? eerst.id : null;
  }

  // ---- Een toilet of een eetplek vlakbij, uit de lijst die al in de app zit. `ver` = hoogstens zo ver van je weg, `op` = zo ver voor je uit.
  var DICHTBIJ = { lopen: { ver: 80, op: [40, 300] }, fiets: { ver: 120, op: [80, 600] }, auto: { ver: 150, op: [300, 1500] } }, PLEK_ELKE_MS = 600000;
  // Alles langs deze lijn, op volgorde: [{ id, soort, naam, m }]. Een toilet alleen voor klanten doet niet mee, een eetplek zonder naam ook niet.
  function langs(data, lijn, voertuig, bijLijn) {
    var g = DICHTBIJ[voertuig], uit = [], z = 90, n = -90, w = 180, o = -180;
    if (!g || !lijn || lijn.length < 2) return uit;
    lijn.forEach(function (p) { z = Math.min(z, p.lat); n = Math.max(n, p.lat); w = Math.min(w, p.lon); o = Math.max(o, p.lon); });
    ['toilet', 'eten'].forEach(function (soort) {
      ((data && data.soorten && data.soorten[soort]) || []).forEach(function (q) {
        var p = { lat: q[1] / 1e5, lon: q[0] / 1e5 };
        if (q[3] === 'k' || (soort === 'eten' && !q[2]) || p.lat < z - 0.003 || p.lat > n + 0.003 || p.lon < w - 0.005 || p.lon > o + 0.005) return;
        var b = bijLijn(p, lijn);
        if (b.ver <= g.ver) uit.push({ id: soort + q[0] + ',' + q[1], soort: soort, naam: q[2] || '', m: b.op });
      });
    });
    return uit.sort(function (a, b) { return a.m - b.m; });
  }
  // Zonder lijn ("Vertel onderweg"): wat er om je heen ligt, het dichtstbij eerst. m = hoe ver het is.
  function rondom(data, hier, voertuig) {
    var g = DICHTBIJ[voertuig], uit = [];
    if (!g) return uit;
    ['toilet', 'eten'].forEach(function (soort) {
      ((data && data.soorten && data.soorten[soort]) || []).forEach(function (q) {
        if (q[3] === 'k' || (soort === 'eten' && !q[2]) || Math.abs(q[1] / 1e5 - hier.lat) > 0.02) return;
        var m = meter(hier, { lat: q[1] / 1e5, lon: q[0] / 1e5 });
        if (m <= g.op[1] / 2) uit.push({ id: soort + q[0] + ',' + q[1], soort: soort, naam: q[2] || '', m: m });
      });
    });
    return uit.sort(function (a, b) { return a.m - b.m; });
  }
  // Welke noemen we nu? Een toilet gaat voor een eetplek. Hooguit een per tien minuten (sinds = hoe lang geleden de vorige), en elke plek een keer.
  function plekNu(lijst, voortgang, voertuig, gezegd, sinds) {
    var g = DICHTBIJ[voertuig];
    if (!g || sinds < PLEK_ELKE_MS) return null;
    var kan = lijst.filter(function (x) { var d = x.m - voortgang; return !gezegd[x.id] && d >= g.op[0] && d <= g.op[1]; });
    return kan.filter(function (x) { return x.soort === 'toilet'; })[0] || kan[0] || null;
  }
  // Nooit "open": dat weten we niet.
  function plekZin(x, m) {
    var ver = m < 950 ? Math.max(50, Math.round(m / 50) * 50) + ' meter' : (Math.round(m / 100) / 10).toString().replace('.', ',') + ' km';
    return 'Vlakbij, over ' + ver + ': ' + (x.soort === 'toilet' ? 'een toilet' : 'eetplek ' + x.naam) + '. Kijk zelf of het open is.';
  }

  // ---- Zoeken op naam, in de lijsten die op de telefoon staan. null = dit is een adres of een plaats: daar gaat de lijst niet over.
  var ZOEK_MAX = 5, BIJ_DORP_M = 6000;
  function woorden(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’`]/g, '').split(/[^a-z0-9]+/).filter(Boolean); }
  var VUL = ['de', 'het', 'een', 'in', 'bij', 'te', 'van', 'naar', 'der', 'den', 'the', 'der', 'die', 'das'];
  function past(naam, w) {
    var n = woorden(naam), vol = 0;
    return w.every(function (x, i) {
      if (n.indexOf(x) >= 0) { vol++; return true; }
      return i === w.length - 1 && x.length >= 4 && n.some(function (y) { return y.indexOf(x) === 0; });
    }) ? { vol: vol, lang: n.length } : null;
  }
  // [] = de lijst kent deze naam niet. lijst = [{ naam, soort, lat, lon }], dorpen = [{ naam, lat, lon }], bij = waar je begint (of null)
  // 678/637: dezelfde naam en dezelfde soort vlak bij elkaar (twee stops in Hindeloopen) staat er een keer: op het scherm zijn die regels gelijk.
  var EEN_NAAM_M = 1500;
  function alEen(l, p) { var k = woorden(p.naam).join(' '); return l.some(function (x) { return x.soort === p.soort && woorden(x.naam).join(' ') === k && meter(x, p) <= EEN_NAAM_M; }); }
  function zoek(lijst, dorpen, term, bij) {
    var w = woorden(term);
    if (!w.length || w.join('').length < 3 || /\d/.test(term)) return null;
    var dorp = null, kort = w;
    dorpen.forEach(function (d) {
      var dw = woorden(d.naam);
      if (dw.length && dw.every(function (x) { return w.indexOf(x) >= 0; }) && (!dorp || dw.length > dorp.w.length)) dorp = { d: d, w: dw };
    });
    if (dorp) { kort = w.filter(function (x) { return dorp.w.indexOf(x) < 0; }); if (!kort.some(function (x) { return VUL.indexOf(x) < 0; })) return null; }
    w = w.filter(function (x) { return VUL.indexOf(x) < 0; }); kort = kort.filter(function (x) { return VUL.indexOf(x) < 0; });
    if (!w.length) return null;
    var uit = [], gezien = {}, voor = {}, begint = false;
    lijst.forEach(function (p) {
      var q = past(p.naam, w) || (dorp && kort.length && meter(p, dorp.d) <= BIJ_DORP_M ? past(p.naam, kort) : null);
      if (!q) return;
      var kaal = woorden(p.naam).filter(function (x) { return VUL.indexOf(x) < 0; }), i = kaal.indexOf(w[0]), vooraan = i < 1; begint = begint || vooraan; if (i > 0) voor[kaal.slice(0, i).join(' ')] = 1;
      var k = woorden(p.naam).join(' ') + Math.round(p.lat * 500) + ',' + Math.round(p.lon * 300);   // dezelfde plek uit twee lijsten: een keer
      if (gezien[k] || alEen(uit, p)) return; gezien[k] = 1;
      var dicht = null, dm = Infinity;
      dorpen.forEach(function (d) { if (d.klein) return; var m = meter(p, d); if (m < dm) { dm = m; dicht = d; } });   // 678/637: een klein dorp is te vinden, maar "Supermarkt bij Lytsewierrum" zegt niemand iets
      uit.push({ naam: p.naam, soort: p.soort, lat: p.lat, lon: p.lon, dorp: dicht && dm <= BIJ_DORP_M ? dicht.naam : '', ver: bij ? Math.round(meter(bij, p)) : null, vol: q.vol, lang: q.lang, vooraan: vooraan });
    });
    // "Pizzeria Appelscha", "Bospaviljoen Appelscha": een woord dat alleen achter verschillende namen staat is een plaats
    if (w.length === 1 && !dorp && !begint && Object.keys(voor).length > 1) return null;
    return uit.sort(function (a, b) { return b.vol - a.vol || (a.ver !== null && b.ver !== null ? a.ver - b.ver : a.lang - b.lang) || a.naam.localeCompare(b.naam); }).slice(0, ZOEK_MAX);
  }

  // ---- 678/627: suggesties terwijl je typt, uit dezelfde lijsten. Vanaf twee letters, hooguit vijf. Elk woord dat je typt is het begin van een woord in de
  // naam; staat de plaats erbij ("poiesz sn"), dan telt die mee. Begint de naam met wat je typt, dan gaat hij voor; daarna een eigen plek, een plaats, en de rest
  // op afstand. lijst = [{ naam, soort, lat, lon, eigen?, plaats?, slug? }].
  var RAAD_VANAF = 2;
  function raad(lijst, dorpen, term, bij) {
    var w = woorden(term), uit = [], gezien = {};
    if (w.join('').length < RAAD_VANAF) return [];
    var in1 = function (n, x) { return n.some(function (y) { return y.indexOf(x) === 0; }); };
    var dicht = function (p) { var u = null, dm = BIJ_DORP_M; dorpen.forEach(function (d) { if (d.klein) return; var m = meter(p, d); if (m <= dm) { dm = m; u = d; } }); return u; };
    lijst.forEach(function (p) {
      var n = woorden(p.naam), kaal = n.filter(function (x) { return VUL.indexOf(x) < 0; }), over = w.filter(function (x) { return !in1(n, x); }), d = null;
      if (over.length === w.length) return;
      if (over.length) { if (p.plaats || !(d = dicht(p))) return; var dw = woorden(d.naam); if (!over.every(function (x) { return in1(dw, x); })) return; }
      uit.push({ p: p, d: d, voor: n[0].indexOf(w[0]) === 0 || (kaal[0] || '').indexOf(w[0]) === 0 ? 0 : 1, rang: p.eigen ? 0 : p.plaats ? 1 : 2, ver: bij ? meter(bij, p) : 0, lang: n.length });
    });
    uit.sort(function (a, b) { return a.voor - b.voor || a.rang - b.rang || a.ver - b.ver || a.lang - b.lang || a.p.naam.localeCompare(b.p.naam); });
    var een = [];
    return uit.filter(function (x) {   // dezelfde plek uit twee lijsten: een keer; een plaats telt op zijn naam
      var k = woorden(x.p.naam).join(' '), k2 = k + Math.round(x.p.lat * 500) + ',' + Math.round(x.p.lon * 300), dubbel = gezien[k2] || (x.p.plaats && gezien['p' + k]);
      gezien[k2] = 1; if (x.p.plaats) gezien['p' + k] = 1; if (dubbel || alEen(een, x.p)) return false; een.push(x.p); return true;
    }).slice(0, ZOEK_MAX).map(function (x) {
      var d = x.p.plaats || x.p.eigen ? null : x.d || dicht(x.p);
      return { naam: x.p.naam, soort: x.p.soort, lat: x.p.lat, lon: x.p.lon, slug: x.p.slug, dorp: d ? d.naam : '' };
    });
  }

  // ---- Een eigen zin bij "Klopt dit niet?": gewone tekst, een regel, niet te lang.
  var ZIN_MAX = 300;
  function schoonZin(t) { return String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, ZIN_MAX); }

  var api = { KAART_WACHT_MS: KAART_WACHT_MS, kaartMis: kaartMis, AF_NA: AF_NA, afBalk: afBalk, STRAKS_M: STRAKS_M, straks: straks, DICHTBIJ: DICHTBIJ, PLEK_ELKE_MS: PLEK_ELKE_MS, langs: langs, rondom: rondom, plekNu: plekNu,
    plekZin: plekZin, ZOEK_MAX: ZOEK_MAX, zoek: zoek, RAAD_VANAF: RAAD_VANAF, raad: raad, ZIN_MAX: ZIN_MAX, schoonZin: schoonZin };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LRLangs = api;
})(typeof window !== 'undefined' ? window : this);
