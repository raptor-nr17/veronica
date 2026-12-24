/* Luisterroute (proef): voorstellen voor een rondje. Dit bestand REKENT alleen: geen scherm, geen netwerk, geen opslag, geen
 * klok en geen toeval. Dezelfde vraag geeft altijd hetzelfde antwoord.
 *
 * Je geeft een begin, een tijd, de plekken met een verhaal in de buurt en je keuzes. Je krijgt twee of drie rondjes terug die
 * echt van elkaar verschillen. Hoe het werkt:
 *  1. Elk wegvak krijgt kosten per meter (de tabel KOSTEN hieronder). Een pad is goedkoper dan een drukke weg.
 *  2. We proberen acht richtingen (noord, noordoost, ...). Per richting leggen we drie punten op een cirkel die bij het begin
 *     begint en eindigt, en nemen de plekken mee die daar vlakbij liggen. Daarnaast twee rondjes die bij de plekken beginnen.
 *  3. De weg tussen de punten zoeken we voor het HELE rondje tegelijk: een wegvak dat een ander stuk van het rondje al
 *     gebruikt telt veel zwaarder, ook als dat stuk later komt. Dat doen we een paar keer achter elkaar.
 *  4. De cirkel wordt groter of kleiner tot het rondje in je tijd past. De plekken vullen de tijd dus niet eerst op.
 *  5. De plekken staan in de volgorde waarin je ze langs de lijn voor het eerst tegenkomt.
 *  6. De beste rondjes die genoeg van elkaar verschillen blijven over, elk met een eerlijke zin.
 *
 * Wat we zeggen komt alleen uit de gegevens van het net. Staat er niet in of een pad open, begaanbaar of mooi is, dan zeggen
 * we dat ook niet. Staat erin dat een stuk onverhard is, of dat niet bekend is of je er mag komen, dan zeggen we dat wel.
 */
