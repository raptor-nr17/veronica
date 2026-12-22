// linieslag-figuren.js -- 678/438 (17 dec, eigenaar: "ieder poppetje gedetailleerd en apart te zien, met eigen uitrusting, wapens, beweging en
// gevechtsanimaties, grote legers van individuele soldaten ... in de browser snel genoeg op een telefoon en Chromebook").
//
// HOE (onderzoek: docs/linieslag-soldaten-onderzoek.md): elk poppetje is EEN samengevoegde geometrie uit eenvoudige, zelf getekende vormen
// (geen modelbestanden, niets van een ander spel). Elke vertex weet bij welk lichaamsdeel hij hoort (been, arm, hoofd, hoed, wapen,
// paardenbeen). De vertexshader draait die delen om hun gewricht (heup, schouder, pols) op basis van een animatie per poppetje: welke
// clip (staan, marcheren, richten, vuren, laden, stormen, vechten, vluchten, kanon bedienen, vallen), wanneer hij begon, een eigen fase en
// tempo. Zo is een heel regiment EEN tekenopdracht, en hoeft de processor per poppetje alleen een plek en vier getallen door te geven.
// Op afstand een eenvoudiger figuur (minder vormen, zelfde delen, zelfde animatie): het oog ziet het verschil daar niet.
//
// Kleuren: uniform, opslag (revers, manchetten), hoed, pluim en paard per poppetje; de rest (huid, wit lederwerk, zwart, hout, staal) vast.
// Alles zelf getekend en rechtenvrij (docs/rechten-havenoorlog.md).

export const CLIP = { STAAN: 0, MARS: 1, RICHT: 2, VUUR: 3, LAAD: 4, STORM: 5, GEVECHT: 6, VLUCHT: 7, BEDIEN: 8, VAANDEL: 9, VALT: 10 };
export const RCLIP = { STAAN: 0, DRAF: 1, GALOP: 2, CHARGE: 3, HAKKEN: 4, VLUCHT: 5, VALT: 6 };
export const HOED = { STEEK: 0, HOOG: 1, SJAKO: 2, HELM: 3, ROND: 4 };   // 678/519: ROND = de ronde hoed met brede rand (militie)
// vlaggen per poppetje (opgeteld): geen wapen, een trom, een pluim
export const VLAG = { GEEN_WAPEN: 1, TROM: 2, PLUIM: 4, BURGER: 16 };   // 8 is het gespiegelde raster (SPIEGEL); 678/519: BURGER = eigen kleren (militie)
export const HOOGTE = 0.78;   // de hoogte van een staand poppetje (tot boven op het hoofd), in figuur-eenheden

const MESSING = '#b8933f', TIN = '#8b8d8f';   // 678/508: knopen en beslag (heel dichtbij)
const HUID = '#d9b896', WIT = '#ebe4cf', ZWART = '#211f1b', DONKER = '#2c2a25', LEER = '#5a4330', HOUT = '#6b4a2b', STAAL = '#7f8388', BLANK = '#d4d7da', HAAR = '#3a2a1c', DEKEN = '#8a8473', MANEN = '#2a2018';
// delen (dezelfde nummers in de shader)
const ROMP = 0, HOOFD = 1, HOEDD = 2, LARM = 3, RARM = 4, LBEEN = 5, RBEEN = 6, WAPEN = 7, TROM = 8, PAARD = 9, PLV = 10, PRV = 11, PLA = 12, PRA = 13;
// 678/519 (stap 2 van de herbouw, "een echt soldaatmodel per kant met bewegingen"): het onderbeen (knie) en de onderarm (elleboog) als eigen deel
const LOB = 14, ROB = 15, LOA = 16, ROA = 17;
// 678/519: een vorm die alleen bij de ene kleding hoort (in het derde getal van aDsv, waar anders de hoedsoort staat): -2 = alleen het
// uniform van het leger (revers, kruisbanden, ransel), -3 = alleen eigen kleren (een riem, een vest, een kruithoorn)
const LEGER = -2, BURG = -3;
// kleurvakken: 0 = vaste kleur (attribuut color), 1 uniform, 2 opslag, 3 hoed, 4 pluim, 5 paard
const VAST = 0, JAS = 1, OPSLAG = 2, HOEDK = 3, PLUIMK = 4, PAARDK = 5;

function bouwer(THREE) {
  const P = [], N = [], C = [], D = [], S = [], V = [], I = []; let nv = 0; const kl = new THREE.Color();
  function voeg(geo, deel, slot, kleur, o) {
    o = o || {};
    if (o.rx) geo.rotateX(o.rx); if (o.ry) geo.rotateY(o.ry); if (o.rz) geo.rotateZ(o.rz);
    geo.translate(o.x || 0, o.y || 0, o.z || 0);
    const p = geo.attributes.position, n = geo.attributes.normal, idx = geo.index; kl.set(kleur || '#ffffff');
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(kl.r, kl.g, kl.b); D.push(deel); S.push(slot); V.push(o.v == null ? -1 : o.v); }
    if (idx) for (let i = 0; i < idx.count; i++) I.push(idx.getX(i) + nv); else for (let i = 0; i < p.count; i++) I.push(i + nv);
    nv += p.count; geo.dispose();
  }
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), CY = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 8);
  function klaar() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    // deel, kleurvak en hoedsoort in EEN attribuut: een programma mag hoogstens 16 attributen hebben (ook op veel telefoons)
    const dsv = new Float32Array(D.length * 3); for (let i = 0; i < D.length; i++) { dsv[i * 3] = D[i]; dsv[i * 3 + 1] = S[i]; dsv[i * 3 + 2] = V[i]; }
    g.setAttribute('aDsv', new THREE.BufferAttribute(dsv, 3));
    g.setIndex(I); g.computeBoundingSphere(); return g;
  }
  return { voeg, B, CY, klaar };
}

// ---- de hoeden: vier soorten in een geometrie; de shader laat alleen de gekozen soort zien. dy = hoe hoog het hoofd staat ----
function hoeden(b, dy, detail, rond) {
  const { voeg, B, CY } = b;
  if (rond) {   // 678/519: de ronde hoed van de militie: een brede, platte rand en een lage bol (niet bij de ruiter: daar past hij niet in de vorm)
    if (detail) { voeg(CY(0.115, 0.115, 0.012, detail === 'zeer' ? 8 : 6), HOEDD, HOEDK, null, { y: 0.668 + dy, v: HOED.ROND }); voeg(detail === 'zeer' ? CY(0.056, 0.062, 0.075, 8) : B(0.11, 0.07, 0.11), HOEDD, HOEDK, null, { y: 0.708 + dy, v: HOED.ROND }); }
    else { voeg(B(0.2, 0.025, 0.2), HOEDD, HOEDK, null, { y: 0.67 + dy, v: HOED.ROND }); voeg(B(0.11, 0.07, 0.11), HOEDD, HOEDK, null, { y: 0.71 + dy, v: HOED.ROND }); }
    if (detail === 'zeer') voeg(new (b.THREE.CylinderGeometry)(0.0625, 0.0625, 0.014, 8, 1, true), HOEDD, VAST, ZWART, { y: 0.68 + dy, v: HOED.ROND });   // het lint
  }
  if (detail) {
    voeg(B(0.1, 0.045, 0.1), HOEDD, HOEDK, null, { y: 0.665 + dy, v: HOED.STEEK });
    for (const t of [0, 2.094, -2.094]) voeg(B(0.16, 0.05, 0.03), HOEDD, HOEDK, null, { ry: t, x: Math.sin(t) * 0.05, y: 0.68 + dy, z: Math.cos(t) * 0.05, v: HOED.STEEK });
    voeg(B(0.02, 0.06, 0.05), HOEDD, PLUIMK, null, { x: -0.06, y: 0.71 + dy, z: -0.02, v: HOED.STEEK });
    voeg(CY(0.048, 0.064, 0.2, 5), HOEDD, HOEDK, null, { y: 0.75 + dy, v: HOED.HOOG });
    voeg(B(0.085, 0.11, 0.01), HOEDD, OPSLAG, null, { y: 0.735 + dy, z: -0.062, v: HOED.HOOG });
    voeg(CY(0.062, 0.056, 0.11, 6), HOEDD, HOEDK, null, { y: 0.715 + dy, v: HOED.SJAKO });
    voeg(B(0.1, 0.012, 0.05), HOEDD, VAST, ZWART, { y: 0.664 + dy, z: -0.065, v: HOED.SJAKO });
    voeg(B(0.025, 0.07, 0.025), HOEDD, PLUIMK, null, { y: 0.8 + dy, z: -0.045, v: HOED.SJAKO });
    voeg(new (b.THREE.SphereGeometry)(0.066, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), HOEDD, HOEDK, null, { y: 0.652 + dy, v: HOED.HELM });
    voeg(B(0.025, 0.06, 0.13), HOEDD, PLUIMK, null, { y: 0.72 + dy, v: HOED.HELM });
    if (detail === 'zeer') {   // 678/508: heel dichtbij de opsmuk: galon langs de steek, kokarde, het schild op de hoge muts, koord en plaat op de sjako
      for (const t of [0, 2.094, -2.094]) voeg(B(0.16, 0.008, 0.012), HOEDD, VAST, WIT, { ry: t, x: Math.sin(t) * 0.066, y: 0.706 + dy, z: Math.cos(t) * 0.066, v: HOED.STEEK });
      voeg(CY(0.017, 0.017, 0.006, 8), HOEDD, VAST, ZWART, { rx: Math.PI / 2, x: -0.05, y: 0.69 + dy, z: -0.058, v: HOED.STEEK });
      voeg(B(0.008, 0.008, 0.006), HOEDD, VAST, MESSING, { x: -0.05, y: 0.69 + dy, z: -0.062, v: HOED.STEEK });
      voeg(B(0.062, 0.078, 0.006), HOEDD, VAST, MESSING, { y: 0.735 + dy, z: -0.069, v: HOED.HOOG });
      voeg(B(0.03, 0.03, 0.03), HOEDD, VAST, WIT, { y: 0.865 + dy, v: HOED.HOOG });
      voeg(B(0.04, 0.05, 0.006), HOEDD, VAST, MESSING, { y: 0.725 + dy, z: -0.064, v: HOED.SJAKO });
      voeg(B(0.12, 0.008, 0.006), HOEDD, VAST, WIT, { y: 0.69 + dy, z: -0.065, v: HOED.SJAKO });
      for (const x of [-0.055, 0.055]) voeg(B(0.006, 0.07, 0.008), HOEDD, VAST, MESSING, { x, y: 0.63 + dy, v: HOED.SJAKO });
      voeg(B(0.03, 0.022, 0.14), HOEDD, VAST, MESSING, { y: 0.703 + dy, v: HOED.HELM });
    }
  } else {
    voeg(B(0.18, 0.05, 0.16), HOEDD, HOEDK, null, { y: 0.68 + dy, v: HOED.STEEK });
    voeg(B(0.11, 0.2, 0.11), HOEDD, HOEDK, null, { y: 0.75 + dy, v: HOED.HOOG });
    voeg(B(0.115, 0.11, 0.115), HOEDD, HOEDK, null, { y: 0.715 + dy, v: HOED.SJAKO });
    voeg(B(0.125, 0.07, 0.125), HOEDD, HOEDK, null, { y: 0.67 + dy, v: HOED.HELM });
  }
}

