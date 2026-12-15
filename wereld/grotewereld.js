// 678/409: DE GROTE WERELD van Havenoorlog (docs/havenoorlog-grote-wereld.md), stap 1: de wereldstand en de overzichtskaart.
// Een doorlopende wereld van gebieden; een missie speelt in een gebied, en wat je wint blijft liggen. Dit bestand rekent alleen
// (geen scherm, geen klok, geen toeval); oorlog.html tekent en speelt. Opslag: EEN sleutel, 'oorlog-wereld', klein gehouden.
(function (wortel) {
  'use strict';
  const SLEUTEL = 'oorlog-wereld';
  // De veertien gebieden van het verhaal (missie = index in HAVEN_MISSIES). x/y = plek op de overzichtskaart (0..4 en 0..5,
  // in een raster van zeshoeken). De buren volgen het verhaal (een keten) met een paar zijpaden binnen een hoofdstuk, zodat je
  // soms kunt kiezen maar het verhaal niet uit de bocht vliegt.
  const GEBIEDEN = [
    { id: 0, missie: 0, x: 0, y: 0, buren: [1] },
    { id: 1, missie: 1, x: 1, y: 0, buren: [0, 2, 14] },
    { id: 2, missie: 2, x: 2, y: 0, buren: [1, 3, 4, 14] },
    { id: 3, missie: 3, x: 3, y: 0, buren: [2, 4, 5] },
    { id: 4, missie: 4, x: 2, y: 1, buren: [2, 3, 5, 14] },
    { id: 5, missie: 5, x: 3, y: 1, buren: [3, 4, 6, 19] },
    { id: 6, missie: 6, x: 2, y: 2, buren: [5, 7, 8, 19] },
    { id: 7, missie: 7, x: 1, y: 2, buren: [6, 8, 16] },
    { id: 8, missie: 8, x: 1, y: 3, buren: [6, 7, 9, 17] },
    { id: 9, missie: 9, x: 2, y: 3, buren: [8, 10, 11] },
    { id: 10, missie: 10, x: 3, y: 3, buren: [9, 11, 19, 20] },
    { id: 11, missie: 11, x: 2, y: 4, buren: [9, 10, 12, 21] },
    { id: 12, missie: 12, x: 1, y: 4, buren: [11, 13, 18] },
    { id: 13, missie: 13, x: 1, y: 5, buren: [12, 22, 23] },
    // 678/413 (stap 5): tien gebieden erbij, missies 14 tot 23 (WERELD_MISSIES in oorlog.html). Twee takken: Gaasterland langs de kust
    // (links) en de meren rond Koudum en Heeg (rechts), die onderaan weer bij elkaar komen. Zo is er altijd meer dan een weg.
    { id: 14, missie: 14, x: 1, y: 1, buren: [1, 2, 4, 15] },
    { id: 15, missie: 15, x: 0, y: 1, buren: [14, 16] },
    { id: 16, missie: 16, x: 0, y: 2, buren: [15, 17, 7] },
    { id: 17, missie: 17, x: 0, y: 3, buren: [16, 18, 8] },
    { id: 18, missie: 18, x: 0, y: 4, buren: [17, 12] },
    { id: 19, missie: 19, x: 3, y: 2, buren: [5, 6, 10, 20] },
    { id: 20, missie: 20, x: 4, y: 3, buren: [19, 10, 21] },
    { id: 21, missie: 21, x: 3, y: 4, buren: [20, 11, 22] },
    { id: 22, missie: 22, x: 2, y: 5, buren: [21, 13, 23] },
    { id: 23, missie: 23, x: 2, y: 6, buren: [22, 13] },
  ];
  const STANDEN = ['vrij', 'bezet', 'dreigt'];   // 678/414: 'dreigt' = de vijand valt een vrij gebied terug aan
  // 678/410, stap 2: DE VOORPOST. Na een overwinning blijven hoogstens zes gebouwen liggen (in deze volgorde van belang); geen
  // hoofdkwartier en geen raketsilo (een superwapen erft niet mee). Ze staan er weer als je dat gebied of een buurgebied speelt.
  const VOORPOST_MAX = 6, VOORPOST_SOORTEN = ['kazerne', 'fabriek', 'toren', 'centrale', 'werf', 'vliegveld'];
  // 678/411, stap 3: VETERANEN. Hoogstens twaalf eenheden die een missie overleefden gaan mee, met een streepje per overleefde
  // missie (hoogstens drie). Per streepje 15% meer levens en 10% meer schade. Plus de KAS: een kwart van het geld, hoogstens 1000.
  const VET_MAX = 12, VET_STREEP_MAX = 3, KAS_DEEL = 0.25, KAS_MAX = 1000;
  function nieuw() { return { v: 1, g: GEBIEDEN.map(() => 'bezet'), vp: GEBIEDEN.map(() => []), vet: [], kas: 0, ta: -1, taL: [], taN: 0, taW: 0, bij: GEBIEDEN.map(() => false), st: GEBIEDEN.map(() => 0) }; }
  // Een bewaarde stand wordt nagekeken: wat niet klopt valt terug op bezet, zodat een kapotte opslag nooit het spel breekt.
  function schoon(o) {
    const s = nieuw(); if (!o || typeof o !== 'object' || !Array.isArray(o.g)) return s;
    GEBIEDEN.forEach((_, i) => { if (STANDEN.includes(o.g[i])) s.g[i] = o.g[i];
      const vp = Array.isArray(o.vp) && Array.isArray(o.vp[i]) ? o.vp[i] : []; s.vp[i] = vp.filter((k) => VOORPOST_SOORTEN.includes(k)).slice(0, VOORPOST_MAX);
      if (s.g[i] === 'bezet') s.vp[i] = [];   // 678/414: een bedreigd gebied houdt zijn voorpost (die moet je juist verdedigen)
      s.bij[i] = !!(Array.isArray(o.bij) && o.bij[i] === true); s.st[i] = Array.isArray(o.st) ? (o.st[i] & 7) : 0; });
    // De tegenaanval: hoogstens een gebied tegelijk, en alleen als dat gebied ook echt 'dreigt'.
    const ta = Math.floor(+o.ta); s.ta = ta >= 0 && ta < GEBIEDEN.length && s.g[ta] === 'dreigt' ? ta : -1;
    s.g.forEach((x, i) => { if (x === 'dreigt' && i !== s.ta) s.g[i] = 'vrij'; });
    s.taL = (Array.isArray(o.taL) ? o.taL : []).map((x) => Math.floor(+x)).filter((x) => x >= 0 && x < GEBIEDEN.length).slice(-2);
    s.taN = Math.max(0, Math.min(9, Math.floor(+o.taN) || 0)); s.taW = s.ta >= 0 ? Math.max(0, Math.min(9, Math.floor(+o.taW) || 0)) : 0;
    s.vet = (Array.isArray(o.vet) ? o.vet : []).filter((v) => v && typeof v.k === 'string' && /^[a-z]{2,12}$/.test(v.k)).slice(0, VET_MAX)
      .map((v) => ({ k: v.k, s: Math.max(1, Math.min(VET_STREEP_MAX, Math.floor(+v.s) || 1)) }));
    s.kas = Math.max(0, Math.min(KAS_MAX, Math.floor(+o.kas) || 0));
    return s;
  }
  function lees(opslag) { try { return schoon(JSON.parse(opslag.getItem(SLEUTEL) || 'null')); } catch (e) { return nieuw(); } }
  function bewaar(opslag, s) { try { opslag.setItem(SLEUTEL, JSON.stringify(schoon(s))); return true; } catch (e) { return false; } }
  const vrij = (s, i) => s.g[i] === 'vrij';
  // Speelbaar = nog bezet en het grenst aan iets dat vrij is. Het eerste gebied is altijd speelbaar zolang het bezet is.
  // Een vrij gebied mag je opnieuw spelen (voor de lol), maar dat verandert niets aan de wereld.
  function speelbaar(s, i) { const G = GEBIEDEN[i]; if (!G) return false; if (vrij(s, i) || s.g[i] === 'dreigt') return true; return i === 0 || G.buren.some((b) => vrij(s, b)); }
  // Wat de kaart toont per gebied: 'vrij' (vinkje), 'aanval' (uitroepteken: hier kun je heen) of 'dicht' (slotje, gearceerd).
  function beeld(s, i) { return s.g[i] === 'dreigt' ? 'dreigt' : vrij(s, i) ? 'vrij' : speelbaar(s, i) ? 'aanval' : 'dicht'; }
  function winst(s, i) { if (!GEBIEDEN[i]) return s; s.g[i] = 'vrij'; return s; }
  // Wat er van een gewonnen missie blijft liggen: de overlevende gebouwen, gesorteerd op belang, hoogstens zes.
  function kiesVoorpost(soorten) { const uit = []; for (const k of VOORPOST_SOORTEN) for (const x of soorten) if (x === k && uit.length < VOORPOST_MAX) uit.push(k); return uit; }
  function zetVoorpost(s, i, soorten) { if (GEBIEDEN[i] && vrij(s, i)) s.vp[i] = kiesVoorpost(soorten); return s; }
  // De voorpost bij het starten van gebied i: speel je een vrij gebied opnieuw, dan je eigen voorpost daar; anders die van het
  // vrije buurgebied met de grootste voorpost (bij gelijkspel het laagste nummer). Geen vrije buur = geen voorpost.
  function voorpostVoor(s, i) { const G = GEBIEDEN[i]; if (!G) return { van: -1, soorten: [] };
    if ((vrij(s, i) || s.g[i] === 'dreigt') && s.vp[i].length) return { van: i, soorten: s.vp[i].slice() };
    let best = -1; for (const b of G.buren) if (vrij(s, b) && (best < 0 || s.vp[b].length > s.vp[best].length)) best = b;
    return best < 0 ? { van: -1, soorten: [] } : { van: best, soorten: s.vp[best].slice() }; }
  // Na een missie: wie er nog leeft. eenheden = [{ k, s }] met s = streepjes die hij al had (0 = nieuw). Gewonnen = een streepje
  // erbij; verloren = geen streepje, maar wie het overleefde blijft. Wie het meest heeft meegemaakt gaat voor.
  function veteranenNa(eenheden, gewonnen) {
    return eenheden.map((e) => ({ k: e.k, s: Math.min(VET_STREEP_MAX, (e.s || 0) + (gewonnen ? 1 : 0)) })).filter((e) => e.s > 0)
      .sort((a, b) => b.s - a.s).slice(0, VET_MAX); }
  const kasNa = (geld) => Math.max(0, Math.min(KAS_MAX, Math.floor((+geld || 0) * KAS_DEEL)));
  const vetLeven = (st) => 1 + 0.15 * st, vetSchade = (st) => 1 + 0.1 * st;
  const telVrij = (s) => s.g.filter((x) => x === 'vrij').length;
  // Het gebied waar een missie speelt (een op een in stap 1).
  const gebiedVanMissie = (m) => { const G = GEBIEDEN.find((g) => g.missie === m); return G ? G.id : -1; };
  // ---- 678/412: stap 4, FASES in een missie. Twee tot vier doelen na elkaar. 'houd' = sta met eigen troepen op een plek zonder
  // vijandelijke troepen erbij, zo lang als `s` (seconden); stilstaan telt niet terug, weggaan zet de klok stil, niet op nul.
  // 'basis' = alle vijandelijke gebouwen weg (het oude winnen), altijd als laatste. Plekken in kaarteenheden (de motor vermenigvuldigt
  // met VELD_X), altijd op een turfveld uit de kaart: niets dat er niet ligt. Een gehaald 'houd'-doel opent dat stuk van het veld:
  // je mag er bouwen (een vooruitgeschoven plek). Alleen in de grote wereld, eerst in de eerste drie missies.
  const FASES = {
    0: [{ soort: 'houd', naam: 'het midden van de kade', x: 0, z: 1, r: 5, s: 30 }, { soort: 'basis' }],
    1: [{ soort: 'houd', naam: 'het turfveld in het midden', x: 0, z: 0, r: 5, s: 30 }, { soort: 'houd', naam: 'het turfveld bij hun basis', x: 30, z: 0, r: 5, s: 25 }, { soort: 'basis' }],
    2: [{ soort: 'houd', naam: 'het turfveld in het midden', x: 0, z: 0, r: 5, s: 30 }, { soort: 'houd', naam: 'het turfveld aan hun kant', x: 20, z: -20, r: 5, s: 25 }, { soort: 'basis' }],
    // 678/419: ook de elf oude missies die nog geen doelen hadden (Het Fort niet: dat is al een missie om vol te houden). Alleen
    // turfvelden die op die kaart liggen; de namen zeggen waar op het veld, niets over de echte plek.
    3: [{ soort: 'houd', naam: 'het turfveld in het midden', x: 0, z: 0, r: 5, s: 30 }, { soort: 'houd', naam: 'het turfveld aan hun kant', x: 36, z: 10, r: 5, s: 25 }, { soort: 'basis' }],
    4: [{ soort: 'houd', naam: 'het turfveld bij de brug', x: 0, z: 0, r: 5, s: 35 }, { soort: 'basis' }],
    5: [{ soort: 'houd', naam: 'het turfveld aan de zijkant', x: 14, z: 8, r: 5, s: 30 }, { soort: 'houd', naam: 'het turfveld bij hun basis', x: 30, z: 0, r: 5, s: 25 }, { soort: 'basis' }],
    6: [{ soort: 'houd', naam: 'het turfveld aan de zijkant', x: -18, z: -22, r: 5, s: 30 }, { soort: 'houd', naam: 'het turfveld aan hun kant', x: 22, z: -6, r: 5, s: 25 }, { soort: 'basis' }],
    7: [{ soort: 'houd', naam: 'het turfveld aan de zijkant', x: 0, z: -30, r: 5, s: 30 }, { soort: 'basis' }],
    8: [{ soort: 'houd', naam: 'het eerste turfveld aan de rand', x: 0, z: 31, r: 5, s: 30 }, { soort: 'houd', naam: 'het tweede turfveld aan de rand', x: 0, z: -31, r: 5, s: 30 }, { soort: 'basis' }],
    9: [{ soort: 'houd', naam: 'het turfveld in het midden', x: 0, z: 0, r: 5, s: 35 }, { soort: 'houd', naam: 'het turfveld aan hun kant', x: 44, z: -12, r: 5, s: 25 }, { soort: 'basis' }],
    11: [{ soort: 'houd', naam: 'het turfveld in het midden', x: 0, z: 0, r: 5, s: 40 }, { soort: 'basis' }],
    12: [{ soort: 'houd', naam: 'het turfveld in het midden', x: 0, z: 0, r: 5, s: 30 }, { soort: 'houd', naam: 'het turfveld aan de zijkant', x: 18, z: 22, r: 5, s: 25 }, { soort: 'basis' }],
    13: [{ soort: 'houd', naam: 'het turfveld in het midden', x: 0, z: 0, r: 5, s: 30 }, { soort: 'houd', naam: 'het turfveld aan hun kant', x: 20, z: -20, r: 5, s: 25 }, { soort: 'basis' }],
    // 678/413: de tien nieuwe gebieden. Een doel ligt op een turfveld of op de plek zelf (het klif, het gemaal: `hoog` in de kaart).
    14: [{ soort: 'houd', naam: 'het Rode Klif', x: 0, z: 0, r: 6, s: 35 }, { soort: 'basis' }],
    15: [{ soort: 'houd', naam: 'het haventje', x: 0, z: 8, r: 5, s: 30 }, { soort: 'basis' }],
    16: [{ soort: 'houd', naam: 'het Mirnser Klif', x: -10, z: -10, r: 5, s: 30 }, { soort: 'houd', naam: 'het turfveld bij hun basis', x: 22, z: -26, r: 5, s: 25 }, { soort: 'basis' }],
    17: [{ soort: 'houd', naam: 'het Oudemirdumer Klif', x: 0, z: 18, r: 6, s: 30 }, { soort: 'basis' }],
    18: [{ soort: 'houd', naam: 'de open plek in het bos', x: 0, z: 0, r: 5, s: 35 }, { soort: 'houd', naam: 'het pad aan hun kant', x: 16, z: -22, r: 5, s: 25 }, { soort: 'basis' }],
    19: [{ soort: 'houd', naam: 'het eilandje in het midden', x: 0, z: 0, r: 5, s: 30 }, { soort: 'basis' }],
    20: [{ soort: 'houd', naam: 'de dam', x: 0, z: 0, r: 4, s: 35 }, { soort: 'houd', naam: 'het turfveld voorbij de dam', x: 20, z: 6, r: 5, s: 25 }, { soort: 'basis' }],
    21: [{ soort: 'houd', naam: 'de noordoever', x: 0, z: 32, r: 5, s: 30 }, { soort: 'houd', naam: 'de zuidoever', x: 0, z: -32, r: 5, s: 30 }, { soort: 'basis' }],
    22: [{ soort: 'houd', naam: 'het turfveld aan de zuidkant', x: 0, z: -26, r: 5, s: 30 }, { soort: 'houd', naam: 'het turfveld bij hun basis', x: 34, z: 12, r: 5, s: 25 }, { soort: 'basis' }],
    23: [{ soort: 'houd', naam: 'het turfveld in de polder', x: 0, z: -4, r: 5, s: 25 }, { soort: 'houd', naam: 'het Woudagemaal', x: 0, z: 18, r: 5, s: 40 }, { soort: 'basis' }],
  };
  const FASE_BELONING = 150;
  const fasesVoor = (m) => (FASES[m] || null);
  const faseNieuw = () => ({ i: 0, t: 0 });
  // Een stap. info = { eigen: eigen troepen op de plek, vijand: vijandelijke troepen op de plek, basisWeg: geen vijandelijk gebouw meer }.
  // Geeft het doel terug dat net gehaald is (of null). Een doel tegelijk, in volgorde.
  function faseStap(st, fases, info, dt) {
    const f = fases[st.i]; if (!f) return null;
    if (f.soort === 'houd') { if (info.eigen && !info.vijand) st.t += dt; if (st.t < f.s) return null; }
    else if (f.soort === 'basis') { if (!info.basisWeg) return null; }
    st.i++; st.t = 0; return f; }
  const fasesKlaar = (st, fases) => st.i >= fases.length;
  function faseTekst(st, fases) {
    const f = fases[st.i]; if (!f) return 'Alle doelen gehaald.';
    const kop = 'Doel ' + (st.i + 1) + ' van ' + fases.length + ': ';
    // Het korte stuk vooraan: op een telefoon ziet de speler alleen de eerste regels van de hint.
    if (f.soort === 'houd') return kop + 'de gele ring, ' + Math.floor(st.t) + ' van ' + f.s + ' s. Houd ' + f.naam + ' met je troepen.';
    return kop + 'vernietig hun gebouwen.'; }
  // ---- 678/414: stap 6, TEGENAANVALLEN en BIJMISSIES. Geen toeval: wat er gebeurt volgt uit de stand.
  // Tegenaanval: vanaf de tweede gewonnen missie na de vorige tegenaanval valt de vijand een vrij gebied aan dat aan een bezet gebied
  // grenst (een randgebied). Van die randgebieden het gebied met de grootste voorpost (je hebt er het meest te verliezen), bij
  // gelijkspel het laagste nummer; nooit het gebied dat je net won, nooit het eerste gebied. Hoogstens een tegelijk.
  // Laat je hem liggen en speel je twee andere missies, dan valt het gebied (bezet, voorpost weg). Verdedigen = een korte missie.
  const TA_NA = 2, TA_WACHT = 2, VERDEDIG_S = 240;
  // 678/418: niet een van de laatste twee aangevallen gebieden (taL) als er een ander randgebied is: anders is het steeds de grootste
  // voorpost (de meting: zes keer gebied 2), en met alleen de vorige wisselt hij tussen twee gebieden.
  function tegenaanvalDoel(s, net) {
    let best = -1, reserve = -1;
    for (const G of GEBIEDEN) { const i = G.id; if (i === 0 || i === net || !vrij(s, i) || !G.buren.some((b) => s.g[b] === 'bezet')) continue;
      if (s.taL.includes(i)) { if (reserve < 0 || s.taL.indexOf(i) < s.taL.indexOf(reserve)) reserve = i; continue; }
      if (best < 0 || s.vp[i].length > s.vp[best].length) best = i; }
    return best >= 0 ? best : reserve; }
  // Na een gewonnen gewone missie in gebied `net`. Geeft het gebied terug dat nu dreigt, of -1.
  function naWinst(s, net) {
    if (s.ta >= 0) return -1; s.taN++; if (s.taN < TA_NA) return -1;
    const d = tegenaanvalDoel(s, net); if (d < 0) return -1; s.g[d] = 'dreigt'; s.ta = d; s.taL = s.taL.filter((x) => x !== d).concat(d).slice(-2); s.taN = 0; s.taW = 0; return d; }
  // Na elke andere missie (gewonnen of niet, geen verdediging): de klok van de tegenaanval tikt. Geeft het gevallen gebied terug, of -1.
  function naAndereMissie(s, gespeeld) {
    if (s.ta < 0 || gespeeld === s.ta) return -1; s.taW++; if (s.taW < TA_WACHT) return -1;
    const d = s.ta; s.g[d] = 'bezet'; s.vp[d] = []; s.ta = -1; s.taW = 0; return d; }
  function verdedigUit(s, gehouden) { const d = s.ta; if (d < 0) return -1; s.g[d] = gehouden ? 'vrij' : 'bezet'; if (!gehouden) s.vp[d] = []; s.ta = -1; s.taW = 0; s.taN = 0; return d; }
  // Bijmissie: vrijwillig, een keer per vrij gebied. Twee wachtposten houden op de turfvelden die het dichtst bij het midden liggen
  // (niet bij een basis). Geen basis slopen. Beloning: een Toren erbij in de voorpost van dat gebied (als er plek is) en 150 kas.
  const BIJ_KAS = 150;
  const bijKan = (s, i) => vrij(s, i) && !s.bij[i];
  function bijFases(velden, basis) {
    const ver = (x, z) => Math.min(...basis.map(([a, b]) => Math.hypot(a - x, b - z)));
    const lijst = velden.filter(([x, z]) => ver(x, z) >= 12).sort((a, b) => (Math.abs(a[0]) + Math.abs(a[1])) - (Math.abs(b[0]) + Math.abs(b[1])) || a[0] - b[0] || a[1] - b[1]);
    // De tweede wachtpost ligt een eind van de eerste (anders is het een post): het eerste veld op minstens 15 afstand.
    const kies = lijst.slice(0, 1).concat(lijst.slice(1).filter(([x, z]) => lijst[0] && Math.hypot(x - lijst[0][0], z - lijst[0][1]) >= 15).slice(0, 1));
    return kies.map(([x, z], n) => ({ soort: 'houd', naam: n ? 'de tweede wachtpost' : 'de eerste wachtpost', x, z, r: 5, s: 30 })); }
  function bijKlaar(s, i) { if (!vrij(s, i) || s.bij[i]) return false; s.bij[i] = true; if (s.vp[i].length < VOORPOST_MAX) s.vp[i].push('toren'); s.kas = Math.min(KAS_MAX, s.kas + BIJ_KAS); return true; }
  // De plekken die al open zijn (gehaalde 'houd'-doelen): daar mag je bouwen.
  const faseOpen = (st, fases) => fases.slice(0, st.i).filter((f) => f.soort === 'houd');
  // ---- 678/415: stap 7, STERREN en de oplopende moeilijkheid. Per gebied drie sterren (bits), de beste ooit blijft staan.
  // 1 = geen eigen gebouw kwijt, 2 = binnen twintig minuten, 4 = zonder Fabriek (je hebt er nooit een gehad). Alleen bij een
  // gewone winst; een verdediging of bijmissie geeft geen sterren. Moeilijker: de vijand krijgt 50 munten extra per vrij
  // gebied, hoogstens 1200 (alleen bij een gewone missie).
  const STER_S = 1200, STER_REGELS = [{ bit: 1, naam: 'Geen gebouw kwijt' }, { bit: 2, naam: 'Binnen 20 minuten' }, { bit: 4, naam: 'Zonder Fabriek' }];
  function sterBits(info) { return (info.kwijt === 0 ? 1 : 0) | (info.tijd <= STER_S ? 2 : 0) | (info.fabriek ? 0 : 4); }
  const sterAantal = (b) => (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1);
  function zetSterren(s, i, bits) { if (!GEBIEDEN[i] || !vrij(s, i)) return 0; s.st[i] = (s.st[i] | bits) & 7; return s.st[i]; }
  const telSterren = (s) => s.st.reduce((a, b) => a + sterAantal(b), 0);
  const sterTeken = (b) => STER_REGELS.map((r) => (b & r.bit ? '★' : '☆')).join('');
  // 678/418: de vijand groeit ook mee met je veteranen: 20 munten per streepje (twaalf veteranen met drie streepjes = 720 erbij).
  const VIJAND_PER_VRIJ = 50, VIJAND_EXTRA_MAX = 1200, VIJAND_PER_STREEP = 20, VIJAND_VET_MAX = VET_MAX * VET_STREEP_MAX * 20;
  const streepjes = (s) => s.vet.reduce((n, v) => n + v.s, 0);
  const vijandExtra = (s) => Math.min(VIJAND_EXTRA_MAX, VIJAND_PER_VRIJ * telVrij(s)) + Math.min(VIJAND_VET_MAX, VIJAND_PER_STREEP * streepjes(s));
  // ---- 678/420: voorstel 3, een EIGEN VERHAAL bij een bijmissie en een verdediging. Drie regels over de radio van Tjits en
  // Bauke (eigen personages, docs/havenoorlog-verhaal.md), per gebied een andere combinatie, vast en zonder toeval. Ze zeggen
  // niets over de echte plek: alleen {naam} (de naam van de missie) en wat er in de missie gebeurt.
  const WR = {
    bij: [
      [['Tjits', 'Rustig hier bij {naam}. Bijna te rustig. Zet je mensen op de wachtposten.'], ['Bauke', 'Een wachtpost is een paal, een vlag en iemand die blijft staan. Meer is het niet.'],
        ['Tjits', 'Bosma, ik hoor ze praten bij {naam}. Ze denken dat we hier niet meer kijken.'], ['Bauke', 'Wie de turfvelden houdt, houdt de weg. Zo was het altijd.'],
        ['Tjits', 'Een klusje, zei je? Dan wil ik vanavond wel een kop koffie extra.'], ['Bauke', 'Ik heb die posten zelf nog uitgezet. Krom, maar ze staan.']],
      [['Tjits', 'Ze sturen een klein clubje op de posten af. Hou ze daar weg.'], ['Bauke', 'Op een post niet weglopen, dan telt de klok door.'],
        ['Tjits', 'Ik zie ze op de radar. Klein clubje. Je kunt het hebben.'], ['Bauke', 'Laat de toren maar het werk doen. Daar is hij voor.'],
        ['Tjits', 'Durk zei altijd: een post is pas van jou als je er een nacht gestaan hebt.'], ['Bauke', 'Het waait. Goed voor de vlag, slecht voor mijn pijp.']],
      [['Tjits', 'Klaar bij {naam}. Zet het in het journaal: de wachtposten zijn van ons.'], ['Bauke', 'Die nieuwe toren zet ik bij je voorpost. Niet zeuren over de kleur.'],
        ['Tjits', 'Ze trekken weg. Bosma, dat was netjes.'], ['Bauke', 'Weer een plek waar de turf kan rijden. Daar doe je het voor.'],
        ['Tjits', 'Kas aangevuld. Ik heb niks gezegd over die koffie, hoor.'], ['Bauke', 'Goed werk. Nu gauw terug, voor ze het merken.']],
    ],
    verdedig: [
      [['Tjits', 'Alarm bij {naam}! Ze komen terug voor je voorpost.'], ['Bauke', 'Ik wist het. Je laat iets staan, en ze komen het halen.'],
        ['Tjits', 'Bosma, ze hebben meer geld dan de vorige keer. Pas op.'], ['Bauke', 'Torens bouwen. Geen wagens. Torens.'],
        ['Tjits', 'Een paar minuten volhouden, dan houden ze op. Dat zeggen ze altijd.'], ['Bauke', 'Rustig blijven. Een muur rent niet weg.']],
      [['Tjits', 'Ze proberen het nog een keer. Blijf staan.'], ['Bauke', 'Hoor je dat? Dat is het geluid van iemand die het opgeeft. Niet wij.'],
        ['Tjits', 'Ze proberen het van de zijkant. Kijk links en rechts.'], ['Bauke', 'Repareren kan later. Eerst blijven staan.'],
        ['Tjits', 'Nog even. Ik tel met je mee.'], ['Bauke', 'Mijn pijp is uit. Dat is een goed teken.']],
      [['Tjits', 'Ze trekken zich terug! {naam} blijft van ons.'], ['Bauke', 'Zie je wel. Een voorpost is een belofte.'],
        ['Tjits', 'Gehouden. Ik zet het in het journaal, met een uitroepteken.'], ['Bauke', 'Goed. Nu weet de vijand ook dat we terugkomen.'],
        ['Tjits', 'Volgehouden. Bosma, jij bent koppiger dan Bauke.'], ['Bauke', 'Dat is het eerste aardige dat iemand over mij zegt.']],
    ],
  };
  const WR_T = { bij: [12, 75, 0], verdedig: [10, 120, 0] };   // 0 = het eind: de app zegt die regel bij het winnen
  function wereldRadio(soort, i, naam) {
    const P = WR[soort]; if (!P || !GEBIEDEN[i]) return [];
    // Per regel een andere stap door de lijst: zo krijgen de 24 gebieden elk een andere combinatie (de test telt ze).
    return P.map((pool, n) => { const [wie, tekst] = pool[(i + Math.floor(i / pool.length) * (n + 1) + 2 * n) % pool.length]; return { t: WR_T[soort][n], wie, tekst: tekst.replace('{naam}', naam || 'dit gebied'), eind: n === 2 }; }); }
  const api = { WR, wereldRadio, STER_S, STER_REGELS, sterBits, sterAantal, zetSterren, telSterren, sterTeken, VIJAND_PER_VRIJ, VIJAND_EXTRA_MAX, VIJAND_PER_STREEP, VIJAND_VET_MAX, streepjes, vijandExtra, TA_NA, TA_WACHT, VERDEDIG_S, tegenaanvalDoel, naWinst, naAndereMissie, verdedigUit, BIJ_KAS, bijKan, bijFases, bijKlaar, FASES, FASE_BELONING, fasesVoor, faseNieuw, faseStap, fasesKlaar, faseTekst, faseOpen, SLEUTEL, GEBIEDEN, nieuw, schoon, lees, bewaar, speelbaar, beeld, winst, telVrij, gebiedVanMissie, VOORPOST_MAX, VOORPOST_SOORTEN, kiesVoorpost, zetVoorpost, voorpostVoor, VET_MAX, VET_STREEP_MAX, KAS_MAX, veteranenNa, kasNa, vetLeven, vetSchade };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else wortel.GroteWereld = api;
})(typeof window !== 'undefined' ? window : this);
