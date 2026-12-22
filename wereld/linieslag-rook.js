// 678/522 (Linieslag stap 5): kruitrook, geweerflitsen en stof.
//
// EEN laag deeltjes op de GPU in plaats van losse sprites: elk wolkje of flitsje is een instantie van hetzelfde vierkantje, met zijn
// begin, duur, grootte, kleur en drijfrichting in attributen. De shader rekent waar het wolkje NU is (wind, opstijgen, uitdijen,
// vervagen); de pagina schrijft alleen een nieuw wolkje in de ring. Zo kosten tweeduizend wolkjes twee tekenopdrachten (rook en stof
// samen, de flitsen apart omdat die licht OPTELLEN), waar de oude sprites er een per wolkje kostten (tot 260).
//
// Wat het historisch zegt, en wat niet: zwart kruit gaf dikke, witgrijze rook die bij weinig wind lang boven het veld bleef hangen; na
// een paar salvo's zag een linie de vijand soms nauwelijks meer. Dat is hier alleen BEELD: de spelkern weet niets van rook, dus de
// uitkomst van een gevecht verandert er niet door. Hoe lang de rook blijft hangen is een keuze voor het oog (seconden kijktijd per stand),
// geen meting.
//
// Dit bestand rekent en tekent alleen: geen toeval (alles uit een vaste hash), geen klok (de pagina geeft de tijd), geen netwerk.

// per stand: hoeveel wolkjes er tegelijk kunnen zijn (max), hoe lang de rook van een salvo blijft hangen (rook, seconden kijktijd), hoe
// ver een wolkje uitdijt (groei), en hoeveel wolkjes een salvo en een kanon geven. GEMETEN (678/522): wat een wolk kost is zijn OPPERVLAK
// op het scherm, en dat telt op (doorzichtig over doorzichtig). Laag krijgt daarom hetzelfde budget als de oude sprites (260, kort en
// klein): in software-tekenen op 1366x768 kost de rook dan niets extra; met 440 grote wolken was het 133 tegen 83 ms per beeld.
export const ROOK_INSTEL = {
  laag:   { max: 260,  rook: 4,  groei: 2.2, perSalvo: 3,  kanon: 2, zacht: false },
  midden: { max: 900,  rook: 10, groei: 2.8, perSalvo: 8,  kanon: 3, zacht: true },
  hoog:   { max: 1800, rook: 16, groei: 3.0, perSalvo: 12, kanon: 4, zacht: true },
};
export const FLITS_MAX = 480;
export const SOORT = { ROOK: 0, STOF: 1, BRAND: 2 };

// de wind van een gevecht: vast per gevecht (uit het zaad), nooit uit de klok. Richting in het vlak, snelheid in eenheden per seconde.
export function windVan(zaad) {
  const a = h(zaad, 7) * Math.PI * 2, v = 0.25 + h(zaad, 11) * 0.75;
  return { x: Math.cos(a) * v, z: Math.sin(a) * v, v };
}

// het geluid van iets op afstand d (eenheden van het veld): hoe hard, hoe dof, en hoe veel later dan je het ziet.
// vol: 1 dichtbij, valt af met de afstand; dempen: de bovengrens van wat je nog hoort (Hz: veraf hoor je alleen de dreun);
// later: de geluidssnelheid (343 m/s) in kijktijd, dus gedeeld door hoe snel het gevecht loopt, en nooit meer dan 1,2 s.
export const GELUID_MS = 343;
export function geluidVoor(d, meterPerEenheid, tijdNaarKijk) {
  const dd = Math.max(0, +d || 0), m = dd * (meterPerEenheid || 10);
  const vol = 1 / (1 + Math.pow(dd / 28, 1.35));
  const dempen = Math.round(Math.max(500, Math.min(9000, 9000 / (1 + dd / 35))));
  const later = Math.min(1.2, (m / GELUID_MS) / Math.max(1, tijdNaarKijk || 1));
  return { vol, dempen, later };
}