// ---- een soldaat te voet (ook de tamboer, het vaandel en de kanonniers): vooruit is -z, rechts is +x, de voeten op y = 0 ----
// 678/491 (eigenaar: "inzoomen op een poppetje = een echte soldaat, met een gezicht"): ogen, wenkbrauwen, neus en mond, als platte vlakjes
// van twee driehoeken net voor het gezicht (met dozen werd het poppetje te zwaar voor de telefoon). dy = hoeveel hoger het hoofd staat dan te voet.
function gezicht(THREE, voeg, dy) {
  const PL = (w, h) => new THREE.PlaneGeometry(w, h);
  for (const x of [-0.022, 0.022]) { voeg(PL(0.016, 0.014), HOOFD, VAST, ZWART, { ry: Math.PI, x, y: 0.624 + dy, z: -0.0515 }); voeg(PL(0.022, 0.006), HOOFD, VAST, HAAR, { ry: Math.PI, x, y: 0.641 + dy, z: -0.0515 }); }
  voeg(PL(0.014, 0.022), HOOFD, VAST, '#c99f7e', { ry: Math.PI, y: 0.605 + dy, z: -0.0515 });
  voeg(PL(0.03, 0.007), HOOFD, VAST, '#7a3b2e', { ry: Math.PI, y: 0.584 + dy, z: -0.0515 });
}
// 678/508: heel dichtbij het uniform zoals het was: twee rijen knopen op de revers, de plaat waar de kruisbanden kruisen, zakkleppen,
// omgeslagen panden achter, een witte kwast op de schouder, knopen op de manchetten, veldfles en bajonetschede, knopen op de slobkousen
// en gespen op de schoenen. Alleen in de vorm voor heel dichtbij: verder weg zie je het niet, dan kost het alleen.
function voetFijn(b) {
  const { voeg, B } = b;
  for (const x of [-0.043, 0.043]) for (let i = 0; i < 5; i++) voeg(B(0.014, 0.014, 0.01), ROMP, VAST, MESSING, { x, y: 0.385 + i * 0.033, z: -0.079, v: LEGER });
  voeg(B(0.036, 0.026, 0.006), ROMP, VAST, MESSING, { y: 0.43, z: -0.089, v: LEGER });
  for (const x of [-0.07, 0.07]) {
    voeg(B(0.06, 0.022, 0.006), ROMP, OPSLAG, null, { x, y: 0.33, z: -0.068 });
    voeg(B(0.032, 0.12, 0.006), ROMP, OPSLAG, null, { x, y: 0.265, z: 0.077, v: LEGER });
  }
  voeg(B(0.078, 0.022, 0.088), ROMP, VAST, WIT, { x: 0.12, y: 0.561, v: LEGER });
  voeg(new (b.THREE.CylinderGeometry)(0.036, 0.036, 0.022, 8), ROMP, VAST, '#6d7b86', { rz: Math.PI / 2, x: -0.112, y: 0.32, z: 0.03 });
  voeg(B(0.016, 0.13, 0.022), ROMP, VAST, ZWART, { rz: 0.18, x: -0.095, y: 0.27, z: 0.05 });
  for (const [deel, x] of [[LOA, -0.13], [ROA, 0.13]]) for (const y of [0.282, 0.302]) voeg(B(0.012, 0.012, 0.01), deel, VAST, MESSING, { x: x + (x > 0 ? 0.02 : -0.02), y, z: -0.04 });
  // 678/519: de eigen kleren van de militie: een kruithoorn aan een riem en een vest onder de jas
  voeg(new (b.THREE.CylinderGeometry)(0.022, 0.007, 0.1, 6), ROMP, VAST, '#d8cca8', { rz: 1.2, x: -0.115, y: 0.33, z: -0.01, v: BURG });
  for (const x of [-0.03, 0.03]) for (let i = 0; i < 3; i++) voeg(B(0.01, 0.01, 0.008), ROMP, VAST, TIN, { x, y: 0.4 + i * 0.04, z: -0.072, v: BURG });
  for (const [deel, x] of [[LOB, -0.055], [ROB, 0.055]]) {
    for (const y of [0.05, 0.085, 0.12]) voeg(B(0.008, 0.01, 0.01), deel, VAST, TIN, { x: x + (x > 0 ? 0.041 : -0.041), y });
    voeg(B(0.03, 0.012, 0.01), deel, VAST, MESSING, { x, y: 0.034, z: -0.05 });
  }
}
// 678/508 (Cowork, 21 dec: "van dichtbij nog erg eenvoudig"): heel dichtbij een echt gezicht: oogwit met een pupil, een neus die naar voren
// steekt, oren, krullen boven de oren (zo droeg je het haar in die tijd) en wenkbrauwen.
function gezichtFijn(THREE, voeg, B, dy, bolKop) {
  const PL = (w, h) => new THREE.PlaneGeometry(w, h);
  // 678/519: op een bolle kop ligt het gezicht op de bol (anders zweven ogen en mond voor het gezicht)
  const zv = (x, y, z) => bolKop ? -Math.sqrt(Math.max(0, KOP_R * KOP_R - x * x / (KOP_SX * KOP_SX) - (y - 0.61) * (y - 0.61) / (KOP_SY * KOP_SY))) - 0.0014 + (z + 0.0512) * 0.5 : z;
  const V = (o) => { if (bolKop) o.z = zv(o.x || 0, o.y - dy, o.z); return o; };
  for (const x of [-0.022, 0.022]) {
    voeg(PL(0.022, 0.013), HOOFD, VAST, WIT, V({ ry: Math.PI, x, y: 0.624 + dy, z: -0.0512 }));
    voeg(PL(0.009, 0.011), HOOFD, VAST, '#2a2622', V({ ry: Math.PI, x: x * 0.95, y: 0.624 + dy, z: -0.0518 }));
    voeg(PL(0.024, 0.006), HOOFD, VAST, HAAR, V({ ry: Math.PI, rz: x > 0 ? -0.12 : 0.12, x, y: 0.642 + dy, z: -0.0515 }));
    voeg(PL(0.014, 0.01), HOOFD, VAST, '#d9a088', V({ ry: Math.PI, x: x * 1.45, y: 0.596 + dy, z: -0.0512 }));   // de wangen
    voeg(B(0.014, 0.028, 0.022), HOOFD, VAST, HUID, { x: x > 0 ? 0.056 : -0.056, y: 0.606 + dy, z: -0.004 });   // de oren
    voeg(B(0.02, 0.024, 0.05), HOOFD, VAST, HAAR, { x: x > 0 ? 0.056 : -0.056, y: 0.641 + dy, z: 0.012 });      // de krullen
  }
  voeg(B(0.016, 0.026, 0.016), HOOFD, VAST, '#cfa588', { y: 0.606 + dy, z: bolKop ? -0.054 : -0.056 });   // de neus
  voeg(PL(0.03, 0.007), HOOFD, VAST, '#7a3b2e', V({ ry: Math.PI, y: 0.584 + dy, z: -0.0515 }));
  voeg(B(0.1, 0.02, 0.1), HOOFD, VAST, HAAR, { y: 0.655 + dy, z: 0.004 });             // het haar onder de hoed
}
const KOP_R = 0.052, KOP_SX = 1.0, KOP_SY = 1.12;   // 678/519: de bolle kop van heel dichtbij (een iets langere bol)
function voetGeometrie(THREE, detail) {
  const b = bouwer(THREE); b.THREE = THREE; const { voeg, B, CY } = b;
  if (detail === 'korrel') {   // 678/478: in de menigte van heel ver (een stipje van een paar pixels): EEN blokje in de kleur van de jas
    voeg(B(0.2, 0.74, 0.12), ROMP, JAS, null, { y: 0.37 });
    return b.klaar();
  }
  if (detail === 'ver') {   // heel ver weg (een paar pixels): vijf blokjes, de benen in een stuk; bewegen zie je hier toch niet
    voeg(B(0.19, 0.3, 0.09), ROMP, VAST, '#b9b29d', { y: 0.15 });
    voeg(B(0.22, 0.27, 0.13), ROMP, JAS, null, { y: 0.43 });
    voeg(B(0.1, 0.1, 0.1), HOOFD, VAST, HUID, { y: 0.61 });
    voeg(B(0.15, 0.09, 0.14), HOEDD, HOEDK, null, { y: 0.7 });
    voeg(B(0.03, 0.78, 0.035), WAPEN, VAST, '#4f4338', { y: 0.17 });
    return b.klaar();
  }
  const zeer = detail === 'zeer', PL = (w, h) => new b.THREE.PlaneGeometry(w, h);
  // ovaal: een cilinder die van voren naar achteren platter is (een romp, een dij)
  const OV = (a, c, h, n, pz) => { const g = CY(a, c, h, n); g.scale(1, 1, pz); return g; };
  // 678/519: de benen in TWEE delen, de dij (wit) en het onderbeen met de slobkous en de schoen, zodat de knie kan buigen. Heel dichtbij rond.
  for (const [deel, onder, x] of [[LBEEN, LOB, -0.055], [RBEEN, ROB, 0.055]]) {
    if (zeer) {
      voeg(OV(0.043, 0.037, 0.175, 6, 0.95), deel, VAST, WIT, { x, y: 0.217 });
      voeg(CY(0.04, 0.034, 0.125, 6), onder, VAST, DONKER, { x, y: 0.072 });
      voeg(B(0.075, 0.028, 0.125), onder, VAST, ZWART, { x, y: 0.014, z: -0.02 });
    } else if (detail) {
      voeg(B(0.075, 0.17, 0.085), deel, VAST, WIT, { x, y: 0.215 });
      voeg(B(0.08, 0.12, 0.09), onder, VAST, DONKER, { x, y: 0.075 });
      voeg(B(0.08, 0.03, 0.13), onder, VAST, ZWART, { x, y: 0.015, z: -0.02 });
    } else voeg(B(0.08, 0.3, 0.09), deel, VAST, '#b9b29d', { x, y: 0.15 });
  }
  if (detail) {
    if (zeer) { voeg(OV(0.112, 0.1, 0.25, 8, 0.6), ROMP, JAS, null, { y: 0.425 }); voeg(OV(0.118, 0.108, 0.13, 8, 0.32), ROMP, JAS, null, { y: 0.265, z: 0.04 }); }   // de romp en de panden, rond
    else { voeg(B(0.22, 0.25, 0.13), ROMP, JAS, null, { y: 0.425 }); voeg(B(0.21, 0.13, 0.035), ROMP, JAS, null, { y: 0.265, z: 0.056 }); }
    // het uniform van het leger: revers, kruisbanden, ransel en deken (678/519: vlakjes in plaats van dozen, dat ruimt plaats voor de knie)
    voeg(zeer ? B(0.11, 0.17, 0.012) : PL(0.11, 0.17), ROMP, OPSLAG, null, { ry: zeer ? 0 : Math.PI, y: 0.455, z: zeer ? -0.071 : -0.0655, v: LEGER });
    for (const r of [0.62, -0.62]) voeg(zeer ? B(0.03, 0.3, 0.012) : PL(0.032, 0.3), ROMP, VAST, WIT, { ry: zeer ? 0 : Math.PI, rz: r, y: 0.43, z: zeer ? -0.079 : -0.068, v: LEGER });
    voeg(B(0.16, 0.14, 0.06), ROMP, VAST, LEER, { y: 0.44, z: 0.095, v: LEGER });                  // de ransel
    voeg(B(0.17, 0.045, 0.05), ROMP, VAST, DEKEN, { y: 0.53, z: 0.09, v: LEGER });                 // de opgerolde deken
    for (const x of [-0.12, 0.12]) voeg(B(0.07, 0.02, 0.08), ROMP, OPSLAG, null, { x, y: 0.545, v: LEGER });   // de schouderstukken
    // 678/519: eigen kleren (militie): een vest onder de jas en EEN leren riem schuin over de borst
    voeg(PL(0.1, 0.17), ROMP, VAST, '#7a5a34', { ry: Math.PI, y: 0.45, z: zeer ? -0.0665 : -0.0655, v: BURG });
    voeg(PL(0.03, 0.31), ROMP, VAST, LEER, { ry: Math.PI, rz: 0.62, y: 0.43, z: zeer ? -0.0705 : -0.068, v: BURG });
    voeg(B(0.08, 0.05, 0.045), ROMP, VAST, ZWART, { x: 0.08, y: 0.32, z: 0.06 });        // de patroontas
    voeg(B(0.08, 0.04, 0.08), ROMP, OPSLAG, null, { y: 0.565 });                        // de kraag
    if (zeer) { const k = new b.THREE.SphereGeometry(KOP_R, 8, 6); k.scale(KOP_SX, KOP_SY, 1); voeg(k, HOOFD, VAST, HUID, { y: 0.61 }); }   // 678/519: een bolle kop
    else voeg(B(0.1, 0.1, 0.1), HOOFD, VAST, HUID, { y: 0.61 });
    voeg(B(0.025, 0.07, 0.02), HOOFD, VAST, HAAR, { y: 0.6, z: 0.058 });                // de staart in het haar
    if (zeer) { gezichtFijn(b.THREE, voeg, B, 0, true); voetFijn(b); } else gezicht(b.THREE, voeg, 0);
  } else {
    voeg(B(0.22, 0.27, 0.13), ROMP, JAS, null, { y: 0.43 });
    voeg(B(0.1, 0.1, 0.1), HOOFD, VAST, HUID, { y: 0.61 });
    // 678/491: ook op middelgrote afstand geen kaal blokje: revers, witte kruisbanden (vlakjes) en de ransel
    voeg(PL(0.11, 0.17), ROMP, OPSLAG, null, { ry: Math.PI, y: 0.455, z: -0.066, v: LEGER });
    for (const r of [0.62, -0.62]) voeg(PL(0.032, 0.3), ROMP, VAST, WIT, { ry: Math.PI, rz: r, y: 0.43, z: -0.068, v: LEGER });
    voeg(B(0.16, 0.16, 0.06), ROMP, VAST, LEER, { y: 0.45, z: 0.095, v: LEGER });
    voeg(PL(0.1, 0.17), ROMP, VAST, '#7a5a34', { ry: Math.PI, y: 0.45, z: -0.066, v: BURG });
    voeg(PL(0.032, 0.3), ROMP, VAST, LEER, { ry: Math.PI, rz: 0.62, y: 0.43, z: -0.068, v: BURG });
  }
  hoeden(b, 0, detail, true);
  // 678/519: heel dichtbij de arm in twee delen (bovenarm, en onderarm met manchet en hand), zodat de elleboog kan buigen
  for (const [deel, onder, x] of [[LARM, LOA, -0.13], [RARM, ROA, 0.13]]) {
    if (zeer) {
      voeg(CY(0.034, 0.031, 0.135, 6), deel, JAS, null, { x, y: 0.465 });
      voeg(CY(0.031, 0.028, 0.08, 6), onder, JAS, null, { x, y: 0.355 });
      voeg(CY(0.036, 0.036, 0.045, 6), onder, OPSLAG, null, { x, y: 0.293 });
      voeg(new b.THREE.SphereGeometry(0.027, 5, 3), onder, VAST, HUID, { x, y: 0.254 });
    } else if (detail) {
      voeg(B(0.06, 0.25, 0.07), deel, JAS, null, { x, y: 0.405 });
      voeg(B(0.066, 0.04, 0.076), deel, OPSLAG, null, { x, y: 0.29 });
      voeg(B(0.05, 0.05, 0.05), deel, VAST, HUID, { x, y: 0.255 });
    } else voeg(B(0.06, 0.28, 0.07), deel, JAS, null, { x, y: 0.39 });
  }
  // het geweer: de oorsprong is de hand die het vasthoudt, de loop wijst naar +y (de shader zet het in de goede houding)
  if (detail) {
    voeg(B(0.035, 0.2, 0.055), WAPEN, VAST, HOUT, { y: -0.1 });
    voeg(B(0.03, 0.32, 0.035), WAPEN, VAST, HOUT, { y: 0.16 });
    voeg(B(0.018, 0.5, 0.018), WAPEN, VAST, STAAL, { y: 0.24, z: -0.018 });
    voeg(B(0.01, 0.15, 0.01), WAPEN, VAST, BLANK, { y: 0.56, z: -0.018 });
    if (detail === 'zeer') {   // 678/508: slot, haan, trekkerbeugel, laadstok, banden, kolfplaat, riem en de bajonetkoker
      voeg(B(0.012, 0.055, 0.03), WAPEN, VAST, STAAL, { x: 0.021, y: 0.02, z: -0.008 });
      voeg(B(0.008, 0.026, 0.012), WAPEN, VAST, ZWART, { x: 0.023, y: 0.055, z: -0.022 });
      voeg(B(0.008, 0.05, 0.012), WAPEN, VAST, MESSING, { y: -0.005, z: 0.024 });
      voeg(B(0.006, 0.4, 0.006), WAPEN, VAST, STAAL, { y: 0.22, z: 0.003 });
      for (const y of [0.2, 0.33, 0.45]) voeg(B(0.028, 0.012, 0.046), WAPEN, VAST, MESSING, { y, z: -0.008 });
      voeg(B(0.04, 0.012, 0.062), WAPEN, VAST, MESSING, { y: -0.2 });
      voeg(B(0.006, 0.42, 0.004), WAPEN, VAST, WIT, { y: 0.1, z: 0.034 });
      voeg(B(0.022, 0.03, 0.022), WAPEN, VAST, STAAL, { y: 0.495, z: -0.018 });
    }
    voeg(CY(0.075, 0.075, 0.08, detail === 'zeer' ? 7 : 5), TROM, VAST, WIT, { x: -0.07, y: 0.3, z: -0.1 });
    voeg(CY(0.078, 0.078, 0.02, detail === 'zeer' ? 7 : 5), TROM, JAS, null, { x: -0.07, y: 0.33, z: -0.1 });
  } else {
    voeg(B(0.03, 0.78, 0.035), WAPEN, VAST, '#4f4338', { y: 0.17 });
    voeg(B(0.15, 0.08, 0.15), TROM, VAST, WIT, { x: -0.07, y: 0.3, z: -0.1 });
  }
  return b.klaar();
}

