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
export const HOED = { STEEK: 0, HOOG: 1, SJAKO: 2, HELM: 3 };
// vlaggen per poppetje (opgeteld): geen wapen, een trom, een pluim
export const VLAG = { GEEN_WAPEN: 1, TROM: 2, PLUIM: 4 };
export const HOOGTE = 0.78;   // de hoogte van een staand poppetje (tot boven op het hoofd), in figuur-eenheden

const HUID = '#d9b896', WIT = '#ebe4cf', ZWART = '#211f1b', DONKER = '#2c2a25', LEER = '#5a4330', HOUT = '#6b4a2b', STAAL = '#7f8388', BLANK = '#d4d7da', HAAR = '#3a2a1c', DEKEN = '#8a8473', MANEN = '#2a2018';
// delen (dezelfde nummers in de shader)
const ROMP = 0, HOOFD = 1, HOEDD = 2, LARM = 3, RARM = 4, LBEEN = 5, RBEEN = 6, WAPEN = 7, TROM = 8, PAARD = 9, PLV = 10, PRV = 11, PLA = 12, PRA = 13;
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
function hoeden(b, dy, detail) {
  const { voeg, B, CY } = b;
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
  } else {
    voeg(B(0.18, 0.05, 0.16), HOEDD, HOEDK, null, { y: 0.68 + dy, v: HOED.STEEK });
    voeg(B(0.11, 0.2, 0.11), HOEDD, HOEDK, null, { y: 0.75 + dy, v: HOED.HOOG });
    voeg(B(0.115, 0.11, 0.115), HOEDD, HOEDK, null, { y: 0.715 + dy, v: HOED.SJAKO });
    voeg(B(0.125, 0.07, 0.125), HOEDD, HOEDK, null, { y: 0.67 + dy, v: HOED.HELM });
  }
}

// ---- een soldaat te voet (ook de tamboer, het vaandel en de kanonniers): vooruit is -z, rechts is +x, de voeten op y = 0 ----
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
  for (const [deel, x] of [[LBEEN, -0.055], [RBEEN, 0.055]]) {
    if (detail) {
      voeg(B(0.075, 0.17, 0.085), deel, VAST, WIT, { x, y: 0.215 });
      voeg(B(0.08, 0.12, 0.09), deel, VAST, DONKER, { x, y: 0.075 });
      voeg(B(0.08, 0.03, 0.13), deel, VAST, ZWART, { x, y: 0.015, z: -0.02 });
    } else voeg(B(0.08, 0.3, 0.09), deel, VAST, '#b9b29d', { x, y: 0.15 });
  }
  if (detail) {
    voeg(B(0.22, 0.25, 0.13), ROMP, JAS, null, { y: 0.425 });
    voeg(B(0.21, 0.13, 0.035), ROMP, JAS, null, { y: 0.265, z: 0.056 });                 // de panden van de jas
    voeg(B(0.11, 0.17, 0.012), ROMP, OPSLAG, null, { y: 0.455, z: -0.071 });             // de revers
    for (const r of [0.62, -0.62]) voeg(B(0.03, 0.3, 0.012), ROMP, VAST, WIT, { rz: r, y: 0.43, z: -0.079 });   // de kruisbanden
    voeg(B(0.16, 0.14, 0.06), ROMP, VAST, LEER, { y: 0.44, z: 0.095 });                  // de ransel
    voeg(B(0.17, 0.045, 0.05), ROMP, VAST, DEKEN, { y: 0.53, z: 0.09 });                 // de opgerolde deken
    voeg(B(0.08, 0.05, 0.045), ROMP, VAST, ZWART, { x: 0.08, y: 0.32, z: 0.06 });        // de patroontas
    voeg(B(0.08, 0.04, 0.08), ROMP, OPSLAG, null, { y: 0.565 });                        // de kraag
    for (const x of [-0.12, 0.12]) voeg(B(0.07, 0.02, 0.08), ROMP, OPSLAG, null, { x, y: 0.545 });   // de schouderstukken
    voeg(B(0.1, 0.1, 0.1), HOOFD, VAST, HUID, { y: 0.61 });
    voeg(B(0.025, 0.07, 0.02), HOOFD, VAST, HAAR, { y: 0.6, z: 0.058 });                // de staart in het haar
  } else {
    voeg(B(0.22, 0.27, 0.13), ROMP, JAS, null, { y: 0.43 });
    voeg(B(0.1, 0.1, 0.1), HOOFD, VAST, HUID, { y: 0.61 });
  }
  hoeden(b, 0, detail);
  for (const [deel, x] of [[LARM, -0.13], [RARM, 0.13]]) {
    if (detail) {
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
    voeg(CY(0.075, 0.075, 0.08, 7), TROM, VAST, WIT, { x: -0.07, y: 0.3, z: -0.1 });
    voeg(CY(0.078, 0.078, 0.02, 7), TROM, JAS, null, { x: -0.07, y: 0.33, z: -0.1 });
  } else {
    voeg(B(0.03, 0.78, 0.035), WAPEN, VAST, '#4f4338', { y: 0.17 });
    voeg(B(0.15, 0.08, 0.15), TROM, VAST, WIT, { x: -0.07, y: 0.3, z: -0.1 });
  }
  return b.klaar();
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
  hoeden(b, 0.33, detail);
  for (const [deel, x] of [[LARM, -0.12], [RARM, 0.12]]) { voeg(B(0.06, 0.22, 0.07), deel, JAS, null, { x, y: 0.75 }); if (detail) voeg(B(0.05, 0.05, 0.05), deel, VAST, HUID, { x, y: 0.63 }); }
  // de sabel: de oorsprong is de rechterhand, de kling wijst naar +y
  voeg(B(0.02, 0.07, 0.02), WAPEN, VAST, ZWART, { x: 0.12, y: 0.63 });
  voeg(B(0.05, 0.015, 0.05), WAPEN, VAST, STAAL, { x: 0.12, y: 0.67 });
  voeg(B(0.012, 0.5, 0.032), WAPEN, VAST, BLANK, { x: 0.12, y: 0.92 });
  return b.klaar();
}

