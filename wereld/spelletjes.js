// Vrouwezand: drie spelletjes IN de wereld (678/304, 9 december, wens van de eigenaar): sudoku, een doolhof met munten,
// en "trek de juiste stok" -- trek je de verkeerde, dan zijn de munten weg.
//
// Deze kern REKENT alleen: geen scherm, geen klok, geen Math.random. Elk level komt uit zijn nummer (een vast zaad),
// zodat een level altijd hetzelfde is en een oplosser in de test kan bewijzen dat het te halen is.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.WereldSpelletjes = maak();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function rng(zaad) {   // mulberry32: klein, vast, overal gelijk
    var a = zaad >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0; var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function schud(a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function reeks(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
  function nr0(nr) { return Math.max(0, Math.floor(Number(nr) || 0)); }

  // =============================== SUDOKU ===============================
  // Klein beginnen (4 x 4), dan 6 x 6, pas vanaf level 16 de echte 9 x 9. Elk level heeft precies EEN oplossing.
  function sudokuMaat(nr) { nr = nr0(nr); return nr < 6 ? { n: 4, bh: 2, bw: 2 } : nr < 16 ? { n: 6, bh: 2, bw: 3 } : { n: 9, bh: 3, bw: 3 }; }
  function sudokuGaten(nr, n) {   // hoeveel vakjes leeg; groeit langzaam, en de oplosser bewaakt dat het uniek blijft
    nr = nr0(nr);
    if (n === 4) return Math.min(10, 6 + nr);
    if (n === 6) return Math.min(22, 12 + (nr - 6));
    return Math.min(52, 36 + Math.floor((nr - 16) / 2));
  }
  function sudokuTel(m, raster, max) {   // aantal oplossingen, tot max (backtracking)
    var n = m.n, r = raster.slice(), tel = 0;
    function mag(i, v) {
      var y = Math.floor(i / n), x = i % n, by = y - y % m.bh, bx = x - x % m.bw, k;
      for (k = 0; k < n; k++) if (r[y * n + k] === v || r[k * n + x] === v) return false;
      for (var dy = 0; dy < m.bh; dy++) for (var dx = 0; dx < m.bw; dx++) if (r[(by + dy) * n + bx + dx] === v) return false;
      return true;
    }
    (function los() {
      if (tel >= max) return;
      var i = r.indexOf(0); if (i < 0) { tel++; return; }
      for (var v = 1; v <= n; v++) if (mag(i, v)) { r[i] = v; los(); r[i] = 0; if (tel >= max) return; }
    })();
    return tel;
  }
  function sudoku(nr) {
    nr = nr0(nr);
    var m = sudokuMaat(nr), n = m.n, r = rng(1000003 + nr * 7919), i;
    // een geldige volle puzzel volgens het vaste patroon, daarna geschud (cijfers, rijen binnen een band, banden, kolommen, stapels)
    var cijfer = schud(reeks(n), r).map(function (v) { return v + 1; });
    var banden = schud(reeks(n / m.bh), r), rijen = [];
    banden.forEach(function (b) { schud(reeks(m.bh), r).forEach(function (k) { rijen.push(b * m.bh + k); }); });
    var stapels = schud(reeks(n / m.bw), r), kols = [];
    stapels.forEach(function (b) { schud(reeks(m.bw), r).forEach(function (k) { kols.push(b * m.bw + k); }); });
    var oplossing = [];
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var ry = rijen[y], kx = kols[x];
      oplossing.push(cijfer[(m.bw * (ry % m.bh) + Math.floor(ry / m.bh) + kx) % n]);
    }
    var puzzel = oplossing.slice(), doel = sudokuGaten(nr, n), weg = 0, volgorde = schud(reeks(n * n), r);
    for (i = 0; i < volgorde.length && weg < doel; i++) {
      var p = volgorde[i], oud = puzzel[p]; puzzel[p] = 0;
      if (sudokuTel(m, puzzel, 2) === 1) weg++; else puzzel[p] = oud;
    }
    return { soort: 'sudoku', nr: nr, n: n, bh: m.bh, bw: m.bw, puzzel: puzzel, oplossing: oplossing };
  }
  // welke ingevulde vakjes botsen met een ander vakje (rij, kolom of blok) -- de pagina kleurt ze, zonder tekst
  function sudokuBotsing(p, invul) {
    var n = p.n, uit = [];
    for (var i = 0; i < n * n; i++) {
      var v = invul[i]; if (!v) continue;
      var y = Math.floor(i / n), x = i % n, fout = false;
      for (var j = 0; j < n * n && !fout; j++) {
        if (j === i || invul[j] !== v) continue;
        var y2 = Math.floor(j / n), x2 = j % n;
        if (y2 === y || x2 === x || (Math.floor(y2 / p.bh) === Math.floor(y / p.bh) && Math.floor(x2 / p.bw) === Math.floor(x / p.bw))) fout = true;
      }
      if (fout) uit.push(i);
    }
    return uit;
  }
  function sudokuKlaar(p, invul) {
    if (!Array.isArray(invul) || invul.length !== p.n * p.n) return false;
    for (var i = 0; i < invul.length; i++) {
      if (!(invul[i] >= 1 && invul[i] <= p.n)) return false;
      if (p.puzzel[i] && invul[i] !== p.puzzel[i]) return false;   // een gegeven vakje verander je niet
    }
    return sudokuBotsing(p, invul).length === 0;
  }

  // =============================== DOOLHOF ===============================
  // Raap alle munten op, dan gaat de deur open. Muren als bits per vakje: 1 boven, 2 rechts, 4 onder, 8 links.
  var RICHTING = { boven: [0, -1, 1, 4], rechts: [1, 0, 2, 8], onder: [0, 1, 4, 1], links: [-1, 0, 8, 2] };
  function doolhofMaat(nr) { nr = nr0(nr); var b = Math.min(13, 5 + Math.floor(nr / 2)); return { b: b, h: Math.min(15, b + 2) }; }
  function doolhof(nr) {
    nr = nr0(nr);
    var m = doolhofMaat(nr), b = m.b, h = m.h, r = rng(2000029 + nr * 104729), muur = [], i;
    for (i = 0; i < b * h; i++) muur.push(15);
    var gezien = [], stapel = [0]; gezien[0] = true;
    var namen = ['boven', 'rechts', 'onder', 'links'];
    while (stapel.length) {   // diepte eerst, zonder recursie
      var c = stapel[stapel.length - 1], x = c % b, y = Math.floor(c / b), opties = [];
      namen.forEach(function (k) { var d = RICHTING[k], nx = x + d[0], ny = y + d[1]; if (nx >= 0 && ny >= 0 && nx < b && ny < h && !gezien[ny * b + nx]) opties.push(k); });
      if (!opties.length) { stapel.pop(); continue; }
      var k = opties[Math.floor(r() * opties.length)], d = RICHTING[k], n = (y + d[1]) * b + x + d[0];
      muur[c] &= ~d[2]; muur[n] &= ~d[3]; gezien[n] = true; stapel.push(n);
    }
    // munten op de doodlopende hoekjes (die moet je echt opzoeken), het verst van de start eerst
    var afst = afstanden({ b: b, h: h, muur: muur }, 0), uit = b * h - 1, eind = [];
    for (i = 1; i < b * h - 1; i++) { var open = 0; for (var bit = 1; bit <= 8; bit *= 2) if (!(muur[i] & bit)) open++; if (open === 1) eind.push(i); }
    eind.sort(function (p, q) { return afst[q] - afst[p] || p - q; });
    var aantal = Math.min(eind.length, 3 + Math.floor(nr / 3), 8);
    return { soort: 'doolhof', nr: nr, b: b, h: h, muur: muur, start: 0, uit: uit, munten: eind.slice(0, aantal).sort(function (p, q) { return p - q; }) };
  }
  function afstanden(d, van) {
    var a = [], rij = [van]; a[van] = 0;
    while (rij.length) {
      var c = rij.shift(), x = c % d.b, y = Math.floor(c / d.b);
      Object.keys(RICHTING).forEach(function (k) {
        var q = RICHTING[k]; if (d.muur[c] & q[2]) return;
        var n = (y + q[1]) * d.b + x + q[0]; if (a[n] === undefined) { a[n] = a[c] + 1; rij.push(n); }
      });
    }
    return a;
  }
  function doolhofBegin(d) { return { plek: d.start, geraapt: [], stappen: 0, klaar: false }; }
  // een stap; een muur = niets gebeurt (ook geen straf). Op een munt = opgeraapt. Op de deur met alle munten = klaar.
  function doolhofStap(d, st, richting) {
    var q = RICHTING[richting]; if (!q || st.klaar || (d.muur[st.plek] & q[2])) return st;
    var x = st.plek % d.b + q[0], y = Math.floor(st.plek / d.b) + q[1], n = y * d.b + x;
    var nieuw = { plek: n, geraapt: st.geraapt.slice(), stappen: st.stappen + 1, klaar: false };
    if (d.munten.indexOf(n) >= 0 && nieuw.geraapt.indexOf(n) < 0) nieuw.geraapt.push(n);
    if (n === d.uit && nieuw.geraapt.length === d.munten.length) nieuw.klaar = true;
    return nieuw;
  }
  function doolhofDeurOpen(d, st) { return st.geraapt.length === d.munten.length; }

  // =============================== TREK DE STOK ===============================
  // Munten liggen op stokken. Trek een stok en alles erboven valt. Munten in de zak = binnen; munten die het water raken
  // zijn weg. Trek je de verkeerde stok eerst, dan verlies je ze -- en dan haal je het level niet.
  //   #  muur    .  leeg    o  munt    ~  water (stroomt)    Z  zak    1-9  een stok (alle vakjes met hetzelfde cijfer)
  // Level 0 is de les (een stok). Daarna de puzzels om de beurt, elke ronde gespiegeld. Elk level wordt in de test door de
  // oplosser nagelopen: het is te halen, EN er is een volgorde die de munten kost.
  var STOK_LES = { naam: 'een stok', rijen: [
      '#######',
      '#ooooo#',
      '#11111#',
      '#.....#',
      '#.....#',
      '#ZZZZZ#',
      '#######'] };
  var STOK_LEVELS = [
    { naam: 'onder elkaar', rijen: [   // trek je eerst de munten, dan vallen ze in het water
      '#########',
      '#.ooooo.#',
      '#.11111.#',
      '#~~~~~~~#',
      '#2222222#',
      '#.......#',
      '#.......#',
      '..ZZZZZ..',
      '#########'] },
    { naam: 'de zijkamer', rijen: [   // het water stroomt opzij, over de munten heen als die nog op de plank liggen
      '###########',
      '#.....#~~~#',
      '#ooooo#~~~#',
      '#11111#222#',
      '#.........#',
      '#33333#####',
      '#.....#####',
      '#ZZZZZ#####',
      '###########'] },
    { naam: 'drie lagen', rijen: [   // twee lagen water: eerst die weg, van onder naar boven
      '#######',
      '#ooooo#',
      '#11111#',
      '#~~~~~#',
      '#22222#',
      '#~~~~~#',
      '#33333#',
      '#.....#',
      '#ZZZZZ#',
      '#######'] },
  ];
  function stokLevel(nr) {
    nr = nr0(nr);
    var basis = nr === 0 ? STOK_LES : STOK_LEVELS[(nr - 1) % STOK_LEVELS.length];
    var rijen = basis.rijen.map(function (r) { return r.split(''); });
    if (nr > 0 && Math.floor((nr - 1) / STOK_LEVELS.length) % 2 === 1) rijen = rijen.map(function (r) { return r.slice().reverse(); });   // elke tweede ronde gespiegeld
    var munten = 0; rijen.forEach(function (r) { r.forEach(function (c) { if (c === 'o') munten++; }); });
    var stokken = {}; rijen.forEach(function (r) { r.forEach(function (c) { if (c >= '1' && c <= '9') stokken[c] = true; }); });
    return { soort: 'stok', nr: nr, naam: basis.naam, rijen: rijen, munten: munten, doel: munten, stokken: Object.keys(stokken).sort() };
  }
  function stokStart(l) { var b = stokBegin(l); stokRust(b); return b; }   // het bord zoals het ligt voor de eerste stok
  function stokBegin(l) { return { raster: l.rijen.map(function (r) { return r.slice(); }), binnen: 0, weg: 0, getrokken: [], tik: 0 }; }
  function kopie(st) { return { raster: st.raster.map(function (r) { return r.slice(); }), binnen: st.binnen, weg: st.weg, getrokken: st.getrokken.slice(), tik: st.tik }; }
  function vak(g, x, y) { return y >= 0 && y < g.length && x >= 0 && x < g[y].length ? g[y][x] : null; }   // buiten het bord = de rand: niets komt er doorheen... behalve lucht
  // een tik van de zwaartekracht; geeft true als er iets bewoog. Van onder naar boven, om de beurt links- of rechtsom.
  function stokTik(st) {
    var g = st.raster, H = g.length, bewoog = false, links = st.tik % 2 === 0, x, y, i;
    var klaar = g.map(function (r) { return r.map(function () { return false; }); });
    function weg(cx, cy) { g[cy][cx] = '.'; }
    for (y = H - 1; y >= 0; y--) {
      var B = g[y].length;
      for (i = 0; i < B; i++) {
        x = links ? i : B - 1 - i;
        var c = g[y][x]; if (klaar[y][x]) continue;
        if (c === 'o') {
          var onder = vak(g, x, y + 1);
          if (onder === null) { weg(x, y); st.weg++; bewoog = true; continue; }   // van het bord gevallen
          if (onder === '.') { g[y + 1][x] = 'o'; weg(x, y); klaar[y + 1][x] = true; bewoog = true; continue; }
          if (onder === 'Z') { weg(x, y); st.binnen++; bewoog = true; continue; }
          if (onder === '~') { weg(x, y); st.weg++; bewoog = true; continue; }
          // schuin glijden van een stapel munten, als het zijvak en het vak daaronder vrij zijn
          var kanten = links ? [-1, 1] : [1, -1];
          for (var k = 0; k < 2; k++) {
            var dx = kanten[k], zij = vak(g, x + dx, y), schuin = vak(g, x + dx, y + 1);
            if (onder !== 'o' || zij !== '.') continue;
            if (schuin === '.') { g[y + 1][x + dx] = 'o'; weg(x, y); klaar[y + 1][x + dx] = true; bewoog = true; break; }
            if (schuin === 'Z') { weg(x, y); st.binnen++; bewoog = true; break; }
            if (schuin === '~' || schuin === null) { weg(x, y); st.weg++; bewoog = true; break; }
          }
        } else if (c === '~') {
          var o2 = vak(g, x, y + 1);
          if (o2 === null || o2 === 'Z') { weg(x, y); bewoog = true; continue; }   // water loopt weg (de zak lekt, de munten blijven)
          if (o2 === '.') { g[y + 1][x] = '~'; weg(x, y); klaar[y + 1][x] = true; bewoog = true; continue; }
          if (o2 === 'o') { g[y + 1][x] = '~'; weg(x, y); st.weg++; klaar[y + 1][x] = true; bewoog = true; continue; }   // water op een munt: weg
          // opzij, maar alleen naar een kant waar het verder kan zakken (anders klotst het eeuwig heen en weer)
          var zijde = waterZijde(g, x, y, links) || waterSpreid(g, x, y, links);
          if (zijde) { var nx = x + zijde, doel = g[y][nx];
            if (doel === 'o') st.weg++;
            g[y][nx] = '~'; weg(x, y); klaar[y][nx] = true; bewoog = true; }
        }
      }
    }
    // een munt die naast water ligt, verdrinkt
    for (y = 0; y < H; y++) for (x = 0; x < g[y].length; x++) if (g[y][x] === 'o') {
      if (vak(g, x - 1, y) === '~' || vak(g, x + 1, y) === '~' || vak(g, x, y - 1) === '~') { g[y][x] = '.'; st.weg++; bewoog = true; }
    }
    st.tik++;
    return bewoog;
  }
  function waterZijde(g, x, y, links) {
    var kanten = links ? [-1, 1] : [1, -1];
    for (var k = 0; k < 2; k++) {
      var dx = kanten[k];
      for (var nx = x + dx; ; nx += dx) {
        var v = vak(g, nx, y);
        if (v !== '.' && v !== 'o') break;
        var o = vak(g, nx, y + 1);
        if (o === null || o === '.' || o === 'Z' || o === 'o') return dx;
      }
    }
    return 0;
  }
  // water op water vloeit uit over een vlakke bodem, tot de hoogtes hoogstens een verschillen (dan stopt het vanzelf:
  // een plas wordt breed, en zo bereikt water ook munten die naast de plas op de bodem liggen)
  function waterSpreid(g, x, y, links) {
    var hoog = 0; for (var yy = y; yy >= 0 && g[yy][x] === '~'; yy--) hoog++;
    if (hoog < 2) return 0;
    var kanten = links ? [-1, 1] : [1, -1];
    for (var k = 0; k < 2; k++) {
      var dx = kanten[k], v = vak(g, x + dx, y), o = vak(g, x + dx, y + 1);
      if ((v === '.' || v === 'o') && o !== null && o !== '.') return dx;
    }
    return 0;
  }
  function stokRust(st, max) { var n = 0; max = max || 600; while (stokTik(st) && n < max) n++; return n; }
  // trek een stok: alle vakjes met dat cijfer worden leeg. Geeft de nieuwe stand terug (de oude blijft heel); de pagina
  // laat daarna stokTik zelf lopen voor de beweging, stokTrek(..., true) laat hem meteen tot rust komen (oplosser, test).
  function stokTrek(st, stok, meteenRust) {
    var n = kopie(st), raak = false;
    n.raster.forEach(function (r) { for (var x = 0; x < r.length; x++) if (r[x] === stok) { r[x] = '.'; raak = true; } });
    if (!raak) return st;
    n.getrokken.push(stok);
    if (meteenRust) stokRust(n);
    return n;
  }
  function stokOver(st) { var n = 0; st.raster.forEach(function (r) { r.forEach(function (c) { if (c === 'o') n++; }); }); return n; }
  // gewonnen: genoeg in de zak. Verloren: wat er nog ligt plus wat binnen is haalt het doel niet meer.
  function stokUitslag(l, st) {
    if (st.binnen >= l.doel) return 'gewonnen';
    if (st.binnen + stokOver(st) < l.doel) return 'verloren';
    var nog = l.stokken.filter(function (s) { return st.getrokken.indexOf(s) < 0; });
    return nog.length ? 'spelen' : 'verloren';
  }
  // de oplosser: alle volgordes (hoogstens vier stokken = 64 standen). Geeft de winnende volgordes en welke EERSTE stok
  // meteen verliest -- dat is de kern van dit spel en de test eist dat het er minstens een is.
  function stokOplos(l) {
    var winst = [], verlies = [];
    (function zoek(st, pad) {
      var u = stokUitslag(l, st);
      if (u === 'gewonnen') { winst.push(pad.join('')); return; }
      if (u === 'verloren') { verlies.push(pad.join('')); return; }
      l.stokken.forEach(function (s) { if (pad.indexOf(s) < 0) zoek(stokTrek(st, s, true), pad.concat([s])); });
    })(stokStart(l), []);
    var eersteFout = l.stokken.filter(function (s) { return !winst.some(function (w) { return w[0] === s; }); });
    return { winst: winst, verlies: verlies, eersteFout: eersteFout };
  }
  // een hint voor wie vastzit: de eerste stok van de kortste winnende volgorde (zelfde oplosser als de test)
  function stokHint(l, st) {
    var best = null;
    (function zoek(s, pad) {
      var u = stokUitslag(l, s);
      if (u === 'gewonnen') { if (pad.length && (!best || pad.length < best.length)) best = pad; return; }
      if (u === 'verloren') return;
      l.stokken.forEach(function (k) { if (s.getrokken.indexOf(k) < 0 && pad.indexOf(k) < 0) zoek(stokTrek(s, k, true), pad.concat([k])); });
    })(st, []);
    return best ? best[0] : null;
  }

  return {
    rng: rng,
    sudoku: sudoku, sudokuMaat: sudokuMaat, sudokuTel: sudokuTel, sudokuBotsing: sudokuBotsing, sudokuKlaar: sudokuKlaar,
    doolhof: doolhof, doolhofMaat: doolhofMaat, doolhofBegin: doolhofBegin, doolhofStap: doolhofStap, doolhofDeurOpen: doolhofDeurOpen, afstanden: afstanden, RICHTING: RICHTING,
    STOK_LES: STOK_LES, STOK_LEVELS: STOK_LEVELS, stokLevel: stokLevel, stokBegin: stokBegin, stokStart: stokStart, stokTik: stokTik, stokRust: stokRust, stokTrek: stokTrek, stokUitslag: stokUitslag, stokOplos: stokOplos, stokHint: stokHint, stokOver: stokOver,
  };
}));