// 678/508: heel dichtbij bij de ruiter: knopen, de omslag van de laarzen, de sabelschede, holsters, teugels en het hoofdstel van het paard
function ruiterFijn(b) {
  const { voeg, B } = b;
  for (const x of [-0.035, 0.035]) for (let i = 0; i < 4; i++) voeg(B(0.013, 0.013, 0.01), ROMP, VAST, MESSING, { x, y: 0.72 + i * 0.035, z: -0.073 });
  for (const x of [-0.12, 0.12]) { voeg(B(0.074, 0.03, 0.088), ROMP, VAST, '#3a2a1c', { x: x * 1.08, y: 0.645, z: -0.13 }); voeg(B(0.05, 0.07, 0.05), PAARD, VAST, LEER, { x: x * 0.85, y: 0.62, z: -0.17 }); }
  voeg(B(0.02, 0.36, 0.03), ROMP, VAST, STAAL, { rx: 0.5, x: -0.13, y: 0.6, z: 0.06 });
  for (const x of [-0.04, 0.04]) voeg(B(0.006, 0.006, 0.3), PAARD, VAST, ZWART, { rx: -0.22, x, y: 0.73, z: -0.27 });
  voeg(B(0.092, 0.016, 0.03), PAARD, VAST, ZWART, { rx: 0.35, y: 0.775, z: -0.5 });
  voeg(B(0.092, 0.016, 0.016), PAARD, VAST, ZWART, { y: 0.83, z: -0.37 });
  voeg(B(0.25, 0.014, 0.27), PAARD, VAST, WIT, { y: 0.503, z: 0.02 });   // de rand van het zadeldek
}
// ---- een ruiter op een paard (ook de officier te paard) ----
function ruiterGeometrie(THREE, detail) {
  const b = bouwer(THREE); b.THREE = THREE; const { voeg, B } = b;
  if (detail === 'korrel') {   // 678/478: in de menigte van heel ver: het paard en de ruiter, elk een blokje
    voeg(B(0.18, 0.62, 0.56), PAARD, PAARDK, null, { y: 0.31 });
    voeg(B(0.2, 0.36, 0.14), ROMP, JAS, null, { y: 0.8 });
    return b.klaar();
  }
  if (detail === 'ver') {   // heel ver weg: paard, poten, ruiter, hoofd, hoed
    voeg(B(0.2, 0.22, 0.6), PAARD, PAARDK, null, { y: 0.5 });
    voeg(B(0.16, 0.42, 0.52), PAARD, PAARDK, null, { y: 0.21 });
    voeg(B(0.2, 0.3, 0.14), ROMP, JAS, null, { y: 0.74 });
    voeg(B(0.1, 0.1, 0.1), HOOFD, VAST, HUID, { y: 0.94 });
    voeg(B(0.15, 0.09, 0.14), HOEDD, HOEDK, null, { y: 1.03 });
    return b.klaar();
  }
  // het paard
  voeg(B(0.2, 0.22, 0.6), PAARD, PAARDK, null, { y: 0.5 });
  voeg(B(0.1, 0.27, 0.12), PAARD, PAARDK, null, { rx: -0.55, y: 0.66, z: -0.3 });
  voeg(B(0.085, 0.09, 0.24), PAARD, PAARDK, null, { rx: 0.35, y: 0.79, z: -0.43 });
  if (detail) {
    voeg(B(0.022, 0.2, 0.1), PAARD, VAST, MANEN, { rx: -0.55, y: 0.7, z: -0.26 });
    voeg(B(0.04, 0.26, 0.05), PAARD, VAST, MANEN, { rx: 0.45, y: 0.44, z: 0.34 });
    voeg(B(0.24, 0.12, 0.26), PAARD, OPSLAG, null, { y: 0.56, z: 0.02 });               // het zadeldek
    voeg(B(0.16, 0.04, 0.16), PAARD, VAST, LEER, { y: 0.625 });
    for (const x of [-0.045, 0.045]) voeg(B(0.02, 0.05, 0.03), PAARD, PAARDK, null, { x, y: 0.88, z: -0.36 });   // de oren
  }
  for (const [deel, x, z] of [[PLV, -0.065, -0.23], [PRV, 0.065, -0.23], [PLA, -0.065, 0.23], [PRA, 0.065, 0.23]]) {
    voeg(B(0.055, 0.42, 0.065), deel, PAARDK, null, { x, y: 0.21, z });
    if (detail) voeg(B(0.062, 0.045, 0.078), deel, VAST, ZWART, { x, y: 0.022, z });
  }
  // de ruiter
  voeg(B(0.2, 0.24, 0.12), ROMP, JAS, null, { y: 0.76 });
  for (const x of [-0.12, 0.12]) { voeg(B(0.07, 0.06, 0.18), ROMP, VAST, WIT, { x, y: 0.66, z: -0.06 }); voeg(B(0.065, 0.2, 0.08), ROMP, VAST, ZWART, { x: x * 1.08, y: 0.55, z: -0.13 }); }
  if (detail) {
    voeg(B(0.1, 0.15, 0.012), ROMP, OPSLAG, null, { y: 0.78, z: -0.066 });
    voeg(B(0.03, 0.28, 0.012), ROMP, VAST, WIT, { rz: 0.62, y: 0.77, z: -0.072 });
    voeg(B(0.08, 0.04, 0.08), ROMP, OPSLAG, null, { y: 0.895 });
  }
  voeg(B(0.1, 0.1, 0.1), HOOFD, VAST, HUID, { y: 0.94 });
  if (detail === 'zeer') { gezichtFijn(b.THREE, voeg, B, 0.33); ruiterFijn(b); }   // 678/508: heel dichtbij het fijne gezicht en het tuig
  else if (detail === true) gezicht(b.THREE, voeg, 0.33);   // 678/491: de ruiter krijgt hetzelfde gezicht, 0,33 hoger
  hoeden(b, 0.33, detail);
  for (const [deel, x] of [[LARM, -0.12], [RARM, 0.12]]) { voeg(B(0.06, 0.22, 0.07), deel, JAS, null, { x, y: 0.75 }); if (detail) voeg(B(0.05, 0.05, 0.05), deel, VAST, HUID, { x, y: 0.63 }); }
  // de sabel: de oorsprong is de rechterhand, de kling wijst naar +y
  voeg(B(0.02, 0.07, 0.02), WAPEN, VAST, ZWART, { x: 0.12, y: 0.63 });
  voeg(B(0.05, 0.015, 0.05), WAPEN, VAST, STAAL, { x: 0.12, y: 0.67 });
  voeg(B(0.012, 0.5, 0.032), WAPEN, VAST, BLANK, { x: 0.12, y: 0.92 });
  return b.klaar();
}

