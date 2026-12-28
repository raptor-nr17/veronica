// Luisterroute (proef): de rekenkern van het startscherm. Geen scherm, geen netwerk, geen opslag, geen klok -- los te toetsen.
(function (wortel) {
  'use strict';
  var R = 6371000;
  function afstandM(a, b) {
    var r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2)
      + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  // De plaats die het dichtst bij je is, met de afstand. Geen plaatsen = null.
  function dichtstbij(plek, plaatsen) {
    var beste = null;
    (plaatsen || []).forEach(function (p) {
      var m = afstandM(plek, p);
      if (!beste || m < beste.meter) beste = { plaats: p, meter: m };
    });
    return beste;
  }
  // "op 350 meter" / "op 2,4 km". Afgerond, zodat het geen schijnprecisie belooft.
  function afstandTekst(m) {
    if (!(m >= 0)) return '';
    if (m < 1000) return 'op ' + Math.max(10, Math.round(m / 10) * 10) + ' meter';
    var km = m / 1000;
    return 'op ' + (km < 10 ? km.toFixed(1).replace('.', ',') : String(Math.round(km))) + ' km';
  }
  // Een zin voor "Wat is hier?". Verder dan 30 km = we zeggen eerlijk dat de gids hier (nog) niets kent.
  var VER_WEG_M = 30000;
  function hierZin(beste) {
    if (!beste) return 'De gids kent nog geen plaatsen.';
    if (beste.meter > VER_WEG_M) return 'Hier kent de gids nog niets. De dichtstbijzijnde plaats is ' + beste.plaats.naam + ', ' + afstandTekst(beste.meter) + '.';
    if (beste.meter < 1000) return 'Je bent in of bij ' + beste.plaats.naam + '.';
    return 'Het dichtstbij is ' + beste.plaats.naam + ', ' + afstandTekst(beste.meter) + '.';
  }
  // 678/599: de stippen op de kaart van "Wat is hier?". Een plek per groep verhalen: hoort hetzelfde verhaal bij een tweede stop op dezelfde plek
  // (678/557), dan staat er een stip. `mag(s, v)` zegt of je dat verhaal nog wilt horen.
  function kaartPunten(stops, mag) {
    var gezien = {};
    return stops.map(function (s) {
      var l = (s.verhalen || []).filter(function (v) { var k = sleutelBij(s, v); if (gezien[k] || !mag(s, v)) return false; gezien[k] = 1; return true; });
      return { stop: s, verhalen: l };
    }).filter(function (p) { return p.verhalen.length && p.stop.lat != null && p.stop.lon != null; });
  }
  function verhalenTekst(n) { return n === 1 ? '1 verhaal' : n + ' verhalen'; }

  // De namen van de plekken in EEN rit, voor het scherm. De streep met spaties is een schermetiket ("Noorderdijk —
  // schapenweide"): normaal tonen we alleen de naam ervoor. Staan er in dezelfde rit twee plekken met dezelfde naam, dan
  // zou de lijst twee keer hetzelfde zeggen. Dan komt het etiket erbij, en zonder etiket "(tweede plek)". De stem zegt
  // altijd alleen de naam.
  var RANG = ['', '', 'tweede', 'derde', 'vierde', 'vijfde'];
  // 678/626: "Molkwerum wandel" en "Stavoren (Start W4)" zijn namen voor de maker, niet voor een bezoeker
  function kortNaam(s) { return String(s.naam || s.id).split(' — ')[0].replace(/ wandel$/, ''); }
  function gewoonEtiket(e) { return /^start\b/i.test(e) ? 'begin' : /^finish\b/i.test(e) ? 'eind' : /^wandel$/i.test(e) ? '' : e; }
  function ritNamen(stops) {
    var uit = {}, groep = {}, volg = [];
    (stops || []).forEach(function (s) {
      if (uit[s.id] !== undefined) return;   // dezelfde plek twee keer in de rit = een naam
      uit[s.id] = '';
      var k = kortNaam(s);
      if (!groep[k]) { groep[k] = []; volg.push(k); }
      groep[k].push(s);
    });
    volg.forEach(function (k) {
      var g = groep[k];
      if (g.length === 1) { uit[g[0].id] = k; return; }
      var etiket = g.map(function (s) { return s.etiket || String(s.naam || '').split(' — ').slice(1).join(' — ').trim(); }).map(gewoonEtiket);
      var nr = 0;
      g.forEach(function (s, i) {
        var e = etiket[i];
        if (e && etiket.filter(function (x) { return x === e; }).length === 1) { uit[s.id] = k + ' (' + e + ')'; return; }
        nr++;
        uit[s.id] = nr === 1 ? k : k + ' (' + (RANG[nr] ? RANG[nr] + ' plek' : 'plek ' + nr) + ')';
      });
    });
    return uit;
  }

  // De eerlijke zin op het startscherm: hoeveel verhalen er echt klinken (alleen met een bron) en bij welke routes.
  // 678/557: een verhaal uit een gelezen bron kan bij meer stops op dezelfde plek klinken. Het draagt dan de stop waar het
  // vandaan komt (v.stop); de sleutel is dus overal dezelfde, en tellen doen we per sleutel.
  function sleutelBij(s, v) { return verhaalSleutel(v.stop || s.id, v.nr); }
  function aantalVerhalen(stops) {
    var gezien = {}, n = 0;
    (stops || []).forEach(function (s) {
      (s.verhalen || []).forEach(function (v) {
        if (!v.bron || !v.bron.length) return;
        var k = sleutelBij(s, v);
        if (!gezien[k]) { gezien[k] = true; n++; }
      });
    });
    return n;
  }
  // 678/575: op een plek met veel verhalen klinken er hoogstens TWEE per rit; de volgende keer komen de andere. Gekozen wordt
  // wat dit toestel het minst hoorde (`gehoord`: { sleutel: keer }), in de volgorde van de lijst. Geen toeval, geen klok.
  var PER_BEZOEK = 2;
  function perBezoek(lijst, sleutel, gehoord) {
    if (lijst.length <= PER_BEZOEK) return lijst.slice();
    var tel = lijst.map(function (v, i) { return { i: i, n: Number((gehoord || {})[sleutel(v)]) || 0 }; });
    tel.sort(function (a, b) { return a.n - b.n || a.i - b.i; });
    return tel.slice(0, PER_BEZOEK).map(function (x) { return x.i; }).sort(function (a, b) { return a - b; }).map(function (i) { return lijst[i]; });
  }
  // `hoort(code)` (678/561): met een voertuig gekozen noemt de zin alleen de routes van dat voertuig. Het aantal blijft
  // het hele aantal: de plaatsen, een rondje en van-naar gebruiken alle verhalen. `naam(code)` (678/573): de naam van de
  // route zoals een bezoeker hem in de lijst ziet; een code als "F1" zegt hem niets.
  function opsom(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' en ' + l[l.length - 1]; }
  function proefZin(stops, hoort, naam) {
    var n = aantalVerhalen(stops), routes = [];
    (stops || []).forEach(function (s) {
      var k = (s.verhalen || []).filter(function (v) { return v.bron && v.bron.length; }).length;
      if (!k) return;
      if (routes.indexOf(s.route) < 0) routes.push(s.route);
    });
    if (!n) return 'Dit is een proefversie: er zit nu nog geen verhaal in.';
    routes.sort();
    if (hoort) {
      routes = routes.filter(hoort);
      return 'Dit is een proefversie: er ' + (n === 1 ? 'zit' : 'zitten') + ' nu ' + verhalenTekst(n) + ' in. '
        + (routes.length > 3 ? 'Je hoort ze op ' + routes.length + ' vaste routes en onderweg bij \u201cVan \u2026 naar \u2026\u201d.'
          : routes.length ? 'Je hoort ze op ' + (routes.length === 1 ? 'de vaste route ' : 'de vaste routes ') + opsom(routes.map(function (c) { return '\u201c' + ((naam && naam(c)) || c) + '\u201d'; })) + '.' : 'Op de vaste routes hier nog niet.');
    }
    var waar = routes.length === 1 ? 'bij route ' + routes[0]
      : 'bij de routes ' + routes.slice(0, -1).join(', ') + ' en ' + routes[routes.length - 1];
    return 'Dit is een proefversie: er ' + (n === 1 ? 'zit' : 'zitten') + ' nu ' + verhalenTekst(n) + ' in, ' + waar + '.';
  }

  // ---- Stap 3: een route afspelen. Alles hieronder rekent alleen (geen scherm, geen klok): de app geeft de plek, de kern
  // zegt waar je op de lijn bent, welke stop de volgende is en of je er bent. Een route die over zichzelf heen loopt (W4
  // begint en eindigt op dezelfde plek) wordt goed gevolgd doordat de kern VOORUIT zoekt vanaf wat je al gehaald hebt.
  //
  // Een stop is "bereikt" binnen STOP_M: dezelfde 30 meter die de gewone gids bij het starten van een wandelroute belooft
  // ("Audio meldt u binnen 30 meter van elke stop"). Ben je er al VOORBIJ_M langs de lijn voorbij zonder hem te halen (een
  // gat in het signaal), dan wordt hij stil afgevinkt: de les van de gewone gids (86), anders zwijgt elke volgende stop.
  // Verder dan VAN_DE_ROUTE_M van de lijn = van de route af.
  var STOP_M = 30, NAAST_MAX_M = 150, VOORBIJ_M = 60, VAN_DE_ROUTE_M = 60, ZOEK_TERUG_M = 100, ZOEK_VOORUIT_M = 1500, SPRING_M = 300;
  function xy(p, ref) {   // meters in een plat vlak rond ref (ruim nauwkeurig genoeg binnen een route)
    var r = Math.PI / 180;
    return { x: (p.lon - ref.lon) * r * R * Math.cos(ref.lat * r), y: (p.lat - ref.lat) * r * R };
  }
  function cumulatief(lijn) {
    var c = [0];
    for (var i = 1; i < lijn.length; i++) c.push(c[i - 1] + afstandM(lijn[i - 1], lijn[i]));
    return c;
  }
  // De plek op de lijn: { meter (langs de lijn), afstand (tot de lijn), i (begin van het stuk) }. Gezocht tussen
  // vanaf - ZOEK_TERUG_M en vanaf + ZOEK_VOORUIT_M; vindt hij daar niets binnen VAN_DE_ROUTE_M, dan over de hele lijn.
  // `eersteM` (alleen voor een route op maat, die vaak heen en terug over DEZELFDE weg gaat): is de lijn op meer plaatsen
  // bijna even dichtbij (binnen eersteM), dan telt de eerste. Anders springt een paar meter ruis je naar de terugweg en
  // worden de plekken daartussen stil afgevinkt.
  var DICHTER_M = 0.01, ACHTER_M = 25, LOS_OP_M = 20;
  function opLijn(lijn, cum, plek, vanaf, eersteM, hoogstensM, los) {
    function zoek(van, tot) {
      var beste = null, alle = [];
      for (var i = 0; i < lijn.length - 1; i++) {
        if (cum[i + 1] < van || cum[i] > tot) continue;
        var a = xy(lijn[i], plek), b = xy(lijn[i + 1], plek);
        var dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
        // 678/850: een lang stuk dat maar deels binnen de grenzen ligt telt ook maar deels. Eerst telde het helemaal mee: een paar meter ruis zette je dan op een
        // heen-en-weer ver voorbij het keerpunt, en het verhaal daar verviel stil.
        var lang = cum[i + 1] - cum[i], t0 = lang > 0 ? Math.max(0, (van - cum[i]) / lang) : 0, t1 = lang > 0 ? Math.min(1, (tot - cum[i]) / lang) : 1;
        var t = l2 > 0 ? Math.max(t0, Math.min(t1, -(a.x * dx + a.y * dy) / l2)) : 0;
        var px = a.x + t * dx, py = a.y + t * dy, d = Math.sqrt(px * px + py * py);
        var o = { meter: cum[i] + t * (cum[i + 1] - cum[i]), afstand: d, i: i };
        if (eersteM > 0) alle.push(o);
        if (!beste || d < beste.afstand) beste = o;
      }
      // 678/565: van de plaatsen die even dichtbij zijn telt de eerste die NIET achter je ligt. Voor een keerpunt is dat de
      // heenweg (de terugweg komt later op de lijn), erna de terugweg. Daarvoor telde na het keren nog honderd meter lang de
      // heenweg: de voortgang stond stil en een afslag vlak na het keerpunt kwam te laat.
      // "Achter je" is ruim genomen (25 meter, of zo ver als je plek onzeker is): wie stilstaat bij een verhaal en wiens plek
      // een eind terug schiet, mag niet naar de terugweg springen. Dan zouden de plekken daartussen stil vervallen.
      var eerste = -1, achter = Math.max(ACHTER_M, plek.nauwkeurig > 0 ? plek.nauwkeurig : 0);
      for (var q = 0; q < alle.length; q++) {
        if (alle[q].afstand > beste.afstand + eersteM) continue;
        if (eerste < 0) eerste = q;
        if (alle[q].meter >= van0 - achter) { eerste = q; break; }
      }
      for (var n = Math.max(0, eerste); n < alle.length; n++) {
        if (alle[n].afstand > beste.afstand + eersteM) continue;
        // 678/565: alleen doorschuiven als het volgende stuk ECHT dichterbij is (een centimeter). Op een keerpunt liggen heen
        // en terug op dezelfde meters; met "even dichtbij" sprong je door afrondingsruis al veertig meter voor het keerpunt naar
        // de terugweg, en dan werd het keren nooit gezegd.
        while (n + 1 < alle.length && alle[n + 1].afstand < alle[n].afstand - DICHTER_M) n++;
        return alle[n];
      }
      return beste;
    }
    var v = vanaf > 0 ? vanaf : 0, van0 = v;
    if (hoogstensM > 0) return zoek(v - ZOEK_TERUG_M, v + hoogstensM);   // 678/573: alleen het stuk waar je nu kunt zijn
    var raak = zoek(v - ZOEK_TERUG_M, v + ZOEK_VOORUIT_M);
    if (raak && raak.afstand <= VAN_DE_ROUTE_M) return raak;
    // Op maat liggen begin en eind vlak bij elkaar: wie bij het begin even naast de lijn staat, mag niet naar het eind springen
    // (dan is alles in een keer voorbij). Pas als je echt ergens anders bent zoeken we over de hele lijn.
    // 678/629: `los` = een rit die we niet opnieuw kunnen uitrekenen (na herladen). Loop je dan op een later stuk, dan is dat waar je bent. Niet naar het
    // eind vanaf het begin.
    var mag = los && (v > SPRING_M || !(raak && raak.afstand <= SPRING_M)), dicht = eersteM > 0 && raak && raak.afstand <= SPRING_M;
    if (dicht && !mag) return raak;
    var overal = zoek(-Infinity, Infinity);
    if (dicht) return overal.afstand <= LOS_OP_M ? overal : raak;
    return raak && raak.afstand <= overal.afstand ? raak : overal;
  }
  // 678/767: welke stukken van de lijn binnen `binnenM` meter van je plek lopen jouw kant op (`mee`), en welke tegen je in (`tegen`)? In meters langs de lijn.
  // Een stuk dat er schuin of dwars op staat zegt niets: een bocht, of een kruising.
  function richtingen(lijn, cum, plek, koers, binnenM) {
    var uit = { mee: [], tegen: [] };
    for (var i = 0; i < lijn.length - 1; i++) {
      var a = xy(lijn[i], plek), b = xy(lijn[i + 1], plek), dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
      if (!(l2 > 0.01)) continue;
      var t = Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / l2)), px = a.x + t * dx, py = a.y + t * dy;
      if (px * px + py * py > binnenM * binnenM) continue;
      var d = Math.abs(Math.atan2(dx, dy) * 180 / Math.PI - koers) % 360; if (d > 180) d = 360 - d;
      if (d <= 55) uit.mee.push(cum[i] + t * (cum[i + 1] - cum[i])); else if (d >= 125) uit.tegen.push(cum[i] + t * (cum[i + 1] - cum[i]));
    }
    return uit;
  }
  // Waar elke stop langs de lijn ligt. De volgorde in de gids is NIET precies de looprichting (op W4 staat de bunker na de
  // vuurtoren, terwijl je hem eerst passeert), maar wel ruwweg: de finish van een rondje komt na de start. Daarom wordt elke
  // stop gezocht vanaf de vorige min STOP_TERUG_M, en ligt hij daar verder dan VAN_DE_ROUTE_M vandaan terwijl de lijn elders
  // wel langs komt, dan telt die plek. De app speelt de stops af in de volgorde van de LIJN (`meter`), niet van de lijst.
  var STOP_TERUG_M = 1000;
  // Een rondje: de lijn van de gids houdt soms vlak voor het beginpunt op (W4: 68 meter), terwijl de finish OP het beginpunt
  // staat. Liggen begin en eind binnen SLUIT_M, dan sluit de kern de lijn met dat laatste stukje -- anders valt de finish
  // terug op meter 0 en klinkt hij nooit.
  var SLUIT_M = 150;
  function lijnVan(paren) {
    var l = (paren || []).map(function (p) { return Array.isArray(p) ? { lat: p[0], lon: p[1] } : { lat: p.lat, lon: p.lon }; });
    if (l.length > 2 && afstandM(l[0], l[l.length - 1]) > 1 && afstandM(l[0], l[l.length - 1]) <= SLUIT_M) l.push({ lat: l[0].lat, lon: l[0].lon });
    return l;
  }
  function stopMeters(lijn, cum, stops) {
    var vanaf = 0;
    return stops.map(function (s) {
      var o = opLijn(lijn, cum, s, Math.max(0, vanaf - STOP_TERUG_M) + ZOEK_TERUG_M);
      var raak = zoekVanaf(lijn, cum, s, Math.max(0, vanaf - STOP_TERUG_M));
      if (raak && raak.afstand <= VAN_DE_ROUTE_M) o = raak;
      vanaf = o.meter;
      return { id: s.id, meter: o.meter, naastLijn: o.afstand };
    });
  }
  function zoekVanaf(lijn, cum, plek, van) {   // de dichtste plek op de lijn vanaf `van` tot het eind
    var beste = null;
    for (var i = 0; i < lijn.length - 1; i++) {
      if (cum[i + 1] < van) continue;
      var o = opLijn(lijn.slice(i, i + 2), [cum[i], cum[i + 1]], plek, cum[i]);
      if (!beste || o.afstand < beste.afstand) beste = { meter: o.meter, afstand: o.afstand, i: i };
    }
    return beste;
  }
  // 678/573: JE KUNT NIET VERDER ZIJN DAN JE IN DIE TIJD KON KOMEN. Een telefoon zit er zo tien meter naast, en waar de weg
  // terug dezelfde is (of een later stuk vlak langs dit stuk loopt) ligt dat latere stuk dan net zo dichtbij. Zonder grens
  // sprong de rit honderden meters vooruit: de plekken ertussen vervielen stil, en daarna was je "van de route af".
  // `verM` = hoe ver je sinds de vorige goede plek hoogstens gekomen kunt zijn (de app rekent dat uit met verVan()).
  // Ligt de beste plaats verder dan dat, dan blijf je op het stuk waar je was. Alleen als je daar echt niet meer kunt zijn
  // (SPRONG_KEREN plekken achter elkaar duidelijk dichter bij het latere stuk) geloven we de sprong: je nam een kortere weg.
  var SPRONG_KEREN = 10, RUIS_M = 15, VER_VAST_M = 50;
  function verVan(seconden, snelheid, gewoon, nauwkeurig) {   // `gewoon` = hoe hard je met dit vervoer ongeveer gaat (m/s)
    var v = Math.max(gewoon > 0 ? gewoon : 1.25, snelheid > 0 ? snelheid : 0);
    return VER_VAST_M + (nauwkeurig > 0 ? Math.min(nauwkeurig, 50) : 0) + 2 * v * Math.max(0, seconden || 0);
  }
  // Geeft { o (de plaats op de lijn), sprong (hoeveel plekken achter elkaar op een sprong wijzen), wacht (nog niet geloofd) }.
  function volgLijn(lijn, cum, plek, voortgang, eersteM, verM, sprong, los) {
    var o = opLijn(lijn, cum, plek, voortgang, eersteM, 0, los);
    if (!(verM > 0) || o.afstand > VAN_DE_ROUTE_M || o.meter <= voortgang + verM) return { o: o, sprong: 0, wacht: false };
    var hier = opLijn(lijn, cum, plek, voortgang, eersteM, verM), ruis = Math.max(RUIS_M, plek.nauwkeurig > 0 ? plek.nauwkeurig : 0);
    if (hier && hier.afstand <= VAN_DE_ROUTE_M && hier.afstand <= o.afstand + ruis) return { o: hier, sprong: 0, wacht: false };
    var n = (sprong || 0) + 1;
    if (n >= SPRONG_KEREN) return { o: o, sprong: 0, wacht: false };
    return { o: hier && hier.afstand <= VAN_DE_ROUTE_M ? hier : { meter: voortgang, afstand: o.afstand, i: o.i }, sprong: n, wacht: true, elders: !(hier && hier.afstand <= VAN_DE_ROUTE_M) };   // `elders` (678/790): bij het stuk waar je was ben je niet meer
  }
  // 678/621: een verhaal begint iets VOOR de plek, gerekend in tijd: in de auto tien tellen van tevoren, op de fiets en te voet
  // vijf, met een ondergrens en een bovengrens in meters. Varen, bus, trein en de veerpont: niet vooraf.
  var VOORAF_VERHAAL = { auto: { s: 10, min: 60, max: 350 }, fietsen: { s: 5, min: 30, max: 80 }, wandelen: { s: 5, min: 30, max: 45 } };
  function voorM(vervoer, snelheid) {
    var v = VOORAF_VERHAAL[vervoer];
    if (!v) return STOP_M;
    return Math.round(Math.max(v.min, Math.min(v.max, (snelheid > 0 && snelheid < 70 ? snelheid : 0) * v.s)));
  }
  // 678/703: een plek "bij benadering" of zonder goede ontvangst ligt zomaar een kilometer verder. Die telt niet: niet voor de
  // voortgang, niet voor stops en niet voor afslagen.
  var GROF_M = 100;
  function grof(plek) { return !!plek && plek.nauwkeurig > GROF_M; }
  // Een stap verder: geeft { voortgang, afstand, vanRoute, bereikt: [id], voorbij: [id], volgende: {id, meter} | null }.
  // `gehad` is een object { id: true } dat de app bewaart; de kern verandert het niet.
  // `verM` en `sprong` (678/573): zie volgLijn(). Zonder verM geldt er geen grens.
  function stap(lijn, cum, sm, stops, plek, voortgang, gehad, eersteM, verM, sprong, voor, los) {
    if (grof(plek)) return { voortgang: voortgang, afstand: 0, vanRoute: false, bereikt: [], voorbij: [], volgende: null, sprong: sprong, grof: true };
    var w = volgLijn(lijn, cum, plek, voortgang, eersteM, verM, sprong, los), o = w.o;
    var vanRoute = o.afstand > VAN_DE_ROUTE_M;
    // Van de route af schuift de voortgang niet op (anders vinkt een uitstapje stops af die je niet zag).
    var nieuw = vanRoute ? voortgang : Math.max(voortgang, o.meter);
    var bereikt = [], voorbij = [];
    for (var i = 0; i < sm.length; i++) {
      var id = sm[i].id;
      if (gehad[id]) continue;
      // 678/712: het verhaal van je bestemming hoort bij het EIND van de lijn, ook als de plek zelf verder weg staat
      if (stops[i].eind) { if (!vanRoute && nieuw >= sm[i].meter - STOP_M) bereikt.push(id); continue; }
      var d = afstandM(plek, stops[i]), langs = Math.abs(sm[i].meter - nieuw);
      if (d <= STOP_M && langs <= ZOEK_VOORUIT_M) { bereikt.push(id); continue; }
      // 678/621: alleen een plek met een verhaal gaat eerder af, gemeten LANGS DE LIJN en alleen vooruit. Een eigen punt of
      // een tussenstop heeft geen verhaal: daar ben je pas als je er bent.
      var vooruit = sm[i].meter - nieuw;
      if (voor > STOP_M && !vanRoute && vooruit >= 0 && vooruit <= voor && sm[i].naastLijn <= NAAST_MAX_M && d <= sm[i].naastLijn + voor + STOP_M
        && stops[i].verhalen && stops[i].verhalen.length) { bereikt.push(id); continue; }
      // Een stop NAAST de lijn (de vuurtoren van W4 staat 81 meter van het pad): bereikt op het punt van de lijn waar je er
      // het dichtst langs komt, als hij niet verder dan NAAST_MAX_M van de lijn staat. Verder weg is geen stop van deze route.
      // 678/637: ook voor een stop die net binnen de dertig meter naast de lijn staat: op de fiets sla je hem anders over tussen twee plekken van de telefoon.
      if (!vanRoute && sm[i].naastLijn <= NAAST_MAX_M && langs <= STOP_M && d <= sm[i].naastLijn + STOP_M) { bereikt.push(id); continue; }
      // 678/850: vlak bij een keerpunt schuift een paar meter ruis je in een keer over de plek heen. Sta je er nog dichtbij, dan ben je er; niet stil afvinken.
      if (!vanRoute && sm[i].naastLijn <= NAAST_MAX_M && voortgang <= sm[i].meter && nieuw > sm[i].meter && d <= sm[i].naastLijn + VOORBIJ_M) { bereikt.push(id); continue; }
      if (!vanRoute && nieuw > sm[i].meter + VOORBIJ_M) voorbij.push(id);
    }
    var volgende = null;
    for (var j = 0; j < sm.length; j++) {   // de eerstvolgende LANGS DE LIJN, niet in de volgorde van de lijst
      var k = sm[j].id;
      if (gehad[k] || bereikt.indexOf(k) >= 0 || voorbij.indexOf(k) >= 0) continue;
      if (!volgende || sm[j].meter < volgende.langs) volgende = { id: k, langs: sm[j].meter };
    }
    if (volgende) volgende = { id: volgende.id, meter: Math.max(0, volgende.langs - nieuw) };
    return { voortgang: nieuw, afstand: o.afstand, vanRoute: vanRoute, bereikt: bereikt, voorbij: voorbij, volgende: volgende, sprong: w.sprong, elders: !!w.elders, meter: o.meter };   // `meter`: waar je nu bij de lijn bent, ook als dat achter je voortgang ligt
  }
  // ---- Stap 4: de vaste opbouw van een plaats- en een routepagina. Altijd dezelfde vakken in dezelfde volgorde:
  //   1 foto en tip (leeg = het vak is er niet), 2 maker en maand, 3 de verhalen met hun bron, 4 praktisch, 5 de bronnen.
  // De kern maakt alleen het model; het scherm staat in app.js. Niets wordt aangevuld: een verhaal zonder bron staat er niet,
  // en wat bij Praktisch niet uit een bron komt heet "nog niet bekend".
  var PRAKTISCH = [['parkeren', 'Parkeren'], ['toilet', 'Toilet'], ['seizoen', 'Seizoen'], ['ondergrond', 'Ondergrond']];
  var ONBEKEND = 'nog niet bekend';
  var MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  function maandTekst(m) {   // "2026-12" -> "december 2026"; iets anders = geen datum (liever geen dan een verzonnen)
    var x = /^(\d{4})-(\d{2})$/.exec(String(m || ''));
    if (!x || +x[2] < 1 || +x[2] > 12) return '';
    return MAANDEN[+x[2] - 1] + ' ' + x[1];
  }
  function plekNaam(s) { return String(s.naam || s.id).split(' — ')[0].trim(); }   // de streep met spaties is een schermetiket
  function verhaalSleutel(stop, nr) { return stop + '#' + nr; }
  function tellingZin(n, zonder) {
    var a = n ? verhalenTekst(n) + ' met een bron.' : 'Hier staat nog geen verhaal met een bron.';
    if (!zonder) return a;
    return a + ' Bij ' + zonder + (zonder === 1 ? ' plek' : ' plekken') + ' wacht het verhaal nog op een bron.';
  }
  // soort: 'r' (route) of 'd' (plaats). ding: { naam, stops: [id] }. extra: { maand, tip, foto, praktisch } uit de bouw.
  // gemeld: { "stop#nr": keuze } -- wat de bezoeker hier als fout meldde, telt niet mee en klinkt niet.
  // ---- Stap 5: de stem. Een verhaal klinkt met een VAST audiobestand als de bouw er een aan koppelde (zelfde stop, zelfde
  // gesproken tekst); anders leest de telefoon het voor. `stem` is het blok uit data.json: { verhalen: { "<stop>#<nr>":
  // { vast: "<bestand>.m4a", spreek: "<tekst voor de telefoonstem>" } }, stemmen: [{ stem, licentie }], kb }.
  // Een bestandsnaam die geen eenvoudige .m4a is wordt hier nog een keer geweigerd: de app vraagt nooit een ander pad op.
  var AUDIO_MAP = 'audio/', AUDIO_RE = /^[a-z0-9][a-z0-9_-]*\.m4a$/;
  function stemPlan(stem, sleutel, tekst) {
    var e = (stem && stem.verhalen && stem.verhalen[sleutel]) || {};
    return { vast: e.vast && AUDIO_RE.test(e.vast) ? AUDIO_MAP + e.vast : null, tekst: e.spreek || tekst || '' };
  }
  // ---- 678/565: een verhaal dat even stopt voor een afslag gaat verder bij het BEGIN VAN DE ZIN waar het was.
  // `teken` = het teken waar de stem was (de browser meldt dat bij elk woord). Meldt hij het niet, dan schatten we het uit
  // de tijd: liever een zin te vroeg dan een zin te ver.
  var SPREEK_TEKENS_PER_S = 13, SPREEK_AANLOOP_MS = 600, HERVAT_MIN_TEKENS = 15;
  function zinBegin(tekst, teken) {
    var t = String(tekst || ''), tot = Math.max(0, Math.min(t.length, Math.floor(teken || 0))), re = /[.!?\u2026]+["'\u2019\u201d)]*\s+/g, m, begin = 0;
    while ((m = re.exec(t)) && m.index + m[0].length <= tot) begin = m.index + m[0].length;
    return begin;
  }
  function schatTeken(ms) { return Math.max(0, Math.floor((Math.max(0, ms || 0) - SPREEK_AANLOOP_MS) / 1000 * SPREEK_TEKENS_PER_S)); }
  // Vanaf welk teken het verhaal verder gaat, of null als het (bijna) uit was. `ms` = hoe lang de stem al bezig was.
  // `alGehoord` (678/573) = het teken waar je deze zin de vorige keer weer oppakte. Kom je nog een keer bij dezelfde zin uit
  // (bochten kort na elkaar), dan gaat het verhaal verder bij het WOORD: anders hoor je dezelfde woorden keer op keer en komt
  // een lange zin nooit af.
  function woordBegin(t, waar) {
    var i = Math.max(0, Math.min(t.length, Math.floor(waar || 0)));
    while (i > 0 && !/\s/.test(t.charAt(i - 1))) i--;
    return i;
  }
  function hervatPunt(tekst, teken, ms, alGehoord) {
    var t = String(tekst || ''), waar = typeof teken === 'number' ? teken : schatTeken(ms);
    if (t.length - waar < HERVAT_MIN_TEKENS) return null;   // de stem was (bijna) klaar: dan niet de hele laatste zin opnieuw
    var z = zinBegin(t, waar);
    return typeof alGehoord === 'number' && z <= alGehoord ? Math.max(alGehoord, woordBegin(t, waar)) : z;
  }
  function stemBestanden(stem) {
    var uit = [];
    Object.keys((stem && stem.verhalen) || {}).sort().forEach(function (k) {
      var p = stemPlan(stem, k, '').vast;
      if (p && uit.indexOf(p) < 0) uit.push(p);
    });
    return uit;
  }
  // 678/801: hoe groot zijn deze bestanden samen. `b` = de bytes van het bestand, door de bouw uit de audiomap gelezen.
  function stemBytes(stem, lijst) {
    var groot = {};
    Object.keys((stem && stem.verhalen) || {}).forEach(function (k) { var p = stemPlan(stem, k, '').vast; if (p) groot[p] = Number(stem.verhalen[k].b) || 0; });
    return (lijst || []).reduce(function (n, p) { return n + (groot[p] || 0); }, 0);
  }
  // De regel onder de bronnen: wie er voorleest. Alleen als er op die pagina een verhaal met de vaste stem staat.
  function stemRegel(stem) {
    var l = ((stem && stem.stemmen) || []).map(function (x) { return x.stem + ' (' + x.licentie + ')'; });
    return 'De vaste stem is een computerstem' + (l.length ? ': ' + l.join(', ') : '') + '. Lukt die niet, dan leest je telefoon voor.';
  }
  // Wat er na "Download voor onderweg" staat. res = { klaar, audio: { goed, van } } van de service worker.
  function downloadZin(res) {
    if (!res || !res.klaar) return 'Bewaren lukte niet. Probeer het nog eens met bereik.';
    var a = res.audio || { goed: 0, van: 0 };
    var stemZin = res.zonderGeluid ? 'Het geluid haal je op bij je route.'
      : !a.van ? 'Je telefoon leest de verhalen voor.'
      : !a.goed ? 'De vaste stem kon niet worden bewaard; je telefoon leest de verhalen voor.'
      : a.goed >= a.van ? 'De vaste stem is bewaard voor ' + verhalenTekst(a.van) + '.'
      : 'De vaste stem is bewaard voor ' + a.goed + ' van de ' + a.van + ' verhalen; de rest leest je telefoon voor.';
    return 'Bewaard. Het startscherm, de lijsten, de pagina\'s en Route op maat werken nu ook zonder bereik. ' + stemZin
      + ' De kaart niet: kaarttegels mogen niet vooraf worden bewaard.';
  }

  function pagina(soort, ding, stops, extra, maker, gemeld, stem) {
    extra = extra || {}; gemeld = gemeld || {};
    var vasteStem = false;
    var opId = {};
    (stops || []).forEach(function (s) { opId[s.id] = s; });
    var verhalen = [], zonder = [], met = {}, bronnen = [], staat = {};
    function bron(b) { if (b && bronnen.indexOf(b) < 0) bronnen.push(b); }
    (ding.stops || []).forEach(function (id) {
      var s = opId[id];
      if (!s) return;
      var naam = plekNaam(s);
      var goed = (s.verhalen || []).filter(function (v) { return v.bron && v.bron.length; });
      if (!goed.length) { if (zonder.indexOf(naam) < 0) zonder.push(naam); return; }
      met[naam] = true;
      goed.forEach(function (v) {
        var sleutel = sleutelBij(s, v);
        if (staat[sleutel]) return;   // 678/557: hetzelfde verhaal bij een tweede stop op deze pagina staat er een keer
        staat[sleutel] = true;
        var weg = !!gemeld[sleutel];
        var vast = !!stemPlan(stem, sleutel, v.tekst).vast;
        if (vast && !weg) vasteStem = true;
        verhalen.push({ stop: v.stop || s.id, nr: v.nr, naam: naam, label: v.label || '', tekst: v.tekst, talen: v.talen, bron: v.bron.slice(), gemeld: weg, vast: vast });
        if (!weg) v.bron.forEach(bron);
      });
    });
    zonder = zonder.filter(function (n) { return !met[n]; });   // dezelfde plek met een verhaal elders op de pagina telt niet als leeg
    var praktisch = PRAKTISCH.map(function (p) {
      var e = (extra.praktisch || {})[p[0]];
      if (e && e.tekst && e.bron) { bron(e.bron); return { sleutel: p[0], label: p[1], tekst: e.tekst, bron: e.bron, bekend: true }; }
      return { sleutel: p[0], label: p[1], tekst: ONBEKEND, bron: '', bekend: false };
    });
    var maand = maandTekst(extra.maand);
    var n = verhalen.filter(function (v) { return !v.gemeld; }).length;
    return { soort: soort, kop: ding.naam, foto: extra.foto || null, tip: extra.tip || '',
      maker: maker ? 'Gemaakt door ' + maker + (maand ? ' · bijgewerkt in ' + maand : '') + '.' : '',
      telling: tellingZin(n, zonder.length), verhalen: verhalen, zonder: zonder, praktisch: praktisch, bronnen: bronnen,
      stem: vasteStem ? stemRegel(stem) : '' };
  }
  // 678/616: de naam van de opslag, op EEN plek: de pagina (voorladen) en de service worker (Download voor onderweg).
  var OPSLAG = 'lr-nieuw-56';
  var LR = { OPSLAG: OPSLAG, kaartPunten: kaartPunten, zinBegin: zinBegin, schatTeken: schatTeken, hervatPunt: hervatPunt, stemPlan: stemPlan, stemBestanden: stemBestanden, stemBytes: stemBytes, stemRegel: stemRegel, downloadZin: downloadZin, pagina: pagina, aantalVerhalen: aantalVerhalen, sleutelBij: sleutelBij, maandTekst: maandTekst, plekNaam: plekNaam, verhaalSleutel: verhaalSleutel, tellingZin: tellingZin, PRAKTISCH: PRAKTISCH, ONBEKEND: ONBEKEND,
    afstandM: afstandM, dichtstbij: dichtstbij, afstandTekst: afstandTekst, hierZin: hierZin, verhalenTekst: verhalenTekst, kortNaam: kortNaam, ritNamen: ritNamen, proefZin: proefZin, perBezoek: perBezoek, PER_BEZOEK: PER_BEZOEK, VER_WEG_M: VER_WEG_M,
    cumulatief: cumulatief, lijnVan: lijnVan, opLijn: opLijn, richtingen: richtingen, stopMeters: stopMeters, stap: stap, grof: grof, GROF_M: GROF_M, voorM: voorM, verVan: verVan, volgLijn: volgLijn, SPRONG_KEREN: SPRONG_KEREN, STOP_M: STOP_M, NAAST_MAX_M: NAAST_MAX_M, VOORBIJ_M: VOORBIJ_M, VAN_DE_ROUTE_M: VAN_DE_ROUTE_M };
  if (typeof module === 'object' && module.exports) module.exports = LR; else wortel.LRKern = LR;
})(this);
