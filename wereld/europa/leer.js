// europa/leer.js -- hoe elk leger zijn mensen en machines opstelt (leerstuk), en de brede linie die de computer daarmee bouwt.
// Alleen gegevens en een eigen opstelling in de extra laag; oorlog.html wordt niet aangeraakt. Zodra de motor eigen aanvalsmodi
// krijgt (window.__oorlog.AANVALSMODI) kan `modus` hieronder daarop worden aangesloten; tot dan bouwt deze laag de opstelling zelf.
(function () {
  'use strict';
  const E = window.EUROPA_DELEN; if (!E) return;
  // breed = afstand tussen soldaten in de linie; gap = hoever tanks achter de infanterie rijden; art = hoever steun (mortier, raket)
  // erachter; kop = hoeveel infanterie in de voorste rij; flank = deel van de tanks dat naar de zijkant draait als de linie vast zit (0 tot 1).
  E.LEER = {
    nl:  { stijl: 'brede linie', breed: 2.4, gap: 4.0, art: 8.0, kop: 6, flank: 0.2, uitleg: 'Gemengde gevechtsgroep: infanterie vooraan, tanks dekken vanaf een korte afstand, artillerie ver erachter.' },
    be:  { stijl: 'verspreide linie', breed: 3.2, gap: 4.5, art: 9.0, kop: 5, flank: 0.3, uitleg: 'Licht en breed: wielvoertuigen houden afstand, veel ruimte tussen de mensen.' },
    lu:  { stijl: 'verkenning', breed: 3.4, gap: 4.0, art: 8.0, kop: 4, flank: 0.0, uitleg: 'Klein leger: een dunne linie die vooral kijkt en terugvalt.' },
    de:  { stijl: 'smalle punt met flank', breed: 2.0, gap: 3.0, art: 7.0, kop: 5, flank: 0.5, uitleg: 'Zware punt, de helft van de tanks draait om de zwakke zijde. Infanterie en tanks dicht op elkaar.' },
    dk:  { stijl: 'vertragende linie', breed: 2.6, gap: 4.5, art: 8.5, kop: 5, flank: 0.2, uitleg: 'Houdt aan, geeft grond prijs en schiet vanaf dekking.' },
    fr:  { stijl: 'snelle doorbraak', breed: 2.8, gap: 2.6, art: 8.0, kop: 5, flank: 0.4, uitleg: 'Tanks dicht achter de infanterie, snel door een gat in de linie.' },
    es:  { stijl: 'brede linie', breed: 2.6, gap: 4.0, art: 8.0, kop: 6, flank: 0.2, uitleg: 'Gestage opmars, de steun volgt op afstand.' },
    it:  { stijl: 'wielentanks voorop', breed: 3.0, gap: 3.0, art: 8.0, kop: 5, flank: 0.4, uitleg: 'Snelle wielvoertuigen schermen en flankeren, de infanterie volgt.' },
    pl:  { stijl: 'massale vuurkracht', breed: 2.2, gap: 3.4, art: 9.5, kop: 7, flank: 0.2, uitleg: 'Veel tanks en zware artillerie ver erachter, een grote vuurmuur.' },
    uk:  { stijl: 'zware lijn', breed: 2.6, gap: 3.6, art: 9.0, kop: 6, flank: 0.3, uitleg: 'Brede infanterielijn met zware tanks erachter en lange artillerie; een deel draait over de zijkant.' },
    no:  { stijl: 'bergpas en fjord', breed: 3.0, gap: 4.4, art: 8.5, kop: 4, flank: 0.4, uitleg: 'Klein en verspreid langs de hoogte; schiet vanaf de berg en trekt zich terug langs de fjord.' },
    fi:  { stijl: 'bos en sneeuw', breed: 3.2, gap: 4.8, art: 9.0, kop: 4, flank: 0.5, uitleg: 'Dun vooraan, vecht uit het bos en slaat toe op de flank.' },
    hu:  { stijl: 'vlakte en rivier', breed: 2.8, gap: 3.8, art: 8.5, kop: 5, flank: 0.3, uitleg: 'Brede lijn op de vlakte, tanks erachter, artillerie langs de rivier.' },
    ro:  { stijl: 'berg en pas', breed: 3.0, gap: 4.2, art: 9.0, kop: 5, flank: 0.3, uitleg: 'Houdt de pas en de hoogte, de tanks wachten achter de infanterie.' },
    bk:  { stijl: 'dal en heuvel', breed: 3.0, gap: 4.0, art: 8.5, kop: 5, flank: 0.4, uitleg: 'Verspreid langs de hellingen, flankeert via de zijdalen.' },
    gr:  { stijl: 'heuvel en zee', breed: 2.6, gap: 3.8, art: 8.5, kop: 5, flank: 0.3, uitleg: 'Zware lijn op de heuvel met steun van de kust.' },
    alien:{ stijl: 'stille golf', breed: 2.0, gap: 3.0, art: 6, kop: 5, flank: 0.3, uitleg: 'Ze komen in een zwijgende golf, allemaal op hetzelfde moment.' },
    mach:{ stijl: 'machinelijn', breed: 2.2, gap: 3.0, art: 7, kop: 5, flank: 0.2, uitleg: 'Machines rijden in een strakke lijn met hetzelfde ritme, zonder haast en zonder aarzeling.' },
    tr:  { stijl: 'brede vuurmuur', breed: 2.4, gap: 3.4, art: 9.5, kop: 6, flank: 0.2, uitleg: 'Grote aantallen, tanks dicht achter de infanterie en veel artillerie.' },
    se:  { stijl: 'bos en hinderlaag', breed: 3.0, gap: 5.0, art: 9.0, kop: 4, flank: 0.5, uitleg: 'Weinig vooraan, veel dekking, tanks wachten verborgen en slaan toe op de zijkant.' },
  };
  const STEUN = { tank: 1, zwaar: 1, jeep: 1, busje: 1 }, ART = { mortier: 1, raket: 0 };
  // Gezamenlijke aanval op een afgesproken moment (het "H-uur"): alles verzamelt eerst, dan gaat het in een vaste volgorde los.
  // plan = seconden NA het H-uur waarop elke soort vertrekt (negatief = al eerder): vuurvoorbereiding door artillerie, dan lucht en
  // schepen, dan de tanks, en als laatste de infanterie die de grond neemt. Per leger iets anders (eigen kennis, niet nagekeken).
  const PLAN = {
    nl: { steun: 0, lucht: 6, schip: 4, tank: 14, inf: 20 }, be: { steun: 0, lucht: 8, schip: 6, tank: 12, inf: 16 }, lu: { steun: 0, lucht: 8, schip: 8, tank: 12, inf: 12 },
    de: { steun: -6, lucht: 0, schip: 0, tank: 8, inf: 10 }, dk: { steun: 0, lucht: 6, schip: 0, tank: 12, inf: 18 }, fr: { steun: -4, lucht: 0, schip: 4, tank: 6, inf: 10 },
    es: { steun: 0, lucht: 6, schip: 4, tank: 14, inf: 20 }, it: { steun: 0, lucht: 4, schip: 4, tank: 8, inf: 14 }, pl: { steun: -10, lucht: 4, schip: 4, tank: 10, inf: 16 },
    se: { steun: 0, lucht: 10, schip: 6, tank: 6, inf: 12 } };
  const ROL = (k) => (STEUN[k] ? 'tank' : ART[k] !== undefined && k === 'mortier' ? 'steun' : { jachtvl: 'lucht', heli: 'lucht', jager: 'schip', kanon: 'schip', trans: 'schip' }[k] || 'inf');
  E.planStart = function (c, team, g, volk) {
    const L = E.LEER[volk] || E.LEER.nl, tabel = PLAN[volk] || PLAN.nl, naar = g.naar || { x: c.BASIS[0].x, z: c.BASIS[0].z }, v = g.van || c.BASIS[team] || { x: 0, z: 0 };
    const leden = []; let i = 0;
    for (const [kind, n] of g.kinds) for (let j = 0; j < n; j++, i++) {
      const rol = ROL(kind), kant = g.kanten && g.kanten.length && (rol === 'inf' || rol === 'tank') ? g.kanten[i % g.kanten.length] : null, pl = kant || (g.plek && g.plek[rol]) || v;   // flanken: infanterie en tanks komen uit meerdere richtingen      // schepen en vliegtuigen krijgen een eigen verzamelplek (water, vliegveld)
      const e = c.maak(team, kind, pl.x + (i % 5) * 1.6, pl.z + Math.floor(i / 5) * 1.6); if (!e) continue;
      e.order = { t: 'move', x: pl.x + (i % 5) * 1.6, z: pl.z + Math.floor(i / 5) * 1.6 }; leden.push({ id: e.id, rol, uit: tabel[rol] != null ? tabel[rol] : 10, gaat: false });
    }
    return { team, volk, naar, uur: c.tijd + (g.uur || 40), leden, gestart: false, L };
  };
  E.houdPlan = function (c, pl) {
    if (pl.klaar) return;
    if (!pl.gestart && c.tijd >= pl.uur - 6 && !pl.aangekondigd) { pl.aangekondigd = true; c.melding('Het Bewind verzamelt...', 2.4); }
    if (!pl.gestart && c.tijd >= pl.uur) { pl.gestart = true; c.melding('Alles tegelijk! Ze vallen aan', 3); }
    if (!pl.gestart) return;
    let over = 0;
    for (const m of pl.leden) {
      const e = c.ents.find((o) => o.id === m.id); if (!e || e.dood) continue; over++;
      if (!m.gaat && c.tijd >= pl.uur + m.uit) { m.gaat = true; e.order = { t: 'am', x: pl.naar.x, z: pl.naar.z }; e.tgt = null; }
    }
    if (!over) pl.klaar = true;
  };
  // bouwt de opstelling voor een vijandelijke golf: infanterie breed op een rij, tanks een stuk erachter, artillerie nog verder
  E.opstel = function (c, team, lijst, van, naar, volk) {
    const L = E.LEER[volk] || E.LEER.nl, d = { x: naar.x - van.x, z: naar.z - van.z }, l = Math.hypot(d.x, d.z) || 1, u = { x: d.x / l, z: d.z / l }, p = { x: -u.z, z: u.x };
    const alle = []; for (const k of lijst) { const [kind, n] = Array.isArray(k) ? k : [k, 1]; for (let j = 0; j < n; j++) alle.push(kind); }
    const inf = alle.filter((k) => !STEUN[k] && !ART[k]), tnk = alle.filter((k) => STEUN[k]), art = alle.filter((k) => ART[k]);
    if (!inf.length || (!tnk.length && !art.length)) return null;      // geen echte opstelling mogelijk: gewone golf
    const rij = (kinds, af, breed, per) => kinds.map((kind, i) => { const r = Math.floor(i / per), pos = i % per - (Math.min(per, kinds.length - r * per) - 1) / 2;
      return c.maak(team, kind, van.x - u.x * (af + r * 1.6) + p.x * pos * breed, van.z - u.z * (af + r * 1.6) + p.z * pos * breed); });
    const mensen = rij(inf, 0, L.breed, L.kop), tanks = rij(tnk, L.gap, L.breed * 1.8, Math.max(2, Math.ceil(L.kop / 2))), steun = rij(art, L.art, L.breed * 2, 3);
    mensen.forEach((e, i) => { const pos = i % L.kop - (Math.min(L.kop, inf.length - Math.floor(i / L.kop) * L.kop) - 1) / 2; e.order = { t: 'am', x: naar.x + p.x * pos * L.breed, z: naar.z + p.z * pos * L.breed }; });
    [...tanks, ...steun].forEach((e) => { e.order = { t: 'move', x: e.x + u.x * 3, z: e.z + u.z * 3 }; });
    return { team, volk, u, p, naar, mensen: mensen.map((e) => e.id), tanks: tanks.map((e) => e.id), steun: steun.map((e) => e.id), L, flankT: 0 };
  };
  // elke stap: de steun blijft op zijn afstand achter de infanterie; zit de linie vast, dan draait een deel van de tanks naar de zijkant
  E.houdLinie = function (c, g) {
    const levend = (ids) => ids.map((id) => c.ents.find((o) => o.id === id)).filter((e) => e && !e.dood);
    const m = levend(g.mensen), t = levend(g.tanks), s = levend(g.steun);
    const mid = m.length ? { x: m.reduce((a, o) => a + o.x, 0) / m.length, z: m.reduce((a, o) => a + o.z, 0) / m.length } : null;
    const vast = m.length && m.some((e) => e.tgt);
    t.forEach((e, i) => {
      if (e.tgt) return;                                              // schiet al: laat hem
      if (!mid) { e.order = { t: 'am', x: g.naar.x, z: g.naar.z }; return; }  // de infanterie is weg: de tanks gaan zelf door
      const flank = vast && i < Math.round(t.length * g.L.flank);
      const zij = flank ? (i % 2 ? 1 : -1) * 7 : 0;
      e.order = { t: 'am', x: mid.x - g.u.x * g.L.gap * (flank ? -0.5 : 1) + g.p.x * zij, z: mid.z - g.u.z * g.L.gap * (flank ? -0.5 : 1) + g.p.z * zij };
    });
    s.forEach((e) => { if (e.tgt) return; e.order = mid ? { t: 'move', x: mid.x - g.u.x * g.L.art, z: mid.z - g.u.z * g.L.art } : { t: 'am', x: g.naar.x, z: g.naar.z }; });
  };
})();