// ---- de shader: delen draaien om hun gewricht, per poppetje een clip, starttijd, fase en tempo ----
// 678/491: DE ZACHTE OVERGANG tussen twee niveaus (eigenaar, 20 dec: "meerdere detailniveaus met zachte overgang"). Wisselt een eenheid van
// niveau, dan tekent de pagina hem een derde seconde in BEIDE lagen. Achter de komma van de vlaggen staat hoeveel er weg moet (0 = niets); het
// oude niveau laat de stippen met een raster-waarde onder dat getal weg, het nieuwe (vlag 8, gespiegeld raster) juist de andere. Samen vult dat
// elke pixel precies een keer, zonder doorzichtigheid (dan zou je duizenden poppetjes moeten sorteren). Een 4x4-raster (Bayer): zestien stappen.
const DITHER = `float bayer(vec2 q) { q = mod(floor(q), 4.0); float i = q.x + q.y * 4.0;
  return (i == 0.0 ? 0.0 : i == 1.0 ? 8.0 : i == 2.0 ? 2.0 : i == 3.0 ? 10.0 : i == 4.0 ? 12.0 : i == 5.0 ? 4.0 : i == 6.0 ? 14.0 : i == 7.0 ? 6.0 : i == 8.0 ? 3.0 : i == 9.0 ? 11.0 : i == 10.0 ? 1.0 : i == 11.0 ? 9.0 : i == 12.0 ? 15.0 : i == 13.0 ? 7.0 : i == 14.0 ? 13.0 : 5.0) / 16.0 + 1.0 / 32.0; }`;
