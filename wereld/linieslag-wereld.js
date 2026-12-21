// ---- 678/510: DE ECHTE WERELD ROND HET SLAGVELD (stap 1 van de nieuwe Linieslag) ----
// Eigenaar, 21 dec: "veel realistischer, zoals op de foto". Een lucht met zon en wolken (geen egale kleur meer), gras met echte structuur
// en reliëf, heuvels tot aan de horizon die in de mist verdwijnen, en schaduwen alleen dichtbij (daar zie je ze; verder weg kosten ze
// alleen maar). Drie standen, Laag, Midden en Hoog, die het spel vanzelf kiest en die de speler zelf kan zetten.
//
// Alles hier is zelf gemaakt: de lucht rekent de shader uit, het gras tekent dit bestand zelf op een canvas. Liggen er later vrije
// (CC0) foto-texturen of een HDRI-lucht naast, dan staan ze in BESTANDEN en worden ze gebruikt in plaats van de zelfgetekende, met hun
// bron en licentie in linieslag-wereld/LICENTIES.md. Zonder die bestanden werkt alles precies zo, alleen met het eigen gras.
//
// Dit bestand rekent en tekent alleen: geen toeval (alles uit een vaste hash), geen klok, geen netwerk tenzij BESTANDEN iets noemt.

export const STANDEN = ['laag', 'midden', 'hoog'];
export const STAND_NAAM = { laag: 'Laag', midden: 'Midden', hoog: 'Hoog' };
export const SLEUTEL = 'linieslag_beeld';

// wat elke stand doet. schaduw: grootte van de schaduwkaart (0 = geen); straal: tot hoe ver om het midden van het beeld er schaduwen zijn;
// gras: grootte van het zelfgetekende gras; ring: hoeveel stappen de heuvels tot de horizon krijgen; bomen: hoeveel bomen op die heuvels;
// figuren: werpen de poppetjes dichtbij zelf een schaduw
export const INSTEL = {
  laag:   { pbr: false, schaduw: 0,    straal: 0,  gras: 0,   foto: 0,    hdri: false, ring: 28, bomen: 0,   wolken: 0,    toon: false, figuren: false },
  midden: { pbr: true,  schaduw: 1024, straal: 30, gras: 512, foto: 512,  hdri: false, ring: 48, bomen: 260, wolken: 0.85, toon: true,  figuren: false },
  hoog:   { pbr: true,  schaduw: 2048, straal: 46, gras: 512, foto: 1024, hdri: true,  ring: 72, bomen: 520, wolken: 1,    toon: true,  figuren: true },
};
// foto: welk vrij gras (zie BESTANDEN) deze stand ophaalt (0 = geen: Laag haalt NIETS op en tekent alles zelf); hdri: de echte lucht

// Vrije bestanden (CC0) die naast dit bestand liggen, in linieslag-wereld/. null = er liggen er geen: dan alles zelfgetekend, en er gaat
// GEEN verzoek de deur uit (een verzoek naar een bestand dat er niet is, geeft een fout in de console).
// Bron en licentie van elk bestand: linieslag-wereld/LICENTIES.md (Poly Haven, CC0). tegel: hoeveel meter op het veld een tegel gras is.
export const BESTANDEN = {
  lucht: 'lucht-1k.hdr',
  gras: {
    512: { kleur: 'gras-kleur-512.jpg', normaal: 'gras-normaal-512.jpg', ruw: 'gras-ruw-512.jpg' },
    1024: { kleur: 'gras-kleur-1024.jpg', normaal: 'gras-normaal-1024.jpg', ruw: 'gras-ruw-1024.jpg' },
  },
  tegel: 2.4,
};

