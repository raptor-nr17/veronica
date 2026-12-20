// europa/modellen.js -- eigen, gedetailleerdere voertuigen voor Havenoorlog Europa (alleen in de veldtocht, niet in gewone Havenoorlog).
// Alles is zelf opgebouwd uit eenvoudige vormen (dozen, cilinders, bollen) met de bouwstenen van de motor; geen modellen van anderen.
// Voor de leesbaarheid op een telefoon: een duidelijke silhouet per soort (rupsen + torentje + lange loop, wielen + motorkap, ...), de
// teamkleur op koepel, kap en zijkant, en geen detail dat kleiner is dan een paar pixels bij de standaard zoom.
// De motor roept E.model(e, h) aan vanuit mesh(); geeft dit null, dan tekent de motor zijn eigen model.
(function () {
  'use strict';
  const E = window.EUROPA_DELEN; if (!E) return;
  const STAAL = 0x1f2937, RUBBER = 0x111827, NAAF = 0x9ca3af, GLAS = 0x93c5fd, ROEST = 0x6b7280, GEEL = 0xfacc15;

  E.model = function (e, h) {
    if (e.b || !e.D || e.D.leger || e.D.machine || e.D.vaart) return null;
    const k = e.kind, t = e.team; if (!['tank', 'zwaar', 'jeep', 'mortier', 'busje'].includes(k)) return null;
    const { THREE, doos, cyl, bol, TDM, TCM } = h;
    const volk = (t > 0 && h.M && h.M.vij && h.M.vij[t - 1] && E.VOLKEN && E.VOLKEN[h.M.vij[t - 1].volk]) || null;   // het leger van de tegenstander: eigen vormtaal
    const g = new THREE.Group();
    const kantel = (m, x, y, z) => { m.rotation.set(x || 0, y || 0, z || 0); return m; };
    const loop = (r, l, x, y, z, kl) => kantel(cyl(r, r, l, STAAL, x, y, z, 8), Math.PI / 2 + (kl || 0));
    const rups = (sd, L, br, hoog, wielen) => {   // een rupsband: band, spatbord, zes loopwielen met naaf, aandrijfwiel achter, voorwiel
      g.add(doos(br, hoog, L, STAAL, sd * 0.98, hoog / 2 + 0.05, 0));
      g.add(kantel(doos(br, hoog * 0.8, 0.5, STAAL, sd * 0.98, hoog * 0.55, L / 2 - 0.1), -0.7));      // schuine neus van de band
      g.add(kantel(doos(br, hoog * 0.6, 0.4, STAAL, sd * 0.98, hoog * 0.5, -L / 2 + 0.1), 0.6));
      g.add(doos(br + 0.1, 0.07, L - 0.2, TDM[t], sd * 0.98, hoog + 0.12, 0));                          // spatbord in teamkleur
      for (let i = 0; i < wielen; i++) { const z = -L / 2 + 0.55 + i * ((L - 1.1) / (wielen - 1));
        const w = cyl(hoog * 0.48, hoog * 0.48, br + 0.06, ROEST, sd * 0.98, hoog * 0.52, z, 10); w.rotation.z = Math.PI / 2; g.add(w);
        const n = cyl(hoog * 0.2, hoog * 0.2, br + 0.1, NAAF, sd * 0.98, hoog * 0.52, z, 6); n.rotation.z = Math.PI / 2; g.add(n); }
    };
    const wielAs = (xs, zs, r) => xs.forEach((x) => zs.forEach((z) => {
      const w = cyl(r, r, 0.3, RUBBER, x, r, z, 12); w.rotation.z = Math.PI / 2; g.add(w);
      const n = cyl(r * 0.5, r * 0.5, 0.34, NAAF, x, r, z, 8); n.rotation.z = Math.PI / 2; g.add(n); }));

    if (k === 'tank' || k === 'zwaar') {
      const z2 = k === 'zwaar';
      if (volk && volk.chassis !== 'rups') {   // wielen: een gepantserd wielvoertuig met geschutskoepel (zes of acht wielen)
        const as = volk.chassis === 'wiel8' ? [-1.2, -0.4, 0.4, 1.2] : [-0.9, 0, 0.9];
        g.add(doos(1.45, 0.5, 3.0, TDM[t], 0, 0.78, 0)); g.add(kantel(doos(1.4, 0.14, 0.9, TDM[t], 0, 0.98, 1.4), -0.45));
        g.add(doos(1.5, 0.08, 2.8, STAAL, 0, 0.52, 0));
        wielAs([-0.85, 0.85], as, 0.36);
        g.add(cyl(0.62, 0.7, 0.2, TCM[t], 0, 1.1, -0.1, 10));
        g.add(volk.koepel === 'kantig' ? kantel(doos(1.1, 0.42, 1.3, TCM[t], 0, 1.4, -0.05), -0.1) : cyl(0.58, 0.64, 0.42, TCM[t], 0, 1.4, -0.05, 10));
        const l = z2 ? 2.0 : 1.5; g.add(loop(z2 ? 0.1 : 0.07, l, 0, 1.38, 0.7 + l / 2)); g.add(doos(0.3, 0.12, 0.1, GEEL, -0.45, 1.65, 0));
        return g;
      }
      rups(-1, z2 ? 3.1 : 2.8, 0.5, 0.55, z2 ? 7 : 6); rups(1, z2 ? 3.1 : 2.8, 0.5, 0.55, z2 ? 7 : 6);
      g.add(doos(1.5, 0.4, 2.5, TDM[t], 0, 0.72, 0));                                         // romp
      g.add(kantel(doos(1.4, 0.12, 1.0, TDM[t], 0, 0.9, 1.15), -0.45));                        // schuine voorplaat
      g.add(doos(1.4, 0.2, 1.0, STAAL, 0, 0.88, -1.0));                                        // motordek
      for (let i = 0; i < 4; i++) g.add(doos(1.1, 0.04, 0.08, 0x0b1220, 0, 1.0, -0.65 - i * 0.16));   // luchtroosters
      g.add(doos(0.5, 0.18, 0.18, ROEST, -0.5, 1.0, 0.5)); g.add(doos(0.5, 0.18, 0.18, ROEST, 0.5, 1.0, 0.5));   // luiken voor
      if (volk && volk.schorten) { g.add(doos(0.08, 0.34, 2.3, TCM[t], -1.27, 0.66, 0)); g.add(doos(0.08, 0.34, 2.3, TCM[t], 1.27, 0.66, 0)); }   // zijschorten
      const tor = new THREE.Group(); tor.position.set(0, 0, 0); g.add(tor);
      tor.add(cyl(0.72, 0.8, 0.3, TCM[t], 0, 1.12, -0.1, 10));                                  // torenring
      tor.add(volk && volk.koepel === 'rond' ? cyl(0.62, 0.7, 0.42, TCM[t], 0, 1.4, -0.05, 10) : kantel(doos(1.15, 0.38, 1.4, TCM[t], 0, 1.4, -0.05), -0.12));   // koepel
      tor.add(doos(0.9, 0.2, 0.7, TCM[t], 0, 1.18, 0.7));                                       // kanonschild
      tor.add(doos(0.5, 0.5, 0.3, STAAL, 0, 1.4, -0.95));                                      // turbak
      const lengte = z2 ? 1.9 : 1.6;
      tor.add(loop(z2 ? 0.11 : 0.085, lengte, 0, 1.36, 0.85 + lengte / 2));
      tor.add(loop(0.19, 0.3, 0, 1.36, 0.85 + lengte + 0.1));                                  // snuitrem
      if (z2) tor.add(loop(0.09, 2.0, 0.42, 1.28, 1.8));
      tor.add(cyl(0.26, 0.28, 0.16, STAAL, 0.3, 1.66, -0.3, 8));                                // commandantskoepel
      tor.add(cyl(0.025, 0.025, 1.0, RUBBER, -0.5, 2.1, -0.7, 4));                              // antenne
      tor.add(doos(0.3, 0.12, 0.1, GEEL, -0.45, 1.75, 0.0));                                    // herkenningsvlak (geel, goed zichtbaar)
      e.toren = tor;
    } else if (k === 'jeep') {
      g.add(doos(1.35, 0.4, 2.5, TDM[t], 0, 0.6, 0));                                           // chassis en bak
      g.add(kantel(doos(1.3, 0.14, 0.9, TDM[t], 0, 0.88, 0.95), -0.18));                       // motorkap
      g.add(doos(1.05, 0.34, 0.06, STAAL, 0, 0.72, 1.46));                                      // grille
      g.add(bol(0.11, 0xfef08a, -0.45, 0.78, 1.48)); g.add(bol(0.11, 0xfef08a, 0.45, 0.78, 1.48));   // koplampen
      g.add(doos(0.12, 0.45, 0.06, STAAL, -0.55, 1.2, 0.5)); g.add(doos(0.12, 0.45, 0.06, STAAL, 0.55, 1.2, 0.5));  // voorruitstijlen
      g.add(doos(1.1, 0.34, 0.04, GLAS, 0, 1.2, 0.52));                                   // voorruit
      g.add(doos(1.2, 0.1, 0.7, TCM[t], 0, 0.84, -0.7)); g.add(doos(0.45, 0.28, 0.4, STAAL, -0.3, 0.95, -0.2)); g.add(doos(0.45, 0.28, 0.4, STAAL, 0.3, 0.95, -0.2));   // zitplaatsen
      g.add(doos(0.06, 0.5, 0.06, STAAL, 0, 1.2, -0.95)); g.add(doos(0.9, 0.06, 0.06, STAAL, 0, 1.46, -0.95));   // rolbeugel
      g.add(loop(0.05, 0.9, 0, 1.55, -0.55));                                                    // mitrailleur
      g.add(cyl(0.3, 0.3, 0.12, RUBBER, 0, 0.85, -1.3, 10)); g.add(doos(0.22, 0.3, 0.12, 0x365314, 0.55, 0.78, -1.25));   // reservewiel en jerrycan
      g.add(doos(1.5, 0.06, 0.5, TCM[t], 0, 0.8, 0.95));
      wielAs([-0.78, 0.78], [-0.9, 0.9], 0.33);
    } else if (k === 'mortier' && volk && volk.houwitser === 'wiel') {   // houwitser op een vrachtwagenchassis
      g.add(doos(1.4, 0.5, 3.2, TDM[t], 0, 0.8, -0.2)); g.add(doos(1.2, 0.7, 0.9, TCM[t], 0, 1.05, 1.3)); g.add(doos(1.0, 0.25, 0.05, GLAS, 0, 1.2, 1.78));
      g.add(kantel(cyl(0.12, 0.14, 2.4, STAAL, 0, 1.55, -0.6, 8), 1.15)); g.add(doos(0.9, 0.12, 1.2, ROEST, 0, 1.1, -1.4));
      wielAs([-0.78, 0.78], [-1.2, -0.3, 0.9], 0.36);
    } else if (k === 'mortier') {
      rups(-1, 2.5, 0.42, 0.45, 5); rups(1, 2.5, 0.42, 0.45, 5);
      g.add(doos(1.45, 0.4, 2.2, TDM[t], 0, 0.6, 0)); g.add(doos(1.2, 0.2, 0.9, STAAL, 0, 0.88, -0.8));
      g.add(cyl(0.6, 0.66, 0.2, TCM[t], 0, 0.95, 0.1, 12));
      g.add(kantel(cyl(0.2, 0.26, 1.2, STAAL, 0, 1.6, 0.4, 10), 0.75)); g.add(kantel(cyl(0.3, 0.3, 0.14, RUBBER, 0, 2.02, 0.8, 10), 0.75));   // korte, dikke loop
      g.add(doos(0.5, 0.3, 0.4, 0xa16207, -0.45, 1.0, -0.85)); g.add(doos(0.5, 0.3, 0.4, 0xa16207, 0.1, 1.0, -0.85));  // munitiekisten
      g.add(doos(0.3, 0.12, 0.3, GEEL, 0.5, 1.0, -0.8));
    } else if (k === 'busje') {
      // pantserwagen voor de infanterie: lange romp met schuine neus, zes wielen, geschutskoepel, zijluiken
      g.add(doos(1.5, 0.7, 3.0, TDM[t], 0, 0.85, 0)); g.add(kantel(doos(1.4, 0.4, 0.9, TDM[t], 0, 0.95, 1.5), -0.5));
      g.add(doos(1.2, 0.3, 0.05, GLAS, 0, 1.12, 1.78));
      g.add(doos(1.56, 0.12, 2.0, TCM[t], 0, 1.3, -0.4));                                      // dak in teamkleur
      e.zit = [];
      for (let i = 0; i < 6; i++) { const sd = i < 3 ? 1 : -1, z = -0.9 + (i % 3) * 0.65; g.add(doos(0.04, 0.3, 0.45, GLAS, sd * 0.77, 1.0, z)); const hd = bol(0.17, 0xfde68a, sd * 0.5, 1.4, z); hd.visible = false; g.add(hd); e.zit.push(hd); }
      g.add(cyl(0.3, 0.34, 0.22, TCM[t], 0, 1.5, -0.3, 10)); g.add(loop(0.06, 1.0, 0, 1.68, 0.2)); g.add(doos(0.1, 0.32, 0.1, STAAL, 0, 1.7, -0.3));
      wielAs([-0.8, 0.8], [-1.05, 0, 1.05], 0.34);
    }
    return g;
  };
})();