// ---- 678/520: DE BEWEGINGEN IN EEN TEXTUUR (stap 3 van de herbouw, eigenaar 21 dec: "bewegingen in een textuur"). Tot hier rekende de
// shader elke beweging zelf uit een sinus. Nu staat per clip een tabel van standen (POSE_NF beelden, voor elk beeld de hoeken van heup,
// knie, schouder en elleboog, het voorover leunen, het op en neer gaan en waar het geweer is) in EEN kleine floattextuur, die de shader
// leest met texelFetch en ZELF tussen twee beelden in mengt (geen filtering van floats: dat gaat op sommige telefoons mis, zie het onderzoek
// in docs/linieslag-soldaten-onderzoek.md). Een beweging is dus gegevens: laden in fasen, een echte bajonetsteek en een sabelslag zijn
// sleutelstanden in plaats van een sinus. Alle vormen in 3D (heel dichtbij, dichtbij, verder, ver, korrel) en de schaduw lezen dezelfde
// tabel; het getekende beeld ver weg (twee driehoeken) houdt zijn eigen, eenvoudige beweging. Geen toeval, geen klok: de tabel komt uit
// deze code, elke keer hetzelfde.
export const POSE_NF = 32;                         // beelden per clip
export const POSE_TEXELS = 4;                      // texels (van vier getallen) per beeld
export const VOET_STAND = ['bL', 'bR', 'kL', 'kR', 'aL', 'zL', 'aR2', 'zR', 'eL', 'eR', 'leun', 'op', 'gx', 'gy', 'gz', 'wr'];
export const RUITER_STAND = ['g1', 'g2', 'g3', 'g4', 'pitch', 'op', 'armL', 'armR', 'pols', 'leun', '', ''];
const PW = 6.2831853;
const voetRust = () => ({ bL: 0, bR: 0, kL: 0.04, kR: 0.04, aL: 0.35, zL: 0.1, aR2: 0.05, zR: -0.05, eL: 0, eR: 0.15, leun: 0, op: 0, gx: -0.13, gy: 0.33, gz: -0.075, wr: 0.15 });
const ruiterRust = () => ({ g1: 0, g2: 0, g3: 0, g4: 0, pitch: 0, op: 0, armL: 0.6, armR: 0.25, pols: 0.15, leun: 0 });
// sleutelstanden: [[fase 0..1, { stand }], ...]; tussen twee sleutels zacht (smoothstep), wat een sleutel niet noemt blijft de rust
function sleutels(rust, lijst) {
  const vol = lijst.map(([f, s]) => [f, Object.assign(rust(), s)]);
  return (fase) => {
    let i = 0; while (i < vol.length - 2 && fase > vol[i + 1][0]) i++;
    const [fa, a] = vol[i], [fb, b] = vol[i + 1], t0 = Math.min(1, Math.max(0, (fase - fa) / ((fb - fa) || 1))), t = t0 * t0 * (3 - 2 * t0), uit = {};
    for (const k in a) uit[k] = a[k] + (b[k] - a[k]) * t;
    return uit;
  };
}
// LADEN (zelf uitgewerkt naar de stappen van het laden van een vuursteengeweer, gestileerd): het geweer schuin voor het lijf, de hand naar
// de mond (de patroon openbijten), het geweer rechtop met de kolf omlaag en het kruit erin, twee keer de laadstok omhoog en omlaag, en weer
// terug naar de schouder. Begin en eind zijn dezelfde stand: de clip loopt rond zolang de eenheid laadt.
const LADEN = sleutels(voetRust, [
  [0.0, { gx: 0.0, gy: 0.3, gz: -0.14, wr: -0.9, aL: 1.0, zL: 0.3, eL: 0.5, aR2: 0.6, zR: -0.15, eR: 0.9, bL: 0.08, bR: -0.05, kL: 0.08 }],
  [0.12, { gx: 0.0, gy: 0.3, gz: -0.14, wr: -0.9, aL: 1.0, zL: 0.3, eL: 0.5, aR2: 0.6, zR: -0.15, eR: 0.9, bL: 0.08, bR: -0.05, kL: 0.08 }],
  [0.2, { gx: 0.0, gy: 0.3, gz: -0.14, wr: -0.9, aL: 1.0, zL: 0.3, eL: 0.5, aR2: 0.55, zR: -0.3, eR: 2.5, bL: 0.08, bR: -0.05, kL: 0.08 }],
  [0.28, { gx: 0.0, gy: 0.3, gz: -0.14, wr: -0.9, aL: 1.0, zL: 0.3, eL: 0.5, aR2: 0.55, zR: -0.3, eR: 2.5, bL: 0.08, bR: -0.05, kL: 0.08 }],
  [0.38, { gx: 0.0, gy: 0.17, gz: -0.17, wr: -0.15, aL: 0.9, zL: 0.35, eL: 0.3, aR2: 1.9, zR: -0.35, eR: 0.6, bL: 0.08, bR: -0.05, kL: 0.08, leun: -0.05 }],
  [0.45, { gx: 0.0, gy: 0.17, gz: -0.17, wr: -0.15, aL: 0.9, zL: 0.35, eL: 0.3, aR2: 1.9, zR: -0.35, eR: 0.6, bL: 0.08, bR: -0.05, kL: 0.08, leun: -0.05 }],
  [0.52, { gx: 0.0, gy: 0.17, gz: -0.17, wr: -0.15, aL: 0.9, zL: 0.35, eL: 0.3, aR2: 2.8, zR: -0.35, eR: 0.2, bL: 0.08, bR: -0.05, kL: 0.08, leun: -0.02 }],
  [0.6, { gx: 0.0, gy: 0.17, gz: -0.17, wr: -0.15, aL: 0.9, zL: 0.35, eL: 0.3, aR2: 1.85, zR: -0.35, eR: 0.75, bL: 0.08, bR: -0.05, kL: 0.08, leun: -0.05 }],
  [0.67, { gx: 0.0, gy: 0.17, gz: -0.17, wr: -0.15, aL: 0.9, zL: 0.35, eL: 0.3, aR2: 2.8, zR: -0.35, eR: 0.2, bL: 0.08, bR: -0.05, kL: 0.08, leun: -0.02 }],
  [0.74, { gx: 0.0, gy: 0.17, gz: -0.17, wr: -0.15, aL: 0.9, zL: 0.35, eL: 0.3, aR2: 1.85, zR: -0.35, eR: 0.75, bL: 0.08, bR: -0.05, kL: 0.08, leun: -0.05 }],
  [0.86, { bL: 0.05, bR: -0.03 }],
  [0.94, { bL: 0.05, bR: -0.03 }],
  [1.0, { gx: 0.0, gy: 0.3, gz: -0.14, wr: -0.9, aL: 1.0, zL: 0.3, eL: 0.5, aR2: 0.6, zR: -0.15, eR: 0.9, bL: 0.08, bR: -0.05, kL: 0.08 }],
]);
// DE BAJONETSTEEK: in de wacht, het geweer naar achteren halen, uitvallen (voorover, voorste been ver naar voren, de punt ver vooruit),
// even vasthouden en terug in de wacht
const WACHT = { leun: -0.12, bL: 0.2, bR: -0.2, kL: 0.3, kR: 0.45, gx: 0.05, gy: 0.38, gz: -0.12, wr: -1.45, aR2: 0.9, aL: 1.2, zL: 0.4, eR: 0.5, eL: 0.4 };
const STEKEN = sleutels(voetRust, [
  [0.0, WACHT],
  [0.3, Object.assign({}, WACHT, { gz: -0.04, gy: 0.39, leun: -0.04, aR2: 0.6, aL: 1.0, eR: 0.85, eL: 0.65 })],
  [0.44, Object.assign({}, WACHT, { gz: -0.32, gy: 0.4, leun: -0.3, aR2: 1.4, aL: 1.6, eR: 0.08, eL: 0.05, bL: 0.5, bR: -0.35, kL: 0.12, kR: 0.6 })],
  [0.54, Object.assign({}, WACHT, { gz: -0.32, gy: 0.4, leun: -0.3, aR2: 1.4, aL: 1.6, eR: 0.08, eL: 0.05, bL: 0.5, bR: -0.35, kL: 0.12, kR: 0.6 })],
  [1.0, WACHT],
]);
// DE SABELSLAG te paard (de hoek van de sabel is arm + pols: 0 = recht omhoog, rond 0,6 omhoog en naar achteren, rond 4 schuin
// omlaag naar voren): de sabel hoog en naar achteren, de slag schuin omlaag (de ruiter leunt mee), uithalen en terug omhoog
const HAKKEN = sleutels(ruiterRust, [
  [0.0, { armR: 2.9, pols: 4.0, leun: 0.04 }],
  [0.3, { armR: 3.0, pols: 4.2, leun: 0.06 }],
  [0.42, { armR: 2.0, pols: 3.4, leun: -0.1 }],
  [0.55, { armR: 0.8, pols: 3.2, leun: -0.2 }],
  [0.7, { armR: 1.4, pols: 3.6, leun: -0.1 }],
  [1.0, { armR: 2.9, pols: 4.0, leun: 0.04 }],
]);
// per clip: de duur van een ronde (seconden) en of hij rondloopt; tau is de tijd in de clip (seconden, met fase en tempo erin)
export const VOET_CLIPS = [
  { duur: PW / 1.3, rond: true, stand(t) { return { op: Math.sin(t * 1.3) * 0.004 }; } },                                       // STAAN
  { duur: 1 / 1.5, rond: true, stand(t) { const s = Math.sin(t * PW * 1.5), c = Math.cos(t * PW * 1.5), bL = s * 0.45, aR2 = -bL * 0.6;     // MARS
    return { bL, bR: -bL, aR2, op: Math.abs(s) * 0.015, kL: 0.05 + Math.max(0, c) * 0.6, kR: 0.05 + Math.max(0, -c) * 0.6, eR: 0.2 + Math.max(0, aR2) * 0.6 }; } },
  { duur: 1, rond: true, stand() { return { gx: 0.07, gy: 0.5, gz: -0.12, wr: -1.5708, aR2: 1.35, zR: -0.1, aL: 1.45, zL: 0.55, bL: 0.12, bR: -0.08, kL: 0.1, kR: 0.06, eR: 0.25, eL: 0 }; } },  // RICHT
  { duur: 1, rond: false, stand(t) { const k = Math.exp(-Math.max(t, 0) * 7);                                                    // VUUR: de terugslag
    return { gx: 0.07, gy: 0.5, gz: -0.12 + 0.04 * k, wr: -1.5708 + 0.25 * k, aR2: 1.35, zR: -0.1, aL: 1.45, zL: 0.55, leun: 0.06 * k, bL: 0.12, bR: -0.08, kL: 0.1, kR: 0.06, eR: 0.25, eL: 0 }; } },
  { duur: 3.6, rond: true, stand(t, f) { return LADEN(f); } },                                                                  // LAAD
  { duur: 1 / 2.2, rond: true, stand(t) { const s = Math.sin(t * PW * 2.2), c = Math.cos(t * PW * 2.2), bL = s * 0.75;              // STORM
    return { leun: -0.22, bL, bR: -bL, op: Math.abs(s) * 0.03, gx: 0.05, gy: 0.36, gz: -0.12, wr: -1.35, aR2: 0.9, aL: 1.2, zL: 0.4, kL: 0.1 + Math.max(0, c), kR: 0.1 + Math.max(0, -c), eR: 0.3, eL: 0.2 }; } },
  { duur: 1.1, rond: true, stand(t, f) { return STEKEN(f); } },                                                                 // GEVECHT
  { duur: 1 / 2.4, rond: true, stand(t) { const s = Math.sin(t * PW * 2.4), c = Math.cos(t * PW * 2.4), bL = s * 0.8;               // VLUCHT
    return { bL, bR: -bL, aL: -bL, aR2: bL, zL: 0, zR: 0, leun: -0.1, op: Math.abs(s) * 0.035, kL: 0.1 + Math.max(0, c) * 1.1, kR: 0.1 + Math.max(0, -c) * 1.1, eL: 1.1, eR: 1.1 }; } },
  { duur: 1 / 0.8, rond: true, stand(t) { const s = Math.sin(t * PW * 0.8);                                                         // BEDIEN
    return { leun: -0.1 - 0.08 * s, aL: 1.0 + 0.5 * s, aR2: 1.0 - 0.5 * s, zL: 0.2, zR: -0.2, bL: 0.15, bR: -0.1, kL: 0.35, kR: 0.2, eL: 0.5, eR: 0.5 }; } },
  { duur: PW / 1.3, rond: true, stand(t) { return { op: Math.sin(t * 1.3) * 0.004, aL: 0.1 }; } },                             // VAANDEL
  { duur: 0.8, rond: false, stand(t) { const f = Math.min(1, Math.max(0, t / 0.8));                                             // VALT
    return { leun: f * f * 1.5708, aL: 0.8 * f, aR2: 0.8 * f, bL: 0.3 * f, kL: 0.6 * f, kR: 0.25 * f, eL: 0.5 * f, eR: 0.3 * f }; } },
];
export const RUITER_CLIPS = [
  { duur: 1, rond: true, stand() { return {}; } },                                                                               // STAAN
  { duur: 1 / 1.6, rond: true, stand(t) { const s = Math.sin(t * PW * 1.6); return { g1: s * 0.4, g4: s * 0.4, g2: -s * 0.4, g3: -s * 0.4, op: Math.abs(s) * 0.02 }; } },  // DRAF
  { duur: 1 / 1.9, rond: true, stand(t) { return galop(t); } },                                                                  // GALOP
  { duur: 1 / 1.9, rond: true, stand(t) { return Object.assign(galop(t), { armR: 1.5, pols: 3.1416 }); } },                        // CHARGE
  { duur: 0.9, rond: true, stand(t, f) { const h = HAKKEN(f), s = Math.sin(f * PW); return Object.assign(h, { g1: s * 0.15, g2: -s * 0.15, pitch: s * 0.03 }); } },  // HAKKEN
  { duur: 1 / 1.9, rond: true, stand(t) { return Object.assign(galop(t), { armR: 0.15, pols: 0.05, leun: -0.2 }); } },              // VLUCHT
  { duur: 0.8, rond: false, stand(t) { const f = Math.min(1, Math.max(0, t / 0.8)); return { pitch: -f * 0.25, leun: f * 0.9 }; } },  // VALT
];
function galop(t) { const f = t * PW * 1.9; return { g1: Math.sin(f) * 0.65, g2: Math.sin(f + 0.5) * 0.65, g3: Math.sin(f + 3.3) * 0.6, g4: Math.sin(f + 3.8) * 0.6, pitch: Math.sin(f) * 0.06, op: Math.abs(Math.sin(f)) * 0.035, leun: -0.12 }; }
// de tabel: rij 0..10 de clips te voet, rij 11..17 te paard; per rij POSE_NF beelden van POSE_TEXELS texels
export const POSE_RUITER_RIJ = VOET_CLIPS.length;
function clipBeeld(clip, i) { const f = clip.rond ? i / POSE_NF : i / (POSE_NF - 1); return { tau: f * clip.duur, fase: f }; }
export function poseTabel() {
  const rijen = VOET_CLIPS.length + RUITER_CLIPS.length, breed = POSE_NF * POSE_TEXELS, a = new Float32Array(breed * rijen * 4);
  const vul = (rij, clip, rust, sleutelsVan) => {
    for (let i = 0; i < POSE_NF; i++) {
      const { tau, fase } = clipBeeld(clip, i), s = Object.assign(rust(), clip.stand(tau, fase));
      sleutelsVan.forEach((k, j) => { a[(rij * breed + i * POSE_TEXELS) * 4 + j] = k ? s[k] : 0; });
    }
  };
  VOET_CLIPS.forEach((c, r) => vul(r, c, voetRust, VOET_STAND));
  RUITER_CLIPS.forEach((c, r) => vul(POSE_RUITER_RIJ + r, c, ruiterRust, RUITER_STAND));
  return { data: a, breed, rijen };
}
// dezelfde lezing als de shader (zelfde beelden, zelfde menging): voor de controle en voor wie in de pagina een stand wil weten
export function poseOp(tabel, ruiter, clipNr, tau) {
  const clips = ruiter ? RUITER_CLIPS : VOET_CLIPS, clip = clips[clipNr], rij = (ruiter ? POSE_RUITER_RIJ : 0) + clipNr, namen = ruiter ? RUITER_STAND : VOET_STAND;
  let x, i0, i1;
  if (clip.rond) { const f = tau / clip.duur; x = (f - Math.floor(f)) * POSE_NF; i0 = Math.floor(x) % POSE_NF; i1 = (i0 + 1) % POSE_NF; }
  else { const f = Math.min(1, Math.max(0, tau / clip.duur)); x = f * (POSE_NF - 1); i0 = Math.min(POSE_NF - 1, Math.floor(x)); i1 = Math.min(i0 + 1, POSE_NF - 1); }
  const t = x - Math.floor(x), uit = {};
  namen.forEach((k, j) => { if (!k) return; const a = tabel.data[(rij * tabel.breed + i0 * POSE_TEXELS) * 4 + j], b = tabel.data[(rij * tabel.breed + i1 * POSE_TEXELS) * 4 + j]; uit[k] = a + (b - a) * t; });
  return uit;
}
// de duur per clip in de shader (een negatieve duur = loopt niet rond)
const glDuur = (clips) => `float[${clips.length}](${clips.map((c) => (c.rond ? 1 : -1) * c.duur).map((d) => d.toFixed(6)).join(', ')})`;
const POSE_GLSL = `
uniform sampler2D uPose;
const float VOET_DUUR[${VOET_CLIPS.length}] = ${glDuur(VOET_CLIPS)};
const float RUITER_DUUR[${RUITER_CLIPS.length}] = ${glDuur(RUITER_CLIPS)};
int pI0, pI1, pRij; float pT;
// waar in de tabel: twee hele beelden en hoeveel van het tweede (zelf mengen, nooit de hardware laten filteren)
void poseKies(int rij, float duur, float tau) {
  float x;
  if (duur > 0.0) { x = fract(tau / duur) * ${POSE_NF}.0; pI0 = int(floor(x)) % ${POSE_NF}; pI1 = (pI0 + 1) % ${POSE_NF}; }
  else { x = clamp(tau / -duur, 0.0, 1.0) * ${POSE_NF - 1}.0; pI0 = min(int(floor(x)), ${POSE_NF - 1}); pI1 = min(pI0 + 1, ${POSE_NF - 1}); }
  pT = x - floor(x); pRij = rij;
}
vec4 pose(int texel) { return mix(texelFetch(uPose, ivec2(pI0 * ${POSE_TEXELS} + texel, pRij), 0), texelFetch(uPose, ivec2(pI1 * ${POSE_TEXELS} + texel, pRij), 0), pT); }
`;
// een tabel per THREE (de pagina heeft er een): gedeeld door elke laag en de schaduw
const POSE_TEX = new WeakMap();
export function poseTextuur(THREE) {
  let t = POSE_TEX.get(THREE);
  if (!t) {
    const { data, breed, rijen } = poseTabel();
    t = new THREE.DataTexture(data, breed, rijen, THREE.RGBAFormat, THREE.FloatType);
    t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    POSE_TEX.set(THREE, t);
  }
  return t;
}
export const SPIEGEL = 8;
const KOP = `
attribute vec3 aDsv;      // deel, kleurvak, hoedsoort (-1 = geen hoed)
attribute vec4 aAnim;     // clip, starttijd, fase, tempo
attribute vec4 aKleur;    // uniform, opslag, hoed, pluim: elk een sRGB-kleur als een getal (r*65536 + g*256 + b)
attribute vec3 aExtra;    // paard (zelfde vorm), vlaggen (+8 = gespiegeld raster), hoedsoort; achter de komma: de overgang (zie DITHER)
uniform float uTijd;
${POSE_GLSL}
varying float vFade, vSpiegel;
vec3 pak(float c) { vec3 k = vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0; return pow(k, vec3(2.2)); }
vec3 aP; mat3 aR;
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
void draai(vec3 piv, mat3 R) { aP = R * (aP - piv) + piv; aR = R * aR; }
float vlagAan(float v, float bit) { return mod(floor(v / bit), 2.0); }
void animeer() {
  aP = position; aR = mat3(1.0);
  int deel = int(aDsv.x + 0.5); int clip = int(aAnim.x + 0.5);
  float tau = (uTijd - aAnim.y) * aAnim.w + aAnim.z, W = 6.2831853;
  float v = aExtra.y;
  // 678/519: -2 hoort alleen bij het uniform van het leger, -3 alleen bij eigen kleren (vlag 16)
  bool burger = vlagAan(v, 16.0) > 0.5;
  bool weg = (aDsv.z > -0.5 && abs(aDsv.z - aExtra.z) > 0.5) || (int(aDsv.y + 0.5) == 4 && vlagAan(v, 4.0) < 0.5) || (deel == 8 && vlagAan(v, 2.0) < 0.5)
    || (aDsv.z < -1.5 && aDsv.z > -2.5 && burger) || (aDsv.z < -2.5 && !burger);
#ifdef RUITER
  if (weg) { aP = vec3(0.0); return; }
  // 678/520: de stand uit de tabel (de bewegingen staan in de textuur, zie POSE)
  clip = clamp(clip, 0, ${RUITER_CLIPS.length - 1});
  poseKies(${POSE_RUITER_RIJ} + clip, RUITER_DUUR[clip], tau);
  vec4 r0 = pose(0), r1 = pose(1), r2 = pose(2);
  float g1 = r0.x, g2 = r0.y, g3 = r0.z, g4 = r0.w, pitch = r1.x, op = r1.y, armL = r1.z, armR = r1.w, pols = r2.x, leun = r2.y;
  if (deel == 10) draai(vec3(0.0, 0.42, -0.23), rotX(g1));
  else if (deel == 11) draai(vec3(0.0, 0.42, -0.23), rotX(g2));
  else if (deel == 12) draai(vec3(0.0, 0.42, 0.23), rotX(g3));
  else if (deel == 13) draai(vec3(0.0, 0.42, 0.23), rotX(g4));
  bool ruiter = deel <= 7;
  if (deel == 7) draai(vec3(0.12, 0.63, 0.0), rotX(pols));
  if (deel == 4 || deel == 7) draai(vec3(0.12, 0.86, 0.0), rotX(armR) * rotZ(-0.1));
  if (deel == 3) draai(vec3(-0.12, 0.86, 0.0), rotX(armL) * rotZ(0.15));
  if (ruiter) draai(vec3(0.0, 0.64, 0.0), rotX(leun));
  draai(vec3(0.0, 0.5, 0.0), rotX(pitch));
  aP.y += op;
#else
  if (weg || (deel == 7 && (vlagAan(v, 1.0) > 0.5 || clip == 7 || clip == 8 || clip == 9))) { aP = vec3(0.0); return; }
  // 678/520: de stand uit de tabel. Alleen wat dit deel nodig heeft wordt gelezen (een telefoon rekent per hoekpunt).
  clip = clamp(clip, 0, ${VOET_CLIPS.length - 1});
  poseKies(clip, VOET_DUUR[clip], tau);
  vec4 p2 = pose(2); float eL = p2.x, eR = p2.y, leun = p2.z, op = p2.w;
  float bL = 0.0, bR = 0.0, kL = 0.0, kR = 0.0, aL = 0.0, zL = 0.0, aR2 = 0.0, zR = 0.0;
  if (deel == 5 || deel == 6 || deel == 14 || deel == 15) { vec4 p0 = pose(0); bL = p0.x; bR = p0.y; kL = p0.z; kR = p0.w; }
  if (deel == 3 || deel == 4 || deel == 16 || deel == 17) { vec4 p1 = pose(1); aL = p1.x; zL = p1.y; aR2 = p1.z; zR = p1.w; }
  vec3 g = vec3(0.0); mat3 wr = mat3(1.0);
  if (deel == 7) { vec4 p3 = pose(3); g = p3.xyz; wr = rotX(p3.w); }
  // 678/519: een onderdeel draait EERST om zijn knie of elleboog, dan met de rest van het been of de arm mee om de heup of schouder
  if (deel == 14) draai(vec3(-0.055, 0.135, 0.0), rotX(-kL));
  else if (deel == 15) draai(vec3(0.055, 0.135, 0.0), rotX(-kR));
  else if (deel == 16) draai(vec3(-0.13, 0.4, 0.0), rotX(eL));
  else if (deel == 17) draai(vec3(0.13, 0.4, 0.0), rotX(eR));
  if (deel == 5 || deel == 14) draai(vec3(-0.055, 0.3, 0.0), rotX(bL));
  else if (deel == 6 || deel == 15) draai(vec3(0.055, 0.3, 0.0), rotX(bR));
  else if (deel == 3 || deel == 16) draai(vec3(-0.13, 0.53, 0.0), rotX(aL) * rotZ(zL));
  else if (deel == 4 || deel == 17) draai(vec3(0.13, 0.53, 0.0), rotX(aR2) * rotZ(zR));
  else if (deel == 7) { aP = wr * aP + g; aR = wr; }
  draai(vec3(0.0), rotX(leun));
  aP.y += op;
#endif
}
`;

