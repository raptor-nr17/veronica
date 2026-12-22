// linieslag-kern.js -- 678/426 (15 dec, eigenaar): LINIESLAG, de rekenkern.
// Een historisch gevecht nabouwen: eerst stel je zelf je leger op (opstelfase), dan druk je op Aanvallen en vechten de eenheden zelf.
// Deze kern REKENT alleen: geen scherm, geen klok, geen toeval (dezelfde opstelling geeft altijd hetzelfde gevecht). De pagina
// (linieslag.html) tekent en geeft de tikken door; de test (check_linieslag.js) speelt hier gevechten mee uit.
// Alles in meters en seconden GEVECHTSTIJD; het veld rekent in eenheden van `veld.meterPerEenheid` meter. Bronnen bij de getallen:
// docs/linieslag-onderzoek.md (musket 2-3 schoten per minuut, gericht tot ca. 100 m en tot ca. 175 m op een linie; kogels tot
// ca. 900 m, schroot tot ca. 350 m; een carre houdt cavalerie tegen; de meeste bajonetaanvallen eindigen in een vlucht).
(function (wortel) {
  'use strict';

  // --- de soorten: wat een eenheid kan. Spelregels, afgeleid van het onderzoek (geen precieze historische tabel). ---
  const SOORT = {
    inf:   { loop: 1.1, storm: 2.2, rond: 0.05, vuur: 175, mik: 60, laad: 25, raak: 0.09, kwets: 1.0, kwetsKan: 1.0, melee: 1.0, kanCarre: true },
    licht: { loop: 1.4, storm: 2.4, rond: 0.12, vuur: 175, mik: 90, laad: 22, raak: 0.09, kwets: 0.7, kwetsKan: 0.5, melee: 0.6, kanCarre: false },
    cav:   { loop: 3.5, storm: 7.0, rond: 0.30, vuur: 0, mik: 0, laad: 0, raak: 0, kwets: 1.0, kwetsKan: 1.0, melee: 2.2, kanCarre: false },
    kan:   { loop: 0.8, storm: 0.8, rond: 0.10, vuur: 900, mik: 700, laad: 30, raak: 0, kwets: 0.5, kwetsKan: 0.6, melee: 0.3, kanCarre: false },
    // 678/433: officieren, vaandel en bagage. Ze vechten niet; ze steunen (of ze gaan verloren)
    staf:  { loop: 1.5, storm: 1.5, rond: 0.30, vuur: 0, mik: 0, laad: 0, raak: 0, kwets: 0.5, kwetsKan: 0.5, melee: 0.3, kanCarre: false },
  };
  const VORMEN = ['linie2', 'linie3', 'colonne', 'carre', 'verspreid'];
  // 678/433: de catalogus met soorten eenheden (linieslag-eenheden.js). Een eenheid zonder soortId rekent zoals voorheen.
  const CAT = (typeof module !== 'undefined' && module.exports) ? require('./linieslag-eenheden.js') : wortel.LinieEenheden;
  function sd(u) { return u.sd || SOORT[u.soort]; }
  const STEUN_BREEK = 6;            // spelkeuze: wie dicht bij een officier of het vaandel staat, breekt pas 6 moraal later
  const GARDE_SCHRIK = 15;         // spelkeuze: zoveel moraal verliest de rest van het leger als de garde wijkt
  const SCHROOT = 350;               // m: daaronder schiet een kanon schroot
  const STORM_AFSTAND = 60;
  const NAAR_DOEL_VECHT = 350;      // m: een eenheid op weg naar het doel vecht alleen met een vijand die dichterbij is (678/430)          // m: van hieruit kan een eenheid met de bajonet aanvallen
  const CARRE_ALARM = 150;           // m: vijandelijke ruiters zo dichtbij = infanterie vormt een carre
  const CARRE_TIJD = 15;             // s gevechtstijd om een carre te vormen
  const BREEK = 20;                  // moraal daaronder = de eenheid breekt en vlucht
  const DOEL_TIJD = 60;              // s: zo lang moet een aanvaller het doel alleen houden

  function hoek(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  function vooruit(a) { return [Math.sin(a), Math.cos(a)]; }       // a = 0 kijkt naar +z
  function opzij(a) { return [Math.cos(a), -Math.sin(a)]; }
  function afst(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }
  function totLijn(px, pz, p) {      // kleinste afstand van een punt tot een gebroken lijn
    let best = Infinity;
    for (let i = 0; i + 1 < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[i + 1], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l));
      best = Math.min(best, afst(px, pz, ax + t * dx, az + t * dz));
    }
    return best;
  }

  // --- het terrein: water, traag, dekking en hoogte op een plek ---
  function terrein(g, x, z) {
    const o = { water: false, traag: 1, traagCav: 1, dekking: 1, hoogte: 0, naam: null };
    for (const f of g.terrein) {
      if (f.weg) continue;          // 678/433: door de genie weggehakt
      if (f.soort === 'heuvel') { const d = afst(x, z, f.x, f.z); o.hoogte += f.h * Math.exp(-2 * (d / f.r) * (d / f.r)); continue; }
      if (f.soort === 'rivier') { if (totLijn(x, z, f.punten) < f.breed / 2) o.water = true; continue; }
      if (f.soort === 'moeras') { if (totLijn(x, z, f.punten) < f.breed / 2) { o.traag = Math.min(o.traag, 0.35); o.traagCav = Math.min(o.traagCav, 0.25); o.naam = f.naam; } continue; }
      if (f.soort === 'dorp') { if (afst(x, z, f.x, f.z) < f.r) { o.dekking = Math.min(o.dekking, 0.55); o.traag = Math.min(o.traag, 0.7); o.traagCav = Math.min(o.traagCav, 0.5); o.naam = f.naam; } continue; }
      if (f.soort === 'bos') { if (afst(x, z, f.x, f.z) < f.r) { o.dekking = Math.min(o.dekking, 0.7); o.traag = Math.min(o.traag, 0.6); o.traagCav = Math.min(o.traagCav, 0.35); o.naam = f.naam; } continue; }
      if (f.soort === 'schans') { if (Math.abs(x - f.x) < f.w / 2 + 0.5 && Math.abs(z - f.z) < f.d / 2 + 0.5) { o.dekking = Math.min(o.dekking, 0.35); o.traag = Math.min(o.traag, 0.6); o.traagCav = Math.min(o.traagCav, 0.3); o.naam = f.naam; } continue; }
      // 678/429: een verhakking (omgehakte bomen met de takken naar de vijand) houdt een aanvaller op, maar dekt bijna niet
      if (f.soort === 'verhakking') { if (totLijn(x, z, f.punten) < 2) { o.dekking = Math.min(o.dekking, 0.9); o.traag = Math.min(o.traag, 0.2); o.traagCav = Math.min(o.traagCav, 0.1); o.naam = f.naam; } continue; }
      if (f.soort === 'hek' || f.soort === 'muur') {
        if (totLijn(x, z, f.punten) < 1.6) { o.dekking = Math.min(o.dekking, f.soort === 'muur' ? 0.5 : 0.6); o.traag = Math.min(o.traag, 0.5); o.traagCav = Math.min(o.traagCav, 0.3); o.naam = f.naam; }
      }
    }
    return o;
  }

  // --- vorm en maat van een eenheid ---
  function rijen(u) { return Math.max(1, Math.ceil(u.n / Math.max(1, u.files))); }
  function vormVanFiles(n, files) { const r = Math.ceil(n / Math.max(1, files)); return r <= 2 ? 'linie2' : r === 3 ? 'linie3' : 'colonne'; }
  function filesVoorVorm(n, vorm, soort) {
    if (soort === 'kan' || soort === 'staf') return n;
    if (vorm === 'verspreid') return n;
    if (vorm === 'linie2') return Math.ceil(n / 2);
    if (vorm === 'linie3') return Math.ceil(n / 3);
    return Math.max(3, Math.round(Math.sqrt(n * 0.6)));       // colonne: smal en diep
  }
  function filesGrens(n, soort, vorm) { if (soort === 'kan' || soort === 'staf' || vorm === 'verspreid') return [n, n]; return [Math.max(2, Math.round(Math.sqrt(n * 0.4))), Math.ceil(n / 2)]; }
  function maat(u, g) {              // breedte en diepte in veld-eenheden
    const s = g.veld.tussen;
    if (u.soort === 'kan') return { breed: Math.max(1, u.n) * s * 2.6, diep: s * 2.2 };
    if (u.vorm === 'verspreid') return { breed: Math.max(1, u.n) * s * 1.8, diep: s * 1.2 };
    if (u.vorm === 'carre') { const z = Math.max(2, Math.ceil(u.n / 4)) * s; return { breed: z, diep: z }; }
    const r = rijen(u), ruiter = u.soort === 'cav' || u.soort === 'staf', dieper = ruiter ? 2.2 : 1.3;
    return { breed: Math.max(1, u.files) * s * (ruiter ? 1.6 : 1), diep: Math.max(1, r) * s * dieper };
  }
  // waar staat elk poppetje (voor het tekenen en de gevallenen): plekken in WERELD-eenheden, vooraan eerst
  function plekken(u, g) {
    const s = g.veld.tussen, [fx, fz] = vooruit(u.a), [sx, sz] = opzij(u.a), uit = [];
    if (u.soort === 'kan') { for (let i = 0; i < u.n; i++) { const lx = (i - (u.n - 1) / 2) * s * 2.6; uit.push([u.x + sx * lx, u.z + sz * lx]); } return uit; }
    if (u.vorm === 'carre') {
      const k = Math.max(2, Math.ceil(u.n / 4)), half = (k * s) / 2;
      for (let i = 0; i < u.n; i++) {
        const zijde = i % 4, p = Math.floor(i / 4), t = -half + (p + 0.5) * (2 * half / k);
        const lx = zijde === 0 ? t : zijde === 1 ? half : zijde === 2 ? -t : -half;
        const lf = zijde === 0 ? half : zijde === 1 ? t : zijde === 2 ? -half : -t;
        uit.push([u.x + sx * lx + fx * lf, u.z + sz * lx + fz * lf]);
      }
      return uit;
    }
    const ruiter = u.soort === 'cav' || u.soort === 'staf', files = Math.max(1, u.files), r = rijen(u), dx = s * (ruiter ? 1.6 : u.vorm === 'verspreid' ? 1.8 : 1), dd = s * (ruiter ? 2.2 : 1.3);
    for (let i = 0; i < u.n; i++) {
      const f = i % files, rij = Math.floor(i / files);
      const lx = (f - (files - 1) / 2) * dx, lf = ((r - 1) / 2 - rij) * dd;
      uit.push([u.x + sx * lx + fx * lf, u.z + sz * lx + fz * lf]);
    }
    return uit;
  }
  // de hoeken van de rechthoek van een eenheid (voor de opstelfase)
  function hoeken(u, g) {
    const m = maat(u, g), [fx, fz] = vooruit(u.a), [sx, sz] = opzij(u.a), b = m.breed / 2 + 0.2, d = m.diep / 2 + 0.2;
    return [[1, 1], [1, -1], [-1, -1], [-1, 1], [0, 0]].map(([i, j]) => [u.x + sx * b * i + fx * d * j, u.z + sz * b * i + fz * d * j]);
  }
  function lokaal(t, x, z) { const [fx, fz] = vooruit(t.a), [sx, sz] = opzij(t.a), dx = x - t.x, dz = z - t.z; return { f: dx * fx + dz * fz, s: dx * sx + dz * sz }; }
  function totRand(t, x, z, g) {     // afstand van een punt tot de rechthoek van eenheid t
    const m = maat(t, g), l = lokaal(t, x, z), ds = Math.max(0, Math.abs(l.s) - m.breed / 2), df = Math.max(0, Math.abs(l.f) - m.diep / 2);
    return Math.hypot(ds, df);
  }

  // --- een eenheid maken uit een type van de legerkaart ---
  function maakEenheid(g, kant, typeId, plek, id) {
    const kt = g.kanten[kant], t = kt.eenheden.find((e) => e.id === typeId);
    if (!t) throw new Error('onbekend eenheidstype ' + typeId);
    const c = (t.soortId && CAT && CAT.soort(t.soortId)) || null, n = t.figuren, soort = t.soort || (c && c.basis);
    const vv = plek.vorm === 'verspreid' && soort === 'licht' ? 'verspreid' : null;
    let files = plek.files || filesVoorVorm(n, vv || plek.vorm || 'linie2', soort);
    const [lo, hi] = filesGrens(n, soort, vv); files = Math.max(lo, Math.min(hi, files));
    const vorm = soort === 'kan' || soort === 'staf' ? 'linie2' : vv || (plek.vorm === 'carre' ? 'carre' : vormVanFiles(n, files));
    const kies = (k, std) => (t[k] != null ? t[k] : c && c[k] != null ? c[k] : std);
    // eigen getallen uit de catalogus (alleen wat afwijkt; anders precies de basis)
    let eigen = null;
    if (c && ['loop', 'storm', 'vuurM', 'mik', 'laad', 'raak', 'kwets'].some((k) => c[k] != null || t[k] != null)) {
      eigen = Object.assign({}, SOORT[soort]);
      const lp = kies('loop', 1), st = kies('storm', lp);
      eigen.loop *= lp; eigen.storm *= st;
      if (kies('vuurM', null) != null) eigen.vuur = kies('vuurM', null);
      if (kies('mik', null) != null) eigen.mik = kies('mik', null);
      if (kies('laad', null) != null) eigen.laad = kies('laad', null);
      if (kies('raak', null) != null) eigen.raak = kies('raak', null);
      if (kies('kwets', null) != null) { eigen.kwets *= kies('kwets', 1); eigen.kwetsKan *= kies('kwets', 1); }
    }
    return {
      soortId: t.soortId || null, sd: eigen, kracht: kies('kracht', 1), boog: !!kies('boog', false), aura: kies('aura', 0), vaandel: !!kies('vaandel', false),
      bagage: !!kies('bagage', false), genie: !!kies('genie', false),
      id: id || (kant + '-' + typeId + '-' + Math.round(plek.x * 10) + '-' + Math.round(plek.z * 10)),
      kant, type: typeId, naam: t.naam, soort, n0: n, n, x: plek.x, z: plek.z, a: plek.a == null ? (kant === 0 ? 0 : Math.PI) : plek.a,
      files, vorm, vasteVorm: vorm, vasteFiles: files, moraal: kies('moraal', 95), melee: kies('melee', 1), vuurKracht: kies('vuur', 1), kruit: t.kruit == null ? Infinity : t.kruit, bajonet: !!t.bajonet,
      kosten: t.kosten, laad: 0, staat: 'staan', bevel: 'auto', doel: null, schade: 0, vormTijd: 0, rustTijd: 0, onderVuur: 0,
      vecht: null, gezegd: {}, gevlucht: false,
      // 678/437: `carre: false` = deze eenheid vormt in die slag niet vanzelf een carré, maar blijft in linie en vuurt (de Britten bij
      // Minden en de linie van Howard bij Cowpens deden dat ook). Op bevel van de speler kan het wel.
      geenCarre: t.carre === false,
      // 678/437: `verzamelen` = hoe vaak deze eenheid zich na een vlucht nog verzamelt (standaard 2). Bij Rossbach vluchtte het
      // Frans-keizerlijke leger en kwam het niet terug: daar staat 0.
      maxVerzamel: t.verzamelen == null ? 2 : t.verzamelen,
      // 678/437: `keertTerug` = na het verzamelen loopt de eenheid terug naar haar eigen plek en vecht verder (de militie van Pickens
      // bij Cowpens kwam zo terug in het gevecht). Zonder deze vlag blijft een verzamelde eenheid achteraan staan, zoals voorheen.
      thuis: t.keertTerug ? { x: plek.x, z: plek.z, a: plek.a == null ? (kant === 0 ? 0 : Math.PI) : plek.a } : null,
    };
  }

  // --- is deze plek in de opstelfase goed? alle hoeken in de eigen zone, niet in water, niet over een andere eenheid ---
  // 678/437: waar is "achter" voor een kant? Weg van de vijand: ligt het midden van de eigen zone boven dat van de vijand, dan is
  // boven achter. Eerder keek de kern of de zone boven het midden van het VELD begon; een zone die net voor het midden begon
  // (Leuthen, Malplaquet, Austerlitz) liet vluchtende eenheden zo dwars door de vijand naar de verkeerde rand lopen.
  function achterBoven(g, kant) { const a = g.kanten[kant].zone, b = g.kanten[1 - kant].zone; return (a.z0 + a.z1) < (b.z0 + b.z1); }
  function inZone(z, x, zz) { return x >= z.x0 && x <= z.x1 && zz >= z.z0 && zz <= z.z1; }
  function plekReden(g, kant, u, andere) {
    const zone = g.kanten[kant].zone;
    for (const [x, z] of hoeken(u, g)) {
      if (!inZone(zone, x, z)) return 'buiten je zone (geel)';
      if (terrein(g, x, z).water) return 'in het water';
    }
    const m = maat(u, g), r = Math.max(m.breed, m.diep) / 2;
    for (const v of andere || []) {
      if (v === u || v.id === u.id) continue;
      const mv = maat(v, g), rv = Math.max(mv.breed, mv.diep) / 2, d = afst(u.x, u.z, v.x, v.z);
      if (d < 0.75 * (r + rv) && (totRand(v, u.x, u.z, g) < 0.3 || totRand(u, v.x, v.z, g) < 0.3 || d < 0.45 * (r + rv))) return 'staat op een andere eenheid';
      const hv = hoeken(v, g), hu = hoeken(u, g);
      if (hu.some(([x, z]) => totRand(v, x, z, g) < 0.05) || hv.some(([x, z]) => totRand(u, x, z, g) < 0.05)) return 'staat op een andere eenheid';
    }
    return null;
  }
  function kostenVan(g, kant, lijst) { return lijst.reduce((s, u) => s + (g.kanten[kant].eenheden.find((e) => e.id === u.type) || { kosten: 0 }).kosten, 0); }
  function aantalVan(lijst, typeId) { return lijst.filter((u) => u.type === typeId).length; }
  // mag dit type er nog bij? (budget en het maximum op de legerkaart)
  function magErbij(g, kant, lijst, typeId) {
    const t = g.kanten[kant].eenheden.find((e) => e.id === typeId);
    if (!t) return 'onbekend';
    if (aantalVan(lijst, typeId) >= t.max) return 'alle ' + t.naam.toLowerCase() + ' staan al';
    if (kostenVan(g, kant, lijst) + t.kosten > g.kanten[kant].budget) return 'te weinig punten';
    return null;
  }

  // --- een eenheid op het veld zetten met een LIJN (van a naar b): de lengte is de breedte, de neus wijst naar de vijand ---
  function vanLijn(g, kant, typeId, ax, az, bx, bz) {
    const t = g.kanten[kant].eenheden.find((e) => e.id === typeId), s = g.veld.tussen;
    const len = afst(ax, az, bx, bz), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const vij = g.kanten[1 - kant].zone, vx = (vij.x0 + vij.x1) / 2, vz = (vij.z0 + vij.z1) / 2;
    let a;
    if (len < 1.2) a = Math.atan2(vx - mx, vz - mz);
    else {
      const dx = (bx - ax) / len, dz = (bz - az) / len; let n1 = [-dz, dx];
      if (n1[0] * (vx - mx) + n1[1] * (vz - mz) < 0) n1 = [dz, -dx];
      a = Math.atan2(n1[0], n1[1]);
    }
    const ts = t.soort || (CAT && t.soortId && CAT.soort(t.soortId).basis);
    const breedPerFile = ts === 'cav' || ts === 'staf' ? s * 1.6 : ts === 'kan' ? s * 2.6 : s;
    const files = len < 1.2 ? null : Math.round(len / breedPerFile);
    return { x: mx, z: mz, a, files: ts === 'kan' || ts === 'staf' ? null : files, vorm: len < 1.2 ? (t.soort === 'inf' ? 'linie2' : 'linie2') : undefined };
  }
  function zetVorm(u, vorm) {
    if (u.soort === 'kan' || u.soort === 'staf') return;
    if (vorm === 'carre') { if (u.soort === 'inf') u.vorm = 'carre'; return; }
    if (vorm === 'verspreid') { if (u.soort === 'licht') { u.vorm = 'verspreid'; u.files = u.n; } return; }
    u.files = filesVoorVorm(u.n, vorm, u.soort); const [lo, hi] = filesGrens(u.n, u.soort); u.files = Math.max(lo, Math.min(hi, u.files));
    u.vorm = vormVanFiles(u.n, u.files);
  }
  function zetBreedte(u, files) { if (u.soort === 'kan' || u.soort === 'staf' || u.vorm === 'verspreid') return; const [lo, hi] = filesGrens(u.n, u.soort); u.files = Math.max(lo, Math.min(hi, Math.round(files))); if (u.vorm !== 'carre') u.vorm = vormVanFiles(u.n, u.files); }

  // --- de slimme opstelling (Auto): de historische MENGING van het leger, op de beste plekken van de eigen zone ---
  function autoOpstelling(g, kant) {
    const kt = g.kanten[kant], zone = kt.zone, uit = [], s = g.veld.tussen;
    const vij = g.kanten[1 - kant].zone, voorZ = (vij.z0 + vij.z1) / 2 > (zone.z0 + zone.z1) / 2 ? zone.z1 : zone.z0, richting = voorZ === zone.z1 ? -1 : 1;
    const a = richting < 0 ? 0 : Math.PI;
    // welke eenheden: de historische lijst (die past per opbouw binnen het budget), anders zo veel als het budget toelaat
    let wens = (kt.historisch || []).map((h) => h.type);
    if (!wens.length) for (const t of kt.eenheden) for (let i = 0; i < t.max; i++) wens.push(t.id);
    const keuze = []; for (const tid of wens) { if (!magErbij(g, kant, keuze, tid)) keuze.push({ type: tid }); }
    // de plekken met dekking in de eigen zone (schans, hek, muur, dorp, bos), dichtst bij de vijand eerst
    const dek = [];
    for (const f of g.terrein) {
      if (f.soort === 'schans' || f.soort === 'dorp' || f.soort === 'bos') { if (inZone(zone, f.x, f.z)) dek.push({ x: f.x, z: f.z, soort: f.soort }); }
      if (f.soort === 'hek' || f.soort === 'muur') {
        for (let i = 0; i + 1 < f.punten.length; i++) {
          const [ax, az] = f.punten[i], [bx, bz] = f.punten[i + 1], len = afst(ax, az, bx, bz), k = Math.max(1, Math.floor(len / 9));
          for (let j = 0; j < k; j++) { const t = (j + 0.5) / k, x = ax + (bx - ax) * t, z = az + (bz - az) * t - richting * 1.4; if (inZone(zone, x, z)) dek.push({ x, z, soort: f.soort, a: Math.atan2(-(bz - az), bx - ax) }); }
        }
      }
    }
    dek.sort((p, q) => Math.abs(p.z - voorZ) - Math.abs(q.z - voorZ));
    const mid0 = (zone.x0 + zone.x1) / 2;   // bij gelijke hoogte (een rug van heuveltjes) de heuvel het dichtst bij het midden
    const hoogste = (() => { let b = null; for (const f of g.terrein) if (f.soort === 'heuvel' && inZone(zone, f.x, f.z) && (!b || f.h > b.h || (f.h === b.h && Math.abs(f.x - mid0) < Math.abs(b.x - mid0)))) b = f; return b; })();
    const voet = keuze.filter((k) => ['inf', 'licht'].includes(soortVan(g, kant, k.type)));
    const ruiters = keuze.filter((k) => soortVan(g, kant, k.type) === 'cav');
    const kanonnen = keuze.filter((k) => soortVan(g, kant, k.type) === 'kan');
    const staf = keuze.filter((k) => soortVan(g, kant, k.type) === 'staf');
    const plaats = (k, x, z, hoekA, vorm, files) => {
      const t = kt.eenheden.find((e) => e.id === k.type);
      for (let r = 0; r < 60; r++) {
        const ring = Math.ceil(r / 8), i = r % 8, dx = ring ? Math.cos(i / 8 * 2 * Math.PI) * ring * 1.5 : 0, dz = ring ? Math.sin(i / 8 * 2 * Math.PI) * ring * 1.5 : 0;
        const u = maakEenheid(g, kant, k.type, { x: x + dx, z: z + dz, a: hoekA, vorm, files });
        if (!plekReden(g, kant, u, uit)) { u.id = kant + '-' + k.type + '-' + uit.length; uit.push(u); return true; }
      }
      void t; return false;
    };
    const midX = (zone.x0 + zone.x1) / 2, voorlijn = voorZ + richting * 5;
    // voetvolk: eerst achter de dekking, dan in een lijn langs de voorkant van de zone
    let vrij = 0;
    voet.forEach((k, i) => {
      const d = dek[i];
      if (d && d.soort !== 'bos') { if (plaats(k, d.x, d.z, a, d.soort === 'schans' ? 'linie3' : 'linie2')) return; }
      const rest = voet.length - Math.min(voet.length, dek.length); const breedte = (zone.x1 - zone.x0) * 0.6, stap = breedte / Math.max(1, rest);
      const x = midX - breedte / 2 + stap * (vrij + 0.5); vrij++;
      plaats(k, x, voorlijn, a, 'linie2') || plaats(k, midX, voorlijn + richting * 6, a, 'linie2');
    });
    // ruiters op de flanken, iets naar achteren
    ruiters.forEach((k, i) => {
      const links = i % 2 === 0, x = links ? zone.x0 + (zone.x1 - zone.x0) * 0.12 : zone.x1 - (zone.x1 - zone.x0) * 0.12;
      plaats(k, x, voorlijn + richting * (8 + Math.floor(i / 2) * 6 * s), a, 'linie2');
    });
    // kanonnen achter het voetvolk, op de hoogste heuvel als die er is
    kanonnen.forEach((k, i) => {
      const x = Math.max(zone.x0 + 2, Math.min(zone.x1 - 2, hoogste ? hoogste.x + (i - (kanonnen.length - 1) / 2) * 4 : midX + (i - (kanonnen.length - 1) / 2) * 6));
      const z = hoogste ? hoogste.z : voorlijn + richting * 10;
      plaats(k, x, z, a) || plaats(k, Math.max(zone.x0 + 2, Math.min(zone.x1 - 2, midX + (i - (kanonnen.length - 1) / 2) * 5)), voorlijn + richting * 12, a);
    });
    // 678/433: officier en vaandel vlak achter het midden, de bagage achteraan in de zone
    staf.forEach((k, i) => {
      const bag = CAT && (CAT.soort(kt.eenheden.find((e) => e.id === k.type).soortId) || {}).bagage;
      plaats(k, midX + (i - (staf.length - 1) / 2) * 5, bag ? voorZ + richting * (Math.abs(zone.z1 - zone.z0) - 3) : voorlijn + richting * 6, a);
    });
    return uit;
  }
  function soortVan(g, kant, typeId) { const t = g.kanten[kant].eenheden.find((e) => e.id === typeId) || {}; return t.soort || (t.soortId && CAT && CAT.soort(t.soortId) ? CAT.soort(t.soortId).basis : undefined); }
  // de historische opstelling uit de gegevens (voor de tegenstander)
  function historisch(g, kant) {
    const uit = [];
    for (const h of g.kanten[kant].historisch || []) {
      const u = maakEenheid(g, kant, h.type, h, kant + '-' + h.type + '-' + uit.length);
      if (h.bevel) u.bevel = h.bevel; if (h.naam) u.naam = h.naam;
      // 678/430: een eenheid kan een andere rol hebben dan haar kant (bij Austerlitz vielen de geallieerden in het zuiden zelf aan)
      if (h.rol) u.rol = h.rol;
      if (h.naarDoel) u.naarDoel = true;
      // 678/437: een eenheid die niet aanvalt, wat er ook gebeurt (de ruiters van Sackville bij Minden, de reserve van Tarleton bij
      // Cowpens). Ze kijkt de vijand aan en vecht alleen als ze zelf wordt aangevallen. Een bevel van de speler heft het op.
      if (h.stil) u.stil = true;
      if (h.houdTot) { u.bevel = 'houd'; u.houdTot = h.houdTot; }      // een reserve: blijft staan tot die tijd (zoals de Franse ruiters en de Garde bij Waterloo)
      uit.push(u);
    }
    return uit;
  }

  // --- het gevecht ---
  function maakSlag(g0, eenheden0, eenheden1, opties) {
    const o = opties || {};
    // 678/433: een eigen kopie van het terrein, want de genie kan er een stuk van weghakken (het gevecht zelf blijft onaangeroerd)
    const g = Object.assign({}, g0, { terrein: (g0.terrein || []).map((f) => Object.assign({}, f)) });
    const slag = { g, t: 0, eenheden: [], log: [], schoten: [], gevallen: [], uitslag: null, doelTijd: 0, teller: 0, kanSpeler: o.speler == null ? 0 : o.speler };
    for (const u of [...eenheden0, ...eenheden1]) slag.eenheden.push(Object.assign({}, u, { gezegd: {} }));
    // versterkingen: eenheden die pas later het veld op komen (zoals de Pruisen bij Waterloo). Ze wachten buiten beeld.
    for (const k of [0, 1]) (g.kanten[k].versterking || []).forEach((golf, gi) => {
      for (const h of golf.eenheden) {
        const u = maakEenheid(g, k, h.type, h, k + '-v' + gi + '-' + h.type + '-' + slag.eenheden.length);
        if (h.naam) u.naam = h.naam;
        u.staat = 'wacht'; u.komt = golf.komt; u.golf = gi; if (golf.rol) u.rol = golf.rol; if (golf.kantNaam) u.kantNaam = golf.kantNaam;
        slag.eenheden.push(Object.assign(u, { gezegd: {} }));
      }
    });
    for (const u of slag.eenheden) u.n0 = u.n;
    meld(slag, 'Het gevecht begint.');
    return slag;
  }
  function klok(slag) {
    const [h, m] = (slag.g.starttijd || '12:00').split(':').map(Number), tot = h * 60 + m + Math.floor(slag.t / 60);
    return String(Math.floor(tot / 60) % 24).padStart(2, '0') + ':' + String(tot % 60).padStart(2, '0');
  }
  function meld(slag, tekst, u) { slag.log.push({ t: slag.t, klok: klok(slag), tekst, kant: u ? u.kant : null }); if (slag.log.length > 3000) slag.log.shift(); }
  function eenmaal(slag, u, sleutel, tekst) { if (u.gezegd[sleutel]) return; u.gezegd[sleutel] = true; meld(slag, tekst, u); }
  function levend(u) { return u.n > 0 && u.staat !== 'vlucht' && u.staat !== 'weg' && u.staat !== 'verzamel' && u.staat !== 'wacht'; }
  const VERZAMEL_TIJD = 120;         // s: zo lang staat een gevluchte eenheid achter de linie voor ze opnieuw gaat
  function kanVerzamelen(u) { return (u.verzameld || 0) < (u.maxVerzamel == null ? 2 : u.maxVerzamel) && u.n >= 0.3 * u.n0 && u.soort !== 'kan' && u.soort !== 'staf'; }
  function doetNogMee(u) { return levend(u) || u.staat === 'wacht' || (u.n > 0 && (u.staat === 'verzamel' || (u.staat === 'vlucht' && kanVerzamelen(u)))); }
  function kantNaam(slag, k) { return slag.g.kanten[k].naam; }
  function hoofd(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function wachtNog(u) { return u.staat === 'wacht'; }
  function wie(slag, u) { return u.kantNaam || kantNaam(slag, u.kant); }      // een versterking kan een eigen naam dragen (de Pruisen)
  // 678/427: "het Frans leger" is enkelvoud, "de Amerikanen" meervoud; het werkwoord volgt de naam
  function eenLeger(slag, k) { return /leger$/i.test(kantNaam(slag, k)); }
  function ww(slag, k, mv, ev) { return kantNaam(slag, k) + ' ' + (eenLeger(slag, k) ? ev : mv); }

  function verlies(slag, u, aantal, door) {
    if (aantal <= 0 || u.n <= 0) return;
    u.schade += aantal;
    const weg = Math.min(u.n, Math.floor(u.schade));
    if (weg > 0) {
      const pl = plekken(u, slag.g);
      for (let i = 0; i < weg; i++) { const p = pl[(slag.teller++ * 7) % Math.max(1, Math.min(pl.length, u.files || pl.length))] || [u.x, u.z]; if (slag.gevallen.length < 4000) slag.gevallen.push({ x: p[0], z: p[1], kant: u.kant, t: slag.t, a: u.a, van: u.id }); }
      u.n -= weg; u.schade -= weg;
      u.moraal -= (weg / u.n0) * 70 * (terrein(slag.g, u.x, u.z).dekking < 0.8 ? 0.7 : 1);
      if (u.vorm === 'verspreid' || u.soort === 'staf') u.files = Math.max(1, u.n);
      else if (u.vorm !== 'carre' && u.soort !== 'kan') { const [lo, hi] = filesGrens(Math.max(1, u.n), u.soort); u.files = Math.max(lo, Math.min(hi, u.files)); }
    }
    // achter dekking blijft een eenheid rustiger onder vuur (de schans, het hek, een dorp)
    const rust = door === 'melee' ? 1 : terrein(slag.g, u.x, u.z).dekking < 0.8 ? 0.5 : 1;
    u.moraal -= (door === 'melee' ? 0.3 : door === 'kogel' ? 0 : 0.4) * rust;
    u.onderVuur = 30;
  }
  // 678/493: EEN gericht schot van de speler zelf (eigenaar: "zelf die soldaat spelen: lopen, richten, schieten terwijl de slag doorgaat").
  // Een man, een kogel: raak = EEN man minder bij het doel (1/manPerFiguur van een poppetje, via dezelfde verlies() als een salvo). De kans
  // is een SPELKEUZE: een gericht schot op een staande linie, 50% van dichtbij en minder met de afstand zoals bij een salvo, tot de dracht
  // van de soort (175 m); achter dekking en met een lichte eenheid minder. Geen toeval en geen klok: een vaste som over het schotnummer
  // en de speltijd, dus herhaalbaar. Het laden telt de pagina (de kern weet niets van een losse man).
  function kansGetal(a, b) { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  function spelerSchot(slag, vanId, doelId, plek) {   // plek = waar de speler staat (hij mag een eindje van zijn eenheid af lopen)
    const g = slag.g, van = slag.eenheden.find((u) => u.id === vanId), doel = slag.eenheden.find((u) => u.id === doelId);
    if (!van || !doel || !levend(van) || !levend(doel) || doel.kant === van.kant) return { raak: false, reden: 'geen doel' };
    const sdu = sd(van), px = plek ? plek.x : van.x, pz = plek ? plek.z : van.z, m = totRand(doel, px, pz, g) * g.veld.meterPerEenheid;
    if (!sdu.vuur) return { raak: false, reden: 'geen geweer' };
    if (m > sdu.vuur) return { raak: false, reden: 'te ver', m };
    slag.spelerSchoten = (slag.spelerSchoten || 0) + 1;
    const kans = 0.5 * Math.pow(1 - m / sdu.vuur, 1.5) * terrein(g, doel.x, doel.z).dekking * sd(doel).kwets;
    const raak = kansGetal(slag.spelerSchoten, Math.round(slag.t * 10)) < kans;
    if (raak) verlies(slag, doel, 1 / g.schaal.manPerFiguur, 'kogel');   // 'kogel': een man, geen extra paniek zoals bij een salvo
    slag.spelerRaak = (slag.spelerRaak || 0) + (raak ? 1 : 0);
    return { raak, kans, m };
  }
  function breek(slag, u, waarom) {
    if (u.staat === 'vlucht' || u.staat === 'weg') return;
    u.staat = 'vlucht'; u.vecht = null; u.gevlucht = true;
    meld(slag, u.naam + ' (' + wie(slag, u) + ') breekt en vlucht' + (waarom ? ' ' + waarom : '') + '.', u);
    stafWeg(slag, u);
    // 678/433: wijkt de garde, dan schrikt het hele leger (de terugtocht van de Garde bij Waterloo luidde de ineenstorting in;
    // hoeveel het scheelt is een spelkeuze)
    if (u.soortId === 'garde' && !slag['gardeWeg' + u.kant]) {
      slag['gardeWeg' + u.kant] = true;
      for (const v of slag.eenheden) if (v.kant === u.kant && v !== u && levend(v)) v.moraal -= GARDE_SCHRIK;
      meld(slag, 'De garde wijkt! Het hele leger van ' + wie(slag, u) + ' schrikt.', u);
    }
  }

  function vijanden(slag, u) { return slag.eenheden.filter((v) => v.kant !== u.kant && levend(v)); }
  function dichtste(slag, u, filter) {
    let best = null, bd = Infinity;
    // 678/433: officieren, vaandel en bagage zijn geen eerste doelwit: een soldaat schiet op de linie die op hem schiet
    for (const v of vijanden(slag, u)) { if (filter && !filter(v)) continue; const d = afst(u.x, u.z, v.x, v.z) + (v.soort === 'staf' ? 20 : 0); if (d < bd) { bd = d; best = v; } }
    return best;
  }
  // 678/433: de staf (officier, vaandel) blijft vlak achter de eigen lijn; de bagage blijft staan en kan genomen worden
  function denkStaf(slag, u, dt) {
    const g = slag.g, eigen = slag.eenheden.filter((v) => v.kant === u.kant && v.soort !== 'staf' && levend(v));
    if (u.bagage) {
      const vij = dichtste(slag, u, (v) => v.soort !== 'staf'), vriend = eigen.some((v) => afst(u.x, u.z, v.x, v.z) < 4);
      if (vij && afst(u.x, u.z, vij.x, vij.z) < 2.5 && !vriend) {
        u.n = 0; u.staat = 'weg'; meld(slag, 'De bagage van ' + wie(slag, u) + ' is genomen.', u);
        for (const v of slag.eenheden) if (v.kant === u.kant && v !== u) v.moraal -= 6;
      }
      return;
    }
    // 678/521: de speler RIJDT als aanvoerder (o.rit in geefBevel): dan gaat de staf waar hij heen gestuurd wordt en blijft daar staan.
    // Alleen met die vlag: een gewoon bevel aan het hele leger (drie tikken) laat de staf zoals altijd achter de linie volgen, en de
    // tegenstander geeft nooit bevelen -- de historische uitkomsten blijven dus gelijk.
    if (u.rit) { if (u.bevel === 'naar' && u.punt) naarPlek(slag, u, dt); return; }
    if (!eigen.length) return;
    // de dichtstbijzijnde eigen eenheid, en dan een stukje achter haar (van de vijand af)
    let b = eigen[0]; for (const v of eigen) if (afst(u.x, u.z, v.x, v.z) < afst(u.x, u.z, b.x, b.z)) b = v;
    const zone = g.kanten[u.kant].zone, terugZ = achterBoven(g, u.kant) ? -1 : 1, mb = maat(b, g);
    const tx = b.x, tz = b.z + terugZ * (mb.diep / 2 + 2.5);
    if (afst(u.x, u.z, tx, tz) > 1.5) beweeg(slag, u, tx, tz, sd(u).loop, dt);
  }
  // 678/433: de genie hakt een verhakking of een hek weg waar ze bij staat (spelkeuze: 25 seconden gevechtstijd per stuk)
  const HAK_TIJD = 25;
  function genieWerk(slag, u, dt) {
    if (u.bevel === 'houd' || u.bevel === 'terug' || u.staat === 'storm') return false;
    const g = slag.g, vz = (g.kanten[1 - u.kant].zone.z0 + g.kanten[1 - u.kant].zone.z1) / 2, voor = Math.sign(vz - u.z) || 1;
    // het dichtstbijzijnde stuk hek of verhakking dat nog staat, aan de kant van de vijand
    let best = null, bd = Infinity;
    for (const f of g.terrein) {
      if (f.weg || (f.soort !== 'verhakking' && f.soort !== 'hek')) continue;
      for (let i = 0; i + 1 < f.punten.length; i++) {
        const [ax, az] = f.punten[i], [bx, bz] = f.punten[i + 1], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((u.x - ax) * dx + (u.z - az) * dz) / l)), px = ax + t * dx, pz = az + t * dz, d = afst(u.x, u.z, px, pz);
        if ((pz - u.z) * voor < -1.5) continue;
        if (d < bd) { bd = d; best = { f, px, pz }; }
      }
    }
    if (!best || bd * g.veld.meterPerEenheid > 600) return false;
    if (bd > 1.8) { beweeg(slag, u, best.px, best.pz, sd(u).loop, dt); return true; }
    u.hak = (u.hak || 0) + dt;
    if (u.hak >= HAK_TIJD) { best.f.weg = true; u.hak = 0; meld(slag, u.naam + ' (' + wie(slag, u) + ') hakt ' + (best.f.naam || 'de verhakking') + ' weg.', u); }
    return true;
  }
  // de staf valt weg (gesneuveld, gevlucht of genomen): schrik bij wie er dichtbij stond
  function stafWeg(slag, u) {
    if (u.soort !== 'staf' || u.bagage || u.wegGemeld) return;
    u.wegGemeld = true; const r = (u.aura || 100) * 2 / slag.g.veld.meterPerEenheid, klap = u.vaandel ? 10 : 8;
    for (const v of slag.eenheden) if (v.kant === u.kant && v !== u && levend(v) && afst(u.x, u.z, v.x, v.z) < r) v.moraal -= klap;
    meld(slag, (u.vaandel ? 'Het vaandel van ' + wie(slag, u) + ' is verloren.' : 'De bevelhebber van ' + wie(slag, u) + ' is uitgeschakeld.'), u);
  }
  function steunVan(slag, u) {
    if (u.soort === 'staf') return false; const mpe = slag.g.veld.meterPerEenheid;
    return slag.eenheden.some((v) => v.kant === u.kant && v.soort === 'staf' && v.aura > 0 && levend(v) && afst(u.x, u.z, v.x, v.z) * mpe < v.aura);
  }

  function draai(u, doelA, dt, g) {
    const sp = sd(u).rond * (u.vorm === 'colonne' ? 3 : 1) * dt, d = hoek(doelA - u.a);
    u.a = hoek(u.a + Math.max(-sp, Math.min(sp, d)));
    return Math.abs(d) < 0.15; void g;
  }
  function beweeg(slag, u, tx, tz, snel, dt) {
    const g = slag.g, d = afst(u.x, u.z, tx, tz); if (d < 0.05) return true;
    const doelA = Math.atan2(tx - u.x, tz - u.z), gericht = draai(u, doelA, dt, g);
    if (!gericht && u.soort !== 'cav' && u.vorm !== 'colonne' && u.staat !== 'vlucht') return false;
    const ter = terrein(g, u.x, u.z), traag = u.soort === 'cav' ? ter.traagCav : ter.traag;
    let v = (snel / g.veld.meterPerEenheid) * traag * dt; if (u.vorm === 'carre') v *= 0.3;
    // 678/429: in het donker sluipt een colonne langzaam en stil naar voren; pas de bajonetaanval zelf gaat op volle snelheid
    if (g.nacht && u.staat !== 'storm' && u.staat !== 'vlucht') v *= 0.4;
    const step = Math.min(v, d), nx = u.x + (tx - u.x) / d * step, nz = u.z + (tz - u.z) / d * step;
    if (terrein(g, nx, nz).water) return true;
    // niet dwars door een vijand heen lopen (alleen bij een bajonet- of ruiteraanval komt het tot een gevecht)
    if (u.staat !== 'storm' && u.staat !== 'vlucht') {
      for (const v2 of slag.eenheden) if (v2.kant !== u.kant && levend(v2) && totRand(v2, nx, nz, g) < maat(u, g).diep / 2 + 0.4) return true;
    }
    u.x = nx; u.z = nz;
    return d <= step + 0.01;
  }

  function vuurInfanterie(slag, u, doel, d) {
    const g = slag.g, sdu = sd(u), r = rijen(u);
    if (u.kruit <= 0) { eenmaal(slag, u, 'kruit', u.naam + ' heeft geen kruit meer.'); return; }
    if (u.kruit !== Infinity) u.kruit--;
    u.salvos = (u.salvos || 0) + 1;
    const schutters = u.vorm === 'verspreid' ? u.n : u.vorm === 'carre' ? u.n * 0.25 : u.vorm === 'colonne' ? Math.min(u.n, u.files * 2) : u.n * (r >= 3 ? 0.85 : 1);
    const m = d * g.veld.meterPerEenheid, ter = terrein(g, doel.x, doel.z), hoog = terrein(g, u.x, u.z).hoogte > ter.hoogte + 1 ? 1.15 : 1;
    const p = sdu.raak * Math.pow(Math.max(0, 1 - m / sdu.vuur), 1.5) * ter.dekking * hoog * sd(doel).kwets * (doel.vorm === 'verspreid' ? 0.5 : 1) * (0.5 + 0.5 * Math.max(0, u.moraal) / 100);
    const vorm = doel.vorm === 'colonne' ? 1.1 : 1;
    // het eerste salvo is het zwaarste (rustig geladen, op korte afstand); een schutter achter dekking mikt rustiger
    const eerste = u.salvos === 1 ? 2 : 1, rustig = terrein(g, u.x, u.z).dekking < 0.8 || u.vorm === 'verspreid' ? 1.2 : 1;
    verlies(slag, doel, schutters * p * vorm * eerste * rustig * (u.vuurKracht || 1), 'vuur');
    doel.moraal -= 0.6 * (ter.dekking < 0.8 ? 0.5 : 1);
    slag.schoten.push({ t: slag.t, van: u.id, x: u.x, z: u.z, a: u.a, nx: doel.x, nz: doel.z, soort: 'musket', breed: maat(u, g).breed });
    eenmaal(slag, u, 'vuur', u.naam + ' (' + wie(slag, u) + ') geeft het eerste salvo.');
  }
  // 678/427: achter de top. Een kogel gaat rechtdoor; staat het doel achter de top van een heuvel (gezien vanaf het kanon), dan
  // raakt hij minder. Zo hield een linie op de achterhelling van een rug het uit onder zwaar geschut.
  function achterTop(g, ax, az, bx, bz) {
    const ha = terrein(g, ax, az).hoogte, hb = terrein(g, bx, bz).hoogte;
    let top = -Infinity;
    for (let i = 1; i < 8; i++) { const f = i / 8; top = Math.max(top, terrein(g, ax + (bx - ax) * f, az + (bz - az) * f).hoogte - (ha + (hb - ha) * f)); }
    return top > 0.6;
  }
  function vuurKanon(slag, u, doel, d) {
    const g = slag.g;
    if (u.kruit <= 0) { eenmaal(slag, u, 'kruit', u.naam + ' heeft geen kruit meer.'); return; }
    if (u.kruit !== Infinity) u.kruit--;
    const m = d * g.veld.meterPerEenheid, schroot = m < SCHROOT, ter = terrein(g, doel.x, doel.z);
    const dicht = doel.vorm === 'carre' ? 1.8 : doel.vorm === 'colonne' ? 1.6 : doel.vorm === 'verspreid' ? 0.4 : doel.soort === 'cav' ? 1.0 : 0.8;
    const perStuk = (schroot ? 8 * Math.max(0, 1 - m / 400) : 3 * Math.max(0, 1 - m / (sd(u).vuur * 1.3))) * (u.kracht || 1);
    const stukken = u.n * (g.schaal.stukkenPerModel || 1);
    // 678/433: een houwitser schiet in een boog: over de top van een heuvel en grotendeels over een muur heen (spelkeuze: hoeveel)
    const top = !schroot && !u.boog && achterTop(g, u.x, u.z, doel.x, doel.z) ? 0.5 : 1;
    const dek = u.boog ? Math.max(0.85, ter.dekking) : schroot ? ter.dekking : Math.max(0.6, ter.dekking);
    const doden = stukken * perStuk * dicht * top * sd(doel).kwetsKan * dek / g.schaal.manPerFiguur;
    verlies(slag, doel, doden, schroot ? 'vuur' : 'kogel');
    doel.moraal -= (schroot ? 1.2 : 0.2) * (ter.dekking < 0.8 ? 0.5 : 1);
    slag.schoten.push({ t: slag.t, van: u.id, x: u.x, z: u.z, a: u.a, nx: doel.x, nz: doel.z, soort: schroot ? 'schroot' : 'kogel' });
    eenmaal(slag, u, 'vuur', u.naam + ' (' + wie(slag, u) + ') opent het vuur.');
  }

  // een handgemeen: per tik verliezen aan beide kanten tot een van de twee breekt
  function melee(slag, a, b, dt) {
    const g = slag.g;
    if (!levend(a) || !levend(b)) { a.vecht = null; b.vecht = null; return; }
    const l = lokaal(b, a.x, a.z), mb = maat(b, g);
    let flank = 1;
    if (b.vorm !== 'carre') { if (l.f < -mb.diep / 4) flank = 2.5; else if (Math.abs(l.s) > mb.breed / 2) flank = 2; }
    const ter = terrein(g, b.x, b.z), dek = ter.dekking < 0.8 ? 1.5 : 1;
    let kA = a.n * a.melee * sd(a).melee * (0.4 + Math.max(0, a.moraal) / 100) * flank;
    let kB = b.n * b.melee * sd(b).melee * (0.4 + Math.max(0, b.moraal) / 100) * dek;
    if (b.vorm === 'carre' && a.soort === 'cav') { kA *= 0.2; kB *= 2.5; }
    if (b.vorm === 'verspreid' && a.soort === 'cav') { kA *= 2; kB *= 0.5; }   // verspreide schutters zijn weerloos tegen ruiters
    if (b.vormTijd > 0) kB *= 0.6;
    if (b.kruit <= 0 && b.melee < 0.7) kB *= 0.7;
    const tempo = 0.004 * dt;
    verlies(slag, b, kA * tempo, 'melee'); verlies(slag, a, kB * tempo, 'melee');
    a.moraal -= Math.min(3, kB / Math.max(1, kA)) * 1.5 * dt / 10; b.moraal -= Math.min(3, kA / Math.max(1, kB)) * 1.5 * dt / 10;
    if (flank > 1) eenmaal(slag, b, 'flank', b.naam + ' wordt in de ' + (flank > 2 ? 'rug' : 'flank') + ' aangevallen.');
  }

  function stap(slag, dt) {
    if (slag.uitslag) return slag.uitslag;
    const g = slag.g; dt = dt || 1;
    slag.t += dt;
    slag.schoten = slag.schoten.filter((s) => slag.t - s.t < 6);
    planTik(slag);
    for (const u of slag.eenheden) {
      if (u.staat === 'wacht') {
        if (slag.t < u.komt) continue;
        u.staat = 'staan';
        const golf = g.kanten[u.kant].versterking[u.golf];
        if (!slag.gemeld) slag.gemeld = {};
        if (!slag.gemeld[u.kant + '-' + u.golf]) { slag.gemeld[u.kant + '-' + u.golf] = true; meld(slag, golf.melding || (kantNaam(slag, u.kant) + ' krijgen versterking.'), u); }
      }
      if (u.houdTot && slag.t >= u.houdTot) { if (u.bevel === 'houd') { u.bevel = 'auto'; if (!slag.gemeld) slag.gemeld = {}; if (!slag.gemeld['r' + u.kant + u.houdTot]) { slag.gemeld['r' + u.kant + u.houdTot] = true; meld(slag, 'De reserve gaat de strijd in: ' + u.naam + ' (' + wie(slag, u) + ').', u); } } u.houdTot = 0; }
      if (u.n <= 0) { if (u.staat !== 'weg') { u.staat = 'weg'; meld(slag, u.naam + ' (' + wie(slag, u) + ') is er niet meer.', u); } stafWeg(slag, u); continue; }
      if (u.staat === 'weg') continue;
      u.onderVuur = Math.max(0, u.onderVuur - dt); u.laad = Math.max(0, u.laad - dt); u.vormTijd = Math.max(0, u.vormTijd - dt);
      // 678/433: een reserve van de speler wacht tot er bij de eigen kant een eenheid breekt
      if (u.reserve && u.bevel === 'houd' && slag.eenheden.some((v) => v.kant === u.kant && v !== u && v.soort !== 'staf' && v.gevlucht)) {
        u.bevel = 'auto'; u.reserve = false; meld(slag, 'De reserve gaat de strijd in: ' + u.naam + ' (' + wie(slag, u) + ').', u);
      }
      u.steun = steunVan(slag, u);
      if (u.staat !== 'vlucht' && u.staat !== 'verzamel' && (u.moraal < BREEK - (u.steun ? STEUN_BREEK : 0) || u.n < 0.3 * u.n0)) breek(slag, u, u.n < 0.3 * u.n0 ? 'na zware verliezen' : '');
      if (u.staat === 'vlucht') {
        const zone = g.kanten[u.kant].zone, randZ = achterBoven(g, u.kant) ? -2 : g.veld.H + 2;
        const snel = u.soort === 'cav' ? 6 : 2.6; u.vorm = u.vorm === 'carre' ? 'linie2' : u.vorm;
        u.a = Math.atan2(0, randZ - u.z);
        const v = (snel / g.veld.meterPerEenheid) * dt; u.z += Math.sign(randZ - u.z) * v;
        const achter = randZ < 0 ? u.z <= zone.z0 + 1 : u.z >= zone.z1 - 1;
        if (achter && kanVerzamelen(u)) { u.staat = 'verzamel'; u.verzamelTijd = VERZAMEL_TIJD; u.a = randZ < 0 ? 0 : Math.PI; u.x = Math.max(zone.x0 + 2, Math.min(zone.x1 - 2, u.x)); u.z = randZ < 0 ? zone.z0 + 1 : zone.z1 - 1; continue; }
        if (u.z < -1 || u.z > g.veld.H + 1) { u.staat = 'weg'; meld(slag, u.naam + ' (' + wie(slag, u) + ') heeft het veld verlaten.', u); }
        continue;
      }
      if (u.staat === 'verzamel') {
        u.verzamelTijd -= dt;
        if (u.verzamelTijd <= 0) { u.staat = 'staan'; u.verzameld = (u.verzameld || 0) + 1; u.moraal = 55; u.bevel = 'auto'; u.doel = null; u.vorm = u.vasteVorm === 'carre' ? 'linie2' : u.vasteVorm; meld(slag, u.naam + ' (' + wie(slag, u) + ') verzamelt zich en gaat opnieuw.', u);
          if (u.thuis) { u.bevel = 'naar'; u.punt = { x: u.thuis.x, z: u.thuis.z, a: u.thuis.a }; u.naAankomst = 'auto'; } }
        continue;
      }
      if (u.onderVuur <= 0 || u.steun) u.moraal = Math.min(u.moraal + (u.onderVuur <= 0 ? 0.08 : 0.04) * dt, (g.kanten[u.kant].eenheden.find((e) => e.id === u.type) || {}).moraal || 95);
      if (u.vecht) { const b = slag.eenheden.find((v) => v.id === u.vecht); if (b && levend(b)) { if (u.staat === 'storm') melee(slag, u, b, dt); continue; } u.vecht = null; u.staat = 'staan'; }
      denk(slag, u, dt);
    }
    // eenheden van dezelfde kant duwen elkaar een beetje opzij
    const lijst = slag.eenheden.filter(levend);
    for (let i = 0; i < lijst.length; i++) for (let j = i + 1; j < lijst.length; j++) {
      const a = lijst[i], b = lijst[j]; if (a.kant !== b.kant || a.vecht || b.vecht) continue;
      const ma = maat(a, g), mb = maat(b, g), min = (Math.min(ma.breed, ma.diep) + Math.min(mb.breed, mb.diep)) * 0.45, d = afst(a.x, a.z, b.x, b.z);
      if (d < min && d > 0.001) { const p = (min - d) * 0.1, dx = (a.x - b.x) / d * p, dz = (a.z - b.z) / d * p; if (!terrein(g, a.x + dx, a.z + dz).water) { a.x += dx; a.z += dz; } if (!terrein(g, b.x - dx, b.z - dz).water) { b.x -= dx; b.z -= dz; } }
    }
    return bekijkEinde(slag, dt);
  }

  function rol(slag, kant) { return slag.g.kanten[kant].rol; }
  function rolVan(slag, u) { return u.rol || rol(slag, u.kant); }      // een versterking kan een eigen rol hebben
  function denk(slag, u, dt) {
    if (u.soort === 'staf') return denkStaf(slag, u, dt);
    const g = slag.g, sdu = sd(u), mpe = g.veld.meterPerEenheid;
    if (u.genie && genieWerk(slag, u, dt)) return;
    const ruiterDichtbij = u.soort === 'inf' ? dichtste(slag, u, (v) => v.soort === 'cav' && afst(u.x, u.z, v.x, v.z) * mpe < CARRE_ALARM) : null;
    // infanterie vormt zelf een carre als er vijandelijke ruiters aankomen, en gaat daarna terug naar haar eigen vorm
    if (sdu.kanCarre && !u.geenCarre && u.vorm !== 'carre' && ruiterDichtbij && u.moraal > 35) { u.vorm = 'carre'; u.vormTijd = CARRE_TIJD; u.rustTijd = 0; eenmaal(slag, u, 'carre', u.naam + ' vormt een carré tegen de ruiters.'); }
    if (u.vorm === 'carre' && u.vasteVorm !== 'carre' && !u.carreBevel) {
      if (!dichtste(slag, u, (v) => v.soort === 'cav' && afst(u.x, u.z, v.x, v.z) * mpe < CARRE_ALARM * 1.5)) { u.rustTijd += dt; if (u.rustTijd > 30) { u.vorm = u.vasteVorm; u.files = Math.min(u.vasteFiles, filesGrens(u.n, u.soort)[1]); u.vormTijd = CARRE_TIJD / 2; } }
      else u.rustTijd = 0;
    }
    if (u.vormTijd > 0) return;
    if (u.stil) { const v = dichtste(slag, u); if (v) draai(u, Math.atan2(v.x - u.x, v.z - u.z), dt, g); return; }

    if (u.bevel === 'terug') {
      const zone = g.kanten[u.kant].zone, achter = achterBoven(g, u.kant) ? zone.z0 + 2 : zone.z1 - 2;
      if (beweeg(slag, u, u.x, achter, sdu.loop, dt)) { u.bevel = 'houd'; eenmaal(slag, u, 'terug', u.naam + ' is teruggetrokken.'); }
      return;
    }
    // 678/434: een bevel van de speler: oprukken naar een plek, of om de vijand heen (flank)
    if (u.bevel === 'naar' && u.punt && naarPlek(slag, u, dt)) return;
    if (u.bevel === 'flank' && naarFlank(slag, u, dt)) return;
    // het doel kiezen
    let doel = null;
    if (u.bevel === 'aanval' && u.doel) { doel = slag.eenheden.find((v) => v.id === u.doel && levend(v)) || null; if (!doel) { u.bevel = 'auto'; u.doel = null; } }
    if (u.soort === 'cav') return denkRuiter(slag, u, dt, doel);
    if (!doel) doel = dichtste(slag, u);
    // 678/430: een eenheid met de opdracht "naar het doel" (Soult bij Austerlitz) loopt naar het doel en vecht onderweg alleen met
    // een vijand die dichtbij komt; op het doel blijft ze staan tot er een vijand in de buurt is
    if (u.naarDoel && u.bevel === 'auto' && u.staat !== 'storm' && doelLijst(g)) {
      const dl = doelLijst(g), dd = dl.reduce((a, b) => (afst(u.x, u.z, a.x, a.z) <= afst(u.x, u.z, b.x, b.z) ? a : b));
      // een vijand IN het doel is altijd aan de beurt: anders staan twee eenheden tegelijk op een groot doel en gebeurt er niets
      const inDoel = dichtste(slag, u, (v) => afst(v.x, v.z, dd.x, dd.z) < dd.r);
      if (inDoel) doel = inDoel;
      const ver = !inDoel && (!doel || afst(u.x, u.z, doel.x, doel.z) * mpe > NAAR_DOEL_VECHT);
      if (ver) {
        if (afst(u.x, u.z, dd.x, dd.z) > dd.r * 0.5) { beweeg(slag, u, dd.x, dd.z, u.vorm === 'colonne' ? sdu.loop * 1.25 : sdu.loop, dt); return; }
        if (doel) draai(u, Math.atan2(doel.x - u.x, doel.z - u.z), dt, g);
        return;
      }
    }
    if (!doel) return;
    const d = afst(u.x, u.z, doel.x, doel.z), m = Math.max(0, totRand(doel, u.x, u.z, g) - maat(u, g).diep / 2) * mpe;
    const doelA = Math.atan2(doel.x - u.x, doel.z - u.z), verdedig = (rolVan(slag, u) === 'verdediging' && u.bevel === 'auto') || u.bevel === 'houd';
    if (u.soort === 'kan') {
      const inBereik = m < sdu.vuur;
      if (inBereik) { const ok = draai(u, doelA, dt, g); if (ok && u.laad <= 0 && u.vuurVrij !== false) { vuurKanon(slag, u, doel, d); u.laad = m < SCHROOT ? 20 : sdu.laad; } }
      else if (!verdedig) beweeg(slag, u, doel.x, doel.z, sdu.loop, dt);
      return;
    }
    // bajonet: dichtbij, sterker van moraal, en (als aanvaller of na bevel) vooruit
    if (u.staat === 'storm') {
      if (totRand(doel, u.x, u.z, g) < maat(u, g).diep / 2 + 0.5) { u.vecht = doel.id; doel.vecht = doel.vecht || u.id; return; }
      beweeg(slag, u, doel.x, doel.z, sdu.storm, dt);
      if (u.moraal < 45) { u.staat = 'staan'; meld(slag, 'De aanval van ' + u.naam + ' loopt vast.', u); }
      return;
    }
    if (u.bajonetBevel && u.vorm !== 'carre' && m < STORM_AFSTAND * 1.5 && u.moraal >= 35 && doel.soort !== 'cav') { u.bajonetBevel = false; u.staat = 'storm'; meld(slag, u.naam + ' (' + wie(slag, u) + ') valt op bevel aan met de bajonet.', u); return; }
    const magStorm = u.vorm !== 'carre' && m < STORM_AFSTAND && u.moraal >= 55 && u.moraal > doel.moraal + 5 && (!verdedig || u.kruit <= 0 || doel.n < doel.n0 * 0.6) && doel.soort !== 'cav'
      // eerst vuren, dan pas de bajonet: de vijand moet al geschokt zijn, geen kruit meer hebben, of er is al vaak gevuurd
      && (doel.moraal < 65 || (doel.kruit <= 0 && doel.soort !== 'kan') || (u.salvos || 0) >= 10 || u.bevel === 'aanval');
    // 678/429: ongeladen geweren (zoals de colonnes bij Yorktown): niet vuren, meteen met de bajonet zodra de vijand dichtbij is
    const bajonetStorm = u.bajonet && !verdedig && u.vorm !== 'carre' && m < STORM_AFSTAND && u.moraal >= 50 && doel.soort !== 'cav';
    if (bajonetStorm) { u.staat = 'storm'; meld(slag, u.naam + ' (' + wie(slag, u) + ') stormt met de bajonet, zonder te schieten.', u); return; }
    if (magStorm) { u.staat = 'storm'; meld(slag, u.naam + ' (' + wie(slag, u) + ') valt aan met de bajonet.', u); return; }
    // een verdediger wacht tot de vijand dichtbij is; met weinig kruit nog langer (zoals de militie bij Bunker Hill)
    const vuurAf = verdedig ? Math.max(u.kruit === Infinity ? 100 : 70, u.sd && sdu.mik > 100 ? sdu.mik : 0) : sdu.mik;   // 678/433: een schutter met een getrokken geweer wacht niet tot 100 m
    if (u.bajonet && !verdedig) { beweeg(slag, u, doel.x, doel.z, u.vorm === 'colonne' ? sdu.loop * 1.25 : sdu.loop, dt); return; }
    if (m <= vuurAf) {
      const ok = draai(u, doelA, dt, g);
      if (ok && u.laad <= 0 && u.vuurVrij !== false) { vuurInfanterie(slag, u, doel, d); u.laad = sdu.laad; }
      return;
    }
    if (verdedig) { draai(u, doelA, dt, g); return; }
    if (u.bajonetBevel) { beweeg(slag, u, doel.x, doel.z, u.vorm === 'colonne' ? sdu.loop * 1.25 : sdu.loop, dt); return; }
    beweeg(slag, u, doel.x, doel.z, u.vorm === 'colonne' ? sdu.loop * 1.25 : sdu.loop, dt);
  }

  function denkRuiter(slag, u, dt, gekozen) {
    const g = slag.g, sdu = sd(u), mpe = g.veld.meterPerEenheid;
    if (u.rustTijd > 0) { u.rustTijd -= dt; return; }
    const verdedig = (rolVan(slag, u) === 'verdediging' && u.bevel === 'auto') || u.bevel === 'houd';
    let doel = gekozen;
    if (!doel) {
      // ruiters zoeken een doel dat GEEN carre is: kanonnen en eenheden in linie; liefst van opzij
      let best = null, bs = Infinity;
      for (const v of vijanden(slag, u)) {
        const d = afst(u.x, u.z, v.x, v.z) * mpe;
        if (verdedig && d > 500) continue;
        let score = d + (v.vorm === 'carre' ? 5000 : 0) + (v.soort === 'cav' ? 200 : 0) - (v.soort === 'kan' ? 150 : 0) - (v.soort === 'licht' ? 100 : 0) - (v.gevlucht ? 0 : 0);
        if (score < bs) { bs = score; best = v; }
      }
      doel = best;
    }
    if (!doel) return;
    if (doel.vorm === 'carre' && u.bevel !== 'aanval') { u.doel = null; if (!verdedig) { const z = g.kanten[u.kant].zone; beweeg(slag, u, u.x, (z.z0 + z.z1) / 2, sdu.loop, dt); } return; }
    const m = Math.max(0, totRand(doel, u.x, u.z, g)) * mpe;
    if (u.staat === 'storm') {
      if (totRand(doel, u.x, u.z, g) < maat(u, g).diep / 2 + 0.5) { u.vecht = doel.id; return; }
      beweeg(slag, u, doel.x, doel.z, sdu.storm, dt);
      return;
    }
    // naar een punt NAAST de vijand, daarna erin: zo komt de aanval van opzij
    const md = maat(doel, g), l = lokaal(doel, u.x, u.z), [sx, sz] = opzij(doel.a), [fx, fz] = vooruit(doel.a);
    const kant = l.s >= 0 ? 1 : -1, px = doel.x + sx * kant * (md.breed / 2 + 3) - fx * md.diep * 0.3, pz = doel.z + sz * kant * (md.breed / 2 + 3) - fz * md.diep * 0.3;
    const naast = Math.abs(l.s) > md.breed / 2 || l.f < -md.diep / 2;
    if ((naast && m < 160) || m < 40 || doel.soort === 'kan' && m < 200) { u.staat = 'storm'; meld(slag, u.naam + ' (' + wie(slag, u) + ') stormt op ' + doel.naam + ' in.', u); return; }
    if (verdedig && m > 400) { draai(u, Math.atan2(doel.x - u.x, doel.z - u.z), dt, g); return; }
    beweeg(slag, u, px, pz, sdu.loop, dt);
  }

  // ======================= 678/434: BEVELEN EN STRATEGIEEN VAN DE SPELER =======================
  // Een bevel komt altijd via geefBevel() (de pagina en de test gebruiken dezelfde weg). Een strategie zet meer eenheden tegelijk
  // neer via dezelfde functie, eventueel met een wachttijd of een voorwaarde (slag.plan). De tegenstander gebruikt dit niet: die
  // vecht zoals altijd ('auto'), zodat de historische uitkomsten niet veranderen.
  const BEVELEN = ['oprukken', 'aanval', 'houd', 'terug', 'vuurbevel', 'vuur', 'bajonet', 'carre', 'flank', 'auto'];
  const NAAR_VECHT = 220;            // m: wie oprukt, blijft staan en vecht als een vijand zo dichtbij is (spelkeuze)
  const FLANK_RUIM = 5;              // veld-eenheden naast de vijand, waar een flankaanval vandaan komt
  function naarPlek(slag, u, dt) {
    const g = slag.g, sdu = sd(u), mpe = g.veld.meterPerEenheid, p = u.punt;
    // onderweg: een vijand dichtbij gaat voor (de infanterie vuurt, de ruiters stormen erop in), behalve op de terugweg
    if (!u.puntTerug && u.soort !== 'staf') {
      const v = dichtste(slag, u, (w) => afst(u.x, u.z, w.x, w.z) * mpe < (u.soort === 'kan' ? sdu.vuur * 0.8 : NAAR_VECHT) && !(u.soort === 'cav' && w.vorm === 'carre'));
      if (v) { if (u.soort === 'cav') { u.bevel = 'aanval'; u.doel = v.id; } return false; }
    }
    const snel = u.puntTerug ? sdu.loop * 0.9 : u.vorm === 'colonne' ? sdu.loop * 1.25 : sdu.loop;
    if (beweeg(slag, u, p.x, p.z, snel, dt) || afst(u.x, u.z, p.x, p.z) < 0.6) {
      const na = u.naAankomst || 'houd'; u.punt = null; u.puntTerug = false;
      if (p.a != null) u.a = p.a;
      u.bevel = na === 'aanval' ? 'auto' : na; if (na === 'aanval') u.bajonetBevel = u.soort === 'inf' || u.soort === 'licht';
      if (!u.rit) eenmaal(slag, u, 'aangekomen' + Math.round(slag.t), u.naam + ' (' + wie(slag, u) + ') is op zijn plek.');   // een rit van de aanvoerder komt niet in het logboek
    }
    return true;
  }
  function flankPunt(slag, u, doel) {
    const g = slag.g, md = maat(doel, g), l = lokaal(doel, u.x, u.z), [sx, sz] = opzij(doel.a), [fx, fz] = vooruit(doel.a);
    const kant = u.flankKant || (l.s >= 0 ? 1 : -1);
    return { x: doel.x + sx * kant * (md.breed / 2 + FLANK_RUIM) - fx * md.diep * 0.5, z: doel.z + sz * kant * (md.breed / 2 + FLANK_RUIM) - fz * md.diep * 0.5 };
  }
  function naarFlank(slag, u, dt) {
    const doel = slag.eenheden.find((v) => v.id === u.doel && levend(v));
    if (!doel) { u.bevel = 'auto'; u.doel = null; return false; }
    const p = flankPunt(slag, u, doel);
    if (afst(u.x, u.z, p.x, p.z) < 2.5 || beweeg(slag, u, p.x, p.z, sd(u).loop * (u.vorm === 'colonne' ? 1.25 : 1), dt)) {
      // naast de vijand: draaien en erin, van opzij
      u.bevel = 'aanval'; u.bajonetBevel = u.soort === 'inf' || u.soort === 'licht';
      meld(slag, u.naam + ' (' + wie(slag, u) + ') staat naast ' + doel.naam + ' en valt van opzij aan.', u);
    }
    return true;
  }
  // het plan: bevelen die later ingaan (na een tijd, of als er een gat in de vijandelijke linie valt)
  function planTik(slag) {
    if (!slag.plan || !slag.plan.length) return;
    const blijft = [];
    for (const s of slag.plan) {
      const klaar = s.t != null ? slag.t >= s.t : s.als === 'gat' ? slag.eenheden.some((v) => v.kant !== s.kant && v.soort !== 'staf' && (v.gevlucht || v.staat === 'vlucht')) : true;
      if (!klaar) { blijft.push(s); continue; }
      const lijst = slag.eenheden.filter((u) => s.ids.includes(u.id) && levend(u));
      if (lijst.length) { voerUit(slag, lijst, s.wat, s.o || {}); if (s.zin) meld(slag, s.zin, lijst[0]); }
    }
    slag.plan = blijft;
  }
  // geefBevel: de ENE ingang voor een bevel van de speler. lijst = eenheden (of ids), wat = een van BEVELEN, o = {x, z, doel, wacht}
  function geefBevel(slag, lijst0, wat, o) {
    o = o || {};
    if (!BEVELEN.includes(wat)) return { zin: 'Dat bevel bestaat niet.', n: 0 };
    const lijst = (lijst0 || []).map((x) => (typeof x === 'string' ? slag.eenheden.find((u) => u.id === x) : x)).filter((u) => u && levend(u));
    if (!lijst.length) return { zin: 'Kies eerst een eigen eenheid.', n: 0 };
    if (o.wacht > 0) { voerUit(slag, lijst, 'houd', {}); (slag.plan = slag.plan || []).push({ t: slag.t + o.wacht, ids: lijst.map((u) => u.id), wat, o: Object.assign({}, o, { wacht: 0 }), kant: lijst[0].kant }); return { zin: 'Over ' + Math.round(o.wacht) + ' s: ' + wat + '.', n: lijst.length }; }
    return voerUit(slag, lijst, wat, o);
  }
  function voerUit(slag, lijst, wat, o) {
    const g = slag.g; let n = 0;
    const doel = o.doel ? slag.eenheden.find((v) => v.id === o.doel && levend(v)) : null;
    // meer eenheden naar een plek: naast elkaar neerzetten, niet op een hoop
    const breedte = lijst.reduce((s, u) => s + maat(u, g).breed + 1, 0);
    let schuif = -breedte / 2, richting = o.x != null ? Math.atan2(o.x - lijst.reduce((s, u) => s + u.x, 0) / lijst.length, o.z - lijst.reduce((s, u) => s + u.z, 0) / lijst.length) : 0;
    const [sx, sz] = opzij(richting);
    for (const u of lijst) {
      if (u.soort === 'staf' && !['oprukken', 'houd', 'terug', 'auto'].includes(wat)) continue;
      if (u.soort === 'staf') u.rit = !!o.rit;   // 678/521: alleen een rit van de aanvoerder stuurt de staf echt (zie denkStaf)
      const w = maat(u, g).breed + 1, mid = schuif + w / 2; schuif += w;
      if (u.staat === 'storm' && !u.vecht && wat !== 'bajonet') u.staat = 'staan';
      u.punt = null; u.puntTerug = false; u.naAankomst = null; u.bajonetBevel = false; u.houdTot = 0; u.stil = false;
      if (wat !== 'carre' && u.carreBevel) { u.carreBevel = false; if (u.vorm === 'carre') { u.vorm = u.vasteVorm === 'carre' ? 'linie2' : u.vasteVorm; u.vormTijd = CARRE_TIJD; } }
      if (wat === 'auto') { u.bevel = 'auto'; u.doel = null; u.reserve = false; }
      else if (wat === 'houd') { u.doel = null; if (o.x != null) { u.bevel = 'naar'; u.punt = { x: o.x + sx * mid, z: o.z + sz * mid, a: o.a }; u.naAankomst = 'houd'; } else u.bevel = 'houd'; }
      else if (wat === 'oprukken') { if (o.x == null) continue; u.doel = null; u.bevel = 'naar'; u.punt = { x: o.x + sx * mid, z: o.z + sz * mid, a: o.a }; u.naAankomst = o.daarna || 'houd'; }
      else if (wat === 'terug') {
        u.doel = null; u.reserve = false;
        if (o.x != null) { u.bevel = 'naar'; u.punt = { x: o.x + sx * mid, z: o.z + sz * mid, a: u.a }; u.puntTerug = true; u.naAankomst = 'houd'; }
        else u.bevel = 'terug';
      }
      else if (wat === 'aanval') { if (!doel) continue; u.bevel = 'aanval'; u.doel = doel.id; u.reserve = false; }
      else if (wat === 'bajonet') {
        const d = doel || dichtste(slag, u); if (!d) continue;
        u.bevel = 'aanval'; u.doel = d.id; u.reserve = false; if (u.soort === 'inf' || u.soort === 'licht') u.bajonetBevel = true;
        if (u.vorm === 'carre') { u.carreBevel = false; u.vorm = u.vasteVorm === 'carre' ? 'linie2' : u.vasteVorm; }
      }
      // flank: de kant ligt vast bij het bevel (wie recht voor de vijand staat, wisselt anders elke stap van kant)
      else if (wat === 'flank') { if (!doel) continue; u.doel = doel.id; u.reserve = false; u.flankKant = o.flankKant || Math.sign(lokaal(doel, u.x, u.z).s) || 1; u.bevel = u.soort === 'cav' ? 'aanval' : u.soort === 'kan' ? 'aanval' : 'flank'; }
      else if (wat === 'vuurbevel') { u.vuurVrij = false; if (u.bevel === 'auto') u.bevel = 'houd'; }
      else if (wat === 'vuur') { u.vuurVrij = true; u.laad = Math.min(u.laad, 1); }
      else if (wat === 'carre') { if (!sd(u).kanCarre) continue; if (u.vorm !== 'carre') { u.vorm = 'carre'; u.vormTijd = CARRE_TIJD; } u.carreBevel = true; u.bevel = 'houd'; u.doel = null; }
      if (wat !== 'vuurbevel' && wat !== 'vuur' && wat !== 'carre' && wat !== 'houd' && u.vuurVrij === false && wat !== 'terug') u.vuurVrij = true;
      n++;
    }
    const ev = { oprukken: 'rukt op', aanval: 'valt aan', houd: 'houdt stand', terug: 'trekt terug', vuurbevel: 'wacht met vuren tot jij Vuur! zegt', vuur: 'vuurt', bajonet: 'valt aan met de bajonet', carre: 'vormt een carré', flank: 'gaat om de vijand heen', auto: 'vecht zelf' };
    const mv = { oprukken: 'rukken op', aanval: 'vallen aan', houd: 'houden stand', terug: 'trekken terug', vuurbevel: 'wachten met vuren tot jij Vuur! zegt', vuur: 'vuren', bajonet: 'vallen aan met de bajonet', carre: 'vormen een carré', flank: 'gaan om de vijand heen', auto: 'vechten zelf' };
    const zin = n ? (n === 1 ? lijst.find((u) => u.soort !== 'staf' || ['oprukken', 'houd', 'terug', 'auto'].includes(wat)).naam + ' ' + ev[wat] : n + ' eenheden ' + mv[wat]) + '.' : 'Dat kan deze eenheid niet.';
    return { zin, n };
  }

  // --- de strategieen: meer eenheden tegelijk, op een manier die echt gebruikt is ---
  const STRATEGIEEN = [
    { id: 'tang', naam: 'Tang', uitleg: 'Het midden houdt vast, de vleugels gaan er links en rechts omheen.', wanneer: 'Je bent sterker dan de vijand, en er is ruimte opzij.' },
    { id: 'flankL', naam: 'Flank links', uitleg: 'Ruiters en de linkervleugel gaan links om de vijand heen.', wanneer: 'Links van de vijand is open veld en hij kijkt vooruit.' },
    { id: 'flankR', naam: 'Flank rechts', uitleg: 'Ruiters en de rechtervleugel gaan rechts om de vijand heen.', wanneer: 'Rechts van de vijand is open veld en hij kijkt vooruit.' },
    { id: 'doorbraak', naam: 'Doorbraak', uitleg: 'Kanonnen op het midden, colonnes erin, ruiters door het gat.', wanneer: 'Het midden van de vijand is dun en je hebt kanonnen.' },
    { id: 'schuinL', naam: 'Schuin links', uitleg: 'De linkervleugel valt aan, een voor een; de rechter wacht.', wanneer: 'Je bent kleiner: wees sterk op een plek, niet overal.' },
    { id: 'schuinR', naam: 'Schuin rechts', uitleg: 'De rechtervleugel valt aan, een voor een; de linker wacht.', wanneer: 'Je bent kleiner: wees sterk op een plek, niet overal.' },
    { id: 'schijn', naam: 'Schijnaftocht', uitleg: 'Het midden wijkt, de vijand volgt, dan slaan allen terug.', wanneer: 'De vijand valt graag aan en je hebt ruiters.' },
    { id: 'diepte', naam: 'Diepte', uitleg: 'Twee linies: de achterste springt in waar de voorste breekt.', wanneer: 'De vijand slaat hard toe en je wilt niet breken.' },
    { id: 'heuvel', naam: 'Heuvel', uitleg: 'Vuurlinie op de hoogste plek, ruiters erachter.', wanneer: 'Er ligt een heuvel bij jou en de vijand komt.' },
    { id: 'reserve', naam: 'Reserve los', uitleg: 'Alle eenheden die wachten gaan nu de strijd in.', wanneer: 'De strijd hangt in de lucht: nu alles erin.' },
  ];
  // de ligging van de twee legers: midden van ons leger, richting naar de vijand, en per eenheid "opzij" en "vooruit"
  function ligging(slag, kant) {
    const eigen = slag.eenheden.filter((u) => u.kant === kant && levend(u) && u.soort !== 'staf');
    const vij = slag.eenheden.filter((u) => u.kant !== kant && levend(u) && u.soort !== 'staf');
    if (!eigen.length || !vij.length) return null;
    const m = (l) => ({ x: l.reduce((s, u) => s + u.x, 0) / l.length, z: l.reduce((s, u) => s + u.z, 0) / l.length });
    const O = m(eigen), E = m(vij), a = Math.atan2(E.x - O.x, E.z - O.z), [fx, fz] = vooruit(a), [sx, sz] = opzij(a);
    // rechts zoals de speler het ziet, kijkend naar de vijand: het scherm spiegelt z, dus rechts = opzij (LINKS_TEKEN = -1).
    // Nagekeken in de browser (check_linieslag_bevelen): "Flank links" gaat op het scherm naar links.
    const rx = sx * -LINKS_TEKEN, rz = sz * -LINKS_TEKEN;
    const zij = (u) => (u.x - O.x) * rx + (u.z - O.z) * rz, voor = (u) => (u.x - O.x) * fx + (u.z - O.z) * fz;   // zij: hoe ver naar rechts
    return { eigen, vij, O, E, a, fx, fz, rx, rz, zij, voor };
  }
  const LINKS_TEKEN = -1;
  function strategie(slag, kant, id) {
    const L = ligging(slag, kant); if (!L) return { zin: 'Er is niemand meer om te bevelen.', n: 0 };
    const g = slag.g, { eigen, vij, zij, voor } = L;
    const plan = (slag.plan = (slag.plan || []).filter((s) => s.kant !== kant));     // een nieuwe strategie vervangt het oude plan
    const ids = (l) => l.map((u) => u.id);
    const geef = (l, wat, o) => (l.length ? voerUit(slag, l, wat, o || {}).n : 0);
    const later = (l, wat, o, t, zin) => { if (l.length) plan.push({ t: slag.t + t, ids: ids(l), wat, o, kant, zin }); };
    const inf = eigen.filter((u) => u.soort === 'inf' || u.soort === 'licht'), cav = eigen.filter((u) => u.soort === 'cav'), kan = eigen.filter((u) => u.soort === 'kan');
    const opZij = (l) => l.slice().sort((a, b) => zij(a) - zij(b));        // van links naar rechts
    const derden = (l) => { const s = opZij(l), k = Math.max(1, Math.round(s.length / 3)); return s.length < 3 ? { l: s.slice(0, 1), m: [], r: s.slice(1) } : { l: s.slice(0, k), m: s.slice(k, s.length - k), r: s.slice(s.length - k) }; };
    // 678/436: de vleugels van de VOORSTE linie van de vijand, niet een eenheid diep achter die linie. Bij Leuthen stonden
    // huzaren ver achter de Oostenrijkse linkervleugel; "Schuin rechts" stuurde de Pruisen daarom langs de hele linie.
    const vijVoor = (() => { const l = vij.filter((u) => u.soort !== 'kan'), basis = l.length ? l : vij, m = Math.min(...basis.map(voor)); return basis.filter((u) => voor(u) <= m + 12); })();
    const vijZij = opZij(vijVoor), vLinks = vijZij[0], vRechts = vijZij[vijZij.length - 1];
    const vMidden = vij.slice().sort((a, b) => Math.abs(zij(a) - (zij(vLinks) + zij(vRechts)) / 2) - Math.abs(zij(b) - (zij(vLinks) + zij(vRechts)) / 2))[0];
    const steunVuur = (d) => { for (const k of kan) { k.vuurVrij = true; } geef(kan, 'aanval', { doel: d.id }); };   // een grote batterij: alle kanonnen op een doel
    const linksRechts = (l) => { const s = opZij(l), h = Math.ceil(s.length / 2); return [s.slice(0, h), s.slice(h)]; };
    const kantVan = (d, links) => Math.sign(lokaal(d, d.x + (links ? -1 : 1) * L.rx, d.z + (links ? -1 : 1) * L.rz).s) || 1;   // de kant van d die naar links (of rechts) wijst
    let zin = '', n = 0;
    if (id === 'tang') {
      const d = derden(inf), [cl, cr] = linksRechts(cav);
      n += geef(d.m, 'houd'); for (const u of d.m) u.vuurVrij = true;
      n += geef(d.l.concat(cl), 'flank', { doel: vLinks.id, flankKant: kantVan(vLinks, true) });
      n += geef(d.r.concat(cr), 'flank', { doel: vRechts.id, flankKant: kantVan(vRechts, false) });
      steunVuur(vMidden); n += kan.length;
      zin = 'Tang: het midden houdt vast, de vleugels gaan links en rechts om de vijand heen.';
    } else if (id === 'flankL' || id === 'flankR') {
      const links = id === 'flankL', d = derden(inf), vleugel = links ? d.l : d.r, rest = d.m.concat(links ? d.r : d.l), doel = links ? vLinks : vRechts;
      n += geef(vleugel.concat(cav), 'flank', { doel: doel.id, flankKant: kantVan(doel, links) });
      n += geef(rest, 'houd'); steunVuur(doel); n += kan.length;
      zin = 'Flank ' + (links ? 'links' : 'rechts') + ': ruiters en de ' + (links ? 'linker' : 'rechter') + 'vleugel gaan om ' + doel.naam + ' heen.';
    } else if (id === 'doorbraak') {
      const d = derden(inf), spits = d.m.length ? d.m : d.l.concat(d.r);
      for (const u of spits) if (u.soort === 'inf' && u.vorm !== 'carre') zetVorm(u, 'colonne');
      steunVuur(vMidden); n += kan.length;
      n += geef(spits, 'oprukken', { x: vMidden.x - L.fx * 4, z: vMidden.z - L.fz * 4, daarna: 'aanval' });
      if (d.m.length) n += geef(d.l.concat(d.r), 'houd');
      n += geef(cav, 'houd'); for (const c of cav) c.reserve = false;
      if (cav.length) plan.push({ als: 'gat', ids: ids(cav), wat: 'oprukken', o: { x: vMidden.x + L.fx * 6, z: vMidden.z + L.fz * 6, daarna: 'aanval' }, kant, zin: 'Er is een gat in de linie: de ruiters gaan erdoor.' });
      zin = 'Doorbraak: de kanonnen beschieten het midden, colonnes vallen aan, de ruiters wachten op een gat.';
    } else if (id === 'schuinL' || id === 'schuinR') {
      const links = id === 'schuinL', s = opZij(inf), h = Math.ceil(s.length / 2), aanval = links ? s.slice(0, h) : s.slice(h).reverse(), weiger = links ? s.slice(h) : s.slice(0, h);
      const doel = links ? vLinks : vRechts;
      n += geef(weiger, 'houd');
      aanval.forEach((u, i) => { const p = { x: doel.x - L.fx * 3 + L.rx * (links ? 1 : -1) * i * 4, z: doel.z - L.fz * 3 + L.rz * (links ? 1 : -1) * i * 4 };
        if (i === 0) n += geef([u], 'oprukken', Object.assign(p, { daarna: 'aanval' })); else { later([u], 'oprukken', Object.assign(p, { daarna: 'aanval' }), i * 20); voerUit(slag, [u], 'houd', {}); n++; } });
      n += geef(cav, 'flank', { doel: doel.id, flankKant: kantVan(doel, links) });
      steunVuur(doel); n += kan.length;
      zin = 'Schuin ' + (links ? 'links' : 'rechts') + ': de ' + (links ? 'linker' : 'rechter') + 'vleugel valt aan, een eenheid na de andere; de andere vleugel wacht.';
    } else if (id === 'schijn') {
      const d = derden(inf), wijk = d.m.length ? d.m : inf;
      for (const u of wijk) { voerUit(slag, [u], 'terug', { x: u.x - L.fx * 8, z: u.z - L.fz * 8 }); n++; }
      if (d.m.length) n += geef(d.l.concat(d.r), 'houd');
      n += geef(cav, 'houd');
      later(wijk, 'bajonet', {}, 45, 'Het midden keert om en slaat terug!');
      if (cav.length) later(cav, 'flank', { doel: vMidden.id }, 45, null);
      zin = 'Schijnaftocht: het midden wijkt; na driekwart minuut keert het om, en de ruiters vallen van opzij aan.';
    } else if (id === 'diepte') {
      const s = inf.slice().sort((a, b) => voor(b) - voor(a)), h = Math.ceil(s.length / 2), voorste = s.slice(0, h), achterste = s.slice(h);
      n += geef(voorste, 'houd');
      const front = voorste.length ? Math.min(...voorste.map(voor)) : 0;
      for (const u of achterste) { const terug = voor(u) - (front - 10); voerUit(slag, [u], 'houd', terug > 0 ? { x: u.x - L.fx * terug, z: u.z - L.fz * terug } : {}); u.reserve = true; n++; }
      n += geef(cav, 'houd'); for (const c of cav) c.reserve = true;
      zin = 'Diepte: de voorste linie houdt stand; de tweede linie en de ruiters springen in waar de voorste breekt.';
    } else if (id === 'heuvel') {
      const z = g.kanten[kant].zone; let best = null;
      for (let x = z.x0 + 2; x <= z.x1 - 2; x += 2) for (let zz = z.z0 + 1; zz <= z.z1 - 1; zz += 2) { const t = terrein(g, x, zz); if (t.water) continue; if (!best || t.hoogte > best.h) best = { x, z: zz, h: t.hoogte }; }
      if (!best || best.h < 0.5) return { zin: 'Er is geen heuvel in jouw gebied.', n: 0 };
      n += geef(inf.concat(kan), 'houd', { x: best.x, z: best.z, a: L.a });
      n += geef(cav, 'houd', { x: best.x - L.fx * 8, z: best.z - L.fz * 8, a: L.a }); for (const c of cav) c.reserve = true;
      zin = 'Heuvel: de vuurlinie gaat op de hoogste plek staan; de ruiters wachten erachter.';
    } else if (id === 'reserve') {
      const wacht = eigen.filter((u) => u.reserve || u.houdTot || u.bevel === 'houd');
      for (const u of wacht) { u.reserve = false; u.houdTot = 0; }
      n += geef(wacht, 'auto');
      slag.plan = plan.filter((s) => s.kant !== kant);
      zin = n ? 'De reserve gaat de strijd in: ' + n + ' eenheden.' : 'Er wacht geen reserve.';
    } else return { zin: 'Die strategie bestaat niet.', n: 0 };
    meld(slag, zin);
    return { zin, n };
  }

  // 678/429: een gevecht heeft een doel (g.doel) of meer doelen (g.doelen, zoals de schansen 9 en 10 bij Yorktown)
  function doelLijst(g) { return g.doelen && g.doelen.length ? g.doelen : g.doel ? [g.doel] : null; }
  function bekijkEinde(slag, dt) {
    const g = slag.g;
    for (const k of [0, 1]) {
      // 678/433: kanonnen zonder voetvolk of ruiters houden geen veld; de bediening laat ze achter (bij Waterloo bleven de Franse
      // kanonnen staan). Staat er alleen nog geschut, dan is het leger gebroken.
      // 678/437: net zo min een eenheid die niet aanvalt (`stil`): de reserve van Tarleton reed weg toen de rest gebroken was
      if (!slag.eenheden.some((u) => u.kant === k && u.soort !== 'staf' && u.soort !== 'kan' && !u.stil && doetNogMee(u))) return eindig(slag, 1 - k, 'vernietigd');
    }
    const doelen = doelLijst(g);
    if (doelen) {
      const aanv = g.kanten[0].rol === 'aanval' ? 0 : 1, verd = 1 - aanv;
      if (!slag.doelTijden) { slag.doelTijden = doelen.map(() => 0); slag.genomen = doelen.map(() => false); }
      doelen.forEach((d, i) => {
        if (slag.genomen[i]) return;
        const binnen = (u) => levend(u) && afst(u.x, u.z, d.x, d.z) < d.r;
        const a = slag.eenheden.some((u) => u.kant === aanv && binnen(u) && u.soort !== 'kan'), v = slag.eenheden.some((u) => u.kant === verd && binnen(u));
        // 678/430: een doel kan een eigen houdtijd hebben (d.houd, in s); dan zegt de melding hoe lang nog
        if (a && !v) { slag.doelTijden[i] += dt; if (slag.doelTijden[i] === dt) meld(slag, ww(slag, aanv, 'staan', 'staat') + (d.op ? ' op ' : ' in ') + d.naam + '.' + (d.houd ? ' Ze moeten er ' + Math.round(d.houd / 60) + ' minuten blijven.' : '')); }
        else slag.doelTijden[i] = 0;
        // 678/429: met meer doelen telt elk doel apart; een genomen schans blijft genomen
        if (slag.doelTijden[i] >= (d.houd || DOEL_TIJD) && doelen.length > 1) { slag.genomen[i] = true; meld(slag, ww(slag, aanv, 'nemen', 'neemt') + ' ' + d.naam + ' in.'); }
      });
      slag.doelTijd = Math.max(...slag.doelTijden);
      if (doelen.length === 1 ? slag.doelTijden[0] >= (doelen[0].houd || DOEL_TIJD) : slag.genomen.every(Boolean)) return eindig(slag, aanv, 'doel');
      if (slag.t >= g.maxTijd) return eindig(slag, verd, 'tijd');
    } else if (slag.t >= g.maxTijd) {
      const kracht = [0, 1].map((k) => slag.eenheden.filter((u) => u.kant === k && levend(u)).reduce((s, u) => s + u.n, 0));
      return eindig(slag, kracht[0] >= kracht[1] ? 0 : 1, 'tijd');
    }
    return null;
  }
  function eindig(slag, winnaar, reden) {
    const g = slag.g, man = g.schaal.manPerFiguur;
    const per = [0, 1].map((k) => {
      const lijst = slag.eenheden.filter((u) => u.kant === k);
      const begin = lijst.reduce((s, u) => s + u.n0, 0), over = lijst.reduce((s, u) => s + Math.max(0, u.n), 0);
      // in man telt alleen wie echt man is: een kanonmodel is een stuk geschut, geen honderd soldaten
      const mens = lijst.filter((u) => u.soort !== 'kan'), mBegin = mens.reduce((s, u) => s + u.n0, 0), mOver = mens.reduce((s, u) => s + Math.max(0, u.n), 0);
      return { begin, verlies: begin - over, beginMan: mBegin * man, verliesMan: (mBegin - mOver) * man, gevlucht: lijst.filter((u) => u.gevlucht).length, eenheden: lijst.length };
    });
    const verl = 1 - winnaar; let zin = reden === 'doel' ? ww(slag, winnaar, 'nemen', 'neemt') + ' ' + (g.doelenNaam || g.doel.naam) + ' in.' : reden === 'tijd' ? ww(slag, winnaar, 'houden', 'houdt') + ' stand tot de avond.' : (eenLeger(slag, verl) ? hoofd(g.kanten[verl].inZin || 'het ' + kantNaam(slag, verl)) : 'Het leger van de ' + (g.kanten[verl].inZin || kantNaam(slag, verl))) + ' is gebroken.';
    // 678/429: met meer doelen (de schansen bij Yorktown) zegt de uitslag wat de aanvaller innam, ook als de verdediger eerst vluchtte
    const dl = doelLijst(g);
    if (reden === 'vernietigd' && dl && dl.length > 1 && g.kanten[winnaar].rol === 'aanval') zin = ww(slag, winnaar, 'nemen', 'neemt') + ' ' + (g.doelenNaam || dl.map((d) => d.naam).join(' en ')) + ' in.';
    meld(slag, zin);
    slag.uitslag = { winnaar, reden, zin, per, tijd: slag.t, klok: klok(slag) };
    return slag.uitslag;
  }

  const LinieKern = {
    SOORT, VORMEN, terrein, maat, plekken, hoeken, totRand, maakEenheid, plekReden, kostenVan, aantalVan, magErbij, vanLijn, zetVorm,
    zetBreedte, filesGrens, doetNogMee, doelLijst, wachtNog, wie, kanVerzamelen, autoOpstelling, historisch, maakSlag, stap, klok, levend, rijen, vormVanFiles, achterTop, lokaal, totLijn,
    CARRE_ALARM, STORM_AFSTAND, SCHROOT, DOEL_TIJD,
    BEVELEN, STRATEGIEEN, geefBevel, strategie, ligging, flankPunt, LINKS_TEKEN, spelerSchot,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LinieKern;
  else wortel.LinieKern = LinieKern;
})(typeof window !== 'undefined' ? window : globalThis);
