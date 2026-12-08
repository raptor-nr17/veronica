// 678/279: VROUWEZAND ECHT 3D, stap 6-9 van docs/vrouwezand-3d-todo.md. Gebouwen, bomen, boten en poppetjes als echte modellen in plaats
// van platte bordjes, met zonlicht en schaduw. Alles wordt hier uit eenvoudige vormen GEMAAKT (lage-polygoonstijl, zoals een Friese haven:
// baksteen, puntgevels, pannendaken), dus geen downloads en geen licenties. De gevel krijgt een kleine textuur met ramen, deur en voegen,
// het dak een pannentextuur. Alleen voor het oog: de kern weet hier niets van. Geen toeval: elke keuze komt uit de vaste hash die de
// pagina meegeeft.
export function maakModellen(THREE, scene) {
  var cache = {}, mats = {}, geos = {}, texs = {};
  var groep = new THREE.Group(); scene.add(groep);

  function mat(kleur, opts) {
    var k = kleur + (opts ? JSON.stringify(opts) : '');
    if (!mats[k]) { var m = new THREE.MeshLambertMaterial(Object.assign({ color: new THREE.Color(kleur) }, opts || {})); mats[k] = m; }
    return mats[k];
  }
  function tex(sleutel, w, h, teken) {
    if (texs[sleutel]) return texs[sleutel];
    var c = document.createElement('canvas'); c.width = w; c.height = h; teken(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texs[sleutel] = t; return t;
  }
  function schaduw(m) { m.castShadow = true; m.receiveShadow = true; return m; }

  // ---- de gevel: baksteen met voegen, ramen met kozijnen, en een deur in het midden ----
  function gevelTex(muur, ramen, deur, soort, licht) {
    return tex('gevel|' + muur + '|' + ramen + '|' + deur + '|' + soort, 64 * ramen, 64, function (g, W, H) {
      g.fillStyle = muur; g.fillRect(0, 0, W, H);
      if (soort === 'werf') { g.strokeStyle = 'rgba(40,26,14,.45)'; g.lineWidth = 2; for (var x = 6; x < W; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } }
      else { g.fillStyle = licht ? 'rgba(120,110,95,.22)' : 'rgba(40,20,14,.28)'; for (var l = 0; l * 6 < H; l++) { g.fillRect(0, l * 6, W, 1); for (var q = (l % 2) ? 6 : 0; q < W; q += 12) g.fillRect(q, l * 6, 1, 6); } }
      g.fillStyle = '#5d564c'; g.fillRect(0, H - 5, W, 5);   // de plint
      for (var r = 0; r < ramen; r++) {
        var cx = r * 64 + 32;
        if (deur && r === Math.floor(ramen / 2)) {
          if (soort === 'werf') { g.fillStyle = '#3d2a18'; g.fillRect(cx - 18, 14, 36, H - 19); g.strokeStyle = '#8a6a43'; g.lineWidth = 2; g.strokeRect(cx - 18, 14, 18, H - 19); g.strokeRect(cx, 14, 18, H - 19); continue; }
          g.fillStyle = '#f4f1e8'; g.fillRect(cx - 11, 18, 22, H - 23); g.fillStyle = '#2f5d4a'; g.fillRect(cx - 8, 22, 16, H - 27);
          g.fillStyle = '#9fc4d8'; g.fillRect(cx - 6, 24, 12, 6); g.fillStyle = '#f2b632'; g.fillRect(cx + 4, 40, 2, 2); continue;
        }
        g.fillStyle = '#f4f1e8'; g.fillRect(cx - 12, 14, 24, 24);
        g.fillStyle = '#34495e'; g.fillRect(cx - 10, 16, 20, 20);
        g.fillStyle = 'rgba(190,225,245,.45)'; g.beginPath(); g.moveTo(cx - 10, 28); g.lineTo(cx + 2, 16); g.lineTo(cx + 7, 16); g.lineTo(cx - 10, 33); g.closePath(); g.fill();
        g.fillStyle = '#f4f1e8'; g.fillRect(cx - 1, 16, 2, 20); g.fillRect(cx - 10, 25, 20, 2);
        g.fillStyle = '#cfc8ba'; g.fillRect(cx - 14, 38, 28, 3);   // de vensterbank
      }
    });
  }
  function dakTex(kleur, donker) {
    return tex('dak|' + kleur, 64, 64, function (g, W, H) {
      g.fillStyle = kleur; g.fillRect(0, 0, W, H);
      for (var l = 0; l < 8; l++) {
        g.fillStyle = donker; g.fillRect(0, l * 8 + 6, W, 2);
        for (var q = (l % 2) ? 4 : 0; q < W; q += 8) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(q, l * 8, 1, 8); }
        for (q = (l % 2) ? 5 : 1; q < W; q += 8) if (((q * 7 + l * 13) % 5) === 0) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(q, l * 8 + 1, 6, 4); }
      }
    });
  }
  var zijTex = {};
  function zijMat(muur, licht) {   // de zijmuren: dezelfde steen, zonder ramen
    var k = muur + licht; if (zijTex[k]) return zijTex[k];
    var t = tex('zij|' + k, 64, 64, function (g, W, H) {
      g.fillStyle = muur; g.fillRect(0, 0, W, H);
      g.fillStyle = licht ? 'rgba(120,110,95,.22)' : 'rgba(40,20,14,.28)'; for (var l = 0; l * 6 < H; l++) { g.fillRect(0, l * 6, W, 1); for (var q = (l % 2) ? 6 : 0; q < W; q += 12) g.fillRect(q, l * 6, 1, 6); }
      g.fillStyle = '#5d564c'; g.fillRect(0, H - 5, W, 5);
    });
    t.wrapS = THREE.RepeatWrapping; zijTex[k] = new THREE.MeshLambertMaterial({ map: t }); return zijTex[k];
  }

  // ---- een huis: blok met een puntdak (nok van links naar rechts), schoorsteen ----
  function huisModel(b) {
    var w = b.w, d = b.h, hm = b.muurH || 0.95, dakH = Math.min(1.1, 0.45 + d * 0.32), over = 0.12, g = new THREE.Group();
    var ramen = Math.max(1, Math.round(w * 1.2));
    var gevel = new THREE.MeshLambertMaterial({ map: gevelTex(b.muur, ramen, b.soort !== 'kerk', b.soort, b.licht) });
    var zij = zijMat(b.muur, b.licht);
    // [+x, -x, +y, -y, +z (voor), -z (achter)]
    var achter = new THREE.MeshLambertMaterial({ map: gevelTex(b.muur, ramen, false, b.soort, b.licht) });
    var blok = schaduw(new THREE.Mesh(new THREE.BoxGeometry(w, hm, d), [zij, zij, zij, zij, gevel, achter]));
    blok.position.set(w / 2, hm / 2, d / 2); g.add(blok);
    // het dak: twee schuine vlakken en twee driehoekige topgevels
    var dt = dakTex(b.dak[0], b.dak[1]), dmat = new THREE.MeshLambertMaterial({ map: dt, side: THREE.DoubleSide });
    var helling = Math.hypot(d / 2 + over, dakH), hoek = Math.atan2(dakH, d / 2 + over);
    [1, -1].forEach(function (k) {
      var vlak = schaduw(new THREE.Mesh(new THREE.BoxGeometry(w + over * 2, 0.06, helling), dmat));
      vlak.position.set(w / 2, hm + dakH / 2, d / 2 + k * (d / 4 + over / 2)); vlak.rotation.x = k * hoek; g.add(vlak);
    });
    var tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -d / 2, 0, 0, d / 2, 0, dakH, 0], 3)); tg.computeVertexNormals();
    [0, w].forEach(function (x) { var t = schaduw(new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ color: b.muur, side: THREE.DoubleSide }))); t.position.set(x, hm, d / 2); g.add(t); });
    var nok = new THREE.Mesh(new THREE.BoxGeometry(w + over * 2 + 0.02, 0.08, 0.1), mat(b.dak[1])); nok.position.set(w / 2, hm + dakH + 0.01, d / 2); g.add(nok);
    if (b.schoorsteen) { var sc = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 0.2), mat('#7a3b2a'))); sc.position.set(w * 0.72, hm + dakH * 0.8, d * 0.35); g.add(sc); g.userData.rook = { x: w * 0.72, y: hm + dakH * 0.8 + 0.3, z: d * 0.35 }; }
    if (b.soort === 'kerk') {   // een toren met een spits
      var tr = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.4, 0.9), mat(b.muur))); tr.position.set(w / 2, 1.2, d - 0.45); g.add(tr);
      var sp = schaduw(new THREE.Mesh(new THREE.ConeGeometry(0.66, 1.6, 4), mat(b.dak[0]))); sp.position.set(w / 2, 3.2, d - 0.45); sp.rotation.y = Math.PI / 4; g.add(sp);
    }
    if (b.soort === 'afslag' || b.soort === 'winkel') {   // een luifel boven de deur
      var lf = schaduw(new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.05, 0.45), mat(b.soort === 'afslag' ? '#2f5d7a' : '#c8322b'))); lf.position.set(w / 2, hm * 0.75, d + 0.2); lf.rotation.x = 0.25; g.add(lf);
    }
    if (b.soort === 'pakhuis') { var hb = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.6), mat('#3d2a18'))); hb.position.set(w / 2, hm + dakH * 0.7, d + 0.2); g.add(hb); }
    return g;
  }
  function vuurtorenModel(b) {
    var g = new THREE.Group(), n = 6, hg = 3.0;
    for (var i = 0; i < n; i++) {
      var r0 = 0.42 - 0.1 * i / n, r1 = 0.42 - 0.1 * (i + 1) / n;
      var m = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, hg / n, 16), mat(i % 2 ? '#f4f1ea' : '#c8322b'))); m.position.y = hg / n * (i + 0.5); g.add(m);
    }
    var gal = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 16), mat('#2b2b2b'))); gal.position.y = hg + 0.03; g.add(gal);
    var lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 12), new THREE.MeshBasicMaterial({ color: 0xfff3b0 })); lamp.position.y = hg + 0.23; g.add(lamp); g.userData.lamp = lamp;
    var kap = schaduw(new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.32, 12), mat('#c8322b'))); kap.position.y = hg + 0.56; g.add(kap);
    g.position.set(0.5, 0, 0.5); var o = new THREE.Group(); o.add(g); return o;
  }
  function molenModel(b) {
    var g = new THREE.Group();
    var voet = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.62, 0.5, 8), mat('#8c7a62'))); voet.position.y = 0.25; g.add(voet);
    var romp = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.52, 1.5, 8), mat('#4c5a4a'))); romp.position.y = 1.25; g.add(romp);
    var kap = schaduw(new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#6b4a2a'))); kap.position.y = 2.0; g.add(kap);
    var as = new THREE.Group(); as.position.set(0, 2.05, 0.42); g.add(as); g.userData.wieken = as;
    for (var k = 0; k < 4; k++) {
      var arm = new THREE.Group(); arm.rotation.z = k * Math.PI / 2; as.add(arm);
      var lat = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.6, 0.04), mat('#3b2a1a'))); lat.position.y = 0.8; arm.add(lat);
      var zeil = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.2, 0.02), mat('#f0e8d2'))); zeil.position.set(0.17, 0.95, 0); arm.add(zeil);
    }
    g.position.set(0.5, 0, 0.5); var o = new THREE.Group(); o.add(g); return o;
  }
  function bakenModel() {
    var g = new THREE.Group();
    var paal = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.6, 6), mat('#3b2a1a'))); paal.position.set(0.5, 0.8, 0.5); g.add(paal);
    var top = schaduw(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 4), mat('#c8322b'))); top.position.set(0.5, 1.75, 0.5); g.add(top);
    return g;
  }
  // ---- bomen: een stam met bollen loof, of een den met lagen ----
  var stamGeo = new THREE.CylinderGeometry(0.06, 0.09, 0.5, 6), bolGeo = new THREE.IcosahedronGeometry(1, 0), kegGeo = new THREE.ConeGeometry(1, 1, 7);
  function boomModel(b) {
    var g = new THREE.Group(), st = schaduw(new THREE.Mesh(stamGeo, mat('#6b4a2a'))); st.position.y = 0.25; g.add(st);
    var t = b.tint || 0;
    if (b.den) {
      for (var l = 0; l < 3; l++) { var k = schaduw(new THREE.Mesh(kegGeo, mat(['#2e5c3c', '#356b44', '#3f7a4e'][l]))); var rr = b.r * (1.05 - l * 0.25); k.scale.set(rr, 0.6, rr); k.position.y = 0.55 + l * 0.38; g.add(k); }
    } else {
      var kl = t > 0.5 ? '#4f8c38' : '#3f7a34', kl2 = t > 0.5 ? '#6aa448' : '#55903f';
      var a = schaduw(new THREE.Mesh(bolGeo, mat(kl, { flatShading: true }))); a.scale.setScalar(b.r * 0.95); a.position.y = 0.55 + b.r * 0.6; g.add(a);
      var c = schaduw(new THREE.Mesh(bolGeo, mat(kl2, { flatShading: true }))); c.scale.setScalar(b.r * 0.6); c.position.set(-b.r * 0.35, 0.7 + b.r * 0.9, b.r * 0.2); g.add(c);
      var e = schaduw(new THREE.Mesh(bolGeo, mat(kl, { flatShading: true }))); e.scale.setScalar(b.r * 0.55); e.position.set(b.r * 0.45, 0.55 + b.r * 0.5, -b.r * 0.1); g.add(e);
    }
    return g;
  }
  // ---- boten: een romp met een stuurhut en een mast ----
  function bootModel(b) {
    var g = new THREE.Group(), m = b.maat || 1, L = 1.3 * m, Bw = 0.5 * m;
    var vorm = new THREE.Shape(); vorm.moveTo(-L / 2, -Bw / 2); vorm.lineTo(L / 2 - 0.3 * m, -Bw / 2); vorm.quadraticCurveTo(L / 2, 0, L / 2 - 0.3 * m, Bw / 2); vorm.lineTo(-L / 2, Bw / 2); vorm.closePath();
    var romp = schaduw(new THREE.Mesh(new THREE.ExtrudeGeometry(vorm, { depth: 0.28 * m, bevelEnabled: false }), mat(b.kleur || '#2f5d7a')));
    romp.rotation.x = -Math.PI / 2; romp.position.y = -0.05; g.add(romp);
    var dek = new THREE.Mesh(new THREE.ExtrudeGeometry(vorm, { depth: 0.02, bevelEnabled: false }), mat('#a8743e')); dek.rotation.x = -Math.PI / 2; dek.position.y = 0.22 * m; dek.scale.set(0.92, 0.85, 1); g.add(dek);
    if (m > 0.8) { var hut = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.4 * m, 0.32 * m, 0.34 * m), mat('#ece6d8'))); hut.position.set(-0.15 * m, 0.4 * m, 0); g.add(hut);
      var hd = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.46 * m, 0.05, 0.4 * m), mat('#c8322b'))); hd.position.set(-0.15 * m, 0.58 * m, 0); g.add(hd); }
    var mast = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.2 * m, 5), mat('#3b2a1a'))); mast.position.set(0.2 * m, 0.8 * m, 0); g.add(mast);
    // 678/282: een witte boordrand, ramen in het stuurhuis, oranje stootwillen en een rood vlaggetje: zo leest hij als vissersboot
    var rand = new THREE.Mesh(new THREE.ExtrudeGeometry(vorm, { depth: 0.04, bevelEnabled: false }), mat('#f4f1ea')); rand.rotation.x = -Math.PI / 2; rand.position.y = 0.2 * m; rand.scale.set(1.01, 1.04, 1); g.add(rand);
    if (m > 0.8) { [-1, 1].forEach(function (k) { var r = new THREE.Mesh(new THREE.BoxGeometry(0.26 * m, 0.1 * m, 0.01), mat('#7fc4e0')); r.position.set(-0.15 * m, 0.45 * m, k * 0.172 * m); g.add(r); });
      var vr = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.1 * m, 0.24 * m), mat('#7fc4e0')); vr.position.set(0.052 * m, 0.45 * m, 0); g.add(vr); }
    [-0.25, 0.15].forEach(function (x) { [-1, 1].forEach(function (k) { var w = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.05 * m, 0.05 * m, 0.12 * m, 8), mat('#f08a2a'))); w.position.set(x * m, 0.1 * m, k * (Bw / 2 + 0.03)); g.add(w); }); });
    var vl = new THREE.Mesh(new THREE.PlaneGeometry(0.24 * m, 0.14 * m), new THREE.MeshLambertMaterial({ color: 0xc8322b, side: THREE.DoubleSide })); vl.position.set(0.32 * m, 1.33 * m, 0); g.add(vl);
    var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe9a8 })); lamp.position.set(0.2 * m, 1.42 * m, 0); g.add(lamp);
    var o = new THREE.Group(); o.add(g); o.userData.romp = g; return o;
  }
  // ---- een poppetje in vrolijke spelstijl: groot rond hoofd, korte romp in de kleur van zijn jas, zuidwester, laarzen ----
  var hoofdGeo = new THREE.SphereGeometry(0.2, 18, 14), rompGeo = new THREE.CapsuleGeometry(0.15, 0.14, 6, 12), armGeo = new THREE.CapsuleGeometry(0.05, 0.14, 4, 8),
    beenGeo = new THREE.CapsuleGeometry(0.06, 0.1, 4, 8), randGeo = new THREE.CylinderGeometry(0.27, 0.29, 0.04, 20), kopGeo = new THREE.SphereGeometry(0.19, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    oogGeo = new THREE.SphereGeometry(0.03, 8, 6), ringGeo = new THREE.TorusGeometry(0.32, 0.03, 6, 28);
  function popModel(p) {
    var g = new THREE.Group(), jas = p.jas || ['#f2c230', '#d9a51c', '#e8b21f'];
    var benen = [-0.07, 0.07].map(function (x) { var b = schaduw(new THREE.Mesh(beenGeo, mat(p.laars || '#1d222c'))); b.position.set(x, 0.12, 0); g.add(b); return b; });
    var romp = schaduw(new THREE.Mesh(rompGeo, mat(jas[0]))); romp.position.y = 0.36; romp.scale.set(1, 1, 0.85); g.add(romp);
    var armen = [-1, 1].map(function (k) { var a = schaduw(new THREE.Mesh(armGeo, mat(jas[1]))); a.position.set(k * 0.19, 0.38, 0); a.rotation.z = k * 0.25; g.add(a); return a; });
    var hoofd = schaduw(new THREE.Mesh(hoofdGeo, mat(p.huid || '#f1c9a5'))); hoofd.position.y = 0.66; g.add(hoofd);
    [-0.07, 0.07].forEach(function (x) { var o = new THREE.Mesh(oogGeo, mat('#2a2a2a')); o.position.set(x, 0.68, 0.18); g.add(o); });
    var haar = new THREE.Mesh(kopGeo, mat(p.haar || '#3a2a1e')); haar.position.set(0, 0.7, -0.03); haar.rotation.x = -0.25; g.add(haar);
    if (p.hoed !== false) {   // de zuidwester
      var rand = schaduw(new THREE.Mesh(randGeo, mat(jas[2]))); rand.position.set(0, 0.8, -0.02); rand.rotation.x = -0.15; g.add(rand);
      var kop = schaduw(new THREE.Mesh(kopGeo, mat(jas[2]))); kop.position.set(0, 0.81, -0.02); kop.scale.set(0.95, 0.75, 0.95); g.add(kop);
    }
    if (p.ring) { var rg = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffd34d })); rg.rotation.x = Math.PI / 2; rg.position.y = 0.02; g.add(rg); }
    g.userData.benen = benen; g.userData.armen = armen; g.userData.romp = romp;
    g.scale.setScalar(1.4);   // groot en goed te zien, zoals in een vrolijk spel
    return g;
  }
  // ---- een stapel viskratten: hoe meer vis, hoe hoger (tot drie lagen van zes) ----
  var kratGeo = new THREE.BoxGeometry(0.34, 0.2, 0.26), visGeo = new THREE.CapsuleGeometry(0.035, 0.14, 4, 8);
  function stapelModel(d) {
    var g = new THREE.Group(), n = d.n;
    for (var i = 0; i < n; i++) {
      var laag = Math.floor(i / 6), j = i % 6, kx = (j % 3) * 0.36 - 0.36, kz = Math.floor(j / 3) * 0.28 - 0.14;
      var k = schaduw(new THREE.Mesh(kratGeo, mat(i % 2 ? '#c98a4b' : '#b87a3e'))); k.position.set(kx, 0.1 + laag * 0.21, kz); g.add(k);
      if (laag === Math.floor((n - 1) / 6)) for (var v = 0; v < 2; v++) { var f = new THREE.Mesh(visGeo, mat(v ? '#b9c7d2' : '#8fa6b8')); f.rotation.z = Math.PI / 2; f.position.set(kx + (v - 0.5) * 0.1, 0.22 + laag * 0.21, kz + (v - 0.5) * 0.06); g.add(f); }
    }
    return g;
  }
  // ---- een stapel munten: torentjes goud ----
  var muntGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16);
  function muntModel(d) {
    var g = new THREE.Group(), n = d.n, goud = mat('#f5c542', { emissive: new THREE.Color('#5a3d00') });
    for (var i = 0; i < n; i++) { var t = i % 5, h = Math.floor(i / 5), m = schaduw(new THREE.Mesh(muntGeo, goud)); m.position.set((t % 3) * 0.24 - 0.24, 0.03 + h * 0.055, Math.floor(t / 3) * 0.24 - 0.12); g.add(m); }
    return g;
  }

  function maakVoor(d) {
    if (d.soort === 'boom') return boomModel(d);
    if (d.soort === 'boot') return bootModel(d);
    if (d.soort === 'pop') return popModel(d);
    if (d.soort === 'stapel') return stapelModel(d);
    if (d.soort === 'munten') return muntModel(d);
    if (d.soort === 'vuurtoren') return vuurtorenModel(d);
    if (d.soort === 'molen') return molenModel(d);
    if (d.soort === 'baken') return bakenModel(d);
    return huisModel(d);
  }
  var beeld = 0, aantal = 0;
  return {
    // lijst: [{ id, soort, x, y, w, h, ... }] van wat er nu in beeld is. Een model wordt een keer gemaakt en blijft tot het een tijd uit beeld is.
    zet: function (lijst, klok, nacht) {
      beeld++;
      lijst.forEach(function (d) {
        var c = cache[d.id];
        if (!c || c.sleutel !== d.sleutel) { if (c) groep.remove(c.obj); c = cache[d.id] = { obj: maakVoor(d), sleutel: d.sleutel }; groep.add(c.obj); aantal = Object.keys(cache).length; }
        c.gezien = beeld; c.obj.visible = true;
        c.obj.position.set(d.x, d.z || 0, d.y);
        if (d.richting !== undefined) c.obj.rotation.y = -d.richting;
        var u = c.obj.children[0] && c.obj.children[0].userData;
        if (u && u.wieken) u.wieken.rotation.z = -klok * 0.8;
        if (u && u.lamp) u.lamp.material.color.setHex(nacht > 0.15 ? 0xfff3b0 : 0xcfe8f0);
        if (d.soort === 'boot' && c.obj.userData.romp) { c.obj.userData.romp.rotation.z = Math.sin(klok * 1.6 + d.x) * 0.05; c.obj.userData.romp.position.y = Math.sin(klok * 2 + d.y) * 0.03; }
        if (d.soort === 'pop') { var ud = c.obj.userData, sw = d.loopt ? Math.sin(klok * 11) * 0.6 : 0;
          ud.benen[0].rotation.x = sw; ud.benen[1].rotation.x = -sw; ud.armen[0].rotation.x = -sw * 0.8; ud.armen[1].rotation.x = sw * 0.8;
          if (d.arm) ud.armen[1].rotation.z = -1.4 - Math.sin(klok * 6) * 0.3; else ud.armen[1].rotation.z = 0.25;
          c.obj.position.y = (d.z || 0) + (d.loopt ? Math.abs(Math.sin(klok * 11)) * 0.04 : Math.sin(klok * 2 + d.x) * 0.01); }
      });
      Object.keys(cache).forEach(function (k) { var c = cache[k]; if (c.gezien !== beeld) { c.obj.visible = false; if (beeld - c.gezien > 600) { groep.remove(c.obj); delete cache[k]; } } });
      aantal = Object.keys(cache).length;
    },
    aantal: function () { return aantal; },
  };
}