function maakMateriaal(THREE, ruiter) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.defines = ruiter ? { RUITER: '' } : {};
  const uTijd = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTijd = uTijd; sh.uniforms.uPose = { value: poseTextuur(THREE) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + KOP)
      .replace('#include <beginnormal_vertex>', 'animeer();\nvec3 objectNormal = aR * normal;\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3( tangent.xyz );\n#endif')
      .replace('#include <begin_vertex>', 'vec3 transformed = aP;')
      // vColor is in three r187 een vec4 (kleur met dekking)
      .replace('#include <color_vertex>', `vColor = vec4(1.0);
  { int sl = int(aDsv.y + 0.5); vec3 k = color;
    if (sl == 1) k = pak(aKleur.x); else if (sl == 2) k = pak(aKleur.y); else if (sl == 3) k = pak(aKleur.z); else if (sl == 4) k = pak(aKleur.w); else if (sl == 5) k = pak(aExtra.x);
    vColor = vec4(k, 1.0); }
  vFade = fract(aExtra.y); vSpiegel = mod(floor(aExtra.y / 8.0), 2.0);`);
    // 678/491: de zachte overgang tussen twee niveaus (hetzelfde stippenraster als het beeld hieronder; zie DITHER)
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vFade, vSpiegel;\n' + DITHER)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  if (vFade > 0.0) { float d = bayer(gl_FragCoord.xy); if (vSpiegel > 0.5) d = 1.0 - d; if (d < vFade) discard; }');
  };
  m.customProgramCacheKey = () => 'linieslag-figuur-' + (ruiter ? 'r' : 'v');
  return { m, uTijd };
}

