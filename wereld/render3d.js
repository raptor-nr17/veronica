// 678/276: VROUWEZAND IN 3D, stap 5 van docs/vrouwezand-3d-todo.md. De grond en het water zijn echt 3D (three.js r187, lokaal in
// vendor/, MIT): een schuine camera met perspectief, het landschap in stukken van 8x8 tegels met de bestaande 2D-tekening als
// textuur, water dat glinstert in een kleine shader, en de mist over wat je nog niet zag als een laag op de grond. Alles wat
// rechtop staat (bomen, huizen, boten, poppetjes) tekent de pagina zelf als BORDJE op het tweede doek erboven, met dezelfde
// tekencode als in 2D; deze tekenaar levert daarvoor de omrekeningen (naarScherm, naarWereld, rij, grond, bereik).
// Geen klok en geen toeval in de kern: dit bestand is alleen voor het oog. Geen extern adres: three.js komt van dezelfde plek.
(function () {
  'use strict';
  var PITCH = 62 * Math.PI / 180, FOV = 45;   // 678/278: schuiner (was 52), zodat je de gevels beter ziet   // de camera kijkt schuin naar het noorden; boven op het scherm is noord, zoals in 2D

  // 678/296 (punt 11, stap 9): HET WEER IN 3D, als een rekensom zonder three.js (los te toetsen). De lucht kleurt mee met het gouden
  // uur, wordt grijs in regen en storm en donker 's nachts; de mist komt dichterbij als het regent of stormt; het licht wordt zwakker.
  // In: nacht en storm (0..1), regen (ja/nee), gouden (0..1), d (de afstand van de camera). Uit: lucht [r, g, b] (0..1), mist [dichtbij,
  // ver] en licht (0..1). Geen klok en geen toeval: wat het weer IS, zegt het spel; dit zegt alleen hoe het eruitziet.
  // 678/305: een heldere blauwe lucht (was grijsblauw)
  var LUCHT = [0x8f / 255, 0xd3 / 255, 0xff / 255], GOUD = [0xf3 / 255, 0xc6 / 255, 0x9a / 255], GRIJS = [0x5c / 255, 0x68 / 255, 0x78 / 255], NACHT = [0x0c / 255, 0x14 / 255, 0x24 / 255];
  function meng(a, b, f) { f = Math.max(0, Math.min(1, f)); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
  function weerStand(nacht, storm, regen, gouden, d) {
    nacht = Math.max(0, Math.min(1, nacht || 0)); storm = Math.max(0, Math.min(1, storm || 0)); gouden = Math.max(0, Math.min(1, gouden || 0));
    var nat = Math.min(1, storm + (regen ? 0.35 : 0)), dik = Math.min(0.6, storm * 0.45 + (regen ? 0.2 : 0));
    var lucht = meng(meng(meng(LUCHT, GOUD, gouden * 0.5 * (1 - nat)), GRIJS, nat), NACHT, nacht * 1.1);
    // 678/305: minder waas op een mooie dag (was 0,95 en 2,1)
    return { lucht: lucht, mist: [d * 1.25 * (1 - dik * 0.6), d * 2.6 * (1 - dik)], licht: Math.max(0, 1 - Math.min(0.85, nacht * 0.9) - storm * 0.3 - (regen ? 0.08 : 0)) };
  }

  function maak(o) {
    // o: { doek, B, H, CH, grondKleur(x,y)->[r,g,b], isWater(x,y), maakChunk(cx,cy)->canvas, diepst:[r,g,b], pr }
    return Promise.all([import('./vendor/three.min.js'), import('./modellen3d.js')]).then(function (mods) {
      var THREE = mods[0], maakModellen = mods[1].maakModellen;
      var r;
      try { r = new THREE.WebGLRenderer({ canvas: o.doek, antialias: true, powerPreference: 'high-performance' }); }
      catch (e) { throw new Error('geen WebGL2'); }
      var gl = r.getContext(), info = { aan: true, kwijt: false, chip: null, chunks: 0, beelden: 0 };
      try { var ext = gl.getExtension('WEBGL_debug_renderer_info'); info.chip = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).slice(0, 80); } catch (e) { /* niet te lezen */ }
      o.doek.addEventListener('webglcontextlost', function (e) { e.preventDefault(); info.kwijt = true; });
      var B = o.B, H = o.H, CH = o.CH, VW = 1, VH = 1;
      var stand = { naam: null, scherpte: 1.5, schaduw: 2048, zicht: 1 }, prNu = 1;   // 678/298: tot de pagina een stand zet (standen3d.js)
      var scene = new THREE.Scene(), lucht = new THREE.Color(0x8fd3ff), nachtLucht = new THREE.Color(0x0c1424), luchtNu = new THREE.Color();
      scene.background = luchtNu; scene.fog = new THREE.Fog(0x8fd3ff, 30, 80);
      var camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 600);
      // 678/279: zonlicht met schaduw voor de modellen. De grond zelf is een getekende textuur (zonder licht); de schaduw valt op een
      // doorzichtig vlak erboven dat met de camera meeloopt.
      r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
      var hemi = new THREE.HemisphereLight(0xeaf6ff, 0x9a8a5a, 1.75), zon = new THREE.DirectionalLight(0xffe9c4, 2.4);   // 678/305: warmer en zonniger
      zon.castShadow = true; zon.shadow.mapSize.set(2048, 2048); zon.shadow.bias = -0.0008; zon.shadow.normalBias = 0.02;
      var sc = zon.shadow.camera; sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 80;
      scene.add(hemi, zon, zon.target);
      var schaduwVlak = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.32 }));
      schaduwVlak.rotation.x = -Math.PI / 2; schaduwVlak.receiveShadow = true; schaduwVlak.renderOrder = 3; scene.add(schaduwVlak);
      var modellen = maakModellen(THREE, scene);
      var aniso = Math.min(4, r.capabilities.getMaxAnisotropy ? r.capabilities.getMaxAnisotropy() : 1);
      function lin(c) { var k = new THREE.Color(); k.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace); return k; }

      // de zee eromheen en een grove ondergrond (een hoekpunt per tegel) voor de stukken die nog niet getekend zijn
      var zee = new THREE.Mesh(new THREE.PlaneGeometry(B * 8, H * 8), new THREE.MeshBasicMaterial({ color: lin(o.diepst) }));
      zee.rotation.x = -Math.PI / 2; zee.position.set(B / 2, -0.06, H / 2); scene.add(zee);
      var grof = new THREE.PlaneGeometry(B, H, B, H); grof.rotateX(-Math.PI / 2); grof.translate(B / 2, -0.03, H / 2);
      var gp = grof.attributes.position, kl = new Float32Array(gp.count * 3);
      for (var i = 0; i < gp.count; i++) { var k = lin(o.grondKleur(Math.min(B - 0.5, Math.max(0, gp.getX(i))), Math.min(H - 0.5, Math.max(0, gp.getZ(i))))); kl[i * 3] = k.r; kl[i * 3 + 1] = k.g; kl[i * 3 + 2] = k.b; }
      grof.setAttribute('color', new THREE.BufferAttribute(kl, 3));
      scene.add(new THREE.Mesh(grof, new THREE.MeshBasicMaterial({ vertexColors: true })));

      // twee maskers van een pixel per tegel: waar water is, en wat je nog niet zag
      function masker() { var t = new THREE.DataTexture(new Uint8Array(B * H * 4), B, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.flipY = false; return t; }
      var waterM = masker(), mistM = masker();
      for (var y = 0; y < H; y++) for (var x = 0; x < B; x++) { var w = o.isWater(x, y) ? 255 : 0, q = (y * B + x) * 4; waterM.image.data[q] = w; waterM.image.data[q + 3] = 255; }
      waterM.needsUpdate = true;
      var VS = 'varying vec2 vW; varying float vD; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xz; vec4 mv = viewMatrix * wp; vD = -mv.z; gl_Position = projectionMatrix * mv; }';
      var uni = { tijd: { value: 0 }, storm: { value: 0 }, fogN: { value: 30 }, fogF: { value: 80 }, maat: { value: new THREE.Vector2(B, H) }, lucht: { value: new THREE.Vector3() } };
      function vlak(hoogte, frag, m, volgorde) {
        var g = new THREE.PlaneGeometry(B, H); g.rotateX(-Math.PI / 2); g.translate(B / 2, hoogte, H / 2);
        var mat = new THREE.ShaderMaterial({ uniforms: Object.assign({ masker: { value: m } }, uni), vertexShader: VS, fragmentShader: frag, transparent: true, depthWrite: false });
        var mesh = new THREE.Mesh(g, mat); mesh.renderOrder = volgorde; scene.add(mesh); return mesh;
      }
      vlak(0.015, [
        'uniform sampler2D masker; uniform float tijd, storm, fogN, fogF; uniform vec2 maat; varying vec2 vW; varying float vD;',
        'void main(){',
        '  float w = texture2D(masker, vW / maat).r; if (w < 0.02) discard;',
        '  float g1 = sin(vW.x * 2.3 + tijd * 1.1 + sin(vW.y * 1.7 + tijd * 0.7) * 1.5);',
        '  float g2 = sin(vW.y * 2.9 - tijd * 1.3 + sin(vW.x * 1.3 - tijd * 0.5) * 1.7);',
        '  float glans = smoothstep(0.55 - storm * 0.3, 0.97, g1 * g2);',
        '  float f = 1.0 - smoothstep(fogN, fogF, vD);',
        '  gl_FragColor = vec4(mix(vec3(0.72, 0.88, 1.0), vec3(1.0), glans), (0.05 + glans * 0.32 + storm * 0.1) * w * f);',
        '}'].join('\n'), waterM, 1);
      vlak(0.04, [
        'uniform sampler2D masker; uniform float fogN, fogF; uniform vec2 maat; uniform vec3 lucht; varying vec2 vW; varying float vD;',
        'void main(){',
        '  float m = texture2D(masker, vW / maat).r; float k = smoothstep(0.2, 0.8, m); if (k < 0.01) discard;',
        '  float f = smoothstep(fogN, fogF, vD);',
        '  gl_FragColor = vec4(mix(vec3(0.086, 0.141, 0.196), lucht, f), k * 0.88);',
        '}'].join('\n'), mistM, 2);

      // de stukken grond: de 2D-tekening van een stuk van 8x8 tegels als textuur, een keer gemaakt
      var stukken = {}, aantal = 0;
      // 678/305: DE FLEURIGE STIJL op de grond. De 2D-tekening wordt voller van kleur (alleen in 3D), en op het gras staan bloemetjes
      // en bolle struikjes. Waar precies komt uit een vaste hash van de tegel (geen toeval), en alleen op tegels die groen zijn.
      var BLOEM = ['#ff6f91', '#ffd23f', '#ffffff', '#b28dff', '#ff9a3c'], bloemGeo = new THREE.SphereGeometry(1, 8, 6), struikGeo = new THREE.SphereGeometry(1, 14, 10);
      var bloemMat = new THREE.MeshLambertMaterial({ color: 0xffffff }), struikMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
      function hash(x, y, n) { var h = (x * 374761393 + y * 668265263 + n * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
      function isGroen(x, y) { var k = o.grondKleur(x, y); return k && k[1] > k[0] + 12 && k[1] > k[2] + 12 && !o.isWater(x, y); }
      function versiering(cx, cy) {
        if (stand.naam === 'laag') return null;
        var bl = [], st = [], x, y, i;
        for (y = cy * CH; y < Math.min(H, cy * CH + CH); y++) for (x = cx * CH; x < Math.min(B, cx * CH + CH); x++) {
          if (!isGroen(x, y)) continue;
          var a = hash(x, y, 1);
          if (a < 0.34) for (i = 0; i < 3; i++) bl.push({ x: x + 0.15 + hash(x, y, 2 + i) * 0.7, y: y + 0.15 + hash(x, y, 9 + i) * 0.7, k: BLOEM[Math.floor(hash(x, y, 20 + i) * BLOEM.length)] });
          else if (a > 0.93) st.push({ x: x + 0.3 + hash(x, y, 30) * 0.4, y: y + 0.3 + hash(x, y, 31) * 0.4, r: 0.16 + hash(x, y, 32) * 0.1, k: hash(x, y, 33) > 0.5 ? '#6fcf4f' : '#58bb46' });
        }
        var gr = new THREE.Group(), mm = new THREE.Matrix4(), kl = new THREE.Color();
        if (bl.length) { var ib = new THREE.InstancedMesh(bloemGeo, bloemMat, bl.length);
          bl.forEach(function (b, n) { mm.makeScale(0.055, 0.055, 0.055); mm.setPosition(b.x, 0.06, b.y); ib.setMatrixAt(n, mm); ib.setColorAt(n, kl.set(b.k)); }); gr.add(ib); }
        if (st.length) { var is = new THREE.InstancedMesh(struikGeo, struikMat, st.length); is.castShadow = true;
          st.forEach(function (b, n) { mm.makeScale(b.r, b.r * 0.8, b.r); mm.setPosition(b.x, b.r * 0.6, b.y); is.setMatrixAt(n, mm); is.setColorAt(n, kl.set(b.k)); }); gr.add(is); }
        scene.add(gr); return gr;
      }
      function fleurigDoek(c) {   // dezelfde tekening, voller van kleur
        try { var f = document.createElement('canvas'); f.width = c.width; f.height = c.height; var g2 = f.getContext('2d'); g2.filter = 'saturate(1.35) brightness(1.06)'; g2.drawImage(c, 0, 0); return f; }
        catch (e) { return c; }
      }
      function stuk(cx, cy) {
        var c = o.maakChunk(cx, cy); if (!c) return null;
        var t = new THREE.CanvasTexture(fleurigDoek(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
        var g = new THREE.PlaneGeometry(CH, CH); g.rotateX(-Math.PI / 2);
        var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t })); m.position.set(cx * CH + CH / 2, 0, cy * CH + CH / 2);
        scene.add(m); aantal++; return { mesh: m, tex: t, gebruikt: 0, deco: versiering(cx, cy) };
      }
      function weg(k) { var st = stukken[k]; scene.remove(st.mesh); st.mesh.geometry.dispose(); st.mesh.material.dispose(); st.tex.dispose();
        if (st.deco) { scene.remove(st.deco); st.deco.children.forEach(function (m) { m.dispose(); }); } delete stukken[k]; aantal--; }

      var v3 = new THREE.Vector3(), ray = new THREE.Raycaster(), vlakY = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), nd = new THREE.Vector2(), d = 20, beeld = 0;
      function naarScherm(x, y, h) {
        v3.set(x, h || 0, y).project(camera);
        return { x: (v3.x + 1) / 2 * VW, y: (1 - v3.y) / 2 * VH, z: v3.z };
      }
      function naarWereld(sx, sy) {
        nd.set(sx / VW * 2 - 1, 1 - sy / VH * 2); ray.setFromCamera(nd, camera);
        var p = ray.ray.intersectPlane(vlakY, new THREE.Vector3()); return p ? { x: p.x, y: p.z } : null;
      }
      var api = {
        info: function () { return Object.assign({}, info, { chunks: aantal, beelden: beeld, modellen: modellen.aantal(), soorten: modellen.soorten() }); },
        maat: function (w, h, pr) { VW = w; VH = h; prNu = pr || 1; r.setPixelRatio(Math.min(prNu, stand.scherpte)); r.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
        // 678/298: een stand (laag, midden, hoog uit standen3d.js): hoeveel pixels, of de zon schaduw geeft en hoe groot, hoe ver de mist ligt
        zetStand: function (i) {
          stand = { naam: i.naam || null, scherpte: i.scherpte || 1, schaduw: i.schaduw || 0, zicht: i.zicht || 1 }; info.stand = stand.naam;
          r.setPixelRatio(Math.min(prNu, stand.scherpte)); r.setSize(VW, VH, false);
          zon.castShadow = !!i.schaduw; schaduwVlak.visible = !!i.schaduw;
          if (i.schaduw && zon.shadow.mapSize.x !== i.schaduw) { zon.shadow.mapSize.set(i.schaduw, i.schaduw); if (zon.shadow.map) { zon.shadow.map.dispose(); zon.shadow.map = null; } }
        },
        // de camera staat achter en boven het midden; op het midden is een tegel TS pixels breed, net als in 2D
        zet: function (cam, TS) {
          d = VH / (2 * TS * Math.tan(FOV / 2 * Math.PI / 180));
          camera.position.set(cam.x, d * Math.cos(PITCH), cam.y + d * Math.sin(PITCH)); camera.lookAt(cam.x, 0, cam.y); camera.updateMatrixWorld();
        },
        afstand: function (x, y) { var dx = x - camera.position.x, dy = camera.position.y, dz = y - camera.position.z; return Math.sqrt(dx * dx + dy * dy + dz * dz) / d; },   // in "camera-afstanden"
        naarScherm: naarScherm, naarWereld: naarWereld,
        // een bordje op rij Y: hoeveel pixels een tegel daar breed is, en waar (x, Y) op het scherm valt
        rij: function (x, Y) { var a = naarScherm(x, Y), b = naarScherm(x + 1, Y); if (a.z > 1 || a.z < -1) return null; return { x: a.x, y: a.y, s: b.x - a.x }; },
        // iets plats op de grond rond (x, y): de plaatselijke omrekening (een scheve 2D-transformatie)
        grond: function (x, y) { var p = naarScherm(x, y), a = naarScherm(x + 1, y), c = naarScherm(x, y + 1);
          if (p.z > 1 || p.z < -1) return null;
          var ax = a.x - p.x, ay = a.y - p.y, cx = c.x - p.x, cy = c.y - p.y; return [ax, ay, cx, cy, p.x - ax * x - cx * y, p.y - ay * x - cy * y]; },
        // het stuk wereld in beeld (voor wat er getekend moet worden); niet verder dan de mist
        bereik: function (cam) {
          var hoeken = [naarWereld(0, VH), naarWereld(VW, VH), naarWereld(0, 0), naarWereld(VW, 0)], ymin = cam.y - 30, ymax = cam.y + 2, xmin = cam.x - 4, xmax = cam.x + 4;
          hoeken.forEach(function (p) { if (!p) return; ymin = Math.min(ymin, p.y); ymax = Math.max(ymax, p.y); xmin = Math.min(xmin, p.x); xmax = Math.max(xmax, p.x); });
          return { x0: Math.max(cam.x - 30, xmin), x1: Math.min(cam.x + 30, xmax), y0: Math.max(cam.y - 1.7 * d, ymin), y1: Math.min(cam.y + 12, ymax) };
        },
        zetGezien: function (gezien) {
          var dd = mistM.image.data; for (var i = 0; i < B * H; i++) { dd[i * 4] = gezien[i] ? 0 : 255; dd[i * 4 + 3] = 255; }
          mistM.needsUpdate = true;
        },
        teken: function (cam, TS, klok, nacht, storm, bouwVrij, weer) {
          api.zet(cam, TS); beeld++;
          weer = weer || {};
          var ws = weerStand(nacht, storm, weer.regen, weer.gouden, d * stand.zicht), licht = ws.licht;   // 678/296
          hemi.intensity = 1.75 * licht + 0.25; zon.intensity = 2.4 * Math.max(0, licht - 0.1);
          zon.position.set(cam.x - 14, 26, cam.y + 10); zon.target.position.set(cam.x, 0, cam.y - 4); zon.target.updateMatrixWorld();
          schaduwVlak.position.set(cam.x, 0.02, cam.y - 6); schaduwVlak.material.opacity = 0.32 * Math.max(0, licht);
          luchtNu.setRGB(ws.lucht[0], ws.lucht[1], ws.lucht[2]); scene.fog.color.copy(luchtNu);
          scene.fog.near = ws.mist[0]; scene.fog.far = ws.mist[1]; info.weer = { mist: [Math.round(ws.mist[0] * 10) / 10, Math.round(ws.mist[1] * 10) / 10], licht: Math.round(licht * 100) / 100 };
          uni.tijd.value = klok; uni.storm.value = storm; uni.fogN.value = scene.fog.near; uni.fogF.value = scene.fog.far;
          uni.lucht.value.set(luchtNu.r, luchtNu.g, luchtNu.b);
          // welke stukken in beeld zijn; de dichtstbijzijnde eerst, hoogstens twee nieuwe per beeld (anders hapert het)
          var b = api.bereik(cam), lijst = [];
          for (var cy = Math.floor(b.y0 / CH) - 1; cy <= Math.floor(b.y1 / CH) + 1; cy++) for (var cx = Math.floor(b.x0 / CH) - 1; cx <= Math.floor(b.x1 / CH) + 1; cx++) {
            if (cx < 0 || cy < 0 || cx * CH >= B || cy * CH >= H) continue;
            var dx = cx * CH + CH / 2 - cam.x, dy = cy * CH + CH / 2 - cam.y; lijst.push({ k: cx + ',' + cy, cx: cx, cy: cy, a: dx * dx + dy * dy });
          }
          lijst.sort(function (p, q) { return p.a - q.a; });
          var nieuw = 0, max = bouwVrij ? 99 : 2;
          lijst.forEach(function (p) {
            var st = stukken[p.k];
            if (!st && nieuw < max) { st = stuk(p.cx, p.cy); if (st) { stukken[p.k] = st; nieuw++; } }
            if (st) st.gebruikt = beeld;
          });
          // oude stukken opruimen: alles wat drie seconden niet in beeld was, en nooit meer dan 140
          Object.keys(stukken).forEach(function (k) { if (beeld - stukken[k].gebruikt > 180) weg(k); });
          if (aantal > 140) Object.keys(stukken).sort(function (p, q) { return stukken[p].gebruikt - stukken[q].gebruikt; }).slice(0, aantal - 140).forEach(weg);
          r.render(scene, camera);
        },
        // voor de proef: teken opnieuw en lees meteen een pixel (in hetzelfde moment, anders is de buffer al leeg)
        monster: function (sx, sy) { r.render(scene, camera); var pr = r.getPixelRatio(), px = new Uint8Array(4);
          gl.readPixels(Math.floor(sx * pr), Math.floor((VH - sy) * pr), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return Array.from(px); },
        // 678/279: de echte modellen in beeld (gebouwen, bomen, boten, poppetjes)
        modellen: function (lijst, klok, nacht) { modellen.zet(lijst, klok, nacht || 0); },
        modelAantal: function () { return modellen.aantal(); },
        vrij: function () { Object.keys(stukken).forEach(weg); r.dispose(); },
      };
      return api;
    });
  }
  window.Render3D = { maak: maak, PITCH: PITCH, FOV: FOV, weerStand: weerStand };
})();