// ---- de shader: delen draaien om hun gewricht, per poppetje een clip, starttijd, fase en tempo ----
const KOP = `
attribute vec3 aDsv;      // deel, kleurvak, hoedsoort (-1 = geen hoed)
attribute vec4 aAnim;     // clip, starttijd, fase, tempo
attribute vec4 aKleur;    // uniform, opslag, hoed, pluim: elk een sRGB-kleur als een getal (r*65536 + g*256 + b)
attribute vec3 aExtra;    // paard (zelfde vorm), vlaggen, hoedsoort
uniform float uTijd;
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
  bool weg = (aDsv.z > -0.5 && abs(aDsv.z - aExtra.z) > 0.5) || (int(aDsv.y + 0.5) == 4 && vlagAan(v, 4.0) < 0.5) || (deel == 8 && vlagAan(v, 2.0) < 0.5);
#ifdef RUITER
  if (weg) { aP = vec3(0.0); return; }
  float g1 = 0.0, g2 = 0.0, g3 = 0.0, g4 = 0.0, pitch = 0.0, op = 0.0, armL = 0.6, armR = 0.25, pols = 0.15, leun = 0.0;
  if (clip == 1) { float s = sin(tau * W * 1.6); g1 = s * 0.4; g4 = s * 0.4; g2 = -s * 0.4; g3 = -s * 0.4; op = abs(s) * 0.02; }
  else if (clip == 2 || clip == 3 || clip == 5) { float f = tau * W * 1.9; g1 = sin(f) * 0.65; g2 = sin(f + 0.5) * 0.65; g3 = sin(f + 3.3) * 0.6; g4 = sin(f + 3.8) * 0.6; pitch = sin(f) * 0.06; op = abs(sin(f)) * 0.035; leun = -0.12; }
  else if (clip == 4) { float f = tau * W * 0.7; g1 = sin(f) * 0.15; g2 = -g1; pitch = sin(f) * 0.03; }
  if (clip == 3) { armR = 1.5; pols = 3.1416; }
  else if (clip == 4) { float s = sin(tau * W * 1.25); armR = 1.7 + 1.0 * s; pols = 2.8; leun = -0.06; }
  else if (clip == 5) { armR = 0.15; pols = 0.05; leun = -0.2; }
  if (clip == 6) { float f = clamp(tau / 0.8, 0.0, 1.0); pitch = -f * 0.25; leun = f * 0.9; }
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
  float bL = 0.0, bR = 0.0, aL = 0.35, zL = 0.1, aR2 = 0.05, zR = -0.05, leun = 0.0, op = 0.0;
  vec3 g = vec3(-0.13, 0.33, -0.075); mat3 wr = rotX(0.15);     // het geweer op de schouder
  if (clip == 0 || clip == 9) { op = sin(tau * 1.3) * 0.004; if (clip == 9) aL = 0.1; }
  else if (clip == 1) { float s = sin(tau * W * 1.5); bL = s * 0.45; bR = -bL; aR2 = -bL * 0.6; op = abs(s) * 0.015; }
  else if (clip == 2 || clip == 3) {
    float k = clip == 3 ? exp(-max(tau, 0.0) * 7.0) : 0.0;
    g = vec3(0.07, 0.5, -0.12 + 0.04 * k); wr = rotX(-1.5708 + 0.25 * k); aR2 = 1.35; zR = -0.1; aL = 1.45; zL = 0.55; leun = 0.06 * k; bL = 0.12; bR = -0.08;
  }
  else if (clip == 4) { g = vec3(-0.03, 0.22, -0.13); wr = rotX(0.05); aL = 0.7; zL = 0.3; aR2 = 2.25 + 0.55 * sin(tau * W * 1.2); zR = -0.2; }
  else if (clip == 5) { float s = sin(tau * W * 2.2); leun = -0.22; bL = s * 0.75; bR = -bL; op = abs(s) * 0.03; g = vec3(0.05, 0.36, -0.12); wr = rotX(-1.35); aR2 = 0.9; aL = 1.2; zL = 0.4; }
  else if (clip == 6) { float s = max(0.0, sin(tau * W * 1.1)); leun = -0.12; bL = 0.2; bR = -0.2; g = vec3(0.05, 0.38, -0.12 - 0.12 * s); wr = rotX(-1.45); aR2 = 0.9 + 0.5 * s; aL = 1.2 + 0.4 * s; zL = 0.4; }
  else if (clip == 7) { float s = sin(tau * W * 2.4); bL = s * 0.8; bR = -bL; aL = -bL; aR2 = bL; zL = 0.0; zR = 0.0; leun = -0.1; op = abs(s) * 0.035; }
  else if (clip == 8) { float s = sin(tau * W * 0.8); leun = -0.1 - 0.08 * s; aL = 1.0 + 0.5 * s; aR2 = 1.0 - 0.5 * s; zL = 0.2; zR = -0.2; bL = 0.15; bR = -0.1; }
  if (clip == 10) { float f = clamp(tau / 0.8, 0.0, 1.0); leun = f * f * 1.5708; aL = 0.8 * f; aR2 = 0.8 * f; bL = 0.3 * f; }
  if (deel == 5) draai(vec3(-0.055, 0.3, 0.0), rotX(bL));
  else if (deel == 6) draai(vec3(0.055, 0.3, 0.0), rotX(bR));
  else if (deel == 3) draai(vec3(-0.13, 0.53, 0.0), rotX(aL) * rotZ(zL));
  else if (deel == 4) draai(vec3(0.13, 0.53, 0.0), rotX(aR2) * rotZ(zR));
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
    sh.uniforms.uTijd = uTijd;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + KOP)
      .replace('#include <beginnormal_vertex>', 'animeer();\nvec3 objectNormal = aR * normal;\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3( tangent.xyz );\n#endif')
      .replace('#include <begin_vertex>', 'vec3 transformed = aP;')
      // vColor is in three r187 een vec4 (kleur met dekking)
      .replace('#include <color_vertex>', `vColor = vec4(1.0);
  { int sl = int(aDsv.y + 0.5); vec3 k = color;
    if (sl == 1) k = pak(aKleur.x); else if (sl == 2) k = pak(aKleur.y); else if (sl == 3) k = pak(aKleur.z); else if (sl == 4) k = pak(aKleur.w); else if (sl == 5) k = pak(aExtra.x);
    vColor = vec4(k, 1.0); }`);
  };
  m.customProgramCacheKey = () => 'linieslag-figuur-' + (ruiter ? 'r' : 'v');
  return { m, uTijd };
}

// een laag poppetjes: een InstancedMesh met per poppetje plek, animatie en kleuren. detail: true (dichtbij), false (verder), 'ver' (heel ver),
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
  mesh.userData = { attr, uTijd, max, driehoeken: geo.index.count / 3 };
  return mesh;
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