// een laag poppetjes: een InstancedMesh met per poppetje plek, animatie en kleuren. detail: 'zeer' (678/508: heel dichtbij, met knopen, slot en
// opsmuk), true (dichtbij), false (verder), 'ver' (heel ver),
// 'korrel' (678/478: een stipje in een menigte waarin elke soldaat een poppetje is)
export function maakFiguurLaag(THREE, soort, detail, max) {
  const ruiter = soort === 'ruiter';
  const geo = ruiter ? ruiterGeometrie(THREE, detail) : voetGeometrie(THREE, detail);
  const per = (n) => new THREE.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage);
  const attr = { aAnim: per(4), aKleur: per(4), aExtra: per(3) };
  for (const k in attr) geo.setAttribute(k, attr[k]);
  const { m, uTijd } = maakMateriaal(THREE, ruiter);
  const mesh = new THREE.InstancedMesh(geo, m, max);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0;
  mesh.userData = { attr, uTijd, max, driehoeken: geo.index.count / 3, ruiter };
  return mesh;
}
// 678/510: een laag poppetjes een schaduw laten werpen (alleen dichtbij, in de stand Hoog). De schaduwkaart tekent de poppetjes met een
// eigen materiaal; dat moet DEZELFDE beweging rekenen (animeer), anders staat de schaduw van een lopende soldaat stil.
export function zetSchaduw(THREE, mesh, aan) {
  if (aan && !mesh.customDepthMaterial) {
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    d.defines = mesh.userData.ruiter ? { RUITER: '' } : {};
    d.onBeforeCompile = (sh) => {
      sh.uniforms.uTijd = mesh.userData.uTijd; sh.uniforms.uPose = { value: poseTextuur(THREE) };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + KOP).replace('#include <begin_vertex>', 'animeer();\nvec3 transformed = aP;');
    };
    d.customProgramCacheKey = () => 'linieslag-figuur-schaduw-' + (mesh.userData.ruiter ? 'r' : 'v');
    mesh.customDepthMaterial = d;
  }
  mesh.castShadow = !!aan;
}

// een poppetje in de laag zetten. o = { x, y, z, ry, schaal, clip, t0, fase, tempo, jas, opslag, hoed, hoedType, pluim, paard, vlaggen }
// (de kleuren zijn getallen 0xRRGGBB in sRGB, zoals in CSS; de shader rekent ze om)
export function zetFiguur(THREE, mesh, i, o) {
  // 678/478: rechtstreeks in de buffers (een draaiing om de hoogte-as en een schaal): bij duizenden poppetjes per beeld telt elke aanroep
  const e = mesh.instanceMatrix.array, k = i * 16, c = Math.cos(o.ry) * o.schaal, sn = Math.sin(o.ry) * o.schaal;
  e[k] = c; e[k + 1] = 0; e[k + 2] = -sn; e[k + 3] = 0; e[k + 4] = 0; e[k + 5] = o.schaal; e[k + 6] = 0; e[k + 7] = 0;
  e[k + 8] = sn; e[k + 9] = 0; e[k + 10] = c; e[k + 11] = 0; e[k + 12] = o.x; e[k + 13] = o.y; e[k + 14] = o.z; e[k + 15] = 1;
  const a = mesh.userData.attr, an = a.aAnim.array, kl = a.aKleur.array, ex = a.aExtra.array, k4 = i * 4, k3 = i * 3;
  an[k4] = o.clip; an[k4 + 1] = o.t0 || 0; an[k4 + 2] = o.fase || 0; an[k4 + 3] = o.tempo == null ? 1 : o.tempo;
  kl[k4] = o.jas; kl[k4 + 1] = o.opslag; kl[k4 + 2] = o.hoed; kl[k4 + 3] = o.pluim || 0xffffff;
  ex[k3] = o.paard || 0x5b4330; ex[k3 + 1] = o.vlaggen || 0; ex[k3 + 2] = o.hoedType || 0;
}
export function klaarLaag(mesh, n, tijd) {
  mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
  for (const k in mesh.userData.attr) mesh.userData.attr[k].needsUpdate = true;
  mesh.userData.uTijd.value = tijd;
}

// ---- 678/491: het BEELD, een getekend poppetje op twee driehoeken (eigenaar, 20 dec: "ook als je uitzoomt wil ik echt detail zien, niet
// ineens simpele blokjes: uniform met kleur, hoed of sjako, musket, witte banden, benen die lopen"). Ver weg kost elke vorm met dozen veel
// driehoeken voor een paar pixels; een plat vlak dat naar de camera draait en waarop de shader het poppetje TEKENT, kost er twee, en laat
// meer zien. De shader rekent met dezelfde maten als de dozen hierboven (in figuur-eenheden, de voeten op y = 0), met dezelfde kleuren per
// poppetje en dezelfde animatie (clip, starttijd, fase, tempo). Van voren: revers en kruisbanden; van achteren: de ransel en de deken; van
// opzij smaller, en de benen en het geweer bewegen zichtbaar. Randen zachtjes uitgefilterd (fwidth), dan flikkert een poppetje van zes
// pixels niet. Alles zelf getekend, geen plaatje (check_linieslag_figuren eist dat er geen beeldbestand wordt geladen).
export const BEELD = { B: 0.46, H: 0.92 };   // breedte en hoogte van het vlak, in figuur-eenheden
const BEELD_VERT = `
attribute vec4 aAnim; attribute vec4 aKleur; attribute vec3 aExtra;
uniform float uTijd;
varying vec2 vP; varying float vVoor, vOpzij, vClip, vTau, vHoed, vVlag, vFade, vSpiegel;
varying vec3 vJas, vOpslag, vHoedK, vPluim;
vec3 pak(float c) { vec3 k = vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0; return pow(k, vec3(2.2)); }
#include <fog_pars_vertex>
void main() {
  vec4 o = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vec3 ax = (modelMatrix * instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz, az = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz;
  float s = length(ax);
  vec3 naar = cameraPosition - o.xyz; vec2 h = normalize(naar.xz + vec2(1e-5));
  vec2 voor = -normalize(az.xz);                                  // het poppetje kijkt naar zijn eigen -z
  vVoor = dot(voor, h);                                           // 1 = we zien zijn voorkant, -1 = zijn rug
  vec2 rechtsP = normalize(ax.xz);
  vOpzij = dot(rechtsP, h);                                       // van opzij: welke kant op het scherm zijn voorkant wijst
  float breed = mix(0.62, 1.0, abs(vVoor));                       // van opzij is een mens smaller
  vec3 r = normalize(vec3(h.y, 0.0, -h.x));                       // rechts op het scherm, horizontaal
  vP = vec2(position.x * ${BEELD.B.toFixed(3)}, position.y * ${BEELD.H.toFixed(3)});
  vec3 w = o.xyz + r * (vP.x * breed) * s + vec3(0.0, vP.y * s, 0.0);
  vP.x /= breed;
  float tau = (uTijd - aAnim.y) * aAnim.w + aAnim.z;
  vClip = aAnim.x; vTau = tau; vHoed = aExtra.z; vVlag = floor(aExtra.y); float f = fract(aExtra.y); vFade = f; vSpiegel = mod(floor(aExtra.y / 8.0), 2.0);
  vJas = pak(aKleur.x); vOpslag = pak(aKleur.y); vHoedK = pak(aKleur.z); vPluim = pak(aKleur.w);
  vec4 mvPosition = viewMatrix * vec4(w, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const BEELD_FRAG = `