function h(a, b) { let x = (a * 374761393 + b * 668265263) | 0; x = (x ^ (x >>> 13)) * 1274126177; return ((x ^ (x >>> 16)) >>> 0) / 4294967295; }

const VERT = /* glsl */`
attribute vec4 aBegin;   // x, y, z, starttijd
attribute vec4 aLeven;   // duur, grootte aan het begin, grootte aan het eind, soort (0 rook, 1 stof, 2 brand)
attribute vec4 aKleur;   // r, g, b, dekking
attribute vec4 aDrift;   // eigen beweging x, y, z (eenheden per seconde), zaad
uniform float uTijd;
uniform vec3 uWind;
uniform float uFlits;
uniform float uDun;
varying vec2 vUv;
varying vec4 vKleur;
varying float vZaad;
varying float vF;
#include <fog_pars_vertex>
void main() {
  float age = uTijd - aBegin.w, duur = aLeven.x, f = age / duur;
  vUv = uv; vKleur = aKleur; vZaad = aDrift.w; vF = f;
  if (age < 0.0 || f >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }   // nog niet of niet meer: niets tekenen
  float soort = aLeven.w;
  // de wind neemt rook en brand mee, stof minder (dat valt weer neer); opstijgen gaat eerst snel en dan steeds trager
  float wind = soort > 0.5 && soort < 1.5 ? 0.35 : 1.0;
  float stijg = soort > 1.5 ? 1.6 : (soort > 0.5 ? 0.25 : 0.45);
  vec3 p = uFlits > 0.5 ? aBegin.xyz : aBegin.xyz + uWind * age * wind + aDrift.xyz * age * (1.0 - 0.5 * f) + vec3(0.0, stijg * sqrt(age + 0.04) - stijg * 0.2, 0.0);
  float g = mix(aLeven.y, aLeven.z, 1.0 - (1.0 - f) * (1.0 - f));
  if (uFlits > 0.5) g = aLeven.y * (0.7 + 0.6 * sin(min(f, 1.0) * 3.14159));
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  float hoek = aDrift.w * 6.2832 + age * 0.08;
  vec2 c = (uv - 0.5) * g;
  mvPosition.xy += vec2(c.x * cos(hoek) - c.y * sin(hoek), c.x * sin(hoek) + c.y * cos(hoek));
  // vlak voor de camera: wegvagen in plaats van het hele scherm te vullen (dat kost op een telefoon de meeste tijd)
  vKleur.a *= uFlits > 0.5 ? 1.0 : smoothstep(0.35 * g, 1.6 * g, -mvPosition.z) * uDun;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */`
