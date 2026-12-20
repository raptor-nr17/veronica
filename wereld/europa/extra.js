// europa/extra.js -- de gedeelde "levende" laag van Havenoorlog Europa: gebeurtenissen, patrouilles, kolommen, een beschermde
// persoon en andere doelen. De motor (oorlog.html) wordt niet aangepast: laden.js zet twee haken die hier uitkomen
// (EUROPA_DELEN.tik elke stap, EUROPA_DELEN.eind bij de eindcontrole). Een missie vult de velden `gebeurt` en `extra`:
//   gebeurt: [ { t, soort, ... } ]   soorten: golf, kolom, patrouille, rooftocht, hinderlaag, vip, melding
//   extra:   { soort: 'bescherm'|'bereik', ... }   een tweede doel naast of in plaats van "sloop de basis"
// Alle plaatsen staan in kaarteenheden (zoals de kaarten zelf); de motor rekent ze om met VELD_X.
(function () {
  'use strict';
  const E = window.EUROPA_DELEN; if (!E) return;
  const P = (c, p) => ({ x: p[0] * c.VELD_X, z: p[1] * c.VELD_X });
  const levend = (c, t) => c.ents.filter((e) => e.team === t && !e.b && !e.dood && !(e.D && (e.D.oogst || e.D.straal)));
  const middelpunt = (l) => l.length ? { x: l.reduce((a, o) => a + o.x, 0) / l.length, z: l.reduce((a, o) => a + o.z, 0) / l.length } : null;
  const basis = (c, t) => c.BASIS[t] || { x: 0, z: 0 };
  const vijandTeam = (c, g) => (g.team != null ? g.team : 1);
  const uitstroom = (c, team, lijst, van, naar, bevel) => {          // eenheden verschijnen aan de rand en lopen of rijden zichtbaar naar hun doel
    const uit = []; let i = 0;
    for (const k of lijst) {
      const [kind, n] = Array.isArray(k) ? k : [k, 1];
      for (let j = 0; j < n; j++, i++) {
        const e = c.maak(team, kind, van.x + (i % 4) * 1.5, van.z + Math.floor(i / 4) * 1.5);
        e.order = { t: bevel || 'am', x: naar.x + (i % 4) * 1.3, z: naar.z + Math.floor(i / 4) * 1.3 }; uit.push(e);
      }
    }
    return uit;
  };
  const zeg = (c, z) => { if (z) c.radio(z.wie, z.tekst); };
  const sterkte = (c) => levend(c, 0).length;                         // hoe groot is jouw leger nu: de vijand past zich daarop aan

  const doen = {
    golf(c, g, i) {                                                    // een vijandelijke golf die naar jouw zwakste plek gaat
      const t = vijandTeam(c, g); if (t >= c.NT) return true;
      const bonus = g.schaal === false ? 0 : Math.min(8, Math.floor(sterkte(c) / 6));
      const lijst = g.kinds.map((k) => Array.isArray(k) ? [k[0], k[1] + (k[0] === 'soldaat' ? bonus : 0)] : [k, 1]);
      const van = g.van ? P(c, g.van) : basis(c, t);
      let naar = g.naar === 'veld' || g.naar === 'leger' ? null : g.naar && g.naar !== 'basis' ? P(c, g.naar) : basis(c, 0);
      if (!naar && g.naar === 'leger') naar = middelpunt(levend(c, 0)) || basis(c, 0);
      if (!naar) { const o = c.ents.find((e) => e.team === 0 && !e.dood && e.D && e.D.oogst); naar = o ? { x: o.x, z: o.z } : basis(c, 0); }
      const volk = c.M && c.M.vij && c.M.vij[t - 1] && c.M.vij[t - 1].volk;
      const lin = g.linie !== false && E.opstel && volk ? E.opstel(c, t, lijst, van, naar, volk) : null;   // brede linie: tanks achter de infanterie
      if (lin) { (c.VS.f.linies || (c.VS.f.linies = [])).push(lin); (c.VS.f.golfIds || (c.VS.f.golfIds = [])).push(...lin.mensen, ...lin.tanks, ...lin.steun); }
      else (c.VS.f.golfIds || (c.VS.f.golfIds = [])).push(...uitstroom(c, t, lijst, van, naar, 'am').map((e) => e.id));
      zeg(c, g.zeg); return true;
    },
    gezamenlijk(c, g) {                                                // alles verzamelt en valt op een afgesproken moment tegelijk aan
      const t = vijandTeam(c, g); if (t >= c.NT || !E.planStart) return true;
      const volk = c.M && c.M.vij && c.M.vij[t - 1] && c.M.vij[t - 1].volk;
      const pl = E.planStart(c, t, { kinds: g.kinds, uur: g.uur, van: g.van ? P(c, g.van) : null, naar: g.naar && g.naar !== 'basis' ? P(c, g.naar) : null,
        kanten: g.kanten && g.kanten.map((q) => P(c, q)), plek: g.plek && Object.fromEntries(Object.entries(g.plek).map(([k, q]) => [k, P(c, q)])) }, volk || 'nl');
      (c.VS.f.plannen || (c.VS.f.plannen = [])).push(pl); (c.VS.f.golfIds || (c.VS.f.golfIds = [])).push(...pl.leden.map((m) => m.id)); zeg(c, g.zeg); return true;
    },
    kolom(c, g) {                                                      // hulp die zichtbaar komt aanlopen of aanrijden
      const van = P(c, g.van), naar = g.naar && g.naar !== 'basis' ? P(c, g.naar) : { x: basis(c, 0).x + 4, z: basis(c, 0).z + 4 };
      uitstroom(c, 0, g.kinds, van, naar, 'move'); if (g.wat) c.melding(g.wat, 2.6); zeg(c, g.zeg); return true;
    },
    patrouille(c, g, i) {                                              // een groepje dat tussen punten heen en weer loopt tot het iets ziet
      const t = vijandTeam(c, g); if (t >= c.NT) return true;
      const ids = uitstroom(c, t, g.kinds, P(c, g.punten[0]), P(c, g.punten[1]), 'move').map((e) => e.id);
      (c.VS.f.patrouilles || (c.VS.f.patrouilles = [])).push({ ids, punten: g.punten, k: 1 }); zeg(c, g.zeg); return true;
    },
    rooftocht(c, g) {                                                  // jeeps die op jouw turfstekers jagen
      const t = vijandTeam(c, g); if (t >= c.NT) return true;
      const o = c.ents.find((e) => e.team === 0 && !e.dood && e.D && e.D.oogst); if (!o) return false;
      uitstroom(c, t, g.kinds || [['jeep', 3]], g.van ? P(c, g.van) : basis(c, t), { x: o.x, z: o.z }, 'am'); zeg(c, g.zeg); return true;
    },
    hinderlaag(c, g) {                                                 // de vijand wacht op je leger, halverwege de weg
      const t = vijandTeam(c, g); if (t >= c.NT) return true;
      const m = middelpunt(levend(c, 0)); if (!m) return false;
      const b = basis(c, t), l = Math.hypot(b.x - m.x, b.z - m.z) || 1, af = g.afstand || 9;
      const van = { x: m.x + (b.x - m.x) / l * af, z: m.z + (b.z - m.z) / l * af };
      uitstroom(c, t, g.kinds, van, { x: m.x, z: m.z }, 'am'); c.melding(g.wat || 'Hinderlaag!', 2.4); zeg(c, g.zeg); return true;
    },
    vip(c, g) {                                                        // een persoon die je moet beschermen of ergens heen brengen
      const p = P(c, g.van), e = c.maak(0, g.kind || 'jeep', p.x, p.z); e.max *= (g.sterk || 3); e.hp = e.max;
      c.VS.f.vip = e.id; c.VS.f.vipNaam = g.naam || 'De gids'; zeg(c, g.zeg); if (g.naar) { const q = P(c, g.naar); e.order = { t: 'move', x: q.x, z: q.z }; } return true;
    },
    evacueer(c, g) {                                                   // burgers die je veilig naar een plek moet brengen
      const van = P(c, g.van), ids = [];
      for (let i = 0; i < g.n; i++) { const e = c.maak(0, 'soldaat', van.x + (i % 4) * 1.2, van.z + Math.floor(i / 4) * 1.2); ids.push(e.id); }
      c.VS.f.evac = { ids, aangekomen: [], nodig: g.nodig, naar: g.naar, r: g.r || 4, mel: 0 }; zeg(c, g.zeg); c.melding(g.wat || 'Burgers vluchten', 2.6); return true;
    },
    melding(c, g) { c.melding(g.wat, 2.6); zeg(c, g.zeg); return true; },
  };

  // door de motor elke stap aangeroepen (alleen in Europa)
  E.tik = function (dt, c) {
    const M = c.M; if (!M) return;
    const klaar = c.VS.f.ev || (c.VS.f.ev = []);
    (M.gebeurt || []).forEach((g, i) => {
      if (klaar.includes(i) || c.tijd < g.t || (g.als && !g.als(E.keuzes || {}))) return;
      if (doen[g.soort] && doen[g.soort](c, g, i)) klaar.push(i);
    });
    for (const g of (c.VS.f.linies || [])) E.houdLinie(c, g);
    for (const g of (c.VS.f.plannen || [])) E.houdPlan(c, g);
    // patrouilles: loopt een groepje stil, dan naar het volgende punt
    for (const p of (c.VS.f.patrouilles || [])) for (const id of p.ids) {
      const e = c.ents.find((o) => o.id === id); if (!e || e.dood || e.order || e.tgt) continue;
      const q = P(c, p.punten[p.k % p.punten.length]); e.order = { t: 'move', x: q.x, z: q.z }; p.k++;
    }
    // een beschermde persoon blijft bij het hoofdkwartier: Auto (en de aanval-knop) stuurt hem anders de vijand in
    if (M.extra && (M.extra.soort === 'bescherm' || M.extra.soort === 'bereik') && c.VS.f.vip) {
      const w = c.ents.find((e) => e.id === c.VS.f.vip), b0 = basis(c, 0);
      if (w && !w.dood && (w.tgt || (w.order && w.order.t !== 'move') || (M.extra.soort === 'bescherm' && Math.hypot(w.x - b0.x, w.z - b0.z) > 14 * 2))) { w.tgt = null; w.order = { t: 'move', x: b0.x + 3, z: b0.z + 3 }; }
    }

    // burgers: ze blijven op weg naar de uitgang (Auto en de aanval-knop sturen ze anders de vijand in)
    const ev = c.VS.f.evac;
    if (ev) {
      const q = P(c, ev.naar); let levendig = 0;
      for (const id of ev.ids) { const w = c.ents.find((o) => o.id === id); if (!w || w.dood) continue;
        if (ev.aangekomen.includes(id)) { w.order = null; w.tgt = null; continue; }
        if (Math.hypot(w.x - q.x, w.z - q.z) <= ev.r * c.VELD_X * 0.5) { ev.aangekomen.push(id); w.order = null; w.tgt = null; continue; }
        levendig++; if (!w.order || w.order.t !== 'move') { w.tgt = null; w.order = { t: 'move', x: q.x, z: q.z }; } }
      if (ev.aangekomen.length >= ev.nodig && ev.eersteT != null && c.tijd - ev.mel > 15) { ev.mel = c.tijd; c.melding('De veerboot komt over ' + Math.max(0, Math.ceil((c.M.extra.wacht || 60) - (c.tijd - ev.eersteT))) + ' s', 2.2); }
      else if (c.tijd - ev.mel > 25) { ev.mel = c.tijd; c.melding('In veiligheid: ' + ev.aangekomen.length + ' van ' + ev.ids.length + ' (nodig ' + ev.nodig + ')', 2.2); }
    }
    // een plek houden: tel de seconden dat jij er staat en de vijand niet
    const hd = M.extra && M.extra.soort === 'houd' && M.extra.punt;
    if (hd) {
      const q = P(c, M.extra.punt), R = (M.extra.r || 7) * c.VELD_X * 0.5;
      const mijn = c.ents.some((e) => e.team === 0 && !e.b && !e.dood && !(e.D && e.D.oogst) && Math.hypot(e.x - q.x, e.z - q.z) < R);
      const zij = c.ents.some((e) => e.team > 0 && !e.b && !e.dood && Math.hypot(e.x - q.x, e.z - q.z) < R);
      c.VS.f.houdT = (mijn && !zij) ? (c.VS.f.houdT || 0) + (dt || 0) : Math.max(0, (c.VS.f.houdT || 0) - (dt || 0) * 0.5);
      if (c.tijd - (c.VS.f.houdM || -99) > 30) { c.VS.f.houdM = c.tijd; c.melding((M.extra.naam || 'De plek') + ': nog ' + Math.max(0, Math.ceil(M.extra.s - c.VS.f.houdT)) + ' s houden', 2.2); }
    }
    if (!c.VS.f.dekkingMel && c.tijd > 6) { c.VS.f.dekkingMel = 1; c.melding('Soldaten bij een gebouw staan in dekking', 2.8); }
    // jouw beschermde persoon: een waarschuwing als hij gewond raakt
    const v = c.VS.f.vip && c.ents.find((e) => e.id === c.VS.f.vip);
    if (v && !v.dood && v.hp < v.max * 0.4 && !c.VS.f.vipWaarsch) { c.VS.f.vipWaarsch = 1; c.radio('Tjits', (c.VS.f.vipNaam || 'Onze gast') + ' is geraakt! Help ' + 'hem of haar, nu!'); }
  };

  // dekking: soldaten bij een gebouw (van hun eigen kant) krijgen 40% minder schade; geldt voor beide kanten
  const VOET = { soldaat: 1, raket: 1, sluip: 1 }; let gebouwen = { t: -9, l: [] };
  E.schade = function (doel, n, door, c) {
    if (doel.b || !VOET[doel.kind]) return n;
    if (gebouwen.t < c.tijd - 1 || gebouwen.t > c.tijd) gebouwen = { t: c.tijd, l: c.ents.filter((e) => e.b && !e.dood && e.kind !== 'gat').map((e) => ({ x: e.x, z: e.z, team: e.team, r: (e.D && e.D.r) || 1.5 })) };
    for (const b of gebouwen.l) if (b.team === doel.team && Math.hypot(b.x - doel.x, b.z - doel.z) < b.r + 2.2) return n * 0.6;
    return n;
  };

  // door de motor aangeroepen bij de eindcontrole; geeft { win, lose, tekst } of niets
  E.eind = function (c) {
    const M = c.M, x = M && M.extra; if (!x) return null;
    const v = c.VS.f.vip && c.ents.find((e) => e.id === c.VS.f.vip);
    if (x.soort === 'bescherm' || x.soort === 'bereik') {
      if (c.VS.f.vip && (!v || v.dood)) return { lose: true, tekst: 'Verloren. ' + (c.VS.f.vipNaam || 'De gids') + ' is gevallen.' };
      if (x.soort === 'bereik' && v && !v.dood) {
        const q = P(c, x.naar); if (Math.hypot(v.x - q.x, v.z - q.z) <= (x.r || 4) * c.VELD_X * 0.5) return { win: true, tekst: x.klaar || 'Gewonnen! ' + (c.VS.f.vipNaam || 'De gids') + ' is er.' };
      }
    }
    if (x.soort === 'houd' && x.punt && (c.VS.f.houdT || 0) >= x.s) return { win: true, tekst: x.klaar || 'Gewonnen! De plek is gehouden.' };
    if (x.soort === 'houd' && !x.punt && c.tijd >= x.s && c.ents.some((e) => e.team === 0 && e.b && !e.dood)) return { win: true, tekst: x.klaar || 'Volgehouden!' };
    if (x.soort === 'evacueer' && c.VS.f.evac) {
      const ev = c.VS.f.evac;
      if (ev.aangekomen.length >= ev.nodig) { if (ev.eersteT == null) ev.eersteT = c.tijd; if (c.tijd - ev.eersteT >= (x.wacht || 60)) return { win: true, tekst: x.klaar || 'Gewonnen! De burgers zijn in veiligheid.' }; }
      const leeft = ev.ids.filter((id) => !ev.aangekomen.includes(id) && c.ents.some((o) => o.id === id && !o.dood)).length;
      if (ev.aangekomen.length + leeft < ev.nodig) return { lose: true, tekst: 'Verloren. Te veel burgers zijn gevallen.' };
    }
    return null;
  };
})();