uniform float uLicht;
varying vec2 vP; varying float vVoor, vOpzij, vClip, vTau, vHoed, vVlag, vFade, vSpiegel;
varying vec3 vJas, vOpslag, vHoedK, vPluim;
#include <fog_pars_fragment>
vec2 fw;
// dekking van een rechthoek [a, b], met een zachte rand van een pixel (fwidth): een dunne band wordt vanzelf doorzichtiger in plaats van te flikkeren
float vak(vec2 p, vec2 a, vec2 b) { vec2 d = min(p - a, b - p) / fw; return clamp(min(d.x, d.y) + 0.5, 0.0, 1.0); }
// een schuin vak: een lijnstuk van a naar b met halve dikte t
float lijn(vec2 p, vec2 a, vec2 b, float t) { vec2 ab = b - a; float k = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0); float d = length(p - a - ab * k) - t; return clamp(0.5 - d / max(fw.x, fw.y), 0.0, 1.0); }
float bol(vec2 p, vec2 c, vec2 r) { vec2 q = (p - c) / r; float d = (length(q) - 1.0) * min(r.x, r.y); return clamp(0.5 - d / max(fw.x, fw.y), 0.0, 1.0); }
vec3 kl; float al;
void verf(vec3 k, float c) { kl = mix(kl, k, c); al = max(al, c); }
float bit(float v, float b) { return mod(floor(v / b), 2.0); }
${DITHER}
void main() {
  // zachte overgang naar een ander niveau: een vast raster van stippen (geen doorzichtigheid, dus geen sorteren)
  if (vFade > 0.0) { float d = bayer(gl_FragCoord.xy); if (vSpiegel > 0.5) d = 1.0 - d; if (d < vFade) discard; }
  fw = max(fwidth(vP), vec2(1e-4));
  vec2 p = vP; int clip = int(vClip + 0.5); float W = 6.2831853, zij = vOpzij, opzij = 1.0 - abs(vVoor), rug = step(vVoor, -0.15);
  // de benen: lopen, rennen of vluchten (zichtbaar vooral van opzij), stilstaan anders
  float sw = 0.0, op = 0.0;
  if (clip == 1) { sw = sin(vTau * W * 1.5) * 0.45; op = abs(sw) * 0.03; }
  else if (clip == 5 || clip == 7) { sw = sin(vTau * W * (clip == 7 ? 2.4 : 2.2)) * 0.75; op = abs(sw) * 0.06; }
  p.y -= op;
  kl = vec3(0.0); al = 0.0;
  vec3 broek = vec3(0.82, 0.78, 0.69), slob = vec3(0.025, 0.024, 0.02), schoen = vec3(0.015), huid = vec3(0.69, 0.48, 0.36), wit = vec3(0.83, 0.79, 0.68);
  vec3 hout = vec3(0.15, 0.07, 0.03), staal = vec3(0.22, 0.23, 0.25), leer = vec3(0.1, 0.055, 0.03), deken = vec3(0.25, 0.23, 0.17);
  for (int i = 0; i < 2; i++) {
    float sx = i == 0 ? -1.0 : 1.0, a = (i == 0 ? sw : -sw);
    vec2 heup = vec2(sx * 0.052, 0.3), voet = heup + vec2(sin(a) * 0.29 * zij * opzij, -cos(a) * 0.29);
    verf(broek, lijn(p, heup, mix(heup, voet, 0.55), 0.04));
    verf(slob, lijn(p, mix(heup, voet, 0.55), voet + vec2(0.0, 0.03), 0.042));
    verf(schoen, lijn(p, voet + vec2(0.0, 0.012), voet + vec2(-0.05 * zij * opzij, 0.012), 0.016));
  }
  // de jas met panden, de romp
  verf(vJas, vak(p, vec2(-0.105, 0.21), vec2(0.105, 0.33)) * (1.0 - 0.35 * (1.0 - rug)));
  verf(vJas, vak(p, vec2(-0.11, 0.3), vec2(0.11, 0.56)));
  // 678/519: eigen kleren (militie, vlag 16): een vest en EEN leren riem, geen revers, kruisbanden of ransel
  bool burger = bit(floor(vVlag + 0.5), 16.0) > 0.5;
  if (burger) {
    if (rug < 0.5) verf(vec3(0.2, 0.11, 0.035), vak(p, vec2(-0.05, 0.37), vec2(0.05, 0.54)) * abs(vVoor));   // het vest
    verf(leer * 1.6, lijn(p, vec2(0.09, 0.54), vec2(-0.09, 0.32), 0.013));                                  // de riem
  } else if (rug < 0.5) {
    verf(vOpslag, vak(p, vec2(-0.055, 0.37), vec2(0.055, 0.54)) * abs(vVoor));            // de revers
    verf(wit, lijn(p, vec2(-0.09, 0.54), vec2(0.09, 0.32), 0.014) * 0.95);                   // de kruisbanden
    verf(wit, lijn(p, vec2(0.09, 0.54), vec2(-0.09, 0.32), 0.014) * 0.95);
  } else {
    verf(wit, lijn(p, vec2(-0.09, 0.54), vec2(0.09, 0.32), 0.014) * 0.95);
    verf(leer, vak(p, vec2(-0.08, 0.37), vec2(0.08, 0.51)));                                // de ransel
    verf(deken, vak(p, vec2(-0.085, 0.505), vec2(0.085, 0.555)));                            // de opgerolde deken
  }
  verf(vOpslag, vak(p, vec2(-0.045, 0.54), vec2(0.045, 0.585)));                             // de kraag
  // de armen (en bij richten, vuren en stormen naar voren)
  bool richt = clip == 2 || clip == 3 || clip == 5 || clip == 6 || clip == 8;
  float as = clip == 1 ? sw * 0.6 : clip == 7 ? sin(vTau * W * 2.4) * 0.8 : 0.0;
  for (int i = 0; i < 2; i++) {
    float sx = i == 0 ? -1.0 : 1.0; vec2 sch = vec2(sx * 0.125, 0.53);
    vec2 hand = richt ? sch + vec2((0.08 * zij * opzij) - sx * 0.05 * abs(vVoor), -0.06) : sch + vec2(sin(as * sx) * 0.2 * zij * opzij, -0.25);
    verf(vJas, lijn(p, sch, hand, 0.032));
    verf(huid, bol(p, hand, vec2(0.026)));
  }
  // het hoofd en het hoofddeksel (vier soorten, net als de dozen)
  verf(huid, vak(p, vec2(-0.048, 0.56), vec2(0.048, 0.665)));
  int ht = int(vHoed + 0.5);
  if (ht == 0) { verf(vHoedK, vak(p, vec2(-0.1, 0.655), vec2(0.1, 0.695))); verf(vHoedK, bol(p, vec2(0.0, 0.695), vec2(0.06, 0.035))); }
  else if (ht == 1) { verf(vHoedK, vak(p, vec2(-0.055, 0.655), vec2(0.055, 0.83)) * step(abs(p.x), 0.055 - (p.y - 0.655) * 0.12)); if (rug < 0.5) verf(vOpslag, vak(p, vec2(-0.04, 0.69), vec2(0.04, 0.8)) * abs(vVoor)); }
  else if (ht == 2) { verf(vHoedK, vak(p, vec2(-0.06, 0.655), vec2(0.06, 0.775))); verf(slob, vak(p, vec2(-0.065, 0.652), vec2(0.065 + 0.03 * zij * opzij, 0.665))); }
  else if (ht == 3) { verf(vHoedK, bol(p, vec2(0.0, 0.66), vec2(0.07, 0.07)) * step(0.655, p.y)); }
  else { verf(vHoedK, vak(p, vec2(-0.115, 0.655), vec2(0.115, 0.675))); verf(vHoedK, vak(p, vec2(-0.058, 0.67), vec2(0.058, 0.74))); verf(slob, vak(p, vec2(-0.06, 0.672), vec2(0.06, 0.686))); }   // 678/519: de ronde hoed
  if (bit(floor(vVlag + 0.5), 4.0) > 0.5) verf(vPluim, ht == 2 ? vak(p, vec2(-0.014, 0.775), vec2(0.014, 0.85)) : bol(p, vec2(-0.05, 0.715), vec2(0.02, 0.035)));
  // de trom (tamboer) en het geweer (niet bij het vaandel, de staf en de kanonniers)
  if (bit(floor(vVlag + 0.5), 2.0) > 0.5) verf(wit, vak(p, vec2(-0.16, 0.26), vec2(-0.02, 0.36)));
  if (bit(floor(vVlag + 0.5), 1.0) < 0.5 && clip != 7 && clip != 8 && clip != 9) {
    vec2 a, b;
    if (clip == 2 || clip == 3) { a = vec2(0.0, 0.49); b = a + vec2(0.62 * zij * opzij + 0.0001, 0.0); }          // in de aanslag
    else if (clip == 5 || clip == 6) { a = vec2(0.05, 0.36); b = a + vec2(0.55 * zij * opzij + 0.0001, 0.05); }   // geveld, met de bajonet vooruit
    else if (clip == 4) { a = vec2(0.03, 0.06); b = vec2(0.06, 0.74); }                                         // laden: het geweer rechtop voor zich
    else { a = vec2(-0.14, 0.2); b = vec2(-0.12, 0.92); }                                                       // op de schouder
    float l = length(b - a);
    if (l > 0.02) { verf(hout, lijn(p, a, mix(a, b, 0.78), 0.016)); verf(staal, lijn(p, mix(a, b, 0.55), b, 0.009)); }
  }
  // de vuurmond bij het salvo: een kort geel-wit flitsje voor de loop
  if (clip == 3 && vTau < 0.12) verf(vec3(1.0, 0.85, 0.45), bol(p, vec2(0.66 * zij * opzij, 0.49), vec2(0.06, 0.04)));
  if (al < 0.5) discard;
  // licht: van boven iets lichter, de onderkant iets donkerder (een plat vlak heeft geen echte schaduw)
  float licht = uLicht * (0.78 + 0.32 * clamp(p.y / 0.8, 0.0, 1.0));
  gl_FragColor = vec4(kl * licht, 1.0);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
export function maakBeeldLaag(THREE, max) {
  const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
  const per = (n) => new THREE.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage);
  const attr = { aAnim: per(4), aKleur: per(4), aExtra: per(3) };
  for (const k in attr) geo.setAttribute(k, attr[k]);
  const uTijd = { value: 0 }, uLicht = { value: 1 };
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uLicht: { value: 1 } }]),
    vertexShader: BEELD_VERT,
    fragmentShader: BEELD_FRAG, fog: true, side: THREE.DoubleSide,
  });
  m.uniforms.uTijd = uTijd; m.uniforms.uLicht = uLicht;
  const mesh = new THREE.InstancedMesh(geo, m, max);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0;
  mesh.userData = { attr, uTijd, uLicht, max, driehoeken: 2, beeld: true };
  return mesh;
}