uniform float uFlits;
uniform float uLicht;
uniform float uZacht;
uniform vec3 uZon;
varying vec2 vUv;
varying vec4 vKleur;
varying float vZaad;
varying float vF;
#include <fog_pars_fragment>
float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruis(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec2 q = vUv * 2.0 - 1.0; float r2 = dot(q, q);
  if (r2 > 1.0) discard;
  if (uFlits > 0.5) {   // een flits: een witgele kern met een oranje gloed eromheen, die in een paar honderdsten weer weg is
    float kern = exp(-r2 * 10.0), gloed = exp(-r2 * 5.0) * 0.3, uit = (1.0 - vF) * (1.0 - smoothstep(0.55, 1.0, r2));
    gl_FragColor = vec4(vKleur.rgb * (kern * 1.4 + gloed) * uit, 1.0);
    return;
  }
  // een bolle wolk: rand zacht, binnenin wat ruis (alleen Midden en Hoog), aan de kant van de zon wat lichter
  float rand = 1.0 - smoothstep(0.25, 1.0, r2);
  float n = uZacht > 0.5 ? ruis(q * 2.3 + vZaad * 17.0) * 0.55 + ruis(q * 5.1 - vZaad * 9.0) * 0.45 : 0.6;
  float dichte = rand * (0.55 + 0.7 * n);
  vec3 nrm = normalize(vec3(q, sqrt(max(0.0, 1.0 - r2))));
  float zon = 0.78 + 0.32 * max(0.0, dot(nrm, uZon));
  float fade = smoothstep(0.0, 0.05, vF) * pow(1.0 - vF, 1.4);
  gl_FragColor = vec4(vKleur.rgb * zon * uLicht, vKleur.a * dichte * fade);
  if (gl_FragColor.a < 0.004) discard;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

// maakRook(THREE, scene) geeft { voeg, flits, teken, zetStand, wis, telling }
export function maakRook(THREE, scene) {
  const lagen = {};
  function maakLaag(n, flits) {
    const geo = new THREE.InstancedBufferGeometry(), vlak = new THREE.PlaneGeometry(1, 1);
    geo.index = vlak.index; geo.setAttribute('position', vlak.getAttribute('position')); geo.setAttribute('uv', vlak.getAttribute('uv'));
    const attr = {};
    for (const naam of ['aBegin', 'aLeven', 'aKleur', 'aDrift']) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(naam, a); attr[naam] = a;
    }
    for (let i = 0; i < n; i++) attr.aBegin.array[i * 4 + 3] = -1e9;   // nog leeg: lang geleden afgelopen
    attr.aLeven.array.fill(1);
    geo.instanceCount = 0;
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true,
      blending: flits ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: !flits,
      uniforms: Object.assign({ uDun: { value: 1 }, uTijd: { value: 0 }, uWind: { value: new THREE.Vector3() }, uFlits: { value: flits ? 1 : 0 }, uLicht: { value: 1 },
        uZacht: { value: 1 }, uZon: { value: new THREE.Vector3(0.3, 0.6, 0.4).normalize() } }, THREE.UniformsLib.fog),
    });
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = flits ? 8 : 7; mesh.name = flits ? 'flitsen' : 'rook';
    scene.add(mesh);
    return { mesh, geo, attr, n, kop: 0, gebruikt: 0, lo: Infinity, hi: -1, gezet: 0 };
  }
  const R = { stand: 'laag', tijd: 0, wind: { x: 0, z: 0, v: 0 } };
  function bouw(stand) {
    for (const k of Object.keys(lagen)) { scene.remove(lagen[k].mesh); lagen[k].geo.dispose(); lagen[k].mesh.material.dispose(); delete lagen[k]; }
    R.stand = ROOK_INSTEL[stand] ? stand : 'laag';
    lagen.rook = maakLaag(ROOK_INSTEL[R.stand].max, false);
    lagen.flits = maakLaag(FLITS_MAX, true);
    lagen.rook.mesh.material.uniforms.uZacht.value = ROOK_INSTEL[R.stand].zacht ? 1 : 0;
  }
  function schrijf(L, x, y, z, t0, duur, g0, g1, soort, kl, a, dx, dy, dz, zaad) {
    const i = L.kop; L.kop = (L.kop + 1) % L.n; L.gebruikt = Math.min(L.n, L.gebruikt + 1); L.gezet++;
    const b = L.attr.aBegin.array, l = L.attr.aLeven.array, k = L.attr.aKleur.array, d = L.attr.aDrift.array, j = i * 4;
    b[j] = x; b[j + 1] = y; b[j + 2] = z; b[j + 3] = t0;
    l[j] = duur; l[j + 1] = g0; l[j + 2] = g1; l[j + 3] = soort;
    k[j] = kl[0]; k[j + 1] = kl[1]; k[j + 2] = kl[2]; k[j + 3] = a;
    d[j] = dx; d[j + 1] = dy; d[j + 2] = dz; d[j + 3] = zaad;
    if (i < L.lo) L.lo = i; if (i > L.hi) L.hi = i;
  }
  // een wolkje rook of stof. p: { x, y, z } in de wereld van three.js; o: { t (begin, standaard nu), duur, van, tot, soort, kleur [r,g,b], dek, dx, dy, dz, zaad }
  function voeg(p, o) {
    const L = lagen.rook; if (!L) return;
    const s = o.soort || 0, duur = o.duur != null ? o.duur : ROOK_INSTEL[R.stand].rook;
    schrijf(L, p.x, p.y, p.z, o.t != null ? o.t : R.tijd, Math.max(0.05, duur), o.van || 1, o.tot || (o.van || 1) * 3, s, o.kleur || [0.93, 0.92, 0.88],
      o.dek != null ? o.dek : 0.6, o.dx || 0, o.dy || 0, o.dz || 0, o.zaad != null ? o.zaad : h(L.gezet, 3));
  }
  // een flits van een loop: kort, fel, opgeteld bij wat erachter staat
  function flits(p, o) {
    const L = lagen.flits; if (!L) return;
    schrijf(L, p.x, p.y, p.z, o && o.t != null ? o.t : R.tijd, (o && o.duur) || 0.09, (o && o.grootte) || 0.8, (o && o.grootte) || 0.8, 3,
      (o && o.kleur) || [1.0, 0.78, 0.4], 1, 0, 0, 0, h(L.gezet, 5));
  }
  function klaar(L) {
    L.geo.instanceCount = L.gebruikt;
    if (L.hi < 0) return;
    for (const a of Object.values(L.attr)) { a.clearUpdateRanges(); a.addUpdateRange(L.lo * 4, (L.hi - L.lo + 1) * 4); a.needsUpdate = true; }
    L.lo = Infinity; L.hi = -1;
  }
  // elk beeld: de tijd, de wind en het licht (nacht donkerder; de kant van de zon in kijkruimte). dun: 0..1, hoe dik de rook getekend
  // wordt; van boven dunner, zodat je je eigen eenheden blijft zien (de pagina kiest; de rook zelf verandert niet)
  function teken(tijd, cam, zonRicht, licht, dun) {
    R.tijd = tijd;
    for (const L of Object.values(lagen)) {
      const u = L.mesh.material.uniforms; u.uTijd.value = tijd; u.uWind.value.set(R.wind.x, 0, -R.wind.z); u.uLicht.value = licht != null ? licht : 1; u.uDun.value = dun != null ? dun : 1;
      if (zonRicht && cam) u.uZon.value.copy(zonRicht).transformDirection(cam.matrixWorldInverse);
      klaar(L);
    }
  }
  function zetWind(w) { R.wind = w || { x: 0, z: 0, v: 0 }; }
  function wis() { bouw(R.stand); }
  // hoeveel er NU te zien is (voor de test en de meting): levend = nog niet afgelopen
  function telling() {
    const uit = { stand: R.stand, max: lagen.rook ? lagen.rook.n : 0, tekenopdrachten: Object.keys(lagen).length };
    for (const [k, L] of Object.entries(lagen)) {
      let levend = 0; const b = L.attr.aBegin.array, l = L.attr.aLeven.array;
      for (let i = 0; i < L.gebruikt; i++) { const age = R.tijd - b[i * 4 + 3]; if (age >= 0 && age < l[i * 4]) levend++; }
      uit[k] = levend; uit[k + 'Gezet'] = L.gezet;
    }
    return uit;
  }
  // waar een wolkje NU is volgens dezelfde regel als de shader (alleen voor de test: wind en eigen drift, zonder opstijgen)
  function plekNu(i) {
    const L = lagen.rook, b = L.attr.aBegin.array, l = L.attr.aLeven.array, d = L.attr.aDrift.array, j = i * 4, age = R.tijd - b[j + 3], f = age / l[j];
    const wind = l[j + 3] > 0.5 && l[j + 3] < 1.5 ? 0.35 : 1;
    return { x: b[j] + R.wind.x * age * wind + d[j] * age * (1 - 0.5 * f), z: b[j + 2] - R.wind.z * age * wind + d[j + 2] * age * (1 - 0.5 * f), age };
  }
  bouw('laag');
  return { voeg, flits, teken, zetStand: (s) => { if (s !== R.stand) bouw(s); }, zetWind, wis, telling, plekNu, stand: () => R.stand, wind: () => R.wind, lagen };
}