// Een Radiance-bestand (.hdr, RGBE, met of zonder de gangbare regel-compressie) lezen: { w, h, data } met data = r, g, b per pixel
// (lineair licht), de bovenste rij eerst. Zelf geschreven: geen bibliotheek erbij.
export function leesHdr(buf) {
  const b = new Uint8Array(buf); let p = 0;
  const regel = () => { let t = ''; while (p < b.length && b[p] !== 10) t += String.fromCharCode(b[p++]); p++; return t; };
  if (!/^#\?(RADIANCE|RGBE)/.test(regel())) throw new Error('geen hdr-bestand');
  let r; while ((r = regel()) !== '') { if (p >= b.length) throw new Error('hdr zonder maat'); if (r.startsWith('FORMAT=') && r !== 'FORMAT=32-bit_rle_rgbe') throw new Error('onbekend hdr-formaat'); }
  const m = regel().match(/^-Y (\d+) \+X (\d+)$/); if (!m) throw new Error('onbekende hdr-maat');
  const h = +m[1], w = +m[2], rgbe = new Uint8Array(w * h * 4), rij = new Uint8Array(w * 4);
  for (let y = 0; y < h; y++) {
    if (w < 8 || w > 0x7fff || b[p] !== 2 || b[p + 1] !== 2 || (b[p + 2] & 0x80)) { rgbe.set(b.subarray(p, p + w * 4), y * w * 4); p += w * 4; continue; }
    if (((b[p + 2] << 8) | b[p + 3]) !== w) throw new Error('hdr-rij klopt niet'); p += 4;
    for (let c = 0; c < 4; c++) { let x = 0; while (x < w) { let n = b[p++]; if (n > 128) { n -= 128; const v = b[p++]; for (let k = 0; k < n; k++) rij[(x++) * 4 + c] = v; } else for (let k = 0; k < n; k++) rij[(x++) * 4 + c] = b[p++]; } }
    rgbe.set(rij, y * w * 4);
  }
  const data = new Float32Array(w * h * 3);
  for (let i = 0; i < w * h; i++) { const e = rgbe[i * 4 + 3]; if (!e) continue; const f = Math.pow(2, e - 136); data[i * 3] = (rgbe[i * 4] + 0.5) * f; data[i * 3 + 1] = (rgbe[i * 4 + 1] + 0.5) * f; data[i * 3 + 2] = (rgbe[i * 4 + 2] + 0.5) * f; }
  return { w, h, data };
}
// uit een lucht: waar de zon staat (de helderste pixel, als richting) en de kleur van de horizon (voor de mist), lineair
export function luchtFeiten(L) {
  let best = -1, bi = 0; for (let i = 0; i < L.w * L.h; i++) { const v = L.data[i * 3] + L.data[i * 3 + 1] + L.data[i * 3 + 2]; if (v > best) { best = v; bi = i; } }
  const x = bi % L.w, y = Math.floor(bi / L.w), u = (x + 0.5) / L.w, v = 1 - (y + 0.5) / L.h, phi = (u - 0.5) * Math.PI * 2, lat = (v - 0.5) * Math.PI;
  const zon = [Math.cos(lat) * Math.cos(phi), Math.sin(lat), Math.cos(lat) * Math.sin(phi)];
  const hor = [0, 0, 0]; let n = 0;
  for (let yy = Math.floor(L.h * 0.44); yy < Math.floor(L.h * 0.49); yy++) for (let xx = 0; xx < L.w; xx += 2) { const o = (yy * L.w + xx) * 3; hor[0] += Math.min(4, L.data[o]); hor[1] += Math.min(4, L.data[o + 1]); hor[2] += Math.min(4, L.data[o + 2]); n++; }
  return { zon, horizon: hor.map((c) => c / Math.max(1, n)) };
}

export function keuze() { try { const v = localStorage.getItem(SLEUTEL); return STANDEN.includes(v) ? v : 'auto'; } catch (e) { return 'auto'; } }
export function zetKeuze(v) { try { if (STANDEN.includes(v)) localStorage.setItem(SLEUTEL, v); else localStorage.removeItem(SLEUTEL); } catch (e) { /* geen opslag */ } }

// Wat dit toestel vanzelf krijgt. Een software-tekenaar (geen echte grafische chip) altijd Laag. Een telefoon hoogstens Midden: de
// meting op de rektelefoons beslist of er meer kan, en de regelaar zet hem vanzelf lager als het te traag is.
export function kiesStand(t) {
  if (t.software) return 'laag';
  const k = t.kernen || 4, g = t.geheugen || 4;
  if (t.telefoon) return k >= 8 && g >= 6 ? 'midden' : 'laag';
  return k >= 8 && g >= 8 ? 'hoog' : k >= 4 ? 'midden' : 'laag';
}
// een stand omlaag (null = al de laagste)
export function lager(s) { const i = STANDEN.indexOf(s); return i > 0 ? STANDEN[i - 1] : null; }

// ---- vaste ruis (geen toeval: dezelfde slag geeft altijd dezelfde heuvels) ----
function h2(a, b, z) { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(z | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function ruis(x, z, zaad) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  const a = h2(i, j, zaad), b = h2(i + 1, j, zaad), c = h2(i, j + 1, zaad), d = h2(i + 1, j + 1, zaad);
  return (a * (1 - su) + b * su) * (1 - sv) + (c * (1 - su) + d * su) * sv;
}
export function fbm(x, z, zaad, n) { let s = 0, a = 0.5, f = 1, t = 0; for (let k = 0; k < (n || 5); k++) { s += a * ruis(x * f, z * f, zaad + k * 17); t += a; a *= 0.5; f *= 2.03; } return s / t; }
export function zaadVan(tekst) { let h = 2166136261; for (const c of String(tekst || '')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) % 100000; }

// De heuvels rond het veld: hoe hoog op afstand d (meter, buiten de rand van het veld). Aan de rand de hoogte van het veld zelf, en
// daarna langzaam golvend omhoog: dichtbij zacht (anders staat er een muur om het slagveld), ver weg hoger, tot een heuvelrug aan de horizon.
export function heuvelHoogte(x, z, d, rand, zaad) {
  const sm = Math.min(1, d / 90), s = sm * sm * (3 - 2 * sm);
  const amp = 3 + Math.min(d, 600) * 0.055;
  const heuvel = (fbm(x / 140, z / 140, zaad, 5) - 0.42) * 2 * amp + Math.max(0, d - 380) * 0.05;
  return rand * (1 - s) + Math.max(rand - 1, heuvel) * s;
}

// ---- het gras, zelf getekend: duizenden sprietjes op een naadloos vlak, plus een hoogtebeeld voor het reliëf (normaalkaart) ----
export function tekenGras(n) {
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
  const hoog = new Float32Array(n * n);
  x.fillStyle = '#7d8a5a'; x.fillRect(0, 0, n, n);
  // vlekken grond en droger gras ertussen (groot, zacht)
  for (let i = 0; i < n * 0.08; i++) {
    const px = h2(i, 1, 9) * n, py = h2(i, 2, 9) * n, r = (0.03 + h2(i, 3, 9) * 0.08) * n, droog = h2(i, 4, 9) > 0.55;
    for (const [ox, oy] of [[0, 0], [-n, 0], [n, 0], [0, -n], [0, n]]) {
      const gr = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r);
      gr.addColorStop(0, droog ? 'rgba(150,140,92,0.45)' : 'rgba(92,84,58,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = gr; x.fillRect(px + ox - r, py + oy - r, r * 2, r * 2);
    }
  }
  // de sprietjes: korte, iets gebogen streepjes in groen, geelgroen en olijf; elk ook als hoogte in het hoogtebeeld
  const tal = Math.round(n * n * 0.07), kl = [[96, 122, 58], [112, 134, 66], [82, 104, 50], [136, 140, 78], [70, 90, 44], [120, 128, 70]];
  for (let i = 0; i < tal; i++) {
    const px = h2(i, 5, 3) * n, py = h2(i, 6, 3) * n, l = (0.012 + h2(i, 7, 3) * 0.022) * n, hk = (h2(i, 8, 3) - 0.5) * 1.1, k = kl[Math.floor(h2(i, 9, 3) * kl.length)];
    const licht = 0.8 + h2(i, 10, 3) * 0.4, ex = px + Math.sin(hk) * l, ey = py - Math.cos(hk) * l;
    x.strokeStyle = 'rgb(' + Math.round(k[0] * licht) + ',' + Math.round(k[1] * licht) + ',' + Math.round(k[2] * licht) + ')'; x.lineWidth = Math.max(1, n / 400);
    for (const [ox, oy] of [[0, 0], [-n, 0], [n, 0], [0, -n], [0, n]]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.quadraticCurveTo(px + ox, py + oy - l * 0.6, ex + ox, ey + oy); x.stroke(); }
    // hoogte: de top van het sprietje het hoogst
    for (let s = 0; s <= 4; s++) { const t = s / 4, qx = ((Math.round(px + (ex - px) * t) % n) + n) % n, qy = ((Math.round(py + (ey - py) * t) % n) + n) % n; hoog[qy * n + qx] = Math.max(hoog[qy * n + qx], 0.3 + t * 0.7 * licht); }
  }
  // een zachte onderlaag in het hoogtebeeld (kluiten), naadloos
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const f = n / 16; hoog[j * n + i] = Math.max(hoog[j * n + i], ruisNaad(i / f, j / f, 16) * 0.45); }
  // normaalkaart uit het hoogtebeeld (naadloos: de buren lopen rond)
  const nc = document.createElement('canvas'); nc.width = nc.height = n; const nx = nc.getContext('2d'), nd = nx.createImageData(n, n), sterk = 2.2;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const L = hoog[j * n + (i + n - 1) % n], Rr = hoog[j * n + (i + 1) % n], U = hoog[((j + n - 1) % n) * n + i], D = hoog[((j + 1) % n) * n + i];
    let ax = (L - Rr) * sterk, ay = (U - D) * sterk, az = 1; const l = Math.hypot(ax, ay, az); ax /= l; ay /= l; az /= l;
    const o = (j * n + i) * 4; nd.data[o] = (ax * 0.5 + 0.5) * 255; nd.data[o + 1] = (ay * 0.5 + 0.5) * 255; nd.data[o + 2] = (az * 0.5 + 0.5) * 255; nd.data[o + 3] = 255;
  }
  nx.putImageData(nd, 0, 0);
  // de gemiddelde kleur (lineair): de grond krijgt zijn tint uit het terrein, het gras alleen zijn structuur (zie grondMateriaal)
  const d = x.getImageData(0, 0, n, n).data, lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  let r = 0, g = 0, b = 0; const st = 7; let tel = 0;
  for (let o = 0; o < d.length; o += 4 * st) { r += lin(d[o]); g += lin(d[o + 1]); b += lin(d[o + 2]); tel++; }
  return { kleur: c, normaal: nc, gem: [r / tel, g / tel, b / tel] };
}
function ruisNaad(x, y, p) {   // ruis die na p eenheden rondloopt (naadloos)
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v), m = (a) => ((a % p) + p) % p;
  const a = h2(m(i), m(j), 77), b = h2(m(i + 1), m(j), 77), c = h2(m(i), m(j + 1), 77), d = h2(m(i + 1), m(j + 1), 77);
  return (a * (1 - su) + b * su) * (1 - sv) + (c * (1 - su) + d * su) * sv;
}

