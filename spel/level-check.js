// Stormhaven: de ENE poort voor een level (678/151, uitgebreid in 678/154). Elk level -- met de hand gemaakt of door de lokale AI op het
// rek -- gaat hier doorheen voordat het speelbaar is. Hier staat ook hoe de CODE een level bouwt uit wat het model levert (naam,
// inleiding, golfzinnen, moeilijkheid): het model schrijft tekst, de code maakt de vaargeul, de golven en kiest de torens.
(function (wortel, maak) {
  // 678/159: maak(Kern) voor elk spel op de kern; de standaard is Stormhaven
  if (typeof module === 'object' && module.exports) { module.exports = maak(require('./spel-kern.js')); module.exports.maak = maak; }
  else { wortel.LevelCheck = maak(wortel.SpelKern); wortel.LevelCheck.maak = maak; }
})(typeof self !== 'undefined' ? self : this, function (Kern) {
  'use strict';
  var BREEDTE = 10, HOOGTE = 15;
  var MIN_PAD = 14, MIN_GOLVEN = 3, MAX_GOLVEN = 15, MAX_BAZEN = 3;
  var MAX_NAAM = 40, MAX_INTRO = 300, MAX_GOLFTEKST = 120;
  var SPEELDUUR = [60, 1200];

  // Herhaalbaar toeval (mulberry32): hetzelfde zaad = dezelfde vaargeul.
  function toeval(zaad) {
    var a = (zaad >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Een slingerende vaargeul van boven (het meer) naar onder (de haven). Elke rij een horizontale strook naar een willekeurige
  // kolom, dan twee vakjes omlaag: zo blijft er altijd ruimte voor torens tussen de bochten.
  function maakPad(zaad, breedte, hoogte) {
    breedte = breedte || BREEDTE; hoogte = hoogte || HOOGTE;
    var r = toeval(zaad), x = 1 + Math.floor(r() * (breedte - 2)), y = 0, pad = [[x, 0]];
    while (y < hoogte - 1) {
      var doel = 1 + Math.floor(r() * (breedte - 2)), stap = doel > x ? 1 : -1;
      while (x !== doel) { x += stap; pad.push([x, y]); }
      var omlaag = Math.min(2, hoogte - 1 - y);
      for (var i = 0; i < omlaag; i++) { y += 1; pad.push([x, y]); }
    }
    return pad;
  }

  // Welke vijanden en torens bij welke moeilijkheid horen (1-4). Zo blijft een level van het rek in de lijn van de vaste levels.
  var MENG = {
    1: { vijanden: ['golf', 'schuimkop'], torens: ['vuurtoren', 'dijkwerker', 'kanon'] },
    2: { vijanden: ['golf', 'schuimkop', 'vloedgolf', 'druppels'], torens: ['vuurtoren', 'dijkwerker', 'kanon', 'molen'] },
    3: { vijanden: ['golf', 'schuimkop', 'vloedgolf', 'druppels', 'mist', 'ijsschots'], torens: ['vuurtoren', 'dijkwerker', 'kanon', 'molen', 'bliksem'] },
    4: { vijanden: ['golf', 'schuimkop', 'vloedgolf', 'druppels', 'mist', 'ijsschots', 'breker'], torens: Kern.TOREN_VOLGORDE.slice() },
  };

  // De golven uit de moeilijkheid. Aantal golven = aantal zinnen van het model (begrensd). Een baas in de laatste golf vanaf 3.
  function maakGolven(moeilijkheid, teksten) {
    var m = Math.max(1, Math.min(4, Math.round(Number(moeilijkheid) || 1)));
    var n = Math.max(MIN_GOLVEN, Math.min(MAX_GOLVEN, (teksten || []).length || 5));
    var mix = MENG[m].vijanden, golven = [];
    for (var i = 0; i < n; i++) {
      var kracht = Math.round(12 + i * (5 + m) + m * 2);
      var groepen = [{ soort: 'golf', aantal: 4 + i + Math.floor(m / 2), hp: kracht, tussen: 1.1 }];
      if (i >= 1) groepen.push({ soort: mix[(i % (mix.length - 1)) + 1], aantal: 3 + Math.floor(i / 2), hp: kracht, tussen: 0.9 });
      if (i === n - 1 && m >= 3) groepen.push({ soort: m >= 4 ? 'springvloed' : 'stormkoning', aantal: 1, hp: Math.round(kracht * 1.2), tussen: 1 });
      golven.push({ tekst: (teksten && teksten[i]) || '', groepen: groepen });
    }
    return golven;
  }

  // Wat het model levert -> een volledig level. Gooit niets weg en verzint niets: lege tekst blijft leeg (de keuring zegt nee).
  function bouwUitVoorstel(voorstel, zaad) {
    var v = voorstel || {};
    var m = Math.max(1, Math.min(4, Math.round(Number(v.moeilijkheid) || 1)));
    var h = 2166136261, naam = typeof v.naam === 'string' ? v.naam : '';
    for (var i = 0; i < naam.length; i++) { h ^= naam.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return {
      id: 'ai-' + h.toString(36) + '-' + (zaad >>> 0).toString(36),
      naam: typeof v.naam === 'string' ? v.naam.trim() : '',
      intro: typeof v.intro === 'string' ? v.intro.trim() : '',
      breedte: BREEDTE, hoogte: HOOGTE,
      pad: maakPad(zaad),
      startMunten: 150 + m * 20, levens: 15,
      torens: MENG[m].torens.slice(),
      golven: maakGolven(m, Array.isArray(v.golfteksten) ? v.golfteksten.map(function (t) { return typeof t === 'string' ? t.trim() : ''; }) : []),
      bron: 'rek', bevestigd: null,
    };
  }

  // Tekst die de speler ziet. Geen adres, geen link, geen e-mail, geen cijfers (een klein model verzint getallen), geen opmaak.
  function tekstFout(t, max, veld, verplicht) {
    if (typeof t !== 'string') return veld + ': geen tekst';
    if (verplicht && !t.trim()) return veld + ': leeg';
    if (t.length > max) return veld + ': langer dan ' + max + ' tekens';
    if (/https?:|www\.|@|\.(nl|com|org|de|eu)\b/i.test(t)) return veld + ': bevat een adres';
    if (/[0-9]/.test(t)) return veld + ': bevat een cijfer';
    if (/[<>{}\[\]`*_#|\\]/.test(t)) return veld + ': bevat opmaak of code';
    return null;
  }

  function isGetal(n, min, max) { return typeof n === 'number' && isFinite(n) && n >= min && n <= max; }

  function golfFouten(g, i, f) {
    var nr = 'golf ' + (i + 1);
    if (!g || typeof g !== 'object') { f.push(nr + ': geen golf'); return 0; }
    var t = tekstFout(g.tekst, MAX_GOLFTEKST, nr, true);
    if (t) f.push(t);
    var bazen = 0;
    if (Array.isArray(g.groepen)) {
      if (!g.groepen.length || g.groepen.length > 6) { f.push(nr + ': een tot zes groepen'); return 0; }
      g.groepen.forEach(function (gr, k) {
        var v = gr && Kern.VIJANDEN[gr.soort];
        if (!v) { f.push(nr + ', groep ' + (k + 1) + ': onbekende vijand'); return; }
        if (!isGetal(gr.aantal, 1, 80) || !isGetal(gr.hp, 1, 5000) || !isGetal(gr.tussen, 0.1, 5) || (gr.snelheid !== undefined && !isGetal(gr.snelheid, 0.3, 3))
          || (gr.vertraging !== undefined && !isGetal(gr.vertraging, 0, 30))) f.push(nr + ', groep ' + (k + 1) + ': getallen buiten de grens');
        if (v.baas) { bazen += gr.aantal; if (gr.aantal > 1) f.push(nr + ': hoogstens een baas per groep'); }
      });
    } else if (!isGetal(g.aantal, 1, 60) || !isGetal(g.hp, 1, 2000) || !isGetal(g.snelheid, 0.2, 4) || !isGetal(g.tussen, 0.2, 5)) {
      f.push(nr + ': getallen buiten de grens');
    }
    return bazen;
  }

  function vormFouten(l) {
    var f = [];
    if (!l || typeof l !== 'object') return ['geen level'];
    if (typeof l.id !== 'string' || !/^[a-z0-9-]{2,40}$/.test(l.id)) f.push('id: kleine letters, cijfers en streepjes');
    [tekstFout(l.naam, MAX_NAAM, 'naam', true), tekstFout(l.intro, MAX_INTRO, 'intro', true)].forEach(function (x) { if (x) f.push(x); });
    if (!isGetal(l.breedte, 5, 14) || !isGetal(l.hoogte, 8, 20)) f.push('veld: breedte 5-14, hoogte 8-20');
    if (!isGetal(l.startMunten, 40, 1000)) f.push('startMunten: 40-1000');
    if (!isGetal(l.levens, 1, 30)) f.push('levens: 1-30');
    if (l.torens !== undefined) {
      if (!Array.isArray(l.torens) || !l.torens.length || l.torens.some(function (t) { return !Kern.TORENS[t]; })) f.push('torens: een lijst van bestaande torens');
      else if (l.torens.indexOf(Kern.TOREN_VOLGORDE[0]) < 0) f.push('torens: de ' + Kern.TORENS[Kern.TOREN_VOLGORDE[0]].naam.toLowerCase() + ' hoort er altijd bij');
    }
    if (!Array.isArray(l.pad) || l.pad.length < MIN_PAD) f.push('pad: minstens ' + MIN_PAD + ' vakjes');
    else {
      var gezien = {};
      for (var i = 0; i < l.pad.length; i++) {
        var p = l.pad[i];
        if (!Array.isArray(p) || p.length !== 2 || !Number.isInteger(p[0]) || !Number.isInteger(p[1])) { f.push('pad: vak ' + i + ' is geen [x,y]'); break; }
        if (p[0] < 0 || p[1] < 0 || p[0] >= l.breedte || p[1] >= l.hoogte) { f.push('pad: vak ' + i + ' ligt buiten het veld'); break; }
        if (gezien[p]) { f.push('pad: vak ' + i + ' komt twee keer voor'); break; }
        gezien[p] = 1;
        if (i > 0 && Math.abs(p[0] - l.pad[i - 1][0]) + Math.abs(p[1] - l.pad[i - 1][1]) !== 1) { f.push('pad: vak ' + i + ' sluit niet aan'); break; }
      }
      var b = l.pad[0], e = l.pad[l.pad.length - 1];
      if (f.length === 0 && b[1] !== 0) f.push('pad: begint niet aan de bovenrand (het meer)');
      if (f.length === 0 && e[1] !== l.hoogte - 1) f.push('pad: eindigt niet aan de onderrand (de haven)');
    }
    if (!Array.isArray(l.golven) || l.golven.length < MIN_GOLVEN || l.golven.length > MAX_GOLVEN) f.push('golven: ' + MIN_GOLVEN + '-' + MAX_GOLVEN);
    else {
      var bazen = 0;
      l.golven.forEach(function (g, i) { bazen += golfFouten(g, i, f); });
      if (bazen > MAX_BAZEN) f.push('hoogstens ' + MAX_BAZEN + ' bazen in een level');
    }
    return f;
  }

  // Het proefspel. Zonder torens moet je verliezen; met EEN toren mag je niet winnen (te makkelijk); de proefspeler moet winnen,
  // binnen een redelijke speelduur.
  function proefspel(l) {
    var zonder = Kern.speelBot(l, { geenBouw: true });
    var bot = Kern.speelBot(l);
    var lui = Kern.speelBot(l, { maxTorens: 1 });
    var f = [];
    if (zonder.status !== 'verloren') f.push('te makkelijk: zonder torens win je al');
    if (lui.status === 'gewonnen') f.push('te makkelijk: met een toren win je al');
    if (bot.status !== 'gewonnen') f.push('onmogelijk: de proefspeler verliest (golf ' + bot.golf + ')');
    var duur = bot.tijd;
    if (bot.status === 'gewonnen' && (duur < SPEELDUUR[0] || duur > SPEELDUUR[1])) f.push('speelduur ' + duur + ' s, buiten ' + SPEELDUUR[0] + '-' + SPEELDUUR[1]);
    return { fouten: f, bot: bot, zonder: zonder, lui: lui };
  }

  // De ENE vraag: mag dit level gespeeld worden? Een level van het rek moet daarnaast door een mens goedgekeurd zijn
  // (`bevestigd: true`) -- die vraag stelt de pagina zelf ook (`speelbaar`).
  function keur(l) {
    var f = vormFouten(l);
    if (f.length) return { goed: false, fouten: f };
    var p = proefspel(l);
    return { goed: p.fouten.length === 0, fouten: p.fouten, proef: { bot: p.bot, zonder: p.zonder, lui: p.lui } };
  }

  function speelbaar(l) {
    if (l && l.bron === 'rek' && l.bevestigd !== true) return false;
    return keur(l).goed;
  }

  return { BREEDTE: BREEDTE, HOOGTE: HOOGTE, MENG: MENG, SPEELDUUR: SPEELDUUR, toeval: toeval, maakPad: maakPad, maakGolven: maakGolven,
    bouwUitVoorstel: bouwUitVoorstel, tekstFout: tekstFout, vormFouten: vormFouten, proefspel: proefspel, keur: keur, speelbaar: speelbaar };
});
