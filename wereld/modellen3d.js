// 678/279: VROUWEZAND ECHT 3D, stap 6-9 van docs/vrouwezand-3d-todo.md. Gebouwen, bomen, boten en poppetjes als echte modellen in plaats
// van platte bordjes, met zonlicht en schaduw. Alles wordt hier uit eenvoudige vormen GEMAAKT (lage-polygoonstijl, zoals een Friese haven:
// baksteen, puntgevels, pannendaken), dus geen downloads en geen licenties. De gevel krijgt een kleine textuur met ramen, deur en voegen,
// het dak een pannentextuur. Alleen voor het oog: de kern weet hier niets van. Geen toeval: elke keuze komt uit de vaste hash die de
// pagina meegeeft.
export function maakModellen(THREE, scene) {
  var cache = {}, mats = {}, geos = {}, texs = {};
  var groep = new THREE.Group(); scene.add(groep);

  // 678/305 (eigenaar: "het vrolijke ronde kleurrijke 3D-idlespel, in DEZE stijl"): DE FLEURIGE STIJL. Elke kleur gaat door fleur():
  // voller (meer verzadiging) en een tikje lichter, zodat donkere bruinen en grijzen niet somber worden. Op EEN plek, zodat elk model
  // vanzelf meedoet. Alleen voor het oog.
  var FLEUR = { verzadig: 1.35, licht: 0.06 };
  function fleur(kleur) {
    var c = new THREE.Color(kleur), h = {}; c.getHSL(h);
    c.setHSL(h.h, Math.min(1, h.s * FLEUR.verzadig + (h.s > 0.05 ? 0.06 : 0)), Math.min(0.92, h.l + FLEUR.licht * (1 - h.l)));
    return c;
  }
  function mat(kleur, opts) {
    var k = kleur + (opts ? JSON.stringify(opts) : '');
    if (!mats[k]) { var m = new THREE.MeshLambertMaterial(Object.assign({ color: fleur(kleur) }, opts || {})); mats[k] = m; }
    return mats[k];
  }
  function tex(sleutel, w, h, teken) {
    if (texs[sleutel]) return texs[sleutel];
    var c = document.createElement('canvas'); c.width = w; c.height = h; teken(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texs[sleutel] = t; return t;
  }
  function schaduw(m) { m.castShadow = true; m.receiveShadow = true; return m; }

  // ---- de gevel: baksteen met voegen, ramen met kozijnen, en een deur in het midden ----
  function gevelTex(muur, ramen, deur, soort, licht, deurKl) {
    return tex('gevel|' + muur + '|' + ramen + '|' + deur + '|' + soort + '|' + (deurKl || ''), 64 * ramen, 64, function (g, W, H) {
      g.fillStyle = muur; g.fillRect(0, 0, W, H);
      if (soort === 'werf') { g.strokeStyle = 'rgba(40,26,14,.45)'; g.lineWidth = 2; for (var x = 6; x < W; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } }
      else { g.fillStyle = licht ? 'rgba(120,110,95,.22)' : 'rgba(40,20,14,.28)'; for (var l = 0; l * 6 < H; l++) { g.fillRect(0, l * 6, W, 1); for (var q = (l % 2) ? 6 : 0; q < W; q += 12) g.fillRect(q, l * 6, 1, 6); } }
      g.fillStyle = '#5d564c'; g.fillRect(0, H - 5, W, 5);   // de plint
      for (var r = 0; r < ramen; r++) {
        var cx = r * 64 + 32;
        if (deur && r === Math.floor(ramen / 2)) {
          if (soort === 'werf') { g.fillStyle = '#3d2a18'; g.fillRect(cx - 18, 14, 36, H - 19); g.strokeStyle = '#8a6a43'; g.lineWidth = 2; g.strokeRect(cx - 18, 14, 18, H - 19); g.strokeRect(cx, 14, 18, H - 19); continue; }
          g.fillStyle = '#f4f1e8'; g.fillRect(cx - 11, 18, 22, H - 23); g.fillStyle = deurKl || '#2f5d4a'; g.fillRect(cx - 8, 22, 16, H - 27);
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
  // 678/311: niet elk huis hetzelfde. Een huis draagt een VORM (uit de vaste hash van zijn plek, nooit toeval): 'punt' (nok van links
  // naar rechts, het oude huis), 'dwars' (nok naar achteren, de puntgevel aan de straat), 'trap' (een trapgevel) of 'klok' (een
  // klokgevel met een rond venstertje); daarbij een eigen deurkleur en soms een dakkapel. Een gebouw dat de speler zelf bouwde
  // (b.bouw) krijgt in 3D ook wat het in 2D al had: een hekje en een bloembak, een bord en een bankje, kisten, een kraampje.
  function huisModel(b) {
    var vorm = b.vorm || 'punt';
    if (vorm !== 'punt') return dwarsHuis(b, vorm);
    var w = b.w, d = b.h, hm = b.muurH || 0.95, dakH = Math.min(1.1, 0.45 + d * 0.32), over = 0.12, g = new THREE.Group();
    var ramen = Math.max(1, Math.round(w * 1.2));
    var gevel = new THREE.MeshLambertMaterial({ map: gevelTex(b.muur, ramen, b.soort !== 'kerk', b.soort, b.licht, b.deurKl) });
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
    if (b.dakkapel) {   // een dakkapel halverwege het voordakvlak
      var f = 0.5, dz = d / 2 + f * (d / 2 + over), dy = hm + dakH * (1 - f);
      var kap = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.4), mat(b.licht ? '#f4f1e8' : '#ece6d8'))); kap.position.set(w * 0.32, dy + 0.12, dz - 0.08); g.add(kap);
      var kr = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.02), mat('#34495e')); kr.position.set(w * 0.32, dy + 0.12, dz + 0.13); g.add(kr);
      var kd = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.5), mat(b.dak[1]))); kd.position.set(w * 0.32, dy + 0.33, dz - 0.06); g.add(kd);
      g.userData.dakkapel = true;
    }
    if (b.bouw) bouwExtra(g, b, w, d, hm);
    g.userData.vorm = vorm;
    return g;
  }
  function dwarsHuis(b, vorm) {   // 678/311: de nok naar achteren, de gevel aan de straat (+z)
    var w = b.w, d = b.h, hm = b.muurH || 0.95, dakH = Math.min(1.25, 0.5 + w * 0.3), over = 0.12, g = new THREE.Group();
    var ramen = Math.max(1, Math.round(w * 1.2));
    var gevel = new THREE.MeshLambertMaterial({ map: gevelTex(b.muur, ramen, true, b.soort, b.licht, b.deurKl) });
    var zij = zijMat(b.muur, b.licht), achter = new THREE.MeshLambertMaterial({ map: gevelTex(b.muur, ramen, false, b.soort, b.licht) });
    var blok = schaduw(new THREE.Mesh(new THREE.BoxGeometry(w, hm, d), [zij, zij, zij, zij, gevel, achter]));
    blok.position.set(w / 2, hm / 2, d / 2); g.add(blok);
    var dmat = new THREE.MeshLambertMaterial({ map: dakTex(b.dak[0], b.dak[1]), side: THREE.DoubleSide });
    var helling = Math.hypot(w / 2 + over, dakH), hoek = Math.atan2(dakH, w / 2 + over);
    [1, -1].forEach(function (k) {
      var vlak = schaduw(new THREE.Mesh(new THREE.BoxGeometry(helling, 0.06, d + over * 2), dmat));
      vlak.position.set(w / 2 + k * (w / 4 + over / 2), hm + dakH / 2, d / 2); vlak.rotation.z = -k * hoek; g.add(vlak);
    });
    var tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, 0, dakH, 0], 3)); tg.computeVertexNormals();
    [0, d].forEach(function (z) { var t = schaduw(new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ color: b.muur, side: THREE.DoubleSide }))); t.position.set(w / 2, hm, z); g.add(t); });
    var nok = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, d + over * 2 + 0.02), mat(b.dak[1])); nok.position.set(w / 2, hm + dakH + 0.01, d / 2); g.add(nok);
    var wit = mat('#f4f1e8');
    if (vorm === 'trap') {   // een trapgevel: treden die smaller worden, met een witte rand
      var n = 3, th = dakH * 1.18 / n;
      for (var i = 0; i < n; i++) {
        var bw = w * (1 - (i + 0.6) / (n + 0.4));
        var tr = schaduw(new THREE.Mesh(new THREE.BoxGeometry(bw, th, 0.14), mat(b.muur))); tr.position.set(w / 2, hm + th * (i + 0.5), d - 0.02); g.add(tr);
        var rd = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.05, 0.04, 0.18), wit); rd.position.set(w / 2, hm + th * (i + 1) + 0.02, d - 0.02); g.add(rd);
      }
    } else if (vorm === 'klok') {   // een klokgevel: een gebogen top boven de gevel, met een rond venstertje
      var sh = new THREE.Shape(), bx = w * 0.46, tx = w * 0.17, h1 = dakH * 0.32, h2 = dakH * 0.92, top = dakH * 1.12;
      sh.moveTo(-bx, 0); sh.lineTo(-bx, h1); sh.quadraticCurveTo(-tx, h1, -tx, h2); sh.quadraticCurveTo(0, top + 0.12, tx, h2);
      sh.quadraticCurveTo(tx, h1, bx, h1); sh.lineTo(bx, 0); sh.lineTo(-bx, 0);
      var kg = schaduw(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false, curveSegments: 8 }), mat(b.muur)));
      kg.position.set(w / 2, hm, d - 0.1); g.add(kg);
      var rv = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 16), wit); rv.rotation.x = Math.PI / 2; rv.position.set(w / 2, hm + dakH * 0.62, d + 0.035); g.add(rv);
      var rb = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16), mat('#34495e')); rb.rotation.x = Math.PI / 2; rb.position.set(w / 2, hm + dakH * 0.62, d + 0.045); g.add(rb);
    }
    if (b.schoorsteen) { var sc = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 0.2), mat('#7a3b2a'))); sc.position.set(w * 0.32, hm + dakH * 0.75, d * 0.35); g.add(sc); g.userData.rook = { x: w * 0.32, y: hm + dakH * 0.75 + 0.3, z: d * 0.35 }; }
    if (b.bouw) bouwExtra(g, b, w, d, hm);
    g.userData.vorm = vorm;
    return g;
  }
  function bouwExtra(g, b, w, d, hm) {   // 678/311: wat een zelfgebouwd gebouw in 2D voor de deur heeft, nu ook in 3D
    var q, bruin = mat('#6b4a2a');
    if (b.soort === 'huis') {   // een hekje met een bloembak
      var hek = mat('#e8dcc4');
      for (q = 0; q < 6; q++) { var pl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.05), hek); pl.position.set(0.08 + q * 0.18, 0.09, d + 0.2); g.add(pl); }
      var lat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.04), hek); lat.position.set(0.53, 0.13, d + 0.2); g.add(lat);
      var bak = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.14), bruin)); bak.position.set(w - 0.4, 0.05, d + 0.16); g.add(bak);
      var bm = mat(b.bloem || '#e46fa6');
      for (q = 0; q < 4; q++) { var bl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), bm); bl.position.set(w - 0.6 + q * 0.13, 0.14, d + 0.16); g.add(bl); }
    } else if (b.soort === 'kantoor') {   // een bord met een kasboek, en een bankje
      var bord = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.26, 0.03), mat('#f4ecd8')); bord.position.set(w / 2, hm * 0.84, d + 0.02); g.add(bord);
      var boek = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.02), mat('#2f6b4a')); boek.position.set(w / 2, hm * 0.84, d + 0.045); g.add(boek);
      var zit = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.16), bruin)); zit.position.set(0.37, 0.18, d + 0.22); g.add(zit);
      [0.16, 0.58].forEach(function (x) { var poot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.05), bruin); poot.position.set(x, 0.08, d + 0.22); g.add(poot); });
    } else if (b.soort === 'pakhuis') {   // kisten voor de deur
      var kist = mat('#a7794a');
      for (q = 0; q < 3; q++) { var k = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.32), kist)); k.position.set(0.32 + q * 0.38, 0.15 + (q === 1 ? 0.3 : 0), d + 0.25 - (q === 1 ? 0.0 : 0)); g.add(k); }
    } else if (b.soort === 'winkel') {   // een kraampje met waren
      var tafel = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.3), bruin)); tafel.position.set(0.55, 0.3, d + 0.28); g.add(tafel);
      [0.25, 0.85].forEach(function (x) { var poot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), bruin); poot.position.set(x, 0.15, d + 0.28); g.add(poot); });
      ['#f2c935', '#d8343a', '#6fae3a', '#e07c24'].forEach(function (kl, i) { var v = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat(kl)); v.position.set(0.32 + i * 0.16, 0.39, d + 0.28); g.add(v); });
    }
    g.userData.bouwExtra = b.soort;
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
  // 678/305: rond in plaats van hoekig -- gladde bollen en zachte kegels, in vrolijk groen
  var stamGeo = new THREE.CylinderGeometry(0.07, 0.1, 0.5, 10), bolGeo = new THREE.SphereGeometry(1, 18, 14), kegGeo = new THREE.ConeGeometry(1, 1, 16);
  function boomModel(b) {
    var g = new THREE.Group(), st = schaduw(new THREE.Mesh(stamGeo, mat('#6b4a2a'))); st.position.y = 0.25; g.add(st);
    var t = b.tint || 0;
    if (b.den) {
      for (var l = 0; l < 3; l++) { var k = schaduw(new THREE.Mesh(kegGeo, mat(['#3e9a52', '#4cae5e', '#62c46e'][l]))); var rr = b.r * (1.05 - l * 0.25); k.scale.set(rr, 0.6, rr); k.position.y = 0.55 + l * 0.38; g.add(k); }
    } else {
      var kl = t > 0.66 ? '#e88fb0' : t > 0.5 ? '#7cc94a' : '#5cb84a', kl2 = t > 0.66 ? '#f4b6cc' : t > 0.5 ? '#a6e060' : '#86d35c';   // af en toe een bloesemboom
      var a = schaduw(new THREE.Mesh(bolGeo, mat(kl))); a.scale.setScalar(b.r * 0.95); a.position.y = 0.55 + b.r * 0.6; g.add(a);
      var c = schaduw(new THREE.Mesh(bolGeo, mat(kl2))); c.scale.setScalar(b.r * 0.6); c.position.set(-b.r * 0.35, 0.7 + b.r * 0.9, b.r * 0.2); g.add(c);
      var e = schaduw(new THREE.Mesh(bolGeo, mat(kl))); e.scale.setScalar(b.r * 0.55); e.position.set(b.r * 0.45, 0.55 + b.r * 0.5, -b.r * 0.1); g.add(e);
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
    // 678/291 (punt 4): de bemanning aan dek, elk op zijn plekje langs de reling met een hengel over de kant, en de kratten met
    // vangst in een rij midden op het dek -- dezelfde plekken als in 2D (tekenDek), omgerekend naar de maat van dit model
    var bem = 0;
    if (b.dek) {
      var pl = b.dek.pl, per = Math.ceil(pl / 2), X = function (x2) { return (x2 * 0.93 + 0.05) * m; }, Z = function (y2) { return y2 * 0.85 * m; }, top = 0.24 * m;
      for (var c = 0; c < pl; c++) { var cx = pl === 1 ? 0.25 : c * (0.52 / (pl - 1)), kr = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.08 * m, 0.05 * m, 0.07 * m), mat(c < b.dek.kratten ? '#9a6430' : '#6e5a44')));
        kr.position.set(X(cx), top + 0.025 * m, 0); g.add(kr);
        if (c < b.dek.kratten) { var vv = new THREE.Mesh(new THREE.CapsuleGeometry(0.012 * m, 0.04 * m, 3, 6), mat('#d8eef8')); vv.rotation.z = Math.PI / 2; vv.position.set(X(cx), top + 0.055 * m, 0); g.add(vv); } }
      for (var i = 0; i < pl; i++) {
        var kant = i % 2 ? 1 : -1, x2 = per === 1 ? 0.25 : 0.04 + Math.floor(i / 2) * (0.46 / (per - 1)), px = X(x2), pz = Z(kant * 0.165);
        if (i < b.dek.hengels) {   // de hengel steekt schuin over de reling
          var hg = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.42 * m, 4), mat('#5b3a1e')); hg.position.set(px + 0.03 * m, top + 0.22 * m, pz + kant * 0.16 * m); hg.rotation.x = kant * 0.95; g.add(hg); }
        if (i < b.dek.bemand) {
          var jas = ['#f2c230', '#ef8a2e', '#d2493c', '#3f78b5'][(i + (b.nr || 0)) % 4], pop = popModel({ jas: [jas, jas, '#e0b52a'], huid: ['#f1c9a5', '#d9a47c', '#8d5a3b', '#f3d6bd'][i % 4] });
          pop.scale.setScalar(0.3 * m); pop.position.set(px, top, pz); pop.rotation.y = kant > 0 ? 0 : Math.PI; g.add(pop); bem++;
        }
      }
    }
    var o = new THREE.Group(); o.add(g); o.userData.romp = g; o.userData.bemanning = bem; return o;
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

  // ---- 678/291: de viskraam (houten toonbank, ijs met vis, twee palen, een rood-wit gestreepte luifel) en de tafel van de verkoper ----
  var visKraamGeo = new THREE.CapsuleGeometry(0.04, 0.13, 4, 8);
  function kraamModel(d) {
    var g = new THREE.Group(), hout = mat('#7a5534'), donker = mat('#5a3a1e'), ijs = mat('#e8f3f8'), tafel = d.vorm === 'tafel';
    var bw = 0.9, bd = tafel ? 0.24 : 0.3, bh = tafel ? 0.32 : 0.36, bz = tafel ? 0 : 0.05;
    if (tafel) {   // een blad op vier poten
      var blad = schaduw(new THREE.Mesh(new THREE.BoxGeometry(bw, 0.05, bd), hout)); blad.position.set(0, bh, bz); g.add(blad);
      [-1, 1].forEach(function (kx) { [-1, 1].forEach(function (kz) { var poot = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.05, bh, 0.05), donker)); poot.position.set(kx * (bw / 2 - 0.05), bh / 2, bz + kz * (bd / 2 - 0.04)); g.add(poot); }); });
    } else {
      var bank = schaduw(new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), hout)); bank.position.set(0, bh / 2, bz); g.add(bank);
      var rand = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.02, 0.05, bd + 0.02), donker); rand.position.set(0, bh - 0.02, bz); g.add(rand);
    }
    // ijs met vis erop: twee bakken op de tafel, een lange laag op de kraam
    (tafel ? [-0.21, 0.21] : [0]).forEach(function (x) {
      var w = tafel ? 0.32 : 0.8, laag = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, bd - 0.06), tafel ? mat('#9fd0e8') : ijs); laag.position.set(x, bh + 0.05, bz); g.add(laag);
      for (var q = 0; q < (tafel ? 2 : 4); q++) { var v = new THREE.Mesh(visKraamGeo, mat(q % 2 ? '#b9d3df' : '#8fa6b8')); v.rotation.z = Math.PI / 2; v.rotation.y = 0.25 * (q % 2 ? 1 : -1);
        v.position.set(x - w / 2 + (q + 0.5) * w / (tafel ? 2 : 4), bh + 0.1, bz + (q % 2 ? 0.04 : -0.04)); g.add(v); }
    });
    if (!tafel) {   // twee palen achter en een luifel die naar voren afloopt, zes banen rood en wit, met een geschulpte rand
      [-0.43, 0.43].forEach(function (x) { var paal = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.08, 6), donker)); paal.position.set(x, 0.54, -0.16); g.add(paal); });
      var luifel = new THREE.Group(); luifel.position.set(0, 1.06, -0.18); luifel.rotation.x = 0.32;
      for (var b = 0; b < 6; b++) {
        var kl = mat(b % 2 ? '#f4f1ea' : '#c8322b'), baan = schaduw(new THREE.Mesh(new THREE.BoxGeometry(1.0 / 6, 0.025, 0.62), kl)); baan.position.set(-0.5 + (b + 0.5) / 6, 0, 0.31); luifel.add(baan);
        var schulp = new THREE.Mesh(new THREE.CylinderGeometry(1.0 / 12, 1.0 / 12, 0.02, 10, 1, false, 0, Math.PI), kl); schulp.rotation.x = Math.PI / 2; schulp.rotation.z = Math.PI; schulp.position.set(-0.5 + (b + 0.5) / 6, -0.01, 0.62); luifel.add(schulp);
      }
      g.add(luifel);
    }
    // zo groot dat de kraamvrouw (een poppetje op maat 1,4) erachter past en met haar hoofd onder de luifel blijft
    g.scale.setScalar(tafel ? 1.3 : 1.4); if (!tafel) g.position.z = 0.1;
    var o = new THREE.Group(); o.add(g); return o;
  }

  // ---- 678/291: het rookhok (planken, een puntdak met schoorsteen, een deur met vuur erachter als hij rookt, vis aan een stok) ----
  function rookhokModel(d) {
    var g = new THREE.Group(), hout = mat('#5a4630'), donker = mat('#2d2520');
    var hok = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.5), hout)); hok.position.y = 0.26; g.add(hok);
    for (var q = 0; q < 4; q++) { var lat = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.52, 0.01), mat('#3e3020')); lat.position.set(-0.21 + q * 0.14, 0.26, 0.255); g.add(lat); }
    var dak = schaduw(new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.34, 4), mat('#3f3a34'))); dak.position.y = 0.69; dak.rotation.y = Math.PI / 4; dak.scale.set(1, 1, 0.9); g.add(dak);
    var pijp = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), donker)); pijp.position.set(0.12, 0.8, 0); g.add(pijp);
    var deur = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.32, 0.01), donker); deur.position.set(0, 0.16, 0.256); g.add(deur);
    var vuur = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.012), d.vuur ? new THREE.MeshBasicMaterial({ color: 0xf08a2a }) : mat('#3a2a20')); vuur.position.set(0, 0.05, 0.262); g.add(vuur);
    var stok = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 5), donker); stok.rotation.z = Math.PI / 2; stok.position.set(0, 0.42, 0.28); g.add(stok);
    for (q = 0; q < 3; q++) { var v = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.1, 4, 8), mat('#c9a26a')); v.position.set(-0.14 + q * 0.14, 0.34, 0.28); g.add(v); }
    g.scale.setScalar(1.3);
    var o = new THREE.Group(); o.add(g); return o;
  }
  // ---- 678/291: de schraag van de timmerman, met een plank erop ----
  function schraagModel() {
    var g = new THREE.Group(), hout = mat('#7a5534');
    [-0.15, 0.15].forEach(function (x) { [-1, 1].forEach(function (k) { var poot = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.04), hout)); poot.position.set(x, 0.11, k * 0.07); poot.rotation.x = k * 0.25; g.add(poot); }); });
    var balk = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.07), hout)); balk.position.y = 0.23; g.add(balk);
    var plank = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.03, 0.16), mat('#c99a5b'))); plank.position.y = 0.27; g.add(plank);
    g.scale.setScalar(1.4);
    var o = new THREE.Group(); o.add(g); return o;
  }
  // ---- 678/291: het bord bij een boot: een paal, een bord en een bootje erop (de plekken van de bemanning blijven eronder) ----
  function bordModel() {
    var g = new THREE.Group();
    var paal = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.06), mat('#6b4a2a'))); paal.position.y = 0.5; g.add(paal);
    var bord = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.04), mat('#f4ecd8'))); bord.position.set(0, 1.08, 0.03); g.add(bord);
    var rompV = new THREE.Shape(); rompV.moveTo(-0.3, 0); rompV.lineTo(0.3, 0); rompV.lineTo(0.2, -0.08); rompV.lineTo(-0.2, -0.08); rompV.closePath();
    var romp = new THREE.Mesh(new THREE.ExtrudeGeometry(rompV, { depth: 0.03, bevelEnabled: false }), mat('#2f5d7a')); romp.position.set(0, 1.0, 0.05); g.add(romp);
    var zeilV = new THREE.Shape(); zeilV.moveTo(0, 0); zeilV.lineTo(0.2, 0); zeilV.lineTo(0, 0.2); zeilV.closePath();
    var zeil = new THREE.Mesh(new THREE.ExtrudeGeometry(zeilV, { depth: 0.03, bevelEnabled: false }), mat('#2f5d7a')); zeil.position.set(0, 1.02, 0.05); g.add(zeil);
    var o = new THREE.Group(); o.add(g); return o;
  }

  // ---- 678/291: de steiger van de fuiker (planken op palen) en een fuik (drie hoepels met net, half in het water, en een paaltje met een rode kop) ----
  function steigerModel(d) {
    var g = new THREE.Group(), hout = mat('#7a5534'), b = d.b || 0.4, dd = d.d || 0.4;
    var dek = schaduw(new THREE.Mesh(new THREE.BoxGeometry(b, 0.05, dd), hout)); dek.position.y = 0.1; g.add(dek);
    for (var q = 0; q < Math.max(2, Math.round(Math.max(b, dd) / 0.12)); q++) { var lat = new THREE.Mesh(new THREE.BoxGeometry(b > dd ? 0.01 : b, 0.052, b > dd ? dd : 0.01), mat('#5a3a1e'));
      if (b > dd) lat.position.set(-b / 2 + q * 0.12, 0.1, 0); else lat.position.set(0, 0.1, -dd / 2 + q * 0.12); g.add(lat); }
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (k) { var paal = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 6), mat('#5a3a1e'))); paal.position.set(k[0] * (b / 2 - 0.03), 0, k[1] * (dd / 2 - 0.03)); g.add(paal); });
    var o = new THREE.Group(); o.add(g); return o;
  }
  var hoepelGeo = [0, 1, 2].map(function (h) { return new THREE.TorusGeometry(0.12 - h * 0.025, 0.008, 5, 18); });
  function fuikModel() {
    var g = new THREE.Group(), touw = mat('#3c2d1e');
    for (var h = 0; h < 3; h++) { var r = new THREE.Mesh(hoepelGeo[h], touw); r.rotation.y = Math.PI / 2; r.position.set((h - 1) * 0.14, 0, 0); g.add(r); }
    var net = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.115, 0.3, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0x3c2d1e, transparent: true, opacity: 0.3, side: THREE.DoubleSide }));
    net.rotation.z = Math.PI / 2; g.add(net);
    var paal = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6), mat('#5a3a1e'))); paal.position.set(-0.24, 0.12, 0); g.add(paal);
    var kop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), mat('#c8322b')); kop.position.set(-0.24, 0.35, 0); g.add(kop);
    g.scale.setScalar(1.3);
    var o = new THREE.Group(); o.add(g); return o;
  }

  // ---- 678/291: de sluis (twee stenen hoofden, twee paar houten deuren die opengaan, een loopplank erover) ----
  function sluisModel(d) {
    var g = new THREE.Group(), steen = mat('#6b6560'), hout = mat('#5a3a1e');
    [-0.9, 0.9].forEach(function (x) { var hd = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 1.2), steen)); hd.position.set(x, 0.1, 0); g.add(hd); });
    [-0.45, 0.45].forEach(function (z) {
      [-1, 1].forEach(function (k) {   // een deur draait om zijn scharnier bij het hoofd; open = schuin naar binnen
        var sch = new THREE.Group(); sch.position.set(k * 0.85, 0, -z); sch.rotation.y = d.open ? k * 1.0 : 0;
        var deur = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.32, 0.07), hout)); deur.position.set(-k * 0.425, 0.08, 0); sch.add(deur); g.add(sch);
      });
      var plank = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.03, 0.1), mat('#8a6a43')); plank.position.set(0, 0.36, -z + 0.08); g.add(plank);
    });
    var o = new THREE.Group(); o.add(g); return o;
  }
  // ---- 678/291: mast, zeil en wimpel op een boot die zelf al een model is (de jachten bij de sluis: wit; de haringbuis: bruin) ----
  function tuigModel(d) {
    var g = new THREE.Group(), buis = d.zeil === 'buis', h = buis ? 1.3 : 0.8;
    var mast = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, h, 6), mat('#3b2a1a'))); mast.position.y = h / 2 + 0.15; g.add(mast);
    var v = new THREE.Shape(); v.moveTo(0, 0.2); v.lineTo(0, h * 0.95); if (buis) v.quadraticCurveTo(-0.55, h * 0.55, -0.5, 0.2); else v.lineTo(-0.32, 0.25); v.closePath();
    var zeil = schaduw(new THREE.Mesh(new THREE.ShapeGeometry(v), new THREE.MeshLambertMaterial({ color: buis ? 0x8a4a26 : 0xffffff, side: THREE.DoubleSide }))); zeil.position.set(-0.03, 0.1, 0); g.add(zeil);
    var wimpel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.01), mat(d.wimpel || '#f4f1ea')); wimpel.position.set(0.09, h + 0.15, 0); g.add(wimpel);
    var o = new THREE.Group(); o.add(g); return o;
  }

  // ---- 678/291: de vaste delen van een station in een keten (de vakman is al een poppetje; wat beweegt blijft 2D) ----
  function doos(g, b, h, d, kleur, x, y, z) { var m = schaduw(new THREE.Mesh(new THREE.BoxGeometry(b, h, d), mat(kleur))); m.position.set(x || 0, (y || 0) + h / 2, z || 0); g.add(m); return m; }
  function ton(g, r1, r2, h, kleur, x, y, z) { var m = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 18), mat(kleur))); m.position.set(x || 0, (y || 0) + h / 2, z || 0); g.add(m); return m; }
  function tafel(g, b, d, h, blad, poot, x, z) {
    doos(g, b, 0.05, d, blad, x, h - 0.05, z);
    [-1, 1].forEach(function (kx) { [-1, 1].forEach(function (kz) { doos(g, 0.05, h - 0.05, 0.05, poot, (x || 0) + kx * (b / 2 - 0.05), 0, (z || 0) + kz * (d / 2 - 0.05)); }); });
  }
  function werkhuis(g, d) {   // een klein gebouw: muren, een puntdak, een deur aan de voorkant
    var b = 1.0, diep = 0.62, hm = 0.62, z0 = -0.12;
    doos(g, b, hm, diep, d.muur, 0, 0, z0);
    var v = new THREE.Shape(); v.moveTo(-b / 2 - 0.07, 0); v.lineTo(b / 2 + 0.07, 0); v.lineTo(0, 0.42); v.closePath();
    var dak = schaduw(new THREE.Mesh(new THREE.ExtrudeGeometry(v, { depth: diep + 0.12, bevelEnabled: false }), mat(d.dak))); dak.position.set(0, hm, z0 - diep / 2 - 0.06); g.add(dak);
    doos(g, 0.28, 0.42, 0.02, d.deur, 0, 0, z0 + diep / 2 + 0.005);
  }
  function stationModel(d) {
    var g = new THREE.Group(), hout = '#7a5534', sid = d.sid;
    if (sid === 'sorteer') { tafel(g, 0.9, 0.3, 0.42, hout, '#5a3a1e', 0, -0.05); ['#3f78b5', '#4f9a5a', '#d2493c'].forEach(function (c, q) { doos(g, 0.24, 0.16, 0.2, c, -0.3 + q * 0.3, 0, 0.25); }); }
    else if (sid === 'spoel') { ton(g, 0.25, 0.22, 0.24, '#8fa3b0', 0.2, 0, 0.05); var w = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.01, 18), mat('#5fb2e0')); w.position.set(0.2, 0.22, 0.05); g.add(w); }
    else if (sid === 'fileer') { tafel(g, 0.9, 0.34, 0.44, '#d9dde0', hout, 0, -0.02); doos(g, 0.4, 0.02, 0.2, '#e9d2a8', 0.25, 0.44, -0.02); }
    else if (sid === 'ijs') { for (var q = 0; q < 5; q++) doos(g, 0.15, 0.14, 0.15, q % 2 ? '#d8f1ff' : '#bfe6fb', -0.37 + (q % 3) * 0.16, Math.floor(q / 3) * 0.14, 0.02); }
    else if (sid === 'inpak') { for (var n = 0; n < (d.n || 0); n++) doos(g, 0.16, 0.14, 0.16, n % 2 ? '#c99a5b' : '#b8884c', -0.37 + (n % 3) * 0.17, Math.floor(n / 3) * 0.14, 0.05);
      if (d.tafel) tafel(g, 0.42, 0.26, 0.4, hout, '#5a3a1e', 0.09, -0.25); }
    else if (sid === 'koelcel' || sid === 'pakhuis' || sid === 'bak') {
      werkhuis(g, d);
      if (sid === 'bak') { var oven = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16, 0, Math.PI), d.vuur ? new THREE.MeshBasicMaterial({ color: 0xf08a2a }) : mat('#5a3a2a')); oven.position.set(0, 0.02, 0.2); g.add(oven);
        doos(g, 0.1, 0.3, 0.1, '#6b3b2b', 0.3, 0.75, -0.12); }
      if (sid === 'koelcel') { var vlok = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), mat('#3f78b5')); vlok.position.set(0.3, 0.45, 0.2); g.add(vlok); }
    }
    else if (sid === 'melk') { ton(g, 0.08, 0.08, 0.02, hout, -0.3, 0.12, -0.02); doos(g, 0.03, 0.12, 0.03, hout, -0.34, 0, -0.02); doos(g, 0.03, 0.12, 0.03, hout, -0.26, 0, -0.02);
      ton(g, 0.07, 0.05, 0.14, '#c9cfd3', -0.05, 0, -0.02); var melk = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.01, 14), mat('#ffffff')); melk.position.set(-0.05, 0.12, -0.02); g.add(melk); }
    else if (sid === 'koeler') { doos(g, 0.04, 0.14, 0.04, '#8e979d', -0.28, 0, 0); doos(g, 0.04, 0.14, 0.04, '#8e979d', 0.04, 0, 0); ton(g, 0.22, 0.22, 0.48, '#c0c8ce', -0.12, 0.12, 0);
      var ster = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), mat('#3f78b5')); ster.position.set(-0.12, 0.4, 0.22); g.add(ster); }
    else if (sid === 'kaas') { ton(g, 0.27, 0.24, 0.2, '#9b6b3a', 0.15, 0, -0.02); var wr = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.01, 18), mat('#f7f1dc')); wr.position.set(0.15, 0.19, -0.02); g.add(wr);
      for (var kv = 0; kv < 3; kv++) doos(g, 0.08, 0.07, 0.08, '#d8d2c0', -0.44 + kv * 0.1, 0, 0.21); }
    else if (sid === 'wagen') { doos(g, 0.06, 0.72, 0.06, '#6b4a2a', 0, 0, 0); doos(g, 0.6, 0.3, 0.04, '#2f5d7a', 0, 0.68, 0.03); doos(g, 0.26, 0.14, 0.01, '#ffffff', -0.07, 0.76, 0.055); doos(g, 0.1, 0.1, 0.01, '#ffffff', 0.13, 0.78, 0.055);
      [-0.12, 0.12].forEach(function (x) { var wiel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 12), mat('#2f2f2f')); wiel.rotation.x = Math.PI / 2; wiel.position.set(x, 0.73, 0.06); g.add(wiel); }); }
    g.scale.setScalar(1.25);
    var o = new THREE.Group(); o.add(g); return o;
  }

  // ---- 678/291 (punt 5): het handelsschip -- een koopvaarder met drie masten en twee bolle zeilen per mast, lading en een achterkasteel ----
  function schipModel() {
    var g = new THREE.Group(), L = 2.4, Bw = 0.85;
    var vorm = new THREE.Shape(); vorm.moveTo(-L / 2, -Bw / 2); vorm.lineTo(L / 2 - 0.6, -Bw / 2); vorm.quadraticCurveTo(L / 2 + 0.1, 0, L / 2 - 0.6, Bw / 2); vorm.lineTo(-L / 2, Bw / 2); vorm.closePath();
    var romp = schaduw(new THREE.Mesh(new THREE.ExtrudeGeometry(vorm, { depth: 0.36, bevelEnabled: false }), mat('#5a3a1e'))); romp.rotation.x = -Math.PI / 2; romp.position.y = -0.08; g.add(romp);
    var dek = new THREE.Mesh(new THREE.ExtrudeGeometry(vorm, { depth: 0.02, bevelEnabled: false }), mat('#c9a26a')); dek.rotation.x = -Math.PI / 2; dek.position.y = 0.27; dek.scale.set(0.93, 0.86, 1); g.add(dek);
    var goud = new THREE.Mesh(new THREE.ExtrudeGeometry(vorm, { depth: 0.03, bevelEnabled: false }), mat('#f2b632')); goud.rotation.x = -Math.PI / 2; goud.position.y = 0.2; goud.scale.set(1.005, 1.02, 1); g.add(goud);
    var kast = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, Bw * 0.86), mat('#7a4f26'))); kast.position.set(-L / 2 + 0.25, 0.43, 0); g.add(kast);   // het achterkasteel
    var ruit = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.1, 0.5), mat('#f2b632')); ruit.position.set(-L / 2 + 0.05, 0.45, 0); g.add(ruit);
    [[-0.2, 0.05], [0.25, -0.12], [0.5, 0.12]].forEach(function (k) { var kist = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), mat('#8a5a2b'))); kist.position.set(k[0], 0.36, k[1]); g.add(kist); });   // lading
    [-0.55, 0, 0.55].forEach(function (mx, n) {
      var h = n === 1 ? 2.0 : 1.6, mast = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, h, 6), mat('#3b2a1a'))); mast.position.set(mx, 0.28 + h / 2, 0); g.add(mast);
      for (var z = 0; z < 2; z++) {   // een bol zeil: een gebogen vlak dwars op het schip
        var zb = 0.42 - z * 0.06, zh = 0.5, zeil = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(zb * 1.6, zb * 1.6, zh, 12, 1, true, Math.PI / 2 - 0.55, 1.1), new THREE.MeshLambertMaterial({ color: z ? 0xf4ecd8 : 0xefe6cf, side: THREE.DoubleSide })));
        zeil.position.set(mx - zb * 1.6 + 0.12, 0.28 + h - 0.45 - z * 0.62, 0); g.add(zeil);
        var ra = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, zb * 2.1, 5), mat('#3b2a1a')); ra.rotation.x = Math.PI / 2; ra.position.set(mx + 0.06, 0.28 + h - 0.2 - z * 0.62, 0); g.add(ra);
      }
      if (n === 1) { var vl = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.16), new THREE.MeshLambertMaterial({ color: 0xc8322b, side: THREE.DoubleSide })); vl.position.set(mx + 0.16, 0.28 + h - 0.08, 0); g.add(vl); }
    });
    var o = new THREE.Group(); o.add(g); o.userData.romp = g; return o;
  }
  // ---- 678/291 (punt 5): een vrachtschip uit een van de zeven havens: romp in de kleur van de haven, een witte brug, een mast met wimpel ----
  function vrachtschipModel(d) {
    var g = new THREE.Group(), L = 2.0, Bw = 0.66;
    var vorm = new THREE.Shape(); vorm.moveTo(-L / 2, -Bw / 2); vorm.lineTo(L / 2 - 0.4, -Bw / 2); vorm.quadraticCurveTo(L / 2, 0, L / 2 - 0.4, Bw / 2); vorm.lineTo(-L / 2, Bw / 2); vorm.closePath();
    var romp = schaduw(new THREE.Mesh(new THREE.ExtrudeGeometry(vorm, { depth: 0.32, bevelEnabled: false }), mat(d.kleur || '#1f4e79'))); romp.rotation.x = -Math.PI / 2; romp.position.y = -0.07; g.add(romp);
    var dek = new THREE.Mesh(new THREE.ExtrudeGeometry(vorm, { depth: 0.02, bevelEnabled: false }), mat('#8a8f93')); dek.rotation.x = -Math.PI / 2; dek.position.y = 0.24; dek.scale.set(0.94, 0.86, 1); g.add(dek);
    var brug = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.36, Bw * 0.8), mat('#f4f1ea'))); brug.position.set(-0.45, 0.43, 0); g.add(brug);
    [-1, 1].forEach(function (k) { var r = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.01), mat('#9fd6ea')); r.position.set(-0.45, 0.5, k * Bw * 0.4 + k * 0.006); g.add(r); });
    var mast = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.9, 6), mat('#3b2a1a'))); mast.position.set(0.3, 0.7, 0); g.add(mast);
    var wimpel = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.01), mat('#e0ae20')); wimpel.position.set(0.45, 1.07, 0); g.add(wimpel);
    [0.15, 0.5].forEach(function (x) { var c = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.4), mat(x > 0.3 ? '#c8322b' : '#2f7a3a'))); c.position.set(x, 0.35, 0); g.add(c); });   // containers
    g.scale.setScalar(d.maat || 1);
    var o = new THREE.Group(); o.add(g); o.userData.romp = g; return o;
  }

  // ---- 678/291 (punt 6): de wagens van de ketens: een koelwagen (vis), een melkwagen (zuivel), of een broodkar met een paard (graan) ----
  function wagenModel(d) {
    var g = new THREE.Group(), wielen = [], kleur = { vis: '#eef2f5', zuivel: '#f4f4f0', graan: '#9b6b3a' }[d.keten] || '#eeeeee', cab = { vis: '#2f6fb0', zuivel: '#c0392b', graan: '#6b4422' }[d.keten] || '#2f6fb0';
    function wiel(x, z, r) { var w = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.06, 14), mat('#1c1c1c'))); w.rotation.x = Math.PI / 2; w.position.set(x, r, z);
      var naaf = new THREE.Mesh(new THREE.BoxGeometry(r * 1.6, r * 0.25, 0.065), mat('#8a8a8a')); w.add(naaf); g.add(w); wielen.push(w); }
    if (d.keten === 'graan') {   // de kar met een bolle huif, de voerman op de bok, en het paard ervoor
      doos(g, 0.8, 0.3, 0.5, kleur, -0.12, 0.14, 0);
      var huif = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.78, 12, 1, false, 0, Math.PI), mat('#e8d6a8'))); huif.rotation.z = Math.PI / 2; huif.rotation.y = Math.PI / 2; huif.position.set(-0.12, 0.44, 0); g.add(huif);
      doos(g, 0.12, 0.14, 0.3, '#4f9a5a', 0.33, 0.44, 0);
      var voerman = popModel({ jas: ['#4f9a5a', '#4f9a5a', '#6b4422'] }); voerman.scale.setScalar(0.3); voerman.position.set(0.33, 0.44, 0); voerman.rotation.y = Math.PI / 2; g.add(voerman);
      wiel(-0.3, 0.29, 0.13); wiel(-0.3, -0.29, 0.13); wiel(0.12, 0.29, 0.13); wiel(0.12, -0.29, 0.13);
      var paard = new THREE.Group(); paard.position.set(0.75, 0, 0); g.add(paard); var bruin = mat('#5b3a20');
      var lijf = schaduw(new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.3, 6, 10), bruin)); lijf.rotation.z = Math.PI / 2; lijf.position.y = 0.36; paard.add(lijf);
      var nek = schaduw(new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.16, 4, 8), bruin)); nek.position.set(0.2, 0.5, 0); nek.rotation.z = -0.6; paard.add(nek);
      var kop = schaduw(new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.12, 4, 8), bruin)); kop.position.set(0.3, 0.58, 0); kop.rotation.z = Math.PI / 2 - 0.4; paard.add(kop);
      var benen = []; [[-0.14, 0.06], [-0.14, -0.06], [0.14, 0.06], [0.14, -0.06]].forEach(function (b) { var been = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 6), bruin)); been.position.set(b[0], 0.14, b[1]); paard.add(been); benen.push(been); });
      g.userData.benen = benen;
    } else {   // een vrachtwagen: de laadbak in de kleur van de keten, de cabine ervoor, met ramen en lampen
      var lang = 1.3;
      var bak = doos(g, lang * 0.7, 0.5, 0.52, kleur, -lang * 0.15, 0.12, 0);
      if (d.keten === 'vis') { var vlok = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), mat('#3f78b5')); vlok.position.set(-lang * 0.15, 0.4, 0.27); g.add(vlok); var vlok2 = vlok.clone(); vlok2.position.z = -0.27; g.add(vlok2); }
      else { doos(g, lang * 0.7 + 0.01, 0.06, 0.53, cab, -lang * 0.15, 0.4, 0); }
      doos(g, 0.32, 0.38, 0.5, cab, lang * 0.36, 0.12, 0);
      doos(g, 0.01, 0.14, 0.4, '#bfe3f5', lang * 0.36 + 0.165, 0.33, 0);
      [-1, 1].forEach(function (k) { doos(g, 0.18, 0.12, 0.01, '#bfe3f5', lang * 0.38, 0.32, k * 0.255); var l = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.05, 0.06), new THREE.MeshBasicMaterial({ color: 0xffe9a8 })); l.position.set(lang * 0.36 + 0.166, 0.18, k * 0.18); g.add(l); });
      var bestuurder = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat('#f1c9a5')); bestuurder.position.set(lang * 0.38, 0.38, 0.08); g.add(bestuurder);
      [-lang * 0.4, -lang * 0.18, lang * 0.36].forEach(function (x) { wiel(x, 0.27, 0.1); wiel(x, -0.27, 0.1); });
    }
    g.userData.wielen = wielen;
    var o = new THREE.Group(); o.add(g); return o;
  }

  // ---- 678/292 (punt 7): de bedrijven, hun voertuigen, de koe, en wat het echte dorp laat zien (sluisdeuren, trein, wegwijzers, velden) ----
  function bedrijfModel(d) {   // een gebouwtje met een dak in de kleur van het bedrijf, een band eronder, en het teken op een bordje naast de deur
    var g = new THREE.Group(), k = d.kleur || '#7a7a7a';
    werkhuis(g, { muur: '#e8dcc4', dak: k, deur: '#5a4030' });
    doos(g, 1.01, 0.07, 0.63, k, 0, 0.55, -0.12);
    if (d.ik) {
      var t = tex('ik|' + k + '|' + d.ik, 64, 64, function (c, W, H) { c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, W, H); c.strokeStyle = k; c.lineWidth = 7; c.strokeRect(3, 3, W - 6, H - 6);
        c.font = '38px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(d.ik, W / 2, H / 2 + 2); });
      var bord = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshLambertMaterial({ map: t })); bord.position.set(-0.3, 0.34, 0.195); g.add(bord);
    }
    var o = new THREE.Group(); o.add(g); return o;
  }
  function voertuigModel(d) {   // trekker, combine, mesttank of bestelwagen; de neus wijst naar +x, de bestuurder zit achter glas
    var g = new THREE.Group(), wielen = [], k = d.kleur || '#3f8a3a', glas = mat('#bfe3f5', { transparent: true, opacity: 0.55 });
    function wiel(x, z, r, br) { var w = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(r, r, br || 0.08, 16), mat('#1c1c1c'))); w.rotation.x = Math.PI / 2; w.position.set(x, r, z);
      var naaf = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.45, (br || 0.08) + 0.01, 10), mat(d.vorm === 'wagen' ? '#9a9a9a' : '#e0b030')); w.add(naaf); g.add(w); wielen.push(w); }
    function cabine(x, y, b, h, dp) { doos(g, b, 0.04, dp, k, x, y + h, 0); var ruit = new THREE.Mesh(new THREE.BoxGeometry(b, h, dp), glas); ruit.position.set(x, y + h / 2, 0); g.add(ruit);
      var hoofd = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mat('#f1c9a5')); hoofd.position.set(x, y + h * 0.55, 0); g.add(hoofd);
      var pet = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 10), mat('#2f4a6b')); pet.position.set(x, y + h * 0.55 + 0.05, 0); g.add(pet); }
    if (d.vorm === 'trekker') {
      doos(g, 0.4, 0.2, 0.28, k, 0.12, 0.14, 0); doos(g, 0.32, 0.16, 0.36, k, -0.2, 0.16, 0); cabine(-0.2, 0.32, 0.3, 0.24, 0.34);
      var pijp = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 6), mat('#2a2a2a')); pijp.position.set(0.26, 0.47, 0.08); g.add(pijp);
      wiel(-0.2, 0.22, 0.17, 0.1); wiel(-0.2, -0.22, 0.17, 0.1); wiel(0.24, 0.17, 0.1); wiel(0.24, -0.17, 0.1);
    } else if (d.vorm === 'combine') {
      doos(g, 0.56, 0.34, 0.44, k, -0.08, 0.12, 0); cabine(0.12, 0.46, 0.22, 0.2, 0.3);
      doos(g, 0.12, 0.08, 0.8, '#8a6a2a', 0.38, 0.06, 0);
      var haspel = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.78, 8), mat('#e0b030'))); haspel.rotation.x = Math.PI / 2; haspel.position.set(0.44, 0.2, 0); g.add(haspel); wielen.push(haspel);
      wiel(0.06, 0.24, 0.15, 0.1); wiel(0.06, -0.24, 0.15, 0.1); wiel(-0.3, 0.2, 0.1); wiel(-0.3, -0.2, 0.1);
    } else if (d.vorm === 'tank') {
      doos(g, 0.3, 0.16, 0.26, k, 0.2, 0.12, 0); cabine(0.2, 0.28, 0.2, 0.18, 0.24);
      var tank = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 16), mat('#6b5a3a'))); tank.rotation.z = Math.PI / 2; tank.position.set(-0.22, 0.25, 0); g.add(tank);
      wiel(-0.24, 0.16, 0.09); wiel(-0.24, -0.16, 0.09); wiel(0.08, 0.17, 0.12); wiel(0.08, -0.17, 0.12);
    } else {
      doos(g, 0.6, 0.34, 0.38, k, -0.1, 0.1, 0); doos(g, 0.6, 0.04, 0.385, '#ffffff', -0.1, 0.3, 0);
      doos(g, 0.24, 0.14, 0.38, k, 0.32, 0.1, 0); cabine(0.32, 0.24, 0.22, 0.16, 0.36);
      wiel(-0.26, 0.2, 0.08); wiel(-0.26, -0.2, 0.08); wiel(0.28, 0.2, 0.08); wiel(0.28, -0.2, 0.08);
      if (k === '#c8322b') { var zw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.1), new THREE.MeshBasicMaterial({ color: 0x5fb2ff })); zw.position.set(0.3, 0.46, 0); g.add(zw); g.userData.zwaai = zw; }
    }
    g.userData.wielen = wielen; g.scale.setScalar(1.15);
    var o = new THREE.Group(); o.add(g); return o;
  }
  function koeModel(d) {   // zwartbont, met uier, hoorntjes en een staart
    var g = new THREE.Group(), wit = mat('#f4f1ea'), zwart = mat('#1d1d1f'), nr = d.nr || 0;
    var lijf = schaduw(new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.34, 6, 12), wit)); lijf.rotation.z = Math.PI / 2; lijf.position.y = 0.36; g.add(lijf);
    for (var v = 0; v < 5; v++) { var h = (nr * 7 + v * 13) % 17, r = 0.06 + (h % 4) * 0.012, a = h * 0.9, x = -0.22 + v * 0.11;
      var vlek = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), zwart); vlek.scale.set(1, 1, 0.5);
      vlek.position.set(x, 0.36 + Math.sin(a) * (0.15 - r * 0.45), Math.cos(a) * (0.15 - r * 0.45)); vlek.lookAt(x, 0.36, 0); g.add(vlek); }
    [[0.17, 0.08], [0.17, -0.08], [-0.17, 0.08], [-0.17, -0.08]].forEach(function (b) { doos(g, 0.06, 0.2, 0.06, '#e9e4da', b[0], 0.03, b[1]); doos(g, 0.065, 0.04, 0.065, '#2a2a2a', b[0], 0, b[1]); });
    var uier = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat('#f2b5b5')); uier.position.set(-0.06, 0.22, 0); g.add(uier);
    var kop = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.15), zwart)); kop.position.set(0.37, 0.44, 0); kop.rotation.z = -0.3; g.add(kop);
    var bles = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.04), wit); bles.position.set(0.38, 0.45, 0); bles.rotation.z = -0.3; g.add(bles);
    var snuit = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.13), mat('#e8b6a8')); snuit.position.set(0.46, 0.39, 0); g.add(snuit);
    [-1, 1].forEach(function (k) { var hoorn = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.07, 6), mat('#e8e0c8')); hoorn.position.set(0.34, 0.54, k * 0.06); hoorn.rotation.x = k * 0.5; g.add(hoorn);
      var oor = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.06), zwart); oor.position.set(0.33, 0.48, k * 0.1); g.add(oor); });
    var staart = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 5), zwart); staart.position.set(-0.33, 0.28, 0); staart.rotation.z = 0.15; g.add(staart);
    var kwast = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), zwart); kwast.position.set(-0.345, 0.17, 0); g.add(kwast);
    g.userData.staart = staart; g.scale.setScalar(1.25);
    var o = new THREE.Group(); o.add(g); return o;
  }
  function treinModel() {   // het boemeltreintje: een blauwe kop en een gele wagen, met ramen, een streep en draaistellen
    var g = new THREE.Group();
    [[1.1, '#1f4f9a', '#e6d34a'], [-1.1, '#e6d34a', '#1f4f9a']].forEach(function (w, n) {
      doos(g, 2.0, 0.62, 0.68, w[1], w[0], 0.16, 0); doos(g, 2.01, 0.08, 0.69, w[2], w[0], 0.3, 0); doos(g, 1.96, 0.06, 0.64, '#d8d8d8', w[0], 0.78, 0);
      [-1, 1].forEach(function (k) { for (var r = 0; r < 4; r++) doos(g, 0.3, 0.2, 0.01, '#cfe6f5', w[0] - 0.69 + r * 0.46, 0.46, k * 0.345); });
      [-0.65, 0.65].forEach(function (x) { doos(g, 0.4, 0.14, 0.56, '#2a2a2a', w[0] + x, 0.02, 0); });
      if (n === 0) { doos(g, 0.01, 0.22, 0.5, '#cfe6f5', 2.105, 0.46, 0); [-1, 1].forEach(function (k) { var l = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.06, 0.08), new THREE.MeshBasicMaterial({ color: 0xfff3b0 })); l.position.set(2.11, 0.26, k * 0.22); g.add(l); }); }
    });
    var o = new THREE.Group(); o.add(g); return o;
  }
  function sluisdeurModel(d) {   // twee paar puntdeuren van de Johan Frisosluis; open = tegen de wand gedraaid, en dan vaart er een jacht door
    var g = new THREE.Group(), hout = mat('#6b5236'), steen = mat('#4a3a2a');
    [-0.82, 0.82].forEach(function (x) {
      [-1, 1].forEach(function (k) {
        var sch = new THREE.Group(); sch.position.set(x, 0, k * 1.05); sch.rotation.y = d.open ? -k * 1.35 * (x < 0 ? -1 : 1) : 0; g.add(sch);
        var deur = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 1.05), hout)); deur.position.set(0, 0.06, -k * 0.525); sch.add(deur);
        var balk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 1.05), steen); balk.position.set(0, 0.29, -k * 0.525); sch.add(balk);
      });
      var lamp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: d.open ? 0x4fd06a : 0xe8d44d })); lamp.position.set(x, 0.38, 1.12); g.add(lamp);
    });
    if (d.open) { var romp = schaduw(new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.5, 4, 10), mat('#ffffff'))); romp.rotation.z = Math.PI / 2; romp.scale.set(1, 1, 0.9); romp.position.set(0, 0.06, 0); g.add(romp);
      doos(g, 0.28, 0.2, 0.22, '#c8322b', -0.05, 0.14, 0); }
    var o = new THREE.Group(); o.add(g); return o;
  }
  function wegwijzerModel(d) {   // een paal met een wit bord, rode rand, de plaatsnaam en de pijl
    var g = new THREE.Group(), PIJL = { oost: '→', west: '←', noord: '↑', zuid: '↓' };
    var paal = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.25, 8), mat('#6b5236'))); paal.position.y = 0.62; g.add(paal);
    var t = tex('ww|' + d.naam + '|' + d.pijl, 256, 84, function (c, W, H) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.strokeStyle = '#b01e1e'; c.lineWidth = 9; c.strokeRect(6, 6, W - 12, H - 12);
      c.fillStyle = '#b01e1e'; c.font = '700 34px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((d.naam || '') + ' ' + (PIJL[d.pijl] || ''), W / 2, H / 2 + 2); });
    var bord = schaduw(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.42, 0.04), [mat('#ffffff'), mat('#ffffff'), mat('#ffffff'), mat('#ffffff'), new THREE.MeshLambertMaterial({ map: t }), new THREE.MeshLambertMaterial({ map: t })]));
    bord.position.set(0, 1.05, 0.05); g.add(bord);
    var o = new THREE.Group(); o.add(g); return o;
  }
  function veldModel(d) {   // plat op de grond: de landingsbaan, het voetbalveld (met doelen), de ijsbaan, of de voren op de akker
    var g = new THREE.Group(), b = d.b || 1, dp = d.d || 1, px = 24;
    var t = tex('veld|' + d.vorm + '|' + b + '|' + dp + '|' + (d.rijen || 0), Math.round(b * px), Math.round(dp * px), function (c, W, H) {
      if (d.vorm === 'voetbal') { for (var q = 0; q < 9; q++) { c.fillStyle = q % 2 ? '#4aa04a' : '#52aa52'; c.fillRect(q * W / 9, 0, W / 9 + 1, H); }
        c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.strokeRect(5, 5, W - 10, H - 10); c.beginPath(); c.moveTo(W / 2, 5); c.lineTo(W / 2, H - 5); c.stroke();
        c.beginPath(); c.arc(W / 2, H / 2, 0.6 * px, 0, 7); c.stroke(); c.strokeRect(5, H / 2 - 0.6 * px, 0.3 * px, 1.2 * px); c.strokeRect(W - 5 - 0.3 * px, H / 2 - 0.6 * px, 0.3 * px, 1.2 * px); }
      else if (d.vorm === 'baan') { c.fillStyle = '#5a5f66'; c.fillRect(0, 0, W, H); c.fillStyle = '#e8e8e8'; for (var x = px; x < W - px; x += 1.6 * px) c.fillRect(x, H / 2 - 1, 0.8 * px, 2);
        c.fillStyle = '#f2c230'; c.fillRect(0.2 * px, 1, 0.1 * px, H - 2); c.fillRect(W - 0.3 * px, 1, 0.1 * px, H - 2); }
      else if (d.vorm === 'ijs') { c.fillStyle = '#d8f1ff'; c.beginPath(); c.ellipse(W / 2, H / 2, W / 2 - 2, H / 2 - 2, 0, 0, 7); c.fill(); c.strokeStyle = '#9fd0ee'; c.lineWidth = 3; c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1; for (var r = 0; r < 5; r++) { c.beginPath(); c.ellipse(W / 2, H / 2, W * (0.38 - r * 0.02), H * (0.34 - r * 0.025), 0, r, r + 2); c.stroke(); } }
      else { c.fillStyle = 'rgba(90,60,30,.45)'; for (var i = 0; i < (d.rijen || 0); i++) c.fillRect(0, (i + 0.22) * px, W, 0.16 * px); }
    });
    var vlak = new THREE.Mesh(new THREE.PlaneGeometry(b, dp), new THREE.MeshLambertMaterial({ map: t, transparent: d.vorm === 'ijs' || d.vorm === 'akker', depthWrite: !(d.vorm === 'ijs' || d.vorm === 'akker') }));
    vlak.rotation.x = -Math.PI / 2; vlak.position.y = 0.03; vlak.receiveShadow = true; vlak.renderOrder = 2; g.add(vlak);
    if (d.vorm === 'voetbal') [-1, 1].forEach(function (k) {   // de doelen: twee palen en een lat
      [-0.45, 0.45].forEach(function (z) { var p = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), mat('#ffffff'))); p.position.set(k * (b / 2 - 0.3), 0.25, z); g.add(p); });
      var lat = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.94), mat('#ffffff'))); lat.position.set(k * (b / 2 - 0.3), 0.5, 0); g.add(lat); });
    var o = new THREE.Group(); o.add(g); return o;
  }
  function vliegtuigModel() {   // een klein passagiersvliegtuig: romp, vleugels, staart, ramen, een blauwe streep
    var g = new THREE.Group(), wit = mat('#f4f6f8');
    var romp = schaduw(new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 1.2, 6, 14), wit)); romp.rotation.z = Math.PI / 2; romp.position.y = 0.25; g.add(romp);
    doos(g, 1.2, 0.04, 0.27, '#2f6fb0', 0, 0.2, 0);
    doos(g, 0.3, 0.03, 1.5, '#dfe4ea', -0.05, 0.2, 0);
    doos(g, 0.18, 0.025, 0.55, '#dfe4ea', -0.62, 0.3, 0);
    var vin = schaduw(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.03), mat('#2f6fb0'))); vin.position.set(-0.64, 0.46, 0); vin.rotation.z = -0.3; g.add(vin);
    [-1, 1].forEach(function (k) { for (var r = 0; r < 6; r++) doos(g, 0.07, 0.05, 0.01, '#1d3f66', -0.3 + r * 0.13, 0.28, k * 0.13); });
    var o = new THREE.Group(); o.add(g); return o;
  }

  // 678/305: een LEGE WERKPLEK in 3D. In 2D een wit poppetje met stippellijn; in 3D zag dat eruit als een spookje. Nu een vrolijk
  // rond bordje op een paaltje: een geel rondje met een plus erop (hier kan iemand bij). Dicht = grijs en zonder plus.
  function plekTex(dicht) {
    return tex('plek|' + (dicht ? 1 : 0), 64, 64, function (g, W, H) {
      g.fillStyle = dicht ? '#c9c4ba' : '#ffd23f'; g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
      g.lineWidth = 4; g.strokeStyle = dicht ? '#8f897e' : '#e0962a'; g.stroke();
      g.fillStyle = dicht ? '#8f897e' : '#ffffff'; g.beginPath(); g.arc(32, 22, 8, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(32, 48, 13, Math.PI, 0); g.fill();
      if (!dicht) { g.fillStyle = '#3aa655'; g.beginPath(); g.arc(48, 46, 11, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.fillRect(42, 44, 12, 4); g.fillRect(46, 40, 4, 12); }
    });
  }
  function plekModel(d) {
    var g = new THREE.Group();
    var pad = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.05, 24), mat(d.dicht ? '#cfc9bd' : '#fff1b8'))); pad.position.y = 0.025; g.add(pad);
    var paal = schaduw(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.42, 8), mat('#8a5a2b'))); paal.position.y = 0.23; g.add(paal);
    var bord = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 24), [mat('#f6e3a6'), new THREE.MeshLambertMaterial({ map: plekTex(d.dicht) }), mat('#f6e3a6')]);
    bord.rotation.x = Math.PI / 2; bord.position.set(0, 0.6, 0.02); schaduw(bord); g.add(bord); g.userData.bord = bord;
    return g;
  }
  function maakVoor(d) {
    if (d.soort === 'plek') return plekModel(d);
    if (d.soort === 'boom') return boomModel(d);
    if (d.soort === 'boot') return bootModel(d);
    if (d.soort === 'pop') return popModel(d);
    if (d.soort === 'stapel') return stapelModel(d);
    if (d.soort === 'munten') return muntModel(d);
    if (d.soort === 'vuurtoren') return vuurtorenModel(d);
    if (d.soort === 'molen') return molenModel(d);
    if (d.soort === 'baken') return bakenModel(d);
    if (d.soort === 'kraam') return kraamModel(d);   // 678/291
    if (d.soort === 'rookhok') return rookhokModel(d);
    if (d.soort === 'schraag') return schraagModel(d);
    if (d.soort === 'bord') return bordModel(d);
    if (d.soort === 'steiger') return steigerModel(d);
    if (d.soort === 'fuik') return fuikModel(d);
    if (d.soort === 'sluis') return sluisModel(d);
    if (d.soort === 'tuig') return tuigModel(d);
    if (d.soort === 'station') return stationModel(d);
    if (d.soort === 'schip') return schipModel(d);
    if (d.soort === 'vrachtschip') return vrachtschipModel(d);
    if (d.soort === 'wagen') return wagenModel(d);
    if (d.soort === 'bedrijf') return bedrijfModel(d);   // 678/292
    if (d.soort === 'voertuig') return voertuigModel(d);
    if (d.soort === 'koe') return koeModel(d);
    if (d.soort === 'trein') return treinModel(d);
    if (d.soort === 'sluisdeur') return sluisdeurModel(d);
    if (d.soort === 'wegwijzer') return wegwijzerModel(d);
    if (d.soort === 'veld') return veldModel(d);
    if (d.soort === 'vliegtuig') return vliegtuigModel(d);
    return huisModel(d);
  }
  var beeld = 0, aantal = 0;
  return {
    maak: maakVoor, mat: mat, fleur: fleur,   // 678/315: de pagina "vanaf nul" beheert haar modellen zelf (opploppen, schim)
    // lijst: [{ id, soort, x, y, w, h, ... }] van wat er nu in beeld is. Een model wordt een keer gemaakt en blijft tot het een tijd uit beeld is.
    zet: function (lijst, klok, nacht) {
      beeld++;
      lijst.forEach(function (d) {
        var c = cache[d.id];
        if (!c || c.sleutel !== d.sleutel) { if (c) groep.remove(c.obj); c = cache[d.id] = { obj: maakVoor(d), sleutel: d.sleutel, soort: d.soort + (d.sid ? '.' + d.sid : '') }; groep.add(c.obj); aantal = Object.keys(cache).length; }
        c.gezien = beeld; c.obj.visible = true;
        c.obj.position.set(d.x, d.z || 0, d.y);
        if (d.richting !== undefined) c.obj.rotation.y = -d.richting;
        var u = c.obj.children[0] && c.obj.children[0].userData;
        if (u && u.wieken) u.wieken.rotation.z = -klok * 0.8;
        if (u && u.lamp) u.lamp.material.color.setHex(nacht > 0.15 ? 0xfff3b0 : 0xcfe8f0);
        if (u && u.wielen && d.rijdt) u.wielen.forEach(function (w) { w.rotation.y = -klok * 9; });   // 678/291: de wielen draaien als de wagen rijdt
        if (u && u.zwaai) u.zwaai.material.color.setHex(Math.sin(klok * 10) > 0 ? 0x5fb2ff : 0x2a4a8a);   // 678/292: het zwaailicht van de brandweer
        if (u && u.staart) u.staart.rotation.x = Math.sin(klok * 2.3 + d.x) * 0.4;   // de koe zwaait met haar staart
        if (u && u.benen) u.benen.forEach(function (b, i) { b.rotation.z = d.rijdt ? Math.sin(klok * 10 + i * 1.6) * 0.35 : 0; });   // het paard stapt
        if ((d.soort === 'boot' || d.soort === 'schip' || d.soort === 'vrachtschip') && c.obj.userData.romp) { c.obj.userData.romp.rotation.z = Math.sin(klok * 1.6 + d.x) * 0.05; c.obj.userData.romp.position.y = Math.sin(klok * 2 + d.y) * 0.03; }
        if (d.soort === 'pop') { var ud = c.obj.userData, sw = d.loopt ? Math.sin(klok * 11) * 0.6 : 0;
          ud.benen[0].rotation.x = sw; ud.benen[1].rotation.x = -sw; ud.armen[0].rotation.x = -sw * 0.8; ud.armen[1].rotation.x = sw * 0.8;
          if (d.arm) ud.armen[1].rotation.z = -1.4 - Math.sin(klok * 6) * 0.3; else ud.armen[1].rotation.z = 0.25;
          c.obj.position.y = (d.z || 0) + (d.loopt ? Math.abs(Math.sin(klok * 11)) * 0.04 : Math.sin(klok * 2 + d.x) * 0.01); }
      });
      Object.keys(cache).forEach(function (k) { var c = cache[k]; if (c.gezien !== beeld) { c.obj.visible = false; if (beeld - c.gezien > 600) { groep.remove(c.obj); delete cache[k]; } } });
      aantal = Object.keys(cache).length;
    },
    aantal: function () { return aantal; },
    soorten: function () { var t = {}; Object.keys(cache).forEach(function (k) { var c = cache[k]; if (c.gezien === beeld) { var so = c.soort, u = c.obj.userData; t[so] = (t[so] || 0) + 1; if (u.bemanning) t.dekpop = (t.dekpop || 0) + u.bemanning; if (u.vorm && so === 'huis') t['vorm.' + u.vorm] = (t['vorm.' + u.vorm] || 0) + 1; if (u.dakkapel) t.dakkapel = (t.dakkapel || 0) + 1; if (u.bouwExtra) t['extra.' + u.bouwExtra] = (t['extra.' + u.bouwExtra] || 0) + 1; } }); return t; },   // 678/311: ook de vormen en de extra's   // 678/291: wat er nu in beeld staat, per soort (voor de check)
  };
}