// ---- de lucht: een koepel rond de camera, door de shader uitgerekend (verloop, zon met gloed, wolken) ----
const LUCHT_VERT = `
varying vec3 vRicht;
void main() { vRicht = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const LUCHT_FRAG = `
uniform vec3 uZenit, uHorizon, uZonKleur, uZon; uniform float uWolken, uZonSterk, uEcht; uniform sampler2D uFoto;
varying vec3 vRicht;
float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rs(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), f.x), f.y); }
float fb(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * rs(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
void main() {
  vec3 d = normalize(vRicht); float y = d.y;
  if (uEcht > 0.5) {   // de echte lucht (foto, lineair licht); onder de horizon de nevel van de mist, zodat er nooit een gat in de heuvels zit
    vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(y, -1.0, 1.0)) * 0.31830989 + 0.5);
    vec3 f = texture2D(uFoto, uv).rgb;
    gl_FragColor = vec4(mix(f, uHorizon, smoothstep(0.16, -0.01, y)), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }
  vec3 c = mix(uHorizon, uZenit, pow(clamp(y, 0.0, 1.0), 0.5));
  if (y < 0.0) c = uHorizon;
  float zd = max(dot(d, uZon), 0.0);
  c += uZonKleur * uZonSterk * (pow(zd, 1200.0) * 8.0 + pow(zd, 32.0) * 0.22 + pow(zd, 5.0) * 0.07);
  if (uWolken > 0.0 && y > 0.0) {
    vec2 q = d.xz / (y + 0.1) * 1.4;
    float w = smoothstep(0.5, 0.78, fb(q)), rand = smoothstep(0.0, 0.22, y);
    vec3 wk = mix(vec3(0.92, 0.93, 0.95), uHorizon, 0.25) * (0.78 + 0.32 * zd);
    c = mix(c, wk, w * rand * uWolken);
  }
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// kleuren van de lucht (sRGB, zoals in CSS); de mist krijgt de kleur van de horizon, zo lopen de heuvels er naadloos in over
export const LUCHT = {
  dag:   { zenit: '#4f7fb8', horizon: '#c3ccd0', zon: '#fff2d8', zonSterk: 1 },
  nacht: { zenit: '#121a2e', horizon: '#47506a', zon: '#c9d2ff', zonSterk: 0.25 },
};

// de tint van gewoon gras in het terrein (lineair; zie bouwWereld en bouwRing). Met het vrije gras deelt de shader de terreinkleur hierdoor:
// gewoon gras krijgt dan precies de kleur van de foto, water, moeras en droge plekken wijken daar zoveel van af als in het terrein.
let GRAS_REF = null;
export function maakWereld(THREE, R, scene, zon, opties) {
  GRAS_REF = new THREE.Vector3(...['#5c7239', '#6c7a42'].map((h) => new THREE.Color(h)).reduce((c, k) => c.add(k), new THREE.Color(0, 0, 0)).multiplyScalar(0.5).toArray());
  const W = { foto: {}, hdri: null, laadt: {}, basis: (opties && opties.basis) || '',  stand: 'laag', keuze: keuze(), THREE, gras: null, grasKlaar: null, ring: null, bomen: null, lucht: null, materialen: [], diag: 200, nacht: false, R, zon };
  const o = opties || {};
  // wat het toestel kan
  let software = false;
  try { const gl = R.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), naam = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''; software = /swiftshader|llvmpipe|software/i.test(naam || ''); } catch (e) { /* onbekend */ }
  W.toestel = { telefoon: !!o.telefoon, kernen: navigator.hardwareConcurrency || 4, geheugen: navigator.deviceMemory || 4, software };
  W.vanzelf = kiesStand(W.toestel);
  W.stand = W.keuze === 'auto' ? W.vanzelf : W.keuze;

  // de lucht
  const lm = new THREE.ShaderMaterial({
    vertexShader: LUCHT_VERT, fragmentShader: LUCHT_FRAG, side: THREE.BackSide, depthWrite: false, depthTest: true, depthFunc: THREE.LessEqualDepth, fog: false,
    uniforms: { uZenit: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uZonKleur: { value: new THREE.Color() }, uZon: { value: new THREE.Vector3(0, 1, 0) }, uWolken: { value: 0 }, uZonSterk: { value: 1 }, uEcht: { value: 0 }, uFoto: { value: null } },
  });
  W.lucht = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 16), lm); W.lucht.name = 'lucht'; W.lucht.renderOrder = 1000; W.lucht.frustumCulled = false; scene.add(W.lucht);
  // de lucht als LAATSTE (van wat niet doorzichtig is) en met dieptetest: alleen waar geen grond of heuvel staat; de koepel staat op diepte 1
  W.zonRicht = new THREE.Vector3().copy(zon.position).normalize(); W.zonStd = W.zonRicht.clone();
  scene.add(zon.target);

  function zetLucht() {
    const L = W.nacht ? LUCHT.nacht : LUCHT.dag, u = lm.uniforms;
    u.uZenit.value.set(L.zenit); u.uHorizon.value.set(L.horizon); u.uZonKleur.value.set(L.zon); u.uZonSterk.value = L.zonSterk;
    u.uZon.value.copy(W.zonRicht); u.uWolken.value = INSTEL[W.stand].wolken * (W.nacht ? 0.4 : 1);
    if (!scene.fog) scene.fog = new THREE.Fog(L.horizon, 100, 400);
    const echt = W.hdri && INSTEL[W.stand].hdri && !W.nacht;
    u.uEcht.value = echt ? 1 : 0; u.uFoto.value = echt ? W.hdri.tex : null;
    if (echt) {   // de echte lucht: in de koepel, de zon waar hij op de foto staat, de mist in de kleur van de horizon op de foto
      u.uHorizon.value.copy(W.hdri.horizon); scene.fog.color.copy(W.hdri.horizon); if (scene.background && scene.background.isColor) scene.background.copy(W.hdri.horizon); else scene.background = W.hdri.horizon.clone(); W.zonRicht.copy(W.hdri.zon); if (W.zonRicht.y < 0.25) { W.zonRicht.y = 0.25; W.zonRicht.normalize(); }
    } else {
      W.zonRicht.copy(W.zonStd);
      scene.fog.color.set(L.horizon); if (scene.background && scene.background.isColor) scene.background.set(L.horizon); else scene.background = new THREE.Color(L.horizon);
    }
    u.uZon.value.copy(W.zonRicht);
  }

  // het gras: een keer tekenen per grootte
  const grasVan = {};
  function gras(n) {
    if (grasVan[n]) return grasVan[n];
    const t = tekenGras(n), maak = (cv, kleur) => { const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); tx.colorSpace = kleur ? THREE.SRGBColorSpace : THREE.NoColorSpace; tx.generateMipmaps = true; return tx; };
    grasVan[n] = { kleur: maak(t.kleur, true), normaal: maak(t.normaal, false), gem: new THREE.Vector3(...t.gem) };
    return grasVan[n];
  }

  // Het materiaal voor de grond: de tint komt uit het terrein (de vertexkleuren: water, moeras, heuvels), het gras geeft de structuur.
  // Het gras wordt twee keer gelezen, op twee schalen door elkaar, zodat je geen herhaald patroon ziet.
  W.grondMateriaal = function (opts) {
    const I = INSTEL[W.stand];
    // Laag: alleen de kleuren van het terrein, geen textuur (zoals voor 678/510). Een textuur lezen per beeldpunt kostte in een trage
    // renderer de helft van het beeld (gemeten: 94 tegen 49 ms op 1366x768 zonder GPU), en Laag is juist voor die toestellen.
    if (!I.pbr) { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.userData.uGem = { value: new THREE.Color(1, 1, 1) }; W.materialen.push(m); return m; }
    const gr = gras(I.gras), uGem = { value: gr.gem.clone() };
    const m = I.pbr
      ? new THREE.MeshStandardMaterial({ vertexColors: true, map: gr.kleur, normalMap: gr.normaal, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.96, metalness: 0, envMapIntensity: W.hdri && W.stand === 'hoog' ? 0.18 : 0.35 })
      : new THREE.MeshLambertMaterial({ vertexColors: true, map: gr.kleur });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uGem = uGem;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uGem;')
        .replace('#include <map_fragment>', `#ifdef USE_MAP
  vec3 tA = texture2D(map, vMapUv).rgb, tB = texture2D(map, vMapUv * 0.27 + vec2(0.31, 0.17)).rgb;
  diffuseColor.rgb *= clamp(mix(tA, tB, 0.45) / uGem, 0.0, 2.2);
#endif`);
    };
    m.customProgramCacheKey = () => 'linieslag-grond-' + W.stand + (opts && opts.ring ? '-ring' : '');
    m.userData.uGem = uGem;
    W.materialen.push(m); fotoOp(m);
    return m;
  };
  // Het vrije gras (als het er is en al binnen is) op een grondmateriaal zetten; anders blijft het zelfgetekende gras staan
  function fotoOp(m) {
    const I = INSTEL[W.stand], f = I.foto && W.foto[I.foto]; if (!f) return;
    m.map = f.kleur; m.userData.uGem.value.copy(f.gem).lerp(GRAS_REF, 0.2);   // vooral de structuur van de foto (die is droog, eind van de zomer); de kleur grotendeels uit het terrein (groener)
    if (I.pbr) { m.normalMap = f.normaal; if (W.stand === 'hoog') { m.roughnessMap = f.ruw; m.roughness = 1; } }
    m.needsUpdate = true;
  }
  // de vrije bestanden ophalen die deze stand gebruikt (een keer; Laag haalt niets op). Lukt het niet, dan blijft het zelfgetekende staan.
  W.laad = function () {
    const I = INSTEL[W.stand]; if (!BESTANDEN || !W.basis) return Promise.resolve(false);
    const klaar = [];
    if (I.foto && !W.foto[I.foto] && !W.laadt['g' + I.foto]) {
      const n = I.foto, b = BESTANDEN.gras[n], ld = new THREE.TextureLoader(), lees = (f, kleur) => ld.loadAsync(W.basis + f).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; const rep = 6 / BESTANDEN.tegel; t.repeat.set(rep, rep); t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); t.colorSpace = kleur ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; });
      W.laadt['g' + n] = Promise.all([lees(b.kleur, true), lees(b.normaal, false), lees(b.ruw, false)]).then(([kleur, normaal, ruw]) => {
        W.foto[n] = { kleur, normaal, ruw, gem: gemKleur(kleur.image) };
        for (const m of W.materialen) fotoOp(m);
        return true;
      }).catch(() => false);
      klaar.push(W.laadt['g' + n]);
    }
    if (I.hdri && !W.hdri && !W.laadt.lucht) {
      W.laadt.lucht = fetch(W.basis + BESTANDEN.lucht).then((r) => { if (!r.ok) throw new Error('lucht ' + r.status); return r.arrayBuffer(); }).then((buf) => {
        const L = leesHdr(buf), F = luchtFeiten(L), half = new Uint16Array(L.w * L.h * 4);
        for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {   // de onderste rij eerst (zo leest three.js een lucht), en een vierde kanaal
          const s = ((L.h - 1 - y) * L.w + x) * 3, d = (y * L.w + x) * 4;
          half[d] = THREE.DataUtils.toHalfFloat(L.data[s]); half[d + 1] = THREE.DataUtils.toHalfFloat(L.data[s + 1]); half[d + 2] = THREE.DataUtils.toHalfFloat(L.data[s + 2]); half[d + 3] = 15360;
        }
        const t = new THREE.DataTexture(half, L.w, L.h, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true;
        W.hdri = { tex: t, zon: new THREE.Vector3(...F.zon).normalize(), horizon: new THREE.Color().setRGB(...F.horizon) };
        if (INSTEL[W.stand].hdri && !W.nacht) { zetLucht(); zetOmgeving(); for (const m of W.materialen) if (m.isMeshStandardMaterial) m.envMapIntensity = 0.18; }
        return true;
      }).catch(() => false);
      klaar.push(W.laadt.lucht);
    }
    return Promise.all(klaar).then((a) => a.every(Boolean));
  };
  function gemKleur(img) {   // de gemiddelde kleur (lineair) van een plaatje
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 32, 32);
    const d = x.getImageData(0, 0, 32, 32).data, lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    let r = 0, g = 0, b = 0; for (let o = 0; o < d.length; o += 4) { r += lin(d[o]); g += lin(d[o + 1]); b += lin(d[o + 2]); } const n = d.length / 4;
    return new THREE.Vector3(r / n, g / n, b / n);
  }

  // de heuvels rond het veld: een raster met een gat waar het veld ligt, de rand precies op de rand van het veld
  W.bouwRing = function (wereld, g, rand, kader, water) {
    if (W.ring) { W.ring.parent && W.ring.parent.remove(W.ring); W.ring.geometry.dispose(); W.ring = null; }
    if (W.bomen) { W.bomen.parent && W.bomen.parent.remove(W.bomen); W.bomen.geometry.dispose(); W.bomen = null; }
    const I = INSTEL[W.stand], zaad = zaadVan(g.id), { x0, x1, z0, z1 } = kader;
    // waar een rivier door de heuvels loopt, blijft het vlak (anders loopt het water tegen een heuvel op)
    const bijWater = (x, z, c) => (water || []).some((f) => { for (let i = 0; i + 1 < f.punten.length; i++) { const [ax, az] = f.punten[i], [bx, bz] = f.punten[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < f.breed / 2 + c * 1.3) return true; } return false; });
    const pad = Math.max(1100, Math.max(x1 - x0, z1 - z0) * 2.6), c = pad / I.ring;
    W.diag = Math.hypot(x1 - x0, z1 - z0);
    const lijn = (a, b) => { const r = []; for (let v = a - pad; v < a - 1e-6; v += c) r.push(v); const n = Math.max(2, Math.ceil((b - a) / c)); for (let k = 0; k <= n; k++) r.push(a + (b - a) * k / n); for (let v = b + c; v <= b + pad + 1e-6; v += c) r.push(v); return r; };
    const xs = lijn(x0, x1), zs = lijn(z0, z1), nx = xs.length, pos = [], col = [], uv = [], idx = [];
    const kl = [new THREE.Color('#5c7239'), new THREE.Color('#6c7a42'), new THREE.Color('#84844f'), new THREE.Color('#526634'), new THREE.Color('#8f8c5a')];
    const tmp = new THREE.Color();
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < nx; i++) {
      const x = xs[i], z = zs[j], cx = Math.min(x1, Math.max(x0, x)), cz = Math.min(z1, Math.max(z0, z)), d = Math.hypot(x - cx, z - cz);
      const r = rand(cx, cz), nat = d > 1e-6 && bijWater(x, z, c), h = d < 1e-6 || nat ? r - 0.04 : heuvelHoogte(x, z, d, r, zaad);
      pos.push(x, h, -z); uv.push(x / 6, z / 6);
      // akkers en weiden: een lappendeken van vakken die elk een eigen tint hebben (verder weg iets blauwer en lichter: lucht ertussen)
      const vak = h2(Math.floor(x / 46), Math.floor(z / 38), zaad), k = kl[Math.floor(vak * kl.length)];
      tmp.copy(k).lerp(kl[0], Math.min(1, 1 - Math.min(1, d / 40)) * 0.7);
      tmp.multiplyScalar(0.92 + fbm(x / 9, z / 9, zaad + 3, 2) * 0.16);
      if (nat) tmp.lerp(kl[3], 0.6);   // oever: vlak en wat donkerder groen
      col.push(tmp.r, tmp.g, tmp.b);
    }
    for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < nx; i++) {
      if (xs[i] >= x0 - 1e-6 && xs[i + 1] <= x1 + 1e-6 && zs[j] >= z0 - 1e-6 && zs[j + 1] <= z1 + 1e-6) continue;   // het veld zelf: daar ligt het eigen terrein
      const a = j * nx + i, b = a + 1, cc = a + nx, dd = cc + 1; idx.push(a, b, cc, b, dd, cc);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    W.ring = new THREE.Mesh(geo, W.grondMateriaal({ ring: true })); W.ring.name = 'heuvels'; W.ring.receiveShadow = I.schaduw > 0; wereld.add(W.ring);
    // bomen en bosjes op de heuvels (alleen Midden en Hoog): groepjes, niet overal, en niet vlak bij het veld (daar is het slagveld)
    if (I.bomen) {
      const geoB = new THREE.ConeGeometry(1.4, 4.2, 7); geoB.translate(0, 2.1, 0);
      const stam = new THREE.CylinderGeometry(0.18, 0.24, 1.2, 5); stam.translate(0, -0.4, 0);
      const mB = new THREE.MeshLambertMaterial({ color: '#3d5030' }), im = new THREE.InstancedMesh(geoB, mB, I.bomen), O = new THREE.Object3D(); let n = 0;
      for (let t = 0; t < I.bomen * 6 && n < I.bomen; t++) {
        const a = h2(t, 31, zaad) * Math.PI * 2, d = 25 + Math.pow(h2(t, 32, zaad), 0.7) * pad * 0.55;
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, rx = (x1 - x0) / 2 + d, rz = (z1 - z0) / 2 + d, x = mx + Math.cos(a) * rx, z = mz + Math.sin(a) * rz;
        if (fbm(x / 60, z / 60, zaad + 9, 3) < 0.52) continue;   // alleen waar het bos is: groepjes
        const cx = Math.min(x1, Math.max(x0, x)), cz = Math.min(z1, Math.max(z0, z)), dd = Math.hypot(x - cx, z - cz); if (dd < 18) continue;
        const sc = 0.8 + h2(t, 33, zaad) * 0.7; O.position.set(x, heuvelHoogte(x, z, dd, rand(cx, cz), zaad) - 0.3, -z); O.rotation.y = h2(t, 34, zaad) * 6; O.scale.setScalar(sc); O.updateMatrix(); im.setMatrixAt(n++, O.matrix);
      }
      im.count = n; im.name = 'heuvelbomen'; im.castShadow = I.schaduw > 0; wereld.add(im); W.bomen = im;
    }
    return W.ring;
  };

  // de omgeving voor het PBR-licht (de lucht zelf, een keer ingebakken)
  let pmrem = null, omgeving = null;
  function zetOmgeving() {
    if (omgeving) { omgeving.dispose(); omgeving = null; }
    scene.environment = null;
    if (!INSTEL[W.stand].pbr) return;
    try {
      pmrem = pmrem || new THREE.PMREMGenerator(R);
      if (W.hdri && INSTEL[W.stand].hdri && !W.nacht) { omgeving = pmrem.fromEquirectangular(W.hdri.tex); scene.environment = omgeving.texture; return; }
      const s = new THREE.Scene(), kop = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), lm); s.add(kop);
      omgeving = pmrem.fromScene(s, 0.04, 0.1, 100); scene.environment = omgeving.texture; kop.geometry.dispose();
    } catch (e) { scene.environment = null; }
  }

  // Een stand toepassen. Verandert er iets aan schaduwen of het soort materiaal, dan moet alles opnieuw: dat doet de pagina (opnieuw
  // bouwen), dit zet alleen de tekenaar en de lucht goed.
  W.zet = function (stand, nacht) {
    W.stand = stand; W.nacht = !!nacht; W.materialen = [];
    const I = INSTEL[stand];
    R.toneMapping = I.toon ? THREE.NeutralToneMapping : THREE.NoToneMapping; R.toneMappingExposure = W.nacht ? 0.9 : 1.0;   // Neutral: de kleuren van de uniformen blijven zoals ze bedoeld zijn, alleen het felle licht wordt zachter
    R.shadowMap.enabled = I.schaduw > 0; R.shadowMap.type = stand === 'hoog' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    zon.castShadow = I.schaduw > 0;
    if (I.schaduw > 0) {
      zon.shadow.mapSize.set(I.schaduw, I.schaduw); if (zon.shadow.map) { zon.shadow.map.dispose(); zon.shadow.map = null; }
      zon.shadow.bias = -0.0004; zon.shadow.normalBias = 0.03;
      const sc = zon.shadow.camera; sc.left = -I.straal; sc.right = I.straal; sc.top = I.straal; sc.bottom = -I.straal; sc.near = 1; sc.far = 420; sc.updateProjectionMatrix();
    }
    zetLucht(); zetOmgeving(); W.laad();
    scene.traverse((ob) => { const ms = ob.material ? (Array.isArray(ob.material) ? ob.material : [ob.material]) : []; for (const m of ms) m.needsUpdate = true; });
  };

  // Elk beeld: de koepel om de camera, de schaduw achter het midden van het beeld aan (op hele pixels van de schaduwkaart, anders
  // trillen de randen), en de mist naar de afstand.
  const v = new THREE.Vector3();
  W.voorBeeld = function (cam, doel, afst, ogen) {
    W.lucht.position.copy(cam.position);
    const I = INSTEL[W.stand];
    if (scene.fog) { const near = Math.max(90, afst * 1.6), far = near + Math.max(520, W.diag * 1.7); scene.fog.near = near; scene.fog.far = far; }
    if (I.schaduw > 0) {
      const tex = (I.straal * 2) / I.schaduw;
      v.set(Math.round(doel.x / tex) * tex, doel.y, Math.round(doel.z / tex) * tex);
      zon.target.position.copy(v); zon.position.copy(v).addScaledVector(W.zonRicht, 200); zon.target.updateMatrixWorld();
      // schaduwen alleen dichtbij: van ver weg zie je ze niet, en dan kost de schaduwkaart alleen tijd
      const dicht = ogen || afst < I.straal * 2.4;
      R.shadowMap.autoUpdate = dicht;
      if ('intensity' in zon.shadow) zon.shadow.intensity = dicht ? 0.85 : 0;
      W.schaduwNu = dicht;
    } else W.schaduwNu = false;
  };

  W.zet(W.stand, false);
  return W;
}