(function (wortel) {
  'use strict';
  var node = typeof module === 'object' && module.exports;
  var K = node ? require('./kern.js') : wortel.LRKern;
  var M = node ? require('./maat.js') : wortel.LRMaat;

  var KOSTEN = M.LOOPKOSTEN;   // de kosten per meter staan in maat.js: van-naar en het rondje wegen hetzelfde
  var SOORT = { PAD: 1, SPOOR: 2, FIETSPAD: 3, STOEP: 4, STRAAT: 5, LANDWEG: 6, DOORGAAND: 7, TRAP: 8 };
  var BIT = { NATUUR: 1, WATER: 2, ROUTE: 4, ONBEKEND: 8, DORP: 16, DIJK: 32 };
  var FP = 16384;

  var RICHTINGEN = ['noord', 'noordoost', 'oost', 'zuidoost', 'zuid', 'zuidwest', 'west', 'noordwest'];
  var GOED_VOL = 0.75, MIN_VOL = 0.6;   // 678/626: vult het beste rondje zo veel, dan moeten de andere minstens zo veel vullen
  var TE_KORT_DEEL = 0.4;     // korter dan dit deel van je tijd: alleen als er niets beters is
  var DUBBEL_ZWAAR = 5;       // een wegvak dat het rondje al gebruikt telt zoveel keer zo lang
  var RONDES = 2;             // zo vaak lopen we alle stukken nog eens na
  var OMTREK_PER_STRAAL = 9;  // een rondje om drie punten op een cirkel is over de weg ongeveer negen keer de straal lang
  var PASSEN = 4;             // zo vaak stellen we de cirkel bij
  var PASSEN_VAAK = 6, LEEG = 1.5, LEEG_ZWAAR = 3;   // 678/614 en 619: op de fiets en lopend springt het rondje van het ene stuk pad naar het andere: vaker bijstellen, en je tijd vullen telt zwaarder
  var TIJD_VOL = 0.97;        // we mikken net onder je tijd
  var LANGER_MAX = 1.25;      // een langere keuze is hoogstens een kwart langer dan je vroeg
  var LANGER_WINST = 0.15;    // en alleen als hij zoveel minder dubbel is
  var BIJ_PUNT_DEEL = 0.45;   // een punt van de cirkel mag zo ver (keer de straal) opschuiven naar een beter kruispunt
  var BIJ_LIJN_DEEL = 0.3;    // een plek gaat mee als hij zo dicht (keer de straal) bij de cirkel ligt
  var BIJ_LIJN_MIN_M = 120;
  var BIJ_PLEK_M = 150;       // verder van een weg waar je mag komen: dan haal je de plek niet
  var BEGIN_VER_M = 900;      // 678/631: vind je hier geen rondje zonder drukke weg, dan mag het ook zo ver verderop beginnen (Mirns: het eerste pad ligt op 530 meter)
  var BIJ_BEGIN_M = 400;
  var TEGENKOMEN_M = 25;      // zo dicht langs een plek: dan ben je er
  var ANDERS_DEEL = 0.6;      // twee rondjes verschillen echt als ze hoogstens zoveel van hun meters delen
  var ANDERS_RUIM = 0.75;
  var ROND = 0.1, BIJNA_ROND = 0.25, HELEMAAL = 0.95;   // 678/637: vanaf HELEMAAL is het geen "deels" meer
  var MAX_PLEKKEN = 14;
  var SLECHTER_MAX = 1.2;     // zoveel punten slechter dan het beste: dan stellen we het niet voor
  var LANGER_VOL_MAX = 1.5;   // past er niets dat je tijd vult, dan mag de langere keuze de helft langer zijn
  var HEEN_TERUG_ONDER = 0.6; // vult het beste rondje minder dan dit deel van je tijd, dan stellen we ook heen en terug voor
  var KORT_DEEL = 0.8;        // onder dit deel van je tijd zeggen we dat het korter is dan je vroeg
  var VOLG_LICHT = 0.6;       // bij het gladstrijken telt de weg die het rondje daar al nam iets lichter
  var GLAD_MIN = 0.75;        // gladstrijken mag een stuk hoogstens een kwart korter maken
  var SNOEI_MIN = 4;          // een lusje van hoogstens zoveel minuten zonder plek erin halen we weg
  var NAAST_M = 30;           // zo dicht naast een ander stuk van het rondje: dat voelt als dezelfde weg
  var AUTO_KMU = 45, HOEK_MIN = 200;
  var HALF_DUBBEL = 0.5, VOLLER_MIN = 0.1, VOLLER_DRUK_M = 100;   // 678/619: een voorstel komt bovenaan als het zoveel meer van je tijd vult, met hoogstens zoveel meter meer drukke weg
  var HT_DELEN = [1, 0.85, 0.7, 0.5];         // heen en terug: eerst zo ver als kan, past het niet (de plekken onderweg kosten ook tijd) dan korter
  var STRENG_VUL = 0.4;       // 678/610: vult een rondje ZONDER drukke weg minstens zoveel van je tijd, dan stellen we alleen zulke rondjes voor
  var DRUK_ZEG_M = 300, DRUK_ZEG_DEEL = 0.1;   // vanaf zoveel drukke weg staat de waarschuwing bovenaan
  var BEGIN_ZEG_M = 50, BEKEND_M = 300, BORDJES = 4;
  var NAAST_LOS_M = 200;      // maar alleen als er langs de lijn minstens zoveel meter tussen zit

  var HIER_NIET = 'Hier in de buurt ken ik geen weg waar je mag komen.';
  // 678/627: een rondje langs punten die je zelf koos. Hoogstens zo ver van een weg (zonder drukke weg zoeken we dichterbij: ligt je punt aan een drukke weg, dan
  // hoort die weg erbij), en hoogstens zo ver van je begin.
  var VIA_VAN_WEG_M = 400, VIA_STRENG_M = 80, VIA_VER_KM = { wandelen: 10, fietsen: 35, auto: 100 }, VIA_RUIM = 1.25;
  function perMinuut(vervoer) { return (vervoer === 'auto' ? AUTO_KMU : M.VERVOER[vervoer].kmu) * 1000 / 60; }
  // Kies je kilometers in plaats van tijd, dan zoekt hij met de tijd die daarbij hoort (en tellen de verhalen niet mee in de lengte).
  function minutenVan(vervoer, meters) { return meters / perMinuut(vervoer); }
  function soortVan(vervoer) { return M.VERVOER[vervoer] ? M.VERVOER[vervoer].soort : null; }
  function isLoopnet(net) { return M.isLoopnet(net); }
  // De kosten van een wegvak, per meter. Op een net zonder de kolommen van het loopnet wegen we zoals de reis van A naar B.
  function factor(net, e, vervoer, keuzes) {
    if (!isLoopnet(net) || vervoer !== 'wandelen') return M.weegFactor(net, e, vervoer === 'auto' ? 'auto' : 'fietsen');
    return M.loopFactor(net, e, keuzes);
  }

  function verschuif(p, graden, meter) {
    var h = graden * Math.PI / 180;
    return { lat: p.lat + Math.cos(h) * meter / 111320, lon: p.lon + Math.sin(h) * meter / (111320 * Math.cos(p.lat * Math.PI / 180)) };
  }
  // Afstand van een plek tot een lijnstuk a-b, in meters.
  function totStuk(p, a, b) {
    var kl = Math.cos(p.lat * Math.PI / 180) * 111320, kb = 111320;
    var ax = (a.lon - p.lon) * kl, ay = (a.lat - p.lat) * kb, bx = (b.lon - p.lon) * kl, by = (b.lat - p.lat) * kb, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    var t = l2 > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0, x = ax + t * dx, y = ay + t * dy;
    return { d: Math.sqrt(x * x + y * y), t: t };
  }
  function totVeelhoek(p, punten) {
    var d = Infinity;
    for (var i = 0; i < punten.length; i++) d = Math.min(d, totStuk(p, punten[i], punten[(i + 1) % punten.length]).d);
    return d;
  }
  // Waar je een plek langs de lijn voor het EERST tegenkomt (binnen TEGENKOMEN_M). Kom je er nergens zo dicht langs, dan
  // het punt van de lijn dat er het dichtst bij ligt.
  function eersteKeer(lijn, cum, plek) {
    var kl = Math.cos(plek.lat * Math.PI / 180) * 111320, kb = 111320, bi = -1, bd = Infinity, bt = 0, n = lijn.length - 1;
    var bx = (lijn[0].lon - plek.lon) * kl, by = (lijn[0].lat - plek.lat) * kb;
    for (var i = 0; i < n; i++) {
      var ax = bx, ay = by; bx = (lijn[i + 1].lon - plek.lon) * kl; by = (lijn[i + 1].lat - plek.lat) * kb;
      var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0, x = ax + t * dx, y = ay + t * dy, d = Math.sqrt(x * x + y * y);
      if (d <= TEGENKOMEN_M) {
        // het eerste punt van dit lijnstuk dat binnen de grens ligt (niet pas het dichtste)
        return { meter: cum[i] + Math.max(0, t * (cum[i + 1] - cum[i]) - Math.sqrt(Math.max(0, TEGENKOMEN_M * TEGENKOMEN_M - d * d))), afstand: d, langs: true };
      }
      if (d < bd) { bd = d; bt = t; bi = i; }
    }
    return bi >= 0 ? { meter: cum[bi] + bt * (cum[bi + 1] - cum[bi]), afstand: bd, langs: false } : { meter: 0, afstand: K.afstandM(plek, lijn[0]), langs: false };
  }

  var NAASTHOK = null;   // de hokjes van naastElkaar: een rij die we steeds opnieuw gebruiken
  // het vak om een lijn, met `m` meter eromheen
  function omtrek(lijn, m) {
    var z = Infinity, n = -Infinity, w = Infinity, o = -Infinity, i, p;
    for (i = 0; i < lijn.length; i++) { p = lijn[i]; if (p.lat < z) z = p.lat; if (p.lat > n) n = p.lat; if (p.lon < w) w = p.lon; if (p.lon > o) o = p.lon; }
    var dy = m / 111320, dx = dy / Math.cos(n * Math.PI / 180);
    return { z: z - dy, n: n + dy, w: w - dx, o: o + dx };
  }

  /**
   * De zoeker voor EEN net en EEN vervoer. T = de planner (alleen zijn graaf en de lijn van een wegvak worden gebruikt).
   * `begin(invoer)` geeft een teller terug: elke `stap()` rekent een richting, `klaar` zegt of alles gehad is, `uit()` geeft
   * het antwoord. Zo kan een scherm tussen twee stappen door ademhalen. `voorstellen(invoer)` doet alles in een keer.
   */
  function zoeker(T, net0, vervoer) {
    var soort = soortVan(vervoer);
    if (!T || !net0 || !soort) return null;
    // 678/611: de auto. De tijd komt uit de soort weg (dezelfde snelheden als bij "Van ... naar ..."); de eerste cirkel gaat uit van 45 km per uur. Nooit over de snelweg.
    var auto = vervoer === 'auto';
    if (auto) net0 = zonderSnelweg(net0);
    var mPerMin = perMinuut(vervoer), snoeiM = mPerMin * SNOEI_MIN;

    function begin(invoer) {
      invoer = invoer || {};
      var opKm = invoer.meters > 0, via = [], viaKaal = null, keuzes = invoer.keuzes || {}, themas = invoer.themas || keuzes.themas || [], klaarUit = null;
      if (!(invoer.minuten > 0)) return vast(weiger('Kies eerst hoeveel tijd je hebt.'));
      if (!invoer.start) return vast(weiger('Kies eerst waar je begint.'));
      // 1. Het begin en de plekken hangen we aan het net: het wegvak ernaast wordt daar geknipt, in een kopie.
      var net = net0, graf0 = M.grafVan(T, net0, soort), geknipt = [], mag = new Uint8Array(net0.randen.a.length + (invoer.plekken || []).length + (invoer.keer || []).length + 1), j;
      for (j = 0; j < graf0.rand.length; j++) mag[graf0.rand[j]] = 1;
      if ((invoer.plekken || []).length > 10) M.inHokken(net0);   // 678/632
      function hang(p, grens) {
        var h = M.hangAan(net, mag, p, net !== net0, grens);   // 678/631: na de eerste knip is `net` onze eigen kopie; de volgende knip gaat daarin
        if (!h || h.meter > grens) return -1;
        if (h.geknipt) { net = h.net; mag[h.erbij] = 1; geknipt.push(h.wegvak, h.erbij); }
        return h.knoop;
      }
      // 678/611: niet beginnen in een doodlopend hoekje. Een stukje eenrichtingsweg waar je alleen in of alleen uit kunt (Heerenveen, met de auto) geeft geen
      // rondje: dan nemen we de eerstvolgende weg waar je wel heen EN weer terug kunt.
      var beginVer = invoer.beginVer || BIJ_BEGIN_M;
      hoekjes(graf0, invoer.start, mag, beginVer);
      var startK = hang(invoer.start, beginVer);
      if (startK < 0) return vast(weiger(HIER_NIET));
      var bereik = invoer.minuten * mPerMin / 2, plekken = [], viaMis = '';
      (invoer.via || []).slice(0, M.VIA_MAX).forEach(function (p, i) {
        if (viaMis) return;
        if (K.afstandM(invoer.start, p) > VIA_VER_KM[vervoer] * 1000) { viaMis = 'Punt ' + (i + 1) + ' ligt te ver weg voor dit rondje.'; return; }
        var k = hang(p, invoer.streng ? VIA_STRENG_M : VIA_VAN_WEG_M);
        if (k < 0) viaMis = 'Punt ' + (i + 1) + ' ligt te ver van een weg die ik ken.';
        else via.push({ p: Object.assign({ id: 'via-' + (i + 1), verhalen: [] }, p), knoop: k, verhaal: false, past: false, moet: true, blijf: 0, nr: i + 1 });
      });
      if (viaMis) return vast(weiger(viaMis));
      (invoer.plekken || []).forEach(function (p) {
        if (p.geenDoel || K.afstandM(invoer.start, p) > bereik) return;   // 678/617b: nooit het doel van een rondje
        var k = hang(p, BIJ_PLEK_M);
        if (k >= 0) plekken.push({ p: p, knoop: k, verhaal: !!M.verhaalVan(p), past: !!(themas.length && M.past(p, themas)),
          blijf: M.reken({ start: p, vervoer: vervoer, afstand: function () { return 0; } }, [p]).minuten });
      });
      (invoer.keer || []).forEach(function (p) { hang(p, BIJ_PLEK_M); });
      var graf = net === net0 ? graf0 : M.graafMet(T, graf0, net, geknipt), r = net.randen, n = graf.n, nArc = graf.rand.length, nRand = r.a.length;
      var loopnet = isLoopnet(net) && vervoer === 'wandelen', laag = !loopnet && vervoer === 'fietsen' && !!r.lf;   // met de laag telt de drukke weg ook voor de fiets mee in de keuze
      var basis = new Float64Array(nArc), fac = new Float64Array(nRand);
      for (var e = 0; e < nRand; e++) fac[e] = factor(net, e, vervoer, keuzes);
      for (j = 0; j < nArc; j++) basis[j] = r.m[graf.rand[j]] * fac[graf.rand[j]];
      var brug = bruggen(graf), opRing = new Uint8Array(n), goed = new Float64Array(n).fill(Infinity);
      for (j = 0; j < nArc; j++) {
        var van = graf.terug[j] ? r.b[graf.rand[j]] : r.a[graf.rand[j]];
        if (!brug[graf.rand[j]]) opRing[van] = 1;
        if (fac[graf.rand[j]] < goed[van]) goed[van] = fac[graf.rand[j]];
      }
      // van welk punt je de plekken bereikt: een plek waar geen weg heen gaat doet niet mee
      var kan = bereikbaar(graf, startK);
      plekken = plekken.filter(function (x) { return kan[x.knoop]; });
      var dicht = via.filter(function (x) { return !kan[x.knoop]; })[0];
      if (dicht) return vast(weiger('Bij punt ' + dicht.nr + ' kan ik niet komen.'));
      var kies = plekken; plekken = plekken.concat(via);   // `kies` = waar de zoeker zelf uit mag kiezen; jouw punten horen er altijd bij
      function metVia(punten) { via.forEach(function (x) { if (x.knoop !== startK) { punten = punten.filter(function (y) { return y.knoop !== x.knoop; }); punten.push({ knoop: x.knoop, plek: x }); } }); return punten; }

      // ---- de kortste weg met de kosten van nu. `tel[e]` > 0 = een ander stuk van het rondje gebruikt dit wegvak al.
      // 678/631: we zoeken eerst in de richting van het doel. `recht` is wat het van hier naar het doel minstens nog kost (hemelsbreed, over de lichtste weg die er is):
      // de weg die eruit komt is dezelfde, maar we kijken niet meer in de hele stad rond.
      var dist = new Float64Array(n), merk = new Int32Array(n), vorig = new Int32Array(n), klaarK = new Int32Array(n), ronde = 0, hk = new Float64Array(1024), hn = new Int32Array(1024), hl = 0;
      var kx = new Float64Array(n), ky = new Float64Array(n), lichtst = Infinity, BAK = 300, bakH = new Float64Array(BAK), bakB = new Float64Array(BAK), clN = Math.cos(invoer.start.lat * Math.PI / 180);
      for (j = 0; j < n; j++) { kx[j] = net.knopen.x[j] * 1.1132 * clN; ky[j] = net.knopen.y[j] * 1.1132; }
      for (j = 0; j < nArc; j++) {   // per meter hemelsbreed: zo is ook een afgeronde lengte nooit te duur geschat
        var ea = r.a[graf.rand[j]], eb = r.b[graf.rand[j]], hb = Math.sqrt((kx[ea] - kx[eb]) * (kx[ea] - kx[eb]) + (ky[ea] - ky[eb]) * (ky[ea] - ky[eb]));
        if (hb > 0) { var vakje = Math.min(BAK - 1, Math.floor(basis[j] / hb * 100)); bakH[vakje] += hb; bakB[vakje] += basis[j]; }
      }
      // 678/632: een paar heel korte wegvakken lijken door afronden veel te goedkoop (2 meter op de kaart 3,4). Rekenden we daarmee, dan is de schatting overal te laag en
      // kijken we te ver rond. Daarom mag de schatting per meter hoger, en gaat er een vast bedrag af: alles wat AL die korte stukjes samen te duur geschat kunnen zijn.
      // Over een weg kom je elk stukje hoogstens een keer tegen, dus de schatting is nog steeds nooit te hoog en de weg die eruit komt nog steeds de kortste.
      var somH = 0, somB = 0, winst = -Infinity, af = 0, reik = invoer.minuten * mPerMin / 4;
      for (j = 0; j < BAK; j++) {   // schatting j/100 per meter: te duur voor alles uit de bakken eronder
        var minder = j / 100 * somH - somB; if (somH + bakH[j] > 0 && j / 100 * reik - minder > winst) { winst = j / 100 * reik - minder; lichtst = j / 100; af = Math.max(0, minder); }
        somH += bakH[j]; somB += bakB[j];
      }
      if (!(lichtst < Infinity)) lichtst = 0;
      function pad(a, b, tel, licht) {
        if (a === b) return [];
        var per = lichtst * (licht ? Math.min(1, VOLG_LICHT) : 1) * 0.999999, bx = kx[b], by = ky[b], eraf = af * (licht ? Math.min(1, VOLG_LICHT) : 1);
        function recht(k) { var x = kx[k] - bx, y = ky[k] - by, w = Math.sqrt(x * x + y * y) * per - eraf; return w > 0 ? w : 0; }
        ronde++; hl = 0;
        dist[a] = 0; merk[a] = ronde; vorig[a] = -1; duw(recht(a), a);
        while (hl) {
          var u = hn[0], top = hk[0]; pak();
          if (u === b) break;
          var d = dist[u];
          if (top > d + recht(u)) continue;   // intussen een kortere weg hierheen gevonden
          for (var q = graf.begin[u]; q < graf.begin[u + 1]; q++) {
            var v = graf.naar[q], e = graf.rand[q], nd = d + basis[q] * (tel && tel[e] ? DUBBEL_ZWAAR : licht && licht[e] ? VOLG_LICHT : 1);
            if (merk[v] !== ronde || nd < dist[v]) { merk[v] = ronde; dist[v] = nd; vorig[v] = q; duw(nd + recht(v), v); }
          }
        }
        if (merk[b] !== ronde) return null;
        var uit = [], x = b;
        while (x !== a) { var qq = vorig[x]; uit.push(qq); x = graf.terug[qq] ? r.b[graf.rand[qq]] : r.a[graf.rand[qq]]; }
        return uit.reverse();
      }
      var meter = null;
      // Alle kruispunten binnen `maxM` over de weg: [{ k, m (meters), d (kosten) }]. Dezelfde kosten als pad().
      function vanaf(a, maxM, over) {   // over(q, m): over dit wegvak kom je verder dan maxM; m = hoe ver je was toen je eraan begon
        ronde++; hl = 0;
        var uit = [];
        if (!meter) meter = new Float64Array(n);
        dist[a] = 0; merk[a] = ronde; meter[a] = 0; duw(0, a);
        while (hl) {
          var d = hk[0], u = hn[0]; pak();
          if (klaarK[u] === ronde) continue;
          klaarK[u] = ronde; if (u !== a && meter[u] <= maxM) uit.push({ k: u, m: meter[u], d: d });
          for (var q = graf.begin[u]; q < graf.begin[u + 1]; q++) {
            var v = graf.naar[q], nd = d + basis[q], m = meter[u] + r.m[graf.rand[q]];
            if (over && klaarK[v] !== ronde && m > maxM && meter[u] < maxM) over(q, meter[u], d);
            if (klaarK[v] === ronde || m > maxM * 2 || (merk[v] === ronde && nd >= dist[v])) continue;
            merk[v] = ronde; dist[v] = nd; meter[v] = m; duw(nd, v);
          }
        }
        return uit;
      }
      function duw(d, x) {
        if (hl === hk.length) { var g1 = new Float64Array(hl * 2), g2 = new Int32Array(hl * 2); g1.set(hk); g2.set(hn); hk = g1; hn = g2; }
        var i = hl++;
        while (i > 0) { var o = (i - 1) >> 1; if (hk[o] <= d) break; hk[i] = hk[o]; hn[i] = hn[o]; i = o; }
        hk[i] = d; hn[i] = x;
      }
      function pak() {
        hl--; if (!hl) return;
        var d = hk[hl], x = hn[hl], i = 0;
        for (;;) { var a = 2 * i + 1; if (a >= hl) break; if (a + 1 < hl && hk[a + 1] < hk[a]) a++; if (hk[a] >= d) break; hk[i] = hk[a]; hn[i] = hn[a]; i = a; }
        hk[i] = d; hn[i] = x;
      }
      var stroken = null, STROOK = 400;   // honderdduizendsten van een graad
      // Het beste kruispunt bij een punt van de cirkel: dichtbij, op een rondlopende weg (niet doodlopend), liefst aan een pad.
      function kruispunt(doel, straal, ookDood) {   // ookDood: heen en terug mag ook over een pad dat ergens ophoudt
        var k = net.knopen, cl = Math.cos(doel.lat * Math.PI / 180), x0 = doel.lon * 1e5, y0 = doel.lat * 1e5, grens = straal / 1.1132, beste = -1, bw = Infinity, z;
        if (!stroken) {   // 678/632: de kruispunten in stroken van zuid naar noord, zodat we alleen kijken waar het kan zijn
          stroken = {};
          for (z = 0; z < n; z++) if (kan[z]) { var st = Math.floor(k.y[z] / STROOK); (stroken[st] = stroken[st] || []).push(z); }
        }
        for (z = Math.floor((y0 - grens) / STROOK); z <= Math.floor((y0 + grens) / STROOK); z++) {
          var rij = stroken[z] || [];
          for (var q = 0; q < rij.length; q++) {
            var i = rij[q];
            if (!opRing[i] && !ookDood) continue;
            var dx = (k.x[i] - x0) * cl, dy = k.y[i] - y0;
            if (dx > grens || dx < -grens || dy > grens || dy < -grens) continue;
            var d = Math.sqrt(dx * dx + dy * dy);
            if (d > grens) continue;
            var w = d / grens + goed[i];
            if (w < bw || (w === bw && i < beste)) { bw = w; beste = i; }   // even goed: het laagste nummer
          }
        }
        return beste;
      }
      function plekVan(k) { return { lat: net.knopen.y[k] / 1e5, lon: net.knopen.x[k] / 1e5 }; }
      // de boog over hetzelfde wegvak de andere kant op (-1 = eenrichting)
      var tegen = new Int32Array(nArc).fill(-1), eerste = new Int32Array(nRand).fill(-1);
      for (j = 0; j < nArc; j++) { var sl = graf.rand[j]; if (eerste[sl] < 0) eerste[sl] = j; else { tegen[j] = eerste[sl]; tegen[eerste[sl]] = j; } }
      var lijnen = {};
      function lijnVan(q) {
        var s = graf.rand[q] + (graf.terug[q] ? 't' : 'h');
        return lijnen[s] || (lijnen[s] = T.lijnVan(net, graf.rand[q], graf.terug[q] ? 't' : 'h').map(function (c) { return { lat: c[1], lon: c[0] }; }));
      }

      var TEL = new Uint16Array(nRand), VOLG = new Uint8Array(nRand), HUIS = {};
      function vanHuis(k) { return (HUIS[k] || (HUIS[k] = [pad(startK, k, null)]))[0]; }   // de weg van het begin naar een punt, zonder iets dat er al ligt: vaak dezelfde
      // ---- een rondje langs een rij punten. punten = [{ knoop, plek (of null voor een punt van de cirkel) }], zonder het begin.
      function leg(punten) {
        var rij = [{ knoop: startK, plek: null }].concat(punten, [{ knoop: startK, plek: null }]), stukken = [], tel = TEL, i, q;
        tel.fill(0);
        function zet(s, d) { for (var z = 0; z < s.length; z++) tel[graf.rand[s[z]]] += d; }
        // 678/632: bij elk stuk onthouden we welke andere stukken er lagen toen we het zochten. Liggen die er nog, en gebruikt geen nieuw stuk een weg van dit stuk, dan is
        // er nergens een weg goedkoper geworden en dit stuk niet duurder: opnieuw zoeken geeft dan hetzelfde, dus dat slaan we over.
        var erbij = [];
        function anderen(i2) { return stukken.filter(function (_, z2) { return z2 !== i2; }); }
        function nogGoed(i2) {
          if (!erbij[i2].every(function (x) { return stukken.indexOf(x) >= 0; })) return false;
          var eigen = stukken[i2], nieuw = anderen(i2).filter(function (x) { return erbij[i2].indexOf(x) < 0; });
          if (!nieuw.length) return true;
          for (var z = 0; z < eigen.length; z++) VOLG[graf.rand[eigen[z]]] = 1;
          var raakt = nieuw.some(function (x) { return x.some(function (q2) { return VOLG[graf.rand[q2]]; }); });
          for (z = 0; z < eigen.length; z++) VOLG[graf.rand[eigen[z]]] = 0;
          return !raakt;
        }
        for (i = 0; i < rij.length - 1; i++) {
          var s = i ? pad(rij[i].knoop, rij[i + 1].knoop, tel) : vanHuis(rij[1].knoop);
          if (!s) return null;
          erbij.push(stukken.slice()); stukken.push(s); zet(s, 1);
        }
        for (var ro = 0; ro < RONDES; ro++) {
          for (i = 0; i < stukken.length; i++) {
            if (nogGoed(i)) continue;
            zet(stukken[i], -1); erbij[i] = anderen(i);
            stukken[i] = pad(rij[i].knoop, rij[i + 1].knoop, tel) || stukken[i];
            zet(stukken[i], 1);
          }
        }
        // Een punt van de cirkel is een hulp, geen doel. Kan het stuk ervoor en erna als EEN stuk korter, zonder dat het rondje
        // inzakt, dan vervalt het punt (anders loop je een blokje om, alleen om het punt aan te tikken).
        function lang(s2) { var m2 = 0; for (var z = 0; z < s2.length; z++) m2 += r.m[graf.rand[s2[z]]]; return m2; }
        var licht = VOLG;   // hier nog helemaal leeg, en straks weer
        for (i = 1; i < rij.length - 1; i++) {
          if (rij[i].plek || !stukken[i - 1].length || !stukken[i].length) continue;
          var s1 = stukken[i - 1], s2 = stukken[i];
          zet(s1, -1); zet(s2, -1);
          for (q = 0; q < s1.length; q++) licht[graf.rand[s1[q]]] = 1;
          for (q = 0; q < s2.length; q++) licht[graf.rand[s2[q]]] = 1;
          var samen = pad(rij[i - 1].knoop, rij[i + 1].knoop, tel, licht), oud = lang(s1) + lang(s2);
          for (q = 0; q < s1.length; q++) licht[graf.rand[s1[q]]] = 0;
          for (q = 0; q < s2.length; q++) licht[graf.rand[s2[q]]] = 0;
          if (samen && lang(samen) < oud - 1 && lang(samen) >= oud * GLAD_MIN) { stukken.splice(i - 1, 2, samen); rij.splice(i, 1); zet(samen, 1); i--; }
          else { zet(s1, 1); zet(s2, 1); }
        }
        // Bij een punt van de cirkel hoef je niet te ZIJN: een stukje heen en meteen terug valt weg, en de twee stukken worden een.
        var benen = [], bij = [];
        for (i = 0; i < stukken.length; i++) {
          var deel = stukken[i].slice();
          if (benen.length && !rij[i].plek) {
            var voor = benen[benen.length - 1];
            while (voor.length && deel.length && graf.rand[voor[voor.length - 1]] === graf.rand[deel[0]]) { voor.pop(); deel.shift(); }
            benen[benen.length - 1] = voor.concat(deel);
          } else { benen.push(deel); bij.push(rij[i].plek); }
        }
        for (i = 0; i < benen.length; i++) benen[i] = snoei(benen[i]);
        var uit = lijnenVan(benen);
        uit.rij = rij;
        return uit;
      }
      // de lijn, en waar elk stuk langs de lijn begint en eindigt
      function lijnenVan(benen) {
        var lijn = [plekVan(startK)], grens = [0], i, q;
        for (i = 0; i < benen.length; i++) {
          for (q = 0; q < benen[i].length; q++) {
            var l = lijnVan(benen[i][q]);
            for (var z = 0; z < l.length; z++) if (K.afstandM(lijn[lijn.length - 1], l[z]) > 1) lijn.push(l[z]);
          }
          grens.push(lijn.length - 1);
        }
        if (lijn.length === 1) lijn.push({ lat: lijn[0].lat, lon: lijn[0].lon });
        return { benen: benen, lijn: lijn, cum: K.cumulatief(lijn), grens: grens };
      }
      // Een klein lusje binnen een stuk (je komt na een paar minuten weer op hetzelfde kruispunt, zonder plek ertussen) valt weg.
      function snoei(deel) {
        for (var weer = true; weer;) {
          weer = false;
          var waar = {}, lang = [0], i2;
          for (i2 = 0; i2 < deel.length; i2++) lang.push(lang[i2] + r.m[graf.rand[deel[i2]]]);
          for (i2 = 0; i2 <= deel.length && !weer; i2++) {
            var kn = i2 < deel.length ? (graf.terug[deel[i2]] ? r.b[graf.rand[deel[i2]]] : r.a[graf.rand[deel[i2]]]) : graf.naar[deel[i2 - 1]];
            if (waar[kn] != null && lang[i2] - lang[waar[kn]] <= snoeiM) { deel = deel.slice(0, waar[kn]).concat(deel.slice(i2)); weer = true; }
            else if (waar[kn] == null) waar[kn] = i2;
          }
        }
        return deel;
      }
      // Hoeveel meter van de lijn vlak naast een ANDER stuk van de lijn ligt (de weg heen, het pad ernaast terug). Dat is geen
      // dubbele weg, maar voor wie loopt voelt het wel zo. Punten om de vijftien meter, in hokjes.
      function naastElkaar(lijn, cum) {   // 678/631: hokjes met een getal als sleutel, dat scheelt het meeste rekenwerk van een lang rondje
        var tot = cum[cum.length - 1], stap = 15, n2 = Math.floor(tot / stap) + 1, px = new Float64Array(n2), py = new Float64Array(n2), hx = new Int32Array(n2), hy = new Int32Array(n2);
        var i2 = 1, m2, z, cl = Math.cos(lijn[0].lat * Math.PI / 180), x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (z = 0, m2 = 0; z < n2; z++, m2 += stap) {
          while (i2 < cum.length - 1 && cum[i2] < m2) i2++;
          var a1 = lijn[i2 - 1], b1 = lijn[i2], t = cum[i2] > cum[i2 - 1] ? (m2 - cum[i2 - 1]) / (cum[i2] - cum[i2 - 1]) : 0;
          px[z] = (a1.lon + (b1.lon - a1.lon) * t) * 111320 * cl; py[z] = (a1.lat + (b1.lat - a1.lat) * t) * 111320;
          hx[z] = Math.floor(px[z] / NAAST_M); hy[z] = Math.floor(py[z] / NAAST_M);
          if (hx[z] < x0) x0 = hx[z]; if (hx[z] > x1) x1 = hx[z]; if (hy[z] < y0) y0 = hy[z]; if (hy[z] > y1) y1 = hy[z];
        }
        // het vak om de lijn, met een rand van een hokje, als een rij getallen: per hokje het laatste punt, en per punt het vorige in dat hokje (-1 = geen)
        var br = x1 - x0 + 3, vak = br * (y1 - y0 + 3), hok = NAASTHOK && NAASTHOK.length >= vak ? NAASTHOK : (NAASTHOK = new Int32Array(vak).fill(-1)), volgend = new Int32Array(n2);
        for (z = 0; z < n2; z++) { hx[z] = hx[z] - x0 + 1 + (hy[z] - y0 + 1) * br; volgend[z] = hok[hx[z]]; hok[hx[z]] = z; }
        var naast = 0;
        function ernaast(q) {
          for (var ry = -br; ry <= br; ry += br) for (var ax = -1; ax <= 1; ax++) {
            var c = hok[hx[q] + ry + ax];
            for (; c >= 0; c = volgend[c]) {
              var d = Math.abs(c - q) * stap; if (d < NAAST_LOS_M || tot - d < NAAST_LOS_M) continue;
              var dx = px[c] - px[q], dy = py[c] - py[q]; if (dx * dx + dy * dy <= NAAST_M * NAAST_M) return true;
            }
          }
          return false;
        }
        for (z = 0; z < n2; z++) if (ernaast(z)) naast += stap;
        for (z = 0; z < n2; z++) hok[hx[z]] = -1;   // weer leeg voor de volgende
        return Math.min(tot, naast);
      }
      // Meten: meters, dubbel, de aandelen, en de plekken in de volgorde waarin je ze tegenkomt.
      function meet(g, vaste) {
        var tel = {}, meters = 0, reisMin = 0, dubbel = 0, dubbelBrug = 0, i, q, a = { pad: 0, rustig: 0, onverhard: 0, onbekend: 0, druk: 0, route: 0, natuur: 0, water: 0, ondergrondOnbekend: 0 }, gewogen = 0;
        for (i = 0; i < g.benen.length; i++) for (q = 0; q < g.benen[i].length; q++) { var e = graf.rand[g.benen[i][q]]; tel[e] = (tel[e] || 0) + 1; }
        Object.keys(tel).forEach(function (e) {
          var m = r.m[e] * tel[e];
          meters += m; gewogen += m * fac[e];
          reisMin += auto ? m / 1000 / M.T_AUTO[Math.max(0, Math.min(7, r.c[e]))] * 60 : m / mPerMin;
          if (tel[e] > 1) { dubbel += m; if (brug[e]) dubbelBrug += m; }
          if (loopnet) {
            var s = r.s[e], p = r.p[e], pad = s === SOORT.PAD || s === SOORT.SPOOR || s === SOORT.TRAP;
            if (pad) a.pad += m; else if (r.dr[e] <= 1) a.rustig += m;
            if (r.dr[e] === 3) a.druk += m;
            if (r.o[e] === 2) a.onverhard += m;
            if (r.o[e] === 0 && pad) a.ondergrondOnbekend += m;
            if (p & BIT.ONBEKEND) a.onbekend += m;
            if (p & BIT.ROUTE) a.route += m;
            if (p & BIT.NATUUR) a.natuur += m;
            if (p & (BIT.WATER | BIT.DIJK)) a.water += m;
          } else {
            if (r.f[e] & FP) a.pad += m;
            if (laag) { if (M.langsDruk(net, e)) a.druk += m; if (r.lf[e] & M.LAAG.NET) a.route += m; if (r.lf[e] & M.LAAG.NATUUR) a.natuur += m; }
          }
        });
        var naastM = naastElkaar(g.lijn, g.cum);
        var meterVan = {};
        Object.keys(a).forEach(function (k2) { meterVan[k2] = Math.round(a[k2]); a[k2] = meters > 0 ? Math.round(a[k2] / meters * 1000) / 1000 : 0; });
        if (!loopnet) { a.rustig = a.onverhard = a.onbekend = a.water = a.ondergrondOnbekend = null; if (!laag) a.druk = a.route = a.natuur = null; }
        // de plekken: wie op het rondje zit, en wie je onderweg toch tegenkomt
        var sm = [], blijf = 0;
        var rand = omtrek(g.lijn, Math.max(TEGENKOMEN_M, K.NAAST_MAX_M) + 50);   // 678/631: een plek ver van het hele rondje hoeven we niet na te meten
        plekken.forEach(function (x) {
          if (!x.moet && (x.p.lat < rand.z || x.p.lat > rand.n || x.p.lon < rand.w || x.p.lon > rand.o)) return;
          var o = eersteKeer(g.lijn, g.cum, x.p), vast2 = vaste.indexOf(x) >= 0;
          if (!o.langs && !x.moet && !(vast2 && o.afstand <= K.NAAST_MAX_M)) return;
          sm.push({ id: x.p.id, meter: Math.round(o.meter * 10) / 10, naastLijn: Math.round(o.afstand * 10) / 10, x: x });
        });
        sm.sort(function (p1, p2) { return p1.meter - p2.meter; });
        sm.forEach(function (s2) { blijf += s2.x.blijf; });
        return { meters: meters, dubbelM: dubbel, dubbelBrugM: dubbelBrug, dubbelDeel: meters > 0 ? dubbel / meters : 0, naastM: Math.max(0, naastM - dubbel), naastDeel: meters > 0 ? Math.max(dubbel, naastM) / meters : 0, aandelen: a, meterVan: meterVan, sm: sm, blijf: opKm ? 0 : blijf,
          minuten: opKm ? meters / mPerMin : reisMin + blijf, echt: reisMin + blijf, reisMin: opKm ? meters / mPerMin : reisMin, onderweg: reisMin, gewogen: meters > 0 ? gewogen / meters : 1, tel: tel };
      }
      // Een rondje maken en zo nodig de punten in de volgorde zetten waarin de lijn ze tegenkomt (dat scheelt omlopen).
      function maakRondje(punten) {
        var g = leg(punten), vaste, m, keer;
        if (!g) return null;
        for (keer = 0; keer < 2; keer++) {
          vaste = punten.filter(function (x) { return x.plek; }).map(function (x) { return x.plek; });
          m = meet(g, vaste);
          // de meter van elk punt langs de lijn: een plek waar je hem tegenkomt, een punt van de cirkel aan het eind van zijn stuk
          var waar = [], bi = 0;
          for (var i = 0; i < punten.length; i++) {
            if (punten[i].plek) { var s = m.sm.filter(function (y) { return y.x === punten[i].plek; })[0]; waar.push(s ? s.meter : Infinity); }
            else waar.push(-1);
          }
          var orde = punten.map(function (_, i2) { return i2; }).filter(function (i2) { return waar[i2] >= 0; });
          var gesorteerd = orde.slice().sort(function (p1, p2) { return waar[p1] - waar[p2] || p1 - p2; }), anders = false;
          for (bi = 0; bi < orde.length; bi++) if (orde[bi] !== gesorteerd[bi]) anders = true;
          if (!anders) break;
          var nieuw = punten.slice();
          for (bi = 0; bi < orde.length; bi++) nieuw[orde[bi]] = punten[gesorteerd[bi]];
          var g2 = leg(nieuw);
          if (!g2) break;
          var m2 = meet(g2, vaste);
          if (m2.meters > m.meters + 1) break;          // de andere volgorde is niet korter: dan laten we het zo
          punten = nieuw; g = g2;
        }
        return { g: g, m: m, punten: punten };
      }

      // ---- de kandidaten: acht richtingen, en twee rondjes die bij de plekken beginnen
      var doelMin = invoer.minuten * TIJD_VOL, kandidaten = [], taken = [], somMeters = 0, somStraal = 0;
      if (via.length) taken.push({ soort: 'via' });
      if (!invoer.keer) RICHTINGEN.forEach(function (_, nr) { taken.push({ soort: 'richting', nr: nr }); });
      if (!invoer.keer) taken.push({ soort: 'plekken', deel: 0.85 }, { soort: 'plekken', deel: 0.6 });
      if (!via.length) taken.push({ soort: 'heenterug' });
      // 678/627: eerst alleen jouw punten (zo lang is het rondje dan minstens), en dan met de verhalen die er vlakbij liggen
      function doeVia() {
        viaKaal = probeer(volgorde(metVia([])), 'via');
        if (!viaKaal || viaKaal.m.minuten >= doelMin) return;
        var hoek = [plekVan(startK)].concat(via.map(function (x) { return plekVan(x.knoop); })), mee = kies.filter(function (x) { return waardevol(x) && x.knoop !== startK && totVeelhoek(x.p, hoek) <= BIJ_LIJN_MIN_M * 2; });
        mee.sort(function (a, b) { return totVeelhoek(a.p, hoek) - totVeelhoek(b.p, hoek); });
        if (mee.length) probeer(volgorde(metVia(mee.slice(0, MAX_PLEKKEN).map(function (x) { return { knoop: x.knoop, plek: x }; }))), 'via');
      }
      function waardevol(x) { return x.verhaal || x.past; }
      function volgorde(punten) {
        // rond het midden van de punten, en dan omdraaien waar dat hemelsbreed korter is
        if (punten.length < 2) return punten;
        var s = plekVan(startK), mid = { lat: s.lat, lon: s.lon }, ps = punten.map(function (x) { return plekVan(x.knoop); });
        ps.forEach(function (p) { mid.lat += p.lat; mid.lon += p.lon; });
        mid.lat /= ps.length + 1; mid.lon /= ps.length + 1;
        var cl = Math.cos(mid.lat * Math.PI / 180);
        function hoek(p) { return Math.atan2((p.lon - mid.lon) * cl, p.lat - mid.lat); }
        var h0 = hoek(s);
        var idx = punten.map(function (_, i) { return i; }).sort(function (a, b) {
          var ha = (hoek(ps[a]) - h0 + 4 * Math.PI) % (2 * Math.PI), hb = (hoek(ps[b]) - h0 + 4 * Math.PI) % (2 * Math.PI);
          return ha - hb || a - b;
        });
        var tour = idx.map(function (i) { return { x: punten[i], p: ps[i] }; });
        function lang(t) { var m = K.afstandM(s, t[0].p) + K.afstandM(t[t.length - 1].p, s); for (var i = 1; i < t.length; i++) m += K.afstandM(t[i - 1].p, t[i].p); return m; }
        var beter = true, nu = lang(tour);
        while (beter) {
          beter = false;
          for (var i = 0; i < tour.length - 1; i++) for (var j2 = i + 1; j2 < tour.length; j2++) {
            var kans = tour.slice(0, i).concat(tour.slice(i, j2 + 1).reverse(), tour.slice(j2 + 1)), mk = lang(kans);
            if (mk < nu - 0.5) { tour = kans; nu = mk; beter = true; }
          }
        }
        return tour.map(function (t) { return t.x; });
      }
      function probeer(punten, label) {
        var u = maakRondje(punten);
        if (!u || u.m.meters < 50) return null;
        u.label = label;
        kandidaten.push(u);
        return u;
      }
      function doeRichting(nr) {
        var s = plekVan(startK), graden = nr * 45, blijfGok = 0, tempo = mPerMin, straal, pas, kort = null, lang = null, geprobeerd = [];
        var vastM = viaKaal ? viaKaal.m.meters : 0;   // zo lang is het rondje al door je eigen punten: alleen wat er over is, vult de cirkel
        if (via.length && (!viaKaal || viaKaal.m.minuten >= doelMin * 0.9)) return;
        var loopM = function () { return Math.max(200, (doelMin - blijfGok) * tempo); };
        straal = Math.max(100, loopM() - vastM) / verhouding();
        for (pas = 0; pas < (auto ? PASSEN : PASSEN_VAAK); pas++) {
          if (geprobeerd.some(function (x) { return Math.abs(x - straal) < 15; })) break;
          geprobeerd.push(straal);
          var midden = verschuif(s, graden, straal), hoeken = [graden + 180 - 110, graden, graden + 180 + 110].map(function (h) { return verschuif(midden, h, straal); });
          var punten = [], gezien = {};
          gezien[startK] = 1;
          hoeken.forEach(function (h) { var k = kruispunt(h, straal * BIJ_PUNT_DEEL); if (k >= 0 && !gezien[k]) { gezien[k] = 1; punten.push({ knoop: k, plek: null }); } });
          if (!punten.length) return;
          var veelhoek = [s].concat(punten.map(function (x) { return plekVan(x.knoop); })), grensM = Math.max(BIJ_LIJN_MIN_M, straal * BIJ_LIJN_DEEL), mee = [];
          kies.forEach(function (x) {
            if (!waardevol(x) || gezien[x.knoop]) return;
            if (totVeelhoek(x.p, veelhoek) <= grensM) mee.push(x);
          });
          mee.sort(function (a, b) { return totVeelhoek(a.p, veelhoek) - totVeelhoek(b.p, veelhoek); });
          mee.slice(0, MAX_PLEKKEN).forEach(function (x) { if (!gezien[x.knoop]) { gezien[x.knoop] = 1; punten.push({ knoop: x.knoop, plek: x }); } });
          var u = probeer(volgorde(metVia(punten)), RICHTINGEN[nr]);
          if (!u) return;
          u.richting = RICHTINGEN[nr];
          blijfGok = u.m.blijf; if (auto && u.m.reisMin > 0) tempo = u.m.meters / u.m.reisMin;   // hoe hard het hier echt gaat
          var loop = u.m.meters, wil = loopM();
          somMeters += Math.max(straal, loop - vastM); somStraal += straal;
          if (loop <= wil && loop >= wil * 0.92) break;
          // De lengte groeit niet netjes mee met de straal (water, weinig wegen). Daarom zoeken we tussen een te korte en een te
          // lange straal in, en rekenen alleen door als we er nog maar een van de twee hebben.
          if (loop > wil) { if (!lang || straal < lang.straal) lang = { straal: straal, loop: loop }; }
          else if (!kort || straal > kort.straal) kort = { straal: straal, loop: loop };
          if (kort && lang && lang.straal > kort.straal) straal = kort.straal + (lang.straal - kort.straal) * Math.max(0.15, Math.min(0.85, (wil - kort.loop) / (lang.loop - kort.loop)));
          else straal = straal * Math.max(0.5, Math.min(1.8, vastM ? (wil - vastM) / Math.max(50, loop - vastM) : wil / loop));
        }
      }
      // Hoeveel meter rondje er hier uit een meter straal komt: eerst een vaste gok, daarna wat de vorige richtingen lieten zien.
      function verhouding() { return somStraal > 0 ? Math.max(4, Math.min(16, somMeters / somStraal)) : OMTREK_PER_STRAAL; }
      function doePlekken(deel) {
        var k = M.kies({ minuten: invoer.minuten * deel, vervoer: vervoer, themas: themas.slice(), start: invoer.start, plekken: kies.map(function (x) { return x.p; }) });
        var punten = [];
        k.plekken.slice(0, MAX_PLEKKEN).forEach(function (id) {
          var x = plekken.filter(function (y) { return y.p.id === id; })[0];
          // een plek zonder verhaal is hier een hulppunt: het rondje gaat die kant op, maar hoeft er niet voor om te lopen
          if (x && x.knoop !== startK && !punten.some(function (y) { return y.knoop === x.knoop; })) punten.push({ knoop: x.knoop, plek: waardevol(x) ? x : null });
        });
        if (punten.length) probeer(volgorde(metVia(punten)), 'plekken');
      }
      // Heen en terug over de prettigste weg, per richting. Alleen voor als er geen rondje is dat je tijd vult.
      var heenTerug = [];
      // 678/619: het keerpunt is het verste kruispunt dat nog in je tijd past, over de weg gemeten (eerst zochten we het op de kaart; langs een dijk zonder zijpaden vond
      // dat niets). Per richting een, met de meeste weg erheen; bij bijna gelijk de prettigste weg.
      function doeHeenTerug() {
        var s0 = plekVan(startK), boom = vanaf(startK, doelMin * mPerMin / 2), cl = Math.cos(s0.lat * Math.PI / 180);
        boom.forEach(function (x) { var p = plekVan(x.k); x.nr = (Math.round(Math.atan2((p.lon - s0.lon) * cl, p.lat - s0.lat) / Math.PI * 4) + 8) % 8; });
        RICHTINGEN.forEach(function (naam, nr) {
          for (var i = 0, klaar = false; i < HT_DELEN.length && !klaar; i++) {   // de plekken onderweg kosten ook tijd: past het niet, dan een korter stuk
            var vol = doelMin * mPerMin / 2 * HT_DELEN[i], best = null, bw = Infinity;
            boom.forEach(function (x) { if (x.nr !== nr || x.m > vol) return; var w = (1 - x.m / vol) * 3 + x.d / x.m; if (w < bw) { bw = w; best = x; } });
            if (!best) return;
            klaar = heenTerugNaar(best.k, naam);
          }
        });
      }
      // Een pad zonder zijpaden is een lang wegvak: dan ligt er geen kruispunt om te keren. Dit geeft de plekken OP zo'n wegvak waar je tijd half om is, per richting
      // een. Hangen we die aan het net, dan kun je daar omkeren.
      function keerpunten() {
        var s0 = plekVan(startK), cl = Math.cos(s0.lat * Math.PI / 180), vol = doelMin * mPerMin / 2 - 10, per = [];
        vanaf(startK, vol, function (q, m, d) {
          var l = lijnVan(q), c = K.cumulatief(l), wil = vol - m, i = 1;
          while (i < l.length - 1 && c[i] < wil) i++;
          var t = c[i] > c[i - 1] ? Math.max(0, Math.min(1, (wil - c[i - 1]) / (c[i] - c[i - 1]))) : 0, p = { lat: l[i - 1].lat + (l[i].lat - l[i - 1].lat) * t, lon: l[i - 1].lon + (l[i].lon - l[i - 1].lon) * t };
          var nr = (Math.round(Math.atan2((p.lon - s0.lon) * cl, p.lat - s0.lat) / Math.PI * 4) + 8) % 8, prijs = d + wil * fac[graf.rand[q]];
          if (!per[nr] || prijs < per[nr].prijs) per[nr] = { prijs: prijs, p: p };
        });
        return per.filter(Boolean).map(function (x) { return x.p; });
      }
      function heenTerugNaar(k, naam) {
        var heen = vanHuis(k);
        if (!heen || !heen.length) return true;
        var terug = heen.slice().reverse().map(function (q) { return tegen[q]; });
        if (terug.some(function (q) { return q < 0; })) return true;
        var g = lijnenVan([heen, terug]), m = meet(g, []);
        if (heel(m.minuten) > invoer.minuten) return false;
        heenTerug.push({ g: g, m: m, richting: naam, label: 'heen en terug', heenTerug: true, punten: m.gewogen + (m.aandelen.druk || 0) * 3 + Math.max(0, 1 - m.minuten / doelMin) * 1.5
          + (loopnet ? Math.max(0, 0.5 - m.aandelen.pad - m.aandelen.rustig) * 2 : 0) });   // liever een weg die voor de helft pad of rustig is
        return true;
      }
      var teller = {
        klaar: false, stappen: taken.length, gedaan: 0, keerpunten: keerpunten,
        stap: function () {
          if (teller.klaar) return false;
          var t = taken[teller.gedaan++];
          if (t.soort === 'via') doeVia(); else if (t.soort === 'richting') doeRichting(t.nr); else if (t.soort === 'plekken') doePlekken(t.deel); else doeHeenTerug();
          if (teller.gedaan >= taken.length) teller.klaar = true;
          return !teller.klaar;
        },
        uit: function () {
          while (!teller.klaar) teller.stap();
          return klaarUit || (klaarUit = kiesBeste());
        }
      };
      return teller;

      // ---- kiezen: de beste, en dan de beste die er genoeg van verschilt
      function punten2(u) {
        // lager is beter: dubbel telt zwaar, dan de drukke weg, dan hoe prettig de wegen zijn, de verhalen, en of de tijd gevuld is
        var m = u.m, verhalen = 0, past = 0;
        m.sm.forEach(function (s) { if (s.x.verhaal) verhalen++; if (s.x.past) past++; });
        var leeg = Math.max(0, 1 - m.minuten / doelMin);
        return m.naastDeel * 3 + (m.aandelen.druk || 0) * 3 + m.gewogen + (m.aandelen.onbekend || 0) - Math.min(1.2, verhalen * 0.15 + past * 0.1) + leeg * (auto ? LEEG : LEEG_ZWAAR);
      }
      function heel(min) { return opKm ? min : Math.ceil(min - 1e-9); }
      function gedeeld(a, b) {
        var samen = 0, ma = 0, mb = 0;
        Object.keys(a.m.tel).forEach(function (e) { ma += r.m[e]; if (b.m.tel[e]) samen += r.m[e]; });
        Object.keys(b.m.tel).forEach(function (e) { mb += r.m[e]; });
        return Math.min(ma, mb) > 0 ? samen / Math.min(ma, mb) : 1;
      }
      function kiesBeste() {
        var opTijd = [], langer = [], wil = invoer.aantal > 0 ? invoer.aantal : 3;
        kandidaten.forEach(function (u) {
          u.punten = punten2(u);
          var min = heel(u.m.minuten);
          if (min <= invoer.minuten) opTijd.push(u); else if (via.length || min <= invoer.minuten * LANGER_VOL_MAX) langer.push(u);
        });
        var op = function (a, b) { return a.punten - b.punten || a.m.meters - b.m.meters; };
        opTijd.sort(op); langer.sort(op);
        var gekozen = [], beste = opTijd[0];
        // De fiets: een heel kort blokje zonder drukke weg valt straks toch af (TE_KORT_DEEL) en mag de echte rondjes dus niet wegdrukken.
        if (laag) beste = opTijd.filter(function (u) { return heel(u.m.minuten) >= invoer.minuten * TE_KORT_DEEL; })[0] || beste;
        // Een tweede of derde rondje moet de moeite waard zijn: niet veel slechter dan het beste, en niet vooral naast zichzelf.
        function goedGenoeg(u) {
          return u === beste || (u.punten <= beste.punten + SLECHTER_MAX && u.m.minuten >= beste.m.minuten * 0.5 && u.m.naastDeel <= Math.max(BIJNA_ROND, beste.m.naastDeel + 0.1)
            && (u.m.aandelen.druk || 0) <= (beste.m.aandelen.druk || 0) + 0.15);
        }
        [ANDERS_DEEL, ANDERS_RUIM].forEach(function (grens) {
          opTijd.forEach(function (u) {
            if (gekozen.length >= wil || gekozen.indexOf(u) >= 0 || !goedGenoeg(u)) return;
            if (gekozen.every(function (g) { return gedeeld(g, u) <= grens; })) gekozen.push(u);
          });
        });
        // Het rondje met de meeste verhalen hoort er altijd bij (als het er meer heeft dan wat we al kozen).
        function verhalenVan(u) { return u.m.sm.filter(function (x) { return x.x.verhaal; }).length; }
        var meeste = null;
        opTijd.forEach(function (u) { if (!meeste || verhalenVan(u) > verhalenVan(meeste)) meeste = u; });
        if (meeste && gekozen.length && verhalenVan(meeste) > Math.max.apply(null, gekozen.map(verhalenVan))) {
          if (gekozen.length >= wil && gekozen.length > 1) gekozen.pop();
          gekozen.push(meeste); meeste.meesteVerhalen = true;
        }
        // 678/619: vult geen van die rondjes je tijd, dan hoort het volste nette rondje erbij, ook als het op een ander lijkt (dat gaat er dan uit).
        var volst = gekozen.length ? Math.max.apply(null, gekozen.map(function (g) { return g.m.minuten; })) : 0, voller = null;
        if (gekozen.length && volst < invoer.minuten * KORT_DEEL) opTijd.forEach(function (u) {
          if (u.punten > beste.punten + SLECHTER_MAX || u.m.naastDeel > BIJNA_ROND || (u.m.aandelen.druk || 0) > (beste.m.aandelen.druk || 0) + 0.02) return;
          if (u.m.minuten >= (voller ? voller.m.minuten + 1 : volst + invoer.minuten * VOLLER_MIN)) voller = u;
        });
        if (voller) {
          gekozen = gekozen.filter(function (g) { return gedeeld(g, voller) <= ANDERS_RUIM; });
          if (gekozen.length >= wil && gekozen.length > 1) gekozen.splice(gekozen[gekozen.length - 1].meesteVerhalen ? gekozen.length - 2 : gekozen.length - 1, 1);
          gekozen.push(voller);
        }
        // Een langere keuze: als hij veel minder dubbel is dan het beste rondje dat wel in je tijd past, of als wat past veel
        // korter is dan je vroeg.
        var extra = null, waarom = '';
        if (gekozen.length) {
          var minste = Math.min.apply(null, gekozen.map(function (g) { return g.m.naastDeel; }));
          var langste = Math.max.apply(null, gekozen.map(function (g) { return g.m.minuten; }));
          langer.forEach(function (u) {
            if (extra || !gekozen.every(function (g) { return gedeeld(g, u) <= ANDERS_RUIM; })) return;
            var min = heel(u.m.minuten);
            if (min <= invoer.minuten * LANGER_MAX && minste >= ROND && u.m.naastDeel <= minste - LANGER_WINST) { extra = u; waarom = 'dubbel'; }
            else if (min <= invoer.minuten * LANGER_VOL_MAX && langste < invoer.minuten * KORT_DEEL && u.m.naastDeel <= Math.max(ROND, minste) && u.punten <= beste.punten + SLECHTER_MAX) { extra = u; waarom = 'vol'; }
          });
        } else if (langer.length) { extra = via.length ? langer.slice().sort(function (a, b) { return a.m.minuten - b.m.minuten; })[0] : langer[0]; waarom = via.length ? 'punten' : 'enige'; }
        // Vult geen rondje je tijd, dan ook: heen en terug over de prettigste weg.
        var ht = null, echt = gekozen.filter(function (g) { return g.m.naastDeel <= HALF_DUBBEL; }), vol = echt.length ? Math.max.apply(null, echt.map(function (g) { return g.m.minuten; })) : 0;   // een rondje dat meer dan de helft dubbel is telt hier niet
        // (of er is zonder drukke weg maar een rondje: dan heb je toch iets te kiezen)
        var past = vol >= invoer.minuten * HEEN_TERUG_ONDER;
        if ((!past || (invoer.streng && gekozen.length === 1)) && heenTerug.length) {
          heenTerug.sort(function (a, b) { return a.punten - b.punten || a.m.meters - b.m.meters; });
          ht = past ? heenTerug.filter(function (u) { return u.m.minuten >= invoer.minuten * HEEN_TERUG_ONDER; })[0] : heenTerug[0];
          if (ht) ht.keus = past;
        }
        var uit = gekozen.map(function (u) { return voorstel(u, false); });
        if (ht) uit.push(voorstel(ht, ''));
        if (extra) uit.push(voorstel(extra, waarom));
        // Een heel kort blokje om is geen antwoord op "een uur", als er iets anders is dat je tijd beter vult.
        var genoeg = uit.filter(function (v) { return v.maat >= invoer.minuten * TE_KORT_DEEL; });
        if (genoeg.length) uit = genoeg;
        uit = volste(uit, invoer.minuten);
        if (invoer.terugval) {   // met drukke weg: die met de minste eerst, hoogstens twee, en een rondje dat vooral over de drukke weg gaat alleen als er niets anders is
          uit.sort(function (p1, p2) { return p1.meterVan.druk - p2.meterVan.druk; });
          var minder = uit.filter(function (v) { return v.meterVan.druk <= v.meters / 2; });
          uit = (minder.length ? minder : uit).slice(0, 2);
          uit.forEach(function (v) { if (v.waarschuwing) v.waarschuwing += ' Een rondje zonder zo\'n weg vond ik hier niet.'; });
        }
        if (!uit.length) return Object.assign(weiger('In deze tijd vind ik hier geen rondje.'), { net: net, graf: graf });
        return { geweigerd: false, voorstellen: uit, net: net, graf: graf, loopnet: loopnet, geprobeerd: kandidaten.length,
          naamsvermelding: net.naamsvermelding || '',
          alle: invoer.alles ? kandidaten.map(function (u) { return { label: u.label, meters: Math.round(u.m.meters), minuten: Math.ceil(u.m.minuten - 1e-9), dubbelDeel: u.m.dubbelDeel, punten: u.punten, pad: u.m.aandelen.pad, rustig: u.m.aandelen.rustig, druk: u.m.aandelen.druk }; }) : undefined };
      }
      // 678/619: bovenaan staat wat je tijd het best vult, zolang het niet minder mooi is: niet meer drukke weg, en niet veel meer dubbel. Heen en terug komt alleen
      // bovenaan als het beste rondje nog geen zestig procent van je tijd vult, of zelf al meer dan de helft dubbel is.
      function volste(uit, minuten) {
        var eerst = uit[0], beste = eerst;
        if (!eerst || eerst.langer) return uit;
        function vol(v) { return Math.min(1, v.maat / minuten); }
        function dubbel(v) { return v.meters > 0 ? (v.dubbelM + v.naastM) / v.meters : 0; }
        // wint v het op vulling van t? Een tiende meer van je tijd, met niet meer drukke weg dan `druk` en niet veel meer dubbel dan het voorstel `maatstaf`.
        function voller(v, t, maatstaf) {
          if (v.langer || vol(v) < vol(t) + VOLLER_MIN || (v.meterVan.druk || 0) > (maatstaf.meterVan.druk || 0) + VOLLER_DRUK_M) return false;
          return v.heenTerug ? vol(maatstaf) < HEEN_TERUG_ONDER || dubbel(maatstaf) > HALF_DUBBEL : dubbel(v) <= Math.max(BIJNA_ROND, dubbel(maatstaf) + 0.05);
        }
        uit.forEach(function (v) { if (voller(v, beste, eerst)) beste = v; });
        // 678/637: is het bovenste zonder verhaal, dan komt er liever een met een verhaal, als dat verder even goed is: net zo vol, geen extra drukke weg, niet dubbeler.
        if (!beste.verhalen) beste = uit.filter(function (v) {
          return v.verhalen && !v.langer && (!v.heenTerug || beste.heenTerug) && vol(v) > vol(beste) - VOLLER_MIN && (v.meterVan.druk || 0) <= (beste.meterVan.druk || 0) + VOLLER_DRUK_M && dubbel(v) <= Math.max(BIJNA_ROND, dubbel(beste) + 0.05)
            && !uit.some(function (w) { return voller(w, v, v); });   // en geen ander voorstel wint het op vulling van dit verhaalrondje
        })[0] || beste;
        var rest = uit.filter(function (v) { return v !== beste; });
        // 678/626: vult het eerste je tijd, dan is een rondje van de helft daarvan geen antwoord op je vraag. Er blijft altijd een tweede om uit te kiezen.
        if (vol(beste) >= GOED_VOL) { var ruim = rest.filter(function (v) { return vol(v) >= MIN_VOL; }); rest = ruim.length ? ruim : rest.slice().sort(function (a, b) { return b.maat - a.maat; }).slice(0, 1); }
        return [beste].concat(rest);
      }
      function voorstel(u, isLanger) {
        var g = u.g, m = u.m, minuten = Math.ceil(m.echt - 1e-9), maat = heel(m.minuten);
        var benen = g.benen.map(function (b, i) {
          return { randen: b.map(function (q) { return { e: graf.rand[q], r: graf.terug[q] ? 't' : 'h' }; }), beginM: g.cum[g.grens[i]], eindM: g.cum[g.grens[i + 1]] };
        }).filter(function (b) { return b.randen.length; });
        var stukken = g.benen.map(function (b, i) { return { weg: true, lijn: g.lijn.slice(g.grens[i], g.grens[i + 1] + 1) }; }).filter(function (s) { return s.lijn.length > 1; });
        var v = { lijn: g.lijn, cum: g.cum, stukken: stukken, benen: benen,
          sm: m.sm.map(function (s) { return { id: s.id, meter: s.meter, naastLijn: s.naastLijn }; }),
          plekken: m.sm.filter(function (s) { return !s.x.moet; }).map(function (s) { return s.id; }),
          verhalen: m.sm.filter(function (s) { return s.x.verhaal; }).length,
          meters: Math.round(m.meters), minuten: minuten, maat: maat, opKm: opKm, loopMinuten: Math.ceil(m.onderweg - 1e-9),
          dubbelM: Math.round(m.dubbelM), dubbelDeel: Math.round(m.dubbelDeel * 1000) / 1000, dubbelVastM: Math.round(m.dubbelBrugM), naastM: Math.round(m.naastM),
          aandelen: m.aandelen, meterVan: m.meterVan, richting: u.richting || '', langer: !!isLanger, langerOmdat: isLanger || '', extraMinuten: isLanger ? Math.ceil(maat - invoer.minuten) : 0, extraM: isLanger && opKm ? m.meters - invoer.meters : 0,
          korter: !isLanger && maat < invoer.minuten * KORT_DEEL, heenTerug: !!u.heenTerug, keus: !!u.keus, meesteVerhalen: !!u.meesteVerhalen };
        var t = zinnen(v, loopnet, vervoer, laag);
        v.zin = t.zin; v.let = t.let; v.verhalenZin = t.verhalen; v.waarschuwing = t.waarschuwing; v.bekend = loopnet ? bekend(net, benen) : [];
        return v;
      }
    }
    function vast(u) { return { klaar: true, stappen: 0, gedaan: 0, stap: function () { return false; }, uit: function () { return u; } }; }
    // 678/610: lopend eerst zoeken op een net waar elke drukke weg dicht is. Duurder maken alleen hielp niet (gemeten: Laaksum). Levert dat niets op dat je tijd
    // redelijk vult, dan nog een keer met de drukke weg erbij, en dan staat er een waarschuwing bij.
    function streng(invoer) {
      var zonder = zonderDruk(net0), zoekt = zoeker(T, zonder, vervoer), eerst = zoekt.begin(Object.assign({}, invoer, { streng: true })), tweede = null, klaarUit = null;
      var eigen = !!(invoer.via && invoer.via.length);
      if (!eerst.stappen) return eigen || eerst.uit().uitleg === HIER_NIET ? begin(Object.assign({}, invoer, { terugval: true })) : eerst;
      function rustig(u, goed) { u.voorstellen = goed; u.zonderDruk = true; u.net = weerOpen(u.net); u.beginZin = beginZin(invoer.start, u); return u; }
      // 678/631: heeft hier ELK rondje veel drukke weg (Mirns), dan een begin verderop: aan het eerste rustige pad waar je echt verder kunt. Een klein stukje drukke
      // weg voor de deur (Anjum) is daar geen reden voor.
      function verderop(hier) {
        if (eigen || !hier.voorstellen.every(function (v) { return v.waarschuwing; })) return hier;
        var ver = Object.assign({}, invoer, { streng: true, beginVer: BEGIN_VER_M }), z = zoekt.begin(ver), past = function (x) { return x.geweigerd ? [] : x.voorstellen.filter(function (v) { return v.maat >= invoer.minuten * HEEN_TERUG_ONDER; }); }, u = z.uit(), k;
        if (!past(u).length && z.keerpunten && (k = z.keerpunten()).length) u = zoekt.begin(Object.assign({}, ver, { keer: k })).uit();
        return past(u).length ? rustig(u, past(u)) : hier;
      }
      function kijk() {
        var u = eerst.uit(), past = function (x, deel) { return x.geweigerd ? [] : x.voorstellen.filter(function (v) { return eigen ? v.maat <= invoer.minuten * VIA_RUIM : v.maat >= invoer.minuten * deel; }); }, goed = past(u, STRENG_VUL);
        // 678/619: vult niets je tijd, dan omkeren halverwege een lang pad (Laaksum: het dijkpad heeft de eerste kilometer geen zijpad)
        if (!eigen && !past(u, HEEN_TERUG_ONDER).length) {
          var keer = eerst.keerpunten(), k = keer.length ? zoekt.begin(Object.assign({}, invoer, { streng: true, keer: keer })).uit() : null;
          if (k && past(k, HEEN_TERUG_ONDER).length) { u = k; goed = past(k, HEEN_TERUG_ONDER); }
        }
        if (goed.length) klaarUit = rustig(u, goed); else tweede = begin(Object.assign({}, invoer, { terugval: true }));
      }
      var t = { klaar: false, stappen: eerst.stappen * 2, gedaan: 0,
        stap: function () {
          if (t.klaar) return false;
          t.gedaan++;
          if (!tweede) { if (!eerst.stap()) { kijk(); if (klaarUit) t.klaar = true; } } else if (!tweede.stap()) t.klaar = true;
          return !t.klaar;
        },
        uit: function () { while (!t.klaar) t.stap(); return klaarUit || (klaarUit = verderop(tweede.uit())); } };
      return t;
    }
    // Onderweg mag de drukke weg weer mee: ben je van de route af, dan moet er altijd een weg terug te vinden zijn (hij telt dan acht keer zo zwaar).
    function weerOpen(net) {
      var f = Array.prototype.slice.call(net.randen.f), e;
      for (e = 0; e < net0.randen.f.length; e++) f[e] = net0.randen.f[e];
      return Object.assign({}, net, { randen: Object.assign({}, net.randen, { f: f }) });
    }
    // Sta je aan een drukke weg en begint het rondje een stuk verderop, dan zeggen we dat. 678/637: en hoeveel meters en minuten daar heen en terug bij komen:
    // die zitten niet in de lengte en de tijd van het voorstel zelf.
    function beginZin(start, u) {
      var g = M.grafVan(T, net0, soort), mag = new Uint8Array(net0.randen.a.length), w, m = K.afstandM(start, u.voorstellen[0].lijn[0]);
      for (var j = 0; j < g.rand.length; j++) mag[g.rand[j]] = 1;
      w = M.dichtsteWegvak(net0, mag, start);
      if (m <= BEGIN_ZEG_M || !w) return '';
      u.voorstellen.forEach(function (v) { var q = K.afstandM(start, v.lijn[0]); v.naarBeginM = q; if (q > BEGIN_ZEG_M) v.let.unshift('Plus ' + meterTekst(q) + ' naar het begin, en weer terug.'); });
      return (net0.randen.dr && net0.randen.dr[w.e] === 3 ? 'Je begint aan een drukke weg. ' : '') + 'De route zelf begint ' + meterTekst(m) + ' verderop. Heen en terug is dat ' + meterTekst(2 * m) + ' extra, ongeveer ' + M.tijd(Math.max(1, Math.round(2 * m / mPerMin))) + '.';
    }
    var doe = vervoer === 'wandelen' && isLoopnet(net0) ? function (invoer) { invoer = invoer || {}; return invoer.streng || invoer.terugval || !(invoer.minuten > 0) || !invoer.start ? begin(invoer) : streng(invoer); } : begin;
    function opMaat(invoer) { return invoer && invoer.meters > 0 ? doe(Object.assign({}, invoer, { minuten: invoer.meters / mPerMin })) : doe(invoer); }
    return { begin: opMaat, voorstellen: function (invoer) { return opMaat(invoer).uit(); }, vervoer: vervoer };
  }
  function weiger(z) { return { geweigerd: true, uitleg: z, voorstellen: [] }; }

  // ---- Wat jij over een pad zei. Het blijft op je toestel: { sleutel: 'mooi' of 'dicht' }. Een sleutel is waar het wegvak begint
  // en eindigt, zodat hij ook na een nieuwe wegenkaart nog klopt. `metEigen` geeft een KOPIE van het net: een dicht pad mag je
  // daarin niet meer gebruiken, een mooi pad telt lichter. Kolom `id` houdt het nummer vast als een wegvak later geknipt wordt.
  var VOOR_STAAN_M = 15, LANGS_OM_M = 60;   // zo dicht voor een wegvak bedoel je dat wegvak; zo ver naast de nieuwe weg klinkt een plek nog
  function sleutelVan(net, e) {
    var k = net.knopen, a = net.randen.a[e], b = net.randen.b[e], p = k.x[a] + ',' + k.y[a], q = k.x[b] + ',' + k.y[b];
    return (p < q ? p + '>' + q : q + '>' + p) + '=' + Math.round(net.randen.m[e] / 10);
  }
  function metEigen(net, eigen) {
    var n = net.randen.a.length, f = Array.prototype.slice.call(net.randen.f), mooi = new Array(n), id = new Array(n), e, w, iets = Object.keys(eigen || {}).length > 0;
    for (e = 0; e < n; e++) {
      id[e] = e; mooi[e] = 0;
      if (!iets) continue;
      w = eigen[sleutelVan(net, e)];
      if (w === 'dicht') f[e] = 0; else if (w === 'mooi') mooi[e] = 1;
    }
    return Object.assign({}, net, { bron: net, randen: Object.assign({}, net.randen, { f: f, eigen: mooi, id: id }) });   // `bron`: het net waar de nummers in `id` bij horen
  }
  // Alle wegvakken van een rit met waar ze langs de lijn beginnen en eindigen: [{ e, id, been, nr, van, tot }].
  function vakken(net, benen) {
    var uit = [];
    (benen || []).forEach(function (b, bi) {
      var som = 0, r = net.randen;
      b.randen.forEach(function (x) { som += r.m[x.e]; });
      var schaal = som > 0 ? (b.eindM - b.beginM) / som : 0, m = b.beginM;
      b.randen.forEach(function (x, nr) { var l = r.m[x.e] * schaal; uit.push({ e: x.e, id: r.id ? r.id[x.e] : x.e, been: bi, nr: nr, van: m, tot: m + l }); m += l; });
    });
    return uit;
  }
  // Op welk wegvak je nu bent. Ben je er bijna af (binnen `eind` meter), dan bedoel je het volgende: daar sta je voor.
  function wegvakOp(net, benen, meter, eind) {
    var l = vakken(net, benen);
    for (var i = 0; i < l.length; i++) if (l[i].tot > meter + (i < l.length - 1 ? eind || 0 : -1)) return l[i];
    return l[l.length - 1] || null;
  }
  // ---- 678/612: EEN RONDJE BLIJFT HEEL. Een rondje is vaak een lang stuk van begin tot eind. Ga je er even af (verkeerd gelopen, of een tussenstop), dan is
  // "naar het eind van je stuk" de kortste weg naar huis, en ben je de rest van je rondje kwijt. Daarom pak je een rondje altijd weer VLAK VERDEROP op.
  var LUS_MIN = 10;            // zo ver vooruit (in minuten reizen) zoeken we het punt waar je de route weer oppakt
  var WACHT_WEEGT = 0.25;      // een tussenstop pas verderop langs je route kost ook iets: een kwart van de meters tot je er bent
  // Waar twee wegvakken van de route aan elkaar zitten: { m, i, k } = de meter, het punt van de lijn en het hoeveelste wegvak. Een punt waar we het net
  // net zelf knipten (je plek, een tussenstop) staat niet op de lijn: dat is geen grens.
  function grenzen(net, rit) {
    var k = net.knopen, r = net.randen, uit = [], i = 0, l = vakken(net, rit.benen);
    l.forEach(function (v, nr) {
      var x = rit.benen[v.been].randen[v.nr], q = x.r === 't' ? r.a[x.e] : r.b[x.e], p = { lat: k.y[q] / 1e5, lon: k.x[q] / 1e5 }, beste = -1, bd = Infinity;
      for (var j = i; j < rit.lijn.length && rit.cum[j] <= v.tot + 60; j++) { var d = K.afstandM(rit.lijn[j], p) + Math.abs(rit.cum[j] - v.tot) * 0.1; if (d < bd) { bd = d; beste = j; } }
      if (beste >= 0 && K.afstandM(rit.lijn[beste], p) < 2) { i = beste; uit.push({ m: rit.cum[beste], i: beste, been: v.been, nr: v.nr, k: nr }); }
    });
    return uit;
  }
  // De route oppakken op de eerste grens vanaf `vanafM`: { doelM, i, punt, benen } met het stuk daar in tweeen. null = zo ver is er geen grens meer (dan het eind).
  function pakOp(net, rit, vanafM) {
    var g = grenzen(net, rit).filter(function (x) { return x.m >= vanafM; })[0];
    if (!g) return null;
    var benen = [];
    rit.benen.forEach(function (b, bi) {
      if (bi !== g.been || g.nr >= b.randen.length - 1) { benen.push(b); return; }
      benen.push(Object.assign({}, b, { randen: b.randen.slice(0, g.nr + 1), eindM: g.m }), Object.assign({}, b, { randen: b.randen.slice(g.nr + 1), beginM: g.m }));
    });
    return { doelM: g.m, i: g.i, punt: rit.lijn[g.i], benen: benen };
  }
  // Waar de route het dichtst bij een plek komt, tussen twee meters. Bij gelijk de eerste.
  function dichtst(rit, p, vanM, totM) {
    var uit = { meter: vanM, afstand: Infinity };
    for (var i = 0; i < rit.lijn.length - 1; i++) {
      if (rit.cum[i + 1] < vanM || rit.cum[i] > totM) continue;
      var o = totStuk(p, rit.lijn[i], rit.lijn[i + 1]);
      if (o.d < uit.afstand - 1) uit = { meter: Math.max(vanM, rit.cum[i] + o.t * (rit.cum[i + 1] - rit.cum[i])), afstand: o.d };
    }
    return uit;
  }
  function vooruitM(vervoer) { return LUS_MIN * (vervoer === 'auto' ? 45 : M.VERVOER[vervoer].kmu) * 1000 / 60; }
  // Van een rondje af: terug naar de route vlak verderop, niet naar het eind.
  function lusTerug(net, rit, plek, vervoer) {
    var n = dichtst(rit, plek, rit.voortgang, rit.voortgang + vooruitM(vervoer));
    return pakOp(net, rit, Math.max(rit.voortgang + 50, n.meter + 10));
  }
  // Een tussenstop in een rondje. Twee manieren, de beste wint: er nu heen en dan vlak verderop weer op de route, of de route blijven volgen en er pas
  // heen gaan waar de route er het dichtst langs komt. `rit.benen` hoort al bij het net van `wijzer`. Geeft { via, doelM, benen, omM, verM } of null.
  function lusStop(wijzer, rit, vervoer, hier, stop) {
    var net = wijzer.net, eind = rit.cum[rit.cum.length - 1], vt = rit.voortgang, ver = vooruitM(vervoer), beste = null;
    function kans(van, s1) {   // van = null: nu
      if (!s1) return;
      var via = M.viaStop(wijzer, vervoer, van ? van.punt : hier, stop, s1.punt), voor = 0, uit;
      if (!via) return;
      uit = { doelM: s1.doelM, benen: s1.benen, verM: via.stopM };
      var om = via.meters - (s1.doelM - (van ? van.m : vt)); uit.omM = Math.max(0, om); uit.mistM = Math.max(0, -om);   // een stuk route overslaan is ook niet goed
      if (van) {   // eerst een stuk van de route zelf, vanaf de laatste grens achter je
        voor = van.m - van.van; uit.verM = van.m - vt + via.stopM;
        var lijn = rit.lijn.slice(van.i0, van.i + 1); via.lijn.forEach(function (q) { if (K.afstandM(lijn[lijn.length - 1], q) > 1) lijn.push(q); });
        via = Object.assign({}, via, { lijn: lijn, randen: van.randen.concat(via.randen), delen: [{ randen: van.randen, meters: voor }].concat(via.delen), meters: voor + via.meters, stopM: voor + via.stopM });
      }
      uit.via = via; uit.punten = uit.omM + uit.mistM + WACHT_WEEGT * uit.verM;
      if (!beste || uit.punten < beste.punten - 1) beste = uit;
    }
    var nu = dichtst(rit, stop, vt, vt + ver), laat = dichtst(rit, stop, vt, eind);
    kans(null, pakOp(net, rit, vt + 50) || { doelM: eind, punt: rit.lijn[rit.lijn.length - 1], benen: rit.benen });
    kans(null, pakOp(net, rit, Math.max(vt + 50, nu.meter + 10)));
    var g = grenzen(net, rit), i0 = 0, van0 = 0, eerste = -1, laatste = -1;
    g.forEach(function (x, n) { if (x.m <= vt) { i0 = x.i; van0 = x.m; eerste = x.k; } if (x.m <= laat.meter - 10) laatste = n; });
    if (laatste >= 0 && g[laatste].k > eerste) {
      var alle = []; vakken(net, rit.benen).forEach(function (v) { alle.push(rit.benen[v.been].randen[v.nr]); });
      kans({ m: g[laatste].m, i: g[laatste].i, punt: rit.lijn[g[laatste].i], van: van0, i0: i0, randen: alle.slice(eerste + 1, g[laatste].k + 1) },
        pakOp(net, rit, Math.max(g[laatste].m + 1, laat.meter + 10)) || { doelM: eind, punt: rit.lijn[rit.lijn.length - 1], benen: rit.benen });
    }
    return beste;
  }
  // Hetzelfde pad: de wegvakken ervoor en erna met dezelfde naam en soort, tot `rek` meter van waar je bent. Voor "Mooi pad":
  // een wegvak loopt maar van zijpad tot zijpad, en jij bedoelt het hele pad.
  function zelfdePad(net, benen, meter, rek) {
    var l = vakken(net, benen), hier = wegvakOp(net, benen, meter, 0), r = net.randen, uit = {}, i, n;
    if (!hier) return [];
    for (n = 0; l[n].been !== hier.been || l[n].nr !== hier.nr; n++);
    function past(v) { return r.s[v.e] === r.s[hier.e] && r.n[v.e] === r.n[hier.e]; }
    for (i = n; i < l.length && past(l[i]) && l[i].van <= meter + rek; i++) uit[l[i].id] = 1;
    for (i = n - 1; i >= 0 && past(l[i]) && l[i].tot >= meter - rek; i--) uit[l[i].id] = 1;
    return Object.keys(uit).map(Number);
  }
  // "Hier kon ik niet door": het wegvak waar je op staat (of vlak voor staat) is dicht. De rit gaat verder zonder dat wegvak:
  // terug over het stuk waar je vandaan kwam, en langs een andere weg weer de route op. Komt de route later nog eens over het
  // dichte wegvak, dan gaat hij ook daar omheen. `rit` = { lijn, cum, benen }, `stops` = de plekken waar je nog niet was.
  // Geeft { id, wijzer, lijn, cum, benen, stukken, sm }, of { geweigerd: true } als er geen andere weg is.
  function omDicht(T, wijzer, rit, meter, stops) {
    var v = wegvakOp(wijzer.net, rit.benen, meter, VOOR_STAAN_M);
    if (!v || !wijzer.net.randen.id) return { geweigerd: true };
    var i = 1, c = rit.cum, l = rit.lijn;
    while (i < c.length - 1 && c[i] < meter) i++;
    var t = c[i] > c[i - 1] ? Math.max(0, Math.min(1, (meter - c[i - 1]) / (c[i] - c[i - 1]))) : 0;
    var hier = { lat: l[i - 1].lat + (l[i].lat - l[i - 1].lat) * t, lon: l[i - 1].lon + (l[i].lon - l[i - 1].lon) * t };
    // knippen op precies het wegvak waar je loopt (er ligt soms een ander pad vlak naast)
    var hv = wegvakOp(wijzer.net, rit.benen, meter, 0), mag = new Uint8Array(wijzer.net.randen.a.length);
    mag[hv.e] = 1;
    var h = M.hangAan(wijzer.net, mag, hier);
    if (!h) return { geweigerd: true };
    var net = h.net, r = net.randen, benen = rit.benen, e;
    if (h.geknipt) benen = benen.map(function (b) {
      var uit2 = [];
      b.randen.forEach(function (x) {
        if (x.e !== h.wegvak) uit2.push(x);
        else if (x.r === 't') uit2.push({ e: h.erbij, r: 't' }, { e: x.e, r: 't' });
        else uit2.push({ e: x.e, r: 'h' }, { e: h.erbij, r: 'h' });
      });
      return { randen: uit2, beginM: b.beginM, eindM: b.eindM };
    });
    // het eerste stuk dat nog voor je ligt; alles daarvoor heb je gehad
    var alle = vakken(net, benen), nu = -1;
    alle.forEach(function (x, k) {
      if (begin({ e: x.e, r: benen[x.been].randen[x.nr].r }) !== h.knoop) return;
      if (nu < 0 || Math.abs(x.van - meter) < Math.abs(alle[nu].van - meter)) nu = k;
    });
    if (nu < 0 || Math.abs(alle[nu].van - meter) > 60) return { geweigerd: true, id: v.id };   // je bent aan het eind
    // dicht: het hele wegvak, behalve het deel tussen jou en waar je erop kwam
    var achter = {}, opHet = false;
    // (is het wegvak al geknipt bij je begin of bij een plek, dan gaat alleen het deel dicht waar je op loopt)
    function vanHet(e2) { return e2 === v.e || (h.geknipt && h.wegvak === v.e && e2 === h.erbij); }
    if (nu > 0 && vanHet(alle[nu - 1].e)) { achter[alle[nu - 1].e] = 1; opHet = true; }
    var dicht = new Uint8Array(r.a.length);
    for (e = 0; e < dicht.length; e++) if (vanHet(e) && !achter[e]) dicht[e] = 1;
    if (Array.prototype.indexOf.call(dicht, 1) < 0) return { geweigerd: true, id: v.id, opHet: opHet };   // je staat op het keerpunt: er ligt niets meer voor je
    var f = Array.prototype.slice.call(r.f);
    for (e = 0; e < f.length; e++) if (dicht[e]) f[e] = 0;
    var open = wijzer.zelfde(Object.assign({}, net, { randen: Object.assign({}, r, { f: f }) })), rest = alle.slice(nu);
    function begin(x) { return x.r === 't' ? r.b[x.e] : r.a[x.e]; }
    function eind(x) { return x.r === 't' ? r.a[x.e] : r.b[x.e]; }
    function plek(k) { return { lat: net.knopen.y[k] / 1e5, lon: net.knopen.x[k] / 1e5 }; }
    var rij = rest.map(function (x) { return { e: x.e, r: benen[x.been].randen[x.nr].r, been: x.been }; }), uit = [], z = 0;
    while (z < rij.length) {
      if (!dicht[rij[z].e]) { uit.push(rij[z]); z++; continue; }
      var van = begin(rij[z]), tot = z;
      while (tot + 1 < rij.length && dicht[rij[tot + 1].e]) tot++;
      // weer op de route aan het eind van het dichte stuk; is dat punt anders niet te bereiken, dan verderop
      // (alleen punten waar vanaf hier nog een open weg heen gaat: de wijzer zelf kiest anders het dichtstbijzijnde punt)
      var om = null, naar = tot, kan = bereikbaar(open.graf, van);
      for (; naar < rij.length && !om; naar++) {
        if (eind(rij[naar]) === van) om = { randen: [] };
        else if (kan[eind(rij[naar])]) om = open.opnieuw(plek(van), plek(eind(rij[naar])));
      }
      if (!om) return { geweigerd: true, id: v.id, opHet: opHet };
      var been = rij[naar - 1].been, erbij = om.randen.map(function (x) { return { e: x.e, r: x.r, been: been }; });
      z = naar;
      // even heen en meteen terug op het punt waar je de route weer oppakt: dat stukje valt weg
      while (erbij.length && z < rij.length && rij[z].been === been && !dicht[rij[z].e] && erbij[erbij.length - 1].e === rij[z].e && erbij[erbij.length - 1].r !== rij[z].r) { erbij.pop(); z++; }
      uit = uit.concat(erbij);
    }
    if (!uit.length) return { geweigerd: true, id: v.id, opHet: opHet };
    // de nieuwe lijn, met per stuk waar hij begint en eindigt
    var lijn = [plek(begin(uit[0]))], grens = [0], delen = [];
    uit.forEach(function (x) {
      if (!delen.length || delen[delen.length - 1].been !== x.been) { if (delen.length) grens.push(lijn.length - 1); delen.push({ been: x.been, randen: [] }); }
      delen[delen.length - 1].randen.push({ e: x.e, r: x.r });
      T.lijnVan(net, x.e, x.r).forEach(function (q) { var p = { lat: q[1], lon: q[0] }; if (K.afstandM(lijn[lijn.length - 1], p) > 1) lijn.push(p); });
    });
    grens.push(lijn.length - 1);
    if (lijn.length === 1) lijn.push({ lat: lijn[0].lat, lon: lijn[0].lon });
    var cum = K.cumulatief(lijn), sm = [];
    (stops || []).forEach(function (s) { var o = eersteKeer(lijn, cum, s); if (o.langs || o.afstand <= LANGS_OM_M) sm.push({ id: s.id, meter: o.meter, naastLijn: o.afstand }); });
    sm.sort(function (a, b) { return a.meter - b.meter; });
    return { id: v.id, opHet: opHet, wijzer: open, lijn: lijn, cum: cum, sm: sm,
      benen: delen.map(function (d, k) { return { randen: d.randen, beginM: cum[grens[k]], eindM: cum[grens[k + 1]] }; }),
      stukken: [{ weg: true, lijn: lijn }] };
  }
  // Waar een route over gaat, in een paar korte zinnen (voor van-naar op het loopnet). Alleen wat in de gegevens staat.
  function zonderDruk(net) {
    var f = Array.prototype.slice.call(net.randen.f);
    for (var e = 0; e < f.length; e++) if (net.randen.dr[e] === 3) f[e] = 0;
    return Object.assign({}, net, { randen: Object.assign({}, net.randen, { f: f }) });
  }
  function zonderSnelweg(net) {
    var f = Array.prototype.slice.call(net.randen.f);
    for (var e = 0; e < f.length; e++) if (net.randen.c[e] === 0) f[e] = 0;
    return Object.assign({}, net, { randen: Object.assign({}, net.randen, { f: f }) });
  }
  function overZin(net, randen) {
    if (!isLoopnet(net)) return '';
    var r = net.randen, tot = 0, a = { pad: 0, rustig: 0, water: 0, natuur: 0, onverhard: 0, druk: 0, onbekend: 0 };
    randen.forEach(function (x) {
      var e = x.e, m = r.m[e], s = r.s[e], p = r.p[e], pad = s === SOORT.PAD || s === SOORT.SPOOR || s === SOORT.TRAP;
      tot += m;
      if (pad) a.pad += m; else if (r.dr[e] <= 1) a.rustig += m;
      if (r.dr[e] === 3) a.druk += m;
      if (r.o[e] === 2) a.onverhard += m;
      if (p & BIT.ONBEKEND) a.onbekend += m;
      if (p & BIT.NATUUR) a.natuur += m;
      if (p & (BIT.WATER | BIT.DIJK)) a.water += m;
    });
    if (!tot) return '';
    var d = {}, z;
    Object.keys(a).forEach(function (k) { d[k] = a[k] / tot; });
    z = [overWegen(d)];
    if (a.druk >= 100) z.push(hoofd(meterTekst(a.druk)) + ' gaat over een drukke weg zonder stoep of pad.');
    letOp(a).forEach(function (t) { z.push(t); });
    return z.join(' ');
  }
  function overWegen(a) {
    var z = a.pad >= 0.85 ? 'Bijna helemaal over paden.' : a.pad >= 0.5 ? 'Meer dan de helft over paden.'
      : a.pad + a.rustig >= 0.5 ? (a.pad >= 0.15 ? 'Vooral over paden en rustige wegen.' : 'Vooral over rustige wegen.') : 'Vooral over gewone straten en wegen.';
    return z + (a.water >= 0.5 ? ' Veel langs het water.' : a.natuur >= 0.3 ? ' Een flink stuk door natuur.' : '');
  }
  function letOp(m) {
    var lt = [];
    if (m.onverhard >= 100) lt.push(hoofd(meterTekst(m.onverhard)) + ' is onverhard.');
    if (m.onbekend >= 50) lt.push('Bij ' + meterTekst(m.onbekend) + ' weet ik niet of je er mag komen.');
    return lt;
  }

  // Welke punten je vanaf het begin over de weg haalt.
  function bereikbaar(graf, start) {
    var kan = new Uint8Array(graf.n), rij = [start];
    kan[start] = 1;
    while (rij.length) {
      var u = rij.pop();
      for (var q = graf.begin[u]; q < graf.begin[u + 1]; q++) if (!kan[graf.naar[q]]) { kan[graf.naar[q]] = 1; rij.push(graf.naar[q]); }
    }
    return kan;
  }
  // Zet `mag` uit voor de wegvakken in een hoekje bij het begin: vandaar kom je bijna nergens, of je komt er bijna niet. Vinden we niets beters, dan blijft alles staan.
  function hoekjes(graf, start, mag, ver) {
    var net = graf.net, r = net.randen, n = graf.n, genoeg = Math.min(HOEK_MIN, n / 2), bewaar = Uint8Array.from(mag), beginA = null, van = null, keer, j;
    function tel(s, achter) {
      var gezien = {}, rij = [s], aantal = 1; gezien[s] = 1;
      while (rij.length && aantal < genoeg) {
        var u = rij.pop(), q, v;
        for (q = achter ? beginA[u] : graf.begin[u]; q < (achter ? beginA[u + 1] : graf.begin[u + 1]); q++) { v = achter ? van[q] : graf.naar[q]; if (!gezien[v]) { gezien[v] = 1; aantal++; rij.push(v); } }
      }
      return aantal >= genoeg ? null : gezien;
    }
    for (keer = 0; keer < 12; keer++) {
      var w = M.dichtsteWegvak(net, mag, start, ver);
      if (!w || w.meter > ver) { mag.set(bewaar); return; }
      if (!beginA) {   // de bogen andersom: wie komt hier?
        beginA = new Int32Array(n + 1); van = new Int32Array(graf.rand.length); var plek = new Int32Array(n);
        for (j = 0; j < graf.rand.length; j++) beginA[graf.naar[j] + 1]++;
        for (j = 0; j < n; j++) beginA[j + 1] += beginA[j];
        for (j = 0; j < graf.rand.length; j++) van[beginA[graf.naar[j]] + plek[graf.naar[j]]++] = graf.terug[j] ? r.b[graf.rand[j]] : r.a[graf.rand[j]];
      }
      var hoek = tel(r.a[w.e], false) || tel(r.a[w.e], true) || tel(r.b[w.e], false) || tel(r.b[w.e], true);
      if (!hoek) return;
      for (j = 0; j < r.a.length; j++) if (hoek[r.a[j]] || hoek[r.b[j]]) mag[j] = 0;
    }
    mag.set(bewaar);
  }
  // De wegvakken waar geen andere weg omheen is (haal je er een weg, dan valt het net in twee stukken). Wie daar heen en terug
  // over moet, kan niet anders.
  function bruggen(graf) {
    var n = graf.n, r = graf.net.randen, brug = new Uint8Array(r.a.length), nr = new Int32Array(n).fill(-1), laag = new Int32Array(n), teller = 0;
    var st = [], wijzer = new Int32Array(n), viaRand = new Int32Array(n);
    for (var s = 0; s < n; s++) {
      if (nr[s] >= 0 || graf.begin[s] === graf.begin[s + 1]) continue;
      nr[s] = laag[s] = teller++; wijzer[s] = graf.begin[s]; viaRand[s] = -1; st.push(s);
      while (st.length) {
        var u = st[st.length - 1];
        if (wijzer[u] < graf.begin[u + 1]) {
          var q = wijzer[u]++, v = graf.naar[q], e = graf.rand[q];
          if (e === viaRand[u]) continue;
          if (nr[v] < 0) { nr[v] = laag[v] = teller++; wijzer[v] = graf.begin[v]; viaRand[v] = e; st.push(v); }
          else if (nr[v] < laag[u]) laag[u] = nr[v];
        } else {
          st.pop();
          if (st.length) {
            var o = st[st.length - 1];
            if (laag[u] < laag[o]) laag[o] = laag[u];
            if (laag[u] > nr[o]) brug[viaRand[u]] = 1;
          }
        }
      }
    }
    return brug;
  }

  // 678/610: de bekende paden en de nummers op de bordjes, in de volgorde waarin je ze tegenkomt. Alleen wat op de kaart staat.
  function bekend(net, benen) {
    var r = net.randen, per = {}, bord = [], z = [];
    if (!r.rp) return z;
    benen.forEach(function (b) { b.randen.forEach(function (x) {
      if (r.rp[x.e]) per[r.rp[x.e]] = (per[r.rp[x.e]] || 0) + r.m[x.e];
      var n = (net.kp || {})[x.r === 't' ? r.a[x.e] : r.b[x.e]]; if (n && bord.indexOf(n) < 0) bord.push(n);
    }); });
    Object.keys(per).filter(function (k) { return per[k] >= BEKEND_M; }).sort(function (a, b) { return per[b] - per[a]; }).slice(0, 2).forEach(function (k) { z.push(hoofd(meterTekst(per[k])) + ' over een bekend pad: ' + net.paden[k - 1] + '.'); });
    if (bord.length === 1) z.push('Je komt langs wandelknooppunt ' + bord[0] + '.');
    else if (bord.length) z.push('Je komt langs wandelknooppunt ' + bord.slice(0, BORDJES).join(', ').replace(/, (\d+)$/, ' en $1') + (bord.length > BORDJES ? ', en nog meer' : '') + '.');
    return z;
  }
  // ---- de zin: kort, gewoon, en alleen wat in de gegevens staat
  function procent(deel) { return Math.round(deel * 100) + ' procent'; }
  function meterTekst(m) { return m >= 950 ? M.km(m) : Math.max(50, Math.round(m / 50) * 50) + ' meter'; }
  function hoofd(t) { return t.replace(/^./, function (c) { return c.toUpperCase(); }); }
  // Geeft { zin, let, verhalen }: de korte zin (hoe rond, hoe lang, over wat voor wegen), de dingen om op te letten (elk een
  // eigen zin, alleen als ze gelden) en de zin over de plekken.
  function zinnen(v, loopnet, vervoer, laag) {
    var a = v.aandelen, d = v.dubbelDeel, werk = vervoer === 'wandelen' ? 'loop' : 'rijd';
    var z = (v.heenTerug ? 'Heen en terug' : d < ROND ? 'Rond' : d < BIJNA_ROND ? 'Bijna rond' : d >= HELEMAAL ? 'Heen en terug over dezelfde weg' : 'Deels heen en terug') + ': ' + M.km(v.meters) + ', ongeveer ' + M.tijd(v.minuten) + '.', lt = [];
    if (loopnet) z += ' ' + overWegen(a);
    if (v.langer) lt.push((v.opKm ? 'Dit is ' + meterTekst(v.extraM) + ' langer dan je vroeg.' : 'Dit duurt ' + M.tijd(v.extraMinuten) + ' langer dan je vroeg.') + (v.langerOmdat === 'punten' ? ' Dat komt door de punten die je koos.' : v.langerOmdat === 'dubbel' ? ' Daarvoor ' + werk + ' je veel minder stukken twee keer.' : ' Een rondje dat beter past vond ik hier niet.'));
    if (v.korter) lt.push('Korter dan je vroeg. ' + (v.opKm ? 'Een langer rondje dat past vond ik hier niet.' : 'Een groter rondje dat in je tijd past vond ik hier niet.'));
    if (v.heenTerug) lt.push('Je ' + werk + 't dezelfde weg terug.' + (v.keus ? '' : v.opKm ? ' Een rondje van die lengte vond ik hier niet.' : ' Een rondje dat je tijd vult vond ik hier niet.'));
    else if (d >= HELEMAAL) lt.push('Je ' + werk + 't dezelfde weg terug.');
    else if (d >= ROND) {
      var vast = v.dubbelM > 0 && v.dubbelVastM / v.dubbelM >= 0.8;
      lt.push(hoofd(meterTekst(v.dubbelM)) + ' ' + werk + ' je twee keer' + (vast ? ': daar is maar een weg.' : d >= BIJNA_ROND ? '. Een andere weg is er niet, of die is veel verder om.' : '.'));
    }
    if (v.naastM >= 150) lt.push(hoofd(meterTekst(v.naastM)) + ' ' + werk + ' je vlak naast een stuk waar je al was.');
    var druk = loopnet ? v.meterVan.druk : 0, erg = druk > DRUK_ZEG_M || (druk >= 100 && druk >= v.meters * DRUK_ZEG_DEEL);
    if (loopnet) lt = lt.concat(letOp(v.meterVan));
    if (laag) {   // de fiets: eerst wat op de bordjes staat, en eerlijk hoeveel er langs een drukke weg gaat
      var lz = M.langsZinnen({ meters: v.meters, netM: v.meterVan.route, drukM: v.meterVan.druk, natuurM: 0, dijkM: 0 });
      z += ' ' + lz[1]; if (/^Je rijdt/.test(lz[0])) z += ' ' + lz[0]; else lt.push(lz[0]);
    }
    if (druk >= 100 && !erg) lt.push(hoofd(meterTekst(druk)) + ' gaat over een drukke weg.');
    var vh = v.verhalen ? (v.verhalen === 1 ? '1 plek met een verhaal.' : v.verhalen + ' plekken met een verhaal.') : v.plekken.length ? (v.plekken.length === 1 ? '1 plek' : v.plekken.length + ' plekken') + ' onderweg, nog zonder verhaal.' : 'Onderweg geen plek met een verhaal.';
    return { zin: z, let: lt, verhalen: vh, waarschuwing: erg ? 'Let op: ' + meterTekst(druk) + ' gaat over een drukke weg zonder stoep of pad.' : '' };
  }
  var R = { zoeker: zoeker, voorstellen: function (T, net, invoer) { var z = zoeker(T, net, invoer && invoer.vervoer); return z ? z.voorstellen(invoer) : weiger(invoer && invoer.vervoer === 'boot' ? 'Varen kan hier niet: een vaarroute rekenen we nooit zelf uit.' : 'Voor dit vervoer maak ik geen rondje.'); },
    factor: factor, metEigen: metEigen, sleutelVan: sleutelVan, vakken: vakken, wegvakOp: wegvakOp, grenzen: grenzen, pakOp: pakOp, lusTerug: lusTerug, lusStop: lusStop, dichtst: dichtst, zelfdePad: zelfdePad, omDicht: omDicht, overZin: overZin, zonderDruk: zonderDruk, bekend: bekend, STRENG_VUL: STRENG_VUL, bruggen: bruggen, eersteKeer: eersteKeer, zinnen: zinnen, isLoopnet: isLoopnet, KOSTEN: KOSTEN, RICHTINGEN: RICHTINGEN, SOORT: SOORT, BIT: BIT,
    HELEMAAL: HELEMAAL, DUBBEL_ZWAAR: DUBBEL_ZWAAR, LANGER_MAX: LANGER_MAX, TEGENKOMEN_M: TEGENKOMEN_M, ANDERS_RUIM: ANDERS_RUIM, VIA_VER_KM: VIA_VER_KM, minutenVan: minutenVan };
  if (node) module.exports = R; else wortel.LRRondjes = R;
})(this);
